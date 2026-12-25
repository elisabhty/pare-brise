/* Point d'entrée : moteur 3D, contenu, écrans. */
import { $, texteSysteme, poseDiscret, but } from './util.js';
import { enseigne } from '../engine/modeles.js';
import { has3D, Engine } from './world.js';
import { setupScreens, drawPoster } from './screens.js';
import { setupExos } from './exos.js';
import { setupProfil, needsOnboarding } from './profil.js';
import { show, frames } from './nav.js';
import { COURSES } from './content.js';
import { signsOfCourse } from './content.js';
import { prewarm } from './scenes.js';
import { nextCourse } from './progress.js';
import { setupRetour } from './retour.js';
import { setupVolant } from './auvolant.js';
import { lireLien } from './duel.js';

try { const P = window.Capacitor && window.Capacitor.Plugins; if (P && P.StatusBar) P.StatusBar.setStyle({ style: 'LIGHT' }); } catch (e) {}
texteSysteme(); poseDiscret();
const toit = () => enseigne(['niveau', 'annule', 'etranger'].includes(but()) ? 'PARE-BRISE' : 'AUTO-ÉCOLE'); toit(); document.addEventListener('pb:profil', toit);
setupScreens();
setupExos();
setupVolant();
setupRetour();
/* il est là pour conduire : l'appli s'ouvre sur ses leçons de conduite, pas sur les cours du code */
const maison = () => (has3D && but() === 'conduire' ? 'conduire' : 'salle');
setupProfil({ done: () => show(maison()), enter: () => drawPoster() });
if (has3D) Engine.preload(COURSES.flatMap(c => signsOfCourse(c)).slice(0, 24));
lireLien();   // un défi envoyé par un ami : il attend l'accueil, même après l'arrivée
const start = location.hash.slice(1);
show(needsOnboarding() ? 'bienvenue' : ['salle', 'planning', 'parcours', 'entrainer', 'conduire', 'jourj', 'examen', 'exos', 'decodeur'].includes(start) ? start : maison());
// l'écran de chargement s'efface quand le premier écran est dessiné (la 3D comprise)
frames(2).then(() => { const sp = $('#splash'); if (!sp) return; sp.classList.add('out'); setTimeout(() => sp.remove(), 700); });
// pendant qu'on lit l'accueil, la 3D du prochain cours se prépare (compilation des shaders) : la séance démarrera sans attente
if (has3D) setTimeout(() => { prewarm(nextCourse()); Engine.prepare(); }, 1800);
