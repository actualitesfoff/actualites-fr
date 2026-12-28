// Signale à IndexNow (Bing, Yandex, Seznam, Naver...) les pages nouvelles ou modifiées depuis la publication précédente.
// Usage : node webjornal/avisar.mjs <paginas.json précédent> <paginas.json nouveau>. Google n'utilise pas IndexNow : il lit sitemap.xml.
import { readFile } from 'node:fs/promises';
import { SITE } from './base.mjs';
import { INDEXNOW_KEY } from './worker.js';

export const changed = (before, after) => Object.keys(after).filter(p => before[p] !== after[p]);
async function main([before, after]) {
  const read = f => readFile(f, 'utf8').then(JSON.parse, () => ({}));
  const pages = changed(await read(before), await read(after));
  if (!pages.length) return console.log('IndexNow : aucune page modifiée.');
  const keyLocation = `${SITE}/${INDEXNOW_KEY}.txt`, key = await fetch(keyLocation, { signal: AbortSignal.timeout(20_000) }).then(r => r.ok ? r.text() : '', () => '');
  if (key.trim() !== INDEXNOW_KEY) return console.log('IndexNow : le domaine ne répond pas encore, rien envoyé.');
  // Le site relaie GitHub avec quelques minutes de cache : attendre que les nouvelles pages soient visibles.
  await new Promise(r => setTimeout(r, 6 * 60_000));
  const response = await fetch('https://api.indexnow.org/indexnow', { method: 'POST', headers: { 'content-type': 'application/json; charset=utf-8' }, signal: AbortSignal.timeout(30_000),
    body: JSON.stringify({ host: new URL(SITE).host, key: INDEXNOW_KEY, keyLocation, urlList: pages.slice(0, 10_000).map(p => SITE + p) }) });
  console.log(`IndexNow : ${pages.length} pages, réponse HTTP ${response.status}.`);
}
if (process.argv[1]?.endsWith('avisar.mjs')) await main(process.argv.slice(2));
