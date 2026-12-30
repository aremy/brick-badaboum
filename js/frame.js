// Le décor : une image fixe sous le jeu. Un tracé fin par monde, un liseré, et autour, quelques colonnes de chiffres.
import { mix } from './draw.js'
export const SIDE = 8, TOP_BAR = 56, FOOT = 6 // marges, en unités de jeu

const TAU = Math.PI * 2
/** Un tracé par monde, en traits d'un pixel */
const ART = {
  grid: (l, w, h) => { for (let x = 44; x < w; x += 44) l([x, 0], [x, h]); for (let y = 40; y < h; y += 44) l([0, y], [w, y]) },
  rays: (l, w, h) => { for (let i = -14; i <= 14; i++) l([w / 2 + i * 9, 250], [w / 2 + i * 90, h]); for (let i = 0, y = 250; y < h; i++, y += 6 + i * 5) l([0, y], [w, y]) },
  circuit: (l, w, h, o) => { for (let i = 0; i < 10; i++) { const x = 22 + i * 44, y = 90 + (i * 197) % 380, s = i % 2 ? 22 : -22; l([x, 0], [x, y], [x + s, y + 22], [x + s, h - (i * 83) % 150]); o(x + s, h - (i * 83) % 150, 3) } },
  crew: (l, w, h) => { for (let i = -h; i < w; i += 44) l([i, h], [i + h, 0]) },
  scope: (l, w, h, o) => { for (let r = 40; r < 560; r += 40) o(w / 2, h, r); for (let i = 1; i < 8; i++) l([w / 2, h], [w / 2 - Math.cos(i * Math.PI / 8) * 700, h - Math.sin(i * Math.PI / 8) * 700]) },
  moon: (l, w, h, o) => { for (let r = 60; r < 420; r += 30) o(w * 0.74, h * 0.66, r * r / 260) },
  city: (l, w, h) => { let y = 420; const p = [[0, h]]; for (let i = 0; i < 12; i++) { y = 330 + (i * 137) % 200; p.push([i * 40, y], [i * 40 + 40, y]) } l(...p); for (let j = 0; j < 9; j++) l([0, 560 + j * j * 2], [w, 560 + j * j * 2]) },
  hex: (l, w, h) => { const q = 44, d = q * Math.sqrt(3); for (let j = 0; j * q * 1.5 < h + q; j++) for (let i = 0; i * d < w + d; i++) { const x = i * d + (j % 2 ? d / 2 : 0), y = j * q * 1.5; l([x, y + q], [x, y + q / 2 + q / 2], [x - d / 2, y + q / 2], [x - d / 2, y - q / 2], [x, y - q], [x + d / 2, y - q / 2]) } },
  discs: (l, w, h, o) => { for (const [x, y, n] of [[110, 200, 5], [330, 430, 7], [90, 560, 3]]) for (let i = 1; i <= n; i++) o(x, y, i * 20) },
  tunnel: (l, w, h) => { for (let i = 0; i < 9; i++) { const z = 0.78 ** i, x = w / 2 * z, y = h / 2 * z; l([w / 2 - x, h / 2 - y], [w / 2 + x, h / 2 - y], [w / 2 + x, h / 2 + y], [w / 2 - x, h / 2 + y], [w / 2 - x, h / 2 - y]) } l([0, 0], [w, h]); l([w, 0], [0, h]) },
}

export function paintFrame(canvas, world, { u, x, y, w, h, r }) {
  const k = u * r; canvas.width = Math.round(innerWidth * r); canvas.height = Math.round(innerHeight * r)
  const c = canvas.getContext('2d'), { shade, bg, tone, inks } = world, fx = x / u, fy = y / u
  c.fillStyle = shade; c.fillRect(0, 0, canvas.width, canvas.height); c.setTransform(k, 0, 0, k, x * r, y * r) // l'origine est le coin du terrain
  c.fillStyle = tone; c.font = '600 11px "Saira", sans-serif'; c.textAlign = 'center'
  for (let i = 0; i * 26 < fx - 30; i++) for (const s of [-24 - i * 26, w + 24 + i * 26]) { const n = Math.abs(Math.sin(s * 7.3)) * 43; for (let j = 0; j < 9 + n % 18; j++) { c.globalAlpha = 0.1 + 0.5 * j / 27; c.fillText('0147+=<>'[(s * s + j * 7 + (n | 0)) % 8 | 0] || '0', s, n * 13 % (h - 120) - 20 + j * 15) } }
  c.globalAlpha = 1; c.fillStyle = bg; c.fillRect(0, 0, w, h)
  c.save(); c.beginPath(); c.rect(0, 0, w, h); c.clip(); c.strokeStyle = mix(bg, tone, 0.42); c.lineWidth = 1
  ART[world.art]((...p) => { c.beginPath(); for (const [a, b] of p) c.lineTo(a, b); c.stroke() }, w, h, (a, b, q) => { c.beginPath(); c.arc(a, b, q, 0, TAU); c.stroke() }); c.restore()
  c.fillStyle = mix(inks[0], bg, 0.35); c.fillRect(-1.5, -1.5, w + 3, 1.5); c.fillRect(-1.5, 0, 1.5, h); c.fillRect(w, 0, 1.5, h)
  c.setTransform(1, 0, 0, 1, 0, 0)
}
