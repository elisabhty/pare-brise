/* Les règles posées après cinq apprenants simulés, 25 décembre 2026 (gen/cinq-apprenants/). */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { ici, apres, fil, compte } from '../src/app/chemin-core.js';
import { buildOrder, selonChemin, replan } from '../src/app/planning-core.js';
import { REGLAGES, GAIN, JUSTE, AVANT, conseil, ecart, bilanInstalle } from '../src/app/installer-core.js';
const lis = f => fs.readFileSync(f, 'utf8'), EX = JSON.parse(lis('content/exercices.json')), exos = lis('src/app/exos.js'), app = lis('src/app/auvolant.js'), css = lis('src/volant.css'), html = lis('src/index.html');
const L0 = (id, o = {}) => ({ id, titre: id, un: false, deux: false, refaire: false, part: 0, encours: false, t: 0, bilan: id.startsWith('bilan:'), ...o }), F = { un: true, deux: true };

/* ---------- le suivi : un seul compte, un seul ordre ---------- */
test('le compte est le même partout : les leçons faites pour de vrai, sans les bilans', () => {
  assert.deepEqual(compte([L0('a', F), L0('b', { un: true }), L0('bilan:x', F), L0('c')]), { n: 1, sur: 3 });
  for (const f of ['coach.js', 'jourj.js', 'screens.js']) assert.match(lis('src/app/' + f), /faits\(\)/, f);
  assert.match(lis('src/app/screens.js') + app, /compteHTML\(/);
});
test('« Ensuite » : ce qui sera vraiment proposé, donc aussi une leçon sautée', () => {
  const L = [L0('a', F), L0('b'), L0('c', { part: 0.5, encours: true, t: 9 }), L0('d')];
  assert.equal(L[ici(L)].id, 'c'); assert.equal(apres(L, 2).id, 'b', 'la leçon sautée revient'); assert.equal(apres(L, 0).id, 'b', 'depuis une autre, la suivante');
});
test('le planning suit la route : la leçon du moment d’abord, un bilan laissé en route à la fin', () => {
  const L = [L0('a', F), L0('b', F), L0('bilan:e1'), L0('c', F), L0('d'), L0('bilan:e2'), L0('e')]; assert.deepEqual(fil(L), ['d', 'bilan:e2', 'e', 'bilan:e1']);
  const O = buildOrder(['a', 'b', 'c', 'd', 'e'].map(id => ({ id })), { seriesOf: () => [], exosOf: c => [{ id: 'p-' + c.id }], minCours: () => 4, minSerie: () => 0, minExo: () => 5, bilanDe: c => ({ b: 'e1', d: 'e2' }[c.id] || null) }), ids = l => l.map(o => o.id);
  const fait = new Set(['c:a', 'x:p-a', 'c:b', 'x:p-b', 'c:c', 'x:p-c']), R = ids(selonChemin(O, fil(L)).filter(o => !fait.has(o.id)));
  assert.equal(R[0], 'c:d'); assert.equal(R[1], 'x:p-d'); assert.ok(R.indexOf('e:e1') > R.indexOf('x:p-e'), 'le bilan laissé ne passe pas devant'); assert.equal(R.length, O.length - fait.size, 'rien ne se perd'); assert.ok(R.indexOf('b:1') > 0, 'un examen blanc ne passe pas devant la leçon du moment');
  const p = replan({ jours: [0, 1, 2, 3, 4, 5, 6], minutes: 20, sessions: [] }, selonChemin(O, fil(L)), id => fait.has(id), new Date(2026, 11, 25)); assert.equal(p.sessions[0].items[0], 'c:d');
  assert.match(lis('src/app/planning.js'), /const file = \(\) => selonChemin\(order\(\), resteDuChemin\(\)\)/);
});

/* ---------- les questions ---------- */
test('la vitesse écrite en haut ne donne jamais la réponse', () => {
  const m = exos.match(/const vendu = (.*);\nconst compteur/); assert.ok(m); const vendu = new Function('return ' + m[1])();
  let n = 0; for (const e of EX) for (const s of e.situations || []) if ((s.choix || []).some(c => new RegExp(`(^|\\D)${Math.round(s.kmh ?? 30)}\\s?km/h`).test(c))) { n++; assert.ok(vendu(s), s.q); } assert.ok(n >= 8);
  assert.equal(vendu({ kmh: 50, choix: ['150 km/h', '250 km/h'] }), false, 'un nombre plus long n’est pas la même vitesse'); assert.equal((exos.match(/compteur\(X, sc\);/g) || []).length, 2); assert.match(exos, /\(sc\.kmh \?\? 30\) > 0 && !vendu\(sc\)/);
});
test('faux : la règle entière tout de suite ; le compte reste écrit, et c’est le moniteur qui a freiné', () => {
  assert.match(exos, /ok \|\| sc\.explication\.length > 260 \? dit : explique\(sc\.explication, [^)]*\), true\)/); assert.match(exos, /`\$\{i \+ 1\} sur \$\{n\} · \$\{f\.g === 'serre' \? 'Ton moniteur a redressé' : 'Ton moniteur a freiné'\}`/); assert.ok(!/Plot a freiné|Plot t’a rattrapé/.test(exos));
});
test('après avoir refait ses erreurs, on lit le score de ce qu’on vient de faire', () => {
  assert.match(exos, /scoreHTML\(enTour \? tour : juste, enTour \? out\.lignes\.length : sur/); assert.match(exos, /Math\.min\(Math\.round\(juste \/ sur \* 100\), BILAN_OK \* 10\)/); assert.match(exos, /Erreurs corrigées !/); assert.match(exos, /Corrige tes erreurs, et l’étape est validée\./);
});
test('une image figée vise le panneau là où il est, pas là où la scène d’avant l’avait laissé', () => assert.match(lis('src/engine/sim.js'), /P\.s = spec\.depart \|\| 0; root\.position\.z = P\.s; root\.updateMatrixWorld\(\);/));
test('un bilan lancé de l’accueil dit d’abord sa règle', () => { assert.match(exos, /genre === 'bilan' && retour !== 'parcours'/); assert.match(exos, /questions sur toute l’étape\. Il en faut/); });

/* ---------- « S'installer » ---------- */
test('« S’installer » : l’image suit le doigt, et le conseil dit dans quel sens', () => {
  for (const k of ['m', 'g', 'd']) {
    const doigt = 60, v = [doigt * GAIN[k][0], 0]; assert.equal(conseil(k, v), 'glisse à gauche', `${k} : l’image est partie à droite, on la ramène à gauche`);
    assert.equal(conseil(k, [0, 60 * GAIN[k][1]]), 'glisse vers le haut'); const r = [v[0] - doigt * GAIN[k][0], 0]; assert.ok(ecart(k, r) <= 1, 'le geste conseillé, de la même longueur, suffit');
  }
  assert.ok(GAIN.m[0] > 0 && GAIN.g[0] < 0 && GAIN.d[0] < 0, 'les rétros de côté tournent dans l’autre sens que celui du milieu'); assert.equal(conseil('siege', 0.2), 'trop loin'); assert.equal(conseil('siege', -0.1), 'trop près');
});
test('« S’installer » : chaque erreur est nommée, et « Corriger » garde ce qui est bon', () => {
  const v = { siege: AVANT.siege, m: [0, 0], g: AVANT.g, d: [0, 0], c: 1 }, B = bilanInstalle(v, ['m', 'c']); assert.deepEqual(B.lignes.filter(l => !l[1]).map(l => l[0]), ['Siège', 'Rétro gauche']); assert.ok(B.lignes.every(l => l[1] || l[2])); assert.equal(B.v, v);
  assert.equal(bilanInstalle({ siege: 0, m: [0, 0], g: AVANT.g, d: AVANT.d, c: 1 }, ['siege', 'm', 'g', 'd', 'c']).etoiles, 2, 'les deux rétros de côté ne comptent qu’une fois');
  assert.match(app, /commence\(L\.id, 'seul', false, true, B\.v\)/); assert.match(lis('src/app/installer.js'), /const bons = new Set\(repris \?/); assert.ok(REGLAGES.slice(0, 4).every(r => r.vrai), 'où ça se règle dans une vraie voiture'); assert.ok(JUSTE.g[0] > 0);
});
test('la planche change de hauteur : la fenêtre 3D se recale à chaque départ', () => { assert.match(app, /const recale = S => \{ syncRegion\(\);/); assert.equal((app.match(/recale\(S\);/g) || []).length, 2); });

/* ---------- la conduite ---------- */
test('le pied sur la mauvaise pédale : on le dit ; sans doigt à l’écran, on ne dit pas de le suivre', () => {
  assert.match(app, /Ça, c’est l’accélérateur\. Le frein est à gauche\./); assert.match(app, /else aideTenue\(S, k === 'gaz' \? 'Pas besoin d’accélérer\.' : 'Attends encore un peu\.'\)/);
});
test('les distances se lisent, et la zone orange se voit aussi sans aide', () => {
  const p = new Function('return ' + app.match(/export const paliers = (.*);/)[1])(), vus = []; for (let d = 60; d > 0.4; d -= 0.2) { const x = p(d); if (vus[vus.length - 1] !== x) vus.push(x); }
  assert.ok(vus.length <= 12, vus.join()); assert.ok(vus.every((x, i) => !i || x < vus[i - 1])); assert.match(app, /z: zoneDe\(g\) \? \[g\.vise, zoneDe\(g\)\] : null/);
});
test('une leçon qu’on quitte ne touche plus à la voiture de la suivante', () => { const v = app.slice(app.indexOf('function vitrine('), app.indexOf('const debut =')); assert.equal((v.match(/onTick\(dt => \{ if \(!live\(\)\) \{ off\(\);/g) || []).length, 4); });
test('le permis blanc : perdu se dit tout de suite, on confirme avant de partir, et l’élève donne le départ', () => {
  assert.match(app, /perdu = !fini && !P\.force && n - juste > tot - PERMIS_OK/); assert.match(app, /Finir quand même/); assert.match(app, /Quitter le permis blanc \?/); assert.match(app, /Touche la route quand tu es prêt\./); assert.match(app, /S\.suit = dt => \{ if \(S\.intro \|\| depasse\(\)\) return;/);
});

/* ---------- la vidéo, l'accueil, l'arrivée ---------- */
test('la vidéo : la ligne avance, le temps qui reste ne se colle pas aux sous-titres', () => {
  const p = lis('src/app/player.js'); assert.match(p, /classList\.remove\('vide'\)/); assert.match(p, /`reste \$\{Math\.max\(1, Math\.ceil/); assert.match(html, /class="c-reste num" id="tTot"/); assert.match(css, /\.dock \.scrub \.c-reste\{[^}]*bottom:calc\(100% \+ 1px\)/); assert.match(css, /\.tracktip b\{[^}]*color:var\(--encre-n\)/, 'le titre n’est plus blanc sur blanc');
});
test('à l’accueil, ce que dit Plot se lit partout, sous lui ; la bulle fermée, il se tait', () => {
  assert.ok(html.indexOf('id="homeCoach"') > html.indexOf('id="ncCarte"')); assert.ok(!/\.ac-bulle\{display:none\}/.test(lis('src/nu.css'))); assert.match(lis('src/app/coach.js'), /host\.hidden = true; taire\(\);/);
});
test('à l’arrivée, la deuxième question vient avec son panneau', () => assert.match(lis('src/app/neige.js'), /await wait\(calme\(\) \? 0 : 1550\);/));
test('sur la route des cours, on avance aussi en balayant de côté', () => assert.match(lis('src/app/parcours3d.js'), /MONDE\.glisse\(sx > sy \* 1\.2 \? dx : -dy\)/));
