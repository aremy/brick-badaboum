// Affichage d'une partie sur le canvas : décor, briques, lumières, effets.
import { W, H, PADDLE_Y, PADDLE_H, NET_Y } from './engine.js'
import { CAPS, BALL_TIME } from './catalog.js'
import { brick, capsule, foe, plate, slab, glow, pixels, mix, inkOf, PAD, PADDLES, BALLS, LIGHT, DARK, RED, AMBER } from './draw.js'

const calm = matchMedia('(prefers-reduced-motion: reduce)')
const TAU = Math.PI * 2

export class View {
  constructor(canvas) {
    this.canvas = canvas; this.c = canvas.getContext('2d')
    this.sprites = new Map(); this.bits = []; this.waves = []; this.bolts = []; this.words = []; this.trails = new Map()
    this.shake = 0; this.t = 0; this.scale = 1; this.paddle = PADDLES[0]; this.ball = BALLS[0]; this.shaking = true
  }
  resize(px) {
    this.scale = px * Math.min(3, devicePixelRatio || 1)
    this.canvas.width = Math.round(W * this.scale); this.canvas.height = Math.round(H * this.scale)
    this.sprites.clear(); this.backdrop = null
  }
  theme(world) { this.world = world; this.sprites.clear(); this.backdrop = null }
  clear() { this.bits = []; this.waves = []; this.bolts = []; this.words = []; this.trails.clear(); this.shake = 0 }

  /** Décor en lignes de lumière : un motif par monde, dessiné une seule fois. */
  paintBackdrop() {
    const o = document.createElement('canvas'); o.width = this.canvas.width; o.height = this.canvas.height
    const c = o.getContext('2d'), { bg, tone, art, shade } = this.world
    c.scale(this.scale, this.scale)
    c.fillStyle = bg; c.fillRect(0, 0, W, H); c.strokeStyle = c.fillStyle = tone; c.lineWidth = 1.2
    const rnd = (i) => { const v = Math.sin(i * 127.1) * 43758.5; return v - Math.floor(v) }
    const path = (pts) => { c.beginPath(); pts.forEach(([x, y]) => c.lineTo(x, y)); c.stroke() }
    const stars = (n) => { for (let i = 0; i < n; i++) { const s = 1 + Math.floor(rnd(i) * 3); c.globalAlpha = 0.4 + rnd(i + 50) * 0.6; c.fillRect(rnd(i + 9) * W, rnd(i + 99) * H, s, s) } c.globalAlpha = 1 }
    /** Sol en perspective, à partir de l'horizon y */
    const floor = (y) => { path([[0, y], [W, y]]); for (let i = 1; i < 14; i++) { const k = y + (H - y) * (i / 13) ** 2.1; path([[0, k], [W, k]]) } for (let i = -14; i <= 14; i++) path([[W / 2 + i * 14, y], [W / 2 + i * 92, H]]) }
    const arts = {
      grid: () => { stars(46); floor(H * 0.62) },
      rays: () => { for (let i = 0; i < 40; i++) { const a = i * TAU / 40; path([[W / 2 + Math.cos(a) * 70, 400 + Math.sin(a) * 70], [W / 2 + Math.cos(a) * 900, 400 + Math.sin(a) * 900]]) } for (const q of [70, 130, 215, 330, 480]) { c.beginPath(); plate(c, W / 2 - q, 400 - q, 2 * q, 2 * q, q * 0.29); c.stroke() } },
      circuit: () => { c.lineWidth = 2; for (let i = 0; i < 17; i++) { let x = Math.round(rnd(i) * 22) * 20, y = Math.round(rnd(i + 30) * 32) * 20; const pts = [[x, y]]; for (let k = 0; k < 4; k++) { const d = (2 + Math.floor(rnd(i * 7 + k) * 5)) * 20 * (rnd(i * 3 + k) > 0.5 ? 1 : -1); if (k % 2) x += d; else y += d; pts.push([x, y]) } path(pts); c.fillRect(pts[0][0] - 4, pts[0][1] - 4, 8, 8); c.strokeRect(x - 5, y - 5, 10, 10) } },
      crew: () => { c.globalAlpha = 0.55; pixels(c, '....###..../..#######../.#########./###.....###/###.....###/###########/..#.#.#.#../.#..#.#..#./#...#.#...#', W / 2, 372, 30, tone); c.globalAlpha = 1; stars(30) },
      scope: () => { c.globalAlpha = 0.45; for (let x = 0; x <= W; x += 44) path([[x, 0], [x, H]]); for (let y = 0; y <= H; y += 40) path([[0, y], [W, y]]); c.globalAlpha = 1; c.lineWidth = 3; for (const [y, a, f] of [[330, 60, 1.5], [420, 84, 1], [530, 44, 2.5]]) { const pts = []; for (let x = 0; x <= W; x += 8) { const v = y + Math.round(Math.sin(x / W * TAU * f + y) * a / 8) * 8; if (pts.length) pts.push([x, pts.at(-1)[1]]); pts.push([x, v]) } path(pts) } },
      moon: () => { stars(70); c.save(); c.beginPath(); c.arc(W / 2, 400, 132, 0, TAU); c.clip(); for (let i = 0; i < 18; i++) c.fillRect(0, 268 + i * 15, W, 14 - i * 0.7); c.restore(); c.fillStyle = bg; c.fillRect(0, 462, W, H); c.fillStyle = tone; floor(462) },
      city: () => { stars(40); for (const [k, base] of [[0, 0.5], [1, 1]]) for (let i = 0; i < 12; i++) { const w = 26 + rnd(i + k * 40) * 34, hh = 80 + rnd(i * 3 + k * 9) * (k ? 170 : 290), x = i * 40 - 14 + k * 16; c.globalAlpha = 1; c.fillStyle = bg; c.fillRect(x, H - hh, w, hh); c.globalAlpha = base; c.strokeRect(x, H - hh, w, hh + 5); c.fillStyle = tone; for (let y = H - hh + 8; y < H - 6; y += 12) for (let q = x + 6; q < x + w - 6; q += 9) if (rnd(q * y) > 0.55) c.fillRect(q, y, 4, 4) } c.globalAlpha = 1 },
      hex: () => { const q = 36; for (let j = 0; j < 14; j++) for (let i = 0; i < 9; i++) { const x = i * q * 1.732 + (j % 2) * q * 0.866, y = j * q * 1.5; c.globalAlpha = 0.35 + rnd(i * 13 + j) * 0.65; c.beginPath(); for (let k = 0; k < 6; k++) c.lineTo(x + Math.sin(k * TAU / 6) * (q - 3), y + Math.cos(k * TAU / 6) * (q - 3)); c.closePath(); c.stroke(); if (rnd(i + j * 31) > 0.86) { c.globalAlpha = 0.3; c.fill() } } c.globalAlpha = 1 },
      discs: () => { for (let i = 0; i < 9; i++) { c.lineWidth = i % 3 ? 2 : 10; const q = 40 + i * 42, a = rnd(i) * 6; c.beginPath(); c.arc(W / 2, 390, q, a, a + 4.6); c.stroke(); c.lineWidth = 1.2; c.beginPath(); c.arc(W / 2, 390, q + 9, a + 2, a + 3.4); c.stroke() } },
      tunnel: () => { for (let i = 0; i < 12; i++) { const q = 1.42 ** i * 9; c.lineWidth = 1 + i * 0.2; c.beginPath(); plate(c, W / 2 - q, 390 - q * 1.3, q * 2, q * 2.6, q * 0.2); c.stroke() } for (const [x, y] of [[0, 0], [W, 0], [0, H], [W, H], [W / 2, 0], [W / 2, H], [0, 390], [W, 390]]) path([[W / 2 + (x - W / 2) * 0.06, 390 + (y - 390) * 0.06], [x, y]]) },
    }
    arts[art]()
    // Le haut, derrière les briques, reste calme
    const v = c.createLinearGradient(0, 0, 0, H * 0.6); v.addColorStop(0, bg); v.addColorStop(0.45, bg + 'cc'); v.addColorStop(1, bg + '00'); c.fillStyle = v; c.fillRect(0, 0, W, H * 0.6)
    c.fillStyle = shade; for (const x of [0, W - 2]) c.fillRect(x, 0, 2, H)
    this.backdrop = o
  }

  sprite(k) {
    const inks = this.world.inks, ink = k.ink || inks[k.row % inks.length]
    const key = `${k.type}${k.hp}${ink}${k.w | 0}`
    let s = this.sprites.get(key)
    if (!s) {
      s = document.createElement('canvas'); s.width = Math.ceil((k.w + 2 * PAD) * this.scale); s.height = Math.ceil((k.h + 2 * PAD) * this.scale)
      const c = s.getContext('2d'); c.scale(this.scale, this.scale); c.translate(PAD, PAD); brick(c, k, ink); this.sprites.set(key, s)
    }
    return s
  }
  inkOf(k) { return inkOf(k.type, k.ink || this.world.inks[k.row % this.world.inks.length]) }

  // ---- Effets
  shards(k, n = 9) {
    if (calm.matches) n = 3
    const col = this.inkOf(k)
    for (let i = 0; i < n && this.bits.length < 260; i++) this.bits.push({ x: k.x + Math.random() * k.w, y: k.y + Math.random() * k.h, vx: (Math.random() - 0.5) * 260, vy: -30 - Math.random() * 150, s: (k.w > 30 ? 3 : 2) + Math.floor(Math.random() * 3), life: 0.45 + Math.random() * 0.45, col: i % 3 ? col : mix(col, '#ffffff', 0.6) })
  }
  wave(x, y, r, col = LIGHT, w = 5) { this.waves.push({ x, y, r, col, w, t: 0 }) }
  word(text, x, y) { this.words.push({ text, x: Math.max(50, Math.min(W - 50, x)), y, t: 0 }) }
  jolt(n) { if (this.shaking && !calm.matches) this.shake = Math.max(this.shake, n) }

  react(e, game, say) {
    const k = e.b, cx = k ? k.x + k.w / 2 : e.x, cy = k ? k.y + k.h / 2 : e.y
    const on = {
      break: () => { this.shards(k); if (e.combo % 10 === 0) this.word(`${e.combo} ${say('streak')}`, cx, cy) },
      reveal: () => { this.wave(cx, cy, 34); this.shards(k, 5) },
      boom: () => { this.wave(cx, cy, 72, AMBER, 12); this.wave(cx, cy, 48, LIGHT, 7); this.jolt(5) },
      zap: () => this.bolts.push({ ...e, t: 0 }),
      down: () => { this.wave(cx, cy, 30, AMBER, 8); this.shards({ x: cx - 8, y: cy - 8, w: 31, h: 16, type: 'n' }, 8) },
      hurt: () => { this.wave(cx, cy, 60, RED, 12); this.jolt(8) },
      paddle: () => { this.squash = 1 }, stick: () => { this.squash = 1 }, net: () => this.wave(cx, NET_Y, 40, LIGHT, 4),
      unlock: () => { for (const b of game.bricks) if (b.type === 'l') this.wave(b.x + b.w / 2, b.y + b.h / 2, 22, LIGHT, 3) },
      take: () => { this.wave(game.paddle.x, PADDLE_Y + 6, 46, CAPS[e.kind].good ? LIGHT : RED, 6) },
      heal: () => this.wave(cx, cy, 24, '#5dffb0', 3), foam: () => this.wave(cx, cy, 14, LIGHT, 2), miss: () => this.jolt(4),
    }
    on[e.type]?.()
  }

  // ---- Une image
  draw(g, dt, { banner, hud = true } = {}) {
    const c = this.c; this.t += dt
    if (!this.backdrop) this.paintBackdrop()
    c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(this.backdrop, 0, 0)
    this.shake = Math.max(0, this.shake - dt * 22)
    c.setTransform(this.scale, 0, 0, this.scale, 0, 0)
    if (this.shake) c.translate((Math.random() - 0.5) * this.shake, (Math.random() - 0.5) * this.shake)

    if (banner) this.banner(banner)

    for (const k of g.bricks) {
      const s = this.sprite(k)
      c.globalAlpha = k.solid ? 1 : 0.2
      c.drawImage(s, k.x - PAD, k.y - PAD, s.width / this.scale, s.height / this.scale)
      if (k.flash > 0) { c.globalAlpha = Math.min(0.85, k.flash * 8); slab(c, k.x + 1.2, k.y + 1.2, k.w - 2.4, k.h - 2.4, k.w > 30 ? 1.6 : 0.1, '#fff') }
    }
    c.globalAlpha = 1

    if (g.net) { c.fillStyle = '#6fe9ff'; for (let x = 2; x < W; x += 12) c.fillRect(x, NET_Y - 1.5, 8, 3); c.globalAlpha = 0.18; c.fillRect(0, NET_Y - 6, W, 12); c.globalAlpha = 1 }
    this.drawPaddle(g, dt)

    for (const s of g.shots) { c.globalAlpha = 0.3; c.fillStyle = RED; c.fillRect(s.x - 4, s.y - 8, 8, 18); c.globalAlpha = 1; c.fillRect(s.x - 1.8, s.y - 8, 3.6, 16); c.fillStyle = '#fff'; c.fillRect(s.x - 0.9, s.y - 8, 1.8, 10) }
    for (const k of g.caps) { const s = this.stamp(`cap${k.kind}`, 52, 40, (q) => capsule(q, k.kind, CAPS[k.kind].good)); c.drawImage(s, k.x - 26, k.y - 20 + Math.sin(k.t * 5) * 1.5, 52, 40) }
    for (const f of g.foes) {
      c.save(); c.translate(f.x, f.y); const halo = this.stamp(`halo${f.kind}${f.armor}`, 60, 60, (q) => { const a = q.createRadialGradient(0, 0, 4, 0, 0, 28), col = f.armor ? '#c3d0e4' : f.kind === 'bomb' ? AMBER : '#b7ff4a'; a.addColorStop(0, col + '66'); a.addColorStop(1, col + '00'); q.fillStyle = a; q.fillRect(-30, -30, 60, 60) })
      c.drawImage(halo, -30, -30, 60, 60); foe(c, f, this.t); c.restore()
    }
    this.drawBalls(g)
    this.drawEffects(dt)
    if (hud) this.drawStatus(g)
  }

  /** Petit dessin gardé en mémoire : les lueurs coûtent trop cher pour être refaites à chaque image */
  stamp(key, w, h, paint) {
    let s = this.sprites.get(key)
    if (!s) { s = document.createElement('canvas'); s.width = Math.ceil(w * this.scale); s.height = Math.ceil(h * this.scale); const q = s.getContext('2d'); q.scale(this.scale, this.scale); q.translate(w / 2, h / 2); paint(q); this.sprites.set(key, s) }
    return s
  }

  drawPaddle(g, dt) {
    const c = this.c, p = g.paddle
    this.squash = Math.max(0, (this.squash || 0) - dt * 7)
    // Reflet de la barre sur le sol
    const col = this.paddle.glow, f = c.createLinearGradient(0, PADDLE_Y + PADDLE_H, 0, PADDLE_Y + 46); f.addColorStop(0, col + '55'); f.addColorStop(1, col + '00')
    c.fillStyle = f; c.beginPath(); c.moveTo(p.x - p.w / 2, PADDLE_Y + 12); c.lineTo(p.x + p.w / 2, PADDLE_Y + 12); c.lineTo(p.x + p.w / 2 + 14, PADDLE_Y + 46); c.lineTo(p.x - p.w / 2 - 14, PADDLE_Y + 46); c.fill()
    c.save(); c.translate(p.x + (p.stun > 0 ? Math.round(Math.sin(this.t * 60)) * 3 : 0), PADDLE_Y + this.squash * 3)
    if (this.squash) { c.globalAlpha = this.squash * 0.5; slab(c, -p.w / 2 - 3, -3, p.w + 6, PADDLE_H + 6, 3, col); c.globalAlpha = 1 }
    if (g.kit.gun) for (const x of g.kit.gun === 2 ? [-p.w / 2 + 7, p.w / 2 - 7] : [0]) { c.fillStyle = LIGHT; c.fillRect(x - 4, -4, 8, 6); c.fillRect(x - 2, -8, 4, 5); c.fillStyle = RED; c.fillRect(x - 1, -8, 2, 6) }
    if (p.stun > 0) c.globalAlpha = 0.5
    this.paddle.draw(c, p.w, PADDLE_H)
    c.globalAlpha = 1
    if (g.magnet) for (const s of [-1, 1]) { c.fillStyle = RED; c.fillRect(s * p.w / 2 - 4, -3, 8, PADDLE_H + 4); c.fillStyle = LIGHT; c.fillRect(s * p.w / 2 - 4, -3, 8, 4) }
    c.restore()
  }

  /** La balle laisse un ruban de lumière à angles vifs */
  drawBalls(g) {
    const c = this.c, r = g.radius(), pw = g.fx.power
    const tint = { fire: '#ff7a1e', zap: '#9ff3ff', foam: '#ff9fd0' }[pw] || this.ball.glow
    c.lineCap = 'butt'; c.lineJoin = 'miter'; c.strokeStyle = tint
    for (const b of g.balls) {
      let tr = this.trails.get(b); if (!tr) this.trails.set(b, tr = [])
      if (b.stuck) tr.length = 0; else tr.push(b.x, b.y)
      const max = pw ? 60 : 44; if (tr.length > max) tr.splice(0, tr.length - max)
      const n = tr.length / 2
      for (let i = 1; i < n; i++) { const f = i / n; c.globalAlpha = f * f * 0.6; c.lineWidth = r * (pw ? 1.7 : 1.15); c.beginPath(); c.moveTo(tr[i * 2 - 2], tr[i * 2 - 1]); c.lineTo(tr[i * 2], tr[i * 2 + 1]); c.stroke() }
      c.globalAlpha = 1
    }
    for (const b of this.trails.keys()) if (!g.balls.includes(b)) this.trails.delete(b)
    const halo = this.stamp(`ball${tint}`, 80, 80, (q) => { const a = q.createRadialGradient(0, 0, 4, 0, 0, 38); a.addColorStop(0, tint + 'aa'); a.addColorStop(0.35, tint + '44'); a.addColorStop(1, tint + '00'); q.fillStyle = a; q.fillRect(-40, -40, 80, 80) })
    for (const b of g.balls) {
      const q = r * (pw ? 5.2 : 3.8); c.drawImage(halo, b.x - q, b.y - q, q * 2, q * 2)
      c.save(); c.translate(b.x, b.y)
      if (pw) { const z = r + 2 + Math.round(Math.abs(Math.sin(this.t * 20)) * 2); slab(c, -z, -z, z * 2, z * 2, z * 0.29, tint) }
      c.scale(r / 10, r / 10); c.rotate(b.x / 24); this.ball.draw(c); c.restore()
    }
  }

  drawEffects(dt) {
    const c = this.c
    this.bits = this.bits.filter((b) => { b.life -= dt; b.vy += 420 * dt; b.x += b.vx * dt; b.y += b.vy * dt; if (b.life > 0.18 || Math.floor(b.life * 40) % 2) { c.fillStyle = b.col; c.fillRect(Math.round(b.x), Math.round(b.y), b.s, b.s) } return b.life > 0 && b.y < H })
    this.waves = this.waves.filter((w) => { w.t += dt * 3; if (w.t >= 1) return false; const q = w.r * (1 - (1 - w.t) ** 3); c.beginPath(); plate(c, w.x - q, w.y - q, q * 2, q * 2, q * 0.29); c.lineWidth = w.w * (1 - w.t); c.strokeStyle = w.col; c.stroke(); return true })
    this.bolts = this.bolts.filter((b) => {
      b.t += dt * 5; if (b.t >= 1) return false
      c.globalAlpha = 1 - b.t; c.lineJoin = 'miter'
      for (const to of b.to) for (const [w, col] of [[6, '#2f9fc0'], [2.4, '#ffffff']]) { c.beginPath(); c.moveTo(b.from.x, b.from.y); for (let i = 1; i < 4; i++) c.lineTo(b.from.x + (to.x - b.from.x) * i / 4 + (i % 2 ? 6 : -6), b.from.y + (to.y - b.from.y) * i / 4 + (i % 2 ? -5 : 5)); c.lineTo(to.x, to.y); c.lineWidth = w; c.strokeStyle = col; c.stroke() }
      c.globalAlpha = 1; return true
    })
    c.textAlign = 'center'; c.textBaseline = 'middle'
    this.words = this.words.filter((w) => { w.t += dt; if (w.t > 1) return false; c.globalAlpha = Math.min(1, (1 - w.t) * 3); c.font = '700 18px Tektur, sans-serif'; c.lineWidth = 5; c.lineJoin = 'round'; c.strokeStyle = this.world.shade; c.strokeText(w.text, w.x, w.y - w.t * 26); c.fillStyle = LIGHT; c.fillText(w.text, w.x, w.y - w.t * 26); c.globalAlpha = 1; return true })
  }

  banner({ title, line }) {
    const c = this.c; c.textAlign = 'center'; c.textBaseline = 'middle'
    c.font = '800 38px Tektur, sans-serif'; c.fillStyle = LIGHT; glow(c, this.world.inks[0], 14, () => c.fillText(title, W / 2, 445))
    c.font = '500 15px "Chakra Petch", sans-serif'; c.lineWidth = 6; c.lineJoin = 'round'; c.strokeStyle = this.world.bg; c.strokeText(line, W / 2, 482); c.fillText(line, W / 2, 482)
  }

  /** Effets en cours, sous la raquette. La barre montre le temps qui reste ; sans barre, l'effet dure. */
  drawStatus(g) {
    const c = this.c, k = g.kit, f = g.fx, list = []
    if (k.width) list.push([k.width > 0 ? 'wide' : 'narrow', null, Math.abs(k.width)])
    if (k.speed) list.push([k.speed > 0 ? 'swift' : 'heavy'])
    if (k.gun) list.push([k.gun > 1 ? 'gun2' : 'gun'])
    if (g.magnet) list.push(['magnet', null, g.magnet])
    if (f.size) list.push([f.size > 0 ? 'big' : 'small', f.sizeT])
    if (f.pace) list.push([f.pace > 0 ? 'quick' : 'slow', f.paceT])
    if (f.power) list.push([f.power, f.powerT])
    list.forEach(([kind, left, n], i) => {
      const x = 5 + i * 32, y = 614, good = CAPS[kind].good, col = good ? '#6fe9ff' : RED
      slab(c, x, y, 28, 22, 2, col); slab(c, x + 1.6, y + 1.6, 24.8, 18.8, 1.5, good ? '#07202e' : '#1a0410')
      pixels(c, kind, x + 14, y + (left ? 9.4 : 11), 1.5, good ? LIGHT : '#ff8a9c')
      if (left) { c.fillStyle = col; c.fillRect(x + 4, y + 16.6, 20 * left / BALL_TIME, 2.2) }
      if (n > 1) { c.fillStyle = LIGHT; c.fillRect(x + 19, y - 4, 11, 11); c.fillStyle = DARK; c.font = '700 10px "Chakra Petch", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(n, x + 24.5, y + 2) }
    })
  }
}
