/* Pare-Brise — simulateur de conduite (monde « sim »).
   Une route (campagne, ville ou autoroute), une météo, des acteurs (piétons, voitures, vélos, animaux, feux…)
   et la voiture de l'élève : vitesse, pédales, freinage réaliste, vue cockpit, poursuite ou drone.
   Les exercices (app/exos.js) et les mises en situation des cours pilotent ce monde par son API.
   Repère : la route file vers -z. Une position sur la route s'écrit S (mètres depuis le départ). */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import * as K3 from './modeles.js';
import { buildCockpit } from './cockpit.js';
import { V, lerp, clamp, rng, geo, mat, std, cloth, glow, shadowAll, canvas, M, carMesh, fourgonMesh, policeMesh, pompiersMesh, depanneuseMesh, convoi, bleus, halo, fumeeT, personMesh, animWalk, bikeMesh, animBike, scooterMesh, motoMesh, deerMesh, animDeer, ballMesh, tractorMesh, busMesh, tramMesh, trainMesh, lightMesh, setLight, triangleMesh, ciel, CIELS, solM, vent, defile } from './modeles.js';

export const LANE = 1.75;      // centre de notre voie
export const FRONT = 1.9;      // du conducteur au pare-chocs avant
export const DECEL = { sec: 6, pluie: 4, brouillard: 6, nuit: 6, neige: 2 }; // m/s² en freinage d'urgence

/* Marquages peints : flèches de direction, de rabattement, « BUS » */
const MARKS = {};
function markTex(kind, K) {
  if (MARKS[kind]) return MARKS[kind];
  const c = canvas(192, 384, (x, w, h) => {
    x.clearRect(0, 0, w, h); x.fillStyle = '#F2F2EC'; x.strokeStyle = '#F2F2EC'; x.lineCap = 'butt'; x.lineJoin = 'round'; x.lineWidth = 16;
    const head = (cx, cy, ang) => { x.save(); x.translate(cx, cy); x.rotate(ang); x.beginPath(); x.moveTo(0, -46); x.lineTo(30, 6); x.lineTo(-30, 6); x.closePath(); x.fill(); x.restore(); };
    const line = (...pts) => { x.beginPath(); pts.forEach(([a, b], i) => (i ? x.lineTo(a, b) : x.moveTo(a, b))); x.stroke(); };
    const curve = (x0, y0, sd, y1) => { x.beginPath(); x.moveTo(x0, y0); x.quadraticCurveTo(x0, y1, x0 + sd * 40, y1); x.stroke(); head(x0 + sd * 44, y1, sd * Math.PI / 2); };
    const up = () => { line([96, 384], [96, 90]); head(96, 70, 0); };
    if (kind === 'tout-droit') up();
    else if (kind === 'gauche' || kind === 'droite') { line([96, 384], [96, 210]); curve(96, 212, kind === 'droite' ? 1 : -1, 160); }
    else if (kind === 'tout-droit-gauche' || kind === 'tout-droit-droite') { up(); curve(96, 320, kind.endsWith('droite') ? 1 : -1, 262); }
    else if (kind === 'rabat-droite' || kind === 'rabat-gauche') { const sd = kind === 'rabat-droite' ? 1 : -1; line([96 - sd * 36, 384], [96 - sd * 36, 260], [96 + sd * 30, 120]); head(96 + sd * 30, 118, sd * 0.44); }
    else if (kind === 'bus') { x.font = 'bold 92px Arial, Helvetica, sans-serif'; x.textAlign = 'center'; x.save(); x.translate(96, 192); x.scale(0.62, 1.9); x.fillText('BUS', 0, 30); x.restore(); }
    else if (kind === 'handicape') { x.fillStyle = '#1F5FD1'; x.beginPath(); x.roundRect ? x.roundRect(14, 60, 164, 264, 18) : x.rect(14, 60, 164, 264); x.fill(); x.fillStyle = '#fff'; x.strokeStyle = '#fff'; x.lineWidth = 14; x.beginPath(); x.arc(84, 104, 15, 0, 7); x.fill(); x.beginPath(); x.moveTo(84, 128); x.lineTo(84, 196); x.lineTo(132, 196); x.lineTo(150, 252); x.stroke(); x.beginPath(); x.moveTo(84, 156); x.lineTo(124, 156); x.stroke(); x.lineWidth = 12; x.beginPath(); x.arc(92, 222, 44, -0.3, Math.PI * 1.35); x.stroke(); }
    else if (kind === 'livraison') { x.strokeStyle = '#FFC91F'; x.fillStyle = '#FFC91F'; x.lineWidth = 12; x.setLineDash([44, 22]); x.strokeRect(14, 12, 164, 360); x.setLineDash([]); x.save(); x.translate(96, 192); x.rotate(-Math.PI / 2); x.font = 'bold 50px Arial, Helvetica, sans-serif'; x.textAlign = 'center'; x.scale(1.02, 1.5); x.fillText('LIVRAISON', 0, 18, 320); x.restore(); }
    else if (kind === 'velo') { x.lineWidth = 12; x.save(); x.translate(96, 192); x.rotate(-Math.PI / 2); x.scale(1.5, 1); x.beginPath(); x.arc(-34, 22, 22, 0, 7); x.stroke(); x.beginPath(); x.arc(34, 22, 22, 0, 7); x.stroke(); x.beginPath(); x.moveTo(-34, 22); x.lineTo(-12, -6); x.lineTo(22, -6); x.lineTo(34, 22); x.moveTo(-12, -6); x.lineTo(4, 22); x.lineTo(22, -6); x.stroke(); x.restore(); }
    else if (kind === 'losange') { x.lineWidth = 17; x.lineJoin = 'miter'; x.beginPath(); x.moveTo(96, 22); x.lineTo(146, 192); x.lineTo(96, 362); x.lineTo(46, 192); x.closePath(); x.stroke(); }   // voie réservée
    else if (kind === 'zebras') { x.lineWidth = 10; x.strokeRect(8, 8, 176, 368); x.save(); x.beginPath(); x.rect(8, 8, 176, 368); x.clip(); x.lineWidth = 16; for (let y = -200; y < 400; y += 46) { x.beginPath(); x.moveTo(0, y + 192); x.lineTo(192, y); x.stroke(); } x.restore(); }
  });
  const t = K.canvasTex(c); t.anisotropy = 8; return (MARKS[kind] = t);
}

/* ======================= Monde ======================= */
export function buildSim(K) {
  const s = new THREE.Scene();
  const root = new THREE.Group(); s.add(root);              // tout ce qui est posé sur la route (suit S)
  let run = new THREE.Group(); root.add(run);                // contenu de l'étape en cours

  /* ciel : le soleil est derrière nous (tout ce qu'on regarde est éclairé de face), sauf au couchant */
  const SKY = CIELS, sky = ciel(400), skyU = sky.userData.u; s.add(sky);
  const DOS = V(-0.45, 0.62, 0.64).normalize(), FACE = V(-0.32, 0.13, -1).normalize();

  /* sol + collines lointaines : le grain est calé sur le monde, il défile avec la route */
  const groundMat = solM(K3.herbeT(), 4.8, { color: 0x8FBF6A, roughness: 1 });
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(900, 900, 20, 90), groundMat); ground.rotation.x = -Math.PI / 2; ground.position.y = -0.02; ground.receiveShadow = true; s.add(ground);
  const hillMat = new THREE.MeshStandardMaterial({ color: 0x8FB4C9, roughness: 1, vertexColors: true, fog: false });
  const hills = new THREE.Group(); s.add(hills);
  for (let i = 0; i < 18; i++) { const h = new THREE.Mesh(K3.collineG(), hillMat), a = -1.5 + i * 0.176; h.position.set(Math.sin(a) * 300, -3, -Math.cos(a) * 300); h.scale.set(70 + (i * 37) % 60, 9 + (i * 13) % 17, 40); h.rotation.y = -a; hills.add(h); }

  /* chaussée : un enrobé uni (le grain vient du monde), et les marquages peints dans une texture nette */
  const tex = c => { const t = K.canvasTex(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
  const BITUME = '#74726F', BLANC = '#F4F4EF';
  // deux bandes de roulement à peine plus sombres, quelques reprises d'enrobé : la route a servi
  const enrobe = (x, w, h, voies) => {
    x.fillStyle = BITUME; x.fillRect(0, 0, w, h);
    voies.forEach(cx => [-1, 1].forEach(k => { const X = cx + k * w * 0.068, g = x.createLinearGradient(X - 26, 0, X + 26, 0); g.addColorStop(0, 'rgba(52,54,60,0)'); g.addColorStop(0.5, 'rgba(52,54,60,.17)'); g.addColorStop(1, 'rgba(52,54,60,0)'); x.fillStyle = g; x.fillRect(X - 26, 0, 52, h); }));
  };
  const usure = (x, X, y, l, L) => { x.fillStyle = BLANC; x.beginPath(); x.roundRect ? x.roundRect(X, y, l, L, 3) : x.rect(X, y, l, L); x.fill(); };
  const ROADT = {
    route: () => canvas(512, 2048, (x, w, h) => { enrobe(x, w, h, [w * 0.25, w * 0.75]); for (let y = 0; y < h; y += 256) { usure(x, 16, y, 12, 160); usure(x, w - 28, y, 12, 160); } }),
    ville: () => canvas(512, 2048, (x, w, h) => { enrobe(x, w, h, [w * 0.347, w * 0.653]); x.fillStyle = 'rgba(40,42,48,.2)'; x.fillRect(0, 0, 16, h); x.fillRect(w - 16, 0, 16, h); for (let y = 0; y < h; y += 340) { usure(x, 96, y, 6, 180); usure(x, 410, y, 6, 180); } }),
    autoroute: () => canvas(512, 2048, (x, w, h) => { enrobe(x, w, h, [w * 0.2, w * 0.55]); x.fillStyle = BLANC; x.fillRect(8, 0, 14, h); })
  };
  const roadTex = {}; const roadT = k => roadTex[k] || (roadTex[k] = tex(ROADT[k]()));
  const roadMat = solM(K3.grainT(), 1.6, { color: 0xffffff, roughness: 0.86, metalness: 0.02, envMapIntensity: 0.55 }, 0.85);
  const road = new THREE.Mesh(new THREE.PlaneGeometry(1, 520, 1, 130), roadMat); road.rotation.x = -Math.PI / 2; road.receiveShadow = true; s.add(road);
  /* les rues qui croisent la nôtre : le même enrobé, sans raccord visible */
  const asphalte = () => mat('crossM', () => solM(K3.grainT(), 1.6, { color: new THREE.Color(BITUME), roughness: 0.86, metalness: 0.02, envMapIntensity: 0.55 }, 0.85));
  const dalles = () => mat('swkM', () => solM(K3.dallesT(), 2.4, { color: 0xC8C1B4, roughness: 0.92 }, 0.8));
  const granit = () => mat('bordM', () => solM(K3.grainT(), 1.2, { color: 0xE9E6DF, roughness: 0.8 }, 0.6));
  const shoulderMat = solM(K3.herbeT(), 2.4, { color: 0xC4BE9C, roughness: 1 });
  const shoulders = [-1, 1].map(() => { const m = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 520, 1, 130), shoulderMat); m.rotation.x = -Math.PI / 2; m.receiveShadow = true; s.add(m); return m; });

  /* lumières : un soleil chaud, un ciel clair qui remplit les ombres sans les bleuir */
  const hemi = new THREE.HemisphereLight(0xF0F4FF, 0xB9AF98, 1.15); s.add(hemi);
  const sun = new THREE.DirectionalLight(0xFFF1DC, 3.0); sun.castShadow = true;
  const CARTE = 2048;
  sun.shadow.mapSize.set(CARTE, CARTE); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.035; sun.shadow.radius = 2.2;
  Object.assign(sun.shadow.camera, { left: -32, right: 32, top: 40, bottom: -40, near: 10, far: 220 });
  s.add(sun, sun.target);
  const heads = [-0.62, 0.62].map(dx => { const l = new THREE.SpotLight(0xfff1dc, 0, 70, 0.42, 0.55, 1.2); s.add(l, l.target); l.userData.dx = dx; return l; });
  const fogLamps = [-0.7, 0.7].map(dx => { const l = new THREE.SpotLight(0xfff6e6, 0, 30, 1.18, 1, 1.15); s.add(l, l.target); l.userData.dx = dx; return l; });

  /* notre voiture : capot (cockpit) + modèle complet (vues extérieures) */
  const hood = new THREE.Mesh(new THREE.SphereGeometry(1, 40, 14, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshPhysicalMaterial({ color: 0xF2F5FA, roughness: 0.25, metalness: 0.1, clearcoat: 1, clearcoatRoughness: 0.06, envMapIntensity: 0.9 }));
  hood.scale.set(1.0, 0.26, 1.0); s.add(hood);
  const me = carMesh(0xF4F6FA, { ecole: true }); me.visible = false; s.add(me);
  /* Les clignotants : une lampe orange à l'arrière, une à l'avant, un répétiteur sur l'aile, et une lueur qu'on voit en plein jour.
     Chaque lampe est posée SUR la tôle, quel que soit le modèle : avant, elles étaient dedans, et personne ne les voyait (décembre 2026). */
  function lampesOranges(g, sx, { wid = 1.8, len = 4.2, haut = false, lueur = 1 } = {}) {
    const m = new THREE.MeshStandardMaterial({ color: 0xB35A0C, emissive: 0xFF7A00, emissiveIntensity: 0.02, roughness: 0.35 }), tole = [], lueurs = []; g.updateWorldMatrix(true, true);
    g.traverse(o => { if (o.isMesh && !o.userData.plat && !o.userData.orange) tole.push(o); });
    const pose = (x, y, z, dir, l, h, r) => {
      const o = g.localToWorld(V(x, y, z)), d = g.localToWorld(V(x + dir[0], y, z + dir[1])).sub(o).normalize(), q = new THREE.Raycaster(o, d, 0, 9).intersectObjects(tole, false).find(k => k.face); if (!q) return;
      const p = g.worldToLocal(q.point.clone()), n = q.face.normal.clone().transformDirection(q.object.matrixWorld).transformDirection(g.matrixWorld.clone().invert());
      const b = new THREE.Mesh(geo('orange' + l + h, () => new RoundedBoxGeometry(l, h, 0.07, 3, 0.03)), m); b.userData.orange = true; b.position.copy(p).addScaledVector(n, 0.012); b.rotation.y = Math.atan2(n.x, n.z); g.add(b);
      const e = halo(0xFF7A00, r * 0.9 * lueur, 1); e.material.blending = THREE.NormalBlending; e.position.copy(p).addScaledVector(n, 0.16); e.visible = false; e.renderOrder = 4; g.add(e); lueurs.push(e);
    };
    const X = sx * (wid / 2 - (haut ? 0.2 : 0.27)), y = haut ? 1.0 : 0.6;
    pose(X, y, len / 2 + 2, [0, -1], haut ? 0.34 : 0.4, haut ? 0.2 : 0.12, haut ? 1.3 : 1.05); pose(X, haut ? 1.05 : 0.52, -len / 2 - 2, [0, 1], haut ? 0.34 : 0.3, haut ? 0.2 : 0.11, haut ? 1.3 : 0.95);
    if (!haut && wid > 1.4) pose(sx * 4, 0.74, -len / 2 + 0.86, [-sx, 0], 0.16, 0.06, 0.5);
    return { m, lueurs, set(on) { m.emissiveIntensity = on ? 1.7 : 0.02; lueurs.forEach(e => { e.visible = on; }); } };
  }
  const orangeG = lampesOranges(me, -1), orangeD = lampesOranges(me, 1); let clT0 = 0, bat = false, tLu = 0;
  const fogR = new THREE.MeshStandardMaterial({ color: 0x8a0d18, emissive: 0xff1020, emissiveIntensity: 0 });
  const fr = new THREE.Mesh(geo('fogR', () => new RoundedBoxGeometry(0.22, 0.08, 0.05, 2, 0.02)), fogR); fr.position.set(-0.42, 0.36, 2.115); me.add(fr);

  /* pluie / neige */
  const RAIN_N = 800;
  const rainGeo = new THREE.BufferGeometry(); const rp = new Float32Array(RAIN_N * 6); rainGeo.setAttribute('position', new THREE.BufferAttribute(rp, 3));
  const rain = new THREE.LineSegments(rainGeo, new THREE.LineBasicMaterial({ color: 0xc9d6e6, transparent: true, opacity: 0.55 })); rain.frustumCulled = false; rain.visible = false; rain.userData.warm = true; s.add(rain);
  const drops = Array.from({ length: RAIN_N }, () => ({ x: (Math.random() - 0.5) * 40, y: Math.random() * 14, z: -Math.random() * 60 + 6 }));
  const snowGeo = new THREE.BufferGeometry(); snowGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(RAIN_N * 3), 3));
  const snow = new THREE.Points(snowGeo, new THREE.PointsMaterial({ color: 0xffffff, size: 0.09, transparent: true, opacity: 0.9 })); snow.frustumCulled = false; snow.visible = false; snow.userData.warm = true; s.add(snow);

  /* ---------- état ---------- */
  const P = { s: 0, v: 0, mode: 'auto', target: 0, gas: 0, brake: 0, decel: 6, x: LANE, lastA: 0 };
  // la caisse de notre voiture : cap (elle pointe là où elle va), tangage (elle plonge au freinage), roulis (elle penche)
  const corps = { cap: 0, tang: 0, roul: 0, px: LANE };
  let cfg = { env: 'route', meteo: 'jour' }, cockpit = null, graineP = 7;
  let actors = [], ticks = new Set(), pick = [], anchorList = [], ownMats = [], signs = [], chunks = [], immeubles = [];
  let camMode = 'cockpit', camT = { pos: V(0, 0, 0), target: V(0, 0, 0), fov: 58 }, camFree = null;
  let camFrom = null, camBlend = 1;
  let garees = [], shakeK = 0, envLen = 1600, stopAtEnd = true, timeScale = 1;
  const tmpA = V(0, 0, 0), tmpB = V(0, 0, 0);
  const guide = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x34C759, transparent: true, opacity: 0.32, depthWrite: false })); guide.visible = false; s.add(guide);
  let guideLen = 0;
  const lightsCfg = { position: false, croisement: false, route: false, brouillardAv: false, brouillardAr: false, detresse: false, clignotant: null };

  const TENUES = [[0x3D7BFF, 0x2B3445, 0xF0CBAE, 0x4A2B1D, 'court'], [0xE8553F, 0x3A4A66, 0xE6B796, 0x2B1D16, 'long'], [0x2FA37A, 0x4B4238, 0x7B4A33, 0x1C1310, 'chignon'], [0xF2B233, 0x2E3A52, 0xF0CBAE, 0xC58A4A, 'long'], [0x8E6FE0, 0x2B3445, 0xA8714F, 0x1C1310, 'court'], [0xF3F0E8, 0x5B6B84, 0xE6B796, 0x4A2B1D, 'chignon'], [0x1F9BB8, 0x3B3F48, 0x7B4A33, 0x1C1310, 'court']];
  const local = S => -S;                         // z local (dans root) pour une position S
  const ahead = S => S - P.s;                   // distance devant le conducteur

  function clearRun() {
    actors.forEach(a => a.dispose && a.dispose());
    signs.forEach(g => K.disposeObj(g));
    ownMats.forEach(m => m.dispose());
    root.remove(run); run = new THREE.Group(); root.add(run);
    actors = []; signs = []; ownMats = []; pick = []; anchorList = []; chunks = []; immeubles = [];
    if (typeof egoG !== 'undefined') { egoG.clear(); aideTicks = []; aideGeos.forEach(g => g.dispose()); aideGeos.length = 0; texList.forEach(t => t.dispose()); texList = []; egoReset(); }
  }
  const own = g => { (g.userData.own || []).forEach(m => ownMats.push(m)); return g; };

  /* ---------- chargement d'une étape ---------- */
  const envCache = {}, FRAIS = new THREE.Color(0xDDE4FA);
  function applyWeather(meteo, env) {
    const night = meteo === 'nuit';
    const k = SKY[meteo === 'sec' ? 'jour' : meteo] || SKY.jour;
    skyU.top.value.set(k[0]); skyU.mid.value.set(k[1]); skyU.hor.value.set(k[2]);
    skyU.sunK.value = meteo === 'jour' || meteo === 'sec' || meteo === 'couchant' ? 1 : 0;
    skyU.cloudK.value = meteo === 'jour' || meteo === 'sec' ? 1 : meteo === 'couchant' ? 0.85 : 0; skyU.cloudC.value.set(meteo === 'couchant' ? 0xFFD8C0 : 0xffffff);
    skyU.sunDir.value.copy(meteo === 'couchant' ? FACE : DOS);
    const fogC = { pluie: 0xBAC3CE, brouillard: 0xD9DDE2, nuit: 0x141F42, neige: 0xDFE6EE, couchant: 0xF3C39B }[meteo] ?? 0xE3EDF5;
    const fogR = { pluie: [18, 170], brouillard: [4, 62], nuit: [25, 170], neige: [12, 120], couchant: [40, 300] }[meteo] ?? [70, 340];
    if (!s.fog) s.fog = new THREE.Fog(fogC, fogR[0], fogR[1]); else { s.fog.color.set(fogC); s.fog.near = fogR[0]; s.fog.far = fogR[1]; }
    const soir = meteo === 'couchant';
    hemi.intensity = night ? 1.5 : meteo === 'pluie' ? 2.15 : meteo === 'brouillard' ? 1.9 : meteo === 'neige' ? 1.6 : soir ? 1.45 : 1.15;
    hemi.color.set(night ? 0x8A97BE : soir ? 0xE6DCF4 : 0xF0F4FF); hemi.groundColor.set(night ? 0x3A3B45 : meteo === 'neige' ? 0xC8D2E0 : soir ? 0x9A8E9C : 0xB9AF98);
    sun.color.set(night ? 0x9DB4FF : soir ? 0xFFD3A4 : 0xFFF1DC);
    sun.intensity = night ? 0.16 : meteo === 'pluie' ? 1.25 : meteo === 'brouillard' ? 0.35 : meteo === 'neige' ? 1.3 : soir ? 1.9 : 3.0;
    sun.shadow.intensity = !night && meteo !== 'brouillard' ? (meteo === 'pluie' ? 0.45 : 0.86) : 0;
    groundMat.color.set(meteo === 'neige' ? 0xF4F7FB : env === 'ville' ? 0xC4BDB0 : night ? 0x5E7F52 : 0x93C36C);
    hillMat.color.set(night ? 0x1A2648 : meteo === 'neige' ? 0xDDE6EF : meteo === 'brouillard' || meteo === 'pluie' ? 0xA3AEBA : soir ? 0xC79A98 : 0xA9CDBE);
    hills.visible = env !== 'ville' && meteo !== 'brouillard';
    shoulderMat.color.set(meteo === 'neige' ? 0xF0F4F8 : env === 'autoroute' ? 0xA8AC9C : 0xC9C2A2);
    M.facadeM && (M.facadeM.emissiveIntensity = night ? 0.95 : meteo === 'pluie' || meteo === 'brouillard' ? 0.3 : 0);
    if (M.ecoleT) M.ecoleT.emissiveIntensity = night ? 0.75 : 0;
    if (cockpit) cockpit.meteo(meteo);
    const wet = meteo === 'pluie';
    [roadMat, asphalte()].forEach((m, i) => { m.roughness = wet ? 0.3 : 0.86; m.metalness = wet ? 0.06 : 0.02; m.envMapIntensity = wet ? 1.25 : 0.55; m.color.set(i ? BITUME : 0xffffff); if (wet) m.color.multiplyScalar(0.94); else if (soir) m.color.multiply(FRAIS); else if (meteo === 'neige') m.color.multiplyScalar(1.12); });
    rain.visible = wet; snow.visible = meteo === 'neige'; if (snow.visible && !snow.material.map && K.radial()) { snow.material.map = K.radial(); snow.material.size = 0.17; snow.material.depthWrite = false; snow.material.needsUpdate = true; }   // des flocons ronds
    K.setBloom(night ? 0.5 : 0.22);
    P.decel = DECEL[meteo] ?? 6;
    // environnement pour les reflets
    try { const key = meteo === 'sec' ? 'jour' : meteo; envFor(key); s.environment = envCache[key]; s.environmentIntensity = night ? 0.45 : soir ? 0.5 : 0.62; } catch (e) {}
  }
  /* le ciel d'une météo, en environnement de reflets : calculé une fois par météo */
  function envFor(key) {
    if (envCache[key]) return envCache[key];
    // pour les reflets, un ciel adouci : sinon tout ce qui est blanc vire au bleu
    const doux = [skyU.top.value.clone(), skyU.mid.value.clone()], gris = new THREE.Color(key === 'nuit' ? 0x2A3352 : 0xE6EAEE); skyU.top.value.lerp(gris, 0.5); skyU.mid.value.lerp(gris, 0.45);
    const pm = new THREE.PMREMGenerator(K.renderer()), es = new THREE.Scene(); es.add(sky.clone());
    // un sol sous l'horizon et un voile clair au zénith : la carrosserie reflète une rue, pas un vide bleu
    const solE = new THREE.Mesh(geo('envSol', () => new THREE.CircleGeometry(380, 24).rotateX(-Math.PI / 2)), new THREE.MeshBasicMaterial({ color: { nuit: 0x10162A, neige: 0xDDE4EC, pluie: 0x6E757F, brouillard: 0xC3C7CB, couchant: 0x8C7470 }[key] ?? 0x9E9C94 })); solE.position.y = -5; es.add(solE);
    const voile = new THREE.Mesh(geo('envVoile', () => new THREE.PlaneGeometry(150, 34).rotateX(Math.PI / 2)), new THREE.MeshBasicMaterial({ color: new THREE.Color(1, 1, 1).multiplyScalar(key === 'nuit' ? 0.5 : 3.4), side: THREE.DoubleSide })); voile.position.set(-60, 190, 40); es.add(voile);
    envCache[key] = pm.fromScene(es, 0.02).texture; pm.dispose(); skyU.top.value.copy(doux[0]); skyU.mid.value.copy(doux[1]); solE.material.dispose(); voile.material.dispose();
    return envCache[key];
  }
  /* prépare les reflets de chaque météo pendant que l'élève est dans les menus (la salle), jamais pendant un cours ou un
     exercice : un calcul de reflets au milieu d'une scène, c'est une image figée. Un par un, espacés. */
  function prepEnv() {
    const todo = ['jour', 'nuit', 'pluie', 'brouillard', 'neige', 'couchant'].filter(k => !envCache[k]);
    const idle = f => setTimeout(f, 700);
    const step = () => { if (!todo.length) return;
      if (K.busy && K.busy()) { setTimeout(step, 1500); return; }
      const k = todo.shift();
      try { const dir0 = skyU.sunDir.value.clone(), keep = [skyU.top.value.clone(), skyU.mid.value.clone(), skyU.hor.value.clone(), skyU.sunK.value, skyU.cloudK.value];
        const c = SKY[k] || SKY.jour; skyU.top.value.set(c[0]); skyU.mid.value.set(c[1]); skyU.hor.value.set(c[2]); skyU.sunK.value = k === 'jour' || k === 'couchant' ? 1 : 0; skyU.cloudK.value = k === 'jour' ? 1 : k === 'couchant' ? 0.85 : 0;
        skyU.sunDir.value.copy(k === 'couchant' ? FACE : DOS); envFor(k); skyU.sunDir.value.copy(dir0);
        skyU.top.value.copy(keep[0]); skyU.mid.value.copy(keep[1]); skyU.hor.value.copy(keep[2]); skyU.sunK.value = keep[3]; skyU.cloudK.value = keep[4];
      } catch (e) {}
      idle(step); };
    idle(step);
  }

  const AXE_A = 0, BAU = { x: 3.62, trait: 38, pas: 52, de: 8 };        // un trait de la bande d'arrêt d'urgence commence en S = 0, puis tous les 52 m
  const roadWidth = { route: 7, ville: 11.4, autoroute: 10 };
  const roadX = { route: 0, ville: 0, autoroute: 1.25 };
  function load(spec = {}) {
    if (K.xfade) K.xfade(460);   // d'un décor à l'autre, toujours en fondu
    clearRun(); finVoie(); charge++; nTemps++; timeScale = butTemps;
    cfg = { env: spec.env || 'route', meteo: spec.meteo || 'jour', ...spec };
    garees = []; envLen = spec.longueur || 1600; stopAtEnd = spec.stopFin !== false;
    lightsCfg.clignotant = null; lightsCfg.voyant = null; graineP = spec.graine || 7;
    P.s = spec.depart || 0; root.position.z = P.s; root.updateMatrixWorld();   // tout de suite : une image figée vise le panneau là où il est, pas là où la scène d'avant l'avait laissé (Karim : un stop, et une façade)
    P.v = (spec.kmh || 0) / 3.6; P.target = P.v; P.mode = 'auto'; P.gas = P.brake = 0; P.x = spec.voie ?? LANE; P.arc = null;
    corps.cap = corps.tang = corps.roul = 0; corps.px = P.x;
    const env = cfg.env;
    const large = spec.chaussee || roadWidth[env];      // « chaussee » : une route plus étroite (montagne, petite route de campagne)
    road.scale.x = large; road.position.set(roadX[env], 0, -200);
    const hadMap = !!roadMat.map; roadMat.map = roadT(env); roadMat.map.repeat.set(1, 520 / (env === 'ville' ? 26 : 24)); if (!hadMap) roadMat.needsUpdate = true;
    shoulders.forEach((m, i) => { const sx = i ? 1 : -1; m.visible = env !== 'ville'; m.position.set(roadX[env] + sx * (large / 2 + 0.7), -0.01, -200); });
    applyWeather(cfg.meteo, env);
    // un virage (+ : à droite, 1 = franc), un haut de côte (cote : -1) ou une montée devant nous (cote : 1)
    if (K.courbe) K.courbe((spec.virage || 0) * 0.0032, (spec.cote || 0) * 0.0011);
    const zones = (spec.zones || []).concat((spec.carrefours || []).map(S => ({ de: S - 14, a: S + 14 })));
    const free = S => !zones.some(z => S > z.de && S < z.a);
    buildDecor(env, free, spec);
    buildCenterLine(env, spec.ligne, free);
    if (cfg.meteo === 'neige') neigeSurRoute(env, large);
    lights(lightsCfg);
    pose(spec.camera || 'cockpit', 0); poste = false; montrePoste(true);
    return W;
  }

  /* ---------- route enneigée : une couche blanche, et les traces des roues dans chaque voie (Karim : « enneigée », et pas de neige) ---------- */
  function neigeSurRoute(env, large) {
    const L = envLen + 260, voies = env === 'autoroute' ? [LANE, LANE - 3.5] : [LANE, -LANE], u = x => (x - roadX[env]) / large + 0.5;
    const m = new THREE.Mesh(geo('neigeR', () => new THREE.PlaneGeometry(1, 1, 2, 300).rotateX(-Math.PI / 2)), mat(`neigeRM${env}${large}`, () => {
      const t = new THREE.CanvasTexture(K3.canvas(512, 512, (x, w) => {
        const r = rng(9); x.fillStyle = 'rgba(241,246,251,.95)'; x.fillRect(0, 0, w, w); x.globalCompositeOperation = 'destination-out';
        voies.forEach(v => [-0.76, 0.76].forEach(d => { const c = u(v + d) * w, e = 0.34 / large * w; for (let y = -8; y < w; y += 8) { const c2 = c + Math.sin(y / w * 6.2832) * 0.03 / large * w, g = x.createLinearGradient(c2 - e, 0, c2 + e, 0); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(0.3, `rgba(0,0,0,${0.5 + r() * 0.12})`); g.addColorStop(0.7, `rgba(0,0,0,${0.5 + r() * 0.12})`); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(c2 - e, y, e * 2, 8.5); } }));
        for (let i = 0; i < 260; i++) { x.fillStyle = `rgba(0,0,0,${0.04 + r() * 0.08})`; x.beginPath(); x.arc(r() * w, r() * w, 2 + r() * 9, 0, 7); x.fill(); }
      })); t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return new THREE.MeshStandardMaterial({ map: t, transparent: true, roughness: 1, metalness: 0, envMapIntensity: 0.4, depthWrite: false }); }));
    m.material.map.repeat.set(1, L / 11); m.scale.set(large, 1, L); m.position.set(roadX[env], 0.018, local(L / 2 - 200)); m.receiveShadow = true; m.renderOrder = 1; run.add(m);
  }

  /* ---------- marquage axial ---------- */
  function buildCenterLine(env, ligne, free) {
    if (env === 'autoroute') return;
    const segs = ligne || [{ de: -200, a: envLen, type: 'discontinue' }];
    const white = mat('paintW', () => new THREE.MeshStandardMaterial({ color: 0xF6F6F1, roughness: 0.62 }));
    const dashG = geo('dash', () => new THREE.PlaneGeometry(0.15, 3).rotateX(-Math.PI / 2));
    let n = 0; const list = [];
    segs.forEach(sg => {
      // ligne mixte : continue de notre côté, discontinue de l'autre
      if (sg.type === 'mixte' || sg.type === 'mixte-libre') { const ct = sg.type === 'mixte' ? 1 : -1; const m = new THREE.Mesh(geo('cont', () => new THREE.PlaneGeometry(0.15, 1, 1, 200).rotateX(-Math.PI / 2)), white); m.scale.z = sg.a - sg.de; m.position.set(0.16 * ct, 0.012, local((sg.de + sg.a) / 2)); m.receiveShadow = true; run.add(m); for (let S = sg.de; S < sg.a; S += 13) if (free(S)) list.push([S + 1.5, -0.16 * ct]); return; }
      if (sg.type === 'continue') { const m = new THREE.Mesh(geo('cont', () => new THREE.PlaneGeometry(0.15, 1, 1, 200).rotateX(-Math.PI / 2)), white); m.scale.z = sg.a - sg.de; m.position.set(sg.x || 0, 0.012, local((sg.de + sg.a) / 2)); m.receiveShadow = true; run.add(m); return; }
      const per = sg.type === 'annonce' ? 4.33 : 13;
      for (let S = sg.de; S < sg.a; S += per) if (free(S)) list.push([S + 1.5, sg.x || 0]);
    });
    if (!list.length) return;
    const im = new THREE.InstancedMesh(dashG, white, list.length); const o = new THREE.Object3D();
    list.forEach((S, i) => { const q = Array.isArray(S) ? S : [S, 0]; o.position.set(q[1], 0.012, local(q[0])); o.updateMatrix(); im.setMatrixAt(i, o.matrix); n++; });
    im.receiveShadow = true; run.add(im);
  }

  /* ---------- décor ---------- */
  /* décor instancié, découpé en tronçons de 140 m : seuls les tronçons proches sont dessinés */
  const CHUNK = 140;
  function inst(geoK, geoF, material, items, cast = false) {
    if (!items.length) return null;
    const groups = new Map();
    items.forEach(it => { const k = Math.floor(-it[2] / CHUNK); if (!groups.has(k)) groups.set(k, []); groups.get(k).push(it); });
    const o = new THREE.Object3D(), col = new THREE.Color(); let first = null;
    groups.forEach((list, k) => {
      const im = new THREE.InstancedMesh(geo(geoK, geoF), material, list.length);
      list.forEach((it, i) => { o.position.set(it[0], it[1], it[2]); o.rotation.set(0, it[6] || 0, 0); o.scale.set(it[3], it[4], it[5]); o.updateMatrix(); im.setMatrixAt(i, o.matrix); if (it[7] !== undefined) im.setColorAt(i, col.set(it[7])); });
      im.castShadow = cast; im.receiveShadow = true; im.computeBoundingSphere(); run.add(im); if (geoK.startsWith('imm')) immeubles.push({ im, list });
      chunks.push({ m: im, S0: k * CHUNK - 30, S1: (k + 1) * CHUNK + 30 }); first = first || im;
    });
    return first;
  }
  function buildDecor(env, free, spec) {
    const r = rng(spec.graine || 7), L = envLen + 120;
    const night = cfg.meteo === 'nuit', neige = cfg.meteo === 'neige';
    const montagne = env === 'route' && spec.relief === 'montagne';
    const VERTS = neige ? [0xF2F6FA, 0xE4ECF3, 0xEAF0F6] : [0x79BC5C, 0x64AE5A, 0x8FC765, 0x57A25B], vert = () => VERTS[(r() * VERTS.length) | 0], SAPIN = neige ? 0xDCE7EF : 0x4C9A66;
    const taches = [];                                            // ombres de contact au pied des arbres et du mobilier
    const poser1 = (k, f, m, L2, cast) => inst(k, f, m, L2, cast);
    /* un arbre : tronc, houppier (deux formes), ombre de contact */
    const arbres = { h0: [], h1: [], t: [] };
    const arbre = (x, S, k, haut) => { arbres[r() < 0.5 ? 'h0' : 'h1'].push([x, haut + k * 0.72, local(S), k, k * (0.94 + r() * 0.16), k, r() * 6, vert()]); arbres.t.push([x, haut / 2, local(S), 0.8 + k * 0.28, haut + 0.5, 0.8 + k * 0.28, r() * 6]); taches.push([x, 0.024, local(S), k * 1.5, 1, k * 1.5]); };
    const planter = () => { for (const k of [0, 1]) poser1('houppier' + k, () => K3.houppier(k), K3.feuillageM(), arbres['h' + k], true); poser1('trunk', K3.tronc, K3.troncM(), arbres.t, true); if (taches.length) { const m = poser1('ombreG', K3.ombreGeo, K3.ombreMat(), taches, false); void m; } };
    const sapins = []; const sapin = (x, y, S, w, h) => sapins.push([x, y + h / 2 * 0.86, local(S), w, h, w, r() * 6, SAPIN]);

    if (montagne) {
      /* Route de montagne : la paroi rocheuse à droite, la glissière et le vide à gauche, des sapins, des sommets enneigés. */
      const rocks = [], peaks = [], gposts = [];
      const GRIS = neige ? [0xF0F4F8, 0xE2E8EF, 0xD9E0E8] : [0xB2A99B, 0xA39C91, 0xC0B5A3, 0x9A968F];
      for (let S = -200; S < L; S += 4.5 + r() * 3) {
        const w = 4.5 + r() * 3.5, hh = 7 + r() * 9;
        rocks.push([6.6 + w * 0.55 + r() * 1.2, hh * 0.32, local(S), w, hh, 5 + r() * 3, r() * 3, GRIS[(r() * GRIS.length) | 0]]);
        if (r() < 0.55) rocks.push([13 + r() * 6, hh * 0.6, local(S + 2), 7 + r() * 4, hh * 1.5, 7 + r() * 4, r() * 3, GRIS[(r() * GRIS.length) | 0]]);
        if (r() < 0.5) { const ph = 5 + r() * 5; sapin(17 + r() * 16, hh * 0.9, S, 1.6 + r(), ph); }
        if (r() < 0.8) { const ph = 4 + r() * 5; sapin(-(9 + r() * 30), -1.2, S + r() * 4, 1.4 + r(), ph); }
      }
      for (let S = -200; S < L; S += 4) if (free(S)) gposts.push([-4.35, 0.4, local(S), 1, 1, 1]);
      for (let S = -150; S < L + 200; S += 90 + r() * 60) for (const sd of [-1, 1]) { const R0 = 55 + r() * 40, H0 = 70 + r() * 60, x = sd * (150 + r() * 90); peaks.push([x, H0 / 2 - 6, local(S), R0, H0, R0, r() * 3]); }
      inst('roche', K3.rocheG, mat('rockM', () => std(0xffffff, { vertexColors: true, roughness: 0.95 })), rocks, true);
      inst('pine', K3.sapinG, K3.sapinM(), sapins, true);
      inst('pic' + neige, () => K3.picG(neige), K3.vc(), peaks);
      inst('post', () => new THREE.BoxGeometry(0.12, 1, 0.12), mat('postM', () => std(0xE4E8ED, { metalness: 0.5, roughness: 0.4 })), gposts, false);
      const rail = new THREE.Mesh(K3.glissiereG(), mat('railM', () => std(0xD5DAE1, { metalness: 0.7, roughness: 0.32 }))); rail.scale.z = L + 240; rail.position.set(-4.3, 0.7, local(L / 2 - 100)); rail.castShadow = true; run.add(rail);
      // le versant : la vallée en contrebas, plus sombre, derrière la glissière
      const val = new THREE.Mesh(geo('vallee', () => new THREE.PlaneGeometry(1, 1, 4, 160).rotateX(-Math.PI / 2)), mat('valleeM' + neige, () => solM(K3.herbeT(), 4.8, { color: neige ? 0xE6ECF3 : 0x74A867, roughness: 1 }))); val.scale.set(160, 1, L + 400); val.position.set(-85.5, 0.005, local(L / 2 - 100)); val.receiveShadow = true; run.add(val);
    }

    if (env === 'route' && !montagne) {
      /* La campagne : des parcelles (blé, colza, prairie, labour) aux sillons visibles, des haies vives entre elles, des arbres
         isolés, une ligne de poteaux, des bottes de paille, une ferme de temps en temps. */
      const fields = [], hedges = [], bushes = [], poles = [], bars = [], bales = [], houses = [[], [], []], posts = [];
      const CHAMP = neige ? [0xF6F9FC, 0xECF1F6, 0xF1F5F9] : [0xEBCF72, 0xA6D06F, 0x7FBB5E, 0xC09A6B, 0xE8D94F, 0x98C96A];
      const haie = (x, S, long, sens) => { const n = Math.max(1, Math.round(long / 2.3)); for (let i = 0; i < n; i++) { const d = -long / 2 + (i + 0.5) * long / n; hedges.push([sens ? x : x + d, 0.52, local(S) + (sens ? d : 0), 1.42, 0.92 + r() * 0.24, 0.95, sens ? Math.PI / 2 : 0, neige ? 0xE8EFF5 : [0x5E9F55, 0x6BAA58, 0x569650][(r() * 3) | 0]]); } };
      for (const side of [-1, 1]) {
        let S = -230; while (S < L + 60) {
          const len = 55 + r() * 70, w = 34 + r() * 44, x0 = side * (11.5 + w / 2), c = CHAMP[(r() * CHAMP.length) | 0];
          let libre = true; for (let q = 0; q <= len; q += 4) if (!free(S + q)) { libre = false; break; }   // jamais sur une route qui croise la nôtre
          if (!libre) { S += len; continue; }
          fields.push([x0, 0.02, local(S + len / 2), w, 0.06, len - 1.2, 0, c]);
          haie(x0, S, w, false); if (r() < 0.3) haie(side * (11.5 + w), S + len / 2, len - 2, true);
          if (!neige && (c === 0xEBCF72 || c === 0xE8D94F)) for (let k = 0; k < 3; k++) { const bx = side * (16 + r() * (w - 12)), bS = S + 8 + r() * (len - 16); bales.push([bx, 0.66, local(bS), 1, 1, 1, r() * 3]); taches.push([bx, 0.06, local(bS), 2.1, 1, 2.1]); }
          S += len;
        }
      }
      for (let S = -200; S < L; S += 5 + r() * 9) for (const side of [-1, 1]) if (r() < 0.45 && free(S)) { const k = 0.6 + r() * 0.7, x = side * (6.8 + r() * 3.4); bushes.push([x, 0.4 * k, local(S), 1.05 * k, 0.85 * k, 1.05 * k, r() * 6, vert()]); }
      for (let S = -190; S < L; S += 46) if (free(S)) { poles.push([-7.4, 3.6, local(S), 1, 7.2, 1]); bars.push([-7.4, 6.7, local(S), 1.8, 0.12, 0.12]); }
      for (let S = -200; S < L; S += 7 + r() * 9) for (const side of [-1, 1]) {
        if (r() < 0.5 || !free(S)) continue; const x = side * (9.4 + r() * 26), h = 5 + r() * 6;
        if (r() < 0.35) { sapin(x, 0, S, 1.5 + r(), h); taches.push([x, 0.05, local(S), 3.6, 1, 3.6]); } else arbre(x, S, 1.7 + r() * 1.1, 1.7 + r() * 0.8);
      }
      for (let S = -150; S < L; S += 140 + r() * 160) { if (!free(S) || !free(S - 8) || !free(S + 8)) continue; const side = r() < 0.5 ? -1 : 1, x = side * (18 + r() * 12); houses[(r() * 3) | 0].push([x, 0, local(S), 1.15, 1.15, 1.15, (side > 0 ? Math.PI : 0) + (r() - 0.5) * 0.5]); }
      for (let S = -200; S < L; S += 50) if (free(S)) posts.push([4.3, 0.5, local(S), 1, 1, 1]);
      inst('field', () => new THREE.BoxGeometry(1, 1, 1), mat('fieldM', () => solM(K3.sillonT(), 2.4, { color: 0xffffff, roughness: 1 }, 0.62)), fields);
      inst('haie', K3.haieG, K3.feuillageM(), hedges);
      inst('buisson', K3.buissonG, K3.feuillageM(), bushes, true);
      inst('pole', () => new THREE.CylinderGeometry(0.09, 0.12, 1, 8), mat('poleM', () => std(0x8A6C50, { roughness: 0.9 })), poles, true);
      inst('poleB', () => new THREE.BoxGeometry(1, 1, 1), mat('poleM', () => std(0x8A6C50, { roughness: 0.9 })), bars);
      // les fils, d'un poteau à l'autre
      { const v = []; for (let i = 1; i < poles.length; i++) { const a = poles[i - 1], b = poles[i]; if (Math.abs(a[2] - b[2]) > 60) continue; for (const dx of [-0.75, 0.75]) for (let k = 0; k < 8; k++) { const f = u => [a[0] + dx, 6.78 - Math.sin(Math.PI * u) * 0.85, lerp(a[2], b[2], u)]; v.push(...f(k / 8), ...f((k + 1) / 8)); } } if (v.length) { const g = keepGeo(new THREE.BufferGeometry()); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); run.add(new THREE.LineSegments(g, mat('filM', () => new THREE.LineBasicMaterial({ color: 0x4A5260, transparent: true, opacity: 0.55 })))); } }
      inst('botte', K3.botteG, K3.vc(), bales, true);
      inst('pine', K3.sapinG, K3.sapinM(), sapins, true);
      houses.forEach((H, k) => inst('maison' + k, () => K3.maisonG(k), K3.maisonM(), H, true));
      inst('balise0', () => K3.fusion([[new THREE.CylinderGeometry(0.07, 0.08, 1, 12), 0xF8F8F5], [new THREE.CylinderGeometry(0.078, 0.078, 0.14, 12), 0x23272F, [0, 0.3, 0]], [new THREE.CylinderGeometry(0.081, 0.081, 0.05, 12), 0xE33B2E, [0, 0.3, 0]]]), K3.vc(), posts, false);
      planter();
    }

    if (env === 'ville') {
      const rb = rng((spec.graine || 7) * 31 + 5), swalk = [], bord = [], parked = [], lampP = [], lampH = [], pools = [], bancs = [], jard = [], fosses = [];
      const TEINTE = [0xFFF8EC, 0xF6E9D6, 0xFFFFFF, 0xF3EEE4, 0xFBE9DC, 0xEAF0F6];
      const reserve = spec.reserve || [], calme = S => free(S) && !reserve.some(q => Math.abs(q - S) < 7);
      // trottoirs par tronçons (coupés aux carrefours), bordure de granit
      let a = -220;
      for (let S = -220; S <= L; S += 2) { if (!free(S) || S >= L) { if (S - a > 2) for (const sd of [-1, 1]) { swalk.push([sd * 7.65, 0.075, local((a + S) / 2), 3.7, 0.15, S - a]); bord.push([sd * 5.72, 0.085, local((a + S) / 2), 0.2, 0.17, S - a]); } a = S + 2; } }
      // les façades, au bord du trottoir : des immeubles entiers, sans trou ni fenêtre étirée
      const IMM = [['pierre', 4, 5, 1], ['enduit', 3, 3, 1], ['moderne', 4, 5, 1], ['pierre', 5, 4, 2], ['enduit', 4, 4, 2]], murs = IMM.map(() => []);
      /* un panneau dont on parle ne se cache pas derrière un arbre : ceux qui le précèdent, de son côté, ne sont pas plantés */
      const masque = (S2, sd) => (spec.montres || []).some(([S, x]) => Math.sign(x) === sd && Math.abs(x) > 4.4 && S2 > S - 24 && S2 < S + 4);
      for (const sd of [-1, 1]) {
        let S = -210, avant = -1; while (S < L) { let k = (rb() * IMM.length) | 0; if (k === avant) k = (k + 1) % IMM.length; const w = K3.largeurDe(IMM[k][1]); if (free(S) && free(S + w) && free(S + w / 2)) { murs[k].push([sd * 9.5, 0, local(S + w / 2), 1, 1, 1, sd > 0 ? Math.PI : 0, TEINTE[(rb() * TEINTE.length) | 0]]); avant = k; S += w; } else S += free(S) ? 1 : 2; }
        for (let S2 = -190; S2 < L; S2 += 6 + r() * 7) { if (spec.sansGarees || !free(S2) || r() < 0.35 || reserve.some(q => Math.abs(q - S2) < 9)) continue; const g = { S: S2, x: sd * 4.6, c: [0x3A6DF0, 0xE84A4A, 0x2E3440, 0xF4F6FA, 0x9AA3AF, 0x2FA37A, 0xF2B233][(r() * 7) | 0], t: (r() * 3) | 0, sd }; if (!masque(S2, sd)) { garees.push([S2, g.x]); parked.push(g); } S2 += 3; }   // ni derrière une voiture garée (Elisa, 24 décembre 2026 : le panneau ZFE)
        for (let S2 = -190; S2 < L; S2 += 18) if (free(S2)) { const n0 = [arbres.h0, arbres.h1, arbres.t, taches].map(l => l.length); arbre(sd * 6.75, S2, 1.42 + rb() * 0.22, 2.75); if (masque(S2, sd)) [arbres.h0, arbres.h1, arbres.t, taches].forEach((l, i) => { l.length = n0[i]; }); else fosses.push([sd * 6.75, 0.156, local(S2), 1.1, 1, 1.1]); }
        for (let S2 = -208; S2 < L; S2 += 26) if (free(S2)) { lampP.push([sd * 6.15, 0.1, local(S2), 1, 1, 1, sd > 0 ? 0 : Math.PI]); lampH.push([sd * 6.15, 0.1, local(S2), 1, 1, 1, sd > 0 ? 0 : Math.PI]); pools.push([sd * 4.6, 0.03, local(S2), 10, 1, 10]); taches.push([sd * 6.15, 0.16, local(S2), 0.7, 1, 0.7]); }
        for (let S2 = -196; S2 < L; S2 += 18) { if (!calme(S2) || rb() < 0.3) continue; if (rb() < 0.5) bancs.push([sd * 8.45, 0.15, local(S2), 1, 1, 1, sd > 0 ? 0 : Math.PI]); else jard.push([sd * 8.75, 0.02, local(S2), 1, 1, 1, 0]); taches.push([sd * 8.5, 0.16, local(S2), 1.0, 1, 2.3]); }
      }
      murs.forEach((L2, k) => { const [st, b, f, g] = IMM[k]; inst(`imm${st}${b}${f}${g}`, () => K3.immeubleG(st, b, f, g), K3.facadeM(), L2, true); inst(`immD${st}${b}${f}${g}`, () => K3.immeubleD(st, b, f, g), K3.vc(), L2.map(q => q.slice(0, 7)), false); });
      inst('swk', () => new THREE.BoxGeometry(1, 1, 1), dalles(), swalk, false);
      inst('bord', () => new THREE.BoxGeometry(1, 1, 1), granit(), bord, false);
      inst('fosse', () => new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), mat('fosseM', () => std(0x6B5A48, { roughness: 1 })), fosses, false);
      taches.forEach(q => { if (q[1] < 0.1) q[1] = 0.162; });
      planter();
      inst('lampad', K3.lampadaireG, K3.vcb(), lampP, true);
      inst('lampe', K3.lampeG, night ? glow(0xffe2b0, 3) : mat('lampHM', () => std(0xF4F6F9, { roughness: 0.3 })), lampH, false);
      inst('banc', K3.bancG, K3.vc(), bancs, true); inst('jardin', K3.jardiniereG, K3.vc(), jard, true);
      if (night) { const pm = mat('poolM', () => new THREE.MeshBasicMaterial({ map: K.radial(), color: 0xffd9a8, transparent: true, opacity: 0.2, blending: THREE.AdditiveBlending, depthWrite: false })); inst('pool', () => new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), pm, pools, false); }
      // voitures garées : trois carrosseries, les mêmes pièces pour toutes (instanciées)
      ['citadine', 'berline', 'suv'].forEach((t, k) => {
        const P1 = parked.filter(p => p.t === k); if (!P1.length) return; const C = K3.caisseDe(t, 4.2, false), at = (c, dx = 0, dy = 0, dz = 0) => P1.map(p => [p.x + dx, dy, local(p.S) + dz, 1, 1, 1, 0, c ? p.c : undefined]);
        inst('gP' + t, () => C.paint, mat('paintI', () => new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: 0.26, metalness: 0.12, envMapIntensity: 1.1 })), at(true), true);
        inst('gV' + t, () => C.glass, K3.verre(), at(false)); inst('gT' + t, () => C.trim, K3.vcb(), at(false));
        const R1 = []; for (const [sx, z] of [[-1, -C.wz], [1, -C.wz], [-1, C.wz + 0.05], [1, C.wz + 0.05]]) R1.push(...at(false, sx * C.wx, 0.35, z)); inst('gR', () => K3.roueGeo(false), K3.vcb(), R1);
        inst('gF' + t, () => K3.fusion([...[-1, 1].flatMap(sx => [[new THREE.SphereGeometry(0.1, 12, 8), 0xF4F7FC, [sx * (C.W - 0.3), C.S.top[0][1] - 0.04, -C.h + 0.118], [0, sx * -0.42, 0], [1.9, 0.86, 0.75]], [new THREE.BoxGeometry(0.42, 0.13, 0.1), 0x8E1420, [sx * (C.W - 0.3), Math.min(0.8, C.S.top[C.S.top.length - 1][1] - 0.1), C.h - 0.1], [0, sx * 0.4, 0]]])]), K3.vcb(), at(false));
        inst('ombreG', K3.ombreGeo, K3.ombreMat(), P1.map(p => [p.x, 0.021, local(p.S), 2.5, 1, 4.95]), false);
      });
    }

    if (env === 'autoroute') {
      const posts = [], haieA = [];
      const horsSortie = S => !spec.sortie || S < spec.sortie - 6 || S > spec.sortie + 44;
      for (let S = -200; S < L; S += 4) { if (horsSortie(S)) posts.push([6.62, 0.4, local(S), 1, 1, 1]); posts.push([-3.97, 0.4, local(S), 1, 1, 1]); }
      for (let S = -200; S < L; S += 9 + r() * 12) for (const sd of [-1, 1]) { if (r() < 0.62) { const x = sd > 0 ? 12 + r() * 30 : -24 - r() * 30; if (r() < 0.3) sapin(x, 0, S, 1.7 + r(), 6 + r() * 5); else arbre(x, S, 2 + r() * 1.1, 1.9 + r()); } }
      for (let S = -200; S < L; S += 4) if (r() < 0.8 && horsSortie(S) && horsSortie(S - 24)) haieA.push([9.6 + r() * 0.5, 0.5, local(S), 1.5, 1.0, 1.0, Math.PI / 2, vert()]);
      inst('post', () => new THREE.BoxGeometry(0.12, 1, 0.12), mat('postM', () => std(0xE4E8ED, { metalness: 0.5, roughness: 0.4 })), posts, false);
      inst('haie', K3.haieG, K3.feuillageM(), haieA);
      const rail = mat('railM', () => std(0xD5DAE1, { metalness: 0.7, roughness: 0.32 }));
      const railDe = (x, a, b) => { const m = new THREE.Mesh(K3.glissiereG(), rail); m.scale.set(x > 0 ? -1.4 : 1.4, 1, b - a); m.position.set(x, 0.7, local((a + b) / 2)); m.castShadow = true; run.add(m); };
      railDe(-3.95, -220, L + 20); if (spec.sortie) { railDe(6.6, -220, spec.sortie - 6); railDe(6.6, spec.sortie + 44, L + 20); } else railDe(6.6, -220, L + 20);
      const blancA = mat('paintW', () => new THREE.MeshStandardMaterial({ color: 0xF6F6F1, roughness: 0.62 })), axe = [], bau = [];
      for (let S = -195; S < L; S += 13) axe.push([AXE_A, 0.012, local(S + 1.5), 1, 1, 1]);
      const fin = spec.insertion ?? -999, sortie = spec.sortie ?? -999;
      for (let S = -200 - BAU.de; S < L; S += BAU.pas) if (S > fin - 4 && !(S + BAU.trait > sortie - 60 && S < sortie + 36)) bau.push([BAU.x, 0.012, local(S + BAU.trait / 2), 1, 1, 1]);
      const T2 = []; if (spec.insertion) for (let S = -200; S < fin; S += 6.5) T2.push([BAU.x, 0.012, local(S + 1.5), 1, 1, 1]);
      if (spec.sortie) for (let S = sortie - 60; S < sortie + 22; S += 6.5) T2.push([BAU.x, 0.012, local(S + 1.5), 1, 1, 1]);
      inst('tiretT2', () => new THREE.PlaneGeometry(0.24, 3).rotateX(-Math.PI / 2), blancA, T2);
      if (spec.insertion) for (let S = fin + 2; S < fin + 34; S += 4.5) API.marquage(S, 5.0, 'zebras');
      if (spec.sortie) bretelle(sortie);
      inst('tiretAxe', () => new THREE.PlaneGeometry(0.17, 3).rotateX(-Math.PI / 2), blancA, axe); inst('tiretBau', () => new THREE.PlaneGeometry(0.3, BAU.trait).rotateX(-Math.PI / 2), blancA, bau);
      const med = new THREE.Mesh(geo('med', () => { const sh = new THREE.Shape(); [[-0.32, 0], [0.32, 0], [0.2, 0.22], [0.12, 0.92], [-0.12, 0.92], [-0.2, 0.22]].forEach(([x, y], i) => (i ? sh.lineTo(x, y) : sh.moveTo(x, y))); return new THREE.ExtrudeGeometry(sh, { depth: 1, bevelEnabled: false }).translate(0, 0, -0.5); }), granit()); med.scale.z = L + 240; med.position.set(-4.45, 0, local(L / 2 - 100)); med.castShadow = med.receiveShadow = true; run.add(med);
      // l'autre chaussée, avec ses propres marquages
      const oppRoad = new THREE.Mesh(geo('oppR', () => new THREE.PlaneGeometry(9.2, 1).rotateX(-Math.PI / 2)), asphalte()); oppRoad.scale.z = L + 240; oppRoad.position.set(-9.6, 0.001, local(L / 2 - 100)); oppRoad.receiveShadow = true; run.add(oppRoad);
      const blanc = mat('paintW', () => new THREE.MeshStandardMaterial({ color: 0xF6F6F1, roughness: 0.62 })), tirets = [];
      for (let S = -200; S < L; S += 13) tirets.push([-8.6, 0.012, local(S), 1, 1, 1]);
      inst('tiretA', () => new THREE.PlaneGeometry(0.15, 4).rotateX(-Math.PI / 2), blanc, tirets);
      for (const x of [-5.15, -12.1]) { const m = new THREE.Mesh(geo('cont', () => new THREE.PlaneGeometry(0.15, 1, 1, 200).rotateX(-Math.PI / 2)), blanc); m.scale.set(1.5, 1, L + 240); m.position.set(x, 0.012, local(L / 2 - 100)); run.add(m); }
      inst('pine', K3.sapinG, K3.sapinM(), sapins, true); planter();
    }
  }

  /* la bretelle de sortie : une voie qui s'écarte à droite, avec ses bords blancs et la pointe en zébras */
  function bretelle(S) {
    const ctr = t => [S - 8 + t * 96, 5.0 + 22 * t * t * (1.35 - 0.35 * t)], N = 40, rub = (de, a, m, y) => { const pos = [], idx = []; for (let i = 0; i <= N; i++) { const [s0, x0] = ctr(i / N), [s1, x1] = ctr(Math.min(1, i / N + 0.01)), n = Math.hypot(s1 - s0, x1 - x0) || 1, nx = (s1 - s0) / n, ns = -(x1 - x0) / n; for (const w of [de, a]) pos.push(x0 + nx * w, y, -(s0 + ns * w)); if (i < N) { const k = i * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); } }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); if (g.attributes.normal.getY(0) < 0) { g.setIndex(idx.map((_, i) => idx[i - i % 3 + [0, 2, 1][i % 3]])); g.computeVertexNormals(); } aideGeos.push(g); const o = new THREE.Mesh(g, m); o.receiveShadow = true; run.add(o); };
    const blanc = mat('paintW', () => new THREE.MeshStandardMaterial({ color: 0xF6F6F1, roughness: 0.62 }));
    rub(-1.6, 2.6, asphalte(), 0.004); rub(1.7, 1.95, blanc, 0.013); rub(-1.6, -1.35, blanc, 0.013);
    for (const [s0, x0] of [[S + 36, 4.6], [S + 40.5, 5.1]]) API.marquage(s0, x0, 'zebras');
  }
  /* ======================= Acteurs ======================= */
  /* Un acteur : un groupe 3D posé en (S, x), avec une vitesse sur la route (vS) et en travers (vx).
     Le cap du modèle suit automatiquement son déplacement. */
  function actor(g, o = {}) {
    const a = { g, S: o.S || 0, x: o.x || 0, y: o.y || 0, vS: o.vS || 0, vx: o.vx || 0, kind: o.kind, len: o.len || 4.2, wid: o.wid || 1.8, alive: true, heading: o.heading, brake: false, data: o.data || {}, tick: null, hit: null };
    g.position.set(a.x, a.y, local(a.S)); if (a.heading !== undefined) g.rotation.y = a.heading;
    run.add(g); own(g); actors.push(a);
    a.go = (vS = 0, vx = 0) => { a.vS = vS; a.vx = vx; a.but = null; return a; };
    /* aller vers une vitesse, en accélérant ou en freinant comme un vrai usager (acc en m/s²) */
    a.vers = (vS = 0, vx = 0, acc = 3) => { a.but = { vS, vx, acc }; return a; };
    a.remove = () => { a.alive = false; run.remove(g); };
    a.dispose = () => {};
    a.ahead = () => a.S - P.s;
    return a;
  }
  /* la boîte d'un objet, dans son propre repère (mesurée une fois) : sans les halos ni les faisceaux */
  const boites = new WeakMap();
  const boiteDe = g => {
    let b = boites.get(g); if (b) return b;
    b = new THREE.Box3(); const inv = new THREE.Matrix4(), m = new THREE.Matrix4(), q = new THREE.Box3(); g.updateWorldMatrix(true, true); inv.copy(g.matrixWorld).invert();
    g.traverse(o => { if (!o.isMesh || !o.geometry || (o.material && (o.material.blending === THREE.AdditiveBlending || o.material.depthWrite === false))) return; if (!o.geometry.boundingBox) o.geometry.computeBoundingBox(); b.union(q.copy(o.geometry.boundingBox).applyMatrix4(m.multiplyMatrices(inv, o.matrixWorld))); });
    boites.set(g, b); return b;
  };
  const API = {
    voiture(o = {}) { const g = carMesh(o.couleur ?? [0x3A6DF0, 0xE84A4A, 0x9AA3AF, 0x2FA37A, 0x2E3440][(graineP * 3 + actors.length * 2) % 5], { gyro: o.gyro, long: o.long }); return actor(g, { kind: 'voiture', ...o, heading: o.heading ?? (o.sens === -1 ? Math.PI : 0) }); },
    ...Object.fromEntries([['ambulance', () => fourgonMesh('ambulance'), 5.4, 2], ['samu', () => fourgonMesh('samu'), 5.4, 2], ['vsav', () => fourgonMesh('vsav'), 5.4, 2], ['fourgon', o => fourgonMesh('fourgon', o.couleur), 5.4, 2], ['police', () => policeMesh(), 4.2, 1.8], ['gendarmerie', () => policeMesh(true), 4.2, 1.8], ['pompiers', () => pompiersMesh(), 7.2, 2.3], ['depanneuse', o => depanneuseMesh(o.charge), 6.2, 2.1]]
      .map(([k, f, len, wid]) => [k, (o = {}) => { const g = f(o); if (o.gyro === false) delete g.userData.gyro; return actor(g, { kind: 'voiture', len, wid, ...o, heading: o.heading ?? (o.sens === -1 ? Math.PI : 0) }); }])),
    // chaque passant a son allure ; la nuit, sans gilet, il est habillé sombre (c'est tout le sujet)
    pieton(o = {}) { if (o.haut === undefined && !o.gilet) { const t = cfg.meteo === 'nuit' ? [0x2A2F3A, 0x1E222B] : TENUES[(graineP * 5 + actors.length * 3) % TENUES.length]; o = { bas: t[1], peau: t[2], cheveux: t[3], coiffure: t[4], ...o, haut: t[0] }; } if (cfg.meteo === 'nuit' && !o.coiffure) o = { ...o, coiffure: 'court' }; const g = personMesh(o); return actor(g, { kind: 'pieton', len: 0.5, wid: 0.5, ...o }); },
    enfant(o = {}) { return API.pieton({ enfant: true, haut: 0xFF5A5F, cartable: true, ...o }); },
    velo(o = {}) { const g = bikeMesh(o); return actor(g, { kind: 'velo', len: 1.8, wid: 0.7, ...o }); },
    biche(o = {}) { const g = deerMesh(); return actor(g, { kind: 'biche', len: 1.4, wid: 0.6, ...o }); },
    ballon(o = {}) { const g = ballMesh(); return actor(g, { kind: 'ballon', len: 0.3, wid: 0.3, ...o }); },
    tracteur(o = {}) { const g = tractorMesh(); return actor(g, { kind: 'tracteur', len: 4, wid: 2.2, ...o }); },
    bus(o = {}) { const g = busMesh(o.couleur ?? 0x1E5BFF); return actor(g, { kind: 'bus', len: 11, wid: 2.5, ...o, heading: o.heading ?? (o.sens === -1 ? Math.PI : 0) }); },
    camion(o = {}) { const g = busMesh(o.couleur ?? 0xE84A4A, true); if (o.convoi) convoi(g); else if (o.gyro) bleus(g, [[-0.8, 3.14, -5.5], [0.8, 3.14, -5.5]], 0.3, true); return actor(g, { kind: 'camion', len: 11, wid: 2.5, ...o, heading: o.heading ?? (o.sens === -1 ? Math.PI : 0) }); },
    trottinette(o = {}) { const g = scooterMesh(o); return actor(g, { kind: 'trottinette', len: 1.1, wid: 0.6, ...o }); },
    moto(o = {}) { const g = motoMesh(o); return actor(g, { kind: 'moto', len: 2.1, wid: 0.8, ...o }); },
    tram(o = {}) { const g = tramMesh(o.couleur ?? 0x2FA37A); return actor(g, { kind: 'tram', len: 23, wid: 2.5, ...o, heading: o.heading ?? (o.sens === -1 ? Math.PI : 0) }); },
    train(o = {}) { const g = trainMesh(o.couleur ?? 0xC9D0DA); return actor(g, { kind: 'train', len: 35, wid: 2.6, ...o, heading: o.heading ?? (o.sens === -1 ? Math.PI : 0) }); },
    triangle(o = {}) { const g = triangleMesh(); return actor(g, { kind: 'triangle', len: 0.4, wid: 0.6, ...o }); },
    feu(o = {}) { const g = lightMesh(o); const a = actor(g, { kind: 'feu', len: 0.3, wid: 0.3, x: 4.3, ...o }); a.set = st => setLight(g, st); a.set(o.etat || 'vert'); const fl = g.userData.flecheO; if (fl) a.tick = (dt, t) => { fl.visible = Math.sin(t * 6) > -0.2; }; return a; },
    portiere(o = {}) {
      const g = carMesh(o.couleur ?? 0x2E3440); const door = new THREE.Group(); door.position.set(-0.92, 0.62, -0.55);
      const d = new THREE.Mesh(geo('door', () => new RoundedBoxGeometry(0.08, 0.95, 1.05, 2, 0.03).translate(0, 0.1, 0.52)), M['paint' + (o.couleur ?? 0x2E3440)]); door.add(d); g.add(door);
      const p = personMesh({ haut: 0x5856D6 }); p.scale.setScalar(0.92); p.position.set(-0.35, -0.55, 0.1); g.add(p);
      const a = actor(g, { kind: 'portiere', x: 4.6, ...o }); a.entrouvre = k => { door.rotation.y = -1.05 * k; }; a.open = (ms = 650) => K.tween(ms, a.entrouvre); return a;
    },
    panneau(id, S, x = 4.3, o = {}) { const g = K.makeSign(id, o.taille || 0.9, o.mat ?? 1.35, 0.15); g.userData.signId = id; g.position.set(x, 0, local(S)); if (o.face) g.rotation.y = o.face;
      if (o.pan) { const t = o.taille || 0.9, tp = t * 0.94, h = K.makeSign('M:' + o.pan, tp, 0, 0.15); h.position.set(0, (o.mat ?? 1.35) - t * 0.1 - tp / 2, 0); g.add(h); }   // la petite plaque blanche, dessous : elle précise
      run.add(g); signs.push(g); return g; },
    /* un panneau sous la neige : une plaque de poudreuse à sa forme, qui glisse d'un bloc quand on veut le lire. ech < 1 : le bord dépasse */
    enneige(g, ech = 1) {
      const { front, head, size } = g.userData, u = { p: { value: 0 }, n: { value: ech < 1 ? 0.05 : 0.018 } };
      const m = new THREE.ShaderMaterial({ transparent: true, uniforms: u, toneMapped: false,
        vertexShader: 'varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
        fragmentShader: `uniform float p; varying vec2 vU; float h(vec2 q){ return fract(sin(dot(q, vec2(41.3, 289.1))) * 43758.5); } float b(vec2 q){ vec2 i = floor(q), f = q - i; f = f*f*(3.0-2.0*f); return mix(mix(h(i), h(i+vec2(1,0)), f.x), mix(h(i+vec2(0,1)), h(i+vec2(1,1)), f.x), f.y); }
          void main(){ float n = b(vU * 7.0) * 0.6 + b(vU * 17.0) * 0.4, e = b(vU * 7.0 + vec2(0.06, 0.1)) * 0.6 + b(vU * 17.0 + vec2(0.1, 0.16)) * 0.4; float l = clamp(0.5 + (n - e) * 2.4 + (vU.y - 0.5) * 0.22, 0.0, 1.0); vec3 c = mix(vec3(0.71, 0.79, 0.90), vec3(1.0), l); gl_FragColor = vec4(c, 1.0 - smoothstep(0.72, 1.0, p)); }` });
      const f = new THREE.Mesh(front.geometry, m); f.scale.setScalar(size * ech); f.position.set(0, ech < 1 ? -size * 0.055 : 0, 0.035); f.renderOrder = 3; head.add(f); ownMats.push(m);
      // des flocons qui se détachent quand la plaque part
      const nb = 26, gr = new THREE.InstancedMesh(geo('grain', () => new THREE.IcosahedronGeometry(1, 0)), mat('grainM', () => std(0xFFFFFF, { roughness: 0.9 })), nb), o = new THREE.Object3D(), G = Array.from({ length: nb }, (_, i) => ({ x: ((i * 0.618) % 1 - 0.5) * size * 0.7, y: (((i * 0.37) % 1) - 0.4) * size * 0.6, v: 0.3 + ((i * 0.77) % 1) * 0.9, r: 0.018 + ((i * 0.53) % 1) * 0.035 })); gr.visible = false; gr.frustumCulled = false; head.add(gr);
      return { glisse(ms = 900) { gr.visible = ms > 0; const fin = () => { f.visible = false; gr.visible = false; }; if (!ms) { fin(); return Promise.resolve(); }
        return K.tween(ms, (e, k) => { u.p.value = k; f.position.y = (ech < 1 ? -size * 0.055 : 0) - size * 1.25 * k * k; f.rotation.z = -0.1 * k * k; G.forEach((q, i) => { const s2 = Math.max(0, k * 1.5 - 0.15), y = q.y - s2 * s2 * 1.5 * q.v; o.position.set(q.x + q.x * s2 * 0.5, y, 0.12 + s2 * 0.25 * q.v); o.scale.setScalar(q.r * Math.max(0, 1 - Math.max(0, k - 0.7) / 0.3)); o.updateMatrix(); gr.setMatrixAt(i, o.matrix); }); gr.instanceMatrix.needsUpdate = true; }, K.ease.lin).then(fin); } };
    },
    /* marquage au sol : flèche ou « BUS », posé dans une voie (x = centre de la voie) */
    marquage(S, x, kind) {
      const m = new THREE.Mesh(geo('mark', () => new THREE.PlaneGeometry(2.25, 4.5).rotateX(-Math.PI / 2)), new THREE.MeshBasicMaterial({ map: markTex(kind, K), transparent: true, depthWrite: false, toneMapped: false, color: cfg.meteo === 'nuit' ? 0x9aa0a8 : 0xffffff }));
      ownMats.push(m.material); m.position.set(x, 0.016, local(S)); m.renderOrder = 1; run.add(m); return m;
    },
    /* bordure de trottoir peinte en jaune, à droite : arrêt et stationnement interdits (continue) ou stationnement interdit (tirets) */
    bordJaune(de, a, tirets = false) {
      const m = mat('jauneB', () => std(0xFFC91F, { roughness: 0.55 })), g = geo('cube1', () => new THREE.BoxGeometry(1, 1, 1)), pas = tirets ? 3 : a - de;
      for (let S = de; S < a; S += pas) { const L = tirets ? 1.5 : a - de, b = new THREE.Mesh(g, m); b.scale.set(0.25, 0.185, L); b.position.set(5.71, 0.09, local(S + L / 2)); b.receiveShadow = true; run.add(b); }
    },
    /* le clignotant d'un autre véhicule : deux feux orange, à l'avant et à l'arrière, du côté où il veut aller */
    clignote(a, cote) {
      const o = lampesOranges(a.g, cote === 'g' ? -1 : 1, { wid: a.wid || 1.8, len: a.len || 4.2, haut: a.kind === 'bus' || a.kind === 'camion', lueur: 1.5 }); ownMats.push(o.m, ...o.lueurs.map(e => e.material));
      aideTicks.push((dt, t) => o.set(Math.sin(t * 8) > 0));
    },
    /* les phares d'un autre véhicule : « route », pleins feux qui éblouissent ; sinon un halo discret */
    phares(a, sorte) {
      const x = (a.wid || 1.8) / 2 - 0.3, z = -(a.len || 4) / 2 - 0.1, y = a.kind === 'camion' || a.kind === 'bus' ? 0.86 : 0.68, r = sorte === 'route';
      for (const s of [-1, 1]) { const h = halo(r ? 0xFFF6DF : 0xFFE7B8, r ? 3.6 : 1.3, r ? 1 : 0.7); h.position.set(s * x, y, z); a.g.add(h); ownMats.push(h.material); }
    },
    /* un voyant s'allume au tableau de bord (huile, moteur) ; null : tout est éteint */
    voyant(k) { lightsCfg.voyant = k || null; },
    /* voie de tramway qui traverse la route en S */
    rails(S) {
      const steel = mat('railS', () => std(0x9AA1AB, { metalness: 0.8, roughness: 0.35 })), slab = mat('railB', () => std(0x5C6168, { roughness: 0.9 }));
      const bed = new THREE.Mesh(geo('railBed', () => new THREE.PlaneGeometry(1, 2.6).rotateX(-Math.PI / 2)), slab); bed.scale.x = 160; bed.position.set(0, 0.009, local(S)); bed.receiveShadow = true; run.add(bed);
      for (const dz of [-0.72, 0.72]) { const r = new THREE.Mesh(geo('railL', () => new THREE.BoxGeometry(1, 0.04, 0.09)), steel); r.scale.x = 160; r.position.set(0, 0.02, local(S) + dz); run.add(r); }
    },
    passage(S, o = {}) {
      const white = mat('paintW', () => new THREE.MeshStandardMaterial({ color: 0xF6F6F1, roughness: 0.62 }));
      const half = (o.largeur || (cfg.env === 'ville' ? 11.4 : 7)) / 2;
      for (let x = -half + 0.5; x < half - 0.3; x += 1.0) { const m = new THREE.Mesh(geo('zebra', () => new THREE.PlaneGeometry(0.5, 4).rotateX(-Math.PI / 2)), white); m.position.set(x, 0.014, local(S)); m.receiveShadow = true; run.add(m); }
    },
    ligneStop(S, type = 'stop') {
      const white = mat('paintW', () => new THREE.MeshStandardMaterial({ color: 0xF6F6F1, roughness: 0.62 }));
      if (type === 'stop' || type === 'feu') { const m = new THREE.Mesh(geo('stopL', () => new THREE.PlaneGeometry(3.4, 0.5).rotateX(-Math.PI / 2)), white); m.position.set(LANE, 0.014, local(S)); run.add(m); }
      else for (let x = 0.2; x < 3.4; x += 0.85) { const m = new THREE.Mesh(geo('cedL', () => new THREE.PlaneGeometry(0.5, 0.5).rotateX(-Math.PI / 2)), white); m.position.set(x + 0.25, 0.014, local(S)); run.add(m); }
    },
    carrefour(S, o = {}) {
      const w = o.largeur || 7, parts = o.forme === 'T-droite' ? [[0, 100]] : o.forme === 'T-gauche' ? [[-100, 0]] : [[-100, 100]], ouvert = sd => !((o.forme === 'T-droite' && sd < 0) || (o.forme === 'T-gauche' && sd > 0));
      parts.forEach(([x0, x1]) => { const m = new THREE.Mesh(geo('crossR', () => new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2)), asphalte()); m.scale.set(x1 - x0, 1, w); m.position.set((x0 + x1) / 2, 0.006, local(S)); m.receiveShadow = true; run.add(m); });
      if (o.ligne) API.ligneStop(S - w / 2 - 0.6, o.ligne);
      if (cfg.env === 'ville') {
        /* la rue qui croise a ses trottoirs, ses arbres et ses façades : on voit loin des deux côtés, jamais dans le vide.
           Les angles restent dégagés (dalles et jardinières basses) : une voiture qui arrive se voit. */
        const rb = rng(Math.round(S * 7) + 3), murs = {}, IMM = [['pierre', 4, 5, 1], ['moderne', 4, 5, 1], ['enduit', 4, 4, 2]], TE = [0xFFF8EC, 0xF6E9D6, 0xFFFFFF, 0xF3EEE4], arb = [[], []], tr = [], om = [], jar = [], dal = [], bor = [];
        for (const sd of [-1, 1]) for (const dz of [-1, 1]) {
          const lg = ouvert(sd);
          dal.push([sd * 9.0, 0.075, local(S) + dz * (w / 2 + 5.6), 6.6, 0.15, 10.8]);                       // le coin, jusqu'à la première façade
          if (!lg) continue;
          dal.push([sd * 56, 0.075, local(S) + dz * (w / 2 + 5.6), 88, 0.15, 10.8]);
          bor.push([sd * 53, 0.085, local(S) + dz * (w / 2 + 0.12), 94.6, 0.17, 0.2], [sd * 5.72, 0.085, local(S) + dz * (w / 2 + 5.6), 0.2, 0.17, 10.8]);
          jar.push([sd * 8.6, 0.02, local(S) + dz * (w / 2 + 7.2), 1, 1, 1, Math.PI / 2]);
          let x = 20.5; while (x < 92) { const k = (rb() * IMM.length) | 0, L2 = K3.largeurDe(IMM[k][1]); (murs[k] = murs[k] || []).push([sd * (x + L2 / 2), 0, local(S) + dz * 14.2, 1, 1, 1, dz > 0 ? Math.PI / 2 : -Math.PI / 2, TE[(rb() * TE.length) | 0]]); x += L2; }
          for (let x2 = 24; x2 < 84; x2 += 13) { const k = 1.45 + rb() * 0.2, X = sd * x2, Z = local(S) + dz * (w / 2 + 2.4); arb[(rb() * 2) | 0].push([X, 2.75 + k * 0.72, Z, k, k, k, rb() * 6, cfg.meteo === 'neige' ? 0xEAF0F6 : [0x79BC5C, 0x64AE5A, 0x8FC765][(rb() * 3) | 0]]); tr.push([X, 1.4, Z, 1.2, 3.25, 1.2, rb() * 6]); om.push([X, 0.162, Z, k * 1.5, 1, k * 1.5]); }
        }
        // T : en face de la rue qui débouche, les façades continuent
        if (o.forme) { const sd = o.forme === 'T-droite' ? -1 : 1; for (let z = -9.45, i = 0; i < 2; i++, z += 13.5) (murs[0] = murs[0] || []).push([sd * 9.5, 0, local(S) + z + 2.7, 1, 1, 1, sd > 0 ? Math.PI : 0, TE[i]]); dal.push([sd * 7.65, 0.075, local(S), 3.7, 0.15, 28]); bor.push([sd * 5.72, 0.085, local(S), 0.2, 0.17, 28]); }
        inst('swk', () => new THREE.BoxGeometry(1, 1, 1), dalles(), dal); inst('bord', () => new THREE.BoxGeometry(1, 1, 1), granit(), bor);
        Object.entries(murs).forEach(([k, L2]) => { const [st, b, f, g] = IMM[k]; inst(`imm${st}${b}${f}${g}`, () => K3.immeubleG(st, b, f, g), K3.facadeM(), L2, true); inst(`immD${st}${b}${f}${g}`, () => K3.immeubleD(st, b, f, g), K3.vc(), L2.map(q => q.slice(0, 7))); });
        arb.forEach((L2, k) => inst('houppier' + k, () => K3.houppier(k), K3.feuillageM(), L2, true)); inst('trunk', K3.tronc, K3.troncM(), tr, true); inst('ombreG', K3.ombreGeo, K3.ombreMat(), om); inst('jardin', K3.jardiniereG, K3.vc(), jar, true);
      } else for (const sd of [-1, 1]) for (const dz of [-1, 1]) { if (!ouvert(sd)) continue; const m = new THREE.Mesh(geo('accot', () => new THREE.PlaneGeometry(1, 1.2).rotateX(-Math.PI / 2)), shoulderMat); m.scale.x = 94; m.position.set(sd * 51.5, 0.004, local(S) + dz * (w / 2 + 0.6)); m.receiveShadow = true; run.add(m); }
    },
    giratoire(S, o = {}) {
      const R0 = o.rIn || 7, R1 = o.rOut || 14, cz = local(S + R1), neige = cfg.meteo === 'neige';
      if (cfg.env === 'ville') { const pl = new THREE.Mesh(geo('placeG', () => new THREE.RingGeometry(14, 30, 72).rotateX(-Math.PI / 2)), dalles()); pl.position.set(0, -0.011, cz); pl.receiveShadow = true; run.add(pl); }
      for (const sd of [-1, 1]) { const b = new THREE.Mesh(geo('crossR', () => new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2)), asphalte()); b.scale.set(88, 1, 7); b.position.set(sd * 57, 0.004, cz); b.receiveShadow = true; run.add(b); }
      const ring = new THREE.Mesh(geo('ring', () => new THREE.RingGeometry(7, 14, 96).rotateX(-Math.PI / 2)), asphalte());
      ring.position.set(0, 0.008, cz); ring.receiveShadow = true; run.add(ring);
      // l'îlot : une pelouse bombée, une bordure de granit, des massifs de fleurs et un arbre au milieu
      const isl = new THREE.Mesh(geo('isl', () => new THREE.SphereGeometry(6.8, 56, 12, 0, 6.2832, 0, Math.PI / 2).scale(1, 0.13, 1)), mat('islM' + neige, () => solM(K3.herbeT(), 2.4, { color: neige ? 0xF2F6FA : 0x93C96A, roughness: 1 }))); isl.position.set(0, 0.12, cz); isl.receiveShadow = true; run.add(isl);
      const curb = new THREE.Mesh(geo('islC', () => new THREE.TorusGeometry(6.86, 0.2, 10, 96).rotateX(Math.PI / 2)), granit()); curb.position.set(0, 0.1, cz); curb.receiveShadow = true; run.add(curb);
      const ext = new THREE.Mesh(geo('islE', () => new THREE.TorusGeometry(14.05, 0.13, 8, 120).rotateX(Math.PI / 2)), granit()); ext.position.set(0, 0.0, cz); run.add(ext);
      const c = neige ? 0xEAF0F6 : 0x6FB65C, z0 = cz;
      inst('houppier0', () => K3.houppier(0), K3.feuillageM(), [[0, 4.5, z0, 2.1, 2.0, 2.1, 0.4, c]], true); inst('trunk', K3.tronc, K3.troncM(), [[0, 2.0, z0, 1.6, 3.4, 1.6]], true);
      const mas = []; for (let i = 0; i < 14; i++) { const a = i / 14 * 6.2832; mas.push([Math.cos(a) * 4.4, 0.72, z0 + Math.sin(a) * 4.4, 0.62, 0.42, 0.62, a, neige ? 0xF2F6FA : [0xE8657F, 0xF4C64B, 0x9C7BE8, 0xF08A4B][i % 4]]); } inst('buisson', K3.buissonG, K3.feuillageM(), mas, true);
      // deux voies : la ligne pointillée qui les sépare
      if (o.voies === 2) { const n = 26, im = new THREE.InstancedMesh(geo('dash', () => new THREE.PlaneGeometry(0.15, 3).rotateX(-Math.PI / 2)), mat('paintW', () => new THREE.MeshStandardMaterial({ color: 0xF6F6F1, roughness: 0.62 })), n), q = new THREE.Object3D(); for (let i = 0; i < n; i++) { const a = i / n * 6.2832; q.position.set(Math.cos(a) * 10.5, 0.02, cz + Math.sin(a) * 10.5); q.rotation.set(0, -a, 0); q.scale.set(1, 1, 0.42); q.updateMatrix(); im.setMatrixAt(i, q.matrix); } im.receiveShadow = true; run.add(im); }
      API.ligneStop(S - 0.4, 'cedez');
      return { cz, R: (R0 + R1) / 2, S };
    },
    /* une voiture qui tourne dans l'anneau du giratoire S : angle de départ (0 : à droite, 90 : en face, 180 : à gauche, 270 : à notre entrée) et vitesse */
    dansAnneau(a, S, deg, kmh) {
      const R = 10.5, cS = S + 14; let th = deg * Math.PI / 180; const v0 = kmh / 3.6; a.fixedHeading = true; a.vS = a.vx = 0; a.vAnneau = v0;
      const pose1 = () => { a.x = R * Math.cos(th); a.S = cS + R * Math.sin(th); a.g.rotation.y = th; }; pose1();
      a.tick = dt => { if (a.sort) { a.tick = null; a.fixedHeading = false; const v = a.vAnneau; a.vS = Math.cos(th) * v; a.vx = -Math.sin(th) * v; return; } th += a.vAnneau / R * dt; pose1(); (a.g.userData.wheels || []).forEach(w => { w.rotation.x -= a.vAnneau * dt / 0.35; }); };
      return a;
    },
    /* un autre véhicule suit un chemin de points [S, x], depuis l'endroit où il est : un camion qui s'écarte avant de tourner, une voiture qui se gare */
    trajet(a, pts, kmh = 15) {
      const v = Math.abs(kmh) / 3.6, rec = kmh < 0, r0 = a.g.rotation.y + (rec ? Math.PI : 0), cs = Math.cos(r0), sn = -Math.sin(r0), Q = pts.slice(); while (Q.length > 1 && (Q[0][0] - a.S) * cs + (Q[0][1] - a.x) * sn < 0.8) Q.shift();
      const c = chemin([[a.S, a.x], [a.S + cs * 0.5, a.x + sn * 0.5], ...Q], r0), L = c.L; let u = 0, w = Math.hypot(a.vS, a.vx); a.but = null; a.vS = a.vx = 0; a.fixedHeading = true; a.brake = false;
      a.tick = dt => {
        w += clamp(v - w, -3 * dt, 2 * dt); u += w * dt; a.vire = u < L && tourneEncore(c, u, w); const q = c.pose(Math.min(u, L)); a.x = q.x; a.S = q.S; a.sur = w; a.g.rotation.y = q.cap + (rec ? Math.PI : 0);
        (a.g.userData.wheels || []).forEach(r => { r.rotation.x -= (rec ? -1 : 1) * w * dt / 0.4; });
        if (u >= L) { a.tick = null; a.sur = undefined; if (rec || v < 0.3) return; a.fixedHeading = false; a.vS = Math.cos(q.cap) * w; a.vx = -Math.sin(q.cap) * w; }
      };
      return a;
    },
    /* un sas vélo devant le feu : première ligne (la nôtre), la case avec son vélo, puis la ligne des cyclistes */
    sas(S) { API.ligneStop(S, 'feu'); API.ligneStop(S - 4.6, 'feu'); API.marquage(S - 2.3, LANE, 'velo'); },
    chevrons(de, a, pas = 40) {
      const white = mat('paintW', () => new THREE.MeshStandardMaterial({ color: 0xF6F6F1, roughness: 0.62 }));
      /* de grands V peints au milieu de la voie, pointe vers l'avant, comme sur l'autoroute (assez grands pour se voir de haut) */
      for (let S = de; S < a; S += pas) for (const sd of [-1, 1]) { const m = new THREE.Mesh(geo('chev2', () => new THREE.PlaneGeometry(0.42, 3.4).rotateX(-Math.PI / 2)), white); m.position.set(LANE + sd * 0.92, 0.014, local(S) + 1.15); m.rotation.y = sd * 0.62; run.add(m); }
    }
  };

  /* ======================= Aides visuelles des cours =======================
     Ce qui explique, posé dans la scène au moment où la voix en parle : zones au sol (angles morts, marges, distances),
     bandes de réaction et de freinage, faisceau des phares, capteurs, champ de vision, flèches de trajectoire, cibles,
     règles graduées, et quelques accessoires (radar, borne de recharge, passage à niveau, plots, manche à air, flaque,
     victime, aire de repos, borne d'appel, issue de secours, balises de tunnel, affichette). */
  const COLS = { rouge: 0xFF3B30, orange: 0xFF9F0A, jaune: 0xFFD60A, vert: 0x30D158, bleu: 0x0A84FF, violet: 0xBF5AF2, blanc: 0xFFFFFF, cyan: 0x64D2FF, ambre: 0xFFC629 };
  const col = c => (typeof c === 'number' ? c : COLS[c] ?? 0x0A84FF);
  const basic = (c, o, extra = {}) => { const m = new THREE.MeshBasicMaterial({ color: col(c), transparent: true, opacity: o, depthWrite: false, toneMapped: false, ...extra }); ownMats.push(m); return m; };
  const aideGeos = [];
  const keepGeo = g => { aideGeos.push(g); return g; };
  function rrShape(w, l, r) {
    const s = new THREE.Shape(), x = -w / 2, y = -l / 2; r = Math.max(0.01, Math.min(r, w / 2, l / 2));
    s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r); s.lineTo(x + w, y + l - r); s.quadraticCurveTo(x + w, y + l, x + w - r, y + l);
    s.lineTo(x + r, y + l); s.quadraticCurveTo(x, y + l, x, y + l - r); s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y); return s;
  }
  // un rectangle arrondi posé au sol (centré), rempli et cerné ; « long » dans le sens de la marche
  function sol(w, l, c, o = 0.26, contour = true) {
    const g = new THREE.Group(), r = Math.min(0.6, w * 0.3, l * 0.3), mats = [];
    const fm = basic(c, o); const f = new THREE.Mesh(keepGeo(new THREE.ShapeGeometry(rrShape(w, l, r)).rotateX(-Math.PI / 2)), fm); f.position.y = 0.035; f.renderOrder = 3; g.add(f); mats.push(fm);
    if (contour && w > 0.4 && l > 0.4) { const sh = rrShape(w, l, r); sh.holes.push(rrShape(w - 0.22, l - 0.22, Math.max(0.02, r - 0.11))); const em = basic(c, 0.92); const e = new THREE.Mesh(keepGeo(new THREE.ShapeGeometry(sh).rotateX(-Math.PI / 2)), em); e.position.y = 0.037; e.renderOrder = 4; g.add(e); mats.push(em); }
    return { g, mats };
  }
  const egoG = new THREE.Group(); s.add(egoG);
  let aideTicks = [];
  function poser(g, a, acts) {
    if (a.ego) { g.position.set(a.dx || 0, a.y || 0, -(a.dz || 0)); egoG.add(g); }
    else if (a.acteur !== undefined && acts && acts[a.acteur]) { g.position.set(a.dx || 0, a.y || 0, -(a.dz || 0)); acts[a.acteur].g.add(g); }
    else { g.position.set(a.x ?? 0, a.y || 0, local(a.S ?? 0)); run.add(g); }
    return g;
  }
  // une aide apparaît et disparaît en fondu ; « pulse » la fait respirer doucement
  function handle(g, mats, o = {}) {
    const h = { g, mats: mats.map(m => [m, m.opacity]), k: 0, on: false, anchors: [], tick: null, act: null, step: null, born: -1 };
    g.visible = false;
    h.show = on => { if (on && !h.on) h.born = 0; h.on = !!on; };
    /* sur une image arrêtée, le temps du simulateur ne passe plus : l'aide est posée à la main, de 0 (absente) à 1 (entière) */
    h.pose = e => { h.on = true; h.k = e; h.born = 99 * e; g.visible = e > 0.01; h.mats.forEach(([m, b]) => { m.opacity = b * e; }); if (h.tick) h.tick(e < 1 ? 0.02 : 1, 0); };
    h.anchor = (x, y, z, texte, dy = 0) => { const an = new THREE.Object3D(); an.position.set(x, y, z); g.add(an); h.anchors.push({ obj: an, texte, dy }); return an; };
    aideTicks.push((dt, t) => {
      const tgt = h.on ? 1 : 0; h.k += (tgt - h.k) * Math.min(1, dt * 5); if (Math.abs(tgt - h.k) < 0.004) h.k = tgt;
      g.visible = h.k > 0.01; if (h.on && h.born >= 0) h.born += dt;
      const pulse = o.pulse ? 0.74 + 0.26 * Math.sin(t * 3.4) : 1;
      h.mats.forEach(([m, b]) => { m.opacity = b * h.k * (m.userData.fixe ? 1 : pulse); });
      if (h.tick && g.visible) h.tick(dt, t);
    });
    return h;
  }
  /* un accessoire du décor (borne d'appel, table, plots, victime…) : là dès le début, toute la scène */
  function permanent(g) { const h = handle(g, []); h.on = true; h.k = 1; g.visible = true; h.show = () => {}; return h; }
  // pousse une géométrie au sol au fur et à mesure (flèches, bandes) : 0 → 1 en « ms » millisecondes après l'apparition
  const grow = (h, ms, f) => { const prev = h.tick; h.tick = (dt, t) => { f(Math.min(1, Math.max(0, h.born * 1000 / ms))); if (prev) prev(dt, t); }; };

  const texCache = {};
  const ctex = (key, w, h, draw, rep) => { if (texCache[key]) return texCache[key]; const t = K.canvasTex(canvas(w, h, draw)); if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; } t.anisotropy = 4; return (texCache[key] = t); };
  const chevronTex = () => ctex('chev', 64, 64, (x, w, h) => { x.clearRect(0, 0, w, h); x.fillStyle = 'rgba(255,255,255,.55)'; x.fillRect(0, 0, w, h); x.fillStyle = '#fff'; x.beginPath(); x.moveTo(8, 50); x.lineTo(32, 18); x.lineTo(56, 50); x.lineTo(44, 50); x.lineTo(32, 34); x.lineTo(20, 50); x.closePath(); x.fill(); }, true);
  const beamTex = () => ctex('beam', 64, 256, (x, w, h) => {
    const g1 = x.createLinearGradient(0, h, 0, 0); g1.addColorStop(0, 'rgba(255,244,214,0.95)'); g1.addColorStop(0.55, 'rgba(255,238,200,0.55)'); g1.addColorStop(1, 'rgba(255,236,190,0)');
    x.fillStyle = g1; x.fillRect(0, 0, w, h); x.globalCompositeOperation = 'destination-in';
    const g2 = x.createLinearGradient(0, 0, w, 0); g2.addColorStop(0, 'rgba(0,0,0,0)'); g2.addColorStop(0.22, 'rgba(0,0,0,1)'); g2.addColorStop(0.78, 'rgba(0,0,0,1)'); g2.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g2; x.fillRect(0, 0, w, h);
  });
  const stripeTex = (a, b, n = 8, key = 'str' + a + b + n) => ctex(key, 256, 32, (x, w, h) => { for (let i = 0; i < n; i++) { x.fillStyle = i % 2 ? b : a; x.fillRect(i * w / n, 0, w / n + 1, h); } });
  const textTex = (txt, bg, fg, key = 'txt' + txt + bg + fg) => ctex(key, 256, 128, (x, w, h) => { x.fillStyle = bg; x.fillRect(0, 0, w, h); x.fillStyle = fg; let f = 64; do x.font = `bold ${f}px Arial, Helvetica, sans-serif`; while (x.measureText(txt).width > w * 0.9 && (f -= 2) > 20); x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(txt, w / 2, h / 2 + 4); });
  function trapeze(w0, w1, L) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-w0 / 2, 0, 0, w0 / 2, 0, 0, w1 / 2, 0, -L, -w1 / 2, 0, -L], 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2)); g.setIndex([0, 1, 2, 0, 2, 3]); return keepGeo(g); }
  // ruban au sol le long d'une courbe (x, z), avec une pointe de flèche au bout
  function ruban(pts, w, c, fleche = true) {
    const curve = new THREE.CatmullRomCurve3(pts.map(([x, z]) => V(x, 0.045, z)), false, 'centripetal');
    const L = curve.getLength(), N = Math.max(12, Math.round(L * 2)), P2 = curve.getSpacedPoints(N), pos = [], uv = [], idx = [];
    let d = 0;
    for (let i = 0; i <= N; i++) {
      const p = P2[i], q = P2[Math.min(N, i + 1)], o = P2[Math.max(0, i - 1)], tx = q.x - o.x, tz = q.z - o.z, n = Math.hypot(tx, tz) || 1, nx = -tz / n, nz = tx / n;
      if (i) d += P2[i].distanceTo(P2[i - 1]);
      pos.push(p.x + nx * w / 2, 0.045, p.z + nz * w / 2, p.x - nx * w / 2, 0.045, p.z - nz * w / 2); uv.push(0, d / 1.3, 1, d / 1.3);
      if (i < N) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    }
    const geo1 = new THREE.BufferGeometry(); geo1.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo1.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo1.setIndex(idx); keepGeo(geo1);
    const map = chevronTex().clone(); map.needsUpdate = true; map.wrapS = map.wrapT = THREE.RepeatWrapping; texList.push(map);
    const m1 = basic(c, 0.9, { map, side: THREE.DoubleSide }); const band = new THREE.Mesh(geo1, m1); band.renderOrder = 5;
    const g = new THREE.Group(); g.add(band); const mats = [m1];
    if (fleche) {
      const e = P2[N], f = P2[N - 1], tx = e.x - f.x, tz = e.z - f.z, n = Math.hypot(tx, tz) || 1, ux = tx / n, uz = tz / n, nx = -uz, nz = ux, hw = w * 1.25, hl = Math.max(1.4, w * 1.9);
      const hg = new THREE.BufferGeometry(); hg.setAttribute('position', new THREE.Float32BufferAttribute([e.x + nx * hw, 0.046, e.z + nz * hw, e.x - nx * hw, 0.046, e.z - nz * hw, e.x + ux * hl, 0.046, e.z + uz * hl], 3)); hg.setIndex([0, 1, 2]); keepGeo(hg);
      const m2 = basic(c, 0.95, { side: THREE.DoubleSide }); const head = new THREE.Mesh(hg, m2); head.renderOrder = 5; g.add(head); mats.push(m2);
    }
    // le mauvais trajet se reconnaît sans la couleur : une croix cerclée de blanc le barre (Julien, deutéranope)
    if (fleche && c === 'rouge') { const e = P2[Math.round(N * 0.5)], x = new THREE.Group(), m = basic(c, 0.98, { side: THREE.DoubleSide }), b = basic('blanc', 0.98, { side: THREE.DoubleSide });
      [[b, 0.95, 3.5, 0.05], [m, 0.5, 3.05, 0.056]].forEach(([mm, l, h, y], k) => [0.785, -0.785].forEach(r => { const q = new THREE.Mesh(keepGeo(new THREE.PlaneGeometry(l, h).rotateX(-Math.PI / 2)), mm); q.rotation.y = r; q.position.set(e.x, y, e.z); q.renderOrder = 6 + k; x.add(q); })); g.add(x); mats.push(m, b); }
    return { g, mats, band, head: g.children[1], count: idx.length, map, L, end: P2[N] };
  }
  let texList = [];

  const AIDES = {
    /* zone au sol : angle mort, marge, distance, voie… (accrochée au sol, à un usager ou à notre voiture) */
    zone(a, acts) {
      const w = a.large ?? 2.4, l = a.long ?? 4, g = new THREE.Group(), mats = [];
      if (a.tirets) { const [tl, gap] = a.tirets; for (let z = -l / 2 + tl / 2; z <= l / 2 - tl / 2 + 0.01; z += tl + gap) { const p = sol(w, tl, a.couleur ?? 'jaune', a.opacite ?? 0.95, false); p.g.position.z = -z; g.add(p.g); mats.push(...p.mats); } }
      else { const p = sol(w, l, a.couleur ?? 'rouge', a.opacite ?? 0.26, a.contour !== false); g.add(p.g); mats.push(...p.mats); }
      const h = handle(poser(g, a, acts), mats, { pulse: a.pulse !== false && !a.tirets && a.opacite === undefined });
      if (a.texte) h.anchor(0, 0.3, -(a.etiquette ?? 0) * l / 2, a.texte);
      return h;
    },
    /* distance de réaction (orange) puis de freinage (rouge), devant notre voiture, qui se déroulent */
    bandes(a) {
      const reac = a.reac ?? 14, frein = a.frein ?? 14, g = new THREE.Group(), mats = [], front = 2.15;
      const b1 = sol(2.3, 1, 'orange', 0.42, false), b2 = sol(2.3, 1, 'rouge', 0.42, false); g.add(b1.g, b2.g); mats.push(...b1.mats, ...b2.mats);
      const tick1 = sol(2.6, 0.18, 'orange', 0.95, false), tick2 = sol(2.6, 0.18, 'rouge', 0.95, false); g.add(tick1.g, tick2.g); mats.push(...tick1.mats, ...tick2.mats);
      const h = handle(poser(g, { ego: true, dx: a.dx }, null), mats);
      const an1 = h.anchor(0, 0.25, -(front + reac / 2), a.textes ? a.textes[0] : [`${reac} m`, 'de réaction']), an2 = h.anchor(0, 0.25, -(front + reac + frein / 2), a.textes ? a.textes[1] : [`${frein} m`, 'de freinage']);
      grow(h, a.ms ?? 1400, e => {
        const r = Math.min(1, e * 2) * reac, f = Math.max(0, e * 2 - 1) * frein;
        b1.g.scale.z = Math.max(0.001, r); b1.g.position.z = -(front + r / 2); tick1.g.position.z = -(front + r);
        b2.g.scale.z = Math.max(0.001, f); b2.g.position.z = -(front + reac + f / 2); tick2.g.position.z = -(front + reac + f); tick2.g.visible = f > 0.2;
        an1.position.z = -(front + r / 2); an2.position.z = -(front + reac + f / 2);
      });
      return h;
    },
    /* ce qu'éclairent les phares : un faisceau au sol, jusqu'à « portee » mètres */
    faisceau(a) {
      const L = a.portee ?? 30, g = new THREE.Group();
      const m = basic(0xFFF1C9, a.opacite ?? 0.62, { map: beamTex(), blending: THREE.AdditiveBlending }); m.userData.fixe = true;
      const beam = new THREE.Mesh(trapeze(1.7, 1.7 + L * 0.34, L), m); beam.position.set(0, 0.05, -2.2); beam.renderOrder = 4; g.add(beam);
      const end = sol(1.7 + L * 0.34, 0.16, 'jaune', 0.9, false); end.g.position.z = -(2.2 + L); g.add(end.g);
      const h = handle(poser(g, { ego: true }, null), [m, ...end.mats]);
      h.anchor(0, 0.3, -(2.2 + L), a.texte || [`≈ ${L} m`, a.sous || 'éclairés']);
      grow(h, 900, e => { beam.scale.z = Math.max(0.001, e); end.g.position.z = -(2.2 + L * e); end.g.visible = e > 0.97; });
      return h;
    },
    /* ce que « voient » les capteurs : un éventail devant la voiture, des ondes qui partent */
    radar(a) {
      const L = a.portee ?? 40, ang = (a.angle ?? 26) * Math.PI / 180, c = a.couleur ?? 'bleu', g = new THREE.Group(), t0 = Math.PI / 2 - ang / 2;
      const fm = basic(c, 0.16); const fan = new THREE.Mesh(keepGeo(new THREE.CircleGeometry(L, 32, t0, ang).rotateX(-Math.PI / 2)), fm); fan.position.set(0, 0.05, -2.1); fan.renderOrder = 4; g.add(fan);
      const waves = [0, 1, 2].map(i => { const m = basic(c, 0.7); m.userData.fixe = true; const r = new THREE.Mesh(keepGeo(new THREE.RingGeometry(0.94, 1, 40, 1, t0, ang).rotateX(-Math.PI / 2)), m); r.position.set(0, 0.055, -2.1); r.renderOrder = 4; g.add(r); return [r, m, i]; });
      const h = handle(poser(g, { ego: true }, null), [fm, ...waves.map(w => w[1])]);
      h.tick = (dt, t) => waves.forEach(([r, m, i]) => { const u = ((t * 0.55 + i / 3) % 1); r.scale.setScalar(2 + u * (L - 2)); m.opacity = 0.75 * (1 - u) * h.k; });
      h.act = (cc = 'rouge') => { const cc2 = new THREE.Color(col(cc)); fm.color.copy(cc2); waves.forEach(w => w[1].color.copy(cc2)); };
      if (a.texte) h.anchor(0, 0.4, -(2.1 + L * 0.7), a.texte);
      return h;
    },
    /* champ de vision du conducteur : large, ou rétréci (alcool, fatigue) au moment dit */
    champ(a) {
      const L = a.portee ?? 34, A0 = (a.angle ?? 110) * Math.PI / 180, A1 = (a.etroit ?? 50) * Math.PI / 180, g = new THREE.Group();
      const m = basic(a.couleur ?? 'cyan', 0.2); let geoC = null; const mesh = new THREE.Mesh(new THREE.BufferGeometry(), m); mesh.position.set(-0.36, 0.06, -0.4); mesh.renderOrder = 4; g.add(mesh);
      const edge = basic(a.couleur ?? 'cyan', 0.85); edge.userData.fixe = true; const arc = new THREE.Mesh(new THREE.BufferGeometry(), edge); arc.position.copy(mesh.position); arc.renderOrder = 4; g.add(arc);
      let cur = A0, tgt = A0, last = -1;
      const build = A => { if (Math.abs(A - last) < 0.01) return; last = A; if (geoC) { geoC.dispose(); arc.geometry.dispose(); } geoC = new THREE.CircleGeometry(L, 36, Math.PI / 2 - A / 2, A).rotateX(-Math.PI / 2); mesh.geometry = geoC; arc.geometry = new THREE.RingGeometry(L - 0.25, L, 36, 1, Math.PI / 2 - A / 2, A).rotateX(-Math.PI / 2); };
      build(A0);
      const h = handle(poser(g, { ego: true }, null), [m, edge]);
      h.tick = dt => { cur += (tgt - cur) * Math.min(1, dt * 1.6); build(cur); };
      h.act = () => { tgt = A1; };
      h.dispose = () => { if (geoC) geoC.dispose(); arc.geometry.dispose(); };
      if (a.texte) h.anchor(0, 0.4, -L * 0.8, a.texte);
      return h;
    },
    /* une trajectoire : flèche au sol qui se dessine (points [S, x] sur la route, ou [devant, côté] autour de nous si ego) */
    fleche(a, acts) {
      const rel = a.ego || a.acteur !== undefined;
      const pts = rel ? a.points.map(([dz, dx]) => [dx, -dz]) : a.points.map(([S, x]) => [x, local(S)]);
      const r = ruban(pts, a.large ?? 0.75, a.couleur ?? 'vert');
      const g = rel ? poser(r.g, { ego: a.ego, acteur: a.acteur }, acts) : (run.add(r.g), r.g);
      const h = handle(g, r.mats);
      const total = r.count; r.band.geometry.setDrawRange(0, 0); if (r.head) r.head.visible = false;
      grow(h, a.ms ?? 1300, e => { r.band.geometry.setDrawRange(0, Math.floor(total * e / 6) * 6); if (r.head) r.head.visible = e >= 1; });
      const prev = h.tick; h.tick = (dt, t) => { r.map.offset.y -= dt * 1.1; if (prev) prev(dt, t); };
      if (a.texte) h.anchor(r.end.x, 0.4, r.end.z, a.texte);
      return h;
    },
    /* une cible qui pulse : « regarde ici » */
    cible(a, acts) {
      const g = new THREE.Group(), c = a.couleur ?? 'jaune', R = a.rayon ?? 0.9;
      const m1 = basic(c, 0.95); m1.userData.fixe = true; const r1 = new THREE.Mesh(keepGeo(new THREE.RingGeometry(R * 0.82, R, 48).rotateX(-Math.PI / 2)), m1); r1.position.y = 0.06; r1.renderOrder = 6;
      const m2 = basic(c, 0.6); m2.userData.fixe = true; const r2 = new THREE.Mesh(r1.geometry, m2); r2.position.y = 0.06; r2.renderOrder = 6; g.add(r1, r2);
      const h = handle(poser(g, a, acts), [m1, m2]);
      h.tick = (dt, t) => { const u = (t * 0.8) % 1; r2.scale.setScalar(1 + u * 1.3); m2.opacity = 0.6 * (1 - u) * h.k; };
      if (a.texte) h.anchor(0, a.hauteur ?? 1.9, 0, a.texte);
      return h;
    },
    /* la sirène, pour ceux qui ne l'entendent pas : des ondes bleues qui partent du véhicule */
    sirene(a, acts) {
      const g = new THREE.Group(), c = a.couleur ?? 'bleu', R = a.rayon ?? 5.5, ms = [], rs = [];
      for (let i = 0; i < 3; i++) { const m = basic(c, 0.85); m.userData.fixe = true; const r = new THREE.Mesh(geo('ondeG', () => new THREE.RingGeometry(0.93, 1, 64).rotateX(-Math.PI / 2)), m); r.position.y = 0.07; r.renderOrder = 6; g.add(r); ms.push(m); rs.push(r); }
      const h = handle(poser(g, a, acts), ms);
      h.tick = (dt, t) => rs.forEach((r, i) => { const u = (t * 0.7 + i / 3) % 1; r.scale.setScalar(1.6 + u * (R - 1.6)); ms[i].opacity = 0.85 * (1 - u) * h.k; });
      if (a.texte) h.anchor(0, a.hauteur ?? 2.5, 0, a.texte);
      return h;
    },
    /* une étiquette posée à un endroit (sans objet) */
    repere(a, acts) { const g = new THREE.Group(); const h = handle(poser(g, a, acts), []); h.anchor(0, a.hauteur ?? 1.2, 0, a.texte || ['', '']); return h; },
    /* une règle graduée au sol, devant nous : « 25 m » ; « etapes » la font changer de longueur avec la liste */
    mesure(a) {
      const g = new THREE.Group(), dx = a.dx ?? -1.55, c = a.couleur ?? 'blanc', front = 2.15;
      const line = sol(0.12, 1, c, 0.95, false), t0 = sol(0.9, 0.12, c, 0.95, false), t1 = sol(0.9, 0.12, c, 0.95, false);
      g.add(line.g, t0.g, t1.g); t0.g.position.z = -front;
      const ticks = []; for (let i = 0; i < 20; i++) { const tk = sol(0.42, 0.08, c, 0.8, false); g.add(tk.g); ticks.push(tk); }
      const h = handle(poser(g, { ego: true, dx }, null), [...line.mats, ...t0.mats, ...t1.mats, ...ticks.flatMap(t => t.mats)]);
      let L = a.long ?? 25, cur = 0; const an = h.anchor(0, 0.3, -(front + L), a.texte || [`${L} m`, a.sous || '']);
      const lay = v => { line.g.scale.z = Math.max(0.001, v); line.g.position.z = -(front + v / 2); t1.g.position.z = -(front + v); an.position.z = -(front + v); ticks.forEach((tk, i) => { const z = (i + 1) * 5; tk.g.visible = z < v - 1; tk.g.position.z = -(front + z); }); };
      lay(0.001);
      h.tick = dt => { cur += (L - cur) * Math.min(1, dt * 2.6); lay(cur); };
      const show0 = h.show; h.show = on => { if (on && !h.on) cur = 0; show0(on); };
      h.step = n => { const e = (a.etapes || [])[n]; if (!e) return; L = e.long; h.anchors[0].texte = e.texte || [`${L} m`, '']; if (h.onChange) h.onChange(); };
      return h;
    },
    /* radar automatique au bord de la route : il flashe au moment dit */
    radarfixe(a) {
      const g = new THREE.Group(), grey = mat('radG', () => std(0x8C939D, { roughness: 0.5, metalness: 0.3 }));
      const pole = new THREE.Mesh(geo('radP', () => new THREE.CylinderGeometry(0.08, 0.1, 2.6, 10)), grey); pole.position.y = 1.3; g.add(pole);
      const box = new THREE.Mesh(geo('radB', () => new RoundedBoxGeometry(0.75, 0.95, 0.62, 2, 0.06)), grey); box.position.y = 3.0; g.add(box);
      const win = new THREE.Mesh(geo('radW', () => new THREE.PlaneGeometry(0.5, 0.32)), mat('radWin', () => std(0x10151d, { roughness: 0.15, metalness: 0.6 }))); win.position.set(0, 3.08, 0.315); g.add(win);
      const fm = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xffffff, emissiveIntensity: 0 }); ownMats.push(fm);
      const fl = new THREE.Mesh(geo('radF', () => new THREE.CircleGeometry(0.1, 16)), fm); fl.position.set(0.18, 2.8, 0.32); g.add(fl);
      g.rotation.y = a.x > 0 ? -0.35 : 0.35; shadowAll(g);
      const h = handle(poser(g, a), []); h.act = () => K.tween(700, e => { fm.emissiveIntensity = e < 0.15 ? 40 * (e / 0.15) : 40 * Math.max(0, 1 - (e - 0.15) / 0.5); }); return h;
    },
    /* borne de recharge, câble branché sur une voiture garée (acteur « vers ») */
    borne(a, acts) {
      const g = new THREE.Group(), white = mat('borW', () => std(0xF4F6FA, { roughness: 0.4 }));
      const body = new THREE.Mesh(geo('borB', () => new RoundedBoxGeometry(0.55, 1.55, 0.36, 3, 0.08)), white); body.position.y = 0.78; g.add(body);
      const scr = new THREE.Mesh(geo('borS', () => new THREE.PlaneGeometry(0.34, 0.24)), glow(0x2E7BFF, 1.4)); scr.position.set(0, 1.2, 0.185); g.add(scr);
      const ledM = new THREE.MeshBasicMaterial({ color: 0x30D158, toneMapped: false }); ownMats.push(ledM);
      const led = new THREE.Mesh(geo('borL', () => new THREE.BoxGeometry(0.4, 0.05, 0.02)), ledM); led.position.set(0, 0.92, 0.185); g.add(led);
      g.rotation.y = a.x > 0 ? -Math.PI / 2 : Math.PI / 2; shadowAll(g); poser(g, a);
      const v = acts && acts[a.vers];
      if (v) {
        const side = a.x > v.x ? 1 : -1, bx = a.x - side * 0.2, bz = local(a.S), px = v.x + side * 0.93, pz = local(v.S) - 1.3;
        const curve = new THREE.CatmullRomCurve3([V(bx, 1.0, bz), V((bx + px) / 2, 0.15, (bz + pz) / 2), V(px, 0.72, pz)]);
        const cable = new THREE.Mesh(keepGeo(new THREE.TubeGeometry(curve, 24, 0.035, 6)), mat('cab', () => std(0x1d2128, { roughness: 0.6 }))); run.add(cable);
      }
      const h = handle(new THREE.Group(), []); h.g.visible = true; h.show = () => {}; h.tick = null;
      aideTicks.push((dt, t) => { ledM.color.setHSL(0.37, 0.75, 0.35 + 0.2 * Math.sin(t * 3)); });
      return h;
    },
    /* passage à niveau : demi-barrières et feux rouges clignotants, ou (« nues ») croix de Saint-André sans barrières ; « act » baisse les barrières */
    pn(a) {
      const g = new THREE.Group(), post = mat('pnP', () => std(0xEDEFF2, { roughness: 0.5 })), black = mat('dark', () => std(0x222730, { roughness: 0.5, metalness: 0.4 }));
      const armM = new THREE.MeshStandardMaterial({ map: stripeTex('#E3262E', '#FFFFFF', 10), roughness: 0.5 }); ownMats.push(armM);
      const lights = [];
      const arms = [1, -1].map(sd => {
        const base = new THREE.Group(); base.position.set(sd * 4.3, 0, sd > 0 ? (a.ecart ?? 1.4) : -(a.ecart ?? 1.4)); g.add(base);
        const p = new THREE.Mesh(geo('pnPost', () => new THREE.CylinderGeometry(0.12, 0.14, 1.2, 10)), post); p.position.y = 0.6; base.add(p);
        const piv = new THREE.Group(); piv.position.y = 1.05; base.add(piv);
        const arm = new THREE.Mesh(geo('pnArm', () => new THREE.BoxGeometry(4.0, 0.11, 0.08).translate(-2.0, 0, 0)), armM); arm.rotation.y = sd > 0 ? 0 : Math.PI; piv.add(arm);
        piv.rotation.z = sd > 0 ? -1.35 : 1.35;
        // croix de Saint-André et feux
        const pole = new THREE.Mesh(geo('pnPole', () => new THREE.CylinderGeometry(0.07, 0.07, 3.2, 8)), post); pole.position.set(sd * 0.9, 1.6, 0); base.add(pole);
        const cross = new THREE.Group(); cross.position.set(sd * 0.9, 2.9, 0.06); if (a.nues) base.add(cross);   // la croix dit « pas de barrières » : là où il y en a, elle n'y est pas
        const board = mat('pnX', () => std(0xffffff, { roughness: 0.5 }));
        for (const r of [0.6, -0.6]) { const b = new THREE.Mesh(geo('pnBoard', () => new THREE.BoxGeometry(1.25, 0.2, 0.03)), board); b.rotation.z = r; cross.add(b); const br = new THREE.Mesh(geo('pnBorder', () => new THREE.BoxGeometry(1.3, 0.25, 0.02)), glow(0xD3112E, 0.9)); br.position.z = -0.012; br.rotation.z = r; cross.add(br); }
        if (sd < 0) cross.rotation.y = Math.PI;
        for (const lx of [-0.24, 0.24]) { const lm = new THREE.MeshStandardMaterial({ color: 0x3a0606, emissive: 0xff1a1a, emissiveIntensity: 0 }); ownMats.push(lm); const l = new THREE.Mesh(geo('pnLamp', () => new THREE.CircleGeometry(0.11, 16)), lm); l.position.set(sd * 0.9 + lx, 2.25, sd > 0 ? 0.09 : -0.09); if (sd < 0) l.rotation.y = Math.PI; base.add(l); lights.push([lm, lx > 0]); }
        return [piv, sd];
      });
      shadowAll(g); poser(g, a);
      let down = !!a.baissees, e0 = down ? 1 : 0, blink = down;
      if (a.nues) arms.forEach(([piv]) => { piv.parent.children[0].visible = false; piv.visible = false; });   // sans barrières : la croix et les feux seulement
      if (a.nues) lights.forEach(([lm]) => { lm.visible = !a.sansFeux; });
      arms.forEach(([piv, sd]) => { piv.rotation.z = (sd > 0 ? -1.35 : 1.35) * (1 - e0); });
      const h = handle(new THREE.Group(), []); h.g.visible = true; h.show = () => {};
      aideTicks.push((dt, t) => { const on = Math.sin(t * 6) > 0; lights.forEach(([lm, odd]) => { lm.emissiveIntensity = blink && (on ^ odd) ? 6 : 0; }); });
      h.clignote = () => { blink = true; };
      h.act = () => { if (down) return; down = true; blink = true; K.tween(2600, e => arms.forEach(([piv, sd]) => { piv.rotation.z = (sd > 0 ? -1.35 : 1.35) * (1 - e); }), K.ease.io); };
      return h;
    },
    /* un pont : la route passe au-dessus d'une rivière, entre deux garde-corps */
    pont(a) {
      const L = a.long ?? 22, g = new THREE.Group(), l = (cfg.env === 'autoroute' ? 8.2 : 4.6);
      const eau = new THREE.Mesh(geo('crossR', () => new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2)), mat('rivM', () => new THREE.MeshStandardMaterial({ color: 0x3E8FC4, roughness: 0.12, metalness: 0.35 })));
      for (const s of [-1, 1]) { const e = new THREE.Mesh(eau.geometry, eau.material); e.scale.set(120, 1, L - 5); e.position.set(s * (60 + l + 0.35), 0.03, -L / 2); e.receiveShadow = true; g.add(e);
        const m = [[geo('pontB', () => new RoundedBoxGeometry(0.42, 0.5, 1, 2, 0.06)), 0xD5DAE1, [s * l, 0.25, -L / 2], [0, 0, 0], [1, 1, L]], [geo('pontL', () => new RoundedBoxGeometry(0.12, 0.09, 1, 2, 0.03)), 0x6E7683, [s * l, 1.12, -L / 2], [0, 0, 0], [1, 1, L]]];
        for (let z = 0; z <= L; z += 2) m.push([geo('pontP', () => new THREE.CylinderGeometry(0.045, 0.045, 0.66, 8)), 0x6E7683, [s * l, 0.8, -z]]);
        const b = new THREE.Mesh(keepGeo(K3.fusion(m)), K3.vcb()); g.add(b); }
      g.traverse(n => { if (n.isMesh) { n.castShadow = n.geometry !== eau.geometry; n.receiveShadow = true; } }); const h = permanent(poser(g, a)); if (a.texte) h.anchor(l, 1.5, -L / 2, a.texte); return h;
    },
    /* un parking au bord de la route : des places en épi droit, leur entrée au bord de la voie */
    parking(a) {
      const n = a.n ?? 6, L = n * 2.7, g = new THREE.Group(), pl = geo('crossR', () => new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2)), W1 = 11;
      const sol0 = new THREE.Mesh(pl, asphalte()); sol0.scale.set(W1, 1, L + 9); sol0.position.set(W1 / 2, 0.006, -L / 2); sol0.receiveShadow = true; g.add(sol0);
      const b = mat('paintW', () => new THREE.MeshStandardMaterial({ color: 0xF6F6F1, roughness: 0.62 })); for (let i = 0; i <= n; i++) { const m = new THREE.Mesh(pl, b); m.scale.set(5, 1, 0.13); m.position.set(W1 - 2.6, 0.016, -i * 2.7); g.add(m); }
      const h = permanent(poser(g, a)); return h;
    },
    /* un feu de voiture : des flammes et de la fumée noire */
    incendie(a, acts) {
      const g = new THREE.Group(), F = [], S = [], n = a.petit ? 5 : 8;
      for (let i = 0; i < (a.fumee ? 0 : n); i++) { const f = halo([0xffb32b, 0xff5a12, 0xffd75e][i % 3], 1); f.material.depthTest = false; f.renderOrder = 7; g.add(f); ownMats.push(f.material); F.push([f, i / n, (i % 3 - 1) * 0.34]); }
      for (let i = 0; i < 9; i++) { const m = new THREE.SpriteMaterial({ map: fumeeT(), color: a.fumee ? 0xC3C9D2 : 0x2B2F36, transparent: true, opacity: 0, depthWrite: false }); ownMats.push(m); const f = new THREE.Sprite(m); g.add(f); S.push([f, i / 9, (i % 4 - 1.5) * 0.3]); }
      const h = handle(poser(g, a, acts), []), H = a.petit ? 0.9 : 1.5;
      h.tick = (dt, t) => { F.forEach(([f, d, x]) => { const u = (t * 1.1 + d) % 1; f.position.set(x + Math.sin(t * 5 + d * 9) * 0.08, 0.95 + u * H, 0); f.scale.setScalar((1 - u) * (a.petit ? 1 : 2.2) + 0.3); f.material.opacity = 0.9 * (1 - u) * h.k; }); S.forEach(([f, d, x]) => { const u = (t * 0.32 + d) % 1; const q = a.fumee ? 0.3 : 1; f.position.set(x * q + u * 1.1 * q, a.fumee ? 0.2 + u * 1.5 : 1.5 + u * 5.2, 0); f.scale.setScalar((0.9 + u * 3) * (a.fumee ? 0.46 : 1)); f.material.opacity = 0.62 * Math.sin(Math.PI * Math.min(1, u * 1.15)) * h.k; }); };
      if (a.texte) h.anchor(0, 2.6, 0, a.texte); return h;
    },
    /* plots de chantier alignés */
    plots(a) {
      const g = new THREE.Group(), n = a.n ?? 6, pas = a.pas ?? 3;
      const orange = mat('plotO', () => std(0xFF6A00, { roughness: 0.6 })), white = mat('plotW', () => new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0x666666, roughness: 0.4 }));
      for (let i = 0; i < n; i++) { const c = new THREE.Group(); c.position.set((a.dxPas || 0) * i, 0, -i * pas); const cone = new THREE.Mesh(geo('plotC', () => new THREE.ConeGeometry(0.2, 0.62, 14)), orange); cone.position.y = 0.33; const band = new THREE.Mesh(geo('plotB', () => new THREE.CylinderGeometry(0.115, 0.145, 0.1, 14)), white); band.position.y = 0.4; const foot = new THREE.Mesh(geo('plotF', () => new THREE.BoxGeometry(0.44, 0.04, 0.44)), mat('dark', () => std(0x222730))); foot.position.y = 0.02; c.add(cone, band, foot); g.add(c); }
      shadowAll(g); const h = permanent(poser(g, a)); return h;
    },
    /* manche à air : le vent souffle de côté */
    manche(a) {
      const g = new THREE.Group(); const pole = new THREE.Mesh(geo('mPole', () => new THREE.CylinderGeometry(0.05, 0.06, 4.2, 8)), mat('pnP', () => std(0xEDEFF2, { roughness: 0.5 }))); pole.position.y = 2.1; g.add(pole);
      const piv = new THREE.Group(); piv.position.y = 4.1; g.add(piv);
      const sockM = new THREE.MeshStandardMaterial({ map: stripeTex('#FF3B1F', '#FFFFFF', 5, 'sock'), side: THREE.DoubleSide, roughness: 0.7 }); ownMats.push(sockM);
      const sock = new THREE.Mesh(geo('sock', () => new THREE.CylinderGeometry(0.11, 0.26, 1.6, 14, 1, true).rotateZ(Math.PI / 2).translate(-0.8, 0, 0)), sockM); piv.add(sock);
      shadowAll(g); poser(g, a);
      const dir = a.vers === 'gauche' ? Math.PI : 0;
      const h = handle(new THREE.Group(), []); h.g.visible = true; h.show = () => {};
      aideTicks.push((dt, t) => { piv.rotation.y = dir + Math.sin(t * 2.3) * 0.18; piv.rotation.z = -0.08 + Math.sin(t * 3.1) * 0.06; });
      return h;
    },
    /* flaque / film d'eau sur la chaussée */
    eau(a) {
      const g = new THREE.Group(), m = new THREE.MeshStandardMaterial({ color: 0x9DBAD6, roughness: 0.05, metalness: 0.75, transparent: true, opacity: 0.72, depthWrite: false }); ownMats.push(m);
      const w = new THREE.Mesh(keepGeo(new THREE.CircleGeometry(1, 40).rotateX(-Math.PI / 2)), m); w.scale.set((a.large ?? 3.4) / 2, 1, (a.long ?? 16) / 2); w.position.y = 0.03; w.renderOrder = 3; g.add(w);
      // des ronds dans l'eau : on voit le film d'eau, même sur une route sombre
      const RS = [0, 1, 2].map(i => { const n = basic(0xE6F2FF, 0.5); n.userData.fixe = true; const r = new THREE.Mesh(geo('eauR', () => new THREE.RingGeometry(0.955, 1, 48).rotateX(-Math.PI / 2)), n); r.position.y = 0.035; r.renderOrder = 4; g.add(r); return [r, n, i]; });
      const h = handle(poser(g, a), [m]); if (a.texte) h.anchor(0, 0.3, 0, a.texte);
      h.tick = (dt, t) => { m.opacity = (0.62 + 0.1 * Math.sin(t * 2.2)) * h.k; RS.forEach(([r, n, i]) => { const u = i ? (t * 0.45 + i / 2) % 1 : 1; r.scale.set((a.large ?? 3.4) / 2 * u, 1, (a.long ?? 16) / 2 * u); n.opacity = (i ? 0.55 * (1 - u) : 0.55) * h.k; }); }; return h;
    },
    /* une victime en position latérale de sécurité, et quelqu'un à genoux à côté */
    victime(a) {
      const g = new THREE.Group();
      const v = personMesh({ haut: a.haut ?? 0x3D7BFF }); v.rotation.z = Math.PI / 2; v.rotation.y = Math.PI / 2; v.position.set(0.85, 0.24, 0);
      const an = v.userData.anim; an.legs[1].rotation.x = -1.25; an.legs[0].rotation.x = 0.15; an.arms[1].rotation.x = -2.2; an.arms[0].rotation.x = 0.5; g.add(v);
      if (a.casque) { const helm = new THREE.Mesh(geo('helm', () => new THREE.SphereGeometry(0.19, 16, 12)), mat('helmM', () => std(0x20242c, { roughness: 0.3, metalness: 0.3 }))); helm.position.set(0, 1.68, 0); v.children[0].add(helm); }
      if (a.aidant !== false) { const s2 = personMesh({ gilet: true }); s2.position.set(0.1, 0, -0.9); s2.scale.set(1, 0.68, 1); s2.rotation.y = Math.PI * 0.85; s2.userData.anim.arms.forEach(p => { p.rotation.x = 1.1; }); g.add(s2); }
      shadowAll(g); const h = permanent(poser(g, a)); if (a.texte) h.anchor(0.4, 1.1, 0, a.texte); return h;
    },
    /* un poteau au bord de la route : le repère pour compter deux secondes */
    poteau(a) {
      const g = new THREE.Group(); const p = new THREE.Mesh(geo('potP', () => new THREE.CylinderGeometry(0.11, 0.13, 5.2, 14)), mat('potM', () => { const t = stripeTex('#FF3B1F', '#FFFFFF', 8, 'pot'); t.rotation = Math.PI / 2; t.center.set(0.5, 0.5); return new THREE.MeshStandardMaterial({ map: t, roughness: 0.5 }); })); p.position.y = 2.6; g.add(p);
      shadowAll(g); const h = permanent(poser(g, a)); return h;
    },
    /* aire de repos : table de pique-nique */
    table(a) {
      const g = new THREE.Group(), wood = mat('wood', () => std(0xA8743F, { roughness: 0.8 }));
      const top = new THREE.Mesh(geo('tabT', () => new THREE.BoxGeometry(1.9, 0.07, 0.8)), wood); top.position.y = 0.76; g.add(top);
      for (const sz of [-0.62, 0.62]) { const b = new THREE.Mesh(geo('tabB', () => new THREE.BoxGeometry(1.9, 0.06, 0.28)), wood); b.position.set(0, 0.45, sz); g.add(b); }
      for (const sx of [-0.75, 0.75]) { const l = new THREE.Mesh(geo('tabL', () => new THREE.BoxGeometry(0.08, 0.76, 1.5)), wood); l.position.set(sx, 0.38, 0); g.add(l); }
      shadowAll(g); const h = permanent(poser(g, a)); return h;
    },
    /* borne d'appel d'urgence orange */
    sos(a) {
      const g = new THREE.Group(), o = mat('sosO', () => std(0xFF7A00, { roughness: 0.5 }));
      const body = new THREE.Mesh(geo('sosB', () => new RoundedBoxGeometry(0.42, 1.35, 0.32, 2, 0.05)), o); body.position.y = 0.68; g.add(body);
      const lab = new THREE.Mesh(geo('sosL', () => new THREE.PlaneGeometry(0.34, 0.17)), mat('sosT', () => new THREE.MeshBasicMaterial({ map: textTex('SOS', '#FFFFFF', '#E3262E'), toneMapped: false }))); lab.position.set(0, 1.12, 0.165); g.add(lab);
      g.rotation.y = a.x > 0 ? -Math.PI / 2 : Math.PI / 2; shadowAll(g); const h = permanent(poser(g, a)); return h;
    },
    /* issue de secours lumineuse (tunnel) */
    issue(a) {
      const g = new THREE.Group(); const p = new THREE.Mesh(geo('exitP', () => new THREE.PlaneGeometry(1.1, 0.55)), mat('exitM', () => new THREE.MeshBasicMaterial({ map: textTex('ISSUE →', '#16A34A', '#FFFFFF', 'exit'), toneMapped: false })));
      p.position.y = 2.4; p.rotation.y = a.x > 0 ? -Math.PI / 2 : Math.PI / 2; g.add(p); const h = permanent(poser(g, a)); return h;
    },
    /* balises bleues sur la paroi d'un tunnel : repères de distance */
    balises(a) {
      const g = new THREE.Group(), n = a.n ?? 8, pas = a.pas ?? 60;
      for (let i = 0; i < n; i++) { const b = new THREE.Mesh(geo('balise', () => new THREE.BoxGeometry(0.08, 0.36, 0.7)), glow(0x2E7BFF, 2.2)); b.position.set(0, 1.0, -i * pas); g.add(b); }
      const h = permanent(poser(g, a)); return h;
    },
    /* affichette sur la lunette arrière d'une voiture (« À VENDRE ») */
    affichette(a, acts) {
      const g = new THREE.Group(); const p = new THREE.Mesh(geo('affP', () => new THREE.PlaneGeometry(0.98, 0.46)), mat('aff' + a.texte, () => new THREE.MeshBasicMaterial({ map: textTex(a.texte || 'À VENDRE', '#FFFFFF', '#D3112E'), toneMapped: false })));
      g.add(p); const h = permanent(poser(g, { ...a, y: 0 }, acts)), hote = a.ego ? egoG : acts && acts[a.acteur] && acts[a.acteur].g;
      // collée sur la vitre : on cherche où elle est, quel que soit le modèle de voiture
      const z = y => { if (!hote) return null; hote.updateWorldMatrix(true, true); g.visible = false; const o = hote.localToWorld(new THREE.Vector3(0, y, 4)), d = hote.localToWorld(new THREE.Vector3(0, y, 0)).sub(o).normalize(), t = new THREE.Raycaster(o, d, 0, 6).intersectObject(hote, true).find(i => i.object.isMesh && !p.parent.children.includes(i.object)); g.visible = true; return t ? 4 - t.distance : null; };
      const y0 = 1.04, y1 = 1.24, z0 = z(y0), z1 = z(y1);
      if (z0 != null && z1 != null) { p.rotation.x = -Math.atan2(z0 - z1, y1 - y0); p.position.set(0, (y0 + y1) / 2 + 0.02, (z0 + z1) / 2 + 0.03); } else { p.position.set(0, 1.12, 1.12); p.rotation.x = -0.5; }
      return h;
    }
  };
  /* notre voiture : disque « A », coffre de toit, pneu dégonflé */
  const extra = {};
  function egoSet(o = {}) {
    if ('disqueA' in o) {
      if (!extra.A) { const m = new THREE.MeshBasicMaterial({ map: ctex('discA', 128, 128, (x, w, h) => { x.clearRect(0, 0, w, h); x.fillStyle = '#E3262E'; x.beginPath(); x.arc(64, 64, 62, 0, 7); x.fill(); x.fillStyle = '#fff'; x.beginPath(); x.arc(64, 64, 50, 0, 7); x.fill(); x.fillStyle = '#E3262E'; x.font = 'bold 74px Arial, Helvetica, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('A', 64, 70); }), transparent: true }); extra.A = new THREE.Mesh(geo('discAG', () => new THREE.CircleGeometry(0.2, 32)), m); // posé sur la carrosserie, à gauche, juste sous la vitre : on cherche la tôle, le disque s'y colle à plat (avant, il s'y enfonçait)
        me.updateMatrixWorld(true); const o = me.localToWorld(V(-0.5, 0.94, 5)), dz = V(0, 0, -1).transformDirection(me.matrixWorld), h = new THREE.Raycaster(o, dz, 0, 6).intersectObject(me, true).find(q => q.object.visible && q.face);
        const p = h ? me.worldToLocal(h.point.clone()) : V(-0.5, 0.94, 2.1), nm = h ? h.face.normal.clone().transformDirection(h.object.matrixWorld).transformDirection(me.matrixWorld.clone().invert()) : V(0, 0, 1);
        extra.A.position.copy(p).addScaledVector(nm, 0.035); extra.A.quaternion.setFromUnitVectors(V(0, 0, 1), nm.normalize()); me.add(extra.A); }
      extra.A.visible = !!o.disqueA;
    }
    if ('coffre' in o) {
      if (!extra.box) { const b = new THREE.Group(); const m = new THREE.Mesh(geo('roofBox', () => new RoundedBoxGeometry(1.05, 0.38, 1.95, 3, 0.16)), mat('roofBoxM', () => std(0x2A2F38, { roughness: 0.35, metalness: 0.3 }))); m.position.y = 1.68; b.add(m); for (const z of [-0.45, 0.65]) { const bar = new THREE.Mesh(geo('roofBar', () => new THREE.BoxGeometry(1.45, 0.05, 0.06)), mat('dark', () => std(0x222730))); bar.position.set(0, 1.47, z); b.add(bar); } b.position.z = 0.5; shadowAll(b); me.add(b); extra.box = b; }
      const b = extra.box, on = !!o.coffre;
      if (on) { b.visible = true; K.tween(500, e => { b.scale.setScalar(Math.max(0.01, e)); }, K.ease.out); } else if (b.visible) K.tween(500, e => { b.scale.setScalar(Math.max(0.01, 1 - e)); if (e >= 1) b.visible = false; });
    }
    // un long chargement : trois planches sur le toit, qui dépassent à l'arrière, avec leur signal rouge et blanc
    if (o.planches && !extra.planches) { const g = new THREE.Group(), pm = mat('plancheM', () => std(0xC98F4E, { roughness: 0.8 })), pg = geo('plancheG', () => new THREE.BoxGeometry(0.2, 0.07, 4.6)); for (const x of [-0.25, 0, 0.25]) { const p = new THREE.Mesh(pg, pm); p.position.set(x, 1.6, 1.75); g.add(p); }
      for (const z of [-0.2, 0.85]) { const b = new THREE.Mesh(geo('roofBar', () => new THREE.BoxGeometry(1.45, 0.05, 0.06)), mat('dark', () => std(0x222730))); b.position.set(0, 1.53, z); g.add(b); }
      const sg = new THREE.Mesh(geo('chargeS', () => new THREE.PlaneGeometry(0.46, 0.46)), new THREE.MeshBasicMaterial({ map: ctex('chargeT', 64, 64, (x, w, h) => { x.fillStyle = '#fff'; x.fillRect(0, 0, w, h); x.strokeStyle = '#D3112E'; x.lineWidth = 11; for (let k = -64; k < 128; k += 26) { x.beginPath(); x.moveTo(k, 64); x.lineTo(k + 64, 0); x.stroke(); } }), side: THREE.DoubleSide, toneMapped: false })); sg.position.set(0, 1.42, 4.07); g.add(sg); shadowAll(g); me.add(g); extra.planches = g; }
    if (extra.planches) extra.planches.visible = !!o.planches;
    // une petite remorque attelée
    if (o.remorque && !extra.remorque) { const g = new THREE.Group(), c = new THREE.Mesh(geo('remC', () => new RoundedBoxGeometry(1.5, 0.62, 2.1, 3, 0.07)), mat('remM', () => std(0x5C6B80, { roughness: 0.5, metalness: 0.25 }))), f = new THREE.Mesh(geo('remF', () => new THREE.BoxGeometry(0.09, 0.09, 1.3)), mat('dark', () => std(0x222730))), b = new THREE.Mesh(geo('remB', () => new RoundedBoxGeometry(1.42, 0.24, 2.02, 3, 0.1)), mat('remBM', () => std(0x2E7BFF, { roughness: 0.75 })));
      c.position.set(0, 0.72, 4.15); f.position.set(0, 0.45, 2.6); b.position.set(0, 1.12, 4.15); g.add(c, f, b); for (const x of [-0.86, 0.86]) { const w = new THREE.Mesh(geo('remR', () => new THREE.CylinderGeometry(0.31, 0.31, 0.18, 24).rotateZ(Math.PI / 2)), mat('dark', () => std(0x222730))); w.position.set(x, 0.31, 4.25); g.add(w); }
      for (const x of [-0.58, 0.58]) { const l = new THREE.Mesh(geo('remL', () => new THREE.BoxGeometry(0.24, 0.12, 0.03)), mat('remLM', () => std(0xC8102E, { emissive: 0xff1a2a, emissiveIntensity: 0.5 }))); l.position.set(x, 0.62, 5.21); g.add(l); } shadowAll(g); me.add(g); extra.remorque = g; }
    if (extra.remorque) extra.remorque.visible = !!o.remorque;
    if ('porte' in o) {
      if (!extra.porte && o.porte) { const d = new THREE.Group(); d.position.set(-0.9, 0.62, -0.5); const m = new THREE.Mesh(geo('egoPorte', () => new RoundedBoxGeometry(0.09, 0.62, 1.08, 2, 0.04).translate(0, 0.02, 0.54)), K3.peinture(0xF4F6FA)); d.add(m); const v = new THREE.Mesh(geo('egoVitre', () => new RoundedBoxGeometry(0.05, 0.34, 0.86, 2, 0.03).translate(0.03, 0.5, 0.56)), mat('egoVitreM', () => std(0x27313F, { roughness: 0.1, metalness: 0.4 }))); d.add(v); shadowAll(d); me.add(d); extra.porte = d; }
      const d = extra.porte; if (d) { const de = d.rotation.y, but = o.porte ? -1.1 : 0; if (o.porte) d.visible = true; K.tween(o.porte === 'net' ? 10 : 650, e => { d.rotation.y = lerp(de, but, e); if (e >= 1 && !o.porte) d.visible = false; }, K.ease.io); }
    }
    if ('pneu' in o) { const w = me.userData.wheels[1]; if (w) { const flat = o.pneu === 'degonfle'; w.scale.set(1, flat ? 0.78 : 1, flat ? 1.12 : 1); w.position.y = flat ? 0.29 : 0.35; } }
  }
  function egoReset() { egoSet({ disqueA: false, pneu: 'ok' }); if (extra.porte) { extra.porte.visible = false; extra.porte.rotation.y = 0; } if (extra.box) { extra.box.visible = false; } if (extra.planches) extra.planches.visible = false; if (extra.remorque) extra.remorque.visible = false; }

  /* les gestes d'un agent, ou d'un passant : bras levé, bras écartés, un signe de la main, le téléphone à l'oreille */
  const GESTES = { appelle: [[0, 0], [1.5, -0.05]], leve: [[0, 0], [Math.PI * 0.98, 0.06]], ecartes: [[0, -1.5], [0, 1.5]], signe: [[0, 0], [2.5, 0.25]], telephone: [[0, 0], [2.35, -0.5]], bas: [[0, 0], [0, 0]] };
  function gestes(an, nom, dt) { const G = GESTES[nom] || GESTES.bas, k = 1 - Math.exp(-6 * dt); an.arms.forEach((p, i) => { p.userData.r = (p.userData.r || 0) + (G[i][0] - (p.userData.r || 0)) * k; p.userData.z = (p.userData.z || 0) + (G[i][1] - (p.userData.z || 0)) * k; p.rotation.x = p.userData.r; p.rotation.z = p.userData.z; }); }

  /* Un chemin de points [S, x], arrondi comme un vrai coup de volant : la courbe passe par les points, puis elle est lissée, pour que le volant
     tourne et revienne peu à peu (sans lissage, la voiture pivote d'un coup à chaque point). « cap0 » : le sens où elle roule au départ. */
  function chemin(pts, cap0, v = 0) {
    const LISSE = Math.max(1.2, v * 0.22), PAS = LISSE * 0.3;   // plus on roule vite, plus le coup de volant est long
    const Q = pts.filter((p, n) => !n || Math.hypot(p[0] - pts[n - 1][0], p[1] - pts[n - 1][1]) > 0.25);
    const c = new THREE.CatmullRomCurve3(Q.map(([S, x]) => V(S, 0, x)), false, 'centripetal'); c.arcLengthDivisions = 400;
    const n = Math.max(8, Math.ceil(c.getLength() / PAS)), P0 = c.getSpacedPoints(n).map(q => [q.x, q.z]), r = Math.ceil(3 * LISSE / PAS), h = c.getLength() / n, m = P0.length;
    const t0 = cap0 === undefined ? [P0[1][0] - P0[0][0], P0[1][1] - P0[0][1]].map(v => v / h) : [Math.cos(cap0), -Math.sin(cap0)], t1 = [P0[m - 1][0] - P0[m - 2][0], P0[m - 1][1] - P0[m - 2][1]].map(v => v / h);
    const at = k => (k < 0 ? [P0[0][0] + t0[0] * k * h, P0[0][1] + t0[1] * k * h] : k >= m ? [P0[m - 1][0] + t1[0] * (k - m + 1) * h, P0[m - 1][1] + t1[1] * (k - m + 1) * h] : P0[k]);
    // au départ, le lissage monte peu à peu : le chemin commence pile là où est la voiture, pile dans son sens
    const lis = k => { const l = Math.min(LISSE, 0.05 + Math.max(0, k) * h * 0.5); let S = 0, x = 0, som = 0; for (let q = -r; q <= r; q++) { const p = at(k + q), g = Math.exp(-0.5 * (q * h / l) ** 2); S += p[0] * g; x += p[1] * g; som += g; } return [S / som, x / som]; };
    const R = []; for (let k = 0; k < m; k++) R.push(lis(k));
    return parcours(R, cap0);
  }
  /* des points serrés [S, x] : la place et le sens de la voiture après « u » mètres */
  function parcours(R, cap0) {
    const m = R.length, U = [0], C = []; for (let k = 1; k < m; k++) U.push(U[k - 1] + Math.hypot(R[k][0] - R[k - 1][0], R[k][1] - R[k - 1][1]));
    for (let k = 0; k < m; k++) { const a = R[Math.max(0, k - 1)], b = R[Math.min(m - 1, k + 1)], cap = k || cap0 === undefined ? Math.atan2(-(b[1] - a[1]), b[0] - a[0]) : cap0; C.push(k ? C[k - 1] + Math.atan2(Math.sin(cap - C[k - 1]), Math.cos(cap - C[k - 1])) : cap); }
    const L = U[m - 1];
    return { L, pose(u) { if (u >= L) { const p = R[m - 1], cap = C[m - 1]; return { S: p[0] + Math.cos(cap) * (u - L), x: p[1] - Math.sin(cap) * (u - L), cap }; } let k = Math.min(m - 2, Math.max(0, Math.floor(u / L * (m - 1)))); while (k > 0 && U[k] > u) k--; while (k < m - 2 && U[k + 1] < u) k++; const f = (u - U[k]) / Math.max(1e-6, U[k + 1] - U[k]); return { S: lerp(R[k][0], R[k + 1][0], f), x: lerp(R[k][1], R[k + 1][1], f), cap: lerp(C[k], C[k + 1], f) }; } };
  }
  /* un quart de tour : le volant tourne puis revient peu à peu, et la voiture finit au milieu de sa voie. D : les mètres qui restent avant cette voie. */
  const VOLANT = v => v * v * (3 - 2 * v) * Math.PI / 2, PLACE = (() => { let I = 0; for (let k = 0; k < 400; k++) I += Math.cos(VOLANT((k + 0.5) / 400)) / 400; return I; })();
  function quart(S0, x0, D, sd) { const L = D / PLACE, n = 60, R = [[S0, x0]]; for (let k = 0; k < n; k++) { const a = VOLANT((k + 0.5) / n), p = R[k]; R.push([p[0] + Math.cos(a) * L / n, p[1] + sd * Math.sin(a) * L / n]); } return parcours(R, 0); }
  /* reste-t-il du virage devant ? (le bout tout droit d'un chemin ne compte pas) */
  const tourneEncore = (c, u, v) => { if (v < 0.5) return false; const a = c.pose(u).cap; return [1.5, 3, 5].some(d => { const e = c.pose(Math.min(c.L, u + d)).cap - a; return Math.abs(Math.atan2(Math.sin(e), Math.cos(e))) > 0.07; }); };
  /* notre voiture suit un chemin : tourner à une intersection, faire le tour d'un giratoire. Elle pointe là où elle va ; au bout, elle continue tout droit.
     Il commence là où elle est quand elle y arrive, dans le sens où elle roule : elle n'est jamais posée d'un coup sur la courbe. */
  function virage(d, dt) {
    const A = P.arc;
    // on tourne lentement, et on ralentit avant : 12 km/h à droite, 17 à gauche
    if (A.tour && P.mode === 'auto' && (!A.c || A.u < A.c.L * 0.8)) { const v = A.tour.sd > 0 ? 3.4 : 4.8, av = A.c ? 0 : A.tour.S0 - P.s; if (P.v > v && av < (P.v * P.v - v * v) / 5) P.v = Math.max(v, P.v - (2.5 + 2.4) * dt); }
    if (!A.c) {
      if (P.s < (A.tour ? A.tour.S0 : A.pts[0][0]) - 0.01) return;
      if (A.tour) { A.c = quart(P.s, P.x, Math.max(3.6, A.tour.but - P.s), A.tour.sd); A.lance = true; finVoie(); return; }
      const cs = Math.cos(corps.cap), sn = -Math.sin(corps.cap), L = A.pts.slice(); while (L.length > 1 && (L[0][0] - P.s) * cs + (L[0][1] - P.x) * sn < Math.max(1.4, P.v * 0.6)) L.shift();
      const d0 = Math.max(0.7, P.v * 0.2); A.c = chemin([[P.s, P.x], [P.s + cs * d0, P.x + sn * d0], ...L], corps.cap, P.v); A.u = 0; A.lance = true; finVoie();
    } else A.u += d;
    const q = A.c.pose(A.u); P.s = q.S; P.x = q.x; A.cap = q.cap;
  }
  /* changer de voie : la voiture avance en se décalant, elle ne glisse pas de côté. Plus elle roule vite, moins elle se met en travers
     (28° pour se garer, 5° sur autoroute) ; arrêtée, elle ne se décale pas. */
  const travers = v => clamp(28 - (v - 3) * 1.9, 5, 28) * Math.PI / 180;
  const finVoie = () => { const L = P.lat; P.lat = null; if (L) L.fini(); };
  function decale(dt) {
    const L = P.lat, D = Math.abs(L.x1 - L.x0), long = D * 1.875 / Math.tan(travers(P.v));   // les mètres qu'il lui faut, à cette vitesse, pour ne pas dépasser cet angle
    const du = Math.min(1 / L.T, P.v / long); if (L.k === undefined) L.k = du > 0.01 ? clamp((P.vx || 0) / du, -2.5, 2.5) : 0;   // s'il se décalait déjà, il continue sur sa lancée
    const e = L.u = Math.min(1, L.u + dt * du); P.x = lerp(L.x0, L.x1, e * e * e * (e * (e * 6 - 15) + 10)) + L.k * e * (1 - e) ** 3; if (e >= 1) { P.x = L.x1; finVoie(); }
  }
  function updateActors(dt, t) {
    for (const a of actors) {
      if (!a.alive) continue;
      if (a.tick) a.tick(dt, t, a);
      a.g.visible = !a.hidden && Math.abs(a.S - P.s) < 280;
      if (a.but && dt > 0) {
        const b = a.but, eS = b.vS - a.vS, ex = b.vx - a.vx, n = Math.hypot(eS, ex), m = b.acc * dt, v0 = Math.hypot(a.vS, a.vx), v1 = Math.hypot(b.vS, b.vx);
        if (n <= m) { a.vS = b.vS; a.vx = b.vx; a.but = null; a.brake = v1 < 0.05 && a.kind !== 'pieton'; }
        else { a.vS += eS / n * m; a.vx += ex / n * m; a.brake = v1 < v0 - 0.4; }
      }
      const dS = a.vS * dt, dx = a.vx * dt;
      a.S += dS; a.x += dx;
      const g = a.g; g.position.set(a.x, a.y, local(a.S));
      const sp = a.sur ?? Math.hypot(a.vS, a.vx);   // « sur » : sa vitesse le long d'un chemin (trajet)
      if (sp > 0.05 && !a.fixedHeading) {
        // un usager tourne, il ne pivote pas d'un coup : une voiture d'autant plus vite qu'elle roule, un piéton presque aussitôt
        const cap = Math.atan2(-a.vx, a.vS);
        if (!a.vu) g.rotation.y = cap;
        else if (dt > 0) { const e = Math.atan2(Math.sin(cap - g.rotation.y), Math.cos(cap - g.rotation.y)), vif = a.kind === 'pieton' || a.kind === 'ballon', w = (a.kind === 'velo' || a.kind === 'moto' ? 2.4 : 1.4) * dt; g.rotation.y += vif ? e * (1 - Math.exp(-11 * dt)) : clamp(e * (1 - Math.exp(-14 * dt)), -w, w); }
      }
      a.vu = true;
      const dist = sp * dt;
      if (a.kind === 'pieton') { animWalk(g, dist, sp > 2.2); if (a.geste) gestes(g.userData.anim, a.geste, dt); }
      else if (a.kind === 'velo') animBike(g, dist);
      else if (a.kind === 'biche') animDeer(g, dist);
      else if (a.kind === 'ballon') { const b = g.userData.ball; b.rotation.z -= dx / 0.12; b.rotation.x -= dS / 0.12; }
      else if (g.userData.wheels) g.userData.wheels.forEach(w => { w.rotation.x -= dS / 0.35; });
      if (g.userData.tail) g.userData.tail.emissiveIntensity = a.brake ? 3.2 : cfg.meteo === 'nuit' ? 1.2 : 0.25;
      const allume = cfg.meteo === 'nuit' || cfg.meteo === 'brouillard'; if (g.userData.head) g.userData.head.emissiveIntensity = allume ? 2.5 : 0.25; if (g.userData.lueurs) for (const l of g.userData.lueurs) l.material.opacity = allume ? 0.62 : 0;
      if (g.userData.gyro) { const on = Math.sin(t * 9) > 0; g.userData.gyro[0].emissiveIntensity = on ? 4 : 0.1; g.userData.gyro[1].emissiveIntensity = on ? 0.1 : 4; if (g.userData.halos) g.userData.halos.forEach((m, i) => { m.opacity = (i % 2 ? !on : on) ? 0.85 : 0; }); }
      if (g.userData.beacon) g.userData.beacon.emissiveIntensity = 1.5 + Math.sin(t * 9) * 1.5;
    }
  }

  /* ======================= Caméra ======================= */
  const POSES = {
    cockpit: () => ({ pos: V(P.x - 0.36, 1.24, 0.25), target: V(P.x - 0.3, 0.1, -30), fov: 66 }),
    poursuite: () => ({ pos: V(P.x - 0.25, 3.9, 10.6), target: V(P.x, 1.0, -14), fov: 52 }),
    drone: () => ({ pos: V(P.x * 0.4, 19, 10), target: V(0.6, 0, -13), fov: 72 }),
    // décors sous une carte de texte (la caméra vise la bande libre de l'écran) : plan large sur la route devant toi,
    // ou plan rapproché sur ce qui se passe juste devant ta voiture arrêtée (feu, carrefour, passage piéton)
    plan: () => ({ pos: V(P.x * 0.5 + 0.3, 5.4, 11.6), target: V(P.x * 0.4 + 0.3, 0.8, -18), fov: 34 }),
    garee: () => ({ pos: V(P.x + 2.9, 3.0, 8.6), target: V(P.x - 0.4, 0.7, -1.5), fov: 36 }),   // sur le trottoir, sans entrer dans les auvents des boutiques
    derriere: () => ({ pos: V(P.x + 0.9, 2.1, 7.4), target: V(P.x - 0.15, 0.95, -3), fov: 34 }),   // l'arrière de notre voiture : disque « A », feux, coffre de toit
    proche: () => ({ pos: V(P.x * 0.5 + 0.2, 8, 8), target: V(P.x * 0.3 + 0.6, 0.6, -12), fov: 44 }),
    haut: () => ({ pos: V(0.6, 34, -4), target: V(0.4, 0, -22), fov: 46 }),
    // en enfilade, au-dessus de notre voiture : la voie devant, sur une centaine de mètres (les chevrons, la voiture de devant)
    enfilade: () => ({ pos: V(P.x + 1.6, 12.5, 15), target: V(P.x, 0, -52), fov: 40 }),
    cote: () => ({ pos: V(-9, 2.2, -6), target: V(2, 1, -16), fov: 50 }),
    bilan: () => ({ pos: V(P.x + 7.5, 12, 21), target: V(P.x, 0, -5), fov: 50 }),
    vue: () => ({ pos: V(P.x - 0.36, 1.28, 0.25), target: V(P.x + 0.4, 0.4, -30), fov: 72 }),
    // même place, le poste rangé : on regarde un peu plus haut et plus serré, la scène remplit la fenêtre au-dessus de la question
    lecture: () => ({ pos: V(P.x - 0.36, 1.28, 0.25), target: V(P.x + 0.4, 5.0, -30), fov: 52 }),
    // la place du conducteur pendant une question : la même image, à la même échelle, de la vidéo jusqu'à la correction
    // (l'angle se compte en largeur : un téléphone étroit ou une carte haute ne changent pas la taille des choses)
    question: () => ({ pos: V(P.x - 0.36, 1.28, 0.25), target: V(P.x + 0.4, 2.7, -30), fov: 2 * Math.atan(0.37 / Math.max(0.5, K.fenetre ? K.fenetre().asp : 1)) * 180 / Math.PI }),
    arriere: () => ({ pos: V(Math.min(P.x + 2.6, 4.4), 4.2, -9), target: V(P.x - 0.4, 0.8, 9), fov: 56 }),
    /* un plan de cinéma : la caméra est posée dans le décor (« cadre » : oeil et vise en [S, x, hauteur]) et ne suit pas la voiture, ou
       la suit si « suit » est vrai (S compté depuis elle). « suitX » : elle la suit aussi sur le côté (une bretelle de sortie).
       « large » : l'angle qui doit tenir dans la largeur, quel que soit l'écran */
    fixe: () => { const c = cfg.cadre || {}, o = c.oeil || [-8, 6, 5], v = c.vise || [12, 0, 0.8], s0 = c.suit ? 0 : P.s, f = c.fov || 40, dx = c.suitX ? (P.x - (c.x0 ?? 1.75)) * c.suitX : 0;
      const asp = K.fenetre ? K.fenetre().asp : 1, l = c.large ? 2 * Math.atan(Math.tan(c.large * Math.PI / 360) / Math.max(0.3, asp)) * 180 / Math.PI : 0;
      return { pos: V(o[1] + dx, o[2], s0 - o[0]), target: V(v[1] + dx, v[2], s0 - v[0]), fov: Math.max(f, l) }; }
  };
  /* entrer dans la voiture ou en sortir : la caméra ne traverse pas la carrosserie (et notre voiture n'apparaît pas d'un coup).
     Fondu enchaîné court, puis elle finit son mouvement de l'autre côté. */
  const dedans = n => n === 'cockpit' || n === 'vue' || n === 'lecture' || n === 'question';
  /* vu d'en haut ou de derrière, un panneau à sa vraie taille fait 12 points de haut : il est agrandi et se tourne vers la caméra */
  const LOUPE = { drone: 2.7, haut: 2.5, bilan: 2, poursuite: 1.5, plan: 1.5, proche: 1.6 };
  const grossit = () => (camMode === 'fixe' ? (cfg.cadre && cfg.cadre.loupe) || 1.4 : LOUPE[camMode] || 1);
  let loupeK = 1;
  function panneauxLisibles(dt) {
    const but = grossit(), cam = K.camera(); loupeK += (but - loupeK) * (1 - Math.exp(-7 * dt));
    if (Math.abs(loupeK - but) < 0.002) loupeK = but;
    for (const g of signs) { const h = g.userData.head; if (!h) continue; g.scale.setScalar(loupeK); h.rotation.x = loupeK > 1.02 ? -Math.atan2(cam.position.y - 1.8 * loupeK, Math.max(2, Math.abs(cam.position.z - (g.position.z + root.position.z)))) * 0.8 * Math.min(1, (loupeK - 1) / 0.5) : 0; }
  }
  function passe(name) {
    if (!POSES[name] || !POSES[camMode] || dedans(camMode) === dedans(name)) return;
    if (K.xfade) K.xfade(460);
    camMode = name; loupeK = grossit(); montrePoste(true);
    const p = POSES[name](), d = dedans(name) ? [0, 0.1, 0.8] : [-0.2, 0.35, 1.5];
    camT.pos.copy(p.pos).add(tmpA.set(...d)); camT.target.copy(p.target); camT.fov = p.fov; camBlend = 1;
  }
  /* le poste de conduite n'existe que vu de l'intérieur, et seulement quand on le demande (il laisse la place aux questions) */
  let poste = false;
  const montrePoste = net => cockpit && cockpit.montre(poste && dedans(camMode), net);
  /* un mouvement chassé par un autre (ou par un changement de scène) s'arrête là : sans cela, une voiture qui changeait de voie
     dans la situation d'avant continuait de se décaler dans la suivante */
  let charge = 0, nTemps = 0, nCam = 0, butTemps = 1;
  function pose(name, ms = 1100) {
    const to = typeof name === 'string' ? POSES[name] : typeof name === 'function' ? name : () => name;
    if (typeof name === 'string') { if (ms) passe(name); camMode = name; }
    const from = { pos: camT.pos.clone(), target: camT.target.clone(), fov: camT.fov };
    camFree = to;
    if (!ms) { nCam++; const p = to(); camT.pos.copy(p.pos); camT.target.copy(p.target); camT.fov = p.fov; camBlend = 1; return Promise.resolve(); }
    camFrom = from; camBlend = 0; const n = ++nCam;
    return K.tween(ms, e => { if (n === nCam) camBlend = e; }, K.ease.io);
  }
  /* caméra libre du lecteur : on tourne autour de la voiture (lacet, hauteur, distance) */
  const orb = { yaw: 0.55, pitch: 0.42, dist: 14, fov: 50, cx: 0, cz: -2 };
  const orbitPose = () => { const x = P.x + orb.cx, t = V(x, 0.9, orb.cz), cp = Math.cos(orb.pitch); return { pos: V(x + Math.sin(orb.yaw) * cp * orb.dist, 0.9 + Math.sin(orb.pitch) * orb.dist, orb.cz + Math.cos(orb.yaw) * cp * orb.dist), target: t, fov: orb.fov }; };
  /* le point de départ (et « Recentrer ») : de derrière, un peu de côté, assez loin pour voir notre voiture et l'usager dont on parle */
  const orbNeuf = (acts = []) => {
    const pr = acts.filter(a => a && a.g && a.alive !== false && !a.hidden && a.kind !== 'feu').map(a => ({ d: a.S - P.s, x: a.x - P.x })).filter(o => Math.abs(o.d) > 1.5 && Math.abs(o.d) < 46 && Math.abs(o.x) < 14).sort((a, b) => Math.abs(a.d) - Math.abs(b.d))[0];
    // assez loin pour que notre voiture entière et l'usager tiennent dans la largeur, même sur un écran étroit (Enzo : « ma voiture était coupée »)
    const d = pr ? pr.d : 0, x = pr ? pr.x : 0, yaw = 0.5, demi = Math.abs(x / 2 * Math.cos(yaw) - d / 2 * Math.sin(yaw)) + 3.1, asp = K.fenetre ? K.fenetre().asp : 1;
    Object.assign(orb, { yaw, pitch: 0.46, cz: -0.4 - d / 2, cx: x / 2, dist: Math.min(48, Math.max(13 + Math.abs(d) * 0.72, demi / (Math.tan(orb.fov * Math.PI / 360) * asp) + Math.abs(d) / 2 * Math.cos(yaw) * 0.6)) });
  };

  /* ======================= Feux du véhicule ======================= */
  function lights(c) {
    if (c && c.clignotant && c.clignotant !== lightsCfg.clignotant) { clT0 = tLu; bat = true; }
    Object.assign(lightsCfg, c);
    const night = cfg.meteo === 'nuit', murk = night || cfg.meteo === 'brouillard' || cfg.meteo === 'pluie';
    // feux de route : un faisceau long, qui porte à plus de 100 m, et un autre qui remplit le devant ; ils éclairent plus loin que les feux de croisement, jamais moins
    heads.forEach((l, i) => {
      const long = lightsCfg.route && !i, pres = lightsCfg.route && i;
      l.intensity = long ? (night ? 118 : 10) : pres ? (night ? 170 : 14) : lightsCfg.croisement ? (night ? 105 : 10) : lightsCfg.position ? (night ? 2 : 0) : 0;
      l.distance = long ? 320 : pres ? 84 : 62; l.angle = long ? 0.46 : pres ? 0.74 : 0.7; l.penumbra = long ? 0.86 : 0.95; l.decay = long ? 0.62 : 1.2;
      Object.assign(l.userData, long ? { far: -130, haut: 5.2, axe: 0 } : pres ? { far: -40, haut: 0, axe: 0, bas: 1.5 } : { far: -28, haut: 0, axe: 1 });
    });
    fogLamps.forEach(l => { l.intensity = lightsCfg.brouillardAv ? (murk ? 26 : 6) : 0; });
  }
  /* tunnel : murs, voûte et éclairage, entre deux positions S */
  function tunnel(de, a) {
    const len = a - de, mid = local((de + a) / 2);
    const wall = mat('tunW', () => std(0x8C929C, { roughness: 0.9 })), dark = mat('tunD', () => std(0x4A5059, { roughness: 1 }));
    for (const sx of [-1, 1]) { const w = new THREE.Mesh(geo('tunWall', () => new THREE.BoxGeometry(0.6, 5.6, 1)), wall); w.scale.z = len; w.position.set(sx * 4.9, 2.8, mid); w.castShadow = true; w.receiveShadow = true; run.add(w); }
    const roof = new THREE.Mesh(geo('tunRoof', () => new THREE.BoxGeometry(10.4, 0.6, 1)), dark); roof.scale.z = len; roof.position.set(0, 5.9, mid); roof.castShadow = true; run.add(roof);
    const portal = new THREE.Mesh(geo('tunPortal', () => new THREE.BoxGeometry(13, 7.5, 1.2)), mat('tunP', () => std(0xB9BFC8, { roughness: 0.8 })));
    const hole = new THREE.Mesh(geo('tunHole', () => new THREE.PlaneGeometry(9.2, 5.6)), mat('tunHoleM', () => new THREE.MeshBasicMaterial({ color: 0x0b0e14 }))); void hole;
    for (const S of [de]) { for (const sx of [-1, 1]) { const p = new THREE.Mesh(geo('tunJamb', () => new THREE.BoxGeometry(2.2, 7.5, 1.2)), portal.material); p.position.set(sx * 6.3, 3.75, local(S) + 0.6); p.castShadow = true; run.add(p); } const top = new THREE.Mesh(geo('tunTop', () => new THREE.BoxGeometry(13, 1.6, 1.2)), portal.material); top.position.set(0, 6.7, local(S) + 0.6); top.castShadow = true; run.add(top); }
    const lamps = []; for (let S = de + 3; S < a; S += 6) for (const sx of [-1, 1]) lamps.push([sx * 3.6, 5.5, local(S), 1, 1, 1]);
    inst('tunLamp', () => new THREE.BoxGeometry(0.5, 0.12, 1.6), glow(0xffd29a, 2.2), lamps);
  }

  /* ======================= Boucle ======================= */
  const SUN_D = V(-25, 76, 30), OZ = SUN_D.clone().normalize(), OX = V(0, 1, 0).cross(OZ).normalize(), OY = OZ.clone().cross(OX), TX = 64 / CARTE, TY = 80 / CARTE;
  const W = {
    scene: s,
    bloom: 0.22,
    LANE, FRONT,
    get player() { return P; },
    get cfg() { return cfg; },
    get actors() { return actors; },
    enter() {},
    /* on = montrer le poste de conduite ; net = sans animation (sous un fondu) */
    poste(on, net, pied = 0) { poste = !!on; if (on) cockpit.pied = pied; montrePoste(net); }, get posteVisible() { return !!cockpit && cockpit.actif(); }, get posteK() { return cockpit ? cockpit.k : 0; }, posteMarge(px) { cockpit.marge = px; }, retro(on) { cockpit.sansRetro = !on; },
    apres(dt, r, w, h, region) { montrePoste(); cockpit.dessine(r, w, h, region, W, dt, { cap: corps.cap, tang: corps.tang, roul: corps.roul, virage: 0 }); },
    load, clear: clearRun, pose, lights,
    aide(spec, acts) { const f = AIDES[spec.type]; return f ? f(spec, acts) : null; }, egoSet, AIDES_TYPES: () => Object.keys(AIDES),
    get lightsCfg() { return { ...lightsCfg }; },
    get battement() { return bat; },   // le clignotant est-il allumé à cet instant : la flèche du tableau de bord bat avec la voiture
    tunnel,
    meteo(m) { cfg.meteo = m; applyWeather(m, cfg.env); lights(lightsCfg); },
    ...API,
    ahead,
    local,
    /* une action propre à la scène en cours : elle disparaît avec elle */
    auTick(f) { aideTicks.push(f); },
    onTick(f) { ticks.add(f); return () => ticks.delete(f); },
    auto(kmh, acc) { P.mode = 'auto'; P.target = kmh / 3.6; if (acc) P.acc = acc; else P.acc = 0; },
    manual() { P.mode = 'manual'; },
    pedals(gas, brake) { P.gas = gas; P.brake = brake; },
    emergency() { P.mode = 'code'; },
    /* la voiture reprend plus loin, déjà lancée (sous un fondu) */
    reprends(S, v) { P.s = S; P.v = v; P.mode = 'auto'; },
    kmh: () => P.v * 3.6,
    /* reculer de « m » mètres, en « ms » : la voiture qui laisse le passage */
    recule(m, ms = 3000) { const s0 = P.s, c = charge; let u0 = 0; P.v = 0; P.mode = 'auto'; P.target = 0; return K.tween(ms, e => { if (c !== charge) return; P.s = s0 - m * e;   // une autre scène est arrivée : elle a sa propre voiture
      const d = m * (e - u0); u0 = e; me.userData.wheels.forEach(w => { w.rotation.x += d / 0.35; }); }, K.ease.io); },
    lane(x, ms = 1600) { finVoie(); return new Promise(fini => { if (Math.abs(x - P.x) < 0.01) { fini(); return; } P.lat = { x0: P.x, x1: x, u: 0, T: ms / 1000 * 1.25, fini }; }); },
    shake(k = 1) { shakeK = Math.max(shakeK, k); },
    /* tourner à droite ou à gauche à l'intersection S : on commence le quart de tour juste assez tôt pour finir dans la bonne voie */
    tourne(sens, S, o = {}) {
      const sd = sens === 'g' ? -1 : 1, but = S - sd * 1.75; P.arc = { tour: { sd, but, S0: but - (o.rayon || (sd > 0 ? 6.2 : 8.6)) }, c: null, u: 0, cap: 0, lance: false };
    },
    /* suivre un chemin : points [S, x], le premier sur notre voie, devant nous */
    suivre(pts) { P.arc = { pts, c: null, u: 0, cap: 0, lance: false }; },
    cadre(c) { cfg.cadre = c; },
    showMe(v) { me.visible = v; },
    orbit(ms = 900, acts = null) { if (acts) orbNeuf(acts); const p = pose(orbitPose, ms); camMode = 'libre'; return p; },
    orbitBy(dyaw, dpitch, kz = 1) { orb.yaw += dyaw; orb.pitch = Math.max(0.06, Math.min(1.45, orb.pitch + dpitch)); orb.dist = Math.max(4, Math.min(70, orb.dist * kz)); },
    get camMode() { return camMode; },
    get garees() { return garees; }, get longueur() { return envLen; },   // les voitures garées du décor : [S, x]
    /* un agent est vu tout de suite dans son geste, même sur une image arrêtée */
    poseGeste(a) { if (a.geste && a.g.userData.anim) gestes(a.g.userData.anim, a.geste, 9); },
    /* une manœuvre est en cours, la nôtre ou celle d'un autre : l'image attend qu'elle se termine (player.js) */
    manoeuvre: () => !!(P.arc && P.arc.c && tourneEncore(P.arc.c, P.arc.u, P.v)) || !!(P.lat && P.v > 2 && Math.abs(P.lat.x1 - P.lat.x0) > 0.5) || actors.some(a => a.alive && !a.hidden && a.vire && Math.abs(a.S - P.s) < 60),
    get capNous() { return me.rotation.y; },   // pour les tests : vers où pointe notre voiture
    get signs() { return signs; },
    setPick(list) { pick = list; },
    pickables: () => pick,
    setAnchors(list) { anchorList = list; },
    /* ce qui occupe l'image : usagers, panneaux, notre voiture. Les étiquettes se posent autour, jamais dessus. */
    occupe() { const L = []; actors.forEach(a => { if (a.alive && !a.hidden && a.g.visible) L.push({ g: a.g, b: boiteDe(a.g), k: a.kind }); }); signs.forEach(g => L.push({ g, b: boiteDe(g), k: 'panneau' })); if (me.visible) L.push({ g: me, b: boiteDe(me), k: 'nous' }); return L; },
    anchors() { return anchorList.map(a => { const o = a.obj; const p = new THREE.Vector3(); (o.isObject3D ? o : o.g).getWorldPosition(p); p.y += a.dy ?? 1.9; return { id: a.id, p, precis: !!a.precis }; }); },
    /* bandes colorées sur la chaussée : réaction (orange) + freinage (rouge) */
    bandes(S0, dReac, dFrein) {
      const mk = (from, len, color) => { if (len <= 0.05) return; const m = new THREE.Mesh(geo('band', () => new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2)), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0, depthWrite: false })); ownMats.push(m.material); m.scale.set(2.6, 1, len); m.position.set(P.x, 0.02, local(from + len / 2)); run.add(m); K.tween(500, e => { m.material.opacity = 0.62 * e; }); return m; };
      return [mk(S0, dReac, 0xFF9F0A), mk(S0 + dReac, dFrein, 0xFF375F)];
    },
    slow(k, ms = 450) { const k0 = timeScale, n = ++nTemps; butTemps = k; if (!ms) { timeScale = k; return Promise.resolve(); } return K.tween(ms, e => { if (n === nTemps) timeScale = lerp(k0, k, e); }, K.ease.io); },
    get timeScale() { return timeScale; },
    guide(len, color) { guideLen = len; guide.visible = len > 0.5; if (color !== undefined) guide.material.color.set(color); },
    maisons(de, a, graine = 3) {
      const r = rng(graine), H = [[], [], []], hai = [];
      for (let S = de; S < a; S += 13 + r() * 6) for (const sd of [-1, 1]) { if (r() < 0.2) continue; const x = sd * (11.2 + r() * 3), rot = (sd > 0 ? Math.PI : 0) + (r() - 0.5) * 0.14; H[(r() * 3) | 0].push([x, 0, local(S), 1, 1, 1, rot]); for (const dz of [-6.2, 6.2]) if (r() < 0.6) hai.push([x - sd * 2.4, 0.5, local(S) + dz, 0.8, 0.9, 1.8, Math.PI / 2, 0x6FB05E]); }
      H.forEach((L, k) => inst('maison' + k, () => K3.maisonG(k), K3.maisonM(), L, true));
      inst('haie', K3.haieG, K3.feuillageM(), hai.map(h => [h[0], h[1], h[2], 1.6, 1.0, 1.0, 0, h[7]]), true);
    },
    /* Vue de haut qui contient TOUT ce dont on parle : notre voiture et ceux qui arrivent. La caméra se pose au-dessus du lieu
       (elle ne suit pas la voiture) et recule juste assez pour que chacun tienne dans la fenêtre laissée libre par la carte.
       pts : [S, x] sur la route, ou des usagers ; sens : 1 on regarde vers l'avant, -1 vers l'arrière */
    /* vu de haut, les immeubles du premier plan cachent la rue sous leurs toits : on les retire jusqu'à S */
    degage(S) { const o = new THREE.Object3D(); o.scale.setScalar(0); o.updateMatrix(); immeubles.forEach(({ im, list }) => { let n = 0; list.forEach((it, i) => { if (-it[2] < S) { im.setMatrixAt(i, o.matrix); n++; } }); if (n) im.instanceMatrix.needsUpdate = true; }); if (cfg.env === 'ville' && !cfg.parcs?.has(S)) { (cfg.parcs = cfg.parcs || new Set()).add(S); this.parc(S); } },
    /* à la place des immeubles retirés, un petit parc de chaque côté : pelouse, allée, massif, bancs, arbres. Vu d'en haut, le carrefour est un vrai
       coin de ville, plus un trottoir vide (Fatou, 25 décembre 2026 : « ça fait maquette ») */
    parc(S, w = 7) {
      const hi = cfg.meteo === 'neige', rb = rng(Math.round(S * 3) + 11), z0 = local(S) + w / 2 + 3.4, x0 = 9.3, V1 = hi ? [0xEAF0F6, 0xE2EAF2] : [0x79BC5C, 0x64AE5A, 0x8FC765, 0x5FA356], arb = [[], []], tr = [], om = [], ha = [], bu = [], ba = [], fl = [], pel = [], all = [], ron = [];
      const arbre1 = (X, Z, k) => { arb[(rb() * 2) | 0].push([X, 2.3 + k * 0.72, Z, k, k * 0.95, k, rb() * 6, V1[(rb() * V1.length) | 0]]); tr.push([X, 1.2, Z, 1.1, 2.6, 1.1, rb() * 6]); om.push([X, 0.205, Z, k * 1.55, 1, k * 1.55]); };
      for (const sd of [-1, 1]) {
        const X = d => sd * (x0 + d), Z = d => z0 + d; pel.push([X(17), 0.1, Z(17), 34, 0.19, 34]);
        // l'allée : du coin de la rue au rond, puis vers le fond ; le rond, et son massif de fleurs
        all.push([X(5.2), 0.2, Z(5.2), 2.3, 1, 15, sd > 0 ? Math.PI / 4 : -Math.PI / 4], [X(11), 0.2, Z(24), 2.3, 1, 20, 0], [X(24), 0.2, Z(11), 20, 1, 2.3, 0]); ron.push([X(11), 0.203, Z(11), 4.3, 1, 4.3]);
        for (let i = 0; i < 26; i++) { const a = i * 2.4, q = 0.42 * Math.sqrt(i); fl.push([X(11) + Math.cos(a) * q, 0.34, Z(11) + Math.sin(a) * q, 0.26, 0.2, 0.26, 0, hi ? 0xF4F7FB : [0xF25C54, 0xFFD23F, 0xF7F7F2, 0xB07BE0][i % 4]]); }
        for (let i = 0; i < 9; i++) { const a = i * Math.PI * 2 / 9; bu.push([X(11) + Math.cos(a) * 2.35, 0.3, Z(11) + Math.sin(a) * 2.35, 0.5, 0.34, 0.5, a, V1[i % V1.length]]); }
        for (const [dx, dz, r] of [[11, 7.5, Math.PI / 2], [11, 14.5, -Math.PI / 2], [14.5, 11, Math.PI]]) ba.push([X(dx), 0.2, Z(dz), 1, 1, 1, sd > 0 ? r : -r]);
        // la haie basse, au bord des deux rues, ouverte au coin
        for (let d = 5.2; d < 33; d += 1.55) ha.push([X(0.5), 0.36, Z(d), 0.85, 0.42, 0.72, Math.PI / 2, V1[(rb() * V1.length) | 0]], [X(d), 0.36, Z(0.5), 0.85, 0.42, 0.72, 0, V1[(rb() * V1.length) | 0]]);
        for (const [dx, dz, k] of [[3.4, 11.4, 1.35], [17.6, 4.2, 1.45], [5, 18.4, 1.6], [17.4, 17.2, 1.75], [24.5, 6, 1.5], [6.4, 26, 1.7], [18.4, 25.4, 1.8], [26.6, 17, 1.7], [14.8, 31, 1.6]]) arbre1(X(dx + rb() * 0.8), Z(dz + rb() * 0.8), k);
      }
      const plat = () => new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), sable = mat('sableP' + hi, () => std(hi ? 0xEDF1F6 : 0xEAD9B4, { roughness: 1 }));
      inst('pelouse', () => new THREE.BoxGeometry(1, 1, 1), mat('pelouseM' + hi, () => std(hi ? 0xE9EFF6 : 0x93CB6E, { roughness: 1 })), pel, false); inst('allee', plat, sable, all, false); inst('rondP', () => new THREE.CircleGeometry(1, 40).rotateX(-Math.PI / 2), sable, ron, false);
      inst('fleurB', () => new THREE.SphereGeometry(1, 9, 7), mat('fleurM', () => std(0xffffff, { roughness: 0.8 })), fl, false); inst('buisson', K3.buissonG, K3.feuillageM(), bu, true); inst('haie', K3.haieG, K3.feuillageM(), ha, true); inst('banc', K3.bancG, K3.vc(), ba, true);
      arb.forEach((L2, k) => inst('houppier' + k, () => K3.houppier(k), K3.feuillageM(), L2, true)); inst('trunk', K3.tronc, K3.troncM(), tr, true); inst('ombreG', K3.ombreGeo, K3.ombreMat(), om);
    },
    ensemble(pts, ms = 1200, { pente = 54, marge = 0.1, min = 20, max = 74, fov = 40, sens = 1 } = {}) {
      const L = pts.map(p => (Array.isArray(p) ? { S: p[0], x: p[1] } : p)).filter(Boolean), s0 = P.s;
      if (!L.length) return Promise.resolve();
      const { asp, biais } = K.fenetre(), xs = L.map(p => p.x), Ss = L.map(p => p.S), cx = (Math.min(...xs) + Math.max(...xs)) / 2, cS = (Math.min(...Ss) + Math.max(...Ss)) / 2;
      const a = pente * Math.PI / 180, ty = Math.tan(fov * Math.PI / 360), tx = ty * asp, haut = 1 - 2 * biais - marge, bas = 1 + 2 * biais - marge;
      const vers = V(0, -Math.sin(a), -sens * Math.cos(a)), droite = V(sens, 0, 0), dessus = V(0, Math.cos(a), -sens * Math.sin(a));
      let d = min; const c0 = V(cx, 0, -cS);
      for (; d < max; d += 1) { const o = c0.clone().addScaledVector(vers, -d); if (L.every(p => { const q = V(p.x, 0.8, -p.S).sub(o), z = q.dot(vers); return z > 1 && Math.abs(q.dot(droite) / (z * tx)) < 1 - marge && q.dot(dessus) / (z * ty) < haut && q.dot(dessus) / (z * ty) > -bas; })) break; }
      const pos = c0.clone().addScaledVector(vers, -d), vise = c0.clone();
      if (ms) passe('drone'); camMode = 'drone';
      return pose(() => ({ pos: V(pos.x, pos.y, pos.z + P.s), target: V(vise.x, 0, vise.z + P.s), fov }), ms).then(() => s0);
    },
    /* zoom de la caméra sur un objet (panneau, acteur) sans la déplacer : k = part du regard tournée vers l'objet */
    // marge : écart maximal (radians, à l'horizontale) entre le centre de l'image et l'objet ; k augmente tant qu'il est trop près du bord
    regarde(o, fov = 20, ms = 1000, k = 1, dy = 0, vue = null, marge = 0, leve = 0, avance = 0) {
      if (vue && vue !== camMode) { if (ms) passe(vue); camMode = vue; }
      const p = new THREE.Vector3(); const obj = o.isObject3D ? (o.userData.head || o) : o.g; obj.getWorldPosition(p); p.y += dy; p.z += avance;   // là où il sera une fois la voiture arrêtée
      const base = (POSES[camMode] || POSES.vue)(), az = v => Math.atan2(v.x - base.pos.x, base.pos.z - v.z);
      if (marge) while (k < 1 && Math.abs(az(p) - az(base.target.clone().lerp(p, k))) > marge) k = Math.min(1, k + 0.03);
      const vise = base.target.clone().lerp(p, k);
      // « leve » (degrés) : on regarde au-dessus de l'objet, qui descend vers le bas de l'image ; moins de bitume, plus de scène
      if (leve) { const dz = Math.hypot(vise.x - base.pos.x, vise.z - base.pos.z), a = Math.atan2(vise.y - base.pos.y, dz) + leve * Math.PI / 180; vise.y = base.pos.y + Math.tan(a) * dz; }
      return pose({ pos: base.pos, target: vise, fov: fov ?? base.fov }, ms);
    },
    eclaire(g, color = 0xffc629, ms = 1200) { if (g && g.userData && g.userData.halo && K.flashSign) return K.flashSign(g, color, ms); },
    hitbox(a, w = 1.2, h = 2, d = 1.2, dy = 0) { const m = new THREE.Mesh(geo('hit', () => new THREE.BoxGeometry(1, 1, 1)), mat('hitM', () => new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }))); m.scale.set(w, h, d); m.position.y = h / 2 + dy; (a.g || a).add(m); return m; },
    marque(S, x, color = 0x34C759) { const m = new THREE.Mesh(geo('marqueR', () => new THREE.RingGeometry(0.5, 0.62, 40).rotateX(-Math.PI / 2)), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.9, depthWrite: false })); ownMats.push(m.material); m.position.set(x, 0.03, local(S)); run.add(m); return m; },
    update(dt, t) {
      const dtReel = dt; dt *= timeScale;
      // conduite
      const v0 = P.v;
      if (P.mode === 'auto') { const d = P.target - P.v; const acc = d > 0 ? (P.acc || 2.4) : (P.acc || 3.6); P.v += Math.sign(d) * Math.min(Math.abs(d), acc * dt); }
      else if (P.mode === 'manual') {
        if (P.brake > 0) P.v -= 6.5 * P.brake * dt;
        else if (P.gas > 0) P.v += P.gas * (3.4 * (1 - P.v / 42) + 0.3) * dt;
        else P.v -= (0.45 + P.v * 0.012) * dt;
      } else if (P.mode === 'code') P.v -= P.decel * dt;
      P.v = Math.max(0, P.v);
      if (stopAtEnd && P.s > envLen - 60) P.v = Math.max(0, P.v - 8 * dt);
      P.lastA = (P.v - v0) / Math.max(dt, 1e-4);
      P.s += P.v * dt;
      if (P.lat) decale(dt);
      if (P.arc) virage(P.v * dt, dt);
      root.position.z = P.s; defile.value = P.s % 48; vent.value = t;
      // la caisse suit la conduite : cap vers la trajectoire, nez qui plonge au freinage, léger roulis en changeant de voie
      if (dt > 1e-4) {
        const vx = (P.x - corps.px) / dt, m = P.mode === 'auto' ? 0.55 : 0.3, cap = P.arc && P.arc.lance ? 0 : clamp(-Math.atan2(vx, Math.max(P.v, P.mode === 'auto' ? 1 : 4)), -m, m), k = 1 - Math.exp(-(P.mode === 'auto' ? 22 : 8) * dt);
        corps.roul += (clamp((corps.cap - cap) * 0.35, -0.035, 0.035) - corps.roul) * k;
        corps.cap += (cap - corps.cap) * k; corps.tang += (clamp(P.lastA, -8, 3) * 0.0042 - corps.tang) * (1 - Math.exp(-6 * dt));
      }
      if (dt > 1e-4) P.vx = (P.x - corps.px) / dt;
      corps.px = P.x;
      for (const c of chunks) c.m.visible = c.S1 > P.s - (poste ? 110 : 40) && c.S0 < P.s + 360;
      const ox = roadX[cfg.env] || 0;
      if (roadMat.map) roadMat.map.offset.y = (P.s / (cfg.env === 'ville' ? 26 : 24)) % 1;
      road.position.x = ox;
      updateActors(dt, t);
      egoG.position.set(P.x, 0, 0.1); for (const f of aideTicks) f(dt, t);
      ticks.forEach(f => { try { f(dt, t); } catch (e) { console.error(e); } });
      if (guide.visible) { guide.scale.z = guideLen; guide.position.set(P.x, 0.025, -FRONT - guideLen / 2); }
      // pluie / neige
      if (rain.visible) { for (let i = 0; i < RAIN_N; i++) { const d = drops[i]; d.y -= 22 * dt; d.z += (P.v * 0.9 + 2) * dt; if (d.y < 0 || d.z > 6) { d.y = 8 + Math.random() * 8; d.z = -Math.random() * 60 + 4; d.x = (Math.random() - 0.5) * 40; } rp[i * 6] = d.x; rp[i * 6 + 1] = d.y; rp[i * 6 + 2] = d.z; rp[i * 6 + 3] = d.x; rp[i * 6 + 4] = d.y + 0.35; rp[i * 6 + 5] = d.z - 0.02 - P.v * 0.012; } rainGeo.attributes.position.needsUpdate = true; }
      if (snow.visible) { const sp = snowGeo.attributes.position.array; for (let i = 0; i < RAIN_N; i++) { const d = drops[i]; d.y -= 1.6 * dt; d.z += (P.v * 0.9 + 0.5) * dt; d.x += Math.sin(t + i) * 0.3 * dt; if (d.y < 0 || d.z > 6) { d.y = 6 + Math.random() * 8; d.z = -Math.random() * 60 + 4; d.x = (Math.random() - 0.5) * 40; } sp[i * 3] = d.x; sp[i * 3 + 1] = d.y; sp[i * 3 + 2] = d.z; } snowGeo.attributes.position.needsUpdate = true; }
      // soleil (ombres qui suivent la voiture)
      // la carte d'ombres avance avec le décor par pas d'un texel entier : les bords des ombres ne scintillent plus en roulant
      panneauxLisibles(dtReel);
      sun.target.position.set(0, 0, -24).addScaledVector(OX, (P.s * OX.z) % TX).addScaledVector(OY, (P.s * OY.z) % TY); sun.position.copy(sun.target.position).add(SUN_D);
      // nous
      hood.position.set(P.x - 0.02, 0.3, -2.0); hood.visible = false;
      me.position.set(P.x, 0, 0.1); me.rotation.set(corps.tang, P.arc && P.arc.lance ? P.arc.cap : corps.cap, corps.roul); egoG.rotation.y = P.arc && P.arc.lance ? P.arc.cap : 0; me.visible = !dedans(camMode);
      me.userData.wheels.forEach(w => { w.rotation.x -= P.v * dt / 0.35; });
      const lit = lightsCfg.croisement || lightsCfg.route || lightsCfg.position;
      me.userData.tail.emissiveIntensity = (P.lastA < -1.5 || P.brake > 0 || lightsCfg.stop) ? 3.2 : lit ? 1.4 : 0.25;
      me.userData.head.emissiveIntensity = lightsCfg.route || lightsCfg.croisement ? 3 : lightsCfg.position ? 1.2 : 0.25;
      tLu = t; bat = Math.sin((t - clT0) * 8) >= 0;   // il s'allume tout de suite, puis bat 76 fois par minute
      orangeG.set((lightsCfg.detresse || lightsCfg.clignotant === 'g') && bat); orangeD.set((lightsCfg.detresse || lightsCfg.clignotant === 'd') && bat);
      fogR.emissiveIntensity = lightsCfg.brouillardAr ? 4 : 0;
      { const d = dedans(camMode); heads.forEach(({ position: q, target: c, userData: u }) => { const k = u.axe ?? 1; q.set(P.x + u.dx * k, u.haut || (d ? 1.0 : u.bas || 0.72), d ? 0.7 : u.haut ? -3 : -2.0); c.position.set(P.x + u.dx * 2 * k, 0, u.far || -28); }); }
      fogLamps.forEach(l => { l.position.set(P.x + l.userData.dx, dedans(camMode) ? 1.5 : 0.8, dedans(camMode) ? 1.2 : -2.1); l.target.position.set(P.x + l.userData.dx * 5, 0, -8); });
      // caméra
      const p = camFree ? camFree() : POSES.cockpit();
      if (camBlend < 1 && camFrom) { camT.pos.copy(camFrom.pos).lerp(p.pos, camBlend); camT.target.copy(camFrom.target).lerp(p.target, camBlend); camT.fov = lerp(camFrom.fov, p.fov, camBlend); }
      else { camT.pos.copy(p.pos); camT.target.copy(p.target); camT.fov = p.fov; }
      const cam = K.camera();
      const sway = dedans(camMode) ? Math.min(1, P.v / 20) * timeScale : 0;   // image figée : la caméra ne tremble plus
      shakeK *= Math.pow(0.02, dt);
      tmpA.set((Math.random() - 0.5) * shakeK * 0.12, Math.sin(t * 7.1) * 0.006 * sway + (Math.random() - 0.5) * shakeK * 0.1, 0);
      cam.position.copy(camT.pos).add(tmpA);
      tmpB.copy(camT.target);
      cam.lookAt(tmpB);
      if (camMode === 'cockpit') cam.rotateZ(Math.sin(t * 0.6) * 0.003 * sway);
      if (dedans(camMode)) { cam.rotateY(corps.cap * 0.45); cam.rotateX(corps.tang * 0.8); }
      K.setFov(camT.fov);
    }
  };
  cockpit = buildCockpit(K, () => s);
  load({ env: 'route', meteo: 'jour', kmh: 0 });
  Object.defineProperty(W, 'cockpit', { get: () => cockpit, configurable: true });
  W.prepEnv = prepEnv; W.reflets = k => { applyWeather('jour', cfg.env); return envFor(k); };
  return W;
}
