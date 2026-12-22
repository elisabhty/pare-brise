/* Qualité adaptative : l'image baisse de résolution seulement si ça sert à quelque chose.
   Un iPhone en économie d'énergie (ou qui chauffe) plafonne l'écran à 30 images par seconde : ce n'est pas la 3D qui est lente,
   et une image plus floue n'irait pas plus vite. On baisse donc d'un cran À L'ESSAI ; si la cadence ne bouge pas, c'était le
   plafond de l'écran : on remonte aussitôt et on retient cette cadence comme normale.
   Module pur (aucun accès au navigateur) : il est testé seul. */
export const CRANS = [1, 0.82, 0.66];
const mediane = a => { const b = [...a].sort((x, y) => x - y); return b[b.length >> 1]; };

export function qualite({ fenetre = 45 } = {}) {
  let cran = 0, ecran = 1 / 60, L = [], repos = [], essai = null, calme = 0, remontees = 0;
  const pose = c => { cran = c; L = []; calme = 0; return true; };
  return {
    get niveau() { return CRANS[cran]; },
    get ecran() { return ecran; },
    /* l'écran tourne sans rien dessiner (une liste couvre la 3D) : sa cadence propre se lit directement */
    repos(dt) {
      if (!(dt > 0.004 && dt < 0.05)) return;
      repos.push(dt); if (repos.length < 30) return;
      const m = mediane(repos); repos = []; ecran = Math.max(1 / 60, Math.min(1 / 28, m));
    },
    /* une image dessinée ; rend true quand la résolution doit changer */
    image(dt) {
      if (!(dt > 0.002 && dt < 0.25)) return false;
      L.push(dt); if (L.length < fenetre) return false;
      const m = mediane(L); L = [];
      if (m < ecran * 0.7) ecran = Math.max(1 / 60, m);                         // l'économie d'énergie vient d'être coupée
      if (essai) {
        const e = essai; essai = null;
        if (e.haut) { if (m > ecran * 1.45) { remontees = 9; return pose(e.de); } return false; }
        if (m > e.m * 0.87) { ecran = Math.max(ecran, Math.min(1 / 28, m)); if (m <= 1 / 27) return pose(e.de); }   // aucun gain : c'était l'écran
      }
      if (m > ecran * 1.45 && cran < CRANS.length - 1) { essai = { de: cran, m }; return pose(cran + 1); }
      if (cran > 0 && remontees < 2 && m <= ecran * 1.12 && ++calme >= 8) { essai = { de: cran, haut: true }; remontees++; return pose(cran - 1); }
      return false;
    }
  };
}
