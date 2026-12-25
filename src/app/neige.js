/* La première minute : deux panneaux sous la neige, qu'on lit à leur forme. Avant toute explication, l'élève réussit quelque chose de vrai :
   huit côtés, c'est un stop ; la pointe en haut, c'est un danger. On n'apprend pas les panneaux par cœur, on apprend à les lire.
   Une réponse fausse n'est pas jugée : la neige tombe de la même façon, et le panneau répond. */
import { $, $$, esc, fr, haptic, calme, wait } from './util.js';
import { SIM, Engine } from './world.js';
import { Sound } from './sound.js';

const VUES = [{ oeil: [26.8, 2.6, 1.7], vise: [32, 4.5, 1.32] }, { oeil: [44.8, 2.6, 1.7], vise: [50, 4.5, 1.32] }];
const PAGES = [
  { sur: 'Salut, moi c’est Plot', q: 'C’est quel panneau ?', choix: ['Un stop', 'Un sens interdit', 'Un passage piéton'], bonne: 0, oui: 'Oui. Huit côtés : un stop.', non: 'Huit côtés : c’est un stop.', suite: 'Suivant' },
  { sur: 'Encore un', q: 'Il annonce quoi ?', choix: ['Une obligation', 'Un danger'], bonne: 1, oui: 'Oui. Pointe en haut : danger.', non: 'Pointe en haut : c’est un danger.', suite: 'La suite' }
];
let neiges = [], cadre = null, actif = false;
export const neigePossible = () => !!(SIM && Engine.passager);
/* la scène : une route blanche, il neige doucement ; Plot est à côté de nous */
export function poseNeige() {
  actif = true; Engine.world('sim'); cadre = { oeil: VUES[0].oeil.slice(), vise: VUES[0].vise.slice(), fov: 34, large: 60 };
  SIM.load({ env: 'route', meteo: 'neige', kmh: 0, longueur: 900, depart: 0, graine: 9, camera: 'fixe', cadre }); SIM.lights({ croisement: false, position: false, route: false, brouillardAv: false, brouillardAr: false });
  neiges = [SIM.enneige(SIM.panneau('AB4', 32, 4.6, { taille: 1.3, mat: 0.9 }), 1), SIM.enneige(SIM.panneau('A1a', 50, 4.6, { taille: 1.35, mat: 0.9 }), 0.7)]; SIM.slow(1, 0);
  const P = Engine.passager(); P.net(); setTimeout(() => { if (actif) { P.arrive(); } }, 900);
}
export function quitteNeige() { if (!actif) return; actif = false; neiges = []; if (Engine.passager) Engine.passager().net(); }
/* une page : la question, ses réponses, puis ce que dit la forme */
export function pageNeige(c, k, suivante, dire) {
  const p = PAGES[k]; let fait = false; if (!k) c.style.minHeight = '';
  c.innerHTML = `<p class="sur">${esc(p.sur)}</p><h1 class="titre">${fr(p.q)}</h1><div class="xans ob-ans">${p.choix.map((t, i) => `<button class="xan" data-i="${i}"><i>${'ABC'[i]}</i><span>${esc(t)}</span></button>`).join('')}</div>`; if (!k) c.style.minHeight = c.offsetHeight + 'px';
  $$('.xan', c).forEach(b => b.addEventListener('click', async () => {
    if (fait) return; fait = true; const ok = +b.dataset.i === p.bonne, P = Engine.passager(); haptic(); Sound.init(); Sound.ui('tap');
    $$('.xan', c).forEach(x => { x.disabled = true; x.classList.add(+x.dataset.i === p.bonne ? 'good' : 'dim'); }); P.regarde(false);
    await wait(calme() ? 0 : 180); Sound.ui('neige'); await neiges[k].glisse(calme() ? 0 : 900); if (!c.isConnected || !actif) return; haptic('ok'); if (ok) Sound.gamme(k * 2 + 2); P.regarde(true); P.content(ok ? 'pouce' : 'montre');
    const t = $('.titre', c); t.innerHTML = fr(ok ? p.oui : p.non).replace(/^Oui\. /, 'Oui.<br>'); t.setAttribute('role', 'status'); if (dire) dire(t.textContent);
    // la planche garde sa hauteur : ni l'image ni Plot ne sautent
    $('.xans', c).outerHTML = `<button class="btn" id="obGo">${p.suite}</button>`; $('#obGo', c).addEventListener('click', async () => {
      haptic(); Sound.ui('tap'); if (k >= PAGES.length - 1) { suivante(); return; }
      // on roule jusqu'au panneau d'après ; sa question n'arrive qu'avec lui (Lina lisait « il annonce quoi ? » devant le stop)
      avance(k + 1); $('.sur', c).textContent = PAGES[k + 1].sur; c.classList.add('roule'); await wait(calme() ? 0 : 1550); c.classList.remove('roule'); if (actif && c.isConnected) suivante();
    }, { once: true });
  }));
}
/* la caméra avance jusqu'au panneau suivant, sans coupure */
function avance(k) {
  const a = { oeil: cadre.oeil.slice(), vise: cadre.vise.slice() }, b = VUES[k]; Sound.ui('whoosh');
  Engine.tween(calme() ? 1 : 2000, e => { for (const q of ['oeil', 'vise']) for (let i = 0; i < 3; i++) cadre[q][i] = a[q][i] + (b[q][i] - a[q][i]) * e; });
}
export const nPagesNeige = PAGES.length;
