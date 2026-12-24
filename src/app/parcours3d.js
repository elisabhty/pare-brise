/* Le parcours en 3D, côté app : l'état des 35 étapes, l'accueil (Plot de face, dans son cabriolet) et le survol de l'onglet Cours
   (on glisse de borne en borne). Le moteur est dans engine/monde.js. */
import { $, store, haptic, calme } from './util.js';
import { has3D, Engine } from './world.js';
import { COURSES } from './content.js';
import { courseState, nextCourse, doneCount } from './progress.js';
import { Sound } from './sound.js';

export const MONDE = has3D ? Engine.get('monde') : null;
/* le paysage de chaque étape, d'après ce dont parle le cours */
const BIOMES = {
  panneaux: 'ville', vitesses: 'campagne', priorites: 'ville', distances: 'campagne', alcool: 'village', 'carrefours-feux': 'ville', marquages: 'ville', depassement: 'campagne', 'arret-stationnement': 'ville', autoroute: 'campagne',
  'usagers-vulnerables': 'village', 'cyclistes-edpm': 'ville', 'poids-lourds-2rm': 'campagne', 'vehicules-prioritaires': 'ville', 'nuit-eclairage': 'foret', intemperies: 'neige', 'montagne-tunnels-pn': 'montagne', 'fatigue-distractions': 'campagne', 'drogues-medicaments': 'village', 'permis-points': 'ville',
  'poste-conduite': 'campagne', 'securite-passagers': 'village', entretien: 'foret', 'aides-conduite': 'campagne', 'premiers-secours': 'village', 'papiers-assurance': 'ville', infractions: 'ville', ecoconduite: 'foret', 'vehicules-propres': 'campagne', 'changer-direction-voie': 'ville',
  'placement-chaussee': 'ville', 'intersections-complexes': 'ville', 'anticiper-dangers': 'campagne', 'controles-vehicule': 'village', 'demarches-conducteur': 'ville'
};
export const rangActuel = () => (doneCount() >= COURSES.length ? COURSES.length - 1 : COURSES.indexOf(nextCourse()));
const liste = () => { const i0 = rangActuel(); return COURSES.map((c, i) => ({ biome: BIOMES[c.id] || 'campagne', etat: courseState(c.id).done ? 'fait' : i === i0 ? 'cours' : 'todo' })); };

/* Met le monde à jour. Si l'élève a terminé un cours depuis la dernière fois, Plot roule jusqu'à la nouvelle borne sous ses yeux. */
export function majMonde({ roule = false } = {}) {
  if (!MONDE) return 0;
  { const d = new Date(); MONDE.heure(!store.get('profil', null) ? 13 : typeof window !== 'undefined' && window.__heure !== undefined ? window.__heure : d.getHours() + d.getMinutes() / 60); }   // dehors, il est l'heure qu'il est
  const i = rangActuel(), vu = store.get('mondeVu', null), avance = roule && vu !== null && vu < i;
  MONDE.charger(liste(), i, avance ? vu : i);
  if (!roule) return 0;
  if (vu !== i) store.set('mondeVu', i);
  if (!avance) return 0;
  setTimeout(() => { haptic('heavy'); Sound.ui('whoosh'); MONDE.rouler(i).then(() => { haptic('ok'); Sound.ui('ok'); MONDE.plot.joue('coucou'); }); }, calme() ? 0 : 850);
  return i - vu;
}

/* une leçon vient de finir : on quitte la route de la leçon pour celle des 35 cours, et la borne de ce cours devient verte */
export function borneFinie(cid) {
  if (!MONDE) return Promise.resolve(); const i = COURSES.findIndex(c => c.id === cid), l = liste(); l[i].etat = 'cours'; MONDE.heure(typeof window !== 'undefined' && window.__heure !== undefined ? window.__heure : new Date().getHours());
  MONDE.charger(l, i, i); return MONDE.termine(i, calme());
}

/* glisser sur la 3D sans bloquer le défilement de la page : à l'horizontale, on tourne (ou on avance) ; à la verticale, la page défile */
function geste(v, { debut, bouge, fin, touche }) {
  let x0 = 0, y0 = 0, px = 0, py = 0, id = null, loin = false;
  v.addEventListener('pointerdown', e => { if (e.target.closest('button,a,input')) return; id = e.pointerId; x0 = px = e.clientX; y0 = py = e.clientY; loin = false; debut && debut(); });
  v.addEventListener('pointermove', e => { if (e.pointerId !== id) return; if (!loin && Math.hypot(e.clientX - x0, e.clientY - y0) > 7) { loin = true; try { v.setPointerCapture(id); } catch (x) {} } if (loin) bouge(e.clientX - px, e.clientY - py); px = e.clientX; py = e.clientY; });
  const up = e => { if (e.pointerId !== id) return; id = null; fin && fin(); if (!loin && e.type === 'pointerup') touche(e.clientX, e.clientY); };
  v.addEventListener('pointerup', up); v.addEventListener('pointercancel', up);
}

/* l'accueil : on tourne autour de la voiture ; toucher Plot le fait réagir */
export function lierAccueil(surPlot) {
  const v = $('#v-salle'); if (!v || !MONDE) return;
  geste(v, { debut: () => MONDE.tire(true), bouge: dx => MONDE.tourne(dx), fin: () => MONDE.tire(false), touche(x, y) {
    const s = Engine.screenOf(MONDE.plot.g, 0.9); if (Math.hypot(s.x - x, s.y - y) > 105) return;
    haptic(); Sound.ui('tick'); MONDE.plot.joue(['joie', 'pouce', 'surprise', 'coucou'][Math.floor(Math.random() * 4)]); surPlot && surPlot();
  } });
}
/* l'onglet Cours : la route défile de haut en bas sous le doigt, une étape au centre ; toucher une borne y va, la toucher encore l'ouvre */
export function lierSurvol({ choisir, ouvrir }) {
  const v = $('#v-parcours'); if (!v || !MONDE) return;
  let i0 = -1;
  MONDE.auBord = i => { if (i === i0) return; const premier = i0 < 0; i0 = i; if (!premier) { haptic(); Sound.ui('tick'); } choisir(i); };
  geste(v, { debut: () => MONDE.tire(true), bouge: (dx, dy) => MONDE.glisse(-dy), fin: () => MONDE.tire(false), touche(x, y) { const i = MONDE.borneA(x, y, Engine.projette); if (i < 0) return; if (i === i0) { ouvrir(i); return; } haptic(); MONDE.versBorne(i); } });
  return { oublie() { i0 = -1; } };
}
