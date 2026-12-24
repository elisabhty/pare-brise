/* ============================================================================================================
   ON CONDUIT (décembre 2026). Elisa : « Fais en sorte que nous on conduise », puis « Non, on conduit pas, car on doit répondre à des
   questions ». Un cours est un trajet : volant, accélérateur, frein, clignotants. Plot est le moniteur, assis à côté ; il donne des
   consignes, jamais des questions. C'est la route qui répond : on se fait flasher, klaxonner, ou on passe.
   Rien à valider, pas de « Juste », pas de « Faux », et aucun cadre posé sur la route.
   Ce fichier : les commandes, la voiture, ce que la route remarque. Les trajets eux-mêmes sont dans trajets.js.
   ============================================================================================================ */
import { $, $$, fr, haptic, calme } from './util.js';
import { Engine } from './world.js';
import { sign } from './signs.js';
import { Sound } from './sound.js';
import { lire, taire, estimate } from './voice.js';
import { vers } from '../engine/allure.js';
import { plot } from './mascot.js';
import { poseJauge } from './nu.js';

const VOLANT = '<svg viewBox="0 0 160 160" aria-hidden="true"><circle cx="80" cy="80" r="69" fill="none" stroke="currentColor" stroke-width="15"/><path d="M80 92v56M58 76 14 64M102 76l44-12" stroke="currentColor" stroke-width="13" stroke-linecap="round" fill="none"/><rect x="51" y="58" width="58" height="42" rx="19" fill="currentColor"/><path d="M74 11h12" stroke="#FF9A3D" stroke-width="7" stroke-linecap="round"/></svg>';
const FLECHE = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M11 3.6v4.9h8.2a1.3 1.3 0 0 1 1.3 1.3v4.4a1.3 1.3 0 0 1-1.3 1.3H11v4.9c0 .9-1 1.3-1.6.7L2.7 13a1.4 1.4 0 0 1 0-2l6.7-8.1c.6-.6 1.6-.2 1.6.7Z"/></svg>';
const bord = () => `<div class="cd" id="cd">
  <div class="cd-dit"><span class="cd-plot" aria-hidden="true">${plot({ size: 46 })}</span><p id="cdDit" aria-live="polite"></p></div>
  <div class="cd-haut"><button type="button" class="cd-cl g" id="cdG" aria-label="Clignotant à gauche" aria-pressed="false">${FLECHE}</button>
    <div class="cd-v"><b class="num" id="cdV">0</b><small>km/h</small><i id="cdLim" aria-hidden="true"></i></div>
    <button type="button" class="cd-cl d" id="cdD" aria-label="Clignotant à droite" aria-pressed="false">${FLECHE}</button></div>
  <div class="cd-bas"><div class="cd-vol" id="cdVol" role="slider" tabindex="0" aria-label="Volant" aria-valuemin="-100" aria-valuemax="100" aria-valuenow="0">${VOLANT}</div>
    <button type="button" class="cd-ped frein" id="cdF"><i></i>Frein</button><button type="button" class="cd-ped gaz" id="cdA"><i></i>Accélérer</button></div></div>`;

const PENDANT = 0.4;   // l'allure du monde pendant que Plot parle
export async function conduire(ex, X, K) {
  const W = X.W, P = W.player, se = $('#s-exo'), faits = X.reprise ? X.reprise.rep.slice() : [];
  se.classList.add('enq', 'route');
  const H = K.mesure(bord(), 'xcond'), c = X.card(bord(), 'xcond', H);
  const C = { gaz: false, frein: false, vol: 0, main: false, cl: null, clT: 0 }, pris = [];
  const ecoute = (el, ev, f, o) => { el.addEventListener(ev, f, o); pris.push(() => el.removeEventListener(ev, f, o)); };

  /* ---------- les commandes ---------- */
  const tenir = (el, k) => {
    const on = e => { if (e) { e.preventDefault(); try { el.setPointerCapture(e.pointerId); } catch (x) {} } if (C[k]) return; C[k] = true; el.classList.add('la'); el.classList.remove('vise'); haptic(k === 'frein' ? 'heavy' : undefined); if (k === 'frein' && P.v > 8) Sound.ui('brake'); };
    const off = () => { C[k] = false; el.classList.remove('la'); };
    ecoute(el, 'pointerdown', on); ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(n => ecoute(el, n, off)); return [on, off];
  };
  const [gazOn, gazOff] = tenir($('#cdA', c), 'gaz'), [freinOn, freinOff] = tenir($('#cdF', c), 'frein');
  // aucun geste du navigateur sur le tableau de bord : ni loupe, ni zoom, ni sélection quand on garde le doigt appuyé
  ecoute($('#cd', c), 'touchstart', e => e.preventDefault(), { passive: false });
  const vol = $('#cdVol', c); let a0 = 0, doigt = null;
  const angle = e => { const q = vol.getBoundingClientRect(); return Math.atan2(e.clientY - q.top - q.height / 2, e.clientX - q.left - q.width / 2); };
  ecoute(vol, 'pointerdown', e => { e.preventDefault(); try { vol.setPointerCapture(e.pointerId); } catch (x) {} doigt = e.pointerId; a0 = angle(e) - C.vol * 1.6; C.main = true; vol.classList.remove('vise'); });
  ecoute(vol, 'pointermove', e => { if (e.pointerId !== doigt) return; let d = angle(e) - a0; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; C.vol = Math.max(-1, Math.min(1, d / 1.6)); });
  ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(n => ecoute(vol, n, () => { doigt = null; C.main = false; }));
  const cligne = k => { C.cl = C.cl === k ? null : k; C.clT = 0; W.lights({ clignotant: C.cl }); [['g', '#cdG'], ['d', '#cdD']].forEach(([q, s]) => { const b = $(s, c); b.setAttribute('aria-pressed', C.cl === q); b.classList.toggle('on', C.cl === q); if (C.cl === q) b.classList.remove('vise'); }); };
  ecoute($('#cdG', c), 'pointerdown', e => { e.preventDefault(); haptic(); cligne('g'); }); ecoute($('#cdD', c), 'pointerdown', e => { e.preventDefault(); haptic(); cligne('d'); });
  // au clavier : les flèches conduisent, Q et D sont les clignotants
  const touches = { ArrowUp: [gazOn, gazOff], ArrowDown: [freinOn, freinOff] }, sens = { ArrowLeft: -1, ArrowRight: 1 };
  ecoute(document, 'keydown', e => { if (e.repeat) return; if (touches[e.key]) { e.preventDefault(); touches[e.key][0](); } else if (sens[e.key]) { e.preventDefault(); C.main = true; C.vol = sens[e.key] * 0.7; } else if (/^[qd]$/i.test(e.key)) cligne(e.key.toLowerCase() === 'q' ? 'g' : 'd'); });
  ecoute(document, 'keyup', e => { if (touches[e.key]) touches[e.key][1](); else if (sens[e.key]) C.main = false; });

  /* ---------- la voiture, et ce que la route remarque ---------- */
  const T = { W, X, retenue: '', decal: 0, plantee: 0, note: [], cligno: [], flashs: 0, voies: [1.75], bornes: [1.2, 2.3], lim: null, grace: 0, voie: 1.75, bandes: false };
  let tRetenue = 0, trop = 0, repos = 0, batAv = false, chocT = 0, H0 = [], hT = 0, dernierK = -1, clAvant = null;
  const num = $('#cdV', c), roue = vol.firstElementChild, lampes = [$('#cdG', c), $('#cdD', c)];
  const plusProche = x => T.voies.reduce((a, b) => (Math.abs(b - x) < Math.abs(a - x) ? b : a));
  X.suivre(dt => {
    if (T.auto || !dt) return;
    const v = P.v; c.classList.toggle('retenue', !!T.retenue);
    // les pédales : on accélère comme une voiture de tous les jours, et sans pied elle ralentit à peine
    // frein à main : tant que Plot n'a pas eu ce qu'il demande, la voiture ne part pas, et il dit pourquoi
    if (T.retenue && C.gaz && !tRetenue) { tRetenue = 3; haptic('ko'); T.dis(T.retenue, true); } tRetenue = Math.max(0, tRetenue - dt);
    if (T.retenue) W.auto(0, 9); else if (C.frein) W.auto(0, 6.4); else if (C.gaz) W.auto(150, v < 14 ? 3.6 : v < 24 ? 3.1 : 2.4); else W.auto(0, 0.32);
    // le volant : il déporte la voiture ; lâché, il revient droit et la voiture se recale dans sa voie
    if (!C.main) C.vol += (0 - C.vol) * Math.min(1, dt * 9); if (Math.abs(C.vol) < 0.004) C.vol = 0;
    const x0 = P.x, vb = C.gaz && !T.retenue ? Math.max(v, 3) : v; let x = x0 + C.vol * Math.min(vb, 15) * 0.3 * dt;   // bloquée derrière quelqu'un, elle peut encore se dégager
    if (Math.abs(C.vol) < 0.08) { const but = plusProche(x); x += Math.max(-1.3, Math.min(1.3, (but - x) * 1.7)) * Math.min(1, v / 5) * dt; }
    x = Math.max(T.bornes[0], Math.min(T.bornes[1], x));
    // jamais à travers quelqu'un : la voiture s'arrête derrière, et on n'entre pas dans son flanc
    let contre = null; W.actors.forEach(a => {
      if (!a.alive || a.hidden || a.kind === 'feu' || a.kind === 'pieton') return; const d = a.S - P.s, l = a.len / 2 + 2.2, dx = Math.abs(a.x - x);
      if (dx < (a.wid || 1.8) / 2 + 0.95) { if (Math.abs(d) < l - 0.4 && Math.abs(a.x - x0) > dx) x = x0; else if (d > 0 && d < l + 1.6 + Math.max(0, v - a.vS) * 0.28) contre = a; }
    });
    // les voitures garées du décor comptent aussi
    if (!contre && Math.abs(x) > 2.4) { const g = (W.garees || []).find(([S, gx]) => Math.abs(gx - x) < 1.8 && S - P.s > 0 && S - P.s < 5.4 + v * 0.3); if (g) contre = { vS: 0 }; }
    if (contre && v > contre.vS + 0.2) { P.v = Math.max(contre.vS, v - 22 * dt); if (!chocT && v - contre.vS > 4) { chocT = 4; W.shake(0.5); haptic('heavy'); Sound.ui('brake'); T.dis('Trop près ! Freine plus tôt.', true); noter('distance', false); } }
    chocT = Math.max(0, chocT - dt); P.x = x;
    // un clignotant avant de changer de voie : sinon, on se fait klaxonner
    const nv = plusProche(x);
    if (nv !== T.voie && Math.abs(nv - x) < Math.abs(T.voie - x) - 0.3) { const cote = nv > T.voie ? 'd' : 'g', ok = C.cl === cote && C.clT > 0.5; T.voie = nv; T.cligno.push(ok); if (!ok) { Sound.ui('horn'); haptic('ko'); T.dis(cote === 'g' ? 'On t’a klaxonné : clignotant à gauche d’abord.' : 'On t’a klaxonné : clignotant à droite d’abord.', true); } }
    if (C.cl) C.clT += dt;
    // il s'éteint tout seul quand on est droit dans la nouvelle voie, comme dans une vraie voiture
    if (C.cl && clAvant !== null && T.voie !== clAvant && Math.abs(T.voie - x) < 0.3) cligne(C.cl); clAvant = C.cl ? (clAvant === null ? T.voie : clAvant) : null;
    // le radar : la marge du code, 5 km/h, puis 5 %
    const k = v * 3.6; T.grace = Math.max(0, T.grace - dt); repos = Math.max(0, repos - dt);
    const vite = T.lim && !T.grace && k > T.lim + Math.max(5, T.lim * 0.05) + 1; trop = vite ? trop + dt : 0;
    c.classList.toggle('trop', !!vite); if (trop > 1.5 && !repos) { repos = 7; trop = 0; T.flashs++; Sound.tone(1900, 0.05, 'square', 0.05); Sound.tone(1200, 0.09, 'square', 0.05, 1, 0.07); haptic('ko'); T.affiche(T.lim); T.dis(`Radar ! Tu roulais à ${Math.round(k)}, ici c’est ${T.lim}.`, true); }
    // la distance d'arrêt, à jour sous le pied (cours 4 : fois 3, puis au carré)
    if (T.bandes) { hT -= dt; const q = Math.round(k / 10); if (hT <= 0 && q !== T._q) { T._q = q; hT = 0.25; H0.forEach(h => h.show(false)); H0 = q > 1 ? K.aides(X, [{ type: 'bandes', reac: q * 3, frein: q * q - q * 3, ms: 1 }], { actors: [], signs: [] }) || [] : []; } }
    const kk = Math.round(k); if (kk !== dernierK) { dernierK = kk; num.textContent = kk; }
    roue.style.transform = `rotate(${(C.vol * 92).toFixed(1)}deg)`; const on = W.battement; if (on && !batAv && C.cl) Sound.ui('blink'); batAv = on; lampes.forEach((b, i) => b.classList.toggle('lum', C.cl === 'gd'[i] && on));
  });
  // la route ne finit jamais sous nos roues : bien avant le bout, un fondu nous repose plus tôt sur la même route, et le compte des mètres continue
  X.suivre(() => {
    const L = W.longueur || 0; if (T.auto || !L || T.env === 'ville' || P.s < L - 260 || P.s < T.plantee + 30) return;
    const saut = P.s - 440; if (saut < 200) return; if (Engine.xfade) Engine.xfade(620); P.s -= saut; T.decal += saut; W.actors.forEach(a => { if (a.alive && a.S > P.s + saut - 200) a.S -= saut; });
  });
  X.suivre(() => K.etiquettes(c));
  const noter = (id, ok) => { if (!T.note.some(n => n.id === id)) T.note.push({ id, ok }); };

  /* ---------- ce qu'un trajet peut dire et attendre ---------- */
  let nDit = 0, libre = 0, tRalenti = 0;   // « libre » : l'instant où Plot aura fini sa phrase
  Object.defineProperties(T, Object.getOwnPropertyDescriptors({
    noter, get s() { return P.s + T.decal; }, get x() { return P.x; }, get k() { return P.v * 3.6; }, get cl() { return C.cl; },
    /* Plot parle : une phrase courte, jamais deux à la fois (seuls un klaxon ou un radar lui coupent la parole). Pendant qu'il parle, le temps
       passe au ralenti : on a le temps de comprendre, puis de faire. Rend la main quand la phrase est dite. */
    async dis(t, route = false) {
      const n = ++nDit, ms = Math.max(1800, estimate(t)) + 300;
      if (!route && performance.now() < libre) { await X.tick(() => performance.now() >= libre || n !== nDit); if (n !== nDit) return false; }
      libre = performance.now() + ms; vers(PENDANT, 250); clearTimeout(tRalenti); tRalenti = setTimeout(() => vers(1, 700), ms);
      const p = $('#cdDit', c); p.innerHTML = fr(t); p.classList.remove('neuf'); void p.offsetWidth; p.classList.add('neuf'); lire(t); await X.sleep(ms); return n === nDit;
    },
    /* attendre que la route en soit là ; si ça tarde, Plot aide */
    async quand(ok, aide = '', s = 6) { let t = 0, dit = false; await X.tick(dt => { if (ok(dt)) return true; t += dt; if (aide && t > s) { t = s - 9; dit = true; T.aide = true; T.dis(aide); } return false; }); return !dit; },   // et il le redit toutes les 9 secondes
    /* tenir une vitesse un instant, pour de bon */
    async tient(ok, aide, s, duree = 1.2) { let t = 0; return T.quand(dt => { t = ok() ? t + dt : 0; return t > duree; }, aide, s); },
    vise(...q) { $$('.vise', c).forEach(b => b.classList.remove('vise')); q.forEach(k => $({ g: '#cdG', d: '#cdD', gaz: '#cdA', frein: '#cdF', volant: '#cdVol' }[k], c).classList.add('vise')); },
    /* la limite, posée à côté de la vitesse une fois qu'on la connaît ; null : à toi de savoir */
    affiche(v) { const q = $('#cdLim', c); q.innerHTML = v ? sign('B14:' + v) : ''; q.classList.remove('neuf'); void q.offsetWidth; q.classList.toggle('neuf', !!v); },
    limite(v, { vue = true, grace = 5 } = {}) { T.lim = v; T.grace = grace; trop = 0; T.affiche(vue ? v : null); },
    plante: (id, d, x, t = 1.7) => (T.plantee = P.s + d) && W.panneau(id, P.s + d, x ?? (T.env === 'ville' ? 5.6 : T.env === 'autoroute' ? 7.4 : 4.4), { taille: t }),
    /* un nouveau décor, en fondu, sans quitter le volant : même vitesse, même place sur la route */
    decor(d, { voies = [1.75], bornes = [1.2, 2.3], v = P.v * 3.6, voie = null } = {}) {
      const xx = voie ?? (P.x > voies[0] + 1.6 ? voies[0] : Math.max(bornes[0], Math.min(bornes[1], P.x))); if (Engine.xfade) Engine.xfade(620); T.env = d.env; T.decal = 0; T.plantee = 0; T.bandes = false; H0 = []; T._q = -1;
      const st = K.ouvre(X, () => { const o = K.stage(W, Object.assign({ kmh: 0, depart: 0, longueur: 1800, stopFin: false }, d, { camera: 'poursuite', voie: xx }), 0); W.slow(1, 0); P.v = v / 3.6; P.x = xx; X.speedo(false, null); return o; }, H);
      T.voies = voies; T.bornes = bornes; T.voie = plusProche(xx); W.lights({ clignotant: C.cl }); return st;
    },
    avance(p) { poseJauge(c, p); }
  }));

  const actes = ex.etapes, n = actes.length;
  if (typeof window !== 'undefined' && window.__expose) window.__trajet = T;   // pour les essais automatiques
  try {
    for (let i = faits.length; i < n; i++) { T.i = i; T.avance(i / n); await actes[i](T); const r = { note: T.note.slice(), cligno: T.cligno.slice(), flashs: T.flashs }; faits.push(r); T.note = []; T.cligno = []; T.flashs = 0; K.garder({ rep: faits, n, t: Date.now() }); X.faits = i + 1; }
    T.avance(1); await X.sleep(500);
  } finally { clearTimeout(tRalenti); vers(1); pris.forEach(f => f()); taire(); se.classList.remove('route', 'enq'); }
  K.garder(null);
  const note = faits.flatMap(f => f.note || []), cl = faits.flatMap(f => f.cligno || []), fl = faits.reduce((a, f) => a + (f.flashs || 0), 0);
  return { note, cligno: [cl.filter(Boolean).length, cl.length], flashs: fl };
}
