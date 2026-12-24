# Relecture UI/UX de Pare-Brise

Relu le 24 décembre 2026 sur la copie figée (http://127.0.0.1:5175/), en 393x852, 375x667 et 430x932, plus « Lecture facile », gros texte (22) et « Réduire les animations ». Les 35 pratiques ont été jouées en entier avec la première réponse cochée. Rien n'a été modifié dans le projet.

Les images de preuve sont dans `ux/preuves/`. « Sûr » : vu dans l'appli et retrouvé dans le code. « À vérifier » : vu, mais la cause ou la solution se discute.

---

## Les 25 points, du plus gênant au moins gênant

### 1. Après une erreur, la bonne réponse devient illisible (questions de cours)
- **Où** : pratique, questions sans route (`.xcard.xqcm`), 116 questions sur 332. Preuve : `01-bonne-reponse-illisible.jpg` (Alcool 1, 2 et 4 ; Sécurité des passagers 1, 2 et 3).
- **Ce qu'on voit** : on se trompe. La mauvaise réponse reste bien lisible, en blanc, avec sa croix. La bonne passe en bleu nuit sur bleu, avec une coche verte qu'on ne voit pas.
- **Pourquoi ça gêne** : c'est le moment où on apprend, et la seule ligne utile est celle qu'on ne peut pas lire. Contrastes calculés : texte 3,2, lettre 1,4, coche 1,0 (il faut 4,5). Si on répond juste, la tuile est bien blanche : le défaut ne se voit donc pas en testant avec les bonnes réponses.
- **Cause** : dans `volant.css`, `.xcard.xqcm .xan{background:var(--touche)}` l'emporte sur `.xan.good{background:#fff}`.
- **Correction** : ajouter en fin de `volant.css` `.xcard .xan.good,.xcard.xqcm .xan.good{background:#fff}`. Ajouter un test qui répond faux à une question `qcm` et lit la couleur de fond de `.xan.good`.
- **Gravité** : bloquant. **Sûr.**

### 2. Le trajet du cours 2 traverse les voitures garées, puis se bloque pour de bon
- **Où** : cours 2, « Prendre le volant », premier acte (`trajets.js`, `ville` ; `conduite.js`). Preuves : `02-trajet-a-travers-les-voitures.jpg`, `02b-trajet-bloque-voie-gauche.jpg`.
- **Ce qu'on voit** : Plot dit « Clignotant à gauche », mais le bouton le plus visible est « Accélérer ». Si on appuie dessus :
  - la voiture passe à travers toutes les voitures garées, jusqu'à 150 km/h en ville, sans radar ;
  - Plot répète « La flèche de gauche, au-dessus du volant » ;
  - 39 secondes plus tard, elle s'arrête au bout de la route, à 0 km/h ;
  - même en obéissant ensuite, Plot dit « Attends : une voiture arrive derrière » et plus rien ne bouge (essayé 90 secondes).
- **Deuxième blocage, au même acte** : après le camion, si on ne se rabat pas, la voiture finit à 0 km/h à contresens. Le volant n'agit qu'en roulant, on ne peut donc plus revenir. L'aide n'est dite qu'une fois.
- **Pourquoi ça gêne** : c'est la deuxième leçon, sur la vitesse. Le geste le plus naturel mène à un bug très visible, puis à une impasse dont on ne sort qu'avec la croix.
- **Correction** :
  1. Tant que le clignotant n'est pas mis et que la voiture de derrière n'est pas passée, le frein à main est serré : « Accélérer » est grisé et une pression fait dire à Plot « D'abord le clignotant. »
  2. `T.limite(50)` dès le départ.
  3. Les voitures garées comptent dans le calcul « jamais à travers quelqu'un », comme `W.actors`.
  4. Filet pour chaque acte : à 80 m du bout du décor, si la consigne n'est pas faite, fondu et reprise juste avant elle, avec « On la refait. ». C'est déjà le principe de « Sortie ratée ».
  5. L'aide revient toutes les 8 secondes, pas une seule fois.
- **Gravité** : bloquant. **Sûr.**

### 3. « À ta droite, il passe en premier » est écrit sur une voiture qui sort à gauche
- **Où** : cours 3, premier écran de la règle, phrases 2 à 4. Preuve : `03-a-ta-droite.jpg`.
- **Ce qu'on voit** : « Qui passe en premier ? » est posé sans aucune autre voiture à l'image. La voiture rouge apparaît ensuite coupée par le bord droit. À « C'est la règle de base, la priorité à droite », elle sort à gauche, et son étiquette « À ta droite » l'a suivie à gauche de l'écran.
- **Pourquoi ça gêne** : c'est la règle la plus piégeuse du code, et l'image écrit « droite » à gauche.
- **Correction** : la voiture rouge est visible en entier, arrêtée au bord droit, dès la question. Décaler la caméra d'environ 4 m vers la droite. Elle ne démarre qu'à « tu lui cèdes le passage ». L'étiquette s'efface quand la voiture dépasse le milieu du carrefour. Règle générale pour `labels.js` : une étiquette qui contient « droite » ou « gauche » disparaît dès que son objet change de côté.
- **Gravité** : gênant (fort). **Sûr.**

### 4. À la correction, « Tu t'arrêtes » montre une ligne, mais pas ta voiture
- **Où** : pratique, questions vues de la place du conducteur, puis correction vue d'en haut : cours 3 questions 1 et 2, cours 1 question 2 (STOP). Preuve : `04-05-faux-voiture-change-de-couleur.jpg` ; `/tmp/w/r5/pratique/03-priorites-1.jpg`.
- **Ce qu'on voit** : on passe de l'intérieur de la voiture à une vue de drone d'un carrefour. Une barre jaune dit « Tu t'arrêtes pour la laisser passer », mais il n'y a personne derrière. En 430x932, un bout de capot dépasse en bas à droite : la voiture existe, elle est hors du cadre.
- **Pourquoi ça gêne** : il faut deviner d'où l'on vient et où l'on est.
- **Correction** : dans la vue de correction, placer notre voiture arrêtée derrière la barre jaune (nez à 0,5 m), et cadrer pour qu'elle soit entière au-dessus du tableau de bord, en 375, 393 et 430.
- **Gravité** : gênant (fort). **Sûr.**

### 5. La voiture change de couleur entre la question et la correction
- **Où** : même endroit. Grise à la question, rouge à la correction (`04-05-…jpg`) ; ailleurs noire puis verte, verte puis noire (`/tmp/w/r5/pratique/03-priorites-1.jpg`).
- **Pourquoi ça gêne** : l'œil cherche la voiture grise, elle a disparu. On croit à une autre situation.
- **Cause** : `sim.js:453`, la couleur est tirée au hasard (`Math.random()`) à chaque reconstruction de la scène. 45 des 79 situations avec une voiture n'ont pas de couleur fixée.
- **Correction** : tirer la couleur une fois par situation et la garder (`a.couleur ??= PALETTE[(numéro de la question + rang de la voiture) % 5]` avant la première mise en scène).
- **Gravité** : gênant. **Sûr.**

### 6. « Lecture facile » et le gros texte cassent la correction
- **Où** : pratique, après la réponse, en 393x852 comme en 375x667. Preuves : `06-lecture-facile.jpg`, `06b-gros-texte.jpg`.
- **Ce qu'on voit** :
  - la courbe du tableau de bord disparaît, le bord est coupé droit, le point orange est tranché en deux ;
  - la ligne « 1 sur 14 » ou le mot « Faux » est à moitié caché ;
  - la croix et la coche tombent seules sur une ligne sous la réponse, ce qui gonfle chaque tuile ;
  - avec deux bonnes réponses, la deuxième reste cachée (cours 1, question 9).
- **Pourquoi ça gêne** : ce réglage est proposé dès la première page, à ceux qui en ont le plus besoin.
- **Cause** : `styles.css:1816` (`html.grand .xcard.fini:not(.xqcm){max-height:62%;overflow-y:auto}`) et `styles.css:1766`, deux vieilles règles que `volant.css` ne remplace pas ; `montreBonne` ne regarde que la première bonne réponse.
- **Correction** : supprimer ces deux règles (c'est `.xc-in` qui défile, pas la planche) ; garder la colonne de 28 px pour la marque aussi en `html.grand` ; `montreBonne` vise la dernière bonne réponse.
- **À corriger au même passage, en gros texte** : « 110 km/h100 km/h » collés (cours 2, « Moins vite sous la pluie ») ; « Pra-tique » et « Cha-pitres » coupés sur la fiche (passer à 3 colonnes) ; l'icône de « Mon examen » plus haute que les trois autres (aligner les icônes en haut).
- **Gravité** : gênant (fort). **Sûr.**

### 7. Deux croix l'une au-dessus de l'autre pendant la leçon
- **Où** : leçon, feuilles « Chapitres » et « Le texte du cours ». Preuve : `07-deux-croix.jpg`.
- **Ce qu'on voit** : la croix de la feuille, et à la verticale celle de la leçon, encore active. Toucher celle du haut ferme la leçon et renvoie à la fiche (essayé).
- **Pourquoi ça gêne** : c'est le reproche d'Elisa sur les deux navigations mélangées. Partout ailleurs, le fond est voilé sous une feuille ; ici non.
- **Correction** : quand une feuille est ouverte, cacher `#s-cours .topbar .rond` et poser le même voile que `.sheet-ov`. Toucher le voile ferme la feuille.
- **Gravité** : gênant. **Sûr.**

### 8. La toute première leçon s'ouvre sur 20 secondes de route vide
- **Où** : cours 1, premier écran (0:00 à 0:20). Preuve : `08-cours-1-route-vide.jpg`.
- **Ce qu'on voit** : « tu vas apprendre à reconnaître les panneaux », « les grandes familles de panneaux ». À l'image : une route de campagne sans un seul panneau. Le dernier écran, « À toi de jouer », est la même route vide.
- **Pourquoi ça gêne** : c'est la première impression de toute l'appli, et la règle « une vraie scène par situation » n'y est pas tenue.
- **Correction, sans toucher à la voix** : planter quatre panneaux sur cette route : un triangle sur « panneaux de signalisation », puis un rond rouge, un rond bleu et un carré bleu pendant « les grandes familles ». Au dernier écran, faire repasser ces quatre panneaux sur « forme, couleur, symbole ».
- **Gravité** : gênant. **Sûr.**

### 9. Le planning promet une date, puis en affiche une autre
- **Où** : « Mon planning ». Preuve : `09-planning-et-examen-rapide.jpg`.
- **Ce qu'on voit** : « Fini le 26 janvier », on touche « Créer mon planning », la page affiche « fini le 28 janvier ». On ouvre le réglage : « Fini le 26 janvier » à nouveau. Dans tes captures 28 et 29 : 25, puis 26.
- **Pourquoi ça gêne** : c'est la seule promesse de cette page, et elle change au moment où on dit oui.
- **Correction** : `preview()` (`planning-core.js`) et le planning créé doivent partir de la même liste. Cause probable : l'aperçu oublie les pratiques « à refaire ». Ajouter un test : date de l'aperçu = `lastDay()` du planning créé.
- **Même page, 375x667** : « Créer mon planning » est entièrement caché derrière la barre d'onglets, seul un filet blanc dépasse. Rendre le bouton collant au-dessus de la barre, ou réduire la 3D à 110 px de haut.
- **Gravité** : gênant. **Sûr** (cause à vérifier).

### 10. En quittant une pratique, un bandeau noir cache les boutons pour répéter ce qui est déjà écrit
- **Où** : S'entraîner et Accueil après la croix. Preuves : `10-messages-en-quittant.jpg`, `petit-telephone-2.jpg`.
- **Ce qu'on voit** : « Ta place est gardée : question 2 sur 14 / Continuer », pendant 6,5 secondes, juste sous « Pratique · 2 sur 14 » et « Reprendre la pratique ». Il cache les jours de la semaine ou le mot « blanc » de « Examen blanc ». En 375x667, il couvre les quatre commandes.
- **Puis**, sur l'accueil, « Premier jour fait » couvre le profil, le planning et la flamme. Il fête quelqu'un qui vient de faire deux erreurs et de quitter, et dit « premier jour » alors que lundi est coché et que le record est de 5.
- **Correction** : ne plus afficher le bandeau noir quand l'écran d'arrivée a déjà « Reprendre la pratique » (Accueil et S'entraîner, comme la fiche le fait déjà en partie). Pour la série : pas de bandeau si on quitte en cours de route ; si le record dépasse 1, écrire « C'est reparti ». La flamme qui se remplit suffit le reste du temps.
- **Gravité** : gênant. **Sûr.**

### 11. Deux chronos différents, et l'examen blanc saute sans prévenir
- **Où** : examen blanc et examen rapide. Preuves : `11-examen-chrono.jpg`, `09-planning-et-examen-rapide.jpg`.
- **Ce qu'on voit** : l'examen rapide a un cercle avec les secondes, qui rougit à la fin. L'examen blanc, le vrai entraînement, n'a qu'une barre blanche sans chiffre ni changement de couleur. À zéro, il passe à la question suivante sans un mot (le rapide, lui, dit « Temps écoulé »).
- **Trois détails au même endroit** :
  - pendant la vidéo, la barre est déjà là, pleine, et coupe le volant en deux (`.xcard.regarde` ne cache pas `.xtimer`) ;
  - « Valider » commence 6 px à droite des réponses, car la marge prévue pour « Écouter » reste (`.xbtns .btn{margin-left:6px}`) ;
  - la page d'entrée ne dit pas la durée totale.
- **Correction** : le cercle de l'examen rapide partout, en haut à droite, orange sous 5 secondes avec une légère vibration ; « Temps écoulé » pendant 1 seconde avant la suite ; `.xcard.regarde .xtimer{opacity:0}` ; `.xbtns .btn:first-child` sans marge (en comptant les boutons cachés) ; « 40 questions, environ 20 minutes. Il faut 35 bonnes réponses. »
- **Gravité** : gênant. **Sûr** (durée affichée à recalculer).

### 12. Vue d'en haut, la voiture-école ressemble à une voiture de police
- **Où** : toutes les vues hautes : S'entraîner (image 22), cours 6 question 5, cours 8 questions 3 et 4, défis.
- **Ce qu'on voit** : une voiture blanche avec une barre bleue sur le toit. Le mot « AUTO-ÉCOLE » n'est écrit que devant et derrière, on ne le lit plus d'en haut.
- **Pourquoi ça gêne** : l'appli enseigne justement que feu bleu veut dire véhicule prioritaire. Ici « ma voiture » en porte un.
- **Correction** : dessus du panneau de toit blanc avec « AUTO-ÉCOLE » en bleu, lisible d'en haut (`enseigne`, `modeles.js`). À défaut, un dessus blanc uni.
- **Gravité** : gênant. **Sûr.**

### 13. Accueil et Cours montrent la même chose
- **Où** : images 06 et 07, et la fiche d'un cours.
- **Ce qu'on voit** : même titre, même jauge, même bouton « Reprendre le cours » au même endroit. Seule la caméra change. Pour ce qu'on vient chercher dans « Cours », la liste, il reste un petit lien.
- **Pourquoi ça gêne** : un onglet sur quatre ne sert presque à rien, et on tâtonne pour retrouver un ancien cours.
- **Correction** : garder la route 3D, mais laisser dépasser la feuille « Tous les cours » d'environ 190 px en bas (titre et deux lignes, celle en cours en premier) ; on la tire vers le haut. Le gros bouton n'existe plus que sur l'accueil et la fiche ; toucher la borne ouvre la fiche.
- **Gravité** : gênant. **À vérifier** avec Elisa : le README fixe « le bouton au même endroit sur Accueil et Cours ».

### 14. Les moments de résultat tombent à plat
- **Où** : fin de cours et résultats. Preuves : image 15, `14-resultat-rate.jpg`.
- **Ce qu'on voit** :
  - fin de leçon : la jauge est pleine à droite, puis « Bravo ! » apparaît et le point orange repart tout à gauche (1 sur 35), sans que « sur 35 » soit écrit. À l'œil, on a tout perdu ;
  - 14 sur 40, ou 0 sur 6 : Plot salue avec un grand sourire. Rien ne montre où était la barre des 35.
- **Correction** : à « Bravo ! », garder la jauge pleine et sans point. En cas d'échec, geste `pense` puis `pouce`, humeur neutre, pas de salut. Au résultat d'examen, un petit trait blanc à 35 sur la courbe, avec « 35 » au-dessus.
- **Gravité** : gênant. **Sûr.**

### 15. Le premier accueil affiche trois signes qui ne veulent rien dire
- **Où** : accueil après l'arrivée, sans prénom (`/tmp/w/r5/ux/m10.jpg`, à droite).
- **Ce qu'on voit** : un « P » bleu dans un rond (dans une appli de code, on lit « parking » ; c'est la lettre par défaut quand on n'a pas mis de prénom), une flamme grise, et une pastille orange « 1 » sur « Mon examen » avant même le premier cours. Cette pastille reste jusqu'à la demande du numéro.
- **Pourquoi ça gêne** : une pastille chiffrée veut dire « message non lu ». Si elle ne part jamais, on apprend à l'ignorer, y compris le jour où elle compte.
- **Correction** : silhouette neutre à la place du « P ». Flamme affichée seulement à partir du premier jour fait. Un point sans chiffre, seulement après 5 cours terminés, effacé quand on a ouvert « Mon examen » une fois.
- **Gravité** : gênant. **Sûr.**

### 16. Dans la leçon, le titre du panneau touche la croix et se répète
- **Où** : cours 3, « Priorité à droite » (`03-a-ta-droite.jpg`, `/tmp/w/r5/ux/g12.jpg`).
- **Ce qu'on voit** : le titre finit à 3 px de la croix. Au-dessus, en petit, le même texte : « Priorité à droite / Priorité à droite / Cède le passage à ta droite ».
- **Correction** : `#s-cours .lower3:has(.pc){right:calc(var(--marge) + 62px)!important}` pour garder au moins 14 px, et passer le titre à 22 px s'il ne tient pas. Le petit texte devient « Prochaine intersection ». Ajouter un test : le petit texte n'est jamais égal au titre.
- **Gravité** : gênant. **Sûr.**

### 17. Des signes seuls en début de ligne, des mots et des nombres coupés
- **Où et quoi** :
  - texte du cours 8 (image 14) : « la plus risquée / : tu roules » ;
  - bandeau en gros texte : « Ta place est gardée / : question 2 » ;
  - feuille du numéro, en 375 et gros texte : « ants.gouv.fr / : d'autres sites » ;
  - étiquette, cours 2 : « en tout : 50 / m environ » ;
  - sous-titre, cours 8 : « serre- / toi à droite » ;
  - mots seuls : « seulement si un panneau le / dit », « le taux maximal dans le sang est / de : ».
- **Cause** : la fonction `fr()` règle tout ça, mais le texte du cours (`player.js:350`), les bandeaux (`toast`, `nav.js`) et les étiquettes (`labels.js`) passent par `esc()`.
- **Correction** : `fr()` à ces trois endroits. Ajouter à `fr()` un tiret insécable (U+2011) avant « toi, moi, le, la, les, y, en, tu, il, on ». Pour les mots seuls : `text-wrap:pretty` sur `.xq b` et les colonnes de chiffres.
- **Gravité** : finition. **Sûr.**

### 18. Le faux code postal a l'air déjà rempli
- **Où** : « Réserve ta place », image 36 (`jourj.js:174`).
- **Ce qu'on voit** : « Mon code postal … 75011 » en gris à droite, exactement comme une valeur déjà enregistrée.
- **Pourquoi ça gêne** : on touche « Les dates à La Poste » en croyant que c'est fait, et le site s'ouvre sans sa ville. Le gris est aussi trop pâle (contraste 2,5).
- **Correction** : texte d'attente « 5 chiffres », avec un trait bleu sous la case. Si la case est vide quand on touche le bouton, y mettre le curseur avant d'ouvrir le site.
- **Gravité** : gênant. **Sûr** (dans le code, le lien part sans commune tant que rien n'est tapé).

### 19. « Tous les cours » : l'état des cours est un rébus
- **Où** : image 08.
- **Ce qu'on voit** : un volant orange à la place du numéro pour les cours vus. Rien ne dit qu'il signifie « pratique à faire » (c'est écrit seulement pour VoiceOver). Le numéro a disparu. « La circulation routière » revient plusieurs fois comme titre.
- **Correction** : garder toujours le numéro à gauche. À droite, « Pratique à faire » en orange, comme « À refaire » dans le planning, ou une coche. Quand un thème revient, ne pas répéter son titre : un simple espace.
- **Gravité** : gênant. **Sûr.**

### 20. En leçon, un panneau sort de l'image pendant qu'on en parle
- **Où** : cours 2, « Moins vite sous la pluie » (`/tmp/w/r5/cours/02-vitesses-2.jpg`, 4e image) ; cours 1, « Fin de limitation à 70 » (`01-panneaux-3.jpg`, 8e image).
- **Ce qu'on voit** : le 90 est coupé en deux par le bord, avec son étiquette et sa cible au sol, à « Et les routes à 90 descendent à 80 ». Pareil pour le 70.
- **Correction** : pendant la phrase, garder le panneau à au moins 24 px du bord (le ralenti à 0,3 arrive trop tard) : figer la distance voiture-panneau à 14 m jusqu'à la fin de la phrase.
- **Gravité** : gênant. **Sûr** (deux cas vus ; à chercher ailleurs avec `Engine.panneaux()`).

### 21. Les défis 3D viennent d'une autre appli
- **Où** : S'entraîner, Plus, Défis 3D. Preuve : `21-defis-3d.jpg`.
- **Ce qu'on voit** : un gros bouton rouge brillant et arrondi « Freiner », posé sur le compteur qu'il cache à moitié ; une carte blanche « Arrêt sur image » sur la route ; un carré blanc « 70 km/h » ; « Valider » actif alors qu'aucun feu n'est allumé.
- **Pourquoi ça gêne** : trois règles du design y sont enfreintes (pas de cadre blanc sur la route, un seul style de bouton, rouge réservé à « faux »).
- **Correction** : la même planche bleue que la pratique : consigne en haut de la planche, bouton blanc en forme de panneau « Freiner », vitesse au même endroit que « 20 km/h » en pratique, « Valider » en creux tant que rien n'est choisi.
- **Gravité** : gênant. **Sûr.**

### 22. Les étiquettes 3D : une phrase dans le désordre, une voiture cachée
- **Où** : cours 3, première image ; correction du cours 3 en 375x667 (`petit-telephone-1.jpg`, 9e image).
- **Ce qu'on voit** : « Qui passe ? / en premier » (les deux morceaux sont mal coupés). Sur petit téléphone, « elle passe d'abord » est écrit sur la voiture qu'il désigne.
- **Correction** : `content/cours/03-priorites.json:143` : « Qui passe » puis « en premier ? ». Dans `labels.js`, quand l'étiquette couvre plus de 25 % de sa cible, réduire son texte à 13 px, puis ne garder que la première ligne.
- **Gravité** : finition. **Sûr.**

### 23. Le panneau d'outils de la leçon est bancal
- **Où** : image 12.
- **Ce qu'on voit** : six outils rangés en 4 + 2, avec un grand vide à droite, des mots de 11 px, et des outils très différents au même niveau. Pendant qu'il est ouvert, la leçon continue mais le sous-titre a disparu.
- **Correction** : `grid-template-columns:repeat(3,1fr)` (deux rangées pleines) ; mots en 13 px ; icônes en 26 px ; dans l'ordre : Texte, Chapitres, Vitesse / Ralenti, 360°, Retenir ; garder le sous-titre visible.
- **Gravité** : finition. **Sûr.**

### 24. « J'ai déjà mon numéro » : rien ne dit que c'est fait
- **Où** : Mon examen, feuille « Ton numéro de candidat » (`21-defis-3d.jpg`, 11e image).
- **Ce qu'on voit** : on touche, la feuille reste ouverte avec le même titre et un autre paragraphe. L'étape a changé derrière, sous le voile. Il faut trouver la croix pour le voir.
- **Correction** : fermer la feuille, vibration légère, le « 1 » devient une coche et le « 2 » s'allume sous les yeux. Le détail (« 12 chiffres, sur ton attestation ») reste accessible en touchant l'étape 1.
- **Gravité** : finition. **Sûr.**

### 25. Le tableau de la salle est mal centré, et Plot montre le mur
- **Où** : fiches des cours 2 et 8 (images 09 et 16).
- **Ce qu'on voit** : les panneaux sont décalés à gauche ; au cours 2, la deuxième rangée (130, VILLE) est collée à gauche sous la première. Le bras de Plot pointe vers la droite, à l'opposé du tableau.
- **Correction** : dans `drawPoster` (`screens.js`), centrer chaque rangée sur elle-même, même incomplète. Lever l'autre bras de Plot, ou le placer à gauche du tableau.
- **Gravité** : finition. **Sûr.**

---

## Bons tels quels

- **« Tu viens pour quoi ? »** : cinq lignes, une icône, un toucher. On est dans le premier cours en quatre touchers.
- **Les commandes de la leçon** : pause au centre, 5 secondes de chaque côté, la courbe comme barre de lecture. Tout est au pouce, et ça tient en 375x667.
- **La question à trois réponses en situation** (textes en taille normale) : ordre de lecture évident, rien ne bouge à la correction, la réponse cochée se voit.
- **La feuille « Mes erreurs » au résultat** : la question, la bonne réponse en vert dessous, le détail au toucher.
- **« Mon examen »** : l'étape en cours en grand, les quatre étapes en ronds dessous.

## Trois idées fortes, sans un mot de plus

1. **Voir ce que donnait ma réponse.** Après une erreur en situation, la scène joue d'abord 2 secondes de ce qu'on a choisi (on s'engage, l'autre freine et klaxonne, tout se fige), puis le bon geste en entier. « Suivant » reste disponible tout de suite. On se souvient d'une peur, pas d'une phrase. Le moteur sait déjà faire le bon geste (« Voir le geste »).
2. **La route se remplit.** Chaque cours terminé plante ses panneaux au bord de la route de l'accueil et de l'onglet Cours, derrière Plot. Au cours 1, une route nue ; au cours 35, une route entière. Toucher un panneau dit sa règle à voix haute. Accueil et Cours cessent d'être jumeaux, et la progression se voit sans chiffre.
3. **Le passage de la barre des 35.** Au résultat d'un examen blanc, le point orange avance sur la courbe, une bonne réponse à la fois, avec une petite vibration à chacune. Il ralentit en arrivant au trait des 35 : il le franchit (Plot lève les bras) ou s'arrête juste avant. C'est le vrai suspense de l'examen, et ça remplace un chiffre qui s'affiche d'un coup.

---

## Vérifié, et écarté

- Correction avec un dessin (34 questions) : la bonne réponse semble d'abord cachée sous « Suivant », mais l'appli fait défiler jusqu'à elle au bout d'une seconde. Ce n'est pas un bug. Reste que le mot « Faux » sort alors de l'écran sur certaines (Sécurité des passagers 1 à 3).
- Quitter un examen blanc entamé : la confirmation existe déjà dans le code (non déclenchée dans mes essais, parce que j'ai quitté avant la première réponse).
- Pas testé : la voix et les sons, le vrai iPhone (encoche, vibrations), les actes 2 à 4 du trajet du cours 2 (le premier acte se bloquait avec mon pilote automatique).
