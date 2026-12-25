/* Pare-Brise — l'intérieur de la voiture, vu du siège : planche de bord, vrais compteurs, volant qui tourne, capot, rétroviseur intérieur.
   Repère : le milieu de la caisse, au sol ; x vers la droite, y vers le haut, z vers l'arrière. L'œil du conducteur est en (-0,36 ; 1,18 ; 0). */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { V, geo, mat, canvas, fusion, peinture, clamp } from './modeles.js';

export const OEIL = V(-0.36, 1.18, 0);
const RB = (w, h, d, r, s = 4) => new RoundedBoxGeometry(w, h, d, s, r), DEG = Math.PI / 180;
const G0 = 0x4B5563, G1 = 0x39424F, G2 = 0x2C343F, CL = 0xDADDE2;
const BAS = -218 * DEG, COURSE = 256 * DEG;   // un cadran : de sept heures et demie à quatre heures et demie

export function habitacle() {
  const cabine = new THREE.Group(), avant = new THREE.Group(); avant.position.y = -0.05; cabine.add(avant);
  /* ---------- la coque : chaque panneau est dessiné à plat, puis penché comme la vraie vitre ---------- */
  {
    const pan = (P, f) => { const q = new THREE.Shape(P[0].map(([a, b]) => new THREE.Vector2(a, b))); P.slice(1).forEach(h => q.holes.push(new THREE.Path(h.map(([a, b]) => new THREE.Vector2(a, b))))); const g = new THREE.ShapeGeometry(q), A = g.attributes.position; for (let i = 0; i < A.count; i++) A.setXYZ(i, ...f(A.getX(i), A.getY(i))); g.computeVertexNormals(); return g; };
    const arr = (x, y) => [x, y, 1.78 - (y - 1) * 0.95], av = (x, y) => [x, y, -0.98 + (y - 0.95) * 1.2], fl = k => (z, y) => [k * (0.86 - (y - 0.9) * 0.36), y, z];
    const flanc = [[[-1.9, 0.2], [2.3, 0.2], [1.24, 1.5], [-0.32, 1.5]], [[-0.78, 0.98], [0.44, 0.98], [0.44, 1.41], [-0.3, 1.41]], [[0.55, 0.98], [1.42, 0.98], [1.12, 1.41], [0.55, 1.41]]];
    const P = [[pan([[[-0.95, 0.2], [0.95, 0.2], [0.66, 1.5], [-0.66, 1.5]], [[-0.66, 1.0], [0.66, 1.0], [0.52, 1.42], [-0.52, 1.42]]], arr), G0], [pan([[[-1, 0.2], [1, 0.2], [0.66, 1.5], [-0.66, 1.5]], [[-0.79, 0.88], [0.79, 0.88], [0.63, 1.44], [-0.63, 1.44]]], av), G2], [pan(flanc, fl(1)), G1], [pan(flanc, fl(-1)), G1],
      [new THREE.BoxGeometry(1.4, 0.03, 1.8), CL, [0, 1.5, 0.5]], [new THREE.BoxGeometry(1.7, 0.04, 0.6), G2, [0, 0.96, 1.5]], [new THREE.BoxGeometry(2, 0.04, 4), G2, [0, 0.3, 0.2]]];
    cabine.add(new THREE.Mesh(fusion(P), mat('piCab', () => new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, fog: false }))));
    /* les sièges : de vrais dossiers, appuie-têtes sur leurs deux tiges, une surpiqûre claire. En se retournant, on les a sous le nez (Hugo : « des patates grises ») */
    const D0 = 0x46505F, D1 = 0x3A4350, FIL = 0x8794A8, TIGE = 0xA9B3C2, pose = (g, x, y, z, inc = -0.2) => g.rotateX(inc).translate(x, y, z), tete = (x, y, z, l = 0.27, h = 0.17) => [[pose(RB(l, h, 0.1, 0.042, 6), x, y, z), D0], [pose(RB(l * 0.8, 0.004, 0.102, 0.002, 1), x, y - h * 0.22, z), FIL], ...[-1, 1].map(k => [pose(new THREE.CylinderGeometry(0.0075, 0.0075, 0.12, 12), x + k * l * 0.24, y - h * 0.5 - 0.03, z - 0.018), TIGE])];
    const dos = (x, y, z, l, h) => [[pose(RB(l, h, 0.13, 0.055, 6), x, y, z), D1], [pose(RB(l * 0.6, h * 0.9, 0.142, 0.05, 6), x, y - 0.01, z), D0], ...[-1, 1].map(k => [pose(RB(0.004, h * 0.82, 0.146, 0.002, 1), x + k * l * 0.3, y - 0.01, z), FIL])];
    cabine.add(new THREE.Mesh(fusion([...dos(0.4, 0.68, 0.46, 0.5, 0.62), ...tete(0.4, 1.105, 0.55), ...dos(-0.44, 0.62, 1.12, 0.62, 0.6), ...dos(0.44, 0.62, 1.12, 0.62, 0.6), ...tete(-0.44, 0.985, 1.2, 0.25, 0.14), ...tete(0.44, 0.985, 1.2, 0.25, 0.14)]), mat('piSiege', () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, envMapIntensity: 0.6 }))));
  }
  /* ---------- le capot : bombé, deux nervures ---------- */
  {
    const g = geo('piCapot', () => { const q = new THREE.PlaneGeometry(1.62, 1.0, 40, 16).rotateX(-Math.PI / 2), A = q.attributes.position; for (let i = 0; i < A.count; i++) { const x = A.getX(i), u = 0.5 - A.getZ(i), n = Math.abs(x) / 0.81, ner = Math.exp(-(((Math.abs(x) - 0.46 + u * 0.1) / 0.05) ** 2)) * 0.012; A.setXYZ(i, x * (1 - 0.1 * u * u), 0.93 - 0.05 * u - 0.1 * u * u - 0.075 * n ** 3 + ner, -1.0 - u); } q.computeVertexNormals(); return q; });
    const m = new THREE.Mesh(g, peinture(0xF4F6FA)); m.receiveShadow = false; cabine.add(m);
  }
  /* ---------- la planche de bord ---------- */
  const mou = mat('piMou', () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.86, envMapIntensity: 0.45 })), lisse = mat('piLisse', () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.42, metalness: 0.05, envMapIntensity: 0.7 }));
  {
    const f = new THREE.Shape(); f.moveTo(1.12, 0.885); f.quadraticCurveTo(0.9, 0.925, 0.7, 0.925); f.quadraticCurveTo(0.585, 0.925, 0.572, 0.86); f.lineTo(0.545, 0.77); f.quadraticCurveTo(0.53, 0.73, 0.5, 0.7); f.lineTo(0.44, 0.42); f.lineTo(1.12, 0.42); f.closePath();
    const c = new THREE.ExtrudeGeometry(f, { depth: 1.84, bevelEnabled: false, curveSegments: 14 }).translate(0, 0, -0.92).rotateY(Math.PI / 2);   // le profil court de gauche à droite ; l'avant de la voiture est en -z
    avant.add(new THREE.Mesh(fusion([[c, (x, y) => (y > 0.9 ? 0x2B3440 : y > 0.74 ? 0x343E4C : 0x252C37)]]), mou));
    // un jonc clair, les aérateurs, l'écran du milieu
    avant.add(new THREE.Mesh(fusion([[RB(1.8, 0.012, 0.012, 0.005, 2), 0xB9C3D2, [0, 0.786, -0.545]], ...[-0.74, -0.02].flatMap(x => [[RB(0.2, 0.075, 0.03, 0.02), 0x1B222C, [x, 0.842, -0.562]], ...[-0.018, 0, 0.018].map(y => [RB(0.17, 0.006, 0.012, 0.003, 1), 0x6B7788, [x, 0.842 + y, -0.544]])])]), lisse));
    const e = new THREE.Group(); e.position.set(0.1, 0.985, -0.66); e.rotation.set(-0.16, -0.22, 0); avant.add(e); e.add(new THREE.Mesh(fusion([[RB(0.3, 0.17, 0.018, 0.012), 0x141A24]]), lisse)); const v = new THREE.Mesh(new THREE.PlaneGeometry(0.276, 0.146), mat('piEcran', () => { const t = new THREE.CanvasTexture(canvas(384, 204, (x, w, h) => { const g = x.createLinearGradient(0, 0, w, h); g.addColorStop(0, '#12306B'); g.addColorStop(1, '#0A1B3F'); x.fillStyle = g; x.fillRect(0, 0, w, h); x.strokeStyle = 'rgba(255,255,255,.2)'; x.lineWidth = 9; [[-10, 150, 400, 60], [120, -10, 190, 220], [250, -10, 300, 220]].forEach(q => { x.beginPath(); x.moveTo(q[0], q[1]); x.lineTo(q[2], q[3]); x.stroke(); }); x.strokeStyle = '#FF9A3D'; x.lineWidth = 11; x.lineCap = 'round'; x.lineJoin = 'round'; x.beginPath(); x.moveTo(172, 170); x.lineTo(146, 114); x.lineTo(272, 88); x.lineTo(262, 40); x.stroke(); x.fillStyle = '#fff'; x.beginPath(); x.arc(172, 170, 13, 0, 7); x.fill(); })); t.colorSpace = THREE.SRGBColorSpace; return new THREE.MeshBasicMaterial({ map: t, toneMapped: false }); })); v.position.z = 0.0105; e.add(v);
  }
  /* ---------- les compteurs : deux vrais cadrans, et la vitesse en grand au milieu ---------- */
  const W = 1024, H = 400, X0 = 196, X1 = W - 196, Y0 = 204, RC = 158, l = 0.36, h = l * H / W, bloc = new THREE.Group(); bloc.position.set(OEIL.x, 0.99, -0.7); bloc.rotation.x = -0.2; avant.add(bloc);
  bloc.add(new THREE.Mesh(fusion([[RB(l + 0.03, h + 0.03, 0.05, 0.024), 0x1A212C, [0, 0, -0.027]], [RB(l + 0.05, 0.02, 0.1, 0.009), 0x232B37, [0, h / 2 + 0.018, 0.012]]]), mou));
  let peintTout = null; const fond = canvas(W, H, (x, w, ht) => {
    const g = x.createLinearGradient(0, 0, 0, ht); g.addColorStop(0, '#0B1322'); g.addColorStop(1, '#121D33'); x.fillStyle = g; x.fillRect(0, 0, w, ht); x.textAlign = 'center'; x.textBaseline = 'middle';
    const cadran = (cx, max, pas, nom, petits, rouge) => { x.lineCap = 'butt'; for (let v = 0; v <= max + 1e-6; v += pas / petits) { const a = BAS + COURSE * v / max, gros = Math.abs(v / pas - Math.round(v / pas)) < 1e-6; x.strokeStyle = rouge && v >= rouge ? '#FF5A4A' : gros ? '#fff' : 'rgba(255,255,255,.45)'; x.lineWidth = gros ? 7 : 3.5; x.beginPath(); x.moveTo(cx + Math.cos(a) * RC, Y0 + Math.sin(a) * RC); x.lineTo(cx + Math.cos(a) * (RC - (gros ? 26 : 15)), Y0 + Math.sin(a) * (RC - (gros ? 26 : 15))); x.stroke(); if (gros) { x.fillStyle = rouge && v >= rouge ? '#FF8A7D' : '#E8EEF9'; x.font = '700 34px Barlow, Arial, sans-serif'; x.fillText(String(Math.round(v)), cx + Math.cos(a) * (RC - 50), Y0 + Math.sin(a) * (RC - 50) + 2); } } x.fillStyle = 'rgba(232,238,249,.72)'; x.font = '600 26px Barlow, Arial, sans-serif'; x.fillText(nom, cx, Y0 + 118); };
    cadran(X0, 6, 1, '× 1000', 2, 5); cadran(X1, 140, 20, 'km/h', 2); });
  const toile = canvas(W, H, x => x.drawImage(fond, 0, 0)), tex = new THREE.CanvasTexture(toile); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  const face = new THREE.Mesh(new THREE.PlaneGeometry(l, h), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false })); bloc.add(face);
  const u = l / W, aig = cx => { const g = new THREE.Group(); g.position.set((cx - W / 2) * u, (H / 2 - Y0) * u, 0.004); const m = new THREE.Mesh(geo('piAig', () => { const s = new THREE.Shape(); s.moveTo(-0.012, -0.0026); s.lineTo(RC * u * 0.86, -0.0008); s.lineTo(RC * u * 0.86, 0.0008); s.lineTo(-0.012, 0.0026); s.closePath(); return new THREE.ShapeGeometry(s); }), mat('piAigM', () => new THREE.MeshBasicMaterial({ color: 0xFF8A2A, toneMapped: false }))); const o = new THREE.Mesh(geo('piMoyeu', () => new THREE.CircleGeometry(0.0085, 24)), mat('piMoyeuM', () => new THREE.MeshBasicMaterial({ color: 0x2A3548, toneMapped: false }))); o.position.z = 0.001; g.add(m, o); bloc.add(g); return g; }, aT = aig(X0), aV = aig(X1);
  let vu = '', at = 0, av = 0;
  peintTout = (kmh, rap, fam, cale) => {
    const x = toile.getContext('2d'); x.drawImage(fond, 0, 0); x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#fff'; x.font = '700 156px Barlow, Arial, sans-serif'; x.fillText(String(kmh), W / 2, 168); x.fillStyle = 'rgba(232,238,249,.75)'; x.font = '600 34px Barlow, Arial, sans-serif'; x.fillText('km/h', W / 2, 252);
    x.fillStyle = '#24324C'; x.beginPath(); x.roundRect ? x.roundRect(W / 2 - 42, 290, 84, 78, 20) : x.rect(W / 2 - 42, 290, 84, 78); x.fill(); x.fillStyle = '#FFB36B'; x.font = '700 58px Barlow, Arial, sans-serif'; x.fillText(rap, W / 2, 332);
    const rond = (cx, c, t) => { x.strokeStyle = c; x.lineWidth = 7; x.beginPath(); x.arc(cx, 330, 25, 0, 7); x.stroke(); x.fillStyle = c; x.font = '700 38px Barlow, Arial, sans-serif'; x.fillText(t, cx, 333); }; if (fam) rond(W / 2 - 96, '#FF4B3E', '!'); if (cale) { x.strokeStyle = '#FFB020'; x.lineWidth = 7; x.lineJoin = 'round'; x.beginPath(); [[-30, -6], [-18, -6], [-18, -20], [14, -20], [14, -8], [26, -8], [26, 14], [14, 14], [8, 22], [-18, 22], [-18, 8], [-30, 8]].forEach(([a, b], i) => (i ? x.lineTo(W / 2 + 98 + a, 330 + b) : x.moveTo(W / 2 + 98 + a, 330 + b))); x.closePath(); x.stroke(); }
    tex.needsUpdate = true;
  };
  /* ---------- le volant ---------- */
  const colonne = new THREE.Group(); colonne.position.set(OEIL.x, 0.765, -0.42); colonne.rotation.x = -25 * DEG; avant.add(colonne); const roue = new THREE.Group(); colonne.add(roue);
  colonne.add(new THREE.Mesh(fusion([[new THREE.CylinderGeometry(0.045, 0.06, 0.16, 24).rotateX(Math.PI / 2), 0x222A35, [0, 0, -0.09]], ...[-1, 1].map(k => [new THREE.CapsuleGeometry(0.008, 0.11, 6, 12).rotateZ(Math.PI / 2), 0x3A4555, [k * 0.13, 0.012, -0.05]])]), lisse));
  const cercle = new THREE.Mesh(fusion([[new THREE.TorusGeometry(0.182, 0.0165, 18, 72), 0x1D242E], [new THREE.TorusGeometry(0.182, 0.0172, 18, 10, 0.26).rotateZ(Math.PI / 2 - 0.13), 0xFF8A2A], [RB(0.16, 0.105, 0.04, 0.019), 0x2A333F, [0, -0.004, 0.004]], ...[-1, 1].map(k => [RB(0.125, 0.034, 0.018, 0.008), 0x2A333F, [k * 0.125, 0.004, -0.004]]), [RB(0.04, 0.13, 0.018, 0.008), 0x2A333F, [0, -0.115, -0.004]], ...[-1, 1].map(k => [RB(0.036, 0.018, 0.006, 0.003, 2), 0x8D99AB, [k * 0.112, 0.006, 0.0075]])]), mat('piCuir', () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.62, envMapIntensity: 0.7 }))); roue.add(cercle);
  /* ---------- le rétroviseur du milieu : une vraie image, à l'envers comme dans un miroir ---------- */
  const rt = new THREE.WebGLRenderTarget(448, 136, { samples: 2, type: THREE.HalfFloatType }); rt.texture.colorSpace = THREE.NoColorSpace; const arriere = new THREE.PerspectiveCamera(15, 448 / 136, 0.3, 180);
  const mir = new THREE.Group(); mir.position.set(-0.185, 1.424, -0.56); mir.rotation.set(0.1, 0.12, 0); avant.add(mir);
  mir.add(new THREE.Mesh(fusion([[RB(0.232, 0.08, 0.024, 0.012), 0x1A212C, [0, 0, -0.013]], [new THREE.CylinderGeometry(0.008, 0.008, 0.1, 12), 0x1A212C, [0.02, 0.06, -0.02]]]), lisse));
  { const s = new THREE.Shape(), a = 0.108, b = 0.0325, r = 0.012; s.moveTo(-a + r, -b); s.lineTo(a - r, -b); s.quadraticCurveTo(a, -b, a, -b + r); s.lineTo(a, b - r); s.quadraticCurveTo(a, b, a - r, b); s.lineTo(-a + r, b); s.quadraticCurveTo(-a, b, -a, b - r); s.lineTo(-a, -b + r); s.quadraticCurveTo(-a, -b, -a + r, -b); const g = new THREE.ShapeGeometry(s, 8), P = g.attributes.position, U = g.attributes.uv; for (let i = 0; i < P.count; i++) U.setXY(i, 0.5 - P.getX(i) / (2 * a), 0.5 + P.getY(i) / (2 * b)); mir.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: rt.texture }))); }
  /* ---------- s'installer : le siège qui avance, les bras du conducteur, le rétro qu'on tourne ---------- */
  const regle = { siege: 0, x: 0, y: 0, vrai: false };   // siège : en mètres, vers l'arrière ; x, y : le rétro, en radians ; vrai : l'image part du miroir lui-même
  const bras = new THREE.Group(); bras.visible = false; cabine.add(bras); let membres = null;
  const EPAULE = 0.19, L1 = 0.36, L2 = 0.342, HAUT = V(OEIL.x, 0.715 + 0.196 * Math.cos(25 * DEG), -0.42 - 0.196 * Math.sin(25 * DEG)), _a = V(0, 0, 0), _b = V(0, 0, 0), _c = V(0, 0, 0), _d = V(0, 0, 0), HB = V(0, 1, 0);
  function membresDe() {
    const manche = mat('piManche', () => new THREE.MeshStandardMaterial({ color: 0xFF9A3D, roughness: 0.85 })), gant = mat('piGant', () => new THREE.MeshStandardMaterial({ color: 0xF7F8FB, roughness: 0.6 }));
    const main = () => new THREE.Mesh(geo('piMain', () => fusion([[RB(0.088, 0.034, 0.092, 0.016), 0xffffff, [0, 0, -0.052]], ...[-0.031, -0.0105, 0.0105, 0.031].map((x, i) => [new THREE.CapsuleGeometry(0.0108, 0.052, 6, 10).rotateX(Math.PI / 2), 0xffffff, [x, -0.012, -0.122 - (i === 1 || i === 2 ? 0.008 : 0)], [-0.5, 0, 0]])])), gant);
    /* la main fermée sur le volant : le dos de la main, les phalanges, le pouce posé sur la jante */
    const poing = k => new THREE.Mesh(geo('piPoing' + k, () => fusion([[RB(0.058, 0.082, 0.062, 0.024, 5), 0xffffff, [k * 0.008, 0, 0.016]], ...[-0.027, -0.009, 0.009, 0.027].map(y => [new THREE.CapsuleGeometry(0.0108, 0.03, 6, 10).rotateZ(Math.PI / 2), 0xffffff, [-k * 0.02, y, -0.012], [0, k * 0.5, 0]]), [new THREE.CapsuleGeometry(0.0125, 0.034, 6, 10), 0xffffff, [-k * 0.017, 0.032, 0.03], [0.25, 0, k * 0.45]]])), gant);
    return [-1, 1].map(k => { const g = new THREE.Group(), ferme = poing(k), c = (r0, r1) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r1, r0, 1, 18).translate(0, 0.5, 0), manche); g.add(m); return m; }, h = c(0.052, 0.046), v = c(0.045, 0.035), coude = new THREE.Mesh(new THREE.SphereGeometry(0.047, 16, 12), manche), poignet = new THREE.Mesh(new THREE.CylinderGeometry(0.037, 0.037, 0.03, 18), gant), m = main(), pouce = new THREE.Mesh(new THREE.CapsuleGeometry(0.0125, 0.04, 6, 10), gant); pouce.position.set(-k * 0.05, -0.004, -0.045); pouce.rotation.set(-1.1, 0, k * 0.5); m.add(pouce); g.add(coude, poignet, m, ferme); bras.add(g); return { k, h, v, coude, poignet, m, ferme }; });
  }
  /* deux bras tendus vers le haut du volant : trop loin, les mains restent en l'air ; trop près, les coudes se plient */
  function poseBras(tour = null) {
    if (!membres) membres = membresDe();
    for (const q of membres) {
      const E = _a.set(OEIL.x + q.k * EPAULE, 0.955, 0.18 + regle.siege), M = _b.copy(HAUT); M.x += q.k * 0.062; q.m.visible = tour === null; q.ferme.visible = tour !== null;
      // au volant : les mains à neuf heures et quart, elles l'accompagnent jusqu'à un demi-quart de tour, puis glissent sur la jante
      if (tour !== null) { const f = (q.k > 0 ? 0.1 : Math.PI - 0.1) + clamp(tour, -0.72, 0.72), c = 0.182 * Math.cos(f), h = 0.182 * Math.sin(f); q.ferme.position.set(OEIL.x + c, 0.715 + h * 0.906, -0.42 - h * 0.4226); q.ferme.rotation.set(-25 * DEG, 0, f - (q.k > 0 ? 0 : Math.PI)); M.set(OEIL.x + c * 1.04, q.ferme.position.y - 0.02, q.ferme.position.z + 0.07); } const d = _c.copy(M).sub(E), D = d.length(), l = Math.min(D, L1 + L2 - 0.004); d.normalize(); const Pq = _d.copy(E).addScaledVector(d, l);
      const a = (L1 * L1 - L2 * L2 + l * l) / (2 * l), h = Math.sqrt(Math.max(0, L1 * L1 - a * a)), C = V(E.x + d.x * a + q.k * h * 0.72, E.y + d.y * a - h * 0.69, E.z + d.z * a);
      const tend = (m, u, v2) => { const t = v2.clone().sub(u); m.position.copy(u); m.scale.set(1, t.length(), 1); m.quaternion.setFromUnitVectors(HB, t.normalize()); }; tend(q.h, E, C); tend(q.v, C, Pq); q.coude.position.copy(C); q.poignet.position.copy(Pq); q.poignet.quaternion.copy(q.v.quaternion); q.m.position.copy(Pq); q.m.rotation.set(D - l > 0.01 ? 0.12 : -0.42, 0, 0);
    }
  }
  let n = 0;
  return {
    cabine, avant, regle, image: rt.texture,
    bras(on, tour = null) { bras.visible = on; if (on) poseBras(tour); }, get tour() { return roue.rotation.z; },
    volant(a, tremble = 0) { roue.rotation.z = -a * 270 * DEG + tremble; },
    /* e : { kmh, tours, rap, fam, cale } ; les aiguilles suivent sans sauter */
    cadrans(e, dt) {
      const k = 1 - Math.exp(-dt * 14); at += ((e.cale ? 0 : e.tours) - at) * k; av += (Math.abs(e.kmh) - av) * k; aT.rotation.z = -(BAS + COURSE * clamp(at / 6000, 0, 1)); aV.rotation.z = -(BAS + COURSE * clamp(av / 140, 0, 1));
      const c = [Math.round(Math.abs(e.kmh)), e.rap, e.fam ? 1 : 0, e.cale ? 1 : 0].join(); if (c !== vu) { vu = c; peintTout(Math.round(Math.abs(e.kmh)), e.rap, e.fam, e.cale); }
    },
    /* l'image du rétroviseur, une image sur deux : ce qu'il y a derrière la voiture */
    miroir(r, s, avantDe, apresDe) {
      mir.rotation.set(0.1 + regle.y * 0.6, 0.12 - regle.x * 0.6, 0); if (n++ % 2) return; const brasOn = bras.visible; const au = r.shadowMap.autoUpdate, tm = r.toneMapping, ci = r.getRenderTarget(); avantDe(); r.shadowMap.autoUpdate = false; r.toneMapping = THREE.NoToneMapping;
      cabine.updateWorldMatrix(true, false); if (regle.vrai) { arriere.fov = 11.5; arriere.near = 0.12; cabine.visible = true; bras.visible = false; } else { arriere.fov = 15; arriere.near = 0.3; } arriere.updateProjectionMatrix(); arriere.position.set(regle.vrai ? -0.185 : -0.05, regle.vrai ? 1.374 : 1.2, regle.vrai ? -0.5 : 1.9).applyMatrix4(cabine.matrixWorld); arriere.quaternion.setFromRotationMatrix(cabine.matrixWorld).multiply(new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), Math.PI)); if (regle.vrai) { arriere.rotateY(0.088 - regle.x); arriere.rotateX(-0.082 + regle.y); } else arriere.rotateX(-0.03); arriere.updateMatrixWorld(); r.setRenderTarget(rt); r.clear(); r.render(s, arriere); r.setRenderTarget(ci); r.shadowMap.autoUpdate = au; r.toneMapping = tm; apresDe(); bras.visible = brasOn;
    }
  };
}
