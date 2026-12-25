/* Le parcours en 3D, côté app : l'état de chaque arrêt, l'accueil (Plot de face, dans son cabriolet) et le survol de l'onglet Cours
   (on glisse de borne en borne). Le moteur est dans engine/monde.js. */
import { $, store, haptic, calme } from './util.js';
import { has3D, Engine } from './world.js';
import { ETAPES } from './content.js';
import { chemin } from './parcours.js';
import { Sound } from './sound.js';

export const MONDE = has3D ? Engine.get('monde') : null;
/* le paysage de chaque étape, d'après ce dont parle le cours */
const BIOMES = {
  // de la ville à la mer : chaque étape a son paysage, et on sent qu'on avance
  panneaux: 'ville', marquages: 'ville', vitesses: 'campagne',
  priorites: 'ville', 'carrefours-feux': 'ville', 'intersections-complexes': 'ville', 'changer-direction-voie': 'village',
  'placement-chaussee': 'campagne', distances: 'campagne', depassement: 'campagne', autoroute: 'campagne', 'arret-stationnement': 'ville',
  'usagers-vulnerables': 'village', 'cyclistes-edpm': 'village', 'poids-lourds-2rm': 'campagne', 'vehicules-prioritaires': 'ville', 'anticiper-dangers': 'campagne',
  'nuit-eclairage': 'foret', intemperies: 'neige', 'montagne-tunnels-pn': 'montagne',
  'poste-conduite': 'foret', 'securite-passagers': 'village', alcool: 'village', 'drogues-medicaments': 'campagne', 'fatigue-distractions': 'campagne', 'premiers-secours': 'village',
  entretien: 'foret', 'controles-vehicule': 'campagne', 'aides-conduite': 'campagne', ecoconduite: 'foret', 'vehicules-propres': 'ville',
  'permis-points': 'village', infractions: 'mer', 'papiers-assurance': 'mer', 'demarches-conducteur': 'mer'
};
/* les arrêts de la route, dans l'ordre : chaque cours, puis le bilan de son étape ; un portique annonce chaque étape */
const liste = (C = chemin()) => C.L.map((l, k) => { const e = ETAPES.find(x => (l.bilan ? 'bilan:' + x.id === l.id : x.cours.some(c => c.id === l.id))), bio = l.bilan ? BIOMES[e.cours[e.cours.length - 1].id] : BIOMES[l.id]; return { id: l.id, num: l.num || 0, bilan: !!l.bilan, biome: bio || 'campagne', etat: k === C.i ? 'cours' : l.deux ? 'fait' : l.un ? 'moitie' : 'todo', portique: !l.bilan && e.cours[0].id === l.id ? [`Étape ${e.num}`, e.nom] : null }; });
/* où il en est, en numéro d'arrêt (tout est fait : le dernier) */
export const rangActuel = () => { const C = chemin(); return C.i >= 0 ? C.i : C.L.length - 1; };

/* Met le monde à jour. Si l'élève a avancé depuis la dernière fois, Plot roule jusqu'à sa nouvelle borne sous ses yeux. */
export function majMonde({ roule = false, de = -1 } = {}) {
  if (!MONDE) return 0;
  { const d = new Date(); MONDE.heure(!store.get('profil', null) ? 13 : typeof window !== 'undefined' && window.__heure !== undefined ? window.__heure : d.getHours() + d.getMinutes() / 60); }   // dehors, il est l'heure qu'il est
  MONDE.calme = calme(); const l = liste(), i = rangActuel(); if (de >= 0) { l[de].etat = 'cours'; l[i].etat = 'todo'; MONDE.charger(l, i, de); MONDE.attend(de); return i - de; } const vu = l.findIndex(x => x.id === store.get('mondeVu', null)), avance = roule && vu >= 0 && vu < i;
  MONDE.charger(l, i, avance ? vu : i);
  if (!roule) return 0;
  if (vu !== i) store.set('mondeVu', l[i].id);
  if (!avance) return 0;
  setTimeout(() => { haptic('heavy'); Sound.ui('whoosh'); MONDE.rouler(i).then(() => { haptic('ok'); Sound.ui('ok'); MONDE.plot.joue('coucou'); }); }, calme() ? 0 : 850);
  return i - vu;
}

/* une leçon vient de finir : on quitte la route de la leçon pour celle du parcours, et la borne de ce cours se remplit (à moitié, tant que
   la pratique attend) */
/* aller voir une borne : la caméra y file ; mouvement réduit : l'image fond, sans glisser */
export const versBorne = i => { if (!MONDE) return; if (calme()) { if (Engine.xfade) Engine.xfade(420); MONDE.versBorne(i, 0); } else MONDE.versBorne(i); };
export function borneFinie(cid) {
  if (!MONDE) return Promise.resolve(); const l = liste(), i = l.findIndex(c => c.id === cid), C = chemin(), e = C.L[i].deux ? 'fait' : 'moitie'; l[i].etat = 'cours'; MONDE.heure(typeof window !== 'undefined' && window.__heure !== undefined ? window.__heure : new Date().getHours());
  MONDE.calme = calme(); MONDE.charger(l, i, i); return MONDE.termine(i, calme(), e);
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
/* l'onglet Cours : de haut en bas, la route défile sous le doigt ; de côté, ce sont des pages : un balayage, un cours, même quand on balaie fort
   (Lina : « j'ai vu le 2, puis c'est parti tout seul au 3 »). Toucher une borne y va, la toucher encore l'ouvre */
const PAGE = 230, TOURNE = 0.17;   // le doigt : une page entière ; à partir d'où elle se tourne
export function lierSurvol({ choisir, ouvrir }) {
  const v = $('#v-parcours'); if (!v || !MONDE) return;
  let i0 = -1, vol = -1, sx = 0, sy = 0, dx = 0, cote = null, de = -1;   // cote : le sens du geste, choisi au départ ; de : l'arrêt d'où il part ; vol : on file vers un arrêt précis ; ceux qu'on dépasse ne changent pas le tableau
  MONDE.auBord = i => { if (i === i0) return; if (vol >= 0) { if (i !== vol) return; vol = -1; i0 = i; return; } const premier = i0 < 0; i0 = i; if (!premier) { haptic(); Sound.ui('tick'); } choisir(i); };
  const file = i => { if (i !== i0) { haptic(); Sound.ui('tick'); choisir(i); } vol = i === i0 ? -1 : i; versBorne(i); };
  geste(v, { debut: () => { de = vol >= 0 ? vol : i0; vol = -1; sx = sy = dx = 0; cote = null; MONDE.tire(true); },
    bouge: (x, y) => { sx += Math.abs(x); sy += Math.abs(y); dx += x; if (cote === null) cote = sx > sy * 1.2; if (!cote) MONDE.glisse(-y); else if (de >= 0) MONDE.page(de, Math.max(-1, Math.min(1, -dx / PAGE))); },
    fin: () => { MONDE.tire(false); if (cote && de >= 0) { const k = -dx / PAGE; file(Math.max(0, Math.min(chemin().L.length - 1, de + (Math.abs(k) > TOURNE ? Math.sign(k) : 0)))); } }, touche(x, y) { const i = MONDE.borneA(x, y, Engine.projette); if (i < 0) return; if (i === i0) { ouvrir(i); return; } haptic(); Sound.ui('tick'); choisir(i); vol = i; versBorne(i); } });
  return { oublie() { i0 = -1; vol = -1; }, pose(i) { vol = i === i0 ? -1 : i; } };
}
