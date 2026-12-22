/* D'où viennent les erreurs, cours par cours : du plus coûteux au moins coûteux. */
import { course } from './content.js';

/* lignes : [{ cours, ok }] → [{ c, n }] du plus coûteux au moins coûteux */
export function erreursParCours(lignes) {
  const n = {};
  (lignes || []).forEach(l => { if (l && l.ok === false && l.cours && course(l.cours)) n[l.cours] = (n[l.cours] || 0) + 1; });
  return Object.entries(n).sort((a, b) => b[1] - a[1]).map(([id, k]) => ({ c: course(id), n: k }));
}
