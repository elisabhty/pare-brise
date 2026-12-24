/* Le rythme d'une leçon. Elisa, le 24 décembre 2026 : « C'est trop rapide pour chaque situation, on n'arrive pas à comprendre. »
   Une situation à la fois, en trois temps : l'image arrive et on la regarde ; la voix explique ; puis elle se tait et on garde l'image.
   Pendant les silences, la scène passe au ralenti (engine/allure.js) : le panneau reste devant nous.
   Module pur : le lecteur, la durée affichée des cours et les tests comptent pareil. */
export const ARRIVE = 900, RESTE = 1700, RESTE_MAX = 3200, MINI = 8000, LENT = 0.3, SOUFFLE = 180;   // en millisecondes ; LENT : l'allure pendant un silence
export const mots = t => t.trim().split(/\s+/).length;
/* la durée d'écriture d'une phrase, toujours la même : les scènes sont réglées dessus */
export const base = t => (mots(t) * 0.36 + 0.4) * 1000;
/* k : la phrase. Une image change au début d'une phrase, jamais au milieu (vérifié au build). */
export const debute = (sc, k) => k === 0 || (sc.plans || []).some(q => q.p === k);
/* « a » : l'allure de la voix (1 : la durée d'écriture ; 0,88 : elle prend son temps) */
export const dit = (s, a) => (base(s || '') + SOUFFLE) / a;
export const avant = (sc, k) => (debute(sc, k) ? ARRIVE : 0);
const COURT = ['titre', 'defile', 'fin'], QUESTION = ['quiz', 'touche'];
export function apres(sc, k, a) {
  const n = sc.sents.length, dernier = k >= n - 1; if (dernier ? QUESTION.includes(sc.type) : !debute(sc, k + 1)) return 0;
  if (COURT.includes(sc.type)) return 900;
  let d = Math.min(k, n - 1), t = 0; for (; d > 0; d--) { t += dit(sc.sents[d], a); if (debute(sc, d)) break; } if (d === 0) t += dit(sc.sents[0], a);
  return Math.max(RESTE, Math.min(RESTE_MAX, MINI - ARRIVE - t));
}
export const tient = (sc, k, a) => avant(sc, k) + dit(sc.sents[k], a) + apres(sc, k, a);
export const duree = (sc, a) => sc.sents.reduce((t, s, k) => t + tient(sc, k, a), 0);
