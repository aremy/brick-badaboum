// Dessin des briques, capsules, ennemis, raquettes et balles. Tout est produit par le code : aucune image.
// Le vocabulaire : du volume, comme les jeux PC des années 90. Biseaux, reflets, rivets, lumière d'en haut à gauche.
export const LIGHT = '#f1f4f7', DARK = '#0e1116', RED = '#f0525f', STEEL = '#8a94a3', AMBER = '#f2b04a', GREEN = '#5cc9a0', MINT = '#8fdcb4'

const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16))
export const mix = (a, b, t) => { const x = rgb(a), y = rgb(b); return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join('') }

/** Encre lisible sur une couleur donnée */
export const over = (col) => { const [r, g, b] = rgb(col); return r * 0.3 + g * 0.59 + b * 0.11 > 158 ? DARK : LIGHT }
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
  swift: (c, k) => { for (const x of [-6, 0, 6]) line(c, [[x - 2, -4], [x + 2, 0], [x - 2, 4]], 2.2, k) },
  heavy: (c, k) => { poly(c, [[-4, -2], [4, -2], [7, 6], [-7, 6]], k); ring(c, 0, -4, 2.2, 1.8, k) },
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
  g: (c, k) => { round(c, -7, -1, 6, 7, 1.2, k); round(c, 1, -1, 6, 7, 1.2, k); for (const s of [-1, 1]) { c.beginPath(); c.ellipse(s * 3, -4, 3, 1.9, s * 0.45, 0, 7); c.lineWidth = 1.7; c.strokeStyle = k; c.stroke() } },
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

// ---- Briques : un bloc biseauté ; celles qui résistent ont un panneau creusé et des rivets
export const inkOf = (type, ink) => ({ '#': STEEL, '?': LIGHT, x: '#e8582f', b: AMBER, B: AMBER, n: MINT, N: MINT }[type] || ink)
/** La forme seule : sert à l'ombre et à l'éclair blanc */
export function shape(c, { w, h, glyph }, col) {
  if (!glyph) return rect(c, 0.5, 0.5, w - 1, h - 1, col)
  c.save(); c.translate(glyph.dx, h); c.font = glyph.font; c.textAlign = 'left'; c.textBaseline = 'alphabetic'; c.fillStyle = col; c.fillText(glyph.text, 0, glyph.dy); c.restore()
}
/** Bloc en relief : face en dégradé, arêtes claires en haut et à gauche, sombres en bas et à droite. `d` négatif creuse. */
export function bevel(c, x, y, w, h, col, d = 2.6) {
  const n = Math.abs(d), up = d > 0, a = mix(col, '#ffffff', up ? 0.55 : 0.12), b = mix(col, '#000000', up ? 0.5 : 0.6)
  const g = c.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, mix(col, '#ffffff', up ? 0.2 : 0)); g.addColorStop(1, mix(col, '#000000', up ? 0.16 : 0.1)); rect(c, x, y, w, h, g)
  poly(c, [[x, y], [x + w, y], [x + w - n, y + n], [x + n, y + n]], up ? a : b); poly(c, [[x, y], [x + n, y + n], [x + n, y + h - n], [x, y + h]], up ? mix(col, '#ffffff', 0.32) : mix(b, col, 0.3))
  poly(c, [[x, y + h], [x + n, y + h - n], [x + w - n, y + h - n], [x + w, y + h]], up ? b : a); poly(c, [[x + w, y], [x + w, y + h], [x + w - n, y + h - n], [x + w - n, y + n]], up ? mix(col, '#000000', 0.34) : mix(a, col, 0.4))
}
export function rivet(c, x, y, r, col) { disc(c, x + 0.5, y + 0.7, r, '#000a'); const g = c.createRadialGradient(x - r * 0.4, y - r * 0.45, 0.1, x, y, r); g.addColorStop(0, '#ffffff'); g.addColorStop(0.35, col); g.addColorStop(1, mix(col, '#000000', 0.45)); disc(c, x, y, r, g) }
export function brick(c, k, rowInk) {
  const { type, hp, max, w, h } = k, ink = inkOf(type, rowInk), cx = w / 2, cy = h / 2
  if (k.glyph) { // lettre du titre, en métal peint
    for (const [d, col] of [[2.4, mix(ink, '#000000', 0.62)], [1.2, mix(ink, '#000000', 0.4)], [-1.2, mix(ink, '#ffffff', 0.75)]]) { c.save(); c.translate(d, d); shape(c, k, col); c.restore() }
    const g = c.createLinearGradient(0, -h, 0, 0); g.addColorStop(0, mix(ink, '#ffffff', 0.45)); g.addColorStop(0.48, ink); g.addColorStop(0.52, mix(ink, '#000000', 0.22)); g.addColorStop(1, mix(ink, '#ffffff', 0.12)); return shape(c, k, g)
  }
  const solid = '1gx?'.includes(type), body = solid ? ink : mix(ink, '#10141c', 0.3), mark = solid ? DARK : mix(ink, LIGHT, 0.45)
  bevel(c, 0.5, 0.5, w - 1, h - 1, type === '#' ? '#7b8696' : 'BNl'.includes(type) ? '#77808e' : body)
  const well = () => bevel(c, 5, 4.5, w - 10, h - 9, mix(ink, '#0a0d13', 0.74), -1.4)
  const pip = () => { for (let i = 0; i < max; i++) { const x = cx + (i - (max - 1) / 2) * 6.8; if (i < hp) rivet(c, x, cy, 2.3, ink); else { disc(c, x, cy, 2, '#0008') } } }
  const cells = () => { well(); pip() }
  const art = {
    2: cells, 3: cells, 5: cells,
    m: () => { cells(); for (const [px, s] of [[9, -1], [w - 9, 1]]) poly(c, [[px + s * 2.4, cy], [px - s * 1.6, cy - 3.4], [px - s * 1.6, cy + 3.4]], mark) },
    '#': () => { for (const x of [6.5, w - 6.5]) for (const y of [6, h - 6]) rivet(c, x, y, 1.6, STEEL); line(c, [[13, cy - 2.5], [w - 13, cy - 2.5]], 1, '#0004'); line(c, [[13, cy + 2.5], [w - 13, cy + 2.5]], 1, '#0004') },
    h: () => { rect(c, 3, h - 9, w - 6, 1, '#0007'); bevel(c, 0.5, h - 8.5, w - 1, 8, '#aeb7c4', 2) },
    r: () => { well(); sign(c, 'r', cx, cy, 0.85, mark); if (hp < max) for (const s of [-1, 1]) line(c, [[cx + s * 15, 1], [cx + s * 11, 8], [cx + s * 14, 12], [cx + s * 11, h - 1]], 1.5, '#0b0e13') },
  }
  if (art[type]) art[type](); else if (SIGNS[type]) { if (!solid) well(); sign(c, type, cx, cy, solid ? 0.95 : 0.84, mark) }
}

/** Bonus : gélule d'acier. Malus : écrou rouge. La forme suffit à les distinguer. */
export function capsule(c, kind, good) {
  const g = c.createLinearGradient(0, -11, 0, 11)
  if (good) { for (const [p, col] of [[0, '#8fa0b4'], [0.2, '#ffffff'], [0.5, '#d3dce7'], [0.8, '#8e9db0'], [1, '#4e5a6b']]) g.addColorStop(p, col); round(c, -18, -11, 36, 22, 11, '#1b222c'); round(c, -17, -10, 34, 20, 10, g) } else {
    const p = (q) => [[-21 + q, 0], [-14 + q * 0.5, -11 + q], [14 - q * 0.5, -11 + q], [21 - q, 0], [14 - q * 0.5, 11 - q], [-14 + q * 0.5, 11 - q]]
    for (const [q, col] of [[0, '#ff9a8c'], [0.35, '#e23b35'], [1, '#7d1016']]) g.addColorStop(q, col)
    poly(c, p(0), '#2a0508'); poly(c, p(1.2), g)
  }
  sign(c, kind, 0, 0, 0.9, good ? '#121923' : '#fff0ec')
}

export function foe(c, f, t) {
  if (f.kind === 'bomb') {
    const col = f.armor ? STEEL : AMBER, beat = 0.5 + Math.sin(t * 12) / 2
    rivet(c, 0, 0, 10, mix(col, '#20242c', f.armor ? 0.2 : 0.62)); disc(c, 0, 0, 5.4, '#0b0708'); disc(c, 0, 0, 2.6 + beat * 1.8, beat > 0.6 ? RED : AMBER)
    if (f.armor) for (let i = 0; i < 3; i++) ring(c, 0, 0, 10.5, 3, LIGHT, i * 2.094 + 0.3, i * 2.094 + 1.1)
  } else { // un drone : coque lisse, visière, trois pattes souples
    const col = f.armor ? '#c3d0e4' : MINT
    for (const s of [-1, 0, 1]) { const q = Math.sin(t * 9 + s * 1.4) * 2.4; c.beginPath(); c.moveTo(s * 6, 3); c.quadraticCurveTo(s * 9 + q, 7, s * 7.5 - q * 0.5, 12); c.lineWidth = 2; c.lineCap = 'round'; c.strokeStyle = col; c.stroke() }
    c.beginPath(); c.arc(0, 0, 10.5, Math.PI, 0); c.quadraticCurveTo(10.5, 5, 5, 5); c.lineTo(-5, 5); c.quadraticCurveTo(-10.5, 5, -10.5, 0); c.closePath(); const g = c.createLinearGradient(0, -10, 0, 5); g.addColorStop(0, mix(col, '#ffffff', 0.55)); g.addColorStop(0.45, col); g.addColorStop(1, mix(col, '#000000', 0.45)); c.fillStyle = g; c.fill()
    round(c, -7, -3.6, 14, 5, 2.5, '#101426'); disc(c, Math.sin(t * 4) * 4, -1.1, 1.7, RED)
    if (f.armor) ring(c, 0, 0, 13, 1.8, LIGHT, Math.PI * 1.15, Math.PI * 1.85)
  }
}

// ---- Raquettes et balles à gagner. `need` : étoiles, ou exploit (voir FEATS dans progress.js).
/** Une barre ronde : reflet en haut, ombre dessous */
const slab = (c, w, h, a, b, r = 5) => { const g = c.createLinearGradient(0, 0, 0, h); for (const [p, col] of [[0, mix(a, b, 0.4)], [0.22, mix(a, '#ffffff', 0.7)], [0.45, a], [1, mix(b, '#000000', 0.25)]]) g.addColorStop(p, col); round(c, -w / 2, 0, w, h, r, g) }
/** Le reflet d'une bille, posé après coup pour ne pas tourner avec elle */
export function gloss(c) { const g = c.createRadialGradient(-3.5, -4, 0.5, 0, 0, 10.2); g.addColorStop(0, '#ffffffd8'); g.addColorStop(0.28, '#ffffff30'); g.addColorStop(0.6, '#00000000'); g.addColorStop(1, '#000000a0'); disc(c, 0, 0, 10, g) }
const clipSlab = (c, w, h, r) => { c.beginPath(); c.roundRect(-w / 2, 0, w, h, r); c.clip() }
export const PADDLES = [
  { id: 'plain', name: ['Chrome', 'Chrome'], need: 0, draw: (c, w, h) => { slab(c, w, h, '#c8302c', '#7d1016', 7); slab(c, w - 26, h, '#c3ccd8', '#566173', 0); for (const s of [-1, 1]) { rect(c, s * (w / 2 - 13) - 1, 0, 2, h, '#1a1f27') } } },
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
  { id: 'plain', trail: '#cfe3ee', name: ['Acier', 'Steel'], need: 0, draw: (c) => { disc(c, 0, 0, 10, '#c9d3df') } },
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
