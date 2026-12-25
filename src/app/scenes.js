/* Registre des types de scènes d'un cours.
   Un cours (JSON) est une suite de scènes ; chaque scène a un "type" défini ici.
   Ajouter un type = ajouter une entrée : { enter(scene, ctx) } ou { question: true, enter }. */
import { $, esc, fr, fantome } from './util.js';
import { R, SIM, Engine, has3D } from './world.js';
import { sign } from './signs.js';
import { Labels } from './labels.js';
import { Sound } from './sound.js';
import { Illu } from './illu.js';
import { Carte } from './cartepanneau.js';
import { base, SOUFFLE } from './rythme.js';
import { heure, plusTard, attends } from './horloge.js';

export const ov = {
  clear() { fantome($('#ovt')); fantome($('#lower3')); $('#ovt').innerHTML = ''; $('#lower3').innerHTML = ''; Illu.clear(); $('#verdictBox').innerHTML = ''; $('#tapHint').hidden = true; Loupe.montre(null); if (SIM && SIM.poste) SIM.poste(false); },
  title(html) { $('#ovt').innerHTML = html; },
  lower(html) { $('#lower3').innerHTML = html; }
};
const lower3 = ({ eyebrow, titre, couleur, puce, q }) =>
  `${eyebrow ? `<div class="eyebrow rise">${fr(eyebrow)}</div>` : ''}<div class="d ${q ? 'q' : 'fam'} rise" style="--d:.1s${couleur ? ';color:' + couleur : ''}">${fr(titre)}</div>${puce ? `<span class="chip rise" style="--d:.25s">${fr(puce)}</span>` : ''}`;
const stats = list => `<div class="stats rise" style="--d:.35s">${list.map(([v, l]) => `<div><b class="num">${esc(v)}</b><span>${esc(l)}</span></div>`).join('')}</div>`;

/* La loupe : le feu ou le panneau dont la voix parle, en grand sous la carte ; au loin, sur un téléphone, il est trop petit pour se lire.
   « loupes » d'une mise en scène : [{ p, fin, feu: 'rouge'|'orange'|'vert'|'clignotant', fleche, velo, signe, texte }] */
const FEUX = { rouge: 'Rouge', orange: 'Orange', vert: 'Vert', clignotant: 'Orange clignotant', eteint: 'Éteint' };
export const Loupe = {
  cle: '',
  montre(q) {
    const el = $('#cLoupe'); if (!el) return; if (!this.ro && typeof ResizeObserver === 'function') { this.ro = new ResizeObserver(() => { if (!$('#ovt').innerHTML) poseLoupe($('#lower3')); }); this.ro.observe($('#lower3')); }   // le nom du panneau passe sur deux lignes : la loupe descend avec lui
    const cle = q ? JSON.stringify(q) : ''; if (cle === this.cle) return; this.cle = cle;
    if (!q) { el.classList.remove('on'); clearTimeout(this.t); this.t = setTimeout(() => { if (!this.cle) el.hidden = true; }, 300); return; }
    el.innerHTML = (q.feu ? `<span class="cl-feu"><span class="feu3 ${q.feu}"><i></i><i></i><i></i></span>${q.fleche || q.flecheO ? `<svg class="cl-fl${(q.fleche || q.flecheO) === 'g' ? ' g' : ''}${q.flecheO ? ' cl-o1' : ''}" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="11" fill="#0D1512"/><path d="M6 12h11M12.5 7l5 5-5 5" fill="none" stroke="${q.flecheO ? '#FFB020' : '#3BF08A'}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>` : ''}</span>${q.velo ? M12 : ''}` : '')
      + (q.dessin ? `<span class="cl-d">${DESSINS[q.dessin] || ''}</span>` : '')
      + (q.signe ? [].concat(q.signe).map(id => `<span class="cl-s">${sign(id)}</span>`).join('') : '') + `<em>${esc(q.texte || (q.feu ? FEUX[q.feu] : ''))}</em>`;
    el.classList.toggle('g', !!q.gauche); clearTimeout(this.t); el.hidden = false; requestAnimationFrame(() => el.classList.add('on'));
  },
  beat(stg, k, dur) { const F = (stg && stg.loupes || []).filter(q => dur && q.p % 1 && Math.floor(q.p) === k); F.forEach(q => plusTard(() => { if (Live.sc === stg && Live.k === k) this.montre(q); }, (q.p % 1) * dur)); const L = (stg && stg.loupes) || []; this.montre(L.filter(q => (q.p ?? 0) <= k && (q.fin === undefined || k < q.fin || k >= 999 && q.fin >= 90)).pop() || (k >= 999 ? L[L.length - 1] : null) || null); }
};
/* petits dessins de la loupe : ce que la route ne peut pas montrer d'assez près */
const NOTE = (x, y) => `<g fill="#1F5BFF"><ellipse cx="${x}" cy="${y + 11}" rx="4.4" ry="3.4" transform="rotate(-18 ${x} ${y + 11})"/><path d="M${x + 3} ${y + 11}V${y - 4}h2.4v15z"/></g>`;
export const DESSINS = {
  // le visage du chauffeur dans son rétroviseur : si tu le vois, il te voit
  chauffeur: '<svg viewBox="0 0 96 84" aria-hidden="true"><rect x="10" y="4" width="76" height="76" rx="18" fill="#20262F"/><rect x="16" y="10" width="64" height="64" rx="13" fill="#CFE3F5"/><path d="M22 74c2-15 13-22 26-22s24 7 26 22z" fill="#3A6DF0"/><rect x="42" y="46" width="12" height="12" rx="5" fill="#E0AE88"/><circle cx="48" cy="38" r="16" fill="#EFC19B"/><path d="M31 34c0-12 8-18 17-18s17 6 17 18c-6-4-12-5-17-5s-11 1-17 5z" fill="#1F5BFF"/><rect x="28" y="31" width="32" height="5" rx="2.5" fill="#1747C9"/><circle cx="42" cy="40" r="2.2" fill="#1B1714"/><circle cx="54" cy="40" r="2.2" fill="#1B1714"/><path d="M42 46.5c3.5 3.4 8.5 3.4 12 0" fill="none" stroke="#1B1714" stroke-width="2" stroke-linecap="round"/></svg>',
  // la sirène à deux tons : deux notes, deux feux
  sirene: `<svg viewBox="0 0 96 84" aria-hidden="true"><path d="M30 62V46a18 18 0 0 1 36 0v16z" fill="#1F5BFF"/><path d="M37 60V47a11 11 0 0 1 8-10.6" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".85"/><rect x="22" y="62" width="52" height="11" rx="4" fill="#20262F"/><g fill="none" stroke="#1F5BFF" stroke-width="4" stroke-linecap="round"><path class="cl-o1" d="M21 47c-3-6-3-12 0-18M75 47c3-6 3-12 0-18"/><path class="cl-o2" d="M12 52c-5-9-5-18 0-28M84 52c5-9 5-18 0-28"/></g>${NOTE(40, 8)}${NOTE(56, 2)}</svg>`,
  // l'ambulance privée : trois tons, donc trois notes
  sirene3: `<svg viewBox="0 0 96 84" aria-hidden="true"><path d="M30 64V50a18 18 0 0 1 36 0v14z" fill="#1F5BFF"/><path d="M37 62V51a11 11 0 0 1 8-10.6" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".85"/><rect x="22" y="64" width="52" height="11" rx="4" fill="#20262F"/><g fill="none" stroke="#1F5BFF" stroke-width="4" stroke-linecap="round"><path class="cl-o1" d="M21 51c-3-6-3-12 0-18M75 51c3-6 3-12 0-18"/><path class="cl-o2" d="M12 56c-5-9-5-18 0-28M84 56c5-9 5-18 0-28"/></g>${NOTE(30, 10)}${NOTE(47, 3)}${NOTE(64, 10)}</svg>`,
  // au volant : ce qui est interdit (barré de rouge), ce qui reste permis
  telephone: '<svg viewBox="0 0 96 84" aria-hidden="true"><path d="M34 74c-10-6-14-20-12-32l10-2v-20h32v26l8 4c4 10-2 20-8 24z" fill="#EFC19B"/><rect x="33" y="6" width="30" height="52" rx="7" fill="#20262F"/><rect x="37" y="12" width="22" height="38" rx="3" fill="#7DB5FF"/><path d="M24 44c4-3 9-3 12 0M24 53c4-3 9-3 12 0M25 62c4-3 9-3 12 0" fill="none" stroke="#C98F66" stroke-width="3" stroke-linecap="round"/><path d="M14 74 L82 10" stroke="#fff" stroke-width="11" stroke-linecap="round"/><path d="M14 74 L82 10" stroke="#FF3B30" stroke-width="7" stroke-linecap="round"/></svg>',
  ecouteurs: '<svg viewBox="0 0 96 84" aria-hidden="true"><path d="M20 48V40a28 28 0 0 1 56 0v8" fill="none" stroke="#20262F" stroke-width="7" stroke-linecap="round"/><rect x="13" y="42" width="17" height="28" rx="8" fill="#3A6DF0"/><rect x="66" y="42" width="17" height="28" rx="8" fill="#3A6DF0"/><path d="M14 76 L82 10" stroke="#fff" stroke-width="11" stroke-linecap="round"/><path d="M14 76 L82 10" stroke="#FF3B30" stroke-width="7" stroke-linecap="round"/></svg>',
  hautparleur: '<svg viewBox="0 0 96 84" aria-hidden="true"><path d="M20 32h14l20-16v52L34 52H20z" fill="#20262F" stroke="#20262F" stroke-width="5" stroke-linejoin="round"/><g fill="none" stroke="#1F5BFF" stroke-width="5" stroke-linecap="round"><path class="cl-o1" d="M64 31c5 6 5 16 0 22"/><path class="cl-o2" d="M74 23c9 11 9 27 0 38"/></g></svg>',
  verre: '<svg viewBox="0 0 96 84" aria-hidden="true"><path d="M30 10h36l-4 28q-14 14-28 0z" fill="#fff" stroke="#9AA3AF" stroke-width="3.4"/><path d="M33 26h30l-2 11q-13 12-26 0z" fill="#C2185B" opacity=".85"/><path d="M48 46v22M34 71h28" stroke="#9AA3AF" stroke-width="4" stroke-linecap="round"/><path d="M16 74 L80 10" stroke="#fff" stroke-width="11" stroke-linecap="round"/><path d="M16 74 L80 10" stroke="#FF3B30" stroke-width="7" stroke-linecap="round"/></svg>',
  salive: '<svg viewBox="0 0 96 84" aria-hidden="true"><circle cx="34" cy="42" r="27" fill="#EFC19B"/><circle cx="27" cy="34" r="3" fill="#1B1714"/><circle cx="45" cy="34" r="3" fill="#1B1714"/><ellipse cx="37" cy="53" rx="8" ry="6" fill="#7A2C2C"/><rect x="38" y="46" width="42" height="9" rx="4.5" transform="rotate(-10 38 50)" fill="#fff" stroke="#9AA3AF" stroke-width="2.4"/><rect x="70" y="36" width="20" height="17" rx="4" transform="rotate(-10 80 44)" fill="#3A6DF0"/></svg>',
  labo: '<svg viewBox="0 0 96 84" aria-hidden="true"><path d="M40 8h16M43 8v24L24 66q-4 10 7 10h34q11 0 7-10L53 32V8" fill="#EAF2FF" stroke="#20262F" stroke-width="4.4" stroke-linejoin="round" stroke-linecap="round"/><path d="M33 54h30l7 13q2 6-5 6H31q-7 0-5-6z" fill="#30B0C7"/><circle cx="44" cy="62" r="3" fill="#fff"/><circle cx="54" cy="58" r="2.2" fill="#fff"/></svg>',
  permis: '<svg viewBox="0 0 96 84" aria-hidden="true"><rect x="10" y="16" width="76" height="50" rx="9" fill="#F7BFD0" stroke="#D9809C" stroke-width="2.6"/><rect x="17" y="24" width="20" height="24" rx="4" fill="#fff"/><circle cx="27" cy="32" r="4.6" fill="#D9809C"/><path d="M19 46q8-11 16 0z" fill="#D9809C"/><path d="M44 28h34M44 38h26" stroke="#8C2A4A" stroke-width="5" stroke-linecap="round" opacity=".55"/><path d="M14 74 L82 10" stroke="#fff" stroke-width="11" stroke-linecap="round"/><path d="M14 74 L82 10" stroke="#FF3B30" stroke-width="7" stroke-linecap="round"/></svg>',
  // le feu d'un passage à niveau : un seul feu rouge, qui clignote
  pn: '<svg viewBox="0 0 96 84" aria-hidden="true"><rect x="45" y="50" width="6" height="34" fill="#C9D0DA"/><rect x="14" y="12" width="68" height="46" rx="14" fill="#1B212B"/><circle cx="48" cy="35" r="16" fill="#4A1512"/><circle class="cl-o1" cx="48" cy="35" r="16" fill="#FF3B30"/></svg>',
  // la voiture dans l'angle mort : le petit triangle orange du rétroviseur s'allume
  anglemort: '<svg viewBox="0 0 96 84" aria-hidden="true"><rect x="8" y="8" width="80" height="62" rx="20" fill="#20262F"/><rect x="14" y="14" width="68" height="50" rx="15" fill="#CFE3F5"/><path d="M14 50h68v-1a15 15 0 0 1-15 15H29a15 15 0 0 1-15-15z" fill="#6B7482"/><path d="M22 46q2-10 9-10h10q7 0 9 10z" fill="#E5484D"/><rect x="19" y="44" width="34" height="10" rx="4" fill="#E5484D"/><path class="cl-o1" d="M66 20l11 19H55z" fill="#FF9500"/><path d="M66 27v5M66 35.4v.2" stroke="#20262F" stroke-width="2.6" stroke-linecap="round"/></svg>',
  // les balais essuient, la vitre reste propre
  essuie: '<svg viewBox="0 0 96 84" aria-hidden="true"><path d="M14 66Q16 22 48 16q32 6 34 50z" fill="#CFE3F5" stroke="#20262F" stroke-width="5" stroke-linejoin="round"/><path d="M24 62A30 30 0 0 1 66 34" fill="none" stroke="#fff" stroke-width="13" opacity=".85"/><path d="M52 66L30 34M74 66L56 32" stroke="#20262F" stroke-width="4.4" stroke-linecap="round"/><g fill="#1F5BFF"><path d="M36 25q4 6 0 8q-4-2 0-8M72 44q4 6 0 8q-4-2 0-8M22 48q4 6 0 8q-4-2 0-8"/></g></svg>',
  // la photo : garder une trace quand l'autre refuse le constat
  photo: '<svg viewBox="0 0 96 84" aria-hidden="true"><path d="M12 26h17l6-10h26l6 10h17q6 0 6 6v34q0 6-6 6H12q-6 0-6-6V32q0-6 6-6z" fill="#20262F"/><circle cx="48" cy="48" r="17" fill="#CFE3F5"/><circle cx="48" cy="48" r="10" fill="#1F5BFF"/><circle cx="44" cy="44" r="3" fill="#fff"/><circle cx="78" cy="35" r="3" fill="#FFD60A"/></svg>',
  // les rétroviseurs : au milieu, sur le côté (vide, ou avec un deux-roues)
  retroint: '<svg viewBox="0 0 96 84" aria-hidden="true"><path d="M48 4v13" stroke="#20262F" stroke-width="7"/><rect x="4" y="16" width="88" height="46" rx="16" fill="#20262F"/><rect x="10" y="22" width="76" height="34" rx="11" fill="#CFE3F5"/><path d="M10 44h76v1a11 11 0 0 1-11 11H21a11 11 0 0 1-11-11z" fill="#6B7482"/><path d="M35 45q1-10 6-10h14q5 0 6 10z" fill="#3A6DF0"/><rect x="32" y="43" width="32" height="9" rx="3.5" fill="#3A6DF0"/><path d="M48 80v-10m-7 6l7-7 7 7" fill="none" stroke="#1F5BFF" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  retrovide: '<svg viewBox="0 0 96 84" aria-hidden="true"><rect x="8" y="8" width="80" height="62" rx="20" fill="#20262F"/><rect x="14" y="14" width="68" height="50" rx="15" fill="#CFE3F5"/><path d="M14 48h68v1a15 15 0 0 1-15 15H29a15 15 0 0 1-15-15z" fill="#6B7482"/><path d="M48 48L40 64M48 48L58 64" stroke="#fff" stroke-width="1.6" opacity=".7"/></svg>',
  retrovelo: '<svg viewBox="0 0 96 84" aria-hidden="true"><rect x="8" y="8" width="80" height="62" rx="20" fill="#20262F"/><rect x="14" y="14" width="68" height="50" rx="15" fill="#CFE3F5"/><path d="M14 48h68v1a15 15 0 0 1-15 15H29a15 15 0 0 1-15-15z" fill="#6B7482"/><path d="M48 48L40 64M48 48L58 64" stroke="#fff" stroke-width="1.6" opacity=".7"/><g fill="none" stroke="#20262F" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><circle cx="48" cy="55" r="6.4"/><path d="M48 55V42M41 40h14"/></g><path d="M42 42q0-13 6-13t6 13z" fill="#12A150"/><circle cx="48" cy="25" r="5.4" fill="#F4F6FA" stroke="#20262F" stroke-width="2"/></svg>',
  // tourner la tête, vu de dessus
  tete: '<svg viewBox="0 0 96 84" aria-hidden="true"><ellipse cx="48" cy="52" rx="33" ry="14" fill="#3A6DF0"/><circle cx="48" cy="44" r="17" fill="#3B2A20"/><path d="M34 34q-7 2-9 6 5 4 11 3z" fill="#EFC19B"/><path d="M58 14A36 36 0 0 0 16 30m1-13l-3 14 14-2" fill="none" stroke="#1F5BFF" stroke-width="5.4" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  comptetours: '<svg viewBox="0 0 96 84" aria-hidden="true"><path d="M12 66a38 38 0 1 1 72 0" fill="none" stroke="#D9DEE6" stroke-width="10" stroke-linecap="round"/><path d="M12 66a38 38 0 0 1 24-47" fill="none" stroke="#1E9E4A" stroke-width="10" stroke-linecap="round"/><path d="M84 66a38 38 0 0 0-6-29" fill="none" stroke="#E5262B" stroke-width="10" stroke-linecap="round"/><path d="M48 56L37 28" stroke="#20262F" stroke-width="5.4" stroke-linecap="round"/><circle cx="48" cy="56" r="7" fill="#20262F"/><path d="M78 80v-15m-6 6l6-7 6 7" fill="none" stroke="#1E9E4A" stroke-width="4.6" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  clim: '<svg viewBox="0 0 96 84" aria-hidden="true"><g stroke="#1F8FE0" stroke-width="5.4" stroke-linecap="round"><path d="M48 10v64M20 26l56 32M76 26L20 58"/><path d="M39 16l9 8 9-8M39 68l9-8 9 8M19 37l11-3-3-11M77 47l-11 3 3 11M77 37l-11-3 3-11M19 47l11 3-3 11" stroke-width="4" fill="none" stroke-linejoin="round"/></g></svg>',
  batterie: '<svg viewBox="0 0 96 84" aria-hidden="true"><rect x="10" y="26" width="68" height="36" rx="9" fill="#fff" stroke="#20262F" stroke-width="5"/><rect x="80" y="36" width="8" height="16" rx="3" fill="#20262F"/><rect class="cl-o1" x="17" y="33" width="44" height="22" rx="4" fill="#1E9E4A"/><path d="M50 16L36 45h11l-5 24 18-31H48z" fill="#FFB020" stroke="#fff" stroke-width="2.4" stroke-linejoin="round"/></svg>',
  casqueaudio: '<svg viewBox="0 0 96 84" aria-hidden="true"><circle cx="48" cy="46" r="24" fill="#EFC19B"/><path d="M24 44q0-26 24-26t24 26q-12-10-26-9-14 1-22 9z" fill="#3B2A20"/><path d="M20 48V42a28 28 0 0 1 56 0v6" fill="none" stroke="#20262F" stroke-width="6" stroke-linecap="round"/><rect x="13" y="42" width="14" height="23" rx="7" fill="#3A6DF0"/><rect x="69" y="42" width="14" height="23" rx="7" fill="#3A6DF0"/><circle cx="40" cy="49" r="2.4" fill="#1B1714"/><circle cx="56" cy="49" r="2.4" fill="#1B1714"/><path d="M42 58q6 4 12 0" stroke="#1B1714" stroke-width="2.4" fill="none" stroke-linecap="round"/></svg>',
  // le feu du tramway : des barres blanches, pour lui seul
  feutram: '<svg viewBox="0 0 96 84" aria-hidden="true"><rect x="30" y="4" width="36" height="76" rx="15" fill="#1B212B"/><circle cx="48" cy="22" r="11" fill="#2C3440"/><circle cx="48" cy="46" r="11" fill="#2C3440"/><path d="M48 14v16" stroke="#fff" stroke-width="5.4" stroke-linecap="round"/><circle cx="48" cy="46" r="3" fill="#5A6473"/><path d="M41 67h14" stroke="#5A6473" stroke-width="4" stroke-linecap="round"/></svg>',
  // ne pas entendre : l'oreille barrée, et le rétroviseur qui prend le relais
  regarder: '<svg viewBox="0 0 96 84" aria-hidden="true"><rect x="4" y="14" width="88" height="56" rx="17" fill="#20262F"/><rect x="10" y="20" width="76" height="44" rx="12" fill="#BFD9F2"/><path d="M10 52h76v1a11 11 0 0 1-11 11H21a11 11 0 0 1-11-11z" fill="#6B7482"/><rect x="33" y="33" width="30" height="24" rx="5" fill="#D4202A"/><rect x="37" y="37" width="22" height="9" rx="2.5" fill="#20262F"/><circle cx="39" cy="52" r="2.6" fill="#fff"/><circle cx="57" cy="52" r="2.6" fill="#fff"/><circle class="cl-o1" cx="38" cy="30" r="6" fill="#1F5BFF"/><circle class="cl-o2" cx="58" cy="30" r="6" fill="#1F5BFF"/></svg>'
};
/* sous certains feux : le petit triangle qui laisse passer les vélos au rouge, dans le sens de la flèche */
const M12 = '<svg class="cl-m12" viewBox="0 0 80 72" aria-hidden="true"><path d="M7 6 H73 L40 64 Z" fill="#fff" stroke="#D3112E" stroke-width="7.5" stroke-linejoin="round"/><g fill="none" stroke="#E0A400" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round"><circle cx="31" cy="27" r="5"/><circle cx="49" cy="27" r="5"/><path d="M31 27 L35 19 H43 L49 27 M35 19 L39 27 L43 19 M33 40 H46 M41.5 35.5 L46 40 L41.5 44.5"/></g></svg>';

/* Cadrage : une carte de texte (titre, liste, chiffres) couvre le haut de l'écran. Pour un décor, la caméra vise
   la bande libre entre la carte (toute dépliée) et les sous-titres : le sujet n'est jamais caché derrière le texte. */
/* le bas de la place de l'illustration : au-dessus d'un sous-titre de trois lignes (le sous-titre est ancré par le bas) */
/* l'illustration se pose juste au-dessus du tableau de bord */
function illuBottom(s, bottom) { return bottom - 8; }
const poseLoupe = o => { const l = $('#cLoupe'), h = $('#s-cours'); if (l && h && o && o.innerHTML) l.style.top = Math.round(o.getBoundingClientRect().bottom - h.getBoundingClientRect().top + 10) + 'px'; };
export const Frame = {
  on: false, cur: null, to: null, raf: 0,
  set(on) { this.on = !!on; this.cur = null; this.apply(); },
  // la bande suit la carte : tant que la liste est courte, le décor a plus de place ; elle glisse en douceur quand la carte grandit
  apply() {
    if (!has3D || !Engine.regionPx) return;
    // la leçon est finie : Plot, sur son plateau, au-dessus de la feuille
    if ($('#s-cours').classList.contains('finie')) { const v = $('#s-cours').getBoundingClientRect(), h = $('#endcard').offsetHeight; Engine.regionPx(v.top + 60, v.bottom - (h > 60 ? h : v.height * 0.38) - 14); return; }   // la hauteur, pas la place : la planche est encore en train de monter
    const s = $('#s-cours'), o = $('#ovt').innerHTML ? $('#ovt') : $('#lower3'), v = $('#v-cours'), dock = $('#s-cours .dock');
    if (!this.on || !o || !o.innerHTML || !s || s.classList.contains('explore')) {
      this.cur = null; cancelAnimationFrame(this.raf); const libre = s && s.classList.contains('explore');
      if (v && dock && Live.sc && SIM && Engine.current === 'sim' && !libre && !['cockpit', 'vue', 'lecture'].includes(SIM.camMode)) { const r = v.getBoundingClientRect(), t = o && o.innerHTML ? o.getBoundingClientRect().bottom - 34 : 0; Engine.regionPx(Math.max(r.top + 54, Math.min(t, r.top + r.height * 0.3)), dock.getBoundingClientRect().top - 4); } else if (v && dock && !libre) Engine.regionPx(v.getBoundingClientRect().top, dock.getBoundingClientRect().top - 4); else if (v) Engine.regionFromEl(v);
      poseLoupe(o);
      if (o && o.innerHTML && dock && s) { const bt = illuBottom(s, dock.getBoundingClientRect().top - 26); Illu.place(o.getBoundingClientRect().bottom + 8, bt); }
      return;
    }
    let bottom = (dock ? dock.getBoundingClientRect().top : innerHeight) - 14;   // au-dessus du tableau de bord
    const top = Math.min(o.getBoundingClientRect().bottom + 6, bottom - 150); poseLoupe(o);
    const ib = illuBottom(s, bottom);                                              // l'illustration se pose au-dessus d'un sous-titre de trois lignes
    Illu.place(o.getBoundingClientRect().bottom + 8, ib);                          // jamais sur la carte
    const b3 = bottom;   // une illustration couvre tout l'écran : dessous, la 3D garde son cadrage, elle ne bouge pas quand l'illustration s'en va
    // un titre qui passe d'une à deux lignes ne fait pas bouger la caméra ; quand il le faut vraiment, elle glisse lentement, sans à-coup
    if (this.cur && this.to && Math.abs(top - this.to[0]) < 64 && Math.abs(b3 - this.to[1]) < 24) return;
    this.to = [top, b3]; bottom = b3;
    if (!this.cur) { this.cur = this.to.slice(); Engine.regionPx(top, bottom); return; }
    cancelAnimationFrame(this.raf); const from = this.cur.slice(), t0 = performance.now();
    const step = () => { const e = Math.min(1, (performance.now() - t0) / 1100), k = e * e * (3 - 2 * e);
      this.cur = [from[0] + (this.to[0] - from[0]) * k, from[1] + (this.to[1] - from[1]) * k]; Engine.regionPx(this.cur[0], this.cur[1]);
      if (e < 1 && this.on) this.raf = requestAnimationFrame(step); };
    this.raf = requestAnimationFrame(step);
  }
};

Illu.onShow = () => Frame.apply();

/* Le cours se joue sur la route (monde « route ») ; les mises en situation utilisent le simulateur (« sim »). */
const useWorld = n => { if (has3D && Engine.current !== n) { Engine.world(n); if (n === 'route') R.pose('drive', 1); } };
/* Le lecteur peut imposer un angle de vue (View.cam) ; Live garde la mise en situation en cours (usagers, panneaux) */
export const View = { cam: null };
export const Live = { sc: null, actors: [], aides: [], shown: null, k: 0 };
export const camOf = sc => View.cam || (sc && sc.camera) || 'poursuite';
/* le poste de conduite ; le rétroviseur ne se montre que si la carte du titre lui laisse sa place, en haut à droite */
const retroLibre = () => { const t = $('#s-cours #lower3'), o = $('#s-cours #ovt'), app = $('#app'); if (!t || !app) return; const b = app.getBoundingClientRect(), r = [...t.children, ...o.children].reduce((m, e) => { const q = e.getBoundingClientRect(); return q.width ? Math.max(m, q.right - b.left) : m; }, 0); SIM.retro(r + 16 < b.width - 176); };
export const paintDash = cam => { if (!SIM || !SIM.poste) return; const on = cam === 'cockpit' || cam === 'vue'; SIM.poste(on); if (on) { SIM.retro(false); setTimeout(retroLibre, 60); } if (!Frame.on) Frame.apply(); };
const ACT = { trottinette: 'trottinette', moto: 'moto', tram: 'tram', train: 'train', voiture: 'voiture', velo: 'velo', pieton: 'pieton', enfant: 'enfant', bus: 'bus', camion: 'camion', tracteur: 'tracteur', biche: 'biche', ambulance: 'ambulance', police: 'police', pompiers: 'pompiers', samu: 'samu', vsav: 'vsav', gendarmerie: 'gendarmerie', fourgon: 'fourgon', depanneuse: 'depanneuse', triangle: 'triangle', portiere: 'portiere', feu: 'feu', ballon: 'ballon' };

/* Monte une mise en scène dans le simulateur : celle d'une mise en situation, ou le décor d'un écran (liste, chiffres,
   titre, fin) pour que l'image parle de la même chose que la voix. */
function stage(sc, ctx0) {
  // le scénario d'une image s'arrête avec elle : après un retour de 5 secondes, celui du premier plan freinait encore dans le troisième
  const n0 = planCur, ctx = Object.assign({}, ctx0, { live: () => ctx0.live() && planCur === n0 });
  useWorld('sim'); Live.sc = sc; Live.actors = [];
  const actors = build(sc);
  Live.aides = SIM.aide ? (sc.aides || []).map(sp => { const h = SIM.aide(sp, actors); if (h) { h.spec = sp; h.onChange = () => { labelsFor.key = null; labelsFor(sc, Live.k); }; } return h; }) : [];
  labelsFor.key = null; Live.actors = actors; Live.shown = null; Live.k = 0;
  beatStage(sc, 0);
  Live.actors = actors; paintDash(camOf(sc));
  if (sc.script) runScript(sc.script, actors, ctx);
  return actors;
}
/* Prépare la 3D d'un cours sans l'afficher (accueil, fiche) : le décor de la scène de reprise est construit dans le simulateur
   et ses shaders sont compilés en arrière-plan. La séance démarre ensuite sans écran figé. */
export function prewarm(c, at) {
  if (!has3D || !SIM || !Engine.warm || !c || Engine.current === 'sim') return;
  if (!['salle', 'fiche', 'parcours', 'planning', 'entrainer', 'jourj', 'profil'].includes(document.querySelector('.screen.active') ? document.querySelector('.screen.active').id.slice(2) : '')) return;
  const i = Math.max(0, Math.min(c.scenes.length - 1, at || 0)), sc = c.scenes[i];
  const spec = sc && baseDe(sc); if (!spec) { Engine.warm('route'); return; }
  try { const acts = build(spec); if (SIM.aide) (spec.aides || []).forEach(sp => SIM.aide(sp, acts)); Engine.warm('sim'); } catch (e) {}
}
/* le décor seul (route, météo, feux, usagers, panneaux), sans rien changer à l'écran */
function build(sc) {
  const cars = [].concat(sc.carrefour || []).map(c => (typeof c === 'object' ? c : { S: c, ligne: sc.ligneStop }));   // une intersection, ou plusieurs à la suite
  const ligne = typeof sc.ligne === 'string' ? [{ de: -200, a: 900, type: sc.ligne }] : sc.ligne && sc.ligne.map(g => (g.de <= 0 ? { ...g, de: -200 } : g));
  SIM.load({ env: sc.env || 'route', meteo: sc.meteo || 'jour', kmh: sc.kmh ?? 30, longueur: 900, ligne, camera: camOf(sc), cadre: sc.cadre, voie: sc.voie, depart: sc.depart, sansGarees: sc.sansGarees, virage: sc.virage, cote: sc.cote, chaussee: sc.chaussee, insertion: sc.insertion, sortie: sc.sortie, graine: sc.graine, relief: sc.relief,
    montres: (sc.signaux || []).map(g => [g[1], g[2] ?? 5]),
    reserve: [0].concat((sc.acteurs || []).flatMap(a => (a.x > 2.4 ? [a.S || 0, (a.S || 0) - 10] : [a.S || 0])), sc.passage ? [sc.passage, sc.passage - 10] : [], sc.libre || []),
    carrefours: cars.map(c => c.S), zones: [].concat(cars.filter(c => c.largeur).map(c => ({ de: c.S - 10.5 - c.largeur / 2, a: c.S + 10.5 + c.largeur / 2 })), sc.giratoire ? [{ de: sc.giratoire - 4, a: sc.giratoire + 34 }] : [], sc.tunnel ? [{ de: sc.tunnel - 10, a: 900 }] : [], sc.rails ? [{ de: sc.rails - 8, a: sc.rails + 8 }] : []) });
  SIM.slow(1, 0);
  SIM.lights(Object.assign({ position: false, croisement: ['nuit', 'brouillard', 'pluie', 'neige'].includes(sc.meteo), route: false, brouillardAv: sc.meteo === 'brouillard', brouillardAr: false, detresse: false, clignotant: null, stop: false }, sc.feux || {}));
  cars.forEach(c => SIM.carrefour(c.S, { ligne: c.ligne, forme: c.forme, largeur: c.largeur }));
  if (sc.sas) SIM.sas(sc.sas);
  if (sc.jaune) SIM.bordJaune(sc.jaune[0], sc.jaune[1], !!sc.jaune[2]);
  if (sc.giratoire) SIM.giratoire(sc.giratoire, { voies: sc.voies });
  if (sc.passage) SIM.passage(sc.passage);
  if (sc.rails) SIM.rails(sc.rails);
  if (sc.tunnel) SIM.tunnel(sc.tunnel, 900);
  if (sc.maisons) SIM.maisons(-160, 300);
  if (sc.chevrons) SIM.chevrons(20, 800, 38);
  (sc.marquages || []).forEach(([S, x, k]) => SIM.marquage(S, x, k));
  (sc.signaux || []).forEach(([id, S, x, t, pan]) => SIM.panneau(id, S, x ?? (sc.env === 'ville' ? 6.2 : sc.env === 'autoroute' ? 7.4 : 4.4), { ...(t ? { taille: 0.9 * t } : {}), pan }));
  const actors = (sc.acteurs || []).map(o => {
    const fn = SIM[ACT[o.type] || 'voiture'];
    const a = o.type === 'feu' ? SIM.feu({ S: o.S, x: o.x ?? 5.2, etat: o.etat === 'clignotant' ? 'eteint' : o.etat || 'vert', fleche: o.fleche, flecheO: o.flecheO, velo: o.velo }) : fn({ S: o.S || 20, x: o.x ?? 1.75, couleur: o.couleur, gilet: o.gilet, gyro: o.gyro, enfant: o.enfant, haut: o.haut, convoi: o.convoi, charge: o.charge, sens: (o.kmh || 0) < 0 ? -1 : 1 });
    if (o.kmh) a.vS = o.kmh / 3.6;
    if (o.vx) a.vx = o.vx;
    else if (o.cap === undefined && a.g.userData.wheels && !o.kmh && Math.abs(o.x || 0) > 7 && cars.some(c => Math.abs(c.S - o.S) < 3.6)) { a.g.rotation.y = Math.sign(o.x) * Math.PI / 2; a.vu = true; }
    if (o.cap !== undefined) { a.g.rotation.y = o.cap * Math.PI / 180; a.fixedHeading = true; }
    if (o.freine) a.brake = true;
    if (o.type === 'portiere' && o.ouverte) a.open(10);
    if (o.type === 'feu' && o.etat === 'clignotant') clignote(a);
    if (o.cache) a.hidden = true;                                       // apparaît plus tard (action « montrer »)
    if (o.couche) { a.g.rotation.z = Math.PI / 2 * (o.type === 'moto' ? 0.92 : 1); a.y = o.type === 'moto' ? 0.42 : 0.24; a.fixedHeading = true; }
    if (o.accroupi) { a.g.scale.y = 0.66; }
    if (o.taille) a.g.scale.multiplyScalar(o.taille);
    if (o.clignotant) SIM.clignote(a, o.clignotant);
    if (o.phares) SIM.phares(a, o.phares);
    if (o.geste) { a.geste = o.geste; SIM.poseGeste(a); }
    if (o.anneau) SIM.dansAnneau(a, sc.giratoire, o.anneau[0], o.anneau[1]);
    return a;
  });
  if (SIM.egoSet) SIM.egoSet(sc.ego || {});
  return actors;
}
/* Les plans d'un écran. Une phrase change de sujet ? L'image change avec elle : « plans » : [{ p, decor, titre, puce, eyebrow }]
   p : la phrase (0, 1, 2…, ou 2.5 : au milieu de la 3e) à partir de laquelle ce plan remplace le précédent, en fondu enchaîné.
   Le premier plan est l'écran lui-même (la mise en situation, ou son « decor »). */
const baseDe = sc => (sc.type === 'situation' ? sc : sc.decor);
let planCur = 0, planTok = 0;
/* la phrase où commence l'image qu'on voit à cet instant (k : phrase + fraction) : c'est de là qu'on la rejoue */
export const debutPlan = (sc, k) => Math.floor((sc.plans || []).reduce((d, q) => (q.p <= k ? q.p : d), 0));
function planDe(sc, k) { let n = 0; (sc.plans || []).forEach((q, i) => { if (Math.floor(q.p) <= k && !(Math.floor(q.p) === k && q.p % 1)) n = i + 1; }); return n; }
function changePlan(sc, n, ctx, fondu = true) {
  if (n === planCur) return; planCur = n; const pl = n ? sc.plans[n - 1] : null, d = pl ? pl.decor : baseDe(sc);
  if (fondu && has3D && Engine.xfade) Engine.xfade(560);
  if (d && has3D && SIM) stage(d, ctx);
  const T = pl || sc, b = $('#s-cours #lower3');   // le titre de l'écran suit : il dit toujours ce qu'on voit
  if (sc.type === 'situation' && (sc.plans || []).some(q => q.titre)) { ov.lower(lower3({ eyebrow: T.eyebrow || sc.eyebrow, titre: T.titre || sc.titre, puce: T.titre ? T.puce : T.puce || sc.puce, couleur: sc.couleurTitre })); b && b.classList.add('change'); }
  Frame.apply();
}
function beatPlans(sc, k, ctx, dur) {
  if (!sc.plans || !sc.plans.length) return; const tok = ++planTok;
  changePlan(sc, k >= 999 ? sc.plans.length : planDe(sc, k), ctx);
  // un plan qui arrive au milieu de la phrase
  if (k < 999) sc.plans.forEach((q, i) => { if (Math.floor(q.p) === k && q.p % 1) plusTard(() => { if (tok === planTok && ctx.live() && ctx.phrase() === k) { changePlan(sc, i + 1, ctx); beatStage(Live.sc, k, dur * (1 - q.p % 1)); } }, (q.p % 1) * dur); });
}
/* étiquettes et aides visuelles au rythme de la voix : chacune a sa phrase (« p ») ou l'élément de liste qui l'appelle (« item ») */
function beatStage(stg, k, dur) {
  if (!stg || !has3D || !SIM || Live.sc !== stg) return;
  Live.k = k; Loupe.beat(stg, k, dur);
  (Live.aides || []).forEach(h => {
    if (!h) return; const a = h.spec;
    if (a.manuel) return;
    const on = a.item !== undefined ? (k >= 999 || !!(Live.shown && Live.shown[a.item])) : (a.p ?? 0) <= k && (a.fin === undefined || k < a.fin);
    h.show(on);
    // « p » à virgule : 1.4, à 40 % de la 2e phrase
    if (!on && dur && a.item === undefined && a.p % 1 && Math.floor(a.p) === k) plusTard(() => { if (Live.sc === stg && Live.k === k) { h.show(true); labelsFor.key = null; labelsFor(stg, k); } }, (a.p % 1) * dur);
    if (h.act && a.animItem !== undefined && k >= 999 && !h.acted) { h.acted = true; h.act(a.animArg); }
    if (on && dur && a.fin % 1 && Math.floor(a.fin) === k) plusTard(() => { if (Live.sc === stg && Live.k === k) { h.show(false); labelsFor.key = null; labelsFor(stg, k); } }, (a.fin % 1) * dur);
    if (h.clignote && a.clignote !== undefined && k >= a.clignote) h.clignote();
    if (h.act && a.anim !== undefined && k >= a.anim && !h.acted) { h.acted = true; h.act(a.animArg); }
  });
  labelsFor(stg, k);
}
/* un repère posé sur une partie d'un véhicule (un feu, le coffre) vise ce point précis */
export const vise = sp => !!sp && sp.type === 'repere' && (sp.ego || sp.acteur !== undefined) && (sp.dx !== undefined || sp.dz !== undefined);
function labelsFor(stg, k) {
  const on = (stg.etiquettes || []).filter(e => (e[3] || 0) <= k);
  const aa = [];
  (Live.aides || []).forEach((h, j) => { if (h && h.on) h.anchors.forEach((an, n) => { if (an.texte && (an.texte[0] || an.texte[1])) aa.push({ id: `h${j}_${n}`, obj: an.obj, dy: an.dy || 0, t: an.texte, precis: vise(h.spec) }); }); });
  const key = on.map(e => e[0]).join(',') + '|' + aa.map(x => x.id + ':' + x.t.join('/')).join(',');
  if (labelsFor.key === key && labelsFor.sc === stg) return; labelsFor.key = key; labelsFor.sc = stg;
  SIM.setAnchors([...on.map(([i]) => ({ id: 'a' + i, obj: Live.actors[i], dy: 2.3 })), ...aa.map(x => ({ id: x.id, obj: x.obj, dy: x.dy, precis: x.precis }))]);
  if (on.length + aa.length) Labels.set([...on.map(([i]) => 'a' + i), ...aa.map(x => x.id)], [...on.map(e => [e[1], e[2]]), ...aa.map(x => x.t)]); else Labels.clear();
}
/* une liste qui se dévoile entraîne avec elle ses aides (« item ») et ses illustrations (« suit ») */
function onItems(stg, shown, cur) {
  Live.shown = shown;
  if (stg && Live.sc === stg) {
    (Live.aides || []).forEach(h => {
      if (!h) return; const a = h.spec;
      if (a.item !== undefined && !a.manuel) h.show(!!shown[a.item]);
      if (a.suit && h.step && cur >= 0 && h.lastStep !== cur) { h.lastStep = cur; h.step(cur); }
      if (h.act && a.animItem !== undefined && shown[a.animItem] && !h.acted) { h.acted = true; h.act(a.animArg); }
    });
    labelsFor(stg, Live.k);
  }
  Illu.items(shown, cur);
}
/* À chaque phrase : le type de scène (liste, panneaux…), la mise en scène (aides, étiquettes) et l'illustration */
export function sceneBeat(sc, k, ctx, dur) {
  const T = TYPES[sc.type];
  try { beatPlans(sc, k, ctx, dur); } catch (e) { console.error(e); }
  if (T && T.beat) try { T.beat(sc, k, ctx, dur); } catch (e) { console.error(e); }
  try { beatStage(sc.plans ? Live.sc : baseDe(sc), k, dur); } catch (e) { console.error(e); }
  try { Illu.beat(sc, k, ctx, dur, revealAt); } catch (e) { console.error(e); }
}

/* Les éléments d'une liste, de chiffres ou de panneaux apparaissent au moment où la voix en parle.
   sync[n] = numéro de la phrase + fraction de la phrase (2.4 : à 40 % de la 3e phrase). */
function revealAt(sc, k, ctx, dur, apply, chan = 'liste') {
  const T = (revealAt.toks = revealAt.toks || {}); const tok = (T[chan] = (T[chan] || 0) + 1), t0 = heure(), all = sc.sync.length;
  const step = () => {
    if (tok !== T[chan] || !ctx.live()) return;
    // nommé dès les premiers mots : il arrive avec l'image, pas une seconde après
    const el = heure() - t0, shown = sc.sync.map(v => { const f = v - Math.floor(v); return Math.floor(v) < k || (Math.floor(v) === k && el >= (f < 0.13 ? 0 : f * dur)); });
    // l'élément « en cours » est le dernier dit par la voix (pas forcément le dernier de la liste : « 135 euros et 4 points »)
    let cur = -1; shown.forEach((on, n) => { if (on && (cur < 0 || sc.sync[n] >= sc.sync[cur])) cur = n; });
    apply(shown, k >= 999 && !(ctx.joue && ctx.joue()) ? -1 : cur);   // en lecture, la fin d'un écran garde le dernier élément : la liste entière ne déboule pas, l'image ne bouge pas
    const next = sc.sync.map(v => (Math.floor(v) === k ? (v - Math.floor(v)) * dur - el : -1)).filter(x => x > 0);
    if (next.length && shown.filter(Boolean).length < all) plusTard(step, Math.min(...next) + 20);
  };
  step();
}
const revealList = sel => (shown, cur) => { [sel, '#ovt .lc-pas > i'].forEach(q => document.querySelectorAll(q).forEach((e, n) => { e.classList.toggle('in', !!shown[n]); e.classList.toggle('cur', n === cur); e.classList.toggle('past', !!shown[n] && cur >= 0 && n !== cur); })); Frame.apply(); };
const tete = (sc, n) => `<div class="lc-tete rise"><div class="eyebrow">${esc(sc.eyebrow || '')}</div>${n > 1 && sc.sync ? `<span class="lc-pas" aria-hidden="true">${'<i></i>'.repeat(n)}</span>` : ''}</div>`;
/* un écran s'ouvre : on repart de son premier plan */
/* changer d'angle dans une leçon : un fondu entre deux plans posés, comme au cinéma. La caméra ne vole pas et ne zoome pas. */
const coupe3 = () => { if (Engine.xfade) Engine.xfade(480); };
export const ouvrePlans = () => { planCur = 0; planTok++; };
/* décor 3D de l'écran (s'il en a un), sinon la route */
function backdrop(sc, ctx, kmh) { if (sc.decor && has3D && SIM) { stage(sc.decor, ctx); return true; } useWorld('route'); R.drive(kmh); return false; }

/* Quand la voix nommera chaque panneau (en secondes, compté depuis le début de la phrase k) : « sync » donne la phrase et l'endroit
   dans la phrase ; sans repère, le premier arrive tout de suite et les autres se répartissent sur la scène. */
const parle = s => (base(s) + SOUFFLE) / 1000;
const dureeScene = (sc, k = 0) => sc.sents.slice(k).reduce((a, x) => a + parle(x), 0);
function delais(sc, k = 0) {
  if (!sc.sync) { const T = dureeScene(sc), dit = T - dureeScene(sc, k); return sc.panneaux.map((_, n) => 2.4 + n * T / sc.panneaux.length - dit); }
  return sc.sync.map(v => { const p = Math.floor(v); return p < k ? (v - p) * parle(sc.sents[p]) - sc.sents.slice(p, k).reduce((a, x) => a + parle(x), 0) : sc.sents.slice(k, p).reduce((a, x) => a + parle(x), 0) + (v - p) * parle(sc.sents[p] || ''); });
}
function route(sc, ctx) {
  ov.lower(Carte.html(sc)); Carte.montre(-1);
  // la règle se voit mieux qu'elle ne se lit : quand l'écran a sa mise en scène (un carrefour, un rond-point), la carte se pose dessus
  if (sc.decor && has3D && SIM) { stage(sc.decor, ctx); return; }
  useWorld('route'); R.rouler(sc.panneaux, delais(sc), dureeScene(sc) + 1);
}
function nommer(sc, k, ctx, dur) {
  if (k >= 999 && ctx.joue && ctx.joue()) return;   // la voix se tait : le panneau dont elle vient de parler reste
  const enScene = !!sc.decor && has3D;
  const dire = n => { if (!ctx.live()) return; const note = !!$('.pc.note'); Carte.montre(n); if (note) Frame.apply(); if (R.nomme && !enScene) R.nomme(n); };
  if (R.caler && k < 999 && !enScene) R.caler(delais(sc, k));
  // « notes » : [[phrase, { sur, nom, sous, vue }]], ce que la carte dit quand la voix quitte les panneaux (null : elle y revient)
  const nt = (sc.notes || []).filter(q => q[0] <= k).pop(); if (nt && nt[1] && k < 999) { if (ctx.live()) { Carte.note(nt[1]); Frame.apply(); } return; }
  // « suite » : [[phrase, rang]], la voix revient à un panneau déjà montré (-1 : tous)
  const re = (sc.suite || []).filter(q => q[0] <= k).pop(); if (re && k < 999) return dire(re[1]);
  if (sc.sync) return revealAt(sc, k, ctx, dur, (shown, cur) => dire(cur));
  if (k >= 999) return nt && nt[1] && sc.panneaux.length === 1 ? undefined : dire(sc.panneaux.length > 1 ? -1 : 0);
  delais(sc, k).forEach((d, n) => { if (d <= 0) dire(n); else if (d < dur / 1000) plusTard(() => { if (ctx.phrase() === k) dire(n); }, d * 1000); });
}

export const TYPES = {
  /* Titre plein écran sur la route */
  titre: {
    enter(sc, ctx) {
      backdrop(sc, ctx, sc.vitesse || 55);
      ov.title(`<div class="eyebrow rise">${esc(sc.eyebrow || '')}</div><h2 class="d rise" style="--d:.15s">${fr(sc.titre)}</h2>${sc.sous ? `<p class="rise" style="--d:.35s">${esc(sc.sous)}</p>` : ''}`);
    }
  },
  /* Des panneaux défilent à grande vitesse, puis un grand chiffre apparaît */
  defile: {
    enter(sc, ctx) {
      if (sc.decor && has3D && SIM) stage(sc.decor, ctx); else { useWorld('route'); R.burst(sc.panneaux); Sound.ui('whoosh'); }
      if (sc.grand && sc.grandP === undefined) plusTard(() => this.grand(sc, ctx), sc.delai || 6400);
    },
    grand(sc, ctx) { if (!ctx.live() || $('#ovt .big7')) return; ov.title(`<div class="big7 rise"><b class="num">${esc(sc.grand)}</b><span class="d">${esc(sc.texte || '')}</span></div>`); Sound.ui('neon'); Frame.apply(); },
    beat(sc, k, ctx) { if (sc.grandP !== undefined && k >= sc.grandP) this.grand(sc, ctx); }
  },
  /* Une famille de panneaux (danger, interdiction…) : la voiture roule, ils arrivent un à un au bord de la route */
  famille: {
    enter(sc, ctx) { route(sc, ctx); },
    beat: nommer
  },
  /* Des panneaux présentés de la même façon, avec un titre libre et des étiquettes optionnelles */
  panneaux: {
    enter(sc, ctx) { route(sc, ctx); },
    beat: nommer
  },
  /* De grands chiffres pendant que la voiture roule */
  chiffres: {
    enter(sc, ctx) {
      backdrop(sc, ctx, sc.vitesse ?? 50);
      const sy = !!sc.sync;
      ov.title(`${tete(sc, 0)}<h2 class="d rise sm" style="--d:.1s">${fr(sc.titre || '')}</h2>
        <div class="nums${sy ? ' sync' : ''} n${(sc.items || []).length}">${(sc.items || []).map(([v, u, l], k) => `<div class="${sy ? '' : 'rise'}" style="--d:${0.3 + k * 0.25}s"><b class="num">${esc(v)}<small>${esc(u || '')}</small></b><span>${esc(l || '')}</span></div>`).join('')}</div>`);
    },
    beat(sc, k, ctx, dur) { if (sc.sync) revealAt(sc, k, ctx, dur, (sh, cur) => { revealList('#ovt .nums > div')(sh, cur); onItems(sc.decor, sh, cur); }); }
  },
  /* Repères lumineux posés sur la route à une distance donnée (en mètres) */
  reperes: {
    async enter(sc, ctx) {
      useWorld('route'); ov.lower(lower3({ eyebrow: sc.eyebrow, titre: sc.titre, puce: sc.puce }));
      const ok = await R.markers(sc.reperes, { kmh: { 15: 50, 27: 90, 64: 80 }[sc.reperes[0][0]] || 50 });
      if (!ctx.live() || ok === false) return;
      Labels.set(sc.reperes.map(r => r[1]), sc.reperes.map(r => [`${String(r[0]).replace('.', ',')} m`, r[1].split('·')[0].trim()]), 'cours', true);
    }
  },
  /* Question : toucher le bon panneau directement dans la scène 3D */
  touche: {
    question: true,
    enter(sc, ctx) {
      useWorld('route'); ov.lower(lower3({ eyebrow: 'Question surprise · le film attend', titre: sc.question, q: true }));
      R.present(sc.panneaux).then(ok => { if (!ctx.live() || ok === false) return; Labels.set(sc.panneaux, sc.panneaux.map((id, k) => ['ABCD'[k], ' '])); $('#tapHint').hidden = false; });
    }
  },
  /* Question à choix, pendant que la voiture roule doucement */
  quiz: {
    question: true,
    enter(sc) {
      if (Engine && Engine.current !== 'sim') { useWorld('route'); R.drive(sc.vitesse ?? 30); }
      ov.lower(lower3({ eyebrow: 'Question surprise · le film attend', titre: sc.question, q: true }));
    }
  },
  /* Une liste d'étapes ou de règles qui apparaissent une à une, pendant que la voiture roule */
  liste: {
    enter(sc, ctx) {
      backdrop(sc, ctx, sc.vitesse ?? 40); const sy = !!sc.sync;
      ov.title(`${tete(sc, (sc.items || []).length)}<h2 class="d rise sm" style="--d:.1s">${fr(sc.titre || '')}</h2>
        <ol class="olist${sy ? ' sync' : ''}${sc.entier ? ' entier' : ''}">${(sc.items || []).map((it, k) => { const [a, b] = Array.isArray(it) ? it : [it, '']; return `<li class="${sy ? '' : 'rise'}" style="--d:${0.35 + k * 0.4}s"><i class="num">${sc.puces ? esc(sc.puces[k] || '') : k + 1}</i><div><b>${esc(a)}</b>${b ? `<span>${esc(b)}</span>` : ''}</div></li>`; }).join('')}</ol>`);
    },
    beat(sc, k, ctx, dur) { if (sc.sync) revealAt(sc, k, ctx, dur, (sh, cur) => { revealList('#ovt .olist > li')(sh, cur); onItems(sc.decor, sh, cur); }); }
  },
  /* Mise en situation dans le simulateur : décor, météo, usagers, point de vue */
  situation: {
    enter(sc, ctx) {
      if (!has3D || !SIM) { useWorld('route'); R.drive(sc.kmh ?? 30); ov.lower(lower3({ eyebrow: sc.eyebrow, titre: sc.titre, puce: sc.puce })); return; }
      stage(sc, ctx);
      ov.lower(lower3({ eyebrow: sc.eyebrow, titre: sc.titre, puce: sc.puce, couleur: sc.couleurTitre }));
    },
  },
  /* Écran de fin du cours */
  fin: {
    enter(sc, ctx) {
      backdrop(sc, ctx, sc.vitesse || 90);
      ov.title(`<div class="eyebrow rise">${esc(sc.eyebrow || 'Fin du cours')}</div><h2 class="d rise" style="--d:.15s">${fr(sc.titre || 'Cours terminé')}</h2>${sc.stats ? stats(sc.stats) : ''}`);
    }
  }
};
/* Petit scénario d'une mise en situation : [secondes, action, ...paramètres], joué pendant que Plot parle.
   Actions : vitesse (km/h), voie (x), clignotant ('g' | 'd' | null), feux ({…}), arret (S : s'arrêter avant ce point),
   acteur (i, km/h, vx), avec (i, mètres devant nous : il y reste), ouvrir (i : portière), feu (i, état), depasser (i, { x, kmh, marge }),
   freiner (i, km/h, décélération en m/s²), camera (pose, ms), etiquettes (les retire). */
async function runScript(steps, actors, ctx) {
  // le temps du scénario est celui du simulateur : une pause ou un téléphone lent ne décale pas les gestes par rapport aux usagers
  // le début de chaque phrase est noté : « p4+2.8 » puis « p4+2.9 », c'est un dixième de seconde d'écart, pas 2,9 secondes de plus (la voiture freinait après l'enfant)
  let st = 0; const debut = [], note = () => { const k = ctx.phrase ? Math.min(ctx.phrase(), 99) : 0; for (let m = 0; m <= k; m++) if (debut[m] === undefined) debut[m] = st; }; note();
  const off = SIM.onTick(dt => { st += dt; note(); });
  try { await playSteps(steps, actors, ctx, () => st, debut); } finally { off(); }
}
async function playSteps(steps, actors, ctx, now, debut) {
  const live = () => ctx.live() && Engine.current === 'sim';
  const until = async f => { while (live() && !f()) await attends(60); };
  const depasser = async (a, { x = -SIM.LANE, kmh = 65, marge = 9, retour = SIM.LANE } = {}) => {
    SIM.lights({ clignotant: 'g' }); await attends(700); if (!live()) return;
    SIM.lane(x, 1400); await attends(500); SIM.auto(kmh, 3.2); await attends(900); SIM.lights({ clignotant: null });
    await until(() => SIM.player.s - SIM.FRONT > a.S + (a.len || 4) / 2 + marge); if (!live()) return;
    SIM.lights({ clignotant: 'd' }); await attends(700); SIM.lane(retour, 1600); await attends(1700); SIM.lights({ clignotant: null });
  };
  for (const [t, act, ...p] of steps) {
    // un temps « p2 » ou « p2+1.5 » : à la 3e phrase de la voix (+ 1,5 s) ; sinon en secondes depuis le début de la scène
    const m = typeof t === 'string' && /^p(\d+)(?:\+([\d.]+))?$/.exec(t);
    if (m) await until(() => debut[+m[1]] !== undefined && now() - debut[+m[1]] >= +(m[2] || 0));
    else await until(() => now() >= t);
    if (!live()) return;
    const a = actors[p[0]];
    if (act === 'vitesse') SIM.auto(p[0], p[1]);
    else if (act === 'voie') SIM.lane(p[0], p[1] || 1600);
    else if (act === 'recule') SIM.recule(p[0], p[1] || 3000);
    else if (act === 'clignotant') SIM.lights({ clignotant: p[0] || null });
    else if (act === 'feux') SIM.lights(p[0]);
    else if (act === 'meteo') SIM.meteo(p[0]);
    else if (act === 'arret') { const d = Math.max(1.5, p[0] - SIM.FRONT - SIM.player.s), v = SIM.player.v; SIM.auto(0, Math.max(0.5, v * v / (2 * d))); }
    else if (act === 'acteur' && a) { a.frein = null; if (!['pieton', 'ballon', 'tram', 'train'].includes(a.kind) && Math.hypot((p[1] || 0) / 3.6 - a.vS, (p[2] || 0) - a.vx) > 2) a.vers((p[1] || 0) / 3.6, p[2] || 0, 6); else a.go((p[1] || 0) / 3.6, p[2] || 0); }
    else if (act === 'avec' && a) { a.frein = null; avec(a, p[1] || 0, p[2] ?? 1.9); }
    else if (act === 'vers' && a) { a.frein = null; a.brake = false; a.avec = null; a.fixedHeading = false; a.vers((p[1] || 0) / 3.6, p[2] || 0, p[3] || 3); }   // il accélère ou freine comme un vrai usager
    else if (act === 'tourne') SIM.tourne(p[0], p[1], p[2]);
    else if (act === 'suivre') SIM.suivre(p[0]);
    else if (act === 'trajet' && a) SIM.trajet(a, p[1], p[2]);
    else if (act === 'cap' && a) { a.fixedHeading = true; const r0 = a.g.rotation.y, r1 = p[1] * Math.PI / 180; Engine.tween(700, e => { a.g.rotation.y = r0 + (r1 - r0) * e; }); }
    else if (act === 'geste' && a) a.geste = p[1];
    else if (act === 'clignote' && a) SIM.clignote(a, p[1]);
    else if (act === 'sort' && a) a.sort = true;
    else if (act === 'cadre') { if (!View.cam && SIM.camMode !== 'libre') { coupe3(); SIM.cadre(p[0]); SIM.pose('fixe', 0); paintDash('fixe'); } }
    else if (act === 'ouvrir' && a && a.open) a.open(700);
    else if (act === 'feu' && a && a.set) { if (p[1] === 'clignotant') { if (!a.blink) clignote(a); } else { a.blink = false; a.set(p[1]); } }
    else if (act === 'depasser' && a) depasser(a, p[1]);
    else if (act === 'freiner' && a) freiner(a, p[1] || 0, p[2] || 4);
    else if (act === 'camera') { if (!View.cam && SIM.camMode !== 'libre') { if (SIM.camMode !== p[0]) coupe3(); SIM.pose(p[0], 0); paintDash(p[0]); } }
    else if (act === 'etiquettes') { SIM.setAnchors([]); Labels.clear(); }
    else if (act === 'montrer' && a) { a.hidden = false; K3.pop(a.g); }
    else if (act === 'cacher' && a) a.hidden = true;
    else if (act === 'ego' && SIM.egoSet) SIM.egoSet(p[0] || {});
    else if (act === 'aide') { const h = (Live.aides || [])[p[0]]; if (h) { if (p[1] === 'act') { if (h.act) h.act(p[2]); } else h.show(p[1] !== 'off'); if (h.onChange) h.onChange(); } }
  }
}
/* un usager qui apparaît : il « pousse » en un instant */
const K3 = { pop(g) { const s0 = g.scale.clone(); if (!Engine.tween) return; Engine.tween(380, e => { const k = 0.25 + 0.75 * e; g.scale.set(s0.x * k, s0.y * k, s0.z * k); }); } };
/* un feu orange clignotant (le feu peut aussi passer en clignotant pendant la scène : action « feu », i, 'clignotant') */
function clignote(a) { let on = false; const prev = a.tick; a.blink = true; a.tick = (dt, tt, self) => { if (a.blink) { const k = Math.sin(tt * 6) > 0; if (k !== on) { on = k; a.set(k ? 'clignotant' : 'eteint'); } } if (prev) prev(dt, tt, self); }; }
/* un usager qui nous rejoint, puis reste à la même place par rapport à notre voiture (dS mètres devant, négatif : derrière) :
   le cycliste dans l'angle mort y reste tant que la voix en parle, quelle que soit la durée de la phrase */
function avec(a, dS, vmax) { const neuf = a.avec === undefined; a.avec = { dS, vmax }; if (!neuf) return; const prev = a.tick; a.tick = (dt, tt, self) => { if (a.avec) { const e = SIM.player.s + a.avec.dS - a.S; a.vS = Math.max(0, SIM.player.v + Math.max(-1.6, Math.min(a.avec.vmax, e * 1.3))); } if (prev) prev(dt, tt, self); }; }
/* un usager qui freine progressivement jusqu'à une vitesse (km/h), feux stop allumés */
function freiner(a, kmh, dec) { const v1 = kmh / 3.6, prev = a.tick, tour = a.frein = {}; a.brake = true; a.tick = (dt, tt, self) => { if (a.frein !== tour) { /* il est reparti : ce freinage est fini */ } else if (a.vS > v1) a.vS = Math.max(v1, a.vS - dec * dt); else if (v1 > 0) a.brake = false; if (prev) prev(dt, tt, self); }; }
export const isQuestion = sc => !!(TYPES[sc.type] && TYPES[sc.type].question);
