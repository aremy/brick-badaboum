// Dessin des briques, capsules, ennemis, raquettes et balles. Tout est produit par le code : aucune image.
// Le vocabulaire : aplats et traits fins, une couleur à la fois. Ni ombre, ni dégradé, ni halo : c'est net et rapide à dessiner.
export const LIGHT = '#f1f4f7', DARK = '#0e1116', RED = '#ff3d4e', STEEL = '#8a94a3', AMBER = '#ffa726', GREEN = '#2fe6a0', MINT = '#5df0b0', GOLD = '#ffcf4a'

const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16))
export const mix = (a, b, t) => { const x = rgb(a), y = rgb(b); return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join('') }

/** Encre lisible sur une couleur donnée */
export const over = (col) => { const [r, g, b] = rgb(col); return r * 0.3 + g * 0.59 + b * 0.11 > 158 ? DARK : LIGHT }
/** Rectangle aux coins coupés : la forme de famille du jeu, des briques aux gardiens */
const cutPath = (c, x, y, w, h, k = 4.5) => { c.beginPath(); for (const [a, b] of [[x + k, y], [x + w - k, y], [x + w, y + k], [x + w, y + h - k], [x + w - k, y + h], [x + k, y + h], [x, y + h - k], [x, y + k]]) c.lineTo(a, b); c.closePath() }
const cutRect = (c, x, y, w, h, col, k) => { cutPath(c, x, y, w, h, k); c.fillStyle = col; c.fill() }
const rect = (c, x, y, w, h, col) => { c.fillStyle = col; c.fillRect(x, y, w, h) }
const disc = (c, x, y, r, col) => { c.beginPath(); c.arc(x, y, r, 0, 7); c.fillStyle = col; c.fill() }
const ring = (c, x, y, r, w, col, a = 0, b = 7) => { c.beginPath(); c.arc(x, y, r, a, b); c.lineWidth = w; c.strokeStyle = col; c.stroke() }

const round = (c, x, y, w, h, r, col) => { c.beginPath(); c.roundRect(x, y, w, h, r); c.fillStyle = col; c.fill() }
const line = (c, pts, w, col) => { c.beginPath(); pts.forEach(([x, y]) => c.lineTo(x, y)); c.lineWidth = w; c.lineCap = c.lineJoin = 'round'; c.strokeStyle = col; c.stroke() }
const poly = (c, pts, col) => { c.beginPath(); pts.forEach(([x, y]) => c.lineTo(x, y)); c.closePath(); c.fillStyle = col; c.fill() }

// ---- Signes des bonus, des malus et des briques, dans un carré de 20 centré sur 0,0
const SIGNS = {
  wide: (c, k) => { round(c, -4, -2, 8, 4, 1, k); arrow(c, -9, -1, k); arrow(c, 9, 1, k) },
  narrow: (c, k) => { round(c, -2.5, -2, 5, 4, 1, k); arrow(c, -4.5, 1, k); arrow(c, 4.5, -1, k) },
  gun: (c, k) => { round(c, -2, -1, 4, 6, 1, k); round(c, -6, 3, 12, 3, 1, k); disc(c, 0, -5, 1.8, k) },
  gun2: (c, k) => { for (const x of [-4.5, 4.5]) { round(c, x - 2, -1, 4, 6, 1, k); disc(c, x, -5, 1.8, k) } round(c, -7, 3, 14, 3, 1, k) },
  disarm: (c, k) => { round(c, -2, -2, 4, 6, 1, k); round(c, -6, 3, 12, 3, 1, k); line(c, [[-6, -6], [6, 6]], 2, RED); line(c, [[6, -6], [-6, 6]], 2, RED) },
  big: (c, k) => disc(c, 0, 0, 6.5, k),
  small: (c, k) => { disc(c, 0, 0, 2.2, k); c.setLineDash([2, 2.4]); ring(c, 0, 0, 6, 1.4, k); c.setLineDash([]) },
  slow: (c, k) => { poly(c, [[-5, -6], [5, -6], [0, 0]], k); poly(c, [[-5, 6], [5, 6], [0, 0]], k) },
  quick: (c, k) => { disc(c, 4, 0, 3.6, k); for (const [y, l] of [[-3.5, 6], [0, 9], [3.5, 6]]) line(c, [[-1, y], [-1 - l, y]], 1.7, k) },
  fire: (c, k) => { c.beginPath(); c.moveTo(0, -8); c.bezierCurveTo(1, -3, 6, -2, 5.5, 3); c.bezierCurveTo(5, 8, -5, 8, -5.5, 3); c.bezierCurveTo(-5.5, 0, -3, -1, -2.5, -3); c.bezierCurveTo(-1, -2, 0, -5, 0, -8); c.fillStyle = k; c.fill() },
  zap: (c, k) => poly(c, [[2, -8], [-6, 1.5], [-1, 1.5], [-2, 8], [6, -2], [1, -2]], k),
  foam: (c, k) => { for (const [x, y, r] of [[-3, 1, 3.6], [3.5, 2, 2.8], [1, -4, 2.6]]) ring(c, x, y, r, 1.5, k) },
  net: (c, k) => { for (const i of [-6, 0, 6]) { line(c, [[i, -5], [i, 5]], 1.5, k) } for (const y of [-4, 1]) line(c, [[-8, y], [8, y]], 1.5, k) },
  magnet: (c, k) => { ring(c, 0, 0, 4.6, 3.4, k, 0, Math.PI); for (const x of [-4.6, 4.6]) { c.fillStyle = k; c.fillRect(x - 1.7, -3, 3.4, 3.2); c.fillRect(x - 1.7, -6.5, 3.4, 2.2) } },
  life: (c, k) => { c.beginPath(); c.moveTo(0, 6); c.bezierCurveTo(-10, -1, -5, -8, 0, -3); c.bezierCurveTo(5, -8, 10, -1, 0, 6); c.fillStyle = k; c.fill() },
  multi: (c, k) => { disc(c, 0, -4, 2.8, k); disc(c, -5, 3.5, 2.8, k); disc(c, 5, 3.5, 2.8, k) },
  solo: (c, k) => { disc(c, 0, 0, 2.8, k); for (const x of [-6.5, 6.5]) { line(c, [[x - 2, -2], [x + 2, 2]], 1.6, RED); line(c, [[x + 2, -2], [x - 2, 2]], 1.6, RED) } },
}
function arrow(c, x, s, k) { poly(c, [[x + s * 1.5, 0], [x - s * 2.5, -4], [x - s * 2.5, 4]], k) }
Object.assign(SIGNS, {
  x: (c, k) => poly(c, [...Array(16)].map((_, i) => { const q = i % 2 ? 3.2 : 7.2, a = i * Math.PI / 8; return [Math.sin(a) * q * 1.15, Math.cos(a) * q] }), k),
  b: (c, k) => { disc(c, -1, 1.2, 5.2, k); line(c, [[2.6, -2.8], [4.6, -4.8], [7, -5]], 1.8, k) },
  n: (c, k) => { c.beginPath(); c.arc(0, 0.5, 5.6, Math.PI, 0); c.lineTo(5.6, 2.5); c.lineTo(-5.6, 2.5); c.closePath(); c.fillStyle = k; c.fill(); for (const x of [-4, 0, 4]) line(c, [[x, 3], [x * 1.35, 6]], 1.5, k) },
  '?': (c, k) => { c.beginPath(); c.arc(0, -2.8, 3.1, Math.PI, Math.PI * 2.35); c.quadraticCurveTo(0, 0.4, 0, 2); c.lineWidth = 2.2; c.lineCap = 'round'; c.strokeStyle = k; c.stroke(); disc(c, 0, 5.6, 1.4, k) },
  f: (c, k) => { c.setLineDash([2.6, 2.8]); c.beginPath(); c.roundRect(-9, -4.5, 18, 9, 3); c.lineWidth = 1.5; c.strokeStyle = k; c.stroke(); c.setLineDash([]) },
  r: (c, k) => { ring(c, 0, 0, 4.8, 1.9, k, -0.9, 4.2); poly(c, [[1.2, -7], [6, -4.6], [2, -1.4]], k) },
  l: (c, k) => { ring(c, 0, -2, 3.2, 1.8, k, Math.PI, 0); round(c, -5, -2, 10, 7.6, 1.8, k) },
  k: (c, k) => { ring(c, -5.4, 0, 3.2, 2, k); line(c, [[-2, 0], [8, 0], [8, 3.2]], 2, k); line(c, [[4.4, 0], [4.4, 2.6]], 2, k) },
})
export function sign(c, key, x, y, z, col) { c.save(); c.translate(x, y); c.scale(z, z); SIGNS[key](c, col); c.restore() }
export const hasSign = (k) => !!SIGNS[k]

// ---- Briques : pleine quand un coup suffit ; un contour, avec un segment par coup restant, quand elle résiste
export const inkOf = (type, ink) => ({ '#': STEEL, '?': LIGHT, x: '#ff5a1f', b: AMBER, B: AMBER, n: MINT, N: MINT, g: GOLD }[type] || ink)
/** La forme seule : sert à l'ombre et à l'éclair blanc */
export function shape(c, { w, h, glyph }, col) {
  if (!glyph) return cutRect(c, 0.5, 0.5, w - 1, h - 1, col)
  c.save(); c.translate(glyph.dx, h); c.font = glyph.font; c.textAlign = 'left'; c.textBaseline = 'alphabetic'; c.fillStyle = col; c.fillText(glyph.text, 0, glyph.dy); c.restore()
}
export function brick(c, k, rowInk) {
  const { type, hp, max, w, h } = k, ink = inkOf(type, rowInk), cx = w / 2, cy = h / 2
  if (k.glyph) return shape(c, k, ink) // lettre du titre
  const solid = '1gx?'.includes(type), mark = solid ? DARK : ink, body = mix(ink, '#05080c', 0.86)
  const frame = (col, t = 1.4) => { c.lineWidth = t; c.lineJoin = 'miter'; c.strokeStyle = col; cutPath(c, 1 + t / 2, 1 + t / 2, w - 2 - t, h - 2 - t); c.stroke() }
  cutRect(c, 1, 1, w - 2, h - 2, solid ? ink : type === '#' ? '#2a323d' : body)
  if (type === '1') { c.lineWidth = 1.2; c.strokeStyle = mix(ink, '#05080c', 0.3); cutPath(c, 4.5, 4.5, w - 9, h - 9, 2.5); c.stroke() } // le double contour des gardiens
  if (!solid && type !== '#') frame('BNl'.includes(type) ? STEEL : ink, 'BNl'.includes(type) ? 2.4 : 1.4)
  const cells = () => { const q = Math.min(6, 24 / max); for (let i = 0; i < max; i++) round(c, cx + (i - (max - 1) / 2) * (q + 2.4) - q / 2, cy - 2, q, 4, 2, i < hp ? ink : mix(ink, '#05080c', 0.72)) }
  const art = {
    g: () => { // la brique entière est un paquet : ruban en croix, gros nœud
      const dark = '#b3172c'
      rect(c, 1, cy - 1.8, w - 2, 3.6, RED); rect(c, cx - 2.4, 1, 4.8, h - 2, RED)
      for (const s of [-1, 1]) {
        poly(c, [[cx, cy], [cx + s * 8, cy + 7.5], [cx + s * 3.6, cy + 8]], dark) // les pans
        c.beginPath(); c.moveTo(cx, cy); c.bezierCurveTo(cx + s * 4, cy - 10, cx + s * 13, cy - 9, cx + s * 11.5, cy - 1.5); c.bezierCurveTo(cx + s * 10.5, cy + 4, cx + s * 4, cy + 2.5, cx, cy); c.fillStyle = RED; c.fill(); c.lineWidth = 1.1; c.strokeStyle = dark; c.stroke()
      }
      disc(c, cx, cy, 2.7, dark)
    },
    2: cells, 3: cells, 5: cells,
    m: () => { cells(); for (const [px, t] of [[6.5, -1], [w - 6.5, 1]]) poly(c, [[px + t * 2.4, cy], [px - t * 1.4, cy - 3.4], [px - t * 1.4, cy + 3.4]], ink) },
    '#': () => { for (const x of [0.3, 0.5, 0.7]) line(c, [[w * x - 3, cy + 4], [w * x + 3, cy - 4]], 1.3, '#4d5968') },
    h: () => { cutRect(c, 1, 1, w - 2, h - 8, ink); poly(c, [[1, h - 7], [6, h - 4.5], [w - 6, h - 4.5], [w - 1, h - 7], [w - 1, h - 4], [w - 6, h - 0.5], [6, h - 0.5], [1, h - 4]], '#c3cdd9') },
    r: () => { sign(c, 'r', cx, cy, 0.82, mark); if (hp < max) for (const t of [-1, 1]) line(c, [[cx + t * 15, 2], [cx + t * 11, 8], [cx + t * 14, 12], [cx + t * 11, h - 2]], 1.2, mark) },
  }
  const icon = 'BN'.includes(type) ? type.toLowerCase() : type // blindées : le même signe, dans un cadre d'acier
  if (art[type]) art[type](); else if (SIGNS[icon]) sign(c, icon, cx, cy, 0.86, mark)
}

/** Bonus : plaque claire. Malus : losange rouge. La forme suffit à les distinguer. */
export function capsule(c, kind, good) {
  if (good) { round(c, -18, -9.5, 36, 19, 9.5, LIGHT); c.beginPath(); c.roundRect(-15.5, -7, 31, 14, 7); c.lineWidth = 1; c.strokeStyle = '#aab6c4'; c.stroke(); sign(c, kind, 0, 0, 0.86, DARK) } else { poly(c, [[-22, 0], [-12, -10], [12, -10], [22, 0], [12, 10], [-12, 10]], RED); sign(c, kind, 0, 0, 0.86, '#ffffff') }
}

export function foe(c, f, t = 0) {
  if (f.kind === 'bomb') { // un cercle, un cœur qui bat ; blindée, le cercle est double
    const col = f.armor ? STEEL : AMBER
    disc(c, 0, 0, 10, '#0a0e13'); ring(c, 0, 0, 9.4, 1.6, col); if (f.armor) ring(c, 0, 0, 13, 1.6, LIGHT)
    disc(c, 0, 0, Math.sin(t * 14) > 0 ? 4.6 : 3, RED)
  } else { // un intrus : une flèche et deux ailes qui battent
    const col = f.armor ? LIGHT : MINT, q = Math.sin(t * 16) * 3
    for (const s of [-1, 1]) line(c, [[s * 5, 0], [s * 13, -5 + q]], 1.6, col)
    poly(c, [[0, -9], [7, 0], [0, 9], [-7, 0]], '#0a0e13'); c.beginPath(); for (const [x, y] of [[0, -9], [7, 0], [0, 9], [-7, 0]]) c.lineTo(x, y); c.closePath(); c.lineWidth = 1.6; c.strokeStyle = col; c.stroke()
    rect(c, -2.5, -1.25, 5, 2.5, RED); if (f.armor) ring(c, 0, 0, 13.5, 1.6, STEEL)
  }
}

/** Un œil : ce qui rend vivants la raquette et les gardiens. (dx, dy) : où il regarde, de -1 à 1. */
export function eye(c, x, y, r, dx = 0, dy = 0, white = LIGHT) { disc(c, x, y, r, white); disc(c, x + dx * r * 0.45, y + dy * r * 0.45, r * 0.5, DARK) }

// ---- Gardiens : une silhouette par monde. Moitié droite du contour, du haut vers le bas ; l'autre est son reflet.
const HULLS = [
  [[0, -20], [40, -16], [66, 0], [40, 16], [0, 20]], [[0, -20], [62, -20], [66, -6], [38, -2], [30, 10], [44, 20], [0, 20]],
  [[0, -12], [10, -12], [10, -20], [28, -20], [28, -12], [44, -12], [44, -20], [66, -20], [66, 20], [0, 20]], [[0, -8], [16, -20], [28, -6], [66, -20], [54, 10], [28, 8], [14, 20], [0, 20]],
  [[0, -20], [46, -20], [66, -2], [52, 6], [66, 20], [0, 20]], [[0, -20], [36, -20], [62, -8], [66, 20], [46, 12], [0, 12]],
  [[0, -10], [20, -20], [66, -12], [66, 0], [36, 8], [22, 20], [0, 20]], [[0, -20], [66, -20], [66, 2], [44, 20], [0, 20]],
  [[0, -20], [58, -20], [66, -12], [66, 12], [58, 20], [0, 20]], [[0, -20], [14, -8], [28, -20], [44, -8], [66, -20], [66, 8], [52, 20], [0, 20]],
]
/** Corps du gardien, centré sur 0,0. `flat` : une seule couleur, pour l'éclair d'un coup. */
export function guard(c, w, ink, flat) {
  const half = HULLS[w], hull = (z) => [...half, ...[...half].reverse().map(([x, y]) => [-x, y])].map(([x, y]) => [x * z * 1.21, y * z * 1.21])
  if (flat) return poly(c, hull(1), flat)
  poly(c, hull(1), mix(ink, '#05080c', 0.84)); line(c, [...hull(1), hull(1)[0], hull(1)[1]], 2, ink)
  c.globalAlpha = 0.35; line(c, [...hull(0.78), hull(0.78)[0]], 1, ink); c.globalAlpha = 1
  if (w) rect(c, -50, 1, 100, 2, ink) // le rail du cœur
}

// ---- Raquettes et balles à gagner. `need` : étoiles, ou exploit (voir FEATS dans progress.js).
/** Une barre en deux aplats */
const slab = (c, w, h, a, b, r = 3) => { round(c, -w / 2, 0, w, h, r, b); round(c, -w / 2, 0, w, h - 4, r, a) }
const clipSlab = (c, w, h, r) => { c.beginPath(); c.roundRect(-w / 2, 0, w, h, r); c.clip() }
export const PADDLES = [
  { id: 'plain', name: ['Vigie', 'Lookout'], need: 0, draw: (c, w, h, ink = '#4fd8f0', dx = 0, dy = -0.6) => { // un petit vaisseau, cousin des gardiens, qui suit la balle des yeux
    const q = w / 2, half = [[0, 1], [q - 15, 1], [q - 8, -3], [q, 3], [q - 4, 9], [q - 14, h], [0, h]], hull = [...half, ...[...half].reverse().map(([x, y]) => [-x, y])]
    poly(c, hull, mix(ink, '#05080c', 0.72)); line(c, [...hull, hull[0], hull[1]], 2, LIGHT)
    for (const s of [-1, 1]) poly(c, [[s * (q - 14), 3.5], [s * (q - 8), 0], [s * (q - 3), 3.6], [s * (q - 6), 8], [s * (q - 14), 10.5]], ink)
    eye(c, dx * Math.max(0, q - 24), 7.4, 5, dx, dy)
  } },
  { id: 'pencil', name: ['Crayon', 'Pencil'], need: 8, draw: (c, w, h) => { c.save(); clipSlab(c, w, h, 3); c.fillStyle = '#f2b632'; c.fillRect(-w / 2, 0, w, h); c.fillStyle = '#d2901c'; c.fillRect(-w / 2, h * 0.62, w, h); c.fillStyle = '#ef8fa3'; c.fillRect(-w / 2, 0, 8, h); c.fillStyle = STEEL; c.fillRect(-w / 2 + 8, 0, 5, h); poly(c, [[w / 2 - 15, 0], [w / 2, h / 2], [w / 2 - 15, h], [w / 2 + 2, h + 1], [w / 2 + 2, -1]], 'rgba(0,0,0,0)'); c.restore(); poly(c, [[w / 2 - 15, 0], [w / 2 + 3, h / 2], [w / 2 - 15, h]], '#f3dcb4'); poly(c, [[w / 2 - 3, h * 0.33], [w / 2 + 3, h / 2], [w / 2 - 3, h * 0.67]], '#6f7a8a') } },
  { id: 'bread', name: ['Baguette', 'Baguette'], need: 20, draw: (c, w, h) => { slab(c, w, h, '#dd9a45', '#a9641f', 7); for (let x = -w / 2 + 12; x < w / 2 - 8; x += 13) line(c, [[x, 7], [x + 6, 3]], 2.6, '#f8dba4') } },
  { id: 'piano', name: ['Piano', 'Piano'], need: 35, draw: (c, w, h) => { round(c, -w / 2, 0, w, h, 3, STEEL); const n = Math.round(w / 9), k = (w - 4) / n; for (let i = 0; i < n; i++) { round(c, -w / 2 + 2 + i * k + 0.5, 2, k - 1, h - 4, 1, LIGHT) } for (let i = 1; i < n; i++) if (![0, 3].includes(i % 7)) { c.fillStyle = DARK; c.fillRect(-w / 2 + 2 + i * k - 1.8, 2, 3.6, h * 0.42) } } },
  { id: 'skate', name: ['Skate', 'Skateboard'], need: 55, draw: (c, w, h) => { for (const x of [-w / 2 + 14, w / 2 - 14]) { disc(c, x, h - 2, 4.2, '#f7c948'); disc(c, x, h - 2, 1.5, DARK) } round(c, -w / 2, 2, w, 7, 4, '#2c8d88'); round(c, -w / 2 + 2, 0, w - 4, 4, 2, '#dfe5ec') } },
  { id: 'rule', name: ['Règle', 'Ruler'], need: 80, draw: (c, w, h) => { slab(c, w, h, '#f9d463', '#c98d1d', 1.5); for (let i = 0, x = -w / 2 + 4; x < w / 2 - 2; x += 4, i++) { c.fillStyle = DARK; c.fillRect(x, 0, 1, i % 5 ? 3 : 6) } } },
  { id: 'worm', name: ['Chenille', 'Caterpillar'], need: 'downed', draw: (c, w, h) => { const n = Math.round(w / 11), k = w / n; for (let i = 0; i < n; i++) { const x = -w / 2 + k * (i + 0.5); disc(c, x, h / 2 + 1, 7, '#3b7d46'); disc(c, x, h / 2 - 0.5, 6.5, i === n - 1 ? RED : i % 2 ? '#8fd17a' : '#6fbf62') } disc(c, w / 2 - 4, h / 2 - 2, 1.6, DARK) } },
  { id: 'tape', name: ['Pansement', 'Plaster'], need: 115, draw: (c, w, h) => { slab(c, w, h, '#f0b08c', '#c9805c', 7); round(c, -13, 0, 26, h, 1, '#f9d3bb'); for (let i = 0; i < 6; i++) disc(c, -7 + (i % 3) * 7, 4.5 + Math.floor(i / 3) * 5, 0.9, '#c9805c'); for (const s of [-1, 1]) for (const x of [21, 27]) disc(c, s * x, h / 2, 0.9, '#c9805c') } },
  { id: 'train', name: ['Métro', 'Metro'], need: 160, draw: (c, w, h) => { slab(c, w, h, '#f4f6f8', '#aab4bf', 5); round(c, -w / 2 + 5, 2.8, w - 10, 4.6, 1.6, DARK); c.fillStyle = '#00a3a0'; c.fillRect(-w / 2, h - 4.4, w, 2) } },
  { id: 'jaw', name: ['Croco', 'Croc'], need: 'level50', draw: (c, w, h) => { slab(c, w, h, '#5da34b', '#33692a', 6); for (let x = -w / 2 + 6; x < w / 2 - 8; x += 7) poly(c, [[x, 1], [x + 3, -4], [x + 6, 1]], LIGHT); disc(c, w / 2 - 9, 5, 2.6, LIGHT); disc(c, w / 2 - 8.4, 5, 1.3, DARK) } },
  { id: 'candy', name: ['Sucre d’orge', 'Candy cane'], need: 215, draw: (c, w, h) => { c.save(); clipSlab(c, w, h, 7); c.fillStyle = LIGHT; c.fillRect(-w / 2, 0, w, h); for (let x = -w / 2 - 10; x < w / 2; x += 14) poly(c, [[x, h], [x + 7, h], [x + 17, 0], [x + 10, 0]], RED); c.fillStyle = 'rgba(29,22,34,.22)'; c.fillRect(-w / 2, h - 4, w, 4); c.restore() } },
  { id: 'gold', name: ['Lingot', 'Gold bar'], need: 'level100', draw: (c, w, h) => { slab(c, w, h, '#ffd257', '#b57a12', 2); poly(c, [[-w / 4, 0], [-w / 4 + 9, 0], [-w / 4 + 3, h - 4], [-w / 4 - 6, h - 4]], '#fff2b8'); poly(c, [[-w / 4 + 13, 0], [-w / 4 + 16, 0], [-w / 4 + 10, h - 4], [-w / 4 + 7, h - 4]], '#fff2b8') } },
]
/** Dessinées avec un rayon de 10, centrées sur 0,0 */
export const BALLS = [
  { id: 'plain', name: ['Point', 'Dot'], need: 0, draw: (c) => { disc(c, 0, 0, 10, '#ffffff'); ring(c, 0, 0, 5.4, 1.6, '#9fb0c2') } },
  { id: 'orange', trail: '#f28a1e', name: ['Orange', 'Orange'], need: 5, draw: (c) => { disc(c, 0, 0, 10, '#f28a1e'); disc(c, 0, 0, 8, '#ffe3ae'); for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; c.beginPath(); c.moveTo(Math.cos(a) * 1.5, Math.sin(a) * 1.5); c.arc(0, 0, 7, a - 0.4, a + 0.4); c.closePath(); c.fillStyle = '#ffa93b'; c.fill() } } },
  { id: 'hoop', trail: '#e8752c', name: ['Basket', 'Basketball'], need: 14, draw: (c) => { disc(c, 0, 0, 10, '#e8752c'); line(c, [[-10, 0], [10, 0]], 1.6, DARK); line(c, [[0, -10], [0, 10]], 1.6, DARK); ring(c, -12, 0, 8, 1.6, DARK, -0.85, 0.85); ring(c, 12, 0, 8, 1.6, DARK, 2.3, 3.98) } },
  { id: 'eight', trail: '#cfe3ee', name: ['La huit', 'Eight ball'], need: 28, draw: (c) => { disc(c, 0, 0, 10, DARK); ring(c, 0, 0, 9.2, 1.6, '#cfe3ee'); disc(c, 0, 0, 5.4, LIGHT); ring(c, 0, -1.7, 1.4, 1.2, DARK); ring(c, 0, 1.6, 1.7, 1.2, DARK) } },
  { id: 'cookie', trail: '#c98a45', name: ['Cookie', 'Cookie'], need: 45, draw: (c) => { disc(c, 0, 0, 10, '#c98a45'); disc(c, 0, 0, 8.6, '#e2ab66'); for (const [x, y] of [[-4, -3], [3, -5], [4, 3], [-2, 4], [0, -1]]) disc(c, x, y, 1.8, '#5a2f16') } },
  { id: 'melon', trail: '#f0524f', name: ['Pastèque', 'Watermelon'], need: 'multi', draw: (c) => { disc(c, 0, 0, 10, '#2f7a45'); disc(c, 0, 0, 8.2, '#d9efc0'); disc(c, 0, 0, 7.2, '#f0524f'); for (let i = 0; i < 5; i++) disc(c, Math.cos(i * 1.26) * 4.2, Math.sin(i * 1.26) * 4.2, 1.1, DARK) } },
  { id: 'boule', trail: '#8f999d', name: ['Pétanque', 'Pétanque'], need: 68, draw: (c) => { disc(c, 0, 0, 10, '#8f999d'); disc(c, -2, -2, 7, '#c4cccd'); for (const r of [6, 9]) ring(c, 0, 0, r, 1, '#5d676b') } },
  { id: 'moon', trail: '#8f96a8', name: ['Lune', 'Moon'], need: 95, draw: (c) => { disc(c, 0, 0, 10, '#c9cedb'); for (const [x, y, r] of [[-4, -3, 2.6], [4, -1, 1.8], [0, 5, 2.2], [3, -6, 1.2]]) disc(c, x, y, r, '#a3aabd') } },
  { id: 'eye', trail: '#2f8f9b', name: ['Œil', 'Eye'], need: 'combo', draw: (c) => { disc(c, 0, 0, 10, LIGHT); disc(c, 2, 0, 5.6, '#2f8f9b'); disc(c, 3, 0, 3, DARK); disc(c, 1.6, -1.8, 1.2, '#fff') } },
  { id: 'disco', name: ['Terrazzo', 'Terrazzo'], trail: '#e0667f', need: 135, draw: (c) => { disc(c, 0, 0, 10, '#f4f1ec'); for (const [x, y, a, col] of [[-5, -4, 0.3, '#e0667f'], [2, -6, 1.2, '#2b6f6a'], [5, 0, 2, '#f0a93a'], [-2, 1, 0.8, '#1f3f8f'], [-6, 3, 2.4, '#f0a93a'], [1, 6, 0.2, '#e0667f'], [6, 5, 1.4, '#2b6f6a']]) { c.save(); c.translate(x, y); c.rotate(a); poly(c, [[-2, -1.2], [1.4, -1.8], [2.2, 0.8], [-0.8, 1.7]], col); c.restore() } } },
  { id: 'planet', trail: '#e7a35a', name: ['Planète', 'Planet'], need: 190, draw: (c) => { disc(c, 0, 0, 8, '#e7a35a'); c.fillStyle = '#c67c3a'; c.fillRect(-7.4, -2.6, 14.8, 2); c.fillRect(-7, 2, 14, 1.6); c.save(); c.rotate(-0.4); c.scale(1, 0.3); ring(c, 0, 0, 11.4, 2.4, '#f6dfb1'); c.restore() } },
  { id: 'gold', trail: '#e0a21a', name: ['Boulet d’or', 'Golden ball'], need: 'world10', draw: (c) => { disc(c, 0, 0, 10, '#b57a12'); disc(c, -0.8, -0.8, 8.8, '#ffd257'); disc(c, -3.4, -3.6, 2.6, '#fff2b8') } },
]
