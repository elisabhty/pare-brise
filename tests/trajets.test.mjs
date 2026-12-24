/* On conduit (décembre 2026) : un cours est un trajet, sans question ; la route répond. Et aucun cadre blanc sur la route. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
const lis = f => readFileSync(new URL('../' + f, import.meta.url), 'utf8');
const conduite = lis('src/app/conduite.js'), trajets = lis('src/app/trajets.js'), exos = lis('src/app/exos.js'), sim = lis('src/engine/sim.js'), css = lis('src/volant.css'), modeles = lis('src/engine/modeles.js');
const { TRAJETS, BILAN } = await import('../src/app/trajets.js');
const cours = readdirSync(new URL('../content/cours', import.meta.url)).filter(f => f.endsWith('.json')).map(f => JSON.parse(lis('content/cours/' + f)).id);
const phrases = [...trajets.matchAll(/dis\(([^;]*?)\)(?:;|\s)/g)].flatMap(m => [...m[1].matchAll(/['`]([^'`]{6,})['`]/g)].map(x => x[1]));

test('chaque trajet est celui d’un vrai cours, fait d’actes qui se jouent', () => {
  for (const [id, t] of Object.entries(TRAJETS)) { assert.ok(cours.includes(id), id); assert.ok(t.actes.length >= 3 && t.actes.every(a => typeof a === 'function')); assert.ok(t.minutes >= 2 && t.minutes <= 8); }
});
test('Plot ne pose aucune question, et rien n’est à valider', () => {
  assert.ok(phrases.length > 25, `${phrases.length} phrases lues`);
  phrases.forEach(p => { assert.ok(!p.includes('?'), p); assert.ok(p.length <= 72, `trop long : ${p}`); });
  assert.ok(!/\?['’`]/.test(trajets.replace(/\$\{[^}]*\}/g, '')), 'une question dans les aides'); assert.ok(!/Valider|xan|Juste|Faux/.test(conduite.replace(/\/\*[\s\S]*?\*\//g, '')));
});
test('le tableau de bord : volant, frein, accélérateur et deux clignotants, tous nommés', () => {
  ['aria-label="Clignotant à gauche"', 'aria-label="Clignotant à droite"', 'aria-label="Volant"', 'Frein</button>', 'Accélérer</button>'].forEach(x => assert.ok(conduite.includes(x), x));
  assert.match(css, /\.cd\{[^}]*touch-action:none/); assert.match(css, /-webkit-touch-callout:none/);
});
test('la route répond : klaxon sans clignotant, radar avec sa marge, et le message reste le temps d’être lu', () => {
  assert.match(conduite, /if \(!ok\) \{ Sound\.ui\('horn'\)/); assert.match(conduite, /Math\.max\(5, T\.lim \* 0\.05\)/); assert.match(conduite, /performance\.now\(\) < libre/);
});
test('tout ce que Plot note a sa ligne à la fin', () => { [...(trajets + conduite).matchAll(/noter\('(\w+)'/g)].forEach(m => assert.ok(BILAN[m[1]], m[1])); });
test('un trajet quitté se reprend, et ses commandes sont toujours débranchées', () => { assert.match(conduite, /K\.garder\(\{ rep: faits/); assert.match(conduite, /finally \{ clearTimeout\(tRalenti\); vers\(1\); pris\.forEach\(f => f\(\)\)/); assert.ok(!/W\.onTick/.test(conduite)); assert.match(exos, /MECA\.trajet = /); });
test('les clignotants sont posés sur la tôle, à l’arrière, à l’avant et sur l’aile, pour nous et pour les autres', () => {
  assert.match(sim, /function lampesOranges/); assert.match(sim, /lampesOranges\(me, -1\), orangeD = lampesOranges\(me, 1\)/); assert.match(sim, /clignote\(a, cote\) \{\s*const o = lampesOranges/); assert.match(modeles, /s\.raycast = \(\) => \{\}/);
});
test('aucun cadre blanc sur la route : carte du panneau, repères, loupe, titres, dessins', () => {
  ['#s-cours .lower3{background:none', '.lab,.lab.on.dim,.lab.cote,.lab.hot{background:none', '.cloupe{padding:0;background:none', '#illu .illu-card,#illu.small .illu-card{'].forEach(x => assert.ok(css.includes(x), x));
});
