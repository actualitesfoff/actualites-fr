# Worker de rédaction (préproduction, non exposé)

Le lot 2 implémente la file privée de brouillons avec contrôle d'identité Cloudflare Access, stockage D1 dédié et journal des versions. Il ne modifie aucun Worker existant. Ne pas déployer sur le compte partagé du domaine. Aucun paramètre contenant une adresse de connexion ou un secret ne doit être committé.

## Configuration requise
- Compte Cloudflare Pages du dépôt (voir AGENTS.md), plan gratuit confirmé, base D1 isolée (appliquer schema.sql à cette base seulement).
- Worker modules, point d'entrée index.mjs, compatibilité Node (nodejs_compat pour node:crypto et Buffer), binding DB.
- Application Access dédiée, uniquement l'identité de Max Wog communiquée par le porteur du projet. Activer la protection du Worker, y compris les éventuels chemins workers.dev et URLs de prévisualisation; refuser tout accès direct non authentifié. Paramètres privés: ACCESS_ISSUER (URL de l'équipe exacte), ACCESS_AUD (AUD de l'application), EDITOR_EMAIL (adresse exacte), EDITOR_ORIGIN (origine HTTPS exacte). Vérification du JWT RS256, du kid dans les clés de l'équipe configurée, de la signature, de l'émetteur, de l'audience, de l'identité et des dates. Pas de confiance aux en-têtes email.
- EDITORIAL_MACHINE_TOKEN: secret aléatoire de longueur >=43 caractères, jamais dans l'interface ni dans le dépôt. La route machine /system/run est distincte du contrôle d'identité humain. Elle ne sert que l'adaptateur de collecte autorisé et attend un JSON contenant observedAt et rows. Une collecte vieille de plus de 3 heures ou future est refusée. L'adaptateur GitHub, les secrets et la politique permettant au service de traverser Access ne sont pas encore configurés. Ne pas créer de règle Bypass générale. Prévoir un jeton de service Access séparé, limité à la route machine, en plus du secret d'application.
- Le serveur ne fait aucun envoi d'e-mail ni aucune publication publique. La page affiche une date cible, pas une heure de publication réelle. Le statut prêt ne signifie pas publié. L'interface est sans Javascript et refuse les mutations inter-origines et les versions concurrentes.

## Tests locaux
Node 22.13+ (SQLite intégré pour le test), exécuter `node --test test/editorial*.test.mjs`.
Les tests utilisent une vraie base SQLite en mémoire via un adaptateur de l'API D1, une vraie signature RSA et un faux jeu de clés local. Ils n'attestent pas le réseau, les permissions Cloudflare, le login réel de Max ni le rendu du navigateur.

## Activation restante
1. Authentifier le compte correct et vérifier les quotas. Ne pas utiliser un compte non autorisé.
2. Isoler la préproduction, configurer Access et le secret machine, déployer et vérifier les refus anonymes et de mauvais utilisateurs ainsi que le login de Max. Aucun envoi de mail d'invitation sans accord.
3. Raccorder l'adaptateur de collecte (lecture officielle des preuves et détection des rectificatifs, pas une déclaration arbitraire), sérialiser les appels machine. Le quota local par cycle est vérifié sur l'état courant; une synchronisation concurrente de plusieurs snapshots pourrait dépasser le plafond. Un ordonnanceur avec verrouillage et tests de concurrence est requis avant activation.
4. Mettre en place le vrai mécanisme de publication et empêcher la course entre une correction/suspension et un déploiement. Recontrôler les preuves immédiatement avant exposition publique, conserver la dernière version publique en cas d'échec. Ne pas confondre ready et published. Aucune route d'export public ni de confirmation de publication n'est activée dans ce lot.
5. Intégrer le rendu NewsArticle, images originales et sitemap Google Actualités, et vérifier les URL en production. Sans ces étapes, ne pas annoncer un CMS opérationnel.

Références : https://developers.cloudflare.com/cloudflare-one/access-controls/applications/http-apps/authorization-cookie/validating-json/ et https://developers.cloudflare.com/cloudflare-one/access-controls/applications/http-apps/authorization-cookie/application-token/

Voir [accès inter-comptes](../../docs/editorial-acces-intercomptes.md) : le déploiement est maintenant préparé, désactivé tant que la politique dédiée n’est pas confirmée.
