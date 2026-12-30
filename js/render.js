// Affichage d'une partie sur le canvas : décor, ombres portées, briques, effets.
import { W, H, PADDLE_Y, PADDLE_H, NET_Y } from './engine.js'
import { CAPS, BALL_TIME } from './catalog.js'
import { brick, capsule, foe, box, mix, ICONS, PADDLES, BALLS, BONE, INK, RED } from './draw.js'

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

  /** Décor ton sur ton : un grand motif par monde, dessiné une seule fois. */
  paintBackdrop() {
    const o = document.createElement('canvas'); o.width = this.canvas.width; o.height = this.canvas.height
    const c = o.getContext('2d'), { bg, tone, art } = this.world
    c.scale(this.scale, this.scale)
    c.fillStyle = bg; c.fillRect(0, 0, W, H); c.fillStyle = c.strokeStyle = tone
    const arcs = (x, y) => { c.lineWidth = 34; for (let r = 60; r < 720; r += 68) { c.beginPath(); c.arc(x, y, r, 0, TAU); c.stroke() } }
    const arts = {
      sun: () => arcs(W * 0.5, H * 0.92),
      rays: () => { for (let i = 0; i < 24; i += 2) { c.beginPath(); c.moveTo(W / 2, H * 0.62); c.arc(W / 2, H * 0.62, 900, i * TAU / 24, (i + 1) * TAU / 24); c.fill() } },
      stripes: () => { c.lineWidth = 38; for (let x = -H; x < W + H; x += 92) { c.beginPath(); c.moveTo(x, H); c.lineTo(x + H, 0); c.stroke() } },
      leaves: () => { for (let y = 0; y < 9; y++) for (let x = 0; x < 6; x++) { c.beginPath(); const s = 88, px = x * s, py = y * s; if ((x + y) % 2) { c.moveTo(px, py); c.arc(px, py + s, s, -TAU / 4, 0); c.arc(px + s, py, s, TAU / 4, TAU / 2) } else { c.moveTo(px + s, py); c.arc(px, py, s, 0, TAU / 4); c.arc(px + s, py + s, s, TAU / 2, TAU * 0.75) } c.fill() } },
      waves: () => { c.lineWidth = 26; for (let y = 20; y < H + 60; y += 60) { c.beginPath(); for (let x = -10; x <= W + 10; x += 6) c.lineTo(x, y + Math.sin(x / W * TAU * 1.5 + y / 150) * 26); c.stroke() } },
      moon: () => { c.beginPath(); c.arc(W * 0.68, H * 0.42, 190, 0, TAU); c.fill(); c.fillStyle = bg; c.beginPath(); c.arc(W * 0.48, H * 0.36, 170, 0, TAU); c.fill(); c.fillStyle = tone; for (let i = 0; i < 26; i++) { const x = (i * 97) % W, y = (i * 173) % H; c.beginPath(); c.arc(x, y, 2 + i % 3, 0, TAU); c.fill() } },
      steps: () => { for (let i = 0; i < 9; i++) c.fillRect(i * W / 9, H - (i + 1) * 62, W / 9 + 1, H) },
    }
    arts[art]()
    this.backdrop = o
  }

  sprite(k) {
    const inks = this.world.inks, ink = k.ink || inks[k.row % inks.length]
    const key = `${k.type}${k.hp}${ink}${k.w | 0}`
    let s = this.sprites.get(key)
    if (!s) {
      s = document.createElement('canvas'); s.width = Math.ceil((k.w + 1) * this.scale); s.height = Math.ceil((k.h + 2) * this.scale)
      const c = s.getContext('2d'); c.scale(this.scale, this.scale); brick(c, k, ink); this.sprites.set(key, s)
    }
    return s
  }
  inkOf(k) { return { '#': '#aeb6b8', '?': BONE, x: RED, b: INK, B: INK, n: '#f2b632', N: '#f2b632' }[k.type] || k.ink || this.world.inks[k.row % this.world.inks.length] }

  // ---- Effets
  shards(k, n = 9) {
    if (calm.matches) n = 3
    const col = this.inkOf(k)
    for (let i = 0; i < n && this.bits.length < 260; i++) this.bits.push({ x: k.x + Math.random() * k.w, y: k.y + Math.random() * k.h, vx: (Math.random() - 0.5) * 220, vy: -40 - Math.random() * 150, a: Math.random() * 6, va: (Math.random() - 0.5) * 14, s: (k.w > 30 ? 4 : 2.5) + Math.random() * (k.w > 30 ? 5 : 3), life: 0.7 + Math.random() * 0.4, col: i % 3 ? col : mix(col, INK, 0.35) })
  }
  wave(x, y, r, col = BONE, w = 5) { this.waves.push({ x, y, r, col, w, t: 0 }) }
  word(text, x, y) { this.words.push({ text, x: Math.max(50, Math.min(W - 50, x)), y, t: 0 }) }
  jolt(n) { if (this.shaking && !calm.matches) this.shake = Math.max(this.shake, n) }

  react(e, game, say) {
    const k = e.b, cx = k ? k.x + k.w / 2 : e.x, cy = k ? k.y + k.h / 2 : e.y
    const on = {
      break: () => { this.shards(k); if (e.combo % 10 === 0) this.word(`${e.combo} ${say('streak')}`, cx, cy) },
      reveal: () => { this.wave(cx, cy, 34); this.shards(k, 5) },
      boom: () => { this.wave(cx, cy, 72, '#ffb02e', 12); this.wave(cx, cy, 48, BONE, 7); this.jolt(5) },
      zap: () => this.bolts.push({ ...e, t: 0 }),
      down: () => { this.wave(cx, cy, 30, '#ffb02e', 8); this.shards({ x: cx - 8, y: cy - 8, w: 31, h: 16, type: 'n' }, 8) },
      hurt: () => { this.wave(cx, cy, 60, RED, 12); this.jolt(8) },
      paddle: () => { this.squash = 1 }, stick: () => { this.squash = 1 }, net: () => this.wave(cx, NET_Y, 40, BONE, 4),
      unlock: () => { for (const b of game.bricks) if (b.type === 'l') this.wave(b.x + b.w / 2, b.y + b.h / 2, 22, BONE, 3) },
      take: () => { this.wave(game.paddle.x, PADDLE_Y + 6, 46, CAPS[e.kind].good ? BONE : RED, 6) },
      heal: () => this.wave(cx, cy, 24, '#a2dcb1', 3), foam: () => this.wave(cx, cy, 14, BONE, 2), miss: () => this.jolt(4),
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

    // Les ombres d'abord, pour qu'aucune ne tombe sur une brique voisine
    c.fillStyle = this.world.shade
    const small = g.bricks[0]?.w < 30, sh = small ? 3 : 6
    c.beginPath(); for (const k of g.bricks) if (k.solid) c.roundRect(k.x + sh * 0.7, k.y + sh, k.w - 1, k.h - 1, 3); c.fill()

    if (banner) this.banner(banner)

    for (const k of g.bricks) {
      const s = this.sprite(k), hit = k.flash > 0 ? 1.5 : 0
      c.globalAlpha = k.solid ? 1 : 0.22
      c.drawImage(s, k.x, k.y - hit, s.width / this.scale, s.height / this.scale)
      if (k.flash > 0) { c.globalAlpha = Math.min(0.7, k.flash * 6); box(c, k.x + 1, k.y + 1 - hit, k.w - 2, k.h - 2, 3.5, '#fff') }
    }
    c.globalAlpha = 1

    if (g.net) { c.setLineDash([9, 6]); c.lineWidth = 3; c.lineCap = 'butt'; c.strokeStyle = BONE; c.beginPath(); c.moveTo(0, NET_Y); c.lineTo(W, NET_Y); c.stroke(); c.setLineDash([]) }
    this.drawPaddle(g, dt)

    for (const s of g.shots) { box(c, s.x - 2, s.y - 8, 4, 12, 2, BONE); box(c, s.x - 2, s.y, 4, 4, 2, RED) }
    for (const k of g.caps) {
      const y = k.y + Math.sin(k.t * 5) * 1.5
      c.save(); c.translate(k.x + 5, y + 8); box(c, -17, -9, 34, 19, 9, this.world.shade); c.translate(-5, -8); c.rotate(Math.sin(k.t * 3) * 0.08); capsule(c, k.kind, CAPS[k.kind].good); c.restore()
    }
    for (const f of g.foes) {
      c.save(); c.translate(f.x + 6, f.y + 10); c.beginPath(); c.arc(0, 0, 9, 0, TAU); c.fillStyle = this.world.shade; c.fill()
      c.translate(-6, -10); if (f.kind === 'hornet' && f.vy) c.rotate(Math.atan2(f.vy, f.vx) - Math.PI / 2); foe(c, f, this.t); c.restore()
    }
    this.drawBalls(g)
    this.drawEffects(dt)
    if (hud) this.drawStatus(g)
  }

  drawPaddle(g, dt) {
    const c = this.c, p = g.paddle
    this.squash = Math.max(0, (this.squash || 0) - dt * 7)
    const dy = this.squash * 3
    box(c, p.x - p.w / 2 + 5, PADDLE_Y + 8, p.w, PADDLE_H, 5, this.world.shade)
    c.save(); c.translate(p.x + (p.stun > 0 ? Math.sin(this.t * 60) * 2 : 0), PADDLE_Y + dy)
    if (g.kit.gun) for (const x of g.kit.gun === 2 ? [-p.w / 2 + 7, p.w / 2 - 7] : [0]) { box(c, x - 4, -7, 8, 10, 2, INK); box(c, x - 1.5, -7, 3, 3, 1, RED) }
    if (p.stun > 0) c.globalAlpha = 0.6
    this.paddle.draw(c, p.w, PADDLE_H)
    c.globalAlpha = 1
    if (g.magnet) for (const s of [-1, 1]) { box(c, s * p.w / 2 - 4, -2, 8, PADDLE_H + 2, 2, RED); box(c, s * p.w / 2 - 4, -2, 8, 4, 2, BONE) }
    c.restore()
  }

  drawBalls(g) {
    const c = this.c, r = g.radius(), pw = g.fx.power
    const tint = { fire: '#ff9a2e', zap: '#bdeaf5', foam: '#f2a7b5' }[pw] || BONE
    for (const b of g.balls) {
      let tr = this.trails.get(b); if (!tr) this.trails.set(b, tr = [])
      if (b.stuck) tr.length = 0; else tr.push(b.x, b.y)
      if (tr.length > (pw ? 28 : 16)) tr.splice(0, 2)
      for (let i = 0; i < tr.length; i += 2) { const f = i / tr.length; c.globalAlpha = f * (pw ? 0.6 : 0.25); c.beginPath(); c.arc(tr[i], tr[i + 1], r * (0.3 + f * 0.65), 0, TAU); c.fillStyle = pw === 'fire' && i % 4 ? RED : tint; c.fill() }
      c.globalAlpha = 1
    }
    for (const b of this.trails.keys()) if (!g.balls.includes(b)) this.trails.delete(b)
    c.fillStyle = this.world.shade; for (const b of g.balls) { c.beginPath(); c.arc(b.x + 7, b.y + 11, r, 0, TAU); c.fill() }
    for (const b of g.balls) {
      c.save(); c.translate(b.x, b.y)
      if (pw) { c.beginPath(); c.arc(0, 0, r + 2.5 + Math.sin(this.t * 25), 0, TAU); c.fillStyle = tint; c.fill() }
      c.beginPath(); c.arc(0, 0, r + 1, 0, TAU); c.fillStyle = INK; c.fill()
      c.scale(r / 10, r / 10); c.rotate(b.x / 24); this.ball.draw(c); c.restore()
    }
  }

  drawEffects(dt) {
    const c = this.c
    this.bits = this.bits.filter((b) => { b.life -= dt; b.vy += 620 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.a += b.va * dt; c.save(); c.translate(b.x, b.y); c.rotate(b.a); c.globalAlpha = Math.min(1, b.life * 4); c.fillStyle = b.col; c.fillRect(-b.s / 2, -b.s / 3, b.s, b.s * 0.66); c.restore(); return b.life > 0 && b.y < H })
    this.waves = this.waves.filter((w) => { w.t += dt * 3; if (w.t >= 1) return false; const e = 1 - (1 - w.t) ** 3; c.beginPath(); c.arc(w.x, w.y, w.r * e, 0, TAU); c.lineWidth = w.w * (1 - w.t); c.strokeStyle = w.col; c.stroke(); return true })
    this.bolts = this.bolts.filter((b) => {
      b.t += dt * 5; if (b.t >= 1) return false
      c.globalAlpha = 1 - b.t; c.lineJoin = 'miter'
      for (const to of b.to) for (const [w, col] of [[6, INK], [2.8, '#e4f7fb']]) { c.beginPath(); c.moveTo(b.from.x, b.from.y); for (let i = 1; i < 4; i++) c.lineTo(b.from.x + (to.x - b.from.x) * i / 4 + (i % 2 ? 6 : -6), b.from.y + (to.y - b.from.y) * i / 4 + (i % 2 ? -5 : 5)); c.lineTo(to.x, to.y); c.lineWidth = w; c.strokeStyle = col; c.stroke() }
      c.globalAlpha = 1; return true
    })
    c.textAlign = 'center'; c.textBaseline = 'middle'
    this.words = this.words.filter((w) => { w.t += dt; if (w.t > 1) return false; c.globalAlpha = Math.min(1, (1 - w.t) * 3); c.font = '18px "Dela Gothic One", sans-serif'; c.lineWidth = 5; c.lineJoin = 'round'; c.strokeStyle = INK; c.strokeText(w.text, w.x, w.y - w.t * 26); c.fillStyle = BONE; c.fillText(w.text, w.x, w.y - w.t * 26); c.globalAlpha = 1; return true })
  }

  banner({ title, line }) {
    const c = this.c; c.textAlign = 'center'; c.textBaseline = 'middle'
    c.font = '34px "Dela Gothic One", sans-serif'; c.fillStyle = this.world.shade; c.fillText(title, W / 2 + 3, 445 + 5); c.fillStyle = BONE; c.fillText(title, W / 2, 445)
    c.font = '600 15px "Familjen Grotesk", sans-serif'; c.fillText(line, W / 2, 482)
  }

  /** Effets en cours, sous la raquette. L'anneau montre le temps qui reste ; sans anneau, l'effet dure. */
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
      const x = 16 + i * 29, y = 625, good = CAPS[kind].good
      c.save(); c.translate(x, y); c.beginPath(); c.arc(0, 0, 10.5, 0, TAU); c.fillStyle = good ? BONE : INK; c.fill()
      if (left) { c.beginPath(); c.arc(0, 0, 11, -TAU / 4, -TAU / 4 + TAU * left / BALL_TIME); c.lineWidth = 3; c.strokeStyle = good ? '#f2a21e' : RED; c.stroke() }
      c.save(); c.scale(0.72, 0.72); ICONS[kind](c, good ? INK : BONE); c.restore()
      if (n > 1) { c.beginPath(); c.arc(9, -8, 6, 0, TAU); c.fillStyle = RED; c.fill(); c.fillStyle = '#fff'; c.font = '700 9px "Familjen Grotesk", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(n, 9, -7.5) }
      c.restore()
    })
  }
}
