// Conduire (décembre 2026) : la voiture, les manœuvres et ce qu'on en dit. Elisa : « On peut apprendre à conduire ? Choisir mode auto ou manuel. »
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as C from '../src/engine/conduite-core.js';
import { LECONS, leconsDe, lecon, chemin, position, bilan, BOITES } from '../src/app/lecons.js';

const lis = f => fs.readFileSync(f, 'utf8'), app = lis('src/app/auvolant.js'), piste = lis('src/engine/piste.js'), html = lis('src/index.html'), MODES = ['auto', 'manuelle'];
const manoeuvres = m => leconsDe(m).map(l => lecon(l.id, m)).filter(L => !L.route), fin = L => chemin(L).pop();
const joue = (V, s, f) => { for (let t = 0; t < s; t += 1 / 60) { f && f(t); V.pas(1 / 60); } return V; };

/* ---------- la voiture ---------- */
test('elle tourne comme une citadine : 10 à 11 m entre trottoirs, et revient sur ses pas', () => {
  const d = 2 * Math.hypot(C.RAYON + 0.75, C.AUTO.emp); assert.ok(d > 10 && d < 11, d);
  for (const v of [-1, -0.4, 0, 0.3, 1]) { const p = { x: 1, y: 2, a: 0.4 }, q = C.roule(C.roule(p, v, 3), v, -3); for (const k of ['x', 'y', 'a']) assert.ok(Math.abs(q[k] - p[k]) < 1e-9); }
  assert.ok(C.roule({ x: 0, y: 0, a: 0 }, 1, 2).x > 0, 'volant à droite, en avant : elle va à droite'); assert.ok(C.coins(C.roule({ x: 0, y: 0, a: 0 }, 1, -2))[2].x > C.coins({ x: 0, y: 0, a: 0 })[2].x, 'volant à droite, en arrière : l’arrière va à droite');
});
test('boîte manuelle : lâcher l’embrayage d’un coup fait caler ; doucement, elle part sans accélérer', () => {
  const part = (s, gaz = 0) => { const V = C.mecanique('manuelle'); assert.equal(V.passe('1'), ''); V.frein = 0; V.gaz = gaz; return joue(V, 6, t => { V.emb = Math.max(0, 1 - t / s); }); };
  assert.ok(part(0.3).cale); assert.ok(part(1).cale); const V = part(2.6); assert.ok(!V.cale && V.kmh > 6 && V.kmh < 8, V.kmh); assert.ok(!part(1.2, 0.3).cale, 'un peu de gaz aide');
});
test('au point de patinage, le pied gauche dose l’allure, au pas', () => {
  const k = [0.6, 0.55, 0.5, 0.45].map(e => { const V = C.mecanique('manuelle'); V.passe('R'); V.frein = 0; V.emb = e; joue(V, 4); assert.ok(!V.cale); return -V.kmh; }); for (let i = 1; i < k.length; i++) assert.ok(k[i] > k[i - 1]); assert.ok(k[2] > 3 && k[2] < 6);
});
test('boîte auto : elle avance toute seule quand on relâche le frein, et ne cale jamais', () => {
  const V = C.mecanique('auto'); V.passe('D'); V.frein = 0; joue(V, 4); assert.ok(V.kmh > 3 && V.kmh < 6); V.frein = 1; joue(V, 1); assert.equal(V.v, 0); assert.equal(V.cale, false);
});
test('le levier : pied sur le frein en auto, embrayage à fond en manuelle, marche arrière à l’arrêt', () => {
  const A = C.mecanique('auto'); A.frein = 0; assert.equal(A.passe('D'), 'frein'); A.frein = 1; assert.equal(A.passe('D'), ''); A.v = 3; assert.equal(A.passe('R'), 'arret');
  const M = C.mecanique('manuelle'); M.emb = 0; assert.equal(M.passe('1'), 'emb'); M.emb = 1; assert.equal(M.passe('1'), ''); M.v = 3; assert.equal(M.passe('R'), 'arret'); assert.equal(M.passe('2'), '');
});
test('en côte, sans frein ni patinage, elle recule ; frein à main puis patinage, elle part sans reculer', () => {
  const V = C.mecanique('manuelle'); V.passe('1'); V.frein = 0; V.pente = Math.atan(0.1); joue(V, 1); assert.ok(V.v < -0.5 && V.recul > 0.2);
  const W = C.mecanique('manuelle'); W.passe('1'); W.frein = 0; W.pente = Math.atan(0.1); W.fam = true; W.gaz = 0.3; joue(W, 1.5, t => { W.emb = Math.max(0.45, 1 - t); }); assert.ok(!W.cale && W.v === 0); W.fam = false; joue(W, 2); assert.ok(W.v > 0.2 && W.recul < 0.05);
});

/* ---------- les manœuvres ---------- */
test('chaque manœuvre, faite comme on la dit, ne touche rien et finit bien', () => {
  for (const m of MODES) for (const L of manoeuvres(m)) {
    const c = chemin(L), f = c[c.length - 1]; assert.ok(C.marge(c, L.obstacles) > 0.25, `${L.id} : marge ${C.marge(c, L.obstacles)}`);
    for (const p of c) assert.ok(C.surTrottoir(p, L.trottoirs) > 0.2, `${L.id} : trottoir`);
    const B = bilan(L, f, { regarde: true, recul: 0 }); assert.equal(B.etoiles, 3, `${L.id} ${JSON.stringify(B.lignes)}`);
  }
});
test('les repères tombent juste', () => {
  const b = lecon('bataille', 'auto'), g = t => b.gestes.find(x => t.test(`${x.dit} ${x.aide || ''}`)); assert.ok(Math.abs(C.point(g(/milieu de la 2e place/).a, C.AUTO.epaule).y - 5) < 1e-9, 'l’épaule en face du milieu de la 2e place : 2 × 2,50 m');
  const c = lecon('creneau', 'auto'), h = t => c.gestes.find(x => t.test(`${x.dit} ${x.aide || ''}`)), devant = c.decor.autos[0]; assert.ok(Math.abs(C.point(h(/pare-chocs arrière/).a, -C.AUTO.ar).y - (devant.y - 2.1)) < 1e-9, 'pare-chocs arrière alignés');
  // « jusqu’à voir toute la voiture de derrière dans ton rétro gauche » : cachée par notre flanc au départ, visible à la fin
  const angle = (p, q) => { const R = C.point(p, C.AUTO.retro, -1), dx = q.x - R.x, dy = q.y - R.y, f = [-Math.sin(p.a), Math.cos(p.a)], r = [Math.cos(p.a), Math.sin(p.a)]; return C.deg(Math.atan2(-(dx * r[0] + dy * r[1]), -(dx * f[0] + dy * f[1]))); }, k = h(/rétro gauche/), avant = c.obstacles[1].slice(0, 2);
  assert.ok(avant.every(q => angle(k.de, q) < -8)); assert.ok(avant.every(q => angle(k.a, q) > -4)); assert.ok(angle(k.a, avant[0]) > 5);
  assert.ok(C.point(h(/passe derrière/).a, C.AUTO.av, C.AUTO.dl).y < devant.y - 2.1 + 0.15, 'l’avant est passé derrière l’autre voiture');
  const e = lecon('epi-avant', 'auto'), r = e.gestes[0]; assert.ok(Math.abs(C.point(r.a, C.AUTO.retro).y - r.repere.sol[1]) < 1e-9, 'le rétroviseur à la première ligne');
});
test('mal garé, ça se voit : dépassé, de travers, trop loin du trottoir', () => {
  const L = lecon('bataille', 'auto'), f = fin(L); assert.equal(position(L, { ...f, x: f.x - 0.8 }).dans, false); assert.equal(position(L, { ...f, y: f.y + 0.4 }).dans, false); assert.equal(bilan(L, { ...f, a: f.a + 0.12 }, { regarde: true }).lignes[1][1], false);
  const c = lecon('creneau', 'manuelle'), q = fin(c); assert.equal(bilan(c, { ...q, x: q.x - 0.5 }, { regarde: true }).lignes[0][1], false); assert.equal(bilan(c, q, { regarde: false }).etoiles, 2, 'il faut avoir regardé');
});
test('l’arrêt de précision : le poteau entre l’avant et l’arrière', () => {
  const L = lecon('arret', 'auto'); assert.ok(position(L, { x: 1.75, y: 60.6, a: 0 }).dans); assert.ok(!position(L, { x: 1.75, y: 57, a: 0 }).dans); assert.ok(!position(L, { x: 1.75, y: 64, a: 0 }).dans);
});

/* ---------- ce qu'on dit ---------- */
test('les phrases suivent la boîte : jamais d’embrayage en auto, jamais de P ni de D en manuelle', () => {
  assert.ok(!leconsDe('auto').some(l => l.id === 'vitesses')); assert.ok(leconsDe('manuelle').some(l => l.id === 'vitesses'));
  for (const m of MODES) for (const l of leconsDe(m)) { const L = lecon(l.id, m); for (const g of L.gestes) { assert.equal(typeof g.dit, 'string'); if (m === 'auto') assert.ok(!/embray|caler|patin|passe la première|point mort|frein à main/i.test(g.dit), g.dit); else assert.ok(!/sur [PRND]\b/.test(g.dit), g.dit); if (g.r) assert.ok((m === 'auto' ? ['P', 'R', 'N', 'D'] : ['1', '2', '3', 'N', 'R']).includes(g.r), g.r); } }
});
test('une phrase par geste, courte, en « tu »', () => {
  for (const m of MODES) for (const l of leconsDe(m)) for (const g of lecon(l.id, m).gestes) { assert.ok(g.dit.length <= 78, `${g.dit.length} : ${g.dit}`); assert.ok(!/\b(vous|votre|vos (?!pare))\b/.test(g.dit), g.dit); }
});
test('les six manœuvres de l’examen y sont, et l’arrêt de précision', () => {
  assert.deepEqual(LECONS.filter(l => l.exam).map(l => l.id).sort(), ['arret', 'arriere', 'bataille', 'courbe', 'creneau', 'demi-tour', 'epi']); assert.deepEqual(Object.keys(BOITES), MODES);
  assert.ok(app.includes('13 h de conduite minimum') && app.includes('20 h de conduite minimum') && app.includes('7 heures de formation'));
});

/* ---------- l'écran ---------- */
test('on conduit, on ne répond pas : aucune question dans cet espace, un seul bouton plein par étape', () => {
  assert.ok(!/xan|bonnes|Valider/.test(app)); const f = app.slice(app.indexOf('function fin(S'), app.indexOf('le permis blanc : quatre')); assert.equal((f.match(/class="btn"/g) || []).length, 3, 'un par étape : regarder, avec Plot, tout seul');
  for (const id of ['conduire', 'piste']) assert.ok(html.includes(`id="s-${id}"`)); assert.match(app, /noTab: true, tab: 'conduire'/);
});
test('la caméra ne zoome pas, et change de place en fondu', () => {
  assert.match(piste, /calée une fois pour toute la manœuvre/); assert.ok(!/setFov\([^)]*zoom/.test(piste)); assert.match(app, /if \(Engine\.xfade\) Engine\.xfade\(320\); const bord/);
});
test('Plot freine avant qu’on touche quoi que ce soit, et fait regarder derrière', () => {
  assert.match(app, /if \(e < 0\.06\) \{ J\.touche = true; touche2\(s, 'Trop près'/); assert.match(app, /touche2 = \(s, ou, sinon\) => \{ S\.mur = s; S\.perdu = true; V\.v = 0;/); assert.match(app, /On regarde avant de reculer/); assert.match(app, /Quelqu’un passe derrière toi/);
});
/* ---------- on comprend quoi faire (Elisa, 25 décembre 2026 : « on comprend pas trop ce qu'on doit faire, ça va trop vite ») ---------- */
const cmds = lis('src/app/commandes.js');
test('avec Plot : un geste à la fois, une seule commande répond, un doigt la montre, le temps attend', () => {
  const a = app.slice(app.indexOf('async function avec(S)'), app.indexOf('const avecDeNouveau')); assert.match(a, /C\.actifs\(actifsDe\(S, g\)\)/); assert.match(a, /guide\(S, g\)/); assert.match(a, /S\.but = L\.route && !g\.coule \? 0 : 1/); assert.match(a, /C\.bravo\(/);
  assert.match(cmds, /const ferme = k =>/); assert.match(cmds, /C\.doigt = o =>/); assert.match(app, /dt = Math\.max\(1e-4, dt \* S\.temps\)/);
});
test('on peut réécouter le prof, et demander un indice', () => { assert.match(html, /id="piRe" aria-label="Réécouter"/); assert.match(app, /lire\(parle\(\[S\.dernier, \$\('#piAide'\)\.textContent\]/); assert.match(app, /id="piRe2" aria-label="Réécouter"/); assert.match(html, /id="piInd" hidden>Aide-moi/); });
test('chaque leçon dit à quoi elle sert, en une phrase courte', () => { for (const m of MODES) for (const l of leconsDe(m)) assert.ok(l.but && l.but.length < 62, l.id); });
test('avec Plot, on ne cale jamais, même en lâchant tout d’un coup ; seul, si', () => { assert.match(app, /if \(S\.phase === 'avec' && V\.mode === 'manuelle'[^\n]*V\.emb = 0\.45/); });

