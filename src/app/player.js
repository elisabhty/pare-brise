/* Lecteur de cours générique : lit n'importe quel cours JSON, scène par scène. */
import { $, $$, esc, fr, wait, fmt, haptic, store, ordreChoix, discret, fantome, arrondi, resteTxt } from './util.js';
import { has3D, Engine, R, SIM } from './world.js';
import { sign } from './signs.js';
import { course, courseNumber, COURSES, EXOS } from './content.js';
import { souligne } from './lexique.js';
import { coupe } from './planning.js';
import { saveCourse, courseState } from './progress.js';
import { Voice, splitSentences, estimate, sayTimed, allureVoix } from './voice.js';
import { base, SOUFFLE, LENT, avant, apres, dit, duree as dureeScene } from './rythme.js';
import { Sound } from './sound.js';
import { Labels } from './labels.js';
import { TYPES, ov, isQuestion, View, Live, camOf, paintDash, Frame, sceneBeat, ouvrePlans, debutPlan } from './scenes.js';
import { heure, arrete, repart, saute, regle } from './horloge.js';
import { Illu } from './illu.js';
import { actorInfo, signInfo } from './infos.js';
import { currentScreen, settled, toast as annonce } from './nav.js';
import { plot, react, line } from './mascot.js';
import { sceneImg, imgSrc } from './images.js';
import { cmd, poseJauge, trace, surBord, COCHE } from './nu.js';
import { borneFinie } from './parcours3d.js';
import { chemin } from './parcours.js';
import { deuxTemps } from './chemin.js';
import { ICO } from './icones.js';

let onSerie = () => {}, onHome = () => {};
export const setPlayerLinks = (serieFn, homeFn) => { onSerie = serieFn; onHome = homeFn; };

/* deux durées pour une phrase : sEst, celle de la scène (l'heure de la leçon, sur laquelle les scènes sont réglées) ; dit(), la vraie, à l'allure de la voix */
const sEst = s => base(s) + SOUFFLE;
/* les respirations d'une phrase : après une virgule, un point-virgule ou deux-points, sinon avant un mot de liaison */
export function couper(s, max = 74) {
  if (s.length <= max + 6) return [s];
  let P = s.replace(/([,;:»]) (?=\S)/g, '$1\u0001').split('\u0001').flatMap(p => {
    if (p.length <= max + 6) return [p];
    const m = p.length / 2, c = []; p.replace(/ (?=(?:et|ou|mais|donc|car|qui|que|quand|si|pour|dans|avec|sans|avant|après|même|sur|en|à|de) )/g, (x, at) => { c.push(at); return x; });
    const at = c.sort((a, b) => Math.abs(a - m) - Math.abs(b - m))[0]; return at > 20 && at < p.length - 16 ? [p.slice(0, at), p.slice(at + 1)] : [p];
  });
  const L = []; for (const p of P) { const d = L[L.length - 1]; if (d && (d + ' ' + p).length <= max) L[L.length - 1] = d + ' ' + p; else L.push(p); }
  if (L.length > 1 && L[L.length - 1].length < 22) { const q = L.pop(), d = L[L.length - 1] + ' ' + q;
    if (d.length <= max + 6) L[L.length - 1] = d; else { const m = d.length / 2; let at = -1; for (let i = 20; i < d.length - 20; i++) if (d[i] === ' ' && !/[?!:;»]/.test(d[i + 1]) && (at < 0 || Math.abs(i - m) < Math.abs(at - m))) at = i; L.splice(L.length - 1, 1, d.slice(0, at), d.slice(at + 1)); } }
  return L;
}
/* dans un sous-titre, les nombres à retenir ressortent (150 mètres, 50 km/h, 3 points) */
const nombres = h => h.replace(/-à-/g, '\u2011à\u2011').replace(/(\d[\d,\u00a0]*(?:\u00a0?[%€]|\u00a0(?:km\/h|mètres?|m|km|euros?|points?|secondes?|ans|mois|heures?|minutes?)))(?![\wà-ÿ])/g, '<b class="nb">$1</b>');
const est = sc => dureeScene(sc, allureVoix());
export const notes = () => store.get('notes', []);
const inSim = () => has3D && SIM && Engine.current === 'sim' && !!Live.sc && !Player.imgKey;

export const Player = {
  c: null, scenes: [], i: 0, tok: 0, sceneTok: 0, playing: false, t0: 0, started: false, answered: -1,
  k: 0, kT0: 0, sceneT0: 0, entered: -1, frozen: false, mode: null, info: null,
  /* quiet : la séance va démarrer tout de suite (start) ; la scène ne se construit qu'une fois */
  load(id, startAt = 0, quiet = false) {
    const c = course(id); if (!c) return;
    this.tok++; this.sceneTok++; Voice.stop();
    this.c = c; this.scenes = c.scenes.map(s => Object.assign({}, s, { sents: splitSentences(s.dire || '') }));
    this.i = Math.max(0, Math.min(this.scenes.length - 1, startAt)); this.started = false; this.answered = -1; this.ordresQuiz = {};
    { const st = courseState(c.id); this.q0 = this.i ? (st.scene === this.i && st.reste) || null : arrondi(this.scenes.reduce((a, s) => a + dureeScene(s, Voice.pose), 0)); }
    this.clearImg();
    this.entered = -1; this.frozen = false; this.mode = null; $('#s-cours').classList.remove('explore', 'ralenti');
    $('#cTitle').textContent = c.titre; $('#cTitle').style.fontSize = '';
    $('#endcard').hidden = true; this.fete(false);
    this.renderChapters(); this.renderText();
    if (!quiet) { this.enterScene(this.i); this.setPlaying(false); }
  },
  /* début de séance (fiche, accueil, planning) : la scène se construit sous le rideau, la voix attend que l'image soit à l'écran */
  start(at, k) { const gate = settled(); if (k > 0) this.goTo(at, k, gate); else this.play(gate); },
  /* (mesuré quand l'écran est visible : au chargement, la barre n'a pas encore de largeur ; la boucle d'affichage y revient) */
  fitTitle() { const t = $('#cTitle'); if (this.titleFit || !t || !t.clientWidth) return; const txt = document.createRange(); txt.selectNodeContents(t); const trop = () => txt.getBoundingClientRect().width > t.getBoundingClientRect().width + 0.01; let f = 17; t.style.fontSize = ''; while (trop() && f > 12) { f -= 0.5; t.style.fontSize = f + 'px'; } if (f < 17) t.style.fontSize = (f - 0.5) + 'px'; this.titleFit = true; },   // une marge : les largeurs sont arrondies
  total() { return this.scenes.reduce((a, s) => a + est(s), 0); },
  cum() { let t = 0; for (let k = 0; k < this.i; k++) t += est(this.scenes[k]); return t; },
  renderChapters() {
    const ch = this.c.chapitres || ['Cours'];
    $('#chapters').innerHTML = ch.map((n, k) => { const d = this.scenes.filter(s => (s.ch || 0) === k).reduce((a, s) => a + est(s), 0); return `<li><button class="rang" data-ch="${k}"><i class="rg-n num">${k + 1}</i><b>${esc(n)}</b><span class="num">${fmt(d)}</span></button></li>`; }).join('');
    $$('#chapters button').forEach(b => b.addEventListener('click', () => { Voice.unlock(); Sound.ui('tap'); this.go(this.scenes.findIndex(s => (s.ch || 0) === +b.dataset.ch), true); }));
    // la barre de lecture, c'est le bord du tableau de bord : un point par chapitre
    const total = this.total(); let acc = 0, html = '';
    this.scenes.forEach((s, k) => { if (k > 0 && (s.ch || 0) !== (this.scenes[k - 1].ch || 0)) html += `<i class="tick" style="left:${(acc / total * 100).toFixed(2)}%;--y:${surBord(acc / total)}px"></i>`; acc += est(s); });
    $('#track').innerHTML = html + '<span class="marks" id="trackMarks"></span>';
    this.renderMarks();
  },
  /* les passages retenus, en petites étoiles sur la barre */
  renderMarks() {
    const m = $('#trackMarks'); if (!m || !this.c) return;
    const total = this.total(); const at = i => this.scenes.slice(0, i).reduce((a, s) => a + est(s), 0);
    m.innerHTML = notes().filter(n => n.c === this.c.id && n.i < this.scenes.length).map(n => `<i style="left:${(at(n.i) / total * 100).toFixed(2)}%;--y:${surBord(at(n.i) / total)}px"></i>`).join('');
  },
  enterScene(i) {
    const sc = this.scenes[i];
    const tok = ++this.sceneTok;
    // d'une scène à l'autre, un fondu enchaîné : jamais de coupure sèche, et la construction du décor suivant ne se voit pas
    // une scène en image (cours hors route) : l'image elle-même fond sur la suivante, la 3D n'a pas besoin de son fondu
    const img = sceneImg(this.c, i, sc);
    if (has3D && this.entered >= 0 && currentScreen() === 'cours' && Engine.xfade && !this.imgKey) Engine.xfade();
    ov.clear(); Labels.clear(); this.closeInfo(false);
    if (this.mode === 'explore') { this.mode = null; $('#s-cours').classList.remove('explore'); if (R && R.explore) R.explore(false); }
    Live.sc = null; Live.actors = [];
    this.entered = i; this.frozen = false; this.k = 0; repart(); this.sceneT0 = this.kT0 = heure(); this.deb = 0; Voice.pos = -1;
    const chs = this.c.chapitres || ['Cours'];
    $('#cChap').textContent = `Cours ${courseNumber(this.c)} · chapitre ${(sc.ch || 0) + 1} sur ${chs.length}`;
    // le titre du cours tient toujours en entier dans la barre : il rétrécit un peu plutôt que de finir par « … »
    this.titleFit = false; this.fitTitle();
    $$('#chapters li').forEach((li, k) => { li.classList.toggle('cur', k === (sc.ch || 0)); }); this.peintVus();
    this.caption(sc, -1);
    $('#quiz').hidden = true;
    this.answered = -1;
    const ctx = { live: () => tok === this.sceneTok && currentScreen() === 'cours', phrase: () => this.k, joue: () => this.playing };
    this.ctx = ctx;
    const T = TYPES[sc.type];
    ouvrePlans();
    if (T) T.enter(sc, ctx);
    Illu.mount(sc);
    Frame.set(has3D && (sc.decor || sc.type === 'famille' || sc.type === 'panneaux'));
    this.setImg(img, i);
    if (isQuestion(sc)) this.showQuiz(sc);
    // en pause, l'écran montre tout (la liste entière, les étiquettes, l'illustration) ; en lecture, il se construit avec la voix
    if (!this.playing) setTimeout(() => { if (tok === this.sceneTok && !this.playing) try { sceneBeat(sc, 999, ctx, 0); } catch (e) {} }, 0);
    const dejaVu = courseState(this.c.id), kp = coupe(this.c);
    if (kp && i === kp && this.playing && !dejaVu.done && (dejaVu.vus || []).filter(x => x < kp).length >= kp * 0.8 && (dejaVu.scene || 0) < kp) annonce('Première partie finie. Tu peux t’arrêter là : ta place est gardée.', 6000, { bas: true });
    saveCourse(this.c.id, { scene: i });
    this.paintRail(); this.paintText();
  },
  /* L'image de la scène : fondu enchaîné d'une image à l'autre, zoom lent (Ken Burns) ; pendant qu'elle couvre tout,
     la 3D ne se dessine plus (batterie). La suivante est préchargée pour que le fondu parte tout de suite. */
  imgKey: null,
  setImg(key, i) {
    const host = $('#scImg'); if (!host) return;
    const nx = this.scenes[i + 1], nk = nx && sceneImg(this.c, i + 1, nx);
    if (nk) { const pre = new Image(); pre.src = imgSrc(nk); }
    $('#s-cours').classList.toggle('aimg', !!key); { const l = $('#labels'); if (l) l.classList.toggle('off', !!key); }
    if (key === this.imgKey) return;
    this.imgKey = key; clearTimeout(this.imgT);
    if (!key) {
      if (Engine.hidden) Engine.hidden(false);
      host.classList.remove('on');
      this.imgT = setTimeout(() => { if (!this.imgKey) host.innerHTML = ''; }, 700);
      return;
    }
    const im = new Image(); im.className = `sc-im${i % 2 ? ' b' : ''}`; im.alt = ''; im.decoding = 'async'; im.draggable = false; im.src = imgSrc(key);
    const show = () => {
      if (this.imgKey !== key) return;
      host.appendChild(im); host.classList.add('on');
      requestAnimationFrame(() => requestAnimationFrame(() => im.classList.add('on')));
      const vieilles = [...host.querySelectorAll('.sc-im')].filter(x => x !== im);
      this.imgT = setTimeout(() => { vieilles.forEach(x => x.remove()); if (this.imgKey === key && Engine.hidden) Engine.hidden(true); }, 700);
    };
    if (im.decode) im.decode().then(show, show); else im.onload = show;
  },
  clearImg() {
    clearTimeout(this.imgT); this.imgKey = null;
    const host = $('#scImg'); if (host) { host.classList.remove('on'); host.innerHTML = ''; }
    const s = $('#s-cours'); if (s) s.classList.remove('aimg'); { const l = $('#labels'); if (l) l.classList.remove('off'); }
    if (Engine.hidden) Engine.hidden(false);
  },
  /* sous-titres façon vidéo : une seule phrase à la fois, posée sur l'image */
  /* le sous-titre se remplit au rythme de la voix (durée estimée de la phrase) : on suit des yeux ce qu'on entend */
/* une phrase longue est coupée aux respirations : deux lignes au plus à l'écran, au moment où elles sont dites */
  caption(sc, k, car = 0, attend = false) {
    const n = sc.sents.length, s = sc.sents[Math.max(0, Math.min(k, n - 1))] || '', L = couper(s), T = sEst(s), fini = k >= n;
    this.seg = L.length > 1 && k >= 0 && !fini ? { L, T, i: 0, fins: L.map((_, i) => L.slice(0, i + 1).join(' ').length / s.length) } : null;
    let i = 0; if (this.seg) while (i < L.length - 1 && car / s.length >= this.seg.fins[i]) i++;   // on reprend au milieu d'une phrase : le bout de phrase qu'on entend
    if (this.seg) this.seg.i = i;
    this.sousTitre(fini ? L[L.length - 1] : L[i], T * (this.seg ? this.seg.fins[i] - (i ? this.seg.fins[i - 1] : 0) : 1), fini, attend || k < 0);
  },
  sousTitre(t, ms, fini, attend) { const el = $('#caption'); el.innerHTML = t ? `<span class="kar${fini ? ' done' : ''}" style="--kd:${Math.round(ms / allureVoix())}ms">${nombres(fr(t))}</span>` : ''; el.classList.toggle('wait', attend); el.classList.toggle('muet', !Voice.on); el.hidden = !t || !this.started; },
  tickSeg() {
    const g = this.seg; if (!g || !this.playing || this.sil) return; const e = (heure() - this.kT0) / g.T; let i = g.i; while (i < g.L.length - 1 && e >= g.fins[i]) i++;
    if (i !== g.i) { g.i = i; this.sousTitre(g.L[i], g.T * (g.fins[i] - g.fins[i - 1]), false, false); }
  },
  setPlaying(p) {
    this.playing = p;
    $('#s-cours').classList.toggle('enpause', !p);
    $('#cPlay').innerHTML = p ? '<svg viewBox="0 0 24 24" fill="currentColor"><rect x="5" y="4" width="5" height="16" rx="1.2"/><rect x="14" y="4" width="5" height="16" rx="1.2"/></svg>' : '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M7 4 L20 12 L7 20 Z"/></svg>';
    $('#cPlay').setAttribute('aria-label', p ? 'Pause' : 'Lecture');
    $('#playOver').hidden = p || this.started || !!this.mode || isQuestion(this.scenes[this.i]);
    $('#playOverTxt').textContent = this.started ? 'Reprendre' : 'Commencer';
  },
  /* Lecture : reprend là où l'on s'était arrêté (même scène, même phrase, la 3D repart), sinon démarre la scène */
  play(gate) {
    this.started = true; $('#endcard').hidden = true; this.fete(false); this.closeInfo(false);
    if (this.mode === 'explore') this.explore(false, false);
    const resume = this.frozen && this.entered === this.i && this.mode !== 'ralenti', p = resume ? this.ici() : null;
    this.mode = null; $('#s-cours').classList.remove('ralenti');
    this.setPlaying(true); const tok = ++this.tok;
    // on reprend au mot où l'on s'était arrêté, avec la même image : la voix recule d'un souffle, l'heure de la leçon l'attend
    let car = 0; if (p) { car = this.mot(p.k, p.car, 900); this.unfreeze(this.vraie(p.k) * (p.car - car) / this.long(p.k)); } else this.enterScene(this.i);
    const go = () => { if (tok !== this.tok) return; if (gate) { repart(); this.sceneT0 = this.kT0 = heure(); } this.run(tok, p ? p.k : 0, car, !!p); };
    if (gate) gate.then(go); else go();
  },
  pause() { this.tok++; Voice.stop(); Sound.duck(false); this.setPlaying(false); this.freeze(); },
  /* une vraie pause : la scène 3D s'arrête aussi */
  freeze() {
    this.sil = null; regle(1); arrete(); if (this.frozen || !has3D) { this.frozen = true; return; }
    this.frozen = true;
    if (Engine.current === 'sim' && SIM) SIM.slow(0, 280); else if (R && R.setSpeed) { this.kmh0 = R.kmh; R.setSpeed(0, 14); }
  },
  unfreeze(dans = 0) {
    if (!this.frozen) return; this.frozen = false; repart(dans); if (!has3D) return;
    if (Engine.current === 'sim' && SIM) SIM.slow(1, 280); else if (R && R.setSpeed && this.kmh0) R.setSpeed(this.kmh0);
  },
  /* où en est la voix : la scène, la phrase, la lettre */
  long(k, i = this.i) { return Math.max(1, (this.scenes[i].sents[k] || '').length); },
  duree(k, i = this.i) { return sEst(this.scenes[i].sents[k] || ''); },
  vraie(k, i = this.i) { return dit(this.scenes[i].sents[k], allureVoix()); },
  ici() {
    const S = this.scenes[this.i].sents, n = S.length; if (this.k >= n) return { i: this.i, k: n - 1, car: this.long(n - 1) };
    const k = Math.max(0, this.k), t = (heure() - this.kT0) / this.duree(k), car = Voice.pos >= 0 && Voice.on ? this.deb + Voice.pos : t * this.long(k);
    return { i: this.i, k, car: Math.max(0, Math.min(this.long(k), Math.round(car))) };
  },
  /* un bon endroit pour reprendre la parole, autour de cette lettre : le début d'un bout de phrase s'il y en a un tout près, sinon un mot */
  mot(k, car, avant = 1300, apres = 0, i = this.i) {
    const s = this.scenes[i].sents[k] || '', ms = this.vraie(k, i) / this.long(k, i); let b = -1;
    s.replace(/(^|[,;:»] )(?=\S)/g, (x, y, at) => { const d = at + x.length; if (d <= car + apres / ms && d >= car - avant / ms && (b < 0 || Math.abs(d - car) < Math.abs(b - car))) b = d; return x; });
    if (b >= 0) return b; const m = s.lastIndexOf(' ', Math.max(0, Math.min(s.length - 2, Math.round(car - 250 / ms)))); return m < 0 ? 0 : m + 1;
  },
  /* « d » millisecondes plus tôt (d < 0) ou plus tard, d'une scène à l'autre s'il le faut */
  decale(d) {
    if (!this.c || this.mode === 'explore') return; if (!this.started) return this.play();
    // 5 secondes de voix : les silences entre deux situations ne comptent pas, on réentend vraiment ce qu'on a manqué
    let { i, k, car } = this.ici(), t = car / this.long(k) * this.vraie(k) + d;
    while (t < 0) { if (k > 0) k--; else if (i > 0) k = this.scenes[--i].sents.length - 1; else { t = 0; break; } t += this.vraie(k, i); }
    while (t >= this.vraie(k, i)) { t -= this.vraie(k, i); if (k + 1 < this.scenes[i].sents.length) k++; else if (i + 1 < this.scenes.length) { i++; k = 0; } else return this.finish(); }
    car = t / this.vraie(k, i) * this.long(k, i);
    return this.goTo(i, k, null, this.mot(k, car, d < 0 ? 1800 : 900, d < 0 ? 300 : 1300, i), this.playing);
  },
  /* aller à un instant précis (texte du cours, 5 secondes plus tôt) : la scène est rejouée en un éclair jusque-là, l'image dit donc la même chose que la voix */
  async goTo(i, k = 0, gate, car = 0, joue = true) {
    this.q0 = null; this.tok++; Voice.stop(); Sound.duck(false); $('#endcard').hidden = true; this.fete(false); this.started = true; this.closeInfo(false);
    if (this.mode === 'explore') this.explore(false, false);
    this.mode = null; $('#s-cours').classList.remove('ralenti'); this.frozen = false; this.sil = null; regle(allureVoix());
    this.i = Math.max(0, Math.min(this.scenes.length - 1, i)); const tok = ++this.tok, sc = this.scenes[this.i], kk = Math.max(0, Math.min(k, sc.sents.length - 1)), c0 = Math.max(0, Math.min(car, this.long(kk) - 1));
    this.setPlaying(true);
    if (kk || c0) {
      if (has3D && Engine.tient) { if (Engine.xfade) Engine.xfade(380); Engine.tient(true); }
      try {
        fantome.non = true; this.enterScene(this.i); arrete(); const d = debutPlan(sc, kk + c0 / this.long(kk));
        for (let q = d; q <= kk; q++) { this.k = q; this.kT0 = heure(); const T = this.duree(q); sceneBeat(sc, q, this.ctx, T); await this.eclair(q < kk ? T : T * c0 / this.long(kk)); }
        this.sceneT0 = this.kT0 - sc.sents.slice(0, kk).reduce((a, x) => a + sEst(x), 0);
      } finally { fantome.non = false; if (has3D && Engine.tient) Engine.tient(false); }
      if (tok !== this.tok) return; repart();
    } else this.enterScene(this.i);
    if (!joue) { this.deb = c0; this.caption(sc, kk, c0); this.paintText(); this.setPlaying(false); this.freeze(); return; }
    const go = () => { if (tok === this.tok) this.run(tok, kk, c0, !!(kk || c0)); }; if (gate) gate.then(go); else go();
  },
  /* « ms » de leçon jouées d'un coup, sans les dessiner */
  async eclair(ms) { for (let t = 0; t < ms; t += 50) { const p = Math.min(50, ms - t); saute(p); if (has3D && Engine.avance) Engine.avance(p / 1000); for (let j = 0; j < 8; j++) await null; } },
  go(i, autoplay = this.playing) {
    this.q0 = null; this.tok++; Voice.stop(); this.frozen = false; this.sil = null;
    this.i = Math.max(0, Math.min(this.scenes.length - 1, i));
    $('#endcard').hidden = true; this.fete(false);
    if (autoplay) this.play(); else { this.enterScene(this.i); this.setPlaying(false); }
  },
  /* un silence de « ms » : la scène passe au ralenti et la barre avance (« sil ») */
  async silence(ms, ouvre = false) { this.sil = { t0: performance.now(), ms, ouvre }; await wait(ms); },
  /* la fin d'une situation : la voix se tait, l'image reste, au ralenti. Une voiture qui tourne ou qui dépasse finit d'abord sa manœuvre : l'image ne la coupe jamais au milieu. */
  async repos(ms, live) {
    this.sil = { t0: performance.now(), ms, ouvre: false }; const t0 = this.sil.t0, bouge = () => inSim() && SIM.manoeuvre && SIM.manoeuvre();
    let tourne = 0; while (bouge() && performance.now() - t0 < ms + 1500) { tourne = 600; await wait(60); if (!live()) return; }
    regle(LENT, 900); await wait(Math.max(tourne, ms - (performance.now() - t0)));   // après une manœuvre, on voit encore où la voiture est arrivée
  },
  /* « suite » : l'image est déjà à cet instant (reprise, retour en arrière), seule la voix repart */
  async run(tok, from = 0, car = 0, suite = false) {
    const sc = this.scenes[this.i], n = sc.sents.length;
    const live = () => tok === this.tok;
    for (let k = from; k < n; k++) {
      if (!live()) return;
      const s = sc.sents[k], c0 = k === from ? car : 0; this.k = k; this.deb = c0; Voice.pos = -1;
      if (!(suite && k === from)) {
        const av = avant(sc, k); if (av) regle(LENT);
        this.kT0 = heure(); if (this.ctx) sceneBeat(sc, k, this.ctx, sEst(s));
        // la situation change : on regarde d'abord, la voix vient après
        if (av) { this.paintText(); this.caption(sc, k, 0, true); await this.silence(av, true); if (!live()) return; this.kT0 = heure(); }
      }
      this.sil = null; regle(allureVoix(), 800);
      this.paintText(); this.caption(sc, k, c0);
      Sound.duck(true); await sayTimed(s.slice(c0), live); Sound.duck(false);
      if (!live()) return;
      if (k === n - 1) break;
      // la situation est dite : la voix se tait, l'image reste, au ralenti
      const ap = apres(sc, k, allureVoix()); if (ap) await this.repos(ap, live); else await wait(SOUFFLE / allureVoix());
    }
    if (!live()) return;
    this.k = n; this.caption(sc, n);
    if (this.ctx) sceneBeat(sc, 999, this.ctx, 0);
    if (isQuestion(sc)) return;
    await this.repos(apres(sc, n - 1, allureVoix()), live);
    if (live()) this.next();
  },
  next() { this.voit(this.i); if (this.i >= this.scenes.length - 1) return this.finish(); this.i++; this.play(); },
  /* les scènes regardées jusqu'au bout : les chapitres se cochent, et la fin dit ce qu'on a sauté */
  voit(i) { const v = new Set(courseState(this.c.id).vus || []); if (v.has(i)) return; v.add(i); saveCourse(this.c.id, { vus: [...v] }); this.peintVus(); },
  chapitresVus() { const v = new Set(courseState(this.c.id).vus || []); return (this.c.chapitres || ['Cours']).map((_, k) => { const S = this.scenes.map((s, i) => [s, i]).filter(([s]) => (s.ch || 0) === k), n = S.filter(([, i]) => v.has(i)).length; return S.length ? n / S.length : 1; }); },
  peintVus() { const V = this.chapitresVus(); $$('#chapters li').forEach((li, k) => { const ok = V[k] >= 0.99; li.classList.toggle('seen', ok); const n = $('.rg-n', li); if (n) n.innerHTML = ok ? `${COCHE}<span class="vo">Vu</span>` : String(k + 1); }); },
  showQuiz(sc) {
    const q = $('#quiz'); q.hidden = false;
    // choix mélangés à l'affichage, ordre figé pour ce cours : lettre = position, data-k = index du contenu (sc.bonne inchangé)
    const ordre = this.ordresQuiz[this.i] || (this.ordresQuiz[this.i] = ordreChoix((sc.type === 'touche' ? sc.panneaux : sc.choix).length));
    const opts = sc.type === 'touche'
      ? `<div class="qopts">${ordre.map((k, pos) => `<button class="qopt" data-k="${k}">${sign(sc.panneaux[k])}<span>${'ABCD'[pos]}</span></button>`).join('')}</div>`
      : `<div class="qopts text">${ordre.map((k, pos) => `<button class="qopt txt" data-k="${k}"><i>${'ABCD'[pos]}</i><span>${esc(sc.choix[k])}</span></button>`).join('')}</div>`;
    q.innerHTML = `<span class="eyebrow">${sc.type === 'touche' ? 'Touche le panneau, ou réponds ici' : 'Réponds ici'}</span><h4>${esc(sc.question)}</h4>${opts}<div class="qfb" id="qfb" hidden></div><div class="qact" id="qact" hidden></div>`;
    $$('.qopt', q).forEach(b => b.addEventListener('click', () => this.answer(+b.dataset.k)));
  },
  answer(k) {
    const sc = this.scenes[this.i];
    if (!isQuestion(sc) || this.answered === this.i) return;
    this.answered = this.i; this.tok++; Voice.stop();
    const ok = k === sc.bonne;
    haptic(ok ? 'ok' : 'ko'); Sound.ui(ok ? 'ok' : 'ko');
    if (sc.type === 'touche') { R.flash(k, ok); if (!ok) setTimeout(() => R.flash(sc.bonne, true), 500); }
    $('#tapHint').hidden = true;
    $$('.qopt').forEach(b => { const j = +b.dataset.k; b.disabled = true; if (j === sc.bonne) b.classList.add('good'); else if (j === k) b.classList.add('bad'); });
    const msg = ok ? sc.bien : sc.mal;
    $('#qfb').hidden = false; $('#qfb').innerHTML = `<div class="fbrow">${plot({ size: 62, pose: ok ? 'pouce' : 'decu' })}<div><b>${line(ok)}</b> ${esc(msg || '')}</div></div>`;
    react($('#qfb'), ok);
    $('#verdictBox').innerHTML = `<div class="verdict"><b class="d" style="color:${ok ? 'var(--vert)' : 'var(--rouge-t)'}">${ok ? 'Exact' : 'Raté'}</b><span>${esc(msg || '')}</span></div>`;
    setTimeout(() => { const v = $('#verdictBox .verdict'); if (v) { v.style.transition = 'opacity .5s'; v.style.opacity = '0'; } }, 2600);
    const act = $('#qact'); act.hidden = false;
    const canBack = !ok && Number.isInteger(sc.revoir);
    act.innerHTML = canBack ? `<button class="btn sm" id="qBack">Revoir le passage</button><button class="btn ghost sm" id="qGo">Continuer</button>` : `<button class="btn sm" id="qGo">Continuer le film</button>`;
    $('#qGo').addEventListener('click', () => { Voice.unlock(); this.next(); });
    if (canBack) $('#qBack').addEventListener('click', () => { Voice.unlock(); this.i = sc.revoir; this.play(); });
    Voice.say(msg || '');
    this.setPlaying(false); $('#playOver').hidden = true;
    $('#quiz').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  },
  finish() {
    this.sil = null; regle(1, 900);
    this.tok++; this.closeInfo(false); if (this.mode === 'explore') this.explore(false, false); this.mode = null; this.frozen = false; this.entered = -1; this.setPlaying(false); $('#playOver').hidden = true;
    const c = this.c;
    saveCourse(c.id, { done: true, scene: 0 });
    this.peintVus(); const V = this.chapitresVus(), saute = V.map((x, k) => (x < 0.5 ? k : -1)).filter(k => k >= 0);   // ce qu'il a passé : on le lui propose, sans bloquer
    R.drive(70); ov.clear(); Labels.clear();
    const pr = EXOS.find(x => x.id === 'p-' + c.id), l = chemin().L.find(x => x.id === c.id);
    const e = $('#endcard'); e.hidden = false; this.fete(true);
    // la vidéo est faite, la pratique attend : les deux temps le montrent, et le bouton y va
    e.innerHTML = `<p class="sur">Cours ${courseNumber(c)} · ${esc(c.titre)}</p><h1 class="titre">Vidéo terminée</h1>${pr ? deuxTemps(['Vidéo', 'Pratique'], l, ['', l.deux ? '' : `${pr.situations.length} questions`]) : ''}
      ${pr ? `<button class="btn" id="endSerie">${l.deux || l.refaire ? 'Refaire la pratique' : 'Faire la pratique'}</button>` : ''}<div class="cmds">${saute.length && saute.length < V.length ? cmd(saute.length > 1 ? 'Chapitres sautés' : 'Chapitre sauté', ICO.liste, { attr: 'id="endNext"', n: saute.length }) : cmd('Revoir', ICO.refaire, { attr: 'id="endNext"' })}${cmd('À retenir', ICO.memo, { attr: 'id="endHome"' })}${cmd('Plus tard', ICO.test, { attr: 'data-go="parcours"' })}</div>`; poseJauge(e, 1, { de: 1 }); e.classList.add('pleine');   // la vidéo est finie : la jauge reste pleine
    if (pr) $('#endSerie').addEventListener('click', () => onSerie(pr.id, this.retour));
    $$('[data-temps]', e).forEach(b => b.addEventListener('click', () => { if (b.dataset.temps === '2') onSerie(pr.id, this.retour); else { Voice.unlock(); this.load(c.id); this.play(); } }));
    $('#endNext').addEventListener('click', () => { Voice.unlock(); if (saute.length && saute.length < V.length) this.go(this.scenes.findIndex(s => (s.ch || 0) === saute[0]), true); else { this.load(c.id); this.play(); } });
    $('#endHome').addEventListener('click', () => onHome(c.id, this.retour));
    e.scrollTop = 0; $('#caption').hidden = true; if (!has3D) Sound.ui('ok');
  },
  /* la fin d'une leçon : la voiture arrive à la borne de ce cours, sur la route des 35, et la borne devient verte */
  fete(on) {
    if (this.enFete === on || (!on && !this.enFete)) return; this.enFete = on; $('#s-cours').classList.toggle('finie', on);
    if (!has3D) return; if (Engine.xfade) Engine.xfade(620); if (!on) { if (Engine.current === 'monde') Engine.world('route'); return; }
    Engine.world('monde'); Frame.apply(); requestAnimationFrame(() => Frame.apply());
    borneFinie(this.c.id).then(() => { if (this.enFete) { haptic('ok'); Sound.ui('ok'); } });
  },
  /* ---------- le texte du cours : toutes les phrases, la phrase dite en surbrillance, toucher pour y aller ---------- */
  renderText() {
    const ns = notes().filter(n => n.c === this.c.id);
    $('#txtList').innerHTML = this.scenes.map((sc, i) => `<li class="tx-sc" data-i="${i}"><div class="tx-h"><span>${esc(sc.eyebrow || (this.c.chapitres || [])[sc.ch || 0] || '')}</span><b>${esc(sc.titre || '')}</b>${ns.some(n => n.i === i) ? '<i class="tx-star" aria-label="Passage retenu">★</i>' : ''}</div><p>${sc.sents.map((x, k) => `<button class="tx-s" data-i="${i}" data-k="${k}">${fr(x)}</button>`).join(' ')}</p></li>`).join('');
    $$('#txtList .tx-sc p').forEach(souligne);
    this.txtAt = null; this.paintText();
  },
  paintText() {
    const key = this.i + ':' + this.k; if (this.txtAt === key) return; this.txtAt = key;
    $$('#txtList .tx-s.now, #txtList .tx-sc.cur').forEach(e => e.classList.remove('now', 'cur'));
    const li = $(`#txtList .tx-sc[data-i="${this.i}"]`); if (!li) return; li.classList.add('cur');
    const b = $(`.tx-s[data-k="${Math.min(this.k, this.scenes[this.i].sents.length - 1)}"]`, li); if (b) b.classList.add('now');
    const sh = $('#txtSheet'); if (sh && sh.classList.contains('on') && b) b.scrollIntoView({ block: 'center', behavior: 'smooth' });
  },
  notesHTML() {
    const ns = notes().filter(n => n.c === this.c.id && n.i < this.scenes.length).sort((a, b) => a.i - b.i);
    if (!ns.length) return '';
    return `<div class="end-notes"><span class="eyebrow">Tes passages retenus</span><ul>${ns.map(n => `<li><button data-note="${n.i}" data-k="${n.k || 0}"><i>★</i><div><b>${esc(n.t)}</b><span>${esc(n.s)}</span></div></button></li>`).join('')}</ul></div>`;
  },
  /* ---------- la barre d'outils à droite ---------- */
  paintRail() {
    const sim = inSim();
    $('#rSlow').classList.toggle('off', !sim); $('#rExplore').classList.toggle('off', !!this.imgKey);
    $('#rExplore').classList.toggle('on', this.mode === 'explore');
    $('#rSlow').classList.toggle('on', this.mode === 'ralenti');
    this.paintNote();
  },
  paintNote() {
    const on = !!this.c && notes().some(n => n.c === this.c.id && n.i === this.i);
    $('#rNote').classList.toggle('on', on); $('#rNote').setAttribute('aria-pressed', on);
    $('#rNoteT').textContent = on ? 'Retenu' : 'Retenir';
  },
  toast(t, ms = 1900) {
    const el = $('#cToast'); el.textContent = t; el.hidden = false; el.classList.remove('on'); void el.offsetWidth; el.classList.add('on');
    clearTimeout(this.toastT); this.toastT = setTimeout(() => el.classList.remove('on'), ms);
  },
  toggleNote() {
    if (!this.c) return;
    const sc = this.scenes[this.i], k = Math.max(0, Math.min(this.k, sc.sents.length - 1)), list = notes();
    const j = list.findIndex(n => n.c === this.c.id && n.i === this.i);
    if (j >= 0) { list.splice(j, 1); this.toast('Passage retiré'); }
    else { list.unshift({ c: this.c.id, i: this.i, k, t: sc.titre || sc.eyebrow || this.c.titre, s: sc.sents[k] || '', d: Date.now() }); this.toast('★ Passage retenu : tu le retrouves dans la fiche du cours'); haptic('ok'); Sound.ui('ok'); }
    store.set('notes', list.slice(0, 300)); this.paintNote(); this.renderMarks(); this.renderText();
  },
  /* ---------- explorer la scène : on fige, on tourne autour, on zoome, on touche ---------- */
  explore(on, resume = true) {
    const s = $('#s-cours');
    if (on) {
      if (this.mode === 'explore') return;
      if (this.imgKey) return this.toast('Pas de 3D sur cette scène');
      this.wasPlaying = this.playing || this.mode === 'ralenti';
      if (this.playing) this.pause(); else { this.tok++; this.freeze(); }
      this.mode = 'explore'; s.classList.add('explore'); s.classList.remove('ralenti'); this.closeInfo(false); this.setPlaying(false);
      if (has3D) { if (inSim()) { SIM.orbit(900, Live.actors); paintDash('libre'); } else if (R && R.explore) R.explore(true); }
      $('#exploreTip').textContent = inSim() ? 'Un doigt pour tourner, deux doigts pour agrandir. Touche un usager ou un panneau.' : 'Un doigt pour regarder autour, deux doigts pour agrandir. Touche un panneau.';
      haptic(); Sound.ui('tap');
    } else {
      if (this.mode !== 'explore') return;
      this.mode = null; s.classList.remove('explore'); this.closeInfo(false);
      if (has3D) { if (inSim()) { const cam = camOf(Live.sc); if (Engine.xfade) Engine.xfade(420); SIM.pose(cam, 0); paintDash(cam); } if (R && R.explore) R.explore(false); }
      if (resume) this.play(); else this.setPlaying(this.playing);
    }
    Frame.apply(); this.paintRail();
  },
  turn(dx, dy) { if (!has3D) return; if (inSim()) SIM.orbitBy(-dx * 0.006, dy * 0.004); else if (R && R.look) R.look(dx, dy); },
  zoom(k) { if (!has3D) return; if (inSim()) SIM.orbitBy(0, 0, k); else if (R && R.zoomBy) R.zoomBy(1 / k); },
  /* ---------- revoir la mise en situation au ralenti, sans la voix ---------- */
  async slowReplay() {
    if (!inSim()) return this.toast('Le ralenti s’active pendant les mises en situation');
    this.explore(false, false); this.closeInfo(false); regle(1); this.sil = null;
    this.tok++; Voice.stop(); Sound.duck(false); const tok = this.tok;
    this.mode = 'ralenti'; this.started = true; this.setPlaying(false);
    $('#s-cours').classList.add('ralenti'); this.enterScene(this.i); this.mode = 'ralenti'; this.paintRail();
    SIM.slow(0.35, 0);
    const sc = this.scenes[this.i], last = Math.max(0, ...(sc.script || []).map(x => x[0]));
    let t = 0; const off = SIM.onTick(dt => { t += dt; });
    this.toast('Ralenti × 0,35 : regarde bien la scène', 2400);
    while (tok === this.tok && t < Math.max(7, last + 4)) await wait(100);
    off(); if (tok !== this.tok) return;
    SIM.slow(0, 500); this.mode = null; $('#s-cours').classList.remove('ralenti');
    this.frozen = true; this.entered = -1; this.setPlaying(false); this.paintRail();
    $('#playOverTxt').textContent = 'Reprendre la scène';
  },
  /* ---------- toucher la scène ---------- */
  hitTest(x, y) {
    if (!has3D) { const el = document.elementFromPoint(x, y), f = el && el.closest('#fb-cours [data-k]'), sc = this.scenes[this.i]; return f && sc && sc.panneaux ? signInfo(sc.panneaux[+f.dataset.k]) : null; }
    if (inSim()) {
      const acts = Live.actors.filter(a => a && a.alive && a.g.visible), signs = (SIM.signs || []).filter(g => g.visible !== false);
      const objs = acts.map(a => a.g).concat(signs);
      let k = Engine.pickDeep(x, y, objs);
      if (k < 0) { let best = 44; objs.forEach((o, j) => { const p = Engine.screenOf(o, j < acts.length ? 0.9 : 1.9); if (!p.vis) return; const d = Math.hypot(p.x - x, p.y - y); if (d < best) { best = d; k = j; } }); }
      if (k < 0) return null;
      if (k < acts.length) { const idx = Live.actors.indexOf(acts[k]), o = (Live.sc.acteurs || [])[idx] || {}, et = (Live.sc.etiquettes || []).find(e => e[0] === idx); return actorInfo(o.type || acts[k].kind, et && [et[1], et[2]]); }
      const id = objs[k].userData.signId; return id ? signInfo(id) : null;
    }
    const k = Engine.pick(x, y), sc = this.scenes[this.i];
    const n = k !== null && k >= 0 && R.rangDe ? R.rangDe(k) : k;
    return n !== null && n >= 0 && sc && sc.panneaux && sc.panneaux[n] ? signInfo(sc.panneaux[n]) : null;
  },
  openInfo(info, x, y) {
    this.closeInfo(false);
    this.infoResume = this.playing; if (this.playing) this.pause(); $('#playOver').hidden = true;
    const el = $('#infoCard');
    el.innerHTML = `<div class="ic-k">${esc(info.kicker)}</div><div class="ic-row">${info.sign ? `<span class="ic-sign">${sign(info.sign)}</span>` : ''}<div><b>${esc(info.titre)}</b><p>${esc(info.texte)}</p></div></div><button class="ic-x" aria-label="Fermer"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M6 6 L18 18 M18 6 L6 18"/></svg></button>${this.infoResume ? '<div class="ic-foot">Touche ailleurs pour reprendre</div>' : ''}`;
    el.hidden = false; el.classList.remove('on'); const lb = $('#labels'); if (lb) lb.style.opacity = '0';
    const app = $('#app').getBoundingClientRect(), w = Math.min(290, app.width - 86);
    el.style.width = w + 'px'; const h = el.offsetHeight || 120; el.style.left = Math.max(12, Math.min(app.width - w - 70, x - app.left - w / 2)) + 'px';
    el.style.top = Math.max(80, Math.min(app.height - h - 210, (y - app.top) + (y - app.top < app.height * 0.45 ? 26 : -h - 26))) + 'px';
    requestAnimationFrame(() => el.classList.add('on'));
    $('.ic-x', el).addEventListener('click', e => { e.stopPropagation(); this.closeInfo(); });
    this.info = info; haptic(); Sound.ui('tick');
    if (Voice.on) Voice.say(`${info.titre}. ${info.texte}`);
  },
  closeInfo(resume = true) {
    const el = $('#infoCard'); if (!el || el.hidden) { this.info = null; const lb = $('#labels'); if (lb) lb.style.opacity = ''; return; }
    el.classList.remove('on'); setTimeout(() => { if (!el.classList.contains('on')) el.hidden = true; }, 220); const lb = $('#labels'); if (lb) lb.style.opacity = '';
    this.info = null; Voice.stop();
    if (resume && this.infoResume && this.mode !== 'explore') { this.infoResume = false; this.play(); }
    else if (!this.playing && !this.mode) this.setPlaying(false);
    this.infoResume = false;
  },
  tap(x, y) {
    if (this.info) return this.closeInfo();
    const hit = this.hitTest(x, y);
    if (hit) return this.openInfo(hit, x, y);
    if (this.mode) return;
    const app = $('#app').getBoundingClientRect(), side = x - app.left < app.width / 3 ? -1 : x - app.left > app.width * 2 / 3 ? 1 : 0, now = performance.now();
    if (this.lastTap && now - this.lastTap.t < 320 && side && side === this.lastTap.side) {
      this.lastTap = null; Voice.unlock(); this.decale(side * 5000);
      const f = $('#seekFlash'); f.className = 'seekflash ' + (side < 0 ? 'l' : 'r'); f.hidden = false; void f.offsetWidth; f.classList.add('on'); haptic(); return;
    }
    this.lastTap = { t: now, side };
  },
  /* le temps passé dans cet écran, silences compris */
  passe(sc) {
    const a = allureVoix(), n = sc.sents.length, k = Math.min(Math.max(0, this.k), n), s = this.sil, e = s ? Math.max(0, Math.min(s.ms, performance.now() - s.t0)) : 0; let t = 0;
    for (let q = 0; q < k; q++) t += avant(sc, q) + dit(sc.sents[q], a) + (q === n - 1 ? 0 : apres(sc, q, a));
    if (k >= n) return t + e; if (s && s.ouvre) return t + e;
    return t + avant(sc, k) + Math.max(0, Math.min(1, (heure() - this.kT0) / sEst(sc.sents[k]))) * dit(sc.sents[k], a) + e;
  },
  tickUI() {
    if (!this.c) return; this.tickSeg();
    const total = this.total(), sc = this.scenes[this.i]; let cur = this.cum();
    if (sc) cur += this.passe(sc);
    if (!$('#endcard').hidden) cur = total;
    { const d = $('#s-cours .dock'), t = Math.round((this.vise ?? cur / total) * 1000) / 1000; if (d._t !== t) { if (d._t === undefined) poseJauge(d, 0); d.classList.remove('vide'); d._t = t; trace(d, t); } }   // le bord se remplit, comme dans une pratique (Lina et Mireille, 25 décembre : « je ne sais jamais où j'en suis »)
    // le temps qui reste ne remonte pas tant qu'on avance (la voix se mesure en route : Lina a lu 10, 11, puis 10)
    let q = arrondi(total - cur); if (this.q0 && q > this.q0) q = this.q0;
    if (q !== this.q0 || q !== this.dit0) { this.q0 = this.dit0 = q; $('#tTot').textContent = resteTxt(q); if (this.started && !courseState(this.c.id).done) saveCourse(this.c.id, { reste: q }); }
    $('#tCur').textContent = fmt(cur);
  },
  bindUI() {
    // la barre : on glisse, un aperçu montre la scène visée, on lâche pour y aller
    const tr = $('#track'), tip = $('#trackTip');
    const aim = x => { const r = tr.getBoundingClientRect(), f = Math.max(0, Math.min(1, (x - r.left) / r.width)), target = f * this.total(); let a = 0, idx = 0; for (let k = 0; k < this.scenes.length; k++) { idx = k; if (a + est(this.scenes[k]) > target) break; a += est(this.scenes[k]); } return { idx, f, a }; };
    const showTip = x => { const { idx, f, a } = aim(x); this.vise = f; const sc = this.scenes[idx], ch = (this.c.chapitres || [])[sc.ch || 0]; tip.innerHTML = `<span>${esc(ch ? `Chapitre ${(sc.ch || 0) + 1} · ${ch}` : '')}</span><b>${esc(sc.titre || sc.eyebrow || '')}</b><em class="num">${fmt(a)}</em>`; tip.hidden = false; const w = tip.offsetWidth, r = tr.getBoundingClientRect(); tip.style.left = Math.max(4, Math.min(r.width - w - 4, f * r.width - w / 2)) + 'px'; return idx; };
    let scrubbing = false;
    tr.addEventListener('pointerdown', e => { scrubbing = true; tr.setPointerCapture(e.pointerId); showTip(e.clientX); tr.classList.add('scrub'); });
    tr.addEventListener('pointermove', e => { if (scrubbing) showTip(e.clientX); });
    const endScrub = e => { if (!scrubbing) return; scrubbing = false; this.vise = null; tr.classList.remove('scrub'); tip.hidden = true; const { idx, a } = aim(e.clientX), i0 = this.i, k0 = this.k, ch0 = (this.scenes[i0] || {}).ch || 0, loin = Math.abs(a - this.cum()) > 15000; Voice.unlock(); haptic(); this.go(idx, true);
      // un doigt posé sur le bord saute loin : on dit où il est arrivé, et comment revenir
      const ch = (this.scenes[idx] || {}).ch || 0; if (loin) { $('#app').style.setProperty('--planche', $('#s-cours .dock').offsetHeight + 'px'); annonce(ch !== ch0 ? `Chapitre ${ch + 1} · ${(this.c.chapitres || [])[ch] || ''}` : idx < i0 ? 'Retour en arrière' : 'Plus loin', 5200, { bas: true, bouton: 'Revenir', fn: () => { Voice.unlock(); this.goTo(i0, Math.max(0, k0)); } }); } };
    tr.addEventListener('pointerup', endScrub); tr.addEventListener('pointercancel', () => { scrubbing = false; this.vise = null; tip.hidden = true; tr.classList.remove('scrub'); });
    this.togglePlay = () => { Sound.ui('tap'); if (this.playing || this.mode === 'ralenti') { this.pause(); if (this.mode === 'ralenti') { this.mode = null; $('#s-cours').classList.remove('ralenti'); this.entered = -1; this.setPlaying(false); this.paintRail(); } } else { Voice.unlock(); if (isQuestion(this.scenes[this.i]) && this.answered === this.i) this.i = Math.min(this.i + 1, this.scenes.length - 1); this.play(); } };
    $('#cPlay').addEventListener('click', () => this.togglePlay());
    $('#playOver').addEventListener('click', () => { Voice.unlock(); Sound.ui('tap'); this.play(); });
    $('#cPrev').addEventListener('click', () => { Voice.unlock(); haptic(); Sound.ui('tap'); this.decale(-5000); });
    $('#cNext').addEventListener('click', () => { Voice.unlock(); haptic(); Sound.ui('tap'); this.decale(5000); });
    // on quitte l'appli, on verrouille le téléphone : la leçon s'arrête net, et repart du même mot, sur la même image
    const dehors = () => { if (document.hidden && this.playing && currentScreen() === 'cours') this.pause(); }; document.addEventListener('visibilitychange', dehors); addEventListener('pagehide', () => { if (this.playing) this.pause(); });
    const rates = [1, 1.25, 1.5, 0.75];   // qui touche « Vitesse » veut d'abord aller plus vite
    const vitesse = v => { Voice.rate = v; $('#cRateN').textContent = String(v).replace('.', ',') + '×'; $('#cRate').setAttribute('aria-label', `Vitesse de lecture : ${String(v).replace('.', ',')}`); };
    $('#cRate').addEventListener('click', () => { const v = rates[(rates.indexOf(Voice.rate) + 1) % rates.length]; haptic(); vitesse(v); const b = $('#cRateN'); b.classList.remove('neuf'); void b.offsetWidth; b.classList.add('neuf'); });   // la vitesse s'écrit dans le bouton : pas de bandeau sur le titre
    const paintVoice = () => { $('#cVoice').innerHTML = Voice.on ? '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9 h4 l5-4 v14 l-5-4 H4 Z"/><path d="M16.5 8.5 a5 5 0 0 1 0 7 M19 6 a8.5 8.5 0 0 1 0 12"/></svg>' : '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9 h4 l5-4 v14 l-5-4 H4 Z"/><path d="M17 9 l5 6 M22 9 l-5 6"/></svg>'; $('#cVoice').setAttribute('aria-label', Voice.on ? 'Couper la voix' : 'Activer la voix'); };
    paintVoice();
    $('#cVoice').addEventListener('click', () => { const p = this.playing; if (p) this.pause(); Voice.setOn(!Voice.on); if (p) this.play(); });
    document.addEventListener('pb:voix', paintVoice);
    // gestes sur l'image : toucher un panneau ou un usager (comprendre), double toucher sur les côtés (5 secondes).
    // Glisser, pincer ou la molette ne bougent la vue que dans « 360° », l'outil fait pour ça : un doigt qui traîne ne zoome plus.
    const v = $('#v-cours'), pts = new Map(); let drag = null, pinch = 0;
    const gap = () => { const [a, b] = [...pts.values()]; return Math.hypot(a.x - b.x, a.y - b.y); };
    v.addEventListener('pointerdown', e => {
      if (e.target.closest('button')) return;
      pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pts.size === 1) drag = { x: e.clientX, y: e.clientY, moved: 0 };
      if (pts.size === 2) { pinch = gap(); if (drag) drag.moved = 99; }
      try { v.setPointerCapture(e.pointerId); } catch (_) {}
      if (R && R.setDrag && this.mode === 'explore') R.setDrag(true);
    });
    v.addEventListener('pointermove', e => {
      if (!pts.has(e.pointerId)) return; pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pts.size === 2) { const d = gap(); if (pinch > 0 && d > 0 && this.mode === 'explore') this.zoom(pinch / d); pinch = d; return; }
      if (!drag) return;
      const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.x = e.clientX; drag.y = e.clientY; drag.moved += Math.abs(dx) + Math.abs(dy);
      if (this.mode === 'explore') this.turn(dx, dy);
    });
    const up = e => {
      if (!pts.has(e.pointerId)) return; pts.delete(e.pointerId);
      if (!pts.size) { if (drag && drag.moved < 10 && e.type === 'pointerup') this.tap(e.clientX, e.clientY); drag = null; pinch = 0; if (R && R.setDrag) R.setDrag(false); }
    };
    v.addEventListener('pointerup', up); v.addEventListener('pointercancel', up);
    v.addEventListener('wheel', e => { if (currentScreen() !== 'cours' || this.mode !== 'explore') return; e.preventDefault(); this.zoom(1 + Math.max(-0.4, Math.min(0.4, e.deltaY * 0.0015))); }, { passive: false });
    // les outils : rangés derrière « ··· », une rangée d'icônes avec leur nom
    const outils = on => { const r = $('#cRail'); r.hidden = !on; $('#cPlus').setAttribute('aria-expanded', on); };
    $('#cPlus').addEventListener('click', () => { haptic(); Sound.ui('tap'); outils($('#cRail').hidden); });
    $('#cRail').addEventListener('click', e => { if (e.target.closest('.rbtn') && !e.target.closest('#cRate,#rNote')) outils(false); });
    v.addEventListener('pointerdown', () => outils(false)); this.closeTools = () => outils(false);
    View.cam = null; store.set('vue', null);   // une seule vue : celle du metteur en scène. Le poste de conduite cachait la route dont on parlait.
    $('#rExplore').addEventListener('click', () => { if (this.mode === 'explore') { Voice.unlock(); this.explore(false, true); } else this.explore(true); });
    $('#rSlow').addEventListener('click', () => { if (this.mode === 'ralenti') return this.togglePlay(); this.slowReplay(); });
    $('#rNote').addEventListener('click', () => this.toggleNote());
    $('#exploreGo').addEventListener('click', () => { Voice.unlock(); this.explore(false, true); });
    $('#exploreHome').addEventListener('click', () => { haptic(); if (inSim()) { SIM.orbit(700, Live.actors); } if (R && R.explore) { R.explore(false); setTimeout(() => this.mode === 'explore' && R.explore(true), 500); } });
    // le texte du cours : une feuille, comme les chapitres
    // une feuille ouverte cache la carte et les étiquettes de la scène : rien ne passe par-dessus le texte
    const cache = on => $('#s-cours').classList.toggle('feuille', on);   // et la croix de la leçon s'efface : une seule sortie à la fois
    $('#cVoile').addEventListener('click', () => { haptic(); this.closeText(); this.closeChapters(); });
    const txt = on => { const sh = $('#txtSheet'); sh.hidden = false; cache(on); requestAnimationFrame(() => sh.classList.toggle('on', on)); if (on) { this.txtAt = null; setTimeout(() => this.paintText(), 360); } else setTimeout(() => { if (!sh.classList.contains('on')) sh.hidden = true; }, 320); };
    $('#rText').addEventListener('click', () => { haptic(); Sound.ui('tap'); txt(true); });
    $('#txtClose').addEventListener('click', () => txt(false)); $('#txtFin').addEventListener('click', () => { haptic(); txt(false); });
    $('#txtList').addEventListener('click', e => { if (e.target.closest('[data-lx]')) { if (this.playing) this.pause(); return; } const b = e.target.closest('.tx-s'); if (!b) return; Voice.unlock(); haptic(); txt(false); this.goTo(+b.dataset.i, +b.dataset.k); });
    this.closeText = () => txt(false);
    // au clavier (ordinateur) : espace, flèches
    document.addEventListener('keydown', e => {
      if (currentScreen() !== 'cours' || e.target.closest('input, textarea')) return;
      if (e.key === ' ') { e.preventDefault(); this.togglePlay(); }
      else if (e.key === 'ArrowLeft') { Voice.unlock(); this.decale(-5000); } else if (e.key === 'ArrowRight') { Voice.unlock(); this.decale(5000); }
      else if (e.key === 'Escape') { if (this.info) this.closeInfo(); else if (this.mode === 'explore') this.explore(false, true); }
    });
    // chapitres : une feuille qui monte du bas
    const chap = on => { const sh = $('#chapSheet'); sh.hidden = false; cache(on); requestAnimationFrame(() => sh.classList.toggle('on', on)); $('#cChapBtn').setAttribute('aria-expanded', on); if (!on) setTimeout(() => { if (!sh.classList.contains('on')) sh.hidden = true; }, 320); };
    $('#cChapBtn').addEventListener('click', () => { haptic(); Sound.ui('tap'); chap(!$('#chapSheet').classList.contains('on')); });
    $('#chapClose').addEventListener('click', () => chap(false));
    $('#chapters').addEventListener('click', e => { if (e.target.closest('button')) chap(false); });
    this.closeChapters = () => chap(false);
    const loop = () => { if (currentScreen() === 'cours') { this.tickUI(); this.fitTitle(); Labels.frame($('#caption').hidden ? $('#s-cours .dock') : $('#caption')); } requestAnimationFrame(loop); };
    requestAnimationFrame(loop);
    // la police de l'app arrive un instant après l'écran : le titre se remesure avec elle
    if (document.fonts && document.fonts.addEventListener) document.fonts.addEventListener('loadingdone', () => { this.titleFit = false; });
  }
};
/* pour les tests automatisés du lecteur */
if (typeof window !== 'undefined' && window.__expose) window.__lecteur = { Player, Live, Engine, SIM, View, Voice, estimate };
