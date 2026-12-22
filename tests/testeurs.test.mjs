/* Ce que les 20 testeurs ont demandé en décembre 2026 (gen/retours-testeurs/) et qui ne doit pas se perdre. */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { validate } from '../scripts/validate.mjs';
import { buildOrder, refDe, partieDe } from '../src/app/planning-core.js';
import { lire, etape, AVANT, avantOk } from '../src/app/jourj-core.js';
import { conseil, conseilEcran } from '../src/app/coach-core.js';
import { LEXIQUE } from '../src/app/lexique.js';

const { data } = validate('.'), lis = f => fs.readFileSync(f, 'utf8'), cours = new Map(data.cours.map(c => [c.id, c]));
const pratiques = data.exercices.filter(e => e.meca === 'examen'), banque = [...(data.questions.values ? data.questions.values() : data.questions)];

test('le premier cours se fait en deux fois, sans changer l’ordre du parcours', () => {
  const o = buildOrder([{ id: 'a' }, { id: 'b' }], { seriesOf: () => [], exosOf: c => [{ id: 'p-' + c.id }], minCours: () => 5, minSerie: () => 0, minExo: () => 4, parties: c => (c.id === 'a' ? [4, 2] : null) });
  assert.deepEqual(o.slice(0, 4).map(x => x.id), ['c:a~1', 'c:a~2', 'x:p-a', 'c:b']);
  assert.equal(refDe('c:a~2'), 'a'); assert.equal(partieDe('c:a~2'), 2); assert.equal(partieDe('c:b'), 0);
});
test('repasser son permis : une étape de plus avant la demande de numéro', () => {
  const t = new Date(2026, 11, 22), e = lire({ annule: true });
  assert.equal(etape(e, t, false), 'avant');
  assert.deepEqual(Object.keys(AVANT), ['delai', 'tests', 'visite']);
  Object.keys(AVANT).forEach(k => { e.avant[k] = true; }); assert.ok(avantOk(e)); assert.equal(etape(e, t, false), 'neph');
  assert.equal(etape(lire({ annule: true, neph: 'oui' }), t, false), 'niveau');
  assert.equal(etape(lire({ neph: 'oui', resultat: 'ko' }), t, false), 'rate', 'j’ai déjà raté le code : on repart avec un plan');
});
test('qui a déjà le permis : un point d’abord, jamais de NEPH ni de réservation', () => {
  const s = { but: 'niveau', heure: 10, jour: 1, coursVus: 12, coursTotal: 35, pret: true, jj: { etape: 'neph', neph: 'non' }, prochain: { id: 'x', num: 1, titre: 'T', min: 3, nCh: 2 } };
  assert.equal(conseil(s).id, 'point'); assert.match(conseil(s).texte, /20 questions, sans chrono/);
  for (const p of [{ n: 14, total: 20, cours: { id: 'alcool', num: 5, titre: 'Alcool et conduite' } }, { n: 19, total: 20, cours: null }]) for (const revoir of [0, 4, 12]) {
    const c = conseil({ ...s, point: p, revoir }), q = conseilEcran('questions', { ...s, point: p, revoir });
    [c, q].filter(Boolean).forEach(x => assert.ok(!/NEPH|réserve|jour J/i.test(x.texte), x.texte));
  }
});
test('« Ce qui a changé » : daté, du plus récent au plus ancien, avec sa source et un cours qui existe', async () => {
  globalThis.document = { querySelector: () => null, addEventListener() {}, documentElement: { classList: { toggle() {} } } };
  const src = lis('src/app/nouveautes.js'), L = [...src.matchAll(/^ {2}\[(\d{4}), '([^']+)', '([^']+)', '([^']+)', '([^']+)', (?:'([^']+)'|null)\]/gm)];
  assert.ok(L.length >= 20, `${L.length} règles`);
  let an = 9999;
  L.forEach(([, a, date, titre, texte, source, c]) => { assert.ok(+a <= an, titre); an = +a; assert.ok(date.includes(a), `${titre} : ${date}`); assert.ok(titre.length <= 70 && texte.length <= 190, titre); assert.ok(source.length > 5, titre); if (c) assert.ok(cours.has(c), `${titre} → ${c}`); });
  assert.ok(lis('src/index.html').includes('id="s-nouveautes"'));
});
test('questions au format de l’examen : « je » dans la question, « tu » dans l’explication', () => {
  const TU = /(^|[\s«(’'])(tu|te|toi|ton|ta|tes|t’\S*)(?=[\s,.:;?!»)]|$)/i;
  const voir = (q, ou) => [q.q, q.contexte, ...(q.choix || [])].filter(Boolean).forEach(t => assert.ok(!TU.test(t), `${ou} : « ${t} »`));
  pratiques.forEach(e => e.situations.forEach(s => voir(s, e.id)));
  banque.filter(q => q.type === 'qcm').forEach(q => voir(q, q.id));
});
test('des réponses crédibles : la plus longue n’est pas toujours la bonne', () => {
  const une = pratiques.flatMap(e => e.situations).filter(s => s.choix && s.bonnes.length === 1), long = une.filter(s => { const L = s.choix.map(c => c.length); return L[s.bonnes[0]] === Math.max(...L) && L.filter(x => x === Math.max(...L)).length === 1; });
  assert.ok(long.length / une.length < 0.42, `${long.length} sur ${une.length}`);
});
test('trois étoiles valent le niveau de l’examen, et le résultat le dit en mots', () => {
  const x = lis('src/app/exos.js');
  assert.match(lis('src/app/progress.js'), /NIVEAU = 87\.5/); assert.match(x, /sc >= NIVEAU \? 3/);
  assert.ok(/'Réussi' : 'À refaire'/.test(x) && !/>\/ 100</.test(x) && !/<span>record/i.test(x), 'ni note sur 100, ni record');
  assert.match(x, /3 étoiles à partir de \$\{vise\} sur \$\{sur\}\$\{questions \? ' : le niveau de l’examen' : ''\}/);
});
test('« Me tester d’abord » : sans correction en route, et le cours est validé au niveau de l’examen', () => {
  const x = lis('src/app/exos.js');
  assert.match(x, /muet = blanc \|\| test/); assert.match(x, /ex\.mode === 'test' && ex\.cours && out\.score >= NIVEAU/);
  assert.ok(lis('src/index.html').includes('id="fTest"'));
});
test('le piège : l’erreur porte une croix avant d’être lue', () => {
  const p = lis('src/app/piege.js'); assert.ok(p.includes('C’est faux. Touche pour voir la règle.') && p.indexOf('${NON}') < p.indexOf('${fr(piege)}'));
});
test('les mots de Plot : ni « Tu gères », ni « Pile ça », ni « Presque ! », et des phrases neutres si on le veut discret', () => {
  const m = lis('src/app/mascot.js'); ['Tu gères', 'Pile ça', 'Presque !'].forEach(w => assert.ok(!m.includes(w), w)); assert.match(m, /discret\(\)/);
  assert.ok(!/openSheet/.test(lis('src/app/coach.js').split('export function feter')[1]), 'une étape se fête dans un bandeau, jamais dans une feuille qui bloque');
});
test('toute feuille se ferme par une croix', () => { assert.match(lis('src/app/planning.js'), /class="bs-x" data-close aria-label="Fermer"/); });
test('après une bonne réponse, la scène ne se rejoue que si on le demande', () => {
  const x = lis('src/app/exos.js'); assert.match(x, /if \(st && sc\.fin\) regle\(X, sc, st\); else if \(rejoue && !ok\) demonstre\(X, sc, st\);/); assert.ok(x.includes('Revoir la scène'));
});
test('le lexique explique aussi les mots que les testeurs ne connaissaient pas', () => {
  ['Stationnement', 'Dépassement', 'Infraction', 'Témoin d’usure', 'Chevrons', 'Rapport'].forEach(m => assert.ok(LEXIQUE.some(l => l.mot === m), m));
});
test('un message effacé ne bloque pas les boutons dessous', () => {
  assert.ok(lis('src/styles.css').includes('.gtoast:not(.on),.gtoast:not(.on) button{pointer-events:none}'));
  const n = lis('src/app/nav.js'); assert.match(n, /if \(tNav-- <= 0\) rangeToast\(\)/); assert.match(n, /el\.hidden = true; el\.classList\.remove\('act'\)/);
});
test('une question avec un feu montre sa lampe en grand, et une règle dessinée remplace la démonstration', () => {
  const x = lis('src/app/exos.js'); assert.match(x, /const f = feuDe\(sc\); if \(f\) X\.feu\(f\)/); assert.match(x, /function regle\(X, sc, st\)/); assert.ok(x.includes('Voir le geste'));
  const fin = pratiques.flatMap(e => e.situations).filter(s => s.fin);
  assert.ok(fin.length >= 7); fin.forEach(s => assert.ok((s.fin.aides || []).some(a => (a.texte && a.texte[0]) || a.textes), s.q));
});
test('le geste « retour » de l’iPhone et le bouton du navigateur font ce que fait le bouton Retour de l’écran', () => {
  const r = lis('src/app/retour.js'); assert.match(r, /touchcancel/); assert.match(r, /history\.pushState\(\{ pb: 1 \}/);
  assert.match(lis('src/app/nav.js'), /history\.replaceState\(history\.state, '', '#' \+ name\)/);
  assert.ok(r.includes("n === 'salle' || n === 'bienvenue') return null"), 'rien à faire sur l’accueil');
});
test('défi à un ami : le lien porte le score, le pseudo et les questions, et un lien abîmé ne passe pas', async () => {
  const m = await import('../src/app/duel-core.js'), src = lis('src/app/duel.js');
  assert.ok(!/fetch\(|XMLHttpRequest|sendBeacon/.test(src), 'rien ne part tout seul');
  assert.match(src, /Dans le lien : les questions, .*Rien d’autre/, 'on dit ce que le lien contient avant l’envoi');
  const ids = banque.slice(0, 10).map(q => q.id), connue = id => ids.includes(id), d = { n: 7, total: 10, ids, de: 'elisa_2027' };
  assert.deepEqual(m.decode(m.code(d), connue), d);
  assert.equal(m.decode(m.code(Object.assign({}, d, { de: '<b>x</b>' })), connue).de, '', 'un pseudo qui n’en est pas un ne s’affiche pas');
  for (const t of ['', '7.10', '11.10.' + ids.join('~') + '.', '7.10.' + ids.slice(1).join('~') + '.x', '7.10.' + ids.join('~').replace(ids[0], 'inconnue') + '.x', '<script>']) assert.equal(m.decode(t, connue), null, t);
});
test('le mauvais trajet se reconnaît sans la couleur', () => assert.match(lis('src/engine/sim.js'), /fleche && c === 'rouge'/));
test('la question sur les 80 km/h sous la pluie part du panneau montré', () => assert.match(banque.find(q => q.id === 'v06').q, /limitée à 80/));
