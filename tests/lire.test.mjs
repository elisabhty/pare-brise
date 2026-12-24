// Bien lire les questions : lexique, pièges de formulation, lecture facile ; et les outils de l'après-échec.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { LEXIQUE, LIRE, lexify, motDe } from '../src/app/lexique.js';

const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const coursIds = new Set(fs.readdirSync('content/cours').map(f => JSON.parse(fs.readFileSync(`content/cours/${f}`, 'utf8')).id));

test('le lexique : des mots du code, en phrases courtes, chacun relié à un cours qui existe', () => {
  assert.ok(LEXIQUE.length >= 25);
  assert.equal(new Set(LEXIQUE.map(l => l.mot)).size, LEXIQUE.length);
  LEXIQUE.forEach(l => {
    assert.ok(l.def.length >= 25 && l.def.length <= 170, `${l.mot} : ${l.def.length}`);
    assert.ok(/[.!]$/.test(l.def) && !/  |\.\./.test(l.def), l.mot);
    assert.ok(l.formes.length, l.mot);
    assert.ok(l.cours === null || coursIds.has(l.cours), `${l.mot} → ${l.cours}`);
  });
  // les mêmes chiffres que les cours
  assert.match(motDe('zone de rencontre').def, /20 km\/h/);
  assert.match(motDe('distance de sécurité').def, /2 secondes/);
  assert.match(motDe('probatoire').def, /3 ans.*2 ans.*6 points/);
});

test('dans une question, un mot du lexique est souligné une seule fois, et le texte reste intact', () => {
  const t = 'En agglomération, sur une chaussée séparée, puis une autre chaussée : je <peux>';
  const h = lexify(t, esc);
  assert.equal((h.match(/class="lx"/g) || []).length, 2);
  assert.match(h, /data-lx="Agglomération">agglomération<\/a>/);
  assert.match(h, /data-lx="Chaussée">chaussée<\/a> séparée/);
  assert.ok(h.includes('&lt;peux&gt;'));
  assert.equal(h.replace(/<a[^>]*>|<\/a>/g, '').replace(/&lt;/g, '<').replace(/&gt;/g, '>'), t);
  assert.equal(lexify('Rien à souligner ici', esc), 'Rien à souligner ici');
  assert.match(lexify('Un sas vélo', esc), /data-lx="Sas vélo"/);              // la forme la plus longue gagne
  assert.match(lexify('Les chaussées séparées', esc), /data-lx="Chaussées séparées"/);
});

test('lire une question : six règles de lecture, sans règle de conduite nouvelle', () => {
  assert.equal(LIRE.length, 6);
  LIRE.forEach(([t, s]) => assert.ok(t.length < 50 && s.length < 160 && /[.!]$/.test(s), t));
  assert.match(LIRE[0][1], /coche-les toutes/);
  assert.match(LIRE[1][0], /je peux.*je dois/i);
});

test('les pages et les gestes existent : pièges, lexique, lecture facile, respirer, plan après un échec', () => {
  const html = fs.readFileSync('src/index.html', 'utf8'), scr = fs.readFileSync('src/app/screens.js', 'utf8');
  ['id="s-pieges"', 'id="s-lexique"', 'id="lxFiltre"'].forEach(k => assert.ok(html.includes(k), k));
  assert.ok(scr.includes("['pieges', 'Les pièges']") && scr.includes("['lexique', 'Lexique']"));
  // « Lecture facile » : dès la première page, dans le profil, et « Aa » pendant une série comme pendant une pratique
  assert.equal((html.match(/data-lf role="switch"/g) || []).length, 3);
  { const pr = fs.readFileSync('src/app/profil.js', 'utf8'); assert.ok(pr.includes("reglageHTML('lf')") && pr.includes("['lf', 'voix', 'sons', moyen() ? 'vibre' : '', 'discret'].filter(Boolean).map(reglageHTML)")); }
  assert.ok(scr.includes("register('pieges'") && scr.includes("register('lexique'"));
  const css = fs.readFileSync('src/styles.css', 'utf8');
  assert.match(css, /html\.lf \.ex-text\{letter-spacing:\.015em/);
  const rs = fs.readFileSync('src/app/respire.js', 'utf8');
  assert.match(rs, /const IN = 4000, OUT = 6000, TOURS = 6;/);
  const jj = fs.readFileSync('src/app/jourj.js', 'utf8');
  assert.ok(jj.includes("rattrapage: e => rattrapageHTML(e)") && jj.includes('data-releve') && jj.includes('data-respire'));
  // en examen, pas de lexique : comme le jour J
  assert.match(fs.readFileSync('src/app/serie.js', 'utf8'), /if \(this\.cfg\.mode === 'examen'\) \$\('#sText'\)\.textContent = q\.q; else \$\('#sText'\)\.innerHTML = lexify\(q\.q, esc\);/);
});

test('« Lecture facile » : tout le texte monte d’un cran, sans qu’aucune règle ne passe devant une autre', async () => {
  const { lectureFacile } = await import('../scripts/lecture-facile.mjs');
  assert.equal(lectureFacile('.a{font-size:13px}.b .a{color:red}html.grand .c{font-size:15px!important}'), 'html.lf .a{font-size:15px}html.lf.grand .c{font-size:17px!important}');
  assert.equal(lectureFacile('.a:is(.b,.c),.d{font:600 17px/1.2 var(--f)}'), 'html.lf .a:is(.b,.c),html.lf .d{font-size:20px}');
  assert.equal(lectureFacile('@media (max-height:700px){.t{font-size:28px}}@keyframes k{0%{font-size:3px}}'), '@media (max-height:700px){html.lf .t{font-size:28px}}');
  const css = fs.readFileSync('src/styles.css', 'utf8'), lf = lectureFacile(css), n = r => (r.match(/font-size:/g) || []).length;
  assert.ok(n(lf) > 220, `${n(lf)} tailles`); assert.ok(!/font-size:1[12]px/.test(lf), 'plus aucun texte de 11 ou 12 px');
  assert.match(fs.readFileSync('build.mjs', 'utf8'), /lectureFacile\(styles\)/);
  assert.match(fs.readFileSync('src/app/util.js', 'utf8'), /if \(lf\) k = Math\.max\(1, k\)/);
});
test('« pour qu’il te voie » n’est pas une voie de circulation', () => {
  assert.ok(!/data-lx/.test(lexify('Il faut qu’on te voie de loin.', x => x)));
  assert.match(lexify('Pour qu’il te voie, reste dans ta voie.', x => x), /ta <a[^>]*data-lx="Voie">voie<\/a>/);
});
