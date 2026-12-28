// Secteur (cadastro de la CVM) et codes de négociation (Formulário Cadastral) des sociétés, par CNPJ.
import { parseCSV, unzip } from './cvm.mjs';

export const CAD_URL = 'https://dados.cvm.gov.br/dados/CIA_ABERTA/CAD/DADOS/cad_cia_aberta.csv';
export const fcaURL = year => `https://dados.cvm.gov.br/dados/CIA_ABERTA/DOC/FCA/DADOS/fca_cia_aberta_${year}.zip`;

// Les 53 libellés de la CVM sont regroupés ; « Emp. Adm. Part. - X » (holding d'un secteur) rejoint X.
export const SECTORS = [
  [/Sem Setor Principal/, 'Holdings e participações', 'grupo'], [/Segurad/, 'Seguros', 'seguro'],
  [/Banco|Intermedia|Arrendamento|Crédito Imob|Securitiza|Bolsas/, 'Bancos e serviços financeiros', 'banco'],
  [/Energia El/, 'Energia elétrica', 'energia'], [/Petróleo/, 'Petróleo e gás', 'petroleo'], [/Extração/, 'Mineração', 'mina'],
  [/Metalurgia/, 'Metalurgia e siderurgia', 'metal'], [/Const/, 'Construção e imóveis', 'obra'], [/Comércio/, 'Comércio e varejo', 'comercio'],
  [/Transporte/, 'Transporte e logística', 'transporte'], [/Saneamento/, 'Saneamento, água e gás', 'agua'], [/médicos/i, 'Saúde', 'saude'],
  [/Farmac/, 'Farmacêutico e higiene', 'farmacia'], [/Educação/, 'Educação', 'educacao'], [/Informática/, 'Tecnologia e comunicação', 'tecnologia'],
  [/Telecom/, 'Telecomunicações', 'telecom'], [/Alimentos|Bebidas/, 'Alimentos e bebidas', 'alimentos'], [/Agric|Reflor/, 'Agronegócio', 'agro'],
  [/Papel|Embalagens/, 'Papel, celulose e embalagens', 'papel'], [/Petroqu/, 'Química e petroquímica', 'quimica'],
  [/M[áa]q/, 'Máquinas, equipamentos e veículos', 'maquinas'], [/Têxtil/, 'Moda e têxtil', 'moda'], [/Hospedagem|Lazer/, 'Turismo e lazer', 'turismo'],
];
export function sector(label) {
  const s = SECTORS.find(([re]) => re.test(label || ''));
  return s ? { name: s[1], icon: s[2] } : null;
}

export function readSectors(csv) {
  const out = new Map();
  for (const r of parseCSV(csv, ['CNPJ_CIA', 'SETOR_ATIV', 'SIT'])) {
    const s = sector(r.SETOR_ATIV);
    // Un même CNPJ peut avoir plusieurs inscriptions : l'active l'emporte.
    if (s && (r.SIT === 'ATIVO' || !out.has(r.CNPJ_CIA))) out.set(r.CNPJ_CIA, s);
  }
  return out;
}

export function readTickers(zip) {
  const files = unzip(zip), file = files[Object.keys(files).find(n => /valor_mobiliario/.test(n))];
  if (!file) throw new Error('ZIP CVM : codes de négociation absents');
  const rows = parseCSV(file, ['CNPJ_Companhia', 'Versao', 'Valor_Mobiliario', 'Codigo_Negociacao', 'Sigla_Entidade_Administradora', 'Data_Fim_Negociacao']);
  const last = new Map(), out = new Map();
  for (const r of rows) last.set(r.CNPJ_Companhia, Math.max(last.get(r.CNPJ_Companhia) || 0, Number(r.Versao)));
  for (const r of rows) {
    const code = r.Codigo_Negociacao.trim().toUpperCase();
    if (Number(r.Versao) !== last.get(r.CNPJ_Companhia) || r.Data_Fim_Negociacao || r.Sigla_Entidade_Administradora !== 'B3') continue;
    if (!/^(Ações|Units)/.test(r.Valor_Mobiliario) || !/^[A-Z][A-Z0-9]{3}\d{1,2}$/.test(code)) continue;
    const list = out.get(r.CNPJ_Companhia) || [];
    if (!list.includes(code)) out.set(r.CNPJ_Companhia, [...list, code].sort());
  }
  return out;
}
