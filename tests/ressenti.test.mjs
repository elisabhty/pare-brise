// Ce qu'on sent au volant (décembre 2026). Elisa : « Ça fait vraiment réaliste, haptique, vibration etc ? On se sent comme dans une voiture ? »
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { corps, tire, toucher } from '../src/engine/ressenti.js';
import { mecanique, prise } from '../src/engine/conduite-core.js';

const lis = f => fs.readFileSync(f, 'utf8'), DEG = 180 / Math.PI;
/* une vraie voiture, un vrai conducteur : on rend tout ce que le corps et la main ont senti */
function roule(mode, s, pied, v0 = 0) {
  const V = mecanique(mode), B = corps(), M = toucher(), T = [], E = []; V.v = v0; if (v0) V.w = 230; let cale = false;
  for (let t = 0; t < s; t += 1 / 60) { pied(V, t); V.pas(1 / 60); if (V.cale && !cale) { B.coup('cale'); cale = true; } const p = mode === 'manuelle' && V.rap !== 'N' ? prise(V.emb) : 0; B.pas(1 / 60, { v: V.v, vol: V.vol || 0, pousse: tire(V), w: V.w, prise: p, cale: V.cale }); const q = M.pas(1 / 60, { v: V.v, a: B.a, prise: p, w: V.w, cale: V.cale, tours: V.tours, manuelle: mode === 'manuelle', frein: V.frein, vol: 0, main: false, tremble: B.tremble }); if (q) E.push([t, q]); T.push({ t, v: V.v, tg: B.tg * DEG, ro: B.ro * DEG, tete: B.tete, tremble: B.tremble, cale: V.cale }); }
  return { T, E, V, min: k => Math.min(...T.map(x => x[k])), max: k => Math.max(...T.map(x => x[k])) };
}

test('au freinage l’avant plonge, et à l’arrêt la voiture fait son petit salut', () => {
  const r = roule('auto', 6, (V, t) => { V.rap = 'D'; V.frein = t < 1 ? 0 : 0.62; }, 30 / 3.6); assert.ok(r.min('tg') < -1 && r.min('tg') > -3.2, r.min('tg'));
  const i = r.T.findIndex(x => x.t > 1 && x.v < 0.02), apres = r.T.slice(i); assert.ok(Math.max(...apres.map(x => x.tg)) > 0.2, 'elle se redresse, un peu trop'); assert.ok(Math.abs(apres.pop().tg) < 0.4, 'puis elle se pose'); assert.ok(r.min('tete') < -0.008, 'la tête part vers l’avant');
  assert.ok(r.E.some(([t, q]) => t > 1 && (q === 'moyen' || q === 'lourd')), 'l’arrêt se sent dans la main');
});
test('l’embrayage qui mord soulève l’avant avant même que la voiture bouge', () => {
  const r = roule('manuelle', 3, (V, t) => { V.rap = '1'; V.frein = 0; V.fam = true; V.gaz = 0.25; V.emb = Math.max(0.5, 1 - t * 0.5); }); assert.equal(r.V.v, 0); assert.ok(r.T[r.T.length - 1].tg > 0.4, r.T[r.T.length - 1].tg); assert.ok(r.E.length > 6, 'et la main le sent'); assert.ok(r.E.every(([, q]) => q !== 'lourd')); assert.ok(r.E.every(([t]) => t < 1.75), 'tenu au point de patinage, ça se calme');
});
test('lâché trop vite : elle tremble, puis elle cale', () => {
  const r = roule('manuelle', 4, (V, t) => { V.rap = '1'; V.frein = 0; V.emb = Math.max(0, 1 - t / 0.8); }); assert.ok(r.V.cale); const c = r.T.find(x => x.cale).t, tr = r.T.find(x => x.tremble > 0.25); assert.ok(tr && tr.t < c, 'le tremblement prévient'); assert.ok(r.min('tg') < -0.8);
});
test('rien ne se passe : rien ne vibre, rien ne bouge', () => {
  for (const m of ['auto', 'manuelle']) { const r = roule(m, 4, V => { V.frein = 1; }); assert.equal(r.E.length, 0); assert.ok(Math.abs(r.max('tg')) < 0.05); }
  const r = roule('manuelle', 5, V => { V.rap = '2'; V.emb = 0; V.gaz = 0.12; V.frein = 0; }, 30 / 3.6); assert.ok(r.E.length <= 1, JSON.stringify(r.E));
});
test('elle se penche vers l’extérieur du virage', () => {
  const B = corps(); for (let i = 0; i < 90; i++) B.pas(1 / 60, { v: 3, vol: 0.6 }); assert.ok(B.ro * DEG > 0.4, 'à droite : elle penche à gauche'); B.net(); assert.equal(B.ro, 0); for (let i = 0; i < 90; i++) B.pas(1 / 60, { v: 3, vol: -0.6 }); assert.ok(B.ro * DEG < -0.4);
});
test('jamais de mouvement brutal, même dans le pire des cas', () => {
  const B = corps(); let m = 0, z = 0; for (let i = 0; i < 600; i++) { if (i % 60 === 0) { B.coup('cale'); B.coup('trottoir'); B.coup('frein'); } B.pas(i % 7 ? 1 / 60 : 0.1, { v: i % 40 < 20 ? 12 : 0, vol: i % 2 ? 1 : -1, pousse: 9000 }); m = Math.max(m, Math.abs(B.tg) * DEG, Math.abs(B.ro) * DEG); z = Math.max(z, Math.abs(B.tete)); } assert.ok(m < 7, m); assert.ok(z < 0.09, z);
});
test('le volant se sent cran par cran, seulement sous le doigt ; jamais deux coups collés', () => {
  const essai = main => { const M = toucher(), E = []; for (let i = 0; i <= 120; i++) { const q = M.pas(1 / 60, { v: 0, a: 0, prise: 0, w: 89, cale: false, tours: 850, manuelle: false, frein: 1, vol: i / 120 * 0.9, main, tremble: 0 }); if (q) E.push([i, q]); } return E; };
  const E = essai(true); assert.equal(E.length, 8); assert.ok(E.every(([, q]) => q === 'grain')); assert.equal(essai(false).length, 0);
});
test('les vibrations : app installée, Android, et iPhone dans le navigateur ; un réglage pour les couper', async () => {
  const v = lis('src/app/vibre.js'); for (const m of ['natif', 'vibreur', 'tic', 'doigt']) assert.match(v, new RegExp(`'${m}'`)); assert.match(lis('src/app/util.js'), /export \{ haptic \} from '\.\/vibre\.js'/); assert.match(lis('src/app/profil.js'), /vibre: \['Vibrations'/); assert.match(lis('src/vendor/vibration/drag.js'), /MIT License/); assert.ok(fs.existsSync('src/vendor/vibration/LICENSE'));
  const { vibre, poseVibre } = await import('../src/app/vibre.js'); assert.equal(vibre('lourd'), false, 'sans téléphone, rien ne casse');
  const J = []; globalThis.window = { Capacitor: { Plugins: { Haptics: { impact: o => J.push(o.style), notification: o => J.push(o.type), selectionStart: () => J.push('debut'), selectionChanged: () => J.push('cran') } } } };
  vibre('grain'); vibre('grain'); vibre('lourd'); vibre('ok'); assert.deepEqual(J, ['debut', 'cran', 'cran', 'HEAVY', 'SUCCESS']); poseVibre(false); vibre('lourd'); assert.equal(J.length, 5); poseVibre(true); delete globalThis.window;
});
test('au volant sur la route, vu d’en haut pour se garer ; moins d’animations : la tête ne bouge plus', () => {
  const l = lis('src/app/lecons.js'), p = lis('src/engine/piste.js'); assert.equal((l.match(/siege: true/g) || []).length, 3); for (const id of ['bataille', 'creneau', 'epi']) assert.ok(!new RegExp(`id: '${id}'[^}]*siege`).test(l)); assert.match(p, /k = calme\(\) \? 0 : 1/); assert.match(p, /B\.tete \* k/);
});
