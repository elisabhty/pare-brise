// On comprend quoi faire, et rien ne va trop vite (Elisa, 25 décembre 2026 ; dix élèves simulés ont essayé les leçons de conduite et les défis).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as C from '../src/engine/conduite-core.js';
import { leconsDe, lecon, position, bilan, chemin, horsAire } from '../src/app/lecons.js';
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
  const c = app.slice(app.indexOf('const causeCale'), app.indexOf('/* attendre qu')); for (const k of ['arret', 'frein', 'main', 'rapport', 'lache']) assert.match(c, new RegExp(`\\b${k}: \\[`), k); assert.match(c, /arrêtée sans l’embrayage/); assert.ok(!/Elle a calé : (lâche|pour|on )/.test(c), 'la raison en grand, l’ordre dessous : jamais deux ordres');
  // la mécanique le confirme : en deuxième, freiner jusqu'à l'arrêt sans débrayer fait bien caler
  const V = C.mecanique('manuelle'); Object.assign(V, { rap: '2', emb: 0, frein: 0, v: 6, w: 200 }); for (let i = 0; i < 240; i++) { V.frein = 0.5; V.pas(1 / 60); } assert.ok(V.cale);
});
test('trop tôt, trop tard : en mètres', () => {
  const L = lecon('arret', 'auto'), y = L.plotY, p = d => position(L, { x: 1.75, y: d, a: 0 }); assert.ok(Math.abs(p(y - C.AUTO.av - 3).ecart - 3) < 1e-9 && p(y - C.AUTO.av - 3).court); assert.ok(Math.abs(p(y + C.AUTO.ar + 2).ecart - 2) < 1e-9 && !p(y + C.AUTO.ar + 2).court); assert.equal(p(y).ecart, 0);
  const l = bilan(L, { x: 1.75, y: y - C.AUTO.av - 3, a: 0 }, {}).lignes[0]; assert.equal(l[1], false); assert.ok(Math.abs(l[2] - 3) < 1e-9); assert.match(app, /'Arrêté trop tôt', `Il manquait \$\{enM\(d\)\}/); assert.match(app, /'Arrêté trop tard'/);
});
test('une manœuvre mal partie : la cause, puis une seule issue, « Reprendre » ; on ne répète plus « c’est bloqué »', () => {
  const p = app.slice(app.indexOf('function pourquoi(S)'), app.indexOf('/* un coup de pouce')); for (const t of ['Volant tourné du mauvais côté', 'Volant pas assez tourné', 'Volant trop tourné', 'Volant tourné trop tôt', 'Volant remis au milieu trop tard', 'Volant pas remis au milieu', 'au-delà du milieu', 'trop loin', 'sans tourner le volant']) assert.ok(p.includes(t), t);
  assert.match(app, /const perdue = \(S, t\) => erreur\(S, t, 'Touche « Reprendre »\.'/); assert.ok(!app.includes('Par là, c’est bloqué')); assert.ok(!app.includes('Mal parti, ça arrive'));
});
test('une seule erreur à la fois, qui reste jusqu’à ce qu’on agisse', () => {
  for (const f of ['const dire = (S, t', 'const petite = (S, t', 'async function alerte(S, t', 'function indice(S, on)', 'function erreur(S, t']) { const i = app.indexOf(f); assert.ok(i > 0, f); assert.match(app.slice(i, i + 220), /if \(S\.err\) return/, f); }
  assert.match(app, /if \(t0 > 0\.9 && fini\(\)\) repare\(S\)/); for (const c of ['CALE[c][0]', 'Personne derrière ? On regarde avant de reculer.', 'Quelqu’un passe derrière toi.']) assert.ok(app.includes(c), c);
});
test('bloqué : « Reprendre » est le seul bouton plein', () => { assert.match(app, /classList\.toggle\('bloque', oui\)/); assert.match(css, /\.bloque \.pi-ind\{[^}]*background:#fff;color:var\(--bleu\)/); assert.match(css, /\.bloque \.pi-va:not\(\.la\):not\(\[data-arret\]\)\{background:rgba\(255,255,255,\.13\)/); });
test('là où l’on peut rouler : tout le bon chemin y tient, pas la pelouse ni l’autre trottoir', () => {
  for (const m of ['auto', 'manuelle']) for (const l of leconsDe(m)) { const L = lecon(l.id, m); if (!L.aires) continue; for (const p of chemin(L)) assert.ok(!horsAire(L, p), `${l.id} ${JSON.stringify(p)}`); assert.ok(horsAire(L, { x: -30, y: 0, a: 0 }), l.id); }
  assert.ok(horsAire(lecon('courbe', 'auto'), { x: 12, y: 6, a: 0 }), 'dans la rue à droite, pas sur l’herbe du coin');
});
test('« jusqu’au plot » : le plot et sa goutte orange se voient dès le départ', () => { for (const id of ['arriere', 'courbe']) { const d = lecon(id, 'auto').decor, [x, y] = d.plots[0]; assert.ok(x > d.vue[0] && x < d.vue[2] - 0.8, id); assert.ok(y > d.vue[1] - 5, id); } assert.match(piste, /bouee = goutte\(\); bouee\.position\.set\(x, 1\.25, -y\)/); });
test('il a regardé : il ne reste que l’œil, la place se voit en entier', () => { assert.match(app, /classList\.add\('vu'\)/); assert.match(css, /#piOeil\.vu:not\(\.vise\):not\(\.on\) span\{display:none\}/); });
test('rien d’une leçon ne traîne dans la suivante', () => { const c = app.slice(app.indexOf('function commence('), app.indexOf('function arrete()')); assert.match(c, /\$\('#piInd'\); b\.hidden = true; b\.onclick = null/); assert.match(app, /function reprend\(S\) \{\n  if \(!vif\(S\)\) return;/); });
test('boîte manuelle : jamais « D » au compteur', () => { assert.ok(!/rap: m \? m\.rap : 'D'/.test(piste)); });

/* ---------- le temps de lire ---------- */
test('le repère se dit en entier, et on a le temps de le regarder', () => {
  for (const m of ['auto', 'manuelle']) for (const id of ['bataille', 'creneau', 'epi', 'epi-avant']) { const g = lecon(id, m).gestes.find(x => x.repere); assert.match(g.ici, /^C’est ici : /, id); assert.ok(g.ici.length < 64, g.ici); }
  assert.match(app, /classList\.contains\('grand'\) \? 1500 \+ t\.length \* 62 : 1100 \+ t\.length \* 42/); assert.match(app, /run && run\.intro && e\.target\.closest && e\.target\.closest\('#v-piste'\)/, 'un toucher sur la scène passe à la suite');
});
test('on ne fait pas relire le but qu’on vient de lire sur la page d’avant', () => { assert.match(app, /debut: lu \? false : undefined/); assert.match(app, /else ouvrir\(l\.id, phase, true\)/); });
test('sans aide, avec l’aide affichée, la voiture s’arrête d’elle-même au bon endroit', () => { assert.match(app, /const resteA = S =>/); assert.match(app, /S\.stop = C\.roule/); });
test('les lignes bleues montrent où ira la voiture, puis s’effacent quand la leçon est réussie', () => { assert.match(app, /S\.lignes = !S\.blanc && !\(\(faitDe\(S\.m, L\.id\)\.etoiles \|\| 0\) >= 2\)/); });
test('les mots vont à tout le monde : « sans aide », pas « tout seul »', () => { assert.ok(!/['>]Tout seul['<]/.test(app)); assert.match(app, /Maintenant, sans aide/); });
test('le bilan d’une leçon sur route se voit de dehors, sans compteur par-dessus', () => { assert.match(app, /if \(S\.L\.route && S\.vue === 'bord'\)[^\n]*S\.W\.vue\(S\.W\.base\)/); assert.match(app, /\$\('#piCompt'\)\.hidden = \$\('#piVue'\)\.hidden = true/); });
test('la leçon des vitesses montre les tours en chiffres, orange quand c’est le moment', () => { assert.match(app, /classList\.toggle\('bon', n >= 2300/); assert.match(css, /\.pi-compt\.tours\.bon em\{background:var\(--orange\)\}/); });

/* ---------- venir pour conduire ---------- */
test('« J’apprends à conduire » : on arrive sur les leçons, et l’accueil les propose', () => {
  assert.match(lis('src/app/profil.js'), /id: 'conduire', t: 'J’apprends à conduire'/); assert.match(lis('src/app/main.js'), /but\(\) === 'conduire' \? 'conduire' : 'salle'/);
  const base = { but: 'conduire', jj: {}, coursTotal: 35, coursVus: 0, conduite: { rang: 2, total: 12, titre: 'Passer les vitesses', part: 1 / 12, fini: false, commence: true } }, s = suite(base);
  assert.equal(s.k, 'conduire'); assert.equal(s.titre, 'Passer les vitesses'); assert.equal(s.sur, 'Conduire · leçon 2'); assert.equal(s.mot, 'Continuer'); assert.deepEqual(s.lien, ['Apprendre le code', 'code']);
  assert.equal(suite({ ...base, conduite: { ...base.conduite, total: 0, titre: 'Apprendre à conduire', commence: false } }).mot, 'Choisir ma boîte'); assert.equal(suite({ ...base, conduite: { ...base.conduite, fini: true } }).k, 'cours'); assert.notEqual(suite({ ...base, but: 'code' }).k, 'conduire');
});
test('qui conduit déjà va droit au but : « Sans aide » dès l’onglet, et les vraies pédales après la leçon guidée', () => { assert.match(app, /lance\(b\.dataset\.temps === '2' \? 'seul' : debut\(L0\)\)/); assert.match(app, /\['Vraies pédales', LEVIER\[m\], va\('seul', L\.id, true\)\]/); assert.ok(leconsDe('manuelle').length === 13); });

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

/* ---------- les défis, un par un ---------- */
test('feu orange : un feu à la fois, et le verdict dit ce qui vient de se passer', () => { for (const t of ['Arrêt correct', 'Il fallait continuer', 'Arrêté dans le carrefour', 'Feu rouge franchi', 'Tu pouvais t’arrêter', 'Bonne décision']) assert.ok(exos.includes(`title = '${t}'`) || exos.includes(`'${t}'`), t); assert.match(exos, /freine = !!tPress && v - W\.player\.v > 1\.5/); });
test('un défi quitté s’arrête net : ni voix ni scène derrière, et on revient sur la liste', () => { const i = exos.indexOf('function stopRun'); assert.ok(i > 0); assert.match(exos.slice(i, i + 600), /taire\(\)/); assert.match(exos, /pb:defis/); assert.match(lis('src/app/screens.js'), /pb:defis/); });
test('aux croisements : un square, pas une maquette vide ; et chaque variable a sa déclaration', () => { assert.match(sim, /this\.parc\(S\)/); assert.match(sim, /\bparc\(S, w = 7\)/); assert.match(sim, /const but = grossit\(\), cam = K\.camera\(\)/); assert.match(piste, /let D = null, bouee = null/); });

test('aucun bout de code avalé par un commentaire en milieu de ligne', () => {
  // arrivé deux fois : « Regarder » restait caché, une leçon restait bloquée, et rien ne le disait
  const dans = d => fs.readdirSync(d, { withFileTypes: true }).flatMap(e => (e.name === 'vendor' ? [] : e.isDirectory() ? dans(`${d}/${e.name}`) : e.name.endsWith('.js') ? [`${d}/${e.name}`] : []));
  for (const f of dans('src')) lis(f).split('\n').forEach((l, i) => { const m = l.match(/(?<!:)\/\/(?!\/)(.*)$/); if (!m || l.trim().startsWith('//')) return; assert.ok(!/\$\('|=> |\bconst \w+ =|\breturn [\w(!]|\bif \([!\w]|\.classList|\.hidden =/.test(m[1]), `${f}:${i + 1} ${m[1].slice(0, 90)}`); });
});
test('avec Plot, « Regarder » n’apparaît que quand il faut regarder', () => { assert.match(app, /classList\.toggle\('attend', S\.phase === 'avec'\)/); assert.match(app, /\$\('#piOeil'\)\.hidden = !!S\.L\.route \|\| S\.L\.id === 'tourner' \|\| S\.phase === 'regarde'/); assert.match(css, /#piOeil\.attend:not\(\.vise\):not\(\.on\)\{opacity:0;visibility:hidden/); });

test('partout où la voix parle, on peut la faire répéter ; la couper se fait en haut, d’un seul geste', () => {
  assert.match(exos, /Voice\.on \? 'Réécouter' : 'Écouter'/); assert.ok(!/Voice\.on \? 'Couper' :/.test(exos)); assert.match(exos, /\$\{body \? redire\(\) : ''\}<button class="btn" id="xNext">Continuer/); assert.match(css, /#s-exo\.enq #xPas,#s-exo\.enq\.examen #xVoix\{display:none\}/); assert.match(html, /id="piRe" aria-label="Réécouter"/); assert.match(html, /id="sLire" aria-label="Écouter la question"/);
});

/* ---------- les petits iPhone ---------- */
test('petit écran : l’accueil, l’arrivée et « Mon examen » laissent la place au texte', () => { assert.match(css, /@media\(max-height:620px\)\{#v-salle\{min-height:165px\}\}/); assert.match(css, /@media\(max-height:620px\)\{#v-jourj\{min-height:130px\}\}/); assert.match(css, /#s-bienvenue\[data-step="but"\] \.but\{min-height:50px/); });
test('rien de fait : pas de point orange collé au bord', () => { assert.match(lis('src/app/nu.js'), /classList\.toggle\('vide', but === 0/); assert.match(css, /\.jaugee\.vide>\.j-p/); });
