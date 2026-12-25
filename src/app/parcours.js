/* Le parcours du code, tel que l'élève l'a fait : 35 cours en huit étapes, et un bilan au bout de chacune. Tout le monde lit ici où il en est
   (l'accueil, la route, la liste, la fiche, la coach) : plus jamais deux réponses différentes. La règle est dans chemin-core.js. */
import { store } from './util.js';
import { COURSES, ETAPES, EXOS, course, courseNumber, question } from './content.js';
import { courseState, erreurs, dues, seance, NIVEAU, boite } from './progress.js';
import { ici, etapes, apres, fil, compte, questionsBilan, N_BILAN, BILAN_OK } from './chemin-core.js';
import { jourDe } from './niveau-core.js';

const pratique = cid => EXOS.find(e => e.id === 'p-' + cid) || null, meilleur = id => (store.get('exoBest', {}) || {})[id] || null;
const enRoute = id => { const p = (store.get('pratiques', {}) || {})[id]; return p && p.rep && p.rep.length ? p : null; };
/* raté un autre jour : { score, at : le jour du meilleur score, vu : la dernière fois } */
const hier = b => !!b && (b.vu || b.at || 0) < jourDe(Date.now());
/* le bilan d'une étape se note à côté des pratiques : « e-<étape> » */
export const cleBilan = id => 'e-' + id;
export const BILAN = id => id && id.startsWith('bilan:') ? ETAPES.find(e => e.id === id.slice(6)) || null : null;

/* les 43 arrêts du chemin, dans l'ordre : chaque cours, puis le bilan de son étape */
export function arrets() {
  const tM = Math.max(1, ...COURSES.map(c => courseState(c.id).t || 0));   // le dernier cours touché : sa vidéo vient d'être vue, sa pratique l'attend tout de suite
  const er = new Set(erreurs().map(id => (question(id) || {}).cours)), rev = seance().reprise ? new Set() : new Set(dues().filter(d => d.box === 0).map(d => d.cours));
  return ETAPES.flatMap(e => [...e.cours.map(c => {
    const st = courseState(c.id), p = pratique(c.id), b = p && meilleur(p.id), ok = !p || (!!b && (b.score >= NIVEAU || !er.has(c.id))), r = p && enRoute(p.id), tr = enRoute('t-' + c.id), n = c.scenes.length;
    const pt = st.done ? 0 : Math.max((st.scene || 0) / Math.max(1, n - 1), tr ? tr.rep.length / tr.n : 0);
    return { id: c.id, num: courseNumber(c), titre: c.titre, un: !!st.done, deux: !!st.done && ok, refaire: !!st.done && !!b && !ok, relance: !!st.done && !!b && !ok && rev.has(c.id), part: pt, encours: st.done ? !!r || (!ok && !b && st.t === tM) : pt >= 0.2, t: Math.max(st.t || 0, (r && r.t) || 0) };
  }), (() => { const b = meilleur(cleBilan(e.id)), ok = !!b && b.score >= BILAN_OK * 10, r = enRoute(cleBilan(e.id)); return { id: 'bilan:' + e.id, bilan: true, titre: 'Bilan', un: ok, deux: ok, refaire: !!b && !ok, relance: !!b && !ok && hier(b), encours: !!r && !ok, part: 0, t: Math.max((b && b.at) || 0, (r && r.t) || 0) }; })()]);
}
export const E_IDS = ETAPES.map(e => ({ id: e.id, nom: e.nom, ids: [...e.cours.map(c => c.id), 'bilan:' + e.id] }));
/* qui a déjà le permis et vient de faire le point commence par son cours le plus fragile */
let priorite = () => null;
export const posePriorite = f => { priorite = f; };
/* tout, en une fois : { L (les arrêts), i (où il en est, -1 : tout est fait), la (son id), E (les étapes) } */
export function chemin() { const L = arrets(), p = priorite(), j = p ? L.findIndex(l => l.id === p) : -1, i = j >= 0 ? j : ici(L); return { L, i, la: i >= 0 ? L[i].id : null, E: etapes(E_IDS, L, i) }; }
export const suivant = (C, id) => apres(C.L, C.L.findIndex(l => l.id === id), C.i);
/* les chapitres d'une vidéo « finie » en tirant la ligne jusqu'au bout : l'app le dit encore après, sans bloquer (Lina : « Vidéo ✓, alors que
   j'en ai sauté quatre ») ; où : la première scène du premier chapitre sauté */
export function sautes(c) {
  const st = courseState(c.id), v = new Set(st.vus || []); if (!st.done || !v.size) return { n: 0, ou: 0 };
  const L = (c.chapitres || ['']).map((_, k) => { const S = c.scenes.map((s, i) => [s, i]).filter(([s]) => (s.ch || 0) === k); return S.length && S.filter(([, i]) => v.has(i)).length / S.length < 0.5 ? S[0][1] : -1; }).filter(i => i >= 0);
  return { n: L.length, ou: L.length ? L[0] : 0 };
}
/* les arrêts qui restent, dans l'ordre où ils seront proposés */
export const reste = () => { const C = chemin(); return fil(C.L, C.i); };
/* combien de cours sont faits pour de vrai : la vidéo et la pratique. Le seul compte de l'appli (« Cours », « Tout voir », « Mon examen », les fêtes). */
export const faits = () => compte(arrets()).n;
/* le cours où il en est : celui du chemin ; au bilan, le premier qui vient après */
export function coursIci() { const { L, i } = chemin(); const l = i < 0 ? null : L[i].bilan ? L.slice(i).find(x => !x.bilan && !x.deux) : L[i]; return (l && course(l.id)) || COURSES[COURSES.length - 1]; }
/* les questions du bilan : dix, prises dans la pratique de chaque cours de l'étape */
export function idsBilan(e, tire = Math.random) { return questionsBilan(e.cours.map(c => ({ ids: ((pratique(c.id) || {}).situations || []).map(s => ({ id: s.id, box: boite(s.id), r: tire() })) })), N_BILAN); }
if (typeof window !== 'undefined' && window.__expose) window.__chemin = { chemin, store };
