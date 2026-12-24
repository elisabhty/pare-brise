/* Son génératif (Web Audio) : ambiances et effets, aucun fichier. */
import { store } from './util.js';

export const Sound = {
  ctx: null, master: null, on: store.get('sound', true), amb: null, ambKind: null, duckG: null, wantAmb: null,
  init() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    try {
      this.ctx = new AC();
      this.master = this.ctx.createGain(); this.master.gain.value = this.on ? 0.9 : 0; this.master.connect(this.ctx.destination);
      this.duckG = this.ctx.createGain(); this.duckG.connect(this.master);
      const len = this.ctx.sampleRate * 2;
      const b = this.ctx.createBuffer(1, len, this.ctx.sampleRate), d = b.getChannelData(0);
      let last = 0; for (let i = 0; i < len; i++) { const w = Math.random() * 2 - 1; last = (last + 0.02 * w) / 1.02; d[i] = last * 3.2; }
      this.brown = b;
      const wb = this.ctx.createBuffer(1, len, this.ctx.sampleRate), wd = wb.getChannelData(0); for (let i = 0; i < len; i++) wd[i] = Math.random() * 2 - 1;
      this.white = wb;
      if (this.wantAmb) { const k = this.wantAmb; this.ambKind = null; this.ambience(k); }
    } catch (e) { this.ctx = null; }
  },
  setOn(v) { this.on = v; store.set('sound', v); if (this.master) this.master.gain.setTargetAtTime(v ? 0.9 : 0, this.ctx.currentTime, 0.05); },
  tone(f, dur, type = 'sine', g = 0.08, slide = 0, delay = 0) {
    const c = this.ctx; if (!c) return; const t = c.currentTime + delay;
    const o = c.createOscillator(), a = c.createGain(); o.type = type; o.frequency.setValueAtTime(f, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(f * slide, t + dur);
    a.gain.setValueAtTime(0.0001, t); a.gain.exponentialRampToValueAtTime(g, t + 0.01); a.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(a).connect(this.master); o.start(t); o.stop(t + dur + 0.05);
  },
  noise(dur, f0, f1, g = 0.08, q = 1.2) {
    const c = this.ctx; if (!c) return; const t = c.currentTime;
    const s = c.createBufferSource(); s.buffer = this.white;
    const bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = q; bp.frequency.setValueAtTime(f0, t); bp.frequency.exponentialRampToValueAtTime(f1, t + dur);
    const a = c.createGain(); a.gain.setValueAtTime(0.0001, t); a.gain.exponentialRampToValueAtTime(g, t + dur * 0.3); a.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(bp).connect(a).connect(this.master); s.start(t); s.stop(t + dur + 0.05);
  },
  /* une gamme qui monte : étoiles, bonnes réponses d'affilée */
  note(i) { if (!this.ctx) return; const f = [523, 659, 784, 988, 1175, 1319][Math.min(5, Math.max(0, i))]; this.tone(f, 0.22, 'triangle', 0.07); this.tone(f * 2, 0.16, 'sine', 0.03, 0, 0.03); },
  /* l'air du résultat : une note par bonne réponse, sur cinq notes qui vont toujours ensemble (do, ré, mi, sol, la), en montant */
  gamme(i) { if (!this.ctx) return; const f = [523, 587, 659, 784, 880, 1047, 1175, 1319, 1568, 1760][[0, 1, 2, 3, 4, 3, 4, 5, 6, 5, 6, 7, 8, 7, 8, 9][Math.min(15, i)]]; this.tone(f, 0.26, 'triangle', 0.055); this.tone(f * 2, 0.18, 'sine', 0.018, 0, 0.02); },
  ui(k) {
    if (!this.ctx) return;
    switch (k) {
      case 'tap': this.tone(1400, 0.045, 'sine', 0.04); break;
      case 'ok': this.tone(660, 0.16, 'triangle', 0.08); this.tone(990, 0.3, 'triangle', 0.07, 0, 0.09); break;
      // faux : un frein doux, pas un buzzer
      case 'ko': case 'frein': this.noise(0.42, 900, 260, 0.045, 1.1); this.tone(150, 0.3, 'sine', 0.05, 0.62); break;
      // valider : la ceinture se boucle, deux clics secs
      case 'ceinture': this.tone(1800, 0.014, 'square', 0.03); this.tone(900, 0.02, 'square', 0.035, 1, 0.045); this.noise(0.05, 3200, 1400, 0.02, 2); break;
      case 'rise': this.tone(240, 0.55, 'sine', 0.045, 2.3); this.noise(0.5, 400, 2400, 0.02, 2); break;
      case 'neon': this.noise(1.2, 300, 5000, 0.025, 6); this.tone(110, 1.1, 'sine', 0.03, 1.5); break;
      case 'sit': this.tone(70, 0.35, 'sine', 0.16, 0.6); this.noise(0.25, 200, 120, 0.05, 1); break;
      case 'whoosh': this.noise(0.7, 2500, 300, 0.06, 1.5); break;
      case 'tick': this.tone(1700, 0.03, 'square', 0.018); break;
      case 'pass': this.noise(0.45, 1800, 400, 0.05, 2); break;
      case 'pair': this.tone(880, 0.1, 'triangle', 0.05); break;
      case 'brake': this.noise(0.9, 2600, 1500, 0.05, 9); this.noise(0.5, 700, 300, 0.04, 1); break;
      // le moteur cale : un hoquet, puis plus rien
      case 'cale': this.tone(62, 0.16, 'sawtooth', 0.09, 0.6); this.tone(48, 0.22, 'sine', 0.14, 0.5, 0.12); this.noise(0.16, 420, 120, 0.05, 1); break;
      case 'demarreur': for (let i = 0; i < 4; i++) this.tone(96 + i * 6, 0.09, 'sawtooth', 0.035, 1.12, i * 0.1); break;
      case 'levier': this.tone(420, 0.03, 'square', 0.03, 0.7); this.noise(0.05, 1500, 600, 0.03, 1.5); break;
      // un paquet de neige qui tombe : un froissement, puis un coup sourd
      case 'neige': this.noise(0.5, 2400, 700, 0.03, 0.8); setTimeout(() => { this.tone(88, 0.22, 'sine', 0.13, 0.6); this.noise(0.18, 500, 180, 0.05, 0.9); }, 620); break;
      case 'crash': this.noise(0.7, 900, 90, 0.22, 0.8); this.tone(60, 0.5, 'sine', 0.2, 0.5); this.noise(1.2, 4000, 2500, 0.05, 3); break;
      case 'horn': [0, 0.38].forEach(d => { this.tone(392, 0.32, 'square', 0.04, 1, d); this.tone(494, 0.32, 'square', 0.035, 1, d); }); break;
      case 'siren': for (let i = 0; i < 4; i++) { this.tone(435, 0.36, 'triangle', 0.05, 1, i * 0.75); this.tone(580, 0.36, 'triangle', 0.05, 1, i * 0.75 + 0.37); } break;
      case 'blink': [0, 0.4, 0.8].forEach(d => { this.tone(2100, 0.025, 'square', 0.02, 1, d); this.tone(1500, 0.025, 'square', 0.02, 1, d + 0.2); }); break;
    }
  },
  ambience(kind) {
    this.wantAmb = kind;
    if (!this.ctx || this.ambKind === kind) return;
    const c = this.ctx;
    if (this.amb) { const old = this.amb; old.g.gain.setTargetAtTime(0.0001, c.currentTime, 0.3); setTimeout(() => old.nodes.forEach(n => { try { n.stop(); } catch (e) {} }), 1500); this.amb = null; }
    this.ambKind = kind;
    if (!kind) return;
    const g = c.createGain(); g.gain.value = 0.0001; g.connect(this.duckG);
    const nodes = [];
    const src = c.createBufferSource(); src.buffer = this.brown; src.loop = true;
    const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = kind === 'salle' ? 260 : 500;
    src.connect(lp).connect(g); src.start(); nodes.push(src);
    let osc, olp = null;
    if (kind === 'route') {
      osc = c.createOscillator(); osc.type = 'sawtooth'; osc.frequency.value = 32;
      olp = c.createBiquadFilter(); olp.type = 'lowpass'; olp.frequency.value = 180;
      const og = c.createGain(); og.gain.value = 0.05; osc.connect(olp).connect(og).connect(g); osc.start(); nodes.push(osc);
    } else {
      osc = c.createOscillator(); osc.type = 'sine'; osc.frequency.value = 55; const og = c.createGain(); og.gain.value = 0.012; osc.connect(og).connect(g); osc.start(); nodes.push(osc);
    }
    g.gain.setTargetAtTime(kind === 'salle' ? 0.16 : 0.0001, c.currentTime, 0.8);
    this.amb = { g, lp, osc, olp, nodes, kind };
  },
  speed(kmh) {
    const a = this.amb; if (!a || a.kind !== 'route' || !this.ctx) return;
    const c = this.ctx, k = Math.min(1, kmh / 130);
    a.g.gain.setTargetAtTime(kmh < 1 ? 0.0001 : 0.07 + k * 0.2, c.currentTime, 0.25);
    a.lp.frequency.setTargetAtTime(300 + k * 1400, c.currentTime, 0.25);
    a.osc.frequency.setTargetAtTime(28 + k * 70, c.currentTime, 0.2);
    a.olp.frequency.setTargetAtTime(140 + k * 500, c.currentTime, 0.2);
  },
  /* le moteur de la piste : sa note descend quand l'embrayage mord, monte quand on accélère. C'est à l'oreille qu'on trouve le point de patinage. */
  moteur(on) {
    const c = this.ctx; if (this.mot) { const m = this.mot; this.mot = null; m.g.gain.setTargetAtTime(0.0001, c.currentTime, 0.12); setTimeout(() => m.n.forEach(o => { try { o.stop(); } catch (e) {} }), 700); }
    if (!on || !c) return; const g = c.createGain(), lp = c.createBiquadFilter(), n = []; g.gain.value = 0.0001; lp.type = 'lowpass'; lp.frequency.value = 240; lp.Q.value = 1.2; lp.connect(g).connect(this.duckG);
    const f = [[1, 'sawtooth', 0.5], [2, 'triangle', 0.6], [0.5, 'sine', 0.5]].map(([k, t, v]) => { const o = c.createOscillator(), a = c.createGain(); o.type = t; o.frequency.value = 28 * k; a.gain.value = v; o.connect(a).connect(lp); o.start(); n.push(o); return [o, k]; }); this.mot = { g, lp, f, n };
  },
  regime(tours, charge) { const m = this.mot, c = this.ctx; if (!m || !c) return; const t = c.currentTime, f = Math.max(12, tours / 30); m.f.forEach(([o, k]) => o.frequency.setTargetAtTime(f * k, t, 0.05)); m.lp.frequency.setTargetAtTime(170 + tours * 0.11 + charge * 420, t, 0.08); m.g.gain.setTargetAtTime(tours < 100 ? 0.0001 : 0.05 + charge * 0.05 + tours / 60000, t, 0.08); },
  duck(v) { if (this.duckG && this.ctx) this.duckG.gain.setTargetAtTime(v ? 0.45 : 1, this.ctx.currentTime, 0.15); }
};
document.addEventListener('pointerdown', () => Sound.init(), { capture: true });
