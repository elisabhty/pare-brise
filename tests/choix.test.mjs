// Mélange des choix à l'affichage : l'écran montre une permutation, le contenu garde ses index.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { ordreChoix } from '../src/app/util.js';

test('ordreChoix renvoie une permutation des index d’origine, pour 2 à 4 choix', () => {
  for (const n of [2, 3, 4]) for (let essai = 0; essai < 200; essai++) {
    const o = ordreChoix(n);
    assert.deepEqual([...o].sort(), Array.from({ length: n }, (_, k) => k));
  }
  assert.deepEqual(ordreChoix(1), [0]);
  assert.deepEqual(ordreChoix(0), []);
});

test('ordreChoix mélange vraiment : toutes les positions de la bonne réponse sortent', () => {
  const positions = new Set();
  for (let essai = 0; essai < 500; essai++) positions.add(ordreChoix(3).indexOf(1));   // bonne réponse d’origine en B
  assert.deepEqual([...positions].sort(), [0, 1, 2]);
});

test('remappage : cocher la bonne réponse à l’écran redonne son index du contenu, lettre de la position', () => {
  // tirage déterministe : l’ordre affiché est [2, 0, 1], la bonne réponse d’origine (index 1) est en position C
  const tirages = [0.4, 0];
  const ordre = ordreChoix(3, () => tirages.shift());
  assert.deepEqual(ordre, [2, 0, 1]);
  const choix = ['faux A', 'juste', 'faux C'], bonnes = [1];
  const affiche = ordre.map((k, pos) => ({ lettre: 'ABCD'[pos], texte: choix[k], k }));   // data-k = k, comme à l’écran
  const coche = affiche.find(a => a.texte === 'juste');
  assert.equal(coche.lettre, 'C');
  assert.deepEqual([coche.k], bonnes);   // la correction compare les index du contenu : juste
  assert.equal('ABCD'[ordre.indexOf(bonnes[0])], 'C');   // la lettre annoncée en correction est celle vue
});

test('série, pratique/blanc, défis et quiz de cours affichent leurs choix via ordreChoix', () => {
  for (const f of ['serie', 'exos', 'player']) {
    const src = fs.readFileSync(`src/app/${f}.js`, 'utf8');
    assert.ok(src.includes('ordreChoix('), `${f}.js ne mélange pas ses choix`);
    assert.ok(src.includes('data-k="${k}"') || src.includes('data-i="${i}"'), `${f}.js ne garde pas l’index d’origine`);
  }
});
