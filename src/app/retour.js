/* Revenir en arrière avec le geste de l'iPhone (Mehdi, d'une main dans le bus) ou le bouton Retour du navigateur : dans les deux cas,
   l'app fait ce que fait le bouton Retour de l'écran.
   - Un doigt part du bord gauche et glisse vers la droite. Dans l'app installée, iOS ne le fait pas pour une page web : on le fait ici.
   - Dans un navigateur, l'historique garde une seule entrée d'avance, reposée après chaque retour. Depuis l'accueil, on quitte vraiment. */
import { $, $$, haptic } from './util.js';
import { currentScreen, show } from './nav.js';

const la = e => (e && !e.hidden && e.getClientRects().length ? e : null);
const RETOURS = { fiche: '.fback', cours: '[aria-label="Quitter la séance"]', serie: '#sQuit', exo: '#xQuit' };
const RACINES = ['parcours', 'entrainer', 'jourj'];
/* ce qu'on touche pour revenir : la feuille ouverte d'abord, puis le bouton Retour de l'écran ; null sur l'accueil et à l'arrivée */
export function bouton() {
  const f = $('#sheetOv.on .bs-x'); if (f) return f;
  const n = currentScreen(), s = $('#s-' + n); if (!s || n === 'salle' || n === 'bienvenue') return null;
  const p = n === 'cours' && (la($('.on #chapClose')) || la($('.on #txtClose'))); if (p) return p;
  return la($(RETOURS[n] || '.pg-back', s));
}

/* ---------- le geste ---------- */
const SEUIL = 84;
let g = null;
function puce(k, y = null) {
  let p = $('#retourPuce');
  if (!p) { if (!k) return; p = document.createElement('span'); p.id = 'retourPuce'; p.setAttribute('aria-hidden', 'true'); p.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5 8 12l7 7"/></svg>'; $('#app').appendChild(p); }
  if (y !== null) p.style.top = y + 'px';
  p.style.setProperty('--k', k.toFixed(3)); p.classList.toggle('la', k > 0); p.classList.toggle('pret', k >= 1);
}
function fin(annule) { if (!g) return; const { b, pret, sur } = g; g = null; if (!sur) return; puce(0); if (pret && !annule) b.click(); }
function gestes() {
  const app = $('#app'), o = { passive: true, capture: true };
  document.addEventListener('touchstart', e => {
    g = null; const t = e.touches[0], r = app.getBoundingClientRect();
    if (e.touches.length !== 1 || t.clientX - r.left > 20) return;
    if ($('#s-exo.active.conduite') || $('#s-cours.active .explore, #s-cours.active.explore')) return;   // on conduit, ou on tourne autour de la scène
    const b = bouton(); if (b) g = { x: t.clientX, y: t.clientY, top: r.top, b, pret: false, sur: false };
  }, o);
  document.addEventListener('touchmove', e => {
    if (!g) return; const t = e.touches[0], dx = t.clientX - g.x, dy = Math.abs(t.clientY - g.y);
    if (!g.sur) { if (dy > 14 && dy > dx) { g = null; return; } if (dx < 10) return; g.sur = true; }
    const k = Math.max(0.02, Math.min(1, dx / SEUIL)); puce(k, t.clientY - g.top);
    if ((k >= 1) !== g.pret) { g.pret = k >= 1; if (g.pret) haptic(); }
  }, o);
  document.addEventListener('touchend', () => fin(false), o); document.addEventListener('touchcancel', () => fin(true), o);
}

/* ---------- le bouton Retour du navigateur ---------- */
let pose = false;
const adresse = () => '#' + (currentScreen() || 'salle');
function poser() { if (pose) return; pose = true; try { history.replaceState({ pb: 0 }, '', adresse()); history.pushState({ pb: 1 }, '', adresse()); } catch (e) {} }
function historique() {
  document.addEventListener('pointerdown', poser, true);   // au premier toucher : un navigateur ignore les entrées posées sans l'élève
  window.addEventListener('popstate', e => {
    if (!pose || !e.state || e.state.pb !== 0) return;
    const n = currentScreen(), b = bouton();
    if (!b && !RACINES.includes(n)) { pose = false; history.back(); return; }
    try { history.pushState({ pb: 1 }, '', adresse()); } catch (x) {}
    if (b) b.click(); else show('salle');
  });
}
export function setupRetour() { gestes(); historique(); }
