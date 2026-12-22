/* La refonte 3D de décembre 2026 : parcours en 3D, poste de conduite, plateau de Plot, série, transitions sans flash. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const lis = f => fs.readFileSync(f, 'utf8');
const html = lis('src/index.html'), css = lis('src/styles.css'), nav = lis('src/app/nav.js'), exos = lis('src/app/exos.js'), fete = lis('src/app/fete.js'), moteur = lis('src/engine/engine.js'), sim = lis('src/engine/sim.js'), monde = lis('src/engine/monde.js'), parcours = lis('src/app/parcours3d.js'), profil = lis('src/app/profil.js');
const cours = fs.readdirSync('content/cours').map(f => JSON.parse(lis('content/cours/' + f)));

test('chaque cours a son paysage sur la route des 35 étapes', () => {
  const b = parcours.slice(parcours.indexOf('const BIOMES'), parcours.indexOf('export const rangActuel'));
  const biomes = new Set([...monde.matchAll(/'(ville|village|campagne|foret|montagne|neige)'/g)].map(m => m[1]));
  for (const c of cours) { const m = b.match(new RegExp(`['\\s{]${c.id}'?: '(\\w+)'`)); assert.ok(m, `${c.id} n’a pas de paysage`); assert.ok(biomes.has(m[1]), `${m[1]} inconnu du moteur`); }
});
test('l’accueil, les cours et l’arrivée partagent le même monde : pas de coupure de l’un à l’autre', () => {
  const src = fs.readdirSync('src/app').map(f => lis('src/app/' + f)).join('\n');
  for (const e of ['salle', 'parcours', 'bienvenue']) assert.match(src, new RegExp(`register\\('${e}', \\{ world: (MONDE \\? 'monde'|'monde')`), e);
});
test('un changement de monde se fait en fondu enchaîné ; le rideau sombre ne sert qu’au titre d’un cours', () => {
  assert.match(nav, /rideau = worldChange && prev && !opts\.noCurtain && \(!!opts\.slate \|\| !Engine\.xfade\)/);
  assert.match(nav, /if \(fondu\) Engine\.xfade\(/);
});
test('la carte d’une question ne peut plus être cachée par le minuteur de la carte précédente', () => {
  assert.match(exos, /function montreCarte\(c\) \{ clearTimeout\(tCarteX\)/);
  assert.match(exos, /hideCard: cacheCarte,/);
  assert.equal((exos.match(/\$\('#xCard'\); c\.classList\.remove\('on'\); setTimeout/g) || []).length, 0);
});
test('le poste de conduite : vraie 3D, et un rétroviseur qui montre l’arrière', () => {
  assert.match(sim, /buildCockpit\(/); assert.match(lis('src/engine/cockpit.js'), /WebGLRenderTarget/);
  assert.ok(!html.includes('class="dash'), 'plus de tableau de bord plat');
});
test('chaque geste demandé à Plot existe', () => {
  const p3 = lis('src/engine/plot3d.js'), gestes = ['coucou', 'joie', 'pouce', 'decu', 'pense', 'montre', 'surprise'];
  gestes.forEach(g => assert.ok(new RegExp(`\\b${g}\\b`).test(p3), g));
  for (const src of [exos, fete, parcours, profil, moteur, monde]) for (const m of src.matchAll(/plot\.joue\('(\w+)'\)/g)) assert.ok(gestes.includes(m[1]), m[1]);
});
test('la série : une fête par jour, un calendrier, un prochain palier', () => {
  assert.match(fete, /serieFetee/); assert.match(fete, /PALIERS/);
  assert.ok(html.includes('id="serieOv"') && html.includes('data-serie'));
});
test('tout mouvement se calme si l’iPhone le demande', () => {
  const calme = css.slice(css.lastIndexOf('@media (prefers-reduced-motion:reduce)'));
  for (const k of ['.screen.entre', '.tabbar::before', '.coach.nu', '.sr-fl', '.xcombo', '.sr-sem .neuf']) assert.ok(calme.includes(k), k);
  assert.match(lis('src/app/util.js'), /prefers-reduced-motion/);
});
test('chaque écran nouveau a un nom pour VoiceOver', () => {
  for (const id of ['acTouche', 'serieOv', 'pvCarte', 'stkPill', 'meBtn']) assert.ok(html.includes(`id="${id}"`), id);
  assert.match(html, /id="serieOv"[^>]*role="dialog"[^>]*aria-/);
});
test('aucun flou d’arrière-plan : il faisait sauter le haut de la 3D et alourdissait le défilement', () => {
  const fin = css.slice(css.indexOf("/* plus aucun flou d'arrière-plan"));
  const regle = fin.match(/([^{}]*)\{-webkit-backdrop-filter:none!important;backdrop-filter:none!important\}/); assert.ok(regle);
  for (const k of ['.glass', '.ibtn.glass', '.xmsg', '.seekflash']) assert.ok(regle[1].includes(k), k);
});
