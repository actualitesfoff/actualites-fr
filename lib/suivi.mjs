// Page « Mes sociétés » : le lecteur choisit les sociétés qu'il suit et voit aussitôt les achats et les cessions
// déclarés par leurs dirigeants depuis 90 jours, puis la suite qui correspond à son usage (lettre, offre Pro, presse).
// Le résultat ne demande jamais d'adresse e-mail. La liste reste dans le navigateur : elle n'est enregistrée sur
// l'appareil que si le lecteur le demande, et le fragment d'adresse (#s=...) n'est pas transmis au serveur.
// Élus américains exclus (5 U.S.C. § 13107(c)) : la page mène aussi vers l'offre Pro.
import { esc, fmtDate, flagText, ownerDisplayName } from './render.mjs';
import { currencyOf, money, officialURL, operations, sourceName, sumText, totals } from './pages.mjs';
import { effectiveDate } from './form4.mjs';
import { layout } from './gabarit.mjs';

const DAY = 86_400_000;
export const JOURS = 90;
export const MAX_SOCIETES = 10;
const MAX_OPERATIONS = 3;

// Date de l'opération, ou de la déclaration quand la première manque ou lui est postérieure (même règle que les fiches).
const quand = g => (effectiveDate(g) === g.date ? fmtDate(g.date) : 'déclarée le ' + fmtDate(effectiveDate(g)));

// Une entrée par société : totaux sur 90 jours (mêmes regroupements que les fiches) et dernières opérations.
export function suiviDonnees(dir, nowIso) {
  const sinceMs = Date.parse(nowIso) - JOURS * DAY;
  const societes = [...dir.companies.values()].map(c => {
    const { main } = operations(c.rows);
    const t = totals(main, { sinceMs });
    const recentes = main.filter(g => officialURL(g.url) && Date.parse((effectiveDate(g) || '1970-01-01') + 'T00:00:00Z') >= sinceMs);
    return {
      s: c.slug, n: c.name, p: c.country, i: [c.ids.ticker, c.ids.isin].filter(Boolean),
      nv: t.n.vente, na: t.n.achat, v: sumText(t.vente, t.n.vente, 'cession'), a: sumText(t.achat, t.n.achat, 'achat'),
      d: main[0] ? quand(main[0]) : null,
      o: recentes.slice(0, MAX_OPERATIONS).map(g => ({
        d: quand(g), k: g.direction, q: ownerDisplayName(g.owners?.[0]), m: money(g.value, currencyOf(g), g.currency),
        f: [g.plan10b5_1 && 'plan programmé (10b5-1)', flagText(g.flags).replace(/^ · /, '')].filter(Boolean).join(' · '),
        u: g.url, r: sourceName(g),
      })),
    };
  }).sort((x, y) => x.n.localeCompare(y.n, 'fr'));
  return { releve: nowIso, jours: JOURS, societes };
}

// Exemples cliquables : deux sociétés françaises et deux américaines, les plus actives sur la période.
export function exemplesSuivi(donnees, n = 2) {
  const actives = p => donnees.societes.filter(c => c.p === p && c.o.length)
    .sort((x, y) => (y.nv + y.na) - (x.nv + x.na) || x.n.localeCompare(y.n, 'fr')).slice(0, n);
  return [...actives('FR'), ...actives('US')].map(({ s, n: nom }) => ({ s, n: nom }));
}

// Un seul emplacement d'offre, toujours marqué « Publicité ». Éteint ou incomplet : rien n'est écrit dans la page.
export function offreHtml(offre) {
  if (offre?.active !== true || !offre.annonceur || !offre.texte || !/^https:\/\/[^\s"<>]+$/.test(offre.url || '')) return '';
  return `<aside class="suivi-offre" aria-label="Publicité"><p class="small muted">Publicité · ${esc(offre.annonceur)}</p><p>${esc(offre.texte)} <a href="${esc(offre.url)}" rel="sponsored nofollow noopener">Voir l’offre de ${esc(offre.annonceur)}</a></p></aside>`;
}

export function suiviPage(donnees, { offre = null, root = '../' } = {}) {
  const ex = exemplesSuivi(donnees);
  const nb = new Intl.NumberFormat('fr-FR').format(donnees.societes.length);
  const releve = new Date(donnees.releve).toLocaleString('fr-FR', { timeZone: 'Europe/Paris', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' });
  const body = `
<h1>Vos sociétés : leurs dirigeants achètent-ils ou vendent-ils ?</h1>
<p class="lead">Choisissez les actions que vous suivez. Vous voyez aussitôt ce que leurs dirigeants ont déclaré depuis ${JOURS} jours, avec le document officiel.</p>
<form class="recherche" id="suivi" role="search">
  <label for="societe">Ajoutez une société (${MAX_SOCIETES} au plus)</label>
  <div class="recherche-ligne"><input id="societe" type="search" autocomplete="off" spellcheck="false" maxlength="80" placeholder="Nom, symbole ou ISIN"></div>
</form>
<ul id="propositions" class="suivi-propositions" aria-label="Sociétés trouvées"></ul>
${ex.length ? `<p class="small muted" id="exemples">Par exemple : ${ex.map(e => `<a href="#s=${encodeURIComponent(e.s)}" data-slug="${esc(e.s)}">${esc(e.n)}</a>`).join(', ')}</p>` : ''}
<p id="etat" class="small muted" role="status" aria-live="polite"></p>
<noscript><p class="warn">Cette page a besoin de JavaScript. Vous pouvez aussi parcourir l’<a href="${root}societes/">annuaire des sociétés</a>.</p></noscript>
<div id="bilan" hidden>
<h2 class="h2">Ce que leurs dirigeants ont déclaré</h2>
<div id="cartes" class="suivi-cartes"></div>
<p class="suivi-memoire"><button type="button" id="garder" class="suivi-lien">Garder cette liste sur cet appareil</button> <button type="button" id="vider" class="suivi-lien">Tout effacer</button></p>
<fieldset class="suivi-usage"><legend>Vous suivez ces sociétés pour…</legend>
<div class="choix-grille">
<label class="choix"><input type="radio" name="usage" value="moi"><span><b>Moi</b><small>J’ai ou j’envisage ces actions</small></span></label>
<label class="choix"><input type="radio" name="usage" value="clients"><span><b>Mes clients</b><small>Banque privée, gestion de patrimoine, family office</small></span></label>
<label class="choix"><input type="radio" name="usage" value="article"><span><b>Un article ou une étude</b><small>Presse, recherche, enseignement</small></span></label>
</div></fieldset>
<div class="cta-box" data-suite="moi" hidden><strong>Ne revenez pas vérifier chaque matin</strong><p>La lettre du matin reprend les achats et les cessions déclarés la veille à Paris et à Wall Street. Elle est gratuite et couvre tout le marché, pas seulement votre liste.</p><p><a class="bouton" href="/#lettre">Recevoir la lettre du matin</a></p><p class="small"><a href="${root}lettre/">Lire d’abord la dernière lettre</a></p></div>
<div class="cta-box" data-suite="clients" hidden><strong>Un client qui vend, c’est un appel à passer</strong><p>Les alertes sur vos propres listes sont en préparation : aucune n’est envoyée aujourd’hui. La démonstration se fait sur vos sociétés.</p><p><a class="bouton" href="${root}contact/?objet=pro">Demander une démonstration</a></p><p class="small"><a href="${root}intelligence/">Ce qui fonctionne aujourd’hui</a></p></div>
<div class="cta-box" data-suite="article" hidden><strong>Citez le document, pas la rumeur</strong><p>Chaque ligne mène à la déclaration publiée par l’AMF ou la SEC. La méthode explique ce qui compte comme un achat ou une vente.</p><p><a class="bouton" href="${root}methode/">Lire la méthode</a></p><p class="small"><a href="${root}contact/?objet=presse">Contact presse</a></p></div>
${offreHtml(offre)}
</div>
<h2 class="h2">Avant d’en tirer une conclusion</h2>
<ul class="garde">
<li><b>Une vente n’est pas toujours un signal.</b> Impôt à payer, plan de vente programmé, besoin personnel : le motif figure rarement dans la déclaration.</li>
<li><b>Aucune opération ne veut pas dire aucun mouvement.</b> Seules les déclarations lues par notre collecte apparaissent. <a href="${root}methode/">Méthode et limites</a>.</li>
<li><b>Ni conseil, ni recommandation.</b> Cette page reprend des déclarations publiques et n’évalue pas les actions.</li>
</ul>
<p class="small muted">${esc(nb)} sociétés dont au moins une déclaration a été lue (AMF ou SEC), relevé du ${esc(releve)} (heure de Paris). Votre liste reste dans votre navigateur : elle n’est ni envoyée ni enregistrée par le site.</p>
<script>
// Exécuté avant la mesure facultative : la liste éventuelle est retirée de l'adresse, elle n'y est jamais relevée.
(function () { var m = /^#s=(.+)$/.exec(location.hash); if (m) { window.suiviInitial = m[1]; history.replaceState(null, '', location.pathname); } })();
</script>
<script type="module" src="${root}assets/suivi.js"></script>`;
  return layout({ root, title: 'Vos sociétés : les dirigeants achètent-ils ou vendent-ils ? · Actualites.fr', description: 'Choisissez vos actions et voyez les achats et ventes déclarés par leurs dirigeants depuis 90 jours, à Paris et à Wall Street, avec le document officiel.', canonicalPath: 'mes-societes/', noindex: !donnees.societes.length, body, kicker: 'Actualités financières : vos sociétés' });
}
