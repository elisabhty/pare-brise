/* Pare-Brise — ce que le corps sent en voiture, sans une seule image : l'avant qui plonge au freinage et qui se lève quand l'embrayage
   mord, le petit salut à l'arrêt, le roulis, la tête qui part vers l'avant, le tremblement juste avant de caler. Et ce que la main sent.
   Module pur, testé seul (tests/ressenti.test.mjs). La 3D (piste.js) montre le premier, les vibrations (vibre.js) jouent le second. */
import { courbure } from './conduite-core.js';

const cl = (v, a, b) => Math.max(a, Math.min(b, v)), sat = (x, m) => m * Math.tanh(x / m), dx = (v, a, b) => { const t = cl((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
/* un ressort amorti : fréquence (Hz), amortissement (1 : sans rebond) */
const ressort = (f, z) => { const w = 2 * Math.PI * f; return { x: 0, v: 0, pas(but, h) { this.v += (w * w * (but - this.x) - 2 * z * w * this.v) * h; this.x += this.v * h; }, net() { this.x = this.v = 0; } }; };

/* ce que le moteur tire et qui soulève l'avant ; en boîte auto, le convertisseur glisse en douceur : on le sent bien moins */
export const tire = V => (V.pousse || 0) * (V.mode === 'auto' ? 0.3 : 1);

/* les masses de la voiture et de la tête. Angles en radians, distances en mètres.
   tg : tangage (positif, l'avant se lève) ; ro : roulis (positif, penchée à gauche) ; po : la caisse monte ou descend ;
   tete : la tête, vers l'arrière ; cote : la tête, vers la droite ; suit : la caméra derrière la voiture, distancée ou rattrapée ; allure : 0 à 1, la sensation de vitesse */
export function corps() {
  const tg = ressort(1.55, 0.36), ro = ressort(1.35, 0.42), po = ressort(2.1, 0.3), te = ressort(1.9, 0.5), co = ressort(1.6, 0.6), su = ressort(0.55, 1); let v0 = null, a = 0, ph = 0, d = 0, al = 0, secousse = 0;
  return {
    a: 0, lat: 0, tremble: 0, tg: 0, ro: 0, po: 0, tete: 0, cote: 0, suit: 0, allure: 0,
    /* e : { v (m/s, négatif en marche arrière), vol, pousse (N : ce que le moteur tire), w (rad/s), prise (0 à 1), cale } */
    pas(dt, e) {
      if (!(dt > 0)) return this; const v = e.v || 0; if (v0 === null) v0 = v; const brut = cl((v - v0) / dt, -11, 7); v0 = v;
      const n = Math.max(1, Math.ceil(dt / 0.004)), h = dt / n, lat = v * v * courbure(e.vol || 0), tenue = 1 - Math.min(1, Math.abs(v) / 0.6), F = sat((e.pousse || 0) / 1150, 2.2), w = e.w || 0;
      // juste avant de caler, l'embrayage prend et le moteur n'y arrive plus : toute la voiture tremble
      const fr = e.cale || !e.prise ? 0 : dx(w, 80, 52) * dx(e.prise, 0.18, 0.5); this.tremble += (fr - this.tremble) * Math.min(1, dt * 14);
      for (let i = 0; i < n; i++) {
        a += (brut - a) * Math.min(1, h * 22); ph += h * 2 * Math.PI * 8.5; secousse *= Math.exp(-h * 7); d += Math.abs(v) * h;
        const T = this.tremble * Math.sin(ph), S = secousse * Math.sin(ph * 0.8);
        tg.pas(sat(0.0098 * a + tenue * 0.017 * F, 0.05) + 0.02 * T + 0.05 * S, h); ro.pas(sat(-0.02 * lat, 0.05), h); te.pas(sat(0.0062 * a, 0.045) + 0.012 * T + 0.03 * S, h); co.pas(sat(0.012 * lat, 0.05), h); su.pas(sat(0.17 * a, 0.62), h);
        // la route : un grain régulier, qui dépend des mètres parcourus
        const k = Math.min(1, Math.abs(v) / 9); po.pas(k * (0.0045 * Math.sin(d * 1.9) + 0.003 * Math.sin(d * 4.7 + 1) + 0.0022 * Math.sin(d * 0.63 + 2)), h);
      }
      al += (dx(Math.abs(v), 1, 16) - al) * (1 - Math.exp(-dt * 1.8)); Object.assign(this, { a, lat, tg: tg.x, ro: ro.x, po: po.x, tete: te.x, cote: co.x, suit: su.x, allure: al }); return this;
    },
    /* un choc : le moteur cale, une roue touche le trottoir, Plot écrase le frein */
    coup(k, f = 1) { if (k === 'cale') { secousse = 1 * f; } else if (k === 'trottoir') { po.v += 0.32 * f; ro.v -= 0.3 * f; tg.v += 0.18 * f; } else { tg.v -= 0.22 * f; te.v -= 0.35 * f; } },
    net() { [tg, ro, po, te, co, su].forEach(r => r.net()); v0 = null; a = secousse = al = 0; Object.assign(this, { a: 0, lat: 0, tremble: 0, tg: 0, ro: 0, po: 0, tete: 0, cote: 0, suit: 0, allure: 0 }); }
  };
}

/* ce que la main et les pieds sentent, image par image : rien quand il ne se passe rien. Rend '' ou un nom : grain, leger, moyen, lourd */
export const CRAN = 1 / 9;   // un cran de volant tous les 30°
export function toucher() {
  let t = 0, dernier = -1, h = 0, cran = 0, pic = 0, frein0 = 0, v0 = 0, p0 = 0, pied = 0;
  return {
    /* e : { v, a, prise, w, cale, tours, manuelle, frein, vol, main (le doigt tient le volant), tremble } */
    pas(dt, e) {
      t += dt; let q = ''; const V = Math.abs(e.v), plus = k => { const o = ['', 'grain', 'leger', 'moyen', 'lourd']; if (o.indexOf(k) > o.indexOf(q)) q = k; }, serie = (hz, k) => { h += dt * hz; if (h >= 1) { h = 0; plus(k); } };
      const c = Math.round(e.vol / CRAN); if (c !== cran) { if (e.main && Math.abs(e.vol) < 0.999 && c) plus('grain'); cran = c; }
      const freine = e.v > 0 ? -e.a : e.a; pic = V > 0.25 ? Math.max(pic * Math.exp(-dt * 3), freine) : pic; if (V < 0.03 && Math.abs(v0) >= 0.03) { if (pic > 3.4) plus('lourd'); else if (pic > 1.6) plus('moyen'); pic = 0; } v0 = e.v;
      if (e.frein > 0.14 && frein0 <= 0.14 && V > 0.5) plus('grain'); frein0 = e.frein;
      pied = Math.abs(e.prise - p0) / dt > 0.12 ? 1 : pied * Math.exp(-dt * 2.2); p0 = e.prise;   // le pied gauche cherche le point de patinage ; une fois trouvé et tenu, ça se calme
      if (e.manuelle && !e.cale && e.tremble > 0.25) serie(9, e.tremble > 0.6 ? 'lourd' : 'moyen');          // elle va caler
      else if (e.manuelle && !e.cale && e.prise > 0.1 && e.prise < 0.97 && V < 1.6 && pied > 0.3) serie(5 + 9 * e.prise, e.prise > 0.45 ? 'leger' : 'grain');   // l'embrayage mord
      else if (freine > 5.6 && V > 1) serie(12, 'leger');                                                    // freinage appuyé
      else if (e.manuelle && e.tours > 3500) serie(13, 'grain');                                             // le moteur crie : change de vitesse
      else h = Math.min(h, 0.6);
      if (q && t - dernier < (q === 'lourd' ? 0.03 : 0.05)) return ''; if (q) dernier = t; return q;
    },
    net() { h = 0; pic = 0; frein0 = 0; v0 = 0; cran = 0; p0 = 0; pied = 0; }
  };
}
