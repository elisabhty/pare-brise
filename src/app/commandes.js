/* Les commandes de la voiture, au doigt : le volant qu'on tourne vraiment, les pédales qui restent là où on laisse le pied, le levier.
   Le pouce gauche fait le pied gauche, le pouce droit le pied droit. L'accélérateur, lui, remonte dès qu'on le lâche.
   Pour se garer, une seule grande pédale : on la tient, la voiture roule au pas ; on la lâche, elle s'arrête (Plot dose les pieds).
   Un doigt fantôme montre le geste attendu, sur la bonne commande ; les autres s'endorment (Elisa, 25 décembre 2026 : « on comprend pas trop ce qu'on doit faire »).
   Ce fichier ne sait rien des leçons : il lit et il montre. C : { vol, emb, frein, gaz, roule }, de 0 (relâché) à 1 (au plancher). */
import { $, $$, haptic, calme, appui } from './util.js';
import { surface, touche } from './vibre.js';

const TOUR = 220;   // du milieu à la butée : un peu plus d'un demi-tour, un seul rond de pouce (Nour en faisait trois)
const VOLANT = '<svg viewBox="0 0 160 160" aria-hidden="true"><circle cx="80" cy="80" r="67" fill="none" stroke="currentColor" stroke-width="17"/><path d="M80 92v52M60 77 16 66M100 77l44-11" stroke="currentColor" stroke-width="13" stroke-linecap="round" fill="none"/><circle cx="80" cy="80" r="21" fill="currentColor"/><path d="M69.5 13.9A67 67 0 0 1 90.5 13.9" stroke="#FF9A3D" stroke-width="17" fill="none"/></svg>';
const NOMS = { emb: 'Embrayage', frein: 'Frein', gaz: 'Accélérer' };
const ped = k => `<div class="pi-ped ${k}" data-p="${k}" role="slider" tabindex="0" aria-label="${NOMS[k]}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"><div class="pi-rail"><u hidden></u><i></i></div><span aria-hidden="true">${NOMS[k]}</span></div>`;
/* la grille d'une boîte manuelle, telle qu'elle est gravée sur le pommeau */
const PLACES = { 1: [0, 0], 3: [1, 0], 5: [2, 0], N: [1, 1], 2: [0, 2], 4: [1, 2], R: [2, 2] };
const NOM_R = { P: 'P, stationnement', R: 'R, marche arrière', N: 'N, point mort', D: 'D, marche avant', 1: 'Première', 2: 'Deuxième', 3: 'Troisième', 4: 'Quatrième', 5: 'Cinquième' };
const btn = (r, cls = '', st = '') => `<button type="button" role="radio" class="pi-r ${cls}" data-r="${r}" aria-checked="false" aria-label="${NOM_R[r]}"${st ? ` style="${st}"` : ''}>${r}</button>`;
const levier = l => (l === 'grille' ? `<div class="pi-gr" role="radiogroup" aria-label="Levier de vitesses"><svg viewBox="0 0 120 120" preserveAspectRatio="none" aria-hidden="true"><path d="M20 20v80M60 20v80M100 20v80M20 60h80" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round"/></svg>${Object.entries(PLACES).map(([r, [c, l2]]) => btn(r, '', `grid-area:${l2 + 1}/${c + 1}`)).join('')}</div>` : `<div class="pi-lev" role="radiogroup" aria-label="Levier de vitesses">${l.map(r => btn(r)).join('')}</div>`);
const FAM = '<button type="button" class="pi-fam" aria-pressed="false" aria-label="Frein à main"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="6"/><path d="M12 9v3.6M12 15.2h.01M4.4 6.4a9.4 9.4 0 0 0 0 11.2M19.6 6.4a9.4 9.4 0 0 1 0 11.2"/></svg></button>';

const VA = '<button type="button" class="pi-va"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20V5M5.5 11.5 12 5l6.5 6.5"/></svg><b></b><small>Maintiens</small></button>';

/* conf : { volant, roule, pedales: ['emb', …], levier: ['P', …] | 'grille' | null, fam } ; sur : ce que la leçon veut savoir ({ passe(r), fam(on), touche(k) }) */
export function commandes(el, conf, sur) {
  el.innerHTML = `${conf.volant ? `<div class="pi-vol" role="slider" tabindex="0" aria-label="Volant" aria-valuemin="-100" aria-valuemax="100" aria-valuenow="0"><div class="pi-roue">${VOLANT}</div><svg class="pi-but" viewBox="0 0 160 160" aria-hidden="true" hidden><path fill="none" stroke="#FF9A3D" stroke-width="6" stroke-linecap="round"/><circle r="8" fill="#FF9A3D"/></svg></div>` : ''}${conf.volant && conf.levier ? levier(conf.levier) : ''}${conf.roule ? VA : `<div class="pi-peds">${conf.pedales.map(ped).join('')}</div>`}${!conf.volant && conf.levier ? `<div class="pi-dr">${conf.fam ? FAM : ''}${levier(conf.levier)}</div>` : ''}`;
  el.dataset.n = conf.pedales.length; el.classList.toggle('au-pas', !!conf.roule); el.classList.toggle('seulvol', !!conf.volant && !conf.roule && !conf.pedales.length); el.classList.toggle('sans', !conf.volant); el.classList.toggle('gril', conf.levier === 'grille');
  const C = { vol: 0, emb: 0, frein: 0, gaz: 0, tient: null, libre: true, volLibre: true, roule: false, seuls: null }, pris = [], P = {};
  const ecoute = (e, ev, f, o) => { e.addEventListener(ev, f, o); pris.push(() => e.removeEventListener(ev, f, o)); };
  let doigts = false; ecoute(el, 'touchstart', e => { if (!e.target.closest('button') && !(doigts && e.target.closest('.pi-ped,.pi-vol'))) e.preventDefault(); }, { passive: false });   // sur iPhone, l'interrupteur qui fait vibrer a besoin du toucher entier

  /* pendant une étape, une seule commande répond ; les autres disent doucement « pas encore » */
  const ferme = k => { if (!C.seuls || C.seuls.includes(k)) return false; sur.autre && sur.autre(k); return true; };

  /* ---------- les pédales ---------- */
  /* La pédale vient au doigt : on le pose n'importe où sur sa course, elle y va ; on la prend, elle suit ; on reste appuyé dessus, elle descend.
     On lève le doigt, elle reste là (l'accélérateur, lui, remonte). Un toucher bref : à fond, ou relâchée (Moussa posait le doigt sur la zone
     orange et attendait : rien ne se passait). glisse[k] : { v : où elle va, r : à quelle allure, par seconde } */
  const glisse = {}, tenues = new Set();   // tenues : les pédales sous un doigt, une ou deux à la fois
  $$('.pi-ped', el).forEach(d => {
    const k = d.dataset.p, rail = $('.pi-rail', d); let doigt = null, y0 = 0, bouge = 0, t0 = 0, ecart = 0, pris = false, attend = null; P[k] = d;   // attend : un doigt posé trop tôt, sur une pédale qui dort encore
    const pose = v => { C[k] = Math.max(0, Math.min(1, v)); if (k === 'frein' && C.frein > 0.06) C.gaz = 0; if (k === 'gaz' && C.gaz > 0.04) C.frein = 0; C.maj(); };   // un seul pied droit : sur le frein, il quitte l'accélérateur
    d._pose = pose; const valeur = y => { const r = rail.getBoundingClientRect(); return (y - r.top - 25) / Math.max(40, r.height - 50); };
    ecoute(d, 'pointerdown', e => {
      e.preventDefault(); try { d.setPointerCapture(e.pointerId); } catch (x) {} if (!C.libre) { sur.touche && sur.touche(k); return; } if (ferme(k)) { attend = { id: e.pointerId, y: e.clientY }; return; } prend(e.pointerId, e.clientY);
    });
    const prend = (id, y) => {
      attend = null; doigt = id; y0 = y; bouge = 0; t0 = performance.now(); const u = valeur(y0), H = Math.max(40, rail.offsetHeight - 50); pris = Math.abs(u - C[k]) * H < 27; ecart = pris ? C[k] - u : 0; tenues.add(k); C.tient = k; d.classList.add('la');
      if (k === 'gaz') { if (pris) { ecart = 0.35 - u; pose(0.35); } else glisse.gaz = { v: Math.max(0.2, u), r: 3 }; }
      else if (!pris) glisse[k] = { v: u, r: k === 'emb' ? 2.4 : 3.4 }; else if (C[k] < 0.08) glisse[k] = { v: 1, r: 1.5, des: t0 + 260 };
      haptic(); sur.touche && sur.touche(k);
    };
    /* elle se réveille sous un doigt déjà là : elle le suit, sans qu'il ait à se lever (Awa freinait une seconde trop tôt : rien ne freinait, et rien ne le disait) */
    d._reveille = () => { if (attend) prend(attend.id, attend.y); };
    ecoute(d, 'pointermove', e => { if (attend && e.pointerId === attend.id) attend.y = e.clientY; if (e.pointerId !== doigt) return; bouge = Math.max(bouge, Math.abs(e.clientY - y0)); if (bouge <= 3) return; const v = Math.max(0, Math.min(1, valeur(e.clientY) + ecart)); if (pris) { delete glisse[k]; pose(v); } else if (glisse[k]) glisse[k].v = v; else pose(v); });
    const fin = e => {
      if (attend && e.pointerId === attend.id) attend = null; if (e.pointerId !== doigt) return; doigt = null; tenues.delete(k); C.tient = [...tenues].pop() || null; d.classList.remove('la'); const bref = bouge <= 6 && performance.now() - t0 < 350;
      if (k === 'gaz') { delete glisse.gaz; pose(0); } else if (bref && pris) { delete glisse[k]; pose(k === 'frein' && C.frein > 0.5 ? 0 : 1); haptic('heavy'); } else if (!bref && pris) delete glisse[k];
      sur.pose && sur.pose(k);
    };
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(n => ecoute(d, n, fin)); d._lache = () => { doigt = null; tenues.delete(k); delete glisse[k]; d.classList.remove('la'); };
    ecoute(d, 'keydown', e => { const q = { ArrowDown: 0.08, ArrowUp: -0.08, End: 1, Home: -1 }[e.key]; if (q === undefined || !C.libre) return; e.preventDefault(); sur.touche && sur.touche(k); pose(C[k] + q); });
  });
  /* à chaque image : les pédales qui vont vers le doigt avancent */
  C.tic = dt => { const t = performance.now(); for (const k in glisse) { const q = glisse[k]; if (q.des && t < q.des) continue; const e = q.v - C[k], pas = q.r * dt; if (Math.abs(e) <= pas) { P[k]._pose(q.v); if (!tenues.has(k) || !q.des) delete glisse[k]; } else P[k]._pose(C[k] + Math.sign(e) * pas); } };
  /* ---------- le volant ---------- */
  const vol = $('.pi-vol', el), roue = vol && $('.pi-roue', vol), but = vol && $('.pi-but', vol); let cran = 0;
  const tourne = v => { const a = Math.abs(v) < 0.06 ? 0 : v; /* un cran au milieu, qu'on sent et où l'on s'arrête */ C.vol = Math.max(-1, Math.min(1, C.vise !== undefined && C.vise !== null && Math.abs(a - C.vise) < 0.05 ? C.vise : a)); const n = Math.abs(C.vol) === 1 ? 2 : C.vol === 0 ? 1 : 0; if (n && n !== cran) haptic(n === 2 ? 'heavy' : undefined); cran = n; C.maj(); };
  if (vol) {
    let doigt = null, a0 = 0, v0 = 0; const angle = e => { const q = vol.getBoundingClientRect(); return Math.atan2(e.clientY - q.top - q.height / 2, e.clientX - q.left - q.width / 2); };
    ecoute(vol, 'pointerdown', e => { e.preventDefault(); if (!C.volLibre) { sur.touche && sur.touche('vol'); return; } if (ferme('vol')) return; try { vol.setPointerCapture(e.pointerId); } catch (x) {} doigt = e.pointerId; a0 = angle(e); v0 = C.vol; C.main = true; sur.touche && sur.touche('vol'); });
    ecoute(vol, 'pointermove', e => { if (e.pointerId !== doigt) return; const a = angle(e); let d = a - a0; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; a0 = a; v0 = Math.max(-1.08, Math.min(1.08, v0 + d * 180 / Math.PI / TOUR)); tourne(v0); });
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(n => ecoute(vol, n, () => { doigt = null; C.main = false; })); vol._lache = () => { doigt = null; C.main = false; };
    ecoute(vol, 'keydown', e => { const q = { ArrowRight: 0.1, ArrowLeft: -0.1, Home: -2, End: 2 }[e.key]; if (q === undefined || !C.volLibre) return; e.preventDefault(); sur.touche && sur.touche('vol'); tourne(C.vol + q); });
  }
  /* ---------- le levier, le frein à main ---------- */
  $$('.pi-r', el).forEach(b => appui(b, () => { if (!C.libre) { sur.touche && sur.touche('lev'); return; } if (ferme('lev')) return; sur.passe(b.dataset.r); }, ecoute));
  const fam = $('.pi-fam', el); if (fam) appui(fam, () => { if (C.libre && !ferme('fam')) sur.fam(); }, ecoute);
  /* ---------- la grande pédale : on tient, elle roule ---------- */
  const va = $('.pi-va', el); if (va) {
    const on = v => { if (C.roule === v) return; C.roule = v; va.classList.toggle('la', v); if (v) { haptic(); sur.touche && sur.touche('va'); } };
    ecoute(va, 'pointerdown', e => { e.preventDefault(); if (!C.libre) { sur.touche && sur.touche('va'); return; } if (ferme('va')) return; if (va.disabled || va.dataset.arret) { sur.autre && sur.autre('arret'); return; } try { va.setPointerCapture(e.pointerId); } catch (x) {} on(true); });
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(n => ecoute(va, n, () => on(false))); ecoute(va, 'contextmenu', e => e.preventDefault());
    ecoute(va, 'keydown', e => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat && C.libre && !ferme('va') && !va.dataset.arret) { e.preventDefault(); on(true); } }); ecoute(va, 'keyup', () => on(false)); va._lache = () => on(false);
  }

  /* sur iPhone, dans le navigateur : la pédale, le volant et le levier se sentent sous le doigt */
  [...Object.values(P), vol].filter(Boolean).forEach(e => { const f = surface(e); if (f) { doigts = true; pris.push(f); } }); $$('button', el).forEach(touche);

  const vu = {};
  C.maj = () => {
    for (const k in P) { const v = Math.round(C[k] * 100); if (vu[k] === v) continue; vu[k] = v; P[k].style.setProperty('--p', C[k].toFixed(3)); P[k].setAttribute('aria-valuenow', v); }
    if (roue && vu.vol !== C.vol) { vu.vol = C.vol; roue.style.transform = `rotate(${(C.vol * TOUR).toFixed(1)}deg)`; vol.setAttribute('aria-valuenow', Math.round(C.vol * 100)); vol.setAttribute('aria-valuetext', C.vol === 0 ? 'droit' : `${Math.abs(C.vol) === 1 ? 'à fond ' : Math.round(Math.abs(C.vol) * 100) + ' % '}à ${C.vol > 0 ? 'droite' : 'gauche'}`); C.butVol(C.vise); }
  };
  /* là où le volant doit aller : un point orange sur la jante, et l'arc qui y mène */
  C.butVol = v => { C.vise = v; if (!but) return; const on = v !== null && v !== undefined && Math.abs(v - C.vol) > 0.02; but.toggleAttribute('hidden', !on); if (!on) return; const a = q => (q * TOUR - 90) * Math.PI / 180, r = 78, d0 = v - C.vol, de = v - Math.sign(d0) * Math.min(Math.abs(d0), 330 / TOUR), A = a(de), B = a(v), g = Math.abs(v - de) * TOUR > 180 ? 1 : 0, pt = q => `${(80 + r * Math.cos(q)).toFixed(1)} ${(80 + r * Math.sin(q)).toFixed(1)}`; $('path', but).setAttribute('d', `M${pt(A)}A${r} ${r} 0 ${g} ${v > C.vol ? 1 : 0} ${pt(B)}`); const c = $('circle', but), [x, y] = pt(B).split(' '); c.setAttribute('cx', x); c.setAttribute('cy', y); };
  /* la zone où poser le pied : [de, à], ou rien */
  C.zone = (k, z) => { for (const q in P) { const u = $('u', P[q]); u.hidden = q !== k || !z; if (q === k && z) { u.style.setProperty('--a', z[0]); u.style.setProperty('--b', z[1]); } } };
  C.rapport = r => { if (va) { const m = r === 'R' ? 'Recule' : r === 'D' || r === '1' ? 'Avance' : 'À l’arrêt'; va.dataset.sens = r === 'R' ? 'ar' : 'av'; if (m[0] === 'À') va.dataset.arret = 1; else delete va.dataset.arret; $('b', va).textContent = m; va.setAttribute('aria-label', m[0] === 'À' ? m : `${m} : maintiens appuyé`); } $$('.pi-r', el).forEach(b => b.setAttribute('aria-checked', String(b.dataset.r === String(r)))); };
  C.main2 = on => { if (fam) { fam.setAttribute('aria-pressed', String(!!on)); } };
  C.montre = k => { $$('.vise', el).forEach(e => e.classList.remove('vise')); const e = k === 'vol' ? vol : k === 'lev' ? null : k === 'fam' ? fam : k === 'va' ? va : P[k]; if (e) e.classList.add('vise'); if (k && k[0] === '=') { const b = $(`.pi-r[data-r="${k.slice(1)}"]`, el); if (b) b.classList.add('vise'); } };
  C.lache = () => { if (va) va._lache(); Object.values(P).forEach(d => d._lache()); if (vol) vol._lache(); C.tient = null; C.main = false; };
  C.tourne = v => { C.vol = v; C.maj(); };
  /* ce qui peut servir maintenant : le reste s'endort. null : tout est réveillé */
  const TOUT = () => [...Object.entries(P), ['vol', vol], ['fam', fam], ['va', va], ['lev', $('.pi-lev', el) || $('.pi-gr', el)]].filter(q => q[1]);
  C.actifs = L => { C.seuls = L; TOUT().forEach(([k, e]) => { const dort = !!L && !L.includes(k); e.classList.toggle('dort', dort); if (!dort && C.libre && e._reveille) e._reveille(); }); };
  /* le doigt fantôme : { k, a } une pédale à mener jusqu'à a ; { k: '=R' } un rapport ; { k: 'vol', v } le volant ; { k: 'va' } tenir ; { el } autre chose à toucher */
  const ecran = el.closest('.screen') || el, dg = document.createElement('i'); dg.className = 'pi-doigt'; dg.setAttribute('aria-hidden', 'true'); dg.innerHTML = '<b></b>'; dg.hidden = true; ecran.append(dg); let an = null;
  C.doigt = o => {
    if (an) { an.cancel(); an = null; } C.guide = o || null; dg.hidden = !o; if (!o) return; const B = ecran.getBoundingClientRect(), b = dg.firstChild, pose = (x, y) => { dg.style.left = (x - B.left).toFixed(1) + 'px'; dg.style.top = (y - B.top).toFixed(1) + 'px'; }, milieu = e => { const r = e.getBoundingClientRect(); pose(r.left + r.width / 2, r.top + r.height / 2); return r; };
    const T = (y, s, op, t) => ({ transform: `translateY(${y.toFixed(1)}px) scale(${s})`, opacity: op, offset: t }); let K, ms = 1700;
    const tape = [T(0, 1.4, 0, 0), T(0, 1.15, 1, 0.22), T(0, 0.82, 1, 0.36), T(0, 1.1, 1, 0.5), T(0, 1.3, 0, 0.68), T(0, 1.4, 0, 1)], tient = [T(0, 1.4, 0, 0), T(0, 0.86, 1, 0.2), T(0, 0.86, 1, 0.82), T(0, 1.35, 0, 1)];
    if (o.el) { milieu(o.el); K = tape; } else if (o.k[0] === '=') { const e = $(`.pi-r[data-r="${o.k.slice(1)}"]`, el); if (!e) { dg.hidden = true; return; } milieu(e); K = tape; } else if (o.k === 'fam') { milieu(fam); K = tape; } else if (o.k === 'va') { const r = milieu(va); pose(r.left + r.width * 0.8, r.top + r.height * 0.86); K = tient; ms = 2400; }   // dans le coin : le mot reste lisible
    else if (o.k === 'vol') {
      const r = milieu(vol).width * 0.42, d = Math.sign(o.v - C.vol) || 1, A = (g, s, op, t) => ({ transform: `rotate(${g}deg) translateY(${(-r).toFixed(1)}px) scale(${s})`, opacity: op, offset: t }); ms = 2300; K = [A(-68 * d, 1.4, 0, 0), A(-68 * d, 0.9, 1, 0.16), A(72 * d, 0.9, 1, 0.76), A(76 * d, 1.35, 0, 0.92), A(76 * d, 1.4, 0, 1)];
    } else {
      const rail = $('.pi-rail', P[o.k]), r = rail.getBoundingClientRect(), H = r.height - 50, y = v => 25 + v * H, a = o.a, de = C[o.k]; pose(r.left + r.width / 2, r.top);
      if (o.k === 'gaz') { const Y = y(0.5); K = [T(y(0), 1.4, 0, 0), T(y(0), 1, 1, 0.14), T(Y, 0.86, 1, 0.34), T(Y, 0.86, 1, 0.86), T(Y, 1.35, 0, 1)]; ms = 2600; }
      else if (a === 1 || (a === 0 && o.k === 'frein')) { K = tape.map(q => ({ ...q, transform: q.transform.replace('translateY(0.0px)', `translateY(${y(de).toFixed(1)}px)`) })); }
      else { K = [T(y(de), 1.4, 0, 0), T(y(de), 0.9, 1, 0.14), T(y(a), 0.9, 1, 0.8), T(y(a), 1.35, 0, 0.94), T(y(a), 1.4, 0, 1)]; ms = o.k === 'emb' ? 3000 : 2200; }
    }
    if (calme()) { const m = K.find(q => q.opacity === 1); b.style.transform = m.transform; b.style.opacity = 1; } else { b.style.transform = ''; b.style.opacity = ''; an = b.animate(K, { duration: ms, iterations: Infinity, easing: 'ease-in-out' }); }
  };
  /* c'est fait : une coche sur la commande */
  C.bravo = k => { const e = k === 'lev' || (k && k[0] === '=') ? $('.pi-r[aria-checked="true"]', el) : k === 'vol' ? vol : k === 'fam' ? fam : k === 'va' ? va : P[k]; if (!e) return; e.classList.remove('bravo'); void e.offsetWidth; e.classList.add('bravo'); setTimeout(() => e.classList.remove('bravo'), 900); };
  C.jette = () => { pris.forEach(f => f()); if (an) an.cancel(); dg.remove(); el.innerHTML = ''; };
  C.maj(); return C;
}
