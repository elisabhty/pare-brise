#!/usr/bin/env python3
"""Les corrections demandées par les 20 testeurs du panel (décembre 2026 ; rapports et comptes rendus : gen/retours-testeurs/).

La première demande, et de loin : « l'image ne montre pas ce que dit la voix ». Chaque écran de cours a maintenant sa mise en
scène, et un écran qui change de sujet en cours de route change d'image avec la voix (« plans » : [{ p, decor, … }]).

À lancer en DERNIER, après tous les autres scripts de gen/. Rejouable : tout est écrit en valeurs finales, un deuxième passage
ne change rien. Un écran est repéré par son cours, son rang et son titre : si l'un des trois ne correspond plus, le script s'arrête.
  panel_lecons.py : les mises en scène        panel_textes.py : les textes, les fiches, les questions
"""
import json, glob, os, sys
ICI = os.path.dirname(os.path.abspath(__file__)); RAC = os.path.join(ICI, '..'); sys.path.insert(0, ICI)
from panel_outils import ECRANS, INSERES
import panel_lecons, panel_examen as X
from panel_ajouts import AJOUTS
import double_commande
try: import panel_textes as T
except ImportError: T = None

def ecrit(f, d, brut):
    ind = 1 if brut.startswith(('[\n {', '{\n "')) else 2 if '\n  ' in brut[:200] else None
    s = json.dumps(d, ensure_ascii=False, indent=ind, separators=(',', ': ') if ind else (',', ':')) + ('\n' if brut.endswith('\n') else '')
    if s != brut: open(f, 'w', encoding='utf8').write(s); return 1
    return 0

def main():
    F = sorted(glob.glob(os.path.join(RAC, 'content', 'cours', '*.json'))); brut = [open(f, encoding='utf8').read() for f in F]; C = [json.loads(b) for b in brut]; faux = []
    for c in C: c['scenes'] = [s for s in c['scenes'] if not s.get('ajout')]
    X.cours(C, -1)   # les textes d'avant la relecture de l'examinateur : les autres scripts les cherchent
    for cours, rang, titre, champs in ECRANS:
        S = C[cours - 1]['scenes']; s = S[rang] if rang < len(S) else None
        if not s or s.get('titre', '') not in (titre, champs.get('titre'), T and T.relu(cours, titre), rang == 0 and C[cours - 1]['titre']): faux.append(f"cours {cours} écran {rang} : « {titre} » attendu, « {s and s.get('titre', '')} » trouvé"); continue
        for k, v in champs.items():
            if v is None: s.pop(k, None)
            elif k == 'pose': s.update(v)
            else: s[k] = v
    for cours, rang, sc in sorted(INSERES, key=lambda q: -q[1]): C[cours - 1]['scenes'].insert(rang, sc)
    if T: faux += T.applique(C)
    faux += X.cours(C, 1)
    for cours, rang, sc in sorted(AJOUTS[::-1], key=lambda q: -q[1]): C[cours - 1]['scenes'].insert(rang, sc)   # à rang égal, dans l'ordre d'écriture
    if faux: print('INTROUVABLES :\n  ' + '\n  '.join(faux)); sys.exit(1)
    n = sum(ecrit(f, c, b) for f, c, b in zip(F, C, brut))
    fe = os.path.join(RAC, 'content', 'exercices.json'); avant = open(fe, encoding='utf8').read()
    double_commande.enleve(RAC, ecrit); m0 = open(fe, encoding='utf8').read()
    if T: n += T.pratiques(RAC, ecrit); n -= m0 != open(fe, encoding='utf8').read()   # ce fichier-là se compte à la fin
    double_commande.pose(RAC, ecrit); n += avant != open(fe, encoding='utf8').read()
    print(len(ECRANS), 'écrans posés,', len(INSERES) + len(AJOUTS), 'ajoutés,', n, 'fichiers modifiés')
main()
