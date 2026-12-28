// Opérations nominatives des dirigeants de sociétés brésiliennes cotées aux États-Unis : lues dans l'état déjà
// collecté par Actualites.fr (formulaires 4 de la SEC), sans requête supplémentaire à la SEC.

// Noms d'émetteurs tels qu'ils figurent sur EDGAR. `usd` : cotée seulement en dollars.
export const COMPANIES = [
  [/^nu holdings/i, 'Nubank', true], [/^inter & co/i, 'Inter & Co', true], [/^stoneco/i, 'StoneCo', true],
  [/^vtex$/i, 'VTEX', true], [/^xp inc/i, 'XP', true], [/^pagseguro|^pagbank/i, 'PagBank', true],
  [/^afya/i, 'Afya', true], [/^vinci (partners|compass)/i, 'Vinci Compass', true],
  [/^patria investments/i, 'Patria', true], [/^zenvia/i, 'Zenvia', true], [/^vasta platform/i, 'Vasta', true],
  [/^ci&t/i, 'CI&T', true], [/^brasilagro/i, 'BrasilAgro'], [/^banco santander \(brasil\)/i, 'Santander Brasil'],
  [/^bank bradesco|^banco bradesco/i, 'Bradesco'], [/^ambev/i, 'Ambev'], [/^cosan/i, 'Cosan'], [/^braskem/i, 'Braskem'],
  [/petrobras/i, 'Petrobras'], [/^vale s\.?a/i, 'Vale'], [/^itau unibanco/i, 'Itaú Unibanco'], [/^embraer/i, 'Embraer'],
  [/^gerdau s/i, 'Gerdau'], [/^suzano s/i, 'Suzano'], [/^ultrapar/i, 'Ultrapar'], [/^telefonica brasil/i, 'Vivo'],
  [/^tim s\.?a/i, 'TIM'], [/energy co of minas gerais|\bcemig\b/i, 'Cemig'], [/^axia energia|centrais eletricas bras/i, 'Axia Energia'],
  [/companhia de saneamento basico|\bsabesp\b/i, 'Sabesp'], [/companhia paranaense|energy co of parana/i, 'Copel'],
  [/companhia siderurgica nacional|national steel co/i, 'CSN'], [/^jbs/i, 'JBS'], [/^sendas/i, 'Assaí'], [/^azul s/i, 'Azul'],
];
export const company = name => COMPANIES.find(([re]) => re.test(name || '')) || null;

// Devise : seulement ce que dit le document. Sans indication ni cotation exclusive en dollars, elle reste inconnue.
export function currency(row, usdOnly) {
  const notes = (row.notes || []).map(n => (typeof n === 'string' ? n : n?.text || '')).join(' ');
  if (/convert(?:ed|ion)?\b.{0,80}(?:U\.?S\.? ?dollars?|\bUSD\b|U\.S\.\$)/i.test(notes)) return 'USD';
  if (/(?:stated|reported|expressed|presented|denominated|prices?|amounts?)\b.{0,40}(?:brazilian rea(?:is|l)|\bBRL\b|R\$)/i.test(notes)) return 'BRL';
  return usdOnly || /\bAD[RS]s?\b|american depositary/i.test(row.security || '') ? 'USD' : null;
}

// Ordre des noms : la SEC écrit le nom de famille en premier, sans séparateur. On ne réordonne que les noms vérifiés.
export const NAMES = {
  'Junqueira Cristina Helena Zingaretti': 'Cristina Junqueira', 'Elsztain Alejandro Gustavo': 'Alejandro Elsztain',
  'de Souza Maia Maria Fernanda Nazareth Teixeira': 'Maria Fernanda Nazareth Teixeira de Souza Maia',
  'Ramalho Miranda Jose Augusto': 'Jose Augusto Ramalho Miranda', 'Horacio Stel Santiago': 'Santiago Horacio Stel',
  'Gomes Andre Spolidoro Ferreira': 'Andre Spolidoro Ferreira Gomes', 'Cordes Burkhard Otto': 'Burkhard Otto Cordes',
  'Derbli de Carvalho Joao Coelho Rua': 'Joao Coelho Rua Derbli de Carvalho', 'Ohtsuki Vitor': 'Vitor Ohtsuki',
  'Ximenes de Almeida Guilherme': 'Guilherme Ximenes de Almeida', 'Morais Silvio Jose': 'Silvio Jose Morais',
};
// Un titre n'est traduit que s'il est exact ; sinon il est cité tel que déclaré (« US CEO » n'est pas la présidence).
const TITLES = [[/^(chief executive officer|ceo)$/i, 'presidência executiva'], [/^(chief financial officer|cfo)$/i, 'diretoria financeira'],
  [/^(chief information officer|cio)$/i, 'diretoria de informação'], [/^chief strategy officer$/i, 'diretoria de estratégia'],
  [/^(chief operating officer|coo)$/i, 'diretoria de operações'], [/^(chief technology officer|cto)$/i, 'diretoria de tecnologia']];
export function role(roles = []) {
  const officer = roles.find(r => /^Dirigeant/.test(r));
  if (officer) {
    const title = officer.replace(/^Dirigeant( : )?/, '').trim();
    if (!title || /see remarks|w\/o|^(executive )?officer$/i.test(title)) return 'diretoria';
    return TITLES.find(([re]) => re.test(title))?.[1] || `diretoria (${title})`;
  }
  return roles.includes('Administrateur') ? 'conselho de administração' : 'acionista ou pessoa ligada';
}

export function secTrades(insiders, previous = []) {
  const rows = new Map(previous.map(r => [r.id, r]));
  for (const r of insiders) {
    const match = r.source === 'sec' && company(r.issuer?.name);
    if (!match || (r.direction !== 'achat' && r.direction !== 'vente') || !r.owners?.length || !r.shares) continue;
    rows.set(r.id, { id: r.id, form: r.form, accession: r.accession, filed: r.filingDate, date: r.date, url: r.url,
      company: match[1], ownerId: r.owners[0].cik, owner: NAMES[r.owners[0].name] || r.owners[0].name, role: role(r.owners[0].roles),
      sens: r.direction === 'achat' ? 1 : -1, shares: r.shares, value: r.price < 1000 ? r.value : null,
      currency: currency(r, match[2]), plan: Boolean(r.plan10b5_1), indirect: r.ownership === 'indirecte' });
  }
  // Un formulaire rectificatif (4/A) remplace la ligne d'origine : même personne, société, date et sens, quantité proche.
  const all = [...rows.values()];
  const replaced = new Set();
  for (const a of all.filter(r => r.form === '4/A')) for (const b of all) {
    if (b.form === '4' && b.ownerId === a.ownerId && b.company === a.company && b.date === a.date && b.sens === a.sens &&
      b.filed <= a.filed && Math.abs(b.shares - a.shares) <= a.shares * 0.2) replaced.add(b.id);
  }
  return all.filter(r => !replaced.has(r.id)).sort((a, b) => b.filed.localeCompare(a.filed) || b.id.localeCompare(a.id));
}

// Une ligne par personne, société, sens et devise sur la fenêtre affichée.
export function groupTrades(rows) {
  const groups = new Map();
  for (const r of rows) {
    const key = [r.ownerId, r.company, r.sens, r.currency].join('|');
    const g = groups.get(key);
    if (!g) { groups.set(key, { ...r, from: r.date, to: r.date, trades: 1, corrected: r.form === '4/A' }); continue; }
    g.trades++; g.shares += r.shares;
    g.value = g.value === null || r.value === null ? null : g.value + r.value;
    if (r.date < g.from) g.from = r.date;
    if (r.date > g.to) g.to = r.date;
    g.plan &&= r.plan; g.indirect &&= r.indirect; g.corrected ||= r.form === '4/A';
  }
  return [...groups.values()].sort((a, b) => b.filed.localeCompare(a.filed) || (b.value || 0) - (a.value || 0));
}
