/* Pare-Brise — la piste : là où l'on apprend à conduire. Un parking, une rue, une route, une côte ; notre voiture qui braque vraiment,
   ses rétroviseurs qui montrent vraiment ce qu'il y a derrière. Repère des leçons : x vers la droite, y vers l'avant ; ici, z = -y.
   La caméra ne zoome jamais : elle est calée une fois pour toute la manœuvre, ou elle suit la voiture à distance fixe. */
import * as THREE from 'three';
import * as K3 from './modeles.js';
import { V, lerp, clamp, rng, geo, mat, std, canvas, fusion, ciel, CIELS, vent } from './modeles.js';
import { AUTO, BRAQUE, roule } from './conduite-core.js';

const HT = 0.13;   // hauteur du trottoir
export function buildPiste(K) {
  const s = new THREE.Scene(); s.fog = new THREE.Fog(0xE6EFF5, 60, 240);
  const sky = ciel(300); s.add(sky); { const u = sky.userData.u; u.sunDir.value.set(-0.45, 0.55, 0.7).normalize(); u.top.value.set(CIELS.jour[0]); u.mid.value.set(CIELS.jour[1]); u.hor.value.set(0xE6EFF5); }
  s.add(new THREE.HemisphereLight(0xF2F6FF, 0xB9BFA6, 1.25));
  const sun = new THREE.DirectionalLight(0xFFF3E2, 2.9), SOL = V(-13, 32, 20); sun.castShadow = true; sun.shadow.mapSize.set(1536, 1536); sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.04; sun.shadow.radius = 2.5; sun.shadow.intensity = 0.78; Object.assign(sun.shadow.camera, { left: -17, right: 17, top: 19, bottom: -19, near: 4, far: 90 }); s.add(sun, sun.target);

  const T = new THREE.Group(); s.add(T);                                       // tout ce qui est posé sur le sol : il penche dans la côte
  let decor = new THREE.Group(); T.add(decor); let D = null, poses = [];
  const bitume = () => mat('piBitume', () => K3.solM(K3.grainT(), 1.7, { color: 0x77767A, roughness: 0.9 }, 0.62)), herbe = () => mat('piHerbe', () => K3.solM(K3.herbeT(), 4.8, { color: 0x9CCB6D, roughness: 1 }, 0.55)), dalle = () => mat('piDalle', () => K3.solM(K3.dallesT(), 2.4, { color: 0xD9D2C4, roughness: 0.92 }, 0.55));
  const peint = () => mat('piLigne', () => new THREE.MeshStandardMaterial({ color: 0xFAFAF5, roughness: 0.6 })), pierre = () => mat('piBord', () => std(0xE9E5DC, { roughness: 0.85, side: THREE.DoubleSide }));

  /* ---------- petites pièces ---------- */
  const propre = m => { m.userData.propre = true; m.receiveShadow = true; return m; };
  const plaque = (x0, y0, x1, y1, h, m) => { const o = propre(new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, y1 - y0).rotateX(-Math.PI / 2), m)); o.position.set((x0 + x1) / 2, h, -(y0 + y1) / 2); decor.add(o); return o; };
  const poly = (P, h, m) => { const f = new THREE.Shape(P.map(([x, y]) => new THREE.Vector2(x, y))), o = propre(new THREE.Mesh(new THREE.ShapeGeometry(f).rotateX(-Math.PI / 2), m)); o.position.y = h; decor.add(o); return o; };
  const L0 = [];
  const trait = (x0, y0, x1, y1, w = 0.12) => L0.push([(x0 + x1) / 2, (y0 + y1) / 2, w, Math.hypot(x1 - x0, y1 - y0), -Math.atan2(x1 - x0, y1 - y0)]);
  function semer(cle, fg, m, L, ombre = true) { if (!L.length) return; const o = new THREE.Object3D(), c = new THREE.Color(), im = new THREE.InstancedMesh(geo(cle, fg), m, L.length); L.forEach((q, i) => { o.position.set(q[0], q[1], q[2]); o.rotation.set(-T.rotation.x, q[6] || 0, 0); o.scale.set(q[3], q[4], q[5]); o.updateMatrix(); im.setMatrixAt(i, o.matrix); if (q[7] !== undefined) im.setColorAt(i, c.set(q[7])); }); im.castShadow = ombre; im.receiveShadow = true; im.computeBoundingSphere(); decor.add(im); }
  const traits = () => { semer('piTrait', () => new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), peint(), L0.map(([x, y, w, l, a]) => [x, 0.012, -y, w, 1, l, a]), false); L0.length = 0; };
  /* une bordure le long d'une ligne ; le trottoir est à droite du sens de la ligne */
  function bordure(P) {
    const pos = [], ix = [], n = P.length, W = 0.16; P.forEach((p, i) => { const a = P[Math.max(0, i - 1)], b = P[Math.min(n - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, nx = dy / l, ny = -dx / l; pos.push(p[0], 0, -p[1], p[0] + nx * 0.02, HT, -p[1] - ny * 0.02, p[0] + nx * W, HT, -p[1] - ny * W); if (i) { const k = i * 3; ix.push(k - 3, k, k - 2, k - 2, k, k + 1, k - 2, k + 1, k - 1, k - 1, k + 1, k + 2); } });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(ix); const q = g.toNonIndexed(); q.computeVertexNormals(); const m = propre(new THREE.Mesh(q, pierre())); m.castShadow = true; decor.add(m);
  }
  const arbres = L => { const r = rng(5), T0 = [0x79BC5C, 0x64AE5A, 0x8FC765, 0x57A25B], a = [[], []], t = [], o = []; L.forEach(([x, y, k = 1, h = 0]) => { a[(r() * 2) | 0].push([x, h + 1.3 + k * 0.9, -y, k, k, k, r() * 6, T0[(r() * 4) | 0]]); t.push([x, h + 0.9, -y, 0.9 + k * 0.25, 2.2, 0.9 + k * 0.25, r() * 6]); o.push([x, h + 0.03, -y, k * 1.7, 1, k * 1.7]); }); a.forEach((l, k) => semer('houppier' + k, () => K3.houppier(k), K3.feuillageM(), l)); semer('trunk', K3.tronc, K3.troncM(), t); semer('ombreG', K3.ombreGeo, K3.ombreMat(), o, false); };
  const maisons = L => [0, 1, 2].forEach(k => semer('maison' + k, () => K3.maisonG(k), K3.maisonM(), L.filter((_, i) => i % 3 === k).map(([x, y, a = 0, e = 0.85]) => [x, 0, -y, e, e, e, a])));
  const facades = L => { const g = {}; L.forEach(([x, y, a, st, b, e, c]) => { const k = [st, b, e].join(); (g[k] = g[k] || { t: [st, b, e], l: [] }).l.push([x, HT, -y, 1, 1, 1, a, c]); }); Object.values(g).forEach(({ t, l }) => { semer(`imm${t.join('')}`, () => K3.immeubleG(...t), K3.facadeM(), l); semer(`immD${t.join('')}`, () => K3.immeubleD(...t), K3.vc(), l.map(q => q.slice(0, 7)), false); }); };
  const haies = L => semer('haie', K3.haieG, K3.feuillageM(), L.map(([x, y, a = 0], i) => [x, 0.42, -y, 0.98, 0.95, 0.9, a, [0x69AE57, 0x5FA553, 0x74B65F][i % 3]]));
  const lampes = L => semer('lampad', K3.lampadaireG, K3.vcb(), L.map(([x, y, a = 0, h = 0]) => [x, h, -y, 0.8, 0.8, 0.8, a]));

  /* ---------- notre voiture ---------- */
  const moi = new THREE.Group(), caisse = K3.carMesh(0xF4F6FA, { ecole: true }); caisse.position.z = -1.4; moi.add(caisse); T.add(moi);
  const R = caisse.userData.wheels; R.forEach(w => { w.rotation.order = 'YXZ'; });
  /* l'habitacle, vu du siège : montants, lunette arrière, planche de bord ; il n'existe que dans cette vue */
  const cabine = new THREE.Group(); cabine.visible = false; moi.add(cabine); cabine.position.z = -1.4;
  {
    // chaque panneau est dessiné à plat, puis penché comme la vraie vitre : z (ou x) suit la hauteur
    const pan = (P, f) => { const q = new THREE.Shape(P[0].map(([a, b]) => new THREE.Vector2(a, b))); P.slice(1).forEach(h => q.holes.push(new THREE.Path(h.map(([a, b]) => new THREE.Vector2(a, b))))); const g = new THREE.ShapeGeometry(q), A = g.attributes.position; for (let i = 0; i < A.count; i++) A.setXYZ(i, ...f(A.getX(i), A.getY(i))); g.computeVertexNormals(); return g; };
    const G0 = 0x4B5563, G1 = 0x39424F, G2 = 0x2C343F, CL = 0xDADDE2, arr = (x, y) => [x, y, 1.78 - (y - 1) * 0.95], av = (x, y) => [x, y, -0.98 + (y - 0.95) * 1.2], fl = k => (z, y) => [k * (0.86 - (y - 0.9) * 0.36), y, z];
    const flanc = [[[-1.9, 0.2], [2.3, 0.2], [1.24, 1.5], [-0.32, 1.5]], [[-0.78, 0.98], [0.44, 0.98], [0.44, 1.41], [-0.3, 1.41]], [[0.55, 0.98], [1.42, 0.98], [1.12, 1.41], [0.55, 1.41]]];
    const P = [[pan([[[-0.95, 0.2], [0.95, 0.2], [0.66, 1.5], [-0.66, 1.5]], [[-0.66, 1.0], [0.66, 1.0], [0.52, 1.42], [-0.52, 1.42]]], arr), G0], [pan([[[-1, 0.2], [1, 0.2], [0.66, 1.5], [-0.66, 1.5]], [[-0.8, 0.95], [0.8, 0.95], [0.61, 1.43], [-0.61, 1.43]]], av), G1], [pan(flanc, fl(1)), G1], [pan(flanc, fl(-1)), G1],
      [new THREE.BoxGeometry(1.4, 0.03, 1.8), CL, [0, 1.5, 0.5]], [new THREE.BoxGeometry(1.7, 0.04, 0.6), G2, [0, 0.96, 1.5]], [new THREE.BoxGeometry(1.9, 0.3, 0.6), G2, [0, 0.78, -0.86]], [new THREE.BoxGeometry(2, 0.04, 4), G2, [0, 0.3, 0.2]],
      ...[-0.4, 0.4].flatMap(x => [[new THREE.CapsuleGeometry(0.07, 0.13, 8, 20).rotateZ(Math.PI / 2).scale(1, 1, 0.6), 0x647084, [x, 1.05, 1.12]], [new THREE.CapsuleGeometry(0.2, 0.36, 8, 24).rotateZ(Math.PI / 2).scale(1, 1, 0.35), G1, [x * 1.02, 0.78, 1.12]], [new THREE.BoxGeometry(0.8, 0.6, 0.12), G1, [x * 1.02, 0.46, 1.13]]]), [new THREE.CapsuleGeometry(0.08, 0.13, 8, 20).rotateZ(Math.PI / 2).scale(1, 1, 0.6), 0x647084, [0.4, 1.1, 0.42]], [new THREE.CapsuleGeometry(0.2, 0.12, 8, 24).rotateZ(Math.PI / 2).scale(1, 1, 0.4), G0, [0.4, 0.8, 0.42]], [new THREE.BoxGeometry(0.5, 0.6, 0.14), G0, [0.4, 0.5, 0.43]]];
    cabine.add(new THREE.Mesh(fusion(P), mat('piCab', () => new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, fog: false }))));
    const capot = new THREE.Mesh(geo('piCapot', () => new THREE.SphereGeometry(1, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2).scale(0.8, 0.16, 0.85)), K3.peinture(0xF4F6FA)); capot.position.set(0, 0.72, -1.34); cabine.add(capot);
  }

  /* ---------- ce qui aide : la trace des roues, la pose à atteindre, les repères, la place ---------- */
  const aides = new THREE.Group(); T.add(aides); const plat = (c, o = 1) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3, toneMapped: false });
  const NT = 34, trace = [-0.78, 0.78].map(l => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array((NT + 1) * 6), 3)); const ix = []; for (let i = 0; i < NT; i++) { const a = i * 2; ix.push(a, a + 2, a + 1, a + 1, a + 2, a + 3, a, a + 1, a + 2, a + 1, a + 3, a + 2); } g.setIndex(ix); const m = new THREE.Mesh(g, plat(0x1F6BFF, 0.85)); m.frustumCulled = false; m.renderOrder = 4; aides.add(m); return { m, l }; });
  const contour = (w, L, r, e) => { const f = (x, y, q) => { const p = new THREE.Shape(); p.moveTo(-x + q, -y); p.lineTo(x - q, -y); p.quadraticCurveTo(x, -y, x, -y + q); p.lineTo(x, y - q); p.quadraticCurveTo(x, y, x - q, y); p.lineTo(-x + q, y); p.quadraticCurveTo(-x, y, -x, y - q); p.lineTo(-x, -y + q); p.quadraticCurveTo(-x, -y, -x + q, -y); return p; }, S = f(w, L, r); S.holes.push(new THREE.Path(f(w - e, L - e, r - e * 0.6).getPoints(10))); return new THREE.ShapeGeometry(S, 10).rotateX(-Math.PI / 2); };
  const ghost = new THREE.Mesh(contour(0.98, 2.16, 0.42, 0.13), plat(0xFF8A2A, 0.95)); ghost.renderOrder = 4; ghost.visible = false; aides.add(ghost);
  const nez = new THREE.Mesh((() => { const f = new THREE.Shape(); f.moveTo(-0.34, 0); f.lineTo(0, 0.42); f.lineTo(0.34, 0); f.closePath(); return new THREE.ShapeGeometry(f).rotateX(-Math.PI / 2); })(), ghost.material); nez.position.set(0, 0, -1.35); ghost.add(nez);
  const bande = c => { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), plat(c)); m.renderOrder = 5; m.visible = false; return m; }, repSol = bande(0xFF8A2A), repAuto = bande(0xFF8A2A); aides.add(repSol); moi.add(repAuto);
  const cible = bande(0xFF8A2A); aides.add(cible);
  let placeM = null;
  const poser = (m, x0, y0, x1, y1, w) => { m.position.set((x0 + x1) / 2, 0.02, -(y0 + y1) / 2); m.scale.set(w, 1, Math.hypot(x1 - x0, y1 - y0)); m.rotation.y = -Math.atan2(x1 - x0, y1 - y0); };
  const lettreP = () => mat('piP', () => { const t = new THREE.CanvasTexture(canvas(256, 256, (x, w) => { x.fillStyle = '#fff'; x.font = '800 210px Barlow, Arial, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('P', w / 2, w / 2 + 12); })); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return new THREE.MeshBasicMaterial({ map: t, transparent: true, opacity: 0.95, depthWrite: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }); });

  /* ---------- les décors ---------- */
  const place = q => { const [A, , C] = q.poly, g = new THREE.Group(), f = new THREE.Shape(q.poly.map(([x, y]) => new THREE.Vector2(x, y))), m = new THREE.Mesh(new THREE.ShapeGeometry(f).rotateX(-Math.PI / 2), plat(0x2F7BFF, 0.62)); m.position.y = 0.016; m.renderOrder = 3; g.add(m); const p = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 1.7).rotateX(-Math.PI / 2), lettreP()); p.position.set((A[0] + C[0]) / 2, 0.022, -(A[1] + C[1]) / 2); p.renderOrder = 4; g.add(p); decor.add(g); placeM = g; };
  const DECORS = {
    parking(d) {
      plaque(-90, -90, 90, 120, -0.02, herbe()); plaque(d.haie ? d.haie - 0.5 : -8.4, -14, 8.6, 19, 0, bitume());
      d.lignes.forEach(l => trait(...l)); const h = []; for (let y = -13.4; y < 19; y += 1.55) { h.push([9.3, y, Math.PI / 2]); if (d.haie) h.push([d.haie - 1.1, y, Math.PI / 2]); else h.push([-9.1, y, Math.PI / 2]); } haies(h);
      const g = d.haie ? d.haie - 4 : -12; arbres([[12.4, 13.5, 1.5], [13.6, 5.2, 1.3], [12.8, -4.4, 1.5], [13.4, -11, 1.4], [g, 11, 1.4], [g - 1.4, 1.5, 1.5], [g, -8, 1.4], [-4.5, 24, 1.6], [7.5, 25, 1.5], [1.2, 29, 1.7], [17, 20, 1.8], [-15, 21, 1.8]]);
      lampes([[9.4, 8.6, Math.PI], [9.4, -7.4, Math.PI]]); maisons([[-11, 33, 0.2], [2, 38, 0], [15, 34, -0.2]]);
    },
    rue(d) {
      const D0 = d.trottoirs[0][0][0], G = d.trottoirs[1] ? d.trottoirs[1][0][0] : d.axe * 2 - D0;
      plaque(-90, -90, 90, 120, -0.03, herbe()); plaque(G, -60, D0, 90, 0, bitume()); plaque(D0, -60, D0 + 3, 90, HT, dalle()); plaque(G - 3, -60, G, 90, HT, dalle()); bordure([[D0, -60], [D0, 90]]); bordure([[G, 90], [G, -60]]);
      if (d.axe !== undefined) for (let y = -40; y < 80; y += 4.3) trait(d.axe, y, d.axe, y + 1.7, 0.11); d.trottoirs = [d.trottoirs[0], [[G, 90], [G, -60]]];
      const r = rng(9), A = [], L = [], M = [], Hh = []; for (let y = -30; y < 70; y += 9) { A.push([D0 + 1.3, y + 2, 0.95, HT], [G - 1.4, y + 6, 0.95, HT]); if ((y / 9 | 0) % 2) L.push([D0 + 0.7, y + 6.5, Math.PI, HT], [G - 0.7, y + 1, 0, HT]); M.push([D0 + 10 + r() * 1.5, y + 1, -Math.PI / 2 + (r() - 0.5) * 0.2, 0.8], [G - 10 - r() * 1.5, y + 3, Math.PI / 2 + (r() - 0.5) * 0.2, 0.8]); }
      for (let y = -30; y < 60; y += 1.55) Hh.push([D0 + 3.7, y, Math.PI / 2], [G - 3.7, y, Math.PI / 2]); arbres(A); lampes(L); maisons(M); haies(Hh);
    },
    carrefour(d) {
      const { x: X, y: Y, r } = d.coin, b = Y - r; plaque(-90, -90, 90, 120, -0.03, herbe()); plaque(X - 7, b - 7, X + 60, b + 0.01, 0, bitume()); plaque(X - 7, b, X, 90, 0, bitume());
      const B = d.trottoirs[0]; poly([...B, [X, 90], [X + 60, 90], [X + 60, b]].filter((p, i, a) => !i || p[0] !== a[i - 1][0] || p[1] !== a[i - 1][1]), HT, dalle()); const cg = []; for (let i = 0; i <= 14; i++) { const t = Math.PI / 2 * i / 14; cg.push([X + r - r * Math.sin(t), Y - r * Math.cos(t)]); } poly([...cg, [X, b]], 0.001, bitume());
      bordure(B); bordure([[X - 7, 90], [X - 7, b - 7 + 4], ...Array.from({ length: 9 }, (_, i) => { const t = Math.PI / 2 * i / 8; return [X - 7 + 4 - 4 * Math.cos(t), b - 7 + 4 - 4 * Math.sin(t)]; }), [X + 60, b - 7]]); poly([[X - 7, 90], [X - 7, b - 3], [X - 6.7, b - 4.5], [X - 5.8, b - 5.8], [X - 4.5, b - 6.7], [X - 3, b - 7], [X + 60, b - 7], [X + 60, b - 9.6], [X - 9.6, b - 9.6], [X - 9.6, 90]], HT, dalle());
      for (let y = Y + 6; y < 60; y += 4.3) trait(X - 3.5, y, X - 3.5, y + 1.7, 0.11); for (let x = X + r + 3; x < X + 50; x += 4.3) trait(x, b - 3.5, x + 1.7, b - 3.5, 0.11);
      arbres([[X + 7.5, Y + 6.5, 1.3, HT], [X + 13, Y + 3.2, 1.2, HT], [X + 5, Y + 14, 1.4, HT], [X - 11.6, 6, 1.4], [X - 12, -4, 1.4], [X + 4, b - 12, 1.4], [X + 13, b - 12.4, 1.5], [X + 18, Y + 8, 1.4, HT]]); maisons([[X + 13, Y + 14, -0.1, 0.85], [X - 17, 14, Math.PI / 2, 0.85], [X + 24, Y + 9, 0, 0.8], [X + 9, b - 19, Math.PI, 0.85]]); lampes([[X + 0.8, Y + 4.5, Math.PI, HT], [X + 9.4, b + 0.7, Math.PI / 2, HT]]);
    },
    /* une rue, puis une à droite, puis une à gauche */
    ville(d) {
      const X = 3.5, r = 5, B0 = d.rues.y - 3.5, B1 = B0 + 7, C0 = d.rues.x - 3.5, C1 = C0 + 7; plaque(-90, -90, 120, 150, -0.03, herbe());
      plaque(-X, -40, X, B1, 0, bitume()); plaque(-X, B0, C1, B1, 0, bitume()); plaque(C0, B0, C1, 110, 0, bitume());
      const arc = (cx, cy, a0, a1, n = 12) => Array.from({ length: n + 1 }, (_, i) => { const t = a0 + (a1 - a0) * i / n; return [cx + r * Math.cos(t), cy + r * Math.sin(t)]; }), q = Math.PI / 2;
      // quatre pâtés : bas droite, haut gauche (coin rond vers la 2e rue), extérieur gauche, extérieur droite
      const P1 = [[X, -40], ...arc(X + r, B0 - r, Math.PI, q), [C1, B0], [C1, -40]], P2 = [[-X, B1], [C0 - r, B1], ...arc(C0 - r, B1 + r, -q, 0), [C0, 110], [-X, 110]];
      bordure([[X, -40], ...arc(X + r, B0 - r, Math.PI, q), [C1 - r, B0], ...arc(C1 - r, B0 + r, -q, 0), [C1, 110]]); bordure([[C0, 110], ...arc(C0 - r, B1 + r, 0, -q), [-X + r, B1], ...arc(-X + r, B1 - r, q, Math.PI), [-X, -40]]);
      poly(P1, HT, dalle()); poly(P2, HT, dalle()); poly([[C1, -40], [C1, 110], [C1 + 9, 110], [C1 + 9, -40]], HT, dalle()); poly([[-X, -40], [-X - 9, -40], [-X - 9, 110], [-X, 110]], HT, dalle());
      poly([[C1, B0], [C1 - r, B0], ...arc(C1 - r, B0 + r, -q, 0)], HT + 0.001, dalle()); poly([[-X, B1], [-X + r, B1], ...arc(-X + r, B1 - r, q, Math.PI)], HT + 0.001, dalle()); poly([[X, B0], [X, B0 - r], ...arc(X + r, B0 - r, Math.PI, q)], 0.001, bitume()); poly([[C0, B1], [C0 - r, B1], ...arc(C0 - r, B1 + r, -q, 0)], 0.001, bitume());
      for (let y = -30; y < B0 - r - 1; y += 4.3) trait(0, y, 0, y + 1.7, 0.11); for (let x = X + r + 1; x < C0 - r - 1; x += 4.3) trait(x, B0 + 3.5, x + 1.7, B0 + 3.5, 0.11); for (let y = B1 + r + 1; y < 100; y += 4.3) trait(C0 + 3.5, y, C0 + 3.5, y + 1.7, 0.11);
      const A = [], F = []; for (const y of [-6, 3]) A.push([X + 1.5, y, 0.9, HT], [-X - 1.6, y + 3, 0.95, HT]); for (const x of [12, 20]) A.push([x, B0 - 1.5, 0.9, HT], [x - 3, B1 + 1.7, 0.95, HT]); for (const y of [B1 + 9, B1 + 18, B1 + 27]) A.push([C1 + 1.6, y, 0.95, HT], [C0 - 1.6, y + 3, 0.9, HT]); arbres(A);
      const TT = [['pierre', 4, 3], ['enduit', 4, 2], ['moderne', 4, 3]], CO = [0xFFF8EC, 0xF6E9D6, 0xFFFFFF, 0xFBE9DC], lar = K3.largeurDe(4); [-14, -14 + lar + 0.3, -14 + 2 * lar + 0.6].forEach((y, i) => F.push([-X - 3.4 - 5, y, Math.PI / 2, ...TT[i % 3], CO[i % 4]]));
      [0, 1, 2].forEach(i => F.push([C1 + 3.4 + 5, B1 + 4 + i * (lar + 0.3), -Math.PI / 2, ...TT[(i + 1) % 3], CO[(i + 2) % 4]])); facades(F);
      d.trottoirs = d.trottoirs.concat([[[C0, 110], ...arc(C0 - r, B1 + r, 0, -q), [-X + r, B1], ...arc(-X + r, B1 - r, q, Math.PI), [-X, -40]], [[C1 - r, B0], ...arc(C1 - r, B0 + r, -q, 0), [C1, 110]]]);
    },
    /* une route de campagne, longue, droite ; elle monte quand la leçon le demande */
    route(d) {
      const y1 = d.pente ? 60 : 640, r = rng(3); plaque(-90, -40, 90, y1 + 60, -0.03, herbe()); plaque(-3.9, -40, 3.9, y1 + 60, -0.006, mat('piRive', () => std(0xE4DCC8, { roughness: 0.95 }))); plaque(-3.5, -40, 3.5, y1 + 60, 0, bitume());
      for (let y = -36; y < y1 + 50; y += 6) trait(0, y, 0, y + 2.4, 0.12); trait(3.3, -40, 3.3, y1 + 60, 0.12); trait(-3.3, -40, -3.3, y1 + 60, 0.12);
      const A = [], M = []; for (let y = -20; y < y1 + 50; y += d.pente ? 9 : 13) { A.push([7.5 + r() * 9, y + r() * 5, 1.1 + r() * 0.8], [-8 - r() * 9, y + r() * 5, 1.1 + r() * 0.8]); if (!d.pente && r() < 0.3) M.push([(r() < 0.5 ? -1 : 1) * (19 + r() * 6), y, r() * 6, 0.9]); } arbres(d.pente ? A.filter(q => q[0] < 0) : A); maisons(M);
      if (d.poteau) { const g = new THREE.Group(); g.position.set(4.35, 0, -d.poteau); g.add(new THREE.Mesh(geo('piPoteau', () => fusion([[new THREE.CylinderGeometry(0.075, 0.09, 2.5, 16), 0xF4F5F2, [0, 1.25, 0]], ...[0.5, 1.15, 1.8].map(y => [new THREE.CylinderGeometry(0.094, 0.098, 0.3, 16), 0xE4572E, [0, y, 0]]), [new THREE.SphereGeometry(0.12, 16, 12), 0xE4572E, [0, 2.54, 0]]])), K3.vcb())); K3.shadowAll(g); decor.add(g); }
      if (d.zone) { const z = d.zone, m = new THREE.Mesh(new THREE.PlaneGeometry(3.1, z[1] - z[0]).rotateX(-Math.PI / 2), plat(0x2F7BFF, 0.62)); m.position.set(1.7, 0.016, -(z[0] + z[1]) / 2); m.renderOrder = 3; decor.add(m); placeM = m; }
    }
  };
  const plotG = () => geo('piPlot', () => fusion([[new THREE.CylinderGeometry(0.05, 0.17, 0.62, 20), 0xFF7A1A, [0, 0.35, 0]], [new THREE.CylinderGeometry(0.088, 0.112, 0.12, 20), 0xffffff, [0, 0.4, 0]], [new THREE.BoxGeometry(0.42, 0.04, 0.42), 0xFF7A1A, [0, 0.02, 0]]]));
  function vide() { T.remove(decor); decor.traverse(o => { if (o.isInstancedMesh) o.dispose(); else if (o.userData.propre) o.geometry.dispose(); if (o.userData.own) o.userData.own.forEach(m => m.dispose()); }); decor = new THREE.Group(); T.add(decor); placeM = null; poses = []; }

  /* ---------- la voiture bouge ---------- */
  let P = { x: 0, y: 0, a: 0 }, vol = 0, volVu = 0, tang = 0, vit = 0;
  const aFrein = { v: 0 }, met = (g, p) => { g.position.set(p.x, 0, -p.y); g.rotation.y = p.a; };

  /* ---------- les vues ---------- */
  const TILT = 57 * Math.PI / 180, essai = new THREE.PerspectiveCamera(30, 1, 0.1, 400), cam = { p: V(0, 10, 10), t: V(0, 0, 0), f: 30 }; let cle = '', calee = null, mode = 'haut', oeilY = null, net = true;
  const asp = () => (K.fenetre ? K.fenetre().asp : 0.84);
  /* vue de haut, calée une fois : toute la manœuvre tient dans l'image, voiture comprise */
  function cale(b) {
    const a = asp(), k = b.join() + a.toFixed(3); if (k === cle) return calee; cle = k; const f = 30, pts = []; for (const x of [b[0], b[2]]) for (const y of [b[1], b[3]]) pts.push(V(x, 0.4, -y)); let cx = (b[0] + b[2]) / 2, cy = (b[1] + b[3]) / 2, d = 20; essai.fov = f; essai.aspect = a; essai.updateProjectionMatrix();
    for (let i = 0; i < 40; i++) { essai.position.set(cx, Math.sin(TILT) * d, -cy + Math.cos(TILT) * d); essai.lookAt(cx, 0, -cy); essai.updateMatrixWorld(); const q = pts.map(p => p.clone().project(essai)), xs = q.map(p => p.x), ys = q.map(p => p.y), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys), w = Math.max((x1 - x0) / 2 / 0.97, (y1 - y0) / 2 / 0.86); cx += (x0 + x1) / 2 * d * 0.24 * a; cy += ((y0 + y1) / 2 + 0.07) * d * 0.28; d *= 1 + (w - 1) * 0.6; }
    return (calee = { p: V(cx, Math.sin(TILT) * d, -cy + Math.cos(TILT) * d), t: V(cx, 0, -cy), f });
  }
  const local = (x, y, z) => { const a = P.a, c = Math.cos(a), n = Math.sin(a); return V(P.x + x * c + z * n, y, -P.y + z * c - x * n); };   // un point de la voiture (repère de l'image : z vers l'arrière, depuis l'essieu arrière)
  const OEIL = [-0.36, 1.18, -1.4];
  const VUES = {
    haut() { const v = D && D.vue; if (Array.isArray(v)) { const q = cale(v), hors = (x, a, b) => (x < a ? x - a : x > b ? x - b : 0), dx = hors(P.x, v[0] + 1.4, v[2] - 1.4), dy = hors(P.y, v[1] + 2.4, v[3] - 1); return dx || dy ? { p: q.p.clone().add(V(dx, 0, -dy)), t: q.t.clone().add(V(dx, 0, -dy)), f: q.f } : q; }   // il s'éloigne : la vue le suit, sans changer d'échelle
      const e = 21 * Math.max(1, 0.8 / asp()); return { p: V(P.x + 1.6, Math.sin(TILT) * e, -P.y - 3 + Math.cos(TILT) * e), t: V(P.x + 1.6, 0, -P.y - 3), f: 40 }; },
    /* derrière la voiture, un peu haut : on voit loin devant */
    route() { return { p: V(P.x - 1.1, 4.3, -P.y + 6.6), t: V(P.x - 0.5, 0.5, -P.y - 8), f: 46 }; },
    /* de côté : la pente se voit */
    cote() { const h = Math.sin(T.rotation.x) * (P.y + 1.5), z = -(P.y + 1.4) * Math.cos(T.rotation.x); return { p: V(P.x + 9.8, h + 2.5, z + 4.6), t: V(P.x, h + 0.85, z), f: 42 }; },
    /* de sa place : devant, ou par la lunette arrière ; on tourne la tête, on ne change pas de siège */
    bord() { const yaw = oeilY === null ? 0 : oeilY, recule = Math.cos(yaw) < 0, x = OEIL[0] + (recule ? 0.3 * -Math.cos(yaw) : 0), o = local(x, OEIL[1] + (recule ? 0.04 : 0), OEIL[2] + (recule ? 0.12 : 0)), a = P.a + yaw; return { p: o, t: V(o.x - Math.sin(a) * 6, o.y - (recule ? 0.05 : 0.36), o.z - Math.cos(a) * 6), f: recule ? 50 : 58 }; }
  };

  /* ---------- le rétroviseur : une vraie image, retournée comme dans un miroir ---------- */
  const rs = new THREE.Scene(), rc = new THREE.OrthographicCamera(0, 1, 1, 0, -10, 10), rt = new THREE.WebGLRenderTarget(420, 300, { samples: 2, type: THREE.HalfFloatType }), arr = new THREE.PerspectiveCamera(33, 1.4, 0.15, 160); rt.texture.colorSpace = THREE.NoColorSpace;
  rs.add(new THREE.HemisphereLight(0xffffff, 0x6D737C, 2.2)); { const l = new THREE.DirectionalLight(0xffffff, 1.6); l.position.set(-1, 2, 3); rs.add(l); }
  const forme = (w, h, r) => { const q = new THREE.Shape(), x = w / 2, y = h / 2; q.moveTo(-x + r, -y); q.lineTo(x - r * 1.3, -y); q.quadraticCurveTo(x, -y, x, -y + r * 1.3); q.lineTo(x * 0.98, y - r); q.quadraticCurveTo(x * 0.97, y, x * 0.97 - r, y); q.lineTo(-x + r * 0.7, y * 0.94); q.quadraticCurveTo(-x, y * 0.92, -x, y * 0.92 - r * 0.7); q.lineTo(-x, -y + r); q.quadraticCurveTo(-x, -y, -x + r, -y); return q; };
  const retro = new THREE.Group(), verreDe = sg => { const g = new THREE.ShapeGeometry(forme(1.4, 1, 0.26), 12), p = g.attributes.position, u = g.attributes.uv; for (let i = 0; i < p.count; i++) u.setXY(i, 0.5 - sg * p.getX(i) / 1.4, 0.5 + p.getY(i)); return g; }, VERRES = { d: verreDe(1), g: verreDe(-1) };   // le rétro gauche est le droit, retourné : son image, elle, reste celle d'un miroir
  const coque = new THREE.Mesh(new THREE.ShapeGeometry(forme(1.56, 1.16, 0.33), 12), new THREE.MeshBasicMaterial({ color: 0x1A2130, toneMapped: false })), glace = new THREE.Mesh(VERRES.d, new THREE.MeshBasicMaterial({ map: rt.texture, toneMapped: true })); coque.position.z = -0.1; retro.add(coque, glace); rs.add(retro);
  let rCote = null, rK = 0, rVu = 'd', nI = 0, neuf = true;
  function peintRetro(r, W, H, region, dt) {
    const but = rCote ? 1 : 0; rK += (but - rK) * (1 - Math.exp(-dt * 9)); if (Math.abs(but - rK) < 0.004) rK = but; if (rK <= 0) return; if (rCote) rVu = rCote; const sg = rVu === 'd' ? 1 : -1;
    if (nI++ % 2 === 0 || rK < 1 || neuf) {
      neuf = false;
      const m = caisse.visible, c = cabine.visible, a = aides.visible, au = r.shadowMap.autoUpdate, tm = r.toneMapping, ci = r.getRenderTarget(); caisse.visible = true; cabine.visible = false; aides.visible = false; repAuto.visible = false; r.shadowMap.autoUpdate = false; r.toneMapping = THREE.NoToneMapping;
      // légèrement ouvert vers l'extérieur et vers le bas : on voit son propre flanc, le sol, et ce qui arrive
      const o = local(sg * 1.06, 0.98, -2.05), y = P.a + Math.PI + sg * 0.21; arr.position.copy(o); arr.lookAt(o.x - Math.sin(y) * 6, 0.98 - 0.75, o.z - Math.cos(y) * 6); T.updateMatrixWorld(); if (T.rotation.x) arr.position.applyAxisAngle(V(1, 0, 0), T.rotation.x); arr.updateMatrixWorld(); r.setRenderTarget(rt); r.clear(); r.render(s, arr); r.setRenderTarget(ci); r.shadowMap.autoUpdate = au; r.toneMapping = tm;
      caisse.visible = m; cabine.visible = c; aides.visible = a; repAuto.visible = !!repAuto.userData.on;
    }
    const e = rK * rK * (3 - 2 * rK), l = Math.min(150, W * 0.35), k = l / 1.56, y = D && D.retroHaut ? H - region.top * H - 84 - k * 0.58 : H - (region.top + region.height) * H + 34 + k * 0.58; glace.geometry = VERRES[rVu]; rc.left = 0; rc.right = W; rc.top = H; rc.bottom = 0; rc.updateProjectionMatrix(); retro.position.set(sg > 0 ? W - 14 - l / 2 + (1 - e) * (l + 30) : 14 + l / 2 - (1 - e) * (l + 30), y, 0); retro.scale.set(k * sg, k, 1); glace.material.side = coque.material.side = THREE.DoubleSide; const ac = r.autoClear; r.autoClear = false; r.clearDepth(); r.render(rs, rc); r.autoClear = ac;
  }

  /* ---------- quelqu'un passe derrière ---------- */
  let passant = null;
  const ticks = new Set();
  const W2 = {
    scene: s, bloom: 0.18, get mode() { return mode; }, get pose() { return P; }, get vif() { return true; }, caisse,
    /* une leçon : son décor, sa voiture au départ */
    charger(L) {
      vide(); D = L.decor; cle = ''; T.rotation.x = D.pente ? Math.atan(D.pente) : 0; DECORS[D.genre](D); if (D.place) place(D.place); traits(); L.trottoirs = D.trottoirs || [];
      (D.autos || []).forEach(o => { const g = K3.carMesh(o.couleur, { type: o.type }); g.position.set(o.x, 0, -o.y); g.rotation.y = o.a; decor.add(g); }); semer('piPlot', plotG, K3.vcb(), (D.plots || []).map(([x, y]) => [x, 0, -y, 1, 1, 1]));
      W2.net(L.depart); W2.aide(null); W2.retro(null); mode = Array.isArray(D.vue) || D.vue === 'suit' ? 'haut' : D.vue; oeilY = null; net = true; if (passant) { T.remove(passant.g); passant = null; } return W2;
    },
    net(p) { P = { ...p }; vit = 0; volVu = vol; met(moi, P); },
    pose2(p, v, w) { P = p; vit = v; vol = w; },
    volant(v) { vol = v; }, freine(on) { aFrein.v = on ? 1 : 0; },
    vue(n) { mode = n; net = true; }, get base() { return !D ? 'haut' : Array.isArray(D.vue) || D.vue === 'suit' ? 'haut' : D.vue; },
    /* la tête : null devant ; un angle, positif vers la gauche */
    tete(a) { oeilY = a; }, get teteA() { return oeilY; },
    retro(c) { if (c !== rCote) neuf = true; rCote = c; },
    /* ce qu'on montre au sol : { trace: 1|-1 (sens), but: pose, repere: {d, sol:[x0,y0,x1,y1]}, arret: y } */
    aide(o) {
      const q = o || {}; trace.forEach(t => { t.m.visible = !!q.trace; }); W2._trace = q.trace || 0; ghost.visible = !!q.but; if (q.but) { const m = AUTO.av / 2 - AUTO.ar / 2; ghost.position.set(q.but.x - Math.sin(q.but.a) * m, 0.024, -(q.but.y + Math.cos(q.but.a) * m)); ghost.rotation.y = q.but.a; }
      const r = q.repere; repSol.visible = !!r; repAuto.visible = !!r; repAuto.userData.on = !!r; if (r) { poser(repSol, ...r.sol, 0.17); repAuto.position.set(AUTO.dl + 0.36, 0.03, -r.d); repAuto.scale.set(0.72, 1, 0.17); } cible.visible = false;
    },
    /* là où l'avant s'arrêtera si on garde ce frein */
    arret(y) { cible.visible = y !== null; if (y !== null) poser(cible, 0.35, y, 3.1, y, 0.24); },
    place(on) { if (placeM) placeM.visible = on; },
    pieton(de, a, ms) { if (passant) T.remove(passant.g); const g = K3.personMesh({ haut: 0xFFB020, bas: 0x2B3445 }); T.add(g); passant = { g, de, a, t: 0, d: ms / 1000 }; g.rotation.y = Math.atan2(a[0] - de[0], -(a[1] - de[1])) + Math.PI; g.position.set(de[0], 0, -de[1]); return passant; },
    get passant() { return passant && passant.t < passant.d ? { x: passant.g.position.x, y: -passant.g.position.z } : null; },
    onTick(f) { ticks.add(f); return () => ticks.delete(f); },
    enter() { net = true; }, pickables: () => [], anchors: () => [],
    apres(dt, r, w, h, region) { peintRetro(r, w, h, region, dt); },
    fond(x, y) { return V(x, 0.02, -y).applyAxisAngle(V(1, 0, 0), T.rotation.x); },
    update(dt, t) {
      vent.value = t; K3.defile.value = 0; for (const f of ticks) f(dt); if (!D) return;
      met(moi, P); volVu += (vol - volVu) * (1 - Math.exp(-dt * 16)); R[0].rotation.y = R[1].rotation.y = -volVu * BRAQUE; R.forEach(w => { w.rotation.x -= vit * dt / 0.35; });
      tang += (clamp(-aFrein.v * Math.min(1, Math.abs(vit) * 0.5) * 0.02, -0.03, 0.03) - tang) * (1 - Math.exp(-dt * 8)); caisse.rotation.x = tang; caisse.userData.tail.emissiveIntensity = aFrein.v ? 1.6 : 0.25;
      const dedans = mode === 'bord'; caisse.visible = !dedans; cabine.visible = dedans;
      if (W2._trace) { const sg = W2._trace; trace.forEach(({ m, l }) => { const A = m.geometry.attributes.position; for (let i = 0; i <= NT; i++) { const d = sg * i / NT * 7.2, q = roule(P, vol, d), av = sg > 0 ? AUTO.emp + 0.35 : -0.35, w = 0.085 * (1 - 0.35 * i / NT), cx = q.x - Math.sin(q.a) * av, cy = q.y + Math.cos(q.a) * av, c = Math.cos(q.a), n = Math.sin(q.a); A.setXYZ(i * 2, cx + c * (l - w), 0.02, -(cy + n * (l - w))); A.setXYZ(i * 2 + 1, cx + c * (l + w), 0.02, -(cy + n * (l + w))); } A.needsUpdate = true; }); }
      if (passant) { const q = passant; q.t += dt; const u = Math.min(1, q.t / q.d), x = lerp(q.de[0], q.a[0], u), y = lerp(q.de[1], q.a[1], u), d = Math.hypot(x - q.g.position.x, y + q.g.position.z); q.g.position.set(x, 0, -y); if (u < 1) K3.animWalk(q.g, d); else if (q.t > q.d + 0.1) { T.remove(q.g); passant = null; } }
      const v = VUES[mode](), C = K.camera(), k = net || mode !== 'haut' ? 1 : 1 - Math.exp(-dt * 6); net = false; cam.p.lerp(v.p, k); cam.t.lerp(v.t, k); cam.f = v.f; C.position.copy(cam.p); C.lookAt(cam.t); if (T.rotation.x && dedans) { C.position.applyAxisAngle(V(1, 0, 0), T.rotation.x); C.rotateX(T.rotation.x); } K.setFov(cam.f, true);
      const ce = Array.isArray(D.vue) && calee ? calee.t : W2.fond(P.x, P.y); sun.target.position.set(Math.round(ce.x), ce.y, Math.round(ce.z)); sun.position.copy(sun.target.position).add(SOL); sky.position.set(C.position.x, 0, C.position.z);
    }
  };
  W2.reflets = tex => { s.environment = tex; s.environmentIntensity = 0.6; };
  return W2;
}
