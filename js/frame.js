// Le meuble autour du terrain : papier peint en plaques, tubes de métal, poutre des compteurs. Peint une fois par monde et par taille.
import { mix, LIGHT } from './draw.js'
export const SIDE = 10, TOP_BAR = 56, FOOT = 4 // épaisseurs, en unités de jeu

export function paintFrame(canvas, world, { u, x, y, w, h }) {
  const r = Math.min(3, devicePixelRatio || 1), k = u * r
  canvas.width = Math.round(innerWidth * r); canvas.height = Math.round(innerHeight * r)
  const c = canvas.getContext('2d'), CW = canvas.width / k, CH = canvas.height / k, fx = x / u, fy = y / u
  c.scale(k, k)
  const { tone, shade } = world, metal = mix(tone, '#8f9bab', 0.55), hi = mix(metal, LIGHT, 0.6), lo = mix(metal, '#05070a', 0.75)
  const fill = (col, ...a) => { c.fillStyle = col; c.fillRect(...a) }
  const lin = (x0, y0, x1, y1, stops) => { const g = c.createLinearGradient(x0, y0, x1, y1); stops.forEach(([p, col]) => g.addColorStop(p, col)); return g }
  const bolt = (bx, by, q = 2.6) => { c.beginPath(); c.arc(bx + 0.6, by + 0.8, q, 0, 7); c.fillStyle = '#0009'; c.fill(); const g = c.createRadialGradient(bx - q * 0.4, by - q * 0.4, 0.2, bx, by, q); g.addColorStop(0, hi); g.addColorStop(1, mix(metal, lo, 0.6)); c.beginPath(); c.arc(bx, by, q, 0, 7); c.fillStyle = g; c.fill() }
  // Papier peint
  const p = 64, base = mix(shade, tone, 0.14)
  for (let j = 0; j * p < CH; j++) for (let i = -1; i * p < CW + p; i++) {
    const px = i * p + (fx % p), py = j * p
    fill(lin(px, py, px + p, py + p, [[0, mix(base, tone, 0.16)], [1, base]]), px, py, p, p)
    fill(mix(base, tone, 0.42), px, py, p, 1.4); fill(mix(base, tone, 0.3), px, py, 1.4, p); fill(shade, px, py + p - 1.6, p, 1.6); fill(shade, px + p - 1.6, py, 1.6, p)
    c.globalAlpha = 0.5; bolt(px + 7, py + 7, 1.8); bolt(px + p - 7, py + p - 7, 1.8); c.globalAlpha = 1
  }
  const v = c.createRadialGradient(CW / 2, CH / 2, CH * 0.3, CW / 2, CH / 2, Math.max(CW, CH) * 0.7); v.addColorStop(0, '#0000'); v.addColorStop(1, '#000b'); fill(v, 0, 0, CW, CH)
  // Ombre du meuble, puis tubes et poutre
  const left = fx - SIDE, right = fx + w, top = fy - TOP_BAR
  c.save(); c.shadowColor = '#000c'; c.shadowBlur = 24 * k; fill(lo, left, top, w + 2 * SIDE, CH); c.restore()
  const tube = [[0, lo], [0.12, metal], [0.32, hi], [0.55, metal], [0.85, lo], [1, '#05070a']]
  for (const tx of [left, right]) {
    fill(lin(tx, 0, tx + SIDE, 0, tube), tx, fy - 4, SIDE, CH)
    for (let ty = fy + 60; ty < CH; ty += 130) { fill(lin(tx, 0, tx + SIDE, 0, tube.map(([a, col]) => [a, mix(col, '#c98f3c', 0.45)])), tx - 0.5, ty, SIDE + 1, 13); fill('#0008', tx, ty + 13, SIDE, 1.5); fill('#fff5', tx, ty, SIDE, 1) }
  }
  fill(lin(0, top, 0, fy, [[0, hi], [0.05, metal], [0.5, mix(metal, lo, 0.35)], [0.93, mix(metal, lo, 0.7)], [1, '#05070a']]), left, top, w + 2 * SIDE, TOP_BAR)
  for (const bx of [left + 6, right + SIDE - 6]) for (const by of [top + 7, fy - 8]) bolt(bx, by)
  // Sous le terrain, un socle ; s'il est haut (téléphone tenu droit), une grille striée où poser le pouce
  const foot = fy + h, deep = CH - foot
  if (deep > 0) {
    fill(lin(0, foot, 0, foot + Math.max(40, deep), [[0, hi], [0.02, metal], [0.3, mix(metal, lo, 0.45)], [1, mix(metal, lo, 0.85)]]), left, foot, w + 2 * SIDE, deep)
    if (deep > 70) {
      const gx = left + 34, gw = w + 2 * SIDE - 68, gy = foot + 20, gh = deep - 40
      fill('#05080c', gx - 2, gy - 2, gw + 4, gh + 4); fill('#fff3', gx - 2, gy + gh + 2, gw + 5, 1.2); fill('#fff3', gx + gw + 2, gy - 2, 1.2, gh + 4)
      const n = Math.floor(gh / 14), q = gh / n
      for (let i = 0; i < n; i++) fill(lin(0, gy + i * q, 0, gy + (i + 1) * q, [[0, mix(metal, lo, 0.3)], [0.16, mix(metal, lo, 0.6)], [0.66, mix(metal, lo, 0.92)], [0.7, '#05080c'], [1, '#05080c']]), gx, gy + i * q, gw, q)
      for (const bx of [left + 17, right + SIDE - 17]) for (const by of [foot + 24, CH - 24]) bolt(bx, by, 4.5)
    }
  }
}
