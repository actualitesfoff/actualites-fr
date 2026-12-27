# Jeux de test SEC : provenance

Documents réels déposés à la SEC (EDGAR), recopiés le 9 décembre 2026 depuis le dépôt public
[dgunning/edgartools](https://github.com/dgunning/edgartools) (licence MIT), commit
`257213538fa3200b739a8fdc9a3e3c00f9d753dd`. Contenu non modifié, sauf l'index (extrait de lignes, voir ci-dessous).
Les documents EDGAR sont publics. Ils servent uniquement aux tests : ne jamais les publier comme actualité.

| Fichier | Chemin d'origine dans edgartools | Contenu | SHA-256 |
|---|---|---|---|
| `form4-374water-2025-04-30.xml` | `data/ownership/374WaterForm4.xml` | Form 4, 374Water Inc. (SCWO), attribution d'actions gratuites, schéma X0508 avec case 10b5-1 | `6517d04a6984015e99fc021a042278b00818eefec04e1e191d4f65d21f1f14e6` |
| `form4-snowflake-2022-12-13.xml` | `data/form4.snow.xml` | Form 4, Snowflake Inc. (SNOW), exercice d'options puis ventes à prix moyen pondéré | `ce4e1d7e029402792cf56a963a6cde0267f083cca1955d441a8d7bb8d7634b63` |
| `form4-vertex-derive-2020-10-15.xml` | `data/ownership/VertexForm4.derivative-only.xml` | Form 4, Vertex Pharmaceuticals (VRTX), tableau des dérivés seul | `3cb6744042144ca67c4b478e81e5c15f6b9835b83a18cc0907e183ab67a8342f` |
| `soumission-0001127602-25-001055.txt` | `data/sgml/0001127602-25-001055.txt` | Soumission complète (en-tête SGML et XML intégré), Form 4, AAR Corp, 10 janv. 2025 | `06c615e698e56c348ef98b06770d914f5657f4879d82ba09221cd5be7d85e5a0` |
| `index-form-20200318-extrait.idx` | `data/index_files/form.20200318.idx` | Index quotidien EDGAR du 18 mars 2020 : lignes 1 à 13 (en-tête et deux dépôts), puis les 12 premières lignes « 4 », les 3 premières « 4/A », les 2 premières « SC 13G », « SC 13G/A » et « 144 » | `debcc719be0b5784441b91f60e1f83509e9f2e4cc0838d9c1f2255b3a84895ba` |

URL SEC d'origine : non indiquée par le dépôt source pour les fichiers XML. Pour la soumission AAR Corp,
le numéro d'enregistrement `0001127602-25-001055` figure dans le document lui-même.

## Documents téléchargés directement depuis sec.gov (9 décembre 2026)

| Fichier | URL d'origine | Contenu | SHA-256 |
|---|---|---|---|
| `flux-derniers-depots-20261209.xml` | `https://www.sec.gov/cgi-bin/browse-edgar?action=getcurrent&type=4&owner=only&start=0&count=100&output=atom` | Flux « Latest Filings » du 9 déc. 2026, 12:39 heure de New York : 100 entrées, 50 dépôts Form 4 et 4/A | `f130d84dd4a38aadc3558dbc1fe8b4ad96a4ad40bebf393011d04d3c1be005d5` |
| `form4-tesla-2026-12-08.xml` | `https://www.sec.gov/Archives/edgar/data/1318605/000110465926135696/tm2631517-1_4seq1.xml` | Form 4, Tesla, Vaibhav Taneja (directeur financier) : exercice le 5 déc., vente le 7 déc. | `350d79b8d92da8d1cbcd1c9d5ff26f1cff51adcffc4dafc4cce296830c704008` |
| `form4-nvidia-2026-11-19.xml` | `https://www.sec.gov/Archives/edgar/data/1045810/000169684126000016/wk-form4_1795470863.xml` | Form 4, Nvidia, Timothy S. Teter : plusieurs ventes le 19 nov. à des prix différents | `c7ee40386d6a142d3c644acc348ce994aaf1f57a1ce8207fa40e0b9148f73077` |
| `index-form-20261204-extrait.idx` | `https://www.sec.gov/Archives/edgar/daily-index/2026/QTR4/form.20261204.idx` | Index quotidien du 4 déc. 2026 (HTTP 200, 708 656 octets) : deux lignes de provenance ajoutées, les 11 premières lignes d'origine (en-tête sur deux lignes, format constaté en déc. 2026), une ligne « 1-A », les lignes des 3 premiers dépôts « 4 », du premier « 4/A » et la première « 144 » | `969216fa7ad59e16e1da784a8c78bcdc5d92dc314dbc9a2deccc44a34841b603` |

## Avis d'intention de vente, formulaire 144 (téléchargés sur sec.gov le 24 décembre 2026)

Contenu réduit avant enregistrement : adresses, téléphones et signatures retirés. Le SHA-256 porte sur le fichier réduit.

| Fichier | URL d'origine | Contenu | SHA-256 |
|---|---|---|---|
| `avis144-0001921094-26-001367.txt` | `https://www.sec.gov/Archives/edgar/data/1730168/0001921094-26-001367.txt` | Broadcom, Hock E. Tan : dirigeant et administrateur, sans plan déclaré | `6d1e0bd2316cf3e4ec15913aa4a1cbe42ffadeb3192e0555a64f18e3f407fd2c` |
| `avis144-0001958244-26-000828.txt` | `https://www.sec.gov/Archives/edgar/data/2108300/0001958244-26-000828.txt` | Liftoff Mobile, Andre Tutundjian : espace de noms « ns2 », plan 10b5-1 du 1er sept. 2026 | `5eba3312c2faa3cc9e5ff80778fff1e074647b348d56ea405f9922dcfcbf932d` |
| `avis144-0001505034-26-000005.txt` | `https://www.sec.gov/Archives/edgar/data/1816431/0001505034-26-000005.txt` | Quantum-Si, Jeffrey Hawkins : vente pour régler l’impôt | `c08244e3aa8123c48247f159d8041321de2bd33c34593973c0ac44cdd24a0079` |

## Lignes de la collecte pour la devise (extraites le 27 décembre 2026)

`lignes-devises-20261227.json` : 14 lignes de `state/records.json` (branche `donnees`), telles que produites par notre
lecteur à partir des formulaires 4, sans modification. Chaque ligne garde l'adresse du document sur sec.gov. Ce ne sont
pas les documents XML d'origine. SHA-256 : `c201b8ea5f6b1e42fad00c865f250e5318f10e639970aa01f581cbcee57672e9`.

## Lignes de la collecte pour les rectificatifs (extraites le 27 décembre 2026)

`lignes-rectificatifs-20261227.json` : 22 lignes de `state/records.json` (branche `donnees`), même provenance : cinq
formulaires 4 et leurs rectificatifs 4/A. SHA-256 : `4a4650a13e889b573039d9241bcb00a6723b6759571279de2a5f9a747bbb224d`.
