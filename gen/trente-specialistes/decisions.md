# Trente spécialistes : ce qui a été tranché (24 décembre 2026)

**Équipe simulée.** Une IA a joué trente rôles, en six équipes de cinq : première minute, psychologie, pédagogie, mouvement, clarté, réussite à l'examen.
Aucune de ces personnes n'existe, aucun vrai élève n'a été observé, et rien n'a été essayé sur un iPhone. Les six rapports sont à côté.
Note donnée à la version d'avant : 5,5 · 6,5 · 6 · 6,5 · 6,5 · 6 sur 10.

## Ce que les six équipes ont vu

1. **L'app ne répond pas à l'élève.** Une réponse fausse donnait la même image qu'une réponse juste.
2. **L'accueil suit le programme, pas l'élève.** 3 sur 14 : le lendemain, cours 2. 28 ou 38 à l'examen blanc : le même écran.
3. **Elle ne sait pas finir.** Trois messages à la fois, et toujours un gros bouton.

## Fait

| Sujet | Avant | Maintenant | Où |
|---|---|---|---|
| Se tromper | la correction, tout de suite | la voiture fait ce qu'on a répondu ; Plot freine avant que quoi que ce soit n'arrive ; puis la règle | `exos.js`, `gen/double_commande.py` (42 situations), `passager.js` |
| Attendre la question | un volant vide sur la moitié de l'écran | la planche s'abaisse, la route prend l'écran, puis la question remonte ; ni zoom ni caméra qui bouge | `exos.js` |
| Résultat | « Il en fallait 13 », quatre boutons, pouce levé | une perle et une note par bonne réponse, un seul chemin : « Reprendre 5 questions » | `exos.js`, `nu.js`, `sound.js` |
| Accueil | huit élèves, un écran | un écran par situation : rappel, retour, séance faite, 7 points à gagner, tu as le niveau, veille, jour J | `suite-core.js` |
| Mémoire | quatre bonnes réponses le même soir = « su » | on ne monte que si la date est arrivée ; une pratique ratée revient le lendemain, une fois | `niveau-core.js` |
| Mes erreurs | comptait aussi des réussites | seulement les vraies erreurs | `progress.js` |
| Où j'en suis | « 0 sur 3 » | « Si c'était aujourd'hui : entre 33 et 38 » | `niveau-core.js` |
| Examen blanc | 18 questions sur 40 en circulation | chaque thème a sa part | `niveau-core.js` |
| Fin de leçon | un studio vide | la borne du cours devient verte, sur la route des 35 | `monde.js` |
| Première minute | trois pages et un clavier | deux panneaux sous la neige, lus à leur forme ; le prénom vient après | `neige.js` |
| Après un échec au vrai examen | « Combien de fautes ? » | on touche les thèmes de son relevé, le plan commence par eux | `jourj.js` |

## Désaccords, et ce qui a été choisi

- **Rejouer après chaque réponse, ou seulement après une erreur ?** Après une erreur seulement (quatre spécialistes sur cinq). « Suivant » marche tout de suite, et rien ne bouge si les mouvements sont réduits.
- **Montrer l'accident ?** Jamais. Le contrôle `tests/trente.test.mjs` vérifie que la voiture s'arrête avant.
- **Une pratique ratée bloque-t-elle la suite ?** Non.
- **La série de jours ?** Gardée (choix d'Elisa), sans « avant minuit » ni bulle.
- **Un pourcentage de chances de réussir ?** Refusé par toutes les équipes : aucun vrai résultat ne le soutient.

## Laissé de côté

- **Couper le cours 1** (dix minutes) en deux ou trois films, et retirer son introduction : à décider par Elisa, qui a écrit ce texte et refusé un arrêt au milieu.
- **Des questions jamais vues pour l'examen blanc** (60 à 120) : ses 40 questions viennent encore des pratiques. Gros travail d'écriture et de vérification.
- **Relier chaque question à une règle**, pour réviser des règles et non des questions.
- **Trois questions d'anciens cours dans chaque pratique**, l'enchaînement sans fondu d'une question à l'autre, « Tous les cours » en bouton plein de l'onglet Cours, « Où iras-tu en premier ? », la date d'arrivée façon GPS : idées à essayer avec de vrais élèves d'abord.
- La formule du score n'a jamais été confrontée à de vrais résultats d'examen.
