# Suivi des sitemaps d’Actualites.fr

Le contrôle public lit robots.txt, l’index et trois plans XML, puis six pages sur le domaine de production. Il vérifie leurs réponses HTTP sans redirection, la présence des URL attendues dans le plan principal, les directives noindex et les canoniques. Le contrôle robots couvre les règles simples du projet. Il ne simule pas le moteur Google. Le nombre de loc est un nombre d’entrées, pas un nombre de pages indexées.

Dans une PR touchant le contrôle, seul ce test public fonctionne, sans identité Google. Après fusion, exécution prévue à 05:37 UTC et lancement manuel possible sur main. Le suivi OpenSEO des impressions, des clics et des inspections reste indépendant.

La lecture Google fonctionne indépendamment du contrôle public. Si Cloudflare impose un défi à GitHub, le contrôle public échoue et toute soumission exige toujours une nouvelle vérification publique réussie. Un refus de GitHub ne prouve pas un blocage de Googlebot.

## Google facultatif, sans fichier de clé

En l’absence des variables ci-dessous, le travail Google est ignoré et un avertissement est émis. Un lancement demandant une soumission échoue si elles manquent. La connexion OpenSEO ne donne aucun jeton à GitHub.

1. Utiliser un projet Google Cloud autorisé. Activer Search Console API, IAM Credentials API et les API requises pour la fédération. Ne souscrire aucun service payant. Créer un compte de service dédié sans rôle global sur le projet.
2. Configurer la fédération d’identité GitHub OIDC selon la documentation Google. Limiter le fournisseur au dépôt officiel par identifiants numériques du propriétaire et du dépôt, à refs/heads/main et au fichier actualitesfoff/actualites-fr/.github/workflows/suivi-seo.yml@refs/heads/main (workflow_ref). Exclure les événements de PR. Accorder roles/iam.workloadIdentityUser sur le seul compte de service à cette identité. Ne jamais déposer une clé JSON dans le dépôt.
3. Dans Search Console, autoriser le compte de service sur sc-domain:actualites.fr. Limiter les droits à la lecture par défaut. La soumission exige les droits Google correspondants.
4. Dans GitHub, Settings > Secrets and variables > Actions > Variables, définir GSC_PROVIDER (projects/NUMERO/locations/global/workloadIdentityPools/POOL/providers/FOURNISSEUR) et GSC_SERVICE_ACCOUNT (adresse du compte). Aucun jeton persistant. Le jeton de dix minutes est demandé uniquement sur main.
5. Lancer Suivi SEO Actualites.fr sans cocher la soumission. Vérifier les dates, avertissements, erreurs et sous-plans. Les erreurs, états en attente et dates inconnues sont signalés. Si le rapport indique que l’index manque, lancer manuellement sur main avec submit_missing coché. Une soumission acceptée ne confirme ni la lecture ni l’indexation. Aucun nouvel envoi si l’index existe, même en cas d’erreur.

La seule URL soumise est https://actualites.fr/sitemap.xml. Les journaux publics ne doivent recevoir ni identifiants privés ni réponses brutes. Les métadonnées des sitemaps (date de lecture et compteurs d’erreur) apparaissent dans le journal du dépôt public après activation. Aucun rapport nominatif ni requête de recherche n’y est stocké.

## Commandes et références

- node scripts/suivi-seo.mjs public
- node scripts/suivi-seo.mjs google avec GSC_ACCESS_TOKEN temporaire déjà fourni par un environnement autorisé.
- [Liste et index Google](https://developers.google.com/webmaster-tools/v1/sitemaps/list)
- [Soumission](https://developers.google.com/webmaster-tools/v1/sitemaps/submit)
- [Fédération GitHub](https://cloud.google.com/iam/docs/workload-identity-federation-with-deployment-pipelines)
- [Conditions des API Google](https://developers.google.com/terms)

Référence de test public, observée le 21 décembre 2026 dans https://actualites.fr/sitemap.xml : sitemap-site.xml, sitemap-milliardaires.xml et sitemap-navigation.xml. Le premier comptait 4 443 entrées lors de cette observation. Ce nombre évolue. Les réponses Google des tests sont simulées, aucune donnée privée n’est utilisée.
