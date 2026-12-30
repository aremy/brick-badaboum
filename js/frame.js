// Autour du terrain : le même sol en cubes, qui monte en falaise vers les bords de l'écran. Peint une fois par monde et par taille.
import { mix } from './draw.js'
import { terrain, chance } from './terrain.js'
export const SIDE = 10, TOP_BAR = 56, FOOT = 4 // épaisseurs, en unités de jeu

export function paintFrame(canvas, world, { u, x, y, w, h }) {
  const r = Math.min(3, devicePixelRatio || 1), k = u * r
  canvas.width = Math.round(innerWidth * r); canvas.height = Math.round(innerHeight * r)
  const c = canvas.getContext('2d'), CW = canvas.width / k, CH = canvas.height / k, fx = x / u, fy = y / u
  c.setTransform(k, 0, 0, k, fx * k, fy * k) // l'origine est le coin du terrain
  c.fillStyle = world.shade; c.fillRect(-fx, -fy, CW, CH)
  const out = (i) => Math.max(0, -i * 20 - 20, i * 20 - w) / 20
  terrain(c, world, { x: -fx, y: -fy, w: CW, h: CH + 60, rise: 8, lift: (i, j) => (out(i) ? 4 + Math.min(40, out(i) * 4) * (0.4 + chance(i, j)) : 0), lamps: 0.97 })
  const dim = (x0, y0, x1, y1, a, b, ...box) => { const g = c.createLinearGradient(x0, y0, x1, y1); g.addColorStop(0, world.shade + a); g.addColorStop(1, world.shade + b); c.fillStyle = g; c.fillRect(...box) }
  dim(0, 0, -Math.max(90, fx), 0, 'b0', '40', -fx, -fy, fx, CH); dim(w, 0, w + Math.max(90, fx), 0, 'b0', '40', w, -fy, fx + 1, CH)
  dim(0, -fy, 0, 0, 'f2', 'd0', -SIDE, -fy, w + 2 * SIDE, fy)
  if (CH - fy - h > 0) dim(0, h, 0, CH - fy, '90', '30', -SIDE, h, w + 2 * SIDE, CH)
  // Murs : des blocs francs, un liseré de couleur du côté du jeu
  const wall = mix(world.tone, '#0b0e14', 0.45), edge = mix(world.inks[0], world.tone, 0.25)
  for (const [bx, s] of [[-SIDE, 1], [w, 0]]) for (let by = 0, n = 0; by < h; by += 40, n++) {
    c.fillStyle = mix(wall, '#000000', 0.5); c.fillRect(bx, by, SIDE, 40)
    c.fillStyle = n % 2 ? wall : mix(wall, world.tone, 0.3); c.fillRect(bx, by, SIDE, 34); c.fillStyle = mix(wall, '#ffffff', 0.25); c.fillRect(bx, by, SIDE, 1)
    c.fillStyle = edge; c.fillRect(bx + (s ? SIDE - 1.6 : 0), by, 1.6, 40)
  }
  c.fillStyle = mix(wall, '#000000', 0.3); c.fillRect(-SIDE, -8, w + 2 * SIDE, 8); c.fillStyle = mix(wall, '#ffffff', 0.25); c.fillRect(-SIDE, -8, w + 2 * SIDE, 1); c.fillStyle = edge; c.fillRect(-1.6, -1.6, w + 3.2, 1.6)
  c.setTransform(1, 0, 0, 1, 0, 0)
}
