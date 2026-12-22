/* Onglet « Mon examen » : le vrai examen, de la demande du numéro NEPH au résultat.
   La réservation et le paiement se font chez l'opérateur agréé (La Poste d'abord) : l'app y envoie l'élève au bon endroit,
   puis garde sa session (compte à rebours, planning, affaires du jour J). Elle n'encaisse rien et ne demande pas le NEPH. */
import { $, $$, esc, fr, haptic, store, but } from './util.js';
import { Sound } from './sound.js';
import { iso, fromIso, today, addD, longJour, court } from './dates.js';
import { COURSES, question, courseNumber } from './content.js';
import { erreursParCours, diagHTML } from './diagnostic.js';
import { bindPieges } from './piege.js';
import { respirer } from './respire.js';
import { pointEnCours } from './serie.js';
import { doneCount, exams, toReview, parts, courseState } from './progress.js';
import { getPlan, adaptPlan, openSheet } from './planning.js';
import { plot } from './mascot.js';
import { hasImg, imgTag, plotImg } from './images.js';
import { lire, PRIX, OPERATEURS, operateur, ANTS, AGES, DOCS, ageOk, docsNeph, docsDe, docsPrets, NEPH_SEMAINES, attenteNeph, REGLES, cpOk, lienLaPoste, heureOk, dateOk, heureFr, joursAvant, dernierJourPourReserver, etape, niveau, badge, FAUTES, fautesOk, depuisEchec, AVANT, avantOk } from './jourj-core.js';

export const getJJ = () => lire(store.get('jourj', null));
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
const niv = () => { const t0 = depuisEchec(getJJ()); return niveau({ examens: examens().filter(x => x.t >= t0), coursVus: doneCount(), coursTotal: COURSES.length }); };
export const niveauActuel = niv;
/* le pourcentage « prêt » ne touche 100 % que quand le repère est atteint (sinon il plafonne à 95 %) */
/* la part des examens blancs : 0 à 25 sur 40, 100 % à 37 (moyenne des 3 derniers) */
const partBlancs = () => { const bl = examens().filter(x => x.blanc && x.t >= depuisEchec(getJJ())).slice(-3); return bl.length ? Math.max(0, Math.min(1, (bl.reduce((a, x) => a + x.score / x.total * 40, 0) / bl.length - 25) / 12)) : 0; };
export const pctPret = () => {   // le même calcul que celui qu'on explique dans « Être au niveau »
  if (niv().pret) return 100; const { cours, questions } = parts();
  return Math.min(95, Math.round((cours * 0.25 + questions * 0.25 + partBlancs() * 0.5) * 100));
};

const I = {
  ok: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="m5.5 12.5 4.2 4.2 8.8-9.4"/></svg>',
  ext: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 5h5v5M19 5l-8 8M11 6H7a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h9a2 2 0 0 0 2-2v-4"/></svg>',
  chev: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg>'
};
const lien = (url, label, cls = 'btn') => `<a class="${cls}" href="${esc(url)}" target="_blank" rel="noopener">${label}${I.ext}</a>`;
const quand = r => `${longJour(fromIso(r.d))}${heureOk(r.h) ? ` à\u00a0${heureFr(r.h)}` : ''}`;

/* ---------- l'écran : une grande carte « où j'en suis » (image, une ligne, un bouton) et les 4 étapes ----------
   Presque pas de texte sur la page : le détail de chaque étape s'ouvre dans une feuille, au toucher. */
const cap = s => s[0].toUpperCase() + s.slice(1);
const ETAPES = [['neph', 'Mon numéro de candidat (NEPH)'], ['niveau', 'Être au niveau'], ['reserver', 'Réserver ma place'], ['jourj', 'Le jour de l’examen']];
const etapesDe = e => (e.annule ? [['avant', 'Avant de m’inscrire']] : e.etranger ? [['etranger', 'Échange, ou examen ?']] : []).concat(ETAPES);
const courante = et => ({ avant: 'avant', echange: 'etranger', neph: 'neph', niveau: 'niveau', reserver: 'reserver', attente: 'jourj', jourj: 'jourj', resultat: 'jourj', reussi: null, rate: 'reserver' }[et]);
const numEtape = (e, et) => ({ avant: 0, echange: 0, neph: 1, niveau: 2, reserver: 3, rate: 3 }[et] ?? 4) + (e.annule || e.etranger ? 1 : 0);

/* l'illustration de la carte : l'image générée si elle existe, sinon Plot dans la bonne humeur */
const visuel = (img, humeur, mood) => `<div class="jx-vis${hasImg(img) ? ' img' : ''}">${imgTag(img, 'jx-img') || (plotImg(humeur) ? imgTag(plotImg(humeur), 'jx-plot') : plot({ size: 112, mood }))}</div>`;
const heroCard = ({ img, humeur, mood, ton = '', k, t, s, extra = '', btns = '' }) => `<div class="jx-hero ${ton}">${visuel(img, humeur, mood)}
    <div class="jx-txt">${k ? `<span class="jx-k">${k}</span>` : ''}<b class="jx-t">${t}</b>${s ? `<span class="jx-s">${s}</span>` : ''}</div>${extra}${btns ? `<div class="jx-btns">${btns}</div>` : ''}</div>`;
const barre = pct => `<div class="jx-bar" aria-hidden="true"><i style="width:${Math.max(3, Math.min(100, pct))}%"></i></div>`;

function heroHTML(e, et, n) {
  const r = e.resa, j = joursAvant(e, today()), op = r ? operateur(r.op) : OPERATEURS[0], k = `Étape ${numEtape(e, et)} sur ${etapesDe(e).length}`;
  if (et === 'attente' || et === 'jourj') {
    const prets = SAC.filter(([x]) => e.sac[x]).length;
    return `<div class="jx-hero compte${et === 'jourj' ? ' auj' : ''}">
      <div class="jx-count"><b class="num">${et === 'jourj' ? 'Jour J' : `J-${j}`}</b><div><strong>${esc(cap(quand(r)))}</strong><span>${esc(op.nom)}${r.lieu ? ` · ${esc(r.lieu)}` : ''}</span></div></div>
      <span class="jx-s">${et === 'jourj' ? 'Arrive 15 minutes avant. Tu vas assurer !' : prets === 3 ? 'Tes affaires sont prêtes.' : `Tes affaires : ${prets} sur 3 prêtes.`}</span>
      <div class="jx-btns"><button class="btn" data-jx="jourj">Mes affaires</button>${lien(op.url, 'Mon espace candidat', 'btn ghost')}</div></div>`;
  }
  if (et === 'resultat') return heroCard({ humeur: 'pensif', k: `Session du ${esc(court(fromIso(r.d)))}`, t: 'Alors, ce code ?', s: 'Le résultat arrive par e-mail, en général 24 à 72 heures après, hors week-end et jours fériés.', btns: '<button class="btn" data-jj="ok">Je l’ai !</button><button class="btn ghost" data-jj="ko">Pas cette fois</button>' });
  if (et === 'reussi') return heroCard({ img: 'e4', humeur: 'trophee', mood: 'loop', ton: 'vert', k: 'Résultat favorable', t: 'Code en poche !', s: 'Garde ton NEPH : il te suit jusqu’à la conduite.', btns: '<button class="btn ghost" data-jj="raz">Effacer cette session</button>' });
  if (et === 'rate') return heroCard({ humeur: 'decu', ton: 'orange', k, t: 'Pas cette fois', s: e.fautes ? `${e.fautes >= 11 ? '11 fautes ou plus' : `${e.fautes} fautes`} : il en faut 5 au plus. On cible tes erreurs.` : 'Près d’un examen du code sur deux est raté. On repart, avec un plan.', btns: '<button class="btn" data-jx="rattrapage">Mon plan pour le repasser</button>' });
  if (et === 'avant') { const f = Object.keys(AVANT).filter(x => e.avant[x]).length;
    return heroCard({ img: 'e1', humeur: 'coucou', k, t: 'Avant de t’inscrire', s: f ? `${f} étape${f > 1 ? 's' : ''} sur 3, c’est fait.` : 'Des tests psychotechniques, puis une visite médicale.', extra: barre(f / 3 * 100), btns: '<button class="btn" data-jx="avant">Voir les 3 étapes</button>' }); }
  if (et === 'echange') return heroCard({ img: 'e1', humeur: 'pensif', k, t: 'Échange, ou examen ?', s: 'Selon ton pays et ta date d’arrivée, ton permis s’échange peut-être sans repasser le code.', btns: '<button class="btn" data-jx="etranger">Voir ma situation</button>' });
  if (et === 'neph') {
    const a = e.neph === 'attente' ? attenteNeph(e.nephLe, today()) : null;
    if (a && a.etat === 'tard') return heroCard({ img: 'e1', humeur: 'inquiet', ton: 'orange', k, t: 'Regarde ta demande', s: `Plus de ${NEPH_SEMAINES[1]} semaines : un document manque peut-être.`, btns: `${lien(ANTS, 'Ma demande')}<button class="btn ghost" data-neph="oui">Je l’ai reçu</button>` });
    if (a) return heroCard({ img: 'e1', humeur: 'pensif', k, t: 'Ton numéro arrive', s: `Attendu entre le ${esc(court(a.tot))} et le ${esc(court(a.tard))}`, extra: barre(a.part * 100), btns: `<button class="btn" data-neph="oui">Je l’ai reçu</button><button class="btn ghost" data-jx="neph">Ma demande</button>` });
    if (e.annule) return heroCard({ img: 'e1', humeur: 'coucou', k, t: 'Refais une demande de permis', s: 'Avec l’avis du médecin et ta lettre ou ton jugement. Gratuit, en ligne.', btns: '<button class="btn" data-jx="neph">Voir comment faire</button>' });
    return heroCard({ img: 'e1', humeur: 'coucou', k, t: 'Demande ton numéro de candidat', s: `Il s’appelle le NEPH. Gratuit, ${NEPH_SEMAINES[0]} à ${NEPH_SEMAINES[1]} semaines d’attente.`, btns: '<button class="btn" data-jx="neph">Faire ma demande</button>' });
  }
  if (et === 'reserver') return heroCard({ img: 'e3', humeur: 'joie', mood: 'cheer', ton: 'vert', k, t: 'C’est le moment !', s: `Réserve ta place : ${PRIX} €, en ligne.`, btns: '<button class="btn" data-jx="reserver">Réserver ma place</button>' });
  const pct = pctPret(), reste = COURSES.length - doneCount(), manque = 3 - n.reussis;
  const s = reste > 0 ? `Encore ${reste} cours, puis 3 examens blancs à 37 sur 40.` : n.reussis ? `Encore ${manque} examen${manque > 1 ? 's' : ''} blanc${manque > 1 ? 's' : ''} à 37 ou plus.` : n.presque ? `${n.dernier} sur 40 : vise 37 pour avoir de la marge.` : '3 examens blancs de suite à 37 sur 40.';
  return heroCard({ img: 'e2', humeur: 'pouce', k, t: `Niveau : ${pct} %`, s, extra: barre(pct), btns: reste > 0 ? '<button class="btn" data-go="parcours">Continuer mes cours</button>' : '<button class="btn" data-exo="x-exam-blanc">Faire un examen blanc</button>' });
}

/* une ligne par étape : numéro (ou coche), titre, où j'en suis ; le toucher ouvre son détail */
function lignesHTML(e, et, n) {
  const tient = !!e.resa && et !== 'rate', j = joursAvant(e, today()), cur = courante(et);
  const faite = { avant: e.neph === 'oui' || avantOk(e), etranger: e.examen || e.neph !== 'non', neph: e.neph === 'oui', niveau: n.pret, reserver: tient, jourj: et === 'reussi' };
  const sous = {
    avant: faite.avant ? 'C’est fait' : `${Object.keys(AVANT).filter(x => e.avant[x]).length} sur 3`,
    etranger: faite.etranger ? 'Je passe l’examen' : 'À vérifier en premier',
    neph: e.neph === 'oui' ? 'Je l’ai' : e.neph === 'attente' ? (dateOk(e.nephLe) ? `Demandé le ${esc(court(fromIso(e.nephLe)))}` : 'Demandé') : e.etranger && !e.examen ? 'Seulement si tu passes l’examen' : 'Gratuit, à demander d’abord',
    niveau: n.pret ? 'Au niveau' : `${pctPret()} %`,
    reserver: tient ? `${esc(operateur(e.resa.op).nom)} · ${esc(court(fromIso(e.resa.d)))}` : `${PRIX} €, en ligne`,
    jourj: et === 'reussi' ? 'Réussi' : tient && j !== null && j >= 0 ? `${j ? `J-${j}` : 'Aujourd’hui'} · affaires ${SAC.filter(([x]) => e.sac[x]).length}/3` : tient ? 'Résultat à noter' : 'Ce qui t’attend, et quoi apporter'
  };
  return `<ol class="jx-steps">${etapesDe(e).map(([id, t], k) => { const st = faite[id] ? 'done' : id === cur ? 'now' : 'todo';
    return `<li class="${st}"><button data-jx="${id}"><span class="jx-n num">${st === 'done' ? I.ok : k + 1}</span><span class="jx-st"><b>${t}</b><small>${sous[id]}</small></span><span class="jx-chev">${I.chev}</span></button></li>`; }).join('')}</ol>`;
}

/* ---------- les feuilles de détail ---------- */
const pas = items => `<ol class="jj-how serre">${items.map(([t, d]) => `<li><b>${t}</b>${d ? `<span>${d}</span>` : ''}</li>`).join('')}</ol>`;
const coche = (attr, k, on, t, d) => `<li><button role="checkbox" aria-checked="${!!on}" ${attr}="${k}"><i>${I.ok}</i><span><b>${t}</b>${d ? `<small>${d}</small>` : ''}</span></button></li>`;
const plis = (t, corps) => `<details class="jj-autres jj-faq"><summary>${t}</summary><div>${corps}</div></details>`;
const tete = (t, s) => `<div class="bs-head"><h2>${t}</h2>${s ? `<p>${s}</p>` : ''}</div>`;

/* permis annulé : les trois choses à faire avant de s'inscrire, puis « code seul, ou code et conduite ? » */
function avantHTML(e) {
  return tete('Avant de t’inscrire', 'Pour repasser un permis annulé ou sans points, il y a une étape de plus.')
    + `<ul class="jj-sac">${Object.keys(AVANT).map(k => coche('data-avant', k, e.avant[k], AVANT[k][0], AVANT[k][1])).join('')}</ul>
    <div class="jj-bloc"><div class="jj-bh"><b>Le code seul, ou le code et la conduite ?</b></div>
      <p class="jj-note">Le code seul suffit si ces trois points sont vrais. Sinon, c’est le code et la conduite.</p>
      <ul class="jj-list"><li>Tu avais ton permis depuis au moins 3 ans.</li><li>Ton interdiction dure moins d’un an.</li><li>Tu t’inscris dans les 9 mois : après avoir rendu ton permis si tu n’avais plus de points, après la fin de l’interdiction si un juge l’a annulé.</li></ul></div>
    ${lien('https://www.service-public.gouv.fr/particuliers/vosdroits/F1704', 'Vérifier sur Service Public', 'btn ghost')}`;
}
/* permis d'un autre pays : l'échanger, ou passer l'examen */
function etrangerHTML() {
  return tete('Échange, ou examen ?', 'Ça dépend de ton pays, et de ta date d’arrivée en France.')
    + `<div class="jj-bloc"><div class="jj-bh"><b>Permis de l’Union européenne</b></div><p class="jj-note">Il est valable en France, comme celui d’Islande, de Norvège ou du Liechtenstein. Tu peux le garder ou l’échanger.</p></div>
    <div class="jj-bloc"><div class="jj-bh"><b>Autre pays, depuis moins d’un an</b></div>
      <ul class="jj-list"><li>Tu peux conduire avec ton permis étranger.</li><li>Demande l’échange avant la fin de cette année. Elle commence quand on te remet ton premier titre de séjour, ou quand tu valides ton visa de long séjour.</li><li>Il faut que ton pays ait un accord avec la France. Sinon, passe le code et la conduite.</li></ul></div>
    <div class="jj-bloc"><div class="jj-bh"><b>Autre pays, depuis plus d’un an</b></div>
      <ul class="jj-list"><li>Tu n’as pas demandé l’échange ? Ton permis étranger n’est plus reconnu : ne conduis plus avec.</li><li>Il faut passer le code et la conduite.</li><li>Titre de séjour étudiant : pas d’échange à demander. Asile ou protection temporaire : d’autres règles, vérifie pour ton pays.</li></ul></div>
    <p class="jj-note">L’échange est payant depuis le 12 mai 2026.</p>
    ${lien('https://www.service-public.gouv.fr/particuliers/vosdroits/F1460', 'Vérifier pour mon pays')}<button class="btn ghost" data-jj="examen">Je passe l’examen</button>`;
}
function nephHTML(e) {
  const seg = `<div class="rf-seg jj-seg3" role="radiogroup" aria-label="Où en est ton numéro NEPH">${[['non', 'Pas encore'], ['attente', 'Demandé'], ['oui', 'Je l’ai']].map(([v, l]) => `<button type="button" role="radio" data-neph="${v}" aria-checked="${e.neph === v}">${l}</button>`).join('')}</div>`;
  const perdu = plis('NEPH perdu, ou vieux de plus de 5 ans ?', `<p class="jj-note">Un téléservice officiel te renvoie ton numéro, ou le réactive. Ton auto-école peut aussi le faire.</p>${lien(ANTS, 'Retrouver mon NEPH', 'btn ghost sm')}`);
  if (e.neph === 'oui') return tete('Mon numéro de candidat (NEPH)', '12 chiffres, sur ton attestation d’inscription au permis.') + seg
    + '<p class="jj-note">Garde-le avec ta pièce d’identité : le site de réservation te le demandera. Il devient utilisable 48 heures après la validation de ta demande.</p>' + perdu;
  if (e.neph === 'attente') {
    const a = attenteNeph(e.nephLe, today()), t = iso(today());
    return tete('Mon numéro de candidat (NEPH)', 'Ta demande est partie.') + seg + `<div class="jj-wait${a && a.etat === 'tard' ? ' tard' : ''}">
        <label class="jj-wd"><span>Envoyée le</span><input type="date" id="jjDemLe" max="${t}" value="${esc(e.nephLe || t)}"></label>
        ${a ? `<div class="jj-wbar" aria-hidden="true"><i style="width:${Math.max(4, Math.round(a.part * 100))}%"></i><u style="left:${Math.round(NEPH_SEMAINES[0] / NEPH_SEMAINES[1] * 100)}%"></u></div>
        <div class="jj-wl"><span>Envoyée</span><span>${esc(court(a.tot))}</span><span>${esc(court(a.tard))}</span></div>` : ''}
      </div>
      <p class="jj-note">France Titres te prévient par e-mail (regarde tes indésirables). ${NEPH_SEMAINES[0]} à ${NEPH_SEMAINES[1]} semaines, c’est un repère, pas un engagement de l’administration.</p>
      <div class="jj-2">${lien(ANTS, 'Ma demande', 'btn ghost')}<button class="btn" data-neph="oui">Je l’ai reçu</button></div>`;
  }
  const liste = docsDe(e), prets = docsPrets(e), choisi = AGES.find(a => a.id === e.age);
  const docs = `<ul class="jj-sac jj-docs">${liste.map(k => coche('data-doc', k, e.docs[k], DOCS[k][0], DOCS[k][1])).join('')}</ul>`;
  const alerte = '<p class="jj-warn">La demande est gratuite sur le site officiel : son adresse finit par <b>ants.gouv.fr</b>. D’autres sites font payer la même chose.</p>';
  // il a déjà eu un permis, donc un numéro : une nouvelle demande, avec les papiers de sa situation
  if (e.annule) return tete('Refaire une demande de permis', 'Tu as déjà eu un numéro de candidat, le NEPH. Il faut quand même une nouvelle demande : elle est gratuite, en ligne.') + seg
    + pas([['Va sur le site officiel', 'Son adresse finit par ants.gouv.fr. Choisis ton cas : permis annulé, ou plus de points.'], ['Joins tes documents', 'La liste est juste en dessous.'], ['Attends la réponse', `Elle arrive par e-mail, en ${NEPH_SEMAINES[0]} à ${NEPH_SEMAINES[1]} semaines. Ton numéro peut être réactivé.`]])
    + `<div class="jj-bloc"><div class="jj-bh"><b>Tes documents</b><span class="num">${prets}/${liste.length}</span></div>${docs}</div>${alerte}${lien(ANTS, 'Faire ma demande')}
    <button class="btn ghost" data-neph="attente">C’est envoyé</button>` + perdu;
  return tete('Demande ton numéro de candidat', 'Il s’appelle le NEPH. Sans lui, pas d’examen. C’est gratuit, en ligne, en 15 minutes environ.') + seg
    + pas([['Prépare tes documents', 'La liste est juste en dessous.'], ['Fais ta demande sur le site officiel', 'Son adresse finit par ants.gouv.fr.'], [`Attends ton numéro`, `Il arrive par e-mail, en ${NEPH_SEMAINES[0]} à ${NEPH_SEMAINES[1]} semaines.`]])
    + `<div class="jj-bloc"><div class="jj-bh"><b>Tes documents</b><span class="num">${prets}/${liste.length}</span></div>
      <p class="jj-note">Ton âge change la liste : touche-le.</p><div class="jj-ages" role="radiogroup" aria-label="Ton âge">${AGES.map(a => `<button type="button" role="radio" class="chipb sm" data-age="${a.id}" aria-checked="${e.age === a.id}" aria-pressed="${e.age === a.id}">${a.nom}</button>`).join('')}</div>
      <p class="jj-pour" aria-live="polite">${choisi ? `${choisi.nom} : ${liste.length} documents${choisi.docs.length ? `, dont ${choisi.docs.map(k => ({ assr: 'ton ASSR2 ou ton ASR', jdc: 'ton justificatif de JDC', parent: 'la pièce d’identité d’un parent' }[k])).join(' et ')}` : ', rien de plus'}.` : ''}</p>
      ${docs}
    </div>
    ${alerte}
    ${lien(ANTS, 'Faire ma demande')}
    <button class="btn ghost" data-neph="attente">C’est envoyé</button>`
    + plis('Je suis en auto-école', '<p class="jj-note">Elle peut faire la demande pour toi, avec les mêmes documents.</p>') + perdu;
}

/* la jauge : les 5 derniers examens blancs, avec la barre du jour J (35) et celle de l'app pour réserver (37) */
function jaugeHTML() {
  const d = examens().filter(x => x.blanc || x.total >= 40).slice(-5);
  if (!d.length) return '<p class="jj-note">Pas encore d’examen blanc : fais-en un pour te situer.</p>';
  const h = v => Math.max(6, (Math.max(25, v) - 25) / 15 * 100);   // l'échelle va de 25 à 40 sur 40
  return `<div class="jg" role="img" aria-label="Tes ${d.length} derniers examens blancs : ${d.map(x => Math.round(x.score / x.total * 40)).join(', ')} sur 40">
    <i class="jg-l l37" style="bottom:${h(37).toFixed(1)}%"><span>37 pour réserver</span></i><i class="jg-l l35" style="bottom:${h(35).toFixed(1)}%"><span>35 à l’examen</span></i>
    ${d.map(x => { const v = Math.round(x.score / x.total * 40); return `<b class="jg-b ${v >= 37 ? 'ok' : v >= 35 ? 'juste' : 'ko'}" style="height:${h(v).toFixed(1)}%"><span class="num">${v}</span></b>`; }).join('')}
  </div>`;
}
/* le pourcentage, expliqué : la moitié vient des examens blancs, un quart des cours, un quart des questions */
function pctHTML(n) {
  const { cours, questions } = parts(), p = getPlan(), f = p && (p.sessions || []).slice(-1)[0], ligne = (t, v, s) => `<li><span>${t}<small>${s}</small></span><b class="num">${Math.round(v * 100)} %</b></li>`;
  return `<div class="jj-bloc"><div class="jj-bh"><b>${pctPret()} % : comment c’est compté</b></div><ul class="jx-pct">${ligne('Examens blancs', partBlancs(), 'Compte pour la moitié. 100 % : 37 sur 40 de moyenne')}${ligne('Cours terminés', cours, 'Compte pour un quart')}${ligne('Questions maîtrisées', questions, 'Compte pour un quart. Réussies plusieurs fois')}</ul>
    ${f && !n.pret && f.d > iso(today()) ? `<p class="jj-note">À ton rythme actuel, tout ton parcours est fait le <b>${esc(longJour(fromIso(f.d)))}</b>.</p>` : ''}</div>`;
}
function niveauHTML(n) {
  return tete('Être au niveau', 'À l’examen, il faut 35 sur 40. Pour réserver, vise 37 trois fois de suite.')
    + `<div class="jj-facts"><div><b class="num">${doneCount()}<small>/${COURSES.length}</small></b><span>cours terminés</span></div><div><b class="num">${n.reussis}<small>/3</small></b><span>à 37 de suite</span></div><div><b class="num">${n.moyenne === null ? '–' : String(n.moyenne).replace('.', ',')}<small>/40</small></b><span>moyenne</span></div></div>
    ${jaugeHTML()}
    <p class="jj-note">${esc(n.conseil)}</p>
    ${pctHTML(n)}
    <p class="jj-why">Pourquoi 37 ? Avec deux réponses de marge, un moment de stress ne te coûte ni l’examen, ni ${PRIX} € de plus.</p>
    <button class="btn" data-exo="x-exam-blanc" data-close>Faire un examen blanc</button>`;
}

/* après un passage raté : combien de fautes, d'où viennent les erreurs dans l'app, et un plan de 7 jours */
function rattrapageHTML(e) {
  const f = e.fautes, rev = toReview();
  const faibles = erreursParCours(rev.map(id => ({ ok: false, cours: (question(id) || {}).cours }))).slice(0, 3);
  const mot = !f ? '' : f <= 7 ? 'Tu y étais presque : une ou deux réponses de plus. Cette fois, on vise la marge.' : f <= 10 ? 'Il manquait quelques points : on cible tes erreurs, cours par cours.' : 'On reprend les cours où tu perds des points, puis les examens blancs.';
  // 4 jours pour combler (erreurs, cours fragiles, pièges), puis 3 examens blancs
  const jours = [rev.length ? { t: `Tes ${rev.length} question${rev.length > 1 ? 's' : ''} à revoir`, s: 'Tes erreurs, jusqu’à les maîtriser', a: 'data-go="entrainer"' } : { t: 'Un examen rapide', s: 'Pour voir où ça coince', a: 'data-go="entrainer"' }]
    .concat(faibles.map(({ c, n }) => ({ t: `Cours ${courseNumber(c)} · ${c.titre}`, s: `${n} erreur${n > 1 ? 's' : ''} à revoir dans ce cours`, a: `data-go="fiche" data-arg="${esc(c.id)}"` })));
  if (jours.length < 4) jours.push({ t: 'Les pièges de l’examen', s: 'Les formulations qui font perdre des points', a: 'data-go="pieges"' });
  // tant que l'app n'a pas vu d'erreur, elle dit ce qu'elle fera du jour 1 : les cours les plus fragiles prennent les jours 3 et 4
  [['Ton cours le plus fragile', 'Celui où tu te trompes le plus au jour 1'], ['Le deuxième', 'Même chose, avec sa pratique']].forEach(([t, x]) => { if (jours.length < 4) jours.push({ t, s: x, a: 'data-go="parcours"' }); });
  jours.push({ t: 'Examen blanc', s: 'Vise 37 sur 40', a: 'data-exo="x-exam-blanc"' }, { t: 'Examen blanc', s: 'Encore 37 ?', a: 'data-exo="x-exam-blanc"' }, { t: 'Examen blanc', s: '3 fois 37 de suite : tu peux réserver', a: 'data-exo="x-exam-blanc"' });
  return tete('On repart', 'Près d’un examen du code sur deux est raté. Ce qui compte : repartir avec de la marge.')
    + `<div class="jx-q"><b>Combien de fautes as-tu fait ?</b><div class="chips">${FAUTES.map(x => `<button class="chipb sm" data-fautes="${x}" aria-pressed="${f === x}">${x === 11 ? '11 et +' : x}</button>`).join('')}</div>${mot ? `<p class="jj-note">${esc(mot)}</p>` : ''}</div>
    <div class="jx-plan"><span class="diag-k">Ton plan en 7 jours</span><ol>${jours.map((j, k) => `<li><button ${j.a} data-close><span class="jx-n num">${k + 1}</span><span class="jx-st"><b>${esc(j.t)}</b><small>${esc(j.s)}</small></span><span class="jx-chev">${I.chev}</span></button></li>`).join('')}</ol></div>
    <p class="jj-why">Une nouvelle session se paie à nouveau (${PRIX} €). Réserve quand tes 3 derniers examens blancs sont à 37 ou plus.</p>
    <button class="btn ghost" data-jj="encore">J’ai réservé une nouvelle session</button>`;
}

function reserverHTML(e) {
  const ok = cpOk(e.cp), p = getPlan(), vise = !e.resa && p && dateOk(p.examen) && p.examen > iso(today()) ? p.examen : null;
  return tete('Réserver ma place', `${PRIX} €, le même prix partout. Au plus tard la veille.`)
    + `${vise ? `<p class="jj-note">Ton planning vise le ${esc(longJour(fromIso(vise)))} : réserve avant le ${esc(longJour(dernierJourPourReserver(vise)))}.</p>` : ''}${e.neph === 'oui' ? '' : '<p class="jj-warn">Il te faut ton NEPH pour valider. Tu peux déjà regarder les dates.</p>'}
    <div class="jj-poste">
      <div class="jj-ph"><span class="jj-logo" aria-hidden="true">LP</span><div><b>La Poste</b><small>Plus de ${fr(REGLES.centresLaPoste.toLocaleString('fr-FR'))} centres</small></div></div>
      <label class="jj-cp"><span>Ton code postal</span><input id="jjCp" type="text" inputmode="numeric" autocomplete="postal-code" maxlength="5" placeholder="75011" value="${esc(e.cp || '')}"></label>
      <a class="btn" id="jjPoste" href="${esc(lienLaPoste(e.cp))}" target="_blank" rel="noopener">${ok ? `Sessions près du ${esc(e.cp)}` : 'Voir les sessions'}${I.ext}</a>
    </div>
    <div class="jj-bloc"><div class="jj-bh"><b>À avoir sous la main</b></div>
      <ul class="jj-list"><li><b>Ton numéro de candidat</b> (NEPH)</li><li><b>Ton nom, ton prénom, ta date de naissance</b>, comme sur ta pièce d’identité</li><li><b>Une adresse e-mail</b>, pour ta convocation</li><li><b>Une carte bancaire</b></li></ul>
    </div>
    ${plis('Changer, annuler, repasser', `<ul class="jj-list"><li>Changer ou annuler : jusqu’à ${REGLES.annulation}, remboursé sous ${REGLES.remboursementH}&nbsp;h (hors week-ends et jours fériés).</li><li>Absent ou en retard : pas remboursé.</li><li>Raté : ${PRIX}&nbsp;€ de nouveau, et une nouvelle session.</li><li>Réservation jusqu’à ${REGLES.moisAvance} mois à l’avance.</li></ul>`)}
    <details class="jj-autres"><summary>Les autres centres agréés</summary>
      <ul>${OPERATEURS.slice(1).map(o => `<li><a href="${esc(o.url)}" target="_blank" rel="noopener"><span><b>${esc(o.nom)}</b><small>${esc(o.marque)}</small></span>${I.ext}</a></li>`).join('')}</ul>
    </details>
    <button class="btn ghost" data-jj="session">J’ai réservé : noter ma session</button>`;
}

const SAC = [
  ['convocation', 'Ma convocation', 'Pour La Poste, imprimée ou sur ton téléphone ; ailleurs, imprime-la.'],
  ['identite', 'Ma pièce d’identité, l’original', 'En cours de validité. Une photocopie est refusée.'],
  ['trajet', 'Arriver 15 minutes avant', 'Un candidat en retard n’entre pas.']
];
const RESPIRE = '<button class="jx-respire" data-respire><span class="jx-r-o" aria-hidden="true"></span><span><b>Une minute pour respirer</b><small>Le stress monte ? Suis le cercle, avec Plot</small></span></button>';
function jourjHTML(e, et) {
  const r = et === 'rate' ? null : e.resa;
  if (!r) return tete('Le jour de l’examen', 'Comment ça se passe, et quoi apporter.')
    + pas([['Arrive 15 minutes avant', 'En retard, on n’entre pas. Prends ta pièce d’identité originale et ta convocation.'], ['Une tablette et un casque', 'Chaque question est montrée et lue, puis tu as 20 secondes pour répondre. Pas de retour en arrière.'], ['40 questions, une demi-heure environ', 'Il faut 35 bonnes réponses.'], ['Ton résultat arrive par e-mail', 'En général 24 à 72 heures après, hors week-end et jours fériés.']])
    + RESPIRE
    + '<button class="btn" data-exo="x-exam-blanc" data-close>M’entraîner comme à l’examen</button><button class="btn ghost" data-jj="session">J’ai ma date : la noter</button>';
  return tete(cap(quand(r)), `${esc(operateur(r.op).nom)}${r.lieu ? ` · ${esc(r.lieu)}` : ''}`)
    + `<ul class="jj-sac">${SAC.map(([k, t, s]) => coche('data-sac', k, e.sac[k], t, s)).join('')}</ul>
    <div class="jj-facts"><div><b class="num">40</b><span>questions</span></div><div><b class="num">35</b><span>pour réussir</span></div><div><b class="num">24<small>&nbsp;h</small></b><span>au plus tôt, le résultat</span></div></div>
    ${RESPIRE}
    <button class="btn ghost" data-jj="session">Modifier ma session</button>`;
}

/* ---------- la feuille « Ma session » ---------- */
function ouvrirSession(apres) {
  const e = getJJ(), r = e.resa || { d: iso(addD(today(), 14)), h: '', lieu: '', op: 'laposte' }, t = iso(today()), max = iso(addD(today(), 365));
  openSheet(`<div class="bs-head"><h2>Ma session</h2><p>Recopie ce qui figure sur ta convocation.</p></div>
    <div class="rf">
      <label class="rf-date"><span>Date</span><input type="date" id="jsD" min="${t}" max="${max}" value="${esc(r.d)}"></label>
      <label class="rf-date"><span>Heure</span><input type="time" id="jsH" value="${esc(r.h || '')}"></label>
      <label class="rf-date jj-txt"><span>Lieu</span><input type="text" id="jsL" maxlength="60" placeholder="Bureau de poste, ville" value="${esc(r.lieu || '')}"></label>
      <div class="rf-q"><b>Centre</b><div class="jj-ops" role="radiogroup" aria-label="Centre d’examen">${OPERATEURS.map(o => `<button type="button" role="radio" class="chipb sm" data-op="${o.id}" aria-checked="${r.op === o.id}" aria-pressed="${r.op === o.id}">${esc(o.nom)}</button>`).join('')}</div></div>
      <p class="rf-warn" id="jsErr" hidden></p>
    </div>
    <div class="bs-btns"><button class="btn" id="jsOk">Enregistrer</button><button class="btn ghost" data-close>Annuler</button></div>
    ${e.resa ? '<button class="bs-danger" id="jsDel">Supprimer ma session</button>' : ''}`, (sh, close) => {
    let op = r.op;
    $$('[data-op]', sh).forEach(b => b.addEventListener('click', () => { haptic(); Sound.ui('tick'); op = b.dataset.op; $$('[data-op]', sh).forEach(x => { x.setAttribute('aria-checked', x === b); x.setAttribute('aria-pressed', x === b); }); }));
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
const PIC = { neuf: '<path d="M12 3v4M12 17v4M3 12h4M17 12h4"/><circle cx="12" cy="12" r="3.4"/>', cours: '<path d="M4 5.5A1.5 1.5 0 0 1 5.5 4H10a2 2 0 0 1 2 2v14a2 2 0 0 0-2-2H4ZM20 5.5A1.5 1.5 0 0 0 18.5 4H14a2 2 0 0 0-2 2v14a2 2 0 0 1 2-2h6Z"/>', blanc: '<rect x="4.5" y="4" width="15" height="17" rx="3"/><path d="m8.5 13 2.3 2.3 4.7-4.8"/>' };
const versLigne = (attr, t, s, pic) => `<li class="pic"><button ${attr}><span class="jx-n"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${PIC[pic]}</svg></span><span class="jx-st"><b>${t}</b><small>${s}</small></span><span class="jx-chev">${I.chev}</span></button></li>`;
export const points = () => store.get('points', []) || [];
/* le cours que le dernier point a trouvé le plus fragile, tant qu'il n'a pas été revu depuis */
export function coursDuPoint() {
  if (!dejaPermis()) return null; const d = points().slice(-1)[0]; if (!d) return null;
  const x = erreursParCours(d.lignes).find(({ c }) => !(courseState(c.id).done && courseState(c.id).t > d.t)); return x ? x.c : null;
}
function pointHTML() {
  const l = points(), d = l[l.length - 1], total = d ? d.lignes.length : 0, bon = d ? d.lignes.filter(x => x.ok).length : 0, suf = d && bon / total >= 35 / 40, g = pointEnCours(), repr = g ? `Reprendre : question ${g.i + 1} sur ${g.ids.length}` : '';
  const hero = d ? heroCard({ img: suf ? 'e4' : 'e2', humeur: suf ? 'joie' : 'pouce', ton: suf ? 'vert' : '', k: `Ton point du ${esc(court(new Date(d.t)))}`, t: `${bon} sur ${total}`, s: suf ? 'Tu as le niveau de l’examen : il faut 35 sur 40, soit 18 sur 20.' : 'À l’examen, il faudrait 18 sur 20. Voici les cours à revoir en premier.', btns: `<button class="btn" data-point>${g ? repr : 'Refaire le point'}</button>` })
    : heroCard({ img: 'e2', humeur: 'coucou', k: '20 questions, sans chrono', t: 'Fais le point', s: 'Des questions de tous les thèmes, expliquées une par une. À la fin, je te dis quels cours revoir.', btns: `<button class="btn" data-point>${g ? repr : 'Commencer'}</button>` });
  return hero + (d ? diagHTML(d.lignes, { titre: 'Tes cours à revoir' }) : '')
    + `<ol class="jx-steps">${versLigne('data-go="nouveautes"', 'Ce qui a changé', 'Les règles nouvelles depuis ton permis', 'neuf')}${versLigne('data-go="parcours"', 'Les 35 cours', `${doneCount()} vu${doneCount() > 1 ? 's' : ''}, dans l’ordre que tu veux`, 'cours')}${versLigne('data-exo="x-exam-blanc"', 'Un examen blanc', '40 questions, comme à l’examen', 'blanc')}</ol>`;
}

/* ---------- l'écran ---------- */
let feuille = null;   // la feuille de détail ouverte (neph, niveau, reserver, jourj), redessinée à chaque changement
export function renderJourJ() {
  const host = $('#jjBody'); if (!host) return;
  $('#jjTitre').textContent = dejaPermis() ? 'Mon niveau' : 'Mon examen';
  if (dejaPermis()) { host.innerHTML = pointHTML(); bind(host); bindPieges(host); refreshJJBadge(); return; }
  const e = getJJ(), n = niv(), et = etape(e, today(), n.pret);
  host.innerHTML = heroHTML(e, et, n) + lignesHTML(e, et, n)
    + '<p class="small jx-pied">Tu réserves et tu paies sur le site du centre. Pare-Brise n’encaisse rien et ne garde pas ton NEPH.</p>';
  bind(host);
  refreshJJBadge();
}

const CORPS = { avant: e => avantHTML(e), etranger: () => etrangerHTML(), rattrapage: e => rattrapageHTML(e), neph: e => nephHTML(e), niveau: () => niveauHTML(niv()), reserver: e => reserverHTML(e), jourj: e => jourjHTML(e, etape(e, today(), niv().pret)) };
function ouvrir(id) {
  feuille = id;
  openSheet(`<div class="jx-sheet" data-feuille="${id}">${CORPS[id](getJJ())}</div>`, (sh, close) => {
    const redo = () => { renderJourJ(); const box = $('.jx-sheet', sh); if (box && feuille === id) { box.innerHTML = CORPS[id](getJJ()); bind(box, close, redo); } };
    bind($('.jx-sheet', sh), close, redo);
  });
}

/* les gestes, sur la page comme dans une feuille (root) ; redo redessine la page et, s'il y en a une, la feuille ouverte */
function bind(root, close, redoSheet) {
  if (!root) return;
  const redo = redoSheet || (() => renderJourJ());
  const fini = () => { if (close) close(); feuille = null; renderJourJ(); };
  $$('[data-jx]', root).forEach(b => b.addEventListener('click', () => { haptic(); Sound.ui('tap'); ouvrir(b.dataset.jx); }));
  $$('[data-neph]', root).forEach(b => b.addEventListener('click', () => {
    haptic(); Sound.ui('tick'); const v = b.dataset.neph, e = getJJ();
    put({ neph: v, nephLe: v === 'attente' ? (e.neph === 'attente' && e.nephLe) || iso(today()) : null });
    if (v === 'oui' && b.classList.contains('btn')) fini(); else redo();
  }));
  $$('[data-respire]', root).forEach(b => b.addEventListener('click', () => { haptic(); Sound.ui('tap'); feuille = null; if (close) close(); setTimeout(respirer, close ? 340 : 0); }));
  $$('[data-fautes]', root).forEach(b => b.addEventListener('click', () => { haptic(); Sound.ui('tick'); const v = +b.dataset.fautes; put({ fautes: fautesOk(v) && getJJ().fautes !== v ? v : null }); redo(); }));
  $$('[data-close]', root).forEach(b => { if (close && (b.dataset.go || b.dataset.exo)) b.addEventListener('click', () => { feuille = null; close(); }); });
  $$('[data-age]', root).forEach(b => b.addEventListener('click', () => { haptic(); Sound.ui('tick'); const v = b.dataset.age; put({ age: getJJ().age === v || !ageOk(v) ? null : v }); redo(); }));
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
      const e = getJJ(), echec = a === 'encore' && e.resultat === 'ko' && e.resa ? { dernierEchec: e.resa.d, echecs: (e.echecs || 0) + 1, fautes: null } : {};
      put(Object.assign({ resa: null, resultat: null, sac: {} }, echec)); if (getPlan()) adaptPlan({ examen: null });
      if (close) { close(); feuille = null; if (a === 'encore') return ouvrirSession(() => renderJourJ()); }
    }
    renderJourJ();
  }));
  // le code postal : gardé pour la prochaine fois, et le bouton pointe sur la commune dès qu'il est complet
  const cp = $('#jjCp', root), go = $('#jjPoste', root);
  if (cp && go) cp.addEventListener('input', () => {
    cp.value = cp.value.replace(/\D/g, '').slice(0, 5);
    const ok = cpOk(cp.value); if (ok || !cp.value) put({ cp: cp.value });
    go.href = lienLaPoste(cp.value);
    go.firstChild.textContent = ok ? `Sessions près du ${cp.value}` : 'Voir les sessions';
  });
}

/* l'onglet compte les jours : son nom devient « J-12 », puis « Jour J », tant qu'une session est à venir */
export function refreshJJBadge() {
  const el = $('#jjTab'); if (!el) return;
  const t = badge(getJJ(), today());
  const nom = dejaPermis() ? 'Mon niveau' : 'Mon examen'; el.textContent = t || nom; el.classList.toggle('num', !!t);
  el.parentElement.classList.toggle('compte', !!t);
  el.parentElement.setAttribute('aria-label', t ? `Mon examen, ${t === 'Jour J' ? 'c’est aujourd’hui' : `dans ${t.slice(2)} jour${t === 'J-1' ? '' : 's'}`}` : nom);
}

/* la ligne de l'accueil, sous « Prêt pour l'examen » */
export function accueilJJ() {
  if (dejaPermis()) return points().length ? 'Refaire le point' : 'Faire le point, en 20 questions';
  const e = getJJ(), n = niv(), et = etape(e, today(), n.pret), j = joursAvant(e, today());
  if (et === 'attente') return `J-${j} · ma session`;
  if (et === 'jourj') return 'C’est aujourd’hui !';
  if (et === 'resultat') return 'Note ton résultat';
  if (et === 'reussi') return 'Code en poche';
  if (et === 'avant') return 'Avant de m’inscrire';
  if (et === 'echange') return 'Échange, ou examen ?';
  if (et === 'neph') return e.neph === 'attente' ? 'Numéro de candidat demandé' : 'Demander mon numéro de candidat';
  return et === 'reserver' ? 'C’est le moment : réserver' : 'Être au niveau';
}

export function setupJourJ() {
  document.addEventListener('pb:ecran', refreshJJBadge); document.addEventListener('pb:profil', refreshJJBadge);
  refreshJJBadge();
}
