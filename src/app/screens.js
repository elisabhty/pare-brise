/* Écrans : salle (accueil), parcours (catalogue), fiche cours, s'entraîner (questions et conduite 3D), réserver (jourj.js). */
import { $, $$, esc, wait, haptic, store, shuffle, calme, but } from './util.js';
import { has3D, R, SALLE, STUDIO, Engine } from './world.js';
import { sign } from './signs.js';
import { THEMES, COURSES, SERIES, QUESTIONS, questionTheme, course, theme, coursesOf, courseNumber, etapes, seriesOfCourse, signsOfCourse, allQuestionIds } from './content.js';
import { piegeHTML, bindPieges, piegeDuJour } from './piege.js';
import { courseState, seriesBest, seriesTotal, toReview, mastered, nextCourse, coursActuel, doneCount, exams, maitrise, vuesSur, aTravailler } from './progress.js';
import { Voice, splitSentences, estimate } from './voice.js';
import { Sound } from './sound.js';
import { register, show, curtain } from './nav.js';
import { Player, setPlayerLinks, notes } from './player.js';
import { Serie, setSerieDone, drawExam, pointEnCours, duelEnCours } from './serie.js';
import { N_DEFI, defiRecu, lireLien, proposeDefi } from './duel.js';
import { Decoder } from './decoder.js';
import { Labels } from './labels.js';
import { Frame, prewarm } from './scenes.js';
import { roadmap } from './roadmap.js';
import { renderHomeExos, renderExos, Exos, practiceOf, defisOf, best as exoBest, starsHtml, icon, reprise, cleTest, NIVEAU } from './exos.js';
import { setupJourJ, renderJourJ, accueilJJ, pctPret, coursDuPoint } from './jourj.js';
import { renderNouveautes } from './nouveautes.js';
import { iso, today } from './dates.js';
import { setupLire, renderPieges, renderLexique } from './lire.js';
import { setupPlanning, renderPlanning, todayCardHTML, bindToday, getPlan, plannedDays, refreshBadge, launch, openSheet, coupe } from './planning.js';
import { refDe } from './planning-core.js';
import { getProfil, salut, avatarHTML, openProfil } from './profil.js';
import { weekHTML, streak, activeToday, FLAME } from './streak.js';
import { currentScreen } from './nav.js';
import { setupCoach, renderCoachAccueil, renderCoachEcran, rappelAccueil } from './coach.js';
import { MONDE, majMonde, lierAccueil, lierSurvol, rangActuel } from './parcours3d.js';
import { ouvrirSerie } from './fete.js';
import { memoLi } from './memo.js';

/* ---------- utilitaires d'affichage ---------- */
export const courseMinutes = c => Math.max(1, Math.round(c.scenes.reduce((a, s) => a + splitSentences(s.dire || '').reduce((b, t) => b + estimate(t) + 180, 0) + 450, 0) / 60000));
const qCount = c => (practiceOf(c.id) || { situations: [] }).situations.length;
const status = c => { const st = courseState(c.id); return st.done ? ['done', 'Terminé'] : c === nextCourse() ? ['now', st.scene > 0 ? 'En cours' : 'Prochain cours'] : st.scene > 0 ? ['started', 'En cours'] : ['todo', '']; };
const pct = (s, t) => (t ? Math.round(s / t * 100) : 0);
/* « Terminé » : le cours et sa pratique ; un cours vu dont la pratique attend le dit */
const aPratiquer = c => { const pr = practiceOf(c.id), b = pr && exoBest(pr.id); return !pr ? '' : !b ? 'faire' : b.score < NIVEAU ? 'refaire' : ''; };
const courseRow = (c, compact) => {
  const [st, tag] = status(c);
  return `<li class="${st}"><button data-go="fiche" data-arg="${c.id}"><span class="node num">${st === 'done' ? '✓' : courseNumber(c)}</span><div><b>${esc(c.titre)}</b><small>${compact ? esc(theme(c.theme).nom) : `${courseMinutes(c)} min · ${(c.chapitres || []).length} chapitres · ${qCount(c)} questions`}</small></div><span class="tag">${tag}</span></button></li>`;
};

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

/* ---------- SALLE (accueil) ---------- */
function renderHello() {
  const p = getProfil() || {}, n = streak();
  $('#helloT').innerHTML = p.prenom ? `<span class="ac-b">${salut()}, </span>${esc(p.prenom)}` : salut();
  $('#helloP').textContent = p.pseudo ? '@' + p.pseudo : '';
  $('#meAv').innerHTML = avatarHTML(p.perso || 'lea');
  const sp = $('#stkPill'); sp.innerHTML = `${FLAME}<b class="num">${n}</b>`; sp.className = 'stk-pill' + (n ? ' hot' : '') + (activeToday() ? ' done' : '');
  sp.setAttribute('aria-label', `${n} jour${n > 1 ? 's' : ''} de suite, voir ma série`);
  const f = doneCount(), t = COURSES.length; $('#acRn').textContent = f; $('#acRm').textContent = f > 1 ? 'cours vus sur' : 'cours vu sur'; $('#acRt').textContent = t; $('#acRb').style.transform = `scaleX(${Math.max(f / t, 0.012)})`; $('#acRoute').setAttribute('aria-label', `${f} cours terminés sur ${t}, voir la route`);
}
function renderHome() {
  const cp = coursDuPoint(), c = cp || coursActuel(), st = courseState(c.id);
  renderHello();
  renderCoachAccueil(renderHome);
  const plan = getPlan();
  $('#homeToday').innerHTML = plan ? todayCardHTML({ home: true }) : '';
  bindToday($('#homeToday'), renderHome, id => (id[0] === 'c' ? seatAndPlay(refDe(id)) : launch(id)));
  $('#nextC').hidden = !!plan;
  $('#homeStreak').innerHTML = weekHTML(plannedDays());
  refreshBadge();
  // le prochain cours, en carte : numéro, titre, où l'on en est, ce qui suit
  const enCours = st.scene > 0 && !st.done, nSc = c.scenes.length, ch = enCours ? ((c.scenes[Math.min(st.scene, nSc - 1)] || {}).ch || 0) : 0, nCh = (c.chapitres || []).length || 1;
  $('#ncNum').textContent = courseNumber(c);
  $('#heroEyebrow').textContent = `${cp ? 'À revoir en premier' : enCours ? 'Tu en es là' : 'Ton prochain cours'} · Cours ${courseNumber(c)} · ${courseMinutes(c)} min`;
  $('#ncTitle').textContent = c.titre;
  $('#heroLead').textContent = c.resume;
  $('#ncProg').hidden = !enCours; $('#ncBar').style.width = Math.round(st.scene / nSc * 100) + '%';
  const enDeux = !enCours && !st.done && coupe(c);
  $('#ncMeta').textContent = enDeux ? `En deux fois si tu veux : chapitres 1 et 2 (${courseMinutes({ scenes: c.scenes.slice(0, enDeux) })} min), puis la suite` : enCours ? `Chapitre ${ch + 1} sur ${nCh} · puis ${qCount(c)} questions en pratique` : `${nCh} chapitre${nCh > 1 ? 's' : ''}, puis ${qCount(c)} questions en pratique`;
  $('#takeSeat').textContent = enCours ? 'Reprendre le cours' : 'Lancer le cours';
  // il a déjà passé le code, ou eu un permis : il peut se tester avant de regarder le cours, et voir ce qui a changé
  { const px = practiceOf(c.id), t = $('#ncTest'); t.hidden = but() === 'code' || enCours || st.done || !px; if (px) { t.dataset.exo = px.id; const rt = reprise(cleTest(px.id)); t.textContent = rt ? `Reprendre mon test, question ${rt.rep.length + 1}` : 'Me tester d’abord'; } $('#homeNv').hidden = !['niveau', 'annule'].includes(but()); }
  const r = pctPret();
  $('#readyPct').textContent = r + ' %'; $('#readyBar').style.width = r + '%';
  const rev = toReview().length;
  $('#reviewCard').hidden = !rev;
  $('#readyGo').textContent = accueilJJ(); $('#readyCard .eyebrow').textContent = but() === 'niveau' ? 'Mon niveau' : 'Mon examen';
  $('#weekGo').textContent = plan ? 'Mon planning' : 'Créer mon planning';
  { const pj = piegeDuJour(id => courseState(id).done, c); $('#homePiege').innerHTML = pj ? piegeHTML(pj, { titre: 'Le piège du jour', lien: true }) : ''; bindPieges($('#homePiege')); }
  $('#reviewN').textContent = rev;
}
function courseRowData(c) {
  const [st, tag] = status(c);
  const reste = st === 'done' && aPratiquer(c);
  return { type: 'course', id: c.id, num: courseNumber(c), title: c.titre, sub: reste ? `Cours vu, pratique à ${reste}` : `${courseMinutes(c)} min · ${qCount(c)} questions`, status: st, tag: reste ? '' : tag, reste };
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

/* ---------- PARCOURS (catalogue) ---------- */
let filter = 'tous';
function renderParcours() {
  const total = COURSES.length, done = doneCount();
  $('#pStats').innerHTML = `<div><b class="num">${done}/${total}</b><span>cours vu${done > 1 ? 's' : ''}</span></div><div><b class="num">${mastered()}</b><span>questions maîtrisées</span></div><div><b class="num">${toReview().length}</b><span>à revoir</span></div>`;
  $('#pChips').innerHTML = [['tous', 'Tous']].concat(THEMES.map(t => [t.id, t.nom])).map(([id, n]) => { const k = id === 'tous' ? total : coursesOf(id).length; return `<button class="chipb sm" data-f="${id}" aria-pressed="${filter === id}">${esc(n)}<i class="num">${k}</i></button>`; }).join('');
  $$('#pChips .chipb').forEach(b => b.addEventListener('click', () => { Sound.ui('tap'); filter = b.dataset.f; renderParcours(); }));
  // « Tous » : la route suit les numéros, du cours 1 au dernier, avec un panneau à chaque changement de thème ;
  // un thème choisi : ses cours seulement
  const rows = [], n = c => courseNumber(c);
  const blocs = filter === 'tous' ? etapes() : [{ theme: filter, cours: coursesOf(filter) }];
  const vusThemes = {};
  blocs.forEach(({ theme: id, cours: list }) => {
    const a = list[0], z = list[list.length - 1];
    const repete = filter === 'tous' && blocs.filter(b => b.theme === id).length > 1;
    const suite = repete && vusThemes[id] ? ' (suite)' : '';
    vusThemes[id] = suite ? 'suite' : 'debut';
    const sub = !list.length ? 'Travaux en cours · bientôt' : filter !== 'tous' ? `${list.length} cours` : (list.length > 1 ? `Cours ${n(a)} à ${n(z)}` : `Cours ${n(a)}`) + (repete ? ` · ${list.length} cours ici, ${(k => `${k} autre${k > 1 ? 's' : ''}`)(coursesOf(id).length - list.length)} ${vusThemes[id] === 'suite' ? 'plus tôt' : 'plus loin'}` : '');
    rows.push({ type: 'theme', title: theme(id).nom + suite, sub, empty: !list.length });
    list.forEach(c => rows.push(courseRowData(c)));
  });
  roadmap($('#pList'), rows);
}

/* ---------- FICHE COURS ---------- */
let ficheId = null;
function renderFiche(id) {
  const c = course(id) || nextCourse(); ficheId = c.id;
  const st = courseState(c.id);
  drawPoster(c);
  $('#fEyebrow').textContent = `Cours ${courseNumber(c)} · ${theme(c.theme).nom}`;
  $('#fTitle').textContent = c.titre;
  $('#fResume').textContent = c.resume || '';
  $('#fFacts').innerHTML = `<div><b class="num">${courseMinutes(c)}</b><span>minute${courseMinutes(c) > 1 ? 's' : ''}</span></div><div><b class="num">${(c.chapitres || []).length}</b><span>chapitres</span></div><div><b class="num">${qCount(c)}</b><span>questions en pratique</span></div>`;
  // une pratique commencée se reprend d'ici, même si le cours n'est pas fini
  const px = practiceOf(c.id), enR = px && reprise(px.id), prat = enR ? 'reprendre' : st.done && aPratiquer(c);
  $('#fPlay').textContent = st.done ? 'Revoir le cours' : st.scene > 0 ? 'Reprendre le cours' : 'Lancer le cours'; $('#fPlay').classList.toggle('ghost', !!prat);
  { const b = $('#fPrat'); b.hidden = !prat; if (prat) { b.dataset.exo = practiceOf(c.id).id; b.textContent = enR ? `Reprendre la pratique : question ${Math.min(enR.rep.length + 1, enR.n)} sur ${enR.n}` : prat === 'refaire' ? 'Refaire la pratique' : 'Faire la pratique'; } }
  $('#fChapters').innerHTML = (c.chapitres || []).map((n, k) => `<li><button data-ch="${k}"><span class="cn">${k + 1}</span><b>${esc(n)}</b><small>${(n => `${n} scène${n > 1 ? 's' : ''}`)(c.scenes.filter(s => (s.ch || 0) === k).length)}</small></button></li>`).join('');
  $$('#fChapters button').forEach(b => b.addEventListener('click', () => { Voice.unlock(); Sound.init(); show('cours', { course: c.id, at: c.scenes.findIndex(s => (s.ch || 0) === +b.dataset.ch), play: true, slate: slateOf(c.id) }); }));
  const pr = practiceOf(c.id), pb = pr && exoBest(pr.id), defis = defisOf(c.id);
  { const b = $('#fTest'); b.hidden = !pr || st.done; if (pr) { b.dataset.exo = pr.id; const rt = reprise(cleTest(pr.id)); $('b', b).textContent = rt ? 'Reprendre mon test' : 'Tu connais déjà ? Me tester d’abord'; $('small', b).textContent = rt ? `Question ${Math.min(rt.rep.length + 1, rt.n)} sur ${rt.n}, tes réponses sont gardées` : `${pr.situations.length} questions : ${Math.ceil(pr.situations.length * 0.875)} bonnes réponses, et tu peux passer ce cours`; } }
  $('#fSeries').innerHTML = (pr ? `<li><button class="pr-card" data-exo="${pr.id}"><span class="pr-ic">${icon('examen')}</span><div><b>Pratique : ${esc(c.titre)}</b><small>${esc(pr.sous || `${pr.situations.length} questions`)}</small></div><span class="pr-r">${pb ? starsHtml(pb.score) : '<i>Lancer</i>'}</span></button></li>` : '')
    + defis.map(x => { const b = exoBest(x.id); return `<li><button class="cell sub" data-exo="${x.id}"><span class="cell-ic m-${x.meca}">${icon(x.meca)}</span><span class="cell-t"><b>${esc(x.titre)}</b><small>Défi 3D · ${esc(x.sous || '')}</small></span><span class="cell-r">${b ? starsHtml(b.score) : `<em>${esc(x.duree || '')}</em>`}</span></button></li>`; }).join('');
  $('#fMemo').innerHTML = (c.memo || []).map(memoLi).join('');
  $('#fMemoT').hidden = !(c.memo || []).length;
  $('#fPiege').innerHTML = piegeHTML(c); bindPieges($('#fPiege'));
  // les passages que l'élève a retenus pendant le cours (étoile du lecteur)
  const ns = notes().filter(n => n.c === c.id && n.i < c.scenes.length).sort((a, b) => a.i - b.i);
  $('#fNotesT').hidden = $('#fNotes').hidden = !ns.length;
  $('#fNotes').innerHTML = ns.map(n => `<li><button data-i="${n.i}" data-k="${n.k || 0}"><i>★</i><div><b>${esc(n.t)}</b><span>${esc(n.s)}</span></div></button></li>`).join('');
  $$('#fNotes button').forEach(b => b.addEventListener('click', () => { Voice.unlock(); Sound.init(); show('cours', { course: c.id, at: +b.dataset.i, k: +b.dataset.k, play: true, slate: slateOf(c.id) }); }));
}
export function startSerie(id, extra = {}) {
  const s = SERIES.get(id); if (!s) return;
  Serie.start(Object.assign({ titre: s.titre, ids: s.questions, mode: 'entrainement', serieId: s.id }, extra));
}

/* ---------- S'ENTRAÎNER : deux volets, les questions d'examen et la conduite en 3D ---------- */
let volet = 'questions';
function renderEntrainer(v) {
  if (v === 'questions' || v === 'conduite') volet = v;
  $$('#entSeg [data-volet]').forEach(b => { const on = b.dataset.volet === volet; b.setAttribute('aria-checked', on); b.setAttribute('aria-selected', on); });
  $('#entQ').hidden = volet !== 'questions'; $('#entC').hidden = volet !== 'conduite';
  if (volet === 'questions') renderHub(); else renderExos();
  renderCoachEcran(volet, '#entCoach', () => renderEntrainer());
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
function renderHub() {
  { const d = store.get('defi', null), fait = d && d.d === iso(today()); $('#hubDefi').classList.toggle('fait', !!fait);
    $('#hubDefiS').textContent = fait ? `Fait : ${d.n} sur ${d.total}. En refaire 5 ?` : aRappeler() ? `Dont 3 du cours ${courseNumber(aRappeler())}, pour ne pas l’oublier` : toReview().length ? 'Tes erreurs d’abord, puis les cours que tu as vus' : doneCount() || but() !== 'code' ? 'Tirées des cours que tu as vus' : 'Pour te lancer, sur le premier cours'; }
  { const g = duelEnCours(), d = defiRecu(), qui = d && (d.de ? `@${d.de}` : 'Un ami'); $('#hubDuelT').textContent = g ? 'Reprendre le défi' : d ? `${qui} te défie` : 'Défier un ami'; $('#hubDuelS').textContent = g ? `Question ${g.i + 1} sur ${g.ids.length}` : d ? `${d.total} questions, les mêmes que les siennes` : `${N_DEFI} questions, puis un lien à lui envoyer`; $('#hubDuel').classList.toggle('recu', !!d && !g); }
  const n = Math.min(20, allQuestionIds().length), rev = toReview();
  $('#hubExamN').textContent = n; $('#hubExamOk').textContent = `${Math.ceil(n * 35 / 40)}/${n}`;
  $('#hubReview').hidden = !rev.length; $('#hubReviewN').textContent = rev.length;
  const last = exams().slice(-1)[0];
  $('#hubLast').textContent = last ? `Dernier examen rapide : ${last.score}/${last.total}` : '';
  // les séries : les six premières, le reste sur demande ; le score seulement quand il existe
  const all = [...SERIES.values()], open = !!renderHub.open;
  $('#hubSeriesN').textContent = `${all.length} séries`;
  $('#hubSeries').innerHTML = all.map((s, k) => { const c = course(s.cours); const best = seriesBest(s.id), tot = seriesTotal(s.id); return `<li${!open && k >= 6 ? ' hidden' : ''}><button class="srow glass" data-s="${s.id}"><div><b>${esc(s.titre)}</b><small>${c ? `Cours ${courseNumber(c)} · ` : ''}${s.questions.length} questions</small></div>${best !== undefined ? `<span class="tag num">${best}/${tot}</span>` : '<span class="srow-go" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 6l6 6-6 6"/></svg></span>'}</button></li>`; }).join('');
  $('#hubSeriesMore').hidden = open || all.length <= 6;
  renderThemes();
  $$('#hubSeries [data-s]').forEach(b => b.addEventListener('click', () => startSerie(b.dataset.s, { retour: 'examen' })));
}

/* « Mes thèmes » : les 10 thèmes officiels de l'examen, les 3 plus fragiles d'abord (parmi ceux déjà travaillés) */
function renderThemes() {
  const host = $('#hubThemes'); if (!host) return;
  const qs = [...QUESTIONS.values()];
  const th = THEMES.map(t => { const ids = qs.filter(q => questionTheme(q) === t.id).map(q => q.id); return { t, ids, m: maitrise(ids), vus: vuesSur(ids) }; }).filter(x => x.ids.length);
  const travailles = th.filter(x => x.vus >= 3);
  if (!travailles.length) { host.innerHTML = ''; return; }
  const faibles = travailles.sort((a, b) => a.m - b.m).slice(0, 3);
  host.innerHTML = `<h2 class="h-sec">Mes thèmes les plus fragiles<small>${travailles.length} sur ${THEMES.length} travaillés</small></h2>
    <ul class="th-l">${faibles.map(x => { const p = Math.round(x.m * 100); return `<li><button class="glass" data-th="${esc(x.t.id)}"><span class="th-t"><b>${esc(x.t.nom)}</b><i class="th-bar"><b style="width:${Math.max(4, p)}%" class="${p >= 70 ? 'ok' : p >= 40 ? 'moy' : 'ko'}"></b></i></span><span class="th-p"><b class="num">${p} %</b> maîtrisé</span><span class="th-go">10 questions</span></button></li>`; }).join('')}</ul>`;
  $$('[data-th]', host).forEach(b => b.addEventListener('click', () => { const x = th.find(y => y.t.id === b.dataset.th); if (!x) return; haptic(); Sound.ui('tap'); Serie.start({ titre: x.t.nom, ids: shuffle(aTravailler(x.ids, 10)), mode: 'entrainement', retour: 'examen' }); }));
}

/* ---------- Enregistrement des écrans ---------- */
export function setupScreens() {
  // le choix du volet est collé en haut : un fond plein apparaît derrière lui seulement à ce moment-là
  { const e = $('#s-entrainer'), seg = $('#entSeg'); let seuil = 0; e.addEventListener('scroll', () => { if (!seg.classList.contains('colle')) seuil = seg.offsetTop - parseFloat(getComputedStyle(e).paddingTop); seg.classList.toggle('colle', e.scrollTop > Math.max(4, seuil - 1)); }, { passive: true }); }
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
  register('parcours', { world: 'monde', amb: 'salle', enter(prev) { renderParcours(); majMonde(); if (MONDE) { surv && surv.oublie(); if (prev === 'salle') MONDE.vue('survol', 900); else MONDE.net('survol'); } } });
  const carte = i => { const c = COURSES[i]; if (!c) return; const [st, tag] = status(c), k = $('#pvCarte'); k.className = 'pv-carte st-' + st; $('#pvN').textContent = st === 'done' ? '✓' : i + 1; $('#pvK').textContent = [`Étape ${i + 1} sur ${COURSES.length}`, tag || 'À venir'].join(' · '); $('#pvT').textContent = c.titre; k.dataset.id = c.id; $('#pvIci').hidden = i === rangActuel(); };
  const surv = lierSurvol({ choisir: carte, ouvrir: i => show('fiche', { arg: COURSES[i].id }) }); if (!MONDE) carte(rangActuel());
  $('#pvCarte').addEventListener('click', e => { haptic(); Sound.ui('tap'); show('fiche', { arg: e.currentTarget.dataset.id }); });
  $('#pvIci').addEventListener('click', () => { haptic(); Sound.ui('tap'); if (MONDE) MONDE.versBorne(rangActuel()); });
  lierAccueil(() => rappelAccueil());
  $('#stkPill').addEventListener('click', () => { haptic(); Sound.ui('tap'); ouvrirSerie(); });
  register('fiche', { world: 'salle', amb: 'salle', tab: 'parcours', enter(prev, o) {
    renderFiche(o.arg || ficheId || (Player.c && Player.c.id)); SALLE.focusScreen(1100);
    // la séance a de grandes chances de démarrer d'ici : sa première scène se prépare une fois la caméra posée
    const id = ficheId; clearTimeout(warmT); warmT = setTimeout(() => { if (ficheId === id) { const st = courseState(id); prewarm(course(id), st.done ? 0 : st.scene || 0); } }, 1300);
  } });
  register('cours', { world: 'route', amb: 'route', noTab: true, reframe: () => Frame.apply(),
    enter(prev, o) { if (o.course) { ficheId = o.course; R.reset(); Player.load(o.course, o.at > 0 ? o.at : (o.at === undefined ? courseState(o.course).scene || 0 : 0), !!o.play); if (o.play) Player.start(o.at, o.k); } },
    leave() { if (Engine.xfadeStop) Engine.xfadeStop(); Player.clearImg(); if (Player.mode === 'explore') Player.explore(false, false); Player.closeInfo(false); Player.pause(); Labels.clear(); if (Player.closeChapters) Player.closeChapters(); if (Player.closeText) Player.closeText(); $('#s-cours').classList.remove('immersif', 'explore', 'ralenti'); } });
  register('serie', { world: 'route', amb: null, noTab: true, tab: 'entrainer', enter() { R.reset(); }, leave() { Serie.stop(); } });
  register('entrainer', { world: 'monde', amb: 'salle', still: true, region: () => $('#s-entrainer'), enter(prev, o) { renderEntrainer(o && o.volet); } });
  $$('#entSeg [data-volet]').forEach(b => b.addEventListener('click', () => { if (b.dataset.volet === volet) return; haptic(); Sound.ui('tick'); renderEntrainer(b.dataset.volet); $('#s-entrainer').scrollTop = 0; }));
  register('pieges', { world: 'monde', amb: 'salle', still: true, tab: 'entrainer', region: () => $('#s-pieges'), enter() { renderPieges(); } });
  register('lexique', { world: 'monde', amb: 'salle', still: true, tab: 'entrainer', region: () => $('#s-lexique'), enter() { const f = $('#lxFiltre'); renderLexique(f ? f.value : ''); } });
  register('nouveautes', { world: 'monde', amb: 'salle', still: true, tab: prev => (['jourj', 'entrainer', 'salle'].includes(prev) ? prev : $('#nvRetour').dataset.go || 'entrainer'), region: () => $('#s-nouveautes'), enter(prev) { if (['jourj', 'entrainer', 'salle'].includes(prev)) { $('#nvRetour').dataset.go = prev; $('#nvRetourT').textContent = prev === 'salle' ? 'Accueil' : prev === 'jourj' ? (but() === 'niveau' ? 'Mon niveau' : 'Mon examen') : 'S’entraîner'; } renderNouveautes(); } });
  setupLire({ startSerie: cfg => Serie.start(cfg) });
  register('jourj', { world: 'monde', amb: 'salle', still: true, region: () => $('#s-jourj'), enter() { renderJourJ(true); } });
  setupJourJ();
  register('decodeur', { world: 'studio', amb: null, enter() { Decoder.paint(true); } });

  setPlayerLinks(id => Exos.run(id, 'fiche'), () => show('parcours'));
  setSerieDone(cfg => show(cfg.retour || 'examen', cfg.retourArg ? { arg: cfg.retourArg } : {}));
  Player.bindUI();
  Decoder.init(() => store.set('decoderUsed', true));

  $('#takeSeat').addEventListener('click', () => seatAndPlay((coursDuPoint() || coursActuel()).id));
  $('#fPlay').addEventListener('click', () => { Voice.unlock(); Sound.init(); const st = courseState(ficheId); show('cours', { course: ficheId, at: st.done ? 0 : undefined, play: true, slate: slateOf(ficheId) }); });
  $('#reviewCard').addEventListener('click', () => Serie.start({ titre: 'À revoir', ids: toReview().slice(0, 15), mode: 'entrainement', retour: 'salle' }));
  $('#hubDefi').addEventListener('click', () => { haptic(); Sound.ui('tap'); Serie.start({ titre: '5 questions', ids: defiIds(), mode: 'entrainement', retour: 'examen', defi: true }); });
  document.addEventListener('pb:point', () => { const g = pointEnCours(); Serie.start({ titre: 'Faire le point', ids: g ? g.ids : drawExam(20), garde: g, mode: 'entrainement', retour: 'jourj', point: true }); });
  $('#hubSeriesMore').addEventListener('click', () => { haptic(); renderHub.open = true; renderHub(); });
  // défi à un ami : on joue d'abord, on envoie ensuite
  const duel = d => { const g = duelEnCours(); Serie.start({ titre: 'Défi', ids: g ? g.ids : d ? d.ids : drawExam(N_DEFI), garde: g, mode: 'entrainement', retour: 'examen', duel: g ? g.duel || {} : d ? { n: d.n, de: d.de } : {} }); };
  $('#hubDuel').addEventListener('click', () => { haptic(); Sound.ui('tap'); duel(defiRecu()); });
  document.addEventListener('pb:ecran', e => { if (e.detail === 'salle') setTimeout(() => { if (currentScreen() === 'salle') proposeDefi(d => { store.set('duelEnCours', null); duel(d); }); }, 900); });
  addEventListener('hashchange', () => { if (lireLien()) show('salle', { force: true }); });
  $('#hubExam').addEventListener('click', () => Serie.start({ titre: 'Examen rapide', ids: drawExam(20), mode: 'examen', examen: true, retour: 'examen' }));
  $('#hubReview').addEventListener('click', () => Serie.start({ titre: 'À revoir', ids: toReview().slice(0, 15), mode: 'entrainement', retour: 'examen' }));
  $('#sLire').addEventListener('click', () => { haptic(); Serie.ecouter(); });
  $('#sQuit').addEventListener('click', () => { haptic(); Serie.quitter(() => { Serie.stop(); show(Serie.cfg && Serie.cfg.retour ? Serie.cfg.retour : 'examen', Serie.cfg && Serie.cfg.retourArg ? { arg: Serie.cfg.retourArg } : {}); }); });

  // regarder autour de soi dans la salle de code (fiche d'un cours)
  const v = $('#v-fiche'); let px = 0, py = 0, down = false;
  v.addEventListener('pointerdown', e => { down = true; px = e.clientX; py = e.clientY; SALLE.setDrag(true); });
  v.addEventListener('pointermove', e => { if (!down) return; SALLE.look(e.clientX - px, e.clientY - py); px = e.clientX; py = e.clientY; });
  const up = () => { down = false; SALLE.setDrag(false); };
  v.addEventListener('pointerup', up); v.addEventListener('pointercancel', up); v.addEventListener('pointerleave', up);
}
