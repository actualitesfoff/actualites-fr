# Rédaction programmée Actualites.fr

Décision du porteur du projet, 31 décembre 2026 : Max Wog supervise, corrige, bloque ou reporte. Son silence n'empêche pas la publication après contrôle. Ne jamais présenter le silence comme une validation humaine.

| Heure Paris/Bruxelles | Rédaction | Disponible pour relecture | Publication cible |
|---|---|---|---|
| Matin | 06:30 | 07:15 | 08:00 |
| Midi | 11:30 | 12:00 | 12:30 |
| Soir | 17:30 | 18:00 | 18:30 |

Objectif éditorial, pas quota : 5 à 10 articles originaux les jours suffisamment riches. Pas d'articles artificiels, ni simple découpage des lettres en pages peu informatives. Une source réglementaire peut justifier une brève mais le module ne détermine pas sa valeur journalistique. Une déclaration corrigée n'est pas une nouvelle transaction.

## Lot 1 (ce changement)
- Fonctions autonomes et tests de la machine d'état. Le générateur produit des **candidats factuels** courts à partir d'une ligne de déclaration déjà normalisée, pas un article journalistique exhaustif. Seuil de présélection provisoire 100 000 en EUR ou USD, sans conversion. Devise ambiguë, URL étrangère, montant absent, doublon et source modifiée sont refusés. Pas de noms de personnes repris d'une ligne sans examen.
- Les horaires sont convertis à partir du fuseau Europe/Paris (été/hiver). Une rédaction trop tardive n'est pas rétrodactée. Si les nouveaux documents ne suffisent pas, aucun remplissage.
- Date de publication inscrite uniquement après retour indépendant de la version en ligne. Correction : date originale inchangée, date de modification effective ajoutée. Max n'est crédité que s'il a personnellement modifié le texte via une identité authentifiée.
- Une correction est journalisée et refait passer le contenu par le contrôle de preuve. Les paragraphes libres d'une correction humaine ne sont **pas** fact-checkés sémantiquement par ce module. Le superviseur garde la responsabilité de ses ajouts; le futur contrôle éditorial doit refuser le contenu risqué, indépendamment de la présence du superviseur.
- Aucune mise en production, aucun changement de collecte, aucun service payant ou nouvelle ressource, aucune donnée privée dans GitHub. Les fixtures sont fictives et ne sont jamais publiables.

## Lot suivant : intégration sécurisée (non livré ici)
1. Une base D1 isolée dédiée, privée : articles, révisions immuables, journal idempotent, preuves et export des seuls articles publiés. Pas de brouillons ni d'adresses e-mail dans le dépôt public, Pages ou les logs Actions.
2. Interface privée protégée par Access avec identité exacte de Max configurée hors Git. Vérification côté serveur des jetons (signature, issuer, audience, expiration, email); aucune confiance dans un en-tête client non vérifié. Écriture compare-and-swap de la version avec journal atomique; correction concurrente ou blocage annule l'ancienne version. Pas d'envoi d'invitation sans accord.
3. Déclencheur de rédaction et de publication autonome. Pas de coût supplémentaire; vérifier compte, quotas et disponibilité avant activation. Contrôle de fraîcheur du collecteur, comparaison avec documents officiels et rectificatifs, enrichissement et déduplication des sujets, maillage réel des entités. Aucune affirmation générée arbitrairement si les sources sont insuffisantes. Le contrôle automatique ne vaut pas validation sémantique complète.
4. À l'échéance, le contenu sélectionné est préparé pour Pages, mais n'est marqué publié qu'après vérification de l'URL/version. Lors d'un échec, conserver le site précédent et les articles déjà publiés. Les publications et leurs corrections garderont la canonique, la date originale, dateModified réelle, signature organisationnelle, liens primaires, images autorisées et sitemap News (moins de 48h), flux et archive. Un retard de déploiement n'est jamais présenté comme une publication à l'heure prévue.
5. Tests E2E authentification/refus, publication silencieuse, blocage concurrent, correction, arrêt d'urgence, reprise sans doublon, régression du sitemap et vérification production. Seulement après CI verte et accord avant activation. Prévoir accès de Max et export des révisions; aucun site public ne doit servir de zone de relecture privée.

Le prototype n'est pas raccordé à la collecte, à D1 ni à Cloudflare Pages. Il ne planifie ou publie rien de lui-même. Pas d'affirmation d'indexation Google Actualités.
