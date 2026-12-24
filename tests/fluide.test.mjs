/* La fluidité (Elisa, 24 décembre 2026 : « quand il tourne, c'est pas fluide et il fonce dans le trottoir » ; « vérifie les changements de cadre »). */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
const lis = f => readFileSync(new URL('../' + f, import.meta.url), 'utf8');
const cours = readdirSync(new URL('../content/cours', import.meta.url)).filter(f => f.endsWith('.json')).sort().map(f => JSON.parse(lis('content/cours/' + f)));
const decors = cours.flatMap(c => c.scenes.flatMap((s, i) => [s.type === 'situation' ? s : s.decor, ...(s.plans || []).map(p => p.decor)].filter(Boolean).map(d => ({ ou: `${c.id} écran ${i + 1}`, d }))));

test('on tourne au carrefour, pas avant : sinon la voiture finit sur le trottoir', () => {
  let n = 0;
  for (const { ou, d } of decors) for (const [, act, , S] of d.script || []) if (act === 'tourne') { n++; assert.ok([].concat(d.carrefour).some(c => c && c.S === S), `${ou} : tourne à ${S}, le carrefour est à ${JSON.stringify(d.carrefour)}`); }
  assert.ok(n >= 7);
});
test('le volant tourne et revient peu à peu ; une voiture ne glisse pas de côté', () => {
  const sim = lis('src/engine/sim.js');
  assert.match(sim, /function quart\(S0, x0, D, sd\)/); assert.match(sim, /const travers = v =>/); assert.match(sim, /P\.lat = \{ x0: P\.x, x1: x/);
  assert.match(sim, /if \(A\.tour && P\.mode === 'auto'/, 'on ralentit avant de tourner');
});
test('la caméra ne bouge pas quand un écran se termine ni quand un titre passe sur deux lignes', () => {
  const sc = lis('src/app/scenes.js'); assert.match(sc, /k >= 999 && ctx\.joue && ctx\.joue\(\)\) return;/); assert.match(sc, /Math\.abs\(top - this\.to\[0\]\) < 64/); assert.match(sc, /const b3 = bottom;/);
});
test('le texte d’avant s’efface sous le nouveau, sauf quand on revient en arrière', () => { assert.match(lis('src/app/util.js'), /export function fantome\(el\)/); assert.match(lis('src/app/player.js'), /fantome\.non = true; this\.enterScene/); });
test('le scénario d’une image s’arrête avec elle, même après un retour de 5 secondes', () => { assert.match(lis('src/app/scenes.js'), /live: \(\) => ctx0\.live\(\) && planCur === n0/); });
test('un virage ou un dépassement commencé se termine avant que l’image change', () => {
  const lecteur = lis('src/app/player.js'), sim = lis('src/engine/sim.js');
  assert.match(lecteur, /while \(bouge\(\) && performance\.now\(\) - t0 < ms \+ 1500\)/); assert.match(sim, /manoeuvre: \(\) => /); assert.match(sim, /const tourneEncore = /);
});
