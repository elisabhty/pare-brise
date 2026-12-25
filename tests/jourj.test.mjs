// Onglets de l'app et onglet « Réserver » (le vrai examen).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { lire, PRIX, OPERATEURS, ANTS, AGES, DOCS, ageOk, docsNeph, docsPrets, NEPH_SEMAINES, fenetreNeph, attenteNeph, REGLES, cpOk, lienLaPoste, heureOk, dateOk, heureFr, joursAvant, dernierJourPourReserver, etape, niveau, badge, SEUIL, SEUIL_PRET, N_PRET } from '../src/app/jourj-core.js';
import { fromIso, iso } from '../src/app/dates.js';

const html = fs.readFileSync('src/index.html', 'utf8'), nav = fs.readFileSync('src/app/nav.js', 'utf8');
const src = ['screens', 'exos', 'jourj', 'planning', 'main', 'scenes', 'auvolant'].map(f => fs.readFileSync(`src/app/${f}.js`, 'utf8')).join('\n');
const VEN = fromIso('2026-11-13');
const tabs = [...html.match(/<nav class="tabbar"[\s\S]*?<\/nav>/)[0].matchAll(/data-go="(\w+)"[\s\S]*?<span[^>]*>([^<]+)<\/span>/g)].map(m => [m[1], m[2]]);

test('cinq onglets : Accueil, Cours, S’entraîner, Conduire, Mon examen', () => {
  assert.deepEqual(tabs, [['salle', 'Accueil'], ['parcours', 'Cours'], ['entrainer', 'S’entraîner'], ['conduire', 'Conduire'], ['jourj', 'Mon examen']]);
  tabs.forEach(([id]) => { assert.ok(html.includes(`id="s-${id}"`), `écran ${id}`); assert.ok(src.includes(`register('${id}'`), `écran ${id} enregistré`); });
  // le planning est une page de l'accueil : le calendrier de l'accueil y mène, un rond en ramène, et l'onglet Accueil reste allumé
  assert.ok(html.includes('id="plBtn" data-go="planning"'));
  assert.ok(/id="s-planning"[\s\S]*?data-go="salle" aria-label="Retour à l’accueil"/.test(html));
  assert.ok(src.includes("register('planning', { world: 'monde', amb: 'salle', tab: 'salle'"));
  // le compteur d'activités du jour est sur le calendrier
  assert.ok(/id="plBtn"[\s\S]*?id="plBadge"[\s\S]*?<\/button>/.test(html));
});
test('S’entraîner : la prochaine pratique et son bouton, les pratiques, l’examen blanc, les défis 3D, et le reste derrière « Plus »', () => {
  assert.ok(!html.includes('id="s-exos"') && !html.includes('id="s-examen"'));
  assert.ok(!src.includes("register('exos'") && !src.includes("register('examen'"));
  const ent = html.match(/id="s-entrainer"[\s\S]*?<\/section>/)[0]; assert.equal((ent.match(/class="btn"/g) || []).length, 1, 'un seul bouton plein');
  // rien n'est perdu : examen blanc, examen rapide, erreurs, thèmes, défis, défi à un ami, aide-mémoire (pièges, lexique, nouveautés, décodeur)
  ['data-exo="x-exam-blanc"', 'data-erreurs', 'data-e="pratiques"', 'data-e="defis"', 'data-e="plus"', 'data-e="erreurs"', "['defi', ", "['rapide', ", "['themes', ", "['duel', ", "['aide', "].forEach(k => assert.ok(src.includes(k), k));
  ["['pieges', ", "['lexique', ", "['nouveautes', ", "['decodeur', "].forEach(k => assert.ok(src.includes(k), k));
});
test('les anciens chemins mènent au bon volet (retour d’une série, d’un exercice, vieux liens)', () => {
  assert.ok(nav.includes("examen: ['entrainer', 'questions']") && nav.includes("exos: ['entrainer', 'conduite']"));
  assert.ok(src.includes("tab: 'entrainer'") && !/tab: '(exos|examen)'/.test(src));
  // tout bouton de navigation de la page pointe vers un écran qui existe
  const connus = new Set([...src.matchAll(/register\('(\w+)'/g)].map(m => m[1]).concat(['examen', 'exos']));
  [...html.matchAll(/data-go="(\w+)"/g)].forEach(m => assert.ok(connus.has(m[1]), `data-go="${m[1]}"`));
});

test('les cinq centres agréés, La Poste en premier, et le prix réglementé', () => {
  assert.equal(PRIX, 30);
  assert.deepEqual(OPERATEURS.map(o => o.id), ['laposte', 'sgs', 'pearson', 'veritas', 'dekra']);
  OPERATEURS.forEach(o => assert.ok(/^https:\/\/[a-z0-9.-]+\.(fr|com)\//.test(o.url), o.url));
  assert.equal(OPERATEURS[0].url, 'https://www.lecode.laposte.fr/');
  assert.equal(ANTS, 'https://permisdeconduire.ants.gouv.fr/');
});
test('le lien La Poste s’ouvre sur la commune quand le code postal est complet', () => {
  assert.equal(lienLaPoste('75011'), 'https://www.lecode.laposte.fr/passermonexamenducodeaveclaposte/common/recherche-session?city=75011');
  assert.equal(lienLaPoste(' 20000 '), 'https://www.lecode.laposte.fr/passermonexamenducodeaveclaposte/common/recherche-session?city=20000');
  ['', '7501', '750111', 'abcde', '00100', '99000', null, undefined].forEach(cp => { assert.equal(cpOk(cp), false, String(cp)); assert.equal(lienLaPoste(cp), 'https://www.lecode.laposte.fr/'); });
  ['01000', '13001', '69003', '97400', '98000'].forEach(cp => assert.ok(cpOk(cp), cp));
});
test('rien d’autre qu’un code postal ne part dans le lien', () => {
  ['75011&x=1', '75011 Paris', '<script>', '75011#'].forEach(v => assert.ok(!lienLaPoste(v).includes('city='), v));
});
test('le numéro NEPH n’est jamais demandé ni gardé', () => {
  const jj = fs.readFileSync('src/app/jourj.js', 'utf8');
  assert.deepEqual(Object.keys(lire(null)).sort(), ['age', 'annule', 'avant', 'cp', 'dernierEchec', 'docs', 'echecs', 'etranger', 'examen', 'fautes', 'neph', 'nephLe', 'releve', 'resa', 'resultat', 'sac']);
  assert.ok(['non', 'attente', 'oui'].includes(lire(null).neph));
  // aucun champ pour saisir le numéro : le seul champ de l'étape NEPH est la date d'envoi de la demande
  assert.ok(!/<input[^>]*(id|name|placeholder|aria-label)="[^"]*neph/i.test(jj), 'aucun champ pour saisir le NEPH');
  assert.deepEqual([...jj.matchAll(/<input[^>]*id="(\w+)"/g)].map(m => m[1]).sort(), ['jjCp', 'jjDemLe', 'jsD', 'jsH', 'jsL']);
  assert.match(jj, /<input type="date" id="jjDemLe"/);
});

test('les documents de la demande de NEPH suivent l’âge (fiche Permis B de service-public.gouv.fr)', () => {
  const base = ['identite', 'domicile', 'photo'];
  assert.deepEqual(AGES.map(a => a.id), ['15', '17', '18', '21', '25']);
  assert.deepEqual(docsNeph(null), base);                                   // sans âge : ce que tout le monde fournit
  assert.deepEqual(docsNeph('15'), [...base, 'assr', 'parent']);            // mineur de moins de 17 ans : ASSR2/ASR + représentant légal
  assert.deepEqual(docsNeph('17'), [...base, 'assr', 'jdc', 'parent']);     // 17 ans : la JDC s'ajoute (17 ans révolus à 25 ans non révolus)
  assert.deepEqual(docsNeph('18'), [...base, 'assr', 'jdc']);               // majeur de moins de 21 ans : plus de représentant légal
  assert.deepEqual(docsNeph('21'), [...base, 'jdc']);                       // 21 ans : plus d'ASSR
  assert.deepEqual(docsNeph('25'), base);                                   // 25 ans : plus de JDC
  assert.deepEqual(docsNeph('99'), base); assert.ok(ageOk('18') && !ageOk('99') && !ageOk(null));
  AGES.forEach(a => docsNeph(a.id).forEach(k => { assert.ok(DOCS[k], k); assert.ok(DOCS[k][0].length < 60 && DOCS[k][1].length < 130, k); }));
  assert.match(DOCS.domicile[0], /moins de 6 mois/); assert.match(DOCS.jdc[0], /si tu as la nationalité française/); assert.match(DOCS.assr[1], /déclaration sur l’honneur/);
  // les coches d'une autre tranche d'âge ne comptent pas
  assert.equal(docsPrets(lire({ age: '25', docs: { identite: true, assr: true, jdc: true } })), 1);
  assert.equal(docsPrets(lire({ age: '17', docs: { identite: true, assr: true, jdc: true } })), 3);
  assert.equal(docsPrets(lire(null)), 0);
});
test('l’attente du NEPH : une fourchette de 2 à 6 semaines, donnée comme un repère', () => {
  assert.deepEqual(NEPH_SEMAINES, [2, 6]);
  const f = fenetreNeph('2026-11-02');
  assert.equal(iso(f.tot), '2026-11-16'); assert.equal(iso(f.tard), '2026-12-14');
  assert.equal(fenetreNeph(null), null); assert.equal(fenetreNeph('02/11/2026'), null); assert.equal(attenteNeph('', VEN), null);
  assert.equal(attenteNeph('2026-11-02', VEN).etat, 'debut');                       // 11 jours : trop tôt
  assert.equal(attenteNeph('2026-10-30', VEN).etat, 'fenetre');                     // 14 jours pile : la fourchette commence
  assert.equal(attenteNeph('2026-10-02', VEN).etat, 'fenetre');                     // 42 jours pile : dernier jour de la fourchette
  assert.equal(attenteNeph('2026-10-01', VEN).etat, 'tard');                        // 43 jours : à vérifier
  assert.equal(attenteNeph('2026-11-13', VEN).part, 0); assert.equal(attenteNeph('2026-01-01', VEN).part, 1);
  assert.ok(Math.abs(attenteNeph('2026-10-23', VEN).part - 0.5) < 1e-9);            // 21 jours sur 42
  const jj = fs.readFileSync('src/app/jourj.js', 'utf8');
  assert.ok(/un repère, pas un engagement/.test(jj), 'la fourchette n’est pas présentée comme une promesse');
});
test('la réservation dit ce qu’il faut avoir sous la main, et les règles publiées par La Poste', () => {
  const jj = fs.readFileSync('src/app/jourj.js', 'utf8');
  assert.deepEqual(REGLES, { moisAvance: 3, annulation: 'la veille, 23 h 59', remboursementH: 48, centresLaPoste: 1600, ageMin: 16, ageMinAac: 15 });
  ['Ton numéro de candidat (NEPH)', 'Ton nom, ton prénom et ta date de naissance', 'Une adresse e-mail', 'Une carte bancaire'].forEach(k => assert.ok(jj.includes(k), k));
  assert.ok(jj.includes('ants.gouv.fr') && /Gratuit, seulement sur <b>ants\.gouv\.fr<\/b> : d’autres sites font payer/.test(jj), 'mise en garde sur les sites payants');
  assert.ok(/imprimée ou sur ton téléphone/.test(jj) && /photocopie[^.]*refusée/.test(jj), 'convocation et pièce d’identité, comme La Poste les demande');
});

test('dates et heures de la session', () => {
  assert.ok(dateOk('2026-11-25') && !dateOk('2026-02-30') && !dateOk('25/11/2026') && !dateOk(''));
  assert.ok(heureOk('09:00') && heureOk('23:59') && !heureOk('24:00') && !heureOk('9:00') && !heureOk(''));
  assert.equal(heureFr('14:30'), '14 h 30'); assert.equal(heureFr('09:00'), '9 h'); assert.equal(heureFr(''), '');
  const e = lire({ resa: { d: '2026-11-25', h: '14:30', op: 'laposte' } });
  assert.equal(joursAvant(e, VEN), 12);
  assert.equal(joursAvant(lire(null), VEN), null);
  // on s'inscrit au plus tard la veille de l'épreuve (arrêté du 16 avril 2026, en vigueur le 1er juillet 2026)
  assert.equal(iso(dernierJourPourReserver('2026-11-25')), '2026-11-24');
  assert.equal(iso(dernierJourPourReserver('2026-12-01')), '2026-11-30');
});
test('l’étape suit l’élève : NEPH, niveau, réservation, attente, jour J, résultat', () => {
  const resa = d => ({ d, h: '09:00', lieu: '', op: 'laposte' });
  assert.equal(etape(lire(null), VEN, false), 'neph');
  assert.equal(etape(lire({ neph: 'attente' }), VEN, true), 'neph');
  assert.equal(etape(lire({ neph: 'oui' }), VEN, false), 'niveau');
  assert.equal(etape(lire({ neph: 'oui' }), VEN, true), 'reserver');
  assert.equal(etape(lire({ neph: 'oui', resa: resa('2026-11-25') }), VEN, false), 'attente');
  assert.equal(etape(lire({ neph: 'oui', resa: resa('2026-11-13') }), VEN, false), 'jourj');
  assert.equal(etape(lire({ neph: 'oui', resa: resa('2026-11-10') }), VEN, false), 'resultat');
  assert.equal(etape(lire({ neph: 'oui', resa: resa('2026-11-10'), resultat: 'ok' }), VEN, false), 'reussi');
  assert.equal(etape(lire({ neph: 'oui', resa: resa('2026-11-10'), resultat: 'ko' }), VEN, false), 'rate');
});
test('« prêt » = trois examens blancs de suite à 37 sur 40 ou plus (de la marge sur les 35 du jour J)', () => {
  assert.equal(SEUIL, 0.875); assert.equal(SEUIL_PRET, 0.925); assert.equal(N_PRET, 3);
  const n = ex => niveau({ examens: ex, coursVus: 35, coursTotal: 35 });
  const b = (...xs) => xs.map(x => ({ score: x, total: 40 }));
  assert.equal(n([]).pret, false);
  assert.equal(n(b(38, 39)).pret, false);                                        // deux ne suffisent plus
  assert.equal(n(b(37, 38, 40)).pret, true);
  assert.equal(n(b(36, 38, 40)).pret, false);                                    // 36 : reçu le jour J, mais sans marge
  assert.equal(n(b(20, 25, 37, 38, 39)).pret, true);                             // seuls les trois derniers comptent
  assert.equal(n([{ score: 93, total: 100 }, { score: 95, total: 100 }, { score: 100, total: 100 }]).pret, true);   // examens blancs 3D, en %
  assert.equal(n([...b(38, 38), { score: 20, total: 20 }]).pret, false);         // un examen rapide (20 questions) ne compte pas
  assert.equal(n(b(30, 38, 39)).reussis, 2);
  assert.equal(n(b(36)).presque, true); assert.equal(n(b(36)).dernier, 36);
  assert.equal(n(b(30, 34, 36, 38, 40)).moyenne, 35.6);
  assert.match(niveau({ examens: [], coursVus: 30, coursTotal: 35 }).conseil, /Il te reste 5 cours/);
  [n([]), n(b(1)), n(b(36)), n(b(38)), n(b(38, 38)), n(b(38, 38, 38))].forEach(x => assert.ok(x.conseil.length > 20 && x.conseil.length < 110, x.conseil));
});
test('l’onglet compte les jours (« J-12 », « Jour J »), et reprend son nom sans session à venir', () => {
  const r = d => lire({ resa: { d, h: '', op: 'laposte' } });
  assert.equal(badge(r('2026-11-25'), VEN), 'J-12');
  assert.equal(badge(r('2026-11-14'), VEN), 'J-1');
  assert.equal(badge(r('2026-11-13'), VEN), 'Jour J');
  assert.equal(badge(r('2026-11-10'), VEN), '');
  assert.equal(badge(lire(null), VEN), '');
  assert.equal(badge(lire({ resa: { d: '2026-11-25' }, resultat: 'ok' }), VEN), '');
});
test('chaque examen blanc garde sa note, pour dire « prêt » le moment venu', () => {
  assert.ok(src.includes("if (id === 'x-exam-blanc') store.set('blancs'"));
});
test('les textes de l’app ne promettent rien pour plus tard dans l’onglet Réserver', () => {
  const jj = fs.readFileSync('src/app/jourj.js', 'utf8') + fs.readFileSync('src/app/jourj-core.js', 'utf8');
  assert.ok(!/bient[oô]t|prochainement/i.test(jj));
});

test('permis étranger : d’abord « échange, ou examen ? », puis le numéro quand on a choisi l’examen', () => {
  const t = new Date(2026, 11, 22), e = lire({ etranger: true });
  assert.equal(etape(e, t, false), 'echange');
  assert.equal(etape(lire({ etranger: true, examen: true }), t, false), 'neph');
  assert.equal(etape(lire({ etranger: true, neph: 'attente' }), t, false), 'neph');
  assert.equal(etape(lire({ etranger: true, neph: 'oui' }), t, false), 'niveau');
  const jj = fs.readFileSync('src/app/jourj.js', 'utf8');
  ['depuis moins d’un an', 'depuis plus d’un an', 'n’est plus reconnu'].forEach(x => assert.ok(jj.includes(x), x));
});
test('le pourcentage affiché est celui qu’on explique : une moitié d’examens blancs, un quart de cours, un quart de questions', () => {
  const jj = fs.readFileSync('src/app/jourj.js', 'utf8');
  assert.match(jj, /cours \* 0\.25 \+ questions \* 0\.25 \+ partBlancs\(\) \* 0\.5/);
  assert.ok(!/readiness/.test(jj + fs.readFileSync('src/app/progress.js', 'utf8')), 'un seul calcul');
});
