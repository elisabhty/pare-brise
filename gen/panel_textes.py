"""Les textes, relus après les 20 testeurs : la voix, les fiches mémo, les pièges, les compteurs de la pratique.

  VOIX    : remplacements exacts, partout dans le cours (voix, étiquettes, listes). Un texte introuvable arrête le script.
  FICHES  : les fiches mémo, une ligne = une chose à savoir, en mots simples ; numérotées quand l'ordre compte.
  PIEGES  : [l'erreur, telle qu'on la dit ; la bonne règle] : l'écran barre la première et met la seconde en vert.
Les règles chiffrées ont été vérifiées en décembre 2026 : gen/retours-testeurs/regles-verifiees.md.
"""
import json, glob, os, re
import copy
import panel_questions as PQ
import panel_regles as RG
import panel_examen as PX, panel_ajouts as PA

VOIX = {
2: [('110 sur autoroute, 100 sur chaussées séparées.', '110 sur autoroute. 100 sur les chaussées séparées, avec un muret au milieu.'),
    ('puis le jeune conducteur.', 'puis le permis probatoire.'), ('brouillard et jeune conducteur', 'brouillard et permis probatoire'),
    ('Le piège de l’examen : jeune conducteur, 110 sur autoroute', 'Le piège de l’examen : en permis probatoire, 110 sur autoroute'),
    ('vitesses jeune conducteur', 'vitesses en permis probatoire'), ('Jeune conducteur', 'Permis probatoire')],
3: [('annonce un carrefour giratoire : un rond-point.', 'annonce un rond-point : au code, on dit un giratoire.'), ('ceux qui sont déjà dans le rond-point', 'ceux qui tournent déjà dans le giratoire'),
    ('cédez le passage et rond-point.', 'cédez-le-passage et giratoire.')],
4: [('Le temps de dire : un crocodile.', 'Pour compter une seconde, dis : un crocodile.')],
5: [('de réaction, au lieu de 15', 'de réaction à 50 km/h, au lieu de 15')],
6: [('comment entrer dans un rond-point sans hésiter', 'comment entrer dans un giratoire, le rond-point, sans hésiter'), ('ceux qui sont déjà dans le rond-point', 'ceux qui y tournent déjà'),
    ('règles au rond-point', 'règles au giratoire'), ('les ronds-points et les sas vélo', 'les giratoires et les sas vélo'),
    ('Tu es déjà engagé dans le carrefour ?', 'Tu es déjà dans le carrefour ?'), ('Toi, tu restes arrêté.', 'Toi, tu ne bouges pas.')],
7: [('Discontinue : tu peux passer.', 'Discontinue de ton côté : tu peux passer, si c’est sans danger.'), ('Continue : c’est interdit.', 'Continue de ton côté : c’est interdit.')],
8: [('Reste prêt à ralentir :', 'Prépare-toi à ralentir :'), ('Rester prêt à ralentir', 'Se préparer à ralentir')],
9: [('Une croix : arrêt et stationnement interdits.', 'Une croix : arrêt et stationnement interdits, même dix secondes.'), ('ou juste à côté, prêt à repartir.', 'ou juste à côté.'), ('même assis dedans', 'même sans sortir'), ('Te voilà garé.', 'Ta voiture est garée.')],
10: [('Sous la pluie, 110.', 'Sous la pluie, c’est 110 : il te faut plus de mètres pour t’arrêter.')],
11: [('Passe à côté doucement, prêt à freiner.', 'Passe à côté doucement, le pied près du frein.')],
12: [('Hors agglomération, un mètre cinquante.', 'Hors agglomération, un mètre cinquante : tu roules plus vite, il lui faut plus de place.'), ('Si la route est trop étroite, tu attends.', 'Si la route est trop étroite, tu attends. Garde cette place : une portière peut s’ouvrir devant lui, et il s’écarte d’un coup.'), ('Interdit aux voitures', 'Les espaces des vélos'),
     ('Elle est réservée aux vélos : y rouler', 'Elle est réservée aux vélos et aux trottinettes électriques : y rouler'),
     ('Le trottoir est interdit. Exception : un panneau l’autorise, et alors on roule au pas', 'Elle roule sur la piste cyclable s’il y en a une, jamais sur le trottoir. Exception : un panneau autorise le trottoir, et alors on roule au pas')],
14: [('ou un danger : une dépanneuse, un engin de chantier. Ou un convoi exceptionnel,', 'ou un danger : ici, une dépanneuse. Un engin de chantier en porte un aussi : ralentis avant d’y arriver. Et un convoi exceptionnel,'), ('Une ambulance privée n’est pas prioritaire, mais', 'Une ambulance privée, avec une sirène à trois tons, n’est pas prioritaire, mais'), ('Tu es arrêté au feu rouge, et des pompiers', 'Tu attends au feu rouge, et des pompiers'), ('et sois prudent.', 'et fais attention.')],
15: [('Utilise-les seulement sur une route non éclairée, et seulement si tu n’éblouis personne.', 'Utilise-les seulement sur une route non éclairée. Et seulement si tu n’éblouis personne : quelqu’un arrive, tu repasses en feux de croisement.'), ('La nuit, garé au bord d’une route non éclairée, tu', 'La nuit, voiture garée au bord d’une route non éclairée, tu'), ('Et si c’est toi qui es ébloui :', 'Et si c’est toi qu’on éblouit :'), ('C’est toi l’ébloui', 'On t’éblouit')],
17: [('Des balises bleues sur la paroi, le mur du tunnel ? Garde', 'Regarde les balises bleues, sur le mur du tunnel. Garde'), ('Engage-toi seulement si tu es sûr de dégager les rails', 'Engage-toi seulement si tu peux dégager les rails')],
18: [('Même arrêté à un feu rouge ou dans un bouchon', 'Même à l’arrêt, au feu rouge ou dans un bouchon')],
19: [('Tu risques jusqu’à 2 ans de prison et 4 500 euros d’amende, et on te retire 6 points. Avec de l’alcool en plus : jusqu’à 3 ans de prison et 9 000 euros.',
      'Tu risques jusqu’à 3 ans de prison et 9 000 euros d’amende, et on te retire 6 points. Avec de l’alcool en plus : jusqu’à 5 ans de prison, 15 000 euros et 9 points.'),
     ('Jaune : sois prudent, et lis la notice', 'Jaune : prudence, et lis la notice'), ('Orange : sois très prudent, et conduis', 'Orange : grande prudence, et conduis')],
20: [('Ton nouveau permis est en poche.', 'Voici les chiffres à retenir.')],
21: [('Une vitesse engagée', 'Un rapport engagé')],
22: [('Un passager adulte non attaché paie lui-même son amende. Un passager de moins de 18 ans n’est pas attaché ?', 'Un passager adulte sans ceinture paie lui-même son amende. Un passager de moins de 18 ans est sans ceinture ?')],
24: [('c’est toi, le conducteur, qui réponds.', 'c’est toi qui réponds, pas la voiture.')],
26: [('Ton permis peut être en papier, ou sur ton téléphone avec France Identité, l’appli officielle de l’État.', 'Ton permis et ta carte grise peuvent aussi être sur ton téléphone, avec France Identité, l’appli officielle de l’État.')],
27: [('Payée après 45 jours, elle monte à 375.', 'Payée après 45 jours, ou 60 en ligne, elle monte à 375.'), ('Tu perds 8 points au maximum.', 'Tu perds 8 points au maximum, ou 9 pour l’alcool et la drogue ensemble.')],
28: [('tu repars sans t’être arrêté, en consommant moins', 'tu repars sans arrêt, en consommant moins'), ('sans t’être arrêté', 'sans arrêt')],
31: [('Pareil pour une piste cyclable.', 'Pareil pour une piste cyclable : elle n’est pas pour ta voiture.'), ('Bien placé, tu roules', 'À la bonne place, tu roules')],
32: [('Un : l’agent qui dirige la circulation.', 'Un : l’agent qui dirige la circulation, même si le feu dit autre chose.'), ('Deux : les feux.', 'Deux : les feux, s’il n’y a pas d’agent.'), ('Trois : les panneaux.', 'Trois : les panneaux, s’il n’y a pas de feu.'), ('Tu peux passer, en restant attentif.', 'Tu peux passer, en faisant attention.'), ('en restant attentif', 'en faisant attention'), ('Et si tu risques de rester bloqué sur les rails', 'Et si tu risques de t’arrêter sur les rails')],
35: [('d’autres toi, le conducteur.', 'd’autres te concernent, toi.')],
}
# les chiffres d'un écran, quand la règle a changé : (cours, rang) → champs
CHAMPS = {
(17, 6): dict(stats=[['1', 'règle : jamais d’arrêt sur les rails'], ['5', 'règles dans un tunnel'], ['2', 'règles en montagne : même type, celui qui descend recule ; face à un camion, la voiture recule']]),
(5, 4): dict(stats=[['0,5', 'g/L définitif'], ['0,2', 'g/L probatoire'], ['Temps', 'lui seul fait baisser l’alcool']]),
(19, 2): dict(items=[['3', 'ans', 'de prison au maximum, 5 avec de l’alcool'], ['9 000', '€', 'd’amende au maximum, 15 000 avec de l’alcool'], ['6', 'points', 'retirés, 9 avec de l’alcool']]),
}

PIEGES = {
1: ['Rond bleu bordé de rouge : une obligation.', 'Une interdiction : le bord rouge l’emporte, même sur fond bleu.'],
2: ['Permis probatoire, autoroute, temps sec : 130.', '110, pendant tout le permis probatoire.'],
3: ['Triangle au gros trait noir : prioritaire sur toute la route.', 'Prioritaire à la prochaine intersection seulement.'],
4: ['À 70 km/h, il faut 21 m pour s’arrêter.', '49 m. Les 21 m, c’est seulement la distance de réaction.'],
5: ['Un café fait baisser l’alcoolémie.', 'Seul le temps la fait baisser : ni café, ni eau, ni douche.'],
6: ['Mon feu est vert : je passe, même si l’agent m’arrête.', 'Tu t’arrêtes : les gestes de l’agent passent avant les feux.'],
7: ['Ligne mixte : une des deux est discontinue, je peux passer.', 'C’est la ligne de ton côté qui décide.'],
8: ['La ligne est discontinue : je dépasse, malgré le panneau rond.', 'Le panneau l’interdit : tu ne dépasses pas.'],
9: ['Avec les feux de détresse, je peux m’arrêter sur une place interdite.', 'L’arrêt interdit reste interdit.'],
10: ['Corridor de sécurité : changer de voie suffit.', 'Tu ralentis toujours, puis tu changes de voie ou tu te décales.'],
11: ['Le piéton attend au bord : je peux passer.', 'Il veut traverser : tu t’arrêtes.'],
12: ['Avant de tourner à droite, le rétroviseur suffit.', 'Rétroviseur, puis tourne la tête : l’angle mort.'],
13: ['Dans un bouchon, je me décale vers la moto qui remonte.', 'Reste bien dans ta voie : tu lui laisses la place.'],
14: ['Une lumière orange qui tourne : un véhicule prioritaire.', 'Un danger, pas une priorité : tu ralentis.'],
15: ['Sous une forte pluie, j’allume le feu de brouillard arrière.', 'Interdit, il éblouit : seulement par brouillard ou chute de neige.'],
16: ['La voiture flotte sur l’eau : je freine.', 'Lâche doucement l’accélérateur, volant droit.'],
17: ['Celui qui monte ne recule jamais.', 'Voiture contre camion : la voiture recule, même si elle monte.'],
18: ['Au feu rouge, je peux prendre mon téléphone en main.', 'Interdit aussi : tu es encore dans la circulation.'],
19: ['« Je me sens bien, je peux conduire. »', 'Drogues : tolérance zéro, une simple trace suffit.'],
20: ['Un stage rend toujours 4 points.', 'Jusqu’à 4 points, sans dépasser ton plafond.'],
21: ['Je règle les rétroviseurs avant le siège.', 'D’abord le siège et le dossier : les rétroviseurs viennent après.'],
22: ['Mon passager de 15 ans n’a pas sa ceinture : c’est lui qui paie.', 'C’est toi, qui conduis : 135 €, sans perte de points.'],
23: ['L’ABS raccourcit la distance d’arrêt.', 'Il empêche les roues de se bloquer : garde tes distances.'],
24: ['Une aide est activée : je peux quitter la route des yeux.', 'Mains sur le volant, yeux sur la route : tu restes responsable.'],
25: ['Je retire le casque d’un motard blessé.', 'Laisse toujours son casque en place.'],
26: ['Le contrôle technique se compte à partir de mon achat.', 'Il se compte dès la première mise en circulation.'],
27: ['Mon permis est suspendu : je dois le repasser.', 'Suspension : on te le rend. Annulation : tu dois le repasser.'],
28: ['Voiture garée, je laisse tourner le moteur en attendant.', 'Couper le moteur est obligatoire : sinon, 135 € d’amende.'],
29: ['Les règles des ZFE sont les mêmes partout.', 'Elles changent d’une ville à l’autre : vérifie celles de ta ville.'],
31: ['Ma voie se termine : chacun son tour, c’est la règle.', 'C’est toi qui changes de voie : tu cèdes le passage.'],
32: ['Feu vert, mais carrefour bouché : j’avance quand même.', 'Tu attends : n’avance pas si tu risques de bloquer le carrefour.'],
33: ['Les enfants sont sur le trottoir : il n’y a pas de danger.', 'Ils peuvent traverser sans regarder : ralentis.'],
34: ['Moteur chaud, j’ouvre le bouchon du liquide de refroidissement.', 'Jamais : il est sous pression, il peut jaillir et te brûler.'],
35: ['Je vends ma voiture sans déclarer la cession.', 'Tu la déclares en ligne, dans les 15 jours.'],
}

def L(texte, tag, panneau=None, n=None, picto=None):
    d = dict(texte=texte, tag=tag)
    if panneau: d['panneau'] = panneau
    if n: d['n'] = n
    if picto: d['picto'] = picto
    return d
PLUS = {   # des lignes ajoutées à la fin d'une fiche écrite ailleurs
1: [L('150 m, tout seul', 'Le danger est dans 150 mètres', 'X_PAN1'), L('150 m, entre deux flèches', 'Le danger dure 150 mètres', 'X_PAN2'), L('Panneau de direction bleu', 'Par l’autoroute · vert : grande ville · blanc : tout près · jaune : déviation', 'X_DBLEU')],
31: [L('Losange blanc', 'Voie réservée : seul à bord, tu n’y vas pas', 'C118')],
}
FICHES = {
2: [L('Agglomération, ville ou village', '50 km/h', 'EB10'), L('Route à double sens, rien au milieu', '80 km/h · 90 si un panneau le dit, ou s’il y a deux voies dans ton sens', 'B14:80'), L('Chaussées séparées : un muret au milieu', '110 km/h', 'B14:110'), L('Autoroute', '130 km/h', 'B14:130'),
    L('Sous la pluie', '110 sur autoroute · 100 sur chaussées séparées · 80 sur les routes à 90'), L('Permis probatoire', '110 · 100 · 80, même par temps sec'), L('Autoroute déjà limitée à 110', '100 sous la pluie, ou en permis probatoire'), L('Tu vois à moins de 50 m', '50 km/h partout, même sans panneau')],
3: [L('Ni panneau, ni feu', 'Priorité à droite : tu laisses passer celui de droite'), L('Triangle avec une croix', 'Priorité à droite à la prochaine intersection', 'AB1'), L('Triangle au gros trait noir', 'Tu es prioritaire, une seule fois', 'AB2'),
    L('Losange jaune', 'Tu es prioritaire, jusqu’au panneau de fin', 'AB6'), L('Losange barré', 'Fin de la priorité', 'AB7'), L('Cédez-le-passage', 'Tu laisses passer tout le monde, arrêt si besoin', 'AB3a'), L('Stop', 'Arrêt à la ligne, puis tu laisses passer', 'AB4'),
    L('Giratoire', 'Tu laisses passer ceux qui y tournent, à ta gauche', 'AB25'), L('Tu tournes à gauche', 'Ceux d’en face, tout droit, passent d’abord')],
4: [L('Distance de réaction', 'Vitesse sans le zéro, × 3 · à 50 : 15 m'), L('Distance d’arrêt, sol sec', 'Vitesse sans le zéro, au carré · à 50 : 25 m'), L('Distance d’arrêt, sol mouillé', '× 1,5 · à 50 : 38 m'), L('Distance de sécurité', '2 secondes au moins')],
5: [L('Permis définitif', '0,5 g par litre de sang = 0,25 mg par litre d’air'), L('Permis probatoire', '0,2 g par litre de sang = 0,1 mg par litre d’air'), L('0,8 g ou plus', 'Délit, pour tout le monde'), L('Faire baisser l’alcool', 'Seul le temps : ni café, ni eau, ni douche')],
6: [L('L’agent', 'Il commande avant tout le monde', n=1), L('Les feux', 'Ils passent avant les panneaux', n=2), L('Les panneaux', 'Stop, cédez-le-passage, priorité', n=3), L('La priorité à droite', 'Quand il n’y a rien d’autre', n=4),
    L('Feu orange fixe', 'Tu t’arrêtes, sauf si c’est dangereux', 'A17'), L('Feu orange clignotant', 'Pas de priorité : suis le panneau, sinon priorité à droite'), L('Flèche orange qui clignote', 'Tu passes dans son sens, après tout le monde'), L('Giratoire avec cédez-le-passage', 'Ceux qui y tournent passent d’abord', 'AB25'), L('Sas vélo', 'La voiture s’arrête à la première ligne')],
7: [L('Ligne continue', 'Tu ne passes pas dessus · exception : tes roues de gauche, pour dépasser un vélo'), L('Ligne discontinue', 'Tu peux la franchir, si c’est sans danger'), L('Traits longs, avec des flèches', 'Une ligne continue arrive'), L('Traits longs, sans flèches, sur des kilomètres', 'Dissuasion : tu dépasses seulement un véhicule très lent'), L('Ligne mixte', 'Tu regardes la ligne de ton côté'),
    L('Flèches de rabattement', 'Reviens à droite'), L('Ligne jaune continue', 'Arrêt et stationnement interdits', 'B6d'), L('Ligne jaune en pointillés', 'Stationnement interdit, arrêt permis', 'B6a1'), L('Zébras', 'Ni rouler, ni se garer dessus')],
8: [L('Devant', 'Ligne discontinue, pas de panneau d’interdiction', n=1), L('En face', 'Personne, et tu vois assez loin', n=2), L('Derrière', 'Rétros, clignotant, angle mort', n=3), L('Panneau rond, voiture rouge', 'Interdit de dépasser un véhicule à moteur, sauf un deux-roues', 'B3'),
    L('Dépasser un vélo', '1 m en agglomération · 1,50 m hors agglomération'), L('On te double', 'N’accélère pas, serre à droite'), L('Croiser sur une route étroite', 'Serre à droite et ralentis'), L('Passage étroit, rond bordé de rouge', 'Tu laisses passer ceux d’en face', 'B15'), L('Passage étroit, carré bleu', 'Tu passes en premier', 'C18')],
9: [L('Arrêt', 'Un court moment, au volant ou juste à côté'), L('Stationnement', 'Tout le reste : tu t’éloignes, ou tu attends longtemps'), L('Une barre', 'Stationnement interdit, arrêt permis', 'B6a1'), L('Une croix', 'Arrêt et stationnement interdits', 'B6d'),
    L('Toujours interdit, même 10 secondes', 'Passage piéton, trottoir, voie de bus, piste cyclable, place réservée aux personnes handicapées, tunnel, passage à niveau'), L('Place « Livraison »', 'Pour charger ou décharger seulement'), L('Très gênant', '135 €, et la fourrière possible · par exemple un trottoir'), L('Gênant', '35 € · par exemple la double file'), L('Dangereux', '135 € et 3 points · virage, haut de côte, carrefour'), L('Zone bleue', 'Ton disque, à l’heure d’arrivée · sinon 35 €', 'B6b3'), L('On change de côté', 'Du 1er au 15 : numéros impairs · ensuite : pairs', 'B6a2'), L('Avant d’ouvrir', 'Rétroviseur et angle mort')],
10: [L('Pour entrer', 'Accélère, puis cède à ceux qui y roulent déjà', 'C107'), L('Vitesse', '130 · 110 sous la pluie ou en probatoire (100 si elle est déjà à 110) · 50 si tu vois à moins de 50 m', 'B14:130'), L('Ta voie normale', 'Celle de droite · la gauche sert à doubler'), L('Ta distance', 'Deux chevrons, ou deux traits de la bande d’urgence'), L('Sortie ratée', 'Continue jusqu’à la suivante · marche arrière et demi-tour interdits'),
     L('Panne : la bande d’arrêt d’urgence', 'Feux de détresse allumés', n=1), L('Gilet jaune', 'Avant de sortir, côté droit', n=2), L('Derrière la glissière', 'Tout le monde, à l’abri', n=3), L('Alerter', 'Borne orange, ou 112', n=4), L('Véhicule arrêté au bord', 'Ralentis, puis change de voie ou décale-toi')],
11: [L('Il traverse, ou il veut traverser', 'Tu t’arrêtes, même hors du passage piéton'), L('Tu ne le laisses pas passer', '135 € et 6 points : fin du permis au début du probatoire'), L('Ballon, école, bus arrêté', 'Ralentis, le pied près du frein', 'A13a'), L('Zone 30', '30 km/h au maximum', 'B30'),
     L('Zone de rencontre', '20 km/h, piétons prioritaires partout', 'B52'), L('Aire piétonne', 'Au pas, seulement si le panneau t’autorise', 'B54')],
12: [L('Dépasser un vélo ou une trottinette', '1 m en agglomération · 1,50 m hors agglomération'), L('Ligne continue', 'Tes roues de gauche peuvent passer dessus, si personne n’arrive'), L('Avant de tourner à droite', 'Rétroviseur, puis tourne la tête : l’angle mort'), L('Piste cyclable obligatoire', 'Pour les vélos et les trottinettes, jamais pour ta voiture', 'B22a'),
     L('Trottinette électrique', '14 ans minimum · une seule personne · 25 km/h'), L('Où roule-t-elle ?', 'Sur la piste cyclable, jamais sur le trottoir'), L('Casque à vélo', 'Obligatoire avant 12 ans'), L('Casque à trottinette', 'Obligatoire à Paris et autour, avec un gilet réfléchissant · conseillé partout')],
13: [L('Camion', 'Tu vois son visage dans son rétroviseur ? Alors il te voit'), L('Camion qui tourne', 'Il prend de la place : ne te mets jamais à sa droite'), L('Bus qui quitte son arrêt', 'En agglomération, tu le laisses repartir'), L('Moto', 'Difficile à voir, et plus rapide qu’on le pense'), L('Entre les files', 'Motos et scooters de plus de 50 cm³, à 50 km/h au maximum')],
14: [L('Feux bleus et sirène à deux tons', 'Police, pompiers, SAMU : ils passent avant tout le monde'), L('Pour les aider', 'Calme, serre à droite, pas de freinage brusque'), L('Au feu rouge', 'Décale-toi, sans franchir le feu'), L('Feux bleus sans sirène', 'Aide-le quand même à passer'), L('Ambulance privée, trois tons', 'Pas prioritaire, mais aide-la à passer'), L('Lumière orange', 'Un danger, pas une priorité : ralentis')],
15: [L('Feux de position', 'Pour être vu : voiture garée la nuit, route non éclairée'), L('Feux de croisement', '30 m : la nuit, sous la pluie, dans un tunnel'), L('Feux de route', '100 m : route non éclairée, sans éblouir personne'), L('Feux de brouillard avant', 'Brouillard, chute de neige, forte pluie'), L('Feu de brouillard arrière', 'Brouillard ou chute de neige, jamais sous la pluie'), L('On t’éblouit', 'Regarde le bord droit, ralentis')],
16: [L('Sous la pluie', 'Distance d’arrêt × 1,5'), L('Pluie : 110 · 100 · 80', 'Autoroute · chaussées séparées · routes à 90'), L('Tu vois à moins de 50 m', '50 km/h partout'), L('La voiture flotte : l’aquaplanage', 'Ne freine pas : lâche l’accélérateur, volant droit'), L('Chaussée glissante', 'Ralentis avant', 'A4'),
     L('Montagne, 1er novembre au 31 mars', 'Pneus hiver, ou chaînes ou chaussettes dans le coffre', 'B58')],
17: [L('Feu rouge qui clignote', 'Tu t’arrêtes, même si les barrières sont levées'), L('Bouchon après les rails', 'Tu attends avant les rails'), L('Pas de barrières', 'Regarde des deux côtés : le train passe en premier', 'A8'), L('Tunnel', 'Feux de croisement, deux balises bleues d’écart, demi-tour interdit'),
     L('Deux voitures face à face', 'Celle qui descend recule'), L('Voiture face à un camion', 'La voiture recule'), L('Avant une descente', 'Prends un rapport plus bas : c’est le frein moteur')],
18: [L('Pause', '15 minutes, toutes les 2 heures'), L('Tu as sommeil', 'Arrête-toi, et dors 15 à 20 minutes'), L('Téléphone en main', '135 € et 3 points, même au feu rouge'), L('Écouteurs, oreillette, casque audio', 'Interdits : 135 € et 3 points'), L('Kit mains libres', 'Autorisé, mais il distrait')],
19: [L('Drogues', 'Tolérance zéro : une trace suffit'), L('Conduire après en avoir pris', 'Délit : 6 points, jusqu’à 3 ans de prison et 9 000 €'), L('Avec de l’alcool en plus', '9 points, jusqu’à 5 ans de prison et 15 000 €'), L('Pictogramme jaune', 'Lis la notice avant de conduire', picto='jaune'),
     L('Pictogramme orange', 'Demande d’abord l’avis d’un médecin ou d’un pharmacien', picto='orange'), L('Pictogramme rouge', 'Ne conduis pas : ton médecin dira quand reprendre', picto='rouge')],
20: [L('Permis B', 'Dès 17 ans'), L('Période probatoire', '6 points au départ · 3 ans, ou 2 après la conduite accompagnée'), L('Ensuite', '12 points, si tu roules sans perdre de point'), L('Bonus arrêté', 'Une infraction avec retrait de points : tu gardes ton plafond'), L('Stage', 'Jusqu’à 4 points · obligatoire en probatoire dès 3 points perdus d’un coup'),
     L('Zéro point', 'Permis plus valable : 6 mois sans conduire (1 an la 2e fois en 5 ans), puis à repasser'), L('Ton solde', 'Sur le site officiel « Mes points permis »')],
21: [L('Le siège', 'Pédale de gauche à fond, jambe légèrement fléchie', n=1), L('Le dossier', 'Bras tendus, tes poignets touchent le haut du volant', n=2), L('L’appui-tête', 'Son haut au niveau du haut du crâne', n=3), L('Les rétroviseurs', 'Un petit bout de ta carrosserie sur les côtés', n=4), L('La ceinture', 'Bien à plat, sur l’épaule et le bassin', n=5),
     L('Avant de partir', 'Rétros, clignotant, angle mort'), L('En quittant la voiture', 'Frein serré, rapport engagé, moteur coupé')],
22: [L('Ceinture', 'Obligatoire à toutes les places'), L('Ta ceinture', 'Oubliée : 135 € et 3 points'), L('Passager de moins de 18 ans', 'Sans ceinture : c’est toi qui paies 135 €, sans perte de points'), L('Enfant de moins de 10 ans', 'Siège auto ou rehausseur, à l’arrière sauf exceptions'), L('Bébé à l’avant', 'Dos à la route, airbag passager désactivé'), L('Coffre', 'Le lourd en bas, rien sur la plage arrière'), L('Ça dépasse derrière', '3 m au plus, et un signal dès 1 m · rien devant')],
23: [L('Pneus', '1,6 mm de profondeur au minimum'), L('Pression', 'Une fois par mois, pneus froids'), L('Voyant rouge', 'Arrête-toi dès que possible, en sécurité'), L('Voyant orange', 'Fais vérifier rapidement'), L('ABS', 'Tu gardes la direction en freinant fort')],
24: [L('Limiteur', 'T’évite de dépasser la vitesse choisie, mais ne freine pas en descente'), L('Régulateur', 'Garde la vitesse choisie'), L('Régulateur adaptatif', 'Garde la vitesse et la distance'), L('Freinage d’urgence', 'Peut freiner si tu ne réagis pas, sans garantie'), L('Toujours', 'Mains sur le volant, yeux sur la route')],
25: [L('Protéger', 'Feux de détresse, gilet, triangle à 30 m au moins', n=1), L('Alerter', '112 partout en Europe · 15, 17 ou 18 · 114 si tu n’entends pas', n=2), L('Secourir', 'Seulement les gestes que tu connais', n=3), L('Elle saigne beaucoup', 'Appuie fort sur la plaie'), L('Inconsciente, mais elle respire', 'Sur le côté'), L('Motard blessé', 'Laisse toujours son casque'), L('Ne rien faire', 'Un délit : la non-assistance à personne en danger')],
26: [L('Contrôle de police', 'Permis et carte grise, en papier ou dans l’appli France Identité'), L('Assurance', 'Obligatoire, au moins pour les dommages aux autres'), L('Contrôle technique', 'Dans les 6 mois avant ses 4 ans, puis tous les 2 ans'), L('Constat amiable', 'À envoyer sous 5 jours ouvrés, les jours de semaine'), L('Tu déménages', 'Un mois pour changer l’adresse de la carte grise')],
27: [L('Amende de 135 €', '90 € si tu paies vite, 375 € si tu paies trop tard'), L('Stop, feu rouge', '4 points'), L('Piéton que tu ne laisses pas passer', '6 points'), L('50 km/h de trop, ou plus', 'Délit, 6 points'), L('Alcool, dès 0,5 g/L', '135 € et 6 points · dès 0,2 en permis probatoire'), L('Alcool, dès 0,8 g/L', 'Délit : tribunal, 6 points'),
     L('Plusieurs infractions à la fois', '8 points au maximum, 9 pour alcool et drogue ensemble'), L('Suspension', 'On te rend ton permis après un temps'), L('Annulation', 'Tu dois le repasser')],
30: [L('Les rétros', 'Celui du milieu, puis celui du côté où tu vas', n=1), L('Le clignotant', 'Tôt, avant de ralentir', n=2), L('L’angle mort', 'Tourne la tête vers l’épaule', n=3), L('Tu y vas', 'Seulement si c’est libre', n=4), L('Tu tournes à droite', 'Le vélo et le piéton qui vont tout droit passent d’abord'), L('Tu tournes à gauche', 'Ceux d’en face passent d’abord'), L('Se déporter', 'Décaler ta voiture sur le côté')],
32: [L('Qui commande ?', 'L’agent, les feux, les panneaux, puis la priorité à droite'), L('Tu tournes à gauche', 'La voiture d’en face, tout droit, passe d’abord'), L('Vous tournez tous les deux à gauche', 'Vous vous croisez, puis chacun tourne derrière l’autre'), L('Tramway', 'Il est prioritaire'), L('Rails', 'Ne t’y arrête jamais'), L('Feu vert, carrefour bouché', 'Tu attends')],
33: [L('Ballon, camion garé, voiture qui freine', 'Des indices : ralentis'), L('Près d’une école', 'Ralentis, regarde les trottoirs', 'A13a'), L('Route glissante', 'Moins vite, plus de distance', 'A4'), L('Dans l’angle mort d’une voiture', 'N’y reste pas : ralentis, ou dépasse'), L('Ton regard', 'Loin, les côtés, les rétros, et tu recommences'), L('Klaxon en ville', 'Danger immédiat seulement · la nuit, appel de phares')],
34: [L('Pneus', 'Coupures, usure, pression à froid'), L('Feux', 'Avant, arrière, clignotants, feux stop'), L('Vitres et essuie-glaces', 'Propres, balais changés s’ils laissent des traces'), L('Niveaux sous le capot', 'Entre mini et maxi, moteur froid'), L('Voyant rouge', 'Arrête-toi dès que possible'), L('Voyant orange', 'Fais vérifier rapidement'), L('Révision', 'Aux dates du carnet, même si tout va bien')],
35: [L('Permis B', 'Voiture de 3,5 t et 9 places au plus · remorque de 750 kg'), L('Carte grise', 'Son vrai nom : certificat d’immatriculation'), L('Assurance', 'Au moins la responsabilité civile, dite au tiers'), L('Contrôle technique', 'Dans les 6 mois avant ses 4 ans, puis tous les 2 ans'), L('Tu vends', '15 jours pour déclarer la cession, en ligne'), L('Tu achètes, tu déménages', 'Un mois pour mettre la carte grise à jour')],
}

def _remplace(o, a, b):
    """remplace a par b dans tous les textes de o ; renvoie (o, nombre)"""
    if isinstance(o, str): return (o.replace(a, b), o.count(a))
    if isinstance(o, list):
        r = [_remplace(x, a, b) for x in o]; return [x for x, _ in r], sum(n for _, n in r)
    if isinstance(o, dict):
        r = {k: _remplace(v, a, b) for k, v in o.items()}; return {k: v[0] for k, v in r.items()}, sum(v[1] for v in r.values())
    return o, 0

def relu(cours, t):
    """un texte, tel que VOIX le laisse"""
    for a, b in VOIX.get(cours, []): t = t.replace(a, b)
    return t

def applique(C):
    faux = []
    for cours, R in VOIX.items():
        for a, b in R:
            c = C[cours - 1]
            if a in b and _remplace(c, b, b)[1]: continue   # une phrase qu'on rallonge : au deuxième passage, elle l'est déjà
            d, n = _remplace(c, a, b)
            if not n:   # déjà fait au passage précédent, ou introuvable
                if not _remplace(c, b, b)[1]: faux.append(f'cours {cours}, voix : « {a[:80]} »')
                continue
            for k in list(c): c[k] = d[k]
    for (cours, rang), champs in CHAMPS.items(): C[cours - 1]['scenes'][rang].update(champs)
    # l'ouverture d'un cours porte le même thème et le même titre que sa fiche (Oksana : « deux noms pour le même cours »)
    themes = {t['id']: t['nom'] for t in json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'content', 'themes.json'), encoding='utf8'))}
    for c in C: c['scenes'][0].update(eyebrow=f"Cours {c['ordre']} · {themes[c['theme']]}", titre=c['titre'])
    for n, p in PIEGES.items(): C[n - 1]['piege'] = p
    for n, m in FICHES.items(): C[n - 1]['memo'] = m
    for n, L_ in PLUS.items(): C[n - 1]['memo'] = [x for x in C[n - 1]['memo'] if x['texte'] not in [y['texte'] for y in L_]] + L_
    return faux

def _reponses(avant, bonnes, choix):
    """« * » devant les bonnes ; une bonne réponse seule garde son rang d'origine"""
    t = [c.lstrip('*') for c in choix]; ok = [i for i, c in enumerate(choix) if c.startswith('*')]
    if len(ok) == 1 and len(bonnes) == 1:
        rang = min(bonnes[0], len(t) - 1); juste = t.pop(ok[0]); t.insert(rang, juste); ok = [rang]
    return t, ok

def _pose(s, q, choix, k):
    if q: s['q'] = q
    ch = choix or k.get('rep')
    if ch: s['choix'], s['bonnes'] = _reponses(s.get('choix'), s.get('bonnes') or [0], ch)
    if k.get('exp'): s['explication'] = k['exp']
    for a, v in k.items():
        if a in ('exp', 'ctx', 'si', 'rep', 'id', 'pratique'): continue
        if v is None: s.pop(a, None)
        else: s[a] = v
    if k.get('ctx') and 'contexte' in s: s['contexte'] = k['ctx']

DECOR = 'env meteo kmh camera cadre ligne chaussee virage cote relief voie depart graine sansGarees libre carrefour sas giratoire passage rails tunnel maisons chevrons marquages jaune signaux acteurs feux insertion sortie ego'.split()
BORD = dict(ville=5.9, autoroute=7.2, route=4.4)
def regles(RAC, ex):
    """la règle dessinée après la réponse, et les questions qui prennent l'image d'un écran de cours (panel_regles.py)"""
    C = {c['ordre']: c for c in (json.load(open(f, encoding='utf8')) for f in glob.glob(os.path.join(RAC, 'content', 'cours', '*.json')))}; faux = []
    def sit(cle):
        o, n = map(int, cle.split('.')); L = ex[C[o]['id']]['situations']; return L[n - 1] if n <= len(L) else None
    for cle, (e, p), k, fin in RG.VS:
        s = sit(cle); k = dict(k); o = k.pop('source', int(cle.split('.')[0])); sc = [x for x in C[o]['scenes'] if not x.get('relecture')][e]; d = sc['plans'][p]['decor'] if p is not None else sc.get('decor') or sc
        if not s: faux.append(f'image {cle}'); continue
        for a in DECOR + ['apres', 'fin', 'bruit', 'loupe', 'accessoires', 'puis', 'compteur', 'limite', 'focus']: s.pop(a, None)
        s.update({a: copy.deepcopy(d[a]) for a in DECOR if a in d})
        for a, v in k.items(): s.pop(a, None) if v is None else s.__setitem__(a, copy.deepcopy(v))
        if isinstance(s.get('carrefour'), list): s['carrefour'] = s['carrefour'][0]
        for a in s.get('acteurs') or []:   # une image arrêtée : chacun est à sa place, tourné du bon côté
            v = a.pop('kmh', 0); vx = a.pop('vx', 0)
            if v < 0: a.setdefault('cap', 180)
            elif vx: a.setdefault('cap', -90 if vx > 0 else 90)
        s['mode'] = 'image'
        if fin: s['fin'] = copy.deepcopy(fin)
    for cle, fin in RG.RS:
        s = sit(cle)
        if not s or s.get('mode') == 'qcm': faux.append(f'règle {cle}'); continue
        s['fin'] = copy.deepcopy(fin)
    for e in ex.values():
        for s in e['situations']:
            for a in (s.get('fin') or {}).get('aides') or []:
                if a.pop('panneau', None):
                    g = (s.get('signaux') or [[None, 24]])[0]; a.setdefault('S', g[1]); a.setdefault('x', g[2] if len(g) > 2 and g[2] is not None else BORD.get(s.get('env'), 4.4))
    for cle, p in RG.DS:
        s = sit(cle)
        if not s or s.get('mode') != 'qcm': faux.append(f'dessin {cle} : pas une question de cours')
        else: s['planche'] = p
    return faux

def pratiques(RAC, ecrit):
    fe = os.path.join(RAC, 'content', 'exercices.json'); be = open(fe, encoding='utf8').read(); E = json.loads(be); faux = []
    fs = os.path.join(RAC, 'content', 'series.json'); bs = open(fs, encoding='utf8').read(); S = json.loads(bs)
    FQ = {os.path.basename(f)[:-5]: f for f in glob.glob(os.path.join(RAC, 'content', 'questions', '*.json'))}
    BQ = {c: open(f, encoding='utf8').read() for c, f in FQ.items()}; B = {c: json.loads(b) for c, b in BQ.items()}
    ex = {e['cours']: e for e in E if e['meca'] == 'examen'}; serie = {s['cours']: s for s in S}
    PX.questions(ex, B, -1)
    def banque(cours, id, q, choix, exp):
        t, ok = _reponses(None, [0], choix); B[cours] = [x for x in B[cours] if x['id'] != id] + [dict(id=id, cours=cours, type='qcm', q=q, choix=t, bonnes=ok, explication=exp)]
        if id not in serie[cours]['questions']: serie[cours]['questions'].append(id)
    # d'abord les questions remplacées dans la pratique seule (repérées par leur rang d'origine), puis les reformulations
    for cours, n, q, choix, k in PQ.PS:
        s = ex[cours]['situations'][n - 1]; exp = k.get('exp') or s['explication']; _pose(s, q, choix, k); s['fait'] = True
        if k.get('id'):
            banque(cours, k['id'], q, choix, exp); s['qid'] = k['id']; s['choix'], s['bonnes'] = B[cours][-1]['choix'][:], B[cours][-1]['bonnes'][:]
    for cours, ancien, q, choix, k in PQ.QS:
        n = 0
        for s in ex[cours]['situations']:
            avant = s['q'] == ancien and (not k.get('si') or s.get('contexte') == k['si']); apres = s['q'] == q and (not k.get('ctx') or s.get('contexte') in (None, k['ctx']))
            if s.get('fait') or not (avant or apres): continue
            _pose(s, q, choix, k); s['fait'] = True; n += 1
        for x in B[cours]:
            if x.get('fait') or x['q'] not in (ancien, q) or 'choix' not in x: continue
            _pose(x, q, choix, {a: v for a, v in k.items() if a in ('exp', 'rep')}); x['fait'] = True; n += 1
        if not n: faux.append(f'{cours} : « {ancien} »')
    for cours, id, q, choix, exp, k in PQ.NS + [(*x, {'pratique': x[1] not in ('px-dir', 'cfx-fleche')}) for x in PA.QUESTIONS]:
        banque(cours, id, q, choix, exp)
        ex[cours]['situations'] = [s for s in ex[cours]['situations'] if s.get('qid') != id]
        if k.get('pratique', True): b = B[cours][-1]; ex[cours]['situations'].append(dict(q=q, choix=b['choix'][:], bonnes=b['bonnes'][:], explication=exp, qid=id, mode='qcm'))
    for cours, q, exp, ctx in PQ.ES:
        n = 0
        for x in ex[cours]['situations'] + B[cours]:
            if x.get('q') == q and (not ctx or x.get('contexte') in (None, ctx)): x['explication'] = exp; n += 1
        if not n: faux.append(f'{cours} : explication de « {q} »')
    for cours, n, k in PQ.MS:
        for a, v in k.items():
            if v is None: ex[cours]['situations'][n - 1].pop(a, None)
            else: ex[cours]['situations'][n - 1][a] = v
    faux += regles(RAC, ex)
    faux += PX.questions(ex, B, 1)
    PX.defis(E, B)
    if faux: raise SystemExit('QUESTIONS INTROUVABLES :\n  ' + '\n  '.join(faux))
    for e in ex.values():
        for s in e['situations']: s.pop('fait', None)
        q = sum(1 for s in e['situations'] if s.get('mode') == 'qcm'); d = len(e['situations']) - q
        e['sous'] = ' · '.join(([f"{d} situation{'s' if d > 1 else ''} en 3D"] if d else []) + ([f"{q} question{'s' if q > 1 else ''} de cours"] if q else []))
        e['consigne'] = 'Regarde la scène, puis réponds comme à l’examen.' if d else 'Réponds comme à l’examen.'
    for L_ in B.values():
        for x in L_: x.pop('fait', None)
    return ecrit(fe, E, be) + ecrit(fs, S, bs) + sum(ecrit(FQ[c], B[c], BQ[c]) for c in B)
