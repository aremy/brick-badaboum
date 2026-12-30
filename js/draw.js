// Dessin des briques, capsules, ennemis, raquettes et balles. Tout est produit par le code : aucune image.
// Le vocabulaire : des plaques aux coins en escalier, un liseré de lumière, des signes faits de petits carrés.
export const LIGHT = '#eef8ff', DARK = '#05070f', RED = '#ff3b5c', STEEL = '#8b9bb4', AMBER = '#ffb52e'

const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16))
export const mix = (a, b, t) => { const x = rgb(a), y = rgb(b); return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join('') }

/** Trace un rectangle aux coins en escalier, de deux marches de `s` */
export function plate(c, x, y, w, h, s) {
  const r = x + w, b = y + h, z = s * 2
  c.moveTo(x + z, y); c.lineTo(r - z, y); c.lineTo(r - z, y + s); c.lineTo(r - s, y + s); c.lineTo(r - s, y + z); c.lineTo(r, y + z)
  c.lineTo(r, b - z); c.lineTo(r - s, b - z); c.lineTo(r - s, b - s); c.lineTo(r - z, b - s); c.lineTo(r - z, b); c.lineTo(x + z, b)
  c.lineTo(x + z, b - s); c.lineTo(x + s, b - s); c.lineTo(x + s, b - z); c.lineTo(x, b - z); c.lineTo(x, y + z); c.lineTo(x + s, y + z); c.lineTo(x + s, y + s); c.lineTo(x + z, y + s); c.closePath()
}
export function slab(c, x, y, w, h, s, fill) { c.beginPath(); plate(c, x, y, w, h, s); c.fillStyle = fill; c.fill() }
export function glow(c, col, n, fn) { c.save(); c.shadowColor = col; c.shadowBlur = n * (c.getTransform().a || 1); fn(); c.restore() }
const rect = (c, x, y, w, h, col) => { c.fillStyle = col; c.fillRect(x, y, w, h) }
const disc = (c, x, y, r, col) => { c.beginPath(); c.arc(x, y, r, 0, 7); c.fillStyle = col; c.fill() }
const ring = (c, x, y, r, w, col, a = 0, b = 7) => { c.beginPath(); c.arc(x, y, r, a, b); c.lineWidth = w; c.strokeStyle = col; c.stroke() }

// ---- Signes : une ligne par rangée, « # » est un carré allumé
const G = {
  g: '.##.#.##./..#####../#########/........./####.####/####.####/####.####', x: '#...#...#/.#..#..#./...###.../####.####/...###.../.#..#..#./#...#...#',
  b: '......#../.....#.../..####.../.######../.######../.######../..####...', n: '...###.../.#######./##.....##/#########/.#.#.#.#./#..#.#..#',
  '?': '.#####./##...##/....##./...##../......./...##..', m: '..#...#../.##...##./#########/.##...##./..#...#..', f: '##.#.#.##/#.......#/........./#.......#/##.#.#.##',
  r: '..##../..##../######/######/..##../..##..', l: '..#####../..#...#../.#######./.###.###./.###.###./.#######.', k: '.###...../##.##..../#...#####/##.##.#.#/.###.....',
  wide: '..#...#../.##...##./#########/.##...##./..#...#..', narrow: '#.......#/##.....##/###...###/##.....##/#.......#', swift: '#..#..#../.#..#..#./..#..#..#/.#..#..#./#..#..#..',
  heavy: '...###.../...#.#.../.#######./.#######./#########/#########', gun: '....#..../....#..../........./...###.../.#######./.#######.', gun2: '.#.....#./.#.....#./........./###...###/#########/#########',
  disarm: '#.......#/.##...##./...###.../...###.../.##...##./#.......#', big: '..#####../.#######./#########/#########/#########/.#######./..#####..', small: '##.....##/#.......#/........./....#..../........./#.......#/##.....##',
  slow: '.#######./..#####../...###.../....#..../...###.../..#####../.#######.', quick: '.....###./##..#####/....#####/###.#####/....#####/##..#####/.....###.', fire: '....#..../...##..../..###.#../..#####../.###.###./.##...##./..##.##..',
  zap: '.....##../....##.../...##..../..#####../....##.../...##..../..##.....', foam: '..##...../.#..#.##./.#..##..#/..##.#..#/.##...##./#..#...../.##......', net: '#.#.#.#.#/.#.#.#.#./#.#.#.#.#/.#.#.#.#./#.#.#.#.#',
  magnet: '###...###/###...###/........./###...###/###...###/.#######./..#####..', life: '.##...##./####.####/#########/.#######./..#####../...###.../....#....', multi: '....#..../...###.../....#..../.#.....#./###...###/.#.....#.', solo: '...###.../..#####../..#####../..#####../...###...',
}
/** Deux poses par intrus : une visière, un crâne plat, des pattes qui battent */
const CREW = ['....###..../..#######../.#########./###.....###/###.....###/###########/..#.#.#.#../..#..#..#../.#...#...#.', '....###..../..#######../.#########./###.....###/###.....###/###########/..#.#.#.#../.#..#.#..#./#...#.#...#']
export function pixels(c, art, cx, cy, p, col) {
  const rows = (G[art] || art).split('/'), x = cx - rows[0].length * p / 2, y = cy - rows.length * p / 2
  c.fillStyle = col; c.beginPath()
  rows.forEach((r, j) => { for (let i = 0; i < r.length; i++) if (r[i] === '#') { let n = i; while (r[n + 1] === '#') n++; c.rect(x + i * p, y + j * p, (n - i + 1) * p, p + 0.05); i = n } })
  c.fill()
}
export const hasGlyph = (k) => !!G[k]

// ---- Briques : plaque sombre teintée, liseré vif, et un signe propre à chaque type
export const PAD = 6 // place laissée autour pour la lueur
export const inkOf = (type, ink) => ({ '#': STEEL, '?': LIGHT, x: '#ff5a2e', b: AMBER, B: AMBER, n: '#b7ff4a', N: '#b7ff4a' }[type] || ink)
export function brick(c, { type, hp, max, w, h }, rowInk) {
  const ink = inkOf(type, rowInk)
  if (w < 30) { // les blocs du titre
    glow(c, ink, 5, () => rect(c, 0.7, 0.7, w - 1.4, h - 1.4, ink)); rect(c, 0.7, 0.7, w - 1.4, 2, mix(ink, '#ffffff', 0.55)); rect(c, 0.7, h - 3.2, w - 1.4, 2.5, mix(ink, DARK, 0.35)); return
  }
  const x = 1.2, y = 1.2, fw = w - 2.4, fh = h - 2.4, cx = w / 2, cy = h / 2, s = 1.6, steel = type === '#'
  const solid = type === '1' || type === 'g' || type === 'x' || type === '?'
  if (steel) slab(c, x, y, fw, fh, s, ink); else glow(c, ink, 5, () => slab(c, x, y, fw, fh, s, ink))
  const face = solid ? mix(ink, DARK, 0.04) : mix(ink, DARK, 0.76), mark = solid ? DARK : mix(ink, '#ffffff', 0.35)
  slab(c, x + 1.6, y + 1.6, fw - 3.2, fh - 3.2, s * 0.8, face)
  rect(c, x + 5, y + 1.6, fw - 10, 1.3, mix(ink, '#ffffff', solid ? 0.6 : 0.25))
  const armor = () => { for (const px of [x + 1, x + fw - 5]) rect(c, px, y + 3.2, 4, fh - 6.4, STEEL); rect(c, x + 5, y + fh - 3.4, fw - 10, 2.4, STEEL) }
  const cells = () => { for (let i = 0; i < max; i++) { const px = cx + (i - (max - 1) / 2) * 7.5 - 2.5; rect(c, px, cy - 2.5, 5, 5, i < hp ? mark : mix(ink, DARK, 0.5)); if (i >= hp) rect(c, px + 1, cy - 1.5, 3, 3, face) } }
  const art = {
    2: cells, 3: cells,
    5: () => { c.beginPath(); plate(c, x + 3.6, y + 3.4, fw - 7.2, fh - 6.8, 1.2); c.lineWidth = 1; c.strokeStyle = ink; c.stroke(); cells() },
    m: () => { cells(); for (const [px, k] of [[8, -1], [w - 8, 1]]) for (let i = 0; i < 3; i++) rect(c, px + k * i * 1.6 - 0.8, cy - (3 - i) * 1.6, 1.7, (3 - i) * 3.2, mark) },
    '#': () => { slab(c, x + 1.6, y + 1.6, fw - 3.2, fh - 3.2, s * 0.8, '#39455c'); rect(c, x + 5, y + 1.6, fw - 10, 1.2, '#b9c6da'); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) rect(c, cx - 12 + i * 7 + (3 - j) * 1.6, cy - 3.6 + j * 1.8, 2.4, 1.85, '#5d6c88') },
    B: () => { armor(); pixels(c, 'b', cx, cy - 0.6, 1.5, mark) }, N: () => { armor(); pixels(c, 'n', cx, cy - 0.6, 1.5, mark) },
    h: () => { rect(c, x + 1, y + fh - 6.5, fw - 2, 6, STEEL); rect(c, x + 1, y + fh - 6.5, fw - 2, 1.4, '#d5dfee'); for (const px of [7, 19, 31]) rect(c, px, y + fh - 3.6, 2, 2, DARK) },
    l: () => { pixels(c, 'l', cx, cy, 1.6, mark); for (const px of [7, 10, w - 9, w - 12]) rect(c, px, y + 3.5, 1.6, fh - 7, mix(ink, DARK, 0.35)) },
    r: () => { pixels(c, 'r', cx, cy, 1.7, mark); if (hp < max) for (const [i, px] of [3, 5, 4, 7, 6].entries()) { rect(c, px, y + 2 + i * 3, 2, 3, DARK); rect(c, w - px - 2, y + 2 + i * 3, 2, 3, DARK) } },
  }
  if (art[type]) art[type](); else if (G[type]) pixels(c, type, cx, cy, type === '?' ? 2 : 1.6, mark)
}

/** Bonus : plaque pleine de lumière. Malus : plaque noire à pointes rouges. La forme suffit à les distinguer. */
export function capsule(c, kind, good) {
  if (good) { glow(c, '#6fe9ff', 7, () => slab(c, -16, -10, 32, 20, 2.4, LIGHT)); slab(c, -14, -8, 28, 16, 1.8, '#c4f1fb'); rect(c, -10, -8, 20, 1.5, '#ffffff') } else {
    glow(c, RED, 6, () => { c.beginPath(); for (let i = 0; i < 6; i++) { c.rect(-15 + i * 5.4, -11.5, 3, 4); c.rect(-15 + i * 5.4, 7.5, 3, 4) } c.rect(-18, -8.5, 36, 17); c.fillStyle = RED; c.fill() })
    rect(c, -16, -6.7, 32, 13.4, '#1a0410')
  }
  pixels(c, kind, 0, 0, 1.7, good ? '#07202e' : '#ff8a9c')
}

export function foe(c, f, t) {
  if (f.kind === 'bomb') {
    const hot = Math.floor(t * 10) % 2
    c.beginPath(); plate(c, -9, -9, 18, 18, 2.8); c.fillStyle = f.armor ? STEEL : AMBER; c.fill()
    slab(c, -7, -7, 14, 14, 2.2, '#1b0f05'); rect(c, -3, -3, 6, 6, hot ? RED : AMBER)
    rect(c, 2, -12, 3, 3, f.armor ? STEEL : AMBER); rect(c, 5, -15, 3, 3, hot ? LIGHT : RED)
    if (f.armor) for (const [x, y] of [[-9, -1.5], [6, -1.5], [-1.5, 6]]) rect(c, x, y, 3, 3, LIGHT)
  } else {
    const col = f.armor ? '#c3d0e4' : '#b7ff4a'
    pixels(c, CREW[Math.floor(t * 6) % 2], 0, 0, 2.1, col)
    const look = Math.round(Math.sin(t * 4)) * 2.1
    rect(c, -5.2, -3.1, 10.4, 4.2, '#12061f'); rect(c, look - 2.1, -2.6, 4.2, 3.1, RED)
    if (f.armor) { rect(c, -11.5, 1, 23, 2, STEEL); rect(c, -6.3, -9.4, 12.6, 1.6, LIGHT) }
  }
}

// ---- Raquettes et balles à gagner. `need` : étoiles, ou exploit (voir FEATS dans progress.js).
/** Une barre de lumière : liseré, cœur sombre, et un motif au milieu */
function beam(c, w, h, col, core = mix(col, DARK, 0.8)) { slab(c, -w / 2, 0, w, h, 2, col); slab(c, -w / 2 + 1.8, 1.8, w - 3.6, h - 3.6, 1.4, core); for (const x of [-w / 2 + 4, w / 2 - 8]) rect(c, x, 4, 4, h - 8, col) }
const along = (w, step, edge, fn) => { const n = Math.floor((w - 2 * edge) / step), a = -n * step / 2; for (let i = 0; i < n; i++) fn(a + i * step, i, n) }
export const PADDLES = [
  { id: 'plain', name: ['Rayon', 'Beam'], glow: '#6fe9ff', need: 0, draw: (c, w, h) => { beam(c, w, h, LIGHT, '#0b2c3f'); rect(c, -w / 2 + 11, 5, w - 22, 4, '#6fe9ff') } },
  { id: 'pencil', name: ['Laser', 'Laser'], glow: RED, need: 8, draw: (c, w, h) => { beam(c, w, h, RED); rect(c, -w / 2 + 11, 6, w - 22, 2, '#fff'); rect(c, -w / 2 + 11, 5, w - 22, 1, RED); rect(c, -w / 2 + 11, 8, w - 22, 1, RED) } },
  { id: 'bread', name: ['Baguette cosmique', 'Space baguette'], glow: '#ffb052', need: 20, draw: (c, w, h) => { slab(c, -w / 2, 0, w, h, 2.6, '#ffb052'); slab(c, -w / 2 + 2, 2, w - 4, h - 4, 2, '#c4701f'); along(w, 13, 6, (x) => { for (let i = 0; i < 3; i++) rect(c, x + 2 + i * 2.4, 8 - i * 2.4, 3.4, 2.4, '#ffe6b8') }) } },
  { id: 'piano', name: ['Synthé', 'Synth'], glow: '#c79bff', need: 35, draw: (c, w, h) => { slab(c, -w / 2, 0, w, h, 2, '#c79bff'); along(w, 7, 3, (x, i) => { rect(c, x + 0.6, 2, 5.8, h - 4, LIGHT); if (i % 7 !== 2 && i % 7 !== 6) rect(c, x + 5, 2, 3.4, 5.4, '#1b0b33') }) } },
  { id: 'skate', name: ['Aéroskate', 'Hoverboard'], glow: '#ff5fc4', need: 55, draw: (c, w, h) => { slab(c, -w / 2, 1, w, 7, 1.8, '#ff5fc4'); rect(c, -w / 2 + 5, 3, w - 10, 2, '#fff'); for (const x of [-w / 2 + 10, w / 2 - 20]) { rect(c, x, 9.5, 10, 2, '#6fe9ff'); rect(c, x + 2, 12.5, 6, 1.5, '#2f9fc0') } } },
  { id: 'rule', name: ['Égaliseur', 'Equaliser'], glow: '#5dffb0', need: 80, draw: (c, w, h) => { beam(c, w, h, '#5dffb0'); along(w, 5, 11, (x, i) => { const k = [2, 4, 7, 5, 8, 3, 6][i % 7]; rect(c, x + 0.7, h - 3 - k, 3.6, k, k > 6 ? RED : k > 4 ? AMBER : '#5dffb0') }) } },
  { id: 'worm', name: ['Serpent', 'Snake'], glow: '#b7ff4a', need: 'downed', draw: (c, w, h) => { along(w, 9, 0, (x, i, n) => { rect(c, x + 0.6, i % 2 ? 1 : 3, 8, 10, i === n - 1 ? LIGHT : i % 2 ? '#b7ff4a' : '#6fbf2a') }); rect(c, w / 2 - 6, 4, 3, 3, RED) } },
  { id: 'tape', name: ['Cassette', 'Cassette'], glow: '#ff8a5c', need: 115, draw: (c, w, h) => { beam(c, w, h, '#ff8a5c'); slab(c, -w / 2 + 11, 3.6, w - 22, 6.8, 1.2, '#ffd9c4'); for (const x of [-w / 5, w / 5]) { rect(c, x - 3, 4.4, 6, 5, '#2b0f05'); rect(c, x - 1, 6, 2, 2, '#ffd9c4') } } },
  { id: 'train', name: ['Monorail', 'Monorail'], glow: '#7d9bff', need: 160, draw: (c, w, h) => { slab(c, -w / 2, 0, w, h - 2, 2.4, '#7d9bff'); slab(c, -w / 2 + 1.8, 1.8, w - 3.6, h - 5.6, 1.8, '#101a4a'); along(w, 8, 6, (x) => rect(c, x + 1, 3.6, 6, 3.4, '#ffe27a')); rect(c, -w / 2, h - 1.4, w, 1.4, '#6fe9ff') } },
  { id: 'jaw', name: ['Mâchoire', 'Jaws'], glow: '#5dff7a', need: 'level50', draw: (c, w, h) => { slab(c, -w / 2, 2, w, h - 2, 2, '#5dff7a'); slab(c, -w / 2 + 1.8, 4, w - 3.6, h - 6, 1.4, '#06301a'); along(w, 8, 3, (x) => { rect(c, x + 1, -1, 6, 3.4, LIGHT); rect(c, x + 3, -4, 2, 3.4, LIGHT) }); rect(c, w / 2 - 12, 6, 4, 4, RED) } },
  { id: 'candy', name: ['Zone interdite', 'Keep out'], glow: AMBER, need: 215, draw: (c, w, h) => { slab(c, -w / 2, 0, w, h, 2, AMBER); along(w, 12, 4, (x) => { for (let j = 0; j < 5; j++) rect(c, x + 5 - j * 1.2, 2 + j * 2, 5.5, 2.05, '#1a0f02') }) } },
  { id: 'gold', name: ['Circuit d’or', 'Gold circuit'], glow: '#ffd75a', need: 'level100', draw: (c, w, h) => { slab(c, -w / 2, 0, w, h, 2, '#ffd75a'); slab(c, -w / 2 + 1.8, 1.8, w - 3.6, h - 3.6, 1.4, '#4a2f04'); along(w, 14, 5, (x, i) => { const a = i % 2 ? 4 : 8.4; rect(c, x, a, 14, 1.4, '#ffd75a'); rect(c, x + 13, 4, 1.4, 5.8, '#ffd75a'); rect(c, x + 5, a - 1.2, 3.8, 3.8, '#fff6cf') }) } },
]
const orb = (c, col, core = mix(col, DARK, 0.8)) => { disc(c, 0, 0, 10, col); disc(c, 0, 0, 7.8, core) }
/** Dessinées avec un rayon de 10, centrées sur 0,0 */
export const BALLS = [
  { id: 'plain', name: ['Photon', 'Photon'], glow: '#6fe9ff', need: 0, draw: (c) => { disc(c, 0, 0, 10, '#bff4ff'); disc(c, 0, 0, 7.4, '#ffffff') } },
  { id: 'orange', name: ['Réacteur', 'Reactor'], glow: '#ff9a3c', need: 5, draw: (c) => { orb(c, '#ff9a3c'); for (let i = 0; i < 6; i++) ring(c, 0, 0, 5, 3, '#ffd3a1', i * 1.047 + 0.2, i * 1.047 + 0.85); disc(c, 0, 0, 1.8, '#fff') } },
  { id: 'hoop', name: ['Orbite', 'Orbit'], glow: '#c79bff', need: 14, draw: (c) => { orb(c, '#c79bff'); disc(c, 0, 0, 3.4, '#fff'); disc(c, 5.4, 0, 2, '#ff5fc4'); disc(c, -5.4, 0, 2, '#6fe9ff') } },
  { id: 'eight', name: ['Huit bits', 'Eight bits'], glow: '#5dffb0', need: 28, draw: (c) => { orb(c, '#5dffb0'); pixels(c, '.###./#...#/.###./#...#/.###.', 0, 0, 2, '#eafff4') } },
  { id: 'cookie', name: ['Octet', 'Byte'], glow: AMBER, need: 45, draw: (c) => { slab(c, -9, -9, 18, 18, 2.6, AMBER); slab(c, -6.8, -6.8, 13.6, 13.6, 2, '#2e1c02'); rect(c, -4, -4, 3.4, 3.4, '#ffe6b8'); rect(c, 0.8, 0.8, 3.4, 3.4, '#ffe6b8') } },
  { id: 'melon', name: ['Pastèque', 'Watermelon'], glow: '#ff5b6e', need: 'multi', draw: (c) => { disc(c, 0, 0, 10, '#35d07a'); disc(c, 0, 0, 8, '#e3ffd9'); disc(c, 0, 0, 6.8, '#ff5b6e'); for (const [x, y] of [[-3.5, -2.5], [2, -4], [3, 1.6], [-1.4, 3]]) rect(c, x - 0.9, y - 0.9, 1.9, 1.9, DARK) } },
  { id: 'boule', name: ['Disque', 'Disc'], glow: '#ffffff', need: 68, draw: (c) => { disc(c, 0, 0, 10, '#eef8ff'); disc(c, 0, 0, 7.6, '#1a2338'); ring(c, 0, 0, 5, 2, '#6fe9ff', 0.5, 5.8); disc(c, 0, 0, 1.6, '#eef8ff') } },
  { id: 'moon', name: ['Lune', 'Moon'], glow: '#d9d4ff', need: 95, draw: (c) => { disc(c, 0, 0, 10, '#e8e4ff'); for (const [x, y, s] of [[-6, -4, 4.6], [2, -2, 3.4], [-2, 3, 4], [3, -7, 2.4]]) rect(c, x, y, s, s, '#a9a2d6') } },
  { id: 'eye', name: ['Sentinelle', 'Sentinel'], glow: RED, need: 'combo', draw: (c) => { orb(c, '#c3d0e4', '#14060d'); disc(c, 0, 0, 5, RED); disc(c, 0, 0, 2.4, '#ffd0d8') } },
  { id: 'disco', name: ['Mosaïque', 'Mosaic'], glow: '#ff5fc4', need: 135, draw: (c) => { c.save(); c.beginPath(); c.arc(0, 0, 10, 0, 7); c.clip(); rect(c, -10, -10, 20, 20, DARK); const p = ['#6fe9ff', '#ff5fc4', '#ffe27a', '#fff', '#c79bff']; for (let x = -10, i = 0; x < 10; x += 4) for (let y = -10; y < 10; y += 4, i++) rect(c, x, y, 3.4, 3.4, p[(i * 7) % 5]); c.restore() } },
  { id: 'planet', name: ['Géante gazeuse', 'Gas giant'], glow: '#ff8a5c', need: 190, draw: (c) => { disc(c, 0, 0, 8, '#ff8a5c'); rect(c, -7.4, -2.6, 14.8, 2, '#a83c2a'); rect(c, -7, 2, 14, 1.6, '#ffc7a6'); c.save(); c.rotate(-0.4); c.scale(1, 0.3); ring(c, 0, 0, 11.4, 2.4, '#ffe6b8'); c.restore() } },
  { id: 'gold', name: ['Supernova', 'Supernova'], glow: '#ffd75a', need: 'world10', draw: (c) => { for (let i = 0; i < 4; i++) { c.save(); c.rotate(i * Math.PI / 4); rect(c, -11, -1.7, 22, 3.4, '#ffd75a'); c.restore() } disc(c, 0, 0, 7.4, '#ffd75a'); disc(c, 0, 0, 5, '#fffbe6') } },
]
