// « Au volant » (décembre 2026) : la route en haut, le tableau de bord en bas, et une image qui ne grossit ni ne rapetisse jamais.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const lis = f => fs.readFileSync(f, 'utf8'), html = lis('src/index.html'), css = lis('src/volant.css'), exos = lis('src/app/exos.js'), sim = lis('src/engine/sim.js'), moteur = lis('src/engine/engine.js');
const ecran = id => html.match(new RegExp(`id="s-${id}"[\\s\\S]*?</section>`))[0];

test('avant une question, la caméra ne zoome pas : la fenêtre et l’échelle sont posées avant la première image', () => {
  // la planche est mesurée, puis la scène s'ouvre dans sa fenêtre définitive, échelle tenue
  assert.match(exos, /h = X\.haut = mesure\(html, cls, /); assert.match(exos, /function fenetre\(h, qcm = 0\)[^\n]*Engine\.tiens\(qcm \|\| true\)/);
  assert.match(moteur, /E\.tiens = on =>/); assert.match(moteur, /const rE = echelle &&/);
  // une seule caméra par situation, et pas de vol vers une autre : un fondu
  assert.match(exos, /const fixe = sc => \{[^\n]*camera: dedans\(cam\) \? 'question' : cam, puis: undefined/);
  assert.match(sim, /question: \(\) => \(\{ pos: /); assert.ok(!/W\.pose\([^,]+, 1100\)/.test(exos), 'plus de mouvement de caméra après la réponse');
  assert.ok(!/recadre\((?:700|1300)\)/.test(exos), 'les défis passent à la vue d’ensemble en fondu');
});
test('pendant la vidéo, la planche est en bas : la route prend l’écran, puis la question remonte sans zoom', () => {
  assert.match(exos, /X\.card\(html, cls, h\)/); assert.match(exos, /if \(video\) abaisse\(c, h\)/); assert.match(exos, /c\.classList\.remove\('regarde'\)/); assert.match(css, /\.xcard\.on\.regarde\{transform:translateY\(var\(--file/);
  assert.ok(!/xvol|const VOLANT/.test(exos + css), 'plus de volant vide à regarder'); assert.match(exos, /if \(h\) \{ fenetre\(h\); if \(apres\) apres\(\); \}/, 'l’échelle est celle de la question avant que la planche ne descende');
});
test('juste ou faux : un mot, une marque, et les réponses restent à leur place', () => {
  assert.match(exos, /\$\{ok \? 'Juste' : 'Faux'\}/); assert.match(css, /\.xcard \.xan\.dim,\.ex-opt\.dim\{display:grid!important/);
});
test('le même tableau de bord partout, avec un seul panneau par écran', () => {
  ['salle', 'parcours', 'planning', 'fiche', 'entrainer', 'jourj', 'decodeur', 'bienvenue'].forEach(id => { assert.match(ecran(id), /<div class="view3d" id="v-/, id); assert.match(ecran(id), /class="pied/, id); });
  assert.match(css, /--bleu:#0A45D0/);
});
test('la couleur : blanc sur bleu et second texte lisibles (WCAG AA)', () => {
  const l = h => { const c = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255).map(v => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; }, k = (a, b) => { const [x, y] = [l(a), l(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
  const v = n => css.match(new RegExp(`--${n}:(#[0-9A-F]{6})`))[1], mel = (a, b, t) => '#' + [1, 3, 5].map(i => Math.round(parseInt(a.slice(i, i + 2), 16) * t + parseInt(b.slice(i, i + 2), 16) * (1 - t)).toString(16).padStart(2, '0')).join('');
  assert.ok(k('#FFFFFF', v('bleu')) >= 7); assert.ok(k(v('second'), v('bleu')) >= 4.5); const touche = mel('#FFFFFF', v('bleu'), 0.15); assert.ok(k('#FFFFFF', touche) >= 4.5, 'sur une réponse'); assert.match(css, /\.xan i,\.ex-opt i\{color:#fff!important\}/, 'la lettre d’une réponse'); assert.ok(k(v('encre-b'), v('orange')) >= 4.5);
});
test('rouge et vert ne disent que juste et faux : ni pastille d’onglet, ni icône d’arrivée', () => {
  assert.ok(!html.includes('class="pt"')); assert.ok(!/fill="#1A9E54"|#E5263F/.test(lis('src/app/profil.js').split('export const BUTS')[1].split('];')[0]));
});
test('dehors, il est l’heure qu’il est : matin, jour, soir, nuit', () => {
  const m = lis('src/engine/monde.js'); ['matin', 'jour', 'soir', 'nuit'].forEach(h => assert.ok(new RegExp(`\\b${h}: \\{ h: `).test(m), h)); assert.match(lis('src/app/parcours3d.js'), /MONDE\.heure\(/);
});

test('la question arrive sur une image déjà posée : le regard se tourne pendant le freinage, jamais après', () => {
  const ex = fs.readFileSync('src/app/exos.js', 'utf8');
  assert.match(ex, /cadre\(X, sc, st, 900, 0\.45\); const arret = W\.slow\(0, 900\);/); assert.ok(!/pose\(1200\)/.test(ex));
  assert.ok(!/glideRegion\(/.test(ex.slice(ex.indexOf('async function showSheet'), ex.indexOf('const enVue'))), 'Plot ne grossit pas à vue');
});
test('la planche ne se répète pas : ni « Non : » sans question, ni la même phrase dans la bulle', () => {
  const ex = fs.readFileSync('src/app/exos.js', 'utf8');
  assert.match(ex, /\(\?:Non\|Oui\)/); assert.match(ex, /redit\(a\.texte\[1\], exp\) \? '' : a\.texte\[1\]/);
});

test('dans une série non plus : un panneau est montré tout de suite à sa place, sous le fondu, sans vol de caméra', () => {
  const eng = fs.readFileSync('src/engine/engine.js', 'utf8'), ex = eng.slice(eng.indexOf('async exam(ids)'), eng.indexOf('clearExam()'));
  assert.equal((ex.match(/fov: \d+ \}, 0\)/g) || []).length, 3); assert.ok(!/fov: \d+ \}, [1-9]/.test(ex));
});

test('à la correction, rien ne bouge : la place de la coche est gardée dès la question', () => {
  const css = fs.readFileSync('src/volant.css', 'utf8');
  assert.match(css, /\.xcard \.xan:not\(\.xsg\),[^{]*\.ex-opt\{grid-template-columns:24px minmax\(0,1fr\) 28px\}/);
  assert.match(css, /\.xan\.xsg>\.xan-e,[^{]*\{position:absolute/);
});
