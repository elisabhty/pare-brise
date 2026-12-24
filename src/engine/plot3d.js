/* Pare-Brise — Plot, en vraie 3D.
   Le même personnage que sur ses images : un cône orange, bande blanche, grands yeux, gants blancs, baskets violettes.
   Il vit : il respire, cligne, suit du regard, salue, saute de joie, encaisse une erreur, réfléchit, montre, marche, conduit.
   creerPlot() renvoie { g, joue(geste), humeur(nom), regarde(x, y), marche(v), update(dt, t) } ; il mesure 1,3 unité, pieds en y = 0, face vers +z. */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { V, lerp, clamp, geo, mat, canvas, fusion, ombre } from './modeles.js';

const RB = (w, h, d, r = 0.05, s = 4) => new RoundedBoxGeometry(w, h, d, s, r);
const ORANGE = '#FF7A12', SOMBRE = 0x4A2F3B, BLANC = 0xFBF9FF, VIOLET = 0x7B52E0;
const PENTE = 0.405;                                   // inclinaison du visage (celle du cône)
const rayon = y => lerp(0.455, 0.15, clamp((y - 0.47) / 0.74, 0, 1));

function robe() {
  return mat('plotRobe', () => {
    const c = canvas(1024, 512, (x, w, h) => {
      const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#FF8A24'); g.addColorStop(0.55, ORANGE); g.addColorStop(1, '#F56C08'); x.fillStyle = g; x.fillRect(0, 0, w, h);
      // la bande du haut, puis celle du bas qui s'efface sous le visage (u = 0,5 devant)
      x.fillStyle = '#FBF8FF'; x.fillRect(0, h * 0.15, w, h * 0.2);
      x.beginPath(); x.moveTo(0, h); x.lineTo(w, h); for (let i = 64; i >= 0; i--) { const u = i / 64, d = Math.abs(u - 0.5) * 2, k = Math.pow(clamp(d / 0.55, 0, 1), 1.6); x.lineTo(u * w, h * (1.0 - 0.17 * k)); } x.closePath(); x.fill();
      x.fillStyle = 'rgba(190,90,20,.18)'; x.fillRect(0, h * 0.15 - 3, w, 3); x.fillRect(0, h * 0.35, w, 3);
    });
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.wrapS = THREE.RepeatWrapping;
    return new THREE.MeshStandardMaterial({ map: t, roughness: 0.42, metalness: 0 });
  });
}
const mate = () => mat('plotM', () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.62 }));
const luisant = () => mat('plotL', () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.16 }));
const mesh = (g, m) => { const q = new THREE.Mesh(g, m); q.castShadow = true; q.receiveShadow = false; return q; };

const HUM = {   // [ouverture des yeux, sourcils (hauteur, angle), bouche (courbure), bouche ouverte, yeux rieurs]
  neutre: { oeil: 1, sy: 0, sa: 0, b: 1, o: 0, r: 0 }, joie: { oeil: 1, sy: 0.03, sa: 0.12, b: 1, o: 1, r: 1 }, content: { oeil: 1, sy: 0.02, sa: 0.08, b: 1, o: 1, r: 0 },
  triste: { oeil: 0.86, sy: 0.012, sa: 0.4, b: -0.8, o: 0, r: 0 }, pense: { oeil: 0.9, sy: 0.02, sa: 0.18, b: 0.25, o: 0, r: 0 }, surpris: { oeil: 1.12, sy: 0.055, sa: 0, b: 0.3, o: 0.6, r: 0 }, dort: { oeil: 0.04, sy: -0.01, sa: 0, b: 0.5, o: 0, r: 0 }
};

export function creerPlot({ ombrePortee = true } = {}) {
  const g = new THREE.Group(), saut = new THREE.Group(), corps = new THREE.Group(); g.add(saut); saut.add(corps);
  if (ombrePortee) { const o = ombre(1.25, 1.05, 0.012); o.userData.ombre = true; g.add(o); }
  /* le cône : base arrondie, flancs droits, sommet bombé */
  corps.add(mesh(geo('plotCone', () => {
    const pr = []; for (let i = 0; i <= 26; i++) { const y = lerp(0.47, 1.2, i / 26); pr.push([rayon(y) + 0.012 * Math.sin(Math.PI * i / 26), y]); } for (let i = 1; i <= 8; i++) { const a = i / 8 * Math.PI / 2; pr.push([0.153 * Math.cos(a), 1.2 + 0.075 * Math.sin(a)]); }
    const l = new THREE.LatheGeometry(pr.map(([x, y]) => new THREE.Vector2(Math.max(0.0005, x), y)), 72, -Math.PI); const u = l.attributes.uv, p = l.attributes.position; for (let i = 0; i < u.count; i++) u.setY(i, clamp((p.getY(i) - 0.5) / 0.775, 0, 1)); return l;
  }), robe()));
  corps.add(mesh(geo('plotSocle', () => fusion([[new THREE.LatheGeometry([[0.0005, 0.36], [0.44, 0.36], [0.485, 0.372], [0.505, 0.405], [0.505, 0.45], [0.487, 0.482], [0.44, 0.497], [0.0005, 0.497]].map(([x, y]) => new THREE.Vector2(x, y)), 72), 0xFF7A12]])), mate()));

  /* le visage, posé sur la pente du cône */
  const face = new THREE.Group(); face.position.set(0, 0.795, rayon(0.795) + 0.008); face.rotation.x = -PENTE; corps.add(face);
  const yeux = [-1, 1].map(k => {
    const o = new THREE.Group(); o.position.set(k * 0.116, 0.052, -0.02); o.rotation.y = k * 0.33; face.add(o);
    const ouvert = new THREE.Group(); o.add(ouvert);
    ouvert.add(mesh(geo('plotOeilC', () => fusion([[new THREE.SphereGeometry(0.1, 26, 18).scale(0.98, 1.16, 0.34), 0x2A1A18, [0, 0.004, -0.007]]])), mate()));
    ouvert.add(mesh(geo('plotOeil', () => fusion([[new THREE.SphereGeometry(0.094, 28, 20).scale(0.98, 1.16, 0.4), 0xFFFFFF]])), luisant()));
    const iris = mesh(geo('plotIris', () => fusion([[new THREE.SphereGeometry(0.057, 24, 16).scale(1, 1.14, 0.34), 0x6B3A1E], [new THREE.SphereGeometry(0.043, 22, 14).scale(1, 1.14, 0.36), 0x140C0A, [0, 0, 0.0075]], [new THREE.SphereGeometry(0.0145, 12, 10), 0xFFFFFF, [0.016, 0.026, 0.018]], [new THREE.SphereGeometry(0.007, 8, 6), 0xFFFFFF, [-0.015, -0.021, 0.018]]])), luisant()); iris.position.set(-k * 0.012, -0.004, 0.0265); ouvert.add(iris);
    // yeux rieurs : un simple arc
    const rieur = mesh(geo('plotRieur', () => fusion([[new THREE.TorusGeometry(0.066, 0.0125, 10, 26, Math.PI * 0.86).rotateZ(Math.PI * 0.07), 0x2A1A18]])), mate()); rieur.position.set(0, -0.032, 0.012); rieur.visible = false; o.add(rieur);
    const s = new THREE.Group(); s.position.set(k * 0.004, 0.158, 0.006); o.add(s); s.add(mesh(geo('plotSourcil' + k, () => fusion([[new THREE.TorusGeometry(0.095, 0.0165, 10, 22, Math.PI * 0.42).rotateZ(Math.PI * 0.29).translate(0, -0.095, 0), 0x3A211C, [0, 0, 0], [0, 0, k * -0.1], [1, 1, 0.75]]])), mate()));
    return { o, ouvert, iris, rieur, s, k };
  });
  const bouche = new THREE.Group(); bouche.position.set(0, -0.108, 0.006); face.add(bouche);
  const trait = mesh(geo('plotSourire', () => fusion([[new THREE.TorusGeometry(0.085, 0.0098, 9, 30, Math.PI * 0.62).rotateZ(Math.PI * 1.19).translate(0, 0.07, 0), 0x2A1210]])), mate()); bouche.add(trait);
  const gueule = new THREE.Group(); bouche.add(gueule); gueule.position.y = 0.022;
  gueule.add(mesh(geo('plotGueule', () => { const s = new THREE.Shape(); s.moveTo(-0.078, 0.014); s.quadraticCurveTo(0, -0.004, 0.078, 0.014); s.bezierCurveTo(0.074, -0.062, 0.036, -0.088, 0, -0.088); s.bezierCurveTo(-0.036, -0.088, -0.074, -0.062, -0.078, 0.014); const l = new THREE.Shape(); l.absellipse(0, -0.072, 0.04, 0.024, 0, Math.PI * 2); return fusion([[new THREE.ExtrudeGeometry(s, { depth: 0.006, bevelEnabled: true, bevelSize: 0.006, bevelThickness: 0.004, bevelSegments: 2, curveSegments: 14 }), 0x5C1414, [0, 0, -0.006]], [new THREE.ShapeGeometry(l, 16), 0xFF7A7A, [0, 0.006, 0.0055]]]); }), mate()));
  // joues
  face.add(mesh(geo('plotJoues', () => fusion([-1, 1].map(k => [new THREE.SphereGeometry(0.036, 16, 10).scale(1.15, 0.7, 0.14), 0xFF9C5E, [k * 0.19, -0.065, -0.052], [0, k * 0.62, 0]]))), mate()));

  /* bras : épaule → coude → gant */
  const bras = [-1, 1].map(k => {
    const ep = new THREE.Group(); ep.position.set(k * 0.415, 0.6, 0.02); corps.add(ep);
    ep.add(mesh(geo('plotBras', () => fusion([[new THREE.CapsuleGeometry(0.052, 0.13, 8, 18), SOMBRE, [0, -0.078, 0]]])), mate()));
    const co = new THREE.Group(); co.position.y = -0.155; ep.add(co); co.add(mesh(G_AV(), mate()));
    const main = new THREE.Group(); main.position.y = -0.165; co.add(main);
    main.add(mesh(geo('plotGant' + k, () => fusion([[new THREE.TorusGeometry(0.058, 0.026, 12, 26).rotateX(Math.PI / 2), BLANC, [0, 0.012, 0]], [new THREE.SphereGeometry(0.082, 24, 18).scale(0.92, 1.0, 0.86), BLANC, [0, -0.07, 0]],
      ...[-0.036, 0, 0.036].map(z => [new THREE.CapsuleGeometry(0.0265, 0.036, 6, 12), BLANC, [k * -0.012, -0.142, z], [0, 0, k * 0.16]])])), mate()));
    const pouce = new THREE.Group(); pouce.position.set(k * -0.04, -0.06, 0.05); main.add(pouce); pouce.add(mesh(geo('plotPouce', () => fusion([[new THREE.CapsuleGeometry(0.028, 0.045, 6, 12), BLANC, [0, -0.03, 0]]])), mate())); pouce.rotation.set(-0.6, 0, k * -0.5);
    return { k, ep, co, main, pouce };
  });
  /* jambes et baskets */
  const jambes = [-1, 1].map(k => {
    const h = new THREE.Group(); h.position.set(k * 0.168, 0.38, 0); saut.add(h);
    h.add(mesh(geo('plotJambe', () => fusion([[new THREE.CapsuleGeometry(0.058, 0.14, 8, 18), SOMBRE, [0, -0.1, 0]]])), mate()));
    const p = new THREE.Group(); p.position.y = -0.225; h.add(p);
    p.add(mesh(geo('plotBasket', () => fusion([[semelle(0.105, 0.05, 0.36), 0xF7F5FF, [0, -0.152, 0.045]], [semelle(0.099, 0.014, 0.35), 0xCFC6EE, [0, -0.104, 0.045]], [new THREE.SphereGeometry(0.1, 26, 18).scale(1.03, 0.72, 1.06), 0xF7F5FF, [0, -0.082, 0.12]], [new THREE.SphereGeometry(0.1, 26, 18).scale(0.98, 1.02, 1.28), VIOLET, [0, -0.062, -0.005]],
      [new THREE.TorusGeometry(0.066, 0.029, 12, 28).rotateX(Math.PI / 2 + 0.12), 0xF7F5FF, [0, 0.036, -0.022]], ...[0, 1, 2].map(i => [new THREE.CapsuleGeometry(0.0125, 0.085 - i * 0.006, 5, 10).rotateZ(Math.PI / 2), 0xFFFFFF, [0, 0.022 - i * 0.026, 0.092 + i * 0.026], [0.6, 0, 0]])])), mate()));
    return { k, h, p };
  });

  /* ---------- vie ---------- */
  const E = { hum: { ...HUM.neutre }, but: HUM.neutre, cl: 0, pro: 2.2, rx: 0, ry: 0, bx: 0, by: 0, auto: 1.5, geste: null, tg: 0, v: 0, ph: 0, conduit: false, repos: false, base: 'neutre' };
  const POSE0 = () => ({ y: 0, sx: 1, sy: 1, rz: 0, rx: 0, ry: 0, e: [[0.06, 0, -0.42], [0.06, 0, 0.42]], c: [[-0.25, 0, 0.12], [-0.25, 0, -0.12]], m: [[0, 0, 0], [0, 0, 0]], p: [0, 0], j: [0, 0] });   // e : épaules, c : coudes, m : mains, p : pouces levés, j : jambes
  const P = POSE0();
  const pic = (t, a, b) => Math.sin(clamp((t - a) / (b - a), 0, 1) * Math.PI), dans = (t, a, b) => { const u = clamp((t - a) / (b - a), 0, 1); return u * u * (3 - 2 * u); };
  /* chaque geste : durée, humeur, et ce qu'il fait à la pose (t en secondes) */
  const GESTES = {
    coucou: { d: 2.1, hum: 'content', f(o, t) { const k = dans(t, 0, 0.28) * (1 - dans(t, 1.75, 2.1)), s = Math.sin(t * 13) * 0.36; o.e[1] = [0.1, 0, lerp(0.42, 2.45, k)]; o.c[1] = [-0.25 * (1 - k), 0, lerp(-0.12, 0.35 + s, k)]; o.rz = -0.07 * k; o.y = 0.03 * pic(t, 0, 0.35); } },
    joie: { d: 1.5, hum: 'joie', f(o, t) { const n = t < 0.75 ? t / 0.75 : (t - 0.75) / 0.75, h = Math.max(0, Math.sin(clamp((n - 0.18) / 0.64, 0, 1) * Math.PI)), acc = pic(n, 0, 0.2) + pic(n, 0.8, 1); o.y = 0.4 * h * (t < 0.75 ? 1 : 0.72); o.sy = 1 - 0.14 * acc + 0.07 * h; o.sx = 1 + 0.1 * acc - 0.04 * h; const k = dans(t, 0, 0.2) * (1 - dans(t, 1.25, 1.5)); for (const i of [0, 1]) { const q = i ? 1 : -1; o.e[i] = [0, 0, lerp(q * 0.42, q * (2.55 + 0.2 * Math.sin(t * 16)), k)]; o.c[i] = [0, 0, q * 0.2 * k]; o.j[i] = h * 0.55 * (i ? 1 : -0.6); } o.ry = (t < 0.75 ? 0 : Math.sin(n * Math.PI) * 0.35); } },
    pouce: { d: 2.0, hum: 'content', f(o, t) { const k = dans(t, 0, 0.26) * (1 - dans(t, 1.65, 2.0)), r = pic(t, 0.2, 0.5) * 0.12; o.e[1] = [lerp(0.06, -1.15 - r, k), 0, lerp(0.42, 0.34, k)]; o.c[1] = [lerp(-0.25, -0.95, k), 0, lerp(-0.12, -0.2, k)]; o.m[1] = [0, lerp(0, 0.3, k), 0]; o.p[1] = k; o.rz = -0.1 * k; } },
    decu: { d: 1.9, hum: 'triste', f(o, t) { const k = dans(t, 0, 0.3) * (1 - dans(t, 1.5, 1.9)); o.ry = Math.sin(t * 9) * 0.2 * k * (1 - dans(t, 0.7, 1.2)); o.sy = 1 - 0.07 * k; o.sx = 1 + 0.035 * k; o.rx = 0.12 * k; for (const i of [0, 1]) o.e[i] = [0.16 * k, 0, (i ? 1 : -1) * lerp(0.42, 0.2, k)]; } },
    pense: { d: 3.2, hum: 'pense', f(o, t) { const k = dans(t, 0, 0.35) * (1 - dans(t, 2.8, 3.2)); o.e[1] = [lerp(0.06, -1.2, k), 0, lerp(0.42, -0.1, k)]; o.c[1] = [lerp(-0.25, -1.5, k), 0, lerp(-0.12, -0.45, k)]; o.e[0] = [lerp(0.06, -0.5, k), 0, lerp(-0.42, -0.1, k)]; o.c[0] = [lerp(-0.25, -1.3, k), 0, lerp(0.12, 0.9, k)]; o.rz = (0.07 + 0.015 * Math.sin(t * 3)) * k; } },
    montre: { d: 2.4, hum: 'content', f(o, t) { const k = dans(t, 0, 0.3) * (1 - dans(t, 2.05, 2.4)), r = Math.sin(t * 7) * 0.06 * k; o.e[1] = [lerp(0.06, -0.5, k), 0, lerp(0.42, 1.55 + r, k)]; o.c[1] = [lerp(-0.25, 0, k), 0, lerp(-0.12, 0.1, k)]; o.ry = 0.2 * k; o.rz = -0.05 * k; } },
    // devant un tableau à sa droite (à gauche de l'image)
    tableau: { d: 2.4, hum: 'content', f(o, t) { const k = dans(t, 0, 0.3) * (1 - dans(t, 2.05, 2.4)), r = Math.sin(t * 7) * 0.06 * k; o.e[0] = [lerp(0.06, -0.5, k), 0, lerp(-0.42, -1.55 - r, k)]; o.c[0] = [lerp(-0.25, 0, k), 0, lerp(0.12, -0.1, k)]; o.ry = -0.2 * k; o.rz = 0.05 * k; } },
    // la double commande : il écrase la pédale, une main en avant, et le corps suit le coup de frein
    freine: { d: 1.5, hum: 'surpris', f(o, t) { const k = dans(t, 0, 0.16) * (1 - dans(t, 1.05, 1.5)), c = pic(t, 0.12, 0.6); o.rx = 0.2 * c; o.y = -0.02 * k; o.sy = 1 - 0.06 * c; o.sx = 1 + 0.03 * c; o.e[0] = [lerp(0.06, -0.35, k), 0, lerp(-0.42, -1.75, k)]; o.c[0] = [lerp(-0.25, 0, k), 0, lerp(0.12, -0.5, k)]; o.e[1] = [lerp(0.06, -0.5, k), 0, lerp(0.42, 0.6, k)]; } },
    surprise: { d: 1.0, hum: 'surpris', f(o, t) { const h = pic(t, 0.05, 0.42); o.y = 0.16 * h; o.sy = 1 + 0.08 * h - 0.09 * pic(t, 0.42, 0.7); const k = pic(t, 0, 0.9); for (const i of [0, 1]) o.e[i] = [0, 0, (i ? 1 : -1) * lerp(0.42, 1.3, k)]; } }
  };
  const A = {
    g, corps, face, etat: E,
    joue(n) { if (!GESTES[n]) return 0; E.geste = GESTES[n]; E.tg = 0; E.but = HUM[GESTES[n].hum]; return GESTES[n].d; },
    humeur(n) { E.base = n; if (!E.geste) E.but = HUM[n] || HUM.neutre; },
    regarde(x, y, auto = false) { E.bx = clamp(x, -1, 1); E.by = clamp(y, -1, 1); E.auto = auto ? 0 : 3; },
    marche(v) { E.v = v; },
    conduit(on) { E.conduit = on; jambes.forEach(j => { j.h.visible = !on; }); },
    /* la journée est faite : bras derrière la tête, il profite */
    repos(on) { E.repos = on; },
    get occupe() { return !!E.geste; },
    update(dt, t) {
      dt = Math.min(dt, 0.06); const H = E.hum, B = E.but, kh = 1 - Math.exp(-dt * 14); for (const q in H) H[q] += (B[q] - H[q]) * kh;
      // clignements, regard qui se promène
      E.pro -= dt; if (E.pro < 0) { E.cl = 0.16; E.pro = 1.8 + Math.random() * 3.4; } if (E.cl > 0) E.cl -= dt;
      E.auto -= dt; if (E.auto < 0) { E.auto = 1.6 + Math.random() * 2.6; if (Math.random() < 0.55) { E.bx = (Math.random() - 0.5) * 1.1; E.by = (Math.random() - 0.4) * 0.6; } else E.bx = E.by = 0; }
      const kr = 1 - Math.exp(-dt * 12); E.rx += (E.bx - E.rx) * kr; E.ry += (E.by - E.ry) * kr;
      const clig = E.cl > 0 ? Math.abs(E.cl - 0.08) / 0.08 : 1, rit = H.r > 0.5;
      yeux.forEach(y => { y.ouvert.visible = !rit; y.rieur.visible = rit; y.ouvert.scale.y = Math.max(0.05, H.oeil * Math.min(1, clig)); y.iris.position.x = -y.k * 0.012 + E.rx * 0.03; y.iris.position.y = -0.004 + E.ry * 0.032; y.s.position.y = 0.158 + H.sy + (1 - Math.min(1, clig)) * -0.012; y.s.rotation.z = -y.k * H.sa; });
      gueule.scale.set(1, Math.max(0.001, H.o), 1); gueule.visible = H.o > 0.04; trait.visible = H.o < 0.5; trait.scale.y = Math.abs(H.b) < 0.08 ? 0.08 : H.b;
      // pose de repos : il respire, il balance
      const o = POSE0(), r = Math.sin(t * 2.1); o.sy = 1 + 0.012 * r; o.sx = 1 - 0.007 * r; o.rz = 0.018 * Math.sin(t * 0.9); o.e[0][2] -= 0.03 * r; o.e[1][2] += 0.03 * r;
      if (E.v > 0.01) { E.ph += dt * E.v * 7; const s = Math.sin(E.ph); o.j = [s * 0.7, -s * 0.7]; o.e[0][0] = -s * 0.6; o.e[1][0] = s * 0.6; o.y = Math.abs(Math.cos(E.ph)) * 0.05; o.rz = s * 0.06; }
      if (E.conduit) { o.y = 0; for (const i of [0, 1]) { o.e[i] = [-1.0, 0, (i ? 1 : -1) * 0.12]; o.c[i] = [-0.35, 0, (i ? -1 : 1) * 0.22]; } }
      E.kr = (E.kr || 0) + ((E.repos ? 1 : 0) - (E.kr || 0)) * (1 - Math.exp(-dt * 5)); if (E.kr > 0.01) { const k = E.kr; o.rx = lerp(o.rx, -0.1, k); for (const i of [0, 1]) { const q = i ? 1 : -1; o.e[i] = o.e[i].map((v, n) => lerp(v, [0.35, 0, q * 2.15][n], k)); o.c[i] = o.c[i].map((v, n) => lerp(v, [0.2, 0, q * 1.75][n], k)); } }
      if (E.geste) { E.tg += dt; E.geste.f(o, E.tg); if (E.tg > E.geste.d - 0.3) E.but = HUM[E.base]; if (E.tg >= E.geste.d) E.geste = null; }
      saut.position.y = o.y; corps.scale.set(o.sx, o.sy, o.sx); corps.rotation.set(o.rx, o.ry + E.rx * 0.16, o.rz); corps.position.y = 0.36 * (1 - o.sy);
      bras.forEach((b, i) => { b.ep.rotation.set(...o.e[i]); b.co.rotation.set(...o.c[i]); b.main.rotation.set(...o.m[i]); const q = o.p[i]; b.pouce.rotation.set(lerp(-0.6, 0, q), 0, lerp(b.k * -0.5, 0, q)); b.pouce.position.set(lerp(b.k * -0.04, 0, q), lerp(-0.06, -0.1, q), lerp(0.05, 0.075, q)); if (q > 0.01) b.pouce.rotation.x = lerp(-0.6, -Math.PI / 2 + 0.1, q); });
      jambes.forEach((j, i) => { j.h.rotation.x = o.j[i]; });
      const om = g.children.find(c => c.userData.ombre); if (om) { const k = 1 / (1 + o.y * 1.6); om.scale.set(1.25 * k, 1, 1.05 * k); }
      return P;
    }
  };
  return A;
}
/* semelle : un rectangle arrondi vu de dessus */
function semelle(r, h, L) { const s = new THREE.Shape(), z = L / 2 - r; s.moveTo(r, -z); s.lineTo(r, z); s.absarc(0, z, r, 0, Math.PI, false); s.lineTo(-r, -z); s.absarc(0, -z, r, Math.PI, Math.PI * 2, false); const b = 0.012; return new THREE.ExtrudeGeometry(s, { depth: Math.max(0.002, h - 2 * b), bevelEnabled: true, bevelSize: b, bevelThickness: b, bevelOffset: -b, bevelSegments: 3, curveSegments: 14 }).rotateX(-Math.PI / 2).translate(0, b, 0); }
const G_AV = () => geo('plotAvBras', () => fusion([[new THREE.CapsuleGeometry(0.05, 0.12, 8, 18), SOMBRE, [0, -0.074, 0]]]));
