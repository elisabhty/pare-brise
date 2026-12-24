/* Pare-Brise — moteur 3D (Three.js + bloom)
   Trois mondes : salle (salle de code), route (cours, examen, réflexe), studio (décodeur). */
import { qualite } from './qualite.js';
import { plaque, corpsMat, faceMat, matGeo } from './panneau3d.js';
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { buildSim } from './sim.js';
import { buildMonde } from './monde.js';
import { buildPiste } from './piste.js';
import { buildPlateau } from './plateau.js';
import { creerPassager } from './passager.js';
import { creerPlot } from './plot3d.js';
import { campagne } from './campagne.js';
import { temps, allure } from './allure.js';

const E = { ok: false };
window.Engine = E;

let renderer, composer, renderPass, bloom, camera, canvas;
let W = 1, H = 1, last = 0;
let region = { top: 0, height: 1 }, regTw = null, echelle = 0, cadence = 1 / 60;
let worldName = null;
const worlds = {};
let signFactory = () => '', signShape = () => 'rond', signContours = { rond: { p: null, r: 49 } };
const texCache = new Map();
const listeners = {};
const frameHooks = new Set();
const tweens = new Set(); let decal = 0, tenu = false;   // « decal » : ce que E.avance a déjà joué d'avance ; « tenu » : l'image reste celle d'avant
let slowFrames = 0, frameCount = 0, bloomOn = false, paused = false, hidden = false, hiRes = false, retailler = false;
/* résolution visée par monde (pixels de rendu par point) : les panneaux des leçons et du décodeur sont dessinés au grain de l'écran */
const FIN = { route: 3, studio: 3 }, Q = qualite();
const dprVoulu = () => Math.min(window.__dpr || (hiRes ? 3 : Math.max(1.5, (FIN[worldName] || 2.5) * Q.niveau)), window.devicePixelRatio || 1);
const wantBloom = () => bloom && bloom.strength >= 0.45 && Q.niveau > 0.7;

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const lerp = (a, b, t) => a + (b - a) * t;
const ease = {
  io: t => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
  out: t => 1 - Math.pow(1 - t, 3),
  back: t => { const c1 = 1.5, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); },
  lin: t => t
};
function tween(ms, fn, ez = ease.io) {
  return new Promise(res => tweens.add({ t0: temps() + decal, ms: Math.max(1, ms), fn, ez, res }));
}
function runTweens(now) {
  for (const t of [...tweens]) {
    const k = Math.max(0, Math.min(1, (now - t.t0) / t.ms));
    t.fn(t.ez(k), k);
    if (k >= 1) { tweens.delete(t); t.res(); }
  }
}
const sleep = ms => new Promise(r => setTimeout(r, ms));
function emit(n, d) { (listeners[n] || []).forEach(f => { try { f(d); } catch (e) {} }); }
E.on = (n, f) => { (listeners[n] = listeners[n] || []).push(f); };
E.onFrame = f => { frameHooks.add(f); return () => frameHooks.delete(f); };
E.setSignFactory = (f, decoupe, contours) => { signFactory = f; if (decoupe) signShape = decoupe; if (contours) signContours = contours; };

/* ---------- textures ---------- */
function canvasTex(c, srgb = true) {
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = renderer ? renderer.capabilities.getMaxAnisotropy() : 1;
  return t;
}
function radialCanvas(stops) {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const x = c.getContext('2d'); const g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  stops.forEach(([o, col]) => g.addColorStop(o, col));
  x.fillStyle = g; x.fillRect(0, 0, 128, 128); return c;
}
let RADIAL = null;
function svgToCanvas(svg, size) {
  return new Promise(res => {
    const img = new Image();
    img.onload = () => { const c = document.createElement('canvas'); c.width = c.height = size; c.getContext('2d').drawImage(img, 0, 0, size, size); res(c); };
    img.onerror = () => res(null);
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  });
}
/* Texture d'un panneau. En grand format (leçons, décodeur) : 1024 points, gardées en petit nombre pour ménager la mémoire du téléphone. */
const grandes = [];
function signTex(id, px = 512) {
  const cle = px > 512 ? id + '@' + px : id;
  if (px > 512) { const k = grandes.indexOf(cle); if (k >= 0) grandes.splice(k, 1); grandes.push(cle); while (grandes.length > 10) { const v = grandes.shift(), p = texCache.get(v); texCache.delete(v); if (p) p.then(r => r && r.tex.dispose()); } }
  if (texCache.has(cle)) return texCache.get(cle);
  const p = (async () => {
    const c = await svgToCanvas(signFactory(id, px), px);
    if (!c) return null;
    const tex = canvasTex(c); tex.generateMipmaps = true; tex.minFilter = THREE.LinearMipmapLinearFilter; return { tex };
  })();
  texCache.set(cle, p);
  return p;
}
E.preload = ids => Promise.all(ids.map(id => signTex(id)));

/* ---------- panneau 3D (tôle découpée, dos, mât : panneau3d.js) ---------- */
let signGeo, ringGeo;
const tole = id => { const n = signShape(id); return plaque(n, signContours[n]); };
function makeSign(id, size = 1, pole = 1, glow = 0.32, px = 512) {
  const g = new THREE.Group(); g.userData.id = id;
  const head = new THREE.Group(); head.position.y = pole + size / 2; g.add(head);
  const T = tole(id), front = new THREE.Mesh(T.face, faceMat(Math.min(1, 0.95 + glow * 0.16))), corps = new THREE.Mesh(T.corps, corpsMat());
  front.scale.setScalar(size); corps.scale.setScalar(size); corps.castShadow = true; front.visible = false;
  const halo = new THREE.Mesh(signGeo, new THREE.MeshBasicMaterial({ map: RADIAL, color: 0xffffff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
  halo.scale.setScalar(size * 2.1); halo.position.z = -0.06;
  head.add(halo, front, corps);
  if (pole > 0) {
    // le mât passe derrière la plaque et s'arrête sous son bord haut
    const p = new THREE.Mesh(matGeo(), corpsMat()), ph = pole + size * 0.7;
    p.scale.set(1, ph, 1); p.position.set(0, ph / 2, -0.105); p.castShadow = true; g.add(p);
  }
  front.userData.sign = g;
  Object.assign(g.userData, { front, corps, head, halo, size, pole, px });
  signTex(id, px).then(r => { if (!r || g.userData.id !== id) return; front.material.map = r.tex; front.material.needsUpdate = true; front.visible = true; });
  return g;
}
function swapSign(g, id) {
  g.userData.id = id;
  const { front, corps, px } = g.userData;
  return signTex(id, px).then(r => { if (!r || g.userData.id !== id) return; const T = tole(id); front.geometry = T.face; corps.geometry = T.corps; front.material.map = r.tex; front.material.needsUpdate = true; front.visible = true; });
}
function flashSign(g, color, ms = 900) {
  const h = g.userData.halo; h.material.color.set(color).multiplyScalar(2.2);
  return tween(ms, (e, k) => { h.material.opacity = Math.sin(Math.PI * Math.min(1, k * 1.15)) * 0.9; }, ease.lin);
}
function disposeObj(o) {
  o.traverse(n => {
    if (n.geometry && n.geometry !== signGeo && n.geometry !== ringGeo && !(n.geometry.userData && n.geometry.userData.partage)) n.geometry.dispose();
    if (n.material && !(n.material.userData && n.material.userData.partage)) n.material.dispose();
  });
}

/* ---------- contours néon ---------- */
const SHAPES = {
  tri: [[0, 0.56], [0.5, -0.3], [-0.5, -0.3]],
  triBas: [[-0.5, 0.3], [0.5, 0.3], [0, -0.56]],
  carre: [[-0.46, 0.46], [0.46, 0.46], [0.46, -0.46], [-0.46, -0.46]],
  losange: [[0, 0.58], [0.58, 0], [0, -0.58], [-0.58, 0]],
  octo: Array.from({ length: 8 }, (_, i) => { const a = Math.PI / 8 + i * Math.PI / 4; return [0.5 * Math.cos(a), 0.5 * Math.sin(a)]; }),
  cercle: Array.from({ length: 64 }, (_, i) => { const a = i / 64 * Math.PI * 2 + Math.PI / 2; return [0.5 * Math.cos(a), 0.5 * Math.sin(a)]; })
};
function neonShape(shape, color, barred) {
  const g = new THREE.Group();
  const pts = SHAPES[shape];
  const path = new THREE.CurvePath();
  for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length]; path.add(new THREE.LineCurve3(V(a[0], a[1], 0), V(b[0], b[1], 0))); }
  const col = new THREE.Color(color);
  const mat = new THREE.MeshBasicMaterial({ color: col.clone().multiplyScalar(1.5), toneMapped: false });
  const tube = new THREE.Mesh(new THREE.TubeGeometry(path, shape === 'cercle' ? 256 : 220, 0.012, 6, false), mat);
  tube.geometry.setDrawRange(0, 0);
  g.add(tube);
  const sh = new THREE.Shape(pts.map(p => new THREE.Vector2(p[0], p[1])));
  const fill = new THREE.Mesh(new THREE.ShapeGeometry(sh), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide }));
  fill.position.z = -0.01; g.add(fill);
  let bar = null;
  if (barred) {
    const bp = new THREE.CurvePath(); bp.add(new THREE.LineCurve3(V(-0.33, -0.33, 0.005), V(0.33, 0.33, 0.005)));
    bar = new THREE.Mesh(new THREE.TubeGeometry(bp, 30, 0.012, 6, false), mat.clone());
    bar.geometry.setDrawRange(0, 0); g.add(bar);
  }
  g.userData.draw = async () => {
    const n = tube.geometry.index.count;
    await tween(1300, e => tube.geometry.setDrawRange(0, Math.floor(n * e / 3) * 3), ease.io);
    if (bar) { const m = bar.geometry.index.count; await tween(420, e => bar.geometry.setDrawRange(0, Math.floor(m * e / 3) * 3), ease.out); }
    tween(700, e => { fill.material.opacity = 0.16 * e; });
  };
  return g;
}

/* =========================================================
   MONDE 1 — LA SALLE DE CODE
   ========================================================= */
function buildSalle() {
  const s = new THREE.Scene();
  s.background = new THREE.Color(0xE6EEFA);
  s.fog = new THREE.FogExp2(0xE6EEFA, 0.022);
  const ROWS = 8, PER = 6;
  const rowZ = r => -2.4 + r * 1.15, rowY = r => r * 0.3;
  const floorMat = new THREE.MeshStandardMaterial({ color: 0xE4D5BC, roughness: 0.7 });
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(40, 60), floorMat); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; s.add(floor);
  for (let r = 1; r < ROWS; r++) {
    const h = rowY(r);
    const step = new THREE.Mesh(new THREE.BoxGeometry(15, h, 1.15), floorMat); step.position.set(0, h / 2, rowZ(r)); step.receiveShadow = true; step.castShadow = true; s.add(step);
  }
  // sièges (instanciés)
  const seatMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.82 });
  const cushion = new RoundedBoxGeometry(0.52, 0.14, 0.5, 2, 0.05), backG = new RoundedBoxGeometry(0.54, 0.68, 0.12, 2, 0.06), arm = new RoundedBoxGeometry(0.06, 0.32, 0.5, 1, 0.025);
  const seats = [];
  for (let r = 0; r < ROWS; r++) for (const side of [-1, 1]) for (let k = 0; k < PER; k++) seats.push({ r, x: side * (0.95 + k * 0.64), y: rowY(r), z: rowZ(r), me: r === 2 && side === 1 && k === 0 });
  const others = seats.filter(t => !t.me);
  const imC = new THREE.InstancedMesh(cushion, seatMat, others.length), imB = new THREE.InstancedMesh(backG, seatMat, others.length), imA = new THREE.InstancedMesh(arm, seatMat, others.length);
  const m4 = new THREE.Matrix4();
  others.forEach((t, i) => {
    m4.makeTranslation(t.x, t.y + 0.45, t.z); imC.setMatrixAt(i, m4);
    m4.makeTranslation(t.x, t.y + 0.8, t.z + 0.24); imB.setMatrixAt(i, m4);
    m4.makeTranslation(t.x + 0.3, t.y + 0.55, t.z); imA.setMatrixAt(i, m4);
  });
  const tint = new THREE.Color();
  others.forEach((t, i) => { tint.setHSL(0.615, 0.72, 0.45 + ((i * 53) % 7) / 120); imC.setColorAt(i, tint); imB.setColorAt(i, tint); imA.setColorAt(i, tint); });
  [imC, imB, imA].forEach(m => { m.castShadow = true; m.receiveShadow = true; });
  s.add(imC, imB, imA);
  const me = seats.find(t => t.me);
  const meMat = new THREE.MeshStandardMaterial({ color: 0xFF7A1A, emissive: 0xFF6A00, emissiveIntensity: 0.6, roughness: 0.5 });
  const meC = new THREE.Mesh(cushion, meMat); meC.position.set(me.x, me.y + 0.45, me.z);
  const meB = new THREE.Mesh(backG, meMat); meB.position.set(me.x, me.y + 0.8, me.z + 0.24);
  s.add(meC, meB);
  const meLight = new THREE.PointLight(0xFF8A30, 2, 4, 2); meLight.position.set(me.x, me.y + 1.4, me.z + 0.4); s.add(meLight);
  // élèves (silhouettes)
  const occupied = others.filter((t, i) => ((i * 7919) % 13) < 6 && !(t.r === 2 && Math.abs(t.x - me.x) < 0.7));
  const bodyG = new THREE.CapsuleGeometry(0.2, 0.34, 4, 10), headG = new THREE.SphereGeometry(0.135, 14, 10), hairG = new THREE.SphereGeometry(0.143, 14, 7, 0, Math.PI * 2, 0, Math.PI * 0.55);
  const stuMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.8 });
  const imS = new THREE.InstancedMesh(bodyG, stuMat, occupied.length), imH = new THREE.InstancedMesh(headG, stuMat, occupied.length), imR = new THREE.InstancedMesh(hairG, stuMat, occupied.length);
  const SHIRT = [0x3D7BFF, 0xFF7A1A, 0x2FA37A, 0xE5484D, 0x8E5CF6, 0xF2B233, 0x0EA5E9, 0xF4F6FA, 0x2E3440], SKIN = [0xF1C9A5, 0xE0AC85, 0xC68863, 0x8D5A3B, 0xF5D6BC], HAIR = [0x2B1D16, 0x4A3222, 0x111111, 0x8A5A2B, 0xC9A06A];
  occupied.forEach((t, i) => { const sc = 0.92 + ((i * 37) % 10) / 60, x = t.x + ((i % 3) - 1) * 0.03, q = new THREE.Quaternion();
    m4.compose(V(x, t.y + 0.88 * sc, t.z + 0.06), q, V(sc, sc, sc * 0.85)); imS.setMatrixAt(i, m4); imS.setColorAt(i, tint.set(SHIRT[(i * 7) % SHIRT.length]));
    m4.compose(V(x, t.y + 0.88 * sc + 0.52 * sc, t.z + 0.04), q, V(sc, sc, sc)); imH.setMatrixAt(i, m4); imH.setColorAt(i, tint.set(SKIN[(i * 5) % SKIN.length]));
    m4.compose(V(x, t.y + 0.88 * sc + 0.535 * sc, t.z + 0.06), new THREE.Quaternion().setFromEuler(new THREE.Euler(0.25, 0, 0)), V(sc, sc, sc)); imR.setMatrixAt(i, m4); imR.setColorAt(i, tint.set(HAIR[(i * 3) % HAIR.length])); });
  [imS, imH, imR].forEach(m => { m.castShadow = true; s.add(m); });
  // lumières de marches
  const ledMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(0x3D7BFF).multiplyScalar(1.2), toneMapped: false });
  const led = new THREE.BoxGeometry(0.22, 0.025, 0.04);
  for (let r = 0; r < ROWS; r++) for (const sx of [-0.55, 0.55]) { const l = new THREE.Mesh(led, ledMat); l.position.set(sx, rowY(r) + 0.02, rowZ(r) + 0.57); s.add(l); }
  // murs + bandeaux lumineux
  const wallMat = new THREE.MeshStandardMaterial({ color: 0xF1F5FC, roughness: 1 });
  for (const sx of [-7.6, 7.6]) {
    const w = new THREE.Mesh(new THREE.PlaneGeometry(60, 12), wallMat); w.rotation.y = sx < 0 ? Math.PI / 2 : -Math.PI / 2; w.position.set(sx, 6, 0); s.add(w);
    for (let i = 0; i < 6; i++) {
      const strip = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 2.6), new THREE.MeshBasicMaterial({ color: new THREE.Color(0xD4E8FF), toneMapped: false }));
      strip.rotation.y = sx < 0 ? Math.PI / 2 : -Math.PI / 2; strip.position.set(sx * 0.99, 3.1, -6 + i * 3); s.add(strip);
    }
  }
  // écran
  const SW = 9.6, SH = 5.4, SZ = -7.6, SY = 3.2;
  const posterC = document.createElement('canvas'); posterC.width = 1024; posterC.height = 576;
  const posterT = canvasTex(posterC);
  const screenMat = new THREE.MeshBasicMaterial({ map: posterT, toneMapped: false }); screenMat.color.setScalar(1.0);
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(SW, SH), screenMat); screen.position.set(0, SY, SZ); s.add(screen);
  const frame = new THREE.Mesh(new THREE.BoxGeometry(SW + 0.35, SH + 0.35, 0.1), new THREE.MeshStandardMaterial({ color: 0x1B2A4A })); frame.position.set(0, SY, SZ - 0.07); s.add(frame);
  const glow = new THREE.Mesh(new THREE.PlaneGeometry(16, 10), new THREE.MeshBasicMaterial({ map: RADIAL, color: 0x9DBBFF, transparent: true, opacity: 0.12, blending: THREE.AdditiveBlending, depthWrite: false }));
  glow.rotation.x = -Math.PI / 2; glow.position.set(0, 0.02, SZ + 3); s.add(glow);
  // projecteur + faisceau
  const P = V(0, 5.2, 8.6), S = V(0, SY, SZ);
  const proj = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.4, 0.6), new THREE.MeshStandardMaterial({ color: 0x2A3B5E })); proj.position.copy(P).add(V(0, 0, 0.35)); s.add(proj);
  const lens = new THREE.Mesh(new THREE.CircleGeometry(0.12, 24), new THREE.MeshBasicMaterial({ color: new THREE.Color(0xfff0d0).multiplyScalar(6), toneMapped: false })); lens.position.copy(P); s.add(lens);
  const L = P.distanceTo(S);
  const beamGeo = new THREE.CylinderGeometry(4.6, 0.1, L, 48, 1, true);
  const beamMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    uniforms: { uTime: { value: 0 } },
    vertexShader: `varying vec2 vUv; varying float vF; void main(){ vUv=uv; vec4 mv=modelViewMatrix*vec4(position,1.0); vec3 n=normalize(normalMatrix*normal); vF=abs(dot(n,normalize(-mv.xyz))); gl_Position=projectionMatrix*mv; }`,
    fragmentShader: `uniform float uTime; varying vec2 vUv; varying float vF; void main(){ float along=vUv.y; float a=0.03*(0.35+0.65*along)*smoothstep(0.05,0.75,vF)*(0.85+0.15*sin(uTime*1.7+vUv.x*40.0)); gl_FragColor=vec4(vec3(1.0,0.9,0.72)*a,a); }`
  });
  const beam = new THREE.Mesh(beamGeo, beamMat);
  beam.position.copy(P).lerp(S, 0.5);
  beam.quaternion.setFromUnitVectors(V(0, 1, 0), S.clone().sub(P).normalize());
  s.add(beam);
  // salle claire : écran LED, pas de projecteur ni de faisceau visibles
  proj.visible = false; lens.visible = false; beam.visible = false;
  // poussière dans le faisceau
  const N = 520, dp = new Float32Array(N * 3), seeds = [];
  for (let i = 0; i < N; i++) {
    const t = 0.3 + Math.random() * 0.66, rr = (0.1 + 4.3 * t) * 0.85 * Math.sqrt(Math.random()), a = Math.random() * Math.PI * 2;
    const base = P.clone().lerp(S, t); seeds.push({ base, rr, a, sp: 0.05 + Math.random() * 0.12, ph: Math.random() * 6 });
  }
  const dustGeo = new THREE.BufferGeometry(); dustGeo.setAttribute('position', new THREE.BufferAttribute(dp, 3));
  const dust = new THREE.Points(dustGeo, new THREE.PointsMaterial({ size: 0.02, color: 0xffffff, transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending, depthWrite: false }));
  s.add(dust); dust.visible = false;
  // lumières
  s.add(new THREE.HemisphereLight(0xFFFFFF, 0xB8C8E4, 1.6));
  const day = new THREE.DirectionalLight(0xFFF6EA, 1.9); day.position.set(-7, 12, 6); day.target.position.set(0, 0, -1); day.castShadow = true;
  day.shadow.mapSize.set(1024, 1024); day.shadow.bias = -0.0005; day.shadow.normalBias = 0.02; Object.assign(day.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, near: 1, far: 40 }); s.add(day, day.target);
  // plafond lumineux
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(16, 24), new THREE.MeshStandardMaterial({ color: 0xFBFAF7, roughness: 1, emissive: 0xFFF8EE, emissiveIntensity: 0.38 })); ceil.rotation.x = Math.PI / 2; ceil.position.set(0, 7.2, -1); s.add(ceil);
  const panelMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(0xffffff).multiplyScalar(1.15), toneMapped: false });
  for (let i = 0; i < 4; i++) for (const sx of [-3.2, 3.2]) { const pnl = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 1.1), panelMat); pnl.rotation.x = Math.PI / 2; pnl.position.set(sx, 7.18, -6 + i * 3.4); s.add(pnl); }
  const scrL = new THREE.PointLight(0xBCD3FF, 14, 20, 1.5); scrL.position.set(0, 3, SZ + 1.5); s.add(scrL);

  // Plot, le moniteur, à côté de l'écran
  const plot = creerPlot(); plot.g.scale.setScalar(1.55); plot.g.position.set(3.35, 0.5, SZ + 2.3); plot.g.rotation.y = -0.4; s.add(plot.g);
  { const e = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.2, 0.5, 48), new THREE.MeshStandardMaterial({ color: 0xFFFFFF, roughness: 0.6 })); e.position.set(3.35, 0.25, SZ + 2.3); e.receiveShadow = e.castShadow = true; s.add(e); } let dit = 2;
  // caméra
  const IDLE = { pos: V(0, 4.4, 10.4), target: V(0, 2.5, SZ), fov: 52 };
  const rig = { pos: IDLE.pos.clone(), target: IDLE.target.clone(), fov: IDLE.fov };
  const look = { yaw: 0, pitch: 0, vy: 0, vp: 0, drag: false };
  let mode = 'idle', t0 = 0;
  const seatEye = V(me.x, me.y + 1.2, me.z + 0.05);

  const W1 = {
    scene: s, plot,
    enter() { mode = 'idle'; dit = 0.5; },
    update(dt, t) {
      plot.update(dt, t); dit -= dt; if (dit < 0) { dit = 5 + Math.random() * 4; plot.joue(Math.random() < 0.7 ? 'tableau' : 'coucou'); }
      beamMat.uniforms.uTime.value = t;
      for (let i = 0; i < N; i++) {
        const d = seeds[i]; const a = d.a + t * d.sp;
        dp[i * 3] = d.base.x + Math.cos(a) * d.rr; dp[i * 3 + 1] = d.base.y + Math.sin(a) * d.rr * 0.55 + Math.sin(t * 0.4 + d.ph) * 0.05; dp[i * 3 + 2] = d.base.z + Math.sin(a * 0.7) * 0.2;
      }
      dustGeo.attributes.position.needsUpdate = true;
      meMat.emissiveIntensity = 1.1 + Math.sin(t * 2.4) * 0.35;
      if (!look.drag) { look.yaw *= 0.94; look.pitch *= 0.94; }
      const drift = mode === 'idle' ? V(Math.sin(t * 0.13) * 0.7, Math.sin(t * 0.21) * 0.12, 0) : V(0, 0, 0);
      camera.position.copy(rig.pos).add(drift);
      const dir = rig.target.clone().sub(rig.pos);
      dir.applyAxisAngle(V(0, 1, 0), look.yaw);
      dir.y += look.pitch * dir.length();
      camera.lookAt(rig.pos.clone().add(drift.multiplyScalar(0.4)).add(dir));
      // la fiche d'un cours : tout l'écran de la salle tient dans la largeur, même quand la fenêtre est haute
      { const asp = W / Math.max(1, region.height * H); setFov(mode === 'focus' && asp < 1.32 ? THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(rig.fov) / 2) * 1.32 / asp)) : rig.fov); }
    },
    look(dx, dy) { look.yaw = Math.max(-0.55, Math.min(0.55, look.yaw - dx * 0.0035)); look.pitch = Math.max(-0.18, Math.min(0.22, look.pitch - dy * 0.002)); },
    setDrag(v) { look.drag = v; },
    setPoster(draw) { draw(posterC.getContext('2d'), posterC.width, posterC.height); posterT.needsUpdate = true; },
    /* s'asseoir : l'allée, le siège, puis l'écran ; durée totale d'environ deux secondes */
    async takeSeat(rapide = 1) {
      mode = 'seat'; plot.joue('tableau');
      const p0 = rig.pos.clone(), tg0 = rig.target.clone();
      const aisle1 = V(0, rowY(5) + 1.65, rowZ(5) + 0.4), aisle2 = V(0.05, rowY(2) + 1.55, rowZ(2) + 0.75);
      const curve = new THREE.CatmullRomCurve3([p0, aisle1, aisle2, seatEye], false, 'centripetal');
      const tgs = [tg0, V(0, 2.1, SZ), V(me.x + 0.2, me.y + 0.7, me.z - 0.4), V(0, SY, SZ)];
      await tween(1700 * rapide, e => {
        rig.pos.copy(curve.getPoint(e));
        const f = e * 3, i = Math.min(2, Math.floor(f)), k = ease.io(Math.min(1, f - i));
        rig.target.copy(tgs[i]).lerp(tgs[i + 1], k);
        rig.pos.y -= Math.sin(Math.PI * Math.max(0, (e - 0.82) / 0.18)) * 0.06;
      }, ease.io);
      emit('sit');
      await sleep(120);
      const pA = rig.pos.clone();
      await tween(700 * rapide, e => { rig.pos.copy(pA).lerp(V(0, SY - 0.1, SZ + 3.2), e); rig.fov = lerp(52, 40, e); }, ease.io);
    },
    async reset(ms = 1400) {
      mode = 'idle';
      const p0 = rig.pos.clone(), tg0 = rig.target.clone(), f0 = rig.fov;
      await tween(ms, e => { rig.pos.copy(p0).lerp(IDLE.pos, e); rig.target.copy(tg0).lerp(IDLE.target, e); rig.fov = lerp(f0, IDLE.fov, e); }, ease.io);
    },
    async focusScreen(ms = 1200) {
      mode = 'focus';
      const p0 = rig.pos.clone(), tg0 = rig.target.clone(), f0 = rig.fov;
      await tween(ms, e => { rig.pos.copy(p0).lerp(V(0, 3.5, 3.6), e); rig.target.copy(tg0).lerp(V(0, SY, SZ), e); rig.fov = lerp(f0, 50, e); }, ease.io);
    },
    snapIdle() { mode = 'idle'; rig.pos.copy(IDLE.pos); rig.target.copy(IDLE.target); rig.fov = IDLE.fov; },
    pickables: () => [],
    anchors: () => []
  };
  return W1;
}

/* =========================================================
   MONDE 2 — LA ROUTE DES PANNEAUX (décor : campagne.js)
   ========================================================= */
function buildRoute() {
  const s = new THREE.Scene();
  const decor = campagne(s, { canvasTex });
  const CAM = V(1.7, 1.25, 4);
  const POSES = {
    drive: { pos: CAM.clone(), target: V(1.5, 1.15, -40), fov: 54 },
    show: { pos: CAM.clone(), target: V(1.7, 0.95, -1.6), fov: 50 },
    reflex: { pos: V(1.7, 1.2, 4), target: V(1.9, 1.35, -40), fov: 60 }
  };
  const rig = { pos: POSES.drive.pos.clone(), target: POSES.drive.target.clone(), fov: 54 };
  let speed = 0, speedTarget = 0, accel = 6; // m/s
  let showcase = [], moving = [], examSigns = [], neon = null, rings = [], gen = 0, markers = [];
  const ringMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(0x1F5BFF).multiplyScalar(1.6), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });

  function poseTo(p, ms = 900) {
    const a = rig.pos.clone(), b = rig.target.clone(), f = rig.fov;
    const P = typeof p === 'string' ? POSES[p] : p;
    return tween(ms, e => { rig.pos.copy(a).lerp(P.pos, e); rig.target.copy(b).lerp(P.target, e); rig.fov = lerp(f, P.fov, e); });
  }
  const markGeo = new THREE.BoxGeometry(3.3, 0.03, 0.22);
  function clearMarkers() { markers.forEach(m => { s.remove(m.g); m.g.traverse(n => { if (n.material) n.material.dispose(); }); }); markers = []; }
  function removeList(list) { list.forEach(g => { s.remove(g); disposeObj(g); }); list.length = 0; }
  async function sinkShowcase() {
    if (!showcase.length && !neon) return;
    const list = showcase.slice(); showcase = [];
    const nn = neon; neon = null;
    await tween(420, e => {
      list.forEach(g => { g.position.y = -e * 2.6; g.rotation.y = e * 0.8; });
      if (nn) nn.scale.setScalar(nn.userData.sc * (1 - e * 0.9));
    }, ease.io);
    list.forEach(g => { s.remove(g); disposeObj(g); });
    if (nn) { s.remove(nn); disposeObj(nn); }
  }

  const lk = { yaw: 0, pitch: 0, zoom: 1, hold: false, drag: false };
  /* « Au fil de la route » : la voiture roule sans jamais s'arrêter, chaque panneau est planté au bord et arrive quand la voix le nomme.
     Le regard se tourne vers lui comme celui d'un conducteur, puis revient sur la route. */
  const VIT = 9, VU = 24, regard = { x: 0, y: 0, z: -1, ppt: 760 };   // m/s ; distance (m) du panneau au moment où il est nommé
  const lisse = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  let plan = null;
  function planter(id, k, d) {
    const g = makeSign(id, 1.25, 0.95, 0.12, 1024); g.position.set(4.5, 0, CAM.z - d); g.userData.plante = true; g.userData.handle = { id }; g.userData.rang = k;
    s.add(g); moving.push(g); return g;
  }
  const loin = g => CAM.z - g.position.z;
  function conduire(dt) {
    const p = plan; if (!p.fige) p.eta = p.eta.map(e => e - dt);
    // l'allure s'ajuste un peu pour que le prochain panneau tombe juste, sans que ça se sente (24 à 52 km/h)
    const n = p.S.findIndex((g, k) => g && g.parent && p.eta[k] > 0.25 && loin(g) > VU);
    if (!p.fige) { speedTarget = n < 0 ? VIT : Math.max(6.6, Math.min(14.5, (loin(p.S[n]) - VU) / p.eta[n])); accel = 3.2; }
    // le regard : le panneau nommé s'il est encore devant, sinon le prochain qui approche
    let g = p.cur >= 0 && p.S[p.cur] && p.S[p.cur].parent && loin(p.S[p.cur]) > 4.6 && loin(p.S[p.cur]) < 60 ? p.S[p.cur] : null;
    if (!g) for (const q of moving) if (q.userData.plante && loin(q) > 4.6 && (!g || loin(q) < loin(g))) g = q;
    const f = { x: -0.01, y: -0.012, z: -1 }; let ppt = 700, w = 0;
    if (g) { const d = loin(g); w = lisse(52, 17, d) * lisse(4.6, 8, d) * 0.84; const dx = g.position.x - CAM.x, dy = 1.62 - CAM.y - 0.1, L = Math.hypot(dx, dy, d);
      f.x += (dx / L - f.x) * w; f.y += (dy / L - f.y) * w; f.z += (-d / L - f.z) * w; ppt = 700 + 760 * w * lisse(5, 26, d) + 170 * w; }
    const k = 1 - Math.exp(-dt * 5.2); regard.x += (f.x - regard.x) * k; regard.y += (f.y - regard.y) * k; regard.z += (f.z - regard.z) * k; regard.ppt += (ppt - regard.ppt) * k;
  }
  const W2 = {
    scene: s,
    enter() {},
    get speed() { return speed; },
    get kmh() { return Math.round(speed * 3.6); },
    setSpeed(kmh, ac = 6) { if (plan) plan.fige = !kmh; speedTarget = kmh / 3.6; accel = ac; },
    setHood() {},
    pose: poseTo,
    look(dx, dy) { lk.yaw = Math.max(-1.25, Math.min(1.25, lk.yaw - dx * 0.004)); lk.pitch = Math.max(-0.4, Math.min(0.5, lk.pitch - dy * 0.003)); },
    zoomBy(k) { lk.zoom = Math.max(0.45, Math.min(1.35, lk.zoom * k)); },
    explore(on) { lk.hold = !!on; },
    setDrag(v) { lk.drag = !!v; },
    update(dt, t) {
      if (plan) conduire(dt);
      const d = speedTarget - speed; speed += Math.sign(d) * Math.min(Math.abs(d), accel * dt);
      const dz = speed * dt; decor.avance(dz, t);
      for (let i = moving.length - 1; i >= 0; i--) {
        const g = moving[i]; g.position.z += dz;
        if (g.userData.plante) g.rotation.y = Math.atan2(camera.position.x - g.position.x, camera.position.z - g.position.z + 3) * 0.5;
        else { g.lookAt(camera.position.x, g.position.y, camera.position.z); g.rotation.x = 0; g.rotation.z = 0; }
        if (!g.userData.passed && g.position.z > CAM.z - 0.5) { g.userData.passed = true; emit('pass', g.userData.handle); }
        if (g.position.z > CAM.z + 6) { s.remove(g); disposeObj(g); moving.splice(i, 1); }
      }
      rings.forEach(r => { r.rotation.z += dt * 0.6; });
      const sway = Math.min(1, speed / 25);
      camera.position.copy(rig.pos).add(V(Math.sin(t * 0.9) * 0.02 * sway, Math.sin(t * 7.3) * 0.006 * sway + Math.sin(t * 1.3) * 0.01, 0));
      // exploration : on regarde autour (lacet, tangage) et on zoome ; sinon le regard revient doucement
      if (!lk.hold && !lk.drag) { lk.yaw *= 0.9; lk.pitch *= 0.9; lk.zoom += (1 - lk.zoom) * 0.1; }
      const vise = plan ? rig.pos.clone().add(V(regard.x, regard.y, regard.z).multiplyScalar(20)) : rig.target;
      if (Math.abs(lk.yaw) > 1e-4 || Math.abs(lk.pitch) > 1e-4) { const dir = vise.clone().sub(rig.pos); dir.applyAxisAngle(V(0, 1, 0), lk.yaw); dir.y += lk.pitch * dir.length(); camera.lookAt(rig.pos.clone().add(dir)); }
      else camera.lookAt(vise);
      camera.rotateZ(Math.sin(t * 0.7) * 0.004 * sway);
      setFov((plan ? THREE.MathUtils.radToDeg(2 * Math.atan(region.height * H / (2 * regard.ppt * W / 430))) : rig.fov) * lk.zoom);
    },
    /* ids : les panneaux ; eta : dans combien de secondes la voix nomme chacun ; duree : durée de la scène */
    rouler(ids, eta, duree = 30) {
      ++gen; clearMarkers(); sinkShowcase(); removeList(moving);
      plan = { ids, eta: eta.slice(), S: [], cur: -1, fige: false, duree };
      // reprise au milieu de la scène : on ne replante que le panneau dont on parle encore, et ceux qui viennent
      let ordre = ids.map((_, k) => k).sort((a, b) => eta[a] - eta[b]); const dits = ordre.filter(k => eta[k] < -0.2); ordre = ordre.slice(Math.max(0, dits.length - 1));
      let d = 0, avant = null;
      ordre.forEach((k, n) => {
        d = n ? Math.max(d + 11, d + VIT * (eta[k] - eta[avant])) : Math.max(30, Math.min(150, VU + VIT * eta[k]));
        plan.S[k] = planter(ids[k], k, d); avant = k;
        // un long passage sur le même panneau : il revient, comme sur une vraie route où il est répété
        const fin = n + 1 < ordre.length ? eta[ordre[n + 1]] : duree; for (let t = 8.4; t < fin - eta[k] - 3.4; t += 8.4) planter(ids[k], k, d + VIT * t);
      });
      rig.pos.set(CAM.x, 1.38, CAM.z); if (speed < VIT * 0.8) speed = VIT * 0.8; speedTarget = VIT; accel = 3.2;
      regard.x = -0.01; regard.y = -0.012; regard.z = -1; regard.ppt = 700;
    },
    /* à chaque phrase : les vrais délais de la voix remplacent les estimations. Si l'élève est revenu en arrière ou a sauté plus loin,
       la route est replantée d'un fondu : le panneau à l'écran est toujours celui dont on parle. */
    caler(eta) {
      if (!plan) return; const p = plan;
      const perdu = eta.some((e, k) => { if (e < -0.2) return false; const g = p.S[k], d = g && g.parent ? loin(g) : -1; return d < 0 || (d < VU * 0.6 && e > 2.5) || d - (VU + VIT * e) > 45; });
      if (perdu) { E.xfade(420); this.rouler(p.ids, eta, p.duree); } else p.eta = eta.slice();
    },
    nomme(k) { if (plan) plan.cur = k; },
    rangDe: k => { const g = moving.filter(q => q.userData.plante)[k]; return g ? g.userData.rang : k; },
    async present(ids, opt = {}) {
      const my = ++gen; plan = null; clearMarkers();
      this.setSpeed(0, opt.brake || 9);
      const waitStop = Math.min(1400, speed / 9 * 1000);
      await Promise.all([sinkShowcase(), poseTo('show', Math.max(700, waitStop))]);
      if (my !== gen) return false;
      removeList(moving);
      const n = ids.length, gap = n > 3 ? 1.12 : n > 2 ? 1.42 : 1.9, size = opt.size || (n > 3 ? 0.86 : n > 2 ? 1.0 : 1.15);
      const z = -1.6;
      ids.forEach((id, k) => {
        const g = makeSign(id, size, 0.85, 0.1);
        g.position.set(CAM.x + (k - (n - 1) / 2) * gap, -2.6, z); g.rotation.y = -1.3;
        s.add(g); showcase.push(g);
        const ring = new THREE.Mesh(ringGeo, ringMat.clone()); ring.rotation.x = -Math.PI / 2; ring.position.set(g.position.x, 0.015, z); s.add(ring);
        ring.scale.setScalar(size * 0.9);
        rings.push(ring);
        setTimeout(() => {
          emit('rise', k);
          tween(820, e => { g.position.y = lerp(-2.6, 0, e); g.rotation.y = lerp(-1.3, 0, e); }, ease.back);
          tween(1300, (e, kk) => { ring.material.opacity = Math.sin(Math.PI * kk) * 0.9; ring.scale.setScalar(size * (0.6 + e * 0.8)); }, ease.out).then(() => { s.remove(ring); ring.material.dispose(); rings.splice(rings.indexOf(ring), 1); });
        }, 160 + k * 200);
      });
      await sleep(160 + n * 200 + 700);
      return my === gen;
    },
    async outline(shape, color, barred) {
      const my = gen;
      if (neon) { s.remove(neon); disposeObj(neon); neon = null; }
      if (my !== gen) return;
      neon = neonShape(shape, color, barred);
      neon.userData.sc = 4.6; neon.scale.setScalar(4.6); neon.position.set(CAM.x, 2.9, -11); s.add(neon);
      emit('neon');
      await neon.userData.draw();
    },
    clearShowcase: sinkShowcase,
    async markers(list, opt = {}) {
      const my = ++gen; plan = null;
      clearMarkers(); removeList(moving);
      this.setSpeed(opt.kmh || 50, 8);
      await Promise.all([sinkShowcase(), poseTo({ pos: V(1.7, 2.9, 5.5), target: V(1.7, 0.2, -26), fov: 46 }, 1000)]);
      if (my !== gen) return false;
      const cols = [0xFF7A1A, 0xE5263F, 0x1F5BFF];
      for (let k = 0; k < list.length; k++) {
        const [d, label] = list[k];
        const col = new THREE.Color(cols[k % cols.length]);
        const g = new THREE.Group(); g.position.set(1.7, 0.02, CAM.z - d);
        const bar = new THREE.Mesh(markGeo, new THREE.MeshBasicMaterial({ color: col.clone().multiplyScalar(1.4), toneMapped: false })); bar.scale.x = 0.001; g.add(bar);
        const glow = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 2.2), new THREE.MeshBasicMaterial({ map: RADIAL, color: col, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }));
        glow.rotation.x = -Math.PI / 2; glow.position.y = 0.01; g.add(glow);
        s.add(g); markers.push({ g, d, label });
        emit('rise', k);
        tween(700, e => { bar.scale.x = Math.max(0.001, e); glow.material.opacity = 0.5 * e; }, ease.out);
        await sleep(650);
        if (my !== gen) return false;
      }
      return true;
    },
    clearMarkers,
    async drive(kmh = 60) { ++gen; plan = null; clearMarkers(); await sinkShowcase(); this.setSpeed(kmh, 5); await poseTo('drive', 1100); },
    burst(ids) {
      ++gen; plan = null; clearMarkers();
      sinkShowcase(); poseTo('drive', 900);
      this.setSpeed(118, 14);
      ids.forEach((id, k) => {
        const side = k % 2 ? -1 : 1;
        const g = makeSign(id, 1.0, 1.5, 0.22); g.position.set(side * 4.5, 0, -30 - k * 9); g.userData.handle = { id };
        s.add(g); moving.push(g);
      });
    },
    spawn(id, opt = {}) {
      const g = makeSign(id, opt.size || 1.25, opt.pole || 1.45, 0.3);
      g.position.set(opt.x || 4.25, 0, opt.z || -78);
      const handle = { id, g, get dist() { return Math.max(0, CAM.z - g.position.z); }, get passed() { return !!g.userData.passed; }, flash: c => flashSign(g, c, 700) };
      g.userData.handle = handle; s.add(g); moving.push(g);
      return handle;
    },
    clearMoving() { removeList(moving); },
    async exam(ids) {
      ++gen; plan = null; clearMarkers();
      this.setSpeed(0, 60); speed = 0;
      removeList(examSigns); await sinkShowcase(); removeList(moving);
      if (!ids || !ids.length) {
        await poseTo({ pos: CAM.clone(), target: V(1.4, 1.1, -40), fov: 50 }, 0);
      } else if (ids.length === 1) {
        const g = makeSign(ids[0], 1.0, 1.4, 0.16); g.position.set(3.6, 0, -2); g.lookAt(CAM.x, g.position.y, CAM.z); s.add(g); examSigns.push(g);
        await poseTo({ pos: CAM.clone(), target: V(2.55, 1.75, -2), fov: 36 }, 0);
      } else {
        ids.forEach((id, k) => { const g = makeSign(id, 1.0, 1.4, 0.16); g.position.set(k === 0 ? 3.0 : 4.35, 0, -2); g.lookAt(CAM.x, 0, CAM.z); s.add(g); examSigns.push(g); });
        await poseTo({ pos: CAM.clone(), target: V(2.75, 1.75, -2), fov: 36 }, 0);
      }
    },
    clearExam() { removeList(examSigns); },
    /* le panneau dont parle la voix grossit un peu, les autres s'effacent légèrement (i = -1 : tous égaux) */
    spot(i) {
      showcase.forEach((g, k) => { const b = g.userData.base || (g.userData.base = g.scale.x), to = i < 0 ? b : k === i ? b * 1.14 : b * 0.9, from = g.scale.x; if (Math.abs(from - to) < 1e-3) return; tween(420, e => g.scale.setScalar(from + (to - from) * e), ease.out); });
      if (i >= 0 && showcase[i]) flashSign(showcase[i], 0xffc629, 700);
    },
    flash(i, ok) { const g = showcase[i]; if (!g) return; flashSign(g, ok ? 0x2fbf71 : 0xff4d61, 1100); const r0 = g.rotation.y; tween(900, e => { g.rotation.y = r0 + e * Math.PI * 2; }, ease.io); },
    dim(except) { showcase.forEach((g, i) => { if (i !== except) tween(500, e => { g.position.y = -e * 0.5; }); }); },
    pickables: () => (plan ? moving.filter(q => q.userData.plante) : showcase).map(g => g.userData.front),
    anchors() { if (markers.length) return markers.map(m => ({ id: m.label, p: m.g.position.clone().add(V(-1.85, 0.05, 0)) })); return showcase.map(g => ({ id: g.userData.id, p: g.position.clone().add(V(0, 0.85 - 0.08, 0)) })); },
    reset() { ++gen; plan = null; clearMarkers(); this.setSpeed(0, 60); speed = 0; removeList(moving); removeList(examSigns); showcase.forEach(g => { s.remove(g); disposeObj(g); }); showcase = []; if (neon) { s.remove(neon); disposeObj(neon); neon = null; } rig.pos.copy(POSES.drive.pos); rig.target.copy(POSES.drive.target); rig.fov = POSES.drive.fov; }
  };
  return W2;
}

/* =========================================================
   MONDE 3 — LE STUDIO (décodeur)
   ========================================================= */
function buildStudio() {
  const s = new THREE.Scene();
  s.background = new THREE.Color(0xEAF1FD);
  const back = new THREE.Mesh(new THREE.PlaneGeometry(14, 9), new THREE.MeshBasicMaterial({ map: RADIAL, color: 0xFFFFFF, transparent: true, opacity: 0.9, depthWrite: false }));
  back.position.set(0, 2.2, -4); s.add(back);
  const floor = new THREE.Mesh(new THREE.CircleGeometry(7, 64), new THREE.MeshStandardMaterial({ color: 0xD3E0F5, roughness: 0.5, metalness: 0.1 }));
  floor.rotation.x = -Math.PI / 2; s.add(floor);
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.95, 0.08, 64), new THREE.MeshStandardMaterial({ color: 0xFFFFFF, roughness: 0.35, metalness: 0.1 }));
  disc.position.y = 0.04; s.add(disc);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.93, 0.014, 8, 96), new THREE.MeshBasicMaterial({ color: new THREE.Color(0x1F5BFF).multiplyScalar(1.3), toneMapped: false }));
  ring.rotation.x = Math.PI / 2; ring.position.y = 0.085; s.add(ring);
  s.add(new THREE.HemisphereLight(0xFFFFFF, 0xC9D6EE, 1.8));
  const key = new THREE.SpotLight(0xffffff, 26, 14, 0.5, 0.6, 1.2); key.position.set(1.5, 4.5, 3.5); key.target.position.set(0, 1.2, 0); s.add(key, key.target);
  const rimY = new THREE.PointLight(0x9DBBFF, 8, 6, 2); rimY.position.set(-1.4, 2.4, -1.4); s.add(rimY);
  const rimB = new THREE.PointLight(0x5c8dff, 10, 6, 2); rimB.position.set(1.6, 1.4, -1.2); s.add(rimB);
  const holder = new THREE.Group(); s.add(holder);
  let sign = null, spin = 0, wantId = null;
  const rig = { pos: V(0, 1.55, 4.3), target: V(0, 1.38, 0), fov: 36 };
  return {
    scene: s,
    enter() {},
    update(dt, t) {
      spin += dt * 0.45;
      holder.rotation.y = Math.sin(spin) * 0.55;
      holder.position.y = Math.sin(t * 1.2) * 0.02;
      camera.position.copy(rig.pos); camera.lookAt(rig.target); setFov(rig.fov);
    },
    async setSign(id) {
      wantId = id;
      await signTex(id, 1024);
      if (wantId !== id) return;
      if (!sign) { sign = makeSign(id, 1.25, 0.75, 0.05, 1024); holder.add(sign); }
      const r0 = holder.rotation.y;
      await swapSign(sign, id);
      tween(650, e => { sign.rotation.y = e * Math.PI * 2; sign.scale.setScalar(0.85 + 0.15 * ease.back(e)); }, ease.io);
      flashSign(sign, 0xffc629, 700);
      void r0;
    },
    pickables: () => [],
    anchors: () => []
  };
}

/* Virages et côtes : dans les calculs, la route est droite ; elle se courbe au dernier moment, au dessin. Les deux coefficients voyagent dans deux
   cases toujours nulles de la matrice de projection : tous les matériaux les lisent, sans rien leur ajouter. Les dix premiers mètres restent droits. */
const courbe = { x: 0, y: 0 }, PLI = d => { const q = Math.max(0, d - 10); return q * q / (1 + q / 150); };
THREE.ShaderChunk.project_vertex = THREE.ShaderChunk.project_vertex.replace('gl_Position = projectionMatrix * mvPosition;', `
float pliD = max( 0.0, - mvPosition.z - 10.0 ); pliD = pliD * pliD / ( 1.0 + pliD / 150.0 );
mvPosition.x += projectionMatrix[ 0 ][ 3 ] * pliD; mvPosition.y += projectionMatrix[ 1 ][ 3 ] * pliD;
mat4 pliP = projectionMatrix; pliP[ 0 ][ 3 ] = 0.0; pliP[ 1 ][ 3 ] = 0.0;
gl_Position = pliP * mvPosition;`);
/* un point du monde, à l'écran : il suit la même courbe que ce qui est dessiné */
const projeter = v => { if (worldName !== 'sim' || !(courbe.x || courbe.y)) return v.project(camera); v.applyMatrix4(camera.matrixWorldInverse); const p = PLI(-v.z); v.x += courbe.x * p; v.y += courbe.y * p; return v.applyMatrix4(camera.projectionMatrix); };

/* =========================================================
   Moteur
   ========================================================= */
/* de combien le centre optique remonte, selon la forme de la fenêtre (au volant, le poste occupe le bas : l'horizon redescend) */
function biais(asp) { const bk = worldName === 'sim' ? Math.max(0, Math.min(1, (0.95 - asp) / 0.23)) : 0; return lerp(0.13, 0.055, worldName === 'sim' && worlds.sim.posteK || 0) * bk * bk * (3 - 2 * bk); }
/* la fenêtre utile telle qu'elle sera une fois posée (une carte qui arrive la fait glisser) : proportions, et centre optique */
const fenetre = () => { const r = regTw ? regTw.b : region, asp = W / Math.max(1, (echelle || r.height) * H); return { asp, biais: biais(asp) }; };
/* l'échelle tenue : pendant une question, la taille des choses à l'écran ne dépend plus de la carte qui monte ou qui grandit.
   La fenêtre peut glisser, l'image ne grossit ni ne rapetisse jamais (Elisa : « un zoom brutal »). 0 : l'échelle suit la fenêtre. */
function setFov(fovRegion, brut) {
  // écran très haut (portrait) : sur la route des leçons, on garde assez de champ en largeur pour voir les panneaux des deux côtés
  if (worldName === 'route' && region.height > 0) { const asp = W / Math.max(1, region.height * H); if (asp < 0.92) fovRegion = THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(fovRegion) / 2) * 0.92 / asp)); }
  // la « fenêtre » utile est une bande de l'écran (region) : on décale le centre optique
  const rTop = region.top * H, rH = Math.max(1, region.height * H);
  // simulateur en portrait : le centre optique remonte (comme un objectif décentrable), l'horizon passe vers le tiers haut
  // (progressivement : quand la carte d'une question réduit la fenêtre, le passage de l'un à l'autre ne doit pas se voir)
  const rE = echelle && worldName !== 'piste' && (worldName === 'sim' || worldName === 'monde' || brut) ? (brut || worldName === 'monde' ? Math.min(echelle * H, rH * (brut ? 1.25 : 1.6)) : echelle * H) : rH, bias = brut ? 0 : biais(W / rE);
  const yc = rTop + rH * (0.5 - bias);
  const pxPerTan = rE / (2 * Math.tan(THREE.MathUtils.degToRad(fovRegion) / 2));
  let Hf, y0;
  if (yc <= H / 2) { Hf = 2 * (H - yc); y0 = H - 2 * yc; } else { Hf = 2 * yc; y0 = 0; }
  const fovFull = THREE.MathUtils.radToDeg(2 * Math.atan((Hf / 2) / pxPerTan));
  if (camera.fov !== fovFull || camera.aspect !== W / Hf || !camera.view || camera.view.offsetY !== y0 || camera.view.fullHeight !== Hf) {
    camera.fov = fovFull; camera.aspect = W / Hf;
    camera.setViewOffset(W, Hf, 0, y0, W, H);
  }
}
function resize() {
  const r = canvas.getBoundingClientRect();
  W = Math.max(1, r.width); H = Math.max(1, r.height);
  // image figée (arrêt sur image) : pleine résolution de l'écran, jusqu'à 3× ; en mouvement : 2× au plus, adapté à l'appareil
  const dpr = dprVoulu();
  renderer.setPixelRatio(dpr); renderer.setSize(W, H, false);
  composer.setPixelRatio(dpr); composer.setSize(W, H);
  bloom.resolution.set(W * dpr / 2, H * dpr / 2);
}
/* l'écran change de taille (la barre de Safari se replie, l'iPhone pivote) : l'image est redessinée dans la foulée, jamais de canevas vide */
function recadre() {
  const r = canvas.getBoundingClientRect(); if (Math.abs(r.width - W) < 0.5 && Math.abs(r.height - H) < 0.5 && frameCount) return;
  redessine();
}
function redessine() { resize(); const w = worlds[worldName]; if (!w || !frameCount) return; try { peint(w, 0); xfDraw(performance.now()); } catch (e) {} }
function loop(now) {
  requestAnimationFrame(loop);
  image(now);
}
/* une image complète : le monde, puis ce qui se dessine par-dessus (le poste de conduite) */
let plateau = null, scenePlot = false, passager = null;
function peint(w, dt) {
  if (scenePlot && plateau) { plateau.dessine(renderer, dt, performance.now() / 1000, W, H, region); return; }
  const P = camera.projectionMatrix.elements, pli = worldName === 'sim' && (courbe.x || courbe.y);
  if (pli) { P[3] = courbe.x; P[7] = courbe.y; }
  if (bloomOn) composer.render(); else renderer.render(w.scene, camera);
  if (pli) P[3] = P[7] = 0;
  if (w.apres) w.apres(dt, renderer, W, H, region);
  if (passager && (worldName === 'sim' || worldName === 'piste')) passager.dessine(renderer, dt, performance.now() / 1000, W, H, region);
}
function image(now) {
  if (!paused && worldName === 'monde' && !worlds.monde.vif && last && now - last < 28) return;   // au repos, 30 images par seconde suffisent
  const raw = (now - (last || now)) / 1000; last = now;
  if (tenu) return;
  if (paused) { Q.repos(raw); return; }
  if (retailler) { retailler = false; resize(); bloomOn = wantBloom(); }
  // une image en retard (téléphone occupé) ne fait pas bondir la voiture : le pas de temps suit la cadence moyenne
  let dt = Math.min(window.__dtCap || 0.05, raw); cadence += (dt - cadence) * 0.12; dt = Math.min(dt, cadence * 1.5 + 0.004);
  if (regTw) { const k = Math.min(1, (now - regTw.t0) / regTw.ms), e = regTw.vif ? 1 - Math.pow(1 - Math.max(0, k), 3.4) : ease.io(Math.max(0, k)); region = { top: regTw.a.top + (regTw.b.top - regTw.a.top) * e, height: regTw.a.height + (regTw.b.height - regTw.a.height) * e }; if (k >= 1) regTw = null; }
  const tm = temps(now) + decal; dt *= allure(now);   // le monde peut passer au ralenti (allure.js) : l'image, elle, reste fluide
  runTweens(tm);
  const w = worlds[worldName]; if (!w) return;
  w.update(dt, tm / 1000);
  frameHooks.forEach(f => { try { f(dt); } catch (e) {} });
  if (hidden && !scenePlot) return;         // un écran opaque couvre la 3D : on ne dessine pas
  peint(w, dt);
  xfDraw(now);
  frameCount++;
  // la nouvelle résolution s'applique au début de l'image suivante : redimensionner efface le canevas, le faire ici donnerait une image vide
  if (!window.__noAutoPerf && !hiRes && frameCount > 20 && !(worldName === 'monde' && !worlds.monde.vif) && Q.image(raw)) retailler = true;
}

E.init = cv => {
  canvas = cv;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance', alpha: false });
  } catch (e) { return false; }
  if (!renderer.getContext()) return false;
  renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 1.0;   // couleurs franches, blancs propres : le rendu d'un beau jouet, pas d'un film
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
  camera = new THREE.PerspectiveCamera(50, 1, 0.1, 900);
  RADIAL = canvasTex(radialCanvas([[0, 'rgba(255,255,255,1)'], [0.35, 'rgba(255,255,255,.45)'], [1, 'rgba(255,255,255,0)']]), false);
  signGeo = new THREE.PlaneGeometry(1, 1);
  ringGeo = new THREE.RingGeometry(0.52, 0.56, 64);
  composer = new EffectComposer(renderer);
  renderPass = new RenderPass(new THREE.Scene(), camera);
  bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.85, 0.5, 1.0);
  composer.addPass(renderPass); composer.addPass(bloom); composer.addPass(new OutputPass());
  worlds.salle = buildSalle();
  worlds.route = buildRoute();
  worlds.studio = buildStudio();
  worlds.sim = buildSim({
    renderer: () => renderer, camera: () => camera, tween, ease, sleep, emit, makeSign, signTex, canvasTex, disposeObj, setFov, fenetre, flashSign, courbe: (x, y) => { courbe.x = x; courbe.y = y; },
    xfade: ms => { if (worldName === 'sim') E.xfade(ms); }, radial: () => RADIAL, busy: () => worldName !== 'salle' && worldName !== 'monde', setBloom: v => { if (worldName === 'sim') { bloom.strength = v; bloomOn = wantBloom(); } worlds.sim && (worlds.sim.bloom = v); }
  });
  plateau = buildPlateau({ camera: () => camera, setFov });
  worlds.monde = buildMonde({ camera: () => camera, setFov, tween, ease, fenetre });
  worlds.piste = buildPiste({ camera: () => camera, setFov, tween, ease, fenetre });
  { const rf = worlds.sim.reflets('jour'); worlds.monde.reflets(rf); worlds.piste.reflets(rf); plateau.scene.environment = rf; plateau.scene.environmentIntensity = 0.55; worlds.route.scene.environment = rf; worlds.route.scene.environmentIntensity = 0.6; worlds.salle.scene.environment = rf; worlds.salle.scene.environmentIntensity = 0.35; }
  resize();
  if ('ResizeObserver' in window) new ResizeObserver(recadre).observe(canvas); else window.addEventListener('resize', recadre);
  E.ok = true;
  requestAnimationFrame(loop);
  // les reflets de chaque météo se préparent au repos, après le démarrage
  setTimeout(() => { try { if (!window.__noPrepEnv && worlds.sim.prepEnv) worlds.sim.prepEnv(); } catch (e) {} }, 4000);
  return true;
};
E.world = n => {
  if (!worlds[n]) return;
  worldName = n; renderPass.scene = worlds[n].scene; worlds[n].enter();
  bloom.strength = worlds[n].bloom ?? (n === 'studio' ? 0.2 : n === 'salle' ? 0.3 : 0.35);
  bloomOn = wantBloom();
  if (canvas && Math.abs(renderer.getPixelRatio() - dprVoulu()) > 0.01) retailler = true;
  // ombres : recalculées à chaque image seulement dans le simulateur ; une seule fois ailleurs (décor fixe)
  renderer.shadowMap.autoUpdate = n !== 'salle' && n !== 'studio'; renderer.shadowMap.needsUpdate = true;
};
E.get = n => worlds[n];
/* Prépare un monde sans l'afficher : ses programmes (shaders) sont compilés maintenant, ceux de la lueur (bloom) aussi si ce
   monde s'en sert. Les ordres de compilation partent vers le GPU sans attendre le résultat : quand le monde s'affiche,
   rien n'est à recompiler et la première image arrive tout de suite (sinon, plusieurs secondes d'écran figé sur iPhone). */
/* les textures partent aussi vers la carte graphique avant qu'on en ait besoin (sinon la première image d'un décor attend) */
const envoyees = new WeakSet();
function textures(sc) { sc.traverse(o => { const L = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : []; for (const m of L) for (const k of ['map', 'roughnessMap', 'metalnessMap', 'alphaMap']) { const t = m[k]; if (t && t.image && !t.isRenderTargetTexture && !envoyees.has(t)) { envoyees.add(t); try { renderer.initTexture(t); } catch (e) {} } } }); }
/* tout ce qu'on pourra voir ensuite se prépare au repos, un décor à la fois : aucun écran n'attend sa 3D */
E.prepare = (d = 900) => { ['plateau', 'salle', 'route', 'monde', 'poste', 'studio', 'piste'].forEach((n, i) => setTimeout(() => { if (n === worldName) return; const p = n === 'plateau' ? plateau : n === 'poste' ? worlds.sim.cockpit : null; if (p) { try { renderer.compile(p.scene, p.camera || camera); textures(p.scene); } catch (e) {} } else E.warm(n); }, d * (i + 1))); };
let bloomWarm = false, emptyScene = null;
E.warm = n => {
  const w = worlds[n]; if (!w || !renderer) return;
  try {
    const caches = []; w.scene.traverse(o => { if (o.userData && o.userData.warm && !o.visible) { o.visible = true; caches.push(o); } });
    try { renderer.compile(w.scene, camera); } finally { caches.forEach(o => { o.visible = false; }); }
    textures(w.scene);
    if ((w.bloom ?? 0.35) >= 0.45 && Q.niveau > 0.7) {
      // avec la lueur, la scène est dessinée dans une texture du compositeur : d'autres variantes de shaders
      const prev = renderer.getRenderTarget(); renderer.setRenderTarget(composer.readBuffer); renderer.compile(w.scene, camera); renderer.setRenderTarget(prev);
      if (!bloomWarm) {
        bloomWarm = true; emptyScene = emptyScene || new THREE.Scene();
        const sc = renderPass.scene; renderPass.scene = emptyScene; composer.renderToScreen = false;
        try { composer.render(0); } finally { composer.renderToScreen = true; renderPass.scene = sc; }
      }
    }
  } catch (e) {}
};
/* Fondu enchaîné entre deux scènes, entièrement dans la carte graphique : la dernière image est copiée dans une texture
   (sans relecture vers le processeur), puis dessinée par-dessus la 3D le temps que la scène suivante se construise et
   compile ; elle s'efface ensuite en douceur. Pas de coupure, et l'à-coup de construction ne se voit pas. */
let xf = null;
function xfSetup() {
  if (xf) return xf;
  // copie brute de l'écran : les pixels sont déjà dans l'espace de l'écran, on les redessine tels quels (aucune conversion)
  const mat = new THREE.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false,
    uniforms: { map: { value: null }, opacity: { value: 1 } },
    vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: 'uniform sampler2D map; uniform float opacity; varying vec2 vUv; void main() { gl_FragColor = vec4(texture2D(map, vUv).rgb, opacity); }' });
  const scene = new THREE.Scene(); scene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat));
  xf = { mat, scene, cam: new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), tex: null, size: new THREE.Vector2(), hold: 0, t0: 0, ms: 560, on: false };
  return xf;
}
function xfDraw(now) {
  if (!xf || !xf.on) return;
  if (xf.hold > 0) { xf.hold--; xf.t0 = now; xf.mat.uniforms.opacity.value = 1; }
  else { const e = Math.min(1, (now - xf.t0) / xf.ms); xf.mat.uniforms.opacity.value = 1 - e * e * (3 - 2 * e); if (e >= 1) { xf.on = false; return; } }
  const ac = renderer.autoClear; renderer.autoClear = false; renderer.setRenderTarget(null);
  renderer.render(xf.scene, xf.cam); renderer.autoClear = ac;
}
E.xfade = (ms = 560) => {
  if (!renderer || !canvas || (hidden && !scenePlot) || !frameCount) return;
  const w = worlds[worldName]; if (!w) return;
  if (xf && xf.on && xf.hold === 3) { xf.ms = Math.max(xf.ms, ms); return; }   // déjà demandé pour cette image
  try {
    const x = xfSetup(); renderer.getDrawingBufferSize(x.size);
    if (!x.tex || x.tex.image.width !== x.size.x || x.tex.image.height !== x.size.y) {
      if (x.tex) x.tex.dispose();
      // le tampon de l'écran n'a pas de couche alpha : la texture doit être RVB elle aussi, sinon la copie est refusée
      x.tex = new THREE.FramebufferTexture(x.size.x, x.size.y); x.tex.format = THREE.RGBFormat; x.tex.internalFormat = 'RGB8'; x.mat.uniforms.map.value = x.tex;
    }
    peint(w, 0);      // l'image actuelle, puis sa copie
    if (x.on) xfDraw(performance.now());
    renderer.setRenderTarget(null); renderer.copyFramebufferToTexture(x.tex);
    x.on = true; x.hold = 3; x.ms = ms; x.mat.uniforms.opacity.value = 1;                       // tenue 3 images : la scène suivante a le temps d'être dessinée
  } catch (e) { if (xf) xf.on = false; if (window.__xfDebug) console.warn('xfade', e); }
};
/* rejouer un passage en un éclair, sans le dessiner : l'image d'avant reste à l'écran, puis fond sur la nouvelle */
E.tient = v => { tenu = !!v; };
E.avance = dt => { decal += dt * 1000; const t = temps() + decal; runTweens(t); const w = worlds[worldName]; if (w) w.update(dt, t / 1000); frameHooks.forEach(f => { try { f(dt); } catch (e) {} }); };
/* pour les tests automatisés de fluidité : où tombent, à l'écran, des points fixes devant la voiture */
E.sonde = pts => { const v = new THREE.Vector3(); camera.updateMatrixWorld(); return pts.map(p => { v.set(...p).project(camera); return [(v.x + 1) / 2 * W, (1 - v.y) / 2 * H]; }); };
/* chaque panneau du simulateur vu par l'élève : place et taille à l'écran, part cachée par un arbre, un immeuble, un véhicule */
E.panneaux = () => {
  const L = [], v = new THREE.Vector3(), o = new THREE.Vector3(), rc = new THREE.Raycaster(), sc = worlds[worldName].scene; scene_maj(sc);
  camera.getWorldPosition(o); const f = camera.getWorldDirection(new THREE.Vector3());
  sc.traverse(g => {
    if (!g.userData.signId || !g.userData.front) return;
    const t = g.userData.size, fr = g.userData.front, P = []; let cache = 0, n = 0;
    for (const [x, y] of [[0, 0], [-.3, .25], [.3, .25], [-.25, -.25], [.25, -.25], [0, .4]]) {
      v.set(x, y, 0); fr.localToWorld(v); const d = v.distanceTo(o), dir = v.clone().sub(o).normalize(); n++;
      rc.set(o, dir); rc.far = d - 0.05; rc.camera = camera;
      if (rc.intersectObject(sc, true).some(h => { for (let q = h.object; q; q = q.parent) if (q === g || q.visible === false) return false; const m = h.object.material; return !(m && m.transparent && m.opacity < 0.5) && h.object.renderOrder < 50 && !h.object.isSky && h.distance > 0.6; })) cache++;
      if (!P.length) { v.project(camera); P.push((v.x + 1) / 2 * W, (1 - v.y) / 2 * H, dir.dot(f) > 0 ? 1 : 0, d); }
    }
    const a = new THREE.Vector3(0, .5, 0), b = new THREE.Vector3(0, -.5, 0); fr.localToWorld(a).project(camera); fr.localToWorld(b).project(camera);
    L.push({ id: g.userData.signId, x: Math.round(P[0]), y: Math.round(P[1]), devant: P[2], d: +P[3].toFixed(1), px: Math.round(Math.abs(a.y - b.y) / 2 * H), cache: +(cache / n).toFixed(2), charge: fr.visible });
  });
  return L;
};
const scene_maj = s => { s.updateMatrixWorld(); camera.updateMatrixWorld(); };
E.muet = v => { if (!renderer._r) renderer._r = renderer.render.bind(renderer); renderer.render = v ? () => {} : renderer._r; if (!composer._r) composer._r = composer.render.bind(composer); composer.render = v ? () => {} : composer._r; };
/* pour les tests : dessiner n images à la demande (la boucle est en pause), sans attendre l'écran */
E.dessine = (n = 1, dt = 0.033) => { const p = paused; paused = false; for (let i = 0; i < n; i++) { last = performance.now() - dt * 1000; cadence = dt; image(performance.now()); } paused = p; };
E.xfInfo = () => xf && { on: xf.on, hold: xf.hold, op: xf.mat.uniforms.opacity.value, w: xf.size.x, h: xf.size.y };
/* pour les tests de fluidité : où est la caméra (dans le repère de notre voiture), vers où elle regarde, et son angle */
E.oeil = () => { const p = camera.position, d = camera.getWorldDirection(new THREE.Vector3()); return [p.x, p.y, p.z, d.x, d.y, d.z, camera.fov]; };
E.allure = allure;
E.xfadeStop = () => { if (xf) xf.on = false; };
/* Pause du rendu quand l'écran couvre entièrement la 3D (listes, catalogue…) : batterie et fluidité */
E.pause = v => { paused = !!v; if (!v) last = 0; else if (xf) xf.on = false; };
/* la 3D continue de vivre (minuteurs, usagers) mais n'est plus dessinée : batterie */
E.hidden = v => { hidden = !!v; };
/* Plot prend la place du décor (question de cours, résultat, fête) : la scène en dessous vit toujours, mais n'est plus dessinée */
E.surPlateau = () => scenePlot;
E.scenePlot = on => { scenePlot = !!on; }; Object.defineProperty(E, 'plateau', { get: () => plateau });
/* Plot à la place du passager : créé la première fois qu'il freine */
E.passager = () => passager || (passager = creerPassager(plateau.scene.environment))   /* les reflets du plateau : les recalculer changerait la météo de la scène */;
/* un point du monde, à l'écran */
E.projette = p => { const r = canvas.getBoundingClientRect(), v = projeter(p.clone()); return v.z < 1 ? { x: (v.x + 1) / 2 * r.width + r.left, y: (1 - v.y) / 2 * r.height + r.top } : null; };
E.info = () => ({ frames: renderer.info.render.frame, hidden, calls: renderer.info.render.calls, tris: renderer.info.render.triangles, programs: (renderer.info.programs || []).length, dpr: renderer.getPixelRatio(), bloom: bloomOn, paused });
Object.defineProperty(E, 'current', { get: () => worldName });
/* tient l'échelle de la fenêtre d'arrivée (true), ou la libère (false) */
E.tiens = on => { echelle = typeof on === 'number' ? on / Math.max(1, H) : on ? (regTw ? regTw.b : region).height : 0; };
E.region = (top, height) => { regTw = null; region = { top, height }; };
E.hiRes = on => { if (hiRes === !!on) return; hiRes = !!on; redessine(); };
E.regionPx = (top, bottom) => { if (!canvas) return; regTw = null; const c = canvas.getBoundingClientRect(); region = { top: (top - c.top) / c.height, height: Math.max(40, bottom - top) / c.height }; };
const bande = el => { const r = el.getBoundingClientRect(), c = canvas.getBoundingClientRect(); return { top: (r.top - c.top) / c.height, height: r.height / c.height }; };
E.regionFromEl = el => { if (!el || !canvas) return; const b = bande(el); if (regTw && Math.abs(regTw.b.top - b.top) + Math.abs(regTw.b.height - b.height) < 0.004) return; regTw = null; region = b; };
/* la fenêtre utile change (une carte arrive, grandit ou s'en va) : la caméra y glisse, l'image ne saute pas */
E.glisse = (el, ms = 460, vif = false) => { if (!el || !canvas) return; const b = bande(el); if (Math.abs(region.top - b.top) + Math.abs(region.height - b.height) < 0.004) { regTw = null; region = b; return; } regTw = { a: { ...region }, b, t0: performance.now(), ms, vif }; };
E.pick = (cx, cy) => {
  const w = worlds[worldName]; if (!w) return null;
  const list = w.pickables(); if (!list.length) return null;
  const r = canvas.getBoundingClientRect();
  const ndc = new THREE.Vector2((cx - r.left) / r.width * 2 - 1, -((cy - r.top) / r.height * 2 - 1));
  const rc = new THREE.Raycaster(); rc.setFromCamera(ndc, camera);
  const hit = rc.intersectObjects(list, false)[0];
  if (!hit) return null;
  return list.indexOf(hit.object);
};
/* toucher un objet de la scène (groupes compris) : index dans objs, ou -1 */
E.pickDeep = (cx, cy, objs) => {
  if (!objs || !objs.length) return -1;
  const r = canvas.getBoundingClientRect();
  const ndc = new THREE.Vector2((cx - r.left) / r.width * 2 - 1, -((cy - r.top) / r.height * 2 - 1));
  const rc = new THREE.Raycaster(); rc.setFromCamera(ndc, camera);
  for (const h of rc.intersectObjects(objs, true)) { let o = h.object; while (o) { const k = objs.indexOf(o); if (k >= 0) return k; o = o.parent; } }
  return -1;
};
/* où se trouve un objet à l'écran (dy : hauteur au-dessus de son pied) */
E.screenOf = (obj, dy = 1) => {
  const r = canvas.getBoundingClientRect(), p = new THREE.Vector3(); obj.getWorldPosition(p); p.y += dy;
  const v = projeter(p); return { x: (v.x + 1) / 2 * r.width + r.left, y: (1 - v.y) / 2 * r.height + r.top, vis: v.z < 1 && Math.abs(v.x) < 1.2 && Math.abs(v.y) < 1.2 };
};
E.anchors = () => {
  const w = worlds[worldName]; if (!w) return [];
  const r = canvas.getBoundingClientRect();
  return w.anchors().map(a => { const v = projeter(a.p.clone()); return { id: a.id, x: (v.x + 1) / 2 * r.width + r.left, y: (1 - v.y) / 2 * r.height + r.top, vis: v.z < 1 }; });
};
/* pour les étiquettes : le point qu'elles montrent, l'objet désigné s'il y en a un, et le rectangle à l'écran de tout ce qui compte dans la scène */
{ const c = new THREE.Vector3();
  E.reperes = () => {
    const w = worlds[worldName]; if (!w) return { ancres: [], occupe: [] };
    const r = canvas.getBoundingClientRect(), occupe = [];
    for (const o of w.occupe ? w.occupe() : []) {
      if (o.b.isEmpty()) continue; let l = 1e9, t = 1e9, R = -1e9, b = -1e9, devant = true;
      for (let i = 0; i < 8 && devant; i++) { c.set(i & 1 ? o.b.max.x : o.b.min.x, i & 2 ? o.b.max.y : o.b.min.y, i & 4 ? o.b.max.z : o.b.min.z).applyMatrix4(o.g.matrixWorld); const v = projeter(c); if (v.z >= 1) devant = false; const x = (v.x + 1) / 2 * r.width, y = (1 - v.y) / 2 * r.height; l = Math.min(l, x); R = Math.max(R, x); t = Math.min(t, y); b = Math.max(b, y); }
      if (devant && R > 0 && l < r.width && b > 0 && t < r.height) occupe.push({ g: o.g, k: o.k, boite: o.b, l: l + r.left, r: R + r.left, t: t + r.top, b: b + r.top });
    }
    const ancres = w.anchors().map(a => {
      let cible = null, mieux = 1e9;
      occupe.forEach(o => { c.copy(a.p); o.g.worldToLocal(c); const B = o.boite, m = 0.7; if (c.x < B.min.x - m || c.x > B.max.x + m || c.z < B.min.z - m || c.z > B.max.z + m || c.y < B.min.y - 1 || c.y > B.max.y + 3 || c.y < B.min.y + 0.45 * (B.max.y - B.min.y)) return; const d = Math.hypot(c.x - (B.min.x + B.max.x) / 2, c.z - (B.min.z + B.max.z) / 2); if (d < mieux) { mieux = d; cible = o; } });
      const v = projeter(a.p.clone()); return { id: a.id, x: (v.x + 1) / 2 * r.width + r.left, y: (1 - v.y) / 2 * r.height + r.top, vis: v.z < 1, cible, precis: a.precis };
    });
    return { ancres, occupe };
  };
}
E.tween = tween;
