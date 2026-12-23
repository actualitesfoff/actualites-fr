// Pages guide/ : la suite de « Mes sociétés ». Deux pages par sujet : découvrir, puis agir. Chaque page suit le même
// ordre (titre, sous-titre, date, extrait réel, trois points, lecture) et se termine par un seul bouton.
// Deux emplacements d'offre au plus (config/publicites.json), éteints par défaut, jamais près du bouton ni sur l'offre Pro.
import { esc, fmtDate } from './render.mjs';
import { currencyOf, money, officialURL } from './pages.mjs';
import { layout } from './gabarit.mjs';

// Espaces insécables devant : ; ? ! » et après « : pas de signe seul en début de ligne sur téléphone.
const texte = t => esc(t).replace(/ (?=[:?!»%€]|;(?:\s|$))/g, '\u00a0').replace(/« /g, '«\u00a0');
const REDIGE = '2026-12-23';

export const GUIDES = [
  {
    chemin: 'lettre-du-matin/', visuel: 'lettre', publicites: true,
    titre: 'La lettre du matin : qui a acheté, qui a vendu hier',
    sous: 'Les déclarations de la veille à Paris et à Wall Street, réunies en une seule lecture avant l’ouverture.',
    points: ['Les plus gros achats et les plus grosses ventes, classés par montant', 'Le document officiel de l’AMF ou de la SEC à chaque ligne', 'Gratuite, avec une désinscription possible à tout moment'],
    sections: [
      ['Pourquoi la lire', [
        'Un dirigeant qui achète ou vend des actions de sa société doit le déclarer. Ces déclarations sont publiques, mais elles arrivent en ordre dispersé : des formulaires en anglais d’un côté, des documents PDF de l’autre. Les suivre vous-même demande d’ouvrir deux sites chaque jour et de trier des dizaines de lignes.',
        'La lettre fait ce tri. Elle est arrêtée chaque jour ouvré à 6 h, heure de Paris, à partir des déclarations publiées la veille. Celle du lundi couvre aussi le week-end. Vous voyez la société, la personne, le montant et la date, dans le même ordre tous les matins.',
      ]],
      ['Ce que nous retirons du bruit', [
        'Toutes les lignes ne se valent pas. Une remise d’actions gratuites n’est pas un achat : personne n’a sorti d’argent. La lettre la compte à part. Une vente faite pour régler un impôt, ou prévue de longue date par un plan, est signalée comme telle quand le document le précise.',
        'Quand plusieurs ordres figurent dans un même dépôt, ils sont regroupés avec leur prix moyen. Les montants restent dans la devise déclarée. Et si une source officielle n’a pas répondu à temps, la lettre l’écrit en haut de page au lieu de le cacher.',
      ]],
      ['Et maintenant ?', [
        'Si cette lecture peut vous éviter d’aller vérifier vous-même chaque matin, la page suivante explique comment vous inscrire, ce que devient votre adresse et comment arrêter.',
      ]],
    ],
    bouton: ['Voir comment la recevoir', 'guide/lettre-du-matin/recevoir/'],
  },
  {
    chemin: 'lettre-du-matin/recevoir/', visuel: 'lettre', publicites: true,
    titre: 'Recevoir la lettre du matin : comment faire',
    sous: 'Une adresse e-mail, un lien de confirmation, et rien d’autre à remplir.',
    points: ['Aucun nom, aucun téléphone, aucune carte bancaire', 'Votre inscription ne compte qu’après votre confirmation', 'Un lien de désinscription figure dans chaque édition'],
    sections: [
      ['À qui elle convient', [
        'À toute personne qui détient des actions en direct, suit quelques sociétés de près ou écrit sur la Bourse. Aucune connaissance technique n’est nécessaire. En revanche, si vous cherchez des conseils d’achat ou des objectifs de cours, elle ne vous conviendra pas : elle rapporte des faits déclarés, sans recommandation.',
      ]],
      ['Les deux étapes', [
        'Indiquez d’abord votre adresse et cochez la case d’accord. Vous recevez ensuite un message avec un lien de confirmation. Tant que vous n’avez pas cliqué sur ce lien, vous n’êtes pas inscrit. Cette étape empêche quelqu’un d’autre d’inscrire votre adresse à votre place.',
        'Le message n’arrive pas ? Regardez dans les courriers indésirables, puis vérifiez l’orthographe de l’adresse. Une seule lettre oubliée dans le nom de domaine suffit à perdre le message. Dans ce cas, refaites simplement la demande avec la bonne adresse.',
      ]],
      ['Ce que devient votre adresse', [
        'Elle sert à vous envoyer la lettre. La page Confidentialité indique qui la traite, combien de temps elle est gardée et comment la faire effacer. Votre liste de sociétés, elle, reste dans votre navigateur : elle n’est pas jointe à votre inscription.',
      ]],
      ['Un conseil', [
        'Lisez d’abord les ventes et les achats les plus importants, puis ouvrez le document officiel avant de vous faire une opinion. Une ligne isolée raconte rarement toute l’histoire. C’est la répétition, ou l’absence de répétition, qui mérite votre attention.',
      ]],
      ['Prêt à commencer ?', [
        'Le formulaire se trouve sur la page d’accueil. L’inscription est gratuite et vous pouvez l’arrêter quand vous voulez, sans avoir à vous justifier.',
      ]],
    ],
    bouton: ['Recevoir la lettre du matin', '#lettre'],
  },
  {
    chemin: 'lire-une-declaration/', visuel: 'exemple', publicites: true,
    titre: 'Un dirigeant vend ses actions : faut-il s’inquiéter ?',
    sous: 'Ce qu’une déclaration dit vraiment, ce qu’elle ne dit pas, et les pièges les plus courants.',
    points: ['Un achat et une vente ne se lisent pas de la même façon', 'Une remise d’actions gratuites n’est pas un achat', 'Le motif de l’opération est rarement écrit'],
    sections: [
      ['Pourquoi une vente ne suffit pas', [
        'Une vente peut financer une maison, un divorce, un impôt ou une simple diversification. Beaucoup de dirigeants reçoivent une partie de leur rémunération en actions : en vendre une fraction fait partie de leur vie courante. La déclaration donne le nombre de titres, le prix et la date. Elle ne donne presque jamais la raison.',
        'Aux États-Unis, une vente peut aussi suivre un plan fixé à l’avance, appelé 10b5-1. La décision a alors été prise des semaines ou des mois plus tôt. La date de l’opération ne renseigne donc pas sur ce que pense le dirigeant ce jour-là.',
      ]],
      ['Et un achat ?', [
        'Un achat payé avec son propre argent est plus rare. Des travaux universitaires sur la Bourse américaine entre 1975 et 1995 ont trouvé que l’information venait surtout des achats, et surtout dans les petites entreprises. C’est un résultat historique, pas une promesse pour la prochaine opération.',
        'Vérifiez d’abord qu’il s’agit bien d’un achat. Une attribution gratuite, un exercice d’options ou un réinvestissement automatique augmentent aussi le nombre de titres détenus. Dans ces cas, le dirigeant n’a pas décidé d’acheter ce jour-là au prix du marché.',
      ]],
      ['La suite', [
        'La page suivante donne les quatre vérifications à faire sur n’importe quelle déclaration. Elles prennent quelques minutes et évitent la plupart des contresens.',
      ]],
    ],
    bouton: ['Voir les quatre vérifications', 'guide/lire-une-declaration/verifier/'],
  },
  {
    chemin: 'lire-une-declaration/verifier/', visuel: 'exemple', publicites: true,
    titre: 'Vérifier une déclaration en quatre étapes',
    sous: 'La méthode à appliquer avant de tirer une conclusion d’un achat ou d’une vente.',
    points: ['Ouvrir le document officiel, pas seulement le résumé', 'Comparer la date de l’opération et celle du dépôt', 'Regarder ce qu’il reste après la vente'],
    sections: [
      ['1. La nature de l’opération', [
        'Cherchez le mot exact. À la SEC, le code P désigne un achat et le code S une vente. Dans une déclaration AMF, lisez la ligne « nature de la transaction ». Si vous trouvez attribution, exercice ou remise, ce n’est ni un achat ni une vente ordinaire.',
      ]],
      ['2. Les deux dates', [
        'La date de l’opération et celle du dépôt diffèrent. Le délai est en principe de deux jours ouvrés aux États-Unis et de trois jours ouvrés en France. Un écart plus long mérite d’être noté, mais il peut venir d’une correction ou d’une erreur de saisie. Il ne prouve pas une faute.',
      ]],
      ['3. La taille réelle', [
        'Un million d’euros impressionne, mais tout dépend de ce que la personne possède. Le formulaire américain indique les titres détenus après l’opération. Vendre 2 % de sa position et en vendre 80 % ne racontent pas la même chose, même quand le montant est identique.',
      ]],
      ['4. Les autres dirigeants', [
        'Regardez si l’opération est isolée. Plusieurs personnes qui agissent à quelques jours d’écart forment un fait plus intéressant qu’une seule. Cela ne prouve pas qu’elles se sont concertées : une fenêtre d’autorisation qui s’ouvre après des résultats peut suffire à l’expliquer.',
      ]],
      ['Un conseil', [
        'Notez ce que vous ne savez pas. Le motif, la situation personnelle et les opérations non déclarées resteront inconnus. Une déclaration est une pièce du dossier, à côté des comptes et de l’activité de la société. Elle ne remplace pas une analyse, ni un conseil adapté à votre situation.',
      ]],
      ['Entraînez-vous sur des cas réels', [
        'La dernière lettre du matin réunit les opérations les plus récentes, avec le document officiel à chaque ligne. Prenez-en une et appliquez les quatre étapes.',
      ]],
    ],
    bouton: ['Ouvrir la dernière lettre', 'lettre/'],
  },
  {
    chemin: 'intelligence-pro/', visuel: 'ventes', publicites: false,
    titre: 'Intelligence Pro : voir la vente d’un client avant de l’appeler',
    sous: 'Pour les banques privées, les conseillers en gestion de patrimoine et les family offices.',
    points: ['Les cessions déclarées à Paris et à Wall Street, reliées au document officiel', 'Un classement par montant et par société', 'Une démonstration sur vos propres sociétés'],
    sections: [
      ['Pourquoi ces déclarations vous concernent', [
        'Quand un dirigeant cède une ligne importante, il se retrouve souvent avec des liquidités à placer, un impôt à préparer ou une transmission à organiser. Ce moment compte pour son conseiller. L’information est publique, mais elle se perd parmi des dizaines de dépôts quotidiens que personne n’a le temps de lire.',
        'Nous lisons ces dépôts et nous les classons. Chaque ligne garde son lien vers l’AMF ou la SEC, pour que vous puissiez vérifier avant de décrocher votre téléphone. Les opérations qui ne sont pas de vraies ventes sont signalées, afin de ne pas appeler pour rien.',
      ]],
      ['Où en est l’offre', [
        'Soyons précis. La lecture des déclarations, les pages par société et la lettre du matin fonctionnent aujourd’hui et restent gratuites. Les alertes sur vos listes, l’export et l’historique complet sont en préparation. L’offre Pro n’est pas encore vendue et aucune alerte n’est envoyée pour le moment.',
        'Le tarif annoncé est de 149 € hors taxes par mois. Les données des élus américains n’en feront pas partie, car la loi américaine les réserve à l’information du public. Et aucune coordonnée personnelle n’est fournie : seules la fonction et les opérations déclarées apparaissent.',
      ]],
      ['Et maintenant ?', [
        'Le plus simple est de regarder ce que l’outil aurait montré sur des sociétés que vous connaissez. La page suivante explique comment se passe la démonstration.',
      ]],
    ],
    bouton: ['Voir comment se passe la démonstration', 'guide/intelligence-pro/demander/'],
  },
  {
    chemin: 'intelligence-pro/demander/', visuel: 'ventes', publicites: false,
    titre: 'Demander une démonstration sur vos sociétés',
    sous: 'Vous donnez quelques noms, nous vous montrons ce que les déclarations disent d’eux.',
    points: ['Sans engagement et sans paiement', 'Sur des sociétés que vous choisissez', 'Avec les limites dites clairement'],
    sections: [
      ['Qui peut la demander', [
        'Les professionnels qui conseillent des dirigeants, des fondateurs ou des familles : banque privée, gestion de patrimoine, family office, étude notariale, cabinet d’avocats. Si vous suivez des actions pour vous-même, la lettre du matin gratuite répond déjà à votre besoin.',
      ]],
      ['Ce qu’il faut préparer', [
        'Trois à dix noms de sociétés cotées à Paris ou à Wall Street. Les sociétés non cotées ne font pas de déclaration de ce type, il est donc inutile de les ajouter. Précisez aussi votre métier et ce qui déclenche chez vous un appel : un montant, une fonction, une sortie complète.',
        'N’envoyez pas de noms de clients ni d’informations confidentielles. Des noms de sociétés cotées suffisent pour la démonstration, et vous gardez pour vous le lien avec vos dossiers.',
      ]],
      ['Ce que vous verrez', [
        'Les opérations déclarées sur ces sociétés, leur montant, leur date et le document officiel. Vous verrez aussi ce qui manque : l’historique AMF lu par notre collecte ne commence qu’en décembre 2026, et la couverture américaine peut être incomplète sur les périodes anciennes.',
      ]],
      ['Un conseil', [
        'Choisissez au moins une société dont vous connaissez déjà une cession récente. Vous pourrez comparer ce que nous affichons avec ce que vous savez, et juger si l’outil vous aurait fait gagner du temps.',
      ]],
      ['Faire la demande', [
        'Le formulaire demande votre nom, votre adresse professionnelle et un court message. Ces informations servent uniquement à traiter votre demande.',
      ]],
    ],
    bouton: ['Demander une démonstration', 'contact/?objet=pro'],
  },
];

// Une offre est toujours marquée « Publicité ». Éteinte ou incomplète : rien n'est écrit dans la page.
export function publiciteHtml(offre) {
  if (offre?.active !== true || !offre.annonceur || !offre.texte || !/^https:\/\/[^\s"<>]+$/.test(offre.url || '')) return '';
  return `<aside class="publicite" aria-label="Publicité"><p class="small muted">Publicité · ${esc(offre.annonceur)}</p><p>${esc(offre.texte)} <a href="${esc(offre.url)}" rel="sponsored nofollow noopener">Voir l’offre de ${esc(offre.annonceur)}</a></p></aside>`;
}

// Extrait réel de la dernière lettre arrêtée, le même sur les deux pages d'un sujet. Sans lettre : pas d'extrait.
export function visuelHtml(genre, lettre, dir) {
  if (!lettre) return '';
  const nom = g => dir?.companies.get(dir.keyOf(g))?.name || g.issuer?.name || 'Émetteur inconnu';
  const montant = g => money(g.value, currencyOf(g), g.currency);
  const ventes = [...lettre.france.cessions.slice(0, 2), ...lettre.etatsUnis.ventes.slice(0, 2)];
  const tete = `<p class="small muted">Lettre du ${esc(fmtDate(lettre.date))}</p>`;
  if (genre === 'lettre') {
    const v = lettre.france.cessionsTotal + lettre.etatsUnis.ventesTotal;
    const a = lettre.france.achatsTotal + lettre.etatsUnis.achatsTotal;
    return `<div class="guide-visuel">${tete}<p class="grand">${v} vente${v > 1 ? 's' : ''} et ${a} achat${a > 1 ? 's' : ''} déclarés</p><p>${lettre.france.declarations} déclaration${lettre.france.declarations > 1 ? 's' : ''} AMF et ${lettre.etatsUnis.documents} formulaire${lettre.etatsUnis.documents > 1 ? 's' : ''} SEC lus</p></div>`;
  }
  const lignes = genre === 'exemple' ? ventes.slice(0, 1) : ventes;
  if (!lignes.length) return '';
  return `<div class="guide-visuel">${tete}${lignes.map(g => {
    const url = officialURL(g.url);
    const src = g.source === 'amf' ? 'AMF' : 'SEC';
    return `<p class="grand">${esc(nom(g))} · ${esc(montant(g))}</p><p>Vente déclarée, opération du ${esc(fmtDate(g.date))} · ${url ? `<a href="${esc(url)}" rel="nofollow noopener">Document ${src}</a>` : src}</p>`;
  }).join('')}</div>`;
}

export function guidePage(g, { lettre = null, dir = null, publicites = {} } = {}) {
  const chemin = 'guide/' + g.chemin;
  const root = '../'.repeat(chemin.split('/').length - 1);
  const pub = place => (g.publicites ? publiciteHtml(publicites?.[place]) : '');
  const [premiere, ...reste] = g.sections.map(([h, ps]) => `<h2>${texte(h)}</h2>\n${ps.map(p => `<p>${texte(p)}</p>`).join('\n')}`);
  const cible = g.bouton[1].startsWith('#') ? '/' + g.bouton[1] : root + g.bouton[1];
  const body = `<article class="entonnoir guide">
<h1>${texte(g.titre)}</h1>
<p class="lead">${esc(g.sous)}</p>
${pub('haut')}
<p class="guide-date">Rédigé le <time datetime="${REDIGE}">${esc(fmtDate(REDIGE))}</time></p>
${visuelHtml(g.visuel, lettre, dir)}
<ul class="guide-points">${g.points.map(p => `<li>${texte(p)}</li>`).join('')}</ul>
${premiere}
${pub('milieu')}
${reste.join('\n')}
<a class="guide-action" href="${esc(cible)}">${esc(g.bouton[0])}</a>
<div class="guide-auteur"><p class="small"><b>Rédaction d’Actualites.fr.</b> Textes établis à partir des règles et des documents publiés par l’AMF et la SEC. Information générale, ni conseil en investissement ni recommandation.</p></div>
</article>`;
  return layout({ root, title: `${g.titre} · Actualites.fr`, description: g.sous, canonicalPath: chemin, body, simple: true });
}

export function guidesPages({ letters = [], dir = null, publicites = {} } = {}) {
  const lettre = [...letters].sort((a, b) => b.date.localeCompare(a.date))[0] || null;
  return Object.fromEntries(GUIDES.map(g => [`guide/${g.chemin}index.html`, guidePage(g, { lettre, dir, publicites })]));
}
