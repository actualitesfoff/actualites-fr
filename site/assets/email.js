// Aide à la saisie des adresses e-mail : propose les domaines courants, gmail en premier. Agit sur tout champ
// type="email" de la page, y compris un formulaire ajouté après coup. Rien n'est envoyé ni enregistré.
const DOMAINES = ['gmail.com', 'orange.fr', 'hotmail.com', 'outlook.com', 'yahoo.fr', 'icloud.com', 'free.fr', 'hotmail.fr', 'outlook.fr',
  'laposte.net', 'sfr.fr', 'wanadoo.fr', 'live.fr', 'yahoo.com', 'proton.me', 'skynet.be', 'telenet.be', 'proximus.be'];

// Propositions pour une saisie : dès trois caractères avant l'arobase, puis selon le début du domaine.
export function proposer(saisie, max = 4) {
  const m = /^([^\s@]+)(?:@([^\s@]*))?$/.exec(String(saisie).trim());
  if (!m || (m[2] === undefined && m[1].length < 3)) return [];
  const debut = (m[2] || '').toLowerCase();
  if (DOMAINES.includes(debut)) return [];
  return DOMAINES.filter(d => d.startsWith(debut)).slice(0, max).map(d => m[1] + '@' + d);
}

if (typeof document !== 'undefined') {
  const liste = document.createElement('ul');
  liste.id = 'email-propositions';
  liste.className = 'email-propositions';
  liste.setAttribute('role', 'listbox');
  liste.setAttribute('aria-label', 'Adresses proposées');
  liste.hidden = true;
  document.body.append(liste);
  let champ = null;
  let actif = -1;
  const estEmail = n => n instanceof HTMLInputElement && n.type === 'email';

  const fermer = () => {
    liste.hidden = true;
    actif = -1;
    champ?.setAttribute('aria-expanded', 'false');
    champ?.removeAttribute('aria-activedescendant');
  };
  const choisir = texte => {
    const c = champ;
    c.value = texte;
    c.dispatchEvent(new Event('input', { bubbles: true }));
    c.dispatchEvent(new Event('change', { bubbles: true }));
    fermer();
  };
  const activer = i => {
    actif = i;
    [...liste.children].forEach((li, n) => li.setAttribute('aria-selected', String(n === i)));
    champ.setAttribute('aria-activedescendant', liste.children[i].id);
  };
  const placer = () => {
    const r = champ.getBoundingClientRect();
    Object.assign(liste.style, { left: r.left + scrollX + 'px', top: r.bottom + scrollY + 'px', width: r.width + 'px' });
  };
  const ouvrir = () => {
    const textes = proposer(champ.value);
    if (!textes.length) return fermer();
    actif = -1;
    champ.removeAttribute('aria-activedescendant');
    liste.replaceChildren(...textes.map((t, i) => {
      const li = document.createElement('li');
      li.id = 'email-proposition-' + i;
      li.setAttribute('role', 'option');
      li.setAttribute('aria-selected', 'false');
      li.textContent = t;
      return li;
    }));
    placer();
    liste.hidden = false;
    champ.setAttribute('aria-expanded', 'true');
  };

  document.addEventListener('input', e => {
    if (!estEmail(e.target) || !e.isTrusted) return;
    if (champ !== e.target) {
      champ = e.target;
      for (const [k, v] of Object.entries({ role: 'combobox', 'aria-autocomplete': 'list', 'aria-controls': liste.id })) champ.setAttribute(k, v);
    }
    // Remplissage automatique du navigateur : l'adresse est déjà complète.
    if (e.inputType === 'insertReplacementText' || !e.inputType) fermer(); else ouvrir();
  });
  document.addEventListener('keydown', e => {
    if (liste.hidden || e.target !== champ) return;
    const n = liste.children.length;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); activer(e.key === 'ArrowDown' ? (actif + 1) % n : (actif <= 0 ? n : actif) - 1); }
    else if (e.key === 'Enter' && actif >= 0) { e.preventDefault(); choisir(liste.children[actif].textContent); }
    else if (e.key === 'Escape') fermer();
  });
  // Le champ garde le focus pendant le choix : le clavier du téléphone reste ouvert.
  liste.addEventListener('pointerdown', e => e.preventDefault());
  liste.addEventListener('mousedown', e => e.preventDefault());
  liste.addEventListener('click', e => { const li = e.target.closest('li'); if (li) choisir(li.textContent); });
  document.addEventListener('focusout', e => { if (e.target === champ) fermer(); });
  // La page peut bouger pendant la saisie (données de l'accueil chargées après coup) : la liste suit le champ.
  new ResizeObserver(() => { if (!liste.hidden) placer(); }).observe(document.body);
}
