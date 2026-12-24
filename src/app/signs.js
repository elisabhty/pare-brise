/* Bibliothèque de panneaux : SVG dessinés à la main d'après les modèles officiels (annexe de l'arrêté du 24 novembre 1967).
   Un identifiant peut porter un paramètre : "B14:90" (limitation à 90), "EB10:LYON".
   Chaque panneau tient dans un carré de 100 : même proportions que le vrai (listel blanc fin, bordure, dessin aussi grand que possible).
   Module pur (aucun accès au DOM) : il sert aussi à valider le contenu au build. */
import { GLYPHES } from './glyphes.js';

export const K = { r: '#D0121F', b: '#0B4DA6', y: '#FFC61A', k: '#111111', w: '#FFFFFF', g: '#A9AEB6' };
const pts = a => a.map(([x, y]) => (+x.toFixed(2)) + ',' + (+y.toFixed(2))).join(' ');

/* ---------- contours : la découpe de la plaque (le moteur 3D découpe la tôle sur le même tracé) ---------- */
const oct = r => Array.from({ length: 8 }, (_, i) => { const a = Math.PI / 8 + i * Math.PI / 4; return [50 + r * Math.cos(a), 50 + r * Math.sin(a)]; });
export const CONTOURS = {
  tri: { p: [[50, 12.6], [93.4, 87.8], [6.6, 87.8]], r: 5.6 },
  triBas: { p: [[6.6, 12.2], [93.4, 12.2], [50, 87.4]], r: 5.6 },
  octo: { p: oct(50.4), r: 1.4 },
  losange: { p: [[50, 5.2], [94.8, 50], [50, 94.8], [5.2, 50]], r: 3.6 },
  carre: { p: [[6, 6], [94, 6], [94, 94], [6, 94]], r: 4 },
  zone: { p: [[16, 5], [84, 5], [84, 95], [16, 95]], r: 3.6 },
  ville: { p: [[5, 27], [95, 27], [95, 73], [5, 73]], r: 3.6 },
  panonceau: { p: [[4, 35], [96, 35], [96, 65], [4, 65]], r: 3 },
  direction: { p: [[4, 30], [80, 30], [96.4, 50], [80, 70], [4, 70]], r: 3 },
  rond: { p: null, r: 49 }
};
/* une forme arrondie : le polygone, épaissi d'un trait à joints ronds */
const forme = (n, retrait, fill) => { const c = CONTOURS[n];
  return c.p ? `<polygon points="${pts(c.p)}" fill="${fill}" stroke="${fill}" stroke-width="${(2 * (c.r - retrait)).toFixed(2)}" stroke-linejoin="round"/>` : `<circle cx="50" cy="50" r="${c.r - retrait}" fill="${fill}"/>`; };
const lisere = n => { const c = CONTOURS[n];   // un trait très fin détache le listel blanc sur une carte blanche
  return c.p ? `<polygon points="${pts(c.p)}" fill="#8A93A3" stroke="#8A93A3" stroke-width="${(2 * c.r + 0.9).toFixed(2)}" stroke-linejoin="round"/>` : `<circle cx="50" cy="50" r="49.45" fill="#8A93A3"/>`; };
const plaque = n => lisere(n) + forme(n, 0, '#fff');

const TRI_IN = '50,18.9 88,84.7 12,84.7', TRIB_IN = '23.4,21.6 76.6,21.6 50,67.7';
export const triUp = (fill = K.w, b = K.r) => plaque('tri') + forme('tri', 2.2, b) + `<polygon points="${TRI_IN}" fill="${fill}"/>`;
export const triDown = (fill = K.w, b = K.r) => plaque('triBas') + forme('triBas', 2.2, b) + `<polygon points="${TRIB_IN}" fill="${fill}"/>`;
export const ring = (fill = K.w, b = K.r) => plaque('rond') + `<circle cx="50" cy="50" r="46.6" fill="${b}"/><circle cx="50" cy="50" r="33.6" fill="${fill}"/>`;
export const disc = (c = K.b) => plaque('rond') + `<circle cx="50" cy="50" r="46.4" fill="${c}"/>`;
/* panneaux de fin : fond blanc, listel noir */
export const endDisc = () => `<circle cx="50" cy="50" r="49.4" fill="${K.k}"/><circle cx="50" cy="50" r="47" fill="#fff"/>`;
export const square = (c = K.b) => plaque('carre') + `<rect x="5.6" y="5.6" width="88.8" height="88.8" rx="2.4" fill="${c}"/>`;
const cadre = (n, bord, ep) => plaque(n) + forme(n, 1.3, bord) + (() => { const p = CONTOURS[n].p, r = CONTOURS[n].r, d = ep + 1.3 - r, x0 = p[0][0] + d, y0 = p[0][1] + d, x1 = p[2][0] - d, y1 = p[2][1] - d; return `<rect x="${x0}" y="${y0}" width="${x1 - x0}" height="${y1 - y0}" rx="1.4" fill="#fff"/>`; })();
export const rectRed = () => cadre('ville', K.r, 4.4);
/* sortie d'agglomération (EB20) : fond blanc, listel noir (pas de bord rouge), nom barré d'une diagonale rouge */
export const rectNoir = () => cadre('ville', K.k, 1.9);
export const octo = (c = K.r) => plaque('octo') + `<polygon points="${pts(oct(47.6))}" fill="${c}"/>`;
export const losange = (c = K.y) => lisere('losange') + forme('losange', 0, '#fff') + `<polygon points="50,17 83,50 50,83 17,50" fill="${c}"/>`;
/* la bande des panneaux de fin : UNE diagonale épaisse, du bas à gauche vers le haut à droite */
export const bars = (c = K.k, demi = 47, ep = 13) => { const d = demi / Math.SQRT2; return `<path d="M${(50 - d).toFixed(1)} ${(50 + d).toFixed(1)}L${(50 + d).toFixed(1)} ${(50 - d).toFixed(1)}" stroke="${c}" stroke-width="${ep}" fill="none"/>`; };
const barre = (x0, y0, x1, y1, ep = 7, c = K.r) => `<path d="M${x0} ${y0}L${x1} ${y1}" stroke="${c}" stroke-width="${ep}" fill="none"/>`;

/* ---------- lettres et chiffres : de vrais tracés, à l'encombrement exact ---------- */
const chasse = (t, f) => [...t].reduce((a, c) => a + (GLYPHES[f][c] || GLYPHES[f][' ']).at(0), 0);
/* t centré sur cx, posé sur la ligne y, capitales hautes de h ; resserré s'il dépasse max */
const mot = (t, h, fill, y, { cx = 50, max = 0, f = 'c', esp = 0, halo = 0 } = {}) => {
  t = String(t); const k = h / 700, n = [...t], L = (chasse(t, f) + esp * (n.length - 1)) * k, sx = max && L > max ? max / L : 1; let x = 0, d = '';
  n.forEach(c => { const g = GLYPHES[f][c] || GLYPHES[f][' ']; if (g[1]) d += `<path d="${g[1]}" transform="translate(${x} 0)"/>`; x += g[0] + esp; });
  return `<g data-t="${t}" transform="translate(${(cx - L * sx / 2).toFixed(2)} ${y}) scale(${(k * sx).toFixed(4)} ${k.toFixed(4)})" fill="${fill}"${halo ? ` stroke="#fff" stroke-width="${halo / k}" stroke-linejoin="round" paint-order="stroke"` : ''}>${d}</g>`;
};
export const txt = (t, size, fill, y, family, max = 0) => mot(t, size * 0.72, fill, y, { max: max || 84, f: /^[0-9%P ?]+$/.test(String(t)) ? 'sc' : 'c' });
const vitesse = (v, fill, halo) => { v = String(v); return v.length > 2 ? mot(v, 31, fill, 65.5, { f: 'sc', max: 57, halo }) : mot(v, 37, fill, 68.5, { f: 'sc', max: 58, halo }); };

/* ---------- pictogrammes ---------- */
const G = (x, y, k, s, c) => `<g transform="translate(${x} ${y}) scale(${k})" fill="${c}" stroke="${c}" stroke-linecap="round" stroke-linejoin="round">${s}</g>`;
const L = (d, w) => `<path d="${d}" fill="none" stroke-width="${w}"/>`;
/* un piéton qui marche vers la droite ; (0,0) = le bassin, de -34 (tête) à +26 (pieds) */
const pieton = (c, x, y, k = 1) => G(x, y, k, `<circle cx="2.6" cy="-28.6" r="5.4" stroke="none"/><path d="M-4 -20.4 Q.4 -22.6 5 -20.2 L4.8 -9 L3.6 1 L-3.8 1 L-4.8 -9 Z" stroke-width="2.4"/>`
  + L('M1.2 0 L6.4 11.6 L8.4 23.8', 6.2) + L('M8.6 24.6 L13.4 25', 3.8) + L('M-1 0 L-3.4 12 L-11 22.6', 6.2) + L('M-11.4 23.4 L-7.4 25.6', 3.8) + L('M4.4 -18.6 L10 -9.6 L16 -5.2', 4.3) + L('M-3.8 -18.6 L-9.4 -9.8 L-11.4 -.8', 4.3), c);
/* deux enfants qui courent, main dans la main */
const enfants = (c, x, y, k = 1) => G(x, y, k, `<circle cx="-9.4" cy="-24.4" r="5.7" stroke="none"/><path d="M-15.4 -16 Q-11 -18.4 -6.8 -16 L-8.6 -1 L-15.8 -1 Z" stroke-width="2.4"/>`
  + L('M-10.4 -1 L-2.6 7.4 L-6.4 17.4', 5.4) + L('M-6.6 18 L-2.4 18.8', 3.6) + L('M-14 -1 L-17 9 L-26.4 12.6', 5.4) + L('M-27 13 L-27.8 9.2', 3.6) + L('M-7.4 -14 L1 -9 L6.4 -4.6', 4) + L('M-15.6 -14 L-21.4 -7.2 L-17 -1.6', 4)
  + `<circle cx="14.6" cy="-13" r="5" stroke="none"/><path d="M11 -5.4 Q14 -7 17 -5.2 L21.4 6.6 L8 6.6 Z" stroke-width="2"/>` + L('M11.4 -4.4 L6.4 -4.6', 3.4) + L('M17 -4.4 L23.4 -.4', 3.4) + L('M17 7 L22.4 12 L20.4 18', 4.2) + L('M12 7 L10.4 14 L4 16.4', 4.2), c);
/* un adulte de face et un enfant (aire piétonne) */
const promeneurs = (c, x, y, k = 1) => G(x, y, k, `<circle cx="-8" cy="-30" r="5.4" stroke="none"/><path d="M-15 -21.4 H-1 V-1 H-15 Z" stroke-width="2.6"/>` + L('M-16.4 -19.6 L-19 1', 4.4) + L('M.4 -19.6 L6.8 -4 L11.6 2.6', 4.4) + L('M-11.7 0 V26', 6.6) + L('M-4.3 0 V26', 6.6)
  + `<circle cx="18" cy="-6.6" r="4.7" stroke="none"/><path d="M15.6 .6 H20.4 L25 15 H11 Z" stroke-width="2"/>` + L('M15 1.4 L11.6 2.6', 3.6) + L('M21 1.4 L26 8', 3.6) + L('M15.6 16 V26', 4.4) + L('M20.4 16 V26', 4.4), c);
/* un vélo ; (0,0) = l'axe des roues */
const VELO = `<circle cx="-17" cy="0" r="11.6" fill="none" stroke-width="3"/><circle cx="17" cy="0" r="11.6" fill="none" stroke-width="3"/><circle cx="-17" cy="0" r="1.9" stroke="none"/><circle cx="17" cy="0" r="1.9" stroke="none"/>`
  + L('M-17 0 L-8.4 -15.4 L9.8 -15.8 L-2.4 .6 Z', 2.9) + L('M-9.8 -20 L-2.4 .6', 2.9) + L('M17 0 L9.6 -18.8 L8 -22 L13.6 -22.6', 2.9) + L('M-14.4 -20.6 H-5.8', 3.6) + `<circle cx="-2.4" cy=".6" r="3.3" stroke="none"/>` + L('M-2.4 .6 L1 6.6', 2.4) + L('M-1 7.2 H3.4', 2.4);
const velo = (c, x, y, k = 1) => G(x, y, k, VELO, c);
const cycliste = (c, x, y, k = 1) => G(x, y, k, VELO + `<circle cx="6.4" cy="-43" r="5" stroke="none"/><path d="M-9 -23.6 L-1.6 -36 L4.4 -34.6 L-3.4 -21.6 Z" stroke-width="3.4"/>` + L('M2.4 -34 L6.6 -26.6 L12.8 -23.4', 3.7) + L('M-6 -21.6 L4.4 -13.4 L1.2 5.6', 5), c);
/* une voiture vue de face ; trous = la couleur du fond */
const auto = (c, x, y, k = 1, trous = '#fff') => `<g transform="translate(${x} ${y}) scale(${k})"><path d="M-14 4.6 V-2.4 Q-14 -6 -10.2 -6.7 L-7.4 -14 Q-6.6 -16 -4.6 -16 H4.6 Q6.6 -16 7.4 -14 L10.2 -6.7 Q14 -6 14 -2.4 V4.6 Z" fill="${c}"/><path d="M-12.6 4 H-7.4 V9 Q-7.4 10 -8.4 10 H-11.6 Q-12.6 10 -12.6 9 Z M7.4 4 H12.6 V9 Q12.6 10 11.6 10 H8.4 Q7.4 10 7.4 9 Z" fill="${c}"/><path d="M-7.6 -7.2 L-5.4 -13.2 H5.4 L7.6 -7.2 Z" fill="${trous}"/><circle cx="-9.6" cy="-1.6" r="1.9" fill="${trous}"/><circle cx="9.6" cy="-1.6" r="1.9" fill="${trous}"/><rect x="-5" y="-.8" width="10" height="1.8" rx=".9" fill="${trous}"/></g>`;
/* une voiture de profil, vers la droite */
const profil = (c, x, y, k = 1, a = 0, trous = '#fff') => `<g transform="translate(${x} ${y}) rotate(${a}) scale(${k})"><path d="M-16 3 V-2.4 Q-16 -5 -13 -5.4 L-10 -6 L-6.6 -11.6 Q-5.8 -13 -4 -13 H3 Q4.8 -13 6 -11.6 L10 -6 L14 -5 Q16.4 -4.4 16.4 -2 V3 Z" fill="${c}"/><path d="M-6.8 -6.2 L-4.4 -10.6 H-1.2 V-6.2 Z M1 -6.2 V-10.6 H3 L6.6 -6.2 Z" fill="${trous}"/><circle cx="-9" cy="3.4" r="4.2" fill="${c}" stroke="${trous}" stroke-width="1.5"/><circle cx="9.4" cy="3.4" r="4.2" fill="${c}" stroke="${trous}" stroke-width="1.5"/></g>`;
/* un passage piéton en perspective, sous les pieds */
const zebra = (c, x, y, k = 1) => `<g transform="translate(${x} ${y}) scale(${k})" fill="${c}">${[-2.5, -1.5, -.5, .5, 1.5, 2.5].map(n => `<polygon points="${pts([[n * 8.6 - 2.1, 0], [n * 8.6 + 2.1, 0], [n * 12.2 + 3.1, 13.4], [n * 12.2 - 3.1, 13.4]])}"/>`).join('')}</g>`;
/* une flèche réglementaire, pointe en haut à (0,0) : barbes coupées parallèles au fût, corps droit de longueur l */
const fleche = (c, x, y, l, a = 0, e = 9.6) => `<g transform="translate(${x} ${y}) rotate(${a})"><polygon points="${pts([[0, 0], [23, 23], [23, 35.5], [e / 2, 17], [e / 2, l], [-e / 2, l], [-e / 2, 17], [-23, 35.5], [-23, 23]])}" fill="${c}"/></g>`;
const bang = (c = K.k) => `<path d="M44.4 37.6 Q44.4 32 50 32 Q55.6 32 55.6 37.6 L53 64.4 Q52.6 66.4 50 66.4 Q47.4 66.4 47 64.4 Z" fill="${c}"/><circle cx="50" cy="75.4" r="5" fill="${c}"/>`;
const ouvrier = c => `<circle cx="47.4" cy="42.4" r="5" fill="${c}"/>` + G(0, 0, 1, `<path d="M41.6 49.6 Q46 47 49.4 50.4 L46.4 62 L39.2 61 Z" stroke-width="2.4"/>` + L('M44.4 61.6 L50 69.8 L49 80', 5.6) + L('M40.6 61.4 L36.4 70.6 L28.6 79.6', 5.6) + L('M47.6 51.4 L54.6 58.2 L60 60.6', 4) + L('M43 52 L48.6 60.6 L54 61.2', 4) + L('M50 55 L66.8 71.4', 2.6), c)
  + `<path d="M64 68.2 L70.6 74.6 L66.6 77.6 L61.4 72.6 Z" fill="${c}"/><path d="M57 81.4 Q62 76.6 66.6 77.8 Q71 71.6 75 75.4 Q79.4 77.4 81.6 81.4 Z" fill="${c}"/>`;
const giratoire = c => [0, 120, 240].map(a => `<g transform="rotate(${a} 50 62.4)"><path d="M61.1 51.8 A15.4 15.4 0 0 0 43.6 48.4" fill="none" stroke="${c}" stroke-width="5.2"/><polygon points="${pts([[46.8, 41.2], [35.4, 53.2], [49.4, 56.6]])}" fill="${c}"/></g>`).join('');
const autoroute = () => `<path d="M14.6 88 L35.6 47 H48 L46.4 88 Z M85.4 88 L64.4 47 H52 L53.6 88 Z M38.6 41 L46 24 H48.9 L48.2 41 Z M61.4 41 L54 24 H51.1 L51.8 41 Z" fill="#fff"/><path d="M11 31.6 H89 V41.4 H81 V50 H74 V41.4 H26 V50 H19 V41.4 H11 Z" fill="#fff" stroke="${K.b}" stroke-width="2.2"/>`;
/* zone 30, zone à faibles émissions : panneau vertical à bord rouge ; sortie : bord noir, « FIN DE ZONE », bande noire */
const zone = (dedans = '') => cadre('zone', K.r, 3.6) + mot('ZONE', 12.4, K.k, 28.4, { esp: 70 }) + `<circle cx="50" cy="59.6" r="23.6" fill="${K.r}"/><circle cx="50" cy="59.6" r="16.8" fill="#fff"/>` + dedans;
const finDeZone = y => mot('FIN', 9.4, K.k, y, { cx: 29.4, esp: 30 }) + mot('DE', 4.8, K.k, y, { cx: 43, esp: 20 }) + mot('ZONE', 9.4, K.k, y, { cx: 63.6, esp: 30 });
const montagne = (bord, fin) => cadre('zone', bord, 3.2)
  + `<path d="M27 25.6 L38 18.4 L42 20.6 L50.4 12.6 L58 19 L62 17 L73 25.6 M50.4 12.6 L54.4 21.4 M62 17 L65 22.6 M38 18.4 L40.6 23.6" fill="none" stroke="${K.k}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>`
  + (fin ? '' : mot('ZONE', 12.4, K.k, 43, { esp: 70 }))
  + `<path d="M29 57.4 V54.4 Q29 52.6 30.8 52.6 H38 Q39.8 52.6 39.8 54.4 V57.4" fill="none" stroke="${K.k}" stroke-width="2.2"/><rect x="21.4" y="57" width="26" height="27" rx="3" fill="${K.k}"/><rect x="24" y="59.6" width="20.8" height="21.8" rx="1.6" fill="#fff"/><ellipse cx="34.4" cy="70.5" rx="6" ry="8.2" fill="none" stroke="${K.k}" stroke-width="3.2"/><ellipse cx="34.4" cy="70.5" rx="8.2" ry="10" fill="none" stroke="${K.k}" stroke-width="1.7" stroke-dasharray="1.9 1.9"/>`
  + `<ellipse cx="66" cy="70.6" rx="12.4" ry="14.6" fill="${K.k}"/><ellipse cx="66" cy="70.6" rx="12.4" ry="14.6" fill="none" stroke="#fff" stroke-width="2" stroke-dasharray="1.6 2.6"/><ellipse cx="68" cy="70.6" rx="7.4" ry="10" fill="#fff"/><ellipse cx="68" cy="70.6" rx="5.4" ry="7.8" fill="${K.k}"/><path d="M68 65.6 L71 72.8 H65 Z" fill="#fff"/>`
  + (fin ? barre(18.4, 89.4, 81.6, 12, 10, K.k) + `<rect x="18.6" y="30.4" width="62.8" height="14.6" fill="#fff"/>` + finDeZone(42.4) : '');

/* deux flèches qui se croisent (passage étroit) : la nôtre monte à droite, celle d'en face descend à gauche */
const droite = (c, x, y0, y1, e, t) => { const s = Math.sign(y1 - y0); return `<path d="M${x} ${y0} V${y1 - s * t * 0.9}" stroke="${c}" stroke-width="${e}" fill="none"/><polygon points="${x},${y1} ${x + t * 0.62},${y1 - s * t} ${x - t * 0.62},${y1 - s * t}" fill="${c}"/>`; };
/* un disque de stationnement : la fenêtre d'une horloge, sur une plaque bleue */
const disque = (x, y, k = 1) => `<g transform="translate(${x} ${y}) scale(${k})"><rect x="-12" y="-13" width="24" height="26" rx="2.4" fill="${K.b}"/><circle cy="2" r="8.6" fill="#fff"/><path d="M0 2 V-4.4 M0 2 L4.6 4.4" stroke="${K.b}" stroke-width="2" stroke-linecap="round" fill="none"/></g>`;
const plaqueDir = c => plaque('direction') + forme('direction', 1.6, c);
const petit = (dessin, x, y, k) => `<g transform="translate(${x} ${y}) scale(${k})">${dessin}</g>`;
/* un panonceau : la petite plaque blanche sous un panneau. « >150 m » : une distance ; « |150 m » : une longueur, entre deux flèches */
const panonceau = (t = '150 m') => { const long = t[0] === '|', v = t.replace(/^\|/, ''); return plaque('panonceau') + forme('panonceau', 1.1, K.k) + forme('panonceau', 2.6, '#fff') + mot(v, 15.5, K.k, 57.6, { max: long ? 48 : 84, f: 'c' }) + (long ? [15, 85].map(x => droite(K.k, x, 63, 37, 3.4, 9)).join('') : ''); };

const DRAW = {
  A14: () => triUp() + bang(),
  A13a: () => triUp() + enfants(K.k, 51.4, 65.2, 0.86),
  A13b: () => triUp() + zebra(K.k, 50, 68.6, 0.98) + `<g stroke="#fff">${pieton('#fff', 49.6, 57.4, 0.86).replace(/stroke-width="([\d.]+)"/g, (_, w) => `stroke-width="${+w + 3.4}"`)}</g>` + pieton(K.k, 49.6, 57.4, 0.86),
  A15b: () => triUp() + `<g fill="${K.k}" stroke="${K.k}" stroke-linejoin="round" stroke-linecap="round"><path d="M36.4 55.6 L40.4 50.6 Q42.6 52.4 43.4 57 Q50 58 58 62.4 Q64 65 66.6 69.6 L69.4 68.6 L68.2 72.4 Q70 76 77.6 80 L76 82 Q67 78.8 63.6 73.6 Q58 74.6 52.6 71.4 L44.4 72.2 L33.4 77.4 L32 75.4 L41.6 69.4 L37.8 69.2 L25.6 74 L24.6 71.8 L37 65.4 Q38.8 62.4 38.2 58.6 L32.6 58.4 Q31 57.6 32 56.2 Z" stroke-width="1"/><path d="M40.6 51 L43.6 44.6 L41 39.6 M43.6 44.6 L49 41.8 L49.6 36.8 M46.4 43.2 L52.6 44.2 M42.2 47.8 L46.8 49.2" fill="none" stroke-width="2"/></g>`,
  A16: () => triUp() + `<polygon points="21.4,82 32.4,63 80.4,82" fill="${K.k}"/>` + profil(K.k, 55.4, 60.6, 0.86, 21.6) + `<g transform="rotate(21.6 40 75.6)">${mot('10 %', 7.4, '#fff', 77.6, { cx: 42.4 })}</g>`,
  A17: () => triUp() + `<rect x="39.6" y="31.4" width="20.8" height="50" rx="10.4" fill="${K.k}"/><circle cx="50" cy="41.8" r="6.7" fill="#E3202B"/><circle cx="50" cy="56.4" r="6.7" fill="${K.y}"/><circle cx="50" cy="71" r="6.7" fill="#17A651"/>`,
  A21: () => triUp() + cycliste(K.k, 50, 70.6, 0.84),
  A24: () => triUp() + `<g transform="translate(-4.4 3.4) scale(.98)"><path d="M64.6 80 V46" stroke="${K.r}" stroke-width="3.6" stroke-linecap="round"/><path d="M65 43.6 L65 57 L54.6 57.8 L53.6 47.4 Z M50 48.4 L51 58.6 L42.4 61 L41.2 52.6 Z M38 53.6 L39.2 62.4 L32.6 65.6 L31.4 59.6 Z" fill="${K.r}"/></g>`,
  A4: () => triUp() + `<g transform="translate(50 50.6) rotate(20) scale(.9)"><path d="M-14 6.8 V-.4 Q-14 -3.4 -11.2 -4 L-9.4 -13 Q-8.8 -15.4 -6.4 -15.4 H6.4 Q8.8 -15.4 9.4 -13 L11.2 -4 Q14 -3.4 14 -.4 V6.8 Z" fill="${K.k}"/><path d="M-8.4 -4.4 L-6.8 -11.6 Q-6.6 -12.4 -5.8 -12.4 H5.8 Q6.6 -12.4 6.8 -11.6 L8.4 -4.4 Z" fill="#fff"/><path d="M-13 6 H-7.4 V13 H-13 Z M7.4 6 H13 V13 H7.4 Z" fill="${K.k}"/></g><path d="M37.4 62.6 C28 66.4 26.6 71.8 34.6 73.4 C43.6 75 45.6 76.6 40.4 82" fill="none" stroke="${K.k}" stroke-width="5.4"/><path d="M57.8 68.6 C49.6 71.8 50 75 58.6 75.6 C68.8 76.4 72 77.4 67.4 82" fill="none" stroke="${K.k}" stroke-width="5.4"/>`,
  A7: () => triUp() + `<g transform="translate(8 13.2) scale(.84)"><g fill="${K.k}">${[0, 1, 2, 3, 4, 5].map(i => { const x = 29.2 + i * 7.1; return `<path d="M${x} 81 V54.6 L${x + 3.05} 48.8 L${x + 6.1} 54.6 V81 Z"/>`; }).join('').replace(/6\.1/g, '6.1')}<rect x="24.4" y="58" width="51.2" height="4.6"/><rect x="24.4" y="71" width="51.2" height="4.6"/></g><g fill="#fff">${[0, 1, 2, 3, 4].map(i => `<rect x="${(35.3 + i * 7.1).toFixed(1)}" y="50" width="1" height="8"/><rect x="${(35.3 + i * 7.1).toFixed(1)}" y="62.6" width="1" height="8.4"/><rect x="${(35.3 + i * 7.1).toFixed(1)}" y="75.6" width="1" height="5.6"/>`).join('')}</g></g>`,
  A8: () => triUp() + `<g transform="translate(4.6 7.4) scale(.91)"><g fill="${K.k}"><path d="M42 47.6 Q38.6 41.6 44.6 39.4 Q45.4 33.4 51.4 35 Q56 31 59 36 Q64 37.4 61 42 Q58 46.4 52.6 44.6 Q50 49.4 45.8 47.6 L44.6 50 H40.6 Z"/><path d="M31.6 72 V58.6 Q31.6 56.6 33.6 56.6 H36.4 V52 H34.6 V49.4 H42.6 V52 H40.8 V56.6 H46.6 Q46.8 53 50 53 Q53.2 53 53.4 56.6 H56 V50.4 H53.8 V47.6 H72 V50.4 H70 V72 Z"/><path d="M31.6 68.6 L24.6 76.6 H70 V70 Z"/><rect x="22" y="79.6" width="56" height="2.6"/><circle cx="37" cy="74.4" r="4.2"/><circle cx="48" cy="73.6" r="5"/><circle cx="60.6" cy="73.6" r="5"/></g><rect x="59.6" y="52.6" width="6.8" height="7" rx=".8" fill="#fff"/><g fill="none" stroke="#fff" stroke-width="1.1"><circle cx="37" cy="74.4" r="4.4"/><circle cx="48" cy="73.6" r="5.2"/><circle cx="60.6" cy="73.6" r="5.2"/></g><g fill="#fff"><circle cx="37" cy="74.4" r="1.2"/><circle cx="48" cy="73.6" r="1.4"/><circle cx="60.6" cy="73.6" r="1.4"/></g></g>`,
  A1a: () => triUp() + `<path d="M30.4 82 V73 C30.4 57 38.6 48 51 45.8 L49.6 40.4 L63.4 46.4 L55.6 58.8 L53.8 54.2 C46 56.2 40.8 63 40.8 73 V82 L35.6 76.6 Z" fill="${K.k}"/>`,
  A3: () => triUp() + `<g fill="none" stroke="${K.k}" stroke-width="7.4" stroke-miterlimit="8"><path d="M34 81.4 V67.6 L43 53.4 V37"/><path d="M66 81.4 V67.6 L57 53.4 V37"/></g>`,
  A3b: () => triUp() + `<g fill="none" stroke="${K.k}" stroke-width="7.4" stroke-miterlimit="8"><path d="M35 81.4 V67.6 L44 53.4 V37"/><path d="M58.4 81.4 V37"/></g>`,
  A2b: () => triUp() + `<path d="M21.4 81.6 L23.4 78 H31.6 C39 77.4 41 65.6 50 65.6 C59 65.6 61 77.4 68.4 78 H76.6 L78.6 81.6 Z" fill="${K.k}"/>`,
  AK14: () => triUp(K.y) + bang(),
  AK5: () => triUp(K.y) + ouvrier(K.k),
  AB1: () => triUp() + `<g stroke="${K.k}" stroke-width="7" stroke-linecap="butt"><path d="M36.4 47 L63.6 77"/><path d="M63.6 47 L36.4 77"/></g>`,
  AB2: () => triUp() + `<polygon points="50,29.6 59.6,43.6 56.4,43.6 56.4,81 50,75.4 43.6,81 43.6,43.6 40.4,43.6" fill="${K.k}"/><rect x="31.6" y="57.4" width="36.8" height="8" fill="${K.k}"/>`,
  AB25: () => triUp() + giratoire(K.k),
  B0: () => ring(),
  B1: () => plaque('rond') + `<circle cx="50" cy="50" r="46.6" fill="${K.r}"/><rect x="14.6" y="41" width="70.8" height="18" fill="#fff"/>`,
  B14: (v = '50') => ring() + vitesse(v, K.k),
  B2a: () => ring() + `<path d="M61.4 76.6 V59 Q61.4 45.6 48 45.6 H38" fill="none" stroke="${K.k}" stroke-width="7.6"/><polygon points="41.6,34.4 23.4,45.6 41.6,56.8" fill="${K.k}"/>` + barre(24.6, 24.6, 75.4, 75.4, 7.4),
  B3: () => ring() + auto(K.r, 35.4, 52.4, 0.96) + auto(K.k, 64.6, 52.4, 0.96),
  B6a1: () => ring(K.b) + barre(24, 24, 76, 76, 8.6),
  B15: () => ring() + droite(K.k, 38.6, 28, 73, 8.4, 17) + droite(K.r, 61.6, 70, 32, 6, 13),
  C18: () => square() + droite(K.r, 33, 22, 78, 8, 17) + droite('#fff', 65, 84, 14, 13, 27),
  B6a2: () => ring(K.b) + barre(24, 24, 76, 76, 8.6) + mot('1-15', 13, '#fff', 41, { cx: 58, f: 'sc', max: 30 }),
  B6a3: () => ring(K.b) + barre(24, 24, 76, 76, 8.6) + mot('16-31', 13, '#fff', 41, { cx: 59, f: 'sc', max: 32 }),
  B6b3: () => cadre('zone', K.r, 3.6) + mot('ZONE', 12.4, K.k, 26.6, { esp: 70 }) + petit(`<circle cx="50" cy="50" r="46.6" fill="${K.r}"/><circle cx="50" cy="50" r="33.6" fill="${K.b}"/>` + barre(24, 24, 76, 76, 8.6), 29, 30, 0.42) + disque(50, 80.4, 0.72),
  C118: () => square() + `<path d="M50 12.8 L72.4 50 L50 87.2 L27.6 50 Z M50 29.4 L37.6 50 L50 70.6 L62.4 50 Z" fill="#fff" fill-rule="evenodd"/>`,
  M: panonceau,
  // les couleurs des flèches de direction
  X_DBLEU: () => plaqueDir(K.b) + mot('LYON', 17, '#fff', 56.2, { cx: 40, esp: 20, max: 62 }),
  X_DVERT: () => plaqueDir('#0B7A43') + mot('LYON', 17, '#fff', 56.2, { cx: 40, esp: 20, max: 62 }),
  X_DBLANC: () => plaque('direction') + forme('direction', 1.1, K.k) + forme('direction', 2.8, '#fff') + mot('MILLY', 17, K.k, 56.2, { cx: 40, esp: 20, max: 62 }),
  X_DJAUNE: () => plaque('direction') + forme('direction', 1.1, K.k) + forme('direction', 2.8, K.y) + mot('DÉVIATION', 13, K.k, 54.9, { cx: 42, max: 66 }),
  // un panneau et son panonceau, sur la même carte
  X_PAN1: () => petit(triUp() + bang(), 17, -4, 0.66) + petit(panonceau('150 m'), 17, 36, 0.66),
  X_PAN2: () => petit(triUp() + bang(), 17, -4, 0.66) + petit(panonceau('|150 m'), 17, 36, 0.66),
  B6d: () => ring(K.b) + barre(24, 24, 76, 76, 8.6) + barre(76, 24, 24, 76, 8.6),
  B211: () => disc() + `<path d="M37.6 82 V56 Q37.6 42 51.6 42 H70" fill="none" stroke="#fff" stroke-width="9.6"/><polygon points="${pts([[82.4, 42], [61, 20.6], [49, 20.6], [66.4, 38], [66.4, 46], [49, 63.4], [61, 63.4]])}" fill="#fff"/>`,
  B21a1: () => disc() + fleche('#fff', 76, 76, 70, 135),
  B22a: () => disc() + velo('#fff', 50, 56.4, 1.24),
  B40: () => disc() + velo('#fff', 50, 56.4, 1.24) + barre(20, 80, 80, 20, 8.6),
  B26: () => disc() + `<path d="M46 17.4 C30 17.4 24 33 24 50 C24 67 30 82.6 46 82.6 H56 V17.4 Z" fill="#fff"/><ellipse cx="57" cy="50" rx="20" ry="32.6" fill="#fff"/><ellipse cx="58" cy="50" rx="10.4" ry="19.6" fill="${K.b}"/><g fill="none" stroke="${K.b}" stroke-width="2.5" stroke-dasharray="3.6 2" stroke-linecap="round"><path d="M42 19 C32 27 31 73 42 81"/><ellipse cx="57.4" cy="50" rx="15.4" ry="26.6"/><path d="M27 40 H43 M27 60 H43 M31.4 28.6 L47 27.6 M31.4 71.4 L47 72.4"/></g>`,
  B30: () => zone(mot('30', 18, K.k, 68.6, { f: 'sc' })),
  B51: () => cadre('zone', K.k, 2.2) + barre(18.4, 89.6, 81.6, 30.4, 11, K.k) + `<circle cx="50" cy="59.6" r="25.6" fill="#fff"/><circle cx="50" cy="59.6" r="23.6" fill="${K.g}"/><circle cx="50" cy="59.6" r="16.8" fill="#fff"/>` + mot('30', 18, K.k, 68.6, { f: 'sc' }) + finDeZone(24),
  // ZFE : panneau vertical à bord rouge, « ZONE » et le signal B0
  B56: () => zone(),
  // loi montagne : montagnes, « ZONE », chaînes dans leur valise et pneu hiver (arrêté du 23 juin 2021)
  B58: () => montagne(K.r), B59: () => montagne(K.k, true),
  B52: () => square() + auto('#fff', 62, 23.4, 0.84, K.b) + cycliste('#fff', 73, 51.4, 0.44) + pieton('#fff', 29.4, 57.6, 1.02) + `<circle cx="72.6" cy="75" r="16.4" fill="#fff"/><circle cx="72.6" cy="75" r="15" fill="${K.r}"/><circle cx="72.6" cy="75" r="10.8" fill="#fff"/>` + mot('20', 11.6, K.k, 80.8, { f: 'sc', cx: 72.6 }),
  B54: () => square() + promeneurs('#fff', 46, 52.6, 1.12),
  B31: () => endDisc() + bars(),
  B33: (v = '50') => endDisc() + bars() + `<rect x="${String(v).length > 2 ? 16 : 21}" y="28.4" width="${String(v).length > 2 ? 68 : 58}" height="43.2" rx="3" fill="#fff"/>` + vitesse(v, K.k),
  C107: () => square() + autoroute(),
  C108: () => square() + autoroute() + barre(8, 92, 92, 8, 9),
  C12: () => square() + `<polygon points="50,14 81,50.6 63.4,47.6 63.4,87 36.6,87 36.6,47.6 19,50.6" fill="#fff"/>`,
  C20a: () => square() + `<polygon points="50,12.4 89.4,82.6 10.6,82.6" fill="#fff"/>` + zebra(K.k, 50, 67.4, 0.98) + `<g stroke="#fff">${pieton('#fff', 49.6, 56, 0.86).replace(/stroke-width="([\d.]+)"/g, (_, w) => `stroke-width="${+w + 3.4}"`)}</g>` + pieton(K.k, 49.6, 56, 0.86),
  C1a: () => square() + mot('P', 60, '#fff', 80, { f: 'sc', cx: 52 }),
  // double sens cyclable, vu par l'automobiliste qui entre : les vélos arrivent en face, sur sa gauche
  C24a: () => square() + `<path d="M31 14 V27 M31 66 V74" stroke="#fff" stroke-width="7"/><polygon points="19.6,70 42.4,70 31,87.4" fill="#fff"/>` + velo('#fff', 31, 53.4, 0.62) + `<path d="M69.4 87 V28" stroke="#fff" stroke-width="7"/><polygon points="58,31.6 80.8,31.6 69.4,12.6" fill="#fff"/>`,
  EB10: (n = 'VILLE') => rectRed() + mot(n, 19, K.k, 59.5, { max: 74, esp: 24 }),
  EB20: (n = 'VILLE') => rectNoir() + mot(n, 19, K.k, 59.5, { max: 80, esp: 24 }) + barre(6.6, 70.4, 93.4, 29.6, 6),
  AB3a: () => triDown(),
  AB4: () => octo() + mot('STOP', 35, '#fff', 67.6, { max: 79 }),
  AB6: () => losange(),
  AB7: () => losange() + bars(K.k, 37, 10.6),
  // la méthode « forme, couleur, symbole » : la forme seule, puis la couleur, puis le vrai panneau
  X_FORME: () => `<circle cx="50" cy="50" r="49.4" fill="#8A93A3"/><circle cx="50" cy="50" r="49" fill="#E3E8EF"/><circle cx="50" cy="50" r="46.6" fill="#C3CBD7"/>`,
  X_COULEUR: () => ring(),
  // décor : la sortie d'une autoroute, plaque bleue et flèche vers la droite
  X_SORTIE: () => plaque('ville') + forme('ville', 2.2, K.b) + mot('SORTIE', 15, '#fff', 57.6, { max: 52, cx: 37, esp: 20 }) + `<path d="M73 62 L83 45" stroke="#fff" stroke-width="5.4" fill="none"/><polygon points="88,36.4 86.6,52.6 74.2,45.2" fill="#fff"/>`
};

const META = {
  A13a: ['Endroit fréquenté par les enfants', 'danger'], A13b: ['Passage pour piétons', 'danger'], A15b: ['Passage d’animaux sauvages', 'danger'], A17: ['Feux tricolores', 'danger'], A21: ['Débouché de cyclistes', 'danger'], A4: ['Chaussée glissante', 'danger'], A7: ['Passage à niveau avec barrières', 'danger'], A8: ['Passage à niveau sans barrières', 'danger'],
  B3: ['Interdiction de dépasser', 'interdiction'], A24: ['Vent latéral', 'danger'], A16: ['Descente dangereuse', 'danger'], B26: ['Équipements spéciaux obligatoires (chaînes)', 'obligation'], B30: ['Zone 30', 'interdiction'], B58: ['Loi montagne : équipements d’hiver obligatoires', 'interdiction'], B59: ['Fin de zone loi montagne', 'fin'], B52: ['Zone de rencontre', 'indication'], B54: ['Aire piétonne', 'indication'], B56: ['Zone à faibles émissions', 'interdiction'], B51: ['Fin de zone 30', 'fin'], C107: ['Autoroute', 'indication', null, 'C207'], C108: ['Fin d’autoroute', 'indication', null, 'C208'],
  A14: ['Autres dangers', 'danger'], A1a: ['Virage à droite', 'danger'], A3: ['Chaussée rétrécie', 'danger'], A3b: ['Chaussée rétrécie par la gauche', 'danger'], A2b: ['Dos-d’âne', 'danger'],
  AK14: ['Danger temporaire', 'temporaire', 'danger'], AK5: ['Travaux', 'temporaire', 'danger'],
  AB1: ['Priorité à droite', 'danger'], AB2: ['Priorité ponctuelle', 'priorite'], AB25: ['Carrefour giratoire', 'danger'],
  B0: ['Circulation interdite', 'interdiction'], B1: ['Sens interdit', 'interdiction'], B14: [v => `Limitation à ${v || 50}`, 'interdiction'],
  B2a: ['Interdit de tourner à gauche', 'interdiction'], B6a1: ['Stationnement interdit', 'interdiction'], B6d: ['Arrêt et stationnement interdits', 'interdiction'],
  B211: ['Tourner à droite', 'obligation', null, 'B21c1'], B21a1: ['Contourner par la droite', 'obligation'], B22a: ['Piste cyclable obligatoire', 'obligation'],
  B40: ['Fin de piste cyclable', 'fin'], B33: [v => `Fin de limitation à ${v || 50}`, 'fin'], B31: ['Fin des interdictions', 'fin'],
  B15: ['Laisse passer ceux d’en face', 'interdiction'], C18: ['Tu passes en premier', 'indication'], B6a2: ['Stationnement interdit du 1er au 15', 'interdiction'], B6a3: ['Stationnement interdit du 16 à la fin du mois', 'interdiction'],
  B6b3: ['Zone bleue : disque obligatoire', 'interdiction'], C118: ['Voie réservée', 'indication'], M: ['Panonceau', 'indication'],
  X_DBLEU: ['Direction par l’autoroute', 'indication', null, '04'], X_DVERT: ['Direction d’une grande ville', 'indication', null, '05'], X_DBLANC: ['Direction locale', 'indication', null, '06'], X_DJAUNE: ['Déviation', 'temporaire', null, '07'], X_PAN1: ['Dans 150 mètres', 'danger', null, '08'], X_PAN2: ['Pendant 150 mètres', 'danger', null, '09'],
  C12: ['Sens unique', 'indication'], C20a: ['Passage piétons', 'indication'], C1a: ['Parking', 'indication'], C24a: ['Double sens cyclable', 'indication'],
  EB10: ['Entrée d’agglomération', 'localisation'], EB20: ['Sortie d’agglomération', 'localisation'],
  AB3a: ['Cédez le passage', 'priorite'], AB4: ['Stop', 'priorite'], AB6: ['Route prioritaire', 'priorite'], AB7: ['Fin de route prioritaire', 'fin', null, null, 'priorite'],
  X_FORME: ['Forme', 'fin', null, '01'], X_COULEUR: ['Couleur', 'interdiction', null, '02'], X_SORTIE: ['Sortie d’autoroute', 'indication', null, '03']
};

export const FAM = {
  danger: { n: 'Danger', c: '#FF3048', t: 'var(--rouge-t)', rule: 'triangle, bord rouge' },
  interdiction: { n: 'Interdiction', c: '#FF3048', t: 'var(--rouge-t)', rule: 'rond, bord rouge' },
  obligation: { n: 'Obligation', c: '#3D8BFF', t: 'var(--bleu-t)', rule: 'rond bleu' },
  indication: { n: 'Indication', c: '#3D8BFF', t: 'var(--bleu-t)', rule: 'carré bleu' },
  priorite: { n: 'Priorité', c: '#FFC629', t: '#A35A00', rule: 'forme unique' },
  fin: { n: 'Fin', c: '#DDE3EE', t: '#4A5878', rule: 'panneau barré' },
  temporaire: { n: 'Temporaire', c: '#FFC629', t: '#A35A00', rule: 'fond jaune' },
  localisation: { n: 'Localisation', c: '#FF3048', t: 'var(--rouge-t)', rule: 'rectangle blanc avec le nom de la ville' }
};

export const parse = id => { const i = String(id).indexOf(':'); return i < 0 ? [id, undefined] : [id.slice(0, i), id.slice(i + 1)]; };
export const isSign = id => !!DRAW[parse(id)[0]];
export function meta(id) {
  const [b, a] = parse(id); const m = META[b] || [b, 'danger'];
  return { id, base: b, code: m[3] || b, n: typeof m[0] === 'function' ? m[0](a) : m[0], f: m[1], reflex: m[2] || m[1], also: m[4] || null };
}
export const inner = id => { const [b, a] = parse(id); return DRAW[b] ? DRAW[b](a) : ''; };
export const sign = (id, attrs = '') => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" ${attrs} role="img" aria-label="${meta(id).n}">${inner(id)}</svg>`;
export const REFLEX_POOL = ['A14', 'A1a', 'A3', 'A2b', 'AK14', 'AK5', 'B0', 'B1', 'B14:50', 'B14:90', 'B2a', 'B6a1', 'B6d', 'B211', 'B21a1', 'B22a', 'C12', 'C20a', 'C1a', 'AB3a', 'AB4', 'AB6', 'B33', 'B31', 'B40', 'AB7'];

/* Panneaux composés du décodeur : GEN:forme:couleur */
export function genericInner(shape, style, non) {
  if (non) return `<g opacity=".28">${genericInner(shape, style)}</g><path d="M22 22 78 78M78 22 22 78" fill="none" stroke="#fff" stroke-width="17" stroke-linecap="round"/><path d="M22 22 78 78M78 22 22 78" fill="none" stroke="#D7263D" stroke-width="10" stroke-linecap="round"/>`;
  const M = { tri: [38, 78], cercle: [40, 64], carre: [54, 69], octo: [44, 66], triBas: [30, 50], losange: [36, 63] }[shape];
  const mark = c => txt('?', M[0], c, M[1]), nom = c => mot('VILLE', 19, c, 59.5, { esp: 24 });
  const T = {
    tri: { rouge: triUp() + mark(K.k), jaune: triUp(K.y) + mark(K.k), bleu: triUp(K.b, K.b) + mark('#fff'), barre: triUp() + `<g transform="translate(0 13)">${bars(K.k, 21, 8)}</g>` },
    cercle: { rouge: ring() + mark(K.k), bleu: disc() + mark('#fff'), jaune: disc(K.y) + mark(K.k), barre: endDisc() + bars() },
    carre: { rouge: rectRed() + nom(K.k), bleu: square() + mark('#fff'), jaune: square(K.y) + mark(K.k), barre: rectNoir() + nom(K.k) + barre(6.6, 70.4, 93.4, 29.6, 6) },
    octo: { rouge: octo() + mot('STOP', 35, '#fff', 67.6, { max: 79 }), bleu: octo(K.b) + mark('#fff'), jaune: octo(K.y) + mark(K.k), barre: octo(K.k) + `<polygon points="${pts(oct(45))}" fill="#fff"/>` + bars(K.k, 43, 12) },
    triBas: { rouge: triDown(), bleu: triDown(K.b, K.b), jaune: triDown(K.y), barre: triDown() + `<g transform="translate(0 -12)">${bars(K.k, 15, 7)}</g>` },
    losange: { rouge: losange(K.r) + `<polygon points="50,25 75,50 50,75 25,50" fill="#fff"/>` + mark(K.k), bleu: losange(K.b) + mark('#fff'), jaune: losange(), barre: losange() + bars(K.k, 37, 10.6) }
  };
  return T[shape][style];
}
/* la découpe de la plaque d'un panneau (nom dans CONTOURS) : le moteur 3D taille la tôle dessus */
const DECOUPE = { AB3a: 'triBas', AB4: 'octo', AB6: 'losange', AB7: 'losange', EB10: 'ville', EB20: 'ville', B30: 'zone', B51: 'zone', B56: 'zone', B58: 'zone', B59: 'zone', B52: 'carre', B54: 'carre', B6b3: 'zone', M: 'panonceau', X_DBLEU: 'direction', X_DVERT: 'direction', X_DBLANC: 'direction', X_DJAUNE: 'direction', X_FORME: 'rond', X_COULEUR: 'rond', X_SORTIE: 'ville' };
export function decoupe(id) {
  if (String(id).startsWith('GEN:')) { const [, f, c] = id.split(':'); return f === 'cercle' ? 'rond' : f === 'carre' && (c === 'rouge' || c === 'barre') ? 'ville' : f; }
  const b = parse(id)[0]; return DECOUPE[b] || (/^A/.test(b) ? 'tri' : /^C/.test(b) ? 'carre' : 'rond');
}
/* Fabrique utilisée par le moteur 3D pour créer les textures */
export function factory(id, px = 512) {
  const taille = `width="${px}" height="${px}"`;
  if (id.startsWith('GEN:')) { const [, sh, st, non] = id.split(':'); return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" ${taille}>${genericInner(sh, st, non)}</svg>`; }
  return sign(id, taille);
}
