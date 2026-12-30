# Brick Badaboum

Un casse-brique de 100 niveaux, sur téléphone et ordinateur, en français et en anglais. Gratuit, sans publicité, sans achat, sans compte.

**Jouer : <https://aremy.github.io/brick-badaboum/>**

## Le jeu

- **100 niveaux** dessinés à la main, en dix mondes. La balle accélère doucement et une nouvelle brique arrive régulièrement, avec une courte explication.
- **Un mur qui grandit** : dès le niveau 11, il dépasse de l'écran et descend à mesure qu'on le vide. Deux étages d'abord, quatre à la fin.
- **18 briques** : solides, explosives, mobiles, fantômes, casquées, à cadenas… Chacune se reconnaît à son signe, sauf la brique mystère.
- **Dix gardiens**, un au bout de chaque monde, avec chacun son attaque. Un coup au cœur compte triple.
- **12 bonus et 7 malus**. Un effet sur la raquette reste jusqu'à son contraire ; un effet sur la balle dure 14 secondes. Le tirage dépend des briques en jeu, et chaque niveau repart à neuf.
- **Bombes et intrus** : un tir les arrête, sauf s'ils sont blindés. Un choc rétrécit la raquette d'un cran, il ne coûte jamais une balle.
- **Trois étoiles par niveau** : le finir, ne perdre aucune balle, battre le temps. Elles débloquent des raquettes et des balles, purement décoratives.
- **Coup de pouce gratuit** après trois échecs ; après six, on peut passer au niveau suivant.

| | Souris | Doigt | Clavier |
|---|---|---|---|
| Bouger | déplacer | glisser n'importe où | ← → |
| Lancer | cliquer | toucher | Espace |
| Pause | bouton | bouton | P ou Échap |

La progression reste dans le navigateur (`localStorage`, clé `brick-badaboum`). Le jeu n'appelle aucun service extérieur.

**Installer le jeu** : Réglages → Installer le jeu, ou sur iPhone Partager → Sur l'écran d'accueil. Il marche ensuite sans connexion et se met à jour tout seul.

## Lancer chez soi

Rien à installer :

```sh
npm start   # puis http://localhost:8000
npm test    # Node 22 ou plus récent
```

## Mettre en ligne

Une seule fois : **Settings → Pages → Source : GitHub Actions**. Ensuite, chaque envoi sur `main` lance les tests, puis publie le site s'ils passent.

## Police

[Saira](https://fonts.google.com/specimen/Saira), sous licence SIL OFL (`assets/LICENSE-fonts.txt`). Dessins et sons sont produits par le code.
