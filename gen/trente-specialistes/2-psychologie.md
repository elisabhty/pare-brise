# Équipe 2 : motivation, habitude, émotions

*Équipe simulée. « Code » = lu dans `src/app/`, pas vu en image.*

## 1. Le verdict : 6,5 sur 10

Plot est chaleureux et la correction en 3D est excellente (`21-pratique-reponse-b`). Mais l'app fête un échec, affiche des réussites comme des erreurs, et accueille pareil l'élève à 28 et celui à 38. Le cerveau de Plot (`coach-core.js`) sait déjà presque tout ; l'accueil le tait.

## 2. Les points

### 1. L'échec est jugé, puis fêté, puis oublié
**On voit** (`premiere-seance`, 11:49 à 11:59) : « 3 sur 14, il en fallait 13 ». « Revoir le cours » ouvre une fiche dont le gros bouton dit « Refaire la pratique ». Dix secondes après, Plot lève les bras : « Premier cours terminé ! », et l'accueil propose le cours 2. Code : une pratique ratée compte comme faite ; sans planning, elle ne revient plus.

**Pourquoi** : l'échec fait décrocher l'attention, un effet [retrouvé en 2024](https://pubmed.ncbi.nlm.nih.gov/39235891/) mais [discuté en 2025](https://www.psychologicalscience.org/journals/psychological-science/09567976251333666/). Une fête non méritée abîme la confiance (avis d'équipe).

**À faire** : sous le 3, « Premier essai. » Le seuil devient un trait sur l'arc, comme à l'examen blanc. Bouton : **« Reprendre 3 questions »** (une minute). À chaque réussite, l'arc avance (0,6 s). Fin : « 3 reprises. À demain. » Le lendemain, l'accueil en propose 3 autres, puis le cours 2.

**Enlève** : « Il en fallait 13 », « Réussies », « Refaire », « Tout refaire », le bandeau. **Effort** moyen. **Sûr.**

### 2. 28 et 38 : même accueil, même arc plein
**On voit** (`selon-les-jours`, colonnes 6 et 7) : même titre, même bouton, même bulle. Pire : l'arc est plein. À 28, c'est faux.

**Pourquoi** : un bon retour dit [où je vais, où j'en suis, quoi faire ensuite](https://www.maine.gov/doe/sites/maine.gov.doe/files/2023-01/levelsoffeedback.pdf).

**À faire** : une fois tous les cours vus, l'arc va de 0 à 40, avec un trait à 35. Le point glisse du score précédent au dernier (1,2 s).

| Dernier blanc | Petite ligne | Titre | Bouton |
|---|---|---|---|
| 28 | 28 sur 40 | 7 points à gagner | Reprendre 5 erreurs |
| 35 ou 36 | 36 sur 40 | Ça passe de justesse | Reprendre mes erreurs |
| 38 | 38 sur 40 | Encore 2 comme ça | Faire un examen blanc |
| 3 fois 37 | Tu es au niveau | Réserve ta place | Réserver |

**Enlève** : « 40 questions », la bulle. **Effort** petit : `aVenir()` le dit déjà presque. **Sûr.**

### 3. « Mes erreurs » compte des réussites
**On voit** : l'élève à 38 porte une pastille orange « 39 ». Or, ici, il n'a **aucune** erreur : ces 39 questions sont sues, seulement à rafraîchir. Code : `toReview()` mélange les deux. `39-ma-serie` : « C'est fait. À demain ! », puis « Revoir mes 9 erreurs ».

**Pourquoi** : plus il travaille, plus sa dette semble grossir.

**À faire** : la pastille ne compte que les vraies erreurs (boîte 0), et s'arrête à 5. Le reste passe sans bruit dans « 5 du jour ». Journée faite : plus de bouton d'erreurs dans Ma série.

**Enlève** : un gros chiffre orange. **Effort** petit. **Sûr.**

### 4. Une séance ne finit jamais
**On voit** : « Séance faite » garde le gros bouton « Reprendre le cours ». À 11:59, le bandeau recouvre la bulle « C'est fait pour aujourd'hui ! ».

**Pourquoi** : sans fin nette, ni satisfaction ni rendez-vous. Les plans « si… alors » aident à tenir un but ([94 essais, effet moyen à fort](https://search.worldcat.org/title/Implementation-Intentions-and-Goal-Achievement:-A-Metaanalysis-of-Effects-and-Processes/oclc/4922448186)), sans mesure trouvée pour une app comme la nôtre.

**À faire** : Plot se gare, les phares s'éteignent (1,5 s). Titre : **« C'est fait. »** Ligne : « Demain : Les marquages au sol ». Un lien : « Continuer ». Le premier soir seulement : « Demain, après quoi ? » (« Le café », « Le trajet », « Le dîner », « Je verrai »). Le lendemain : « Après le café · 4 min ».

**Enlève** : le bouton plein, le bandeau, la bulle. **Effort** moyen. Fin de séance **sûre**, question **à vérifier**.

### 5. Le retour après 6 jours montre surtout le vide
**On voit** (`selon-les-jours`, colonne 3) : « Te revoilà ! » est juste. Mais dessous : sept ronds vides, une flamme grise, et un cours laissé au milieu.

**Pourquoi** : montrer une série cassée [freine la reprise](https://udspace.udel.edu/items/42ce576b-8e1f-429a-8541-e29e48dbcfbb) ; une petite réserve prévue [aide à continuer après un raté](https://econpapers.repec.org/RePEc:eee:jobhdp:v:163:y:2021:i:c:p:17-29).

**À faire** : ce jour-là, ni ronds ni flamme. Titre : **« On se remet en route »**. Ligne : « 3 questions · 1 min ». Bouton : « Reprendre ». Trois questions qu'il savait, puis le cours. Et un jour manqué par semaine ne casse plus la série.

**Enlève** : la semaine vide, la flamme grise. **Effort** petit. **Sûr** ; le jour offert est **à vérifier**.

### 6. La veille, l'accueil propose encore 40 questions
**Attention** : la colonne « Examen dans 3 jours » ne prouve rien : l'essai a mal rangé la date (`resa.date` au lieu de `jourj.resa.d`). À refaire.

**Code** : la bulle dit « C'est demain ! », mais le gros bouton reste « Examen blanc » ou le cours suivant, même le matin de l'examen. « Respirer une minute » est caché dans « Mes affaires ».

**Pourquoi** : s'entraîner par petits tests [réduit l'anxiété](https://link.springer.com/article/10.1007/s10648-023-09801-w), mais pas la veille au soir (avis d'équipe). Voir son stress comme une aide a un effet [réel mais petit](https://boris.unibe.ch/195682/1/s41598-024-58408-w.pdf).

**À faire** : veille : « Demain · 14 h 30 », **« Le travail est fait »**, bouton « Mes affaires ». Jour J : « C'est aujourd'hui », bouton « Respirer une minute », et une phrase : « Le cœur qui bat, c'est ton corps qui se prépare. »

**Enlève** : l'examen blanc et la pastille d'erreurs. **Effort** petit. **Sûr** (code), à filmer.

### 7. Rien ne rappelle pourquoi on continue
**On voit** : « Tu viens pour quoi ? » demande une situation, pas une envie. La route ne mène nulle part.

**À faire** : dans le profil, « Où iras-tu en premier ? » : mer, famille, travail, week-end. Un panneau grandit alors sur la route, de cours en cours.

**Effort** moyen. **À vérifier.**

## 3. Notre grande idée : « La route dégagée »

Sur la route, un cône ne dit pas « tu es nul », mais « travaux en cours ». Et Plot est un cône.

**Chaque erreur pose un cône. Chaque erreur comprise le range. À l'examen, on a droit à 5 fautes : 5 cônes ou moins, la route est ouverte.**

- **0 s** : réponse fausse. La correction s'affiche comme aujourd'hui.
- **1,2 s** : un petit cône sans visage glisse et se pose là où la règle a manqué : ligne d'arrêt, passage piéton. Un « toc » doux.
- **Fin de pratique** : fondu lent vers la route vue de haut, avec ses 11 cônes. Bouton : « En ranger 3 ».
- **Chaque bonne reprise** : le cône saute dans le coffre de la voiture bleue (0,6 s).
- **Le lendemain** : 3 cônes au plus devant Plot. Aucun chiffre. Le cône part pour de bon après deux réussites à des jours différents.
- **Examen blanc** : 28 sur 40, 12 cônes ; 38 sur 40, 2 cônes et la route file. Deux accueils différents, sans un mot à lire.
- **La veille** : soleil bas, route vide. Plot est assis sur la pile des cônes rangés : les erreurs sont devenues le trophée.

**Enlève** : la pastille « 39 », « Il en fallait 13 », la bulle de série. **Limites** : un cône ne bloque jamais un cours ; aucun cône pendant une question, il fausserait la scène. Le modèle 3D existe déjà (`plots`, dans `sim.js`). **Effort** gros. **À vérifier** avec cinq vraies personnes.

## 4. Ce qu'il ne faut surtout pas faire

- Un Plot triste ou déçu quand l'élève se trompe (humeurs `decu` et `triste`, dans le code) : l'élève n'a pas à consoler la mascotte.
- « Avant minuit », vies à perdre, série à racheter, classement, coffre surprise.
- Un pourcentage de chances de réussir : l'app ne le connaît pas.

## 5. Désaccords

- **La série** : l'éthicienne veut un total de jours qui ne redescend jamais ; le designer de sport garde la série, avec un jour offert. Retenu : la série.
- **Le score brut** : la psychologue de l'anxiété cacherait « 3 sur 14 » au premier essai ; les autres le gardent.
