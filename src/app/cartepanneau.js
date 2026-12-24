/* La carte du panneau : ce que la voix est en train de nommer, en grand et en net, avec son nom et ce qu'il veut dire.
   La 3D montre le panneau au bord de la route ; la carte le garde lisible tout le temps qu'on en parle. */
import { $, $$, esc, fr, fantome } from './util.js';
import { sign, meta, isSign, FAM, triUp, triDown, ring, disc, square, octo, losange, endDisc, bars, rectRed, K } from './signs.js';

const svg = d => `<svg viewBox="0 0 100 100" aria-hidden="true">${d}</svg>`;
/* la forme et la couleur de la famille, sans symbole : ce qu'on apprend à reconnaître */
const vierge = (f, forme) => ({ danger: () => triUp(), interdiction: () => ring(), obligation: () => disc(), indication: () => square(), fin: () => endDisc() + bars(), temporaire: () => triUp(K.y), localisation: () => rectRed(), priorite: () => (forme === 'losange' ? losange() : forme === 'octo' ? octo() : triDown()) }[f] || (() => ring()))();

/* une intersection sans panneau ni feu : deux routes qui se croisent, et celui qui arrive de droite */
const CROISEMENT = '<rect x="4" y="4" width="92" height="92" rx="18" fill="#DDE9CF"/><path d="M37 4h26v92H37zM4 37h92v26H4z" fill="#747C88"/><path d="M50 8v20M50 72v20M8 50h20M72 50h20" stroke="#fff" stroke-width="2.6" stroke-dasharray="6 5"/><rect x="51" y="70" width="11" height="19" rx="4" fill="#fff"/><rect x="52.6" y="75" width="7.8" height="5" rx="1.6" fill="#27313F"/><rect x="70" y="38.5" width="19" height="11" rx="4" fill="#E84A4A"/><rect x="74.5" y="40.1" width="5" height="7.8" rx="1.6" fill="#27313F"/><path d="M66 44H44M50 38l-7 6 7 6" fill="none" stroke="#E84A4A" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/>';
/* le sas vélo, vu d'en haut : la case devant la ligne d'arrêt, le vélo dedans, ta voiture derrière */
const SAS = '<rect x="4" y="4" width="92" height="92" rx="18" fill="#747C88"/><rect x="18" y="16" width="64" height="30" fill="#2FA866"/><path d="M18 14h64M18 48h64" stroke="#fff" stroke-width="4.4"/><g fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><circle cx="39" cy="35" r="6.4"/><circle cx="61" cy="35" r="6.4"/><path d="M39 35l7-11h11l4 11M46 24l6 11h9M43 22h6"/></g><path d="M33.4 67.4h33.2" stroke="#fff" stroke-width="3.2" stroke-linecap="round"/><rect x="36" y="53" width="28" height="41" rx="8.5" fill="#fff"/><path d="M38.6 67.6q11.4-7 22.8 0l-2.6 6.6H41.2z" fill="#27313F"/><path d="M41.4 86.4h17.2l1.4 4.4q-10 3-20 0z" fill="#27313F"/><rect x="42.4" y="77" width="15.2" height="5" rx="2.2" fill="#2F6BFF"/><path d="M39.6 57.4h4.6M55.8 57.4h4.6" stroke="#FFC83D" stroke-width="2.6" stroke-linecap="round"/>';
const VUES = { croisement: CROISEMENT, sas: SAS };
const mots = t => String(t).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').split(/[^a-z0-9]+/).filter(w => w.length > 2 && !['les', 'des', 'une', 'par', 'pour', 'aux', 'est'].includes(w)).map(w => w.replace(/s$/, ''));
const deja = (a, b) => { const B = new Set(mots(b)), A = mots(a); return A.length > 0 && A.every(w => B.has(w)); };
const maj = t => t.charAt(0).toUpperCase() + t.slice(1);
/* ce que le conducteur fait devant ce panneau, en une ligne : affiché quand l'étiquette du cours n'apporte rien de plus */
const SENS = {
  B15: 'La flèche rouge, c’est toi : tu attends', C18: 'Ceux d’en face attendent', B6a2: 'Gare-toi de l’autre côté', B6a3: 'Gare-toi de l’autre côté', B6b3: 'Ton disque, à l’heure d’arrivée', C118: 'Souvent pour le covoiturage',
  A14: 'Ralentis et regarde bien', A1a: 'Ralentis avant le virage, pas dedans', A4: 'Ralentis, pas de geste brusque', A13a: 'Ils peuvent surgir : ralentis', A13b: 'Le passage piéton approche : ralentis',
  A7: 'Ralentis : les rails approchent', A8: 'Le train est prioritaire', A17: 'Prépare-toi à t’arrêter', AK5: 'Ralentis, des ouvriers travaillent', AK14: 'Le panneau jaune l’emporte',
  AB1: 'Cède le passage à ta droite', AB2: 'Tu passes à la prochaine intersection', AB25: 'Cède le passage à ceux qui tournent', AB3a: 'Laisse passer, arrête-toi si nécessaire', AB4: 'Arrêt complet, puis cède le passage',
  AB6: 'Tu es prioritaire aux intersections', AB7: 'Tu n’es plus prioritaire', B1: 'N’entre pas', B2a: 'À la prochaine intersection', B3: 'Sauf les deux-roues', B6a1: 'L’arrêt reste permis', B6d: 'Ni arrêt, ni stationnement',
  B211: 'À la prochaine intersection', B21a1: 'L’obstacle reste à ta gauche', B22a: 'Vélos et trottinettes', B40: 'Elle n’est plus obligatoire', B33: 'La limite habituelle reprend', B31: 'Vitesse, dépassement : c’est fini',
  C1a: 'Tu peux stationner ici', C12: 'Personne ne vient en face', C20a: 'Il est juste là', C24a: 'Des vélos arrivent en face', EB10: '50 km/h, sauf panneau contraire', EB20: 'La limite de la route reprend', B30: '30 km/h dans toute la zone'
};
/* nom et précision d'un panneau, à partir de son étiquette de cours (« code, texte » ou « titre, texte ») */
export function legende(id, e, n) {
  const m = meta(id), fait = m.base === 'B14' ? 'C’est un maximum' : SENS[m.base] || ''; if (!e) return [m.n, fait];
  const [a, b] = [String(e[0] || ''), String(e[1] || '').trim()];
  if (/^\d\d$/.test(a)) return [b, `Étape ${+a} sur ${n}`];
  if (!isSign(a) && !/^[A-Z]{1,3}\d/.test(a)) return [a, b || fait];
  const reste = b.includes(' : ') && deja(b.split(' : ')[0], m.n) ? b.split(' : ').slice(1).join(' : ') : b;
  return [m.n, deja(reste, m.n) || deja(m.n, reste) ? fait : maj(reste)];
}
/* « 150 m avant hors ville · 50 m en ville » : deux repères chiffrés, pas une phrase à déchiffrer */
export function reperes(puce) {
  const L = String(puce || '').split(' · ').map(p => /^(\d[\d,]*\s?(?:m|km\/h|%|€|s))\s+(.+)$/.exec(p.trim()));
  return L.length > 1 && L.every(Boolean) ? L.map(x => [x[1].replace(/\s/, '\u00a0'), x[2].replace(/^avant (?=hors|en)/, 'avant, ')]) : null;
}

export const Carte = {
  sc: null, L: [], k: null,
  html(sc) {
    const F = sc.famille ? FAM[sc.famille] || FAM.danger : null, n = sc.panneaux.length, faits = reperes(sc.puce);
    this.sc = sc; this.k = null;
    this.L = sc.panneaux.map((id, k) => { const [nom, sous] = legende(id, (sc.etiquettes || [])[k], n); return { id, nom, sous }; });
    this.base = { surtitre: sc.regle ? `Règle ${sc.regle}` : sc.eyebrow || '', nom: sc.titre || (F ? F.n : ''), sous: faits ? '' : sc.puce || '', faits, F,
      vue: VUES[sc.vue] ? svg(VUES[sc.vue]) : F ? svg(vierge(sc.famille, sc.forme)) : n > 1 ? `<span class="pc-pile n${Math.min(3, n)}">${sc.panneaux.slice(0, 3).map(id => sign(id)).join('')}</span>` : sc.sync && /^A\d/.test(sc.panneaux[0]) || (sc.sync && /^AB[12]$/.test(sc.panneaux[0])) ? svg(triUp()) : sign(sc.panneaux[0]) };
    return `<div class="pc rise${n > 1 ? '' : ' seul'}" style="--fc:${F ? F.t : 'var(--accent)'}"><div class="pc-vue" id="pcVue"></div><div class="pc-txt"><p class="pc-sur" id="pcSur"></p><h3 class="pc-nom" id="pcNom"></h3><p class="pc-sous" id="pcSous"></p></div>`
      + (faits || n > 1 ? `<div class="pc-pied">${n > 1 ? `<ol class="pc-suite" aria-hidden="true">${sc.panneaux.map(id => `<li>${sign(id)}</li>`).join('')}</ol>` : ''}${faits ? `<dl class="pc-faits">${faits.map(([v, t]) => `<div><dt>${esc(v)}</dt><dd>${esc(t)}</dd></div>`).join('')}</dl>` : ''}</div>` : '') + '</div>';
  },
  /* la voix parle d'autre chose que d'un panneau (le sas vélo) : la carte le dit aussi. n = { sur, nom, sous, vue ou signe } */
  note(n) {
    if (!this.sc || this.k === n || !$('#pcVue')) return; fantome($('#lower3')); this.k = n; const t = $('.pc-txt'); t.closest('.pc').classList.add('note');   // les petits panneaux laissent la place
    $('#pcVue').innerHTML = `<div class="pc-face tourne">${n.signe ? sign(n.signe) : VUES[n.vue] ? svg(VUES[n.vue]) : this.base.vue}</div>`;
    $('#pcSur').textContent = n.sur || this.base.surtitre; $('#pcNom').innerHTML = fr(n.nom); $('#pcNom').classList.toggle('long', n.nom.length > 24); $('#pcSous').innerHTML = fr(n.sous || ''); $('#pcSous').hidden = !n.sous;
    t.classList.remove('entre'); void t.offsetWidth; t.classList.add('entre'); $$('.pc-suite li').forEach(li => li.classList.remove('cur'));
  },
  /* k : le panneau que la voix nomme ; -1 : la famille entière */
  montre(k) {
    if (!this.sc || this.k === k || !$('#pcVue')) return; const premier = this.k === null; this.k = k; if (!premier) fantome($('#lower3')); $('.pc').classList.remove('note');
    const b = this.base, e = this.L[k], v = $('#pcVue'), t = $('.pc-txt');
    v.innerHTML = `<div class="pc-face${premier ? '' : ' tourne'}">${e ? sign(e.id) : b.vue}</div>`;
    const nom = e ? e.nom : b.nom, sous = e ? e.sous : b.sous;
    $('#pcSur').textContent = e ? (b.surtitre && b.F ? `${b.surtitre} · ${b.F.n}` : b.F ? b.F.n : b.nom) : b.surtitre;
    $('#pcNom').innerHTML = fr(nom); $('#pcNom').classList.toggle('long', nom.length > 24);
    $('#pcSous').innerHTML = sous ? fr(sous) : ''; $('#pcSous').hidden = !sous;
    t.classList.toggle('famille', !e);
    if (!premier) { t.classList.remove('entre'); void t.offsetWidth; t.classList.add('entre'); }
    $$('.pc-suite li').forEach((li, n) => { li.classList.toggle('cur', n === k); li.classList.toggle('vu', k < 0 || n < k); });
  }
};
