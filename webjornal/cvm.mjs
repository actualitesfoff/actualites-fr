// Déclarations mensuelles des sociétés cotées brésiliennes (CVM, jeu de données VLMO, licence ODbL).
// Le fichier public donne l'organe (contrôleur, conseil, direction), jamais le nom de la personne.
import { inflateRawSync } from 'node:zlib';

export const cvmURL = year => `https://dados.cvm.gov.br/dados/CIA_ABERTA/DOC/VLMO/DADOS/vlmo_cia_aberta_${year}.zip`;

// Archive ZIP lue par son répertoire central : { nom: Buffer }.
// `only` : ne décompresse que les fichiers voulus.
export function unzip(buffer, only) {
  let end = buffer.length - 22;
  while (end >= 0 && buffer.readUInt32LE(end) !== 0x06054b50) end--;
  if (end < 0) throw new Error('ZIP CVM : répertoire central absent');
  const files = {};
  let p = buffer.readUInt32LE(end + 16);
  for (let i = buffer.readUInt16LE(end + 10); i > 0; i--) {
    if (buffer.readUInt32LE(p) !== 0x02014b50) throw new Error('ZIP CVM : entrée invalide');
    const method = buffer.readUInt16LE(p + 10), size = buffer.readUInt32LE(p + 20);
    const nameLength = buffer.readUInt16LE(p + 28), local = buffer.readUInt32LE(p + 42);
    const start = local + 30 + buffer.readUInt16LE(local + 26) + buffer.readUInt16LE(local + 28);
    const data = buffer.subarray(start, start + size), name = buffer.toString('latin1', p + 46, p + 46 + nameLength);
    if (method !== 0 && method !== 8) throw new Error('ZIP CVM : compression non prise en charge');
    if (!only || only.test(name)) files[name] = method ? inflateRawSync(data, { maxOutputLength: 200_000_000 }) : data;
    p += 46 + nameLength + buffer.readUInt16LE(p + 30) + buffer.readUInt16LE(p + 32);
  }
  return files;
}

// CSV de la CVM : latin-1, séparateur « ; », sans guillemets d'encadrement.
export function parseCSV(buffer, required) {
  const lines = buffer.toString('latin1').split(/\r?\n/).filter(Boolean);
  const head = lines[0].split(';');
  for (const name of required) if (!head.includes(name)) throw new Error('CSV CVM : colonne absente ' + name);
  return lines.slice(1).map(line => {
    const cells = line.split(';');
    return Object.fromEntries(head.map((name, i) => [name, cells[i] ?? '']));
  });
}

const DOC = ['CNPJ_Companhia', 'Data_Referencia', 'Versao', 'Data_Entrega', 'Link_Download'];
const OPS = ['CNPJ_Companhia', 'Nome_Companhia', 'Data_Referencia', 'Versao', 'Tipo_Empresa', 'Tipo_Cargo',
  'Tipo_Movimentacao', 'Tipo_Ativo', 'Caracteristica_Valor_Mobiliario', 'Data_Movimentacao', 'Quantidade',
  'Preco_Unitario', 'Volume'];
const SENS = { 'Compra à vista': 1, Compra: 1, 'Venda à vista': -1, Venda: -1 };
const median = list => [...list].sort((a, b) => a - b)[Math.floor(list.length / 2)];

export function readYear(zip) {
  const files = unzip(zip);
  const find = re => files[Object.keys(files).find(name => re.test(name))];
  const index = find(/^vlmo_cia_aberta_\d{4}\.csv$/), detail = find(/^vlmo_cia_aberta_con_\d{4}\.csv$/);
  if (!index || !detail) throw new Error('ZIP CVM : fichiers attendus absents');
  // Seule la dernière version de chaque formulaire compte (une société peut le redéposer).
  const forms = new Map();
  for (const d of parseCSV(index, DOC)) {
    const key = d.CNPJ_Companhia + '|' + d.Data_Referencia;
    if (Number(d.Versao) > Number(forms.get(key)?.Versao || 0)) forms.set(key, d);
  }
  const rows = [], stock = new Map(), other = new Map();
  for (const x of parseCSV(detail, OPS)) {
    const form = forms.get(x.CNPJ_Companhia + '|' + x.Data_Referencia), sens = SENS[x.Tipo_Movimentacao];
    if (!form || form.Versao !== x.Versao || x.Tipo_Empresa !== 'Companhia') continue;
    if (x.Tipo_Ativo !== 'Ações' && x.Tipo_Ativo !== 'Units') continue;
    const quantity = Number(x.Quantidade) || 0, price = Number(x.Preco_Unitario) || 0;
    if (!sens) {
      // Position détenue en début de mois et mouvements qui ne sont ni un achat ni une vente (rémunération, prêt...).
      const month = x.Data_Referencia.slice(0, 7), body = x.Tipo_Cargo.replace(/ ou Vinculado$/, '') || 'Grupo não informado';
      if (x.Tipo_Movimentacao === 'Saldo Inicial' && x.Tipo_Ativo === 'Ações') stock.set([x.CNPJ_Companhia, month, body].join('|'), (stock.get([x.CNPJ_Companhia, month, body].join('|')) || 0) + quantity);
      else if (quantity && x.Tipo_Movimentacao !== 'Saldo Inicial') {
        const key = [x.CNPJ_Companhia, month, body, x.Tipo_Movimentacao].join('|'), o = other.get(key) || { quantity: 0, count: 0 };
        o.quantity += quantity; o.count++; other.set(key, o);
      }
      continue;
    }
    rows.push({ cnpj: x.CNPJ_Companhia, name: x.Nome_Companhia, month: x.Data_Referencia.slice(0, 7),
      body: x.Tipo_Cargo.replace(/ ou Vinculado$/, '') || 'Grupo não informado', date: x.Data_Movimentacao, sens, quantity, price,
      value: Number(x.Volume) || quantity * price, kind: x.Caracteristica_Valor_Mobiliario });
  }
  const filings = [...forms.values()].map(d => ({ cnpj: d.CNPJ_Companhia, month: d.Data_Referencia.slice(0, 7),
    delivered: d.Data_Entrega, url: /^https:\/\/www\.rad\.cvm\.gov\.br\//.test(d.Link_Download) ? d.Link_Download : null }));
  return { rows, filings, stock, other };
}

// Prix aberrant (plus de cinq fois au-dessus ou au-dessous de la médiane du même titre) : ligne gardée et
// signalée, mais exclue des totaux et des classements. Quand le mois n'a pas assez de prix, la référence est la
// médiane de l'année, avec un seuil plus large (vingt fois) pour ne pas écarter une vraie variation de cours.
export function flagPrices(rows) {
  const groups = new Map(), yearly = new Map();
  for (const r of rows) if (r.price) {
    const key = r.cnpj + '|' + r.kind + '|' + r.month;
    groups.set(key, [...(groups.get(key) || []), r.price]);
    const year = key.slice(0, -3);
    if (!yearly.has(year)) yearly.set(year, []);
    yearly.get(year).push(r.price);
  }
  for (const [key, prices] of yearly) yearly.set(key, prices.length >= 5 ? median(prices) : 0);
  for (const r of rows) {
    const prices = groups.get(r.cnpj + '|' + r.kind + '|' + r.month);
    const ratio = r.price && prices.length >= 3 ? r.price / median(prices) : 1;
    const usual = yearly.get(r.cnpj + '|' + r.kind + '|' + r.month.slice(0, 4)), wide = r.price && usual ? r.price / usual : 1;
    r.suspect = ratio > 5 || ratio < 0.2 || wide > 20 || wide < 0.05;
  }
  return rows;
}

// Mois affiché : le plus récent pour lequel au moins 60 % du nombre habituel de sociétés ont déposé.
export function currentMonth(filings) {
  const counts = new Map();
  for (const f of filings) counts.set(f.month, (counts.get(f.month) || 0) + 1);
  const months = [...counts.keys()].sort();
  const usual = median([...counts.values()]);
  return months.filter(m => counts.get(m) >= usual * 0.6).at(-1) || null;
}

export function byBody(rows) {
  const groups = new Map();
  for (const r of rows) {
    const key = r.cnpj + '|' + r.body + '|' + r.month;
    const g = groups.get(key) || { cnpj: r.cnpj, name: r.name, body: r.body, month: r.month, bought: 0, sold: 0, ops: [] };
    g.ops.push(r);
    if (!r.suspect) g[r.sens > 0 ? 'bought' : 'sold'] += r.value;
    groups.set(key, g);
  }
  return [...groups.values()].map(g => ({ ...g, net: g.bought - g.sold, ops: g.ops.sort((a, b) => a.date.localeCompare(b.date)) }));
}
