// Noms usuais das companhias (o cadastro da CVM usa a razão social em maiúsculas).
const KNOWN = {
  'EZ TEC EMPREEND. E PARTICIPAÇÕES S/A': 'EZTEC', 'MRV ENGENHARIA E PARTICIPAÇÕES S/A': 'MRV',
  'CURY CONSTRUTORA E INCORPORADORA S.A.': 'Cury', 'LOCALIZA RENT A CAR SA': 'Localiza',
  'ITAÚ UNIBANCO HOLDING S.A.': 'Itaú Unibanco', 'ECORODOVIAS INFRAESTRUTURA E LOGÍSTICA S.A.': 'EcoRodovias',
  'PLANO & PLANO DESENVOLVIMENTO IMOBILIÁRIO S.A.': 'Plano & Plano', 'ORIZON VALORIZAÇÃO DE RESÍDUOS S.A.': 'Orizon',
  'MOURA DUBEUX ENGENHARIA S/A': 'Moura Dubeux', 'EVEN CONSTRUTORA E INCORPORADORA S/A': 'Even',
  'GPS PARTICIPAÇÕES E EMPREENDIMENTOS S/A': 'GPS', 'B3 S.A. - BRASIL, BOLSA, BALCÃO': 'B3',
  'CIA SANEAMENTO BÁSICO ESTADO SÃO PAULO': 'Sabesp', 'CIA SIDERURGICA NACIONAL': 'CSN',
  'COMPANHIA BRASILEIRA DE DISTRIBUIÇÃO': 'GPA', 'PETRÓLEO BRASILEIRO S.A. - PETROBRAS': 'Petrobras',
  'TELEC. BRASILEIRAS S.A. - TELEBRÁS': 'Telebras', 'USINAS SID DE MINAS GERAIS S.A.-USIMINAS': 'Usiminas',
  'BANCO BTG PACTUAL S/A': 'BTG Pactual', 'BANCO BRADESCO S.A.': 'Bradesco',
};
// Padrões, para razões sociais que mudam de grafia de um ano para outro.
const PATTERNS = [[/^BANCO SANTANDER \(BRASIL\)/, 'Santander Brasil'], [/^BANCO SANTANDER S/, 'Santander Espanha'], [/^BRASILAGRO/, 'BrasilAgro'], [/^INTER & CO/, 'Inter & Co'],
  [/^SENDAS DISTRIB/, 'Assaí'], [/CEMIG$/, 'Cemig'], [/COPEL$/, 'Copel'], [/^RAIA DROGASIL/, 'RD Saúde'], [/^CYRELA/, 'Cyrela'],
  [/^MULTIPLAN/, 'Multiplan'], [/^GOL LINHAS/, 'Gol'], [/^M\. ?DIAS BRANCO/, 'M. Dias Branco'], [/^BANESTES/, 'Banestes'],
  [/^HAGA/, 'Haga'], [/^ORANJEBTC/, 'OranjeBTC'], [/^BANCO MERCANTIL (DO )?BRASIL/, 'Banco Mercantil do Brasil'], [/^REDE D.OR/, "Rede D'Or"],
  [/COELBA$/, 'Coelba'], [/COELCE$/, 'Enel Ceará'], [/FERBASA$/, 'Ferbasa'], [/COMG[ÁA]S$/, 'Comgás'], [/^SMARTFIT/, 'Smart Fit'],
  [/^PORTO SEGURO/, 'Porto Seguro'], [/^ULTRAPAR/, 'Ultrapar'], [/^MELIUZ/, 'Méliuz'], [/^PDG REALTY/, 'PDG'], [/^JBS/, 'JBS']];
const UPPER = new Set(['ABC', 'BMG', 'BTG', 'BRB', 'CVC', 'JHSF', 'JSL', 'MRV', 'WEG', 'BRF', 'CSN', 'TIM', 'CPFL', 'EDP', 'B3', 'GPS',
  'PBG', 'RNI', 'LOG', 'SLC', 'CCR', 'TOTVS', 'JBS', 'MBRF', 'IRB', 'PRIO', 'SYN', 'BB', 'CSU', 'LWSA', 'SBF', 'C&A', 'BR']);
const LOWER = new Set(['E', 'DE', 'DO', 'DA', 'DOS', 'DAS', 'EM']);
const plain = s => s.replace(/\s*[-,]?\s*(EM RECUPERA.*)$/i, '').trim();
export function shortName(legal) {
  const name = plain(legal);
  if (KNOWN[name] || KNOWN[legal]) return KNOWN[name] || KNOWN[legal];
  const known = PATTERNS.find(([re]) => re.test(name));
  if (known) return known[1];
  const bare = name.replace(/[\s,-]*\bS\.?\s?[/.]?\s?A\.?\s*$/i, '').trim();
  return bare.split(/\s+/).map((w, i) => UPPER.has(w) ? w : i && LOWER.has(w) ? w.toLowerCase()
    : w.charAt(0) + w.slice(1).toLowerCase()).join(' ');
}
export const slug = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/&/g, ' e ')
  .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const masculine = name => /^(banco|grupo|itaú|btg|bradesco|magazine|santander|gpa|irb|assaí|atacadão)\b/i.test(name);
export const of = name => (masculine(name) ? 'do ' : 'da ') + name;
// Sujeito da manchete e concordância do verbo.
export function subject(body, name) {
  const [who, plural] = { Controlador: ['Controladores', true], 'Conselho de Administração': ['Conselheiros', true],
    Diretor: ['Diretores', true], 'Conselho Fiscal': ['Membros do conselho fiscal', true] }[body] || ['Membros de comitês', true];
  return { text: `${who} ${of(name)}`, plural };
}
