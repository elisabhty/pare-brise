/* Tout le contenu (thèmes, cours, questions, séries) arrive en JSON.
   Aujourd'hui il est intégré au build ; demain il peut venir d'une API (Supabase…) avec le même format. */

let raw = { themes: [], cours: [], questions: [], series: [], exercices: [] };
try { raw = JSON.parse(document.getElementById('content').textContent); } catch (e) { console.error('Contenu illisible', e); }

export const THEMES = raw.themes;
export const EXOS = raw.exercices || [];
/* les cours qui se conduisent (app/vivre.js) : ils remplacent la vidéo, qui reste à côté */
export const VIVRE = (raw.vivre || []).map(v => ({ id: 'v-' + v.cours, meca: 'vivre', cours: v.cours, etapes: v.etapes }));
export const vivreDe = cid => VIVRE.find(v => v.cours === cid) || null;
/* durée d'une pratique : environ 36 secondes par situation (scène, réponse, explication), la même partout dans l'app */
/* une pratique s'annonce toujours pareil : le nombre de questions, dont celles qui se jouent en 3D */
EXOS.forEach(e => { if (e.meca !== 'examen' || !(e.situations || []).length) return; const n = e.situations.length, d3 = e.situations.filter(s => s.mode !== 'qcm').length; e.sous = `${n} questions${d3 === n ? ', toutes en 3D' : d3 ? `, dont ${d3} en 3D` : ''}`; e.consigne = d3 ? 'Regarde la scène, puis réponds comme à l’examen.' : 'Des questions de cours, comme à l’examen.'; e.astuce = ''; });
EXOS.forEach(e => { if (e.meca === 'examen' && (e.situations || []).length) e.duree = `${Math.max(3, Math.round(e.situations.length * 0.6) + 1)} min`; });
export const COURSES = raw.cours.slice().sort((a, b) => (a.ordre || 99) - (b.ordre || 99));
export const QUESTIONS = new Map(raw.questions.map(q => [q.id, q]));
export const SERIES = new Map(raw.series.map(s => [s.id, s]));
export const IMAGES = new Set(raw.images || []);
/* Chaque situation de pratique a son identité : une erreur faite en pratique revient dans « À revoir », comme celles de la banque,
   et une question de la banque retrouve partout sa scène 3D (séries, questions à revoir, examen rapide). */
const empreinte = t => { let h = 5381; for (const c of t) h = (Math.imul(h, 33) ^ c.codePointAt(0)) >>> 0; return h.toString(36); };
const SCENES = new Map();
EXOS.forEach(e => { if (e.meca === 'examen') (e.situations || []).forEach(sc => { sc.id = sc.qid || 's-' + empreinte([e.id, sc.contexte, sc.q].concat(sc.choix || sc.panneauxChoix || []).join('|')); if (!SCENES.has(sc.id)) SCENES.set(sc.id, { sc, cours: e.cours }); }); });
export const sceneDe = id => (SCENES.get(id) || {}).sc || null;
export const question = id => {
  if (QUESTIONS.has(id)) return QUESTIONS.get(id); const s = SCENES.get(id); if (!s) return null; const { sc, cours } = s;
  return { id, type: 'qcm', q: [sc.contexte, sc.q].filter(Boolean).join(' '), choix: sc.choix || [], panneauxChoix: sc.panneauxChoix || null, bonnes: sc.bonnes, explication: sc.explication, cours };
};
const byId = new Map(COURSES.map(c => [c.id, c]));

export const course = id => byId.get(id);
export const theme = id => THEMES.find(t => t.id === id) || { id, nom: id };
export const coursesOf = themeId => COURSES.filter(c => c.theme === themeId);
export const courseNumber = c => COURSES.indexOf(c) + 1;
/* le parcours dans l'ordre des cours (1, 2, 3…), découpé à chaque changement de thème */
export const etapes = () => COURSES.reduce((l, c) => { const e = l[l.length - 1]; if (e && e.theme === c.theme) e.cours.push(c); else l.push({ theme: c.theme, cours: [c] }); return l; }, []);
export const questionTheme = q => (byId.get(q.cours) || {}).theme;
/* le même nom partout : le thème écrit au début d'un cours est celui de sa fiche, et une série porte le titre de son cours */
COURSES.forEach(c => { const s = c.scenes && c.scenes[0]; if (s && s.type === 'titre') s.eyebrow = `Cours ${courseNumber(c)} · ${theme(c.theme).nom}`; });
SERIES.forEach(s => { const c = course(s.cours); if (c) s.titre = c.titre; });
export const seriesOfCourse = c => (c.series || []).map(id => SERIES.get(id)).filter(Boolean);
export const allQuestionIds = () => [...QUESTIONS.keys()];
export const signsOfCourse = c => {
  if (c.affiche && c.affiche.length) return c.affiche;
  const ids = []; (c.scenes || []).forEach(s => (s.panneaux || []).forEach(p => { if (!ids.includes(p) && !p.startsWith('X_')) ids.push(p); }));
  return ids.slice(0, 6);
};
