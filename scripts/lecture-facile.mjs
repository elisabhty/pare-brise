// « Lecture facile » : tout le texte grandit d'un cran, partout, dans les mêmes proportions (11 → 13, 12 → 13, 13 → 15, 15 → 17, 17 → 20 ;
// au-dessus de 20, un titre reste comme il est). Les règles sont tirées de la feuille de styles à la construction : aucune n'est écrite à la
// main, donc aucun texte n'est oublié. On recopie toutes les tailles, même celles qui ne changent pas : l'ordre et la priorité des règles restent les mêmes.
export const CRANS = { 11: 13, 12: 13, 13: 15, 15: 17, 17: 20 };
const cran = px => CRANS[px] || px;

/* coupe un texte sur un séparateur, sans entrer dans les parenthèses, les crochets ni les guillemets */
export function coupe(s, sep) {
  const L = []; let n = 0, q = '', d = 0;
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (q) { if (c === q && s[i - 1] !== '\\') q = ''; continue; }
    if (c === '"' || c === "'") q = c; else if (c === '(' || c === '[') n++; else if (c === ')' || c === ']') n--; else if (c === sep && !n) { L.push(s.slice(d, i)); d = i + 1; }
  }
  L.push(s.slice(d)); return L.map(x => x.trim()).filter(Boolean);
}
/* les blocs d'un niveau : [{ tete, corps }] */
function blocs(css) {
  const L = []; let i = 0;
  while (i < css.length) {
    let j = i, q = '', p = 0;
    for (; j < css.length; j++) { const c = css[j]; if (q) { if (c === q && css[j - 1] !== '\\') q = ''; continue; } if (c === '"' || c === "'") q = c; else if (c === '(') p++; else if (c === ')') p--; else if (!p && (c === '{' || c === ';')) break; }
    if (j >= css.length) break;
    if (css[j] === ';') { i = j + 1; continue; }                                    // @import, @charset
    const tete = css.slice(i, j).trim(); let n = 1, k = j + 1; q = '';
    for (; k < css.length && n; k++) { const c = css[k]; if (q) { if (c === q && css[k - 1] !== '\\') q = ''; continue; } if (c === '"' || c === "'") q = c; else if (c === '{') n++; else if (c === '}') n--; }
    L.push({ tete, corps: css.slice(j + 1, k - 1) }); i = k;
  }
  return L;
}
/* la taille donnée par une règle (font-size, ou le raccourci font), en « lecture facile » */
function taille(corps) {
  let v = null;
  for (const d of coupe(corps, ';')) {
    const m = /^(font-size|font)\s*:\s*([\s\S]+)$/.exec(d); if (!m) continue;
    const imp = /!important/.test(m[2]) ? '!important' : '', val = m[2].replace('!important', '').trim();
    if (m[1] === 'font-size') { const px = /^([\d.]+)px$/.exec(val); v = (px ? cran(+px[1]) + 'px' : val) + imp; continue; }
    if (/^(inherit|initial|unset)$/.test(val)) { v = val + imp; continue; }
    const px = /(?:^|\s)([\d.]+)px(?:\/|\s|$)/.exec(val); if (px) v = cran(+px[1]) + 'px' + imp;
  }
  return v;
}
const prefixe = s => (/^html(?![\w-])/.test(s) ? s.replace(/^html/, 'html.lf') : /^:root(?![\w-])/.test(s) ? s.replace(/^:root/, ':root.lf') : 'html.lf ' + s);
export function lectureFacile(css) {
  const lire = src => blocs(src).map(({ tete, corps }) => {
    if (/^@(media|supports)/.test(tete)) { const r = lire(corps); return r ? `${tete}{${r}}` : ''; }
    if (tete[0] === '@') return '';                                                // polices, animations
    const v = taille(corps); if (!v) return '';
    const S = coupe(tete, ',').filter(s => !/^html\.lf|\.lf\b/.test(s)); if (!S.length) return '';
    return `${S.map(prefixe).join(',')}{font-size:${v}}`;
  }).join('');
  return lire(css.replace(/\/\*[\s\S]*?\*\//g, ''));
}
