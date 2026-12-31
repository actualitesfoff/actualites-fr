// Évite qu'une collecte ou modification du générateur retire silencieusement des fiches indexables.
import { readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

const origin = 'https://actualites.fr';
const profile = /^\/(?:societe|dirigeant)\/[a-z0-9][a-z0-9%-]*\/$/;

export function profiles(xml) {
  if (!/<urlset(?:\s[^>]*)?>/.test(xml) || !/<\/urlset>\s*$/.test(xml)) {
    throw new Error('Sitemap illisible : urlset attendu');
  }
  const paths = new Set();
  for (const match of xml.matchAll(/<loc>([^<]+)<\/loc>/g)) {
    const url = new URL(match[1]);
    if (url.origin !== origin || url.search || url.hash) {
      throw new Error('URL non canonique dans le sitemap : ' + match[1]);
    }
    if (profile.test(url.pathname)) paths.add(url.pathname);
  }
  if (!paths.size) throw new Error('Sitemap sans fiche financière : contrôle impossible');
  return paths;
}

export function continuity(previous, candidate) {
  const before = profiles(previous);
  const after = profiles(candidate);
  return { before: before.size, after: after.size, lost: [...before].filter(p => !after.has(p)).sort() };
}

export function checkBuild(previous, candidate, directory) {
  const result = continuity(previous, candidate);
  const missingFiles = [...profiles(candidate)].filter(p => !existsSync(join(directory, p.slice(1), 'index.html'))).sort();
  return { ...result, missingFiles };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    const [previousPath, candidatePath, directory] = process.argv.slice(2);
    if (!previousPath || !candidatePath || !directory) throw new Error('Usage : controle-continuite.mjs sitemap-public.xml sitemap-candidat.xml dist');
    const result = checkBuild(readFileSync(previousPath, 'utf8'), readFileSync(candidatePath, 'utf8'), directory);
    console.log(JSON.stringify(result, null, 2));
    if (result.lost.length || result.missingFiles.length) {
      console.error('::error::Publication suspendue : ' + result.lost.length + ' fiches retirées du sitemap, ' + result.missingFiles.length + ' fichiers manquants.');
      process.exitCode = 1;
    }
  } catch (error) {
    console.error('::error::Contrôle de continuité impossible : ' + error.message);
    process.exitCode = 1;
  }
}
