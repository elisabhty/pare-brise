/* Pare-Brise — le parcours en 3D.
   Une route qui serpente dans un paysage qui change (ville, campagne, forêt, montagne, neige) : une borne kilométrique par cours,
   verte quand il est vu, bleue quand on y est. Plot conduit son cabriolet ; quand un cours est terminé, il roule jusqu'à la borne
   suivante, et la route parcourue s'allume. L'accueil le montre de face, l'onglet Cours survole la route. */
import * as THREE from 'three';
import * as K3 from './modeles.js';
import { V, lerp, clamp, rng, geo, mat, std, canvas, fusion, ciel, CIELS, vent } from './modeles.js';
import { creerPlot } from './plot3d.js';
import { mergeGeometries as joint } from 'three/addons/utils/BufferGeometryUtils.js';

const PAS = 14, LARG = 5.4, VOIE = 1.32, MER = -1.3;   // écart entre deux bornes (m), largeur de la route, milieu de la voie de droite, niveau de la mer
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
  let etapes = [], N = 0, courbe = null, LONG = 1, aS = [], pos = 0, but = 0, ligne = null, lots = [];
  const voiture = K3.cabrioMesh(0x0A66FF), plot = creerPlot({ ombrePortee: false }), chassis = new THREE.Group(); chassis.add(voiture); s.add(chassis);
  { const [x, y, z] = voiture.userData.siege; plot.g.scale.setScalar(1.24); plot.g.position.set(x, y - 0.56, z); plot.g.rotation.y = Math.PI; plot.conduit(true); chassis.add(plot.g); }

  const phares = new THREE.Group(); for (const x of [-0.62, 0.62]) { const l = new THREE.SpotLight(0xFFE9B8, 60, 26, 0.5, 0.9, 1.6); l.position.set(x, 0.7, -1.9); l.target.position.set(x * 1.6, 0, -12); phares.add(l, l.target); } phares.visible = false; chassis.add(phares);

  /* ---------- le tracé ---------- */
  const dessus = [];                                                  // hauteur de la route à chaque borne
  function trace(n) {
    const r = rng(11), pts = []; let x = 0; dessus.length = 0;
    for (let i = -3; i <= n + 3; i++) { const k = i * 0.8; x = 8.4 * Math.sin(k) + 4 * Math.sin(k * 0.43 + 1); const pl = 1 - lisse(n - 8, n - 5, i) * (etapes[n - 1] && etapes[n - 1].biome === 'mer' ? 1 : 0), y = (1.6 * Math.sin(i * 0.55) + 0.9 * Math.sin(i * 0.23 + 2) + r() * 0.3) * pl; dessus.push(y); pts.push(V(x, y, -i * PAS)); }
    courbe = new THREE.CatmullRomCurve3(pts, false, 'centripetal'); courbe.arcLengthDivisions = pts.length * 24; LONG = courbe.getLength();
    // l'abscisse de chaque borne le long de la courbe
    const L = courbe.getLengths(); aS = []; for (let i = 0; i < n; i++) aS.push(L[Math.round((i + 3) / (pts.length - 1) * courbe.arcLengthDivisions)]);
    const d0 = 40; aS.d0 = d0;
  }
  const P0 = V(0, 0, 0), T0 = V(0, 0, 0);
  const at = (d, o = P0) => courbe.getPointAt(clamp(d / LONG, 0, 1), o), tan = (d, o = T0) => courbe.getTangentAt(clamp(d / LONG, 0, 1), o);
  /* un point à côté de la route : k mètres à droite (à gauche si c'est négatif) */
  const cote1 = (d, k, o = P0) => { at(d, o); tan(d); const l = Math.hypot(T0.x, T0.z) || 1; o.x -= T0.z / l * k; o.z += T0.x / l * k; return o; }, ou = () => cote1(pos, VOIE);
  /* distance au tracé : la route avance surtout vers -z, une recherche locale suffit */
  let echant = [];
  function proche(x, z) { let i = clamp(Math.round((-z + 3 * PAS) / PAS * 6), 0, echant.length - 1), b = 1e9, q = echant[i]; for (let j = Math.max(0, i - 16); j <= Math.min(echant.length - 1, i + 16); j++) { const e = echant[j], d = (e.x - x) ** 2 + (e.z - z) ** 2; if (d < b) { b = d; q = e; } } return [Math.sqrt(b), q]; }
  const bosse = (x, z) => 2.6 * Math.sin(x * 0.055 + 1) * Math.cos(z * 0.041) + 1.7 * Math.sin(x * 0.11 + z * 0.07);
  const biomeA = z => etapes[clamp(Math.round(-z / PAS), 0, N - 1)] || {};
  /* le bord de mer : de 0 à 1 le long de la route ; à droite, la plage descend sous l'eau */
  const merA = z => { const u = -z / PAS, i = Math.floor(u), f = u - i, m = k => ((etapes[clamp(k, 0, N - 1)] || {}).biome === 'mer' ? 1 : 0); return lerp(m(i), m(i + 1), lisse(0.1, 0.9, f)); };
  function hauteur(x, z) { const w = merA(z), h = colline(x, z); if (!w) return h; const [d, q] = proche(x, z); return x > q.x ? lerp(h, q.y - 0.05 - lisse(6.2, 14.5, d) * 3.6, w) : Math.max(h, lerp(h, MER + 0.5, w)); }   // côté terre, le sol reste au-dessus de l'eau : pas de flaque dans les creux
  function colline(x, z) { const [d, q] = proche(x, z), k = lisse(5, 20, d), b = biomeA(z).biome; return q.y - 0.05 + k * (bosse(x, z) * (b === 'ville' ? 0.15 : 1) + (b === 'montagne' || b === 'neige' ? lisse(14, 60, d) * 14 : lisse(26, 80, d) * 4)); }

  /* ---------- le paysage ---------- */
  function semer(cle, fg, m, L, ombre = true, ou = monde) {
    if (!L.length) return; const T = 42, gr = new Map(); L.forEach(q => { const k = Math.floor(-q[2] / T); if (!gr.has(k)) gr.set(k, []); gr.get(k).push(q); });
    const o = new THREE.Object3D(), c = new THREE.Color();
    gr.forEach((l, k) => { const im = new THREE.InstancedMesh(geo(cle, fg), m, l.length); l.forEach((q, i) => { o.position.set(q[0], q[1], q[2]); o.rotation.set(0, q[6] || 0, 0); o.scale.set(q[3], q[4], q[5]); o.updateMatrix(); im.setMatrixAt(i, o.matrix); if (q[7] !== undefined) im.setColorAt(i, c.set(q[7])); }); im.castShadow = ombre; im.receiveShadow = true; im.computeBoundingSphere(); ou.add(im); lots.push([im, k * T, (k + 1) * T]); });
  }
  const PAVE = 0xDDD6C8, SABLE = 0xF3DDAE, sol = (b, o) => (b === 'ville' ? (o < 0 ? (o >= -12 ? PAVE : SOLS.village) : o <= 4.4 ? PAVE : SOLS.village) : b === 'mer' ? (o > 4.4 ? SABLE : SOLS.campagne) : SOLS[b] || SOLS.campagne);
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
        const zi = -z / PAS, A = biomeA(-Math.floor(zi) * PAS).biome, B = biomeA(-Math.ceil(zi) * PAS).biome; c1.set(sol(A, o)).lerp(c2.set(sol(B, o)), lisse(0.3, 0.7, zi - Math.floor(zi))); const k = 0.94 + 0.09 * Math.sin(x * 0.4 + z * 0.13) * Math.cos(z * 0.31) + clamp(y * 0.006, -0.06, 0.1); C.push(c1.r * k, c1.g * k, c1.b * k);
      }
      if (j < ns) for (let i = 0; i < nn - 1; i++) { const a = j * nn + i, b = a + 1, c = a + nn, d = c + 1; ix.push(a, b, c, b, d, c); }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pv, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(ix); g.computeVertexNormals();
    if (g.attributes.normal.getY(nn >> 1) < 0) { for (let i = 0; i < ix.length; i += 3) { const t = ix[i]; ix[i] = ix[i + 1]; ix[i + 1] = t; } g.setIndex(ix); g.computeVertexNormals(); }
    const herbe = new THREE.Mesh(g, mat('mondeSol', () => K3.solM(K3.herbeT(), 4.8, { vertexColors: true, roughness: 1 }, 0.55))); herbe.receiveShadow = true; herbe.userData.propre = true; monde.add(herbe);
    /* la route : ruban, rives, tirets */
    monde.add(ruban(0, LONG, LARG + 0.7, 0.012, mat('mondeRive', () => std(0xEFE7D6, { roughness: 0.95 })))); monde.add(ruban(0, LONG, LARG, 0.03, mat('mondeRoute', () => K3.solM(K3.grainT(), 1.6, { color: 0x6E6C6A, roughness: 0.88 }, 0.7))));
    const tir = []; for (let d = 2; d < LONG; d += 3.4) { at(d); tan(d); tir.push([P0.x, P0.y + 0.045, P0.z, 1, 1, 1, Math.atan2(-T0.x, -T0.z)]); } semer('mTiret', () => new THREE.PlaneGeometry(0.17, 1.6).rotateX(-Math.PI / 2), mat('mTiretM', () => new THREE.MeshStandardMaterial({ color: 0xFAFAF5, roughness: 0.6 })), tir, false);
    peupler(); rivage(); planter(); portiques(); majLigne(true);
  }
  function ruban(d0, d1, w, dy, m, dec = 0) {
    const n = Math.max(2, Math.round((d1 - d0) / 1.1)), v = [], ix = [], nr = []; for (let i = 0; i <= n; i++) { const d = lerp(d0, d1, i / n); at(d); tan(d); const l = Math.hypot(T0.x, T0.z) || 1, nxx = -T0.z / l, nz = T0.x / l; for (const k of [-1, 1]) { const e = dec + k * w / 2; v.push(P0.x + nxx * e, P0.y + dy, P0.z + nz * e); nr.push(0, 1, 0); } if (i < n) { const a = i * 2; ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nr, 3)); g.setIndex(ix);
    { const a = V(v[0], v[1], v[2]), b = V(v[3], v[4], v[5]).sub(a), c = V(v[6], v[7], v[8]).sub(a); if (b.cross(c).y < 0) { for (let i = 0; i < ix.length; i += 3) { const t = ix[i]; ix[i] = ix[i + 1]; ix[i + 1] = t; } g.setIndex(ix); } }
    const o = new THREE.Mesh(g, m); o.receiveShadow = true; o.userData.propre = true; return o;
  }
  function peupler() {
    const r = rng(77), arb = [[], []], tr = [], sap = [], bui = [], mais = [[], [], []], fac = {}, det = {}, bot = [], roc = [], lam = [], lampe = [], om = [], fle = [], ban = [], jar = [], pal = [], par = [], srv = [];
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
          for (let k = 0; k < 1; k++) { const q = cote(i, 0), e = i === 4 ? 11 : 8.0; const T = [['pierre', 4, 3, 3], ['enduit', 4, 2, 3], ['moderne', 4, 3, 3]][(r() * 3) | 0], x = q.x + q.nx * sd * e, z = q.z + q.nz * sd * e; if (!libre(x + q.nx * sd * 4, z + q.nz * sd * 4, 7)) continue; const key = T.join(); (fac[key] = fac[key] || { T, L: [] }).L.push([x, q.y - 0.05, z, 0.62, 0.62, 0.98, Math.atan2(-q.nz * -sd, q.nx * -sd), [0xFFF8EC, 0xF6E9D6, 0xFFFFFF, 0xFBE9DC][(r() * 4) | 0]]); }
          const q = cote(i, 0.25), x = q.x + q.nx * sd * 4.1, z = q.z + q.nz * sd * 4.1; if (r() < 0.75) arbre(x, z, 0.9); else { lam.push([x, q.y, z, 0.62, 0.62, 0.62, Math.atan2(-q.nz * sd, q.nx * sd)]); }
        } else if (b === 'mer') {
          const q = cote(i, r() * 0.4 - 0.2);
          if (sd < 0) { const e = 9.5 + r() * 3, x = q.x - q.nx * e, z = q.z - q.nz * e; if (libre(x, z, 7.5)) mais[(r() * 3) | 0].push([x, pose(x, z) - 0.05, z, 0.74, 0.74, 0.74, Math.atan2(q.nz, q.nx) + (r() - 0.5) * 0.3]); for (let k = 0; k < 3; k++) { const x2 = q.x - (14 + r() * 26), z2 = q.z + (r() - 0.5) * PAS; if (libre(x2, z2, 6)) arbre(x2, z2, 1.1 + r() * 0.7); } }
          else { for (const f of [-0.28, 0.24]) { const p = cote(i, f), x = p.x + p.nx * 5.3, z = p.z + p.nz * 5.3; pal.push([x, pose(x, z) - 0.05, z, 1, 0.92 + r() * 0.2, 1, r() * 6]); om.push([x + 0.5, pose(x, z) + 0.06, z, 2.6, 1, 2.6]); } for (let k = 0; k < 2; k++) { const p = cote(i, r() - 0.5), e = 7.6 + r() * 1.8, x = p.x + p.nx * e, z = p.z + p.nz * e; par.push([x, pose(x, z) - 0.05, z, 1, 1, 1, r() * 6, [0xFF7A3D, 0x2F7DFF, 0xFFD23F, 0xFF6B8A][(r() * 4) | 0]]); srv.push([x + 0.9, pose(x + 0.9, z) + 0.05, z + 0.2, 1, 1, 1, 0.3 + r() * 0.6, [0xFFFFFF, 0x7FD0FF, 0xFFE08A, 0xFFB3C4][(r() * 4) | 0]]); } }
        } else if (b === 'village' || b === 'ville') {
          const q = cote(i, r() * 0.6 - 0.3), e = sd > 0 ? 13.5 + r() * 3 : 9 + r() * 3, x = q.x + q.nx * sd * e, z = q.z + q.nz * sd * e; if (libre(x, z, 7.5)) mais[(r() * 3) | 0].push([x, pose(x, z) - 0.05, z, 0.72, 0.72, 0.72, Math.atan2(-q.nz * -sd, q.nx * -sd) + (r() - 0.5) * 0.4]);
          for (let k = 0; k < 3; k++) { const x2 = q.x + sd * (13 + r() * 28), z2 = q.z + (r() - 0.5) * PAS; if (libre(x2, z2, 6)) arbre(x2, z2, 1.1 + r() * 0.7); }
          if (b === 'ville') { const p = cote(i, 0.42), e = 3.75, a = Math.atan2(p.nx, p.nz) - Math.PI / 2; ban.push([p.x + p.nx * e, p.y - 0.02, p.z + p.nz * e, 0.95, 0.95, 0.95, a + Math.PI]); const g = cote(i, -0.12); jar.push([g.x + g.nx * e, g.y - 0.02, g.z + g.nz * e, 0.95, 0.95, 0.95, a]); const u = cote(i, 0.12), x3 = u.x + u.nx * 6.6, z3 = u.z + u.nz * 6.6; if (libre(x3, z3, 5.6)) arbre(x3, z3, 0.82); }
        } else if (b === 'foret') { for (let k = 0; k < 9; k++) { const x = echant[clamp((i + 3) * 6, 0, echant.length - 1)].x + sd * (6 + Math.pow(r(), 0.8) * 48), z = -i * PAS + (r() - 0.5) * PAS; if (!libre(x, z, 4.6)) continue; if (sd > 0 && Math.abs(x - echant[clamp((i + 3) * 6, 0, echant.length - 1)].x) < 11) { if (r() < 0.5) sapin(x, z, 2 + r() * 1.2, 0x5AA86E); continue; } if (r() < 0.62) sapin(x, z, 4 + r() * 4.5, [0x4C9A66, 0x3F8B5C, 0x5AA86E][(r() * 3) | 0]); else arbre(x, z, 1.2 + r() * 0.9); } }
        else if (b === 'montagne' || b === 'neige') { const n = b === 'neige'; for (let k = 0; k < 5; k++) { const x = echant[clamp((i + 3) * 6, 0, echant.length - 1)].x + sd * (6 + r() * 46), z = -i * PAS + (r() - 0.5) * PAS; if (libre(x, z, 4.8)) sapin(x, z, sd > 0 ? 2.4 + r() * 1.4 : 3.6 + r() * 4, n ? 0xDDE9F1 : [0x4C9A66, 0x5AA86E][(r() * 2) | 0]); } for (let k = 0; k < 2; k++) { const x = echant[clamp((i + 3) * 6, 0, echant.length - 1)].x + sd * (7 + r() * 30), z = -i * PAS + (r() - 0.5) * PAS, w = 1 + r() * 2.6; if (libre(x, z, 5 + w * 0.5)) roc.push([x, pose(x, z) + w * 0.2, z, w, w * 0.9, w, r() * 6, n ? 0xE6EDF4 : [0xB2A99B, 0xC0B5A3][(r() * 2) | 0]]); } }
        else { for (let k = 0; k < 4; k++) { const x = echant[clamp((i + 3) * 6, 0, echant.length - 1)].x + sd * (6.5 + Math.pow(r(), 0.9) * 46), z = -i * PAS + (r() - 0.5) * PAS; if (libre(x, z, 5)) arbre(x, z, 1.1 + r() * 0.9); }
          if (r() < 0.55) { const x = echant[(i + 3) * 6].x + sd * (9 + r() * 12), z = -i * PAS + (r() - 0.5) * 12; if (libre(x, z, 5.5)) { bot.push([x, pose(x, z) + 0.62, z, 1, 1, 1, r() * 3]); om.push([x, pose(x, z) + 0.07, z, 2, 1, 2]); } }
          if (r() < 0.16) { const x = echant[(i + 3) * 6].x + sd * (17 + r() * 10), z = -i * PAS; if (libre(x, z, 9)) mais[(r() * 3) | 0].push([x, pose(x, z), z, 0.85, 0.85, 0.85, (sd > 0 ? Math.PI : 0) + (r() - 0.5)]); } }
        if (b !== 'ville' || sd > 0) for (let k = 0; k < 3; k++) { const q = cote(i, r() - 0.5), e = 3.7 + r() * 2.6, x = q.x + q.nx * sd * e, z = q.z + q.nz * sd * e, w = 0.34 + r() * 0.4; if (!libre(x, z, 3.5)) continue; if (b === 'neige') bui.push([x, pose(x, z) + 0.22 * w, z, w, w * 0.7, w, r() * 6, 0xEEF4F9]); else if (r() < 0.55) bui.push([x, pose(x, z) + 0.34 * w, z, w, w * 0.85, w, r() * 6, V1[(r() * 4) | 0]]); else for (let f = 0; f < 5; f++) { const x3 = x + (r() - 0.5) * 1.3, z3 = z + (r() - 0.5) * 1.3; if (libre(x3, z3, 3.2)) fle.push([x3, pose(x3, z3) + 0.02, z3, 1, 0.8 + r() * 0.5, 1, r() * 6, [0xFFD23F, 0xFF6B8A, 0xFFFFFF, 0x9C7BE8][(r() * 4) | 0]]); } }
      }
    }
    // ni arbre, ni lampadaire entre la caméra et la borne, là où finit une leçon (voir POSE.borne) : un triangle dégagé par étape
    const tri = aS.map(d => { const A = at(d - halte).clone(), t = tan(d - halte), l = Math.hypot(t.x, t.z), tx = t.x / l, tz = t.z / l; at(d); const t2 = tan(d), l2 = Math.hypot(t2.x, t2.z), Bx = P0.x + t2.z / l2 * 3.95, Bz = P0.z - t2.x / l2 * 3.95, mx = (A.x + Bx) / 2 + tx * 1.2, mz = (A.z + Bz) / 2 + tz * 1.2; return [[A.x - tz * VOIE, A.z + tx * VOIE], [Bx, Bz], [mx + tx * 12.2 - tz * 0.7, mz + tz * 12.2 + tx * 0.7]]; });
    const degage = ([x, , z]) => !tri.some(T => { let dedans = true, sg = 0, dm = 1e9; for (let k = 0; k < 3; k++) { const [ax, az] = T[k], [bx, bz] = T[(k + 1) % 3], c = (bx - ax) * (z - az) - (bz - az) * (x - ax); if (sg && c * sg < 0) dedans = false; sg = sg || Math.sign(c); const u = clamp(((x - ax) * (bx - ax) + (z - az) * (bz - az)) / ((bx - ax) ** 2 + (bz - az) ** 2), 0, 1); dm = Math.min(dm, Math.hypot(x - ax - (bx - ax) * u, z - az - (bz - az) * u)); } return dedans || dm < 1.9; });
    for (const L of [arb[0], arb[1], tr, sap, bui, bot, roc, lam, om]) { const g = L.filter(degage); L.length = 0; L.push(...g); }
    // rien ne pousse au pied d'une borne
    { const pieds = aS.map(d => { const p = cote1(d, -3.95); return [p.x, p.z]; }), net = ([x, , z]) => !pieds.some(([a, b]) => (a - x) ** 2 + (b - z) ** 2 < 3.4); for (const L of [bui, fle]) { const g = L.filter(net); L.length = 0; L.push(...g); } }
    arb.forEach((L, k) => semer('houppier' + k, () => K3.houppier(k), K3.feuillageM(), L)); semer('trunk', K3.tronc, K3.troncM(), tr); semer('pine', K3.sapinG, K3.sapinM(), sap); semer('buisson', K3.buissonG, K3.feuillageM(), bui);
    mais.forEach((L, k) => semer('maison' + k, () => K3.maisonG(k), K3.maisonM(), L)); Object.values(fac).forEach(({ T, L }) => { semer(`imm${T.join('')}`, () => K3.immeubleG(...T), K3.facadeM(), L); semer(`immD${T.join('')}`, () => K3.immeubleD(...T), K3.vc(), L.map(q => q.slice(0, 7)), false); });
    semer('botte', K3.botteG, K3.vc(), bot); semer('roche', K3.rocheG, mat('rockM', () => std(0xffffff, { vertexColors: true, roughness: 0.95 })), roc); semer('lampad', K3.lampadaireG, K3.vcb(), lam); void lampe; semer('ombreG', K3.ombreGeo, K3.ombreMat(), om, false);
    semer('banc', K3.bancG, K3.vc(), ban); semer('jardin', K3.jardiniereG, K3.vc(), jar);
    semer('palmier', palmierG, K3.vc(), pal); semer('parasolP', () => fusion([[new THREE.CylinderGeometry(0.035, 0.035, 1.9, 8), 0xF4F1E8, [0, 0.95, 0]]]), K3.vc(), par.map(q => q.slice(0, 7))); semer('parasolT', () => { const g = new THREE.ConeGeometry(1.15, 0.5, 10, 1).toNonIndexed(), c = [], p = g.attributes.position; for (let i = 0; i < p.count; i += 3) { const x = (p.getX(i) + p.getX(i + 1) + p.getX(i + 2)) / 3, z = (p.getZ(i) + p.getZ(i + 1) + p.getZ(i + 2)) / 3, k = Math.floor((Math.atan2(z, x) / Math.PI + 1) * 5) % 2; for (let j = 0; j < 3; j++) c.push(...(k ? [1, 1, 1] : [1, 1, 1].map(v => v * 0.0 + 1))); } g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.deleteAttribute('uv'); g.computeVertexNormals(); return g.translate(0, 2.05, 0); }, K3.vc(), par);
    semer('serviette', () => fusion([[new THREE.BoxGeometry(0.62, 0.03, 1.35), 0xffffff]]), K3.vc(), srv);
    semer('fleur', () => fusion([[new THREE.IcosahedronGeometry(0.09, 0), 0xffffff, [0, 0.3, 0]], [new THREE.CylinderGeometry(0.012, 0.016, 0.28, 4), 0x9AA88A, [0, 0.14, 0]]]), K3.vc(), fle, false);
    // des nuages ronds, qui passent
    const nu = []; for (let i = 0; i < 14; i++) nu.push([(r() - 0.5) * 150, 26 + r() * 12, -i / 14 * N * PAS + 20, 5 + r() * 5, 2.6 + r() * 1.6, 4 + r() * 2, r() * 0.6, 0xffffff]);
    semer('nuage', K3.nuageG, mat('nuageM', () => new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: 1, emissive: 0xB9CCE4, emissiveIntensity: 0.5 })), nu, false);
    // les sommets, au loin, dans les étapes de montagne
    const pics = []; for (let i = 0; i < N; i++) { const b = etapes[i].biome; if (b === 'montagne' || b === 'neige') for (const sd of [-1, 1]) { const H = 26 + r() * 22; pics.push([sd * (52 + r() * 22), H / 2 - 2, -i * PAS + (r() - 0.5) * 12, H * 0.7, H, H * 0.7, r() * 3]); } } semer('picfalse', () => K3.picG(false), K3.vc(), pics, false);
  }

  /* un palmier : un tronc qui penche un peu, huit palmes */
  const palmierG = () => { const L = []; for (let k = 0; k < 7; k++) L.push([new THREE.CylinderGeometry(0.1 - k * 0.006, 0.12 - k * 0.006, 0.62, 9), k % 2 ? 0x9C7A55 : 0xA98763, [k * k * 0.018, 0.3 + k * 0.58, 0], [0, 0, -k * 0.05]]); const f = () => { const q = new THREE.Shape(); q.moveTo(0, 0); q.quadraticCurveTo(0.7, 0.34, 1.75, 0); q.quadraticCurveTo(0.7, -0.34, 0, 0); const g = new THREE.ShapeGeometry(q, 8), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i); p.setXYZ(i, x, 0.42 * Math.sin(x * 1.25) - x * x * 0.3 - Math.abs(y) * 0.5, y); } g.computeVertexNormals(); return g; }; for (let k = 0; k < 9; k++) { const g = f(); for (const c of [0, 1]) L.push([c ? (() => { const h = g.clone(), i = h.index.array; for (let j = 0; j < i.length; j += 3) { const t = i[j]; i[j] = i[j + 1]; i[j + 1] = t; } h.computeVertexNormals(); return h; })() : g, k % 2 ? 0x4E9E55 : 0x66B45F, [0.86, 4.2, 0], [0, k * 0.698 + 0.2, 0]]); } return fusion(L); };
  let mer = null, vies = [], vuP = 0, frais = 2;
  /* le bord de mer : l'eau, l'écume, trois voiliers et un phare au bout de la route */
  function rivage() {
    mer = null; vies = []; const i0 = etapes.findIndex(e => e.biome === 'mer');
    if (i0 >= 0) {
      const z0 = -(i0 - 0.9) * PAS, L = (N - i0 + 14) * PAS, tx = mat('merT', () => { const t = new THREE.CanvasTexture(canvas(256, 256, (x, w) => { x.fillStyle = '#2E8FDC'; x.fillRect(0, 0, w, w); const r = rng(5); for (let k = 0; k < 46; k++) { const y = r() * w, a = r() * w, l = 18 + r() * 46; x.strokeStyle = `rgba(255,255,255,${0.1 + r() * 0.24})`; x.lineWidth = 1.5 + r() * 2; for (const d of [-w, 0, w]) { x.beginPath(); x.moveTo(a + d, y); x.quadraticCurveTo(a + d + l / 2, y - 5, a + d + l, y); x.stroke(); } } })); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; return t; });
      const g = new THREE.PlaneGeometry(260, L).rotateX(-Math.PI / 2); tx.repeat.set(260 / 11, L / 11); const eau = new THREE.Mesh(g, mat('merM', () => new THREE.MeshStandardMaterial({ map: tx, color: 0xffffff, roughness: 0.22, metalness: 0.05, envMapIntensity: 1.1 }))); eau.position.set(echant[echant.length - 1].x + 130, MER, z0 - L / 2); eau.receiveShadow = true; eau.userData.propre = true; monde.add(eau);
      // au bout de la route : la mer passe devant, des caps au loin, et la brume qui fond l'eau dans le ciel
      const bx = echant[echant.length - 1].x, bz = -(N + 2.7) * PAS, lg = z0 - L, g2 = new THREE.PlaneGeometry(260, bz - lg).rotateX(-Math.PI / 2); { const uv = g2.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setY(i, uv.getY(i) * (bz - lg) / L); } const eau2 = new THREE.Mesh(g2, eau.material); eau2.position.set(bx - 130, MER, (bz + lg) / 2); eau2.userData.propre = true; monde.add(eau2);
      const capM = mat('capM', () => new THREE.MeshStandardMaterial({ color: 0x8FC07A, vertexColors: true, roughness: 1, envMapIntensity: 0.4 })); [[-40, -20, 36, 10, 17], [-96, -44, 54, 19, 26], [-20, -62, 30, 6.5, 13], [104, -84, 34, 6, 12]].forEach(([x, z, a, h, b]) => { const o = new THREE.Mesh(K3.collineG(), capM); o.position.set(bx + x, MER - 0.3, bz + z); o.scale.set(a, h, b); monde.add(o); });
      const br = new THREE.Mesh(geo('brumeG', () => new THREE.PlaneGeometry(640, 30).translate(0, 15, 0)), mat('brumeM', () => new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, map: (() => { const t = new THREE.CanvasTexture(canvas(4, 128, (x, w, h) => { const q = x.createLinearGradient(0, h, 0, 0); q.addColorStop(0, 'rgba(255,255,255,1)'); q.addColorStop(0.25, 'rgba(255,255,255,.72)'); q.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = q; x.fillRect(0, 0, w, h); })); return t; })() }))); br.position.set(bx, MER, lg + 0.5); monde.add(br);
      // l'écume : une bande claire qui monte et qui descend sur le sable
      const d0 = aS[Math.max(0, i0)] - PAS * 0.3, ecume = ruban(d0, LONG - 2, 0.8, 0, mat('ecume', () => new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.72, depthWrite: false })), 9.7); { const p = ecume.geometry.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, MER + 0.1); } monde.add(ecume); mer = { tx, ecume };
      const voileG = () => geo('voilier', () => { const v = (w, h) => { const q = new THREE.Shape(); q.moveTo(0, 0); q.lineTo(w, 0); q.quadraticCurveTo(w * 0.42, h * 0.5, 0, h); q.lineTo(0, 0); return new THREE.ExtrudeGeometry(q, { depth: 0.04, bevelEnabled: false }); }; return fusion([[new THREE.SphereGeometry(1, 18, 10, 0, 6.2832, Math.PI / 2, Math.PI / 2), 0xffffff, [0, 0.42, 0], [0, 0, 0], [2.3, 0.62, 0.72]], [new THREE.CylinderGeometry(0.04, 0.05, 5.2, 8), 0xB98B5E, [0.1, 3, 0]], [v(1.9, 4.4), 0xffffff, [0.2, 0.9, 0]], [v(1.35, 3.6), 0xFF9A3D, [0, 0.9, 0], [0, Math.PI, 0]]]); });
      [[0.4, 34, 0.9], [2.6, 52, 1.2], [4.6, 27, 0.8]].forEach(([k, x, e], n) => { const b = new THREE.Mesh(voileG(), K3.vcb()), q = at(aS[Math.min(N - 1, i0 + Math.round(k))]); b.position.set(q.x + x, MER, q.z - 6); b.scale.setScalar(e); b.rotation.y = 0.6 + n; b.castShadow = true; monde.add(b); vies.push({ o: b, k: 'bateau', y: MER, p: n * 2, x: b.position.x }); });
      const ph = new THREE.Mesh(geo('phare', () => fusion([[new THREE.CylinderGeometry(2.6, 3.4, 1.4, 14), 0xB7AFA2, [0, 0.4, 0]], ...[0, 1, 2, 3, 4].map(k => [new THREE.CylinderGeometry(1.16 - k * 0.11, 1.27 - k * 0.11, 1.5, 24), k % 2 ? 0xffffff : 0xE5533D, [0, 1.8 + k * 1.5, 0]]), [new THREE.CylinderGeometry(1.05, 1.05, 0.18, 24), 0x3A4350, [0, 8.7, 0]], [new THREE.CylinderGeometry(0.55, 0.55, 1.05, 16), 0xFFE9A8, [0, 9.3, 0]], [new THREE.ConeGeometry(0.85, 0.8, 20), 0xE5533D, [0, 10.2, 0]]])), K3.vcb()); const f = cote1(LONG - PAS * 1.4, 12.5); ph.position.set(f.x, MER - 0.2, f.z); ph.castShadow = true; monde.add(ph);
    }
    // des montgolfières, au-dessus de la campagne : elles montent et descendent, sans bruit
    const ballonG = (a, b) => geo('montgolf' + a + b, () => { const g = new THREE.SphereGeometry(2.5, 30, 22), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i); if (y < 0) { const k = 1 + y / 2.5 * 0.52; p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); p.setY(i, y * 1.24); } } g.computeVertexNormals(); return fusion([[g, (x, y, z) => (Math.floor((Math.atan2(z, x) / Math.PI + 1) * 6 + 0.0001) % 2 ? a : b)], [new THREE.CylinderGeometry(0.42, 0.34, 0.62, 14), 0x9A6A40, [0, -4.7, 0]], [new THREE.TorusGeometry(0.43, 0.05, 8, 18).rotateX(Math.PI / 2), 0x6F4A2B, [0, -4.4, 0]], ...[0, 1, 2, 3].map(k => [new THREE.CylinderGeometry(0.018, 0.018, 1.4, 5), 0x5B4632, [Math.cos(k * 1.57 + 0.78) * 0.5, -3.75, Math.sin(k * 1.57 + 0.78) * 0.5], [0, 0, 0]])]); });
    [[2.4, 17, 10, 0xFF8A2B, 0xffffff], [9.6, 21, 11.5, 0x2F7DFF, 0xffffff], [15.5, -21, 14, 0xFFC83D, 0xFF7A3D], [23, 20, 12, 0xFF8A2B, 0xffffff], [31, 22, 12.5, 0xFF6B8A, 0xffffff], [38.6, 25, 11, 0x2F7DFF, 0xFFD23F]].forEach(([k, x, h, a, b], n) => { if (k > N - 1) return; const q = at(aS[Math.floor(k)] + PAS * (k % 1)), o = new THREE.Mesh(ballonG(a, b), K3.vc()); o.position.set(q.x + x, q.y + h, q.z); o.rotation.y = n; o.castShadow = true; monde.add(o); vies.push({ o, k: 'ballon', y: o.position.y, p: n * 1.7, x: o.position.x }); });
  }
  /* les voitures d'en face : elles arrivent, on se croise, chacun dans sa voie */
  const trafic = new THREE.Group(); s.add(trafic);
  // des voitures légères : on les voit de loin
  const auto = c => { const g = new THREE.Group(), C = K3.caisseDe('citadine', 4.2, false), m = (q, x) => { const o = new THREE.Mesh(q, x); o.castShadow = true; g.add(o); return o; }; m(C.paint, K3.peinture(c)); m(C.glass, K3.verre()).castShadow = false; m(C.trim, K3.vcb()).castShadow = false; m(geo('rouesLeg', () => { const r = K3.roueGeo(false), L = [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b]) => { const q = r.clone(); q.translate(a * C.wx, 0.35, b * C.wz); return q; }); return joint(L); }), K3.vcb()).castShadow = false; m(C.phare, K3.glow(0xF6F9FF)).castShadow = false; g.add(K3.ombre(2.5, 4.95)); return g; };
  [0xFFC83D, 0xE5533D].forEach((c, i) => { const g = auto(c); g.userData.d = 30 + i * 37; trafic.add(g); });
  function rouleTrafic(dt, su, d0) {
    trafic.visible = su > 0.4 && !W.calme; if (!trafic.visible) return;
    for (const g of trafic.children) { const u = g.userData; if (!u.pres || u.d > d0 + 130 || u.d < d0 - 16) { u.pres = true; u.d = d0 + 62 + u.d % 41 + 24 * trafic.children.indexOf(g); } u.d -= dt * 5.2; g.visible = u.d > 2 && u.d < LONG - 2; if (!g.visible) continue; cote1(u.d, -VOIE, g.position); g.position.y += 0.03; g.rotation.set(0, Math.atan2(T0.x, T0.z), 0); }
  }

  /* ---------- les bornes kilométriques : une par arrêt (35 cours, et le bilan de chaque étape) ---------- */
  /* trois signes, les mêmes que dans la liste et sur le tableau : bleue et cochée, c'est fait ; orange, c'est maintenant ; pâle, c'est pour
     après. Moitié bleue : la vidéo est vue, la pratique attend. Ni vert ni rouge : ils ne disent que juste et faux. */
  const TETE = { fait: [0x0A66FF, 0x0A66FF], moitie: [0x0A66FF, 0xDCE5F2], cours: [0xFF9A3D, 0xFF9A3D], todo: [0xC4D0E2, 0xC4D0E2] };
  const forme = (h0, h1, cote = 0) => { const q = new THREE.Shape(), w = 0.42; if (h0 === 0) { q.moveTo(-w, 0); q.lineTo(w, 0); q.lineTo(w, h1); q.lineTo(-w, h1); } else if (!cote) { q.moveTo(-w, h0); q.lineTo(w, h0); q.lineTo(w, h0 + 0.06); q.absarc(0, h0 + 0.06, w, 0, Math.PI, false); q.lineTo(-w, h0); } else if (cote < 0) { q.moveTo(-w, h0); q.lineTo(0, h0); q.lineTo(0, h0 + 0.06 + w); q.absarc(0, h0 + 0.06, w, Math.PI / 2, Math.PI, false); q.lineTo(-w, h0); } else { q.moveTo(0, h0); q.lineTo(w, h0); q.lineTo(w, h0 + 0.06); q.absarc(0, h0 + 0.06, w, 0, Math.PI / 2, false); q.lineTo(0, h0); } return new THREE.ExtrudeGeometry(q, { depth: 0.24, bevelEnabled: true, bevelSize: cote ? 0.012 : 0.03, bevelThickness: 0.03, bevelSegments: 2, curveSegments: 14 }).translate(0, 0, -0.12); };
  const corpsG = e => geo('borne:' + e, () => fusion([[forme(0, 0.96), 0xFBFAF6], ...(TETE[e][0] === TETE[e][1] ? [[forme(1.02, 0), TETE[e][0]]] : [[forme(1.02, 0, -1), TETE[e][0]], [forme(1.02, 0, 1), TETE[e][1]]]), [new THREE.CylinderGeometry(0.62, 0.7, 0.1, 24, 1), 0xE9EEF6, [0, 0.03, 0]]]));
  const cocheG = () => geo('borneCoche', () => fusion([[new THREE.CylinderGeometry(0.27, 0.27, 0.1, 24).rotateX(Math.PI / 2), 0x0A66FF], [new THREE.TorusGeometry(0.27, 0.04, 6, 26), 0xffffff], ...[0, 1].flatMap(k => { const z = k ? -0.05 : 0.05, m = k ? -1 : 1; return [[new THREE.BoxGeometry(0.075, 0.17, 0.05), 0xffffff, [-0.075 * m, -0.035, z], [0, 0, 0.75 * m]], [new THREE.BoxGeometry(0.075, 0.29, 0.05), 0xffffff, [0.05 * m, 0.01, z], [0, 0, -0.68 * m]]]; })]));
  const bornM = () => mat('borneM', () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.42 }));
  let toucher = [], etatPlot = '', B = [], atlas = null;
  const AT = 7;
  function poserAtlas() {
    if (atlas) atlas.dispose(); const cs = 160;
    atlas = new THREE.CanvasTexture(canvas(AT * cs, AT * cs, (x, w) => { x.clearRect(0, 0, w, w); for (let i = 0; i < Math.min(AT * AT, N); i++) { const X = (i % AT) * cs, Y = Math.floor(i / AT) * cs, e = etapes[i]; if (e.bilan) { x.save(); x.translate(X + 30, Y + 22); const c = 23; x.fillStyle = '#101B33'; x.fillRect(0, 0, 9, 120); for (let a = 0; a < 4; a++) for (let b = 0; b < 3; b++) { x.fillStyle = (a + b) % 2 ? '#FFFFFF' : '#101B33'; x.fillRect(12 + a * c, 4 + b * c, c, c); } x.strokeStyle = '#101B33'; x.lineWidth = 4; x.strokeRect(12, 4, 4 * c, 3 * c); x.restore(); continue; } x.fillStyle = '#101B33'; x.font = '700 122px "Barlow", ui-rounded, -apple-system, Arial, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(String(e.num), X + cs / 2, Y + cs / 2 + 8, cs - 18); } }));
    atlas.colorSpace = THREE.SRGBColorSpace; atlas.anisotropy = 8;
  }
  const chiffreM = new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false });
  function planter() {
    grB.traverse(o => { if (o.userData.propre) o.geometry.dispose(); }); grB.clear(); B = []; toucher = []; poserAtlas(); chiffreM.map = atlas; chiffreM.needsUpdate = true;
    for (let i = 0; i < N; i++) {
      at(aS[i]); tan(aS[i]); const l = Math.hypot(T0.x, T0.z), nx = -T0.z / l, nz = T0.x / l, x = P0.x - nx * 3.95, z = P0.z - nz * 3.95, y = P0.y - 0.02, g = new THREE.Group(), pv = [], uv = [], ix = [];
      g.position.set(x, y, z); g.rotation.y = Math.atan2(0.3, 0.95);
      for (const f of [1, -1]) { const b = pv.length / 3, U = (i % AT) / AT, W1 = 1 - Math.floor(i / AT) / AT; for (const [px, py] of [[-0.36, 0.2], [0.36, 0.2], [0.36, 0.92], [-0.36, 0.92]]) { pv.push(px * f, py, 0.162 * f); uv.push(U + (px + 0.36) / 0.72 / AT, W1 - (0.92 - py) / 0.72 / AT); } ix.push(b, b + 1, b + 2, b, b + 2, b + 3); }
      const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(pv, 3)); q.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); q.setIndex(ix);
      const corps = new THREE.Mesh(corpsG('todo'), bornM()), num = new THREE.Mesh(q, chiffreM), coche = new THREE.Mesh(cocheG(), bornM()); num.userData.propre = true; corps.castShadow = coche.castShadow = true; corps.receiveShadow = true; coche.position.y = 1.76; coche.visible = false; g.add(corps, num, coche); grB.add(g);
      B.push({ g, corps, coche, e: '', k: 1, t: 9, neuf: 9 }); toucher.push({ i, p: V(x, y + 1, z) });
    }
    allumer(true);
  }
  /* chaque borne prend son état ; celle qui vient de changer saute, et sa coche tourne sur elle-même */
  function allumer(net) { B.forEach((b, i) => { const e = etapes[i].etat; if (b.e === e) return; if (!net && b.e) { b.t = 0; if (e === 'fait') b.neuf = 0; } b.e = e; b.corps.geometry = corpsG(e); b.coche.visible = e === 'fait'; }); }
  const ressort = t => (t >= 0.7 ? 1 : 1 + Math.sin(t * 13) * Math.exp(-t * 6) * 0.42);

  /* ---------- les portiques : un panneau bleu au-dessus de la route, à l'entrée de chaque étape ---------- */
  let P = [];
  function portiques() {
    P.forEach(p => { p.tx.dispose(); p.m.dispose(); p.acier.dispose(); p.geo.dispose(); s.remove(p.g); }); P = [];
    etapes.forEach((e, i) => {
      if (!e.portique) return; const d = Math.max(1.2, aS[i] - 9), g = new THREE.Group(); at(d); tan(d); g.position.copy(P0); g.rotation.y = Math.atan2(-T0.x, -T0.z);
      const [h, t] = e.portique, W0 = 1024, H0 = 288, mes = canvas(8, 8, () => {}).getContext('2d'); mes.font = '700 128px "Barlow", -apple-system, Arial, sans-serif'; const lt = Math.min(1000, mes.measureText(t).width), larg = clamp((lt + 150) / 128, 5.4, 8.6), px = larg * 128;
      const tx = new THREE.CanvasTexture(canvas(Math.round(px), H0, (x, w, hh) => { const r = 44; x.clearRect(0, 0, w, hh || H0); const arr = (a, c) => { x.beginPath(); x.roundRect(a, a, w - 2 * a, H0 - 2 * a, r - a * 0.7); x.fillStyle = c; x.fill(); }; arr(0, '#FFFFFF'); arr(12, '#0A4FD6'); x.fillStyle = '#FFFFFF'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '600 58px "Barlow", -apple-system, Arial, sans-serif'; x.globalAlpha = 0.86; x.fillText(h, w / 2, 76); x.globalAlpha = 1; x.font = '700 128px "Barlow", -apple-system, Arial, sans-serif'; x.fillText(t, w / 2, 178, w - 90); })); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 8; void W0;
      const m = new THREE.MeshStandardMaterial({ map: tx, roughness: 0.5, transparent: true, emissive: 0xffffff, emissiveMap: tx, emissiveIntensity: 0.32 }), acier = new THREE.MeshStandardMaterial({ color: 0xDCE3EC, roughness: 0.45, metalness: 0.2, transparent: true });
      const hp = larg * H0 / px, G = fusion([[new THREE.CylinderGeometry(0.13, 0.16, 6.1, 14), 0xffffff, [-3.55, 3.05, 0]], [new THREE.CylinderGeometry(0.13, 0.16, 6.1, 14), 0xffffff, [3.55, 3.05, 0]], [new THREE.BoxGeometry(7.4, 0.2, 0.2), 0xffffff, [0, 5.95, 0]], [new THREE.BoxGeometry(7.4, 0.14, 0.14), 0xffffff, [0, 4.9, 0]], ...[-2.6, -1.3, 0, 1.3, 2.6].map(x => [new THREE.BoxGeometry(0.09, 1.05, 0.09), 0xffffff, [x, 5.42, 0], [0, 0, x % 2.6 ? 0.5 : -0.5]])]);
      const cadre = new THREE.Mesh(G, acier), pan = new THREE.Mesh(geo('portiquePan', () => new THREE.PlaneGeometry(1, 1)), m), dos = new THREE.Mesh(geo('portiquePan', () => new THREE.PlaneGeometry(1, 1)), acier); cadre.castShadow = true; pan.castShadow = true;
      pan.scale.set(larg, hp, 1); dos.scale.copy(pan.scale); dos.position.z = -0.03; dos.rotation.y = Math.PI; const tete = new THREE.Group(); tete.position.set(0, 5.5, 0.4); tete.add(pan, dos); g.add(cadre, tete); s.add(g); P.push({ g, tx, m, acier, geo: G, tete, pan, d, z: g.position.z, i });
    });
  }
  /* l'anneau orange au pied de la borne où il en est */
  const anneauM = new THREE.MeshBasicMaterial({ color: 0xFF9A3D, transparent: true, opacity: 0.8, depthWrite: false }), anneau = new THREE.Mesh(new THREE.RingGeometry(0.86, 1, 48).rotateX(-Math.PI / 2), anneauM); s.add(anneau);
  /* la route parcourue s'allume, jusque sous les roues de Plot */
  const ligM = new THREE.MeshStandardMaterial({ color: 0x2F7DFF, emissive: 0x0A5BFF, emissiveIntensity: 0.55, roughness: 0.4 }); let ligD = -1;
  function majLigne(net) { if (!net && Math.abs(pos - ligD) < 0.5) return; ligD = pos; if (ligne) { monde.remove(ligne); ligne.geometry.dispose(); } if (pos < 4) { ligne = null; return; } ligne = ruban(0.5, Math.max(1.5, pos), 0.5, 0.052, ligM, VOIE); monde.add(ligne); }

  /* ---------- la caméra ---------- */
  let moi = 0, suis = false, mode = 'face', glis = 0, vglis = 0, orb = 0, vorb = 0, tire = false, centre = -1, mel = 1, de = null, dv = 0, cap = null, halte = 4.4;
  const cam = { p: V(0, 4, 8), t: V(0, 1, 0), f: 40 }, SURV = [14, 20.4, 11, 48];   // hauteur, recul, regard devant, ouverture
  if (typeof window !== 'undefined' && window.__expose) window.__surv = SURV;
  /* fenêtre basse et large (petit iPhone, grand texte) : de l'autre côté de la voiture, la borne ne bouche pas l'image */
  const evase = () => !!K.fenetre && K.fenetre().asp > 0.85;
  const POSE = {
    // de face, de trois quarts : le visage de Plot, sa voiture, la borne où il en est, et la route parcourue derrière lui
    face() { if (evase()) { ou(); return POSE.large(); } return POSE.trois(); },
    trois() { ou(); const c = Math.atan2(-tan(pos).x, -T0.z), a = c + Math.PI + 0.42 + orb, r = 7.4, o = P0.clone(); return { p: V(o.x + Math.sin(a) * r, o.y + 2.35, o.z + Math.cos(a) * r), t: V(o.x + Math.sin(c + 1.2) * 0.35, o.y + 1.12, o.z + Math.cos(c + 1.2) * 0.35), f: Math.min(40, 2 * Math.atan(0.24 / Math.max(0.3, K.fenetre ? K.fenetre().asp : 0.7)) * 180 / Math.PI) }; },   // une fenêtre large se resserre : la borne ne passe pas devant
    // une fenêtre basse et large (le planning) : de l'autre côté de la voiture, la borne ne passe pas devant
    large() { const q = POSE.trois(), c = Math.atan2(-T0.x, -T0.z), a = c + Math.PI - 0.5 + orb, r = 6.6, o = P0; q.p.set(o.x + Math.sin(a) * r, o.y + 1.9, o.z + Math.cos(a) * r); q.t.set(o.x, o.y + 1.15, o.z); q.f = 34; return q; },
    // première rencontre : plus près, à hauteur de phares, dans une fenêtre haute
    salut() { const q = POSE.trois(), c = Math.atan2(-T0.x, -T0.z), a = c + Math.PI + 0.36 + orb, r = 6.3, o = P0; q.p.set(o.x + Math.sin(a) * r, o.y + 1.75, o.z + Math.cos(a) * r); q.t.set(o.x + Math.sin(c + 1.2) * 0.2, o.y + 1.3, o.z + Math.cos(c + 1.2) * 0.2); q.f = 46; return q; },
    // la fin d'une leçon : la voiture et la borne du cours, l'une à côté de l'autre
    borne() { const i = Math.max(0, aS.findIndex(s => Math.abs(s - halte - but) < 0.01)), B = (toucher[i] || { p: P0 }).p, O = cote1(but, VOIE).clone(); tan(but); const l = Math.hypot(T0.x, T0.z), tx = T0.x / l, tz = T0.z / l, m = V((O.x + B.x) / 2 + tx * 1.2, O.y + 1.2, (O.z + B.z) / 2 + tz * 1.2), h = evase() ? 0.86 : 1; return { p: V(m.x + (tx * 12.2 - tz * 0.7) * h, O.y + 2.7, m.z + (tz * 12.2 + tx * 0.7) * h), t: m, f: 40 }; },
    // en survol : la route file vers l'horizon, borne après borne ; on glisse pour la parcourir
    // la route file jusqu'au portique de l'étape d'après : on voit d'un coup d'œil ce qui est fait, où l'on est, et ce qui vient
    survol() { const d = clamp(pos + glis, 6, LONG - 12), B = at(d + 1.5).clone(), C = at(Math.min(LONG, d + 17)).clone(), x = B.x * 0.72 + C.x * 0.28 - 0.5, [h, r, v] = SURV; return { p: V(x, B.y + h, B.z + r), t: V(x * 0.55 + C.x * 0.45, B.y + 0.4, B.z - v), f: SURV[3] }; },
    // au départ : la caméra passe derrière la voiture et regarde la route
    depart() { const A = at(pos - 7).clone(), B = at(pos + 8).clone(); return { p: V(A.x, A.y + 2.9, A.z), t: V(B.x, B.y + 1.35, B.z), f: 54 }; }
  };
  const W = {
    scene: s, bloom: 0.2, plot, get mode() { return mode; }, get vif() { return tire || mel < 1 || Math.abs(vglis) > 0.002 || dv > 0.01 || Math.abs(orb) > 0.02; }, auBord: null,
    /* list : [{ etat: 'fait' | 'cours' | 'todo', biome }] ; idx : où l'on en est ; depuis : d'où la voiture part (elle roulera jusqu'à idx) */
    charger(list, idx, depuis = idx) {
      const paysage = list.length === etapes.length && list.every((e, i) => e.biome === etapes[i].biome && e.num === etapes[i].num && String(e.portique) === String(etapes[i].portique)), etats = paysage && list.every((e, i) => e.etat === etapes[i].etat);
      if (!etats) { etapes = list.map(e => ({ ...e })); N = etapes.length; if (paysage) allumer(true); else batir(); } moi = clamp(idx, 0, N - 1);
      but = aS[clamp(idx, 0, N - 1)] - halte; pos = depuis === idx ? but : aS[clamp(depuis, 0, N - 1)] - halte; dv = 0; cap = null; majLigne(true); return W;
    },
    get pret() { return N > 0; }, get enRoute() { return Math.abs(but - pos) > 0.05; },
    enter() {},
    vue(n, ms = 1100) { if (n !== mode) { de = { p: cam.p.clone(), t: cam.t.clone(), f: cam.f }; mel = 0; mode = n; glis = 0; orb = 0; centre = -1; if (!ms) { mel = 1; return Promise.resolve(); } return K.tween(ms, e => { mel = e; }, K.ease.io); } return Promise.resolve(); },
    net(n) { mode = n; mel = 1; glis = 0; orb = 0; centre = -1; frais = 2; },
    tire(on) { tire = on; if (on) suis = false; }, glisse(px) { vglis = -px * 0.052; glis += vglis; }, tourne(px) { vorb = -px * 0.006; orb = clamp(orb + vorb, -1.5, 1.5); },
    /* de côté, comme des pages : k va de -1 (la borne d'avant) à 1 (celle d'après) ; au bout de la route, ça résiste */
    page(i, k) { const a = aS[clamp(i, 0, N - 1)], j = i + Math.sign(k), b = j >= 0 && j < N ? aS[j] : a + Math.sign(k) * 1.6; glis = a - 1.5 - pos + (b - a) * Math.min(1, Math.abs(k)); vglis = 0; suis = false; },
    /* centrer une borne, et dire laquelle est au centre */
    versBorne(i, ms = -1) { suis = false; if (!ms) { glis = aS[clamp(i, 0, N - 1)] - 1.5 - pos; vglis = 0; centre = -1; return Promise.resolve(); } const g0 = glis, g1 = aS[clamp(i, 0, N - 1)] - 1.5 - pos; vglis = 0; return K.tween(clamp(Math.abs(g1 - g0) * 26, 260, 1100), e => { glis = lerp(g0, g1, e); }, K.ease.io); },
    recentre() { return K.tween(500, (e, k) => { glis *= 1 - k; }, K.ease.out); },
    /* il arrive de loin, s'arrête devant nous et salue */
    arriver(d = 24) { pos = Math.max(0.6, but - d); dv = 6; cap = null; majLigne(true); W.net('salut'); plot.humeur('joie'); const f = () => (Math.abs(but - pos) < 0.05 ? (plot.joue('coucou'), plot.humeur('content')) : setTimeout(f, 60)); f(); },
    /* ce que fait Plot à l'accueil, sans un mot : il attend et te salue ; il se repose, la journée est faite ; il dormait, il ouvre les yeux */
    humeur(n) {
      if (n === etatPlot) return; etatPlot = n; plot.repos(n === 'fait'); if (n === 'fait') { plot.humeur('joie'); return; }
      if (n === 'retour') { plot.humeur('dort'); return; } plot.humeur('neutre');
    },
    salue() { if (etatPlot === 'fait') return; if (etatPlot === 'retour') { plot.humeur('content'); plot.joue('surprise'); setTimeout(() => plot.joue('coucou'), 1150); return; } plot.joue('coucou'); },
    /* il reste à cette borne, le temps qu'elle se coche */
    attend(i) { moi = i; but = pos = aS[clamp(i, 0, N - 1)] - halte; dv = 0; cap = null; majLigne(true); },
    /* rouler jusqu'à une borne */
    async rouler(idx) { moi = clamp(idx, 0, N - 1); but = aS[moi] - halte; if (but - pos > PAS * 2.2) { pos = but - PAS * 2.2; cap = null; majLigne(true); } suis = mode === 'survol'; plot.joue('joie'); return new Promise(r => { const f = () => (Math.abs(but - pos) < 0.05 ? r() : setTimeout(f, 60)); f(); }); },
    _va(i) { but = pos = aS[i] - halte; cap = null; majLigne(true); W.termine(i, true); },   // pour les contrôles
    /* la fin d'une leçon : il roule jusqu'à la borne du cours, elle se remplit, il lève les bras */
    termine(i, net, etat = 'fait') {
      const fin = () => { etapes[i].etat = etat; allumer(false); plot.joue('joie'); setTimeout(() => plot.joue('pouce'), 2200); };
      W.net('borne'); W.humeur('faire'); plot.humeur('content'); if (net) { pos = but; fin(); return Promise.resolve(); }
      pos = Math.max(0.6, but - 9); dv = 6; cap = null; majLigne(true);
      return new Promise(r => { const f = () => (Math.abs(but - pos) < 0.05 ? setTimeout(() => { fin(); r(); }, 180) : setTimeout(f, 60)); f(); });
    },
    async partir(ms = 1500) { W.net('depart'); const p0 = pos; await K.tween(ms, (e, k) => { pos = p0 + 16 * k * k; dv = 9 * k; }, x => x); pos = p0; dv = 0; },
    pickables: () => [], anchors: () => [],
    /* quelle borne est sous le doigt ? */
    borneA(x, y, proj) { let b = -1, bd = 46; toucher.forEach(q => { const s2 = proj(q.p); if (!s2) return; const d = Math.hypot(s2.x - x, s2.y - y); if (d < bd) { bd = d; b = q.i; } }); return b; },
    position: () => pos, get stop() { return centre; }, bornes: () => B,
    /* une borne change sous ses yeux : elle saute */
    marque(i, etat) { if (!etapes[i] || etapes[i].etat === etat) return; etapes[i].etat = etat; allumer(false); },
    update(dt, t) {
      if (!N) return; vent.value = t; K3.defile.value = 0;
      const e = but - pos; if (Math.abs(e) > 0.02 && mode !== 'depart') { const vm = 11, a = 5, fr = Math.sqrt(2 * a * Math.abs(e)); dv = Math.min(dv + a * dt, vm, fr); pos += Math.sign(e) * Math.min(Math.abs(e), dv * dt); if (Math.abs(but - pos) <= 0.02) { pos = but; dv = 0; } } else if (mode !== 'depart') dv = 0;
      majLigne(); ou(); const o = chassis.position.copy(P0); o.y += 0.03; const c = Math.atan2(-T0.x, -T0.z), pe = Math.atan2(T0.y, Math.hypot(T0.x, T0.z)); if (cap === null) cap = c; const dc = angle(c - cap); cap += dc * (1 - Math.exp(-dt * 10)); chassis.rotation.set(0, cap, 0); chassis.rotateX(pe); voiture.rotation.z = clamp(dc * 1.2, -0.06, 0.06); voiture.position.y = dv > 0.5 ? Math.sin(t * 17) * 0.006 : 0; plot.g.rotation.z = -voiture.rotation.z * 1.6;
      voiture.userData.wheels.forEach(w => { w.rotation.x -= dv * dt / 0.35; });
      plot.update(dt, t);
      // il se tourne vers nous quand on le regarde de face
      plot.g.rotation.y = Math.PI + (mode === 'large' || (mode === 'face' && evase()) ? -0.5 * mel : mode === 'face' || mode === 'salut' ? 0.42 * mel : 0);
      if (!tire) { glis += vglis; vglis *= Math.pow(0.02, dt); if (Math.abs(vglis) < 0.002) vglis = 0; if (mode === 'face') { orb *= Math.pow(0.12, dt); } } 
      if (suis) { glis += (halte - 1.5 - glis) * (1 - Math.exp(-dt * 4)); vglis = 0; if (Math.abs(but - pos) < 0.05 && Math.abs(halte - 1.5 - glis) < 0.02) suis = false; }
      if (mode === 'survol') { let n = 0, b = 1e9; for (let i = 0; i < N; i++) { const d = Math.abs(aS[i] - 1.5 - pos - glis); if (d < b) { b = d; n = i; } } if (!tire && !suis && Math.abs(vglis) < 0.04) { const c = aS[n] - 1.5 - pos; if (Math.abs(c - glis) > 0.01) glis += (c - glis) * (1 - Math.exp(-dt * 7)); vglis = 0; } if (W.auBord && n !== centre) { centre = n; W.auBord(n); } }
      glis = clamp(glis, aS[0] - 3 - pos, aS[N - 1] - pos);
      const q = POSE[mode](), C = K.camera(), sw = V(Math.sin(t * 0.31) * 0.1, Math.sin(t * 0.43) * 0.05, 0);
      if (mel < 1 && de) { cam.p.copy(de.p).lerp(q.p, mel); cam.t.copy(de.t).lerp(q.t, mel); cam.f = lerp(de.f, q.f, mel); } else { const k = mode === 'survol' && !tire ? 1 - Math.exp(-dt * 9) : 1; cam.p.lerp(q.p, k); cam.t.lerp(q.t, k); cam.f = q.f; }
      C.position.copy(cam.p).add(sw); C.lookAt(cam.t); K.setFov(cam.f);
      const ce = mode === 'survol' ? cam.t : o; sun.target.position.set(Math.round(ce.x), ce.y, Math.round(ce.z)); sun.position.copy(sun.target.position).add(SOLH);
      // de loin, une borne grandit : on lit toujours son numéro ; celle qu'on regarde est la plus grande
      const su = mode === 'survol' ? Math.min(1, mel) : 0, cz = C.position.z;
      // de face, une borne qui tomberait juste derrière la tête de Plot s'efface : il se découpe sur le paysage
      const faceA = su ? null : mode === 'face' || mode === 'large' || mode === 'salut' ? Math.atan2(o.x - C.position.x, o.z - cz) : null, sec = frais > 0; if (frais) frais--;
      B.forEach((b, i) => {
        const g = b.g, dz = Math.abs(g.position.z - cz); g.visible = su ? cz - g.position.z > -2 && dz < 125 : dz < 95; b.t += dt; b.neuf += dt; if (!g.visible) return;
        const D = C.position.distanceTo(g.position), v = lerp(i === moi ? 2 : 1.65, (i === centre ? 2.5 : 2) * clamp(Math.pow(D / 26, 0.72), 1, 2.3), su); b.k += (v - b.k) * (mel < 1 || b.k === 1 ? 1 : 1 - Math.exp(-dt * 9));
        let q1 = 1; if (faceA !== null && i !== moi) { const e = Math.atan2(g.position.x - C.position.x, g.position.z - cz) - faceA, ec = Math.abs(Math.atan2(Math.sin(e), Math.cos(e))); if (ec < 0.1 + 0.5 * v / Math.max(D, 4)) q1 = 0; } b.f = sec || b.f === undefined ? q1 : b.f + (q1 - b.f) * (1 - Math.exp(-dt * 9)); if (b.f < 0.02) { g.visible = false; return; }
        g.scale.setScalar(b.k * ressort(b.t) * b.f); if (b.coche.visible) b.coche.rotation.y = b.neuf < 0.9 ? (1 - lisse(0, 0.9, b.neuf)) * Math.PI * 4 : 0;
      });
      if (B[moi]) { const b = B[moi], u = W.calme ? 0.35 : (t % 1.9) / 1.9; anneau.visible = su > 0.02 && b.g.visible; anneau.position.copy(b.g.position); anneau.position.y += 0.07; anneau.scale.setScalar(b.k * (0.8 + u * 0.75)); anneauM.opacity = su * (W.calme ? 0.8 : 0.9 * (1 - u) * lisse(0, 0.12, u)); }
      rouleTrafic(dt, su, pos + glis);
      if (mer) { mer.tx.offset.set(t * 0.012, t * 0.02); mer.ecume.position.x = Math.sin(t * 0.7) * 0.35; }
      for (const v of vies) { v.o.visible = Math.abs(v.o.position.z - cz) < 175 && (v.k !== 'ballon' || mode === 'survol' || mode === 'face'); if (!v.o.visible || W.calme) continue; if (v.k === 'ballon') { v.o.position.y = v.y + Math.sin(t * 0.42 + v.p) * 0.7; v.o.position.x = v.x + Math.sin(t * 0.19 + v.p) * 1.4; v.o.rotation.y = v.p + t * 0.05; } else { v.o.rotation.z = Math.sin(t * 0.9 + v.p) * 0.05; v.o.position.x = v.x + Math.sin(t * 0.1 + v.p) * 4; } }
      // un portique qui passerait devant la caméra s'efface ; de loin, son panneau se tourne vers nous
      vuP += ((mode === 'face' || mode === 'large' || mode === 'salut' || mode === 'borne' ? 0 : 1) - vuP) * (1 - Math.exp(-dt * 9));   // de face, pas de poteau derrière la tête de Plot, ni le dos gris d'un panneau (Lina, à la fin de sa vidéo)
      for (const p of P) { const dz = cz - p.z, o = (mode === 'survol' ? lisse(15, 21, dz) : lisse(3, 6, Math.abs(dz))) * vuP; p.g.visible = o > 0.01 && dz < 170 && dz > -60; if (!p.g.visible) continue; p.m.opacity = p.acier.opacity = o; p.g.children[0].castShadow = o > 0.6; const l = lerp(1, clamp(Math.pow(Math.max(0, dz) / 34, 0.55), 1, 1.75), su); p.tete.scale.setScalar(l); p.tete.position.y = 5.5 + (l - 1) * 1.1; p.tete.rotation.x = -0.24 * su; }
      // on ne dessine que ce qu'on regarde : devant nous sur la carte, derrière la voiture quand on la voit de face
      const zc = -C.position.z, av = mode === 'survol' && mel >= 1 ? [6, 138] : mode === 'depart' || mel < 1 ? [90, 160] : [128, 22]; for (const l of lots) l[0].visible = l[2] > zc - av[0] && l[1] < zc + av[1];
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
