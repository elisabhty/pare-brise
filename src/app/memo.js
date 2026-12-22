/* Une ligne de fiche mémo, la même partout (fiche du cours, fin du cours) : le panneau, le pictogramme du médicament, le numéro
   quand l'ordre compte, sinon un point ; puis la chose à savoir et sa règle. */
import { esc, fr } from './util.js';
import { sign } from './signs.js';

const COUL = { jaune: '#FFD21F', orange: '#FF8A1F', rouge: '#E5263F' };
/* les triangles des boîtes de médicaments : leur couleur dit le niveau de danger */
export const picto = c => `<svg viewBox="0 0 100 92" role="img" aria-label="Pictogramme ${esc(c)}"><path d="M50 7 95 85H5Z" fill="${COUL[c] || COUL.jaune}" stroke="#1B212B" stroke-width="6" stroke-linejoin="round"/><path d="M28 72V60.5l7-2.6 5.4-10.4q1-1.9 3.2-1.9h12.8q2.2 0 3.2 1.9l5.4 10.4 7 2.6V72Z" fill="${c === 'rouge' ? '#fff' : '#1B212B'}"/><circle cx="38" cy="72.6" r="5.4" fill="${c === 'rouge' ? '#fff' : '#1B212B'}" stroke="${COUL[c]}" stroke-width="2.4"/><circle cx="62" cy="72.6" r="5.4" fill="${c === 'rouge' ? '#fff' : '#1B212B'}" stroke="${COUL[c]}" stroke-width="2.4"/></svg>`;
export const memoLi = m => `<li>${m.panneau ? sign(m.panneau) : m.picto ? picto(m.picto) : m.n ? `<i class="memo-n num">${m.n}</i>` : '<i class="memo-dot"></i>'}<b>${fr(m.texte)}</b><span>${fr(m.tag || '')}</span></li>`;
