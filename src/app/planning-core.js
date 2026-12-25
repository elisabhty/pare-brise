/* Cœur du planning et de la série, sans DOM (testé à part).
   Une activité : { id, min } — « c:cours » (« c:cours~1 », « c:cours~2 » quand le cours se fait en deux fois), « s:série », « x:exercice 3D », « b:n » (examen blanc n°n).
   Un plan : { jours: [0..6] (0 = lundi), minutes, examen: 'AAAA-MM-JJ' | null, cree, sessions: [{ d, items: [id] }] }. */
import { iso, fromIso, addD, wd } from './dates.js';

/* ---------- Série (jours d'activité d'affilée) ---------- */
/* La série reste vivante jusqu'à la fin de la journée : si rien n'est fait aujourd'hui, on compte à partir d'hier.
   jours : les jours choisis dans le planning (0 = lundi). Un jour de repos ne casse pas la série : celle qui révise trois soirs par
   semaine et qui les tient tous a une série, elle aussi. Sans planning, tous les jours comptent. */
const repos = (d, jours) => !!(jours && jours.length && !jours.includes(wd(d)));
export function streakOf(days, t, jours = null) {
  const set = days instanceof Set ? days : new Set(days);
  let d = set.has(iso(t)) ? t : addD(t, -1), n = 0;
  if (!set.size) return 0; const debut = [...set].sort()[0];
  while (iso(d) >= debut) { if (set.has(iso(d))) n++; else if (!repos(d, jours)) break; d = addD(d, -1); }
  return n;
}
export function bestStreak(days, jours = null) {
  const list = [...new Set(days)].sort(); let best = 0, run = 0, prev = null;
  list.forEach(s => { let d = prev && addD(prev, 1); while (d && iso(d) < s && repos(d, jours)) d = addD(d, 1); run = d && iso(d) === s ? run + 1 : 1; best = Math.max(best, run); prev = fromIso(s); });
  return best;
}
/* le prochain jour de révision après t : demain sans planning, sinon le prochain jour choisi */
export function prochainJour(t, jours = null) { let d = addD(t, 1), g = 0; while (repos(d, jours) && g++ < 7) d = addD(d, 1); return d; }

/* ---------- Ordre du parcours ---------- */
/* Pour chaque cours : le cours, sa série de questions, puis ses exercices 3D ; au bout de chaque étape, son bilan (« e:étape »). Les examens
   blancs arrivent vers 60 % et 85 % du programme, à la fin d'une étape, puis deux à la fin, juste avant le jour J. */
/* un cours peut se faire en deux fois (parties : [minutes, minutes]) : la première séance d'un débutant reste courte */
export const refDe = id => id.slice(2).split('~')[0];
export const partieDe = id => +(id.split('~')[1] || 0);
export function buildOrder(courses, { seriesOf, exosOf, minCours, minSerie, minExo, parties = () => null, bilanDe = () => null, minBilan = 7, blancMin = 25 }) {
  const out = [], n = courses.length, fins = courses.map((c, i) => (bilanDe(c) ? i + 1 : 0)).filter(Boolean), vers = x => (fins.length ? fins.reduce((a, b) => (Math.abs(b - x) < Math.abs(a - x) ? b : a)) : Math.ceil(x));
  const marks = { [vers(n * 0.6)]: 1, [vers(n * 0.85)]: 2 };
  courses.forEach((c, i) => {
    const p = parties(c);
    if (p) p.forEach((min, k) => out.push({ id: `c:${c.id}~${k + 1}`, min })); else out.push({ id: 'c:' + c.id, min: minCours(c) });
    seriesOf(c).forEach(s => out.push({ id: 's:' + s.id, min: minSerie(s) }));
    exosOf(c).forEach(e => out.push({ id: 'x:' + e.id, min: minExo(e) }));
    if (bilanDe(c)) out.push({ id: 'e:' + bilanDe(c), min: minBilan });
    if (marks[i + 1]) out.push({ id: 'b:' + marks[i + 1], min: blancMin });
  });
  out.push({ id: 'b:3', min: blancMin }, { id: 'b:4', min: blancMin });
  return out;
}

/* L'ordre de ce qui reste, celui de la route : la leçon où il en est d'abord, un bilan laissé en route à la fin. fil : les arrêts qui restent,
   dans l'ordre (« cours », « bilan:étape »). Un examen blanc garde sa place entre deux leçons, mais ne passe jamais devant celle du moment. */
export function selonChemin(order, fil) {
  const cle = o => { const r = refDe(o.id), k = o.id[0]; return k === 'c' ? r : k === 'x' ? r.replace(/^p-/, '') : k === 'e' ? 'bilan:' + r : null; };
  const reste = new Set(fil), pos = new Map(order.map((o, i) => [o.id, i])), libres = order.filter(o => !cle(o)), out = order.filter(o => cle(o) && !reste.has(cle(o)));
  fil.map(id => order.filter(o => cle(o) === id)).filter(g => g.length).forEach((g, k) => {
    if (k && g[0].id[0] !== 'e') while (libres.length && pos.get(libres[0].id) < pos.get(g[0].id)) out.push(libres.shift());
    out.push(...g);
  });
  return out.concat(libres);
}

/* ---------- Répartition dans les jours choisis ---------- */
/* Une séance se remplit jusqu'à la durée voulue (10 % de marge) ; une activité plus longue que la séance a la sienne. */
export function pack(items, { start, jours, minutes, deja = 0, premier = null }) {
  const out = []; let d = start, i = 0, guard = 0;
  if (!jours || !jours.length) return out;
  while (i < items.length && guard++ < 3000) {
    if (jours.includes(wd(d))) {
      const s = premier && iso(d) === premier.d ? premier : { d: iso(d), items: [] };
      let used = s === premier ? deja : 0;
      while (i < items.length && (!s.items.length || used + items[i].min <= minutes * 1.1)) { s.items.push(items[i].id); used += items[i].min; i++; }
      if (s.items.length && s !== premier) out.push(s);
    }
    d = addD(d, 1);
  }
  return out;
}

/* ---------- Créer ou replacer le planning ---------- */
/* Les séances passées gardent ce qui y a été fait ; tout ce qui reste est réparti à partir d'aujourd'hui (si c'est un jour choisi,
   la séance du jour se complète jusqu'à sa durée), dans l'ordre du parcours. */
export function replan(plan, order, isDone, t) {
  const tIso = iso(t), minOf = new Map(order.map(o => [o.id, o.min]));
  const keep = (plan.sessions || []).filter(s => s.d <= tIso).map(s => ({ d: s.d, items: s.items.filter(isDone) })).filter(s => s.items.length);
  const placed = new Set(keep.flatMap(s => s.items));
  const pool = order.filter(o => !placed.has(o.id) && !isDone(o.id));
  let todayS = keep.find(s => s.d === tIso) || null;
  const deja = todayS ? todayS.items.reduce((a, id) => a + (minOf.get(id) || 0), 0) : 0;
  if (!todayS && plan.jours.includes(wd(t))) todayS = { d: tIso, items: [] };
  const rest = pack(pool, { start: t, jours: plan.jours, minutes: plan.minutes, deja, premier: todayS });
  const all = keep.filter(s => s !== todayS).concat(todayS && todayS.items.length ? [todayS] : [], rest);
  all.sort((a, b) => (a.d < b.d ? -1 : a.d > b.d ? 1 : 0));
  return Object.assign({}, plan, { sessions: all });
}

/* activités prévues avant aujourd'hui et pas encore faites */
export const lateItems = (plan, isDone, t) => (plan.sessions || []).filter(s => s.d < iso(t)).flatMap(s => s.items.filter(id => !isDone(id)));
export const sessionOf = (plan, d) => (plan.sessions || []).find(s => s.d === (typeof d === 'string' ? d : iso(d))) || null;
export const lastDay = plan => { const s = (plan.sessions || []).slice(-1)[0]; return s ? fromIso(s.d) : null; };

/* aperçu d'un rythme : nombre de séances et date de fin, sans rien enregistrer */
export function preview(order, isDone, { jours, minutes }, t) {
  const todo = order.filter(o => !isDone(o.id));
  const s = pack(todo, { start: t, jours, minutes });
  return { seances: s.length, fin: s.length ? fromIso(s[s.length - 1].d) : null, activites: todo.length, minutes: todo.reduce((a, o) => a + o.min, 0) };
}
