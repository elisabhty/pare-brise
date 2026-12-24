/* Pare-Brise — le parcours en 3D.
   Une route qui serpente dans un paysage qui change (ville, campagne, forêt, montagne, neige) : une borne kilométrique par cours,
   verte quand il est vu, bleue quand on y est. Plot conduit son cabriolet ; quand un cours est terminé, il roule jusqu'à la borne
   suivante, et la route parcourue s'allume. L'accueil le montre de face, l'onglet Cours survole la route. */
import * as THREE from 'three';
import * as K3 from './modeles.js';
import { V, lerp, clamp, rng, geo, mat, std, canvas, fusion, ciel, CIELS, vent } from './modeles.js';
import { creerPlot } from './plot3d.js';

const PAS = 14, LARG = 5.2;                    // écart entre deux bornes (m), largeur de la route
const lisse = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const angle = a => Math.atan2(Math.sin(a), Math.cos(a));

export function buildMonde(K) {
  const s = new THREE.Scene(); s.fog = new THREE.Fog(0xE6EFF5, 46, 175);
  const sky = ciel(300); s.add(sky); sky.userData.u.sunDir.value.set(0.5, 0.55, 0.7).normalize(); sky.userData.u.top.value.set(CIELS.jour[0]); sky.userData.u.mid.value.set(CIELS.jour[1]); sky.userData.u.hor.value.set(0xE6EFF5);
  const hemi = new THREE.HemisphereLight(0xF2F6FF, 0xB9C39A, 1.25); s.add(hemi);
  const sun = new THREE.DirectionalLight(0xFFF0DA, 2.9); sun.castShadow = true; sun.shadow.mapSize.set(1536, 1536); sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.04; sun.shadow.radius = 2.5; sun.shadow.intensity = 0.8;
  /* la lumière de l'heure qu'il est : matin doux, plein jour, fin d'après-midi dorée, nuit claire avec les phares */
  const HEURES = {
    matin: { h: 0x8FC4F2, m: 0xC9E3F6, z: 0xFCEBD6, c: 0xFFE9CF, i: 2.5, he: 0xF6F2FF, hs: 0xC7C39F, hi: 1.2, sol: [26, 22, 18], f: 0xF4ECE2, e: 0.6, n: 0xFFF6EC },
    jour: { h: CIELS.jour[0], m: CIELS.jour[1], z: 0xE6EFF5, c: 0xFFF0DA, i: 2.9, he: 0xF2F6FF, hs: 0xB9C39A, hi: 1.25, sol: [16, 34, 22], f: 0xE6EFF5, e: 0.6, n: 0xFFFFFF },
    soir: { h: 0x5F9BEE, m: 0xBFD4F4, z: 0xFFD9AE, c: 0xFFD9A6, i: 2.8, he: 0xEAF0FF, hs: 0xB4AC98, hi: 1.2, sol: [28, 19, 16], f: 0xF3E2D2, e: 0.58, n: 0xFFEBDA },
    nuit: { h: 0x14265E, m: 0x2C4A96, z: 0x5B7AC2, c: 0xAFC4FF, i: 1.15, he: 0x8FA8F0, hs: 0x39466E, hi: 1.05, sol: [-14, 30, 20], f: 0x47639F, e: 0.4, n: 0x6E86C8 }
  };
  const SOLH = V(16, 34, 22); let heureN = '';
  Object.assign(sun.shadow.camera, { left: -22, right: 22, top: 22, bottom: -22, near: 4, far: 110 }); s.add(sun, sun.target);

  let monde = new THREE.Group(), grB = new THREE.Group(); s.add(monde, grB);
  let etapes = [], N = 0, courbe = null, LONG = 1, aS = [], pos = 0, but = 0, ligne = null, lots = [], etiq = [];
  const voiture = K3.cabrioMesh(0x0A66FF), plot = creerPlot({ ombrePortee: false }), chassis = new THREE.Group(); chassis.add(voiture); s.add(chassis);
  { const [x, y, z] = voiture.userData.siege; plot.g.scale.setScalar(1.24); plot.g.position.set(x, y - 0.56, z); plot.g.rotation.y = Math.PI; plot.conduit(true); chassis.add(plot.g); }

  const phares = new THREE.Group(); for (const x of [-0.62, 0.62]) { const l = new THREE.SpotLight(0xFFE9B8, 60, 26, 0.5, 0.9, 1.6); l.position.set(x, 0.7, -1.9); l.target.position.set(x * 1.6, 0, -12); phares.add(l, l.target); } phares.visible = false; chassis.add(phares);

  /* ---------- le tracé ---------- */
  const dessus = [];                                                  // hauteur de la route à chaque borne
  function trace(n) {
    const r = rng(11), pts = []; let x = 0; dessus.length = 0;
    for (let i = -3; i <= n + 3; i++) { const k = i * 0.8; x = 8.4 * Math.sin(k) + 4 * Math.sin(k * 0.43 + 1); const y = 1.6 * Math.sin(i * 0.55) + 0.9 * Math.sin(i * 0.23 + 2) + r() * 0.3; dessus.push(y); pts.push(V(x, y, -i * PAS)); }
    courbe = new THREE.CatmullRomCurve3(pts, false, 'centripetal'); courbe.arcLengthDivisions = pts.length * 24; LONG = courbe.getLength();
    // l'abscisse de chaque borne le long de la courbe
    const L = courbe.getLengths(); aS = []; for (let i = 0; i < n; i++) aS.push(L[Math.round((i + 3) / (pts.length - 1) * courbe.arcLengthDivisions)]);
    const d0 = 40; aS.d0 = d0;
  }
  const P0 = V(0, 0, 0), T0 = V(0, 0, 0);
  const at = (d, o = P0) => courbe.getPointAt(clamp(d / LONG, 0, 1), o), tan = (d, o = T0) => courbe.getTangentAt(clamp(d / LONG, 0, 1), o);
  /* distance au tracé : la route avance surtout vers -z, une recherche locale suffit */
  let echant = [];
  function proche(x, z) { let i = clamp(Math.round((-z + 3 * PAS) / PAS * 6), 0, echant.length - 1), b = 1e9, q = echant[i]; for (let j = Math.max(0, i - 16); j <= Math.min(echant.length - 1, i + 16); j++) { const e = echant[j], d = (e.x - x) ** 2 + (e.z - z) ** 2; if (d < b) { b = d; q = e; } } return [Math.sqrt(b), q]; }
  const bosse = (x, z) => 2.6 * Math.sin(x * 0.055 + 1) * Math.cos(z * 0.041) + 1.7 * Math.sin(x * 0.11 + z * 0.07);
  const biomeA = z => etapes[clamp(Math.round(-z / PAS), 0, N - 1)] || {};
  function hauteur(x, z) { const [d, q] = proche(x, z), k = lisse(5, 20, d), b = biomeA(z).biome; return q.y - 0.05 + k * (bosse(x, z) * (b === 'ville' ? 0.15 : 1) + (b === 'montagne' || b === 'neige' ? lisse(14, 60, d) * 14 : lisse(26, 80, d) * 4)); }

  /* ---------- le paysage ---------- */
  function semer(cle, fg, m, L, ombre = true, ou = monde) {
    if (!L.length) return; const T = 70, gr = new Map(); L.forEach(q => { const k = Math.floor(-q[2] / T); if (!gr.has(k)) gr.set(k, []); gr.get(k).push(q); });
    const o = new THREE.Object3D(), c = new THREE.Color();
    gr.forEach((l, k) => { const im = new THREE.InstancedMesh(geo(cle, fg), m, l.length); l.forEach((q, i) => { o.position.set(q[0], q[1], q[2]); o.rotation.set(0, q[6] || 0, 0); o.scale.set(q[3], q[4], q[5]); o.updateMatrix(); im.setMatrixAt(i, o.matrix); if (q[7] !== undefined) im.setColorAt(i, c.set(q[7])); }); im.castShadow = ombre; im.receiveShadow = true; im.computeBoundingSphere(); ou.add(im); lots.push([im, k * T, (k + 1) * T]); });
  }
  const SOLS = { ville: 0xC9C3B4, campagne: 0x9ACB6B, foret: 0x7DB768, montagne: 0x9DBF86, neige: 0xF1F6FB, village: 0xA6CF76, nuit: 0x9ACB6B };
  function batir() {
    ligne = null; s.remove(monde); monde.traverse(o => { if (o.isMesh && !o.isInstancedMesh && o.userData.propre) o.geometry.dispose(); if (o.isInstancedMesh) o.dispose(); }); monde = new THREE.Group(); s.add(monde); lots = [];
    trace(N); echant = []; const ne = (N + 6) * 6; for (let i = 0; i <= ne; i++) { const p = courbe.getPoint(i / ne); echant.push(p.clone()); }
    /* terrain : il épouse la route (des bandes de part et d'autre), puis s'en éloigne en collines */
    const OFF = [3, 4.4, 6, 8.5, 12, 17, 24, 34, 48, 76], cols = [...OFF.slice().reverse().map(o => -o), ...OFF], ns = Math.round((N + 6) * PAS / 2.4), pv = [], C = [], ix = [], c1 = new THREE.Color(), c2 = new THREE.Color(), nn = cols.length;
    for (let j = 0; j <= ns; j++) {
      const u = j / ns, q = courbe.getPoint(u), t = courbe.getTangent(u), l = Math.hypot(t.x, t.z) || 1, nx = -t.z / l, nz = t.x / l;
      for (const o of cols) {
        const a = Math.min(Math.abs(o), 11) * Math.sign(o), r = o - a, x = q.x + nx * a + r, z = q.z + nz * a, y = Math.abs(o) <= 4.5 ? q.y - 0.03 : hauteur(x, z); pv.push(x, y, z);
        const zi = -z / PAS, A = biomeA(-Math.floor(zi) * PAS).biome, B = biomeA(-Math.ceil(zi) * PAS).biome; c1.set(SOLS[A] || SOLS.campagne).lerp(c2.set(SOLS[B] || SOLS.campagne), lisse(0.3, 0.7, zi - Math.floor(zi))); const k = 0.94 + 0.09 * Math.sin(x * 0.4 + z * 0.13) * Math.cos(z * 0.31) + clamp(y * 0.006, -0.06, 0.1); C.push(c1.r * k, c1.g * k, c1.b * k);
      }
      if (j < ns) for (let i = 0; i < nn - 1; i++) { const a = j * nn + i, b = a + 1, c = a + nn, d = c + 1; ix.push(a, b, c, b, d, c); }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pv, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(ix); g.computeVertexNormals();
    if (g.attributes.normal.getY(nn >> 1) < 0) { for (let i = 0; i < ix.length; i += 3) { const t = ix[i]; ix[i] = ix[i + 1]; ix[i + 1] = t; } g.setIndex(ix); g.computeVertexNormals(); }
    const sol = new THREE.Mesh(g, mat('mondeSol', () => K3.solM(K3.herbeT(), 4.8, { vertexColors: true, roughness: 1 }, 0.55))); sol.receiveShadow = true; sol.userData.propre = true; monde.add(sol);
    /* la route : ruban, rives, tirets */
    monde.add(ruban(0, LONG, LARG + 0.7, 0.012, mat('mondeRive', () => std(0xEFE7D6, { roughness: 0.95 })))); monde.add(ruban(0, LONG, LARG, 0.03, mat('mondeRoute', () => K3.solM(K3.grainT(), 1.6, { color: 0x6E6C6A, roughness: 0.88 }, 0.7))));
    const tir = []; for (let d = 2; d < LONG; d += 3.4) { at(d); tan(d); tir.push([P0.x, P0.y + 0.045, P0.z, 1, 1, 1, Math.atan2(-T0.x, -T0.z)]); } semer('mTiret', () => new THREE.PlaneGeometry(0.17, 1.6).rotateX(-Math.PI / 2), mat('mTiretM', () => new THREE.MeshStandardMaterial({ color: 0xFAFAF5, roughness: 0.6 })), tir, false);
    peupler(); bornes(); majLigne(true);
  }
  function ruban(d0, d1, w, dy, m) {
    const n = Math.max(2, Math.round((d1 - d0) / 1.1)), v = [], ix = [], nr = []; for (let i = 0; i <= n; i++) { const d = lerp(d0, d1, i / n); at(d); tan(d); const l = Math.hypot(T0.x, T0.z) || 1, nxx = -T0.z / l, nz = T0.x / l; for (const k of [-1, 1]) { v.push(P0.x + nxx * k * w / 2, P0.y + dy, P0.z + nz * k * w / 2); nr.push(0, 1, 0); } if (i < n) { const a = i * 2; ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nr, 3)); g.setIndex(ix);
    { const a = V(v[0], v[1], v[2]), b = V(v[3], v[4], v[5]).sub(a), c = V(v[6], v[7], v[8]).sub(a); if (b.cross(c).y < 0) { for (let i = 0; i < ix.length; i += 3) { const t = ix[i]; ix[i] = ix[i + 1]; ix[i + 1] = t; } g.setIndex(ix); } }
    const o = new THREE.Mesh(g, m); o.receiveShadow = true; o.userData.propre = true; return o;
  }
  function peupler() {
    const r = rng(77), arb = [[], []], tr = [], sap = [], bui = [], mais = [[], [], []], fac = {}, det = {}, bot = [], roc = [], lam = [], lampe = [], om = [], fle = [];
    const V1 = [0x79BC5C, 0x64AE5A, 0x8FC765, 0x57A25B], pose = (x, z) => hauteur(x, z);
    const libre = (x, z, m) => proche(x, z)[0] > m;
    const arbre = (x, z, k, teinte) => { const y = pose(x, z); arb[(r() * 2) | 0].push([x, y + 1.3 + k * 0.9, z, k, k, k, r() * 6, teinte ?? V1[(r() * 4) | 0]]); tr.push([x, y + 0.9, z, 0.9 + k * 0.25, 2.2, 0.9 + k * 0.25, r() * 6]); om.push([x, y + 0.06, z, k * 1.7, 1, k * 1.7]); };
    const sapin = (x, z, h, t) => { const y = pose(x, z), w = h * 0.27; sap.push([x, y + h / 2 * 0.86, z, w, h, w, r() * 6, t]); om.push([x, y + 0.06, z, w * 1.8, 1, w * 1.8]); };
    const cote = (i, off) => { const d = aS[0] + (i + 0.5) * (LONG / (N + 6)); void d; const q = echant[clamp(Math.round((i + 3) * 6 + off * 6), 0, echant.length - 1)], q2 = echant[clamp(Math.round((i + 3) * 6 + off * 6) + 1, 0, echant.length - 1)]; const tx = q2.x - q.x, tz = q2.z - q.z, l = Math.hypot(tx, tz) || 1; return { x: q.x, y: q.y, z: q.z, nx: -tz / l, nz: tx / l, a: Math.atan2(tx, tz) }; };
    for (let i = -2; i < N + 2; i++) {
      const b = (etapes[clamp(i, 0, N - 1)] || {}).biome || 'campagne';
      // côté caméra (droite), rien de haut : on voit toujours la route, la borne et Plot
      for (const sd of [-1, 1]) {
        if (b === 'ville' && sd < 0) {
          for (let k = 0; k < 1; k++) { const q = cote(i, 0), e = 8.0; const T = [['pierre', 4, 3, 3], ['enduit', 4, 2, 3], ['moderne', 4, 3, 3]][(r() * 3) | 0], x = q.x + q.nx * sd * e, z = q.z + q.nz * sd * e; if (!libre(x + q.nx * sd * 4, z + q.nz * sd * 4, 7)) continue; const key = T.join(); (fac[key] = fac[key] || { T, L: [] }).L.push([x, q.y - 0.05, z, 0.62, 0.62, 0.98, Math.atan2(-q.nz * -sd, q.nx * -sd), [0xFFF8EC, 0xF6E9D6, 0xFFFFFF, 0xFBE9DC][(r() * 4) | 0]]); }
          const q = cote(i, 0.25), x = q.x + q.nx * sd * 4.1, z = q.z + q.nz * sd * 4.1; if (r() < 0.75) arbre(x, z, 0.9); else { lam.push([x, q.y, z, 0.62, 0.62, 0.62, Math.atan2(-q.nz * sd, q.nx * sd)]); }
        } else if (b === 'village' || b === 'ville') {
          const q = cote(i, r() * 0.6 - 0.3), e = sd > 0 ? 13.5 + r() * 3 : 9 + r() * 3, x = q.x + q.nx * sd * e, z = q.z + q.nz * sd * e; if (libre(x, z, 7.5)) mais[(r() * 3) | 0].push([x, pose(x, z) - 0.05, z, 0.72, 0.72, 0.72, Math.atan2(-q.nz * -sd, q.nx * -sd) + (r() - 0.5) * 0.4]);
          for (let k = 0; k < 3; k++) { const x2 = q.x + sd * (13 + r() * 28), z2 = q.z + (r() - 0.5) * PAS; if (libre(x2, z2, 6)) arbre(x2, z2, 1.1 + r() * 0.7); }
        } else if (b === 'foret') { for (let k = 0; k < 9; k++) { const x = echant[clamp((i + 3) * 6, 0, echant.length - 1)].x + sd * (6 + Math.pow(r(), 0.8) * 48), z = -i * PAS + (r() - 0.5) * PAS; if (!libre(x, z, 4.6)) continue; if (sd > 0 && Math.abs(x - echant[clamp((i + 3) * 6, 0, echant.length - 1)].x) < 11) { if (r() < 0.5) sapin(x, z, 2 + r() * 1.2, 0x5AA86E); continue; } if (r() < 0.62) sapin(x, z, 4 + r() * 4.5, [0x4C9A66, 0x3F8B5C, 0x5AA86E][(r() * 3) | 0]); else arbre(x, z, 1.2 + r() * 0.9); } }
        else if (b === 'montagne' || b === 'neige') { const n = b === 'neige'; for (let k = 0; k < 5; k++) { const x = echant[clamp((i + 3) * 6, 0, echant.length - 1)].x + sd * (6 + r() * 46), z = -i * PAS + (r() - 0.5) * PAS; if (libre(x, z, 4.8)) sapin(x, z, sd > 0 ? 2.4 + r() * 1.4 : 3.6 + r() * 4, n ? 0xDDE9F1 : [0x4C9A66, 0x5AA86E][(r() * 2) | 0]); } for (let k = 0; k < 2; k++) { const x = echant[clamp((i + 3) * 6, 0, echant.length - 1)].x + sd * (7 + r() * 30), z = -i * PAS + (r() - 0.5) * PAS, w = 1 + r() * 2.6; if (libre(x, z, 5 + w * 0.5)) roc.push([x, pose(x, z) + w * 0.2, z, w, w * 0.9, w, r() * 6, n ? 0xE6EDF4 : [0xB2A99B, 0xC0B5A3][(r() * 2) | 0]]); } }
        else { for (let k = 0; k < 4; k++) { const x = echant[clamp((i + 3) * 6, 0, echant.length - 1)].x + sd * (6.5 + Math.pow(r(), 0.9) * 46), z = -i * PAS + (r() - 0.5) * PAS; if (libre(x, z, 5)) arbre(x, z, 1.1 + r() * 0.9); }
          if (r() < 0.55) { const x = echant[(i + 3) * 6].x + sd * (9 + r() * 12), z = -i * PAS + (r() - 0.5) * 12; if (libre(x, z, 5.5)) { bot.push([x, pose(x, z) + 0.62, z, 1, 1, 1, r() * 3]); om.push([x, pose(x, z) + 0.07, z, 2, 1, 2]); } }
          if (r() < 0.16) { const x = echant[(i + 3) * 6].x + sd * (17 + r() * 10), z = -i * PAS; if (libre(x, z, 9)) mais[(r() * 3) | 0].push([x, pose(x, z), z, 0.85, 0.85, 0.85, (sd > 0 ? Math.PI : 0) + (r() - 0.5)]); } }
        if (b !== 'ville' || sd > 0) for (let k = 0; k < 3; k++) { const q = cote(i, r() - 0.5), e = 3.7 + r() * 2.6, x = q.x + q.nx * sd * e, z = q.z + q.nz * sd * e, w = 0.34 + r() * 0.4; if (!libre(x, z, 3.5)) continue; if (b === 'neige') bui.push([x, pose(x, z) + 0.22 * w, z, w, w * 0.7, w, r() * 6, 0xEEF4F9]); else if (r() < 0.55) bui.push([x, pose(x, z) + 0.34 * w, z, w, w * 0.85, w, r() * 6, V1[(r() * 4) | 0]]); else for (let f = 0; f < 5; f++) { const x3 = x + (r() - 0.5) * 1.3, z3 = z + (r() - 0.5) * 1.3; if (libre(x3, z3, 3.2)) fle.push([x3, pose(x3, z3) + 0.02, z3, 1, 0.8 + r() * 0.5, 1, r() * 6, [0xFFD23F, 0xFF6B8A, 0xFFFFFF, 0x9C7BE8][(r() * 4) | 0]]); } }
      }
    }
    // ni arbre, ni lampadaire entre la caméra et la borne, là où finit une leçon (voir POSE.borne) : un triangle dégagé par étape
    const tri = aS.map(d => { const A = at(d - halte).clone(), t = tan(d - halte), l = Math.hypot(t.x, t.z), tx = t.x / l, tz = t.z / l; at(d); const t2 = tan(d), l2 = Math.hypot(t2.x, t2.z), Bx = P0.x + t2.z / l2 * 3.95, Bz = P0.z - t2.x / l2 * 3.95, mx = (A.x + Bx) / 2 + tx * 1.2, mz = (A.z + Bz) / 2 + tz * 1.2; return [[A.x, A.z], [Bx, Bz], [mx + tx * 10 + tz * 4.2, mz + tz * 10 - tx * 4.2]]; });
    const degage = ([x, , z]) => !tri.some(T => { let dedans = true, sg = 0, dm = 1e9; for (let k = 0; k < 3; k++) { const [ax, az] = T[k], [bx, bz] = T[(k + 1) % 3], c = (bx - ax) * (z - az) - (bz - az) * (x - ax); if (sg && c * sg < 0) dedans = false; sg = sg || Math.sign(c); const u = clamp(((x - ax) * (bx - ax) + (z - az) * (bz - az)) / ((bx - ax) ** 2 + (bz - az) ** 2), 0, 1); dm = Math.min(dm, Math.hypot(x - ax - (bx - ax) * u, z - az - (bz - az) * u)); } return dedans || dm < 1.9; });
    for (const L of [arb[0], arb[1], tr, sap, bui, bot, roc, lam, om]) { const g = L.filter(degage); L.length = 0; L.push(...g); }
    arb.forEach((L, k) => semer('houppier' + k, () => K3.houppier(k), K3.feuillageM(), L)); semer('trunk', K3.tronc, K3.troncM(), tr); semer('pine', K3.sapinG, K3.sapinM(), sap); semer('buisson', K3.buissonG, K3.feuillageM(), bui);
    mais.forEach((L, k) => semer('maison' + k, () => K3.maisonG(k), K3.maisonM(), L)); Object.values(fac).forEach(({ T, L }) => { semer(`imm${T.join('')}`, () => K3.immeubleG(...T), K3.facadeM(), L); semer(`immD${T.join('')}`, () => K3.immeubleD(...T), K3.vc(), L.map(q => q.slice(0, 7)), false); });
    semer('botte', K3.botteG, K3.vc(), bot); semer('roche', K3.rocheG, mat('rockM', () => std(0xffffff, { vertexColors: true, roughness: 0.95 })), roc); semer('lampad', K3.lampadaireG, K3.vcb(), lam); void lampe; semer('ombreG', K3.ombreGeo, K3.ombreMat(), om, false);
    semer('fleur', () => fusion([[new THREE.IcosahedronGeometry(0.09, 0), 0xffffff, [0, 0.3, 0]], [new THREE.CylinderGeometry(0.012, 0.016, 0.28, 4), 0x9AA88A, [0, 0.14, 0]]]), K3.vc(), fle, false);
    // des nuages ronds, qui passent
    const nu = []; for (let i = 0; i < 14; i++) nu.push([(r() - 0.5) * 150, 26 + r() * 12, -i / 14 * N * PAS + 20, 5 + r() * 5, 2.6 + r() * 1.6, 4 + r() * 2, r() * 0.6, 0xffffff]);
    semer('nuage', K3.nuageG, mat('nuageM', () => new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: 1, emissive: 0xB9CCE4, emissiveIntensity: 0.5 })), nu, false);
    // les sommets, au loin, dans les étapes de montagne
    const pics = []; for (let i = 0; i < N; i++) { const b = etapes[i].biome; if (b === 'montagne' || b === 'neige') for (const sd of [-1, 1]) { const H = 26 + r() * 22; pics.push([sd * (52 + r() * 22), H / 2 - 2, -i * PAS + (r() - 0.5) * 12, H * 0.7, H, H * 0.7, r() * 3]); } } semer('picfalse', () => K3.picG(false), K3.vc(), pics, false);
  }

  /* ---------- les bornes kilométriques ---------- */
  const GRP = { fait: 0x22A862, cours: 0x0A66FF, todo: 0xAEBACB };
  let toucher = [], etatPlot = '', grande = -1;   // la borne qui vient de passer au vert garde sa taille
  function bornes() {
    lots = lots.filter(l => l[0].parent !== grB); grB.traverse(o => { if (o.isInstancedMesh) o.dispose(); if (o.userData.propre) { o.geometry.dispose(); if (o.material.map) o.material.map.dispose(); o.material.dispose(); } }); grB.clear();
    const corps = [], tete = { fait: [], cours: [], todo: [] }, coches = [], at6 = 6, cs = 160, tx = new THREE.CanvasTexture(canvas(at6 * cs, at6 * cs, (x, w) => { x.clearRect(0, 0, w, w); for (let i = 0; i < Math.min(36, N); i++) { const X = (i % at6) * cs, Y = Math.floor(i / at6) * cs; x.fillStyle = etapes[i].etat === 'todo' ? '#5C6980' : '#101B33'; x.font = '800 104px ui-rounded, "SF Pro Rounded", -apple-system, "Inter Variable", Arial, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(String(i + 1), X + cs / 2, Y + cs / 2 + 6, cs - 22); } })); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 4;
    const pv = [], uv = [], ix = []; toucher = []; etiq = [];
    for (let i = 0; i < N; i++) {
      at(aS[i]); tan(aS[i]); const l = Math.hypot(T0.x, T0.z), nx = -T0.z / l, nz = T0.x / l, sd = -1, x = P0.x + nx * sd * 3.95, z = P0.z + nz * sd * 3.95, y = P0.y - 0.02, a = Math.atan2(0.3, 0.95), e = etapes[i].etat, k = e === 'cours' || i === grande ? 2 : 1.65;
      const ang = a; corps.push([x, y, z, k, k, k, ang]); tete[e].push([x, y, z, k, k, k, ang]); if (e === 'fait') coches.push([x, y + 1.72 * k, z, k, k, k, ang]);
      for (const face of [0, Math.PI]) { const c = Math.cos(ang + face), q = Math.sin(ang + face), b = pv.length / 3, U = (i % at6) / at6, W1 = 1 - Math.floor(i / at6) / at6; for (const [px, py] of [[-0.33, 0.3], [0.33, 0.3], [0.33, 0.94], [-0.33, 0.94]]) { pv.push(x + (px * c + 0.162 * q) * k, y + py * k, z + (-px * q + 0.162 * c) * k); uv.push(U + (px + 0.33) / 0.66 / at6, W1 - (0.94 - py) / 0.64 / at6); } ix.push(b, b + 1, b + 2, b, b + 2, b + 3); }
      toucher.push({ i, p: V(x, y + 0.9 * k, z) }); etiq.push(V(x, y + (e === 'fait' ? 2.1 : 1.6) * k, z));
    }
    const forme = (h0, h1) => { const q = new THREE.Shape(), w = 0.42; if (h0 === 0) { q.moveTo(-w, 0); q.lineTo(w, 0); q.lineTo(w, h1); q.lineTo(-w, h1); } else { q.moveTo(-w, h0); q.lineTo(w, h0); q.lineTo(w, h0 + 0.06); q.absarc(0, h0 + 0.06, w, 0, Math.PI, false); q.lineTo(-w, h0); } return new THREE.ExtrudeGeometry(q, { depth: 0.24, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 3, curveSegments: 20 }).translate(0, 0, -0.12); };
    semer('borneC', () => fusion([[forme(0, 0.96), 0xFBFAF6]]), K3.vcb(), corps, true, grB);
    Object.entries(tete).forEach(([e, L]) => { semer('borneT', () => fusion([[forme(1.02, 0), 0xffffff]]), mat('borneTM' + e, () => new THREE.MeshStandardMaterial({ color: GRP[e], roughness: 0.32 })), L, true, grB); });
    semer('borneV', () => fusion([[new THREE.CylinderGeometry(0.27, 0.27, 0.1, 30).rotateX(Math.PI / 2), 0x22A862], [new THREE.TorusGeometry(0.27, 0.035, 10, 36), 0xffffff], [new THREE.BoxGeometry(0.07, 0.17, 0.05), 0xffffff, [-0.075, -0.035, 0.05], [0, 0, 0.75]], [new THREE.BoxGeometry(0.07, 0.29, 0.05), 0xffffff, [0.05, 0.01, 0.05], [0, 0, -0.68]], [new THREE.BoxGeometry(0.07, 0.17, 0.05), 0xffffff, [0.075, -0.035, -0.05], [0, 0, -0.75]], [new THREE.BoxGeometry(0.07, 0.29, 0.05), 0xffffff, [-0.05, 0.01, -0.05], [0, 0, 0.68]]]), K3.vcb(), coches, true, grB);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pv, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: tx, transparent: true, depthWrite: false })); m.userData.propre = true; grB.add(m);
  }
  /* la route parcourue s'allume, jusque sous les roues de Plot */
  const ligM = new THREE.MeshStandardMaterial({ color: 0x2F7DFF, emissive: 0x0A5BFF, emissiveIntensity: 0.55, roughness: 0.4 }); let ligD = -1;
  function majLigne(net) { if (!net && Math.abs(pos - ligD) < 0.5) return; ligD = pos; if (ligne) { monde.remove(ligne); ligne.geometry.dispose(); } if (pos < 4) { ligne = null; return; } ligne = ruban(0.5, Math.max(1.5, pos), 0.42, 0.052, ligM); monde.add(ligne); }

  /* ---------- la caméra ---------- */
  let mode = 'face', glis = 0, vglis = 0, orb = 0, vorb = 0, tire = false, centre = -1, mel = 1, de = null, dv = 0, cap = null, halte = 4.4;
  const cam = { p: V(0, 4, 8), t: V(0, 1, 0), f: 40 };
  /* fenêtre basse et large (petit iPhone, grand texte) : de l'autre côté de la voiture, la borne ne bouche pas l'image */
  const evase = () => !!K.fenetre && K.fenetre().asp > 0.85;
  const POSE = {
    // de face, de trois quarts : le visage de Plot, sa voiture, la borne où il en est, et la route parcourue derrière lui
    face() { if (evase()) { at(pos); return POSE.large(); } return POSE.trois(); },
    trois() { at(pos); const c = Math.atan2(-tan(pos).x, -T0.z), a = c + Math.PI + 0.42 + orb, r = 7.4, o = P0.clone(); return { p: V(o.x + Math.sin(a) * r, o.y + 2.35, o.z + Math.cos(a) * r), t: V(o.x + Math.sin(c + 1.2) * 0.35, o.y + 1.12, o.z + Math.cos(c + 1.2) * 0.35), f: Math.min(40, 2 * Math.atan(0.24 / Math.max(0.3, K.fenetre ? K.fenetre().asp : 0.7)) * 180 / Math.PI) }; },   // une fenêtre large se resserre : la borne ne passe pas devant
    // une fenêtre basse et large (le planning) : de l'autre côté de la voiture, la borne ne passe pas devant
    large() { const q = POSE.trois(), c = Math.atan2(-T0.x, -T0.z), a = c + Math.PI - 0.5 + orb, r = 6.6, o = P0; q.p.set(o.x + Math.sin(a) * r, o.y + 1.9, o.z + Math.cos(a) * r); q.t.set(o.x, o.y + 1.15, o.z); q.f = 34; return q; },
    // première rencontre : plus près, à hauteur de phares, dans une fenêtre haute
    salut() { const q = POSE.trois(), c = Math.atan2(-T0.x, -T0.z), a = c + Math.PI + 0.36 + orb, r = 6.3, o = P0; q.p.set(o.x + Math.sin(a) * r, o.y + 1.75, o.z + Math.cos(a) * r); q.t.set(o.x + Math.sin(c + 1.2) * 0.2, o.y + 1.3, o.z + Math.cos(c + 1.2) * 0.2); q.f = 46; return q; },
    // la fin d'une leçon : la voiture et la borne du cours, l'une à côté de l'autre
    borne() { const i = Math.max(0, aS.findIndex(s => Math.abs(s - halte - but) < 0.01)), B = (toucher[i] || { p: P0 }).p, O = at(but).clone(); tan(but); const l = Math.hypot(T0.x, T0.z), tx = T0.x / l, tz = T0.z / l, m = V((O.x + B.x) / 2 + tx * 1.2, O.y + 1.2, (O.z + B.z) / 2 + tz * 1.2), h = evase() ? 0.86 : 1; return { p: V(m.x + (tx * 10 + tz * 4.2) * h, O.y + 2.5, m.z + (tz * 10 - tx * 4.2) * h), t: m, f: 40 }; },
    // en survol : la route file vers l'horizon, borne après borne ; on glisse pour la parcourir
    // vue de haut, plein écran : la route monte vers l'horizon comme sur une carte, et la borne au centre garde la même place
    survol() { const d = clamp(pos + glis, 6, LONG - 12), B = at(d + 1.5).clone(), r = 1.03; const x = B.x * 0.86 - 0.9; return { p: V(x, B.y + 19.5 * r, B.z + 16.5 * r), t: V(x, B.y + 0.6, B.z - 5.4), f: 46 }; },
    // au départ : la caméra passe derrière la voiture et regarde la route
    depart() { const A = at(pos - 7).clone(), B = at(pos + 8).clone(); return { p: V(A.x, A.y + 2.9, A.z), t: V(B.x, B.y + 1.35, B.z), f: 54 }; }
  };
  const W = {
    scene: s, bloom: 0.2, plot, get mode() { return mode; }, get vif() { return tire || mel < 1 || Math.abs(vglis) > 0.002 || dv > 0.01 || Math.abs(orb) > 0.02; }, auBord: null,
    /* list : [{ etat: 'fait' | 'cours' | 'todo', biome }] ; idx : où l'on en est ; depuis : d'où la voiture part (elle roulera jusqu'à idx) */
    charger(list, idx, depuis = idx) {
      const paysage = list.length === etapes.length && list.every((e, i) => e.biome === etapes[i].biome), etats = paysage && list.every((e, i) => e.etat === etapes[i].etat);
      if (!etats) { etapes = list.map(e => ({ ...e })); N = etapes.length; if (paysage) bornes(); else batir(); }
      but = aS[clamp(idx, 0, N - 1)] - halte; pos = depuis === idx ? but : aS[clamp(depuis, 0, N - 1)] - halte; dv = 0; cap = null; majLigne(true); return W;
    },
    get pret() { return N > 0; }, get enRoute() { return Math.abs(but - pos) > 0.05; },
    enter() {},
    vue(n, ms = 1100) { if (n !== mode) { de = { p: cam.p.clone(), t: cam.t.clone(), f: cam.f }; mel = 0; mode = n; glis = 0; orb = 0; centre = -1; if (!ms) { mel = 1; return Promise.resolve(); } return K.tween(ms, e => { mel = e; }, K.ease.io); } return Promise.resolve(); },
    net(n) { mode = n; mel = 1; glis = 0; orb = 0; centre = -1; },
    tire(on) { tire = on; }, glisse(px) { vglis = -px * 0.052; glis += vglis; }, tourne(px) { vorb = -px * 0.006; orb = clamp(orb + vorb, -1.5, 1.5); },
    /* centrer une borne, et dire laquelle est au centre */
    versBorne(i) { const g0 = glis, g1 = aS[clamp(i, 0, N - 1)] - 1.5 - pos; vglis = 0; return K.tween(clamp(Math.abs(g1 - g0) * 26, 260, 1100), e => { glis = lerp(g0, g1, e); }, K.ease.io); },
    recentre() { return K.tween(500, (e, k) => { glis *= 1 - k; }, K.ease.out); },
    /* il arrive de loin, s'arrête devant nous et salue */
    arriver(d = 24) { pos = Math.max(0.6, but - d); dv = 6; cap = null; majLigne(true); W.net('salut'); plot.humeur('joie'); const f = () => (Math.abs(but - pos) < 0.05 ? (plot.joue('coucou'), plot.humeur('content')) : setTimeout(f, 60)); f(); },
    /* ce que fait Plot à l'accueil, sans un mot : il attend et te salue ; il se repose, la journée est faite ; il dormait, il ouvre les yeux */
    humeur(n) {
      if (n === etatPlot) return; etatPlot = n; plot.repos(n === 'fait'); if (n === 'fait') { plot.humeur('joie'); return; }
      if (n === 'retour') { plot.humeur('dort'); return; } plot.humeur('neutre');
    },
    salue() { if (etatPlot === 'fait') return; if (etatPlot === 'retour') { plot.humeur('content'); plot.joue('surprise'); setTimeout(() => plot.joue('coucou'), 1150); return; } plot.joue('coucou'); },
    /* rouler jusqu'à une borne */
    async rouler(idx) { but = aS[clamp(idx, 0, N - 1)] - halte; plot.joue('joie'); return new Promise(r => { const f = () => (Math.abs(but - pos) < 0.05 ? r() : setTimeout(f, 60)); f(); }); },
    _va(i) { but = pos = aS[i] - halte; cap = null; majLigne(true); W.termine(i, true); },   // pour les contrôles
    /* la fin d'une leçon : il roule jusqu'à la borne du cours, elle passe au vert, il lève les bras */
    termine(i, net) {
      const fin = () => { etapes[i].etat = 'fait'; grande = i; bornes(); grande = -1; plot.joue('joie'); setTimeout(() => plot.joue('pouce'), 2200); };
      W.net('borne'); W.humeur('faire'); plot.humeur('content'); if (net) { pos = but; fin(); return Promise.resolve(); }
      pos = Math.max(0.6, but - 9); dv = 6; cap = null; majLigne(true);
      return new Promise(r => { const f = () => (Math.abs(but - pos) < 0.05 ? setTimeout(() => { fin(); r(); }, 180) : setTimeout(f, 60)); f(); });
    },
    async partir(ms = 1500) { W.net('depart'); const p0 = pos; await K.tween(ms, (e, k) => { pos = p0 + 16 * k * k; dv = 9 * k; }, x => x); pos = p0; dv = 0; },
    pickables: () => [], anchors: () => [],
    /* quelle borne est sous le doigt ? */
    borneA(x, y, proj) { let b = -1, bd = 46; toucher.forEach(q => { const s2 = proj(q.p); if (!s2) return; const d = Math.hypot(s2.x - x, s2.y - y); if (d < bd) { bd = d; b = q.i; } }); return b; },
    etiquette: i => etiq[i], position: () => pos,
    update(dt, t) {
      if (!N) return; vent.value = t; K3.defile.value = 0;
      const e = but - pos; if (Math.abs(e) > 0.02 && mode !== 'depart') { const vm = 11, a = 5, fr = Math.sqrt(2 * a * Math.abs(e)); dv = Math.min(dv + a * dt, vm, fr); pos += Math.sign(e) * Math.min(Math.abs(e), dv * dt); if (Math.abs(but - pos) <= 0.02) { pos = but; dv = 0; } } else if (mode !== 'depart') dv = 0;
      majLigne(); at(pos); tan(pos); const o = chassis.position.copy(P0); o.y += 0.03; const c = Math.atan2(-T0.x, -T0.z), pe = Math.atan2(T0.y, Math.hypot(T0.x, T0.z)); if (cap === null) cap = c; const dc = angle(c - cap); cap += dc * (1 - Math.exp(-dt * 10)); chassis.rotation.set(0, cap, 0); chassis.rotateX(pe); voiture.rotation.z = clamp(dc * 1.2, -0.06, 0.06); voiture.position.y = dv > 0.5 ? Math.sin(t * 17) * 0.006 : 0; plot.g.rotation.z = -voiture.rotation.z * 1.6;
      voiture.userData.wheels.forEach(w => { w.rotation.x -= dv * dt / 0.35; });
      plot.update(dt, t);
      // il se tourne vers nous quand on le regarde de face
      plot.g.rotation.y = Math.PI + (mode === 'large' || (mode === 'face' && evase()) ? -0.5 * mel : mode === 'face' || mode === 'salut' ? 0.42 * mel : 0);
      if (!tire) { glis += vglis; vglis *= Math.pow(0.02, dt); if (Math.abs(vglis) < 0.002) vglis = 0; if (mode === 'face') { orb *= Math.pow(0.12, dt); } } 
      if (mode === 'survol') { let n = 0, b = 1e9; for (let i = 0; i < N; i++) { const d = Math.abs(aS[i] - 1.5 - pos - glis); if (d < b) { b = d; n = i; } } if (!tire && Math.abs(vglis) < 0.04) { const c = aS[n] - 1.5 - pos; if (Math.abs(c - glis) > 0.01) glis += (c - glis) * (1 - Math.exp(-dt * 7)); vglis = 0; } if (W.auBord && n !== centre) { centre = n; W.auBord(n); } }
      glis = clamp(glis, aS[0] - 3 - pos, aS[N - 1] - pos);
      const q = POSE[mode](), C = K.camera(), sw = V(Math.sin(t * 0.31) * 0.1, Math.sin(t * 0.43) * 0.05, 0);
      if (mel < 1 && de) { cam.p.copy(de.p).lerp(q.p, mel); cam.t.copy(de.t).lerp(q.t, mel); cam.f = lerp(de.f, q.f, mel); } else { const k = mode === 'survol' && !tire ? 1 - Math.exp(-dt * 9) : 1; cam.p.lerp(q.p, k); cam.t.lerp(q.t, k); cam.f = q.f; }
      C.position.copy(cam.p).add(sw); C.lookAt(cam.t); K.setFov(cam.f);
      const ce = mode === 'survol' ? cam.t : o; sun.target.position.set(Math.round(ce.x), ce.y, Math.round(ce.z)); sun.position.copy(sun.target.position).add(SOLH);
      const zc = -C.position.z; for (const l of lots) l[0].visible = l[2] > zc - 90 && l[1] < zc + 190;
      sky.position.set(C.position.x, 0, C.position.z);
    }
  };
  /* reflets : le ciel de jour, posé une fois */
  W.reflets = tex => { s.environment = tex; s.environmentIntensity = (HEURES[heureN] || HEURES.jour).e; };
  /* h : l'heure (0 à 24). On ne repeint que si le moment de la journée change. */
  W.heure = h => {
    const n = h >= 21 || h < 6.5 ? 'nuit' : h < 9.5 ? 'matin' : h >= 17.5 ? 'soir' : 'jour'; if (n === heureN) return n; heureN = n; const q = HEURES[n], u = sky.userData.u;
    u.top.value.set(q.h); u.mid.value.set(q.m); u.hor.value.set(q.z); u.cloudC.value.set(q.n); s.fog.color.set(q.f); sun.color.set(q.c); sun.intensity = q.i; hemi.color.set(q.he); hemi.groundColor.set(q.hs); hemi.intensity = q.hi; SOLH.set(...q.sol); s.environmentIntensity = q.e;
    if (u.sunDir) u.sunDir.value.copy(SOLH).normalize();
    const nuit = n === 'nuit'; if (voiture.userData.head) voiture.userData.head.emissiveIntensity = nuit ? 3 : n === 'soir' ? 1.2 : 0.25; phares.visible = nuit;
    return n;
  };
  return W;
}
