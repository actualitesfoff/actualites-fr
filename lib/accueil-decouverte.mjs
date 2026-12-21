import { esc, fmtDate } from './render.mjs';
import { historyRows } from './historiques.mjs';
import { validCalendarDate } from './parse.mjs';

// Le sitemap validé est la liste des destinations possibles. Aucun lien construit par rapprochement de noms.
export function discovery(files, dir, nowIso) {
  const day = nowIso.slice(0,10);
  const indexed = new Set([...files['sitemap-site.xml'].matchAll(/<loc>https:\/\/actualites\.fr(\/[^<]*)<\/loc>/g)].map(m=>m[1]));
  const link = (path,label) => '<a href="'+esc(path)+'">'+esc(label)+'</a>';
  const available = path => indexed.has(path) && files[decodeURIComponent(path.slice(1))+'index.html'];
  const sections = [
    ['/declarations-sec/','Déclarations SEC'], ['/declarations-fsma/','Transactions en Belgique'],
    ['/analyses/plans-10b5-1-formulaire-144-sec/','Comment lire un formulaire 144 ?'],
    ['/barometre-hebdomadaire/','Bilan de la semaine'], ['/relations-fortunes/','Grandes fortunes et sociétés']
  ].filter(([path])=>available(path)).map(([path,label])=>link(path,label));
  const candidates = [];
  for (const company of dir.companies.values()) {
    const path = '/societe/'+encodeURIComponent(company.slug)+'/';
    if (!available(path)) continue;
    for (const row of historyRows(company.rows,nowIso)) {
      if (!validCalendarDate(row.filingDate) || row.filingDate > day || row.date > row.filingDate ||
          !['achat','vente'].includes(row.direction) || !row.owners?.length) continue;
      const person = dir.people.get(dir.personOf(row,row.owners[0]));
      if (!person || !person.rows.includes(row)) continue;
      const personPath = '/dirigeant/'+encodeURIComponent(person.slug)+'/';
      if (!available(personPath)) continue;
      candidates.push({company,path,row,person,personPath});
    }
  }
  candidates.sort((a,b)=>b.row.filingDate.localeCompare(a.row.filingDate) ||
    b.row.date.localeCompare(a.row.date) || a.path.localeCompare(b.path));
  const selected = [], used = new Set();
  for (const source of ['amf','sec']) {
    let count = 0;
    for (const x of candidates) {
      if (x.row.source !== source || used.has(x.path) || used.has(x.personPath)) continue;
      selected.push(x);
      used.add(x.path);
      used.add(x.personPath);
      if (++count === 4) break;
    }
  }
  selected.sort((a,b)=>b.row.filingDate.localeCompare(a.row.filingDate));
  const items = selected.map(({row,company,path,person,personPath}) =>
    '<li>'+link(path,company.name)+' · '+link(personPath,person.name)+' · '+esc(row.direction)+
    ' du '+fmtDate(row.date)+' · '+link(row.url,row.source.toUpperCase()+' du '+fmtDate(row.filingDate))+'</li>');
  if (!items.length && !sections.length) return '';
  return '<section id="dossiers"><div class="wrap"><div class="sec-h"><h2>'+
    (items.length?'Achats et ventes déclarés':'Registres et analyses')+'</h2></div>'+
    (items.length?'<ul style="line-height:1.9;overflow-wrap:anywhere">'+items.join('')+'</ul>':'')+
    (sections.length?'<p class="suite">'+sections.join(' · ')+'</p>':'')+'</div></section>';
}
