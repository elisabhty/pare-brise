#!/usr/bin/env python3
"""L'image montre ce dont parle la question (décembre 2026).

Relecture des 180 situations 3D, image par image : quelques-unes parlaient d'un marquage, d'un voyant ou d'un relief que la
scène ne montrait pas. Ce script pose les repères manquants dans content/exercices.json. À lancer en dernier, après
pratique.py et demonstrations.py. Rejouable : une situation déjà corrigée ne change plus.

  jaune     : [de, à, tirets]     bordure de trottoir peinte en jaune
  marquages : [[S, x, genre], …]  flèches de rabattement, place réservée…
  pn        : S                   passage à niveau complet : barrières qui se baissent, croix de Saint-André, feux rouges
  voyant    : 'huile' | 'moteur'  voyant allumé au tableau de bord, montré dans la loupe
"""
import json, os, sys
F = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'content', 'exercices.json')
LIBRE = [-12, 0, 12, 24, 36, 48, 60]

# (exercice, début de la question, champs posés ou remplacés)
REPERES = [
    ('p-marquages', 'Une ligne jaune continue', dict(jaune=[-40, 160], libre=LIBRE)),
    ('p-marquages', 'Des flèches inclinées', dict(marquages=[[8, -1.75, 'rabat-droite'], [20, -1.75, 'rabat-droite'], [32, -1.75, 'rabat-droite'], [44, -1.75, 'rabat-droite']],
                                                  ligne=[{'de': -200, 'a': -10, 'type': 'discontinue'}, {'de': -10, 'a': 60, 'type': 'annonce'}, {'de': 60, 'a': 900, 'type': 'continue'}])),
    ('p-marquages', 'Sur une ligne mixte', dict(ligne='mixte')),
    ('p-arret-stationnement', 'Peux-tu t’y arrêter deux minutes', dict(marquages=[[25, 4.5, 'handicape']], libre=[12, 20, 25, 32], signaux=[['B6d', 30, 6.2]])),
    ('p-montagne-tunnels-pn', 'Que fais-tu', dict(pn=48)),
    ('p-montagne-tunnels-pn', 'En montagne, sur une route étroite', dict(relief='montagne')),
    ('p-montagne-tunnels-pn', 'En descente, pour ménager', dict(relief='montagne')),
    ('p-carrefours-feux', 'Le feu passe à l’orange, tu es très près', dict(signaux=[])),
    ('p-changer-direction-voie', 'Pour changer de file', dict(camera='drone')),
    ('p-intersections-complexes', 'La voiture d’en face tourne aussi', dict(camera='drone')),
    ('p-premiers-secours', 'Le triangle de présignalisation', dict(camera='arriere')),
    ('p-ecoconduite', 'Quel geste réduit', dict(carrefour={'S': 62, 'ligne': 'feu'}, apres={'action': 'arret', 'S': 57.6, 'duree': 12})),
    ('p-entretien', 'Quel réflexe', dict(voyant='huile')),
    ('p-controles-vehicule', 'Un voyant rouge s’allume en roulant', dict(voyant='huile')),
]
# un clignotant dont parle la question ; un usager remplacé (le passage à niveau a ses propres feux)
USAGERS = [
    ('p-poids-lourds-2rm', 'En agglomération, ce bus met son clignotant', 0, dict(clignotant='g')),
    # « légèrement en arrière », « dans son angle mort » : la voiture est bien là où le dit la question
    ('p-ecoconduite', 'Quel geste réduit', 0, dict(S=57.5)),
    ('p-changer-direction-voie', 'Une voiture roule à ma gauche, légèrement en arrière', 0, dict(S=-3.6)),
    ('p-aides-conduite', 'Peux-tu changer de voie sans regarder', 0, dict(S=-4.2)),
    ('p-anticiper-dangers', 'Je roule à hauteur d’une voiture', 0, dict(S=4.5)),
    ('p-montagne-tunnels-pn', 'Que fais-tu', 0, dict(type='pieton', S=-60, x=-14, etat=None)),
]
# des usagers trop loin pour qu'on les voie bien au moment de répondre
PLUS_PRES = [('p-poids-lourds-2rm', 'La vitesse d’une moto', 'moto', 34), ('p-nuit-eclairage', 'Que fais-tu', 'pieton', 52), ('p-autoroute', 'Un véhicule est arrêté sur la bande', 'ambulance', 40)]

def norme(t): return t.replace('\u00a0', ' ').replace('\u202f', ' ').replace("'", '’')

def main():
    d = json.load(open(F, encoding='utf8')); L = d if isinstance(d, list) else d['exercices']; n = 0; perdus = []
    for ex, debut, champs in REPERES:
        S = [s for e in L if e['id'] == ex for s in e['situations'] if norme(s['q']).startswith(norme(debut)) and s.get('mode', 'video') != 'qcm']
        if not S: perdus.append((ex, debut)); continue
        for s in S:
            for k, v in champs.items():
                if s.get(k) != v: s[k] = v; n += 1
    for ex, debut, i, champs in USAGERS:
        for e in L:
            if e['id'] != ex: continue
            for s in e['situations']:
                if norme(s['q']).startswith(norme(debut)) and s.get('mode', 'video') != 'qcm':
                    a = s['acteurs'][i]
                    for k, v in champs.items():
                        if v is None: n += k in a; a.pop(k, None)
                        elif a.get(k) != v: a[k] = v; n += 1
    for ex, debut, genre, S0 in PLUS_PRES:
        for e in L:
            if e['id'] != ex: continue
            for s in e['situations']:
                if norme(s['q']).startswith(norme(debut)):
                    for a in s.get('acteurs', []):
                        if a['type'] == genre and a['S'] > S0: a['S'] = S0; n += 1
    if perdus: print('INTROUVABLES :', perdus); sys.exit(1)
    json.dump(d, open(F, 'w', encoding='utf8'), ensure_ascii=False, indent=FORME[0], separators=FORME[1])
    if FORME[2]: open(F, 'a', encoding='utf8').write('\n')
    print(n, 'repères posés')

brut = open(F, encoding='utf8').read()
FORME = (1 if brut.startswith('[\n {') or brut.startswith('{\n "') else 2 if '\n  ' in brut[:200] else None, (',', ': ') if '": ' in brut[:400] else (',', ':'), brut.endswith('\n'))
main()
