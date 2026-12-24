// Page « Mes sociétés » : trois questions, une par écran, puis les achats et les cessions déclarés par les dirigeants
// des sociétés choisies depuis 90 jours, et trois gros boutons vers la suite (pages guide/, voir lib/guides.mjs).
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
const MAX_OPERATIONS = 2;

// Sociétés proposées en gros boutons : celles du portefeuille suivi d'abord, puis les plus actives sur la période.
function exemples(dir, societes, pays, n = 4) {
  const suivies = new Set([...dir.companies.values()].filter(c => c.tracked).map(c => c.slug));
  return societes.filter(c => c.p === pays && c.o.length)
    .sort((x, y) => suivies.has(y.s) - suivies.has(x.s) || (y.nv + y.na) - (x.nv + x.na) || x.n.localeCompare(y.n, 'fr'))
    .slice(0, n).map(c => c.s);
}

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
  return { releve: nowIso, jours: JOURS, exemples: { FR: exemples(dir, societes, 'FR'), US: exemples(dir, societes, 'US') }, societes };
}

const bouton = (nom, valeur, titre, aide) => `<button type="button" class="gros-bouton" data-${nom}="${valeur}"><b>${esc(titre)}</b><small>${esc(aide)}</small></button>`;
const suite = (root, href, titre, aide) => `<a class="gros-bouton" href="${root}${href}"><b>${esc(titre)}</b><small>${esc(aide)}</small></a>`;

export function suiviPage(donnees, { root = '../' } = {}) {
  const nb = new Intl.NumberFormat('fr-FR').format(donnees.societes.length);
  const releve = new Date(donnees.releve).toLocaleString('fr-FR', { timeZone: 'Europe/Paris', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' });
  const lettre = suite(root, 'guide/lettre-du-matin/', 'Être informé chaque matin', 'La lettre gratuite des achats et des ventes déclarés');
  const lire = suite(root, 'guide/lire-une-declaration/', 'Comprendre un achat ou une vente', 'Ce qu’une déclaration dit, et ce qu’elle ne dit pas');
  const pro = suite(root, 'guide/intelligence-pro/', 'Surveiller mes listes de clients', 'L’offre pour banques privées, CGP et family offices');
  const annuaire = suite(root, 'societes/', 'Parcourir toutes les sociétés', 'Paris et Wall Street, de la plus récente à la plus ancienne');
  const presse = suite(root, 'contact/?objet=presse', 'Écrire à la rédaction', 'Presse, recherche et partenariats');
  const body = `<div class="entonnoir">
<noscript><p class="warn">Cette page a besoin de JavaScript. Vous pouvez aussi parcourir l’<a href="${root}societes/">annuaire des sociétés</a>.</p></noscript>
<p class="etape-tete"><button type="button" id="retour-ecran" class="suivi-lien" hidden>Retour</button> <span id="progression">Question 1 sur 3</span></p>
<section class="ecran" data-ecran="1">
<h1 tabindex="-1">Vos sociétés : leurs dirigeants achètent-ils ou vendent-ils ?</h1>
<p class="lead">Trois questions, puis la réponse avec le document officiel. Pour qui suivez-vous des actions ?</p>
${bouton('usage', 'moi', 'Pour moi', 'J’ai ou j’envisage ces actions')}
${bouton('usage', 'clients', 'Pour mes clients', 'Banque privée, gestion de patrimoine, family office')}
${bouton('usage', 'article', 'Pour un article ou une étude', 'Presse, recherche, enseignement')}
</section>
<section class="ecran" data-ecran="2" hidden>
<h2 tabindex="-1">Où sont cotées vos sociétés ?</h2>
${bouton('marche', 'FR', 'À Paris', 'Déclarations publiées par l’AMF')}
${bouton('marche', 'US', 'À Wall Street', 'Formulaires 4 déposés à la SEC')}
${bouton('marche', 'tous', 'Les deux', 'Paris et Wall Street ensemble')}
</section>
<section class="ecran" data-ecran="3" hidden>
<h2 tabindex="-1">Quelle société voulez-vous vérifier ?</h2>
<form class="recherche" id="suivi" role="search"><label for="societe">Cherchez la vôtre</label>
<div class="recherche-ligne"><input id="societe" type="search" autocomplete="off" spellcheck="false" maxlength="80" placeholder="Nom, symbole ou ISIN"></div></form>
<p class="small muted" id="titre-choix">Ou choisissez parmi celles-ci</p>
<div id="propositions"></div>
</section>
<section class="ecran" data-ecran="4" hidden>
<h2 tabindex="-1">Ce que leurs dirigeants ont déclaré</h2>
<div id="cartes" class="suivi-cartes"></div>
<p class="suivi-memoire"><button type="button" id="ajouter" class="suivi-lien">Ajouter une société</button> <button type="button" id="garder" class="suivi-lien">Garder cette liste sur cet appareil</button> <button type="button" id="vider" class="suivi-lien">Tout effacer</button></p>
<h2 class="suite-titre">Que voulez-vous faire maintenant ?</h2>
<div data-suite="moi">${lettre}${lire}${annuaire}</div>
<div data-suite="clients" hidden>${pro}${lettre}${lire}</div>
<div data-suite="article" hidden>${lire}${lettre}${presse}</div>
<p class="reste">Vous restez sur Actualites.fr.</p>
<p class="small muted">Une vente peut servir à payer un impôt ou suivre un plan programmé. Aucune opération affichée ne veut pas dire aucun mouvement : seules les déclarations lues par notre collecte apparaissent. Ni conseil, ni recommandation.</p>
</section>
<p id="etat" class="small muted" role="status" aria-live="polite"></p>
<p class="small muted entonnoir-note">${esc(nb)} sociétés dont au moins une déclaration a été lue (AMF ou SEC), relevé du ${esc(releve)} (heure de Paris). Vos réponses et votre liste restent dans votre navigateur.</p>
</div>
<script>
// Exécuté avant la mesure facultative : la liste éventuelle est retirée de l'adresse, elle n'y est jamais relevée.
(function () { var m = /^#s=(.+)$/.exec(location.hash); if (m) { window.suiviInitial = m[1]; history.replaceState(null, '', location.pathname); } })();
</script>
<script type="module" src="${root}assets/suivi.js"></script>`;
  return layout({ root, title: 'Vos sociétés : les dirigeants achètent-ils ou vendent-ils ? · Actualites.fr', description: 'Trois questions pour voir les achats et ventes déclarés depuis 90 jours par les dirigeants de vos sociétés, à Paris et à Wall Street, avec le document officiel.', canonicalPath: 'mes-societes/', noindex: !donnees.societes.length, body, simple: true });
}
