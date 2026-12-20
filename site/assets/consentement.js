/* Mesure facultative. Aucun appel Google tant que la personne n'a pas accepté.
 * Le conteneur GTM doit contenir uniquement les balises de mesure consenties. */
(() => {
  if (location.hostname !== 'actualites.fr' || document.getElementById('ac-consent')) return;
  const key = 'actualites-consentement-v1';
  const duration = 180 * 86400000;
  let choice;
  try { const saved = JSON.parse(localStorage.getItem(key)); if (saved && Date.now() - saved.at < duration) choice = saved.choice; } catch {}
  const load = () => {
    if (document.querySelector('script[src*="googletagmanager.com"]')) return;
    window.dataLayer = window.dataLayer || [];
    function gtag() { window.dataLayer.push(arguments); }
    gtag('consent', 'default', {analytics_storage:'denied', ad_storage:'denied', ad_user_data:'denied', ad_personalization:'denied'});
    gtag('consent', 'update', {analytics_storage:'granted'});
    window.dataLayer.push({'gtm.start': Date.now(), event:'gtm.js'});
    const script = document.createElement('script');
    script.async = true; script.src = 'https://www.googletagmanager.com/gtm.js?id=GTM-K8LLL94N';
    document.head.append(script);
  };
  const container = document.createElement('section');
  container.id = 'ac-consent'; container.setAttribute('aria-label','Préférences de mesure');
  container.style.cssText = 'background:#fff;color:#17231e;padding:12px;border-top:1px solid #bbc9c1;font:14px system-ui;';
  container.innerHTML = '<button type="button" data-pref>Préférences de mesure</button><div data-panel hidden><p>Autoriser Google Analytics pour mesurer la fréquentation ? Le site reste accessible si vous refusez. <a href="/confidentialite/">Confidentialité</a></p><button type="button" data-yes>Accepter la mesure</button> <button type="button" data-no>Refuser la mesure</button></div>';
  for (const b of container.querySelectorAll('button')) b.style.cssText = 'padding:8px 12px;color:#17231e;background:white;border:1px solid #64756a;border-radius:4px;font:inherit;cursor:pointer;margin:4px';
  const panel = container.querySelector('[data-panel]');
  // Le choix doit être visible même sur les longues fiches historiques.
  panel.style.cssText = 'position:fixed;bottom:12px;left:12px;right:12px;max-width:560px;max-height:calc(100vh - 24px);overflow:auto;margin:auto;z-index:2147483640;padding:16px;background:#fff;color:#17231e;border:1px solid #64756a;border-radius:8px;box-shadow:0 4px 24px #0003;font:14px/1.5 system-ui;';
  const pref = container.querySelector('[data-pref]');
  panel.id = 'ac-consent-panel';
  pref.setAttribute('aria-controls', panel.id);
  const show = visible => { panel.hidden = !visible; pref.setAttribute('aria-expanded', String(visible)); };
  const set = next => {
    const revoke = choice === 'yes' && next === 'no';
    choice = next;
    try { localStorage.setItem(key, JSON.stringify({choice, at:Date.now()})); } catch {}
    show(false);
    if (next === 'yes') load();
    if (revoke) {
      window.dataLayer?.push(['consent','update',{analytics_storage:'denied'}]);
      for (const name of document.cookie.split(';').map(c=>c.split('=')[0].trim()).filter(n=>/^_ga(?:_|$)/.test(n))) {
        document.cookie = name+'=; Max-Age=0; Path=/';
        document.cookie = name+'=; Max-Age=0; Path=/; Domain=actualites.fr';
      }
      location.reload();
    }
  };
  pref.onclick = () => show(panel.hidden);
  container.querySelector('[data-yes]').onclick = () => set('yes');
  container.querySelector('[data-no]').onclick = () => set('no');
  document.body.append(container);
  show(choice !== 'yes' && choice !== 'no');
  if (choice === 'yes') load();
})();
