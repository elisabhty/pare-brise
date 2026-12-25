/* Pare-Brise — la voiture de la piste, sans une seule image : comment elle tourne, comment elle avance, ce qu'elle touche.
   Tout est vrai : empattement, rayon de braquage (10,5 m entre trottoirs), embrayage qui patine, moteur qui cale, boîte auto qui
   avance toute seule quand on relâche le frein. Module pur, testé seul (tests/piste.test.mjs).

   Repère : x vers la droite, y vers l'avant. Une pose est { x, y, a } : le milieu de l'essieu ARRIÈRE et le cap (a, en radians, positif
   vers la gauche). vol : le volant, de -1 (à fond à gauche) à 1 (à fond à droite). */
export const AUTO = { emp: 2.75, av: 3.5, ar: 0.7, dl: 0.92, epaule: 1.25, retro: 2.05 };   // empattement ; de l'essieu arrière aux pare-chocs ; demi-largeur ; l'épaule du conducteur ; ses rétroviseurs
/* la zone bleue peinte au sol est plus longue que celle où doit s'arrêter le pare-chocs : quand c'est bon, toute la voiture est dedans (Tom, arrêté juste, voyait son arrière dehors) */
export const ZONE = { avant: AUTO.av + AUTO.ar + 0.3, apres: 0.3 };
export const RAYON = 3.75, BRAQUE = Math.atan(AUTO.emp / RAYON);
const cl = (v, a, b) => Math.max(a, Math.min(b, v));
export const norme = a => Math.atan2(Math.sin(a), Math.cos(a));
export const deg = r => r * 180 / Math.PI, rad = d => d * Math.PI / 180;

/* ---------- la direction ---------- */
export const courbure = vol => -Math.tan(cl(vol, -1, 1) * BRAQUE) / AUTO.emp;
/* avance de ds mètres (négatif : en marche arrière), volant tenu */
export function roule(p, vol, ds) {
  const k = courbure(vol), a1 = p.a + k * ds;
  if (Math.abs(k) < 1e-6) return { x: p.x - Math.sin(p.a) * ds, y: p.y + Math.cos(p.a) * ds, a: a1 };
  return { x: p.x + (Math.cos(a1) - Math.cos(p.a)) / k, y: p.y + (Math.sin(a1) - Math.sin(p.a)) / k, a: a1 };
}
/* un point de la voiture : d devant l'essieu arrière, l vers la droite */
export const point = (p, d, l = 0) => ({ x: p.x - Math.sin(p.a) * d + Math.cos(p.a) * l, y: p.y + Math.cos(p.a) * d + Math.sin(p.a) * l });
export const coins = (p, m = 0, v = AUTO) => [[v.av + m, -v.dl - m], [v.av + m, v.dl + m], [-v.ar - m, v.dl + m], [-v.ar - m, -v.dl - m]].map(([d, l]) => point(p, d, l));
export const roues = p => [[AUTO.emp, -0.8], [AUTO.emp, 0.8], [0, -0.8], [0, 0.8]].map(([d, l]) => point(p, d, l));
/* une voiture garée, donnée par son milieu : la même, vue de l'essieu arrière */
export const garee = (x, y, a, v = AUTO) => { const m = (v.av - v.ar) / 2; return { x: x + Math.sin(a) * m, y: y - Math.cos(a) * m, a }; };
export const milieu = p => point(p, (AUTO.av - AUTO.ar) / 2);

/* ---------- ce qu'on touche ---------- */
const segPt = (p, a, b) => { const dx = b.x - a.x, dy = b.y - a.y, t = cl(((p.x - a.x) * dx + (p.y - a.y) * dy) / (dx * dx + dy * dy || 1), 0, 1); return Math.hypot(p.x - a.x - dx * t, p.y - a.y - dy * t); };
const dans = (p, P) => { let s = 0; for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length], c = (b.x - a.x) * (p.y - a.y) - (b.y - a.y) * (p.x - a.x); if (c && s && Math.sign(c) !== s) return false; if (c) s = Math.sign(c); } return true; };
/* la distance entre deux formes convexes ; 0 : elles se touchent */
export function ecart(P, Q) {
  if (P.some(p => dans(p, Q)) || Q.some(q => dans(q, P))) return 0; let m = 1e9;
  for (const [A, B] of [[P, Q], [Q, P]]) for (const p of A) for (let i = 0; i < B.length; i++) m = Math.min(m, segPt(p, B[i], B[(i + 1) % B.length]));
  // deux rectangles peuvent se croiser sans qu'aucun coin ne soit dans l'autre
  const cr = (a, b, c, d) => { const o = (p, q, r) => Math.sign((q.x - p.x) * (r.y - p.y) - (q.y - p.y) * (r.x - p.x)); return o(a, b, c) !== o(a, b, d) && o(c, d, a) !== o(c, d, b); };
  for (let i = 0; i < P.length; i++) for (let j = 0; j < Q.length; j++) if (cr(P[i], P[(i + 1) % P.length], Q[j], Q[(j + 1) % Q.length])) return 0;
  return m;
}
/* un trottoir : une ligne que les roues ne passent pas ; le côté interdit est à droite du sens de la ligne */
export const surTrottoir = (p, lignes) => { let m = 1e9; for (const L of lignes) for (const r of roues(p)) for (let i = 0; i < L.length - 1; i++) { const a = L[i], b = L[i + 1], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy), t = ((r.x - a[0]) * dx + (r.y - a[1]) * dy) / l; if (t < -0.05 || t > l + 0.05) continue; m = Math.min(m, (dx * (r.y - a[1]) - dy * (r.x - a[0])) / l); } return m - 0.12; };   // demi-largeur du pneu

/* ---------- le moteur, l'embrayage, la boîte ---------- */
const M = 1150, R = 0.3, J = 0.3, G = { N: 0, 1: 14.4, 2: 8.2, 3: 5.5, 4: 4.1, 5: 3.3, R: -13.6 }, RAL = 89, CALE = 46;   // masse, rayon de roue, inertie du moteur, démultiplications, ralenti et calage (rad/s)
export const PATINE = { haut: 0.72, bas: 0.26 };        // la zone où l'embrayage patine (1 : pédale au plancher, 0 : relâchée)
export const prise = emb => cl((PATINE.haut - emb) / (PATINE.haut - PATINE.bas), 0, 1);
export function mecanique(mode = 'auto') {
  const V = {
    mode, rap: mode === 'auto' ? 'P' : 'N', v: 0, w: RAL, emb: mode === 'auto' ? 0 : 1, frein: 1, gaz: 0, fam: false, pente: 0, cale: false, choc: 0, recul: 0, patine: 0, pousse: 0,
    get tours() { return this.w * 9.5493; }, get kmh() { return this.v * 3.6; },
    /* passer un rapport : rend '' si c'est fait, ou ce qui manque */
    passe(r) {
      if (r === this.rap) return '';
      if (mode === 'auto') { if (this.frein < 0.22) return 'frein'; if (Math.abs(this.v) > 0.25 && r !== 'N') return 'arret'; this.rap = r; return ''; }
      if (this.emb < 0.8) return 'emb'; if ((r === 'R' || this.rap === 'R') && r !== 'N' && Math.abs(this.v) > 0.3) return 'arret'; this.rap = r; return '';
    },
    demarre() { this.cale = false; this.w = RAL; },
    pas(dt) {
      const n = Math.max(1, Math.ceil(dt / 0.004)), h = dt / n; this.choc = 0;
      for (let i = 0; i < n; i++) (mode === 'auto' ? this._auto : this._manu).call(this, h);
      this.recul = this.v < 0 && this.rap !== 'R' ? this.recul - this.v * dt : this.v > 0.2 ? 0 : this.recul;
    },
    /* les forces qui retiennent : elles arrêtent la voiture, elles ne la font jamais repartir en arrière */
    _pose(F, h) {
      this.pousse = F;   // ce que le moteur tire, voiture tenue ou pas : l'avant se soulève (ressenti.js)
      const pese = -M * 9.81 * Math.sin(this.pente), tient = 9500 * this.frein * this.frein + (this.fam ? 6500 : 0) + (mode === 'auto' && this.rap === 'P' ? 2e4 : 0) + 130 + Math.abs(this.v) * 9;
      const libre = this.v + (F + pese) / M * h, f = tient / M * h, v1 = Math.abs(libre) <= f ? 0 : libre - Math.sign(libre) * f; this.choc = Math.max(this.choc, Math.abs(v1 - this.v) / h); this.v = v1;
    },
    _auto(h) {
      const s = this.rap === 'D' ? 1 : this.rap === 'R' ? -1 : 0, u = this.v * s, g = this.gaz; let F = 0;
      if (s) F = s * (Math.max(-420, 1300 * (1 - u / 1.55)) + g * Math.min(4600, 52000 / Math.max(3, Math.abs(u))));
      const vise = !s ? RAL + g * 330 : RAL + g * 190 + Math.abs(u) * 5.5; this.w += (vise - this.w) * Math.min(1, h * 5); this._pose(F, h);
    },
    _manu(h) {
      // l'embrayage mord de plus en plus fort ; tenu à mi-course, il laisse passer une part de la vitesse du moteur : on dose l'allure avec le pied gauche
      const k = G[this.rap], e = k ? prise(this.emb) : 0, cap = 190 * e * e * e, wr = this.v * k / R, d = this.w * Math.min(1, 0.12 + e * 1.15) - wr;
      const Tc = e ? cap * cl(d / 5, -1, 1) : 0; this.patine = e && Math.abs(this.w - wr) > 6 ? e : 0;
      if (!this.cale) {
        const ral = cl((RAL + 6 - this.w) * 4, 0, 74), T = ral + this.gaz * 128 * cl((640 - this.w) / 60, 0, 1) - 7 - this.w * 0.055;
        this.w = Math.max(0, this.w + (T - Tc) / J * h); if (this.w < CALE) { this.cale = true; this.w = 0; this.gaz = 0; }
      } else this.w = 0;
      this._pose(Tc * k / R * 0.9 * (this.cale && Math.abs(this.v) < 0.05 ? 0 : 1), h);
    }
  };
  return V;
}
/* la double commande de Plot : il débraie, il freine */
export const plotFreine = V => { if (V.mode !== 'auto') V.emb = 1; V.frein = 1; V.gaz = 0; };

/* ---------- les trajectoires : une suite de volants tenus et de mètres parcourus ---------- */
/* arc qui tourne de « angle » (radians, positif vers la gauche) avec ce volant, en avant (1) ou en arrière (-1) */
export const metres = (vol, angle) => angle / courbure(vol);
export function deroule(p0, etapes, pas = 0.05) {
  let p = { ...p0 }; const L = [{ ...p, e: -1, vol: 0 }];
  etapes.forEach((q, e) => { const n = Math.max(1, Math.ceil(Math.abs(q.m) / pas)); for (let i = 0; i < n; i++) { p = roule(p, q.vol, q.m / n); L.push({ ...p, e, vol: q.vol }); } });
  return L;
}
/* remonte une suite à partir de l'arrivée : où il faut être au départ pour finir pile là */
export function depuisLaFin(fin, etapes) { let p = { ...fin }; for (const q of [...etapes].reverse()) p = roule(p, q.vol, -q.m); return p; }
/* la plus petite distance aux obstacles le long du chemin */
export const marge = (L, obst) => { let m = 1e9; for (const p of L) { const c = coins(p); for (const o of obst) m = Math.min(m, ecart(c, o)); } return m; };
