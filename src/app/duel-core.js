/* Le lien d'un défi : « score.total.questions.pseudo ». Fonctions pures, testées. */
const PSEUDO = /^[a-z0-9_][a-z0-9._]{0,14}$/i;
export const code = ({ n, total, ids, de = '' }) => `${n}.${total}.${ids.join('~')}.${PSEUDO.test(de) ? de : ''}`;
/* un lien reçu est une donnée : on ne garde que ce qui a la bonne forme, et des questions que l'app connaît */
export function decode(txt, connue = () => true) {
  const m = /^(\d{1,2})\.(\d{1,2})\.([a-z0-9~-]{3,400})\.([^.].{0,14})?$/i.exec(String(txt || '')); if (!m) return null;
  const n = +m[1], total = +m[2], ids = [...new Set(m[3].split('~'))].filter(connue), de = m[4] && PSEUDO.test(m[4]) ? m[4] : '';
  return total >= 5 && total <= 20 && n <= total && ids.length === total ? { n, total, ids, de } : null;
}
