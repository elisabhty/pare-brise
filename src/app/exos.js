/* Exercices immersifs en 3D : on conduit, on réagit, on décide.
   Chaque exercice est décrit en JSON (content/exercices.json) et joué par une « mécanique » :
   freinage · vitesse · distance · feu · priorite · depassement · danger · eclairage. */
import { vers } from '../engine/allure.js';
import { $, $$, esc, fr, store, haptic, calme, ordreChoix, discret } from './util.js';
import { has3D, Engine, SIM } from './world.js';
import { sign } from './signs.js';
import { PLANCHES } from './planches.js';
import { DESSINS, vise } from './scenes.js';
import { voyantSvg } from './illu.js';
import { EXOS, COURSES, course, courseNumber, sceneDe, question, theme } from './content.js';
import { conduire } from './conduite.js';
import { TRAJETS, BILAN } from './trajets.js';
import { Sound } from './sound.js';
import { Labels } from './labels.js';
import { register, show, syncRegion, glideRegion, currentScreen, toast } from './nav.js';
import { markActive } from './streak.js';
import { answer, saveCourse, NIVEAU, noteSeance, estimation } from './progress.js';
import { tire, coute, phraseCout, phrase } from './niveau-core.js';
import { compte, etoiles } from './fete.js';
import { CHEV, COCHE, CROIX, HP, tete, jauge, poseJauge, posePerles, cmd } from './nu.js';
import { souligne } from './lexique.js';
import { lire, taire, questionLue, Voice } from './voice.js';
import { meta } from './signs.js';
import { openSheet } from './planning.js';
import { ICO } from './icones.js';
import { memoLi } from './memo.js';
import { borneFinie } from './parcours3d.js';
import { BILAN_OK } from './chemin-core.js';

const LANE = 1.75, FRONT = 1.9;
const ms = k => k / 3.6, kmh = v => Math.round(v * 3.6);
const m0 = x => `${Math.max(0, Math.round(x))} m`;
const pick = a => a[Math.floor(Math.random() * a.length)];
const SHIRTS = [0x3D7BFF, 0xFF7A1A, 0x8E5CF6, 0x12A150, 0xE5484D, 0x0EA5E9];

/* ---------- icônes (style SF Symbols) ---------- */
export const ICON = {
  freinage: '<path d="M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18Z"/><path d="M12 7v6"/><circle cx="12" cy="16.5" r=".6" fill="currentColor"/>',
  vitesse: '<path d="M4.5 16a8 8 0 1 1 15 0"/><path d="M12 13l4-4"/><circle cx="12" cy="13" r="1.2" fill="currentColor"/>',
  distance: '<path d="M3 17h18"/><rect x="3" y="9" width="6" height="5" rx="1.5"/><rect x="15" y="9" width="6" height="5" rx="1.5"/><path d="M10.5 11.5h3M12.5 10l1 1.5-1 1.5"/>',
  feu: '<rect x="8" y="2.5" width="8" height="19" rx="3"/><circle cx="12" cy="7" r="1.6"/><circle cx="12" cy="12" r="1.6" fill="currentColor"/><circle cx="12" cy="17" r="1.6"/>',
  priorite: '<path d="M12 3v18M3 12h18"/><path d="M15.5 8.5 12 12"/><circle cx="12" cy="12" r="2.2"/>',
  depassement: '<path d="M8 20V8l-3 3M8 8l3 3"/><path d="M16 4v16"/><rect x="13.5" y="12" width="5" height="6" rx="1.4"/>',
  danger: '<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z"/><circle cx="12" cy="12" r="3"/>',
  eclairage: '<path d="M9 6c-3 0-5 2.7-5 6s2 6 5 6h1V6H9Z"/><path d="M14 8h7M14 12h7M14 16h7"/>',
  examen: '<rect x="4" y="3.5" width="16" height="17" rx="3"/><path d="M8 9h8M8 13h5"/><path d="m14 16.5 1.6 1.6 3-3.2"/>',
  reflexe: '<path d="M12 3 2.5 20h19L12 3Z"/><path d="M12 9v5"/><circle cx="12" cy="17" r=".6" fill="currentColor"/>',
  decodeur: '<circle cx="9" cy="9" r="5.5"/><path d="M13 13l7.5 7.5"/>'
};
export const icon = k => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${ICON[k] || ICON.danger}</svg>`;

const exoDe = id => EXOS.find(e => e.id === id) || trajetDe(id.replace(/^t-/, ''));
/* un cours qui se conduit (trajets.js) : il remplace la vidéo, qui reste sur la fiche */
export const trajetDe = cid => { const t = TRAJETS[cid]; return t ? { id: 't-' + cid, meca: 'trajet', cours: cid, etapes: t.actes, minutes: t.minutes } : null; };
export const best = id => (store.get('exoBest', {}) || {})[id] || null;
/* une leçon = une pratique (situations en 3D) ; les défis 3D sont rattachés à leur leçon */
export const practiceOf = cid => EXOS.find(e => e.id === 'p-' + cid) || null;
export const defisOf = cid => EXOS.filter(e => e.cours === cid && e.meca !== 'examen');
const saveBest = (id, score) => {
  const all = store.get('exoBest', {}) || {}; if (!all[id] || score > all[id].score) all[id] = { score, at: Date.now() }; all[id].vu = Date.now(); store.set('exoBest', all);
  const runs = store.get('exoRuns', {}) || {}; runs[id] = (runs[id] || 0) + 1; store.set('exoRuns', runs);   // compte les examens blancs du planning
  // chaque examen blanc garde sa note : l'onglet « Réserver » dit « prêt » quand les deux derniers passent la barre du jour J
  if (id === 'x-exam-blanc') store.set('blancs', (store.get('blancs', []) || []).concat({ t: Date.now(), score }).slice(-20));
  markActive();
};
/* une pratique quittée en route se reprend à la même question, avec les réponses déjà données */
const garder = (id, p) => { const a = store.get('pratiques', {}) || {}; if (p) a[id] = p; else delete a[id]; store.set('pratiques', a); };
/* le test d'avant cours garde sa place à part (« p-vitesses~test ») */
export const cleTest = id => id + '~test';
export const reprise = id => { const p = (store.get('pratiques', {}) || {})[id], e = exoDe(id.split('~')[0]); return p && e && p.n === (e.situations || e.etapes || []).length && p.rep && p.rep.length > 0 && p.rep.length <= p.n ? p : null; };
/* un bilan quitté en route : ses questions et ses réponses (Karim : « la croix ferme sans rien dire, et le bouton redit Commencer ») */
export const bilanEnRoute = cle => { const p = (store.get('pratiques', {}) || {})[cle]; return p && p.ids && p.rep && p.rep.length && p.rep.length < p.ids.length && p.ids.every(sitDe) ? p : null; };
export function pratiqueEnRoute(jours = 10) {
  const a = store.get('pratiques', {}) || {}, t = Date.now() - jours * 86400000;
  const l = Object.entries(a).filter(([id, p]) => p && p.t > t && !id.includes('~') && !id.startsWith('t-') && reprise(id)).sort((x, y) => y[1].t - x[1].t)[0];
  return l ? { id: l[0], fait: l[1].rep.length, n: l[1].n } : null;
}
let retourX = 'exos';
/* 3 étoiles = le niveau de l'examen : 35 sur 40, soit 87,5 % */
export { NIVEAU };
export const stars = sc => (sc >= NIVEAU ? 3 : sc >= 70 ? 2 : sc >= 40 ? 1 : 0);
export const starsHtml = sc => `<span class="stars" role="img" aria-label="${stars(sc)} étoile${stars(sc) > 1 ? 's' : ''} sur 3">${[0, 1, 2].map(i => `<i class="${i < stars(sc) ? 'on' : ''}"></i>`).join('')}</span>`;

/* ======================= Contexte d'exécution ======================= */
class Abort extends Error {}
/* ce que dit la planche d'un défi : une phrase, une précision ; juste ou faux portent leur marque */
const mots = (t, s = '', k = '') => `<div class="xd ${k}" role="status">${k ? `<p class="xver ${k}">${marque(k === 'ok', k !== 'ok')}${fr(t)}</p>` : `<b>${fr(t)}</b>`}${s ? `<p class="xd-p">${fr(s)}</p>` : ''}</div>`;
/* les défis au volant : tout tient sur une planche, du début à la fin. Rien ne s'écrit sur la route, et plus de compte à rebours :
   de la consigne à la première scène, un fondu (Elisa, 25 décembre 2026 : « l'appli fait bas de gamme »). */
const DEFIS = ['feu', 'priorite', 'depassement', 'danger', 'eclairage'];
function makeX(ex) {
  const W = SIM;
  let alive = true; const unsubs = [];
  const X = {
    W, ex,
    live: () => alive,
    stop() { alive = false; unsubs.forEach(u => u()); },
    check() { if (!alive) throw new Abort(); },
    /* attend qu'une condition soit vraie (évaluée à chaque image) */
    tick(pred) {
      return new Promise((res, rej) => {
        const off = W.onTick(dt => { if (!alive) { off(); rej(new Abort()); return; } let r = false; try { r = pred(dt); } catch (e) { off(); rej(e); return; } if (r) { off(); res(r); } });
        unsubs.push(off);
      });
    },
    /* attendre un geste sur un bouton, ou qu'une chose soit vraie. Le premier des deux arrête l'autre : le chrono d'une question validée
       continuait sinon à tourner derrière la question suivante, et y affichait « Temps écoulé » (Elisa, 24 décembre 2026). */
    premier(b, geste, vrai) {
      return new Promise((res, rej) => {
        const fin = v => { off(); b.removeEventListener('click', h); res(v); }, h = () => { if (geste() !== false) fin('geste'); };
        const off = W.onTick(dt => { if (!alive) { off(); rej(new Abort()); return; } let r = false; try { r = vrai && vrai(dt); } catch (e) { off(); rej(e); return; } if (r) fin('temps'); });
        b.addEventListener('click', h); unsubs.push(off);
      });
    },
    /* une scène qui se joue pendant qu'on lit : « coupe » l'arrête net, sans qu'elle déborde sur la suivante */
    fork() { let vif = true; const Y = Object.create(X); Y.tick = pred => X.tick(dt => { if (!vif) throw new Abort(); return pred(dt); }); Y.sleep = async t => { const end = performance.now() + t; await Y.tick(() => performance.now() >= end); }; Y.coupe = () => { vif = false; }; return Y; },
    /* suivre la route image par image ; tout s'arrête avec l'exercice, même quitté au milieu d'une étape */
    suivre(f) { const off = W.onTick(f); unsubs.push(off); return off; },
    async sleep(t) { const end = performance.now() + t; await X.tick(() => performance.now() >= end); },
    /* un défi : la planche prend la hauteur du plus long de ses textes, puis seul le texte change ; la scène, au-dessus, ne bouge pas */
    defi(textes, bas, cls = '') {
      const k = 'xdefi ' + cls, h = Math.max(...textes.map(t => mesure(mots(...t) + bas, k)));
      const c = X.card(mots(...textes[0]) + bas, k, h); fenetre(h); return c;
    },
    dis(t, s = '', k = '') { const q = $('#xCard .xd'); if (!q) return; q.outerHTML = mots(t, s, k); },
    hold(el, down, up) {
      if (!el) return;
      let on = false;
      const d = e => { e.preventDefault(); if (on) return; on = true; el.classList.add('down'); down(); };
      const u = e => { if (!on) return; on = false; el.classList.remove('down'); up && up(); };
      el.addEventListener('pointerdown', d); el.addEventListener('pointerup', u); el.addEventListener('pointercancel', u); el.addEventListener('pointerleave', u);
    },
    step(i, n) {
      $('#xStep').textContent = n > 1 ? `${i} sur ${n}` : '';
      // barre de progression en segments : une case par situation, colorée après la réponse
      const pg = $('#xProg'), pas = $('#xPas'); if (!pg) return; pas.hidden = n < 2; pas.innerHTML = `<span class="vo">Question </span>${i} sur ${n}`;
      if (n < 2) { pg.hidden = true; pg.innerHTML = ''; return; }
      if (pg.childElementCount !== n) pg.innerHTML = Array.from({ length: n }, () => '<i></i>').join('');
      pg.hidden = false; [...pg.children].forEach((e, k) => e.classList.toggle('cur', k === i - 1));
    },
    mark(i, etat) { const e = $('#xProg') && $('#xProg').children[i]; if (e) { e.classList.remove('cur'); e.classList.add(etat); } },
    speedo(on, limit) { $('#xSpeed').hidden = !on; X.limit(limit); },
    limit(v) { const el = $('#xLimit'); if (!v) { el.innerHTML = ''; el.hidden = true; return; } el.hidden = false; el.innerHTML = sign('B14:' + v); el.dataset.v = v; },
    /* des bonnes réponses d'affilée : une pastille qui grandit, sans rien interrompre */
    combo(n) { const e = $('#xCombo'); if (!e || n < 3 || discret()) return; e.innerHTML = `<b class="num">${n}</b> de suite`; e.className = 'xcombo ' + (n >= 8 ? 'top' : n >= 5 ? 'fort' : ''); void e.offsetWidth; e.classList.add('on'); Sound.note(n - 1); clearTimeout(X._co); X._co = setTimeout(() => e.classList.remove('on'), 1700); },
    /* la planche : si elle est déjà là, elle reste ; son contenu change en fondu et son bord glisse jusqu'à sa nouvelle hauteur */
    card(html, cls = '', h = 0) { return planche(html, cls, h); },
    hideCard: cacheCarte,
    /* une décision à deux gestes : la situation se lit dès le départ, les deux boutons apparaissent quand l'image se fige, au même endroit.
       Rend la question : l'appeler montre les boutons et renvoie l'index choisi. */
    ask(q, choices, sub = '') {
      const html = `<div class="xq">${sub ? `<p class="xq-ctx">${fr(sub)}</p>` : ''}<b>${fr(q)}</b></div><div class="xchoices">${choices.map((t, i) => `<button class="xchoice" data-i="${i}">${esc(t)}</button>`).join('')}</div>`;
      const h = mesure(html, 'xask xdefi'), c = X.card(html, 'xask xdefi attend', h); $('.xq b', c).textContent = 'Regarde bien.'; $$('.xchoice', c).forEach(b => { b.disabled = true; }); fenetre(h);
      return () => new Promise((res, rej) => {
        c.classList.remove('attend'); $('.xq b', c).innerHTML = fr(q); const L = $$('.xchoice', c); L.forEach(b => { b.disabled = false; });
        const t0 = performance.now(); let fait = false;
        L.forEach(b => b.addEventListener('click', () => { if (fait || performance.now() - t0 < 380) return; fait = true; haptic(); Sound.ui('tap'); taire(); L.forEach(x => { x.disabled = true; x.classList.add(x === b ? 'choisi' : 'dim'); }); res(+b.dataset.i); }));
        const off = W.onTick(() => { if (!alive) { off(); rej(new Abort()); } }); unsubs.push(off);
      });
    },
    /* le verdict, avec sa phrase et « Continuer » */
    verdict(ok, title, body, extra = '') {
      return new Promise((res, rej) => {
        const c = X.card(`<div class="xd"><p class="xver ${ok ? 'ok' : 'ko'}">${marque(ok, !ok)}${esc(title)}</p><div class="xd-p">${body}</div>${extra}</div><div class="xbtns">${body ? redire() : ''}<button class="btn" id="xNext">Continuer</button></div>`, 'xverdict xdefi'); ecoute(c, () => { const e = $('.xd-p', c).cloneNode(true); $$('.vo', e).forEach(v => v.remove()); return $$('.xli>span', e).length ? $$('.xli>span', e).map(v => v.textContent.trim().replace(/([^.!?…])\s+(?=[A-ZÉÈÀÔÎ])/, '$1. ')).join(' ') : e.textContent.trim(); });
        $('#v-exo').style.bottom = Math.round(c.offsetHeight + ARC * 0.5) + 'px'; if (Engine.tiens) Engine.tiens(true); glideRegion(500);   // la planche monte, la scène glisse avec elle : ni zoom, ni recadrage
        $('#xNext', c).addEventListener('click', () => { haptic(); Sound.ui('tap'); res(); }, { once: true });   // la planche reste : la situation suivante y prend place
        const off = W.onTick(() => { if (!alive) { off(); rej(new Abort()); } }); unsubs.push(off);
      });
    },
    wet(on) { mouille(on); },
    gap(on) { $('#xGap').hidden = !on; },
    /* bandeau « Observe la situation » avec sa barre de progression (durée T en secondes) */
    obs(on, T = 3) {
      // l'observation s'affiche dans la pastille du titre (rien ne se superpose au compteur ni à la scène)
      const el = $('#s-exo .xt-bar'), bar = $('#xObsBar');
      if (!on) { el.classList.remove('obs'); return; }
      bar.style.transition = 'none'; bar.style.transform = 'scaleX(0)'; void bar.offsetWidth;
      bar.style.transition = `transform ${T}s linear`; bar.style.transform = 'scaleX(1)'; el.classList.add('obs');
    },
    /* le feu qu'on approche, en grand et en toutes lettres : au loin, sur un téléphone, il fait trois points de haut */
    feu(etat) {
      const el = $('#xZoom'); if (!el) return; if (!etat) { el.classList.remove('on'); return; }
      el.className = 'xzoom feuz'; el.innerHTML = `<span class="feu3 ${etat}"><i></i><i></i><i></i></span><em>${{ vert: 'Vert', orange: 'Orange', rouge: 'Rouge', clignotant: 'Clignote' }[etat]}</em>`; el.hidden = false; requestAnimationFrame(() => el.classList.add('on'));
    },
    dessin(nom, legende) { const el = $('#xZoom'); if (!el || !DESSINS[nom]) return; el.className = 'xzoom'; el.innerHTML = `<span class="xz-d">${DESSINS[nom]}</span><em>${esc(legende || '')}</em>`; el.hidden = false; requestAnimationFrame(() => el.classList.add('on')); },
    /* loupe : le panneau de la scène, net et lisible, en haut à gauche (les vrais panneaux sont à droite : elle ne les cache pas) */
    loupe(ids, petite = false, legende = 'Zoom') {
      const el = $('#xZoom'); if (!el) return;
      if (!ids || !ids.length) { el.classList.remove('on'); return; }
      el.classList.remove('feuz'); el.innerHTML = ids.slice(0, 3).map(id => `<span>${id[0] === '@' ? voyantSvg(id.slice(1)) : sign(id)}</span>`).join('') + `<em>${legende}</em>`; el.classList.toggle('petite', petite); el.classList.toggle('n3', ids.length > 2); el.classList.toggle('multi', ids.length > 1); el.style.setProperty('--n', Math.min(3, ids.length));
      el.hidden = false;
      // cadrage serré sur le panneau (un panneau d'agglomération n'occupe que le milieu de son carré)
      $$('svg', el).forEach(sv => { try { const b = sv.getBBox(); if (b.width > 4 && b.height > 4) sv.setAttribute('viewBox', `${(b.x - 2).toFixed(1)} ${(b.y - 2).toFixed(1)} ${(b.width + 4).toFixed(1)} ${(b.height + 4).toFixed(1)}`); } catch (e) {} });
      requestAnimationFrame(() => el.classList.add('on'));
    }
  };
  return X;
}

/* ======================= Dangers pour le freinage ======================= */
/* Chaque danger : { S, trig (m devant le pare-chocs au déclenchement), half, real, start(), tick(dt), inLane(), resume(), nom } */
const stopD = (v, a, tr = 1) => v * tr + v * v / (2 * a);
const HZ = {
  pieton(W, S, o) {
    const ville = W.cfg.env === 'ville', x0 = ville ? 3.95 : 4.6;
    if (ville) { W.voiture({ S: S - 4.6, x: 4.6, couleur: 0x9AA3AF }); W.voiture({ S: S + 4.6, x: 4.6, couleur: 0x2E3440 }); }
    const a = W.pieton({ S, x: x0, haut: o.nuit ? 0x30343c : pick(SHIRTS), bas: o.nuit ? 0x22252b : 0x2B3445 });
    a.g.rotation.y = Math.PI / 2;
    return { S, half: 0.3, real: true, nom: 'Piéton qui surgit', extra: 1.0,
      start() { a.go(0, o.nuit ? -1.15 : -1.5); }, tick() { if (!this.free && a.x <= LANE + 0.15) { a.go(0, 0); a.g.rotation.y = Math.PI / 2; } },
      inLane: () => Math.abs(a.x - W.player.x) < 1.3, resume() { this.free = true; a.go(0, -1.5); } };
  },
  enfant(W, S, o) {
    const h = HZ.pieton(W, S, o); const a = W.enfant({ S, x: 4.1 }); a.g.rotation.y = Math.PI / 2;
    W.actors.filter(x => x.kind === 'pieton' && Math.abs(x.S - S) < 0.1 && x !== a).forEach(x => x.remove());
    return { ...h, nom: 'Enfant qui traverse en courant', start() { a.go(0, -2.6); }, tick() { if (!this.free && a.x <= LANE + 0.1) a.go(0, 0); }, inLane: () => Math.abs(a.x - W.player.x) < 1.3, resume() { this.free = true; a.go(0, -2.2); } };
  },
  ballon(W, S, o) {
    const ville = W.cfg.env === 'ville';
    if (ville) { W.voiture({ S: S - 4.8, x: 4.6, couleur: 0xF2B233 }); W.voiture({ S: S + 4.4, x: 4.6, couleur: 0x3A6DF0 }); }
    const b = W.ballon({ S: S - 1.2, x: 4.3 }), k = W.enfant({ S, x: 4.6 }); k.g.rotation.y = Math.PI / 2;
    return { S, half: 0.3, real: true, nom: 'Ballon puis enfant', extra: 1.45,
      start() { b.go(0, -3.6); setTimeout(() => k.go(0, -2.5), 750); }, tick() { if (!this.free && k.x <= LANE + 0.1) k.go(0, 0); if (b.x < -9) b.go(0, 0); },
      inLane: () => Math.abs(k.x - W.player.x) < 1.3, resume() { this.free = true; k.go(0, -2.2); } };
  },
  portiere(W, S, o) {
    const p = W.portiere({ S, x: 4.6, couleur: pick([0x2E3440, 0x9AA3AF, 0xE84A4A]) });
    return { S: S - 0.6, half: 0.2, real: true, nom: 'Portière qui s’ouvre', extra: 0.9, opened: false,
      start() { p.open(700); this.opened = true; }, inLane() { return this.opened && W.player.x > 1.2; }, resume() {} };
  },
  sortie(W, S, o) {
    const a = W.voiture({ S, x: 8.2, couleur: pick([0x2FA37A, 0x3A6DF0, 0xF4F6FA]) }); a.g.rotation.y = Math.PI / 2; a.fixedHeading = true;
    return { S, half: 1.0, real: true, nom: 'Voiture qui sort d’un parking', extra: 1.15,
      start() { a.go(0, -2.6); }, tick() { if (!this.free && a.x <= 3.9) { a.go(0, 0); a.brake = true; } },
      inLane: () => a.x - 2.1 < W.player.x + 0.95, resume() { this.free = true; a.brake = false; a.go(0, -3); } };
  },
  biche(W, S, o) {
    const a = W.biche({ S, x: -9 }); a.g.rotation.y = -Math.PI / 2;
    return { S, half: 0.7, real: true, nom: 'Animal sauvage', extra: 1.0,
      start() { a.go(0, 5.2); }, tick() { if (!this.free && a.x >= LANE - 0.1) a.go(0, 0); },
      inLane: () => Math.abs(a.x - W.player.x) < 1.4, resume() { this.free = true; a.go(0, 5); } };
  },
  bouchon(W, S, o) {
    const cars = [0, 6.2, 12.4].map((d, i) => { const c = W.voiture({ S: S + 2.1 + d, x: LANE, couleur: [0x2E3440, 0xE84A4A, 0x9AA3AF][i] }); c.brake = true; return c; });
    return { S: S + 0.1, half: 0, real: true, nom: 'Bouchon à l’arrêt', extra: 3.2, start() {}, inLane: () => true, resume() { cars.forEach((c, i) => { c.brake = false; c.go(0, 0); setTimeout(() => c.go(7, 0), 300 + i * 250); }); this.cleared = true; } };
  },
  'freine-devant'(W, S, o) {
    const v0 = W.player.v || 13; let c = null, vl = v0 * 0.82, braking = false;
    return { get S() { return c ? c.S - 2.1 : Infinity; }, half: 0, real: true, nom: 'La voiture de devant pile', extra: 0, follow: true,
      prepare() { c = W.voiture({ S: W.player.s + FRONT + 2.1 + v0 * 3.4, x: LANE, couleur: pick([0x2E3440, 0x9AA3AF, 0x3A6DF0]) }); c.vS = vl; c.tick = dt => { if (braking) { vl = Math.max(0, vl - 7 * dt); c.brake = true; } c.vS = vl; }; },
      start() { braking = true; Sound.ui('brake'); }, inLane: () => true, resume() { braking = false; if (c) c.brake = false; vl = 0; setTimeout(() => { vl = v0 * 1.7; }, 400); setTimeout(() => { if (c) c.remove(); }, 9000); } };
  },
  bus(W, S, o) {
    const b = W.bus({ S: S + 7, x: 4.5 }); b.brake = true;
    const a = W.pieton({ S: S + 0.6, x: 3.2, haut: pick(SHIRTS) }); a.g.rotation.y = Math.PI / 2; a.g.visible = true;
    return { S, half: 0.3, real: true, nom: 'Piéton qui passe devant le bus', extra: 0.95,
      start() { a.go(0, -1.6); }, tick() { if (!this.free && a.x <= LANE + 0.15) a.go(0, 0); },
      inLane: () => Math.abs(a.x - W.player.x) < 1.3, resume() { this.free = true; a.go(0, -1.5); } };
  },
  'faux-pieton'(W, S, o) {
    const ville = W.cfg.env === 'ville';
    const a = W.pieton({ S, x: ville ? 6.3 : 5.2, haut: pick(SHIRTS) }); a.g.rotation.y = Math.PI / 2;
    return { S, half: 0.3, real: false, nom: 'Piéton qui attend', extra: 1.6, start() {}, inLane: () => false, resume() {} };
  }
};

/* ======================= Mécaniques ======================= */
const MECA = {};

/* ---------- Situations d'examen : une courte vidéo, un arrêt sur image, une question, des réponses A à D ---------- */
const SECOURS = ['ambulance', 'police', 'pompiers', 'samu', 'vsav', 'gendarmerie'];
const TYPES3D = ['moto', 'trottinette', 'tram', 'train', 'voiture', 'velo', 'pieton', 'enfant', 'bus', 'camion', 'tracteur', 'biche', 'ambulance', 'police', 'pompiers', 'samu', 'vsav', 'gendarmerie', 'fourgon', 'depanneuse', 'triangle', 'portiere', 'feu', 'ballon'];
const OBS = 3.6;                                                   // durée de la « vidéo » avant l'arrêt sur image (s)
const BIG = ['moto', 'tram', 'train', 'voiture', 'velo', 'ambulance', 'police', 'pompiers', 'samu', 'vsav', 'gendarmerie', 'fourgon', 'depanneuse', 'bus', 'camion', 'tracteur'];
const rollOf = sc => { const v = (sc.kmh ?? 30) / 3.6; return { v, d: Math.min(8, v * 0.6) }; };
/* T : durée de la vidéo. La voiture et les usagers mobiles partent en arrière d'autant,
   pour se trouver exactement à la place prévue au moment de l'arrêt sur image. */
function stageScene(W, sc, T = 0) {
  const env = sc.env || 'ville', cars = sc.carrefour ? [sc.carrefour.S] : [], { v, d } = rollOf(sc), tR = v > 0 ? d / v : 0.6;
  const ligne = typeof sc.ligne === 'string' ? [{ de: -200, a: 900, type: sc.ligne }] : sc.ligne && sc.ligne.map(g => (g.de <= 0 ? { ...g, de: -200 } : g));
  W.load({ env, meteo: sc.meteo || 'jour', kmh: sc.kmh ?? 30, longueur: 900, depart: !T && sc.depart !== undefined ? sc.depart : v > 0 ? d - v * T : 0, graine: sc.graine || 9, camera: sc.camera || 'vue', cadre: sc.cadre, voie: sc.voie, relief: sc.relief, virage: sc.virage, cote: sc.cote, chaussee: sc.chaussee, sansGarees: sc.sansGarees, insertion: sc.insertion, sortie: sc.sortie,
    ligne, carrefours: cars,
    zones: [].concat(sc.giratoire ? [{ de: sc.giratoire - 4, a: sc.giratoire + 34 }] : [], sc.tunnel ? [{ de: sc.tunnel - 10, a: 900 }] : [], sc.rails ? [{ de: sc.rails - 8, a: sc.rails + 8 }] : []),
    // pas de voiture garée entre nous et un piéton ou un usager au bord de la route : il doit rester bien visible
    montres: (sc.signaux || []).map(g => [g[1], g[2] ?? 5]),
    reserve: [d].concat((sc.acteurs || []).flatMap(a => (a.x > 2.4 ? [a.S || 0, (a.S || 0) - 10, (a.S || 0) - 20] : [a.S || 0])), sc.passage ? [sc.passage, sc.passage - 10, sc.passage - 20] : [], sc.libre || []) });
  W.lights(Object.assign({ position: false, croisement: ['nuit', 'brouillard', 'pluie', 'neige'].includes(sc.meteo), route: false, brouillardAv: sc.meteo === 'brouillard', brouillardAr: false, detresse: false, clignotant: null }, sc.feux || {}));
  if (sc.carrefour) W.carrefour(sc.carrefour.S, { ligne: sc.carrefour.ligne, forme: sc.carrefour.forme, largeur: sc.carrefour.largeur });
  if (sc.sas) W.sas(sc.sas);
  if (sc.giratoire) W.giratoire(sc.giratoire);
  if (sc.passage) W.passage(sc.passage);
  if (sc.chevrons) W.chevrons(-190, 800, 38);
  if (sc.tunnel) W.tunnel(sc.tunnel, 900);
  if (sc.maisons) W.maisons(-160, 300);
  if (sc.rails) W.rails(sc.rails);
  if (sc.pn) { const b = W.aide({ type: 'pn', S: sc.pn, ecart: 3.2, baissees: !T }); if (T) { let t = 0, fait = false; W.auTick(dt => { t += dt; if (!fait && t > T * 0.3) { fait = true; b.act(); } }); } }
  (sc.marquages || []).forEach(([S, x, k]) => W.marquage(S, x, k));
  if (sc.jaune) W.bordJaune(sc.jaune[0], sc.jaune[1], !!sc.jaune[2]);
  W.voyant(sc.voyant || null);
  const sx = env === 'ville' ? 5.9 : env === 'autoroute' ? 7.2 : 4.4;
  const signs = (sc.signaux || []).map(([id, S, x, t, pan]) => W.panneau(id, S, x ?? sx, { taille: t || 1.2, pan }));
  // vue du conducteur : le tableau de bord en bas de l'image, comme dans les vidéos de l'examen
  dash(dedans(sc.camera || 'vue') && T > 0, true);
  const actors = (sc.acteurs || []).map(o => {
    const t = TYPES3D.includes(o.type) ? o.type : 'voiture';
    // positions de la fiche = départ d'un court roulage (tR) : on en déduit la place à l'arrêt sur image, puis le départ de la vidéo
    const vS = o.kmh ? o.kmh / 3.6 : 0, vx = o.vx || 0, x1 = (o.x ?? LANE) + vx * tR;
    // un piéton qui traverse part du trottoir (pas de l'intérieur d'un immeuble) : il attend puis se met en marche
    let xs = x1 - vx * T, attente = 0;
    if (vx) { const lim = BIG.includes(t) ? 100 : env === 'ville' ? 8.4 : 11; if (Math.abs(xs) > lim && Math.abs(xs) > Math.abs(x1)) { const xc = Math.sign(xs) * lim; attente = T - Math.abs(xc - x1) / Math.abs(vx); xs = xc; } }
    const a = t === 'feu' ? W.feu({ S: o.S, x: o.x ?? 5.4, etat: o.etat || 'vert', fleche: o.fleche, flecheO: o.flecheO, velo: o.velo })
      : W[t]({ S: (o.S ?? 20) + vS * (tR - T), x: xs, couleur: o.couleur, gilet: o.gilet, haut: o.haut, gyro: o.gyro, enfant: o.enfant, convoi: o.convoi, charge: o.charge, sens: (o.kmh || 0) < 0 ? -1 : 1 });
    if (vS) a.vS = vS;
    if (vx) {
      if (o.cap === undefined) a.g.rotation.y = Math.atan2(-vx, vS);
      if (attente > 0) { let w = attente; const prev = a.tick; a.tick = (dt, tt, self) => { if (w > 0 && (w -= dt) <= 0) a.vx = vx; if (prev) prev(dt, tt, self); }; } else a.vx = vx;
    }
    if (o.cap !== undefined) { a.g.rotation.y = o.cap * Math.PI / 180; a.fixedHeading = true; }
    if (o.freine) a.brake = true;
    if (o.clignotant) W.clignote(a, o.clignotant);
    if (o.phares && W.phares) W.phares(a, o.phares);   // « route » : il nous éblouit
    if (o.couche) { a.g.rotation.z = Math.PI / 2 * (o.type === 'moto' ? 0.92 : 1); a.y = o.type === 'moto' ? 0.42 : 0.24; a.fixedHeading = true; }
    if (o.taille) a.g.scale.multiplyScalar(o.taille);
    if (o.geste) { a.geste = o.geste; if (W.poseGeste) W.poseGeste(a); }
    if (o.cache) a.hidden = true;   // il n'arrive qu'après la réponse
    if (t === 'portiere' && o.ouverte) a.open(10);
    if (t === 'feu' && o.etat === 'clignotant') { let on = true; a.tick = (dt, tt) => { const k = Math.sin(tt * 6) > 0; if (k !== on) { on = k; a.set(k ? 'clignotant' : 'eteint'); } }; }
    return a;
  });
  if (W.egoSet) W.egoSet(sc.ego || {});
  // les accessoires du décor (balises d'un tunnel, passage à niveau, flaques, victime…) : là dès le début, sans texte
  (sc.accessoires || []).forEach(sp => { const h = W.aide(sp, actors); if (!h) return; h.show(true); if (h.pose) h.pose(1); if (h.clignote && sp.clignote !== undefined) h.clignote(); });
  return { actors, signs };
}
/* La planche de bord (consigne, question, résultat) se range avec un léger délai ; si une autre arrive entre-temps, on ne la cache pas. */
let tCarteX = 0;
const ARC = 16;   // le bord bombé de la planche, au-dessus d'elle
/* ce qui se lit peut défiler ; les boutons restent sous le pouce */
const corps = html => { const i = html.lastIndexOf('<div class="xbtns">'); return `${jauge()}<div class="xc-in">${i < 0 ? html : html.slice(0, i)}</div>${i < 0 ? '' : html.slice(i)}`; };
function planche(html, cls = '', haut = 0) {
  const c = $('#xCard'), la = !c.hidden && c.classList.contains('on'), h0 = la ? c.offsetHeight : 0; c.onscroll = null; c.style.height = '';
  c.getAnimations().forEach(a => { try { a.cancel(); } catch (e) {} }); c.className = `xcard ${cls}${la ? ' on neuf' : ''}`; c.innerHTML = corps(html); if (haut) c.style.height = haut + 'px'; clearTimeout(tCarteX); if (la) hauteur(c, h0); else montreCarte(c); return c;
}
function hauteur(c, h0) { const h = c.offsetHeight; if (h0 && Math.abs(h - h0) > 2 && !calme() && c.animate) c.animate([{ height: h0 + 'px' }, { height: h + 'px' }], { duration: 380, easing: 'cubic-bezier(.32,.72,0,1)' }); return h; }
/* la question se mesure avant que la scène n'apparaisse : la planche a sa hauteur définitive dès la première image, et la caméra aussi.
   apres : ce qui remplacera la question ; la planche est tout de suite assez haute pour les deux, elle ne bouge plus au verdict */
function mesure(html, cls, apres = '') { const m = document.createElement('div'); m.className = `xcard on ${cls}`; m.style.cssText = 'visibility:hidden;transition:none;animation:none'; m.setAttribute('aria-hidden', 'true'); m.innerHTML = corps(html); $('#s-exo').appendChild(m); let h = m.offsetHeight; if (apres) { m.classList.add('fini'); $('.xq', m).innerHTML = apres; h = Math.max(h, m.offsetHeight); } m.remove(); return h; }
function montreCarte(c) { clearTimeout(tCarteX); c.hidden = false; requestAnimationFrame(() => c.classList.add('on')); }
/* la 3D occupe la place laissée libre au-dessus de la carte : le sujet n'est jamais caché derrière */
function auDessus(c, ms = 0) { const v3 = $('#v-exo'), t = $('#s-exo .xtop'); v3.style.bottom = Math.round(Math.min(c.offsetHeight + 16, $('#app').offsetHeight - (c.classList.contains('xresult') ? 190 : 260))) + 'px'; if (t) v3.style.top = Math.round(t.offsetTop + t.offsetHeight + 4) + 'px'; if (ms) { if (Engine.tiens) Engine.tiens(true); glideRegion(ms); } else { if (Engine.tiens) Engine.tiens(false); syncRegion(); } }
function cacheCarte() { const c = $('#xCard'); c.classList.remove('on'); clearTimeout(tCarteX); tCarteX = setTimeout(() => { c.hidden = true; }, 260); }
/* la pluie sur le pare-brise : des gouttes de toutes tailles, dessinées une fois ; on ne les voit que de la place du conducteur */
let gouttes = false;
function mouille(on) {
  const w = $('#xWet'); if (!w) return; w.hidden = !on; if (!on || gouttes) return; gouttes = true;
  const c = document.createElement('canvas'), k = 2, W0 = 393, H0 = 560; c.width = W0 * k; c.height = H0 * k; const x = c.getContext('2d'); x.scale(k, k);
  for (let i = 0; i < 150; i++) {
    const r = 0.8 + Math.pow(Math.random(), 3) * 4.2, X = Math.random() * W0, Y = Math.random() * H0, l = r * (1 + Math.random() * 0.5), g = x.createRadialGradient(X - r * 0.3, Y + r * 0.35, 0, X, Y, l);
    g.addColorStop(0, 'rgba(255,255,255,.5)'); g.addColorStop(0.6, 'rgba(210,224,240,.2)'); g.addColorStop(1, 'rgba(30,42,60,.26)'); x.fillStyle = g; x.beginPath(); x.ellipse(X, Y, r, l, 0, 0, 7); x.fill();
    if (r > 2) { x.fillStyle = 'rgba(255,255,255,.75)'; x.beginPath(); x.arc(X - r * 0.35, Y - r * 0.4, r * 0.2, 0, 7); x.fill(); }
  }
  $('.xw-g', w).style.backgroundImage = `url(${c.toDataURL('image/png')})`;
}
/* Trois façons de poser une situation (champ « mode », posé par gen/pratique.py) :
   video : la scène se joue quelques secondes puis se fige (il faut observer) ; image : l'image figée au moment de décider,
   sans vidéo (un panneau à lire, une scène à l'arrêt) ; qcm : une question de cours, posée directement, sans décor. */
const modeOf = sc => sc.mode || 'video';
const dedans = cam => cam === 'vue' || cam === 'cockpit' || cam === 'lecture' || cam === 'question';
/* le tableau de bord apparaît et s'efface en fondu, avec la vue du conducteur */
const dash = (on, net) => { $('#s-exo').classList.toggle('poste', !!on); if (SIM && SIM.poste) { SIM.poste(on, net); SIM.retro(true); } };
/* Ouvre le décor d'une situation : toujours en fondu enchaîné, la nouvelle scène vit déjà dessous. Ni écran blanc, ni numéro
   plein écran : le compte est dans la barre du haut. */
/* h : la hauteur de la planche. La fenêtre 3D prend sa place définitive sous le fondu, et l'échelle est tenue : plus rien ne grossit
   ni ne rapetisse, de la première image à la correction (« un zoom brutal avant une question »). */
function fenetre(h, qcm = 0) { const v = $('#v-exo'); v.style.setProperty('--carte', h + 'px'); v.style.bottom = Math.round(h + ARC * 0.5) + 'px'; v.style.top = qcm ? '60px' : ''; if (Engine.tiens) Engine.tiens(false); syncRegion(); if (Engine.tiens) Engine.tiens(qcm || true); }
function ouvre(X, monter, h = 0, apres = null) {
  if (Engine.xfade) Engine.xfade(520);
  $('#s-exo').classList.remove('qcm');
  if (Engine.scenePlot) Engine.scenePlot(false);
  if (Engine.hidden) Engine.hidden(false);
  if (Engine.hiRes) Engine.hiRes(false);
  if (h) { fenetre(h); if (apres) apres(); } else { $('#v-exo').style.bottom = $('#v-exo').style.top = ''; if (Engine.tiens) Engine.tiens(false); syncRegion(); }
  return monter();
}
/* la caméra d'une situation, une seule du début à la fin : celle de la question */
const fixe = sc => { const cam = sc.puis || sc.camera || 'vue'; return Object.assign({}, sc, { camera: dedans(cam) ? 'question' : cam, puis: undefined }); };
/* Image figée : la caméra est cadrée sur ce qu'il faut lire (le panneau, sinon l'usager à observer). Après une vidéo, elle garde son
   échelle : elle tourne un peu la tête si ce qu'il faut voir touche le bord, et c'est tout. */
function cadre(X, sc, st, ms, avance = 0) {
  const W = X.W, cam = sc.puis || sc.camera || 'vue', ecart = a => a.S - W.player.s, proche = a => !a.hidden && a.kind !== 'feu' && ecart(a) > 6 && ecart(a) < 90, feu = a => a.kind === 'feu' && ecart(a) > 4;
  const sign = st.signs[sc.cle ?? 0], key = sign || (sc.focus !== undefined ? st.actors[sc.focus] : st.actors.find(proche) || st.actors.find(feu));
  // un panneau seul se regarde de plus près ; avec d'autres usagers, le cadre reste large. Il finit toujours loin du bord.
  const seul = sign && !(sc.acteurs || []).length, fov = seul ? 27 : 34;
  if (key && cam === 'question') { W.regarde(key, null, ms, 0, key.kind === 'feu' ? 2.3 : 0, cam, 0.24, 0, avance * (W.player.v - (key.vS || 0))); if (sign && ms) W.eclaire(sign, 0xffc629, 1300); }
  else if (cam === 'question') W.pose('question', ms);
  else if (key && dedans(cam)) { if (sign) { W.regarde(sign, fov, ms, 0.55, 0, cam, seul ? 0.12 : 0.15, seul ? 2.5 : 4.5); W.eclaire(sign, 0xffc629, 1300); } else if (key.kind === 'feu') W.regarde(key, 34, ms, 0.6, 2.3, cam, 0.13, 0.5); else W.regarde(key, 32, ms, 0.6, 0, cam, 0.13, 5.5); }
  else if (dedans(cam)) W.pose('lecture', ms);
  else if (sc.puis) W.pose(sc.puis, ms);
  dash(false, true);
  // l'image passe en pleine résolution une fois la caméra posée (pas pendant qu'elle bouge)
  const tok = X.demo; setTimeout(() => { if (X.live() && X.demo === tok && W.timeScale === 0 && Engine.hiRes) Engine.hiRes(true); }, ms + 520);
}
/* loupe et étiquettes, une fois la scène arrêtée */
function reperes(X, sc) {
  if (sc.voyant) X.loupe(['@' + sc.voyant]);
  else if (sc.bruit) X.dessin(sc.bruit, sc.bruit === 'sirene3' ? 'Trois tons' : 'Sirène');   // ce qu'on entend se voit aussi, pour qui n'entend pas
  else if (sc.loupe) X.dessin(sc.loupe[0], sc.loupe[1]);
  else if (sc.signaux && sc.signaux.length) X.loupe(sc.signaux.map(g => g[0]), !dedans(X.W.camMode));   // vus d'en haut, les panneaux sont déjà agrandis dans la scène
  else { const f = feuDe(sc); if (f) X.feu(f); }   // au loin, on ne voit pas quelle lampe est allumée
  if (sc.etiquettes) Labels.set(sc.etiquettes.map(([k]) => 'q' + k), sc.etiquettes.map(e => [e[1], e[2]]), 'exo');
}
const feuDe = sc => { const f = (sc.acteurs || []).find(a => a.type === 'feu' && ['vert', 'orange', 'rouge', 'clignotant'].includes(a.etat)); return f ? f.etat : null; };
const poseReperes = (X, sc, st) => X.W.setAnchors(sc.etiquettes ? sc.etiquettes.map(([k]) => ({ id: 'q' + k, obj: st.actors[k], dy: 2.3 })) : []);
/* Joue la situation comme une courte vidéo, puis fige l'image. */
async function playScene(X, sc, h, c, monte) {
  const W = X.W; sc = fixe(sc);
  X.demo = (X.demo || 0) + 1;   // une démonstration en cours s'arrête là
  X.loupe(null); Labels.clear();
  const st = ouvre(X, () => {
    const o = stageScene(W, sc, OBS); W.slow(1, 0);
    dash(false, true); X.wet(sc.meteo === 'pluie'); compteur(X, sc); poseReperes(X, sc, o); return o;
  }, h, c && c.classList.contains('regarde') ? () => descend(c) : null);
  // la vidéo : quelques secondes, un peu au ralenti, le temps de comprendre la situation ; la planche est en bas, on regarde la route
  const { v, d } = rollOf(sc);
  // qui a compris (ou qui refait) touche la route : elle file en accéléré jusqu'à la question
  let vite = false; const zone = $('#v-exo'), presse = e => { if (vite || (e.target.closest('button') && !e.target.closest('.q-r'))) return; vite = true; haptic(); taire(); W.slow(4, 160); if (rep) rep.remove(); }; zone.addEventListener('pointerdown', presse);
  let rep = null; if (c && c.classList.contains('regarde')) { $('.sur', c).insertAdjacentHTML('beforeend', `<button type="button" class="q-r">Répondre${CHEV}</button>`); rep = $('.q-r', c); rep.addEventListener('click', presse); }
  vers(0.7); const lu = lire(sc.contexte);
  try { if (v > 0) await X.tick(() => W.player.s >= d - v * 0.3); else { const t0 = performance.now(); await X.tick(() => vite || performance.now() - t0 >= (OBS - 0.3) * 1000); } } finally { zone.removeEventListener('pointerdown', presse); if (rep) rep.remove(); }
  // elle ralentit jusqu'à l'arrêt, sans à-coup ; le regard se pose en même temps : quand la question arrive, plus rien ne bouge
  cadre(X, sc, st, 900, 0.45); const arret = W.slow(0, 900);
  // la question attend que la situation soit dite jusqu'au bout ; elle remonte pendant que la voiture s'arrête, et tout se pose ensemble
  { let fini = !sc.contexte; Promise.resolve(lu).then(() => { fini = true; }); await X.sleep(calme() ? 900 : 420); await X.tick(() => fini || vite); if (monte) monte(); }
  // les réponses se touchent dès qu'elles se voient : l'image finit de se poser dessous
  st.pose = arret.then(() => vers(1)); st.cadrer = () => reperes(X, sc); if (!monte) await st.pose;
  return st;
}
/* Image figée : la scène est posée directement au moment de décider, cadrée sur ce qu'il faut lire. Pas de vidéo. */
async function showStill(X, sc, h) {
  const W = X.W;
  X.demo = (X.demo || 0) + 1;
  X.loupe(null); Labels.clear();
  const st = ouvre(X, () => {
    const o = stageScene(W, Object.assign({}, sc, sc.puis ? { camera: sc.puis } : {}), 0); W.slow(0, 0);
    X.wet(sc.meteo === 'pluie'); compteur(X, sc); poseReperes(X, sc, o);
    cadre(X, Object.assign({}, sc, { puis: undefined, camera: sc.puis || sc.camera }), o, 0); return o;   // cadrée d'emblée, sous le fondu
  }, h);
  st.cadrer = () => reperes(X, sc);
  return st;
}
/* la vitesse au compteur, sauf si elle est l'une des réponses (Karim : « 110 » en haut, et la question demande 110) */
const vendu = sc => (sc.choix || []).some(c => new RegExp(`(^|\\D)${Math.round(sc.kmh ?? 30)}\\s?(km/h|$)`).test(String(c)));
const compteur = (X, sc) => X.speedo(!!sc.compteur && !vendu(sc), vendu(sc) ? null : sc.limite || null);
/* La scène d'une question, en image fixe, hors de la pratique : séries, questions à revoir, examen rapide. Faux : rien à montrer. */
let nImage = 0;
export function imageDe(sc) {
  if (!has3D || !SIM || !sc || modeOf(sc) === 'qcm') return false;
  const cam = sc.puis || sc.camera || 'vue', s2 = Object.assign({}, sc, { camera: cam, puis: undefined }), n = ++nImage;
  if (Engine.current !== 'sim') Engine.world('sim');
  if (Engine.hiRes) Engine.hiRes(false);
  const o = stageScene(SIM, s2, 0); SIM.slow(0, 0); SIM.setAnchors([]); Labels.clear();
  const X1 = { W: SIM, demo: n, live: () => Engine.current === 'sim' && currentScreen() === 'serie' }; Object.defineProperty(X1, 'demo', { get: () => nImage });
  cadre(X1, s2, o, 0); return true;
}
/* la prochaine pratique, en image, derrière « S'entraîner » : sa première situation sur la route, à l'arrêt */
export function vitrine(ex) {
  const sc = (ex.situations || []).filter(x => modeOf(x) !== 'qcm'), s0 = sc.find(x => (x.camera || 'vue') !== 'vue' && x.camera !== 'cockpit') || sc[0] || { env: 'ville', camera: 'poursuite' };
  if (!has3D || !SIM) return; const n = ++nImage, s2 = Object.assign({}, s0, { camera: dedans(s0.camera || 'vue') ? 'poursuite' : s0.camera, puis: undefined });
  const o = stageScene(SIM, s2, 0); SIM.slow(0, 0); SIM.setAnchors([]); Labels.clear(); dash(false, true);
  const X1 = { W: SIM, live: () => n === nImage && currentScreen() === 'entrainer' }; Object.defineProperty(X1, 'demo', { get: () => nImage }); cadre(X1, s2, o, 0);
}
/* Question de cours : rien à montrer sur la route. Plot la pose, sur son plateau, et réagit à la réponse. */
async function showSheet(X, h, tenue) {
  X.demo = (X.demo || 0) + 1;
  const deja = $('#s-exo').classList.contains('qcm');
  if (Engine.xfade) Engine.xfade(deja ? 380 : 520);
  X.loupe(null); Labels.clear(); X.W.setAnchors([]); X.speedo(false, null); X.wet(false); dash(false, true);
  $('#s-exo').classList.add('qcm');
  if (Engine.hidden) Engine.hidden(true);
  if (Engine.plateau) { const P = Engine.plateau; Engine.scenePlot(true); P.ton('calme'); P.cadre(discret() ? 0.62 : 1); P.plot.humeur('neutre'); P.plot.regarde(0, -0.7); P.plot.joue(deja ? 'pense' : 'coucou'); }
  fenetre(h, tenue);
  return null;
}
/* Un usager est-il encore dans l'image, au-dessus de la carte ? */
const enVue = o => { if (!Engine.screenOf || !o || !o.g) return false; const p = Engine.screenOf(o.g, 0.9), a = $('#app').getBoundingClientRect(), c = $('#xCard').getBoundingClientRect(); return p.vis && p.x > a.left + 6 && p.x < a.right - 6 && p.y > a.top + 90 && p.y < c.top - 4; };
/* La démonstration est finie et ceux dont on parle sont sortis de l'image : on revient au moment de décider, où chacun est à sa place.
   L'élève lit la correction devant la scène, pas devant une route vide. */
function revient(X, sc, st) {
  if (modeOf(sc) === 'video') sc = fixe(sc);
  const W = X.W, fin = sc.fin || {}, cam = fin.camera || sc.puis || sc.camera || 'vue', s2 = Object.assign({}, sc, fin, { camera: cam, puis: undefined });
  // « Tu t'arrêtes ici » : notre voiture est là, derrière la barre jaune ; avant, on ne voyait que la barre
  const ligne = s2.depart === undefined && cam === 'fixe' && (fin.aides || []).find(a => a.type === 'zone' && a.S !== undefined && (a.long || 9) <= 1 && a.couleur === 'jaune');
  if (ligne) { s2.depart = ligne.S - 0.85 - FRONT; s2.kmh = 0; }
  if (Engine.xfade) Engine.xfade(700); if (X.haut) fenetre(X.haut);
  const o = stageScene(W, s2, 0); W.slow(0, 0); st.actors = o.actors; st.signs = o.signs;
  X.speedo(!!sc.compteur && !sc.fin, sc.limite || null); poseReperes(X, sc, o); cadre(X, s2, o, 0); reperes(X, s2); aides(X, fin.aides, o, sc.explication);
}
/* la règle dessinée dans la scène, avec son texte (les mêmes aides que dans les cours) */
function aides(X, list, st, exp = '') {
  const W = X.W; if (!list || !W.aide) return;
  const H = list.map(sp => { const h = W.aide(sp, st.actors); if (h) h.spec = sp; return h; }).filter(Boolean); H.forEach(h => { h.show(true); if (h.pose) h.pose(0.02); });
  Engine.tween(650, e => H.forEach(h => h.pose && h.pose(e)));   // le temps du simulateur est arrêté : elles se dessinent quand même
  const an = H.flatMap((h, j) => h.anchors.filter(a => a.texte && a.texte[0]).map((a, n) => ({ id: `r${j}_${n}`, obj: a.obj, dy: a.dy || 0, t: [a.texte[0], redit(a.texte[1], exp) ? '' : a.texte[1]], precis: vise(h.spec) })));   // la bulle ne répète pas la planche
  W.setAnchors(an.map(({ id, obj, dy, precis }) => ({ id, obj, dy, precis }))); Labels.set(an.map(a => a.id), an.map(a => a.t), 'exo'); return H;
}
/* Après la réponse : la scène reprend et la voiture fait ce qu'il fallait faire, pendant que la correction s'affiche.
   apres : { action, … }, écrites dans gen/demonstrations.py :
     continuer / ralentir / distance (kmh, acc) · arret (S : point d'arrêt, acc : freine au dernier moment, repart : [s, km/h])
     freinage (bandes réaction + freinage) · placer (voie, kmh : se décaler sans clignotant) · voie (voie, cote, attente)
     inserer, garer, depasser (attente), feux, attendre, aucune
   et, pour toutes : feux, compteur + limite, camera, duree, ouvrir : [i, s], feu : [[i, état, s]],
     acteurs : [[i, km/h, vx, s, acc]] (il accélère, freine et tourne comme un vrai usager), anneau : [i, km/h] (il tourne dans le rond-point). */
/* la règle, dessinée sur l'image arrêtée au moment de décider (Laurent : « figer l'image au moment clé et dessiner la règle ») */
function regle(X, sc, st) { X.demo++; if (Engine.hiRes) Engine.hiRes(false); revient(X, sc, st); }
/* « Voir le geste » : la scène reprend là où on a répondu, notre voiture fait ce qu'il fallait faire, puis la règle revient */
function geste(X, sc, st, fini) {
  chezPlot('sort');
  X.demo++; if (Engine.hiRes) Engine.hiRes(false); if (Engine.xfade) Engine.xfade(520); Labels.clear(); X.W.setAnchors([]);
  const o = stageScene(X.W, fixe(sc), 0); X.W.slow(0, 0); st.actors = o.actors; st.signs = o.signs; X.speedo(!!sc.compteur, sc.limite || null);
  demonstre(X, sc, st, fini, true);
}
/* ce que font les autres après la réponse : ils repartent, traversent, tournent dans l'anneau ; le feu change */
function usagers(X, sc, st, a, at) {
  (a.acteurs || []).forEach(([i, kmh, vx, s, acc]) => at(s || 0, () => { const o = st.actors[i]; if (o) { o.hidden = false; o.fixedHeading = false; o.vers((kmh || 0) / 3.6, vx || 0, acc || (o.kind === 'pieton' ? 2.6 : o.kind === 'ballon' ? 9 : 3.2)); } }));
  (a.feu || []).forEach(([i, etat, s]) => at(s || 0, () => { const o = st.actors[i]; if (o && o.set) o.set(etat); if (o && o.kind === 'feu' && $('#xZoom.feuz.on')) X.feu(etat); }));
  if (a.ouvrir) at(a.ouvrir[1] || 0.8, () => { const o = st.actors[a.ouvrir[0]]; if (o && o.open) o.open(700); });
  if (a.anneau && sc.giratoire) {
    const o = st.actors[a.anneau[0]], R = 10.5, cS = sc.giratoire + 14, v = (a.anneau[1] || 20) / 3.6; let th = Math.atan2(o.S - cS, o.x), u = 0;
    o.fixedHeading = true; o.vS = o.vx = 0;
    o.tick = dt => { u = Math.min(v, u + 2.5 * dt); th += u / R * dt; o.x = R * Math.cos(th); o.S = cS + R * Math.sin(th); o.g.rotation.y = th; o.g.userData.wheels && o.g.userData.wheels.forEach(w => { w.rotation.x -= u * dt / 0.35; }); };
  }
}
function demonstre(X, sc, st, fini, net = false) {
  const W = X.W, a = sc.apres, tok = X.demo, k = a.action;
  const live = () => X.live() && X.demo === tok && Engine.current === 'sim';   // quitter l'exercice arrête aussi la démonstration
  // les gestes sont minutés sur le temps du simulateur : un téléphone lent ne les décale pas par rapport aux usagers
  let t = 0; const prevus = [], off = W.onTick(dt => { if (!live()) { off(); return; } t += dt; for (const p of prevus) if (!p.fait && t >= p.s) { p.fait = true; p.fn(); } });
  const at = (s, fn) => { if (s <= 0) fn(); else prevus.push({ s, fn }); };
  const cam0 = a.camera || sc.puis || sc.camera || 'vue', cam = dedans(cam0) ? 'question' : cam0;
  if (Engine.hiRes) Engine.hiRes(false);   // la loupe reste : la correction parle du panneau, même une fois dépassé
  // la même caméra, ou un fondu vers une autre : jamais de vol, jamais de zoom
  if (net || W.camMode !== cam) { if (!net && Engine.xfade) Engine.xfade(520); W.pose(cam, 0); }
  if (k === 'aucune') { off(); return; }
  const cites = st.actors.filter(o => !o.hidden && o.kind !== 'feu' && enVue(o));   // ceux qu'on voyait au moment de répondre
  W.slow(1, 600);
  // la limite à côté du compteur, sauf si la loupe montre déjà ce panneau
  if (a.compteur) X.speedo(true, a.limite && !(sc.signaux || []).some(g => g[0] === 'B14:' + a.limite || g[0] === 'B' + a.limite) ? a.limite : null);
  const arrete = () => W.player.v < 0.1;
  const stopAt = (S, acc) => {
    const reste = () => Math.max(0.4, S - FRONT - W.player.s), v0 = W.player.v; if (v0 < 0.2) return;
    if (!acc || v0 * v0 / (2 * acc) >= reste()) { W.auto(0, Math.max(0.5, v0 * v0 / (2 * reste()))); return; }
    const o = W.onTick(() => { if (!live()) { o(); return; } const v = W.player.v; if (v * v / (2 * acc) >= reste()) { o(); W.auto(0, Math.max(0.5, v * v / (2 * reste()))); } });
  };
  usagers(X, sc, st, a, at);
  if (a.feux && k !== 'garer') W.lights(a.feux);
  const kmh0 = W.player.v * 3.6;
  if (k === 'ralentir' || k === 'distance') W.auto(a.kmh ?? Math.max(10, kmh0 * 0.6), a.acc || 2);
  else if (k === 'continuer') { if (a.kmh) W.auto(a.kmh, a.acc || 2); }
  else if (k === 'placer') { if (a.kmh) W.auto(a.kmh, a.acc || 2.2); at(a.attente || 0, () => W.lane(a.voie, a.ms || 2000)); }
  else if (k === 'arret') { if (a.S !== undefined) stopAt(a.S, a.acc); else W.auto(0, a.acc || 2.5); }
  else if (k === 'freinage') { const v = W.player.v, dec = W.player.decel; W.bandes(W.player.s + FRONT, v, v * v / (2 * dec)); at(1, () => W.auto(0, dec)); }
  else if (k === 'voie') { const c = a.cote || (a.voie < W.player.x ? 'g' : 'd'), s = a.attente ?? 0.9; W.lights({ clignotant: c }); if (a.kmh) W.auto(a.kmh, a.acc || 2); at(s, () => W.lane(a.voie, a.ms || 2400)); at(s + (a.ms || 2400) / 1000 + 0.4, () => W.lights({ clignotant: null })); }
  else if (k === 'inserer') { W.lights({ clignotant: 'g' }); W.auto(a.kmh || 100, 2.2); at(a.attente || 1.6, () => W.lane(a.voie ?? LANE, 2600)); at((a.attente || 1.6) + 3, () => W.lights({ clignotant: null })); }
  else if (k === 'garer') { W.lights({ clignotant: 'd' }); at(0.6, () => W.lane(a.voie, 2600)); if (a.S !== undefined) stopAt(a.S); else W.auto(0, a.acc || 1.6); at(3.4, () => W.lights(Object.assign({ clignotant: null }, a.feux || {}))); }
  else if (k === 'depasser') {
    const o = st.actors[a.i || 0], s0 = a.attente || 0; let lance = false, back = false;
    at(s0, () => W.lights({ clignotant: 'g' }));
    at(s0 + 0.6, () => { lance = true; W.lane(a.voie ?? -LANE, 1800); W.auto(a.kmh || 60, 3); });
    at(s0 + 1.8, () => W.lights({ clignotant: null }));
    const o2 = W.onTick(() => {
      if (!live()) { o2(); return; }
      if (lance && !back && o && W.player.s - FRONT > o.S + (o.len || 2) / 2 + 7) { back = true; o2(); W.lights({ clignotant: 'd' }); at(t + 0.7, () => W.lane(LANE, 1800)); at(t + 2.6, () => W.lights({ clignotant: null })); }
    });
  }
  // à l'arrêt, puis on repart quand la voie est libre
  if (a.repart) at(a.repart[0], () => { const o3 = W.onTick(() => { if (!live()) { o3(); return; } if (arrete()) { o3(); W.auto(a.repart[1], 1.8); } }); });
  const derriere = () => [sc.carrefour && sc.carrefour.S, sc.giratoire, sc.passage, sc.rails].some(S => S && W.player.s > S - 1);
  at(a.duree || 6, () => { W.slow(0, 900); setTimeout(() => { if (!live()) return; if (sc.fin) { regle(X, sc, st); if (fini) fini(); return; } if ((derriere() || (cites.length && !cites.some(enVue)))) revient(X, sc, st); if (fini) fini(); }, sc.fin ? 900 : 1500); });
}
/* La double commande. Une réponse fausse, et la voiture fait ce que l'élève a dit ; Plot, assis à sa droite, freine ou redresse avant qu'il
   n'arrive quoi que ce soit. Rien n'est touché, jamais. Puis la règle se dessine, comme d'habitude. « Suivant » marche dès le début.
   si (gen/double_commande.py) : { k : les réponses où il freine, g : passe (S : où il s'arrête) | colle (gap) | serre (dx) } */
const siFaux = (sc, choisis) => (sc.si && choisis.some(k => sc.si.k.includes(k)) ? sc.si : null);
const chezPlot = f => { if (Engine.passager && (f !== 'net' || Engine.passager().present)) Engine.passager()[f](); };
function doubleCommande(X, sc, st, f, dit, fini) {
  const W = X.W, a = sc.apres || {}, tok = ++X.demo, live = () => X.live() && X.demo === tok && Engine.current === 'sim';
  if (Engine.hiRes) Engine.hiRes(false); X.loupe(null); Labels.clear(); W.setAnchors([]);
  let t = 0, etape = 0, tF = 0; const prevus = [], x0 = W.player.x, v0 = Math.max(W.player.v, (f.g === 'passe' ? 15 : 0) / 3.6), devant = f.g === 'colle' ? st.actors[f.i || 0] : null, DEC = 7;
  const at = (s, fn) => { if (s <= 0) fn(); else prevus.push({ s, fn }); };
  const S = (f.S ?? a.S ?? 0) + (f.plus ?? 0.7), reste = () => S - FRONT - W.player.s, trajet = Math.max(0.1, reste()) / v0;
  // une ligne proche se prend au ralenti, une ligne lointaine un peu plus vite : Plot freine toujours une bonne seconde après la réponse
  W.slow(f.g === 'passe' ? Math.max(0.55, Math.min(1.35, trajet / 1.9)) : 0.85, 350);
  // ceux qui attendaient que l'élève s'arrête s'engagent tout de suite : on voit pourquoi Plot freine
  usagers(X, sc, st, Object.assign({}, a, { feu: null, acteurs: (a.acteurs || []).map(x => (x[3] > 0 && x[3] < 3 ? [x[0], x[1], x[2], 0.15, x[4]] : x)) }), at);
  // en se décalant, il ne fonce pas sur celui qui le précède
  const file = f.g === 'serre' ? st.actors.filter(o => Math.abs(o.x - x0) < 1.4 && o.S > W.player.s + 3 && o.kind !== 'feu').sort((p, q) => p.S - q.S)[0] : null, suivre = file ? Math.min(v0, (file.vS || 0) + 0.8) : v0;
  W.auto(f.g === 'colle' ? v0 * 3.6 + 22 : suivre * 3.6, 4);
  // il se décale puis revient d'un seul geste, sans cassure : la voiture ne pivote jamais d'un coup
  const TS = 2.5, ecarte = u => x0 + (f.dx ?? -0.75) * Math.sin(Math.PI * Math.min(1, u / TS)) ** 2;
  const arrive = () => { etape = 1; tF = t; chezPlot('entre'); }, coup = () => {
    etape = 2; tF = t; chezPlot('freine'); Sound.ui('frein'); haptic('heavy'); if (dit) dit();
    if (f.g === 'passe') W.auto(0, DEC); else if (f.g === 'colle') W.auto(Math.max(5, devant.vS * 3.6 - 6), DEC); else if (file) W.auto(Math.max(5, file.vS * 3.6 - 3), 4);
  };
  const off = W.onTick(dt => {
    if (!live()) { off(); chezPlot('net'); return; } t += dt; for (const p of prevus) if (!p.fait && t >= p.s) { p.fait = true; p.fn(); }
    if (f.g === 'serre') W.player.x = ecarte(t);
    const v = W.player.v, ecart = devant ? devant.S - (devant.len || 4) / 2 - FRONT - W.player.s : 0, frein = v * v / (2 * DEC);
    if (etape === 0 && (f.g === 'passe' ? reste() < frein + v * 0.34 + 0.05 : f.g === 'colle' ? ecart < (f.gap || 6.5) + 3 || t > 1.3 : t > 0.6)) arrive();
    if (etape === 1 && (f.g === 'passe' ? reste() <= frein + 0.05 : t - tF > 0.3)) coup();
    if (etape === 2 && (f.g === 'passe' ? v < 0.1 : f.g === 'serre' ? t >= TS : t - tF > 0.9)) { etape = 3; off(); W.slow(0, 500); setTimeout(() => { if (live()) chezPlot('regarde'); }, 260);
      setTimeout(() => { if (!live()) { chezPlot('net'); return; } chezPlot('sort'); if (sc.fin) { revient(X, sc, st); if (fini) fini(); } else if (sc.apres && sc.apres.action !== 'aucune') geste(X, sc, st, fini); else if (fini) fini(); }, 1200); }
  });
}
/* juste ou faux se lit à la forme (coche, croix) et en toutes lettres, jamais à la seule couleur */
export const marque = (juste, choisie, plusieurs = false) => (juste || choisie ? `<em class="xan-e${juste && !choisie && plusieurs ? ' oubli' : ''}">${juste && plusieurs && !choisie ? '<small>Oubliée</small>' : ''}<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round" role="img" aria-label="${juste ? 'Juste' : 'Faux'}"><path d="${juste ? 'm5 12.5 4.6 4.6L19 7.5' : 'M6.5 6.5l11 11M17.5 6.5l-11 11'}"/></svg></em>` : '');
const MUET = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9h3.6L12.5 5v14l-4.9-4H4Z"/><path d="m16.5 9.5 5 5M21.5 9.5l-5 5"/></svg>';
/* petit écran, longue explication : la bonne réponse est toujours visible, sans chercher */
export const montreBonne = z => setTimeout(() => { const b = z && z.isConnected && $$('.good', z).pop(); if (!b) return; const r = b.getBoundingClientRect(), v = z.getBoundingClientRect(); if (r.bottom > v.bottom - 6) z.scrollTo({ top: z.scrollTop + r.bottom - v.bottom + 10, behavior: calme() ? 'auto' : 'smooth' }); }, 1100);   // d'abord « Juste » ou « Faux », puis elle
/* une réponse, telle qu'on la relit à la fin : la question, ce qu'on a répondu, ce qu'il fallait, et pourquoi */
/* une phrase suffit ; le reste vient d'un toucher */
export function decoupe(t, court = true) { const m = /^(.{25,}?[.!?])\s+(\S.*)$/.exec(String(t)); return court && m && t.length > 70 ? [m[1], m[2]] : [t, '']; }
const motsDe = t => String(t).toLowerCase().normalize('NFD').replace(/[^a-z0-9 ]+/g, ' ').split(/\s+/).filter(x => x.length > 2);
const redit = (t, exp) => { const d = new Set(motsDe(exp)), m = motsDe(t || ''); return m.length > 0 && m.filter(x => d.has(x)).length / m.length >= 0.6; };
export function sansRedite(t, bonnes = []) {
  { const m = /^(?:Non|Oui)\s?[:.]\s+(\S.*)$/s.exec(String(t)); if (m) t = m[1][0].toUpperCase() + m[1].slice(1); }   // la question n'est plus là : « Non » ne répondrait plus à rien
  const m = /^([^:.!?]{2,80})\s:\s(.+)$/s.exec(String(t)); if (!m || !bonnes.length) return t;
  const dit = new Set(bonnes.flatMap(motsDe)), tete = motsDe(m[1]); if (!tete.length || tete.filter(x => dit.has(x)).length / tete.length < 0.6) return t;
  return m[2][0].toUpperCase() + m[2].slice(1);
}
export const explique = (t, bonnes, tout = false) => { const [a, b] = decoupe(sansRedite(t, bonnes), !tout); return `<p>${fr(a)}</p>${b ? `<p hidden>${fr(b)}</p><button type="button" class="xe-plus">Pourquoi ?</button>` : ''}`; };
const ligneDe = (sc, ok, choisis) => { const pc = sc.panneauxChoix, t = k => (pc ? { id: pc[k] } : { t: sc.choix[k] }); return { nom: sc.q, ctx: sc.contexte || '', ok, score: ok ? 100 : 0, cours: sc._cours || null, donne: choisis.map(t), attendu: sc.bonnes.map(t), exp: sc.explication }; };
/* la même question revient avec ses réponses à d'autres places : « A », retapé de mémoire, ne veut plus rien dire (Karim) */
const dernierOrdre = new Map();
function autreOrdre(cle, n) { const av = dernierOrdre.get(cle); let o = ordreChoix(n); for (let k = 0; av && k < 12 && o.indexOf(av[0]) === 0; k++) o = ordreChoix(n); dernierOrdre.set(cle, o); return o; }
/* la planche d'une question : où on en est, la situation, la question, les réponses ; en bas, sous le pouce, toujours les mêmes boutons */
const L = 'ABCD', FLECHE = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 12a8 8 0 1 0 2.4-5.7"/><path d="M4 4v4.5h4.5"/></svg>';
/* le chrono de l'examen, le même partout : un cercle qui se vide et les secondes ; orange sous 5 secondes */
const CHRONO = '<div class="xchrono" id="xChrono" role="timer" aria-label="Temps restant"><svg viewBox="0 0 52 52" aria-hidden="true"><circle cx="26" cy="26" r="22.5"/><circle id="xQbar" cx="26" cy="26" r="22.5" pathLength="100"/></svg><b class="num" id="xQsec">20</b></div>';
function carteQ(sc, ordre, ou, { muet = false, blanc = false } = {}) {
  const pc = sc.panneauxChoix, answers = pc
    ? `<div class="xans xsigns n${pc.length}">${ordre.map((k, pos) => `<button class="xan xsg" data-k="${k}" aria-pressed="false" aria-label="Panneau ${L[pos]}"><span class="xsg-s">${sign(pc[k])}</span><i>${L[pos]}</i></button>`).join('')}</div>`
    : `<div class="xans">${ordre.map((k, pos) => `<button class="xan" data-k="${k}" aria-pressed="false"><i>${L[pos]}</i><span>${fr(sc.choix[k])}</span></button>`).join('')}</div>`;
  return `${blanc ? CHRONO : ''}<p class="sur num"><span class="q-n">${ou}${sc.bonnes.length > 1 ? ' · Plusieurs réponses' : muet ? '<span class="q-u"> · 1\u00a0réponse</span>' : ''}</span></p>
    <div class="xq">${sc.contexte ? `<p class="xq-ctx">${fr(sc.contexte)}</p>` : ''}<b>${fr(sc.q)}</b></div>
    ${answers}
    <div class="xbtns">${blanc ? '' : redire()}<button class="cmdi" id="xRej" aria-label="Revoir la scène" hidden>${FLECHE}<small aria-hidden="true">Revoir</small></button><button class="btn" id="xOk" disabled>Valider</button></div>`;
}
const CADRAN = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5.2 18.4a9 9 0 1 1 13.6 0"/><path d="m12 13.4 3.8-4.2"/></svg>';
/* « Réécouter » : la question, puis l'explication une fois la réponse donnée. Partout où la voix parle, on peut la faire répéter (Elisa,
   25 décembre 2026). Pour la couper tout à fait : le haut-parleur du bandeau. */
const redire = () => `<button class="cmdi" id="xLire">${HP}<small></small></button>`;
function ecoute(c, texte) {
  const b = $('#xLire', c); if (!b) return;
  const peint = () => { const t = Voice.on ? 'Réécouter' : 'Écouter'; $('small', b).textContent = t; b.setAttribute('aria-label', t); }, suit = () => { if (b.isConnected) peint(); else document.removeEventListener('pb:voix', suit); }; peint(); document.addEventListener('pb:voix', suit);
  b.addEventListener('click', () => { haptic(); b.classList.add('on'); lire(texte(), true).then(() => b.classList.remove('on')); });
}
/* pendant la vidéo : la planche s'abaisse, il n'en reste que la situation et la question ; la route prend presque tout l'écran. La question se lit
   dès le début : on sait ce qu'on regarde (Lina : « 5 secondes sans rien à toucher, c'est là que je décroche » ; Mireille : « j'ai cru devoir
   freiner »). « Répondre » passe la fin de la vidéo ; toucher la route aussi.
   Quand la question remonte, l'image glisse avec elle, à la même allure : ni la caméra ni l'échelle ne bougent. */
const MONTE = 480;
function abaisse(c, h) {
  const v = $('.xq b', c) || $('.sur', c), r = v.getBoundingClientRect(), t = c.getBoundingClientRect().top; c._bande = Math.round(r.bottom - t) + 26; c.style.setProperty('--file', Math.max(0, (h || c.offsetHeight) - c._bande) + 'px'); c.classList.add('regarde');
}
/* la fenêtre 3D suit la planche ; l'échelle reste celle de la question */
const descend = c => { $('#v-exo').style.bottom = Math.round(c._bande + ARC * 0.5) + 'px'; syncRegion(); };
function remonte(c, h) { if (!c.classList.contains('regarde')) return; c.classList.remove('regarde'); $('#v-exo').style.bottom = Math.round(h + ARC * 0.5) + 'px'; glideRegion(calme() ? 1 : MONTE, true); }
/* juste ou faux : le mot, sa marque, puis une phrase */
export const verdict = (ok, attendu, exp) => { const b = '<button type="button" class="xe-plus">Pourquoi ?</button>', plus = exp.includes(b); return `<div class="xver-l"><p class="xver ${ok ? 'ok' : 'ko'}">${marque(ok, !ok)}${ok ? 'Juste' : 'Faux'}<span class="vo">${ok ? '.' : attendu ? `. Réponse : ${attendu}.` : '.'}</span></p>${plus ? b : ''}</div><div class="xexp">${exp.replace(b, '')}</div>`; };
MECA.examen = async (ex, X) => {
  const W = X.W, blanc = ex.mode === 'blanc', test = ex.mode === 'test', muet = blanc || test, n = ex.situations.length, v3 = $('#v-exo');
  // rep : ce que l'élève a répondu, [juste, [réponses cochées]] ; une pratique quittée en route repart de là
  const bil = ex.genre === 'bilan' && ex.cle && !ex.trame, garde = !blanc && (!ex.extrait || bil), cle = bil ? ex.cle : test ? cleTest(ex.id) : ex.id, sesIds = bil ? { ids: ex.situations.map(s => s.id) } : {}, deja = garde && X.reprise ? X.reprise : null, rep = deja ? deja.rep.slice() : [];
  let suite = deja ? deja.suite : 0, maxi = deja ? deja.maxi : 0;
  if (rep.length) { X.step(Math.min(rep.length + 1, n), n); rep.forEach((r, k) => X.mark(k, muet ? 'vu' : r[0] ? 'ok' : 'ko')); }
  $('#s-exo').classList.add('enq'); $('#s-exo').classList.toggle('examen', blanc);
  // Plot garde la même taille d'une question de cours à l'autre : celle qui va avec la plus haute des planches
  let hP = 0; const tenue = () => { if (!hP) { const H = $('#app').offsetHeight, m = Math.max(...ex.situations.filter(q => modeOf(q) === 'qcm').map(q => mesure(carteQ(q, (q.panneauxChoix || q.choix).map((_, k) => k), 'Question 1 sur 1', { muet, blanc }), 'xask xqcm'))); hP = Math.max(H * 0.3, H - m - 60); } return hP; };
  // une étiquette ne passe jamais sur la carte de la question (elle grandit avec l'explication)
  const offL = W.onTick(() => { const c = document.querySelector('#s-exo .xcard.on:not([hidden]):not(.xqcm)'); Labels.frame(c || undefined); });
  try {
    for (let i = rep.length; i < n; i++) {
      const sc = ex.situations[i], mode = modeOf(sc), qcm = mode === 'qcm', video = mode === 'video'; X.step(i + 1, n); X.faits = i;
      // question façon examen : une ou plusieurs bonnes réponses ; « Lequel de ces panneaux » : les panneaux sont les réponses
      const chosen = new Set(), pc = sc.panneauxChoix;
      // choix mélangés une fois, pour cette question (la carte, même rejouée, ne se re-mélange pas) :
      // lettre = position à l'écran, data-k = index du contenu, donc chosen/bonnes restent en index d'origine
      const ordre = autreOrdre(sc.id || sc.q, (pc || sc.choix).length), html = carteQ(sc, ordre, `Question ${i + 1} sur ${n}`, { muet, blanc }), cls = 'xask' + (qcm ? ' xqcm' : '');
      // la planche d'abord, à sa hauteur définitive ; pendant la vidéo, elle porte la phrase et le volant, et la question prend leur place
      const dit = explique(sc.explication, pc ? [] : sc.bonnes.map(k => sc.choix[k])), h = X.haut = mesure(html, cls, muet ? '' : verdict(false, '', dit)), c = X.card(html, cls, h); if (video && sc.bonnes.length < 2 && (sc.kmh ?? 30) > 0 && !sc.compteur && !vendu(sc)) $('.q-n', c).insertAdjacentHTML('beforeend', `&ensp; <span class="q-v"><span class="vo">, tu roules à </span>${CADRAN}${sc.kmh ?? 30} km/h</span>`);   // la vitesse compte pour décider : elle reste écrite, avec son cadran ; déjà en haut, on ne la répète pas
      if (video) abaisse(c, h); poseJauge(c, i / n, { de: i ? (i - 1) / n : 0 });
      const monte = () => remonte(c, X.haut);
      let st = qcm ? await showSheet(X, h, tenue()) : video ? await playScene(X, sc, h, c, monte) : await showStill(X, sc, h);
      const pose = ms => { if (st && st.cadrer) st.cadrer(ms); }, posee = () => { const s = st; Promise.resolve(s && s.pose).then(() => { if (X.live() && s === st && X.faits === i && c.isConnected && !c.classList.contains('regarde')) pose(0); }); };
      if (video) { monte(); posee(); } else if (st) setTimeout(() => { if (X.live() && X.faits === i && c.isConnected) pose(0); }, 420);
      if (!muet) $$('.xq b, .xq-ctx', c).forEach(souligne);
      // lue à voix haute, comme au casque le jour J ; à l'examen blanc, les 20 secondes ne partent qu'une fois la question lue
      const aLire = questionLue(sc.q, pc ? [] : ordre.map(k => sc.choix[k]), video ? '' : sc.contexte); let lue = false;
      const parole = lire(aLire).then(ok => { if (ok) lue = true; });
      ecoute(c, () => (c.classList.contains('fini') ? sansRedite(sc.explication) : questionLue(sc.q, pc ? [] : ordre.map(k => sc.choix[k]), sc.contexte)));
      void parole;
      const tCarte = performance.now(), seule = sc.bonnes.length === 1;
      $$('.xan', c).forEach(b => b.addEventListener('click', () => {
        if (performance.now() - tCarte < 380) return;   // le doigt du « Valider » précédent ne coche rien ici
        const k = +b.dataset.k;
        if (seule) { const avant = chosen.has(k); chosen.clear(); if (!avant) chosen.add(k); } else if (chosen.has(k)) chosen.delete(k); else chosen.add(k);
        $$('.xan', c).forEach(x => x.setAttribute('aria-pressed', chosen.has(+x.dataset.k)));
        $('#xOk', c).disabled = !chosen.size; haptic(); Sound.ui('tick');
      }));
      // « Revoir » : la planche s'abaisse, la vidéo est rejouée au même endroit, puis la question revient telle quelle
      let busy = false;
      const replay = async () => {
        if (busy) return; busy = true; haptic(); Sound.ui('tap'); taire(); X.loupe(null); Labels.clear();
        abaisse(c, X.haut);
        try { st = await playScene(X, sc, X.haut, c, monte); } catch (e) { busy = false; return; }
        busy = false; monte(); posee();
      };
      const rej = $('#xRej', c), rejouer = f => { rej.hidden = !f; rej.onclick = f; }; rejouer(!blanc && video ? replay : null);
      // le chrono : 20 secondes, comptées une fois la question lue ; il s'arrête quand on quitte l'app, et il s'en va avec sa question
      let reste = 20000, avant = 0; const cr = $('#xChrono', c), bar = $('#xQbar', c), sec = $('#xQsec', c);
      const chrono = () => {
        if (!blanc || !lue) return false; const t = performance.now(); if (avant) reste -= Math.min(250, t - avant); avant = t; const r = Math.max(0, Math.ceil(reste / 1000));
        bar.style.strokeDashoffset = (Math.min(1, 1 - reste / 20000) * 100).toFixed(1); if (+sec.textContent !== r) { sec.textContent = r; if (r === 5) { cr.classList.add('vite'); haptic(); } } return reste <= 0;
      };
      const fini = await X.premier($('#xOk', c), () => { Sound.ui('ceinture'); }, chrono);
      if (fini === 'temps') {   // on le dit là où il regarde, sur sa question ; puis la suivante arrive, comme le jour J
        taire(); $$('.xan', c).forEach(x => { x.disabled = true; }); $('#xOk', c).disabled = true; c.classList.add('ecoule'); $('.sur', c).textContent = chosen.size ? 'Temps écoulé. Ta réponse compte' : 'Temps écoulé'; Sound.ui('frein'); haptic('heavy'); await X.sleep(1500);
      }
      const good = new Set(sc.bonnes), ok = good.size === chosen.size && [...good].every(k => chosen.has(k));
      taire(); rep.push([ok, [...chosen]]);
      if (sc.id) { answer(sc.id, ok, { blanc }); }
      const attendu = [...good].map(k => ordre.indexOf(k)).sort().map(pos => L[pos]).join(', ').replace(/, ([^,]*)$/, ' et $1');   // les lettres vues à l'écran
      if (muet) {
        X.mark(i, 'vu'); X.faits = i + 1; if (garde) garder(cle, { rep, suite: 0, maxi: 0, n, t: Date.now(), ...sesIds });
        X.loupe(null); Labels.clear();   // la planche reste ; la scène suivante arrive en fondu, déjà cadrée
        continue;
      }
      const h0 = c.offsetHeight;
      $$('.xan', c).forEach(b => { const k = +b.dataset.k; b.classList.add(good.has(k) ? 'good' : chosen.has(k) ? 'bad' : 'dim'); b.disabled = true; b.insertAdjacentHTML('beforeend', marque(good.has(k), chosen.has(k), good.size > 1)); });
      $('#xOk', c).remove();
      suite = ok ? suite + 1 : 0; maxi = Math.max(maxi, suite); X.faits = i + 1;
      if (garde) garder(cle, { rep, suite, maxi, n, t: Date.now(), ...sesIds });
      if (Voice.on) lire(ok ? 'Bonne réponse.' : sansRedite(sc.explication));
      if (ok) { if (suite < 3) Sound.ui('ok'); haptic('ok'); X.combo(suite); } else { Sound.ui('ko'); haptic('ko'); }
      if (qcm && Engine.plateau) { const P = Engine.plateau; P.ton(ok ? 'juste' : 'faux'); P.plot.regarde(0, 0); P.plot.joue(ok ? (suite >= 3 ? 'joie' : 'pouce') : 'pense'); P.plot.humeur(ok ? 'content' : 'neutre'); }
      // les réponses ne bougent pas : l'explication prend la place de la question
      c.classList.add('fini'); poseJauge(c, (i + 1) / n, { de: i / n });
      // faux : la règle entière se lit tout de suite (Karim : « elle ne dit pas que ça, c'est le stop » : c'était derrière « Pourquoi ? »)
      $('.xq', c).innerHTML = verdict(ok, attendu, ok || sc.explication.length > 260 ? dit : explique(sc.explication, pc ? [] : sc.bonnes.map(k => sc.choix[k]), true));
      // une question sans route : le dessin du cours vient juste après l'explication, lue en premier (Suzanne)
      if (qcm && sc.planche && PLANCHES[sc.planche]) $('.xans', c).insertAdjacentHTML('beforebegin', `<figure class="xpl"><svg viewBox="0 0 340 208" role="img" aria-label="Le dessin du cours">${PLANCHES[sc.planche]()}</svg></figure>`);
      { const p = $('.xe-plus', c); if (p) p.addEventListener('click', () => { haptic(); const a = c.offsetHeight; c.style.height = c.style.maxHeight = ''; $('.xexp p[hidden]', c).hidden = false; p.remove(); if (c.offsetHeight < a) c.style.height = a + 'px'; else hauteur(c, a); }, { once: true }); }
      $$('.xexp p', c).forEach(souligne);
      $('.xbtns', c).insertAdjacentHTML('beforeend', `<button class="btn" id="xNext">${i + 1 < n ? 'Suivant' : 'Résultat'}</button>`);
      montreBonne($('.xc-in', c));
      // la question avait droit à toute la place qu'il lui faut, pour qu'aucune réponse ne se cache ; la correction, elle, laisse voir la route
      { const p = c.style; p.height = ''; const H = $('#app').offsetHeight; p.maxHeight = Math.max(h0, Math.round(H > 640 ? H * 0.72 : H - 122)) + 'px'; const h1 = c.offsetHeight; if (h1 < h0) p.height = h0 + 'px'; else { if (h1 > h0 + 60) X.haut = h1; hauteur(c, h0); if (qcm && h1 > h0 + 4) { if (Engine.xfade) Engine.xfade(380); fenetre(h1, tenue()); } } }
      // la règle se dessine sur l'image arrêtée, qu'on ait juste ou faux ; le geste complet se joue si on le demande
      const bouge = st && sc.apres && !['aucune', 'attendre'].includes(sc.apres.action), rejoue = st && sc.apres && sc.apres.action !== 'aucune'; let enGeste = false;
      const f = st && !ok && !calme() && has3D ? siFaux(sc, [...chosen]) : null;
      if (f) { enGeste = true; doubleCommande(X, sc, st, f, () => { const l = $('.sur', c); if (l && l.isConnected) l.textContent = `Question ${i + 1} sur ${n} · ${f.g === 'serre' ? 'Ton moniteur a redressé' : 'Ton moniteur a freiné'}`; }, () => { enGeste = false; }); }
      else if (st && sc.fin) regle(X, sc, st); else if (rejoue && !ok) demonstre(X, sc, st);
      // la flèche ronde, au même endroit qu'avant la réponse, joue maintenant le bon geste
      rejouer((sc.fin ? bouge : rejoue) ? () => { if (enGeste) return; enGeste = true; haptic(); Sound.ui('tap'); const la = () => { enGeste = false; }; if (sc.fin) geste(X, sc, st, la); else demonstre(X, sc, st, la); } : null); rej.setAttribute('aria-label', 'Voir le bon geste');
      X.mark(i, ok ? 'ok' : 'ko');
      const tR = performance.now();
      await X.premier($('#xNext', c), () => { if (busy || performance.now() - tR < 380) return false; haptic(); Sound.ui('tap'); });
      taire(); X.loupe(null); Labels.clear(); W.setAnchors([]); chezPlot('net');
    }
  } finally { offL(); taire(); chezPlot('net'); $('#s-exo').classList.remove('enq', 'examen'); if (!X.live()) { v3.style.bottom = v3.style.top = ''; if (Engine.tiens) Engine.tiens(false); if (Engine.scenePlot) Engine.scenePlot(false); if (Engine.hidden) Engine.hidden(false); $('#s-exo').classList.remove('qcm'); } }
  if (garde) garder(cle, null);
  if (test) garder(ex.id, null);   // le test remplace une pratique laissée en route
  const res = rep.map(([ok, c], k) => ligneDe(ex.situations[k], ok, c));
  const nOk = res.filter(r => r.ok).length, score = Math.round(nOk / res.length * 100);
  if (blanc) vusBlanc(ex.situations);
  if (blanc) { const pass = nOk >= Math.ceil(res.length * 0.875); return { score, total: `${nOk} / ${res.length}`, lignes: res, reussi: pass }; }
  // combien de fois Plot a dû freiner : il suffit de relire les réponses, même après une pause
  const freins = calme() || !has3D ? 0 : rep.filter(([ok, c], k) => !ok && siFaux(ex.situations[k], c)).length;
  return { score, lignes: res, suite: maxi, freins, freinable: ex.situations.filter(s => s.si).length > 1 };
};

/* ---------- 1. Freinage d'urgence ---------- */
MECA.feu = async (ex, X) => {
  const W = X.W, meteo = ex.meteo || 'jour', v0 = ms(ex.kmh);
  const pas = 175, Ss = ex.distances.map((d, i) => 120 + i * pas);
  // pas de voiture garée devant le feu qu'on doit surveiller
  W.load({ env: 'ville', meteo, kmh: ex.kmh, longueur: Ss[Ss.length - 1] + 220, carrefours: Ss, reserve: Ss.concat(Ss.flatMap(S => [S - 12, S - 22, S - 32, S - 42])), graine: 21 });
  dash(true, true);
  W.lights({ croisement: meteo !== 'jour', position: false, route: false, brouillardAv: false, brouillardAr: false });
  X.wet(meteo === 'pluie');
  const feux = Ss.map(S => { W.carrefour(S, { ligne: 'feu' }); return W.feu({ S: S - 4.6, x: 6.0, etat: 'vert' }); });
  X.speedo(true, 50);
  let pressed = false, onPress = null, phase = 'drive', tHaut = 0;
  const REGLE = 'À l’orange : freine, sauf si tu es trop près de la ligne.', roule1 = () => X.dis('Vert : garde ta vitesse', REGLE);
  X.defi([['Vert : garde ta vitesse', REGLE], ['Arrêté dans le carrefour', 'Orange à 88 m : 88 m suffisaient pour t’arrêter. À l’orange, on s’arrête si c’est possible sans danger.', 'ko']], '<div class="xbtns"><button class="btn" id="xBrake">Freiner</button><button class="btn" id="xNext" hidden>Continuer</button></div>', 'frein');
  let tenu = false, tAppui = 0, tLache = 0; const lache = () => { pressed = false; const b = $('#xBrake'); if (b) b.classList.remove('down'); if (phase === 'drive') W.auto(ex.kmh); };
  X.hold($('#xBrake'), () => { clearTimeout(tLache); tenu = true; tAppui = performance.now(); pressed = true; W.emergency(); Sound.ui('brake'); haptic('heavy'); if (onPress) onPress(); else if (phase === 'drive') X.dis('Il est vert : garde ta vitesse', 'Freine seulement quand il passe à l’orange.', 'ko'); },
    () => { tenu = false; tHaut = performance.now(); if (performance.now() - tAppui > 350) return lache(); const b = $('#xBrake'); if (b) b.classList.add('down'); if (phase === 'drive') tLache = setTimeout(lache, 900); });
  const res = [];
  for (let i = 0; i < Ss.length; i++) {
    const line = Ss[i] - 4.1, D = ex.distances[i], f = feux[i], a = W.player.decel;
    if (i) { if (Engine.xfade) Engine.xfade(480); W.reprends(line - D - 42 - FRONT, v0); W.auto(ex.kmh); $('#xNext').hidden = true; $('#xBrake').hidden = false; }   // le feu suivant arrive en fondu : pas de rue vide à parcourir
    X.step(i + 1, Ss.length); X.feu('vert'); roule1(); await W.slow(1, i ? 1 : 300); pressed = tenu; if (!tenu) lache();
    await X.tick(() => W.player.s + FRONT >= line - D);
    f.set('orange'); X.feu('orange'); Sound.ui('tick'); X.dis('Orange !', REGLE); if (!i) W.slow(0.62, 260);   // le tout premier, au ralenti : le temps de comprendre le jeu
    const t0 = performance.now(), v = W.player.v, need = stopD(v, a, 1), should = D >= need;
    let tPress = pressed ? t0 : 0; onPress = () => { if (!tPress) tPress = performance.now(); };
    phase = 'light'; let red = false, crossState = null, tr = 0;
    await X.tick(dt => {
      tr += dt; if (!red && tr > 3) { red = true; f.set('rouge'); X.feu('rouge'); }
      const front = W.player.s + FRONT; if (crossState === null && front > line + 0.3) crossState = red ? 'rouge' : 'orange';
      return (W.player.v < 0.15 && tPress) || front > line + 9;
    });
    onPress = null; phase = 'fini';
    const stopped = W.player.v < 0.15, front = W.player.s + FRONT, freine = !!tPress && v - W.player.v > 1.5;   // il a vraiment freiné : on ne lui dit plus « bonne décision » s'il fallait passer
    let ok, title, body;
    if (stopped && front <= line + 0.3) { ok = true; title = should ? 'Arrêt correct' : 'Arrêté, de justesse'; body = should ? `Orange à ${m0(D)} : il te fallait ${m0(need)} pour t’arrêter. L’arrêt s’imposait.` : `Orange à ${m0(D)} seulement. Un freinage aussi brusque peut surprendre celui qui te suit.`; }
    else if (!should && freine) { ok = false; title = 'Il fallait continuer'; body = `Orange à ${m0(D)}, et il faut ${m0(need)} pour t’arrêter. Trop près : freiner te laisse au milieu du carrefour.`; }
    else if (stopped) { ok = false; title = 'Arrêté dans le carrefour'; body = `Tu as freiné trop tard. À ${m0(D)} de la ligne, il fallait freiner tout de suite.`; }
    else if (crossState === 'rouge') { ok = false; title = 'Feu rouge franchi'; body = `À ${m0(D)}, tu avais la place pour t’arrêter : ${m0(need)} suffisaient.`; Sound.ui('horn'); }
    else if (should) { ok = false; title = 'Tu pouvais t’arrêter'; body = `Orange à ${m0(D)} : ${m0(need)} suffisaient. À l’orange, on s’arrête si c’est possible sans danger.`; }
    else { ok = true; title = 'Bonne décision'; body = `Orange à ${m0(D)} : trop près, il faut ${m0(need)} pour t’arrêter. Tu as bien fait de continuer.`; }
    await W.slow(0, 420); if (ok) { Sound.ui('ok'); haptic('ok'); } else { Sound.ui('ko'); haptic('ko'); }
    res.push({ nom: `Feu ${i + 1} · orange à ${m0(D)}`, ok, score: ok ? 100 : 0, txt: title, exp: body });
    X.dis(esc(title), body, ok ? 'ok' : 'ko'); lire(ok ? `${title}.` : `${title}. ${body}`);
    // « Continuer » prend la place de « Freiner » : un doigt encore posé, ou qui vient de se lever, ne compte pas
    const b = $('#xNext'); $('#xBrake').hidden = true; b.hidden = false; b.textContent = i + 1 < Ss.length ? 'Continuer' : 'Résultat'; const tV = performance.now();
    await X.premier(b, () => { if (performance.now() - tV < 600 || performance.now() - tHaut < 500) return false; haptic(); Sound.ui('tap'); });
    taire(); clearTimeout(tLache); tenu = pressed = false; $('#xBrake').classList.remove('down'); phase = 'drive'; f.set('vert'); X.feu(null);
  }
  const score = Math.round(res.filter(r => r.ok).length / res.length * 100);
  return { score, lignes: res, conseil: 'Calcule vite ta distance d’arrêt : à 50 km/h sur sol sec, il faut 25 à 30 m (réaction comprise).' };
};

/* ---------- 5 & 6. Décisions : priorités et dépassements ---------- */
function mover(W, a, { axis, dir, speed, stopAt, wait }) {
  a.data = { axis, dir, speed, stopAt, wait, go: false, cur: 0, panic: false };
  a.tick = dt => {
    const d = a.data;
    let target = d.go ? d.speed : 0;
    const pos = axis === 'x' ? a.x : a.S;
    if (d.wait && stopAt !== undefined) { const rem = (stopAt - pos) * dir; if (rem < 14) target = Math.min(target, Math.max(0, d.speed * rem / 14)); if (rem < 0.4) target = 0; }
    if (d.panic) target = 0;
    const acc = target > d.cur ? 2.6 : d.panic ? 9 : 4;
    d.cur += Math.sign(target - d.cur) * Math.min(Math.abs(target - d.cur), acc * dt);
    a.brake = target < d.cur - 0.2 || (d.cur < 0.2 && d.go);
    if (axis === 'x') { a.vx = dir * d.cur; a.vS = 0; } else { a.vS = dir * d.cur; a.vx = d.vx || 0; }
  };
  return a;
}

function stagePriorite(sc, X) {
  const W = X.W, Sc = 100, w = 7, env = sc.env || 'ville', gir = sc.ctrl === 'giratoire';
  // on démarre juste assez loin pour lire le panneau d'annonce, s'il y en a un : pas de rue vide à parcourir
  const depart = gir ? 66 : sc.ctrl === 'prioritaire' || sc.annonce || (sc.panneaux || []).length ? 52 : 70;   // trois à cinq secondes d'approche : le temps de voir, pas d'attendre
  W.load({ env, meteo: sc.meteo || 'jour', kmh: sc.kmh || 30, longueur: 300, depart, carrefours: gir ? [] : [Sc], zones: gir ? [{ de: Sc - 4, a: Sc + 34 }] : [], reserve: [Sc - 8, Sc + 8], graine: 31, camera: 'cockpit' });
  if (dedans(W.camMode)) dash(true, true);
  W.lights({ croisement: sc.meteo === 'nuit', position: false, route: false, brouillardAv: false, brouillardAr: false });
  const sx = env === 'ville' ? 6.3 : 4.5;
  let ring = null;
  if (gir) { ring = W.giratoire(Sc); W.panneau('AB25', Sc - 48, sx); W.panneau('AB3a', Sc - 2, 4.6); }
  else {
    const ligne = sc.ctrl === 'stop' ? 'stop' : sc.ctrl === 'cedez' ? 'cedez' : (sc.ctrl || '').startsWith('feu') ? 'feu' : null;
    W.carrefour(Sc, { ligne, forme: sc.forme });
    if (sc.ctrl === 'stop') W.panneau('AB4', Sc - w / 2 - 1.2, 4.7);
    if (sc.ctrl === 'cedez') W.panneau('AB3a', Sc - w / 2 - 1.2, 4.7);
    if (sc.ctrl === 'prioritaire') W.panneau(sc.panneau || 'AB2', Sc - 45, sx);
    if (sc.ctrl === 'aucun' && sc.annonce) W.panneau('AB1', Sc - 45, sx);
    if ((sc.ctrl || '').startsWith('feu')) { const f = W.feu({ S: Sc - w / 2 - 1.0, x: 5.2 }); f.set(sc.ctrl === 'feu-vert' ? 'vert' : sc.ctrl === 'feu-rouge' ? 'rouge' : 'clignotant'); if (sc.ctrl === 'feu-clignotant') { let on = true; f.tick = (dt, t) => { const k = Math.sin(t * 6) > 0; if (k !== on) { on = k; f.set(k ? 'clignotant' : 'eteint'); } }; } }
    if (sc.passage) W.passage(Sc + w / 2 + 3, {});
  }
  (sc.panneaux || []).forEach(([id, d, x]) => W.panneau(id, Sc + d, x ?? sx));
  const actors = [];
  const meZone = { in: gir ? Sc - 0.5 : Sc - w / 2, out: gir ? Sc + 4 : Sc + w / 2 };
  (sc.acteurs || []).forEach(o => {
    const sp = ms(o.kmh || 30), cede = o.role === 'cede';
    let a;
    if (o.depuis === 'droite') { a = (o.type === 'velo' ? W.velo : SECOURS.includes(o.type) ? W[o.type] : W.voiture)({ S: Sc + 1.75, x: 41, couleur: o.couleur }); a.g.rotation.y = Math.PI / 2; mover(W, a, { axis: 'x', dir: -1, speed: sp, stopAt: 6.6, wait: cede }); a.place = eta => { a.x = 9.5 + sp * eta * 0.85; }; a.conflict = () => a.x < 7.5 && a.x > -3; a.dist = () => a.x - 3.5; }
    else if (o.depuis === 'gauche') { a = (o.type === 'velo' ? W.velo : SECOURS.includes(o.type) ? W[o.type] : W.voiture)({ S: Sc - 1.75, x: -41, couleur: o.couleur }); a.g.rotation.y = -Math.PI / 2; mover(W, a, { axis: 'x', dir: 1, speed: sp, stopAt: -6.6, wait: cede }); a.place = eta => { a.x = -(9.5 + sp * eta * 0.85); }; a.conflict = () => a.x > -7.5 && a.x < 3.5; a.dist = () => -3.5 - a.x; }
    else if (o.depuis === 'face') { a = (o.type === 'bus' ? W.bus : W.voiture)({ S: Sc + 48, x: -LANE, couleur: o.couleur, sens: -1 }); a.g.rotation.y = Math.PI; mover(W, a, { axis: 'S', dir: -1, speed: sp, stopAt: Sc + w / 2 + 2.4, wait: cede }); a.place = eta => { a.S = Sc + 12 + sp * eta * 0.85; }; a.conflict = () => a.S < Sc + w / 2 + 2 && a.S > Sc - w / 2 - 2; a.dist = () => a.S - (Sc + w / 2); }
    else if (o.depuis === 'pieton') { a = W.pieton({ S: o.S ? Sc + o.S : Sc + w / 2 + 3, x: o.x ?? 6.4, haut: pick(SHIRTS) }); a.g.rotation.y = Math.PI / 2; mover(W, a, { axis: 'x', dir: -1, speed: 1.4, stopAt: -8, wait: false }); a.place = eta => { a.x = Math.min(6.4, (o.x ?? 2.4) + 1.4 * eta); }; a.conflict = () => a.x < 3.8 && a.x > -0.2; a.dist = () => 0; a.ped = true; }   // devant nous quand il faut décider, pas déjà arrivé en face
    else if (o.depuis === 'derriere') { a = (SECOURS.includes(o.type) ? W[o.type] : W.ambulance)({ S: depart - 60, x: LANE }); mover(W, a, { axis: 'S', dir: 1, speed: ms(55), wait: false }); a.urgence = true; a.conflict = () => false; a.dist = () => 99; }
    else if (o.depuis === 'anneau') {
      a = W.voiture({ S: Sc, x: -12, couleur: o.couleur }); a.fixedHeading = true; const R = ring.R, cS = Sc + 14; let th = 1.5 * Math.PI - 14 / R - sp * 4 / R;
      a.data = { go: false, cur: 0, speed: sp, panic: false };
      a.tick = dt => { const d = a.data; const tgt = d.go && !d.panic ? d.speed : 0; d.cur += Math.sign(tgt - d.cur) * Math.min(Math.abs(tgt - d.cur), (d.panic ? 9 : 3) * dt); th += d.cur / R * dt; a.x = R * Math.cos(th); a.S = cS + R * Math.sin(th); a.vS = a.vx = 0; a.g.rotation.y = Math.atan2(R * Math.sin(th), R * Math.cos(th)) + Math.PI; a.brake = d.panic; a.th = th; };
      a.place = eta => { th = 1.05 * Math.PI - Math.max(0, sp * eta - sp * sp / 6) / R; };   // quand il faut décider, elle arrive par la gauche, bien visible
      a.tick(0); a.conflict = () => { const t = ((a.th % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2); return t > Math.PI * 1.25 && t < Math.PI * 1.75; }; a.dist = () => { const t = ((a.th % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2); return (Math.PI * 1.25 - t) * R; };
    }
    a.role = o.role; actors.push(a);
  });
  return { Sc, gir, borne: gir || sc.ctrl === 'stop' || sc.ctrl === 'cedez', meZone, actors, Sdec: Sc - (gir ? 9 : w / 2 + 8.5), stopS: Sc - (gir ? 2.2 : w / 2 + 1.6), siren: (sc.acteurs || []).some(o => SECOURS.includes(o.type)) };
}

async function playPriorite(st, sc, choice, X) {
  const W = X.W, passer = choice === 'passer';
  const amb = st.actors.find(a => a.urgence);
  if (amb) {
    if (!passer) { W.lane(3.0, 1300); W.auto(0, 3); } else { W.auto(sc.kmh || 30); }
    await X.tick(() => {
      // la voie s'ouvre : il se déporte et passe à gauche, sans nous traverser
      if (!passer) amb.data.vx = amb.S > W.player.s - 30 && amb.x > -0.9 ? -2.2 : 0;
      if (amb.S > W.player.s - 11 && passer) { amb.data.speed = W.player.v; Sound.ui('horn'); return true; } if (amb.S > W.player.s + 12) return true; return false; });
    if (!passer) amb.data.vx = 0; else await X.sleep(1200);
    W.slow(0, 450);
    return;
  }
  st.actors.forEach(a => { if (a.data) a.data.go = true; });
  if (st.gir && passer) st.actors.forEach(a => { if (a.role === 'prioritaire') a.data.cur = a.data.speed = Math.max(2.6, (a.dist() - 1) / 2.3); });   // ils arrivent ensemble à l'entrée : on voit ce qu'on a failli faire
  let nearMiss = false, tMiss = 0, tLibre = 0;
  if (passer) W.auto(Math.max(20, sc.kmh || 30) * 0.8, 2.5);
  else W.auto(0, 2.6);
  const t0 = performance.now();
  await X.tick(() => {
    const p = W.player.s + FRONT;
    if (!passer) { if (W.player.s + FRONT > st.stopS) { W.player.v = Math.max(0, W.player.v - 0.6); } }
    if (st.gir && W.player.s + FRONT > st.Sc + 3) { W.auto(0, 6); W.player.v = Math.max(0, W.player.v - 0.5); }
    const meIn = p > st.meZone.in - 1 && W.player.s - 2 < st.meZone.out;
    st.actors.forEach(a => {
      // les deux pilent, nez à nez : l'image s'arrête là, on voit ce qui a failli arriver
      if (a.role === 'prioritaire' && passer && !a.data.panic && meIn && a.dist() < 9 && a.dist() > -2) { a.data.panic = true; nearMiss = true; tMiss = performance.now(); W.auto(0, 9.5); Sound.ui('horn'); W.shake(0.9); haptic('ko'); const h = W.aide({ type: 'cible', S: (W.player.s + 1 + a.S) / 2, x: (W.player.x + a.x * 0.5) / 2, rayon: 1.7, couleur: 'rouge' }, []); if (h) h.show(true); }
      if (a.role === 'cede' && a.data && W.player.s - 2 > st.meZone.out) a.data.wait = false;
      if (a.role === 'cede' && !passer && performance.now() - t0 > 2600 && a.data) a.data.wait = false;
    });
    if (!passer) {
      const busy = st.actors.some(a => a.conflict() || (a.role === 'prioritaire' && a.dist() > -1 && a.dist() < 22) || (a.ped && a.x > -1));
      if (!busy && performance.now() - t0 > 1800) { W.auto(22, 2.4); tLibre = tLibre || performance.now(); }
    }
    if (tMiss) return performance.now() - tMiss > 1300;
    // la voie est libre et on repart, ou on a passé le carrefour : l'image s'arrête pendant qu'on voit encore tout le monde
    return performance.now() - t0 > 6500 || (tLibre && performance.now() - tLibre > 1500) || (passer && W.player.s - 2 > st.meZone.out + 2.5);
  });
  W.slow(0, 450);
  return nearMiss;
}

async function stageDepassement(sc, X) {
  const W = X.W, slow = sc.lent || 'tracteur', vS = ms(slow === 'velo' ? 20 : slow === 'camion' ? 60 : 28);
  W.load({ env: 'route', meteo: sc.meteo || 'jour', kmh: kmh(vS), longueur: 1400, depart: 0, ligne: sc.ligne || [{ de: 0, a: 1400, type: 'discontinue' }], graine: 41, camera: 'cockpit', carrefours: sc.carrefour ? [sc.carrefour] : [] });
  const veh = slow === 'velo' ? W.velo({ S: 16, x: 2.7, haut: 0xFF7A1A }) : slow === 'camion' ? W.camion({ S: 20, x: LANE }) : W.tracteur({ S: 16, x: LANE });
  veh.vS = vS;
  (sc.panneaux || []).forEach(([id, S, x]) => W.panneau(id, S, x ?? 4.4));
  if (sc.carrefour) W.carrefour(sc.carrefour, {});
  let opp = null;
  if (sc.enFace) { opp = W.voiture({ S: sc.enFace, x: -LANE, couleur: 0xE84A4A, sens: -1 }); opp.vS = -ms(80); opp.g.rotation.y = Math.PI; }
  W.auto(kmh(vS)); dash(true, true);
  return { veh, opp, vS };
}
async function playDepassement(st, sc, choice, X) {
  const W = X.W;
  if (choice === 'rester') { W.auto(kmh(st.vS)); await X.sleep(2600); return false; }
  const straddle = sc.lent === 'velo';
  W.auto(kmh(st.vS) + (straddle ? 22 : 35), 3);
  Sound.ui('blink'); await X.sleep(500);
  const lc = W.lane(straddle ? 0.15 : -LANE, 1500);
  let abort = false;
  await X.tick(() => {
    if (st.opp && st.opp.S - W.player.s < 60 && !abort) { abort = true; return true; }
    return W.player.s > st.veh.S + (straddle ? 5 : 9);
  });
  if (abort) { Sound.ui('horn'); W.shake(0.8); haptic('ko'); W.auto(kmh(st.vS) - 5, 5); await W.lane(LANE, 900); await X.sleep(1600); return true; }
  await lc; await W.lane(LANE, 1500); W.auto(kmh(st.vS) + 15); await X.sleep(1400); return false;
}

MECA.priorite = async (ex, X) => decision(ex, X, stagePriorite, playPriorite, ['Je passe', 'Je cède le passage'], ['passer', 'ceder']);
MECA.depassement = async (ex, X) => decision(ex, X, stageDepassement, playDepassement, ['Je dépasse', 'Je reste derrière'], ['doubler', 'rester']);

/* tout ce qui compte pour décider : notre voiture, l'autre côté du carrefour, et chaque usager (d'un bout à l'autre) */
const aVoir = (W, st) => [[W.player.s - 3, st.gir ? W.player.x - 1.6 : -5.9], [W.player.s - 3, st.gir ? W.player.x + 1.6 : 5.9], [st.Sc + (st.gir ? 15 : 4), 0]].concat(st.borne ? [[st.Sc - 4.7, 5.7]] : [], st.actors.filter(a => !a.hidden && Math.abs(a.x) < 24 && a.S > W.player.s - 26 && a.S < st.Sc + 30).flatMap(a => (Math.abs(a.x) > 4 && !a.ped ? [[a.S, a.x - 2.4], [a.S, a.x + 2.4]] : [[a.S - 2, a.x], [a.S + 2, a.x]])));
async function decision(ex, X, stage, play, labels, keys) {
  const W = X.W, res = [], v3 = $('#v-exo'), passage = keys[0] === 'passer';
  const plein = () => { v3.style.bottom = v3.style.top = ''; if (Engine.tiens) Engine.tiens(false); syncRegion(); };
  const list = ex.scenarios;
  try { for (let i = 0; i < list.length; i++) {
    const sc = list[i]; X.step(i + 1, list.length);
    if (Engine.xfade) Engine.xfade(620);
    X.loupe(null); X.feu(null); W.slow(1, 0);
    const st = await stage(sc, X);
    const recadre = ms => (passage ? W.ensemble(aVoir(W, st), ms) : W.pose('poursuite', ms));
    X.speedo(true, sc.limite || null); X.wet(sc.meteo === 'pluie');
    const q = sc.question || (passage ? 'Tu passes ou tu cèdes ?' : 'Tu dépasses maintenant ?'), demande = X.ask(q, labels, sc.contexte || '');
    if (keys[0] === 'passer') {
      W.auto(sc.kmh || 30);
      await X.tick(() => { const rem = st.Sdec - W.player.s, lente = Math.max(17, (sc.kmh || 30) * 0.68); if (rem < 22) W.auto(lente, 2.5); if (rem < 22 && !st.woke) { st.woke = true; const vt = ms(lente), eta = rem / Math.max(2, (W.player.v + vt) / 2); st.actors.forEach(a => { if (a.place) a.place(eta); if (a.data && !a.urgence) a.data.go = true; }); } if (st.actors.some(a => a.urgence)) st.actors.forEach(a => { if (a.urgence) a.data.go = true; }); return rem <= 0; });
      if (st.siren || st.actors.some(a => a.urgence)) Sound.ui('siren');
    } else await X.sleep(sc.attente || 2600);
    await W.slow(0.02, 500); X.speedo(false);
    // l'ambulance qui arrive derrière est déjà dans l'image quand il faut décider
    st.actors && st.actors.forEach(a => { if (a.urgence && a.S < W.player.s - 19) a.S = W.player.s - 19; });
    // les panneaux rencontrés sur ce trajet, en grand : celui de l'annonce est déjà derrière nous quand la question arrive
    X.loupe([...new Set(W.signs.filter(g => g.userData.signId).map(g => g.userData.signId))], true);
    if (Engine.xfade) Engine.xfade(520);   // on passe à la vue d'ensemble par un fondu, déjà cadrée : la caméra ne vole pas
    dash(false, true); v3.style.top = '62px'; if (Engine.tiens) Engine.tiens(false); syncRegion(); if (Engine.tiens) Engine.tiens(true); if (passage) W.degage(st.Sc + (st.gir ? 32 : 0)); recadre(0); const feu = passage && { 'feu-vert': 'vert', 'feu-rouge': 'rouge', 'feu-clignotant': 'clignotant' }[sc.ctrl]; if (feu) X.feu(feu); const choisi = demande();   // vue de haut : sous les boutons du bandeau
    lire([sc.contexte, q].filter(Boolean).join(' '));
    const c = await choisi;
    const choice = keys[c], ok = choice === sc.bonne;
    W.slow(1, 300); X.speedo(!passage, sc.limite || null);
    const Y = X.fork(), joue = play(st, sc, choice, Y).catch(e => { if (!(e instanceof Abort)) throw e; }), incident = !passage && (ok || choice !== 'doubler' || !st.opp) ? false : await joue; X.check();   // rien ne peut arriver : on sait tout de suite, et la scène continue derrière
    if (ok) { Sound.ui('ok'); haptic('ok'); } else { Sound.ui('ko'); haptic('ko'); }
    res.push({ nom: sc.titre, ctx: sc.contexte || '', ok, score: ok ? 100 : 0, donne: [{ t: labels[c] }], attendu: [{ t: labels[keys.indexOf(sc.bonne)] }], exp: sc.explication });
    const v = X.verdict(ok, ok ? 'Bonne décision' : incident ? 'Accident évité de justesse' : 'Mauvaise décision', fr(sc.explication || '')); lire(ok ? 'Bonne décision.' : sc.explication);
    await v; Y.coupe(); taire();
  } } finally { taire(); if (X.live()) { X.loupe(null); plein(); W.slow(1, 0); } }
  const score = Math.round(res.filter(r => r.ok).length / res.length * 100);
  return { score, lignes: res, conseil: keys[0] === 'passer' ? 'Regarde d’abord la signalisation, puis les autres usagers : agent > feu > panneau > priorité à droite.' : 'Pour dépasser : visibilité, ligne discontinue, personne en face, pas d’intersection. Si un seul manque, on attend.' };
}

/* ---------- 7. Perception des dangers ---------- */
/* chacun se pose à sa distance (S) et, si la scène le demande, ailleurs en travers (x) : on doit pouvoir le voir, puis le toucher */
const PERC = {
  ballon(W, S, x = 2.9) { const b = W.ballon({ S, x }); b.g.scale.setScalar(1.6); const k = W.enfant({ S: S + 1.3, x: x + 1.5 }); k.g.rotation.y = Math.PI / 2; W.voiture({ S: S + 5, x: 4.6, couleur: 0x9AA3AF }); return { obj: b, hit: W.hitbox(b, 2.5, 0.7, 1.5), nom: 'Ballon sur la chaussée', exp: 'Un ballon annonce souvent un enfant qui court derrière.', danger: true }; },
  portiere(W, S, x = 4.6) { const p = W.portiere({ S, x }); p.entrouvre(0.42); p.brake = true; return { obj: p, hit: W.hitbox(p, 2.6, 1.8, 4.4), nom: 'Portière qui s’ouvre', exp: 'Quelqu’un va descendre de la voiture garée : écarte-toi.', danger: true }; },
  bus(W, S, x = 4.4) { const b = W.bus({ S, x }); const p = W.pieton({ S: S - 6.4, x: x - 0.9, haut: 0xFF7A1A }); p.g.rotation.y = Math.PI / 2; return { obj: b, hit: W.hitbox(b, 3.4, 3.2, 13), nom: 'Bus à l’arrêt', exp: 'Des piétons peuvent surgir juste devant ou derrière lui.', danger: true }; },
  telephone(W, S, x = 5.9) { const p = W.pieton({ S, x, haut: 0x8E5CF6 }); p.g.rotation.y = Math.PI / 2; p.g.userData.anim.arms[1].rotation.x = 1.9; return { obj: p, hit: W.hitbox(p, 1.4, 2.1, 1.4), nom: 'Piéton distrait au bord du trottoir', exp: 'Les yeux sur son téléphone, il peut traverser sans regarder.', danger: true }; },
  velo(W, S, x = 2.9) { const v = W.velo({ S, x, haut: 0x12A150 }), ville = W.cfg.env === 'ville'; if (ville) W.voiture({ S: S + 6, x: 4.6, couleur: 0xE84A4A }); return { obj: v, hit: W.hitbox(v, 1.5, 2, 2.2), nom: ville ? 'Cycliste près des voitures garées' : 'Cycliste devant toi', exp: ville ? 'Il peut s’écarter pour éviter une portière.' : 'Il peut s’écarter pour éviter un trou. Pour le doubler : 1,50 m.', danger: true }; },
  recul(W, S, x = 6.6) { const c = W.voiture({ S, x, couleur: 0x2FA37A }); c.g.rotation.y = -Math.PI / 2 + 0.62; c.fixedHeading = true; c.g.userData.marcheAr(); c.brake = true; return { obj: c, hit: W.hitbox(c, 3, 1.8, 4.6), nom: 'Feux de recul allumés', exp: 'Feux blancs à l’arrière : la voiture va reculer sur la chaussée.', danger: true }; },
  camion(W, S, x = 4.5) { const c = W.camion({ S, x, couleur: 0xFF7A1A }); W.passage(S - 8); return { obj: c, hit: W.hitbox(c, 3, 3.2, 12), nom: 'Camion qui masque un passage piéton', exp: 'Un piéton peut sortir de derrière le camion, invisible pour toi.', danger: true }; },
  enfants(W, S, x = 5.9) { const k = W.enfant({ S, x }); const k2 = W.enfant({ S: S + 1.1, x: x + 0.7, haut: 0x0EA5E9 }); k.g.rotation.y = Math.PI / 2; k2.g.rotation.y = Math.PI / 2; return { obj: k, hit: W.hitbox(k, 2.6, 1.6, 3.2), nom: 'Enfants au bord du trottoir', exp: 'Les enfants sont imprévisibles : ralentis, prêt à freiner.', danger: true }; },
  pietonNuit(W, S, x = 3.9) { const p = W.pieton({ S, x, haut: 0x2a2e36, bas: 0x1d2026 }); p.g.rotation.y = Math.PI; return { obj: p, hit: W.hitbox(p, 1.6, 2.1, 1.6), nom: 'Piéton sans gilet sur le bas-côté', exp: 'Vêtements sombres : on ne le voit qu’au dernier moment.', danger: true }; },
  veloNuit(W, S, x = 3) { const v = W.velo({ S, x, haut: 0x2a2e36 }); return { obj: v, hit: W.hitbox(v, 1.5, 2, 2.2), nom: 'Cycliste sans éclairage', exp: 'Sans feux ni gilet, il est presque invisible la nuit.', danger: true }; },
  biche(W, S, x = -5.4) { const b = W.biche({ S, x }); b.g.rotation.y = -Math.PI / 2; return { obj: b, hit: W.hitbox(b, 2.6, 2.4, 2.6), nom: 'Animal au bord de la route', exp: 'Un animal peut traverser d’un bond, souvent suivi d’un autre.', danger: true }; },
  tracteur(W, S, x = 9) { const t = W.tracteur({ S, x }); t.g.rotation.y = Math.PI / 2; t.fixedHeading = true; return { obj: t, hit: W.hitbox(t, 2.6, 3, 4.6), nom: 'Tracteur qui sort d’un champ', exp: 'Lent et large, il va s’engager sur la route.', danger: true }; },
  panne(W, S, x = 4.2) { const c = W.voiture({ S, x, couleur: 0x9AA3AF }); c.brake = true; const p = W.pieton({ S: S - 3, x: x - 1.1, gilet: true }); p.g.rotation.y = Math.PI / 2; return { obj: c, hit: W.hitbox(c, 3.4, 1.9, 6.4), nom: 'Voiture en panne sur le bas-côté', exp: 'Quelqu’un marche à côté, sur la chaussée.', danger: true }; },
  joggeur(W, S, x = 3.4) { const p = W.pieton({ S, x, haut: 0xFF2D55 }); p.go(-2.4, 0); return { obj: p, hit: W.hitbox(p, 1.3, 2.1, 1.3), nom: 'Joggeur sur le bord de la chaussée', exp: 'Il court vers toi, au ras de ta voie.', danger: true }; },
  // leurres
  passant(W, S, x = 7.6) { const p = W.pieton({ S, x, haut: pick(SHIRTS) }); p.go(1.1, 0); return { obj: p, hit: W.hitbox(p, 1.2, 2, 1.2), nom: 'Passant qui s’éloigne', exp: 'Il marche sur le trottoir, loin de la chaussée.', danger: false }; },
  garee(W, S, x = 4.6) { const c = W.voiture({ S, x, couleur: 0x9AA3AF, sens: x < 0 ? -1 : 1 }); if (x < 0) c.g.rotation.y = Math.PI; return { obj: c, hit: W.hitbox(c, 2.2, 1.8, 4.4), nom: 'Voiture garée vide', exp: 'Personne à bord, feux éteints.', danger: false }; },
  face(W, S, x = -LANE) { const c = W.voiture({ S, x, couleur: 0x3A6DF0, sens: -1 }); c.g.rotation.y = Math.PI; return { obj: c, hit: W.hitbox(c, 2.2, 1.8, 4.4), nom: 'Voiture en face, dans sa voie', exp: 'Elle reste dans sa voie.', danger: false }; }
};
/* les pastilles posées sur la scène, au-dessus de ce qu'elles montrent : trouvé, pas un danger, manqué. Pas de texte : il est sur la planche. */
function pastilles(X) {
  const box = document.createElement('div'); box.className = 'xmks'; box.setAttribute('aria-hidden', 'true'); $('#s-exo').appendChild(box); let L = [];
  const place = () => { const a = $('#app').getBoundingClientRect(); L.forEach(m => { const p = Engine.screenOf(m.o.obj.g, m.o.hit.scale.y); m.e.style.transform = `translate(${(p.x - a.left).toFixed(1)}px,${(p.y - a.top).toFixed(1)}px)`; m.e.style.visibility = p.vis === false ? 'hidden' : 'visible'; }); }, off = X.suivre(place);
  return {
    pose(o, html, cls, ms = 0) { const e = document.createElement('i'); e.className = `xmk ${cls}`; e.innerHTML = `<b>${html}</b>`; box.append(e); const m = { o, e }; L.push(m); place(); if (ms) setTimeout(() => { e.classList.add('part'); setTimeout(() => { e.remove(); L = L.filter(x => x !== m); }, 260); }, ms); },
    pres(els, x, y) { let k = -1, d = 40; els.forEach((o, i) => { const p = Engine.screenOf(o.obj.g, o.hit.scale.y / 2), q = p.vis === false ? 1e9 : Math.hypot(p.x - x, p.y - y) + (o.danger ? 0 : 14); if (q < d) { d = q; k = i; } }); return k; },
    rien(x, y) { haptic(); const a = $('#app').getBoundingClientRect(), e = document.createElement('i'); e.className = 'xrien'; e.style.left = x - a.left + 'px'; e.style.top = y - a.top + 'px'; box.append(e); setTimeout(() => e.remove(), 900); },
    fin() { off(); box.remove(); }
  };
}
/* du côté droit, ni arbre ni voiture garée devant ce qu'il faut voir */
const PLACE_X = { portiere: 4.6, bus: 4.6, telephone: 5.9, recul: 6.6, camion: 4.6, enfants: 5.9, passant: 7.6, biche: -5.4 };
MECA.danger = async (ex, X) => {
  const W = X.W, res = [];
  for (let i = 0; i < ex.scenes.length; i++) {
    const sc = ex.scenes[i]; X.step(i + 1, ex.scenes.length);
    if (Engine.xfade) Engine.xfade(620);
    const items = sc.elements.map(([t, d, x]) => ({ t, d, x }));   // à combien de mètres devant nous, une fois arrêtés
    // la rue défile quelques secondes avant l'arrêt sur image : la voiture part un peu plus loin en arrière
    const EXTRA = 2.2, ICI = 9.4;   // là où elle s'arrête
    if (Engine && Engine.hiRes) Engine.hiRes(false);
    W.load({ env: sc.env || 'ville', meteo: sc.meteo || 'jour', kmh: 18, longueur: 400, depart: -5 * EXTRA, reserve: items.map(e => e.d + ICI), montres: items.map(e => [e.d + ICI, e.x || PLACE_X[e.t] || 0]), graine: 50 + i, camera: 'question' }); dash(true, true);
    W.lights({ croisement: sc.meteo === 'nuit', position: false, route: false, brouillardAv: false, brouillardAr: false });
    (sc.panneaux || []).forEach(([id, d, x]) => W.panneau(id, d + ICI, x));
    const els = items.map(it => PERC[it.t](W, it.d + ICI, it.x));
    els.forEach(e => { const a = e.obj; if (a && a.vS) a.S -= a.vS * (1.3 + EXTRA + 1.4); });   // ceux qui marchent seront à leur place quand l'image s'arrête
    const nD = els.filter(e => e.danger).length, bas = `<ul class="xpts" aria-hidden="true">${'<li></li>'.repeat(nD)}</ul><div class="xtimer"><i id="xTbar"></i></div>`;
    X.defi([['Regarde bien…', 'La voiture va s’arrêter.'], [`Touche les ${nD} dangers`, 'Attention aux leurres.']], bas, 'dang'); X.speedo(true);
    W.auto(18);
    X.obs(true, 1.3 + EXTRA + 1.4);
    await X.sleep(1300 + EXTRA * 1000); W.auto(0, 4); await X.tick(() => W.player.v < 0.05);   // elle s'arrête pour de vrai, puis plus rien ne bouge
    await W.slow(0, 400);
    X.obs(false);
    if (Engine && Engine.hiRes) Engine.hiRes(true);
    W.setPick(els.map(e => e.hit));
    const dang = els.filter(e => e.danger), n = dang.length, marks = new Set(), M = pastilles(X); let found = 0, wrong = 0, tapeN = 0;
    X.dis(`Touche les ${n} dangers`, 'Attention aux leurres.'); lire(`Touche les ${n} dangers.`);
    const T = sc.temps || 14; let reste = T * 1000, avant = 0;
    const view = $('#v-exo');
    const tap = e => {
      let k = Engine.pick(e.clientX, e.clientY); if (k === null || k === undefined || k < 0) k = M.pres(els, e.clientX, e.clientY);   // à côté, mais tout près : c'est bien lui qu'on visait
      if (k < 0) { M.rien(e.clientX, e.clientY); X.dis(`Touche les ${n} dangers`, 'Rien à cet endroit.'); const q = ++tapeN; setTimeout(() => { if (X.live() && q === tapeN && found < n && reste > 0) X.dis(`Touche les ${n} dangers`, 'Attention aux leurres.'); }, 1500); return; } if (marks.has(k)) return;
      marks.add(k); tapeN++; const el = els[k];
      if (el.danger) { found++; Sound.ui('ok'); haptic('ok'); M.pose(el, COCHE, 'ok'); const p = $$('.xpts li')[found - 1]; if (p) { p.innerHTML = COCHE; p.classList.add('on'); } }
      else { wrong++; Sound.ui('ko'); haptic('ko'); M.pose(el, CROIX, 'ko', 1500); X.dis(`Touche les ${n} dangers`, `${el.nom} : pas un danger.`); }
    };
    view.addEventListener('pointerdown', tap);
    try { await X.tick(() => { const t = performance.now(); if (avant) reste -= Math.min(250, t - avant); avant = t; const bar = $('#xTbar'); if (bar) bar.style.transform = `scaleX(${Math.max(0, reste / 1000 / T)})`; return reste <= 0 || found >= n; }); }
    finally { view.removeEventListener('pointerdown', tap); }
    // révélation : ceux qu'il a manqués apparaissent à leur place ; leur nom se lit sur la planche
    if (found >= n) await X.sleep(500); const vu = e => marks.has(els.indexOf(e)); dang.forEach(e => { if (!vu(e)) M.pose(e, '!', 'manque'); });
    const sc100 = Math.max(0, Math.round((found / n) * 100 - wrong * 15));
    res.push({ nom: sc.titre || `Scène ${i + 1}`, ok: sc100 >= 70, score: sc100, txt: `${found}/${n} dangers · ${wrong} erreur${wrong > 1 ? 's' : ''}`, exp: dang.map(e => `${e.nom} : ${e.exp.charAt(0).toLowerCase()}${e.exp.slice(1)}`).join(' ') });
    await X.verdict(sc100 >= 70, found >= n ? 'Tous repérés' : `${found} sur ${n} repéré${found > 1 ? 's' : ''}`, dang.map(e => `<span class="xli ${vu(e) ? 'ok' : 'manque'}"><i>${vu(e) ? COCHE : '!'}</i><span><span class="vo">${vu(e) ? 'Trouvé : ' : 'Manqué : '}</span><b>${fr(e.nom)}</b> ${fr(e.exp)}</span></span>`).join(''));
    M.fin(); W.setPick([]);
    await W.slow(1, 1);
  }
  const score = Math.round(res.reduce((a, r) => a + r.score, 0) / res.length);
  return { score, lignes: res, conseil: 'Balaye toute la scène : trottoirs, voitures garées, intersections. Un danger se devine avant d’arriver.' };
};

/* ---------- 8. Éclairage ---------- */
const FEUX = [
  { k: 'position', n: 'Position', i: '<path d="M8 7c-2.5 0-4 2.2-4 5s1.5 5 4 5h1V7H8Z"/><path d="M13 9.5h3M13 14.5h3"/>' },
  { k: 'croisement', n: 'Croisement', i: '<path d="M8 6c-3 0-5 2.7-5 6s2 6 5 6h1V6H8Z"/><path d="M12 9l7 2M12 12.5l7 2M12 16l7 2"/>' },
  { k: 'route', n: 'Route', i: '<path d="M8 6c-3 0-5 2.7-5 6s2 6 5 6h1V6H8Z"/><path d="M12 8h8M12 12h8M12 16h8"/>' },
  { k: 'brouillardAv', n: 'Brouillard AV', i: '<path d="M8 6c-3 0-5 2.7-5 6s2 6 5 6h1V6H8Z"/><path d="M12 9l7 2M12 12.5l7 2M12 16l7 2"/><path d="M15 7.5v11" stroke-dasharray="1.6 1.6"/>' },
  { k: 'brouillardAr', n: 'Brouillard AR', i: '<path d="M16 6c3 0 5 2.7 5 6s-2 6-5 6h-1V6h1Z"/><path d="M4 9h7M4 12h7M4 15h7"/><path d="M8 7v10" stroke-dasharray="1.6 1.6"/>' },
  { k: 'detresse', n: 'Détresse', i: '<path d="M12 4 3 19h18L12 4Z"/><path d="M12 9.5 7.5 17h9L12 9.5Z"/>' }
];
MECA.eclairage = async (ex, X) => {
  const W = X.W, res = [];
  for (let i = 0; i < ex.situations.length; i++) {
    const sc = ex.situations[i]; X.step(i + 1, ex.situations.length);
    if (Engine.xfade) Engine.xfade(620);
    W.load({ env: sc.env || 'route', meteo: sc.meteo || 'nuit', kmh: sc.kmh ?? 50, longueur: 2400, graine: 60 + i, camera: sc.camera || ((sc.meteo || 'nuit') === 'nuit' && !sc.tunnel ? 'cockpit' : 'poursuite'), zones: sc.tunnel ? [{ de: 30, a: 900 }] : [] });
    if (sc.tunnel) W.tunnel(40, 900);
    if (sc.bouchon) [0, 6.4, 12.8].forEach((d, k) => { const c = W.voiture({ S: sc.bouchon + d, x: LANE, couleur: [0x2E3440, 0xE84A4A, 0x9AA3AF][k] }); c.brake = true; });
    if (sc.kmh === 0) W.auto(0);
    const cur = { position: false, croisement: false, route: false, brouillardAv: false, brouillardAr: false, detresse: false };
    W.lights(cur);
    if (sc.enFace) for (let k = 0; k < 9; k++) { const c = W.voiture({ S: 120 + k * 150, x: -LANE, couleur: [0x9AA3AF, 0x2E3440, 0x3A6DF0][k % 3], sens: -1 }); c.vS = -ms(60); c.g.rotation.y = Math.PI; if (sc.meteo !== 'jour') W.phares(c); }   // il y en a toujours une en vue, le temps de choisir
    if (sc.devant) { const c = W.voiture({ S: 26, x: LANE, couleur: 0x2E3440 }); c.vS = ms(sc.kmh || 50); }
    if (sc.bouchon && sc.kmh) { const stopAt = sc.bouchon - 9; const t0 = W.onTick(() => { const rem = stopAt - (W.player.s + FRONT); if (rem < W.player.v * W.player.v / 6 + 6) { W.auto(0, 3); t0(); } }); }
    X.wet(sc.meteo === 'pluie'); X.speedo(true);
    X.defi([[esc(sc.titre), sc.contexte ? esc(sc.contexte) : '']], `<div class="xlights">${FEUX.map(f => `<button class="xlight" data-k="${f.k}" aria-pressed="false"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${f.i}</svg><span>${f.n}</span></button>`).join('')}</div><div class="xbtns"><button class="btn" id="xValide">Valider</button></div>`, 'feux'); lire([sc.titre, sc.contexte].filter(Boolean).join('. '));
    $$('.xlight').forEach(b => b.addEventListener('click', () => { const k = b.dataset.k; cur[k] = !cur[k]; if (k === 'route' && cur.route) cur.croisement = false; if (k === 'croisement' && cur.croisement) cur.route = false; $$('.xlight').forEach(x => x.setAttribute('aria-pressed', cur[x.dataset.k])); W.lights(cur); Sound.ui('tick'); haptic(); }));
    await X.premier($('#xValide'), () => {});
    const want = sc.bons, also = sc.permis || [], keys = FEUX.map(f => f.k);
    const ok = keys.every(k => want.includes(k) ? (!!cur[k] || (k === 'position' && (cur.croisement || cur.route))) : (!cur[k] || also.includes(k) || (k === 'position' && (cur.croisement || cur.route))));
    if (ok) { Sound.ui('ok'); haptic('ok'); } else { Sound.ui('ko'); haptic('ko'); }
    const good = want.length ? want.map(k => FEUX.find(f => f.k === k).n).join(' + ') : 'Aucun feu à allumer';
    res.push({ nom: sc.titre, ok, score: ok ? 100 : 0, donne: [{ t: keys.filter(k => cur[k]).map(k => FEUX.find(f => f.k === k).n).join(' + ') || 'Aucun feu' }], attendu: [{ t: good }], exp: sc.explication });
    taire(); await X.verdict(ok, ok ? 'Bons feux' : `Il fallait : ${good}`, esc(sc.explication || ''));
  }
  const score = Math.round(res.filter(r => r.ok).length / res.length * 100);
  return { score, lignes: res, conseil: 'Voir et être vu : croisement dès que la visibilité baisse, route seulement si personne n’est ébloui.' };
};

/* ======================= Écran d'exercice ======================= */
let X = null, curEx = null;
/* les situations déjà tombées en examen blanc : on tire d'abord celles qu'on a le moins vues (moins de répétitions) */
const cleSit = sc => sc.qid || `${sc.q}|${(sc.choix || []).join('|')}`;
function vusBlanc(sits) { const v = store.get('vusBlanc', {}) || {}; sits.forEach(sc => { const k = cleSit(sc); v[k] = (v[k] || 0) + 1; }); store.set('vusBlanc', v); }
function examBlanc() {
  const vus = store.get('vusBlanc', {}) || {};
  const all = EXOS.filter(e => e.meca === 'examen').flatMap(e => e.situations.map(sc => Object.assign({ _cours: e.cours }, sc)));
  // les dix thèmes sont toujours là, chacun à sa part ; dans un thème, les moins vues d'abord (niveau-core.js)
  const pool = tire(all.map(sc => ({ sc, th: (course(sc._cours) || {}).theme, vu: vus[cleSit(sc)] || 0, qcm: modeOf(sc) === 'qcm' }))).map(x => x.sc);
  return { id: 'x-exam-blanc', meca: 'examen', mode: 'blanc', famille: 'Examen blanc', niveau: 3, duree: '15 min', titre: 'Examen blanc', sous: `${pool.length} questions, correction à la fin`,
    consigne: `${pool.length} questions, 20 secondes pour répondre à chacune. Il faut 35 bonnes réponses.`,
    env: pool[0].env || 'ville', situations: pool };
}
/* une question, d'où qu'elle vienne, jouée dans le lecteur de la pratique : sa scène en 3D, sinon la question seule, ou devant son panneau */
function sitDe(id) {
  const q = question(id); if (!q || q.type !== 'qcm') return null; const sc = sceneDe(id), _cours = q.cours; if (sc) return Object.assign({ _cours }, sc);
  const o = { id, _cours, q: q.q, choix: q.choix, panneauxChoix: q.panneauxChoix || undefined, bonnes: q.bonnes, explication: q.explication }, p = q.panneaux || [];
  return p.length ? Object.assign(o, { mode: 'image', env: 'route', kmh: 50, signaux: p.slice(0, 1).map(x => [x, 26]) }) : Object.assign(o, { mode: 'qcm' });
}
/* une petite séance : « Tu t'en souviens ? », mes erreurs, le retour… Le même lecteur que la pratique, avec la correction en 3D.
   Renvoie faux s'il n'y a rien à jouer ici (pas de 3D, ou des questions à relier) : l'appelant ouvre alors la série. */
export async function runListe({ ids, titre: t, genre, cle = null, etape = '' }, retour = 'salle') {
  const rp = genre === 'bilan' && cle ? bilanEnRoute(cle) : null, situations = (rp ? rp.ids : ids).map(sitDe).filter(Boolean); if (!SIM || !situations.length) return false;
  retourX = retour; const ex = { id: 'x-' + genre, meca: 'examen', famille: t, titre: t, situations, env: situations[0].env || 'ville', extrait: true, genre, cle, etape };
  if (genre === 'bilan' && retour !== 'parcours' && !rp) { ex.titre = `Bilan : ${etape}`; ex.consigne = `${situations.length} questions sur toute l’étape. Il en faut ${Math.min(BILAN_OK, situations.length)}.`; curEx = ex; await show('exo', { force: true }); intro(ex); return true; }
  curEx = ex; await show('exo', { force: true }); stopRun(); titre(ex); start(ex, rp); return true;
}
async function runExo(id, retour, { test = false, direct = false } = {}) {
  const e0 = id === 'x-exam-blanc' ? examBlanc() : exoDe(id); if (!e0) return;
  const ex = test ? Object.assign({}, e0, { mode: 'test', duree: `${Math.max(2, Math.round(e0.situations.length * 0.35))} min`, famille: 'Me tester d’abord', consigne: `${e0.situations.length} questions. ${Math.ceil(e0.situations.length * NIVEAU / 100)} bonnes réponses, et tu passes ce cours.`, astuce: '' }) : e0;
  retourX = retour && retour !== 'exo' ? retour : 'exos';
  if (ex.meca === 'decodeur') { show('decodeur'); return; }
  // sans 3D, une pratique devient la série de questions du même cours
  if (!SIM) { document.dispatchEvent(new CustomEvent('pb:sans3d', { detail: ex.cours || null })); return; }
  if (ex.meca === 'trajet') { ex.titre = course(ex.cours).titre; curEx = ex; await show('exo', { force: true }); stopRun(); titre(ex); start(ex, reprise(ex.id)); return; }
  curEx = ex;
  await show('exo', { force: true });
  // une pratique part tout de suite, là où on l'a laissée ; une règle à connaître (test, examen, défi) a sa page, en une phrase
  const rp = ex.extrait ? null : reprise(test ? cleTest(ex.id) : ex.id);
  if (rp || (ex.meca === 'examen' && !test && ex.mode !== 'blanc')) { stopRun(); titre(ex); start(ex, rp); } else intro(ex);
}
const titre = ex => { $('#xTitle').textContent = ex.titre; $('#xTitle').classList.toggle('long', ex.titre.length > 27); $('#xStep').textContent = ''; };
function intro(ex) {
  stopRun(); X0cache();
  const W = SIM;
  if (W) { W.load({ env: ex.env || (ex.scenes ? ex.scenes[0].env : null) || (ex.situations && ex.situations[0].env) || 'route', meteo: ex.meteo || 'jour', kmh: 22, longueur: 1600, graine: 3 }); W.pose('poursuite', 0); W.lights({ croisement: ex.meteo === 'nuit', position: false, route: false, brouillardAv: false, brouillardAr: false }); }
  titre(ex);
  $('#xSpeed').hidden = true; $('#xGap').hidden = true; mouille(ex.meteo === 'pluie');
  const c = $('#xCard'); c.style.height = ''; c.getAnimations().forEach(a => { try { a.cancel(); } catch (e) {} }); c.className = 'xcard xintro';   // la hauteur de la dernière question ne reste pas sur la page d'entrée
  c.innerHTML = corps(`<h1 class="titre">${esc(ex.mode === 'test' ? 'Me tester' : ex.titre)}</h1><p class="xi-p">${fr(ex.consigne || ex.sous || '')}</p><button class="btn" id="xGo">Commencer</button>`); poseJauge(c, null);
  montreCarte(c); requestAnimationFrame(() => { if ($('#xGo')) auDessus(c); });
  $('#xGo').addEventListener('click', () => start(ex), { once: true });
}
async function start(ex, rep = null) {
  haptic(); Sound.init(); Sound.ui('tap'); Voice.unlock();
  if (!DEFIS.includes(ex.meca)) cacheCarte();   // un défi garde sa planche : la consigne laisse la place à la première situation
  stopRun();
  X = makeX(ex); X.reprise = rep; X.faits = rep ? rep.rep.length : 0;
  // les défis où l'on conduit : le volant et le compteur sont là, la limite reste affichée à gauche
  const conduite = ['feu', 'priorite'].includes(ex.meca); $('#s-exo').classList.toggle('conduite', conduite);
  Sound.ambience('route');
  let sndT = 0, lastK = -1; const kEl = $('#xKmh');
  const stopSnd = SIM.onTick(dt => { sndT += dt; if (sndT > 0.12) { sndT = 0; Sound.speed(SIM.player.v * 3.6); } });
  const stopKmh = SIM.onTick(() => { const k = Math.round(SIM.player.v * 3.6); if (k !== lastK) { lastK = k; kEl.textContent = k; } });
  let out = null;
  try { out = await MECA[ex.meca](ex, X); }
  catch (e) { if (!(e instanceof Abort)) { console.error(e); if (X.live()) { X.stop(); cacheCarte(); toast('Un souci avec cette question. On recommence.', 2600); setTimeout(() => { if (curEx === ex) intro(ex); }, 300); } } }   // jamais un écran figé
  finally { stopSnd(); stopKmh(); Sound.speed(0); }
  if (!out || !X.live()) return;
  X.stop();
  if (ex.meca === 'trajet') { finTrajet(ex, out); return; }
  if (ex.extrait) markActive(); else saveBest(ex.id, out.score);
  noteSeance(ex.genre || (ex.extrait || ex.meca !== 'examen' ? '' : ex.mode || 'pratique'));   // ex.mode : blanc ou test
  // « Me tester d'abord » réussi : le cours est validé, on peut passer au suivant
  if (ex.mode === 'test' && ex.cours && out.score >= NIVEAU) { out.valide = true; saveCourse(ex.cours, { done: true, scene: 0 }); }
  results(ex, out);
}
MECA.trajet = (ex, X) => conduire(ex, X, { ouvre, mesure, stage: stageScene, aides, etiquettes: c => Labels.frame(c), garder: p => garder(ex.id, p) });
/* arrivé : ce que Plot a noté pendant la route, deux chiffres, puis seulement ce qui est à refaire. Pas de note sur 20, pas de question. */
function finTrajet(ex, out) {
  saveCourse(ex.cours, { done: true, scene: 0 }); markActive(); $('#xSpeed').hidden = true; Labels.clear(); X0cache();
  const cr = course(ex.cours), px = practiceOf(ex.cours), se = $('#s-exo'), [cOk, cN] = out.cligno;
  const L = out.note.filter(n => !n.ok && BILAN[n.id]).map(n => BILAN[n.id]), parfait = !L.length && !out.flashs && cOk === cN;
  if (Engine.xfade) Engine.xfade(620); dash(false, true); se.classList.remove('qcm', 'conduite'); se.classList.add('fin');
  // la route des 35 cours : il arrive à la borne de celui-ci, et elle devient verte
  Engine.world('monde'); borneFinie(cr.id).then(() => { if (se.classList.contains('fin') && Engine.current === 'monde') { haptic('ok'); Sound.ui('ok'); } });
  const c = $('#xCard'); c.className = 'xcard xresult cd-fin'; clearTimeout(tCarteX); c.hidden = false; c.style.height = '';
  c.innerHTML = corps(`<h1 class="titre">${parfait ? 'Conduite parfaite !' : 'Arrivée !'}</h1>
    <div class="cd-chif"><p class="${cOk < cN ? 'ko' : ''}"><b class="num">${cOk}/${cN}</b>clignotants</p><p class="${out.flashs ? 'ko' : ''}"><b class="num">${out.flashs}</b>${out.flashs > 1 ? 'flashs' : 'flash'} radar</p></div>
    ${L.length ? `<ul class="cd-bilan">${L.slice(0, 4).map(t => `<li>${ICO.volant}<span>${fr(t)}</span></li>`).join('')}</ul>` : ''}
    <button class="btn" id="xSuiv">${px ? 'Faire la pratique' : 'Continuer'}</button>
    <div class="cmds">${(cr.memo || []).length ? cmd('À retenir', ICO.memo, { attr: 'id="xMemo"' }) : ''}${cmd('Reconduire', ICO.volant, { attr: 'id="xTout"' })}</div>`);
  poseJauge(c, courseNumber(cr) / COURSES.length, { de: (courseNumber(cr) - 1) / COURSES.length });
  requestAnimationFrame(() => { c.classList.add('on'); auDessus(c); });
  $('#xSuiv').addEventListener('click', () => { haptic(); if (px) runExo(px.id, 'parcours', { direct: true }); else show('parcours'); }, { once: true });
  if ($('#xMemo')) $('#xMemo').addEventListener('click', () => { haptic(); openSheet(`${tete('À retenir')}<ul class="memo">${cr.memo.map(memoLi).join('')}</ul>`); });
  $('#xTout').addEventListener('click', () => { haptic(); start(ex); }, { once: true });
}
/* « Refaire mes erreurs » : le même exercice, avec seulement les situations ratées ; il ne compte pas dans le record */
const LISTES = ['scenarios', 'scenes', 'distances'], REPRISE = 5;
/* où en est toute la pratique, erreurs refaites comprises : { ok : une case par question, sits, vus : celles qu'on vient de jouer } */
function trameDe(ex, lignes) { const t = ex.trame, ok = t ? t.ok.slice() : lignes.map(l => !!l.ok); if (t) lignes.forEach((l, i) => { if (l.ok) ok[t.idx[i]] = true; }); return { ok, sits: t ? t.sits : ex.situations, vus: t ? t.idx : [] }; }
/* les suivantes à refaire, cinq au plus : d'abord celles qu'on n'a pas encore reprises */
function reprendre(ex, t) {
  // après un examen blanc, on ne compte que les erreurs reprises : « 35 sur 40 » se lirait comme un examen réussi
  if (ex.mode === 'blanc') { const f = t.sits.filter((_, i) => !t.ok[i]); t = { ok: f.map(() => false), sits: f, vus: [] }; }
  const idx = t.ok.map((o, i) => (o ? -1 : i)).filter(i => i >= 0).sort((a, b) => t.vus.includes(a) - t.vus.includes(b) || a - b).slice(0, REPRISE).sort((a, b) => a - b);
  return idx.length ? Object.assign({}, ex, { situations: idx.map(i => t.sits[i]), extrait: true, mode: undefined, genre: ex.genre || (ex.mode === 'blanc' ? 'erreurs' : undefined), trame: { ok: t.ok, sits: t.sits, idx } }) : null;
}
function mesErreurs(ex, lignes) {
  if (ex.meca === 'examen') return reprendre(ex, trameDe(ex, lignes));
  const k = LISTES.find(x => Array.isArray(ex[x]) && ex[x].length === lignes.length); if (!k) return null;
  const l = ex[k].filter((_, i) => lignes[i].ok === false); return l.length && l.length < ex[k].length ? Object.assign({}, ex, { [k]: l, extrait: true, mode: undefined }) : null;
}
/* le résultat, le même partout : un score, une phrase, un bouton ; puis une ligne par erreur, qui s'ouvre */
/* l : { q, ctx, ok, donne, attendu (HTML), exp, cours } */
/* « Que dois-je faire ? » ne dit pas de quoi on parle : c'est la situation qui sert de nom */
const ligneRes = l0 => { const vague = l0.ctx && /^Que dois-je faire/.test(l0.q), l = vague ? Object.assign({}, l0, { q: l0.ctx, ctx: l0.q }) : l0; return `<details class="pli"><summary class="rang"><i class="${l.ok ? 'rg-ok' : 'rg-x'}" aria-hidden="true">${l.ok ? '✓' : '✕'}</i><b>${l.q}${!l.ok && l.attendu ? `<small><span class="vo">Bonne réponse : </span>✓ ${l.attendu}</small>` : ''}</b>${CHEV}</summary><div class="pli-c rep">${l.ctx ? `<p class="note">${l.ctx}</p>` : ''}${l.ok || !l.donne ? '' : `<p class="ko"><span class="vo">Ta réponse : </span>✕ ${l.donne}</p>`}${l.ok && l.attendu ? `<p class="ok"><span class="vo">Bonne réponse : </span>✓ ${l.attendu}</p>` : ''}${l.exp ? `<p>${l.exp}</p>` : ''}${l.cours ? `<button class="lien" data-go="fiche" data-arg="${esc(l.cours)}">Voir le cours</button>` : ''}</div></details>`; };
/* les réponses se relisent dans une feuille : les fausses, ou les justes */
export function lierLecture(root, { ko, ok }) {
  $$('[data-lis]', root).forEach(b => b.addEventListener('click', () => { haptic(); Sound.ui('tap'); const l = b.dataset.lis === 'ko' ? ko : b.dataset.lis === 'ok' ? ok : ko.concat(ok); openSheet(`${tete('Mes réponses')}<div class="rangs">${l.map(ligneRes).join('')}</div>`); }));
}
export const scoreHTML = (n, sur, mot, { id = '', etoiles: et = '' } = {}) => `<div class="score-n"><b class="num"${id ? ` id="${id}"` : ''}>${id ? 0 : n}</b><span class="num">sur ${sur}</span></div>${et}<p class="score-m">${mot}</p>`;
const relues = (L, cours) => { const v = r => r.map(x => (x.id ? `<span class="corr-sg">${sign(x.id)}<em>${esc(meta(x.id).n)}</em></span>` : fr(x.t))).join(r.some(x => x.id) ? ' + ' : ' et ');
  return L.map(l => ({ q: fr(l.nom), ctx: l.ctx ? fr(l.ctx) : '', ok: l.ok, donne: l.attendu ? (l.donne && l.donne.length ? v(l.donne) : 'Pas de réponse') : l.txt && !l.ok ? esc(l.txt) : '', attendu: l.attendu ? v(l.attendu) : '', exp: l.exp ? fr(l.exp) : '', cours: l.cours && l.cours !== cours ? l.cours : '' })); };
/* le mot sous le score : ce que l'élève sait, puis ce qui reste ; jamais « il en fallait 13 » */
function motDe(ex, { juste, sur, reste, reussi, valide, questions, manque, corrige }) {
  if (valide) return 'Cours validé !';
  if (ex.trame && ex.genre !== 'bilan' && corrige) return reste ? `Encore ${reste} à reprendre.` : corrige > 1 ? 'Erreurs corrigées !' : 'Erreur corrigée !';
  if (ex.genre === 'bilan') return reussi ? 'Étape validée !' : `Il en faut ${BILAN_OK}.`;
  if (ex.genre === 'sues') return reste ? 'Repose-toi maintenant.' : 'Tu les sais. Repose-toi.';
  if (ex.genre && !ex.trame) return !reste ? (ex.genre === 'retour' ? 'C’est reparti !' : 'Tout est là.') : ex.genre === 'erreurs' || ex.genre === 'reprise' ? `Encore ${reste} à reprendre.` : `${reste} à revoir demain.`;
  if (ex.trame) return reste ? `Encore ${reste} à reprendre.` : 'Tout y est !';
  if (juste === sur) return 'Sans faute !'; if (reussi) return 'Réussi !'; if (!questions) return 'Encore un essai ?';
  if (ex.mode === 'test') return 'On voit ça dans le cours.';
  return manque <= 2 ? 'Presque !' : ((store.get('exoRuns', {}) || {})[ex.id] || 1) < 2 ? 'Premier essai.' : 'Ça vient.';
}
function results(ex, out) {
  $('#xSpeed').hidden = true; $('#xGap').hidden = true; Labels.clear(); X0cache(); { const z = $('#xZoom'); if (z) z.classList.remove('on'); }
  SIM.auto(0, 2);
  const cr = ex.cours && course(ex.cours), blanc = ex.mode === 'blanc', test = ex.mode === 'test', questions = ex.meca === 'examen', se = $('#s-exo'), deja = se.classList.contains('qcm');
  // une reprise compte dans la pratique entière : l'élève bouche les trous
  const tr = questions ? trameDe(ex, out.lignes) : null, oks = tr ? tr.ok : out.lignes.map(l => !!l.ok), juste = oks.filter(Boolean).length, sur = oks.length, reste = sur - juste;
  const bilan = ex.genre === 'bilan', vise = bilan ? Math.min(BILAN_OK, sur) : Math.ceil(sur * NIVEAU / 100), bien = juste / sur >= 0.7, reussi = questions ? juste >= vise : bien, manque = vise - juste, err = mesErreurs(ex, out.lignes), n = stars(Math.round(juste / sur * 100));
  if (!ex.extrait && questions) noteSeance('rate', !reussi);
  // ses erreurs refaites comptent : l'étape se valide aussi comme ça. Mais le score reste le vrai : corriger ne fait pas « 10 sur 10 » (Karim)
  const tour = out.lignes.filter(l => l.ok).length, enTour = !!ex.trame;
  if (bilan && ex.cle) saveBest(ex.cle, enTour ? Math.min(Math.round(juste / sur * 100), BILAN_OK * 10) : Math.round(juste / sur * 100));
  // réussi : on repart sur la route, où le cours se coche, et où la voiture roule jusqu'au suivant
  const route = bilan ? reussi : ex.id.startsWith('p-') && cr && ((questions ? reussi : bien) || out.valide);
  // Plot accueille le résultat sur son plateau. S'il y est déjà, pas de fondu : on verrait deux Plot l'un sur l'autre.
  if (Engine.xfade && !deja) Engine.xfade(620);
  dash(false, true); se.classList.remove('qcm', 'conduite'); se.classList.add('fin');
  // à l'examen blanc, le point avance vers la barre des 35 et Plot attend de voir ; ailleurs, une perle par question
  const sobre = discret(), vite = sobre || calme(), suspense = blanc && !vite, pas = Math.max(45, Math.min(90, 1300 / sur)), msR = vite ? 0 : suspense ? 2600 : questions ? Math.round(pas * sur) : 950, t0R = suspense ? msR - 500 : Math.max(300, msR - 250), fete = reussi && (!reste || !ex.extrait || bilan);
  if (Engine.plateau) { const P = Engine.plateau; Engine.hidden(true); Engine.scenePlot(true); P.ton('calme'); P.cadre(1); P.plot.regarde(0, 0); P.plot.humeur('neutre');
    // raté : ni pouce levé, ni confettis ; il réfléchit, puis montre le bouton
    if (!sobre) { setTimeout(() => { if (!se.classList.contains('fin')) return; if (fete) { P.ton('fete'); P.plot.humeur('content'); if (!calme()) P.confettis(); } P.plot.joue(fete ? 'joie' : 'pense'); }, t0R); setTimeout(() => { if (!se.classList.contains('fin')) return; if (fete) P.plot.joue('pouce'); else { P.plot.regarde(0, -1); P.plot.humeur('neutre'); } }, t0R + (fete ? 2800 : 3300)); } }
  const c = $('#xCard'); c.className = 'xcard xresult'; clearTimeout(tCarteX); c.hidden = false; c.style.height = '';
  const cout = blanc && !reussi ? coute(out.lignes, l => (course(l.cours) || {}).theme) : null, est = blanc ? estimation() : null;
  const mot = cout ? phraseCout(theme(cout.th).nom, cout.n) : blanc && !reussi ? `Il en fallait ${vise}.` : motDe(ex, { juste, sur, reste, reussi, valide: out.valide, questions, manque, corrige: enTour ? tour : 0 });
  // corrigée tout de suite, elle n'est pas encore sue : la révision la repose demain, et on le dit (Karim : « j'ai retapé A sans lire »)
  const revient1 = !bilan && !reste && tour > 0 && (enTour || ['erreurs', 'reprise'].includes(ex.genre)), plotF = out.freins, note = bilan ? (enTour && tour ? `${tour} erreur${tour > 1 ? 's' : ''} corrigée${tour > 1 ? 's' : ''}.${reussi ? '' : ` Encore ${manque}.`}` : reussi ? '' : 'Corrige tes erreurs, et l’étape est validée.') : est ? `Si c’était aujourd’hui : ${phrase(est)}.` : revient1 ? `On te ${tour > 1 ? 'les' : 'la'} repose demain.` : plotF ? `Ton moniteur a freiné ${plotF} fois.` : out.freinable && !ex.extrait ? 'Ton moniteur n’a rien eu à faire.' : '';
  // un seul bouton plein, un seul chemin : reprendre ce qui est faux (cinq au plus), sinon la suite. Un rappel du jour ne se refait pas : ça revient demain.
  const nE = err && err.situations ? err.situations.length : reste, doux = ['rappel', 'retour', 'sues'].includes(ex.genre) && !ex.trame;
  const plein = test && !out.valide && cr ? ['xVoir', 'Voir le cours'] : bilan && reussi ? ['xSuiv', 'Continuer'] : err && !test && !doux ? ['xAgain', nE < reste ? `Reprendre ${nE} questions` : reste > 1 ? `Refaire mes ${reste} erreurs` : 'Refaire mon erreur'] : route ? ['xSuiv', 'Continuer'] : !questions && !bien ? ['xTout', 'Recommencer'] : ['xDone', 'Continuer'];
  const L2 = relues(out.lignes, ex.cours), ko = L2.filter(l => !l.ok), jus = L2.filter(l => l.ok), voirC = cr && plein[0] !== 'xVoir' && !reussi;
  c.innerHTML = corps(`${scoreHTML(enTour ? tour : juste, enTour ? out.lignes.length : sur, mot, { id: 'xrN', etoiles: blanc || questions || !n ? '' : `<div class="xr-et" id="xrE">${starsHtml(out.score)}</div>` })}${note ? `<p class="note">${note}</p>` : ''}
    <button class="btn" id="${plein[0]}">${plein[1]}</button>
    <div class="cmds">${cmd('Relire', ICO.liste, { attr: 'data-lis="tout" aria-label="Relire mes réponses"' })}${voirC ? cmd('Le cours', ICO.film, { attr: 'id="xVoir"' }) : ''}${blanc || test || ex.extrait || (questions && !reussi) || (plein[0] === 'xAgain' && !questions) || plein[0] === 'xTout' ? '' : cmd('Tout refaire', ICO.refaire, { attr: 'id="xTout"' })}</div>`);
  if (questions && !blanc) posePerles(c, oks, { ms: vite ? 0 : pas, deja: ex.trame ? ex.trame.ok : null, sonne: (ok, k) => { if (ok) Sound.gamme(k); } });
  else poseJauge(c, juste / sur, { de: 0, ms: msR, barre: blanc ? { a: vise / sur, n: vise } : null, zone: est ? [est.bas / 40, est.haut / 40] : null });
  lierLecture(c, { ko, ok: jus });
  if ($('#xVoir')) $('#xVoir').addEventListener('click', () => show('fiche', { arg: cr.id }), { once: true });
  if ($('#xSuiv')) $('#xSuiv').addEventListener('click', () => { haptic(); show('parcours'); }, { once: true });
  requestAnimationFrame(() => { c.classList.add('on'); auDessus(c); compte($('#xrN'), enTour ? tour : juste, vite ? 0 : msR, 0); if ($('#xrE')) etoiles($('#xrE'), n); });
  const entier = ex.extrait ? EXOS.find(e => e.id === ex.id) || ex : ex;
  if ($('#xAgain')) $('#xAgain').addEventListener('click', () => { haptic(); if (Engine.xfade) Engine.xfade(480); curEx = err; start(err); }, { once: true });
  if ($('#xTout')) $('#xTout').addEventListener('click', () => { haptic(); if (Engine.xfade) Engine.xfade(480); start(entier); }, { once: true });
  if ($('#xDone')) $('#xDone').addEventListener('click', () => { haptic(); rentre(); }, { once: true });
  if (!questions || blanc) Sound.ui(reussi ? 'ok' : 'tick');
}
/* fini ou quitté : un défi ramène à la liste des défis, sans refaire « Plus » puis « Défis 3D » (Fatou) */
const rentre = () => { const d = curEx && DEFIS.includes(curEx.meca) && ['entrainer', 'exos', 'examen'].includes(retourX); show(retourX); if (d) setTimeout(() => { if (currentScreen() === 'entrainer') document.dispatchEvent(new Event('pb:defis')); }, 480); };
const X0cache = () => { const pg = $('#xProg'); if (pg) pg.hidden = true; if ($('#xPas')) $('#xPas').hidden = true; const e = $('#xCombo'); if (e) e.classList.remove('on'); };
function stopRun() { taire(); if (Engine && Engine.current === 'monde' && $('#s-exo').classList.contains('fin')) Engine.world('sim'); if (Engine && Engine.hidden) Engine.hidden(false); if (Engine && Engine.scenePlot) Engine.scenePlot(false); { const se = $('#s-exo'); if (se) se.classList.remove('qcm', 'fin', 'conduite', 'enq', 'route'); if (Engine && Engine.tiens) Engine.tiens(false); } { const e = $('#xCombo'); if (e) e.classList.remove('on'); } { const pg = $('#xProg'); if (pg) { pg.hidden = true; pg.innerHTML = ''; } } if (Engine && Engine.hiRes) Engine.hiRes(false); dash(false, true); const v3 = $('#v-exo'); if (v3 && (v3.style.bottom || v3.style.top)) { v3.style.bottom = v3.style.top = ''; syncRegion(); } { const z = $('#xZoom'); if (z) z.classList.remove('on'); const t = $('#s-exo .xtitle'); if (t) t.classList.remove('obs'); } if (X) X.stop(); X = null; if (SIM) { SIM.slow(1, 0); SIM.guide(0); SIM.setPick([]); SIM.setAnchors([]); } $$('#s-exo .xmks').forEach(e => e.remove()); Labels.clear(); }

document.addEventListener('click', e => { const b = e.target.closest('[data-exo]'); if (!b) return; haptic(); Sound.ui('tap'); runExo(b.dataset.exo, currentScreen(), { test: b.dataset.test !== undefined }); });

export function setupExos() {
  // la liste des exercices vit dans l'onglet « S'entraîner » (screens.js) ; « exos » y mène toujours, côté conduite
  register('exo', { world: 'sim', amb: null, noTab: true, tab: 'entrainer', region: () => $('#v-exo'), enter(prev, o) { if (o && o.arg) runExo(o.arg); }, leave() { stopRun(); vers(1); Sound.ambience(null); } });
  $('#xQuit').addEventListener('click', () => {
    haptic(); const ex = curEx, faits = X && X.live() ? X.faits || 0 : 0, n = ex && (ex.situations || []).length, part = () => { stopRun(); rentre(); };
    // un examen blanc ne se met pas en pause, comme le jour J : on le dit avant de tout perdre
    if (ex && ex.mode === 'blanc' && faits > 0) {
      openSheet(`${tete('Quitter l’examen ?', 'Il ne se met pas en pause : ton score sera perdu.')}<button class="btn" data-close>Continuer l’examen</button><button class="lien rouge" id="xPart" data-close>Quitter</button>`, sh => { $('#xPart', sh).addEventListener('click', part); });
      return;
    }
    if (faits > 0) document.dispatchEvent(new Event('pb:quitte'));   // on ne fête pas quelqu'un qui s'en va en route
    // l'accueil, « Cours », « S'entraîner » et la fiche portent déjà « Reprendre la pratique » : un message de plus cacherait leurs boutons pour redire la même chose
    if (ex && ex.meca === 'examen' && !ex.extrait && faits > 0 && faits < n && !['salle', 'parcours', 'entrainer', 'examen', 'exos', 'fiche'].includes(retourX)) { const id = ex.id, r = retourX, test = ex.mode === 'test';
      toast(`Ta place est gardée : question ${faits + 1} sur ${n}`, 6500, { bas: true, suit: 1, bouton: 'Continuer', fn: () => runExo(id, r, { direct: true, test }) }); }
    // un cours quitté en route : l'accueil propose de le reprendre
    if (ex && ex.meca === 'trajet' && faits > 0 && faits < ex.etapes.length) { saveCourse(ex.cours, { scene: 1 }); toast('Ta place est gardée sur la route', 2600); }
    part();
  });
  const pv = () => { const b = $('#xVoix'); b.innerHTML = Voice.on ? HP : MUET; b.setAttribute('aria-label', Voice.on ? 'Couper la voix' : 'Activer la voix'); };
  pv(); document.addEventListener('pb:voix', pv);
  $('#xVoix').addEventListener('click', () => { haptic(); Voice.setOn(!Voice.on); if (!Voice.on) taire(); toast(Voice.on ? 'La voix lit les questions' : 'Voix coupée'); });
}
export const Exos = { run: runExo, liste: runListe, list: () => EXOS };

/* pour les tests automatisés de fluidité */
if (typeof window !== 'undefined' && window.__expose) window.__exo = { Engine, SIM, mesure, carteQ, verdict, explique, modeOf, run: runExo, ex: exoDe, stage: (sc, T = 0) => stageScene(SIM, sc, T) };
