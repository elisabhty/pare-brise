/* Pare-Brise — les modèles 3D : voitures, usagers, arbres, immeubles, mobilier.
   Une seule direction artistique, celle de Plot : des volumes ronds et pleins, comme des jouets bien finis, des peintures
   qui prennent la lumière, des bords doux. Rien n'est téléchargé : tout est sculpté ici, une fois, puis partagé.
   Chaque modèle fusionne ses pièces (couleurs portées par les sommets) : peu d'appels de dessin, donc fluide sur iPhone. */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export const V = (x, y, z) => new THREE.Vector3(x, y, z);
export const lerp = (a, b, t) => a + (b - a) * t;
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const rng = seed => () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

/* ---------- caches de géométries et matériaux (jamais libérés) ---------- */
export const G = {}, M = {};
export const geo = (k, f) => G[k] || (G[k] = f());
export const mat = (k, f) => M[k] || (M[k] = f());
export const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.75, metalness: 0, ...o });
export const cloth = c => mat('c' + c, () => std(c, { roughness: 0.85 }));
export const glow = (c, i = 1) => mat('g' + c + i, () => new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(i), toneMapped: false }));
export const shadowAll = (g, cast = true) => { g.traverse(n => { if (n.isMesh && !n.userData.plat) { n.castShadow = cast; n.receiveShadow = true; } }); return g; };
export function canvas(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); return c; }
const RB = (w, h, d, r = 0.05, s = 2) => new RoundedBoxGeometry(w, h, d, s, r);

/* matières communes : pièces peintes par sommet (mates), pièces brillantes, vitrage, peinture de carrosserie */
export const vc = () => mat('vc', () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.82, metalness: 0 }));
export const vcb = () => mat('vcb', () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.38, metalness: 0.15 }));
export const verre = () => mat('glass', () => new THREE.MeshStandardMaterial({ color: 0x3C4653, roughness: 0.05, metalness: 0.86, envMapIntensity: 1.25 }));
export const peinture = color => mat('paint' + color, () => new THREE.MeshStandardMaterial({ color, roughness: 0.24, metalness: 0.12, envMapIntensity: 1.15 }));

/* ---------- fusion : [géométrie, couleur, position, rotation, échelle] → une géométrie avec couleurs par sommet ---------- */
const mtx = new THREE.Matrix4(), eul = new THREE.Euler(), quat = new THREE.Quaternion(), colr = new THREE.Color();
export function fusion(parts, ombre) {
  const L = parts.map(([g0, couleur, p = [0, 0, 0], r = [0, 0, 0], s = 1]) => {
    const g = g0.index ? g0.clone() : (() => { const c = g0.clone(), n = c.attributes.position.count; c.setIndex([...Array(n).keys()]); return c; })();
    const sc = Array.isArray(s) ? s : [s, s, s];
    mtx.compose(V(...p), quat.setFromEuler(eul.set(...r)), V(...sc)); g.applyMatrix4(mtx);
    if (sc[0] * sc[1] * sc[2] < 0) { const ix = g.index.array; for (let i = 0; i < ix.length; i += 3) { const t = ix[i]; ix[i] = ix[i + 1]; ix[i + 1] = t; } }
    Object.keys(g.attributes).forEach(k => { if (k !== 'position' && k !== 'normal' && k !== 'color') g.deleteAttribute(k); });
    const n = g.attributes.position.count, P = g.attributes.position, N = g.attributes.normal;
    if (!g.attributes.color || couleur !== null) {
      const a = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) {
        const c = typeof couleur === 'function' ? couleur(P.getX(i), P.getY(i), P.getZ(i), N ? N.getY(i) : 0) : couleur;
        colr.set(c ?? 0xffffff); a[i * 3] = colr.r; a[i * 3 + 1] = colr.g; a[i * 3 + 2] = colr.b;
      }
      g.setAttribute('color', new THREE.BufferAttribute(a, 3));
    }
    g.morphAttributes = {}; return g;
  });
  const m = mergeGeometries(L, false); L.forEach(g => g.dispose());
  // ombre douce peinte dans les sommets (sous un feuillage, au pied d'un mur) : k(x, y, z, ny) entre 0 et 1
  if (ombre) { const P = m.attributes.position, N = m.attributes.normal, C = m.attributes.color; for (let i = 0; i < P.count; i++) { const k = ombre(P.getX(i), P.getY(i), P.getZ(i), N.getY(i)); C.setXYZ(i, C.getX(i) * k, C.getY(i) * k, C.getZ(i) * k); } }
  return m;
}
const mesh = (g, m) => new THREE.Mesh(g, m);

/* ---------- nappe : une surface f(u, v) → [x, y, z], maillée, avec décalage vers l'extérieur pour y poser une pièce ---------- */
function nappe(f, us, vs, { off = 0, flip = false } = {}) {
  const pos = [], idx = [], nu = us.length, nv = vs.length, e = 1e-3;
  for (const u of us) for (const v of vs) {
    let p = f(u, v);
    if (off) { const a = f(u + e, v), b = f(u - e, v), c = f(u, v + e), d = f(u, v - e); const t1 = V(a[0] - b[0], a[1] - b[1], a[2] - b[2]), t2 = V(c[0] - d[0], c[1] - d[1], c[2] - d[2]); const n = t1.cross(t2).normalize().multiplyScalar(flip ? -off : off); p = [p[0] + n.x, p[1] + n.y, p[2] + n.z]; }
    pos.push(p[0], p[1], p[2]);
  }
  for (let i = 0; i < nu - 1; i++) for (let j = 0; j < nv - 1; j++) { const a = i * nv + j, b = a + 1, c = a + nv, d = c + 1; if (flip) idx.push(a, b, c, b, d, c); else idx.push(a, c, b, b, c, d); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  return g;
}
/* referme une nappe périodique : les normales des deux bords de la couture sont égalisées (pas de trait sur la carrosserie) */
function couture(g, nu, nv) { const N = g.attributes.normal; for (let i = 0; i < nu; i++) { const a = i * nv, b = a + nv - 1, x = N.getX(a) + N.getX(b), y = N.getY(a) + N.getY(b), z = N.getZ(a) + N.getZ(b), l = Math.hypot(x, y, z) || 1; N.setXYZ(a, x / l, y / l, z / l); N.setXYZ(b, x / l, y / l, z / l); } return g; }
const pas = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => a + (b - a) * i / n);
const se = (t, n) => Math.sign(t) * Math.pow(Math.abs(t), 2 / n);
/* interpolation douce dans une table [[x, y], …] */
function courbe(tab) { return x => { if (x <= tab[0][0]) return tab[0][1]; for (let i = 1; i < tab.length; i++) if (x <= tab[i][0]) { const [x0, y0] = tab[i - 1], [x1, y1] = tab[i], t = (x - x0) / (x1 - x0); return y0 + (y1 - y0) * t * t * (3 - 2 * t); } return tab[tab.length - 1][1]; }; }

/* ======================= Voitures ======================= */
/* Trois carrosseries, l'avant vers -z : citadine, berline, familiale (SUV). Mêmes repères d'une à l'autre (toit, feux, roues). */
const SILH = {
  citadine: h => ({ top: [[-h, 0.66], [-h + 0.35, 0.76], [-h + 0.95, 0.87], [-h + 1.3, 0.93], [0, 0.965], [h - 0.35, 0.97], [h, 0.86]], F0: -h + 1.02, F1: -h + 1.92, B0: h - 0.2, B1: h - 0.86, toit: 1.47, larg: 0.92 }),
  berline: h => ({ top: [[-h, 0.64], [-h + 0.4, 0.74], [-h + 1.1, 0.84], [-h + 1.45, 0.9], [0, 0.93], [h - 0.75, 0.95], [h - 0.2, 0.93], [h, 0.84]], F0: -h + 1.2, F1: -h + 2.12, B0: h - 0.52, B1: h - 1.4, toit: 1.42, larg: 0.91 }),
  suv: h => ({ top: [[-h, 0.78], [-h + 0.35, 0.88], [-h + 1.0, 0.98], [-h + 1.3, 1.03], [0, 1.06], [h - 0.35, 1.07], [h, 0.96]], F0: -h + 1.05, F1: -h + 1.85, B0: h - 0.16, B1: h - 0.62, toit: 1.64, larg: 0.95 })
};
function carrosserie(type, len, fin) {
  const h = len / 2, S = SILH[type](h), top = courbe(S.top), yb = type === 'suv' ? 0.3 : 0.24, W = S.larg;
  // la caisse : une section ronde qui file de l'avant à l'arrière et se referme sur les boucliers
  const caisse = (u, v) => {
    const a = u * 2 - 1, z = h * Math.sin(a * Math.PI / 2), k = Math.abs(z / h), ew = Math.pow(Math.max(0, 1 - Math.pow(k, 9)), 1 / 5), eh = Math.pow(Math.max(0, 1 - Math.pow(k, 12)), 1 / 3.2);
    const yt = top(z), yc = 0.52, th = v * Math.PI * 2 - Math.PI / 2, c = Math.cos(th), s = Math.sin(th);
    let y = s > 0 ? yc + (yt - yc) * se(s, 4.2) : yc + (yc - yb) * se(s, 5);
    let x = W * (1 - 0.05 * Math.pow(k, 4)) * se(c, 4.2) * ew;
    y = yc + (y - yc) * eh;
    if (y > 0.62) x *= 1 - 0.07 * Math.pow((y - 0.62) / 0.36, 2); else if (y < 0.5) x *= 1 - 0.06 * Math.pow((0.5 - y) / 0.26, 2);
    return [x, y, z];
  };
  const nu = fin ? 40 : 16, nv = fin ? 36 : 16;
  const corps = couture(nappe(caisse, pas(0, 1, nu), pas(0, 1, nv), { flip: true }), nu + 1, nv + 1);
  // l'habitacle : une bulle de verre, rectangle arrondi vu de dessus, qui se resserre vers le toit
  const y0 = top(0) - 0.1, yT = S.toit;
  const rang = [[0, 1, 0], [0.3, 1, 0.3], [0.62, 1, 0.6], [0.9, 1, 0.84], [1, 0.985, 0.925], [1.03, 0.94, 0.965], [1.04, 0.8, 0.985], [1.05, 0.5, 0.997], [1.05, 0.001, 1]];
  const bulle = (r, p) => {
    const i = clamp(Math.floor(r), 0, rang.length - 2), t = clamp(r - i, -0.2, 1.2), A = rang[i], B = rang[i + 1], q = lerp(A[0], B[0], t), sc = lerp(A[1], B[1], t), y = lerp(y0, yT, lerp(A[2], B[2], t));
    const F = lerp(S.F0, S.F1, Math.pow(Math.max(0, q), 0.92)), Bk = lerp(S.B0, S.B1, Math.pow(Math.max(0, q), 1.1)), a = lerp(W - 0.11, W - 0.27, q) * sc, b = (Bk - F) / 2 * sc, zc = (Bk + F) / 2, R = Math.min(0.2 * sc, a, b);
    p = ((p % 8) + 8) % 8; const seg = Math.floor(p), f = p - seg; let x, z;
    const arc = (cx, cz, a0) => { const th = a0 + f * Math.PI / 2; x = cx + R * Math.cos(th); z = cz + R * Math.sin(th); };
    if (seg === 0) { x = a; z = lerp(-(b - R), b - R, f); } else if (seg === 1) arc(a - R, b - R, 0); else if (seg === 2) { z = b; x = lerp(a - R, -(a - R), f); } else if (seg === 3) arc(-(a - R), b - R, Math.PI / 2);
    else if (seg === 4) { x = -a; z = lerp(b - R, -(b - R), f); } else if (seg === 5) arc(-(a - R), -(b - R), Math.PI); else if (seg === 6) { z = -b; x = lerp(-(a - R), a - R, f); } else arc(a - R, -(b - R), Math.PI * 1.5);
    const bomb = 1 - Math.pow(x / Math.max(0.01, a), 2); z += z < 0 ? -0.07 * bomb * sc : 0.03 * bomb * sc;
    return [x, y, zc + z];
  };
  const ps = [], cs = fin ? 5 : 3, ls = fin ? [5, cs, 5, cs, 5, cs, 5, cs] : [2, cs, 2, cs, 2, cs, 2, cs]; ls.forEach((n, s) => { for (let i = 0; i < n; i++) ps.push(s + i / n); }); ps.push(8);
  const rs = r1 => (fin ? [0, 1, 2, 3, 3.5, 4, 5, 6, 7, 8] : [0, 1.5, 3, 4, 5, 6.5, 8]).filter(r => r <= r1);
  const vitres = couture(nappe(bulle, rs(4), ps), rs(4).length, ps.length);
  const toit = couture(nappe(bulle, (fin ? [2.86, 3, 3.5, 4, 5, 6, 7, 8] : [2.86, 4, 5, 6.5, 8]), ps, { off: 0.012 }), fin ? 8 : 5, ps.length);
  const mont = (p0, p1, r0 = 0, r1 = 3.1, n = 4) => nappe(bulle, pas(r0, r1, fin ? 5 : 2), pas(p0, p1, n), { off: 0.01 });
  /* poser une pièce sur la tôle : elle en suit le galbe, au lieu d'y être collée. face(x, y, s) : où est la caisse, devant (s = -1) ou derrière (1) ; flanc(y, z) : sur le côté */
  const dedans = (x, y, z) => {
    const k = Math.abs(z / h); if (k >= 1) return false; const ew = Math.pow(1 - Math.pow(k, 9), 1 / 5), eh = Math.pow(1 - Math.pow(k, 12), 1 / 3.2), haut = y > 0.52, H = (haut ? top(z) - 0.52 : 0.52 - yb) * eh; let X = W * (1 - 0.05 * Math.pow(k, 4)) * ew;
    if (y > 0.62) X *= 1 - 0.07 * Math.pow((y - 0.62) / 0.36, 2); else if (y < 0.5) X *= 1 - 0.06 * Math.pow((0.5 - y) / 0.26, 2); return Math.pow(Math.abs(x) / X, 4.2) + Math.pow(Math.abs(y - 0.52) / H, haut ? 4.2 : 5) < 1;
  };
  const face = (x, y, c) => { let lo = 0, hi = h; for (let i = 0; i < 24; i++) { const m = (lo + hi) / 2; if (dedans(x, y, c * m)) lo = m; else hi = m; } return c * lo; };
  const flanc = (y, z) => { let lo = 0, hi = W + 0.1; for (let i = 0; i < 24; i++) { const m = (lo + hi) / 2; if (dedans(m, y, z)) lo = m; else hi = m; } return lo; };
  /* une pièce au contour arrondi (rond : 0, un rectangle ; 1, une ellipse), penchée (biais), posée devant ou derrière */
  const piece = (c, cx, cy, l, H, { rond = 0.5, biais = 0, fuite = 0, e = 0.006, n = fin ? 16 : 5, m = fin ? 7 : 3 } = {}) => nappe((u, v) => { const A = u * 2 - 1, B = v * 2 - 1, a = A * Math.sqrt(1 - rond * B * B / 2), b2 = B * Math.sqrt(1 - rond * A * A / 2), x = cx + a * l + b2 * biais, y = cy + b2 * H * (1 - fuite * a) + 0; return [x, y, face(x, y, c) + c * e]; }, pas(0, 1, n), pas(0, 1, m), { flip: c < 0 });
  const miroir = (P, coul) => [[P, coul], [P, coul, [0, 0, 0], [0, 0, 0], [-1, 1, 1]]];
  const wz = h - 0.75, wx = W - 0.088, yh = top(0) - 0.04, N = 0x171C24, N2 = 0x232A34;
  // les montants : fins devant, un vrai montant de custode derrière, et la vitre qui file entre les deux
  const custode = type === 'berline' ? 1.86 : 1.62, ext = [];
  const peint = [[corps, 0xffffff], [toit, 0xffffff], [mont(7.16, 7.78), 0xffffff], [mont(5.22, 5.84), 0xffffff], [mont(0.86, custode), 0xffffff], [mont(5 - custode, 4.14), 0xffffff]];
  // les rétroviseurs : une coque, son miroir derrière, sur un pied
  const RB = (w, h2, d, r, s2 = 3) => (fin ? new RoundedBoxGeometry(w, h2, d, s2, r) : new THREE.BoxGeometry(w, h2, d));
  for (const sx of [-1, 1]) ext.push([RB(0.2, 0.125, 0.11, 0.045, 4), 0xffffff, [sx * (W + 0.045), S.toit - 0.475, S.F0 + 0.44], [0, sx * 0.14, sx * 0.05]]);
  peint.push(...ext);
  const det = [], arcade = geo('arcade' + fin, () => { const q = new THREE.Shape(), t = -0.1 * Math.PI; q.absarc(0, 0, 0.405, t, Math.PI - t, false); q.closePath(); return new THREE.ExtrudeGeometry(q, { depth: 0.36, bevelEnabled: false, curveSegments: fin ? 36 : 12 }).rotateY(Math.PI / 2); });
  // les passages de roue : un puits sombre ouvert dans la tôle, ourlé d'une lèvre fine
  for (const sx of [-1, 1]) for (const z of [-wz, wz + 0.05]) {
    const x = Math.max(...[-0.4, -0.2, 0, 0.2, 0.4].map(d => flanc(0.6, clamp(z + d, -h + 0.2, h - 0.2)))) + 0.004;
    det.push([arcade, 0x0B0E13, [sx > 0 ? x - 0.36 : -x, 0.36, z]]);
    if (fin) det.push([geo('levre', () => new THREE.TorusGeometry(0.408, 0.017, 8, 44, Math.PI * 1.14).rotateZ(-Math.PI * 0.07).rotateY(Math.PI / 2)), N2, [sx * (x - 0.002), 0.36, z]]);
    else det.push([geo('levre0', () => new THREE.TorusGeometry(0.408, 0.017, 4, 12, Math.PI * 1.1).rotateZ(-Math.PI * 0.05).rotateY(Math.PI / 2)), N2, [sx * (x - 0.002), 0.36, z]]);
  }
  // le bas de caisse et les boucliers : un plastique sombre qui court tout autour, au ras de la tôle
  const u0 = 0.075, sous = nappe((u, v) => { const y = lerp(yb + 0.012, type === 'suv' ? 0.45 : 0.355, v), z = lerp(-wz + 0.4, wz - 0.35, u); return [flanc(y, z) + 0.005, y, z]; }, pas(0, 1, fin ? 14 : 4), pas(0, 1, fin ? 5 : 2), { flip: true });
  det.push(...miroir(sous, N2)); void u0;
  det.push([piece(1, 0, 0.352, 0.74, 0.085, { rond: 0.22, fuite: 0, e: 0.008 }), N2], [piece(-1, 0, 0.4, 0.66, 0.1, { rond: 0.3, e: 0.008 }), N]);
  // devant : la calandre fine entre les phares ; derrière : le bandeau qui relie les feux
  const yp = S.top[0][1] + (type === 'suv' ? -0.02 : 0.005), yf = Math.min(top(h - 0.05) - 0.1, type === 'suv' ? 0.92 : 0.82);
  det.push([piece(-1, 0, yp - 0.035, 0.46, 0.032, { rond: 0.5, e: 0.007 }), N], [piece(1, 0, yf, 0.6, 0.03, { rond: 0.1, e: 0.006 }), N]);
  for (const sx of [-1, 1]) { det.push([piece(-1, sx * 0.565, yp - 0.03, 0.232, 0.068, { rond: 0.7, biais: sx * 0.04, fuite: sx * -0.2, e: 0.007 }), N]); det.push([piece(1, sx * 0.62, yf, 0.235, 0.088, { rond: 0.55, biais: sx * -0.03, e: 0.007 }), 0x2A0A10]); }
  const phare = fusion([-1, 1].map(sx => [piece(-1, sx * 0.572, yp - 0.027, 0.196, 0.044, { rond: 0.75, biais: sx * 0.034, fuite: sx * -0.2, e: 0.016 }), 0xffffff])), feu = fusion([-1, 1].map(sx => [piece(1, sx * 0.622, yf, 0.21, 0.068, { rond: 0.6, biais: sx * -0.026, e: 0.016 }), 0xffffff]));
  const recul = fusion([-1, 1].map(sx => [piece(1, sx * 0.6, yf - 0.128, 0.12, 0.036, { rond: 0.4, e: 0.02 }), 0xffffff]));   // les feux blancs de la marche arrière
  // les plaques : le blanc, la bande bleue, sept signes
  for (const [c, y] of [[-1, 0.44], [1, 0.6]]) { det.push([piece(c, 0, y, 0.283, 0.075, { rond: 0.05, e: 0.009 }), N2], [piece(c, 0, y, 0.265, 0.058, { rond: 0.03, e: 0.013 }), 0xF4F5F2], [piece(c, c * -0.238, y, 0.027, 0.06, { rond: 0.04, e: 0.017, n: 3, m: 3 }), 0x1F55C8]); if (fin) [-0.17, -0.125, -0.045, 0, 0.045, 0.135, 0.18].forEach(x => det.push([RB(0.02, 0.058, 0.005, 0.002, 1), 0x3A414C, [c * x, y, face(c * x, y, c) + c * 0.016]])); }
  if (fin) {
    // les portes : une seule ligne fine, du bas de vitre au bas de caisse
    const mz = (S.F0 + S.B0) / 2 - 0.02, joint = pts => { const C = new THREE.CatmullRomCurve3(pts.map(([y, z]) => V(flanc(y, z) + 0.0015, y, z)), false, 'catmullrom', 0.05); return new THREE.TubeGeometry(C, 40, 0.0052, 5); }, zA = S.F0 + 0.3, zD = Math.min(S.B0 - 0.3, wz - 0.06);
    [joint([[yh + 0.02, zA + 0.05], [0.72, zA], [0.5, zA + 0.01], [0.372, zA + 0.07]]), joint([[yh + 0.02, mz], [0.72, mz - 0.004], [0.5, mz - 0.004], [0.372, mz]]), joint([[yh + 0.02, zD], [0.84, zD - 0.02], [0.76, zD - 0.1]]), joint([[0.374, zA + 0.07], [0.374, mz], [0.374, wz - 0.4]])].forEach(g => det.push(...miroir(g, 0x59616E)));
    for (const z of [mz - 0.17, zD - 0.17]) for (const sx of [-1, 1]) det.push([geo('poignee', () => new THREE.CapsuleGeometry(0.0125, 0.13, 4, 8).rotateX(Math.PI / 2).scale(0.8, 1, 1)), 0xB9C0CA, [sx * (flanc(yh - 0.085, z) + 0.008), yh - 0.085, z]]);
    // le montant du milieu, noir, et le jonc sous les vitres
    det.push([mont(0.475, 0.535, 0, 3.1, 1), N], [mont(4.465, 4.525, 0, 3.1, 1), N]);
    for (const sx of [-1, 1]) det.push([RB(0.135, 0.078, 0.01, 0.004, 1), 0x7C8FA4, [sx * (W + 0.052), S.toit - 0.475, S.F0 + 0.4925], [0, sx * 0.14, sx * 0.05]], [RB(0.1, 0.03, 0.05, 0.012, 2), N, [sx * (W - 0.05), S.toit - 0.515, S.F0 + 0.44]]);
    for (const sx of [-1, 1]) det.push([geo('essuie', () => new THREE.CapsuleGeometry(0.008, 0.46, 2, 6).rotateZ(Math.PI / 2)), N, [sx * 0.29 - 0.05, top(S.F0) + 0.028, S.F0 - 0.035], [0, sx * 0.05, 0.03]]);
  }
  return { paint: fusion(peint), glass: vitres, trim: fusion(det), phare, feu, recul, S, h, W, wx, wz, top, corps, bulle, mont, det, peint, ext };
}
const CAISSES = {};
export const caisseDe = (type, len, fin) => CAISSES[type + len + fin] || (CAISSES[type + len + fin] = carrosserie(type, len, fin));

/* une roue : pneu arrondi, jante à cinq branches, moyeu */
export const roueGeo = (fin = true, R = 0.35, w = 0.24, jante = 0xD9DEE6) => geo(`roue${fin}${R}${w}${jante}`, () => {
  const n = fin ? 48 : 14, k = R / 0.35;
  if (!fin) return fusion([[new THREE.LatheGeometry([[0.24 * k, -w / 2], [0.33 * k, -w / 2], [R, -w * 0.28], [R, w * 0.28], [0.33 * k, w / 2], [0.24 * k, w / 2]].map(([x, y]) => new THREE.Vector2(x, y)), n).rotateZ(Math.PI / 2), 0x1B1E24], [new THREE.CylinderGeometry(0.24 * k, 0.24 * k, w - 0.05, n).rotateZ(Math.PI / 2), jante], [new THREE.CylinderGeometry(0.13 * k, 0.13 * k, w - 0.03, 8).rotateZ(Math.PI / 2), 0x6A727E]]);
  const pneu = new THREE.LatheGeometry([[0.2 * k, -w / 2 + 0.01], [0.3 * k, -w / 2], [0.34 * k, -w / 2 + 0.035], [R, -w * 0.2], [R, w * 0.2], [0.34 * k, w / 2 - 0.035], [0.3 * k, w / 2], [0.2 * k, w / 2 - 0.01]].map(([x, y]) => new THREE.Vector2(x, y)), n).rotateZ(Math.PI / 2);
  const P = [[pneu, 0x1B1E24], [new THREE.CylinderGeometry(0.235 * k, 0.235 * k, w - 0.07, n).rotateZ(Math.PI / 2), 0x3A414C]];
  for (const sx of [-1, 1]) {
    P.push([new THREE.TorusGeometry(0.222 * k, 0.02 * k, fin ? 7 : 4, n).rotateY(Math.PI / 2), jante, [sx * (w / 2 - 0.022), 0, 0]]);
    if (fin) for (let i = 0; i < 5; i++) { const a = i * Math.PI * 2 / 5; P.push([RB(0.03, 0.19 * k, 0.062 * k, 0.014, 1), jante, [sx * (w / 2 - 0.028), Math.cos(a) * 0.115 * k, Math.sin(a) * 0.115 * k], [a, 0, 0]]); }
    else P.push([new THREE.CylinderGeometry(0.17 * k, 0.17 * k, 0.02, 10).rotateZ(Math.PI / 2), jante, [sx * (w / 2 - 0.02), 0, 0]]);
    P.push([new THREE.CylinderGeometry(0.05 * k, 0.05 * k, 0.03, 10).rotateZ(Math.PI / 2), 0xB4BBC6, [sx * (w / 2 - 0.012), 0, 0]]);
  }
  return fusion(P);
});
/* l'ombre de contact : une tache douce sous chaque véhicule, elle le pose sur la route */
let ombreT = null;
export function ombreTex() {
  if (ombreT) return ombreT;
  const c = canvas(128, 128, (x, w, h) => { const d = x.createImageData(w, h); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const u = Math.abs(i / (w - 1) * 2 - 1), v = Math.abs(j / (h - 1) * 2 - 1), e = Math.pow(Math.pow(u, 3.4) + Math.pow(v, 3.4), 1 / 3.4), a = clamp(1 - e, 0, 1), k = (j * w + i) * 4; d.data[k] = d.data[k + 1] = d.data[k + 2] = 255; d.data[k + 3] = 255 * Math.min(1, a * a * (3 - 2 * a) * 1.25); } x.putImageData(d, 0, 0); });
  ombreT = new THREE.CanvasTexture(c); return ombreT;
}
export const ombreMat = () => mat('ombreC', () => new THREE.MeshBasicMaterial({ map: ombreTex(), color: 0x0A1020, transparent: true, opacity: 0.62, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }));
export const ombreGeo = () => geo('ombreG', () => new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2));
export function ombre(l, L, y = 0.022) { const m = mesh(ombreGeo(), ombreMat()); m.scale.set(l, 1, L); m.position.y = y; m.renderOrder = 2; m.userData.plat = true; return m; }

/* feux : phare en amande, feu arrière ; matières propres à la voiture (elles s'allument) */
const phareG = () => geo('phare', () => new THREE.SphereGeometry(0.1, 20, 12).scale(1.9, 0.86, 0.75));
const feuArG = () => geo('feuAr', () => RB(0.44, 0.14, 0.12, 0.055, 3));

const TEINTES_VARIEES = ['citadine', 'berline', 'suv', 'citadine'];
/* le bandeau bleu du toit : c'est lui qui dit « notre voiture ». « AUTO-ÉCOLE » pour qui apprend ; pour qui a déjà eu un permis, le nom de l'app (Rachid, réunion n° 2) */
let toitTxt = 'AUTO-ÉCOLE', toitT = null, toitD = null;
const peintToit = (x, w, hh) => { x.fillStyle = '#0A66FF'; x.fillRect(0, 0, w, hh); x.fillStyle = '#fff'; x.font = '800 74px -apple-system, "SF Pro Display", "Inter Variable", Arial, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(toitTxt, w / 2, hh / 2 + 5, w - 40); };
const peintDessus = (x, w, hh) => { x.fillStyle = '#F6F9FF'; x.fillRect(0, 0, w, hh); x.fillStyle = '#0A56DB'; x.font = '800 84px -apple-system, "SF Pro Display", "Inter Variable", Arial, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(toitTxt, w / 2, hh / 2 + 5, w - 24); };
export function enseigne(t) { if (t === toitTxt) return; toitTxt = t; if (toitD) { peintDessus(toitD.image.getContext('2d'), 512, 144); toitD.needsUpdate = true; } if (toitT) { peintToit(toitT.image.getContext('2d'), 512, 128); toitT.needsUpdate = true; } }
export function carMesh(color = 0x3A6DF0, o = {}) {
  const g = new THREE.Group(), len = o.long || 4.2, type = o.type || (o.gyro || o.ecole ? 'citadine' : TEINTES_VARIEES[(color ^ (color >> 9)) & 3]);
  const C = caisseDe(type, len, true), h = C.h;
  g.add(mesh(C.paint, peinture(color)), mesh(C.glass, verre()), mesh(C.trim, vcb()));
  g.userData.wheels = [];
  for (const [sx, z] of [[-1, -C.wz], [1, -C.wz], [-1, C.wz + 0.05], [1, C.wz + 0.05]]) { const w = mesh(roueGeo(), vcb()); w.position.set(sx * C.wx, 0.35, z); g.add(w); g.userData.wheels.push(w); }
  const head = new THREE.MeshStandardMaterial({ color: 0xF6F9FF, emissive: 0xfff3dc, emissiveIntensity: 0.25, roughness: 0.12, metalness: 0.1 });
  const tail = new THREE.MeshStandardMaterial({ color: 0xA00F1C, emissive: 0xff1a2a, emissiveIntensity: 0.25, roughness: 0.2 });
  g.add(mesh(C.phare, head), mesh(C.feu, tail));
  g.add(ombre(2.5, len + 0.75));
  g.userData.head = head; g.userData.tail = tail; g.userData.own = [head, tail]; g.userData.toit = C.S.toit;
  g.userData.marcheAr = () => { const m = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xffffff, emissiveIntensity: 2.4, roughness: 0.3 }); g.userData.own.push(m); g.add(mesh(C.recul, m)); };
  if (o.ecole) {
    const s = new THREE.Group(); s.position.set(0, C.S.toit + 0.17, 0.35); g.add(s);
    s.add(mesh(geo('ecolePied', () => fusion([[RB(0.5, 0.08, 0.2, 0.03), 0x20252E, [0, -0.15, 0]]])), vcb()));
    const t = mat('ecoleT', () => { const tx = new THREE.CanvasTexture(canvas(512, 128, peintToit)); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 4; toitT = tx; return new THREE.MeshStandardMaterial({ map: tx, roughness: 0.35, emissiveMap: tx, emissive: 0xffffff, emissiveIntensity: 0 }); });
    s.add(mesh(geo('ecole', () => RB(1.06, 0.26, 0.34, 0.07, 3)), mat('ecoleM', () => std(0xF6F9FF, { roughness: 0.35 }))));   // blanc, le mot en bleu sur le dessus : une barre bleue vue d'en haut faisait voiture de police
    for (const r of [0, Math.PI]) { const p = mesh(geo('ecoleF', () => new THREE.PlaneGeometry(0.92, 0.2)), t); p.rotation.y = r; p.position.z = r ? -0.172 : 0.172; s.add(p); }
    const d = mat('ecoleD', () => { const tx = new THREE.CanvasTexture(canvas(512, 144, peintDessus)); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 4; toitD = tx; return new THREE.MeshStandardMaterial({ map: tx, roughness: 0.4, transparent: true }); });
    { const p = mesh(geo('ecoleH', () => new THREE.PlaneGeometry(0.96, 0.27).rotateX(-Math.PI / 2)), d); p.position.y = 0.132; s.add(p);
      // le mot du dessus ne sert que vu d'en haut ; de derrière, on le lisait deux fois, dont une coupée (Lina)
      const A = new THREE.Vector3(), B = new THREE.Vector3(); p.onBeforeRender = (r, sc, cam) => { A.setFromMatrixPosition(p.matrixWorld); B.setFromMatrixPosition(cam.matrixWorld).sub(A).normalize(); A.setFromMatrixColumn(p.matrixWorld, 1).normalize(); const k = Math.max(0, Math.min(1, (A.dot(B) - 0.6) / 0.12)); d.opacity = k * k * (3 - 2 * k); }; }
  }
  if (o.gyro) {
    const bar = new THREE.Group(); bar.position.set(0, C.S.toit + 0.075, 0.25); const orange = o.gyro === 'orange';
    const b1 = new THREE.MeshStandardMaterial({ color: orange ? 0xff8a00 : 0x1238ff, emissive: orange ? 0xff7a00 : 0x2a5bff, emissiveIntensity: 0.2, roughness: 0.25 }), b2 = b1.clone();
    const gg = geo('gyro', () => RB(0.46, 0.16, 0.28, 0.07, 3));
    const l = mesh(gg, b1); l.position.x = -0.26; const r = mesh(gg, b2); r.position.x = 0.26;
    bar.add(l, r, mesh(geo('gyroS', () => fusion([[RB(1.06, 0.05, 0.32, 0.02), 0x20252E, [0, -0.085, 0]]])), vcb())); g.add(bar); g.userData.gyro = [b1, b2]; g.userData.own.push(b1, b2);
    if (!orange) for (const sx of [-1, 1]) { const band = mesh(geo('band' + len, () => RB(0.03, 0.11, len - 1.5, 0.012, 1)), mat('bandR', () => std(0xE32636, { roughness: 0.4 }))); band.position.set(sx * (C.W - 0.004), 0.74, 0.05); g.add(band); }
  }
  return shadowAll(g);
}

/* ======================= Secours et fourgons ======================= */
/* Reconnaissables d'un coup d'œil : la police (voiture blanche, bande bleue), les pompiers (camion rouge à échelle), le SAMU et
   l'ambulance (fourgons blancs, croix de vie). Le même fourgon, sans gyrophare, sert de camionnette. */
const profil = (pts, W, r = 0.1) => {
  const s = new THREE.Shape(); pts.forEach(([z, y], i) => (i ? s.lineTo(z, y) : s.moveTo(z, y))); s.closePath();
  return new THREE.ExtrudeGeometry(s, { depth: W - 2 * r, bevelEnabled: true, bevelThickness: r, bevelSize: r * 0.7, bevelSegments: 3 }).rotateY(-Math.PI / 2).translate(W / 2 - r, 0, 0);
};
const lettres = (txt, fond, encre, l, h) => mat('let' + txt + fond + encre, () => {
  const t = new THREE.CanvasTexture(canvas(Math.round(256 * l / h / 2), 128, (x, w, hh) => {
    if (fond) { x.fillStyle = fond; x.fillRect(0, 0, w, hh); }
    if (txt === '✶') { x.translate(w / 2, hh / 2); x.fillStyle = encre; for (let i = 0; i < 3; i++) { x.fillRect(-13, -56, 26, 112); x.rotate(Math.PI / 3); } x.strokeStyle = '#fff'; x.lineWidth = 5; x.beginPath(); x.moveTo(0, -30); x.lineTo(0, 32); x.moveTo(8, -20); x.bezierCurveTo(-18, -12, 18, 2, -8, 14); x.stroke(); return; }
    x.fillStyle = encre; x.font = '800 92px -apple-system, "SF Pro Display", "Inter Variable", Arial, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(txt, w / 2, hh / 2 + 6, w - 24);
  }));
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return new THREE.MeshStandardMaterial({ map: t, transparent: !fond, roughness: 0.45, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
});
const ecrit = (g, txt, l, h, [x, y, z], cote, fond, encre) => { const m = mesh(geo(`pl${l}x${h}`, () => new THREE.PlaneGeometry(l, h)), lettres(txt, fond, encre, l, h)); m.position.set(x, y, z); m.rotation.y = { d: Math.PI / 2, g: -Math.PI / 2, ar: 0, av: Math.PI }[cote]; g.add(m); return m; };
const flancs = (g, txt, l, h, x, y, z, fond, encre) => { ecrit(g, txt, l, h, [x, y, z], 'd', fond, encre); ecrit(g, txt, l, h, [-x, y, z], 'g', fond, encre); };
/* deux feux bleus qui alternent, avec leur halo : ils se voient de loin, même de dos */
export function bleus(g, pos, l = 0.42, orange = false) {
  const b1 = new THREE.MeshStandardMaterial({ color: orange ? 0xff8a00 : 0x1238ff, emissive: orange ? 0xff7a00 : 0x2a5bff, emissiveIntensity: 0.2, roughness: 0.25 }), b2 = b1.clone(), H = [];
  pos.forEach(([x, y, z], i) => { const m = i % 2 ? b2 : b1, b = mesh(orange ? geo('bcn', () => new THREE.CapsuleGeometry(0.09, 0.08, 5, 14)) : geo('bleu' + l, () => RB(l, 0.17, 0.26, 0.07, 3)), m); b.position.set(x, y, z); g.add(b); const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloT(), color: orange ? 0xff9a1f : 0x3f74ff, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })); s.scale.setScalar(2.3); s.position.set(x, y + 0.05, z); g.add(s); H.push(s.material); });
  g.userData.gyro = [b1, b2]; g.userData.halos = H; g.userData.own = [...(g.userData.own || []), b1, b2, ...H];
}
const haloT = () => mat('haloT', () => { const t = new THREE.CanvasTexture(canvas(64, 64, (x, w) => { const r = x.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,255,255,.95)'); r.addColorStop(0.25, 'rgba(255,255,255,.4)'); r.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = r; x.fillRect(0, 0, w, w); })); return t; });
/* un point de lumière qui fait un halo (phares pleins feux, flammes) : la même tache douce, teintée */
export function halo(couleur, taille, opacite = 0.9) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloT(), color: couleur, transparent: true, opacity: opacite, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })); s.scale.setScalar(taille); s.raycast = () => {}; return s; }   // une lueur ne se touche pas : un rayon la traverse
/* Deux phares qui s'allument : l'optique dans son logement noir, et sa lueur la nuit. Fourgons, bus, camions, tracteurs et tramways
   roulaient tous feux éteints ; une moto, elle, a le sien allumé jour et nuit. pos : [x, y, z] ; l, h : l'optique */
function optiques(g, pos, l = 0.34, h = 0.17, toujours = false) {
  const m = new THREE.MeshStandardMaterial({ color: 0xF6F9FF, emissive: 0xfff3dc, emissiveIntensity: toujours ? 1.6 : 0.25, roughness: 0.12, metalness: 0.1 }), lu = [];
  for (const [x, y, z] of pos) {
    const c = mesh(geo(`optC${l}x${h}`, () => RB(l + 0.07, h + 0.07, 0.06, 0.03, 3)), mat('optN', () => std(0x171C24, { roughness: 0.4 }))); c.position.set(x, y, z); g.add(c);
    const o = mesh(geo(`optL${l}x${h}`, () => RB(l, h, 0.06, 0.028, 3)), m); o.position.set(x, y, z - 0.022); g.add(o);
    const s = halo(0xFFE7B8, 1.25, 0); s.position.set(x, y, z - 0.12); g.add(s); lu.push(s);
  }
  if (!toujours) g.userData.head = m; g.userData.lueurs = lu; g.userData.own = [...(g.userData.own || []), m, ...lu.map(s => s.material)];
}
export const fumeeT = () => mat('fumeeT', () => { const t = new THREE.CanvasTexture(canvas(64, 64, (x, w) => { const r = x.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,255,255,.85)'); r.addColorStop(0.55, 'rgba(255,255,255,.4)'); r.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = r; x.fillRect(0, 0, w, w); })); return t; });
export function fourgonMesh(sorte = 'fourgon', couleur) {
  const g = new THREE.Group(), W = 1.98, L = 5.4, N = 0x1B2028, c = couleur ?? (sorte === 'vsav' ? 0xD4202A : 0xF4F6FA);
  g.add(mesh(geo('fgC', () => profil([[-2.6, 0.44], [-2.66, 0.92], [-2.46, 1.14], [-1.94, 1.3], [-1.24, 2.3], [-0.92, 2.42], [2.5, 2.42], [2.6, 2.3], [2.6, 0.44]], W)), peinture(c)));
  g.add(mesh(geo('fgV', () => fusion([[RB(1.62, 1.12, 0.05, 0.02, 2), 0xffffff, [0, 1.87, -1.7], [0.61, 0, 0]], ...[-1, 1].map(s => [RB(0.04, 0.56, 0.86, 0.018, 1), 0xffffff, [s * (W / 2 + 0.002), 1.74, -0.86]]), ...[-1, 1].map(s => [RB(0.62, 0.5, 0.05, 0.02, 1), 0xffffff, [s * 0.42, 1.78, L / 2 - 0.015]])])), verre()));
  g.add(mesh(geo('fgD', () => fusion([[RB(1.86, 0.2, 0.16, 0.06, 2), 0x39414E, [0, 0.5, -2.66]], [RB(1.0, 0.16, 0.06, 0.02, 1), N, [0, 0.86, -2.72]], [RB(1.86, 0.16, 0.14, 0.05, 2), 0x39414E, [0, 0.46, 2.64]], [RB(0.52, 0.115, 0.03, 0.01, 1), 0xF4F5F2, [0, 0.5, -2.75]], [RB(0.52, 0.115, 0.03, 0.01, 1), 0xF4F5F2, [0, 0.78, 2.69]], [RB(0.02, 1.7, 0.03, 0.006, 1), 0x8D95A1, [0, 1.45, 2.67]],
    ...[-1, 1].flatMap(s => [[new THREE.SphereGeometry(0.15, 14, 10), 0xffffff, [s * 0.76, 0.98, -2.6], [0, 0, 0], [1.15, 0.85, 0.55]], [RB(0.16, 0.34, 0.16, 0.05, 2), N, [s * (W / 2 + 0.16), 1.5, -1.38]], [RB(0.02, 1.5, 0.028, 0.006, 1), 0x8D95A1, [s * (W / 2 + 0.006), 1.2, -0.38]], [geo('puitsF', () => new THREE.CylinderGeometry(0.42, 0.42, 0.3, 20).rotateZ(Math.PI / 2)), 0x0A0C10, [s * (W / 2 - 0.12), 0.38, -1.72]], [geo('puitsF'), 0x0A0C10, [s * (W / 2 - 0.12), 0.38, 1.68]]])])), vcb()));
  g.userData.wheels = []; for (const s of [-1, 1]) for (const z of [-1.72, 1.68]) { const w = mesh(roueGeo(), vcb()); w.position.set(s * (W / 2 - 0.08), 0.35, z); g.add(w); g.userData.wheels.push(w); }
  const tail = new THREE.MeshStandardMaterial({ color: 0xA00F1C, emissive: 0xff1a2a, emissiveIntensity: 0.25, roughness: 0.25 }); g.userData.tail = tail; g.userData.own = [tail];
  for (const s of [-1, 1]) { const t = mesh(geo('fgT', () => RB(0.13, 0.42, 0.07, 0.03, 2)), tail); t.position.set(s * (W / 2 - 0.1), 1.02, 2.66); g.add(t); }
  optiques(g, [[-0.74, 0.98, -2.665], [0.74, 0.98, -2.665]]);
  const x = W / 2 + 0.012;
  if (sorte === 'samu') { flancs(g, 'SAMU', 1.7, 0.5, x, 1.72, 1.15, '#1549C4', '#FFFFFF'); flancs(g, '✶', 0.5, 0.5, x, 1.72, 2.26, null, '#1549C4'); ecrit(g, 'SAMU', 0.9, 0.26, [0, 1.28, 2.69], 'ar', '#1549C4', '#FFFFFF'); ecrit(g, 'SAMU', 0.8, 0.24, [0, 1.13, -2.745], 'av', null, '#1549C4'); }
  if (sorte === 'ambulance') { flancs(g, 'AMBULANCE', 1.9, 0.36, x, 1.86, 1.05, null, '#1549C4'); flancs(g, '✶', 0.62, 0.62, x, 1.3, 1.05, null, '#1549C4'); ecrit(g, 'AMBULANCE', 1.3, 0.24, [0, 1.3, 2.69], 'ar', null, '#1549C4'); ecrit(g, 'AMBULANCE', 1.1, 0.2, [0, 1.13, -2.745], 'av', null, '#1549C4'); }
  if (sorte === 'vsav') { flancs(g, 'POMPIERS', 2.0, 0.42, x, 1.76, 1.1, null, '#FFFFFF'); ecrit(g, 'POMPIERS', 1.3, 0.26, [0, 1.28, 2.69], 'ar', null, '#FFFFFF'); }
  if (sorte !== 'fourgon') {
    const b = sorte === 'samu' ? 0xF2C230 : sorte === 'vsav' ? 0xF6D21A : 0x1549C4;
    g.add(mesh(geo('fgB' + b, () => fusion([-1, 1].map(s => [RB(0.03, 0.12, 4.0, 0.012, 1), b, [s * (W / 2 + 0.004), 0.94, 0.3]]))), vcb()));
    g.add(mesh(geo('fgR', () => fusion([[RB(1.24, 0.06, 0.34, 0.02, 1), 0x20252E, [0, 2.52, -0.62]]])), vcb())); bleus(g, [[-0.36, 2.63, -0.62], [0.36, 2.63, -0.62]]);
  }
  g.add(ombre(2.7, L + 0.8)); return shadowAll(g);
}
export function pompiersMesh() {
  const g = new THREE.Group(), R = 0xD4202A, N = 0x1B2028, W = 2.3, A = 0xC9CED6;
  g.add(mesh(geo('ppC', () => fusion([[profil([[-3.5, 0.52], [-3.56, 1.5], [-3.3, 2.66], [-3.1, 2.78], [-1.5, 2.78], [-1.42, 2.66], [-1.42, 0.52]], W, 0.11), R], [RB(W, 2.0, 4.85, 0.08, 3), R, [0, 1.74, 1.1]], [RB(2.16, 0.3, 6.9, 0.06, 2), N, [0, 0.62, 0.05]]])), vcb()));
  g.add(mesh(geo('ppV', () => fusion([[RB(1.98, 0.98, 0.05, 0.02, 2), 0xffffff, [0, 2.02, -3.545], [0.2, 0, 0]], ...[-1, 1].flatMap(s => [[RB(0.04, 0.72, 0.84, 0.018, 1), 0xffffff, [s * (W / 2 + 0.004), 2.06, -2.76]], [RB(0.04, 0.72, 0.6, 0.018, 1), 0xffffff, [s * (W / 2 + 0.004), 2.06, -1.9]]])])), verre()));
  /* les coffres à rideau, la bande jaune, l'échelle sur le toit */
  g.add(mesh(geo('ppD', () => fusion([
    ...[-1, 1].flatMap(s => [-0.4, 1.12, 2.64].flatMap(z => [[RB(0.04, 1.08, 1.32, 0.015, 1), A, [s * (W / 2 + 0.002), 1.92, z]], ...[0, 1, 2, 3, 4].map(i => [RB(0.05, 0.02, 1.3, 0.006, 1), 0x8D95A1, [s * (W / 2 + 0.003), 1.5 + i * 0.21, z]])])),
    ...[-1, 1].map(s => [RB(0.03, 0.14, 6.6, 0.012, 1), 0xF6D21A, [s * (W / 2 + 0.006), 1.18, 0.05]]), [RB(2.1, 0.14, 0.03, 0.012, 1), 0xF6D21A, [0, 1.18, 3.53]], [RB(2.24, 0.34, 0.2, 0.07, 3), 0xF4F6FA, [0, 0.68, -3.56]], [RB(1.3, 0.24, 0.05, 0.02, 1), N, [0, 1.12, -3.64]], [RB(0.52, 0.115, 0.03, 0.01, 1), 0xF4F5F2, [0, 0.66, -3.68]],
    ...[-1, 1].flatMap(s => [[new THREE.SphereGeometry(0.15, 14, 10), 0xffffff, [s * 0.86, 1.02, -3.55], [0, 0, 0], [1.2, 0.85, 0.5]], [RB(0.14, 0.5, 0.2, 0.05, 2), N, [s * 1.34, 2.1, -3.36]], [RB(0.07, 0.1, 4.7, 0.03, 2), 0xE4E8EE, [s * 0.34, 2.98, 0.9]]]), ...Array.from({ length: 13 }, (_, i) => [new THREE.CylinderGeometry(0.028, 0.028, 0.66, 8).rotateZ(Math.PI / 2), 0xE4E8EE, [0, 2.98, -1.3 + i * 0.37]]), ...[-0.9, 2.7].map(z => [RB(1.0, 0.16, 0.1, 0.03, 1), 0x6E7683, [0, 2.84, z]])])), vcb()));
  ecrit(g, 'POMPIERS', 1.5, 0.24, [0, 2.6, -3.43], 'av', '#D4202A', '#FFFFFF'); flancs(g, 'POMPIERS', 2.2, 0.32, W / 2 + 0.012, 0.99, 1.1, null, '#FFFFFF'); ecrit(g, 'POMPIERS', 1.7, 0.36, [0, 2.0, 3.545], 'ar', null, '#FFFFFF');
  g.userData.wheels = []; const roue = geo('ppR', () => fusion([[new THREE.CylinderGeometry(0.48, 0.48, 0.32, 26).rotateZ(Math.PI / 2), 0x1B1E24], [new THREE.CylinderGeometry(0.28, 0.28, 0.34, 20).rotateZ(Math.PI / 2), 0xC2C8D1], [new THREE.CylinderGeometry(0.16, 0.2, 0.38, 16).rotateZ(Math.PI / 2), 0xD4202A]]));
  for (const s of [-1, 1]) for (const z of [-2.55, 1.95]) { const w = mesh(roue, vcb()); w.position.set(s * 1.02, 0.48, z); g.add(w); g.userData.wheels.push(w); }
  const tail = new THREE.MeshStandardMaterial({ color: 0xA00F1C, emissive: 0xff1a2a, emissiveIntensity: 0.25, roughness: 0.25 }); g.userData.tail = tail; g.userData.own = [tail];
  for (const s of [-1, 1]) { const t = mesh(geo('ppT', () => RB(0.26, 0.18, 0.07, 0.03, 2)), tail); t.position.set(s * 0.92, 0.86, 3.55); g.add(t); }
  optiques(g, [[-0.86, 1.02, -3.62], [0.86, 1.02, -3.62]]);
  bleus(g, [[-0.86, 2.92, -3.0], [0.86, 2.92, -3.0], [0.92, 2.86, 3.3], [-0.92, 2.86, 3.3]], 0.34);
  g.add(ombre(3.0, 8)); return shadowAll(g);
}
/* la dépanneuse : une cabine, un plateau, et souvent une voiture dessus ; gyrophares orange */
export function depanneuseMesh(charge) {
  const g = new THREE.Group(), J = 0xF2B51D, N = 0x1B2028, W = 2.1;
  g.add(mesh(geo('dpC', () => fusion([[profil([[-3.0, 0.5], [-3.06, 1.2], [-2.86, 1.5], [-2.5, 2.3], [-2.2, 2.42], [-1.15, 2.42], [-1.08, 2.32], [-1.08, 0.5]], W, 0.1), J], [RB(2.0, 0.24, 5.9, 0.06, 2), N, [0, 0.62, 0.1]], [RB(2.2, 0.12, 4.1, 0.04, 2), 0x8D95A1, [0, 0.86, 1.08]], ...[-1, 1].map(s => [RB(0.07, 0.2, 4.1, 0.03, 2), J, [s * 1.1, 0.9, 1.08]]), [RB(2.1, 0.9, 0.08, 0.03, 2), J, [0, 1.3, -0.92]], [RB(1.8, 0.24, 0.16, 0.06, 2), 0x39414E, [0, 0.62, -3.08]], [RB(0.52, 0.115, 0.03, 0.01, 1), 0xF4F5F2, [0, 0.62, -3.18]],
    ...[-1, 1].flatMap(s => [[new THREE.SphereGeometry(0.14, 14, 10), 0xffffff, [s * 0.8, 1.02, -3.02], [0, 0, 0], [1.15, 0.85, 0.5]], [RB(0.14, 0.34, 0.16, 0.05, 2), N, [s * 1.2, 1.8, -2.52]]])])), vcb()));
  g.add(mesh(geo('dpV', () => fusion([[RB(1.72, 0.84, 0.05, 0.02, 2), 0xffffff, [0, 1.94, -2.74], [0.42, 0, 0]], ...[-1, 1].map(s => [RB(0.04, 0.58, 0.9, 0.018, 1), 0xffffff, [s * (W / 2 + 0.002), 1.84, -1.86]])])), verre()));
  g.userData.wheels = []; const roue = geo('dpR', () => fusion([[new THREE.CylinderGeometry(0.4, 0.4, 0.28, 24).rotateZ(Math.PI / 2), 0x1B1E24], [new THREE.CylinderGeometry(0.23, 0.23, 0.3, 18).rotateZ(Math.PI / 2), 0xC2C8D1]]));
  for (const s of [-1, 1]) for (const z of [-2.1, 1.9]) { const w = mesh(roue, vcb()); w.position.set(s * 0.95, 0.4, z); g.add(w); g.userData.wheels.push(w); }
  const tail = new THREE.MeshStandardMaterial({ color: 0xA00F1C, emissive: 0xff1a2a, emissiveIntensity: 0.25, roughness: 0.25 }); g.userData.tail = tail; g.userData.own = [tail];
  for (const s of [-1, 1]) { const t = mesh(geo('ppT', () => RB(0.26, 0.18, 0.07, 0.03, 2)), tail); t.position.set(s * 0.86, 0.68, 3.08); g.add(t); }
  optiques(g, [[-0.8, 1.0, -3.09], [0.8, 1.0, -3.09]], 0.32, 0.16);
  bleus(g, [[-0.6, 2.58, -1.7], [0.6, 2.58, -1.7]], 0.3, true);
  if (charge) { const v = carMesh(charge, { type: 'citadine' }); v.position.set(0, 0.94, 1.1); v.children.forEach(c => { if (c.userData.plat) c.visible = false; }); g.add(v); g.userData.own.push(...v.userData.own); }
  g.add(ombre(2.8, 6.8)); return shadowAll(g);
}
/* un convoi exceptionnel : plus large, panneaux jaunes, gyrophares orange */
export function convoi(g) {
  g.scale.x = 1.22; for (const [z, c] of [[-6.62, 'av'], [4.42, 'ar']]) ecrit(g, 'CONVOI EXCEPTIONNEL', 2.3, 0.36, [0, c === 'av' ? 3.22 : 1.56, z], c, '#F6D21A', '#15181D');
  bleus(g, [[-0.9, 3.14, -5.5], [0.9, 3.14, -5.5]], 0.3, true); return g;
}
export function policeMesh(gendarmerie = false) {
  const c = gendarmerie ? 0x1C4A9C : 0xF4F6FA, g = carMesh(c, { type: 'berline' }), T = gendarmerie ? 'GENDARMERIE' : 'POLICE', f = gendarmerie ? '#F4F6FA' : '#1746B5', e = gendarmerie ? '#1C4A9C' : '#FFFFFF';
  flancs(g, T, 1.75, 0.2, 0.918, 0.66, 0.0, f, e); ecrit(g, T, 0.9, 0.15, [0, 0.79, 2.105], 'ar', f, e); ecrit(g, T, 0.84, 0.14, [0, 0.62, -2.125], 'av', f, e);
  g.add(mesh(geo('poB', () => fusion([[RB(1.08, 0.05, 0.3, 0.02, 1), 0x20252E, [0, 1.47, 0.12]], ...[-1, 1].map(s => [RB(0.02, 0.045, 2.6, 0.008, 1), 0xE32636, [s * 0.908, 0.79, 0.0]])])), vcb()));
  bleus(g, [[-0.3, 1.56, 0.12], [0.3, 1.56, 0.12]]); return shadowAll(g);
}

/* Le cabriolet de Plot : la même caisse, sans toit ; un pare-brise cerclé, deux sièges, une banquette arrondie */
export function cabrioMesh(color = 0x0A66FF) {
  const g = new THREE.Group(), C = carrosserie('citadine', 3.7, true), h = C.h, yb = C.top(0), F = C.S.F0, B = C.S.B0;
  const lèvre = new THREE.TorusGeometry(1, 0.05, 10, 60); lèvre.rotateX(Math.PI / 2); lèvre.scale(0.7, 1, (B - F) / 2 - 0.1);
  g.add(mesh(fusion([[C.corps, 0xffffff], ...C.ext, [lèvre, 0xffffff, [0, yb + 0.005, (F + B) / 2 + 0.03]], [nappe(C.bulle, pas(0, 1.26, 4), pas(7.28, 7.46, 2), { off: 0.012 }), 0xffffff], [nappe(C.bulle, pas(0, 1.26, 4), pas(5.54, 5.72, 2), { off: 0.012 }), 0xffffff], [nappe(C.bulle, pas(1.2, 1.3, 2), pas(5.54, 7.46, 24), { off: 0.014 }), 0xffffff]]), peinture(color)));
  const vit = nappe(C.bulle, pas(0, 1.24, 4), pas(5.6, 7.4, 18)), vd = nappe(C.bulle, pas(0, 1.24, 4), pas(5.6, 7.4, 18), { flip: true });
  g.add(mesh(fusion([[vit, 0xffffff], [vd, 0xffffff]]), mat('verreClair', () => new THREE.MeshStandardMaterial({ color: 0x9CC4E4, roughness: 0.05, metalness: 0.2, transparent: true, opacity: 0.34, depthWrite: false }))));
  const cuir = 0xF1E3CF, L = [[new THREE.SphereGeometry(1, 40, 16).scale(0.69, 0.12, (B - F) / 2 - 0.12), 0x2A303B, [0, yb - 0.045, (F + B) / 2 + 0.03]]];
  L.push([RB(1.18, 0.5, 0.26, 0.12, 4), cuir, [0, yb + 0.1, 0.98], [0.18, 0, 0]], ...[-0.33, 0.33].map(x => [RB(0.36, 0.2, 0.15, 0.07, 4), cuir, [x, yb + 0.42, 1.03], [0.14, 0, 0]]));
  L.push([RB(1.2, 0.2, 0.42, 0.09, 4), 0x343C48, [0, yb - 0.02, F + 0.5]], [new THREE.TorusGeometry(0.17, 0.024, 10, 28), 0x20252E, [0, yb - 0.02, F + 0.74], [-0.95, 0, 0]]);
  g.add(mesh(fusion([...C.det, ...L]), vcb())); g.userData.wheels = [];
  for (const [sx, z] of [[-1, -C.wz], [1, -C.wz], [-1, C.wz + 0.05], [1, C.wz + 0.05]]) { const w = mesh(roueGeo(), vcb()); w.position.set(sx * C.wx, 0.35, z); g.add(w); g.userData.wheels.push(w); }
  const head = new THREE.MeshStandardMaterial({ color: 0xF6F9FF, emissive: 0xfff3dc, emissiveIntensity: 0.3, roughness: 0.12 }), tail = new THREE.MeshStandardMaterial({ color: 0xA00F1C, emissive: 0xff1a2a, emissiveIntensity: 0.3, roughness: 0.2 });
  g.add(mesh(C.phare, head), mesh(C.feu, tail));
  g.add(ombre(2.5, 4.4)); g.userData.tail = tail; g.userData.siege = [0, yb, 0.36];
  return shadowAll(g);
}

/* ======================= Personnes ======================= */
/* Des silhouettes rondes : grande tête, cheveux qui ont une forme, chaussures. Les pivots (jambes, bras) restent les mêmes. */
const COIF = {
  court: c => [[new THREE.SphereGeometry(0.168, 22, 14, 0, 6.2832, 0, 1.75), c, [0, 0.02, 0.012], [0.32, 0, 0]]],
  long: c => [[new THREE.SphereGeometry(0.17, 22, 14, 0, 6.2832, 0, 1.75), c, [0, 0.02, 0.014], [0.34, 0, 0]], [new THREE.CapsuleGeometry(0.115, 0.16, 5, 14), c, [0, -0.1, 0.085], [0.12, 0, 0], [1.15, 1, 0.62]]],
  chignon: c => [[new THREE.SphereGeometry(0.168, 22, 14, 0, 6.2832, 0, 1.75), c, [0, 0.02, 0.012], [0.32, 0, 0]], [new THREE.SphereGeometry(0.075, 14, 10), c, [0, 0.16, 0.1]]],
  bonnet: c => [[new THREE.SphereGeometry(0.172, 22, 14, 0, 6.2832, 0, 1.5), c, [0, 0.025, 0.01], [0.16, 0, 0]], [new THREE.TorusGeometry(0.158, 0.03, 8, 24).rotateX(Math.PI / 2), c, [0, 0.045, -0.002], [0.16, 0, 0]], [new THREE.SphereGeometry(0.042, 10, 8), 0xffffff, [0, 0.21, 0.035]]]
};
export function personMesh(o = {}) {
  const shirt = o.haut ?? 0x3D7BFF, pants = o.bas ?? 0x2B3445, skin = o.peau ?? [0xE6B796, 0xF0CBAE, 0xA8714F, 0x7B4A33][((shirt >> 16) + (shirt >> 8 & 255) * 3) % 4], hair = o.cheveux ?? [0x2b1d16, 0x4A2B1D, 0x1C1310, 0xC58A4A][(shirt >> 10) & 3];
  const g = new THREE.Group(), body = new THREE.Group(), k = o.enfant ? 0.64 : 1; body.scale.setScalar(k); g.add(body);
  const gil = !!o.gilet, coif = o.coiffure || (o.enfant ? 'court' : ['court', 'long', 'chignon', 'court', 'long', 'court', 'bonnet'][((shirt >> 16) * 3 + (shirt >> 8 & 255) * 5 + (shirt & 255)) % 7]), haut = gil ? 0xDCF52A : shirt;
  const torso = mesh(geo('torse' + haut + gil, () => fusion([
    [new THREE.CapsuleGeometry(0.185, 0.36, 8, 20), haut, [0, 0, 0], [0, 0, 0], [1.06, 1, 0.78]], [new THREE.CylinderGeometry(0.2, 0.185, 0.16, 20), haut, [0, -0.24, 0], [0, 0, 0], [1, 1, 0.78]],
    ...(gil ? [[new THREE.CylinderGeometry(0.205, 0.205, 0.05, 20, 1, true), 0xF6F8FA, [0, -0.06, 0], [0, 0, 0], [1, 1, 0.8]], [new THREE.CylinderGeometry(0.205, 0.205, 0.05, 20, 1, true), 0xF6F8FA, [0, -0.18, 0], [0, 0, 0], [1, 1, 0.8]]] : [])])),
    gil ? mat('giletV', () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, emissive: 0x6d7a00, emissiveIntensity: 0.4 })) : vc());
  torso.position.y = 1.2;
  const tete = mesh(geo('tete' + skin + hair + coif, () => fusion([
    [new THREE.SphereGeometry(0.158, 24, 18), skin, [0, 0, 0], [0, 0, 0], [0.96, 1.02, 0.98]], [new THREE.CylinderGeometry(0.06, 0.07, 0.12, 12), skin, [0, -0.17, 0.005]],
    [new THREE.SphereGeometry(0.03, 8, 6), skin, [-0.153, -0.01, 0.01]], [new THREE.SphereGeometry(0.03, 8, 6), skin, [0.153, -0.01, 0.01]],
    [new THREE.SphereGeometry(0.02, 8, 6), 0x1B1714, [-0.056, 0.004, -0.144], [0, 0, 0], [0.8, 1.15, 0.6]], [new THREE.SphereGeometry(0.02, 8, 6), 0x1B1714, [0.056, 0.004, -0.144], [0, 0, 0], [0.8, 1.15, 0.6]],
    ...COIF[coif](coif === 'bonnet' ? 0xE8553F : hair)])), vc());
  tete.position.y = 1.7;
  body.add(torso, tete);
  const legG = geo('jambe' + pants, () => fusion([[new THREE.CapsuleGeometry(0.084, 0.6, 5, 12), pants, [0, -0.4, 0]], [RB(0.135, 0.1, 0.27, 0.045, 3), 0xF3F5F8, [0, -0.835, -0.045]], [RB(0.14, 0.035, 0.28, 0.016, 2), 0x2A303A, [0, -0.875, -0.045]]]));
  const armG = geo('bras' + haut + skin, () => fusion([[new THREE.CapsuleGeometry(0.06, 0.4, 5, 12), haut, [0, -0.25, 0]], [new THREE.SphereGeometry(0.062, 12, 10), skin, [0, -0.545, 0]]]));
  const genoux = [];
  const legs = [-1, 1].map(sx => {
    const p = new THREE.Group(); p.position.set(sx * 0.1, 0.9, 0); body.add(p);
    if (!o.assis) { p.add(mesh(legG, vc())); return p; }
    // cycliste, motard : cuisse et tibia séparés, le genou plie
    p.add(mesh(geo('cuisse' + pants, () => fusion([[new THREE.CapsuleGeometry(0.088, CUISSE - 0.02, 5, 12), pants, [0, -CUISSE / 2, 0]]])), vc()));
    const q = new THREE.Group(); q.position.y = -CUISSE; q.add(mesh(geo('tibia' + pants, () => fusion([[new THREE.CapsuleGeometry(0.07, TIBIA - 0.08, 5, 12), pants, [0, -TIBIA / 2 + 0.02, 0]], [RB(0.125, 0.09, 0.26, 0.04, 3), 0xF3F5F8, [0, -TIBIA + 0.03, -0.05]], [RB(0.13, 0.03, 0.27, 0.014, 2), 0x2A303A, [0, -TIBIA - 0.01, -0.05]]])), vc())); p.add(q); genoux.push(q); return p;
  });
  const arms = [-1, 1].map(sx => { const p = new THREE.Group(); p.position.set(sx * 0.235, 1.43, 0); const a = mesh(armG, vc()); a.rotation.z = sx * 0.09; p.add(a); body.add(p); return p; });
  if (o.cartable) { const b = mesh(geo('cartable', () => fusion([[RB(0.34, 0.4, 0.17, 0.06, 3), 0xFF7A1A], [RB(0.26, 0.16, 0.05, 0.02, 2), 0xFFB36B, [0, -0.07, 0.095]]])), vc()); b.position.set(0, 1.22, 0.23); body.add(b); }
  const om = ombre(0.95 * k, 0.8 * k); g.add(om);
  g.userData.anim = { legs, arms, genoux, phase: Math.random() * 6, k };
  return shadowAll(g);
}
const CUISSE = 0.42, TIBIA = 0.43;
/* pose un pied à un endroit donné (repère du corps) : la hanche et le genou trouvent leur angle */
function pied(a, i, y, z) {
  const hy = a.legs[i].position.y, hz = a.legs[i].position.z, dy = y - hy, dz = z - hz, d = clamp(Math.hypot(dy, dz), 0.12, CUISSE + TIBIA - 0.004);
  const al = Math.acos(clamp((CUISSE * CUISSE + d * d - TIBIA * TIBIA) / (2 * CUISSE * d), -1, 1)), be = Math.acos(clamp((CUISSE * CUISSE + TIBIA * TIBIA - d * d) / (2 * CUISSE * TIBIA), -1, 1)), dir = Math.atan2(-dz, -dy);
  a.legs[i].rotation.x = dir + al; a.genoux[i].rotation.x = -(Math.PI - be);
}
/* le buste penché vers le guidon : torse, tête et bras suivent */
function penche(r, k, bras) { const b = r.children[0], a = r.userData.anim; b.children[0].rotation.x = -k; b.children[0].position.z = -0.24 * Math.sin(k); b.children[0].position.y = 0.95 + 0.25 * Math.cos(k); b.children[1].position.set(0, 0.95 + 0.73 * Math.cos(k * 0.86), -0.73 * Math.sin(k * 0.86)); a.arms.forEach(p => { p.position.y = 0.95 + 0.47 * Math.cos(k); p.position.z = -0.47 * Math.sin(k); p.rotation.x = bras; }); }
export function animWalk(g, dist, run) {
  const a = g.userData.anim; if (!a) return;
  a.phase += dist * (run ? 3.4 : 4.4) / a.k;
  const sw = Math.sin(a.phase) * (run ? 0.85 : 0.55);
  a.legs[0].rotation.x = sw; a.legs[1].rotation.x = -sw; a.arms[0].rotation.x = -sw * 0.8; a.arms[1].rotation.x = sw * 0.8;
  // le corps monte et descend au rythme du pas
  if (dist > 0) g.children[0].position.y = Math.abs(Math.cos(a.phase)) * 0.028 * a.k;
}
const tubeEntre = (a, b, r, c) => { const d = b.clone().sub(a), l = d.length(), q = new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.normalize()), e = new THREE.Euler().setFromQuaternion(q); return [new THREE.CylinderGeometry(r, r, l, 9), c, a.clone().add(b).multiplyScalar(0.5).toArray(), [e.x, e.y, e.z]]; };
const casque = (rider, c) => { const m = mesh(geo('casqueV' + c, () => fusion([[new THREE.SphereGeometry(0.182, 20, 12, 0, 6.2832, 0, 1.45), c, [0, 0.03, 0], [0.05, 0, 0], [0.95, 0.95, 1.12]], ...[-0.07, 0, 0.07].map(x => [RB(0.022, 0.03, 0.26, 0.01, 1), 0x20252E, [x, 0.195, 0.01]])])), vcb()); m.position.copy(rider.children[0].children[1].position); rider.children[0].add(m); return m; };

export function bikeMesh(o = {}) {
  const g = new THREE.Group(), cadre = o.cadre ?? 0xFF4D3D, N = 0x23272F;
  const R = V(0, 0.36, 0.52), F = V(0, 0.36, -0.52), seat = V(0, 0.9, 0.2), bar = V(0, 0.98, -0.42), crank = V(0, 0.38, 0);
  g.add(mesh(geo('veloC' + cadre, () => fusion([tubeEntre(R, seat, 0.017, cadre), tubeEntre(seat, crank, 0.024, cadre), tubeEntre(crank, R, 0.017, cadre), tubeEntre(crank, bar, 0.027, cadre), tubeEntre(F, bar, 0.022, N), tubeEntre(seat, bar, 0.024, cadre),
    [new THREE.CapsuleGeometry(0.016, 0.44, 4, 8).rotateZ(Math.PI / 2), N, [0, 1.04, -0.4]], [RB(0.15, 0.06, 0.26, 0.028, 3), N, [0, 0.95, 0.22]], [new THREE.CylinderGeometry(0.085, 0.085, 0.02, 16).rotateZ(Math.PI / 2), N, [0.05, 0.38, 0]],
    [new THREE.SphereGeometry(0.035, 10, 8), 0xffffff, [0, 0.92, -0.5]], [new THREE.SphereGeometry(0.03, 10, 8), 0xE4202E, [0, 0.8, 0.36]]])), vcb()));
  const wheel = geo('veloR', () => fusion([[new THREE.TorusGeometry(0.335, 0.026, 9, 34).rotateY(Math.PI / 2), N], [new THREE.TorusGeometry(0.305, 0.011, 6, 34).rotateY(Math.PI / 2), 0xC9CED6], ...Array.from({ length: 8 }, (_, i) => [new THREE.CylinderGeometry(0.0045, 0.0045, 0.61, 4), 0xAAB1BC, [0, 0, 0], [i * Math.PI / 8, 0, 0]]), [new THREE.CylinderGeometry(0.028, 0.028, 0.08, 10).rotateZ(Math.PI / 2), 0xC9CED6]]));
  const wheels = [-0.52, 0.52].map(z => { const w = mesh(wheel, vcb()); w.position.set(0, 0.36, z); g.add(w); return w; });
  const rider = personMesh({ haut: o.haut ?? 0x12A150, bas: 0x2B3445, gilet: o.gilet, coiffure: 'court', assis: true }); rider.position.set(0, 0.02, 0.2); rider.children[1].visible = false; g.add(rider);
  const a = rider.userData.anim; penche(rider, 0.5, 0.86); casque(rider, 0xF4F6FA);
  g.add(ombre(0.75, 2.0));
  g.userData.anim = { rider: a, wheels, phase: 0.6, k: 1 };
  animBike(g, 0);
  return shadowAll(g);
}
export function animBike(g, dist) {
  const a = g.userData.anim; a.phase += dist * 1.5;
  for (const i of [0, 1]) { const t = a.phase + i * Math.PI; pied(a.rider, i, 0.42 + Math.cos(t) * 0.16, -0.2 - Math.sin(t) * 0.16); }
  a.wheels.forEach(w => { w.rotation.x -= dist / 0.34; });
}
/* Trottinette électrique */
export function scooterMesh(o = {}) {
  const g = new THREE.Group(), N = 0x23272F, A = 0xC9CED6;
  g.add(mesh(geo('trot', () => fusion([[RB(0.18, 0.065, 0.9, 0.03, 3), N, [0, 0.16, 0.05]], [RB(0.13, 0.012, 0.6, 0.005, 1), 0x34C759, [0, 0.196, 0.1]], tubeEntre(V(0, 0.16, -0.4), V(0, 1.12, -0.5), 0.024, A), [new THREE.CapsuleGeometry(0.018, 0.44, 4, 8).rotateZ(Math.PI / 2), N, [0, 1.13, -0.5]], [new THREE.SphereGeometry(0.03, 10, 8), 0xffffff, [0, 1.02, -0.53]]])), vcb()));
  [-0.42, 0.48].forEach(z => { const w = mesh(geo('trotR', () => fusion([[new THREE.TorusGeometry(0.085, 0.03, 8, 20).rotateY(Math.PI / 2), 0x1B1E24], [new THREE.CylinderGeometry(0.06, 0.06, 0.045, 14).rotateZ(Math.PI / 2), A]])), vcb()); w.position.set(0, 0.115, z); g.add(w); });
  const rider = personMesh({ haut: o.haut ?? 0x8B5CF6, bas: 0x2B3445, coiffure: 'court' }); rider.position.set(0, 0.17, 0.12); rider.children[1].visible = false; g.add(rider);
  const a = rider.userData.anim; penche(rider, 0.12, 1.0); a.legs[0].rotation.x = 0.14; a.legs[1].rotation.x = -0.12; casque(rider, 0x20252E);
  g.add(ombre(0.7, 1.5));
  return shadowAll(g);
}
/* Moto : carénage, réservoir, selle, pilote casqué */
export function motoMesh(o = {}) {
  const g = new THREE.Group(), c = o.couleur ?? 0x2E3440, N = 0x1B1E24, A = 0xB9C0CB;
  g.add(mesh(geo('motoC' + c, () => fusion([[new THREE.SphereGeometry(0.24, 20, 14), c, [0, 0.9, -0.22], [0.12, 0, 0], [0.82, 0.78, 1.55]], [RB(0.3, 0.32, 0.62, 0.1, 3), 0x3A414C, [0, 0.58, 0]], [RB(0.32, 0.13, 0.66, 0.06, 3), N, [0, 0.93, 0.36], [-0.05, 0, 0]], [RB(0.2, 0.14, 0.34, 0.06, 3), c, [0, 0.98, 0.72], [-0.32, 0, 0]],
    [RB(0.34, 0.3, 0.2, 0.09, 3), c, [0, 1.0, -0.66], [0.3, 0, 0]], [new THREE.SphereGeometry(0.095, 14, 10), 0xffffff, [0, 0.98, -0.76]], [new THREE.CapsuleGeometry(0.02, 0.66, 4, 8).rotateZ(Math.PI / 2), N, [0, 1.13, -0.55]],
    tubeEntre(V(-0.09, 0.42, -0.72), V(-0.07, 1.05, -0.52), 0.032, A), tubeEntre(V(0.09, 0.42, -0.72), V(0.07, 1.05, -0.52), 0.032, A), tubeEntre(V(0.17, 0.42, 0.05), V(0.19, 0.5, 0.82), 0.05, A), tubeEntre(V(-0.09, 0.42, 0.7), V(-0.09, 0.62, 0.1), 0.04, 0x3A414C), [RB(0.13, 0.07, 0.04, 0.02, 2), 0xE4202E, [0, 0.99, 0.9]]])), vcb()));
  const wheel = geo('motoR', () => fusion([[new THREE.TorusGeometry(0.29, 0.085, 12, 30).rotateY(Math.PI / 2), N], [new THREE.TorusGeometry(0.2, 0.018, 8, 26).rotateY(Math.PI / 2), A], ...Array.from({ length: 5 }, (_, i) => [RB(0.035, 0.4, 0.04, 0.012, 1), A, [0, 0, 0], [i * Math.PI / 5, 0, 0]])]));
  const wheels = [-0.72, 0.7].map(z => { const w = mesh(wheel, vcb()); w.position.set(0, 0.375, z); g.add(w); return w; });
  const rider = personMesh({ haut: o.haut ?? 0x1E222A, bas: 0x2B3445, coiffure: 'court', assis: true }); rider.position.set(0, 0.1, 0.34); rider.children[1].visible = false; g.add(rider);
  { const a = rider.userData.anim; penche(rider, 0.55, 0.98); a.legs.forEach((p, i) => { p.position.x = i ? 0.17 : -0.17; pied(a, i, 0.36, -0.12); p.rotation.z = i ? 0.12 : -0.12; }); }
  const helmet = mesh(geo('casqueM' + c, () => fusion([[new THREE.SphereGeometry(0.195, 22, 16), c], [new THREE.SphereGeometry(0.2, 22, 10, Math.PI * 1.17, Math.PI * 0.66, 1.15, 0.62), 0x0E1420]])), vcb()); helmet.position.copy(rider.children[0].children[1].position); rider.children[0].add(helmet);
  g.add(ombre(0.95, 2.6)); g.userData.wheels = wheels; optiques(g, [[0, 0.98, -0.835]], 0.15, 0.13, true);   // le feu de croisement d'une moto est allumé jour et nuit
  return shadowAll(g);
}

export function deerMesh() {
  const g = new THREE.Group(), F = 0xA9714A, B = 0xE4C4A0, N = 0x3a2a20, ombV = (x, y, z, ny) => (ny < -0.3 ? 0.8 : 1);
  g.add(mesh(geo('bicheB', () => fusion([[new THREE.CapsuleGeometry(0.235, 0.66, 8, 20).rotateX(Math.PI / 2), F, [0, 0, 0], [0, 0, 0], [0.92, 1, 1]], [new THREE.SphereGeometry(0.2, 16, 12), B, [0, -0.09, 0.02], [0, 0, 0], [0.86, 0.8, 1.9]], [new THREE.SphereGeometry(0.08, 10, 8), B, [0, 0.1, 0.55]],
    ...[[-0.12, 0.17, 0.1], [0.1, 0.19, 0.22], [0.14, 0.15, -0.05], [-0.15, 0.13, -0.12], [0.05, 0.215, -0.02], [-0.06, 0.21, 0.24]].map(p => [new THREE.SphereGeometry(0.026, 8, 6), 0xF4E3CB, p])], ombV)), vc()));
  g.children[0].position.y = 1.02;
  g.add(mesh(geo('bicheT', () => fusion([[new THREE.CapsuleGeometry(0.095, 0.42, 6, 14), F, [0, 1.36, -0.5], [0.5, 0, 0]], [new THREE.SphereGeometry(0.115, 16, 12), F, [0, 1.62, -0.63], [0, 0, 0], [0.92, 1, 1.12]], [new THREE.CapsuleGeometry(0.052, 0.1, 5, 12).rotateX(Math.PI / 2), B, [0, 1.58, -0.77]], [new THREE.SphereGeometry(0.026, 8, 6), 0x1B1410, [0, 1.6, -0.87]],
    ...[-1, 1].flatMap(s => [[new THREE.SphereGeometry(0.07, 12, 8), F, [s * 0.13, 1.74, -0.57], [0.3, 0, s * -0.9], [0.55, 1.35, 0.3]], [new THREE.SphereGeometry(0.02, 8, 6), 0x120d0a, [s * 0.088, 1.65, -0.7]]])])), vc()));
  const legG = geo('bicheL', () => fusion([[new THREE.CylinderGeometry(0.05, 0.03, 0.86, 10), F, [0, -0.43, 0]], [new THREE.CylinderGeometry(0.036, 0.042, 0.08, 10), N, [0, -0.88, 0]]]));
  const legs = [[-0.13, -0.34], [0.13, -0.34], [-0.13, 0.34], [0.13, 0.34]].map(([x, z]) => { const p = new THREE.Group(); p.position.set(x, 0.92, z); p.add(mesh(legG, vc())); g.add(p); return p; });
  g.add(ombre(0.9, 1.6)); g.userData.anim = { legs, arms: [], phase: 0, k: 1, deer: true };
  return shadowAll(g);
}
export function animDeer(g, dist) { const a = g.userData.anim; a.phase += dist * 2.6; const s = Math.sin(a.phase) * 0.7; a.legs[0].rotation.x = s; a.legs[1].rotation.x = s; a.legs[2].rotation.x = -s; a.legs[3].rotation.x = -s; g.children[0].position.y = 1.02 + Math.abs(Math.sin(a.phase)) * 0.12; g.children[1].position.y = g.children[0].position.y - 1.02; }

export function ballMesh() {
  const t = mat('ballT', () => { const c = canvas(256, 128, (x, w, h) => { x.fillStyle = '#fff'; x.fillRect(0, 0, w, h); x.fillStyle = '#FF3B30'; for (let i = 0; i < 3; i++) x.fillRect(i * w / 3, 0, w / 6, h); x.fillStyle = '#0A66FF'; x.fillRect(0, 0, w, 12); x.fillRect(0, h - 12, w, 12); }); const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; return tx; });
  const m = mesh(geo('ball', () => new THREE.SphereGeometry(0.13, 26, 18)), mat('ballM', () => new THREE.MeshStandardMaterial({ map: t, roughness: 0.3 })));
  m.position.y = 0.13; const g = new THREE.Group(); g.add(m, ombre(0.42, 0.42)); g.userData.ball = m; return shadowAll(g);
}

export function tractorMesh() {
  const g = new THREE.Group(), Vt = 0x2F9E44, N = 0x23272F, J = 0xF2C230;
  g.add(mesh(geo('tracC', () => fusion([[RB(1.0, 0.72, 1.75, 0.2, 4), Vt, [0, 1.12, -0.85]], [RB(0.86, 0.5, 0.12, 0.05, 2), N, [0, 1.12, -1.72]], [RB(0.8, 0.5, 2.6, 0.12, 2), 0x39414E, [0, 0.72, -0.25]], [RB(1.5, 0.16, 1.5, 0.07, 3), Vt, [0, 2.8, 0.42]],
    ...[-1, 1].flatMap(s => [[new THREE.TorusGeometry(0.92, 0.1, 10, 26, Math.PI * 0.95).rotateY(Math.PI / 2), Vt, [s * 0.98, 0.86, 0.6], [0.35, 0, 0], [2.6, 1, 1]], [RB(0.07, 1.25, 0.08, 0.03, 2), Vt, [s * 0.64, 2.12, -0.16], [-0.05, 0, 0]], [RB(0.07, 1.25, 0.08, 0.03, 2), Vt, [s * 0.64, 2.12, 1.0]], [new THREE.SphereGeometry(0.1, 12, 8), 0xffffff, [s * 0.32, 1.28, -1.7], [0, 0, 0], [1, 1, 0.5]]]),
    [new THREE.CylinderGeometry(0.045, 0.045, 0.75, 10), N, [0.32, 1.85, -1.0]], [RB(0.42, 0.42, 0.4, 0.1, 3), 0x20252E, [0, 1.62, 0.7]]])), vcb()));
  const cab = mesh(geo('tracV', () => RB(1.28, 1.2, 1.2, 0.12, 4)), mat('verreClair', () => new THREE.MeshStandardMaterial({ color: 0x86A9C6, roughness: 0.08, metalness: 0.3, transparent: true, opacity: 0.55 }))); cab.position.set(0, 2.13, 0.42); g.add(cab);
  const roue = (R, w) => geo('tracR' + R, () => { const P = [[new THREE.CylinderGeometry(R * 0.93, R * 0.93, w, 28).rotateZ(Math.PI / 2), 0x1B1E24], [new THREE.CylinderGeometry(R * 0.55, R * 0.55, w + 0.04, 22).rotateZ(Math.PI / 2), J], [new THREE.CylinderGeometry(R * 0.18, R * 0.18, w + 0.1, 12).rotateZ(Math.PI / 2), 0xB78F10]]; for (let i = 0; i < 18; i++) { const a = i * Math.PI / 9; for (const s of [-1, 1]) P.push([RB(w * 0.52, 0.09, 0.09, 0.02, 1), 0x1B1E24, [s * w * 0.24, Math.cos(a) * R * 0.95, Math.sin(a) * R * 0.95], [a, s * 0.5, 0]]); } return fusion(P); });
  g.userData.wheels = [];
  for (const s of [-1, 1]) { const w = mesh(roue(0.84, 0.46), vc()); w.position.set(s * 0.98, 0.84, 0.6); const f = mesh(roue(0.48, 0.3), vc()); f.position.set(s * 0.8, 0.48, -1.2); g.add(w, f); }
  const beacon = new THREE.MeshStandardMaterial({ color: 0xff9500, emissive: 0xff7a00, emissiveIntensity: 0.4, roughness: 0.3 });
  const bc = mesh(geo('bcn', () => new THREE.CapsuleGeometry(0.09, 0.08, 5, 14)), beacon); bc.position.set(0, 2.98, 0.45); g.add(bc, ombre(2.9, 4.3));
  delete g.userData.wheels; g.userData.beacon = beacon; g.userData.own = [beacon]; optiques(g, [[-0.32, 1.3, -1.78], [0.32, 1.3, -1.78]], 0.2, 0.15);
  return shadowAll(g);
}

/* ======================= Longs véhicules : une caisse arrondie, un vitrage qui l'épouse ======================= */
function longue(L, W, y0, y1, { nez = 0.5, cul = 0.35, n = 6 } = {}) {
  const h = L / 2, yc = (y0 + y1) / 2, hh = (y1 - y0) / 2;
  return (u, v) => { const a = u * 2 - 1, z = h * Math.sin(a * Math.PI / 2), r = z < 0 ? nez : cul, d = Math.max(0, Math.abs(z) - (h - r)) / r, e = Math.sqrt(Math.max(0, 1 - d * d)), k = 1 - (1 - e) * 0.42 * (r / 0.5) , th = v * Math.PI * 2 - Math.PI / 2, fin = d > 0.999 ? 0 : 1; const f = k * (Math.abs(a) >= 0.9999 ? 0 : fin); return [W / 2 * se(Math.cos(th), n) * f, yc + hh * se(Math.sin(th), n) * (Math.abs(a) >= 0.9999 ? 0 : lerp(0.9, 1, e)) , z]; };
}
/* u d'une position z, v d'une hauteur y (côté droit), sur une caisse longue */
const uDe = (z, L) => Math.asin(clamp(z / (L / 2), -1, 1)) / Math.PI + 0.5;
const vDe = (y, y0, y1, n = 6) => { const s = clamp((y - (y0 + y1) / 2) / ((y1 - y0) / 2), -0.999, 0.999), t = Math.asin(Math.sign(s) * Math.pow(Math.abs(s), n / 2)); return (t + Math.PI / 2) / (Math.PI * 2); };
function caisseLongue(cle, L, W, y0, y1, o) {
  return geo('cl' + cle, () => { const f = longue(L, W, y0, y1, o), us = [0, 0.004, 0.02, 0.05, 0.09, 0.14, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.86, 0.91, 0.95, 0.98, 0.996, 1], vs = pas(0, 1, 40); return couture(nappe(f, us, vs, { flip: true }), us.length, vs.length); });
}
function vitre(f, z0, z1, ya, yb, L, y0, y1, cote, off = 0.012) { const a = vDe(ya, y0, y1), b = vDe(yb, y0, y1), n = Math.max(2, Math.ceil(Math.abs(z1 - z0) / 0.6)); return cote > 0 ? nappe(f, pas(uDe(z0, L), uDe(z1, L), n), pas(a, b, 5), { off, flip: true }) : nappe(f, pas(uDe(z0, L), uDe(z1, L), n), pas(1 - b, 1 - a, 5), { off, flip: true }); }

const LIGNE = (txt, c = '#FFB020') => mat('gir' + txt, () => { const t = new THREE.CanvasTexture(canvas(512, 96, (x, w, h) => { x.fillStyle = '#0C0F14'; x.fillRect(0, 0, w, h); x.fillStyle = c; x.font = '700 58px -apple-system, "SF Pro Display", Arial, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(txt, w / 2, h / 2 + 4, w - 40); })); t.colorSpace = THREE.SRGBColorSpace; return new THREE.MeshBasicMaterial({ map: t, toneMapped: false }); });
export function busMesh(color = 0x1E5BFF, truck = false) {
  const g = new THREE.Group(), N = 0x1B2028;
  const tail = new THREE.MeshStandardMaterial({ color: 0xA00F1C, emissive: 0xff1a2a, emissiveIntensity: 0.25, roughness: 0.25 });
  g.userData.tail = tail; g.userData.own = [tail]; g.userData.wheels = [];
  const roue = geo('busR', () => fusion([[new THREE.CylinderGeometry(0.5, 0.5, 0.34, 28).rotateZ(Math.PI / 2), 0x1B1E24], [new THREE.CylinderGeometry(0.3, 0.3, 0.36, 22).rotateZ(Math.PI / 2), 0xC2C8D1], [new THREE.CylinderGeometry(0.2, 0.24, 0.4, 18).rotateZ(Math.PI / 2), 0x8D95A1], ...Array.from({ length: 8 }, (_, i) => [new THREE.CylinderGeometry(0.022, 0.022, 0.41, 6).rotateZ(Math.PI / 2), 0xE4E8EE, [0, Math.cos(i * Math.PI / 4) * 0.255, Math.sin(i * Math.PI / 4) * 0.255]])]));
  const roues = zs => zs.forEach(z => { for (const s of [-1, 1]) { const w = mesh(roue, vcb()); w.position.set(s * 1.1, 0.5, z); g.add(w); g.userData.wheels.push(w); } });
  if (truck) {
    const L = 9, zc = -L / 2 - 1.1, box = 0xF4F6FA;
    g.add(mesh(geo('camB' + color, () => fusion([[RB(2.5, 2.75, L - 0.35, 0.12, 3), box, [0, 2.12, 0.12]], [RB(2.52, 0.34, L - 0.5, 0.04, 1), color, [0, 1.05, 0.12]], ...[-1, 1].map(s => [RB(0.03, 1.1, L - 2.2, 0.012, 1), color, [s * 1.245, 2.3, 0.1]]), [RB(2.2, 0.34, L + 1.6, 0.06, 2), N, [0, 0.62, -0.6]], ...[-1, 1].flatMap(s => [[RB(0.1, 0.45, 3.4, 0.03, 1), 0x6E7683, [s * 1.12, 0.62, -0.7]], [new THREE.CylinderGeometry(0.3, 0.3, 1.1, 18).rotateX(Math.PI / 2), 0xB4BBC6, [s * 0.95, 0.68, -L / 2 + 0.7]]]), [RB(0.03, 2.4, 0.03, 0.01, 1), 0x9AA3AF, [0, 2.12, L / 2 - 0.05]]])), vcb()));
    const cab = mesh(geo('camC', () => { const f = longue(2.3, 2.45, 0.42, 3.0, { nez: 0.42, cul: 0.2 }), us = pas(0, 1, 22), vs = pas(0, 1, 36); return couture(nappe(f, us, vs, { flip: true }), us.length, vs.length); }), peinture(color)); cab.position.z = zc; g.add(cab);
    const vit = mesh(geo('camV', () => { const f = longue(2.3, 2.45, 0.42, 3.0, { nez: 0.42, cul: 0.2 }); return fusion([[vitre(f, -0.72, 0.35, 1.75, 2.55, 2.3, 0.42, 3.0, 1), 0xffffff], [vitre(f, -0.72, 0.35, 1.75, 2.55, 2.3, 0.42, 3.0, -1), 0xffffff], [RB(2.05, 0.92, 0.1, 0.05, 3), 0xffffff, [0, 2.12, -1.115], [0.05, 0, 0]]]); }), verre()); vit.position.z = zc; g.add(vit);
    g.add(mesh(geo('camD', () => fusion([[RB(1.7, 0.42, 0.08, 0.03, 2), N, [0, 1.1, zc - 1.14]], [RB(2.35, 0.3, 0.3, 0.1, 3), 0x39414E, [0, 0.58, zc - 1.02]], [RB(0.52, 0.115, 0.03, 0.01, 1), 0xF4F5F2, [0, 0.58, zc - 1.19]], ...[-1, 1].flatMap(s => [[new THREE.SphereGeometry(0.15, 14, 10), 0xffffff, [s * 0.9, 0.86, zc - 1.05], [0, 0, 0], [1.25, 0.8, 0.6]], [RB(0.14, 0.62, 0.2, 0.05, 3), N, [s * 1.42, 2.2, zc - 0.78]], [RB(0.3, 0.05, 0.05, 0.02, 1), N, [s * 1.28, 2.5, zc - 0.78]]])])), vcb()));
    roues([zc - 0.1, L / 2 - 2.1, L / 2 - 0.95]);
    for (const s of [-1, 1]) { const t = mesh(geo('camT', () => RB(0.34, 0.2, 0.08, 0.04, 3)), tail); t.position.set(s * 0.95, 0.72, L / 2 - 0.03); g.add(t); }
    optiques(g, [[-0.88, 0.88, zc - 1.16], [0.88, 0.88, zc - 1.16]], 0.38, 0.17);
    const om = ombre(3.3, L + 3.2); om.position.z = -1.1; g.add(om);
  } else {
    const L = 11, W = 2.5, y0 = 0.36, y1 = 3.15, f = longue(L, W, y0, y1, { nez: 0.45, cul: 0.28 });
    g.add(mesh(caisseLongue('bus', L, W, y0, y1, { nez: 0.45, cul: 0.28 }), mat('busW', () => std(0xF6F8FB, { roughness: 0.28, metalness: 0.08, envMapIntensity: 1.1 }))));
    g.add(mesh(geo('busV', () => { const P = []; for (const c of [-1, 1]) for (let i = 0; i < 6; i++) { const z0 = -L / 2 + 0.75 + i * 1.58; P.push([vitre(f, z0, z0 + 1.46, 1.5, 2.72, L, y0, y1, c), 0xffffff]); } P.push([RB(2.2, 1.5, 0.1, 0.05, 3), 0xffffff, [0, 1.95, -L / 2 + 0.005]], [RB(1.9, 0.85, 0.08, 0.04, 3), 0xffffff, [0, 2.2, L / 2 - 0.01]]); return fusion(P); }), verre()));
    g.add(mesh(geo('busD' + color, () => { const P = [[RB(2.54, 0.5, L - 1.2, 0.06, 2), color, [0, 0.98, 0.05]], [RB(2.3, 0.2, 0.2, 0.08, 3), 0x2A313C, [0, 0.55, -L / 2 + 0.02]], [RB(1.5, 0.22, 3.4, 0.09, 3), 0xDCE2EA, [0, 3.2, 0.8]], [RB(0.52, 0.115, 0.03, 0.01, 1), 0xF4F5F2, [0, 0.62, -L / 2 - 0.09]]]; for (const s of [-1, 1]) P.push([new THREE.SphereGeometry(0.14, 14, 10), 0xffffff, [s * 0.92, 0.86, -L / 2 + 0.06], [0, 0, 0], [1.2, 0.8, 0.6]], [RB(0.12, 0.42, 0.22, 0.05, 3), N, [s * 1.45, 2.35, -L / 2 + 0.15]], [RB(0.34, 0.05, 0.05, 0.02, 1), N, [s * 1.28, 2.56, -L / 2 + 0.15]]); for (const z of [-L / 2 + 1.5, 0.35]) P.push([RB(0.02, 2.2, 0.035, 0.008, 1), N, [1.262, 1.68, z - 0.62]], [RB(0.02, 2.2, 0.035, 0.008, 1), N, [1.262, 1.68, z]], [RB(0.02, 2.2, 0.035, 0.008, 1), N, [1.262, 1.68, z + 0.62]]); return fusion(P); }), vcb()));
    const gir = mesh(geo('busG2', () => new THREE.PlaneGeometry(1.7, 0.3).rotateY(Math.PI)), LIGNE('12  GARE')); gir.position.set(0, 2.88, -L / 2 - 0.02); g.add(gir);
    roues([-L / 2 + 2.6, L / 2 - 2.7]);
    for (const s of [-1, 1]) { const t = mesh(geo('busT', () => RB(0.22, 0.5, 0.08, 0.04, 3)), tail); t.position.set(s * 1.0, 1.1, L / 2 + 0.0); g.add(t); }
    optiques(g, [[-0.9, 0.88, -L / 2 - 0.045], [0.9, 0.88, -L / 2 - 0.045]], 0.36, 0.16);
    g.add(ombre(3.2, L + 1));
  }
  return shadowAll(g);
}
/* Tramway : deux caisses articulées, longues de 23 m en tout. Train : trois voitures (34 m), pour les passages à niveau. */
function rame(color, L, zs, cle, haut = 3.3, nez = 1.5) {
  const g = new THREE.Group(), W = 2.5, y0 = 0.32, tail = new THREE.MeshStandardMaterial({ color: 0xA00F1C, emissive: 0xff1a2a, emissiveIntensity: 0.25, roughness: 0.25 }); g.userData.tail = tail; g.userData.own = [tail];
  zs.forEach((zc, i) => {
    const av = i === 0, ar = i === zs.length - 1, oo = { nez: av ? nez : 0.12, cul: ar ? nez : 0.12 }, f = longue(L, W, y0, haut, oo), k = cle + (av ? 'a' : ar ? 'r' : 'm'), c = new THREE.Group(); c.position.z = zc; g.add(c);
    c.add(mesh(caisseLongue(k, L, W, y0, haut, oo), peinture(0xF4F6FA)));
    c.add(mesh(geo('rv' + k, () => { const P = [], zA = -L / 2 + (av ? nez + 0.3 : 0.5), zB = L / 2 - (ar ? nez + 0.3 : 0.5), n = Math.round((zB - zA) / 1.7), p = (zB - zA) / n; for (const s of [-1, 1]) for (let j = 0; j < n; j++) P.push([vitre(f, zA + j * p + 0.06, zA + (j + 1) * p - 0.06, 1.35, 2.6, L, y0, haut, s), 0xffffff]); if (av) P.push([RB(1.72, 1.15, 0.34, 0.14, 4), 0xffffff, [0, 2.05, -L / 2 + 0.2], [0.12, 0, 0]]); if (ar) P.push([RB(1.72, 1.15, 0.34, 0.14, 4), 0xffffff, [0, 2.05, L / 2 - 0.2], [-0.12, 0, 0]]); return fusion(P); }), verre()));
    c.add(mesh(geo('rd' + k + color, () => { const zA = av ? 0.6 : 0, zB = ar ? 0.6 : 0, P = [[RB(2.545, 0.62, L - nez * (av || ar ? 1 : 0) - 0.4, 0.08, 2), color, [0, 0.86, (zA * nez - zB * nez) * 0.8]], [RB(1.7, 0.26, L * 0.55, 0.1, 3), 0xC9D0DA, [0, haut + 0.06, 0]], [RB(2.2, 0.3, L - 1.6, 0.06, 1), 0x2A313C, [0, 0.3, 0]]]; if (av) P.push(...[-1, 1].map(s => [new THREE.SphereGeometry(0.12, 12, 8), 0xffffff, [s * 0.62, 0.95, -L / 2 + 0.16], [0, 0, 0], [1.5, 0.7, 0.8]])); if (!ar) P.push([RB(2.1, 2.5, 0.5, 0.06, 1), 0x2A313C, [0, 1.8, L / 2 + 0.05]]); return fusion(P); }), vcb()));
    if (ar) for (const s of [-1, 1]) { const t = mesh(geo('rT', () => new THREE.SphereGeometry(0.12, 12, 8).scale(1.5, 0.7, 0.8)), tail); t.position.set(s * 0.62, 0.95, L / 2 - 0.16); c.add(t); }
    c.add(ombre(3.1, L + 0.4));
  });
  return shadowAll(g);
}
export const tramMesh = (color = 0x2FA37A) => rame(color, 11.2, [-5.8, 5.8], 'tram');
export const trainMesh = (color = 0xC9D0DA) => rame(color === 0xC9D0DA ? 0x0B5CAD : color, 11.4, [-11.7, 0, 11.7], 'train', 3.6, 1.1);

/* ======================= Feu tricolore, triangle ======================= */
export function lightMesh(o = {}) {
  const g = new THREE.Group();
  g.add(mesh(geo('feuP', () => fusion([[new THREE.CylinderGeometry(0.065, 0.075, 3.1, 14), 0x3B424E, [0, 1.55, 0]], [new THREE.CylinderGeometry(0.13, 0.15, 0.2, 14), 0x2A303A, [0, 0.1, 0]], [new THREE.SphereGeometry(0.075, 12, 8), 0x3B424E, [0, 3.12, 0]]])), vcb()));
  const heads = [[2.55, 1], [1.45, 0.5]].map(([y, sc]) => {
    const h = new THREE.Group(); h.position.set(0, y, 0.1); h.scale.setScalar(sc);
    h.add(mesh(geo('feuB', () => fusion([[RB(0.4, 1.08, 0.24, 0.1, 4), 0x20252E], [RB(0.5, 1.2, 0.05, 0.02, 2), 0x14181F, [0, 0, -0.06]], ...[0.32, 0, -0.32].map(ly => [new THREE.CylinderGeometry(0.15, 0.15, 0.17, 20, 1, true, Math.PI / 2 - 1.9, 3.8).rotateX(Math.PI / 2).rotateZ(Math.PI), 0x14181F, [0, ly, 0.19]])])), mat('feuBm', () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.45, side: THREE.DoubleSide }))));
    const lamps = [0.32, 0, -0.32].map(ly => { const m = new THREE.MeshStandardMaterial({ color: 0x222222, emissive: 0x000000, roughness: 0.25 }); const d = mesh(geo('feuL', () => new THREE.SphereGeometry(0.128, 20, 12, 0, 6.2832, 0, 1.2).rotateX(Math.PI / 2).scale(1, 1, 0.45).translate(0, 0, -0.02)), m); d.position.set(0, ly, 0.125); h.add(d); return m; });
    g.add(h); return lamps;
  });
  g.add(ombre(0.55, 0.55)); g.userData.lamps = heads; g.userData.own = heads.flat();
  /* flèche verte à côté du feu (on peut aller dans la direction indiquée) ; petit panneau « vélo et flèche » sous le feu */
  const carre = (cle, W, H, f, l, h2, y, z) => { const t = mat(cle, () => { const tx = new THREE.CanvasTexture(canvas(W, H, f)); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 4; return new THREE.MeshBasicMaterial({ map: tx, transparent: true, toneMapped: false }); }); const m = new THREE.Mesh(new THREE.PlaneGeometry(l, h2), t); m.position.set(0, y, z); g.add(m); return m; };
  if (o.fleche) {
    const b = mesh(geo('feuFl', () => RB(0.42, 0.42, 0.2, 0.09, 3)), mat('feuFlM', () => std(0x20252E, { roughness: 0.5 }))); b.position.set(o.fleche === 'g' ? -0.46 : 0.46, 2.23, 0.1); g.add(b);
    const m = carre('feuFlT' + o.fleche, 128, 128, (x, w, h) => { x.clearRect(0, 0, w, h); x.fillStyle = '#0D1512'; x.beginPath(); x.arc(64, 64, 58, 0, 7); x.fill(); x.save(); x.translate(64, 64); if (o.fleche === 'g') x.scale(-1, 1); x.strokeStyle = '#3BF08A'; x.lineWidth = 13; x.lineCap = 'round'; x.lineJoin = 'round'; x.beginPath(); x.moveTo(-34, 0); x.lineTo(32, 0); x.moveTo(8, -26); x.lineTo(34, 0); x.lineTo(8, 26); x.stroke(); x.restore(); }, 0.34, 0.34, 2.23, 0.215); m.position.x = b.position.x;
  }
  /* flèche orange clignotante, à côté du feu rouge : on peut aller par là, en cédant le passage */
  if (o.flecheO) {
    const gx = o.flecheO === 'g' ? -0.46 : 0.46, b = mesh(geo('feuFl', () => RB(0.42, 0.42, 0.2, 0.09, 3)), mat('feuFlM', () => std(0x20252E, { roughness: 0.5 }))); b.position.set(gx, 2.23, 0.1); g.add(b);
    const m = carre('feuFlO' + o.flecheO, 128, 128, (x, w, h) => { x.clearRect(0, 0, w, h); x.fillStyle = '#16110A'; x.beginPath(); x.arc(64, 64, 58, 0, 7); x.fill(); x.save(); x.translate(64, 64); if (o.flecheO === 'g') x.scale(-1, 1); x.strokeStyle = '#FFB020'; x.lineWidth = 13; x.lineCap = 'round'; x.lineJoin = 'round'; x.beginPath(); x.moveTo(-34, 0); x.lineTo(32, 0); x.moveTo(8, -26); x.lineTo(34, 0); x.lineTo(8, 26); x.stroke(); x.restore(); }, 0.34, 0.34, 2.23, 0.215); m.position.x = gx; g.userData.flecheO = m;
  }
  if (o.velo) carre('feuVelo', 160, 144, (x, w, h) => { x.clearRect(0, 0, w, h); x.lineJoin = 'round'; x.beginPath(); x.moveTo(14, 12); x.lineTo(146, 12); x.lineTo(80, 128); x.closePath(); x.fillStyle = '#fff'; x.fill(); x.strokeStyle = '#D3112E'; x.lineWidth = 15; x.stroke(); x.strokeStyle = '#F2B200'; x.lineWidth = 5; x.beginPath(); x.arc(62, 54, 10, 0, 7); x.moveTo(98, 54); x.arc(88, 54, 10, 0, 7); x.moveTo(62, 54); x.lineTo(70, 38); x.lineTo(84, 38); x.lineTo(88, 54); x.moveTo(70, 38); x.lineTo(77, 54); x.lineTo(84, 38); x.stroke(); x.lineWidth = 6; x.beginPath(); x.moveTo(66, 80); x.lineTo(92, 80); x.moveTo(83, 71); x.lineTo(93, 80); x.lineTo(83, 89); x.stroke(); }, 0.62, 0.56, 1.62, 0.2);
  return shadowAll(g);
}
export function setLight(g, state) {
  g.userData.state = state;
  g.userData.lamps.forEach(ls => ls.forEach((m, i) => {
    const on = (state === 'rouge' && i === 0) || (state === 'orange' && i === 1) || (state === 'vert' && i === 2) || (state === 'clignotant' && i === 1), c = [0xff2d2d, 0xffa21a, 0x2bd96b][i];
    m.color.set(on ? c : [0x3a1212, 0x3a2a10, 0x10301c][i]); m.emissive.set(on ? c : 0x000000); m.emissiveIntensity = on ? 2.4 : 0;
  }));
}
export function triangleMesh() {
  const g = new THREE.Group(), red = mat('triR', () => new THREE.MeshStandardMaterial({ color: 0xff2a2a, emissive: 0xff1010, emissiveIntensity: 0.5 }));
  const sh = new THREE.Shape(); sh.moveTo(-0.3, 0); sh.lineTo(0.3, 0); sh.lineTo(0, 0.52); sh.lineTo(-0.3, 0); const hole = new THREE.Path(); hole.moveTo(-0.2, 0.06); hole.lineTo(0.2, 0.06); hole.lineTo(0, 0.4); hole.lineTo(-0.2, 0.06); sh.holes.push(hole);
  const m = mesh(geo('tri', () => new THREE.ExtrudeGeometry(sh, { depth: 0.03, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.008, bevelSegments: 2 })), red); m.position.y = 0.06; g.add(m);
  const foot = mesh(geo('triF', () => RB(0.44, 0.04, 0.3, 0.015, 1)), mat('dark', () => std(0x222730))); foot.position.y = 0.02; g.add(foot, ombre(0.7, 0.55));
  return shadowAll(g);
}

/* ======================= Nature ======================= */
/* le vent et le grain des feuilles, ajoutés à la matière standard (une seule horloge pour tout le décor) */
export const vent = { value: 0 };
function feuille(m, souffle) {
  m.onBeforeCompile = sh => {
    sh.uniforms.uVent = vent;
    sh.vertexShader = 'uniform float uVent; varying vec3 vFeu;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      vFeu = position * 7.0;
      #ifdef USE_INSTANCING
        vec3 oo = vec3(instanceMatrix[3]); vFeu += oo;
        float ph = oo.x * 0.7 + oo.z * 0.31;
      #else
        float ph = 0.0;
      #endif
      transformed.x += sin(uVent * 1.3 + ph + position.y * 1.7) * ${souffle.toFixed(3)} * (0.6 + position.y);
      transformed.z += cos(uVent * 1.05 + ph * 1.3 + position.y) * ${(souffle * 0.7).toFixed(3)} * (0.6 + position.y);`);
    sh.fragmentShader = `varying vec3 vFeu;
      float fh(vec3 p){ return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
      float fn3(vec3 p){ vec3 i = floor(p), f = p - i; f = f * f * (3.0 - 2.0 * f);
        return mix(mix(mix(fh(i), fh(i + vec3(1,0,0)), f.x), mix(fh(i + vec3(0,1,0)), fh(i + vec3(1,1,0)), f.x), f.y), mix(mix(fh(i + vec3(0,0,1)), fh(i + vec3(1,0,1)), f.x), mix(fh(i + vec3(0,1,1)), fh(i + vec3(1,1,1)), f.x), f.y), f.z); }
      ` + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      float gr = fn3(vFeu) * 0.65 + fn3(vFeu * 2.3) * 0.35; diffuseColor.rgb *= 0.8 + 0.42 * smoothstep(0.25, 0.8, gr);`);
  };
  m.customProgramCacheKey = () => 'feuille' + souffle; return m;
}
export const feuillageM = () => mat('crownM', () => feuille(new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: 0.95, envMapIntensity: 0.55 }), 0.022));
export const sapinM = () => mat('pineM', () => feuille(new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: 0.95, envMapIntensity: 0.5 }), 0.012));
/* un bouquet de boules de feuilles, tenu dans une sphère de rayon 1 ; clair au-dessus, sombre dessous */
function bouquet(boules, det = 2, gris = 0x9FB8A0) {
  const L = boules.map(([x, y, z, r], bi) => {
    const g = new THREE.IcosahedronGeometry(1, det), P = g.attributes.position, N = g.attributes.normal, C = new Float32Array(P.count * 3), v = V(0, 0, 0), n = V(0, 0, 0), t = 0.94 + ((bi * 37) % 10) / 80;
    for (let i = 0; i < P.count; i++) {
      v.fromBufferAttribute(P, i); const b = 1 + 0.07 * Math.sin(v.x * 7 + bi) * Math.cos(v.y * 6 + bi * 2) + 0.05 * Math.sin(v.z * 9 + bi * 3), X = x + v.x * r * b, Y = y + v.y * r * b * 0.94, Z = z + v.z * r * b;
      n.set(v.x + X * 0.55, v.y + Y * 0.45 + 0.12, v.z + Z * 0.55).normalize(); N.setXYZ(i, n.x, n.y, n.z); P.setXYZ(i, X, Y, Z);
      const k = clamp(0.5 + (Y + 0.75) * 0.34 + v.y * 0.13, 0.36, 1.12) * t; C[i * 3] = k * (1 + 0.05 * Math.max(0, Y)); C[i * 3 + 1] = k; C[i * 3 + 2] = k * 0.92;
    }
    g.setAttribute('color', new THREE.BufferAttribute(C, 3)); return [g, null];
  });
  void gris; return fusion(L);
}
export const houppier = (k = 0) => geo('houppier' + k, () => bouquet([
  [[0, 0.22, 0, 0.72], [0.48, -0.08, 0.12, 0.5], [-0.46, -0.04, 0.2, 0.52], [0.08, -0.12, -0.5, 0.5], [-0.12, -0.16, 0.5, 0.46], [0.24, 0.52, 0.16, 0.42], [-0.26, 0.46, -0.18, 0.44]],
  [[0, 0.05, 0, 0.78], [0.42, 0.25, -0.2, 0.5], [-0.4, 0.2, 0.26, 0.5], [0, 0.56, 0, 0.46], [0.34, -0.3, 0.32, 0.46], [-0.42, -0.26, -0.26, 0.48]]
][k]));
export const buissonG = () => geo('buisson', () => bouquet([[0, 0, 0, 0.66], [0.5, -0.1, 0.1, 0.46], [-0.48, -0.08, 0.14, 0.48], [0.1, -0.05, -0.42, 0.46], [-0.05, 0.22, 0.2, 0.44]], 1));
export const tronc = () => geo('trunk', () => fusion([[new THREE.CylinderGeometry(0.11, 0.17, 1, 9), 0x7A5A44], [new THREE.CylinderGeometry(0.045, 0.07, 0.42, 6), 0x7A5A44, [0.12, 0.42, 0.02], [0, 0, -0.55]], [new THREE.CylinderGeometry(0.045, 0.07, 0.4, 6), 0x7A5A44, [-0.11, 0.4, -0.05], [0.2, 0, 0.6]]], (x, y) => 0.72 + 0.28 * clamp(y + 0.5, 0, 1)));
export const troncM = () => vc();
/* sapin : quatre étages festonnés, hauteur 1, rayon 1, centré */
export const sapinG = () => geo('pine', () => {
  const E = [[-0.42, 0.0, 1.0], [-0.2, 0.2, 0.8], [0.02, 0.36, 0.6], [0.2, 0.5, 0.4]];
  return fusion(E.map(([y0, y1, r], e) => { const g = new THREE.CylinderGeometry(0.02, r, y1 - y0, 18, 3), P = g.attributes.position; for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i), a = Math.atan2(z, x), t = 0.5 - y / (y1 - y0), w = 1 + 0.1 * Math.sin(a * 7 + e * 1.3) * t; P.setXYZ(i, x * w, y - 0.035 * t * (0.5 + 0.5 * Math.sin(a * 7 + e * 1.3)), z * w); } g.computeVertexNormals(); return [g, 0xffffff, [0, (y0 + y1) / 2, 0]]; }), (x, y, z, ny) => { const e = E.reduce((b, [y0, , r]) => (y >= y0 - 0.05 ? [y0, r] : b), [E[0][0], 1]), d = Math.hypot(x, z) / e[1]; return clamp(0.52 + d * 0.42 + (y + 0.4) * 0.12 - (ny < -0.4 ? 0.3 : 0), 0.3, 1.1); });
});
export const nuageG = () => geo('nuage', () => bouquet([[0, 0, 0, 0.62], [0.6, -0.08, 0.05, 0.46], [-0.62, -0.1, 0, 0.44], [0.25, 0.22, -0.05, 0.46], [-0.26, 0.18, 0.08, 0.42], [1.02, -0.18, 0, 0.28], [-1.02, -0.2, 0.02, 0.26]], 2));

/* ======================= Façades ======================= */
/* Un atlas de 4 × 4 cases : une case = une travée d'un étage. Lignes : pierre, enduit, moderne, boutiques.
   Trois cartes tirées du même dessin : la couleur, le brillant des vitres, les fenêtres allumées la nuit. */
function atlasFacades() {
  const T = 256, S = T * 4, mk = () => { const c = document.createElement('canvas'); c.width = c.height = S; return c; }, cC = mk(), cR = mk(), cE = mk(), c = cC.getContext('2d'), r = cR.getContext('2d'), e = cE.getContext('2d');
  r.fillStyle = 'rgb(0,235,0)'; r.fillRect(0, 0, S, S); e.fillStyle = '#000'; e.fillRect(0, 0, S, S);
  const rr = (x, X, Y, w, h, q) => { x.beginPath(); x.roundRect ? x.roundRect(X, Y, w, h, q) : x.rect(X, Y, w, h); x.fill(); };
  const vitre = (X, Y, w, h, lum, k = 0) => {
    const g = c.createLinearGradient(X, Y, X + w * 0.6, Y + h); g.addColorStop(0, '#A9C7E4'); g.addColorStop(0.5, '#6F93B8'); g.addColorStop(1, '#4C6C90'); c.fillStyle = g; c.fillRect(X, Y, w, h);
    c.save(); c.beginPath(); c.rect(X, Y, w, h); c.clip();
    if (k) { c.fillStyle = 'rgba(255,252,244,.8)'; c.beginPath(); c.moveTo(X, Y); c.quadraticCurveTo(X + w * 0.3, Y + h * 0.5, X, Y + h); c.fill(); c.beginPath(); c.moveTo(X + w, Y); c.quadraticCurveTo(X + w * 0.7, Y + h * 0.5, X + w, Y + h); c.fill(); }
    c.fillStyle = 'rgba(255,255,255,.28)'; c.beginPath(); c.moveTo(X + w * 0.1, Y + h); c.lineTo(X + w * 0.62, Y); c.lineTo(X + w * 0.86, Y); c.lineTo(X + w * 0.34, Y + h); c.fill(); c.fillStyle = 'rgba(20,30,50,.3)'; c.fillRect(X, Y, w, h * 0.07); c.restore();
    r.fillStyle = 'rgb(0,28,120)'; r.fillRect(X, Y, w, h);
    if (lum) { const q = e.createLinearGradient(0, Y, 0, Y + h); q.addColorStop(0, lum); q.addColorStop(1, '#8a5a20'); e.fillStyle = q; e.fillRect(X, Y, w, h); }
  };
  const LUM = ['#FFD58A', null, '#FFE2AE', null];
  for (let i = 0; i < 4; i++) {
    // 0 : pierre de taille, fenêtre haute, garde-corps
    { const X = i * T, Y = 0; c.fillStyle = '#FBF8F1'; c.fillRect(X, Y, T, T); c.strokeStyle = 'rgba(120,100,70,.16)'; c.lineWidth = 2; for (let y = 32; y < T; y += 37) { c.beginPath(); c.moveTo(X, Y + y); c.lineTo(X + T, Y + y); c.stroke(); }
      c.fillStyle = 'rgba(70,60,50,.2)'; rr(c, X + 64, Y + 28, 136, 206, 4); c.fillStyle = '#FFFDF7'; rr(c, X + 60, Y + 22, 136, 208, 4); c.fillStyle = '#EFE8DA'; rr(c, X + 50, Y + 14, 156, 16, 3); c.fillStyle = '#E3DACA'; c.fillRect(X + 116, Y + 12, 24, 22);
      c.fillStyle = '#F7F8FA'; c.fillRect(X + 74, Y + 38, 108, 186); vitre(X + 80, Y + 44, 46, 176, LUM[i], i % 2); vitre(X + 131, Y + 44, 46, 176, LUM[i], i % 2); c.fillStyle = '#F7F8FA'; c.fillRect(X + 78, Y + 104, 102, 5);
      c.fillStyle = '#20262F'; c.fillRect(X + 60, Y + 168, 136, 5); c.fillRect(X + 60, Y + 226, 136, 5); for (let k = 0; k <= 12; k++) c.fillRect(X + 60 + k * 11, Y + 170, 3, 58); if (i === 2) { c.fillStyle = '#5BA65A'; for (let k = 0; k < 7; k++) { c.beginPath(); c.arc(X + 72 + k * 19, Y + 166, 11, 0, 7); c.fill(); } c.fillStyle = '#FF6B8A'; for (let k = 0; k < 9; k++) { c.beginPath(); c.arc(X + 68 + k * 15, Y + 160 + (k % 3) * 5, 5, 0, 7); c.fill(); } }
      c.fillStyle = 'rgba(80,70,55,.14)'; c.fillRect(X, Y + T - 8, T, 8); }
    // 1 : enduit, volets de couleur
    { const X = i * T, Y = T; c.fillStyle = '#FFFFFF'; c.fillRect(X, Y, T, T); for (let k = 0; k < 260; k++) { c.fillStyle = `rgba(90,80,60,${0.02 + (k % 5) * 0.006})`; c.fillRect(X + (k * 73) % T, Y + (k * 131) % T, 5, 3); }
      const vol = ['#5C86A8', '#6E9B7E', '#5C86A8', '#B4705A'][i]; c.fillStyle = 'rgba(60,60,70,.16)'; rr(c, X + 36, Y + 52, 192, 156, 4); c.fillStyle = vol; rr(c, X + 32, Y + 46, 42, 156, 3); rr(c, X + 182, Y + 46, 42, 156, 3); c.fillStyle = 'rgba(255,255,255,.22)'; for (let y = 58; y < 196; y += 10) { c.fillRect(X + 37, Y + y, 32, 3); c.fillRect(X + 187, Y + y, 32, 3); }
      c.fillStyle = '#FDFDFB'; c.fillRect(X + 76, Y + 44, 104, 160); vitre(X + 83, Y + 52, 42, 146, LUM[(i + 1) % 4], i !== 1); vitre(X + 131, Y + 52, 42, 146, LUM[(i + 1) % 4], i !== 1); c.fillStyle = '#E8E3D8'; rr(c, X + 68, Y + 204, 120, 12, 3); }
    // 2 : moderne, grandes baies, balcon vitré
    { const X = i * T, Y = 2 * T; c.fillStyle = '#F5F7FA'; c.fillRect(X, Y, T, T); c.fillStyle = '#D5DCE6'; c.fillRect(X, Y + T - 20, T, 20); if (i % 2) { c.fillStyle = '#C89B6A'; c.fillRect(X, Y, 34, T - 20); c.fillStyle = 'rgba(80,50,20,.16)'; for (let x = 0; x < 34; x += 9) c.fillRect(X + x, Y, 2, T - 20); }
      c.fillStyle = '#2C3441'; c.fillRect(X + 42, Y + 26, 196, 204); vitre(X + 48, Y + 32, 90, 192, LUM[(i + 2) % 4], i === 0); vitre(X + 144, Y + 32, 88, 192, i === 1 ? '#FFE2AE' : null, i === 3); c.fillStyle = 'rgba(200,224,244,.62)'; c.fillRect(X + 34, Y + 160, 212, 70); c.fillStyle = '#E7ECF2'; c.fillRect(X + 34, Y + 154, 212, 7); }
    // 3 : rez-de-chaussée, une boutique par case
    { const X = i * T, Y = 3 * T, nom = ['BOULANGERIE', 'FLEURS', 'CAFÉ', 'LIBRAIRIE'][i], fond = ['#7A3B2E', '#2F6B57', '#23395E', '#8A5B2A'][i]; c.fillStyle = '#EFEAE0'; c.fillRect(X, Y, T, T); c.fillStyle = fond; rr(c, X + 8, Y + 26, 240, 230, 6); c.fillStyle = 'rgba(255,255,255,.12)'; c.fillRect(X + 8, Y + 26, 240, 6);
      c.fillStyle = '#FFF6E4'; c.font = '700 25px Georgia, "Times New Roman", serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(nom, X + T / 2, Y + 50, 216);
      vitre(X + 20, Y + 84, 130, 122, '#FFDFA0', 0); vitre(X + 168, Y + 84, 64, 160, '#FFDFA0', 0); c.fillStyle = fond; c.fillRect(X + 84, Y + 84, 4, 122); c.fillRect(X + 160, Y + 74, 6, 182);
      const et = ['#E8B36A', '#F06B8B', '#C9D7E8', '#D7B36A'][i]; for (let k = 0; k < 6; k++) { c.fillStyle = k % 2 ? et : '#F4EBDC'; c.beginPath(); c.arc(X + 34 + k * 20, Y + 190, 10, Math.PI, 0); c.fill(); } }
  }
  const tx = (cv, srgb) => { const t = new THREE.CanvasTexture(cv); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
  return { map: tx(cC, true), orm: tx(cR, false), nuit: tx(cE, true) };
}
export const facadeM = () => mat('facadeM', () => { const a = atlasFacades(); return new THREE.MeshStandardMaterial({ map: a.map, roughnessMap: a.orm, metalnessMap: a.orm, roughness: 1, metalness: 1, emissiveMap: a.nuit, emissive: 0xffffff, emissiveIntensity: 0, vertexColors: true, envMapIntensity: 1 }); });
/* Un immeuble : façade en cases, corniche, balcons filants, toit. L'avant regarde vers +x (retourné de l'autre côté de la rue). */
const BAIE = 2.7, ETAGE = 3.05, RDC = 3.7, PROF = 10;
export const STYLES = ['pierre', 'enduit', 'moderne'];
export const largeurDe = b => b * BAIE;
export const hauteurDe = f => RDC + f * ETAGE;
export function immeubleG(style, baies, etages, graine = 1) {
  return geo(`imm${style}${baies}${etages}${graine}`, () => {
    const r = rng(graine * 97 + baies * 13 + etages), li = STYLES.indexOf(style), pos = [], nor = [], uv = [], col = [], idx = [], W = baies * BAIE, H = hauteurDe(etages);
    const quad = (p, du, dv, n, ti, tj, k0 = 1, k1 = 1, mir = false) => { const b = pos.length / 3; for (const [a, c] of [[0, 0], [1, 0], [1, 1], [0, 1]]) { pos.push(p[0] + du[0] * a + dv[0] * c, p[1] + du[1] * a + dv[1] * c, p[2] + du[2] * a + dv[2] * c); nor.push(...n); const e = 0.004; uv.push((ti + e + (mir ? 1 - a : a) * (1 - 2 * e)) / 4, 1 - (tj + 1 - e - c * (1 - 2 * e)) / 4); const k = c ? k1 : k0; col.push(k, k, k); } idx.push(b, b + 1, b + 2, b, b + 2, b + 3); };
    const bs = baies % 2 ? 1 : 2, shop = i => (i + graine) % 4;
    for (let b = 0; b < baies; b++) { quad([0, 0, W / 2 - b * BAIE], [0, 0, -BAIE], [0, RDC, 0], [1, 0, 0], shop(b), 3, 0.78, 1); for (let f = 0; f < etages; f++) quad([0, RDC + f * ETAGE, W / 2 - b * BAIE], [0, 0, -BAIE], [0, ETAGE, 0], [1, 0, 0], (r() * 4) | 0, li, f ? 1 : 0.93, 1); } void bs;
    const nc = 4, dc = PROF / nc;
    for (const s of [-1, 1]) for (let b = 0; b < nc; b++) for (let f = -1; f < etages; f++) { const y = f < 0 ? 0 : RDC + f * ETAGE, h = f < 0 ? RDC : ETAGE; quad(s > 0 ? [-b * dc, y, W / 2] : [-(b + 1) * dc, y, -W / 2], [0, 0, 0].map((_, i) => (i === 0 ? (s > 0 ? -dc : dc) : 0)), [0, h, 0], [0, 0, s], f < 0 ? shop(b) : (r() * 4) | 0, f < 0 ? 3 : li, f < 0 ? 0.76 : 0.96, 0.98, true); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    // les côtés sont décrits dans l'autre sens d'un bord à l'autre : on oriente chaque face vers sa normale
    const a = V(0, 0, 0), b2 = V(0, 0, 0), c2 = V(0, 0, 0), P = g.attributes.position; for (let i = 0; i < idx.length; i += 3) { a.fromBufferAttribute(P, idx[i]); b2.fromBufferAttribute(P, idx[i + 1]).sub(a); c2.fromBufferAttribute(P, idx[i + 2]).sub(a); b2.cross(c2); if (b2.x * nor[idx[i] * 3] + b2.y * nor[idx[i] * 3 + 1] + b2.z * nor[idx[i] * 3 + 2] < 0) { const t = idx[i + 1]; idx[i + 1] = idx[i + 2]; idx[i + 2] = t; } }
    g.setIndex(idx); void H; return g;
  });
}
export function immeubleD(style, baies, etages, graine = 1) {
  return geo(`immD${style}${baies}${etages}${graine}`, () => {
    const W = baies * BAIE, H = hauteurDe(etages), P = [], B = (w, h, d) => new THREE.BoxGeometry(w, h, d), PI = 0xF1EADC, NO = 0x232A34;
    // stores des boutiques, bandeau
    const st = [[0xD9534F, 0xF6F1E8], [0x2F7D5B, 0xF6F1E8], [0x2B5DB0, 0xF6F1E8], [0xD98E2B, 0xF6F1E8]];
    for (let b = 0; b < baies; b++) { if ((b + graine) % 3 === 2) continue; const c = st[(b + graine) % 4], z = W / 2 - (b + 0.5) * BAIE; for (let i = 0; i < 6; i++) P.push([B(0.95, 0.045, 0.4), c[i % 2], [0.42, RDC - 0.98, z - 1.0 + i * 0.4], [0, 0, -0.42]], [B(0.03, 0.2, 0.4), c[i % 2], [0.86, RDC - 1.25, z - 1.0 + i * 0.4]]); }
    P.push([B(0.26, 0.2, W + 0.1), PI, [0.06, RDC, 0]]);
    if (style === 'pierre') {
      for (const f of etages > 4 ? [1, etages - 1] : [1]) { const y = RDC + f * ETAGE; P.push([B(0.62, 0.14, W - 0.1), PI, [0.28, y, 0]], [B(0.045, 0.05, W - 0.15), NO, [0.55, y + 0.96, 0]]); for (let k = 0; k <= baies * 5; k++) P.push([geo('barreau', () => new THREE.CylinderGeometry(0.014, 0.014, 0.9, 3, 1, true)), NO, [0.55, y + 0.5, -W / 2 + 0.1 + k * (W - 0.2) / (baies * 5)]]); }
      P.push([B(0.6, 0.34, W + 0.16), PI, [0.12, H - 0.05, 0]], [B(0.36, 0.2, W + 0.1), 0xE4DBC9, [0.08, H - 0.32, 0]]);
      // comble mansardé en zinc, lucarnes, souches de cheminée
      const hh = 2.7, z0 = W / 2, sh = new THREE.Shape([[0.05, 0], [-0.75, hh], [-1.6, hh + 0.35], [-PROF + 1.6, hh + 0.35], [-PROF + 0.75, hh], [-PROF, 0]].map(([x, y]) => new THREE.Vector2(x, y))); P.push([new THREE.ExtrudeGeometry(sh, { depth: W, bevelEnabled: false }), (x, y, z, ny) => (ny > 0.7 ? 0x8893A3 : 0x6F7C90), [0, H + 0.1, -z0]]);
      for (let b = 0; b < baies; b++) { const z = W / 2 - (b + 0.5) * BAIE; P.push([B(1.1, 1.5, 1.15), PI, [-0.45, H + 1.0, z]], [B(0.06, 1.1, 0.8), 0x52708F, [0.12, H + 1.0, z]], [B(0.08, 1.12, 0.05), 0xFBFBF8, [0.13, H + 1.0, z]], [B(1.3, 0.12, 1.4), 0x5E6A7C, [-0.4, H + 1.8, z]]); }
      for (const [x, z] of [[-3, W / 2 - 0.5], [-6.5, -W / 2 + 0.6]]) { P.push([B(1.3, 2.2, 0.6), 0xCDB9A2, [x, H + 3.4, z]]); for (let k = 0; k < 4; k++) P.push([new THREE.CylinderGeometry(0.09, 0.12, 0.42, 8), 0xC9683F, [x - 0.45 + k * 0.3, H + 4.7, z]]); }
    } else if (style === 'enduit') {
      P.push([B(0.4, 0.16, W + 0.1), 0xF4EFE6, [0.08, H - 0.02, 0]]);
      const sh = new THREE.Shape([[0.55, 0], [-PROF / 2, 2.7], [-PROF - 0.3, 0]].map(([x, y]) => new THREE.Vector2(x, y))); P.push([new THREE.ExtrudeGeometry(sh, { depth: W + 0.3, bevelEnabled: false }), (x, y, z, ny) => (ny > 0.2 ? 0xCB6E4B : 0xEFE4D2), [0, H + 0.05, -W / 2 - 0.15]]);
      P.push([B(0.7, 1.7, 0.7), 0xD9C7AE, [-3.4, H + 2.4, W / 2 - 1.6]], [B(0.85, 0.12, 0.85), 0xB65C3C, [-3.4, H + 3.28, W / 2 - 1.6]]);
    } else {
      P.push([B(0.3, 0.5, W + 0.06), 0xDFE5EC, [0.04, H + 0.22, 0]], [B(0.3, 0.5, W + 0.06), 0xDFE5EC, [-PROF, H + 0.22, 0]], [B(PROF, 0.5, 0.3), 0xDFE5EC, [-PROF / 2, H + 0.22, W / 2 - 0.12]], [B(PROF, 0.5, 0.3), 0xDFE5EC, [-PROF / 2, H + 0.22, -W / 2 + 0.12]], [B(PROF, 0.1, W), 0xB9C3BE, [-PROF / 2, H + 0.02, 0]]);
      P.push([B(PROF - 4, 2.5, W - 3.2), 0xEDF1F6, [-PROF / 2 - 1, H + 1.3, 0]], [B(0.06, 1.6, W - 4.2), 0x5B7E9F, [-2.97, H + 1.35, 0]], [B(PROF - 3.4, 0.16, W - 2.6), 0x3A4452, [-PROF / 2 - 1, H + 2.6, 0]]);
      for (let k = 0; k < baies * 2; k++) P.push([new THREE.IcosahedronGeometry(0.42, 1), [0x5BA65A, 0x4E9A52, 0x6DB267][k % 3], [-0.7, H + 0.55, -W / 2 + 0.8 + k * (W - 1.6) / (baies * 2 - 1)]]);
      for (let f = 1; f < etages; f++) for (let b = 0; b < baies; b++) if ((b + f + graine) % 2) P.push([B(0.95, 0.12, BAIE - 0.4), 0xF4F6F9, [0.45, RDC + f * ETAGE + 0.05, W / 2 - (b + 0.5) * BAIE]], [B(0.05, 0.95, BAIE - 0.4), 0xBFD6E8, [0.9, RDC + f * ETAGE + 0.55, W / 2 - (b + 0.5) * BAIE]]);
    }
    return fusion(P);
  });
}
/* Une maison de campagne ou de lotissement : murs clairs, volets, porte, toit de tuiles débordant, cheminée. 8 × 7, l'avant vers +x. */
export const maisonM = () => vc();
export const maisonG = (k = 0) => geo('maison' + k, () => {
  const B = (w, h, d) => new THREE.BoxGeometry(w, h, d), mur = [0xF8F1E5, 0xF3E7D8, 0xEFF2F5][k], tuile = [0xC7623F, 0xB9573A, 0x5E6B7D][k], vol = [0x5C86A8, 0x7E9B74, 0x46505E][k], P = [[B(7, 3.4, 8.4), mur, [0, 1.7, 0]]], w = 4.55, hh = 2.5;
  const pig = new THREE.Shape([[-3.5, 0], [3.5, 0], [0, hh]].map(([x, y]) => new THREE.Vector2(x, y))); P.push([new THREE.ExtrudeGeometry(pig, { depth: 8.36, bevelEnabled: false }), mur, [0, 3.39, -4.18]]);
  for (const s of [-1, 1]) P.push([RB(Math.hypot(4.1, hh * 4.1 / 3.5), 0.18, w * 2, 0.06, 1), tuile, [s * 1.98, 3.4 + hh / 2 + 0.02, 0], [0, 0, -s * Math.atan(hh / 3.5)]]);
  P.push([RB(0.3, 0.18, w * 2, 0.08, 2), tuile, [0, 3.4 + hh + 0.12, 0]], [B(0.75, 1.5, 0.75), 0xD8C3AA, [-1.4, 5.6, 2.2]], [B(0.9, 0.12, 0.9), 0x9A5A40, [-1.4, 6.4, 2.2]]);
  P.push([RB(0.1, 2.15, 1.05, 0.03, 1), vol, [3.52, 1.08, 0]], [B(0.12, 0.12, 1.4), 0xE8DECB, [3.54, 2.3, 0]], [B(0.8, 0.14, 1.5), 0xD9D2C4, [3.85, 0.07, 0]]);
  const fen = (x, y, z, r) => { const c = Math.cos(r), s = Math.sin(r), q = (dx, dz) => [x + dx * c + dz * s, y, z - dx * s + dz * c]; P.push([B(0.08, 1.25, 1.15), 0xFBFBF8, q(0, 0), [0, r, 0]], [B(0.1, 1.05, 0.95), 0x5C80A3, q(0.01, 0), [0, r, 0]], [B(0.12, 1.05, 0.05), 0xFBFBF8, q(0.02, 0), [0, r, 0]], [B(0.1, 1.3, 0.5), vol, q(0.02, -0.86), [0, r, 0]], [B(0.1, 1.3, 0.5), vol, q(0.02, 0.86), [0, r, 0]]); };
  fen(3.5, 1.75, 2.55, 0); fen(3.5, 1.75, -2.55, 0); fen(-3.5, 1.75, 0, Math.PI); fen(0, 1.75, 4.2, -Math.PI / 2); fen(0, 1.75, -4.2, Math.PI / 2); fen(0, 4.2, 4.18, -Math.PI / 2); fen(0, 4.2, -4.18, Math.PI / 2);
  return fusion(P, (x, y) => 0.8 + 0.2 * clamp(y / 1.2, 0, 1));
});
/* mobilier de rue */
export const lampadaireG = () => geo('lampad', () => fusion([[new THREE.CylinderGeometry(0.05, 0.085, 5.7, 12), 0x3F4855, [0, 2.85, 0]], [new THREE.CylinderGeometry(0.13, 0.16, 0.5, 14), 0x39414D, [0, 0.25, 0]], [new THREE.TorusGeometry(0.9, 0.04, 8, 14, Math.PI / 2), 0x3F4855, [-0.9, 5.65, 0]], [RB(0.9, 0.1, 0.26, 0.045, 2), 0x3F4855, [-1.2, 6.55, 0]]]));
export const lampeG = () => geo('lampe', () => RB(0.72, 0.03, 0.2, 0.012, 1).translate(-1.22, 6.49, 0));
export const jardiniereG = () => geo('jardin', () => fusion([[RB(0.55, 0.5, 1.7, 0.07, 2), 0x8B6B4E, [0, 0.41, 0]], [RB(0.6, 0.07, 1.76, 0.03, 1), 0x6F5440, [0, 0.66, 0]], ...[-0.55, 0, 0.55].map((z, i) => [new THREE.IcosahedronGeometry(0.34, 2), [0x5BA65A, 0x4E9A52, 0x6DB267][i], [0, 0.84, z], [i, i, 0], [0.85, 0.75, 1]]), ...Array.from({ length: 9 }, (_, i) => [new THREE.IcosahedronGeometry(0.06, 0), [0xFF6B8A, 0xFFD23F, 0xFFFFFF][i % 3], [((i * 37) % 5 - 2) * 0.08, 1.04 + (i % 2) * 0.05, -0.7 + i * 0.17]])], (x, y) => (y < 0.2 ? 0.7 : 1)));
export const bancG = () => geo('banc', () => fusion([...[-0.16, 0, 0.16].map(x => [RB(0.13, 0.05, 1.7, 0.02, 1), 0xB07B45, [x, 0.46, 0]]), ...[0.66, 0.84].map(y => [RB(0.05, 0.13, 1.7, 0.02, 1), 0xB07B45, [0.28, y, 0], [0, 0, -0.14]]), ...[-0.65, 0.65].map(z => [RB(0.5, 0.45, 0.06, 0.02, 1), 0x333B47, [0.02, 0.22, z]])]));
export const poteletG = () => geo('potelet', () => fusion([[new THREE.CylinderGeometry(0.045, 0.05, 0.85, 12), 0x3A4350, [0, 0.42, 0]], [new THREE.SphereGeometry(0.065, 12, 8), 0x3A4350, [0, 0.88, 0]], [new THREE.CylinderGeometry(0.052, 0.052, 0.07, 12, 1, true), 0xffffff, [0, 0.74, 0]]]));
/* la botte de paille, le poteau, la glissière */
export const botteG = () => geo('botte', () => fusion([[new THREE.CylinderGeometry(0.66, 0.66, 1.2, 24, 1).rotateZ(Math.PI / 2), (x, y, z) => ((Math.abs(x) > 0.59) ? 0xEBD489 : 0xDDBF68)], ...[-0.3, 0.3].map(x => [new THREE.TorusGeometry(0.665, 0.012, 5, 24).rotateY(Math.PI / 2), 0xB99646, [x, 0, 0]])]));
export const glissiereG = () => geo('glissP', () => { const s = new THREE.Shape(); [[0, -0.16], [0.05, -0.12], [0.05, -0.05], [0.01, 0], [0.05, 0.05], [0.05, 0.12], [0, 0.16], [-0.02, 0.16], [0.02, 0.1], [0.02, 0.06], [-0.02, 0], [0.02, -0.06], [0.02, -0.1], [-0.02, -0.16]].forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y))); const g = new THREE.ExtrudeGeometry(s, { depth: 1, steps: 160, bevelEnabled: false }); g.translate(0, 0, -0.5); return g; });

/* ======================= Ciel ======================= */
/* dégradé, soleil voilé, nuages de beau temps : le même ciel pour tous les mondes */
export function ciel(R = 400) {
  const u = { top: { value: new THREE.Color(0x3C86EC) }, mid: { value: new THREE.Color(0x8FC4F7) }, hor: { value: new THREE.Color(0xF3F6F4) }, sunDir: { value: V(-0.5, 0.42, -1).normalize() }, sunK: { value: 1 }, cloudK: { value: 1 }, cloudC: { value: new THREE.Color(0xffffff) }, uT: vent };
  const m = new THREE.Mesh(new THREE.SphereGeometry(R, 32, 16), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false, uniforms: u,
    vertexShader: 'varying vec3 vP; void main(){ vP=normalize(position); vec4 p=projectionMatrix*modelViewMatrix*vec4(position,1.0); gl_Position=p.xyww; }',
    fragmentShader: `uniform vec3 top; uniform vec3 mid; uniform vec3 hor; uniform vec3 sunDir; uniform float sunK; uniform float cloudK; uniform vec3 cloudC; uniform float uT; varying vec3 vP;
      float hh(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
      float nn(vec2 p){ vec2 i=floor(p), f=p-i; f=f*f*(3.0-2.0*f); return mix(mix(hh(i),hh(i+vec2(1.0,0.0)),f.x),mix(hh(i+vec2(0.0,1.0)),hh(i+vec2(1.0,1.0)),f.x),f.y); }
      float fbm(vec2 p){ float a=0.5, s=0.0; for(int i=0;i<4;i++){ s+=a*nn(p); p=p*2.03+vec2(7.1,3.3); a*=0.5; } return s; }
      void main(){ vec3 d=normalize(vP); float h=d.y; vec3 c=mix(hor,mid,smoothstep(-0.02,0.26,h)); c=mix(c,top,smoothstep(0.2,0.85,h));
      float sd=max(dot(d,sunDir),0.0); c+=sunK*(vec3(1.0,0.93,0.78)*pow(sd,6.0)*0.16+vec3(1.0,0.96,0.86)*pow(sd,48.0)*0.32+vec3(1.0)*pow(sd,1500.0)*1.8);
      if(cloudK>0.0 && h>0.02){ vec2 uv=d.xz/(h+0.26)*1.15+vec2(uT*0.004,3.0); float n=fbm(uv+vec2(2.0,5.0)); float m=smoothstep(0.44,0.62,n)*smoothstep(0.03,0.13,h)*(1.0-smoothstep(0.7,1.0,h))*cloudK;
        float o=fbm(uv+vec2(2.0,5.0)+sunDir.xz*0.12); vec3 cc=mix(cloudC*vec3(0.86,0.9,0.97),cloudC*1.04,clamp(0.55+(n-o)*3.2,0.0,1.0)); c=mix(c,cc,m*0.92); }
      gl_FragColor=vec4(c,1.0); }`
  }));
  m.renderOrder = -1; m.isSky = true; m.userData.u = u; return m;
}
export const CIELS = {
  jour: [0x5A9DF2, 0xA3CFF8, 0xF4F8F7], pluie: [0x6D7889, 0x9BA6B5, 0xCDD3DB], brouillard: [0xC9D0D8, 0xD9DEE5, 0xE2E6EC],
  nuit: [0x070C22, 0x14214A, 0x3B4C82], neige: [0xAFC0D4, 0xD3DCE7, 0xEEF2F7], couchant: [0x33509A, 0xB58FC0, 0xFFC08A]
};

/* ======================= Sols ======================= */
/* Une matière de sol dont le grain est calé sur le monde (et non sur la pièce) : enrobé, dalles, herbe, champs se raccordent
   d'un morceau à l'autre et restent nets de près. « defile » avance avec la route. */
export const defile = { value: 0 };
export function solM(tex, taille, o = {}, force = 1) {
  const m = new THREE.MeshStandardMaterial({ roughness: 0.95, metalness: 0, envMapIntensity: 0.5, ...o });
  m.onBeforeCompile = sh => {
    sh.uniforms.uSol = { value: tex }; sh.uniforms.uDef = defile;
    sh.vertexShader = 'varying vec2 vSol;\n' + sh.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
      vec4 ws = vec4(transformed, 1.0);
      #ifdef USE_INSTANCING
        ws = instanceMatrix * ws;
      #endif
      vSol = (modelMatrix * ws).xz;`);
    sh.fragmentShader = 'uniform sampler2D uSol; uniform float uDef; varying vec2 vSol;\n' + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      vec3 gs = texture2D(uSol, vec2(vSol.x, vSol.y - uDef) / ${taille.toFixed(2)}).rgb; diffuseColor.rgb *= mix(vec3(1.0), gs * 2.0, ${force.toFixed(2)});`);
  };
  m.customProgramCacheKey = () => 'sol' + taille + force; return m;
}
const tuile = (k, S, draw) => geo('tuile' + k, () => { const t = new THREE.CanvasTexture(canvas(S, S, draw)); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; t.colorSpace = THREE.NoColorSpace; return t; });
const pts = (x, S, n, f) => { for (let i = 0; i < n; i++) { const X = Math.random() * S, Y = Math.random() * S, [c, r] = f(i); x.fillStyle = c; for (const dx of [-S, 0, S]) for (const dy of [-S, 0, S]) { if (X + dx < -r || X + dx > S + r || Y + dy < -r || Y + dy > S + r) continue; x.beginPath(); x.arc(X + dx, Y + dy, r, 0, 7); x.fill(); } } };
export const grainT = () => tuile('Grain', 512, (x, S) => { x.fillStyle = '#808080'; x.fillRect(0, 0, S, S); pts(x, S, 40, () => [`rgba(${Math.random() < 0.5 ? '96,96,98' : '160,160,158'},.05)`, 40 + Math.random() * 50]); pts(x, S, 5200, () => { const v = Math.random() < 0.5 ? 92 + Math.random() * 22 : 142 + Math.random() * 34; return [`rgba(${v},${v},${v},.5)`, 0.6 + Math.random() * 1.1]; }); });
export const dallesT = () => tuile('Dalles', 512, (x, S) => { x.fillStyle = '#828282'; x.fillRect(0, 0, S, S); const n = 4, d = S / n; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const v = 122 + ((i * 7 + j * 13) % 5) * 4; x.fillStyle = `rgb(${v},${v},${v})`; x.fillRect(i * d + 2, j * d + 2, d - 4, d - 4); x.fillStyle = 'rgba(255,255,255,.1)'; x.fillRect(i * d + 2, j * d + 2, d - 4, 3); } x.fillStyle = '#666'; for (let i = 0; i < n; i++) { x.fillRect(i * d - 1, 0, 3, S); x.fillRect(0, i * d - 1, S, 3); } pts(x, S, 1500, () => [`rgba(${Math.random() < 0.5 ? '90,90,90' : '170,170,170'},.16)`, 1 + Math.random()]); });
export const herbeT = () => tuile('Herbe', 512, (x, S) => { x.fillStyle = '#808080'; x.fillRect(0, 0, S, S); pts(x, S, 60, i => [i % 2 ? 'rgba(112,120,96,.14)' : 'rgba(150,146,120,.12)', 30 + Math.random() * 60]); x.lineWidth = 1.6; for (let i = 0; i < 4200; i++) { const X = Math.random() * S, Y = Math.random() * S, v = Math.random() < 0.5 ? 98 : 152; x.strokeStyle = `rgba(${v},${v + 6},${v - 12},.5)`; x.beginPath(); x.moveTo(X, Y); x.lineTo(X + (Math.random() - 0.5) * 6, Y - 4 - Math.random() * 6); x.stroke(); } });
export const sillonT = () => tuile('Sillon', 256, (x, S) => { x.fillStyle = '#808080'; x.fillRect(0, 0, S, S); for (let i = 0; i < 4; i++) { const g = x.createLinearGradient(i * S / 4, 0, (i + 1) * S / 4, 0); g.addColorStop(0, '#5e5e5e'); g.addColorStop(0.3, '#8a8a8a'); g.addColorStop(0.62, '#a2a29c'); g.addColorStop(1, '#5e5e5e'); x.fillStyle = g; x.fillRect(i * S / 4, 0, S / 4, S); } pts(x, S, 1400, () => [`rgba(${Math.random() < 0.5 ? '80,80,76' : '184,184,170'},.3)`, 0.8 + Math.random() * 1.4]); });
/* roche, haie basse, sommet enneigé */
export const rocheG = () => geo('roche', () => { const g = new THREE.IcosahedronGeometry(0.62, 3), P = g.attributes.position, v = V(0, 0, 0); for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i); const k = 1 + 0.16 * Math.sin(v.x * 9 + 1) * Math.cos(v.z * 8) + 0.12 * Math.sin(v.y * 13 + v.x * 6); P.setXYZ(i, Math.round(v.x * k * 9) / 9 * 0.6 + v.x * k * 0.4, v.y * k, Math.round(v.z * k * 9) / 9 * 0.6 + v.z * k * 0.4); } g.computeVertexNormals(); return fusion([[g, 0xffffff]], (x, y) => 0.72 + 0.4 * clamp(y + 0.45, 0, 1)); });
export const haieG = () => geo('haie', () => bouquet([[-0.5, 0, 0, 0.58], [0.02, 0.05, 0.04, 0.62], [0.52, 0, -0.03, 0.58]], 1));
export const picG = neige => geo('pic' + neige, () => { const g = new THREE.ConeGeometry(1, 1, 40, 14), P = g.attributes.position; for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i), a = Math.atan2(z, x), t = 0.5 - y, k = 1 + (0.2 * Math.sin(a * 5) + 0.12 * Math.sin(a * 11 + 1.7) + 0.06 * Math.sin(a * 23 + y * 14)) * Math.min(1, t * 1.6); P.setXYZ(i, x * k, y + 0.03 * Math.sin(a * 7 + y * 9) * t, z * k); } g.computeVertexNormals(); return fusion([[g, (x, y, z) => { const l = 0.13 + 0.07 * Math.sin(Math.atan2(z, x) * 9) + 0.04 * Math.sin(Math.atan2(z, x) * 17); return y > l || neige ? 0xF7FAFE : y > l - 0.05 ? 0xC4D0DE : y < -0.24 ? 0x7FA17E : 0x8E9BAB; }]]); });
export const collineG = () => geo('colline', () => { const g = new THREE.SphereGeometry(1, 28, 12, 0, 6.2832, 0, Math.PI / 2); return fusion([[g, 0xffffff]], (x, y) => 0.92 + 0.12 * y); });
