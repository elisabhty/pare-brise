"""Les écrans ajoutés après la relecture d'un examinateur du permis (24 décembre 2026) : ce qui manquait pour l'examen.

Chaque écran : une idée, des phrases courtes, et la scène de ce que dit la voix. Ils se posent en dernier, quand les autres scripts
ont fini : « relecture » les retire du compte des rangs (panel_regles.py) et les reconnaît quand tout est rejoué.
  AJOUTS : (cours, rang d'avant l'ajout, écran)
"""
from panel_outils import *
from panel_lecons import SUIVI, FEUXV, TROTTOIR, ROSE, ROUGE, GRIS, BLEU, JAUNE, NOIR, feu, plots, texte_ego, VOISINE, CONTROLE_J, LOIN_R
AJOUTS = []
def ajoute(cours, rang, ch, type, eyebrow, titre, dire, **k): AJOUTS.append((cours, rang, dict(type=type, ch=ch, eyebrow=eyebrow, titre=titre, dire=dire, ajout=True, relecture=True, **k)))

# 1. Les panonceaux, puis la couleur des panneaux de direction : avant la méthode
ajoute(1, 12, 3, 'panneaux', 'Sous le panneau', 'Le petit panneau', 'Un petit panneau blanc, juste sous le grand : on l’appelle un panonceau. Il précise le message. 150 mètres, écrit tout seul : le danger commence dans 150 mètres. 150 mètres entre deux flèches : le danger dure 150 mètres.',
       panneaux=['X_PAN1', 'X_PAN2'], etiquettes=[['Tout seul', 'Le danger est dans 150 m'], ['Entre deux flèches', 'Il dure 150 m']], sync=[2.0, 3.0],
       decor=scene('route', 'plan', 22, ligne='discontinue', signaux=[['A14', 104, 4.6, 1.8, '150 m']], acteurs=[auto(150, -1.75, GRIS, kmh=-50)]),
       plans=[plan(3, scene('route', 'plan', 22, ligne='discontinue', signaux=[['A14', 62, 4.6, 1.8, '|150 m']], acteurs=[auto(130, -1.75, BLEU, kmh=-50)]))])
ajoute(1, 12, 3, 'panneaux', 'Pour trouver ta route', 'La couleur te dit où tu vas', 'Les panneaux de direction ont aussi leur code. Fond bleu : ta route passe par l’autoroute. Fond vert : elle va vers une grande ville. Fond blanc : un endroit tout près. Fond jaune : une déviation, pour le moment.',
       panneaux=['X_DBLEU', 'X_DVERT', 'X_DBLANC', 'X_DJAUNE'], etiquettes=[['Bleu', 'Par l’autoroute'], ['Vert', 'Une grande ville'], ['Blanc', 'Tout près'], ['Jaune', 'Une déviation']], sync=[1.0, 2.0, 3.0, 4.0],
       decor=scene('route', 'plan', 34, ligne='discontinue', signaux=[['X_DBLEU', 78, 5.0, 2.2], ['X_DVERT', 112, 5.0, 2.2], ['X_DBLANC', 146, 5.0, 2.2], ['X_DJAUNE', 180, 5.0, 2.2]], acteurs=[auto(210, -1.75, GRIS, kmh=-60)]))

# 6. La flèche orange qui clignote, à côté du feu rouge
FEUV = cadre([28, -0.6, 8.0], [45, 4.6, 0.8], 42, large=48)
ajoute(6, 5, 1, 'situation', 'Les feux', 'Une flèche orange qui clignote', 'Le feu est rouge, mais une flèche orange clignote à côté. Tu peux passer, seulement dans le sens de la flèche. Avant, laisse passer tout le monde, même ce piéton. La voie est libre : tu tournes doucement.',
       env='ville', camera='fixe', cadre=FEUV, kmh=16, depart=24, libre=[28, 36], carrefour={'S': 46, 'ligne': 'feu'}, feux={'clignotant': 'd'},
       acteurs=[feu(flecheO='d'), usager('pieton', 50.4, 9.0, haut=ROSE)], script=[[0.2, 'arret', 40.4], ['p1+1', 'acteur', 1, -3.4, 0], ['p3', 'suivre', [[37.4, 1.75], [41, 1.9], [43.2, 2.9], [44.2, 5.4], [44.25, 12], [44.25, 50]]], ['p3+0.2', 'vitesse', 12, 1.4]],
       loupes=[loupe(0, 4, feu='rouge', flecheO='d', texte='Flèche orange')],
       aides=[fleche([[41, 1.8], [43.4, 2.6], [44.3, 5.4], [44.3, 12]], 'orange', p=1, fin=2), cible(1, 0.9, p=2, fin=3, texte=['Il traverse', 'tu attends'])])

# 7. La ligne de dissuasion
ajoute(7, 4, 0, 'situation', 'Ligne de dissuasion', 'Les mêmes traits, sur des kilomètres', 'Encore des traits longs et rapprochés, mais ils continuent, sans aucune flèche au sol. C’est une ligne de dissuasion : ici, dépasser est risqué. Tu dépasses seulement un véhicule très lent, comme ce tracteur. Et seulement si personne n’arrive en face.',
       env='route', camera='fixe', cadre=cadre([-12, 1.0, 11], [18, 0.0, 0], 46, large=46, suit=True), kmh=26, ligne='annonce', acteurs=[usager('tracteur', 24, 1.75, kmh=24)], script=[['p2+1.6', 'depasser', 0, {'kmh': 54, 'marge': 7}]],
       aides=[dict(type='repere', ego=True, dx=-1.75, dz=10, hauteur=0.5, p=0, fin=1, texte=['Pas de flèches', 'elle ne s’arrête pas']), cible(0, 2.0, p=1.4, fin=2.4, texte=['Très lent', 'tu peux le dépasser'])])

# 8. Le passage étroit : B15 et C18
ETROIT_V = cadre([-10, 3.4, 8.6], [22, 0.2, 0.2], 46, large=48, suit=True)
ajoute(8, 6, 2, 'panneaux', 'Passage étroit', 'Qui passe en premier ?', 'La route se resserre : il n’y a plus la place pour deux. Rond bordé de rouge : tu laisses passer ceux d’en face. Carré bleu : c’est toi qui passes en premier. Ton astuce : la flèche rouge, c’est celui qui attend.',
       panneaux=['B15', 'C18'], etiquettes=[['Rond bordé de rouge', 'Tu laisses passer'], ['Carré bleu', 'Tu passes en premier']], sync=[1.0, 2.0],
       decor=scene('route', 'fixe', 20, cadre=ETROIT_V, ligne=[], signaux=[['B15', 25, 4.6, 1.8]], acteurs=[auto(72, -1.75, ROUGE, kmh=-24)], aides=[plots(34, 3.0, 5, 2.4), plots(34, 1.7, 5, 2.4), plots(34, 0.5, 5, 2.4), cible(0, 1.8, p=1, texte=['En face', 'elle passe d’abord'])], script=[[0.4, 'arret', 27]]),
       plans=[plan(2, scene('route', 'fixe', 15, cadre=ETROIT_V, depart=0, ligne=[], signaux=[['C18', 38, 4.6, 1.8]], acteurs=[auto(74, -1.75, ROUGE, kmh=-14)], aides=[plots(46, -3.0, 5, 2.4), plots(46, -1.7, 5, 2.4), plots(46, -0.5, 5, 2.4), cible(0, 1.8, p=2, texte=['Elle attend', 'tu passes'])], script=[[0.3, 'vers', 0, 0, 0, 1.0]]))])

# 9. La zone bleue, le stationnement alterné, le stationnement dangereux
ajoute(9, 5, 1, 'chiffres', 'Le plus grave', 'Se garer là où on ne voit plus', 'Mal garée, ta voiture peut aussi cacher la route. En haut d’une côte, dans un virage, près d’un carrefour ou d’un passage à niveau : on ne voit plus qui arrive. C’est un stationnement dangereux. 135 euros, et 3 points en moins.',
       items=[['135', '€', 'l’amende'], ['3', 'points', 'en moins sur ton permis']], sync=[3.0, 3.42], vitesse=0,
       decor=scene('route', 'fixe', 0, cadre=cadre([-6, 6.4, 8.4], [28, -0.4, 0], 46, large=48), depart=-40, ligne='continue', virage=-2.6, acteurs=[auto(20, 2.6, ROUGE), auto(-10, 1.75, GRIS, kmh=22), auto(66, -1.75, BLEU, kmh=-26)], aides=[cible(0, 1.9, p=1, couleur='rouge', texte=['Dans un virage', 'on ne voit plus rien'])], script=[['p0+3', 'vers', 1, 0, 0, 3]]))
ajoute(9, 3, 1, 'panneaux', 'Zone bleue', 'Avec un disque', 'Ce panneau annonce une zone bleue : te garer est permis, mais pas longtemps. Pose ton disque derrière le pare-brise, réglé sur ton heure d’arrivée. Pas de disque, ou temps dépassé : 35 euros.',
       panneaux=['B6b3'], etiquettes=[['Zone bleue', 'Disque obligatoire']], sync=[0.5],
       decor=scene('ville', 'fixe', 20, cadre=TROTTOIR, depart=4, libre=[16, 24, 32, 40], signaux=[['B6b3', 35, 6.3, 1.7]], script=[[0, 'clignotant', 'd'], [0.2, 'voie', 4.3, 1900], [0.4, 'arret', 31], ['p1', 'clignotant', None]], acteurs=[usager('pieton', 40, 7.0, kmh=-2)], aides=[texte_ego('Ton disque', 'à l’heure d’arrivée', p=1, fin=2)]))
ajoute(9, 3, 1, 'panneaux', 'Chacun son tour', 'Un côté, puis l’autre', 'Dans certaines rues, on change de côté deux fois par mois. 1-15 : interdit de se garer de ce côté, du 1er au 15. 16-31 : interdit de ce côté, du 16 à la fin du mois. On déplace sa voiture le dernier jour, entre 20 h 30 et 21 h.',
       panneaux=['B6a2', 'B6a3'], etiquettes=[['1-15', 'Interdit ici du 1er au 15'], ['16-31', 'Interdit ici du 16 à la fin']], sync=[1.0, 2.0],
       decor=scene('ville', 'fixe', 0, cadre=cadre([12, 0, 4.6], [30, 5.0, 1.6], 40, large=42), depart=-20, libre=[16, 24, 32, 40], signaux=[['B6a2', 30, 6.3, 1.9]], acteurs=[usager('pieton', 34, 7.3, kmh=-2)]),
       plans=[plan(2, scene('ville', 'fixe', 0, cadre=cadre([12, 0, 4.6], [30, 5.0, 1.6], 40, large=42), depart=-20, libre=[16, 24, 32, 40], signaux=[['B6a3', 30, 6.3, 1.9]], acteurs=[usager('pieton', 28, 7.3, kmh=2, haut=ROSE)]))])

# 22. Le chargement qui dépasse
ajoute(22, 4, 2, 'situation', 'Le chargement', 'Quand ça dépasse derrière', 'Ces planches sont plus longues que ta voiture. À l’arrière, elles peuvent dépasser de 3 mètres au plus. Dès qu’elles dépassent d’un mètre, tu les signales : ici, un carré rouge et blanc. À l’avant, rien ne doit dépasser.',
       env='route', camera='fixe', cadre=cadre([-10.5, -5.2, 4.4], [0.6, 2.0, 0.7], 42, large=44, suit=True), kmh=44, ligne='discontinue', ego={'planches': True}, acteurs=[auto(150, -1.75, GRIS, kmh=-60)],
       aides=[dict(type='repere', ego=True, dz=-2.6, dx=0, hauteur=1.9, p=1, fin=2, texte=['3 mètres', 'au plus']), dict(type='repere', ego=True, dz=-3.2, dx=0, hauteur=1.7, p=2, fin=3, texte=['Plus d’un mètre', 'tu le signales']), dict(type='repere', ego=True, dz=3.4, dx=0, hauteur=1.6, p=3, texte=['À l’avant', 'rien'])])

# 31. Le losange blanc
LOS = dict(sansGarees=True, marquages=[[S, -1.75, 'losange'] for S in range(20, 640, 34)])
ajoute(31, 4, 0, 'panneaux', 'Les voies réservées', 'Pas pour tout le monde', 'Un losange blanc sur un carré bleu, ou peint au sol : cette voie est réservée. Souvent, elle est pour le covoiturage : au moins deux personnes dans la voiture. Seul à bord, tu restes sur les autres voies. Sinon, c’est 135 euros. Un panneau peut aussi l’ouvrir à d’autres voitures : lis-le.',
       panneaux=['C118'], etiquettes=[['Losange blanc', 'Voie réservée']], sync=[0.24],
       decor=scene('autoroute', 'fixe', 60, cadre=VOISINE, ligne='discontinue', signaux=[['C118', 158, 7.4, 2.4], ['C118', 392, 7.4, 2.4]], acteurs=[auto(-46, -1.75, ROUGE, kmh=78), auto(52, 1.75, GRIS, kmh=60)],
                   aides=[dict(type='repere', ego=True, dx=-3.5, dz=10, hauteur=0.6, p=0, fin=1, texte=['Le losange', 'peint au sol']), cible(0, 1.8, p=1, fin=2, couleur='vert', texte=['Ils sont deux', 'elle a le droit']), texte_ego('Seul à bord', 'tu restes ici', p=2, fin=4)], **LOS))

# 33. Le klaxon
ajoute(33, 3, 0, 'situation', 'Prévenir', 'Le klaxon, seulement en cas de danger', 'Regarde : cette voiture recule vers toi, et son conducteur ne te voit pas. Un coup de klaxon, bref : elle s’arrête. En ville, le klaxon sert seulement à ça : un danger immédiat. La nuit, préviens plutôt avec un appel de phares.',
       env='ville', camera='fixe', cadre=cadre([-10, -2.6, 6.2], [12, 1.8, 0.6], 44, large=46, suit=True), kmh=14, ligne='discontinue', libre=[8, 16, 24, 32], acteurs=[auto(25, 1.75, ROUGE, kmh=-3.4, cap=0)], script=[[0.4, 'arret', 13], ['p1+0.9', 'acteur', 0, 0, 0]],
       aides=[cible(0, 1.9, p=0.4, fin=1, couleur='rouge', texte=['Elle recule', 'sans te voir']), texte_ego('Un coup bref', 'elle s’arrête', p=1, fin=2)],
       plans=[plan(3, scene('ville', 'fixe', 14, cadre=cadre([-10, -2.6, 6.2], [12, 1.8, 0.6], 44, large=46, suit=True), meteo='nuit', feux={'croisement': True}, ligne='discontinue', libre=[8, 16, 24, 32], acteurs=[auto(27, 3.9, GRIS, cap=-16)], script=[[0.4, 'arret', 15], ['p3+1.6', 'feux', {'route': True}], ['p3+2', 'feux', {'route': False}], ['p3+2.4', 'feux', {'route': True}], ['p3+2.8', 'feux', {'route': False}]], aides=[texte_ego('Appel de phares', 'sans bruit', p=3)]))])

# 35. Le permis B et la remorque
ajoute(35, 2, 0, 'chiffres', 'Le permis B', 'Ce que tu peux conduire', 'Avec le permis B, ta voiture pèse 3,5 tonnes au plus. 9 places au plus, la tienne comprise. Tu peux tirer une remorque de 750 kilos. Plus lourde ? Oui, si la voiture et la remorque ne dépassent pas 3,5 tonnes ensemble. Au-delà, il faut une formation, ou un autre permis.',
       items=[['3,5', 't', 'au plus, pour la voiture'], ['9', 'places', 'au plus, la tienne comprise'], ['750', 'kg', 'de remorque']], sync=[0.55, 1.0, 2.5], vitesse=0,
       decor=scene('route', 'fixe', 46, cadre=cadre([-12, -5.6, 5.0], [0, 1.9, 0.7], 42, large=44, suit=True), ligne='discontinue', ego={'remorque': True}, acteurs=[auto(150, -1.75, GRIS, kmh=-60)]))

# les questions qui vont avec : (cours, identifiant, question, réponses (* : la bonne), explication)
QUESTIONS = [
('panneaux', 'px-pan', 'Sous un panneau de danger, un petit panneau indique 150 m entre deux flèches. Cela veut dire :', ['le danger commence dans 150 mètres', '*le danger dure 150 mètres', 'je dois m’arrêter dans 150 mètres'], 'Entre deux flèches, c’est une longueur : le danger dure 150 mètres. Écrit tout seul, ce serait une distance : il commence dans 150 mètres.'),
('panneaux', 'px-dir', 'Un panneau de direction à fond bleu m’indique :', ['une déviation', 'un village tout près', '*une route qui passe par l’autoroute'], 'Bleu, c’est l’autoroute. Vert, une grande ville. Blanc, un endroit tout près. Jaune, une déviation.'),
('carrefours-feux', 'cfx-fleche', 'Le feu est rouge, et une flèche orange clignote vers la droite. Je veux tourner à droite :', ['j’attends le feu vert', '*je peux passer, en laissant passer tout le monde', 'je passe, je suis prioritaire'], 'La flèche orange qui clignote te permet de passer dans son sens. Mais tu n’es pas prioritaire : piétons, vélos et voitures passent avant toi.'),
('marquages', 'mx-dissuasion', 'Des traits longs et rapprochés se suivent sur des kilomètres, sans flèche au sol. Je peux dépasser :', ['toutes les voitures', '*seulement un véhicule très lent', 'personne'], 'C’est une ligne de dissuasion. Tu dépasses seulement un véhicule très lent, comme un tracteur, et si personne n’arrive.'),
('depassement', 'dx-etroit', 'Passage étroit. Un rond bordé de rouge montre deux flèches, une rouge et une noire. Je dois :', ['*laisser passer ceux d’en face', 'passer en premier', 'faire demi-tour'], 'Rond bordé de rouge : tu laisses passer ceux d’en face. La flèche rouge, c’est celui qui attend : ici, c’est toi.'),
('arret-stationnement', 'sx-dangereux', 'Me garer dans un virage, là où on voit mal, c’est un stationnement :', ['gênant', 'très gênant', '*dangereux'], 'C’est dangereux : les autres ne voient plus qui arrive. L’amende est de 135 euros, avec 3 points en moins.'),
('arret-stationnement', 'sx-bleue', 'En zone bleue, je règle mon disque sur :', ['*mon heure d’arrivée', 'mon heure de départ', 'l’heure où je dois partir'], 'Ton heure d’arrivée. Le contrôleur sait ainsi depuis quand tu es garé.'),
('arret-stationnement', 'sx-alterne', 'Le stationnement change de côté deux fois par mois. Du 1er au 15, je me gare du côté :', ['*des numéros impairs', 'des numéros pairs', 'que je veux'], 'Du 1er au 15, du côté des numéros impairs : 1, 3, 5. Du 16 à la fin du mois, du côté des numéros pairs.'),
('securite-passagers', 'spx-charge', 'À l’arrière de ma voiture, un chargement peut dépasser au maximum de :', ['1 mètre', '*3 mètres', '5 mètres'], '3 mètres au plus, et tu le signales dès qu’il dépasse d’un mètre. À l’avant, rien ne doit dépasser.'),
('placement-chaussee', 'pcx-losange', 'Une voie est marquée d’un losange blanc, pour le covoiturage. Je suis seul à bord :', ['je l’emprunte si elle est vide', '*je reste sur les autres voies', 'je l’emprunte avec mes feux de détresse'], 'Un losange blanc, c’est une voie réservée. Seul à bord, tu n’y vas pas, même si elle est vide : 135 euros.'),
('anticiper-dangers', 'adx-klaxon', 'En ville, le jour, j’utilise le klaxon :', ['pour saluer un ami', 'pour faire avancer la file', '*seulement en cas de danger immédiat'], 'En ville, le klaxon sert seulement à éviter un danger immédiat. La nuit, préviens plutôt par un appel de phares.'),
('demarches-conducteur', 'dcx-remorque', 'Avec le permis B, je peux toujours tirer une remorque de :', ['*750 kilos', '1 500 kilos', '3 500 kilos'], '750 kilos. Une remorque plus lourde est possible si l’ensemble, voiture et remorque, ne dépasse pas 3,5 tonnes.'),
]
