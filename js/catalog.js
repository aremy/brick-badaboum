// Ce que contient le jeu : briques, bonus et malus. Textes en [français, anglais].
// `from` : premier niveau où l'élément apparaît. Les tests vérifient que les niveaux le respectent.

export const BRICKS = {
  1: { hp: 1, from: 1, name: ['Simple', 'Plain'], text: ['Un coup suffit.', 'One hit is enough.'] },
  g: { hp: 1, from: 2, name: ['Cadeau', 'Gift'], text: ['Lâche toujours un bonus, jamais un malus.', 'Always drops a bonus, never a penalty.'] },
  2: { hp: 2, from: 4, name: ['Double', 'Double'], text: ['Deux coups. Les voyants indiquent combien il en reste.', 'Two hits. The lights show how many are left.'] },
  3: { hp: 3, from: 8, name: ['Triple', 'Triple'], text: ['Trois coups, trois voyants.', 'Three hits, three lights.'] },
  x: { hp: 1, from: 11, name: ['Pétard', 'Firecracker'], text: ['Explose et abîme toutes ses voisines.', 'Blows up and damages every neighbour.'] },
  b: { hp: 1, from: 15, name: ['Bombe', 'Bomb'], text: ['Lâche une bombe qui tombe tout droit. Évitez-la, ou tirez dessus.', 'Drops a bomb that falls straight down. Dodge it, or shoot it.'] },
  '#': { hp: Infinity, from: 21, name: ['Acier', 'Steel'], text: ['Incassable. Inutile de la détruire pour finir le niveau.', 'Unbreakable. You can finish the level without it.'] },
  n: { hp: 1, from: 27, name: ['Nid', 'Nest'], text: ['Libère un intrus : il tourne un peu, puis fonce sur la raquette. Un tir l’arrête.', 'Releases an intruder: it circles, then dives at the paddle. One shot stops it.'] },
  '?': { hp: 1, from: 33, name: ['Mystère', 'Mystery'], text: ['Le premier coup révèle sa vraie nature. Tout est possible, sauf l’acier.', 'The first hit reveals what it really is. Anything but steel.'] },
  m: { hp: 2, from: 41, name: ['Navette', 'Shuttle'], text: ['Fait l’aller-retour sur sa ligne. Deux coups.', 'Glides back and forth along its row. Two hits.'] },
  5: { hp: 4, from: 46, name: ['Coffre', 'Safe'], text: ['Quatre coups. Un pétard bien placé aide beaucoup.', 'Four hits. A well-placed firecracker helps a lot.'] },
  f: { hp: 1, from: 51, name: ['Fantôme', 'Ghost'], text: ['S’efface par moments : la balle passe alors au travers.', 'Fades in and out: while faded, the ball goes through.'] },
  r: { hp: 2, from: 56, name: ['Repousse', 'Regrower'], text: ['Deux coups. Entamée, elle se répare au bout de six secondes.', 'Two hits. Once damaged, it heals after six seconds.'] },
  B: { hp: 1, from: 61, name: ['Bombe blindée', 'Armoured bomb'], text: ['Comme la bombe, mais les tirs rebondissent dessus. Il faut l’éviter.', 'Like the bomb, but shots bounce off. You have to dodge it.'] },
  h: { hp: 1, from: 66, name: ['Casquée', 'Helmet'], text: ['Protégée par en dessous. Touchez-la par le côté ou par le dessus.', 'Shielded from below. Hit it from the side or from above.'] },
  N: { hp: 1, from: 71, name: ['Nid blindé', 'Armoured nest'], text: ['Son intrus porte une armure : aucun tir ne l’arrête.', 'Its intruder wears armour: no shot can stop it.'] },
  l: { hp: 1, from: 78, name: ['Cadenas', 'Padlock'], text: ['Incassable tant qu’il reste une brique clé.', 'Unbreakable while a key brick remains.'] },
  k: { hp: 1, from: 78, name: ['Clé', 'Key'], text: ['Cassez toutes les clés pour ouvrir les cadenas.', 'Break every key to open the padlocks.'] },
}

// weight : fréquence relative. La raquette garde ses effets ; la balle les perd au bout de BALL_TIME secondes.
export const BALL_TIME = 14
export const CAPS = {
  wide: { good: true, from: 1, weight: 10, name: ['Grande raquette', 'Wide paddle'], text: ['La raquette s’allonge d’un cran. Deux crans au maximum.', 'The paddle grows one notch, two at most.'], opp: 'narrow' },
  multi: { good: true, from: 1, weight: 8, name: ['Multiballe', 'Multiball'], text: ['Chaque balle se divise en trois. Tant qu’il en reste une, tout va bien.', 'Each ball splits in three. As long as one is left, you’re fine.'], opp: 'solo' },
  slow: { good: true, from: 2, weight: 7, ball: true, name: ['Balle lente', 'Slow ball'], text: ['La balle ralentit : le temps de viser.', 'The ball slows down: time to aim.'], opp: 'quick' },
  gun: { good: true, from: 3, weight: 6, name: ['Tir simple', 'Single shot'], text: ['La raquette tire toute seule, droit devant. Elle peut dépasser du bord pour viser les coins.', 'The paddle fires by itself, straight ahead. It can slide past the edge to reach the corners.'], opp: 'disarm' },
  big: { good: true, from: 5, weight: 7, ball: true, name: ['Grosse balle', 'Big ball'], text: ['Plus grosse, plus facile à rattraper, et chaque coup compte double.', 'Bigger, easier to catch, and every hit counts twice.'], opp: 'small' },
  swift: { good: true, from: 6, weight: 5, name: ['Raquette vive', 'Fast paddle'], text: ['Plus rapide au clavier, et annule la prochaine raquette lourde.', 'Faster on the keyboard, and cancels the next heavy paddle.'], opp: 'heavy' },
  fire: { good: true, from: 9, weight: 5, ball: true, name: ['Balle de feu', 'Fireball'], text: ['Traverse les briques sans rebondir. Seul l’acier l’arrête.', 'Burns through bricks without bouncing. Only steel stops it.'], opp: 'foam' },
  net: { good: true, from: 10, weight: 5, name: ['Filet', 'Net'], text: ['Rattrape une balle perdue, une seule fois.', 'Saves one lost ball, once.'] },
  zap: { good: true, from: 13, weight: 5, ball: true, name: ['Balle de foudre', 'Lightning ball'], text: ['Chaque coup saute aussi sur trois briques proches.', 'Every hit also jumps to three nearby bricks.'], opp: 'foam' },
  gun2: { good: true, from: 16, weight: 4, name: ['Double tir', 'Double shot'], text: ['Deux canons, deux fois plus de tirs.', 'Two barrels, twice the shots.'], opp: 'disarm' },
  magnet: { good: true, from: 18, weight: 5, name: ['Aimant', 'Magnet'], text: ['La balle colle à la raquette : relancez où vous voulez. Cinq fois.', 'The ball sticks to the paddle: launch it where you like. Five times.'] },
  life: { good: true, from: 12, weight: 1.2, name: ['Balle en plus', 'Extra ball'], text: ['Une balle de réserve. Cinq au maximum.', 'One more ball in reserve, five at most.'] },
  narrow: { good: false, from: 4, weight: 6, name: ['Petite raquette', 'Short paddle'], text: ['La raquette rétrécit d’un cran.', 'The paddle shrinks one notch.'], opp: 'wide' },
  quick: { good: false, from: 7, weight: 6, ball: true, name: ['Balle rapide', 'Fast ball'], text: ['La balle accélère. Respirez.', 'The ball speeds up. Breathe.'], opp: 'slow' },
  small: { good: false, from: 14, weight: 5, ball: true, name: ['Petite balle', 'Small ball'], text: ['La balle rétrécit : plus dure à suivre.', 'The ball shrinks: harder to follow.'], opp: 'big' },
  heavy: { good: false, from: 17, weight: 5, name: ['Raquette lourde', 'Heavy paddle'], text: ['La raquette se traîne. Anticipez.', 'The paddle drags. Think ahead.'], opp: 'swift' },
  disarm: { good: false, from: 19, weight: 6, name: ['Enrayé', 'Jammed'], text: ['Un canon en moins.', 'One barrel fewer.'], opp: 'gun' },
  solo: { good: false, from: 22, weight: 5, name: ['Balle seule', 'Lone ball'], text: ['Toutes les balles disparaissent, sauf une.', 'Every ball vanishes but one.'], opp: 'multi' },
  foam: { good: false, from: 25, weight: 5, ball: true, name: ['Balle en mousse', 'Foam ball'], text: ['Un coup sur deux ne compte pas.', 'Every other hit does nothing.'], opp: 'fire' },
}

// Un gardien par monde. every : secondes entre deux attaques ; lays : briques qu'il pose.
export const GUARDS = [
  { every: 5, lays: '1', name: ['Le Veilleur', 'The Watcher'], text: ['Il pose des briques pour se protéger.', 'It lays bricks to protect itself.'] },
  { every: 2.8, lays: '', name: ['La Forge', 'The Forge'], text: ['Elle lâche des bombes. Évitez-les, ou tirez dessus.', 'It drops bombs. Dodge them, or shoot them.'] },
  { every: 7, lays: '#', name: ['Le Rempart', 'The Rampart'], text: ['Il dresse un mur d’acier, qui s’effrite au bout de cinq secondes.', 'It raises a steel wall that crumbles after five seconds.'] },
  { every: 3.6, lays: '', name: ['La Reine', 'The Queen'], text: ['Elle envoie ses intrus, un par un.', 'It sends its intruders, one by one.'] },
  { every: 4.5, lays: 'm', name: ['Le Forain', 'The Showman'], text: ['Il file en huit et lance des navettes.', 'It loops in a figure of eight and launches shuttles.'] },
  { every: 5, lays: 'f', name: ['L’Éclipse', 'The Eclipse'], text: ['Elle s’efface par moments : la balle passe alors au travers.', 'It fades in and out: while faded, the ball goes through.'] },
  { every: 4.2, lays: '', name: ['Le Bombardier', 'The Bomber'], text: ['Trois bombes à la fois. Celle du milieu est blindée.', 'Three bombs at once. The middle one is armoured.'] },
  { every: 7, lays: 'h', name: ['Le Bouclier', 'The Shield'], text: ['Il se ferme par en dessous, puis se rouvre. Attendez, ou passez par-dessus.', 'It closes from below, then opens again. Wait, or go over the top.'] },
  { every: 4, lays: 'k', name: ['Le Coffre-fort', 'The Vault'], text: ['Verrouillé tant qu’il reste une clé. Il se referme deux fois.', 'Locked while a key remains. It locks itself again twice.'] },
  { every: 3.4, lays: '#m', name: ['Le Grand Badaboum', 'The Big Badaboum'], text: ['Il a appris de tous les autres.', 'It has learned from all the others.'] },
]
