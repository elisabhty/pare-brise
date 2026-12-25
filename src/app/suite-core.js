/* Ce que propose l'accueil, selon où en est l'élève, sans DOM (testé à part). Un seul titre, un seul bouton plein.
   La règle de la route : ce qui est commencé, puis ce qu'on est en train d'oublier, puis du neuf ; et l'app sait dire « c'est fini pour aujourd'hui ».

   L'état reçu : { jj: { etape, j, heure, neph, resa }, but, pointFait, enRoute, coursEnCours, finie, rdv, absence, actif, sues, dues, rappelFait,
     reprise: { num, titre, n } | null, repriseFaite, plan (l'activité du jour, déjà mise en mots) | null, pratique, coursVus, coursTotal,
     bilan: { num, nom, refaire, reste (questions, s'il l'a quitté en route) } | null (le bilan de l'étape qu'il vient de finir), erreurs, erreursFaites, blancFait, dernier (sur 40) | null, reussis, pret, prochain,
     conduite: { rang, total, titre, part, fini, commence } | null (ses leçons de conduite) }
   Ce qu'il renvoie : { k (quoi lancer), sur, titre, mot, note, lien: [mot, k], part, barre, geant, sobre (ni semaine, ni flamme) } */
import { N_BILAN } from './chemin-core.js';
const pl = (n, m) => `${n} ${m}${n > 1 ? 's' : ''}`;
const cap = s => s[0].toUpperCase() + s.slice(1);
export const N_RAPPEL = 6, N_RETOUR = 3;
/* une question de pratique dure un peu plus d'une demi-minute, correction comprise */
export const minutes = n => Math.max(1, Math.round(n * 0.6));
const BARRE = { a: 35 / 40, n: 35 };

export function suite(s = {}) {
  const r = quoi(s), d = s.dernier; if (r.part === undefined && d != null && s.coursTotal > 0 && s.coursVus >= s.coursTotal) Object.assign(r, { part: d / 40, barre: BARRE });   // tous les cours vus : l'arc va de 0 à 40
  return r;
}
const bilan = b => ({ k: 'bilan', sur: `Étape ${b.num} · ${b.reste ? `reste ${pl(b.reste, 'question')}` : `${N_BILAN} questions`}`, titre: `Bilan : ${b.nom}`, mot: b.reste ? 'Reprendre le bilan' : b.refaire ? 'Refaire le bilan' : 'Commencer' });
function quoi(s) {
  const jj = s.jj || {}, err = s.erreurs || 0;
  // 1. l'examen, tout près : de moins en moins à faire
  if (jj.etape === 'jourj') return { k: 'jourj', sur: jj.heure ? 'C’est aujourd’hui' : '', titre: jj.heure || 'C’est aujourd’hui !', geant: !!jj.heure, mot: 'Mes affaires', lien: ['Respirer une minute', 'respirer'], sobre: true };
  if (jj.etape === 'resultat') return { k: 'jourj', sur: 'Ton examen est passé', titre: 'Alors, ce code ?', mot: 'Noter mon résultat', sobre: true };
  if (jj.etape === 'attente' && jj.j === 1) return { k: 'jourj', sur: `Demain${jj.heure ? ` · ${jj.heure}` : ''}`, titre: 'Le travail est fait', mot: 'Mes affaires', lien: s.sues >= 5 ? ['5 questions que tu sais', 'sues'] : ['Respirer une minute', 'respirer'], sobre: true };
  if (jj.etape === 'reussi' && !s.encore) return { k: null, sur: 'Tu n’as plus besoin de moi pour le code', titre: 'Code en poche !', lien: ['Continuer quand même', 'encore'], sobre: true };

  // 2. ce qui est commencé
  if (s.enRoute) return { k: 'pratique' };
  if (s.but === 'niveau' && !s.pointFait) return { k: 'point', sur: '20 questions', titre: 'Faire le point', mot: s.pointEnCours ? 'Reprendre' : 'Commencer' };
  if (s.coursEnCours) return { k: 'cours' };
  if (s.bilan && s.bilan.reste) return bilan(s.bilan);

  // 3. c'est fait pour aujourd'hui : plus de bouton plein, et la suite est dite
  if (s.finie && !s.encore) { const n = suite(Object.assign({}, s, { encore: true })), d = s.rdv || 'demain', t = n.k === 'cours' || n.k === 'pratique' ? (s.prochain || {}).titre : n.titre; return { k: null, sur: 'C’est fait ✓', titre: `À ${d.replace(/ \d.*$/, '')} !`, note: t ? `${cap(d.replace(/ \d.*$/, ''))} : ${t}` : '', lien: ['Continuer', 'encore'], fini: true }; }

  // 4. le retour : trois questions qu'il sait, avant tout le reste
  if (s.absence >= 3 && !s.actif && s.sues >= N_RETOUR) return { k: 'retour', sur: `${N_RETOUR} questions que tu savais`, titre: 'On repart d’ici', mot: 'Commencer', sobre: true, retour: true };

  // 5. les trois derniers jours, et l'examen raté
  const tout = s.coursTotal > 0 && s.coursVus >= s.coursTotal;
  if (jj.etape === 'attente' && jj.j <= 3) {
    if (jj.j === 3 && tout && !s.blancFait) return { k: 'blanc', sur: 'Dans 3 jours', titre: 'Dernier examen blanc', mot: 'Commencer' };
    if (err && !s.erreursFaites) return { k: 'erreurs', sur: `Dans ${jj.j} jours · ${minutes(Math.min(10, err))} min`, titre: 'Tes erreurs d’abord', mot: 'Commencer' };
  }
  if (jj.etape === 'rate' && err && !s.erreursFaites) return { k: 'erreurs', sur: `${pl(Math.min(10, err), 'question')} · ${minutes(Math.min(10, err))} min`, titre: 'Tes erreurs d’abord', mot: 'Commencer' };

  // il vient pour conduire : sa prochaine leçon au volant, et le code juste à côté
  const cd = s.conduite;
  if (s.but === 'conduire' && cd && !cd.fini) return { k: 'conduire', sur: cd.permis ? 'Toutes les leçons sont faites' : cd.total ? `Conduire · leçon ${cd.rang}` : 'Leçons de conduite', titre: cd.titre, mot: !cd.total ? 'Choisir ma boîte' : cd.commence ? 'Continuer' : 'Commencer', lien: ['Apprendre le code', 'code'], part: cd.part || 0 };

  // 6. ce qu'il oublie : la pratique ratée la veille (une fois par jour, elle ne bloque jamais la suite), ou les questions dues
  if (s.reprise && !s.repriseFaite) return { k: 'reprise', sur: `Cours ${s.reprise.num} · ${pl(s.reprise.n, 'erreur')}`, titre: s.reprise.titre, mot: s.reprise.n > 1 ? 'Refaire mes erreurs' : 'Refaire mon erreur' };
  const aCombler = tout && s.dernier != null && s.dernier < 37 && err && !s.erreursFaites;   // après un examen blanc, ses erreurs d'abord
  if (s.dues >= 3 && !s.rappelFait && !s.repriseFaite && !aCombler) { const n = Math.min(N_RAPPEL, s.dues); return { k: 'rappel', sur: `${n} questions · ${minutes(n)} min`, titre: 'Tu t’en souviens ?', mot: 'Commencer' }; }

  // 7. du neuf : le planning, la pratique d'un cours vu, puis le prochain cours
  if (s.plan) return Object.assign({ k: 'plan', mot: 'Commencer' }, s.plan);
  if (s.pratique) return { k: 'pratique' };
  if (s.bilan) return bilan(s.bilan);
  if (!tout) return { k: 'cours' };

  // 8. tous les cours sont vus
  const d = s.dernier;
  if (d == null) return { k: 'blanc', sur: '40 questions · 20 min', titre: 'Examen blanc', mot: 'Commencer' };
  if (s.pret && s.but !== 'niveau') return jj.resa ? { k: 'blanc', sur: jj.j ? `J-${jj.j}` : `${d} sur 40`, titre: 'Garde le rythme', mot: 'Faire un examen blanc' } : { k: 'jourj', sur: 'Trois examens blancs réussis', titre: 'Tu as le niveau', mot: jj.neph === 'oui' ? 'Réserver ma place' : 'Demander mon numéro' };
  const refaire = d < 37 && err && !s.erreursFaites, faire = refaire ? { k: 'erreurs', mot: err > 1 ? 'Refaire mes erreurs' : 'Refaire mon erreur' } : { k: 'blanc', mot: 'Faire un examen blanc' };
  const reste = Math.max(1, 3 - (s.reussis || 0));
  return Object.assign(faire, { sur: `${d} sur 40`, titre: d < 35 ? `${pl(35 - d, 'point')} à gagner` : d < 37 ? 'Ça passe de justesse' : reste > 1 ? `Encore ${reste} comme ça` : 'Encore un comme ça' });
}

/* ce que dit la semaine à VoiceOver */
export function direSemaine(jours, faitAuj) { return `Ma semaine : ${jours ? pl(jours, 'jour').replace(/$/, jours > 1 ? ' faits' : ' fait') : 'aucun jour fait'}${faitAuj ? ', dont aujourd’hui' : ', aujourd’hui à faire'}. Ouvrir mon planning.`; }
