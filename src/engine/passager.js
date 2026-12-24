/* Pare-Brise — Plot à la place du passager, avec la double commande du moniteur. Il se penche dans l'image par la droite, freine, te regarde,
   puis ressort. Il est dessiné par-dessus la route, dans la fenêtre au-dessus de la planche : la caméra de la scène ne bouge pas. */
import * as THREE from 'three';
import { clamp, lerp } from './modeles.js';
import { creerPlot } from './plot3d.js';

const doux = k => 1 - Math.pow(1 - clamp(k, 0, 1), 3), gliss = k => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };
export function creerPassager(reflets) {
  const s = new THREE.Scene(), cam = new THREE.OrthographicCamera(0, 1, 1, 0, -40, 40), plot = creerPlot({ ombrePortee: false }), g = new THREE.Group();
  s.environment = reflets; s.environmentIntensity = 0.55; s.add(new THREE.HemisphereLight(0xFFFFFF, 0xD8D2E6, 1.7)); { const k = new THREE.DirectionalLight(0xFFF2E0, 2.5); k.position.set(-2.6, 5, 4.4); s.add(k); }
  g.add(plot.g); s.add(g);
  let la = 0, but = 0, ms = 320, face = 0;
  return {
    get present() { return la > 0.001 || but > 0; },
    entre(d = 320) { but = 1; ms = d; face = 0; plot.humeur('surpris'); plot.regarde(-0.9, 0); },
    freine() { plot.joue('freine'); },
    regarde(moi = true) { face = moi ? 1 : 0; plot.humeur('content'); plot.regarde(moi ? 0 : -0.9, 0); },
    /* il s'installe à côté de nous et salue */
    arrive() { but = 1; ms = 520; face = 1; plot.humeur('content'); plot.regarde(0, 0); setTimeout(() => plot.joue('coucou'), 420); },
    content(geste) { plot.humeur('content'); plot.joue(geste); },
    sort(d = 400) { but = 0; ms = d; },
    net() { la = but = 0; },
    /* region : la fenêtre utile (haut et hauteur, en parts de l'écran) */
    dessine(r, dt, t, W, H, region) {
      if (la === but && !la) return; la = but > la ? Math.min(1, la + dt * 1000 / ms) : Math.max(0, la - dt * 1000 / ms); if (la <= 0) return;
      const rH = region.height * H, bas = H - (region.top + region.height) * H, k = Math.min(rH * 0.5, W * 0.56) / 1.3, e = but ? doux(la) : gliss(la), tour = plot.tour = lerp(plot.tour || 0, face, 1 - Math.exp(-dt * 7));
      // debout au bord droit, à moitié dans l'image, penché vers le milieu ; de trois quarts vers la route, puis de face
      cam.left = 0; cam.right = W; cam.top = H; cam.bottom = 0; cam.near = -W; cam.far = W; cam.updateProjectionMatrix();
      g.scale.setScalar(k); g.position.set(lerp(W + k * 0.75, W - k * 0.36, e), bas - k * 0.4, 0); g.rotation.set(0.06, 0, lerp(-0.1, 0.2, e)); plot.g.rotation.y = lerp(-0.85, -0.28, tour); plot.update(dt, t);
      const ac = r.autoClear; r.autoClear = false; r.clearDepth(); r.render(s, cam); r.autoClear = ac;
    }
  };
}
