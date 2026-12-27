// Icônes du site, dessinées pour Webjornal et animées par la feuille de style (classes d1, d2, gira, pulsa, sobe).
const P = {
  compra: '<path class="d1" d="M4 19c4 0 5-3 7-6s4-6 9-7"/><path class="d2" d="M15 5l5 1-2 5"/>',
  venda: '<path class="d1" d="M4 5c4 0 5 3 7 6s4 6 9 7"/><path class="d2" d="M18 13l2 5-5 1"/>',
  documento: '<path d="M6 3h8l4 4v14H6z"/><path class="d1" d="M9 11h6M9 14h6"/><path class="d2" d="M9 17h4"/>',
  calendario: '<path d="M4 6h16v14H4zM4 10h16M8 3v4M16 3v4"/><path class="d2" d="M9 15l2 2 4-4"/>',
  pessoas: '<circle cx="9" cy="8" r="3"/><path class="d1" d="M3 20c0-4 3-6 6-6s6 2 6 6"/><path class="d2" d="M15 5a3 3 0 010 6M17 14c3 1 4 3 4 6"/>',
  lupa: '<circle class="d1" cx="10" cy="10" r="6"/><path class="d2" d="M15 15l5 5"/>',
  sol: '<circle cx="12" cy="13" r="4"/><g class="gira"><path d="M12 4v2M12 20v2M3 13h2M19 13h2M5.6 6.6L7 8M17 18l1.4 1.4M18.400 6.600L17 8M7 18l-1.400 1.400"/></g>',
  casa: '<path class="d1" d="M3 11l9-7 9 7"/><path d="M6 10v10h12V10"/><path class="d2" d="M10 20v-6h4v6"/>',
  sucessao: '<path d="M12 21V11"/><path class="d1" d="M12 13C7 13 5 10 5 6c5 0 7 3 7 7z"/><path class="d2" d="M12 11c0-4 2-7 7-7 0 5-3 7-7 7z"/>',
  imposto: '<path d="M6 3h12v18l-3-2-3 2-3-2-3 2z"/><path class="d1" d="M9 15l6-7"/><path class="pulsa" d="M9.500 9h.01M14.500 14h.01"/>',
  equilibrio: '<path d="M12 4v16M8 20h8"/><g class="balanca"><path d="M5 7h14M5 7l-2 6h4zM19 7l-2 6h4z"/></g>',
  banco: '<path class="d1" d="M3 9l9-5 9 5z"/><path d="M4 20h16"/><path class="d2" d="M6 17v-5M10 17v-5M14 17v-5M18 17v-5"/>',
  seguro: '<path d="M12 3l8 3v6c0 5-4 8-8 9-4-1-8-4-8-9V6z"/><path class="d2" d="M8 12l3 3 5-6"/>',
  energia: '<path class="d1 pulsa" d="M13 2L5 14h6l-1 8 9-13h-6z"/>',
  petroleo: '<path class="sobe" d="M12 3c4 5 6 8 6 11a6 6 0 01-12 0c0-3 2-6 6-11z"/><path class="d2" d="M9 15a3 3 0 003 3"/>',
  mina: '<path class="d1" d="M3 19l6-10 4 6 2-3 6 7z"/><path class="pulsa" d="M17 5v3M15.500 6.500h3"/>',
  metal: '<path d="M4 20h16M6 20V9l5 3V9l5 3V5h2v15"/><path class="sobe" d="M15 3c1-1 2-1 3 0"/>',
  obra: '<path d="M5 21V8h8v13M13 12h6v9M3 21h18"/><path class="d2" d="M8 11h2M8 14h2M8 17h2M16 15h.01M16 18h.01"/>',
  comercio: '<path d="M5 8h14l-1 13H6z"/><path class="d1" d="M9 10V7a3 3 0 016 0v3"/>',
  transporte: '<g class="anda"><path d="M2 7h11v9H2zM13 10h4l4 3v3h-8"/><circle cx="6.500" cy="17.500" r="2"/><circle cx="17" cy="17.500" r="2"/></g>',
  agua: '<path class="onda" d="M2 9c2-2 4-2 6 0s4 2 6 0 4-2 6 0M2 15c2-2 4-2 6 0s4 2 6 0 4-2 6 0"/>',
  saude: '<path d="M12 20C5 15 3 12 3 8.500A4.500 4.500 0 0112 7a4.500 4.500 0 019 1.500c0 3.500-2 6.500-9 11.500z"/><path class="d1" d="M6 12h3l2-3 2 5 1-2h4"/>',
  farmacia: '<path d="M8.500 3.500l12 12a3.500 3.500 0 01-5 5l-12-12a3.500 3.500 0 015-5z"/><path class="d2" d="M9 14l5-5"/>',
  educacao: '<path class="d1" d="M2 9l10-5 10 5-10 5z"/><path d="M6 11v5c3 3 9 3 12 0v-5"/><path class="d2" d="M22 9v6"/>',
  tecnologia: '<path d="M4 5h16v11H4zM8 20h8M12 16v4"/><path class="d2" d="M9 9l-2 2 2 2M15 9l2 2-2 2"/>',
  telecom: '<path d="M12 12v9M9 21h6"/><circle cx="12" cy="10" r="1.500"/><path class="pulsa" d="M8 14a5.500 5.500 0 010-8M16 6a5.500 5.500 0 010 8M5 17a10 10 0 010-14M19 3a10 10 0 010 14"/>',
  alimentos: '<path d="M4 11h16a8 8 0 01-16 0zM8 21h8"/><path class="sobe" d="M9 7c0-2 2-2 2-4M14 7c0-2 2-2 2-4"/>',
  agro: '<path d="M12 21V9"/><path class="d1" d="M12 9c-3-1-3-4 0-6 3 2 3 5 0 6zM12 14c-4 0-5-2-5-5 3 0 5 2 5 5zM12 14c4 0 5-2 5-5-3 0-5 2-5 5z"/>',
  papel: '<path class="d1" d="M12 3l6 8h-3l4 6H5l4-6H6z"/><path d="M12 17v4"/>',
  quimica: '<path d="M10 3h4M11 3v6l-6 10c0 1 1 2 2 2h10c1 0 2-1 2-2L13 9V3"/><path class="pulsa" d="M9 17h.01M12 15h.01M14 18h.01"/>',
  maquinas: '<g class="gira"><circle cx="12" cy="12" r="5"/><path d="M12 3v4M12 17v4M3 12h4M17 12h4M5.600 5.600l2.800 2.800M15.600 15.600l2.800 2.800M18.400 5.600l-2.800 2.800M8.400 15.600l-2.800 2.800"/></g><circle cx="12" cy="12" r="1.500"/>',
  moda: '<path d="M12 8V6a2 2 0 112-2"/><path class="d1" d="M12 8l9 7c1 1 0 3-1 3H4c-1 0-2-2-1-3z"/>',
  turismo: '<path d="M4 21c5-3 11-3 16 0"/><path class="d1" d="M11 19c0-5 1-8 3-11"/><path class="d2" d="M14 8c-3-4-7-3-9 0 3-1 6-1 9 0zM14 8c4-3 7-1 7 3-2-2-4-3-7-3zM14 8c-1-3 0-5 3-6 0 3-1 5-3 6z"/>',
  grupo: '<path d="M9 3h6v5H9zM3 16h6v5H3zM15 16h6v5h-6z"/><path class="d2" d="M12 8v4M6 16v-4h12v4"/>',
};
export const icon = (name, cls = '') => `<svg class="ico ${cls}" viewBox="0 0 24 24" aria-hidden="true">${P[name] || P.grupo}</svg>`;

// Vague du calçadão de Copacabana, répétée et animée (motif de séparation du site).
export function wave(cls = '') {
  const line = (y, a) => { let d = `M0 ${y}`; for (let x = 0; x < 2400; x += 200) d += ` q50 ${-a} 100 0 t100 0`; return d; };
  return `<svg class="onda-faixa ${cls}" viewBox="0 0 1200 64" preserveAspectRatio="none" aria-hidden="true"><g><path d="${line(16, 26)}"/><path d="${line(34, 26)}"/><path d="${line(52, 26)}"/></g></svg>`;
}
