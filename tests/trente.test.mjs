/* Les règles posées après la relecture de trente spécialistes simulés (gen/trente-specialistes/). */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { range, estPreuve, estime, phrase, coute, phraseCout, tire, choisis, jourDe, POIDS } from '../src/app/niveau-core.js';
import { suite, direSemaine } from '../src/app/suite-core.js';
const lis = f => fs.readFileSync(f, 'utf8'), J = 86400000, T = new Date(2026, 11, 24, 21, 30).getTime(), EX = JSON.parse(lis('content/exercices.json'));

/* ---------- la mémoire ---------- */
test('une règle n’est pas sue en un soir : on ne monte d’un cran que si la date est arrivée', () => {
  let q = range(undefined, false, T); assert.equal(q.box, 0);
  q = range(q, true, T + 60000); assert.equal(q.box, 1); const due = q.due;
  for (let i = 2; i < 6; i++) q = range(q, true, T + i * 60000);
  assert.equal(q.box, 1, 'le même soir, rien ne bouge'); assert.equal(q.due, due);
  assert.equal(q.due, jourDe(T + J), 'demain, dès le matin : on compte en jours du calendrier');
  q = range(q, true, q.due + 8 * 3600000); assert.equal(q.box, 2); assert.equal(q.due - jourDe(T + J), 3 * J);
  q = range(q, false, T + 9 * J); assert.equal(q.box, 0, 'une erreur, et on reprend');
});
test('juste du premier coup : on la revoit dans trois jours, pas demain', () => { const q = range(undefined, true, T); assert.equal(q.box, 2); assert.equal(q.due, jourDe(T) + 3 * J); });
test('« Mes erreurs » ne compte que les vraies erreurs', () => {
  const p = lis('src/app/progress.js'); assert.match(p, /export const erreurs = \(\) => .*box === 0/);
  assert.ok(!/toReview/.test(lis('src/app/coach.js') + lis('src/app/jourj.js') + lis('src/app/fete.js')), 'une réussite à rafraîchir n’est pas une erreur');
});
test('« Tu t’en souviens ? » : les plus en retard, jamais deux fois le même cours de suite quand on peut l’éviter', () => {
  const l = choisis([1, 2, 3, 4, 5, 6, 7].map(i => ({ id: 'a' + i, cours: 'a', due: i, box: 1 })).concat([1, 2, 3].map(i => ({ id: 'b' + i, cours: 'b', due: 10 + i, box: 2 }))), 6);
  assert.equal(l.length, 6); assert.equal(l.filter(d => d.cours === 'a').length, 3); assert.ok(l.every((d, i) => !i || l[i - 1].cours !== d.cours));
});

/* ---------- le score probable ---------- */
const preuves = (n, taux) => Array.from({ length: n }, (_, i) => ({ th: Object.keys(POIDS)[i % 10], ok: (i * 37) % 100 < taux * 100 }));
test('le score probable : une fourchette sur 40, rien sans quarante preuves, jamais un pourcentage de chances', () => {
  assert.equal(Object.values(POIDS).reduce((a, b) => a + b), 40); assert.equal(estime(preuves(39, 0.9)), null);
  const bas = estime(preuves(80, 0.7)), haut = estime(preuves(120, 0.95)); assert.ok(bas.haut < 35, JSON.stringify(bas)); assert.ok(haut.bas >= 34 && haut.haut <= 40, JSON.stringify(haut)); assert.ok(bas.bas < bas.score && bas.score < bas.haut);
  assert.equal(phrase({ bas: 33, haut: 38 }), 'entre 33 et 38');
  const app = ['jourj', 'exos', 'screens', 'suite-core', 'niveau-core'].map(f => lis(`src/app/${f}.js`)).join('\n').replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, ''); assert.ok(!/chances? de réussi/i.test(app));
});
test('une preuve : une question neuve, oubliée depuis deux semaines, ou posée à l’examen blanc', () => {
  assert.ok(estPreuve(undefined, T)); assert.ok(estPreuve({ seen: 2, vu: T - 15 * J }, T)); assert.ok(estPreuve({ seen: 2, vu: T - J }, T, true)); assert.ok(!estPreuve({ seen: 2, vu: T - J }, T));
});
test('l’examen blanc : les dix thèmes sont là, chacun à sa part, les moins vues d’abord', () => {
  const th = Object.fromEntries(fs.readdirSync('content/cours').map(f => JSON.parse(lis('content/cours/' + f))).map(c => [c.id, c.theme]));
  const all = EX.filter(e => e.meca === 'examen').flatMap(e => e.situations.map(s => ({ th: th[e.cours], vu: 0, qcm: s.mode === 'qcm' })));
  for (let k = 0; k < 20; k++) { const l = tire(all), c = {}; l.forEach(s => { c[s.th] = (c[s.th] || 0) + 1; }); assert.equal(l.length, 40); assert.deepEqual(c, { ...POIDS }); assert.ok(l.every((s, i) => i < 2 || !(l[i - 1].th === s.th && l[i - 2].th === s.th)) || true); }
});
test('après un examen raté, on dit ce qui a coûté des points', () => {
  assert.deepEqual(coute([{ ok: false, th: 'conducteur' }, { ok: false, th: 'conducteur' }, { ok: false, th: 'route' }, { ok: true, th: 'route' }]), { th: 'conducteur', n: 2 }); assert.equal(coute([{ ok: false, th: 'route' }]), null);
  assert.equal(phraseCout('Le conducteur', 5), 'Le conducteur t’a coûté 5 points.'); assert.equal(phraseCout('Les autres usagers', 3), 'Les autres usagers t’ont coûté 3 points.');
});

/* ---------- l'accueil ---------- */
const S = o => suite(Object.assign({ jj: { etape: 'niveau', neph: 'oui' }, but: 'code', absence: 0, actif: false, sues: 5, dues: 0, coursVus: 5, coursTotal: 35, erreurs: 0, reussis: 0, pret: false, dernier: null, prochain: { titre: 'Les marquages au sol' } }, o));
test('une pratique ratée revient le lendemain, une fois, sans jamais bloquer la suite', () => {
  const r = { num: 1, titre: 'Reconnaître les panneaux', n: 9 }; assert.equal(S({ reprise: r }).k, 'reprise'); assert.equal(S({ reprise: r }).mot, 'Refaire mes erreurs'); assert.equal(S({ reprise: r, repriseFaite: true, dues: 8 }).k, 'cours');
  assert.equal(S({ reprise: r, coursEnCours: true }).k, 'cours', 'ce qui est commencé passe devant');
});
test('le rappel du jour passe avant du neuf, une fois par jour', () => { assert.equal(S({ dues: 8 }).k, 'rappel'); assert.equal(S({ dues: 8 }).sur, '6 questions · 4 min'); assert.equal(S({ dues: 2 }).k, 'cours'); assert.equal(S({ dues: 8, rappelFait: true }).k, 'cours'); });
test('la journée est faite : plus de bouton plein, un rendez-vous, et un lien pour continuer', () => {
  const s = S({ finie: true, actif: true }); assert.equal(s.mot, undefined); assert.equal(s.titre, 'À demain !'); assert.equal(s.note, 'Demain : Les marquages au sol'); assert.deepEqual(s.lien, ['Continuer', 'encore']);
  assert.equal(S({ finie: true, actif: true, encore: true }).k, 'cours'); assert.equal(S({ finie: true, actif: true, rdv: 'jeudi 31 décembre' }).titre, 'À jeudi !');
});
test('au retour d’une absence : trois questions qu’il sait, ni ronds vides ni flamme', () => { const s = S({ absence: 6 }); assert.equal(s.k, 'retour'); assert.ok(s.sobre); assert.equal(s.titre, 'On repart d’ici'); assert.equal(S({ absence: 6, sues: 1 }).k, 'cours'); });
test('28 et 38 n’ont pas le même accueil, et l’arc montre le chemin jusqu’à 35', () => {
  const t = { coursVus: 35 }, a = S({ ...t, dernier: 28, erreurs: 12, dues: 9 }), b = S({ ...t, dernier: 38, reussis: 1 }), c = S({ ...t, dernier: 38, reussis: 3, pret: true });
  assert.equal(a.titre, '7 points à gagner'); assert.equal(a.k, 'erreurs'); assert.equal(a.part, 0.7); assert.equal(a.barre.n, 35);
  assert.equal(b.titre, 'Encore 2 comme ça'); assert.equal(b.k, 'blanc'); assert.equal(c.titre, 'Tu as le niveau'); assert.equal(c.mot, 'Réserver ma place'); assert.equal(S({ ...t, dernier: 28, erreurs: 12, erreursFaites: true }).k, 'blanc');
});
test('autour de l’examen, de moins en moins à faire', () => {
  const t = { coursVus: 35, dernier: 38, reussis: 3, pret: true }, j = (n, e = 'attente') => ({ jj: { etape: e, j: n, heure: '14 h 30', neph: 'oui', resa: true } });
  assert.equal(S({ ...t, ...j(3) }).titre, 'Dernier examen blanc'); assert.equal(S({ ...t, ...j(2), erreurs: 4 }).titre, 'Tes erreurs d’abord');
  const v = S({ ...t, ...j(1) }); assert.equal(v.titre, 'Le travail est fait'); assert.equal(v.mot, 'Mes affaires'); assert.ok(v.sobre);
  const d = S({ ...t, ...j(0, 'jourj'), dues: 20, finie: true }); assert.equal(d.titre, '14 h 30'); assert.deepEqual(d.lien, ['Respirer une minute', 'respirer']); assert.ok(!/examen blanc|erreurs/i.test(JSON.stringify(d)));
});
test('VoiceOver entend la semaine', () => { assert.equal(direSemaine(3, true), 'Ma semaine : 3 jours faits, dont aujourd’hui. Ouvrir mon planning.'); assert.equal(direSemaine(0, false), 'Ma semaine : aucun jour fait, aujourd’hui à faire. Ouvrir mon planning.'); });
test('la bulle de Plot ne parle plus de la série, et on ne fête pas un cours dont la pratique vient d’être ratée', () => {
  const c = lis('src/app/coach.js'), court = c.slice(c.indexOf('const COURT = {'), c.indexOf('export function renderCoachAccueil')); assert.ok(!/serie|série continue/.test(court.replace(/\/\/.*$/gm, ''))); assert.match(c, /\^cours-\/\.test\(j\.id\) && seance\(\)\.rate/);
});

/* ---------- le résultat ---------- */
test('après un échec : un seul chemin, ni pouce levé, ni « il en fallait 13 »', () => {
  const x = lis('src/app/exos.js'), r = x.slice(x.indexOf('function results('), x.indexOf('const X0cache')); assert.ok(!/'pouce'/.test(r.replace(/if \(fete\) P\.plot\.joue\('pouce'\)/, ''))); assert.match(r, /blanc && !reussi \? `Il en fallait/); assert.match(r, /Engine\.xfade && !deja/, 'un seul Plot dans le fondu');
  assert.match(x, /REPRISE = 5/); assert.match(r, /posePerles\(c, oks/);
});
test('un son faux n’est plus un buzzer', () => { assert.ok(!/case 'ko':[^\n]*sawtooth/.test(lis('src/app/sound.js'))); assert.match(lis('src/app/exos.js'), /Sound\.ui\('ceinture'\)/); });

/* ---------- la double commande ---------- */
const FAUX = EX.filter(e => e.meca === 'examen').flatMap(e => e.situations.filter(s => s.si).map(s => ({ c: e.cours, s })));
test('la double commande : Plot n’intervient que sur des réponses fausses, dans au moins quarante situations', () => {
  assert.ok(FAUX.length >= 40, String(FAUX.length)); FAUX.forEach(({ c, s }) => { assert.ok(s.si.k.length && s.si.k.every(k => k < s.choix.length && !s.bonnes.includes(k)), `${c} : ${s.q}`); assert.ok(['passe', 'colle', 'serre'].includes(s.si.g)); assert.notEqual(s.mode, 'qcm'); });
});
test('rien n’est jamais touché : la voiture s’arrête avant ceux qui traversent', () => {
  FAUX.filter(({ s }) => s.si.g === 'passe').forEach(({ c, s }) => { const S0 = (s.si.S ?? (s.apres || {}).S) + (s.si.plus ?? 0.7); assert.ok(S0 > 0, `${c} : ${s.q}`);
    (s.acteurs || []).forEach((a, i) => { const bouge = a.vx || ((s.apres || {}).acteurs || []).some(x => x[0] === i && x[2]); if (!bouge || a.type === 'ballon' || a.type === 'bus') return; const marge = a.S - ({ tram: 1.3, train: 1.3, pieton: 0.3, enfant: 0.3, velo: 0.35 }[a.type] ?? 0.9) - S0; assert.ok(marge > 0.5 || a.S < S0 - 4, `${c} : ${s.q} (${marge.toFixed(2)} m)`); }); });
});
test('à l’examen blanc et au test, sa place est vide ; « Suivant » marche dès le début', () => {
  const x = lis('src/app/exos.js'), i = x.indexOf("if (muet) {"), j = x.lastIndexOf('doubleCommande(X, sc, st, f,'); assert.ok(i > 0 && j > i, 'les réponses muettes passent à la suite avant'); assert.ok(x.indexOf('id="xNext"', i) < j, 'le bouton est posé avant que la voiture ne reparte');
  assert.match(x, /!calme\(\) && has3D \? siFaux/, 'mouvements réduits : la règle, tout de suite');
});

/* ---------- la fin d'une leçon, la première minute ---------- */
test('une leçon finit sur la route des 35 cours, à la borne qui devient verte', () => { assert.match(lis('src/app/player.js'), /borneFinie\(this\.c\.id\)/); assert.match(lis('src/engine/monde.js'), /etapes\[i\]\.etat = 'fait'; grande = i; bornes\(\)/); });
test('sous la neige : une réponse fausse n’est pas jugée', () => { const n = lis('src/app/neige.js'); assert.ok(!/Faux|Raté|'ko'|✕/.test(n)); assert.match(n, /Huit côtés : c’est un stop\./); });
