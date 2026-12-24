/* Où en est l'élève, sur 40, sans DOM (testé à part).
   Ce que l'app annonce est un score probable avec sa marge (« entre 33 et 38 »), jamais une chance de réussir : aucun vrai résultat ne
   permettrait de la calculer. Il est fait sur nos questions, pas sur celles de l'examen, et il ne sert jamais à vendre quoi que ce soit.

   Une preuve : une réponse donnée sans aide à une question jamais vue, pas revue depuis 14 jours, ou posée à l'examen blanc (où rien n'est
   corrigé en route). Une seule par question, la dernière ; on garde les 120 plus récentes. */
/* le poids de chaque thème, sur 40 : le même pour tirer un examen blanc et pour estimer. C'est la répartition publiée par des auto-écoles en ligne
   (En Voiture Simone en entier ; Le Permis Libre donne les mêmes chiffres pour trois thèmes) : nous n'avons pas trouvé de texte officiel. */
export const POIDS = { conducteur: 10, usagers: 5, mecanique: 4, circulation: 4, route: 4, environnement: 3, notions: 3, securite: 3, vehicule: 3, secours: 1 };
export const N_PREUVES = 40, MAX_PREUVES = 120, OUBLI = 14 * 86400000;
const Z = 1.28;   // huit fois sur dix, le score tombe dans la marge
const borne = v => Math.max(0, Math.min(40, Math.round(v)));

/* preuves : [{ th, ok }] → { bas, haut, score, n } ; null tant qu'il n'y en a pas assez */
export function estime(preuves = []) {
  const n = preuves.length; if (n < N_PREUVES) return null;
  const g = (preuves.filter(p => p.ok).length + 6) / (n + 8); let S = 0, v = 0;
  for (const [th, w] of Object.entries(POIDS)) {
    const l = preuves.filter(p => p.th === th), q = (l.filter(p => p.ok).length + 8 * g) / (l.length + 8);
    S += w * q; v += w * q * (1 - q) + w * w * q * (1 - q) / (l.length + 8);
  }
  const E = Z * Math.sqrt(v); return { score: borne(S), bas: borne(S - E), haut: borne(S + E), n };
}
/* « entre 33 et 38 » */
export const phrase = e => (e ? (e.bas === e.haut ? `autour de ${e.bas}` : `entre ${e.bas} et ${e.haut}`) : '');

/* le thème qui a coûté le plus de points à un examen : { th, n } ; rien si les fautes sont éparpillées (moins de 2 dans le même) */
export function coute(lignes = [], themeDe = l => l.th) {
  const c = {}; lignes.forEach(l => { if (!l.ok) { const t = themeDe(l); if (t) c[t] = (c[t] || 0) + 1; } });
  const m = Object.entries(c).sort((a, b) => b[1] - a[1])[0]; return m && m[1] >= 2 ? { th: m[0], n: m[1] } : null;
}
/* « Le conducteur t’a coûté 5 points. » */
export const phraseCout = (nom, n) => `${nom} ${/^Les /.test(nom) ? 't’ont' : 't’a'} coûté ${n} points.`;

/* tirer un examen blanc : chaque thème a sa part ; dans un thème, les moins vues d'abord, et plutôt celles qui se passent sur la route.
   sits : [{ th, vu, qcm, … }] ; ce qui manque à un thème est pris ailleurs. */
export function tire(sits, n = 40, hasard = Math.random) {
  const note = new Map(sits.map(s => [s, (s.vu || 0) + (s.qcm ? 0.7 : 0) + hasard() * 0.9])), trie = l => l.slice().sort((a, b) => note.get(a) - note.get(b)), pris = new Set();
  for (const [th, w] of Object.entries(POIDS)) trie(sits.filter(s => s.th === th)).slice(0, Math.round(w * n / 40)).forEach(s => pris.add(s));
  for (const s of trie(sits)) { if (pris.size >= n) break; pris.add(s); }
  // jamais trois fois le même thème de suite, quand on peut l'éviter
  const reste = trie([...pris]).map(s => [s, hasard()]).sort((a, b) => a[1] - b[1]).map(x => x[0]).slice(0, n), out = [];
  while (reste.length) { const k = out.length, i = reste.findIndex(s => !(k > 1 && out[k - 1].th === s.th && out[k - 2].th === s.th)); out.push(reste.splice(i < 0 ? 0 : i, 1)[0]); }
  return out;
}

/* ---------- la mémoire : quand revoir une question ---------- */
/* boîte 0 : ratée, à reprendre ; ensuite 1, 3, 7 puis 21 jours, comptés en jours du calendrier (pas en 24 heures) */
export const DELAIS = [0, 1, 3, 7, 21];
export const jourDe = t => { const d = new Date(t); d.setHours(0, 0, 0, 0); return d.getTime(); };
const plus = (t, n) => { const d = new Date(jourDe(t)); d.setDate(d.getDate() + n); return d.getTime(); };
/* q : l'état d'une question ; renvoie son nouvel état. Une règle n'est pas sue en un soir : tant que la date n'est pas arrivée, une bonne
   réponse ne fait pas monter d'un cran. Juste du premier coup, sans l'avoir jamais ratée : on la revoit dans 3 jours, pas demain. */
export function range(q0, ok, t) {
  const q = Object.assign({ box: 0, seen: 0, ok: 0 }, q0), neuve = !q.seen;
  q.seen++; if (ok) q.ok++;
  if (!ok) { q.box = 0; q.due = jourDe(t); }
  else if (neuve) { q.box = 2; q.due = plus(t, DELAIS[2]); }
  else if (q.box === 0 || !q.due || q.due <= t) { q.box = Math.min(4, q.box + 1); q.due = plus(t, DELAIS[q.box]); }
  q.vu = t; return q;
}
export const estPreuve = (q0, t, blanc) => blanc || !q0 || !q0.seen || (!!q0.vu && t - q0.vu >= OUBLI);

/* « Tu t'en souviens ? » : les questions dues, les plus en retard d'abord ; jamais deux du même cours de suite quand on peut l'éviter,
   et pas plus de la moitié d'un même cours. dues : [{ id, cours, due, box }] */
export function choisis(dues, n = 6) {
  const l = dues.slice().sort((a, b) => a.due - b.due || a.box - b.box), max = Math.ceil(n / 2), c = {}, pris = [];
  for (const d of l) { if (pris.length >= n) break; if ((c[d.cours] || 0) >= max) continue; c[d.cours] = (c[d.cours] || 0) + 1; pris.push(d); }
  for (const d of l) { if (pris.length >= n) break; if (!pris.includes(d)) pris.push(d); }
  const out = []; while (pris.length) { const i = pris.findIndex(d => !out.length || out[out.length - 1].cours !== d.cours); out.push(pris.splice(i < 0 ? 0 : i, 1)[0]); }
  return out;
}
