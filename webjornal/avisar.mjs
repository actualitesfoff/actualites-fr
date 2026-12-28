// Signale à IndexNow (Bing, Yandex, Seznam, Naver...) les pages nouvelles ou modifiées depuis la publication précédente.
// Usage : node webjornal/avisar.mjs <avisadas.json> <paginas.json>. Le premier fichier garde l'état du dernier envoi accepté : il n'est
// mis à jour qu'après un accord, donc un refus est retenté au passage suivant. Google n'utilise pas IndexNow : il lit sitemap.xml.
import { copyFile, readFile } from 'node:fs/promises';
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
  const body = JSON.stringify({ host: new URL(SITE).host, key: INDEXNOW_KEY, keyLocation, urlList: pages.slice(0, 10_000).map(p => SITE + p) });
  // Un seul moteur suffit : il transmet aux autres.
  for (const host of ['api.indexnow.org', 'yandex.com', 'www.bing.com']) {
    const answer = await fetch(`https://${host}/indexnow`, { method: 'POST', headers: { 'content-type': 'application/json; charset=utf-8' }, signal: AbortSignal.timeout(30_000), body })
      .then(async r => ({ status: r.status, text: (await r.text()).slice(0, 300) }), e => ({ status: 0, text: e.message }));
    console.log(`IndexNow, ${host} : ${pages.length} pages, réponse HTTP ${answer.status} ${answer.text}`);
    if (answer.status === 200 || answer.status === 202) return copyFile(after, before);
  }
}
if (process.argv[1]?.endsWith('avisar.mjs')) await main(process.argv.slice(2));
