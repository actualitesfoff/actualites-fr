// Worker actualites-domaine (compte Cloudflare historique) : relais du domaine vers le nouveau site.
import test from 'node:test';
import assert from 'node:assert/strict';
import worker from '../worker/domaine/index.js';

function avecFetch(reponse, fn) {
  const appels = [];
  const avant = globalThis.fetch;
  globalThis.fetch = async (u, o) => { appels.push({ u, o }); return reponse(); };
  return fn(appels).finally(() => { globalThis.fetch = avant; });
}

test('Domaine : page relue sur le nouveau site, sans noindex, redirection réécrite vers actualites.fr', () =>
  avecFetch(() => new Response('<html>', { status: 301, headers: { Location: 'https://actualites-fr.pages.dev/radar/', 'X-Robots-Tag': 'noindex, nofollow' } }), async appels => {
    const r = await worker.fetch(new Request('https://actualites.fr/radar?x=1'));
    assert.equal(appels[0].u, 'https://actualites-fr.pages.dev/radar?x=1');
    assert.equal(r.headers.get('location'), 'https://actualites.fr/radar/');
    assert.equal(r.headers.get('x-robots-tag'), null);
  }));

test('Domaine : www et http redirigés vers https://actualites.fr', async () => {
  const r = await worker.fetch(new Request('https://www.actualites.fr/milliardaires/?a=b'));
  assert.equal(r.status, 301);
  assert.equal(r.headers.get('location'), 'https://actualites.fr/milliardaires/?a=b');
});

test('Domaine : avis des fiches transmis avec leur origine, autres envois refusés', () =>
  avecFetch(() => new Response('{"ok":true}', { status: 201 }), async appels => {
    const r = await worker.fetch(new Request('https://actualites.fr/api/feedback/', { method: 'POST', headers: { Origin: 'https://actualites.fr', 'Content-Type': 'application/x-www-form-urlencoded' }, body: 'fiche=elon-musk&vote=yes' }));
    assert.equal(r.status, 201);
    assert.equal(appels[0].o.headers.Origin, 'https://actualites.fr');
    assert.equal(appels[0].o.body, 'fiche=elon-musk&vote=yes');
    const refus = await worker.fetch(new Request('https://actualites.fr/api/contact/', { method: 'POST', body: 'x' }));
    assert.equal(refus.status, 405);
    assert.equal(appels.length, 1);
  }));
