// Aide à la saisie des e-mails (site/assets/email.js) : propositions et présence sur les pages à formulaire.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { contactPage } from '../lib/contact.mjs';
import { proposer } from '../site/assets/email.js';

test('E-mail : gmail en premier, filtré par le début du domaine, silencieux si rien d’utile', () => {
  assert.equal(proposer('jean')[0], 'jean@gmail.com');
  assert.equal(proposer('jean@')[0], 'jean@gmail.com');
  assert.deepEqual(proposer('jean@HOT'), ['jean@hotmail.com', 'jean@hotmail.fr']);
  for (const x of ['', 'je', '@', 'jean@gmail.com', 'jean@cabinet.fr', 'a b', 'a@b@']) assert.deepEqual(proposer(x), [], x);
});

test('E-mail : script chargé sur l’accueil et le contact, servi par Pages', () => {
  assert.match(contactPage(), /src="\.\.\/assets\/email\.js"/);
  assert.match(readFileSync(new URL('../site/index.html', import.meta.url), 'utf8'), /src="assets\/email\.js"/);
  assert.ok(JSON.parse(readFileSync(new URL('../site/_routes.json', import.meta.url), 'utf8')).exclude.includes('/assets/email.js'));
});
