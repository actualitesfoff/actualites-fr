# Formulaire de contact : Worker Cloudflare et base D1

Reçoit les messages de la page `contact/` du site, les valide (objet connu, champs, consentement, pot de miel, délai
minimal de 3 secondes), limite à 5 envois par jour et par connexion (empreinte quotidienne salée de l'adresse IP,
l'adresse n'est jamais conservée) et les range dans D1. Aucun e-mail envoyé, aucun KV, offre gratuite Cloudflare.

- `index.mjs` : le Worker (fichier autonome). Routes : `POST /contact`, `GET /messages` (jeton `ADMIN_TOKEN`),
  `GET /sante`. Purge quotidienne : messages de plus de 12 mois, empreintes de plus de 2 jours.
- `schema.sql` : tables `messages` et `limites` (idempotent).
- Tests : `test/contact.test.mjs` (requêtes SQL exécutées sur le schéma réel avec le SQLite intégré à Node).

## Mise en service (porteur du projet)

Compte Cloudflare du site : `02e01f5b7cc77c08edc2e377d371e50d` (offre gratuite). Une seule action :

1. Sur https://dash.cloudflare.com/02e01f5b7cc77c08edc2e377d371e50d/api-tokens, Create Token > Custom token, avec
   trois permissions sur Account : Cloudflare Pages (Edit), Workers Scripts (Edit), D1 (Edit).
2. L'enregistrer dans le dépôt `actualitesfoff/actualites-fr` : Settings > Secrets and variables > Actions >
   New repository secret, nom `CLOUDFLARE_API_TOKEN`.

Le reste est automatique, au passage suivant du workflow « Site de prévisualisation » (après chaque collecte, ou
Actions > Site de prévisualisation > Run workflow) : création de la base `actualites-contact` et du schéma, choix d'un
sous-domaine workers.dev si le compte n'en a pas, téléversement du Worker avec un sel anti-abus tiré au hasard puis
conservé par Cloudflare (jamais écrit dans le dépôt ni dans les journaux), purge quotidienne, contrôle de `/sante`,
puis adresse du formulaire injectée dans la page `contact/`. Le Worker n'est redéployé que si son code, le schéma,
le workflow ou les origines autorisées changent (empreinte `VERSION`). Tant qu'il ne répond pas, le formulaire
prépare le message dans la messagerie du visiteur.

Facultatif : secret `CONTACT_ADMIN_TOKEN` (32 caractères au moins) pour lire les messages par `GET /messages` ;
variable `CONTACT_ENDPOINT` pour imposer une autre adresse de formulaire ; variable `CLOUDFLARE_ACCOUNT_ID` pour un
autre compte.

Lecture des messages : tableau de bord Cloudflare > Storage & Databases > D1 > `actualites-contact` > Console :

```sql
SELECT recu_le, objet, nom, email, societe, fonction, telephone, page, message FROM messages ORDER BY recu_le DESC;
```

ou, avec le jeton facultatif :
`curl -H "Authorization: Bearer <CONTACT_ADMIN_TOKEN>" https://actualites-contact.<sous-domaine>.workers.dev/messages`.

Tests : `test/deploiement.test.mjs` exécute les scripts des workflows contre une imitation locale de l'API Cloudflare
(logique seulement, pas le service réel).
