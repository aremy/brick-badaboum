# Brick Badaboum

Casse-brique statique : HTML, CSS et modules JavaScript, sans dépendance ni compilation. Le README décrit le jeu.

## Où est quoi

| Fichier | Rôle |
|---|---|
| `js/catalog.js` | Briques, bonus, malus : textes, solidité, fréquence, niveau d'arrivée (`from`) |
| `js/levels.js` | Les 100 niveaux en caractères, les couleurs des dix mondes, les temps à battre (`PAR`) |
| `js/engine.js` | Les règles, sans affichage ni son. Émet des événements dans `game.events` |
| `js/bot.js` | Joueur automatique : anime l'accueil, vérifie les niveaux dans les tests |
| `js/draw.js` | Dessin des briques, gélules, ennemis, raquettes et balles à gagner |
| `js/render.js` | Une image de jeu : objets et effets |
| `js/frame.js` | Le décor fixe, un tracé par monde |
| `js/main.js` | Écrans, commandes, boucle |
| `js/strings.js`, `store.js`, `progress.js`, `sound.js` | Textes, sauvegarde, étoiles et récompenses, sons |

## Décisions

- **Style** : minimaliste et moderne, inspiré de Tron et Matrix (sans rien en copier) : fond presque noir, traits fins, aplats, une couleur dominante par monde et une seule qui contraste, briques qui se défont en chiffres. Ni halo ni lueur : l'auteur ne veut pas de néon cliché. Un seul écran agrandi d'un bloc (1rem = 10 unités de jeu), menus en lignes de texte ; des pages qu'on tourne, aucun défilement. Essayés et écartés : jouet des années 70, pixels, néon, version claire, « application web », métal riveté années 90, sol en cubes et lumières (trop chargé, trop lourd).
- **Fluidité** : l'absence de saccade passe avant tout, sans réglage automatique de la qualité. Le décor est une image fixe sous un canvas transparent ; par image, seulement des aplats, des traits et des dessins gardés (`stamp`). Jamais `shadowBlur`, dégradé, mélange ou aplat plein écran dans `render.js`. Téléphone de référence : Pixel Pro, 120 images par seconde. Tous les dessins tiennent sur une planche (`stamp`) remplie avant le niveau par `prepare` : ne jamais créer d'image ni de canvas en pleine partie. Particules : 44 chiffres et 36 étincelles au plus, un seul tracé par couleur.
- **Impacts** : nervosité à la Nex Machina. Pas d'arrêt sur image (sur téléphone, il passe pour une saccade) : secousse courte, briques repoussées, ralenti sur la dernière brique. Rien de tout cela avec `prefers-reduced-motion`.
- **Rythme** : l'auteur veut que ça avance. Balle de 400 à 520 px/s au départ, jusqu'à +28 % en cours d'échange, chutes rapides, coup de pouce dès 4 s sans brique cassée quand il en reste 8 ou moins, léger guidage pour les 4 dernières. Après tout changement de vitesse, recalculer `PAR`.
- **Mouvement** : entrée des briques en vague, voisines écartées par les chocs, raquette qui penche, balle étirée. Tout s'efface avec `prefers-reduced-motion`.
- **Effets** : raquette = permanent jusqu'au contraire, d'un niveau à l'autre et même après une balle perdue. Balle = 14 secondes. Le contraire annule d'abord.
- **Lisibilité** : bonus et malus se distinguent par la forme, pas seulement par la couleur. Chaque brique a son signe.
- **Équité** : rien à acheter. Un ennemi ne coûte jamais une balle. Aide gratuite après 3 échecs, passage possible après 6. Quand il reste peu de briques et que rien ne casse, un bonus utile tombe.
- **Décoratif seulement** : aucune raquette ni balle gagnée ne change les règles.
- **Marques** : ne pas reprendre les noms, dessins ou sons de Breakout (Atari) ou d'Arkanoid (Taito).
- **Application** : installable et jouable hors connexion (`sw.js`, `manifest.webmanifest`). La publication remplace `VERSION` par le numéro du commit, ce qui déclenche la mise à jour ; elle ne recharge la page que sur l'accueil.

## Règles

- Tout texte existe en français et en anglais (`[fr, en]`).
- Lancer `npm test` après toute modification : il vérifie les niveaux (forme, ordre d'arrivée des briques, rien d'inaccessible), et un joueur maladroit doit tous les finir.
- Garder compatibles les sauvegardes existantes : ne pas renommer les clés de `store.js`, ni les `id` des raquettes et des balles.
- Tout nouveau fichier chargé par le jeu s'ajoute à `FILES` dans `sw.js` (un test le vérifie).
- Essai dans un navigateur : ouvrir `/?essai`, puis `essai.start(42)`, `essai.auto()`, `essai.game.take('fire')`.

## À décider plus tard

- [ ] Difficulté : à ajuster après de vraies parties. Leviers : `ballSpeed`, la part des malus dans `pick`, `PAR`.
- [ ] Musique ? Mesure d'audience, comme les autres sites ? Éditeur de niveaux ?
- [ ] Articles en anglais et en français dans `aremy/aremy.github.io`, pour l'ajouter au menu Toys.
