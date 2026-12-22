/* Série : un jour compte dès qu'on termine un cours, une série, un exercice 3D, un examen ou qu'on répond à une question. */
import { store } from './util.js';
import { iso, today, wd, relJour } from './dates.js';
import { streakOf, bestStreak, prochainJour } from './planning-core.js';

export const FLAME = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12.6 2.2c.4 2.6-.6 4.3-2 5.9-1.5 1.7-3.3 3.5-3.3 6.6A4.8 4.8 0 0 0 12 19.6a4.8 4.8 0 0 0 4.8-4.9c0-1.6-.6-2.8-1.4-3.9.1 1.3-.3 2.4-1.3 2.9.3-2.9-.4-5.9-1.5-11.5Z"/><path fill="#fff" fill-opacity=".55" d="M12 20.5c-1.9 0-3.3-1.4-3.3-3.2 0-1.9 1.4-2.9 2.6-4.3.3 1.3 1 2 1.9 2.4.2-.7.2-1.3.1-2 1.3 1 2 2.3 2 3.9 0 1.8-1.4 3.2-3.3 3.2Z"/></svg>';

const days = () => store.get('jours', []);
export function markActive() {
  const list = days(), t = iso(today());
  if (list.includes(t)) return;
  list.push(t); store.set('jours', list.slice(-500));
  try { document.dispatchEvent(new CustomEvent('pb:actif')); } catch (e) {}
}
const choisis = () => (store.get('plan', null) || {}).jours || null;   // les jours de révision du planning, s'il y en a un
export const streak = () => streakOf(days(), today(), choisis());
export const best = () => Math.max(bestStreak(days(), choisis()), streak());
/* aujourd'hui est-il un jour de révision ? et quand est le prochain (« demain », « jeudi ») ? */
export const jourPrevu = () => { const j = choisis(); return !j || !j.length || j.includes(wd(today())); };
export const prochaine = () => relJour(prochainJour(today(), choisis())).toLowerCase();
export const activeToday = () => days().includes(iso(today()));
export const joursActifs = () => days().slice();
export const activeCount = () => days().length;
/* le dernier jour actif avant aujourd'hui (AAAA-MM-JJ), ou null */
export const lastActive = () => { const t = iso(today()), l = days().filter(d => d < t).sort(); return l.length ? l[l.length - 1] : null; };
