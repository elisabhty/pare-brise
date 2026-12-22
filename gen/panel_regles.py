"""La règle, dessinée sur la scène arrêtée après la réponse (« regarde la scène » : il faut qu'il y ait quelque chose à voir).

Demandé par Laurent (moniteur), Oksana, Julien, Nathalie, David, Chloé et Fatou : l'image s'arrête au moment de décider, et la
règle s'y dessine : la ligne où s'arrêter, celui qui passe d'abord, la distance à garder, notre trajectoire. « Voir le geste »
joue ensuite la suite. Une question sans route montre le dessin du cours.

  R('3.1', aides…, cam=…, **fin)   question 1 du cours 3 : « fin » de la situation (les mêmes champs qu'une situation, plus « aides »)
  V('7.3', (écran, plan), …)       la question prend la mise en scène d'un écran du cours, arrêtée ; sans « regle », elle n'en dessine pas
  D('22.4', 'ceintures')           question sans route : le dessin (planches.js) affiché avec l'explication
"""
RS, VS, DS = [], [], []
GRIS, ROUGE, BLEU, NOIR, BLANC, JAUNE, VERT = 0x9AA3AF, 0xE84A4A, 0x3A6DF0, 0x2E3440, 0xF4F6FA, 0xF2B233, 0x2FA37A
def R(cle, *aides, cam=None, **fin):
    if cam: fin['camera'] = 'fixe' if isinstance(cam, dict) else cam
    if isinstance(cam, dict): fin['cadre'] = cam
    RS.append((cle, dict(fin, aides=list(aides))))
def V(cle, de, *regle, fin=None, **k): VS.append((cle, de, k, dict(fin or {}, aides=list(regle)) if regle else None))
def D(cle, planche): DS.append((cle, planche))
def cadre(oeil, vise, fov=44, large=46, **k): return dict(oeil=oeil, vise=vise, fov=fov, large=large, **k)

# ---------- ce qu'on dessine
RAYON = dict(voiture=1.8, velo=1.1, pieton=1.0, enfant=0.9, moto=1.2)
def A(i, t1, t2='', c='jaune', r=1.8, h=None): return dict(type='cible', acteur=i, rayon=r, couleur=c, texte=[t1, t2], **({'hauteur': h} if h else {}))   # quelqu'un, entouré
def E(t1, t2='', h=2.0): return dict(type='repere', ego=True, hauteur=h, texte=[t1, t2])                                                          # notre voiture
def P(t1, t2='', S=None, x=None, h=3.7): return dict(type='repere', panneau=True, hauteur=h, texte=[t1, t2], **({} if S is None else {'S': S}), **({} if x is None else {'x': x}))   # le panneau
def L(S, t1='Tu t’arrêtes', t2='avant la ligne', x=1.75): return dict(type='zone', S=S, x=x, long=0.7, large=3.4, couleur='jaune', opacite=0.9, contour=False, texte=[t1, t2])      # la ligne
def Z(long, t1, t2='', c='vert', large=2.2, dx=0, debut=2.3): return dict(type='zone', ego=True, dx=dx, dz=debut + long / 2, long=long, large=large, couleur=c, opacite=0.45, texte=[t1, t2], etiquette=1)   # la distance devant nous
def G(S, x, long, large, t1, t2='', c='rouge', etq=0): return dict(type='zone', S=S, x=x, long=long, large=large, couleur=c, opacite=0.42, texte=[t1, t2], etiquette=etq)     # une place sur la route
def M(i, t1='Angle mort', t2='', dx=2.05, dz=-2.6, long=5.2, large=1.9, etq=1): return dict(type='zone', long=long, large=large, couleur='rouge', opacite=0.42, dx=dx, dz=dz, texte=[t1, t2], etiquette=etq, **({'ego': True} if i is None else {'acteur': i}))   # un angle mort
def F(pts, t1='', t2='', c='vert', w=0.75): return dict(type='fleche', ego=True, points=pts, couleur=c, large=w, texte=[t1, t2])                     # une trajectoire
DROIT = [[2.8, 0], [12, 0], [22, 0]]; SERRE = [[2.8, 0], [8, 0.9], [15, 1.5]]; GAUCHE = [[2.8, 0], [9, -1.1], [19, -3.4], [27, -3.5]]; DROITE = [[2.8, 0], [9, 1.1], [19, 3.4], [27, 3.5]]
DOUBLE = [[2.8, 0], [7, -1.4], [13, -3.3], [26, -3.4], [35, -0.4], [40, 0]]
HAUT = cadre([-13, -4.8, 13], [15, 0.4, 0], 46, 48, suit=True); LOIN = cadre([-16, -6, 19], [22, 0.4, 0], 46, 50, suit=True); COTE = cadre([-9.5, -1.6, 6.4], [9, 1.4, 0.2], 44, 46, suit=True)
DERRIERE = cadre([11.5, -2.6, 4.4], [-7, 3.2, 0.5], 44, 46, suit=True)      # de l'avant, vers l'arrière : qui arrive derrière nous
CROISE = lambda S: cadre([S - 24, -4.2, 11.5], [S - 3, 2.2, 0], 44, 48)
def CARREFOUR(S): return cadre([S - 21, -4.6, 13.5], [S + 1, 1.6, 0], 44, 50)

# ====================================================================== 1. Les panneaux
R('1.1', P('Triangle', 'danger devant'))
R('1.2', L(19.6, 'Arrêt complet', 'roues immobiles'), cam=CARREFOUR(24))
R('1.5', P('Bord rouge', 'une interdiction'))
R('1.6', P('Une seule barre', 'arrêt permis'))
R('1.7', P('Pointe en bas', 'cède le passage'))
R('1.8', L(23.8, 'Arrêt complet', 'même si c’est libre'), cam=CARREFOUR(28))
R('1.9', P('Fond jaune', 'signalisation temporaire'))
R('1.10', P('Panneau barré', 'la limitation prend fin'))
R('1.12', P('Losange jaune', 'route prioritaire'))
# ====================================================================== 2. Les vitesses
R('2.2', E('110 km/h', 'sous la pluie'), cam='poursuite')
R('2.3', P('70 km/h', 'au maximum'))
R('2.4', P('Le nom d’une ville', '50 dès le panneau'))
R('2.5', E('110 km/h', 'sous la pluie, pas 130'), cam='poursuite')
R('2.6', P('Zone 30', '30 dans toute la zone'))
R('2.7', E('110 km/h', 'en permis probatoire'), cam='poursuite')
R('2.8', E('80 km/h', '90 seulement par temps sec'), cam='poursuite')
R('2.11', P('Le nom d’une ville', '50 au maximum'))
R('2.13', E('110 km/h', 'en permis probatoire'), cam='poursuite')
R('2.14', E('50 km/h', 'visibilité sous 50 m'), cam='poursuite')
# ====================================================================== 3. Les priorités
R('3.1', A(0, 'À ta droite', 'elle passe d’abord'), L(15.8, 'Tu t’arrêtes', 'pour la laisser passer'), cam=CARREFOUR(20))
R('3.2', A(0, 'Elle passe', 'avant toi'), L(21.6, 'Cède ici', ''), cam=CARREFOUR(26))
R('3.3', L(23.8, 'Arrêt à la ligne', 'même sans personne'), cam=CARREFOUR(28))
R('3.4', A(0, 'À ta droite', 'tu la laisses passer'), A(1, 'À ta gauche', 'elle te laisse passer', 'vert'))
R('3.5', A(0, 'Elle passe', 'avant toi'), L(15.8, 'Cédez le passage', ''))
R('3.6', F(DROIT, 'Tu passes', 'route prioritaire'), A(0, 'Elle attend', '', 'rouge'))
R('3.7', F(DROIT, 'Tu passes', 'tout droit'), A(0, 'Elle attend', 'elle coupe ta route', 'rouge'))
R('3.8', A(0, 'Le cycliste', 'passe avant toi', r=1.1), L(15.8, 'Arrêt complet', ''))
R('3.11', P('Une croix', 'priorité à droite'))
R('3.12', P('Gros trait noir', 'une seule intersection'))
R('3.13', P('Trois flèches', 'un giratoire'))
# ====================================================================== 4. Les distances
BANDES = lambda r, f, a, b: dict(type='bandes', reac=r, frein=f, textes=[a, b])
R('4.1', Z(15, '15 m', 'avant de freiner', 'orange'), cam=HAUT)
R('4.2', Z(42, '2 secondes', 'au moins'), cam=LOIN)
R('4.4', BANDES(15, 10, ['15 m', 'pour réagir'], ['10 m', 'pour freiner']), cam=HAUT)
R('4.6', BANDES(15, 10, ['Réaction', '15 m à 50'], ['Freinage', '10 m à 50']), cam=HAUT)
R('4.8', Z(27, '27 m', 'en une seconde', 'orange'), cam=HAUT)
R('4.10', Z(56, '2 secondes', '61 m à 110'), cam=LOIN)
R('4.11', Z(26, 'Réaction plus longue', 'fatigue ou alcool', 'orange'), cam=HAUT)
# ====================================================================== 6. Les carrefours et les feux
R('6.1', L(41.6, 'Tu t’arrêtes', 'avant la ligne'), cam=HAUT)
R('6.2', A(0, 'Il tourne déjà', 'il passe d’abord'), L(19.4, 'Cède ici', ''))
R('6.3', P('Trois flèches', 'un giratoire'))
R('6.4', P('Trois points de couleur', 'des feux devant'))
R('6.5', A(1, 'Il finit de traverser', 'tu attends', r=1.0), L(15.8, 'Tu attends', ''), cam=cadre([-1, -4.6, 12.5], [23, 1, 0], 44, 48), depart=11, carrefour=dict(S=20, ligne='feu'), passage=26, acteurs=[dict(type='feu', S=15.5, x=5.2, etat='vert'), dict(type='pieton', S=26, x=1.2, cap=-90)])
R('6.6', A(0, 'Elle tourne déjà', 'elle passe d’abord'))
R('6.7', A(1, 'À ta droite', 'elle passe d’abord'), L(15.8, 'Tu t’arrêtes', ''))
R('6.9', F(DROIT, 'Tu passes', 'freiner fort serait dangereux'), cam=HAUT)
R('6.10', E('Ralentis', 'regarde les panneaux'), A(0, 'Sous le feu', 'un panneau, ou rien', r=0.8))
R('6.11', F([[2.8, 0], [8, 0.5], [13, 3.2], [16, 7.5]], 'Voie de droite', 'première sortie'))
# ====================================================================== 7. Les marquages
R('7.1', E('Tu restes derrière', 'ligne continue'), cam=COTE)
V('7.2', (3, None), dict(type='repere', ego=True, dx=-1.75, dz=9, hauteur=0.5, texte=['Ligne d’annonce', 'traits longs, petits espaces']), dict(type='repere', S=62, x=0, hauteur=0.5, texte=['Ligne continue', 'elle commence ici']),
  ligne=[dict(de=-200, a=-30, type='discontinue'), dict(de=-30, a=60, type='annonce'), dict(de=60, a=900, type='continue')], acteurs=[dict(type='tracteur', S=30, x=1.75)])
V('7.3', (4, 2), dict(type='repere', hauteur=0.6, S=14, x=5.7, texte=['Jaune en pointillés', 'arrêt bref seulement']), signaux=None, acteurs=[dict(type='pieton', S=23.4, x=6.9, cap=90)])
V('7.4', (2, 0), dict(type='zone', ego=True, dx=-1.59, dz=16, long=26, large=0.34, couleur='jaune', opacite=0.75, contour=False, texte=['Ton côté : continue', 'tu ne passes pas'], etiquette=0))
V('7.5', (3, 0), E('Tu as la place ?', 'termine vite, sinon reviens'), acteurs=[dict(type='voiture', S=9, x=1.75, couleur=GRIS)])
V('7.6', (4, 0), G(35, 0, 40, 2.5, 'Zébras', 'ni rouler, ni se garer'))
R('7.7', dict(type='repere', hauteur=0.6, S=14, x=5.6, texte=['Jaune continue', 'ni arrêt, ni stationnement']))
R('7.8', F([[2.8, 0], [9, 1.1], [17, 3.4], [25, 3.5]], 'Rabats-toi', 'à droite'), voie=-1.75)
R('7.9', dict(type='zone', ego=True, dx=-1.59, dz=13, long=22, large=0.34, couleur='jaune', opacite=0.75, contour=False, texte=['Ton côté', 'la ligne la plus proche'], etiquette=1), cam=COTE)
# ====================================================================== 8. Dépasser
R('8.1', E('Tu restes derrière', 'le virage cache la route'), cam=COTE)
R('8.3', P('Dépassement interdit', 'tu restes derrière'), cam=HAUT)
R('8.4', A(1, 'Elle arrive en face', 'tu attends', 'rouge'), cam=LOIN)
R('8.5', F(SERRE, 'Serre à droite', 'sans accélérer'), cam=HAUT)
V('8.6', (2, 2), F([[2.8, 0], [8, 1.4], [15, 1.7], [22, 0.2]], 'Par la droite', 'l’exception'), depart=26, acteurs=[dict(type='voiture', S=40, x=1.0, couleur=ROUGE, clignotant='g'), dict(type='voiture', S=74, x=-1.75, couleur=GRIS, cap=180)])
R('8.8', P('Voiture rouge', 'ne dépasse pas'))
R('8.9', dict(type='zone', long=8, large=1.5, couleur='orange', acteur=0, dx=-1.15, dz=2.4, opacite=0.5, texte=['1,50 m', 'si personne n’arrive'], etiquette=1), cam=COTE, voie=0.05, acteurs=[dict(type='velo', S=1.6, x=2.9)])
R('8.10', F([[2.8, 0], [9, 1.1], [18, 3.4], [26, 3.5]], 'Tu reviens', 'quand tu le vois en entier'), A(0, 'Dans le rétroviseur', 'du milieu', r=2.0), cam=cadre([-19, -5.5, 12], [9, 0.4, 0], 46, 50, suit=True), acteurs=[dict(type='tracteur', S=-7, x=1.75)])
R('8.11', E('Tu restes derrière', 'intersection toute proche'), cam=HAUT)
# ====================================================================== 9. Arrêt et stationnement
V('9.8', (4, 2), dict(type='repere', hauteur=0.6, S=27, x=4.5, texte=['Charger, décharger', 'oui, puis tu repars']))
V('9.1', (1, None), E('Tu restes au volant', 'c’est un arrêt'), kmh=0, depart=0, voie=4.3, libre=[-8, 0, 8, 16], cadre=cadre([15, -1.2, 4.2], [0.4, 5.0, 0.8], 42, 42), acteurs=[dict(type='pieton', S=1.6, x=6.3, haut=ROUGE, cap=60)])
R('9.2', P('Place réservée', 'même deux minutes, non'))
R('9.3', P('Une croix', 'ni arrêt, ni stationnement'))
R('9.4', F([[2.8, 0], [9, -0.9], [18, -1.0]], 'Écarte-toi', 'la portière peut s’ouvrir'), cam=COTE, acteurs=[dict(type='portiere', S=22, x=4.6, ouverte=True)])
R('9.5', P('Une seule barre', 'stationnement interdit'))
R('9.6', G(26, 3.2, 3.4, 5.4, 'Passage piéton', 'très gênant'), cam=cadre([4, -3.4, 8.5], [26, 2.6, 0], 42, 46))
R('9.7', A(0, 'Un vélo arrive', 'regarde avant d’ouvrir', 'rouge', r=1.1), cam=DERRIERE)
# ====================================================================== 10. L'autoroute
R('10.1', A(0, 'Déjà sur l’autoroute', 'elle passe d’abord'), F(GAUCHE, 'Tu entres', 'quand il y a la place'), cam=HAUT)
V('10.2', (5, None), dict(type='cible', acteur=0, rayon=1.0, couleur='vert', texte=['Derrière la glissière', 'à l’abri']), depart=0, voie=5.0, feux=dict(detresse=True), acteurs=[dict(type='camion', S=-46, x=1.75), dict(type='voiture', S=34, x=-1.75, couleur=GRIS)],
  fin=dict(acteurs=[dict(type='pieton', S=-3.4, x=8.5, gilet=True), dict(type='pieton', S=-4.6, x=8.7, haut=ROUGE), dict(type='camion', S=-46, x=1.75)]))
R('10.3', P('Autoroute', '130, sans piétons ni vélos'))
R('10.4', A(0, 'Un seul chevron', 'trop près', 'rouge'), Z(44, 'Il en faut deux', ''), cam=LOIN)
R('10.5', F(GAUCHE, 'Change de voie', 'si tu peux'), A(0, 'Véhicule arrêté', 'ralentis', 'rouge', r=2.4), cam=HAUT)
R('10.6', E('Feux de détresse', 'préviens ceux de derrière'), cam=COTE, feux=dict(detresse=True))
R('10.7', G(-3.5, 8.6, 5, 1.8, 'Derrière la glissière', 'avec ton gilet', 'vert'), cam=cadre([-13.5, 1.6, 5.2], [3, 6.6, 0.6], 44, 50, suit=True), feux=dict(detresse=True))
V('10.8', (1, None), E('Accélère', 'jusqu’à leur vitesse'), depart=0, voie=5.0, insertion=230, acteurs=[dict(type='voiture', S=-16, x=1.75, couleur=ROUGE), dict(type='camion', S=26, x=1.75)])
R('10.9', Z(26, 'Voie de droite', 'ta voie normale'), cam=LOIN)
R('10.10', E('Gilet d’abord', 'puis tu sors, à droite'), cam=COTE, feux=dict(detresse=True))
R('10.11', Z(38, 'Deux chevrons', 'au moins'))
R('10.12', F(GAUCHE, 'Change de voie', 'si tu peux'), A(1, 'Quelqu’un à pied', 'ralentis', 'rouge', r=1.0), cam=HAUT)
R('10.13', P('Fond bleu', 'début d’autoroute'))
R('10.14', E('110 km/h', 'sous la pluie'), cam='poursuite')
# ====================================================================== 11. Piétons et enfants
R('11.1', A(0, 'Il veut traverser', 'il passe', r=1.0), L(27.2, 'Tu t’arrêtes', 'avant le passage'), cam=HAUT)
R('11.2', A(1, 'Un enfant suit', 'le ballon', 'rouge', r=0.9), cam=COTE)
R('11.3', P('Des enfants', 'pied près du frein'))
R('11.4', A(0, 'Il veut traverser', 'tu t’arrêtes', r=1.0), L(28.6, 'Tu t’arrêtes', 'avant le passage'), cam=HAUT)
R('11.5', A(1, 'Un enfant suit', 'freine', 'rouge', r=0.9))
R('11.6', A(1, 'Un piéton', 'le bus peut en cacher', 'rouge', r=1.0))
R('11.7', A(0, 'Même hors passage', 'il passe', r=1.0), cam=HAUT)
V('11.8', (5, 1), E('Au pas', 'les piétons d’abord'))
R('11.9', A(0, 'Il veut traverser', 'tu t’arrêtes', r=1.0), L(24.6, 'Tu t’arrêtes', 'avant le passage'), cam=HAUT)
R('11.11', P('Zone de rencontre', '20 km/h'))
R('11.12', P('Des enfants', 'ils peuvent surgir'))
R('11.13', A(0, 'Il peut courir', 'ralentis', 'rouge', r=0.9))
# ====================================================================== 12. Vélos et trottinettes
R('12.1', A(1, 'La portière', 'il s’écartera d’un coup', 'rouge', r=2.0), cam=COTE, acteurs=[dict(type='velo', S=13, x=3.1), dict(type='portiere', S=22, x=4.6, ouverte=True)])
R('12.2', A(0, 'Elle peut dévier', 'pied près du frein', 'rouge', r=1.0))
R('12.9', A(0, 'Il va tout droit', 'il passe avant toi', r=1.1), F([[2.8, 0], [8, 0.1], [13, 1.8], [15.5, 6.6]], '', '', 'rouge'), cam=CROISE(22), depart=9, acteurs=[dict(type='velo', S=7.6, x=3.7)])
R('12.10', P('Rond bleu', 'piste obligatoire pour les vélos'))
# ====================================================================== 13. Poids lourds, bus et motos
R('13.1', M(0, 'Son plus grand', 'angle mort', dx=2.65, dz=-1, long=10.5, large=2.6, etq=-0.4), cam=cadre([-10, -4.4, 15], [19, 2.4, 0], 44, 48))
R('13.2', A(2, 'Entre les files', 'regarde avant de bouger', 'rouge', r=1.2))
R('13.3', A(0, 'Il repart', 'tu le laisses sortir', r=2.6), cam=HAUT)
R('13.4', M(0, 'Caché derrière', 'il ne te voit pas', dx=0, dz=-9, long=7, large=2.8, etq=-0.4), cam=LOIN)
V('13.5', (4, 3), E('Reste dans ta voie', 'elle passe entre les files'), A(7, 'Elle arrive', 'ne ferme pas le passage', r=1.2), acteurs=[dict(type='voiture', S=10, x=1.75, couleur=GRIS), dict(type='voiture', S=18, x=1.75, couleur=BLEU), dict(type='voiture', S=26.5, x=1.75, couleur=NOIR), dict(type='voiture', S=2, x=-1.75, couleur=ROUGE), dict(type='voiture', S=11, x=-1.75, couleur=BLANC), dict(type='voiture', S=20, x=-1.75, couleur=VERT), dict(type='voiture', S=29, x=-1.75, couleur=GRIS), dict(type='moto', S=-3.2, x=0)])
R('13.6', A(0, 'Il peut déborder', 'reste bien à droite', 'rouge', r=2.6))
R('13.7', A(0, 'Elle va vite', 'plus qu’on le croit', 'rouge', r=1.3))
V('13.8', (2, 1), F([[2.8, 0], [7, -1.6], [12, -3.4], [34, -3.4], [44, -0.4], [50, 0]], 'Beaucoup de place', 'il est long'), acteurs=[dict(type='camion', S=20, x=1.75)])
# ====================================================================== 14. Véhicules prioritaires
R('14.1', E('Serre à droite', 'sans freiner fort'), F(SERRE, '', ''))
R('14.2', A(0, 'Elle vient de derrière', 'regarde tes rétroviseurs', r=2.6), cam='arriere', acteurs=[dict(type='pompiers', S=-20, x=1.75)])
R('14.3', E('Serre à droite', 'en douceur'), F(SERRE, '', ''))
R('14.4', A(0, 'Véhicule lent', 'pas prioritaire', r=2.2))
V('14.5', (1, 3), F(SERRE, 'Serre à droite', 'si c’est sans danger'), dict(type='repere', acteur=0, hauteur=1.7, texte=['Feux bleus seuls', 'pas de sirène']), acteurs=[dict(type='police', S=-9, x=1.6)])
V('14.6', (1, 1), A(1, 'Il passe', 'même si ton feu est vert', r=2.6), E('Tu attends', ''), depart=35.5, bruit='sirene', acteurs=[dict(type='feu', S=41.4, x=5.3, etat='vert'), dict(type='pompiers', S=44.3, x=-4.0, cap=-90)])
V('14.7', (3, 1), F(SERRE, 'Serre à droite', 'et ralentis'), A(1, 'Très large', 'il lui faut de la place', r=3.0, h=3.8), acteurs=[dict(type='voiture', S=24, x=-1.75, couleur=JAUNE, gyro='orange', cap=180), dict(type='camion', S=41, x=-1.2, convoi=True, cap=180)])
V('14.8', (1, 2), F(SERRE, 'Tu l’aides', 'à passer'), A(0, 'Ambulance privée', 'pas prioritaire', r=2.2), bruit='sirene3', acteurs=[dict(type='ambulance', S=-9.5, x=1.5)])
V('14.9', (2, 1), dict(type='zone', S=39.3, x=2.4, long=0.7, large=4.6, couleur='rouge', opacite=0.85, contour=False, texte=['Tu ne franchis pas', 'la ligne du feu'], etiquette=0), E('Tu te décales', 'pour les laisser passer'), depart=34.4, acteurs=[dict(type='feu', S=41.4, x=5.3, etat='rouge'), dict(type='pompiers', S=25, x=1.0)], fin=dict(voie=3.5, depart=35.4))
# ====================================================================== 15. La nuit
FEUX = lambda n, a, b: dict(type='faisceau', portee=n, texte=[a, b])
R('15.1', A(0, 'En face', 'tu ne l’éblouis pas'), FEUX(30, 'Feux de croisement', '30 m'), cam=cadre([-12, 3.0, 7.4], [18, -0.4, 0.2], 46, 48, suit=True), feux=dict(croisement=True, route=False), acteurs=[dict(type='voiture', S=27, x=-1.75, couleur=GRIS, cap=180, phares='croisement')])
R('15.2', FEUX(30, '30 m éclairés', 'pouvoir t’arrêter ici'), cam='poursuite')
R('15.3', A(0, 'Presque invisible', 'ralentis, écarte-toi', 'rouge', r=1.0))
V('15.4', (1, 0), E('Feux de croisement', 'on te voit, tu vois mieux'), feux=dict(croisement=False), acteurs=[dict(type='voiture', S=-26, x=1.75, couleur=GRIS)], fin=dict(feux=dict(croisement=True)))
R('15.5', E('Un mur blanc', 'la lumière te revient'), cam='poursuite', feux=dict(route=True, croisement=True))
R('15.6', E('Feux de position', 'on te voit de loin'), feux=dict(position=True, croisement=False))
V('15.7', (4, None), E('Brouillard, avant et arrière', 'avec les feux de croisement'), feux=dict(croisement=True), acteurs=[], fin=dict(feux=dict(croisement=True, brouillardAv=True, brouillardAr=True)))
V('15.8', (1, None), FEUX(30, '30 m environ', 'feux de croisement'), camera='poursuite')
V('15.9', (7, 0), dict(type='repere', ego=True, hauteur=0.75, dz=-2.2, dx=-0.5, texte=['Feu arrière', 'éteint sous la pluie']), acteurs=[dict(type='voiture', S=44, x=1.75, couleur=GRIS)])
R('15.10', F([[3.4, 1.9], [12, 2.1], [24, 2.1]], 'Regarde le bord droit', 'et ralentis'))
R('15.11', FEUX(30, 'Feux de croisement', 'tu ne l’éblouis pas'), cam='poursuite', feux=dict(croisement=True, route=False))
R('15.12', FEUX(100, '100 m éclairés', 'personne à éblouir'), cam='poursuite', feux=dict(route=True, croisement=True))
# ====================================================================== 16. Pluie, brouillard, neige
R('16.1', Z(40, 'Plus d’écart', 'sur sol mouillé'), cam=LOIN)
R('16.2', E('Moins vite', 'croisement et brouillard'), cam='poursuite')
R('16.3', E('50 km/h', 'le maximum, partout'), cam='poursuite')
R('16.4', BANDES(12, 35, ['12 m', 'pour réagir'], ['≈ 35 m', 'pour freiner']), cam=LOIN)
R('16.5', E('Volant droit', 'pied levé, sans freiner'), dict(type='eau', S=0, x=1.75, long=9, large=3.2), cam='poursuite')
V('16.6', (4, None), E('Deux mains', 'et de la marge'), dict(type='fleche', points=[[3, -7.4], [3, -3.6]], couleur='bleu', ego=True, large=0.7, texte=['Le vent', '']), voie=-1.75, cadre=cadre([-14, -2.4, 9], [11, 0.4, 0], 44, 48, suit=True), signaux=[['A24', 40, 4.4, 1.7]], accessoires=[dict(type='manche', S=30, x=5.8)], acteurs=[dict(type='camion', S=11, x=1.75)])
V('16.8', (1, 1), E('Eau, poussière, huile', 'comme du savon'), accessoires=[dict(type='eau', S=14 + 12 * i, x=(2.3 if i % 2 else 1.1), long=4.5, large=1.9) for i in range(6)])
R('16.10', E('Pont, ombre', 'le verglas s’y forme d’abord'), cam='poursuite')
R('16.11', P('Chaussée glissante', 'ralentis avant'))
# ====================================================================== 17. Tunnels, passages à niveau, montagne
R('17.1', L(43.4, 'Tu t’arrêtes', 'avant les barrières'), cam=cadre([24, -3.8, 8.4], [47, 1.2, 0.6], 44, 50))
R('17.2', E('Feux de croisement', 'même s’il est éclairé'), cam='poursuite', feux=dict(croisement=True))
BALISES = dict(type='balises', S=6, x=4.6, n=20, pas=22)
V('17.3', (3, 0), Z(44, '2 balises', 'au moins'), accessoires=[BALISES], acteurs=[dict(type='voiture', S=62, x=1.75, couleur=ROUGE)])
V('17.4', (1, None), L(43.4, 'Tu t’arrêtes', 'même barrières levées'), depart=36, loupe=['pn', 'Il clignote'], accessoires=[dict(type='pn', S=50, ecart=3.4, clignote=0)], acteurs=[])
V('17.5', (1, 0), G(50, 1.75, 5.4, 3.2, 'Jamais arrêté ici', 'sur les rails'), E('Attends', 'que la place se libère'), depart=36, accessoires=[dict(type='pn', S=50, ecart=3.4)])
V('17.6', (4, None), A(0, 'Elle descend', 'elle recule', r=2.0), E('Tu montes', 'tu gardes le passage'), acteurs=[dict(type='voiture', S=32, x=0.1, couleur=ROUGE, cap=180)])
V('17.7', (3, 3), F(DOUBLE, 'Possible ici', 'avec les vérifications'), accessoires=[BALISES], acteurs=[dict(type='camion', S=22, x=1.75)])
R('17.8', E('Rapport plus bas', 'tes freins se reposent'), cam='poursuite')
V('17.9', (3, 4), A(1, 'Issue de secours', 'à pied', 'vert', r=0.9), E('Moteur coupé', 'garé à droite'), depart=4, accessoires=[BALISES, dict(type='incendie', acteur=0, dz=1.2), dict(type='issue', S=13, x=4.6)], acteurs=[dict(type='voiture', S=38, x=1.0, couleur=GRIS)],
  fin=dict(voie=2.5, feux=dict(croisement=True, detresse=True), acteurs=[dict(type='voiture', S=38, x=1.0, couleur=GRIS), dict(type='pieton', S=13.6, x=3.9, haut=ROUGE), dict(type='pieton', S=11.6, x=4.0)]))
V('17.10', (4, 0), A(0, 'Le camion', 'garde le passage', r=2.6, h=3.6), E('Tu recules', 'même si tu montes'), acteurs=[dict(type='camion', S=36, x=0.0, cap=180)])
# ====================================================================== 18 à 27
R('18.1', E('Arrête-toi', 'au prochain endroit sûr'), cam='poursuite')
R('21.2', A(0, 'Un vélo arrive', 'regarde avant d’ouvrir', 'rouge', r=1.1), cam=DERRIERE)
R('23.1', F([[2.8, 0], [9, 1.0], [17, 2.1]], 'Arrête-toi', 'dès que possible'), cam=HAUT)
R('24.1', A(0, 'Elle peut freiner fort', 'tu regardes toujours'))
R('24.2', M(None, 'Angle mort', 'le voyant peut se tromper', dx=-3.3, dz=-3.4, large=2.2, etq=1))
R('25.1', E('Protéger d’abord', 'garé à droite, feux de détresse'), cam=COTE, voie=3.9, feux=dict(detresse=True))
V('25.3', (5, None), dict(type='cible', S=27, x=4.8, rayon=1.4, couleur='jaune', texte=['Le casque reste', 'ne le bouge pas']), accessoires=[dict(type='victime', S=27, x=4.8, casque=True)])
R('27.1', L(27.6, 'Rouge', 'tu attends'), cam=HAUT)
R('27.2', P('80 km/h', 'un maximum, pas un objectif'))
R('27.6', E('25 km/h de trop', '2 points'), cam='poursuite')
R('28.1', E('Pied levé tôt', 'tu arrives doucement'), A(0, 'Il est rouge', '', r=0.9), cam=LOIN)
R('29.1', P('Zone à faibles émissions', 'vérifie ta vignette'))
# ====================================================================== 30. Changer de direction et de voie
R('30.1', F(GAUCHE, 'Rétros, clignotant', 'angle mort, puis tu y vas'), cam=HAUT)
R('30.2', M(None, 'Angle mort', 'tourne la tête', dz=-2.6), cam=COTE, acteurs=[dict(type='velo', S=-2.2, x=3.8)])
R('30.3', M(None, 'Rétros, puis tête', 'à droite', dz=-2.6), cam=COTE, acteurs=[dict(type='velo', S=-2.2, x=3.8)])
R('30.4', A(0, 'Elle passe d’abord', 'ton clignotant prévient'), cam=cadre([-24, -4.6, 13], [1, -0.8, 0], 44, 48, suit=True), acteurs=[dict(type='voiture', S=-6, x=-1.75, couleur=ROUGE)])
R('30.5', M(None, 'Ton angle mort', 'attends', dx=-3.3, dz=-3.6, large=2.2, etq=-1))
R('30.6', F(GAUCHE, 'En douceur', 'avec de l’écart'))
R('30.7', A(0, 'Il va tout droit', 'il passe avant toi', r=1.1), F([[2.8, 0], [8, 0.1], [13, 1.8], [15.5, 6.6]], '', '', 'rouge'), cam=CROISE(24), depart=11, acteurs=[dict(type='velo', S=9.6, x=3.7)])
R('30.8', A(0, 'Elle va tout droit', 'elle passe d’abord'), F([[2.8, 0], [7.5, -0.4], [11, -3.6], [11.4, -8]], 'Puis tu tournes', ''), cam=CARREFOUR(20), carrefour=dict(S=20), depart=11, acteurs=[dict(type='voiture', S=33, x=-1.75, couleur=GRIS, cap=180)])
R('30.9', E('Clignotant', 'puis tu ralentis'), cam=HAUT, feux=dict(clignotant='d'))
# ====================================================================== 31. Se positionner
R('31.1', F(DROITE, 'Voie de droite', 'dès que tu ne dépasses plus'), cam=cadre([-16, -5, 18], [18, 0.4, 0], 46, 50, suit=True))
R('31.2', F(GAUCHE, 'Un espace libre', 'à leur vitesse'), A(0, 'Prioritaire', ''), cam=HAUT)
V('31.3', (6, None), A(1, 'Il est déjà là', 'tu lui cèdes le passage'), F([[2.8, 0], [12, 0.5], [22, 3.3], [30, 3.5]], '', ''), depart=0, signaux=[['A3b', 34, 6.2, 1.8]], acteurs=[dict(type='voiture', S=6, x=1.75, couleur=JAUNE), dict(type='voiture', S=-5, x=1.75, couleur=GRIS)])
R('31.4', F(DROITE, 'Tout droit', 'voie de droite'))
R('31.5', G(16, 1.75, 34, 3.2, 'Voie de bus', 'même vide'), cam=HAUT)
R('31.6', F(GAUCHE, 'Un espace libre', 'à leur vitesse'), A(0, 'Prioritaire', ''), cam=HAUT)
R('31.7', F(DROIT, 'Continue', 'jusqu’à la prochaine sortie'), cam=HAUT)
R('31.8', F(DROITE, 'Rabats-toi', 'quand il y a la place'), cam=HAUT)
R('31.9', P('Côté gauche', 'la chaussée se resserre'))
# ====================================================================== 32. Les intersections complexes
R('32.1', A(0, 'Elle va tout droit', 'elle passe d’abord'), F([[2.8, 0], [7.5, -0.4], [11, -3.6], [11.4, -8]], 'Puis tu tournes', ''), cam=CARREFOUR(20), carrefour=dict(S=20), depart=11, acteurs=[dict(type='voiture', S=33, x=-1.75, couleur=GRIS, cap=180)])
R('32.2', A(0, 'Il est prioritaire', 'il passe', r=2.6), L(23.6, 'Tu attends', 'avant les rails'), cam=CARREFOUR(28))
R('32.3', A(1, 'L’agent décide', 'avant le feu', r=1.0))
R('32.4', A(1, 'À ta droite', 'elle passe d’abord'), L(15.8, 'Tu t’arrêtes', ''))
R('32.5', A(0, 'Un piéton', '', 'rouge', r=1.0), A(1, 'Un vélo', '', 'rouge', r=1.1), F([[2.8, 0], [7.5, -0.4], [11, -3.6], [11.4, -8]], '', ''), cam=cadre([-9, -4.6, 19], [19.5, -1.8, 0], 44, 52), carrefour=dict(S=20), depart=11, acteurs=[dict(type='pieton', S=18.4, x=-7.6), dict(type='velo', S=30, x=-2.4, cap=180)])
R('32.6', A(0, 'Il finit de passer', 'tu attends', r=2.6), L(17.6, 'Tu attends', ''), cam=CARREFOUR(22))
R('32.7', G(20, 1.75, 8, 3.4, 'Reste libre', 'pas de place après'), L(15.8, 'Tu attends ici', ''), cam=CARREFOUR(20))
R('32.8', A(0, 'Il cache la rue', 'avance doucement', 'rouge', r=2.6))
R('32.9', F([[2.8, 0], [9.5, -0.1], [12.4, -2.6], [11.6, -8]], 'Puis tu tournes', 'derrière elle'), A(0, 'Vous vous croisez', 'd’abord'), cam=CARREFOUR(20), carrefour=dict(S=20), depart=11, acteurs=[dict(type='voiture', S=27, x=-1.5, couleur=GRIS, cap=180)])
# ====================================================================== 33. Anticiper les dangers
R('33.1', A(1, 'Caché derrière', 'le camion', 'rouge', r=1.0), cam=HAUT)
R('33.2', P('Virage', 'ralentis avant, pas dedans'))
R('33.3', A(2, 'Un enfant suit', 'le ballon', 'rouge', r=0.9), acteurs=[dict(type='ballon', S=24, x=2.0), dict(type='camion', S=30, x=4.5), dict(type='enfant', S=23, x=6.2)])
R('33.4', G(28.5, 3.4, 4, 3.4, 'Quelqu’un peut surgir', 'ici'), cam=HAUT)
R('33.5', A(1, 'Loin devant', 'un tracteur', r=2.4), cam=LOIN)
R('33.6', Z(40, 'Plus d’écart', 'et moins vite'), cam=LOIN)
R('33.7', M(0, 'Son angle mort', 'n’y reste pas', dx=3.3, dz=-3.6, large=2.2, etq=-1))
R('33.8', A(0, 'Ils peuvent courir', 'sur la chaussée', 'rouge', r=0.9))
R('33.9', A(1, 'Elle l’a vu', 'avant toi', 'rouge', r=1.0), cam=LOIN)
R('34.5', F([[2.8, 0], [9, 1.0], [17, 2.2]], 'Arrête-toi', 'en sécurité'), cam=HAUT)
R('34.8', E('Feux, clignotants, stop', 'le tour en une minute'), feux=dict(position=True, croisement=True, detresse=True, stop=True))
# ---------------------------------------------------------------------- les questions sans route qui en méritent une
V('2.1', (1, None), E('50 km/h', 'en ville, sans panneau'), signaux=None, acteurs=[dict(type='pieton', S=22, x=7.0), dict(type='voiture', S=52, x=-1.75, couleur=BLEU, cap=180)])
V('2.9', (1, 0), dict(type='repere', hauteur=0.4, S=24, x=0, texte=['Rien au milieu', '80 km/h']), signaux=None, acteurs=[dict(type='voiture', S=60, x=-1.75, couleur=GRIS, cap=180)])
V('2.12', (4, 0), E('100 km/h', 'sous la pluie, pas 110'), signaux=[['B14:110', 40, 7.4, 1.8]], acteurs=[dict(type='voiture', S=46, x=1.75, couleur=BLEU), dict(type='voiture', S=70, x=-7.0, couleur=GRIS, cap=180)])
V('3.10', (1, None), A(0, 'À ta droite', 'elle passe d’abord'), depart=35, acteurs=[dict(type='voiture', S=47.75, x=12, couleur=ROUGE, cap=90), dict(type='voiture', S=44.25, x=-12, couleur=BLEU, cap=-90), dict(type='voiture', S=62, x=-1.75, couleur=GRIS, cap=180)])
V('3.14', (5, 0), A(0, 'À ta gauche', 'il passe avant toi'), depart=39, acteurs=[dict(type='voiture', S=53.6, x=-8.4, couleur=ROUGE, cap=217)], source=6)
V('6.8', (1, None), A(1, 'L’agent décide', 'tu passes', 'vert', r=1.1), depart=36, signaux=None, acteurs=[dict(type='feu', S=41.4, x=5.3, etat='rouge'), dict(type='pieton', S=45.2, x=0.4, gilet=True, cap=180, geste='signe')])
V('6.12', (1, None), A(1, 'L’agent d’abord', 'puis les feux, puis les panneaux', r=1.1), depart=34)
V('6.13', (3, 0), G(39.5, 1.75, 4.2, 3.4, 'Le sas vélo', 'pas pour ta voiture', 'vert'), L(37.2, 'Tu t’arrêtes ici', ''), source=12, depart=27, acteurs=[dict(type='feu', S=41.4, x=5.3, etat='rouge')], notes=None)
# ====================================================================== Les questions sans route : le dessin du cours
for cle, p in {'5.3': 'alcool', '5.4': 'alcool', '22.2': 'coffre', '22.3': 'mineur', '22.4': 'ceintures', '22.5': 'avant', '22.6': 'enfant', '22.7': 'plage', '22.1': 'animal', '23.2': 'sousgonfle', '23.4': 'temoins', '23.5': 'pression',
               '25.7': 'plaie', '25.8': 'pls', '26.4': 'tousrisques', '26.5': 'centre', '27.4': 'delais', '27.5': 'huit', '27.8': 'alcool', '27.9': 'alcool', '27.10': 'suspension', '27.11': 'tribunal', '29.2': 'autonomie', '29.7': 'autonomie',
               '34.1': 'temoins', '34.2': 'minmaxi', '34.3': 'pression', '34.4': 'coupures', '34.6': 'balais', '34.7': 'bouchon', '35.3': 'categories', '35.4': 'tousrisques', '35.5': 'centre', '35.9': 'demenage'}.items(): D(cle, p)

