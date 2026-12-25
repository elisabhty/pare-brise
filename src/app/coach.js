/* Plot, ton moniteur, dans toute l'app : le conseil du moment à l'accueil, un mot sur les onglets quand il a quelque chose
   d'utile à dire, la fête aux étapes clés, et un petit rappel de cours quand on le touche.
   Ce qu'il dit vient de coach-core.js (testé) ; ici, on lit l'état de l'élève et on l'affiche. */
import { $, esc, fr, haptic, store, discret, but } from './util.js';
import { Sound } from './sound.js';
import { plot } from './mascot.js';
import { sign } from './signs.js';
import { COURSES, courseNumber } from './content.js';
import { courseState, erreurs, seance } from './progress.js';
import { coursIci, faits } from './parcours.js';
import { streak, best as record, activeToday, lastActive, jourPrevu, prochaine } from './streak.js';
import { todayInfo, openAdapt } from './planning.js';
import { lastDay } from './planning-core.js';
import { getJJ, niveauActuel, points, coursDuPoint } from './jourj.js';
import { etape, joursAvant, attenteNeph } from './jourj-core.js';
import { practiceOf, best as exoBest, pratiqueEnRoute } from './exos.js';
import { currentScreen, bandeau, messageEnCours } from './nav.js';
import { today, iso, fromIso, diffD } from './dates.js';
import { getProfil } from './profil.js';
import { conseil, aFeter, atteints } from './coach-core.js';
import { MONDE } from './parcours3d.js';
import { serieDuJour, amorceSerie } from './fete.js';
import { Voice, lire, taire } from './voice.js';

let cfg = { minutes: () => 5 };

/* ---------- l'état de l'élève, tel que Plot le voit ---------- */
export function etat() {
  const t = today(), p = getProfil() || {}, e = getJJ(), n = niveauActuel(), c = coursIci(), st = courseState(c.id);
  const i = todayInfo(), fin = i && lastDay(i.plan);
  const blancs = store.get('blancs', []) || [], der = blancs.length ? blancs[blancs.length - 1] : null;
  const vus = COURSES.filter(x => courseState(x.id).done);
  const pr = vus.map(x => practiceOf(x.id)).find(x => x && !exoBest(x.id));
  const der0 = lastActive(), actif = activeToday();
  const nSc = c.scenes.length, enCours = st.scene > 0 && !st.done;
  const a = e.neph === 'attente' ? attenteNeph(e.nephLe, t) : null;
  // une pratique quittée en route ces dix derniers jours (la plus récente)
  const er = pratiqueEnRoute(), erC = er && COURSES.find(x => 'p-' + x.id === er.id), rdv = prochaine();
  const pts = points(), dp = pts[pts.length - 1], cp = coursDuPoint();
  return {
    but: but(), point: dp ? { n: dp.lignes.filter(x => x.ok).length, total: dp.lignes.length, cours: cp ? { id: cp.id, num: courseNumber(cp), titre: cp.titre } : null } : null,
    date: iso(t), enRoute: er && erC ? { kind: 'pratique', id: er.id, num: courseNumber(erC), q: Math.min(er.fait + 1, er.n), n: er.n } : null,
    jourPrevu: jourPrevu(), rdv: rdv === 'demain' ? 'Reviens demain pour continuer.' : `Prochaine séance ${rdv}.`,
    prenom: p.prenom || '',
    heure: typeof window !== 'undefined' && window.__hour !== undefined ? window.__hour : new Date().getHours(),
    jour: Math.floor(t.getTime() / 86400000),
    serie: streak(), record: record(), actifAuj: actif,
    absence: actif ? 0 : der0 ? diffD(fromIso(der0), t) : null,
    coursVus: faits(), coursTotal: COURSES.length,
    prochain: { id: c.id, num: courseNumber(c), titre: c.titre, min: cfg.minutes(c), enCours, chapitre: enCours ? ((c.scenes[Math.min(st.scene, nSc - 1)] || {}).ch || 0) + 1 : 1, nCh: (c.chapitres || []).length || 1 },
    revoir: erreurs().length,
    pratique: pr ? { id: pr.id, num: courseNumber(COURSES.find(x => practiceOf(x.id) === pr)) } : null,
    plan: i ? { reste: i.reste.length, late: i.late.length, seanceFaite: !!i.s && !i.reste.length, libre: !i.s, fin: fin ? iso(fin) : null, examen: i.plan.examen || null } : null,
    pret: n.pret, reussis: n.reussis,
    dernierBlanc: der ? Math.round(der.score / 100 * 40) : null, blancs: blancs.length, blancReussi: blancs.some(b => b.score >= 87.5),
    jj: { etape: etape(e, t, n.pret), j: joursAvant(e, t), neph: e.neph, attente: a ? a.etat : null, resa: !!e.resa, resultat: e.resultat }
  };
}

/* ---------- toucher Plot : un rappel tiré des fiches mémo des cours déjà vus ---------- */
let rang = null;
function rappels() {
  const vus = COURSES.filter(c => courseState(c.id).done), base = vus.length ? vus : [coursIci()];
  return base.flatMap(c => (c.memo || []).map(m => ({ c, m })));
}
/* l'accueil : Plot se tait. Il ne parle que si quelque chose presse, en une phrase courte ; toucher la bulle y mène. */
const COURT = {
  // l'examen, le retour, la séance faite : le titre de l'accueil le dit déjà (suite-core.js). La série ne se rappelle jamais par une bulle.
  'neph-tard': () => 'Ton numéro tarde : vérifie ta demande.', rythme: () => 'À ce rythme, tu finis après l’examen.', retard: s => `${s.plan.late} activité${s.plan.late > 1 ? 's' : ''} à replacer.`
};
export function renderCoachAccueil(apres) {
  const host = $('#homeCoach'); if (!host) return;
  const s = etat(), c = conseil(s), court = COURT[c.id];
  host.hidden = !court; host.innerHTML = court ? `<button class="bulle"${c.action && c.action.go ? ` data-go="${esc(c.action.go)}"` : ''}${c.action && c.action.adapter ? ' data-coach="adapter"' : ''}>${esc(court(s))}</button>` : '';
  const b = $('[data-coach]', host); if (b) b.addEventListener('click', () => { haptic(); openAdapt(apres); });
  if (MONDE) MONDE.plot.humeur({ retour: 'content', reussi: 'joie', rate: 'content', serie: 'pense', rythme: 'pense', retard: 'pense' }[c.id] || 'neutre');
}
/* on a touché Plot : une règle des cours déjà vus, en une phrase, et il la dit */
export function rappelAccueil() {
  const host = $('#homeCoach'), l = rappels(); if (!host || !l.length) return;
  if (rang === null) rang = Math.floor(today().getTime() / 86400000) * 7;
  const { m } = l[rang++ % l.length], t = m.tag ? `${m.texte.replace(/\s*:\s*/g, ', ')} : ${m.tag}` : m.texte;   // un seul « deux-points » par phrase
  host.hidden = false; host.innerHTML = `<button class="bulle">${m.panneau ? `<i>${sign(m.panneau)}</i>` : ''}<span>${fr(t)}</span></button>`;
  $('.bulle', host).addEventListener('click', () => { host.hidden = true; taire(); }); if (Voice.on) lire(t);   // la bulle fermée, la voix s'arrête aussi
}

/* ---------- un mot aux étapes clés : un bandeau en haut de l'écran, jamais par-dessus ce qu'on fait ---------- */
const ONGLETS = ['salle', 'parcours', 'entrainer', 'planning', 'jourj'];
export function feter() {
  if (messageEnCours()) { clearTimeout(feter.t); feter.t = setTimeout(feter, 1200); return; }   // un seul message à la fois
  const ov = $('#sheetOv');
  if (!ONGLETS.includes(currentScreen()) || !ov || !ov.hidden || ov.classList.contains('on')) return;   // jamais par-dessus une autre feuille
  const s = etat(), deja = store.get('plotFetes', []) || [], j = aFeter(s, deja);
  if (!j) { serieDuJour(); return; }
  if (/^cours-/.test(j.id) && seance().rate) { serieDuJour(true); return; }   // la pratique vient d'être ratée : on fêtera ce cours une fois les erreurs reprises
  if (/^serie-/.test(j.id)) serieDuJour(true);   // l'étape fête déjà la série : pas deux fêtes d'affilée
  store.set('plotFetes', deja.concat(j.id));
  if (discret()) return;
  const a = j.action, pose = j.id === 'code' || j.id === 'cours-tous' || j.id === 'serie-30' ? 'trophee' : 'joie';
  haptic('ok'); Sound.ui('ok');
  bandeau({ titre: j.titre, image: plot({ size: 64, pose }), action: a ? { label: a.label, fn: () => { const b = document.createElement('button'); b.hidden = true; if (a.go) b.dataset.go = a.go; else b.dataset.exo = a.exo; $('#app').append(b); b.click(); b.remove(); } } : null });
}
const plusTard = () => setTimeout(feter, 650);

export function setupCoach(o = {}) {
  cfg = Object.assign(cfg, o);
  // à la première version qui connaît les fêtes, ce qui est déjà acquis ne se fête pas une seconde fois
  if (store.get('plotFetes', null) === null) store.set('plotFetes', atteints(etat()));
  amorceSerie();
  document.addEventListener('pb:ecran', plusTard);
  document.addEventListener('pb:jj', plusTard);
  // le planning se redessine seul (Replacer, Adapter) : le mot de Plot suit
}
