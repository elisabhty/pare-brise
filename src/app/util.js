export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const wait = ms => new Promise(r => setTimeout(r, ms));
export const fmt = ms => { const s = Math.max(0, Math.round(ms / 1000)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
export const shuffle = a => { const b = a.slice(); for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };
/* l'ordre d'affichage des choix d'une question : une permutation des index d'origine, tirée une fois par question.
   L'écran affiche choix[ordre[position]] avec la lettre de la position, mais garde l'index d'origine (data-k) :
   bonnes réponses, correction et historique continuent de parler les index du contenu, jamais ceux de l'écran. */
export const ordreChoix = (n, rnd = Math.random) => { const o = Array.from({ length: n }, (_, k) => k); for (let i = o.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [o[i], o[j]] = [o[j], o[i]]; } return o; };
export const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
/* typographie française : espace insécable avant ? ! : ; et après « (le « ? » ne part plus seul à la ligne) ;
   un nombre reste collé à ses milliers et à son unité (« 2 000 », « 50 m » ne se coupent plus en fin de ligne) ;
   le terme officiel entre guillemets (« à froid », « Se déporter », « Mes points permis ») s'affiche en gras, d'un seul tenant */
export const fr = t => esc(t).replace(/ ([?!:;»])/g, '\u00a0$1').replace(/« /g, '«\u00a0')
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

/* l'élève a demandé moins d'animations (réglages de l'iPhone) */
export const calme = () => { try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } };

/* Taille du texte choisie dans les réglages de l'iPhone (Dynamic Type) : 17 px par défaut. Toute l'app suit, jusqu'à 130 %,
   là où les écrans restent entiers. Relue au retour dans l'app. */
export function texteSysteme() {
  const lire = () => { try { const s = document.createElement('span'); s.style.cssText = 'font:-apple-system-body;position:absolute;visibility:hidden'; document.body.appendChild(s); const px = parseFloat(getComputedStyle(s).fontSize), ios = CSS.supports('font', '-apple-system-body'); s.remove(); const k = ios && px ? Math.min(1.3, Math.max(0.94, px / 17)) : 1; document.documentElement.style.webkitTextSizeAdjust = Math.round(k * 100) + '%'; document.documentElement.classList.toggle('grand', k > 1.12); } catch (e) {} };
  lire(); document.addEventListener('visibilitychange', () => { if (!document.hidden) lire(); });
}

export function haptic(kind) {
  try {
    const H = window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.Haptics;
    if (!H) return;
    if (kind === 'ok') H.notification({ type: 'SUCCESS' });
    else if (kind === 'ko') H.notification({ type: 'ERROR' });
    else H.impact({ style: kind === 'heavy' ? 'HEAVY' : 'LIGHT' });
  } catch (e) {}
}
