/* La route des leçons de panneaux : une départementale entre deux champs, sans fin.
   Quatre tronçons de 75 m défilent et reviennent au loin, dans la brume : la voiture avance, le décor ne se répète jamais à vue. */
import * as THREE from 'three';
import * as K3 from './modeles.js';
import { V, rng, geo, mat, std, canvas, ciel, CIELS, solM, vent, defile } from './modeles.js';

const LONG = 75, NB = 4, SPAN = LONG * NB, PERIODE = 13;   // marquage : trait de 3 m tous les 13 m (T1), rive 3 m sur 6,50 m (T2)

export function campagne(s, { canvasTex }) {
  s.fog = new THREE.Fog(0xE6EFF2, 70, 285);
  const sky = ciel(330), u = sky.userData.u; s.add(sky);
  u.top.value.set(CIELS.jour[0]); u.mid.value.set(CIELS.jour[1]); u.hor.value.set(CIELS.jour[2]); u.sunDir.value.set(-0.45, 0.62, 0.64).normalize();
  // sols : même grain que le simulateur, calé sur la route
  const plan = (w, L, m, x, y, z) => { const p = new THREE.Mesh(new THREE.PlaneGeometry(w, L), m); p.rotation.x = -Math.PI / 2; p.position.set(x, y, z); p.receiveShadow = true; s.add(p); return p; };
  plan(700, 700, solM(K3.herbeT(), 4.8, { color: 0x8FBF6A, roughness: 1 }), 0, -0.02, -120);
  const rive = solM(K3.herbeT(), 2.4, { color: 0xC4BE9C, roughness: 1 });
  for (const sx of [-4.4, 4.4]) plan(1.5, 400, rive, sx, 0.004, -190);
  const rc = canvas(512, 1024, (x, w, h) => {
    x.fillStyle = '#74726F'; x.fillRect(0, 0, w, h);
    for (const cx of [w * 0.25, w * 0.75]) for (const k of [-1, 1]) { const X = cx + k * 35, g = x.createLinearGradient(X - 26, 0, X + 26, 0); g.addColorStop(0, 'rgba(52,54,60,0)'); g.addColorStop(0.5, 'rgba(52,54,60,.17)'); g.addColorStop(1, 'rgba(52,54,60,0)'); x.fillStyle = g; x.fillRect(X - 26, 0, 52, h); }
    const m = h / PERIODE; x.fillStyle = '#F4F4EF';
    x.fillRect(w / 2 - 5, 0, 10, 3 * m); for (const y of [0, 6.5]) for (const X of [16, w - 28]) x.fillRect(X, y * m, 12, 3 * m);
  });
  const roadT = canvasTex(rc); roadT.wrapS = roadT.wrapT = THREE.RepeatWrapping; roadT.repeat.set(1, 400 / PERIODE); roadT.anisotropy = 8;
  plan(7.4, 400, solM(K3.grainT(), 1.6, { map: roadT, roughness: 0.86, metalness: 0.02, envMapIntensity: 0.55 }, 0.85), 0, 0.006, -190);
  // collines : elles ferment l'horizon, bleutées par la distance
  const hm = new THREE.MeshStandardMaterial({ color: 0xA6C4B4, roughness: 1, vertexColors: true, fog: false });
  for (let i = 0; i < 18; i++) { const h = new THREE.Mesh(K3.collineG(), hm), a = -1.5 + i * 0.176; h.position.set(Math.sin(a) * 290, -3, -Math.cos(a) * 290); h.scale.set(66 + (i * 37) % 60, 9 + (i * 13) % 17, 40); h.rotation.y = -a; s.add(h); }

  // tronçons
  const o = new THREE.Object3D(), col = new THREE.Color(), VERTS = [0x7FBE55, 0x6FB04C, 0x8CC75E, 0x62A548], CHAMPS = [0xEBCF72, 0xB7D06A, 0xE8D94F, 0x9CC95F, 0xC9A877];
  const troncons = [];
  for (let n = 0; n < NB; n++) {
    const g = new THREE.Group(), r = rng(71 + n * 17); s.add(g);
    const inst = (G, M, L, cast) => { if (!L.length) return; const im = new THREE.InstancedMesh(G, M, L.length); L.forEach((it, i) => { o.position.set(it[0], it[1], it[2]); o.rotation.set(0, it[6] || 0, 0); o.scale.set(it[3], it[4], it[5]); o.updateMatrix(); im.setMatrixAt(i, o.matrix); if (it[7] !== undefined) im.setColorAt(i, col.set(it[7])); }); im.castShadow = !!cast; im.receiveShadow = true; im.computeBoundingSphere(); g.add(im); };
    const vert = () => VERTS[(r() * VERTS.length) | 0], h0 = [], h1 = [], troncs = [], bush = [], haies = [], champs = [], bottes = [], taches = [], sapins = [], fleurs = [], balises = [], mais = [[], [], []];
    for (const sd of [-1, 1]) {
      // les champs, bordés de haies
      const w = 26 + r() * 14, c = CHAMPS[(r() * CHAMPS.length) | 0], x0 = sd * (12.5 + w / 2);
      champs.push([x0, 0.01, -LONG / 2, w, 0.05, LONG - 3, 0, c]);
      for (let z = 0; z < LONG; z += 2.4) if (r() < 0.86) haies.push([sd * 11.4, 0.5, -z, 1.5, 0.95, 1.05, Math.PI / 2 + (r() - 0.5) * 0.2, vert()]);
      if (c === 0xEBCF72 || c === 0xE8D94F) for (let k = 0; k < 4; k++) { const bx = sd * (16 + r() * (w - 8)), bz = -(6 + r() * (LONG - 12)); bottes.push([bx, 0.68, bz, 1, 1, 1, r() * 3]); taches.push([bx, 0.06, bz, 2.1, 1, 2.1]); }
      for (let z = 3; z < LONG; z += 6 + r() * 8) {
        const x = sd * (13 + r() * 24), k = 1.7 + r() * 1.2, H = 1.7 + r() * 0.8;
        if (r() < 0.28) { const hh = 5 + r() * 5; sapins.push([x, hh * 0.43, -z, 1.5 + r(), hh, 1.5 + r(), r() * 6, 0x4F9152]); taches.push([x, 0.07, -z, 3.6, 1, 3.6]); }
        else { (r() < 0.5 ? h0 : h1).push([x, H + k * 0.72, -z, k, k, k, r() * 6, vert()]); troncs.push([x, H / 2, -z, 0.8 + k * 0.28, H + 0.5, 0.8 + k * 0.28, r() * 6]); taches.push([x, 0.07, -z, k * 1.5, 1, k * 1.5]); }
      }
      for (let z = 1; z < LONG; z += 5 + r() * 9) { const k = 0.5 + r() * 0.5; bush.push([sd * (7.4 + r() * 2.6), 0.4 * k, -z, k, 0.85 * k, k, r() * 6, vert()]); }
      for (let q = 0; q < 26; q++) fleurs.push([sd * (5.6 + r() * 4.6), 0.16, -r() * LONG, 0.09 + r() * 0.05, 0.12, 0.09 + r() * 0.05, 0, [0xE8483B, 0xFFFFFF, 0xF5C93C, 0x8E6FE0][(r() * 4) | 0]]);
      for (let z = sd > 0 ? 6 : 12; z < LONG; z += 12.5) balises.push([sd * 4.7, 0.5, -z, 1, 1, 1]);
    }
    if (n % 2 === 0) { const sd = n ? -1 : 1; mais[(r() * 3) | 0].push([sd * 19, 0, -LONG * 0.55, 1.15, 1.15, 1.15, (sd > 0 ? Math.PI : 0) + 0.2]); }
    inst(geo('cube1', () => new THREE.BoxGeometry(1, 1, 1)), mat('fieldM', () => solM(K3.sillonT(), 2.4, { color: 0xffffff, roughness: 1 }, 0.62)), champs);
    inst(K3.haieG(), K3.feuillageM(), haies); inst(K3.houppier(0), K3.feuillageM(), h0, true); inst(K3.houppier(1), K3.feuillageM(), h1, true); inst(K3.tronc(), K3.troncM(), troncs, true);
    inst(K3.buissonG(), K3.feuillageM(), bush, true); inst(K3.sapinG(), K3.sapinM(), sapins, true); inst(K3.botteG(), K3.vc(), bottes, true);
    inst(geo('fleurP', () => new THREE.SphereGeometry(1, 7, 5)), mat('fleurM', () => std(0xffffff, { roughness: 0.8 })), fleurs);
    inst(geo('balise0', () => K3.fusion([[new THREE.CylinderGeometry(0.07, 0.08, 1, 12), 0xF8F8F5], [new THREE.CylinderGeometry(0.078, 0.078, 0.14, 12), 0x23272F, [0, 0.3, 0]], [new THREE.CylinderGeometry(0.081, 0.081, 0.05, 12), 0xE33B2E, [0, 0.3, 0]]])), K3.vc(), balises, true);
    mais.forEach((L, k) => inst(K3.maisonG(k), K3.maisonM(), L, true));
    if (taches.length) { inst(K3.ombreGeo(), K3.ombreMat(), taches); g.children[g.children.length - 1].renderOrder = 2; }
    g.position.z = 10 - n * LONG; troncons.push(g);
  }
  // lumière : le même soleil chaud que partout ailleurs, dans notre dos
  s.add(new THREE.HemisphereLight(0xF0F4FF, 0xB9AF98, 1.15));
  const sun = new THREE.DirectionalLight(0xFFF1DC, 3.0); sun.position.set(-25, 76, 26); sun.target.position.set(1, 0, -14); sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.035; sun.shadow.radius = 2.2; Object.assign(sun.shadow.camera, { left: -24, right: 24, top: 30, bottom: -30, near: 10, far: 160 }); s.add(sun, sun.target);
  let dist = 0;
  return {
    avance(dz, t) {
      vent.value = t; dist += dz; defile.value = dist % 48; roadT.offset.y = (dist / PERIODE) % 1;
      for (const g of troncons) { g.position.z += dz; if (g.position.z - LONG > 12) g.position.z -= SPAN; }
    }
  };
}
