import { poseVibre } from './vibre.js';
export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const wait = ms => new Promise(r => setTimeout(r, ms));
export const fmt = ms => { const s = Math.max(0, Math.round(ms / 1000)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
export const shuffle = a => { const b = a.slice(); for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };
/* l'ordre d'affichage des choix d'une question : une permutation des index d'origine, tirée une fois par question.
   L'écran affiche choix[ordre[position]] avec la lettre de la position, mais garde l'index d'origine (data-k) :
   bonnes réponses, correction et historique continuent de parler les index du contenu, jamais ceux de l'écran. */
export const ordreChoix = (n, rnd = Math.random) => { const o = Array.from({ length: n }, (_, k) => k); for (let i = o.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [o[i], o[j]] = [o[j], o[i]]; } return o; };
/* ce qu'il reste d'une vidéo : en minutes, puis en secondes, de dix en dix (Lina : « reste 1 min, et elle finit trois secondes après »).
   La carte du cours et la vidéo écrivent le même chiffre (Mireille lisait 4 dans l'une, 5 sur l'autre) */
export const arrondi = ms => (ms >= 55000 ? Math.max(1, Math.round(ms / 60000)) * 60000 : Math.max(10, Math.ceil(ms / 10000) * 10) * 1000);
export const resteTxt = q => `reste ${q >= 60000 ? `${Math.round(q / 60000)} min` : `${Math.round(q / 1000)} s`}`;
export const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
/* typographie française : espace insécable avant ? ! : ; et après « (le « ? » ne part plus seul à la ligne) ;
   un nombre reste collé à ses milliers et à son unité (« 2 000 », « 50 m » ne se coupent plus en fin de ligne) ;
   le terme officiel entre guillemets (« à froid », « Se déporter », « Mes points permis ») s'affiche en gras, d'un seul tenant */
export const fr = t => esc(t).replace(/ ([?!:;»])/g, '\u00a0$1').replace(/« /g, '«\u00a0')
  .replace(/-(?=(?:toi|moi|le|la|les|lui|leur|y|en|tu|t|il|elle|on|ils|elles|nous|vous|ce|là|ci)(?![\wà-ÿ]))/g, '-\u2060')   // « serre-toi » ne se coupe pas
  .replace(/(\d) (?=\d{3}(?!\d))/g, '$1\u00a0')
  .replace(/(\d) (?=(?:m|km|mm|cm|s|h|min|€|ans?|mois|jours?|mètres?|kilomètres?|millimètres?|centimètres?|secondes?|minutes?|heures?|points?|euros?|grammes?|litres?|g|mg)(?![\wà-ÿ]))/g, '$1\u00a0')
  .replace(/«\u00a0([^«»<]{1,40}?)\u00a0»/g, (m, t) => `«\u00a0<b class="terme">${t.length <= 24 ? t.replace(/ /g, '\u00a0') : t}</b>\u00a0»`);

/* Stockage local. En natif, à remplacer par @capacitor/preferences (même interface get/set). */
export const store = (() => {
  let d = {};
  try { d = JSON.parse(localStorage.getItem('parebrise.v3') || '{}') || {}; } catch (e) { d = {}; }
  const save = () => { try { localStorage.setItem('parebrise.v3', JSON.stringify(d)); } catch (e) {} };
  return { get: (k, def) => (k in d ? d[k] : def), set: (k, v) => { d[k] = v; save(); } };
})();

/* « Vibrations » (réglage du profil) */
poseVibre(store.get('vibre', true) !== false);

/* « Plot discret » (réglage du profil) : pas de félicitations animées, des phrases neutres, un Plot en retrait */
export const discret = () => !!store.get('discret', false);
/* pour quoi l'élève est là : 'code' (premier passage), 'conduire' (il vient pour les leçons de conduite), 'rate', 'annule', 'niveau' (il a déjà le permis), 'etranger' */
export const but = () => (store.get('profil', null) || {}).but || 'code';
export const poseDiscret = () => document.documentElement.classList.toggle('discret', discret());

/* l'élève a demandé moins d'animations (réglages de l'iPhone) */
export const calme = () => { try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } };

/* Taille du texte choisie dans les réglages de l'iPhone (Dynamic Type) : 17 px par défaut. Toute l'app suit, jusqu'à 130 %,
   là où les écrans restent entiers. Relue au retour dans l'app. Sur une tablette, la colonne s'élargit et le texte grandit avec elle. */
/* « Lecture facile » grandit le texte d'un cran de plus (scripts/lecture-facile.mjs), par-dessus le réglage de l'iPhone : elle ne rapetisse jamais rien (Martine). */
export function tailleTexte() {
  try {
    const s = document.createElement('span'); s.style.cssText = 'font:-apple-system-body;position:absolute;visibility:hidden'; document.body.appendChild(s);
    const force = +window.__tailleTexte || 0, px = force || parseFloat(getComputedStyle(s).fontSize), ios = force || CSS.supports('font', '-apple-system-body'), lf = !!store.get('lf', false); s.remove();
    let k = ios && px ? Math.min(1.3, Math.max(0.94, px / 17)) : 1; const grand = lf || k > 1.12; if (lf) k = Math.max(1, k);
    const tab = matchMedia('(min-width:700px) and (min-height:800px) and (pointer:coarse)').matches ? 1.2 : 1, pc = Math.round(Math.min(1.45, k * tab) * 100) + '%';
    document.documentElement.style.webkitTextSizeAdjust = pc; document.documentElement.style.textSizeAdjust = pc;
    document.documentElement.classList.toggle('grand', grand);
  } catch (e) {}
}
export function texteSysteme() {
  tailleTexte(); document.addEventListener('visibilitychange', () => { if (!document.hidden) tailleTexte(); }); addEventListener('resize', tailleTexte);
}

/* les vibrations : vibre.js */
export { haptic } from './vibre.js';
/* le texte d'avant s'efface pendant que le nouveau arrive : jamais un trou, jamais un clignotement */
export function fantome(el) {
  if (fantome.non || !el || !el.innerHTML || calme() || getComputedStyle(el).visibility === 'hidden') return; const g = el.cloneNode(true); g.removeAttribute('id'); g.querySelectorAll('[id]').forEach(e => e.removeAttribute('id'));
  g.classList.add('fantome'); g.setAttribute('aria-hidden', 'true'); el.after(g); setTimeout(() => g.remove(), 280);
}
/* Un bouton qui répond aussi au deuxième doigt : sur iPhone, aucun « click » ne part quand un autre doigt est déjà posé (l'embrayage tenu
   à gauche, on passe la première à droite). Le geste compte au lever du doigt ; le « click » reste pour VoiceOver et le clavier. */
export const appui = (b, f, ecoute = (e, ev, g) => e.addEventListener(ev, g)) => {
  let id = null, fait = -1e9; ecoute(b, 'pointerdown', e => { id = e.pointerId; }); ecoute(b, 'pointercancel', () => { id = null; });
  ecoute(b, 'pointerup', e => { if (e.pointerId !== id) return; id = null; const r = b.getBoundingClientRect(); if (e.clientX < r.left - 14 || e.clientX > r.right + 14 || e.clientY < r.top - 14 || e.clientY > r.bottom + 14) return; fait = performance.now(); f(e); });
  ecoute(b, 'click', e => { if (performance.now() - fait > 600) f(e); });
};
