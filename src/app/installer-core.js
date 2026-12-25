/* « S'installer », sans l'écran : ce qu'on règle, de combien on peut se tromper, et le bilan (testé à part). L'écran est dans installer.js. */
/* vrai : où ça se règle dans une vraie voiture ; dit une fois le réglage trouvé, pendant qu'on le regarde encore (Awa) */
export const REGLAGES = [
  { k: 'siege', nom: 'Siège', dit: 'Avance ton siège : glisse le doigt vers le haut.', aide: 'Tes poignets touchent le haut du volant.', vrai: 'la manette, sous le siège' },
  { k: 'm', nom: 'Milieu', dit: 'Tourne le rétro du milieu, pour voir toute la vitre arrière.', aide: 'Glisse le doigt : l’image suit.', vrai: 'à la main, sur le rétro' },
  { k: 'g', nom: 'Gauche', dit: 'Rétro gauche : le bout de la route au milieu, et un petit bout de ta voiture.', aide: 'Glisse l’image jusqu’aux pointillés.', vrai: 'souvent un bouton, sur ta portière' },
  { k: 'd', nom: 'Droite', dit: 'Rétro droit : pareil.', aide: 'Glisse l’image jusqu’aux pointillés.', vrai: 'le même bouton, côté droit' },
  { k: 'c', nom: 'Ceinture', dit: 'Ta ceinture : tire-la jusqu’à la boucle.', aide: 'Elle passe sur l’épaule, pas sur le cou.' }
];
/* de combien on peut se tromper : le siège en mètres, les rétros en radians (en travers, en hauteur) */
export const JUSTE = { siege: 0.04, m: [0.05, 0.026], g: [0.055, 0.06], d: [0.055, 0.06] };
/* où tout se trouve quand on monte : quelqu'un d'autre a conduit avant */
export const AVANT = { siege: 0.27, m: [0.17, -0.05], g: [-0.2, -0.13], d: [0.19, 0.12] };
export const BORNES = { siege: [-0.13, 0.34], m: [0.26, 0.09], g: [0.32, 0.24], d: [0.32, 0.24] }, GAIN = { m: [0.0019, 0.0021], g: [-0.0034, 0.0034], d: [-0.0034, 0.0034] };   // l'image suit le doigt, dans les trois rétros
export const ecart = (k, v) => (k === 'siege' ? Math.abs(v) / JUSTE.siege : Math.max(Math.abs(v[0]) / JUSTE[k][0], Math.abs(v[1]) / JUSTE[k][1]));
/* ce qui reste à faire, dit dans le sens du doigt : l'image suit le doigt, donc une image trop à droite se ramène à gauche */
export function conseil(k, v) {
  if (k === 'siege') return v > 0 ? 'trop loin' : 'trop près';
  const x = v[0] / GAIN[k][0], y = v[1] / GAIN[k][1], a = Math.abs(v[0]) / JUSTE[k][0], b = Math.abs(v[1]) / JUSTE[k][1], cote = x > 0 ? 'à gauche' : 'à droite', haut = y > 0 ? 'vers le haut' : 'vers le bas';
  return a > 1 && b > 1 ? `glisse ${cote} et ${haut}` : `glisse ${a >= b ? cote : haut}`;   // les deux d'un coup : Awa corrigeait un sens, et découvrait l'autre à l'essai d'après
}
/* le même conseil, pour les yeux : où va le doigt, [à droite, vers le bas], chacun -1, 0 ou 1 */
export function sens(k, v) {
  if (k === 'siege') return [0, -Math.sign(v)]; const x = v[0] / GAIN[k][0], y = v[1] / GAIN[k][1], a = Math.abs(v[0]) / JUSTE[k][0], b = Math.abs(v[1]) / JUSTE[k][1], deux = a > 1 && b > 1;
  return [deux || a >= b ? -Math.sign(x) : 0, deux || a < b ? -Math.sign(y) : 0];
}
/* pendant qu'on la guide : ce qui reste à faire, en une phrase */
export const encore = (k, v) => (k === 'siege' ? (v > 0 ? 'Encore : glisse vers le haut.' : 'Trop près : redescends un peu.') : conseil(k, v).replace(/^g/, 'Encore : g') + '.');
/* ce qui est bien réglé : une ligne par chose, et pour chaque erreur, le sens où corriger. ordre : les réglages, dans l'ordre où il les a touchés */
export function bilanInstalle(v, ordre) {
  const ligne = (k, nom) => { const ok = ecart(k, v[k]) <= 1; return ok ? [nom, true] : [nom, false, conseil(k, v[k]), sens(k, v[k])]; };
  const l = [ligne('siege', 'Siège'), ligne('m', 'Rétro du milieu'), ligne('g', 'Rétro gauche'), ligne('d', 'Rétro droit'), v.c ? ['Ceinture', true] : ['Ceinture', false, 'pas attachée']];
  const iS = ordre.lastIndexOf('siege'), iR = ordre.findIndex(k => ['m', 'g', 'd'].includes(k)); if (iS >= 0 && iR >= 0 && iS > iR) l.push(['Dans l’ordre', false, 'le siège avant les rétros']);
  const rate = l.filter(x => !x[1]).length - (!l[2][1] && !l[3][1] ? 1 : 0);   // les deux rétros de côté, c'est un seul geste
  return { lignes: l, etoiles: rate === 0 ? 3 : rate === 1 ? 2 : 1, ok: !!v.c && l[0][1], v };
}
