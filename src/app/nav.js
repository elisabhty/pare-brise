/* Navigation entre écrans : chaque écran déclare son monde 3D, son ambiance sonore et ses hooks. */
import { $, $$, wait, haptic, esc, fr } from './util.js';
import { has3D, Engine } from './world.js';
import { Sound } from './sound.js';

const screens = {};
let current = null;
export const register = (name, def) => { screens[name] = def; };
export const currentScreen = () => current;

/* n images réellement dessinées (et pas un minuteur : sur un téléphone occupé à compiler la 3D, un setTimeout peut attendre
   plusieurs secondes alors que l'image est déjà là) */
export const frames = (n = 2) => new Promise(res => { const step = k => requestAnimationFrame(() => (k <= 1 ? res() : step(k - 1))); step(n); });
/* le rideau est levé et l'image du nouvel écran est à l'écran : la voix peut partir */
export const settled = () => new Promise(res => { const step = k => requestAnimationFrame(() => { if ($('#curtain').classList.contains('on')) return step(2); if (k <= 1) res(); else step(k - 1); }); step(2); });
/* rideau sombre, avec le titre, seulement quand une séance commence (« les lumières s'éteignent »). Partout ailleurs, pas de
   rideau : la 3D passe d'un monde à l'autre en fondu enchaîné, et l'écran quitté s'efface sous le nouveau. Jamais de blanc. */
function slate(s) {
  const cur = $('#curtain'); cur.classList.toggle('dark', !!s);
  $('#curtainK').textContent = (s && s.k) || ''; $('#curtainT').textContent = (s && s.t) || ''; $('#curtainTxt').textContent = '';
}

export function syncRegion() {
  if (!has3D || !current) return;
  const def = screens[current] || {};
  if (def.reframe) { def.reframe(); return; }
  const el = def.region ? def.region() : $(`#s-${current} .view3d`);
  if (el && !el.hidden && el.offsetParent !== null) Engine.regionFromEl(el);
}

/* même chose, en glissant : une carte vient couvrir une partie de la 3D (ou la libère) */
export function glideRegion(ms, vif = false) {
  if (!has3D || !current) return;
  const def = screens[current] || {}, el = def.region ? def.region() : $(`#s-${current} .view3d`);
  if (el && !el.hidden && el.offsetParent !== null) Engine.glisse(el, ms, vif);
}

/* deux navigations coup sur coup (double toucher, téléphone lent) : seule la dernière aboutit. Sans cela, la première,
   qui attendait son rideau, reprenait la main après la seconde et ramenait l'élève sur le mauvais écran. */
let navTok = 0, enVol = 0, rideauOublie = false;
/* les anciens écrans « Examen » (questions) et « Exercices » (conduite 3D) sont les deux volets de « S'entraîner » */
const ALIAS = { examen: ['entrainer', 'questions'], exos: ['entrainer', 'conduite'] };
export async function show(name, opts = {}) {
  if (ALIAS[name]) { opts = Object.assign({ volet: ALIAS[name][1] }, opts); name = ALIAS[name][0]; }
  if (!screens[name]) name = 'salle';
  const tok = ++navTok;
  const prev = current, def = screens[name];
  if (prev === name && !opts.force) { def.enter && def.enter(prev, opts); return; }
  const worldChange = has3D && def.world && Engine.current !== def.world;
  const cur = $('#curtain');
  const rideau = worldChange && prev && !opts.noCurtain && (!!opts.slate || !Engine.xfade), fondu = (worldChange || (has3D && Engine.surPlateau && Engine.surPlateau())) && prev && !opts.noCurtain && !rideau;
  // l'image qu'on quitte est gardée avant que son écran ne range ses affaires (Plot, le poste de conduite…) : rien ne disparaît d'un coup
  if (fondu) Engine.xfade(480);
  if (prev && screens[prev].leave) screens[prev].leave(name);
  if (rideau) { slate(opts.slate); cur.classList.add('on'); enVol++; await wait(opts.slate ? 380 : 260); enVol--;
    // dépassée par une navigation plus récente : on s'arrête là ; si personne d'autre ne relèvera le rideau, on le relève
    if (tok !== navTok) { if (enVol) rideauOublie = true; else { await frames(2); if (!enVol) cur.classList.remove('on'); } return; } }
  current = name; rangeBandeau();
  passage(prev, name, !opts.noCurtain && !rideau);
  $$('.screen').forEach(s => s.classList.toggle('active', s.id === 's-' + name));
  $('#tabbar').classList.toggle('hide', !!def.noTab);
  const tab = (typeof def.tab === 'function' ? def.tab(prev) : def.tab) || name;
  $$('#tabbar button').forEach((b, i) => { if (b.dataset.go === tab) { b.setAttribute('aria-current', 'page'); $('#tabbar').style.setProperty('--i', i); } else b.removeAttribute('aria-current'); });
  try { history.replaceState(history.state, '', '#' + name); } catch (e) {}
  if (!opts.keepScroll) $('#s-' + name).scrollTop = 0;
  if (has3D && def.world) Engine.world(def.world);
  if (has3D) Engine.pause(!!def.still);
  if (def.enter) def.enter(prev, opts);
  Sound.ambience(def.amb === undefined ? null : def.amb);
  requestAnimationFrame(() => { syncRegion(); requestAnimationFrame(syncRegion); });
  if (tNav-- <= 0) rangeToast();
  try { document.dispatchEvent(new CustomEvent('pb:ecran', { detail: name })); } catch (e) {}
  // le rideau se lève dès que le nouveau monde a dessiné ses premières images (les shaders sont compilés)
  // (une navigation imbriquée, comme l'exercice qui se relance lui-même, ne doit pas laisser le rideau baissé : seule une
  // navigation encore en attente derrière son rideau le relèvera elle-même)
  if (rideau) { await frames(2); if (!enVol) { cur.classList.remove('on'); rideauOublie = false; } }
  else if (rideauOublie && tok === navTok) { rideauOublie = false; await frames(2); cur.classList.remove('on'); }
}

/* l'écran quitté reste visible un instant dessous, le nouveau arrive en fondu ; il glisse un peu si l'on avance ou si l'on revient */
const RANG = { salle: 0, planning: 1, parcours: 0, fiche: 1, entrainer: 0, pieges: 1, lexique: 1, decodeur: 1, conduire: 0, jourj: 0, nouveautes: 1, cours: 2, exo: 2, piste: 2, serie: 2, bienvenue: 0 };
function passage(de, vers, anime) {
  $$('.screen.sort, .screen.entre').forEach(e => e.classList.remove('sort', 'entre', 'avance', 'recule'));
  if (!anime || !de || de === vers) return;
  const a = $('#s-' + de), b = $('#s-' + vers), d = (RANG[vers] ?? 1) - (RANG[de] ?? 1); if (!a || !b) return;
  a.classList.add('sort'); b.classList.add('entre'); if (d) { a.classList.add(d > 0 ? 'avance' : 'recule'); b.classList.add(d > 0 ? 'avance' : 'recule'); }
  setTimeout(() => { a.classList.remove('sort', 'avance', 'recule'); b.classList.remove('entre', 'avance', 'recule'); }, 420);
}

export async function curtain(text, fn, s) {
  const cur = $('#curtain'); slate(s); if (!s) $('#curtainTxt').textContent = text || ''; cur.classList.add('on');
  await wait(450); await fn(); await frames(2);
  cur.classList.remove('on'); setTimeout(() => { if (!cur.classList.contains('on')) { $('#curtainTxt').textContent = ''; } }, 500);
}

/* un mot bref en haut de l'écran, qui reste d'un écran à l'autre (« Ta place est gardée ») ; avec un bouton, s'il y a de quoi
   revenir en arrière : gros, et affiché assez longtemps pour une main qui tremble ; il s'efface dès qu'on va ailleurs */
let tToast = 0, tNav = 0;
/* suit : le nombre de changements d'écran auxquels le message survit (1 : on quitte la pratique, il s'affiche sur l'écran d'arrivée) */
export function toast(t, ms = 1900, { bouton = '', fn = null, bas = false, suit = 0 } = {}) {
  const el = $('#gToast'); if (!el) return; tNav = suit;
  el.innerHTML = `<span>${fr(t)}</span>${bouton ? `<button type="button">${esc(bouton)}</button>` : ''}`; el.classList.toggle('act', !!bouton); el.classList.toggle('bas', bas);
  el.hidden = false; el.classList.remove('on'); void el.offsetWidth; el.classList.add('on');
  const b = $('button', el); if (b) b.addEventListener('click', () => { haptic(); Sound.ui('tap'); rangeToast(); if (fn) fn(); }, { once: true });
  clearTimeout(tToast); tToast = setTimeout(rangeToast, ms);
}
/* effacé pour de bon : un message invisible ne prend jamais les touchers de l'écran qu'il recouvrait */
export function rangeToast() { const el = $('#gToast'); if (!el) return; clearTimeout(tToast); el.classList.remove('on'); tToast = setTimeout(() => { if (!el.classList.contains('on')) { el.hidden = true; el.classList.remove('act'); } }, 320); }
/* un bandeau de félicitations : trois mots, il ne bloque rien ; il s'efface au toucher, en changeant d'écran, ou au bout de 6 secondes */
let tBandeau = 0;
export function bandeau({ titre, texte = '', image = '', action = null }) {
  const el = $('#gBandeau'); if (!el) return;
  el.innerHTML = `${image ? `<span class="bd-i">${image}</span>` : ''}<span class="bd-t"><b>${fr(titre)}</b>${texte ? `<span>${fr(texte)}</span>` : ''}</span>${action ? `<button type="button" class="bd-a">${esc(action.label)}</button>` : ''}`;
  el.hidden = false; el.classList.remove('on'); void el.offsetWidth; el.classList.add('on'); clearTimeout(tBandeau);
  const range = () => { el.classList.remove('on'); document.removeEventListener('pointerdown', dehors, true); tBandeau = setTimeout(() => { if (!el.classList.contains('on')) el.hidden = true; }, 420); };
  const dehors = e => { if (!el.contains(e.target)) range(); };
  el.onclick = () => { range(); if (action && action.fn) action.fn(); };
  setTimeout(() => { if (el.classList.contains('on')) document.addEventListener('pointerdown', dehors, true); }, 350);
  tBandeau = setTimeout(range, 6000);
}
export const messageEnCours = () => { const el = $('#gToast'); return !!el && el.classList.contains('on') && el.classList.contains('act'); };
export const rangeBandeau = () => { const el = $('#gBandeau'); if (el) el.classList.remove('on'); };
document.addEventListener('click', e => {
  const b = e.target.closest('[data-go]'); if (!b) return;
  haptic(); Sound.ui('tap');
  show(b.dataset.go, b.dataset.arg ? { arg: b.dataset.arg } : {});
});
window.addEventListener('resize', () => requestAnimationFrame(syncRegion));
document.addEventListener('scroll', e => { if (!(e.target.classList && e.target.classList.contains('active'))) return; syncRegion(); veille(); }, { capture: true, passive: true });
/* la 3D a défilé hors de l'écran : elle se met en veille (batterie), et reprend dès qu'on remonte */
function veille() {
  const def = screens[current] || {}; if (!has3D || def.world !== 'monde' || def.still) return;
  const v = $(`#s-${current} .view3d`); if (v) Engine.pause(v.getBoundingClientRect().bottom < 24);
}
