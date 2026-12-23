/* Pare-Brise — le poste de conduite, en vraie 3D.
   Il est dessiné par-dessus la route, dans sa propre scène et avec sa propre caméra : il garde toujours la même place à
   l'écran, quel que soit le zoom de la vue. Le volant tourne quand la voiture change de voie, le compteur affiche la vitesse,
   les témoins suivent les feux, et le rétroviseur montre vraiment ce qui se passe derrière. */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { V, lerp, clamp, canvas, fusion } from './modeles.js';

const RB = (w, h, d, r = 0.05, s = 3) => new RoundedBoxGeometry(w, h, d, s, r);
const LARGE = 10;                                   // largeur du poste, en unités : 10 = la largeur de l'écran (560 px au plus)

export function buildCockpit(K, monde) {
  const s = new THREE.Scene(), cam = new THREE.PerspectiveCamera(28, 1, 0.1, 60), DIST = 14;
  cam.position.z = DIST;
  const bas = new THREE.Group(), haut = new THREE.Group(); s.add(bas, haut);
  const hemi = new THREE.HemisphereLight(0xE4EEFF, 0x6D675C, 1.5), sun = new THREE.DirectionalLight(0xFFF1DC, 2.4); sun.position.set(-5, 9, 6); s.add(hemi, sun);

  const mousse = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.78, metalness: 0.0 }), laque = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.32, metalness: 0.25 });
  /* la planche : une vague douce, plus haute devant le conducteur, qui file vers la console */
  const crete = x => 3.0 + 0.62 * Math.exp(-Math.pow(x / 2.3, 4)) + 0.12 * Math.cos(x * 0.5) - 0.012 * x * x;
  const planche = (() => {
    const pos = [], idx = [], nx = 72, prof = [[0, -4.2], [0.3, -2.0], [0.62, -0.5], [0.8, 0], [0.92, 0.14], [1, 0.02], [1.0, -0.4]];   // [avancée vers nous → loin, hauteur relative]
    for (let i = 0; i <= nx; i++) { const x = -7 + 14 * i / nx, y = crete(x); prof.forEach(([a, h]) => pos.push(x, y + h * (h > 0 ? 1 : 1.35), lerp(2.6, -2.4, a) - 0.03 * x * x)); }
    const m = prof.length; for (let i = 0; i < nx; i++) for (let j = 0; j < m - 1; j++) { const a = i * m + j, b = a + 1, c = a + m, d = c + 1; idx.push(a, c, b, b, c, d); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
  })();
  const P = [[planche, (x, y, z, ny) => (ny > 0.55 ? 0x39404C : 0x2B313C)]];
  // un jonc clair, le long de la planche : la signature de l'habitacle
  { const pts = []; for (let i = 0; i <= 40; i++) { const x = -6.6 + 13.2 * i / 40; pts.push(V(x, crete(x) - 0.92, 0.95 - 0.03 * x * x)); } P.push([new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 90, 0.035, 8), 0xD9C7AE]); }
  bas.add(new THREE.Mesh(fusion(P), mousse));
  // aérateurs
  const aer = []; for (const x of [-4.35, 3.05, 4.55]) { aer.push([RB(1.12, 0.62, 0.3, 0.16), 0x151A22, [x, crete(x) - 1.45, 1.28 - 0.03 * x * x], [-0.5, 0, 0]]); for (let k = 0; k < 3; k++) aer.push([RB(0.92, 0.045, 0.1, 0.02, 1), 0x4B5563, [x, crete(x) - 1.62 + k * 0.17, 1.42 - k * 0.07 - 0.03 * x * x], [-0.5, 0, 0]]); }
  bas.add(new THREE.Mesh(fusion(aer), laque));

  /* le combiné, sous sa visière : vitesse, jauges, témoins */
  const cC = canvas(640, 260, () => {}), cx = cC.getContext('2d'), cT = new THREE.CanvasTexture(cC); cT.colorSpace = THREE.SRGBColorSpace; cT.anisotropy = 4;
  const POL = '-apple-system, "SF Pro Display", "Inter Variable", Arial, sans-serif';
  let cle = '';
  function combine(kmh, l, clig, moteur) {
    const k = [kmh, l.croisement, l.route, l.position, l.brouillardAv, l.brouillardAr, clig, l.voyant].join(); if (k === cle) return; cle = k;
    const x = cx, w = 640, h = 260; x.clearRect(0, 0, w, h); x.fillStyle = '#0B0F16'; x.beginPath(); x.roundRect ? x.roundRect(0, 0, w, h, 60) : x.rect(0, 0, w, h); x.fill();
    // l'arc de vitesse : 0 à 130, il se remplit
    const A0 = Math.PI * 0.8, A1 = Math.PI * 2.2, a = A0 + (A1 - A0) * clamp(kmh / 140, 0, 1);
    x.lineCap = 'round'; x.lineWidth = 15; x.strokeStyle = 'rgba(255,255,255,.12)'; x.beginPath(); x.arc(w / 2, 152, 108, A0, A1); x.stroke();
    if (kmh > 0) { const g = x.createLinearGradient(w / 2 - 110, 0, w / 2 + 110, 0); g.addColorStop(0, '#5AA0FF'); g.addColorStop(1, '#0A66FF'); x.strokeStyle = g; x.beginPath(); x.arc(w / 2, 152, 108, A0, Math.max(A0 + 0.02, a)); x.stroke(); }
    x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = `700 104px ${POL}`; x.fillText(String(kmh), w / 2, 146); x.font = `600 24px ${POL}`; x.fillStyle = 'rgba(255,255,255,.6)'; x.fillText('km/h', w / 2, 206);
    const fl = (X, d, on) => { x.fillStyle = on ? '#34D86B' : 'rgba(255,255,255,.13)'; x.beginPath(); x.moveTo(X + d * 30, 66); x.lineTo(X - d * 2, 40); x.lineTo(X - d * 2, 54); x.lineTo(X - d * 26, 54); x.lineTo(X - d * 26, 78); x.lineTo(X - d * 2, 78); x.lineTo(X - d * 2, 92); x.closePath(); x.fill(); };
    fl(112, -1, clig === 'g' || clig === 'gd'); if (!l.voyant) fl(w - 112, 1, clig === 'd' || clig === 'gd');
    // témoins de feux
    const t = [[l.croisement, '#34D86B', 96, 0.35], [l.route, '#4C8DFF', 148, 0], [l.brouillardAv, '#34D86B', w - 148, 0.35], [l.brouillardAr, '#FFB020', w - 96, 0]];
    t.forEach(([on, c, X, inc]) => { x.strokeStyle = x.fillStyle = on ? c : 'rgba(255,255,255,.13)'; x.lineWidth = 5; x.beginPath(); x.arc(X, 162, 15, Math.PI * 0.5, Math.PI * 1.5); x.closePath(); x.fill(); for (let q = -1; q <= 1; q++) { x.beginPath(); x.moveTo(X + 8, 162 + q * 10); x.lineTo(X + 26, 162 + q * 10 + inc * 26); x.stroke(); } });
    // voyant : une burette rouge (pression d'huile) ou un moteur orange, en grand, à droite du cadran
    if (l.voyant) {
      const X = w - 122, Y = 112, h2 = l.voyant === 'huile'; x.fillStyle = h2 ? 'rgba(255,59,48,.22)' : 'rgba(255,159,10,.2)'; x.beginPath(); x.arc(X, Y, 50, 0, 7); x.fill(); x.fillStyle = x.strokeStyle = h2 ? '#FF4338' : '#FFA51F'; x.lineWidth = 5; x.save(); x.translate(X, Y); x.scale(2.3, 2.3);
      if (h2) { x.beginPath(); x.moveTo(-14, 2); x.lineTo(3, 2); x.lineTo(12, -5); x.lineTo(16, -4); x.lineTo(7, 9); x.lineTo(-14, 9); x.closePath(); x.fill(); x.lineWidth = 2.4; x.beginPath(); x.moveTo(-9, 2); x.lineTo(-9, -4); x.lineTo(-2, -4); x.lineTo(-2, 2); x.stroke(); x.beginPath(); x.arc(16, 4, 2, 0, 7); x.fill(); }
      else { x.beginPath(); [[-12, -4], [-8, -4], [-8, -8], [1, -8], [1, -5], [5, -5], [8, -2], [11, -2], [11, -5], [13, -5], [13, 7], [11, 7], [11, 4], [8, 4], [5, 9], [-8, 9], [-8, 5], [-12, 5]].forEach(([a, b], i) => (i ? x.lineTo(a, b) : x.moveTo(a, b))); x.closePath(); x.fill(); }
      x.restore();
    }
    x.fillStyle = 'rgba(255,255,255,.5)'; x.font = `600 20px ${POL}`; x.fillText('Auto-école', 122, 218); x.fillText(moteur || '', w - 122, 218); cT.needsUpdate = true;
  }
  const ecran = new THREE.Mesh(new THREE.PlaneGeometry(3.86, 1.568), new THREE.MeshBasicMaterial({ map: cT, transparent: true, toneMapped: false })); ecran.position.set(0, 2.78, 1.42); ecran.rotation.x = -0.2; bas.add(ecran);
  const visiere = (() => { const pos = [], idx = [], n = 40; for (let i = 0; i <= n; i++) { const t = i / n, a = Math.PI * (1 - t), X = Math.cos(a) * 2.12, Y = 2.62 + Math.pow(Math.sin(a), 0.55) * 1.06; pos.push(X, Y, 1.9, X * 1.05, Y + 0.09, 1.86, X * 1.12, Y + 0.02, 0.2, X * 1.0, Y - 0.12, 1.4); } for (let i = 0; i < n; i++) for (const [p, q] of [[0, 1], [1, 2], [3, 0]]) { const a = i * 4 + p, b = i * 4 + q, c = a + 4, d = b + 4; idx.push(a, c, b, b, c, d); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g; })();
  const visM = mousse.clone(); visM.side = THREE.DoubleSide; bas.add(new THREE.Mesh(fusion([[visiere, 0x242A34]]), visM));

  /* l'écran central : l'itinéraire du jour */
  { const t = new THREE.CanvasTexture(canvas(512, 320, (x, w, h) => { x.fillStyle = '#E9F0E4'; x.fillRect(0, 0, w, h); x.strokeStyle = '#fff'; x.lineCap = 'round'; for (const [a, b, c, d, l] of [[0, 90, 512, 60, 26], [0, 240, 512, 270, 26], [120, 0, 150, 320, 22], [390, 0, 350, 320, 22]]) { x.lineWidth = l; x.beginPath(); x.moveTo(a, b); x.lineTo(c, d); x.stroke(); } x.fillStyle = '#BFE3B4'; x.beginPath(); x.arc(250, 165, 46, 0, 7); x.fill(); x.strokeStyle = '#0A66FF'; x.lineWidth = 16; x.lineJoin = 'round'; x.beginPath(); x.moveTo(150, 330); x.lineTo(136, 88); x.lineTo(372, 70); x.lineTo(392, -10); x.stroke(); x.fillStyle = '#fff'; x.beginPath(); x.arc(145, 232, 25, 0, 7); x.fill(); x.fillStyle = '#0A66FF'; x.beginPath(); x.moveTo(145, 214); x.lineTo(158, 246); x.lineTo(145, 238); x.lineTo(132, 246); x.fill(); })); t.colorSpace = THREE.SRGBColorSpace;
    const g = new THREE.Group(); g.position.set(4.25, 2.52, 1.0); g.rotation.set(-0.16, -0.2, 0); g.add(new THREE.Mesh(fusion([[RB(2.5, 1.62, 0.16, 0.14, 4), 0x10141B]]), laque)); const e = new THREE.Mesh(new THREE.PlaneGeometry(2.28, 1.42), new THREE.MeshBasicMaterial({ map: t, toneMapped: false })); e.position.z = 0.085; g.add(e); bas.add(g); s.userData.nav = e.material; }

  /* le volant : jante gainée, trois branches, moyeu */
  const volant = new THREE.Group(); volant.position.set(0, 0.1, 3.1); volant.rotation.x = -0.36; bas.add(volant);
  const roue = new THREE.Group(); volant.add(roue);
  { const N = 0x1C2129, C = 0x2B323D, A = 0xAEB6C2, br = a => { const c = Math.cos(a), q = Math.sin(a); return new THREE.CatmullRomCurve3([V(c * 0.5, q * 0.42, -0.06), V(c * 1.25, q * 1.2, -0.02), V(c * 2.12, q * 2.12, 0)]); };
    roue.add(new THREE.Mesh(fusion([[new THREE.TorusGeometry(2.2, 0.185, 18, 90), N], ...[0.02, Math.PI - 0.02].map(a => [new THREE.TubeGeometry(br(a), 20, 0.24, 12), C, [0, 0, 0], [0, 0, 0], [1, 1, 0.6]]), [new THREE.TubeGeometry(br(-Math.PI / 2), 20, 0.26, 12), C, [0, 0, 0], [0, 0, 0], [1, 1, 0.6]],
      [new THREE.SphereGeometry(0.86, 36, 20), C, [0, -0.04, 0], [0, 0, 0], [1.06, 0.86, 0.34]], [new THREE.TorusGeometry(0.3, 0.03, 8, 32), A, [0, -0.02, 0.29]],
      ...[-1, 1].map(k => [RB(0.5, 0.3, 0.1, 0.05), 0x3D4654, [k * 1.32, 0.03, 0.12]]), ...[-1, 1].flatMap(k => [-0.12, 0.12].map(d => [new THREE.SphereGeometry(0.045, 8, 6), 0xC9D0DA, [k * 1.32 + d, 0.03, 0.18]]))]), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, metalness: 0.05 })));
    // les coutures : on voit le volant tourner
    roue.add(new THREE.Mesh(fusion([[new THREE.TorusGeometry(2.2, 0.19, 10, 8, 0.12).rotateZ(Math.PI / 2 - 0.06), 0x5AA0FF]]), mousse)); }
  // commodos
  bas.add(new THREE.Mesh(fusion([-1, 1].map(k => [new THREE.CapsuleGeometry(0.1, 1.1, 6, 14).rotateZ(Math.PI / 2), 0x20262F, [k * 2.55, 0.95, 2.2], [0, k * 0.3, k * 0.2]])), mousse));

  /* le rétroviseur : une vraie image de l'arrière, retournée comme dans un miroir */
  const rt = new THREE.WebGLRenderTarget(360, 128, { samples: 2, type: THREE.HalfFloatType }); rt.texture.colorSpace = THREE.NoColorSpace;
  const arr = new THREE.PerspectiveCamera(24, 360 / 128, 0.3, 150), glaceM = new THREE.MeshBasicMaterial({ map: rt.texture, toneMapped: true });
  const forme = (w, h, r) => { const q = new THREE.Shape(), x = -w / 2, y = -h / 2; q.moveTo(x + r, y); q.lineTo(x + w - r, y); q.quadraticCurveTo(x + w, y, x + w, y + r); q.lineTo(x + w * 0.985, y + h - r); q.quadraticCurveTo(x + w * 0.98, y + h, x + w * 0.98 - r, y + h); q.lineTo(x + w * 0.02 + r, y + h); q.quadraticCurveTo(x + w * 0.02, y + h, x + w * 0.015, y + h - r); q.lineTo(x, y + r); q.quadraticCurveTo(x, y, x + r, y); return q; };
  const glG = new THREE.ShapeGeometry(forme(3.9, 1.3, 0.34), 8); { const p = glG.attributes.position, u = glG.attributes.uv; for (let i = 0; i < p.count; i++) u.setXY(i, 0.5 - p.getX(i) / 3.9, 0.5 + p.getY(i) / 1.3); }
  const retro = new THREE.Group(); haut.add(retro);
  retro.add(new THREE.Mesh(fusion([[new THREE.ExtrudeGeometry(forme(4.2, 1.56, 0.44), { depth: 0.16, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 3, curveSegments: 8 }), 0x1A1F28, [0, 0, -0.2]], [new THREE.CylinderGeometry(0.1, 0.16, 0.3, 14), 0x1A1F28, [0, 0.92, -0.2]]]), mousse));
  const glace = new THREE.Mesh(glG, glaceM); glace.position.z = 0.03; retro.add(glace);

  let k = 0, but = 0, vol = 0, n = 0, clT = 0;
  let basR = null;
  const C = {
    scene: s, camera: cam, actif: () => k > 0.004, get k() { return k; },
    montre(on, net) { if (on && !but) n = 0; but = on ? 1 : 0; if (net) k = but; },
    meteo(m) {
      const nuit = m === 'nuit', gris = m === 'pluie' || m === 'brouillard'; hemi.intensity = nuit ? 0.62 : gris ? 1.25 : 1.35; sun.intensity = nuit ? 0.22 : gris ? 0.6 : 2.2; hemi.color.set(nuit ? 0x8C9CD0 : 0xE9F0FF);
      s.environment = null; s.userData.nav.color.setScalar(nuit ? 0.42 : 1);
    },
    /* appelé après la vue : place le poste dans la bande utile de l'écran, puis le dessine par-dessus */
    dessine(r, W, H, region, sim, dt, cadre) {
      k += (but - k) * (1 - Math.exp(-dt * 7)); if (Math.abs(but - k) < 0.002) k = but; if (k <= 0.004) return;
      const Pl = sim.player, L = sim.lightsCfg, u = 2 * DIST * Math.tan(THREE.MathUtils.degToRad(cam.fov / 2)) / H, larg = Math.min(W, 560), e = larg / LARGE * u, e3 = k * k * (3 - 2 * k);
      cam.aspect = W / H; cam.updateProjectionMatrix();
      if (but || basR === null) basR = C.pied || region.top + region.height;   // il se range vers le bas de l'écran, sans suivre la carte qui monte
      const yBas = (H / 2 - basR * H) * u, yHaut = (H / 2 - region.top * H) * u;
      bas.scale.setScalar(e); bas.position.set(0, yBas + 0.85 * e - (1 - e3) * 5.6 * e + cadre.tang * 5 * e, 0); bas.rotation.z = cadre.roul * 0.5;
      // sous la barre du haut (titre, progression), à droite : les loupes des panneaux restent à gauche
      const eh = Math.min(W, 430) / LARGE * u; haut.scale.setScalar(eh); haut.position.set(W / 2 * u - 2.45 * eh, yHaut - (C.marge ?? 132) * u + (1 - e3) * 6 * eh, 0);
      vol += (clamp(cadre.cap * 7 + cadre.virage, -1.9, 1.9) - vol) * (1 - Math.exp(-dt * 9)); roue.rotation.z = vol;
      clT += dt; const bat = Math.sin(clT * 8) > 0, cl = L.detresse ? 'gd' : L.clignotant; combine(Math.round(Pl.v * 3.6), L, cl && bat ? cl : '', '');
      retro.visible = !C.sansRetro;
      const ac = r.autoClear;
      if (retro.visible && (n++ % 3 === 0)) {
        // ce qui se passe derrière : une petite image, une fois sur trois, sans recalculer les ombres
        const au = r.shadowMap.autoUpdate, tm = r.toneMapping, cible = r.getRenderTarget(); r.shadowMap.autoUpdate = false; r.toneMapping = THREE.NoToneMapping;
        arr.position.set(Pl.x, 1.42, 1.2); arr.lookAt(Pl.x + 0.05, 1.05, 40); arr.updateMatrixWorld(); r.setRenderTarget(rt); r.clear(); r.render(monde(), arr); r.setRenderTarget(cible); r.shadowMap.autoUpdate = au; r.toneMapping = tm;
      }
      r.autoClear = false; r.clearDepth(); r.render(s, cam); r.autoClear = ac;
    }
  };
  combine(0, {}, '', '');
  if (typeof window !== 'undefined' && window.__expose) window.__retro = C;
  return C;
}
