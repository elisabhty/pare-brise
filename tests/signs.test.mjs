// Vérifie la bibliothèque de panneaux.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { sign, meta, isSign, factory, REFLEX_POOL, FAM, genericInner, decoupe, CONTOURS } from '../src/app/signs.js';

test('chaque panneau du jeu réflexe se dessine et a une famille', () => {
  for (const id of REFLEX_POOL) {
    const svg = sign(id);
    assert.ok(svg.startsWith('<svg') && svg.length > 200, id);
    assert.ok(!svg.includes('undefined'), id);
    assert.ok(FAM[meta(id).reflex], `${id} : famille réflexe inconnue`);
  }
});

test('les panneaux paramétrés affichent leur valeur', () => {
  assert.ok(sign('B14:90').includes('data-t="90"'));
  assert.ok(sign('B14:130').includes('data-t="130"'));
  assert.equal(meta('B14:110').n, 'Limitation à 110');
  assert.ok(sign('EB10:LYON').includes('data-t="LYON"'));
});

test('un identifiant inconnu est refusé', () => {
  assert.equal(isSign('B99'), false);
  assert.equal(isSign('AB4'), true);
});

test('la fabrique 3D produit des SVG de 512 px', () => {
  assert.ok(factory('AB6').includes('width="512"'));
  assert.ok(factory('GEN:octo:rouge').includes('STOP'));
});

test('le décodeur couvre toutes les combinaisons forme × couleur', () => {
  for (const s of ['tri', 'cercle', 'carre', 'octo', 'triBas', 'losange'])
    for (const c of ['rouge', 'bleu', 'jaune', 'barre']) assert.ok(genericInner(s, c).length > 50, `${s}-${c}`);
});

test('les panneaux suivent les modèles officiels', () => {
  const n = (id, re) => (sign(id).match(re) || []).length;
  // fin de limitation, fin d'interdictions, fin de priorité : une seule bande noire épaisse
  for (const [id, ep] of [['B31', 13], ['B33:70', 13], ['AB7', 10.6]]) assert.ok(sign(id).includes(`stroke-width="${ep}"`), id);
  // zone 30 : panneau vertical à bord rouge ; sortie de zone : « FIN DE ZONE », bord noir
  assert.equal(decoupe('B30'), 'zone'); assert.ok(sign('B30').includes('data-t="ZONE"')); assert.ok(sign('B51').includes('data-t="FIN"'));
  // aucun texte ne dépend d'une police absente de l'image
  for (const id of ['B14:50', 'AB4', 'B30', 'EB10:LYON', 'A16', 'B52']) assert.equal(n(id, /<text/g), 0, id);
  assert.equal(meta('B211').code, 'B21c1'); assert.equal(meta('C107').code, 'C207');
});
test('chaque panneau a une découpe connue du moteur 3D', () => {
  for (const id of [...REFLEX_POOL, 'EB10:LYON', 'B30', 'B58', 'AB4', 'AB6', 'AB3a', 'GEN:tri:rouge', 'GEN:carre:barre', 'GEN:cercle:bleu']) assert.ok(CONTOURS[decoupe(id)], id);
});
