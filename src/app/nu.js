/* Les pièces de la mise en page nue : une ligne (un nom, une seule chose à droite), une ligne qui se déplie, un interrupteur. */
import { esc, calme } from './util.js';

/* les étoiles : gagnées en orange, les autres pâles. Le même dessin partout */
export const etoiles = n => (n ? `<i class="etl" aria-label="${n} étoile${n > 1 ? 's' : ''} sur 3">${'★'.repeat(n)}<s>${'★'.repeat(3 - n)}</s></i>` : '');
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
export const tete = (t, s = '') => `<div class="bs-head"><h2>${t.replace(/ ([?!:;»])/g, '&nbsp;$1')}</h2>${s ? `<p>${s}</p>` : ''}</div>`;
/* le bord bombé du tableau de bord : c'est aussi la jauge. Une ligne fine pour ce qui reste, une ligne épaisse pour ce qui est fait, et un
   point orange là où on en est ; le chiffre est toujours écrit à côté. */
const BORD = 20, courbe = t => [400 * t, BORD * (1 - t) * (1 - t) - 2 * (1 - t) * t * (BORD - 4) + BORD * t * t];
export const jauge = () => `<svg class="jauge" viewBox="0 0 400 ${BORD + 6}" preserveAspectRatio="none" aria-hidden="true"><path class="j-r" d="M0 ${BORD} Q200 ${-(BORD - 4)} 400 ${BORD}"/><path class="j-f"/></svg><i class="j-p" aria-hidden="true"></i>`;
/* la hauteur du bord à cet endroit (0 : aux bouts), pour y poser un repère */
export const surBord = t => (courbe(t)[1] - BORD).toFixed(1);
export const trace = (el, t0) => { const t = Math.max(0.055, Math.min(0.965, t0)); const s = el.querySelector('.jauge'), p = el.querySelector('.j-p'); if (!s) return; const [x, y] = courbe(t), xq = 200 * t, yq = BORD + (-(BORD - 4) - BORD) * t; s.querySelector('.j-f').setAttribute('d', t > 0 ? `M0 ${BORD} Q${xq.toFixed(1)} ${yq.toFixed(1)} ${x.toFixed(1)} ${y.toFixed(1)}` : ''); p.style.left = (t * 100).toFixed(2) + '%'; p.style.setProperty('--y', (y - BORD).toFixed(1) + 'px'); };
/* part : de 0 à 1, ou null (pas de jauge ici) ; de : d'où elle repart, pour la voir avancer */
export function poseJauge(el, part, { de = null, ms = 620, barre = null, zone = null } = {}) {
  if (!el) return; let s = el.querySelector(':scope>.jauge'); if (!s) { el.insertAdjacentHTML('afterbegin', jauge()); s = el.querySelector(':scope>.jauge'); }
  { const b = el.querySelector(':scope>.j-b'); if (b) b.remove(); if (barre) el.insertAdjacentHTML('afterbegin', `<i class="j-b" aria-hidden="true" style="left:${(barre.a * 100).toFixed(2)}%;top:${surBord(barre.a)}px"><b class="num">${barre.n}</b></i>`); }   // la barre à passer (35 sur 40)
  // le score probable : une bande claire sous la ligne, de « entre » à « et »
  { const z = el.querySelector(':scope>.jauge>.j-z'), s2 = el.querySelector(':scope>.jauge'); if (z) z.remove(); if (zone && s2) { const N = 14, p = Array.from({ length: N + 1 }, (_, k) => courbe(zone[0] + (zone[1] - zone[0]) * k / N).map(v => v.toFixed(1)).join(' ')); const e = document.createElementNS('http://www.w3.org/2000/svg', 'path'); e.setAttribute('class', 'j-z'); e.setAttribute('d', 'M' + p.join('L')); s2.insertBefore(e, s2.querySelector('.j-f')); } }
  { const k = el.querySelector(':scope>.j-ks'); if (k) k.remove(); el.classList.remove('perlee'); }
  el.classList.toggle('jaugee', part !== null && part !== undefined); if (part === null || part === undefined) return;
  const but = Math.max(0, Math.min(1, part)); el.classList.toggle('vide', but === 0 && !barre); const a = de === null ? (el._j ?? but) : de; el._j = but; cancelAnimationFrame(el._jr);
  if (Math.abs(a - but) < 0.004 || calme()) { trace(el, but); return; }
  const t0 = performance.now(), f = () => { const k = Math.min(1, (performance.now() - t0) / ms), e = 1 - Math.pow(1 - k, 3); trace(el, a + (but - a) * e); if (k < 1 && el.isConnected) el._jr = requestAnimationFrame(f); }; f();
}
/* le résultat d'une pratique : une perle par question, sur le bord bombé. Juste : elle se remplit, avec une note qui monte. Faux : elle reste
   creuse, et c'est un silence, jamais une fausse note. deja : celles qui étaient bonnes avant cette reprise. */
export function posePerles(el, oks, { ms = 90, deja = null, sonne = null } = {}) {
  poseJauge(el, null); el.classList.add('perlee'); const n = oks.length;
  el.insertAdjacentHTML('afterbegin', `<div class="j-ks${n > 20 ? ' fin' : ''}" aria-hidden="true">${oks.map((o, k) => { const t = 0.06 + 0.88 * (k + 0.5) / n; return `<i class="${ms ? '' : o ? 'on' : 'ko'}" style="left:${(t * 100).toFixed(2)}%;top:${surBord(t)}px"></i>`; }).join('')}</div>`);
  if (!ms) return; const P = [...el.querySelectorAll('.j-ks>i')]; let j = 0;
  P.forEach((p, k) => setTimeout(() => { if (!p.isConnected) return; p.className = oks[k] ? (deja && !deja[k] ? 'on neuve' : 'on') : 'ko'; if (sonne) sonne(oks[k], oks[k] ? j++ : j); }, 320 + k * ms));
}
/* une commande du tableau de bord : un rond, son dessin, un mot ; un chiffre s'il y en a un à connaître */
export const cmd = (nom, icone, { attr = '', n = '', fort = false, sous = '', note = 0 } = {}) => `<button class="cmd${fort ? ' fort' : ''}" ${attr}><i aria-hidden="true">${icone}${n !== '' ? `<em class="num">${esc(n)}</em>` : ''}</i><span>${esc(nom)}</span>${note ? `<small>${etoiles(note)}</small>` : sous ? `<small>${esc(sous)}</small>` : ''}</button>`;
/* un titre tient sur une ligne : il se serre un peu s'il le faut */
export function ajuste(t) { t.style.fontSize = ''; if (!t.offsetWidth || !t.classList.contains('une')) return; const p = parseFloat(getComputedStyle(t).fontSize), k = t.clientWidth / t.scrollWidth; if (k < 1) t.style.fontSize = `${Math.max(p * 0.7, p * k - 0.4).toFixed(1)}px`; }
