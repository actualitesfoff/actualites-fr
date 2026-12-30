// Résolution commune au rendu statique et au navigateur. Les adresses proviennent du build,
// jamais d'un nom transformé en slug. Un document inconnu reste en texte simple.
export const scanDocumentId = r => typeof r?.accession === 'string' && r.accession
  ? (r.source === 'amf' ? 'amf:' : 'sec:') + r.accession : null;
export const scanOwner = name => {
  const m = /^(.*?)\s+personne\s+(?:étroitement\s+)?li[ée]e\s+à\s+(.+)$/i.exec(name || '');
  return m ? 'Personne liée à ' + m[2].trim() : name || '';
};
const validSlug = s => typeof s === 'string' && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(s);
export function scanLinks(pages, id, declarant) {
  const index = pages?.scanDocuments;
  if (!id || !index || !Object.hasOwn(index, id)) return {};
  const r = index[id];
  return {
    societe: validSlug(r?.societe) ? '/societe/' + r.societe + '/' : null,
    declarant: declarant && declarant === r?.nom && validSlug(r?.declarant) ? '/dirigeant/' + r.declarant + '/' : null,
  };
}
export function scanOperations(d) {
  const fr = d?.france || {};
  const map = (rows, market) => (rows || []).filter(r => typeof r.value === 'number' && Number.isFinite(r.value) && (r.date || r.filingDate)).map(r => ({
    market, name: r.issuer?.name || 'Émetteur', declarant: scanOwner(r.owners?.[0]?.name), id: scanDocumentId(r),
    value: r.value, currency: r.currency || (market === 'us' ? 'USD' : 'EUR'),
    date: r.date && (!r.filingDate || r.date <= r.filingDate) ? r.date : r.filingDate || r.date, direction: r.direction,
  }));
  return [...map(d?.ventes, 'us'), ...map(d?.achats, 'us'), ...map(fr.ventes, 'fr'), ...map(fr.achats, 'fr')];
}
