// Formatage commun (portugais du Brésil).
const MONTHS = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt() + ';');
export const num = (v, d = 0) => v.toLocaleString('pt-BR', { minimumFractionDigits: d, maximumFractionDigits: d });
export const monthName = m => MONTHS[Number(m.slice(5, 7)) - 1];
export const monthYear = m => `${monthName(m)} de ${m.slice(0, 4)}`;
export const day = d => d.slice(8, 10) + '/' + d.slice(5, 7);
export const fullDay = d => day(d) + '/' + d.slice(0, 4);
export function money(v) {
  for (const [unit, one, many] of [[1e9, 'bilhão', 'bilhões'], [1e6, 'milhão', 'milhões']]) {
    if (v >= unit * 0.99995) return `${num(v / unit, 1)} ${Number((v / unit).toFixed(1)) < 2 ? one : many}`;
  }
  return v >= 1000 ? num(v / 1000) + ' mil' : num(v, 2);
}
export const reais = v => 'R$\u00a0' + money(v);
export const json = v => JSON.stringify(v).replace(/</g, '\\u003c');
export const capital = s => s.charAt(0).toUpperCase() + s.slice(1);
export const lower = s => s.charAt(0).toLowerCase() + s.slice(1);
export const pct = (v, d = 1) => num(v, d) + '%';
export const signed = v => (v < 0 ? 'menos ' : '') + reais(Math.abs(v));
