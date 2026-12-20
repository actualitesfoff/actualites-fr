import { ALLOWED_HOSTS } from '../lib/net.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parseFsmaList, parseFsmaDetail, collectFsma, listing } from '../lib/fsma.mjs';
import { registryRows, splitIndex } from '../lib/sec-registres.mjs';
import { filingTitle } from '../lib/signals.mjs';
import { formCategory } from '../lib/parse.mjs';
import { emptyState, pruneState } from '../lib/store.mjs';
import { buildSite } from '../lib/site.mjs';

const {rows,generatedAt} = JSON.parse(readFileSync(new URL('../fixtures/reglementaires/sec.json',import.meta.url)));
const nowIso = generatedAt;
const day = nowIso.slice(0,10);
// Extraits réduits à leurs champs utiles, FSMA, CC BY 4.0, 20/12/2026.
// https://www.fsma.be/fr/transaction-search et https://www.fsma.be/fr/node/661854
const tr = '<tr><td class="views-field views-field-field-ct-date-time">18/12/2026</td><td class="views-field views-field-title"><a href="/fr/node/661854">WINAMP GROUP</a></td></tr>';
const field = (name,value,raw) => '<div class="field field--name-field-ct-'+name+' field--label-inline"><div class="field__label"></div><div '+(raw?'content="'+raw+'" ':'')+'class="field__item">'+value+'</div></div>';
const detail = field('date-time','18/12/2026')+field('issuer','WINAMP GROUP')+field('declarer-name','Lyrics Licensing')+
  field('declarer-type',"Personne étroitement liée à un membre de l'organe d'administration, de gestion ou de surveillance")+
  field('transaction-type','Vente / Cession')+field('transaction-date','<time datetime="2026-12-11T19:46:00Z">11/12/2026</time>')+
  field('transaction-currency','EUR')+field('transaction-quantity','11.252','11252')+field('price','0,19','0.192')+field('amount','2.164,88','2164.880');
const [item] = parseFsmaList(tr);
test('FSMA : ignorer la ligne de tri sans masquer les erreurs des lignes de données',()=>{
  // En-tête réduit du registre FSMA consulté le 21 décembre 2026.
  const header = '<tr><th id="view-field-ct-date-time-table-column" class="views-field views-field-field-ct-date-time" scope="col"><a href="?order=field_ct_date_time">Date de publication</a></th></tr>';
  assert.deepEqual(parseFsmaList(header+tr),[item]);
  assert.throws(()=>parseFsmaList(header),/absente ou vide/);
  assert.throws(()=>parseFsmaList(header+tr.replace('/fr/node/','/invalide/')),/incomplète/);
});
test('SEC : formulaires et amendements distincts des ventes exécutées',()=>{
  assert.equal(formCategory('144/A'),'intention');
  assert.match(filingTitle(rows[0]),/envisagée/);
  assert.match(filingTitle(rows[3]),/trimestriel/);
  assert.equal(formCategory('4'),'initie');
  assert.equal(registryRows({filings:[...rows,...rows]},day).length,4);
  for (const url of [rows[1].url,rows[0].url.replace('www.sec.gov','example.org')]) {
    assert.equal(registryRows({filings:[{...rows[0],url}]},day).length,0);
  }
  assert.equal(registryRows({filings:rows},'2000-01-01').length,0);
});
test('EDGAR : les métadonnées ne consomment pas la file Form 4',()=>{
  // Index reconstitué pour le test de routage, y compris le remplacement fictif par un Form 4.
  const header = 'Form Type  Company Name  CIK  Date Filed  File Name\n-------------------------\n';
  const lines = rows.map(r => [r.form,r.company,Number(r.cik),r.filingDate,'edgar/data/'+Number(r.cik)+'/'+r.accession+'.txt'].join('  '));
  const result = splitIndex(header+lines.concat(lines).join('\n'));
  assert.equal(result.ownership.length,0);
  assert.equal(result.notices.length,4);
  assert.equal(registryRows({regulatoryFilings:result.notices,filings:rows},day).length,4);
  assert.equal(splitIndex(header+lines[0].replace(/^144 /,'4 ')).ownership.length,1);
});
test('FSMA : dates séparées, décimales sources intactes, déclarant omis',()=>{
  assert.ok(ALLOWED_HOSTS.has(new URL(listing).hostname));
  assert.equal(parseFsmaList(tr+tr).length,1);
  const r = parseFsmaDetail(detail,item);
  assert.deepEqual([r.operation,r.published,r.quantity,r.price,r.amount],['2026-12-11','2026-12-18','11252','0.192','2164.880']);
  assert.ok(!JSON.stringify(r).includes('Lyrics Licensing'));
  assert.throws(()=>parseFsmaList(tr.replace('/fr/node/','https://example.org/')));
  for (const html of [detail.replace('0.192','0,192'),detail.replace('WINAMP GROUP',''),detail.replace('11/12','31/02'),detail+field('amount','')]) {
    assert.throws(()=>parseFsmaDetail(html,item));
  }
});
test('FSMA : fenêtre de six heures, conservation sur erreur et rétention bornée',async()=>{
  const state = emptyState();
  let calls = 0;
  const request = async (url,parse) => { calls++; return {value:parse(url===listing?tr:detail)}; };
  await collectFsma(state,nowIso,request);
  await collectFsma(state,nowIso,request);
  assert.equal(calls,2);
  await collectFsma(state,new Date(Date.parse(nowIso)+21600000).toISOString(),async()=>({error:'indisponible'}));
  assert.equal(state.fsmaScan.status,'erreur');
  assert.equal(state.fsmaScan.lastSuccess,nowIso);
  assert.equal(state.fsmaRecords[item.id].amount,'2164.880');
  pruneState(state,Date.parse(nowIso)+401*86400000);
  assert.equal(Object.keys(state.fsmaRecords).length,0);
});
test('Site : registres sourcés, canonique, llms et sitemap conditionnels',()=>{
  const portfolio = {companies:[]};
  const empty = buildSite({portfolio,nowIso}).files;
  assert.doesNotMatch(empty['sitemap-site.xml'],/declarations-(?:sec|fsma)\//);
  assert.match(empty['declarations-fsma/index.html'],/noindex/);
  const {files} = buildSite({portfolio,nowIso,state:{filings:rows,fsmaRecords:[parseFsmaDetail(detail,item)]}});
  for(const path of ['declarations-sec/','declarations-sec/formulaire-144/','declarations-sec/schedule-13d/','declarations-sec/schedule-13g/','declarations-sec/formulaire-13f/','declarations-fsma/']){
    assert.ok(files['sitemap-site.xml'].includes('https://actualites.fr/'+path));
    assert.ok(files['llms.txt'].includes('https://actualites.fr/'+path));
    assert.ok(files[path+'index.html'].includes('rel="canonical" href="https://actualites.fr/'+path+'"'));
  }
  assert.ok(files['declarations-sec/formulaire-144/index.html'].includes(rows[0].url));
  assert.match(files['declarations-fsma/index.html'],/2164,880/);
});
