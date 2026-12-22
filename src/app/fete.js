/* La série de jours, en grand : une page à elle (le compteur, la semaine, le mois, le prochain palier), et sa fête, une fois par
   jour, quand la première activité est faite. Plot est là, en 3D, sur son plateau. */
import { $, $$, esc, store, haptic, calme, discret } from './util.js';
import { has3D, Engine } from './world.js';
import { Sound } from './sound.js';
import { syncRegion, bandeau } from './nav.js';
import { streak, best as record, activeToday, activeCount, joursActifs, jourPrevu, prochaine, FLAME } from './streak.js';
import { iso, today, addD, wd, JL } from './dates.js';

export const PALIERS = [3, 7, 14, 30, 60, 100, 200, 365];
const FLAMME = `<svg class="sr-fl" viewBox="0 0 64 80" aria-hidden="true"><defs><linearGradient id="srA" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFB02E"/><stop offset=".55" stop-color="#FF7A1A"/><stop offset="1" stop-color="#F2461F"/></linearGradient><linearGradient id="srB" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFF1B0"/><stop offset="1" stop-color="#FFC02E"/></linearGradient></defs><path class="a" fill="url(#srA)" d="M35 3c2 13-4 20-12 29C15 41 8 48 8 58c0 12 10 20 24 20s24-9 24-22c0-9-4-16-9-22 0 7-2 11-7 14 3-15-1-32-5-45Z"/><path class="b" fill="url(#srB)" d="M32 74c-8 0-14-5-14-13 0-8 7-12 12-19 2 6 5 9 9 11 1-3 1-6 0-9 5 5 8 10 8 16 0 9-6 14-15 14Z"/></svg>`;
const mois = d => { try { return new Intl.DateTimeFormat('fr-FR', { month: 'long', year: 'numeric' }).format(d); } catch (e) { return ''; } };

function semaine(set, fete) {
  const t = today(), lun = addD(t, -wd(t));
  return Array.from({ length: 7 }, (_, i) => { const d = addD(lun, i), k = iso(d), on = set.has(k), auj = k === iso(t); return `<li class="${on ? 'on' : ''}${auj ? ' auj' : ''}${auj && fete ? ' neuf' : ''}${d > t ? ' next' : ''}" style="--i:${i}"><i>${on ? '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round" d="m6 12.5 4 4 8-9"/></svg>' : ''}</i><span>${JL[i]}</span></li>`; }).join('');
}
function calendrier(set) {
  const t = today(), d1 = new Date(t.getFullYear(), t.getMonth(), 1), n = new Date(t.getFullYear(), t.getMonth() + 1, 0).getDate(), vide = wd(d1), jours = [];
  for (let j = 1; j <= n; j++) { const d = new Date(t.getFullYear(), t.getMonth(), j), on = set.has(iso(d)), av = on && j > 1 && set.has(iso(addD(d, -1))) && wd(d) > 0, ap = on && j < n && set.has(iso(addD(d, 1))) && wd(d) < 6; jours.push(`<li class="${[on ? 'on' : '', av ? 'av' : '', ap ? 'ap' : '', iso(d) === iso(t) ? 'auj' : '', d > t ? 'next' : ''].join(' ').trim()}"><span class="num">${j}</span></li>`); }
  return `<section class="sr-cal"><h3>${esc(mois(t))}</h3><ol class="sr-j" aria-hidden="true">${JL.map(l => `<li>${l}</li>`).join('')}</ol><ol class="sr-m">${'<li class="vide"></li>'.repeat(vide)}${jours.join('')}</ol></section>`;
}

let ouvert = false, enPause = false;
export function ouvrirSerie({ fete = false } = {}) {
  const ov = $('#serieOv'); if (!ov || ouvert) return; ouvert = true;
  const n = streak(), set = new Set(joursActifs()), fait = activeToday(), rec = record(), pal = PALIERS.find(p => p > n) || n + 1, k = n / pal, reste = pal - n, libre = !jourPrevu(), rdv = prochaine();
  const titre = fete ? (n > 1 ? 'Série prolongée' : 'C’est parti') : n ? (fait ? 'Série du jour assurée' : 'Garde ta série') : 'Lance ta série';
  const suite = rdv === 'demain' ? 'Reviens demain pour continuer.' : `Prochaine séance ${rdv} : tes jours de repos ne cassent pas ta série.`;
  const sous = fete ? (n > 1 ? 'Un peu, souvent : c’est comme ça qu’on retient.' : `Premier jour fait. ${suite}`) : fait ? suite : n ? (libre ? `Jour de repos aujourd’hui. ${suite}` : 'Une seule activité aujourd’hui suffit.') : 'Un cours, des questions ou une pratique suffit.';
  ov.className = 'sr' + (fete ? ' fete' : '') + (n ? ' hot' : ''); ov.hidden = false;
  ov.innerHTML = `<div class="sr-plot" id="srPlot">${has3D ? '' : FLAMME}</div>
    <button class="sr-x" aria-label="Fermer"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg></button>
    <div class="sr-carte"><div class="sr-tete">${FLAMME}<div class="sr-n" aria-label="${n} jour${n > 1 ? 's' : ''} de suite"><span class="num" id="srN">${fete ? Math.max(0, n - 1) : n}</span><small>jour${n > 1 ? 's' : ''} de suite</small></div></div>
      <h2 tabindex="-1">${titre}</h2><p>${sous}</p>
      <ol class="sr-sem" aria-label="Ta semaine">${semaine(set, fete)}</ol>
      <div class="sr-pal"><div><b>Prochain objectif : ${pal} jours</b><span>${reste === 1 ? (fait || libre ? rdv : 'aujourd’hui') : `encore ${reste} jours`}</span></div><i><b style="transform:scaleX(${fete ? Math.max(0, (n - 1) / pal) : k})"></b></i></div>
      ${fete ? '' : `<div class="sr-st"><div><b class="num">${rec}</b><span>record</span></div><div><b class="num">${activeCount()}</b><span>jour${activeCount() > 1 ? 's' : ''} actif${activeCount() > 1 ? 's' : ''}</span></div></div>${calendrier(set)}`}
      <button class="btn" data-ok>${fete ? 'Continuer' : 'Fermer'}</button></div>`;
  const app = $('#app'); app.classList.add('en-fete'); requestAnimationFrame(() => ov.classList.add('on'));
  if (has3D) { enPause = Engine.info().paused; Engine.pause(false); Engine.xfade(420); Engine.scenePlot(true); const P = Engine.plateau; P.ton(n ? 'fete' : 'calme'); P.cadre(1); P.plot.humeur(n && (fait || fete) ? 'content' : 'neutre'); Engine.regionFromEl($('#srPlot')); setTimeout(() => { P.plot.joue(fete ? 'joie' : 'coucou'); if (fete && !calme()) P.confettis(); }, 320); }
  if (fete) setTimeout(() => {
    const el = $('#srN'); if (!el) return; el.classList.add('roule'); setTimeout(() => { el.textContent = n; }, 170); haptic('ok'); Sound.ui('ok');
    const b = $('.sr-pal i b', ov); if (b) b.style.transform = `scaleX(${k})`;
  }, calme() ? 0 : 620);
  setTimeout(() => { const h = $('h2', ov); if (h) h.focus({ preventScroll: true }); }, 380);
  const fermer = () => { if (!ouvert) return; ouvert = false; haptic(); Sound.ui('tap'); ov.classList.remove('on'); app.classList.remove('en-fete'); if (has3D) { Engine.xfade(420); Engine.scenePlot(false); Engine.pause(enPause); syncRegion(); } setTimeout(() => { if (!ouvert) { ov.hidden = true; ov.innerHTML = ''; } }, 420); };
  $('[data-ok]', ov).addEventListener('click', fermer); $('.sr-x', ov).addEventListener('click', fermer);
}
/* une fois par jour, après la première activité, en bandeau ; deja = déjà fêtée autrement */
export function serieDuJour(deja = false) {
  const t = iso(today()); if (!activeToday() || store.get('serieFetee', null) === t) return;
  store.set('serieFetee', t); if (deja || discret()) return;
  const n = streak(); haptic('ok'); Sound.ui('ok');
  bandeau({ titre: n > 1 ? `${n} jours de suite` : 'Premier jour fait', texte: n > 1 ? 'Un peu, souvent : c’est comme ça qu’on retient.' : prochaine() === 'demain' ? 'Reviens demain pour continuer.' : `Prochaine séance ${prochaine()}.`, image: `<span class="bd-fl">${FLAME}</span>`, action: { label: 'Voir ma série', fn: () => ouvrirSerie() } });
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
