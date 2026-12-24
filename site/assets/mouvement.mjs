// Mouvement de l'accueil : bandeau des derniers dépôts qui défile en continu (pause au survol ou au clavier).
// Rien ne bouge si le visiteur demande moins d'animations : le bandeau reste alors défilable à la main.
const calme = matchMedia('(prefers-reduced-motion: reduce)').matches;

function bandeau() {
  const tk = document.getElementById('tk');
  const wrap = tk?.querySelector('.wrap');
  if (!wrap || calme || wrap.querySelector('.tk-piste')) return;
  const items = [...wrap.children];
  if (items.length < 2) return;
  const piste = document.createElement('div');
  piste.className = 'tk-piste';
  items.forEach(el => piste.append(el));
  items.forEach(el => { const c = el.cloneNode(true); c.setAttribute('aria-hidden', 'true'); piste.append(c); });
  wrap.append(piste);
  tk.style.setProperty('--duree', Math.max(40, items.length * 12) + 's');
  tk.classList.add('defile');
}

// La collecte remplace le contenu du bandeau après le chargement (salle.mjs) : la piste est alors reconstruite avec les nouveaux dépôts.
function demarrer() {
  bandeau();
  const wrap = document.querySelector('#tk .wrap');
  if (wrap && !calme) new MutationObserver(bandeau).observe(wrap, { childList: true });
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', demarrer); else demarrer();
