"""La relecture d'un examinateur du permis (24 décembre 2026), après tout le reste. Le rapport : gen/retours-testeurs/examinateur.md.

  COURS     : remplacements exacts dans un cours (voix, listes, étiquettes)
  QUESTIONS : remplacements exacts dans les questions d'un cours, banque et pratique
  FICHE_Q   : une question précise, repérée par son identifiant de banque, ou (cours, rang dans la pratique) : champs à poser
Au départ, les remplacements sont défaits (les autres scripts retrouvent leurs textes) ; à la fin, ils sont refaits : rejouable.
"""
import copy
PLACE = 'place réservée aux personnes handicapées'

COURS = {
2: [('Dans ce cas, un panneau 90 te le dit toujours. Sans panneau 90, c’est 80.', 'Dans ce cas, un panneau 90 te le dit toujours. Autre cas : deux voies dans ton sens, rien au milieu. Sur ces deux voies, c’est 90, et 80 sous la pluie.'),
    ('"seulement si un panneau le dit"', '"si un panneau le dit, ou à deux voies dans ton sens"'),
    ('Sur autoroute : 110 au lieu de 130.', 'Sur autoroute : 110 au lieu de 130, et 100 si elle est déjà limitée à 110.'),
    ('Tes vitesses maximales : 110 sur autoroute.', 'Tes vitesses maximales : 110 sur autoroute, 100 si elle est déjà limitée à 110.')],
4: [('Ces 2 traits font environ 100 mètres :', 'Ces 2 traits, avec l’espace entre eux, font environ 90 mètres :'), ('"100 m environ en tout"', '"90 m environ en tout"')],
6: [('comment entrer dans un giratoire, le rond-point, sans hésiter', 'comment entrer dans un giratoire sans hésiter'),
    ('annonce un carrefour giratoire, un rond-point.', 'annonce un carrefour giratoire.'),
    ('L’orange fixe impose l’arrêt : tu lâches l’accélérateur et tu freines.', 'L’orange fixe, qu’on appelle « feu jaune » à l’examen, impose l’arrêt : tu lâches l’accélérateur et tu freines.')],
9: [('"Places handicapé"', '"Places réservées"'), ('La place handicapé aussi, sauf avec la carte de stationnement pour personnes handicapées.', 'La place réservée aux personnes handicapées aussi, sauf avec la carte de stationnement.'),
    ('voie de bus, piste cyclable, place handicapé :', f'voie de bus, piste cyclable, {PLACE} :')],
24: [('ton limiteur t’empêche d’accélérer au-delà de la vitesse choisie.', 'ton limiteur t’empêche d’accélérer au-delà de la vitesse choisie, sauf si tu appuies à fond, en cas de danger.')],
3: [('"Qui passe ?"', '"Qui passe"'), ('"en premier"', '"en premier ?"'), ('annonce un rond-point : au code, on dit un giratoire. À l’entrée, il y a presque toujours un cédez le passage. Sans lui, c’est la priorité à droite, mais c’est très rare. Avec lui, tu laisses passer ceux qui tournent déjà dans le giratoire : ils arrivent de ta gauche.', 'annonce un giratoire. À l’entrée, un cédez le passage : tu laisses passer ceux qui tournent déjà. Ils arrivent de ta gauche. Ni ce triangle, ni cédez le passage ? C’est un vrai rond-point : priorité à droite, mais c’est très rare.')],
13: [('"Caché au chauffeur"', '"Caché au conducteur"'), ('des zones cachées au chauffeur', 'des zones cachées au conducteur'), ('pour que le chauffeur te voie', 'pour que le conducteur te voie')],
}
QUESTIONS = {
'vitesses': [('Sur une route à double sens, sans séparateur au milieu, la vitesse maximale est :', 'Sur une route à double sens, une voie par sens, sans séparateur au milieu, la vitesse maximale est :')],
'alcool': [('Avec un permis définitif, le taux d’alcool maximal dans le sang est de :', 'Avec un permis définitif, je suis en infraction à partir de :'), ('En permis probatoire, le taux d’alcool maximal dans le sang est de :', 'En permis probatoire, je suis en infraction à partir de :'),
           ('0,2 g/L : un seul verre peut suffire à le dépasser. Si tu conduis, tu ne bois pas.', '0,2 g/L : un seul verre peut suffire à l’atteindre. Si tu conduis, tu ne bois pas.'), ('0,5 g/L de sang, soit 0,25 mg/L d’air expiré.', 'Dès 0,5 g/L de sang, soit 0,25 mg/L d’air expiré : pas au-dessus, dès 0,5.')],
'permis-points': [('mon taux d’alcool maximal est 0,2 g/L', 'je suis en infraction dès 0,2 g/L d’alcool'),
           ('Deux bonnes réponses : 0,2 gramme d’alcool par litre de sang au maximum, et le disque « A » à l’arrière. Sur autoroute, c’est 110, pas 130.', 'Deux bonnes réponses : l’infraction commence à 0,2 gramme d’alcool par litre de sang, et le disque « A » est obligatoire à l’arrière. Sur autoroute, c’est 110, pas 130.')],
'depassement': [('tous les véhicules, sauf les deux-roues', 'tous les véhicules à moteur, sauf les deux-roues'), ('Je viens de doubler un tracteur.', 'Je viens de dépasser un tracteur.'),
           ('quand je le vois dans le rétroviseur du milieu', 'quand je le vois dans le rétroviseur intérieur'), ('Quand tu le vois dans le rétroviseur du milieu :', 'Quand tu le vois dans le rétroviseur intérieur, celui du milieu :'),
           ('Par la droite, parce qu’il tourne à gauche et s’est déporté.', 'Par la droite, parce qu’elle tourne à gauche et s’est déportée.'), ('Il a mis son clignotant à gauche et s’est décalé pour tourner', 'Elle a mis son clignotant à gauche et s’est décalée pour tourner')],
'montagne-tunnels-pn': [('n’interdit de dépasser. Je peux doubler :', 'n’interdit de dépasser. Je peux dépasser :')],
'poste-conduite': [('regarder seulement le rétroviseur du milieu', 'regarder seulement le rétroviseur intérieur'), ('je serre le frein à main et je laisse :', 'je serre le frein de stationnement et je laisse :'), ('pédale de gauche enfoncée à fond', 'pédale d’embrayage enfoncée à fond')],
'poids-lourds-2rm': [('Je ne vois pas le chauffeur du camion dans son rétroviseur.', 'Je ne vois pas le conducteur du camion dans son rétroviseur.'), ('Si tu ne vois pas le chauffeur dans son rétroviseur', 'Si tu ne vois pas le conducteur dans son rétroviseur'), ('Si je ne vois pas le chauffeur dans son rétroviseur :', 'Si je ne vois pas le conducteur dans son rétroviseur :'),
           ('Je roule à côté d’un poids lourd qui tourne à droite.', 'Je suis derrière un poids lourd qui va tourner à droite.')],
'arret-stationnement': [('même un arrêt est interdit sur une place handicapé.', f'même un arrêt est interdit sur une {PLACE}.')],
'priorites': [('Dans la vie de tous les jours, on dit souvent « rond-point ».', 'Dans la vie, on dit souvent « rond-point » ; au code, ce n’est pas la même chose.')],
'placement-chaussee': [('Une chaussée rétrécie par la gauche : la voie de gauche va s’arrêter. Prépare-toi à te rabattre sur la droite.', 'La route se resserre du côté gauche : ralentis et serre à droite. S’il y a deux voies dans ton sens, celle de gauche va s’arrêter.')],
'usagers-vulnerables': [('Dans une aire piétonne, avec un panneau qui m’autorise à entrer, je roule :', 'Dans une aire piétonne où j’ai le droit d’entrer, je roule :')],
'demarches-conducteur': [('Le B, pour une voiture. Le A, c’est pour les motos, le C pour les camions.', 'Le permis B, pour une voiture. Le A, c’est pour les motos, le C pour les camions.')],
'aides-conduite': [('Le régulateur, lui, maintient la vitesse que tu as choisie.', 'En cas de danger, appuyer à fond permet de le dépasser. Le régulateur, lui, maintient la vitesse que tu as choisie.')],
}
def _agent(S, x, cap, geste): return dict(type='pieton', S=S, x=x, gilet=True, cap=cap, geste=geste)
ANGLE = dict(oeil=[-14, -2.4, 7.6], vise=[3.4, 2.7, 0], fov=44, large=46, suit=True)   # nous, et le cycliste dans l'angle mort, au-dessus de la planche
FICHE_Q = {
'p03': dict(explication='Non : la croix interdit l’arrêt et le stationnement, même un instant. Avec une seule barre, tu pourrais t’arrêter pour déposer quelqu’un.'),
'p08': dict(explication='Le triangle annonce un virage : c’est un danger. Le rond bleu, lui, t’oblige à tourner à droite.'),
'p10': dict(explication='Le rond rouge avec une barre blanche, c’est le sens interdit : une interdiction. Le carré bleu, sens unique, donne une indication. Ils se ressemblent, la forme les sépare.'),
('vitesses', 10): dict(explication='L’entrée en agglomération, c’est le rectangle blanc bordé de rouge, avec le nom de la ville. Le panneau rond, lui, limite la vitesse.'),
'dc35-1': dict(choix=['Permis A', 'Permis B', 'Permis C']),
# le tram vient de la gauche : il passe quand même (avant, la mauvaise réponse disait « de ma gauche » et il venait de la droite)
('intersections-complexes', 2): dict(acteurs=[dict(type='tram', S=28, x=-24, vx=8)], explication='Le tramway est prioritaire, même s’il vient de ta gauche. Il ne peut pas t’éviter : laisse-le passer, et ne t’arrête jamais sur ses rails.'),
# l'agent : de profil et bras tendu, tu passes ; de face et bras levé, tu t'arrêtes (cours 6)
('carrefours-feux', 8): dict(acteurs=[dict(type='feu', S=41.4, x=5.3, etat='rouge'), _agent(45.2, 0.4, 90, 'appelle')], explication='Les gestes de l’agent passent avant les feux. Il est de profil et te fait signe d’avancer : tu passes, même au rouge.'),
('intersections-complexes', 3): dict(acteurs=[dict(type='feu', S=19.5, x=5.2, etat='vert'), _agent(25, 0.4, 180, 'leve')], explication='À l’agent : ici, il lève le bras, tout le monde s’arrête. Ce qu’il te montre passe avant les feux, les panneaux et les marquages.'),
# le giratoire a son cédez-le-passage à l'entrée, et son triangle plus tôt
('carrefours-feux', 6): dict(signaux=[['AB3a', 15.6, 4.6]]),
('carrefours-feux', 11): dict(signaux=[['AB25', -6, 4.6], ['AB3a', 15.6, 4.6]]),
# un camion qui va tourner à droite : c'est lui qui clignote, et nous sommes derrière
('poids-lourds-2rm', 6): dict(virage=-2.2, ligne='continue', acteurs=[dict(type='camion', S=26, x=-0.7, cap=172)]),
('usagers-vulnerables', 8): dict(signaux=[['B54', 14, 6.2, 1.6, 'SAUF LIVRAISONS']]),
# l'angle mort : le cycliste est à côté de nous dès la question, pas devant
('changer-direction-voie', 2): {'acteurs': [dict(type='velo', S=-2.2, x=3.8, kmh=15)], 'fin.cadre': ANGLE},
('changer-direction-voie', 3): {'acteurs': [dict(type='velo', S=-2.2, x=3.8, kmh=20)], 'fin.cadre': ANGLE},
('poids-lourds-2rm', 1): dict(feux=dict(), acteurs=[dict(type='camion', S=20, x=1.75, kmh=15, clignotant='d')]),
}

def _tout(o, L):
    """remplace, dans tous les textes de o ; ("mot") entre guillemets droits : le texte entier"""
    n = 0
    def f(x):
        nonlocal n
        if isinstance(x, str):
            for a, b in L:
                if a[0] == '"' == a[-1]:
                    if x == a[1:-1]: x = b[1:-1]; n += 1
                elif a in x and not (b in x and a in b): n += x.count(a); x = x.replace(a, b)
            return x
        if isinstance(x, list): return [f(y) for y in x]
        if isinstance(x, dict): return {k: f(v) for k, v in x.items()}
        return x
    return f(o), n

def cours(C, sens):
    """sens = -1 : retrouver les textes d'avant ; 1 : poser les nouveaux. Renvoie les textes introuvables."""
    faux = []
    for c, L in COURS.items():
        for a, b in L:
            if sens < 0: a, b = b, a
            d, n = _tout(C[c - 1], [(a, b)]); C[c - 1].clear(); C[c - 1].update(d)
            if sens > 0 and not n: faux.append(f'relecture, cours {c} : « {a[:80]} »')
    return faux

def questions(ex, B, sens):
    faux = []
    for c, L in QUESTIONS.items():
        for a, b in L:
            if sens < 0: a, b = b, a
            s, n = _tout(ex[c]['situations'], [(a, b)]); ex[c]['situations'] = s
            q, m = _tout(B[c], [(a, b)]); B[c] = q
            if sens > 0 and not n + m: faux.append(f'relecture, questions {c} : « {a[:80]} »')
    if sens > 0:
        for cle, champs in FICHE_Q.items():
            if isinstance(cle, tuple): L = [ex[cle[0]]['situations'][cle[1] - 1]]
            else: L = [x for l in B.values() for x in l if x['id'] == cle] + [s for e in ex.values() for s in e['situations'] if s.get('qid') == cle]
            if not L: faux.append(f'relecture, question {cle}')
            for x in L:
                for k, v in champs.items():
                    o = x; *haut, k = k.split('.')
                    for h in haut: o = o[h]
                    o[k] = copy.deepcopy(v)
    return faux

def defis(E, B):
    """les défis : le bon véhicule prioritaire, la sirène dite, des feux de brouillard permis et non obligés, et « dépasser » comme à l'examen"""
    X = {e['id']: e for e in E}
    p = X['x-priorites-2']['scenarios']
    p[4].update(contexte='Le SAMU arrive derrière toi, feux bleus et sirène à deux tons.', acteurs=[dict(depuis='derriere', role='prioritaire', type='samu')])
    p[8].update(contexte='Ton feu est vert. Des pompiers arrivent par la droite, feux bleus et sirène à deux tons.', acteurs=[dict(depuis='droite', role='prioritaire', type='pompiers', kmh=40)])
    X['x-eclairage']['situations'][3].update(bons=['croisement'], permis=['brouillardAv', 'brouillardAr'], explication='Par brouillard épais : feux de croisement. Ajoute les feux de brouillard avant pour mieux voir, et celui de l’arrière pour être vu. Ils sont permis, pas obligatoires.')
    # à l'examen, on « dépasse » ; la voix des cours, elle, peut dire « doubler »
    mots = [('on ne double pas', 'on ne dépasse pas'), ('doubler', 'dépasser'), ('Doubler', 'Dépasser')]
    def dit(o):
        for k, v in o.items():
            if k in ('explication', 'titre', 'consigne', 'contexte', 'astuce', 'sous') and isinstance(v, str):
                for a, b in mots: v = v.replace(a, b)
                o[k] = v
            elif k == 'choix' and v and isinstance(v[0], str): o[k] = [y.replace('Doubler', 'Dépasser').replace('doubler', 'dépasser') for y in v]
    for e in E:
        dit(e)
        for s in e.get('situations', []) + e.get('scenarios', []): dit(s)
    for L in B.values():
        for x in L: dit(x)
