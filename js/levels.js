// Les 100 niveaux, dessinés à la main. Une ligne de 6 signes est symétrique (le 6e est la colonne du milieu) ;
// une ligne de 11 signes est complète. « . » est vide, les autres signes sont les briques de catalog.js.
export const COLS = 11
const RAW = `
111111 111111 .11111 ..1111
..1111 .11g11 111111 11g111 .11111
.....1 ....11 ...111 ..11g1 .11111 ..11g1 ...111 ....11 .....1
222222 111111 111111 11g111
..1... ...1.. ..1111 .12.11 111111 1.1g11 1.1... ...22.
1.1.1. 1.1.1. 2.g.2. 1.1.1. 1.1.1. 2.2.2. 1.1.1.
.111.. 11211. 11g111 111111 .11111 ..1111 ...111 ....11 .....1
333333 ...... 111111 1g1111 111111 ...... 222222
1.......... 11......... 111........ 2211....... 11221...... 1g1122..... 1111g122... 11111112233
3.3.3. 333333 .1g111 .11111 .11.22 .11.2. .22.2.

111111 11x111 111111 111111 1x111x 111111
x....x 1x..11 11x111 111x11 1111x1 22222g
.....x ....1x ...121 ..12x1 .12211 122g11 222222
1.1.1. .x.1.x 1.2.2. .1.g.1 2.2.2. .x.1.x 1.1.1.
111111 1b1111 111111 ..2222 ..1g1b
.....2 ....2b ...211 ..21x1 .21111 ...1g1 ...1b1 ...111
222222 2..... 2.1111 2.1..1 2.1.xb 2.1..1 2.1111 2..... 222g22
33..33 1b..1x 11..11 1x..1b 11..11 1g..11 22..22
11.....11.. .11...1111. ..11.11..11 ...1x1....b ..11.11..11 .11...1g11. 11.....11..
.....x ....x. ...222 ..2111 .211x1 .21x11 .211b1 ..2g11 ...222

111111 111111 1g1111 ...... #..#..
.22222 #11111 #1x111 #11g11 .11111 ..#..#
..#.1. .11111 #1222. .12#.x #12gx# .12#.x #1222. .11111 ..#.1.
#...#. .1.1.1 1.2.2. .3.x.3 1.2.2. .1.g.1 #...#.
11111. ##.... .11111 ....## 11111x .##... .1g111
22222b #....1 .#...1 ..#..x ..1#.1 ..11.. 1111g1
..1111 .1n111 111111 .11g11 #....#
1....1 11..12 .11121 ..1n11 ...1x1 ....1g .....2 ....#.
#22#22 211211 21n21x #22#22 211211 21g211 #22#22
...#.. ...222 ..2111 ..21#1 ..2111 .#.222 22.1x1 2..1n1 ...1g1 ...3.3

1.n.1. 11.11. .11.11 ..11.1 x..11. 2x..1g .2x..2
...222 ..#.1. .#.1.1 #.1n1. #.1.1n #.11g1 #.1111
?.?.?. 111111 1?11?1 222222 ...... ?.?.?.
11...1 1?1..1 121?.2 .121.2 ..12x2 .1g1.2 1?1..2 11...1
.1.1.1 1n1n1. .1.1.1 ...... .2.2.2 2?2?2g .2.2.2
.....g ....11 ...1?1 ..11n1 .1?111 ....11 ...1x1 ..2222 .....# .....#
?1........2 1?1......2b .1n1....21. ..1?1..2b.. ...1g121... ..2b.1?1... .21....1n1. 2b......1?1
2..... 22.222 2222?2 2#222. 2n#2.x 222222 .2?222 ..2g22 ...2.2
n.n.n. ...... 333333 1?1x1? 1111g1 #.#.#.
3....3 33..33 .33323 .?333n ..3x33 ...3g3 ...n33 ....33 .....3 ...#..

m..... ...... .m.... ...... ..m... 111111 1g1111
1111.. ..m... ..1111 m..... 1111.. ..m..x ..11g1
11......... 1.1..m..... 1..1......1 1...1.m..11 1....1..1.1 1.m...11..1 1.....g...1 22222222222
m.m... 222222 .m.m.. 2x22?2 m.m... 22g222 .m.m..
..........x .m.m.m.m... ........... 11111111111 #.........# 22222n22222 2?2?2g2?2?2 #.#.#.#.#.#
5.5.5. 111111 1111g1 111111 ...5.. 222222
...1m1 ..1... .1..5. 1..5x5 m..xnx 1..5x5 .1..5. ..1... ...1g1
5#5... m..... .5#5.. ..m... ..5#5. m..... 1111g1
1...1. .1.1.1 ..m... 2...2. .2?2.2 ..m... 3...3. .3.3x3 ..g...
55..55 5mm.5x ...... ..nnn. ...... .m.... 33?333 .m..g. ....#.

f1f1f1 1f1f1f 111111 f1g1f1 1f1f1f
...2222.... ..2ff2..... .2ff2...... .2f2.....g. .2f2....... .2ff2....f. ..2fff2.22. ...2222222. .....222...
...111 ..1111 .11111 .1#11. .11f1? .11111 .f1111 .1f1g1 .1.1.1
f.f.f. 2.2.2. m..... f.f.f. x.x.x. ..m... 3.3g3.
1....f....1 .1..fff..1. ...fffff... 1...fxf...1 ...1.n.1... g....2....g .f..222..f. fff.....fff
rrrrrr ...... 111111 1g1x11 ...... 222222
r.r.r. .1.1.1 r.x.r. .1.1.1 r.g.r. .2.2.2 r.r.n.
1....1 11..1r 111111 1r1f11 1.1f#1 ...1f1 ....1g .....b
#r.r.. r#f#r. .r.x.r ..fgf. .r.x.r r#f#r. #r.r..
..5555 .5rrr5 5rf.f5 5r.nx5 5rf.f5 .5rrr5 ..5g55 ...... .m..#.

111111 1B1111 111111 1g1B11 222222
33333333333 3.3.......1 .33.......1 ..3......2B ..3......22 ..3........ ..3..1x1... ..3..1g1... .333.111#..
B.1.B. 111111 2x2x2? 111111 r.r.r. ...... 3.3g3.
..3333 .33333 33333? 3..333 3.n33. 33333x .3333. ..3.3. ..3g3.
3..... 3..2.. 3..2.B 3x.2.1 3..2x1 3r.2.1 3..2.g 33.221
hh.hh. 111111 1g1111 111111 .hhhhh
h.h.h. 2.2.2. h.B.h. 2.2.2. h.g.h. 2?2?2? ..m...
...hhh ..hhhh .hhhhh hhhh.h .1..1x .1f.1B .1..1. ....g1
r5r5r. hhhh.. 1x1x1. ..hhhh 2n2g2. hhhh.. 333333
5....5 .5..5. ..55B. ..hhhh .h5555 .h5x55 .h55r5 ..hh.h ....g.

.N1.N1 111111 2h2h2h 111111 1g1111
.....3 .....3 ...555 ..5?N5 .55555 h.h.h. 5x5x5g .#.#.#
555555 5B222x 52N222 522h22 .52222 .52g22 ..5222 ...522 ....52 .....5
#N#.#. r.r.r. 5.5.5. hhh.hh m..... 2f2f2g
5.5.5. 555555 #?#x#? 3B3.3N 33...3 3g.m.. hh....
.....33.... .....3..... ..555555... .5N3?3?355. 55333x33335 .5h5h5h5h5. ..r.r.r.g.. m.....m....
B.B.B. 5f5f5f .r.r.r x5x5x5 N..m.. hh.hh. 22g222
l1l1l1 l?lgl1 llllll ...... k..... 222222
555555 5llll5 5lgxl5 5llll5 555555 ..h.h. k.....
N.5.5N 5hhhhh 5l?ll5 5lxlg5 5lll?5 .55555 ...... .m.B.. k....#

llll.. k.r.2x 2222.. ..llll 3.r.3g 3333.. ..m...
222222 22llll 22l..l 33l.kl 333l.l 333l.l 33l... 33ll.. 3333g3
#k#... f.f.f. lllll. B.1.1N lllll. rxrxrg 3h3h3.
k?1... ###... ...1.. ...### 2x2ng2 ##.... 222222
k....k ...... hl.lh. lflflf 5r5r5r lglxlB .m..m.
2.2.2. 2525.k 5lll5. 2l?l5N 5lgl2. 2lxl5. 525252 #.#.#.
33333333333 3.........3 3.5555555.3 3.5.....5.3 3.5.1k1.5.3 3.5.111x5.3 3.5.......3 3.5555555l3 3..N...g..l 3333333.333
mm.... lBlBlB ..mm.. lglxl? k..... hh.hhh 5r5r5.
5.........5 55...N...55 555..5..555 .5555r5555. ..55lxl55.. ...5lgl5... ..k.555.k.. .h...5...h. hh.......hh
...333 ..3... ..3... .55555 .5llll .5lNxl .5l?gl .5llll .55555 k.....

B?B?B? 5x5x5x r3r3r3 hhh.hh N.m..g 5f5f5f
#.#.#. N5r5N5 .x.x.x hhhh.. ..llll 5g5?5k
x....x .x...5 ..x.5r ...x5N 555x?5 ...x5g ..x.5r .x...5 B....x
5h5h5h 5B5N5. lllll. r.r.rx lllll. .f.f.f k.m..g
555555 5?x?x5 .5rNr5 ..5B55 ...5lg ....5k ...5f5 ..5f.f .5x.r. 555h5h
NrNrN. ffffff #.#.#. 5x5x5? hhh.hh m..m.. 555g55
3..3.3 3..3.3 33.333 5?5x5N 555r55 llllll k.B..g hh.hh.
#x.r#. 3N5f5g .#..#. rBr?rx #..#.. 3l3l3l .#..#. hkh.h.
NBNBNB 555555 5r5r5r 5xlllx 5l?gl5 5xlllx 5r5r5r hhh.hh k.m...
NrBrN? 55l.x5xg5?5 5x5.5N5.5r5 55l.555.555 5x5.5l5.5x5 55l.5x5.5g5 ...... hhh.hh f.f.fx k..m..
`
export const LEVELS = RAW.trim().split(/\n+/).map((l) => l.split(' ').map((r) => (r.length === 6 ? r + [...r.slice(0, 5)].reverse().join('') : r)))
export const COUNT = LEVELS.length

// Les étages : au-delà du dixième niveau, le mur dépasse de l'écran et descend à mesure qu'on le vide.
// Au-dessus du dessin du niveau, des motifs légers et explosifs. S est la spécialité du monde.
const MOTIFS = `
1.1.1. 111111 1x11x1 111111
....11 ..11x1 1111S1 ..11x1 ....11
11.... 1x11.. .1111. ...1x1 ....1g
1x1x1x ...... x1x1x1
..1111 .1x..1 11..S. .1x..1 ..1111
11111...... .1x11...... ..1111..... ...11x1.... ....1111S.. .....11x11. ......11111
2....2 .1..1. ..xx.. .1..1. 2..g.2
111.11 1x1.1S 111.11 1x1.1x
.....x ....11 ...1S1 ..1111 .x1111
1..1.. 11.11. 1x.1x. 11.11. 1..1.g
22.22. 1x.x1. 11.11. 1S.11.
x..... 11.... 1111.. 1x1111 11111g
...x.. ..111. .11S11 ..111. ...x..
1111.. 1....x 1.S1.. 1....x 1111..
.1.1.1 1.1.1. .x.x.x 1.1.1. .1.S.1
111... 1x1... 111..2 ...1x1 ...111
1.x.1. 1.1.1. 1.1.1g 1.1.1. 1.x.1.
..222. .1xx11 ..11S. .1xx11
S....S 111111 .x..x. 111111
1x.... .1x... ..1x.. ...1x. ....1x
.11111 .1x... .111S. .1x... .11111
11..11 .1xx1. ..11.. .1xx1. 11..1g
2x1x2. ...... .2x1x2 ....S.
....2. ...2x2 ..2x1x ...2x2 ....2S
`
const SPECIAL = '12bn?mfhN5'
const wide = (r) => (r.length === 6 ? r + [...r.slice(0, 5)].reverse().join('') : r.slice(0, COLS))
const FLOORS = MOTIFS.trim().split('\n').map((l) => l.split(' ').map(wide))
/** Les niveaux 10, 20… finissent par un gardien, qui prend la place du dernier étage */
export const guarded = (level) => level % 10 === 0
export const floorCount = (level) => (level < 10 ? 1 : level === 10 ? 2 : 2 + Math.floor((level - 11) / 30))
/** Les étages d'un niveau, du bas vers le haut : son dessin, puis les motifs. */
export const floorsOf = (level) => [LEVELS[level - 1], ...[...Array(floorCount(level) - 1 - guarded(level))].map((_, i) => FLOORS[(level * 7 + i * 11) % FLOORS.length].map((r) => r.replaceAll('S', SPECIAL[Math.floor((level - 1) / 10)])))]

/** Dix mondes de dix niveaux : fond, lignes du décor, bandeau, encres des briques (par ligne, comme les gels colorés des bornes). */
export const WORLDS = [ // une couleur dominante et ses nuances, une seule qui contraste
  { name: ['L’horizon', 'The horizon'], bg: '#080f14', tone: '#1b4650', shade: '#060a0f', inks: ['#4fd8f0', '#399aac', '#bcf0f9', '#ff9a4a', '#399aac'], art: 'grid' },
  { name: ['Ça chauffe', 'Getting warm'], bg: '#0e0d0e', tone: '#50321e', shade: '#080a0d', inks: ['#ff9447', '#b46a35', '#ffd6b9', '#4fd8f0', '#b46a35'], art: 'rays' },
  { name: ['Quincaillerie', 'Hardware'], bg: '#080d15', tone: '#1f3555', shade: '#060a0f', inks: ['#5b9dff', '#4170b6', '#c1daff', '#ffd166', '#4170b6'], art: 'circuit' },
  { name: ['Le nid', 'The nest'], bg: '#071010', tone: '#164932', shade: '#060b0e', inks: ['#3fe08a', '#2e9f64', '#b6f3d3', '#d3f562', '#2e9f64'], art: 'crew' },
  { name: ['Le grand huit', 'The big dipper'], bg: '#0e0f0e', tone: '#50401e', shade: '#080a0d', inks: ['#ffc247', '#b48a35', '#ffe8b9', '#4fd8f0', '#b48a35'], art: 'scope' },
  { name: ['La nuit', 'Night time'], bg: '#0a0d15', tone: '#333055', shade: '#070a0f', inks: ['#9d8cff', '#6f64b6', '#dad3ff', '#5de0c8', '#6f64b6'], art: 'moon' },
  { name: ['Démolition', 'Demolition'], bg: '#0e0b12', tone: '#50253e', shade: '#08090e', inks: ['#ff6ab4', '#b44d82', '#ffc6e2', '#ffd166', '#b44d82'], art: 'city' },
  { name: ['Le blindage', 'Armour'], bg: '#0c0f13', tone: '#3e444b', shade: '#070a0f', inks: ['#c3d0de', '#8a949f', '#e8edf2', '#ff9447', '#8a949f'], art: 'hex' },
  { name: ['La serrurerie', 'The locksmith'], bg: '#070f12', tone: '#13453e', shade: '#060a0e', inks: ['#34d3b4', '#269682', '#b2eee2', '#ff6ab4', '#269682'], art: 'discs' },
  { name: ['Badaboum', 'Badaboum'], bg: '#0c0c15', tone: '#422a55', shade: '#07090f', inks: ['#d07bff', '#9358b6', '#edcdff', '#4fd8f0', '#9358b6'], art: 'tunnel' },
]
export const worldOf = (level) => WORLDS[Math.floor((level - 1) / 10) % WORLDS.length]

/** Temps à battre pour l'étoile du chrono, en secondes : un peu moins que le temps médian du joueur automatique. */
export const PAR = [
  45, 50, 30, 45, 40, 35, 35, 70, 40, 50,
  35, 35, 35, 25, 45, 30, 35, 40, 30, 30,
  50, 45, 50, 35, 55, 40, 50, 35, 130, 55,
  30, 60, 45, 30, 50, 40, 30, 90, 60, 80,
  35, 35, 50, 60, 55, 50, 25, 50, 45, 70,
  40, 45, 50, 40, 30, 45, 50, 50, 90, 110,
  50, 40, 45, 105, 50, 110, 55, 195, 135, 80,
  65, 105, 100, 140, 110, 100, 60, 80, 105, 110,
  100, 95, 145, 115, 155, 145, 110, 115, 85, 95,
  80, 90, 40, 110, 135, 55, 185, 140, 120, 105,
]
