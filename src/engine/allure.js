/* L'allure du temps, commune à la 3D et à l'heure de la leçon. 1 : la vie normale. 0,3 : tout passe au ralenti, le temps de regarder.
   Une image qui arrive, une phrase qui vient d'être dite, une consigne au volant : le monde ralentit, l'élève non.
   temps(n) : le temps du monde à l'instant réel n (en ms). Il ne saute jamais, même quand l'allure change en route. */
const maintenant = () => performance.now();
let S = [{ t0: 0, cum: 0, a0: 1, a1: 1, ms: 0 }];
const aire = (s, d) => { if (d <= 0 || !s.ms) return d * s.a1; const e = Math.min(d, s.ms), a = s.a0 + (s.a1 - s.a0) * e / s.ms; return (s.a0 + a) / 2 * e + (d - e) * s.a1; };
const morceau = n => { let i = S.length - 1; while (i > 0 && S[i].t0 > n) i--; return S[i]; };
export const temps = (n = maintenant()) => { const s = morceau(n); return s.cum + aire(s, n - s.t0); };
export const allure = (n = maintenant()) => { const s = morceau(n), d = n - s.t0; return !s.ms || d >= s.ms ? s.a1 : s.a0 + (s.a1 - s.a0) * Math.max(0, d) / s.ms; };
export function vers(v, ms = 0) { const n = maintenant(), s = S[S.length - 1]; if (s.a1 === v && (!s.ms || n >= s.t0 + s.ms)) return; const a0 = allure(n), cum = temps(n); S.push({ t0: n, cum, a0, a1: v, ms }); if (S.length > 60) S = S.slice(-40); }
