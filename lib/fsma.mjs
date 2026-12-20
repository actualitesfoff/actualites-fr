import { validCalendarDate } from './parse.mjs';

export const listing = 'https://www.fsma.be/fr/transaction-search';
const clean = s => (s || '').replace(/<[^>]*>/g, ' ').replace(/&nbsp;/g, ' ')
  .replace(/&#0*39;|&apos;/g, "'").replace(/&quot;/g, '"').replace(/&amp;/g, '&').replace(/\s+/g,' ').trim();
const date = s => {
  const d = clean(s).replace(/^(\d\d)\/(\d\d)\/(\d{4})$/, '$3-$2-$1');
  if (!validCalendarDate(d)) throw Error('Date FSMA invalide');
  return d;
};

export function parseFsmaList(html) {
  const rows = new Map();
  for (const [tr] of html.matchAll(/<tr\b[^>]*>[\s\S]*?<\/tr>/gi)) {
    // La ligne de tri emploie la même classe, mais sur des cellules th.
    if (!/<td\b[^>]*views-field-field-ct-date-time\b/i.test(tr)) continue;
    const link = tr.match(/<a\b[^>]*\bhref="\/fr\/node\/(\d{1,12})"[^>]*>([\s\S]*?)<\/a>/i);
    const published = tr.match(/<td\b[^>]*views-field-field-ct-date-time[^>]*>([\s\S]*?)<\/td>/i);
    if (!link || !published || !clean(link[2])) throw Error('Ligne FSMA incomplète');
    const id = 'fsma:' + link[1];
    rows.set(id, { id, url:'https://www.fsma.be/fr/node/' + link[1], issuer:clean(link[2]), published:date(published[1]) });
    if (rows.size >= 50) break;
  }
  if (!rows.size) throw Error('Table FSMA absente ou vide');
  return [...rows.values()];
}

export function parseFsmaDetail(html, item) {
  const fields = new Map();
  for (const part of html.split(/<div\b[^>]*\bfield--name-field-ct-/i).slice(1)) {
    const key = part.match(/^([\w-]+)/)?.[1];
    if (!['date-time','issuer','declarer-type','transaction-date','transaction-type','transaction-currency',
      'transaction-quantity','amount','price','instrument-type','instrument-isin-code'].includes(key)) continue;
    const hits = [...part.matchAll(/<div\b([^>]*\bfield__item\b[^>]*)>([\s\S]*?)<\/div>/gi)];
    if (hits.length !== 1 || fields.has(key)) throw Error('Champ FSMA ambigu');
    const [, attrs, value] = hits[0];
    fields.set(key, { value:clean(value), raw:attrs.match(/\bcontent="([^"]*)"/)?.[1] });
  }
  const get = k => fields.get(k)?.value || '';
  const decimal = k => {
    const raw = fields.get(k)?.raw;
    if (raw === undefined) return null;
    if (!/^\d{1,24}(?:\.\d{1,18})?$/.test(raw)) throw Error('Décimale FSMA invalide');
    return raw;
  };
  if (get('issuer') !== item.issuer || date(get('date-time')) !== item.published ||
      !get('transaction-type') || !get('declarer-type')) throw Error('Déclaration FSMA incohérente');
  const operation = date(get('transaction-date'));
  if (operation > item.published) throw Error('Date postérieure à la publication FSMA');
  return { ...item, operation, role:get('declarer-type'), type:get('transaction-type'), instrument:get('instrument-type'),
    isin:/^[A-Z]{2}[A-Z0-9]{9}\d$/.test(get('instrument-isin-code')) ? get('instrument-isin-code') : null,
    currency:/^[A-Z]{3}$/.test(get('transaction-currency')) ? get('transaction-currency') : null,
    quantity:decimal('transaction-quantity'), price:decimal('price'), amount:decimal('amount') };
}

export async function collectFsma(state, nowIso, request) {
  const previous = state.fsmaScan || {};
  if (Date.parse(nowIso) - Date.parse(previous.lastAttempt) < 6 * 3600000) return;
  const scan = state.fsmaScan = {lastAttempt:nowIso, lastSuccess:previous.lastSuccess || null, status:'erreur'};
  const list = await request(listing, parseFsmaList);
  if (!list.value) return;
  const records = state.fsmaRecords ||= {};
  const pending = list.value.filter(x => !records[x.id] || records[x.id].published !== x.published || records[x.id].issuer !== x.issuer);
  scan.status = pending.length > 10 ? 'partiel' : 'ok';
  for (const item of pending.slice(0,10)) {
    const result = await request(item.url, html => parseFsmaDetail(html, item));
    if (result.value) records[item.id] = {...result.value, checkedAt:nowIso};
    else scan.status = 'partiel';
    if (result.skipped) break;
  }
  if (scan.status === 'ok') scan.lastSuccess = nowIso;
}
