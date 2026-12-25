/* « S'installer » : la première leçon de conduite, et la première chose que l'inspecteur regarde. On règle pour de vrai, au doigt : le siège
   avance et les poignets arrivent en haut du volant ; chaque rétro tourne, et son image est la vraie ; la ceinture se tire jusqu'à la boucle.
   Toujours dans le même ordre : siège, rétros, ceinture. Bouger le siège après, c'est refaire ses rétros.
   Avec Plot, un réglage à la fois, avec ses repères ; sans aide, l'élève choisit lui-même quoi régler, et quand il est prêt. */
import { $, $$, haptic, calme, wait } from './util.js';
import { Sound } from './sound.js';
import { vibre, surface } from './vibre.js';
import { cmd, COCHE } from './nu.js';

const t = d => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const DESSIN = {
  siege: t('<path d="M8.5 3.5c1.6 0 2.3 1 2.5 2.4l1 7.1h4.2c1.3 0 2.300.9 2.300 2.200V18H9.800c-1.200 0-2-.7-2.200-1.900L6.200 6.300C6 4.700 7 3.500 8.500 3.500Z"/><path d="M9.500 21h9"/>').replace(/(\d)00\b/g, '$1'),
  m: t('<rect x="3" y="9" width="18" height="7.500" rx="3"/><path d="M12 9V4.500"/>').replace(/\.500/g, '.5'),
  g: t('<path d="M20 16V8.500C20 7 19 6 17.500 6H8c-2.500 0-4 1.500-4 4v1.500C4 14.500 6 17 9 17h10c.6 0 1-.4 1-1Z"/><path d="M12 17v2.500h4.500"/>').replace(/(\.\d)00/g, '$1'),
  d: t('<path d="M4 16V8.500C4 7 5 6 6.500 6H16c2.500 0 4 1.500 4 4v1.500c0 3-2 5.500-5 5.500H5c-.6 0-1-.4-1-1Z"/><path d="M12 17v2.500H7.500"/>').replace(/(\.\d)00/g, '$1'),
  c: t('<circle cx="12" cy="5" r="2.300"/><path d="M7 20v-6.500C7 11 9 9.500 12 9.500s5 1.500 5 4V20"/><path d="M8.500 11 16.500 19"/>').replace(/(\.\d)00/g, '$1')
};
export const REGLAGES = [
  { k: 'siege', nom: 'Siège', dit: 'Avance ton siège : glisse le doigt vers le haut.', aide: 'Bon quand tes poignets touchent le haut du volant.' },
  { k: 'm', nom: 'Milieu', dit: 'Tourne le rétro du milieu, pour voir toute la vitre arrière.', aide: 'Glisse le doigt : l’image suit.' },
  { k: 'g', nom: 'Gauche', dit: 'Rétro gauche : l’horizon au milieu, et un petit bout de ta voiture.', aide: 'Suis les deux lignes orange.' },
  { k: 'd', nom: 'Droite', dit: 'Rétro droit : pareil.', aide: 'L’horizon au milieu, un petit bout de ta voiture.' },
  { k: 'c', nom: 'Ceinture', dit: 'Ta ceinture : tire-la jusqu’à la boucle.', aide: 'Elle passe sur l’épaule, pas sur le cou.' }
];
/* de combien on peut se tromper : le siège en mètres, les rétros en radians (en travers, en hauteur) */
export const JUSTE = { siege: 0.04, m: [0.05, 0.026], g: [0.055, 0.06], d: [0.055, 0.06] };
/* où tout se trouve quand on monte : quelqu'un d'autre a conduit avant */
export const AVANT = { siege: 0.27, m: [0.17, -0.05], g: [-0.2, -0.13], d: [0.19, 0.12] };
const BORNES = { siege: [-0.13, 0.34], m: [0.26, 0.09], g: [0.32, 0.24], d: [0.32, 0.24] }, GAIN = { m: [0.0019, 0.0021], g: [0.0034, 0.0034], d: [0.0034, 0.0034] };
const ecart = (k, v) => (k === 'siege' ? Math.abs(v) / JUSTE.siege : Math.max(Math.abs(v[0]) / JUSTE[k][0], Math.abs(v[1]) / JUSTE[k][1]));
/* ce qui est bien réglé : une ligne par chose, comme à la fin des autres leçons. ordre : les réglages, dans l'ordre où il les a touchés */
export function bilanInstalle(v, ordre) {
  const l = [['Siège', ecart('siege', v.siege) <= 1], ['Rétro du milieu', ecart('m', v.m) <= 1], ['Rétros de côté', ecart('g', v.g) <= 1 && ecart('d', v.d) <= 1], ['Ceinture', !!v.c]];
  const iS = ordre.lastIndexOf('siege'), iR = ordre.findIndex(k => ['m', 'g', 'd'].includes(k)); if (iS >= 0 && iR >= 0 && iS > iR) l.push(['Dans l’ordre', false]);
  const rate = l.filter(x => !x[1]).length; return { lignes: l, etoiles: rate === 0 ? 3 : rate === 1 ? 2 : 1, ok: !!v.c && l[0][1] };
}

/* o : { W, seul, sur (ce qui est écrit au-dessus, sans aide), dire, aide, vif, fini(bilan) } */
export function installe({ W, seul, sur = 'Sans aide', dire, aide, vif, fini }) {
  const R = W.reglage, scene = $('#v-piste'), bord = $('#piBord'), v = { siege: AVANT.siege, m: AVANT.m.slice(), g: AVANT.g.slice(), d: AVANT.d.slice(), c: 0 }, faits = new Set(), ordre = [];
  let k = null, pris = null, okVu = false, tok = 0;
  /* ---------- la voiture montre ce qu'on règle ---------- */
  const pose = () => { R.siege.siege = v.siege; [R.siege.x, R.siege.y] = v.m; R.g = v.g; R.d = v.d; W.bras(k === 'siege' || (k === null && !seul)); };
  let vue = null; const regarde = async (tilt, tete, fov) => { const a = [R.tilt, W.teteA || 0, R.fov], b = [tilt, tete, fov], n = vue = {}; if (calme()) { R.tilt = b[0]; W.tete(b[1] || null); R.fov = b[2]; return; } let u = 0; await new Promise(r => { const off = W.onTick(dt => { if (vue !== n || !vif()) { off(); r(); return; } u = Math.min(1, u + dt / 0.6); const e = u * u * (3 - 2 * u); R.tilt = a[0] + (b[0] - a[0]) * e; W.tete(Math.abs(a[1] + (b[1] - a[1]) * e) < 1e-4 ? null : a[1] + (b[1] - a[1]) * e); R.fov = a[2] + (b[2] - a[2]) * e; if (u >= 1) { off(); r(); } }); }); };
  const VUES = { siege: [-0.2, 0, 0], m: [0.12, -0.1, -6], g: [-0.02, 0.5, 0], d: [-0.02, -0.5, 0], c: [-0.1, 0.12, 0] };
  /* ---------- les cinq commandes ---------- */
  bord.className = 'pi-bord in'; bord.innerHTML = `<div class="cmds in-c">${REGLAGES.map(g => cmd(g.nom, DESSIN[g.k], { attr: `data-in="${g.k}"` })).join('')}</div>${seul ? '<button type="button" class="btn" id="inFin">Prêt à partir</button>' : ''}`;
  const peint = () => $$('[data-in]', bord).forEach(b => { const q = b.dataset.in, f = faits.has(q); b.classList.toggle('ici', q === k); b.classList.toggle('fait', f); b.firstElementChild.innerHTML = f && !seul ? COCHE : DESSIN[q];   /* sans aide, on ne dit pas si c'est juste : seulement que c'est touché */ b.disabled = !seul && q !== k; b.setAttribute('aria-label', `${REGLAGES.find(g => g.k === q).nom}${f ? (seul ? ', réglé' : ', fait') : q === k ? ', maintenant' : ''}`); });
  /* ---------- la ceinture : elle suit le doigt ---------- */
  const svg = document.createElement('div'); svg.className = 'in-ceint'; svg.hidden = true; svg.innerHTML = '<svg aria-hidden="true"><path class="s0"/><path class="s1"/><path class="s2"/></svg><i class="in-boucle"></i><i class="in-langue"></i>'; scene.append(svg);
  const doigt = document.createElement('i'); doigt.className = 'in-doigt'; doigt.hidden = true; scene.append(doigt);
  const cadre = () => { const r = scene.getBoundingClientRect(); return [r.width, r.height, r.left, r.top]; };
  const places = () => { const [w, h] = cadre(); return { a: [w * 0.04, -12], l: [w * 0.2, h * 0.3], b: [w * 0.8, h * 0.7] }; };
  let langue = null; function ceinture(p) { const q = places(), l = p || (v.c ? q.b : q.l); langue = l; const [w, h] = cadre(), s = svg.firstElementChild; s.setAttribute('viewBox', `0 0 ${w} ${h}`); s.setAttribute('width', w); s.setAttribute('height', h); const mx = (q.a[0] + l[0]) / 2 - 6, my = (q.a[1] + l[1]) / 2 + Math.max(0, 60 - Math.hypot(l[0] - q.a[0], l[1] - q.a[1]) * 0.12), d = `M${q.a[0]} ${q.a[1]}Q${mx.toFixed(1)} ${my.toFixed(1)} ${l[0].toFixed(1)} ${l[1].toFixed(1)}`; $$('path', s).forEach(e => e.setAttribute('d', d)); $('.in-langue', svg).style.transform = `translate(${l[0]}px,${l[1]}px) rotate(${Math.atan2(l[1] - my, l[0] - mx) - Math.PI / 2}rad)`; $('.in-boucle', svg).style.transform = `translate(${q.b[0]}px,${q.b[1]}px)`; svg.classList.toggle('mise', !!v.c); }
  /* ---------- un réglage ---------- */
  function choisit(q) {
    if (k === q) return; k = q; okVu = false; R.ok = false; const mir = ['m', 'g', 'd'].includes(q); R.siege.vrai = q === 'm' || R.siege.vrai; R.grand = mir; R.reperes = !seul; W.retro(mir ? q : null); svg.hidden = !(q === 'c' || v.c); if (q === 'c' || v.c) ceinture(); regarde(...(VUES[q] || [0, 0, 0])); pose(); peint();
    doigt.className = `in-doigt ${q}`; doigt.hidden = seul; if (q === 'c') { const p = places(); doigt.style.left = p.l[0] + 'px'; doigt.style.top = p.l[1] + 'px'; } else { doigt.style.left = '50%'; doigt.style.top = q === 'siege' ? '58%' : '34%'; }
  }
  const valeur = () => ecart(k, v[k]);
  /* bien placé : ça s'aimante, un clic, une coche */
  async function gagne(q) {
    const n = ++tok, de = q === 'siege' ? v.siege : v[q] && v[q].slice ? v[q].slice() : 0; pris = null; faits.add(q); haptic('ok'); Sound.ui('ok'); doigt.hidden = true; peint();
    if (q !== 'c') { let u = 0; await new Promise(r => { const off = W.onTick(dt => { u = Math.min(1, u + dt / 0.22); const e = 1 - (1 - u) ** 3; if (q === 'siege') v.siege = de * (1 - e); else v[q] = de.map(x => x * (1 - e)); pose(); if (u >= 1 || !vif()) { off(); r(); } }); }); }
    R.ok = true; if (!seul) { await wait(900); if (vif() && n === tok) suivant(); }
  }
  /* ---------- le doigt sur la scène ---------- */
  const bas = e => { if (!k || e.target.closest('button') || (!seul && faits.has(k))) return; const [, , l, h] = cadre(); if (k === 'c') { if (v.c && !seul) return; const d = Math.hypot(e.clientX - l - langue[0], e.clientY - h - langue[1]); if (d > 78) return; if (v.c) { v.c = 0; faits.delete('c'); peint(); } } pris = { id: e.pointerId, x: e.clientX, y: e.clientY }; doigt.hidden = true; try { scene.setPointerCapture(e.pointerId); } catch (x) {} haptic(); };
  const glisse = e => {
    if (!pris || e.pointerId !== pris.id) return; const dx = e.clientX - pris.x, dy = e.clientY - pris.y; pris.x = e.clientX; pris.y = e.clientY; pris.a = true; const borne = (x, b) => Math.max(-b, Math.min(b, x));
    if (k === 'siege') { const a = v.siege; v.siege = Math.max(BORNES.siege[0], Math.min(BORNES.siege[1], v.siege + dy * 0.0017)); if (Math.floor(a / 0.03) !== Math.floor(v.siege / 0.03)) { vibre('grain'); Sound.ui('tick'); } }   // les crans du rail
    else if (k === 'c') { const [w, h, l, t0] = cadre(), q = places(); ceinture([Math.max(0, Math.min(w, e.clientX - l)), Math.max(0, Math.min(h, e.clientY - t0))]); if (Math.hypot(langue[0] - q.b[0], langue[1] - q.b[1]) < 34) boucle(); return; }
    else { v[k] = [borne(v[k][0] + dx * GAIN[k][0], BORNES[k][0]), borne(v[k][1] + dy * GAIN[k][1], BORNES[k][1])]; }
    pose(); const ok = valeur() <= 1; if (ok !== okVu) { okVu = ok; if (!seul) { R.ok = ok; if (ok) { haptic(); Sound.ui('tick'); } } }
  };
  const haut = e => {
    if (!pris || e.pointerId !== pris.id) return; const a = pris.a; pris = null; if (!a) return; const q = k; ordre.push(q);
    if (q === 'c') { ceinture(); return; }
    if (seul) { faits.add(q); peint(); haptic(); return; }
    if (valeur() <= 1.7) gagne(q); else { doigt.hidden = false; aide(REGLAGES.find(g => g.k === q).aide); }
  };
  function boucle() { v.c = 1; pris = null; ordre.push('c'); ceinture(); Sound.ui('levier'); vibre('lourd'); haptic('heavy'); if (seul) { faits.add('c'); peint(); } else gagne('c'); }
  const crans = surface(scene);   // sur iPhone, le doigt sent les crans du rail
  scene.addEventListener('pointerdown', bas); scene.addEventListener('pointermove', glisse); scene.addEventListener('pointerup', haut); scene.addEventListener('pointercancel', haut);
  const jette = () => { vue = {}; if (crans) crans(); scene.removeEventListener('pointerdown', bas); scene.removeEventListener('pointermove', glisse); scene.removeEventListener('pointerup', haut); scene.removeEventListener('pointercancel', haut); svg.remove(); doigt.remove(); bord.className = 'pi-bord'; };
  async function termine() { tok++; k = null; W.retro(null); R.grand = false; svg.hidden = !v.c; regarde(0, 0, 0); pose(); await wait(seul ? 350 : 900); if (!vif()) return; fini(seul ? bilanInstalle(v, ordre) : null); }
  /* ---------- le déroulé ---------- */
  let i = -1; function suivant() { i++; const g = REGLAGES[i]; if (!g) { dire('Siège, rétros, ceinture : toujours dans cet ordre.', 'Prêt').then(() => wait(700)).then(() => { if (vif()) termine(); }); return; } choisit(g.k); dire(g.dit, `Réglage ${i + 1} sur ${REGLAGES.length}`); aide(g.aide); }
  $$('[data-in]', bord).forEach(b => b.addEventListener('click', () => { if (!seul) return; haptic(); Sound.ui('tap'); choisit(b.dataset.in); }));
  if (seul) { dire('Installe-toi, puis touche « Prêt à partir ».', sur); aide('Commence par ce qui change tout le reste.'); $('#inFin').addEventListener('click', () => { haptic(); Sound.ui('tap'); if (!ordre.length) { aide('Touche ce que tu veux régler.'); return; } termine(); }); W.bras(true); pose(); peint(); }
  else { pose(); W.bras(true); suivant(); }
  return { jette, get etat() { return { k, v, faits: [...faits], ordre }; }, poseV(q, x) { v[q] = x; pose(); }, suivant };
}
