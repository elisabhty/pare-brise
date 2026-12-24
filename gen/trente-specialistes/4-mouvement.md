# Équipe 4 : gestes, mouvement, son, beauté

*Spécialistes simulés. Rien d'essayé sur iPhone.*

## 1. Le verdict

L'image est belle et rien n'agresse. Mais l'app se fige à chaque moment fort : quand je réponds, quand je finis, quand je reviens. Je décide, et la route ne me répond pas. **Note : 6,5/10.**

## 2. Les points

### 1. Juste et faux se ressemblent
- **On voit** : `20-` et `21-pratique-reponse`, `r5/03-priorites-1`. Même fondu, même vue d'en haut, même case blanche. Seuls un mot, une marque et un son changent. Le son du faux est un buzzer (dent de scie, 196 Hz, qui descend).
- **Pourquoi** : sur simulateur, s'entraîner en faisant des erreurs prépare mieux aux situations semblables, et réduit l'excès de confiance ([Ivancic et Hesketh, 2000](https://researchers.mq.edu.au/en/publications/learning-from-errors-in-a-driving-simulation-effects-on-driving-s/)). Eux conduisaient ; ici on répond : à vérifier.
- **Faire** : la voiture exécute la réponse (partie 3). Dès maintenant, au toucher : bouton à 0,97 en 90 ms, déclic de ceinture (deux clics de 12 ms, 1 800 puis 900 Hz, à 45 ms d'écart).
- **Enlève** : le buzzer. **Effort** : petit (son), gros (voiture). Constat sûr.

### 2. L'attente regarde au mauvais endroit
- **On voit** : `18-pratique-la-situation`, planche 10:33 à 10:38. Cinq secondes environ, la moitié de l'écran montre un volant vide et un chiffre énorme. Le danger arrive en haut, en petit. Sur petit iPhone, la route n'a plus qu'un tiers. À 11:03, volant et réponses se superposent.
- **Pourquoi** : prévoir la suite d'une scène distingue conducteurs expérimentés et novices ([Crundall, 2016](https://trid.trb.org/View/1376893)). C'est donc la route qu'il faut regarder.
- **Faire** : la planche descend à 150 px : « 1 sur 14 · 70 km/h » et la phrase. La route prend 80 % de l'écran. La voiture ralentit en 900 ms, le moteur baisse avec elle. À 420 ms, la planche remonte avec la question : 480 ms, `cubic-bezier(.32,.72,0,1)`. Tout s'arrête ensemble. Caméra et échelle fixes : la planche glisse sur le bitume, **aucun zoom**.
- **Enlève** : le volant, le grand chiffre. **Effort** : moyen. Constat sûr ; cadrage tenu à vérifier.

### 3. La fin du cours s'éteint
- **On voit** : `15-lecon-fin`, planche 10:21 à 10:32. Un saut de 1,5 s et des confettis (code), puis Plot bras ballants. L'élève quitte la route pour un studio vide. À 10:19, l'image passe par le noir : à vérifier sur iPhone.
- **Pourquoi** : le moment le plus fort et la fin pèsent lourd dans le souvenir ([méta-analyse, 2022](https://ideas.repec.org/a/eee/jobhdp/v170y2022ics0749597822000334.html)).
- **Faire** : finir sur la route des 35 cours.
  - 0 s : fondu de 620 ms, la voiture roule déjà.
  - 0,9 s : elle s'arrête à la borne du cours.
  - 1,0 s : la borne devient verte (240 ms), la coche se pose (380 ms, `cubic-bezier(.34,1.35,.64,1)`), une note, une vibration.
  - 1,4 s : pouce levé.
  - 3,6 s : Plot regarde le bouton. Ensuite, un petit geste toutes les 5 à 7 s, jamais deux fois le même.
  - Texte : « Bravo ! » et le bouton.
- Ce roulage existe déjà, à l'accueil : il faut l'avancer.
- **Enlève** : le studio, les confettis, « Cours 1 terminé ✓ ». **Effort** : moyen. Sûr.

### 4. Le résultat dit un chiffre, pas un chemin
- **On voit** : planche 11:49, deux Plot superposés (fondu entre deux poses). À 11:53, pouce levé après 3 sur 14 : cela sonne faux.
- **Faire** :
  - Tout de suite : pas de fondu si Plot est déjà là ; après un échec, il montre le bouton.
  - Ensuite, **la mélodie du résultat** : une perle par question sur le bord bombé, 90 ms chacune (45 ms pour 40 questions). Juste : elle se remplit, avec une note qui monte (do, ré, mi, sol, la). Faux : elle reste creuse, et c'est un **silence**, jamais une fausse note. Le score compte au même rythme. En refaisant ses erreurs, l'élève bouche les trous et entend l'air entier.
- **Enlève** : « Erreurs » et « Réussies » deviennent un seul bouton, « Relire ». **Effort** : petit, puis moyen. Constats sûrs ; mélodie : avis d'équipe.

### 5. Entre deux questions, la route s'arrête
- **On voit** : dans le code, le même fondu de 520 ms, jusqu'à 14 fois. `17-entrainer` : une photo figée, puis encore un fondu.
- **Pourquoi** : une coupe dans un mouvement passe inaperçue 32 % du temps, contre 9 % entre deux scènes sans lien, et le son y compte beaucoup ([Smith, 2017](https://ualresearchonline.arts.ac.uk/id/eprint/21152/2/4592cb6f-bad6-4ef9-a488-be3cb33fee43.pdf)).
- **Faire** :
  - « Suivant » : la voiture repart (300 ms) ; à 250 ms, fondu de 520 ms vers une scène qui roule déjà à la même allure ; le moteur ne coupe jamais. D'abord pour les 86 situations filmées ; depuis une vue d'en haut, fondu actuel.
  - S'entraîner : montrer la vraie première situation, au ralenti (0,3). Au toucher, onglets et ronds descendent en 320 ms : on y est déjà.
- **Enlève** : une transition par pratique. **Effort** : moyen. À vérifier : fluidité.

### 6. L'accueil salue tout le monde pareil
- **On voit** : `selon-les-jours`. Huit élèves, huit fois le même salut. « Séance faite » ressemble à « Absent 6 jours ». L'heure et le paysage changent ; Plot, non.
- **Faire**, sans un mot :
  - **à faire** : phares allumés, il tapote le volant, regarde le bouton ;
  - **fait** : phares éteints, il s'étire, bras derrière la tête ;
  - **retour** : il dort, ouvre les yeux (600 ms), sourit.
- **Enlève** : la bulle « Une activité, et ta série continue ! » (5 écrans sur 8). **Effort** : moyen. Constat sûr.

### 7. Une grammaire courte
- **Planche** : 480 ms, sans rebond. **Petits objets** : 380 ms, dépassement de 4 %. **Voiture** : 300 à 900 ms, départ et arrivée doux. **Caméra** : fixe. **Fondu** : seulement si le lieu change.
- **Quatre sons** : ceinture (valider), note (juste), frein doux (faux), moteur (route). Toujours doublés par l'image.
- Trop d'effets nuit autant que pas d'effets ([Kao, 2020](https://www.x-mol.com/paper/1307980428882448384), sur un jeu). Les animations restent [brèves et facultatives](https://developer.apple.com/design/human-interface-guidelines/motion.md).
- Rien ne vibre tant que la coque iOS n'est pas publiée. **Effort** : petit. Sûr.

## 3. Notre grande idée : la double commande

Dans une auto-école, le moniteur a ses pédales. **Plot aussi.** Il est assis à ta droite. Tu réponds, la voiture t'obéit. Si tu te trompes, il freine. On ne conduit pas : on décide.

- **0 s** : « Valider ». Déclic de ceinture. Les autres réponses pâlissent (250 ms).
- **0,25 s** : la scène repart à mi-vitesse, même caméra.
- **Juste** : la voiture ralentit jusqu'à la ligne, l'autre passe devant toi. À 1,6 s : une note, « Juste ».
- **Faux** : la voiture avance, comme tu l'as dit. À 1,15 s, Plot se penche dans l'image par la droite (320 ms) et freine : arrêt en 500 ms, le nez plonge un peu, frein doux. **Rien n'est touché, jamais.** À 1,65 s : « Faux », et la phrase.
- **2,6 s** : il te regarde, sourit, sort (400 ms).
- **2,8 s** : la règle dessinée, comme aujourd'hui.
- « Suivant » marche dès 0,25 s.

Au résultat, une seule ligne : « Plot a freiné 4 fois. » Puis un jour : « Plot n'a pas freiné. » À l'examen blanc, son siège est vide : tu fais sans lui.

Le bon geste est déjà écrit pour 169 des 216 situations de route. Dans 112, la voiture roule et doit ralentir ou s'arrêter : y marquer à la main les réponses où Plot freine. Commencer par le cours 3. **Effort** : gros.

## 4. À ne surtout pas faire

- Montrer un accident, un écran rouge, une caméra qui tremble.
- Faire attendre : tout mouvement se saute d'un toucher.
- Fêter chaque bonne réponse : la récompense, c'est la route qui continue.

## 5. Désaccords

- **Geste automatique** : les testeurs simulés l'avaient voulu « sur demande » (décision C3). Trois le veulent après chaque réponse, deux seulement après une erreur. À trancher avec de vrais élèves.
- **Fin de cours** : la directrice de l'animation garderait le studio, où l'on voit Plot en entier. Les autres préfèrent la borne.
- **Mélodie** : la directrice artistique craint l'effet jouet.
