// Le cours se conduit : chaque idée commence par un geste, et l'image montre toujours ce dont on parle.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const lire = f => fs.readFileSync(f, 'utf8'), v = lire('src/app/vivre.js'), exos = lire('src/app/exos.js'), player = lire('src/app/player.js');
const cours = fs.readdirSync('content/vivre').map(f => JSON.parse(lire(path.join('content/vivre', f))));

test('les limites du cours sur les vitesses sont les bonnes', () => {
  const E = cours.find(c => c.cours === 'vitesses').etapes, bon = (env, meteo, f = () => true) => E.filter(e => e.geste === 'vitesse' && e.decor.env === env && (e.decor.meteo || 'jour') === meteo && f(e)).map(e => e.bon);
  assert.deepEqual(bon('ville', 'jour'), [50, 30]); assert.deepEqual(bon('route', 'jour'), [80, 90]);
  assert.deepEqual(bon('autoroute', 'jour'), [110, 130, 110]);          // muret, autoroute, permis probatoire
  assert.deepEqual(bon('autoroute', 'pluie'), [110]); assert.deepEqual(bon('autoroute', 'brouillard'), [50]);
  // une limite que la route ne dit pas toute seule a son panneau sous les yeux
  E.filter(e => e.borne).forEach(e => assert.ok(e.decor.signaux.some(s => s[0] === e.borne), e.ctx));
});
test('on agit avant qu’on explique, et une étape se lit d’un coup d’œil', () => {
  cours.forEach(c => c.etapes.forEach((e, i) => {
    const w = `${c.cours} ${i + 1}`; assert.ok(['vitesse', 'trouve', 'frein'].includes(e.geste), w);
    assert.ok(e.ctx.length <= 60, `${w} : situation trop longue`); assert.ok(e.q.length <= 60, `${w} : consigne trop longue`); assert.ok(e.regle.length <= 80, `${w} : règle trop longue`);
  }));
});
test('ce qui est raté se corrige avec le même geste, et revient à la fin', () => {
  assert.match(v, /Mets-toi à \$\{e\.bon\}/); assert.match(v, /X\.tick\(\(\) => a === e\.bon\)/); assert.match(v, /Encore une fois/);
});
test('la réglette marche au clavier et avec VoiceOver', () => { assert.match(v, /<input type="range" class="vv-r"[^>]*aria-label="Ma vitesse"/); assert.match(v, /aria-valuetext/); });
test('quitter un cours arrête tout ce qui suivait la route', () => {
  assert.match(exos, /suivre\(f\) \{ const off = W\.onTick\(f\); unsubs\.push\(off\)/); assert.ok(!/W\.onTick\(/.test(v), 'dans un cours, on passe par X.suivre');
});
test('la vidéo d’un cours n’a plus qu’une vue : le poste de conduite ne cache plus la route', () => {
  assert.ok(!/cycleView|VUES/.test(player)); assert.ok(!lire('src/index.html').includes('id="rView"')); assert.match(player, /View\.cam = null; store\.set\('vue', null\)/);
});
