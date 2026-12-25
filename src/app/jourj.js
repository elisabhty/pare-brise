/* Onglet « Mon examen » : le vrai examen, de la demande du numéro NEPH au résultat.
   La réservation et le paiement se font chez l'opérateur agréé (La Poste d'abord) : l'app y envoie l'élève au bon endroit,
   puis garde sa session (compte à rebours, planning, affaires du jour J). Elle n'encaisse rien et ne demande pas le NEPH. */
import { $, $$, esc, haptic, store, but } from './util.js';
import { Sound } from './sound.js';
import { iso, fromIso, today, addD, longJour, court } from './dates.js';
import { COURSES, THEMES, question } from './content.js';
import { erreursParCours } from './diagnostic.js';
import { has3D, Engine } from './world.js';
import { currentScreen, syncRegion } from './nav.js';
import { CHEV, COCHE, HP, ligne, pli, rang, tete, poseJauge } from './nu.js';
import { lire as dire } from './voice.js';
import { respirer } from './respire.js';
import { pointEnCours } from './serie.js';
import { exams, erreurs, parts, courseState, estimation } from './progress.js';
import { faits } from './parcours.js';
import { phrase } from './niveau-core.js';
import { getPlan, adaptPlan, openSheet } from './planning.js';
import { plot } from './mascot.js';
import { lire, PRIX, OPERATEURS, operateur, ANTS, AGES, DOCS, ageOk, docsDe, NEPH_SEMAINES, attenteNeph, REGLES, cpOk, lienLaPoste, heureOk, dateOk, heureFr, joursAvant, dernierJourPourReserver, etape, niveau, badge, depuisEchec, AVANT, avantOk } from './jourj-core.js';

/* permis annulé, permis étranger : ce qu'il a dit à l'arrivée ou dans son profil fait foi, même si la fiche de l'examen est plus ancienne */
export const getJJ = () => { const e = lire(store.get('jourj', null)), b = but(); if (b === 'annule') e.annule = true; else if (b === 'etranger') e.etranger = true; return e; };
const put = patch => { const e = Object.assign(getJJ(), patch); store.set('jourj', e); refreshJJBadge(); try { document.dispatchEvent(new CustomEvent('pb:jj')); } catch (x) {} return e; };

/* pour quoi l'élève est là (arrivée, profil) : ce qui est déjà fait est coché d'avance, et n'est pas fêté comme une nouveauté */
export function poseBut(b) {
  const e = getJJ(), p = { annule: b === 'annule', etranger: b === 'etranger' };
  if (b === 'rate' && !e.resa) Object.assign(p, { neph: 'oui', resultat: 'ko' });
  else if (e.resultat === 'ko' && !e.resa && !e.dernierEchec) Object.assign(p, { resultat: null, neph: b === 'code' || b === 'rate' ? e.neph : 'non' });
  if (p.neph === 'oui') store.set('plotFetes', [...new Set((store.get('plotFetes', []) || []).concat('neph'))]);
  put(p);
}
/* il a déjà le permis : pas de NEPH, pas de réservation, un point sur ses connaissances et les règles qui ont changé */
const dejaPermis = () => but() === 'niveau';

/* tous les examens faits dans l'app, du plus ancien au plus récent : examens blancs (en %) et examens rapides */
const examens = () => (store.get('blancs', []) || []).map(b => ({ t: b.t, score: b.score, total: 100, blanc: true }))
  .concat(exams().map(x => ({ t: x.t, score: x.score, total: x.total }))).sort((a, b) => a.t - b.t);
/* après un passage raté, seuls les examens blancs faits depuis comptent pour « prêt » */
const niv = () => { const t0 = depuisEchec(getJJ()); return niveau({ examens: examens().filter(x => x.t >= t0), coursVus: faits(), coursTotal: COURSES.length }); };
export const niveauActuel = niv;
/* le pourcentage « prêt » ne touche 100 % que quand le repère est atteint (sinon il plafonne à 95 %) */
/* la part des examens blancs : 0 à 25 sur 40, 100 % à 37 (moyenne des 3 derniers) */
const partBlancs = () => { const bl = examens().filter(x => x.blanc && x.t >= depuisEchec(getJJ())).slice(-3); return bl.length ? Math.max(0, Math.min(1, (bl.reduce((a, x) => a + x.score / x.total * 40, 0) / bl.length - 25) / 12)) : 0; };
export const pctPret = () => {   // le même calcul que celui qu'on explique dans « Être au niveau »
  if (niv().pret) return 100; const { cours, questions } = parts();
  return Math.min(95, Math.round((cours * 0.25 + questions * 0.25 + partBlancs() * 0.5) * 100));
};

const EXT = '<svg class="ext" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 5h5v5M19 5l-8 8M11 6H7a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h9a2 2 0 0 0 2-2v-4"/></svg>';
const lien = (url, label, cls = 'btn') => `<a class="${cls}" href="${esc(url)}" target="_blank" rel="noopener">${label}${EXT}</a>`;
const cap = s => s[0].toUpperCase() + s.slice(1);
const quand = r => `${longJour(fromIso(r.d))}${heureOk(r.h) ? ` à\u00a0${heureFr(r.h)}` : ''}`;

/* ---------- l'écran : Plot, l'étape où l'on en est, un bouton ; les autres étapes en dessous, une ligne chacune ----------
   Le détail de chaque étape s'ouvre dans une feuille. */
const ETAPES = [['neph', 'Mon numéro de candidat'], ['niveau', 'Être au niveau'], ['reserver', 'Réserver ma place'], ['jourj', 'Le jour de l’examen']];
const COURT = { avant: 'Avant', etranger: 'Échange', neph: 'Inscription', niveau: 'Niveau', reserver: 'Place', jourj: 'Jour J' };
const etapesDe = e => (e.annule ? [['avant', 'Avant de m’inscrire']] : e.etranger ? [['etranger', 'Échange, ou examen ?']] : []).concat(ETAPES);
const courante = et => ({ avant: 'avant', echange: 'etranger', neph: 'neph', niveau: 'niveau', reserver: 'reserver', attente: 'jourj', jourj: 'jourj', resultat: 'jourj', reussi: null, rate: 'reserver' }[et]);
const SAC = [
  ['convocation', 'Ma convocation', 'Pour La Poste, imprimée ou sur ton téléphone. Ailleurs, imprime-la.'],
  ['identite', 'Ma pièce d’identité, l’original', 'En cours de validité. Une photocopie est refusée.'],
  ['trajet', 'Arriver 15 minutes avant', 'En retard, on n’entre pas.']
];
/* { sur, titre, part, btn, lien, humeur } : ce que dit l'écran, selon l'étape */
function etatHTML(e, et, n) {
  const r = e.resa, j = joursAvant(e, today()), b = (attr, mot) => `<button class="btn" ${attr}>${mot}</button>`, l = (attr, mot) => `<button class="lien" ${attr}>${mot}</button>`;
  if (et === 'attente') return { sur: esc(cap(quand(r))), titre: `J-${j}`, grand: true, btn: b('data-jx="jourj"', 'Mes affaires'), humeur: 'content' };
  if (et === 'jourj') return { sur: esc(cap(quand(r))), titre: 'C’est aujourd’hui !', btn: b('data-jx="jourj"', 'Mes affaires'), humeur: 'joie' };
  if (et === 'resultat') return { sur: `Examen du ${esc(court(fromIso(r.d)))}`, titre: 'Alors, ce code ?', btn: b('data-jj="ok"', 'Je l’ai !'), lien: l('data-jj="ko"', 'Pas cette fois'), note: 'Le résultat arrive par e-mail, en général 24 à 72 heures après, hors week-end et jours fériés.', humeur: 'pense' };
  if (et === 'reussi') return { titre: 'Code en poche !', note: 'Garde ton numéro de candidat : il te suit jusqu’à la conduite.', lien: l('data-jj="raz"', 'Effacer cet examen'), humeur: 'joie', ton: 'fete' };
  if (et === 'rate') return { sur: e.fautes ? `${e.fautes >= 11 ? '11 fautes ou plus' : `${e.fautes} fautes`}, il en faut 5 au plus` : '', titre: 'Pas cette fois', btn: b('data-jx="rattrapage"', 'Mon plan en 7 jours'), humeur: 'content' };
  if (et === 'avant') { const f = Object.keys(AVANT).filter(x => e.avant[x]).length; return { sur: f ? `${f} faite${f > 1 ? 's' : ''} sur 3` : '3 choses à faire', titre: 'Avant de t’inscrire', part: f / 3, btn: b('data-jx="avant"', f ? 'Continuer' : 'Commencer'), humeur: 'content' }; }
  if (et === 'echange') return { sur: 'Permis étranger', titre: 'Échange, ou examen ?', btn: b('data-jx="etranger"', 'Voir ma situation'), humeur: 'pense' };
  if (et === 'neph') {
    const a = e.neph === 'attente' ? attenteNeph(e.nephLe, today()) : null, recu = 'data-neph="oui"';
    if (a && a.etat === 'tard') return { sur: `Plus de ${NEPH_SEMAINES[1]} semaines`, titre: 'Ton numéro tarde', btn: lien(ANTS, 'Voir ma demande'), lien: l(recu, 'Je l’ai reçu'), humeur: 'pense' };
    if (a) return { sur: `Entre le ${esc(court(a.tot))} et le ${esc(court(a.tard))}`, titre: 'Ton numéro arrive', part: a.part, btn: `<button class="btn" ${recu}>Je l’ai reçu</button>`, lien: l('data-jx="neph"', 'Ma demande'), humeur: 'content' };
    if (!e.annule && !parti && faits() < 5) return { sur: `${faits() ? `Encore ${COURSES.length - faits()} cours` : `${COURSES.length} cours, puis l’examen`}`, titre: faits() ? 'Tu avances' : 'Tu commences', btn: '<button class="btn" data-go="parcours">Voir mes cours</button>', humeur: 'content' };
    if (!e.annule && !parti) return { sur: `${NEPH_SEMAINES[0]} à ${NEPH_SEMAINES[1]} semaines d’attente`, titre: 'As-tu ton numéro ?', btn: b('data-jx="neph"', 'Non, le demander'), lien: l(recu, 'Oui, je l’ai'), humeur: 'content' };
    return { sur: `Gratuit · ants.gouv.fr · ${NEPH_SEMAINES[0]} à ${NEPH_SEMAINES[1]} semaines`, titre: e.annule ? 'Refais une demande de permis' : 'Demande ton numéro de candidat', btn: b('data-jx="neph"', 'Demander mon numéro'), humeur: 'content' };
  }
  if (et === 'reserver') return { sur: `${PRIX} €, en ligne`, titre: 'Réserve ta place', btn: b('data-jx="reserver"', 'Réserver ma place'), humeur: 'joie', ton: 'fete' };
  const pct = pctPret(), reste = COURSES.length - faits(), est = reste > 0 ? null : estimation(depuisEchec(e));
  return { sur: est ? 'Si c’était aujourd’hui, sur 40' : reste > 0 ? `Encore ${reste} cours` : `${n.reussis} examen${n.reussis > 1 ? 's' : ''} blanc${n.reussis > 1 ? 's' : ''} sur 3 à 37`, titre: est ? cap(phrase(est)) : reste > 0 ? (faits() ? 'Tu avances' : 'Tu commences') : 'Être au niveau', part: est ? est.score / 40 : pct / 100, est, btn: reste > 0 ? '<button class="btn" data-go="parcours">Continuer mes cours</button>' : '<button class="btn" data-exo="x-exam-blanc">Faire un examen blanc</button>', lien: l('data-jx="niveau"', 'Voir le détail'), humeur: 'content' };
}
/* le bas de l'écran, le même patron que partout : une ligne, un titre, un bouton */
const patron = v => `${v.sur ? `<p class="sur">${v.sur}</p>` : ''}<h1 class="titre${v.grand ? ' num geant' : ''}">${v.titre}</h1>${v.note ? `<p class="note">${v.note}</p>` : ''}${v.btn || ''}${v.lien || ''}`;
/* les autres étapes : un numéro (ou une coche), un nom, une seule chose à droite */
function etapesHTML(e, et, n) {
  const tient = !!e.resa && et !== 'rate', cur = courante(et);
  const faite = { avant: e.neph === 'oui' || avantOk(e), etranger: e.examen || e.neph !== 'non', neph: e.neph === 'oui', niveau: n.pret, reserver: tient, jourj: et === 'reussi' };
  const droite = { neph: e.neph === 'attente' ? 'En attente' : '', niveau: n.pret ? '' : `${n.reussis} sur 3 blancs`, reserver: tient ? court(fromIso(e.resa.d)) : `${PRIX} €` };
  // les bornes de la route : un numéro, un mot, et où on en est
  return `<div class="cmds bornes">${etapesDe(e).map(([id, t], k) => `<button class="cmd${faite[id] ? ' fait' : id === cur ? ' ici' : ''}" data-jx="${id}" aria-label="${esc(t)}${faite[id] ? ', fait' : id === cur ? ', à faire maintenant' : ''}"><i class="num" aria-hidden="true">${faite[id] ? COCHE : k + 1}</i><span>${COURT[id]}</span><small>${esc(faite[id] && id !== 'reserver' ? 'Fait' : droite[id] || (id === cur ? 'À faire' : ''))}</small></button>`).join('')}</div>`;
}

/* ---------- les feuilles de détail ---------- */
/* une chose à cocher : le rond la coche, la ligne ouvre l'explication */
const coche = (attr, k, on, t, d) => `<li class="ck"><button class="ck-b" role="checkbox" aria-checked="${!!on}" aria-label="${esc(t)}" ${attr}="${k}">${COCHE}</button>${pli(t, `<p>${d}</p>`)}</li>`;
const liste = l => `<ul class="puces">${l.map(x => `<li>${x}</li>`).join('')}</ul>`;

/* permis annulé : les trois choses à faire avant de s'inscrire, puis « code seul, ou aussi la conduite ? » */
function avantHTML(e) {
  return tete('Avant de t’inscrire')
    + `<ul class="rangs">${Object.keys(AVANT).map(k => coche('data-avant', k, e.avant[k], AVANT[k][0], AVANT[k][1])).join('')}</ul>
    ${pli('Le code seul, ou aussi la conduite ?', `<p>Le code seul suffit si ces trois points sont vrais. Sinon, il faut aussi la conduite.</p>${liste(['Tu avais ton permis depuis au moins 3 ans.', 'Ton interdiction dure moins d’un an.', 'Tu t’inscris dans les 9 mois : après avoir rendu ton permis si tu n’avais plus de points, après la fin de l’interdiction si un juge l’a annulé.'])}`)}
    ${lien('https://www.service-public.gouv.fr/particuliers/vosdroits/F1704', 'Vérifier sur Service Public', 'lien')}`;
}
/* permis d'un autre pays : l'échanger, ou passer l'examen */
function etrangerHTML() {
  return tete('Échange, ou examen ?', 'Ton permis vient de :')
    + pli('Union européenne', '<p>Il est valable en France, comme celui d’Islande, de Norvège ou du Liechtenstein. Tu peux le garder ou l’échanger.</p>')
    + pli('Autre pays, en France depuis moins d’un an', `${liste(['Tu peux conduire avec ton permis étranger.', 'Demande l’échange avant la fin de cette année. Elle commence quand on te remet ton premier titre de séjour, ou quand tu valides ton visa de long séjour.', 'Il faut que ton pays ait un accord avec la France. Sinon, passe le code et la conduite.', 'L’échange est payant depuis le 12 mai 2026.'])}`)
    + pli('Autre pays, en France depuis plus d’un an', `${liste(['Tu n’as pas demandé l’échange ? Ton permis étranger n’est plus reconnu : ne conduis plus avec.', 'Il faut passer le code et la conduite.', 'Titre de séjour étudiant : pas d’échange à demander. Asile ou protection temporaire : d’autres règles, vérifie pour ton pays.'])}`)
    + `${lien('https://www.service-public.gouv.fr/particuliers/vosdroits/F1460', 'Vérifier pour mon pays')}<button class="lien" data-jj="examen">Je passe l’examen</button>`;
}
let parti = false;   // il est allé sur le site officiel : à son retour, on lui demande si c'est envoyé
function nephHTML(e) {
  const perdu = `<p>Numéro perdu, ou vieux de plus de 5 ans ? Un téléservice officiel te le renvoie, ou le réactive. Ton auto-école peut aussi le faire.</p>${lien(ANTS, 'Le retrouver', 'lien')}`;
  if (e.neph === 'oui') return tete('Ton numéro de candidat', 'Le NEPH : 12 chiffres, sur ton attestation d’inscription. On te le demandera pour réserver. Il devient utilisable 48 heures après la validation de ta demande.') + pli('Numéro perdu ?', perdu) + '<button class="lien" data-neph="non">Je ne l’ai pas encore</button>';
  if (e.neph === 'attente') {
    const a = attenteNeph(e.nephLe, today()), t = iso(today());
    return tete(a && a.etat === 'tard' ? 'Ton numéro tarde' : 'Ton numéro arrive', a ? `Entre le ${esc(court(a.tot))} et le ${esc(court(a.tard))}, par e-mail.` : '')
      + `${a ? `<div class="fil"><i style="width:${Math.max(4, Math.round(a.part * 100))}%"></i></div>` : ''}
      <label class="rang"><b>Envoyée le</b><input type="date" id="jjDemLe" max="${t}" value="${esc(e.nephLe || t)}"></label>
      ${pli('Rien reçu ?', `<p>Regarde tes indésirables. ${NEPH_SEMAINES[0]} à ${NEPH_SEMAINES[1]} semaines, c’est un repère, pas un engagement de l’administration. Au-delà, un document manque peut-être.</p>`)}
      <button class="btn" data-neph="oui">Je l’ai reçu</button>${lien(ANTS, 'Voir ma demande', 'lien')}<button class="lien" data-neph="non">Je ne l’ai pas envoyée</button>`;
  }
  const docs = docsDe(e);
  // il a déjà eu un permis, donc un numéro : une nouvelle demande, avec les papiers de sa situation
  return tete(e.annule ? 'Refais une demande de permis' : 'Ton numéro de candidat', `${e.annule ? 'Même si tu as déjà un numéro.' : 'Le NEPH.'} Gratuit, seulement sur <b>ants.gouv.fr</b> : d’autres sites font payer.`)
    + `${e.annule ? '' : `<label class="rang rf-ex"><b>Mon âge</b><span>${(AGES.find(a => a.id === e.age) || { nom: 'Choisir' }).nom}</span>${CHEV}<select id="jjAge" aria-label="Mon âge"><option value="">Choisir</option>${AGES.map(a => `<option value="${a.id}"${a.id === e.age ? ' selected' : ''}>${a.nom}</option>`).join('')}</select></label>`}
    <h3 class="an">${e.annule || e.age ? 'À préparer' : 'À préparer, à tout âge'}</h3><ul class="rangs">${docs.map(k => coche('data-doc', k, e.docs[k], DOCS[k][0], DOCS[k][1])).join('')}</ul>${e.annule || e.age ? '' : '<p class="note">Selon ton âge, il en faut d’autres.</p>'}
    ${lien(ANTS, 'Faire ma demande', 'btn part')}${parti ? '<button class="lien" data-neph="attente">C’est envoyé</button>' : '<button class="lien" data-neph="oui">J’ai déjà mon numéro</button>'}
    ${pli('Autre situation', `<p>En auto-école, elle peut faire la demande pour toi, avec les mêmes documents.</p>${parti ? '<button class="lien" data-neph="oui">J’ai déjà mon numéro</button>' : '<button class="lien" data-neph="attente">J’ai déjà envoyé ma demande</button>'}${perdu}`)}`;
}

/* la jauge : les 5 derniers examens blancs, avec la barre de l'examen (35) et celle de l'app pour réserver (37) */
function jaugeHTML() {
  const d = examens().filter(x => x.blanc || x.total >= 40).slice(-5); if (!d.length) return '';
  const h = v => Math.max(6, (Math.max(25, v) - 25) / 15 * 100);   // l'échelle va de 25 à 40 sur 40
  return `<div class="jg" role="img" aria-label="Tes ${d.length} derniers examens blancs : ${d.map(x => Math.round(x.score / x.total * 40)).join(', ')} sur 40">
    <i class="jg-l l37" style="bottom:${h(37).toFixed(1)}%"><span>37</span></i><i class="jg-l l35" style="bottom:${h(35).toFixed(1)}%"><span>35</span></i>
    ${d.map(x => { const v = Math.round(x.score / x.total * 40); return `<b class="jg-b ${v >= 37 ? 'ok' : v >= 35 ? 'juste' : 'ko'}" style="height:${h(v).toFixed(1)}%"><span class="num">${v}</span></b>`; }).join('')}
  </div>`;
}
function niveauHTML(n) {
  const l = (t, d) => `<li class="rang"><b>${t}</b><span>${d}</span></li>`;
  const est = estimation(depuisEchec(getJJ()));
  return tete('Être au niveau', 'À l’examen, il faut 35 sur 40. Avant de réserver, vise 37, trois fois de suite.')
    + `${est ? `<p class="note">Si c’était aujourd’hui : <b>${phrase(est)}</b>. Calculé sur nos questions, pas sur celles de l’examen.</p>` : ''}${jaugeHTML()}<ul class="rangs fixe">${l('Examens blancs à 37', `${n.reussis} sur 3`)}${l('Cours terminés', `${faits()} sur ${COURSES.length}`)}</ul>
    ${pli('Comment c’est compté ?', '<p>La barre avance pour moitié avec tes examens blancs, un quart avec les cours, un quart avec les questions que tu réussis plusieurs fois.</p>')}
    ${n.pret ? '<button class="btn" data-jx="reserver">Réserver</button>' : '<button class="btn" data-exo="x-exam-blanc" data-close>Faire un examen blanc</button>'}`;
}

/* après un passage raté : combien de fautes, d'où viennent les erreurs dans l'app, et un plan de 7 jours */
function rattrapageHTML(e) {
  const rev = erreurs();
  const faibles = erreursParCours(rev.map(id => ({ ok: false, cours: (question(id) || {}).cours }))).slice(0, 3);
  // 4 jours pour combler (erreurs, cours fragiles, pièges), puis 3 examens blancs
  // les thèmes de son relevé d'abord : c'est là qu'il a vraiment perdu des points
  const jours = e.releve.slice(0, 3).map(id => THEMES.find(t => t.id === id)).filter(Boolean).map(t => ({ t: t.nom, s: '', a: `data-theme-jj="${t.id}"` })).concat([rev.length ? { t: 'Mes erreurs', s: rev.length, a: 'data-erreurs' } : { t: 'Un examen rapide', s: '', a: 'data-go="entrainer"' }])
    .concat(faibles.map(({ c, n }) => ({ t: c.titre, s: `${n} erreur${n > 1 ? 's' : ''}`, a: `data-go="fiche" data-arg="${esc(c.id)}"` }))).slice(0, 4);
  if (jours.length < 4) jours.push({ t: 'Les pièges de l’examen', s: '', a: 'data-go="pieges"' });
  // tant que l'app n'a pas vu d'erreur, les jours 3 et 4 reviennent aux cours les plus fragiles
  ['Mon cours le plus fragile', 'Le deuxième'].forEach(t => { if (jours.length < 4) jours.push({ t, s: '', a: 'data-go="parcours"' }); });
  [1, 2, 3].forEach(() => jours.push({ t: 'Examen blanc', s: 'Vise 37', a: 'data-exo="x-exam-blanc"' }));
  return tete('On repart')
    + `<div class="rf-q"><b>Touche les thèmes ratés</b><p class="note">Ils sont sur ton relevé de résultat.</p><div class="rf-th">${THEMES.map(t => `<button type="button" data-releve="${t.id}" aria-pressed="${e.releve.includes(t.id)}">${esc(t.nom)}</button>`).join('')}</div></div>
    <h3 class="an">Mon plan en 7 jours</h3><ul class="rangs">${jours.map((j, k) => `<li><button class="rang" ${j.a} data-close><i class="rg-n num">${k + 1}</i><b>${esc(j.t)}</b>${j.s !== '' ? `<span>${esc(j.s)}</span>` : ''}${CHEV}</button></li>`).join('')}</ul>
    <button class="lien" data-jj="encore">J’ai une nouvelle date</button><p class="note">Un nouveau passage se paie : ${PRIX} €.</p>`;
}

function reserverHTML(e) {
  const p = getPlan(), vise = !e.resa && p && dateOk(p.examen) && p.examen > iso(today()) ? p.examen : null;
  return tete('Réserve ta place', `${PRIX} €, le même prix partout, sur le site du centre. ${vise ? `Avant le ${esc(longJour(dernierJourPourReserver(vise)))}.` : 'Au plus tard la veille.'}`)
    + `${e.neph === 'oui' ? '' : '<p class="rf-warn">Il te faudra ton numéro de candidat.</p>'}
    <label class="rang"><b>Mon code postal</b><input id="jjCp" type="text" inputmode="numeric" autocomplete="postal-code" maxlength="5" placeholder="5 chiffres" value="${esc(e.cp || '')}"></label>
    <a class="btn" id="jjPoste" href="${esc(lienLaPoste(e.cp))}" target="_blank" rel="noopener">Les dates à La Poste${EXT}</a>
    <button class="lien" data-jj="session">J’ai réservé : noter ma date</button>
    ${pli('À avoir sous la main', liste(['Ton numéro de candidat (NEPH)', 'Ton nom, ton prénom et ta date de naissance, comme sur ta pièce d’identité', 'Une adresse e-mail, pour ta convocation', 'Une carte bancaire']))}
    ${pli('Changer, annuler, repasser', liste([`Changer ou annuler : jusqu’à ${REGLES.annulation}, remboursé sous ${REGLES.remboursementH}&nbsp;h (hors week-ends et jours fériés).`, 'Absent ou en retard : pas remboursé.', `Raté : ${PRIX}&nbsp;€ de nouveau, et une nouvelle date.`, `Réservation jusqu’à ${REGLES.moisAvance} mois à l’avance.`]))}
    ${pli('Les autres centres agréés', `<ul class="petits">${OPERATEURS.slice(1).map(o => `<li>${lien(o.url, esc(o.nom), 'lien')}</li>`).join('')}</ul>`)}`;
}

const RESPIRE = ligne('Respirer une minute', { attr: 'data-respire' });
function jourjHTML(e, et) {
  const r = et === 'rate' ? null : e.resa;
  if (!r) return tete('Le jour de l’examen')
    + `<ul class="rangs">${[['Ta pièce d’identité, l’original', 'En cours de validité. Une photocopie est refusée.'], ['Arrive 15 minutes avant', 'En retard, on n’entre pas. Prends ta convocation.'], ['40 questions, 35 bonnes réponses', 'Une demi-heure environ, sur une tablette, avec un casque.'], ['20 secondes par question', 'Chaque question est montrée et lue. Pas de retour en arrière.'], ['Le résultat par e-mail', 'En général 24 à 72 heures après, hors week-end et jours fériés.']].map(([t, d]) => `<li>${pli(t, `<p>${d}</p>`)}</li>`).join('')}<li>${RESPIRE}</li></ul>
    <button class="btn" data-exo="x-exam-blanc" data-close>Faire un examen blanc</button><button class="lien" data-jj="session">J’ai ma date : la noter</button>`;
  return tete(cap(quand(r)), `${esc(operateur(r.op).nom)}${r.lieu ? ` · ${esc(r.lieu)}` : ''}`)
    + `<ul class="rangs">${SAC.map(([k, t, s]) => coche('data-sac', k, e.sac[k], t, s)).join('')}<li>${RESPIRE}</li></ul>
    ${lien(operateur(r.op).url, 'Mon espace candidat', 'lien')}<button class="lien" data-jj="session">Changer ma date</button>`;
}

/* ---------- la feuille « Ma session » ---------- */
function ouvrirSession(apres) {
  const e = getJJ(), r = e.resa || { d: iso(addD(today(), 14)), h: '', lieu: '', op: 'laposte' }, t = iso(today()), max = iso(addD(today(), 365));
  openSheet(`${tete('Ma date', 'Comme sur ta convocation.')}
    <label class="rang"><b>Jour</b><input type="date" id="jsD" min="${t}" max="${max}" value="${esc(r.d)}"></label>
    <label class="rang"><b>Heure</b><input type="time" id="jsH" value="${esc(r.h || '')}"></label>
    <label class="rang"><b>Lieu</b><input type="text" id="jsL" maxlength="60" placeholder="Facultatif" value="${esc(r.lieu || '')}"></label>
    <label class="rang rf-ex"><b>Centre</b><span id="jsOpT">${esc(operateur(r.op).nom)}</span>${CHEV}<select id="jsOp" aria-label="Centre d’examen">${OPERATEURS.map(o => `<option value="${o.id}"${r.op === o.id ? ' selected' : ''}>${esc(o.nom)}</option>`).join('')}</select></label>
    <p class="rf-warn" id="jsErr" hidden></p>
    <button class="btn" id="jsOk">Enregistrer</button>${e.resa ? '<button class="lien rouge" id="jsDel">Supprimer ma date</button>' : ''}`, (sh, close) => {
    let op = r.op;
    $('#jsOp', sh).addEventListener('change', ev => { haptic(); op = ev.target.value; $('#jsOpT', sh).textContent = operateur(op).nom; });
    $('#jsOk', sh).addEventListener('click', () => {
      const d = $('#jsD', sh).value, h = $('#jsH', sh).value, err = $('#jsErr', sh);
      if (!dateOk(d) || d < t) { err.textContent = 'Choisis une date à partir d’aujourd’hui.'; err.hidden = false; return; }
      haptic('ok'); Sound.ui('ok');
      put({ resa: { d, h: heureOk(h) ? h : '', lieu: $('#jsL', sh).value.trim().slice(0, 60), op }, resultat: null, neph: 'oui' });
      if (getPlan()) adaptPlan({ examen: d });   // le planning connaît le jour J
      close(); apres();
    });
    const del = $('#jsDel', sh);
    if (del) del.addEventListener('click', () => { if (del.dataset.sure) { put({ resa: null, resultat: null, sac: {} }); if (getPlan()) adaptPlan({ examen: null }); close(); apres(); return; } del.dataset.sure = '1'; del.textContent = 'Toucher encore pour confirmer'; });
  });
}

/* ---------- « Mon niveau » : pour qui a déjà le permis ---------- */
export const points = () => store.get('points', []) || [];
/* le cours que le dernier point a trouvé le plus fragile, tant qu'il n'a pas été revu depuis */
export function coursDuPoint() {
  if (!dejaPermis()) return null; const d = points().slice(-1)[0]; if (!d) return null;
  const x = erreursParCours(d.lignes).find(({ c }) => !(courseState(c.id).done && courseState(c.id).t > d.t)); return x ? x.c : null;
}
function pointEtat() {
  const l = points(), d = l[l.length - 1], g = pointEnCours(), repr = g ? `Reprendre · ${g.i + 1} sur ${g.ids.length}` : '', btn = mot => `<button class="btn" data-point>${repr || mot}</button>`;
  if (!d) return { v: { sur: '20 questions, sans chrono', titre: 'Fais le point', btn: btn('Commencer'), humeur: 'content' }, revoir: [] };
  const total = d.lignes.length, bon = d.lignes.filter(x => x.ok).length, suf = bon / total >= 35 / 40;
  return { v: { sur: `Mon point du ${esc(court(new Date(d.t)))}`, titre: `${bon} sur ${total}`, note: suf ? 'Tu as le niveau de l’examen.' : 'À l’examen, il faudrait 18 sur 20.', btn: btn('Refaire le point'), humeur: suf ? 'joie' : 'content', ton: suf ? 'fete' : '' }, revoir: erreursParCours(d.lignes).slice(0, 3) };
}
const niveauRangs = revoir => `<ul class="rangs">${revoir.map(({ c, n }) => rang(c.titre, { droite: `${n} erreur${n > 1 ? 's' : ''}`, attr: `data-go="fiche" data-arg="${esc(c.id)}"`, fort: true })).join('')}${rang('Ce qui a changé', { attr: 'data-go="nouveautes"' })}${rang('Examen blanc', { droite: '40 questions', attr: 'data-exo="x-exam-blanc"' })}</ul>`;

/* ---------- l'écran ---------- */
/* les textes des démarches sont les plus difficiles : chaque feuille se dit à voix haute, ce qu'on voit et rien d'autre */
function direFeuille(box) {
  const t = $$('.bs-head h2, .bs-head p, .rf-warn, .an, .rang>b, .pli[open] .pli-c p, .pli[open] .pli-c li, .note, .btn', box).filter(e => e.offsetParent).map(e => e.textContent.trim()).filter(Boolean).map(x => (/[.!?:;…]$/.test(x) ? x : x + '.')).join(' ');
  dire(t, true);
}
let feuille = null;   // la feuille de détail ouverte (neph, niveau, reserver, jourj), redessinée à chaque changement
export function renderJourJ() {
  const host = $('#jjBody'); if (!host) return;
  let v;
  if (dejaPermis()) { const p = pointEtat(); v = p.v; host.innerHTML = patron(v) + niveauRangs(p.revoir); }
  else { const e = getJJ(), n = niv(), et = etape(e, today(), n.pret); v = etatHTML(e, et, n); host.innerHTML = patron(v) + (et === 'reussi' ? '' : etapesHTML(e, et, n)); }
  { const e = getJJ(), f = $$('.cmd.fait', host).length, t = $$('.bornes .cmd', host).length; if (v.est) poseJauge(host, v.est.score / 40, { barre: { a: 35 / 40, n: 35 }, zone: [v.est.bas / 40, v.est.haut / 40] }); else poseJauge(host, dejaPermis() ? null : v.part && etape(e, today(), false) === 'neph' ? (f + v.part) / t : t ? f / t : 1); }
  bind(host); scene(v); refreshJJBadge();
}
/* Plot sur son plateau, dans l'humeur de l'étape */
function scene(v) {
  if (!has3D) { const fb = $('#fb-jourj'); if (fb && !fb.innerHTML) fb.innerHTML = plot({ size: 150, pose: 'coucou' }); return; }
  if (currentScreen() !== 'jourj' || !Engine.plateau) return;
  Engine.scenePlot(true); const P = Engine.plateau; P.ton(v.ton || 'calme'); P.cadre(1); P.plot.regarde(0, 0); P.plot.humeur(v.humeur === 'joie' ? 'joie' : v.humeur || 'neutre');
  requestAnimationFrame(syncRegion);
}
export const entreJourJ = () => { if (faits() >= 5) store.set('jjVu', true); renderJourJ(); refreshJJBadge(); if (has3D && Engine.plateau) setTimeout(() => { if (currentScreen() === 'jourj') Engine.plateau.plot.joue('coucou'); }, 420); };
export const quitteJourJ = () => { if (has3D && Engine.scenePlot) Engine.scenePlot(false); };

const CORPS = { avant: e => avantHTML(e), etranger: () => etrangerHTML(), rattrapage: e => rattrapageHTML(e), neph: e => nephHTML(e), niveau: () => niveauHTML(niv()), reserver: e => reserverHTML(e), jourj: e => jourjHTML(e, etape(e, today(), niv().pret)) };
function ouvrir(id) {
  feuille = id;
  const corps = () => CORPS[id](getJJ()).replace('</div>', `<button class="ec-mot" data-lire>${HP}Écouter</button></div>`);   // sous le titre de la feuille
  openSheet(`<div class="jx-sheet" data-feuille="${id}">${corps()}</div>`, (sh, close) => {
    const redo = () => { renderJourJ(); const box = $('.jx-sheet', sh); if (box && feuille === id) { box.innerHTML = corps(); $$('[data-close]', box).forEach(x => x.addEventListener('click', close)); bind(box, close, redo); } };
    bind($('.jx-sheet', sh), close, redo);
  });
}

/* les gestes, sur la page comme dans une feuille (root) ; redo redessine la page et, s'il y en a une, la feuille ouverte */
function bind(root, close, redoSheet) {
  if (!root) return;
  const redo = redoSheet || (() => renderJourJ());
  const fini = () => { if (close) close(); feuille = null; renderJourJ(); };
  $$('[data-jx]', root).forEach(b => b.addEventListener('click', () => { haptic(); Sound.ui('tap'); ouvrir(b.dataset.jx); }));
  $$('.part', root).forEach(b => b.addEventListener('click', () => { parti = true; setTimeout(redo, 900); }));
  $$('[data-lire]', root).forEach(b => b.addEventListener('click', () => { haptic(); direFeuille(root); }));
  $$('[data-neph]', root).forEach(b => b.addEventListener('click', () => {
    haptic(); Sound.ui('tick'); const v = b.dataset.neph, e = getJJ();
    put({ neph: v, nephLe: v === 'attente' ? (e.neph === 'attente' && e.nephLe) || iso(today()) : null });
    if (v === 'oui' && !b.closest('.rf-seg')) { haptic('ok'); Sound.ui('ok'); fini(); } else redo();   // la coche se pose sous les yeux, à l'étape 1
  }));
  $$('[data-respire]', root).forEach(b => b.addEventListener('click', () => { haptic(); Sound.ui('tap'); feuille = null; if (close) close(); setTimeout(respirer, close ? 340 : 0); }));
  $$('[data-releve]', root).forEach(b => b.addEventListener('click', () => { haptic(); Sound.ui('tick'); const id = b.dataset.releve, r = getJJ().releve; put({ releve: r.includes(id) ? r.filter(x => x !== id) : r.concat(id) }); redo(); }));
  $$('[data-close]', root).forEach(b => { if (close && (b.dataset.go || b.dataset.exo || 'erreurs' in b.dataset)) b.addEventListener('click', () => { feuille = null; close(); }); });
  const ag = $('#jjAge', root); if (ag) ag.addEventListener('change', () => { haptic(); Sound.ui('tick'); put({ age: ageOk(ag.value) ? ag.value : null }); redo(); });
  $$('[data-avant]', root).forEach(b => b.addEventListener('click', () => { const e = getJJ(), k = b.dataset.avant; e.avant[k] = !e.avant[k]; haptic(e.avant[k] ? 'ok' : undefined); Sound.ui(e.avant[k] ? 'ok' : 'tick'); put({ avant: e.avant }); redo(); }));
  $$('[data-point]', root).forEach(b => b.addEventListener('click', () => { haptic(); Sound.ui('tap'); try { document.dispatchEvent(new CustomEvent('pb:point')); } catch (x) {} }));
  $$('[data-doc]', root).forEach(b => b.addEventListener('click', () => { const e = getJJ(), k = b.dataset.doc; e.docs[k] = !e.docs[k]; haptic(e.docs[k] ? 'ok' : undefined); Sound.ui(e.docs[k] ? 'ok' : 'tick'); put({ docs: e.docs }); redo(); }));
  const le = $('#jjDemLe', root);
  if (le) le.addEventListener('change', () => { const v = le.value, t = iso(today()); if (dateOk(v) && v <= t) { put({ nephLe: v }); redo(); } else le.value = getJJ().nephLe || t; });
  $$('[data-sac]', root).forEach(b => b.addEventListener('click', () => { const e = getJJ(), k = b.dataset.sac; e.sac[k] = !e.sac[k]; haptic(e.sac[k] ? 'ok' : undefined); Sound.ui(e.sac[k] ? 'ok' : 'tick'); put({ sac: e.sac }); redo(); }));
  $$('[data-jj]', root).forEach(b => b.addEventListener('click', () => {
    const a = b.dataset.jj; haptic(); Sound.ui('tap');
    if (a === 'session') { feuille = null; return ouvrirSession(() => renderJourJ()); }
    if (a === 'examen') { put({ examen: true }); return fini(); }
    if (a === 'ok') put({ resultat: 'ok' });
    else if (a === 'ko') put({ resultat: 'ko' });
    else if (a === 'encore' || a === 'raz') {
      const e = getJJ(), echec = a === 'encore' && e.resultat === 'ko' && e.resa ? { dernierEchec: e.resa.d, echecs: (e.echecs || 0) + 1, fautes: null, releve: [] } : {};
      put(Object.assign({ resa: null, resultat: null, sac: {} }, echec)); if (getPlan()) adaptPlan({ examen: null });
      if (close) { close(); feuille = null; if (a === 'encore') return ouvrirSession(() => renderJourJ()); }
    }
    renderJourJ();
  }));
  // le code postal : gardé pour la prochaine fois, et le bouton pointe sur la commune dès qu'il est complet
  const cp = $('#jjCp', root), go = $('#jjPoste', root);
  if (cp && go) cp.addEventListener('input', () => {
    cp.value = cp.value.replace(/\D/g, '').slice(0, 5);
    if (cpOk(cp.value) || !cp.value) put({ cp: cp.value });
    go.href = lienLaPoste(cp.value);
  });
  // sans code postal, La Poste s'ouvre loin de chez soi : le premier toucher le demande, le second ouvre quand même
  let demande = false; if (cp && go) go.addEventListener('click', ev => { if (cp.value || demande) return; demande = true; ev.preventDefault(); haptic(); cp.closest('.rang').classList.add('manque'); cp.focus(); });
}

/* l'onglet compte les jours : son nom devient « J-12 », puis « Jour J », tant qu'une session est à venir */
export function refreshJJBadge() {
  const el = $('#jjTab'); if (!el) return;
  const t = badge(getJJ(), today());
  const nom = dejaPermis() ? 'Mon niveau' : 'Mon examen'; el.textContent = t || nom; el.classList.toggle('num', !!t);
  { const p = $('#jjPoint'), e = getJJ(); if (p) p.hidden = dejaPermis() || !!t || store.get('jjVu', false) || faits() < 5 || e.resultat === 'ok' || !['avant', 'echange', 'neph'].includes(etape(e, today(), false)) || e.neph === 'attente'; }   // un point, pas un chiffre : après 5 cours, une démarche longue attend ; il part dès qu'on a ouvert la page
  el.parentElement.classList.toggle('compte', !!t);
  el.parentElement.setAttribute('aria-label', t ? `Mon examen, ${t === 'Jour J' ? 'c’est aujourd’hui' : `dans ${t.slice(2)} jour${t === 'J-1' ? '' : 's'}`}` : nom + ($('#jjPoint') && !$('#jjPoint').hidden ? ', une démarche à faire' : ''));
}

export function setupJourJ() {
  document.addEventListener('pb:ecran', refreshJJBadge); document.addEventListener('pb:profil', refreshJJBadge);
  refreshJJBadge();
}
