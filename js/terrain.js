// Le sol en cubes, vu d'en haut : chaque case a une hauteur, un dessus éclairé et une face avant dans l'ombre.
import { mix } from './draw.js'
export const CELL = 20
export const chance = (i, j) => { const n = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return n - Math.floor(n) }
const far = (i, j, x, y) => Math.hypot(i - x, j - y)
/** Hauteur de 0 à 1, un relief par monde */
const RELIEF = {
  grid: (i, j) => (i % 5 === 0 || j % 5 === 0 ? 0.1 : 0.6),
  rays: (i, j) => Math.abs(((i + j) % 10 + 10) % 10 - 5) / 5,
  circuit: (i, j) => (chance(i >> 2, j) > 0.55 ? 0.75 : 0.2),
  crew: (i, j) => 0.5 + 0.5 * Math.sin(i * 0.9) * Math.cos(j * 0.7),
  scope: (i, j) => 0.5 + 0.5 * Math.cos(far(i, j, 11, 20) * 1.1),
  moon: (i, j) => Math.min(1, ...[[5, 8, 4], [17, 14, 5], [7, 24, 5], [19, 28, 3]].map(([x, y, r]) => Math.abs(far(i, j, x, y) - r) < 0.8 ? 1 : far(i, j, x, y) < r ? 0.05 : 0.5)),
  city: (i, j) => (i % 4 === 0 || j % 5 === 0 ? 0.05 : 0.3 + 0.7 * chance(i / 4 | 0, j / 5 | 0)),
  hex: (i, j) => (((i + (j >> 1) * 2) % 4 + 4) % 4 === 0 ? 0.1 : 0.7),
  discs: (i, j) => 0.5 + 0.5 * Math.cos(Math.min(far(i, j, 4, 9), far(i, j, 18, 17), far(i, j, 6, 27)) * 1.5),
  tunnel: (i, j) => (Math.max(Math.abs(i - 11), Math.abs(j - 16) * 0.75) % 4) / 4,
}
export function terrain(c, world, { x, y, w, h, rise = 8, lift = () => 0, lamps = 0.985 }) {
  const { bg, tone, shade, art } = world, relief = RELIEF[art], i0 = Math.floor(x / CELL), j0 = Math.floor(y / CELL)
  for (let j = j0; j * CELL < y + h + 40; j++) for (let i = i0; i * CELL < x + w; i++) {
    const n = relief(i, j) * 0.8 + chance(i, j) * 0.2, up = n * rise + lift(i, j), px = i * CELL, py = j * CELL - up, top = mix(mix(shade, bg, 0.7), tone, 0.06 + n * 0.5)
    c.fillStyle = mix(top, '#000000', 0.62); c.fillRect(px, py + CELL - 1, CELL, up + 3)
    c.fillStyle = top; c.fillRect(px, py, CELL - 0.8, CELL - 0.8)
    c.fillStyle = mix(mix(top, tone, 0.6), '#ffffff', 0.05); c.fillRect(px, py, CELL - 0.8, 0.9)
    if (chance(j, i) > lamps) { c.fillStyle = mix(world.inks[0], tone, 0.35); c.fillRect(px + 7, py + 8.4, 6, 2) }
  }
}
