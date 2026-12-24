/* Progression : cours vus, scores des séries, et révision espacée (boîtes de Leitner) par question. */
import { store } from './util.js';
import { COURSES, QUESTIONS, question } from './content.js';
import { markActive } from './streak.js';
import { iso, today } from './dates.js';
import { range, estPreuve, estime, choisis, MAX_PREUVES, jourDe } from './niveau-core.js';

const get = () => store.get('progress', { cours: {}, series: {}, q: {}, examens: [] });
const put = p => store.set('progress', p);

/* une pratique est réussie à 35 sur 40, comme l'examen */
export const NIVEAU = 87.5;
export const courseState = id => get().cours[id] || { done: false, scene: 0 };
export function saveCourse(id, patch) { const p = get(); p.cours[id] = Object.assign(courseState(id), patch, { t: Date.now() }); put(p); if (patch.done) markActive(); }
export const seriesBest = id => (get().series[id] || {}).best;
export function saveSeries(id, score, total) { const p = get(); const s = p.series[id] || {}; if (s.best === undefined || score / total > s.best / s.total) { s.best = score; s.total = total; } s.last = Date.now(); p.series[id] = s; put(p); }
export const seriesTotal = id => (get().series[id] || {}).total;

/* Leitner : bonne réponse, une fois la date arrivée → boîte suivante ; erreur → boîte 0 (à reprendre). Les règles sont dans niveau-core.js.
   blanc : la réponse vient d'un examen blanc, où rien n'est corrigé en route. */
export function answer(qid, ok, { blanc = false } = {}) {
  const p = get(), t = Date.now(), q0 = p.q[qid], u = question(qid);
  if (u && estPreuve(q0, t, blanc)) p.preuves = (p.preuves || []).filter(x => x.id !== qid).concat({ id: qid, ok: !!ok, th: themeDe(u.cours), t }).slice(-MAX_PREUVES);
  p.q[qid] = range(q0, ok, t); put(p); markActive();
}
const themeDe = cours => (COURSES.find(c => c.id === cours) || {}).theme || null;
const vraie = ([id, q]) => q.seen && question(id);
/* les vraies erreurs : ratées, et pas encore refaites (« Mes erreurs » ne compte qu'elles) */
export const erreurs = () => Object.entries(get().q).filter(e => vraie(e) && e[1].box === 0).sort((a, b) => (b[1].vu || 0) - (a[1].vu || 0)).map(([id]) => id);
export const erreursDe = cours => erreurs().filter(id => question(id).cours === cours);
/* à revoir aujourd'hui : les erreurs des jours d'avant, et les réussites dont la date est arrivée */
export function dues(t = Date.now()) {
  const j = jourDe(t); return Object.entries(get().q).filter(e => vraie(e) && e[1].due <= t && !(e[1].vu >= j)).map(([id, q]) => ({ id, cours: question(id).cours, due: q.due, box: q.box }));
}
/* tout ce qui mérite d'être revu, les erreurs d'abord */
export function toReview() { const e = erreurs(), v = new Set(e); return e.concat(dues().sort((a, b) => a.due - b.due).map(d => d.id).filter(id => !v.has(id))); }
/* des questions qu'il sait : pour se remettre en route après une absence, ou la veille de l'examen */
export const sues = (n = 3) => Object.entries(get().q).filter(e => vraie(e) && e[1].ok > 0 && e[1].box > 0).sort((a, b) => b[1].box - a[1].box || (a[1].vu || 0) - (b[1].vu || 0)).slice(0, n * 4).map(x => [x[0], Math.random()]).sort((a, b) => a[1] - b[1]).slice(0, n).map(([id]) => id);
/* celles qu'il n'a pas revues depuis le plus longtemps, d'un cours différent à chaque fois quand on peut */
export const anciennes = (n = 10) => choisis(Object.entries(get().q).filter(vraie).map(([id, q]) => ({ id, cours: question(id).cours, due: q.vu || 0, box: q.box })), n).map(d => d.id);
/* le score probable à l'examen, avec sa marge ; après un passage raté, on repart de zéro (depuis) */
export const estimation = (depuis = 0) => estime((get().preuves || []).filter(p => p.t >= depuis && p.th));
/* combien de fois chaque question a été vue (pour tirer d'abord les moins vues) */
export const vues = () => { const q = get().q; return id => (q[id] || {}).seen || 0; };
/* la maîtrise d'une liste de questions, de 0 à 1 (une question jamais vue compte 0) */
export function maitrise(ids) { const q = get().q; return ids.length ? ids.reduce((a, id) => a + Math.min((q[id] || {}).box || 0, 3) / 3, 0) / ids.length : 0; }
export const vuesSur = ids => { const q = get().q; return ids.filter(id => (q[id] || {}).seen).length; };
/* pour s'entraîner sur un thème : d'abord les erreurs et les questions jamais vues */
export function aTravailler(ids, n = 10) { const q = get().q; return ids.map(id => [id, ((q[id] || {}).box || 0) + Math.random() * 0.9]).sort((a, b) => a[1] - b[1]).slice(0, n).map(x => x[0]); }
export function saveExam(score, total) { const p = get(); p.examens.push({ t: Date.now(), score, total }); p.examens = p.examens.slice(-20); put(p); markActive(); }
export const exams = () => get().examens;

export const nextCourse = () => COURSES.find(c => !courseState(c.id).done) || COURSES[0];
/* le cours sur lequel on est vraiment : celui qu'on a commencé en dernier et pas fini, sinon le prochain */
export const coursActuel = () => { const l = COURSES.filter(c => { const s = courseState(c.id); return s.scene > 0 && !s.done && s.t; }).sort((a, b) => courseState(b.id).t - courseState(a.id).t); return l[0] || nextCourse(); };
export const doneCount = () => COURSES.filter(c => courseState(c.id).done).length;
/* la part de la banque maîtrisée (les situations de pratique se revoient aussi, mais ne changent pas cette mesure) */
const partBanque = p => (QUESTIONS.size ? Object.entries(p.q).reduce((a, [id, q]) => a + (QUESTIONS.has(id) ? Math.min(q.box, 3) / 3 : 0), 0) / QUESTIONS.size : 0);
/* les cours vus et les questions maîtrisées, de 0 à 1 */
export function parts() {
  const p = get();
  return { cours: COURSES.length ? doneCount() / COURSES.length : 0, questions: partBanque(p) };
}

/* ce qui a été fait aujourd'hui : { pratique, blanc, rappel, retour, erreurs, reprise, rate } ; l'accueil sait ainsi dire « c'est fait » */
export const seance = () => { const s = store.get('seance', null); return s && s.d === iso(today()) ? s : { d: iso(today()) }; };
export const noteSeance = (k, v = 1) => { if (k) store.set('seance', Object.assign(seance(), { [k]: v })); };
