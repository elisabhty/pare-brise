# Équipe 3 : pédagogie et mémoire

*Cinq spécialistes simulés. « Sûr » : vu dans le code ou sur une image. « À vérifier » : à essayer avec de vrais élèves.*

## 1. Le verdict : 6 sur 10

Les leçons sont claires et la correction en 3D est déjà rare. Mais après deux mois, l'app ne peut pas dire si l'élève sait : la révision est cachée, une pratique ratée ne revient pas, et l'examen blanc repose des questions déjà corrigées. Leçons 8, corrections 7, mémoire 3.

## 2. Les points

### 1. Réviser la règle, chaque jour, avant du neuf
**On voit** (`selon-les-jours.jpg`) : l'accueil propose toujours le cours suivant, jamais la révision. « 5 du jour » est facultatif et écarte 147 des 342 situations, surtout en 3D.
**Pourquoi** : revoir après un délai aide à retenir ; pour un examen dans quelques semaines, l'écart utile est d'environ un cinquième du délai ([étude, 2008](https://pubmed.ncbi.nlm.nih.gov/19076480/)). Et 342 questions, c'est trop : à 6 par jour, il en reste environ 318 en retard au jour 60. Avec 3 règles par cours, 27 (notre calcul, ordre de grandeur).
**Faire** : relier chaque situation à une ligne d'« À retenir » (240 existent, en garder 105). Sur l'accueil, le même gros bouton devient : « 6 questions · 4 min », **Tu t'en souviens ?**, « Commencer ». Puis le cours revient. Même lecteur que la pratique, pour garder la correction en 3D.
**Enlève** : « 5 du jour ». **Effort** moyen. **Sûr.**

### 2. Une règle n'est pas sue en un soir
**On voit** (`progress.js`) : chaque bonne réponse monte d'une boîte, même deux minutes après. Quatre bonnes réponses le même soir suffisent pour « revoir dans 16 jours ». Et « Mes erreurs » compte aussi les questions *réussies* dont la date est passée : 39 affichées, pas forcément 39 erreurs.
**Faire** : monter seulement si la date est arrivée. Compter en jours du calendrier, pas en 24 heures. « Mes erreurs » = les vraies erreurs.
**Enlève** : un chiffre faux et décourageant. **Effort** petit. **Sûr.**

### 3. Une pratique ratée doit revenir
**On voit** (`premiere-seance.jpg`, 11:49 à 11:59) : 3 sur 14, bouton « Revoir le cours » (10 min), puis « C'est fait pour aujourd'hui ! » et le cours 2. L'accueil ne reparlera plus de cette pratique.
**Pourquoi** : revoir donne confiance, mais une semaine plus tard, ceux qui se sont testés retiennent mieux ([étude, 2006](https://pubmed.ncbi.nlm.nih.gov/16507066/)).
**Faire** : une question ratée revient dans la même pratique, après trois autres, une seule fois, cinq au plus. Résultat : bouton « Refaire mes erreurs » ; « Le cours » reste petit, en dessous. Le lendemain, ces règles ouvrent la révision. Le cours suivant n'est jamais bloqué.
**Enlève** : dix minutes de film. **Effort** petit. **Sûr.**

### 4. « Prêt » doit vouloir dire prêt
**On voit** (`examBlanc`) : les 40 questions viennent des 342 situations de pratique, déjà vues et corrigées. Le panneau agrandi reste affiché. L'élève peut reconnaître l'image sans connaître la règle.
**Faire** : garder une réserve jamais montrée ailleurs. 27 questions de la banque sont hors des pratiques, mais au moins 8 répètent une situation connue : il faut environ 60 scènes nouvelles. « Prêt » = 3 examens à 37, sur 2 jours au moins, avec 20 questions neuves chacun. Pas de panneau agrandi.
**Enlève** : une fausse assurance. **Effort** gros. **Sûr** (le défaut) ; nombre de scènes **à vérifier**.

### 5. La correction doit répondre à *ton* erreur
**On voit** (`21-pratique-reponse-b.jpg`) : « Moi, si j'arrive avant elle » reçoit la même phrase que « si ma route est plus large ». 614 mauvaises réponses, une explication par question.
**Pourquoi** : expliquer (effet 0,49) fait bien mieux que dire juste ou faux (0,05) ([synthèse de 40 études](https://people.acer.org/en/publications/effects-of-feedback-in-a-computer-based-learning-environment-on-s/)).
**Faire** : jouer la réponse choisie (partie 3). Pour les chiffres, huit mots : « 21 m, c'est seulement la réaction. »
**Enlève** : souvent « Pourquoi ? ». **Effort** moyen. **À vérifier.**

### 6. Mélanger ce qui se confond
**On voit** : le titre « Les priorités » annonce la règle à utiliser. À l'examen, personne ne l'annonce.
**Pourquoi** : en mathématiques, exercices mélangés : 61 % un mois après, contre 38 % ([essai, 54 classes](https://www.gwern.net/doc/psychology/spaced-repetition/2019-rohrer.pdf)). Pour le code : à vérifier.
**Faire** : dès le cours 4, trois questions d'anciens cours remplacent trois questions du jour, sans étiquette. D'abord les paires piégeuses : stop / cédez, une barre / une croix, réaction / arrêt, losange / triangle.
**Enlève** : la réponse devinée grâce au titre. **Effort** petit. **Sûr** pour le principe.

### 7. Laisser l'œil trouver
**On voit** : « Un camion garé cache un passage piéton » (`33-anticiper-dangers-1.jpg`), « J'ai un cédez-le-passage », plus le panneau en grand (`03-priorites-1.jpg`). Le texte regarde à la place de l'élève : 102 situations 3D sur 216.
**Faire** : première fois, on garde l'aide. En révision, on retire la phrase et le panneau agrandi. Dans une douzaine de scènes (cours 11, 12, 33) : « D'où peut venir le danger ? », on touche l'image. Ce n'est pas conduire : la réponse est un endroit.
**Pourquoi** : l'anticipation s'entraîne ; l'effet sur les accidents n'est pas mesuré ([revue, 2015](https://pmc.ncbi.nlm.nih.gov/articles/PMC4483194)).
**Enlève** : du texte. **Effort** petit, puis moyen. **À vérifier.**

### 8. Le cours 1 : deux leçons, pas une
**On voit** : 10 minutes avant la première question. Les autres cours (3 à 6 min) ont la bonne durée.
**Faire** : deux leçons complètes de 5 min, chacune avec 7 questions. Aucune question au milieu. **Décision d'Elisa** : elle avait refusé un arrêt dans ce film.
**Pourquoi** : les vidéos courtes sont mieux suivies ([étude, 2014](https://up.csail.mit.edu/other-pubs/las2014-pguo-engagement.pdf?_blank)) ; cela mesure l'attention, pas la mémoire.
**Enlève** : 5 min d'attente. **Effort** moyen.

## 3. Notre grande idée : « La route te répond »

Tu te trompes : la route joue **ta** réponse, sans choc, puis la bonne. Exemple : « Moi, si j'arrive avant elle ».

- **0 s** : « Faux ». « Suivant » marche déjà. Fondu de 0,7 s vers la vue d'en haut, comme aujourd'hui.
- **0,7 s** : à mi-vitesse, notre voiture passe.
- **2,7 s** : la bleue freine fort et s'arrête à un mètre. Une vibration légère. Étiquette : « Elle pile ».
- **3,5 s** : image fixe, 1,2 s. Notre trajet reste au sol, barré d'une croix.
- **4,7 s** : fondu de 0,5 s, retour au moment du choix.
- **5,2 s** : notre voiture s'arrête à la ligne jaune, la bleue passe.
- **8,5 s** : les deux trajets restent. Une phrase : « Elle vient de droite : elle passe. »
- **Le lendemain** : le même carrefour, avec un losange jaune : cette fois, c'est nous qui passons. S'il réussit les deux, il a compris.

**Pourquoi** : sur simulateur, s'entraîner en se trompant a donné un meilleur transfert et moins d'excès de confiance ([étude, 2000](https://researchers.mq.edu.au/en/publications/learning-from-errors-in-a-driving-simulation-effects-on-driving-s/)). Là-bas, l'élève conduisait : **à vérifier** ici.
**Comment** : le moteur sait déjà jouer un geste (`apres`). Ajouter `si: { 1: {…} }` par mauvaise réponse. Commencer par 40 situations parmi les 75 qui bougent dans huit cours (priorités, feux, dépassement, piétons, vélos…).

## 4. Ce qu'il ne faut surtout pas faire

- Montrer un accident, un blessé ou un bruit de choc : la peur prend la place de la règle.
- Bloquer le cours suivant, ou afficher un gros nombre de retards.
- Ajouter des questions sans les relier à une règle.

## 5. Désaccords

- **Rejouer tout seul ?** Les testeurs simulés voulaient le geste sur demande. Quatre sur cinq : automatique après une erreur seulement. La spécialiste des élèves en difficulté veut un réglage pour l'éteindre.
- **Retirer la phrase en révision ?** Elle s'y oppose en « Lecture facile ». Accord : la voix la dit encore avec « Écouter ».
- **Pratique ratée** : l'enseignant voulait bloquer la suite. Refusé, quatre contre un.

## Règles à coder

| Sujet | Règle |
|---|---|
| Niveaux d'une règle | 0 → 1 jour, 1 → 3, 2 → 7, 3 → 21 (jours du calendrier) |
| Première pratique | tout juste → niveau 2 ; une erreur → niveau 0 |
| Révision | juste et date arrivée → +1 ; faux → 0 ; avant la date → rien ne bouge |
| Règle « sue » | 2 révisions réussies, deux jours différents |
| Séance du jour | si 3 règles ou plus sont dues : 6 questions, les plus en retard d'abord ; 8 si plus de 30 |
| Place sur l'accueil | pratique commencée → cours commencé → **révision** → planning → pratique → cours → examen |
| Choix de la scène | la moins vue de la règle ; jamais la même que la dernière fois s'il y en a une autre |
| Mélange | jamais deux règles du même cours de suite, si possible |
| Erreur en séance | revient après 3 autres, une fois, 5 au plus ; ce second essai ne change pas le niveau |
| Pratique, dès le cours 4 | 3 questions anciennes, places 4, 7 et 10 (2 si la pratique a moins de 9 questions) |
| Aides | 1re fois : phrase et panneau agrandi ; ensuite : rien ; examen : rien |
| Examen connu | prochaine révision au plus tard 2 jours avant |
| « Prêt » | 3 examens de suite à 37 ou plus, 2 jours différents, 20 questions neuves chacun, 80 % des règles sues |
| La vraie mesure | part de bonnes réponses au premier essai, 7 jours ou plus après la dernière fois ; viser 80 à 90 % (avis d'équipe) |
| Dans « Mon examen » | une ligne : « Tu sais 72 règles sur 105 » |

*Calcul du point 1 : 60 jours, un cours par jour, 70 % de réussite au premier essai, 30 tirages. Réglages supposés, pas des données d'élèves.*
