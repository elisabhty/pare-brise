/* Étiquettes « réalité augmentée » accrochées aux objets 3D (panneaux, repères au sol). */
import { $, $$, fr } from './util.js';
import { has3D, Engine } from './world.js';
import { meta } from './signs.js';

const MARGE = 8;
/* le fil de a vers b passe-t-il sur le rectangle q ? */
const traverse = (a, b, q) => { for (let i = 1; i < 8; i++) { const x = a.x + (b.x - a.x) * i / 8, y = a.y + (b.y - a.y) * i / 8; if (x > q.l && x < q.r && y > q.t && y < q.b) return true; } return false; };
const croise = (a, b, m = 0) => Math.max(0, Math.min(a.r, b.r) - Math.max(a.l, b.l) + m) * Math.max(0, Math.min(a.b, b.b) - Math.max(a.t, b.t) + m);
/* Les places possibles autour de ce que l'étiquette désigne, de la plus simple à la moins bonne : au-dessus, plus haut, à côté, dessous.
   x, y : le centre de l'étiquette ; ax, ay : où va son fil ; c : ce que cette place coûte. */
function places(p, w, h, W, haut, bas) {
  const R = p.cible, X = v => Math.max(w / 2 + MARGE, Math.min(W - w / 2 - MARGE, v)), t = R ? R.t : p.y;
  const flanc = R ? Math.min(R.b, R.t + Math.max(h, (R.b - R.t) * 0.7)) : p.y, m = R ? (R.t + flanc) / 2 : p.y - 2, L = [];
  [0, 1, 2, 3].forEach(n => L.push({ n: 'h' + n, x: X(p.x), y: t - 10 - h / 2 - n * (h * 0.55 + 6), ax: p.x, ay: t - 1, c: n * 9 + Math.min(12, Math.abs(X(p.x) - p.x) * 0.25) }));
  const d = R ? R.r : p.x, g = R ? R.l : p.x;
  L.push({ n: 'd', x: d + 15 + w / 2, y: m, ax: d - 1, ay: m, c: 17 }, { n: 'g', x: g - 15 - w / 2, y: m, ax: g + 1, ay: m, c: 17 });
  L.push({ n: 'dh', x: d + 12 + w / 2, y: t - h * 0.55, ax: R ? d - (d - g) * 0.2 : p.x, ay: t + 1, c: 19 }, { n: 'gh', x: g - 12 - w / 2, y: t - h * 0.55, ax: R ? g + (d - g) * 0.2 : p.x, ay: t + 1, c: 19 });
  if (R) L.push({ n: 'b', x: X((R.l + R.r) / 2), y: R.b + 12 + h / 2, ax: (R.l + R.r) / 2, ay: R.b - 1, c: 26 });
  // le point visé est une partie de l'objet (un feu, une roue) : le fil va jusqu'à ce point, pas au bord de l'objet
  if (p.precis) L.forEach(c => { c.ax = p.x; c.ay = p.y; });
  L.push({ n: 'k', x: X(p.x), y: Math.max(haut + h / 2 + 6, Math.min(bas - h / 2 - 2, t - 10 - h / 2)), ax: p.x, ay: R ? Math.max(t, Math.min(R.b, haut + h + 16)) : p.y, c: 30 });
  return L;
}

export const Labels = {
  el: null, items: [], owner: null,
  /* cote : un repère au sol, l'étiquette se pose à gauche de sa ligne, sur une seule ligne de texte */
  set(ids, custom, owner = 'cours', cote = false) {
    this.el = this.el || $('#labels');
    this.owner = owner;
    // une étiquette déjà lisible le reste quand la suivante arrive : elles s'ajoutent une à une, au fil de la phrase, et gardent leur place
    const la = new Map(this.items.filter(l => l.classList.contains('on')).map(l => [l.textContent, l]));
    this.el.innerHTML = ids.map((id, k) => { const c = custom ? custom[k] : null; const m = c ? null : meta(id); return `<div class="lab"><code>${fr(c ? c[0] : m.code)}</code><span>${fr(c ? c[1] : m.n)}</span></div>`; }).join('');
    // les fils passent sous toutes les étiquettes : ils sont posés avant elles
    this.items = $$('.lab', this.el); this.items.forEach(l => { const t = document.createElement('i'); t.className = 'tige'; this.el.prepend(t); l._t = t; });
    // dans le simulateur, l'étiquette se pose autour de l'usager (sur un panneau de leçon, dessous)
    this.up = has3D && Engine.current === 'sim';
    this.cote = cote; this.vus = 0;
    this.items.forEach(l => { l.classList.toggle('up', this.up); l.classList.toggle('cote', cote); });
    const nues = this.items.filter(l => { const v = la.get(l.textContent); if (v) { l.classList.add('on'); l._t.classList.add('on'); l._o = v._o; l._c = v._c; } return !v; });
    setTimeout(() => nues.forEach(l => { l.classList.add('on'); l._t.classList.add('on'); }), la.size ? 60 : this.up ? 320 : 700);
  },
  clear() { if (this.el) this.el.innerHTML = ''; this.items = []; },
  /* l'étiquette dont parle la voix ressort, les autres s'estompent (k = -1 : toutes égales) */
  focus(k) { this.items.forEach((l, n) => { l.classList.toggle('hot', n === k); l.classList.toggle('dim', k >= 0 && n !== k); l._t.classList.toggle('dim', k >= 0 && n !== k); }); },
  /* jamais par-dessus le titre de la scène ni la barre du haut */
  haut(app) { return [...document.querySelectorAll('#lower3 > *, #s-exo .xtitle, #s-exo .xprog:not([hidden]), #s-cours .topbar, #s-cours #ovt:not(:empty)')].reduce((m, e) => { const r = e.getBoundingClientRect(); return r.height && r.top < app.height / 2 ? Math.max(m, r.bottom - app.top) : m; }, 0); },
  frame(limitEl) {
    if (!this.items.length || !has3D) return;
    if (this.up && !this.cote && Engine.reperes) return this.autour(limitEl);
    const a = Engine.anchors(), app = $('#app').getBoundingClientRect();
    const lim = limitEl ? limitEl.getBoundingClientRect().top - 24 : Infinity, top = this.haut(app) + app.top;
    // ni sur l'illustration posée sous la carte (elle dit déjà la même chose)
    const il = $('#illu'), ir = il && !il.hidden && il.offsetParent !== null && $('#s-cours').classList.contains('active') ? il.getBoundingClientRect() : null;
    // deux étiquettes voisines ne se recouvrent jamais : celle de droite passe sur un second rang
    const placed = [];
    this.items.map((l, k) => ({ l, p: a[k] })).sort((u, v) => (u.p ? u.p.x : 0) - (v.p ? v.p.x : 0)).forEach(({ l, p }) => {
      if (!p) { l.style.display = 'none'; return; } l.style.display = '';
      const w = l.offsetWidth || 120, h = l.offsetHeight || 34, half = w / 2 + 8;
      const x = Math.max(half, Math.min(app.width - half, p.x - app.left - (this.cote ? w / 2 + 10 : 0)));   // jamais coupée par le bord de l'écran
      let y = p.y - app.top, shift = 0;
      const box = () => { const t = this.cote ? y + shift - h / 2 : y + shift; return { l: x - w / 2, r: x + w / 2, t, b: t + h }; };
      for (let n = 0; n < 5; n++) { const b = box(), hit = placed.find(q => q.l < b.r + 6 && q.r > b.l - 6 && q.t < b.b + 4 && q.b > b.t - 4); if (!hit) break; shift += this.cote ? hit.t - b.b - 3 : hit.b - b.t + 6; }
      const b = box(), surIllu = ir && b.b + app.top > ir.top - 4 && b.t + app.top < ir.bottom + 4 && b.r + app.left > ir.left && b.l + app.left < ir.right;
      const vis = p.y < lim && b.b + app.top < lim + 24 && b.t + app.top > top + 4 && p.vis !== false && !surIllu;
      l.style.left = x + 'px'; l.style.top = (y + shift) + 'px'; l.style.visibility = vis ? 'visible' : 'hidden';
      if (vis) placed.push(b);
    });
  },
  /* Dans le simulateur, chaque étiquette cherche sa place : jamais sur ce qu'elle montre, ni sur une autre, ni sous le titre ou la carte.
     Elle garde sa place tant qu'elle est bonne, et glisse vers la suivante ; un fil la relie à ce qu'elle désigne. */
  autour(limitEl) {
    const { ancres, occupe } = Engine.reperes(), app = $('#app').getBoundingClientRect(), W = app.width, t0 = performance.now();
    const dt = Math.min(0.1, (t0 - (this.t || t0)) / 1000); this.t = t0;
    if (!this.fixes || t0 - (this.mesure || 0) > 220 || !this.vus) {   // la mise en page ne bouge pas à chaque image : on la relit quatre fois par seconde
      this.mesure = t0; this.top = this.haut(app);
      this.fixes = [...document.querySelectorAll('#s-exo #xZoom.on, #s-exo #xSpeed:not([hidden]), #s-exo #xGap:not([hidden]), #s-exo #xMsg.on, #s-exo #xCombo.on, #s-cours #cLoupe:not([hidden]), #s-cours #illu:not([hidden])')].filter(e => e.offsetParent !== null).map(e => e.getBoundingClientRect()).filter(r => r.width && r.height).map(r => ({ l: r.left - app.left - 4, r: r.right - app.left + 4, t: r.top - app.top - 4, b: r.bottom - app.top + 4 }));
      this.items.forEach(l => { l._w = l.offsetWidth || 110; l._h = l.offsetHeight || 38; });
    }
    this.vus++;
    const haut = this.top + 4, bas = limitEl ? limitEl.getBoundingClientRect().top - app.top - 2 : app.height - 8;
    const O = occupe.map(o => ({ g: o.g, k: o.k, l: o.l - app.left, r: o.r - app.left, t: o.t - app.top, b: o.b - app.top })), P = ancres.map(a => ({ ...a, x: a.x - app.left, y: a.y - app.top, cible: a.cible ? O[occupe.indexOf(a.cible)] : null }));
    const vises = new Set(P.map(p => p.cible).filter(Boolean)), pris = [], calme = matchMedia('(prefers-reduced-motion:reduce)').matches;
    // « À ta droite » s'efface dès que celui qu'elle montre est passé de l'autre côté (cours 3 : elle suivait la voiture jusqu'à gauche)
    const nous = occupe.find(o => o.k === 'nous'), nx = nous && nous.g.position.x, faux = (l, p) => { if (nx === undefined || !p.cible) return false; const m = /\b(droite|gauche)\b/i.exec(/^à (?:ta|ma) /i.test(l.textContent) ? l.textContent : ''); if (!m) return false; const d = p.cible.g.position.x - nx; return /droite/i.test(m[1]) ? d < 0.4 : d > -0.4; };
    const choisir = (l, p) => {
      const w = l._w, h = l._h, aire = w * h; let mieux = null, note = Infinity;
      if (!p || !p.vis || faux(l, p) || p.y > bas + 14 || p.x < -90 || p.x > W + 90) return null;
      for (const c of places(p, w, h, W, haut, bas)) {
        const B = { l: c.x - w / 2, r: c.x + w / 2, t: c.y - h / 2, b: c.y + h / 2 };
        if (B.t < haut || B.b > bas || B.l < 4 || B.r > W - 4 || pris.some(q => croise(B, q, 5)) || this.fixes.some(q => croise(B, q))) continue;
        let n = c.c + (l._c && l._c !== c.n ? 11 : 0) + (pris.some(q => traverse(c, { x: c.ax, y: c.ay }, q)) ? 34 : 0);
        // couvrir un gros véhicule tout près gêne beaucoup, cacher une petite voiture au loin presque pas
        for (const o of O) { const s = croise(B, o); if (s) { const [g, u] = o === p.cible ? [95, 45] : vises.has(o) ? [85, 32] : o.k === 'panneau' ? [60, 38] : o.k === 'nous' ? [70, 34] : [65, 9]; n += s / aire * g + s / Math.max(1, (o.r - o.l) * (o.b - o.t)) * u; } }
        if (n < note) { note = n; mieux = { ...c, B }; }
      }
      return mieux;
    };
    const poser = (l, p) => {
      const c = choisir(l, p), T = l._t;
      // elle couvre plus du quart de ce qu'elle montre (petit téléphone) : elle s'écrit plus petit
      if (c && p.cible && !l._r) { const q = p.cible; if (croise(c.B, q) / Math.max(1, (q.r - q.l) * (q.b - q.t)) > 0.25) { l._r = 1; l.classList.add('mini'); l._w = l.offsetWidth || l._w; l._h = l.offsetHeight || l._h; } }
      if (!c) { l.style.visibility = T.style.visibility = 'hidden'; l._o = l._c = null; return false; }
      const ox = c.x - p.x, oy = c.y - p.y, k = calme || !l._o ? 1 : 1 - Math.exp(-dt * 10);
      l._o = l._o ? { x: l._o.x + (ox - l._o.x) * k, y: l._o.y + (oy - l._o.y) * k } : { x: ox, y: oy }; l._c = c.n;
      const w = l._w, h = l._h, x = Math.max(w / 2 + 4, Math.min(W - w / 2 - 4, p.x + l._o.x)), y = p.y + l._o.y, dx = c.ax - x, dy = c.ay - y, loin = Math.hypot(dx, dy);
      const f = Math.min(1, 1 / Math.max(Math.abs(dx) / (w / 2), Math.abs(dy) / (h / 2), 1e-6)), reste = loin * (1 - f), bec = c.n === 'h0' && reste < 16;
      l.classList.toggle('bec', bec); if (bec) l.style.setProperty('--bx', Math.round(Math.max(-w / 2 + 14, Math.min(w / 2 - 14, dx))) + 'px');
      T.style.visibility = bec || reste < 3 ? 'hidden' : 'visible'; T.style.width = reste.toFixed(1) + 'px'; T.style.transform = `translate(${(x + dx * f).toFixed(1)}px,${(y + dy * f).toFixed(1)}px) rotate(${Math.atan2(dy, dx).toFixed(3)}rad)`;
      l.style.left = x.toFixed(1) + 'px'; l.style.top = y.toFixed(1) + 'px'; l.style.visibility = 'visible'; pris.push({ l: x - w / 2, r: x + w / 2, t: y - h / 2, b: y + h / 2 }); return true;
    };
    // celle dont parle la voix (la dernière arrivée, ou celle qui ressort) doit avoir une place : si les autres la lui prennent, elle choisit avant elles
    const N = this.items.length, ordre = [...Array(N).keys()]; let ok = true;
    ordre.forEach(k => { const r = poser(this.items[k], P[k]); if (k === N - 1) ok = r; });
    if (!ok && N > 1 && P[N - 1] && P[N - 1].vis) { pris.length = 0; [N - 1, ...ordre.slice(0, -1)].forEach(k => poser(this.items[k], P[k])); }
  }
};
