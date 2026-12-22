/* Bien lire les questions : les pièges de formulation, le lexique des mots du code, et la lecture facile
   (tout le texte un cran plus grand, et plus aéré, pour les lecteurs dys ou qui apprennent le français). */
import { $, $$, esc, fr, haptic, store, shuffle, tailleTexte } from './util.js';
import { COURSES, QUESTIONS, course } from './content.js';
import { courseState } from './progress.js';
import { LEXIQUE, LIRE, motDe } from './lexique.js';
import { openSheet } from './planning.js';
import { Sound } from './sound.js';
import { Voice, lire, taire } from './voice.js';

/* ---------- lecture facile ---------- */
export const lectureFacile = () => !!store.get('lf', false);
export function setLectureFacile(on) {
  store.set('lf', !!on);
  document.documentElement.classList.toggle('lf', !!on); tailleTexte();
  $$('[data-lf]').forEach(b => b.setAttribute('aria-checked', String(!!on)));
}
export function setupLire({ startSerie }) {
  document.documentElement.classList.toggle('lf', lectureFacile()); tailleTexte();
  $$('[data-lf]').forEach(b => b.setAttribute('aria-checked', String(lectureFacile())));
  document.addEventListener('click', e => {
    const lf = e.target.closest('[data-lf]');
    if (lf) { haptic(); Sound.ui('tick'); setLectureFacile(!lectureFacile()); return; }
    const dire = e.target.closest('[data-dire]');
    if (dire) { e.preventDefault(); haptic(); lire(dire.dataset.dire, true); return; }
    if (e.target.closest('[data-close]')) taire();
    const mot = e.target.closest('[data-lx]');
    if (mot) { e.preventDefault(); haptic(); Sound.ui('tap'); ouvrirMot(mot.dataset.lx); return; }
    const ent = e.target.closest('[data-multi]');
    if (ent) { haptic(); Sound.ui('tap'); startSerie(serieMulti()); }
  });
  document.addEventListener('keydown', e => { const m = (e.key === 'Enter' || e.key === ' ') && e.target.closest && e.target.closest('a[data-lx]'); if (m) { e.preventDefault(); m.click(); } });
  const f = $('#lxFiltre');
  if (f) f.addEventListener('input', () => renderLexique(f.value));
}

/* un petit haut-parleur : il lit le texte donné, même voix coupée (on l'a demandé) */
const HP = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9h3.6L12.5 5v14l-4.9-4H4Z"/><path d="M16 9a4.4 4.4 0 0 1 0 6M18.6 6.4a8 8 0 0 1 0 11.2"/></svg>';
export const ecouterHTML = (texte, label = 'Écouter') => `<button type="button" class="ec" data-dire="${esc(texte)}" aria-label="${esc(label)}">${HP}</button>`;

/* ---------- un mot, d'un toucher ---------- */
export function ouvrirMot(nom) {
  const l = LEXIQUE.find(x => x.mot === nom) || motDe(nom); if (!l) return;
  const c = l.cours && course(l.cours);
  openSheet(`<div class="bs-head"><h2>${esc(l.mot)}</h2></div><div class="lx-lu"><p class="lx-def">${fr(l.def)}</p>${ecouterHTML(l.def, 'Écouter la définition')}</div>
    <button class="btn" data-close>Compris</button>${c ? `<button class="lien" data-go="fiche" data-arg="${esc(c.id)}" data-close>Voir le cours</button>` : ''}`);
  if (Voice.on) lire(l.def);
}

/* ---------- les pièges de l'examen ---------- */
/* une série pour s'habituer aux questions à plusieurs réponses : toutes celles de la banque, plus quelques questions à une seule réponse */
export function serieMulti() {
  const all = [...QUESTIONS.values()].filter(q => q.type === 'qcm' && q.bonnes && q.choix && q.choix.length > 1);
  const multi = all.filter(q => q.bonnes.length > 1), seules = shuffle(all.filter(q => q.bonnes.length === 1)).slice(0, Math.max(4, 20 - multi.length));
  return { titre: 'Une ou plusieurs réponses', ids: shuffle(multi.concat(seules).map(q => q.id)).slice(0, 20), mode: 'entrainement', retour: 'pieges' };
}
const CHEV = '<svg class="rg-c" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 6 6 6-6 6"/></svg>';
/* une ligne : on la touche, elle s'ouvre sur place (une à la fois) et la voix lit, si elle est active */
const pliLu = (tete, corps, dit) => `<details class="pli" data-lit="${esc(dit)}"><summary class="rang">${tete}${CHEV}</summary><div class="pli-c">${corps}</div></details>`;
const coursLien = c => (c ? `<button class="lien" data-go="fiche" data-arg="${esc(c.id)}">Voir le cours</button>` : '');
function lierPlis(host) {
  $$('.pli', host).forEach(d => d.addEventListener('toggle', () => { if (!d.open) return; $$('.pli[open]', host).forEach(x => { if (x !== d) x.open = false; }); haptic(); if (Voice.on) lire(d.dataset.lit); }));
}
let voletPg = 'faux';
export function renderPieges() {
  $$('#pgSeg [data-pg]').forEach(b => { b.setAttribute('aria-checked', b.dataset.pg === voletPg); b.onclick = () => { haptic(); Sound.ui('tick'); voletPg = b.dataset.pg; renderPieges(); }; });
  $('#pgFaux').hidden = voletPg !== 'faux'; $('#pgLireB').hidden = voletPg !== 'lire';
  $('#pgLire').innerHTML = LIRE.map(([t, x]) => pliLu(`<b>${esc(t)}</b>`, `<p>${fr(x)}</p>${ecouterHTML(`${t} ${x}`)}`, `${t} ${x}`)).join('');
  const vus = COURSES.filter(c => c.piege && courseState(c.id).done), autres = COURSES.filter(c => c.piege && !courseState(c.id).done);
  $('#pgCartes').innerHTML = vus.concat(autres).map(c => pliLu(`<i class="rg-x" aria-hidden="true">✕</i><b><span class="vo">Faux : </span>${fr(c.piege[0])}</b>`, `<p>${fr(c.piege[1])}</p>${ecouterHTML(`${c.piege[0]} C’est faux. ${c.piege[1]}`)}${coursLien(c)}`, `${c.piege[0]} C’est faux. ${c.piege[1]}`)).join('');
  lierPlis($('#s-pieges'));
}

/* ---------- le lexique ---------- */
const sansAccent = s => String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
export function renderLexique(filtre = '') {
  const f = sansAccent(filtre.trim());
  const liste = LEXIQUE.filter(l => !f || sansAccent(l.mot).includes(f) || sansAccent(l.def).includes(f) || l.formes.some(x => sansAccent(x).includes(f)));
  $('#lxListe').innerHTML = liste.length ? liste.map(l => pliLu(`<b>${esc(l.mot)}</b>`, `<p>${fr(l.def)}</p>${ecouterHTML(`${l.mot}. ${l.def}`, `Écouter la définition de ${l.mot}`)}${coursLien(l.cours && course(l.cours))}`, `${l.mot}. ${l.def}`)).join('') : '<p class="note">Aucun mot trouvé.</p>';
  lierPlis($('#lxListe'));
}
