/* L'heure de la leçon. Elle s'arrête avec la pause, et quand on quitte l'appli : les panneaux ne défilent plus dans le dos de l'élève.
   Elle sait aussi avancer d'un coup : pour revenir 5 secondes en arrière, la scène est rejouée en un éclair jusqu'à cet instant,
   et l'image retombe exactement sur ce que dit la voix. Tout ce qui suit la voix (scenes.js) prend l'heure ici, jamais ailleurs. */
import { temps, allure, vers } from '../engine/allure.js';
const vrai = () => performance.now();
let base = 0, depuis = vrai(), fige = false, reveil = 0, n = 0;
const file = new Map();
export const heure = () => (fige ? base : base + Math.max(0, temps(vrai()) - temps(depuis)));
function sonne() {
  const h = heure();
  [...file].filter(([, q]) => q.a <= h).sort((a, b) => a[1].a - b[1].a).forEach(([id, q]) => { if (file.delete(id)) try { q.f(); } catch (e) { console.error(e); } });
}
function arme() {
  clearTimeout(reveil); if (fige || !file.size) return;
  let a = Infinity; file.forEach(q => { a = Math.min(a, q.a); });
  const reste = Math.max(0, a - heure()); reveil = setTimeout(() => { sonne(); arme(); }, (reste ? Math.max(4, reste / Math.max(0.05, allure())) : 0) + Math.max(0, depuis - vrai()));
}
/* l'allure de la leçon : la 3D et l'heure ralentissent ensemble (voir allure.js) */
export function regle(v, ms = 0) { vers(v, ms); arme(); if (ms) setTimeout(arme, ms + 5); }
export const plusTard = (f, ms = 0) => { file.set(++n, { a: heure() + ms, f }); arme(); return n; };
export const attends = ms => new Promise(r => plusTard(r, ms));
export function arrete() { if (fige) return; base = heure(); fige = true; clearTimeout(reveil); }
/* « dans » : la voix reprend un peu avant, au début d'un mot ; l'heure attend qu'elle ait rattrapé l'image */
export function repart(dans = 0) { base = heure(); fige = false; depuis = vrai() + dans; arme(); }
/* avancer d'un coup, à l'arrêt : ce qui devait arriver entre-temps arrive, dans l'ordre */
export function saute(ms) { base += ms; sonne(); }
