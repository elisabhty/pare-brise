/* Point d'entrée : moteur 3D, contenu, écrans. */
import { $, texteSysteme, poseDiscret, but } from './util.js';
import { enseigne } from '../engine/modeles.js';
import { has3D, Engine } from './world.js';
import { Sound } from './sound.js';
import { Voice } from './voice.js';
import { setupScreens, drawPoster } from './screens.js';
import { setupExos } from './exos.js';
import { setupProfil, needsOnboarding } from './profil.js';
import { show, frames, toast } from './nav.js';
import { COURSES } from './content.js';
import { signsOfCourse } from './content.js';
import { prewarm } from './scenes.js';
import { nextCourse } from './progress.js';
import { setupRetour } from './retour.js';
import { lireLien } from './duel.js';

/* un seul bouton pour le silence : la voix des cours et les sons ensemble (dans le bus, un seul geste suffit) */
const bruyant = () => Sound.on || Voice.on;
function paintSound() {
  const on = bruyant();
  $('#soundBtn').innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9h3.6L12.5 5v14l-4.9-4H4Z"/>${on ? '<path d="M16 9a4.4 4.4 0 0 1 0 6M18.6 6.4a8 8 0 0 1 0 11.2"/>' : '<path d="m16.5 9.5 5 5M21.5 9.5l-5 5"/>'}</svg>`;
  $('#soundBtn').setAttribute('aria-label', on ? 'Tout mettre en silence' : 'Remettre la voix et les sons');
}

try { const P = window.Capacitor && window.Capacitor.Plugins; if (P && P.StatusBar) P.StatusBar.setStyle({ style: 'LIGHT' }); } catch (e) {}
texteSysteme(); poseDiscret();
const toit = () => enseigne(['niveau', 'annule', 'etranger'].includes(but()) ? 'PARE-BRISE' : 'AUTO-ÉCOLE'); toit(); document.addEventListener('pb:profil', toit);
paintSound();
$('#soundBtn').addEventListener('click', () => { Sound.init(); const on = !bruyant(); Sound.setOn(on); Voice.setOn(on); paintSound(); toast(on ? 'Voix et sons remis' : 'Silence : les cours restent sous-titrés', 2400); });
document.addEventListener('pb:voix', paintSound);
setupScreens();
setupExos();
setupRetour();
setupProfil({ done: () => show('salle'), enter: () => drawPoster() });
if (has3D) Engine.preload(COURSES.flatMap(c => signsOfCourse(c)).slice(0, 24));
lireLien();   // un défi envoyé par un ami : il attend l'accueil, même après l'arrivée
const start = location.hash.slice(1);
show(needsOnboarding() ? 'bienvenue' : ['salle', 'planning', 'parcours', 'entrainer', 'jourj', 'examen', 'exos', 'decodeur'].includes(start) ? start : 'salle');
// l'écran de chargement s'efface quand le premier écran est dessiné (la 3D comprise)
frames(2).then(() => { const sp = $('#splash'); if (!sp) return; sp.classList.add('out'); setTimeout(() => sp.remove(), 700); });
// pendant qu'on lit l'accueil, la 3D du prochain cours se prépare (compilation des shaders) : la séance démarrera sans attente
if (has3D) setTimeout(() => { prewarm(nextCourse()); Engine.prepare(); }, 1800);
