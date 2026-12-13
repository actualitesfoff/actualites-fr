// Déploiement Cloudflare (contact.yml, pages.yml) : les scripts bash des workflows sont extraits tels quels et
// exécutés contre une imitation locale de l'API Cloudflare. Les réponses imitées suivent la forme documentée de
// l'API (enveloppe success/result) mais sont fictives : ce test vérifie la logique (création si absent, sous-domaine,
// sel tiré une fois puis repris, redéploiement seulement si quelque chose change), pas le service réel.
// Nécessite bash, curl, jq, openssl et sha256sum (présents sur les runners GitHub) ; ignoré sinon.
import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { spawn, spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const outils = ['bash', 'curl', 'jq', 'openssl', 'sha256sum'].filter(o => spawnSync('sh', ['-c', `command -v ${o}`]).status !== 0);
const skip = outils.length ? `outils absents : ${outils.join(', ')}` : false;

// Extrait les blocs « run: | » d'un workflow, indexés par le nom de l'étape.
export function etapes(fichier) {
  const lignes = readFileSync(path.join(ROOT, fichier), 'utf8').split('\n');
  const out = {};
  let nom = null;
  for (let i = 0; i < lignes.length; i++) {
    const n = lignes[i].match(/^\s+- name: (.+)$/);
    if (n) nom = n[1].trim();
    const r = lignes[i].match(/^(\s+)run: \|$/);
    if (!r || !nom) continue;
    const bloc = [];
    for (i++; i < lignes.length && (lignes[i].trim() === '' || lignes[i].match(/^\s*/)[0].length > r[1].length); i++) bloc.push(lignes[i]);
    i--;
    const retrait = Math.min(...bloc.filter(l => l.trim()).map(l => l.match(/^\s*/)[0].length));
    out[nom] = bloc.map(l => l.slice(retrait)).join('\n');
  }
  return out;
}

const CONTACT = etapes('.github/workflows/contact.yml');
const SITE = etapes('.github/workflows/pages.yml');
const COMPTE = 'compte-test';

// Imitation de l'API Cloudflare, avec un état modifiable par les tests.
function imitation() {
  const etat = {
    pages: null, sousDomaine: null, pris: ['actualites-fr'], d1: null, sql: [], worker: null,
    secrets: [], televersements: [], appels: [], sousDomaineActive: false, crons: null,
    domaines: [], zoneActive: false,
  };
  const json = (res, code, corps) => { res.writeHead(code, { 'Content-Type': 'application/json' }); res.end(JSON.stringify(corps)); };
  const ok = (res, result) => json(res, 200, { success: true, errors: [], result });
  const ko = (res, code, message) => json(res, code, { success: false, errors: [{ code: 10000, message }], result: null });
  const serveur = http.createServer((req, res) => {
    let corps = '';
    req.on('data', c => { corps += c; });
    req.on('end', () => {
      const url = new URL(req.url, 'http://x');
      const p = url.pathname.replace(`/accounts/${COMPTE}`, '');
      etat.appels.push(`${req.method} ${p}`);
      if (req.headers.authorization !== 'Bearer jeton-test') return ko(res, 403, 'jeton');
      if (req.method === 'GET' && p === '/pages/projects/actualites-fr') return etat.pages ? ok(res, { name: 'actualites-fr', subdomain: etat.pages }) : ko(res, 404, 'projet absent');
      if (req.method === 'GET' && p === '/pages/projects/actualites-fr/domains') return ok(res, etat.domaines.map(name => ({ name, status: 'active' })));
      if (req.method === 'POST' && p === '/pages/projects/actualites-fr/domains') {
        if (!etat.zoneActive) return ko(res, 400, 'zone non active');
        const { name } = JSON.parse(corps);
        etat.domaines.push(name);
        return ok(res, { name, status: 'initializing' });
      }
      if (req.method === 'POST' && p === '/pages/projects') {
        const b = JSON.parse(corps);
        etat.pagesCree = b;
        etat.pages = `${b.name}.pages.dev`;
        return ok(res, { name: b.name, subdomain: etat.pages, production_branch: b.production_branch });
      }
      if (req.method === 'GET' && p === '/workers/scripts/actualites-contact/settings') {
        if (!etat.worker) return ko(res, 404, 'script absent');
        return ok(res, { bindings: etat.worker.bindings.map(({ type, name, text }) => (type === 'plain_text' ? { type, name, text } : { type, name })) });
      }
      if (req.method === 'GET' && p === '/workers/subdomain') return etat.sousDomaine ? ok(res, { subdomain: etat.sousDomaine }) : ko(res, 404, 'pas de sous-domaine');
      if (req.method === 'PUT' && p === '/workers/subdomain') {
        const { subdomain } = JSON.parse(corps);
        if (etat.pris.includes(subdomain)) return ko(res, 409, 'déjà pris');
        etat.sousDomaine = subdomain;
        return ok(res, { subdomain });
      }
      if (req.method === 'GET' && p === '/d1/database') return ok(res, etat.d1 ? [{ name: url.searchParams.get('name'), uuid: etat.d1 }] : []);
      if (req.method === 'POST' && p === '/d1/database') { etat.d1 = 'uuid-d1-test'; return ok(res, { uuid: etat.d1, name: JSON.parse(corps).name }); }
      if (req.method === 'POST' && p === `/d1/database/${etat.d1}/query`) { etat.sql.push(JSON.parse(corps).sql); return ok(res, [{ success: true }]); }
      if (req.method === 'GET' && p === '/workers/scripts/actualites-contact/secrets') return etat.worker ? ok(res, etat.secrets.map(name => ({ name, type: 'secret_text' }))) : ko(res, 404, 'script absent');
      if (req.method === 'PUT' && p === '/workers/scripts/actualites-contact') {
        const meta = JSON.parse(corps.match(/name="metadata"[^\r\n]*\r\n(?:[^\r\n]+\r\n)*\r\n([\s\S]*?)\r\n--/)[1]);
        assert.match(corps, /name="index\.mjs"; filename="index\.mjs"/);
        etat.televersements.push(meta);
        // « inherit » reprend un secret existant ; sinon il disparaît (comportement documenté sans mode strict).
        const secrets = meta.bindings.filter(b => b.type === 'secret_text' || (b.type === 'inherit' && etat.secrets.includes(b.name))).map(b => b.name);
        etat.worker = meta;
        etat.secrets = secrets;
        return ok(res, { id: 'actualites-contact' });
      }
      if (req.method === 'POST' && p === '/workers/scripts/actualites-contact/subdomain') { etat.sousDomaineActive = JSON.parse(corps).enabled; return ok(res, null); }
      if (req.method === 'PUT' && p === '/workers/scripts/actualites-contact/schedules') { etat.crons = JSON.parse(corps); return ok(res, { schedules: etat.crons }); }
      return ko(res, 404, `route inconnue ${req.method} ${p}`);
    });
  });
  return new Promise(resolve => serveur.listen(0, '127.0.0.1', () => resolve({ etat, serveur, api: `http://127.0.0.1:${serveur.address().port}` })));
}

// Exécute une suite d'étapes comme le ferait un runner : bash -eo pipefail, GITHUB_ENV et GITHUB_OUTPUT.
async function executer(scripts, noms, env) {
  const dossier = mkdtempSync(path.join(tmpdir(), 'deploiement-'));
  let vars = { ...env };
  const sorties = {};
  let journal = '';
  for (const nom of noms) {
    assert.ok(scripts[nom], `étape introuvable : ${nom}`);
    const fichiers = { GITHUB_ENV: path.join(dossier, 'env'), GITHUB_OUTPUT: path.join(dossier, 'out'), RUNNER_TEMP: dossier };
    writeFileSync(fichiers.GITHUB_ENV, '');
    writeFileSync(fichiers.GITHUB_OUTPUT, '');
    const enfant = spawn('bash', ['--noprofile', '--norc', '-eo', 'pipefail', '-c', scripts[nom]], {
      cwd: ROOT, env: { PATH: process.env.PATH, HOME: process.env.HOME, NO_PROXY: '127.0.0.1', no_proxy: '127.0.0.1', ...vars, ...fichiers },
    });
    let texte = '';
    enfant.stdout.on('data', d => { texte += d; });
    enfant.stderr.on('data', d => { texte += d; });
    const code = await new Promise(r => enfant.on('close', r));
    journal += `## ${nom}\n${texte}`;
    assert.equal(code, 0, `${nom} a échoué :\n${texte}`);
    const lire = f => Object.fromEntries(readFileSync(f, 'utf8').split('\n').filter(Boolean).map(l => [l.slice(0, l.indexOf('=')), l.slice(l.indexOf('=') + 1)]));
    vars = { ...vars, ...lire(fichiers.GITHUB_ENV) };
    sorties[nom] = lire(fichiers.GITHUB_OUTPUT);
  }
  return { vars, sorties, journal };
}

const baseContact = api => ({
  CF_API: api, CF_ACCOUNT: COMPTE, CF_TOKEN: 'jeton-test', CONTACT_ADMIN_TOKEN: '', FORCER: 'non',
  SCRIPT: 'actualites-contact', BASE: 'actualites-contact', PROJET: 'actualites-fr',
  DOMAINES: 'https://actualites.fr,https://www.actualites.fr', SOUS_DOMAINES: 'actualites-fr actualitesfr-site actualites-fr-contact',
});
const DEPLOIEMENT = ['État actuel (origines, empreinte, sous-domaine)', 'Base D1 (création si absente, schéma)', 'Worker (téléversement, workers.dev, purge quotidienne)'];

test('Formulaire : sans jeton, rien n’est appelé et le site reste en mode messagerie', { skip }, async () => {
  const { etat, serveur, api } = await imitation();
  try {
    const { sorties, journal } = await executer(CONTACT, ['Jeton présent ?'], { ...baseContact(api), CF_TOKEN: '' });
    assert.equal(sorties['Jeton présent ?'].ready, 'false');
    assert.match(journal, /secret CLOUDFLARE_API_TOKEN à fournir/);
    assert.equal(etat.appels.length, 0);
  } finally { serveur.close(); }
});

test('Formulaire : premier déploiement complet, puis rien à refaire, puis reprise du sel', { skip }, async () => {
  const { etat, serveur, api } = await imitation();
  try {
    // 1. Compte neuf : ni projet Pages, ni sous-domaine workers.dev, ni base, ni Worker.
    const un = await executer(CONTACT, ['Jeton présent ?', ...DEPLOIEMENT], baseContact(api));
    assert.equal(un.sorties['Jeton présent ?'].ready, 'true');
    assert.equal(un.sorties[DEPLOIEMENT[0]].deployer, 'true');
    assert.equal(etat.sousDomaine, 'actualitesfr-site', 'premier nom libre de la liste');
    assert.equal(un.vars.SUB, 'actualitesfr-site');
    assert.equal(etat.d1, 'uuid-d1-test');
    const schema = readFileSync(path.join(ROOT, 'worker/contact/schema.sql'), 'utf8').replace(/--[^\n]*/g, '');
    assert.equal(etat.sql.length, schema.split(';').map(s => s.trim()).filter(Boolean).length);
    assert.ok(etat.sql.every(s => /^CREATE (TABLE|INDEX) IF NOT EXISTS/.test(s)));
    const meta = etat.televersements[0];
    assert.equal(meta.main_module, 'index.mjs');
    const b = Object.fromEntries(meta.bindings.map(x => [x.name, x]));
    assert.deepEqual(b.DB, { type: 'd1', name: 'DB', id: 'uuid-d1-test' });
    assert.equal(b.ALLOWED_ORIGINS.text, 'https://actualites-fr.pages.dev,https://actualites.fr,https://www.actualites.fr');
    assert.match(b.VERSION.text, /^[0-9a-f]{16}$/);
    assert.equal(b.SALT.type, 'secret_text');
    assert.match(b.SALT.text, /^[0-9a-f]{64}$/);
    assert.equal(b.ADMIN_TOKEN, undefined, 'aucun jeton d’administration sans secret fourni');
    assert.equal(etat.sousDomaineActive, true);
    assert.deepEqual(etat.crons, [{ cron: '23 3 * * *' }]);
    // Le sel n'apparaît dans le journal que dans la commande de masquage, que le runner ne publie pas.
    const vues = un.journal.split('\n').filter(l => l.includes(b.SALT.text));
    assert.deepEqual(vues.map(l => l.startsWith('::add-mask::')), [true]);

    // 2. Rien n'a changé : aucun téléversement.
    const deux = await executer(CONTACT, ['Jeton présent ?', DEPLOIEMENT[0]], baseContact(api));
    assert.equal(deux.sorties[DEPLOIEMENT[0]].deployer, 'false');
    assert.equal(etat.televersements.length, 1);

    // 3. Redéploiement forcé avec un jeton d'administration : le sel est repris, jamais renvoyé.
    const admin = 'a'.repeat(40);
    await executer(CONTACT, ['Jeton présent ?', ...DEPLOIEMENT], { ...baseContact(api), FORCER: 'oui', CONTACT_ADMIN_TOKEN: admin });
    const b3 = Object.fromEntries(etat.televersements[1].bindings.map(x => [x.name, x]));
    assert.deepEqual(b3.SALT, { type: 'inherit', name: 'SALT' });
    assert.deepEqual(b3.ADMIN_TOKEN, { type: 'secret_text', name: 'ADMIN_TOKEN', text: admin });
    assert.notEqual(b3.VERSION.text, b.VERSION.text, 'l’ajout du jeton d’administration change l’empreinte');
    assert.deepEqual(etat.secrets.sort(), ['ADMIN_TOKEN', 'SALT']);

    // 4. Le projet Pages reçoit une autre adresse : les origines et l'empreinte suivent.
    etat.pages = 'actualites-fr-3xk.pages.dev';
    const quatre = await executer(CONTACT, ['Jeton présent ?', ...DEPLOIEMENT], { ...baseContact(api), CONTACT_ADMIN_TOKEN: admin });
    assert.equal(quatre.sorties[DEPLOIEMENT[0]].deployer, 'true');
    const b4 = Object.fromEntries(etat.televersements[2].bindings.map(x => [x.name, x]));
    assert.equal(b4.ALLOWED_ORIGINS.text, 'https://actualites-fr-3xk.pages.dev,https://actualites.fr,https://www.actualites.fr');
    assert.deepEqual(b4.SALT, { type: 'inherit', name: 'SALT' });
    assert.equal(etat.d1, 'uuid-d1-test', 'base existante réutilisée');
  } finally { serveur.close(); }
});

test('Site : projet Cloudflare Pages créé une fois, adresse réelle reprise ensuite', { skip }, async () => {
  const { etat, serveur, api } = await imitation();
  const env = { CF_API: api, CLOUDFLARE_ACCOUNT_ID: COMPTE, CLOUDFLARE_API_TOKEN: 'jeton-test', PROJET: 'actualites-fr' };
  const etape = 'Projet Cloudflare Pages (création si absent)';
  try {
    const un = await executer(SITE, [etape], env);
    assert.deepEqual(etat.pagesCree, { name: 'actualites-fr', production_branch: 'main' });
    assert.equal(un.vars.SITE, 'https://actualites-fr.pages.dev');
    etat.pages = 'actualites-fr-3xk.pages.dev';
    const deux = await executer(SITE, [etape], env);
    assert.equal(deux.vars.SITE, 'https://actualites-fr-3xk.pages.dev');
    assert.equal(etat.appels.filter(a => a === 'POST /pages/projects').length, 1);
  } finally { serveur.close(); }
});

test('Site : domaines actualites.fr rattachés une fois la zone active, sans jamais bloquer le déploiement', { skip }, async () => {
  const { etat, serveur, api } = await imitation();
  const env = { CF_API: api, CLOUDFLARE_ACCOUNT_ID: COMPTE, CLOUDFLARE_API_TOKEN: 'jeton-test', PROJET: 'actualites-fr' };
  const etape = 'Domaines actualites.fr (rattachement si absent, jamais bloquant)';
  const posts = () => etat.appels.filter(a => a === 'POST /pages/projects/actualites-fr/domains').length;
  try {
    const attente = await executer(SITE, [etape], env);
    assert.match(attente.journal, /::warning::actualites\.fr non rattaché pour l'instant : zone non active/);
    assert.deepEqual(etat.domaines, []);
    etat.zoneActive = true;
    const active = await executer(SITE, [etape], env);
    assert.match(active.journal, /::notice::www\.actualites\.fr rattaché \(initializing\)/);
    assert.deepEqual(etat.domaines, ['actualites.fr', 'www.actualites.fr']);
    const avant = posts();
    await executer(SITE, [etape], env);
    assert.equal(posts(), avant, 'aucun nouveau rattachement quand les deux domaines sont présents');
  } finally { serveur.close(); }
});
