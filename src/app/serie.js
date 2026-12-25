/* Moteur de séries : entraînement (correction immédiate) ou examen (chrono 20 s, correction à la fin).
   Types de questions : qcm (une ou plusieurs bonnes réponses, avec ou sans panneaux) et association. */
import { $, $$, esc, fr, shuffle, ordreChoix, haptic, store, discret, calme } from './util.js';
import { iso, today } from './dates.js';
import { R, Engine, SIM, has3D } from './world.js';
import { sign, meta } from './signs.js';
import { QUESTIONS, question, sceneDe, questionTheme } from './content.js';
import { imageDe, marque, explique, sansRedite, verdict, montreBonne, lierLecture, scoreHTML } from './exos.js';
import { openSheet } from './planning.js';
import { answer as leitner, saveSeries, saveExam, vues } from './progress.js';

import { bilanDefi, lierBilan } from './duel.js';
import { tete, cmd, poseJauge } from './nu.js';
import { ICO } from './icones.js';
import { lexify } from './lexique.js';

import { Voice, lire, taire, questionLue } from './voice.js';
import { Sound } from './sound.js';
import { show, syncRegion, toast } from './nav.js';
import { plot, react } from './mascot.js';

let onDone = () => {};
export const setSerieDone = f => { onDone = f; };
const PAIR_COLORS = ['#1F5BFF', '#FF7A1A', '#D7263D', '#12A150', '#8B5CF6'];

/* Examen : questions tirées dans toute la banque, en alternant les thèmes ; dans chaque thème, les moins vues d'abord */
export function drawExam(n = 20) {
  const byTheme = {}, vu = vues();
  shuffle([...QUESTIONS.values()]).sort((a, b) => vu(a.id) - vu(b.id)).forEach(q => { const t = questionTheme(q) || 'autre'; (byTheme[t] = byTheme[t] || []).push(q.id); });
  const lists = Object.values(byTheme), out = [];
  while (out.length < n && lists.some(l => l.length)) lists.forEach(l => { if (l.length && out.length < n) out.push(l.shift()); });
  return shuffle(out);
}

/* une réponse, telle qu'on la relit à la fin */
const relue = a => { const q = question(a.id), pa = q.type === 'association', txt = ids => ids.map(j => (q.panneauxChoix ? `<span class="corr-sg">${sign(q.panneauxChoix[j])}<em>${esc(meta(q.panneauxChoix[j]).n)}</em></span>` : fr(q.choix[j]))).join(q.panneauxChoix ? ' + ' : ' et ');
  const mini = (pa ? q.paires.map(p => p[0]) : q.panneaux || []).map(id => sign(id)).join('');
  return { q: `${mini ? `<span class="mini">${mini}</span>` : ''}${fr(q.q)}`, ok: a.ok, donne: pa ? '' : a.given.length ? txt(a.given) : 'Pas de réponse', attendu: pa ? '' : txt(q.bonnes), exp: fr(q.explication || ''), cours: q.cours }; };

/* « Faire le point » ou un défi, commencé il y a moins de deux semaines : { ids, i, answers } */
export function enCours(cle) { const g = store.get(cle, null); return g && g.i > 0 && g.ids && g.i < g.ids.length && g.ids.every(id => question(id)) && Date.now() - g.t < 14 * 86400000 ? g : null; }
export const pointEnCours = () => enCours('pointEnCours'), duelEnCours = () => enCours('duelEnCours');

export const Serie = {
  cfg: null, i: 0, answers: [], sel: [], timer: null, deadline: 0, lastTick: 0, locked: false, pairs: null, pick: null,
  async start(cfg) {
    // cfg : { titre, ids, mode: 'entrainement' | 'examen', serieId?, examen?, retour?, retourArg? }
    this.cfg = Object.assign({ mode: 'entrainement' }, cfg);
    this.cfg.ids = this.cfg.ids.filter(id => question(id));
    if (!this.cfg.ids.length) return;
    // « Faire le point » se reprend où on l'a laissé (Monique, Suzanne)
    const g = (this.cfg.point || this.cfg.duel) && this.cfg.garde; delete this.cfg.garde;
    this.i = g ? g.i : 0; this.answers = g ? g.answers : []; this.ordres = g ? g.ordres || {} : {};
    Voice.unlock();
    await show('serie', { force: true });
    $('#sRes').hidden = true; $('#sRun').hidden = false; $('#v-serie').hidden = false;
    $('#s-serie').classList.remove('res');
    $('#sTimer').hidden = this.cfg.mode !== 'examen';
    this.showQ();
  },
  get q() { return question(this.cfg.ids[this.i]); },
  /* L'image parle de la question : le panneau dont il s'agit, sa scène de la pratique, ou Plot, qui pose lui-même une question de cours.
     Jamais une route vide sans rapport. */
  montre(q) {
    if (!has3D) { R.exam(q.panneaux || []); return; }
    const pan = q.panneaux || [], assoc = q.type === 'association';
    if (Engine.xfade) Engine.xfade(420);
    const plot3 = !assoc && !pan.length && !imageDe(sceneDe(q.id));
    if (Engine.scenePlot) Engine.scenePlot(plot3); if (Engine.hidden) Engine.hidden(plot3);
    if (pan.length && !assoc) { if (Engine.current !== 'route') Engine.world('route'); R.exam(pan); }
    if (plot3 && Engine.plateau) { const P = Engine.plateau; P.ton('calme'); P.cadre(discret() ? 0.62 : 1); P.plot.humeur('neutre'); P.plot.regarde(0, -0.7); P.plot.joue(this.i ? 'pense' : 'coucou'); }
    this.plot3 = plot3; $('#s-serie').classList.toggle('sansimage', plot3); requestAnimationFrame(syncRegion);
  },
  range() { if (!has3D) return; if (Engine.scenePlot) Engine.scenePlot(false); if (Engine.hidden) Engine.hidden(false); if (Engine.hiRes) Engine.hiRes(false); if (SIM && Engine.current === 'sim') SIM.slow(1, 0); this.plot3 = false; },
  showQ() {
    const q = this.q, n = this.cfg.ids.length;
    this.sel = []; this.locked = false; this.pairs = {}; this.pick = null; this.tShow = performance.now();
    $('#sTitle').textContent = `${this.cfg.titre} : question ${this.i + 1} sur ${n}`;
    this.ou = `<span class="vo">Question </span>${this.i + 1} sur ${n}`; poseJauge($('#sRun'), this.i / n, { de: Math.max(0, this.i - 1) / n });
    // en entraînement, les mots du lexique sont soulignés : un toucher les explique (pas à l'examen, comme le jour J)
    if (this.cfg.mode === 'examen') $('#sText').textContent = q.q; else $('#sText').innerHTML = lexify(q.q, esc);
    $('#sText').hidden = false; $('#sFb').hidden = true; $('#sFb').innerHTML = ''; $('#sRun').classList.remove('fini'); $('#sRun').style.height = '';
    const ok = $('#sOk'); ok.textContent = 'Valider'; ok.disabled = true; ok.onclick = () => this.validate();
    if (q.type === 'association') this.renderAssoc(q); else this.renderQcm(q);
    $('#v-serie').hidden = q.type === 'association';
    $('#s-serie').classList.toggle('flat', q.type === 'association');
    this.hauteur(q);
    requestAnimationFrame(syncRegion);
    this.montre(q);
    $('#s-serie').scrollTop = 0; $('#sCorps').scrollTop = 0;
    clearInterval(this.timer);
    // la question et ses réponses sont lues ; à l'examen, les 20 secondes ne partent qu'une fois la question lue, comme le jour J
    const i = this.i, ordre = this.ordres[i], ex = this.cfg.mode === 'examen';
    if (ex) { $('#sSec').textContent = 20; $('#sRing').style.strokeDashoffset = 0; $('#sTimer').classList.remove('hurry'); $('#sTimer').classList.add('lit'); }
    lire(questionLue(q.q, q.type === 'qcm' && ordre && !q.panneauxChoix ? ordre.map(k => q.choix[k]) : [])).then(ok => {
      if (!ok || !ex || this.i !== i || this.locked || $('#sRun').hidden) return;
      this.vuA = 0; $('#sTimer').classList.remove('lit'); this.deadline = performance.now() + 20000; this.lastTick = 99; clearInterval(this.timer); this.timer = setInterval(() => this.tick(), 100); this.tick();
    });
  },
  /* la planche est tout de suite assez haute pour la question et pour sa correction : elle ne bouge plus au verdict */
  hauteur(q) {
    const r = $('#sRun'); r.style.height = ''; if (q.type === 'association' || this.cfg.mode === 'examen') return;
    const t = $('#sText'), f = $('#sFb'), h = r.offsetHeight; t.hidden = true; f.hidden = false; f.innerHTML = verdict(false, '', explique(q.explication || '', q.panneauxChoix ? [] : q.bonnes.map(k => q.choix[k])));
    const h2 = r.offsetHeight; t.hidden = false; f.hidden = true; f.innerHTML = ''; r.style.height = Math.max(h, h2) + 'px';
  },
  /* « Écouter » : la question une fois de plus (le chrono attend), ou l'explication une fois la réponse donnée */
  ecouter() {
    const q = this.q, ordre = this.ordres[this.i], court = this.cfg.mode === 'examen' && this.timer && !$('#sTimer').classList.contains('lit'), reste = this.deadline - performance.now(), i = this.i;
    if (this.locked) return lire(sansRedite(q.explication || ''), true);
    if (court) { clearInterval(this.timer); $('#sTimer').classList.add('lit'); }
    lire(questionLue(q.q, q.type === 'qcm' && ordre && !q.panneauxChoix ? ordre.map(k => q.choix[k]) : []), true).then(ok => {
      if (!ok || !court || this.i !== i || this.locked || $('#sRun').hidden) return;
      this.vuA = 0; $('#sTimer').classList.remove('lit'); this.deadline = performance.now() + Math.max(3000, reste); this.timer = setInterval(() => this.tick(), 100);
    });
  },
  renderQcm(q) {
    $('#sPas').innerHTML = this.ou + (q.bonnes.length > 1 ? ' · Plusieurs réponses' : this.cfg.mode === 'examen' ? ' · 1 réponse' : '');
    $('#sOpts').className = 'ex-opts';
    // choix mélangés à l'affichage, ordre figé pour la session : la lettre est celle de la position, data-k l'index du contenu
    const pc = q.panneauxChoix, ordre = this.ordres[this.i] || (this.ordres[this.i] = ordreChoix((pc || q.choix).length));
    $('#sOpts').classList.toggle('sg', !!pc);
    $('#sOpts').innerHTML = ordre.map((k, pos) => `<button class="ex-opt" data-k="${k}" aria-pressed="false"${pc ? ` aria-label="Panneau ${'ABCD'[pos]}"` : ''}><i>${'ABCD'[pos]}</i><span>${pc ? sign(pc[k]) : esc(q.choix[k])}</span></button>`).join('');
    $$('#sOpts .ex-opt').forEach(b => b.addEventListener('click', () => this.toggle(+b.dataset.k)));
  },
  renderAssoc(q) {
    $('#sPas').innerHTML = `${this.ou} · Touche un panneau, puis son sens`;
    this.order = shuffle(q.paires.map((p, k) => k));
    $('#sOpts').className = 'assoc';
    $('#sOpts').innerHTML = `<div class="acol">${q.paires.map((p, k) => `<button class="aitem sign" data-l="${k}">${sign(p[0])}<code>${esc(meta(p[0]).code)}</code></button>`).join('')}</div>
      <div class="acol">${this.order.map(k => `<button class="aitem txt" data-r="${k}"><span>${esc(q.paires[k][1])}</span></button>`).join('')}</div>`;
    $$('#sOpts [data-l]').forEach(b => b.addEventListener('click', () => this.assocTap('l', +b.dataset.l)));
    $$('#sOpts [data-r]').forEach(b => b.addEventListener('click', () => this.assocTap('r', +b.dataset.r)));
  },
  assocTap(side, k) {
    if (this.locked) return;
    haptic(); Sound.ui('tap');
    if (side === 'l') {
      if (this.pairs[k] !== undefined) { delete this.pairs[k]; this.pick = null; }
      else this.pick = this.pick === k ? null : k;
    } else {
      const owner = Object.keys(this.pairs).find(l => this.pairs[l] === k);
      if (owner !== undefined) delete this.pairs[owner];
      else if (this.pick !== null) { this.pairs[this.pick] = k; this.pick = null; Sound.ui('pair'); }
    }
    this.paintAssoc();
  },
  paintAssoc() {
    const q = this.q;
    $$('#sOpts [data-l]').forEach(b => { const l = +b.dataset.l, r = this.pairs[l]; b.classList.toggle('picked', this.pick === l); b.style.setProperty('--pc', r !== undefined ? PAIR_COLORS[l % PAIR_COLORS.length] : 'transparent'); b.classList.toggle('paired', r !== undefined); });
    $$('#sOpts [data-r]').forEach(b => { const r = +b.dataset.r; const l = Object.keys(this.pairs).find(x => this.pairs[x] === r); b.style.setProperty('--pc', l !== undefined ? PAIR_COLORS[l % PAIR_COLORS.length] : 'transparent'); b.classList.toggle('paired', l !== undefined); });
    $('#sOk').disabled = Object.keys(this.pairs).length !== q.paires.length;
  },
  tick() {
    const t = performance.now(); if (this.vuA && t - this.vuA > 700 && t - this.vuA < 36e5) this.deadline += Math.min(t - this.vuA - 100, Math.max(0, t - this.vuA)); this.vuA = t;   // l'app quittée un moment : le temps passé dehors ne compte pas
    const ms = Math.max(0, this.deadline - performance.now()), s = Math.ceil(ms / 1000);
    $('#sSec').textContent = s;
    $('#sRing').style.strokeDashoffset = (150.8 * (1 - ms / 20000)).toFixed(1);
    $('#sTimer').classList.toggle('hurry', ms < 5000);
    if (ms < 5000 && s !== this.lastTick && s > 0) { this.lastTick = s; Sound.ui('tick'); }
    if (ms <= 0) { toast(this.sel.length ? 'Temps écoulé : ta réponse est comptée' : 'Temps écoulé, question suivante', 2200); this.validate(); }
  },
  toggle(k) {
    if (this.locked || performance.now() - this.tShow < 380) return;   // un double appui sur « Valider » ne coche rien ici
    haptic(); Sound.ui('tap');
    const multi = this.q.bonnes.length > 1;
    this.sel = multi ? (this.sel.includes(k) ? this.sel.filter(x => x !== k) : [...this.sel, k]) : [k];
    $$('#sOpts .ex-opt').forEach(b => b.setAttribute('aria-pressed', String(this.sel.includes(+b.dataset.k))));
    $('#sOk').disabled = this.sel.length === 0;
  },
  isRight(q, given) {
    if (q.type === 'association') return q.paires.every((p, k) => given[k] === k);
    return JSON.stringify([...q.bonnes].sort()) === JSON.stringify([...given].sort());
  },
  validate() {
    if (this.locked) return;
    clearInterval(this.timer); taire(); Sound.ui('ceinture');
    const q = this.q;
    const given = q.type === 'association' ? Object.assign({}, this.pairs) : [...this.sel].sort();
    const ok = this.isRight(q, given);
    this.answers.push({ id: q.id, given, ok });
    leitner(q.id, ok);
    if (this.cfg.mode === 'examen') return this.advance();
    // Entraînement : correction tout de suite
    this.locked = true;
    haptic(ok ? 'ok' : 'ko'); Sound.ui(ok ? 'ok' : 'ko');
    if (q.type === 'association') {
      $$('#sOpts [data-l]').forEach(b => { const l = +b.dataset.l; b.classList.add(given[l] === l ? 'good' : 'bad'); });
    } else {
      $$('#sOpts .ex-opt').forEach(b => { const j = +b.dataset.k; if (q.bonnes.includes(j)) b.classList.add('good'); else if (given.includes(j)) b.classList.add('bad'); b.insertAdjacentHTML('beforeend', marque(q.bonnes.includes(j), given.includes(j), q.bonnes.length > 1)); });
    }
    const h0 = $('#sRun').offsetHeight, right = q.type === 'association' && !ok ? q.paires.map(p => `${meta(p[0]).n} : ${p[1]}`).join(' · ') : '', fb = $('#sFb');
    // les réponses ne bougent pas : l'explication prend la place de la question
    $('#sText').hidden = true; $('#sRun').classList.add('fini'); poseJauge($('#sRun'), (this.i + 1) / this.cfg.ids.length, { de: this.i / this.cfg.ids.length });
    fb.hidden = false; fb.innerHTML = `${verdict(ok, '', explique(`${q.explication || ''}${right ? ` ${right}.` : ''}`, q.type === 'qcm' && !q.panneauxChoix ? q.bonnes.map(k => q.choix[k]) : []))}`;
    { const p = $('.xe-plus', fb); if (p) p.addEventListener('click', () => { haptic(); $('.xexp p[hidden]', fb).hidden = false; p.remove(); }, { once: true }); }
    $$('#sOpts .ex-opt').forEach(b => { if (!b.classList.contains('good') && !b.classList.contains('bad')) b.classList.add('dim'); });
    if (this.plot3 && Engine.plateau) { const P = Engine.plateau; P.ton(ok ? 'juste' : 'faux'); P.plot.regarde(0, 0); P.plot.joue(ok ? 'pouce' : 'pense'); P.plot.humeur(ok ? 'content' : 'neutre'); }
    if (Voice.on) lire(ok ? 'Bonne réponse.' : sansRedite(q.explication || 'Raté.'));
    const btn = $('#sOk'); btn.disabled = false; btn.textContent = this.i < this.cfg.ids.length - 1 ? 'Suivant' : 'Résultat'; btn.onclick = () => this.advance();
    if ($('#sRun').offsetHeight < h0) $('#sRun').style.height = h0 + 'px';
    $('#sCorps').scrollTop = 0; montreBonne($('#sCorps'));
  },
  advance() {
    this.i++; if (this.cfg.point || this.cfg.duel) store.set(this.cfg.point ? 'pointEnCours' : 'duelEnCours', this.i < this.cfg.ids.length ? { t: Date.now(), ids: this.cfg.ids, i: this.i, answers: this.answers, ordres: this.ordres, duel: this.cfg.duel || null } : null);
    if (this.i < this.cfg.ids.length) { Sound.ui('whoosh'); this.showQ(); } else this.results();
  },
  results() {
    clearInterval(this.timer); taire(); this.range();
    $('#sRun').hidden = true; $('#sTimer').hidden = true; $('#v-serie').hidden = !has3D; $('#s-serie').classList.add('res'); $('#s-serie').classList.remove('flat');
    R.clearExam();
    const n = this.answers.filter(a => a.ok).length, total = this.answers.length, exam = this.cfg.mode === 'examen';
    const pass = n / total >= 35 / 40;
    if (this.cfg.serieId) saveSeries(this.cfg.serieId, n, total);
    if (this.cfg.examen) saveExam(n, total);
    if (this.cfg.defi) store.set('defi', { d: iso(today()), n, total });
    // « Faire le point » (déjà titulaire du permis) : l'onglet « Mon niveau » en garde le détail, cours par cours
    if (this.cfg.point) store.set('points', (store.get('points', []) || []).concat({ t: Date.now(), lignes: this.answers.map(a => ({ ok: a.ok, cours: (question(a.id) || {}).cours || null })) }).slice(-10));
    haptic(pass ? 'ok' : 'ko'); Sound.ui(pass ? 'ok' : 'ko');
    Voice.say(`${n} sur ${total}.`);
    const point = !!this.cfg.point, exige = Math.ceil(total * 35 / 40), wrong = this.answers.filter(a => !a.ok).map(a => a.id), r = $('#sRes'); r.hidden = false;
    $('#sTitle').textContent = `Résultat : ${n} sur ${total}`;
    const mot = exam || point ? (pass ? 'Tu as le niveau !' : `Il en fallait ${exige}.`) : n === total ? 'Sans faute !' : pass ? 'Réussi !' : 'On les refait ?';
    const juste = this.answers.filter(a => a.ok), faux = this.answers.filter(a => !a.ok);
    r.innerHTML = `${has3D ? '' : `<div class="score-p">${plot({ size: 120, pose: pass ? (exam ? 'trophee' : 'joie') : 'decu' })}</div>`}${scoreHTML(n, total, mot)}
      ${this.cfg.duel ? bilanDefi(this.cfg, n, total) : ''}
      <button class="btn${this.cfg.duel ? ' ghost' : ''}" id="${wrong.length ? 'sRetry' : 'sBack'}">${wrong.length ? `Refaire ${wrong.length > 1 ? `mes ${wrong.length} erreurs` : 'mon erreur'}` : 'Continuer'}</button>
      <div class="cmds">${cmd('Relire', ICO.liste, { attr: 'data-lis="tout" aria-label="Relire mes réponses"' })}${cmd('Recommencer', ICO.refaire, { attr: 'id="sAgain"' })}</div>`;
    poseJauge(r, n / total, { de: 0, ms: exam ? 1800 : 620, barre: exam || point ? { a: exige / total, n: exige } : null }); lierLecture(r, { ko: faux.map(relue), ok: juste.map(relue) });
    if (wrong.length) $('#sRetry').addEventListener('click', () => this.start(Object.assign({}, this.cfg, { ids: wrong, titre: 'Mes erreurs', serieId: null, examen: false, point: false, defi: false, duel: null, mode: 'entrainement' })));
    if (this.cfg.duel) lierBilan(r, this.cfg, n, total);
    $('#sAgain').addEventListener('click', () => this.start(Object.assign({}, this.cfg, { ids: this.cfg.examen || this.cfg.point || this.cfg.duel ? drawExam(this.cfg.ids.length) : shuffle(this.cfg.ids), duel: this.cfg.duel ? {} : null })));
    if ($('#sBack')) $('#sBack').addEventListener('click', () => onDone(this.cfg));
    $('#s-serie').scrollTop = 0;
    // le même Plot, sur le même plateau, qu'à la fin d'une pratique
    if (has3D && Engine.plateau) { const P = Engine.plateau; Engine.scenePlot(true); Engine.hidden(true); P.ton(pass && !discret() ? 'fete' : 'calme'); P.cadre(1); P.plot.regarde(0, 0); P.plot.humeur(pass ? 'content' : 'neutre'); if (!discret()) setTimeout(() => { if (!$('#s-serie').classList.contains('res')) return; P.plot.joue(pass ? 'joie' : 'pense'); if (pass && !calme()) P.confettis(); }, 320); requestAnimationFrame(syncRegion); }
    react(r, pass);
  },
  stop() { clearInterval(this.timer); taire(); this.range(); },
  /* la croix : un examen en cours ne se met pas en pause, on le dit avant de tout perdre */
  quitter(part) {
    const n = this.answers.length; if (!this.cfg || this.cfg.mode !== 'examen' || !n || !$('#sRes').hidden) return part();
    clearInterval(this.timer); const reste = this.deadline - performance.now();
    openSheet(`${tete('Quitter l’examen ?', 'Il ne se met pas en pause : ton score sera perdu.')}<button class="btn" id="sReste" data-close>Continuer l’examen</button><button class="lien rouge" id="sPart" data-close>Quitter</button>`, sh => {
      $('#sPart', sh).addEventListener('click', part);
      $('#sReste', sh).addEventListener('click', () => { this.vuA = 0; this.deadline = performance.now() + Math.max(4000, Math.min(20000, reste)); clearInterval(this.timer); this.timer = setInterval(() => this.tick(), 100); });
    });
  }
};
/* pour les tests automatisés */
if (typeof window !== 'undefined' && window.__expose) window.__serie = Serie;
