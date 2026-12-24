/* La série de jours : une page à elle. Plot sur son plateau, un grand nombre, la semaine en sept ronds, un bouton ; le mois se déplie.
   Une fois par jour, un bandeau la signale quand la première activité est faite. */
import { $, $$, store, haptic, calme, discret } from './util.js';
import { has3D, Engine } from './world.js';
import { Sound } from './sound.js';
import { syncRegion, bandeau } from './nav.js';
import { streak, best as record, activeToday, activeCount, joursActifs, jourPrevu, prochaine, FLAME } from './streak.js';
import { iso, today, addD, wd, JL } from './dates.js';
import { COCHE, CROIX, pli } from './nu.js';
import { todayInfo } from './planning.js';
import { toReview } from './progress.js';

const FLAMME = `<svg class="sr-fl" viewBox="0 0 64 80" aria-hidden="true"><defs><linearGradient id="srA" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFB02E"/><stop offset=".55" stop-color="#FF7A1A"/><stop offset="1" stop-color="#F2461F"/></linearGradient><linearGradient id="srB" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFF1B0"/><stop offset="1" stop-color="#FFC02E"/></linearGradient></defs><path class="a" fill="url(#srA)" d="M35 3c2 13-4 20-12 29C15 41 8 48 8 58c0 12 10 20 24 20s24-9 24-22c0-9-4-16-9-22 0 7-2 11-7 14 3-15-1-32-5-45Z"/><path class="b" fill="url(#srB)" d="M32 74c-8 0-14-5-14-13 0-8 7-12 12-19 2 6 5 9 9 11 1-3 1-6 0-9 5 5 8 10 8 16 0 9-6 14-15 14Z"/></svg>`;
const mois = d => { try { return new Intl.DateTimeFormat('fr-FR', { month: 'long', year: 'numeric' }).format(d); } catch (e) { return ''; } };

const cap = x => x[0].toUpperCase() + x.slice(1);
export function semaine(set) {
  const t = today(), lun = addD(t, -wd(t));
  return Array.from({ length: 7 }, (_, i) => { const d = addD(lun, i), k = iso(d), on = set.has(k), auj = k === iso(t); return `<li class="${on ? 'on' : ''}${auj ? ' auj' : ''}${d > t ? ' next' : ''}" style="--i:${i}"><i>${on ? COCHE : ''}</i><span>${JL[i]}</span></li>`; }).join('');
}
function calendrier(set) {
  const t = today(), d1 = new Date(t.getFullYear(), t.getMonth(), 1), n = new Date(t.getFullYear(), t.getMonth() + 1, 0).getDate(), vide = wd(d1), jours = [];
  for (let j = 1; j <= n; j++) { const d = new Date(t.getFullYear(), t.getMonth(), j), on = set.has(iso(d)), av = on && j > 1 && set.has(iso(addD(d, -1))) && wd(d) > 0, ap = on && j < n && set.has(iso(addD(d, 1))) && wd(d) < 6; jours.push(`<li class="${[on ? 'on' : '', av ? 'av' : '', ap ? 'ap' : '', iso(d) === iso(t) ? 'auj' : '', d > t ? 'next' : ''].join(' ').trim()}"><span class="num">${j}</span></li>`); }
  return `<section class="sr-cal"><ol class="sr-j" aria-hidden="true">${JL.map(l => `<li>${l}</li>`).join('')}</ol><ol class="sr-m">${'<li class="vide"></li>'.repeat(vide)}${jours.join('')}</ol></section>`;
}

let ouvert = false, enPause = false, surPl = false;
export function ouvrirSerie({ jouer = null } = {}) {
  const ov = $('#serieOv'); if (!ov || ouvert) return; ouvert = true;
  const nErr = toReview().length, n = streak(), set = new Set(joursActifs()), fait = activeToday(), rec = record(), libre = !jourPrevu() && !(todayInfo() || {}).s, rdv = prochaine();
  const mot = fait ? (rdv === 'demain' ? 'C’est fait. À demain !' : `C’est fait. À ${rdv.replace(/ \d.*$/, '')} !`) : !n ? '' : libre ? 'Repos aujourd’hui : elle est gardée.' : 'Une activité, et elle continue.';
  ov.className = 'sr' + (n ? ' hot' : ''); ov.hidden = false;
  ov.innerHTML = `<div class="sr-plot" id="srPlot">${has3D ? '' : FLAMME}</div>
    <button class="rond sr-x" aria-label="Fermer">${CROIX}</button>
    <div class="pied sr-carte"><div class="sr-n">${n ? FLAMME : ''}<h2 class="num" id="srN" tabindex="-1" aria-label="${n ? `${n} jour${n > 1 ? 's' : ''} de suite` : 'Lance ta série'}">${n || 'Lance ta série'}</h2>${n ? `<small aria-hidden="true">jour${n > 1 ? 's' : ''} de suite</small>` : ''}</div>
      <ol class="sr-sem" aria-label="Ma semaine">${semaine(set)}</ol>
      ${mot ? `<p class="note">${mot}</p>` : ''}
      ${fait || !jouer ? (nErr ? `<button class="btn" data-erreurs data-ok>Revoir ${nErr > 1 ? `mes ${nErr} erreurs` : 'mon erreur'}</button>` : '') : `<button class="${n && libre ? 'lien' : 'btn'}" data-ok>Faire 5 questions</button>`}
      ${activeCount() ? pli(cap(mois(today())), calendrier(set), { droite: rec > n ? `Record : ${rec}` : '' }) : ''}</div>`;
  const app = $('#app'); app.classList.add('en-fete'); requestAnimationFrame(() => ov.classList.add('on'));
  if (has3D) { surPl = Engine.surPlateau(); enPause = Engine.info().paused; Engine.pause(false); Engine.xfade(420); Engine.scenePlot(true); const P = Engine.plateau; P.ton(n ? 'fete' : 'calme'); P.cadre(1); P.plot.humeur(n && fait ? 'content' : 'neutre'); Engine.regionFromEl($('#srPlot')); setTimeout(() => P.plot.joue(fait ? 'joie' : 'coucou'), 320); }
  setTimeout(() => { const h = $('#srN', ov); if (h) h.focus({ preventScroll: true }); }, 380);
  const fermer = () => { if (!ouvert) return; ouvert = false; haptic(); Sound.ui('tap'); ov.classList.remove('on'); app.classList.remove('en-fete'); if (has3D) { Engine.xfade(420); Engine.scenePlot(surPl); Engine.pause(enPause); syncRegion(); } setTimeout(() => { if (!ouvert) { ov.hidden = true; ov.innerHTML = ''; } }, 420); };
  if ($('[data-ok]', ov)) $('[data-ok]', ov).addEventListener('click', () => { fermer(); if (!fait && jouer) jouer(); }); $('.sr-x', ov).addEventListener('click', fermer);
}
/* une fois par jour, après la première activité, en bandeau ; deja = déjà fêtée autrement */
let tQuitte = -1e9; if (typeof document !== 'undefined') document.addEventListener('pb:quitte', () => { tQuitte = performance.now(); });
export function serieDuJour(deja = false) {
  const t = iso(today()); if (!activeToday() || store.get('serieFetee', null) === t) return;
  store.set('serieFetee', t); if (deja || discret() || performance.now() - tQuitte < 9000) return;   // en quittant une pratique en route, la flamme qui s'allume suffit
  const n = streak(); haptic('ok'); Sound.ui('ok');
  bandeau({ titre: n > 1 ? `${n} jours de suite` : record() > 1 ? 'C’est reparti' : 'Premier jour fait', image: `<span class="bd-fl">${FLAME}</span>`, action: { label: 'Voir', fn: () => ouvrirSerie() } });
}
/* au premier lancement de cette version, la journée déjà faite n'est pas fêtée après coup */
export const amorceSerie = () => { if (store.get('serieFetee', null) === null) store.set('serieFetee', activeToday() ? iso(today()) : ''); };

/* un nombre qui monte jusqu'à sa valeur */
export function compte(el, fin, ms = 900) {
  if (!el) return; if (calme() || ms <= 0) { el.textContent = fin; return; }
  const t0 = performance.now(), f = () => { const k = Math.min(1, (performance.now() - t0) / ms), e = 1 - Math.pow(1 - k, 3); el.textContent = Math.round(fin * e); if (k < 1 && el.isConnected) requestAnimationFrame(f); }; f();
}
/* les étoiles arrivent une à une, chacune avec sa note */
export function etoiles(host, n) {
  $$('i', host).forEach((e, i) => { e.classList.remove('on'); if (i < n) setTimeout(() => { if (!e.isConnected) return; e.classList.add('on', 'pose'); haptic(); Sound.note(i); }, calme() ? 0 : 520 + i * 260); });
}
