# Brick Badaboum

Un casse-brique de 100 niveaux, sur téléphone et ordinateur, en français et en anglais. Gratuit, sans publicité, sans achat, sans compte.

**Jouer : <https://aremy.github.io/brick-badaboum/>**

## Le jeu

- **100 niveaux** dessinés à la main, en dix mondes. La balle accélère doucement et une nouvelle brique arrive régulièrement, avec une courte explication.
- **18 briques** : solides, explosives, mobiles, fantômes, casquées, à cadenas… Chacune se reconnaît à son signe, sauf la brique mystère.
- **12 bonus et 7 malus**. Un effet sur la raquette reste jusqu'à son contraire ; un effet sur la balle dure 14 secondes.
- **Bombes et frelons** : un tir les arrête, sauf s'ils sont blindés. Un choc rétrécit la raquette d'un cran, il ne coûte jamais une balle.
- **Trois étoiles par niveau** : le finir, ne perdre aucune balle, battre le temps. Elles débloquent des raquettes et des balles, purement décoratives.
- **Coup de pouce gratuit** après trois échecs ; après six, on peut passer au niveau suivant.

| | Souris | Doigt | Clavier |
|---|---|---|---|
| Bouger | déplacer | glisser n'importe où | ← → |
| Lancer | cliquer | toucher | Espace |
| Pause | bouton | bouton | P ou Échap |

La progression reste dans le navigateur (`localStorage`, clé `brick-badaboum`). Le jeu n'appelle aucun service extérieur.

## Lancer chez soi

Rien à installer :

```sh
npm start   # puis http://localhost:8000
npm test    # Node 22 ou plus récent
```

## Mettre en ligne

Une seule fois : **Settings → Pages → Deploy from a branch → `gh-pages` / (root)**. Ensuite, chaque envoi sur `main` lance les tests, puis réécrit la branche `gh-pages` s'ils passent : ne la modifiez pas à la main.

## Polices

[Dela Gothic One](https://fonts.google.com/specimen/Dela+Gothic+One) et [Familjen Grotesk](https://fonts.google.com/specimen/Familjen+Grotesk), sous licence SIL OFL (`assets/LICENSE-fonts.txt`). Dessins et sons sont produits par le code.
