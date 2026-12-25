/* Profil : prénom (pour saluer), pseudo (ton nom dans la salle de code) et personnage (ton avatar).
   Premier lancement : trois pages (Plot → pour quoi tu viens → ton prénom), puis l'accueil. Le pseudo se crée tout seul, le personnage se
   choisit dans le profil, le rythme dans le planning. Le profil s'ouvre d'un appui sur l'avatar de l'accueil. */
import { $, $$, esc, store, haptic, discret, poseDiscret, but } from './util.js';
import { moyen, vibreOn, poseVibre } from './vibre.js';
import { register, syncRegion } from './nav.js';
import { MONDE, majMonde } from './parcours3d.js';
import { has3D, Engine } from './world.js';
import { Sound } from './sound.js';
import { Voice, lire, taire } from './voice.js';
import { plot } from './mascot.js';
import { COCHE, ligne, tete } from './nu.js';
import { poseBut } from './jourj.js';
import { neigePossible, poseNeige, quitteNeige, pageNeige } from './neige.js';
import { openSheet } from './planning.js';
import { activeToday } from './streak.js';
import { ICO } from './icones.js';
import { boite, poseBoite, boitesHTML, lierBoites, aideBoite } from './auvolant.js';
import { BOITES } from './lecons.js';

export const getProfil = () => store.get('profil', null);
const saveProfil = p => { store.set('profil', p); try { document.dispatchEvent(new CustomEvent('pb:profil')); } catch (e) {} };
export const salut = (h = new Date().getHours()) => (h >= 5 && h < 18 ? 'Bonjour' : 'Bonsoir');

/* ---------- pseudo ---------- */
export const pseudoForme = s => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/^@+/, '').replace(/\s+/g, '_').replace(/[^a-z0-9_.]/g, '').slice(0, 15);
export const pseudoOk = s => /^[a-z0-9][a-z0-9_.]{2,14}$/.test(s);
/* le pseudo se crée tout seul à partir du prénom */
export const pseudoAuto = prenom => { const v = pseudoForme(prenom).replace(/[._]/g, '').slice(0, 10); return pseudoForme((v.length > 1 ? v : 'eleve') + '_2027'); };

/* ---------- personnages ---------- */
export const PERSOS = [
  { id: 'lea', nom: 'cheveux longs bruns', skin: '#F3CFB3', hair: '#4A2B1D', style: 'long', top: '#3D7BFF', bg: ['#E6F0FF', '#B8D3FF'], acc: ['boucles'] },
  { id: 'sami', nom: 'cheveux bouclés, sweat orange', skin: '#A8714F', hair: '#1F1612', style: 'boucles', top: '#FF8A2A', bg: ['#FFF1E2', '#FFD1A3'], acc: ['sweat'] },
  { id: 'ines', nom: 'chignon', skin: '#E2AE8C', hair: '#2E1D16', style: 'chignon', top: '#FF5C8A', bg: ['#FFE9F1', '#FFC4D7'], acc: [] },
  { id: 'tom', nom: 'cheveux blonds, lunettes', skin: '#F7D8C3', hair: '#E0B25A', style: 'court', top: '#2FB574', bg: ['#E3F8EE', '#B3E9CC'], acc: ['lunettes'] },
  { id: 'maya', nom: 'couettes afro', skin: '#7B4A33', hair: '#1C1310', style: 'couettes', top: '#FFC93C', bg: ['#FFF8DD', '#FFE59A'], acc: [] },
  { id: 'hugo', nom: 'casquette rouge', skin: '#EDC3A4', hair: '#6B4630', style: 'casquette', top: '#1F3A8A', bg: ['#E7EDFF', '#C1CEF6'], acc: [], cap: '#E8443A' },
  { id: 'nora', nom: 'carré roux, taches de rousseur', skin: '#F8DCC8', hair: '#C4552F', style: 'carre', top: '#8B5CF6', bg: ['#F2EBFF', '#D7C6FF'], acc: ['taches'] },
  { id: 'malik', nom: 'cheveux courts, barbe', skin: '#B77A56', hair: '#241813', style: 'ras', top: '#14A3A3', bg: ['#E0F7F6', '#A9E4E1'], acc: ['barbe'] },
  { id: 'rose', nom: 'cheveux gris en chignon, lunettes', skin: '#F3D3BC', hair: '#B4BAC6', style: 'chignon', top: '#B4557E', bg: ['#FBEAF2', '#EFC6DA'], acc: ['lunettes', 'boucles'] },
  { id: 'andre', nom: 'cheveux gris courts, moustache', skin: '#E9BF9F', hair: '#A3AAB7', style: 'court', top: '#3E6B4F', bg: ['#E9F3EA', '#BFDCC4'], acc: ['moustache'] }
];
const shade = (hex, k) => {
  const n = parseInt(hex.slice(1), 16), c = [n >> 16, (n >> 8) & 255, n & 255].map(v => Math.max(0, Math.min(255, Math.round(k < 0 ? v * (1 + k) : v + (255 - v) * k))));
  return '#' + c.map(v => v.toString(16).padStart(2, '0')).join('');
};
let uid = 0;
export function persoSvg(id) {
  const p = PERSOS.find(x => x.id === id) || PERSOS[0], u = 'pp' + (++uid), s = p.skin, sd = shade(s, -0.16), h = p.hair, hl = shade(h, 0.3), acc = p.acc;
  const back = {
    long: `<path d="M33 52c-4 22-3 46 4 62h46c7-16 8-40 4-62z" fill="${h}"/>`,
    carre: `<path d="M33 50c-3 14-2 27 3 35h48c5-8 6-21 3-35z" fill="${h}"/>`,
    chignon: `<circle cx="60" cy="22" r="12.5" fill="${h}"/><path d="M50 26q10-5 20 0" stroke="${hl}" stroke-width="2" fill="none" opacity=".45"/>`,
    couettes: `<circle cx="31" cy="36" r="14" fill="${h}"/><circle cx="89" cy="36" r="14" fill="${h}"/><circle cx="27" cy="32" r="4" fill="${hl}" opacity=".25"/><circle cx="85" cy="32" r="4" fill="${hl}" opacity=".25"/>`
  }[p.style] || '';
  let curls = '';
  if (p.style === 'boucles') {
    for (let k = 0; k <= 12; k++) { const a = Math.PI * (1.02 + k / 12 * 0.96); curls += `<circle cx="${(60 + 25 * Math.cos(a)).toFixed(1)}" cy="${(52 + 25 * Math.sin(a)).toFixed(1)}" r="7.4" fill="${h}"/>`; }
    [[48, 30], [60, 27], [72, 30], [54, 35], [66, 35]].forEach(([x, y]) => { curls += `<circle cx="${x}" cy="${y}" r="7" fill="${h}"/>`; });
    curls += `<circle cx="52" cy="28" r="2.4" fill="${hl}" opacity=".35"/><circle cx="68" cy="30" r="2" fill="${hl}" opacity=".3"/>`;
  }
  const cap = p.cap || '#E8443A';
  const front = {
    long: `<path d="M35 54c-2-20 9-30 25-30s28 9 26 30c-5-9-13-15-24-15-11 0-20 6-27 15z" fill="${h}"/><path d="M58 26c-4 6-9 10-16 12" stroke="${hl}" stroke-width="2.2" fill="none" stroke-linecap="round" opacity=".45"/>`,
    carre: `<path d="M34 56c-3-22 9-32 26-32s29 10 26 32c-2-7-6-12-12-15l-6 6-8-6-8 6-6-5c-6 3-10 8-12 14z" fill="${h}"/><path d="M48 29q8-3 16 0" stroke="${hl}" stroke-width="2" fill="none" stroke-linecap="round" opacity=".45"/>`,
    chignon: `<path d="M36 51c-1-17 10-26 24-26s25 9 24 26c-5-8-14-12-24-12s-19 4-24 12z" fill="${h}"/>`,
    court: `<path d="M36 51c-2-18 10-27 24-27 15 0 26 9 24 27-4-7-8-10-13-11l-2 4-4-6c-8 0-18 3-29 13z" fill="${h}"/><path d="M52 28q8-3 16 1" stroke="${hl}" stroke-width="2.2" fill="none" stroke-linecap="round" opacity=".5"/>`,
    couettes: `<path d="M36 51c-1-17 10-26 24-26s25 9 24 26c-5-8-14-12-24-12s-19 4-24 12z" fill="${h}"/><path d="M60 26v12" stroke="${shade(h, 0.15)}" stroke-width="1.6"/>`,
    boucles: curls,
    ras: `<path d="M37 48c0-15 10-23 23-23s23 8 23 23c-6-5-14-7-23-7s-17 2-23 7z" fill="${h}"/>`,
    casquette: `<path d="M36 49c-1 6 0 10 2 13M84 49c1 6 0 10-2 13" stroke="${h}" stroke-width="4" stroke-linecap="round"/><path d="M35 48c0-15 11-24 25-24s25 9 25 24z" fill="${cap}"/><path d="M35 48c0-15 11-24 25-24" stroke="${shade(cap, 0.3)}" stroke-width="2" fill="none" opacity=".6"/><path d="M58 48c12-3 26-2 36 3-2 3-7 5-12 4-8-2-16-4-24-3z" fill="${shade(cap, -0.22)}"/><circle cx="60" cy="24.5" r="2.3" fill="${shade(cap, -0.3)}"/>`
  }[p.style] || '';
  const sweat = acc.includes('sweat') ? `<path d="M40 92c4 9 11 13 20 13s16-4 20-13" fill="none" stroke="${shade(p.top, -0.18)}" stroke-width="5" stroke-linecap="round"/><path d="M54 100v10M66 100v10" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity=".85"/>` : '';
  const barbe = acc.includes('barbe') ? `<path d="M37 58c0 17 9 29 23 29s23-12 23-29c-3 9-7 13-11 14-3-3-8-4-12-4s-9 1-12 4c-4-1-8-5-11-14z" fill="${h}"/>` : '';
  const moust = acc.includes('moustache') ? `<path d="M48.5 67.2q5.6-4.4 11.5-1 5.9-3.4 11.5 1-4 3.8-11.5 1.7-7.5 2.1-11.5-1.7Z" fill="${h}"/>` : '';
  const taches = acc.includes('taches') ? [[44, 63], [47.5, 65.5], [42, 66.5], [76, 63], [72.5, 65.5], [78, 66.5]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r=".95" fill="${shade(s, -0.4)}" opacity=".7"/>`).join('') : '';
  const lunettes = acc.includes('lunettes') ? `<g fill="rgba(255,255,255,.2)" stroke="#1E2433" stroke-width="2.1"><circle cx="51" cy="58" r="7"/><circle cx="69" cy="58" r="7"/></g><path d="M58 58h4M44 57l-7-2M76 57l7-2" stroke="#1E2433" stroke-width="2" stroke-linecap="round"/>` : '';
  const boucles = acc.includes('boucles') ? `<circle cx="36.5" cy="67" r="2.4" fill="#F5B83D"/><circle cx="83.5" cy="67" r="2.4" fill="#F5B83D"/>` : '';
  const brow = shade(h, h === '#E0B25A' ? -0.35 : -0.05);
  return `<svg viewBox="0 0 120 120" class="perso" role="img" aria-label="Personnage : ${esc(p.nom)}"><defs>
    <linearGradient id="${u}b" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${p.bg[0]}"/><stop offset="1" stop-color="${p.bg[1]}"/></linearGradient>
    <radialGradient id="${u}h" cx=".38" cy=".3" r=".8"><stop offset="0" stop-color="#fff" stop-opacity=".3"/><stop offset=".5" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".12"/></radialGradient>
    <linearGradient id="${u}t" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${shade(p.top, 0.12)}"/><stop offset="1" stop-color="${shade(p.top, -0.12)}"/></linearGradient>
    <clipPath id="${u}c"><circle cx="60" cy="60" r="60"/></clipPath></defs>
    <g clip-path="url(#${u}c)"><rect width="120" height="120" fill="url(#${u}b)"/>
    <circle cx="96" cy="22" r="26" fill="#fff" opacity=".25"/>
    ${back}
    <path d="M12 124c2-21 21-33 48-33s46 12 48 33z" fill="url(#${u}t)"/>
    <rect x="51" y="70" width="18" height="24" rx="8" fill="${sd}"/>
    <path d="M48 91q12 15 24 0z" fill="${sd}"/>${sweat}
    <ellipse cx="36.5" cy="58" rx="4.6" ry="6.2" fill="${s}"/><ellipse cx="83.5" cy="58" rx="4.6" ry="6.2" fill="${s}"/>
    <ellipse cx="60" cy="55" rx="24" ry="26.5" fill="${s}"/><ellipse cx="60" cy="55" rx="24" ry="26.5" fill="url(#${u}h)"/>
    ${barbe}${taches}
    <circle cx="45" cy="66" r="4.4" fill="#FF7A6B" opacity=".2"/><circle cx="75" cy="66" r="4.4" fill="#FF7A6B" opacity=".2"/>
    <ellipse cx="51" cy="58" rx="3.1" ry="3.8" fill="#1E2433"/><ellipse cx="69" cy="58" rx="3.1" ry="3.8" fill="#1E2433"/>
    <circle cx="52.2" cy="56.6" r="1.15" fill="#fff"/><circle cx="70.2" cy="56.6" r="1.15" fill="#fff"/>
    <path d="M46.5 50.6q4.5-2.8 9-.7M64.5 49.9q4.5-2.1 9 .7" stroke="${brow}" stroke-width="2.3" stroke-linecap="round" fill="none"/>
    <path d="M60 60q-2.6 4.8.8 5.8" stroke="${sd}" stroke-width="1.8" stroke-linecap="round" fill="none"/>
    <path d="M53 68.6q7 8.6 14 0z" fill="#7A2E2A"/><path d="M55.6 70.4q4.4 2.6 8.8 0z" fill="#fff" opacity=".92"/>
    ${moust}${front}${lunettes}${boucles}</g></svg>`;
}
export const avatarHTML = (id, cls = '') => `<span class="av ${cls}">${persoSvg(id)}</span>`;
/* le personnage choisi, ou l'initiale tant qu'il n'y en a pas */
export const moiHTML = (p, cls = '') => (p && p.perso ? avatarHTML(p.perso, cls) : `<b class="ini ${cls}">${p && p.prenom ? esc(p.prenom[0].toUpperCase()) : '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="12" cy="8.2" r="4.2"/><path d="M3.8 20.4c.6-4.4 4-6.9 8.2-6.9s7.600 2.5 8.2 6.900Z"/></svg>'}</b>`);

/* ---------- arrivée (premier lancement) ---------- */
/* deux panneaux sous la neige (neige.js), puis pour quoi il vient ; le prénom se demande plus tard, une fois qu'il a quelque chose à garder.
   Sans 3D : Plot dit bonjour, puis la même question. */
const STEPS = neigePossible() ? ['neige0', 'neige1', 'but', ...(has3D ? ['boite'] : [])] : ['bienvenue', 'but', ...(has3D ? ['boite'] : [])];
/* pour quoi tu es là : chacun a son parcours (l'accueil et « Mon examen » s'y adaptent) */
export const BUTS = [
  { id: 'code', t: 'Je prépare le code', ic: ICO.examen },
  ...(has3D ? [{ id: 'conduire', t: 'J’apprends à conduire', ic: ICO.volant }] : []),
  { id: 'rate', t: 'J’ai déjà raté le code', ic: ICO.refaire },
  { id: 'annule', t: 'Je repasse mon permis', ic: ICO.permis },
  { id: 'niveau', t: 'J’ai déjà le permis', ic: ICO.auto },
  { id: 'etranger', t: 'J’ai un permis étranger', ic: ICO.monde }
];
export const butsHTML = sel => `<ul class="rangs" role="radiogroup" aria-label="Pour quoi tu viens">${BUTS.map(b => `<li><button type="button" role="radio" class="rang but" data-but="${b.id}" aria-checked="${b.id === sel}"><span class="but-i">${b.ic}</span><b>${esc(b.t)}</b><i class="but-c">${COCHE}</i></button></li>`).join('')}</ul>`;
export function bindButs(root, onPick) { $$('[data-but]', root).forEach(b => b.addEventListener('click', () => { haptic(); Sound.ui('tick'); $$('[data-but]', root).forEach(x => x.setAttribute('aria-checked', x === b)); onPick(b.dataset.but); })); }
let step = 0, draft = null, onDone = () => {};
const goto = k => { step = k; paint(); };
/* la fenêtre 3D change de hauteur d'une étape à l'autre : Plot reste cadré pendant tout le mouvement */
let suivi = null;
function suisCadre() { if (suivi || !('ResizeObserver' in window)) return; suivi = new ResizeObserver(syncRegion); suivi.observe($('#v-bienv')); }
function paint() {
  const c = $('#obCard'), k = STEPS[step];
  if (k === 'but' && Engine && Engine.current === 'sim') { quitteNeige(); if (Engine.xfade) Engine.xfade(700); Engine.world('monde'); if (MONDE) { majMonde(); MONDE.net('salut'); } }   // la neige a fondu : la route est verte
  c.classList.remove('in'); void c.offsetWidth; c.classList.add('in');
  c.dataset.step = k; $('#s-bienvenue').dataset.step = k; $('#s-bienvenue').scrollTop = 0; suisCadre(); taire();
  if (MONDE && k === 'but') MONDE.plot.joue('montre');
  $('#obRetour').hidden = k !== 'boite' && (k !== 'but' || STEPS[0] !== 'bienvenue');
  const btn = (mot, fn) => { c.insertAdjacentHTML('beforeend', `<button class="btn" id="obGo">${mot}</button>`); $('#obGo').addEventListener('click', () => { haptic(); Sound.ui('tap'); fn(); }); };
  if (/^neige/.test(k)) pageNeige(c, +k.slice(5), () => goto(step + 1), store.get('lf', false) ? t => lire(t, true) : null);
  else if (k === 'bienvenue') {
    c.innerHTML = `${MONDE ? '' : `<div class="ob-hero">${plot({ size: 160, pose: 'coucou' })}</div>`}<h1 class="titre">Salut, moi c’est Plot</h1>`;
    btn('C’est parti', () => goto(1)); c.insertAdjacentHTML('beforeend', reglageHTML('lf'));
  } else if (k === 'boite') {
    // il apprendra aussi à conduire : les pédales et les leçons suivent sa boîte
    c.innerHTML = `<p class="sur">Pour apprendre à conduire</p><h1 class="titre">Auto ou manuelle&nbsp;?</h1>${boitesHTML(boite())}`;
    let vu = false; lierBoites(c, b => { if (vu) return; vu = true; if (b !== 'indecis') poseBoite(b); setTimeout(finish, 320); });
  } else {
    c.style.minHeight = ''; c.innerHTML = `${STEPS[0] === 'neige0' ? '<p class="sur">Deux panneaux lus sous la neige ✓</p>' : ''}<h1 class="titre">Tu viens pour quoi&nbsp;?</h1>${butsHTML(draft.but)}`;
    // toucher suffit : la ligne se coche, et l'accueil arrive
    let vu = false; bindButs(c, id => { draft.but = id; if (vu) return; vu = true; setTimeout(() => (STEPS[step + 1] ? goto(step + 1) : finish()), 320); });
  }
  // chaque page peut s'écouter ; avec la lecture facile, elle se lit toute seule
  if (step && store.get('lf', false)) setTimeout(() => { if (c.dataset.step === k) lireEtape(c); }, 420);
}
const lireEtape = c => { const t = $$('.titre, .rang>b, .xan span', c).map(x => x.textContent.trim()).filter(Boolean).map(x => (/[.!?:;,…]$/.test(x) ? x : x + '.')).join(' '); lire(t, true); };
function finish() {
  taire(); if (has3D && Engine.tiens) Engine.tiens(false); const p = getProfil() || {};
  saveProfil(Object.assign({}, p, { prenom: draft.prenom || '', pseudo: draft.pseudo || pseudoAuto(draft.prenom), but: draft.but || 'code', cree: Date.now() }));
  poseBut(draft.but || 'code'); Sound.ui('ok'); haptic('ok'); onDone();
}
export const persoGrid = sel => `<div class="pg-grid" role="radiogroup" aria-label="Personnages">${PERSOS.map((p, k) => `<button type="button" role="radio" class="pg-it" data-perso="${p.id}" aria-checked="${p.id === sel}" aria-label="Personnage : ${esc(p.nom)}" style="--i:${k}">${persoSvg(p.id)}</button>`).join('')}</div>`;
export function bindGrid(root, onPick) {
  $$('[data-perso]', root).forEach(b => b.addEventListener('click', () => { haptic(); Sound.ui('tick'); $$('[data-perso]', root).forEach(x => x.setAttribute('aria-checked', x === b)); onPick(b.dataset.perso); }));
}

/* ---------- réglages : la voix, les sons, la lecture facile ---------- */
const REGLAGES = {
  lf: ['Lecture facile', () => !!store.get('lf', false)],
  voix: ['Lire à voix haute', () => Voice.on],
  sons: ['Sons', () => Sound.on],
  vibre: ['Vibrations', () => vibreOn()],
  discret: ['Félicitations', () => !discret()]   // allumé : Plot fête ; on n'allume pas un bouton pour enlever quelque chose
};
export const reglageHTML = k => { const [t, on] = REGLAGES[k]; return `<button type="button" class="rang lf-row" role="switch" aria-checked="${on()}" ${k === 'lf' ? 'data-lf' : `data-reg="${k}"`}><b>${t}</b><i aria-hidden="true"></i></button>`; };
document.addEventListener('click', e => {
  const b = e.target.closest('[data-reg]'); if (!b) return; haptic(); Sound.init(); const k = b.dataset.reg, on = !REGLAGES[k][1]();
  if (k === 'voix') Voice.setOn(on); else if (k === 'discret') { store.set('discret', !on); poseDiscret(); } else if (k === 'vibre') { store.set('vibre', on); poseVibre(on); haptic('heavy'); } else { Sound.setOn(on); try { document.dispatchEvent(new CustomEvent('pb:voix')); } catch (x) {} }
  $$(`[data-reg="${k}"]`).forEach(x => x.setAttribute('aria-checked', String(on))); Sound.ui('tick');
});
/* ---------- feuille « Mon profil » : qui je suis, pour quoi je viens, quatre interrupteurs. Tout s'applique aussitôt. ---------- */
export function openProfil(openSheet, after) {
  const p = Object.assign({ prenom: '', pseudo: '' }, getProfil() || {}), b = BUTS.find(x => x.id === but()) || BUTS[0], encore = () => { after && after(); openProfil(openSheet, after); };
  openSheet(`<div class="pf-moi" id="pfHead">${moiHTML(p, 'xxl')}<h2>${esc(p.prenom || 'Mon profil')}</h2><button class="lien" id="pfMod">Modifier</button></div>
    ${ligne('Mon objectif', { droite: b.t.replace(/^(Je |J’ai )/, x => x), attr: 'id="pfBut"' })}${has3D ? ligne('Ma boîte', { droite: boite() ? BOITES[boite()].replace('Boîte ', '').replace(/^./, x => x.toUpperCase()) : 'À choisir', attr: 'id="pfBoite"' }) : ''}${['lf', 'voix', 'sons', moyen() ? 'vibre' : '', 'discret'].filter(Boolean).map(reglageHTML).join('')}`, sh => {
    $('#pfMod', sh).addEventListener('click', () => { haptic(); Sound.ui('tap'); modifier(openSheet, encore); });
    if ($('#pfBoite', sh)) $('#pfBoite', sh).addEventListener('click', () => { haptic(); Sound.ui('tap'); aideBoite(encore); });
    $('#pfBut', sh).addEventListener('click', () => { haptic(); Sound.ui('tap');
      openSheet(`${tete('Mon objectif')}${butsHTML(but())}`, s2 => bindButs(s2, id => { if (id !== but()) { saveProfil(Object.assign({}, getProfil(), { but: id })); poseBut(id); } setTimeout(encore, 260); })); });
  });
}
/* le prénom, le pseudo, le personnage */
function modifier(openSheet, fini) {
  const p = Object.assign({ prenom: '', pseudo: '' }, getProfil() || {});
  openSheet(`${tete('Modifier')}<label class="rang"><b>Prénom</b><input id="pfPrenom" type="text" maxlength="24" autocomplete="given-name" autocapitalize="words" value="${esc(p.prenom)}"></label>
    <label class="rang"><b>Pseudo</b><input id="pfPseudo" type="text" maxlength="15" autocomplete="off" autocapitalize="none" autocorrect="off" spellcheck="false" value="${esc(p.pseudo)}"></label>
    <p class="rf-warn" id="pfPs2" aria-live="polite" hidden>3 à 15 caractères : lettres, chiffres, point ou tiret bas.</p>
    ${persoGrid(p.perso)}<button class="btn" id="pfSave">Enregistrer</button>`, sh => {
    const pr = $('#pfPrenom', sh), ps = $('#pfPseudo', sh), save = $('#pfSave', sh);
    const upd = () => { p.prenom = pr.value.trim().replace(/\s+/g, ' '); const v = pseudoForme(ps.value); if (ps.value !== v) ps.value = v; p.pseudo = v; save.disabled = !pseudoOk(v); $('#pfPs2', sh).hidden = !v || pseudoOk(v); };
    pr.addEventListener('input', upd); ps.addEventListener('input', upd); bindGrid(sh, id => { p.perso = id; });
    save.addEventListener('click', () => { haptic('ok'); Sound.ui('ok'); saveProfil(Object.assign({}, getProfil(), p)); fini(); });
  });
}

export function setupProfil({ done, enter }) {
  onDone = done;
  register('bienvenue', { world: MONDE ? 'monde' : 'salle', amb: 'salle', noTab: true, region: () => $('#v-bienv'),
    enter() { if (enter) enter(); draft = Object.assign({ prenom: '', pseudo: '', but: null }, getProfil() || {}); step = 0; if (STEPS[0] === 'neige0') poseNeige(); else if (MONDE) { majMonde(); MONDE.arriver(); } paint(); }, leave() { quitteNeige(); } });
  document.addEventListener('click', e => { if (e.target.closest('#obLf') && store.get('lf', false)) setTimeout(() => lireEtape($('#obCard')), 120); });
  document.addEventListener('pb:ecran', e => { if (e.detail === 'salle') setTimeout(demandePrenom, 1500); });
  $('#obRetour').addEventListener('click', () => { haptic(); Sound.ui('tap'); if (step) goto(step - 1); });
  $('#obEcoute').addEventListener('click', () => { haptic(); lireEtape($('#obCard')); });
}
/* le prénom, une seule fois, quand il a quelque chose à garder : après sa première activité */
function demandePrenom() {
  const p = getProfil(), ov = $('#sheetOv'); if (!p || p.prenom || store.get('prenomVu', false) || !activeToday() || !$('#s-salle.active') || (ov && !ov.hidden)) return; store.set('prenomVu', true);
  openSheet(`${tete('On garde ta place')}<input class="champ" id="prNom" type="text" maxlength="24" autocomplete="given-name" autocapitalize="words" enterkeyhint="done" placeholder="Ton prénom" aria-label="Ton prénom"><button class="btn" id="prOk" disabled>Enregistrer</button><button class="lien" data-close>Plus tard</button>`, (sh, close) => {
    const i = $('#prNom', sh), ok = $('#prOk', sh), v = () => i.value.trim().replace(/\s+/g, ' '); i.addEventListener('input', () => { ok.disabled = !v(); }); i.addEventListener('keydown', e => { if (e.key === 'Enter' && v()) { e.preventDefault(); ok.click(); } });
    ok.addEventListener('click', () => { haptic('ok'); Sound.ui('ok'); const q = getProfil(); saveProfil(Object.assign({}, q, { prenom: v(), pseudo: /^eleve/.test(q.pseudo || '') ? pseudoAuto(v()) : q.pseudo })); close(); });
  });
}
export const needsOnboarding = () => { const p = getProfil(); return !p || !(p.prenom || p.cree); };
