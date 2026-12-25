/* Le chemin : ce qui est fait, où l'on en est, ce qui vient (Elisa, 25 décembre 2026 : « c'est pas clair du tout, le suivi des leçons, l'ordre »).
   Une seule règle, la même pour le code et pour la conduite, et la même à l'accueil, sur la route, dans la liste et au planning.
   Une leçon se fait en deux temps : la vidéo, puis la pratique ; guidée, puis sans aide. Réussir le second vaut pour les deux.
   Une leçon ici : { id, titre, un, deux, refaire, relance, encours, part, t } ; un, deux : ces temps sont faits ; refaire : le second est raté,
   il reste à reprendre ; relance : raté un autre jour, on n'y est pas revenu aujourd'hui ; encours : commencée pour de vrai ; part : ce qui est
   entamé du premier temps, de 0 à 1 ; t : la dernière fois.
   Un bilan ferme chaque étape : { bilan: true }. Module pur : ni page, ni image. */
export const etat = l => (l.deux ? 'fait' : l.un ? 'moitie' : l.part > 0 ? 'entame' : 'todo');
/* l'anneau autour du numéro : vide, à moitié, plein */
export const part = l => (l.deux ? 1 : l.un ? 0.5 : Math.min(0.42, Math.max(0, l.part || 0) * 0.5));
/* le temps à faire maintenant : 1 ou 2 ; 0 quand tout est fait */
export const temps = l => (l.deux ? 0 : l.un ? 2 : 1);

/* Où il en est : la place dans la liste, -1 quand tout est fait.
   1. ce qu'il a commencé pour de vrai, le plus récent ; 2. la pratique ratée un autre jour, une fois par jour : l'accueil et la route disent donc
   la même chose (Karim : « l'accueil me propose mes erreurs, Cours me propose le bilan : je fais quoi d'abord ? ») ; 3. la première, dans l'ordre,
   qui n'est pas faite ; une pratique ratée ne retient personne, et un bilan non plus quand la suite est déjà commencée : il revient à la fin de
   l'étape d'après, avant le sien (Mireille : « le bilan de l'étape 1, on l'a oublié ? ») ; 4. ce qui reste à refaire. */
export function ici(L) {
  let b = -1; L.forEach((l, i) => { if (l.encours && !l.deux && (b < 0 || (l.t || 0) > (L[b].t || 0))) b = i; }); if (b >= 0) return b;
  const e = L.findIndex(l => l.relance && !l.deux && !l.bilan); if (e >= 0) return e;
  let loin = -1; L.forEach((l, i) => { if (!l.bilan && etat(l) !== 'todo') loin = i; });
  const i = L.findIndex((l, k) => !l.deux && !l.refaire && !(l.bilan && k < loin)); if (i >= 0) return L[i].bilan ? L.findIndex(l => l.bilan && !l.deux && (!l.refaire || l.relance)) : i;
  const r = L.findIndex(l => !l.deux && !l.bilan); return r >= 0 ? r : L.findIndex(l => !l.deux);
}
/* ce qui viendra après celle-ci ; null au bout du chemin. Depuis la leçon où il en est : ce qui lui sera vraiment proposé quand elle sera faite, donc
   aussi une leçon sautée. Depuis une autre, qu'il est allé regarder : la suivante, dans l'ordre. */
export function apres(L, i, la = ici(L)) {
  if (i !== la) return L.slice(i + 1).find(l => !l.deux) || null;
  const M = L.map((l, k) => (k === i ? { ...l, un: true, deux: true, refaire: false, relance: false, encours: false } : l)), j = ici(M); return j >= 0 ? L[j] : null;
}
/* tout ce qui reste, dans l'ordre où il sera proposé : d'ici jusqu'au bout. Le planning suit ce fil (Mireille : « il me met deux bilans avant mon cours »). */
export function fil(L, i = ici(L)) {
  const R = []; let M = L, k = i;
  while (k >= 0 && !R.includes(M[k].id)) { R.push(M[k].id); M = M.map((l, j) => (j === k ? { ...l, un: true, deux: true, refaire: false, relance: false, encours: false } : l)); k = ici(M); }
  return R;
}
/* le compte, le même partout : combien de leçons sont faites (les deux temps), sur combien ; les bilans n'en sont pas */
export const compte = L => { const V = L.filter(l => !l.bilan); return { n: V.filter(l => l.deux).length, sur: V.length }; };

/* les étapes : { id, num, nom, lecons, faites, total, etat } ; les bilans sont dans l'étape, mais ne comptent pas comme une leçon */
export function etapes(E, L, i = ici(L)) {
  const la = i >= 0 ? L[i].id : null;
  return E.map((e, k) => {
    const lecons = e.ids.map(id => L.find(l => l.id === id)).filter(Boolean), vraies = lecons.filter(l => !l.bilan), faites = vraies.filter(l => l.deux).length;
    return { id: e.id, num: k + 1, nom: e.nom, lecons, faites, total: vraies.length, etat: lecons.every(l => l.deux) ? 'fait' : lecons.some(l => l.id === la) ? 'ici' : 'todo' };
  });
}
/* ce qu'il reste, sur la ligne d'une leçon ; rien quand il n'y a rien à dire */
export const reste = (l, noms) => (l.bilan ? (l.refaire ? 'À refaire' : '') : etat(l) === 'moitie' ? `${noms[1]} ${l.refaire ? 'à refaire' : 'à faire'}` : etat(l) === 'entame' ? 'Commencé' : '');

/* le bilan d'une étape : dix questions de ses cours, un cours après l'autre, et dans chacun celle qu'il sait le moins bien d'abord.
   parCours : [{ ids: [{ id, box, r }] }] ; box : la boîte de révision (0 : ratée), r : au hasard, pour départager */
export const N_BILAN = 10, BILAN_OK = 8;
export function questionsBilan(parCours, n = N_BILAN) {
  const F = parCours.map(c => c.ids.slice().sort((a, b) => (a.box ?? 1) - (b.box ?? 1) || a.r - b.r)), R = [];
  for (let k = 0; R.length < n && F.some(f => f.length); k++) { const f = F[k % F.length]; if (f.length) R.push(f.shift().id); }
  return R;
}
