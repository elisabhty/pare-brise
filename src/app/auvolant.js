/* ============================================================================================================
   CONDUIRE (décembre 2026). Elisa : « On peut apprendre à conduire ? Choisir mode auto ou manuel, apprendre à se garer en bataille… »
   Un espace à part : ici, aucune question. Chaque leçon se fait en trois fois : on regarde Plot, on le fait avec lui, un geste à la fois,
   puis tout seul. La boîte choisie à l'arrivée change les pédales, le levier et les phrases (lecons.js) ; la voiture est vraie
   (engine/conduite-core.js), la piste aussi (engine/piste.js).
   ============================================================================================================ */
import { $, $$, esc, fr, store, haptic, calme, wait } from './util.js';
import { vibre, touche } from './vibre.js';
import { toucher } from '../engine/ressenti.js';
import { register, show, currentScreen, glideRegion } from './nav.js';
import { has3D, Engine } from './world.js';
import { Sound } from './sound.js';
import { Voice, lire, taire } from './voice.js';
import { openSheet } from './planning.js';
import { cmd, poseJauge, tete, rang, COCHE, CROIX } from './nu.js';
import { markActive } from './streak.js';
import { ICO } from './icones.js';
import { commandes } from './commandes.js';
import { leconsDe, lecon, position, bilan, chemin, GROUPES, BOITES } from './lecons.js';
import { mecanique, plotFreine, prise, roule, coins, ecart, surTrottoir, AUTO } from '../engine/conduite-core.js';

/* ============================== la boîte ============================== */
const etat = () => store.get('conduite', null) || {};
const range = o => store.set('conduite', Object.assign({}, etat(), o));
export const boite = () => (BOITES[etat().boite] ? etat().boite : null);
export function poseBoite(b) { range({ boite: b }); try { document.dispatchEvent(new CustomEvent('pb:boite')); } catch (e) {} }
const LEVIER = { auto: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="7.6" y="3" width="8.8" height="18" rx="4.4"/><path d="M10.4 7.2h1.5a1.5 1.5 0 0 1 0 3h-1.5ZM10.4 7.2v5.2"/><circle cx="12" cy="16.8" r="1.7" fill="currentColor"/></svg>', manuelle: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 5v14M12 5v14M19 5v7M5 12h14"/><circle cx="5" cy="5" r="1.6" fill="currentColor"/></svg>', indecis: ICO.questions };
/* le même choix à l'arrivée, dans l'onglet et dans le profil */
export const boitesHTML = (sel, indecis = true) => `<ul class="rangs" role="radiogroup" aria-label="Ta boîte de vitesses">${[['auto', 'Boîte auto', '13 h de conduite minimum'], ['manuelle', 'Boîte manuelle', '20 h de conduite minimum'], ...(indecis ? [['indecis', 'Je ne sais pas', '']] : [])].map(([k, t, s]) => `<li><button type="button" role="radio" class="rang but bte" data-boite="${k}" aria-checked="${k === sel}"><span class="but-i">${LEVIER[k]}</span><b>${t}${s && indecis ? `<small>${fr(s)}</small>` : ''}</b><i class="but-c">${COCHE}</i></button></li>`).join('')}</ul>`;
export function lierBoites(root, fait) { $$('[data-boite]', root).forEach(b => b.addEventListener('click', () => { haptic(); Sound.ui('tick'); $$('[data-boite]', root).forEach(x => x.setAttribute('aria-checked', x === b)); fait(b.dataset.boite); })); }
/* laquelle choisir : trois phrases, pas un tableau */
export function aideBoite(fini) {
  openSheet(`${tete('Auto ou manuelle&nbsp;?')}<div class="pi-aideb"><p><b>Boîte auto.</b> ${fr('Pas d’embrayage, et tu ne cales jamais. 13 heures de conduite au minimum. Ton permis ne vaut que pour les autos.')}</p><p><b>Boîte manuelle.</b> ${fr('Plus long à apprendre : 20 heures au minimum. Ton permis vaut pour toutes les voitures.')}</p><p>${fr('Tu peux changer d’avis : 7 heures de formation suffisent pour passer de l’auto à la manuelle, sans repasser l’examen.')}</p></div>${boitesHTML(boite(), false)}`,
    sh => lierBoites(sh, b => { poseBoite(b); setTimeout(() => { $('[data-close]', sh).click(); fini && fini(); }, 260); }));
}

/* ============================== où il en est ============================== */
const cleDe = (m, id) => `${m}:${id}`, faits = () => etat().faits || {}, faitDe = (m, id) => faits()[cleDe(m, id)] || {};
function note(m, id, o) { const f = Object.assign({}, faits()), k = cleDe(m, id), a = f[k] || {}; f[k] = { avec: !!(a.avec || o.avec), etoiles: Math.max(a.etoiles || 0, o.etoiles || 0), t: Date.now() }; range({ faits: f }); }
const finie = (m, id) => (faitDe(m, id).etoiles || 0) >= 2;
export const suivante = (m, apres = null) => { const L = leconsDe(m), i = apres ? L.findIndex(l => l.id === apres) + 1 : 0; return [...L.slice(i), ...L.slice(0, i)].find(l => !finie(m, l.id)) || L[i % L.length]; };
const etoiles = n => (n ? `<i class="etl" aria-label="${n} étoile${n > 1 ? 's' : ''} sur 3">${'★'.repeat(n)}<s>${'★'.repeat(3 - n)}</s></i>` : '');

/* ============================== l'onglet ============================== */
let vitrineTok = 0, choisie = null;
const PISTE = () => (has3D ? Engine.get('piste') : null);
function rendre() {
  const m = boite(), pied = $('#s-conduire .pied'); pied.classList.toggle('choix', !m);
  if (!m) {
    poseJauge(pied, null); pied.innerHTML = `<p class="sur">Apprendre à conduire</p><h1 class="titre">Auto ou manuelle&nbsp;?</h1>${boitesHTML(null)}`;
    lierBoites(pied, b => setTimeout(() => { if (b === 'indecis') aideBoite(rendre); else { poseBoite(b); rendre(); } }, 260)); vitrine(lecon('bataille', 'auto')); return;
  }
  const L = leconsDe(m), l = L.find(x => x.id === (choisie || suivante(m).id)) || L[0], f = faitDe(m, l.id), n = L.filter(x => finie(m, x.id)).length, tout = n === L.length;
  pied.innerHTML = `<p class="sur">${esc(BOITES[m])} · ${L.indexOf(l) + 1} sur ${L.length}</p><h1 class="titre">${esc(l.nom)}</h1><button class="btn" id="piGo">${f.etoiles ? 'Refaire' : f.avec ? 'Continuer, tout seul' : 'Commencer'}</button><div class="cmds">${cmd('Leçons', ICO.liste, { attr: 'data-pi="liste"' })}${cmd(m === 'auto' ? 'Auto' : 'Manuelle', LEVIER[m], { attr: 'data-pi="boite" aria-label="Changer de boîte"' })}</div>`;
  poseJauge(pied, tout ? 1 : (L.indexOf(l)) / L.length);
  touche($('#piGo')); $('#piGo').addEventListener('click', () => { haptic(); Sound.init(); Sound.ui('tap'); Voice.unlock(); ouvrir(l.id, f.avec || f.etoiles ? 'seul' : 'regarde'); });
  $$('[data-pi]', pied).forEach(b => b.addEventListener('click', () => { haptic(); Sound.ui('tap'); (b.dataset.pi === 'liste' ? liste : () => aideBoite(() => { choisie = null; rendre(); }))(); }));
  vitrine(lecon(l.id, m));
}
function liste() {
  const m = boite(), L = leconsDe(m);
  openSheet(Object.entries(GROUPES).map(([g, t]) => `<div class="bs-head"><h2>${t}</h2></div><ul class="rangs">${L.filter(l => l.groupe === g).map(l => { const f = faitDe(m, l.id); return rang(l.nom, { droite: f.etoiles ? '§' : l.exam ? 'Examen' : '', attr: `data-le="${l.id}" data-close` }).replace(/<span>§<\/span>/, `<span>${etoiles(f.etoiles)}</span>`); }).join('')}</ul>`).join(''), sh => $$('[data-le]', sh).forEach(b => b.addEventListener('click', () => { haptic(); Sound.ui('tap'); choisie = b.dataset.le; rendre(); })));
}
/* derrière le titre, la voiture fait la manœuvre, en boucle et sans un mot */
function vitrine(L) {
  const W = PISTE(); if (!W || !L) return; const tok = ++vitrineTok; W.charger(L); const live = () => tok === vitrineTok && currentScreen() === 'conduire';
  if (calme()) { const g = L.gestes.find(x => x.k === 'va' && x.m < 0) || L.gestes.find(x => x.k === 'va'); if (g) { W.net(g.de); W.volant(g.vol); W.aide({ but: g.a }); } return; }
  (async () => {
    await wait(700);
    while (live()) {
      W.net(L.depart); W.volant(0);
      if (L.route) { let y = 0, t = 0; const v = L.id === 'cote' ? 1.6 : 4; await new Promise(r => { const off = W.onTick(dt => { t += dt; const q = Math.min(1, t / 1.2) * v; y += q * dt; W.pose2({ x: 1.75, y, a: 0 }, q, 0); if (!live() || y > (L.id === 'cote' ? 22 : 90)) { off(); r(); } }); }); }
      else for (const g of L.gestes) { if (!live()) return; if (g.k === 'vol') { await glisse(W, g.v, 650, live); } else if (g.k === 'va') { await parcours(W, g, 1.15, live); await wait(260); } }
      if (!live()) return; await wait(1600); if (live() && Engine.xfade) Engine.xfade(600);
    }
  })();
}
const glisse = (W, v, ms, live) => new Promise(r => { const a = W.volV || 0; let t = 0; const off = W.onTick(dt => { t += dt * 1000; const u = Math.min(1, t / ms), e = u * u * (3 - 2 * u); W.volV = a + (v - a) * e; W.volant(W.volV); if (u >= 1 || !live()) { off(); r(); } }); });
const parcours = (W, g, vm, live) => new Promise(r => { const M = Math.abs(g.m), s = Math.sign(g.m); let d = 0, v = 0; const off = W.onTick(dt => { v = Math.min(vm, v + 1.4 * dt, Math.sqrt(2 * 1.1 * Math.max(0, M - d)) + 0.03); d = Math.min(M, d + v * dt); W.pose2(roule(g.de, g.vol, s * d), s * v, g.vol); W.freine(M - d < 0.5); if (d >= M - 0.002 || !live()) { off(); r(); } }); });

/* ============================== la leçon ============================== */
let run = null;
const PEDALES = { auto: ['frein', 'gaz'], manuelle: ['emb', 'frein', 'gaz'] };
export function ouvrir(id, phase = 'regarde') { if (!has3D) return; choisie = id; show('piste', { lecon: id, phase, force: true }); }

function commence(id, phase) {
  arrete(); const m = boite() || 'auto', L = lecon(id, m) || lecon('demarrer', m), W = PISTE(), V = mecanique(m), S = { L, m, W, V, phase, i: -1, tok: 0, offs: [], J: null, pret: false }; run = S; choisie = L.id;
  S.main = toucher(); W.charger(L); Engine.passager && Engine.passager().net(); entete(S); pupitre(S);
  S.offs.push(W.onTick(dt => pas(S, dt))); Sound.moteur(true); S.yeux = 0; if (L.siege && phase !== 'regarde' && !etat().dehors) assoit(S, true); remet(S); ({ regarde, avec, seul })[phase](S);
}
function arrete() { const S = run; if (!S) return; run = null; S.tok++; S.offs.forEach(f => f()); if (S.C) S.C.jette(); taire(); Sound.moteur(false); if (S.W) { S.W.aide(null); S.W.retro(null); S.W.arret(null); S.W.tete(null); } if (Engine.passager) Engine.passager().net(); }
const vif = S => run === S;

/* ---------- l'écran ---------- */
const OEIL = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2.6 12S6 5.6 12 5.6 21.4 12 21.4 12 18 18.4 12 18.4 2.6 12 2.6 12Z"/><circle cx="12" cy="12" r="2.8"/></svg>';
const SIEGE = ICO.volant, AVION = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="7.5" y="3.5" width="9" height="17" rx="3.6"/><path d="M8 9.2h8M8.6 16h6.8"/></svg>';
function entete(S) {
  $('#piVue').innerHTML = SIEGE; $('#piVue').setAttribute('aria-label', 'Voir de ma place'); $('#piVue').setAttribute('aria-pressed', 'false'); S.vue = S.W.base; $('#s-piste').classList.remove('siege');
  $('#piOeil').innerHTML = `${OEIL}Regarder`; $('#piOeil').hidden = !!S.L.route || S.phase === 'regarde'; $('#piVue').hidden = false;
  const c = $('#piCompt'); c.hidden = !S.L.route; c.innerHTML = `<b class="num">0</b><span>km/h</span>${S.m === 'manuelle' ? '<i aria-hidden="true"><u></u></i>' : ''}`;
}
function pupitre(S) {
  const L = S.L, m = S.m, el = $('#piBord'); if (S.C) S.C.jette(); el.hidden = false; $('#piFin').hidden = true; $('#piHaut').hidden = false; $('#piPied').classList.remove('fini'); $('#piPied').style.minHeight = '';
  const conf = L.route ? { volant: false, pedales: PEDALES[m], levier: L.grille ? 'grille' : m === 'auto' ? ['P', 'R', 'N', 'D'] : ['1', 'N', '2'], fam: !!L.fam } : { volant: true, pedales: m === 'auto' ? (L.id === 'tourner' ? ['frein', 'gaz'] : ['frein']) : ['emb', 'frein'], levier: m === 'auto' ? ['P', 'R', 'N', 'D'] : ['1', 'N', 'R'] };
  S.C = commandes(el, conf, { passe: r => passe(S, r), fam: () => { S.V.fam = !S.V.fam; S.C.main2(S.V.fam); haptic('heavy'); Sound.ui('levier'); }, touche: k => { S.touche = k; } });
}
const dire = (S, t, { sur = null, aide = '', voix = true } = {}) => {
  const p = $('#piDit'), chg = p.textContent !== t; if (sur !== null) $('#piK').textContent = sur;
  if (chg) { p.innerHTML = fr(t); p.classList.remove('neuf'); void p.offsetWidth; p.classList.add('neuf'); } $('#piAide').textContent = aide;
  return voix && chg ? lire(t.replace(/2e /g, 'deuxième ')) : Promise.resolve(true);
};
const aide = (S, t) => { const e = $('#piAide'); if (e.textContent !== t) e.innerHTML = fr(t); };
/* un mot pressé (calé, trop près…) : il prend la place de la consigne, puis la rend */
async function alerte(S, t, ms = 2600) { const tok = S.al = (S.al || 0) + 1, p = $('#piDit'), avant = S.consigne || ''; p.innerHTML = fr(t); p.classList.add('al'); haptic('ko'); lire(t, false); await wait(ms); if (!vif(S) || tok !== S.al) return; p.classList.remove('al'); if (S.consigne || avant) p.innerHTML = fr(S.consigne || avant); }

/* ---------- la voiture, à chaque image ---------- */
function remet(S) {
  const { L, V, C, W } = S, e = L.etat; Object.assign(V, { rap: e.rap, emb: e.emb || 0, frein: e.frein, gaz: 0, fam: !!e.fam, v: e.v || 0, cale: false, recul: 0, pente: L.decor.pente ? Math.atan(L.decor.pente) : 0 }); V.w = e.v ? 230 : 89;
  S.P = { ...L.depart }; S.mur = 0; C.vol = 0; C.emb = V.emb; C.frein = V.frein; C.gaz = 0; C.lache(); C.maj(); C.rapport(V.rap); C.main2(V.fam); C.montre(null); C.zone(null); C.butVol(null); W.net(S.P); W.moteur(V); if (S.main) S.main.net(); W.volV = 0; W.volant(0); W.aide(null); W.arret(null); W.retro(null); W.freine(false);
}
/* les pieds de l'élève commandent la mécanique, ou l'inverse quand c'est Plot qui conduit */
const versV = S => { S.V.emb = S.C.emb; S.V.frein = S.C.frein; S.V.gaz = S.C.gaz; }, versC = S => { S.C.emb = S.V.emb; S.C.frein = S.V.frein; S.C.gaz = S.V.gaz; S.C.maj(); };
/* Plot appuie avec ses pédales : tout est au plancher, la voiture est tenue */
const tient = S => { plotFreine(S.V); S.C.lache(); versC(S); };
function passe(S, r) {
  const V = S.V, q = V.passe(r); if (!q) { S.C.rapport(V.rap); haptic('heavy'); Sound.ui('levier'); if (S.J && +r > S.J.rapMax) S.J.rapMax = +r; return true; }
  S.touche = 'lev'; alerte(S, q === 'arret' ? 'À l’arrêt seulement.' : q === 'frein' ? 'D’abord, le pied sur le frein.' : 'D’abord, l’embrayage à fond.', 1700); S.C.montre(q === 'emb' ? 'emb' : 'frein'); if (S.J) S.J.levier = true; return false;
}
function pas(S, dt) {
  if (!vif(S) || !S.V || !dt) return; const { V, C, W, L } = S, g = S.g; if (S.pilote) S.pilote(dt); else versV(S);
  if (S.gel) { V.v = 0; if (S.gel === 'tout') { V.frein = Math.max(V.frein, 0.7); } }
  const cale0 = V.cale; V.pas(dt); if (S.gel) V.v = 0;
  if (V.cale && !cale0) { Sound.ui('cale'); vibre('cale'); W.coup('cale'); if (S.J) S.J.cale = true; if (S.surCale) S.surCale(); }
  if (V.cale && V.emb > 0.9) { V.demarre(); Sound.ui('demarreur'); vibre('lourd'); if (S.surDepart) S.surDepart(); }
  if (S.J && V.choc > 6.2 && Math.abs(V.v) > 0.4) S.J.sec = true;
  const B = W.corps, prend = V.mode === 'manuelle' && V.rap !== 'N' ? prise(V.emb) : 0;
  Sound.regime(V.cale ? 0 : V.tours, V.gaz, B.tremble, W.devant); Sound.roule(V.kmh, V.frein, -B.a * Math.sign(V.v || 1), W.devant);
  const q = S.main.pas(dt, { v: V.v, a: B.a, prise: prend, w: V.w, cale: V.cale, tours: V.tours, manuelle: V.mode === 'manuelle', frein: V.frein, vol: C.vol, main: C.main || S.phase === 'regarde', tremble: B.tremble }); if (q) vibre(q);
  // où elle va
  if (g && g.k === 'va' && S.chemin) S.chemin(dt);
  else if (L.route) S.P.y += V.v * dt;
  else if (S.libre) S.libre(dt);
  else V.v = 0;
  W.pose2(S.P, V.v, C.vol); W.volV = C.vol; W.freine(V.frein > 0.1 && V.rap !== 'P');
  if (L.route) { const k = Math.round(Math.abs(V.kmh)); if (k !== S.kmh) { S.kmh = k; $('#piCompt b').textContent = k; } const u = $('#piCompt u'); if (u) { u.style.setProperty('--r', Math.min(1, V.tours / 5000).toFixed(3)); u.classList.toggle('haut', V.tours > 3300); } }
  if (S.suit) S.suit(dt); suitDesYeux(S, dt);
}
/* attendre qu'une chose soit vraie, un certain temps */
const jusqua = (S, f, tenue = 0, max = 1e9) => new Promise(r => { const tok = S.tok; let t = 0, T = 0; const off = S.W.onTick(dt => { if (!vif(S) || tok !== S.tok) { off(); r(false); return; } T += dt; t = f() ? t + dt : 0; if ((f() && t >= tenue) || T > max) { off(); r(true); } }); S.offs.push(off); });

/* ---------- regarder autour de soi ---------- */
async function tourneTete(S) {
  if (S.regarde) return; S.regarde = true; const W = S.W, avant = S.vue, r0 = S.retroVu; W.retro(null); if (Engine.xfade) Engine.xfade(260); W.vue('bord'); W.aide(null); S.gelTete = S.gel; S.gel = 'tout'; $('#piOeil').classList.add('on');
  const A = S.V.rap === 'R' || S.L.sens === 'R' ? [1.15, 2.95, 4.45] : [0.75, 0, -1.25];   // à gauche ; droit derrière (ou devant) ; l'angle mort à droite
  if (calme()) { W.tete(A[1]); await wait(1500); } else { W.tete(A[0]); await wait(620); for (let k = 0; k < 2; k++) { await tourneVers(S, A[k], A[k + 1], 760); await wait(560); } }
  if (!vif(S)) return; if (Engine.xfade) Engine.xfade(260); W.vue(avant); W.tete(avant === 'bord' && S.V.rap === 'R' ? 2.95 : null); S.retroVu = r0; W.retro(r0 || null); S.gel = S.gelTete; S.regarde = false; $('#piOeil').classList.remove('on'); if (S.J) S.J.regarde = true; S.vuTout = true; if (S.montreAide) S.montreAide();
}
const tourneVers = (S, a, b, ms) => new Promise(r => { let t = 0; const off = S.W.onTick(dt => { t += dt * 1000; const u = Math.min(1, t / ms), e = u * u * (3 - 2 * u); S.W.tete(a + (b - a) * e); if (u >= 1 || !vif(S)) { off(); r(); } }); });
/* de sa place, ou de dehors. Sur la route, on s'assoit au volant dès qu'on conduit ; pour se garer, on voit d'abord d'en haut. */
function assoit(S, bord) { S.vue = bord ? 'bord' : S.W.base; S.W.vue(S.vue); S.W.tete(bord && S.V.rap === 'R' ? 2.95 : null); $('#s-piste').classList.toggle('siege', bord); const b = $('#piVue'); b.innerHTML = bord ? AVION : SIEGE; b.setAttribute('aria-pressed', String(bord)); b.setAttribute('aria-label', bord ? 'Voir de dehors' : 'Voir de ma place'); }
/* ce qu'on longe à droite, on le suit des yeux, comme en vrai */
function suitDesYeux(S, dt) { if (S.vue !== 'bord' || S.regarde || !S.L.plotY) return; const dx = 4.35 - (S.P.x - 0.36), dy = S.L.plotY - (S.P.y + 1.4), an = Math.atan2(dx, dy), but = dy < 26 ? -Math.max(0, Math.min(1.42, an - 0.2 * Math.max(0, 1 - an / 1.2))) : 0; S.yeux = (S.yeux || 0) + (but - (S.yeux || 0)) * (1 - Math.exp(-dt * 5)); S.W.tete(Math.abs(S.yeux) < 0.004 ? null : S.yeux); }
const retro = (S, c) => { S.retroVu = c; if (!S.regarde) S.W.retro(c); };

/* ============================== 1. on regarde Plot ============================== */
const surDe = (S, i) => { const n = S.L.gestes.length; return `${S.phase === 'regarde' ? 'Regarde Plot' : 'Avec Plot'} · ${Math.min(i + 1, n)} sur ${n}`; };
/* un pied qui bouge doucement, comme on le montrerait */
function pied(S, cible, ms = 900) { const V = S.V, a = { emb: V.emb, frein: V.frein, gaz: V.gaz }; let t = 0; if (cible.fam !== undefined) { V.fam = cible.fam; S.C.main2(V.fam); Sound.ui('levier'); } S.pilote = dt => { t += dt * 1000; const u = Math.min(1, t / ms), e = u * u * (3 - 2 * u); for (const k of ['emb', 'frein', 'gaz']) if (cible[k] !== undefined && !(cible.puis && u >= 1)) V[k] = a[k] + (cible[k] - a[k]) * e; if (cible.puis && u >= 1) cible.puis(V); versC(S); }; }
const auPas = S => (S.m === 'auto' ? { frein: S.V.rap === 'D' && S.L.id === 'tourner' ? 0.05 : 0.17 } : { frein: 0, emb: S.V.rap === 'R' ? 0.53 : S.L.id === 'tourner' ? 0.45 : 0.5 });
/* la voiture suit exactement la ligne ; au repère, Plot freine */
function trajet(S, g) {
  const M = Math.abs(g.m), s = Math.sign(g.m), V = S.V; S.d = 0; S.arrive = false;
  S.chemin = dt => { if (S.arrive) { V.v = 0; return; } const reste = M - S.d, vmax = Math.sqrt(2 * 1.5 * Math.max(0, reste)) + 0.02; if (V.v * s < 0) V.v = 0; if (Math.abs(V.v) > vmax) { V.v = s * vmax; } S.d = Math.min(M, S.d + Math.abs(V.v) * dt); S.P = roule(g.de, g.vol, s * S.d); if (M - S.d < 0.006) { S.P = { ...g.a }; S.arrive = true; V.v = 0; } };
}
async function regarde(S) {
  const tok = ++S.tok, L = S.L, ok = () => vif(S) && S.tok === tok; S.C.libre = S.C.volLibre = false; $('#piBord').classList.add('demo'); passer(S, () => fin(S)); S.pilote = () => {};
  await wait(500);
  for (let i = 0; i < L.gestes.length; i++) {
    const g = L.gestes[i]; if (!ok()) return; S.g = g; S.i = i; poseJauge($('#piPied'), i / L.gestes.length);
    if (g.k === 'croise') { S.V.v = L.etat.v; S.pilote = () => { S.V.v = L.etat.v; S.V.w = 230; }; dire(S, g.dit, { sur: surDe(S, i) }); await jusqua(S, () => S.P.y >= g.jusqua); continue; }
    if (g.k === 'va') { S.W.aide({ trace: Math.sign(g.m), but: g.a, repere: g.repere }); retro(S, g.m < 0 ? g.retro || L.retro : null); }
    // dans l'élan (la voiture roule) : on parle en même temps ; à l'arrêt : on dit, puis on fait
    const roule2 = Math.abs(S.V.v) > 0.3, lu = dire(S, g.dit, { sur: surDe(S, i) }); if (!roule2) { await lu; await wait(180); } if (!ok()) return;
    if (g.k === 'rap') { S.C.montre('=' + g.r); await wait(520); if (S.m === 'auto') S.V.frein = 1; else S.V.emb = 1; versC(S); S.V.passe(g.r); S.C.rapport(S.V.rap); Sound.ui('levier'); await wait(560); S.C.montre(null); }
    else if (g.k === 'oeil') { S.C.montre(null); await tourneTete(S); }
    else if (g.k === 'vol') { S.W.aide({ trace: S.V.rap === 'R' ? -1 : 1 }); S.C.butVol(g.v); await tourneVol(S, g.v, 1100); S.C.butVol(null); await wait(420); }
    else if (g.k === 'va') { trajet(S, g); pied(S, auPas(S), S.m === 'auto' ? 700 : 1300); await jusqua(S, () => S.arrive, 0, 60); if (!ok()) return; S.pilote = () => {}; tient(S); S.chemin = null; await wait(700); S.W.aide(null); }
    else if (g.k === 'ped') { S.C.montre(g.vise); if (g.cible) S.suit = () => S.W.arret(S.V.frein > 0.15 && S.V.v > 0.3 ? S.P.y + AUTO.av + S.V.v ** 2 / (2 * Math.max(0.6, 9500 * S.V.frein ** 2 / 1150)) : null); pied(S, g.demo, g.demo.ms || 700); await jusqua(S, () => g.attend(S.V), g.tient || 0.25, 14); await wait(roule2 ? 150 : 450); S.C.montre(null); }
    if (!ok()) return;
  }
  S.suit = null; S.W.arret(null); poseJauge($('#piPied'), 1); await wait(900); if (ok()) fin(S);
}
const tourneVol = (S, v, ms) => new Promise(r => { const a = S.C.vol; let t = 0; const off = S.W.onTick(dt => { t += dt * 1000; const u = Math.min(1, t / ms), e = u * u * (3 - 2 * u); S.C.tourne(a + (v - a) * e); if (u >= 1 || !vif(S)) { off(); r(); } }); });
const passer = (S, f) => { const b = $('#piPasser'); b.hidden = !f; b.textContent = S.phase === 'regarde' ? 'Passer' : 'Recommencer'; b.onclick = f ? () => { haptic(); Sound.ui('tap'); f(); } : null; };

/* à 30, l'allure est tenue toute seule tant qu'on n'a touché aucune pédale */
async function croisiere(S, repere, avec) {
  const V = S.V, v = S.L.etat.v, libre = () => S.C.frein > 0.04 || S.C.emb > 0.04 || S.C.gaz > 0.04; S.pilote = () => { if (libre()) { S.pilote = null; versV(S); return; } V.v = v; V.w = 230; V.gaz = V.frein = 0; };
  await jusqua(S, () => !S.pilote || (avec ? repere() : false));
}

/* ============================== 2. avec Plot, un geste à la fois ============================== */
async function avec(S) {
  const tok = ++S.tok, L = S.L, ok = () => vif(S) && S.tok === tok; $('#piBord').classList.remove('demo'); S.pilote = null; passer(S, null); S.C.libre = true; S.C.volLibre = false; S.gel = L.route ? null : 'tout'; S.suit = null;
  let retour = null; S.surCale = () => { const k = L.gestes.slice(0, S.i + 1).map((x, n) => [x, n]).filter(([x]) => x.k === 'va' || (x.k === 'ped' && x.vise === 'emb' && x.demo.emb < 0.9 && x.demo.ms > 1500) || (L.id === 'cote' && x.vise === 'gaz')).map(q => q[1]); retour = k.length ? (L.id === 'cote' ? k[0] : k[k.length - 1]) : S.i; if (L.id === 'cote') { S.V.fam = true; S.C.main2(true); } alerte(S, 'Calé. Embrayage à fond, et remonte plus doucement.', 3200); S.C.montre('emb'); };
  for (let i = 0; i < L.gestes.length; i++) {
    const g = L.gestes[i]; if (!ok()) return; S.g = g; S.i = i; S.consigne = g.dit; S.touche = null; poseJauge($('#piPied'), i / L.gestes.length); aide(S, ''); S.C.zone(null); S.C.montre(null); S.C.butVol(null); $('#piDit').classList.remove('al');
    if (g.k === 'croise') { dire(S, g.dit, { sur: surDe(S, i) }); await croisiere(S, () => S.P.y >= g.jusqua, true); continue; }
    dire(S, g.dit, { sur: surDe(S, i) });
    if (g.k === 'rap') { S.C.montre('=' + g.r); await jusqua(S, () => S.V.rap === g.r); await wait(260); }
    else if (g.k === 'oeil') { S.vuTout = false; $('#piOeil').classList.add('vise'); await jusqua(S, () => S.vuTout); $('#piOeil').classList.remove('vise'); }
    else if (g.k === 'vol') { S.gel = 'tout'; S.C.volLibre = true; S.W.aide({ trace: S.V.rap === 'R' ? -1 : 1 }); S.C.montre('vol'); S.C.butVol(g.v); await jusqua(S, () => Math.abs(S.C.vol - g.v) < 0.012 && !S.C.main, 0.12); if (!ok()) return; S.C.volLibre = false; S.C.tourne(g.v); S.C.butVol(null); }
    else if (g.k === 'va') {
      S.montreAide = () => S.W.aide({ trace: Math.sign(g.m), but: g.a, repere: g.repere }); S.montreAide(); retro(S, g.m < 0 ? g.retro || L.retro : null); trajet(S, g); S.gel = null; let t = 0;
      S.suit = dt => { const V = S.V, bouge = Math.abs(V.v) > 0.12; t = bouge ? 0 : t + dt; const k = V.frein > 0.35 ? 'frein' : S.m === 'manuelle' && V.emb > 0.62 ? 'emb' : null; if (S.vk !== k) { S.vk = k; S.C.montre(k); S.C.zone(k === 'emb' ? 'emb' : k === 'frein' ? 'frein' : S.m === 'manuelle' ? 'emb' : 'frein', k === 'emb' || (!k && S.m === 'manuelle') ? [0.42, 0.62] : S.m === 'manuelle' ? [0, 0.06] : [0.04, 0.3]); } aide(S, V.cale ? '' : bouge || t < 1.1 ? '' : k === 'frein' ? 'Fais glisser le frein vers le haut.' : k === 'emb' ? 'Remonte l’embrayage doucement : à mi-course, elle avance.' : ''); };
      S.vk = undefined; await jusqua(S, () => S.arrive || retour !== null); if (!ok()) return; if (retour !== null) { /* calé en route : on repart de là où elle est */ retour = null; await jusqua(S, () => !S.V.cale); $('#piDit').classList.remove('al'); $('#piDit').innerHTML = fr(g.dit); await jusqua(S, () => S.arrive); if (!ok()) return; retour = null; }
      S.suit = null; tient(S); S.chemin = null; S.gel = 'tout'; S.montreAide = null; S.W.aide(null);
    } else if (g.k === 'ped') {
      const D = g.demo; S.C.montre(g.vise); if (D[g.vise] !== undefined && typeof D[g.vise] === 'number') S.C.zone(g.vise, g.vise === 'emb' && D.emb > 0.1 && D.emb < 0.9 ? [D.emb - 0.1, D.emb + 0.12] : g.vise === 'frein' && D.frein > 0.1 && D.frein < 0.9 ? [D.frein - 0.12, D.frein + 0.12] : null);
      if (g.cible) S.suit = () => S.W.arret(S.V.frein > 0.12 && S.V.v > 0.3 ? S.P.y + AUTO.av + S.V.v ** 2 / (2 * Math.max(0.6, 9500 * S.V.frein ** 2 / 1150)) : null);
      const recule = () => L.id === 'cote' && S.V.recul > 0.7; await jusqua(S, () => (g.attend(S.V) && !S.V.cale) || retour !== null || recule(), g.tient || 0); if (!ok()) return;
      if (recule()) { tient(S); S.V.v = 0; S.V.recul = 0; await alerte(S, 'Elle recule. On recommence.', 2200); if (!ok()) return; return avecDeNouveau(S); }
      if (retour !== null) { await jusqua(S, () => !S.V.cale); if (!ok()) return; i = retour - 1; retour = null; continue; }
    }
    if (!ok()) return; haptic(); Sound.ui('tick');
  }
  S.suit = null; S.W.arret(null); S.C.montre(null); S.C.zone(null); aide(S, ''); poseJauge($('#piPied'), 1);
  // l'arrêt pile : on recommence tant que le poteau n'est pas entre l'avant et l'arrière
  if (L.plotY && !position(L, S.P).dans) { await alerte(S, position(L, S.P).court ? 'Un peu court. On recommence, en freinant moins fort.' : 'Un peu long. On recommence, en freinant plus tôt.', 3200); if (ok()) avecDeNouveau(S); return; }
  note(S.m, L.id, { avec: true }); await wait(500); if (ok()) fin(S);
}
const avecDeNouveau = S => { if (!vif(S)) return; if (Engine.xfade) Engine.xfade(420); remet(S); avec(S); };

/* ============================== 3. tout seul ============================== */
const SEUL = { bataille: 'Gare-toi en bataille, en marche arrière.', creneau: 'Fais ton créneau.', epi: 'Gare-toi en épi, en marche arrière.', 'epi-avant': 'Gare-toi en épi, en avant.', arriere: 'Recule jusqu’au plot, près du trottoir.', courbe: 'Recule dans la rue à droite, jusqu’au plot.', 'demi-tour': 'Fais demi-tour en trois temps.', tourner: 'Prends à droite, puis à gauche.' };
/* le piéton de la leçon : il passe derrière quand on s'apprête à reculer */
const PASSANT = { bataille: [[7.4, 0.3], [-9, 1.2], 11500], creneau: [[3.4, -0.4], [-9.4, -0.4], 9200], epi: [[6.6, -1.8], [-4.2, 2.2], 8200], arriere: [[5.4, -4.6], [-6, -4.6], 8200], courbe: [[8.4, 1.4], [8.4, -13], 10000] };
async function seul(S) {
  const tok = ++S.tok, L = S.L, W = S.W, V = S.V, ok = () => vif(S) && S.tok === tok; $('#piBord').classList.remove('demo'); S.pilote = null; S.C.libre = S.C.volLibre = true; S.gel = null; S.g = null; S.suit = null; S.surCale = null; S.montreAide = null;
  const J = S.J = { touche: false, trottoir: false, cale: false, sec: false, regarde: false, recul: 0, regime: false, rapMax: 0 }; S.consigne = L.seul || SEUL[L.id]; passer(S, () => { if (Engine.xfade) Engine.xfade(420); remet(S); seul(S); });
  poseJauge($('#piPied'), null); dire(S, S.consigne, { sur: 'Tout seul', aide: faitDe(S.m, L.id).etoiles ? '' : 'Pour freiner d’un coup, touche la pédale.' }); S.surCale = () => alerte(S, 'Calé. Embrayage à fond, et on repart.', 2600);
  if (L.route) {
    if (L.plotY) await croisiere(S, () => false);
    let parti = false, dernier = V.rap; S.suit = () => { if (Math.abs(V.v) > 1) parti = true; J.recul = Math.max(J.recul, V.recul); if (V.recul > 1.1) { V.recul = 0; V.v = 0; tient(S); alerte(S, 'Elle recule : Plot a freiné.', 2600); return; } if (S.P.y > (L.decor.pente ? 75 : 560)) { V.v = 0; tient(S); } if (V.rap !== dernier) { if (+V.rap > +dernier && V.kmh > 3 && (S.tMax < 1500 || S.tMax > 4200)) J.regime = true; dernier = V.rap; S.tMax = 0; } S.tMax = Math.max(V.emb < 0.1 ? V.tours : 0, S.tMax || 0); if (parti && Math.abs(V.v) < 0.03 && !S.C.gaz) { if (S.consigne !== S.gare) { S.gare = S.consigne = L.plotY ? 'Arrêté.' : S.m === 'auto' ? 'Passe sur P.' : 'Point mort.'; dire(S, S.consigne, { sur: 'Tout seul' }); S.C.montre(L.plotY ? null : S.m === 'auto' ? '=P' : '=N'); } } };
    await jusqua(S, () => parti && Math.abs(V.v) < 0.03 && (L.plotY || V.rap === (S.m === 'auto' ? 'P' : 'N')), 0.5); if (!ok()) return;
  } else {
    retro(S, L.sens === 'R' ? L.retro : null); let alarme = 0, passe1 = false; S.mur = 0; const joue = (faitDe(S.m, L.id).etoiles ? Math.random() < 0.6 : true) && PASSANT[L.id];
    const plot = t => { if (alarme > 0) return; alarme = 1.6; tient(S); W.coup('frein', Math.min(1, Math.abs(V.v) / 1.5)); V.v = 0; const P = Engine.passager && Engine.passager(); if (P) { P.entre(220); setTimeout(() => { if (vif(S)) { P.freine(); Sound.ui('frein'); } }, 160); setTimeout(() => { if (vif(S)) P.sort(); }, 2100); } alerte(S, t, 2800); };
    const lim = Array.isArray(L.decor.vue) ? L.decor.vue : [-3, -20, 34, 60], loin = q => q.x < lim[0] - 3 || q.x > lim[2] + 5 || q.y < lim[1] - 5 || q.y > lim[3] + 6;
    S.libre = dt => {
      alarme = Math.max(0, alarme - dt); if (!V.v) return; const s = Math.sign(V.v); if (S.mur && s === S.mur) { V.v = 0; return; }
      if (V.rap === 'R' && !J.regarde && !S.averti) { S.averti = true; J.tard = true; plot('Regarde d’abord derrière toi.'); return; }
      const q = roule(S.P, S.C.vol, V.v * dt), c = coins(q); let e = 1e9; for (const o of L.obstacles) e = Math.min(e, ecart(c, o));
      if (e < 0.06) { S.mur = s; J.touche = true; V.v = 0; plot('Plot a freiné : trop près de l’autre voiture.'); return; }
      if (L.trottoirs.length && surTrottoir(q, L.trottoirs) < 0) { S.mur = s; J.trottoir = true; V.v = 0; Sound.ui('trottoir'); vibre('lourd'); W.coup('trottoir'); plot('Le trottoir. Repars dans l’autre sens.'); return; }
      const p = W.passant; if (p && s < 0 && (p.y - q.y) * Math.cos(q.a) - (p.x - q.x) * Math.sin(q.a) < 0.4 && ecart(coins(q, 0.75), [{ x: p.x - 0.2, y: p.y - 0.2 }, { x: p.x + 0.2, y: p.y - 0.2 }, { x: p.x + 0.2, y: p.y + 0.2 }, { x: p.x - 0.2, y: p.y + 0.2 }]) <= 0) { J.pieton = false; plot('Quelqu’un passe derrière toi : laisse-le passer.'); return; }
      if (loin(q)) { S.mur = s; V.v = 0; plot('Trop loin. Repars dans l’autre sens.'); return; } S.mur = 0; S.P = q;
    };
    S.suit = () => {
      if (V.rap === 'R' && !passe1) { passe1 = true; if (joue) { const [de, a, ms] = PASSANT[L.id]; W.pieton(de, a, ms); if (J.pieton === undefined) J.pieton = true; } }
      const p = position(L, S.P), la = p.dedans && Math.abs(V.v) < 0.02 && p.biais < 14; if (la !== S.la) { S.la = la; const t = la ? (S.m === 'auto' ? 'C’est bon ? Passe sur P.' : 'C’est bon ? Point mort.') : S.consigne0; if (t) { S.consigne = t; if (alarme <= 0) dire(S, t, { sur: 'Tout seul', voix: la }); } S.C.montre(la ? (S.m === 'auto' ? '=P' : '=N') : null); }
    }; S.consigne0 = S.consigne; S.la = false; S.averti = false;
    await jusqua(S, () => S.la && V.rap === (S.m === 'auto' ? 'P' : 'N') && alarme <= 0, 0.4); if (!ok()) return; S.libre = null;
  }
  S.suit = null; S.C.montre(null); tient(S); if (J.tard) J.regarde = false; const B = bilan(L, S.P, J); if (J.pieton !== undefined) B.lignes.push(['Laissé passer le piéton', J.pieton]); if (J.pieton === false) B.etoiles = Math.max(1, B.etoiles - 1);
  await wait(450); if (!ok()) return; if (B.ok) { note(S.m, L.id, { avec: true, etoiles: B.etoiles }); markActive(); } fin(S, B);
}

/* ============================== la fin de chaque étape : un seul bouton ============================== */
function fin(S, B = null) {
  if (!vif(S)) return; S.tok++; S.pilote = () => {}; S.suit = S.libre = S.chemin = S.surCale = S.montreAide = null; S.g = null; S.gel = 'tout'; S.V.v = 0; S.C.lache(); S.C.montre(null); taire(); S.W.aide(null); S.W.arret(null); S.W.retro(null); Sound.moteur(false); $('#piOeil').hidden = true; $('#piOeil').classList.remove('vise'); $('#piPied').style.minHeight = $('#piPied').offsetHeight + 'px'; $('#piBord').hidden = true; $('#piHaut').hidden = true; const f = $('#piFin'); f.hidden = false; $('#piPied').classList.add('fini'); $('#piPasser').hidden = true;
  const va = (phase, id = S.L.id) => () => { haptic(); Sound.ui('tap'); if (Engine.xfade) Engine.xfade(420); commence(id, phase); }, m = S.m, L = S.L; let h, go, C = [];
  if (S.phase === 'regarde') { h = `<p class="sur">${esc(L.nom)}</p><h1 class="titre">À toi, avec Plot</h1><button class="btn">Essayer</button>`; go = va('avec'); C = [['Revoir', ICO.film, va('regarde')]]; }
  else if (S.phase === 'avec') { h = `<p class="sur">${esc(L.nom)}</p><h1 class="titre">Sans aide, maintenant</h1><button class="btn">Tout seul</button>`; go = va('seul'); C = [['Avec Plot', ICO.refaire, va('avec')], ['Revoir', ICO.film, va('regarde')]]; }
  else {
    const sv = suivante(m, L.id), mot = B.ok ? (B.etoiles === 3 ? (L.decor.place ? 'Garé. Parfait' : 'Parfait') : L.decor.place ? 'Garé' : 'C’est fait') : 'Presque';
    h = `<p class="sur">${esc(L.nom)} ${etoiles(B.ok ? B.etoiles : 0)}</p><h1 class="titre">${mot}</h1><ul class="pi-bil">${B.lignes.map(([t, o]) => `<li class="${o ? 'ok' : 'ko'}"><i>${o ? COCHE : CROIX}</i>${fr(t)}<span class="vo">${o ? ' : oui' : ' : non'}</span></li>`).join('')}</ul><button class="btn">${B.ok ? esc(sv.id === L.id ? 'Terminer' : 'Leçon suivante') : 'Réessayer'}</button>`;
    go = B.ok ? (sv.id === L.id ? () => { choisie = null; show('conduire'); } : va(faitDe(m, sv.id).avec ? 'seul' : 'regarde', sv.id)) : va('seul'); C = B.ok ? [['Refaire', ICO.refaire, va('seul')]] : [['Avec Plot', ICO.volant, va('avec')], ['Revoir', ICO.film, va('regarde')]];
    if (B.ok) { Sound.ui('ok'); haptic('ok'); const P = Engine.passager && Engine.passager(); if (P) { P.arrive(); setTimeout(() => { if (vif(S)) P.content(B.etoiles === 3 ? 'joie' : 'pouce'); }, 560); /* puis il s'écarte : on voit la voiture, garée */ setTimeout(() => { if (vif(S)) P.sort(); }, 2700); } }
  }
  poseJauge($('#piPied'), null); f.innerHTML = `${h}<div class="cmds">${C.map(([t, i], k) => cmd(t, i, { attr: `data-k="${k}"` })).join('')}</div>`; $('.btn', f).addEventListener('click', go); touche($('.btn', f)); $$('[data-k]', f).forEach(b => b.addEventListener('click', C[+b.dataset.k][2])); glideRegion(420);
}

/* ============================== les écrans ============================== */
export function setupVolant() {
  if (!has3D) { register('conduire', { world: 'monde', amb: 'salle', enter() { $('#s-conduire .pied').innerHTML = '<h1 class="titre">Conduire</h1><p class="note">Cet appareil n’affiche pas la 3D : les leçons de conduite en ont besoin.</p>'; } }); return; }
  register('conduire', { world: 'piste', amb: 'salle', region: () => $('#v-conduire'), enter() { arrete(); PISTE().vue(PISTE().base); rendre(); }, leave() { vitrineTok++; } });
  register('piste', { world: 'piste', amb: null, noTab: true, tab: 'conduire', region: () => $('#v-piste'), enter(prev, o) { vitrineTok++; commence(o.lecon || choisie || 'demarrer', o.phase || 'regarde'); }, leave() { arrete(); } });
  // le parking se prépare au repos : la première leçon s'ouvre sans attendre
  setTimeout(() => { if (!['conduire', 'piste'].includes(currentScreen())) { try { PISTE().charger(lecon('bataille', 'auto')); } catch (e) {} } }, 5600);
  $('#piQuit').addEventListener('click', () => { haptic(); show('conduire'); });
  $('#piOeil').addEventListener('click', () => { if (run) { haptic(); Sound.ui('tap'); tourneTete(run); } });
  $('#piVue').addEventListener('click', () => { const S = run; if (!S || S.regarde) return; haptic(); Sound.ui('tap'); if (Engine.xfade) Engine.xfade(320); const bord = S.vue !== 'bord'; assoit(S, bord); if (S.L.route) range({ dehors: !bord }); });
  document.addEventListener('visibilitychange', () => { const S = run; if (!S) return; if (document.hidden) { if (S.phase !== 'regarde' && S.V) tient(S); Sound.moteur(false); } else if (!$('#piBord').hidden) Sound.moteur(true); });
}
if (typeof window !== 'undefined' && window.__expose) window.__volant = { ouvrir, get run() { return run; }, leconsDe, lecon, chemin, position };
