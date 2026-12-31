# Relais entre agents : Actualités.fr

Point d'entrée unique pour reprendre le chantier. Lire dans l'ordre : État courant, Décisions en attente, Priorités,
Journal (entrée la plus récente en premier).

## Activation de l’accès rédactionnel (31 décembre 2026)
- Accord explicite du porteur reçu. Nouvel Access `redaction.actualites.fr` sur Garderi ; politique réutilisable Allow strictement limitée à l’adresse de Max, vérifiée après création. Code par email existant, session 8 h ; ancien atelier inchangé. Pas d’invitation ni d’envoi de code déclenché. Aucune modification du plan Cloudflare. Audience non secrète configurée pour le Worker D1 sur le compte Pages, déploiement et tests réseau à confirmer. Le relais ne devra être attaché au domaine qu’après le refus anonyme de l’origine.

- Confirmation de production : PR 67 fusionnée 68d1a38 ; workflow 52984252080, 22 tests / 0 échec, origine privée répond 403 avec no-store et noindex sans JWT, previews désactivées. Relais `actualites-redaction-relai` téléversé sur Garderi avec l’adresse autorisée conservée en secret Cloudflare, sous-domaine personnalisé `redaction.actualites.fr` attaché et previews désactivées. Contrôle navigateur : page de connexion Cloudflare Access « Log in to Actualites.fr - Rédaction privée », bouton Send login code, aucune demande de code déclenchée. Aucun accès authentifié de Max constaté ; publication automatique publique toujours non raccordée. Le contrôle navigateur du site public a été bloqué par l’extension ; déploiement Pages 52984251913 marqué réussi. Aucun plan modifié, aucun coût engagé.

## Rédaction programmée et accès inter-comptes (31 décembre 2026)
- PR 65 fusionnée 8b6911c ; premier passage 52975833901 : mode probe, sourceFresh=true, eligibleRows=91, drafts=0, decisions=0, published=0, privateStore=true ; 17 tests réussis, base D1 isolée accessible via GitHub. Créneaux automatiques 06:30/11:30/17:30, contrôles d’échéance 08:00/12:30/18:30.
- Compte Garderi confirmé : domaine actualites.fr et Worker actualites-domaine, équipe Access existante ; ancien atelier réservé au propriétaire, inchangé. Le compte Pages distinct reste accessible via le secret GitHub existant. Préparation du relais dédié et du déploiement de l’origine privée ; politique Access individuelle, aucun email privé en dépôt, vérification RS256 et AUD, refus anonyme et inter-origine, machine non exposée. Configuration désactivée en attente de l’autorisation ciblée pour le nouveau sous-domaine sur le compte partagé.
- Tests locaux : 22 pass, 0 fail. Publication publique et login réel non testés, aucun envoi d’invitation ni changement sur le compte partagé, coût supplémentaire 0 €. Voir docs/editorial-acces-intercomptes.md.

## Publication groupée : contrôle de continuité et origine Pages (31 décembre 2026, Codex)
- PR 63 fusionnée 8b64ed28 ; CI 52973701908 : 235 tests, 235 réussis, 0 échec. Build réel 52973801651 : 1189 sociétés, 2134 déclarants, 17 lettres, 3323/3323 fiches atteignables, 0 orpheline, 6965 fichiers. Déploiement suspendu avant téléversement par le HTTP 403 du domaine public sur sitemap-site.xml depuis le runner.
- Contrôle indépendant à 13:33 UTC : les sitemaps publics actualites.fr et actualites-fr.pages.dev sont identiques octet pour octet (SHA-256 0bb362c0dadafc0d895812dda507187fba5854042888ae773a6c206bebf6d1f2, 3323 fiches chacun). Fallback uniquement vers l'origine Pages officielle si lecture du domaine impossible ; vérification des canoniques et des pertes conservée, aucun contournement de connexion ni modification de WAF. CI et publication à confirmer.

## Livraison groupée Actualites.fr (31 décembre 2026, Codex)
- Autorisation explicite de publier les changements prêts. Intégration de PR 53 (continuité, rétention, icônes), 55 (équipe Actualites.fr, Webjornal déjà identique), 57 (Google Actualités), 61 (code rédaction isolé et inactif), 62 (accueil exploratoire). Conflits de navigation et build résolus en préservant les deux lots. PR 33 également intégrée : retrait des anciens compteurs statiques et navigation du Radar vérifiée sur le main actuel. PR 34 laissée en attente (workflow de suivi en échec).
- Aucun déploiement du Worker éditorial, aucune invitation ni publication automatique des brouillons ; le compte Cloudflare correct doit encore être autorisé. CI complète de la livraison et production à vérifier. Budget supplémentaire 0 €.

## Google Actualités : audit de publication et diffusion (31 décembre 2026, Codex)
- Audit public : sitemap News HTTP 200, deux lettres du 29 et du 30 décembre, schéma NewsArticle et canonique, 51/76 occurrences de liens SEC/AMF ; aucune image éditoriale ni og:image, /actualites/ et favicon.ico HTTP 404. À propos, contact, corrections et mentions légales accessibles. Rapport OpenSEO Google News final 1–28 décembre : 0 lignes, ne prouve pas une absence de diffusion postérieure.
- Rubrique /actualites/ (archives datées liées, sans dupliquer les contenus), flux Atom /actualites.xml et liens navigation/accueil. Ajout Date d’arrêté heure de Paris, transparence sur automatisation, liens vers méthode et corrections. datePublished civile conservée : heure de première mise en ligne HTML inconnue, ne pas inventer. Auteur organisationnel, pas de fausse signature personnelle ; PR 55 équipe en attente.
- Visuels éditoriaux originaux par édition, PNG 1200x675, 1200x900, 1200x1200, volumes déclarations SEC/AMF visibles et issus de la lettre, alt et légende, NewsArticle.image, og:image et max-image-preview:large. Pas de service externe ni photo non licenciée, pas de données de marché inventées. Les images représentatives ne garantissent pas la diffusion News/Discover.
- Tests locaux : 7 ciblés réussis, npm test 40 sur copie partielle réussi, build sans données réussi. Édition réelle du 30/12 : SEC 104, AMF 30, trois PNG décodés et vérifiés ; format 16:9 inspecté. CI complète et production à confirmer. Coût supplémentaire 0 €. La prochaine priorité éditoriale est une couverture originale régulière signée par les personnes qui ont réellement rédigé ou validé les articles, avec horodatage de publication authentique.


## Équipe éditoriale commune (31 décembre 2026, ChatGPT)
- Demande du porteur du projet : présenter Pierre Thoney (supervision éditoriale du groupe) et Max Wog (équipe éditoriale), avec les liens LinkedIn fournis. Ajout sur les pages À propos d’Actualites.fr et Quem somos de Webjornal, dans les générateurs sources. Aucune signature individuelle ni qualification financière ou médicale attribuée sans preuve. Auteur organisationnel existant conservé.
- Webjornal : page publique modifiée sur la branche de distribution et présence des deux noms constatée le 31 décembre ; la modification du générateur vise à la préserver au prochain build. CI et production du présent lot à confirmer ; aucun test local annoncé, aucun coût supplémentaire.


## Rédaction programmée : stockage et accès privé (31 décembre 2026, Codex)
- Lot 2 sur PR 61 : worker/editorial (API privée, interface de correction, D1 isolée via schema.sql, versions immuables par triggers SQL, verrou optimiste, authentification Access RS256 et adresse exacte configurée hors dépôt, jeton machine distinct). Contrôles de fraîcheur et borne par cycle, statut prêt jamais assimilé à une publication.
- Tests locaux exécutés : node --test test/editorial*.test.mjs : 15 pass, 0 fail (SQLite réel en mémoire, signature RSA réelle, contrôle d'origine et de version, génération et blocage). Node 24.24.0 ; node --check index.mjs, auth.mjs, store.mjs : succès. Pas de test réseau D1 ni de navigateur. Aucun secret ou adresse privée committé.
- Blocage Cloudflare : la lecture du compte 02e01f5b7cc77c08edc2e377d371e50d par le connecteur Actualites retourne 401, compte absent de la session ; aucun changement effectué sur le compte partagé. Configuration et déploiement non effectués. Aucune invitation envoyée. Coût supplémentaire 0 €.
- Raccordements à terminer : accès au bon compte, Access réelle, adaptateur vérifié de collecte, ordonnanceur sérialisé, publication atomique et vérification, sitemap News. Voir worker/editorial/README.md. Pas de route de publication publique dans ce lot.

## Rédaction programmée et relecture facultative (31 décembre 2026, Codex)
- Demande du porteur du projet : Max Wog supervise et peut corriger/bloquer, mais son silence ne retarde pas une publication contrôlée. Horaire Paris/Bruxelles 06:30, 11:30, 17:30 pour les rédactions ; échéances 08:00, 12:30, 18:30. Cible 5–10 articles originaux seulement si l'actualité le justifie.
- Lot 1 : lib/editorial.mjs, machine d'état et candidats factuels sourcés ; refus des doublons, absence ou modification de preuve, devise inconnue, rédaction tardive ; statut prêt séparé de publication réelle ; correction conserve date publiée et journalise intervention effective. Pas d'attribution fictive à Max.
- Tests locaux : node --test test/editorial.test.mjs, 10 réussis, 0 échec ; simulation sans publication sur 38 opérations de la lettre réelle du 30/12 : 3 candidats dans le créneau du 30/12, 0 au créneau du 31/12 car dates trop anciennes. Les contrôles portent sur les données normalisées, pas une relecture indépendante de tous les PDF. Le module ne constitue pas un CMS opérationnel. La création d'une tâche ChatGPT a été refusée (5 tâches actives sur 5) ; aucune tâche existante désactivée.
- Suite : docs/redaction.md. D1 et interface privée avec identité authentifiée et versionnement, ordonnanceur, publication Pages et vérification de la version publique, intégration Google News. Aucun email envoyé, pas de configuration de production ni de nouvelle ressource ; budget supplémentaire 0 €. CI complète à confirmer.


## Accueil : rétention P0–P2 (31 décembre 2026, ChatGPT)
- Demande : diminuer le rebond de la home, rendre les données financières explorables. Bloc HTML statique avant le radar, recherche instantanée, classements de dépôts sur 7 jours EUR/USD séparés, liens vers fiches, comparaison de transactions et fortunes datées, veille locale sans compte ni e-mail, accès au flux Atom. Le rapport GA4 gratuit du 19 au 30 décembre n'a pas assez de lecteurs pour classer les articles ; aucune popularité inventée. Voir docs/retention-accueil.md.
- Tests ciblés réels : node --test test/retention.test.mjs : 6 pass, 0 fail ; node --check site/assets/retention.mjs, scripts/build.mjs et lib/site.mjs : succès. Clone HTTPS indisponible (certificat non reconnu), tests sur copie partielle via GitHub. CI GitHub run 52967564810 (commit ac234b324259e323c2f45cdb5db180c9c785ba2f) : 210 pass, 0 fail, 0 skipped ; npm run build réussi sans données. Tests locaux de régression : 29 pass, 0 fail, build sans données réussi. Tentative Playwright locale bloquée par le binaire Chromium manquant ; rendu navigateur et build avec collecte réelle restant à confirmer. Production non modifiée. DymDom/GA4 par landing page tous canaux non disponible ; aucun changement GTM, aucun trafic de test. Budget supplémentaire 0 €.


## Webjornal : guides signés, dates et export graphique (31 décembre 2026, ChatGPT)
- Six guides historiques complétés et signés Redação Webjornal ; première présence attestée au 28/12/2026 UTC (workflow 52201868598, job 161425298302, source b508016e07b8b324035653d824d8ffec6bcc907c identique pour guias.mjs), sans inventer datePublished. Version éditoriale fixe 31/12/2026 ; pas de date modifiée par le cron. Trois nouveaux guides de datajournalisme (apurer, comparer, citer) datés du 31/12, publication à vérifier. Article JSON-LD, sources, lien équipe et IA. RSS ne confond plus date des données et publication, sitemap indique la version éditoriale des guides.
- Salle de presse : liens vers les trois guides, export PNG des dix plus grands soldes, produit côté navigateur avec source, période, licence et valeurs arrondies dans le graphique. CSV exact conservé. Aucun paiement, nouvelle collecte, changement Worker ou envoi de presse.
- Tests locaux : node --test test/webjornal.test.mjs, 19 pass, 0 fail ; node --check webjornal/webjornal.js : succès. Vérification du téléchargement PNG et du rendu navigateur encore à faire. CI et production à confirmer. Cycle précédent : PR 59, CI 52894337103 et branche main 52894419896 vertes ; pages publiques vérifiées le 31/12 et générateur 52894419800 a publié.

## Webjornal : outils journalistes et dates éditoriales (31 décembre 2026, ChatGPT)
- Deux pages : /imprensa/explorador, filtre compagnie/mois/secteur, tri et export CSV local ; /imprensa/pautas, graphique des plus grands soldes et comparaison sur compagnies présentes aux deux périodes. Données CVM, sociétés agrégées, pas de personnes inventées, limites et sources affichées. Aucun nouveau Worker ni service payant.
- Signature rédaction Webjornal et lien équipe, mois de référence et dernière remise CVM séparés ; date de première publication UTC vérifiée au cycle précédent pour les trois études comparatives. Dataset datePublished cohérent. Concentration avec export CSV. Pas de validation personnelle déclarée sans trace.
- Tests locaux : node --test test/webjornal.test.mjs : 17 pass, 0 fail ; node --check webjornal/webjornal.js : succès. Test Chromium local non exécuté (binaire manquant) ; CI et production à vérifier. Toutes propositions presse uniquement en brouillon, aucun envoi.

## Webjornal : salle de presse et études comparatives (31 décembre 2026, ChatGPT)
- Ajout des pages /imprensa, /estudos, /estudos/barometro, /estudos/setores et /estudos/amplitude : tableaux issus des agrégats CVM existants, périodes explicites, couverture, limites, Dataset JSON-LD, export CSV téléchargeable dans le HTML et lien JSON existant, licence ODbL. Les pages de séries n'annoncent pas une date de publication fictive. Page accueil, pied de page, sitemap et llms.txt raccordés. Aucun changement Worker, Analytics, sécurité ni collecte externe.
- Tests locaux : node --test test/webjornal.test.mjs, 16 pass, 0 fail ; le test presse couvre les agrégats par compagnie, exclusion du mois partiel, classement inconnu, CSV et lien contact ; le test existant vérifie les liens internes. CI et production à confirmer.
- Pistes presse et modèle de message en portugais documentés dans docs/webjornal-relations-presse.md. Aucun email envoyé, aucun compte créé, aucune reprise de presse ou citation IA indépendante affirmée. Budget supplémentaire 0 €.

## Webjornal : visibilité IA, preuves et étude originale (31 décembre 2026, ChatGPT)
- Demande du porteur du projet : améliorer la reprise des pages par les moteurs IA. Contrôle du 31/12 : robots.txt de distribution autorise tous les robots ; Cloudflare zone webjornal.com bot_management (fight_mode, ai_search, ai_bots_protection, crawler_protection désactivés), aucune règle de blocage personnalisée observée. Ne pas désactiver les protections générales. OpenSEO Search Console : not_connected ; aucun chiffre d’indexation extrapolé.
- Ajout des sources CVM/SEC pertinentes, lien canonique de citation, méthode/corrections en HTML, WebPage avec citation et publisher sur les pages indexables, entités Organization et Person uniquement comme sujets, pas comme auteurs. Nouvelle étude dynamique /estudos/concentracao (achats et ventes séparés, 12 mois, parts des cinq plus grandes compagnies, méthode, JSON et liens internes) ; page liée depuis accueil et pied de page, découverte dans sitemap et llms.txt. Les dates de génération des classements ne sont plus annoncées comme lastmod. Ajout source des deux membres de l’équipe, identique au changement proposé dans PR 55 : aucune validation individuelle inventée.
- Tests locaux sur copie des fichiers sources : node --test test/webjornal.test.mjs : 15 pass, 0 fail, dont assertions nouvelles sur preuves, schémas, sitemap et liens. Fixtures fictives pour la logique seulement ; CI complète, production réelle, Google Search Console et citation par les IA à confirmer. IndexNow différentiel, RSS et llms.txt préexistaient ; aucune page de base de données déguisée en article News. Aucun service supplémentaire.

## Google Actualités : sitemap dédié (31 décembre 2026, Codex)
- Demande du porteur du projet : accélérer la découverte des publications financières par Google Actualités. Sitemap statique `/sitemap-news.xml`, généré à chaque build, annoncé dans robots.txt et l'index de sitemaps. Seules les lettres définitives, sourcées et âgées de moins de 48 heures depuis leur arrêté, présentes dans le build avec canonique et NewsArticle. Les éditions restent dans le sitemap général ; aucun contenu ancien, futur, non vérifié ou fiche de base de données ajouté au sitemap News.
- Schema NewsArticle, titre explicite avec émetteurs cités et auteur organisationnel existant, date d'édition visible. Date de publication civile originale conservée ; l'heure d'arrêté est connue mais pas l'heure exacte de première mise en ligne HTML, elle sert seulement de borne conservatrice. Pas de date ni image inventée. Les titres sont issus des éditions, pas de rapprochement de personnes.
- Tests locaux sur copie partielle : 5 tests ciblés réussis, npm test 38 réussis et 0 échec, build sans données réussi. Contrôle avec les fichiers JSON réels des 29 et 30 décembre provenant de donnees : deux URL dans le sitemap candidate à 00h00 Paris le 31/12 ; XML analysé indépendamment avec ElementTree. CI complète et production à confirmer. Coût supplémentaire 0 €. La mise en ligne ne garantit pas la diffusion Google News.

## Scan en direct et journal : liens vers les fiches (30 décembre 2026, Codex)
- Demande du porteur du projet : liens société et personne dans le scan et son journal sur l'accueil. Les deux rendus, statique et rafraîchi dans le navigateur, utilisent les mêmes liens issus du build. Rapprochement par identifiant de document SEC/AMF, avec contrôle du nom affiché pour la personne, sans slug deviné ; homonymes et proches masqués préservés. Un lien absent ou ambigu reste en texte. Les nouveaux documents non encore présents dans le build restent sans lien jusqu'au prochain déploiement.
- Radar : points sélectionnables à la souris ou au clavier, détail avec deux liens, liste accessible de toutes les opérations. Journal : liens directs sur les noms, lien officiel préservé. L'index de correspondances ne couvre que les documents affichés ; fichier statique, aucune collecte ni requête payante supplémentaire. Devise déclarée conservée dans le détail radar.
- Tests locaux sur copie des fichiers nécessaires : node --test test/liens-scan.test.mjs test/accueil-statique.test.mjs test/site.test.mjs test/seo.test.mjs test/seo-cycle.test.mjs test/maillage.test.mjs test/fortunes-emergentes.test.mjs : 28 réussis, 0 échec ; npm run build sans données réussi. Exemples réels vérifiés sur les JSON publiés du passage du 30 décembre à 19:02 UTC (identifiants SEC et AMF présents). CI complète, build avec données et production à confirmer. Coût supplémentaire 0 €.

## Fortunes émergentes : Gurhan Kiziloz (30 décembre 2026, Codex)
- Demande du porteur du projet : créer une fiche et fournir son URL. Nouvelle rubrique du dépôt officiel, hors classement Forbes ; aucune modification du dépôt historique ni de la branche donnees.
- Dossier /fortunes-emergentes/gurhan-kiziloz/ et index /fortunes-emergentes/, intégrés au sitemap et reliés depuis les pages Milliardaires et Analyses. Sources : Companies House, FCA, ministère des Finances brésilien, Nexus International, Gulf News, TechRound et communiqué DailyCoin. Fortune de 1,7 Md$ non vérifiée ; divergence entre revenus et flux entrants explicitée, mesures réglementaires contextualisées. Aucun portrait sans licence établie.
- Tests locaux sur copie des fichiers nécessaires et deux PDF réels : node --test test/fortunes-emergentes.test.mjs test/site.test.mjs test/seo.test.mjs test/seo-cycle.test.mjs test/maillage.test.mjs : 21 réussis, 0 échec. npm run build réussi sans données ; sortie : Maillage : 0/0 fiches indexables atteignables depuis les annuaires ; 0 orphelines. Les deux nouvelles URL figurent dans sitemap-site.xml. CI complète et production à confirmer. Coût supplémentaire : 0 €.

## Webjornal, contenu enrichi, pages juridiques et domaine (28 décembre 2026, Claude)
- Demande du porteur du projet : plus de détail, de texte et de données, longue traîne rapide, toutes les pages juridiques dans le pied de page. Isolé dans webjornal/, aucun coût, aucune dépendance.
- Domaine : https://www.webjornal.com répond (adresse canonique avec www). Une règle de la zone Cloudflare renvoie la racine vers www ; l'ancien Worker renvoyait www vers la racine, d'où une boucle, corrigée par le Worker déployé le 28 décembre.
- Fait : comptes, actionnaires, rémunération et communiqués de la CVM ; 12 classements, faits marquants, glossaire, flux RSS, 17 pages institutionnelles et juridiques, formulaire de contact avec boîte privée, signalement IndexNow.
- Constaté sur les fichiers réels : 2 029 pages dans le plan du site en production, signalées à IndexNow (HTTP 200, passage 52201868598), aucun lien interne cassé ni titre en double.
- Défauts des sources écartés : positions comptées plusieurs fois (Petrobras, novembre 2025), flottant incompatible avec le contrôle, rémunération prévisionnelle de l'exercice en cours.
- Tests : voir la PR 48 pour la sortie de CI ; `npm test` local 187 réussis, 0 échec ; `npm run build` réussi ; rendu contrôlé à 1360 et 390 px.
- Reste : fusion de la PR 48 (sans elle, pas de mise à jour planifiée), Search Console, relecture du portugais par un Brésilien, lecture des pages juridiques par un avocat brésilien.

## Webjornal, refonte visuelle et longue traîne (27 décembre 2026, Claude)
- Demande du porteur du projet : photos, vidéos, animations et icônes animées, style brésilien haut de gamme, et longue traîne. Toujours isolé dans webjornal/, aucun coût, aucune dépendance.
- Fait : vidéos et photos Pexels (numéros dans webjornal/README.md), polices servies par le site, icônes animées, vague de Copacabana ; animations coupées si la personne les limite, bouton de pause. Historique CVM complet depuis décembre 2018, secteurs et codes de négociation. Pages sociétés, secteurs, mois, années, groupes, personnes et six guides sourcés.
- Constaté sur les fichiers réels du 27 décembre : 580 pages générées, 519 dans le plan du site ; les sociétés de moins de cinq opérations restent hors indexation.
- Prix isolé aberrant (Petrobras, février 2025, 0,39 R$) : comparé à la médiane annuelle quand le mois compte trop peu de prix.
- Tests : `npm test` 183 réussis après fusion de main, 0 échec ; `npm run build` réussi ; 580 pages sans lien interne cassé ; rendu contrôlé à 1360, 390 et 360 px sans débordement ni erreur.
- Reste : fusion de la PR 48, relecture du portugais par un Brésilien, serveurs de noms de webjornal.com, puis Search Console. Aucun trafic possible avant.

## Webjornal, version brésilienne (27 décembre 2026, Claude)
- Demande du porteur du projet : adapter le site au Brésil sous webjornal.com, avec mise à jour automatique. Code isolé dans webjornal/, workflow webjornal.yml, branche orpheline webjornal-site relayée par le Worker Cloudflare webjornal (offre gratuite, aucun KV). Aucun fichier du site Actualites.fr modifié, aucune requête supplémentaire à la SEC.
- Sources : CVM (jeu VLMO, ODbL, mensuel, par organe, sans nom) et formulaires 4 déjà collectés dans donnees.
- Tests locaux : 175/175 après fusion de main, build réussi. Fixtures fictives, pour la logique seulement.
- Devise et rectificatifs 4/A : traités dans webjornal/sec.mjs (Cosan en réaux, Santander Brasil 34 867 $ après rectification), vérifiés sur l'adresse de test le 27 décembre. Voir aussi les PR 46 et 47 pour Actualites.fr.
- Constaté : passage du workflow Webjornal 52135897873 réussi sur la branche ; https://webjornal.thonetalexis.workers.dev répond (non indexé). Le passage planifié ne démarre qu'après fusion dans main.
- Reste : relecture du portugais par un Brésilien, branchement du domaine webjornal.com.

## Formulaires 4 rectifiés (27 décembre 2026, Claude)
- Constat : un 4/A s'ajoutait à la déclaration d'origine. L'accueil affichait une vente Star Bulk de 112,68 M$, rectifiée par le déclarant à 56 340 $ ; Santander Brasil 348 674 400 $ (34 867 $ rectifiés) ; Farmers & Merchants Bancshares 13 065 266 $ (prix de 18,67 $ et non 1 867 $).
- Fait : `sansRemplacees` (`lib/form4.mjs`), appliqué aux pages, aux classements et à la lettre. Une ligne rectifiée remplace une seule ligne antérieure de même émetteur, déclarant, tableau, code, date, titre et quantité. L'état collecté garde tout. Le journal garde l'entrée d'origine sans son montant.
- Contrôle sur les 6 819 lignes de la branche `donnees` : 14 lignes d'origine retirées, dans 11 sociétés.
- Limites : quantité ou date rectifiée (Dorman, Amneal, BrasilAgro, Orion180) : aucun rapprochement deviné, les deux déclarations restent comptées. Les lettres déjà arrêtées ne sont pas réécrites : celle du 23 décembre garde Star Bulk à 112,68 M$, celle du 11 décembre Santander Brasil.
- Tests exécutés : `npm test` → 172 réussis, 0 échec (dont `test/rectificatifs.test.mjs`, 6 tests). Mise en ligne en attente de l'accord du porteur du projet.

## Devise des formulaires 4 (27 décembre 2026, Claude)
- Demande du porteur du projet : corriger les montants en réaux affichés en dollars. Cause : le formulaire 4 n'a pas de champ de devise et `currencyOf` renvoyait « USD » pour toute ligne SEC.
- Fait : `declaredCurrency` (`lib/form4.mjs`) lit la note qui énonce la devise des montants (Cosan, « Amounts stated in Brazilian reais. » : 502 400 R$ et non dollars) et marque « devise non précisée » un titre de la Bourse de São Paulo sans note (Bradesco, BBDC4). Une conversion en dollars notée par le déclarant garde le dollar. Recalcul à chaque lecture, donc l'état stocké est corrigé sans nouvelle collecte. Devise étrangère : jamais convertie, exclue des classements par montant et des valorisations en dollars, totaux séparés par devise.
- Contrôle sur les 6 484 lignes SEC de la branche `donnees` du 27 décembre : 3 lignes requalifiées (1 Cosan, 2 Bradesco), aucune autre. Sites construits avant et après : seules changent les fiches Cosan, Bradesco et de leurs deux déclarants, l'annuaire des sociétés, « Mes sociétés » et les scripts d'affichage.
- Tests exécutés : `npm test` → 166 réussis, 0 échec (dont `test/devises.test.mjs`, 6 tests sur lignes réelles). Documents non relus sur sec.gov (accès refusé depuis l'environnement Claude). PR #46 fusionnée `39de8d8`, CI verte ; production à constater.

## Calendrier financier documenté (20 décembre 2026, Codex)
- PR #28 fusionnée 0f656ee, CI 124/124, déploiement 50614408158 réussi. Production /relations-fortunes/ : canonique correcte, 37 lignes et 37 liens vers le registre SEC.
- Premier registre éditorial de dates annoncées : LVMH (janvier 2027, jour inconnu) et TotalEnergies (10 février, 23 avril, 23 juillet, 28 octobre 2027). Agendas et ISIN vérifiés sur les sites des émetteurs le 20 décembre ; sources URL dans config/calendrier-financier.json. Pas de nouvelle collecte automatique ni service externe. J−30 indicatif seulement pour dates annuelles/semestrielles exactes : 11 janvier et 23 juin 2027 pour TotalEnergies. Guide AMF et règlement UE 2024/2809 cités ; pas de réouverture présumée, aucune décision d'investissement. Dates périmées écartées, source de plus de 30 jours à revérifier, calcul désactivé et page noindex si toutes périmées. Rattachement des fiches AMF par ISIN unique, liens depuis annuaires/analyses et llms si fraîcheur suffisante.
- Tests locaux sur copie partielle : 35/35, build réussi, deux repères vérifiés. CI complète et production à confirmer. Actualisation éditoriale manuelle à organiser, aucun coût.
- Reste : étendre les calendriers aux sociétés sous MAR sur sources émetteurs, traitement des dates de publication effective et politiques internes seulement documentées ; Worker historique, GA4, indexation, couverture 144/13D/G/13F/FSMA, diffusion ; registre P0–P4/GEO conservé.

## Registre des relations financières SEC (20 décembre 2026, Codex)
- PR #27 fusionnée 454a46d, CI 122/122, déploiement 50613949457 réussi. Vérifications publiques : Renault (11 documents AMF), Quitterie de Pelleport (fonction déclarée, deux documents, historique et liens PDF).
- Nouveau lot : registre /relations-fortunes/ et maillage des fiches existantes par couples CIK déclarant/émetteur du référentiel relevé le 9 décembre. 37 couples et 32 CIK distincts calculés sur la copie locale du référentiel. Rôle et date historiques, lien registre SEC ; aucune déduction de détention ou de mandat actuel. Collisions d'identifiants, dates incohérentes et fiches noindex exclues des liens ; règles familiales AMF séparées. Liens depuis les trois annuaires, llms.txt et llms-full.txt ; sitemap automatique. Aucun ancien dépôt touché.
- Tests locaux sur copie partielle : 33/33, build sans données réussi, 2 tests ciblés après correction de présentation. CI complète et production à confirmer. Aucun service supplémentaire.
- Reste : calendrier des résultats et périodes d'abstention avec sources émetteurs, vérification juridique ; contrôle Worker historique et indexation, GA4 effectif, couverture 144/13D/G/13F/FSMA, diffusion éditoriale ; registre P0–P4/GEO conservé.

## Historiques des entités (20 décembre 2026, Codex)
- PR #26 fusionnée abef2d0, CI 120/120, déploiement 50613539835 réussi. En production, panneau de consentement fixe intégralement visible (789–924 px dans une fenêtre de 936 px), retrait du consentement : zéro script GTM après rechargement. Réception GA4 encore à contrôler.
- Nouveau lot : historique mensuel des lignes de déclarations par société et déclarant, documents distincts et exemple officiel par période, dates valides et identifiants dédoublonnés, pas de mois artificiel ni de somme de devises. Fonctions documentées par société avec source par libellé et période d'opérations, pas un mandat actuel ; rapprochement par clés existantes et non par nom. Pas de nouvelle URL, pas de lien ajouté vers une fiche noindex, anciens dépôts préservés.
- Tests locaux sur copie partielle : 31/31, build sans données réussi ; 2 tests ciblés après renforcement du filtrage de l'identité. CI complète et production à confirmer. Aucun service supplémentaire.
- Reste : contrôle du Worker historique (erreur JS et indexabilité), GA4 effectif, enrichissement identités sur pièces, couverture 144/13D/G/13F/FSMA, calendrier blackout sourcé, diffusion éditoriale ; registre P0–P4 et GEO conservé.

## Suivi indexation et mesure (20 décembre 2026, Codex)
- PR #25 fusionnée 813adcb ; CI 120 tests, déploiement 50610268745 réussi.
- OpenSEO / Search Console : accueil indexé, canonique correcte ; 9 autres URL inspectées encore inconnues de Google. Cela ne démontre pas un blocage global. GA4 propriété 571069193, flux G-CCZTNC5RMN créé le 19 décembre à 22:50 UTC ; rapport 13–19 décembre sans ligne. Réception effective et configuration interne GTM encore à confirmer.
- Test navigateur sur /milliardaires/stephen-schwarzman/ : canonique correcte, meta robots index,follow ; aucun script Google avant acceptation ; exactement un script GTM-K8LLL94N après. Le panneau se situait à 9039 px du haut pour une fenêtre de 936 px. Correction : panneau fixe visible dès l'arrivée, boutons de choix équivalents, préférences accessibles en pied de page, aria-controls et aria-expanded ; pas de second traceur. Tests locaux sur copie partielle : 29 réussis, build sans données réussi. CI complète et production à confirmer.
- Worker du domaine non redéployé : version effectivement active non vérifiée. Erreur JavaScript observée sur la fiche historique (addEventListener sur null) à investiguer. Ne pas modifier les anciens dépôts. Aucun coût supplémentaire.

## Cycle achats convergents et concentration (20 décembre 2026, Codex)
- PR #24 fusionnée 4e94c68, CI 118/118, déploiement 50609742475 réussi. Pages publiques contrôlées : SEC 3261/5249 lignes de cession (62,1 %) avec mention 10b5-1 détectée ; AMF 29/255 lignes (11,4 %) à intervalle supérieur à trois jours du lundi au vendredi (hors jours fériés non retranchés, aucune infraction déduite).
- Nouveau lot : deux études sur douze semaines civiles, convergence de déclarants distincts et documents officiels distincts par société-semaine-source (identifiant SEC, nom circonscrit à l'émetteur AMF, exclusion dépôts conjoints/plan automatique/proches signalés) ; concentration des lignes par société, sens et source, parts top 1/5/10. Pas de somme de devises, ni rendement, ni inférence de coordination. Exemples documentés avec liens vers les pièces et fiches sociétés ; CSV agrégés, Dataset, indicateurs, méthode, maillage et llms.txt.
- Tests locaux sur copie partielle : npm test 29 réussis, build réussi sans données ; après précision de l'association de deux documents distincts à deux déclarants, 4 tests ciblés réussis. CI et production à confirmer. Aucun service supplémentaire.
- Reste : contrôle indexabilité Worker historique, GA4/GTM, chronologies et enrichissement des identités, couverture 144/13D/G/13F/FSMA, calendrier blackout sourcé, diffusion éditoriale et registre P0–P4/GEO ci-dessous.

## Cycle études originales (20 décembre 2026, Codex)
- PR #23 fusionnée e341dce, CI 116/116, déploiement 50609137116 réussi ; build réel : 1517 sociétés, 2826 déclarants ; audit 4343/4343 fiches indexables atteignables, 0 orpheline. Domaine public et Worker historique à contrôler séparément.
- Nouveau lot : deux études statistiques originales sur 180 jours civils : mentions 10b5-1 détectées dans les lignes SEC classées cession (note, document, non détectée), intervalles AMF du lundi au vendredi entre opération et réception (0–3, 4–10, 11–30, >30, inconnu). Calcul des pourcentages avec dénominateurs explicites, dates et sources contrôlées, doublons exclus. Aucune conclusion juridique ni performance ; jours fériés non déduits, collecte partielle. CSV agrégés, tableaux avec indicateurs visuels, Dataset et liens depuis les guides, baromètres et llms.txt. Aucune ligne admissible = noindex, aucun CSV.
- Tests locaux sur copie partielle : npm test 27 réussis, 0 échec ; npm run build réussi sans données. Deux tests ciblés réussis après correction grammaticale. CI complète et production à confirmer. Aucun service supplémentaire.
- Reste : étude descriptive achats convergents et concentration, chronologies, couverture Form 144/13D/G/13F/FSMA, calendrier blackout sourcé, plus le registre P0–P4 et GEO ci-dessous.

## Cycle maillage et annuaires (20 décembre 2026, Codex)
- PR #22 fusionnée e8f97b3, CI 114 tests réussis, déploiement 50608656018 réussi, baromètre hebdomadaire vérifié sur le domaine public avec données réelles.
- Nouveau lot : annuaires alphabétiques statiques des sociétés et déclarants, liens réciproques depuis les fiches documentées, liens entre déclarants d'une même société sans inférence de relation personnelle, homonymes distincts. Groupes de moins de cinq fiches noindex, aucun annuaire vide généré.
- Audit automatique de la joignabilité des fiches indexables depuis les deux annuaires, blocage du build en cas de fiche orpheline. L'audit ne couvre pas les pages historiques du Worker ni les liens externes ; contrôle de production et sitemap complet restent à poursuivre.
- Flux Atom des opérations exceptionnelles annoncé dans le head et le pied de page, liens vers baromètres dans le pied de page.
- Tests locaux sur copie partielle : npm test 25 réussis, 0 échec ; npm run build réussi sans données, 0/0 fiches, 0 orpheline (non représentatif de la production). Aucun coût supplémentaire, aucune collecte relancée. CI et déploiement à confirmer.
- Le registre P0–P4 et GEO ci-dessous reste actif. Priorités suivantes : contrôle indexabilité Worker historique, GA4/GTM et Search Console, enrichissement études/chronologies et calendrier blackout sourcé.

## Cycle baromètre hebdomadaire (20 décembre 2026, Codex)
- PR #21 fusionnée au commit 8d66f55 ; CI 112/112 et déploiement 50561686360 réussis, llms.txt vérifié publiquement.
- Search Console (OpenSEO gratuit) : le 20 décembre à 07:54 UTC Google a exploré l'accueil HTTPS, indexé avec sa canonique. Six rubriques inspectées (sociétés, dirigeants, analyses, baromètre, milliardaires, élus) toujours inconnues de Google. Rapport 20/11–17/12 : 4 clics et 52 impressions accueil HTTPS, 37 impressions HTTP, aucune autre page remontée dans ce rapport. Ne pas confondre avec l'index exhaustif.
- Nouveau lot : baromètre hebdomadaire SEC/AMF sur douze semaines civiles, comptages documentés par source, classement des dix sociétés les plus représentées dans la dernière semaine observée par source, liens vers fiches, baromètre mensuel et flux ; maillage depuis les annuaires et analyses et llms.txt. Aucune extrapolation ni somme monétaire. Page sans données noindex.
- Tests locaux sur copie partielle : npm test 23 réussis, 0 échec ; npm run build réussi sans données ; après précision de la semaine civile en cours 2 tests ciblés réussis. CI et production à confirmer. Aucun coût supplémentaire, aucune collecte relancée.
- À poursuivre : registre P0–P4 et GEO ci-dessous, en particulier inspection GSC après exploration, diffusion sans prospection non autorisée, qualification des données de marché et calendrier blackout vérifié.

## GEO et registre des travaux restant à livrer (20 décembre 2026)
- Lot P0–P4 #20 fusionné 22f1535 ; 109/109 tests CI, build et déploiement 50560187925 réussis. Baromètre public contrôlé (19 lignes de tableau, canonique correcte). GA4 connectée mais aucune page vue dans le rapport arrêté au 19 décembre.
- Nouveau lot : llms.txt et llms-full.txt en Markdown (proposition de format, pas garantie de citation), résumés factuels de 30 jours sur fiches indexables, montants bruts connus par devise, sans inférence de fortune/salaire/intentions. Dataset sur baromètre SEC/AMF et page publique élus (conditions de réutilisation via Sources, aucune licence ouverte non attestée), trimestre agrégé, Atom opérations exceptionnelles (cessions > 5 M EUR par dépôt, retard AMF signalé > 30 jours ouvrés, achats convergents d'au moins deux déclarants identifiés). Aucun export élus payant, ni diffusion à des médias sans accord. Robots existant Allow: / conservé.
- Tests locaux sur copie partielle : 21 tests réussis, build réussi sans état de collecte, puis 3 tests GEO réussis après correction grammaticale. CI complète et production à confirmer. 
- Registre de suivi P0 : inspecter pages profondes GSC et sitemap, GA4/GTM réception et dédoublonnage sur domaine racine et historique, audit orphelines, métadonnées/annuaires du Worker, redirections anciennes utiles, Core Web Vitals et indexabilité par familles.
- P1 : enrichir maillage sociétés/dirigeants/milliardaires/groupes et filiales uniquement par identifiants vérifiés, chronologies et sources, titres et H1 longue traîne sans modifier URLs existantes, recherche de requêtes via GSC gratuite, clusters, images identifiées/licences et accessibilité.
- P2 : classement et baromètre hebdomadaire, mensuel et trimestriel (trimestres désormais agrégés, CAC 40/secteurs exige une classification datée vérifiée), graphiques, concentration des opérations, études achats groupés et 10b5-1, délais (sans accusation et sans extrapolation), archives/export agrégé, évaluation couverture réelle 144/13D/G/13F/FSMA. Pas de résultats de rendement inventés.
- P3 : préparer diffusion éditoriale LinkedIn, X si autorisé, infographies, vidéos, Lettre du matin, presse et backlinks naturels, flux Atom et citations IA. Ne pas contacter de journalistes ni créer de comptes sans accord. Aucun classement ou citation garantis.
- P4 : radar quotidien OpenSEO/GSC sans crédit payant, vérifier remontées Analytics, détection erreurs et opportunités, tests inscription/délivrabilité Lettre du matin, Intelligence Pro selon fonctionnalités réelles, affiliation et publicité après trafic et autorisation. Aucun paywall nouveau : le CSV agrégé existant reste public.
- GEO restant : Dataset correspondant aux routes Wall Street/Paris du Worker historique si leurs données visibles sont vérifiées ; NewsArticle seulement pour véritables actualités sourcées, jamais ClaimReview sans vérification de fait, ni licence ouverte inventée. Module blackout : établir calendriers officiels des résultats et règles du marché/émetteur, exceptions et dates fiables, ne pas annoncer un droit universel à traiter ni automatiser des dates supposées. Vérifier comportement des crawlers au niveau domaine historique sans élargir aux données privées.

## Cycle P0–P4 (20 décembre 2026, Codex)
- Diagnostic gratuit via OpenSEO, projet 418efbb4-a12f-4274-90df-2c2c1decd602. Search Console : du 20/11 au 17/12, 4 clics et 52 impressions sur HTTPS accueil ; HTTP 0 clic, 37 impressions. Inspection : accueil envoyé et indexé, canonique Google HTTPS correcte ; sociétés, dirigeants, analyses, observatoire et explorer inconnus de Google. Cela ne prouve pas l'absence de toute autre URL indexée.
- GA4 : propriété Actualites.fr connectée, un flux web G-CCZTNC5RMN, trois événements clés ; contrôle de la réception des événements réels et de GTM toujours nécessaire.
- PR #19 : fusion b312fd7, CI 106/106, déploiement 50559091192 réussi, six articles publics contrôlés.
- Nouveau lot : navigation vers annuaires, analyses et baromètre ; canoniques des pages générées, BreadcrumbList, Organization/Person seulement lorsque identifiants et rôle le permettent ; contrôle cohérence sitemap/noindex au build ; baromètre mensuel des lignes documentées, CSV agrégé, flux Atom des analyses. Aucun résultat de performance financière, aucune donnée payante ni dépense supplémentaire.
- Tests locaux sur copie partielle : npm test 18 réussis, 0 échec ; npm run build réussi sans état de collecte. CI complète et production à confirmer. 
- Restent : indexation Google des pages profondes, Worker historique et méta-descriptions, Core Web Vitals, qualification des sources et licence des photos, études sectorielles (données de secteurs vérifiées requises), diffusion externe et monétisation. Ne créer aucun compte ni envoyer de messages sans accord.

## État complémentaire (20 décembre 2026, Codex)

- Six guides documentaires préparés sur la branche `codex/publication-analyses-20261220` : SEC 10b5-1/Form 144, MAR/AMF, apport-cession, STOCK Act, achats groupés et délais réglementaires. Sources primaires et académiques liées, citations reformulées, aucune affiliation fictive ; aucune étude de rendement prétendument réalisée.
- Rubrique /analyses/, six pages Article, canoniques, sitemap généré, liens contextuels sur fiches et accès pied de page. Les textes sources non validés restent hors de main.
- Tests locaux sur copie partielle : `npm test` : 15 tests, 15 réussis, 0 échec ; `npm run build` : succès, sans données collectées (0 sociétés, 0 déclarants). CI complète et production à confirmer avant déclaration de mise en ligne. Aucun nouveau service ni coût demandé.

## État courant (21 décembre 2026, Codex)

En revue sur codex/historiques-montants-justificatifs : montants mensuels et justificatifs sur les fiches. Aucun déploiement.

PR #31 déployée. Collectes AMF et FSMA fonctionnelles au contrôle du 20 décembre 23:49 UTC. Suivi de la découverte par Google dans le journal.

### Situation antérieure (13 décembre 2026, Claude)

| Élément | État vérifié |
|---|---|
| Dépôt | **Officiel et en production : `actualitesfoff/actualites-fr`** (public, créé le 12 déc. 2026 par le porteur du projet). Historique complet de `recherchefr/actualitesfr` repris par la PR #1 (fusion avec commit de fusion `e14ef6b`, 12 déc. 22:31 UTC). Branche `donnees` copiée telle quelle de l'ancien dépôt (`228b966`) avant la première collecte. `recherchefr/actualitesfr` : à archiver par le porteur du projet (Claude n'y a plus accès en écriture depuis le 12 déc.) ; sa collecte tourne encore en parallèle tant qu'il n'est pas archivé. |
| Tests | `npm test` : 97 réussis, 0 échec (13 déc. 00:05 UTC, environnement Claude), dont `test/deploiement.test.mjs` (scripts des workflows Cloudflare contre une imitation locale de l'API). `actionlint` 1.7.12 avec ShellCheck 0.11.0 : aucun avertissement sur `pages.yml` et `contact.yml`. |
| Collecte | **Dépôt officiel** : première collecte le 12 déc. à 22:35 UTC (lancée à la main, run 49035208765, succès en 27 s), état repris de l'ancien dépôt : SEC, AMF, Sénat ok, Chambre relue toutes les 6 h (dernière lecture 21:29 UTC), GDELT en pause (429), GLEIF inactif, X désactivé ; commit `4949db7` sur `donnees`. Planifiée ensuite à :17. Ancien dépôt, 12 déc. : exécutions planifiées réussies sur `recherchefr/actualitesfr` (12:23, 14:39, 16:27, 18:16, 19:40, 21:28 UTC, environ toutes les 2 h malgré le cron horaire) ; sources au passage de 21:29 UTC : SEC, AMF, Chambre et Sénat ok, GDELT en pause (429), GLEIF inactif depuis le 9 déc., X désactivé. Historique du 9 déc. : workflow `collect.yml` horaire (cron :17) vers la branche `donnees`, exécutions réelles constatées le 9 déc. (17:35, 17:43, 17:55, 18:05 UTC à la main ; 19:27 UTC première exécution planifiée constatée). À 19:27 la SEC a répondu 429 dès le premier appel (12 appels ignorés par le coupe-circuit) : à surveiller, l'adresse partagée de GitHub Actions peut être limitée par la SEC. GDELT : budget de 8 appels par exécution et pause de 3 h après un 429 (constaté à 18:05 : pause jusqu'à 21:05 UTC). Index EDGAR des 2 à 4 déc. en erreur avant le correctif de PR #4 : relus automatiquement 3 h après (à constater). |
| Dirigeants (Form 4) | Validé en réel le 9 déc. : première collecte GitHub (518 dépôts, 483 transactions du portefeuille), 3 transactions contrôlées contre le XML SEC (identiques). Flux « Latest Filings » ajouté (PR #1) : l'index quotidien arrive avec plusieurs jours de retard et répond 403 quand il manque. |
| AMF | Lecteur livré (`lib/amf.mjs`, `lib/pdf.mjs`) : liste BDIF, PDF convertis par pdftotext, lecture prudente (remises d'actions de performance, allers-retours, ventes liées à un plan, hors marché, déclarations tardives). Validé en direct depuis l'environnement Claude le 9 déc. (40 déclarations, 0 erreur) et depuis GitHub Actions le 9 déc. à 17:55 UTC (61 appels, 0 erreur : pas de blocage des IP non françaises constaté). |
| Marque et home | Nom du site : Actualites.fr (sans accent), sous-titre « Actualités financières » (demande du porteur du projet, 9 déc.). Home : bandeau d'état en direct, salle de scan (comptes à rebours marchés, scan, lettre ; radar des opérations sur 7 jours ; journal du dernier passage), Wall Street avant Paris. Calendriers NYSE et Euronext Paris 2026 et 2027 dans `lib/marches.mjs`, à prolonger fin 2027. |
| Site | **En ligne sur https://actualites.fr depuis le 13 déc. 2026 à 11:50 UTC** (Worker `actualites-domaine` du compte historique, relais vers Pages) et https://actualites-fr.pages.dev/ (Cloudflare Pages, compte du site, constaté le 12 déc. à 22:33 UTC : HTTP 200, en-têtes `x-robots-tag: noindex, nofollow`, `x-content-type-options: nosniff`, `referrer-policy: strict-origin-when-cross-origin`, mentions légales « hébergé par Cloudflare, Inc. (service Cloudflare Pages) »). Reconstruit après chaque collecte (runs 49034791167 puis 49035262596, succès). Pages générées depuis la branche `donnees` : home, Radar, sociétés, dirigeants, annuaires, lettre du matin et archive, élus, milliardaires, pages légales, contact, Intelligence Pro, recherche (`recherche/` : sociétés et dirigeants par nom, symbole, ISIN ou CIK ; index Pagefind construit au build, 2 547 pages indexées le 12 déc., recherche exécutée dans le navigateur) (build du 12 déc. : 954 sociétés, 1 593 déclarants, 2 587 fichiers sur 20 000 permis). Domaine actualites.fr inchangé (ancien site). |
| Lettre du matin | Arrêtée par la collecte dans `public/lettres/<date>.json` au premier passage après 6 h (Paris) chaque jour ouvré, jamais réécrite ; attente jusqu'à 10 h si SEC ou AMF en retard, puis publication avec avertissement. Lettres arrêtées constatées : 9, 10 et 11 déc. (celle du 11 à 06:56 UTC) ; aucune le samedi 12. Aucun envoi par e-mail. |
| Lecture prudente | Requalifiés : achats automatiques ESPP, réinvestissement de dividendes, plan retraite (sortis des achats et des achats groupés : les 30 « acheteurs » TSMC du 9 déc. étaient l'ESPP) ; signalés : ventes pour régler l'impôt, date d'opération postérieure à la déclaration (Eramet). Proches d'un dirigeant (personnes physiques) : nom non repris, aucune page. |
| Élus américains | Chambre des représentants (PR #11) et Sénat (PR #14). Chambre : index du Clerk relu toutes les 6 h, rapports PTR des 60 derniers jours, 25 par passage ; constaté en production le 9 déc. à 21:21 UTC (20 rapports, 152 opérations, 5 papier). Sénat : site eFD, conditions d'utilisation acceptées au nom du projet par son porteur le 9 déc. 2026 ; session, liste des PTR reçus depuis 60 jours, 20 rapports par passage ; validé en réel depuis l'environnement Claude le 9 déc. à 22:02 UTC (19 appels sans erreur, 17 rapports, 156 opérations), constaté en production le 9 déc. à 22:07 UTC (19 appels, 0 erreur) et toujours ok le 12 déc. L'État du sénateur n'est pas donné par la liste eFD. Partie gratuite uniquement (5 U.S.C. § 13107(c)). |
| Milliardaires | Page `milliardaires/` : 200 fortunes Forbes 2026, 32 reliées par CIK relevé le 9 déc. sur les pages « Ownership » de la SEC, 3 familles par règle AMF (LVMH, L'Oréal, Kering), 31 groupes cotés suivis (`config/milliardaires.json`). Déclarations conjointes (fonds Blackstone, Berkshire) et détention indirecte signalées. Collecte : lignes de ces personnes et groupes gardées 400 jours (portée `milliardaire`, 10 lignes requalifiées constatées à 21:21 UTC). |
| Pied de page et pages légales | Pied de page commun (home injectée au build, pages) ; pages `a-propos/`, `methode/`, `sources/`, `corrections/`, `mentions-legales/`, `cgu/`, `confidentialite/`, adaptées de `legal.json` de l'ancien site. Directeur de la publication : « Pierre Thoney », orthographe confirmée par le porteur du projet le 9 déc. 2026 (22:41, heure de Bruxelles). Adresse électronique retirée du pied de page et des pages (demande du porteur du projet, 9 déc.) : formulaire `contact/` à la place ; adresse conservée dans les mentions légales seules (LCEN, art. 19 : adresse électronique de l'éditeur exigée pour une activité de commerce électronique). |
| Formulaire de contact | **En service** : Worker https://actualites-contact.actualites-fr.workers.dev (sous-domaine workers.dev `actualites-fr` créé par le workflow), base D1 `actualites-contact`, purge quotidienne. Constaté le 12 déc. à 22:37 UTC : `/sante` → `{"ok":true}` ; origine étrangère → 403 `origine` ; champs manquants → 422 `requis` ; message de test complet → 201 (référence 9553E29E, « Test technique Claude », à supprimer dans la console D1). La page `contact/` envoie au Worker depuis le build de 22:36 UTC (`data-endpoint` renseigné). Au premier déploiement, le Worker a mis plus de 2 min à répondre (sous-domaine neuf) : le workflow l'a signalé et le build suivant a pris l'adresse. Lecture des messages : console D1 (`worker/contact/LISEZMOI.md`). |
| Intelligence Pro | Page `intelligence/` : statut honnête par fonction (disponible, en préparation, prévu), cas d'usage, couverture relevée au build (sociétés, déclarants, documents lus, rapports d'élus, fortunes reliées, état des sources), garde-fous, offres ; appel « Demander une démonstration » vers `contact/?objet=pro`. Reprend l'esprit de /intelligence/ de l'ancien site, qui reste en ligne et intact. |
| X | Désactivé (pas de compte développeur ni de budget). |
| Coûts | 0 € constaté. |
| Anciens dépôts et comptes | `verityWt/actualites-milliards` : plus la source de vérité, fiches milliardaires intactes. Compte Cloudflare partagé de l'ancien site (68 Workers, dont `actualites-domaine` qui sert actualites.fr) : c'est celui auquel le connecteur Cloudflare de Claude est relié ; ne pas y toucher. Compte Cloudflare du site : `02e01f5b7cc77c08edc2e377d371e50d` (fourni le 12 déc.), joignable uniquement par le jeton à venir. |

## Décisions en attente du porteur du projet

1. Valider le persona et l'offre (`docs/concurrence-et-positionnement.md`), dont la priorité redonnée à l'AMF et la FSMA.
2. **Archiver `recherchefr/actualitesfr`** (Settings > General > Archive this repository, depuis le compte recherchefr) : arrête sa collecte et son site en double, garde l'historique et les fichiers lisibles.
3. Compte développeur X et plafond mensuel (dans 25 €/mois).
4. Outil de lettre : Brevo retenu (voir 7).
5. Bascule du domaine actualites.fr : **validée le 13 déc.** (« mets le site en ligne avec cette version dès maintenant ») ; en cours (voir Journal).
6. Avis juridique : RGPD pour l'offre Pro ; élus américains.
7. **Brevo et UptimeRobot** (accord du 12 déc. ; comptes créés par le porteur du projet, sessions ouvertes le 12 déc. à 23:08 UTC). Faits par Claude dans le navigateur du porteur du projet le 12 déc. vers 23:15 UTC : UptimeRobot, sondes HTTP toutes les 5 min « Actualites.fr : site » (https://actualites-fr.pages.dev/) et « Actualites.fr : formulaire de contact » (https://actualites-contact.actualites-fr.workers.dev/sante), alerte par e-mail à l'adresse du compte (une sonde « actualites.fr » existait déjà) ; Brevo, domaine d'envoi `lettre.actualites.fr` ajouté (non authentifié), liste « Lettre du matin » (n° 3). Restent au porteur du projet : vérifier son téléphone dans Brevo (exigé avant le premier envoi) ; ajouter dans la zone actualites.fr (ancien compte Cloudflare, en « DNS only ») : TXT `lettre` = `brevo-code:3649aefa82fe1d56edf00321ea280b7b`, CNAME `brevo1._domainkey.lettre` → `b1.lettre-actualites-fr.dkim.brevo.com`, CNAME `brevo2._domainkey.lettre` → `b2.lettre-actualites-fr.dkim.brevo.com` (DMARC déjà conforme selon Brevo) ; créer une clé API Brevo et l'enregistrer comme secret `BREVO_API_KEY` du dépôt.
8. Numéro de téléphone de l'hébergeur GitHub (données servies par GitHub) non repris faute de source officielle.

## Priorités

1. Bascule faite le 12 déc. (voir Journal). Reste : archivage de l'ancien dépôt par le porteur du projet ; passer
   `actions/checkout` et `actions/setup-node` en v5 (avertissement « Node.js 20 is deprecated » sur chaque run).
   Si la SEC répond 429 depuis GitHub Actions : pause courte et reprise à l'exécution suivante, comme pour GDELT.
2. Formulaire 144 : lu (24 déc. 2026, voir Journal). Suite : contenu des Schedule 13D et 13G.
3. Alertes par société suivie (liste de surveillance du client), flux Atom par société : base de l'offre Pro.
4. GDELT : si la pause reste la règle depuis GitHub Actions, passer aux fichiers bruts GDELT 2.0 (sans limite de débit).
5. FSMA (Belgique).
6. 13F trimestriel ; État des sénateurs (liste eFD par État, une fois par semaine).
7. X Spaces et publications, derrière le plafond budgétaire.

## Modèle d'entrée de relais

```
### AAAA-MM-JJ HH:MM UTC, <agent> (<modèle si connu>)
- Commits : <hash court> <message>
- Tests exécutés : <commande> → <sortie réelle résumée>
- Collecte réelle : oui/non, sources OK, sources en erreur, fraîcheur
- Déploiement constaté : oui/non, URL vérifiée
- Coûts et quotas : <montants constatés ou « aucun »>
- Fait : <liste courte>
- Non fait / bloqué : <liste et raison>
- Prochaine priorité : <une ligne>
```

## Journal

### 2026-12-28 10:45 UTC, Claude (Opus 5.6) : fortunes françaises dans les registres croisés
- Demande du porteur du projet (28 déc.). Branche claude/fortunes-francaises. L'API de l'AMF répond de nouveau (61 appels, 0 erreur au passage de 09:16 UTC).
- Collecte : `config/milliardaires.json` porte les jetons BDIF de LVMH, Christian Dior, L'Oréal, Kering et Unibail-Rodamco-Westfield. Leur liste (paramètre `Jetons`) est relue une fois par jour sur 395 jours, dans le plafond AMF_MAX_DOCS. L'historique repris n'alimente ni le journal ni le compteur du jour.
- Rattachement : nom de famille du déclarant ou de la personne à laquelle la société déclarante est liée. Ajout de Xavier Niel (Rock Investment sur Unibail-Rodamco-Westfield).
- Lecteur AMF corrigé sur pièces réelles (quatre fixtures) : accord d'options sans prix (2026DD1095783) lu à tort comme remise d'actions, vente à terme avec nantissement (2026DD1104322) lue à tort comme cession, prix et volume inversés (2026DD1097729) remis en ordre et signalés.
- Constaté sur une copie de `donnees`, AMF réelle et autres sources coupées : historique complet en deux passages (66 puis 60 appels, 0 erreur), puis un appel par passage. Lignes AMF : 460 puis 535.
- Résultats : Arnault, 659,5 M€ d'achats LVMH en 18 déclarations du 28 janv. au 12 mars 2026 ; Niel, 675 M€ d'acquisitions Unibail avec couverture par options ; Pinault, nantissement de 1 600 000 titres Kering par Artémis ; L'Oréal, aucune opération de la famille Bettencourt Meyers, seulement celles d'autres déclarants.
- Tests exécutés : `npm test`, 190 réussis, 0 échec. Build : 40 fiches enrichies, 3652/3652 fiches atteignables. Fiche Arnault et synthèse contrôlées dans Chrome (1280 et 390 px).
- Rattrapage du journal : PR #45 fusionnée le 24 déc. (`2985766`, run 51556217609 réussi), fiche Buffett constatée à jour.
- Reste : Wertheimer (Chanel) et Besnier (Lactalis) sans déclaration AMF trouvée par recherche de nom.

### 2026-12-24 09:30 UTC, Claude (Opus 5.6) : registres croisés en production, cache des fiches
- PR #44 fusionnée `dd840d0` avec l'accord du porteur du projet ; run Pages 51555412766 réussi. Constaté : `/fortunes-croisees/` 200, présente au plan du site, CSV de 26 opérations ; bloc présent sur 35 fiches sur 36.
- Fiche Warren Buffett : copie en cache sans le bloc (`s-maxage=86400` hérité de l'ancien site, `cf-cache-status: HIT`) ; bloc présent avec un paramètre d'adresse et sur pages.dev. Correctif proposé sur claude/cache-fiches : une heure de cache partagé pour les fiches enrichies. À fusionner après accord.

### 2026-12-24 08:50 UTC, Claude (Opus 5.6) : registres croisés sur les fiches milliardaires
- Demande du porteur du projet (24 déc.) : apporter du contenu nouveau sur les milliardaires avec des données croisées.
- Branche claude/fortunes-croisees. `lib/croisements.mjs` produit `/fortunes-croisees/` (synthèse, CSV sans élus) et un fragment `croisements/<fiche>.txt` par fortune, inséré par `site/_worker.js` avant la revue de presse des fiches. Ancien dépôt non modifié, aucun KV, aucun service ajouté.
- Croisements : cessions rapportées à la fortune Forbes, dons chiffrés au prix inscrit par un déclarant de la même société et catégorie (cinq jours au plus), principale ligne restante, autres dirigeants sur 90 jours, avis 144, élus distincts sur douze mois. Ventes de fonds déclarées conjointement tenues à part.
- Rattachements ajoutés : John Doerr (CIK 0001032455) et Patrick Collison (CIK 0002067148) sur formulaires 4 ; groupes SpaceX et Viking ; héritières Walton sur Walmart.
- Tests exécutés : `npm test`, 160 réussis, 0 échec. Build sur `donnees` du 24 déc. 03:00 UTC : 36 fiches enrichies, 3944/3944 fiches atteignables. Fiche Samueli et synthèse contrôlées dans Chrome (1280 et 390 px), sans débordement. Don Buffett du 16 nov. (9 225 000 titres B) relu dans le XML de la SEC : conforme.
- Mesure du 26 nov. au 23 déc. (GA4) : 12 utilisateurs, 60 vues ; 2 sessions organiques entrées par des listes de milliardaires, aucune par une fiche. Search Console : cinq adresses milliardaires inspectées, toutes « inconnues de Google ». L'indexation est le premier frein.
- Reste : soumettre les plans du site dans Search Console (porteur du projet ou PR #34), élargir les rattachements au-delà de 36 fortunes, historique avant décembre 2026 des groupes non suivis au départ.

### 2026-12-24 03:20 UTC, Claude (Opus 5.6) : « Mes sociétés » en ligne
- PR #42 fusionnée (9579184), CI réussie, site publié. Contrôlé sur https://actualites.fr en 375 px : /mes-societes/ (résultat, trois boutons), six pages /guide/, /intelligence/ (lettre par e-mail « Disponible »), aucun débordement ni erreur JavaScript. Le vrai formulaire de la lettre est toujours servi à l'accueil et l'aide à la saisie y propose gmail en premier. Aucun formulaire envoyé pendant l'essai.
- Remplace les mentions « non publié » et « non publiée » des quatre entrées du 23 et du 24 déc. sur la branche claude/mes-societes.
- Reste : récupérer le code actif du Worker actualites-domaine ; revoir la Confidentialité avant tout sponsor dans la lettre ; publicités éteintes (config/publicites.json) sans accord écrit et programme accepté.
- Le porteur du projet clôt le sujet dans le projet Consommateurs.fr : pas d'autre chantier ouvert depuis ce projet.

### 2026-12-24, Claude (Opus 5.6) : lettre du matin par e-mail annoncée comme disponible
- Même branche claude/mes-societes. Le porteur du projet confirme le 24 déc. que la lettre part par e-mail : page Intelligence Pro corrigée (fonction « Disponible », offre Lecteur). Envoi non contrôlé par Claude.
- main du 24 déc. (PR #36 et #38) intégré à la branche. npm test : 145 réussis, 0 échec ; build réussi sur les données du 23 déc. 13:13 UTC. Droit d'écriture accordé à verityWt : branche déposée, sans PR ni publication.
- Accord du porteur du projet pour publier (24 déc., « Publier maintenant »). main avec #39 à #41 intégré avant la PR.
- Formulaire de la lettre, constaté le 24 déc. à 01:03 UTC : actualites-fr.pages.dev sert le formulaire inactif de site/index.html, actualites.fr le remplace par le vrai (POST /lettre/inscription/), de même que la section Lettre du matin de la page Confidentialité. Le remplacement se fait donc dans la couche du domaine, sans doute le Worker actualites-domaine, dont la version active diffère de worker/domaine/index.js et reste à récupérer. En attendant, garder ces deux blocs du dépôt à l'identique : le remplacement peut dépendre de leur texte exact.

### 2026-12-23, Claude (Opus 5.6) : entonnoir en écrans et pages guide/, non publié
- Même branche claude/mes-societes. Demande du porteur du projet : suivre de près la mécanique des entonnoirs déjà étudiés (UTUA et un second éditeur), avec nos textes, nos visuels et notre marque. /mes-societes/ passe à une question par écran (usage, marché, société), puis bilan et trois gros boutons, « Vous restez sur Actualites.fr ». Suite en deux pages par sujet, un seul bouton en bas : guide/lettre-du-matin/, guide/lire-une-declaration/, guide/intelligence-pro/ (lib/guides.mjs). Menu replié sur ces pages.
- Remplace la version décrite plus bas : config/offre-suivi.json devient config/publicites.json (deux emplacements éteints, « haut » et « milieu », jamais sur les pages Pro).
- npm test : 145 réussis, 0 échec. Parcours complet contrôlé dans Chrome en 375 px sur les données du 23 déc. 13:13 UTC. Production non modifiée.
- Avant publication : confirmer que l'envoi de la lettre par e-mail fonctionne. La page Intelligence Pro en ligne dit qu'il n'est pas ouvert, alors que l'accueil propose l'inscription.

### 2026-12-23, Claude (Opus 5.6) : aide à la saisie des e-mails, non publiée
- Même branche claude/mes-societes. Consigne du porteur du projet pour tous ses sites : proposer les domaines courants, gmail en premier. assets/email.js agit sur tout champ type="email" (accueil et contact), sans envoi ni enregistrement. Aucun champ commune ou code postal sur ce site.
- npm test : 144 réussis, 0 échec. Parcours contrôlé dans Chrome au toucher et au clavier. Production non modifiée.
- Reste : après publication, vérifier l'aide sur le formulaire d'inscription en ligne, dont le code n'est pas dans ce dépôt.

### 2026-12-23, Claude (Opus 5.6) : page « Mes sociétés », non publiée
- Branche claude/mes-societes, base 2e3663e. Page /mes-societes/ : jusqu'à dix sociétés choisies, achats et cessions déclarés depuis 90 jours, puis suite selon l'usage (lettre, démonstration Pro, méthode et presse). Résultat affiché sans e-mail. Liste gardée sur l'appareil seulement à la demande du lecteur. Élus exclus. Liens depuis les fiches sociétés, la lettre et le pied de page.
- Emplacement d'offre unique éteint (config/offre-suivi.json) : à n'activer qu'avec l'accord écrit du porteur du projet, un programme accepté et la page Confidentialité à jour.
- Tests exécutés : npm test, 142 réussis, 0 échec. Build sur la branche donnees du 23 déc. 13:13 UTC : totaux identiques aux 1420 fiches. Parcours contrôlé dans Chrome en 390 px. Production non modifiée, coût nul.
- Constats : le site en ligne sert un formulaire d'inscription, /explorer/ et /lettre/flux.xml absents de main (probablement ajoutés par le Worker du domaine, non vérifié). La confidentialité en ligne dit que les abonnements « ne servent pas à la prospection commerciale » : à revoir avant tout sponsor. Quelques formulaires 4 n'ont pas de date d'opération lue (ex. ASP Isotopes) : la date de déclaration est affichée.
- Reste : pousser la branche (droit d'écriture refusé au compte verityWt), CI, relecture, puis vérifier après publication que /mes-societes/, /assets/suivi.js et le lien /#lettre répondent sous actualites.fr.

### 2026-12-24 01:20 UTC, Claude (Opus 5.6) : accueil servi avec les données du jour
- Accord du porteur du projet (24 déc.). `lib/accueil-statique.mjs` remplit à la construction les blocs de l'accueil (bandeau, chiffres, une, journal, classements, élus, milliardaires) avec le dernier relevé : les robots sans JavaScript ne lisent plus les exemples du 9 déc. Sans données, `site/index.html` reste inchangé. Toute modification d'un texte dans `salle.mjs` est à reporter dans ce module.
- Chiffres de la une : deux colonnes sous 1 240 px, corps réduit au-delà (« 10 894 » touchait « 302 »).
- Journal du scan : la date était en UTC et l'heure à Paris (« 23 déc. 0 h 48 » au lieu du 24) ; corrigé.
- Élus : une opération datée après son dépôt (rapport House 20035402, « 2028-02-23 ») n'est plus reprise à la une ; elle reste sur la page Élus avec son document. À vérifier sur le PDF.
- Écart constaté : le Worker `actualites-domaine` en ligne réécrit une partie de l'accueil (navigation, une, classements) et ne correspond plus à `worker/domaine/index.js`. Code à rapatrier dans le dépôt ; non lu ici (pas d'accès à ce compte Cloudflare).
- Fusionné avec #39 : l'intention de vente à la une figure aussi dans la version construite.
- Tests après fusion : `npm test`, pass 149, fail 0 ; rendu local à 390, 1024, 1240 et 1440 px, avec et sans JavaScript, sans erreur ni débordement.

### 2026-12-24 00:40 UTC, Claude (Opus 5.6) : lecture des intentions de vente (formulaire 144)
- Branche claude/formulaire-144, base 2e3663e (#35). Reportée ensuite sur f3ba222 (#38).
- Fait : `lib/form144.mjs` (lecture du XML, qualité du vendeur, plan 10b5-1, vente pour l'impôt, montants douteux), flux SEC 144 et file de lecture dans `lib/pipeline.mjs` (budget séparé, 80 par passage), page `/intentions-de-vente/`, section sur les fiches sociétés, `intentions` dans `public/dirigeants.json`, une intention réelle dans « Ce matin » sur l'accueil. Méthode, sources et Intelligence Pro mis à jour. `NOTICE144_MAX_DOCS` n'est pas relié au workflow : la valeur par défaut s'applique.
- Règle de rattachement : formulaire 4 du même CIK déclarant et du même CIK émetteur, à partir de la date annoncée. Une tolérance de deux jours, essayée puis retirée, rattachait à tort des avis quotidiens (Broadcom, Kinetik).
- Correctif : « \\n » littéral affiché en haut de l'accueil (`scripts/build.mjs`).
- Collecte réelle sur une copie locale de `donnees` : 272 avis lus, 0 erreur de lecture ; 169 suivis d'une cession déclarée. Build : 3937/3937 fiches atteignables. Rendu contrôlé dans Chrome (1366 et 390 px), 0 erreur JavaScript.
- Tests exécutés : `npm test` → 145 réussis, 0 échec.
- Déploiement constaté : oui. PR #39 fusionnée (9f97cb3), CI réussie. Collecte lancée à la main (run 51478854337) : 80 avis lus, 0 erreur (plafond par passage, le reste suit). Site publié (run 51479066979) : https://actualites.fr/intentions-de-vente/ répond 200, 80 avis du 22 au 23 déc., 21 suivis d'une cession, page au plan du site ; « \n » de l'accueil disparu. AMF toujours en 503 à 01:04 UTC. Coûts : aucun.
- Constaté sur `donnees` (23 déc. 23:49 UTC) : AMF en erreur 503, dernier succès à 16:59 UTC ; à surveiller.
- Prochaine priorité : alertes par société suivie.

### 2026-12-24 00:45 UTC, Claude (Opus 5.6) : bandeau défilant réparé
- PR #36 (accueil animé, photos) constatée en ligne sur actualites.fr. Défaut trouvé en production : `salle.mjs` remplace le contenu du bandeau par les derniers dépôts, ce qui supprimait la piste défilante. `assets/mouvement.mjs` la reconstruit maintenant à chaque remplacement. Second défaut corrigé : piste comprimée à la largeur de l'écran (`flex:none` ajouté), la boucle sautait en fin de course.
- Les dates du 9 déc. dans `site/index.html` sont le contenu statique de repli : les navigateurs affichent le dernier relevé, les robots sans JavaScript voient encore ce repli.
- AMF : HTTP 503 du site de l'AMF, dernier succès le 23 déc. à 16:59 UTC ; reprise automatique au passage suivant.
- Tests : `npm test`, pass 138, fail 0 ; rendu local avec données réelles, bureau et mobile : bandeau en mouvement après chargement des données, aucune erreur JavaScript.

### 2026-12-23 21:40 UTC, Claude (Opus 5.5) : accueil animé et photos des lieux de cotation
- Demande du porteur du projet (23 déc.) : « quelques photos réellement utiles » et un site animé « comme les grands sites modernes ».
- Photos (Wikimedia Commons, licences relevées le 23 déc. par l'API Commons) : façade du NYSE (Jean-Christophe Benoist, CC BY 3.0) en tête de « Wall Street », palais Brongniart (Arthur Weidmann, CC BY-SA 4.0) en tête de « Paris », siège de la SEC (David, dbking, CC BY 2.0) en tête de « Ce que nous calculons ». Crédit et licence affichés sur chaque photo, images appelées depuis upload.wikimedia.org (téléchargement impossible depuis l'atelier : Commons répond 429).
- Mouvement : rosace de guillochis or qui tourne lentement derrière la une (`assets/guillochis.svg`, généré, 18 Kio compressé), entrée du titre, du texte et du panneau « Ce matin » au chargement, bandeau des derniers dépôts qui défile (pause au survol et au clavier, `assets/mouvement.mjs`), chiffres de la une qui montent jusqu'à la valeur lue, photos qui se resserrent et sections qui montent à l'entrée dans l'écran (animations liées au défilement, ignorées par les navigateurs qui ne les gèrent pas). Tout est coupé si le visiteur demande moins d'animations.
- Corrigé : « \\n » littéral affiché en haut de chaque page (lien du flux des analyses injecté par `scripts/build.mjs`) ; « chaque heure » remplacé par « plusieurs fois par jour » sur l'accueil et rythme réel précisé sur la page méthode.
- Tests : `npm test` → 138 réussis, 0 échec ; rendu local (Chrome sans interface, bureau 1366 px et mobile 390 px) sans erreur JavaScript, bandeau en défilement.

### 2026-12-21, Codex : montants mensuels et justificatifs
- Branche codex/historiques-montants-justificatifs, base 7d1d809. Fiches indexables sociétés et déclarants. Liens mensuels par clé interne, cinq fiches au plus par période et tous les documents distincts. Achats et cessions par devise, sans compensation. Les lignes exclues du calcul monétaire restent dénombrées.
- Tests locaux sur copie partielle : ℹ tests 52 / ℹ pass 52 / ℹ fail 0. npm run build : Site construit dans dist/ (sans données). Trois fichiers XML SEC conformes aux SHA-256 du dépôt. Contrôle indépendant Python Decimal du Form 4 Snowflake : 30351309.77 USD, même somme dans le test Node. Fixtures uniquement.
- Production non modifiée. Coût supplémentaire nul. Avant publication, valider la CI et vérifier le rendu sur les données de collecte. Le suivi Search Console reste séparé dans la PR #34.

### 2026-12-21, Codex : découverte des fiches et anciennes adresses
- PR #31 fusionnée 4b280fa, CI 132/132. État de collecte du 20 décembre 23:49 UTC : FSMA 11 réponses réussies, AMF 1, zéro erreur pour ces deux sources.
- Search Console 13 au 20 décembre, données provisoires incluses : 56 impressions, 4 clics vers l’accueil. 9 URL internes inspectées inconnues de Google. Cloudflare 20 décembre UTC : réponses 200 sur les sitemaps. Agent contenant Googlebot (identité non vérifiée) : 27 réponses 200, 9 redirections 301, 13 réponses 404. La lecture des sitemaps par Google reste à vérifier dans GSC.
- Ajout des liens HTML sur l’accueil depuis les opérations sourcées et fiches indexables, 4 couples au plus par source, annuaires et flux via redirections exactes, déclaration directe du sitemap-site dans robots. Ne pas rediriger en masse les anciens articles. Aucun changement sur le Worker actif, différent de la copie du dépôt.
- npm test sur copie partielle : ℹ tests 44 / ℹ pass 44 / ℹ fail 0. npm run build : Site construit dans dist/. Tester après publication /rss, /feed, robots et les liens publics. Contrôler les pages dans GSC après une nouvelle exploration.

### 2026-12-21, Codex : en-tête FSMA
- PR #30 fusionnée 042a60c. 131 tests réussis, déploiement 50652971510 réussi. Registre SEC public vérifié : 71 avis 144, 3 dépôts 13D, 14 dépôts 13G, 16 dépôts 13F. Couverture partielle.
- public/status.json indique « Ligne FSMA incomplète » malgré la réussite globale de la collecte. La ligne de tri th du site officiel porte la même classe que les cellules td. Restriction aux cellules de données et test de régression. Prochaine collecte à contrôler avant de confirmer la disponibilité des fiches belges.
- Copie locale partielle, npm test : ℹ tests 41 / ℹ pass 41 / ℹ fail 0. npm run build : Site construit dans dist/.

### 2026-12-20, Codex : registres SEC et FSMA
- Correction des catégories 144 et 13F y compris sur les anciens dépôts à la prochaine collecte. Pages /declarations-sec/ et familles 144, 13D, 13G, 13F sur données disponibles. Index quotidiens déjà téléchargés, pas de requête SEC ajoutée. Pas de calcul de positions ni de montant envisagé. Lien par CIK unique, guide 144, llms et sitemap.
- /declarations-fsma/ hors sitemap tant que vide. Collecte limitée à dix fiches par six heures, couverture partielle, état séparé. Voir docs/registres-reglementaires.md. Aucune modification du Worker ni de donnees à la main.
- Sorties locales sur copie partielle : npm test « ℹ tests 40 / ℹ pass 40 / ℹ fail 0 ». npm run build sans données « Site construit dans dist/ ». Cinq tests ajoutés. CI et production à vérifier. Restent notamment les contrôles du Worker historique, GA4, GSC, le suivi des corrections et la lecture intégrale des documents SEC.

### 2026-12-20, Codex : accès GitHub rétabli, PR #18
- Branche codex/seo-p0-p2-20261219 et PR #18 ouvertes ; aucun changement sur main.
- CI #35 : 104 tests réussis, un ancien test échoue sur noindex de la page 404. Assertions de test/bascule.test.mjs mises en accord avec la correction (noindex sur 404, aucune date lastmod artificielle).
- CI #36, commit b59317a : 105 tests réussis, 0 échec ; npm run build réussi sans données de production. https://github.com/actualitesfoff/actualites-fr/actions/runs/50552749274
- Fusion suspendue : /explorer/ et sous-annuaires alphabetiques existent sur actualites.fr mais ne sont pas produits par le main récupéré (9acd078). Consultation des déploiements du compte Cloudflare Pages 02e01f5b7cc77c08edc2e377d371e50d refusée (403) ; le connecteur est sur le compte historique. Réconcilier la version servie et sa provenance avant fusion. GTM/GA4 en production non vérifiés.
- Soumission sitemap confirmée par le porteur, statut Google non vérifié. Aucun ancien dépôt modifié, aucun coût engagé.

### 2026-12-19, Codex : P0–P2 SEO, correctif local non déployé
- Dépôt cible : actualitesfoff/actualites-fr uniquement. Création de la branche distante codex/seo-p0-p2-20261219 refusée (GitHub API 403, Resource not accessible by integration). Aucun commit distant, PR, CI ni déploiement.
- Correctif local : canonical/OG URL, sitemap sans dates artificielles ni fiches noindex, GTM K8LLL94N après acceptation explicite, confidentialité, liens SEC par identifiant vérifié, liens milliardaires/sociétés, références méthodologiques, JSON-LD WebPage et étude des déclarations à sources disponibles.
- Tests locaux : node --test test/site.test.mjs test/seo.test.mjs → 14 réussis, 0 échec ; npm run build → succès sans données de production. Copie partielle du dépôt ; suite CI complète, GA4 et comportement réel du consentement non vérifiés.
- OpenSEO projet 418efbb4-a12f-4274-90df-2c2c1decd602 : audit 581ff44b-2c1b-49a1-a897-59c82f4578e4, 50 pages, 4343 non explorées (plafond). 16 méta-descriptions dupliquées, dont les sous-annuaires alphabétiques, et /explorer/ peu fourni ; ces URL ne correspondent pas toutes au générateur récupéré. Réconcilier la version distante active et la production avant application.
- Search Console connectée à OpenSEO ; soumission du sitemap bloquée par authentification Google dans le navigateur. GA4 non connecté ; vérifier le conteneur publié et absence de doublons, y compris les pages historiques. Radar SEO quotidien créé. Aucune dépense supplémentaire engagée.
- 20 décembre : compte actualitesfoff connecté ; branche distante codex/seo-p0-p2-20261219 créée. Les 11 SHA des fichiers préexistants correspondent aux sources du patch. Le porteur du projet confirme la soumission du sitemap (statut Google à vérifier).
- Reprise : rétablir les droits Contents/Pull requests, récupérer le dernier main et le build de production, revoir/appliquer le patch, corriger les URL de l'audit, ouvrir PR, CI complète, fusion seulement si verte, contrôler le Worker/robots/sitemap et soumettre le sitemap. Aucun ancien dépôt touché.

### 2026-12-13 12:05 UTC, Claude (Opus 5.5) : titre de la home, domaine d'envoi Brevo authentifié
- Titre de la home jugé peu clair par le porteur du projet (« je comprends pas bien ») : remplacé par « Quand un dirigeant vend ses actions, il a soudain de l'argent à placer. Sachez-le avant les autres banquiers. » (PR #15), constaté en ligne sur actualites.fr.
- Accord du porteur du projet (« ok », 12:58 heure de Bruxelles) : ajout dans la zone actualites.fr du compte historique (garderi@gmail.com), en « DNS only », de TXT `lettre` = `brevo-code:3649aefa82fe1d56edf00321ea280b7b`, CNAME `brevo1._domainkey.lettre` → `b1.lettre-actualites-fr.dkim.brevo.com`, CNAME `brevo2._domainkey.lettre` → `b2.lettre-actualites-fr.dkim.brevo.com`. Rien d'autre modifié dans la zone. Résolution publique constatée (1.1.1.1).
- Brevo : « Vérifier les enregistrements » (code, DKIM 1 et 2, DMARC conformes), puis domaine `lettre.actualites.fr` authentifié ; expéditeur « Actualites.fr » <matin@lettre.actualites.fr> ajouté, statut « Vérifié » (l'expéditeur « Actualites.fr » <contact@actualites.fr> existait déjà, toujours vérifié). Sous-domaine de marque Brevo : ignoré pour le moment.
- Ancien dépôt : archivage impossible depuis le navigateur (session GitHub sans droit d'administration sur recherchefr/actualitesfr, page des réglages en 404) ; reste au porteur du projet.
- Reste avant le premier envoi : vérification du téléphone dans Brevo par le porteur du projet ; inscription (formulaire → double confirmation Brevo, liste n° 3) ; envoi quotidien ; premier envoi montré au porteur du projet avant départ.

### 2026-12-13 11:50 UTC, Claude (Opus 5.5) : actualites.fr sert le nouveau site
- Serveurs de noms remis à `randall`/`sharon` par le porteur du projet (RDAP AFNIC : changé le 13 déc. à 11:41:46 UTC).
- Worker `actualites-domaine` mis à jour dans l'éditeur du compte Cloudflare historique (compte garderi@gmail.com, `57982379d568c75ccd1411cb9efe366e`), à la demande du porteur du projet : code de `worker/domaine/index.js` en version compacte (mêmes tests passés sur la version collée), 1 256 caractères, 0 erreur dans l'éditeur, version `4c2925f3` active (précédente : `1c08386c`, code dans `precedent.js`). Rien d'autre touché dans ce compte. L'aperçu de l'éditeur ne fonctionne pas sur cette zone (154 routes, limite 50) : sans effet sur le déploiement.
- Constaté sur https://actualites.fr juste après : home 200 (« Actualités financières : qui achète, qui vend »), `/radar/`, `/recherche/`, `/contact/`, `/milliardaires/`, `/lettre/`, `/sitemap.xml`, CSS et Pagefind en 200 ; page absente 404 ; www → racine en 301 ; aucun `X-Robots-Tag`, robots.txt `Allow: /` ; fiche Elon Musk 200 avec portrait choisi et bandeau daté ; avis invalide via `/api/feedback/` → 422 (chaîne complète jusqu'au Worker du formulaire) ; autre POST → 405 ; balise Web Analytics présente.
- Reste dans le compte du site : zone actualites.fr en attente et domaines Pages `pending`, sans effet ; à nettoyer plus tard.

### 2026-12-13 11:50 UTC, Claude (Opus 5.5) : domaine gardé sur l'ancien compte Cloudflare
- Constat (11:30 UTC, compte du site reconnecté) : le choix de l'offre Free pour la zone actualites.fr renvoie toujours « No access. For security reasons, there is a problem with your billing profile » ; e-mail du compte vérifié, aucun moyen de paiement (non requis pour Free). Hypothèse du porteur du projet : trop de comptes Cloudflare créés.
- Décision du porteur du projet (12:33, heure de Bruxelles) : « mettre actualites.fr sur l'ancien ». Demandé au porteur du projet : remettre `randall`/`sharon` chez le registraire, reconnecter Chrome au compte historique.
- Fait : `worker/domaine/index.js` (relais de actualites.fr vers actualites-fr.pages.dev : www et http en 301, avis des fiches transmis avec leur origine, autres POST refusés, `X-Robots-Tag` des *.pages.dev retiré, `Location` réécrit), `precedent.js` (code en production lu sur le compte historique le 13 déc., pour revenir en arrière), `test/domaine.test.mjs`. AGENTS.md mis à jour. Origine https://actualites.fr acceptée par le Worker du formulaire (constaté : 422 sur vote invalide, pas 403).
- Tests exécutés : `npm test` → 101 réussis, 0 échec.
- Non fait : déploiement du Worker (éditeur du compte historique, après connexion du porteur du projet).

### 2026-12-13 11:25 UTC, Claude (Opus 5.5) : vérification de la bascule, zone non activée
- Registre (RDAP AFNIC) : `cloe` et `rocky` depuis 00:29:20 UTC. Résolveurs publics (Google, Cloudflare) : encore `randall` et `sharon` (ancien compte) ; actualites.fr sert l'ancien site (titre « Global Billionaire Intelligence », constaté aussi dans le navigateur du porteur du projet à Bruxelles), www → racine en 301. Domaines Pages `actualites.fr` et `www.actualites.fr` : `pending` (run Pages de 10:40 UTC).
- Cause probable : zone du nouveau compte jamais activée (« Finish setup » ; le choix de l'offre Free avait renvoyé l'erreur « billing profile », qui renvoie vers le support Cloudflare). Tant que la zone de l'ancien compte est active, les serveurs Cloudflare répondent avec elle. Risque à surveiller : si l'ancienne zone passe « Moved » avant l'activation de la nouvelle, le domaine ne serait plus servi ; parade : remettre `randall`/`sharon` chez le registraire.
- Navigateur du porteur du projet connecté au compte Cloudflare de Recherche.fr à 11:23 UTC : aucune action faite (hors périmètre).
- Collecte planifiée : 00:19, 02:58, 05:04, 07:14, 09:10, 10:40 UTC, toutes réussies ; site reconstruit après chacune. Dimanche : pas de lettre (jours ouvrés).
- Prochaine priorité : activer la zone (connexion au compte du site, fin de configuration, support Cloudflare si l'erreur persiste).

### 2026-12-13 00:45 UTC, Claude (Opus 5.5) : portrait d'Elon Musk remplacé
- Demande du porteur du projet (01:35, heure de Bruxelles), image choisie par lui : https://www.wikiberal.org/wiki/Fichier:Elon_Musk_en_2022.jpg (photo U.S. Air Force, Justin R. Pacheco, 7 avril 2022, domaine public selon la page du fichier, DVIDS 7132409).
- Fait : `config/portraits.json` et `portrait()` dans `site/_worker.js` : la photo principale de la fiche relue est remplacée (galerie et dépôt des fiches inchangés). Image appelée depuis wikiberal.org (200 avec un référent extérieur, 153 Kio).
- Tests exécutés : `npm test` → 98 réussis, 0 échec.
- Domaine : serveurs de noms cloe/rocky inscrits à l'AFNIC le 13 déc. à 00:29:20 UTC (RDAP) ; règle de redirection www → actualites.fr déployée (301, paramètres conservés) ; zone encore « Finish setup » à 00:31 UTC.

### 2026-12-13 00:10 UTC, Claude (Opus 5.5) : avis des fiches réparés, date des fortunes affichée, domaine préparé
- Demandes du porteur du projet (13 déc., 01:00 heure de Bruxelles) : site à laisser tourner une semaine puis point ; bug « Enregistrement impossible. Réessayez. » sur « Cette fiche vous a-t-elle été utile ? » ; Elon Musk à 839 Md$ alors que les indices temps réel (Bloomberg, Forbes) donnent environ 870 à 900 Md$.
- Cause du bug : le bouton des fiches de l'ancien site poste vers `/api/feedback/`, servi par l'ancien compte Cloudflare ; sur le nouveau site, cette adresse n'existe pas. Fait : `_worker.js` relaie `POST /api/feedback/` vers le Worker du formulaire (`/avis`), table D1 `avis` (fiche, vote, sujet, date, sans IP), plafond 200 avis par fiche et par jour, purge à 12 mois.
- Fortunes : chiffres Forbes World's Billionaires 2026 arrêtés au 1er mars 2026 (`data/LISEZMOI.md`), pas un suivi quotidien. Fait : bandeau daté injecté sous l'en-tête de chaque fiche relue. Indices temps réel non repris : propriétaires (Bloomberg, Forbes), aucun droit de reprise.
- Mesure de fréquentation : Cloudflare Web Analytics activé sur le projet Pages (13 déc. vers 00:05 UTC, sans cookie) ; pied de page et page confidentialité corrigés (ils disaient « ne mesure pas l'audience »).
- Domaine : zone actualites.fr du nouveau compte nettoyée (13 enregistrements : CNAME `@` et `www` vers `actualites-fr.pages.dev` proxifiés, 2 CNAME Brevo, 5 MX Google, 4 TXT). Rattachement au projet Pages refusé tant que la zone n'est pas active ; `pages.yml` tente désormais le rattachement de `actualites.fr` et `www.actualites.fr` à chaque déploiement, sans jamais bloquer. Reste au porteur du projet : changer les serveurs de noms chez le registraire (voir plus bas).
- Collecte du dépôt officiel : aucune exécution planifiée entre 22:35 et 00:07 UTC, puis **première exécution planifiée constatée le 13 déc. à 00:19 UTC, réussie** (run 49045020866 ; cron :17, retard habituel de GitHub).
- Constaté après fusion (PR #9, `f422635`, run Pages 49044210918 réussi) : `POST /api/feedback/` sur actualites-fr.pages.dev, vote invalide en formulaire encodé → 422 `invalide` ; champ piège rempli → 201 sans écriture ; aucun avis réel enregistré par Claude. Balise `static.cloudflareinsights.com/beacon.min.js` présente sur la home. Bandeau « 1er mars 2026 » présent sur la fiche Elon Musk. Domaines : l'API a accepté `actualites.fr` et `www.actualites.fr` sur le projet Pages (statut `initializing`, en attente de la zone).
- Serveurs de noms : zone du nouveau compte → `cloe.ns.cloudflare.com` et `rocky.ns.cloudflare.com` ; actuellement chez le registraire `randall` et `sharon` (ancien compte). Aucun enregistrement DS (pas de DNSSEC) : changement sans risque de coupure DNSSEC. L'offre affichée pour la zone est Free ; l'avertissement « billing profile » est apparu en recliquant sur Free, sans effet constaté sur la zone.
- Tests exécutés : `npm test` → 97 réussis, 0 échec.
- Coûts : 0 €.
- Photo de la fiche Elon Musk à changer (demande du 13 déc., 01:17 heure de Bruxelles) : le portrait est fixé dans `data/photos.json` du dépôt des fiches (`verityWt/actualites-milliards`, hors périmètre de ce dépôt) ; Claude ne choisit ni n'insère lui-même de portrait d'une personne réelle. À faire par le chantier photothèque ou le porteur du projet.
- Prochaine priorité : bascule DNS constatée (actualites.fr servi par Pages), puis lettre par e-mail (Brevo).

### 2026-12-13 00:05 UTC, Claude (Opus 5.5) : fiches de l'ancien site aux couleurs du nouveau
- Demandes du porteur du projet (00:48, heure de Bruxelles) : supprimer smtp2go et news.actualites.fr de la zone (« oui ») ; « tout mettre au style actuel pour avoir une cohérence » ; clé API Brevo enregistrée (secret `BREVO_API_KEY`, non vérifiable par Claude : chemin Actions refusé par le proxy).
- Fait : `_worker.js` habille les pages HTML relues sur l'ancien site (en-tête et pied de page du nouveau site injectés au build, `assets/fiches.css` chargée après l'ancienne feuille : palette vert bouteille et or, sans mode sombre, polices du site) ; `entete()` extrait de `lib/gabarit.mjs`. Contenu des fiches inchangé, dépôt de l'ancien site non modifié. Zone DNS remise sans smtp2go ni news.actualites.fr.
- Tests exécutés : `npm test` → 94 réussis, 0 échec ; rendu local (Chrome sans interface, fiche Stephen Schwarzman réelle + ancienne feuille réelle) relu en bureau et mobile.
- Prochaine priorité : constater sur *.pages.dev, puis lettre par e-mail (Brevo).

### 2026-12-12 23:50 UTC, Claude (Opus 5.5) : bascule du domaine préparée
- Demande du porteur du projet (00:30 heure de Bruxelles) : mettre le site en ligne sur actualites.fr dès maintenant ; expéditeur « Actualites.fr », matin@lettre.actualites.fr, premier envoi montré avant départ (« oui ok ») ; fichier DNS nettoyé à réimporter.
- Constaté : les 297 fiches milliardaires de l'ancien site sont servies sous actualites.fr/milliardaires/<fiche>/ (et rubriques fortunes-invisibles, influence, observatoire, etc.) ; le même contenu répond sur https://actualites-milliardaires.pages.dev (HTTP 200 sur /milliardaires/stephen-schwarzman/).
- Fait : `site/_worker.js` et `site/_routes.json` (pour les chemins de l'ancien site seulement : notre page d'abord, sinon relecture sur l'ancien déploiement, même adresse, redirections ramenées sur actualites.fr) ; page 404 (désactive le repli « monopage » de Pages) ; plan du site en deux parties (`sitemap.xml` → `sitemap-site.xml` + `sitemap-milliardaires.xml` relu) ; site indexable sur actualites.fr (balises noindex retirées, `robots.txt` ouvert), en-tête noindex conservé sur `*.pages.dev` ; flux Atom pointant vers https://actualites.fr/radar/. Zone DNS nettoyée pour le nouveau compte (hors dépôt, remise au porteur du projet).
- Tests exécutés : `npm test` → 93 réussis, 0 échec (dont `test/bascule.test.mjs`, réponses de l'ancien site imitées) ; build local : `_worker.js`, `_routes.json`, `404.html`, plans du site présents, 2 567 adresses.
- Reste : import de la zone dans le nouveau compte et changement des serveurs de noms chez le bureau d'enregistrement (porteur du projet) ; rattachement de actualites.fr et www au projet Pages, redirection www → actualites.fr (Claude, dans le tableau de bord du nouveau compte) ; contrôle en ligne.

### 2026-12-12 22:55 UTC, Claude (Opus 5.5) : recherche sur le site
- Demande du porteur du projet : services utiles en plus (réponse : Brevo, UptimeRobot, Cloudflare Web Analytics, Pagefind ; paiement plus tard, Lemon Squeezy écarté car fermé aux inscriptions depuis le 16 nov. 2026) ; « ok » pour commencer par Pagefind pendant qu'il crée les comptes Brevo et UptimeRobot.
- Fait : `lib/recherche.mjs` (page `recherche/`, exemples tirés des données, états vide et sans index) ; pages sociétés et dirigeants marquées pour l'index (nom, identifiants, fonctions, déclarants ; tableaux exclus) ; lien « Rechercher » dans la navigation et la home ; `npm run recherche` (Pagefind 1.6.0 par npx) dans `pages.yml` ; styles ; mention dans la page Confidentialité.
- Tests exécutés : `npm test` → 90 réussis, 0 échec ; index construit localement sur les données du 12 déc. (2 547 pages, langue fr, 5 158 fichiers au total) ; navigateur sans interface (Chrome, Playwright) : « Tesla » 4 résultats dont la société en tête, « TSLA » 1, « FR0000120073 » 1 (L'Air Liquide), « Icahn » 3, « zzqxw » 0 avec message ; captures bureau et mobile relues.
- Déploiement constaté : PR #3 fusionnée (`45b8843`), site redéployé (run 49037125753, succès) ; en ligne à 23:00 UTC : `pagefind/pagefind-entry.json` (1.6.0, 2 547 pages, fr), `recherche/` en HTTP 200 ; dans le Chrome du porteur du projet, « Musk » donne 2 résultats (Musk Elon, Tesla). Le premier chargement attend une à deux secondes (module de recherche).
- Coûts et quotas : aucun.
- Prochaine priorité : lettre par e-mail dès que le compte Brevo existe ; formulaire 144.

### 2026-12-12 22:45 UTC, Claude (Opus 5.5) : bascule faite, site et formulaire en ligne
- Le porteur du projet a installé l'application GitHub de Claude sur `actualitesfoff` et enregistré le secret `CLOUDFLARE_API_TOKEN` (23:23 heure de Bruxelles, « c fait »).
- Fait : copie de `donnees` (`228b966`) ; PR #1 ouverte, CI absente au premier évènement (dépôt neuf), relancée en refermant puis rouvrant la PR : « Tests et construction » succès ; fusion par commit de fusion `e14ef6b` ; collecte lancée à la main (succès).
- Déploiement constaté : https://actualites-fr.pages.dev/ en HTTP 200 avec les en-têtes prévus ; Worker du formulaire en service (`/sante` ok, 403 sur origine étrangère, 422 sur champs manquants, 201 sur un message de test étiqueté) ; page `contact/` reliée au Worker au build de 22:36 UTC.
- Tests exécutés : CI GitHub (pull_request et push sur main) succès ; contrôles `curl` ci-dessus depuis l'environnement Claude.
- Coûts et quotas : aucun (Cloudflare gratuit : 1 projet Pages, 1 Worker, 1 base D1, aucun KV).
- Non fait / bloqué : archivage de l'ancien dépôt (écriture refusée à Claude) ; mise à jour des actions en v5.
- Prochaine priorité : formulaire 144 (intentions de vente), puis alertes par société suivie.

### 2026-12-12 22:05 UTC, Claude (Opus 5.5) : migration vers le dépôt et le compte Cloudflare officiels
- Demande du porteur du projet (22:53 heure de Bruxelles) : « https://github.com/actualitesfoff/actualites-fr voici le compte officiel github du site. et il as aussi son cloudflarr perso » (compte `02e01f5b7cc77c08edc2e377d371e50d`).
- Constaté : dépôt officiel créé le 12 déc. à 21:47 UTC, un seul commit (README) ; lecture possible, écriture refusée (application GitHub de Claude non installée sur `actualitesfoff`). Le connecteur Cloudflare de Claude est relié à l'ancien compte partagé (68 Workers), pas au compte du site : rien n'y a été modifié.
- Fait (branche `claude/migration-compte-officiel`, dépôt officiel) : fusion de l'historique complet (16 commits) sans réécrire le commit initial ; liens vers `actualitesfoff/actualites-fr` (données brutes, flux Atom, Radar, salle de scan, tests) ; prévisualisation sur Cloudflare Pages (`pages.yml` : projet créé si absent, envoi par wrangler, contrôle de l'adresse) ; `contact.yml` appelé à chaque passage, un seul secret, sel tiré au hasard puis repris par liaison `inherit`, sous-domaine workers.dev choisi si absent, empreinte `VERSION` ; en-têtes `_headers` (non indexé, nosniff, referrer) ; mentions légales et confidentialité : hébergeur Cloudflare, Inc. (Cloudflare Pages), données servies par GitHub ; `AGENTS.md`, `README.md`, `worker/contact/LISEZMOI.md`.
- Tests exécutés : `npm test` → 88 réussis, 0 échec ; `test/deploiement.test.mjs` (3 tests) vérifié par mutation (désactiver la reprise du sel le fait échouer) ; `actionlint .github/workflows/*.yml` → seul l'avis SC2016 existant de `collect.yml`.
- Collecte réelle : non relancée ; production de l'ancien dépôt constatée saine le 12 déc. à 21:29 UTC.
- Déploiement constaté : non (écriture sur le dépôt officiel refusée, jeton Cloudflare absent).
- Coûts et quotas : aucun ; Cloudflare Pages gratuit (20 000 fichiers, site à 2 587 ; l'envoi direct n'utilise pas les builds Cloudflare).
- Non fait / bloqué : poussée sur le dépôt officiel (application GitHub) ; sauvegarde sur l'ancien dépôt (écriture refusée depuis le 12 déc.) ; déploiement (jeton) ; désactivation de l'ancien dépôt (après bascule).
- Prochaine priorité : la bascule en quatre temps décrite en Priorités 1.

### 2026-12-09 22:10 UTC, Claude (Opus 5.5) : Sénat, formulaire de contact, Intelligence Pro
- Demandes du porteur du projet (22:49 heure de Bruxelles) : remplacer l'adresse contact@actualites.fr par un formulaire très professionnel ; accepter au nom du projet les conditions d'accès du site du Sénat (« oui ») ; garder l'esprit de https://actualites.fr/intelligence/ qui « fait sérieux ».
- Fait : `lib/senat.mjs` (accord, liste, rapports, papier signalé), `lib/net.mjs` (`send` : POST, cookies, redirection sur demande), étape 6 ter de la collecte ; `worker/contact/` + `.github/workflows/contact.yml` + `lib/contact.mjs` ; `lib/intelligence.mjs` ; pied de page et pages légales renvoyant au formulaire ; navigation « Intelligence Pro » ; appel de l'offre pro « Demander une démonstration ».
- Tests exécutés : `npm test` → 85 réussis, 0 échec (dont `test/senat.test.mjs` 5 sur fixtures réelles, `test/contact.test.mjs` 4 sur le schéma SQL réel).
- Collecte réelle : Sénat validé depuis l'environnement Claude (19 appels, 0 erreur, 17 rapports, 156 opérations) ; production à constater après fusion.
- Vérifications : page /intelligence/ de l'ancien site lue le 9 déc. (statut honnête des fonctions, « aucune alerte n'est actuellement envoyée », transparence de couverture) ; LCEN art. 19 : adresse électronique exigée pour une activité de commerce électronique, d'où son maintien dans les mentions légales seules.
- Déploiement constaté : non (GitHub Pages inactif ; Worker du formulaire non déployé faute de secrets).
- Coûts et quotas : aucun.
- Non fait / bloqué : Worker du formulaire (secrets) ; État des sénateurs ; e-mail de notification des messages (non prévu sans accord).
- Prochaine priorité : constater le Sénat en production et la lettre du 10 déc. ; formulaire 144.

### 2026-12-09 21:45 UTC, Claude (Opus 5.5) : directeur de la publication
- Demande du porteur du projet : écrire « Pierre Thoney » dans les mentions légales.
- Fait : `lib/institution.mjs`, test ajouté dans `test/site.test.mjs`, état courant et décisions en attente mis à jour.
- Tests exécutés : `npm test` → 74 réussis, 0 échec (dont la nouvelle assertion sur les mentions légales).
- Prochaine priorité : inchangée (lettre du 10 déc., remplissage des élus, formulaire 144).

### 2026-12-09 21:40 UTC, Claude (Opus 5.5) : élus américains, milliardaires, pied de page et pages légales
- Demandes du porteur du projet : pied de page complet comme les grands sites financiers ; suivi des achats et ventes des personnes tenues de déclarer aux États-Unis ; partie milliardaires et leurs groupes, en reprenant les données de l'ancien site.
- Commits : `bc0b31f` (adaptateur Chambre), `5b467cd` puis PR #11 fusionnée `166605d` ; finitions sur `claude/finitions-elus-milliardaires` (home : une ligne par fortune et par dépôt, bons du Trésor lisibles ; tableaux longs repliés).
- Tests exécutés : `npm test` → 74 réussis, 0 échec (dont `test/congres.test.mjs` 6 et `test/site.test.mjs` 8, sur rapports PTR réels). CI GitHub verte sur PR #11 (run 48407797776).
- Collecte réelle : oui. Locale (environnement Claude, Chambre seule) : 80 rapports, 66 lus (555 opérations), 14 sur papier. Production : collecte lancée à la main à 21:21 UTC, `house` 26 appels sans erreur, 20 rapports, 152 opérations, 5 rapports papier ; SEC 316 appels sans erreur ; AMF OK ; GDELT partiel (1 erreur).
- Vérifications : un rapport signalé hors délai (Hageman, WY00, 20035776, déposé le 23 nov. pour des opérations de février à septembre) relu dans son PDF : dates conformes. CIK des 32 fortunes relevés sur les pages « Ownership » de la SEC (sorties conservées dans l'environnement de travail, synthèse dans `config/milliardaires.json`).
- Déploiement constaté : non (GitHub Pages toujours inactif ; build post-collecte constaté, run 48408832930 : 318 sociétés, 504 déclarants, 152 opérations d'élus, 20 déclarations de milliardaires). Aperçu republié sur l'artefact privé (version 1796852201-cf7f) : l'artefact plafonne à 512 fichiers, il contient donc les pages principales, les 318 sociétés et les 161 dirigeants les plus cités ; les 343 autres pages dirigeants n'existent que dans le site construit.
- Coûts et quotas : aucun.
- Non fait / bloqué : Sénat (conditions d'accès à accepter par le porteur du projet) ; numéro de téléphone de GitHub dans les mentions légales (pas de source officielle) ; Belgique retirée des textes de la home tant que la FSMA n'est pas branchée.
- Prochaine priorité : constater la lettre du 10 déc. et le remplissage des élus (25 rapports par heure), puis formulaire 144.

### 2026-12-09 20:50 UTC, Claude (Opus 5.5) : scan visible, Wall Street en avant, journal d'analyse
- Demandes du porteur du projet : nom Actualites.fr sans accent, préciser « actualités financières », mettre Wall Street en avant, montrer le scan et l'analyse (scans en cours, radar, comptes à rebours, infos qui se mettent à jour).
- Commits : PR #9 `28814e7` (`lib/journal.mjs`, `lib/marches.mjs`, `site/assets/salle.mjs`, home refaite, marque, lettre avec Wall Street d'abord).
- Tests exécutés : `npm test` → 60 réussis, 0 échec (local) ; CI GitHub sur PR #9 : 60 réussis, 0 échec, 0 ignoré.
- Sources vérifiées : NYSE « Holidays & Trading Hours » (jours fériés et clôtures à 13 h 2026-2027, séance 9 h 30 à 16 h) ; Euronext, calendrier 2026 et 2027 (colonne Paris) ; heure de clôture des demi-séances (14 h 05) tirée d'un calendrier tiers, Euronext ne la publie que sur son portail clients.
- Collecte réelle : oui, 20:44 UTC (déclenchée après la fusion) : SEC 319 appels OK, 0 erreur ; AMF OK ; 176 nouvelles opérations ; `journal.json` publié (120 entrées : 71 ventes, 43 achats, 5 autres, 1 écartée). Le 429 SEC de 19:27 ne s'est pas reproduit. Correctif de PR #4 constaté en réel : index EDGAR des 2, 3 et 4 déc. lus (870, 1 188 et 526 dépôts ; 610, 1 182 et 525 restant à lire, 300 par passage).
- Déploiement constaté : aperçu de l'artefact privé republié en entier (marque dans toutes les pages) ; GitHub Pages toujours à activer.
- Coûts et quotas : aucun.
- Prochaine priorité : lettre du 10 déc. ; formulaires 144 (intentions de vente, Wall Street) et 13D/13G.

### 2026-12-09 20:20 UTC, Claude (Opus 5.5) : identité vert bouteille et or
- Demande du porteur du projet : « des couleurs de winners, un design plus pro ».
- Commits : PR #7 `7c19a30` (home, pages générées et Radar : vert bouteille, or, Bodoni Moda et Archivo hébergées sur le site, chiffres de la collecte en direct sur la home ; variables CSS du Radar rétablies).
- Tests exécutés : `npm test` → 54 réussis, 0 échec (local) ; CI GitHub sur PR #7 : 54 réussis, 0 échec, 0 ignoré.
- Contrôle visuel : captures 1280 px et 390 px de la home, d'une page société, de la lettre et du Radar ; aucun débordement horizontal, polices chargées.
- Collecte réelle : première exécution planifiée constatée à 19:27 UTC ; SEC 429 sur cette exécution (voir état courant).
- Déploiement constaté : aperçu de l'artefact privé mis à jour (home, styles, polices). GitHub Pages toujours à activer.
- Coûts et quotas : aucun.
- Prochaine priorité : lettre du 10 déc. et comportement de la SEC depuis GitHub Actions.

### 2026-12-09 18:25 UTC, Claude (Opus 5.5) : index EDGAR réparé, GDELT sous budget, pages et lettre du matin
- Commits : PR #4 `8f6b962` (index EDGAR à en-tête sur deux lignes, GDELT sous budget avec pause) ; PR #5 `f278ad2` (pages sociétés et dirigeants, lettre du matin, lecture prudente renforcée, proches non nommés).
- Tests exécutés : `npm test` → 54 réussis, 0 échec (local) ; CI GitHub sur PR #5 : 54 réussis, 0 échec, 0 ignoré.
- Collecte réelle : oui, 18:05 UTC (déclenchée à la main après PR #4) : SEC 15 OK, AMF 41 OK, 0 erreur ; GDELT 429 puis pause jusqu'à 21:05 UTC. Bogue trouvé sur données réelles : les index quotidiens EDGAR de décembre 2026 étaient tous rejetés (en-tête sur deux lignes) ; vérifié corrigé sur les index réels du 2 déc. (870 dépôts) et du 4 déc. (526).
- Contrôles sur données réelles : 30 achats TSMC du 9 déc. = achats ESPP par l'administrateur du plan (notes F1) ; Eramet, « 25 novembre 2027 » tel que déclaré (PDF 2026DD1164472) ; noms AMF « AUBEPAR INDUSTRIES SE SE » et « KITIS Président » tels que déclarés.
- Déploiement constaté : workflow Pages vert sur main (construit, non déployé : Pages pas activé). Aperçu complet (home, lettre d'essai marquée « aperçu », 151 sociétés, 305 déclarants) publié sur l'artefact privé.
- Coûts et quotas : aucun.
- Non fait / bloqué : GitHub Pages (activation par le porteur du projet) ; première lettre réelle à constater le 10 déc.
- Prochaine priorité : constater la lettre du 10 déc., puis Schedule 13D/13G et formulaire 144.

### 2026-12-09 18:05 UTC, Claude (Opus 5.5) : constat de la collecte avec AMF
- Commits : PR #2 `0360623` fusionnée après CI verte (46 tests, 0 échec, conversion PDF testée sur le runner).
- Collecte réelle : GitHub Actions, 17:55 UTC : SEC 71 appels OK, 0 erreur ; AMF 61 appels OK, 0 erreur ; GDELT 429 ; 94 transactions ajoutées. `dirigeants.json` publié : États-Unis 20 achats et 20 ventes classés ; France 60 déclarations lues, 18 cessions, 19 achats ou souscriptions, 7 remises d'actions de performance, 6 déclarations tardives.
- Déploiement constaté : home de démonstration mise à jour sur l'artefact privé ; GitHub Pages toujours à activer.
- Coûts et quotas : aucun.
- Prochaine priorité : pages société et dirigeant, lettre du matin.

### 2026-12-09 17:50 UTC (heure approximative, corrigée), Claude (Opus 5.5) : validation réelle, flux SEC, lecteur AMF, home corrigée
- Commits : PR #1 `3ef699b` (Form 4 au fil de l'eau, index absent non bloquant, ordres regroupés) ; PR #2 (lecteur AMF, section France, home corrigée).
- Tests exécutés : `npm test` → 46 réussis, 0 échec ; CI GitHub verte sur PR #1.
- Collecte réelle : oui. GitHub Actions (17:35 UTC) : SEC 133 appels OK, GLEIF 22/22, GDELT 429. Environnement Claude : flux SEC du jour, 25 dépôts lus sur 25 ; AMF, 40 déclarations lues, 0 erreur.
- Contrôles : Tesla, Nvidia, Amazon (publié contre XML SEC : identiques) ; 11 déclarations AMF relues sur PDF.
- Déploiement constaté : non (GitHub Pages à activer par le porteur du projet).
- Coûts et quotas : aucun.
- Fait : flux « Latest Filings » ; index manquant (403) traité comme absent ; ordres regroupés par dépôt ; lecteur AMF ; vues France et États-Unis séparées ; bulletin et alertes France ; home corrigée (Wendel, Elior en démonstration).
- Non fait / bloqué : Pages ; validation AMF depuis GitHub Actions ; GDELT 429.
- Prochaine priorité : constater la collecte AMF sur GitHub, puis pages société et dirigeant et lettre du matin.

### 2026-12-09 17:45 UTC, Claude (Opus 5.5) : création du dépôt
- Commit : import initial (moteur, tests, fixtures SEC réelles, site, workflows, docs).
- Tests exécutés : `npm test` → 33 réussis, 0 échec ; `npm run build` → site construit dans `dist/`.
- Collecte réelle : non encore (première exécution déclenchée après la poussée, à constater).
- Déploiement constaté : non encore.
- Coûts et quotas : aucun.
- Fait : nouvelle arborescence (`lib/`, `test/`, `config/`, `site/`, `docs/`) ; liens des fiches milliardaires rendus absolus vers actualites.fr ; branche de données `donnees` ; prévisualisation GitHub Pages ; robots exclus.
- Historique antérieur (dépôt verityWt/actualites-milliards) : 7 déc. module Intelligence et pivot « Qui achète, qui vend » ; 8 déc. relais vers Codex et 3 commits d'un autre agent (dates strictes, clé LEI) ; 9 déc. module Form 4, correctif des documents SEC `xsl…`, home v2, analyse concurrentielle. Détail : `docs/archives/journal-cycle-1.md`.
- Prochaine priorité : priorité 1, puis lecteur AMF.
