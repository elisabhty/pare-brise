/* Voix : plugin natif (@capacitor-community/text-to-speech) > Web Speech > sous-titres minutés.
   Pour une voix studio : remplacer say() par la lecture d'un MP3 par phrase (même promesse). */
import { store, wait } from './util.js';
import { base } from './rythme.js';

export const Voice = {
  /* « pose » : la voix prend son temps. À la vitesse d'origine du téléphone, on n'avait pas le temps de comprendre (Elisa, 24 décembre 2026).
     « rate » : le réglage de l'élève, par-dessus (1×, 0,75×…). */
  on: store.get('voice', true), rate: 1, pose: 0.88, v: null, pos: -1,
  get vite() { return this.rate * this.pose; },
  /* la voix de ce téléphone va-t-elle plus ou moins vite que prévu ? Mesuré phrase après phrase : l'image reste calée dessus */
  cal: Math.max(0.6, Math.min(1.6, +store.get('voixCal', 1) || 1)),
  regle(dit, prevu) { if (!(dit > 600 && prevu > 600)) return; const k = this.cal * Math.max(0.6, Math.min(1.6, dit / prevu)); this.cal = Math.max(0.6, Math.min(1.6, this.cal * 0.65 + k * 0.35)); store.set('voixCal', +this.cal.toFixed(3)); },
  init() {
    const ss = window.speechSynthesis; if (!ss) return;
    const pick = () => { const vs = ss.getVoices().filter(v => /^fr/i.test(v.lang)); this.v = vs.find(v => /fr[-_]FR/i.test(v.lang) && /(Amélie|Audrey|Aurélie|Thomas|Google|Premium|Enhanced|Natural)/i.test(v.name)) || vs.find(v => /fr[-_]FR/i.test(v.lang)) || vs[0] || null; };
    pick(); try { ss.addEventListener('voiceschanged', pick); } catch (e) { ss.onvoiceschanged = pick; }
  },
  native() { const C = window.Capacitor; return C && C.isNativePlatform && C.isNativePlatform() && C.Plugins && C.Plugins.TextToSpeech ? C.Plugins.TextToSpeech : null; },
  unlock() { try { if (this.native() || !window.speechSynthesis) return; const u = new SpeechSynthesisUtterance(' '); u.volume = 0; window.speechSynthesis.speak(u); } catch (e) {} },
  stop() { try { const n = this.native(); if (n) n.stop(); } catch (e) {} try { if (window.speechSynthesis) window.speechSynthesis.cancel(); } catch (e) {} },
  setOn(v) { this.on = v; store.set('voice', v); if (!v) this.stop(); else this.unlock(); try { document.dispatchEvent(new CustomEvent('pb:voix')); } catch (e) {} },
  say(text) {
    return new Promise(res => {
      this.pos = -1; if (!this.on) return res('off');
      const n = this.native();
      if (n) { n.speak({ text, lang: 'fr-FR', rate: this.vite, pitch: 1, volume: 1, category: 'playback' }).then(() => res('end'), () => res('err')); return; }
      const ss = window.speechSynthesis; if (!ss || typeof SpeechSynthesisUtterance === 'undefined') return res('none');
      try { const u = new SpeechSynthesisUtterance(text); u.lang = 'fr-FR'; u.rate = this.vite; if (this.v) u.voice = this.v; u.onend = () => res('end'); u.onerror = () => res('err'); u.onboundary = e => { if (e.charIndex >= 0) this.pos = e.charIndex; }; ss.speak(u); } catch (e) { res('err'); }
    });
  }
};
Voice.init();
export const words = t => t.trim().split(/\s+/).length;
/* l'allure de la voix, avec ce téléphone et ce réglage : la scène prend la même, l'image dit donc toujours la même chose que la voix */
export const allureVoix = () => Voice.vite / (Voice.on ? Voice.cal : 1);
export const estimate = t => base(t) / allureVoix();
/* Lire une question à voix haute : le jour J, au casque, la question et les réponses sont lues avant les 20 secondes. Rend la main quand
   c'est dit ; voix coupée, après le temps qu'il faut pour lire. « demande » : l'élève a touché « Écouter », même voix coupée. */
let lecture = 0;
export const taire = () => { lecture++; Voice.stop(); };
export async function lire(texte, demande = false) {
  const tok = ++lecture; Voice.stop(); if (!texte) return true;
  const est = estimate(texte), t0 = performance.now(), dit = Voice.on || demande, avant = Voice.on;
  if (dit) { Voice.on = true; const p = Voice.say(texte); Voice.on = avant; await Promise.race([p, wait(est * 2 + 1500)]); }
  const reste = est * (dit ? 0.45 : 0.6) - (performance.now() - t0);
  if (tok === lecture && reste > 0) await wait(reste);
  return tok === lecture;
}
/* une question et ses réponses, telles qu'on les lit : « A : … B : … » (les panneaux ne se lisent pas) */
export const questionLue = (q, choix, contexte = '') => [contexte, q].concat((choix || []).map((c, i) => `${'ABCD'[i]} : ${c}`)).filter(Boolean).map(t => /[.!?:;,…]$/.test(t.trim()) ? t.trim() : t.trim() + '.').join(' ');
export const splitSentences = t => (t.match(/[^.!?…]+[.!?…]+|[^.!?…]+$/g) || [t]).map(s => s.trim()).filter(Boolean);
/* Lit une phrase ; si la voix ne joue pas, attend la durée estimée (les sous-titres font le travail). */
export async function sayTimed(text, isLive = () => true) {
  const est = estimate(text), ts = performance.now();
  const r = await Promise.race([Voice.say(text), wait(est * 2 + 1500)]);
  const el = performance.now() - ts; if (r === 'end' && isLive() && el > est * 0.45) Voice.regle(el, est);
  if (isLive() && el < est * 0.45) await wait(est - el);
}
