// Dessin des briques, capsules, ennemis, raquettes et balles. Tout est vectoriel : aucune image.
export const BONE = '#fff3dc', INK = '#1d1622', RED = '#e8452c', STEEL = '#aeb6b8'

const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16))
export const mix = (a, b, t) => { const x = rgb(a), y = rgb(b); return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join('') }
const dark = (h) => { const [r, g, b] = rgb(h); return r * 0.3 + g * 0.59 + b * 0.11 < 120 }

export function box(c, x, y, w, h, r, fill) { c.beginPath(); c.roundRect(x, y, w, h, r); c.fillStyle = fill; c.fill() }
const disc = (c, x, y, r, fill) => { c.beginPath(); c.arc(x, y, r, 0, 7); c.fillStyle = fill; c.fill() }
const ring = (c, x, y, r, w, col, a = 0, b = 7) => { c.beginPath(); c.arc(x, y, r, a, b); c.lineWidth = w; c.strokeStyle = col; c.stroke() }
const line = (c, pts, w, col, close) => { c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); if (close) c.closePath(); c.lineWidth = w; c.lineCap = c.lineJoin = 'round'; c.strokeStyle = col; c.stroke() }
const poly = (c, pts, fill) => { c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); c.fillStyle = fill; c.fill() }

// ---- Briques : une face, une tranche plus sombre dessous, et un signe propre à chaque type
export function brick(c, { type, hp, max, w, h }, ink) {
  const g = Math.min(1, w / 30), x = g, y = g, fw = w - 2 * g, fh = h - 2 * g, lip = 4 * g, r = 3.5 * g
  const face = { '#': STEEL, '?': BONE, n: '#f2b632', N: '#f2b632', x: '#e8452c', b: '#3a3142', B: '#3a3142' }[type] || ink
  const edge = mix(face, INK, 0.38), mark = dark(face) ? BONE : INK, cx = w / 2, cy = y + (fh - lip) / 2
  box(c, x, y, fw, fh, r, edge)
  box(c, x, y, fw, fh - lip, r, face)
  box(c, x + r, y + g, fw - 2 * r, 1.4 * g, 1, mix(face, '#ffffff', 0.45))
  if (g < 1) return
  const armor = () => { c.beginPath(); c.roundRect(x + 1.5, y + 1.5, fw - 3, fh - lip - 3, 2.5); c.lineWidth = 3; c.strokeStyle = STEEL; c.stroke(); for (const px of [x + 3, x + fw - 3]) disc(c, px, cy, 1.1, INK) }
  const pips = () => { for (let i = 0; i < max; i++) { const px = cx + (i - (max - 1) / 2) * 8; if (i < hp) disc(c, px, cy, 2.5, mark); else ring(c, px, cy, 2, 1, mark) } }
  const art = {
    2: pips, 3: pips,
    5: () => { c.beginPath(); c.roundRect(x + 3, y + 2.5, fw - 6, fh - lip - 5, 2); c.lineWidth = 1.5; c.strokeStyle = mark; c.stroke(); pips() },
    m: () => { pips(); poly(c, [[7, cy], [11, cy - 3.5], [11, cy + 3.5]], mark); poly(c, [[w - 7, cy], [w - 11, cy - 3.5], [w - 11, cy + 3.5]], mark); for (const px of [10, w - 10]) { disc(c, px, h - 2.5, 3, INK); disc(c, px, h - 2.5, 1, BONE) } },
    g: () => { c.fillStyle = mark === INK ? RED : BONE; const f = face === RED || face === '#ef5b3c' ? BONE : c.fillStyle; c.fillStyle = f; c.fillRect(cx - 2.5, y, 5, fh - lip); line(c, [[cx, cy], [cx - 7, cy - 4], [cx - 7, cy + 3], [cx, cy], [cx + 7, cy - 4], [cx + 7, cy + 3], [cx, cy]], 2, f) },
    x: () => { for (const dx of [-9, 0, 9]) { box(c, cx + dx - 3, cy - 3.5, 6, 9, 1.5, BONE); line(c, [[cx + dx, cy - 4], [cx + dx + 2, cy - 6]], 1.3, INK) } c.fillStyle = INK; c.fillRect(cx - 13, cy, 26, 2) },
    b: () => { disc(c, cx, cy + 1, 5, BONE); line(c, [[cx + 3, cy - 3], [cx + 6, cy - 5]], 2, BONE); disc(c, cx + 7.5, cy - 5.5, 1.8, '#ffb02e') },
    B: () => { art.b(); armor() },
    n: () => { for (const [dx, dy] of [[-10, -2], [0, -2], [10, -2], [-5, 3.4], [5, 3.4]]) poly(c, [...Array(6)].map((_, i) => [cx + dx + 3.4 * Math.sin(i * Math.PI / 3), cy + dy + 3.4 * Math.cos(i * Math.PI / 3)]), '#7a3d0c') },
    N: () => { art.n(); armor() },
    '#': () => { for (let i = 0; i < 3; i++) line(c, [[cx - 9 + i * 8, cy + 4], [cx - 3 + i * 8, cy - 4]], 1.6, '#7d878a'); for (const px of [x + 3.5, x + fw - 3.5]) for (const py of [y + 3.5, y + fh - lip - 3]) disc(c, px, py, 1.2, '#5d676b') },
    '?': () => { c.fillStyle = INK; c.font = '14px "Dela Gothic One", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('?', cx, cy + 1) },
    f: () => { c.beginPath(); c.moveTo(cx - 5, cy + 6); c.lineTo(cx - 5, cy - 1); c.arc(cx, cy - 1, 5, Math.PI, 0); c.lineTo(cx + 5, cy + 6); c.lineTo(cx + 2.5, cy + 4); c.lineTo(cx, cy + 6); c.lineTo(cx - 2.5, cy + 4); c.closePath(); c.fillStyle = mark; c.fill(); disc(c, cx - 2, cy - 1, 1.1, face); disc(c, cx + 2, cy - 1, 1.1, face) },
    r: () => { line(c, [[cx, cy + 5], [cx, cy - 1]], 1.8, mark); for (const s of [-1, 1]) { c.beginPath(); c.moveTo(cx, cy + 1); c.quadraticCurveTo(cx + s * 2, cy - 6, cx + s * 9, cy - 5); c.quadraticCurveTo(cx + s * 8, cy + 2, cx, cy + 1); c.fillStyle = mark; c.fill() } if (hp < max) line(c, [[8, 4], [11, 8], [7, 11], [10, 15]], 1.4, mark) },
    h: () => { box(c, x, y + fh - 8, fw, 8, 3, STEEL); box(c, x, y + fh - 3, fw, 3, 2, '#6d777a'); for (const px of [6, cx, w - 6]) disc(c, px, y + fh - 5.5, 1, INK) },
    l: () => { ring(c, cx, cy - 1.5, 3.4, 2, mark, Math.PI, 0); box(c, cx - 5.5, cy - 1.5, 11, 7.5, 1.5, mark); disc(c, cx, cy + 2, 1.3, face); for (const px of [7, w - 7]) line(c, [[px, y + 3], [px, y + fh - lip - 3]], 1.6, mark) },
    k: () => { ring(c, cx - 6, cy, 3.4, 2.2, mark); line(c, [[cx - 2, cy], [cx + 9, cy], [cx + 9, cy + 3.5]], 2.2, mark); line(c, [[cx + 5, cy], [cx + 5, cy + 3]], 2.2, mark) },
  }
  art[type]?.()
}

// ---- Signes des bonus et malus, dans un carré de 20 centré sur 0,0
export const ICONS = {
  wide: (c, k) => { box(c, -4, -2, 8, 4, 1, k); arrow(c, -9, -1, k); arrow(c, 9, 1, k) },
  narrow: (c, k) => { box(c, -2.5, -2, 5, 4, 1, k); arrow(c, -4.5, 1, k); arrow(c, 4.5, -1, k) },
  swift: (c, k) => { for (const x of [-6, 0, 6]) line(c, [[x - 2, -4], [x + 2, 0], [x - 2, 4]], 2.2, k) },
  heavy: (c, k) => { poly(c, [[-4, -2], [4, -2], [7, 6], [-7, 6]], k); ring(c, 0, -4, 2.2, 1.8, k) },
  gun: (c, k) => { box(c, -2, -1, 4, 6, 1, k); box(c, -6, 3, 12, 3, 1, k); disc(c, 0, -5, 1.8, k) },
  gun2: (c, k) => { for (const x of [-4.5, 4.5]) { box(c, x - 2, -1, 4, 6, 1, k); disc(c, x, -5, 1.8, k) } box(c, -7, 3, 14, 3, 1, k) },
  disarm: (c, k) => { box(c, -2, -2, 4, 6, 1, k); box(c, -6, 3, 12, 3, 1, k); line(c, [[-6, -6], [6, 6]], 2, RED); line(c, [[6, -6], [-6, 6]], 2, RED) },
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

/** Bonus : gélule claire et ronde. Malus : plaque sombre et dentelée. La forme suffit à les distinguer. */
export function capsule(c, kind, good) {
  if (good) { box(c, -17, -9, 34, 21, 10.5, '#c79a4b'); box(c, -17, -10, 34, 19, 9.5, BONE) } else {
    const z = []
    for (let i = 0; i <= 6; i++) z.push([-18 + i * 6, i % 2 ? -11.5 : -8.5])
    for (let i = 6; i >= 0; i--) z.push([-18 + i * 6, i % 2 ? 11.5 : 8.5])
    poly(c, z.map(([x, y]) => [x, y + 1.5]), '#8e1f12'); poly(c, z, RED)
    box(c, -14.5, -7.5, 29, 15, 2, INK)
  }
  ICONS[kind](c, good ? INK : BONE)
}

export function foe(c, f, t) {
  if (f.kind === 'bomb') {
    disc(c, 0, 0, 10, INK); disc(c, -3.5, -3.5, 2.4, '#5b4f66')
    if (f.armor) { ring(c, 0, 0, 9, 3, STEEL); for (let i = 0; i < 4; i++) disc(c, Math.cos(i * 1.57 + 0.78) * 9, Math.sin(i * 1.57 + 0.78) * 9, 1.1, INK) }
    line(c, [[5, -8], [8, -13]], 2.4, '#c79a4b'); disc(c, 8.5, -14, 2.4 + Math.sin(t * 30) * 0.9, '#ffb02e')
  } else {
    const fl = Math.sin(t * 60) * 0.35
    for (const s of [-1, 1]) { c.save(); c.rotate(s * (0.7 + fl)); c.beginPath(); c.ellipse(s * 8, -4, 7, 3.6, 0, 0, 7); c.fillStyle = 'rgba(255,243,220,.85)'; c.fill(); c.restore() }
    c.save(); c.beginPath(); c.ellipse(0, 1, 7, 10, 0, 0, 7); c.fillStyle = f.armor ? STEEL : '#ffc02e'; c.fill(); c.clip()
    c.fillStyle = INK; for (const y of [-1, 4, 9]) c.fillRect(-8, y, 16, 2.4)
    c.restore(); disc(c, -2.6, -5, 1.4, INK); disc(c, 2.6, -5, 1.4, INK); poly(c, [[-1.6, 10], [1.6, 10], [0, 15]], INK)
  }
}

// ---- Raquettes et balles à gagner. `need` : étoiles, ou exploit (voir FEATS dans main.js).
const slab = (c, w, h, a, b, r = 5) => { box(c, -w / 2, 0, w, h, r, b); box(c, -w / 2, 0, w, h - 4, r, a) }
const clipSlab = (c, w, h, r) => { c.beginPath(); c.roundRect(-w / 2, 0, w, h, r); c.clip() }
export const PADDLES = [
  { id: 'plain', name: ['Ivoire', 'Ivory'], need: 0, draw: (c, w, h) => slab(c, w, h, BONE, '#c79a4b') },
  { id: 'pencil', name: ['Crayon', 'Pencil'], need: 8, draw: (c, w, h) => { c.save(); clipSlab(c, w, h, 3); c.fillStyle = '#f2b632'; c.fillRect(-w / 2, 0, w, h); c.fillStyle = '#d2901c'; c.fillRect(-w / 2, h * 0.62, w, h); c.fillStyle = '#ef8fa3'; c.fillRect(-w / 2, 0, 8, h); c.fillStyle = STEEL; c.fillRect(-w / 2 + 8, 0, 5, h); poly(c, [[w / 2 - 15, 0], [w / 2, h / 2], [w / 2 - 15, h], [w / 2 + 2, h + 1], [w / 2 + 2, -1]], 'rgba(0,0,0,0)'); c.restore(); poly(c, [[w / 2 - 15, 0], [w / 2 + 3, h / 2], [w / 2 - 15, h]], '#f3dcb4'); poly(c, [[w / 2 - 3, h * 0.33], [w / 2 + 3, h / 2], [w / 2 - 3, h * 0.67]], INK) } },
  { id: 'bread', name: ['Baguette', 'Baguette'], need: 20, draw: (c, w, h) => { slab(c, w, h, '#dd9a45', '#a9641f', 7); for (let x = -w / 2 + 12; x < w / 2 - 8; x += 13) line(c, [[x, 7], [x + 6, 3]], 2.6, '#f8dba4') } },
  { id: 'piano', name: ['Piano', 'Piano'], need: 35, draw: (c, w, h) => { box(c, -w / 2, 0, w, h, 3, INK); const n = Math.round(w / 9), k = (w - 4) / n; for (let i = 0; i < n; i++) { box(c, -w / 2 + 2 + i * k + 0.5, 2, k - 1, h - 4, 1, BONE) } for (let i = 1; i < n; i++) if (![0, 3].includes(i % 7)) { c.fillStyle = INK; c.fillRect(-w / 2 + 2 + i * k - 1.8, 2, 3.6, h * 0.42) } } },
  { id: 'skate', name: ['Skate', 'Skateboard'], need: 55, draw: (c, w, h) => { for (const x of [-w / 2 + 14, w / 2 - 14]) { disc(c, x, h - 2, 4.2, '#f7c948'); disc(c, x, h - 2, 1.5, INK) } box(c, -w / 2, 2, w, 7, 4, '#2c8d88'); box(c, -w / 2 + 2, 0, w - 4, 4, 2, INK) } },
  { id: 'rule', name: ['Règle', 'Ruler'], need: 80, draw: (c, w, h) => { slab(c, w, h, '#f9d463', '#c98d1d', 1.5); for (let i = 0, x = -w / 2 + 4; x < w / 2 - 2; x += 4, i++) { c.fillStyle = INK; c.fillRect(x, 0, 1, i % 5 ? 3 : 6) } } },
  { id: 'worm', name: ['Chenille', 'Caterpillar'], need: 'downed', draw: (c, w, h) => { const n = Math.round(w / 11), k = w / n; for (let i = 0; i < n; i++) { const x = -w / 2 + k * (i + 0.5); disc(c, x, h / 2 + 1, 7, '#3b7d46'); disc(c, x, h / 2 - 0.5, 6.5, i === n - 1 ? RED : i % 2 ? '#8fd17a' : '#6fbf62') } disc(c, w / 2 - 4, h / 2 - 2, 1.6, INK) } },
  { id: 'tape', name: ['Cassette', 'Cassette'], need: 115, draw: (c, w, h) => { slab(c, w, h, '#f28482', '#a94b4e', 3); box(c, -w / 2 + 6, 2.5, w - 12, 6, 3, BONE); for (const x of [-w / 5, w / 5]) { disc(c, x, 5.5, 3, INK); disc(c, x, 5.5, 1.2, BONE) } } },
  { id: 'train', name: ['Train de nuit', 'Night train'], need: 160, draw: (c, w, h) => { slab(c, w, h, '#5a70c4', '#1f2a5e', 5); for (let x = -w / 2 + 7; x < w / 2 - 9; x += 9) box(c, x, 3, 6, 4.5, 1, '#ffd873'); c.fillStyle = RED; c.fillRect(-w / 2 + 3, h - 5.5, w - 6, 1.6) } },
  { id: 'jaw', name: ['Croco', 'Croc'], need: 'level50', draw: (c, w, h) => { slab(c, w, h, '#5da34b', '#33692a', 6); for (let x = -w / 2 + 6; x < w / 2 - 8; x += 7) poly(c, [[x, 1], [x + 3, -4], [x + 6, 1]], BONE); disc(c, w / 2 - 9, 5, 2.6, BONE); disc(c, w / 2 - 8.4, 5, 1.3, INK) } },
  { id: 'candy', name: ['Sucre d’orge', 'Candy cane'], need: 215, draw: (c, w, h) => { c.save(); clipSlab(c, w, h, 7); c.fillStyle = BONE; c.fillRect(-w / 2, 0, w, h); for (let x = -w / 2 - 10; x < w / 2; x += 14) poly(c, [[x, h], [x + 7, h], [x + 17, 0], [x + 10, 0]], RED); c.fillStyle = 'rgba(29,22,34,.22)'; c.fillRect(-w / 2, h - 4, w, 4); c.restore() } },
  { id: 'gold', name: ['Lingot', 'Gold bar'], need: 'level100', draw: (c, w, h) => { slab(c, w, h, '#ffd257', '#b57a12', 2); poly(c, [[-w / 4, 0], [-w / 4 + 9, 0], [-w / 4 + 3, h - 4], [-w / 4 - 6, h - 4]], '#fff2b8'); poly(c, [[-w / 4 + 13, 0], [-w / 4 + 16, 0], [-w / 4 + 10, h - 4], [-w / 4 + 7, h - 4]], '#fff2b8') } },
]
/** Dessinées avec un rayon de 10, centrées sur 0,0 */
export const BALLS = [
  { id: 'plain', name: ['Ivoire', 'Ivory'], need: 0, draw: (c) => { disc(c, 0, 0, 10, BONE) } },
  { id: 'orange', name: ['Orange', 'Orange'], need: 5, draw: (c) => { disc(c, 0, 0, 10, '#f28a1e'); disc(c, 0, 0, 8, '#ffe3ae'); for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; c.beginPath(); c.moveTo(Math.cos(a) * 1.5, Math.sin(a) * 1.5); c.arc(0, 0, 7, a - 0.4, a + 0.4); c.closePath(); c.fillStyle = '#ffa93b'; c.fill() } } },
  { id: 'hoop', name: ['Basket', 'Basketball'], need: 14, draw: (c) => { disc(c, 0, 0, 10, '#e8752c'); line(c, [[-10, 0], [10, 0]], 1.6, INK); line(c, [[0, -10], [0, 10]], 1.6, INK); ring(c, -12, 0, 8, 1.6, INK, -0.85, 0.85); ring(c, 12, 0, 8, 1.6, INK, 2.3, 3.98) } },
  { id: 'eight', name: ['La huit', 'Eight ball'], need: 28, draw: (c) => { disc(c, 0, 0, 10, INK); ring(c, 0, 0, 9.4, 1.2, '#5b4f66'); disc(c, 0, 0, 5.4, BONE); ring(c, 0, -1.7, 1.4, 1.2, INK); ring(c, 0, 1.6, 1.7, 1.2, INK) } },
  { id: 'cookie', name: ['Cookie', 'Cookie'], need: 45, draw: (c) => { disc(c, 0, 0, 10, '#c98a45'); disc(c, 0, 0, 8.6, '#e2ab66'); for (const [x, y] of [[-4, -3], [3, -5], [4, 3], [-2, 4], [0, -1]]) disc(c, x, y, 1.8, '#5a2f16') } },
  { id: 'melon', name: ['Pastèque', 'Watermelon'], need: 'multi', draw: (c) => { disc(c, 0, 0, 10, '#2f7a45'); disc(c, 0, 0, 8.2, '#d9efc0'); disc(c, 0, 0, 7.2, '#f0524f'); for (let i = 0; i < 5; i++) disc(c, Math.cos(i * 1.26) * 4.2, Math.sin(i * 1.26) * 4.2, 1.1, INK) } },
  { id: 'boule', name: ['Pétanque', 'Pétanque'], need: 68, draw: (c) => { disc(c, 0, 0, 10, '#8f999d'); disc(c, -2, -2, 7, '#c4cccd'); for (const r of [6, 9]) ring(c, 0, 0, r, 1, '#5d676b') } },
  { id: 'moon', name: ['Lune', 'Moon'], need: 95, draw: (c) => { disc(c, 0, 0, 10, '#e9e2c8'); for (const [x, y, r] of [[-4, -3, 2.6], [4, -1, 1.8], [0, 5, 2.2], [3, -6, 1.2]]) disc(c, x, y, r, '#c2b893') } },
  { id: 'eye', name: ['Œil', 'Eye'], need: 'combo', draw: (c) => { disc(c, 0, 0, 10, BONE); disc(c, 2, 0, 5.6, '#2f8f9b'); disc(c, 3, 0, 3, INK); disc(c, 1.6, -1.8, 1.2, '#fff') } },
  { id: 'disco', name: ['Boule à facettes', 'Disco ball'], need: 135, draw: (c) => { c.save(); c.beginPath(); c.arc(0, 0, 10, 0, 7); c.clip(); const p = ['#dfe7ea', '#93d0e4', '#f2a7b5', '#fff', '#b3bfc4']; for (let x = -10, i = 0; x < 10; x += 4) for (let y = -10; y < 10; y += 4, i++) { c.fillStyle = p[(i * 7) % 5]; c.fillRect(x, y, 3.5, 3.5) } c.restore(); ring(c, 0, 0, 9.4, 1.2, '#6d777a') } },
  { id: 'planet', name: ['Planète', 'Planet'], need: 190, draw: (c) => { disc(c, 0, 0, 8, '#e7a35a'); c.fillStyle = '#c67c3a'; c.fillRect(-7.4, -2.6, 14.8, 2); c.fillRect(-7, 2, 14, 1.6); c.save(); c.rotate(-0.4); c.scale(1, 0.3); ring(c, 0, 0, 11.4, 2.4, '#f6dfb1'); c.restore() } },
  { id: 'gold', name: ['Boulet d’or', 'Golden ball'], need: 'world10', draw: (c) => { disc(c, 0, 0, 10, '#b57a12'); disc(c, -0.8, -0.8, 8.8, '#ffd257'); disc(c, -3.4, -3.6, 2.6, '#fff2b8') } },
]
