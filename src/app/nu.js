/* Les pièces de la mise en page nue : une ligne (un nom, une seule chose à droite), une ligne qui se déplie, un interrupteur. */
import { esc } from './util.js';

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
