/* « S'installer », sans l'écran : ce qu'on règle, de combien on peut se tromper, et le bilan (testé à part). L'écran est dans installer.js. */
export const REGLAGES = [
  { k: 'siege', nom: 'Siège', dit: 'Avance ton siège : glisse le doigt vers le haut.', aide: 'Bon quand tes poignets touchent le haut du volant.' },
  { k: 'm', nom: 'Milieu', dit: 'Tourne le rétro du milieu, pour voir toute la vitre arrière.', aide: 'Glisse le doigt : l’image suit.' },
  { k: 'g', nom: 'Gauche', dit: 'Rétro gauche : l’horizon au milieu, et un petit bout de ta voiture.', aide: 'Suis les deux lignes orange.' },
  { k: 'd', nom: 'Droite', dit: 'Rétro droit : pareil.', aide: 'L’horizon au milieu, un petit bout de ta voiture.' },
  { k: 'c', nom: 'Ceinture', dit: 'Ta ceinture : tire-la jusqu’à la boucle.', aide: 'Elle passe sur l’épaule, pas sur le cou.' }
];
/* de combien on peut se tromper : le siège en mètres, les rétros en radians (en travers, en hauteur) */
export const JUSTE = { siege: 0.04, m: [0.05, 0.026], g: [0.055, 0.06], d: [0.055, 0.06] };
/* où tout se trouve quand on monte : quelqu'un d'autre a conduit avant */
export const AVANT = { siege: 0.27, m: [0.17, -0.05], g: [-0.2, -0.13], d: [0.19, 0.12] };
export const BORNES = { siege: [-0.13, 0.34], m: [0.26, 0.09], g: [0.32, 0.24], d: [0.32, 0.24] }, GAIN = { m: [0.0019, 0.0021], g: [0.0034, 0.0034], d: [0.0034, 0.0034] };
export const ecart = (k, v) => (k === 'siege' ? Math.abs(v) / JUSTE.siege : Math.max(Math.abs(v[0]) / JUSTE[k][0], Math.abs(v[1]) / JUSTE[k][1]));
/* ce qui est bien réglé : une ligne par chose, comme à la fin des autres leçons. ordre : les réglages, dans l'ordre où il les a touchés */
export function bilanInstalle(v, ordre) {
  const l = [['Siège', ecart('siege', v.siege) <= 1], ['Rétro du milieu', ecart('m', v.m) <= 1], ['Rétros de côté', ecart('g', v.g) <= 1 && ecart('d', v.d) <= 1], ['Ceinture', !!v.c]];
  const iS = ordre.lastIndexOf('siege'), iR = ordre.findIndex(k => ['m', 'g', 'd'].includes(k)); if (iS >= 0 && iR >= 0 && iS > iR) l.push(['Dans l’ordre', false]);
  const rate = l.filter(x => !x[1]).length; return { lignes: l, etoiles: rate === 0 ? 3 : rate === 1 ? 2 : 1, ok: !!v.c && l[0][1] };
}
