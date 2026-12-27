# Webjornal

Version brésilienne de « Qui achète, qui vend », en portugais : https://webjornal.com (Worker Cloudflare `webjornal`).

- **CVM**, jeu [Valores Mobiliários Negociados e Detidos](https://dados.cvm.gov.br/dataset/cia_aberta-doc-vlmo), licence ODbL (citer la source, base dérivée sous la même licence : `dados.json`). Mensuel, par organe, sans nom de personne.
- **SEC**, formulaires 4 déjà collectés dans la branche `donnees`. Aucune requête supplémentaire à la SEC.

`gerar.mjs` produit les pages ; le workflow `webjornal.yml` les publie deux fois par jour sur la branche orpheline `webjornal-site`, que relaie `worker.js`. Si une source échoue, le workflow s'arrête et la version précédente reste en ligne.

```bash
node --test test/webjornal.test.mjs
node webjornal/gerar.mjs --estado <donnees/state/records.json> --saida <dossier>
```
