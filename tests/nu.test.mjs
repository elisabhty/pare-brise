// La mise en page « nue » (décembre 2026) : moins d'écriture, moins de cadres. Ce que vingt regards d'experts ont fixé, gardé par des tests.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const lis = f => fs.readFileSync(f, 'utf8'), html = lis('src/index.html'), nu = lis('src/nu.css'), J = fs.readdirSync('src/app').filter(f => f.endsWith('.js')), tout = J.map(f => lis('src/app/' + f)).join('\n');
const ecran = id => html.match(new RegExp(`id="s-${id}"[\\s\\S]*?</section>`))[0];

test('un seul bouton plein par écran', () => {
  ['salle', 'parcours', 'fiche', 'entrainer', 'pieges', 'serie'].forEach(id => assert.ok((ecran(id).match(/class="btn"/g) || []).length <= 1, id));
});
test('la 3D va jusqu’au bord : accueil, cours, fiche, s’entraîner, mon examen, décodeur, arrivée', () => {
  ['salle', 'parcours', 'fiche', 'entrainer', 'jourj', 'decodeur', 'bienvenue'].forEach(id => assert.match(ecran(id), /<div class="view3d" id="v-/, id));
  assert.match(nu, /#s-salle,#s-parcours,#s-fiche,#s-entrainer\{padding:0/); assert.match(nu, /#s-jourj\{padding:0/); assert.match(nu, /#s-decodeur\{padding:0/);
});
test('une ligne : un nom, une seule chose à droite, pas de sous-titre', () => {
  const r = lis('src/app/nu.js'); assert.ok(!/<small/.test(r));
  ['screens', 'planning', 'profil', 'fete', 'nouveautes', 'lire', 'duel', 'decoder'].forEach(f => assert.ok(!/<small(?! aria-hidden)/.test(lis(`src/app/${f}.js`)), f));
});
test('plus de cartes : ni verre, ni ombre portée sur les pages', () => {
  assert.ok(!/class="[^"]*\bglass\b/.test(['screens', 'planning', 'profil', 'fete', 'jourj', 'lire', 'nouveautes', 'duel', 'decoder', 'serie'].map(f => lis(`src/app/${f}.js`)).join('\n')));
  ['salle', 'parcours', 'planning', 'fiche', 'entrainer', 'jourj', 'pieges', 'lexique', 'nouveautes', 'decodeur', 'serie'].forEach(id => assert.ok(!/\bglass\b/.test(ecran(id)), id));
});
test('l’arrivée tient en trois pages : Plot, pour quoi, ton prénom', () => {
  const p = lis('src/app/profil.js'); assert.match(p, /const STEPS = \['bienvenue', 'but', 'qui'\];/);
  assert.ok(!/obHint|ob-dots/.test(p), 'ni points de progression, ni consigne'); assert.ok(/pseudoAuto/.test(p) && /!\(p\.prenom \|\| p\.cree\)/.test(p), 'le prénom est facultatif, le pseudo se crée tout seul');
});
test('une pratique démarre d’un toucher, sans page de présentation', () => {
  assert.match(lis('src/app/exos.js'), /if \(rp \|\| \(ex\.meca === 'examen' && !test && ex\.mode !== 'blanc'\)\) \{ stopRun\(\); titre\(ex\); start\(ex, rp\); \} else intro\(ex\);/);
});
test('la suite se décide à un seul endroit', () => { assert.equal((tout.match(/function laSuite\(/g) || []).length, 1); });
test('une explication : une phrase, puis « Pourquoi ? » ; elle ne redit pas la réponse', async () => {
  const x = lis('src/app/exos.js'); assert.ok(x.includes('Pourquoi ?') && !x.includes('En savoir plus'));
  const src = x.slice(x.indexOf('const motsDe ='), x.indexOf('export const explique')).replace('export function', 'function'), f = new Function(src + '; return sansRedite;')();
  assert.equal(f('Attendre de voir assez loin : pour doubler, il te faut voir la route libre.', ['Attendre de voir assez loin']), 'Pour doubler, il te faut voir la route libre.');
  assert.equal(f('0,2 g/L : un seul verre peut suffire.', ['un litre']), '0,2 g/L : un seul verre peut suffire.');
  assert.equal(f('Ralentis : un piéton peut surgir.', []), 'Ralentis : un piéton peut surgir.');
});
test('les textes masqués restent lus par VoiceOver', () => { assert.match(nu, /\.vo\{position:absolute!important;width:1px;height:1px/); assert.ok(html.includes('class="vo"')); });
