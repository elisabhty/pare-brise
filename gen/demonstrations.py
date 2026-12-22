#!/usr/bin/env python3
"""Démonstrations des pratiques 3D : ce que fait la scène après la réponse (champ « apres » de content/exercices.json).

Les 70 exercices immersifs ont la leur dans gen/immersifs.py. Ici : toutes les autres situations en 3D (vidéo ou image).
À lancer après gen/pratique.py :  python3 gen/demonstrations.py
Clé = pratique#rang ; le début de la question sert de garde-fou (une situation déplacée est signalée, jamais remplacée).
Le vocabulaire (action, acteurs, repart…) est décrit au-dessus de demonstre() dans src/app/exos.js.
Repères : la voiture est à S = min(8, vitesse x 0,6 s) quand l'image se fige ; ligne d'arrêt = carrefour.S - 4,2 ;
devant un passage piéton : passage - 3,2.
"""
import json, os, sys

F = os.path.join(os.path.dirname(__file__), '..', 'content', 'exercices.json')
C = dict(action='continuer')
def V(kmh, limite=None, acc=2.5, **k):   # la vitesse change, compteur affiché
    return dict(action='ralentir', kmh=kmh, acc=acc, compteur=True, **({'limite': limite} if limite else {}), **k)
def R(kmh, acc=2, **k): return dict(action='ralentir', kmh=kmh, acc=acc, **k)
def D(kmh, acc=1.2, **k): return dict(action='distance', kmh=kmh, acc=acc, **k)
def A(S=None, **k): return dict(action='arret', **({'S': S} if S is not None else {}), **k)
def P(voie, kmh=None, **k): return dict(action='placer', voie=voie, **({'kmh': kmh} if kmh is not None else {}), **k)
RIEN = dict(action='aucune')

DEMOS = {
 'panneaux': {
  4: ('Ce panneau appartient', C),
  5: ('Ici, je peux m', dict(action='garer', voie=4.3, S=19, duree=6), {'libre': [2, 11, 20, 29]}),
  6: ('À ce panneau', R(10, acc=1.6), {'carrefour': {'S': 28, 'ligne': 'cedez'}, 'signaux': [['AB3a', 23.3, 4.7]]}),
  7: ('Si personne', A(23.8, acc=2.4, repart=[2, 22], duree=8), {'carrefour': {'S': 28, 'ligne': 'stop'}, 'signaux': [['AB4', 23.3, 4.7]]}),
  8: ('Ce panneau signale', R(18)),
  9: ('À partir de ce panneau', V(80, 80, acc=2.2)),
  11: ('Sur cette route', C),
 },
 'vitesses': {
  2: ('À partir de ce panneau', V(70, 70, acc=3)),
  3: ('Je roule à 80', V(50, 50, acc=4.5)),
  4: ('Il pleut. Je roule à 120', V(110, 110, acc=1.6)),
  5: ('Après ce panneau, je roule', V(30, 30)),
  6: ('J’ai mon permis', V(110, 110)),
  7: ('Il pleut sur cette route', V(80, 80)),
  10: ('Après ce panneau, sauf', V(50, 50, acc=3.2)),
  12: ('Jeune conducteur', V(110, 110)),
  13: ('Brouillard, visibilité', V(50, 50)),
 },
 'priorites': {
  2: ('Personne ne vient', A(23.8, acc=2.4, repart=[2, 20], duree=8)),
  3: ('Je dois céder le passage', A(15.8, acteurs=[[0, 0, -6], [1, 0, 0], [1, 0, 5, 7]], repart=[3.6, 20], duree=9.5)),
  4: ('Je dois :', A(15.8, acteurs=[[0, 0, 6]], repart=[3.6, 20], duree=8)),
  5: ('La voiture de droite', dict(action='continuer', acteurs=[[0, 0, -5, 3.4]], duree=7)),
  6: ('Je vais tout droit', dict(action='continuer', acteurs=[[0, -12, 0, 3.9], [0, -7, 4, 4.7], [0, 0, 5.5, 5.8]], duree=8)),
  7: ('Au stop, je dois', A(15.8, acteurs=[[0, 0, -4.5]], repart=[3.8, 20], duree=8)),
  10: ('À la prochaine intersection', R(14)),
  11: ('Ce panneau me rend', C),
  12: ('Ce panneau annonce', R(12)),
 },
 'distances': {
  2: ('La distance avec', D(66, acc=1.6, duree=7)),
  3: ('À 50 km/h sur sol sec', dict(action='freinage', camera='poursuite', duree=6)),
  5: ('La distance d’arrêt', dict(action='freinage', camera='poursuite', duree=6), {'acteurs': [{'type': 'biche', 'S': 46, 'x': -6}]}),
  7: ('À 90 km/h, pendant', dict(action='freinage', camera='poursuite', duree=7)),
  9: ('La distance de sécurité', C),
  10: ('Ma distance de réaction', dict(action='freinage', camera='poursuite', duree=7)),
 },
 'carrefours-feux': {
  2: ('Ce panneau m’annonce', R(28)),
  3: ('Ce panneau triangulaire', A(53.8, acc=2.4, feu=[[0, 'orange', 1.6], [0, 'rouge', 4.4]], duree=9)),
  4: ('Mon feu est vert', A(15.8, acteurs=[[1, 0, -1.4]], repart=[4.4, 18], duree=8)),
  5: ('J’entre dans le rond-point', A(17.2, acc=1.6, anneau=[0, 22], duree=7)),
  6: ('Le feu orange clignote', A(15.8, acteurs=[[1, 0, -6]], repart=[3.6, 20], duree=8)),
  8: ('Le feu passe à l’orange', dict(action='continuer', feu=[[0, 'rouge', 2.6]], duree=5)),
  9: ('Un feu orange clignote', R(10)),
  10: ('Tu prends la première sortie', R(8, feux={'clignotant': 'd'}, anneau=[0, 20], duree=6), {'acteurs': [{'type': 'voiture', 'S': 24.6, 'x': -7.4, 'cap': -135}]}),
 },
 'marquages': {6: ('Une ligne jaune', C), 7: ('Des flèches inclinées', C), 8: ('Sur une ligne mixte', D(48))},
 'depassement': {
  0: ('Quelle décision', D(25, acc=2), {'signaux': [['A1a', 27]]}),   # exercice immersif : le panneau était caché par le tracteur
  2: ('Je peux dépasser ce tracteur', dict(action='distance', kmh=24, acc=1)),
  3: ('Je peux dépasser le tracteur', dict(action='depasser', i=0, voie=-1.75, kmh=60, attente=3, duree=11)),
  4: ('Une voiture me dépasse', P(2.35, 66, acteurs=[[0, 95, 0], [0, 95, 1.5, 3.2], [0, 95, 0, 5.4]], duree=7)),
  6: ('Hors agglomération', R(38)),
  7: ('Ce panneau interdit', C),
  8: ('Pour dépasser un cycliste', dict(action='depasser', i=0, voie=-0.1, kmh=42, duree=8)),
  9: ('On te dépasse', P(2.35, 66, acteurs=[[0, 95, 0], [0, 95, 1.5, 3.4], [0, 95, 0, 5.6]], duree=7)),
  10: ('À l’approche d’une intersection', D(38, acc=1.6, acteurs=[[0, 32, 0, 0.6]])),
 },
 'arret-stationnement': {
  2: ('Je peux m’arrêter ici', C),
  3: ('Quelqu’un est assis', P(0.75, 18, ouvrir=[0, 1.5], duree=6)),
  4: ('Ce panneau interdit', RIEN),
  5: ('Stationner sur un passage', R(10)),
  6: ('Avant d’ouvrir', dict(action='attendre', duree=6)),
 },
 'autoroute': {
  2: ('Après ce panneau', V(130, 130, acc=2.2, duree=7)),
  3: ('Un seul chevron', D(92, acc=1.6, duree=7)),
  4: ('Un véhicule est arrêté', dict(action='voie', voie=-1.75, cote='g', kmh=88, attente=0.3, ms=1700, duree=6)),
  5: ('La circulation ralentit', A(66, feux={'detresse': True}, duree=6)),
  6: ('Je suis en panne', dict(action='attendre', duree=6)),
  8: ('Sur autoroute, ta voie', C),
  9: ('En cas de panne', dict(action='attendre', duree=6)),
  10: ('Un chevron d’écart', D(92, acc=1.6, duree=7)),
  11: ('Un véhicule est arrêté', dict(action='voie', voie=-1.75, cote='g', kmh=66, acc=4, attente=0.2, ms=1500, duree=6)),
  12: ('Ce panneau indique', C),
  13: ('Il pleut. Sur autoroute', V(110, 110)),
 },
 'usagers-vulnerables': {
  2: ('Ce panneau m’invite', R(17)),
  3: ('Ce piéton attend', A(28.6, acteurs=[[0, 0, -1.5, 2.4]], repart=[7.4, 18], duree=11)),
  4: ('Un ballon traverse', A(acc=3.6, acteurs=[[0, 0, -2.4], [1, 0, -2.4, 0.9]], duree=6)),
  5: ('Ce bus est arrêté', P(1.0, 13, duree=7)),
  6: ('Ce piéton traverse', A(25, acteurs=[[0, 0, -1.4]], repart=[4.4, 18], duree=8)),
  8: ('Un piéton montre', A(24.6, acteurs=[[0, 0, -1.5, 1.8]], repart=[6.8, 18], duree=10)),
  10: ('Ce panneau annonce une zone', A(17.6, acteurs=[[0, 0, -0.9]], repart=[4.2, 12], duree=8)),
  11: ('Ce panneau annonce', R(14)),
  12: ('Un ballon traverse', A(acc=4, acteurs=[[0, 0, -2.4], [1, 0, -2.4, 0.9]], duree=6)),
 },
 'cyclistes-edpm': {
  2: ('Hors agglomération', dict(action='depasser', i=0, voie=-0.15, kmh=42, duree=8)),
  3: ('Je veux tourner à droite', R(4, feux={'clignotant': 'd'}, acteurs=[[0, 19, 0]], duree=7)),
  5: ('En agglomération', dict(action='depasser', i=0, voie=0.6, kmh=38, duree=8)),
  8: ('Avant de tourner', R(4, feux={'clignotant': 'd'}, acteurs=[[0, 22, 0]], duree=7)),
  9: ('Ce panneau signale', C),
 },
 'poids-lourds-2rm': {
  2: ('En agglomération, ce bus', A(22, acteurs=[[0, 16, -1.2, 1], [0, 22, 0, 3.6]], repart=[5, 18], duree=9)),
  3: ('Si je ne vois pas', D(38, acc=1.2, duree=7)),
  5: ('Dans un virage serré', P(2.3, 24, duree=6)),
  6: ('La vitesse d’une moto', dict(action='attendre', duree=5)),
 },
 'vehicules-prioritaires': {
  1: ('Que fais-tu d’abord', P(2.7, 15, ms=1600, camera='arriere', acteurs=[[0, 60, -2.4, 0.3], [0, 62, 0, 1.7]], duree=7)),   # exercice immersif : les pompiers nous dépassent
  2: ('Une voiture de pompiers', P(2.4, 12, acteurs=[[0, 44, -2.2, 0.5], [0, 58, 0, 1.9]], duree=7)),
  3: ('Ce gyrophare orange', D(20)),
  6: ('Un gyrophare orange', D(23, acc=1.8)),
  8: ('Au feu rouge', RIEN),
 },
 'nuit-eclairage': {
  2: ('La nuit, un piéton', P(0.9, 30)),
  4: ('Dans le brouillard', R(42, feux={'route': False, 'croisement': True, 'brouillardAv': True})),
  5: ('Je suis garé', RIEN),
  9: ('Tu es ébloui', P(2.15, 40, duree=7)),
  10: ('Tu suis une voiture', D(50, duree=7)),
  11: ('Les feux de route', C),
 },
 'intemperies': {
  2: ('Visibilité inférieure', V(50, 50)),
  3: ('Sur route enneigée', dict(action='freinage', camera='poursuite', duree=9)),
  4: ('La voiture semble', R(72, acc=1)),
  9: ('Le verglas', R(24, acc=1)),
  10: ('Ce panneau signale', R(42, acc=1.5)),
 },
 'montagne-tunnels-pn': {5: ('En montagne', RIEN), 7: ('En descente', R(36, acc=0.8))},
 'premiers-secours': {4: ('Le triangle', RIEN)},
 'ecoconduite': {0: ('Quel geste', A(79.6, duree=12))},
 'infractions': {5: ('Un excès', V(80, 80, acc=3))},
 'changer-direction-voie': {
  0: ('Quelle séquence', dict(action='voie', voie=-1.75, cote='g'), {'signaux': [['C12', 24]]}),   # le panneau était déjà dépassé
  1: ('Quel usager', A(20, acc=1.2, duree=8)),
  2: ('Je veux tourner à droite', R(6, feux={'clignotant': 'd'}, acteurs=[[0, 21, 0]], duree=7)),
  3: ('Mon clignotant', dict(action='voie', voie=-1.75, cote='g', attente=3, duree=7)),
  4: ('Une voiture roule', dict(action='voie', voie=-1.75, cote='g', attente=3.4, acteurs=[[0, 124, 0]], duree=8)),
  5: ('Pour changer de file', dict(action='voie', voie=-1.75, cote='g', attente=0.6, duree=6)),
  6: ('Je tourne à droite', R(4, acteurs=[[0, 20, 0]], duree=6)),
  7: ('Je veux tourner à gauche', A(15.8, acc=1.4, duree=7)),
  8: ('Je mets mon clignotant', R(20, acc=1.2)),
 },
 'placement-chaussee': {
  3: ('Je vais tout droit', dict(action='voie', voie=1.75, cote='d', kmh=17, attente=0.8, duree=6), {'signaux': [['C12', 19]]}),
  4: ('La voie de droite', C),
  5: ('Sur la voie d’insertion', dict(action='inserer', kmh=104, attente=2.4, duree=8)),
  6: ('J’ai manqué ma sortie', C),
  7: ('Des flèches de rabattement', dict(action='voie', voie=1.75, cote='d', kmh=21, attente=1.2, duree=6)),
  8: ('Ce panneau m’annonce', R(36)),
 },
 'intersections-complexes': {
  2: ('Un agent règle', A(19.8, acc=1.6, duree=6)),
  3: ('Feu orange clignotant', A(15.8, acc=1.6, acteurs=[[1, 0, -5]], repart=[3.4, 15], duree=8)),
  4: ('Je tourne à gauche', A(15.8, acc=1.2, duree=7)),
  5: ('Un tramway', A(17.6, acc=1.6, repart=[4.6, 15], duree=9)),
  6: ('Mon feu est vert', A(15.8, acc=1.6, acteurs=[[2, 22, 0, 3.4], [1, 20, 0, 4]], repart=[6.2, 18], duree=11)),
  7: ('Un camion garé', R(7, acc=1.6, duree=7)),
  8: ('La voiture d’en face', RIEN),
 },
 'controles-vehicule': {
  4: ('Un voyant rouge', dict(action='garer', voie=4.0, acc=3.2, feux={'detresse': True}, duree=8)),
  7: ('Avant de partir', RIEN),
 },
 'anticiper-dangers': {
  2: ('Un ballon traverse', A(acc=4, acteurs=[[0, 0, -2.6], [2, 0, -2.6, 0.7]], duree=6),
      {'acteurs': [{'type': 'ballon', 'S': 24, 'x': 2.6, 'vx': -2}, {'type': 'camion', 'S': 30, 'x': 4.5}, {'type': 'enfant', 'S': 23, 'x': 8.2, 'cache': True}]}),
  3: ('Un camion est garé', P(1.0, 17)),
  4: ('En roulant', C),
  5: ('Il commence à pleuvoir', D(60, acc=1.4)),
  6: ('Je roule à hauteur', D(96, acc=1.6)),
  7: ('Près d’une école', R(16), {'signaux': [['A13a', 22]]}),
  8: ('La voiture devant moi', A(17.2, acteurs=[[1, 0, -1.5], [0, 18, 0, 5.6]], repart=[6.4, 16], duree=9)),
 },
}

def main():
    L = json.load(open(F, encoding='utf8')); n = 0; ko = []
    for pid, items in DEMOS.items():
        ex = next((e for e in L if e['id'] == 'p-' + pid), None)
        if not ex: ko.append(pid); continue
        for i, val in items.items():
            debut, apres, *sup = val
            s = ex['situations'][i] if i < len(ex['situations']) else None
            if not s or not s['q'].startswith(debut): ko.append(f'{pid}#{i} : « {s and s["q"]} » ne commence pas par « {debut} »'); continue
            if s.get('mode') == 'qcm': ko.append(f'{pid}#{i} : question de cours'); continue
            s['apres'] = apres; n += 1
            for k, v in (sup[0] if sup else {}).items(): s[k] = v
    if ko: print('\n'.join(ko)); sys.exit(1)
    open(F, 'w', encoding='utf8').write(json.dumps(L, ensure_ascii=False, indent=1) + '\n')
    reste = [e['id'] + '#' + str(i) for e in L if e['meca'] == 'examen' for i, s in enumerate(e['situations']) if s.get('mode') != 'qcm' and 'apres' not in s]
    print(f'{n} démonstrations posées ; situations 3D sans démonstration : {reste or "aucune"}')

if __name__ == '__main__': main()
