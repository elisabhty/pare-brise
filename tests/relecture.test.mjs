import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { validate } from '../scripts/validate.mjs';

// La relecture du 24 décembre 2026 (gen/retours-testeurs/examinateur.md, gen/experts-interface/relecture.md) : ce qui a été corrigé ne revient pas.
const { data } = validate('.');
const C = Object.fromEntries(data.cours.map(c => [c.id, c])), X = JSON.parse(fs.readFileSync('content/exercices.json', 'utf8')), E = Object.fromEntries(X.map(e => [e.id, e]));
const Q = fs.readdirSync('content/questions').flatMap(f => JSON.parse(fs.readFileSync(`content/questions/${f}`, 'utf8'))), B = Object.fromEntries(Q.map(q => [q.id, q]));
const situations = X.filter(e => e.meca === 'examen').flatMap(e => e.situations);
const splitSentences = t => (t.match(/[^.!?…]+[.!?…]+|[^.!?…]+$/g) || [t]).map(s => s.trim()).filter(Boolean);
const css = fs.readFileSync('src/volant.css', 'utf8');

test('une explication ne cite jamais une réponse par sa lettre : les réponses changent de place', () => {
  for (const q of [...Q, ...situations]) assert.ok(!/[Pp]anneau [ABC]\b|réponse [ABC]\b/.test(q.explication || ''), q.explication);
});
test('la croix interdit tout, la barre laisse s’arrêter : chaque panneau a son explication', () => {
  assert.match(B.p03.explication, /^Non : la croix/); assert.notEqual(B.p02.explication, B.p03.explication);
});
test('alcool : l’infraction commence à 0,5 et à 0,2, pas au-dessus', () => {
  for (const q of [...Q, ...situations]) assert.ok(!/taux d’alcool maximal/.test(JSON.stringify(q)), q.q);
});
test('à l’examen on dépasse : « doubler » reste dans la voix, jamais dans une question', () => {
  for (const q of [...Q, ...situations, ...X.flatMap(e => e.scenarios || [])]) assert.ok(!/[Dd]oubler/.test([q.q, q.explication, q.contexte, q.titre, ...(q.choix || [])].join(' ')), q.q || q.titre);
  for (const q of [...Q, ...situations]) assert.ok(!/chauffeur|frein à main|place handicapé|pédale de gauche/.test([q.q, q.explication, q.contexte, ...(q.choix || [])].join(' ')), q.q);
});
test('les sujets qui manquaient ont leur écran, leur scène et leur question', () => {
  const dit = { 'carrefours-feux': /flèche orange clignote/, marquages: /ligne de dissuasion/, depassement: /flèche rouge, c’est celui qui attend/, panneaux: /panonceau/, 'arret-stationnement': /zone bleue/, 'placement-chaussee': /losange blanc/, 'securite-passagers': /3 mètres au plus/, 'anticiper-dangers': /klaxon/, 'demarches-conducteur': /750 kilos/ };
  for (const [c, r] of Object.entries(dit)) assert.ok(C[c].scenes.some(s => r.test(s.dire || '')), c);
  for (const s of data.cours.flatMap(c => c.scenes).filter(s => s.relecture)) { assert.ok(s.decor || s.env, s.titre); assert.ok(splitSentences(s.dire).every(p => p.length <= 125), s.titre); }
  for (const id of ['px-pan', 'px-dir', 'cfx-fleche', 'mx-dissuasion', 'dx-etroit', 'sx-dangereux', 'sx-bleue', 'sx-alterne', 'spx-charge', 'pcx-losange', 'adx-klaxon', 'dcx-remorque']) assert.ok(B[id], id);
});
test('priorités : un véhicule prioritaire a ses feux bleus et sa sirène, et le bon véhicule est montré', () => {
  const p = E['x-priorites-2'].scenarios; assert.equal(p[4].acteurs[0].type, 'samu'); assert.equal(p[8].acteurs[0].type, 'pompiers');
  for (const s of [p[4], p[8]]) assert.match(s.contexte, /feux bleus et sirène à deux tons/);
  assert.deepEqual(E['x-eclairage'].situations[3].bons, ['croisement']);
});
test('à 50 km/h, la même distance partout : 15 m puis 10 m', () => {
  const b = C['nuit-eclairage'].scenes.flatMap(s => (s.plans || []).flatMap(p => p.decor.aides || [])).find(a => a.type === 'bandes' && a.reac === 15); assert.equal(b.frein, 10);
});
test('un panonceau s’écrit sans son code : « SAUF LIVRAISONS », pas « M:SAUF LIVRAISONS »', () => {
  const vu = JSON.stringify([data.cours, X]).match(/"signaux":\[(?:\[[^\]]*\],?)*\]/g) || [];
  for (const m of vu) for (const s of JSON.parse(`{${m}}`).signaux) assert.ok(!/^M:/.test(s[4] || ''), s[4]);
});
test('la fin d’un cours annonce le vrai nombre de questions', () => {
  for (const c of data.cours) for (const [n, t] of c.scenes.at(-1).stats || []) if (t === 'questions') assert.equal(+n, X.find(e => e.meca === 'examen' && e.cours === c.id).situations.length, c.id);
});
test('le nom d’un panneau ne se répète pas au-dessus de lui-même', () => {
  const s = C.priorites.scenes[1]; assert.notEqual(s.etiquettes[0][0], s.titre);
});
test('l’écran : la bonne réponse visible, la phrase sous les outils, la pointe de chaque bouton entière', () => {
  assert.match(css, /\.xan\.good[^{]*\{background:#fff!important\}/);
  assert.match(css, /#cRail:not\(\[hidden\]\)\) \.caption\{visibility:visible\}/);
  assert.match(css, /:is\(#xBrake,\.xdefi\.frein #xNext\)::after\{width:50\.9px/);
});
