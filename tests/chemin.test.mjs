/* Le chemin (25 décembre 2026). Elisa : « C'est pas clair du tout, le suivi des leçons, l'ordre. » Une seule règle dit où l'on en est, la
   même pour le code, la conduite, l'accueil et le planning ; et l'ordre des cours est écrit à un seul endroit. */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { validate } from '../scripts/validate.mjs';
import { etat, part, temps, ici, apres, etapes, reste, questionsBilan, N_BILAN, BILAN_OK } from '../src/app/chemin-core.js';
import { buildOrder } from '../src/app/planning-core.js';
import { suite } from '../src/app/suite-core.js';
import { bilanInstalle, REGLAGES, JUSTE, AVANT } from '../src/app/installer-core.js';
import { leconsDe, ETAPES_C } from '../src/app/lecons.js';
const lis = f => fs.readFileSync(f, 'utf8');
const { data, errors } = validate('.'), P = data.parcours, ordre = P.flatMap(e => e.cours);
const L0 = (id, o = {}) => ({ id, titre: id, un: false, deux: false, refaire: false, encours: false, part: 0, t: 0, ...o }), fait = { un: true, deux: true }, B = (id, o = {}) => L0(id, { bilan: true, ...o });

test('le parcours : huit étapes, chaque cours une seule fois, de trois à six par étape', () => {
  assert.deepEqual(errors, []); assert.equal(P.length, 8); assert.equal(ordre.length, 35); assert.equal(new Set(ordre).size, 35);
  for (const e of P) { assert.ok(e.cours.length >= 3 && e.cours.length <= 6, e.nom); assert.ok(e.nom.length <= 22, e.nom); }
  assert.equal(ordre[0], 'panneaux'); assert.equal(ordre[34], 'demarches-conducteur');   // sa fin dit « tu as vu tout le programme »
});
test('le numéro d’un cours est sa place, et la voix dit le bon numéro', () => {
  for (const c of data.cours) { assert.equal(ordre.indexOf(c.id) + 1, c.ordre, c.id); for (const x of JSON.stringify(c.scenes).matchAll(/Cours numéro (\d+)/g)) assert.equal(+x[1], c.ordre, c.id); }
  const tout = data.cours.map(c => c.scenes.map(s => s.dire).join(' ')).join(' ') + JSON.stringify(data.exercices) + JSON.stringify(data.questions); assert.ok(!/(au|du) cours \d|\(cours \d/.test(tout), 'un renvoi par numéro : il devient faux dès que l’ordre change');
});
test('les titres tiennent sur une ligne', () => { for (const c of data.cours) assert.ok(c.titre.length <= 24, `${c.titre} : ${c.titre.length}`); for (const c of data.cours) assert.equal(data.exercices.find(e => e.id === 'p-' + c.id).titre, c.titre, 'la pratique porte le nom de son cours'); });

test('trois signes : creux, à moitié, plein', () => {
  assert.deepEqual([L0('a'), L0('a', { part: 0.3 }), L0('a', { un: true }), L0('a', fait)].map(etat), ['todo', 'entame', 'moitie', 'fait']);
  assert.deepEqual([L0('a'), L0('a', { part: 0.4 }), L0('a', { un: true }), L0('a', fait)].map(part), [0, 0.2, 0.5, 1]); assert.deepEqual([L0('a'), L0('a', { un: true }), L0('a', fait)].map(temps), [1, 2, 0]);
});
test('où il en est : le premier qui n’est pas fait, dans l’ordre', () => {
  assert.equal(ici([L0('a'), L0('b')]), 0); assert.equal(ici([L0('a', fait), L0('b'), L0('c')]), 1);
  assert.equal(ici([L0('a', { un: true }), L0('b')]), 0, 'la pratique d’abord, puis le cours suivant');
  assert.equal(ici([L0('a', fait), L0('b', fait)]), -1);
});
test('une pratique ratée ne retient personne ; elle revient quand tout le reste est fait', () => {
  const L = [L0('a', { un: true, refaire: true }), L0('b'), L0('c')]; assert.equal(ici(L), 1); assert.equal(ici([L[0], L0('b', fait), L0('c', fait)]), 0);
});
test('ce qu’il a commencé passe devant, le plus récent d’abord ; un simple coup d’œil ne compte pas', () => {
  assert.equal(ici([L0('a'), L0('b'), L0('c', { encours: true, part: 0.4, t: 5 })]), 2); assert.equal(ici([L0('a'), L0('b', { encours: true, t: 9 }), L0('c', { encours: true, t: 5 })]), 1); assert.equal(ici([L0('a'), L0('c', { part: 0.1, t: 5 })]), 0);
  assert.match(lis('src/app/parcours.js'), /pt >= 0\.2/);
});
test('le bilan ferme l’étape, mais n’arrête pas celui qui est déjà plus loin', () => {
  assert.equal(ici([L0('a', fait), B('x'), L0('b')]), 1); assert.equal(ici([L0('a', fait), B('x'), L0('b', { un: true }), L0('c')]), 2); assert.equal(ici([L0('a', fait), B('x', { refaire: true }), L0('b')]), 2); assert.equal(ici([L0('a', fait), B('x'), L0('b', fait)]), 1);
});
test('ce qui vient après, et ce qui reste à faire', () => {
  const L = [L0('a', { un: true }), L0('b', fait), L0('c')]; assert.equal(apres(L, 0).id, 'c'); assert.equal(apres(L, 2), null);
  assert.equal(reste(L0('a', { un: true }), ['Vidéo', 'Pratique']), 'Pratique à faire'); assert.equal(reste(L0('a', { un: true, refaire: true }), ['Vidéo', 'Pratique']), 'Pratique à refaire'); assert.equal(reste(L0('a'), ['Vidéo', 'Pratique']), ''); assert.equal(reste(L0('a', fait), ['Vidéo', 'Pratique']), '');
});
test('une étape est faite quand ses leçons et son bilan le sont', () => {
  const E = [{ id: 'e1', nom: 'Un', ids: ['a', 'x'] }, { id: 'e2', nom: 'Deux', ids: ['b', 'y'] }], L = [L0('a', fait), B('x', fait), L0('b'), B('y')], R = etapes(E, L);
  assert.deepEqual(R.map(e => [e.num, e.etat, e.faites, e.total]), [[1, 'fait', 1, 1], [2, 'ici', 0, 1]]); assert.notEqual(etapes(E, [L0('a', fait), B('x'), L0('b', fait), B('y')])[0].etat, 'fait', 'il reste le bilan');
});
test('le bilan : dix questions, un cours après l’autre, les moins sues d’abord', () => {
  const c = (n, k) => ({ ids: Array.from({ length: k }, (_, i) => ({ id: n + i, box: i % 3, r: i })) }), Q = questionsBilan([c('a', 14), c('b', 10), c('c', 14)]);
  assert.equal(Q.length, N_BILAN); assert.equal(new Set(Q).size, 10); assert.deepEqual(Q.slice(0, 3), ['a0', 'b0', 'c0']); for (let i = 1; i < 10; i++) assert.notEqual(Q[i][0], Q[i - 1][0], 'on mélange les cours');
  assert.equal(BILAN_OK, 8); for (const e of P) { const n = e.cours.reduce((a, id) => a + data.exercices.find(x => x.id === 'p-' + id).situations.length, 0); assert.ok(n >= 3 * N_BILAN, `${e.nom} : ${n} questions, trop peu pour changer d’une fois sur l’autre`); }
});

test('le planning suit le même ordre, et chaque étape finit par son bilan', () => {
  const C = data.cours.slice().sort((a, b) => a.ordre - b.ordre), O = buildOrder(C, { seriesOf: () => [], exosOf: c => [{ id: 'p-' + c.id }], minCours: () => 4, minSerie: () => 4, minExo: () => 6, bilanDe: c => { const e = P.find(x => x.cours[x.cours.length - 1] === c.id); return e ? e.id : null; } }).map(o => o.id);
  assert.deepEqual(O.filter(x => x[0] === 'c').map(x => x.slice(2)), ordre); assert.deepEqual(O.filter(x => x[0] === 'e').map(x => x.slice(2)), P.map(e => e.id));
  for (const e of P) assert.equal(O[O.indexOf('e:' + e.id) - 1], 'x:p-' + e.cours[e.cours.length - 1]); for (const n of [1, 2]) assert.equal(O[O.indexOf('b:' + n) - 1][0], 'e', 'un examen blanc tombe au bout d’une étape'); assert.equal(new Set(O).size, O.length);
  assert.match(lis('src/app/planning.js'), /p\.ordre !== sig/);   // un planning fait avant le nouvel ordre est replacé, sans perdre ce qui est fait
});
test('l’accueil propose le bilan quand l’étape est finie', () => {
  const s = suite({ jj: {}, coursTotal: 35, coursVus: 3, bilan: { num: 1, nom: 'Lire la route', refaire: false }, prochain: {} }); assert.equal(s.k, 'bilan'); assert.equal(s.titre, 'Bilan : Lire la route'); assert.match(s.sur, /Étape 1 · 10 questions/);
  assert.equal(suite({ jj: {}, coursTotal: 35, coursVus: 3, pratique: true, bilan: { num: 1, nom: 'x' } }).k, 'pratique');
});
test('une seule source : plus personne ne recalcule « où il en est » de son côté', () => {
  for (const f of ['screens.js', 'coach.js', 'parcours3d.js']) { const s = lis('src/app/' + f); assert.match(s, /from '\.\/parcours\.js'/, f); assert.ok(!/coursActuel/.test(s), f); } assert.ok(!/coursActuel/.test(lis('src/app/progress.js')));
});
test('la même frise et les mêmes deux temps pour le code et pour la conduite', () => {
  for (const f of ['screens.js', 'auvolant.js']) { const s = lis('src/app/' + f); for (const x of ['poseFrise(', 'deuxTemps(', 'ensuite(', 'ouvreChemin(']) assert.ok(s.includes(x), `${f} : ${x}`); }
  const c = lis('src/app/chemin.js'); assert.match(c, /aria-current/); assert.match(c, /aria-expanded/); assert.match(c, /tu en es là/);
});
test('les bornes disent la même chose que la liste : ni vert, ni rouge', () => { const m = lis('src/engine/monde.js'), t = m.match(/const TETE = \{[^}]+\}/)[0]; assert.match(t, /fait: \[0x0A66FF, 0x0A66FF\], moitie: \[0x0A66FF, 0xDCE5F2\], cours: \[0xFF9A3D/); assert.ok(!/0x22A862/.test(m)); });
test('Plot roule à droite, et les voitures d’en face passent à gauche', () => { const m = lis('src/engine/monde.js'); assert.match(m, /cote1\(pos, VOIE\)/); assert.match(m, /cote1\(u\.d, -VOIE, g\.position\)/); });

test('la conduite : trois étapes, « S’installer » en premier, et un permis blanc au bout', () => {
  assert.deepEqual(ETAPES_C.map(e => e.id), ['bases', 'garer', 'manoeuvrer']); for (const m of ['auto', 'manuelle']) { const L = leconsDe(m); assert.equal(L[0].id, 'installer'); let k = 0; for (const l of L) { const i = ETAPES_C.findIndex(e => e.id === l.groupe); assert.ok(i >= k, l.id); k = i; } }
  const a = lis('src/app/auvolant.js'); assert.match(a, /PERMIS = 'bilan:permis', PERMIS_OK = 3/); assert.match(a, /if \(S\.blanc && reprise\) \{ rateBlanc\(S, t\); return; \}/); assert.match(a, /if \(S\.blanc\) on = false;/);
});
test('« S’installer » : siège, rétros, ceinture ; bouger le siège après ses rétros se paie', () => {
  assert.deepEqual(REGLAGES.map(r => r.k), ['siege', 'm', 'g', 'd', 'c']); const bon = { siege: 0, m: [0, 0], g: [0, 0], d: [0, 0], c: 1 }, tout = ['siege', 'm', 'g', 'd', 'c'];
  assert.deepEqual([bilanInstalle(bon, tout).etoiles, bilanInstalle(bon, tout).ok], [3, true]); assert.equal(bilanInstalle(bon, ['m', 'g', 'd', 'siege', 'c']).etoiles, 2); assert.equal(bilanInstalle({ ...bon, c: 0 }, tout).ok, false); assert.equal(bilanInstalle({ ...bon, siege: 0.2 }, tout).ok, false);
  const avant = bilanInstalle({ ...AVANT, c: 0 }, []); assert.equal(avant.lignes.filter(l => l[1]).length, 0, 'au départ, rien n’est réglé'); assert.ok(JUSTE.siege >= 0.03 && JUSTE.siege <= 0.06);
});
