// Étude descriptive de la couverture effectivement collectée. Aucune extrapolation au marché.
import { layout } from './gabarit.mjs';
import { esc } from './render.mjs';
import { officialURL } from './pages.mjs';
export function studyPage(dir, nowIso) {
  const sources = new Map([['sec', {label:'SEC (États-Unis)',docs:new Set(), rows:new Set(), companies:new Set()}],['amf',{label:'AMF (France)',docs:new Set(),rows:new Set(),companies:new Set()}]]);
  for (const c of dir.companies.values()) for (const r of c.rows) {
    const source = sources.get(r.source === 'amf' ? 'amf' : 'sec');
    const url = officialURL(r.url);
    if (!url || !r.id) continue;
    source.docs.add(url); source.rows.add(r.id); source.companies.add(c.slug);
  }
  if (![...sources.values()].some(s=>s.rows.size)) return null;
  const body = `<h1>Observatoire des déclarations de dirigeants : couverture SEC et AMF</h1>
<p>État de la collecte au <time datetime="${esc(nowIso)}">${esc(nowIso.slice(0,10))}</time>. Les résultats décrivent les documents présents dans notre état de collecte, pas l’ensemble des opérations du marché.</p>
<div class="tbl"><table><thead><tr><th>Source</th><th>Liens documentaires distincts</th><th>Lignes distinctes</th><th>Sociétés</th></tr></thead><tbody>${[...sources.values()].map(s=>`<tr><th scope="row">${esc(s.label)}</th><td>${s.docs.size}</td><td>${s.rows.size}</td><td>${s.companies.size}</td></tr>`).join('')}</tbody></table></div>
<h2>Protocole reproductible</h2><p>Une ligne est comptée une seule fois par identifiant de collecte. Les liens admissibles pointent vers SEC EDGAR ou AMF BDIF. Le nombre de liens distincts ne correspond pas nécessairement au nombre de dépôts. Les sociétés sont dédupliquées selon leurs identifiants dans l’annuaire. Une absence de données peut refléter un retard ou les limites du collecteur.</p>
<p><a href="/societes/">Sociétés suivies</a> · <a href="/dirigeants/">Déclarants</a> · <a href="/methode/">Méthode</a> · <a href="/sources/">Sources</a> · <a href="/corrections/">Corrections</a>.</p>`;
  return layout({root:'../',canonicalPath:'observatoire-declarations/',title:'Observatoire des déclarations de dirigeants SEC et AMF',description:'Statistiques de couverture des déclarations publiques lues par Actualites.fr : documents, lignes et sociétés distinctes, avec méthode et limites.',body});
}
