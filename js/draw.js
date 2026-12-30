// Dessin des briques, capsules, ennemis, raquettes et balles. Tout est produit par le code : aucune image.
// Le vocabulaire : des plaques lisses à coins arrondis, un liseré de lumière, des signes pleins et simples.
export const LIGHT = '#eef8ff', DARK = '#05070f', RED = '#ff3b5c', STEEL = '#8b9bb4', AMBER = '#ffb52e'

const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16))
export const mix = (a, b, t) => { const x = rgb(a), y = rgb(b); return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join('') }

/** Trace une plaque arrondie ; `s` règle l'arrondi */
export const plate = (c, x, y, w, h, s) => c.roundRect(x, y, w, h, Math.min(s * 2.4, w / 2, h / 2))
export function slab(c, x, y, w, h, s, fill) { c.beginPath(); plate(c, x, y, w, h, s); c.fillStyle = fill; c.fill() }
export function glow(c, col, n, fn) { c.save(); c.shadowColor = col; c.shadowBlur = n * (c.getTransform().a || 1); fn(); c.restore() }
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

// ---- Briques : plaque sombre teintée, liseré vif, et un signe propre à chaque type
export const PAD = 6 // place laissée autour pour la lueur
export const inkOf = (type, ink) => ({ '#': STEEL, '?': LIGHT, x: '#ff5a2e', b: AMBER, B: AMBER, n: '#b7ff4a', N: '#b7ff4a' }[type] || ink)
export function brick(c, { type, hp, max, w, h }, rowInk) {
  const ink = inkOf(type, rowInk)
  if (w < 30) { // les blocs du titre
    glow(c, ink, 4, () => round(c, 0.8, 0.8, w - 1.6, h - 1.6, 2.6, ink)); return
  }
  const x = 1.2, y = 1.2, fw = w - 2.4, fh = h - 2.4, cx = w / 2, cy = h / 2, s = 1.7, steel = type === '#', solid = '1gx?'.includes(type)
  if (steel) slab(c, x, y, fw, fh, s, ink); else glow(c, ink, solid ? 3 : 4, () => slab(c, x, y, fw, fh, s, ink))
  const face = solid ? mix(ink, DARK, 0.04) : mix(ink, DARK, 0.76), mark = solid ? DARK : mix(ink, '#ffffff', 0.35)
  slab(c, x + 1.3, y + 1.3, fw - 2.6, fh - 2.6, s * 0.75, face)
  const armor = () => { c.beginPath(); plate(c, x + 1.4, y + 1.4, fw - 2.8, fh - 2.8, s * 0.8); c.lineWidth = 2.8; c.strokeStyle = STEEL; c.stroke() }
  const cells = () => { for (let i = 0; i < max; i++) { const px = cx + (i - (max - 1) / 2) * 7.5 - 2.5; round(c, px, cy - 2, 5, 4, 2, i < hp ? mark : mix(ink, DARK, 0.52)) } }
  const art = {
    2: cells, 3: cells,
    5: () => { c.beginPath(); plate(c, x + 3.6, y + 3.4, fw - 7.2, fh - 6.8, 1.2); c.lineWidth = 1; c.strokeStyle = ink; c.stroke(); cells() },
    m: () => { cells(); for (const [px, k] of [[8, -1], [w - 8, 1]]) line(c, [[px - k * 1.5, cy - 3], [px + k * 1.5, cy], [px - k * 1.5, cy + 3]], 1.6, mark) },
    '#': () => { slab(c, x + 1.6, y + 1.6, fw - 3.2, fh - 3.2, s * 0.8, '#39455c'); for (let i = 0; i < 3; i++) line(c, [[cx - 9 + i * 7, cy + 3], [cx - 5 + i * 7, cy - 3]], 1.5, '#66769a') },
    B: () => { armor(); sign(c, 'b', cx, cy - 0.8, 0.88, mark) }, N: () => { armor(); sign(c, 'n', cx, cy - 1, 0.88, mark) },
    h: () => { round(c, x, y + fh - 6.5, fw, 6.5, 3, STEEL); round(c, x + 3, y + fh - 5.6, fw - 6, 1.3, 0.6, '#dfe8f5') },
    l: () => { sign(c, 'l', cx, cy, 1, mark); for (const px of [8, w - 8]) line(c, [[px, cy - 3.5], [px, cy + 3.5]], 1.6, mix(ink, DARK, 0.3)) },
    r: () => { sign(c, 'r', cx, cy, 0.95, mark); if (hp < max) for (const k of [-1, 1]) line(c, [[cx + k * 15, 3.5], [cx + k * 12, 8], [cx + k * 14.5, 12], [cx + k * 12, 17]], 1.5, DARK) },
  }
  if (art[type]) art[type](); else if (SIGNS[type]) sign(c, type, cx, cy, type === '?' ? 0.95 : 1, mark)
}

/** Bonus : gélule claire et ronde. Malus : losange étiré, sombre, à liseré rouge. La forme suffit à les distinguer. */
export function capsule(c, kind, good) {
  if (good) { glow(c, '#6fe9ff', 6, () => round(c, -16, -10, 32, 20, 10, LIGHT)); sign(c, kind, 0, 0, 0.9, '#0a2a3a') } else {
    const shape = (q) => [[-21 + q * 1.5, 0], [-13 + q, -10.5 + q], [13 - q, -10.5 + q], [21 - q * 1.5, 0], [13 - q, 10.5 - q], [-13 + q, 10.5 - q]]
    glow(c, RED, 5, () => { poly(c, shape(0), RED); line(c, [...shape(0), shape(0)[0]], 1.5, RED) }); poly(c, shape(1.8), '#1d0712'); sign(c, kind, 0, 0, 0.85, '#ffc2cb')
  }
}

export function foe(c, f, t) {
  if (f.kind === 'bomb') {
    const col = f.armor ? STEEL : AMBER, beat = 0.5 + Math.sin(t * 12) / 2
    disc(c, 0, 0, 10, col); disc(c, 0, 0, 7.8, '#170d08'); disc(c, 0, 0, 2.6 + beat * 1.8, beat > 0.6 ? RED : AMBER)
    if (f.armor) for (let i = 0; i < 3; i++) ring(c, 0, 0, 10.5, 3, LIGHT, i * 2.094 + 0.3, i * 2.094 + 1.1)
  } else { // un drone : coque lisse, visière, trois pattes souples
    const col = f.armor ? '#c3d0e4' : '#b7ff4a'
    for (const s of [-1, 0, 1]) { const q = Math.sin(t * 9 + s * 1.4) * 2.4; c.beginPath(); c.moveTo(s * 6, 3); c.quadraticCurveTo(s * 9 + q, 7, s * 7.5 - q * 0.5, 12); c.lineWidth = 2; c.lineCap = 'round'; c.strokeStyle = col; c.stroke() }
    c.beginPath(); c.arc(0, 0, 10.5, Math.PI, 0); c.quadraticCurveTo(10.5, 5, 5, 5); c.lineTo(-5, 5); c.quadraticCurveTo(-10.5, 5, -10.5, 0); c.closePath(); c.fillStyle = col; c.fill()
    round(c, -7, -3.6, 14, 5, 2.5, '#101426'); disc(c, Math.sin(t * 4) * 4, -1.1, 1.7, RED)
    if (f.armor) ring(c, 0, 0, 13, 1.8, LIGHT, Math.PI * 1.15, Math.PI * 1.85)
  }
}

// ---- Raquettes et balles à gagner. `need` : étoiles, ou exploit (voir FEATS dans progress.js).
/** Une barre de lumière : liseré, cœur sombre, et un motif au milieu */
function beam(c, w, h, col, core = mix(col, DARK, 0.8)) { slab(c, -w / 2, 0, w, h, 2, col); slab(c, -w / 2 + 1.8, 1.8, w - 3.6, h - 3.6, 1.4, core); for (const x of [-w / 2 + 4.5, w / 2 - 7.5]) round(c, x, 4, 3, h - 8, 1.5, col) }
const along = (w, step, edge, fn) => { const n = Math.floor((w - 2 * edge) / step), a = -n * step / 2; for (let i = 0; i < n; i++) fn(a + i * step, i, n) }
export const PADDLES = [
  { id: 'plain', name: ['Rayon', 'Beam'], glow: '#6fe9ff', need: 0, draw: (c, w, h) => { beam(c, w, h, LIGHT, '#0b2c3f'); rect(c, -w / 2 + 11, 5, w - 22, 4, '#6fe9ff') } },
  { id: 'pencil', name: ['Laser', 'Laser'], glow: RED, need: 8, draw: (c, w, h) => { beam(c, w, h, RED); rect(c, -w / 2 + 11, 6, w - 22, 2, '#fff'); rect(c, -w / 2 + 11, 5, w - 22, 1, RED); rect(c, -w / 2 + 11, 8, w - 22, 1, RED) } },
  { id: 'bread', name: ['Baguette cosmique', 'Space baguette'], glow: '#ffb052', need: 20, draw: (c, w, h) => { slab(c, -w / 2, 0, w, h, 2.6, '#ffb052'); slab(c, -w / 2 + 2, 2, w - 4, h - 4, 2, '#c4701f'); along(w, 13, 6, (x) => { line(c, [[x + 4, 9], [x + 9, 5]], 2.4, '#ffe6b8') }) } },
  { id: 'piano', name: ['Synthé', 'Synth'], glow: '#c79bff', need: 35, draw: (c, w, h) => { slab(c, -w / 2, 0, w, h, 2, '#c79bff'); along(w, 7, 3, (x, i) => { rect(c, x + 0.6, 2, 5.8, h - 4, LIGHT); if (i % 7 !== 2 && i % 7 !== 6) rect(c, x + 5, 2, 3.4, 5.4, '#1b0b33') }) } },
  { id: 'skate', name: ['Aéroskate', 'Hoverboard'], glow: '#ff5fc4', need: 55, draw: (c, w, h) => { slab(c, -w / 2, 1, w, 7, 1.8, '#ff5fc4'); rect(c, -w / 2 + 5, 3, w - 10, 2, '#fff'); for (const x of [-w / 2 + 10, w / 2 - 20]) { rect(c, x, 9.5, 10, 2, '#6fe9ff'); rect(c, x + 2, 12.5, 6, 1.5, '#2f9fc0') } } },
  { id: 'rule', name: ['Égaliseur', 'Equaliser'], glow: '#5dffb0', need: 80, draw: (c, w, h) => { beam(c, w, h, '#5dffb0'); along(w, 5, 11, (x, i) => { const k = [2, 4, 7, 5, 8, 3, 6][i % 7]; rect(c, x + 0.7, h - 3 - k, 3.6, k, k > 6 ? RED : k > 4 ? AMBER : '#5dffb0') }) } },
  { id: 'worm', name: ['Serpent', 'Snake'], glow: '#b7ff4a', need: 'downed', draw: (c, w, h) => { along(w, 9, 0, (x, i, n) => { round(c, x + 0.4, i % 2 ? 1 : 3, 8.4, 10, 4, i === n - 1 ? LIGHT : i % 2 ? '#b7ff4a' : '#6fbf2a') }); disc(c, w / 2 - 4.5, 6, 1.7, RED) } },
  { id: 'tape', name: ['Cassette', 'Cassette'], glow: '#ff8a5c', need: 115, draw: (c, w, h) => { beam(c, w, h, '#ff8a5c'); slab(c, -w / 2 + 11, 3.6, w - 22, 6.8, 1.2, '#ffd9c4'); for (const x of [-w / 5, w / 5]) { rect(c, x - 3, 4.4, 6, 5, '#2b0f05'); rect(c, x - 1, 6, 2, 2, '#ffd9c4') } } },
  { id: 'train', name: ['Monorail', 'Monorail'], glow: '#7d9bff', need: 160, draw: (c, w, h) => { slab(c, -w / 2, 0, w, h - 2, 2.4, '#7d9bff'); slab(c, -w / 2 + 1.8, 1.8, w - 3.6, h - 5.6, 1.8, '#101a4a'); along(w, 8, 6, (x) => rect(c, x + 1, 3.6, 6, 3.4, '#ffe27a')); rect(c, -w / 2, h - 1.4, w, 1.4, '#6fe9ff') } },
  { id: 'jaw', name: ['Mâchoire', 'Jaws'], glow: '#5dff7a', need: 'level50', draw: (c, w, h) => { slab(c, -w / 2, 2, w, h - 2, 2, '#5dff7a'); slab(c, -w / 2 + 1.8, 4, w - 3.6, h - 6, 1.4, '#06301a'); along(w, 8, 3, (x) => { poly(c, [[x + 1, 2.4], [x + 4, -4], [x + 7, 2.4]], LIGHT) }); rect(c, w / 2 - 12, 6, 4, 4, RED) } },
  { id: 'candy', name: ['Zone interdite', 'Keep out'], glow: AMBER, need: 215, draw: (c, w, h) => { slab(c, -w / 2, 0, w, h, 2, AMBER); along(w, 12, 4, (x) => { poly(c, [[x + 5, 2], [x + 10.5, 2], [x + 5.5, h - 2], [x, h - 2]], '#1a0f02') }) } },
  { id: 'gold', name: ['Circuit d’or', 'Gold circuit'], glow: '#ffd75a', need: 'level100', draw: (c, w, h) => { slab(c, -w / 2, 0, w, h, 2, '#ffd75a'); slab(c, -w / 2 + 1.8, 1.8, w - 3.6, h - 3.6, 1.4, '#4a2f04'); along(w, 14, 5, (x, i) => { const a = i % 2 ? 4 : 8.4; rect(c, x, a, 14, 1.4, '#ffd75a'); rect(c, x + 13, 4, 1.4, 5.8, '#ffd75a'); rect(c, x + 5, a - 1.2, 3.8, 3.8, '#fff6cf') }) } },
]
const orb = (c, col, core = mix(col, DARK, 0.8)) => { disc(c, 0, 0, 10, col); disc(c, 0, 0, 7.8, core) }
/** Dessinées avec un rayon de 10, centrées sur 0,0 */
export const BALLS = [
  { id: 'plain', name: ['Photon', 'Photon'], glow: '#6fe9ff', need: 0, draw: (c) => { disc(c, 0, 0, 10, '#bff4ff'); disc(c, 0, 0, 7.4, '#ffffff') } },
  { id: 'orange', name: ['Réacteur', 'Reactor'], glow: '#ff9a3c', need: 5, draw: (c) => { orb(c, '#ff9a3c'); for (let i = 0; i < 6; i++) ring(c, 0, 0, 5, 3, '#ffd3a1', i * 1.047 + 0.2, i * 1.047 + 0.85); disc(c, 0, 0, 1.8, '#fff') } },
  { id: 'hoop', name: ['Orbite', 'Orbit'], glow: '#c79bff', need: 14, draw: (c) => { orb(c, '#c79bff'); disc(c, 0, 0, 3.4, '#fff'); disc(c, 5.4, 0, 2, '#ff5fc4'); disc(c, -5.4, 0, 2, '#6fe9ff') } },
  { id: 'eight', name: ['La huit', 'Eight ball'], glow: '#5dffb0', need: 28, draw: (c) => { orb(c, '#5dffb0'); ring(c, 0, -2.6, 2.1, 1.8, '#eafff4'); ring(c, 0, 2.4, 2.6, 1.8, '#eafff4') } },
  { id: 'cookie', name: ['Octet', 'Byte'], glow: AMBER, need: 45, draw: (c) => { slab(c, -9, -9, 18, 18, 2.6, AMBER); slab(c, -6.8, -6.8, 13.6, 13.6, 2, '#2e1c02'); rect(c, -4, -4, 3.4, 3.4, '#ffe6b8'); rect(c, 0.8, 0.8, 3.4, 3.4, '#ffe6b8') } },
  { id: 'melon', name: ['Pastèque', 'Watermelon'], glow: '#ff5b6e', need: 'multi', draw: (c) => { disc(c, 0, 0, 10, '#35d07a'); disc(c, 0, 0, 8, '#e3ffd9'); disc(c, 0, 0, 6.8, '#ff5b6e'); for (const [x, y] of [[-3.5, -2.5], [2, -4], [3, 1.6], [-1.4, 3]]) rect(c, x - 0.9, y - 0.9, 1.9, 1.9, DARK) } },
  { id: 'boule', name: ['Disque', 'Disc'], glow: '#ffffff', need: 68, draw: (c) => { disc(c, 0, 0, 10, '#eef8ff'); disc(c, 0, 0, 7.6, '#1a2338'); ring(c, 0, 0, 5, 2, '#6fe9ff', 0.5, 5.8); disc(c, 0, 0, 1.6, '#eef8ff') } },
  { id: 'moon', name: ['Lune', 'Moon'], glow: '#d9d4ff', need: 95, draw: (c) => { disc(c, 0, 0, 10, '#e8e4ff'); for (const [x, y, s] of [[-6, -4, 4.6], [2, -2, 3.4], [-2, 3, 4], [3, -7, 2.4]]) disc(c, x + s / 2, y + s / 2, s / 2, '#a9a2d6') } },
  { id: 'eye', name: ['Sentinelle', 'Sentinel'], glow: RED, need: 'combo', draw: (c) => { orb(c, '#c3d0e4', '#14060d'); disc(c, 0, 0, 5, RED); disc(c, 0, 0, 2.4, '#ffd0d8') } },
  { id: 'disco', name: ['Mosaïque', 'Mosaic'], glow: '#ff5fc4', need: 135, draw: (c) => { c.save(); c.beginPath(); c.arc(0, 0, 10, 0, 7); c.clip(); rect(c, -10, -10, 20, 20, DARK); const p = ['#6fe9ff', '#ff5fc4', '#ffe27a', '#fff', '#c79bff']; for (let x = -10, i = 0; x < 10; x += 4) for (let y = -10; y < 10; y += 4, i++) rect(c, x, y, 3.4, 3.4, p[(i * 7) % 5]); c.restore() } },
  { id: 'planet', name: ['Géante gazeuse', 'Gas giant'], glow: '#ff8a5c', need: 190, draw: (c) => { disc(c, 0, 0, 8, '#ff8a5c'); rect(c, -7.4, -2.6, 14.8, 2, '#a83c2a'); rect(c, -7, 2, 14, 1.6, '#ffc7a6'); c.save(); c.rotate(-0.4); c.scale(1, 0.3); ring(c, 0, 0, 11.4, 2.4, '#ffe6b8'); c.restore() } },
  { id: 'gold', name: ['Supernova', 'Supernova'], glow: '#ffd75a', need: 'world10', draw: (c) => { for (let i = 0; i < 4; i++) { c.save(); c.rotate(i * Math.PI / 4); rect(c, -11, -1.7, 22, 3.4, '#ffd75a'); c.restore() } disc(c, 0, 0, 7.4, '#ffd75a'); disc(c, 0, 0, 5, '#fffbe6') } },
]
