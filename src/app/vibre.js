/* Pare-Brise — les vibrations. Quatre moteurs, un seul langage : grain (un cran), leger, moyen, lourd, cale (le moteur qui s'éteint), ok, ko.
   - natif   : l'app installée sur l'iPhone (Capacitor Haptics). Tout y est : force, rythme, texture.
   - vibreur : Android, sur le site (navigator.vibrate).
   - tic     : iPhone sur le site, jusqu'à iOS 26.4. Safari n'a pas de vibration ; il joue un petit coup sec quand un interrupteur bascule.
   - doigt   : iPhone sur le site, depuis iOS 26.5 : l'interrupteur ne répond plus qu'à un vrai doigt. Sur les pédales et le volant, un
               interrupteur invisible suit le doigt ; sur le levier, il est sous le bouton.
   Jamais une vibration qui dure sans raison : elle dit toujours quelque chose. */
import { attachDragSurface, requestDragTick } from '../vendor/vibration/drag.js';

const natif = () => { try { return window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.Haptics; } catch (e) { return null; } };
/* un clic simulé sur l'étiquette d'un interrupteur compte-t-il encore comme un vrai ? (WebKit d'avant mai 2026) */
function scriptMarche() { const l = document.createElement('label'), i = document.createElement('input'); i.type = 'checkbox'; l.append(i); let ok = false; i.addEventListener('click', e => { ok = e.isTrusted; e.preventDefault(); }); l.click(); return ok; }
let quoi = null;
export function moyen() {
  if (natif()) return 'natif'; if (quoi !== null) return quoi; if (typeof window === 'undefined') return '';
  if (window.__vibre) return (quoi = window.__vibre);   // les essais
  try { if (typeof navigator.vibrate === 'function') return (quoi = matchMedia('(pointer:coarse)').matches ? 'vibreur' : ''); const ios = navigator.maxTouchPoints > 0 && CSS.supports('-webkit-touch-callout', 'none') && 'switch' in HTMLInputElement.prototype; return (quoi = !ios ? '' : scriptMarche() ? 'tic' : 'doigt'); } catch (e) { return (quoi = ''); }
}

const Etat = { on: true };
export const vibreOn = () => Etat.on, poseVibre = v => { Etat.on = v; };
const inter = () => { const i = document.createElement('input'); i.type = 'checkbox'; i.setAttribute('switch', ''); i.tabIndex = -1; return i; };

/* ce que chaque mot veut dire pour chaque moteur */
const NATIF = { grain: ['s'], leger: ['LIGHT'], moyen: ['MEDIUM'], lourd: ['HEAVY'], cale: ['HEAVY', 70, 'MEDIUM', 80, 'LIGHT'] };
const VIBREUR = { grain: 9, leger: 13, moyen: 22, lourd: 34, cale: [42, 46, 28, 58, 16], ok: [14, 70, 24], ko: [24, 55, 24, 55, 34] };
const TICS = { grain: [0], leger: [0], moyen: [0], lourd: [0, 34], cale: [0, 70, 160], ok: [0, 95], ko: [0, 75, 150] };
let etiquette = null, choisit = false;
const tic = () => { if (!etiquette) { etiquette = document.createElement('label'); etiquette.append(inter()); } etiquette.click(); };
const suite = (T, f) => T.forEach(t => (t ? setTimeout(f, t) : f()));

/* joue un mot. Rend vrai si quelque chose a pu partir. */
export function vibre(k = 'leger') {
  if (!Etat.on) return false; const m = moyen(); if (!m) return false; if (window.__vibres) window.__vibres.push(k);
  try {
    if (m === 'natif') {
      const H = natif(); if (k === 'ok' || k === 'ko') { H.notification({ type: k === 'ok' ? 'SUCCESS' : 'ERROR' }); return true; }
      let t = 0; for (const q of NATIF[k] || NATIF.leger) { if (typeof q === 'number') { t += q; continue; } const f = () => { if (q !== 's') H.impact({ style: q }); else { if (!choisit) { choisit = true; H.selectionStart(); } H.selectionChanged(); } }; if (t) setTimeout(f, t); else f(); } return true;
    }
    if (m === 'vibreur') return navigator.vibrate(VIBREUR[k] || VIBREUR.leger);
    const T = TICS[k] || TICS.leger, g = requestDragTick();   // un doigt glisse sur une pédale ou sur le volant : le coup part au prochain mouvement du doigt
    if (g !== null) { if (T.length > 1) suite(T.slice(1), requestDragTick); return g; }
    if (m === 'tic') { suite(T, tic); return true; }
  } catch (e) {}
  return false;
}
/* le doigt glisse là-dessus et sent les crans : seulement utile sur iPhone, dans le navigateur. Rend de quoi l'enlever. */
export function surface(el) { const m = moyen(); if (m !== 'tic' && m !== 'doigt') return null; try { return attachDragSurface(el); } catch (e) { return null; } }
/* un vrai toucher sur ce bouton donne un petit coup : l'interrupteur est sous le doigt, le bouton, lui, reçoit son clic comme avant */
export function touche(b) {
  if (moyen() !== 'doigt' || b.querySelector('.tic')) return; const l = document.createElement('label'), i = inter(); l.className = 'tic'; l.setAttribute('aria-hidden', 'true'); i.addEventListener('click', e => e.stopPropagation()); i.addEventListener('input', e => e.stopPropagation()); i.addEventListener('change', e => e.stopPropagation()); l.append(i); b.append(l);
}
/* l'ancien langage, partout dans l'app : haptic(), haptic('heavy'), haptic('ok'), haptic('ko') */
export const haptic = k => vibre(k === 'heavy' ? 'lourd' : k || 'leger');
