/* Écrans : salle (accueil), parcours (catalogue), fiche cours, s'entraîner (questions et conduite 3D), réserver (jourj.js). */
import { $, $$, esc, fr, haptic, store, shuffle, calme, but } from './util.js';
import { has3D, R, SALLE, SIM, Engine } from './world.js';
import { sign } from './signs.js';
import { THEMES, COURSES, SERIES, QUESTIONS, questionTheme, course, theme, courseNumber, etapes, seriesOfCourse, signsOfCourse, allQuestionIds } from './content.js';
import { courseState, seriesBest, seriesTotal, toReview, nextCourse, coursActuel, doneCount, exams, maitrise, vuesSur, aTravailler } from './progress.js';
import { Voice, splitSentences, estimate } from './voice.js';
import { Sound } from './sound.js';
import { register, show, curtain } from './nav.js';
import { Player, setPlayerLinks, notes } from './player.js';
import { Serie, setSerieDone, drawExam, pointEnCours, duelEnCours } from './serie.js';
import { N_DEFI, defiRecu, lireLien, proposeDefi } from './duel.js';
import { Decoder } from './decoder.js';
import { Labels } from './labels.js';
import { Frame, prewarm } from './scenes.js';
import { Exos, practiceOf, defisOf, best as exoBest, stars, icon, reprise, cleTest, NIVEAU, pratiqueEnRoute, vitrine } from './exos.js';
import { setupJourJ, entreJourJ, quitteJourJ, coursDuPoint, points } from './jourj.js';
import { renderNouveautes } from './nouveautes.js';
import { iso, today } from './dates.js';
import { setupLire, renderPieges, renderLexique } from './lire.js';
import { setupPlanning, renderPlanning, todayInfo, nextItem, meta as metaDe, refreshBadge, launch, openSheet } from './planning.js';
import { refDe } from './planning-core.js';
import { getProfil, moiHTML, openProfil } from './profil.js';
import { streak, activeToday, FLAME } from './streak.js';
import { currentScreen } from './nav.js';
import { setupCoach, renderCoachAccueil, rappelAccueil } from './coach.js';
import { MONDE, majMonde, lierAccueil, lierSurvol, rangActuel } from './parcours3d.js';
import { ouvrirSerie } from './fete.js';
import { memoLi } from './memo.js';
import { CHEV, rang, ligne, pli } from './nu.js';

/* ---------- utilitaires d'affichage ---------- */
export const courseMinutes = c => Math.max(1, Math.round(c.scenes.reduce((a, s) => a + splitSentences(s.dire || '').reduce((b, t) => b + estimate(t) + 180, 0) + 450, 0) / 60000));
const qCount = c => (practiceOf(c.id) || { situations: [] }).situations.length;
/* « Terminé » : le cours et sa pratique ; un cours vu dont la pratique attend le dit */
const aPratiquer = c => { const pr = practiceOf(c.id), b = pr && exoBest(pr.id); return !pr ? '' : !b ? 'faire' : b.score < NIVEAU ? 'refaire' : ''; };
export function drawPoster(c = nextCourse()) {
  if (!has3D || !c) return;
  SALLE.setPoster((ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, w, h); g.addColorStop(0, '#2E7BFF'); g.addColorStop(1, '#0A2E8A');
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(255,255,255,.08)'; ctx.lineWidth = 1;
    for (let x = 0; x < w; x += 48) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke(); }
    for (let y = 0; y < h; y += 48) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke(); }
    const FONT = '"Inter Variable", -apple-system, "SF Pro Display", Arial, sans-serif';
    ctx.fillStyle = 'rgba(255,255,255,.72)'; ctx.font = `600 26px ${FONT}`;
    ctx.fillText(`Cours ${courseNumber(c)} · ${theme(c.theme).nom}`, 70, 110);
    ctx.fillStyle = '#FFFFFF';
    // un titre long rétrécit un peu : il ne descend jamais sur les panneaux du bas
    const coupeEn = px => { ctx.font = `800 ${px}px ${FONT}`; const L = []; let l = ''; c.titre.split(' ').forEach(wd => { const t = l ? l + ' ' + wd : wd; if (ctx.measureText(t).width > w - 140 && l) { L.push(l); l = wd; } else l = t; }); L.push(l); return L; };
    let px = 92, lines = coupeEn(px); if (lines.length > 2) { px = 74; lines = coupeEn(px); }
    const pas = Math.round(px * 1.087);
    lines.slice(0, 3).forEach((l, k) => ctx.fillText(l, 66, 120 + px + k * pas));
    ctx.fillStyle = 'rgba(255,255,255,.8)'; ctx.font = `500 26px ${FONT}`;
    ctx.fillText(`${courseMinutes(c)} min · ${(c.chapitres || []).length} chapitres · ${qCount(c)} questions`, 70, 120 + px + Math.min(3, lines.length) * pas - 22);
  });
  const ids = signsOfCourse(c).slice(0, 6); let n = 0; const imgs = [];
  ids.forEach((id, k) => { const im = new Image(); im.onload = () => { imgs[k] = im; if (++n === ids.length) SALLE.setPoster((ctx, w, h) => imgs.forEach((m, j) => m && ctx.drawImage(m, 70 + j * 96, h - 120, 80, 80))); }; im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(sign(id, 'width="160" height="160"')); });
}

/* ---------- Ce qu'il y a à faire, et le bouton qui va avec : une seule logique pour l'accueil, la route et la fiche ---------- */
/* un cours : { sur, titre, mot, fait(), part } */
function gesteDe(c) {
  const st = courseState(c.id), n = courseNumber(c), px = practiceOf(c.id), enR = px && reprise(px.id), nSc = c.scenes.length, min = courseMinutes(c), exo = () => Exos.run(px.id, currentScreen());
  if (enR) return { sur: `Pratique · ${Math.min(enR.rep.length + 1, enR.n)} sur ${enR.n}`, titre: c.titre, mot: 'Reprendre', fait: exo, part: enR.rep.length / enR.n };
  if (st.done && aPratiquer(c)) return { sur: `Pratique · Cours ${n}`, titre: c.titre, mot: aPratiquer(c) === 'refaire' ? 'Refaire' : 'Commencer', fait: exo };
  if (st.scene > 0 && !st.done) return { sur: `Cours ${n} · ${min} min`, titre: c.titre, mot: 'Reprendre', fait: () => lancer(c.id), part: st.scene / nSc, cours: true };
  return { sur: `Cours ${n} · ${min} min`, titre: c.titre, mot: st.done ? 'Revoir' : 'Commencer', fait: () => lancer(c.id), cours: true };
}
const lancer = id => { if (currentScreen() === 'salle') return seatAndPlay(id); Voice.unlock(); Sound.init(); const st = courseState(id); show('cours', { course: id, at: st.done ? 0 : undefined, play: true, slate: slateOf(id) }); };
/* la suite, tous parcours confondus : ce qui est commencé, puis la séance du jour, puis la pratique d'un cours vu, puis le prochain cours */
function laSuite() {
  const er = pratiqueEnRoute(), cEr = er && COURSES.find(x => practiceOf(x.id) && practiceOf(x.id).id === er.id); if (cEr) return Object.assign(gesteDe(cEr), { c: cEr });
  const ca = coursDuPoint() || coursActuel(), st = courseState(ca.id);
  if (but() === 'niveau' && !points().length) return { sur: '20 questions', titre: 'Faire le point', mot: pointEnCours() ? 'Reprendre' : 'Commencer', fait: () => document.dispatchEvent(new CustomEvent('pb:point')) };
  if (st.scene > 0 && !st.done) return Object.assign(gesteDe(ca), { c: ca });
  const i = todayInfo();
  if (i && i.s && i.reste.length) { const nx = nextItem(), m = metaDe(nx), c = nx[0] === 'c' && course(refDe(nx)); return { sur: `Aujourd’hui · ${i.items.length - i.reste.length + 1} sur ${i.items.length}`, titre: m.titre.replace(/^(Pratique|Questions)\s*:\s*/, ''), mot: 'Commencer', fait: () => (c ? lancer(c.id) : launch(nx)), c }; }
  const pr = COURSES.find(x => courseState(x.id).done && practiceOf(x.id) && !exoBest(practiceOf(x.id).id)); if (pr) return Object.assign(gesteDe(pr), { c: pr });
  if (doneCount() >= COURSES.length) return { sur: '40 questions', titre: 'Examen blanc', mot: 'Commencer', fait: () => Exos.run('x-exam-blanc', 'salle') };
  return Object.assign(gesteDe(ca), { c: ca });
}
const poseFil = (el, part) => { el.hidden = !part; if (part) el.firstElementChild.style.width = Math.max(3, Math.round(part * 100)) + '%'; };

/* ---------- ACCUEIL ---------- */
function renderHello() {
  const p = getProfil() || {}, n = streak(), fait = activeToday(), sp = $('#stkPill');
  $('#meAv').innerHTML = moiHTML(p);
  // la flamme : creuse tant que rien n'est fait aujourd'hui, pleine ensuite (la forme, pas seulement la couleur)
  sp.hidden = !n; sp.innerHTML = `${FLAME}<b class="num">${n}</b>`; sp.className = 'rond stk-pill' + (fait ? ' plein' : ' creux');
  sp.setAttribute('aria-label', `Ma série : ${n} jour${n > 1 ? 's' : ''} de suite, ${fait ? 'aujourd’hui c’est fait' : 'aujourd’hui à faire'}`);
}
let suiteA = null;
function renderHome() {
  renderHello(); renderCoachAccueil(renderHome); refreshBadge();
  const s = suiteA = laSuite(), rev = toReview().length, i = todayInfo(), px = s.c && s.cours && practiceOf(s.c.id), st = s.c && courseState(s.c.id);
  $('#ncK').textContent = s.sur; $('#ncTitle').textContent = s.titre; $('#takeSeat').textContent = s.mot; poseFil($('#ncProg'), s.part);
  // il a déjà passé le code, ou eu un permis : il peut se tester sans regarder le cours
  { const t = $('#ncTest'), rt = px && reprise(cleTest(px.id)); t.hidden = !px || but() === 'code' || st.scene > 0 || st.done; if (px) { t.dataset.exo = px.id; t.textContent = rt ? `Reprendre mon test · ${rt.rep.length + 1} sur ${rt.n}` : 'Me tester d’abord'; } }
  $('#homeRangs').innerHTML = [
    rev ? rang('Mes erreurs', { droite: rev, attr: 'data-erreurs', fort: true }) : '',
    doneCount() || i ? rang('Mon planning', { droite: i ? (i.s ? (i.reste.length ? `${i.reste.length} à faire` : 'Fait ✓') : 'Repos') : '', attr: 'data-go="planning"' }) : '',
    ['niveau', 'annule'].includes(but()) ? rang('Ce qui a changé', { attr: 'data-go="nouveautes"' }) : ''
  ].join('');
}
/* le rideau sombre de début de séance : numéro et titre du cours */
const slateOf = id => { const c = course(id); return c ? { k: `Cours ${courseNumber(c)}`, t: c.titre } : null; };
let seating = false, warmT = 0;
async function seatAndPlay(id) {
  if (seating) return; seating = true;
  Voice.unlock(); Sound.init(); haptic('heavy');
  /* le départ : Plot démarre, la caméra passe derrière lui, puis on s'assoit dans la salle. Toucher l'écran passe tout de suite au cours. */
  const ec = $('#s-salle'); ec.scrollTo({ top: 0, behavior: 'smooth' }); ec.classList.add('depart'); $('#tabbar').classList.add('depart');
  let passe = null; const saut = new Promise(r => { passe = () => r(); setTimeout(() => ec.addEventListener('pointerdown', passe, { once: true }), 500); });
  Sound.ui('whoosh');
  if (!calme() && MONDE && Engine.current === 'monde') {
    Engine.glisse(ec, 700);
    await Promise.race([saut, (async () => { await MONDE.partir(1250); Engine.xfade(460); Engine.world('salle'); SALLE.snapIdle(); await SALLE.takeSeat(); })()]);
  }
  ec.removeEventListener('pointerdown', passe);
  await curtain('Les lumières s’éteignent', async () => {
    ec.classList.remove('depart'); $('#tabbar').classList.remove('depart'); seating = false; if (MONDE) MONDE.net('face');
    await show('cours', { noCurtain: true, course: id, play: true });
  }, slateOf(id));
}

/* ---------- COURS : la route, une étape à la fois ; et la liste, en une feuille ---------- */
const ETAT = { fait: ['✓', 'Fait'], pratique: ['<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="2.2"/><path d="M12 4v5.6M4.8 14.8l5-2M19.2 14.8l-5-2"/></svg>', 'Cours vu, pratique à faire'], ici: ['', 'En cours'], todo: ['', 'À venir'] };
const etatDe = c => { const st = courseState(c.id); return st.done ? (aPratiquer(c) ? 'pratique' : 'fait') : c === coursActuel() || st.scene > 0 ? 'ici' : 'todo'; };
let etapeVue = null;
function poseEtape(i) {
  const c = COURSES[i]; if (!c) return; const g = gesteDe(c); etapeVue = c;
  $('#pvK').textContent = `${i + 1} sur ${COURSES.length}${etatDe(c) === 'fait' ? ' · Fait ✓' : ''}`; $('#pvT').textContent = c.titre; $('#pvGo').textContent = /^Pratique/.test(g.sur) ? 'Pratiquer' : g.mot; $('#pvIci').hidden = i === rangActuel();
}
function ouvreListe() {
  const blocs = etapes(), deja = {};
  openSheet(`<div class="bs-head"><h2>Les cours</h2></div><div class="liste">${blocs.map(b => { const suite = deja[b.theme]; deja[b.theme] = 1; return `<h3>${esc(theme(b.theme).nom)}${suite ? '<span class="vo"> (suite)</span>' : ''}</h3><ul class="rangs">${b.cours.map(c => { const e = etatDe(c); return `<li><button class="rang e-${e}" data-go="fiche" data-arg="${c.id}" data-close><i class="rg-n num" aria-label="${ETAT[e][1]}">${ETAT[e][0] || courseNumber(c)}</i><b>${esc(c.titre)}</b></button></li>`; }).join('')}</ul>`; }).join('')}</div>`,
    sh => { const ici = $('.e-ici', sh); if (ici) setTimeout(() => { sh.scrollTop = Math.max(0, ici.getBoundingClientRect().top - sh.getBoundingClientRect().top - 220); }, 60); });
}

/* ---------- FICHE D'UN COURS ---------- */
let ficheId = null, ficheG = null;
const etoilesTxt = b => { const n = stars(b.score); return '★'.repeat(n) + '☆'.repeat(3 - n); };
function renderFiche(id) {
  const c = course(id) || nextCourse(), n = courseNumber(c), st = courseState(c.id); ficheId = c.id; drawPoster(c);
  const g = ficheG = gesteDe(c), pr = practiceOf(c.id), pb = pr && exoBest(pr.id), aPrat = /^Pratique/.test(g.sur), sr = seriesOfCourse(c.id)[0], sb = sr && seriesBest(sr.id);
  $('#fK').textContent = aPrat ? g.sur : `Cours ${n} · ${courseMinutes(c)} min`; $('#fTitle').textContent = c.titre;
  $('#fPlay').textContent = aPrat && g.mot !== 'Reprendre' ? (g.mot === 'Refaire' ? 'Refaire la pratique' : 'Faire la pratique') : g.mot; poseFil($('#fFil'), g.part);
  { const b = $('#fTest'); b.hidden = !pr || st.done || st.scene > 0 || aPrat; if (pr) { b.dataset.exo = pr.id; const rt = reprise(cleTest(pr.id)); b.textContent = rt ? `Reprendre mon test · ${Math.min(rt.rep.length + 1, rt.n)} sur ${rt.n}` : 'Me tester d’abord'; } }
  const ns = notes().filter(x => x.c === c.id && x.i < c.scenes.length).sort((a, b) => a.i - b.i);
  const memo = (c.memo || []).length ? pli('À retenir', `<ul class="memo">${c.memo.map(memoLi).join('')}</ul>${c.piege ? `<div class="faux"><p><i aria-hidden="true">✕</i><span><span class="vo">Faux : </span>${fr(c.piege[0])}</span></p><p><i class="ok" aria-hidden="true">✓</i><span>${fr(c.piege[1])}</span></p></div>` : ''}`, { ouvert: st.done && !aPrat }) : '';
  $('#fRangs').innerHTML = (st.done && !aPrat ? memo : '')
    + (aPrat ? ligne('Revoir le cours', { droite: `${courseMinutes(c)} min`, attr: 'data-revoir' }) : pr ? ligne('Pratique 3D', { droite: pb ? etoilesTxt(pb) : pr.situations.length, attr: `data-exo="${pr.id}"` }) : '')
    + (sr ? ligne('Questions', { droite: sb !== undefined ? `${sb} sur ${seriesTotal(sr.id)}` : sr.questions.length, attr: `data-serie-c="${sr.id}"` }) : '')
    + defisOf(c.id).map(x => { const b = exoBest(x.id); return ligne(x.titre, { droite: b ? etoilesTxt(b) : 'Défi', attr: `data-exo="${x.id}"` }); }).join('')
    + pli('Chapitres', `<ol class="petits">${(c.chapitres || []).map((t, k) => `<li><button data-ch="${k}">${esc(t)}</button></li>`).join('')}</ol>`, { droite: (c.chapitres || []).length })
    + (ns.length ? pli('Mes passages', `<ul class="petits">${ns.map(x => `<li><button data-i="${x.i}" data-k="${x.k || 0}">★ ${esc(x.t)}</button></li>`).join('')}</ul>`, { droite: ns.length }) : '')
    + (st.done && !aPrat ? '' : memo);
  const va = (at, k) => { Voice.unlock(); Sound.init(); show('cours', { course: c.id, at, k, play: true, slate: slateOf(c.id) }); };
  $$('#fRangs [data-ch]').forEach(b => b.addEventListener('click', () => va(c.scenes.findIndex(x => (x.ch || 0) === +b.dataset.ch))));
  $$('#fRangs [data-i]').forEach(b => b.addEventListener('click', () => va(+b.dataset.i, +b.dataset.k)));
  $$('#fRangs [data-revoir]').forEach(b => b.addEventListener('click', () => { haptic(); va(0); }));
  $$('#fRangs [data-serie-c]').forEach(b => b.addEventListener('click', () => { haptic(); Sound.ui('tap'); startSerie(b.dataset.serieC, { retour: 'fiche', retourArg: c.id }); }));
}
export function startSerie(id, extra = {}) {
  const s = SERIES.get(id); if (!s) return;
  Serie.start(Object.assign({ titre: s.titre, ids: s.questions, mode: 'entrainement', serieId: s.id }, extra));
}

/* ---------- S'ENTRAÎNER : la prochaine pratique, en vrai derrière son titre ; puis une ligne par façon de s'entraîner ---------- */
let entrG = null;
function renderEntrainer() {
  const er = pratiqueEnRoute(), c = (er && COURSES.find(x => practiceOf(x.id) && practiceOf(x.id).id === er.id)) || COURSES.find(x => courseState(x.id).done && practiceOf(x.id) && !exoBest(practiceOf(x.id).id)) || COURSES.find(x => practiceOf(x.id) && !exoBest(practiceOf(x.id).id)) || COURSES[0];
  const px = practiceOf(c.id), enR = reprise(px.id), rev = toReview().length, d = store.get('defi', null), fait = d && d.d === iso(today()), gd = duelEnCours(), dr = defiRecu();
  entrG = px.id; $('#eK').textContent = `Cours ${courseNumber(c)}${enR ? ` · ${enR.rep.length + 1} sur ${enR.n}` : ''}`; $('#eT').textContent = c.titre; $('#eGo').textContent = enR ? 'Reprendre' : 'Conduire'; poseFil($('#eFil'), enR && enR.rep.length / enR.n);
  $('#eRangs').innerHTML = [
    rang('5 questions du jour', { droite: fait ? 'Fait ✓' : '', attr: 'data-e="defi"' }),
    rev ? rang('Mes erreurs', { droite: rev, attr: 'data-erreurs', fort: true }) : '',
    rang('Examen blanc', { droite: 40, attr: 'data-exo="x-exam-blanc"' }),
    rang('Examen rapide', { droite: 20, attr: 'data-e="rapide"' }),
    rang('Par thème', { attr: 'data-e="themes"' }),
    rang('Défis 3D', { attr: 'data-e="defis"' }),
    rang(gd ? 'Reprendre le défi' : dr ? `${dr.de ? `@${dr.de}` : 'Un ami'} te défie` : 'Défier un ami', { attr: 'data-e="duel"', fort: !!dr }),
    rang('Aide-mémoire', { attr: 'data-e="aide"' })
  ].join('');
  if (has3D) vitrine(px);
}
const feuilleRangs = (titre, corps, note = '') => openSheet(`<div class="bs-head"><h2>${titre}</h2>${note ? `<p>${note}</p>` : ''}</div>${corps}`, sh => $$('[data-th]', sh).forEach(b => b.addEventListener('click', () => { const ids = b.dataset.th.split(','); haptic(); Sound.ui('tap'); Serie.start({ titre: b.dataset.nom, ids: shuffle(aTravailler(ids, 10)), mode: 'entrainement', retour: 'examen' }); })));
function ouvreThemes() {
  const qs = [...QUESTIONS.values()], th = THEMES.map(t => { const ids = qs.filter(q => questionTheme(q) === t.id).map(q => q.id); return { t, ids, m: maitrise(ids), vus: vuesSur(ids) }; }).filter(x => x.ids.length).sort((a, b) => (b.vus >= 3) - (a.vus >= 3) || (a.vus >= 3 ? a.m - b.m : 0));
  feuilleRangs('Par thème', `<ul class="rangs">${th.map(x => { const p = Math.round(x.m * 100); return `<li><button class="rang" data-th="${x.ids.join(',')}" data-nom="${esc(x.t.nom)}" data-close><b>${esc(x.t.nom)}</b><span>${x.vus < 3 ? '' : p >= 70 ? 'Solide' : p >= 40 ? 'En route' : 'Fragile'}</span>${CHEV}</button></li>`; }).join('')}</ul>`);
}
function ouvreDefis() {
  const l = Exos.list().filter(e => e.meca !== 'examen' && e.meca !== 'decodeur');
  feuilleRangs('Défis 3D', `<ul class="rangs">${l.map(e => { const b = exoBest(e.id); return `<li><button class="rang" data-exo="${e.id}" data-close><i class="rg-i" aria-hidden="true">${icon(e.meca)}</i><b>${esc(e.titre)}</b><span>${b ? etoilesTxt(b) : ''}</span>${CHEV}</button></li>`; }).join('')}</ul>`);
}
const ouvreAide = () => feuilleRangs('Aide-mémoire', `<ul class="rangs">${[['pieges', 'Les pièges'], ['lexique', 'Lexique'], ['nouveautes', 'Ce qui a changé'], ['decodeur', 'Décodeur de panneaux']].map(([g, n]) => `<li><button class="rang" data-go="${g}" data-close><b>${n}</b>${CHEV}</button></li>`).join('')}</ul>`);
function ouvreRapide() {
  const n = Math.min(20, allQuestionIds().length), der = exams().slice(-1)[0];
  openSheet(`<div class="bs-head"><h2>Examen rapide</h2><p>${n} questions, 20 secondes chacune.<br>${Math.ceil(n * 35 / 40)} bonnes réponses pour réussir.${der ? `<br>La dernière fois : ${der.score} sur ${der.total}.` : ''}</p></div><button class="btn" id="rapGo" data-close>Commencer</button>`, sh => $('#rapGo', sh).addEventListener('click', () => { haptic(); Serie.start({ titre: 'Examen rapide', ids: drawExam(20), mode: 'examen', examen: true, retour: 'examen' }); }));
}
const DEFI = 5;
/* un cours vu il y a trois jours ou plus et pas encore rappelé : 3 de ses questions entrent dans les 5 du jour (réunion n° 2) */
function aRappeler() {
  const r = store.get('rappels', {}) || {}, t = Date.now();
  return COURSES.map(c => ({ c, s: courseState(c.id) })).filter(({ c, s }) => s.done && s.t && t - s.t > 3 * 86400000 && !(r[c.id] >= s.t)).sort((a, b) => a.s.t - b.s.t).map(x => x.c)[0] || null;
}
function defiIds() {
  const rap = aRappeler();
  const vus = COURSES.filter(c => courseState(c.id).done || seriesBest((seriesOfCourse(c.id)[0] || {}).id) !== undefined).map(c => c.id), rev = toReview().filter(id => QUESTIONS.has(id));
  const base = [...QUESTIONS.values()].filter(q => (vus.length ? vus.includes(q.cours) : but() === 'code' ? q.cours === COURSES[0].id : true)).map(q => q.id);
  const vieux = rap ? aTravailler([...QUESTIONS.values()].filter(q => q.cours === rap.id).map(q => q.id), 3) : [];
  if (rap) store.set('rappels', Object.assign({}, store.get('rappels', {}), { [rap.id]: Date.now() }));
  return [...new Set(vieux.concat(shuffle(rev).slice(0, DEFI), aTravailler(base, DEFI * 2)))].slice(0, DEFI);
}
/* ---------- Enregistrement des écrans ---------- */
export function setupScreens() {
  register('salle', { world: 'monde', amb: 'salle', tab: 'salle', enter(prev) { renderHome(); drawPoster(nextCourse()); majMonde({ roule: true }); if (MONDE) { if (prev === 'parcours') MONDE.vue('face', 900); else MONDE.net('face'); if (prev !== 'salle') setTimeout(() => { if (currentScreen() === 'salle' && !MONDE.enRoute) MONDE.plot.joue('coucou'); }, 700); } } });
  register('planning', { world: 'monde', amb: 'salle', still: true, tab: 'salle', region: () => $('#s-planning'), enter() { renderPlanning(); } });
  document.addEventListener('pb:replanifie', () => renderPlanning());
  setupCoach({ minutes: courseMinutes });
  // une activité du planning s'ouvre là où elle vit, et revient à l'écran d'où on l'a lancée
  setupPlanning({ minutesCours: courseMinutes, ouvrir(kind, ref) {
    const from = currentScreen() || 'planning';
    if (kind === 'cours') { Voice.unlock(); Sound.init(); show('cours', { course: ref, play: true, slate: slateOf(ref) }); }
    else if (kind === 'serie') startSerie(ref, { retour: from });
    else Exos.run(ref, from);
  } });
  $('#meBtn').addEventListener('click', () => { haptic(); Sound.ui('tap'); openProfil(openSheet, renderHome); });
  document.addEventListener('pb:profil', () => { if (currentScreen() === 'salle') renderHello(); });
  register('parcours', { world: 'monde', amb: 'salle', enter(prev) { poseEtape(rangActuel()); majMonde(); if (MONDE) { surv && surv.oublie(); if (prev === 'salle') MONDE.vue('survol', 900); else MONDE.net('survol'); } } });
  const surv = lierSurvol({ choisir: poseEtape, ouvrir: i => show('fiche', { arg: COURSES[i].id }) });
  $('#pvGo').addEventListener('click', () => { haptic(); Sound.ui('tap'); if (etapeVue) gesteDe(etapeVue).fait(); });
  $('#pvT').addEventListener('click', () => { haptic(); if (etapeVue) show('fiche', { arg: etapeVue.id }); });
  $('#pvListe').addEventListener('click', () => { haptic(); Sound.ui('tap'); ouvreListe(); });
  $('#pvIci').addEventListener('click', () => { haptic(); Sound.ui('tap'); if (MONDE) MONDE.versBorne(rangActuel()); });
  lierAccueil(() => rappelAccueil());
  $('#stkPill').addEventListener('click', () => { haptic(); Sound.ui('tap'); ouvrirSerie({ jouer: () => Serie.start({ titre: '5 questions du jour', ids: defiIds(), mode: 'entrainement', retour: 'salle', defi: true }) }); });
  register('fiche', { world: 'salle', amb: 'salle', tab: 'parcours', enter(prev, o) {
    renderFiche(o.arg || ficheId || (Player.c && Player.c.id)); SALLE.focusScreen(1100);
    // la séance a de grandes chances de démarrer d'ici : sa première scène se prépare une fois la caméra posée
    const id = ficheId; clearTimeout(warmT); warmT = setTimeout(() => { if (ficheId === id) { const st = courseState(id); prewarm(course(id), st.done ? 0 : st.scene || 0); } }, 1300);
  } });
  register('cours', { world: 'route', amb: 'route', noTab: true, reframe: () => Frame.apply(),
    enter(prev, o) { if (o.course) { ficheId = o.course; R.reset(); Player.load(o.course, o.at > 0 ? o.at : (o.at === undefined ? courseState(o.course).scene || 0 : 0), !!o.play); if (o.play) Player.start(o.at, o.k); } },
    leave() { if (Engine.xfadeStop) Engine.xfadeStop(); Player.clearImg(); if (Player.mode === 'explore') Player.explore(false, false); Player.closeInfo(false); Player.pause(); Labels.clear(); if (Player.closeChapters) Player.closeChapters(); if (Player.closeText) Player.closeText(); if (Player.closeTools) Player.closeTools(); Player.fete(false); $('#s-cours').classList.remove('immersif', 'explore', 'ralenti'); } });
  register('serie', { world: 'route', amb: null, noTab: true, tab: 'entrainer', enter() { R.reset(); }, leave() { Serie.stop(); } });
  register('entrainer', { world: 'sim', amb: 'salle', enter() { renderEntrainer(); }, leave(vers) { if (SIM && vers !== 'exo') SIM.slow(1, 0); } });
  $('#eGo').addEventListener('click', () => { haptic(); Sound.ui('tap'); Exos.run(entrG, 'entrainer', { direct: true }); });
  $('#eRangs').addEventListener('click', e => { const b = e.target.closest('[data-e]'); if (!b) return; haptic(); Sound.ui('tap'); ({ defi: () => Serie.start({ titre: '5 questions du jour', ids: defiIds(), mode: 'entrainement', retour: 'examen', defi: true }), rapide: ouvreRapide, themes: ouvreThemes, defis: ouvreDefis, duel: () => duel(defiRecu()), aide: ouvreAide })[b.dataset.e](); });
  register('pieges', { world: 'monde', amb: 'salle', still: true, tab: 'entrainer', region: () => $('#s-pieges'), enter() { renderPieges(); } });
  register('lexique', { world: 'monde', amb: 'salle', still: true, tab: 'entrainer', region: () => $('#s-lexique'), enter() { const f = $('#lxFiltre'); renderLexique(f ? f.value : ''); } });
  register('nouveautes', { world: 'monde', amb: 'salle', still: true, tab: prev => (['jourj', 'entrainer', 'salle'].includes(prev) ? prev : $('#nvRetour').dataset.go || 'entrainer'), region: () => $('#s-nouveautes'), enter(prev) { if (['jourj', 'entrainer', 'salle'].includes(prev)) { $('#nvRetour').dataset.go = prev; } renderNouveautes(); } });
  setupLire({ startSerie: cfg => Serie.start(cfg) });
  register('jourj', { world: 'monde', amb: 'salle', enter() { entreJourJ(); }, leave() { quitteJourJ(); } });
  setupJourJ();
  register('decodeur', { world: 'studio', amb: null, tab: 'entrainer', enter() { Decoder.paint(true); } });

  setPlayerLinks(id => Exos.run(id, 'fiche'), id => show('fiche', { arg: id }));
  setSerieDone(cfg => show(cfg.retour || 'examen', cfg.retourArg ? { arg: cfg.retourArg } : {}));
  Player.bindUI();
  Decoder.init(() => store.set('decoderUsed', true));

  $('#takeSeat').addEventListener('click', () => { haptic(); (suiteA || laSuite()).fait(); });
  document.addEventListener('click', e => { const b = e.target.closest('[data-erreurs]'); if (!b) return; haptic(); Sound.ui('tap'); Serie.start({ titre: 'Mes erreurs', ids: toReview().slice(0, 15), mode: 'entrainement', retour: currentScreen() === 'entrainer' ? 'examen' : (currentScreen() || 'salle') }); });
  $('#fPlay').addEventListener('click', () => { haptic(); if (ficheG) ficheG.fait(); });
  document.addEventListener('pb:sans3d', e => { const s = e.detail && seriesOfCourse(e.detail)[0]; if (s) startSerie(s.id, { retour: 'fiche', retourArg: e.detail }); else Serie.start({ titre: 'Questions', ids: drawExam(20), mode: 'entrainement', retour: 'examen' }); });
  document.addEventListener('pb:point', () => { const g = pointEnCours(); Serie.start({ titre: 'Faire le point', ids: g ? g.ids : drawExam(20), garde: g, mode: 'entrainement', retour: 'jourj', point: true }); });
  // défi à un ami : on joue d'abord, on envoie ensuite
  const duel = d => { const g = duelEnCours(); Serie.start({ titre: 'Défi', ids: g ? g.ids : d ? d.ids : drawExam(N_DEFI), garde: g, mode: 'entrainement', retour: 'examen', duel: g ? g.duel || {} : d ? { n: d.n, de: d.de } : {} }); };
  document.addEventListener('pb:ecran', e => { if (e.detail === 'salle') setTimeout(() => { if (currentScreen() === 'salle') proposeDefi(d => { store.set('duelEnCours', null); duel(d); }); }, 900); });
  addEventListener('hashchange', () => { if (lireLien()) show('salle', { force: true }); });
  $('#sLire').addEventListener('click', () => { haptic(); Serie.ecouter(); });
  $('#sQuit').addEventListener('click', () => { haptic(); Serie.quitter(() => { Serie.stop(); show(Serie.cfg && Serie.cfg.retour ? Serie.cfg.retour : 'examen', Serie.cfg && Serie.cfg.retourArg ? { arg: Serie.cfg.retourArg } : {}); }); });

  // regarder autour de soi dans la salle de code (fiche d'un cours)
  const v = $('#v-fiche'); let px = 0, py = 0, down = false;
  v.addEventListener('pointerdown', e => { down = true; px = e.clientX; py = e.clientY; SALLE.setDrag(true); });
  v.addEventListener('pointermove', e => { if (!down) return; SALLE.look(e.clientX - px, e.clientY - py); px = e.clientX; py = e.clientY; });
  const up = () => { down = false; SALLE.setDrag(false); };
  v.addEventListener('pointerup', up); v.addEventListener('pointercancel', up); v.addEventListener('pointerleave', up);
}
