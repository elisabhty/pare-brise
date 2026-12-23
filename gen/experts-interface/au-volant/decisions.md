# « Au volant » : vingt experts en interface, deux lectures (23 décembre 2026)

**Ces experts sont simulés** : une IA a joué chaque métier (architecture de l'information, design iOS, typographie, animation, jeux, accessibilité, conduite, pédagogie…). Rien ici ne vient de vraies personnes, et rien n'a été essayé sur un vrai iPhone.

Point de départ, Elisa : « Avant une question, il y a comme un zoom brutal. Faire passer 20 experts UI UX pour redésigner l'appli. »

## Le zoom, mesuré

Les 35 pratiques jouées en entier, dans l'ordre, à 393 × 852, la caméra relevée toutes les 40 ms de 1,2 s avant à 1,7 s après chaque question (332 situations). « Zoom visible » : une taille qui change de plus de 5 % image après image, hors d'un fondu.

| | avant | après |
|---|---|---|
| situations avec un zoom visible | 322 sur 332 | 0 sur 332 |
| le plus fort | × 4,2 | × 1,01 |
| la caméra bouge encore une fois la question posée | 136 | 0 |

Une première mesure disait déjà « zéro » à tort : elle comptait deux fois la réponse précédente et ne voyait qu'une situation sur deux. Le tableau vient de la mesure refaite, où chaque question est vérifiée à l'écran.

Le même défaut existait dans les séries de questions, quand la question montre un panneau (jusqu'à × 6 en 0,7 s) : corrigé aussi, 15 questions relues, aucun zoom.

Trois causes, trois règles :

1. La planche montait après la vidéo et rétrécissait l'image → elle a sa hauteur définitive dès la première image (`mesure`, `fenetre`).
2. La caméra changeait de place et d'objectif pour « lire » la scène → une seule caméra par situation (`fixe`) ; elle tourne un peu la tête pendant le freinage, jamais après.
3. Les changements d'angle étaient des vols → ce sont des fondus.

## Première lecture → la direction « Au volant »

Quatre groupes (`groupe-1` à `groupe-4.json`) qui ne se parlaient pas sont arrivés à la même idée : l'écran est un pare-brise, le bas est le tableau de bord. Bleu : j'agis. Feuille blanche : je lis. Le bord est la jauge. Le bouton est un panneau de direction.

## Seconde lecture (`lecture2-A.json`, `lecture2-B.json`) → ce qui a été corrigé

Notes moyennes données par les experts simulés : 5,25 → 7,25 (experts 1 à 10) et 4,7 → 7,2 (experts 11 à 20), avant les corrections ci-dessous.

- **Bloquant** : Plot grossissait entre deux questions de cours → fondu, et la même taille d'une question à l'autre.
- **Bloquant** : dans trois vidéos, la caméra tournait encore une seconde après l'affichage de la question → le regard se pose pendant le freinage.
- S'entraîner : huit ronds → quatre, le reste derrière « Plus ». Des mots clairs (« Examen rapide », « Défier un ami », « Aide-mémoire »).
- Une pastille chiffrée = quelque chose t'attend. Les 40, 20 et 11 ont disparu.
- Correction : une seule tuile blanche, la bonne ; les autres restent lisibles (5,9:1) ; les réponses et la planche ne bougent plus (30 questions mesurées, 0 px) ; « Non : … » et la phrase répétée dans la bulle sont retirés.
- Sous la moitié de bonnes réponses, le grand bouton est « Revoir le cours ».
- Accueil : la semaine en sept points, le planning écrit en toutes lettres. Planning : son titre, et « À refaire » une seule fois.
- Le bouton principal est à la même hauteur sur Accueil et Cours, et à la même hauteur sur S'entraîner et Mon examen (titres de même longueur).
- Arrivée : Plot garde sa taille d'une page à l'autre.
- Ciel bleu derrière Plot (plus de crème), soir plus clair.
- Décodeur : « Forme », « Couleur », des ronds de même taille.
- Leçons : une écriture à la fois ; un panneau dont on parle n'est plus caché par un arbre ; plus de panneaux empilés.
- Petits écrans : la borne ne bouche plus l'accueil ; après une longue explication, la bonne réponse défile d'elle-même jusqu'à être visible.

## Laissé de côté

- Des réponses claires sur la planche bleue (Lou Castel) : le blanc est réservé à la bonne réponse, deux experts l'ont demandé.
- La question rappelée en une ligne coupée pendant la correction (Claire) : un texte coupé se lit mal ; l'explication se comprend maintenant seule.
