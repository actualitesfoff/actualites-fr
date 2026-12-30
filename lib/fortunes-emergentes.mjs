import { layout } from './gabarit.mjs';

const PATH = 'fortunes-emergentes/gurhan-kiziloz/';
const INDEX = 'fortunes-emergentes/';
const CHECKED = '30 décembre 2026';
const sources = {
  registre: ['Companies House, registre des bénéficiaires de Lanistar Limited', 'https://find-and-update.company-information.service.gov.uk/company/12091938/persons-with-significant-control'],
  mandat: ['Companies House, administrateurs de Lanistar Limited', 'https://find-and-update.company-information.service.gov.uk/company/12091938/officers'],
  liquidation: ['Companies House, procédure de liquidation de Lanistar Limited', 'https://find-and-update.company-information.service.gov.uk/company/12091938/insolvency'],
  fca: ['FCA, communiqué du 20 novembre 2020', 'https://www.fca.org.uk/news/statements/fca-statement-lanistar-consumer-warning'],
  fcareg: ['FCA, fiche 902996 de Lanistar Limited', 'https://register.fca.org.uk/s/firm?id=0014G00002foh9aQAA'],
  bresil: ['Ministério da Fazenda, registre des autorisations de paris à cote fixe', 'https://www.gov.br/fazenda/pt-br/composicao/orgaos/secretaria-de-premios-e-apostas/transparencia-ativa-processos-de-autorizacao-de-apostas-de-quota-fixa/empresas-autorizadas'],
  mesure: ['Ministério da Fazenda, mesures conservatoires et rectificatif du 14 août 2026', 'https://www.gov.br/fazenda/pt-br/composicao/orgaos/secretaria-de-premios-e-apostas/apostas-de-quota-fixa/medidas-cautelares/medidas-cautelares-spa'],
  groupe: ['Nexus International, présentation du fondateur (source de l’entreprise)', 'https://groupnx.com/en/founder'],
  gulf: ['Gulf News, entretien du 30 janvier 2026', 'https://gulfnews.com/gn-focus/gurhan-kiziloz-and-the-power-of-total-ownership-1.500426156'],
  tech: ['TechRound, article du 14 mai 2026', 'https://techround.co.uk/news/gurhan-kiziloz-1-7-billion-net-worth-record-year-nexus-international/'],
  daily: ['DailyCoin, communiqué de presse du 15 mai 2026, modifié le 18 mai', 'https://dailycoin.com/gurhan-kizilozs-nexus-international-hits-1-2bn-in-platform-inflows-numbers-vcs-dream-about/'],
};
const cite = (key, label = sources[key][0]) => `<a href="${sources[key][1]}" rel="noopener noreferrer">${label}</a>`;
const row = (label, amount, meaning, key) => `<tr><td data-l="Indicateur">${label}</td><td class="num" data-l="Montant"><strong>${amount}</strong></td><td data-l="Lecture">${meaning}</td><td data-l="Source">${cite(key)}</td></tr>`;
const link = `<p><a href="/${INDEX}">Fortunes émergentes : dossiers hors classement Forbes</a></p>`;

export function addEmergingFortunes(files) {
  files[INDEX + 'index.html'] = layout({root:'../',canonicalPath:'/'+INDEX,title:'Fortunes émergentes : patrimoines à documenter · Actualites.fr',description:'Dossiers sur les entrepreneurs dont la fortune annoncée reste à documenter, à partir de registres officiels et de sources datées.',body:`
<h1>Fortunes émergentes</h1><p class="lead">Des entrepreneurs dont le patrimoine fait l’objet d’estimations publiques, examinées au regard des documents disponibles.</p>
<p>Les dossiers ne constituent pas un classement des milliardaires. Ils séparent les faits réglementaires, les déclarations des entreprises et les estimations de patrimoine non vérifiées.</p>
<section><h2>Entrepreneurs suivis</h2><p><a href="/${PATH}"><strong>Gurhan Kiziloz (Gürhan Kızıloz)</strong></a> · Nexus International, jeux en ligne. Fortune annoncée de 1,7 milliard de dollars, non vérifiée indépendamment.</p></section>
<p><a href="/milliardaires/">Classement Forbes et déclarations des grandes fortunes</a></p>`});
  files[PATH + 'index.html'] = layout({root:'../../',canonicalPath:'/'+PATH,title:'Gurhan Kiziloz : fortune, Nexus International et Lanistar · Actualites.fr',description:'Gurhan Kiziloz : examen de la fortune annoncée de 1,7 milliard de dollars, des chiffres de Nexus International et des documents réglementaires sur Lanistar et Megaposta.',body:`
<p class="muted small"><a href="/${INDEX}">Fortunes émergentes</a> / Gurhan Kiziloz</p>
<h1>Gurhan Kiziloz (Gürhan Kızıloz)</h1>
<p class="lead">Fondateur et président de Nexus International selon le groupe, ancien entrepreneur de la fintech Lanistar. Son patrimoine annoncé de 1,7 milliard de dollars reste à vérifier.</p>
<p class="muted small">Dossier documentaire · Sources consultées le ${CHECKED} · Hors classement Forbes</p>
<div class="tbl"><table><thead><tr><th>Repère</th><th>État des preuves</th></tr></thead><tbody>
<tr><td data-l="Repère">Fortune personnelle annoncée</td><td data-l="État des preuves"><strong>1,7 Md$</strong> · estimation non vérifiée indépendamment, évoquée en janvier 2026</td></tr>
<tr><td data-l="Repère">Activité principale revendiquée</td><td data-l="État des preuves">Nexus International, jeux et paris en ligne</td></tr>
<tr><td data-l="Repère">Participation personnelle dans Nexus</td><td data-l="État des preuves">Contrôle intégral revendiqué, chaîne juridique non reconstituée</td></tr>
<tr><td data-l="Repère">Antécédent documenté</td><td data-l="État des preuves">Lanistar Limited, société britannique en liquidation judiciaire depuis le 2 avril 2025</td></tr>
</tbody></table></div>
<section><h2>Quelle est la fortune de Gurhan Kiziloz ?</h2>
<p>Dans un entretien publié par ${cite('gulf','Gulf News le 30 janvier 2026')}, Kiziloz présente 1,7 milliard de dollars comme son patrimoine net et précise que la majeure partie n’est pas liquide. Nexus International affirme qu’il en conserve la propriété intégrale. Ces affirmations n’établissent ni la valeur de marché des actions, ni la dette personnelle, ni la composition de ses actifs.</p>
<p>Actualites.fr n’a pas identifié de valorisation indépendante, de transaction sur le capital ou de comptes consolidés audités permettant de confirmer ce chiffre dans les sources consultées. Nous ne retenons donc ni montant de fortune vérifié ni rang mondial. La fiche est séparée du classement Forbes.</p></section>
<section><h2>Nexus International : distinguer dépôts, mises et revenus</h2>
<p>La ${cite('groupe','présentation du groupe')} indique 400 M$ en 2024 et 1,2 Md$ en 2025 au titre des revenus. Un communiqué publié en mai 2026 par DailyCoin décrit le second montant comme des flux entrants sur les plateformes, et rapporte des indicateurs de jeu et de résultat distincts. TechRound rapporte également les mises, le produit brut des jeux et le bénéfice net. Ces publications ne fournissent pas, dans les pages consultées, des comptes audités permettant de réconcilier la terminologie.</p>
<div class="tbl"><table><thead><tr><th>Indicateur 2025 annoncé</th><th class="num">Montant USD</th><th>Lecture</th><th>Source</th></tr></thead><tbody>
${row('Flux entrants','1,2 Md$','Montants entrants sur les plateformes, pas un chiffre d’affaires comptable confirmé.','daily')}
${row('Volume de mises','1,44 Md$','Somme des paris, susceptible d’inclure des sommes rejouées.','tech')}
${row('Produit brut des jeux (GGR)','264 M$','Mises diminuées des gains reversés, avant autres charges.','tech')}
${row('EBITDA','124 M$','Indicateur de résultat annoncé avant intérêts, impôts et amortissements.','daily')}
${row('Bénéfice net','87 M$','Résultat annoncé, non audité dans les sources consultées.','tech')}
${row('Réserves de trésorerie','485 M$','Montant revendiqué, disponibilité et périmètre non confirmés.','daily')}
</tbody></table></div>
<p>Sur ces chiffres déclarés, le produit brut des jeux représente environ 18,3 % du volume de mises (264 / 1 440). Ce ratio ne prouve ni la rentabilité future ni la fortune du fondateur. La comparabilité des montants de 2024 et 2025 reste à établir ; aucun taux de croissance comptable n’est calculé.</p></section>
<section><h2>Entreprises et participations</h2>
<div class="tbl"><table><thead><tr><th>Entité</th><th>Lien documenté</th><th>Limite</th></tr></thead><tbody>
<tr><td data-l="Entité">Nexus International</td><td data-l="Lien documenté">Fondateur et président selon ${cite('groupe','le groupe')}, qui revendique une détention intégrale.</td><td data-l="Limite">Valeur et détention indirecte non vérifiées sur registre consolidé.</td></tr>
<tr><td data-l="Entité">Nexus International Ltda (Brésil)</td><td data-l="Lien documenté">CNPJ 55.078.134/0001-17, marque Megaposta, autorisation SPA/MF n° 265 du 7 février 2025 selon ${cite('bresil','le ministère des Finances brésilien')}.</td><td data-l="Limite">La liste citée établit l’autorisation initiale, pas sa validité actuelle ni la détention personnelle.</td></tr>
<tr><td data-l="Entité">Spartans</td><td data-l="Lien documenté">Marque de jeux en ligne présentée par ${cite('groupe','Nexus International')}.</td><td data-l="Limite">Structure de détention, licence par territoire, comptes propres non établis dans ce dossier.</td></tr>
<tr><td data-l="Entité">Lanistar Limited (Royaume-Uni, n° 12091938)</td><td data-l="Lien documenté">Administrateur depuis le 12 octobre 2020 (${cite('mandat','registre')}) ; contrôle déclaré d’au moins 75 % du capital et des droits de vote depuis le 18 novembre 2021 (${cite('registre','registre PSC')}).</td><td data-l="Limite">Société distincte en liquidation ; aucune valeur patrimoniale attribuée.</td></tr>
</tbody></table></div></section>
<section><h2>Chronologie réglementaire</h2><ul>
<li><strong>12 octobre 2020 :</strong> nomination comme administrateur de Lanistar Limited, selon ${cite('mandat','Companies House')}.</li>
<li><strong>20 novembre 2020 :</strong> la ${cite('fca','FCA')} indique avoir retiré son avertissement du 18 novembre après l’engagement de Lanistar de clarifier son statut dans ses communications et de modifier son site.</li>
<li><strong>18 novembre 2021 :</strong> ${cite('registre','déclaration de contrôle significatif')} dans Lanistar Limited.</li>
<li><strong>18 août 2023 :</strong> fin du statut d’agent de monnaie électronique de Lanistar, selon ${cite('fcareg','le registre FCA')}.</li>
<li><strong>7 février 2025 :</strong> autorisation initiale de Nexus International Ltda pour Megaposta au Brésil, selon ${cite('bresil','le registre ministériel')}.</li>
<li><strong>2 avril 2025 :</strong> ouverture de la liquidation judiciaire de Lanistar Limited, selon ${cite('liquidation','Companies House')}.</li>
<li><strong>30 janvier 2026 :</strong> entretien présentant la fortune annoncée de 1,7 Md$ (${cite('gulf','Gulf News')}).</li>
<li><strong>14 août 2026 :</strong> ${cite('mesure','le ministère brésilien')} publie une décision de mesure conservatoire envers Nexus International Ltda dans le cadre d’une procédure administrative, liée à la transmission des données réglementaires. Le rectificatif confirme l’année 2026. L’issue de la procédure et le statut actuel de la mesure n’ont pas été établis.</li>
</ul><p>Les procédures concernant les sociétés ne démontrent pas une faute personnelle de leur dirigeant. La mesure administrative brésilienne n’est pas assimilée à une sanction définitive.</p></section>
<section><h2>Ce qu’il reste à vérifier</h2><ul><li>Les sociétés mères et leur actionnariat effectif, ainsi que les liens capitalistiques entre filiales.</li><li>Les comptes consolidés, la définition exacte des flux, les dettes et les liquidités réellement disponibles.</li><li>Les décisions réglementaires postérieures aux pièces citées et les statuts de licence par territoire.</li><li>Les opérations réelles sur le capital et les éléments indépendants permettant d’estimer une fortune nette.</li></ul></section>
<section><h2>Sources et méthode</h2><p>Les registres publics établissent les actes et statuts qu’ils décrivent. Les communications d’entreprise et articles qui en reprennent les chiffres ne constituent pas des confirmations indépendantes. Les montants ne sont ni additionnés ni extrapolés à une fortune actuelle.</p><ol>${Object.keys(sources).map(key=>`<li>${cite(key)}</li>`).join('')}</ol><p>Dernière consultation : ${CHECKED}. <a href="/corrections/">Signaler une erreur ou transmettre une pièce.</a></p></section>`});
  files['milliardaires/index.html'] = files['milliardaires/index.html'].replace('</main>', link + '</main>');
  files['analyses/index.html'] = files['analyses/index.html'].replace('</main>', link + '</main>');
}
