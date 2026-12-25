/* Pare-Brise — apprendre à conduire : les leçons de la piste. Boîte auto ou manuelle : mêmes manœuvres, pas les mêmes pieds.
   Chaque manœuvre est une suite de gestes (un volant tenu, des mètres parcourus) calculée sur la vraie géométrie de la voiture : les
   repères dits à l'élève (« ton épaule au milieu de la 2e place ») tombent juste, et tests/piste.test.mjs vérifie qu'on ne touche rien.
   Module pur : ni image, ni page. Les distances sont en mètres ; x vers la droite, y vers l'avant (voir conduite-core.js). */
import { AUTO, RAYON, BRAQUE, rad, deg, garee, metres, coins, deroule, milieu, norme, surTrottoir } from '../engine/conduite-core.js';

/* ---------- les gestes ---------- */
const rap = (r, dit) => ({ k: 'rap', r, dit, vise: 'lev' });
const oeil = (dit = 'Regarde tout autour de toi.') => ({ k: 'oeil', dit, vise: 'oeil' });
const vol = (v, dit, aide) => ({ k: 'vol', v, dit, aide, vise: 'vol' });
const va = (m, dit, o = {}) => ({ k: 'va', m, dit, vise: 'ped', ...o });
const ped = (vise, dit, attend, demo, o = {}) => ({ k: 'ped', vise, dit, attend, demo, ...o });
/* la voiture roule toute seule : on regarde, on attend, le temps coule */
const laisse = (jusqua, dit) => ({ k: 'laisse', dit, jusqua, coule: true, vise: null });
const fin = mot => ({ k: 'rap', r: 'P', dit: { auto: `${mot} Passe sur P.`, manuelle: `${mot} Mets le point mort : N.` }, vise: 'lev', fin: true }), FIN = fin('C’est garé !');
const ARRIERE = () => [rap('R', { auto: 'Passe sur R, la marche arrière.', manuelle: 'Passe la marche arrière.' }), oeil('Avant de reculer, regarde partout : rétros et derrière toi.')];
const volantPour = r => Math.atan(AUTO.emp / r) / BRAQUE;   // le volant qui fait tourner sur ce rayon

/* ---------- les voitures garées, les lignes ---------- */
const TEINTES = [0xE84A4A, 0x9AA3AF, 0x2FA37A, 0x2E3440, 0xF2F4F7, 0x3A6DF0, 0xF0B53A, 0x7A5AF0], TYPES = ['berline', 'suv', 'citadine'];
const auto = (x, y, a, i) => ({ x, y, a, couleur: TEINTES[((i * 5) % 8 + 8) % 8], type: TYPES[((i * 2) % 3 + 3) % 3] });
const rect = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
/* une rangée de places à droite (s = 1) ou à gauche (s = -1), perpendiculaires à l'allée */
const rangee = (bord, s, de, a, pas = 2.5, prof = 5) => { const L = []; for (let i = de; i <= a + 1; i++) L.push([s * bord, (i - 0.5) * pas, s * (bord + prof), (i - 0.5) * pas]); return L; };

/* ============================================================ les manœuvres ============================================================ */
const BORD = 3;
function bataille() {
  const lat = 1.5, x = BORD - AUTO.dl - lat, fond = BORD + 5 - 0.45, y = 2 * 2.5 - AUTO.epaule;                  // l'épaule au milieu de la 2e place : 2 × 2,50 m
  const autos = []; for (let i = -3; i <= 5; i++) { if (i && i !== 4) autos.push(auto(BORD + 2.5, i * 2.5, rad(i % 2 ? 90 : -90), i + 3)); if (i !== 2) autos.push(auto(-BORD - 2.5, i * 2.5, rad(i % 3 ? -90 : 90), i + 9)); }
  return {
    decor: { genre: 'parking', autos, lignes: [...rangee(BORD, 1, -3, 5), ...rangee(BORD, -1, -3, 5)], place: { poly: rect(BORD, -1.25, BORD + 5, 1.25), a: rad(90) }, vue: [-4.6, -3.4, 8.6, 9.6] },
    aires: [[-8.4, -14, 8.5, 19]], depart: { x, y: y - 7.5, a: 0 }, sens: 'R', retro: 'd',
    gestes: [va(7.5, 'Dépasse ta place. Stop à la ligne orange.', { aide: 'Retiens : tu es en face du milieu de la 2e place après la tienne.', ici: 'C’est ici : tu es en face du milieu de la 2e place.', repere: { d: AUTO.epaule, sol: [BORD - 0.9, 5, BORD + 2, 5] } }), ...ARRIERE(),
      vol(1, 'Tourne le volant à fond à droite.'), va(metres(1, rad(90)), 'Recule au pas, jusqu’à être droit entre les lignes.'), vol(0, 'Remets le volant au milieu.'), va(-(fond - AUTO.ar - (x + RAYON)), 'Recule tout droit, jusqu’au fond.'), FIN]
  };
}
function creneau() {
  const L = 6.8, lat = 0.7, a = rad(34), x = -(2 * AUTO.dl + lat), y = L / 2 + AUTO.ar, s = (0.05 - x - 2 * RAYON * (1 - Math.cos(a))) / Math.sin(a), T = 1.2;   // T : le trottoir
  const autos = [auto(0, L / 2 + 2.1, 0, 1), auto(0, -L / 2 - 2.1, 0, 5), auto(0.04, L / 2 + 2.1 + 5.1, 0, 6), auto(-0.03, -L / 2 - 2.1 - 5.2, 0, 3)];
  const fin = deroule({ x, y, a: 0 }, [{ vol: 1, m: metres(1, a) }, { vol: 0, m: -s }, { vol: -1, m: metres(-1, -a) }]).pop();
  return {
    decor: { genre: 'rue', autos, trottoirs: [[[T, -30], [T, 40]]], axe: -5.4, place: { poly: rect(-1.05, -L / 2 + 0.1, T - 0.02, L / 2 - 0.1), a: 0 }, vue: [-5.2, -7.4, 2.6, 9.4] },
    aires: [[-12, -60, T, 90]], depart: { x, y: y - 8, a: 0 }, sens: 'R', retro: 'g', trottoir: T,
    gestes: [va(8, 'Avance à côté de la voiture de devant. Stop à la ligne orange.', { aide: 'Retiens : vos deux pare-chocs arrière sont alignés.', ici: 'C’est ici : vos deux pare-chocs arrière sont alignés.', repere: { d: -AUTO.ar, sol: [x + AUTO.dl + 0.12, L / 2, 0.8, L / 2] } }), ...ARRIERE(),
      vol(1, 'Tourne le volant à fond à droite.'), va(metres(1, a), 'Recule, jusqu’à voir toute la voiture de derrière dans ton rétro gauche.'), vol(0, 'Remets le volant au milieu.'), va(-s, 'Recule, jusqu’à ce que ton avant passe derrière l’autre voiture.', { retro: 'd' }),
      vol(-1, 'Tourne le volant à fond à gauche.'), va(metres(-1, -a), 'Recule, jusqu’à être bien droit le long du trottoir.', { retro: 'd' }), vol(0, 'Remets le volant au milieu.'), rap('D', { auto: 'Passe sur D, pour avancer.', manuelle: 'Passe la première.' }), va(-milieu(fin).y, 'Avance un peu, pour te mettre au milieu.', { retro: 'd' }), FIN]
  };
}
const BIAIS = 60, PAS_E = 2.5 / Math.sin(rad(BIAIS)), BORD_E = 2.75, LIGNE_E = i => (i + 0.5) * PAS_E + Math.cos(rad(BIAIS)) * 1.25 / Math.sin(rad(BIAIS)) * Math.cos(rad(BIAIS));
/* une rangée en biais : sg = 1, on y entre en reculant ; sg = -1, on y entre en avançant */
function biais(sg, de, a) {
  const S = Math.sin(rad(BIAIS)), C = Math.cos(rad(BIAIS)), c = i => ({ x: BORD_E + S * 2.5 + C * 1.25, y: i * PAS_E - sg * C * 2.5 }), L = [];
  for (let i = de; i <= a + 1; i++) { const m = c(i - 0.5); L.push([m.x - S * 2.5, m.y + sg * C * 2.5, m.x + S * 2.5, m.y - sg * C * 2.5]); }
  return { c, lignes: L, poly: (() => { const m = c(0), u = [C * 1.25, sg * S * 1.25], v = [-S * 2.5, sg * C * 2.5]; return [[m.x + u[0] + v[0], m.y + u[1] + v[1]], [m.x - u[0] + v[0], m.y - u[1] + v[1]], [m.x - u[0] - v[0], m.y - u[1] - v[1]], [m.x + u[0] - v[0], m.y + u[1] - v[1]]]; })() };
}
function epiArriere() {
  const B = biais(1, -3, 4), lat = 0.9, x = BORD_E - AUTO.dl - lat, y = LIGNE_E(1) - AUTO.epaule, a = rad(BIAIS), autos = []; for (let i = -3; i <= 4; i++) if (i && i !== 3) { const c = B.c(i); autos.push(auto(c.x, c.y, a, i + 4)); }
  return {
    decor: { genre: 'parking', autos, lignes: B.lignes, haie: -4.6, place: { poly: B.poly, a }, vue: [-4.4, -4.4, 8.4, 9] },
    aires: [[-5.1, -14, 8.6, 19]], depart: { x, y: y - 6.5, a: 0 }, sens: 'R', retro: 'd',
    gestes: [va(6.5, 'Dépasse ta place. Stop à la ligne orange.', { aide: 'Retiens : tu es en face de la 2e ligne après ta place.', ici: 'C’est ici : tu es en face de la 2e ligne.', repere: { d: AUTO.epaule, sol: [BORD_E - 0.7, LIGNE_E(1), BORD_E + 0.5, LIGNE_E(1)] } }), ...ARRIERE(),
      vol(1, 'Tourne le volant à fond à droite.'), va(metres(1, a), 'Recule au pas, jusqu’à être bien aligné avec ta place.'), vol(0, 'Remets le volant au milieu.'), va(-4.5, 'Recule tout droit, jusqu’au fond.'), FIN]
  };
}
function epiAvant() {
  const B = biais(-1, -3, 4), a = -rad(BIAIS), lat = 1.4, autos = []; for (let i = -3; i <= 4; i++) if (i && i !== -3) { const c = B.c(i); autos.push(auto(c.x, c.y, a, i + 5)); }
  const ligne = -(LIGNE_E(0)), x = BORD_E - AUTO.dl - lat, y = ligne - AUTO.retro, d = 2.35;
  return {
    decor: { genre: 'parking', autos, lignes: B.lignes, haie: -4.6, place: { poly: B.poly, a }, vue: [-4.4, -9, 8.4, 4.6] },
    aires: [[-5.1, -14, 8.6, 19]], depart: { x, y: y - 5, a: 0 }, sens: 'D', retro: 'd',
    gestes: [va(5, 'Avance. Stop à la ligne orange.', { aide: 'Retiens : ton rétro droit, à la première ligne de ta place.', ici: 'C’est ici : ton rétro droit est à la première ligne.', repere: { d: AUTO.retro, sol: [BORD_E - 1.1, ligne, BORD_E + 0.4, ligne] } }), oeil('Regarde à droite : un vélo peut passer.'),
      vol(1, 'Tourne le volant à fond à droite.'), va(metres(1, a), 'Avance au pas, jusqu’à être bien aligné avec ta place.'), vol(0, 'Remets le volant au milieu.'), va(d, 'Avance jusqu’au bout.'), FIN]
  };
}
function arriere() {
  const T = 3, loin = 0.9, but = 0.45, v = 0.3, R = AUTO.emp / Math.tan(v * BRAQUE), a = Math.acos(1 - (loin - but) / (2 * R)), m = metres(v, a);
  return {
    decor: { genre: 'rue', autos: [auto(T - 1, 12.2, 0, 2), auto(T - 1.02, 17.4, 0, 5)], trottoirs: [[[T, -40], [T, 40]]], axe: 0, plots: [[T - 0.45, -10.2]], vue: [-3, -11, 4.6, 8] },
    aires: [[-T, -60, T, 90]], depart: { x: T - AUTO.dl - loin, y: 3.2, a: 0 }, sens: 'R', retro: 'd', trottoir: T, arrivee: { x0: T - AUTO.dl - 0.85, x1: T - AUTO.dl - 0.12, y0: -9.7, y1: -7.1, a: 0 },
    gestes: [...ARRIERE(), va(-3.4, 'Recule au pas, tout droit. Regarde par la vitre arrière.'), vol(v, 'Rapproche-toi du trottoir : volant un peu à droite.', 'En marche arrière, l’arrière part du côté où tu tournes.'), va(m, 'Recule encore un peu.'), vol(-v, 'Volant un peu à gauche, pour te redresser.'), va(m, 'Recule, jusqu’à être bien droit le long du trottoir.'), vol(0, 'Remets le volant au milieu.'), va(-(3.2 - 3.4 + 8.4) - 2 * m * 0.997, 'Recule jusqu’au plot.'), FIN]
  };
}
function courbe() {
  const T = 3, r = 5, e = 0.6, R = r + e + AUTO.dl, v = volantPour(R), y1 = 2, arc = []; for (let i = 0; i <= 18; i++) { const t = Math.PI + Math.PI / 2 * i / 18; arc.push([T + r + r * Math.cos(t), y1 + r * Math.sin(t)]); }
  return {
    decor: { genre: 'carrefour', autos: [], trottoirs: [[[40, y1 - r], ...[...arc].reverse(), [T, 40]]], coin: { x: T, y: y1, r }, retroHaut: true, plots: [[13.2, y1 - r - 0.5]], vue: [-2.6, -6.2, 14.4, 9.8] },
    aires: [[T - 7, y1 - r - 7, T, 90], [T - 7, y1 - r - 7, 60, y1 - r], { x: T + r, y: y1, r, de: [T, y1 - r, T + r, y1] }], depart: { x: T - e - AUTO.dl, y: y1 + 3.4, a: 0 }, sens: 'R', retro: 'd', arrivee: { x0: 10.2, x1: 12.2, y0: y1 - r - 0.95 - AUTO.dl, y1: y1 - r - 0.12 - AUTO.dl, a: rad(90) },
    gestes: [...ARRIERE(), va(-3.4, 'Recule, jusqu’à ce que tes roues arrière arrivent au virage.'), vol(v, 'Tourne le volant à droite, jusqu’au point orange.'), va(metres(v, rad(90)), 'Recule au pas. Suis le trottoir dans ton rétro droit.'), vol(0, 'Remets le volant au milieu.'), va(-(11.2 - (T - e - AUTO.dl + R)), 'Recule tout droit, jusqu’au plot.'), FIN]
  };
}
function demiTour() {
  const L = 7.5, e = 0.5, A = [60, 32.5, 87.5].map(rad), x = L / 2 - AUTO.dl - e;
  return {
    decor: { genre: 'rue', large: true, autos: [], trottoirs: [[[L / 2, -40], [L / 2, 50]], [[-L / 2, 50], [-L / 2, -40]]], axe: 0, vue: [-5, -4.2, 5, 9.8] },
    depart: { x, y: 0, a: 0 }, sens: 'D', retro: null, arrivee: { x0: -L / 2 + AUTO.dl + 0.1, x1: 0.2, y0: -9, y1: 0.4, a: Math.PI, roule: true },
    gestes: [oeil('Regarde devant, derrière, et dans tes angles morts.'), rap('D', { auto: 'Passe sur D, pour avancer.', manuelle: 'Passe la première.' }), vol(-1, 'Un. Tourne le volant à fond à gauche.'), va(metres(-1, A[0]), 'Avance au pas, jusqu’au trottoir d’en face.'),
      rap('R', { auto: 'Deux. Passe sur R.', manuelle: 'Deux. Passe la marche arrière.' }), oeil('Regarde derrière toi.'), vol(1, 'Tourne le volant à fond à droite.'), va(metres(1, A[1]), 'Recule au pas, jusqu’à l’autre trottoir.'),
      rap('D', { auto: 'Trois. Repasse sur D.', manuelle: 'Trois. Repasse la première.' }), vol(-1, 'Tourne le volant à fond à gauche.'), va(metres(-1, A[2]), 'Avance, jusqu’à être droit dans ta voie.'), vol(0, 'Remets le volant au milieu.'), va(2.4, 'Avance. C’est reparti.'), fin('Demi-tour réussi !')]
  };
}
/* ============================================================ les bases ============================================================ */
function tourner() {
  const X = 1.75, R1 = 6.75, R2 = 8, v1 = volantPour(R1), v2 = -volantPour(R2), y1 = 9, B = y1 + R1, xC = 27.25;   // à droite, on serre ; à gauche, on tourne plus large
  const arcs = (cx, cy, r, a0, n = 14) => Array.from({ length: n + 1 }, (_, i) => { const t = a0 + Math.PI / 2 * i / n; return [cx + r * Math.cos(t), cy + r * Math.sin(t)]; });
  return {
    decor: { genre: 'ville', autos: [], rues: { y: B + 1.75, x: xC - 1.75 }, trottoirs: [[[X + 1.75, -30], ...arcs(X + 1.75 + 5, y1, 5, Math.PI / 2).reverse(), [xC - 1.75 + 3.5 + 20, B - 1.75]]], vue: 'suit' },
    aires: [[-3.5, -40, 3.5, B + 5.25], [-3.5, B - 1.75, xC + 1.75, B + 5.25], [xC - 5.25, B - 1.75, xC + 1.75, 110], { x: 8.5, y: B - 6.75, r: 5, de: [3.5, B - 6.75, 8.5, B - 1.75] }, { x: xC - 10.25, y: B + 10.25, r: 5, de: [xC - 10.25, B + 5.25, xC - 5.25, B + 10.25] }],
    depart: { x: X, y: 1, a: 0 }, sens: 'D', retro: null, arrivee: { x0: xC - 1.1, x1: xC + 1.1, y0: B + R2 + 1, y1: B + R2 + 9, a: 0 },
    gestes: [rap('D', { auto: 'Passe sur D, pour avancer.', manuelle: 'Passe la première.' }), va(y1 - 1, 'Avance jusqu’au début du virage.'), vol(v1, 'Tourne le volant à droite, jusqu’au point orange.'), va(metres(v1, rad(-90)), 'Avance. Regarde loin, là où tu veux aller.'), vol(0, 'Remets le volant au milieu.'),
      va(xC - R2 - (X + R1), 'Avance jusqu’au croisement.'), vol(v2, 'Tourne le volant à gauche, jusqu’au point orange.', 'À gauche, on tourne plus large qu’à droite.'), va(metres(v2, rad(90)), 'Avance. Passe au milieu du croisement.'), vol(0, 'Remets le volant au milieu.'), va(5, 'Avance, bien au milieu de ta voie.'), fin('Bien tourné !')]
  };
}
/* avant de rouler : la voiture est à l'arrêt, au bord d'une rue ; il y a de quoi voir dans chaque rétro */
function installer() {
  const T = 3; return { decor: { genre: 'rue', autos: [auto(T - 1, -9.6, 0, 1), auto(T - 1.02, -15.2, 0, 5), auto(-T + 1, -7.4, Math.PI, 2), auto(-T + 1.02, -13.6, Math.PI, 6), auto(T - 1, 11.5, 0, 3)], trottoirs: [[[T, -40], [T, 40]]], axe: 0, vue: 'bord' }, depart: { x: T - AUTO.dl - 0.35, y: 0, a: 0 }, sens: 'D', retro: null, gestes: [] };
}
const ROUTE = { genre: 'route', autos: [], vue: 'route' };
const demarrer = m => ({
  decor: { ...ROUTE, zone: m === 'auto' ? [30, 35] : [16, 21] }, depart: { x: 1.75, y: 0, a: 0 }, etat: m === 'auto' ? { rap: 'P', frein: 0 } : { rap: 'N', emb: 0, frein: 1 }, sens: 'D', route: true,
  gestes: m === 'auto' ? [
    ped('frein', 'Appuie sur le frein, à fond.', V => V.frein > 0.9, { frein: 1 }, { aide: 'Tout en bas, avec le pied droit. Le gauche ne sert pas.' }), rap('D', 'Passe sur D, comme « Drive ».'),
    ped('frein', 'Relâche le frein : elle avance toute seule.', V => V.v > 0.9 && V.frein < 0.12, { frein: 0, ms: 1800 }), ped('gaz', 'Accélère jusqu’à 15 : garde le doigt sur la pédale.', V => V.kmh >= 15, { gaz: 0.32 }),
    laisse(23, 'Lâche tout. Laisse-la rouler vers la zone bleue.'), ped('frein', 'Freine doucement, jusqu’à l’arrêt.', V => V.v < 0.05 && V.frein > 0.2, { gaz: 0, frein: 0.42, ms: 700 }), rap('P', 'Arrêté ! Passe sur P, comme « Parking ».')
  ] : [
    ped('emb', 'Appuie sur l’embrayage, à fond.', V => V.emb > 0.94, { emb: 1 }, { aide: 'Pied gauche, tout en bas. Le frein est déjà mis.' }), rap('1', 'Passe la première.'),
    ped('frein', 'Relâche le frein. Tu ne bouges pas encore.', V => V.frein < 0.06, { frein: 0 }),
    ped('emb', 'Remonte l’embrayage jusqu’à la zone orange, puis attends.', V => V.v > 1 && V.emb > 0.2, { emb: 0.46, ms: 2600 }, { aide: 'Doucement : c’est là que la voiture se met à avancer.' }),
    ped('emb', 'Elle roule ! Relâche l’embrayage jusqu’en haut.', V => V.emb < 0.07 && V.v > 1.3, { emb: 0, ms: 1100 }),
    laisse(12.2, 'Laisse-la rouler jusque dans la zone bleue.'), ped('emb', 'Pour t’arrêter : embrayage à fond.', V => V.emb > 0.94, { emb: 1, ms: 350 }), ped('frein', 'Et maintenant, le frein.', V => V.v < 0.05 && V.frein > 0.2, { frein: 0.5, ms: 700 }), rap('N', 'Arrêté ! Mets le point mort : N.')
  ],
  seul: m === 'auto' ? 'Démarre, puis arrête-toi dans la zone bleue.' : 'Démarre en première, puis arrête-toi dans la zone bleue.'
});
const vitesses = () => ({
  decor: { ...ROUTE }, depart: { x: 1.75, y: 0, a: 0 }, etat: { rap: '1', emb: 1, frein: 1 }, sens: 'D', route: true, grille: true,
  gestes: [
    ped('frein', 'Relâche le frein.', V => V.frein < 0.06, { frein: 0 }), ped('emb', 'Démarre : remonte l’embrayage doucement, jusqu’en haut.', V => V.v > 1.3 && V.emb < 0.1, { emb: 0, ms: 3600 }), ped('gaz', 'Accélère jusqu’à 20 : garde le doigt sur la pédale.', V => V.kmh >= 20, { gaz: 0.5 }),
    ped('emb', 'Le moteur monte trop : embrayage à fond.', V => V.emb > 0.9 && V.gaz < 0.06, { gaz: 0, emb: 1, ms: 350 }), rap('2', 'Passe la deuxième.'), ped('emb', 'Relâche l’embrayage.', V => V.emb < 0.08, { emb: 0, ms: 900 }),
    ped('gaz', 'Accélère jusqu’à 35.', V => V.kmh >= 35, { gaz: 0.6 }), ped('emb', 'Encore : embrayage à fond.', V => V.emb > 0.9 && V.gaz < 0.06, { gaz: 0, emb: 1, ms: 350 }), rap('3', 'Passe la troisième.'), ped('emb', 'Relâche l’embrayage.', V => V.emb < 0.08, { emb: 0, ms: 900 }),
    ped('frein', 'Tu ralentis : freine jusqu’à 25.', V => V.kmh <= 25, { frein: 0.4, ms: 500 }), ped('emb', 'Embrayage à fond, pour redescendre d’une vitesse.', V => V.emb > 0.9, { frein: 0, emb: 1, ms: 350 }), rap('2', 'Repasse la deuxième.'), ped('emb', 'Relâche doucement l’embrayage.', V => V.emb < 0.08, { emb: 0, ms: 1300 }),
    ped('frein', 'Freine jusqu’à 10.', V => V.kmh <= 10, { frein: 0.42, ms: 600 }), ped('emb', 'Embrayage à fond, sinon tu cales.', V => V.emb > 0.9, { emb: 1, ms: 350 }), ped('frein', 'Freine jusqu’à l’arrêt.', V => V.v < 0.05 && V.frein > 0.2, { frein: 0.5, ms: 400 }), rap('N', 'Arrêté ! Mets le point mort : N.')
  ],
  seul: 'Monte jusqu’en troisième, puis arrête-toi.'
});
const PLOT_Y = 62;
const arret = m => ({
  decor: { ...ROUTE, poteau: PLOT_Y }, depart: { x: 1.75, y: 0, a: 0 }, etat: { rap: m === 'auto' ? 'D' : '2', emb: 0, frein: 0, v: 30 / 3.6 }, sens: 'D', route: true, plotY: PLOT_Y,
  gestes: [
    { k: 'croise', dit: 'Tu es à 30. Tu vas t’arrêter à côté du poteau.', jusqua: PLOT_Y - AUTO.av - (m === 'auto' ? 17 : 20.2) },
    ped('frein', 'Freine : amène la ligne orange à côté du poteau.', V => (m === 'auto' ? V.v < 0.05 : V.kmh < 11), { frein: 0.43, ms: 600 }, { cible: true }),
    ...(m === 'auto' ? [] : [ped('emb', 'Presque arrêté : embrayage à fond, sans lâcher le frein.', V => V.emb > 0.9 && V.v < 0.05, { emb: 1, ms: 300 }, { cible: true })]),
    rap('P', { auto: 'Pile à côté ! Passe sur P.', manuelle: 'Pile à côté ! Mets le point mort : N.' })
  ],
  seul: 'Arrête-toi, le poteau entre ton avant et ton arrière.'
});
const cote = m => ({
  decor: { ...ROUTE, pente: 0.06, vue: 'cote', zone: [13, 18] }, depart: { x: 1.75, y: 0, a: 0 }, etat: m === 'auto' ? { rap: 'P', frein: 1 } : { rap: 'N', emb: 0, frein: 0, fam: true }, sens: 'D', route: true, fam: m !== 'auto',
  gestes: m === 'auto' ? [
    rap('D', 'Passe sur D.'), ped('gaz', 'Lâche le frein et accélère tout de suite, sinon tu recules.', V => V.kmh > 11, { frein: 0, gaz: 0.42, ms: 260 }),
    laisse(8.4, 'Lâche l’accélérateur : voilà la zone bleue.'), ped('frein', 'Arrête-toi : le frein, et garde-le.', V => V.v < 0.05 && V.frein > 0.3, { gaz: 0, frein: 0.6, ms: 400 }), rap('P', 'Bien tenu ! Passe sur P.')
  ] : [
    ped('emb', 'Le frein à main te retient. Embrayage à fond.', V => V.emb > 0.94, { emb: 1 }), rap('1', 'Passe la première.'),
    ped('emb', 'Remonte l’embrayage jusqu’à la zone orange : l’avant se lève.', V => V.emb < 0.56 && V.emb > 0.32 && !V.cale, { emb: 0.44, ms: 2200 }, { tient: 0.4, borne: [0.34, 0.53], aide: 'Ne bouge plus : la voiture tire, prête à partir.' }), ped('fam', 'Desserre le frein à main.', V => !V.fam, { fam: false }),
    ped('gaz', 'Accélère un peu : elle monte.', V => V.v > 1.2, { gaz: 0.35 }), ped('emb', 'Relâche le reste de l’embrayage.', V => V.emb < 0.08, { emb: 0, ms: 1200 }),
    laisse(9.2, 'Elle monte toute seule, jusque dans la zone bleue.'), ped('emb', 'Pour t’arrêter : embrayage à fond.', V => V.emb > 0.9, { gaz: 0, emb: 1, ms: 300 }), ped('frein', 'Et le frein.', V => V.v < 0.05 && V.frein > 0.3, { frein: 0.7, ms: 300 }), ped('fam', 'Serre le frein à main.', V => V.fam, { fam: true }), rap('N', 'Bien tenu ! Mets le point mort : N.')
  ],
  seul: 'Repars sans reculer, puis arrête-toi dans la zone bleue.'
});

/* ============================================================ la liste ============================================================ */
/* exam : une des manœuvres en marche arrière que l'inspecteur peut demander (créneau, épi, bataille, ligne droite, courbe, demi-tour), ou l'arrêt de précision */
export const LECONS = [
  { id: 'installer', nom: 'S’installer', but: 'Régler ton siège et tes rétros, puis t’attacher.', groupe: 'bases', installe: true, fait: installer },
  { id: 'demarrer', nom: { auto: 'Démarrer et s’arrêter', manuelle: 'Démarrer sans caler' }, but: { auto: 'Faire avancer la voiture, puis t’arrêter.', manuelle: 'Faire avancer la voiture sans caler.' }, groupe: 'bases', siege: true, fait: demarrer },
  { id: 'vitesses', nom: 'Passer les vitesses', but: 'Passer la deuxième, puis la troisième, au bon moment.', groupe: 'bases', seulement: 'manuelle', siege: true, fait: vitesses },
  { id: 'tourner', nom: 'Tourner', but: 'Tourner à droite et à gauche, sans quitter ta voie.', groupe: 'bases', fait: tourner },
  { id: 'arret', nom: 'L’arrêt de précision', but: 'T’arrêter pile à côté d’un poteau.', groupe: 'bases', exam: true, siege: true, fait: arret },
  { id: 'cote', nom: 'Démarrer en côte', but: 'Repartir en montée sans reculer.', groupe: 'bases', fait: cote },
  { id: 'arriere', nom: 'Reculer tout droit', but: 'Reculer droit, tout près du trottoir.', groupe: 'garer', exam: true, fait: arriere },
  { id: 'epi-avant', nom: 'En épi, en avant', but: 'Te garer en avant, dans une place en biais.', groupe: 'garer', fait: epiAvant },
  { id: 'epi', nom: 'En épi, en arrière', but: 'Te garer en marche arrière, dans une place en biais.', groupe: 'garer', exam: true, fait: epiArriere },
  { id: 'bataille', nom: 'En bataille', but: 'Te garer en marche arrière, entre deux voitures.', groupe: 'garer', exam: true, fait: bataille },
  { id: 'creneau', nom: 'Le créneau', but: 'Te garer le long du trottoir, entre deux voitures.', groupe: 'garer', exam: true, fait: creneau },
  { id: 'courbe', nom: 'Reculer en tournant', but: 'Reculer dans une rue à droite.', groupe: 'manoeuvrer', exam: true, fait: courbe },
  { id: 'demi-tour', nom: 'Le demi-tour', but: 'Repartir dans l’autre sens, en trois fois.', groupe: 'manoeuvrer', exam: true, fait: demiTour }
];
/* les trois étapes, dans l'ordre où on apprend : ce qui bouge la voiture, puis la garer, puis la retourner */
export const ETAPES_C = [{ id: 'bases', nom: 'Les bases' }, { id: 'garer', nom: 'Se garer' }, { id: 'manoeuvrer', nom: 'Manœuvrer' }];
export const BOITES = { auto: 'Boîte auto', manuelle: 'Boîte manuelle' };
const dit = (t, m) => (t && typeof t === 'object' ? t[m] : t);
/* ce qu'on touche avec chaque boîte : la première s'appelle D, le point mort sert de P */
const RAPPORT = { auto: r => r, manuelle: r => ({ D: '1', P: 'N' }[r] || r) };
export const leconsDe = m => LECONS.filter(l => !l.seulement || l.seulement === m).map(l => ({ ...l, nom: dit(l.nom, m), but: dit(l.but, m) }));
/* une leçon, prête à jouer pour cette boîte : décor, départ, gestes avec leur texte et la pose où chacun s'achève */
export function lecon(id, mode) {
  const l = leconsDe(mode).find(x => x.id === id); if (!l) return null; const d = l.fait(mode); let p = { ...d.depart }, v = 0;
  const gestes = d.gestes.map(g => { const q = { ...g, dit: dit(g.dit, mode), de: { ...p }, volDe: v }; if (q.r) q.r = RAPPORT[mode](q.r); if (q.k === 'vol') v = q.v; if (q.k === 'va') { p = deroule(p, [{ vol: v, m: q.m }]).pop(); q.vol = v; } q.a = { x: p.x, y: p.y, a: p.a }; return q; });
  return { ...l, mode, ...d, gestes, obstacles: (d.decor.autos || []).map(o => coins(garee(o.x, o.y, o.a))), trottoirs: d.decor.trottoirs || [], etat: { rap: RAPPORT[mode](d.gestes[0] && d.gestes[0].k === 'va' && d.gestes[0].m > 0 ? 'D' : 'P'), emb: mode === 'auto' ? 0 : 1, frein: 1, ...(d.etat || {}) } };
}
/* tout le chemin idéal, point par point */
export const chemin = L => deroule(L.depart, L.gestes.filter(g => g.k === 'va').map(g => ({ vol: g.vol, m: g.m })));

/* là où l'on peut rouler, sans aide : des rectangles [x0, y0, x1, y1], et les angles arrondis { x, y, r } (le trottoir s'y écarte). Hugo a
   traversé la rue et fini dans l'herbe avant qu'on l'arrête */
const dansAire = (A, q) => A.some(z => (Array.isArray(z) ? q.x > z[0] - 0.02 && q.x < z[2] + 0.02 && q.y > z[1] - 0.02 && q.y < z[3] + 0.02 : q.x > z.de[0] && q.x < z.de[2] && q.y > z.de[1] && q.y < z.de[3] && Math.hypot(q.x - z.x, q.y - z.y) > z.r - 0.03));
export const horsAire = (L, p) => !!L.aires && coins(p).some(c => !dansAire(L.aires, c));

/* ---------- ce qu'on regarde à la fin, quand l'élève a conduit seul ---------- */
/* de combien un point dépasse de la place (négatif : il est dedans) */
const depasse = (P, q) => { let m = -1e9; for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]); m = Math.max(m, -((b[0] - a[0]) * (q.y - a[1]) - (b[1] - a[1]) * (q.x - a[0])) / l); } return m; };
const sensDirect = P => { let s = 0; for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length]; s += a[0] * b[1] - b[0] * a[1]; } return s < 0 ? [...P].reverse() : P; };
/* où en est la voiture : garée, dans la place, droite */
export function position(L, p) {
  const pl = L.decor.place;
  if (pl) { const P = sensDirect(pl.poly), hors = Math.max(...coins(p).map(c => depasse(P, c))), biais = Math.abs(deg(norme(p.a - pl.a))); return { dedans: depasse(P, milieu(p)) < 0 && hors < 0.45, dans: hors < 0.05, biais: Math.min(biais, 180 - biais) }; }
  const z = L.arrivee; if (z) { const b = Math.abs(deg(norme(p.a - z.a))); return { dedans: p.x > z.x0 - 0.6 && p.x < z.x1 + 0.6 && p.y > z.y0 && p.y < z.y1, dans: p.x > z.x0 && p.x < z.x1, biais: b }; }
  if (L.plotY) { const a = p.y + AUTO.av, r = p.y - AUTO.ar; return { dedans: true, dans: r <= L.plotY && a >= L.plotY, court: a < L.plotY, ecart: a < L.plotY ? L.plotY - a : Math.max(0, r - L.plotY), biais: 0 }; }
  const q = L.decor.zone; if (q) { const a = p.y + AUTO.av; return { dedans: true, dans: a >= q[0] - 0.3 && a <= q[1] + 0.3, court: a < q[0], ecart: a < q[0] ? q[0] - a : Math.max(0, a - q[1]), biais: 0 }; }
  return { dedans: true, dans: true, biais: 0 };
}
/* J : le journal du passage { touche, trottoir, cale, sec, regarde, recul, regime, rapMax } */
export function bilan(L, p, J) {
  const q = position(L, p), l = [], m = L.mode === 'manuelle';
  if (L.decor.place) { l.push(['Dans la place', q.dans], ['Droit', q.biais <= 4]); if (L.trottoir) l[0] = ['Près du trottoir', q.dans && surTrottoir(p, L.trottoirs) < 0.4]; }
  else if (L.arrivee) l.push([L.id === 'demi-tour' ? 'Dans ta voie' : L.id === 'tourner' ? 'Dans ta voie' : 'Près du trottoir', q.dans], ['Droit', q.biais <= 5]);
  else if (L.plotY) l.push([q.court ? 'Trop court' : q.dans ? 'À côté du poteau' : 'Trop loin', q.dans, q.ecart]);
  else if (L.decor.zone) l.push([q.dans ? 'Dans la zone' : q.court ? 'Trop court' : 'Trop loin', q.dans, q.ecart]);
  if (L.obstacles.length || L.trottoirs.length) l.push(['Sans rien toucher', !J.touche && !J.trottoir]);
  if (L.sens === 'R' || L.id === 'demi-tour') l.push(['Regardé avant de reculer', !!J.regarde]);
  if (L.id === 'vitesses') l.push(['Troisième passée', J.rapMax >= 3], ['Au bon régime', !J.regime]);
  if (L.id === 'cote') l.push(['Sans reculer', J.recul < 0.35]);
  if (L.route && m) l.push(['Sans caler', !J.cale]);   // une fois, ça arrive ; deux fois, la leçon est à refaire (Tom, calé deux fois : « et on me dit C'est fait »)
  if (L.route && L.id !== 'cote') l.push(['En douceur', !J.sec]);
  const rate = l.filter(x => !x[1]).length; return { lignes: l, etoiles: rate === 0 ? 3 : rate === 1 && !(J.nCale > 1) ? 2 : 1, ok: l[0] ? l[0][1] && !(J.touche && rate > 1) : true };
}
