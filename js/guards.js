// Les gardiens : un par monde, au bout des niveaux 10, 20… 100. Ils arrivent quand le mur est vidé.
// Tout coup porte ; au cœur, il compte triple. Aucune attaque ne coûte directement une balle.
import { GUARDS } from './catalog.js'

export const GW = 80, GH = 25 // demi-largeur et demi-hauteur
const HOME = 88, ROW = 6 // hauteur de croisière ; rangée où il pose ses briques
const near = (v, a, b) => Math.max(a, Math.min(b, v))

export function enter(g) {
  const w = g.level / 10 - 1, hp = 12 + w * 3
  for (const k of g.bricks) g.emit('dust', { b: k }) // il ne reste que de l'acier
  g.bricks = []; g.idle = 0; g.sunk = g.drops.at(-1) // le mur a pu être vidé en pleine descente
  g.boss = { w, hp, max: hp, x: g.W / 2, y: -40, core: 0, t: 0, phase: 0, next: 2, turn: 0, cool: 0, flash: 0, ghost: false, shut: false, keys: 3, gifts: 3 }
  g.emit('guard', { w })
}

/** Pose des briques sous lui, ou au hasard, sans jamais encombrer le terrain */
function lay(g, type, n, { life = 0, anywhere = false } = {}) {
  const { BW, BH, TOP } = g.size, B = g.boss
  for (const row of [ROW, ROW + 1]) {
    const y = TOP + row * BH, cols = [...Array(11)].map((_, c) => [c, anywhere ? g.rng() : Math.abs((c + 0.5) * BW - B.x)]).sort((a, b) => a[1] - b[1]).map(([c]) => c)
    for (const c of cols) {
      if (!n || g.bricks.length >= 12) return
      const x = c * BW; if (g.bricks.some((k) => k.row === row && Math.abs(k.x - x) < BW)) continue
      const b = g.dress({ x, y, w: BW, h: BH, row, col: c }, type); if (life) b.life = life
      g.bricks.push(b); g.emit('laid', { b }); n--
    }
  }
}
const bomb = (g, dx = 0, armor = false) => g.foes.push({ kind: 'bomb', armor, x: near(g.boss.x + dx, 12, g.W - 12), y: g.boss.y + 26, t: 0, vx: 0, vy: 50 })
const hornet = (g) => { const B = g.boss; if (g.foes.length < 3) g.foes.push({ kind: 'hornet', armor: false, x: B.x, y: B.y + 24, x0: near(B.x, 70, g.W - 70), y0: B.y + 24, t: 0, dir: g.rng() < 0.5 ? -1 : 1 }) }
const ACTS = [
  (g) => lay(g, '1', 3), (g) => bomb(g), (g) => lay(g, '#', 3, { life: 5 }), hornet, (g) => lay(g, 'm', 1), (g) => lay(g, 'f', 2),
  (g) => { for (const i of [-1, 0, 1]) bomb(g, i * 48, !i) }, (g) => lay(g, 'h', 3, { life: 6 }), (g) => bomb(g),
  (g) => [() => bomb(g, 0, true), () => lay(g, '#', 3, { life: 5 }), () => hornet(g), () => lay(g, 'm', 1)][g.boss.turn % 4](),
]

export function moveGuard(g, dt, waiting) {
  const B = g.boss, { w } = B, rage = 1 - B.hp / B.max
  if (B.cool > 0) B.cool -= dt; if (B.flash > 0) B.flash -= dt
  B.t += dt
  if (B.y < HOME && B.t < 1) { B.y = -40 + (HOME + 40) * (1 - (1 - B.t) ** 3); return }
  B.phase += dt * (0.7 + w * 0.04) * (1 + rage * 0.6)
  B.x = g.W / 2 + Math.sin(B.phase) * (g.W / 2 - GW - 26)
  B.y = HOME + (w === 4 ? Math.sin(B.phase * 2) * 32 : 0) // un huit, comme le grand huit
  B.core = w ? Math.sin(B.t * 1.2) * GW * 0.55 : 0
  B.ghost = w === 5 && B.t % 5 > 3.4
  B.shut = (w === 7 || (w === 9 && rage > 0.5)) && B.t % 5.5 > 3.4
  if (w === 8 && B.hp <= B.max * B.keys / 3 && B.keys > 0 && !g.locked) { B.keys--; lay(g, 'k', 2, { anywhere: true }) }
  if (!waiting && (B.next -= dt) <= 0) { B.next = GUARDS[w].every * (1 - rage * 0.3); ACTS[w](g); B.turn++; g.emit('act', { x: B.x, y: B.y }) }
}

/** Un coup reçu en x. `below` : par en dessous. */
export function harm(g, n, x, y, below) {
  const B = g.boss
  if (g.locked || (B.shut && below)) { g.emit('clank', { x, y }); return }
  if (B.cool > 0) return
  const heart = Math.abs(x - B.x - B.core) < 19
  if (heart) n *= 3
  B.hp -= n; B.cool = 0.15; B.flash = 0.08; g.idle = 0; g.score += 20 * n
  g.emit('strike', { x, y, heart })
  if (B.hp <= 0) {
    for (const k of g.bricks) g.emit('dust', { b: k })
    g.bricks = []; g.foes = []; g.boss = null; g.score += 500; g.emit('slain', { x: B.x, y: B.y })
  } else if (B.hp <= B.max * B.gifts / 4) { B.gifts--; g.drop(B.x, B.y + 30, g.pick(true)) } // un bonus à chaque quart
}

/** La balle rebondit sur la face la moins enfoncée */
export function bounce(g, b, r) {
  const B = g.boss
  if (B.ghost) return
  const dx = b.x - near(b.x, B.x - GW, B.x + GW), dy = b.y - near(b.y, B.y - GH, B.y + GH)
  if (dx * dx + dy * dy >= r * r) return
  const [f] = [
    { ny: 1, d: B.y + GH + r - b.y }, { ny: -1, d: b.y + r - B.y + GH }, { nx: 1, d: B.x + GW + r - b.x }, { nx: -1, d: b.x + r - B.x + GW },
  ].sort((p, q) => p.d - q.d)
  if (f.nx) { b.x += f.nx * f.d; b.vx = f.nx * Math.abs(b.vx) } else { b.y += f.ny * f.d; b.vy = f.ny * Math.abs(b.vy) }
  b.bored = 0
  if (g.fx.power === 'foam' && (b.dull = !b.dull)) return g.emit('foam', { x: b.x, y: b.y })
  harm(g, g.fx.size > 0 || g.fx.power === 'fire' || g.fx.power === 'zap' ? 2 : 1, b.x, b.y, f.ny === 1)
}
