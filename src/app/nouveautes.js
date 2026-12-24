/* « Ce qui a changé » : les règles nouvelles, de la plus récente à la plus ancienne, avec leur date et le texte officiel.
   Pensée pour qui a le permis depuis longtemps (il choisit l'année du sien et ne voit que ce qui a changé depuis) et pour qui
   veut vérifier qu'il révise la bonne règle. Vérifiées en décembre 2026 : gen/retours-testeurs/regles-verifiees.md. */
import { $, $$, esc, fr, haptic, store, but } from './util.js';
import { course,  } from './content.js';
import { Sound } from './sound.js';

/* [année, date, titre, ce qui change, source, cours] */
export const CHANGEMENTS = [
  [2026, '31 décembre 2026', 'Fini les places de parking juste avant un passage piéton', 'Celles des 5 mètres avant le passage doivent toutes avoir disparu à cette date : on y voit mieux les piétons.', 'Code de la voirie routière, art. L118-5-1', 'arret-stationnement'],
  [2026, '25 novembre 2026', 'Un losange blanc pour les voies réservées', 'Sur un carré bleu, ou peint au sol : une voie réservée, souvent au covoiturage. Seul à bord, tu n’y vas pas, sauf si le panneau t’y autorise.', 'Arrêté du 6 novembre 2026', 'placement-chaussee'],
  [2026, '20 août 2026', 'Refuser un dépistage coûte plus cher', 'Alcool ou stupéfiants : refuser le test, c’est jusqu’à 3 ans de prison et 9 000 €.', 'Loi n° 2026-798 du 18 août 2026', 'alcool'],
  [2026, '7 août 2026', 'Casque à trottinette, à Paris et en petite couronne', 'Le casque y est obligatoire, avec un gilet ou un équipement réfléchissant. Dans d’autres départements aussi, sur décision du préfet.', 'Service Public, arrêtés préfectoraux', 'cyclistes-edpm'],
  [2026, '1er juillet 2026', 'Examen du code : inscription la veille au plus tard', 'On ne s’inscrit plus le jour même.', 'Service Public', null],
  [2025, '29 décembre 2025', '50 km/h de trop : c’est un délit', 'Dès la première fois : jusqu’à 3 mois de prison et 3 750 €, et 6 points en moins.', 'Loi n° 2025-622 du 9 juillet 2025, appliquée par le décret n° 2025-1269 · Code de la route, art. L413-1', 'infractions'],
  [2025, '11 juillet 2025', 'Alcool et stupéfiants : peines alourdies', 'Drogue, ou alcool à partir de 0,8 g/L : jusqu’à 3 ans de prison et 9 000 €. Les deux ensemble : 5 ans, 15 000 € et 9 points. D’habitude, on perd 8 points au plus.', 'Loi n° 2025-622 du 9 juillet 2025 · Code de la route, art. L234-1 et L235-1', 'drogues-medicaments'],
  [2025, '30 juin 2025', 'La carte grise dans le téléphone', 'L’application France Identité la montre, comme le permis depuis février 2024. Elle est valable en France, lors d’un contrôle.', 'Service Public', 'papiers-assurance'],
  [2025, '11 janvier 2025', 'Les motos peuvent remonter entre les files', 'Quand la circulation est dense, sur autoroute et route à chaussées séparées : entre les deux files de gauche, à 50 km/h au plus.', 'Décret n° 2025-33', 'poids-lourds-2rm'],
  [2024, '15 avril 2024', 'Contrôle technique pour les motos et les scooters', 'Comme pour les voitures, avec un premier contrôle avant les 5 ans.', 'Décret n° 2023-974 du 23 octobre 2023', 'entretien'],
  [2024, '1er avril 2024', 'Carte verte et vignette d’assurance supprimées', 'Les forces de l’ordre vérifient l’assurance dans un fichier. L’assurance, elle, reste obligatoire.', 'Décret n° 2023-1152 du 8 décembre 2023', 'papiers-assurance'],
  [2024, '1er janvier 2024', 'Moins de 5 km/h de trop : l’amende, sans point perdu', 'L’amende reste due.', 'Décret n° 2023-1150 du 6 décembre 2023', 'infractions'],
  [2024, '1er janvier 2024', 'Le permis dès 17 ans', 'On peut conduire seul à partir de 17 ans.', 'Décret n° 2023-1214 du 20 décembre 2023', null],
  [2023, '1er septembre 2023', 'Trottinette : pas avant 14 ans', 'Une seule personne à bord, 25 km/h au plus, jamais sur le trottoir sauf si le maire l’autorise.', 'Décret n° 2023-848 du 31 août 2023', 'cyclistes-edpm'],
  [2021, '1er novembre 2021', 'Pneus hiver ou chaînes en montagne', 'Du 1er novembre au 31 mars, dans les communes indiquées par un panneau.', 'Décret n° 2020-1264 du 16 octobre 2020', 'intemperies'],
  [2021, '1er janvier 2021', 'Des autocollants « angles morts » sur les camions et les bus', 'Ils rappellent où le conducteur ne te voit pas.', 'Décret n° 2020-1396 du 17 novembre 2020', 'poids-lourds-2rm'],
  [2018, '18 septembre 2018', 'Ne pas laisser passer un piéton : 6 points', 'Dès qu’il montre qu’il veut traverser. C’était 4 points avant.', 'Décret n° 2018-795', 'usagers-vulnerables'],
  [2018, '18 septembre 2018', 'S’écarter quand on passe près d’un véhicule arrêté', 'Un véhicule en panne ou des secours sur le bord : ralentis et change de voie si tu peux.', 'Décret n° 2018-795', 'autoroute'],
  [2018, '1er juillet 2018', '80 km/h hors agglomération', 'Sur les routes à double sens sans séparateur. Certains départements sont revenus à 90 : suis les panneaux.', 'Décret n° 2018-487 du 15 juin 2018', 'vitesses'],
  [2017, '22 mars 2017', 'Casque à vélo pour les moins de 12 ans', 'Au guidon comme passager.', 'Décret n° 2016-1800 du 21 décembre 2016', 'cyclistes-edpm'],
  [2015, '1er juillet 2015', 'Permis probatoire : 0,2 g/L d’alcool', 'Autant dire zéro verre. Pour les autres, la limite reste à 0,5.', 'Décret n° 2015-743 du 24 juin 2015', 'alcool'],
  [2015, '1er juillet 2015', 'Oreillette et casque audio interdits au volant', 'Aucun appareil dans ou sur l’oreille, même pour téléphoner.', 'Décret n° 2015-743 du 24 juin 2015', 'fatigue-distractions'],
  [2008, '1er octobre 2008', 'Un gilet et un triangle dans la voiture', 'Le gilet se garde à portée de main, pas dans le coffre.', 'Décret n° 2008-754 du 30 juillet 2008', 'premiers-secours'],
  [2008, '2008', 'La zone de rencontre', 'Les piétons marchent sur la chaussée et passent en premier. Vitesse : 20 km/h.', 'Décret n° 2008-754 du 30 juillet 2008', 'usagers-vulnerables'],
  [2003, '2003', 'Téléphone tenu en main interdit', 'Même à l’arrêt au feu rouge.', 'Décret n° 2003-293 du 31 mars 2003', 'fatigue-distractions'],
  [1995, '1995', 'Alcool : 0,5 g/L au lieu de 0,7', 'À partir de 0,8 g/L, c’est un délit.', 'Décret n° 95-962 du 29 août 1995', 'alcool'],
  [1992, '1er juillet 1992', 'Le permis à points', 'Aujourd’hui, 12 points au plus, et 6 au début du permis probatoire.', 'Loi n° 89-469 du 10 juillet 1989', 'permis-points']
].map(([an, date, titre, texte, source, cours]) => ({ an, date, titre, texte, source, cours }));

/* les tranches : « j'ai le permis depuis… » → l'année à partir de laquelle tout est nouveau */
export const TRANCHES = [['Avant 2000', 0], ['2000 à 2009', 2003], ['2010 à 2019', 2015], ['2020 ou après', 2020]];
export const depuis = an => CHANGEMENTS.filter(c => c.an >= an);

export function renderNouveautes() {
  const host = $('#nvListe'); if (!host) return;
  const permis = ['niveau', 'annule'].includes(but()), an = permis ? store.get('permisAn', 0) : 0, l = depuis(an);   // sans permis, on voit tout
  $('#nvChips').hidden = !permis;
  $('#nvChips').innerHTML = TRANCHES.map(([t, a]) => `<button type="button" class="chipb sm" data-an="${a}" aria-pressed="${a === an}">${esc(t)}</button>`).join('');
  $$('#nvChips [data-an]').forEach(b => b.addEventListener('click', () => { haptic(); Sound.ui('tick'); store.set('permisAn', +b.dataset.an); renderNouveautes(); }));
  const ans = [...new Set(l.map(c => c.an))], auj = new Date(), aVenir = c => { const [jr, m, a] = [parseInt(c.date, 10) || 1, ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'].findIndex(x => c.date.includes(x)), c.an]; return new Date(a, Math.max(0, m), jr) > auj; };
  host.innerHTML = ans.map(a => `<h3 class="an num">${a}</h3><div class="rangs">${l.filter(c => c.an === a).map(c => { const k = c.cours && course(c.cours);
    return `<details class="pli"><summary class="rang"><b>${esc(c.titre)}</b>${aVenir(c) ? '<span>Bientôt</span>' : ''}<svg class="rg-c" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 6 6 6-6 6"/></svg></summary><div class="pli-c"><p>${fr(c.texte)}</p><p class="note">${esc(c.date)} · ${esc(c.source)}</p>${k ? `<button class="lien" data-go="fiche" data-arg="${esc(k.id)}">Voir le cours</button>` : ''}</div></details>`; }).join('')}</div>`).join('');
}
