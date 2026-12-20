import { filingIndexURL, parseFormIndex } from './edgar-index.mjs';
import { validCalendarDate } from './parse.mjs';

const families = new Map([['144','144'], ['SC 13D','13d'], ['SC 13G','13g'], ['SCHEDULE 13D','13d'],
  ['SCHEDULE 13G','13g'], ['13F-HR','13f'], ['13F-NT','13f']]);
export const family = form => families.get(String(form).replace(/\/A$/, ''));
const forms = new Set(['4','4/A', ...[...families.keys()].flatMap(f => [f,f+'/A'])]);

export function splitIndex(html) {
  const ownership = [], notices = [];
  for (const e of parseFormIndex(html,{forms})) {
    if (!family(e.form)) { ownership.push(e); continue; }
    if (!validCalendarDate(e.dateFiled)) continue;
    notices.push({id:'sec:'+e.accession, accession:e.accession, form:e.form, filingDate:e.dateFiled,
      url:filingIndexURL(e.path), filers:e.filers, source:'sec'});
  }
  return { ownership, notices };
}

export function registryRows(state, day) {
  const seen = new Map();
  for (const row of [...Object.values(state.regulatoryFilings || {}), ...Object.values(state.filings || {})]) {
    if (!family(row.form) || row.source !== 'sec' || !validCalendarDate(row.filingDate) || row.filingDate > day ||
        !/^\d{10}-\d{2}-\d{6}$/.test(row.accession)) continue;
    const match = /^https:\/\/www\.sec\.gov\/Archives\/edgar\/data\/\d{1,10}\/(\d{18})\/(?:xsl[\w]+\/)?([\w.-]+)$/.exec(row.url);
    if (!match || match[1] !== row.accession.replaceAll('-','') || ['.','..'].includes(match[2])) continue;
    seen.set(row.accession, row);
  }
  return [...seen.values()].sort((a,b) => b.filingDate.localeCompare(a.filingDate) || a.accession.localeCompare(b.accession));
}
