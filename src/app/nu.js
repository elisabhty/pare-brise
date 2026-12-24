/* Les pièces de la mise en page nue : une ligne (un nom, une seule chose à droite), une ligne qui se déplie, un interrupteur. */
import { esc, calme } from './util.js';

export const CHEV = '<svg class="rg-c" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 6 6 6-6 6"/></svg>';
export const COCHE = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5.5 12.5 4.2 4.2 8.8-9.4"/></svg>';
export const CROIX = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>';
export const HP = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9h3.6L12.5 5v14l-4.9-4H4Z"/><path d="M16 9a4.4 4.4 0 0 1 0 6M18.6 6.4a8 8 0 0 1 0 11.2"/></svg>';
/* une ligne qui mène quelque part */
export const rang = (nom, { droite = '', attr = '', icone = '', fort = false } = {}) => `<li><button class="rang" ${attr}>${icone ? `<i class="rg-i" aria-hidden="true">${icone}</i>` : ''}<b>${esc(nom)}</b>${droite !== '' ? `<span${fort ? ' class="fort"' : ''}>${esc(droite)}</span>` : ''}${CHEV}</button></li>`;
export const ligne = (nom, o) => rang(nom, o).replace(/^<li>|<\/li>$/g, '');
/* une ligne qui se déplie sur place */
export const pli = (nom, corps, { droite = '', ouvert = false } = {}) => `<details class="pli"${ouvert ? ' open' : ''}><summary class="rang"><b>${esc(nom)}</b>${droite !== '' ? `<span>${esc(droite)}</span>` : ''}${CHEV}</summary><div class="pli-c">${corps}</div></details>`;
/* le haut d'une feuille : un titre, et une phrase seulement si on en a besoin */
export const tete = (t, s = '') => `<div class="bs-head"><h2>${t}</h2>${s ? `<p>${s}</p>` : ''}</div>`;
/* le bord bombé du tableau de bord : c'est aussi la jauge. Une ligne fine pour ce qui reste, une ligne épaisse pour ce qui est fait, et un
   point orange là où on en est ; le chiffre est toujours écrit à côté. */
const BORD = 20, courbe = t => [400 * t, BORD * (1 - t) * (1 - t) - 2 * (1 - t) * t * (BORD - 4) + BORD * t * t];
export const jauge = () => `<svg class="jauge" viewBox="0 0 400 ${BORD + 6}" preserveAspectRatio="none" aria-hidden="true"><path class="j-r" d="M0 ${BORD} Q200 ${-(BORD - 4)} 400 ${BORD}"/><path class="j-f"/></svg><i class="j-p" aria-hidden="true"></i>`;
/* la hauteur du bord à cet endroit (0 : aux bouts), pour y poser un repère */
export const surBord = t => (courbe(t)[1] - BORD).toFixed(1);
export const trace = (el, t0) => { const t = Math.max(0.035, Math.min(0.965, t0)); const s = el.querySelector('.jauge'), p = el.querySelector('.j-p'); if (!s) return; const [x, y] = courbe(t), xq = 200 * t, yq = BORD + (-(BORD - 4) - BORD) * t; s.querySelector('.j-f').setAttribute('d', t > 0 ? `M0 ${BORD} Q${xq.toFixed(1)} ${yq.toFixed(1)} ${x.toFixed(1)} ${y.toFixed(1)}` : ''); p.style.left = (t * 100).toFixed(2) + '%'; p.style.setProperty('--y', (y - BORD).toFixed(1) + 'px'); };
/* part : de 0 à 1, ou null (pas de jauge ici) ; de : d'où elle repart, pour la voir avancer */
export function poseJauge(el, part, { de = null, ms = 620, barre = null } = {}) {
  if (!el) return; let s = el.querySelector(':scope>.jauge'); if (!s) { el.insertAdjacentHTML('afterbegin', jauge()); s = el.querySelector(':scope>.jauge'); }
  { const b = el.querySelector(':scope>.j-b'); if (b) b.remove(); if (barre) el.insertAdjacentHTML('afterbegin', `<i class="j-b" aria-hidden="true" style="left:${(barre.a * 100).toFixed(2)}%;top:${surBord(barre.a)}px"><b class="num">${barre.n}</b></i>`); }   // la barre à passer (35 sur 40)
  el.classList.toggle('jaugee', part !== null && part !== undefined); if (part === null || part === undefined) return;
  const but = Math.max(0, Math.min(1, part)), a = de === null ? (el._j ?? but) : de; el._j = but; cancelAnimationFrame(el._jr);
  if (Math.abs(a - but) < 0.004 || calme()) { trace(el, but); return; }
  const t0 = performance.now(), f = () => { const k = Math.min(1, (performance.now() - t0) / ms), e = 1 - Math.pow(1 - k, 3); trace(el, a + (but - a) * e); if (k < 1 && el.isConnected) el._jr = requestAnimationFrame(f); }; f();
}
/* une commande du tableau de bord : un rond, son dessin, un mot ; un chiffre s'il y en a un à connaître */
export const cmd = (nom, icone, { attr = '', n = '', fort = false, sous = '' } = {}) => `<button class="cmd${fort ? ' fort' : ''}" ${attr}><i aria-hidden="true">${icone}${n !== '' ? `<em class="num">${esc(n)}</em>` : ''}</i><span>${esc(nom)}</span>${sous ? `<small>${esc(sous)}</small>` : ''}</button>`;
