import { esc, fmtDate } from './render.mjs';
import { layout } from './gabarit.mjs';
import { family, registryRows } from './sec-registres.mjs';
import { listing } from './fsma.mjs';
import { validCalendarDate } from './parse.mjs';

const sections = [
  ['144','formulaire-144','Formulaire 144, ventes envisagées','Le dépôt annonce un projet de vente. Pour vérifier une exécution, consultez les opérations déclarées séparément, notamment sur les formulaires 4.'],
  ['13d','schedule-13d','Schedule 13D, participations déclarées','Le document décrit une participation et peut préciser les intentions du déclarant. Consultez la rubrique Item 4 pour lire les objectifs déclarés.'],
  ['13g','schedule-13g','Schedule 13G, déclarations de participation','Cette déclaration abrégée renseigne sur une participation. La date de dépôt ne permet pas de dater un achat ni de conclure à une prise de contrôle.'],
  ['13f','formulaire-13f','Formulaire 13F, rapports des gestionnaires','Les rapports HR portent sur des positions à la fin du trimestre. Les avis NT renvoient à une déclaration par un autre gestionnaire. Ces dépôts ne donnent pas les dates de transaction.']
];
const a = (url,label) => '<a href="'+esc(url)+'">'+esc(label)+'</a>';
const page = (path,title,description,content,noindex=false) => layout({
  root:'../'.repeat(path.split('/').filter(Boolean).length), title:title+' | Actualites.fr', description,
  canonicalPath:path, noindex, body:'<h1>'+esc(title)+'</h1><p>'+esc(description)+'</p>'+content
});
const decimal = s => esc(s).replace('.',',');
export function addRegisters(files,dir,state,nowIso) {
  const day = nowIso.slice(0,10);
  const rows = registryRows(state,day);
  const profiles = new Map(), backlinks = new Map();
  for (const c of dir.companies.values()) {
    if (c.source !== 'sec' || !/^\d{1,10}$/.test(c.ids?.cik)) continue;
    const id = String(c.ids.cik).padStart(10,'0');
    profiles.set(id,profiles.has(id) ? null : c.slug);
  }
  const main = '/declarations-sec/';
  const links = [], menu = [];
  function publish(path,title,description,content) {
    files[path.slice(1)+'index.html'] = page(path,title,description,content);
    for (const key of ['llms.txt','llms-full.txt']) if (files[key]) files[key] += '\n- ['+title+'](https://actualites.fr'+path+')\n';
  }
  for (const [id,slug,title,description] of sections) {
    const group = rows.filter(r => family(r.form) === id);
    if (!group.length) continue;
    const path = main+slug+'/';
    menu.push('<li>'+a(path,title)+' · '+group.length+' dépôt(s), dernier le '+fmtDate(group[0].filingDate)+'</li>');
    const items = group.slice(0,100).map(r => {
      const profile = profiles.get(r.cik);
      const file = 'societe/'+profile+'/index.html';
      let label = esc(r.company || (r.filers || []).map(x => x.name).join(' / '));
      if (profile && files[file] && !files[file].includes('content="noindex')) {
        label = a('/societe/'+encodeURIComponent(profile)+'/',r.company);
        if (!backlinks.has(file)) backlinks.set(file,new Set());
        backlinks.get(file).add(a(path,title));
      }
      return '<li>'+fmtDate(r.filingDate)+' · '+label+' · '+a(r.url,r.form+' · '+r.accession)+'</li>';
    });
    const guide = '/analyses/plans-10b5-1-formulaire-144-sec/';
    const key = guide.slice(1)+'index.html';
    let extra = '';
    if (id === '144' && files[key]) {
      extra = '<p>'+a(guide,'Comment distinguer un avis 144, un Form 4 et un plan 10b5-1 ?')+'</p>';
      files[key] = files[key].replace('</main>', '<p>'+a(path,'Consulter les avis 144 recensés')+'</p></main>');
    }
    publish(path,title,description,extra+'<p>'+a(main,'Tous les registres SEC')+' · '+items.length+' dépôts affichés sur '+group.length+
      ' recensés. Les noms correspondent aux profils EDGAR associés au document. Vérifiez le rôle de chacun dans le dépôt. La mention /A indique un amendement.</p><ol>'+items.join('')+'</ol>');
  }
  for (const [file,set] of backlinks) files[file] = files[file].replace('</main>',()=>'<p>Dépôts SEC associés au profil · '+[...set].join(' · ')+'</p></main>');
  if (menu.length) {
    const title = 'Déclarations SEC, ventes envisagées et participations';
    publish(main,title,'Les registres distinguent projets de vente, participations et positions trimestrielles. Chaque lien renvoie au document officiel ou à son dossier EDGAR.',
      '<ul>'+menu.join('')+'</ul><h2>Comment lire ces chiffres ?</h2><p>Nous comptons chaque numéro de dépôt une fois, amendements distincts compris. Plusieurs dépôts peuvent concerner une même opération. Couverture partielle des profils suivis et des index quotidiens lus. Les dates indiquent le dépôt auprès de la SEC.</p><p>'+a('https://www.sec.gov/edgar/search/','Rechercher dans EDGAR')+' · '+a('/methode/','Méthode')+'</p>');
    links.push(a(main,title));
  }
  const belgium = Object.values(state.fsmaRecords || {}).filter(r => validCalendarDate(r.published) && r.published <= day &&
    validCalendarDate(r.operation) && r.operation <= r.published && /^https:\/\/www\.fsma\.be\/fr\/node\/\d+$/.test(r.url))
    .sort((x,y) => y.published.localeCompare(x.published)).slice(0,100);
  const path = '/declarations-fsma/', title = 'Belgique, transactions des dirigeants publiées par la FSMA';
  const scan = state.fsmaScan || {};
  const items = belgium.map(r => '<li><strong>'+esc(r.issuer)+'</strong> · '+esc(r.type)+' · '+fmtDate(r.operation)+
    '<br>'+esc([r.instrument,r.isin,r.role].filter(Boolean).join(' · '))+
    (r.quantity ? '<br>Quantité déclarée '+decimal(r.quantity) : '')+
    (r.amount && r.currency ? ' · Montant déclaré '+decimal(r.amount)+' '+esc(r.currency) : '')+
    '<br>'+a(r.url,'Publication FSMA du '+fmtDate(r.published))+'</li>');
  const description = 'Les dates de transaction et de publication sont distinguées. Les montants sont repris du document, sans conversion ni recalcul. Les noms des déclarants sont omis.';
  const content = '<p>Source · '+a(listing,'FSMA, registre belge')+' · '+a('https://www.fsma.be/fr/propos-de-ce-site','Conditions de réutilisation')+' · '+a('https://creativecommons.org/licenses/by/4.0/','CC BY 4.0')+'. Sélection partielle, mise en forme par Actualites.fr.</p>'+
    (scan.lastAttempt ? '<p>Dernière tentative '+esc(scan.lastAttempt)+' · état '+esc(scan.status)+'.</p>' : '')+
    (items.length ? '<ol>'+items.join('')+'</ol>' : '<p>Aucune fiche vérifiée disponible. Consultez directement le registre belge.</p>');
  if (items.length) { publish(path,title,description,content); links.push(a(path,title)); }
  else files['declarations-fsma/index.html'] = page(path,title,description,content,true);
  if (links.length) for (const file of ['analyses/index.html','societes/index.html','dirigeants/index.html','sources/index.html']) {
    if (files[file]) files[file] = files[file].replace('</main>',()=>'<p>'+links.join(' · ')+'</p></main>');
  }
}
