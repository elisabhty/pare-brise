/* La refonte 3D de décembre 2026 : parcours en 3D, poste de conduite, plateau de Plot, série, transitions sans flash. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const lis = f => fs.readFileSync(f, 'utf8');
const html = lis('src/index.html'), css = lis('src/styles.css'), nav = lis('src/app/nav.js'), exos = lis('src/app/exos.js'), fete = lis('src/app/fete.js'), moteur = lis('src/engine/engine.js'), sim = lis('src/engine/sim.js'), monde = lis('src/engine/monde.js'), parcours = lis('src/app/parcours3d.js'), profil = lis('src/app/profil.js');
const cours = fs.readdirSync('content/cours').map(f => JSON.parse(lis('content/cours/' + f)));

test('chaque cours a son paysage sur la route des 35 étapes', () => {
  const b = parcours.slice(parcours.indexOf('const BIOMES'), parcours.indexOf('export const rangActuel'));
  const biomes = new Set([...monde.matchAll(/'(ville|village|campagne|foret|montagne|neige)'/g)].map(m => m[1]));
  for (const c of cours) { const m = b.match(new RegExp(`['\\s{]${c.id}'?: '(\\w+)'`)); assert.ok(m, `${c.id} n’a pas de paysage`); assert.ok(biomes.has(m[1]), `${m[1]} inconnu du moteur`); }
});
test('l’accueil, les cours et l’arrivée partagent le même monde : pas de coupure de l’un à l’autre', () => {
  const src = fs.readdirSync('src/app').map(f => lis('src/app/' + f)).join('\n');
  for (const e of ['salle', 'parcours', 'bienvenue']) assert.match(src, new RegExp(`register\\('${e}', \\{ world: (MONDE \\? 'monde'|'monde')`), e);
});
test('un changement de monde se fait en fondu enchaîné ; le rideau sombre ne sert qu’au titre d’un cours', () => {
  assert.match(nav, /rideau = worldChange && prev && !opts\.noCurtain && \(!!opts\.slate \|\| !Engine\.xfade\)/);
  assert.match(nav, /if \(fondu\) Engine\.xfade\(/);
});
test('la carte d’une question ne peut plus être cachée par le minuteur de la carte précédente', () => {
  assert.match(exos, /function montreCarte\(c\) \{ clearTimeout\(tCarteX\)/);
  assert.match(exos, /hideCard: cacheCarte,/);
  assert.equal((exos.match(/\$\('#xCard'\); c\.classList\.remove\('on'\); setTimeout/g) || []).length, 0);
});
test('le poste de conduite : vraie 3D, et un rétroviseur qui montre l’arrière', () => {
  assert.match(sim, /buildCockpit\(/); assert.match(lis('src/engine/cockpit.js'), /WebGLRenderTarget/);
  assert.ok(!html.includes('class="dash'), 'plus de tableau de bord plat');
});
test('chaque geste demandé à Plot existe', () => {
  const p3 = lis('src/engine/plot3d.js'), gestes = ['coucou', 'joie', 'pouce', 'decu', 'pense', 'montre', 'surprise'];
  gestes.forEach(g => assert.ok(new RegExp(`\\b${g}\\b`).test(p3), g));
  for (const src of [exos, fete, parcours, profil, moteur, monde]) for (const m of src.matchAll(/plot\.joue\('(\w+)'\)/g)) assert.ok(gestes.includes(m[1]), m[1]);
});
test('la série : une fête par jour, la semaine en sept ronds, le mois replié', () => {
  assert.match(fete, /serieFetee/); assert.match(fete, /class="sr-sem"/); assert.match(fete, /pli\(cap\(mois/);
  assert.ok(html.includes('id="serieOv"') && html.includes('data-serie'));
});
test('tout mouvement se calme si l’iPhone le demande', () => {
  // tous les blocs « réduire les animations » de la feuille de style, réunis
  const calme = css.split('@media (prefers-reduced-motion:reduce)').slice(1).map(b => { let n = 0; for (let k = 0; k < b.length; k++) { if (b[k] === '{') n++; else if (b[k] === '}' && --n === 0) return b.slice(0, k); } return b; }).join('\n');
  for (const k of ['.screen.entre', '.sr-fl', '.xcombo', '.bandeau']) assert.ok(calme.includes(k), k);
  assert.match(lis('src/app/util.js'), /prefers-reduced-motion/);
});
test('chaque écran nouveau a un nom pour VoiceOver', () => {
  for (const id of ['serieOv', 'pvCarte', 'stkPill', 'meBtn', 'pvListe', 'cPlus', 'xQuit', 'sQuit']) assert.ok(html.includes(`id="${id}"`), id);
  assert.match(html, /id="serieOv"[^>]*role="dialog"[^>]*aria-/);
});
test('aucun flou d’arrière-plan : il faisait sauter le haut de la 3D et alourdissait le défilement', () => {
  const fin = css.slice(css.indexOf("/* plus aucun flou d'arrière-plan"));
  const regle = fin.match(/([^{}]*)\{-webkit-backdrop-filter:none!important;backdrop-filter:none!important\}/); assert.ok(regle);
  for (const k of ['.glass', '.ibtn.glass', '.xmsg', '.seekflash']) assert.ok(regle[1].includes(k), k);
});

/* Retours d'Elisa du 22 décembre 2026 : panneaux flous, arrêts pour rien, typographie. */
const { qualite } = await import('../src/engine/qualite.js');
const jouer = (cout, plafond, n = 3000) => { const q = qualite(); let nets = 0; for (let i = 0; i < n; i++) { const c = cout * q.niveau ** 2; q.image(Math.max(plafond, Math.ceil(c * 60 - 1e-9) / 60) + Math.sin(i * 12.9) * 0.0006); if (q.niveau === 1) nets++; } return { q, nets: nets / n }; };
test('économie d’énergie (30 images par seconde) : l’image reste nette', () => {
  const { q, nets } = jouer(0.012, 1 / 30); assert.equal(q.niveau, 1); assert.ok(nets > 0.95, String(nets));
  assert.equal(jouer(0.01, 1 / 60).nets, 1);
  assert.ok(jouer(0.045, 1 / 60).q.niveau < 1, 'un téléphone vraiment lent baisse bien la résolution');
});
test('changer de résolution ne vide jamais l’écran', () => {
  assert.match(moteur, /if \(retailler\) \{ retailler = false; resize\(\);/); assert.match(moteur, /function recadre\(\)/); assert.ok(!/new ResizeObserver\(resize\)/.test(moteur));
});
test('les leçons de panneaux : la voiture ne s’arrête jamais', () => {
  const sc = lis('src/app/scenes.js'), i = moteur.indexOf('    rouler(ids, eta'), corps = moteur.slice(i, moteur.indexOf('    async present(', i));
  assert.ok(i > 0 && !/setSpeed\(0/.test(corps)); assert.match(moteur, /speedTarget = n < 0 \? VIT : Math\.max\(6\.6/);
  assert.match(sc, /famille: \{\n    enter\(sc, ctx\) \{ route\(sc, ctx\); \}/); assert.match(sc, /panneaux: \{\n    enter\(sc, ctx\) \{ route\(sc, ctx\); \}/);
  const rep = moteur.slice(moteur.indexOf('    async markers('), moteur.indexOf('    clearMarkers,')); assert.ok(!/setSpeed\(0/.test(rep), 'les distances se lisent en roulant');
});
test('une seule échelle de tailles de texte', () => {
  const ech = [11, 12, 13, 15, 17, 20, 24, 28, 34, 44, 56, 72, 96], t = [...css.matchAll(/font-size:([\d.]+)px/g)].map(m => +m[1]);
  assert.deepEqual([...new Set(t)].filter(x => !ech.includes(x)), []);
  assert.match(css, /--fd:"Barlow"/); assert.ok(fs.existsSync('src/assets/polices/barlow-latin-700-normal.woff2'));
});
test('la carte du panneau : jamais un code, toujours un nom et ce qu’on doit faire', async () => {
  const { legende, reperes } = await import('../src/app/cartepanneau.js');
  assert.deepEqual(legende('A1a', ['A1a', 'Virage dangereux'], 3), ['Virage à droite', 'Virage dangereux']);
  assert.deepEqual(legende('B6a1', ['Une barre', 'Stationnement interdit, arrêt permis'], 2), ['Une barre', 'Stationnement interdit, arrêt permis']);
  assert.equal(legende('B211', ['B21c1', 'Tourner à droite'], 3)[0], 'Tourner à droite');
  assert.equal(reperes('150 m avant hors ville · 50 m en ville').length, 2); assert.equal(reperes('Bord rouge, ou tout rouge'), null);
  for (const f of fs.readdirSync('content/cours')) for (const s of JSON.parse(lis(`content/cours/${f}`)).scenes) if (s.type === 'famille' || s.type === 'panneaux') s.panneaux.forEach((id, k) => { const [n, x] = legende(id, (s.etiquettes || [])[k], s.panneaux.length); assert.ok(n && !/^[A-Z]{1,3}\d/.test(n), `${f} ${id} : ${n}`); assert.ok(x, `${f} ${id} : rien à dire`); });
});
