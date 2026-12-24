# Rapport de l'examinateur : « Pare-Brise »

Règles jugées au 24 décembre 2026. Tout le texte a été lu (35 cours, banque, pratique, « Ce qui a changé », lexique, examen, panneaux) et toutes les planches d'images ont été regardées. Rien n'a été modifié dans le projet.

**Comment lire** : `c:i` = cours (à partir de 0) : écran. `[n]` = situation n de la pratique 3D (à partir de 0). « Sûr » = règle contrôlée en ligne pendant cette relecture, et texte ou scène relus dans les fichiers. Limite : legifrance.gouv.fr a refusé mes lectures directes ; les règles ont été contrôlées par Service Public, justice.fr, le Cerema, l'Assemblée nationale, le JO ou des extraits de recherche. Quatre numéros d'article sont cités de mémoire et restent à relire : R415-4 (S1), R411-28 (S5), R110-2 pour E1 et pour S10. CR = Code de la route. IISR = instruction sur la signalisation routière.

**Bilan** : 16 erreurs, 13 scènes, 12 manques, 7 points de façon d'examen.

---

## 1. ERREURS (16)

### E1. L'explication dit le contraire de la bonne réponse — FAUX, sûr
- **Où** : question `p03` (`content/questions/panneaux.json`), panneau B6d, la croix. Bonne réponse : « Non » (juste).
- **Texte actuel** : « Oui : une seule barre, c'est le stationnement qui est interdit. Tu peux t'arrêter un instant pour déposer quelqu'un… »
- **Problème** : c'est l'explication de `p02`, copiée. Le panneau a deux barres, et la réponse est Non.
- **Remplacer par** : « Non : la croix interdit l'arrêt et le stationnement, même un instant. Avec une seule barre, tu pourrais t'arrêter pour déposer quelqu'un. »
- **Source** : IISR 4e partie, panneau B6d ; CR R110-2 (arrêt, stationnement). Le cours 8:2 dit déjà la bonne règle.

### E2. « Panneau A… Panneau B… » alors que les réponses sont mélangées — FAUX, sûr
- **Où** : pratique, `p-panneaux` [10] (p08) et [12] (p10), `p-vitesses` [9]. Vu à l'écran (planche `01-panneaux-4`, question 11) : A est le rond bleu, et l'explication dit « Panneau A, un triangle ».
- **Problème** : `ordreChoix` change l'ordre à chaque fois. L'explication nomme donc le mauvais panneau une fois sur deux.
- **Remplacer par** :
  - p08 : « Le triangle annonce un virage : c'est un danger. Le rond bleu, lui, t'oblige à tourner à droite. »
  - p10 : « Le rond rouge avec une barre blanche, c'est le sens interdit : une interdiction. Le carré bleu, sens unique, donne une indication. Ils se ressemblent, la forme les sépare. »
  - p-vitesses [9] : « L'entrée en agglomération, c'est le rectangle blanc bordé de rouge, avec le nom de la ville. Le panneau rond, lui, limite la vitesse. »
- **Source** : `src/app/util.js` ligne 9, `src/app/exos.js` ligne 608. Dans la banque, « Celui de gauche / de droite » reste bon : les panneaux n'y bougent pas.

### E3. Le giratoire annoncé, « sans cédez-le-passage c'est la priorité à droite » — TROMPEUR, sûr
- **Où** : 2:5 et lexique « Giratoire ».
- **Texte actuel** : « Ce triangle avec trois flèches en cercle annonce un rond-point : au code, on dit un giratoire. À l'entrée, il y a presque toujours un cédez le passage. Sans lui, c'est la priorité à droite, mais c'est très rare. »
- **Problème** : si ce triangle (AB25) est là, tu cèdes à ceux de l'anneau. La priorité à droite ne vaut que pour le rond-point **non annoncé**. Giratoire et rond-point sont deux choses différentes, et l'examen peut jouer dessus.
- **Remplacer par** :
  - 2:5 : « Ce triangle avec trois flèches en cercle annonce un giratoire. À l'entrée, un cédez le passage : tu laisses passer ceux qui tournent déjà. Ils arrivent de ta gauche. Ni ce triangle, ni cédez le passage ? C'est un vrai rond-point : priorité à droite. C'est très rare. Ton réflexe à l'entrée ? Un regard à gauche. »
  - Lexique : « Un carrefour en rond, annoncé par le triangle aux trois flèches : à l'entrée, tu laisses passer ceux qui y tournent déjà. Sans ce triangle ni cédez-le-passage, c'est un rond-point : priorité à droite, très rare. »
- **Source** : CR R415-10 et R110-2 ; [réponse ministérielle 35777](https://questions.assemblee-nationale.fr/dyn/13/questions/QANR5L13QE35777.pdf).

### E4. « 90 : seulement si un panneau le dit » — À PRÉCISER, sûr
- **Où** : 1:3 (voix et tableau), fiche du cours 2, `v09` et `p-vitesses` [8].
- **Texte actuel** : « 90 | km/h | seulement si un panneau le dit » ; question : « Sur une route à double sens, sans séparateur au milieu, la vitesse maximale est : »
- **Problème** : avec deux voies dans le même sens, la limite est 90 sur ces voies (80 sous la pluie). La question `v09` devient discutable.
- **Remplacer par** :
  - Ajouter en 1:3 : « Autre cas : deux voies dans ton sens, rien au milieu. Sur ces voies-là, c'est 90, et 80 sous la pluie. »
  - Fiche : « 80 km/h · 90 si un panneau le dit, ou s'il y a deux voies dans ton sens »
  - v09 : « Sur une route à double sens, une voie par sens, sans séparateur au milieu, la vitesse maximale est : »
- **Source** : CR R413-2 ; [Service Public F19460](https://www.service-public.gouv.fr/particuliers/vosdroits/F19460).

### E5. Autoroute limitée à 110 : la baisse à 100 n'est jamais dite — À PRÉCISER, sûr
- **Où** : 1:4, 1:6, 9:4, fiches des cours 2 et 10.
- **Texte actuel** : « 110 sous la pluie ou en probatoire ».
- **Problème** : sur une autoroute déjà à 110 (fréquent près des villes), c'est 100 sous la pluie et en probatoire. Un élève qui a retenu « autoroute = 110 » répond faux.
- **Ajouter** (1:4, et reprendre en 1:6) : « Autoroute déjà limitée à 110 ? Alors c'est 100. »
- **Source** : CR R413-2 et R413-5 ; [Service Public F19460](https://www.service-public.gouv.fr/particuliers/vosdroits/F19460).

### E6. Alcool : « le taux maximal est de 0,5 » — À PRÉCISER, sûr
- **Où** : `a01`, `a02`, `ex-05` [2] et [3], `pp20-3`.
- **Texte actuel** : « Avec un permis définitif, le taux d'alcool maximal dans le sang est de : » → « 0,5 g/L ».
- **Problème** : à 0,5 pile (0,2 en probatoire), tu es déjà en infraction. Le cours dit bien « Dès 0,5 » : la question le contredit.
- **Remplacer par** :
  - a01 : « Avec un permis définitif, je suis en infraction à partir de : »
  - a02 : « En permis probatoire, je suis en infraction à partir de : »
  - a02, explication : « 0,2 g/L : un seul verre peut suffire à l'atteindre. Si tu conduis, tu ne bois pas. »
  - pp20-3, réponse : « je suis en infraction dès 0,2 g/L d'alcool » ; explication : « Deux bonnes réponses : l'infraction commence à 0,2 gramme d'alcool par litre de sang, et le disque « A » est obligatoire à l'arrière. Sur autoroute, c'est 110, pas 130. »
- **Source** : CR R234-1 ; [Service Public F36485](https://www.service-public.gouv.fr/particuliers/vosdroits/F36485) (« supérieur ou égal »).

### E7. Deux traits de bande d'arrêt d'urgence = 90 m, pas 100 — chiffre À PRÉCISER, sûr
- **Où** : 3:5, voix et étiquette de l'image 3.
- **Texte actuel** : « Ces 2 traits font environ 100 mètres » ; « 2e trait | 100 m environ en tout ».
- **Problème** : un trait, un vide, un trait = 39 + 13 + 39 = 91 m.
- **Remplacer par** : « Ces 2 traits, avec l'espace entre eux, font environ 90 mètres : plus que 2 secondes, même à 130. » ; étiquette « 90 m environ en tout ».
- **Source** : [IISR 7e partie, type T4](https://equipementsdelaroute.cerema.fr/IMG/pdf/iisr_7epartie_vc_20250404.pdf) ; [réponse ministérielle 25185](https://questions.assemblee-nationale.fr/dyn/11/questions/QANR5L11QE25185.pdf).

### E8. À 50 km/h : 29 m au cours 15, 25 m au cours 4 — TROMPEUR, sûr
- **Où** : 14:5, 3e plan (`content/cours/15-nuit-eclairage.json`, bandes « reac 15 / frein 14 »).
- **Texte actuel** : « À 50 km/h | 15 m de réaction » puis « 14 m | arrêté dans la lumière ».
- **Problème** : 15 + 14 = 29 m. Le cours 4 enseigne 25 m (15 + 10). Deux chiffres pour la même question.
- **Remplacer par** : frein 10 ; étiquette « 10 m | arrêté dans la lumière ».
- **Source** : écran 3:2 de l'appli (« Arrêt : 25 m »). Repère d'école, pas une valeur légale.

### E9. Limiteur : « pas plus, même en appuyant » — TROMPEUR, sûr
- **Où** : 23:1, étiquette ; même idée dans `ac24-1` (« m'empêche de dépasser la vitesse choisie »).
- **Texte actuel** : « Limiteur : 110 | pas plus, même en appuyant ».
- **Problème** : en appuyant à fond, tu dépasses la vitesse réglée. C'est prévu pour les urgences, et l'examen peut le demander.
- **Remplacer par** : étiquette « Limiteur : 110 | il t'évite d'aller plus vite » ; ajouter à la voix : « En cas de danger, appuie à fond : tu peux dépasser cette vitesse. » ; `ac24-1`, fin d'explication : « Appuyer à fond permet de le dépasser. »
- **Source** : [notice Volvo S90](https://www.volvocars.com/fr/support/car/s90/article/b3f11ed27f35d58cc0a8015162788437/) (une marque ; le geste exact dépend de la voiture).

### E10. Une ambulance présentée comme véhicule prioritaire — TROMPEUR, sûr
- **Où** : `x-priorites-2` [4] et [8].
- **Texte actuel** : [4] « Une ambulance arrive, gyrophares allumés. » ; [8] titre « Pompiers à droite », mais le véhicule montré est une ambulance.
- **Problème** : le cours 14 enseigne qu'une ambulance privée n'est pas prioritaire. Et la sirène à deux tons, qui fait la règle, n'est pas dans l'énoncé.
- **Remplacer par** : [4] « Le SAMU arrive derrière toi, feux bleus et sirène à deux tons. » ; [8] mettre un camion de pompiers, contexte « Ton feu est vert. Des pompiers arrivent par la droite, feux bleus et sirène à deux tons. »
- **Source** : CR R311-1 (6.5 et 6.6) et R415-12 ; [Codes Rousseau, véhicules prioritaires](https://public.codesrousseau.fr/conseils-pratiques/906-V%C3%A9hicules-prioritaires-:-que-dit-le-Code-de-la-route-?.html).

### E11. B3 : « tous les véhicules, sauf les deux-roues » — À PRÉCISER, sûr
- **Où** : `d08-2`, sa reprise en pratique 08, fiche du cours 8.
- **Problème** : le panneau vise les véhicules **à moteur**. Un attelage de chevaux peut être dépassé.
- **Remplacer par** : « tous les véhicules à moteur, sauf les deux-roues » ; fiche : « Interdit de dépasser un véhicule à moteur, sauf un deux-roues ».
- **Source** : IISR 4e partie, B3 ; [liste des panneaux, Cerema](https://equipementsdelaroute.cerema.fr/IMG/pdf/01-panneaux_iisr_juin2022_cle26b686.pdf).

### E12. Trottinette à Paris : le gilet manque — À PRÉCISER, sûr
- **Où** : « Ce qui a changé », 7 août 2026 ; fiche du cours 12 (« Casque à trottinette »).
- **Texte actuel** : « Il y est obligatoire. Dans d'autres départements aussi, sur décision du préfet. »
- **Problème** : la règle demande aussi un gilet ou un équipement réfléchissant.
- **Remplacer par** : « Le casque y est obligatoire, avec un gilet ou un équipement réfléchissant. Dans d'autres départements aussi, sur décision du préfet. »
- **Source** : [Service Public A19037](https://www.service-public.gouv.fr/particuliers/actualites/A19037).

### E13. « Le losange n'existe qu'en jaune » : périmé depuis le 25 novembre 2026 — FAUX, sûr
- **Où** : `src/app/decoder.js` ligne 27 ; « Ce qui a changé » (aucune entrée) ; décodeur « carré bleu » : « il n'interdit rien et n'oblige à rien ».
- **Problème** : l'arrêté du 6 novembre 2026 crée des panneaux avec un losange blanc sur carré bleu (C118, C119) et le losange blanc au sol, pour les voies réservées. Et ce carré bleu-là impose bien une règle.
- **Remplacer par** :
  - Décodeur, losange : « Un panneau en losange est toujours jaune : route prioritaire, ou barré quand elle s'arrête. Un losange blanc sur un carré bleu, c'est une voie réservée. »
  - Décodeur, carré bleu : « Il te renseigne. Quelques-uns annoncent aussi une règle : une autoroute, une voie réservée. »
  - Nouvelle entrée 2026 : date « 25 novembre 2026 » ; titre « Un losange blanc pour les voies réservées » ; texte « Sur un carré bleu, ou peint au sol : une voie réservée, souvent au covoiturage. Seul à bord, tu n'y vas pas, sauf si le panneau t'y autorise. » ; source « Arrêté du 6 novembre 2026 » ; cours `placement-chaussee`.
- **Source** : [arrêté au JO du 24 novembre 2026](https://blog.landot-avocats.net/wp-content/uploads/2026/11/arrete-circulation-JO-20261124.pdf).

### E14. Le tram vient de droite, la mauvaise réponse dit « de ma gauche » — TROMPEUR, sûr
- **Où** : `ex-32-02` (`p-intersections-complexes` [1]).
- **Texte actuel** : « Passer : il vient de ma gauche ». Dans la scène : tram `x: 24, vx: -8`, donc il vient de la droite.
- **Problème** : la réponse est fausse à l'œil nu. La question ne teste plus la règle : un tram passe même s'il vient de gauche.
- **Remplacer par** : tram en `x: -24, vx: 8`. Explication : « Le tramway est prioritaire, même s'il vient de ta gauche. Il ne peut pas t'éviter : laisse-le passer, et ne t'arrête jamais sur ses rails. »
- **Source** : CR R422-3 ([rappel de la règle](https://www.lemondedudroit.fr/secteurs/289-transports/90356-priorite-au-tramway-2.html)) : le tram passe d'abord, sauf feu, stop ou agent contraire. La scène n'en montre pas. Vérifier que les aides de fin suivent le tram.

### E15. Brouillard épais : trois feux exigés, alors que deux sont seulement permis — À PRÉCISER, sûr
- **Où** : `x-eclairage` [3], `bons: croisement, brouillardAv, brouillardAr`.
- **Problème** : les feux de brouillard, avant et arrière, **peuvent** être utilisés ; ils ne sont pas obligatoires. Le cours 14:4 le dit bien pour l'avant (« remplacent ou complètent »). Un élève qui allume seulement les feux de croisement est compté faux.
- **Remplacer par** : garder `croisement` dans `bons`, mettre `brouillardAv` et `brouillardAr` dans `permis`. Explication : « Par brouillard épais : feux de croisement. Ajoute les feux de brouillard avant pour mieux voir, et celui de l'arrière pour être vu. Ils sont permis, pas obligatoires. »
- **Source** : CR R416-7 ; [Bison Futé, brouillard](https://www.bison-fute.gouv.fr/IMG/pdf/v2_Brouillard.pdf) ; [réponse ministérielle 22401](https://questions.assemblee-nationale.fr/dyn/14/questions/QANR5L14QE22401.pdf).

### E16. « Il » pour une voiture — détail, sûr
- **Où** : `d08-6` et pratique 08 [5].
- **Texte actuel** : `d08-6` « Par la droite, parce qu'il tourne à gauche et s'est déporté. » ; [5] « Par la droite. Il a mis son clignotant à gauche et s'est décalé pour tourner… »
- **Problème** : la question parle d'« une voiture ».
- **Remplacer par** : « … parce qu'elle tourne à gauche et s'est déportée. » ; « Elle a mis son clignotant à gauche et s'est décalée pour tourner… »

---

## 2. SCÈNES (13)

### S1. Deux voitures tournent à gauche : l'image montre l'inverse de la voix — FAUX, sûr
- **Où** : 31:3.
- **Voix** : « vous vous croisez d'abord… puis chacun tourne derrière l'autre ».
- **Image** : elles tournent l'une **devant** l'autre, nez à nez au centre. Dans le script, tu coupes l'axe à S ≈ 44,3 et l'autre à S ≈ 47,7. Il faut l'inverse.
- **Correction** : faire suivre aux voitures les flèches déjà dessinées. Toi : `[[39,1.75],[44.6,1.4],[47.2,-0.9],[47.75,-5]]`. L'autre : `[[53,-1.75],[47.6,-1.5],[44.9,0.6],[44.25,4.6]]`. Ne tourner qu'après s'être croisés.
- **Source** : CR R415-4.

### S2. Croix de Saint-André sur des passages à niveau avec barrières — FAUX, sûr
- **Où** : 16:0, 16:1, pratique 17 [0], [3], [4], et la loupe du feu.
- **Problème** : la croix signale un passage **sans** barrières. L'examen demande la différence.
- **Correction** : enlever la croix partout, sauf dans la scène du passage sans barrières (A8).
- **Source** : [dépliant, préfecture du Puy-de-Dôme](https://www.puy-de-dome.gouv.fr/contenu/telechargement/24154/201303/file/SR_PN_Dépliant_2021_BD.pdf).

### S3. « Le jaune l'emporte » : la voiture franchit une ligne continue — TROMPEUR, sûr
- **Où** : 0:11, image 2.
- **Problème** : un AK14 (danger) ne donne pas le droit de passer une ligne continue. Le cours 7 dit : on ne la franchit pas.
- **Correction** : ligne discontinue, ou marquage jaune au sol avec des cônes et une flèche de déviation.
- **Source** : CR R412-19.

### S4. « Termine vite » : la voiture se rabat sur la ligne continue — TROMPEUR, à vérifier sur appareil
- **Où** : 6:3, fin (la ligne continue commence à S = 118).
- **Problème** : sur mes captures (sans la voix), elle se rabat quand la ligne continue a déjà commencé.
- **Correction** : reculer le début de la continue (vers S = 200), ou rabattre plus tôt.
- **Source** : CR R412-19.

### S5. L'agent « me fait signe de passer », les bras le long du corps — TROMPEUR, sûr
- **Où** : pratique 06 [7]. Même défaut en 32 [2] : agent sans aucun geste.
- **Problème** : il est de face ou de dos. Le cours 5:1 dit : « De face ou de dos : tu t'arrêtes ». Le geste « signe » existe dans le code, il ne se voit pas à l'image.
- **Correction** : 06 [7] agent de profil, bras qui appelle. 32 [2] agent de face, bras levé.
- **Source** : CR R411-28 ; cours 5:1.

### S6. « Dans un virage serré » : la route est toute droite — TROMPEUR, sûr
- **Où** : pratique 13 [5] (`pl213-3`), camion à peine décalé (`x: -1.2`).
- **Correction** : un vrai virage, et le camion qui mord sur la ligne.

### S7. « Je roule à côté d'un poids lourd » : la voiture est derrière — TROMPEUR, sûr
- **Où** : `ex-13-01` (pratique 13 [0]). Le camion n'a pas de clignotant : c'est ta voiture qui clignote.
- **Remplacer le contexte par** : « Je suis derrière un poids lourd qui va tourner à droite. » Mettre le clignotant droit au camion, l'enlever à ta voiture.

### S8. « Qui peut être caché dans mon angle mort ? » : le cycliste est devant — TROMPEUR, sûr
- **Où** : `ex-30-02` (pratique 30 [1], vélo `S: 8`) et 30 [2] (vélo `S: 6`).
- **Problème** : il est bien visible devant toi au moment de répondre.
- **Correction** : le placer dès la question là où il est à la fin, `S: -2.2, x: 3.8`.

### S9. « La voie de gauche va s'arrêter » : c'est la voie d'en face — TROMPEUR, sûr
- **Où** : `pc31-7` (pratique 31 [8]), route à double sens, une voie par sens.
- **Correction** : deux voies dans ton sens. Sinon, explication : « La route se resserre du côté gauche : ralentis et serre à droite. S'il y a deux voies dans ton sens, celle de gauche va s'arrêter. »
- **Source** : IISR 2e partie, A3b.

### S10. Aire piétonne : le panneau n'autorise personne — TROMPEUR, sûr
- **Où** : 10:5 (3e zone) et `uv11-6` (pratique 11 [7]) : « avec un panneau qui m'autorise à entrer », et B54 seul.
- **Problème** : B54 seul, ta voiture n'entre pas.
- **Correction** : ajouter dessous un panonceau « sauf livraisons » ou « sauf riverains ».
- **Source** : CR R110-2 (aire piétonne : seulement les véhicules de desserte, au pas).

### S11. Giratoire sans cédez-le-passage — TROMPEUR, sûr
- **Où** : pratique 06 [5]. L'explication dit « Au cédez-le-passage du giratoire », et il n'y a aucun panneau.
- **Correction** : ajouter AB3a et sa ligne à l'entrée.

### S12. « Je me place sur la voie de droite » : une seule voie d'entrée — TROMPEUR, sûr
- **Où** : `cf06-3` (pratique 06 [10]). Et AB25 est planté à l'entrée, à la place du cédez-le-passage.
- **Correction** : AB25 avant, AB3a à l'entrée, deux voies d'entrée.

### S13. STOP sans ligne au sol — À PRÉCISER, sûr
- **Où** : 31:1, plan « 3. Les panneaux ».
- **Problème** : le cours 2:4 dit de s'arrêter « à la ligne blanche ». Elle n'y est pas, alors qu'elle est obligatoire au stop.
- **Correction** : bande blanche continue de 50 cm sur ta voie.
- **Source** : [IISR 7e partie, art. 117-4](https://equipementsdelaroute.cerema.fr/IMG/pdf/iisr_7epartie_vc_20250404.pdf).

*Petits détails vus en passant (non comptés)* : étiquettes « À ta droite / À ta gauche » qui restent sur la voiture une fois passée de l'autre côté (0:10, 2:5) ; arrêt au ras du passage piéton (10:1, 10:6).

---

## 3. MANQUES (12, du plus au moins utile à l'examen)

Tous cherchés dans l'ensemble des textes : absents.

1. **Flèche orange clignotante au feu rouge** → cours 6, écran 5:4.
   « Feu rouge, et une flèche orange clignote ? Tu peux passer dans le sens de la flèche, en laissant passer tout le monde, piétons compris. »
   Source : CR R412-30 et R412-32 ; [cours sur les feux](https://www.digischool.fr/cours/les-intersections-avec-feux). Sûr.

2. **Ligne de dissuasion** → cours 7, écran 6:3. Aujourd'hui, l'élève croit que ces traits annoncent toujours une ligne continue.
   « Les mêmes traits, sur une longue distance et sans flèches ? C'est une ligne de dissuasion : tu dépasses seulement un véhicule très lent, comme un tracteur. »
   Source : [IISR 7e partie, type T3](https://equipementsdelaroute.cerema.fr/IMG/pdf/iisr_7epartie_vc_20250404.pdf). Sûr.

3. **Passage étroit : qui passe ?** → cours 8, écran 7:5, avec les deux panneaux B15 et C18.
   « Passage étroit, deux flèches. Rond bordé de rouge : tu laisses passer ceux d'en face. Carré bleu, grande flèche blanche : tu passes en premier. »
   Source : [IISR, B15 et C18](https://equipementsdelaroute.cerema.fr/IMG/pdf/01-panneaux_iisr_juin2022_cle26b686.pdf). Sûr.

4. **Panonceaux** → cours 1, avant 0:12.
   « Un petit panneau blanc sous le grand ? Il précise. 150 m tout seul : c'est dans 150 mètres. 150 m entre deux flèches : ça dure 150 mètres. »
   Source : [arrêté du 24 novembre 1967, M1 et M2](https://equipementsdelaroute.cerema.fr/IMG/pdf/arrete1967_vc_20230411_cle7f6216.pdf) ; [explication M1/M2](https://www.envoituresimone.com/code-de-la-route/cours/circulation/panneaux/panonceaux). Sûr.

5. **Stationnement dangereux** → cours 9, écran 8:4.
   « Près d'un virage, du haut d'une côte, d'un carrefour ou d'un passage à niveau, si on voit mal : c'est dangereux. 135 euros et 3 points. »
   Source : CR R417-9 ; [justice.fr](https://www.justice.fr/fiche/amende-stationnement-interdit-abusif-genant-genant-dangereux). Sûr.

6. **Voie réservée, losange blanc** → cours 31, écran 30:3.
   « Un losange blanc sur un carré bleu, ou peint au sol : une voie réservée, souvent au covoiturage. Seul à bord, tu n'y vas pas, sauf si le panneau t'y autorise : 135 euros. »
   Source : CR R412-7 ; [Service Public A18035](https://www.service-public.gouv.fr/particuliers/actualites/A18035?lang=fr) ; arrêté cité en E13. Sûr. (Certaines voies acceptent les voitures électriques, même seul.)

7. **Couleurs des panneaux de direction** → cours 1, avant 0:12.
   « Pour ta direction, regarde le fond. Bleu : par l'autoroute. Vert : une grande ville. Blanc : tout près. Jaune : une déviation, pour le moment. »
   Source : [cours sur les panneaux de direction](https://www.digischool.fr/cours/panneaux-de-direction-2) (site d'école ; IISR 5e partie non relue). Sûr.

8. **Zone bleue** → cours 9, écran 8:2.
   « Zone bleue : pose ton disque derrière le pare-brise, réglé sur ton heure d'arrivée. Sinon, 35 euros. »
   Source : CR R417-3 ; [Strasbourg, zones bleues](https://www.strasbourg.eu/zones-bleues). Sûr.

9. **Stationnement alterné** → cours 9, écran 8:2.
   « Du 1er au 15, tu te gares du côté des numéros impairs ; du 16 à la fin du mois, du côté pair. On change le dernier jour, entre 20 h 30 et 21 h. »
   Source : CR R417-2 ; [Mobilité Club](https://mobiliteclub.fr/?p=36991). Sûr.

10. **Permis B et remorque** → cours 35, écran 34:1.
    « Le B : une voiture de 3,5 tonnes et 9 places au plus. Avec une remorque de 750 kilos, ou plus si les deux ensemble ne dépassent pas 3,5 tonnes. »
    Source : [justice.fr, permis B](https://www.justice.fr/fiche/vehicules-on-conduire-permis-b). Sûr.

11. **Chargement qui dépasse** → cours 22, écran 21:3.
    « À l'arrière, il peut dépasser de 3 mètres au plus ; au-delà d'un mètre, tu le signales. À l'avant, rien ne dépasse. »
    Source : CR [R312-21](https://content.preventionbtp.fr/legal_prevention/zrJLZLhYvd7zzHAuaDUEh6) et [R312-22](https://content.preventionbtp.fr/pdf/droit_de_la_prevention/article-r312-22-du-code-de-la-route-poids-et-dimensions-des-vehicules.pdf). Sûr.

12. **Klaxon** → cours 33, écran 32:2. Il n'apparaît que dans des mauvaises réponses.
    « En ville, klaxonne seulement en cas de danger immédiat. La nuit, préviens plutôt par un appel de phares. »
    Source : CR R416-1 et R416-2 ; [justice.fr](https://www.justice.fr/fiche/interdit-klaxonner-voiture). Sûr.

---

## 4. FAÇON D'EXAMEN (7)

La règle est juste ; c'est la forme qui s'éloigne de l'examen. Le ton simple peut rester dans la voix : ces points visent surtout les questions.

1. **`dc35-1`** : les réponses « A », « B », « C » sont mélangées sous les lettres A, B, C. À l'écran : « A  B », « B  A ». → « Permis A », « Permis B », « Permis C ».
2. **« Doubler »** dans des questions (`mtp17-3`, `d08-8`, `x-depassement`) : l'examen dit « dépasser ». → « Je peux dépasser : », « Je viens de dépasser un tracteur. »
3. **« Rétroviseur du milieu »** (`d08-8` et pratique 08 [9], `pc21-2` et pratique 21) → « rétroviseur intérieur ». Le cours 30 donne déjà les deux noms.
4. **« Pédale de gauche »** (`pc21-4`) → « pédale d'embrayage » ; **« frein à main »** (`pc21-3`) → « frein de stationnement ».
5. **Feu « orange »** : le Code écrit « jaune ». Ajouter en 5:2 : « À l'examen, tu peux lire « feu jaune » : c'est le même. »
6. **« Rond-point »** donné comme synonyme de giratoire (`r03` et sa reprise, fiche du cours 3, 5:0, 5:5). → `r03` : « Les flèches en cercle : un carrefour giratoire. Dans la vie, on dit souvent « rond-point », mais au code ce n'est pas la même chose. »
7. **« Chauffeur »** (`pl213-1` et pratique 13 [3]) → « conducteur » ; **« place handicapé »** (8:3, 8:4, `ex-09-02`) → « place réservée aux personnes handicapées ».

---

## Cours sans reproche

Rien à redire sur les règles : **14, 16, 18, 19, 22, 23, 25, 26, 27, 28, 29, 33, 34**.
(Certains reçoivent un ajout de la partie 3 : 22 et 33.)

Une seule précision à apporter : cours 5 et 20 (E6), cours 10 (E5). Vocabulaire seulement : cours 21.

## Règles délicates recontrôlées, et justes dans l'appli

- Refus de dépistage : 3 ans et 9 000 €, depuis le 20 août 2026.
- Alcool à partir de 0,8 g/L ou stupéfiants : 3 ans, 9 000 € ; les deux ensemble : 9 points.
- 50 km/h de trop : délit dès la première fois.
- Examen : 40 questions, 35 bonnes réponses, 30 €, inscription la veille au plus tard. La mention « Plusieurs réponses », affichée par l'appli, existe bien à l'examen.
- Crit'Air de 0 à 5.
- Ligne continue : la franchir pour un vélo, une trottinette ou un cyclomobile léger (CR R412-19).
- Inter-files : 50 km/h au plus, 30 si une file est arrêtée, entre les deux files de gauche.
- Ambulance privée : pas prioritaire, mais on facilite son passage.

Appels web utilisés : 40 sur 45.
