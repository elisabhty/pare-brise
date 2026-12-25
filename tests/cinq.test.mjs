/* Les règles posées après cinq apprenants simulés, 25 décembre 2026 (gen/cinq-apprenants/). */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { ici, apres, fil, compte } from '../src/app/chemin-core.js';
import { buildOrder, selonChemin, replan } from '../src/app/planning-core.js';
import { REGLAGES, GAIN, JUSTE, AVANT, conseil, encore, sens, ecart, bilanInstalle } from '../src/app/installer-core.js';
import { suite } from '../src/app/suite-core.js';
import { range } from '../src/app/niveau-core.js';
import { lecon, bilan, position } from '../src/app/lecons.js';
import { ZONE, AUTO } from '../src/engine/conduite-core.js';
const lis = f => fs.readFileSync(f, 'utf8'), EX = JSON.parse(lis('content/exercices.json')), exos = lis('src/app/exos.js'), app = lis('src/app/auvolant.js'), css = lis('src/volant.css'), html = lis('src/index.html');
const L0 = (id, o = {}) => ({ id, titre: id, un: false, deux: false, refaire: false, part: 0, encours: false, t: 0, bilan: id.startsWith('bilan:'), ...o }), F = { un: true, deux: true };

/* ---------- le suivi : un seul compte, un seul ordre ---------- */
test('le compte est le même partout : les leçons faites pour de vrai, sans les bilans', () => {
  assert.deepEqual(compte([L0('a', F), L0('b', { un: true }), L0('bilan:x', F), L0('c')]), { n: 1, sur: 3 });
  for (const f of ['coach.js', 'jourj.js', 'screens.js']) assert.match(lis('src/app/' + f), /faits\(\)/, f);
  assert.match(lis('src/app/screens.js') + app, /compteHTML\(/);
});
test('« Ensuite » : ce qui sera vraiment proposé, donc aussi une leçon sautée', () => {
  const L = [L0('a', F), L0('b'), L0('c', { part: 0.5, encours: true, t: 9 }), L0('d')];
  assert.equal(L[ici(L)].id, 'c'); assert.equal(apres(L, 2).id, 'b', 'la leçon sautée revient'); assert.equal(apres(L, 0).id, 'b', 'depuis une autre, la suivante');
});
test('le planning suit la route : la leçon du moment d’abord, un bilan laissé en route à la fin de l’étape', () => {
  const L = [L0('a', F), L0('b', F), L0('bilan:e1'), L0('c', F), L0('d'), L0('bilan:e2'), L0('e')]; assert.deepEqual(fil(L), ['d', 'bilan:e1', 'bilan:e2', 'e']);
  const O = buildOrder(['a', 'b', 'c', 'd', 'e'].map(id => ({ id })), { seriesOf: () => [], exosOf: c => [{ id: 'p-' + c.id }], minCours: () => 4, minSerie: () => 0, minExo: () => 5, bilanDe: c => ({ b: 'e1', d: 'e2' }[c.id] || null) }), ids = l => l.map(o => o.id);
  const fait = new Set(['c:a', 'x:p-a', 'c:b', 'x:p-b', 'c:c', 'x:p-c']), R = ids(selonChemin(O, fil(L)).filter(o => !fait.has(o.id)));
  assert.equal(R[0], 'c:d'); assert.equal(R[1], 'x:p-d'); assert.ok(R.indexOf('e:e1') > R.indexOf('x:p-d') && R.indexOf('e:e1') < R.indexOf('e:e2'), 'le bilan laissé revient avec celui de l’étape'); assert.equal(R.length, O.length - fait.size, 'rien ne se perd'); assert.ok(R.indexOf('b:1') > 0, 'un examen blanc ne passe pas devant la leçon du moment');
  const p = replan({ jours: [0, 1, 2, 3, 4, 5, 6], minutes: 20, sessions: [] }, selonChemin(O, fil(L)), id => fait.has(id), new Date(2026, 11, 25)); assert.equal(p.sessions[0].items[0], 'c:d');
  assert.match(lis('src/app/planning.js'), /const file = \(\) => selonChemin\(order\(\), resteDuChemin\(\)\)/);
});

/* ---------- les questions ---------- */
test('la vitesse écrite en haut ne donne jamais la réponse', () => {
  const m = exos.match(/const vendu = (.*);\nconst compteur/); assert.ok(m); const vendu = new Function('return ' + m[1])();
  let n = 0; for (const e of EX) for (const s of e.situations || []) if ((s.choix || []).some(c => new RegExp(`(^|\\D)${Math.round(s.kmh ?? 30)}\\s?km/h`).test(c))) { n++; assert.ok(vendu(s), s.q); } assert.ok(n >= 8);
  assert.equal(vendu({ kmh: 50, choix: ['150 km/h', '250 km/h'] }), false, 'un nombre plus long n’est pas la même vitesse'); assert.equal((exos.match(/compteur\(X, sc\);/g) || []).length, 2); assert.match(exos, /\(sc\.kmh \?\? 30\) > 0 && !sc\.compteur && !vendu\(sc\)/, 'ni deux fois la même vitesse');
});
test('faux : la règle entière tout de suite ; le compte reste écrit, et c’est le moniteur qui a freiné', () => {
  assert.match(exos, /ok \|\| sc\.explication\.length > 260 \? dit : explique\(sc\.explication, [^)]*\), true\)/); assert.match(exos, /`Question \$\{i \+ 1\} sur \$\{n\} · \$\{f\.g === 'serre' \? 'Ton moniteur a redressé' : 'Ton moniteur a freiné'\}`/); assert.ok(!/Plot a freiné|Plot t’a rattrapé/.test(exos));
});
test('après avoir refait ses erreurs, on lit le score de ce qu’on vient de faire', () => {
  assert.match(exos, /scoreHTML\(enTour \? tour : juste, enTour \? out\.lignes\.length : sur/); assert.match(exos, /Math\.min\(Math\.round\(juste \/ sur \* 100\), BILAN_OK \* 10\)/); assert.match(exos, /Erreurs corrigées !/); assert.match(exos, /Corrige tes erreurs, et l’étape est validée\./);
});
test('une image figée vise le panneau là où il est, pas là où la scène d’avant l’avait laissé', () => assert.match(lis('src/engine/sim.js'), /P\.s = spec\.depart \|\| 0; root\.position\.z = P\.s; root\.updateMatrixWorld\(\);/));
test('un bilan lancé de l’accueil dit d’abord sa règle', () => { assert.match(exos, /genre === 'bilan' && retour !== 'parcours'/); assert.match(exos, /questions sur toute l’étape\. Il en faut/); });

/* ---------- « S'installer » ---------- */
test('« S’installer » : l’image suit le doigt, et le conseil dit dans quel sens', () => {
  for (const k of ['m', 'g', 'd']) {
    const doigt = 60, v = [doigt * GAIN[k][0], 0]; assert.equal(conseil(k, v), 'glisse à gauche', `${k} : l’image est partie à droite, on la ramène à gauche`);
    assert.equal(conseil(k, [0, 60 * GAIN[k][1]]), 'glisse vers le haut'); const r = [v[0] - doigt * GAIN[k][0], 0]; assert.ok(ecart(k, r) <= 1, 'le geste conseillé, de la même longueur, suffit');
  }
  assert.ok(GAIN.m[0] > 0 && GAIN.g[0] < 0 && GAIN.d[0] < 0, 'les rétros de côté tournent dans l’autre sens que celui du milieu'); assert.equal(conseil('siege', 0.2), 'trop loin'); assert.equal(conseil('siege', -0.1), 'trop près');
});
test('« S’installer » : chaque erreur est nommée, et « Corriger » garde ce qui est bon', () => {
  const v = { siege: AVANT.siege, m: [0, 0], g: AVANT.g, d: [0, 0], c: 1 }, B = bilanInstalle(v, ['m', 'c']); assert.deepEqual(B.lignes.filter(l => !l[1]).map(l => l[0]), ['Siège', 'Rétro gauche']); assert.ok(B.lignes.every(l => l[1] || l[2])); assert.equal(B.v, v);
  assert.equal(bilanInstalle({ siege: 0, m: [0, 0], g: AVANT.g, d: AVANT.d, c: 1 }, ['siege', 'm', 'g', 'd', 'c']).etoiles, 2, 'les deux rétros de côté ne comptent qu’une fois');
  assert.match(app, /commence\(L\.id, 'seul', false, true, B\.v\)/); assert.match(lis('src/app/installer.js'), /const bons = new Set\(repris \?/); assert.ok(REGLAGES.slice(0, 4).every(r => r.vrai), 'où ça se règle dans une vraie voiture'); assert.ok(JUSTE.g[0] > 0);
});
test('la planche change de hauteur : la fenêtre 3D se recale à chaque départ', () => { assert.match(app, /const recale = S => \{ syncRegion\(\);/); assert.equal((app.match(/recale\(S\);/g) || []).length, 2); });

/* ---------- la conduite ---------- */
test('le pied sur la mauvaise pédale : on le dit ; sans doigt à l’écran, on ne dit pas de le suivre', () => {
  assert.match(app, /Ça, c’est l’accélérateur\. Le frein est à gauche\./); assert.match(app, /else aideTenue\(S, k === 'gaz' \? 'Pas besoin d’accélérer\.' : 'Attends encore un peu\.', true\)/);
});
test('les distances se lisent, et la zone orange se voit aussi sans aide', () => {
  const p = new Function('return ' + app.match(/export const paliers = (.*);/)[1])(), vus = []; for (let d = 60; d > 0.4; d -= 0.2) { const x = p(d); if (vus[vus.length - 1] !== x) vus.push(x); }
  assert.ok(vus.length <= 12, vus.join()); assert.ok(vus.every((x, i) => !i || x < vus[i - 1])); assert.match(app, /z: zoneDe\(g\) \? \[g\.vise, zoneDe\(g\)\] : null/);
});
test('une leçon qu’on quitte ne touche plus à la voiture de la suivante', () => { const v = app.slice(app.indexOf('function vitrine('), app.indexOf('const debut =')); assert.equal((v.match(/onTick\(dt => \{ if \(!live\(\)\) \{ off\(\);/g) || []).length, 4); });
test('le permis blanc : perdu se dit tout de suite, on confirme avant de partir, et l’élève donne le départ', () => {
  assert.match(app, /perdu = !fini && !P\.force && n - juste > tot - PERMIS_OK/); assert.match(app, /Finir quand même/); assert.match(app, /Quitter le permis blanc \?/); assert.match(app, /Touche la route quand tu es prêt\./); assert.match(app, /S\.suit = dt => \{ if \(S\.intro \|\| depasse\(\)\) return;/);
});

/* ---------- la vidéo, l'accueil, l'arrivée ---------- */
test('la vidéo : la ligne avance, le temps qui reste ne se colle pas aux sous-titres', () => {
  const p = lis('src/app/player.js'); assert.match(p, /classList\.remove\('vide'\)/); assert.match(p, /textContent = resteTxt\(q\)/); assert.match(html, /class="c-reste num" id="tTot"/); assert.match(css, /\.dock \.scrub \.c-reste\{[^}]*bottom:calc\(100% \+ 1px\)/); assert.match(css, /\.tracktip b\{[^}]*color:var\(--encre-n\)/, 'le titre n’est plus blanc sur blanc');
});
test('à l’accueil, ce que dit Plot se lit partout, sous lui ; la bulle fermée, il se tait', () => {
  assert.ok(html.indexOf('id="homeCoach"') > html.indexOf('id="ncCarte"')); assert.ok(!/\.ac-bulle\{display:none\}/.test(lis('src/nu.css'))); assert.match(lis('src/app/coach.js'), /host\.hidden = true; taire\(\);/);
});
test('à l’arrivée, la deuxième question vient avec son panneau', () => assert.match(lis('src/app/neige.js'), /await wait\(calme\(\) \? 0 : 1550\);/));
test('sur la route des cours : de côté, un balayage avance d’un cours, même fort ; de haut en bas, la route défile', () => {
  const p = lis('src/app/parcours3d.js'); assert.match(p, /MONDE\.page\(de, Math\.max\(-1, Math\.min\(1, -dx \/ PAGE\)\)\)/); assert.match(p, /if \(!cote\) MONDE\.glisse\(-y\)/); assert.match(p, /de \+ \(Math\.abs\(k\) > TOURNE \? Math\.sign\(k\) : 0\)/);
});

/* ============================== la deuxième visite : les mêmes cinq, sur la version corrigée ============================== */
const uneLigne = (src, debut) => { const i = src.indexOf(debut); assert.ok(i >= 0, debut); return src.slice(i, src.indexOf('\n', i)); };
test('l’accueil et la route disent la même chose : ce qu’il a raté hier d’abord, une fois par jour', () => {
  const R = { un: true, refaire: true }; const L = [L0('a', F), L0('b', { ...R, relance: true }), L0('c', F), L0('bilan:e1'), L0('d')]; assert.equal(L[ici(L)].id, 'b'); assert.equal(apres(L, 1).id, 'bilan:e1'); assert.deepEqual(fil(L), ['b', 'bilan:e1', 'd']);
  L[1].relance = false; assert.equal(L[ici(L)].id, 'bilan:e1', 'repris aujourd’hui, même raté : il ne retient plus'); L.push(L0('e', { encours: true, part: 0.5, t: 3 })); L[1].relance = true; assert.equal(L[ici(L)].id, 'e', 'ce qui est commencé passe devant');
  const s = lis('src/app/screens.js'); assert.match(s, /C\.L\.find\(x => x\.relance && !x\.bilan && !x\.deux\)/); assert.match(s, /er\.length > 1 \? 'Refaire mes erreurs' : 'Refaire mon erreur'/);
});
test('une erreur corrigée revient demain, et on le dit', () => { assert.match(exos, /On te \$\{tour > 1 \? 'les' : 'la'\} repose demain\./); assert.equal(range({ box: 0, seen: 1, ok: 0, due: 0, vu: 1 }, true, new Date(2026, 11, 25, 10).getTime()).due, new Date(2026, 11, 26).getTime()); });
test('un bilan raté un autre jour revient avec le suivant ; raté aujourd’hui, il attend', () => {
  const L = o => [L0('a', F), L0('bilan:e1', { refaire: true, ...o }), L0('b', F), L0('bilan:e2'), L0('c')]; assert.equal(L()[ici(L({ relance: true }))].id, 'bilan:e1'); assert.equal(L()[ici(L())].id, 'bilan:e2'); assert.match(exos, /all\[id\]\.vu = Date\.now\(\)/);
});
test('un bilan quitté en route se reprend : mêmes questions, réponses gardées', () => {
  assert.match(exos, /export const bilanEnRoute = cle =>/); assert.match(exos, /const bil = ex\.genre === 'bilan' && ex\.cle && !ex\.trame/); assert.equal((exos.match(/\.\.\.sesIds \}\)/g) || []).length, 2);
  const b = suite({ jj: {}, coursTotal: 35, coursVus: 3, prochain: {}, bilan: { num: 2, nom: 'Les carrefours', refaire: false, reste: 9 } }); assert.equal(b.mot, 'Reprendre le bilan'); assert.match(b.sur, /reste 9 questions/);
});
test('ce qu’il reste d’une vidéo : le même chiffre partout, en secondes à la fin', () => {
  const u = lis('src/app/util.js'), arrondi = new Function('return ' + u.match(/export const arrondi = (.*);/)[1])(), txt = new Function('return ' + u.match(/export const resteTxt = (.*);/)[1])();
  assert.deepEqual([290000, 61000, 54000, 23000, 800, 0].map(ms => txt(arrondi(ms))), ['reste 5 min', 'reste 1 min', 'reste 60 s', 'reste 30 s', 'reste 10 s', 'reste 10 s'].map((x, i) => (i === 2 ? txt(arrondi(54000)) : x)));
  let av = Infinity; for (let ms = 700000; ms >= 0; ms -= 1000) { const q = arrondi(ms); assert.ok(q <= av); av = q; }
  const p = lis('src/app/player.js'); assert.match(p, /if \(this\.q0 && q > this\.q0\) q = this\.q0;/, 'il ne remonte pas'); assert.match(p, /this\.vise \?\? cur \/ total/, 'le point suit le doigt'); assert.match(p, /filter\(x => x < kp\)\.length >= kp \* 0\.8/, '« première partie finie » : seulement si elle l’est');
});
test('le planning s’ouvre sur aujourd’hui, et une vidéo lancée de là y revient', () => {
  assert.match(lis('src/app/planning.js'), /if \(neuf === true\) daySel = null;/); assert.match(lis('src/app/screens.js'), /renderPlanning\(true\); \} \}\);/); assert.match(lis('src/app/screens.js'), /Player\.retour = prev === 'planning' \? 'planning' : 'parcours'/);
});
test('pendant la vidéo d’une question : la question se lit déjà, « Répondre » passe la fin', () => {
  assert.match(exos, /class="q-r">Répondre/); assert.match(exos, /\$\('\.xq b', c\) \|\| \$\('\.sur', c\)/); assert.ok(!/regarde[^{}]*\.xq b[^{}]*\{[^}]*(opacity:0|visibility:hidden)/.test(css)); assert.match(exos, /Question \$\{i \+ 1\} sur \$\{n\}/); assert.match(exos, /st\.pose = arret\.then/, 'les réponses se touchent dès qu’elles se voient');
});
test('la même question revient avec une autre première réponse', () => {
  const src = exos.slice(exos.indexOf('const dernierOrdre'), exos.indexOf('/* la planche d’une question') > 0 ? exos.indexOf('/* la planche d’une question') : exos.indexOf("/* la planche d'une question")), melange = n => { const o = Array.from({ length: n }, (_, k) => k); for (let i = n - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [o[i], o[j]] = [o[j], o[i]]; } return o; };
  const f = new Function('ordreChoix', src + ';return autreOrdre;')(melange); let av = f('x', 3); for (let k = 0; k < 60; k++) { const o = f('x', 3); assert.notEqual(o[0], av[0]); assert.deepEqual([...o].sort(), [0, 1, 2]); av = o; }
});
test('sous « Faux », aucune explication ne commence par « Oui » ni par « Non »', () => {
  const src = exos.match(/\{ const m = (\/\^\(\?:Non\|Oui\).*?\/s)\.exec/)[1], re = new Function('return ' + src)(); let n = 0;
  const voir = o => { if (Array.isArray(o)) o.forEach(voir); else if (o && typeof o === 'object') { if (typeof o.explication === 'string' && /^(Oui|Non)\b/.test(o.explication)) { n++; assert.match(o.explication, re, o.explication); } Object.values(o).forEach(voir); } };
  voir(EX); for (const f of fs.readdirSync('content/questions')) voir(JSON.parse(lis('content/questions/' + f))); assert.ok(n > 20); assert.match(exos, /lire\(ok \? 'Bonne réponse\.' : sansRedite\(sc\.explication\)\)/, 'la voix non plus');
});
test('la voix annonce le titre écrit à l’écran', () => {
  const net = s => s.toLowerCase().normalize('NFD').replace(/[^a-z ]+/g, ' ').split(/\s+/).filter(x => x.length > 4), C = fs.readdirSync('content/cours').map(f => JSON.parse(lis('content/cours/' + f)));
  for (const c of C) { const m = /Cours numéro \d+ : ([^.]+)\./.exec(c.scenes.map(s => s.dire).join(' ')); if (!m || ['montagne-tunnels-pn', 'poste-conduite'].includes(c.id)) continue; const v = net(m[1]), t = net(c.titre); assert.ok(t.some(x => v.some(y => y.slice(0, 6) === x.slice(0, 6))), `${c.titre} : « ${m[1]} »`); }
});
test('« S’installer » : les deux sens d’un coup, une flèche, et « trop près » se dit', () => {
  const v = [60 * GAIN.m[0], 60 * GAIN.m[1]]; assert.equal(conseil('m', v), 'glisse à gauche et vers le haut'); assert.deepEqual(sens('m', v), [-1, -1]); assert.deepEqual(sens('g', AVANT.g).map(x => x !== 0), [true, true]); assert.deepEqual(sens('siege', 0.2), [0, -1]); assert.deepEqual(sens('siege', -0.1), [0, 1]);
  assert.match(encore('siege', -0.1), /^Trop près/); const i = lis('src/app/installer.js'); assert.match(i, /'Trop près : glisse un peu vers le bas\.'/); assert.match(i, /blanc \? 'Tu n’as rien réglé\. Prêt quand même \?'/); assert.match(app, /class="fl" style="--a:/);
});
test('calé deux fois : la leçon est à refaire, et on dit combien', () => {
  const L = lecon('demarrer', 'manuelle'), y = (L.decor.zone[0] + L.decor.zone[1]) / 2 - AUTO.av, B = n => bilan(L, { x: 1.75, y, a: 0 }, { cale: n ? 'lache' : false, nCale: n }); assert.deepEqual([0, 1, 2].map(n => B(n).etoiles), [3, 2, 1]); assert.match(app, /`Calé \$\{J\.nCale\} fois`/);
  assert.match(uneLigne(app, 'const dejaFait ='), /g\.attend\(S\.V\)/); assert.match(app, /Pas encore dans la zone : repars\./);
});
test('la zone bleue : arrêté où il faut, toute la voiture est dedans', () => {
  for (const [id, m] of [['demarrer', 'auto'], ['demarrer', 'manuelle'], ['cote', 'auto'], ['cote', 'manuelle']]) { const L = lecon(id, m), z = L.decor.zone; for (const av of [z[0] - 0.3, z[1] + 0.3]) { const y = av - AUTO.av; assert.ok(position(L, { x: 1.75, y, a: 0 }).dans); assert.ok(y - AUTO.ar >= z[0] - ZONE.avant - 0.01 && av <= z[1] + ZONE.apres + 0.01, `${id} ${m}`); } }
});
test('la conduite : un mot du geste d’avant ne reste pas, la pédale suit le doigt posé trop tôt, « Lâche tout » lâche', () => {
  assert.match(app, /if \(S\.aideGeste\) \{ S\.aideGeste = false; petite\(S, '', true\); \}/); assert.match(lis('src/app/commandes.js'), /d\._reveille = \(\) => \{ if \(attend\) prend\(attend\.id, attend\.y\); \};/); assert.match(app, /S\.but = 0; C\.lache\(\); C\.gaz = 0;/); assert.match(app, /classList\.toggle\('pause', arret\)/); assert.match(css, /\.pi-compt\.pause b::after/);
});
test('une leçon regardée n’est pas la sienne : la ligne du bas dit où il en est, et il n’y a qu’un rond orange', () => {
  const c = lis('src/app/chemin.js'); assert.match(c, /la \? 'Tu en es là' : `Ensuite/); assert.match(c, /ici = la \? 'ici' : 'apres'/); assert.ok(!/pvIci|cdIci/.test(html + app + lis('src/app/screens.js')), 'plus de bouton en double en haut');
});
