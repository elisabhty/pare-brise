#!/usr/bin/env python3
"""La double commande (trente spécialistes, équipes 3 et 4) : quand l'élève se trompe, la voiture fait ce qu'il a répondu, et Plot freine.

Une ligne par situation : (cours, rang dans la pratique, début de la question) → les réponses fausses où la voiture irait trop loin, et le geste :
  passe : elle continue ; Plot l'arrête juste après la ligne (S : une autre ligne que celle du bon geste ; plus : de combien elle la dépasse, 0,7 m sinon)
  colle : elle se rapproche de la voiture de devant (gap : l'écart, en mètres, où Plot freine)
  serre : elle se décale (dx, en mètres ; à gauche si c'est négatif) ; Plot la ramène
On ne montre jamais un choc : tests/trente.test.mjs vérifie qu'à l'arrêt, la voiture reste avant ce qu'elle aurait touché."""
import json, os, sys
FAUX = [
    ('panneaux', 2, 'Au stop', [0, 1], 'passe', {}),
    ('panneaux', 8, 'Si personne', [0], 'passe', {}),
    ('priorites', 1, 'Qui passe', [1, 2], 'passe', {}),
    ('priorites', 2, 'Que dois', [0], 'passe', {}),
    ('priorites', 3, 'Personne ne vient', [1], 'passe', {}),
    ('priorites', 4, 'Je dois céder', [1, 2], 'passe', {}),
    ('priorites', 5, 'Je dois', [2], 'passe', {'plus': 0}),
    ('priorites', 8, 'Au stop', [1], 'passe', {}),
    ('distances', 3, 'La distance', [0], 'colle', {'gap': 6.5}),
    ('carrefours-feux', 1, 'Que dois', [0, 2], 'passe', {}),
    ('carrefours-feux', 2, 'À qui dois', [1, 2], 'passe', {}),
    ('carrefours-feux', 5, 'Mon feu est vert', [0], 'passe', {}),
    ('carrefours-feux', 6, 'J’entre dans le giratoire', [1], 'passe', {}),
    ('carrefours-feux', 7, 'Le feu orange clignote', [0], 'passe', {}),
    ('marquages', 1, 'Je peux la franchir', [0, 1], 'serre', {'dx': -0.95}),
    ('depassement', 1, 'Que dois', [1, 2], 'serre', {'dx': -0.95}),
    ('depassement', 3, 'Je peux dépasser ce tracteur', [0], 'serre', {'dx': -0.95}),
    ('depassement', 4, 'Je peux dépasser le tracteur', [0], 'serre', {'dx': -0.85}),
    ('depassement', 11, 'Juste avant une intersection', [0, 2], 'serre', {'dx': -0.95}),
    ('autoroute', 1, 'Qui a la priorité', [0, 1], 'serre', {'dx': -0.8}),
    ('autoroute', 4, 'Un seul chevron', [1], 'colle', {'gap': 22}),
    ('usagers-vulnerables', 1, 'Que dois', [0, 2], 'passe', {'plus': 0.3}),
    ('usagers-vulnerables', 4, 'Ce piéton attend', [1], 'passe', {'plus': 0.3}),
    ('usagers-vulnerables', 5, 'Un ballon traverse', [1, 2], 'passe', {'S': 23.5, 'plus': 0}),
    ('usagers-vulnerables', 7, 'Ce piéton traverse', [1], 'passe', {}),
    ('usagers-vulnerables', 9, 'Un piéton montre', [1, 2], 'passe', {'plus': 0.3}),
    ('poids-lourds-2rm', 3, 'En agglomération', [1, 2], 'passe', {}),
    ('montagne-tunnels-pn', 1, 'Que dois', [1, 2], 'passe', {'plus': 0.4}),
    ('montagne-tunnels-pn', 4, 'Les feux rouges', [0, 2], 'passe', {'S': 45.4, 'plus': 0.4}),
    ('montagne-tunnels-pn', 5, 'Un bouchon commence', [1, 2], 'passe', {'S': 45.4, 'plus': 0.4}),
    ('infractions', 1, 'Je peux le franchir', [0], 'passe', {}),
    ('changer-direction-voie', 4, 'Mon clignotant', [0], 'serre', {'dx': -0.7}),
    ('changer-direction-voie', 5, 'Une voiture roule', [0], 'serre', {'dx': -0.7}),
    ('changer-direction-voie', 8, 'Je veux tourner', [0], 'passe', {}),
    ('intersections-complexes', 1, 'Qui passe', [1, 2], 'passe', {}),
    ('intersections-complexes', 2, 'Que dois', [0, 1], 'passe', {}),
    ('intersections-complexes', 3, 'Un agent', [0], 'passe', {'plus': 0.4}),
    ('intersections-complexes', 4, 'Feu orange', [1], 'passe', {}),
    ('intersections-complexes', 6, 'Mon feu est vert', [1, 2], 'passe', {}),
    ('intersections-complexes', 7, 'Mon feu est vert', [0], 'passe', {}),
    ('anticiper-dangers', 3, 'Un ballon traverse', [0], 'passe', {'S': 18.4, 'plus': 0}),
    ('aides-conduite', 2, 'Je peux changer', [0, 1], 'serre', {'dx': -0.7}),
]
def enleve(rac, ecrit):
    f = os.path.join(rac, 'content', 'exercices.json'); brut = open(f, encoding='utf8').read(); E = json.loads(brut)
    for e in E:
        for s in e.get('situations', []): s.pop('si', None)
    return ecrit(f, E, brut)
def pose(rac, ecrit):
    f = os.path.join(rac, 'content', 'exercices.json'); brut = open(f, encoding='utf8').read(); E = json.loads(brut); P = {e['cours']: e['situations'] for e in E if e['meca'] == 'examen'}
    for cours, rang, debut, ks, g, plus in FAUX:
        s = P[cours][rang - 1]
        if not s['q'].startswith(debut) or set(ks) & set(s['bonnes']) or max(ks) >= len(s['choix']): print(f'double commande : {cours} {rang} ne correspond plus (« {s["q"]} »)'); sys.exit(1)
        s['si'] = dict({'k': ks, 'g': g}, **plus)
    return ecrit(f, E, brut)
