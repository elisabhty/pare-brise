/* Illustrations d'un écran de cours : ce que la 3D ne sait pas montrer (une vignette Crit'Air, un pictogramme
   sur une boîte de médicaments, les voyants du tableau de bord, les papiers, le permis à points, un constat…).
   Une illustration se pose dans la bande libre de l'écran, sous la carte de texte, et se construit avec la voix :
   - « suit » : ses éléments s'allument avec les éléments de la liste (data-e = numéro de l'élément) ;
   - « etapes » : sinon, à des moments de la narration (numéro de phrase + fraction, comme « sync ») ;
   - « p » : la phrase à laquelle elle apparaît (0 par défaut).
   Chaque type a son dessin (SVG). « pas » décrit un état qui change (points perdus, amende) à chaque étape. */
import { $, esc } from './util.js';
import { inner as signe } from './signs.js';
import { PLANCHES } from './planches.js';

const C = { bleu: '#0A84FF', rouge: '#FF3B30', orange: '#FF9F0A', vert: '#30D158', jaune: '#FFD60A', gris: '#8E8E93', encre: '#1C1C1E', label2: '#6B7280', fond: '#F2F4F7' };
const T = (x, y, s, size = 12, w = 600, fill = C.encre, anchor = 'middle', extra = '') => `<text x="${x}" y="${y}" font-size="${size}" font-weight="${w}" fill="${fill}" text-anchor="${anchor}" ${extra}>${esc(String(s))}</text>`;
const E = (e, inner, extra = '') => `<g class="ie" data-e="${e}" ${extra}>${inner}</g>`;
const svg = (w, h, inner) => `<svg viewBox="0 0 ${w} ${h}" role="img" aria-hidden="true" font-family="-apple-system, 'SF Pro Text', Inter, system-ui, sans-serif">${inner}</svg>`;

/* ---------- petits dessins réutilisés ---------- */
const carFront = (cx, cy, k = 1, fill = C.encre) => `<g transform="translate(${cx} ${cy}) scale(${k})"><path d="M-14 -2 L-11 -11 Q-10 -14 -6 -14 L6 -14 Q10 -14 11 -11 L14 -2 Z" fill="${fill}"/><rect x="-18" y="-3" width="36" height="13" rx="4" fill="${fill}"/><rect x="-16" y="9" width="7" height="6" rx="2" fill="${fill}"/><rect x="9" y="9" width="7" height="6" rx="2" fill="${fill}"/><circle cx="-11" cy="3.5" r="2.6" fill="#fff"/><circle cx="11" cy="3.5" r="2.6" fill="#fff"/></g>`;
const permisCard = (x, y, w = 120) => { const h = w * 0.63; return `<g transform="translate(${x} ${y})"><defs><linearGradient id="pk" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FBD3DF"/><stop offset="1" stop-color="#F3A9BE"/></linearGradient></defs><rect width="${w}" height="${h}" rx="9" fill="url(#pk)" stroke="#E58AA6"/><rect x="8" y="8" width="${w * 0.24}" height="${h * 0.5}" rx="4" fill="#fff" opacity=".85"/><circle cx="${8 + w * 0.12}" cy="${8 + h * 0.18}" r="${w * 0.05}" fill="#E58AA6"/><path d="M${8 + w * 0.04} ${8 + h * 0.48} q${w * 0.08} -${h * 0.2} ${w * 0.16} 0" fill="#E58AA6"/>${T(w * 0.64, 18, 'PERMIS DE', 7.5, 800, '#8C2A4A')}${T(w * 0.64, 27, 'CONDUIRE', 7.5, 800, '#8C2A4A')}<rect x="${w * 0.42}" y="${h * 0.52}" width="${w * 0.44}" height="5" rx="2.5" fill="#fff" opacity=".7"/><rect x="${w * 0.42}" y="${h * 0.64}" width="${w * 0.32}" height="5" rx="2.5" fill="#fff" opacity=".7"/><rect x="8" y="${h - 20}" width="22" height="13" rx="3" fill="#0F5BB5"/>${T(19, h - 10, 'F', 9, 800, '#FFD60A')}<rect x="${w - 30}" y="${h - 22}" width="22" height="15" rx="4" fill="#fff"/>${T(w - 19, h - 10.5, 'B', 11, 800, '#8C2A4A')}</g>`; };
const cgCard = (x, y, w = 120, barre = false) => { const h = w * 0.7; return `<g transform="translate(${x} ${y})"><rect width="${w}" height="${h}" rx="7" fill="#E9F1E4" stroke="#B9CDAF"/>${T(w / 2, 14, 'CERTIFICAT', 7.2, 800, '#3F5A33')}${T(w / 2, 23, "D'IMMATRICULATION", 7.2, 800, '#3F5A33')}<rect x="${w / 2 - 34}" y="30" width="68" height="18" rx="3" fill="#fff" stroke="#1C1C1E" stroke-width="1.2"/><rect x="${w / 2 - 34}" y="30" width="8" height="18" rx="2" fill="#0F5BB5"/>${T(w / 2 + 4, 43.5, 'AB-123-CD', 10, 800)}${[56, 63, 70].map(yy => `<rect x="10" y="${yy}" width="${w - 20}" height="3.4" rx="1.7" fill="#B9CDAF"/>`).join('')}${barre ? `<g class="barre"><line x1="6" y1="${h - 6}" x2="${w - 6}" y2="6" stroke="${C.rouge}" stroke-width="3" stroke-linecap="round"/>${T(w / 2, h / 2 + 3, 'Vendu le 12/11', 9, 800, C.rouge, 'middle', `transform="rotate(-28 ${w / 2} ${h / 2})"`)}<path d="M${w - 40} ${h - 9} q6 -8 10 -2 t10 -2 t8 0" stroke="${C.encre}" stroke-width="1.4" fill="none"/></g>` : ''}</g>`; };
const docCard = (x, y, w, titre, sous, icone, couleur = C.vert) => { const h = w * 0.7; return `<g transform="translate(${x} ${y})"><rect width="${w}" height="${h}" rx="7" fill="#fff" stroke="#D9DEE6"/><circle cx="${w / 2}" cy="${h * 0.36}" r="${h * 0.2}" fill="${couleur}" opacity=".14"/>${T(w / 2, h * 0.36 + 6, icone, h * 0.24, 700, couleur)}${T(w / 2, h * 0.72, titre, 8.2, 800)}${sous ? T(w / 2, h * 0.86, sous, 7, 600, C.label2) : ''}</g>`; };
const shield = (cx, cy, k = 1, c = C.vert) => `<g transform="translate(${cx} ${cy}) scale(${k})"><path d="M0 -16 L13 -11 L13 0 Q13 11 0 17 Q-13 11 -13 0 L-13 -11 Z" fill="${c}"/><path d="M-6 0 L-1.5 5 L7 -5" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"/></g>`;
/* symboles du tableau de bord (normes ISO simplifiées) */
const SYM = {
  frein: c => `<circle r="9" fill="none" stroke="${c}" stroke-width="2.4"/><path d="M-13 -7 A15 15 0 0 0 -13 7 M13 -7 A15 15 0 0 1 13 7" fill="none" stroke="${c}" stroke-width="2.4" stroke-linecap="round"/><rect x="-1.3" y="-6" width="2.6" height="7.5" rx="1.2" fill="${c}"/><circle cy="4.6" r="1.6" fill="${c}"/>`,
  abs: c => `<circle r="10" fill="none" stroke="${c}" stroke-width="2.2"/><path d="M-14 -7 A15 15 0 0 0 -14 7 M14 -7 A15 15 0 0 1 14 7" fill="none" stroke="${c}" stroke-width="2.2" stroke-linecap="round"/>${T(0, 3.4, 'ABS', 7.6, 800, c)}`,
  moteur: c => `<path d="M-12 -4 h4 v-4 h9 v3 h4 l3 3 h3 v-3 h2 v12 h-2 v-3 h-3 l-3 5 h-13 v-4 h-4 Z" fill="${c}"/>`,
  croisement: c => `<path d="M-2 -8 Q8 -8 8 0 Q8 8 -2 8 Z" fill="${c}" transform="translate(4 0)"/><g stroke="${c}" stroke-width="2.2" stroke-linecap="round"><line x1="-12" y1="-6" x2="-3" y2="-3"/><line x1="-12" y1="0" x2="-3" y2="3"/><line x1="-12" y1="6" x2="-3" y2="9"/></g>`,
  route: c => `<path d="M-2 -8 Q8 -8 8 0 Q8 8 -2 8 Z" fill="${c}" transform="translate(4 0)"/><g stroke="${c}" stroke-width="2.2" stroke-linecap="round"><line x1="-12" y1="-6" x2="-3" y2="-6"/><line x1="-12" y1="0" x2="-3" y2="0"/><line x1="-12" y1="6" x2="-3" y2="6"/></g>`,
  huile: c => `<path d="M-13 2 h17 l9 -6 l3 1 l-8 8 h-21 Z" fill="${c}"/><path d="M-9 2 v-5 h7 v5" fill="none" stroke="${c}" stroke-width="2.2"/><path d="M13 5 q2 3 0 5 q-2 -2 0 -5" fill="${c}"/>`,
  temperature: c => `<rect x="-1.6" y="-12" width="3.2" height="14" rx="1.6" fill="${c}"/><circle cy="5" r="4" fill="${c}"/><path d="M-12 10 q3 -3 6 0 t6 0 t6 0 t6 0" stroke="${c}" stroke-width="2" fill="none"/><g stroke="${c}" stroke-width="1.8"><line x1="2" y1="-9" x2="6" y2="-9"/><line x1="2" y1="-5" x2="6" y2="-5"/></g>`,
  laveglace: c => `<path d="M-13 6 Q0 -8 13 6 Z" fill="none" stroke="${c}" stroke-width="2.2" stroke-linejoin="round"/><g stroke="${c}" stroke-width="1.8" stroke-linecap="round" stroke-dasharray="1.5 2.5"><line x1="0" y1="2" x2="-6" y2="-10"/><line x1="0" y1="2" x2="0" y2="-12"/><line x1="0" y1="2" x2="6" y2="-10"/></g>`,
  sirene: () => `<rect x="-9" y="8" width="18" height="4.4" rx="1.6" fill="#C9D2E0"/><path d="M-7 8V1.5a7 7 0 0 1 14 0V8Z" fill="#2F7BFF"/><path d="M-3.4 6V2.2a3.4 3.4 0 0 1 3.4-3.4" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round"/><g fill="none" stroke="#8FC0FF" stroke-width="2.2" stroke-linecap="round"><path d="M-11.5 -3.5l-4-2.6M11.5 -3.5l4-2.6M0 -9.5v-5M-7 -8l-2.8-4M7 -8l2.8-4"/></g>`,
  manuel: c => `<path d="M-12 -9 q6 -3 12 0 v18 q-6 -3 -12 0 Z M12 -9 q-6 -3 -12 0 v18 q6 -3 12 0 Z" fill="none" stroke="${c}" stroke-width="2.2" stroke-linejoin="round"/><circle cx="-6" cy="-1" r="1.5" fill="${c}"/>`
};
/* un voyant seul, pour la loupe des pratiques */
export const voyantSvg = k => `<svg viewBox="-20 -20 40 40" role="img" aria-label="${k === 'sirene' ? 'On entend une sirène' : `Voyant ${k === 'huile' ? 'rouge de pression d’huile' : 'moteur'}`}"><circle r="19" fill="#10151E"/><g transform="scale(.9)">${SYM[k](k === 'moteur' ? C.orange : C.rouge)}</g></svg>`;
const sym = (k, x, y, c, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})">${SYM[k](c)}</g>`;
/* un texte sur plusieurs lignes, coupé entre les mots : « max » en caractères */
const lignes = (s, max) => { const L = ['']; String(s).split(' ').forEach(m => { const t = L[L.length - 1]; if (t && (t + ' ' + m).length > max) L.push(m); else L[L.length - 1] = t ? t + ' ' + m : m; }); return L; };
const TL = (x, y, L, size, w, fill, anchor = 'middle', pas = size * 1.2) => L.map((l, i) => T(x, y + i * pas, l, size, w, fill, anchor)).join('');
/* une tuile debout : l'image en haut, le nom, le détail */
const nomDe = (o, w) => lignes(o.t, Math.floor((w - 12) / 7.4)), detDe = (o, w) => (o.s ? lignes(o.s, Math.floor((w - 10) / 5.9)) : []);
function tuile(x, y, w, h, o, e, image, nt = 0, ns = 0) {
  const t = nomDe(o, w), s = detDe(o, w), bas = Math.max(nt, t.length) * 16 + Math.max(ns, s.length) * 14 + (s.length || ns ? 3 : 0), hi = h - bas - 20;
  return E(e, `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="18" fill="${C.fond}"/>${image(x + w / 2, y + 6 + hi / 2, Math.min(w - 26, hi - 4))}${o.barre ? `<line x1="${x + w / 2 - 28}" y1="${y + 6 + hi / 2 + 26}" x2="${x + w / 2 + 28}" y2="${y + 6 + hi / 2 - 26}" stroke="${C.rouge}" stroke-width="6" stroke-linecap="round"/>` : ''}${TL(x + w / 2, y + h - bas - 1, t, 13.5, 750, C.encre, 'middle', 16)}${TL(x + w / 2, y + h - bas + t.length * 16 + 1, s, 11.5, 550, C.label2, 'middle', 14)}`);
}
/* une tuile couchée : l'image à gauche, le nom et le détail à droite */
function rangee(x, y, w, h, o, e, image) {
  const t = lignes(o.t, Math.floor((w - 74) / 7.2)), s = o.s ? lignes(o.s, Math.floor((w - 74) / 5.9)) : [], H = t.length * 16 + s.length * 14, y0 = y + h / 2 - H / 2 + 12, fs = Math.min(13.5, (w - 72) / Math.max(...t.map(l => l.length)) / 0.53);
  return E(e, `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="18" fill="${o.fond || C.fond}"/>${image(x + 35, y + h / 2, Math.min(50, h - 14))}${o.barre ? `<line x1="${x + 14}" y1="${y + h / 2 + 20}" x2="${x + 56}" y2="${y + h / 2 - 20}" stroke="${C.rouge}" stroke-width="5" stroke-linecap="round"/>` : ''}${TL(x + 66, y0, t, +fs.toFixed(1), 750, o.encre || C.encre, 'start', 16)}${TL(x + 66, y0 + t.length * 16 - 1, s, 11.5, 550, o.encre2 || C.label2, 'start', 14)}`);
}
const emoji = i => (cx, cy, k) => `<text x="${cx}" y="${cy + 2}" font-size="${Math.min(52, k * 0.8)}" text-anchor="middle" dominant-baseline="middle">${i}</text>`;
const panneau = p => (cx, cy, k) => `<g transform="translate(${cx - k / 2} ${cy - k / 2}) scale(${k / 100})">${signe(p)}</g>`;
/* deux colonnes, autant de rangées qu'il faut */
const grille = (n, h, f) => { const r = Math.ceil(n / 2); return svg(340, r * (h + 8) - 4, Array.from({ length: n }, (_, i) => f(i, 2 + (i % 2) * 170, 2 + Math.floor(i / 2) * (h + 8), 166, h)).join('')); };

/* ---------- les types ----------
   Grands dessins, grands textes (au moins 11,5 sur une largeur de 340) : l'image d'abord, elle remplit la place libre. */
const ILLU = {
  /* une planche : un grand dessin à la fois, qui change avec la voix (« vues » : leurs noms, « etapes » : quand elles arrivent) */
  planche: {
    html(sp) { return svg(340, 206, `<g class="vue">${PLANCHES[sp.vues[0]]()}</g>`); },
    step(root, n, sp) { const g = root.querySelector('.vue'), i = Math.max(0, Math.min(sp.vues.length - 1, n >= 99 ? sp.vues.length - 1 : n)); if (!g || root.dataset.vue === String(i)) return; root.dataset.vue = i; g.innerHTML = PLANCHES[sp.vues[i]](); g.classList.remove('entre'); void g.getBoundingClientRect(); g.classList.add('entre'); }
  },
  /* vignettes Crit'Air : 0 électrique, puis 1 à 5 ; en ZFE, les plus polluantes peuvent être exclues */
  critair: {
    html(sp) {
      const cols = [['#2E9E44', '#fff'], ['#7A3E9D', '#fff'], ['#F2C300', '#1C1C1E'], ['#EF8A00', '#fff'], ['#8B1D3B', '#fff'], ['#7A7F86', '#fff']];
      const gx = sp.panneau ? 116 : 2, W = 338 - gx, R = sp.panneau ? 33 : 37;
      const v = cols.map(([bg, fg], n) => { const x = gx + W / 6 + (n % 3) * W / 3, y = 44 + Math.floor(n / 3) * (R * 2 + 14); return E(0, `<circle cx="${x}" cy="${y}" r="${R}" fill="${bg}"/><circle cx="${x}" cy="${y}" r="${R - 6}" fill="none" stroke="#fff" stroke-width="2" opacity=".7"/>${T(x, y + 13, n, R, 800, fg)}${T(x, y - R * 0.5, "CRIT'Air", R * 0.24, 800, fg)}${sp.zfe && n >= 3 ? `<g class="barre"><line x1="${x - R * 0.86}" y1="${y + R * 0.86}" x2="${x + R * 0.86}" y2="${y - R * 0.86}" stroke="${C.rouge}" stroke-width="7" stroke-linecap="round"/></g>` : ''}`); }).join('');
      const yb = 44 + R * 3 + 34, bas = sp.zfe ? E(2, TL(gx + W / 2, yb, lignes('Exclues dans certaines ZFE, selon la ville', 24), 13, 750, C.rouge)) : E(2, `<defs><linearGradient id="ca"><stop offset="0" stop-color="#2E9E44"/><stop offset=".45" stop-color="#F2C300"/><stop offset="1" stop-color="#7A7F86"/></linearGradient></defs><rect x="14" y="${yb}" width="312" height="8" rx="4" fill="url(#ca)"/>${T(14, yb + 25, '0 : électrique', 12.5, 700, '#1E7E34', 'start')}${T(326, yb + 25, '5 : la plus polluante', 12.5, 700, C.label2, 'end')}`);
      return svg(340, yb + (sp.zfe ? 24 : 32), (sp.panneau ? E(0, `<g transform="translate(6 46) scale(1.02)">${signe(sp.panneau)}</g>`) : '') + v + bas);
    },
    step(root, n, sp) { if (sp.zfe) root.querySelectorAll('.barre').forEach(b => b.classList.toggle('on', n >= 2)); }
  },
  /* pictogrammes des médicaments : voiture dans un triangle jaune, orange, rouge */
  pictos: {
    html(sp) {
      const tri = (cx, fill, n, coul, l1) => E(n, `<path d="M${cx - 4} 12 Q${cx} 5 ${cx + 4} 12 L${cx + 50} 90 Q${cx + 53} 98 ${cx + 44} 98 L${cx - 44} 98 Q${cx - 53} 98 ${cx - 50} 90 Z" fill="${fill}" stroke="#1C1C1E" stroke-width="4.4" stroke-linejoin="round"/>${carFront(cx, 72, 1.45)}${T(cx, 126, `${n + 1} · ${coul}`, 16, 800)}${TL(cx, 146, lignes(l1, 14), 13, 600, C.label2)}`);
      if (sp.boite) return svg(340, 176, E(0, `<g transform="translate(46 8) scale(1.24)"><path d="M0 18 L40 0 L200 0 L160 18 Z" fill="#DCE6F2"/><rect y="18" width="160" height="104" rx="4" fill="#fff" stroke="#C9D3DF"/><path d="M160 18 L200 0 V104 L160 122 Z" fill="#E8EEF6" stroke="#C9D3DF"/>${T(14, 44, 'COMPRIMÉS', 13, 800, '#3B5B85', 'start')}${T(14, 60, '20 mg', 11, 600, C.label2, 'start')}<g transform="translate(112 66) scale(.6) translate(-150 -50)"><path d="M150 12 L188 80 Q190 86 183 86 L117 86 Q110 86 112 80 Z" fill="${C.orange}" stroke="#1C1C1E" stroke-width="5" stroke-linejoin="round"/>${carFront(150, 64, 1.05)}</g><rect x="14" y="78" width="56" height="7" rx="3.5" fill="#E8EEF6"/><rect x="14" y="92" width="40" height="7" rx="3.5" fill="#E8EEF6"/></g>`));
      return svg(340, 166, tri(58, '#FFD60A', 0, 'jaune', 'sois prudent') + tri(170, '#FF9F0A', 1, 'orange', 'très prudent') + tri(282, '#FF3B30', 2, 'rouge', 'ne conduis pas'));
    }
  },
  /* le permis à points : un capital (pastilles), des points qui partent ou qui reviennent, une amende */
  points: {
    html(sp) { return svg(340, 208, `${sp.icone ? `<rect x="14" y="6" width="112" height="84" rx="20" fill="${C.fond}"/><text x="70" y="50" font-size="50" text-anchor="middle" dominant-baseline="middle">${sp.icone}</text>` : `<g transform="translate(14 8) scale(1.12)">${permisCard(0, 0, 116)}</g>`}<g class="pts-txt"></g><g class="amende"></g><g class="jauge"></g>`); },
    step(root, n, sp) {
      const st = Object.assign({ points: sp.max || 12, perdus: 0, gagnes: 0 }, sp.debut || {}); (sp.pas || []).slice(0, Math.max(0, n + 1)).forEach(p => Object.assign(st, p));
      const max = sp.max || 12, per = 6; let g = '';
      for (let i = 0; i < max; i++) { const x = 38 + (i % per) * 52.8, y = 126 + Math.floor(i / per) * 50, on = i < st.points, lost = !on && i < st.points + (st.perdus || 0), won = on && i >= st.points - (st.gagnes || 0);
        g += `<circle cx="${x}" cy="${y}" r="19" class="pt${on ? ' on' : ''}${lost ? ' lost' : ''}${won ? ' won' : ''}" fill="${on ? (won ? C.vert : C.bleu) : lost ? C.rouge : '#E5E8EE'}"/>${lost ? `<path d="M${x - 6} ${y - 6} l12 12 m0 -12 l-12 12" stroke="#fff" stroke-width="3.6" stroke-linecap="round"/>` : won ? `<path d="M${x - 7} ${y} h14 m-7 -7 v14" stroke="#fff" stroke-width="3.6" stroke-linecap="round"/>` : ''}`; }
      root.querySelector('.jauge').innerHTML = g;
      const L = lignes(st.texte || `${st.points} point${st.points > 1 ? 's' : ''}`, 15);
      root.querySelector('.pts-txt').innerHTML = TL(242, st.amende ? 24 : 52 - (L.length - 1) * 11, L, 20, 800, st.perdus ? C.rouge : st.gagnes ? '#1E8E3E' : C.encre, 'middle', 23);
      root.querySelector('.amende').innerHTML = st.amende ? `<g class="pop"><rect x="186" y="${st.texte && L.length > 1 ? 58 : 42}" width="112" height="40" rx="20" fill="${C.rouge}"/>${T(242, st.texte && L.length > 1 ? 85 : 69, st.amende, 20, 800, '#fff')}</g>` : '';
    }
  },
  /* éthylotest : le taux dans le sang et sa mesure dans l'air expiré (et le verre qui suffit à le dépasser) */
  ethylotest: {
    html(sp) {
      const a = sp.verre ? 54 : 84, b = sp.verre ? 178 : 246;
      const drop = E(0, `<g transform="translate(${a} 0)"><path d="M0 8 Q40 60 40 92 A40 40 0 0 1 -40 92 Q-40 60 0 8 Z" fill="#E5484D"/>${T(0, 102, sp.sang, 28, 800, '#fff')}${T(0, 158, 'g/L de sang', 13.5, 750, C.label2)}</g>`);
      const dev = E(1, `<g transform="translate(${b} 0)"><rect x="-54" y="6" width="108" height="128" rx="22" fill="#2B3445"/><rect x="-42" y="20" width="84" height="46" rx="9" fill="#9FE3B0"/>${T(0, 53, sp.air, 28, 800, '#103B1E')}<rect x="-13" y="80" width="26" height="42" rx="9" fill="#4A5568"/>${T(0, 158, 'mg/L d’air soufflé', 13.5, 750, C.label2)}</g>`);
      const eq = E(1, T((a + b) / 2 - 6, 88, '=', 36, 750, C.gris));
      const verre = sp.verre ? E(2, `<g transform="translate(290 0)"><path d="M-27 18 h54 l-7 50 q-20 20 -40 0 Z" fill="#fff" stroke="#9AA3AF" stroke-width="3"/><path d="M-22 42 h44 l-4 25 q-18 16 -36 0 Z" fill="#C2185B" opacity=".85"/><path d="M0 80 v36 M-20 118 h40" stroke="#9AA3AF" stroke-width="3.6" stroke-linecap="round"/>${T(0, 144, '1 verre', 15, 800)}${T(0, 161, 'peut suffire', 12, 600, C.label2)}</g>`) : '';
      return svg(340, 170, drop + eq + dev + verre);
    }
  },
  /* tableau de bord : rouge, orange, vert et bleu (ou le manuel du véhicule) */
  voyants: {
    html(sp) {
      const N = { fond: '#1D2430', encre: '#F4F6FA', encre2: '#B9C2D0' }, lampe = (k, c) => (cx, cy) => `<circle cx="${cx}" cy="${cy}" r="29" class="halo" fill="${c}" opacity=".2"/>${sym(k, cx, cy, c, 1.5)}`;
      const it = sp.manuel ? [['frein', C.rouge, 0, 'Rouge', 'arrête-toi dès que possible'], ['moteur', C.orange, 1, 'Orange', 'fais vérifier vite'], ['manuel', '#E5E7EB', 2, 'Le manuel', 'il explique chaque voyant']] : [['frein', C.rouge, 0, 'Rouge', 'danger : stop'], ['abs', C.orange, 1, 'Orange', 'à vérifier'], ['croisement', C.vert, 2, 'Vert', 'c’est allumé'], ['route', '#3B82F6', 2, 'Bleu', 'feux de route']];
      if (sp.manuel) return svg(340, 226, `<rect width="340" height="226" rx="22" fill="#11161F"/>` + it.map(([k, c, e, t, s], i) => rangee(8, 8 + i * 71, 324, 66, { t, s, ...N }, e, lampe(k, c))).join(''));
      return svg(340, 196, `<rect width="340" height="196" rx="22" fill="#11161F"/>` + it.map(([k, c, e, t, s], i) => rangee(8 + (i % 2) * 164, 8 + Math.floor(i / 2) * 92, 160, 86, { t, s, ...N }, e, lampe(k, c))).join(''));
    }
  },
  /* les papiers : permis, certificat d'immatriculation, assurance, contrôle technique, certificat de situation, cession */
  documents: {
    html(sp) {
      const w = 100, D = {
        permis: () => permisCard(0, 0, w), cg: () => cgCard(0, 0, w, sp.barre === 'cg'),
        assurance: () => `<rect width="${w}" height="70" rx="7" fill="#fff" stroke="#D9DEE6"/>${shield(w / 2, 24, 1.05)}${T(w / 2, 52, sp.rc ? 'Responsabilité civile' : 'Véhicule assuré', 8.4, 800)}${T(w / 2, 62, sp.rc ? 'le minimum obligatoire' : 'fichier des véhicules assurés', 6.6, 600, C.label2)}`,
        ct: () => docCard(0, 0, w, 'Contrôle technique', sp.ct || 'de moins de 6 mois', '✓', C.vert),
        csa: () => docCard(0, 0, w, 'Situation administrative', 'papier récent', '✓', '#0F5BB5'),
        cession: () => `<rect width="${w}" height="70" rx="9" fill="#1C2433"/><rect x="5" y="5" width="90" height="60" rx="5" fill="#fff"/>${T(50, 19, 'Déclaration', 9, 800)}${T(50, 29, 'de cession', 9, 800)}<circle cx="50" cy="42" r="9.5" fill="${C.vert}"/><path d="M45.5 42 l3 3.6 l6 -7" stroke="#fff" stroke-width="2.4" fill="none" stroke-linecap="round"/>${T(50, 61, 'en ligne · 15 jours', 7.2, 700, C.label2)}`
      };
      const L = sp.liste || ['permis', 'cg', 'assurance'], n = L.length, k = n === 1 ? 2.3 : 1.64, P = n === 1 ? [[55, 4]] : n === 2 ? [[2, 4], [174, 4]] : [[2, 2], [174, 2], [88, 124]];
      return svg(340, n === 1 ? 170 : n === 2 ? 124 : 242, L.map((q, i) => E(sp.e ? sp.e[i] : i, `<g transform="translate(${P[i][0]} ${P[i][1]}) scale(${k})">${D[q]()}</g>`)).join(''));
    },
    step(root, n, sp) { const b = root.querySelector('.barre'); if (b) b.classList.toggle('on', n >= (sp.barreA ?? 0)); }
  },
  /* le téléphone : le numéro dont parle la voix s'affiche ; ou les bulles du message d'alerte */
  telephone: {
    html(sp) {
      const phone = `<rect x="4" y="2" width="112" height="222" rx="24" fill="#1C2433"/><rect x="11" y="10" width="98" height="206" rx="17" fill="#fff"/><rect x="44" y="16" width="32" height="7" rx="3.5" fill="#1C2433"/>`;
      const combine = (cx, cy, k) => `<g transform="translate(${cx} ${cy}) scale(${k})"><circle r="22" fill="${C.vert}"/><path d="M-9 -6 q2 -6 6 -3 l3 4 q1 2 -1 4 q2 5 7 7 q2 -2 4 -1 l4 3 q3 4 -3 6 q-12 0 -20 -20 Z" fill="#fff"/></g>`;
      if (sp.sms) {      // une conversation écrite avec les secours
        const L = sp.sms; let y = 34; const B = L.map(([t, moi], i) => { const l = lignes(t, 30), h = l.length * 15 + 12, w = Math.min(212, Math.max(...l.map(q => q.length)) * 6.6 + 22), x = moi ? 332 - w : 8, b = E(i, `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="14" fill="${moi ? C.vert : C.fond}"/>${TL(x + 11, y + 18, l, 12.5, 600, moi ? '#06331A' : C.encre, 'start', 15)}`); y += h + 7; return b; }).join('');
        return svg(340, y, `<rect x="108" y="2" width="124" height="25" rx="12.5" fill="#1C2433"/>${T(170, 19, sp.titre || '114 · par SMS', 13, 800, '#fff')}` + B);
      }
      if (sp.bulles) return svg(340, 226, phone + combine(60, 92, 1.35) + T(60, 146, 'En ligne', 14, 800) + T(60, 164, 'avec les secours', 11.5, 600, C.label2) + sp.bulles.map(([t, s], i) => E(i, `<rect x="126" y="${2 + i * 56}" width="212" height="50" rx="16" fill="${i % 2 ? '#E9F1FF' : C.fond}"/>${T(140, 23 + i * 56, t, 15, 800, C.bleu, 'start')}${T(140, 41 + i * 56, s, 12.5, 600, C.label2, 'start')}`)).join(''));
      const N = sp.numeros || [], h = 220 / Math.max(1, N.length);
      return svg(340, 226, phone + `<g class="big"></g>` + N.map(([n, l], i) => { const L = lignes(l, 21); return E(i, `<rect x="126" y="${3 + i * h}" width="212" height="${h - 6}" rx="${Math.min(18, (h - 6) / 2)}" fill="${C.fond}" class="chip"/>${T(140, 3 + i * h + (h - 6) / 2 + 7, n, 20, 800, C.rouge, 'start')}${TL(188, 3 + i * h + (h - 6) / 2 + 4.5 - (L.length - 1) * 7, L, 12.5, 650, C.encre, 'start', 14)}`); }).join(''));
    },
    step(root, n, sp) { if (sp.bulles || sp.sms) return; const b = root.querySelector('.big'), it = (sp.numeros || [])[n >= 99 ? (sp.numeros || []).length - 1 : n]; if (b && n < 0) b.innerHTML = ''; if (b && it) b.innerHTML = `<g class="pop">${T(60, 104, it[0], 42, 800, C.rouge)}${TL(60, 128, lignes(it[1].split(',')[0], 14), 12.5, 700, C.label2)}<g transform="translate(60 178)"><circle r="19" fill="${C.vert}"/><path d="M-8 -5 q2 -5 5 -3 l3 4 q1 2 -1 3 q2 4 6 6 q2 -2 3 -1 l4 3 q2 3 -3 5 q-10 0 -17 -17 Z" fill="#fff"/></g></g>`; }
  },
  /* s'installer : siège, dossier, appui-tête, rétroviseurs, ceinture */
  siege: {
    html() {
      const mk = (n, x, y) => E(n, `<circle cx="${x}" cy="${y}" r="11.5" fill="${C.bleu}" stroke="#fff" stroke-width="2"/>${T(x, y + 4.8, n + 1, 13.5, 800, '#fff')}`);
      return `<svg viewBox="44 0 246 146" role="img" aria-hidden="true" font-family="-apple-system, 'SF Pro Text', Inter, system-ui, sans-serif"><g stroke-linecap="round" stroke-linejoin="round">
        <path d="M50 136 H284" stroke="#D9DEE6" stroke-width="3"/>
        <path d="M196 60 Q244 62 262 92 L262 122 L214 122" fill="#EEF2F7" stroke="#C9D3DF" stroke-width="2.4"/>
        <rect x="70" y="100" width="92" height="20" rx="10" fill="#4B5B78"/><path d="M76 120 h78 v7 q0 5 -5 5 h-68 q-5 0 -5 -5 Z" fill="#3B4A63"/>
        <path d="M88 104 L66 40 Q63 30 73 29 L84 29 Q91 30 93 37 L112 104 Z" fill="#5B6B88"/><rect x="63" y="6" width="32" height="22" rx="9" fill="#5D6E8E"/>
        <path d="M95 58 L108 98 L152 98 L178 126" stroke="#2B3445" stroke-width="13" fill="none"/><path d="M178 126 L200 126" stroke="#F4F6FA" stroke-width="9" fill="none"/><path d="M178 126 L200 126" stroke="#2B3445" stroke-width="2" fill="none" transform="translate(0 5)"/>
        <path d="M94 52 L107 94" stroke="#3D7BFF" stroke-width="19" fill="none"/><path d="M101 60 L136 82 L170 62" stroke="#3D7BFF" stroke-width="9" fill="none"/><circle cx="172" cy="60" r="5" fill="#E6B796"/>
        <circle cx="98" cy="33" r="13" fill="#E6B796"/><path d="M86 34 Q82 16 98 18 Q112 18 110 30 Q100 26 96 32 Q92 40 90 40 Z" fill="#3B2A20"/><circle cx="107" cy="34" r="1.6" fill="#1B1714"/>
        <path d="M168 78 L196 70" stroke="#2B3445" stroke-width="6"/><ellipse cx="176" cy="56" rx="7" ry="23" transform="rotate(-24 176 56)" fill="none" stroke="#2B3445" stroke-width="6"/>
        <path d="M206 130 L215 108" stroke="#2B3445" stroke-width="5"/>
        <path d="M95 50 L126 100" stroke="${C.orange}" stroke-width="5" class="belt"/><path d="M106 101 h28" stroke="${C.orange}" stroke-width="5"/>
        <rect x="226" y="10" width="54" height="27" rx="10" fill="#AFC3DD" stroke="#2B3445" stroke-width="3"/><path d="M233 30 l12 -14 M243 31 l12 -14" stroke="#fff" stroke-width="2.4" opacity=".7"/></g>
        ${mk(0, 118, 134)}${mk(1, 62, 72)}${mk(2, 112, 12)}${mk(3, 253, 52)}${mk(4, 146, 108)}</svg>`;
    }
  },
  /* enfants : coque dos à la route, siège, rehausseur ; airbag passager désactivé */
  sieges: {
    html() {
      const fond = x => `<rect x="${x}" y="2" width="109" height="164" rx="20" fill="${C.fond}"/>`, t = (x, a, b) => T(x, 138, a, 14, 800) + T(x, 155, b, 12, 600, C.label2);
      const cosy = E(1, fond(2) + `<g transform="translate(56 74) scale(1.3)"><path d="M-33 8 Q-31 36 0 36 Q30 36 33 4 L17 4 Q13 20 0 20 Q-13 20 -17 2 Z" fill="#5B6B88"/><path d="M-29 2 Q-27 -36 8 -36" stroke="#3B4A63" stroke-width="5" fill="none" stroke-linecap="round"/><circle cx="-7" cy="-4" r="10" fill="#F1C7A4"/><path d="M-4 6 Q10 6 13 16" stroke="#FF9FB2" stroke-width="9" fill="none" stroke-linecap="round"/><circle cx="-10" cy="-5" r="1.4" fill="#1B1714"/></g><path d="M92 26 H34 m9 -8 l-9 8 l9 8" stroke="${C.bleu}" stroke-width="4.4" fill="none" stroke-linecap="round" stroke-linejoin="round"/>` + t(56, 'Bébé', 'dos à la route'));
      const seat = E(0, fond(115.5) + `<g transform="translate(170 72) scale(1.32)"><rect x="-24" y="-44" width="48" height="74" rx="14" fill="#5B6B88"/><rect x="-29" y="12" width="58" height="25" rx="9" fill="#4B5B78"/><circle cy="-20" r="11" fill="#F1C7A4"/><path d="M-13 14 V-1 Q-13 -8 0 -8 Q13 -8 13 -1 V14 Z" fill="#3D7BFF"/><path d="M-9 -7 L0 11 L9 -7" stroke="${C.orange}" stroke-width="3.4" fill="none"/><path d="M-8 18 v12 M8 18 v12" stroke="#2B3445" stroke-width="7" stroke-linecap="round"/><circle cx="-3.6" cy="-20" r="1.4" fill="#1B1714"/><circle cx="3.6" cy="-20" r="1.4" fill="#1B1714"/></g>` + t(170, 'Petit', 'siège à harnais'));
      const boost = E(0, fond(229) + `<g transform="translate(283.5 72) scale(1.32)"><path d="M-22 -40 h44 v44 h-44 Z" fill="#C9D3DF"/><rect x="-31" y="10" width="62" height="24" rx="9" fill="#5B6B88"/><circle cy="-22" r="11" fill="#F1C7A4"/><path d="M-13 13 V-3 Q-13 -10 0 -10 Q13 -10 13 -3 V13 Z" fill="#2FA37A"/><path d="M-11 -9 L13 10 M-14 11 h28" stroke="${C.orange}" stroke-width="3.6"/><path d="M-8 17 v13 M8 17 v13" stroke="#2B3445" stroke-width="7" stroke-linecap="round"/><circle cx="-3.6" cy="-22" r="1.4" fill="#1B1714"/><circle cx="3.6" cy="-22" r="1.4" fill="#1B1714"/></g>` + t(283.5, 'Plus grand', 'rehausseur'));
      const off = E(2, `<rect x="2" y="174" width="336" height="46" rx="18" fill="#FFF1DC"/><g transform="translate(34 197)"><circle r="16" fill="${C.orange}"/><circle cx="-4" cy="-4" r="3.6" fill="#fff"/><path d="M-7 9 q0 -9 6 -9 q3 0 5 5" stroke="#fff" stroke-width="3" fill="none"/><circle cx="6" cy="1" r="5" fill="none" stroke="#fff" stroke-width="2"/><path d="M-12 11 L12 -11" stroke="#B3261E" stroke-width="3.4" stroke-linecap="round"/></g>${T(60, 194, 'Bébé devant, dos à la route ?', 13, 700, '#7A4300', 'start')}${T(60, 211, 'Airbag passager désactivé', 14, 800, '#7A4300', 'start')}`);
      return svg(340, 222, cosy + seat + boost + off);
    }
  },
  /* constat amiable : chacun sa colonne, le croquis, les deux signatures, l'envoi à l'assureur */
  constat: {
    html() {
      return svg(340, 226, `<rect x="4" y="2" width="332" height="222" rx="16" fill="#fff" stroke="#D9DEE6" stroke-width="1.5"/>${T(170, 25, 'CONSTAT AMIABLE', 14, 800, C.encre)}`
        + E(0, `<rect x="16" y="36" width="92" height="104" rx="10" fill="#E3EEFF"/>${T(62, 58, 'A · toi', 14, 800, '#0A5FD0')}<rect x="232" y="36" width="92" height="104" rx="10" fill="#FFF6CC"/>${T(278, 58, 'B · l’autre', 14, 800, '#8A5A0A')}`)
        + E(1, `${[74, 95, 116].map((y, i) => `<rect x="26" y="${y - 8}" width="13" height="13" rx="3" fill="#fff" stroke="#0A5FD0" stroke-width="2"/>${i < 2 ? `<path d="M28 ${y - 2} l3 4 l6 -8" stroke="#0A5FD0" stroke-width="2.4" fill="none"/>` : ''}<rect x="46" y="${y - 5}" width="${[50, 42, 48][i]}" height="7" rx="3.5" fill="#BBD3F7"/><rect x="242" y="${y - 8}" width="13" height="13" rx="3" fill="#fff" stroke="#8A5A0A" stroke-width="2"/>${i === 2 ? `<path d="M244 ${y - 2} l3 4 l6 -8" stroke="#8A5A0A" stroke-width="2.4" fill="none"/>` : ''}<rect x="262" y="${y - 5}" width="${[44, 50, 40][i]}" height="7" rx="3.5" fill="#EAD9A0"/>`).join('')}<rect x="116" y="36" width="108" height="104" rx="10" fill="${C.fond}"/><path d="M116 88 H224 M170 36 V122" stroke="#D3DAE4" stroke-width="22"/><rect x="132" y="80" width="34" height="17" rx="5" fill="${C.bleu}"/><rect x="172" y="52" width="17" height="34" rx="5" fill="#E0B100"/><path d="M165 74 l5 5 M172 68 l-2 -8 M162 84 l-7 -4" stroke="${C.rouge}" stroke-width="2.6" stroke-linecap="round"/>${T(170, 134, 'le croquis', 12, 750, C.label2)}`)
        + E(2, `<path d="M30 172 q12 -18 20 -3 t20 -4 t22 3" stroke="#0A5FD0" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M246 172 q12 -18 20 -3 t20 -4 t22 3" stroke="#8A5A0A" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M18 180 H106 M234 180 H322" stroke="#D9DEE6" stroke-width="1.6"/>${T(62, 198, 'signature A', 12, 700, C.label2)}${T(278, 198, 'signature B', 12, 700, C.label2)}`)
        + E(3, `<g transform="translate(138 154)"><rect width="64" height="42" rx="8" fill="${C.bleu}"/><path d="M2 5 L32 25 L62 5" stroke="#fff" stroke-width="3.4" fill="none" stroke-linejoin="round"/></g>${T(170, 214, 'à l’assureur, 5 jours', 12.5, 750, C.encre)}`));
    }
  },
  /* une frise : contrôle technique, points qui reviennent… (une ligne par parcours) */
  frise: {
    html(sp) {
      const L = sp.lignes || [], tit = L.some(l => l.titre), h = tit ? 104 : 92;
      return svg(340, L.length * h, L.map((ln, j) => { const y = j * h + (tit ? 48 : 30), n = ln.noeuds.length, x0 = 34, step = 272 / Math.max(1, n - 1);
        return `${ln.titre ? E(ln.e ?? j, T(12, j * h + 16, ln.titre, 15, 800, ln.couleur || C.encre, 'start')) : ''}<line x1="${x0}" y1="${y}" x2="${x0 + step * (n - 1)}" y2="${y}" stroke="#D9DEE6" stroke-width="7" stroke-linecap="round"/>`
          + ln.noeuds.map(([t, s, e], i) => { const x = x0 + i * step; return E(e ?? ln.e ?? i, `<circle cx="${x}" cy="${y}" r="22" fill="${ln.couleur || C.bleu}" stroke="#fff" stroke-width="3"/>${T(x, y + 6, t, t.length > 3 ? 13 : 17, 800, '#fff')}${s ? TL(i === 0 && s.length > 9 ? x - 26 : i === n - 1 && s.length > 9 ? x + 26 : x, y + 41, lignes(s, 13), 12.5, 700, C.label2, i === 0 && s.length > 9 ? 'start' : i === n - 1 && s.length > 9 ? 'end' : 'middle', 14) : ''}`); }).join('');
      }).join(''));
    }
  },
  /* excès de vitesse : l'écart au-dessus de la limite, et les points retirés */
  compteur: {
    html(sp) {
      const seg = sp.segments || [['< 20', '−1', '#FFD60A'], ['20–29', '−2', '#FFB020'], ['30–39', '−3', '#FF8A00'], ['40–49', '−4', '#FF5A1F'], ['≥ 50', '−6', '#E5141F']];
      const cx = 170, cy = 168, R = 132, a0 = Math.PI, da = Math.PI / seg.length;
      const arc = (i) => { const s = a0 + i * da + 0.015, e = a0 + (i + 1) * da - 0.015, p = (a, r) => `${cx + r * Math.cos(a)} ${cy + r * Math.sin(a)}`; return `M${p(s, R)} A${R} ${R} 0 0 1 ${p(e, R)} L${p(e, R - 46)} A${R - 46} ${R - 46} 0 0 0 ${p(s, R - 46)} Z`; };
      return svg(340, 182, seg.map(([l, p, c], i) => { const am = a0 + (i + 0.5) * da, sombre = ['#FFD60A', '#FFB020', '#C9D0DA'].includes(c); return E(sp.e ? sp.e[i] : i, `<path d="${arc(i)}" fill="${c}"/>${T(cx + (R + 17) * Math.cos(am), cy + (R + 17) * Math.sin(am) + 5, l, 12.5, 750, C.encre)}${T(cx + (R - 23) * Math.cos(am), cy + (R - 23) * Math.sin(am) + 6, p, 18, 800, sombre ? C.encre : '#fff')}`); }).join('') + T(cx, cy - 32, 'km/h', 17, 800, C.encre) + T(cx, cy - 13, 'au-dessus', 13, 650, C.label2) + T(cx, cy + 4, 'de la limite', 13, 650, C.label2));
    }
  },
  /* le pneu : profondeur des sculptures, coupure, sous-gonflage, pression */
  pneu: {
    html(sp) {
      const V = {
        usure: `<rect x="-46" y="-30" width="84" height="52" rx="7" fill="#2B2F36"/>${[-34, -16, 2, 20].map(x => `<rect x="${x - 4}" y="-30" width="9" height="30" fill="#EEF1F5"/><rect x="${x - 4}" y="-9" width="9" height="9" fill="#767D89"/>`).join('')}<path d="M45 -30 V-9 M41 -30 h8 M41 -9 h8" stroke="${C.rouge}" stroke-width="2.4"/>${T(-4, 16, sp.mm || '1,6 mm', 13, 800, '#FF8B82')}`,
        coupure: `<circle r="33" fill="#2B2F36"/><circle r="17" fill="#C9D0DA"/><path d="M-9 -29 l5 7 l-5 5 l7 7 M22 -20 l-5 6 l6 5" stroke="${C.rouge}" stroke-width="3.6" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`,
        gonflage: `<path d="M-46 22 Q-50 -28 -26 -30 L-20 -30 Q4 -28 0 22 Z" fill="#2B2F36"/><path d="M8 22 Q0 -14 22 -16 L32 -16 Q56 -14 48 22 Q28 28 8 22 Z" fill="#2B2F36"/><line x1="-54" y1="23" x2="58" y2="23" stroke="#9AA3AF" stroke-width="2.6"/>${T(-23, 4, '✓', 19, 800, '#5BE08B')}${T(28, 9, '✕', 17, 800, '#FF8B82')}`,
        pression: `<circle r="33" fill="#fff" stroke="#2B3445" stroke-width="5"/><path d="M-22 14 A26 26 0 1 1 22 14" stroke="#D9DEE6" stroke-width="6" fill="none"/><path d="M9 -22 A24 24 0 0 1 24 8" stroke="${C.vert}" stroke-width="6" fill="none"/><line x1="0" y1="0" x2="15" y2="-14" stroke="${C.rouge}" stroke-width="3.6" stroke-linecap="round"/><circle r="4.6" fill="#2B3445"/>${T(0, 23, 'bar', 11, 750, C.label2)}`
      };
      const N = { usure: [sp.usure || 'Usure', 'jamais sous 1,6 mm'], coupure: ['Coupures', 'et hernies : à changer'], gonflage: ['Sous-gonflage', 'il chauffe, il éclate'], pression: [sp.pression || 'Pression', 'à froid, chaque mois'] };
      const vues = sp.vues || ['usure', 'pression'], n = vues.length, w = 166, h = n > 2 ? 112 : 168, k = n > 2 ? 1 : 1.36;
      return svg(340, Math.ceil(n / 2) * (h + 6), vues.map((q, i) => { const x = 2 + (i % 2) * 170, y = 2 + Math.floor(i / 2) * (h + 6); return E(sp.e ? sp.e[i] : i, `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="18" fill="${C.fond}"/><g transform="translate(${x + w / 2} ${y + (n > 2 ? 38 : 66)}) scale(${k})">${V[q]}</g>${T(x + w / 2, y + h - 24, N[q][0], 14, 800)}${T(x + w / 2, y + h - 9, N[q][1], 11.5, 600, C.label2)}`); }).join(''));
    }
  },
  /* niveaux sous le capot (symboles du tableau de bord), puis ampoules et balais */
  niveaux: {
    html(sp) {
      const it = sp.items || [['temperature', 'Refroidissement', 0], ['laveglace', 'Lave-glace', 0], ['frein', 'Liquide de frein', 0], ['huile', 'Huile', 0]], S = { temperature: 'moteur froid', laveglace: 'à remplir souvent', frein: 'baisse : garagiste', huile: 'avec la jauge' };
      return grille(it.length, 98, (i, x, y, w, h) => rangee(x, y, w, h, { t: it[i][1], s: S[it[i][0]] }, it[i][2] ?? i, (cx, cy) => `<circle cx="${cx}" cy="${cy}" r="27" fill="#fff"/>${sym(it[i][0], cx, cy, '#2B3445', 1.5)}`));
    }
  },
  /* tuiles d'icônes (émoji), barrées si c'est interdit ; une tuile peut porter un panneau (« p ») à la place de l'émoji */
  icones: {
    html(sp) {
      const it = sp.items || [], n = it.length, im = x => (x.p ? panneau(x.p) : emoji(x.i));
      if (n > 3) return grille(n, 100, (i, x, y, w, h) => rangee(x, y, w, h, it[i], it[i].e ?? i, im(it[i])));
      const w = (340 - (n - 1) * 6) / n, nt = Math.max(...it.map(x => nomDe(x, w).length)), ns = Math.max(...it.map(x => detDe(x, w).length)); return svg(340, 182, it.map((x, i) => tuile(i * (w + 6), 1, w, 180, x, x.e ?? i, im(x), nt, ns)).join(''));
    }
  },
  /* des panneaux côte à côte, avec leur nom : quand la scène 3D ne les montre pas assez longtemps */
  panneaux: {
    html(sp) { const it = sp.items || [], n = Math.max(1, it.length), w = (340 - (n - 1) * 6) / n; return svg(340, 182, it.map((x, i) => tuile(i * (w + 6), 1, w, 180, x, x.e ?? i, panneau(x.p))).join('')); }
  },
  /* un barème : une ligne par cas, son badge (points, montant) */
  bareme: {
    html(sp) {
      const it = sp.items || [], h = it.length > 4 ? 42 : 52;
      return svg(340, it.length * h, it.map((x, i) => { const L = lignes(x.t, 25), y = i * h; return E(x.e ?? i, `<rect x="1" y="${y + 2}" width="338" height="${h - 6}" rx="16" fill="${C.fond}"/><text x="28" y="${y + h / 2}" font-size="24" text-anchor="middle" dominant-baseline="middle">${x.i || ''}</text>${TL(52, y + h / 2 + 4 - (L.length - 1) * 8, L, 14, 700, C.encre, 'start', 16)}<rect x="272" y="${y + h / 2 - 16}" width="58" height="30" rx="15" fill="${x.c || C.rouge}"/>${T(301, y + h / 2 + 5, x.b, 16, 800, '#fff')}`); }).join(''));
    }
  }
};

/* ---------- l'élément à l'écran ---------- */
export const Illu = {
  sp: null, el: null, root: null, shownK: false,
  mount(sc) {
    this.el = this.el || $('#illu'); if (!this.el) return;
    // « illu » : une illustration, ou plusieurs qui se suivent [{ p, fin, type… }]
    this.sc = sc; this.liste = sc && sc.illu ? [].concat(sc.illu) : []; this.pose(this.liste.find(q => (q.p ?? 0) <= 0) || this.liste[0]);
  },
  pose(sp) {
    this.sp = sp || null; if (!sp || !ILLU[sp.type]) { const sc = this.sc, L = this.liste; this.clear(); this.sc = sc; this.liste = L; return; }
    this.el.innerHTML = `<div class="illu-card t-${sp.type}">${ILLU[sp.type].html(sp)}</div>`;
    this.root = this.el.firstElementChild; this.shownK = false; this.cur = -2;
    this.el.hidden = true; this.el.classList.remove('on');
    this.apply(sp.suit || sp.etapes ? [] : null, -1);
  },
  clear() { this.el = this.el || $('#illu'); if (!this.el) return; this.el.innerHTML = ''; this.el.hidden = true; this.el.classList.remove('on'); this.sp = null; this.root = null; },
  /* l'illustration se pose entre la carte et les sous-titres, jamais sur la carte : sur un petit écran elle rétrécit,
     et s'il n'y a vraiment pas la place (longue liste), elle s'efface plutôt que de cacher le texte */
  place(top, bottom) {
    if (!this.el) this.el = $('#illu'); if (!this.el) return;
    // le dessin prend la place de la route, en plein écran : il part de sous la barre du haut (le titre s'efface)
    const barre = $('#s-cours .topbar'); if (barre && this.sp) top = Math.min(top, barre.getBoundingClientRect().bottom + 12);
    const room = bottom - top;
    this.el.style.setProperty('--haut', top + 'px'); this.el.style.top = top + 'px'; this.el.style.height = Math.max(0, room) + 'px';
    const ih = Math.max(64, Math.min(420, room - 10));      // l'image d'abord : elle prend toute la place libre
    this.el.style.setProperty('--ih', ih + 'px');
    this.el.classList.toggle('tight', room < 74); this.el.classList.toggle('small', ih < 116);
  },
  /* hauteur de l'illustration posée (0 si elle n'est pas à l'écran) : le décor 3D se cadre au-dessus */
  height() { if (!this.el || this.el.hidden || !this.root || this.el.classList.contains('tight')) return 0; return this.root.getBoundingClientRect().height; },
  onShow: null,
  show(on) {
    if (!this.el || !this.sp) return;
    if (on && this.el.hidden) { this.el.hidden = false; requestAnimationFrame(() => { this.el.classList.add('on'); if (this.onShow) this.onShow(); }); }
    else if (!on && !this.el.hidden) { this.el.classList.remove('on'); this.el.hidden = true; if (this.onShow) this.onShow(); }
  },
  /* éléments allumés : shown[e] (ou tous si null), l'élément en cours ressort */
  apply(shown, cur) {
    if (!this.root) return; const sp = this.sp, all = !shown;
    this.root.querySelectorAll('.ie').forEach(g => { const e = +g.dataset.e; const on = all || !!shown[e]; g.classList.toggle('on', on); g.classList.toggle('cur', cur >= 0 && e === cur); });
    const T2 = ILLU[sp.type];
    const n = all ? (sp.pas ? sp.pas.length - 1 : 99) : Math.max(-1, shown.lastIndexOf(true));
    if (T2.step && n !== this.cur) { this.cur = n; T2.step(this.root, n, sp); }
  },
  beat(sc, k, ctx, dur, revealAt) {
    if (this.sc !== sc) return;
    if ((this.liste || []).length > 1) { const q = k >= 999 ? this.liste[this.liste.length - 1] : this.liste.find(x => k >= (x.p ?? 0) && (x.fin === undefined || k < x.fin)); if (q && q !== this.sp) this.pose(q); }
    const sp = this.sp; if (!sp) return;
    this.show(k >= (sp.p ?? 0) && (sp.fin === undefined || k < sp.fin));
    if (k >= 999) { this.apply(null, -1); return; }
    if (sp.etapes) revealAt({ sync: sp.etapes }, k, ctx, dur, (sh, cur) => this.apply(sh, cur), 'illu');
  },
  items(shown, cur) { if (this.sp && this.sp.suit) this.apply(shown, cur); }
};
export const ILLU_TYPES = Object.keys(ILLU);
