/* Le chemin, à l'écran : la frise de l'étape (sur le bord du tableau), les deux temps d'une leçon, « Ensuite », et la feuille « Tout voir ».
   La règle est dans chemin-core.js. Trois signes, les mêmes partout : plein et coché, c'est fait ; orange, c'est maintenant ; creux, c'est
   pour après. Un anneau à moitié plein : le premier temps est fait, pas le second. */
import { $$, esc, haptic } from './util.js';
import { Sound } from './sound.js';
import { openSheet } from './planning.js';
import { etat, part, temps, reste } from './chemin-core.js';
import { COCHE, CROIX, CHEV, surBord, poseJauge } from './nu.js';
import { ICO, ICO_ETAPE } from './icones.js';

export const DRAPEAU = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 21V4M7 5h10l-2.4 3.5L17 12H7"/></svg>';
const dit = (l, la) => `${l.bilan ? l.titre : `${l.num}, ${l.titre}`}, ${la ? 'tu en es là' : l.rate ? 'raté' : l.refaire ? 'à refaire' : { fait: 'fait', moitie: 'à moitié fait', entame: 'commencé', todo: 'à faire' }[etat(l)]}`;
/* « 7 sur 35 », avec la coche de ce qui est fait : le même compte, écrit pareil, partout. Rien de fait : combien il y en a. */
export const compteHTML = ({ n, sur }, mot = 'cours') => `<span class="num ch-n">${n ? `<span class="vo">Fait : </span>${COCHE}${n} sur ${sur}` : `${sur} ${mot}`}</span>`;

/* le numéro d'une leçon, et l'anneau de ce qui est fait */
export const disque = (l, la) => `<i class="ch-d ${l.rate ? 'rate' : l.refaire ? `${etat(l)} refaire` : etat(l)}${la ? ' ici' : ''}" style="--p:${part(l)}" aria-hidden="true">${l.rate ? CROIX : etat(l) === 'fait' ? COCHE : l.refaire && !la ? ICO.refaire : l.bilan ? DRAPEAU : `<b class="num">${l.num}</b>`}</i>`;

/* la frise : les leçons de l'étape posées sur le bord bombé, reliées par la route ; elle est blanche jusqu'où il en est.
   o : { etape, la (l'id d'où il en est), vu (l'id affiché), choisir(id) } */
const PLACE = (k, n) => (n < 2 ? 0.5 : (n > 5 ? 0.075 : n > 4 ? 0.09 : 0.12) + (n > 5 ? 0.85 : n > 4 ? 0.82 : 0.76) * k / (n - 1));
export function poseFrise(el, o) {
  const L = o.etape.lecons, n = L.length, kIci = L.findIndex(l => l.id === o.la), loin = kIci >= 0 ? kIci : o.etape.etat === 'fait' ? n - 1 : -1, cle = o.etape.id;
  poseJauge(el, loin < 0 ? 0 : o.etape.etat === 'fait' ? 1 : PLACE(loin, n)); el.classList.add('frisee');
  let f = el.querySelector(':scope>.frise'); const meme = f && f.dataset.e === cle;
  if (!f) { el.insertAdjacentHTML('afterbegin', '<ol class="frise"></ol>'); f = el.querySelector(':scope>.frise'); }
  if (!meme) { f.dataset.e = cle; f.setAttribute('aria-label', `Étape ${o.etape.num}, ${o.etape.nom}`); f.innerHTML = L.map((l, k) => `<li style="left:${(PLACE(k, n) * 100).toFixed(2)}%;top:${surBord(PLACE(k, n))}px"><button type="button" data-fr="${l.id}"></button></li>`).join(''); f.classList.remove('neuve'); void f.offsetWidth; f.classList.add('neuve');
    f.onclick = e => { const b = e.target.closest('[data-fr]'); if (!b) return; haptic(); Sound.ui('tick'); f._choisir(b.dataset.fr); }; }
  f._choisir = o.choisir; f.style.setProperty('--n', n);
  L.forEach((l, k) => { const li = f.children[k], b = li.firstElementChild, h = disque(l, l.id === o.la), avant = b.dataset.s, s = `${etat(l)}${l.id === o.la ? ' ici' : ''}${l.refaire ? ' refaire' : ''}${l.rate ? ' rate' : ''}${part(l)}`; li.className = `${l.id === o.vu ? 'vu' : ''}`; if (avant !== s) { b.innerHTML = h; b.dataset.s = s; if (avant && meme) { b.classList.remove('change'); void b.offsetWidth; b.classList.add('change'); } } b.setAttribute('aria-label', dit(l, l.id === o.la)); if (l.id === o.vu) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current'); });
}

/* les deux temps d'une leçon : ce qui est fait, ce qu'on fait maintenant ; toucher l'un des deux le lance.
   noms : ['Vidéo', 'Pratique'] ; sous : ['5 min', '14 questions'], facultatif ; la : c'est la leçon où il en est (l'orange ne se pose que là :
   Lina voyait deux ronds orange). Un dessin, pas un chiffre : les chiffres sont ceux des leçons. */
const DESSIN = { 'Vidéo': ICO.lire, Pratique: ICO.point, 'Au volant': ICO.volant, 'Guidé': ICO.main, 'Sans aide': ICO.volant };
export function deuxTemps(noms, l, sous = [], la = true) {
  const t = temps(l), ici = la ? 'ici' : 'apres', e = k => (k === 1 ? (l.un || l.deux ? 'fait' : ici) : l.deux ? 'fait' : t === 2 ? ici : 'apres'), mot = { fait: 'fait', ici: 'à faire maintenant', apres: la ? 'ensuite' : 'à faire' };
  return `<div class="pas2" role="group" aria-label="Cette leçon se fait en deux temps">${[1, 2].map(k => `${k === 2 ? `<s${l.un || l.deux ? ' class="fait"' : ''} aria-hidden="true"></s>` : ''}<button type="button" class="${e(k)}" data-temps="${k}" aria-label="${k}, ${noms[k - 1]}, ${mot[e(k)]}"><i aria-hidden="true">${e(k) === 'fait' ? COCHE : DESSIN[noms[k - 1]] || k}</i><span>${noms[k - 1]}${sous[k - 1] ? `<small>${sous[k - 1]}</small>` : ''}</span></button>`).join('')}</div>`;
}
/* ce qui vient après (on y va d'un toucher), et la porte vers tout le reste */
/* « second » : le nom du deuxième temps, dit quand la leçon d'après est déjà à moitié faite (Tom : « ensuite, S'installer ? je l'ai déjà faite »).
   « la » : il regarde une autre leçon que la sienne ; la ligne dit alors où il en est, et l'y ramène (Tom : « ensuite, Le créneau ? j'en suis aux vitesses ») */
export const ensuite = (l, second = '', la = null) => { const q = la || l; return `<div class="ensuite">${q ? `<button type="button" class="en-l${la ? ' la' : ''}" data-apres="${q.id}"><small>${la ? 'Tu en es là' : `Ensuite${second && !q.bilan && etat(q) === 'moitie' ? `, ${second}` : ''}`}</small><b>${esc(q.titre === 'Bilan' ? 'Le bilan de l’étape' : q.titre)}</b></button>` : '<span></span>'}<button type="button" class="en-t" data-tout>Tout voir${CHEV}</button></div>`; };

/* « Tout voir » : toutes les étapes, dans l'ordre ; celle où l'on est, ouverte, avec sa route et ses leçons.
   o : { titre, etapes, la, noms, choisir(id), pied : { t, fait() } } */
export function ouvreChemin(o) {
  const T = o.etapes.reduce((a, e) => a + e.total, 0), F = o.etapes.reduce((a, e) => a + e.faites, 0), N = { n: F, sur: T }, ouverte = (o.etapes.find(e => e.lecons.some(l => l.id === o.la)) || o.etapes[o.etapes.length - 1]).id;
  const lecon = l => { const la = l.id === o.la, r = reste(l, o.noms), t = la ? `Tu en es là${l.bilan ? '' : ` : ${o.noms[temps(l) - 1].toLowerCase()}`}` : r; return `<li class="${etat(l)}${la ? ' ici' : ''}${l.bilan ? ' bilan' : ''}"><button type="button" data-l="${l.id}" data-close${la ? ' aria-current="step"' : ''}>${disque(l, la)}<span><b>${esc(l.titre)}</b>${t ? `<small>${esc(t)}</small>` : l.sous ? `<small>${l.sous}</small>` : ''}</span>${etat(l) === 'fait' ? '<em class="vo">Fait</em>' : ''}${la ? CHEV : ''}</button></li>`; };
  openSheet(`<div class="bs-head ch-h"><h2>${esc(o.titre)}</h2><p class="num"><span class="ch-b" aria-hidden="true"><i style="width:${(F / T * 100).toFixed(1)}%"></i></span>${compteHTML(N, o.mot)}</p></div>
    <div class="chemin">${o.etapes.map(e => { const on = e.id === ouverte; return `<section class="${e.etat}"><h3><button type="button" class="ch-t" aria-expanded="${on}"><i class="ch-e ${e.etat}" aria-hidden="true">${e.etat === 'fait' ? COCHE : ICO_ETAPE[e.id] || e.num}</i><span><b>${esc(e.nom)}</b><small class="num">Étape ${e.num} · ${e.etat === 'fait' ? 'faite' : e.faites === e.total ? 'il reste le bilan' : e.faites ? `${e.faites} sur ${e.total}` : `${e.total} ${o.mot || 'cours'}`}</small></span>${CHEV}</button></h3><ol${on ? '' : ' hidden'}>${e.lecons.map(lecon).join('')}</ol></section>`; }).join('')}</div>${o.pied ? `<button type="button" class="ch-fin" data-fin data-close>${DRAPEAU}<span><b>${esc(o.pied.t)}</b>${o.pied.s ? `<small>${esc(o.pied.s)}</small>` : ''}</span>${CHEV}</button>` : ''}`, sh => {
    $$('.ch-t', sh).forEach(b => b.addEventListener('click', () => { const l = b.closest('section').querySelector('ol'), on = l.hidden; haptic(); Sound.ui('tick'); l.hidden = !on; b.setAttribute('aria-expanded', String(on)); l.classList.toggle('neuf', on); if (on) setTimeout(() => voir(b), 40); }));
    $$('[data-l]', sh).forEach(b => b.addEventListener('click', () => { haptic(); Sound.ui('tap'); o.choisir(b.dataset.l); }));
    $$('[data-fin]', sh).forEach(b => b.addEventListener('click', () => { haptic(); Sound.ui('tap'); o.pied.fait(); }));
    // une étape qu'on ouvre remonte : ses leçons ne s'ouvrent pas sous le bas de l'écran
    const voir = b => { const r = b.closest('section').getBoundingClientRect(), S = sh.getBoundingClientRect(), bas = Math.min(innerHeight, S.bottom) - 24; if (r.bottom > bas) sh.scrollTo({ top: sh.scrollTop + Math.min(r.bottom - bas, r.top - S.top - 12), behavior: 'smooth' }); };
    // l'étape en cours arrive sous les yeux, avec son titre
    const s = sh.querySelector('.ch-t[aria-expanded="true"]'); if (s) setTimeout(() => { sh.scrollTop = Math.max(0, s.getBoundingClientRect().top - sh.getBoundingClientRect().top + sh.scrollTop - 128); }, 30);
  });
}
