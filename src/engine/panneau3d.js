/* Un vrai panneau : une tôle découpée à sa forme, au bord plié, avec son dos en métal, ses rails, ses colliers et son mât galvanisé.
   La face porte le dessin officiel, net à toute distance ; les bords sont de la géométrie (lissés par l'écran), plus une image découpée. */
import * as THREE from 'three';
import { fusion } from './modeles.js';

const cache = new Map();
/* le contour arrondi : chaque sommet du polygone devient un arc de rayon r (repère -0,5 … 0,5, y vers le haut, sens direct) */
function contour({ p, r }) {
  if (!p) return Array.from({ length: 72 }, (_, i) => { const a = i / 72 * Math.PI * 2; return new THREE.Vector2(Math.cos(a) * r / 100, Math.sin(a) * r / 100); });
  let P = p.map(([x, y]) => new THREE.Vector2((x - 50) / 100, (50 - y) / 100)); if (THREE.ShapeUtils.area(P) < 0) P = P.reverse();
  const R = r / 100, out = [], n = P.length;
  P.forEach((v, i) => {
    const d0 = v.clone().sub(P[(i + n - 1) % n]), d1 = P[(i + 1) % n].clone().sub(v), a0 = Math.atan2(-d0.x, d0.y); let a1 = Math.atan2(-d1.x, d1.y); if (a1 < a0) a1 += Math.PI * 2;
    const pas = Math.max(2, Math.ceil((a1 - a0) / 0.16)); for (let k = 0; k <= pas; k++) { const a = a0 + (a1 - a0) * k / pas; out.push(new THREE.Vector2(v.x + Math.cos(a) * R, v.y + Math.sin(a) * R)); }
  });
  return out;
}
const largeur = (C, y) => { let a = 0, b = 0; C.forEach((v, i) => { const w = C[(i + 1) % C.length]; if ((v.y - y) * (w.y - y) <= 0 && v.y !== w.y) { const x = v.x + (w.x - v.x) * (y - v.y) / (w.y - v.y); a = Math.min(a, x); b = Math.max(b, x); } }); return b - a; };
const AVANT = 0.013, ARRIERE = -0.02;

export function plaque(nom, def) {
  if (cache.has(nom)) return cache.get(nom);
  const C = contour(def), n = C.length;
  // la face : le dessin y est posé tel quel (le carré de 100 du SVG = 1 unité)
  const face = new THREE.ShapeGeometry(new THREE.Shape(C)), P = face.attributes.position, U = face.attributes.uv;
  for (let i = 0; i < P.count; i++) { U.setXY(i, P.getX(i) + 0.5, P.getY(i) + 0.5); P.setZ(i, AVANT); }
  // la tranche (tôle pliée vers l'arrière) et le dos, en retrait
  const pos = [], nor = [], idx = [];
  C.forEach((v, i) => { const w = C[(i + 1) % n], u = C[(i + n - 1) % n], nx = w.y - u.y, ny = -(w.x - u.x), l = Math.hypot(nx, ny) || 1; pos.push(v.x, v.y, AVANT, v.x, v.y, ARRIERE); nor.push(nx / l, ny / l, 0, nx / l, ny / l, 0); });
  for (let i = 0; i < n; i++) { const a = i * 2, b = ((i + 1) % n) * 2; idx.push(a, a + 1, b, b, a + 1, b + 1); }
  const bord = new THREE.BufferGeometry(); bord.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); bord.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); bord.setIndex(idx);
  bord.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(n * 4), 2));
  const dos = new THREE.ShapeGeometry(new THREE.Shape(C)); dos.rotateY(Math.PI); dos.translate(0, 0, -0.004); const dp = dos.attributes.position; for (let i = 0; i < dp.count; i++) dp.setX(i, dp.getX(i) * 0.985);
  const ys = C.map(v => v.y), hy = Math.max(...ys), by = Math.min(...ys), pieces = [[bord, 0xE9ECF0], [dos, 0x9AA3AF]];
  for (const f of [0.26, 0.74]) { const y = by + (hy - by) * f, w = Math.max(0.12, largeur(C, y) * 0.86);
    pieces.push([new THREE.BoxGeometry(w, 0.034, 0.024), 0xB8C0CB, [0, y, -0.026]], [new THREE.BoxGeometry(0.13, 0.05, 0.03), 0x8C95A2, [0, y, -0.052]]); }
  const corps = fusion(pieces); face.userData.partage = corps.userData.partage = true;
  const r = { face, corps }; cache.set(nom, r); return r;
}
let mats = null;
export const corpsMat = () => mats || (mats = Object.assign(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.42, metalness: 0.35, envMapIntensity: 0.9 }), { userData: { partage: true } }));
/* la face ne dépend pas de l'éclairage (film rétroréfléchissant : couleurs franches de jour comme de nuit) et reste nette de loin :
   la carte de détail est lue un demi-niveau plus fin que la normale */
export function faceMat(clarte) {
  const m = new THREE.MeshBasicMaterial({ toneMapped: false, color: new THREE.Color(1, 1, 1).multiplyScalar(clarte) });
  m.onBeforeCompile = sh => { sh.fragmentShader = sh.fragmentShader.replace('#include <map_fragment>', '#ifdef USE_MAP\n  diffuseColor *= texture2D( map, vMapUv, -0.6 );\n#endif'); };
  m.customProgramCacheKey = () => 'panneau-net';
  return m;
}
export const matGeo = () => cache.get('*mat') || (cache.set('*mat', Object.assign(fusion([[new THREE.CylinderGeometry(0.038, 0.038, 1, 14), 0xA4ACB7]]), { userData: { partage: true } })), cache.get('*mat'));
