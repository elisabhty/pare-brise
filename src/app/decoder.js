/* Décodeur : forme + couleur → famille et sens, dans un studio 3D. */
import { $, $$, esc, fr, haptic } from './util.js';
import { STUDIO } from './world.js';
import { sign, meta, FAM, K, triUp, ring, disc, square, octo, triDown, losange, endDisc, bars } from './signs.js';
import { Sound } from './sound.js';

const SHAPES = [['tri', 'Triangle'], ['cercle', 'Rond'], ['carre', 'Carré'], ['octo', 'Octogone'], ['triBas', 'Triangle inversé'], ['losange', 'Losange']];
const STYLES = [['rouge', 'Bord rouge'], ['bleu', 'Fond bleu'], ['jaune', 'Fond jaune'], ['barre', 'Barré']];
const DEC = {
  'tri-rouge': { f: 'danger', t: 'Il te prévient d’un danger, environ 150 m avant hors agglomération, 50 m en ville.', ex: ['A14', 'A1a', 'AB1'] },
  'tri-jaune': { f: 'temporaire', t: 'Danger temporaire, souvent des travaux. Il prime sur la signalisation permanente.', ex: ['AK5', 'AK14'] },
  'cercle-rouge': { f: 'interdiction', t: 'Ce qui est dessiné à l’intérieur est interdit.', ex: ['B14', 'B1', 'B6a1'] },
  'cercle-bleu': { f: 'obligation', t: 'Ce qui est dessiné est obligatoire.', ex: ['B211', 'B21a1', 'B22a'] },
  'cercle-barre': { f: 'fin', t: 'Fin d’une interdiction (bandes noires) ou d’une obligation (barre rouge sur bleu).', ex: ['B33', 'B31', 'B40'] },
  'carre-bleu': { f: 'indication', t: 'Il te renseigne. Quelques-uns annoncent aussi une règle : une autoroute, une voie réservée.', ex: ['C12', 'C20a', 'C118'] },
  'carre-jaune': { f: 'temporaire', t: 'Indication temporaire, par exemple une déviation pendant des travaux.', ex: [] },
  'carre-rouge': { f: 'localisation', n: 'Entrée de ville', t: 'Rectangle blanc bordé de rouge avec un nom de ville : tu entres en agglomération.', ex: ['EB10'] },
  'carre-barre': { f: 'localisation', n: 'Sortie de ville', t: 'Rectangle blanc bordé de noir, le nom barré de rouge : tu quittes l’agglomération.', ex: ['EB20'] },
  'octo-rouge': { f: 'priorite', n: 'Stop', t: 'Forme réservée au stop : arrêt obligatoire, puis tu cèdes le passage.', ex: ['AB4'] },
  'triBas-rouge': { f: 'priorite', n: 'Cédez le passage', t: 'Tu laisses passer les autres. Tu ne t’arrêtes que si quelqu’un arrive.', ex: ['AB3a'] },
  'losange-jaune': { f: 'priorite', n: 'Route prioritaire', t: 'Aux intersections, les autres te cèdent le passage.', ex: ['AB6'] },
  'losange-barre': { f: 'fin', n: 'Fin de priorité', t: 'Ta route n’est plus prioritaire. Les règles normales reprennent.', ex: ['AB7'] }
};
const NOPE = {
  octo: 'L’octogone est toujours rouge : c’est le stop, et lui seul.',
  triBas: 'Le triangle pointe en bas n’existe qu’en blanc bordé de rouge : cédez le passage.',
  losange: 'Un panneau en losange est toujours jaune : route prioritaire, ou barré quand elle s’arrête. Un losange blanc sur un carré bleu, c’est une voie réservée.',
  tri: 'Un triangle pointe en haut annonce un danger : bord rouge, ou fond jaune s’il est temporaire.',
  cercle: 'Un rond interdit (bord rouge), oblige (fond bleu) ou met fin à une règle (barré).',
  carre: 'Un carré ou un rectangle bleu indique, un fond jaune signale du temporaire.'
};

export const Decoder = {
  shape: 'tri', style: 'rouge', onUse: () => {},
  init(onUse) {
    this.onUse = onUse || (() => {});
    const mini = { tri: triUp(), cercle: ring(), carre: square(), octo: octo(), triBas: triDown(), losange: losange() };
    const sw = { rouge: ring(), bleu: disc(), jaune: `<circle cx="50" cy="50" r="46" fill="${K.y}"/>`, barre: endDisc() + bars() };
    $('#decShapes').innerHTML = SHAPES.map(([k, n]) => `<button data-shape="${k}" aria-pressed="false" aria-label="${n}"><svg viewBox="0 0 100 100">${mini[k]}</svg></button>`).join('');
    $('#decStyles').innerHTML = STYLES.map(([k, n]) => `<button data-style="${k}" aria-pressed="false" aria-label="${n}"><svg viewBox="0 0 100 100">${sw[k]}</svg></button>`).join('');
    $$('#decShapes button').forEach(b => b.addEventListener('click', () => { haptic(); Sound.ui('tap'); this.shape = b.dataset.shape; this.onUse(); this.paint(); }));
    $$('#decStyles button').forEach(b => b.addEventListener('click', () => { haptic(); Sound.ui('tap'); this.style = b.dataset.style; this.onUse(); this.paint(); }));
    this.paint(true);
  },
  paint(silent) {
    $$('#decShapes button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.shape === this.shape)));
    $$('#decStyles button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.style === this.style)));
    const r = DEC[this.shape + '-' + this.style];
    // un panneau qui n'existe pas n'est jamais montré comme un vrai : il est pâle, barré d'une croix
    STUDIO.setSign(`GEN:${this.shape}:${this.style}${r ? '' : ':non'}`);
    if (!silent) Sound.ui(r ? 'rise' : 'ko');
    const F = r && FAM[r.f];
    $('#decRes').innerHTML = `<h1 class="titre"${r ? ` style="color:${F.t}"` : ''}>${r ? esc(r.n || F.n) : 'N’existe pas'}</h1><p>${fr(r ? r.t : NOPE[this.shape])}</p>`;
    $('#decEx').innerHTML = r ? r.ex.map(id => `<span role="img" aria-label="${esc(meta(id).n)}">${sign(id)}</span>`).join('') : '';
  }
};
