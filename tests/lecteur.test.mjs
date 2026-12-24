/* Le lecteur de leçon (24 décembre 2026, d'après les retours d'Elisa sur son iPhone) : 5 secondes en arrière, la leçon qui se fige
   quand on quitte l'appli, plus de zoom sans le vouloir, et chaque panneau nommé a sa scène, devant nous. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
const lis = f => readFileSync(new URL('../' + f, import.meta.url), 'utf8');
const lecteur = lis('src/app/player.js'), scenes = lis('src/app/scenes.js'), page = lis('src/index.html'), css = lis('src/volant.css');
const cours = readdirSync(new URL('../content/cours', import.meta.url)).filter(f => f.endsWith('.json')).map(f => JSON.parse(lis('content/cours/' + f)));

test('chaque panneau nommé par la voix est planté dans la scène du moment', () => {
  let n = 0;
  for (const c of cours) c.scenes.forEach((s, i) => {
    if (!['famille', 'panneaux'].includes(s.type)) return;
    assert.ok(s.decor, `${c.id} écran ${i} : pas de scène`);
    s.panneaux.forEach((id, k) => {
      if (id.startsWith('X_')) return; n++;
      const p = s.sync ? s.sync[k] : 0, plan = (s.plans || []).filter(q => q.p <= p + 0.02).pop(), d = plan ? plan.decor : s.decor, vus = [...(d.signaux || []).map(q => q[0]), ...(d.loupes || []).flatMap(q => q.signe || [])];
      // un panneau dit juste avant le changement d'image compte aussi : l'image suivante le montre
      const suite = (s.plans || []).find(q => q.p > p && q.p - p < 0.9); if (suite) vus.push(...(suite.decor.signaux || []).map(q => q[0]));
      assert.ok(vus.some(v => v.split(':')[0] === id.split(':')[0]), `${c.id} écran ${i} : ${id} nommé, mais la scène montre ${vus.join(' ') || 'rien'}`);
    });
  });
  assert.ok(n > 45, `${n} panneaux`);
});
test('l’heure de la leçon s’arrête, repart, et avance d’un coup dans l’ordre', async () => {
  const H = await import('../src/app/horloge.js'); const dit = [];
  H.arrete(); const t = H.heure(); H.plusTard(() => dit.push('b'), 900); H.plusTard(() => dit.push('a'), 300);
  await new Promise(r => setTimeout(r, 30)); assert.equal(H.heure(), t); assert.deepEqual(dit, []);
  H.saute(1000); assert.deepEqual(dit, ['a', 'b']); assert.equal(H.heure(), t + 1000);
  H.repart(40); assert.equal(H.heure(), t + 1000); await new Promise(r => setTimeout(r, 90)); assert.ok(H.heure() > t + 1010); H.arrete();
});
test('tout ce qui suit la voix prend l’heure de la leçon', () => {
  const i = scenes.indexOf('function beatPlans'), j = scenes.indexOf('export const TYPES'), k = scenes.indexOf('async function playSteps'), l = scenes.indexOf('/* un usager qui apparaît');
  [scenes.slice(i, j), scenes.slice(k, l)].forEach(b => assert.ok(!/setTimeout\(|performance\.now|[^.\w]wait\(/.test(b)));
});
test('5 secondes en arrière et en avant, au bouton, au double toucher et au clavier', () => {
  assert.match(page, /id="cPrev" aria-label="Revenir 5 secondes en arrière"/); assert.match(page, /id="cNext" aria-label="Avancer de 5 secondes"/);
  assert.match(lecteur, /decale\(-5000\)/); assert.match(lecteur, /decale\(side \* 5000\)/); assert.match(lecteur, /sceneBeat\(sc, q, this\.ctx, T\); await this\.eclair/);
});
test('quitter l’appli arrête la leçon ; la reprise garde la même image', () => { assert.match(lecteur, /visibilitychange', dehors/); assert.match(lecteur, /freeze\(\) \{\s*this\.sil = null; regle\(1\); arrete\(\);/); assert.match(lecteur, /this\.unfreeze\(this\.vraie/); });
test('un doigt qui traîne ne bouge pas la vue : glisser et pincer n’agissent que dans « 360° »', () => {
  const b = lecteur.slice(lecteur.indexOf("v.addEventListener('pointerdown'"), lecteur.indexOf('// les outils : rangés')); assert.ok(!/explore\(true\)/.test(b)); assert.ok(!/immersif|toggleChrome/.test(lecteur)); assert.match(css, /html,body,#app\{touch-action:pan-x pan-y\}/);
});
test('« p4+2.8 » puis « p4+2.9 » : un dixième de seconde d’écart, compté depuis le début de la phrase', () => { assert.match(scenes, /now\(\) - debut\[\+m\[1\]\] >= \+\(m\[2\] \|\| 0\)/); });
test('quitter la leçon est en haut à droite : rien ne s’empile au-dessus du panneau', () => { assert.match(css, /#s-cours \.topbar\{justify-content:flex-end/); });
