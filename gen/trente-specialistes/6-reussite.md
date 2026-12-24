# 6. Réussir l'examen, la confiance, et les autres apps

*Équipe simulée. « Sûr » = lu dans le code ou vu sur l'image. Aucun vrai élève n'a testé.*

## 1. Verdict : 6/10

L'app apprend bien, mais son accueil est le même à 28 et à 38 sur 40, et son examen blanc repose des questions déjà corrigées. On la choisirait pour sa 3D ; on lui ferait confiance si elle annonçait un score avec sa marge, puis montrait si elle avait raison.

**Les autres.** En 2025, [49,3 % des passages](https://www.lepermislibre.fr/code-route/rater-code-de-la-route/) sont réussis. Les avis App Store affichés datent souvent de 2020 à 2025.
- [Ornikar](https://apps.apple.com/fr/app/code-de-la-route-permis-2026/id1612432450) affiche des « chances de réussir », sans expliquer le calcul sur sa page. Une élève y regrette des questions répétées.
- [En Voiture Simone](https://apps.apple.com/FR/app/id1448880045) : gratuite, 4,8 sur 5. Un avis trouve que l'explication se ferme trop vite.
- Sur [Trustpilot](https://ca.trustpilot.com/review/ornikar.com) (novembre 2026), un élève soupçonne les heures de conduite conseillées de servir à vendre. **Notre estimation ne vendra donc jamais rien.**
- Au Royaume-Uni, l'[app officielle](https://apps.apple.com/be/app/id463295925) a aussi sa jauge.

Aucune de ces pages n'annonce de marge d'erreur (à vérifier dans les apps).

## 2. Les points

### 1. Dire le score probable, avec sa marge
**On voit** : `selon-les-jours`, « blanc 28 » et « blanc 38 » : deux accueils identiques. Dans Mon examen, le niveau se réduit à « 0 sur 3 » ou « 1 sur 3 ».
**Pourquoi** : la règle « 37, trois fois de suite » est prudente, mais presque muette et sensible au hasard. Un élève qui vaut 38 en moyenne réussirait 99 fois sur 100 ; il n'enchaîne trois 37 du premier coup que 64 fois sur 100 (calcul binomial).

**La formule**
- *Preuve* : une réponse sans aide à une question jamais vue, ou pas revue depuis 14 jours. Une par question ; on garde les 120 dernières.
- Poids `w` des 10 thèmes : conducteur 10, usagers 5, mécanique 4, circulation 4, route 4, environnement 3, notions 3, sécurité 3, véhicule 3, secours 1.
- `g = (justes + 6) / (preuves + 8)`
- Par thème : `q = (justes du thème + 8g) / (preuves du thème + 8)`
- Score : `S = Σ w·q`
- Écart : `E = √( Σ w·q(1−q) + Σ w²·q(1−q)/(preuves du thème + 8) )`
- Affiché : de `S − 1,28E` à `S + 1,28E`, arrondis, 40 au plus.

**Exemples** : un blanc à 28 → 24 à 33. 33, 36, 38 → 33 à 38. 37, 38, 38 → 35 à 40.

**Garde-fous**
- Moins de 40 preuves : aucun chiffre.
- « Prêt » : 120 preuves, chaque thème vu, `S − 1,28E ≥ 35`, dernier blanc de moins de 14 jours.
- Après 14 jours sans preuve : « À vérifier », jamais de baisse.
- Après un examen raté, on repart de zéro, comme aujourd'hui.

**Simulation** (six blancs au plus, script `_calc6/v.py`) : l'élève qui vaut 38 est reconnu dès le 3e blanc 77 fois sur 100, contre 63. Celui qui vaut 34 est dit prêt à tort 1 fois sur 100, comme aujourd'hui ; celui qui vaut 36, 25 fois contre 21. On gagne surtout en information.

**Les mots**
- Avant : « 40 questions, et je te dis où tu en es. »
- Ensuite, sur l'accueil : « Si c'était aujourd'hui : entre 33 et 38. »
- Prêt : « Tu as de la marge. » Bouton : « Réserver ma place ».
- Au toucher : « Calculé sur nos questions, pas sur celles de l'examen. »

**Enlève** : « 0 sur 3 », les barres, « Comment c'est compté ? ». **Effort** : moyen. À vérifier avec de vrais résultats.

### 2. Un examen blanc avec des questions neuves, bien dosées
**On voit** (sûr, `examBlanc()`) : les 40 questions viennent toutes des pratiques (342 dans `exercices.json`, 428 selon le dossier), donc déjà corrigées pour qui a tout fait. Et rien ne dose les thèmes : sur 2 000 tirages simulés, « circulation » en prend 18 en moyenne (de 9 à 27), « conducteur » 5.
**Pourquoi** : revoir les mêmes questions peut gonfler la note et créer de faux « prêts » ([étude, extrait lu](https://openpublishing.library.umass.edu/pare/article/1613/galley/1564/view)). La répartition publiée par [En Voiture Simone](https://www.envoituresimone.com/code-de-la-route/guides/examen-code-de-la-route-plus-facile-entrainement) est celle de nos poids `w`.
**Faire** : tout de suite, tirer selon ces quotas. Ensuite, écrire 120 questions gardées pour les blancs. Page de départ : « 40 questions neuves. 35 pour réussir. »
**Enlève** : l'illusion. **Effort** : petit, puis gros. À vérifier : nos thèmes ne recoupent peut-être pas ceux de l'examen.

### 3. Après un blanc, tout doit changer
**On voit** : après 28 sur 40, l'accueil repropose « Examen blanc », et S'entraîner « Refaire la pratique, cours 1 », à côté de 39 erreurs.
**Faire**
- Au résultat, « Il en fallait 35 » (la barre le montre déjà) devient « Le conducteur t'a coûté 5 points. »
- Bouton : « Revoir mes 12 erreurs ». « Tout refaire » disparaît : enchaîner deux blancs use les questions (avis d'équipe).
- Le lendemain, l'accueil : « Le conducteur · 8 questions », bouton « Commencer ». Le blanc revient en gros bouton deux jours plus tard ; il reste libre dans S'entraîner.

**Enlève** : un bouton. **Effort** : petit. Sûr.

### 4. De J-3 au jour J : de moins en moins
**On voit** : la fonction qui choisit le gros bouton (`laSuite()`) ne lit pas la date : le matin même, à qui a tout vu, elle propose un examen blanc ; seule la bulle de Plot sait (sûr, code). La colonne « Examen dans 3 jours » ne compte pas : sa date de test est mal rangée (`etats.py`).
**Faire**, sur l'accueil :
- **J-3** : « Dernier examen blanc ».
- **J-2** : « Mes erreurs », 10 au plus.
- **J-1** : « C'est demain ». Bouton « Mes affaires » ; lien « 5 questions que tu sais ».
- **Jour J** : « 14 h 30 », en géant. Bouton « Mes affaires » ; lien « Respirer une minute ». Ni flamme, ni question.

**Enlève** : presque tout. **Effort** : moyen.

### 5. L'après : utiliser le vrai relevé
**On voit** (sûr, `jourj.js`) : après un échec, l'app demande le nombre de fautes, puis bâtit son plan sur ses propres données. Or le relevé donne les [fautes par thème](https://www.ornikar.com/code/examen/apres/resultat-code).
**Faire**
- **Raté** : « Touche les thèmes de ton relevé », dix dessins. Les jours 1 à 3 du plan sont ces thèmes.
- **Réussi** : « Code en poche ! », puis « Tu n'as plus besoin de moi pour le code. » Plus de flamme, plus de relance.

**Enlève** : la rangée « 6 à 11+ ». **Effort** : petit.

### 6. La série parle trop, et trop tôt
**On voit** : « Une activité, et ta série continue ! » sur cinq accueils sur huit. Dans `coach-core.js`, elle passe avant « Tu as le niveau : réserve ta place ! » (sûr).
**Faire** : la faire passer en dernier, et jamais quand tous les cours sont vus. La raison de revenir devient le score qui bouge : « Hier 31 à 37. Aujourd'hui 33 à 38. »
**Enlève** : une pression. **Effort** : petit.

## 3. Notre grande idée : l'app qui annonce, puis se vérifie devant toi

L'arc au point orange existe déjà. Il gagne une **zone claire**, le score probable, et un trait fixe, 35.

- **Avant le blanc** : la zone se pose sur l'arc en 0,8 s. « Je dis : entre 33 et 38. »
- **Résultat, 0 s** : arc vide, zone pâle, trait 35.
- **0,4 à 2,6 s** : le point avance, le chiffre monte jusqu'à 36.
- **2,6 s** : il s'arrête dans la zone, une vibration douce, Plot hoche la tête. S'il tombe dehors, Plot se gratte la tête : « Je me suis trompé. » L'app se trompe, pas l'élève.
- **3,2 à 4,4 s** : la zone glisse : « Maintenant : entre 34 et 39. »
- **Un jour, toute la zone passe le trait.** Le trait devient une coche. Pas de confettis : « Tu as de la marge. »
- **Après le vrai examen**, l'élève entre son score sur le même arc : « J'avais dit 35 à 39. Tu as eu 37. »

Plus tard, si Elisa accepte un envoi anonyme et facultatif, l'app pourra publier sa justesse.

## 4. À ne surtout pas faire

- Écrire « 92 % de chances de réussir » : aucun vrai résultat ne le soutient.
- Lier l'estimation à un achat, ou bloquer la réservation : l'élève décide.
- Faire baisser le score pour faire revenir.

## 5. Désaccords

- **Annoncer un score bas avant l'épreuve ?** La designer de confiance : toujours. Le responsable de la fidélité : cela décourage. Accord : avant le blanc, la zone ne s'affiche que si elle touche 35 ; après, toujours.
- **Garder « trois fois 37 » ?** Le chef de produit l'aime : elle se dit en une phrase. La statisticienne non. Accord : la garder tant que les 120 questions neuves manquent.
