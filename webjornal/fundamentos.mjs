// Données d'entreprise publiées par la CVM (ODbL) : comptes (DFP, ITR), capital et actionnaires (FRE), rémunération
// moyenne des organes (FRE) et derniers communiqués (IPE). Tout est lu par CNPJ, seule la dernière version compte.
import { unzip } from './cvm.mjs';

const BASE = 'https://dados.cvm.gov.br/dados/CIA_ABERTA/DOC';
export const url = (kind, year) => `${BASE}/${kind}/DADOS/${kind.toLowerCase()}_cia_aberta_${year}.zip`;

// Lecture ligne à ligne, sans créer d'objet pour les lignes écartées : ces fichiers dépassent 50 Mo.
export function* rows(buffer, needed, keep) {
  let start = 0, head = null;
  while (start < buffer.length) {
    let end = buffer.indexOf(10, start); if (end < 0) end = buffer.length;
    const line = buffer.toString('latin1', start, buffer[end - 1] === 13 ? end - 1 : end); start = end + 1;
    if (!head) { head = line.split(';'); for (const n of needed) if (!head.includes(n)) throw new Error('CSV CVM : colonne absente ' + n); continue; }
    if (!line || (keep && !keep(line))) continue;
    const cells = line.split(';'), row = {};
    for (const n of needed) row[n] = cells[head.indexOf(n)] ?? '';
    yield row;
  }
}
const pick = (files, re) => files[Object.keys(files).find(n => re.test(n))];
const number = s => Number(s) || 0;

// Comptes : recettes, résultat et capitaux propres. Consolidé si la société consolide, sinon individuel.
const ACCOUNT = ['CNPJ_CIA', 'VERSAO', 'ESCALA_MOEDA', 'MOEDA', 'DT_FIM_EXERC', 'CD_CONTA', 'DS_CONTA', 'VL_CONTA', 'DT_REFER'];
const REVENUE = /;3\.01;/, PROFIT = /;3\.\d\d;(Lucro|Resultado)[^;]*(Per[íi]odo)/i, EQUITY = /;2\.\d\d;Patrim[ôo]nio L[íi]quido/i;
const months = (a, b) => (Number(b.slice(0, 4)) - Number(a.slice(0, 4))) * 12 + Number(b.slice(5, 7)) - Number(a.slice(5, 7)) + 1;
export function readAccounts(zip, quarterly = false, out = new Map()) {
  const files = unzip(zip, /_(DRE|BPP)_(con|ind)_\d{4}\.csv$/);
  const found = new Map();
  for (const scope of ['con', 'ind']) {
    for (const r of rows(pick(files, new RegExp(`_DRE_${scope}_`)), [...ACCOUNT, 'DT_INI_EXERC'], l => REVENUE.test(l) || PROFIT.test(l))) {
      const size = months(r.DT_INI_EXERC, r.DT_FIM_EXERC);
      if (r.MOEDA !== 'REAL' || size !== (quarterly ? 3 : 12)) continue;
      put(found, r, scope, r.CD_CONTA === '3.01' ? 'revenue' : 'profit');
    }
    if (!quarterly) for (const r of rows(pick(files, new RegExp(`_BPP_${scope}_`)), ACCOUNT, l => EQUITY.test(l))) if (r.MOEDA === 'REAL') put(found, r, scope, 'equity');
  }
  for (const { cnpj, end, scope, refer, version, ...v } of found.values()) {
    if (!out.has(cnpj)) out.set(cnpj, new Map());
    const list = out.get(cnpj), old = list.get(end);
    // Le consolidé l'emporte ; à périmètre égal, le document le plus récent (chiffres éventuellement retraités).
    if (!old || (old.scope === 'ind' && scope === 'con') || (old.scope === scope && refer > old.refer)) list.set(end, { end, scope, refer, ...v });
  }
  return out;
}
function put(found, r, scope, field) {
  const key = [r.CNPJ_CIA, r.DT_FIM_EXERC, scope, r.DT_REFER].join('|'), version = number(r.VERSAO);
  let x = found.get(key);
  if (!x || x.version < version) found.set(key, x = { cnpj: r.CNPJ_CIA, end: r.DT_FIM_EXERC, scope, refer: r.DT_REFER, version });
  if (x.version === version && x[field] === undefined) x[field] = number(r.VL_CONTA) * (r.ESCALA_MOEDA === 'MIL' ? 1000 : 1);
}

const title = s => s === s.toUpperCase() ? s.toLowerCase().replace(/(^|[\s(.-])(\p{L})/gu, (_, a, b) => a + b.toUpperCase()).replace(/ (De|Da|Do|Dos|Das|E) /g, w => w.toLowerCase()).replace(/\b(S\.?a\.?|Llc|Lp|Inc|Ltda|Bndes|Bndespar|Fia|Fip|Previ|Petros|Funcef|Gic|Ii|Iii|Iv)(?=[\s.,)-]|$)/g, w => w.toUpperCase()).replace(/\bLTDA\b/g, 'Ltda').replace(/\bINC\b/g, 'Inc') : s;
export function readReference(zip) {
  const files = unzip(zip, /_(posicao_acionaria|distribuicao_capital|capital_social|remuneracao_total_orgao|administrador_declaracao_genero)_\d{4}\.csv$/);
  const out = new Map(), base = ['CNPJ_Companhia', 'Versao'];
  const latest = (name, fields, each, keep) => {
    const list = [...rows(pick(files, new RegExp(`_${name}_\\d{4}\\.csv$`)), [...base, ...fields], keep)], top = new Map();
    for (const r of list) top.set(r.CNPJ_Companhia, Math.max(top.get(r.CNPJ_Companhia) || 0, number(r.Versao)));
    for (const r of list) if (number(r.Versao) === top.get(r.CNPJ_Companhia)) {
      if (!out.has(r.CNPJ_Companhia)) out.set(r.CNPJ_Companhia, { holders: [], pay: [], women: null });
      each(out.get(r.CNPJ_Companhia), r);
    }
  };
  latest('capital_social', ['Tipo_Capital', 'Quantidade_Acoes_Ordinarias', 'Quantidade_Acoes_Preferenciais', 'Quantidade_Total_Acoes'], (c, r) => {
    if (r.Tipo_Capital === 'Capital Integralizado' || (!c.shares && r.Tipo_Capital === 'Capital Emitido')) c.shares = { on: number(r.Quantidade_Acoes_Ordinarias), pn: number(r.Quantidade_Acoes_Preferenciais), total: number(r.Quantidade_Total_Acoes) };
  });
  latest('distribuicao_capital', ['Quantidade_Acionistas_PF', 'Quantidade_Acionistas_PJ', 'Quantidade_Acionistas_Investidores_Institucionais', 'Percentual_Total_Acoes_Circulacao', 'Data_Ultima_Assembleia'], (c, r) => {
    c.base = { people: number(r.Quantidade_Acionistas_PF), firms: number(r.Quantidade_Acionistas_PJ), funds: number(r.Quantidade_Acionistas_Investidores_Institucionais), free: number(r.Percentual_Total_Acoes_Circulacao), date: r.Data_Ultima_Assembleia };
  });
  // Actionnaires directs de contrôle ou à 5 % au moins d'une classe. Seules les personnes morales sont nommées : les
  // personnes physiques (souvent des familles entières) sont additionnées, sans nom, CPF ni adresse.
  latest('posicao_acionaria', ['Acionista', 'Tipo_Pessoa_Acionista', 'ID_Acionista_Relacionado', 'Percentual_Total_Acoes_Circulacao', 'Percentual_Acao_Ordinaria_Circulacao', 'Percentual_Acao_Preferencial_Circulacao', 'Acionista_Controlador'], (c, r) => {
    if (r.ID_Acionista_Relacionado) return;
    const h = { name: title(r.Acionista.trim()), total: number(r.Percentual_Total_Acoes_Circulacao), on: number(r.Percentual_Acao_Ordinaria_Circulacao), pn: number(r.Percentual_Acao_Preferencial_Circulacao), control: r.Acionista_Controlador === 'S' };
    h.kind = /tesouraria/i.test(h.name) ? 'treasury' : /^outros$/i.test(h.name) ? 'others' : 'holder';
    if (h.kind === 'holder' && r.Tipo_Pessoa_Acionista !== 'PJ') {
      if (!h.total) return;
      const p = c.holders.find(x => x.kind === 'people') || (c.holders.push({ name: 'Pessoas físicas', kind: 'people', count: 0, total: 0, on: 0, pn: 0, control: false }), c.holders.at(-1));
      p.count++; p.total += h.total; p.on += h.on; p.pn += h.pn; p.control ||= h.control;
    } else if (h.kind !== 'holder' ? h.total : h.total && (h.control || Math.max(h.total, h.on, h.pn) >= 5)) c.holders.push(h);
  });
  latest('remuneracao_total_orgao', ['Data_Referencia', 'Data_Fim_Exercicio_Social', 'Orgao_Administracao', 'Total_Remuneracao_Orgao', 'Numero_Membros_Remunerados', 'Salario', 'Bonus', 'Participacao_Resultados', 'Baseada_Acoes'], (c, r) => {
    const members = number(r.Numero_Membros_Remunerados), sum = number(r.Total_Remuneracao_Orgao);
    if (members >= 1 && sum > 0) c.pay.push({ forecast: r.Data_Fim_Exercicio_Social >= r.Data_Referencia, year: r.Data_Fim_Exercicio_Social.slice(0, 4), body: r.Orgao_Administracao, members, total: sum, average: sum / members, fixed: number(r.Salario), variable: number(r.Bonus) + number(r.Participacao_Resultados), shares: number(r.Baseada_Acoes) });
  });
  latest('administrador_declaracao_genero', ['Orgao_Administracao', 'Quantidade_Feminino', 'Quantidade_Masculino', 'Quantidade_Nao_Binario', 'Quantidade_Outros', 'Quantidade_Sem_Resposta'], (c, r) => {
    const all = ['Feminino', 'Masculino', 'Nao_Binario', 'Outros', 'Sem_Resposta'].reduce((t, k) => t + number(r['Quantidade_' + k]), 0);
    if (r.Orgao_Administracao === 'Conselho de Administração - Efetivos' && all) c.women = { women: number(r.Quantidade_Feminino), all, silent: number(r.Quantidade_Sem_Resposta) };
  });
  for (const c of out.values()) {
    // L'exercice du formulaire en cours est une prévision, gardée à part. Un flottant incompatible avec le contrôle est écarté.
    const control = c.holders.filter(h => h.control).reduce((t, h) => t + h.total, 0);
    if (c.base && (c.base.free > 100 || c.base.free + control > 101)) c.base.free = 0;
  }
  return out;
}

export const NEWS = { 'Fato Relevante': 'Fato relevante', 'Comunicado ao Mercado': 'Comunicado ao mercado', 'Aviso aos Acionistas': 'Aviso aos acionistas' };
export function readNews(zip, out = new Map()) {
  const file = pick(unzip(zip), /ipe_cia_aberta_\d{4}\.csv$/), seen = new Map();
  for (const r of rows(file, ['CNPJ_Companhia', 'Categoria', 'Assunto', 'Data_Entrega', 'Protocolo_Entrega', 'Versao', 'Link_Download'], l => /;(Fato Relevante|Comunicado ao Mercado|Aviso aos Acionistas);/.test(l))) {
    const subject = r.Assunto.split('||')[0].replace(/\s+/g, ' ').trim();
    if (!NEWS[r.Categoria] || subject.length < 6 || !/^https:\/\/www\.rad\.cvm\.gov\.br\//.test(r.Link_Download)) continue;
    // Une nouvelle version du même document remplace la précédente.
    const key = [r.CNPJ_Companhia, r.Categoria, subject.toLowerCase(), r.Data_Entrega].join('|');
    if (number(r.Versao) >= (seen.get(key)?.version || 0)) seen.set(key, { cnpj: r.CNPJ_Companhia, version: number(r.Versao), kind: r.Categoria, date: r.Data_Entrega, text: subject === subject.toUpperCase() ? subject.charAt(0) + subject.slice(1).toLowerCase() : subject, url: r.Link_Download });
  }
  for (const n of seen.values()) { if (!out.has(n.cnpj)) out.set(n.cnpj, []); out.get(n.cnpj).push(n); }
  for (const list of out.values()) list.sort((a, b) => b.date.localeCompare(a.date));
  return out;
}
