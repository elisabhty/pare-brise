/* Écrans : salle (accueil), parcours (catalogue), fiche cours, s'entraîner (questions et conduite 3D), réserver (jourj.js). */
import { $, $$, esc, fr, haptic, store, shuffle, calme, but, resteTxt } from './util.js';
import { has3D, R, SALLE, SIM, Engine } from './world.js';
import { sign } from './signs.js';
import { THEMES, COURSES, SERIES, QUESTIONS, question, questionTheme, course, theme, courseNumber, etapeDe, seriesOfCourse, signsOfCourse, allQuestionIds } from './content.js';
import { courseState, seriesBest, seriesTotal, toReview, erreurs, erreursDe, dues, sues, anciennes, seance, nextCourse, doneCount, exams, maitrise, vuesSur, aTravailler } from './progress.js';
import { choisis } from './niveau-core.js';
import { suite, direSemaine, minutes, N_RAPPEL, N_RETOUR } from './suite-core.js';
import { Voice, splitSentences } from './voice.js';
import { duree as dureeScene } from './rythme.js';
import { Sound } from './sound.js';
import { register, show, curtain } from './nav.js';
import { Player, setPlayerLinks, notes } from './player.js';
import { Serie, setSerieDone, drawExam, pointEnCours, duelEnCours } from './serie.js';
import { N_DEFI, defiRecu, lireLien, proposeDefi } from './duel.js';
import { Decoder } from './decoder.js';
import { Labels } from './labels.js';
import { Frame, prewarm } from './scenes.js';
import { Exos, practiceOf, defisOf, best as exoBest, stars, icon, reprise, bilanEnRoute, cleTest, pratiqueEnRoute, vitrine, trajetDe } from './exos.js';
import { setupJourJ, entreJourJ, quitteJourJ, coursDuPoint, points, getJJ, niveauActuel } from './jourj.js';
import { etape as etapeJJ, joursAvant, heureFr } from './jourj-core.js';
import { respirer } from './respire.js';
import { erreursParCours } from './diagnostic.js';
import { renderNouveautes } from './nouveautes.js';
import { today, fromIso, diffD } from './dates.js';
import { setupLire, renderPieges, renderLexique } from './lire.js';
import { setupPlanning, renderPlanning, todayInfo, nextItem, meta as metaDe, refreshBadge, launch, openSheet } from './planning.js';
import { refDe } from './planning-core.js';
import { getProfil, moiHTML, openProfil } from './profil.js';
import { streak, activeToday, joursActifs, lastActive, prochaine, FLAME } from './streak.js';
import { currentScreen } from './nav.js';
import { setupCoach, renderCoachAccueil, rappelAccueil } from './coach.js';
import { MONDE, majMonde, lierAccueil, lierSurvol, rangActuel, versBorne } from './parcours3d.js';
import { chemin, coursIci, suivant, faits, sautes, idsBilan, cleBilan, BILAN, posePriorite } from './parcours.js';
import { temps, compte, N_BILAN, BILAN_OK } from './chemin-core.js';
import { poseFrise, deuxTemps, ensuite, ouvreChemin, compteHTML } from './chemin.js';
import { ouvrirSerie, semaine } from './fete.js';
import { memoLi } from './memo.js';
import { etoiles, CHEV, ligne, cmd, tete, poseJauge, ajuste } from './nu.js';
import { ICO } from './icones.js';
import { ouEnEst } from './auvolant.js';

/* ---------- utilitaires d'affichage ---------- */
/* les minutes d'un cours ; de : à partir de cette scène (ce qu'il reste) */
export const courseMinutes = (c, de = 0) => Math.max(1, Math.round(c.scenes.slice(de).reduce((a, s) => a + dureeScene(Object.assign({}, s, { sents: splitSentences(s.dire || '') }), Voice.pose), 0) / 60000));
export function drawPoster(c = nextCourse()) {
  if (!has3D || !c) return;
  const ids = signsOfCourse(c).slice(0, 6), fond = (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, w, h); g.addColorStop(0, '#2E7BFF'); g.addColorStop(1, '#0A2E8A'); ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    // un cours sans panneau : son numéro, en grand
    if (!ids.length) { ctx.fillStyle = '#FFFFFF'; ctx.font = '800 330px "Barlow", -apple-system, Arial, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(String(courseNumber(c)), w * 0.44, h * 0.53); ctx.textAlign = 'start'; ctx.textBaseline = 'alphabetic'; }
  };
  SALLE.setPoster(fond);
  const par = ids.length > 3 ? 3 : Math.max(1, ids.length), rangees = Math.ceil(ids.length / par); let n = 0; const imgs = [];
  ids.forEach((id, k) => { const im = new Image(); im.onload = () => { imgs[k] = im; if (++n === ids.length) SALLE.setPoster((ctx, w, h) => { const t = Math.min((w * 0.74) / par, (h - 90) / rangees) - 26, y0 = h * 0.47 - (rangees * (t + 26) - 26) / 2, bord = j => { const n = Math.floor(j / par) < rangees - 1 ? par : ids.length - par * (rangees - 1); return w * 0.45 - (n * (t + 26) - 26) / 2; }; imgs.forEach((m, j) => m && ctx.drawImage(m, bord(j) + (j % par) * (t + 26), y0 + Math.floor(j / par) * (t + 26), t, t)); }); }; im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(sign(id, 'width="320" height="320"')); });
}

/* ---------- Ce qu'il y a à faire, et le bouton qui va avec : une seule logique pour l'accueil, la route et la fiche ---------- */
/* un cours se fait en deux temps : la vidéo (ou la route, quand il se conduit), puis la pratique */
const NOMS = ['Vidéo', 'Pratique'], nomsDe = c => (has3D && trajetDe(c.id) ? ['Au volant', 'Pratique'] : NOMS);
const etatCours = c => chemin().L.find(l => l.id === c.id);
/* ce qui est commencé dit ce qu'il en reste : « reste 2 min », « reste 11 questions » */
const entamee = c => { const st = courseState(c.id); return !st.done && st.scene > 0; }, resteV = c => { const st = courseState(c.id); return st.reste ? resteTxt(st.reste) : `reste ${courseMinutes(c, st.scene)} min`; }, resteQ = r => { const k = Math.max(1, r.n - r.rep.length); return `reste ${k} question${k > 1 ? 's' : ''}`; };
const nbErr = k => `${k} erreur${k > 1 ? 's' : ''}`;
/* { sur, titre, mot, fait(), part } ; quel : 1, le premier temps ; 2, le second ; sinon celui qui est à faire */
function gesteDe(c, quel = 0, l = etatCours(c)) {
  const n = courseNumber(c), px = practiceOf(c.id), enR = px && reprise(px.id), vv = has3D && trajetDe(c.id), rv = vv && reprise(vv.id), t = quel || temps(l) || (px ? 2 : 1), st = courseState(c.id), min = vv ? vv.minutes : courseMinutes(c);
  // ratée : on ne refait que ce qui était faux, ici comme à l'accueil ; tout corrigé, la leçon est faite
  const er = t === 2 && px && l.refaire && !enR ? erreursDe(c.id) : [];
  if (er.length) return { t, sur: `Cours ${n} · ${nbErr(er.length)}`, titre: c.titre, mot: er.length > 1 ? 'Refaire mes erreurs' : 'Refaire mon erreur', fait: () => ouvreListe3D({ titre: c.titre, genre: 'reprise', ids: er.slice(0, 10) }, currentScreen()) };
  if (t === 2 && px) return { t, sur: `Cours ${n} · Pratique, ${enR ? resteQ(enR) : `${px.situations.length} questions`}`, titre: c.titre, mot: enR ? 'Reprendre la pratique' : l.deux || l.refaire ? 'Refaire la pratique' : 'Faire la pratique', part: enR ? enR.rep.length / enR.n : undefined,
    // avant la vidéo, la pratique sert de test : réussie, elle valide le cours
    fait: () => Exos.run(px.id, currentScreen(), { test: !l.un && !enR }) };
  // un cours qui se conduit : pas de film, un trajet (la vidéo reste sur la fiche)
  if (vv) return { t: 1, sur: rv ? `Cours ${n} · ${Math.round(rv.rep.length / rv.n * 100)} % de la route` : `Cours ${n} · Au volant, ${min} min`, titre: c.titre, mot: rv ? 'Reprendre le volant' : l.un ? 'Reconduire' : 'Prendre le volant', fait: () => lancer(c.id), cours: true, part: rv ? rv.rep.length / rv.n : undefined };
  return { t: 1, sur: `Cours ${n} · Vidéo, ${entamee(c) ? resteV(c) : `${min} min`}`, titre: c.titre, part: entamee(c) ? l.part : undefined, mot: st.scene > 0 && !st.done ? 'Reprendre la vidéo' : st.done ? 'Revoir la vidéo' : 'Voir la vidéo', fait: () => lancer(c.id), cours: true };
}
/* sous le titre : les deux temps, leur durée tant qu'ils sont à faire */
const pasDe = (c, l, la = true) => { const px = practiceOf(c.id), vv = has3D && trajetDe(c.id), r = px && reprise(px.id), k = l.un && !vv ? sautes(c).n : 0, er = l.refaire ? erreursDe(c.id).length : 0; return deuxTemps(nomsDe(c), l, [l.un ? (k ? `${k} <em>chapitre${k > 1 ? 's' : ''} </em>sauté${k > 1 ? 's' : ''}` : '') : vv ? `${vv.minutes} min` : entamee(c) ? resteV(c) : `${courseMinutes(c)} min`, r ? resteQ(r) : l.deux || !px ? '' : er ? nbErr(er) : `${px.situations.length} questions`], la); };
const lierPas = (host, c) => $$('[data-temps]', host).forEach(b => b.addEventListener('click', () => { haptic(); Sound.ui('tap'); gesteDe(c, +b.dataset.temps).fait(); }));
/* le bilan d'une étape : dix questions de ses cours, huit justes et elle est validée */
function lanceBilan(e, retour = currentScreen()) { ouvreListe3D({ titre: 'Bilan', genre: 'bilan', cle: cleBilan(e.id), etape: e.nom, ids: idsBilan(e) }, retour); }
const lancer = id => { const vv = has3D && trajetDe(id); if (currentScreen() === 'salle') return seatAndPlay(id); if (vv) return Exos.run(vv.id, currentScreen()); Voice.unlock(); Sound.init(); const st = courseState(id); show('cours', { course: id, at: st.done ? sautes(course(id)).ou : undefined, play: true, slate: slateOf(id) }); };
/* ---------- la suite, tous parcours confondus : ce que l'accueil propose (la règle est dans suite-core.js, testée à part) ---------- */
const ouvreListe3D = (o, retour) => Exos.liste(o, retour).then(ok => { if (!ok) Serie.start({ titre: o.titre, ids: o.ids, mode: 'entrainement', retour }); });
const enSalle = o => ouvreListe3D(o, 'salle');
/* le cours dont la pratique a été ratée un autre jour, et qui garde des erreurs : le même que sur la route (chemin-core.js) */
function aReprendre(C) { const l = C.L.find(x => x.relance && !x.bilan && !x.deux), c = l && course(l.id); return c ? { c, ids: erreursDe(c.id).slice(0, 10) } : null; }
export function etatSuite() {
  const C = chemin(), jj = getJJ(), er = pratiqueEnRoute(), cEr = er && COURSES.find(x => practiceOf(x.id) && practiceOf(x.id).id === er.id && !(C.L.find(l => l.id === x.id) || {}).deux),   // une pratique déjà réussie, refaite puis quittée, ne passe pas devant la suite
    la = C.i >= 0 ? C.L[C.i] : null, bl = la && BILAN(la.id), ca = coursIci(), st = courseState(ca.id), i = todayInfo(), fait = seance(), du = dues(), rp = aReprendre(C), n = niveauActuel();
  const pr = la && !la.bilan && la.un ? course(la.id) : null, l = lastActive(), actif = activeToday();
  let plan = null; if (i && i.s && i.reste.length) { const nx = nextItem(), c = nx[0] === 'c' && course(refDe(nx)), c1 = c || (nx.startsWith('x:p-') && course(refDe(nx).slice(2))), g = c1 && gesteDe(c1, c ? 1 : 2), auj = t => `Aujourd’hui · ${t}`;
    // ce que c'est, et combien de temps ; « 1 sur 6 » se lisait « un de fait sur six » (Mireille)
    plan = { sur: auj(g ? g.sur.replace(/^Cours \d+ · /, '') : nx[0] === 'b' ? '40 questions' : nx[0] === 'e' ? `Bilan, ${N_BILAN} questions` : `${metaDe(nx).min} min`), titre: metaDe(nx).titre.replace(/^(Pratique|Questions|Bilan)\s*:\s*/, ''), mot: g ? g.mot : 'Commencer', nx, c, e: nx[0] === 'e' ? BILAN('bilan:' + refDe(nx)) : null }; }
  return { but: but(), pointFait: !!points().length, pointEnCours: !!pointEnCours(), jj: { etape: etapeJJ(jj, today(), n.pret), j: joursAvant(jj, today()), heure: jj.resa ? heureFr(jj.resa.h) : '', neph: jj.neph, resa: !!jj.resa },
    enRoute: cEr || null, coursEnCours: st.scene > 0 && !st.done, actif, absence: !actif && l ? diffD(fromIso(l), today()) : 0, rdv: prochaine(),
    finie: actif && (i ? (i.s ? !i.reste.length : true) : !!(fait.pratique || fait.blanc || fait.bilan)), sues: sues(5).length, dues: du.length, rappelFait: !!(fait.rappel || fait.retour), repriseFaite: !!fait.reprise, erreursFaites: !!(fait.erreurs || fait.reprise),
    reprise: rp ? { num: courseNumber(rp.c), titre: rp.c.titre, n: rp.ids.length, ids: rp.ids } : null, plan, pratique: pr || null, bilan: bl ? { num: bl.num, nom: bl.nom, refaire: la.refaire, reste: (r => (r ? r.n - r.rep.length : 0))(bilanEnRoute(cleBilan(bl.id))) } : null, fini: C.i < 0, coursVus: faits(), coursTotal: COURSES.length,
    erreurs: erreurs().length, blancFait: !!fait.blanc, dernier: n.dernier, reussis: n.reussis, pret: n.pret, prochain: { titre: bl ? `Bilan · ${bl.nom}` : (pr || ca).titre }, conduite: has3D && but() === 'conduire' ? ouEnEst() : null };
}
function laSuite(encore = false) {
  const e = etatSuite(); e.encore = encore; const s = suite(e), ca = coursIci();
  if (s.k === 'pratique') { const c = e.enRoute || e.pratique; return Object.assign(gesteDe(c), { c }); }
  if (s.k === 'cours') return Object.assign(gesteDe(ca), { c: ca });
  const F = {
    jourj: () => show('jourj'), conduire: () => show('conduire'), code: () => show('parcours'), respirer, encore: () => renderHome(true), point: () => document.dispatchEvent(new CustomEvent('pb:point')), blanc: () => Exos.run('x-exam-blanc', 'salle'),
    rappel: () => enSalle({ titre: 'Tu t’en souviens ?', genre: 'rappel', ids: choisis(dues(), N_RAPPEL).map(d => d.id) }), retour: () => enSalle({ titre: 'On repart d’ici', genre: 'retour', ids: sues(N_RETOUR) }), sues: () => enSalle({ titre: 'Tu les sais', genre: 'sues', ids: sues(5) }),
    erreurs: () => enSalle({ titre: 'Mes erreurs', genre: 'erreurs', ids: erreurs().slice(0, 10) }), reprise: () => enSalle({ titre: e.reprise.titre, genre: 'reprise', ids: e.reprise.ids }), bilan: () => lanceBilan(BILAN(chemin().la), 'salle'),
    plan: () => (e.plan.c ? lancer(e.plan.c.id) : e.plan.e ? lanceBilan(e.plan.e, 'salle') : launch(e.plan.nx))
  };
  return Object.assign(s, { fait: s.k ? F[s.k] : null, lienFait: s.lien ? F[s.lien[1]] : null, c: s.k === 'plan' ? e.plan.c : null });
}
/* la route parcourue : combien de cours sont faits, sur 35 */
const faits35 = () => faits() / COURSES.length;

/* ---------- ACCUEIL ---------- */
function renderHello() {
  const p = getProfil() || {}, n = streak(), fait = activeToday(), sp = $('#stkPill');
  $('#meAv').innerHTML = moiHTML(p);
  // la flamme : creuse tant que rien n'est fait aujourd'hui, pleine ensuite (la forme, pas seulement la couleur)
  sp.innerHTML = `${FLAME}${n ? `<b class="num">${n}</b>` : ''}`; sp.className = 'rond stk-pill' + (fait ? ' plein' : ' creux');
  sp.hidden = !n && !fait && !joursActifs().length;   // rien à raconter avant la première activité
  sp.setAttribute('aria-label', n ? `Ma série : ${n} jour${n > 1 ? 's' : ''} de suite, ${fait ? 'aujourd’hui c’est fait' : 'aujourd’hui à faire'}` : 'Ma série, à lancer');
}
let suiteA = null;
function renderHome(encore = false) {
  renderHello(); renderCoachAccueil(renderHome); refreshBadge();
  const s = suiteA = laSuite(encore === true), i = todayInfo(), px = s.c && s.cours && practiceOf(s.c.id), st = s.c && courseState(s.c.id), g = $('#takeSeat'), t = $('#ncTest'), nt = $('#ncNote');
  $('#ncK').textContent = s.sur || ''; $('#ncK').hidden = !s.sur; { const t = $('#ncTitle'); t.textContent = s.titre; t.classList.toggle('une', s.titre.length < 27); ajuste(t); } $('#ncTitle').classList.toggle('geant', !!s.geant); $('#ncTitle').classList.toggle('num', !!s.geant); nt.textContent = s.note || ''; nt.hidden = !s.note;
  g.hidden = !s.mot; g.textContent = s.mot || ''; if (s.c) g.setAttribute('aria-label', `${s.mot}, ${s.titre}`); else g.removeAttribute('aria-label');
  poseJauge($('#ncCarte'), s.barre ? s.part : s.k === 'conduire' ? s.part : faits35(), { barre: s.barre || null });   // le bord de l'accueil n'a qu'un sens : le chemin parcouru
  // le lien, sous le bouton : ce que la suite propose d'autre ; sinon, pour qui connaît déjà le code, se tester avant le cours
  delete t.dataset.exo; delete t.dataset.test; lienA = null;
  if (s.lien) { t.hidden = false; t.textContent = s.lien[0]; lienA = s.lienFait; }
  else { const rt = px && reprise(cleTest(px.id)); t.hidden = !px || ['code', 'conduire'].includes(but()) || st.scene > 0 || st.done; if (px) { t.dataset.exo = px.id; t.dataset.test = ''; t.textContent = rt ? `Reprendre mon test · ${rt.rep.length + 1} sur ${rt.n}` : 'Me tester d’abord'; } }
  // au retour d'une absence et autour de l'examen : ni ronds vides, ni flamme
  { const l = joursActifs(), sem = $('#ncSem'), html = semaine(new Set(l)); sem.hidden = !!s.sobre; if (s.sobre) $('#stkPill').hidden = true; sem.innerHTML = `<ol class="sr-sem" aria-hidden="true">${html}</ol>`; sem.setAttribute('aria-label', direSemaine((html.match(/class="on/g) || []).length, activeToday())); }
  // au retour d'une absence, quelques questions d'abord : on dit quelle leçon l'attend juste après
  { const b = $('#ncSuite'), C = s.retour ? chemin() : null, l = C && C.i >= 0 ? C.L[C.i] : null; b.hidden = !l; b.innerHTML = l ? ensuite(l, 'la pratique') : ''; if (l) { const vers = id => show('parcours', { arg: id }); $('[data-apres]', b).addEventListener('click', () => { haptic(); Sound.ui('tap'); vers(l.id); }); $('[data-tout]', b).addEventListener('click', () => { haptic(); Sound.ui('tap'); ouvreParcours(vers); }); } }
  { const b = $('#plBtn'); b.hidden = !doneCount() && !i; b.setAttribute('aria-label', !i ? 'Mon planning' : i.s && i.reste.length ? `Mon planning, ${i.reste.length} à faire aujourd’hui` : 'Mon planning, rien à faire aujourd’hui'); }
  if (MONDE && MONDE.humeur) MONDE.humeur(s.fini ? 'fait' : s.retour ? 'retour' : 'faire');
}
let lienA = null;
/* le rideau sombre de début de séance : numéro et titre du cours */
const slateOf = id => { const c = course(id); return c ? { k: `Cours ${courseNumber(c)}`, t: c.titre } : null; };
let seating = false, warmT = 0;
async function seatAndPlay(id) {
  if (seating) return; seating = true;
  Voice.unlock(); Sound.init(); haptic('heavy');
  /* le départ : un fondu, on est derrière Plot, il démarre, et le cours commence. Toucher l'écran passe tout de suite au cours. */
  const ec = $('#s-salle'); ec.scrollTo({ top: 0, behavior: 'smooth' }); ec.classList.add('depart'); $('#tabbar').classList.add('depart');
  let passe = null; const saut = new Promise(r => { passe = () => r(); setTimeout(() => ec.addEventListener('pointerdown', passe, { once: true }), 500); });
  Sound.ui('whoosh');
  if (!calme() && MONDE && Engine.current === 'monde') {
    Engine.xfade(420); Engine.regionFromEl(ec); await Promise.race([saut, MONDE.partir(1500)]);
  }
  ec.removeEventListener('pointerdown', passe);
  await curtain('Les lumières s’éteignent', async () => {
    ec.classList.remove('depart'); $('#tabbar').classList.remove('depart'); seating = false; if (MONDE) MONDE.net('face');
    const vv = trajetDe(id); if (vv) await Exos.run(vv.id, 'salle'); else await show('cours', { noCurtain: true, course: id, play: true });
  }, slateOf(id));
}

/* ---------- COURS : la route, un arrêt à la fois ; la frise de l'étape sur le bord du tableau ; et tout le parcours, en une feuille ---------- */
let vu = null;   // l'arrêt affiché
function poseArret(i, C = chemin(), fini = false) {   // fini : la coche vient de sauter ; pendant une seconde, ni bouton ni « Ensuite » (Karim a cru que rien n'était validé)
  const l = C.L[i]; if (!l) return; const e = C.E.find(x => x.lecons.includes(l)), c = course(l.id), change = vu && vu !== l.id, g = c ? gesteDe(c, 0, l) : null, suit = suivant(C, l.id); vu = l.id;
  poseFrise($('#pvCarte'), { etape: e, la: C.la, vu: l.id, choisir: va });
  $('#pvK').innerHTML = `<span>Étape ${e.num} · ${esc(e.nom)}</span>${compteHTML(compte(C.L))}`;
  const t = $('#pvT'); t.textContent = c ? c.titre : 'Le bilan'; if (change) { t.classList.remove('neuf'); void t.offsetWidth; t.classList.add('neuf'); } ajuste(t);
  const br = c ? null : bilanEnRoute(cleBilan(e.id));   // quitté en route : on dit ce qu'il en reste
  $('#pvPas').innerHTML = c ? pasDe(c, l, l.id === C.la) : `<p class="note">${fini ? 'Étape validée&nbsp;!' : fr(br ? `${resteQ(br).replace(/^r/, 'R')}. Il en faut ${BILAN_OK} justes sur ${br.n}.` : `${N_BILAN} questions sur toute l’étape. Il en faut ${BILAN_OK}.`)}</p>`; if (c) lierPas($('#pvPas'), c); $('#pvCarte').classList.toggle('coche', fini);
  $('#pvGo').textContent = g ? g.mot : br ? 'Reprendre le bilan' : l.deux || l.refaire ? 'Refaire le bilan' : 'Commencer';
  $('#pvSuite').innerHTML = ensuite(suit || { id: 'blanc', titre: 'Examen blanc', bilan: true }, 'la pratique', C.i >= 0 && l.id !== C.la ? C.L[C.i] : null); $$('#pvSuite [data-apres]').forEach(b => b.addEventListener('click', () => { haptic(); Sound.ui('tap'); if (b.dataset.apres === 'blanc') Exos.run('x-exam-blanc', 'parcours'); else va(b.dataset.apres); })); $('#pvSuite [data-tout]').addEventListener('click', () => { haptic(); Sound.ui('tap'); ouvreParcours(); });
  $('#pvFiche').hidden = !c;
}
/* aller à un arrêt : la route défile jusqu'à lui */
function va(id) { const C = chemin(), i = C.L.findIndex(l => l.id === id); if (i < 0) return; poseArret(i, C); if (MONDE) { surv.pose(i); versBorne(i); } }
const ouvreParcours = (choisir = va) => { const C = chemin(); ouvreChemin({ titre: 'Tous les cours', etapes: C.E, la: C.la, noms: NOMS, choisir, pied: { t: 'Examen blanc', s: '40 questions, comme le jour J', fait: () => Exos.run('x-exam-blanc', 'parcours') } }); };
let surv = { pose() {}, oublie() {} };

/* ---------- FICHE D'UN COURS ---------- */
let ficheId = null, ficheG = null;
const etoilesTxt = b => etoiles(stars(b.score));
function renderFiche(id) {
  const c = course(id) || nextCourse(), n = courseNumber(c), l = etatCours(c); ficheId = c.id; drawPoster(c);
  const g = ficheG = gesteDe(c, 0, l), sr = seriesOfCourse(c.id)[0], sb = sr && seriesBest(sr.id), e = etapeDe(c);
  $('#fK').innerHTML = `<span>${e ? `Étape ${e.num} · ${esc(e.nom)}` : esc(theme(c.theme).nom)}</span><span class="num">Cours ${n}</span>`; $('#fTitle').textContent = c.titre; ajuste($('#fTitle')); $('#fPas').innerHTML = pasDe(c, l, c.id === chemin().la); lierPas($('#fPas'), c);
  $('#fPlay').textContent = g.mot; poseJauge($('#s-fiche .pied'), g.part || 0);
  const ns = notes().filter(x => x.c === c.id && x.i < c.scenes.length).sort((a, b) => a.i - b.i);
  const memo = (c.memo || []).length ? `<ul class="memo">${c.memo.map(memoLi).join('')}</ul>${c.piege ? `<div class="faux"><p><i aria-hidden="true">✕</i><span><span class="vo">Faux : </span>${fr(c.piege[0])}</span></p><p><i class="ok" aria-hidden="true">✓</i><span>${fr(c.piege[1])}</span></p></div>` : ''}` : '';
  // le cours ouvre une feuille pour ce qui se lit ; ce qui se fait part tout de suite
  $('#fCmds').innerHTML = [
    has3D && trajetDe(c.id) ? cmd('La vidéo', ICO.film, { attr: 'data-revoir' }) : '',
    sr ? cmd('Questions', ICO.questions, { sous: sb !== undefined ? `${sb} sur ${seriesTotal(sr.id)}` : '', attr: `data-serie-c="${sr.id}"` }) : '',
    ...defisOf(c.id).map(x => { const b = exoBest(x.id); return cmd('Défi 3D', icon(x.meca), { note: b ? stars(b.score) : 0, attr: `data-exo="${x.id}" aria-label="Défi 3D : ${esc(x.titre)}"` }); }),
    cmd('Chapitres', ICO.liste, { attr: 'data-f="chap"' }),
    memo ? cmd('À retenir', ICO.memo, { attr: 'data-f="memo"' }) : '',
    ns.length ? cmd('Passages', ICO.etoile, { n: ns.length, attr: 'data-f="notes"' }) : ''
  ].join('');
  const va = (at, k) => { Voice.unlock(); Sound.init(); show('cours', { course: c.id, at, k, play: true, slate: slateOf(c.id) }); };
  const FEUILLES = {
    chap: () => openSheet(`${tete('Chapitres')}<div class="rangs">${(c.chapitres || []).map((t, k) => ligne(t, { attr: `data-ch="${k}" data-close` })).join('')}</div>`, sh => $$('[data-ch]', sh).forEach(b => b.addEventListener('click', () => va(c.scenes.findIndex(x => (x.ch || 0) === +b.dataset.ch))))),
    memo: () => openSheet(`${tete('À retenir')}${memo}`),
    notes: () => openSheet(`${tete('Mes passages')}<div class="rangs">${ns.map(x => ligne(x.t, { attr: `data-i="${x.i}" data-k="${x.k || 0}" data-close` })).join('')}</div>`, sh => $$('[data-i]', sh).forEach(b => b.addEventListener('click', () => va(+b.dataset.i, +b.dataset.k))))
  };
  $$('#fCmds [data-f]').forEach(b => b.addEventListener('click', () => { haptic(); Sound.ui('tap'); FEUILLES[b.dataset.f](); }));
  $$('#fCmds [data-revoir]').forEach(b => b.addEventListener('click', () => { haptic(); va(0); }));
  $$('#fCmds [data-serie-c]').forEach(b => b.addEventListener('click', () => { haptic(); Sound.ui('tap'); startSerie(b.dataset.serieC, { retour: 'fiche', retourArg: c.id }); }));
}
export function startSerie(id, extra = {}) {
  const s = SERIES.get(id); if (!s) return;
  Serie.start(Object.assign({ titre: s.titre, ids: s.questions, mode: 'entrainement', serieId: s.id }, extra));
}

/* ---------- S'ENTRAÎNER : la prochaine pratique, en vrai derrière son titre ; puis une ligne par façon de s'entraîner ---------- */
let entrG = null, entrL = null;
let faire = () => {};
/* ce qu'il rate le plus passe devant ; puis ce qu'il risque d'oublier ; puis une pratique neuve */
function aTravaillerIci() {
  const er = pratiqueEnRoute(), cE = er && COURSES.find(x => practiceOf(x.id) && practiceOf(x.id).id === er.id); if (cE) return { c: cE };
  const l = erreurs(), pire = l.length && erreursParCours(l.map(id => ({ ok: false, cours: question(id).cours })))[0]; if (pire && pire.c) { const ids = erreursDe(pire.c.id); return { c: pire.c, sur: `À retravailler · ${ids.length} erreur${ids.length > 1 ? 's' : ''}`, mot: ids.length > 1 ? 'Refaire mes erreurs' : 'Refaire mon erreur', liste: { titre: pire.c.titre, genre: 'erreurs', ids: ids.slice(0, 10) } }; }
  const neuve = COURSES.find(x => courseState(x.id).done && practiceOf(x.id) && !exoBest(practiceOf(x.id).id)); if (neuve) return { c: neuve };
  const du = dues(); if (du.length >= 3) { const ids = choisis(du, 10).map(d => d.id); return { c: course(question(ids[0]).cours), sur: `${ids.length} questions · ${minutes(ids.length)} min`, titre: 'Pour ne pas oublier', mot: 'Commencer', liste: { titre: 'Pour ne pas oublier', genre: 'rappel', ids } }; }
  const jamais = COURSES.find(x => practiceOf(x.id) && !exoBest(practiceOf(x.id).id)); if (jamais) return { c: jamais };
  const ids = anciennes(10); return { c: course(question(ids[0]).cours), sur: `${ids.length} questions · ${minutes(ids.length)} min`, titre: 'Pour ne pas oublier', mot: 'Commencer', liste: { titre: 'Pour ne pas oublier', genre: 'rappel', ids } };
}
function renderEntrainer() {
  const v = aTravaillerIci(), c = v.c, px = practiceOf(c.id), enR = !v.liste && reprise(px.id), gd = duelEnCours(), dr = defiRecu(), nE = erreurs().length;
  entrG = px.id; entrL = v.liste || null; $('#eK').textContent = v.sur || `Pratique · ${enR ? resteQ(enR) : `Cours ${courseNumber(c)}`}`; $('#eT').textContent = v.titre || c.titre; $('#eGo').textContent = v.mot || (enR ? 'Reprendre la pratique' : exoBest(px.id) ? 'Refaire la pratique' : 'Faire la pratique'); poseJauge($('#s-entrainer .pied'), enR ? enR.rep.length / enR.n : null);   // une jauge seulement là où son chiffre est écrit
  $('#eCmds').innerHTML = [
    cmd('Pratiques', ICO.questions, { attr: 'data-e="pratiques" aria-label="Toutes les pratiques"' }),
    // ses erreurs : la première chose que cherche qui a déjà raté le code (Karim)
    ...(nE ? [cmd('Mes erreurs', ICO.erreurs, { attr: `data-e="erreurs" aria-label="Mes erreurs, ${nE}"`, n: nE > 99 ? '99+' : nE })] : []),
    cmd('Examen blanc', ICO.examen, { attr: 'data-exo="x-exam-blanc"' }),
    cmd('Défis 3D', ICO.defis, { attr: 'data-e="defis"' }),
    cmd('Plus', ICO.themes, { attr: `data-e="plus" aria-label="Plus d’exercices"`, n: dr ? 1 : '', fort: !!dr, sous: gd ? 'Défi en cours' : '' })
  ].join('');
  if (has3D) vitrine(px);
}
/* toutes les pratiques : le même parcours, dans le même ordre */
function ouvrePratiques() { const C = chemin(); ouvreChemin({ titre: 'Les pratiques', mot: 'pratiques', etapes: C.E, la: C.la, noms: NOMS, choisir: id => { const c = course(id); if (c) gesteDe(c, 2).fait(); else lanceBilan(BILAN(id)); } }); }
const feuilleRangs = (titre, corps, note = '') => openSheet(`<div class="bs-head"><h2>${titre}</h2>${note ? `<p>${note}</p>` : ''}</div>${corps}`, sh => $$('[data-th]', sh).forEach(b => b.addEventListener('click', () => { const ids = b.dataset.th.split(','); haptic(); Sound.ui('tap'); Serie.start({ titre: b.dataset.nom, ids: shuffle(aTravailler(ids, 10)), mode: 'entrainement', retour: 'examen' }); })));
/* le reste, rangé derrière « Plus ». Les défis 3D n'y sont plus : deux élèves simulés sur trois les cherchaient (25 décembre 2026) */
function ouvrePlus() {
  const gd = duelEnCours(), dr = defiRecu(), l = [['defi', '5 questions au hasard', ''], ['rapide', 'Examen rapide', ''], ['themes', 'Par thème', ''], ['duel', gd ? 'Reprendre le défi' : dr ? `${dr.de ? `@${esc(dr.de)}` : 'Un ami'} te défie` : 'Défier un ami', dr && !gd ? 'Nouveau' : ''], ['aide', 'Aide-mémoire', '']];
  openSheet(`<div class="bs-head"><h2>S’entraîner</h2></div><ul class="rangs">${l.map(([k, t, d]) => `<li><button class="rang" data-e="${k}"${['duel', 'defi'].includes(k) ? ' data-close' : ''}><b>${t}</b><span>${d}</span>${CHEV}</button></li>`).join('')}</ul>`, sh => $$('[data-e]', sh).forEach(b => b.addEventListener('click', () => { haptic(); Sound.ui('tap'); faire(b.dataset.e); })));
}
/* mes erreurs : toutes, ou celles d'un seul cours ; un seul cours en cause, et ça part tout de suite */
function ouvreErreurs() {
  const E = erreurs(), par = COURSES.map(c => ({ c, ids: erreursDe(c.id) })).filter(x => x.ids.length).sort((a, b) => b.ids.length - a.ids.length), joue = (t, ids) => ouvreListe3D({ titre: t, genre: 'erreurs', ids: ids.slice(0, 10) }, 'entrainer');
  if (par.length < 2) { joue('Mes erreurs', E); return; }
  openSheet(`<div class="bs-head"><h2>Mes erreurs</h2></div><ul class="rangs"><li><button class="rang" data-er="" data-close><b>Toutes</b><span class="num">${E.length}</span>${CHEV}</button></li>${par.map(x => `<li><button class="rang" data-er="${x.c.id}" data-close><b>${esc(x.c.titre)}</b><span class="num">${x.ids.length}</span>${CHEV}</button></li>`).join('')}</ul>`, sh => $$('[data-er]', sh).forEach(b => b.addEventListener('click', () => { haptic(); Sound.ui('tap'); const x = par.find(y => y.c.id === b.dataset.er); joue(x ? x.c.titre : 'Mes erreurs', x ? x.ids : E); })));
}
function ouvreThemes() {
  const qs = [...QUESTIONS.values()], th = THEMES.map(t => { const ids = qs.filter(q => questionTheme(q) === t.id).map(q => q.id); return { t, ids, m: maitrise(ids), vus: vuesSur(ids) }; }).filter(x => x.ids.length).sort((a, b) => (b.vus >= 3) - (a.vus >= 3) || (a.vus >= 3 ? a.m - b.m : 0));
  feuilleRangs('Par thème', `<ul class="rangs">${th.map(x => { const p = Math.round(x.m * 100); return `<li><button class="rang" data-th="${x.ids.join(',')}" data-nom="${esc(x.t.nom)}" data-close><b>${esc(x.t.nom)}</b><span>${x.vus < 3 ? '' : p >= 70 ? 'Solide' : p >= 40 ? 'En route' : 'Fragile'}</span>${CHEV}</button></li>`; }).join('')}</ul>`);
}
function ouvreDefis() {
  const l = Exos.list().filter(e => e.meca !== 'examen' && e.meca !== 'decodeur');
  feuilleRangs('Défis 3D', `<ul class="rangs">${l.map(e => { const b = exoBest(e.id); return `<li><button class="rang" data-exo="${e.id}" data-close><i class="rg-i" aria-hidden="true">${icon(e.meca)}</i><b>${esc(e.titre)}</b><span>${b ? etoilesTxt(b) : ''}</span>${CHEV}</button></li>`; }).join('')}</ul>`);
}
document.addEventListener('pb:defis', ouvreDefis);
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
  const base = [...QUESTIONS.values()].filter(q => (vus.length ? vus.includes(q.cours) : ['code', 'conduire'].includes(but()) ? q.cours === COURSES[0].id : true)).map(q => q.id);
  const vieux = rap ? aTravailler([...QUESTIONS.values()].filter(q => q.cours === rap.id).map(q => q.id), 3) : [];
  if (rap) store.set('rappels', Object.assign({}, store.get('rappels', {}), { [rap.id]: Date.now() }));
  return [...new Set(vieux.concat(shuffle(rev).slice(0, DEFI), aTravailler(base, DEFI * 2)))].slice(0, DEFI);
}
/* on revient sur la route : ce qui vient d'être fait se coche sous ses yeux, puis Plot roule jusqu'à la suite */
function entreParcours(prev, o = {}) {
  const C = chemin(), i = rangActuel(), av = C.L.findIndex(l => l.id === store.get('mondeVu', null)), avance = !!MONDE && !o.arg && av >= 0 && av < i && C.L[av].deux && !calme(), vers = o.arg || (prev === 'fiche' ? ficheId : prev === 'cours' && Player.c ? Player.c.id : null);   // de la fiche ou de la vidéo, on revient à la leçon qu'on regardait
  if (!avance) { store.set('mondeVu', C.L[i].id); const j = vers ? C.L.findIndex(l => l.id === vers) : i; poseArret(j < 0 ? i : j, C); majMonde(); if (MONDE) { surv.oublie(); if (prev === 'salle' && Engine.xfade) Engine.xfade(420); MONDE.net('survol'); if (j >= 0 && j !== i) { surv.pose(j); MONDE.versBorne(j, 0); } } return; }
  const L = C.L.map((l, k) => (k === av ? { ...l, deux: false, un: !l.bilan } : l)), av0 = { L, i: av, la: L[av].id, E: C.E.map(e => ({ ...e, etat: e.lecons.some(l => l.id === L[av].id) ? 'ici' : e.etat, lecons: e.lecons.map(l => L.find(x => x.id === l.id)) })) };
  store.set('mondeVu', C.L[i].id); poseArret(av, av0, true); majMonde({ de: av }); surv.oublie(); surv.pose(av); if (Engine.xfade) Engine.xfade(420); MONDE.net('survol'); const ok = () => currentScreen() === 'parcours';
  setTimeout(() => { if (!ok()) return; MONDE.marque(av, 'fait'); haptic('ok'); Sound.ui('ok'); poseArret(av, C, true); }, 620);
  setTimeout(() => { if (!ok() || vu !== C.L[av].id) return; surv.pose(i); MONDE.marque(i, 'cours'); haptic('heavy'); Sound.ui('whoosh'); poseArret(i, C); MONDE.rouler(i).then(() => { if (ok() && vu === C.L[i].id) haptic('ok'); }); }, 1450);
}
/* ---------- Enregistrement des écrans ---------- */
export function setupScreens() {
  register('salle', { world: 'monde', amb: 'salle', tab: 'salle', enter(prev) { renderHome(); drawPoster(nextCourse()); majMonde({ roule: true }); if (MONDE) { if (prev === 'parcours' && Engine.xfade) Engine.xfade(420); MONDE.net('face'); if (prev !== 'salle') setTimeout(() => { if (currentScreen() === 'salle' && !MONDE.enRoute) MONDE.salue(); }, suiteA && suiteA.retour ? 1500 : 700); } } });
  register('planning', { world: 'monde', amb: 'salle', tab: 'salle', enter() { majMonde({ roule: true }); if (MONDE) MONDE.net('large'); renderPlanning(true); } });
  document.addEventListener('pb:replanifie', () => renderPlanning(true));
  setupCoach({ minutes: courseMinutes });
  // une activité du planning s'ouvre là où elle vit, et revient à l'écran d'où on l'a lancée
  setupPlanning({ minutesCours: courseMinutes, ouvrir(kind, ref) {
    const from = currentScreen() || 'planning';
    if (kind === 'cours') { Voice.unlock(); Sound.init(); show('cours', { course: ref, play: true, slate: slateOf(ref) }); }
    else if (kind === 'serie') startSerie(ref, { retour: from });
    else if (kind === 'bilan') lanceBilan(BILAN('bilan:' + ref), from);
    else Exos.run(ref, from);
  } });
  $('#meBtn').addEventListener('click', () => { haptic(); Sound.ui('tap'); openProfil(openSheet, renderHome); });
  document.addEventListener('pb:profil', () => { if (currentScreen() === 'salle') renderHello(); });
  register('parcours', { world: 'monde', amb: 'salle', enter(prev, o) { entreParcours(prev, o); } });
  surv = lierSurvol({ choisir: i => poseArret(i), ouvrir: i => { const l = chemin().L[i]; if (!l.bilan) show('fiche', { arg: l.id }); } }) || surv;
  $('#pvGo').addEventListener('click', () => { haptic(); Sound.ui('tap'); const c = course(vu), e = BILAN(vu); if (c) gesteDe(c).fait(); else if (e) lanceBilan(e); });
  const fiche = () => { haptic(); Sound.ui('tap'); if (course(vu)) show('fiche', { arg: vu }); }; $('#pvT').addEventListener('click', fiche); $('#pvFiche').addEventListener('click', fiche);
  posePriorite(() => { const c = coursDuPoint(); return c ? c.id : null; });
  lierAccueil(() => rappelAccueil());
  $('#stkPill').addEventListener('click', () => { haptic(); Sound.ui('tap'); ouvrirSerie({ jouer: () => Serie.start({ titre: '5 questions du jour', ids: defiIds(), mode: 'entrainement', retour: 'salle', defi: true }) }); });
  register('fiche', { world: 'salle', amb: 'salle', tab: 'parcours', enter(prev, o) {
    renderFiche(o.arg || ficheId || (Player.c && Player.c.id)); SALLE.focusScreen(1100);
    // la séance a de grandes chances de démarrer d'ici : sa première scène se prépare une fois la caméra posée
    const id = ficheId; clearTimeout(warmT); warmT = setTimeout(() => { if (ficheId === id) { const st = courseState(id); prewarm(course(id), st.done ? 0 : st.scene || 0); } }, 1300);
  } });
  register('cours', { world: 'route', amb: 'route', noTab: true, reframe: () => Frame.apply(),
    enter(prev, o) { if (o.course) { ficheId = o.course; Player.retour = prev === 'planning' ? 'planning' : 'parcours'; $('#s-cours .topbar .rond').dataset.go = Player.retour; R.reset(); Player.load(o.course, o.at > 0 ? o.at : (o.at === undefined ? courseState(o.course).scene || 0 : 0), !!o.play); if (o.play) Player.start(o.at, o.k); } },
    leave() { if (Engine.xfadeStop) Engine.xfadeStop(); Player.clearImg(); if (Player.mode === 'explore') Player.explore(false, false); Player.closeInfo(false); Player.pause(); Labels.clear(); if (Player.closeChapters) Player.closeChapters(); if (Player.closeText) Player.closeText(); if (Player.closeTools) Player.closeTools(); Player.fete(false); $('#s-cours').classList.remove('immersif', 'explore', 'ralenti'); } });
  register('serie', { world: 'route', amb: null, noTab: true, tab: 'entrainer', enter() { R.reset(); }, leave() { Serie.stop(); } });
  register('entrainer', { world: 'sim', amb: 'salle', enter() { renderEntrainer(); }, leave(vers) { if (SIM && vers !== 'exo') SIM.slow(1, 0); } });
  $('#eGo').addEventListener('click', () => { haptic(); Sound.ui('tap'); if (entrL) ouvreListe3D(entrL, 'entrainer'); else Exos.run(entrG, 'entrainer', { direct: true }); });
  $('#eCmds').addEventListener('click', e => { const b = e.target.closest('[data-e]'); if (!b) return; haptic(); Sound.ui('tap'); faire(b.dataset.e); });
  register('pieges', { world: 'monde', amb: 'salle', still: true, tab: 'entrainer', region: () => $('#s-pieges'), enter() { renderPieges(); } });
  register('lexique', { world: 'monde', amb: 'salle', still: true, tab: 'entrainer', region: () => $('#s-lexique'), enter() { const f = $('#lxFiltre'); renderLexique(f ? f.value : ''); } });
  register('nouveautes', { world: 'monde', amb: 'salle', still: true, tab: prev => (['jourj', 'entrainer', 'salle'].includes(prev) ? prev : $('#nvRetour').dataset.go || 'entrainer'), region: () => $('#s-nouveautes'), enter(prev) { if (['jourj', 'entrainer', 'salle'].includes(prev)) { $('#nvRetour').dataset.go = prev; } renderNouveautes(); } });
  setupLire({ startSerie: cfg => Serie.start(cfg) });
  register('jourj', { world: 'monde', amb: 'salle', enter() { entreJourJ(); }, leave() { quitteJourJ(); } });
  setupJourJ();
  register('decodeur', { world: 'studio', amb: null, tab: 'entrainer', enter() { Decoder.paint(true); } });

  // lancée du planning, la vidéo y revient, et sa pratique aussi (Mireille : « j'arrive dans Cours, ma minute est perdue ? »)
  setPlayerLinks((id, de) => Exos.run(id, de || 'parcours'), (id, de) => (de === 'planning' ? show('planning') : show('fiche', { arg: id })));
  setSerieDone(cfg => show(cfg.retour || 'examen', cfg.retourArg ? { arg: cfg.retourArg } : {}));
  Player.bindUI();
  Decoder.init(() => store.set('decoderUsed', true));

  $('#takeSeat').addEventListener('click', () => { haptic(); const s = suiteA || laSuite(); if (s.fait) s.fait(); });
  $('#ncTest').addEventListener('click', () => { if (!lienA) return; haptic(); Sound.ui('tap'); lienA(); });
  // un thème de son relevé d'examen : dix questions de ce thème, les moins sues d'abord
  document.addEventListener('click', e => { const b = e.target.closest('[data-theme-jj]'); if (!b) return; haptic(); Sound.ui('tap'); const id = b.dataset.themeJj; ouvreListe3D({ titre: theme(id).nom, genre: 'theme', ids: aTravailler(COURSES.filter(c => c.theme === id && practiceOf(c.id)).flatMap(c => practiceOf(c.id).situations.map(x => x.id)), 10) }, 'jourj'); });
  document.addEventListener('click', e => { const b = e.target.closest('[data-erreurs]'); if (!b) return; haptic(); Sound.ui('tap'); ouvreListe3D({ titre: 'Mes erreurs', genre: 'erreurs', ids: erreurs().slice(0, 10) }, currentScreen() || 'salle'); });
  $('#fPlay').addEventListener('click', () => { haptic(); if (ficheG) ficheG.fait(); });
  document.addEventListener('pb:sans3d', e => { const s = e.detail && seriesOfCourse(e.detail)[0]; if (s) startSerie(s.id, { retour: 'fiche', retourArg: e.detail }); else Serie.start({ titre: 'Questions', ids: drawExam(20), mode: 'entrainement', retour: 'examen' }); });
  document.addEventListener('pb:point', () => { const g = pointEnCours(); Serie.start({ titre: 'Faire le point', ids: g ? g.ids : drawExam(20), garde: g, mode: 'entrainement', retour: 'jourj', point: true }); });
  faire = k => ({ pratiques: ouvrePratiques, erreurs: ouvreErreurs, defi: () => Serie.start({ titre: '5 questions du jour', ids: defiIds(), mode: 'entrainement', retour: 'examen', defi: true }), plus: ouvrePlus, rapide: ouvreRapide, themes: ouvreThemes, defis: ouvreDefis, duel: () => duel(defiRecu()), aide: ouvreAide })[k]();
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
