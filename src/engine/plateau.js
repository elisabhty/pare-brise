/* Pare-Brise — le plateau de Plot : un petit studio pastel où il se tient pendant les questions de cours, les résultats et les
   fêtes. Il lit la question avec l'élève, saute de joie quand c'est juste, encourage quand ça ne l'est pas. */
import * as THREE from 'three';
import { V, clamp, geo, mat, fusion } from './modeles.js';
import { creerPlot } from './plot3d.js';

const TONS = { calme: [0xF3F7FE, 0xD5E3FA], juste: [0xEFFBF3, 0xBFE9CF], faux: [0xFFF5EE, 0xFFDCC4], fete: [0xFFF8E6, 0xFFDDA1] };

export function buildPlateau(K) {
  const s = new THREE.Scene(), cHaut = new THREE.Color(TONS.calme[0]), cBas = new THREE.Color(TONS.calme[1]), bH = cHaut.clone(), bB = cBas.clone();
  const u = { h: { value: cHaut }, b: { value: cBas }, r: { value: new THREE.Vector4(0, 1, 1, 1) } };
  const fond = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ depthWrite: false, depthTest: false, toneMapped: false, uniforms: u, vertexShader: 'varying vec2 vU; void main(){ vU = uv; gl_Position = vec4(position.xy, 1.0, 1.0); }',
    fragmentShader: 'uniform vec3 h; uniform vec3 b; uniform vec4 r; varying vec2 vU; void main(){ float y = clamp((1.0 - vU.y - r.x) / r.y, 0.0, 1.0); vec2 d = vec2((vU.x - 0.5) * r.z, y - 0.62); vec3 c = mix(h, b, smoothstep(0.05, 1.0, y)); c = mix(c, vec3(1.0), 0.55 * smoothstep(0.62, 0.0, length(d))); gl_FragColor = linearToOutputTexel(vec4(c, 1.0)); }' }));
  fond.frustumCulled = false; fond.renderOrder = -10; s.add(fond);
  s.add(new THREE.HemisphereLight(0xFFFFFF, 0xD8D2E6, 1.7)); const k = new THREE.DirectionalLight(0xFFF2E0, 2.5); k.position.set(-2.6, 5, 4.4); s.add(k);
  const socle = new THREE.Mesh(geo('plSocle', () => fusion([[new THREE.LatheGeometry([[0.001, 0], [0.98, 0], [1.03, -0.02], [1.05, -0.06], [1.05, -0.13], [1.02, -0.16], [0.001, -0.16]].map(([x, y]) => new THREE.Vector2(x, y)), 72), 0xffffff], [new THREE.TorusGeometry(1.052, 0.012, 8, 90).rotateX(Math.PI / 2), 0x5AA0FF, [0, -0.1, 0]]])), mat('plSocleM', () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.4, side: THREE.DoubleSide })));
  s.add(socle);
  const plot = creerPlot(); s.add(plot.g);
  // confettis en volume : une seule géométrie instanciée, retombés ils disparaissent
  const NC = 90, cf = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.075, 0.12), new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 0.6 }), NC), P = [], o = new THREE.Object3D(), CO = [0x0A66FF, 0xFF7A1A, 0x22A862, 0xFFD23F, 0xE5484D, 0x7B52E0].map(c => new THREE.Color(c)); cf.frustumCulled = false; cf.visible = false;
  for (let i = 0; i < NC; i++) { P.push({ p: V(0, -9, 0), v: V(0, 0, 0), r: V(0, 0, 0), w: V(0, 0, 0) }); cf.setColorAt(i, CO[i % CO.length]); } s.add(cf);
  let vie = 0, zoom = 1, bz = 1;
  return {
    scene: s, plot, bloom: 0.2,
    ton(n) { const t = TONS[n] || TONS.calme; bH.set(t[0]); bB.set(t[1]); },
    cadre(z) { bz = z; },
    confettis() { vie = 3.2; cf.visible = true; P.forEach((q, i) => { const a = i / NC * 6.2832 * 3.7, f = 1.4 + Math.random() * 2.2; q.p.set((i % 2 ? 1 : -1) * 1.25, 0.2, -0.2); q.v.set((i % 2 ? -1 : 1) * (0.4 + Math.random() * 1.5), 3 + f, (Math.random() - 0.4) * 1.4); q.r.set(a, a * 1.3, a * 0.7); q.w.set(Math.random() * 9 - 4.5, Math.random() * 9 - 4.5, Math.random() * 9 - 4.5); }); },
    dessine(r, dt, t, W, H, region) {
      const C = K.camera(), e = 1 - Math.exp(-dt * 6); cHaut.lerp(bH, e); cBas.lerp(bB, e); zoom += (bz - zoom) * e; u.r.value.set(region.top, Math.max(0.05, region.height), Math.min(1.4, W / Math.max(1, region.height * H)) * 0.9, 1);
      if (vie > 0) { vie -= dt; P.forEach((q, i) => { q.v.y -= 5.2 * dt; q.v.multiplyScalar(1 - 1.1 * dt); q.v.x += Math.sin(t * 3 + i) * 0.5 * dt; q.p.addScaledVector(q.v, dt); q.r.addScaledVector(q.w, dt); o.position.copy(q.p); o.rotation.set(q.r.x, q.r.y, q.r.z); o.scale.setScalar(clamp(vie * 1.6, 0, 1)); o.updateMatrix(); cf.setMatrixAt(i, o.matrix); }); cf.instanceMatrix.needsUpdate = true; if (vie <= 0) cf.visible = false; }
      plot.update(dt, t); C.position.set(0, 1.28, 7.2); C.lookAt(0, 0.72, 0); K.setFov(17.5 / zoom, true); r.render(s, C);
    }
  };
}
