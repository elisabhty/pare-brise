# Équipe 5 : structure, simplicité, clarté pour tous

*Cinq spécialistes simulés. Vérifié sur les images et dans le code.*

## 1. Le verdict : 6,5 sur 10

Chaque écran est clair, mais les quatre onglets ne disent pas quatre choses : Accueil et Cours affichent le même titre et le même bouton, et Mon examen ne bouge presque pas. Le gros bouton suit le programme, pas l'élève : il oublie les échecs et ne sait pas dire « c'est fini pour aujourd'hui ».

**Une question par onglet.** Accueil : *je fais quoi, là ?* Cours : *où est ce cours ?* S'entraîner : *qu'est-ce que je rate ?* Mon examen : *est-ce que je suis au niveau ?*

## 2. Les points

**1. L'accueil oublie un échec.** *premiere-seance*, 11:49 à 11:59 : 3 sur 14, puis « Les limitations de vitesse ». `laSuite` ne cherche que les pratiques jamais faites. Or refaire jusqu'à réussir, sur trois séances espacées, laisse [68 % en mémoire après une semaine, contre 26 % en une seule séance](https://journals.sagepub.com/doi/full/10.1177/09637214221100484) (étude en laboratoire).
→ Le lendemain, l'accueil commence par la pratique ratée ou 10 erreurs. Une seule fois par jour, pour ne pas bloquer la route. Enlève : un choix à faire seul. *Petit. Sûr.*

**2. « Mes erreurs 39 » est faux.** *selon-les-jours*, élève à 38 : aucune erreur dans son état, mais 39 questions **réussies** à revoir. `toReview` mélange les deux, et le bouton n'en ouvre que 15.
→ « Erreurs » = ratées seulement. Le reste s'appelle « Pour ne pas oublier ». Plus de pastille. *Petit. Sûr.*

**3. S'entraîner doit montrer ce qu'on rate.** Tout vu, il propose de refaire le cours 1, déjà réussi.
→ Le bouton ouvre le cours qui a le plus d'erreurs (`erreursParCours` existe). Dessous, trois ronds : Pratiques, Examen blanc, Plus. Enlève : « Mes erreurs » et « 5 du jour », fondus dans le gros bouton. *Moyen. Sûr.*

**4. Mon examen attend une réponse qu'il ne demande pas.** Tant que l'élève n'a pas dit « j'ai mon numéro » (lien caché dans la feuille, *35-mon-examen-neph*), l'étape bloque tout, même son niveau.
→ Au 5e cours, poser la question. Ensuite, le titre dit le niveau. L'enjeu : [49,3 % de réussite en 2025](https://public.codesrousseau.fr/conseils-pratiques/702-taux-de-reussite-du-code-de-la-route-et-du-permis-de-conduire-en-2024.html), et se croire prêt trop tôt [fait moins apprendre](https://doi.org/10.1016/j.learninstruc.2011.08.003). *Moyen. Sûr.*

**5. L'app ne sait pas finir.** *premiere-seance*, 11:59 : « Premier cours terminé ! », « C'est fait pour aujourd'hui ! » et « Prendre le volant », ensemble. *39-ma-serie* : « À demain ! » au-dessus de « Revoir mes 9 erreurs ».
→ Séance faite = planning du jour vide, ou un cours ou une pratique terminés. Alors : aucun bouton plein. Plot fait signe 1 s. Enlève : deux messages sur trois. *Moyen. Avis d'équipe.*

**6. Accueil et Cours sont jumeaux.** *06-accueil* et *07-cours-la-route* : même titre, même « Reprendre le cours ».
→ Dans Cours, sur l'étape en cours, le bouton plein devient « Tous les cours ». Sur une autre borne : « Voir le cours » ou « Revoir le cours ». Enlève : un bouton. *Petit. À vérifier.*

**7. Le point orange dit « arrivé » à l'élève à 28.** Tous les cours vus : il touche le bout de la route, à 28 comme à 38. Voir son vrai progrès [aide à atteindre son but](https://eprints.whiterose.ac.uk/id/eprint/87431/).
→ Sur Accueil et Mon examen, il montre le niveau (`pctPret`, sans chiffre). Le bout = trois examens blancs à 37. *Petit. Sûr.*

**8. VoiceOver n'entend pas la semaine.** Le bouton dit « Ma semaine : ouvrir mon planning » et cache les jours.
→ « Ma semaine : 3 jours faits, aujourd'hui à faire. » Bouton principal : « Reprendre le cours 7, Les marquages au sol ». *Petit. Sûr dans le code, à essayer sur iPhone.*

**À supprimer :** la bulle « Une activité, et ta série continue ! » (la même pour cinq élèves sur huit) et la flamme du haut, déjà dite par la semaine.

### Les mots exacts
*Petite ligne / **titre** / [bouton plein] / lien*

| L'élève | Accueil | S'entraîner | Mon examen |
|---|---|---|---|
| Jour 1 | Cours 1 sur 35 · 11 min / **Reconnaître les panneaux** / [Voir le cours] | Sans note / **Que sais-tu déjà ?** / [Faire 5 questions] | 35 cours, puis l'examen / **Tu commences** / [Voir l'examen] |
| Lendemain d'un 3 sur 14 | Cours 1 · à refaire / **Reconnaître les panneaux** / [Refaire mes 11 erreurs] | pareil : un seul cours vu | pareil |
| 5 cours vus | Cours 6 sur 35 · 5 min / **Carrefours, giratoires et feux** / [Reprendre le cours] | À retravailler · 6 erreurs / **Les priorités aux intersections** / [Refaire ces questions] | 2 à 6 semaines d'attente / **As-tu ton numéro ?** / [Non, le demander] / Oui, je l'ai |
| Absent 6 jours | 5 questions · 2 min / **On repart d'ici** / [Commencer] | À retravailler… | inchangé |
| Séance faite | Aujourd'hui · fait ✓ / **À demain !** / Continuer | À retravailler… | inchangé |
| 12 cours, numéro reçu | Cours 13 sur 35 · 3 min / **Poids lourds, bus et motos** / [Reprendre le cours] | À retravailler… | 12 cours sur 35 / **Tu avances** / Rien à faire ici aujourd'hui. |
| Tout vu, 28 | 10 questions · 5 min / **Tes erreurs d'abord** / [Commencer] | À retravailler… | 28 sur 40, il faut 35 / **Il te manque 7 points** / [Voir où je les perds] |
| Tout vu, 38 | Examen blanc · 40 questions / **Encore 2 comme ça** / [Commencer] | Déjà réussies / **Pour ne pas oublier** / [Revoir 10 questions] | 38 sur 40, 1 fois sur 3 / **Tu y es presque** / [Faire un examen blanc] |
| Trois fois 37 | Trois examens réussis / **Tu as le niveau** / [Réserver ma place] | Pour ne pas oublier… | 30 €, en ligne / **Réserve ta place** / [Réserver ma place] |
| J-3 | 5 min / **10 questions, c'est tout** / [Commencer] | Pour ne pas oublier… | garder « J-3 », [Mes affaires] |
| Jour J | 14 h 30 / **C'est aujourd'hui !** / [Mes affaires] | **Rien à réviser** / [Respirer une minute] | garder |
| Raté | Jour 1 sur 7 / **Tes erreurs d'abord** / [Commencer] | À retravailler… | garder |

**Cours**, toujours : 7 sur 35 / **Les marquages au sol** / [Tous les cours]. À la fin : 35 sur 35 / **Toute la route est faite** / [Tous les cours].

**Attention :** la colonne « Examen dans 3 jours » de la planche est fausse : le script écrit `resa` au lieu de `jourj.resa`. Dans le code, Mon examen dit bien « J-3 », mais l'accueil garde « Examen blanc », même le jour J.

## 3. Notre grande idée : le GPS de l'examen

Un GPS dit la prochaine manœuvre et l'heure d'arrivée. On se trompe ? Il recalcule sans gronder.

- **0 s.** L'accueil s'ouvre. Au bout de la route, le centre d'examen. Sa distance, c'est ton niveau.
- **1 s.** Petite ligne : « Au niveau vers fin janvier ». Titre : la prochaine étape. Bouton : « Reprendre · 4 min ».
- **Retour de séance, 0 à 3 s.** Plot avance, sans coupure. La borne devient verte, le centre grandit.
- **3 à 4 s.** La date change en fondu. Puis « À demain ! ».
- **Après une absence, 0 à 1,5 s.** La ligne bleue se redessine depuis la voiture. « On repart d'ici », nouvelle date.
- **Trois fois 37.** Plot se gare devant le centre : « Tu as le niveau ».

Calcul : rythme des 14 derniers jours, cours, erreurs et examens blancs restants. Pas de date avant trois jours d'activité. Toujours « vers », jamais une promesse. Le centre ne recule jamais, seule la date bouge. Mouvements réduits : image fixe.

Enlève : le bouton Planning (toucher la date l'ouvre), la bulle, la flamme, « sur 35 ». *Gros. Avis d'équipe, à tester.*

## 4. À ne surtout pas faire

- Un pourcentage de « chances de réussir » : abstrait, et faux.
- Un onglet « Statistiques », ou un cinquième rond.
- Un reproche après une absence, ou un compteur de toutes les erreurs.

## 5. Désaccords

- **« Tous les cours » en bouton plein** : le designer de trajets craint de perdre le débutant. Retenu : essayer.
- **Aucun bouton quand c'est fini** : le designer de tableaux de bord veut garder l'élan. Retenu : le lien « Continuer ».
- **« Ton point faible »** : trop dur pour la spécialiste du français simple. Retenu : « À retravailler ».
