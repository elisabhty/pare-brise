"""Les questions, relues après les 20 testeurs : des mauvaises réponses qui trompent vraiment, une seule personne.

Deux règles : une question se pose à la première personne (« je »), comme le jour de l'examen ; l'explication, elle, tutoie, comme Plot.
Une mauvaise réponse est une erreur que l'on fait vraiment, de longueur proche de la bonne.

Q(cours, ancien texte, nouveau texte, réponses, exp=…, ctx=…) : « * » devant la ou les bonnes réponses. La bonne réponse garde son
rang d'origine (l'écran mélange de toute façon). La même question de la banque et de la pratique change en même temps.
P(cours, n, …) : la question n de la pratique seulement (deux questions se répétaient) ; id=… la fait entrer aussi dans la banque.
N(cours, id, …) : une question nouvelle, dans la banque et dans la pratique (sauf pratique=False).
E(cours, q, exp) : l'explication d'une question finale : elle commence par les mots de la bonne réponse, puis dit pourquoi.
S(cours, n, …)  : la mise en scène seule de la situation n (l'usager dont on parle doit se voir au moment de répondre).
"""
QS, PS, NS, MS, ES = [], [], [], [], []
def Q(cours, ancien, nouveau=None, choix=None, **k): QS.append((cours, ancien, nouveau, choix, k))
def P(cours, n, nouveau=None, choix=None, **k): PS.append((cours, n, nouveau, choix, k))
def N(cours, id, q, choix, exp, **k): NS.append((cours, id, q, choix, exp, k))
def E(cours, q, exp, ctx=None): ES.append((cours, q, exp, ctx))   # l'explication, une fois les questions dans leur forme finale
def S(cours, n, **k): MS.append((cours, n, k))     # la mise en scène seule d'une situation (rang dans la pratique finale)

# 1. Panneaux
c = 'panneaux'
Q(c, 'Que t’indique d’abord sa forme ?', 'Que m’indique d’abord sa forme ?', ['Une interdiction', 'Une obligation', '*Un danger'], ctx='Un panneau en triangle, au bord de la route.')
Q(c, 'Quelle action est obligatoire ?', 'Au stop, je dois :', ['ralentir, puis passer si la voie est libre', 'm’arrêter seulement si quelqu’un arrive', '*marquer un arrêt complet'], ctx='J’arrive devant un panneau STOP.', exp='Au stop, tu t’arrêtes complètement, même si la voie est libre. Ensuite, tu cèdes le passage.')
Q(c, 'Lequel t’oblige à faire quelque chose ?', 'Lequel oblige à faire quelque chose ?')
Q(c, 'À ce panneau, je dois :', None, ['m’arrêter dans tous les cas', '*céder le passage', 'passer : je suis prioritaire'])
# 2. Vitesses
c = 'vitesses'
Q(c, 'Quelle vitesse maximale générale s’applique ?', 'Ma vitesse maximale :', ['30 km/h', '*50 km/h', '70 km/h'], ctx='Je roule en agglomération, sans panneau de limitation.')
Q(c, 'Quelle limite générale s’applique ?', 'La vitesse maximale devient :', ['130 km/h', '*110 km/h', '100 km/h'], ctx='La pluie commence, sur une autoroute limitée à 130.')
Q(c, 'Jeune conducteur, sur autoroute par temps sec, je roule au maximum à :', 'En permis probatoire, sur autoroute et par temps sec, je roule au maximum à :')
Q(c, 'Jeune conducteur, sur cette route à chaussées séparées, je roule au maximum à :', 'En permis probatoire, sur cette route à chaussées séparées, je roule au maximum à :')
P(c, 9, 'Sur une route à double sens, sans séparateur au milieu, la vitesse maximale est :', ['90 km/h', '*80 km/h', '110 km/h'], id='v09', exp='80 km/h, par temps sec comme sous la pluie. Certains départements ont remis des routes à 90 : là, un panneau l’indique.')
# 3. Priorités
c = 'priorites'
Q(c, 'Qui passe d’abord ?', None, ['*La voiture qui vient de droite', 'Moi, si ma route est plus large', 'Moi, si j’arrive avant elle'], ctx='À une intersection sans panneau ni feu, une voiture arrive à ma droite.', exp='La voiture qui vient de droite : sans panneau ni feu, c’est la priorité à droite. La largeur de la route n’y change rien.')
Q(c, 'Que fais-tu ?', 'Que dois-je faire ?', ['Passer : elle va ralentir', '*Céder le passage, et m’arrêter si nécessaire', 'M’arrêter dans tous les cas, même si la voie est libre'], ctx='J’ai un cédez-le-passage, et une voiture arrive sur la route que je veux prendre.')
Q(c, 'Lequel te rend prioritaire à la prochaine intersection seulement ?', 'Lequel me rend prioritaire à la prochaine intersection seulement ?')
Q(c, 'Intersection sans panneau ni feu : tu cèdes le passage…', 'À une intersection sans panneau ni feu, je cède le passage à la voiture qui vient :', ['*de droite', 'de gauche', 'd’en face'])
Q(c, 'Ce panneau annonce :', None, ['*un carrefour giratoire', 'une intersection avec priorité à droite', 'un demi-tour obligatoire'], exp='Les flèches en cercle : un carrefour giratoire. Dans la vie de tous les jours, on dit souvent « rond-point ».')
Q(c, 'Tu arrives au rond-point. Une voiture y tourne déjà, à ta gauche. Je :', 'J’arrive à un giratoire. Une voiture y tourne déjà, à ma gauche. Je :', ['*la laisse passer', 'passe : elle est à ma gauche', 'passe si j’entre en premier'], exp='À l’entrée du giratoire, tu laisses passer ceux qui y tournent déjà. Ils arrivent de ta gauche : c’est normal, le cédez-le-passage te le demande.')
# 4. Distances
c = 'distances'
Q(c, 'Pendant ton temps de réaction, la voiture…', 'Pendant mon temps de réaction, la voiture :', ['*avance encore à la même vitesse', 'ralentit déjà toute seule', 'commence à freiner'], exp='Elle avance encore à la même vitesse : pendant environ une seconde, ton pied va de l’accélérateur au frein. À 50 km/h, cela fait déjà 15 mètres.')
Q(c, 'Quel repère minimal utiliser ?', 'L’écart minimal à garder :', ['1 seconde', '*2 secondes', '4 secondes'], ctx='Une voiture roule devant moi. La route est sèche.', exp='Au moins deux secondes d’écart, et plus sous la pluie, la nuit ou en cas de fatigue.')
Q(c, 'À 110 km/h sur sol sec, ma distance d’arrêt est d’environ :', None, ['33 m', '*121 m', '77 m'])
Q(c, 'Ma distance de réaction s’allonge si :', 'Ma distance de réaction s’allonge :', ['*avec la fatigue', '*avec l’alcool', 'sur une route mouillée'])
# 5. Alcool
c = 'alcool'
Q(c, 'Quelle attitude adopter face à l’alcool ?', 'Ce soir, je conduis. À la fête, je peux boire :', ['un verre de vin, pas plus', '*aucun alcool', 'une bière, si j’attends une heure'], ctx='J’ai un permis probatoire.', exp='Aucun alcool : en permis probatoire, la limite est de 0,2 g/L. Un seul verre peut suffire à la dépasser, et une heure ne suffit pas à l’éliminer.')
Q(c, 'Le café réduit-il l’alcoolémie ?', 'Pour faire baisser l’alcool dans mon sang, il faut :', ['un café, ou beaucoup d’eau', '*du temps, rien d’autre', 'un repas bien copieux'], ctx='Avant de repartir, un ami me propose un café.', exp='Du temps : seul le temps fait baisser l’alcoolémie, la quantité d’alcool dans ton sang. Ni café, ni eau, ni repas, ni douche.')
# 6. Carrefours et feux
c = 'carrefours-feux'
Q(c, 'Que fais-tu ?', 'Que dois-je faire ?', ['Accélérer pour passer avant le rouge', '*M’arrêter avant la ligne', 'Passer : l’orange l’autorise encore'], ctx='Le feu passe à l’orange fixe, et je peux m’arrêter sans danger.', exp='T’arrêter avant la ligne : l’orange fixe impose l’arrêt. La seule exception : tu es si près qu’il faudrait freiner très fort.')
Q(c, 'À qui cèdes-tu ?', 'À qui dois-je céder le passage ?', ['*À ceux qui y tournent déjà', 'À ceux qui arrivent de ma droite', 'À personne : ma route est plus large'], ctx='J’arrive à un giratoire, avec un cédez-le-passage.', exp='À ceux qui y tournent déjà : ils arrivent de ta gauche.')
Q(c, 'Ce panneau m’annonce :', None, ['*un carrefour giratoire', 'une intersection avec priorité à droite', 'un virage dangereux'], exp='Le triangle avec trois flèches en cercle annonce un giratoire. À l’entrée, tu laisseras passer ceux qui y tournent déjà.')
Q(c, 'Ce panneau triangulaire m’annonce :', None, ['*des feux tricolores', 'un passage à niveau', 'un travail en cours'], exp='Des feux tricolores : ce triangle avec trois feux les annonce, souvent hors des villes, là où tu ne les attends pas.')
Q(c, 'Mon feu est vert. Je peux passer :', None, ['oui : le vert me donne la priorité', '*non, je laisse d’abord le piéton traverser'])
Q(c, 'J’entre dans le rond-point. Je dois :', 'J’entre dans le giratoire. Je dois :', ['*laisser passer ceux qui y tournent déjà', 'passer : ils arrivent de ma gauche'], exp='Au cédez-le-passage du giratoire, tu laisses passer ceux qui y tournent déjà, même s’ils arrivent de ta gauche.')
Q(c, 'Un agent te fait signe de passer, mais ton feu est rouge. Que fais-tu ?', 'Un agent me fait signe de passer, mais mon feu est rouge. Je :', ['m’arrête : le feu est plus fort', '*passe', 'm’arrête, puis je passe'])
Q(c, 'Le feu passe à l’orange, tu es très près de la ligne. Tu…', 'Le feu passe à l’orange. Je suis tout près de la ligne, il faudrait freiner très fort. Je :', ['freine très fort quand même', '*continue, avec prudence', 'accélère fort pour passer'], exp='Tu continues, avec prudence : tu es si près qu’il faudrait freiner très fort. C’est la seule exception à l’arrêt à l’orange.')
Q(c, 'Un feu orange clignote. Tu as la priorité ?', 'Un feu orange clignote. J’ai la priorité :', ['oui, c’est comme un feu vert', '*non, je regarde les panneaux'], exp='Non : l’orange clignotant signale un danger. Suis le panneau placé sous le feu ; sans panneau, c’est la priorité à droite.')
Q(c, 'Tu prends la première sortie du rond-point. Tu te places :', 'Je prends la première sortie du giratoire. Je me place :', ['*sur la voie de droite', 'sur la voie de gauche', 'sur la voie que je veux'])
Q(c, 'Le sas vélo devant un feu rouge est accessible aux voitures.', 'Au feu rouge, je peux m’arrêter dans le sas vélo, s’il est vide.')
Q(c, 'Tu franchis un feu rouge. Combien de points perds-tu ?', 'Je franchis un feu rouge. Je perds :', ['2 points', '*4 points', '6 points'])
# 7. Marquages
c = 'marquages'
Q(c, 'Peux-tu la franchir pour dépasser une voiture ?', 'Je peux la franchir pour dépasser une voiture :', ['oui, si personne n’arrive en face', 'oui, avec deux roues seulement', '*non'], ctx='Une ligne continue sépare les deux sens de circulation.', exp='Non : tu ne passes pas sur une ligne continue pour dépasser une voiture, même avec deux roues. Attends une ligne discontinue.')
Q(c, 'Qu’annoncent-ils ?', 'Qu’annoncent ces traits ?', ['Une voie réservée aux bus', '*Une ligne continue, toute proche', 'La fin d’une interdiction de dépasser'], ctx='Les traits peints au milieu deviennent plus longs et plus rapprochés.')
Q(c, 'Une ligne jaune en pointillés longe le trottoir. Tu peux :', 'Une ligne jaune en pointillés longe le trottoir. Je peux :', ['*m’arrêter un instant pour déposer quelqu’un', 'me garer pour aller faire une course', 'ni l’un ni l’autre'])
Q(c, 'Une ligne mixte : continue de ton côté, discontinue de l’autre. Peux-tu dépasser ?', 'Une ligne mixte : continue de mon côté, discontinue de l’autre. Je peux dépasser :', ['oui : une des deux est discontinue', '*non'])
# trois fois la même question sur la ligne continue (Fatou) : celle-ci parle maintenant de la ligne d'annonce, quand on dépasse déjà
Q(c, 'Pour dépasser une voiture, peux-tu rouler sur la ligne continue, même avec une seule roue ?', 'Je dépasse une voiture, et la ligne d’annonce commence. Je :',
  ['*termine vite si j’ai la place, sinon je reviens derrière', 'continue de dépasser, même sur la ligne continue qui suit', 'freine fort et je reste à gauche'],
  exp='Termine vite si tu as la place, sinon reviens derrière : la ligne d’annonce dit qu’une ligne continue arrive, et tu ne la franchis pas.')
Q(c, 'Ces hachures blanches au sol, les zébras : je peux rouler dessus ?', 'Je peux rouler sur ces hachures blanches, les zébras :', ['oui, si la voie est libre', 'oui, pour me placer plus tôt', '*non'])
Q(c, 'Une ligne jaune continue le long du trottoir interdit :', None, ['le stationnement seulement', '*l’arrêt et le stationnement', 'l’arrêt des bus seulement'])
Q(c, 'Des flèches inclinées au milieu de la voie indiquent :', None, ['*que je dois me rabattre', 'une sortie à droite', 'un virage à droite'], exp='Que tu dois te rabattre : ce sont des flèches de rabattement. Reviens à droite : une ligne continue arrive, ou ta voie va s’arrêter.')
Q(c, 'Sur une ligne mixte, quelle ligne compte pour toi ?', 'Sur une ligne mixte, je respecte :', ['*la ligne de mon côté', 'la ligne de l’autre côté', 'les deux lignes à la fois'], exp='Celle de ton côté : sur une ligne mixte, tu lis toujours la ligne la plus proche de toi.')
# 8. Dépasser
c = 'depassement'
Q(c, 'Quelle décision ?', 'Que dois-je faire ?', ['*Attendre de voir assez loin', 'Me décaler au milieu pour mieux voir', 'Doubler vite, en klaxonnant'], ctx='Je veux dépasser ce tracteur.', exp='Attendre de voir assez loin : le virage te cache la route. Et ici, la ligne est continue : tu ne la franchis pas.')
Q(c, 'Quel écart latéral minimal respecter ?', 'L’écart minimal à laisser sur le côté :', ctx='Je dépasse un cycliste hors agglomération.')
P(c, 7, 'En agglomération, pour dépasser ce cycliste, je laisse au moins :', ['50 cm', '*1 m', '1,50 m'], id='d08-7', exp='1 m : en agglomération, c’est-à-dire la ville ou le village, laisse au moins 1 m. Hors agglomération, c’est 1,50 m.',
  env='ville', kmh=25, camera='vue', signaux=None, ligne='discontinue', acteurs=[dict(type='velo', S=16, x=2.9, kmh=14)], apres=dict(action='ralentir', kmh=15, acc=2))
Q(c, 'Un véhicule devant toi tourne à gauche. Par où le dépasses-tu ?', 'Devant moi, une voiture s’est décalée pour tourner à gauche. Je la dépasse :', ['par la gauche', '*par la droite', 'interdit : j’attends derrière'])
Q(c, 'Un véhicule tourne à gauche devant toi, déporté. Tu le dépasses :', 'Une voiture, clignotant à gauche, attend au milieu pour tourner. Je la dépasse :', ['*par la droite', 'par la gauche', 'je n’ai pas le droit'])
Q(c, 'Ce panneau interdit de dépasser :', None, ['tous les véhicules, vélos compris', '*tous les véhicules, sauf les deux-roues', 'seulement les camions et les bus'], exp='Les voitures, les camions, les bus et les tracteurs. Tu peux quand même dépasser un vélo, une moto ou un scooter : ils ont seulement deux roues.')
Q(c, 'Pour dépasser un cycliste, tes roues peuvent-elles rouler sur une ligne continue ?', 'Pour dépasser un cycliste, mes roues de gauche peuvent rouler sur la ligne continue :', ['*oui, si je vois loin et que personne n’arrive', 'non, une ligne continue l’interdit toujours'])
P(c, 10, 'Je viens de doubler un tracteur. Je reviens à droite :', ['dès que je l’ai dépassé', '*quand je le vois dans le rétroviseur du milieu', 'quand il me fait un appel de phares'], id='d08-8', exp='Quand tu le vois dans le rétroviseur du milieu : là, tu es assez loin devant lui pour revenir sans le gêner.',
  env='route', kmh=62, camera='poursuite', voie=-1.75, ligne='discontinue', acteurs=[dict(type='tracteur', S=5, x=1.75, kmh=26)], mode='video', apres=dict(action='voie', voie=1.75, cote='d', kmh=62, ms=1700, attente=0.9, duree=6))
Q(c, 'On te dépasse. Que dois-tu faire ?', 'On me dépasse. Je dois :', ['accélérer, pour libérer la voie', '*ne pas accélérer, et serrer à droite', 'freiner fort, pour l’aider'])
Q(c, 'À l’approche d’une intersection où tu n’as pas la priorité, dépasser est :', 'Juste avant une intersection où je dois céder le passage, dépasser est :', ['autorisé, si je vois loin', '*interdit', 'autorisé, avec mon clignotant'])
# 9. Arrêt et stationnement
c = 'arret-stationnement'
Q(c, 'De quoi s’agit-il ?', 'C’est :', ['*un arrêt', 'un stationnement', 'un stationnement gênant'], ctx='Je dépose un passager : je reste au volant, moteur allumé.', exp='Un arrêt : un court moment pour déposer quelqu’un, en restant au volant.')
Q(c, 'Peux-tu t’y arrêter deux minutes, feux de détresse allumés ?', 'Je peux m’y arrêter deux minutes :', ['oui, avec les feux de détresse', '*non', 'oui, si je reste au volant'], ctx='Cette place est réservée aux personnes handicapées, et je n’ai pas la carte.')
Q(c, 'Quelqu’un est assis au volant de cette voiture garée. Je :', None, ['*m’écarte un peu', 'reste près d’elle, pour laisser de la place en face', 'passe normalement : elle est garée'])
Q(c, 'Stationner sur un passage piéton est considéré comme :', None, ['gênant', '*très gênant', 'abusif'], exp='Très gênant. Sur un passage piéton : 135 € d’amende, et ta voiture peut partir à la fourrière. Gênant, c’est par exemple la double file : 35 €. Abusif : plus de 7 jours au même endroit.')
Q(c, 'Avant d’ouvrir ta portière côté rue, tu dois :', 'Avant d’ouvrir ma portière côté rue, je dois :', ['*regarder le rétroviseur et l’angle mort', 'ouvrir doucement, en regardant devant', 'mettre les feux de détresse, puis ouvrir'])
Q(c, 'Avec ta voiture, tu dois décharger un colis volumineux. Peux-tu t’arrêter sur une place « Livraison » ?', 'Avec ma voiture, je dois décharger un gros colis. Je peux m’arrêter sur une place « Livraison » :', ['*oui, le temps de décharger', 'oui, et j’en profite pour faire mes courses', 'non, elle est réservée aux professionnels'])
# 10. Autoroute
c = 'autoroute'
Q(c, 'Quelle priorité ?', 'Qui a la priorité ?', ['Moi : ils doivent me laisser entrer', 'Chacun son tour, une voiture sur deux', '*Ceux qui sont déjà sur l’autoroute'], ctx='J’arrive sur une voie d’insertion, pour entrer sur l’autoroute.', exp='Ceux qui sont déjà sur l’autoroute : c’est toi qui t’adaptes pour trouver un espace libre.')
Q(c, 'Ta voiture est sur la bande d’arrêt d’urgence, feux de détresse allumés. Où attends-tu les secours ?', 'J’attends les secours :', ['dans la voiture, ceinture attachée', '*derrière la glissière', 'juste derrière ma voiture, en gilet'], ctx='Panne sur l’autoroute : ma voiture est sur la bande d’arrêt d’urgence, feux de détresse allumés.')
Q(c, 'La circulation ralentit brutalement devant moi. Je :', None, ['*allume mes feux de détresse', 'me décale sur la bande d’arrêt d’urgence', 'klaxonne pour prévenir derrière'], exp='Tu allumes tes feux de détresse : ils préviennent ceux qui te suivent, qui freinent plus tôt.')
Q(c, 'Sur la voie d’insertion, qui est prioritaire ?', 'Sur la voie d’insertion, je dois :', ['m’arrêter au bout, et attendre une place', '*accélérer jusqu’à la vitesse des autres', 'rester à 50 km/h, pour bien regarder'], exp='Accélérer jusqu’à la vitesse des autres : tu entres plus facilement dans un espace libre. Ceux qui y roulent déjà gardent la priorité.')
Q(c, 'Sur autoroute, ta voie normale de circulation est :', 'Sur autoroute, ma voie normale est :')
P(c, 10, 'Panne sur l’autoroute : avant de sortir de la voiture, j’enfile :', ['*mon gilet jaune', 'rien : je sors le plus vite possible', 'un casque, si j’en ai un'], id='a10-7', exp='Ton gilet jaune, avant de sortir : on te voit de loin. Garde-le dans l’habitacle, pas dans le coffre.')
Q(c, 'En cas de panne sur autoroute, tu attends les secours :', 'En cas de panne sur autoroute, j’attends les secours :', ['dans la voiture', '*derrière la glissière', 'devant la voiture, bien visible'])
P(c, 11, 'Sur autoroute, l’écart de sécurité, c’est au moins :', ['un chevron', '*deux chevrons', 'trois chevrons'], id='a10-8', exp='Deux chevrons : un chevron, danger ; deux chevrons, sécurité.')
Q(c, 'Un chevron d’écart avec la voiture de devant, c’est :', None, ['la sécurité', '*le danger'])
P(c, 12, 'Une dépanneuse est arrêtée sur la bande d’arrêt d’urgence, lumière orange allumée. Je :', ['*ralentis, et je change de voie si je peux', 'garde ma vitesse : elle n’est pas prioritaire', 'freine fort, jusqu’à m’arrêter derrière elle'], id='a10-9', exp='Le corridor de sécurité vaut aussi pour elle : ralentis toujours, puis change de voie si tu peux. Pas de place à côté ? Décale-toi dans ta voie.',
  acteurs=[dict(type='depanneuse', S=30, x=4.9), dict(type='pieton', S=25.4, x=6.2, gilet=True, cap=0)])
Q(c, 'Un véhicule est arrêté sur la bande d’arrêt d’urgence, avec une lumière bleue qui tourne. Tu :', 'Un véhicule est arrêté sur la bande d’arrêt d’urgence, avec une lumière bleue qui tourne. Je dois :', ['*ralentir, et changer de voie si je peux', 'garder ma vitesse : il est sur la bande', 'freiner fort, jusqu’à m’arrêter'])
Q(c, 'Ce panneau indique :', None, ['*le début d’une autoroute', 'le début d’une voie rapide', 'la fin d’une autoroute'])
Q(c, 'Il pleut. Sur autoroute, tu roules au maximum à :', 'Il pleut. Sur autoroute, je roule au maximum à :')
# 11. Piétons et enfants
c = 'usagers-vulnerables'
Q(c, 'Que fais-tu ?', 'Que dois-je faire ?', ['Passer : il est encore sur le trottoir', '*Lui céder le passage', 'Ralentir, mais passer avant lui'], ctx='Un piéton, au bord du trottoir, me fait signe qu’il veut traverser.')
Q(c, 'Quel danger anticiper ?', 'À quoi dois-je m’attendre ?', ['Le ballon va rouler sous une voiture garée', '*Un enfant peut courir derrière', 'Une voiture garée va démarrer'], ctx='Un ballon roule entre deux voitures garées.')
Q(c, 'Un ballon traverse la rue. Je :', None, ['*freine tout de suite', 'klaxonne, puis je continue', 'attends de voir si un enfant arrive'])
Q(c, 'Ce bus est arrêté. Je :', None, ['*passe doucement, le pied près du frein', 'passe vite, avant qu’il reparte', 'passe normalement : il est arrêté'], exp='Tu passes doucement, le pied près du frein. Des piétons peuvent surgir devant un bus arrêté.')
P(c, 8, 'Dans une aire piétonne, avec un panneau qui m’autorise à entrer, je roule :', ['à 20 km/h au maximum', '*au pas', 'à 30 km/h au maximum'], id='uv11-6', exp='Au pas, à la vitesse d’une personne qui marche, et les piétons sont toujours prioritaires. 20, c’est la zone de rencontre ; 30, la zone 30.')
Q(c, 'Un piéton montre clairement qu’il veut traverser. Tu dois :', 'Un piéton montre clairement qu’il veut traverser. Je dois :', ['*lui céder le passage', 'passer, si j’ai la priorité', 'm’arrêter seulement s’il s’est engagé'])
Q(c, 'Refuser la priorité à un piéton retire :', None, ['3 points', '4 points', '*6 points'])
Q(c, 'Ce panneau annonce :', None, ['un passage pour les piétons', '*un endroit où passent des enfants', 'une rue réservée aux piétons'], exp='Un endroit où passent des enfants, comme une école ou un parc. Le passage piéton, c’est le triangle avec un piéton.')
P(c, 13, 'Près d’un parc, un enfant attend entre deux voitures garées. Je :', ['garde ma vitesse : il m’a vu', '*ralentis, le pied près du frein', 'klaxonne pour qu’il reste là'], id='uv11-7', exp='Tu ralentis, le pied près du frein : un enfant juge mal la vitesse d’une voiture, et il peut surgir d’un coup.',
  kmh=18, camera='poursuite', puis='vue', focus=0, acteurs=[dict(type='enfant', S=18, x=3.1, cap=90), dict(type='voiture', S=12.4, x=4.75), dict(type='voiture', S=23.6, x=4.75)], libre=[10, 16, 22, 28], apres=dict(action='ralentir', kmh=9, acc=2.4))
Q(c, 'Un ballon traverse la rue devant toi. Tu :', 'Un ballon traverse la rue devant moi. Je :', ['garde ma vitesse : il est déjà passé', '*freine : un enfant peut suivre', 'me déporte pour l’éviter, sans ralentir'])
# 12. Vélos et trottinettes
c = 'cyclistes-edpm'
Q(c, 'Quel risque ?', 'Quel risque dois-je prévoir ?', ['*Une portière peut s’ouvrir devant lui', 'Il peut s’arrêter pour me laisser passer', 'Il peut remonter sur le trottoir'], ctx='J’approche d’un cycliste, le long de voitures garées.', exp='Une portière peut s’ouvrir juste devant lui : il s’écartera d’un coup. Laisse-lui de la place.')
Q(c, 'Quel réflexe ?', 'Quel réflexe avoir ?', ['La dépasser avant le passage piéton', '*Garder le pied près du frein', 'Klaxonner pour qu’elle s’écarte'], ctx='Une trottinette électrique roule près d’un passage piéton.', exp='Garder le pied près du frein. Une trottinette peut changer de direction d’un coup, surtout près d’un passage piéton.')
Q(c, 'Je veux tourner à droite au carrefour. Je :', None, ['*vérifie mon angle mort à droite', 'tourne : mon clignotant prévient le cycliste'])
Q(c, 'Un enfant de 9 ans circule à vélo. Le casque est :', None, ['conseillé', '*obligatoire', 'obligatoire seulement sur la route'])
P(c, 9, 'Je tourne à droite. Le cycliste, à ma droite, va tout droit. Qui passe en premier ?', ['*lui', 'moi : je suis devant lui', 'moi, si mon clignotant est allumé'], id='ce12-6', exp='Lui : il va tout droit, et toi, tu coupes sa route. Tourne la tête vers ton angle mort à droite, et laisse-le passer.')
Q(c, 'Avant de tourner à droite, tu vérifies :', 'Avant de tourner à droite, je vérifie :', ['*l’angle mort à droite', 'seulement le rétroviseur intérieur', 'seulement le rétroviseur gauche'])
Q(c, 'Ce panneau signale :', None, ['*une piste cyclable obligatoire', 'une interdiction aux vélos', 'une piste cyclable conseillée'], exp='Une piste cyclable obligatoire. Rond bleu avec un vélo : les vélos doivent la prendre. Le carré bleu, lui, la conseille. Pour ta voiture, elle est interdite.')
# 13. Poids lourds et motos
c = 'poids-lourds-2rm'
Q(c, 'Quel danger principal ?', 'Quel est le danger principal ?', ['*Son angle mort, et la place qu’il prend', 'Son bruit, qui cache les autres', 'Son freinage, plus court que le mien'], ctx='Je roule à côté d’un poids lourd qui tourne à droite.')
Q(c, 'Quel comportement sûr ?', 'Avant de changer de voie, je :', ['me décale vite, avant son passage', '*vérifie mes rétros et mon angle mort', 'mets mon clignotant : elle attendra'], ctx='Bouchon sur l’autoroute : une moto remonte entre les deux voies de gauche.')
Q(c, 'En agglomération, ce bus met son clignotant pour quitter son arrêt. Je dois :', None, ['*le laisser repartir', 'passer : il doit attendre', 'klaxonner, puis passer'])
Q(c, 'Si je ne vois pas le chauffeur dans son rétroviseur :', None, ['*il ne me voit pas', 'il me voit : il est assis plus haut'])
Q(c, 'Tu ne vois pas le chauffeur du camion dans son rétroviseur. Cela signifie :', 'Je ne vois pas le chauffeur du camion dans son rétroviseur. Cela veut dire :', ['*qu’il ne me voit pas', 'qu’il me voit par sa vitre', 'qu’il regarde la route'])
Q(c, 'Bouchon sur autoroute : une moto arrive entre ta voie et celle de gauche. Tu :', 'Bouchon sur l’autoroute : une moto arrive entre ma voie et celle de gauche. Je :', ['*reste bien dans ma voie', 'me décale vers elle, pour qu’elle ralentisse', 'me décale sur la bande d’arrêt d’urgence'])
Q(c, 'En agglomération, un bus quitte son arrêt avec son clignotant. Tu dois :', 'En agglomération, un bus quitte son arrêt avec son clignotant. Je dois :', ['*le laisser partir', 'accélérer pour passer avant', 'passer : je suis déjà dans la voie'])
Q(c, 'Dans un virage serré, un camion :', None, ['garde toujours sa voie', '*peut déborder sur la mienne'], exp='Il peut prendre de la place sur le côté, jusque sur ta voie. Évite d’être à côté de lui dans un virage.')
Q(c, 'La vitesse d’une moto qui arrive est :', 'Une moto qui arrive roule souvent :', ['moins vite qu’on le pense', '*plus vite qu’on le pense', 'à la vitesse des voitures'], exp='Plus vite qu’on le pense. Une moto est étroite : elle paraît plus loin et plus lente qu’en vrai.')
Q(c, 'Pour dépasser un poids lourd, il faut :', 'Pour dépasser un poids lourd, il me faut :', ['la même distance que pour une voiture', '*beaucoup plus de distance', 'moins de distance : il roule lentement'], exp='Beaucoup plus de distance. Un poids lourd est long : tu restes plus longtemps à côté de lui, sur l’autre voie.')
# 14. Véhicules prioritaires
c = 'vehicules-prioritaires'
Q(c, 'Que fais-tu ?', 'Que dois-je faire ?', ['Freiner tout de suite, là où je suis', 'Accélérer, pour ne pas le gêner', '*Le laisser passer, sans me mettre en danger'], ctx='Un véhicule prioritaire arrive, feux bleus et sirène.')
Q(c, 'Que fais-tu d’abord ?', 'Que dois-je faire d’abord ?', ['*La chercher du regard, sans geste brusque', 'M’arrêter au milieu de ma voie', 'Continuer : il me doublera s’il veut'], ctx='J’entends une sirène, mais je ne sais pas d’où elle vient.', bruit='sirene')
Q(c, 'Une voiture de police, feux bleus et sirène, arrive derrière toi. Tu :', 'Une voiture de police arrive derrière moi, feux bleus allumés, mais sans sirène. Je :', ['l’ignore : sans sirène, rien ne change', '*facilite son passage, si c’est sans danger', 'freine d’un coup pour la laisser passer'], exp='Tu facilites son passage, si c’est sans danger. Sans la sirène, sa priorité n’est pas garantie, mais quelqu’un attend peut-être son aide.')
Q(c, 'Un véhicule de pompiers en intervention a la priorité :', None, ['seulement aux intersections', '*partout, même si mon feu est vert', 'seulement si mon feu est rouge'], exp='Partout : avec feux bleus et sirène à deux tons, les pompiers passent en premier, même si ton feu est vert.')
P(c, 7, 'Un convoi exceptionnel arrive, lumières orange allumées. Je :', ['m’arrête : il est prioritaire', '*ralentis, et je serre à droite', 'garde ma vitesse : il va s’écarter'], id='vp14-5', exp='Tu ralentis et tu serres à droite : l’orange signale un véhicule lent ou encombrant, pas un véhicule prioritaire. Il a besoin de place.',
  acteurs=[dict(type='camion', S=33, x=-1.75, kmh=-20, convoi=True)], apres=dict(action='placer', voie=2.5, kmh=22, ms=1500, duree=7))
Q(c, 'Un gyrophare orange signale :', None, ['un véhicule prioritaire', '*un véhicule lent ou un danger', 'un véhicule en panne, toujours'])
P(c, 8, 'Une ambulance privée arrive, feux bleus et sirène. Elle :', ['*n’est pas prioritaire, mais je l’aide à passer', 'est prioritaire, comme le SAMU', 'n’a aucun droit : je continue'], id='vp14-6', exp='Elle n’est pas prioritaire comme le SAMU, mais tu l’aides à passer : elle a droit à des facilités de passage. Sa sirène a trois tons, pas deux.')
Q(c, 'Pour laisser passer un véhicule prioritaire, tu :', 'Pour laisser passer un véhicule prioritaire, je :', ['*me serre à droite', 'm’arrête là où je suis', 'me serre à gauche'])
Q(c, 'Au feu rouge, une voiture de pompiers arrive derrière toi. Tu peux :', 'Au feu rouge, une voiture de pompiers arrive derrière moi. Je peux :', ['*me décaler un peu, sans franchir le feu', 'passer au rouge, pour lui ouvrir la route', 'rester immobile : mon feu est rouge'])
Q(c, 'Ce gyrophare orange signale :', 'Cette lumière orange qui tourne signale :', ['*un véhicule lent ou un danger', 'un véhicule prioritaire', 'un véhicule de police'], exp='Un véhicule lent ou un danger : dépanneuse, engin de chantier, convoi exceptionnel. Ce n’est pas une priorité : ralentis.')
# 15. Nuit et éclairage
c = 'nuit-eclairage'
Q(c, 'Quels feux privilégier ?', 'Quels feux dois-je utiliser ?', ['Les feux de position', '*Les feux de croisement', 'Les feux de route'], ctx='La nuit, une voiture arrive en face.')
Q(c, 'Que fais-tu ?', 'La nuit, je roule assez doucement pour pouvoir m’arrêter :', ['*dans la zone éclairée par mes feux', 'juste avant le prochain virage', 'dès que je vois un phare en face'], ctx='Une silhouette sombre apparaît au bord de la route.', exp='Dans la zone éclairée par tes feux : une silhouette sombre apparaît au dernier moment. En feux de croisement, tu vois à environ 30 mètres.')
Q(c, 'La nuit, un piéton en vêtements sombres marche au bord de la route. Je :', None, ['*ralentis et m’écarte', 'garde ma vitesse : il est sur le bord', 'passe en feux de route pour mieux le voir'])
Q(c, 'En plein jour, une grosse averse te gêne pour voir. Tu allumes :', 'En plein jour, une grosse averse me gêne pour voir. J’allume :', ['*les feux de croisement', 'les feux de position', 'le feu de brouillard arrière'])
Q(c, 'Dans le brouillard, les feux de route :', None, ['me font voir plus loin', '*m’éblouissent moi-même'])
Q(c, 'Je suis garé la nuit au bord d’une route non éclairée. Je dois allumer :', 'La nuit, ma voiture est garée au bord d’une route non éclairée. Je laisse allumés :', ['*les feux de position', 'les feux de croisement', 'les feux de route'], exp='Les feux de position : garée la nuit au bord d’une route non éclairée, ta voiture doit rester visible.')
Q(c, 'Brouillard épais. Tu peux allumer :', 'Brouillard épais. Je peux allumer :', ['*les feux de brouillard avant', 'les feux de route', 'les feux de position seuls'])
Q(c, 'Sous une forte pluie, le feu de brouillard arrière est :', None, ['obligatoire', '*interdit', 'conseillé'])
Q(c, 'Tu es ébloui par une voiture en face. Tu :', 'Une voiture en face m’éblouit. Je :', ['*regarde le bord droit et ralentis', 'lui réponds avec mes feux de route', 'fixe ses phares pour la suivre'])
Q(c, 'Tu suis une voiture la nuit, de près. Tes feux :', 'La nuit, je suis une voiture de près. J’utilise :', ['les feux de route', '*les feux de croisement', 'les feux de position'])
Q(c, 'Les feux de route sont utilisables :', None, ['partout, dès que la nuit tombe', '*sur une route sombre, sans éblouir', 'en ville, dans une rue éclairée'], exp='Sur une route non éclairée, et seulement si tu n’éblouis personne, ni devant ni en face.')
# 16. Intempéries
c = 'intemperies'
Q(c, 'Quelle adaptation ?', 'Que dois-je faire ?', ['*Augmenter ma distance de sécurité', 'Garder ma vitesse, elle est autorisée', 'Freiner plus tard, mais plus fort'], ctx='Une forte pluie rend la route glissante.')
Q(c, 'Quel réflexe ?', 'Quel réflexe avoir ?', ['*Ralentir, et allumer les bons feux', 'Suivre les feux de la voiture de devant', 'Allumer les feux de route pour voir loin'], ctx='Le brouillard m’empêche de voir loin.', exp='Tu ralentis et tu allumes les bons feux : croisement et brouillard. Suivre de près une autre voiture est dangereux : tu verrais son freinage trop tard.')
Q(c, 'Visibilité inférieure à 50 m. Je roule à 70 km/h :', None, ['c’est permis hors agglomération', '*je dois descendre à 50 km/h', 'c’est permis avec les feux de brouillard'])
Q(c, 'Sur route enneigée, ma distance de freinage :', None, ['est la même que sous la pluie', 'est un peu plus longue', '*est plusieurs fois plus longue'], exp='Plusieurs fois plus longue sur la neige, et jusqu’à 10 fois sur le verglas. Douceur sur l’accélérateur, le volant et le frein.')
Q(c, 'La voiture semble flotter sur l’eau. Je :', None, ['freine fort', '*lâche l’accélérateur, volant droit', 'tourne le volant pour retrouver la route'])
Q(c, 'Vent fort, tu dépasses un camion. Tu :', 'Vent fort, je dépasse un camion. Je :', ['*tiens le volant à deux mains, avec de la marge', 'roule près du camion, pour m’abriter', 'accélère fort en sortant de son abri'])
Q(c, 'Sous la pluie, ta distance d’arrêt est environ :', 'Sous la pluie, ma distance d’arrêt est environ :', ['identique', '*1,5 fois plus longue', '3 fois plus longue'])
Q(c, 'Il se met à pleuvoir après plusieurs semaines sans pluie. La route est :', None, ['*plus glissante que d’habitude', 'plus sûre : la pluie la nettoie', 'aussi sûre que par temps sec'])
Q(c, 'Le 15 décembre, dans une commune de montagne signalée, avec des pneus d’été. Il te faut :', 'Le 15 décembre, dans une commune de montagne signalée, avec des pneus d’été. Il me faut :', ['*des chaînes ou des chaussettes à neige', 'rien, si la route est sèche', 'des pneus un peu dégonflés'])
Q(c, 'Le verglas se forme en premier :', None, ['*sur les ponts et à l’ombre', 'dans les rues du centre-ville', 'sur les routes où l’on roule beaucoup'])
Q(c, 'Ce panneau signale :', None, ['*une chaussée glissante', 'un virage dangereux', 'un risque de vent'])
# 17. Tunnels, passages à niveau, montagne
c = 'montagne-tunnels-pn'
Q(c, 'Que fais-tu ?', 'Que dois-je faire ?', ['*M’arrêter avant les barrières', 'Passer vite, avant qu’elles soient en bas', 'Passer, si je ne vois pas le train'], ctx='Au passage à niveau, les barrières commencent à se fermer.')
Q(c, 'Quel réflexe de sécurité ?', 'J’allume :', ['*les feux de croisement', 'les feux de position', 'les feux de route'], ctx='J’entre dans un tunnel éclairé.', exp='Les feux de croisement, même si le tunnel est éclairé : tu vois, et on te voit. Garde aussi tes distances.')
Q(c, 'Dans le tunnel, des balises bleues sur la paroi. Tu gardes au moins :', 'Dans le tunnel, des balises bleues sont fixées à la paroi. Je garde au moins :', ['*deux balises d’écart', 'une balise d’écart', 'trois balises d’écart'])
Q(c, 'Les feux rouges du passage à niveau clignotent, les barrières sont encore levées. Tu :', 'Les feux rouges du passage à niveau clignotent, les barrières sont encore levées. Je :', ['passe vite, avant qu’elles descendent', '*m’arrête', 'ralentis, et je passe si la voie est libre'])
Q(c, 'Un bouchon commence juste après les rails, les barrières sont levées. Tu :', 'Un bouchon commence juste après les rails, les barrières sont levées. Je :', ['*attends avant les rails', 'avance : les barrières sont levées', 'avance, et je m’arrête sur les rails'], exp='Tu attends avant les rails : engage-toi seulement si tu peux les dégager, de l’autre côté. Jamais d’arrêt sur les rails.')
Q(c, 'En montagne, sur une route étroite, qui recule ?', 'Deux voitures se font face, sur une route étroite en pente. Laquelle recule ?', ['Celle qui monte', '*Celle qui descend', 'La plus petite des deux'], exp='Celle qui descend, entre deux véhicules du même type, sauf si c’est bien plus facile pour celle qui monte : redémarrer en montée est plus difficile.')
Q(c, 'Dans ce tunnel, ni panneau ni ligne continue n’interdit de dépasser. Tu peux doubler ?', 'Dans ce tunnel, ni panneau ni ligne continue n’interdit de dépasser. Je peux doubler :', ['*oui, avec les précautions habituelles', 'non, c’est toujours interdit dans un tunnel'])
Q(c, 'En descente, pour ménager les freins, tu :', 'En descente, pour ménager les freins, je :', ['roule au point mort', '*utilise le frein moteur', 'freine tout le long, doucement'], exp='Le frein moteur : avant la descente, prends un rapport plus bas. Au point mort, ou en freinant tout le long, tes freins chaufferaient.')
Q(c, 'Incendie dans un tunnel. Tu :', 'Un incendie se déclare dans le tunnel, devant moi. Je :', ['fais demi-tour pour sortir', '*coupe le moteur et sors à pied, par une issue de secours', 'reste dans la voiture, vitres fermées'])
N(c, 'mtp17-6', 'Une voiture et un camion se font face, sur une route étroite en pente. Qui recule ?', ['*La voiture', 'Le camion', 'Celui qui descend'], 'La voiture : entre deux véhicules différents, le plus maniable recule. Descendre ou monter ne compte qu’entre deux véhicules du même type.')
# 18. Fatigue et distractions
c = 'fatigue-distractions'
Q(c, 'Que fais-tu ?', 'Que dois-je faire ?', None, si='Tu bâilles et tes paupières deviennent lourdes.', ctx='Je bâille, et mes paupières deviennent lourdes.', rep=['Ouvrir la fenêtre et monter la musique', '*M’arrêter dans un endroit sûr et me reposer', 'Boire un café et continuer'], exp='T’arrêter dans un endroit sûr et te reposer : tu bâilles, tes paupières sont lourdes, c’est la fatigue. La fenêtre, la musique ou le café ne remplacent pas le sommeil.')
Q(c, 'Que fais-tu ?', 'Que dois-je faire ?', None, si='Ton téléphone sonne en conduisant.', ctx='Mon téléphone sonne pendant que je conduis.', rep=['Regarder vite qui m’appelle', 'Répondre en haut-parleur, téléphone en main', '*Laisser sonner, et rappeler à l’arrêt'], exp='Tu laisses sonner : téléphone en main interdit au volant, même en haut-parleur. Si l’appel est urgent, gare-toi d’abord.')
Q(c, 'Arrêté à un feu rouge, tu peux prendre ton téléphone en main ?', 'Au feu rouge, voiture arrêtée, je peux prendre mon téléphone en main :', ['oui, le temps du feu', '*non'], exp='Non : au feu rouge ou dans un bouchon, tu es encore dans la circulation. Téléphone en main interdit : gare-toi d’abord.')
Q(c, 'Il est conseillé de faire une pause :', None, ['*toutes les 2 heures', 'toutes les 3 heures', 'toutes les 4 heures'])
Q(c, 'Tu as sommeil au volant. La meilleure solution :', 'J’ai sommeil au volant. La meilleure solution :', ['boire un café, puis repartir', '*m’arrêter et dormir 15 à 20 minutes', 'ouvrir la fenêtre et parler'])
Q(c, 'Téléphone tenu en main au volant :', None, ['68 € et 1 point', '*135 € et 3 points', '135 € et 1 point'], exp='135 € d’amende et 3 points, même au feu rouge ou dans un bouchon. Avec une autre infraction, les policiers peuvent garder ton permis jusqu’à 72 heures.')
Q(c, 'Les oreillettes au volant sont :', 'Au volant, une oreillette dans une seule oreille est :', ['autorisée', '*interdite', 'autorisée pour téléphoner'])
Q(c, 'À 90 km/h, en une seconde, tu parcours environ :', 'À 90 km/h, en une seconde, je parcours environ :')
# 19. Drogues et médicaments
c = 'drogues-medicaments'
Q(c, 'Peux-tu conduire ?', 'Ce matin, je me sens bien. Je peux conduire :', ['oui, après une nuit de sommeil', '*non, le test peut encore être positif', 'oui, si je roule lentement'], ctx='Hier soir, j’ai fumé du cannabis.', exp='Non : pour les stupéfiants, c’est tolérance zéro, une simple trace suffit. Même si tu te sens bien, le test peut encore être positif le lendemain.')
Q(c, 'Que fais-tu ?', 'Avant de conduire, je :', ['*lis la notice et demande conseil', 'prends seulement une demi-dose', 'attends une heure après l’avoir pris'], ctx='Sur la boîte de mon médicament, il y a un dessin de voiture.')
Q(c, 'Sur une boîte de médicaments, avec quels pictogrammes tu conduis seulement après l’avis d’un médecin ?', 'Avec quels pictogrammes faut-il l’avis d’un médecin avant de conduire ?')
Q(c, 'Pour les stupéfiants, le taux toléré au volant est :', None, ['0,2 g/L, comme en probatoire', '*aucun'])
Q(c, 'Pictogramme orange sur un médicament :', None, ['je peux conduire, après avoir lu la notice', '*je demande un avis médical avant de conduire', 'il m’est toujours interdit de conduire'], exp='Orange, c’est le niveau 2 : conduis seulement après l’avis d’un médecin ou d’un pharmacien. Jaune : lis la notice. Rouge : ne conduis pas.')
Q(c, 'Conduire après usage de stupéfiants retire :', None, ['3 points', '*6 points', '4 points'], exp='6 points : c’est un délit, une infraction grave jugée au tribunal. En plus, jusqu’à 3 ans de prison et 9 000 € d’amende.')
Q(c, 'Le dépistage des stupéfiants se fait par :', 'Au bord de la route, le dépistage des drogues se fait avec :')
# 20. Permis à points
c = 'permis-points'
Q(c, 'De combien de points dispose-t-il initialement ?', 'Mon permis probatoire commence avec :', ['*6 points', '8 points', '12 points'], ctx='Je viens d’obtenir mon premier permis.')
Q(c, 'Quelle démarche ?', 'Où les trouver ?', ['*Sur le site officiel « Mes points permis »', 'Au téléphone, avec l’ancien service Télépoints', 'Dans le courrier envoyé chaque année'], ctx='Je veux connaître mon solde de points.')
Q(c, 'Jeune conducteur, tu as bu un verre de vin. Tu peux conduire ?', 'En permis probatoire, j’ai bu un verre de vin. Je peux conduire :', ['*non, un seul verre peut suffire à dépasser la limite', 'oui, un verre est toléré pour tout le monde', 'oui, si j’ai mangé avec'])
Q(c, 'En probatoire, tu as 6 points. Tu refuses la priorité à un piéton (6 points). Ton permis :', 'En probatoire, j’ai 6 points, et je refuse la priorité à un piéton. Mon permis :', ['*n’est plus valable', 'reste valable, avec 2 points', 'est suspendu pendant 6 mois'])
Q(c, 'Après une conduite accompagnée, la période probatoire dure :', None, ['*2 ans', '1 an', '3 ans'])
Q(c, 'En période probatoire :', None, ['*mon taux d’alcool maximal est 0,2 g/L', '*le disque « A » est obligatoire', 'je peux rouler à 130 sur autoroute'])
Q(c, 'Un stage de sensibilisation volontaire rend :', None, ['jusqu’à 2 points', '*jusqu’à 4 points', 'jusqu’à 6 points'])
# 21. Poste de conduite
c = 'poste-conduite'
Q(c, 'Quel réglage faire avant de partir ?', 'Dans quel ordre faire mes réglages ?', ['La ceinture, le siège, les rétroviseurs', 'Les rétroviseurs, la ceinture, le siège', '*Le siège, les rétroviseurs, la ceinture'], ctx='Je m’installe au volant.', exp='Le siège d’abord, puis les rétroviseurs, puis la ceinture : si tu bouges le siège après, tes rétroviseurs ne montrent plus la bonne zone.')
Q(c, 'Quel contrôle ?', 'Avant d’ouvrir, je regarde :', ['le rétroviseur intérieur', 'devant moi, puis j’ouvre doucement', '*le rétroviseur extérieur et l’angle mort'], ctx='Je veux sortir de la voiture, côté circulation.')
Q(c, 'L’appui-tête bien réglé, son haut se trouve :', None, ['au niveau de la nuque', '*au niveau du haut du crâne', 'au niveau des épaules'])
Q(c, 'Rétroviseur extérieur bien réglé, tu y vois :', 'Mon rétroviseur extérieur est bien réglé quand j’y vois :', ['*un petit bout de ma carrosserie', 'la moitié de ma carrosserie', 'surtout le ciel'])
Q(c, 'Avant de quitter une place de stationnement, tu dois :', 'Avant de quitter une place de stationnement, je dois :', ['*regarder le rétroviseur et l’angle mort', 'mettre le clignotant : il me donne la priorité', 'regarder seulement le rétroviseur du milieu'])
Q(c, 'Garé en pente, tu laisses :', 'En pente, quand je me gare, je serre le frein à main et je laisse :', ['le point mort', '*un rapport engagé'], exp='Un rapport engagé : si le frein lâche, il retient la voiture. La première en montée, la marche arrière en descente.')
Q(c, 'Le siège est bien réglé quand, pédale de gauche enfoncée à fond, ta jambe est :', 'Le siège est bien réglé quand, pédale de gauche enfoncée à fond, ma jambe est :', ['tendue', '*légèrement fléchie', 'pliée à angle droit'])
# 22. Passagers et chargement
c = 'securite-passagers'
Q(c, 'Tu risques :', 'Je risque :', ['rien : l’attacher n’est pas obligatoire', '*une amende de 35 €', 'une amende de 135 € et 3 points'], ctx='Mon chien se déplace dans la voiture et me gêne pour conduire.')
Q(c, 'Que vérifier ?', 'Que dois-je vérifier ?', ['*Qu’elles sont bien calées, sans gêner ma vue', 'Que les plus lourdes sont en haut', 'Qu’elles dépassent au-dessus des sièges'], ctx='Des valises sont empilées dans le coffre.', exp='Bien calées, et sans gêner ta vue. Les plus lourdes vont en bas, contre les sièges. Garde aussi tes feux et ta plaque bien dégagés.')
Q(c, 'Ton passager de 15 ans n’a pas mis sa ceinture. Qui est sanctionné ?', 'Mon passager de 15 ans n’a pas mis sa ceinture. Qui paie l’amende ?', ['Lui', '*Moi, qui conduis', 'Personne, avant 18 ans'], exp='Toi, qui conduis : pour un passager de moins de 18 ans, c’est toi qui paies les 135 €, sans perte de points.')
Q(c, 'La ceinture est obligatoire :', None, ['à l’avant seulement', '*à toutes les places', 'à l’arrière, sur autoroute seulement'])
Q(c, 'Sur la plage arrière, le plus sûr est de poser :', 'Sur la plage arrière, je peux poser :', ['des objets légers', '*rien', 'un sac, s’il est bien calé'])
# 23. Entretien
c = 'entretien'
Q(c, 'Quel réflexe ?', 'Que dois-je faire ?', ['*M’arrêter dès que possible, moteur coupé', 'Rouler doucement jusqu’au garage', 'Remettre de l’huile à la prochaine station'], ctx='Le voyant rouge de pression d’huile s’allume.')
Q(c, 'Que fais-tu ?', 'Que dois-je faire ?', ['*Contrôler sa pression avant de rouler', 'Rouler un peu : il va regonfler en chauffant', 'Attendre le prochain contrôle technique'], ctx='Un de mes pneus semble dégonflé.')
Q(c, 'Le voyant rouge de température du moteur s’allume en roulant. Tu :', 'Le voyant rouge de température du moteur s’allume. Je :', ['continue doucement jusqu’au garage', '*m’arrête dès que possible, en sécurité', 'coupe la climatisation, et je continue'])
Q(c, 'La pression des pneus se contrôle :', None, ['*pneus froids, avant de rouler', 'pneus chauds, après un long trajet', 'quand on veut : cela ne change rien'], exp='Pneus froids, avant de rouler : on dit « à froid ». Un pneu chaud donne une mesure faussée.')
Q(c, 'Un voyant orange signale :', None, ['un danger : je m’arrête tout de suite', '*un défaut à faire vérifier'])
Q(c, 'L’ABS permet :', 'L’ABS me permet :', ['*de garder la direction en freinant fort', 'de m’arrêter beaucoup plus court', 'de ne jamais glisser dans un virage'])
# 24. Aides à la conduite
c = 'aides-conduite'
Q(c, 'Dois-tu encore surveiller la route ?', 'Dois-je encore surveiller la route ?', ['*Oui, en permanence', 'Non, il garde les distances', 'Seulement en ville'], ctx='Le régulateur adaptatif est activé.')
Q(c, 'Peux-tu changer de voie sans regarder ?', 'Je peux changer de voie sans tourner la tête :', ['oui, la voie est libre', 'oui, si je regarde le rétroviseur', '*non'], ctx='Le voyant d’angle mort reste éteint.')
Q(c, 'Le régulateur adaptatif est activé. Tu peux prendre ton téléphone en main ?', 'Le régulateur adaptatif est activé. Je peux prendre mon téléphone en main :', ['oui, sur autoroute', '*non'])
Q(c, 'Le limiteur de vitesse :', None, ['*m’empêche de dépasser la vitesse choisie', 'garde une vitesse constante', 'freine si la voiture de devant ralentit'])
Q(c, 'Le régulateur adaptatif gère :', None, ['*la vitesse et la distance', 'la vitesse seulement', 'la vitesse et les changements de voie'])
Q(c, 'Par fort brouillard, les aides à la conduite :', None, ['fonctionnent aussi bien', '*peuvent être moins fiables', 'voient mieux que moi'])
Q(c, 'Pour le code de la route, qui répond d’un accident avec une aide activée ?', None, ['le constructeur', '*le conducteur', 'personne'])
# 25. Premiers secours
c = 'premiers-secours'
Q(c, 'Quelle est la première priorité ?', 'Que dois-je faire en premier ?', ['Sortir les victimes de leur voiture', '*Protéger, sans me mettre en danger', 'Alerter, avant de sécuriser les lieux'], ctx='J’arrive sur les lieux d’un accident.')
Q(c, 'Quel numéro d’urgence européen peux-tu appeler ?', 'Quel numéro fonctionne dans toute l’Union européenne ?', ['*112', '15', '18'], ctx='Il y a une personne blessée.')
Q(c, 'Un motard blessé est allongé sur la route, casque sur la tête. Tu :', 'Un motard blessé est allongé sur la route, casque sur la tête. Je :', ['retire son casque pour qu’il respire', '*laisse le casque en place', 'le relève pour le mettre à l’abri'])
Q(c, 'Dans quel ordre agir sur un accident ?', None, ['Alerter, protéger, secourir', '*Protéger, alerter, secourir', 'Secourir, alerter, protéger'])
Q(c, 'Tu appelles les secours. Que donnes-tu en premier ?', 'J’appelle les secours. Je donne en premier :', ['*le lieu exact', 'mon nom et mon adresse', 'le nombre de voitures'])
Q(c, 'Une victime saigne beaucoup. Tu :', 'Une victime saigne beaucoup. Je :', ['*appuie fort sur la plaie', 'nettoie la plaie avec de l’eau', 'lui donne à boire'])
Q(c, 'Une victime inconsciente qui respire est placée :', None, ['sur le dos, jambes levées', '*sur le côté, sur le sol', 'assise, contre la voiture'])
# 26. Papiers et assurance
c = 'papiers-assurance'
Q(c, 'Que faut-il pouvoir justifier ?', 'Mon assurance est vérifiée :', ['avec la vignette verte du pare-brise', 'avec un papier que je dois montrer', '*dans un fichier, grâce à ma plaque'], ctx='La police contrôle ma voiture.', exp='Dans un fichier national, grâce à ta plaque : plus besoin de carte verte ni de vignette sur le pare-brise. Mais ta voiture doit être assurée.')
Q(c, 'Quel outil peut aider à décrire les faits ?', 'Quel document remplir avec l’autre conducteur ?', ['Une déclaration de cession', '*Un constat amiable', 'Un certificat de situation'], ctx='Un accrochage, sans blessé, vient de se produire.')
Q(c, 'Après un accrochage, tu dois envoyer ton constat à ton assureur sous :', 'Après un accrochage, j’envoie le constat à mon assureur sous :', ['*5 jours ouvrés', '15 jours', '1 mois'])
Q(c, 'L’assurance minimale obligatoire couvre :', None, ['mes propres dommages', '*les dommages causés aux autres', 'tous les dommages, des deux côtés'])
Q(c, 'Le premier contrôle technique d’une voiture neuve a lieu :', None, ['le jour de ses 2 ans', '*dans les 6 mois avant ses 4 ans', 'dans les 6 mois après ses 4 ans'])
Q(c, 'Tu achètes une voiture de 3 ans. Son premier contrôle technique a lieu :', 'J’achète une voiture de 3 ans. Son premier contrôle technique a lieu :', ['*avant ses 4 ans', '4 ans après mon achat', 'le jour de mon achat'])
Q(c, 'Peut-on modifier un constat après l’avoir signé ?', 'Je peux modifier le constat après l’avoir signé :', ['oui, avant de l’envoyer', '*non'])
# 27. Infractions
c = 'infractions'
Q(c, 'Peux-tu le franchir si personne ne vient ?', 'Je peux le franchir :', ['oui, si je vois loin des deux côtés', 'oui, après un arrêt complet', '*non'], ctx='Le feu est rouge, et la route est vide.')
Q(c, 'Que représente-t-elle ?', 'Que signifie ce chiffre ?', ['La vitesse conseillée', '*La vitesse à ne pas dépasser', 'La vitesse à atteindre'], ctx='Un panneau indique une limitation de vitesse.', exp='La vitesse à ne pas dépasser : tu peux rouler moins vite, et parfois tu le dois.')
Q(c, 'Tu grilles un stop. Combien de points perds-tu ?', 'Je passe un stop sans m’arrêter. Je perds :', ['2 points', '*4 points', '6 points'])
Q(c, 'Tu commets trois infractions en même temps. Tu perds au maximum :', 'Je commets trois infractions en même temps. Je perds au maximum :')
Q(c, 'Ne pas boucler sa ceinture retire :', None, ['1 point', '*3 points', '2 points'])
N(c, 'i27-5', 'En permis probatoire, le contrôle montre 0,3 g/L d’alcool dans mon sang. Je risque :', ['rien : c’est moins de 0,5', '*135 € et 6 points', '135 € et 3 points'], '135 € et 6 points : en permis probatoire, la limite est de 0,2 g/L. La sanction est la même qu’à 0,5 pour les autres.')
N(c, 'i27-6', 'L’alcool au volant devient un délit à partir de :', ['0,5 g/L', '*0,8 g/L', '1,2 g/L'], '0,8 g/L de sang, soit 0,4 mg/L d’air expiré : tribunal, 6 points, et ton permis peut être suspendu ou annulé.')
N(c, 'i27-7', 'Mon permis est suspendu. Cela veut dire :', ['*que je le retrouve après un certain temps', 'que je dois repasser le code et la conduite', 'que je peux conduire pour aller travailler'], 'Que tu le retrouves après un certain temps : la suspension est temporaire. L’annulation, elle, t’oblige à repasser le permis.')
N(c, 'i27-8', 'Rouler à 50 km/h ou plus au-dessus de la limite, c’est :', ['une amende de 135 €', 'une perte de 4 points', '*un délit, jugé au tribunal'], 'Un délit, depuis fin 2025 : 6 points, et jusqu’à 3 mois de prison et 3 750 € d’amende.')
# 28. Écoconduite
c = 'ecoconduite'
Q(c, 'Quel geste réduit consommation et risque ?', 'Pour consommer moins, je :', ['garde ma vitesse, puis je freine', '*lâche l’accélérateur tôt', 'passe au point mort et me laisse rouler'], ctx='Un feu est rouge, au loin.')
Q(c, 'Quel bénéfice d’une bonne pression ?', 'Des pneus bien gonflés :', ['tiennent moins bien la route', 's’usent plus vite', '*font consommer moins et freinent mieux'], ctx='Je vérifie la pression de mes pneus.')
Q(c, 'Sur autoroute, rouler un peu moins vite :', 'Sur autoroute, rouler à 110 au lieu de 130 :', ['ne change presque rien', '*fait consommer nettement moins', 'fait consommer plus : le trajet dure plus longtemps'])
Q(c, 'La climatisation :', None, ['ne change rien à la consommation', '*fait consommer plus', 'consomme seulement au démarrage'])
Q(c, 'Pour une conduite économe, on passe les rapports :', 'Pour consommer moins, je passe le rapport supérieur :', ['*tôt', 'quand le moteur fait du bruit', 'le plus tard possible'])
Q(c, 'Un coffre de toit vide laissé en place :', None, ['n’a aucun effet', '*augmente la consommation', 'aide la voiture à tenir la route'])
Q(c, 'Tu es garé et tu attends quelqu’un. Ton moteur :', 'Ma voiture est garée, et j’attends quelqu’un. Le moteur :', ['peut tourner, pour garder le chauffage', '*doit être coupé', 'doit être coupé après 10 minutes'], exp='Il doit être coupé dès que la voiture est garée : c’est obligatoire, sinon 135 € d’amende.')
# 29. Véhicules propres
c = 'vehicules-propres'
Q(c, 'Que dois-tu vérifier ?', 'Que dois-je vérifier ?', ['Que j’ai payé le péage', 'Que ma voiture a moins de 10 ans', '*Que ma vignette Crit’Air est autorisée ici'], ctx='J’arrive devant ce panneau : l’entrée d’une ZFE, une zone à faibles émissions.')
Q(c, 'Que dois-tu anticiper ?', 'Que dois-je prévoir ?', ['Rien : la recharge de la nuit suffit toujours', 'Un câble de secours seulement', '*Où recharger pendant le trajet'], ctx='Je prépare un long trajet en voiture électrique.')
Q(c, 'Une voiture électrique a une vignette Crit’Air :', None, ['*0', '1', '2'])
Q(c, 'Pour circuler dans une ZFE, il faut :', None, ['*une vignette Crit’Air autorisée', 'un badge de péage', 'une voiture électrique'])
Q(c, 'Le freinage régénératif :', None, ['*recharge la batterie en ralentissant', 'recharge la batterie en accélérant', 'use les freins plus vite'])
Q(c, 'À basse vitesse, une voiture électrique est :', None, ['aussi bruyante qu’une autre', '*presque silencieuse', 'plus bruyante qu’une autre'])
Q(c, 'L’autonomie d’une électrique diminue :', 'L’autonomie d’une voiture électrique diminue :', ['*par temps froid et à vitesse élevée', 'surtout en ville, à petite vitesse', 'seulement quand elle est vieille'])
# 30. Changer de direction et de voie
c = 'changer-direction-voie'
Q(c, 'Quelle séquence ?', 'Dans quel ordre ?', ['Clignotant, rétros, puis je me décale', 'Rétros, clignotant, puis je me décale', '*Rétros, clignotant, angle mort, puis je me décale'], ctx='Je veux changer de voie sur une avenue.')
Q(c, 'Quel usager faut-il particulièrement vérifier ?', 'Qui peut être caché dans mon angle mort ?', ['*Un cycliste, à ma droite', 'La voiture juste derrière moi', 'La voiture qui arrive en face'], ctx='Je vais tourner à droite à un carrefour.')
Q(c, 'Mon clignotant est allumé. Les autres usagers doivent me laisser passer :', None, ['oui, ils ont vu mon clignotant', '*non'])
Q(c, 'Pour changer de file, c’est-à-dire de voie, je dois :', None, ['me décaler vite, pour moins gêner', '*me décaler doucement', '*garder mes distances devant et derrière'], exp='Deux bonnes réponses : te décaler doucement, on dit aussi te déporter, et garder tes distances devant et derrière. Te décaler d’un coup surprend les autres.')
Q(c, 'Je mets mon clignotant :', None, ['au moment de tourner le volant', '*avant de ralentir et de me placer', 'seulement si quelqu’un me suit'])
Q(c, 'Je tourne à droite. Un cycliste continue tout droit à ma droite :', None, ['je passe avant lui : je suis devant', '*je le laisse passer'])
# 31. Se placer sur la chaussée
c = 'placement-chaussee'
Q(c, 'Quelle position habituelle ?', 'Où dois-je me placer ?', ['Sur la voie de gauche, si je roule assez vite', '*Sur la voie la plus à droite', 'Sur la voie du milieu, plus tranquille'], ctx='Je roule sur une route à plusieurs voies, sans dépasser personne.')
Q(c, 'Que fais-tu ?', 'Que dois-je faire ?', ['M’arrêter au bout, et attendre une place', '*Adapter ma vitesse, et trouver un espace libre', 'Entrer : ils me laisseront la place'], ctx='J’arrive au bout d’une voie d’insertion.')
Q(c, 'Ta voie se termine et l’autre voie est chargée. Tu :', 'Ma voie se termine, et l’autre voie est chargée. Je :', ['passe : c’est chacun son tour', '*cède le passage à ceux qui y roulent', 'accélère, pour entrer devant eux'])
Q(c, 'La voie de droite est réservée aux bus et elle est vide. Je peux l’emprunter :', None, ['oui, tant qu’elle est vide', '*non, elle est réservée', 'oui, pour doubler une file'])
# 32. Intersections complexes
c = 'intersections-complexes'
Q(c, 'Que fais-tu ?', 'Qui passe en premier ?', ['*Elle', 'Moi, si mon clignotant est allumé', 'Moi, si j’arrive avant elle'], ctx='Je tourne à gauche, et une voiture arrive en face, tout droit.', exp='Elle : elle va tout droit, et toi, tu coupes sa route.')
Q(c, 'Quel réflexe ?', 'Que dois-je faire ?', ['Passer : il vient de ma gauche', 'Avancer jusqu’aux rails, pour mieux voir', '*Le laisser passer, en restant avant les rails'], ctx='Un tramway approche du carrefour.')
P(c, 6, 'Mon feu est vert, mais un tramway traverse encore le carrefour. Je :', ['m’engage : j’ai le vert', '*attends qu’il ait fini de passer', 'avance jusque sur les rails'], id='ic32-8', exp='Tu attends qu’il ait fini de passer, même au vert : il ne peut pas t’éviter. Et tu ne t’arrêtes jamais sur ses rails.',
  acteurs=[dict(type='tram', S=22, x=16, vx=-8), dict(type='feu', S=15.4, x=5.2, etat='vert')])
Q(c, 'Un camion garé masque la rue à droite. Pas de panneau. Je :', None, ['passe : aucun panneau ne m’arrête', '*ralentis et avance doucement, pour mieux voir', '*cède le passage à droite'])
Q(c, 'La voiture d’en face tourne aussi à gauche. Je :', 'La voiture d’en face tourne aussi à gauche, et rien n’est peint au sol. Je :', ['*la croise d’abord, puis je tourne derrière elle', 'tourne devant elle, le plus tôt possible', 'attends toujours qu’elle parte'], exp='Tu la croises d’abord, puis tu tournes derrière elle. S’il y a des marquages au sol, c’est eux que tu suis.')
# 33. Anticiper
c = 'anticiper-dangers'
Q(c, 'Quel danger ?', 'Quel danger dois-je prévoir ?', ['Le camion peut démarrer d’un coup', '*Un piéton peut être caché derrière', 'Le passage est peut-être fermé'], ctx='Un camion garé cache un passage piéton.')
Q(c, 'Quelle conduite ?', 'Que dois-je faire ?', ['Me placer au milieu pour mieux voir', 'Freiner dans le virage', '*Ralentir avant le virage'], ctx='J’approche d’un virage dont je ne vois pas la sortie.')
Q(c, 'Un ballon traverse la chaussée. Je m’attends à :', None, ['voir le ballon revenir', '*voir un enfant surgir'])
Q(c, 'Un camion est garé au bord de la rue. Je :', None, ['*ralentis, le pied près du frein', 'klaxonne, et je garde ma vitesse', 'serre le camion, pour laisser la place en face'])
Q(c, 'En roulant, je regarde surtout :', None, ['la voiture juste devant moi', '*loin devant, les côtés et mes rétros', 'les panneaux et mon compteur'])
Q(c, 'Je roule à hauteur d’une voiture, dans son angle mort. Je :', None, ['reste à sa hauteur : elle m’a vu passer', '*ralentis, ou je la dépasse franchement'])
Q(c, 'La voiture devant moi freine fort sans raison visible. Je pense d’abord :', None, ['qu’elle fait une erreur', '*qu’il y a un danger que je ne vois pas', 'qu’elle cherche une place'])
# 34. Contrôles du véhicule
c = 'controles-vehicule'
Q(c, 'Que contrôles-tu ?', 'Que dois-je contrôler ?', ['*L’usure, les coupures, la pression', 'La pression, une fois par an', 'L’usure seulement, à l’œil'], ctx='Avant un long trajet, je regarde mes pneus.')
Q(c, 'Quand effectuer une vérification ?', 'Quand le contrôler ?', ['Moteur chaud, juste après avoir roulé', '*Moteur froid', 'Moteur allumé, pour qu’il circule'], ctx='Le niveau de liquide de refroidissement semble bas.')
Q(c, 'Avant de partir, je vérifie que fonctionnent :', None, ['*les feux et les clignotants', '*les feux stop', 'la climatisation'])
Q(c, 'Je contrôle la pression des pneus de préférence :', None, ['*pneus froids, avant de rouler', 'pneus chauds, après un long trajet', 'en roulant, avec le voyant'], exp='Pneus froids, avant de rouler : on dit « à froid ». En roulant, un pneu chauffe et donne une fausse mesure. La bonne pression est sur l’étiquette de la portière.')
Q(c, 'Un pneu présente une coupure sur le flanc. Je :', None, ['roule doucement jusqu’au contrôle technique', '*le fais remplacer', 'le gonfle un peu plus'])
Q(c, 'Un voyant rouge s’allume en roulant. Je :', None, ['continue doucement jusqu’au garage', '*m’arrête dès que possible, en sécurité'])
Q(c, 'Mes essuie-glaces laissent des traces sur le pare-brise. Je :', None, ['*change les balais', 'ajoute du lave-glace', 'attends la prochaine révision'])
Q(c, 'Le moteur est chaud. Je peux ouvrir le bouchon du liquide de refroidissement :', None, ['oui, avec un chiffon', '*non'])
Q(c, 'Un voyant orange s’allume. Je :', None, ['*fais vérifier le véhicule rapidement', 'attends la prochaine révision', 'm’arrête aussitôt, là où je suis'])
# 35. Démarches
c = 'demarches-conducteur'
Q(c, 'Quelle démarche importante ?', 'Que dois-je faire en premier ?', ['Payer, puis demander les papiers', 'Changer les plaques', '*Vérifier la voiture et ses documents'], ctx='Je veux acheter une voiture d’occasion.', exp='Vérifie la voiture et ses documents avant de payer. Après l’achat, mets la carte grise à ton nom : tu as un mois.')
Q(c, 'Que vérifies-tu ?', 'Que dois-je vérifier ?', ['*Que son contrôle technique est valable', 'Que la vignette d’assurance est collée', 'Que la carte grise a moins de 4 ans'], ctx='Je prends la route avec une voiture de plus de 4 ans.')
Q(c, 'Le premier contrôle technique d’une voiture a lieu :', None, ['*dans les 6 mois avant ses 4 ans', 'dans les 6 mois après ses 4 ans', 'le jour de ses 2 ans'])
Q(c, 'Après une vente, je déclare la cession dans un délai de :', None, ['*15 jours', '1 mois', '3 mois'])
Q(c, 'J’achète une voiture d’occasion. Pour l’immatriculer à mon nom, j’ai :', None, ['*1 mois', '3 mois', '1 an'])
Q(c, 'Je déménage. Ma carte grise :', None, ['*doit être mise à jour avec ma nouvelle adresse', 'reste valable jusqu’à la vente', 'est mise à jour par la mairie'])

# ---------- mises en scène : au moment de la question, l'usager dont on parle est à l'écran
# ce que la réponse dit, la route le montre : le virage tourne vraiment (relevé par les experts de l'interface)
S('depassement', 1, virage=1.8)
S('anticiper-dangers', 2, virage=2.2)
S('priorites', 2, acteurs=[dict(type='voiture', S=27.75, x=16, vx=-12)])
S('autoroute', 11, camera='fixe', kmh=80, cadre=dict(oeil=[-20, 0.6, 15], vise=[19, 1.6, 0], fov=43, large=44, suit=True), acteurs=[dict(type='voiture', S=44, x=1.75, kmh=80)], apres=dict(action='distance', kmh=62, acc=1.6, duree=8))
S('priorites', 8, camera='fixe', cadre=dict(oeil=[3.5, -3.4, 8.6], vise=[21.5, 3.9, 0], fov=44, large=46), acteurs=[dict(type='velo', S=21.75, x=13.2, vx=-4)])
S('nuit-eclairage', 10, acteurs=[dict(type='voiture', S=62, x=-1.75, kmh=-34, phares='route')])
S('premiers-secours', 5, camera='fixe', cadre=dict(oeil=[-38.5, 0.5, 2.3], vise=[-9, 2.7, 0.4], fov=36, large=38), aides=None,
  fin=dict(cadre=dict(oeil=[-45, -2.4, 7.6], vise=[-13, 2.7, 0], fov=40, large=42), aides=[dict(type='zone', long=26.5, large=1.8, couleur='orange', S=-15.4, x=2.6, opacite=0.45, texte=['30 m', 'au moins'], etiquette=-0.55)]))
S('anticiper-dangers', 4, camera='poursuite', acteurs=[dict(type='camion', S=21, x=4.4)])
# la règle dessinée à la fin de la correction : l'écart à laisser, à côté du cycliste
COTE = dict(oeil=[-9.5, -1.4, 6.0], vise=[5, 1.5, 0.3], fov=44, large=46)
def ecart(env, x_velo, large, voie, texte): return dict(camera='fixe', cadre=COTE, env=env, kmh=0, voie=voie, acteurs=[dict(type='velo', S=1.4, x=x_velo)], aides=[dict(type='zone', long=8, large=large, couleur='orange', acteur=0, dx=-(0.4 + large / 2), dz=2.4, opacite=0.5, texte=texte, etiquette=1)])
S('depassement', 2, fin=ecart('route', 2.9, 1.5, 0.05, ['1,50 m', 'hors agglomération']))
S('depassement', 7, fin=ecart('ville', 2.9, 1.0, 0.55, ['1 m', 'en agglomération']))
S('cyclistes-edpm', 3, fin=ecart('route', 2.9, 1.5, 0.05, ['1,50 m', 'hors agglomération']))
S('cyclistes-edpm', 6, fin=ecart('ville', 2.9, 1.0, 0.55, ['1 m', 'en agglomération']))

# ---------- une explication commence par la réponse, avec ses mots (Enzo : « la correction ne reprend pas les mots de la réponse »)
E('panneaux', 'Ici, je peux m’arrêter quelques instants pour déposer un passager.', 'Oui : une seule barre, c’est le stationnement qui est interdit. Tu peux t’arrêter un instant pour déposer quelqu’un, en restant au volant ou juste à côté.')
E('panneaux', 'Si personne n’arrive, je peux passer sans marquer l’arrêt.', 'Non : au stop, l’arrêt est obligatoire dans tous les cas, même si la voie est libre.')
E('priorites', 'La voiture de droite :', 'Elle doit te céder le passage : losange jaune, tu es sur une route prioritaire. Les voitures des routes qui la croisent te laissent passer, même celles de droite.')
E('distances', 'La distance avec la voiture de devant est :', 'Insuffisante : à 80 km/h, deux secondes représentent environ 44 m. Ici, à peine 20 m, c’est beaucoup trop près.')
E('carrefours-feux', 'Au feu rouge, je peux m’arrêter dans le sas vélo, s’il est vide.', 'Non : le sas vélo est réservé aux cyclistes. Une voiture s’arrête à la première ligne, avant la case avec le vélo peint.')
E('marquages', 'Une ligne jaune en pointillés longe le trottoir. Je peux :', 'T’arrêter un instant : en pointillés, l’arrêt est permis, le stationnement interdit. Continue, la ligne jaune interdit les deux.')
E('poids-lourds-2rm', 'Si je ne vois pas le chauffeur dans son rétroviseur :', 'Il ne te voit pas : tu es dans son angle mort. Pour qu’il te voie, tu dois voir son visage dans son rétroviseur.')
E('intemperies', 'Que dois-je faire ?', 'Augmenter ta distance de sécurité : sous la pluie, ta distance d’arrêt est environ une fois et demie plus longue que sur sol sec.', ctx='Une forte pluie rend la route glissante.')
E('intemperies', 'Visibilité inférieure à 50 m. Je roule à 70 km/h :', 'Tu dois descendre à 50 km/h : quand la visibilité tombe sous 50 m, c’est le maximum partout, même sur autoroute.')
E('intemperies', 'La voiture semble flotter sur l’eau. Je :', 'Lâche doucement l’accélérateur et tiens le volant droit, sans freiner. C’est l’aquaplaning : tes roues ne touchent plus la route.')
E('intemperies', 'Sous la pluie, ma distance d’arrêt est environ :', '1,5 fois plus longue : à 50 km/h, environ 38 m au lieu de 25 sur sol sec.')
E('ecoconduite', 'Sur autoroute, rouler à 110 au lieu de 130 :', 'Tu consommes nettement moins : à 110 au lieu de 130, environ 20 % de carburant économisé. La consommation grimpe vite avec la vitesse.')
E('anticiper-dangers', 'La voiture devant moi freine fort sans raison visible. Je pense d’abord :', 'Ralentis aussi, et cherche la cause : un piéton, un animal ou un obstacle peut être caché.')
E('anticiper-dangers', 'Un ballon traverse la chaussée. Je m’attends à :', 'Voir un enfant surgir : le ballon est un indice, il peut courir derrière sans regarder. Ralentis et prépare-toi à t’arrêter.')
E('marquages', 'Une ligne mixte : continue de mon côté, discontinue de l’autre. Je peux dépasser :', 'Non : regarde la ligne de ton côté. Elle est continue, tu ne la franchis pas.')
E('depassement', 'Ce panneau interdit de dépasser :', 'Tous, sauf les deux-roues : ni voiture, ni camion, ni bus, ni tracteur. Tu peux dépasser un vélo, une moto ou un scooter.')
E('entretien', 'Que dois-je faire ?', 'T’arrêter dès que possible et couper le moteur : c’est la pression d’huile. Sans huile, le moteur peut casser.', ctx='Le voyant rouge de pression d’huile s’allume.')
E('vehicules-propres', 'Que dois-je vérifier ?', 'Que ta vignette est autorisée ici : chaque ville a ses règles pour sa ZFE.')
# le cycliste est bien dans l'angle mort : derrière, à droite (Mehdi)
S('cyclistes-edpm', 4, camera='fixe', cadre=dict(oeil=[-13.5, -2.6, 7.4], vise=[7, 2.4, 0.2], fov=44, large=46, suit=True), kmh=14, carrefour=dict(S=30), acteurs=[dict(type='velo', S=-3.4, x=3.6, kmh=14)], apres=dict(action='ralentir', kmh=3, acc=2.2, feux=dict(clignotant='d'), acteurs=[[0, 20, 0]], duree=6),
  fin=dict(camera='fixe', cadre=dict(oeil=[-13.5, -2.6, 7.4], vise=[7, 2.4, 0.2], fov=44, large=46), env='ville', kmh=0, carrefour=dict(S=30), ego=dict(clignotant='d'), acteurs=[dict(type='velo', S=-2.6, x=3.6)], aides=[dict(type='zone', long=5.2, large=1.9, couleur='rouge', ego=True, dx=2.05, dz=-2.6, opacite=0.42, texte=['Angle mort', 'à droite'], etiquette=1)]))
# les deux distances, dessinées sur la route (Oksana : « à peine 20 m », et la voiture paraît loin)
S('distances', 3, fin=dict(camera='fixe', cadre=dict(oeil=[-19, -8.5, 27], vise=[22, 0.4, 0], fov=46, large=48), env='route', kmh=0, acteurs=[dict(type='voiture', S=24.3, x=1.75, couleur=3028032)],
  aides=[dict(type='zone', long=44, large=1.1, ego=True, dx=-2.7, dz=24.15, couleur='vert', opacite=0.55, texte=['44 m', 'il faut au moins ça'], etiquette=1), dict(type='zone', long=20, large=1.7, ego=True, dx=0, dz=12.15, couleur='rouge', opacite=0.5, texte=['20 m', 'trop près'], etiquette=0)]))
E('infractions', 'Je commets trois infractions en même temps. Je perds au maximum :', '8 points au maximum, même si tu commets plusieurs infractions en même temps. Une exception : alcool et drogue ensemble, 9 points.')
E('infractions', 'Une amende de 4e classe coûte, en forfaitaire :', '135 € pour une amende de 4e classe. Elle baisse à 90 € si tu paies dans les 15 jours, et monte à 375 € après 45 jours. En ligne, tu as 15 jours de plus chaque fois.')
S('vehicules-prioritaires', 1, bruit='sirene')
S('vehicules-prioritaires', 3, bruit='sirene')
E('ecoconduite', 'Des pneus bien gonflés :', 'Des pneus bien gonflés font consommer moins et freinent mieux. Sous-gonflés, ils s’usent vite, et la voiture consomme plus.')

# la rue où l'on veut tourner à gauche se voit pendant la question, pas seulement à la correction (Laurent, réunion n° 2)
GAUCHE_VUE = dict(camera='fixe', cadre=dict(oeil=[-14, -4.6, 13.5], vise=[10, 0.8, 0], fov=46, large=50), carrefour=dict(S=13), acteurs=[dict(type='voiture', S=30, x=-1.75, kmh=-35, couleur=10134447)])
S('changer-direction-voie', 8, apres=dict(action='arret', S=8.8, acc=1.4, duree=7), **GAUCHE_VUE)
S('intersections-complexes', 1, apres=dict(action='arret', S=9), **GAUCHE_VUE)
# ce qu'il faut voir est assez grand pour être vu avant de répondre (Théo, réunion n° 2)
S('intersections-complexes', 5, camera='fixe', cadre=GAUCHE_VUE['cadre'], carrefour=dict(S=13), acteurs=[dict(type='pieton', S=10.6, x=-7.4, kmh=3), dict(type='velo', S=25, x=-2.4, kmh=-14)], apres=dict(action='arret', S=8.8, acc=1.2, duree=7))
S('intersections-complexes', 9, camera='fixe', cadre=GAUCHE_VUE['cadre'], carrefour=dict(S=13), acteurs=[dict(type='voiture', S=22, x=-1.5, couleur=10134447)])
S('carrefours-feux', 5, camera='fixe', cadre=dict(oeil=[-9, -4.6, 11.5], vise=[14, 0.8, 0], fov=44, large=46), kmh=12, carrefour=dict(S=14, ligne='feu'), passage=20, acteurs=[dict(type='feu', S=9.5, x=5.2, etat='vert'), dict(type='pieton', S=20, x=2.4, vx=-1)], apres=dict(action='arret', S=9.8, acteurs=[[1, 0, -1.4]], repart=[4.4, 14], duree=8))
S('distances', 1, acteurs=[dict(type='enfant', S=37, x=5, vx=-1.5), dict(type='ballon', S=35, x=2.4, vx=-1.4)])
# le panneau 80 montrait la réponse : la question part maintenant de lui
Q('vitesses', 'Route à double sens sans séparateur, il pleut. Je roule au maximum à :', 'Cette route est limitée à 80. Il pleut : je roule au maximum à :')
