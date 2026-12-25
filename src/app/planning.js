/* Planning : le parcours (cours, pratiques, examens blancs) réparti sur les jours choisis, jusqu'au jour J.
   L'écran : les jours en une bande qu'on fait glisser, les activités du jour choisi, un bouton. « Mon rythme » se règle dans une feuille.
   La bulle de l'onglet compte les activités qui restent aujourd'hui. */
import { $, $$, esc, store, haptic, but, resteTxt } from './util.js';
import { COURSES, EXOS, SERIES, ETAPES, course, courseNumber, etapeDe } from './content.js';
import { N_BILAN } from './chemin-core.js';
import { reste as resteDuChemin } from './parcours.js';
import { courseState, seriesBest, NIVEAU } from './progress.js';
import { iso, fromIso, today, addD, wd, diffD, JL, longJour, relJour } from './dates.js';
import { buildOrder, selonChemin, replan, lateItems, sessionOf, lastDay, preview, refDe, partieDe } from './planning-core.js';
import { CHEV, COCHE, CROIX, tete } from './nu.js';
import { Sound } from './sound.js';
import { rangeBandeau } from './nav.js';

/* ---------- les activités ---------- */
/* une leçon, puis sa pratique (les défis 3D restent en accès libre depuis la leçon et l'onglet S'entraîner) */
const exosOf = c => EXOS.filter(e => e.id === 'p-' + c.id);
let cfg = { minutesCours: () => 3, ouvrir: () => {} };
/* le premier cours, le plus long pour qui débute, se fait en deux fois : ses deux premiers chapitres, puis la suite.
   Rien ne s'arrête tout seul : qui veut continuer continue. */
export const coupe = c => { if (!c || c !== COURSES[0]) return 0; return Math.max(0, c.scenes.findIndex(s => (s.ch || 0) === 2)); };
let ORDER = null;
export const order = () => ORDER || (ORDER = buildOrder(COURSES, {
  seriesOf: () => [], exosOf, parties: c => { const k = coupe(c); return k ? [cfg.minutesCours({ scenes: c.scenes.slice(0, k) }), cfg.minutesCours({ scenes: c.scenes.slice(k) })] : null; },
  bilanDe: c => { const e = etapeDe(c); return e && e.cours[e.cours.length - 1] === c ? e.id : null; },
  minCours: c => cfg.minutesCours(c), minSerie: s => Math.max(3, Math.round(s.questions.length * 0.45)), minExo: e => parseInt(e.duree, 10) || 3
}));
/* ce qui reste à ranger, dans l'ordre de la route : le planning, l'accueil et « Cours » proposent toujours la même chose */
const file = () => selonChemin(order(), resteDuChemin());
const minOf = id => (order().find(o => o.id === id) || { min: 0 }).min;
const exoRuns = () => store.get('exoRuns', {}) || {};
const exoBest = id => (store.get('exoBest', {}) || {})[id];

export function isDone(id) {
  const k = id[0], ref = refDe(id), st = k === 'c' ? courseState(ref) : null;
  if (k === 'c') return !!st.done || (partieDe(id) === 1 && st.scene >= coupe(course(ref)));
  if (k === 's') return seriesBest(ref) !== undefined;
  if (k === 'x') return !!exoBest(ref);
  if (k === 'e') return !!exoBest('e-' + ref);
  if (k === 'b') return (exoRuns()['x-exam-blanc'] || 0) >= +ref;
  return false;
}
const IC = {
  cours: '<path d="M4 5.5A1.5 1.5 0 0 1 5.5 4H10a2 2 0 0 1 2 2v14a2 2 0 0 0-2-2H4V5.5Z"/><path d="M20 5.5A1.5 1.5 0 0 0 18.5 4H14a2 2 0 0 0-2 2v14a2 2 0 0 1 2-2h6V5.5Z"/>',
  serie: '<path d="M9 6h11M9 12h11M9 18h11"/><path d="m3.5 6 1.2 1.2L7 5M3.5 12l1.2 1.2L7 11M3.5 18l1.2 1.2L7 17"/>',
  exo: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="2.2"/><path d="M12 14.2v6.3M9.9 11.4 4 9.6M14.1 11.4 20 9.6"/>',
  // une pratique du code, ce sont des questions, pas du volant (Mireille : « le volant, c'est pour conduire ? »)
  pratique: '<path d="M8.4 8.7a3.6 3.6 0 1 1 5.2 3.3c-1.1.6-1.6 1.3-1.6 2.6"/><path d="M12 18.6h.01" stroke-width="2.6"/>',
  bilan: '<path d="M7 21V4M7 5h10l-2.4 3.5L17 12H7"/>',
  blanc: '<path d="M9 4.5h6M9 4.5A1.5 1.5 0 0 0 7.5 6H6a1.5 1.5 0 0 0-1.5 1.5v11A1.5 1.5 0 0 0 6 20h12a1.5 1.5 0 0 0 1.5-1.5v-11A1.5 1.5 0 0 0 18 6h-1.5A1.5 1.5 0 0 0 15 4.5"/><path d="m8.5 13 2.3 2.3L15.5 10.5"/>'
};
const ico = k => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">${IC[k]}</svg>`;
export function meta(id) {
  const k = id[0], ref = refDe(id), min = minOf(id), pt = partieDe(id);
  if (k === 'c') { const c = course(ref); return { kind: 'cours', titre: c ? c.titre : ref, sous: c ? `Cours ${courseNumber(c)}${pt ? (pt === 1 ? ', chapitres 1 et 2' : ', la suite') : ''} · ${min} min` : '', min }; }
  if (k === 's') { const s = SERIES.get(ref); return { kind: 'serie', titre: s ? s.titre : ref, sous: `Série · ${s ? s.questions.length : ''} questions`, min }; }
  if (k === 'x') { const e = EXOS.find(x => x.id === ref); const pr = e && e.meca === 'examen'; return { kind: 'exo', titre: e ? (pr ? `Pratique : ${e.titre}` : e.titre) : ref, sous: pr ? `${e.situations.length} questions · ${min} min` : `Défi 3D · ${e ? e.duree : ''}`, min }; }
  if (k === 'e') { const e = ETAPES.find(x => x.id === ref); return { kind: 'bilan', titre: `Bilan : ${e ? e.nom : ref}`, sous: `${N_BILAN} questions · ${min} min`, min }; }
  return { kind: 'blanc', titre: `Examen blanc n°${ref}`, sous: '40 questions, comme à l’examen', min };
}
export function launch(id) {
  haptic(); Sound.ui('tap');
  const k = id[0], ref = refDe(id);
  cfg.ouvrir(k === 'c' ? 'cours' : k === 's' ? 'serie' : k === 'e' ? 'bilan' : 'exo', k === 'b' ? 'x-exam-blanc' : ref);
}

/* ---------- le plan ---------- */
/* un ancien planning (séries, anciens exercices) est réparti à nouveau sur le parcours actuel, avec les mêmes réglages */
export function getPlan() {
  const p = store.get('plan', null); if (!p) return null;
  const ids = new Set(order().map(o => o.id)), sig = [...ids].reduce((h, id) => { for (const c of id) h = (Math.imul(h, 33) ^ c.charCodeAt(0)) >>> 0; return h; }, 5381).toString(36);
  // l'ordre des cours a changé : ce qui reste est replacé dans le nouvel ordre, ce qui est fait reste à sa date
  if (p.ordre !== sig && !(p.sessions || []).some(s => s.items.some(id => !ids.has(id)))) { const n = Object.assign(replan(p, file(), isDone, today()), { ordre: sig }); store.set('plan', n); return n; }
  // un plan fait avant l'ajout de cours (ou d'une pratique) est refait : rien de nouveau ne doit rester hors planning
  const planned = new Set((p.sessions || []).flatMap(s => s.items));
  if ((p.sessions || []).some(s => s.items.some(id => !ids.has(id))) || order().some(o => !planned.has(o.id) && !isDone(o.id))) { const n = Object.assign(replan(Object.assign({}, p, { sessions: [] }), file(), isDone, today()), { ordre: sig }); store.set('plan', n); return n; }
  // il a pris un autre chemin que prévu (une leçon sautée, un bilan laissé en route) : ce qui reste suit la route ; ce qui est fait ne bouge pas,
  // et ce qu'il a fait aujourd'hui compte dans la séance du jour
  const F = file(), prevu = (p.sessions || []).flatMap(s => s.items).filter(id => !isDone(id)), attendu = F.filter(o => !isDone(o.id)).map(o => o.id);
  if ((p.jours || []).length && prevu.join() !== attendu.join()) {
    const t = iso(today()), S = (p.sessions || []).filter(s => s.d < t), auj = (p.sessions || []).find(s => s.d === t), faits = [...new Set([...(auj ? auj.items.filter(isDone) : []), ...duJour(p.minutes)])];
    const n = replan(Object.assign({}, p, { sessions: S.concat(faits.length ? [{ d: t, items: faits }] : []) }), F, isDone, today()); store.set('plan', n); return n;
  }
  return p;
}
function savePlan(p) { store.set('plan', p); refreshBadge(); }
/* le jour où une activité a été faite */
const faitA = id => { const r = refDe(id); return (id[0] === 'c' ? courseState(r).t : id[0] === 'x' || id[0] === 'e' ? (exoBest((id[0] === 'e' ? 'e-' : '') + r) || {}).at : 0) || 0; };
const faitLe = id => { const t = faitA(id); return t ? iso(new Date(t)) : null; };
/* ce qui a déjà été fait aujourd'hui compte dans la séance du jour : un planning créé après la première activité ne redonne pas tout.
   La séance garde la durée choisie : au-delà, le travail le plus ancien est fait, hors calendrier (Julien : « 12 activités, 90 min ») */
const duJour = minutes => { const t = iso(today()); let m = 0; return order().filter(o => isDone(o.id) && faitLe(o.id) === t).sort((a, b) => faitA(b.id) - faitA(a.id)).filter(o => { if (m >= minutes) return false; m += o.min; return true; }).map(o => o.id).reverse(); };
const planPour = ({ jours, minutes, examen }) => {
  const t = iso(today()), faits = duJour(minutes);
  return replan({ jours: jours.slice().sort(), minutes, examen: examen || null, cree: Date.now(), sessions: faits.length ? [{ d: t, items: faits }] : [] }, file(), isDone, today());
};
export function createPlan(d) { const p = planPour(d); savePlan(p); return p; }
export function adaptPlan(opts = {}) { const p = getPlan(); if (!p) return null; const n = replan(Object.assign({}, p, opts), file(), isDone, today()); savePlan(n); return n; }
export const deletePlan = () => { store.set('plan', null); refreshBadge(); };
export function stats() {
  const o = order(), done = o.filter(x => isDone(x.id)).length;
  return { done, total: o.length };
}
export function todayInfo() {
  const p = getPlan(); if (!p) return null;
  const t = today(), s = sessionOf(p, t), items = s ? s.items : [];
  const next = (p.sessions || []).find(x => x.d > iso(t) && x.items.some(id => !isDone(id))) || null;
  return { plan: p, s, items, reste: items.filter(id => !isDone(id)), next, late: lateItems(p, isDone, t) };
}
/* la prochaine activité à faire : celle de la séance du jour, sinon de la prochaine séance, sinon du parcours */
export function nextItem() {
  const i = todayInfo();
  if (i) return i.late[0] || i.reste[0] || (i.next && i.next.items.find(id => !isDone(id))) || null;
  const o = file().find(x => !isDone(x.id)); return o ? o.id : null;
}
export function refreshBadge() {
  const b = $('#plBadge'); if (!b) return;
  const i = todayInfo(), n = i ? i.reste.length : 0;
  b.hidden = !i || !n; b.textContent = n > 99 ? '99+' : String(n);
  b.setAttribute('aria-label', n ? `${n} activité${n > 1 ? 's' : ''} à faire aujourd’hui` : '');
}

/* ---------- formulaire « Ton rythme » (onboarding, planning, feuille Adapter) ---------- */
export const MINUTES = [10, 20, 30, 45];
const sessionNotee = () => { const r = (store.get('jourj', null) || {}).resa; return r && r.d > iso(today()) ? r.d : null; };   // la session de l'onglet « Réserver »
export const draftFrom = p => { const ex = p ? p.examen : sessionNotee(); return { jours: p ? p.jours.slice() : [0, 1, 3, 4], minutes: p ? p.minutes : 20, examen: ex, avecDate: !!ex }; };
const jourMois = d => longJour(d).replace(/^\S+ /, '');
export function rythmeHTML(d, { sansDate = false } = {}) {
  if (sansDate) { d.avecDate = false; d.examen = null; }
  const t = iso(today()), max = iso(addD(today(), 365));
  return `<div class="rf">
    <div class="rf-q"><b>Tes jours</b><div class="rf-days" role="group" aria-label="Jours de révision">${JL.map((l, i) => `<button type="button" class="rf-day" data-j="${i}" aria-pressed="${d.jours.includes(i)}" aria-label="${['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi', 'Dimanche'][i]}">${l}</button>`).join('')}</div></div>
    <div class="rf-q"><b>Par jour</b><div class="rf-seg rf-mins" role="radiogroup" aria-label="Durée d’une séance">${MINUTES.map(m => `<button type="button" role="radio" class="rf-min num" data-m="${m}" aria-checked="${d.minutes === m}">${m} min</button>`).join('')}</div></div>
    ${sansDate ? '' : `<label class="rang rf-ex"><b>Mon examen</b><span id="rfDateT">${dateTxt(d)}</span>${CHEV}<input type="date" id="rfDate" aria-label="Le jour de mon examen" min="${t}" max="${max}" value="${esc(d.examen || '')}"></label>`}
    <div class="rf-prev" id="rfPrev" aria-live="polite">${previewHTML(d)}</div>
  </div>`;
}
const dateTxt = d => (d.examen ? jourMois(fromIso(d.examen)) : 'Pas de date');
/* la seule chose qu'on veut savoir : quand ce sera fini, et si c'est avant l'examen */
export function previewHTML(d) {
  if (!d.jours.length) return '<p class="rf-warn">Choisis un jour.</p>';
  // l'aperçu et le planning sont le même calcul : la date promise est celle qu'on obtient
  const pv = preview(file(), isDone, d, today()), actuel = getPlan(); pv.fin = lastDay(actuel ? replan(Object.assign({}, actuel, { jours: d.jours.slice().sort(), minutes: d.minutes, examen: d.examen || null }), file(), isDone, today()) : planPour(d)) || pv.fin;
  if (!pv.activites) return '<p class="rf-fin">Tout est fait</p>';
  let ex = '';
  if (d.examen && d.examen < iso(today())) ex = '<p class="rf-warn">Cette date est passée.</p>';
  else if (d.examen) { const marge = diffD(pv.fin, fromIso(d.examen)); ex = marge >= 0 ? `<p class="rf-ok">${marge ? `${marge} jour${marge > 1 ? 's' : ''} avant ton examen` : 'La veille de ton examen'}</p>` : '<p class="rf-warn">Après ton examen : ajoute un jour, ou du temps.</p>'; }
  return `<p class="rf-fin">Fini le ${jourMois(pv.fin)}</p>${ex}`;
}
export function bindRythme(root, d, onChange = () => {}) {
  const upd = () => { const p = $('#rfPrev', root); if (p) p.innerHTML = previewHTML(d); onChange(d); };
  $$('.rf-day', root).forEach(b => b.addEventListener('click', () => { haptic(); Sound.ui('tick'); const j = +b.dataset.j; d.jours = d.jours.includes(j) ? d.jours.filter(x => x !== j) : d.jours.concat(j).sort(); b.setAttribute('aria-pressed', d.jours.includes(j)); upd(); }));
  $$('.rf-min', root).forEach(b => b.addEventListener('click', () => { haptic(); Sound.ui('tick'); d.minutes = +b.dataset.m; $$('.rf-min', root).forEach(x => x.setAttribute('aria-checked', x === b)); upd(); }));
  const inp = $('#rfDate', root); if (!inp) return;
  inp.addEventListener('click', () => { try { inp.showPicker(); } catch (e) {} });
  inp.addEventListener('change', () => { d.examen = inp.value || null; d.avecDate = !!d.examen; $('#rfDateT', root).textContent = dateTxt(d); upd(); });
}
export const draftOut = d => ({ jours: d.jours, minutes: d.minutes, examen: d.avecDate && d.examen && d.examen >= iso(today()) ? d.examen : null });

/* ---------- feuille (bas de l'écran) ---------- */
export function openSheet(html, bind) {
  const ov = $('#sheetOv'), sh = $('#bsheet');
  sh.innerHTML = `<div class="bs-grab" aria-hidden="true"></div><div class="bs-xw"><button type="button" class="bs-x" data-close aria-label="Fermer">${CROIX}</button></div>${html}`; sh.scrollTop = 0;
  rangeBandeau(); ov.hidden = false; sh.scrollTop = 0;   // une feuille cachée garde l'ancien défilement : on la remonte une fois visible (Gérard)
  requestAnimationFrame(() => { sh.scrollTop = 0; ov.classList.add('on'); });
  const close = () => { ov.classList.remove('on'); setTimeout(() => { if (!ov.classList.contains('on')) ov.hidden = true; }, 320); };
  ov.onclick = e => { if (e.target === ov) close(); };
  $$('[data-close]', sh).forEach(b => b.addEventListener('click', close));
  sh.classList.remove('defile'); sh.onscroll = () => sh.classList.toggle('defile', sh.scrollTop > 10);   // le haut de la feuille reste net sous la croix
  if (bind) bind(sh, close);
  return close;
}
export function openAdapt(after) {
  const d = draftFrom(getPlan());
  openSheet(`${tete('Mon rythme')}${rythmeHTML(d, { sansDate: but() === 'niveau' })}
    <button class="btn" id="rfApply">Enregistrer</button><button class="lien rouge" id="rfDel">Supprimer mon planning</button>`, (sh, close) => {
    bindRythme(sh, d, () => { $('#rfApply', sh).disabled = !d.jours.length; });
    $('#rfApply', sh).addEventListener('click', () => { haptic('ok'); Sound.ui('ok'); adaptPlan(draftOut(d)); close(); after && after(); });
    $('#rfDel', sh).addEventListener('click', () => { if ($('#rfDel', sh).dataset.sure) { deletePlan(); close(); after && after(); return; } $('#rfDel', sh).dataset.sure = '1'; $('#rfDel', sh).textContent = 'Toucher encore pour confirmer'; });
  });
}

/* ce qui est commencé le dit, avec ce qu'il en reste (Mireille : « Commencer, 33 min : ma minute est perdue ? ») */
const commence = id => { const r = refDe(id), P = (store.get('pratiques', {}) || {})[id[0] === 'e' ? 'e-' + r : r]; if (isDone(id)) return null;
  if (id[0] === 'c') { const st = courseState(r), pt = partieDe(id), k = pt ? coupe(course(r)) : 0; return st.done || !(pt === 2 ? st.scene > k : st.scene > 0) ? null : pt || !st.reste ? { mot: 'Commencé', min: 0 } : { mot: resteTxt(st.reste), min: st.reste / 60000 }; }
  return P && P.rep && P.rep.length ? { mot: `reste ${P.n - P.rep.length}`, min: 0 } : null; };
/* une pratique faite sous le niveau : elle est à refaire */
const ratee = id => { const b = id[0] === 'x' && exoBest(refDe(id)); return !!b && b.score < NIVEAU; };
/* ---------- une activité : son dessin, son nom, et une seule chose à droite ---------- */
function rowHTML(id, muet = false) {
  const m = meta(id), ok = isDone(id), rate = ratee(id), pt = id[0] === 'c' ? partieDe(id) : 0;
  const nom = m.titre.replace(/^(Pratique|Bilan) : /, ''), deja = commence(id), mot = deja ? deja.mot : m.kind === 'cours' ? (pt === 2 ? 'La suite' : 'Vidéo') : m.kind === 'bilan' ? 'Bilan' : /^Pratique/.test(m.titre) ? 'Pratique' : `${m.min} min`;   // à droite, le même mot que sur la route : la vidéo, puis la pratique, puis le bilan
  return `<li><button class="rang ${rate ? 'refaire' : ok ? 'ok' : ''}" data-item="${id}"><i class="rg-i" aria-hidden="true">${ico(m.kind === 'exo' && /^Pratique/.test(m.titre) ? 'pratique' : m.kind)}</i><b>${esc(nom)}</b>${rate ? (muet === true ? '' : '<span class="fort">À refaire</span>') : ok ? `<span class="rg-ok" aria-label="Fait">${COCHE}</span>` : `<span>${mot}</span>`}${CHEV}</button></li>`;
}
document.addEventListener('click', e => { const b = e.target.closest('[data-item]'); if (b) launch(b.dataset.item); });

/* ---------- écran Planning ---------- */
let daySel = null, glisse = null;
const REGLE = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M4 7h9M19 7h1M4 17h1M11 17h9"/><circle cx="16" cy="7" r="2.4"/><circle cx="8" cy="17" r="2.4"/></svg>';
export function renderPlanning(neuf = false) {
  if (neuf === true) daySel = null;   // on l'ouvre : c'est aujourd'hui, pas le dernier jour qu'on avait lu (Mireille a lancé le cours 10 en croyant commencer sa journée)
  const host = $('#plBody'), outil = $('#plRegle'); if (!host) return;
  const p = getPlan(); outil.hidden = !p; outil.innerHTML = REGLE; $('#s-planning').classList.toggle('neuf', !p);
  if (!p) {
    const d = draftFrom(null);
    host.innerHTML = `<h1 class="titre">Mon planning</h1>${rythmeHTML(d, { sansDate: but() === 'niveau' })}<button class="btn" id="plCreate">Créer mon planning</button>`;
    bindRythme(host, d, () => { $('#plCreate').disabled = !d.jours.length; });
    $('#plCreate').addEventListener('click', () => { haptic('ok'); Sound.ui('ok'); createPlan(draftOut(d)); daySel = null; renderPlanning(); $('#s-planning').scrollTop = 0; });
    try { document.dispatchEvent(new CustomEvent('pb:planning')); } catch (e) {}
    return;
  }
  const t = today(), tIso = iso(t), i = todayInfo(), fin = lastDay(p), exD = p.examen ? fromIso(p.examen) : null;
  // la bande des jours : du premier jour en retard (ou d'aujourd'hui) à la dernière séance
  const j0 = (p.sessions || []).filter(s => s.d < tIso && s.items.some(id => !isDone(id))).map(s => s.d).sort()[0] || tIso;
  const n = Math.min(120, Math.max(7, diffD(fromIso(j0), fin && fin > t ? fin : t) + 1)), jours = Array.from({ length: n }, (_, k) => addD(fromIso(j0), k));
  if (!daySel || !jours.some(d => iso(d) === daySel)) daySel = tIso;
  const etatJ = d => { const s = sessionOf(p, d); return !s ? '' : s.items.every(id => isDone(id) && !ratee(id)) ? 'fait' : iso(d) < tIso && !s.items.every(isDone) ? 'tard' : 'prevu'; };
  const sel = fromIso(daySel), ss = sessionOf(p, sel), reste = ss ? ss.items.filter(id => !isDone(id)) : [], mins = Math.round(reste.reduce((a, id) => a + ((commence(id) || {}).min || minOf(id)), 0)), auj = daySel === tIso, rates = ss ? ss.items.filter(ratee) : [];
  const DIT = { fait: 'fait', tard: 'en retard', prevu: 'prévu', '': 'repos' };
  const tout = ss && ss.items.length && ss.items.every(ratee);   // tout est à refaire : c'est le titre qui le dit, une fois
  host.innerHTML = `${fin ? `<p class="sur"><span class="vo">Mon planning. </span>Planning · fini le ${jourMois(fin)}${exD && diffD(t, exD) >= 0 ? ` · examen le ${jourMois(exD)}` : ''}</p>` : ''}
    <div class="bande" id="plBande" role="group" aria-label="Mes jours">${jours.map(d => { const k = iso(d), e = etatJ(d); return `<button class="wk-day ${e}${k === daySel ? ' sel' : ''}" data-day="${k}" aria-pressed="${k === daySel}" aria-label="${relJour(d)}, ${DIT[e]}"><span>${JL[wd(d)]}</span><b class="num">${d.getDate()}</b><i>${e === 'fait' ? COCHE : e === 'tard' ? '!' : ''}</i></button>`; }).join('')}</div>
    <div class="pl-jour"><h1 class="titre">${tout ? (auj ? 'À refaire aujourd’hui' : `${relJour(sel)}, à refaire`) : relJour(sel)}</h1>${mins ? `<span class="num">${mins} min</span>` : ''}</div>
    ${ss ? `<ul class="rangs">${ss.items.map(x => rowHTML(x, tout)).join('')}</ul>` : '<p class="note">Repos.</p>'}
    ${reste.length ? (auj ? `<button class="btn" data-seance>${reste.length < ss.items.length || commence(reste[0]) ? 'Continuer' : 'Commencer'}</button>` : daySel > tIso ? `<button class="btn" data-avance="${daySel}">Prendre de l’avance</button>` : '') : auj && rates.length ? `<button class="btn" data-refaire>Refaire la pratique</button>` : ''}
    ${i.late.length ? `<button class="${reste.length && daySel >= tIso ? 'lien' : 'btn'}" data-replacer>Replacer ${i.late.length > 1 ? `mes ${i.late.length} activités` : 'mon activité'} en retard</button>` : ''}
    ${exD && fin && fin > exD ? '<button class="lien rouge" data-adapt>Tu finis après ton examen : changer</button>' : ''}`;
  const bande = $('#plBande'), s = $('.sel', bande); if (glisse === null) bande.scrollLeft = s ? Math.max(0, s.offsetLeft - 20) : 0; else bande.scrollLeft = glisse; glisse = null;
  $$('[data-day]', host).forEach(b => b.addEventListener('click', () => { haptic(); Sound.ui('tick'); daySel = b.dataset.day; glisse = bande.scrollLeft; renderPlanning(); }));
  $$('[data-avance]', host).forEach(b => b.addEventListener('click', () => launch(reste[0])));
  $$('[data-refaire]', host).forEach(b => b.addEventListener('click', () => launch(rates[0])));
  $$('[data-seance]', host).forEach(b => b.addEventListener('click', () => launch(reste[0])));
  $$('[data-replacer]', host).forEach(b => b.addEventListener('click', () => { haptic('ok'); Sound.ui('ok'); adaptPlan({}); daySel = null; renderPlanning(); }));
  $$('[data-adapt]', host).forEach(b => b.addEventListener('click', () => openAdapt(renderPlanning)));
  try { document.dispatchEvent(new CustomEvent('pb:planning')); } catch (e) {}
}

export function setupPlanning(o) {
  cfg = Object.assign(cfg, o);
  document.addEventListener('pb:actif', refreshBadge);
  document.addEventListener('pb:ecran', refreshBadge);
  $('#plRegle').addEventListener('click', () => { haptic(); Sound.ui('tap'); openAdapt(renderPlanning); });
  refreshBadge();
}
