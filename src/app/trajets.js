/* Les trajets : un cours, c'est une route qu'on fait avec Plot à côté. Chaque acte est un morceau de route ; on reprend au début d'un acte.
   Plot dit une chose à la fois, au moment où elle sert. Il ne pose pas de question : il laisse faire, et il aide si ça tarde.
   T.dis · T.quand(condition, aide, secondes) · T.tient · T.limite · T.decor · T.vise · T.noter : voir conduite.js */
const VERT = 0x2FA37A, GRIS = 0x9AA3AF, BLEU = 0x3A6DF0, ROUGE = 0xE84A4A;

/* ---------- cours 2 : les limitations de vitesse ---------- */
async function ville(T) {
  const { dis, quand, W } = T;
  const rue = (depart, v) => { T.decor({ env: 'ville', depart, graine: 5, libre: [-30, -16, 0, 14, 28, 520, 540, 560, 580], signaux: [['B30', 300, 5.6, 1.6], ['B51', 430, 5.6, 1.6], ['EB20', 760, 5.6, 1.7]], acteurs: [{ type: 'pieton', S: 330, x: 7.2, kmh: 3.2 }, { type: 'pieton', S: 380, x: -7.2, kmh: -3 }] }, depart ? { voies: [1.75, -1.75], bornes: [-1.9, 2.3], v, voie: 1.75 } : { voies: [4.6, 1.75], bornes: [4.6, 4.6], v: 0, voie: 4.6 }); W.camion({ S: 552, x: 1.9, couleur: 0xF4F6FA }).brake = true; };
  rue(0, 0); const passe = W.voiture({ S: -46, x: 1.75, couleur: ROUGE });
  T.limite(50, { vue: false }); T.retenue = 'D’abord le clignotant : la flèche de gauche.';
  T.vise('g'); dis('On part ! Clignotant à gauche.'); await quand(() => T.cl === 'g', 'La flèche de gauche, au-dessus du volant.', 5); T.retenue = '';
  // celui qui part laisse passer
  passe.go(11.5); T.bornes = [1.2, 4.6]; dis('Attends : une voiture arrive derrière.');
  await quand(() => passe.S > T.s + 9 || T.x < 3.7); const patient = passe.S > T.s + 4; T.noter('depart', patient);
  T.vise('gaz', 'volant'); dis(patient ? 'C’est libre. Accélère, et tourne le volant à gauche.' : 'Elle était prioritaire ! Quand tu pars, tu laisses passer.');
  await quand(() => T.x < 2.3 && T.k > 8, 'Garde le doigt sur Accélérer, et tourne le volant vers la gauche.', 6);
  T.vise(); T.voies = [1.75]; T.bornes = [1.2, 2.3]; T.limite(50); T.avance(0.06); dis('Bien ! En ville, c’est 50 au maximum.');
  await quand(() => T.k > 42 || T.s > 200, 'Tu peux monter jusqu’à 50.', 8);
  await quand(() => T.s > 212); T.vise('frein'); dis('Zone 30 devant : freine avant le panneau.');
  await quand(() => T.s >= 298); const k = Math.round(T.k); T.vise(); T.noter('zone30', k <= 35); T.limite(30, { grace: 3 }); T.avance(0.11);
  dis(k <= 35 ? `${k} au panneau : parfait.` : `${k} au panneau : trop tard. On freine avant, pas après.`);
  await quand(() => T.s >= 428); T.limite(50); dis('Fin de la zone 30 : tu peux reprendre à 50.');
  await quand(() => T.s > 468);
  for (;;) {   // resté à gauche jusqu'au bout de la rue ? On la refait, depuis le camion
    T.voies = [1.75, -1.75]; T.bornes = [-1.9, 2.3]; T.vise('g'); T.avance(0.17); dis('Un camion bloque, personne en face : clignotant, puis à gauche.');
    await quand(() => T.x < 0, 'Accélère un peu, et tourne le volant à gauche.', 7);
    T.vise('d'); dis('Une fois devant : clignotant à droite, rabats-toi.');
    let rate = false; await quand(() => (T.s > 562 && T.x > 1) || (rate = T.s > 672), 'Clignotant à droite, et reviens dans ta voie.', 9); if (!rate) break;
    rue(478, Math.min(T.k, 45)); T.limite(50, { grace: 4 }); await dis('Tu es resté à gauche : on la refait.');
  }
  T.vise(); T.voies = [1.75]; T.bornes = [1.2, 2.3]; T.avance(0.21); dis('Bien joué.');
  await quand(() => T.s > 690); dis('Le nom barré de rouge : tu sors de la ville.'); await quand(() => T.s > 758);
}
async function campagne(T) {
  const { dis, quand } = T; T.aide = false;
  T.decor({ env: 'route', ligne: 'discontinue', graine: 12, acteurs: [{ type: 'voiture', S: 420, x: -1.75, kmh: -78, couleur: BLEU }, { type: 'voiture', S: 900, x: -1.75, kmh: -78, couleur: VERT }] });
  T.limite(80, { vue: false }); dis('Rien au milieu de la route. Prends la vitesse maximale.');
  const seul = await T.tient(() => T.k > 73 && T.k < 86, 'Accélère : rien au milieu, une voie par sens, c’est 80.', 10); T.noter('v80', seul && !T.flashs);
  T.affiche(80); T.avance(0.33); await dis('80. Une voie par sens, rien au milieu.'); await T.X.sleep(2600);
  // le panneau arrive sans un mot : c'est à toi de le voir
  T.plante('B14:90', 150); const s0 = T.s + 146; await quand(() => T.s > s0); T.limite(90, { vue: false });
  const vu = await quand(() => T.k > 85, 'Le panneau dit 90 : accélère.', 5); T.noter('v90', vu); T.affiche(90); T.avance(0.42);
  await dis(vu ? 'Bien vu ! 90, parce que le panneau le dit.' : '90, seulement quand un panneau le dit.'); await T.X.sleep(1800);
}
async function autoroute(T) {
  const { dis, quand, W } = T;
  const entre = () => { T.decor({ env: 'autoroute', insertion: 330, graine: 9, longueur: 3600, acteurs: [{ type: 'voiture', S: 40, x: 1.75, kmh: 108, couleur: GRIS }, { type: 'voiture', S: 500, x: -7, kmh: -120, couleur: BLEU }, { type: 'voiture', S: 1500, x: -10.5, kmh: -125, couleur: ROUGE }] }, { voies: [5, 1.75], bornes: [1.2, 5.2], voie: 5, v: Math.max(70, T.k) }); T.limite(110, { vue: false, grace: 8 }); };
  entre(); T.vise('g', 'gaz'); dis('Voie d’accélération : accélère fort, clignotant à gauche.');
  for (;;) { let rate = false; await quand(() => T.x < 2.7 || (rate = T.s > 318), 'Clignotant à gauche, puis glisse dans la file.', 5); if (!rate) break; entre(); T.vise('g', 'volant'); dis('La voie se termine ! On reprend : clignotant, et glisse à gauche.'); }
  T.vise(); T.voies = [1.75]; T.bornes = [1.2, 2.3]; T.affiche(110); T.avance(0.5); dis('Un muret sépare les deux sens : monte à 110.');
  await quand(() => T.k > 103, 'Tu peux accélérer jusqu’à 110.', 9); await T.X.sleep(2200);
  T.plante('C107', 190, 7.4, 2); const s0 = T.s + 186; await quand(() => T.s > s0); T.limite(130, { vue: false });
  const vu = await quand(() => T.k > 120, 'Ce panneau bleu, c’est l’autoroute : tu peux monter à 130.', 5); T.noter('v130', vu); T.affiche(130); T.avance(0.58); await dis('130, par temps sec.'); await T.X.sleep(2800);
  // la pluie tombe, et Plot attend de voir
  W.meteo('pluie'); W.lights({ croisement: true }); T.limite(110, { vue: false, grace: 9 }); dis('Il se met à pleuvoir…');
  const leve = await quand(() => T.k < 113, 'Sous la pluie, c’est 110 : lève le pied.', 4.5); T.noter('pluie', leve); T.affiche(110); T.avance(0.66); await dis('110 : sur route mouillée, il te faut plus de mètres.'); await T.X.sleep(3200);
  W.meteo('brouillard'); W.lights({ croisement: true, brouillardAv: true }); T.limite(50, { vue: false, grace: 14 }); T.bandes = true; T.vise('frein'); dis('Brouillard ! La bande au sol : ta distance pour t’arrêter.');
  const doux = await quand(() => T.k < 54, 'Tu ne vois qu’à 50 mètres : freine jusqu’à 50.', 5); T.noter('brouillard', doux); T.vise(); T.affiche(50); T.avance(0.75); await dis('50 : tu peux t’arrêter dans ce que tu vois.'); await T.X.sleep(2600); T.bandes = false;
}
async function sortie(T) {
  const { dis, quand, W } = T, S = 760;
  const vers = (d = 0) => { T.decor({ env: 'autoroute', sortie: S, depart: d, graine: 17, longueur: 1500, ego: { disqueA: true }, signaux: [['X_SORTIE', S - 170, 8.4, 2.4], ['X_SORTIE', S - 26, 8.4, 2.6]], acteurs: [{ type: 'voiture', S: 900, x: -7, kmh: -120, couleur: ROUGE }] }, { voies: [1.75], bornes: [1.2, 2.3], voie: 1.75, v: Math.max(50, T.k) }); T.limite(110, { vue: true, grace: 4 }); };
  vers(); dis('Jeune permis, disque A : sur autoroute, c’est 110.');
  await quand(() => T.k > 100 || T.s > S - 330, 'Tu peux monter à 110, pas plus.', 9); T.avance(0.88);
  await quand(() => T.s > S - 250); T.vise('d'); dis('On sort ici. Clignotant à droite.');
  for (;;) {
    await quand(() => T.s > S - 66); T.voies = [1.75, 5]; T.bornes = [1.2, 5.2]; T.vise('volant'); dis('Maintenant : serre à droite.');
    let rate = false; await quand(() => T.x > 3.9 || (rate = T.s > S + 14)); if (!rate) break;
    await dis('Sortie ratée : on continue. Jamais de marche arrière !'); await T.X.sleep(1200); vers(S - 240); T.vise('d'); dis('On la reprend. Clignotant à droite.');
  }
  // la bretelle : on ralentit là, pas avant
  T.vise(); T.auto = true; T.lim = null; T.affiche(null); const L = []; for (let i = 0; i <= 8; i++) { const t = i / 8; const s = S - 8 + t * 96; if (s > T.s + 6) L.push([s, 5 + 22 * t * t * (1.35 - 0.35 * t)]); }
  W.suivre([[T.s + 1, T.x]].concat(L)); W.auto(50, 4.2); T.avance(0.97); await dis('On ralentit sur la bretelle, pas avant.'); await T.X.sleep(1500); W.lights({ clignotant: null });
}

export const TRAJETS = {
  vitesses: { minutes: 4, actes: [ville, campagne, autoroute, sortie] }
};
/* ce qui est à refaire, dit en une ligne ; ce qui est réussi, la route l'a déjà montré */
export const BILAN = {
  depart: 'Avant de partir, laisse passer', zone30: 'Zone 30 : freine avant le panneau', v80: 'Rien au milieu de la route : 80', v90: 'Panneau 90 : tu peux accélérer', v130: 'Panneau bleu, autoroute : 130',
  pluie: 'Autoroute sous la pluie : 110', brouillard: 'Tu vois à moins de 50 mètres : 50', distance: 'Freine plus tôt derrière un véhicule'
};
