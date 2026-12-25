/* ============================================================================================================
   CONDUIRE (décembre 2026). Elisa : « On peut apprendre à conduire ? Choisir mode auto ou manuel, apprendre à se garer en bataille… »
   Un espace à part : ici, aucune question. Les bases se font tout de suite au volant, avec Plot ; pour une manœuvre, on la voit d'abord
   d'en haut. Avec Plot, un geste à la fois : une seule commande répond, un doigt la montre, et le temps s'arrête tant qu'on n'a pas compris
   (Elisa, 25 décembre 2026 : « on comprend pas trop ce qu'on doit faire, ça va trop vite »). Puis tout seul, avec un indice à portée de main. La boîte choisie à l'arrivée change les pédales, le levier et les phrases (lecons.js) ; la voiture est vraie
   (engine/conduite-core.js), la piste aussi (engine/piste.js).
   ============================================================================================================ */
import { $, $$, esc, fr, store, haptic, calme, wait, appui } from './util.js';
import { vibre, touche } from './vibre.js';
import { toucher } from '../engine/ressenti.js';
import { register, show, currentScreen, glideRegion, syncRegion } from './nav.js';
import { has3D, Engine } from './world.js';
import { Sound } from './sound.js';
import { Voice, lire, taire } from './voice.js';
import { openSheet } from './planning.js';
import { cmd, poseJauge, tete, ajuste, COCHE, HP, CHEV, etoiles } from './nu.js';
import { markActive } from './streak.js';
import { ICO } from './icones.js';
import { commandes } from './commandes.js';
import { installe } from './installer.js';
import { leconsDe, lecon, position, bilan, chemin, horsAire, ETAPES_C, BOITES } from './lecons.js';
import { ici, etapes, apres, temps, compte } from './chemin-core.js';
import { poseFrise, deuxTemps, ensuite, ouvreChemin, compteHTML } from './chemin.js';
import { mecanique, plotFreine, prise, roule, coins, ecart, surTrottoir, norme, deg, AUTO, ZONE } from '../engine/conduite-core.js';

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
/* Son chemin : la même règle que pour le code (chemin-core.js). Une leçon se fait en deux temps, avec Plot puis sans aide ; deux étoiles sans
   aide, et elle est faite. { L (les leçons), i (où il en est, -1 : tout est fait), la (son id), E (les étapes) } */
const NOMS = ['Guidé', 'Sans aide'], PERMIS = 'bilan:permis', PERMIS_OK = 3;   // quatre exercices tirés au sort : il en faut trois
export function cheminC(m = boite()) {
  const tM = Math.max(1, ...leconsDe(m).map(l => faitDe(m, l.id).t || 0));   // la dernière leçon touchée : faite avec Plot, elle attend d'être refaite sans aide
  const L = leconsDe(m).map((l, k) => { const f = faitDe(m, l.id), e = f.etoiles || 0; return { id: l.id, num: k + 1, titre: l.nom, un: !!f.avec || e > 0, deux: e >= 2, refaire: e === 1, part: 0, encours: !!f.avec && !e && f.t === tM, t: f.t || 0, etoiles: e, sous: e >= 2 ? etoiles(e) : '' }; });
  const p = (etat().permis || {})[m]; L.push({ id: PERMIS, bilan: true, titre: 'Permis blanc', un: !!p && p.n >= PERMIS_OK, deux: !!p && p.n >= PERMIS_OK, refaire: !!p && p.n < PERMIS_OK, part: 0, t: p ? p.t : 0 });
  const i = ici(L), der = ETAPES_C[ETAPES_C.length - 1].id; return { L, i, la: i >= 0 ? L[i].id : null, E: etapes(ETAPES_C.map(e => ({ ...e, ids: [...leconsDe(m).filter(l => l.groupe === e.id).map(l => l.id), ...(e.id === der ? [PERMIS] : [])] })), L, i) };
}
/* pour l'accueil de ceux qui viennent apprendre à conduire : la prochaine leçon, et où ils en sont */
export function ouEnEst() { const m = boite(); if (!m) return { rang: 0, total: 0, titre: 'Apprendre à conduire', part: 0, fini: false, commence: false }; const { L, i } = cheminC(m), l = L[i < 0 ? L.length - 1 : i], N = L.length - 1, n = L.filter(x => x.deux && !x.bilan).length; return { rang: l.num || N, total: N, titre: l.titre, part: n / N, permis: !!l.bilan, fini: i < 0, commence: L.some(x => x.un), temps: temps(l) }; }

/* ============================== l'onglet ============================== */
let vitrineTok = 0, choisie = null;
const PISTE = () => (has3D ? Engine.get('piste') : null);
function rendre() {
  const m = boite(), pied = $('#s-conduire .pied'); pied.classList.toggle('choix', !m); $('#cdBoite').hidden = !m;
  if (!m) {
    poseJauge(pied, null); pied.classList.remove('frisee'); pied.innerHTML = `<p class="sur">Apprendre à conduire</p><h1 class="titre">Auto ou manuelle&nbsp;?</h1>${boitesHTML(null)}`;
    lierBoites(pied, b => setTimeout(() => { if (b === 'indecis') aideBoite(rendre); else { poseBoite(b); rendre(); } }, 260)); vitrine(lecon('bataille', 'auto')); return;
  }
  const C = cheminC(m), l = C.L.find(x => x.id === choisie) || C.L[Math.max(0, C.i)], e = C.E.find(x => x.lecons.includes(l)), t = temps(l), L0 = leconsDe(m).find(x => x.id === l.id), but = L0 ? L0.but : `Quatre exercices, sans aide. Il en faut ${PERMIS_OK} pour réussir.`, change = pied.dataset.l && pied.dataset.l !== l.id, neuf = !pied.querySelector('#piGo');
  if (neuf) pied.innerHTML = '<p class="sur deux" id="cdK"></p><h1 class="titre une" id="cdT"></h1><p class="note pi-but-l" id="cdBut"></p><div id="cdPas"></div><button class="btn" id="piGo"></button><div id="cdSuite"></div>';
  pied.dataset.l = l.id; const va = id => { choisie = id; rendre(); };
  poseFrise(pied, { etape: e, la: C.la, vu: l.id, choisir: va });
  $('#cdK').innerHTML = `<span>Étape ${e.num} · ${esc(e.nom)}</span>${compteHTML(compte(C.L), 'leçons')}`; $('#cdBut').innerHTML = fr(but);
  const h = $('#cdT'); h.textContent = l.titre; if (change) { h.classList.remove('neuf'); void h.offsetWidth; h.classList.add('neuf'); } ajuste(h);
  const lance = phase => { haptic(); Sound.init(); Sound.ui('tap'); Voice.unlock(); if (l.bilan) lancePermis(); else ouvrir(l.id, phase, true); };
  $('#cdPas').innerHTML = l.bilan ? '' : deuxTemps(NOMS, l, [], l.id === C.la); $$('#cdPas [data-temps]').forEach(b => b.addEventListener('click', () => lance(b.dataset.temps === '2' ? 'seul' : debut(L0))));
  const go = $('#piGo'); go.textContent = l.bilan ? (l.deux || l.refaire ? 'Repasser' : 'Commencer') : t === 1 ? 'Commencer' : l.deux ? 'Refaire sans aide' : l.refaire ? 'Refaire sans aide' : L0 && L0.installe ? 'M’installer sans aide' : 'Conduire sans aide'; go.onclick = () => lance(t === 1 && L0 ? debut(L0) : 'seul'); if (neuf) touche(go);
  $('#cdSuite').innerHTML = ensuite(apres(C.L, C.L.indexOf(l), C.i), 'sans aide', C.i >= 0 && l.id !== C.la ? C.L[C.i] : null); $$('#cdSuite [data-apres]').forEach(b => b.addEventListener('click', () => { haptic(); Sound.ui('tap'); va(b.dataset.apres); })); $('#cdSuite [data-tout]').addEventListener('click', () => { haptic(); Sound.ui('tap'); ouvreLecons(m); });
  $('#cdBoite').innerHTML = `${LEVIER[m]}${m === 'auto' ? 'Auto' : 'Manuelle'}`; $('#cdBoite').setAttribute('aria-label', `${BOITES[m]}. Changer`);
  vitrine(lecon(L0 ? l.id : 'creneau', m));
}
/* toutes les leçons de conduite, en une feuille ; au bout, le permis blanc, comme l'examen blanc au bout du code */
function ouvreLecons(m = boite()) {
  const C = cheminC(m), va = id => { choisie = id; if (currentScreen() === 'conduire') rendre(); else show('conduire'); };
  ouvreChemin({ titre: 'Toutes les leçons', mot: 'leçons', etapes: C.E, la: C.la, noms: NOMS, choisir: va, pied: { t: 'Permis blanc', s: '4 exercices, sans aide', fait: () => va(PERMIS) } });   // sa page dit la règle, et c'est lui qui commence (Karim : « ça démarre direct, je découvre la règle une fois recalé »)
}
/* derrière le titre, la voiture fait la manœuvre, en boucle et sans un mot */
function vitrine(L) {
  const W = PISTE(); if (!W || !L) return; const tok = ++vitrineTok; W.charger(L); const live = () => tok === vitrineTok && currentScreen() === 'conduire';
  // « S'installer » : on est au volant, et le siège avance tout doucement jusqu'à ce que les poignets y soient
  W.mains = !L.installe; if (L.installe) { W.vue('bord'); const R = W.reglage; R.tilt = -0.12; W.bras(true); if (calme()) return; let t = 0; const off = W.onTick(dt => { if (!live()) { off(); return; } t += dt; R.siege.siege = 0.13 * (1 + Math.cos(t * 0.8)); W.bras(true); }); return; }
  if (calme()) { const g = L.gestes.find(x => x.k === 'va' && x.m < 0) || L.gestes.find(x => x.k === 'va'); if (g) { W.net(g.de); W.volant(g.vol); W.aide({ but: g.a }); } return; }
  (async () => {
    await wait(700);
    while (live()) {
      W.net(L.depart); W.volant(0);
      if (L.route) { let y = 0, t = 0; const v = L.id === 'cote' ? 1.6 : 4; await new Promise(r => { const off = W.onTick(dt => { if (!live()) { off(); r(); return; } t += dt; const q = Math.min(1, t / 1.2) * v; y += q * dt; W.pose2({ x: 1.75, y, a: 0 }, q, 0); if (y > (L.id === 'cote' ? 22 : 90)) { off(); r(); } }); }); }
      else for (const g of L.gestes) { if (!live()) return; if (g.k === 'vol') { await glisse(W, g.v, 650, live); } else if (g.k === 'va') { await parcours(W, g, 1.15, live); await wait(260); } }
      if (!live()) return; await wait(1600); if (live() && Engine.xfade) Engine.xfade(600);
    }
  })();
}
/* une leçon qu'on quitte ne touche plus à la voiture de la suivante (Tom : un toit géant entre deux leçons) */
const glisse = (W, v, ms, live) => new Promise(r => { const a = W.volV || 0; let t = 0; const off = W.onTick(dt => { if (!live()) { off(); r(); return; } t += dt * 1000; const u = Math.min(1, t / ms), e = u * u * (3 - 2 * u); W.volV = a + (v - a) * e; W.volant(W.volV); if (u >= 1) { off(); r(); } }); });
const parcours = (W, g, vm, live) => new Promise(r => { const M = Math.abs(g.m), s = Math.sign(g.m); let d = 0, v = 0; const off = W.onTick(dt => { if (!live()) { off(); r(); return; } v = Math.min(vm, v + 1.4 * dt, Math.sqrt(2 * 1.1 * Math.max(0, M - d)) + 0.03); d = Math.min(M, d + v * dt); W.pose2(roule(g.de, g.vol, s * d), s * v, g.vol); W.freine(M - d < 0.5); if (d >= M - 0.002) { off(); r(); } }); });

/* ============================== la leçon ============================== */
/* les bases : on conduit tout de suite. Une manœuvre : on la voit d'abord. */
const debut = l => (l.groupe === 'bases' && l.id !== 'tourner' ? 'avec' : 'regarde');
let run = null;
const PEDALES = { auto: ['frein', 'gaz'], manuelle: ['emb', 'frein', 'gaz'] };
export function ouvrir(id, phase = 'avec', lu = false) { if (!has3D) return; choisie = id; show('piste', { lecon: id, phase, lu, force: true }); }

/* la planche a tout de suite la hauteur de la plus longue phrase de la leçon : la route ne bouge pas quand le texte change, et il n'y a pas de vide */
function hauteurTexte(S, T) { const p = $('#piDit'); p.style.minHeight = '0'; const avant = p.innerHTML; let h = 0; for (const t of T) { p.innerHTML = fr(t); h = Math.max(h, p.offsetHeight); } p.innerHTML = avant; p.style.minHeight = h + 'px'; }
/* la planche n'a pas la même hauteur d'un temps à l'autre : la fenêtre 3D se recale tout de suite, sous le fondu (Awa : le premier « sans aide » cachait la moitié des rétros) */
const recale = S => { syncRegion(); requestAnimationFrame(() => { if (vif(S)) syncRegion(); }); };
function commence(id, phase, vraies = false, lu = false, repris = null) {
  arrete(); PISTE().mains = true; const m = boite() || 'auto', L = lecon(id, m) || lecon('demarrer', m), W = PISTE(), V = mecanique(m), S = { L, m, W, V, phase, i: -1, tok: 0, offs: [], J: null, pret: false, temps: 1, but: 1, simple: !L.route && !vraies, debut: lu ? false : undefined }; run = S; choisie = L.id; S.blanc = phase === 'seul' && permis && permis.L[permis.k] === L.id ? permis : null; if (S.blanc) choisie = PERMIS; if (L.installe) { S.repris = repris; assis(S); recale(S); return; }
  { const b = $('#piInd'); b.hidden = true; b.onclick = null; $('#piDit').textContent = $('#piAide').textContent = ''; $('#piDit').classList.remove('al'); }
  S.main = toucher(); W.charger(L); Engine.passager && Engine.passager().net(); entete(S); pupitre(S); $('#piK').textContent = phase === 'seul' ? surSeul(S) : phase === 'avec' ? `${L.gestes.length} gestes. Prends ton temps` : surDe(S); if (phase !== 'seul') poseJauge($('#piPied'), 0, { de: 0 }); hauteurTexte(S, phase === 'seul' ? [L.seul || SEUL[L.id], 'Calé. Embrayage à fond, et on repart.', 'Quelqu’un passe derrière toi : laisse-le passer.'] : [L.but, ...L.gestes.map(g => g.dit)]);
  S.offs.push(W.onTick(dt => pas(S, dt))); Sound.moteur(true); S.yeux = 0; if (L.siege && phase !== 'regarde' && !etat().dehors) assoit(S, true); remet(S); ({ regarde, avec, seul })[phase](S); recale(S);
}
/* « S'installer » : ni pédales, ni volant ; l'écran devient l'habitacle, on règle au doigt */
const RIEN = new Proxy({}, { get: () => () => {} });
function assis(S) {
  { const b = $('#piInd'); b.hidden = true; b.onclick = null; $('#piDit').textContent = $('#piAide').textContent = ''; $('#piDit').classList.remove('al'); } S.P = { ...S.L.depart }; S.main = toucher();
  S.W.charger(S.L); S.W.vue('bord'); S.W.moteur({ v: 0, w: 0, tours: 0, rap: S.m === 'auto' ? 'P' : 'N', fam: true, cale: false, mode: 'auto', emb: 0, gaz: 0, frein: 0 }); Engine.passager && Engine.passager().net(); $('#piOeil').hidden = $('#piVue').hidden = $('#piCompt').hidden = true; $('#piFin').hidden = true; $('#piHaut').hidden = $('#piBord').hidden = false; $('#piPied').classList.remove('fini', 'frisee'); { const f = $('#piPied>.frise'); if (f) f.remove(); } poseJauge($('#piPied'), null); $('#piPied').style.minHeight = ''; $('#s-piste').classList.remove('roule'); $('#s-piste').classList.add('siege');
  hauteurTexte(S, S.phase === 'avec' ? ['Rétro gauche : le bout de la route au milieu, et un petit bout de ta voiture.', 'C’est bon. Dans ta voiture : souvent un bouton, sur ta portière.'] : ['Installe-toi, puis touche « Prêt à partir ».']); passer(S, S.phase === 'avec' ? () => { commence(S.L.id, 'seul', false, true); } : null, 'Essayer seul'); Sound.moteur(false);
  S.C = RIEN; S.inst = installe({ W: S.W, seul: S.phase === 'seul', blanc: !!S.blanc, lire: t => lire(parle(t)), sur: surSeul(S), repris: S.repris, vif: () => vif(S), dire: (t, sur, voix = true) => dire(S, t, { sur, voix }), aide: t => petite(S, t, true), fini: B => { if (B) { if (B.ok) { note(S.m, S.L.id, { avec: true, etoiles: B.etoiles }); markActive(); } } else note(S.m, S.L.id, { avec: true }); fin(S, B); } });
}
function arrete() { const S = run; if (!S) return; run = null; S.tok++; S.offs.forEach(f => f()); if (S.inst) { S.inst.jette(); S.inst = null; } if (S.C) S.C.jette(); taire(); Sound.moteur(false); Sound.fort = 1; if (S.W) { S.W.temps = 1; S.W.aide(null); S.W.retro(null); S.W.arret(null); S.W.tete(null); } if (Engine.passager) Engine.passager().net(); }
const vif = S => run === S;

/* ---------- l'écran ---------- */
const OEIL = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2.6 12S6 5.6 12 5.6 21.4 12 21.4 12 18 18.4 12 18.4 2.6 12 2.6 12Z"/><circle cx="12" cy="12" r="2.8"/></svg>';
const SIEGE = ICO.volant, AVION = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="7.5" y="3.5" width="9" height="17" rx="3.6"/><path d="M8 9.2h8M8.6 16h6.8"/></svg>';
function entete(S) {
  $('#piVue').innerHTML = SIEGE; $('#piVue').setAttribute('aria-label', 'Voir de ma place'); $('#piVue').setAttribute('aria-pressed', 'false'); S.vue = S.W.base; $('#s-piste').classList.remove('siege');
  $('#piOeil').innerHTML = `${OEIL}<span>Regarder</span>`; $('#piOeil').setAttribute('aria-label', 'Regarder'); $('#piOeil').classList.remove('vu', 'vise', 'on'); $('#piOeil').classList.toggle('attend', S.phase === 'avec'); /* avec Plot, il n'apparaît que quand il faut regarder */ $('#piOeil').hidden = !!S.L.route || S.L.id === 'tourner' || S.phase === 'regarde'; $('#piOeil').classList.toggle('g', !!S.L.decor.retroHaut); $('#piVue').hidden = false;
  const c = $('#piCompt'); c.hidden = !S.L.route; const tr = S.L.id === 'vitesses'; c.classList.toggle('tours', tr); c.innerHTML = `<b class="num">0</b><span>km/h</span>${tr ? '<em class="num">0</em><span>tours</span>' : S.m === 'manuelle' ? '<i aria-hidden="true"><u></u></i><span>moteur</span>' : ''}`;
}
function pupitre(S) {
  const L = S.L, m = S.m, el = $('#piBord'), demo = S.phase === 'regarde' && !L.route; if (S.C) S.C.jette(); el.hidden = false; $('#piFin').hidden = true; $('#piHaut').hidden = false; $('#piPied').classList.remove('frisee'); { const f = $('#piPied>.frise'); if (f) f.remove(); } $('#piPied').classList.remove('fini'); $('#s-piste').classList.add('roule'); $('#piPied').style.minHeight = '';
  // pour se garer : le volant, le levier, et une pédale qu'on tient ; les vraies pédales viennent après, si on veut
  const conf = L.route ? { volant: false, pedales: PEDALES[m], levier: L.grille ? 'grille' : m === 'auto' ? ['P', 'R', 'N', 'D'] : ['1', 'N', '2'], fam: !!L.fam } : demo ? { volant: true, pedales: [], levier: null } : { volant: true, roule: S.simple, pedales: S.simple ? [] : m === 'auto' ? (L.id === 'tourner' ? ['frein', 'gaz'] : ['frein']) : ['emb', 'frein'], levier: m === 'auto' ? ['P', 'R', 'N', 'D'] : ['1', 'N', 'R'] };
  S.C = commandes(el, conf, { passe: r => passe(S, r), fam: () => { S.V.fam = !S.V.fam; S.C.main2(S.V.fam); haptic('heavy'); Sound.ui('levier'); S.touche = 'fam'; S.touche2 = true; }, touche: k => { S.touche = k; S.muet = 0; S.touche2 = true; if (S.intro) S.intro(); }, autre: k => pasEncore(S, k), pose: k => elleReste(S, k) });
}
/* il touche autre chose que ce qu'on attend : on ne le gronde pas, on remontre le doigt */
/* la première fois qu'il lève le doigt : la pédale, elle, ne remonte pas */
function elleReste(S, k) { if (etat().reste || k === 'gaz' || S.C[k] < 0.15) return; range({ reste: true }); aideTenue(S, k === 'emb' ? 'Ici, l’embrayage reste où tu le laisses.' : 'Ici, le frein reste où tu le laisses.'); }
function pasEncore(S, k) { if (S.err && S.err.reprise) { haptic('ko'); appelle(); return; } if (S.intro) { S.intro(); return; } haptic(); S.muet = 0; if (k === 'arret') { aideTenue(S, S.m === 'auto' ? 'D’abord, passe sur D ou R.' : 'D’abord, passe la première ou la marche arrière.', true); return; } if (S.C.guide) { S.C.doigt(S.C.guide); if (!(S.aideFin > performance.now())) aideTenue(S, 'Suis le doigt orange.', true); } else aideTenue(S, k === 'gaz' ? 'Pas besoin d’accélérer.' : 'Attends encore un peu.', true); }
const parle = t => t.replace(/2e /g, 'deuxième ').replace(/…/g, '.').replace(/(\d+) m\b/g, (a, n) => `${n} mètre${n > 1 ? 's' : ''}`);
const dire = (S, t, { sur = null, aide = '', voix = true } = {}) => {
  if (S.err) return Promise.resolve(false);   // une erreur est à l'écran : elle y reste
  const p = $('#piDit'), chg = p.textContent !== t; if (sur !== null) $('#piK').textContent = sur;
  if (chg) { p.innerHTML = fr(t); p.classList.remove('neuf'); void p.offsetWidth; p.classList.add('neuf'); } petite(S, aide);
  S.dernier = t; if (!voix || !chg) return Promise.resolve(true); S.entendu = [t, performance.now()];
  const n = S.nVoix = (S.nVoix || 0) + 1; S.parle = true; return lire(parle(t)).then(r => { if (n === S.nVoix) S.parle = false; return r; });
};
const memeMot = (a, b) => { const n = t => String(t || '').replace(/^Arrêté\s?! /, '').replace(/[.!…]+$/, ''), x = n(a), y = n(b); return !!x && !!y && (x === y || x.includes(y) || y.includes(x)); };
/* la petite ligne, sous la consigne. Un mot « tenu » reste le temps d'être lu ; celui d'après attend son tour (Nour en ratait qui ne restaient qu'une demi-seconde) */
const petite = (S, t, vite = false) => { if (S.err) return; if (!vite && S.aideFin > performance.now()) { S.aideApres = t; return; } S.aideFin = 0; S.aideApres = null; const e = $('#piAide'), h = fr(t); if (S.aideVu !== h) { S.aideVu = h; e.innerHTML = h; } };
const aide = (S, t) => petite(S, t), aideTenue = (S, t, geste = false) => { petite(S, t, true); S.aideFin = performance.now() + 1500 + t.length * 65; S.aideGeste = geste; };   // geste : ne vaut que pour l'étape en cours
/* une correction, pendant qu'il a le doigt dessus : tout de suite, et dite, car ses yeux sont sur la route. Un simple conseil, lui, ne coupe
   pas la consigne qu'on est en train de lire (« Arrêté ! Passe sur… » : Awa n'a jamais entendu la fin) */
const reprise1 = (S, t, presse = false) => { if (!t || S.err) return; petite(S, t, true); S.aideFin = performance.now() + 900 + t.length * 45; S.aideGeste = true; if (presse || !S.parle) lire(parle(t)); };
/* un mot pressé (calé, trop près…) : il prend la place de la consigne, puis la rend */
async function alerte(S, t, ms = 2600) { if (S.err) return; const tok = S.al = (S.al || 0) + 1, p = $('#piDit'), avant = S.consigne || ''; p.innerHTML = fr(t); p.classList.add('al'); haptic('ko'); S.dernier = t; await Promise.all([wait(Math.max(ms, 1500 + t.length * 72)), lire(parle(t), false).then(() => wait(500))]);   /* il reste le temps d'être lu, et la voix finit sa phrase */ if (!vif(S) || tok !== S.al) return; p.classList.remove('al'); if (S.consigne || avant) { p.innerHTML = fr(S.consigne || avant); S.dernier = S.consigne || S.dernier; } }

/* ---------- la voiture, à chaque image ---------- */
function remet(S) {
  const { L, V, C, W } = S, e = L.etat; S.err = null; bloque(S, false); $('#piDit').classList.remove('al'); S.pilote = null; S.croise = false; if (W.goutte) W.goutte(true); S.temps = S.but = 1; S.guette = null; S.touche2 = false; S.muet = 0; C.actifs(null); C.doigt(null); Object.assign(V, { rap: e.rap, emb: e.emb || 0, frein: e.frein, gaz: 0, fam: !!e.fam, v: e.v || 0, cale: false, recul: 0, pente: L.decor.pente ? Math.atan(L.decor.pente) : 0 }); V.w = e.v ? 230 : 89;
  S.P = { ...L.depart }; S.mur = 0; C.vol = 0; C.emb = V.emb; C.frein = V.frein; C.gaz = 0; C.lache(); C.maj(); C.rapport(V.rap); C.main2(V.fam); C.montre(null); C.zone(null); C.butVol(null); W.net(S.P); W.moteur(V); if (S.main) S.main.net(); W.volV = 0; W.volant(0); W.aide(null); W.arret(null); W.retro(null); W.freine(false);
}
/* les pieds de l'élève commandent la mécanique, ou l'inverse quand c'est Plot qui conduit */
const versV = S => {
  const V = S.V, C = S.C; V.emb = C.emb; V.frein = C.frein; V.gaz = C.gaz;
  // avec Plot, on ne cale pas : il retient l'embrayage au point où il mord, tant que la voiture n'a pas pris son élan
  if (S.phase === 'avec' && V.mode === 'manuelle' && V.rap !== 'N' && !V.cale && Math.abs(V.v) < 1.3 && V.emb < 0.45) { V.emb = 0.45; if (C.emb < 0.28 && V.v < 0.7 && !S.retenu) { S.retenu = true; aideTenue(S, 'Un peu vite : je l’ai retenu. Seul, tu aurais calé.'); } }
}, versC = S => { S.C.emb = S.V.emb; S.C.frein = S.V.frein; S.C.gaz = S.V.gaz; S.C.maj(); };
/* Plot appuie avec ses pédales : tout est au plancher, la voiture est tenue */
const tient = S => { plotFreine(S.V); S.C.lache(); versC(S); };
function passe(S, r) {
  const V = S.V, q = V.passe(r); if (!q) { S.C.rapport(V.rap); haptic('heavy'); Sound.ui('levier'); if (S.J && +r > S.J.rapMax) S.J.rapMax = +r; if (S.phase === 'avec' && S.g && S.g.k === 'rap' && V.rap !== S.g.r) reprise1(S, `Là, c’est ${V.rap}. Il faut ${S.g.r}.`); return true; }
  S.touche = 'lev'; alerte(S, q === 'arret' ? 'À l’arrêt seulement.' : q === 'frein' ? 'D’abord, le pied sur le frein.' : 'D’abord, l’embrayage à fond.', 1700); S.C.montre(q === 'emb' ? 'emb' : 'frein'); if (S.J) S.J.levier = true; return false;
}
function pas(S, dt) {
  if (!vif(S) || !S.V || !dt) return; const { V, C, W, L } = S, g = S.g;
  // le temps : il s'arrête pendant qu'on explique, il repart quand la bonne commande est touchée
  S.temps += (S.but - S.temps) * (1 - Math.exp(-dt * (S.but < S.temps ? 6 : 9))); if (Math.abs(S.but - S.temps) < 0.012) S.temps = S.but; W.temps = S.temps; if (L.route) { const arret = S.but === 0; if (arret !== S.enPause) { S.enPause = arret; $('#piCompt').classList.toggle('pause', arret); } }   // tout est figé, le temps de lire : on le montre (Tom : « 7 km/h et rien ne bouge, dans un jeu je dirais que ça rame »)
  Sound.fort = 0.35 + 0.65 * S.temps; const reel = dt; dt = Math.max(1e-4, dt * S.temps); S.muet = C.tient || C.roule || C.main ? 0 : (S.muet || 0) + reel;
  if (C.libre && (!S.pilote || S.croise)) C.tic(reel);   // même pendant que l'allure se tient toute seule : sinon la pédale touchée ne descendrait pas
  if (S.pilote) S.pilote(dt); else versV(S);
  if (S.gel) { V.v = 0; if (S.gel === 'tout') { V.frein = Math.max(V.frein, 0.7); } }
  const cale0 = V.cale; V.pas(dt); if (S.gel) V.v = 0;
  S.lancee = Math.abs(V.v) > 1.2 ? 2.5 : Math.max(0, (S.lancee || 0) - dt);   // elle roulait il y a un instant
  if (V.cale && !cale0) { const c = causeCale(S); Sound.ui('cale'); vibre('cale'); W.coup('cale'); if (S.J) { S.J.cale = c; S.J.nCale = (S.J.nCale || 0) + 1; if (c === 'arret' && V.frein > 0.9) S.J.sec = S.J.sec || 'frein'; } if (S.surCale) S.surCale(c); }
  if (V.cale && V.emb > 0.9) { V.demarre(); Sound.ui('demarreur'); vibre('lourd'); if (S.surDepart) S.surDepart(); if (!etat().cle) { range({ cle: true }); wait(1400).then(() => { if (vif(S)) aideTenue(S, 'Dans certaines voitures, il faut aussi remettre le contact.'); }); } }
  if (S.J && V.choc > 6.2 && Math.abs(V.v) > 0.4) S.J.sec = S.J.sec || (C.frein > 0.25 ? 'frein' : 'emb');
  const B = W.corps, prend = V.mode === 'manuelle' && V.rap !== 'N' ? prise(V.emb) : 0;
  Sound.regime(V.cale ? 0 : V.tours, V.gaz, B.tremble, W.devant); Sound.roule(V.kmh, V.frein, -B.a * Math.sign(V.v || 1), W.devant);
  const q = S.main.pas(dt, { v: V.v, a: B.a, prise: prend, w: V.w, cale: V.cale, tours: V.tours, manuelle: V.mode === 'manuelle', frein: V.frein, vol: C.vol, main: C.main || S.phase === 'regarde', tremble: B.tremble }); if (q) vibre(q);
  // où elle va
  if (g && g.k === 'va' && S.chemin) S.chemin(dt);
  else if (L.route) S.P.y += V.v * dt;
  else if (S.libre) S.libre(dt);
  else V.v = 0;
  W.pose2(S.P, V.v * S.temps, C.vol); W.volV = C.vol; W.freine(V.frein > 0.1 && V.rap !== 'P');
  if (L.route) { const k = Math.round(Math.abs(V.kmh)); if (k !== S.kmh) { S.kmh = k; $('#piCompt b').textContent = k; } const u = $('#piCompt u'); if (u) { u.style.setProperty('--r', Math.min(1, V.tours / 5000).toFixed(3)); u.classList.toggle('haut', V.tours > 3300); } const e = $('#piCompt em'); if (e) { const n = Math.round(V.tours / 100) * 100; if (n !== S.nTours) { S.nTours = n; e.textContent = n.toLocaleString('fr-FR'); $('#piCompt').classList.toggle('bon', n >= 2300 && V.emb < 0.2 && +V.rap < 3); } } }
  if (S.aideApres != null && performance.now() > S.aideFin) petite(S, S.aideApres);
  if (S.err) S.err.pas(reel); if (S.suit) S.suit(dt); if (S.guette) S.guette(reel); suitDesYeux(S, reel);
}
/* la vraie raison, pas toujours la même : arrêtée sans débrayer, frein resté serré, partie en deuxième, ou embrayage relâché d'un coup */
const causeCale = S => (S.V.frein > 0.12 ? (S.lancee ? 'arret' : 'frein') : S.V.fam ? 'main' : !S.lancee && +S.V.rap > 1 ? 'rapport' : 'lache');
/* en grand, la raison ; dessous, la seule chose à faire (Tom lisait deux ordres à la fois : « lâche le frein », « embrayage à fond ») */
const CALE = {
  arret: ['Elle a calé : arrêtée sans l’embrayage.', 'Embrayage à fond, juste avant l’arrêt.'], frein: ['Elle a calé : le frein était serré.', 'Lâche le frein avant de remonter l’embrayage.'],
  main: ['Elle a calé : embrayage remonté trop haut.', 'Arrête-toi au point où l’avant se lève.'], rapport: ['Elle a calé : ce n’était pas la première.', 'À l’arrêt, repasse toujours la première.'], lache: ['Elle a calé : embrayage relâché trop vite.', 'Relâche l’embrayage plus doucement.']
};
/* attendre qu'une chose soit vraie, un certain temps */
const jusqua = (S, f, tenue = 0, max = 1e9) => new Promise(r => { const tok = S.tok; let t = 0, T = 0; const off = S.W.onTick(dt => { if (!vif(S) || tok !== S.tok) { off(); r(false); return; } T += dt; t = f() ? t + dt : 0; if ((f() && t >= tenue) || T > max) { off(); r(true); } }); S.offs.push(off); });

/* ---------- regarder autour de soi ---------- */
async function tourneTete(S) {
  if (S.regarde) return; S.regarde = true; const W = S.W, avant = S.vue, r0 = S.retroVu; W.retro(null); if (Engine.xfade) Engine.xfade(260); W.vue('bord'); W.aide(null); S.gelTete = S.gel; S.gel = 'tout'; $('#piOeil').classList.add('on');
  const A = S.V.rap === 'R' || S.L.sens === 'R' ? [1.15, 2.95, 4.45] : [0.75, 0, -1.25];   // à gauche ; droit derrière (ou devant) ; l'angle mort à droite
  if (calme()) { W.tete(A[1]); await wait(1500); } else { W.tete(A[0]); await wait(520); for (let k = 0; k < 2; k++) { await tourneVers(S, A[k], A[k + 1], 640); await wait(480); } }
  if (!vif(S)) return; if (Engine.xfade) Engine.xfade(260); W.vue(avant); W.tete(avant === 'bord' && S.V.rap === 'R' ? 2.95 : null); S.retroVu = r0; W.retro(r0 || null); S.gel = S.gelTete; S.regarde = false; $('#piOeil').classList.remove('on'); $('#piOeil').classList.add('vu'); if (S.J) S.J.regarde = true; S.vuTout = S.vuSeul = true; if (S.montreAide) S.montreAide();
}
const tourneVers = (S, a, b, ms) => new Promise(r => { let t = 0; const off = S.W.onTick(dt => { t += dt * 1000; const u = Math.min(1, t / ms), e = u * u * (3 - 2 * u); S.W.tete(a + (b - a) * e); if (u >= 1 || !vif(S)) { off(); r(); } }); });
/* de sa place, ou de dehors. Sur la route, on s'assoit au volant dès qu'on conduit ; pour se garer, on voit d'abord d'en haut. */
function assoit(S, bord) { S.vue = bord ? 'bord' : S.W.base; S.W.vue(S.vue); S.W.tete(bord && S.V.rap === 'R' ? 2.95 : null); $('#s-piste').classList.toggle('siege', bord); const b = $('#piVue'); b.innerHTML = bord ? AVION : SIEGE; b.setAttribute('aria-pressed', String(bord)); b.setAttribute('aria-label', bord ? 'Voir de dehors' : 'Voir de ma place'); }
/* ce qu'on longe à droite, on le suit des yeux, comme en vrai */
function suitDesYeux(S, dt) { if (S.vue !== 'bord' || S.regarde || !S.L.plotY) return; const dx = 4.35 - (S.P.x - 0.36), dy = S.L.plotY - (S.P.y + 1.4), an = Math.atan2(dx, dy), but = dy > -3 && dy < 26 ? -Math.max(0, Math.min(0.66, an - 0.2 * Math.max(0, 1 - an / 1.2))) : 0; S.yeux = (S.yeux || 0) + (but - (S.yeux || 0)) * (1 - Math.exp(-dt * 5)); S.W.tete(Math.abs(S.yeux) < 0.004 ? null : S.yeux); }
const retro = (S, c) => { S.retroVu = c; if (!S.regarde) S.W.retro(c); };

/* ============================== 1. la manœuvre, vue d'en haut ============================== */
const surDe = S => (S.phase === 'regarde' ? 'Regarde, je te montre' : `Geste ${S.vus} sur ${S.L.gestes.length - (S.sautes || 0)}`);
/* la grande pédale : on la tient, elle roule au pas ; on la lâche, elle s'arrête. Plot dose les pieds, et on les voit faire dans la leçon « Démarrer ». */
const PAS_MAX = 0.95, allure = S => (S.L.id !== 'tourner' ? (Math.abs(S.C.vol) < 0.12 ? (S.V.rap === 'R' ? (S.phase === 'avec' ? 1.25 : PAS_MAX) : S.phase === 'avec' ? 1.7 : 1.3) : S.phase === 'avec' ? 1.1 : PAS_MAX) : Math.abs(S.C.vol) < 0.12 ? (S.phase === 'seul' ? 1.8 : 2.5) : 1.35);
/* avec l'aide, la voiture ralentit et s'arrête juste où il faut : on a le temps de lire la suite. Elle repart quand le doigt se repose */
const resteA = S => { const g = S.phase === 'seul' && S.indice && !S.L.route && S.L.gestes[S.ix]; return g && g.k === 'va' && !S.perdu && !S.mur ? Math.max(0, Math.abs(g.m) - S.fait) : null; };
function auDoigt(S) { S.pilote = dt => { if (!S.C.roule) S.stop = false; const V = S.V, g = S.g, presque = S.phase === 'avec' && g && g.k === 'va' && !S.arrive && S.d > 0.3 && Math.abs(g.m) - S.d < 0.5, roule1 = (S.C.roule || presque) && !S.stop && V.rap !== 'P' && V.rap !== 'N' && S.gel !== 'tout', c = roule1 ? auPas(S) : { frein: 1, emb: 1 }, k = roule1 ? 1.5 : 9; for (const p of ['frein', 'emb']) if (c[p] !== undefined && !(p === 'emb' && S.m === 'auto')) V[p] += Math.max(-k * dt, Math.min(k * dt, c[p] - V[p])); V.gaz = 0; const s = V.rap === 'R' ? -1 : 1, r = resteA(S), m = r === null ? allure(S) : Math.min(allure(S), Math.sqrt(2.4 * r) + 0.08); if (roule1 && m > PAS_MAX && V.v * s > 0.6 && V.v * s < m) V.v += s * 1.2 * dt; if (V.v * s > m) V.v = s * m; }; }
const auPas = S => (S.m === 'auto' ? { frein: S.V.rap === 'D' && S.L.id === 'tourner' ? 0.05 : 0.17 } : { frein: 0, emb: S.V.rap === 'R' ? 0.53 : S.L.id === 'tourner' ? 0.45 : 0.5 });
/* la voiture suit exactement la ligne ; au repère, Plot freine */
function trajet(S, g) {
  const M = Math.abs(g.m), s = Math.sign(g.m), V = S.V; S.d = 0; S.arrive = false;
  S.chemin = dt => { if (S.arrive) { V.v = 0; return; } const reste = M - S.d, vmax = Math.sqrt(2 * 1.5 * Math.max(0, reste)) + 0.02; if (V.v * s < 0) V.v = 0; if (Math.abs(V.v) > vmax) { V.v = s * vmax; } S.d = Math.min(M, S.d + Math.abs(V.v) * dt); S.P = roule(g.de, g.vol, s * S.d); if (M - S.d < 0.006) { S.P = { ...g.a }; S.arrive = true; V.v = 0; } };
}
async function regarde(S) {
  const tok = ++S.tok, L = S.L, ok = () => vif(S) && S.tok === tok, V = S.V; S.C.libre = S.C.volLibre = false; $('#piBord').classList.add('demo'); passer(S, va => { S.tok++; commence(L.id, 'avec', false, true); }, 'Essayer'); S.pilote = () => {};
  // rien que la voiture et le volant : ni levier, ni pédales, ni tête qui tourne. On retient l'ordre, on fera les gestes juste après.
  const G = L.gestes.filter(g => g.k === 'va' || g.k === 'vol' || (g.k === 'oeil' && L.sens === 'R')); let ar = false;
  const passeR = r => { V.emb = S.m === 'auto' ? 0 : 1; V.frein = 1; V.passe(r); };
  await wait(400);
  for (let i = 0; i < G.length; i++) {
    const g = G[i]; if (!ok()) return; S.g = g; S.i = i; poseJauge($('#piPied'), i / G.length); const recule = g.k === 'va' ? g.m < 0 : g.k === 'oeil' ? true : (G.slice(i).find(x => x.k === 'va') || { m: 1 }).m < 0;
    if (recule !== ar) { ar = recule; } passeR(ar ? 'R' : S.m === 'auto' ? 'D' : '1');
    if (g.k === 'va') { S.W.aide({ trace: Math.sign(g.m), but: g.a, repere: g.repere }); retro(S, g.m < 0 ? g.retro || L.retro : null); } else if (g.k === 'vol') S.W.aide({ trace: ar ? -1 : 1 });
    const voix = dire(S, g.k === 'oeil' ? 'Marche arrière. Regarde derrière toi.' : g.dit, { sur: surDe(S) }); await wait(700); if (!ok()) return;
    if (g.k === 'vol') { S.C.butVol(g.v); await tourneVol(S, g.v, 1600); S.C.butVol(null); await wait(650); }
    else if (g.k === 'va') { trajet(S, g); const c = auPas(S); S.pilote = dt => { for (const p of ['frein', 'emb']) if (c[p] !== undefined && !(p === 'emb' && S.m === 'auto')) V[p] += Math.max(-1.5 * dt, Math.min(1.5 * dt, c[p] - V[p])); const s = Math.sign(g.m), m = Math.abs(g.vol) > 0.4 ? 1.45 : 2.3; if (Math.abs(g.vol) < 0.4 && V.v * s < m && V.v * s > 0.5) V.v += s * 1.1 * dt; if (V.v * s > m) V.v = s * m; }; await jusqua(S, () => S.arrive, 0, 60); if (!ok()) return; S.pilote = () => {}; tient(S); S.chemin = null; await wait(350); S.W.aide(null); }
    await voix; if (!ok()) return; await wait(g.k === 'oeil' ? 1200 : 250);
  }
  S.suit = null; S.W.arret(null); poseJauge($('#piPied'), 1); await wait(900); if (ok()) fin(S);
}
const tourneVol = (S, v, ms) => new Promise(r => { const a = S.C.vol; let t = 0; const off = S.W.onTick(dt => { t += dt * 1000; const u = Math.min(1, t / ms), e = u * u * (3 - 2 * u); S.C.tourne(a + (v - a) * e); if (u >= 1 || !vif(S)) { off(); r(); } }); });
const passer = (S, f, t = 'Recommencer') => { const b = $('#piPasser'); b.hidden = !f; b.innerHTML = `${esc(t)}${t === 'Recommencer' ? '' : CHEV}`; b.onclick = f ? () => { haptic(); Sound.ui('tap'); f(); } : null; };
/* à 30, l'allure est tenue toute seule tant qu'on n'a touché aucune pédale */
async function croisiere(S, repere, avec) {
  const V = S.V, v = S.L.etat.v, libre = () => S.C.frein > 0.04 || S.C.emb > 0.04 || S.C.gaz > 0.04; S.croise = true; S.pilote = () => { if (libre()) { S.pilote = null; S.croise = false; versV(S); return; } V.v = v; V.w = 230; V.gaz = V.frein = 0; };
  await jusqua(S, () => !S.pilote || (avec ? repere() : false));
}

/* ============================== 2. avec Plot : un geste à la fois, et le temps attend ============================== */
/* la commande d'un geste, et le doigt qui la montre */
const cible = g => (g.k === 'rap' ? '=' + g.r : g.k === 'ped' ? g.vise : g.k), doigtDe = (S, g) => (g.k === 'rap' ? { k: '=' + g.r } : g.k === 'oeil' ? { el: $('#piOeil') } : g.k === 'vol' ? { k: 'vol', v: g.v } : g.k === 'va' ? (S.simple ? { k: 'va' } : S.m === 'auto' ? { k: 'frein', a: 0.16 } : { k: 'emb', a: 0.5 }) : g.vise === 'fam' ? { k: 'fam' } : { k: g.vise, a: g.demo[g.vise] ?? 1 });
const actifsDe = (S, g) => (g.k === 'rap' ? (S.L.route || S.simple ? ['lev'] : ['lev', 'emb', 'frein']) : g.k === 'oeil' ? [] : g.k === 'vol' ? ['vol'] : g.k === 'va' ? (S.simple ? ['va'] : ['emb', 'frein', 'gaz']) : [g.vise, g.aussi, ...(g.demo.gaz === 0 && g.vise !== 'gaz' ? ['gaz'] : [])].filter(Boolean));
/* le doigt reste tant qu'on n'a pas touché la commande, et revient si on ne fait plus rien ; au bout d'un moment, Plot redit la phrase */
function guide(S, g, dg = doigtDe(S, g)) {
  let la = true, redit = 0, fixe = 0, vu = null, faux = 0; S.C.doigt(dg); S.muet = 0;
  S.guette = dt => {
    // il appuie sur l'accélérateur alors qu'on attend le frein (ou l'embrayage) : une phrase, et le doigt orange revient au bon endroit
    faux = S.C.tient === 'gaz' && g.k === 'ped' && g.vise !== 'gaz' && g.aussi !== 'gaz' ? faux + dt : 0;
    if (faux > (S.touche === 'gaz' ? 0.35 : 0.9)) { faux = -4; haptic('ko'); reprise1(S, S.touche === 'gaz' && g.vise === 'frein' ? 'Ça, c’est l’accélérateur. Le frein est à gauche.' : 'Lâche l’accélérateur.', true); S.C.doigt(dg); la = true; return; }
     const actif = S.C.tient || S.C.roule || S.C.main, q = S.C.main ? S.C.vol : S.C.tient ? S.C[S.C.tient] : null;
    if (q === null) { fixe = 0; vu = null; } else if (vu !== null && Math.abs(q - vu) < 0.006) { fixe += dt; if (fixe > 1.3) { fixe = -4; reprise1(S, (S.corrige && S.corrige()) || autrePied(S, g)); } } else { fixe = Math.min(0, fixe); vu = q; }
    if (actif && la && !(S.C.tient === 'gaz' && g.vise !== 'gaz')) { la = false; S.C.doigt(null); } else if (!actif && !la && S.muet > 2.2) { la = true; S.C.doigt(dg); } if (!actif && S.touche && S.muet > 1.3 && S.muet < 1.3 + dt * 1.5 && S.corrige) reprise1(S, S.corrige()); redit = actif ? 0 : redit + dt; if (redit > 11) { redit = -1e9; lire(parle(g.dit)); } };
}
/* le doigt est resté sur la pédale d'avant */
const autrePied = (S, g) => { const k = S.C.tient; if (!k || k === g.vise || k === g.aussi) return ''; return k === 'gaz' ? 'Lâche l’accélérateur.' : `Tu peux lever le doigt : ${k === 'emb' ? 'l’embrayage' : 'le frein'} reste en place.`; };
const finGuide = S => { S.guette = null; S.corrige = null; S.C.doigt(null); };
/* la zone où poser le pied, quand la phrase en parle : la même avec Plot et sans aide */
const zoneDe = g => { const z = g && g.k === 'ped' ? g.demo[g.vise] : null; return typeof z !== 'number' ? null : g.borne ? g.borne : g.vise === 'emb' && z > 0.1 && z < 0.9 ? [z - 0.1, z + 0.12] : g.vise === 'frein' && z > 0.1 && z < 0.9 ? [z - 0.13, z + 0.13] : null; };
/* il s'est arrêté à côté du but : on lui dit de quel côté corriger, jamais seulement « refais » */
const corrigeDe = (S, g) => () => {
  const C = S.C, cote = x => (x > 0 ? 'droite' : 'gauche');
  if (g.k === 'va') return S.arrive || Math.abs(g.m) - (S.d || 0) < 0.05 ? '' : S.simple ? 'Pas encore : garde le doigt appuyé.' : '';
  if (g.k === 'vol') {
    const e = g.v - C.vol, loin = Math.abs(e) > 0.4; if (Math.abs(e) < 0.15) return '';
    if (g.v === 0) return Math.sign(C.vol) === Math.sign(g.volDe) ? (loin ? `Tourne encore à ${cote(e)}, jusqu’au milieu.` : 'Encore un peu, jusqu’au milieu.') : `Un peu trop : reviens à ${cote(e)}.`;
    if (Math.sign(C.vol) === -Math.sign(g.v) && Math.abs(C.vol) > 0.1) return `Pas de ce côté : tourne à ${cote(g.v)}.`;   // Moussa, à fond de l'autre côté, lisait « encore un peu »
    return Math.sign(e) !== Math.sign(g.v) ? `Un peu trop : reviens à ${cote(e)}.` : loin ? `Encore, à ${cote(e)}.` : `Encore un peu à ${cote(e)}.`;
  }
  if (g.k === 'ped' && g.demo.gaz === 0 && C.gaz > 0.1) return 'Lâche l’accélérateur.';
  if (g.k !== 'ped' || typeof g.demo[g.vise] !== 'number' || g.vise === 'gaz' || (S.touche !== g.vise && C.tient !== g.vise)) return '';   // il n'y a pas encore touché : le doigt orange montre, on ne corrige rien
  const z = g.demo[g.vise], c = C[g.vise]; return z === 1 ? (c < 0.92 ? 'Encore : jusqu’en bas.' : '') : z === 0 ? (c > 0.08 ? 'Encore : jusqu’en haut.' : '') : g.vise === 'frein' && c < z - 0.13 ? 'Appuie un peu plus.' : '';
};
/* une distance qui se lit : de dix en dix au loin, puis de cinq en cinq, puis de deux en deux (Karim : « ça défile, je ne lis pas ») */
export const paliers = d => (d > 30 ? Math.ceil(d / 10) * 10 : d > 8 ? Math.ceil(d / 5) * 5 : Math.max(2, Math.ceil(d / 2) * 2));
/* la zone bleue passe sous le capot quand on arrive dessus : on dit où elle est */
function loinDe(S) { const Z = S.L.decor.zone, y = S.P.y + AUTO.av; if (S.indice || (!Z && !S.L.plotY) || S.V.v < 0.3) return; const d = (Z ? Z[0] - ZONE.avant : S.L.plotY) - y; aide(S, Z ? (d > 0.4 ? `Zone bleue dans ${paliers(d)} m` : y < Z[0] - 0.3 ? 'Avance encore, pour y entrer en entier.' : y < Z[1] ? 'Tu es dedans : arrête-toi.' : 'Tu l’as dépassée.') : d > 0.4 ? `Poteau dans ${paliers(d)} m` : ''); }
async function avec(S) {
  const tok = ++S.tok, L = S.L, C = S.C, V = S.V, ok = () => vif(S) && S.tok === tok, n = L.gestes.length; $('#piBord').classList.remove('demo'); passer(S, null); C.libre = C.volLibre = true; S.gel = L.route ? null : 'tout'; S.suit = null; S.pilote = null; if (S.simple) auDoigt(S); S.surCale = null; S.retenu = false;
  S.vus = S.sautes = 0; if (L.route) S.but = S.temps = 0;   // on lit d'abord, rien ne bouge
  C.actifs([]); poseJauge($('#piPied'), 0); if (S.debut !== false) { S.debut = false; aide(S, ''); await Promise.race([dire(S, L.but, { sur: `${n} gestes. Prends ton temps` }).then(() => wait(500)), new Promise(r => { S.intro = r; })]); S.intro = null; if (!ok()) return; taire(); }   // il touche une commande : on ne le fait pas attendre
  for (let i = 0; i < n; i++) {
    const g = L.gestes[i]; if (!ok()) return; S.g = g; S.i = i; S.consigne = g.dit; S.touche = null; const t1 = performance.now(); poseJauge($('#piPied'), i / n); if (S.aideGeste) { S.aideGeste = false; petite(S, '', true); } else aide(S, ''); C.zone(null); C.montre(null); C.butVol(null); $('#piDit').classList.remove('al');
    if (g.k === 'croise') { S.vus++; S.but = 0; C.actifs([]); S.P.y = S.reprises ? 25 : 14; S.W.net(S.P); S.W.moteur(V); if (S.reprises) { dire(S, 'On y retourne : attends mon signal.', { sur: surDe(S) }); await wait(700); } else { await dire(S, g.dit, { sur: surDe(S) }); await wait(400); } if (!ok()) return; S.but = 1; await croisiere(S, () => S.P.y >= g.jusqua, true); continue; }
    if (g.k === 'laisse') { if (S.P.y > g.jusqua - 1.6) { S.sautes++; continue; } S.vus++; S.but = 0; C.lache(); C.gaz = 0; C.maj(); C.actifs([]); await dire(S, g.dit, { sur: surDe(S) }); if (!ok()) return; S.but = 1; S.suit = () => loinDe(S); await jusqua(S, () => S.P.y >= g.jusqua, 0, 14); S.suit = null; aide(S, ''); continue; }
    // le temps s'arrête dès que la voiture roule et qu'il y a du nouveau à lire
    if (g.k === 'ped' && g.demo.frein === 0 && g.vise !== 'frein' && C.frein > 0.06) { C.frein = 0; C.maj(); }   // le pied droit quitte le frein : l'étape d'après en a besoin
    if (g.k === 'ped' && i && g.attend(V)) { S.sautes++; continue; }   // déjà fait : la phrase n'aurait fait que passer
    S.but = L.route && !g.coule ? 0 : 1; S.corrige = corrigeDe(S, g); S.vus++; dire(S, g.dit, { sur: surDe(S) }).then(() => { if (g.aide && ok() && S.g === g && !S.touche) lire(parle(g.aide)); }); C.actifs(actifsDe(S, g)); C.montre(cible(g)); if (g.aide) (g.k === 'vol' ? aideTenue : aide)(S, g.aide);
    if (g.k === 'vol' && Math.abs(g.v) === 1 && !S.ditTour) { S.ditTour = true; aideTenue(S, 'En vraie voiture : environ un tour et demi.'); }
    if (g.k === 'rap') { guide(S, g); await jusqua(S, () => V.rap === g.r); }
    else if (g.k === 'oeil') { S.vuTout = false; $('#piOeil').classList.add('vise'); guide(S, g); await jusqua(S, () => S.regarde || S.vuTout); finGuide(S); await jusqua(S, () => S.vuTout); $('#piOeil').classList.remove('vise'); }
    else if (g.k === 'vol') {
      S.gel = 'tout'; S.W.aide({ trace: V.rap === 'R' ? -1 : 1 }); C.butVol(g.v); guide(S, g); await jusqua(S, () => Math.abs(C.vol - g.v) < (g.v === 0 ? 0.28 : 0.15) && !C.main, 0.1); if (!ok()) return; finGuide(S); C.volLibre = false; await tourneVol(S, g.v, 220); C.volLibre = true; C.butVol(null);
    } else if (g.k === 'va') {
      S.montreAide = () => S.W.aide({ trace: Math.sign(g.m), but: g.a, repere: g.repere }); S.montreAide(); retro(S, g.m < 0 ? g.retro || L.retro : null); trajet(S, g); S.gel = null; guide(S, g); if (!S.simple) S.pilote = null;
      if (S.simple && !S.ditSimple) { S.ditSimple = true; aideTenue(S, 'Je m’occupe des pédales. Toi, pense au volant.'); if (g.aide) wait(S.aideFin - performance.now()).then(() => { if (ok() && S.g === g && !S.arrive) aide(S, g.aide); }); }
      else if (!g.aide) aide(S, S.simple && !S.ditPieds ? (S.ditPieds = true, S.m === 'auto' ? 'En vraie voiture : tu relâches un peu le frein.' : 'En vraie voiture : l’embrayage à mi-hauteur.') : '');
      await jusqua(S, () => S.arrive); if (!ok()) return; tient(S); V.v = 0; S.chemin = null; S.gel = 'tout'; S.montreAide = null; finGuide(S); if (g.repere) { C.actifs([]); C.montre(null); aide(S, ''); const t = g.ici || 'C’est ici : regarde ton repère.'; await Promise.race([Promise.all([dire(S, t).then(() => wait(350)), wait(document.documentElement.classList.contains('grand') ? 1500 + t.length * 62 : 1100 + t.length * 42)]), new Promise(r => { S.intro = r; })]); S.intro = null; if (!ok()) return; taire(); } S.W.aide(null);
    } else if (g.k === 'ped') {
      const D = g.demo, z = D[g.vise]; if (typeof z === 'number') C.zone(g.vise, zoneDe(g));
      if (g.cible) S.suit = () => S.W.arret(V.frein > 0.12 && V.v > 0.3 ? S.P.y + AUTO.av + V.v ** 2 / (2 * Math.max(0.6, 9500 * V.frein ** 2 / 1150)) : null);
      // le bon pied est posé là où il faut : le temps coule ; il n'y est plus : le temps attend
      const pose = () => (C.tient ? C.tient === g.vise || (D.gaz === 0 && C.tient !== 'gaz' && C[g.vise] > 0.2) : g.vise === 'fam' ? false : g.vise === 'gaz' ? false : g.vise === 'frein' && z > 0 ? V.frein > 0.2 : typeof z === 'number' && z > 0.1 && z < 0.9 ? Math.abs(C.emb - z) < 0.16 : g.vise !== 'gaz' && z === 0 ? C[g.vise] < 0.1 : g.vise !== 'gaz' && z === 1 ? C[g.vise] > 0.9 : false);
      // la pédale est tout près, mais pas dans la zone : on dit dans quel sens la bouger
      const zone = g.vise === 'emb' && z > 0.1 && z < 0.9; let loin = 0;
      guide(S, g); const reveil = S.guette; S.guette = dt => { reveil(dt); if (L.route && !g.coule) S.but = pose() || S.muet < 0.5 && S.touche === g.vise ? 1 : 0; if (zone) { const a = g.borne || [z - 0.1, z + 0.12], h = C.emb > a[1], b = C.emb < a[0]; loin = (h || b) && S.touche ? loin + dt : 0; if (loin > 1.8) { loin = -2; reprise1(S, h ? 'Encore un peu plus haut.' : 'Un peu plus bas.'); } } };
      const doux = /doucement/.test(g.dit) && g.vise === 'emb' && z === 0; let tDoux = 0; if (doux) { const f = S.guette; S.guette = dt => { f(dt); if (C.emb < 0.9 && C.emb > 0.08) tDoux += dt; }; }
      const recule = () => L.id === 'cote' && V.recul > 0.7; await jusqua(S, () => g.attend(V) || recule(), g.tient || 0); if (!ok()) return;
      if (recule()) { S.but = 1; finGuide(S); tient(S); V.v = 0; V.recul = 0; await alerte(S, 'Elle a reculé. On recommence, tranquillement.', 2400); if (!ok()) return; return avecDeNouveau(S); }
      if (doux && tDoux < 0.55) aideTenue(S, 'Plus doucement la prochaine fois : compte deux secondes.');
      if (zone && g.borne) { C.emb = z; C.maj(); }
      // l'arrêt pile se juge à l'arrêt, pas après le point mort : on recommence tant que le poteau n'est pas entre l'avant et l'arrière
      if (L.plotY && Math.abs(V.v) < 0.05 && !position(L, S.P).dans) { finGuide(S); C.actifs([]); { const q = position(L, S.P); await alerte(S, q.court ? `Il manquait ${enM(q.ecart)}. On recommence, en freinant moins fort.` : `Poteau dépassé de ${enM(q.ecart)}. On recommence, en freinant plus tôt.`, 3200); } if (ok()) avecDeNouveau(S); return; }
    }
    if (!ok()) return; finGuide(S); C.montre(null); C.bravo(cible(g)); vibre('moyen'); Sound.ui('tick'); { const file = i + 1 < n && L.gestes[i + 1].coule ? 1 : 0, reste = 1300 + g.dit.length * 22 - (performance.now() - t1); if (reste > 650) { if (L.route) S.but = 0; await wait(reste - 650); if (!ok()) return; } if (L.route) S.but = file; } await wait(650);
  }
  if (!ok()) return; S.but = 1; S.suit = null; S.W.arret(null); C.montre(null); C.zone(null); aide(S, ''); poseJauge($('#piPied'), 1);
  note(S.m, L.id, { avec: true }); await wait(300); if (ok()) fin(S);
}
const avecDeNouveau = S => { if (!vif(S)) return; S.reprises = (S.reprises || 0) + 1; if (Engine.xfade) Engine.xfade(420); remet(S); avec(S); };

/* ============================== 3. tout seul ============================== */
const SEUL = { bataille: 'Gare-toi en bataille, en marche arrière.', creneau: 'Fais ton créneau.', epi: 'Gare-toi en épi, en marche arrière.', 'epi-avant': 'Gare-toi en épi, en avant.', arriere: 'Recule jusqu’au plot, près du trottoir.', courbe: 'Recule dans la rue à droite, jusqu’au plot.', 'demi-tour': 'Fais demi-tour en trois temps.', tourner: 'Prends à droite, puis à gauche.' };
/* le piéton de la leçon : il passe derrière quand on s'apprête à reculer */
const PASSANT = { bataille: [[7.4, 0.3], [-9, 1.2], 11500], creneau: [[3.4, -0.4], [-9.4, -0.4], 9200], epi: [[6.6, -1.8], [-4.2, 2.2], 8200], arriere: [[5.4, -4.6], [-6, -4.6], 8200], courbe: [[8.4, 1.4], [8.4, -13], 10000] };
/* où il en est dans la suite des gestes, sans rien lui dire : pour que l'indice soit le bon */
const perdue = (S, t) => erreur(S, t, 'Touche « Reprendre ».', () => !S.mur && !S.perdu, { reprise: true });
function suisGeste(S, dt) {
  const G = S.L.gestes, V = S.V, C = S.C, Z = S.L.decor.zone;
  // la zone arrive : quel que soit le geste en cours, c'est le moment de s'arrêter
  if (Z && V.v > 0.5) { const stop = G.findIndex((x, i) => i && G[i - 1].k === 'laisse'); if (stop > 0 && S.ix < stop && Z[0] - (S.P.y + AUTO.av) < V.v ** 2 / 3 - 2.4) { S.ix = stop; S.fait = 0; if (S.indice || S.aidant) indice(S, true); } }
  // une manœuvre partie de travers : on ne donne plus les gestes d'après, on propose de reprendre au bon endroit
  if (!S.L.route) { const e = ecartChemin(S), p = e > (S.perdu ? 0.7 : 1.05); if (e > 2.4 && !S.perdu && !S.err) { S.perdu = true; const t = pourquoi(S); tient(S); V.v = 0; perdue(S, t); return; } S.tPerdu = p && Math.abs(V.v) < 0.05 ? (S.tPerdu || 0) + dt : p ? S.tPerdu : 0; if (p && S.tPerdu > 0.8 && !S.perdu) { S.perdu = true; perdue(S, pourquoi(S)); } else if (!p && S.perdu && !S.mur) S.perdu = false; }
  const g = G[S.ix]; if (!g || S.perdu) return; let fait = false;
  if (g.k === 'va') { const loinDu = Math.abs(C.vol - g.vol) > 0.15; if (loinDu && S.quitte == null) S.quitte = S.fait; else if (!loinDu) S.quitte = null; }
  if (g.k !== 'va' && S.hist && Math.abs(V.v) > 0.02) { S.hist.d += V.v * S.hist.s * dt; if (Math.abs(C.vol) < 0.25) S.hist.sans += Math.abs(V.v) * dt; }   // il roule encore, alors qu'il devait passer à autre chose
  if (g.k === 'rap') fait = V.rap === g.r; else if (g.k === 'oeil') fait = (S.J.regarde && S.vuSeul) || (S.L.sens !== 'R' && (C.main || Math.abs(C.vol) > 0.12));   // en avant, il peut tourner sans avoir regardé : on ne reste pas bloqué là
  else if (g.k === 'croise' || g.k === 'laisse') fait = (!Z && S.P.y >= g.jusqua) || C.frein > 0.05; else if (g.k === 'ped') fait = (g.borne ? V.emb <= 0.5 && V.emb > g.borne[0] - 0.02 : g.attend(V)) && !V.cale;
  else if (g.k === 'vol') fait = Math.abs(C.vol - g.v) < 0.13 && !C.main; else if (g.k === 'va') { if (V.v * g.m > 0) S.fait += Math.abs(V.v) * dt; const suit = G[S.ix + 1], M = Math.abs(g.m); fait = S.fait > M - 0.04 || (S.fait > M - 0.45 && Math.abs(V.v) < 0.04 && !C.roule) || (S.fait > M * 0.6 && suit && suit.k === 'vol' && C.main); }
  if (fait && S.ix < G.length - 1) { if (g.k === 'va') { if (S.indice && S.simple) S.stop = C.roule; const n = G[S.ix + 1]; S.hist = { sans: 0, d: (S.quitte ?? S.fait) - Math.abs(g.m), s: Math.sign(g.m), droit: !!n && n.k === 'vol' && n.v === 0, levier: !!n && n.k === 'rap' }; } S.ix++; S.fait = 0; S.quitte = null; S.vuSeul = false; const suit = S.L.route && S.aidant; if (S.indice || suit) indice(S, !!suit); } else if (S.indice && conseil(S).t !== S.conseil) indice(S, true);
  const bouge = Math.abs(V.v) > 0.05 || C.tient || C.main || C.roule || S.regarde; S.calme = bouge ? 0 : (S.calme || 0) + dt; if (S.calme > 9 && !S.indice && !S.la && !S.blanc) indice(S, true);   // il ne fait plus rien : on l'aide sans attendre qu'il demande
}
/* un geste déjà fait ne se redit pas (Tom, frein relâché, entendait « relâche le frein ») */
const dejaFait = (S, g) => (g.k === 'rap' ? S.V.rap === g.r : g.k === 'ped' && !g.borne && !S.V.cale && g.attend(S.V));
/* une erreur, sans aide : un seul message, dit en entier avec ce qu'il faut faire, et qui reste tant qu'on n'a pas agi (Nour et Hugo voyaient
   trois phrases se chasser). fini : vrai quand c'est réparé ; reprise : le bouton remet la voiture au dernier bon endroit */
function erreur(S, t, faire, fini, { reprise = false, montre = null, doigt = null, oeil = false, apres = null } = {}) {
  if (S.blanc && reprise) { rateBlanc(S, t); return; }
  if (S.err) return; indice(S, false); S.al = (S.al || 0) + 1; const p = $('#piDit'), b = $('#piInd'); let t0 = 0;
  petite(S, faire, true); p.innerHTML = fr(t); p.classList.remove('neuf'); p.classList.add('al'); S.dernier = t; haptic('ko'); lire(parle(`${t} ${faire}`), false);
  b.hidden = !reprise; b.textContent = reprise ? 'Reprendre' : 'Aide-moi'; if (reprise) { appelle(); retro(S, null); S.C.actifs([]); }   // plus rien ne répond, sauf « Reprendre » (Karim : la voiture reculait encore, pédale grisée)
  S.C.montre(montre); S.C.doigt(doigt); $('#piOeil').classList.toggle('vise', oeil); bloque(S, reprise); S.err = { reprise, apres, pas: dt => { t0 += dt; if (t0 > 0.9 && fini()) repare(S); } };
}
const bloque = (S, oui) => { $('#s-piste').classList.toggle('bloque', oui); if (!oui) { $('#piInd').classList.remove('appel'); if (S.phase === 'seul') S.C.actifs(null); } };   // bloqué : « Reprendre » est le seul bouton plein, la grande pédale s'efface
const appelle = () => { const b = $('#piInd'); b.classList.remove('appel'); void b.offsetWidth; b.classList.add('appel'); };
function repare(S) { const e = S.err; if (!e) return; S.err = null; bloque(S, false); S.aideFin = 0; $('#piDit').classList.remove('al'); dire(S, S.consigne, { voix: false }); indice(S, false); if (e.apres) e.apres(); }
/* pourquoi c'est mal parti : ce que la main a fait de travers, dit simplement. Le bouton « Reprendre » fait le reste.
   S.hist : le dernier trajet fini { d : de combien de mètres il l'a dépassé (négatif : reparti dans l'autre sens), s : son sens } */
const bout = d => (Math.abs(d) < 0.8 ? 'un peu' : `${Math.round(Math.abs(d))} m`);
function pourquoi(S) {
  S.refaire = false; const la1 = t => { S.refaire = true; return t; };   // la faute vient du trajet d'avant : « Reprendre » le fait refaire
  const G = S.L.gestes, g = G[Math.min(S.ix, G.length - 1)], c = S.C.vol, h = S.hist, suit = G.slice(S.ix), va1 = suit.find(x => x.k === 'va'), vol1 = suit.find(x => x.k === 'vol'), sens = m => (m > 0 ? 'avanc' : 'recul');
  const veut = g.k === 'vol' ? g.v : g.k === 'va' ? g.vol : vol1 ? vol1.v : 0;
  if (Math.abs(c) > 0.2 && Math.abs(veut) > 0.2 && Math.sign(c) !== Math.sign(veut)) return 'Volant tourné du mauvais côté.';
  if (g.k === 'va') {
    const M = Math.abs(g.m), manque = M - S.fait, r = S.V.rap === 'R' ? -1 : 1;
    if (r !== Math.sign(g.m) && manque > 0.4) return `Il fallait ${sens(g.m)}er ${bout(manque)} de plus.`;
    if (Math.abs(c - g.vol) > 0.15) {
      if (Math.abs(g.vol) < 0.05) return vol1 && Math.sign(vol1.v) === Math.sign(c) && (S.quitte ?? S.fait) < M * 0.92 ? 'Volant tourné trop tôt.' : 'Volant pas remis au milieu.';
      return Math.abs(c) > Math.abs(g.vol) ? 'Volant trop tourné.' : (S.quitte ?? 0) > M * 0.25 && vol1 && Math.abs(vol1.v) < 0.05 ? 'Volant remis au milieu trop tôt.' : 'Volant pas assez tourné.';
    }
  } else if (Math.abs(veut) > 0.12) {
    if (h && h.d < -0.5 && h.sans > 0.6 * -h.d) return Math.abs(c) <= 0.12 ? `Tu as ${sens(va1 ? va1.m : -1)}é sans tourner le volant.` : `Volant tourné ${bout(h.sans)} trop tard.`;
    if (Math.abs(c) > 0.12 && Math.abs(c) < Math.abs(veut) - 0.15) return 'Volant pas assez tourné.'; if (Math.abs(c) > Math.abs(veut) + 0.2) return 'Volant trop tourné.';
    if (h && h.d > 0.3 && !h.levier && Math.abs(c) <= 0.12) return la1(`Tu as ${sens(h.s)}é ${bout(h.d)} trop loin.`);
    if (h && h.d < -0.3 && Math.abs(c) <= 0.12) return `Tu as ${sens(va1 ? va1.m : -1)}é sans tourner le volant.`;
  } else if (Math.abs(c) > 0.12) return h && h.d > 0.3 && (!va1 || Math.sign(va1.m) !== h.s) ? la1(`Tu as ${sens(h.s)}é ${bout(h.d)} de trop.`) : g.k === 'vol' && g.v === 0 && Math.sign(c) === -Math.sign(g.volDe) && Math.abs(c) > 0.2 ? 'Volant trop tourné, au-delà du milieu.' : la1('Volant remis au milieu trop tard.');   // ensuite on repart dans l'autre sens : ce n'est pas le volant, c'est l'arrêt
  if (g.k === 'va' && Math.abs(g.vol) < 0.05 && Math.abs(c) > 0.045) return 'Volant pas tout à fait remis au milieu.';
  if (h && Math.abs(h.d) > 0.3) return la1(h.levier ? (h.d > 0 ? `Tu as ${sens(h.s)}é ${bout(h.d)} de trop.` : `Il fallait ${sens(h.s)}er ${bout(h.d)} de plus.`) : `Volant ${h.droit ? 'remis au milieu' : 'tourné'} ${bout(h.d)} trop ${h.d > 0 ? 'tard' : 'tôt'}.`);
  return S.mur ? 'Pas assez de place par là.' : 'Tu n’es plus sur le bon chemin.';
}
/* un coup de pouce qu'on ne voit pas : le volant est au bon cran, la voiture est presque bien placée, elle glisse doucement vers la bonne
   trajectoire. À 25 cm près, personne n'y arriverait du premier coup sur un téléphone (trois élèves sur trois ont raté) ; ici, 80 cm passent. */
function aimant(S, q, ds) {
  const g = S.L.gestes[S.ix]; if (!g || g.k !== 'va' || S.perdu || Math.sign(S.V.v) !== Math.sign(g.m) || Math.abs(S.C.vol - g.vol) > 0.16) return q;
  let b = null, m = 0.95; const n = Math.max(3, Math.ceil(Math.abs(g.m) / 0.15)); for (let i = 0; i <= n; i++) { const r = roule(g.de, g.vol, g.m * i / n), d = Math.hypot(r.x - q.x, r.y - q.y) + Math.abs(norme(r.a - q.a)) * 1.6; if (d < m) { m = d; b = r; } }
  if (!b) return q; const k = 1 - Math.exp(-ds / 2.2); return { x: q.x + (b.x - q.x) * k, y: q.y + (b.y - q.y) * k, a: q.a + norme(b.a - q.a) * k };
}
/* à quelle distance du bon chemin : des mètres, plus un peu si elle est de travers */
function ecartChemin(S) {
  const g = S.L.gestes[Math.min(S.ix, S.L.gestes.length - 1)], P = S.P, d = q => Math.hypot(P.x - q.x, P.y - q.y) + Math.abs(deg(norme(P.a - q.a))) * 0.035; if (!g || !g.de || S.la) return 0;
  if (g.k !== 'va') return d(g.de); let m = 1e9; const n = Math.max(2, Math.ceil(Math.abs(g.m) / 0.2)); for (let i = 0; i <= n; i++) m = Math.min(m, d(roule(g.de, g.vol, g.m * i / n))); return m;
}
/* on la remet au dernier bon endroit : là où cette étape commençait, volant et levier compris */
function reprend(S) {
  if (!vif(S)) return; S.err = null; bloque(S, false); S.aideFin = 0;
  const G = S.L.gestes; let i = Math.min(S.ix, G.length - 1); while (i > 0 && G[i - 1].k !== 'va') i--; if (i > 0 && S.refaire) i--; S.refaire = false;   // allé trop loin : il refait ce trajet-là, on ne le pose pas à l'arrivée (Karim)
  const g = G[i]; let r = S.L.etat.rap; for (let k = 0; k < i; k++) if (G[k].k === 'rap') r = G[k].r;
  if (Engine.xfade) Engine.xfade(480); tient(S); S.V.v = 0; S.mur = 0; S.P = { ...g.de }; S.V.rap = r; S.C.rapport(r); S.C.vol = g.volDe; S.C.maj(); S.W.net(S.P); S.W.moteur(S.V); S.W.volV = g.volDe; S.W.volant(g.volDe); S.ix = i; S.fait = 0; S.quitte = null; S.hist = null; S.perdu = false; S.tPerdu = 0; S.vuSeul = false; S.la = false; $('#piDit').classList.remove('al'); S.al = (S.al || 0) + 1; S.consigne = S.consigne0 || S.consigne; dire(S, S.consigne, { sur: surSeul(S), voix: false }); indice(S, true);
}
/* ce qu'il faudrait faire maintenant, vu où en est la voiture */
function conseil(S) {
  const { V, L } = S, G = L.gestes, g = S.la || S.gare ? G[G.length - 1] : G[S.ix], auto = S.m === 'auto', av = auto ? 'D' : '1', n = V.rap === 'R' ? -1 : 1;
  if (V.cale) return { t: 'Embrayage à fond : elle redémarre.', c: 'emb', d: { k: 'emb', a: 1 } };
  if (V.rap === 'R' && S.J && !S.J.regarde) return { t: 'Avant de reculer, touche « Regarder ».', c: null, d: { el: $('#piOeil') }, oeil: true, fige: true };
  if (L.route && !auto && Math.abs(V.v) < 0.3 && !S.gare && (V.rap === '2' || V.rap === '3')) return { t: 'Tu es à l’arrêt : repasse la première.', c: '=1', d: { k: '=1' } };
  if (L.id === 'cote' && !auto && V.recul > 0.12 && V.emb > 0.46 && !V.fam) return { t: 'Elle recule : remonte un peu plus l’embrayage.', c: 'emb', d: { k: 'emb', a: 0.42 } };
  if (S.la) return { t: '', c: auto ? '=P' : '=N', d: { k: auto ? '=P' : '=N' } };   // « C'est bon ? Passe sur P. » est déjà écrit au-dessus
  if (!g || (g.fin && !S.la && !L.route)) return { t: manque(S), c: null, d: null, tr: n };
  if (g.k === 'croise') return { t: 'Attends… je te dis quand freiner.', c: null, d: null }; if (g.k === 'laisse') return { t: g.dit, c: null, d: null };
  // le levier ne va pas avec le geste : il est parti dans l'autre sens trop tôt
  if (g.k === 'va' && !L.route) { const faut = g.m > 0 ? av : 'R'; if (V.rap !== faut) return { t: g.m > 0 ? (auto ? 'Pas encore assez loin : repasse sur D.' : 'Pas encore assez loin : repasse la première.') : (auto ? 'Passe sur R, la marche arrière.' : 'Passe la marche arrière.'), c: '=' + faut, d: { k: '=' + faut }, tr: Math.sign(g.m), but: g.a, repere: g.repere }; }
  return { t: g.dit, c: cible(g), d: doigtDe(S, g), z: zoneDe(g) ? [g.vise, zoneDe(g)] : null, oeil: g.k === 'oeil', tr: g.k === 'va' ? Math.sign(g.m) : g.k === 'vol' ? n : 0, but: g.k === 'va' ? g.a : null, repere: g.repere, fige: true };
}
/* il croit avoir fini : dire ce qui manque encore */
function manque(S) {
  const L = S.L, p = position(L, S.P); if (L.id === 'arriere' || L.id === 'courbe') return p.biais > 12 ? 'Pas encore droit : redresse en reculant.' : 'Pas encore : recule jusqu’au plot.'; if (L.id === 'demi-tour' || L.id === 'tourner') return p.biais > 12 ? 'Avance encore, pour te remettre droit.' : 'Avance encore un peu, dans ta voie.';
  return p.biais > 12 ? 'Tu es de travers : avance un peu, redresse, puis recommence.' : 'Pas encore dans la place : continue.';
}
/* sans aide, les premières fois : les lignes bleues montrent où ira la voiture, comme une caméra de recul. Une fois la leçon réussie, elles s'effacent */
const lignes = S => S.W.aide(S.lignes && !S.la && ['R', 'D', '1'].includes(S.V.rap) ? { trace: S.V.rap === 'R' ? -1 : 1 } : null);
function indice(S, on) {
  if (S.err) return; if (S.blanc) on = false;
  const C = S.C, b = $('#piInd'); S.indice = on; b.hidden = on || !!S.blanc; b.textContent = 'Aide-moi'; C.butVol(null); C.montre(null); C.doigt(null); C.zone(null); S.guette = null; S.but = 1; if (!S.L.route) lignes(S); $('#piOeil').classList.remove('vise'); if (!on) { S.conseil = null; aide(S, ''); return; }
  const q = conseil(S), g = S.L.gestes[S.ix]; S.conseil = q.t; const redit = memeMot(q.t, S.consigne); aide(S, redit ? '' : q.t); b.hidden = !q.reprise; b.textContent = q.reprise ? 'Reprendre' : 'Aide-moi'; if (g && g.k === 'vol' && q.t === g.dit) C.butVol(g.v); if (q.t && !redit && !$('#piDit').classList.contains('al')) { S.dernier = q.t; wait(320).then(() => { if (vif(S) && S.indice && S.conseil === q.t && !S.err && !(S.entendu && memeMot(S.entendu[0], q.t) && performance.now() - S.entendu[1] < 7000)) { S.entendu = [q.t, performance.now()]; lire(parle(q.t)); } }); } /* un geste fait aussitôt ne se dit pas : trois phrases se coupaient l'une l'autre */ C.montre(q.c); C.zone(q.z ? q.z[0] : null, q.z ? q.z[1] : null); C.doigt(q.d); if (q.oeil) $('#piOeil').classList.add('vise'); if (q.tr && !S.L.route) S.W.aide({ trace: q.tr, but: q.but || undefined, repere: q.repere });
  if (S.L.route) { if (q.fige && Math.abs(S.V.v) > 0.3) S.but = 0; }   // l'indice laisse le temps de lire : la voiture attend qu'on touche la commande
  S.guette = () => { if (C.tient || C.main || C.roule || S.regarde || S.touche2) { S.touche2 = false; C.doigt(null); S.but = 1; S.guette = null; } };
}
/* au permis blanc, on dit où l'on en est ; et une faute qui se reprend d'habitude met fin à l'exercice */
const surSeul = S => (S.blanc ? `Permis blanc · ${S.blanc.k + 1} sur ${S.blanc.L.length}` : 'Sans aide');
function rateBlanc(S, t) { if (S.rateB) return; S.rateB = true; S.tok++; S.suit = S.libre = null; tient(S); S.gel = 'tout'; indice(S, false); S.C.actifs([]); $('#piInd').hidden = true; petite(S, '', true); const p = $('#piDit'); p.innerHTML = fr(t); p.classList.remove('neuf'); p.classList.add('al'); S.dernier = t; haptic('ko'); lire(parle(t)); wait(2300).then(() => { if (vif(S)) { p.classList.remove('al'); fin(S, { ok: false, etoiles: 0, lignes: [], cause: t }); } }); }
async function seul(S) {
  const tok = ++S.tok, L = S.L, W = S.W, V = S.V, ok = () => vif(S) && S.tok === tok; $('#piBord').classList.remove('demo'); S.pilote = null; if (S.simple) auDoigt(S); S.C.libre = S.C.volLibre = true; S.C.actifs(null); S.gel = null; S.ix = 0; S.fait = 0; S.calme = 0; S.indice = false; S.vuSeul = false; S.aidant = false; S.gare = null; S.surDepart = null; $('#piInd').hidden = !!S.blanc; $('#piInd').textContent = 'Aide-moi'; $('#piInd').onclick = () => { haptic(); Sound.ui('tap'); if (S.err) { if (S.err.reprise) reprend(S); } else { S.aidant = !!L.route; indice(S, true); } }; S.perdu = false; S.tPerdu = 0; S.hist = null; S.quitte = null; S.g = null; S.suit = null; S.surCale = null; S.montreAide = null;
  const J = S.J = { simple: S.simple, touche: false, trottoir: false, cale: false, sec: false, regarde: false, recul: 0, regime: false, rapMax: 0 }; S.consigne = L.seul || SEUL[L.id]; passer(S, S.blanc ? null : () => { if (Engine.xfade) Engine.xfade(420); remet(S); seul(S); });
  poseJauge($('#piPied'), null); dire(S, S.consigne, { sur: surSeul(S) }); S.surCale = c => { const r = { demarrer: 3, vitesses: 1, cote: 2 }[L.id]; if (r && S.ix > r) S.ix = r; if (L.id === 'cote') { V.fam = true; S.C.main2(true); } erreur(S, CALE[c][0], 'Embrayage à fond : elle redémarre.', () => !V.cale, { montre: 'emb', doigt: { k: 'emb', a: 1 }, apres: () => { while (S.ix < L.gestes.length - 1 && dejaFait(S, L.gestes[S.ix])) S.ix++; indice(S, true); } }); };
  if (L.route) {
    // la zone (ou le poteau) est loin derrière : inutile de rouler dans le vide, on repart du début
    const bout = L.plotY ? L.plotY + AUTO.ar + 12 : L.decor.zone ? L.decor.zone[1] + 14 : 520; let rate = false;
    const depasse = () => { if (rate || S.P.y < bout) return rate; rate = true; if (S.blanc) { rateBlanc(S, L.plotY ? 'Poteau dépassé.' : L.decor.zone ? 'Zone bleue dépassée.' : 'C’est le bout de la route.'); return true; } tient(S); S.err = null; S.suit = null; S.consigne = ''; alerte(S, L.plotY ? 'Poteau dépassé. On recommence : freine bien avant.' : L.decor.zone ? 'Zone bleue dépassée. On recommence : freine plus tôt.' : 'C’est le bout de la route. On recommence.', 2600).then(() => { if (ok()) { if (Engine.xfade) Engine.xfade(420); remet(S); seul(S); } }); return true; };
    const ligne = () => { const g = L.gestes[S.ix]; W.arret(L.plotY && S.aidant && g && g.cible && V.frein > 0.12 && V.v > 0.3 ? S.P.y + AUTO.av + V.v ** 2 / (2 * Math.max(0.6, 9500 * V.frein ** 2 / 1150)) : null); };
    let parti = !!L.plotY, dernier = V.rap; S.suit = dt => { if (S.intro || depasse()) return; suisGeste(S, dt); ligne(); loinDe(S); if (Math.abs(V.v) > 1) parti = true; J.recul = Math.max(J.recul, V.recul); if (V.recul > 1.1) { if (S.blanc) { rateBlanc(S, 'Elle a reculé.'); return; } S.err = null; V.recul = 0; V.v = 0; if (Engine.xfade) Engine.xfade(480); S.P = { ...L.depart }; W.net(S.P); W.moteur(V); tient(S); if (S.m === 'manuelle') { V.fam = true; S.C.main2(true); V.frein = S.C.frein = 0; S.C.maj(); S.ix = 2; } else S.ix = 1; alerte(S, S.m === 'manuelle' ? 'Elle a reculé : l’embrayage n’était pas assez remonté.' : 'Elle a reculé : accélère dès que tu lâches le frein.', 3000); indice(S, true); return; } if (V.rap !== dernier) { if (+V.rap > +dernier && V.kmh > 3 && (S.tMax < 1500 || S.tMax > 4200)) J.regime = true; dernier = V.rap; S.tMax = 0; } S.tMax = Math.max(V.emb < 0.1 ? V.tours : 0, S.tMax || 0); const arrete1 = parti && Math.abs(V.v) < 0.03 && !S.C.gaz && !V.cale && S.P.y > 3, court = L.decor.zone && S.P.y + AUTO.av < L.decor.zone[0] - 0.3; if (arrete1 && court) { if (!S.court) { S.court = true; const r = S.m === 'auto' ? (L.id === 'cote' ? 1 : 2) : 2; if (S.ix > r) S.ix = r; while (S.ix < L.gestes.length - 1 && dejaFait(S, L.gestes[S.ix])) S.ix++; if (S.indice) indice(S, true); else aideTenue(S, 'Pas encore dans la zone : repars.'); } } else if (arrete1) { S.court = false; if (S.consigne !== S.gare) { S.gare = S.consigne = L.plotY ? 'Arrêté.' : S.m === 'auto' ? 'Passe sur P.' : 'Mets le point mort : N.'; dire(S, S.consigne, { sur: surSeul(S) }); S.C.montre(L.plotY ? null : S.m === 'auto' ? '=P' : '=N'); } } else if (S.gare && Math.abs(V.v) > 0.6) { S.gare = null; S.consigne = L.seul; S.C.montre(null); dire(S, S.consigne, { sur: surSeul(S), voix: false }); } if (S.court && Math.abs(V.v) > 0.6) S.court = false; };   // arrêté trop tôt : on ne lui dit pas de finir là, mais de repartir
    // ici, la voiture roule déjà quand ça commence : on lit d'abord, et c'est l'élève qui donne le départ (Karim, surpris en plein permis blanc)
    if (L.plotY) { S.but = S.temps = 0; aideTenue(S, 'Touche la route quand tu es prêt.'); S.aideFin = 1e12; S.C.doigt({ el: $('#v-piste') }); await new Promise(r => { S.intro = r; }); S.intro = null; if (!ok()) return; haptic(); S.C.doigt(null); S.aideFin = 0; aide(S, ''); S.but = 1; }
    if (L.plotY) await croisiere(S, () => rate); if (!ok()) return;
    await jusqua(S, () => parti && !rate && Math.abs(V.v) < 0.03 && (L.plotY || V.rap === (S.m === 'auto' ? 'P' : 'N')), 0.5); if (!ok()) return;
  } else {
    let passe1 = false, rapVu = null; S.mur = 0; S.lignes = !S.blanc && !((faitDe(S.m, L.id).etoiles || 0) >= 2); if (S.lignes) aideTenue(S, 'Lignes bleues : où ira la voiture.'); const joue = (faitDe(S.m, L.id).etoiles ? Math.random() < 0.6 : true) && PASSANT[L.id];
    // la double commande : la voiture s'arrête, Plot passe la tête (une fois par leçon : ensuite il cacherait la route), et un seul message dit quoi faire
    const stop = (t, faire, fini, o) => {
      if (S.err) return; tient(S); W.coup('frein', Math.min(1, Math.abs(V.v) / 1.5)); V.v = 0; const P = !S.plotVu && Engine.passager && Engine.passager(); S.plotVu = true;
      if (P) { P.entre(220); setTimeout(() => { if (vif(S)) { P.freine(); Sound.ui('frein'); } }, 160); setTimeout(() => { if (vif(S)) P.sort(); }, 1600); } erreur(S, t, faire, fini, o);
    };
    const min = t => t[0].toLowerCase() + t.slice(1), touche2 = (s, ou, sinon) => { S.mur = s; S.perdu = true; V.v = 0; if (S.err) return; const c = pourquoi(S); stop(/^(Pas assez|Tu n’es)/.test(c) ? sinon : `${ou} : ${min(c)}`, 'Touche « Reprendre ».', () => !S.mur && !S.perdu, { reprise: true }); };
    const derriere = (p, q, m) => p && (p.y - q.y) * Math.cos(q.a) - (p.x - q.x) * Math.sin(q.a) < 0.4 && ecart(coins(q, m), [{ x: p.x - 0.2, y: p.y - 0.2 }, { x: p.x + 0.2, y: p.y - 0.2 }, { x: p.x + 0.2, y: p.y + 0.2 }, { x: p.x - 0.2, y: p.y + 0.2 }]) <= 0;
    S.libre = dt => {
      if (!V.v) return; const s = Math.sign(V.v); if ((S.err && S.err.reprise) || (S.mur && s === S.mur)) { V.v = 0; S.bute = (S.bute || 0) + dt; if (S.bute > 0.7) { S.bute = -1.4; haptic('ko'); appelle(); } return; } S.bute = 0;
      if (V.rap === 'R' && !J.regarde) { J.tard = true; stop('Personne derrière ? On regarde avant de reculer.', 'Touche « Regarder ».', () => J.regarde, { doigt: { el: $('#piOeil') }, oeil: true }); V.v = 0; return; }
      const q = aimant(S, roule(S.P, S.C.vol, V.v * dt), Math.abs(V.v * dt)), c = coins(q); let e = 1e9; for (const o of L.obstacles) e = Math.min(e, ecart(c, o));
      if (e < 0.06) { J.touche = true; touche2(s, 'Trop près', 'Trop près de l’autre voiture.'); return; }
      if (horsAire(L, q) || (L.trottoirs.length && surTrottoir(q, L.trottoirs) < 0)) { const rue = L.decor.genre !== 'parking'; J.trottoir = true; if (!S.err && rue) { Sound.ui('trottoir'); vibre('lourd'); W.coup('trottoir'); } touche2(s, rue ? 'Trottoir' : 'Trop loin', rue ? 'Tu touches le trottoir.' : 'Tu sors du parking.'); return; }
      if (s < 0 && derriere(W.passant, q, 0.75)) { V.v = 0; J.pieton = false; stop('Quelqu’un passe derrière toi.', 'Laisse-le passer.', () => !derriere(W.passant, S.P, 1.2)); return; }
      S.mur = 0; S.P = q;
    };
    S.suit = dt => {
      suisGeste(S, dt); if (V.rap !== rapVu) { rapVu = V.rap; if (!S.indice) lignes(S); } { const g = L.gestes[S.ix]; retro(S, V.rap === 'R' && !(S.err && S.err.reprise) ? (g && g.k === 'va' && g.m < 0 && g.retro) || L.retro : null); }
      if (V.rap === 'R' && !passe1) { passe1 = true; if (joue) { const [de, a, ms] = PASSANT[L.id]; W.pieton(de, a, ms); if (J.pieton === undefined) J.pieton = true; } }
      const p = position(L, S.P), la = !(S.err && S.err.reprise) && p.dedans && Math.abs(V.v) < 0.02 && p.biais < 14; if (la !== S.la) { S.la = la; const t = la ? (S.m === 'auto' ? 'C’est bon ? Passe sur P.' : 'C’est bon ? Mets le point mort : N.') : S.consigne0; if (t) { S.consigne = t; dire(S, t, { sur: surSeul(S), voix: la }); } S.C.montre(la ? (S.m === 'auto' ? '=P' : '=N') : null); }
      const fini = V.rap === (S.m === 'auto' ? 'P' : 'N') && !la && S.bouge2 && Math.abs(V.v) < 0.02; S.tot = fini ? (S.tot || 0) + dt : 0; if (Math.abs(V.v) > 0.3) S.bouge2 = true; if (S.tot > 0.7) { S.tot = 0; S.bouge2 = false; const t = manque(S); alerte(S, t, 3200); }
    }; S.bouge2 = false; S.tot = 0; S.consigne0 = S.consigne; S.la = false;
    await jusqua(S, () => S.la && V.rap === (S.m === 'auto' ? 'P' : 'N') && !S.err, 0.4); if (!ok()) return; S.libre = null;
  }
  S.suit = null; S.err = null; $('#piDit').classList.remove('al'); indice(S, false); $('#piInd').hidden = true; S.C.montre(null); tient(S); if (J.tard) J.regarde = false; const B = bilan(L, S.P, J); if (J.pieton !== undefined) B.lignes.push(['Laissé passer le piéton', J.pieton]); if (J.pieton === false) B.etoiles = Math.max(1, B.etoiles - 1);
  await wait(450); if (!ok()) return; if (B.ok) { note(S.m, L.id, { avec: true, etoiles: B.etoiles }); markActive(); } fin(S, B);
}

const enM = d => `${Math.max(1, Math.round(d || 1))} m`;
/* ce qui a manqué, puis le geste qui le corrige : jamais une croix toute seule */
const RATE = {
  'Dans l’ordre': ['Siège bougé en dernier', 'Commence par le siège : il change ce que tu vois dans les rétros.'],
  'Dans la place': ['Tu dépasses de la place', 'Regarde tes rétros avant de t’arrêter.'], Droit: ['De travers', 'Remets le volant au milieu un peu plus tôt.'], 'Près du trottoir': ['Trop loin du trottoir', 'Rapproche-toi un peu plus avant de te redresser.'],
  'Dans ta voie': ['Hors de ta voie', 'Regarde loin devant, au milieu de ta voie.'], 'Sans rien toucher': J => ['Trop près', J.simple ? 'Lâche la pédale pour t’arrêter, puis regarde.' : 'Va au pas, et arrête-toi pour regarder.'], 'Regardé avant de reculer': J => (J.tard ? ['Regardé trop tard', 'Touche « Regarder » avant de commencer à reculer.'] : ['Pas regardé avant de reculer', 'Touche « Regarder » avant chaque marche arrière.']),
  'Troisième passée': ['Troisième pas passée', 'Accélère jusqu’à 35, puis passe la troisième.'], 'Au bon régime': ['Vitesse passée au mauvais moment', 'Change vers 2 500 tours.'], 'Sans reculer': { auto: ['Tu as reculé', 'Accélère dès que tu lâches le frein.'], manuelle: ['Tu as reculé', 'Remonte l’embrayage avant de lâcher le frein à main.'] },
  'Sans caler': J => [J && J.nCale > 1 ? `Calé ${J.nCale} fois` : 'Calé', CALE[J && J.cale] ? CALE[J.cale][1] : CALE.lache[1]], 'En douceur': { frein: ['Freinage un peu brusque', 'N’appuie pas jusqu’en bas : freine à moitié.'], emb: ['Embrayage un peu brusque', 'Relâche-le plus doucement.'] }, 'Laissé passer le piéton': ['Piéton pas laissé passer', 'Arrête-toi dès que quelqu’un passe derrière.'], 'Trop court': (J, d) => ['Arrêté trop tôt', `Il manquait ${enM(d)} : freine un peu plus tard.`], 'Trop loin': (J, d) => ['Arrêté trop tard', `${enM(d)} de trop : freine un peu plus tôt.`]
};
/* « S'installer » : tout ce qui est à reprendre, une ligne chacun ; la flèche dit où glisser le doigt ; et ce qui est bon, d'un mot */
const FLECHE = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 19.500V5M5.600 11.400 12 5l6.400 6.400"/></svg>'.replace(/(\.\d)00/g, '$1');
const lignesInst = B => { const ko = B.lignes.filter(l => !l[1]), ok = B.lignes.length - ko.length; return ko.map(([t, , d, s]) => (s ? `<li class="ko"><i class="fl" style="--a:${Math.round(Math.atan2(s[0], -s[1]) * 180 / Math.PI)}deg">${FLECHE}</i><span>${fr(t)}<span class="vo"> : ${d}</span></span></li>` : `<li class="ko"><i>!</i><span>${fr(`${t} : ${d}`)}</span></li>`)).join('') + (ko.length ? (ok ? `<li class="ok"><i>${COCHE}</i>Le reste est bon</li>` : '') : B.lignes.map(([t]) => `<li class="ok"><i>${COCHE}</i>${fr(t)}</li>`).join('')); };
/* d'abord ce qui est à reprendre, avec le conseil ; quatre lignes au plus */
const lignesFin = (B, m, J) => { const ko = B.lignes.filter(l => !l[1]).slice(0, 2), ok = B.lignes.filter(l => l[1]).slice(0, Math.max(0, (ko.length > 1 ? 3 : 4) - ko.length + (ko.length ? 0 : 1))); return ko.map(([t, , d]) => { const f = RATE[t], r = typeof f === 'function' ? f(J, d) : f || [t, ''], q = Array.isArray(r) ? r : r[m] || r[(J && J.sec) || 'frein']; return `<li class="ko"><i>!</i><span>${fr(q[0])}${q[1] ? `<small>${fr(q[1])}</small>` : ''}</span></li>`; }).concat(ok.map(([t]) => `<li class="ok"><i>${COCHE}</i>${fr(t)}</li>`)).join(''); };
/* ============================== la fin de chaque étape : un seul bouton ============================== */
function fin(S, B = null) {
  if (!vif(S)) return; if (S.inst) { S.inst.jette(); S.inst = null; } if (S.L.route && S.vue === 'bord') { if (Engine.xfade) Engine.xfade(420); S.W.vue(S.W.base); S.W.tete(null); $('#s-piste').classList.remove('siege'); }
  if (S.W.goutte) S.W.goutte(!!B && !B.ok && !!position(S.L, S.P).court);
  if (S.L.route) { $('#piCompt').hidden = $('#piVue').hidden = true; if (S.L.plotY && B && !B.ok && !position(S.L, S.P).court) S.W.loin = 4.5; }   // le bilan se voit de dehors : la voiture, et le poteau ou la zone
  S.tok++; S.pilote = () => {}; S.suit = S.libre = S.chemin = S.surCale = S.montreAide = null; S.g = null; S.gel = 'tout'; S.V.v = 0; S.C.lache(); S.C.montre(null); S.guette = null; S.C.doigt(null); $('#piInd').hidden = true; S.but = 1; taire(); S.W.aide(null); S.W.arret(null); S.W.retro(null); Sound.moteur(false); $('#piOeil').hidden = true; $('#piOeil').classList.remove('vise'); $('#piPied').style.minHeight = $('#piPied').offsetHeight + 'px'; $('#piBord').hidden = true; $('#piHaut').hidden = true; const f = $('#piFin'); f.hidden = false; $('#piPied').classList.add('fini'); $('#s-piste').classList.remove('roule'); $('#piPasser').hidden = true;
  if (S.blanc) { finBlanc(S, B, f); return; }
  const va = (phase, id = S.L.id, vraies = false) => () => { haptic(); Sound.ui('tap'); if (Engine.xfade) Engine.xfade(420); commence(id, phase, vraies, id === S.L.id); }, m = S.m, L = S.L; let h, go, C = [];
  if (S.phase === 'regarde') { h = `<p class="sur">${esc(L.nom)}</p><h1 class="titre">À toi, geste par geste</h1><button class="btn">Essayer</button>`; go = va('avec'); C = [['Revoir', ICO.film, va('regarde')]]; }
  else if (S.phase === 'avec') { h = `<p class="sur">${esc(L.nom)}</p><h1 class="titre">Maintenant, sans aide</h1><button class="btn">C’est parti</button>`; go = va('seul'); C = [['Refaire guidé', ICO.refaire, va('avec')]]; if (!L.route && !L.installe) C.push(['Revoir', ICO.film, va('regarde')], ['Vraies pédales', LEVIER[m], va('seul', L.id, true)]); }
  else {
    // une étoile : la leçon n'est pas encore faite, et on le dit ici, pas seulement dans la liste ; la suite est celle du chemin, leçons sautées comprises
    const C2 = cheminC(m), li = C2.L.find(x => x.id === L.id), court = B.ok && !(li && li.deux), sv = C2.i >= 0 && C2.L[C2.i].id !== L.id ? C2.L[C2.i] : apres(C2.L, C2.L.indexOf(li), C2.i), saut = sv && !sv.bilan && li && sv.num !== li.num + 1, mot = court ? 'Presque' : B.ok ? (B.etoiles === 3 ? (L.decor.place ? 'Garé. Parfait' : 'Parfait') : L.decor.place ? 'Garé' : L.installe ? 'Bien installé' : 'C’est fait') : 'Presque';
    h = `<p class="sur">${esc(L.nom)} ${etoiles(B.ok ? B.etoiles : 0)}${court ? '<span class="vo">Il en faut deux.</span>' : ''}</p><h1 class="titre">${mot}</h1><ul class="pi-bil${L.installe ? ' in-bil' : ''}">${L.installe ? lignesInst(B) : lignesFin(B, m, S.J)}</ul><button class="btn">${L.installe && B.etoiles < 3 && (court || !B.ok) ? 'Corriger' : court ? 'Refaire' : B.ok ? (!sv ? 'Terminer' : sv.bilan ? 'Le permis blanc' : saut ? `Leçon ${sv.num}` : 'Leçon suivante') : 'Réessayer'}</button>`;
    const encore = L.installe && B.v ? () => { haptic(); Sound.ui('tap'); if (Engine.xfade) Engine.xfade(420); commence(L.id, 'seul', false, true, B.v); } : va('seul', L.id, !S.simple && !L.route && !L.installe), plusLoin = !sv || sv.bilan ? () => { choisie = sv ? sv.id : null; show('conduire'); } : va(sv.un ? 'seul' : debut(leconsDe(m).find(x => x.id === sv.id)), sv.id);
    go = B.ok && !court ? plusLoin : encore; C = court ? [['Refaire guidé', ICO.main, va('avec')], ...(sv ? [[sv.bilan ? 'Permis blanc' : `Leçon ${sv.num}`, ICO.fini, plusLoin]] : [])] : B.ok ? [['Refaire', ICO.refaire, va('seul', L.id, !S.simple && !L.route && !L.installe)]] : [['Refaire guidé', ICO.volant, va('avec')]]; if (!L.route && !L.installe && !B.ok) C.push(['Revoir', ICO.film, va('regarde')]); if (!L.route && !L.installe && B.ok && S.simple && B.etoiles >= 2) C.push(['Vraies pédales', ICO.boite || LEVIER[m], va('seul', L.id, true)]);
    if (B.ok) { Sound.ui('ok'); haptic('ok'); const P = Engine.passager && Engine.passager(); if (P) { P.arrive(); setTimeout(() => { if (vif(S)) P.content(B.etoiles === 3 ? 'joie' : 'pouce'); }, 560); /* puis il s'écarte : on voit la voiture, garée */ setTimeout(() => { if (vif(S)) P.sort(); }, 2700); } }
  }
  if (S.phase === 'seul') h = h.replace(/<h1 class="titre">(.*?)<\/h1>/, `<div class="pi-tt"><h1 class="titre">$1</h1><button type="button" class="pi-re" id="piRe2" aria-label="Réécouter">${HP}</button></div>`);
  const frise = S.phase === 'seul' && B.ok ? cheminC(m) : null, pp = $('#piPied'); poseJauge(pp, null);
  if (frise) { const l = frise.L.find(x => x.id === L.id), e = frise.E.find(x => x.lecons.includes(l)); poseFrise(pp, { etape: e, la: frise.la, vu: L.id, choisir: id => { choisie = id; show('conduire'); } }); if (C.length < 3) C.push(['Tout voir', ICO.liste, () => { haptic(); Sound.ui('tap'); ouvreLecons(m); }]); }   // la liste, tout de suite : l'écran « Conduire » passait devant, avec son propre « Tout voir » (Tom)
  f.innerHTML = `${h}<div class="cmds">${C.map(([t, i], k) => cmd(t, i, { attr: `data-k="${k}"` })).join('')}</div>`; $('.btn', f).addEventListener('click', go); touche($('.btn', f)); $$('[data-k]', f).forEach(b => b.addEventListener('click', C[+b.dataset.k][2])); glideRegion(420);
  { const net = e => e.textContent.replace(/[\u2060]/g, '').trim(), pt = t => (/[.!?…]$/.test(t) ? t : t + '.'), dit = [net($('.titre', f)), ...$$('.pi-bil .ko>span', f).slice(0, 1).map(e => { const p = $('small', e); return p ? `${pt(net(e).slice(0, net(e).length - net(p).length))} ${net(p)}` : net(e); })].map(pt).join(' '), va2 = force => lire(parle(dit), force); if ($('#piRe2', f)) appui($('#piRe2', f), () => { haptic(); Sound.init(); va2(true); }); wait(500).then(() => { if (vif(S) && !f.hidden) va2(false); }); }
}

/* ============================== le permis blanc : quatre exercices tirés au sort, sans aide, une seule chance ============================== */
let permis = null;
const tirage = () => { const au = (...x) => x[Math.floor(Math.random() * x.length)]; return ['installer', 'arret', au('bataille', 'creneau', 'epi'), au('demi-tour', 'courbe', 'arriere')]; };
function lancePermis(L = tirage()) { permis = { L, k: 0, R: [] }; show('piste', { lecon: L[0], phase: 'seul', lu: true, force: true, permis: true }); }
/* pourquoi c'est raté : la première chose qui a manqué, dite comme à la fin d'une leçon */
const causeDe = (S, B) => { const l = B.lignes.find(x => !x[1]); if (!l) return ''; if (S.L.installe) { const ko = B.lignes.filter(x => !x[1]).map(x => x[0]), r = ko.filter(n => /^Rétro/.test(n)); if (ko.length < 2) return `${l[0]} : ${l[2]}`; const q = [...ko.filter(n => !/^Rétro/.test(n) && n !== 'Dans l’ordre').map(n => n.toLowerCase()), ...(r.length > 1 ? [r.length === 3 ? 'les trois rétros' : 'deux rétros'] : r.map(n => n.toLowerCase())), ...(ko.includes('Dans l’ordre') ? ['l’ordre'] : [])]; return `À revoir : ${q.slice(0, -1).join(', ')}${q.length > 1 ? ' et ' : ''}${q[q.length - 1]}`; } const f = RATE[l[0]], r = typeof f === 'function' ? f(S.J, l[2]) : f || [l[0], ''], q = Array.isArray(r) ? r : r[S.m] || r[(S.J && S.J.sec) || 'frein']; return q[0]; };
function finBlanc(S, B, f) {
  const P = S.blanc, ok = B.ok && B.etoiles >= 2; if (B.ok && !S.L.installe) note(S.m, S.L.id, { avec: true, etoiles: B.etoiles }); markActive(); P.R.push({ nom: S.L.nom, ok, cause: ok ? '' : (B.cause || causeDe(S, B)).replace(/\.$/, '') });
  const n = P.R.length, tot = P.L.length, fini = n === tot, juste = P.R.filter(r => r.ok).length, recu = juste >= PERMIS_OK, perdu = !fini && !P.force && n - juste > tot - PERMIS_OK, pp = $('#piPied'), passager = Engine.passager && Engine.passager();
  if (fini || perdu) { const a = etat().permis || {}, v = a[S.m]; range({ permis: Object.assign({}, a, { [S.m]: { n: Math.max(juste, v ? v.n : 0), t: Date.now() } }) }); }
  // les quatre exercices, sur le bord du tableau : réussi, raté, à venir
  const L = P.L.map((id, k) => ({ id: 'x' + k, num: k + 1, titre: lecon(id, S.m).nom, un: !!P.R[k] && P.R[k].ok, deux: !!P.R[k] && P.R[k].ok, rate: !!P.R[k] && !P.R[k].ok, part: 0 }));
  poseFrise(pp, { etape: { id: 'permis' + n, num: 0, nom: 'Permis blanc', etat: 'ici', lecons: L }, la: fini ? null : 'x' + n, vu: null, choisir() {} });
  const ligne = r => `<li class="${r.ok ? 'ok' : 'ko'}"><i>${r.ok ? COCHE : '!'}</i><span>${esc(r.nom)}${r.cause ? `<small>${fr(r.cause)}</small>` : ''}</span></li>`;
  f.innerHTML = fini ? `<p class="sur">Permis blanc · ${juste} sur ${tot}</p><h1 class="titre">${recu ? 'Reçu !' : 'Pas encore'}</h1><ul class="pi-bil">${P.R.map(ligne).join('')}</ul><button class="btn">${recu ? 'Terminer' : 'Repasser'}</button>${recu ? '' : `<div class="cmds">${cmd('Mes leçons', ICO.liste, { attr: 'data-k="0"' })}</div>`}`
    : perdu ? `<p class="sur">Permis blanc · il en faut ${PERMIS_OK} sur ${tot}</p><h1 class="titre">Pas encore</h1><ul class="pi-bil">${P.R.map(ligne).join('')}</ul><button class="btn">Repasser</button><div class="cmds">${cmd('Finir quand même', ICO.fini, { attr: 'data-k="s"' })}${cmd('Mes leçons', ICO.liste, { attr: 'data-k="0"' })}</div>`
    : `<p class="sur">Permis blanc · il en faut ${PERMIS_OK} sur ${tot}</p><h1 class="titre">${ok ? 'Réussi' : 'Raté'}</h1>${ok ? '' : `<p class="note pi-but-l">${fr(P.R[n - 1].cause)}.</p>`}<button class="btn">Exercice suivant</button>`;
  const quitte = () => { permis = null; choisie = null; show('conduire'); }, suite = () => { P.k++; if (Engine.xfade) Engine.xfade(420); commence(P.L[P.k], 'seul', false, true); };
  if (!fini && !perdu) pp.style.minHeight = '';   // deux lignes et un bouton : le tableau se baisse, la route reprend la place
  const go = $('.btn', f); go.addEventListener('click', () => { haptic(); Sound.ui('tap'); if (perdu) lancePermis(); else if (!fini) suite(); else if (recu) quitte(); else lancePermis(); }); touche(go); $$('[data-k]', f).forEach(b => b.addEventListener('click', () => { haptic(); if (b.dataset.k === 's') { P.force = true; suite(); } else quitte(); })); glideRegion(420);
  if (fini ? recu : ok) { Sound.ui('ok'); haptic('ok'); if (passager && !S.L.installe) { passager.arrive(); setTimeout(() => { if (vif(S)) passager.content(fini ? 'joie' : 'pouce'); }, 560); setTimeout(() => { if (vif(S)) passager.sort(); }, fini ? 3600 : 2300); } }
  const t = $('.titre', f).textContent; wait(500).then(() => { if (vif(S) && !f.hidden) lire(parle(fini ? `${t} ${juste} exercice${juste > 1 ? 's' : ''} réussi${juste > 1 ? 's' : ''} sur ${tot}.` : perdu ? `${t}. Il en faut ${PERMIS_OK} sur ${tot}.` : `${t}.`), false); });
}

/* le permis blanc ne se met pas en pause : on demande avant de le quitter, comme à l'examen blanc du code. La voiture attend pendant ce temps. */
function quitter() {
  const S = run, P = S && S.blanc, part = () => { permis = null; if (S && !S.blanc) { const l = cheminC(S.m).L.find(x => x.id === S.L.id); if (l && l.deux) choisie = null; } show('conduire'); };   // réussie : la suivante attend (Awa lisait « Refaire sans aide » et croyait devoir recommencer)
  if (!P || P.R.length >= P.L.length || P.R.filter(r => !r.ok).length > P.L.length - PERMIS_OK) { part(); return; }
  S.but = S.temps = 0; Sound.moteur(false);
  openSheet(`${tete('Quitter le permis blanc ?', 'Il ne se met pas en pause : tes exercices seront perdus.')}<button class="btn" data-close>Continuer</button><button class="lien rouge" id="piPart" data-close>Quitter</button>`, sh => { $('#piPart', sh).addEventListener('click', part); });
  const attend = setInterval(() => { if ($('#sheetOv').classList.contains('on')) return; clearInterval(attend); if (vif(S)) { if (!S.intro) S.but = 1; if ($('#piFin').hidden && !S.L.installe) Sound.moteur(true); } }, 200);
}

/* ============================== les écrans ============================== */
export function setupVolant() {
  if (!has3D) { register('conduire', { world: 'monde', amb: 'salle', enter() { $('#s-conduire .pied').innerHTML = '<h1 class="titre">Conduire</h1><p class="note">Cet appareil n’affiche pas la 3D : les leçons de conduite en ont besoin.</p>'; } }); return; }
  register('conduire', { world: 'piste', amb: 'salle', region: () => $('#v-conduire'), enter() { arrete(); PISTE().vue(PISTE().base); rendre(); }, leave() { vitrineTok++; } });
  /* pendant qu'un mot s'affiche, toucher la scène passe à la suite */
document.addEventListener('pointerdown', e => { if (run && run.intro && e.target.closest && e.target.closest('#v-piste') && !e.target.closest('button')) run.intro(); });
register('piste', { world: 'piste', amb: null, noTab: true, tab: 'conduire', region: () => $('#v-piste'), enter(prev, o) { vitrineTok++; if (!o.permis) permis = null; commence(o.lecon || choisie || 'demarrer', o.phase || 'regarde', false, !!o.lu); }, leave() { arrete(); } });
  // le parking se prépare au repos : la première leçon s'ouvre sans attendre
  setTimeout(() => { if (!['conduire', 'piste'].includes(currentScreen())) { try { PISTE().charger(lecon('bataille', 'auto')); } catch (e) {} } }, 5600);
  $('#piRe').innerHTML = HP; appui($('#piRe'), () => { const S = run; if (!S || !S.dernier) return; haptic(); Sound.init(); $('#piRe').classList.add('on'); lire(parle([S.dernier, $('#piAide').textContent].filter((t, i, a) => t && a.indexOf(t) === i).map(t => (/[.!?…]$/.test(t) ? t : t + '.')).join(' ')), true).then(() => $('#piRe').classList.remove('on')); });
  $('#cdBoite').addEventListener('click', () => { haptic(); Sound.ui('tap'); aideBoite(() => { choisie = null; rendre(); }); });
  $('#piQuit').addEventListener('click', () => { haptic(); quitter(); });
  appui($('#piOeil'), () => { if (run) { haptic(); Sound.ui('tap'); tourneTete(run); } });
  $('#piVue').addEventListener('click', () => { const S = run; if (!S || S.regarde) return; haptic(); Sound.ui('tap'); if (Engine.xfade) Engine.xfade(320); const bord = S.vue !== 'bord'; assoit(S, bord); if (S.L.route) range({ dehors: !bord }); });
  document.addEventListener('visibilitychange', () => { const S = run; if (!S) return; if (document.hidden) { if (S.phase !== 'regarde' && S.V) tient(S); Sound.moteur(false); } else if (!$('#piBord').hidden) Sound.moteur(true); });
}
if (typeof window !== 'undefined' && window.__expose) window.__volant = { ouvrir, permis: L => lancePermis(L), get run() { return run; }, leconsDe, lecon, chemin, position };
