// On comprend quoi faire, et rien ne va trop vite (Elisa, 25 décembre 2026 ; dix élèves simulés ont essayé les leçons de conduite et les défis).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as C from '../src/engine/conduite-core.js';
import { leconsDe, lecon, position, bilan } from '../src/app/lecons.js';
import { suite } from '../src/app/suite-core.js';

const lis = f => fs.readFileSync(f, 'utf8'), app = lis('src/app/auvolant.js'), cmds = lis('src/app/commandes.js'), exos = lis('src/app/exos.js'), html = lis('src/index.html'), css = lis('src/volant.css'), piste = lis('src/engine/piste.js'), sim = lis('src/engine/sim.js'), mod = lis('src/engine/modeles.js');

/* ---------- les doigts ---------- */
test('la pédale vient au doigt, même pendant que l’allure se tient toute seule', () => {
  assert.match(cmds, /const glisse = \{\}, tenues = new Set\(\)/); assert.match(app, /if \(C\.libre && \(!S\.pilote \|\| S\.croise\)\) C\.tic\(reel\)/); assert.match(app, /S\.croise = true; S\.pilote = \(\) =>/);
});
test('deux pédales tenues ensemble : lever un doigt ne lâche que la sienne', () => { assert.match(cmds, /tenues\.delete\(k\); C\.tient = \[\.\.\.tenues\]\.pop\(\) \|\| null/); });
test('un bouton répond aussi au deuxième doigt', () => { assert.match(lis('src/app/util.js'), /export const appui|export function appui/); assert.match(cmds, /\$\$\('\.pi-r', el\)\.forEach\(b => appui\(b,/); });

/* ---------- dire ce qui s'est vraiment passé ---------- */
test('calé : la vraie raison, pas toujours « relâché trop vite »', () => {
  const c = app.slice(app.indexOf('const causeCale'), app.indexOf('/* attendre qu')); for (const k of ['arret', 'frein', 'main', 'rapport', 'lache']) assert.match(c, new RegExp(`\\b${k}: \\[`), k); assert.match(c, /pour t’arrêter, embrayage à fond aussi/);
  // la mécanique le confirme : en deuxième, freiner jusqu'à l'arrêt sans débrayer fait bien caler
  const V = C.mecanique('manuelle'); Object.assign(V, { rap: '2', emb: 0, frein: 0, v: 6, w: 200 }); for (let i = 0; i < 240; i++) { V.frein = 0.5; V.pas(1 / 60); } assert.ok(V.cale);
});
test('trop tôt, trop tard : en mètres', () => {
  const L = lecon('arret', 'auto'), y = L.plotY, p = d => position(L, { x: 1.75, y: d, a: 0 }); assert.ok(Math.abs(p(y - C.AUTO.av - 3).ecart - 3) < 1e-9 && p(y - C.AUTO.av - 3).court); assert.ok(Math.abs(p(y + C.AUTO.ar + 2).ecart - 2) < 1e-9 && !p(y + C.AUTO.ar + 2).court); assert.equal(p(y).ecart, 0);
  const l = bilan(L, { x: 1.75, y: y - C.AUTO.av - 3, a: 0 }, {}).lignes[0]; assert.equal(l[1], false); assert.ok(Math.abs(l[2] - 3) < 1e-9); assert.match(app, /'Arrêté trop tôt', `Il manquait \$\{enM\(d\)\}/); assert.match(app, /'Arrêté trop tard'/);
});
test('une manœuvre mal partie : la cause, puis une seule issue, « Reprendre » ; on ne répète plus « c’est bloqué »', () => {
  const p = app.slice(app.indexOf('function pourquoi(S)'), app.indexOf('/* à quelle distance du bon chemin')); for (const t of ['Volant tourné du mauvais côté', 'Volant pas assez tourné', 'Volant tourné trop tôt', 'Volant pas remis droit', 'trop loin']) assert.ok(p.includes(t), t);
  assert.match(app, /if \(S\.perdu \|\| \(S\.mur && !L\.route\)\) return \{ t: `\$\{pourquoi\(S\)\} Touche « Reprendre »\.`/); assert.ok(!app.includes('Par là, c’est bloqué')); assert.ok(!app.includes('Mal parti, ça arrive'));
});
test('rien d’une leçon ne traîne dans la suivante', () => { const c = app.slice(app.indexOf('function commence('), app.indexOf('function arrete()')); assert.match(c, /\$\('#piInd'\); b\.hidden = true; b\.onclick = null/); assert.match(app, /function reprend\(S\) \{\n  if \(!vif\(S\)\) return;/); });
test('boîte manuelle : jamais « D » au compteur', () => { assert.ok(!/rap: m \? m\.rap : 'D'/.test(piste)); });

/* ---------- le temps de lire ---------- */
test('le repère se dit en entier, et on a le temps de le regarder', () => {
  for (const m of ['auto', 'manuelle']) for (const id of ['bataille', 'creneau', 'epi', 'epi-avant']) { const g = lecon(id, m).gestes.find(x => x.repere); assert.match(g.ici, /^C’est ici : /, id); assert.ok(g.ici.length < 64, g.ici); }
  assert.match(app, /wait\(1500 \+ t\.length \* 62\)/);
});
test('on ne fait pas relire le but qu’on vient de lire sur la page d’avant', () => { assert.match(app, /debut: lu \? false : undefined/); assert.match(app, /ouvrir\(l\.id, f\.avec \|\| f\.etoiles \? 'seul' : debut\(l\), true\)/); });
test('sans aide, avec l’aide affichée, la voiture s’arrête d’elle-même au bon endroit', () => { assert.match(app, /const resteA = S =>/); assert.match(app, /S\.stop = C\.roule/); });
test('les lignes bleues montrent où ira la voiture, puis s’effacent quand la leçon est réussie', () => { assert.match(app, /S\.lignes = !\(\(faitDe\(S\.m, L\.id\)\.etoiles \|\| 0\) >= 2\)/); });
test('les mots vont à tout le monde : « sans aide », pas « tout seul »', () => { assert.ok(!/['>]Tout seul['<]/.test(app)); assert.match(app, /Maintenant, sans aide/); });
test('le bilan d’une leçon sur route se voit de dehors, sans compteur par-dessus', () => { assert.match(app, /if \(S\.L\.route && S\.vue === 'bord'\)[^\n]*S\.W\.vue\(S\.W\.base\)/); assert.match(app, /\$\('#piCompt'\)\.hidden = \$\('#piVue'\)\.hidden = true/); });
test('la leçon des vitesses montre les tours en chiffres, orange quand c’est le moment', () => { assert.match(app, /classList\.toggle\('bon', n >= 2300/); assert.match(css, /\.pi-compt\.tours\.bon em\{background:var\(--orange\)\}/); });

/* ---------- venir pour conduire ---------- */
test('« J’apprends à conduire » : on arrive sur les leçons, et l’accueil les propose', () => {
  assert.match(lis('src/app/profil.js'), /id: 'conduire', t: 'J’apprends à conduire'/); assert.match(lis('src/app/main.js'), /but\(\) === 'conduire' \? 'conduire' : 'salle'/);
  const base = { but: 'conduire', jj: {}, coursTotal: 35, coursVus: 0, conduite: { rang: 2, total: 12, titre: 'Passer les vitesses', part: 1 / 12, fini: false, commence: true } }, s = suite(base);
  assert.equal(s.k, 'conduire'); assert.equal(s.titre, 'Passer les vitesses'); assert.match(s.sur, /2 sur 12/); assert.equal(s.mot, 'Continuer'); assert.deepEqual(s.lien, ['Apprendre le code', 'code']);
  assert.equal(suite({ ...base, conduite: { ...base.conduite, total: 0, titre: 'Apprendre à conduire', commence: false } }).mot, 'Choisir ma boîte'); assert.equal(suite({ ...base, conduite: { ...base.conduite, fini: true } }).k, 'cours'); assert.notEqual(suite({ ...base, but: 'code' }).k, 'conduire');
});
test('qui conduit déjà va droit au but : « Sans aide » dès l’onglet, et les vraies pédales après la leçon guidée', () => { assert.match(app, /cmd\('Sans aide', ICO\.volant, \{ attr: 'data-pi="seul"' \}\)/); assert.match(app, /\['Vraies pédales', LEVIER\[m\], va\('seul', L\.id, true\)\]/); assert.ok(leconsDe('manuelle').length === 12); });

/* ---------- les défis : une seule planche ---------- */
test('les défis : ni compte à rebours, ni phrase posée sur la route', () => {
  for (const id of ['xMsg', 'xCtl', 'xCount']) assert.ok(!html.includes(`id="${id}"`) && !exos.includes(`#${id}`), id); assert.match(exos, /const DEFIS = \['feu', ?'priorite', ?'depassement', ?'danger', ?'eclairage'\]/); assert.ok(!/xmsg|xctl|xcount/.test(lis('src/styles.css') + css));
});
test('pleins phares : ils portent plus loin que les feux de croisement', () => { const m = sim.match(/l\.distance = long \? (\d+) : pres \? \d+ : (\d+)/); assert.ok(m && +m[1] > 3 * +m[2], String(m)); });
test('pendant qu’on conduit, le navigateur ne défile ni ne zoome', () => { assert.match(css, /#s-piste\.roule,#s-piste\.roule \*\{touch-action:none\}/); });
test('la nuit, tous les véhicules ont leurs phares allumés', () => {
  assert.match(mod, /function optiques\(g, pos/); for (const f of ['fourgonMesh', 'pompiersMesh', 'depanneuseMesh', 'motoMesh', 'tractorMesh', 'busMesh']) { const i = mod.indexOf(`export function ${f}(`), j = mod.indexOf('\nexport function ', i + 10); assert.ok(mod.slice(i, j < 0 ? undefined : j).includes('optiques('), f); }
  assert.match(sim, /g\.userData\.lueurs\) for \(const l of g\.userData\.lueurs\) l\.material\.opacity = allume/);
});

/* ---------- les petits iPhone ---------- */
test('petit écran : l’accueil, l’arrivée et « Mon examen » laissent la place au texte', () => { assert.match(css, /@media\(max-height:620px\)\{#v-salle\{min-height:165px\}\}/); assert.match(css, /@media\(max-height:620px\)\{#v-jourj\{min-height:130px\}\}/); assert.match(css, /#s-bienvenue\[data-step="but"\] \.but\{min-height:50px/); });
test('rien de fait : pas de point orange collé au bord', () => { assert.match(lis('src/app/nu.js'), /classList\.toggle\('vide', but === 0/); assert.match(css, /\.jaugee\.vide>\.j-p/); });
