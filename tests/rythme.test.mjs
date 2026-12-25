/* Le rythme (Elisa, 24 décembre 2026 : « C'est trop rapide pour chaque situation, on n'arrive pas à comprendre »).
   Une situation à la fois : l'image arrive, la voix explique, puis elle se tait et l'image reste. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { avant, apres, dit, debute, duree, base, SOUFFLE, ARRIVE, RESTE, LENT } from '../src/app/rythme.js';
const lis = f => readFileSync(new URL('../' + f, import.meta.url), 'utf8');
const phrases = t => (t.match(/[^.!?…]+[.!?…]+|[^.!?…]+$/g) || [t]).map(s => s.trim()).filter(Boolean);
const cours = readdirSync(new URL('../content/cours', import.meta.url)).filter(f => f.endsWith('.json')).sort().map(f => JSON.parse(lis('content/cours/' + f))).map(c => ({ ...c, scenes: c.scenes.map(s => ({ ...s, sents: phrases(s.dire || '') })) }));
const POSE = +lis('src/app/voice.js').match(/pose: ([\d.]+)/)[1];

test('une image change au début d’une phrase, jamais au milieu', () => { for (const c of cours) c.scenes.forEach((s, i) => (s.plans || []).forEach(p => { assert.equal(p.p % 1, 0, `${c.id} écran ${i} : image à ${p.p}`); assert.ok(p.p < s.sents.length, `${c.id} écran ${i} : phrase ${p.p} ?`); })); });
test('chaque situation reste au moins 6 secondes à l’écran, silences compris', () => {
  for (const c of cours) c.scenes.forEach((s, i) => {
    if (['titre', 'defile', 'fin', 'quiz', 'touche'].includes(s.type)) return;
    let t = 0; s.sents.forEach((x, k) => { t += avant(s, k) + dit(x, POSE) + apres(s, k, POSE); if (k === s.sents.length - 1 || debute(s, k + 1)) { assert.ok(t >= 6000, `${c.id} écran ${i}, phrase ${k} : ${(t / 1000).toFixed(1)} s`); t = 0; } });
  });
});
test('un panneau par phrase : la voix n’en énumère jamais deux d’un souffle', () => {
  for (const c of cours) c.scenes.forEach((s, i) => { if (!s.sync || s.type !== 'famille') return; const P = s.sync.map(Math.floor); assert.equal(new Set(P).size, P.length, `${c.id} écran ${i} : ${s.sync}`); });
});
test('la voix prend son temps, l’élève peut la ralentir encore, et la scène suit la même allure', () => {
  const lecteur = lis('src/app/player.js'); assert.ok(POSE <= 0.92 && POSE >= 0.8);
  assert.match(lecteur, /rates = \[1, 1\.25, 1\.5, 0\.75\]/); assert.match(lecteur, /regle\(allureVoix\(\), 800\)/); assert.match(lecteur, /if \(ap\) await this\.repos\(ap, live\)/); assert.match(lecteur, /regle\(LENT, 900\); await wait\(/); assert.match(lecteur, /freeze\(\) \{\s*this\.sil = null; regle\(1\); arrete\(\);/);
});
test('les silences : avant et après une situation, pas entre deux phrases de la même', () => {
  const s = { type: 'famille', sents: ['Un deux trois.', 'Quatre cinq six.', 'Sept huit neuf.'], plans: [{ p: 2 }] };
  assert.deepEqual([0, 1, 2].map(k => avant(s, k)), [ARRIVE, 0, ARRIVE]); assert.equal(apres(s, 0, 1), 0); assert.ok(apres(s, 1, 1) >= RESTE && apres(s, 2, 1) >= RESTE);
  assert.equal(duree(s, 1), s.sents.reduce((t, x) => t + base(x) + SOUFFLE, 0) + 2 * ARRIVE + apres(s, 1, 1) + apres(s, 2, 1));
});
test('le temps du monde ralentit sans jamais sauter ni reculer', async () => {
  const A = await import('../src/engine/allure.js'), attend = ms => new Promise(r => setTimeout(r, ms));
  A.vers(LENT); const n0 = performance.now(), t0 = A.temps(n0); await attend(60); const n1 = performance.now(), t1 = A.temps(n1); assert.ok(Math.abs((t1 - t0) - (n1 - n0) * LENT) < 0.01);
  A.vers(1, 40); const n2 = performance.now(); let avantT = A.temps(n2); for (let d = 1; d < 80; d++) { const t = A.temps(n2 + d); assert.ok(t >= avantT && t - avantT <= 1.0001); avantT = t; } assert.equal(A.allure(n2 + 80), 1);
});
test('au volant, le temps ralentit pendant que Plot parle, et il ne se coupe jamais la parole', () => { const c = lis('src/app/conduite.js'); assert.match(c, /vers\(PENDANT, 250\)/); assert.match(c, /if \(!route && performance\.now\(\) < libre\)/); assert.match(c, /vers\(1\); pris\.forEach/); });
