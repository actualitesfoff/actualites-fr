// Mouvement de l'accueil : bandeau des derniers dépôts qui défile en continu (pause au survol ou au clavier).
// Rien ne bouge si le visiteur demande moins d'animations : le bandeau reste alors défilable à la main.
const calme = matchMedia('(prefers-reduced-motion: reduce)').matches;

function bandeau() {
  const tk = document.getElementById('tk');
  const wrap = tk?.querySelector('.wrap');
  if (!wrap || calme || wrap.dataset.defile) return;
  const items = [...wrap.children];
  if (items.length < 2) return;
  const piste = document.createElement('div');
  piste.className = 'tk-piste';
  items.forEach(el => piste.append(el));
  items.forEach(el => { const c = el.cloneNode(true); c.setAttribute('aria-hidden', 'true'); piste.append(c); });
  wrap.append(piste);
  wrap.dataset.defile = '1';
  tk.style.setProperty('--duree', Math.max(40, items.length * 7) + 's');
  tk.classList.add('defile');
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', bandeau); else bandeau();
