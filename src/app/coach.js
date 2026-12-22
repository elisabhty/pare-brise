/* Plot, ton moniteur, dans toute l'app : le conseil du moment à l'accueil, un mot sur les onglets quand il a quelque chose
   d'utile à dire, la fête aux étapes clés, et un petit rappel de cours quand on le touche.
   Ce qu'il dit vient de coach-core.js (testé) ; ici, on lit l'état de l'élève et on l'affiche. */
import { $, $$, esc, fr, haptic, store, discret, but } from './util.js';
import { Sound } from './sound.js';
import { plot, react } from './mascot.js';
import { sign } from './signs.js';
import { COURSES, courseNumber } from './content.js';
import { courseState, doneCount, toReview, coursActuel } from './progress.js';
import { streak, best as record, activeToday, lastActive, jourPrevu, prochaine } from './streak.js';
import { todayInfo, openAdapt } from './planning.js';
import { lastDay } from './planning-core.js';
import { getJJ, niveauActuel, points, coursDuPoint } from './jourj.js';
import { etape, joursAvant, attenteNeph } from './jourj-core.js';
import { practiceOf, best as exoBest, pratiqueEnRoute } from './exos.js';
import { Serie } from './serie.js';
import { currentScreen, bandeau, messageEnCours } from './nav.js';
import { today, iso, fromIso, diffD } from './dates.js';
import { getProfil } from './profil.js';
import { conseil, conseilEcran, aFeter, atteints } from './coach-core.js';
import { has3D } from './world.js';
import { MONDE } from './parcours3d.js';
import { serieDuJour, amorceSerie } from './fete.js';
import { picto } from './memo.js';

let cfg = { minutes: () => 5 };

/* ---------- l'état de l'élève, tel que Plot le voit ---------- */
export function etat() {
  const t = today(), p = getProfil() || {}, e = getJJ(), n = niveauActuel(), c = coursActuel(), st = courseState(c.id);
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
    coursVus: doneCount(), coursTotal: COURSES.length,
    prochain: { id: c.id, num: courseNumber(c), titre: c.titre, min: cfg.minutes(c), enCours, chapitre: enCours ? ((c.scenes[Math.min(st.scene, nSc - 1)] || {}).ch || 0) + 1 : 1, nCh: (c.chapitres || []).length || 1 },
    revoir: toReview().length,
    pratique: pr ? { id: pr.id, num: courseNumber(COURSES.find(x => practiceOf(x.id) === pr)) } : null,
    plan: i ? { reste: i.reste.length, late: i.late.length, seanceFaite: !!i.s && !i.reste.length, libre: !i.s, fin: fin ? iso(fin) : null, examen: i.plan.examen || null } : null,
    pret: n.pret, reussis: n.reussis,
    dernierBlanc: der ? Math.round(der.score / 100 * 40) : null, blancs: blancs.length, blancReussi: blancs.some(b => b.score >= 87.5),
    jj: { etape: etape(e, t, n.pret), j: joursAvant(e, t), neph: e.neph, attente: a ? a.etat : null, resa: !!e.resa, resultat: e.resultat }
  };
}

/* ---------- la bulle de Plot ---------- */
const actionHTML = a => {
  if (!a) return '';
  const attr = a.go ? `data-go="${esc(a.go)}"${a.arg ? ` data-arg="${esc(a.arg)}"` : ''}` : a.exo ? `data-exo="${esc(a.exo)}"` : a.revoir ? 'data-coach="revoir"' : a.adapter ? 'data-coach="adapter"' : '';
  return `<button class="coach-a" ${attr}>${esc(a.label)}<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 6 6 6-6 6"/></svg></button>`;
};
/* l'expression de Plot selon ce qu'il dit (son image si elle existe, sinon le sprite) */
const POSES = {
  jourj: 'joie', resultat: 'pensif', reussi: 'trophee', rate: 'decu', 'j-moins': 'pouce', retour: 'coucou', serie: 'inquiet',
  retard: 'pensif', rythme: 'inquiet', fait: 'pouce', revoir: 'pensif', reserver: 'joie', pret: 'joie', neph: 'pensif',
  'neph-tard': 'inquiet', blanc: 'pouce', pratique: 'pensif', planning: 'pensif', cours: 'coucou', repere: 'pensif', rien: 'coucou'
};
export const poseDe = id => POSES[id] || '';
export const bulleHTML = (c, { petit = false, invite = false, nu = false } = {}) => `<div class="coach${petit ? ' petit' : ''}${nu ? ' nu' : ''}" data-id="${esc(c.id)}">
    ${nu ? '' : `<button class="coach-p" aria-label="Plot, ton moniteur : toucher pour un petit rappel de cours">${plot({ size: petit ? 50 : 70, mood: c.humeur, pose: poseDe(c.id), bubble: invite ? 'Touche-moi' : '' })}</button>`}
    <div class="coach-b" aria-live="polite"><span class="coach-k">${petit ? 'Plot' : 'Plot, ton moniteur'}</span><p class="coach-t">${fr(c.texte)}</p>${actionHTML(c.action)}</div>
  </div>`;

/* ---------- toucher Plot : un rappel tiré des fiches mémo des cours déjà vus ---------- */
let rang = null;
function rappels() {
  const vus = COURSES.filter(c => courseState(c.id).done), base = vus.length ? vus : [coursActuel()];
  return base.flatMap(c => (c.memo || []).map(m => ({ c, m })));
}
function rappel(host) {
  const l = rappels(); if (!l.length) return;
  if (rang === null) rang = Math.floor(today().getTime() / 86400000) * 7;
  const { c, m } = l[rang++ % l.length], b = $('.coach-b', host);
  b.innerHTML = `<span class="coach-k">Petit rappel · Cours ${courseNumber(c)}</span><div class="coach-r">${m.panneau ? `<span class="coach-sg">${sign(m.panneau)}</span>` : ''}${m.picto ? `<span class="coach-sg">${picto(m.picto)}</span>` : ''}<p><b>${fr(m.texte)}</b>${m.tag ? `<span>${fr(m.tag)}</span>` : ''}</p></div><span class="coach-h">Touche Plot pour un autre rappel</span>`;
  host.classList.add('rappel');
  const inv = $('.bubble', host); if (inv) inv.remove();
  if (!store.get('plotTouche', false)) store.set('plotTouche', true);
  haptic(); Sound.ui('tick'); react(host, true);
}

function lier(root, apres) {
  $$('.coach', root).forEach(h => {
    const p = $('.coach-p', h); if (p) p.addEventListener('click', () => rappel(h));
    $$('[data-coach]', h).forEach(b => b.addEventListener('click', () => {
      haptic(); Sound.ui('tap');
      if (b.dataset.coach === 'revoir') { const ids = toReview().slice(0, 15); if (ids.length) Serie.start({ titre: 'À revoir', ids, mode: 'entrainement', retour: currentScreen() === 'entrainer' ? 'examen' : (currentScreen() || 'salle') }); }
      if (b.dataset.coach === 'adapter') openAdapt(apres);
    }));
  });
}

/* l'accueil : Plot parle toujours, une phrase à la fois */
export function renderCoachAccueil(apres) {
  const host = $('#homeCoach'); if (!host) return;
  const vu = store.get('plotTouche', false), c = conseil(etat()), t = $('#acTouche');
  host.innerHTML = bulleHTML(c, { nu: has3D, invite: !vu && !has3D });
  if (t) t.hidden = vu || !has3D;
  // son humeur se lit sur son visage
  if (MONDE) MONDE.plot.humeur({ retour: 'content', reussi: 'joie', rate: 'triste', serie: 'pense', rythme: 'pense', retard: 'pense' }[c.id] || 'neutre');
  lier(host, apres);
}
/* on a touché Plot dans la 3D : il donne un petit rappel de cours dans sa bulle */
export function rappelAccueil() { const h = $('#homeCoach .coach'); if (h) rappel(h); const t = $('#acTouche'); if (t) t.hidden = true; }
/* un onglet : Plot ne parle que s'il a quelque chose d'utile à ajouter */
export function renderCoachEcran(ecran, hostSel, apres) {
  const host = $(hostSel); if (!host) return;
  const c = conseilEcran(ecran, etat());
  host.hidden = !c; host.innerHTML = c ? bulleHTML(c, { petit: true }) : '';
  if (c) lier(host, apres);
}

/* ---------- un mot aux étapes clés : un bandeau en haut de l'écran, jamais par-dessus ce qu'on fait ---------- */
const ONGLETS = ['salle', 'parcours', 'entrainer', 'planning', 'jourj'];
export function feter() {
  if (messageEnCours()) { clearTimeout(feter.t); feter.t = setTimeout(feter, 1200); return; }   // un seul message à la fois
  const ov = $('#sheetOv');
  if (!ONGLETS.includes(currentScreen()) || !ov || !ov.hidden || ov.classList.contains('on')) return;   // jamais par-dessus une autre feuille
  const s = etat(), deja = store.get('plotFetes', []) || [], j = aFeter(s, deja);
  if (!j) { serieDuJour(); return; }
  if (/^serie-/.test(j.id)) serieDuJour(true);   // l'étape fête déjà la série : pas deux fêtes d'affilée
  store.set('plotFetes', deja.concat(j.id));
  if (discret()) return;
  const a = j.action, pose = j.id === 'code' || j.id === 'cours-tous' || j.id === 'serie-30' ? 'trophee' : 'joie';
  haptic('ok'); Sound.ui('ok');
  bandeau({ titre: j.titre, texte: j.texte(s.prenom, s), image: plot({ size: 64, pose }), action: a ? { label: a.label, fn: () => { const b = document.createElement('button'); b.hidden = true; if (a.go) b.dataset.go = a.go; else b.dataset.exo = a.exo; $('#app').append(b); b.click(); b.remove(); } } : null });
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
  document.addEventListener('pb:planning', () => { if (currentScreen() === 'planning') renderCoachEcran('planning', '#plCoach', () => document.dispatchEvent(new CustomEvent('pb:replanifie'))); });
}
