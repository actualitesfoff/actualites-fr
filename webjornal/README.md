# Webjornal

Version brésilienne de « Qui achète, qui vend », en portugais : https://www.webjornal.com (Worker Cloudflare `webjornal`).

- **CVM**, jeu [Valores Mobiliários Negociados e Detidos](https://dados.cvm.gov.br/dataset/cia_aberta-doc-vlmo), licence ODbL (citer la source, base dérivée sous la même licence : `dados.json`). Mensuel, par organe, sans nom de personne.
- **SEC**, formulaires 4 déjà collectés dans la branche `donnees`. Aucune requête supplémentaire à la SEC.
- **CVM**, comptes (DFP, ITR), formulaire de référence (FRE : capital, actionnaires, rémunération) et communiqués (IPE), lus par `fundamentos.mjs`. Personnes physiques actionnaires additionnées, jamais nommées. L'exercice en cours du FRE est une prévision, signalée comme telle et hors classements.
- **CVM**, cadastro des sociétés (secteur) et Formulário Cadastral (codes de négociation).

Pages : sociétés, secteurs, mois, années, groupes internes, personnes déclarées à la SEC, guides, et par société actionnaires, résultats, rémunération et communiqués (`dossie.mjs`), classements, glossaire, pages juridiques et contact (`legal.mjs`). Une page de société qui compte moins de cinq opérations est consultable mais exclue de l'indexation. Les règles citées dans `guias.mjs` ont été lues dans les textes officiels liés en bas de chaque guide.

Images et vidéos de `midia/` : [Pexels](https://www.pexels.com/license/) (usage commercial gratuit, sans attribution obligatoire), numéros 13326487 (rio), 4602188 (sp), 8101437 (paulista), 34692550 (baia et cartao), 35361403 (casa), 28586227 (patio), 18279015 (folhas), 40134469 (janela), 29259735 (cidade). Ambiance seulement, jamais à côté d'une personne citée. Polices Bodoni Moda et Figtree, licence OFL (textes joints). Icônes et vague dessinées pour le site (`icones.mjs`).

Contact : `worker.js` reçoit le formulaire et range les messages dans l'objet durable `Caixa` (SQLite, offre gratuite), effacés après douze mois. Lecture sur une adresse privée, `/caixa/<CAIXA_TOKEN>` ; le jeton est un secret du Worker, jamais écrit dans le dépôt. Aucun e-mail d'alerte. Après un changement de `worker.js`, le redéployer à la main sur Cloudflare (liaisons `CAIXA` et `CAIXA_TOKEN` à conserver).

Référencement : `sitemap.xml`, `feed.xml`, `llms.txt`, et `avisar.mjs` qui signale à IndexNow les pages dont l'empreinte (`paginas.json`) diffère du dernier envoi accepté (`avisadas.json`). Google n'utilise pas IndexNow : il faut la Search Console.

`gerar.mjs` produit les pages ; le workflow `webjornal.yml` les publie deux fois par jour sur la branche orpheline `webjornal-site`, que relaie `worker.js`. Si une source échoue, le workflow s'arrête et la version précédente reste en ligne.

```bash
node --test test/webjornal.test.mjs
node webjornal/gerar.mjs --estado <donnees/state/records.json> --saida <dossier>
```
