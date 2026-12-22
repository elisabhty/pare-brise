/* Défi à un ami (réunion n° 2 des testeurs) : les mêmes 10 questions, envoyées dans un lien. Sans compte, sans serveur, sans chrono, sans rappel.
   Le lien porte tout : le score, le pseudo choisi dans l'app et les questions. Rien d'autre ne part, et c'est l'élève qui l'envoie. */
import { $, esc, haptic, store } from './util.js';
import { question } from './content.js';
import { Sound } from './sound.js';
import { toast } from './nav.js';
import { openSheet } from './planning.js';
import { code, decode } from './duel-core.js';
import { tete } from './nu.js';

export const N_DEFI = 10;
const SITE = 'https://elisabhty.github.io/pare-brise/';
const web = () => { try { return /^https?:$/.test(location.protocol) && !window.Capacitor; } catch (e) { return false; } };
export const lienDefi = d => (web() ? location.origin + location.pathname : SITE) + '#defi=' + code(d);
const moi = () => (store.get('profil', null) || {}).pseudo || '';
const nomDe = d => (d.de ? `@${d.de}` : 'Un ami');

/* ---------- recevoir ---------- */
export const defiRecu = () => { const d = store.get('defiRecu', null); return d && d.ids && d.ids.every(id => question(id)) ? d : null; };
export function lireLien(hash = location.hash) {
  if (!/^#defi=/.test(hash)) return false; let d = null; try { d = decode(decodeURIComponent(hash.slice(6)), id => !!question(id)); } catch (e) {}
  store.set('defiRecu', d ? Object.assign(d, { t: Date.now() }) : null); if (!d) store.set('defiKo', true); return true;
}
export function proposeDefi(jouer) {
  if (store.get('defiKo', false)) { store.set('defiKo', null); toast('Ce lien de défi ne fonctionne pas : demande à ton ami de le renvoyer'); return; }
  const d = defiRecu(); if (!d || d.vu) return; d.vu = true; store.set('defiRecu', d);
  openSheet(`${tete(`${esc(nomDe(d))} te défie`, `${d.total} questions, les mêmes que les siennes.`)}<button class="btn" id="dfGo" data-close>Relever le défi</button><button class="lien" data-close>Plus tard</button>`, sh => $('#dfGo', sh).addEventListener('click', () => { haptic(); Sound.ui('tap'); jouer(d); }));
}

/* ---------- le bilan : les deux scores, puis le lien ---------- */
export function bilanDefi(cfg, n, total) {
  const r = cfg.duel || {}, a = r.n !== undefined;
  return `${a ? `<p class="df-s"><b>${n > r.n ? 'Tu passes devant' : n === r.n ? 'Égalité' : `${esc(nomDe(r))} garde la tête`}</b><span class="num">${esc(nomDe(r))} : ${r.n} sur ${total}</span></p>` : ''}<button class="btn" id="dfEnvoi">${a ? 'Renvoyer mon score' : 'Envoyer le défi'}</button><p class="note">Dans le lien : les questions, ${moi() ? `ton pseudo (@${esc(moi())}) ` : ''}et ton score. Rien d’autre.</p>`;
}
export function lierBilan(root, cfg, n, total) {
  const b = $('#dfEnvoi', root); if (!b) return; if (cfg.duel && cfg.duel.n !== undefined) store.set('defiRecu', null);
  b.addEventListener('click', async () => {
    haptic(); Sound.ui('tap'); const url = lienDefi({ n, total, ids: cfg.ids, de: moi() }), text = `J’ai eu ${n} sur ${total} à ces questions du code de la route. À toi !`;
    try { if (navigator.share) { await navigator.share({ title: 'Défi Pare-Brise', text, url }); return; } } catch (e) { if (e && e.name === 'AbortError') return; }
    try { await navigator.clipboard.writeText(`${text} ${url}`); toast('Lien copié : colle-le dans un message'); } catch (e) { openSheet(`${tete('Copie ce lien')}<textarea class="df-l" readonly rows="4">${esc(url)}</textarea>`, sh => $('.df-l', sh).select()); }
  });
}
