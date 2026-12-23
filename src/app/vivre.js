/* ============================================================================================================
   LE COURS SE CONDUIT (décembre 2026). Elisa : « On comprend rien de ce que l'on fait, moi je veux de l'innovation. »
   Avant, un cours se regardait. Maintenant, chaque idée commence par un geste de l'élève, avant toute explication :
     vitesse : le bord du tableau de bord est l'accélérateur ; on glisse le point orange, la voiture accélère pour de vrai
     trouve  : la route défile, on touche le bon panneau quand il arrive
     frein   : une vraie pédale ; ce qui compte, c'est la vitesse au passage du panneau
   Il essaie, la route répond, la règle tient en une phrase, et il se corrige avec le même geste. Ce qui est raté revient à la fin,
   jusqu'à ce que ce soit juste. Une seule caméra et une seule hauteur de planche pour tout le cours : rien ne bouge que la route.
   Les étapes sont dans content/vivre/<cours>.json.
   ============================================================================================================ */
import { $, $$, esc, fr, haptic, calme } from './util.js';
import { Engine, SIM } from './world.js';
import { sign, meta } from './signs.js';
import { Sound } from './sound.js';
import { lire, taire, Voice } from './voice.js';
import { trace, poseJauge, surBord } from './nu.js';

const MIN = 30, MAX = 130, PAS = 10, LANE = 1.75;
/* où tombe une vitesse sur le bord : on garde de la marge aux deux bouts, le pouce y tient */
const place = v => 0.1 + 0.8 * (v - MIN) / (MAX - MIN);
const borne = v => Math.max(MIN, Math.min(MAX, Math.round(v / PAS) * PAS));
const PEDALE = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="3" width="14" height="18" rx="4"/><path d="M9 7.5v9M12 7.5v9M15 7.5v9"/></svg>';

/* la planche d'une étape : où on en est, la situation, ce qu'on fait ; toujours la même hauteur */
const carte = (e, ou) => `<p class="sur num"><span class="vo">Étape </span>${ou}</p>
  <div class="xq"><p class="xq-ctx">${fr(e.ctx)}</p><b>${fr(e.q)}</b></div>
  <div class="vv-n" aria-hidden="true"><b class="num">${e.geste === 'trouve' ? '' : e.de ?? 50}</b><small>${e.geste === 'trouve' ? '' : 'km/h'}</small></div>
  <div class="xbtns"><button class="btn${e.geste === 'frein' ? ' vv-ped' : ''}" id="vGo"${e.geste === 'trouve' ? ' disabled' : ''}>${{ vitesse: 'C’est ma vitesse', trouve: 'Touche la route', frein: `${PEDALE}Freiner` }[e.geste]}</button></div>`;
const dit = (ok, mot, regle, marque) => `<div class="xver-l"><p class="xver ${ok ? 'ok' : 'ko'}">${marque(ok, !ok)}${mot}</p></div><div class="xexp"><p>${fr(regle)}</p></div>`;

export async function vivre(ex, X, K) {
  const W = X.W, E0 = ex.etapes, n = E0.length, se = $('#s-exo');
  const rep = X.reprise ? X.reprise.rep.slice() : [];   // [vrai du premier coup, …]
  se.classList.add('enq', 'vivre');
  // une seule hauteur pour tout le cours : la plus haute des planches, avant et après la réponse
  const H = Math.max(...E0.map(e => K.mesure(carte(e, `${n} sur ${n}`), 'xask xviv', dit(false, 'Trop vite', e.regle, K.marque))));
  let v = E0[0].de ?? 50, premier = true;
  X.n = n; X.faits = rep.length;
  const suivre = X.suivre, tag = suivre(() => K.etiquettes($('#xCard')));

  /* le décor : la voiture roule déjà quand l'image apparaît, à la vitesse où on l'a laissée */
  const scene = (e, v0) => K.ouvre(X, () => {
    const d = e.decor, o = K.stage(W, Object.assign({ kmh: 0, depart: 0, sansGarees: d.env !== 'ville', longueur: 2400 }, d, { camera: e.camera || 'plan' }), 0);
    W.slow(1, 0); W.player.v = v0 / 3.6; W.auto(v0, 14); X.speedo(false, null); return o;
  }, H);
  /* un panneau planté devant nous, à deux secondes de route : la réponse se voit dehors, pas seulement écrite */
  const plante = (id, env, s = 2.4) => W.panneau(id, W.player.s + Math.max(30, W.player.v * s), env === 'ville' ? 5.6 : env === 'autoroute' ? 7.4 : 4.4, { taille: 1.8 });

  const etape = async (e, ou, encore) => {
    X.loupe(null); K.efface(); const v0 = e.de ?? v, html = carte(e, ou); let c = X.card(html, 'xask xviv g-' + e.geste, H); cancelAnimationFrame(c._jr); c.classList.toggle('jaugee', e.geste === 'vitesse'); if (e.geste === 'vitesse') trace(c, place(borne(v0))); $('.vv-n b', c).textContent = e.geste === 'trouve' ? '' : v0;
    const st = scene(e, e.geste === 'trouve' ? e.decor.kmh || 40 : v0);
    lire(`${e.ctx} ${e.q}`);
    const juste = await GESTES[e.geste](e, c, st, v0, encore);
    X.faits++; return juste;
  };
  /* la correction prend la place de la question ; le bouton du bas dit la suite */
  const corrige = (c, e, ok, mot) => {
    $('.xq', c).innerHTML = dit(ok, mot, e.regle, K.marque); c.classList.add('fini'); $$('.xexp p', c).forEach(K.souligne);
    if (ok) { Sound.ui('ok'); haptic('ok'); } else { Sound.ui('ko'); haptic('ko'); } lire(ok ? e.regle : `${mot}. ${e.regle}`);
  };
  const attend = (c, mot = 'Continuer') => { const old = $('#vGo', c), b = old.cloneNode(false); b.className = 'btn'; b.disabled = false; b.textContent = mot; old.replaceWith(b); const t0 = performance.now(); return Promise.race([new Promise(r => b.addEventListener('click', () => { if (performance.now() - t0 < 300) return; haptic(); Sound.ui('tap'); taire(); r(); })), X.tick(() => false)]); };

  const GESTES = {
    /* ---------- la vitesse, au bout du doigt ---------- */
    async vitesse(e, c, st, v0) {
      let a = borne(v0), fini = false, touche = false; const num = $('.vv-n b', c), env = e.decor.env;
      c.insertAdjacentHTML('beforeend', `<div class="vv-arc"><div class="vv-g" aria-hidden="true">${Array.from({ length: (MAX - MIN) / PAS + 1 }, (_, k) => { const t = place(MIN + k * PAS); return `<i style="left:${(t * 100).toFixed(2)}%;--y:${surBord(t)}px"></i>`; }).join('')}</div>
        <input type="range" class="vv-r" min="${MIN}" max="${MAX}" step="${PAS}" value="${a}" aria-label="Ma vitesse" aria-valuetext="${a} km/h"></div>${premier ? '<div class="vv-main" aria-hidden="true"></div>' : ''}`);
      const z = $('.vv-arc', c), r = $('.vv-r', c), go = $('#vGo', c);
      // les mètres qu'il faut pour s'arrêter, dessinés sur la route (les deux calculs du cours 4 : fois 3, puis au carré) ; ils
      // raccourcissent sous le doigt quand on ralentit : on voit pourquoi la limite est là
      const arret = () => { const q = a / 10; return [Math.round(q * 3), Math.round(q * q)]; }; let H0 = [];
      const bande = () => { const [r1, s1] = arret(); H0.forEach(h => h.show(false)); H0 = K.aides(X, [{ type: 'bandes', reac: r1, frein: s1 - r1, ms: 900 }], st) || []; };
      const phrase = () => { const s1 = arret()[1]; return a === e.bon ? `${e.regle} Tu t’arrêtes en ${s1} mètres : ça passe.` : s1 > e.vue ? `À ${a}, il te faut ${s1} mètres pour t’arrêter. Tu n’en vois que ${e.vue}.` : `À ${a}, il te faut ${s1} mètres pour t’arrêter.`; };
      const pose = (x, doux) => { x = borne(x); if (doux) poseJauge(c, place(x)); else { cancelAnimationFrame(c._jr); c._j = place(x); trace(c, place(x)); } if (x === a) return; a = x; if (fini) { if (e.vue) { bande(); $('.xexp', c).innerHTML = `<p>${fr(phrase())}</p>`; if (a === e.bon) W.slow(1, 900); } else W.slow(1, 300); } num.textContent = a; r.value = a; r.setAttribute('aria-valuetext', `${a} km/h`); W.auto(a, 16); Sound.ui('tick'); haptic(); if (fini) go.disabled = a !== e.bon; if (fini && a === e.bon) go.textContent = 'Continuer'; };
      c.classList.add('jaugee'); trace(c, place(a)); c._j = place(a); num.textContent = a;
      // le panneau dont on parle reste là tant qu'on n'a pas répondu : en grand sur la vitre, et replanté sur la route dès qu'on l'a passé
      let bS = e.borne ? Math.max(...e.decor.signaux.map(q => q[1])) : 0; const suit = e.borne ? suivre(() => { if (!fini && W.player.s > bS - 4) { plante(e.borne, env, 2.8); bS = W.player.s + Math.max(30, W.player.v * 2.8); } }) : null;
      if (e.borne) X.loupe([e.borne]);
      const vers = ev => { const q = z.getBoundingClientRect(); pose(MIN + ((ev.clientX - q.left) / q.width - 0.1) / 0.8 * (MAX - MIN)); };
      const debut = ev => { if (ev.target === r) return; ev.preventDefault(); try { z.setPointerCapture(ev.pointerId); } catch (x) {} touche = true; const m = $('.vv-main', c); if (m) m.remove(); c.classList.add('tient'); vers(ev); };
      z.addEventListener('pointerdown', debut); z.addEventListener('pointermove', ev => { if (touche) vers(ev); });
      ['pointerup', 'pointercancel'].forEach(k => z.addEventListener(k, () => { touche = false; c.classList.remove('tient'); }));
      r.addEventListener('input', () => { const m = $('.vv-main', c); if (m) m.remove(); pose(+r.value); });
      await Promise.race([new Promise(res => go.addEventListener('click', res, { once: true })), X.tick(() => false)]);
      if (suit) suit(); premier = false; { const m = $('.vv-main', c); if (m) m.remove(); }
      const ok = a === e.bon, ec = a - e.bon; fini = true;
      // le bon panneau se pose sur le bord, à sa place : on voit l'écart
      const t = place(e.bon); c.insertAdjacentHTML('beforeend', `<div class="vv-c${ok ? ' ok' : ''}" style="left:${(t * 100).toFixed(2)}%;--y:${surBord(t)}px" aria-hidden="true">${sign('B14:' + e.bon)}</div>`);
      if (!e.sansSigne && !e.borne) plante('B14:' + e.bon, env);
      if (e.vue) { W.slow(0.04, 500); bande(); }
      corrige(c, e.vue ? Object.assign({}, e, { regle: phrase() }) : e, ok, ok ? 'Juste' : ec > 0 ? `Trop vite, de ${ec}` : `Tu peux aller à ${e.bon}`);
      if (ok) { v = a; await attend(c); return true; }
      // il se corrige avec le même geste : le bouton s'allume quand la voiture est à la bonne vitesse
      go.disabled = true; go.textContent = `Mets-toi à ${e.bon}`; c.classList.add('vise');
      await X.tick(() => a === e.bon); c.classList.remove('vise'); $('.xver', c).className = 'xver ok'; $('.xver', c).innerHTML = `${K.marque(true, false)}Voilà`; $('.vv-c', c).classList.add('ok'); Sound.ui('ok'); haptic('ok'); v = a; await attend(c); return false;
    },
    /* ---------- trouver le bon panneau pendant que la route défile ---------- */
    async trouve(e, c, st) {
      const L = e.decor.signaux, go = $('#vGo', c), v3 = $('#v-exo'); let juste = null, faux = 0, vus = null, fin = null;
      const ronds = L.map(([id], k) => { const b = document.createElement('button'); b.className = 'vv-t'; b.hidden = true; b.setAttribute('aria-label', (meta(id) || {}).n || 'Panneau'); b.addEventListener('click', ev => { ev.stopPropagation(); touche(k); }); $('#s-exo').appendChild(b); return b; });
      const touche = k => {
        if (fin) return; haptic(); const id = L[k][0];
        if (id === e.bon) { fin = true; juste = !faux; return; }
        faux++; Sound.ui('ko'); haptic('ko'); ronds[k].classList.add('non'); $('.xq-ctx', c).textContent = (e.sinon && e.sinon[id]) || 'Pas celui-là.';
      };
      const doigt = ev => { if (!X.live()) { v3.removeEventListener('pointerdown', doigt); return; } let k = -1, d = 70; ronds.forEach((b, i) => { if (b.hidden) return; const x = Math.hypot(+b.dataset.x - ev.clientX, +b.dataset.y - ev.clientY); if (x < d) { d = x; k = i; } }); if (k >= 0) touche(k); };
      v3.addEventListener('pointerdown', doigt);
      const off = suivre(() => { const app = $('#app').getBoundingClientRect(); st.signs.forEach((g, k) => { const d = L[k][1] - W.player.s, p = Engine.screenOf(g.userData.head || g, 0), la = p.vis && d > 4 && d < 74 && !fin; ronds[k].hidden = !la; if (la) { ronds[k].dataset.x = p.x; ronds[k].dataset.y = p.y; ronds[k].style.transform = `translate(${(p.x - app.left).toFixed(1)}px,${(p.y - app.top).toFixed(1)}px)`; } }); });
      const iB = L.findIndex(s => s[0] === e.bon), s1 = L[iB][1];
      try {
        // raté : la route recommence, et la voiture va moins vite
        for (let tour = 0; !fin; tour++) {
          await X.tick(() => fin || W.player.s > s1 + 6); if (fin) break;
          faux++; $('.xq-ctx', c).textContent = 'Il est passé ! On y retourne.'; Sound.ui('tick'); if (Engine.xfade) Engine.xfade(420); W.player.s = Math.max(0, s1 - 70 - tour * 6); W.auto(Math.max(18, (e.decor.kmh || 40) - 12 * (tour + 1)), 30);
        }
      } finally { off(); v3.removeEventListener('pointerdown', doigt); ronds.forEach(b => b.remove()); }
      W.slow(0.12, 500); $('.vv-n', c).innerHTML = `<span class="vv-s">${sign(e.bon)}</span>`; $('.vv-n', c).classList.add('on');
      corrige(c, e, juste, juste ? 'Juste' : 'C’est lui'); go.disabled = false; await attend(c); v = 50; return juste;
    },
    /* ---------- la pédale : ce qui compte, c'est la vitesse au panneau ---------- */
    async frein(e, c, st, v0) {
      let juste = null;
      for (let essai = 1; ; essai++) {
        const num = $('.vv-n b', c), off = suivre(() => { const k = Math.round(W.player.v * 3.6); if (num.isConnected && +num.textContent !== k) num.textContent = k; });
        X.hold($('#vGo', c), () => { haptic('heavy'); Sound.ui('brake'); W.auto(0, 5.2); }, () => W.auto(W.player.v * 3.6, 1));
        try { await X.tick(() => W.player.s + 2 >= e.S || (W.player.v < 0.4 && W.player.s > 32)); } finally { off(); }
        const k = Math.round(W.player.v * 3.6), la = W.player.s + 2 >= e.S, ok = la && k <= e.bon + 2 && k >= e.bon - 15;
        if (juste === null) juste = ok; num.textContent = ok ? Math.min(k, e.bon) : k;
        if (ok) { W.auto(e.bon, 3); v = e.bon; corrige(c, e, true, `${Math.min(k, e.bon)} au panneau`); await attend(c); return juste; }
        // trop vite, ou arrêté trop tôt : on le dit, et on recommence tout de suite, avec un repère au sol
        W.slow(0.05, 300); corrige(c, e, false, la && k > e.bon ? `${k} au panneau` : 'Freiné trop tôt'); await attend(c, 'Encore');
        const ou = $('.sur', c).innerHTML; if (Engine.xfade) Engine.xfade(460);
        c = X.card(carte(e, ''), 'xask xviv g-frein', H); c.classList.remove('jaugee'); $('.sur', c).innerHTML = ou; $('.xq-ctx', c).textContent = la && k > e.bon ? 'Freine dès la bande jaune.' : 'Un peu plus tard, cette fois.';
        W.slow(1, 0); W.player.s = 30; W.player.v = v0 / 3.6; W.auto(v0, 14);
        if (essai === 1) { const h = W.aide({ type: 'zone', S: e.S - 48, x: LANE, long: 12, large: 3, couleur: 'jaune', opacite: 0.85 }, st.actors); if (h) { h.show(true); if (h.pose) h.pose(1); } }
      }
    }
  };

  try {
    for (let i = rep.length; i < n; i++) { const ok = await etape(E0[i], `${i + 1} sur ${n}`); rep.push(!!ok); K.garder({ rep, n, t: Date.now() }); X.faits = i + 1; }
    // ce qui a été raté revient, sans rien dire de plus, jusqu'à ce que ce soit juste
    let file = rep.map((ok, i) => (ok ? -1 : i)).filter(i => i >= 0);
    for (let tour = 0; file.length && tour < 3; tour++) { const reste = []; for (let k = 0; k < file.length; k++) if (!(await etape(E0[file[k]], file.length > 1 ? `Encore une fois · ${k + 1} sur ${file.length}` : 'Encore une fois', true))) reste.push(file[k]); file = reste; }
  } finally { tag(); K.efface(); X.loupe(null); taire(); se.classList.remove('vivre', 'enq'); $$('.vv-t', se).forEach(b => b.remove()); }
  K.garder(null);
  return { rep, n, score: Math.round(rep.filter(Boolean).length / n * 100) };
}
