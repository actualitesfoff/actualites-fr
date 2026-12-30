// Correspondance des documents affichés dans le journal et le radar avec les fiches effectivement générées.
import { scanDocumentId, scanOperations } from '../site/assets/liens-scan.mjs';
import { ownerDisplayName } from './render.mjs';

export function scanDocumentIds({ journal, dirigeants } = {}) {
  return new Set([...(journal?.entrees || []).map(e => e.id), ...scanOperations(dirigeants).map(o => o.id)].filter(Boolean));
}
export function buildScanDocuments(dir, wanted) {
  const owners = new Map();
  for (const p of dir.people.values()) for (const r of p.rows) owners.set(r, p.slug);
  const docs = new Map();
  for (const c of dir.companies.values()) for (const r of c.rows) {
    const id = scanDocumentId(r);
    if (!wanted.has(id)) continue;
    const d = docs.get(id) || { companies: new Set(), people: new Set(), names: new Set() };
    d.companies.add(c.slug);
    // Les proches masqués n'ont jamais de fiche dans dir.people. Un document ambigu ne fournit aucun lien de personne.
    d.people.add(owners.get(r) || null);
    d.names.add(ownerDisplayName(r.owners?.[0]));
    docs.set(id, d);
  }
  return Object.fromEntries([...docs].map(([id, d]) => [id, {
    societe: d.companies.size === 1 ? [...d.companies][0] : null,
    declarant: d.companies.size === 1 && d.people.size === 1 && d.names.size === 1 ? [...d.people][0] : null,
    nom: d.companies.size === 1 && d.people.size === 1 && d.names.size === 1 && [...d.people][0] ? [...d.names][0] : null,
  }]));
}
