# Pare-Brise : la salle de code virtuelle

**En ligne : https://elisabhty.github.io/pare-brise/**

Une app iOS (Capacitor 8) de code de la route en 3D.

Dans cette version, **l'app est un moteur** et **le contenu est en JSON**. Tu ajoutes un cours, une série ou des questions en écrivant un fichier dans `content/`, sans toucher au code. Le build vérifie tout le contenu avant de fabriquer l'app.

Contenu fourni : les 10 thèmes officiels, **35 cours** (238 scènes) en **huit étapes**, chacun suivi de sa **pratique en 3D**, un **bilan** au bout de chaque étape, 193 questions, 35 séries, 14 défis 3D et un **examen blanc de 40 situations**.

Les cours 2 à 35 viennent du fichier « cours immersifs » (`gen/cours-immersifs-35.json`, intégré par `gen/integrer35.py`) : textes nettoyés des phrases répétées, indications de mise en scène gardées dans le champ `realisation_3d` du fichier source. Les cours 30 à 35 sont plus récents : leurs règles, délais et seuils ont été relus en novembre 2026 avec les retours des élèves testeurs (ci-dessous).

L'image suit la voix : chaque liste, série de chiffres ou groupe de panneaux apparaît (ou s'allume) au moment où la voix en parle (champ `sync`, calculé par `gen/synchro.py`), et les titres, listes, chiffres et fins se jouent dans un décor 3D qui montre le sujet (champ `decor`, posé par `gen/mise-en-scene.py` ; la caméra vise la bande libre sous la carte de texte). La vidéo illustre ce que dit la voix : des aides dessinées dans la 3D (`aides` : angles morts, distances de réaction et de freinage, faisceau des phares, capteurs, champ de vision, trajectoires, cibles, radar, passage à niveau, borne de recharge…, dans `engine/sim.js`) apparaissent avec la phrase (`p`) ou l'élément de liste (`item`) qui en parle ; quand la 3D ne sait pas montrer (vignettes Crit'Air, pictogrammes des médicaments, voyants, papiers, permis à points, constat…), une illustration se pose sous la carte (`illu`, dans `app/illu.js`). Ordre : `cd gen && python3 integrer35.py && python3 mise-en-scene.py && python3 synchro.py --ecrire`.

**Retours des élèves testeurs (novembre 2026).** Cinq élèves fictifs, chacun avec son profil (lycéenne en conduite accompagnée, futur livreur de 34 ans au permis neuf, élève piégée par les questions à plusieurs réponses, conducteur de 61 ans qui repasse le code après une annulation, élève qui apprend surtout à l'oral), ont suivi les 35 cours et leurs pratiques, écran par écran ; leurs rapports sont dans `gen/retours-eleves/`. Les corrections sont dans `gen/retours.py`, appliquées par le même pipeline : textes, cartes, fiches mémo et décors par `mise-en-scene.py`, pratiques par `pratique.py` (une question de la banque corrigée l'est aussi dans `content/questions`, les séries suivent). Le pipeline est rejouable : un remplacement déjà fait n'est pas refait. `mise-en-scene.py` signale un remplacement introuvable, et une scène dont le nombre de phrases change alors que des aides, étiquettes ou gestes renvoient à une phrase. Ce qui a changé, en bref : une seule méthode partout pour tourner ou changer de voie (rétros, clignotant, angle mort, puis on y va si c'est libre) ; les mêmes chiffres d'un cours à l'autre (« ta vitesse sans le zéro × 3 » pour la réaction, × 1,5 sur la distance d'arrêt sous la pluie) ; le permis probatoire, l'agglomération, la chaussée, le délit, l'angle mort expliqués là où ils arrivent ; chaque question de pratique s'appuie sur une phrase du cours (ou disparaît), les doublons sont remplacés, les explications disent la réponse et la raison ; « Plusieurs réponses possibles » s'affiche en pratique (à l'examen blanc, comme à l'examen depuis la banque de 2023 : « Une seule réponse » ou « Plusieurs réponses », sans dire combien) ; un train (et non plus un tramway) aux passages à niveau, une trottinette quand la question parle de trottinette, une moto quand elle parle de moto. La narration du cours 1 n'est pas modifiée (texte d'origine) : seules ses cartes et sa pratique l'ont été.

Règles vérifiées pour ces corrections (textes en vigueur en novembre 2026) : barème des excès de vitesse (aucun point sous 5 km/h depuis 2024, rétention du permis dès 40 km/h, délit dès 50 km/h depuis la loi 2025-622 et le décret 2025-1269) ; ceinture (3 points pour le conducteur non attaché, amende payée par le passager adulte, par le conducteur pour un mineur, sans points) ; alcool (0,5 à 0,8 g/L : 135 € et 6 points, délit au-delà ; 0,2 g/L en probatoire et en conduite accompagnée) ; probatoire (3 ans, 2 après la conduite accompagnée, stage obligatoire dès 3 points perdus d'un coup), récupération des points (6 mois, 2 ou 3 ans), plafond de 8 points ; chevauchement d'une ligne continue pour dépasser un vélo ou un EDPM ; dépassement par la droite d'un véhicule qui tourne à gauche ; croisement en montagne ; inter-files (décret 2025-33, autoroutes et voies à chaussées séparées, entre les deux voies de gauche) ; loi montagne (pneus marqués 3PMSF ou chaînes et chaussettes du 1er novembre au 31 mars) ; ambulances privées (facilités de passage, pas de priorité) ; corridor de sécurité ; ZFE toujours en vigueur (règles locales).

**Deuxième passage.** Les mêmes élèves ont relu les cours corrigés (rapports dans `gen/retours-eleves/deuxieme-passage/`) : sur 370 problèmes du premier passage, 284 étaient réglés, 74 en partie et 7 pas réglés (plus 5 remarques sur la voix du cours 1, laissée à son autrice) ; les notes passent d'environ 3/5 à 4/5. Ils ont relevé 132 nouveaux problèmes. Presque tous les « en partie » venaient de la même cause : la voix avait été corrigée, mais pas la carte, l'image, la fiche ou la question de pratique. Le bloc « Deuxième passage » de `gen/retours.py` aligne tout sur la voix, coupe les sous-titres de plus de 25 mots (un test le vérifie), remet le cours 30 dans l'ordre des 4 étapes et montre des pompiers au lieu d'une ambulance au cours 14. Règles revérifiées : corridor de sécurité (R412-11-1 : ralentir, changer de voie si possible, sinon s'écarter), site « Mes points permis » (il a remplacé Télépoints), freinage jusqu'à 10 fois plus long sur verglas, feux de brouillard avant qui remplacent ou complètent les croisement (R416-7), moteur tournant à l'arrêt en stationnement interdit, papiers non présentés (11 €, 5 jours, sinon 135 €), montagne (même type : celui qui descend recule ; sinon le plus léger). Sept panneaux que la voix décrivait sont maintenant dessinés et montrés : passage à niveau sans barrières (A8), zone de rencontre (B52), aire piétonne (B54), entrée de ZFE (B56, d'après l'arrêté du 24 novembre 1967), double sens cyclable (C24a), et l'entrée et la sortie de zone de la loi montagne (B58 et B59, d'après l'arrêté du 23 juin 2021).

**Reformulation.** Six experts en pédagogie ont réécrit les cours 2 à 35 pour qu'ils soient immersifs : chaque écran part d'une situation (« Regarde… », « Devant toi… »), donne la règle, son pourquoi en une demi-phrase et le geste à faire ; une question est toujours suivie de sa réponse, les mots techniques sont expliqués dans la phrase où ils apparaissent, les négations doubles sont tournées à la forme positive, et chaque fin de cours donne « le piège de l'examen ». Ils suivaient une charte (élèves visés, mots fixés et mots retirés après les tests, formules verrouillées, ordre « rétros, clignotant, angle mort ») et chaque cours a passé un validateur avant intégration : aucune règle ni aucun chiffre ne change, chaque ligne de carte reprend les mots de la voix, aucune phrase de plus de 25 mots, les renvois de l'image tombent sur la bonne phrase. Les textes sont dans `gen/reformulation/*.json` (voix, cartes, fiche, 245 explications de pratique) et passent après toutes les autres corrections ; une retouche de pratique est reconnue à l'énoncé exact de sa question, dans l'ordre (deux « Que fais-tu ? » d'un même cours reçoivent chacune la leur). La voix passe de 9 939 à 12 437 mots, en phrases plus courtes (11,9 → 11,1 mots en moyenne). Pour le cours 1, Elisa a ensuite demandé de corriger sa voix : elle est gardée, et seules les phrases qui posaient un vrai problème reprennent la proposition de l'expert (avant et après dans `gen/reformulation/cours1-avant-apres.md`). Règles revérifiées à cette occasion : chevauchement d'une ligne continue pour dépasser un cycle, un EDPM ou un cyclomobile léger (R412-19) ; récupération des points en 3 ans si l'une des infractions est un délit ou une contravention de 4e ou 5e classe (L223-6) ; enfants de moins de 10 ans à l'avant si les places arrière sont déjà prises par des enfants de moins de 10 ans.

**Décisions d'Elisa** (après la reformulation) : le panneau de sortie de ville (EB20) est redessiné d'après le modèle officiel, fond blanc, listel noir et nom barré d'une diagonale rouge (il avait un bord rouge) ; le cours 1 lui donne un écran à part, avec l'entrée de ville, et abandonne la règle « barré sans bord rouge = fin », les panneaux de fin ayant leurs propres formes. Au cours 6, bras levé de l'agent : tout le monde s'arrête, et celui qui est déjà engagé dégage le carrefour prudemment (R411-28 ne prévoit pas l'exception du feu orange). Au cours 14, avec des pompiers derrière soi au feu rouge : se décaler, bouger un peu sans franchir le feu, jamais traverser le carrefour au rouge. Au cours 20, en probatoire, une infraction arrête les bonus mais le plafond déjà atteint est gardé (8 points après un an, par exemple), et les points perdus reviennent jusqu'à lui. Les mots de l'examen reviennent, toujours expliqués : « à froid » (pneus froids, cours 23 et 34) et « se déporter » (décaler sa voiture, cours 30). Dans les sous-titres et les explications, un terme officiel entre guillemets s'affiche en gras, d'un seul tenant, et un nombre ne se sépare plus de son unité (`fr`, dans `app/util.js`).

**Contrôle général de l'interface.** Un audit automatique rejoue les 35 cours en accéléré et mesure la page quatre fois par seconde (textes coupés ou hors écran, étiquettes qui se recouvrent, carte, illustration et sous-titre qui se chevauchent), puis passe les 327 situations de la pratique et les écrans de l'app. Ce qu'il a fait corriger : le titre du cours tient toujours en entier dans la barre du lecteur (il rétrécit au lieu de finir par « … »), deux étiquettes 3D voisines ne se recouvrent plus (la seconde passe sur un autre rang, dans `app/labels.js`) et celle dont la voix ne parle pas reste lisible, un sous-titre long réduit son texte pour rester sur trois lignes, et la fiche mémo affiche la règle puis ce qu'il faut retenir en dessous (les anciens tags de 10 px étaient devenus des phrases). Le lecteur gagne un sous-titre « karaoké » : le texte se remplit au rythme de la voix, et se fige avec la pause. Chaque cours a son **piège de l'examen** (champ `piege` : l'erreur classique, puis le bon réflexe, avec les mots du cours ; `PIEGES` dans `gen/retours.py`), en carte à retourner sur la fiche du cours, à la fin du cours et, chaque jour, dans la salle (« Le piège du jour », parmi les cours déjà vus ; `app/piege.js`). Micro-animations : réponse choisie, bonne ou mauvaise réponse, explication, onglet actif, bouton lecture, toutes coupées si l'appareil demande moins d'animations. L'audit a aussi révélé une course entre deux navigations (double toucher, téléphone lent) : la première reprenait la main après la seconde et ramenait sur le mauvais écran ; seule la dernière aboutit désormais, et le rideau se relève toujours (`show`, dans `app/nav.js`).

**Scènes 3D.** Les voitures ont une vraie silhouette : un profil de citadine (capot, pare-brise incliné, pavillon, hayon) extrudé sur la largeur, avec montants, rétroviseurs, calandre et plaques, pour les voitures qui roulent comme pour les voitures garées (aujourd'hui dans `engine/modeles.js`). La campagne n'est plus un aplat vert : parcelles (blé, colza, prairie, labour), haies, buissons, poteaux, bottes de paille ; le ciel a des nuages (bruit procédural dans le shader) ; les façades de la ville ont des fenêtres encadrées, des volets et des vitrines. Un décor de montagne (`relief: 'montagne'` : paroi rocheuse, glissière, vallée, sommets enneigés) sert aux écrans qui parlent de montagne, et une caméra `enfilade` montre enfin les deux chevrons et la voiture de devant. Surtout, l'action suit de nouveau la voix : depuis la reformulation, la voix durait plus longtemps que l'action dans une quinzaine de scènes (le cycliste était dépassé au bout d'une seconde, le véhicule du corridor de sécurité au bout de deux, les piétons de nuit avant que la voix parle du gilet). Chaque geste part maintenant sur la phrase qui en parle (bloc « L'action au rythme de la voix » de `gen/retours.py`). Au cours 30, les textes des étapes 2 et 3 étaient arrivés sur le mauvais écran (les experts avaient numéroté les écrans dans l'ordre final, après l'échange) : chaque étape a retrouvé son titre, sa voix et sa scène, et un test le vérifie.

**Refonte 3D (décembre 2026).** Toute la 3D a été reprise, dans un seul style : celui de Plot, un jouet bien fini (formes rondes, matières simples, un soleil chaud dans le dos, une ombre sous chaque chose). Rien n'est téléchargé : tout est modélisé par le code.

- `engine/modeles.js` : les modèles (voitures, bus, camions, vélos dont les jambes pédalent, passants, animaux, arbres, immeubles, ciel, sols). Une pièce = une seule géométrie, couleurs dans les sommets : peu d'appels de dessin.
- `engine/cockpit.js` : le poste de conduite. Le volant tourne, le compteur, les clignotants, les feux et les voyants vivent, et le rétroviseur montre vraiment ce qui se passe derrière (petite image, une fois sur trois).
- `engine/plot3d.js` : Plot en 3D, avec 7 gestes (`coucou joie pouce decu pense montre surprise`) et des humeurs.
- `engine/plateau.js` : la scène de Plot pour les questions de cours, les résultats et la série.
- `engine/monde.js` et `app/parcours3d.js` : la route des 35 étapes. L'accueil montre Plot dans son cabriolet, là où en est l'élève ; quand un cours est terminé, il roule jusqu'à la borne suivante. L'onglet Cours survole la même route : on la glisse, on touche une borne.
- `engine/campagne.js` : la départementale des leçons de panneaux. La voiture y roule sans s'arrêter (`rouler`, `caler`, `nomme` dans `engine.js`) : chaque panneau est planté au bord et arrive quand la voix le nomme (`sync`) ; la carte `app/cartepanneau.js` le garde en grand, avec son nom et ce que le conducteur doit faire.
- `engine/panneau3d.js` : un vrai panneau (tôle découpée à sa forme, bord plié, dos, rails, mât). La découpe et le dessin viennent de `app/signs.js` (modèles de l'annexe de l'arrêté du 24 novembre 1967) ; lettres et chiffres en tracés (`app/glyphes.js`, généré par `gen/glyphes.py`).
- `engine/qualite.js` : la résolution ne baisse que si ça rend l'image plus fluide. En économie d'énergie, l'iPhone plafonne à 30 images par seconde : l'image reste nette.
- Typographie : Barlow (OFL, `src/assets/polices`) pour les titres et les chiffres, la police de l'iPhone pour le texte, treize tailles (11 à 96 px) vérifiées par un test.
- `app/fete.js` : la page de la série (semaine, prochain palier, calendrier), et sa fête, une fois par jour.

**Aucun flash.** D'un écran, d'un décor ou d'une question à l'autre, la dernière image est gardée puis fondue dans la suivante (`Engine.xfade`) ; elle est prise avant que l'écran quitté ne range ses affaires (`app/nav.js`). Plus d'écran blanc numéroté, plus de flash rouge, plus de compte à rebours avant une pratique. Un mouvement chassé par un autre s'arrête (`nVoie`, `nTemps`, `nCam` dans `sim.js`) : avant, une voiture qui changeait de voie pouvait continuer de se décaler dans la situation suivante. Tous les décors se compilent au repos (`Engine.prepare`).

**L'image montre ce dont parle la question.** Les 180 situations 3D ont été relues une par une, à l'image. `gen/reperes.py`, à lancer en dernier (après `pratique.py` et `demonstrations.py`), pose ce qui manquait : bordure jaune (`jaune`), ligne mixte, flèches de rabattement, place réservée, barrières du passage à niveau (`pn`), voyant d'huile (`voyant`), clignotant du bus, route de montagne, voitures vraiment dans l'angle mort.

**Texte et mouvement.** L'app suit la taille de texte de l'iPhone jusqu'à 130 % (`texteSysteme`), le réglage « Réduire les animations » et « Augmenter le contraste ».

L'interface suit les codes d'iOS : police système (SF Pro sur iPhone, Inter en repli ailleurs), grands titres, listes groupées, boutons capsule et barre d'onglets flottante façon Liquid Glass.

## La mise en page « nue » (décembre 2026)

« Trop d'écriture, trop de cadres. » Vingt experts en interface, **simulés** (une IA joue chaque métier), ont regardé chaque écran, puis relu la version refaite : leurs fiches et ce qu'on en a tiré sont dans `gen/experts-interface/` (commencer par `decisions.md`). Sur les 16 écrans principaux : 2 793 mots affichés → 536, 416 cadres → 80. Les règles, gardées par `tests/nu.test.mjs` :

- **La 3D jusqu'au bord, un titre, un seul bouton plein.** Tout le reste est une ligne : un nom, et une seule chose à droite (`rang`, `ligne`, `pli`, `tete` dans `app/nu.js`).
- **Un cadre veut dire « ça flotte sur la 3D ».** Une page n'en a pas : des filets fins entre les lignes, pas de carte, pas d'ombre.
- **Une information n'est écrite qu'à un endroit.** Pas de sous-titre gris ; le détail se déplie au toucher.
- **Une explication** : une phrase, puis « Pourquoi ? » ; elle ne redit pas la bonne réponse, déjà écrite au-dessus (`sansRedite`, `app/exos.js`).
- **La suite se décide à un seul endroit** : `laSuite()` (`app/screens.js`) pour l'accueil, la route et la fiche.
- **Plot se tait**, sauf si quelque chose presse (`COURT`, `app/coach.js`), en huit mots au plus. Toucher Plot : une règle des cours déjà vus.
- **Le texte retiré de l'écran reste lu** par VoiceOver quand il sert (classe `.vo`), et la voix lit les questions (« Écouter »).
- **Sans 3D** : Plot en image, et une pratique devient la série de questions du même cours (`pb:sans3d`).

`src/nu.css` passe après `src/styles.css`, et `src/volant.css` après `src/nu.css` : c'est lui qui a le dernier mot. « Lecture facile » est tirée des trois.

## Une situation à la fois

Elisa, le 24 décembre 2026 : « C'est trop rapide pour chaque situation, on n'arrive pas à comprendre. » (La chaussée glissante restait 1,1 seconde à l'écran.)

- **Trois temps** (`src/app/rythme.js`) : l'image arrive et on la regarde (0,9 s) ; la voix explique ; puis elle se tait et l'image reste (1,7 à 3,2 s). Une situation dure au moins 6 secondes, vérifié par `tests/rythme.test.mjs`.
- **Un panneau par phrase.** La voix n'en énumère jamais deux d'un souffle : ce que dit le panneau, puis ce que tu fais. Une image change au début d'une phrase, jamais au milieu.
- **L'allure du temps** (`src/engine/allure.js`) : la 3D et l'heure de la leçon ralentissent ensemble. Pendant un silence, la scène passe à 0,3 : le panneau reste devant nous. Pendant une phrase, elle suit l'allure de la voix, lente ou rapide selon le téléphone : les scènes se règlent toujours en « durée d'écriture » (0,36 s par mot).
- **La voix** parle à 0,88 (`Voice.pose`) ; l'élève peut la mettre à 0,75× dans les outils, et la scène ralentit avec elle.
- **Au volant**, le monde passe à 0,4 pendant que Plot parle, et Plot finit toujours sa phrase (`conduite.js`). **En pratique**, la question attend que la situation soit dite.

## Virages, changements de voie, passages

Elisa, le 24 décembre 2026 : « Là quand il tourne c'est pas fluide et ça fonce dans le trottoir, vérifie qu'on n'a pas ça ailleurs. »

- **Un virage part d'où est la voiture** (`virage`, `quart`, `parcours` dans `src/engine/sim.js`) : elle ralentit (12 km/h à droite, 17 à gauche), puis suit une courbe calculée depuis sa place et son cap. Dans un script, `tourne` se donne au carrefour (`S`), pas avant.
- **On change de voie en avançant** (`decale`) : l'écart dépend de la distance parcourue, jamais du temps seul. À l'arrêt, une voiture ne glisse pas de côté.
- **Les autres véhicules** suivent les mêmes trajets lissés (`trajet`) et démarrent progressivement.
- **Un script appartient à son image** (`stage` dans `scenes.js`) : après un retour de 5 secondes, celui de l'image d'avant ne commande plus la voiture.
- **Une image ne coupe jamais une manœuvre** (`repos` dans `player.js`, `SIM.manoeuvre`) : si une voiture tourne ou dépasse encore quand la voix se tait, elle finit à vitesse normale (1,5 s de plus au maximum), puis le ralenti s'installe.
- **Le cadre ne bouge pas pour rien** : moins de 64 px d'écart, il reste ; sinon il glisse en 1,1 s. À la fin d'un écran, le dernier panneau reste. L'ancien texte s'efface sous le nouveau (`fantome`).
- **Tests** : `tests/fluide.test.mjs` (le virage se fait au carrefour, le volant revient peu à peu, le cadre ne bouge pas en fin d'écran). Ils lisent le code et les leçons ; le trajet réel des voitures se vérifie en jouant les écrans.

## Une leçon suit la voix

- **Chaque panneau nommé a sa scène** : le cycliste roule, le piéton traverse, le train passe. Les scènes sont écrites dans `gen/panel_lecons.py` (`decor`, puis `plans` : l'image change à la phrase dite) ; `python3 gen/panel.py` les pose dans `content/`, et peut être rejoué sans rien changer. Le panneau reste devant la voiture tant qu'on en parle (`tests/lecteur.test.mjs`).
- **L'heure de la leçon** (`src/app/horloge.js`) : tout ce qui suit la voix (`scenes.js`) prend l'heure là, jamais avec `setTimeout` ou `performance.now`. Elle s'arrête avec la pause et quand on quitte l'appli.
- **5 secondes en arrière** (`Player.decale`) : la scène est rejouée en un éclair, sans être dessinée (`Engine.tient`, `Engine.avance`), puis fond à l'écran : l'image est celle de ce que dit la voix. Boutons, double toucher sur un côté, flèches du clavier.
- **Un doigt qui traîne ne bouge rien** : tourner et zoomer, c'est seulement dans l'outil « 360° ».
- Dans un script, « p4+2.8 » se compte depuis le début de la phrase 4.

## On conduit

Un cours peut être un **trajet** : volant, accélérateur, frein, clignotants, et Plot en moniteur à côté. Il donne des consignes, jamais des questions ; c'est la route qui répond (klaxon sans clignotant, radar, voie qui se termine). Rien à valider. Les questions restent dans la Pratique, parce que l'examen en a 40.

- `src/app/conduite.js` : les commandes, la voiture, ce que la route remarque.
- `src/app/trajets.js` : les trajets, acte par acte (`T.dis`, `T.quand`, `T.limite`, `T.decor`, `T.noter`…) ; on reprend au début d'un acte. Pour l'instant : le cours 2, « Les limitations de vitesse ». Ajouter un cours à `TRAJETS` suffit pour que l'accueil et la fiche proposent « Prendre le volant ».
- La vidéo du cours reste sur sa fiche (« La vidéo »), et c'est elle qui s'ouvre sans 3D.
- Au clavier : les flèches conduisent, Q et D sont les clignotants.
- Dans un trajet ou un exercice, passer par `X.suivre`, jamais par `W.onTick` : tout s’arrête quand on quitte.
- Les clignotants (`lampesOranges` dans `sim.js`) sont posés sur la tôle par un rayon : avant, ils étaient dans la carrosserie, invisibles.
- **Aucun cadre blanc sur la route** (`volant.css`) : carte du panneau, repères et loupe sont posés sur l'image avec un liseré sombre ; un dessin (permis, siège, pneu) prend tout l'écran.

## « Au volant » (23 décembre 2026)

« Avant une question il y a comme un zoom brutal. » Vingt experts en interface, **simulés**, en quatre groupes qui ne se parlaient pas, sont arrivés à la même idée : l'écran est un pare-brise. Leurs fiches et les décisions sont dans `gen/experts-interface/au-volant/`. Les règles, gardées par `tests/volant.test.mjs` :

- **La route en haut, le tableau de bord bleu en bas**, avec une seule courbe entre les deux (`.pied`, `.xcard`, `#sRun`, `.dock`, `.endcard` dans `src/volant.css`). Bleu : j'agis. Feuille blanche : je lis (lexique, pièges, démarches, corrections).
- **Le bord est la jauge** (`poseJauge`, `app/nu.js`) : fin ce qui reste, épais ce qui est fait, un point orange là où on en est ; le chiffre est toujours écrit à côté. Dans une leçon, c'est la barre de lecture : on y glisse le doigt.
- **Le bouton est un panneau de direction**, un seul par écran ; il dit ce qu'il fait (« Voir le cours », « Demander mon numéro »). Le reste est une commande ronde : un dessin, un mot (`cmd`, `app/icones.js`).
- **Rien ne grossit, rien ne vole.** Avant une situation, la planche est mesurée (`mesure`, `app/exos.js`), la fenêtre 3D prend sa place définitive sous le fondu (`fenetre`) et l'échelle est tenue (`Engine.tiens`) : de la première image de la vidéo à la correction, les choses gardent leur taille. Une situation n'a qu'une caméra (`fixe`) ; changer d'angle, en pratique comme en leçon, est un fondu entre deux plans posés.
- **Pendant la vidéo, la planche a déjà sa hauteur** : elle montre la phrase, le volant et la vitesse, puis la question prend leur place. Les réponses ne bougent plus : l'explication remplace la question, la planche est tout de suite assez haute pour les deux, et la place de la coche est gardée.
- **Un panneau dont on parle se voit** : les arbres qui le cacheraient ne sont pas plantés (`montres`, `engine/sim.js`).
- **Dehors, il est l'heure qu'il est** : matin, jour, soir, nuit avec les phares (`heure`, `engine/monde.js`), sur l'accueil, la route des cours et le planning.
- **Rouge et vert ne disent que juste et faux**, toujours avec une marque et un mot.

## Vingt testeurs, deux réunions (décembre 2026)

Vingt profils de 15 à 78 ans, **simulés** (une IA joue chaque personnage), ont utilisé l'application deux fois et se sont réunis deux fois. Leurs essais, leurs votes et ce qui en est sorti : `gen/retours-testeurs/` (commencer par `decisions.md`). Ce qu'il faut garder :

- **Statuts** (`but()`, `app/util.js`) : `code`, `rate`, `annule` (permis à repasser), `niveau` (déjà le permis), `etranger`. Ils changent l'accueil, « Mon examen » et le bandeau du toit (`enseigne()`, `engine/modeles.js`).
- **« Me tester d'abord »** : la pratique du cours sans l'avoir vu ; validé à partir de `NIVEAU` %. La place est gardée (clé `<id>~test`, `reprise()` dans `app/exos.js`), comme pour « Faire le point » et le défi à un ami (`enCours()` dans `app/serie.js`).
- **« Ce qui a changé »** (`app/nouveautes.js`, `app/retour.js`) : les règles nouvelles, datées et sourcées.
- **Défi à un ami** (`app/duel.js`, `app/duel-core.js`) : le lien porte le score, le pseudo et les questions ; pas de serveur, pas de chrono. Un lien reçu est vérifié avant de servir.
- **5 questions aujourd'hui** : trois viennent d'un cours vu il y a trois jours ou plus (`aRappeler()`, `app/screens.js`).
- **Lecture facile** (`html.lf`) : `scripts/lecture-facile.mjs` agrandit les petites tailles au build, `tailleTexte()` s'ajoute à la taille de texte de l'iPhone, et une explication ne montre que sa première phrase. **Plot discret** (`html.discret`) : plus petit, sans félicitations.
- **Étiquettes de la 3D** (`app/labels.js`) : elles cherchent une place autour de ce qu'elles nomment, sans le cacher.
- **Questions** : à la première personne (« je »), explications en « tu », mauvaises réponses qui sont de vraies erreurs.

Le contenu relu par les testeurs vient de **`gen/panel.py`, à lancer en dernier**, sur le contenu d'avant (commit `f83d32b`) :

```bash
git restore --source=f83d32b --worktree -- content && python3 gen/panel.py && npm run build
```

`panel_lecons.py` (scènes : `fin`, `bruit`, `notes`, `avec`, `accessoires`), `panel_textes.py` (voix, fiches, pièges), `panel_questions.py` (`Q`, `P`, `N`, `E`, et `S` pour la mise en scène) et `panel_regles.py` (la règle dessinée après chaque réponse : `R`, `V`, `D`).

## Relecture : un expert en interface, un examinateur du permis (24 décembre 2026)

Deux relecteurs **simulés** (une IA joue chaque rôle) ont repris toute l'application : `gen/experts-interface/relecture.md` (25 points) et `gen/retours-testeurs/examinateur.md` (16 erreurs, 13 scènes, 12 manques, 7 points de vocabulaire, chaque règle avec sa source). Ce qu'il faut garder :

- **Les corrections du contenu** sont dans `gen/panel_examen.py` (remplacements exacts, défaits au départ puis reposés à la fin : le script se rejoue) et `gen/panel_ajouts.py` (12 écrans et 12 questions en plus). Un écran ajouté porte `relecture: true` : `panel_regles.py` ne le compte pas dans ses rangs.
- **Vocabulaire** : la voix peut dire « doubler » ; une question dit « dépasser », « conducteur », « frein de stationnement », « place réservée aux personnes handicapées », comme à l'examen. Une explication ne cite jamais une réponse par sa lettre : l'ordre change.
- **Panneaux et marquages** : `B15`, `C18` (passage étroit), `B6a2`, `B6a3` (stationnement alterné), `B6b3` (zone bleue), `C118` (losange blanc), `X_DBLEU…` (directions). Un **panonceau** se met en 5e dans `signaux` : `['A14', 74, 4.6, 1.8, '150 m']` (une distance), `'|150 m'` (une longueur, entre deux flèches). Marquage `losange`. `ego` accepte `planches` et `remorque`. `feu` accepte `flecheO` (flèche orange qui clignote), `carrefour` accepte `largeur`.
- **Passage à niveau** : la croix de Saint-André seulement quand il n'y a pas de barrières (`nues`).
- **Correction d'une situation** : notre voiture est derrière la barre jaune « Tu t'arrêtes », et chaque voiture garde sa couleur.
- **Trajets** : pas de départ sans clignotant (`T.retenue`), les voitures garées sont des obstacles, et on ne reste jamais bloqué.
- **Étiquettes** : « À ta droite » s'efface dès que celui qu'elle montre passe à gauche ; une étiquette qui couvre plus du quart de son sujet s'écrit plus petit.
- **Tests** : `tests/relecture.test.mjs`.

## Le chemin : quoi, dans quel ordre, où j'en suis (25 décembre 2026)

Elisa : « c'est pas clair du tout, le suivi des leçons, l'ordre ». Les 35 cours se suivaient sans ordre visible, et chaque écran disait à sa façon où l'on en était. Il y a maintenant **un seul chemin**, et la même règle partout : accueil, « Cours », « Tout voir », fiche, planning, et « Conduire ».

- **Huit étapes** (`content/parcours.json`), dans l'ordre où l'on apprend : lire la route, les carrefours, rouler, partager la route, nuit-pluie-montagne, toi et tes passagers, ta voiture, tes papiers. Le numéro d'un cours est sa place sur le chemin.
- **Deux temps par leçon** : la vidéo, puis la pratique (au volant : guidé, puis sans aide). L'anneau autour du numéro se remplit à moitié, puis en entier. Réussir la pratique sans la vidéo vaut pour les deux.
- **Une borne = une leçon** sur la route 3D : bleue et cochée, c'est fait ; à moitié bleue, la vidéo est vue ; orange, c'est maintenant ; pâle, c'est pour plus tard. Rien n'est fermé : on peut aller où l'on veut.
- **Un bilan ferme chaque étape** : dix questions tirées dans toute l'étape, celles qu'il a ratées d'abord, une par cours au moins. Il en faut huit. Un bilan raté ne bloque pas la suite.
- **Quand une leçon est finie**, la coche saute, puis la voiture roule jusqu'à la borne suivante. Chaque étape a son paysage ; la route finit à la mer.
- **Où il en est** (`ici`, dans `chemin-core.js`) : ce qu'il a commencé pour de vrai ; sinon la pratique ratée un autre jour (`relance`, une fois par jour, ses erreurs seulement) ; sinon la première leçon pas faite. L'accueil, « Cours » et « S'entraîner » proposent donc la même chose, avec le même bouton. Une pratique ratée ne retient personne : reprise aujourd'hui, même ratée, elle laisse passer la suite.
- **Un seul compte** (`compte`, `faits`) : les leçons faites pour de vrai, les deux temps, sans les bilans. Il s'écrit pareil partout, « ✓ 7 sur 35 ». Les chiffres dans un rond sont toujours le numéro d'une leçon ; les étapes, la vidéo et la pratique ont un dessin (`ICO_ETAPE`, `app/icones.js`).
- **« Ensuite »** (`apres`) : ce qui sera vraiment proposé après, donc aussi une leçon sautée. **Le planning suit le même fil** (`fil`, puis `selonChemin` dans `planning-core.js`) : la leçon du moment d'abord ; un bilan laissé en route revient à la fin de l'étape d'après, avant le sien. S'il prend un autre chemin que prévu, ce qui reste est rangé à nouveau, sans toucher à ce qui est fait.
- **Il regarde une autre leçon ?** La ligne du bas ne dit plus « Ensuite » mais « Tu en es là », et l'y ramène ; l'orange reste sur la sienne, jamais sur celle qu'il regarde. Sur la route, un balayage de côté avance d'un cours, même fort (`page`, `engine/monde.js`).
- **Ce qui est commencé se reprend, et le dit** : une vidéo (« reste 4 min », le chiffre écrit dans la vidéo elle-même, gardé dans `reste`), une pratique ou un bilan (« reste 7 questions »). Une vidéo finie en sautant des chapitres le dit aussi, sous la coche.
- **Mêmes couleurs partout** : le bleu et la coche pour ce qui est fait, l'orange pour maintenant. Le rouge et le vert ne servent qu'à dire faux ou juste.

| Fichier | Ce qu'il fait |
|---|---|
| `content/parcours.json` | l'ordre, et rien d'autre |
| `src/app/chemin-core.js` | la règle, sans page ni image : état d'une leçon, où l'on en est, ce qui suit, questions d'un bilan |
| `src/app/chemin.js` | les pièces à l'écran : la frise sur la courbe, « Vidéo, puis Pratique », « Ensuite », la feuille « Tout voir » |
| `src/app/parcours.js` | le parcours du code tel que l'élève l'a fait ; tout le monde lit ici |
| `src/engine/monde.js` | la route : 43 bornes, un paysage par étape, les portiques, la voiture dans sa voie |
| `src/app/planning-core.js` | `selonChemin` : le planning range ce qui reste dans l'ordre de la route |
| `tests/chemin.test.mjs`, `tests/cinq.test.mjs` | l'ordre, la règle, les bilans, et « une seule réponse à : où j'en suis ? » |

## Cinq apprenants (25 décembre 2026)

Cinq élèves **simulés** (une IA joue chaque rôle, avec un téléphone simulé et rien d'autre que l'écran) ont essayé l'application : `gen/cinq-apprenants/decisions.md` dit ce qui les a arrêtés et ce qui a changé. Les règles sont gardées par `tests/cinq.test.mjs`. Celles qu'on oublierait :

- **Ce qui est écrit en haut d'une question ne donne jamais la réponse** : la vitesse se cache quand elle est l'un des choix (`vendu`, `app/exos.js`).
- **Faux : la règle entière tout de suite.** « Pourquoi ? » ne reste que pour une réponse juste.
- **Un score est celui de ce qu'on vient de faire.** Ses erreurs refaites : « 3 sur 3 », pas « 10 sur 10 ».
- **Un conseil ne coupe pas la consigne** qu'on est en train d'entendre (`S.parle`, `app/auvolant.js`) ; un danger, si.
- **On ne parle d'un doigt, d'une ligne ou d'une zone que s'ils sont à l'écran** (`zoneDe`, `pasEncore`).
- **La fenêtre 3D se recale quand la planche change de hauteur** (`recale`), sinon le tableau cache ce qu'on doit régler.

Les mêmes sont revenus sur la version corrigée. Ce que cette deuxième visite a appris :

- **Pendant la vidéo d'une question, la question se lit déjà** : on sait ce qu'on regarde. « Répondre » passe la fin, et les réponses se touchent dès qu'elles se voient (`playScene`, `app/exos.js`).
- **Une même question ne revient jamais avec la même première réponse** (`autreOrdre`), et corrigée aujourd'hui, elle est reposée demain ; l'écran le dit.
- **La raison en grand, une seule chose à faire dessous** (`CALE`, `app/auvolant.js`) ; une phrase à la fois pour la voix, jamais un geste déjà fait (`dejaFait`, `memeMot`), et un petit mot ne survit pas au geste dont il parle (`aideGeste`).
- **Calé deux fois, la leçon est à refaire** (`nCale`, `bilan` dans `app/lecons.js`). Arrêté avant la zone bleue, on repart : on ne finit pas là.
- **La zone bleue peinte contient toute la voiture** quand l'arrêt est bon (`ZONE`, `engine/conduite-core.js`).
- **Le temps arrêté se voit** : le signe pause, à la place de la vitesse.
- **Une pédale touchée trop tôt suit le doigt dès qu'elle se réveille** (`_reveille`, `app/commandes.js`).
- **« S'installer » : trop près se dit pendant qu'on glisse** ; à la fin, une flèche par réglage, et le sens est redit devant le rétro.

## Structure

```
content/
  themes.json            les 10 thèmes officiels de l'examen
  parcours.json          l'ordre des cours, en huit étapes
  cours/*.json           un fichier par cours
  questions/*.json       la banque de questions (autant de fichiers que tu veux)
  series.json            les séries d'exercices (des listes de questions)
  exercices.json         les exercices de conduite en 3D
src/
  engine/engine.js       moteur 3D : les mondes, les fondus, la fenêtre utile (Three.js + bloom + ombres)
  engine/modeles.js      bibliothèque de modèles 3D (véhicules, passants, végétation, immeubles, ciel, sols)
  engine/monde.js        la route : 35 cours et 8 bilans, un paysage par étape (accueil, onglet Cours)
  engine/campagne.js     la route des leçons de panneaux
  engine/cockpit.js      le poste de conduite, avec son vrai rétroviseur
  engine/plot3d.js       Plot en 3D : gestes et humeurs
  engine/plateau.js      la scène de Plot (questions de cours, résultats, série)
  engine/sim.js          simulateur de conduite : ville, campagne, autoroute, météo, usagers, pédales
  app/exos.js            les exercices : 8 mécaniques, volet Conduite 3D de l'onglet S'entraîner, résultats
  app/jourj.js           onglet Réserver : NEPH, niveau, réservation à La Poste, session, affaires du jour J
  app/jourj-core.js      le cœur de l'onglet Réserver, sans DOM (testé à part) : étapes, lien La Poste, compte à rebours
  app/scenes.js          les types de scènes d'un cours (l'endroit où en ajouter)
  app/player.js          lecteur de cours générique
  app/serie.js           séries : entraînement ou examen, QCM et association
  app/progress.js        progression et révision espacée (boîtes de Leitner)
  app/screens.js         accueil, cours, fiche d'un cours, s'entraîner ; laSuite() : ce qu'il y a à faire maintenant
  app/planning.js        page Planning : la bande des jours, les activités du jour choisi, « Mon rythme »
  app/planning-core.js   répartition des activités dans les jours choisis, retards, série (sans DOM, testé)
  app/streak.js          série de jours actifs
  app/fete.js            page « Ma série », bandeau du jour, étoiles et compteur du résultat
  app/parcours3d.js      l'état des bornes et les gestes sur la route 3D
  app/profil.js          arrivée en trois pages, profil, objectif, personnage (10 avatars SVG)
  app/nu.js              les pièces de la mise en page : ligne, ligne qui se déplie, haut de feuille
  app/mascot.js          Plot, le moniteur (sprite animé)
  assets/                images de Plot (WebP)
  app/signs.js           bibliothèque de panneaux (SVG, codes officiels)
  app/…                  voix, son, navigation, réflexe, décodeur
scripts/validate.mjs     règles de validation du contenu (build + tests)
tests/*.test.mjs         tests Node (contenu, panneaux, app construite)
build.mjs                valide content/ puis assemble docs/index.html
docs/index.html          l'app finale, en un seul fichier hors ligne : servie par GitHub Pages et embarquée par Capacitor
```

## Plot, le moniteur

Plot, le cône mascotte, est une planche de 9 images (`src/assets/plot-sprite.webp`) animée en CSS :
- au repos, il cligne des yeux ;
- `.cheer` joue le clin d'œil et le pouce levé ;
- `.oops` le fait vaciller.

Il réagit aux bonnes et aux mauvaises réponses (cours et séries), accueille l'élève, conduit sur la route des cours et félicite à la fin.

### Plot parle à l'élève

`coach-core.js` (sans DOM, testé dans `tests/coach.test.mjs`) décide de ce que dit Plot ; `coach.js` lit l'état de l'élève et l'affiche.

- **À l'accueil, Plot se tait.** `conseil()` choisit la chose la plus utile, mais la bulle ne s'ouvre que si elle presse (`COURT`) :
  le jour de l'examen et ce qui l'entoure, un retour après trois jours, la série en danger le soir, un retard, un rythme qui finit
  après l'examen, la journée faite. Huit mots au plus ; toucher la bulle y mène.
- **Toucher Plot** : une règle des cours déjà vus, en une phrase (panneau compris), dite à voix haute.
- **Les étapes clés se signalent**, une fois chacune, dans un bandeau de trois mots : 1, 5, 10, 20 puis tous les cours ;
  3, 7, 14 et 30 jours d'affilée ; premier examen blanc réussi ; « prêt » ; numéro reçu ; place réservée ; code réussi
  (`JALONS`). Au premier lancement de cette version, ce qui est déjà acquis est noté comme fêté.
- Plot ne cite que des repères déjà affichés ailleurs dans l'app (35 sur 40, 15 minutes avant, 24 à 72 heures, 2 à 6
  semaines pour le NEPH) : un test vérifie qu'il n'en invente pas d'autres.

La scène animée de l'accueil est `src/assets/plot-scene.webp`. Pour changer de mascotte, remplace ces deux fichiers en gardant 9 images de même taille côte à côte. Le build les intègre automatiquement.

## Ce qui se branche tout seul

- **La route des cours** : 35 bornes sur une route en 3D, vue de haut ; on la fait glisser, le cours au centre se reprend d'un bouton. La liste complète s'ouvre dans une feuille.

- **S'entraîner** montre la prochaine pratique en vrai derrière son titre (`vitrine()`, `app/exos.js`), puis une ligne par façon de s'entraîner.
- **Durée d'une pratique** : calculée une seule fois (`content.js`), la même sur la fiche, dans le planning et dans la liste.
- **Fiche cours** : durée calculée à partir du texte, chapitres, séries liées et fiche mémo. L'affiche du cours s'affiche sur l'écran de la salle 3D.
- **Accueil** : le bouton reprend ce qui est commencé (pratique, puis cours), sinon la séance du jour, sinon la pratique d'un cours vu, sinon le prochain cours.
- **Fin de cours** : « Faire la pratique », « Cours suivant », « À retenir ».
- **Examen blanc** : 20 questions tirées dans toute la banque, en alternant les thèmes, avec chrono et correction à la fin.
- **À revoir** : chaque question ratée revient (révision espacée) jusqu'à ce qu'elle soit maîtrisée.
- **Jauge « jour J »** : calculée à partir des cours vus, des questions maîtrisées et des derniers examens.

## Profil, série et planning

Au premier lancement, trois pages : Plot, « Tu viens pour quoi ? » (toucher suffit), le prénom (facultatif). Le pseudo se crée tout
seul (`pseudoAuto`), le personnage se choisit dans le profil, le rythme dans le planning, proposé à l'accueil après le premier cours.
Le planning range tout le parcours dans l'ordre : chaque cours, sa pratique, le bilan de chaque étape, et 4 examens blancs. On choisit ses jours, ses minutes,
sa date d'examen ; une seule réponse : « Fini le 22 janvier ». La page montre les jours en une bande qui glisse et les activités du jour
choisi ; les retards se replacent d'un appui. La série compte les jours où l'élève a fait au moins une activité. Le profil s'ouvre
d'un appui sur l'avatar de l'accueil : l'objectif, puis quatre interrupteurs qui s'appliquent aussitôt.

## Les onglets, et la réservation de l'examen

Cinq onglets : **Accueil**, **Cours**, **S'entraîner**, **Conduire**, **Mon examen**. Le planning est
une page de l'accueil, et le compteur d'activités du jour est sur l'onglet Accueil. Les anciens noms d'écran `examen` et `exos` mènent
toujours à S'entraîner (`ALIAS` dans `nav.js`) : retour d'une série, d'un exercice, vieux liens.

### Ce que les candidats demandent vraiment (novembre 2026)

Une analyse des avis (App Store, Trustpilot, forums) et des chiffres officiels a classé leurs besoins. Près d'un examen du
code sur deux est raté (bilan 2025 de la Sécurité routière), le plus souvent parce qu'on se présente trop tôt. Ce qui en
découle dans l'app :

- **Être prêt avec de la marge** : « prêt » = 37 sur 40 ou plus à 3 examens blancs complets de suite (`SEUIL_PRET`,
  `N_PRET` dans `jourj-core.js`) ; le jour J il en faut 35. Les examens rapides (20 questions) ne comptent pas, et après
  un passage raté seuls les examens blancs faits depuis comptent. Le pourcentage « prêt » plafonne à 95 % tant que le
  repère n'est pas atteint. Dans Mon examen, la feuille « Être au niveau » montre les 5 derniers examens blancs face aux barres
  35 et 37.
- **Un examen blanc comme le vrai** : chaque question dit « 1 réponse » ou « Plusieurs réponses » (sans dire
  combien) ; à une seule réponse, en choisir une autre remplace ; temps limité affiché en barre, sans retour en arrière ;
  un double appui sur « Valider » ne coche rien sur la question suivante ; les situations les moins vues sortent d'abord
  (`vusBlanc`), comme les questions de l'examen rapide (boîtes de Leitner).
- **Des corrections qui expliquent** : une phrase et « Pourquoi ? » ; au résultat, chaque erreur se déplie, et « Refaire mes erreurs »
  est le bouton principal.
- **Repartir après un échec** : « Pas cette fois » ouvre « Mon plan en 7 jours » : le nombre de fautes, les cours
  où l'on perd des points dans l'app, un plan de 7 jours (erreurs, cours fragiles, pièges, 3 examens blancs).
- **Bien lire les questions** : la page « Les pièges » (6 règles de lecture : une ou plusieurs réponses, « je peux » /
  « je dois », les petits mots, ralentir ≠ freiner, questions en deux parties, la situation montrée), une série « Une ou
  plusieurs réponses », et le piège de chaque cours ; le **Lexique** (31 mots, définitions reprises des cours et de
  l'article R110-2), dont les mots sont soulignés dans les séries d'entraînement et s'expliquent d'un toucher ; la
  **Lecture facile** (texte plus grand et plus aéré), dès la première page, dans le profil et d'un toucher sur « Aa » pendant une série.
- **Les thèmes fragiles** (S'entraîner → « Par thème ») : les 10 thèmes officiels, les plus fragiles d'abord, 10 questions ciblées d'un toucher.
- **Le stress** : « Une minute pour respirer » avec Plot dans la feuille du jour J (inspirer 4 s, souffler 6 s, six fois).

**Mon examen** accompagne le vrai examen en 4 étapes : le numéro NEPH (demande sur le site officiel du permis de conduire),
être prêt (deux derniers examens faits dans l'app à 35 sur 40 ou plus : le repère de l'app, pas une règle), réserver sa place,
le jour J (affaires, puis résultat). La page montre Plot en 3D dans l'humeur de l'étape, l'étape en
cours en grand avec son bouton (`etatHTML`), et les autres en une ligne chacune ; chaque ligne ouvre une feuille.

- **La réservation se fait chez l'opérateur agréé.** L'élève tape son code postal et le bouton ouvre la recherche de sessions
  de La Poste sur sa commune (`lienLaPoste`, vérifié sur le site : le champ « Où ? » arrive rempli). Il y choisit son centre,
  paie les 30 € et reçoit sa convocation. Les quatre autres opérateurs agréés sont listés avec leur site officiel.
- **L'app n'encaisse rien et ne demande pas le NEPH** : elle ne garde que « pas encore / demandé / je l'ai ».
- **L'étape NEPH va droit au but** : gratuit, seulement sur ants.gouv.fr ; l'âge ; puis la liste des documents à préparer, qui s'adapte à
  la tranche d'âge choisie (`AGES`, `docsNeph`) et se coche. La liste suit la fiche « Permis B » de service-public.gouv.fr,
  étape « S'inscrire à l'examen du permis de conduire », cas « Par vous-même » : justificatif d'identité, justificatif de
  domicile de moins de 6 mois, photo d'identité ou photo-signature numérique pour tous ; ASSR2 ou ASR avant 21 ans ;
  justificatif de JDC pour les Français de 17 à 24 ans ; pièce d'identité du représentant légal pour les mineurs. La tranche
  d'âge reste sur le téléphone. Une mise en garde rappelle que la demande est gratuite sur ants.gouv.fr.
- **L'attente du NEPH est datée.** Une fois la demande notée (date modifiable), l'app affiche une fourchette de 2 à 6 semaines
  (`NEPH_SEMAINES`, `attenteNeph`). C'est un repère, écrit comme tel : aucun délai n'est garanti, les repères publiés vont
  d'environ deux semaines à « 6 semaines environ » (La Poste). Passé six semaines, l'app invite à vérifier son espace.
- **Avant d'ouvrir le site du centre**, l'app liste ce qu'il faut avoir sous la main (NEPH, identité écrite comme sur la pièce,
  e-mail, carte), dans une ligne qui se déplie.
- **La session notée** (date, heure, lieu, centre) donne le compte à rebours de l'accueil, renomme l'onglet en « J-12 » puis « Jour J », et
  devient le jour J du planning (`adaptPlan({ examen })`).
- **Les règles affichées** : 30 € par passage, tarif réglementé identique partout ; inscription au plus tard la veille de
  l'épreuve (arrêté du 16 avril 2026, en vigueur depuis le 1er juillet 2026) ; 40 questions, 35 bonnes réponses ; résultat par
  e-mail sous 24 à 72 heures. D'après la page de La Poste (`REGLES`) : réservation jusqu'à 3 mois à l'avance ; changement ou
  annulation jusqu'à la veille 23 h 59, remboursement sous 48 heures hors week-ends et jours fériés ; convocation imprimée ou
  sur téléphone, pièce d'identité originale (photocopie refusée) ; plus de 1 600 centres. Inscription possible dès 16 ans,
  15 ans en conduite accompagnée (service-public.gouv.fr).

**Réserver sans quitter l'app : l'API « Code de la route » de La Poste.** Elle est publique et gratuite
(developer.laposte.fr, base `https://api.laposte.fr/codedelaroute/v2`, 100 appels par seconde). Ce que dit sa documentation :

- **Accès** : un compte « La Poste Developer » (inscription libre), la souscription à l'offre, une clé d'application envoyée
  dans l'en-tête `X-Okapi-Key`. Le bac à sable est en accès libre ; avant la première utilisation et pour la production, il
  faut écrire au support (support-prod-api@docapost.fr, support-api@docapost.fr).
- **Chercher des sessions** (ouvert à tout client) : `GET /sessions` par position (`latitude`, `longitude`,
  `rayonDeRecherche` de 1 à 50 km) ou par site (`idSite`), sur une période (`dateMin`, `dateMax`, un mois au plus) ou par
  `nombreProchainesSessions`. Chaque session donne ses dates, ses places restantes, sa date limite d'inscription et son prix.
- **Réserver** : `POST /reservations` demande un compte partenaire (en-tête `Etg-Uuid`), le NEPH, le nom, le prénom et la date
  de naissance du candidat. En paiement par carte, l'API renvoie une `urlPaiement` sécurisée et rappelle l'app sur deux
  adresses HTTPS. `GET /candidats/validation` vérifie le candidat auprès du ministère.

La clé ne peut pas vivre dans cette page (dépôt public, fichier statique) : il faut un petit serveur qui la garde et relaie les
appels. Le jour où la clé existe, la liste des sessions prend la place du bouton dans l'étape « Réserver ma place »
(`reserverHTML` dans `jourj.js`).

## Le lecteur de cours

La leçon reste une leçon (aucune question), mais on peut s'en servir :
- **Sans coupure ni saccade** : d'une scène à l'autre, un fondu enchaîné dans la carte graphique (`Engine.xfade` : la dernière
  image est copiée dans une texture et reste par-dessus le temps que la scène suivante se construise, puis s'efface). La météo
  change sans recompiler de shaders (le soleil projette toujours ses ombres, rendues invisibles la nuit et dans le brouillard ;
  un seul brouillard réglé à chaque scène ; la route garde sa texture), pluie et neige sont compilées d'avance, et les reflets
  de chaque météo se calculent pendant que l'élève est dans les menus, jamais en pleine scène (`tests/fluidite.test.mjs`).
- **Pas de route pour parler d'alcool** : les 15 cours hors conduite (alcool, fatigue, drogues, permis à points, papiers,
  secours…) montrent une image par scène au lieu de la route : titre, chiffres, listes et fin ; les mises en situation et les
  questions restent en 3D. Fondu d'une image à l'autre, zoom lent ; pendant qu'une image couvre l'écran la 3D ne se dessine
  plus (batterie), et l'image suivante est préchargée. Le code d'une image = la lettre du cours + le numéro de la scène
  (`a1` = cours Alcool, scène 1 ; le titre et la fin reprennent `a0` s'ils n'ont pas la leur), table dans `src/app/images.js`.
  Les images se déposent en WebP dans `src/assets/img/` ; tant qu'une image manque, la scène 3D d'avant reste.
- **Plot dessiné** : `plot({ pose })` affiche son expression (`p1` coucou … `p8` trophée) quand l'image existe, sinon le
  sprite animé ; les conseils, les fêtes, les corrections et les résultats ont chacun leur expression.
- **Vraie pause** : la scène 3D se fige avec la voix, et la lecture reprend à la même phrase.
- **360°** : on fige la scène et on tourne autour de la voiture (glisser), on zoome (pincer, molette) ; dans les scènes
  de panneaux, on regarde autour. Glisser sur l'image y entre directement.
- **Toucher pour comprendre** : toucher un usager ou un panneau ouvre une petite fiche, lue à voix haute
  (`src/app/infos.js`), avec l'étiquette de la scène si elle en a une.
- **Angle de vue** des mises en situation : celui du cours, conducteur, derrière ou dessus (gardé d'une séance à l'autre).
- **Ralenti** : la mise en situation se rejoue sans la voix, à 0,35 ×.
- **Retenir** : l'étoile garde le passage ; il apparaît sur la barre, dans le texte, en fin de cours et dans la fiche du cours.
- **Texte** : toutes les phrases du cours, celle qui est dite en surbrillance ; toucher une phrase y emmène.
- **Barre** : c'est le bord du tableau. Il se remplit, « reste 3 min » est écrit dessus ; en glissant, un aperçu montre la scène visée. Un saut
  loin dit où l'on arrive, avec « Revenir ». Les chapitres vus ont une coche ; la fin dit lesquels ont été sautés.
- **Gestes** : toucher l'image = plein écran ; double toucher à gauche ou à droite = phrase précédente ou suivante ;
  au clavier : espace, flèches, Échap.
- **Démarrage sans écran vide** : l'app affiche un écran de chargement dès la première image (le moteur 3D se construit
  après, `build.mjs` reporte le démarrage) ; une séance s'ouvre sur un rideau sombre au titre du cours, qui se lève dès
  que la scène est dessinée, et la voix ne part qu'une fois l'image à l'écran (`Player.start`, `settled()` dans `nav.js`).
  Pendant qu'on lit l'accueil ou la fiche, la première scène du cours est préparée en arrière-plan (`prewarm` dans
  `scenes.js`, `Engine.warm` : les shaders sont compilés avant d'en avoir besoin).

## Exercices de conduite (simulateur 3D)

**Une leçon, puis sa pratique.** La leçon est une leçon : aucune question pendant la vidéo. Sa deuxième partie est la pratique
(`p-<id du cours>` dans `content/exercices.json`) : des situations qui reprennent tout ce que dit la leçon, posées de
trois façons selon ce qu'il y a à voir (champ `mode`) :

- `video` : la scène se joue quelques secondes (la mise en situation en sous-titre), l'image se fige, la caméra se cadre en un
  seul mouvement sur le panneau ou l'usager pendant que le QCM arrive (puis rendu à la pleine résolution), et la correction. Seulement quand quelque
  chose se passe : un usager qui bouge, un feu dont on s'approche, une démonstration de la bonne conduite (`apres`) ;
- `image` : l'image figée au moment de décider, sans vidéo d'observation (un panneau à lire, une scène à l'arrêt) ;
- `qcm` : une question de cours posée directement sur un fond uni, sans décor ni vidéo (taux d'alcool, points, démarches…).
  « Lequel de ces panneaux… » : les panneaux sont les réponses (`panneauxChoix`, tuiles A, B, C).

Les réponses aux questions de la banque (`qid`) alimentent les révisions. Les défis 3D (feu orange, priorités, dépassement, dangers, éclairage) sont
rattachés à leur leçon : aucun exercice n'est seul. Les pratiques sont générées par `gen/pratique.py` (décor par leçon, mises
en scène sur mesure par question, `mode` choisi par la règle ci-dessus, avec `QCM_FORCE` / `IMAGE_FORCE` pour les questions
de connaissance mises en scène « pour l'ambiance »). L'examen blanc tire surtout des situations (vidéo ou image) et au plus
8 questions de cours.

Chaque pratique commence par les **deux exercices immersifs** du cours (70 en tout, `exercices_immersifs_3d` dans
`gen/cours-immersifs-35.json`, mis en scène par `gen/immersifs.py`) : la scène se joue, se fige au moment de décider
(vue extérieure puis place du conducteur avec `puis`), réponse unique, puis la scène reprend et la voiture fait ce qu'il
fallait faire pendant que la correction s'affiche (`apres` : `ralentir`, `distance`, `arret`, `freinage`, `voie`, `inserer`,
`garer`, `depasser`, `feux`, `attendre`, `aucune`, avec `kmh`, `S` du point d'arrêt, `voie`, `feux`, `acteurs` à relancer…).
Les réponses sont mélangées : dans le fichier source, la bonne était presque toujours la première. Chaque exercice immersif
garde sa mise en situation (`contexte`, le « point de départ » du fichier source : « Un ami propose un café après plusieurs
verres. »), affichée au-dessus de la question : sans elle, « Que fais-tu ? » ne veut rien dire. Ceux qui n'ont rien à montrer
en mouvement (`apres: aucune`) deviennent des questions directes.

**Chaque situation 3D montre la réponse** (décembre 2026). Après la réponse, juste ou fausse, la règle se dessine sur l'image arrêtée
(`fin`, posé par `gen/panel_regles.py` sur les 216 situations) : distance, ligne, trajet, angle mort. Un mauvais trajet est barré d'une
croix, jamais seulement rouge. Le geste complet se joue si on touche « Voir le geste » : la voiture fait ce qu'il fallait faire. Celles des 70 exercices immersifs viennent de `gen/immersifs.py`, les
autres de **`gen/demonstrations.py`**, à relancer après `gen/pratique.py` (il pose les champs `apres` dans
`content/exercices.json`). Vocabulaire complet au-dessus de `demonstre()` (`src/app/exos.js`) : en plus des actions ci-dessus,
`continuer`, `placer` (se décaler sans clignotant), `repart` (repartir quand la voie est libre), `acteurs` minutés qui accélèrent,
freinent et tournent, `anneau` (tourner dans le rond-point), `compteur` et `limite`.

**Sans saut** (décembre 2026). Rien ne bouge d'un coup dans les pratiques :

- la carte de la question réduit la fenêtre 3D : la caméra y glisse (`Engine.glisse`, `glideRegion`), l'image ne saute plus ;
- d'une situation à l'autre, un fondu enchaîné : plus d'écran vide avec un numéro ;
- la caméra ne traverse plus la carrosserie : entre l'extérieur et la place du conducteur, fondu court (`passe`, `sim.js`) ;
- notre voiture pointe vers sa trajectoire, plonge au freinage et penche en changeant de voie ; les usagers accélèrent (`vers`)
  et tournent progressivement ;
- une image en retard ne fait plus bondir la voiture (`cadence`), les bords des ombres ne scintillent plus ;
- les panneaux se lisent toujours : la loupe est en haut à gauche (les vrais panneaux sont à droite), elle reste après la
  réponse et s'affiche aussi dans les défis ; la caméra garde le panneau loin du bord (`marge` de `regarde`) ; vus d'en haut ou
  de derrière, les panneaux sont agrandis et tournés vers la caméra (`panneauxLisibles`). `Engine.panneaux()` mesure leur place,
  leur taille et ce qui les cache ;
- l'image pleine résolution n'est demandée qu'une fois la caméra posée, jamais pendant un mouvement.

`window.__expose = 1` donne `window.__exo` aux tests automatisés (`Engine.sonde` : où tombent à l'écran des points fixes, pour
mesurer les sauts ; `Engine.muet` : mesurer sans dessiner).

Les mises en situation des leçons peuvent jouer un petit scénario (`script`, minuté sur le temps du simulateur) : dépasser,
s'arrêter avant un point, changer de voie avec le clignotant, faire repartir un bus, ouvrir une portière, changer un feu
(`'clignotant'` le fait clignoter), faire freiner un usager (`freiner`), changer de caméra (`camera`), retirer les étiquettes
(`etiquettes`) quand elles ne sont plus vraies.

Chaque exercice est décrit dans `content/exercices.json` et joué par une **mécanique** :

| Mécanique | Ce que fait l'élève | Champs |
|---|---|---|
| `examen` | une scène 3D se fige (ou une image), une question façon examen, une ou plusieurs bonnes réponses parmi A à D, puis l’explication | `situations` : `{ q, choix, bonnes, explication, env, meteo, kmh, camera, compteur, signaux, acteurs, carrefour, giratoire, passage, chevrons, tunnel, rails, marquages, feux }` |
| `feu` | feu orange : freine si l'arrêt est possible, sinon continue | `kmh`, `distances` |
| `priorite` | l'image se fige au carrefour : « Je passe » ou « Je cède » | `scenarios` |
| `depassement` | derrière un véhicule lent : « Je dépasse » ou « Je reste derrière » | `scenarios` |
| `danger` | arrêt sur image : touche tous les dangers, attention aux leurres | `scenes` |
| `eclairage` | allume les bons feux, effet visible en direct | `situations` |

L’examen blanc en situation (onglet S’entraîner, volet Questions) tire 40 situations au hasard parmi toutes les situations d’examen : 20 secondes chacune, correction à la fin, réussite à 35 sur 40.

**Les défis tiennent sur une seule planche** (25 décembre 2026) : la question, le geste et le verdict y sont, rien ne s'écrit plus sur la route, il n'y a plus de compte
à rebours, et la planche garde sa hauteur du début à la fin. Au feu orange, un feu à la fois : le premier passe au ralenti, l'image s'arrête, et le verdict dit ce
qui vient de se passer (« Il fallait continuer » si l'on a freiné trop près). Aux croisements, on roule trois à cinq secondes, puis on décide. Quitter un défi
arrête la voix et la scène, et ramène à la liste « Défis 3D ».

Chaque exercice compte 10 situations (10 feux, 10 scénarios, 10 scènes…). Les exercices de pilotage (freiner à temps,
conduire aux pédales, garder ses distances, réflexe panneaux) ont été retirés : ils ne préparent pas aux questions du code.

Environnements : `ville`, `route`, `autoroute`. Météo : `jour`, `pluie`, `brouillard`, `nuit`, `neige`.

Exemple de scénario de priorité :

```json
{ "titre": "Pas de panneau", "contexte": "Une voiture arrive par la droite.", "ctrl": "aucun", "kmh": 30,
  "acteurs": [{ "depuis": "droite", "role": "prioritaire", "kmh": 30 }], "bonne": "ceder",
  "explication": "Aucun panneau, aucun feu : priorité à droite." }
```

`ctrl` : `aucun`, `stop`, `cedez`, `prioritaire`, `feu-vert`, `feu-rouge`, `feu-clignotant`, `giratoire`. `depuis` : `droite`, `gauche`, `face`, `pieton`, `derriere` (véhicule d'urgence), `anneau` (giratoire). `role` : `prioritaire` ou `cede`.

Les distances suivent ce qu'on enseigne au code : environ 1 seconde de réaction et un freinage plus long d'environ moitié sur sol mouillé.

## Ajouter un cours

Crée `content/cours/36-croisement.json`, puis ajoute son `id` dans `content/parcours.json`, à l'endroit où il doit être appris. Son `ordre` est sa place dans cette liste : décale celui des cours qui suivent (le build dit lesquels). Le titre tient sur une ligne : 24 lettres au plus.

```json
{
  "id": "croisement",
  "ordre": 11,
  "theme": "circulation",
  "titre": "Croiser et dépasser",
  "accroche": "la bonne distance au bon moment",
  "resume": "Une phrase qui donne envie, affichée sur la fiche du cours.",
  "affiche": ["B14:90", "AB6"],
  "chapitres": ["Croiser", "Dépasser"],
  "series": ["serie-croisement"],
  "memo": [{ "panneau": "B14:90", "texte": "Ce qu'il faut retenir", "tag": "90 km/h" }],
  "scenes": [
    { "type": "titre", "ch": 0, "eyebrow": "Cours 11", "titre": "Croiser et dépasser", "dire": "Texte lu par la voix." }
  ]
}
```

Chaque scène a un `type`, un chapitre `ch` (à partir de 0) et un texte `dire`. La voix lit `dire` phrase par phrase, et les sous-titres suivent.

| Type | Ce qui se passe | Champs |
|---|---|---|
| `titre` | Titre plein écran pendant que la voiture roule | `eyebrow`, `titre`, `sous`, `vitesse` |
| `defile` | Des panneaux défilent vite, puis un grand chiffre apparaît | `panneaux`, `grand`, `texte` |
| `famille` | Les panneaux sortent de la route et la forme se trace en néon | `famille`, `forme`, `regle`, `panneaux`, `puce`, `barre`, `couleur` |
| `panneaux` | Des panneaux présentés avec un titre libre | `eyebrow`, `titre`, `panneaux`, `etiquettes`, `puce` |
| `chiffres` | De grands chiffres à l'écran | `eyebrow`, `titre`, `items: [["110","km/h","autoroute"]]`, `vitesse` |
| `reperes` | Des repères lumineux posés sur la route à X mètres | `eyebrow`, `titre`, `reperes: [[27,"Réaction · 27 m"]]`, `puce` |
| `touche` | Question : on touche le bon panneau dans la scène 3D | `question`, `panneaux`, `bonne`, `bien`, `mal`, `revoir` |
| `quiz` | Question à choix pendant la vidéo | `question`, `choix`, `bonne`, `bien`, `mal`, `revoir` |
| `fin` | Écran de fin | `eyebrow`, `titre`, `stats: [["7","règles"]]` |

`revoir` est l'index de la scène où renvoyer l'élève s'il se trompe. Valeurs possibles de `forme` : `tri`, `triBas`, `cercle`, `carre`, `octo`, `losange`. Valeurs possibles de `famille` : `danger`, `interdiction`, `obligation`, `indication`, `priorite`, `fin`, `temporaire`, `localisation`.

**Nouveau type de scène** : ajoute une entrée dans `src/app/scenes.js`. Le build la reconnaît automatiquement.

## Ajouter des questions et une série

Dans `content/questions/*.json` :

```json
{ "id": "c01", "cours": "croisement", "type": "qcm", "panneaux": ["B14:90"],
  "q": "Sur cette route, je roule au maximum à :", "choix": ["80 km/h", "90 km/h"], "bonnes": [1],
  "explication": "Le panneau fixe la limite : 90 km/h." }

{ "id": "c02", "cours": "croisement", "type": "association", "q": "Associe chaque panneau à son sens.",
  "paires": [["B6a1", "Stationnement interdit"], ["B6d", "Arrêt et stationnement interdits"]],
  "explication": "…" }
```

- `panneaux` est facultatif. Avec, la question s'affiche au bord d'une route en 3D ; sans, le fond est neutre.
- Plusieurs bonnes réponses : `"bonnes": [0, 1]`. L'app affiche alors « 2 réponses attendues ».

Puis, dans `content/series.json` :

```json
{ "id": "serie-croisement", "titre": "Croiser et dépasser", "cours": "croisement", "questions": ["c01", "c02"] }
```

Toutes les questions alimentent automatiquement l'examen blanc et les révisions.

## Scènes de cours en plus

- `liste` : des étapes ou des règles qui apparaissent une à une (`items` : textes ou `[titre, détail]`).
- `situation` : une mise en situation dans le simulateur, avec décor, météo, usagers et étiquettes :

```json
{ "type": "situation", "eyebrow": "Usagers vulnérables", "titre": "Un cycliste devant toi",
  "env": "route", "kmh": 20, "camera": "poursuite", "ligne": "continue",
  "acteurs": [{ "type": "velo", "S": 12, "x": 2.7, "kmh": 20 }],
  "etiquettes": [[0, "1,50 m", "minimum hors agglomération"]], "dire": "…" }
```

Caméras : `cockpit`, `poursuite`, `drone`, `haut`, `cote`. Acteurs : `voiture`, `velo`, `moto`, `pieton`, `enfant`, `bus`, `camion`, `tracteur`, `tram`, `biche`, `ambulance`, `triangle`, `portiere`, `feu`, `ballon`. `S` = mètres devant, `x` = position latérale (notre voie est à 1,75), `kmh` négatif = en sens inverse.

Décor en plus : `carrefour` (nombre ou `{ "S", "forme": "T-droite" | "T-gauche", "ligne": "feu" | "stop" | "cedez" }`), `giratoire`,
`passage`, `rails` (voie de tramway en travers), `tunnel`, `maisons`, `chevrons`, `signaux` (`[panneau, S, x, taille, panonceau]`) et `marquages`
(`[S, x, type]` : `tout-droit`, `gauche`, `droite`, `tout-droit-gauche`, `tout-droit-droite`, `rabat-droite`, `rabat-gauche`, `bus`).
Une rue à sens unique à deux voies : `env: "ville"`, le panneau `C12`, et notre voiture à `voie: -1.75` ou `1.75`.

## Conduire : apprendre à conduire, en boîte auto ou manuelle

Un onglet à part, sans une seule question. La boîte se choisit à l'arrivée (« Auto ou manuelle ? »), se change dans l'onglet et dans le profil ; elle est rangée dans `conduite.boite`. Elle change les leçons (13 en manuelle, 12 en auto), les pédales, le levier et les phrases. Les leçons suivent le même chemin que le code, en trois étapes : les bases, se garer, manœuvrer ; puis le **permis blanc**.

Chaque leçon se fait en trois fois : **on regarde Plot** (les manœuvres seulement), **on le fait avec lui**, puis **sans aide** (bilan de trois à cinq lignes, de une à trois étoiles). Qui conduit déjà va droit à « Sans aide » depuis l'onglet.

**« S'installer »** ouvre le chemin (`installer.js`, `installer-core.js`) : au doigt, on règle le siège, le rétro du milieu, les deux rétros de côté (de vrais reflets), puis on tire sa ceinture. L'image suit le doigt dans les trois rétros (`GAIN`). Guidé, chaque réglage trouvé reste deux secondes à l'écran, le temps de dire où il se fait dans une vraie voiture. Sans aide, avec « Prêt à partir » : le bilan dit chaque erreur et dans quel sens la corriger (`conseil`), et « Corriger » garde ce qui est bon.

**Le permis blanc** (`lancePermis`, dans `auvolant.js`) : quatre exercices tirés au sort (s'installer, l'arrêt, une place, une manœuvre), sans aide, une seule chance. Il en faut trois. La première faute arrête l'exercice, avec sa cause, et on passe au suivant. Perdu avant la fin, on le dit tout de suite : « Repasser », ou « Finir quand même ». On confirme avant de quitter. À l'arrêt de précision, la voiture roule déjà : c'est l'élève qui donne le départ, en touchant la route.

**On comprend quoi faire, et rien ne va trop vite** (Elisa, 25 décembre 2026 : « on comprend pas trop ce qu'on doit faire, ça va trop vite » ; dix élèves simulés ont essayé, leurs remarques sont dans `tests/guide.test.mjs`) :

- **avec Plot** : un geste à la fois. Une seule commande répond, un doigt orange la montre, les autres s'endorment, et le temps s'arrête tant que le geste n'est pas commencé ;
- **pour se garer**, une seule grande pédale : on la tient, la voiture roule au pas ; on la lâche, elle s'arrête. Les vraies pédales viennent après, si on veut ;
- **sans aide**, des lignes bleues montrent où ira la voiture ; elles s'effacent quand la leçon est réussie. « Aide-moi » donne le geste du moment ;
- **une seule erreur à la fois** (`erreur`) : la cause exacte (`pourquoi`, `causeCale` : « Volant tourné trop tôt », « Tu as reculé 2 m trop loin »), ce qu'il faut faire, et rien d'autre tant qu'on n'a pas agi. Une manœuvre mal partie n'a qu'une issue, « Reprendre » (`reprend`) : tout le reste s'endort, plus rien ne bouge, et la voiture revient au dernier bon endroit. Si la faute vient du trajet d'avant (avancé trop loin, braqué trop tard), c'est ce trajet-là qu'on refait (`S.refaire`) ;
- **l'allure** (`allure`) : tout droit en avant, elle ne fait pas attendre ; près des autres voitures, elle va au pas. Chaque phrase reste le temps d'être lue, même quand le geste est déjà fait ;
- **un coup de pouce invisible** (`aimant`) : volant au bon cran et voiture à moins de 95 cm du bon chemin, elle y glisse doucement. Au doigt, personne ne vise à 25 cm près ;
- **là où l'on peut rouler** : `aires` dans `lecons.js`, une par manœuvre (`horsAire`). Le test vérifie que tout le bon chemin y tient ;
- **le haut-parleur** fait répéter la phrase et le conseil ; le bilan se réécoute aussi. C'est vrai partout où la voix parle : « Réécouter » est sur les pratiques et sur le verdict des défis ; pour couper la voix, le haut-parleur du bandeau. Les écarts sont en mètres (« Il manquait 3 m »).

Sans aide, il faut avoir regardé derrière soi (« Regarder », au bas de l'image), un piéton peut passer, et Plot freine avant qu'on touche quoi que ce soit.

| Fichier | Ce qu'il fait |
|---|---|
| `src/engine/conduite-core.js` | la voiture, sans image : braquage (10,5 m entre trottoirs), embrayage qui patine, calage, boîte auto qui avance seule, pente, distances |
| `src/app/lecons.js` | les leçons : décor, gestes, repères, phrases pour chaque boîte, bilan. Les trajectoires sont calculées, jamais dessinées à la main |
| `src/engine/ressenti.js` | ce que le corps et la main sentent, sans image : l'avant qui plonge ou se lève, le roulis, la tête, le tremblement avant de caler, les crans du volant |
| `src/engine/piste.js` | la piste en 3D : parking, rue, carrefour, ville, route, côte ; la vue d'en haut, la vue du siège, les vrais rétroviseurs |
| `src/engine/habitacle.js` | l'intérieur, vu du siège : planche de bord, compteurs qui marchent, volant qui tourne avec les mains dessus, siège et rétros réglables, ceinture |
| `src/app/vibre.js` | les vibrations (voir plus bas) |
| `src/app/commandes.js` | le volant, les pédales (elles viennent au doigt, restent où on les laisse, sauf l'accélérateur ; deux à la fois), la grande pédale, le levier, le frein à main, le doigt qui montre |
| `src/app/auvolant.js` | l'onglet, les trois étapes, les erreurs et « Reprendre », le bilan, le choix de la boîte |
| `tests/piste.test.mjs`, `tests/ressenti.test.mjs`, `tests/guide.test.mjs` | rien n'est touché, les repères tombent juste, les phrases suivent la boîte ; les sensations restent justes et jamais brutales ; on comprend quoi faire et on a le temps |

**Au volant.** Dans les leçons sur route (`siege: true`), on conduit de sa place ; pour se garer, on commence vu d'en haut. Le bouton en haut à droite change de vue, et le choix est gardé sur la route (`conduite.dehors`). Le bruit du moteur, des pneus et des freins est fabriqué dans `sound.js` (`moteur`, `regime`, `roule`), assez haut pour un haut-parleur de téléphone.

**Les vibrations**, selon l'appareil :

| Où | Ce qu'on sent |
|---|---|
| l'app installée sur l'iPhone (Capacitor) | tout : force, rythme, l'embrayage qui mord, le tremblement avant de caler |
| Android, dans le navigateur | tout, avec un moteur moins précis |
| iPhone, dans Safari, iOS 18 à 26.4 | de petits coups secs, sans réglage de force |
| iPhone, dans Safari, iOS 26.5 et après | un petit coup par toucher, et des crans tant que le doigt bouge sur une pédale ou sur le volant |

Safari n'a pas de vibration : on passe par l'interrupteur système (`<input type="checkbox" switch>`), avec `src/vendor/vibration/drag.js` (licence MIT). Le réglage « Vibrations » du profil coupe tout ; il ne s'affiche que si l'appareil peut vibrer.

Ajouter une manœuvre : une fonction dans `lecons.js` qui rend un décor, une pose de départ et une suite de gestes (`vol`, `va`, `rap`, `oeil`). Le test vérifie seul la marge avec les voitures (25 cm) et le trottoir (20 cm).

Chiffres vérifiés en décembre 2026 (ministère de l'Intérieur, Codes Rousseau) : 13 h de conduite minimum en boîte auto, 20 h en manuelle, 7 h de formation pour passer de l'auto à la manuelle. L'application ne remplace pas ces heures.

## Ce que propose l'accueil, et la mémoire (relecture de trente spécialistes simulés)

Rapports et décisions : `gen/trente-specialistes/` (une IA a joué les rôles ; aucun vrai élève).

- `src/app/suite-core.js` : **quoi proposer**, selon l'élève. Un titre, un bouton plein au plus. Ordre : l'examen tout proche, ce qui est commencé,
  « c'est fait », le retour d'une absence, la pratique ratée la veille, le rappel du jour, le planning, la pratique d'un cours vu, le cours, l'examen blanc.
- `src/app/niveau-core.js` : **quand revoir** une question (1, 3, 7, 21 jours du calendrier ; on ne monte que si la date est arrivée), **le score probable**
  (« entre 33 et 38 », jamais un pourcentage de chances), et **le tirage d'un examen blanc** par thème.
- `gen/double_commande.py` : **la double commande**. Une ligne par situation : les réponses fausses où la voiture irait trop loin, et le geste
  (`passe`, `colle`, `serre`). Dans le contenu : `"si": { "k": [1, 2], "g": "passe" }`. La voiture ne touche jamais rien : un test le vérifie.
- `src/app/neige.js` : la première minute. `SIM.enneige(panneau, 0.7)` couvre un panneau de neige ; `.glisse()` la fait tomber.

## Panneaux disponibles

`A14 A1a A3 A3b A2b A4 A7 A13a A13b A15b A17 A21 AK14 AK5 AB1 AB2 AB25 B0 B1 B3 B14 B2a B6a1 B6d B211 B21a1 B22a B30 B40 B33 B31 B51 C12 C20a C1a C107 C108 EB10 EB20 AB3a AB4 AB6 AB7 B15 C18 B6a2 B6a3 B6b3 C118 X_PAN1 X_PAN2 X_DBLEU X_DVERT X_DBLANC X_DJAUNE`

Certains panneaux prennent un paramètre :

- `B14:90` : limitation à 90
- `B33:70` : fin de limitation à 70
- `EB10:LYON` : entrée d'agglomération avec le nom de la ville
- `M:150 m` : un panonceau, seul (dans une loupe)

Pour ajouter un panneau, ajoute son dessin dans `DRAW` et son nom dans `META`, dans `src/app/signs.js`.

## Build, tests et mise en ligne

```bash
npm install
npm run check      # build + tests
```

`npm run build` reconstruit `docs/index.html`, puis `npm test` lance les tests. Pour mettre en ligne, il suffit de pousser sur la branche `main` : GitHub Pages sert le dossier `/docs`.

Le build bloque si le contenu a une erreur, et indique le fichier et la scène en cause. Par exemple :

```
✗ 3 problème(s) dans le contenu :
  - content/cours/05-alcool.json scène 1 (chifres) : type inconnu. Types disponibles : titre, defile, …
  - content/cours/05-alcool.json scène 2 (chiffres) : panneau inconnu « B99 »
  - Série serie-panneaux : question inconnue « p99 »
```

## Lancer sur iPhone

```bash
npx cap add ios
npm run ios        # build, synchronise et ouvre Xcode
```

Dans Xcode : choisis ta Team dans *Signing & Capabilities*, puis lance avec ▶.

Pour tester dans un navigateur : `npm run serve`, puis ouvre http://localhost:5173, ou ouvre directement le site GitHub Pages.

## Pour passer à des centaines de cours

1. **Contenu en ligne** : le format JSON ne change pas. Il suffit de le charger depuis Supabase dans `src/app/content.js`. C'est le seul fichier qui sait d'où vient le contenu. Tu peux publier un cours sans republier l'app.
2. **Production assistée** : faire écrire des brouillons de cours et de questions par l'API Claude dans ce format, puis les passer au build pour vérifier les références. Une relecture humaine reste indispensable, parce que la règle de droit doit être exacte.
3. **Voix studio** : générer `dire` phrase par phrase avec ElevenLabs. Le lecteur avance déjà phrase par phrase.
4. Remplacer `localStorage` par `@capacitor/preferences` (même interface `get`/`set` dans `util.js`).
