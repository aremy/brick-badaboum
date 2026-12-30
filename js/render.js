// Affichage d'une partie sur le canvas : décor, briques, lumières, effets.
import { W, H, PADDLE_Y, PADDLE_H, NET_Y } from './engine.js'
import { CAPS, BALL_TIME } from './catalog.js'
import { brick, capsule, foe, plate, slab, glow, sign, mix, inkOf, PAD, PADDLES, BALLS, LIGHT, DARK, RED, AMBER } from './draw.js'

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
    c.fillStyle = bg; c.fillRect(0, 0, W, H); c.strokeStyle = c.fillStyle = tone; c.lineWidth = 1
    const mist = (x, y, q, a = '66') => { const g = c.createRadialGradient(x, y, 0, x, y, q); g.addColorStop(0, tone + a); g.addColorStop(1, tone + '00'); c.fillStyle = g; c.fillRect(0, 0, W, H); c.fillStyle = tone }
    const rnd = (i) => { const v = Math.sin(i * 127.1) * 43758.5; return v - Math.floor(v) }
    const path = (pts) => { c.beginPath(); pts.forEach(([x, y]) => c.lineTo(x, y)); c.stroke() }
    const stars = (n) => { for (let i = 0; i < n; i++) { const s = 1 + Math.floor(rnd(i) * 3); c.globalAlpha = 0.4 + rnd(i + 50) * 0.6; c.beginPath(); c.arc(rnd(i + 9) * W, rnd(i + 99) * H, s / 2, 0, TAU); c.fill() } c.globalAlpha = 1 }
    const arc = (x, y, q, a, b, w = 1) => { c.lineWidth = w; c.beginPath(); c.arc(x, y, q, a, b); c.stroke(); c.lineWidth = 1 }
    const curve = (y, amp, f, ph) => { c.beginPath(); for (let x = 0; x <= W; x += 6) c.lineTo(x, y + Math.sin(x / W * TAU * f + ph) * amp); c.stroke() }
    const arts = {
      // Un horizon courbe et quelques méridiens
      grid: () => { stars(40); mist(W / 2, H, 420, '88'); for (let i = 0; i < 7; i++) { c.globalAlpha = 1 - i * 0.13; arc(W / 2, H + 620 + i * 34, 860, 0, TAU, i ? 1 : 2) } c.globalAlpha = 1 },
      rays: () => { mist(W / 2, 400, 330, '99'); for (let i = 0; i < 7; i++) { c.globalAlpha = 1 - i * 0.12; arc(W / 2, 400, 60 + i * i * 9 + i * 26, i, i + 4.4, i % 2 ? 1 : 2.5) } c.globalAlpha = 1 },
      circuit: () => { mist(W * 0.8, 470, 340); for (let i = 0; i < 11; i++) { const x = 20 + i * 40, y = 300 + rnd(i) * 160, d = (rnd(i + 20) > 0.5 ? 1 : -1) * 40, z = y + 70 + rnd(i + 40) * 90; c.globalAlpha = 0.45 + rnd(i + 3) * 0.55; c.beginPath(); c.moveTo(x, y); c.arcTo(x, z, x + d, z + 40, 14); c.arcTo(x + d, z + 40, x + d, H, 14); c.lineTo(x + d, H); c.lineWidth = 1.5; c.stroke(); c.beginPath(); c.arc(x, y, 3.5, 0, TAU); c.fill() } c.globalAlpha = 1; c.lineWidth = 1 },
      crew: () => { mist(W / 2, 440, 330, '77'); for (let i = 0; i < 9; i++) { c.globalAlpha = 1 - i * 0.09; c.beginPath(); c.ellipse(W / 2, 450, 44 + i * 27, 26 + i * 19, i * 0.16, 0, TAU); c.stroke() } c.globalAlpha = 1 },
      scope: () => { mist(W / 2, 480, 360, '77'); for (let i = 0; i < 15; i++) { c.globalAlpha = 0.25 + 0.75 * Math.sin((i + 1) / 16 * Math.PI); curve(440 + i * 7, 74 - i * 3, 1.15, i * 0.13) } c.globalAlpha = 1 },
      moon: () => { stars(60); mist(W / 2, 430, 260, '77'); const g = c.createLinearGradient(0, 300, 0, 540); g.addColorStop(0, tone); g.addColorStop(1, bg); c.fillStyle = g; c.beginPath(); c.arc(W / 2, 420, 112, 0, TAU); c.fill(); c.save(); c.translate(W / 2, 420); c.rotate(-0.3); c.scale(1, 0.24); for (const [q, w] of [[158, 3], [172, 8], [190, 2]]) arc(0, 0, q, -0.25, Math.PI + 0.25, w); c.restore() },
      city: () => { mist(W / 2, H, 420, '88'); for (let i = 0; i < 15; i++) { const w = 22 + rnd(i) * 20, hh = 70 + rnd(i * 3) * 220, x = i * 31 - 12; const g = c.createLinearGradient(0, H - hh, 0, H); g.addColorStop(0, tone + 'aa'); g.addColorStop(1, tone + '11'); c.fillStyle = g; c.beginPath(); c.roundRect(x, H - hh, w, hh + 20, 6); c.fill() } },
      hex: () => { mist(W / 2, 480, 360, '55'); const q = 44; for (let j = 5; j < 12; j++) for (let i = 0; i < 8; i++) { const x = i * q * 1.732 + (j % 2) * q * 0.866, y = j * q * 1.5; c.globalAlpha = rnd(i * 13 + j) * 0.9; c.beginPath(); for (let k = 0; k < 6; k++) c.lineTo(x + Math.sin(k * TAU / 6) * (q - 4), y + Math.cos(k * TAU / 6) * (q - 4)); c.closePath(); c.stroke() } c.globalAlpha = 1 },
      discs: () => { mist(W / 2, 420, 300, '77'); for (let i = 0; i < 7; i++) { const a = rnd(i) * 6; arc(W / 2, 420, 46 + i * 40, a, a + 4.6, i % 3 ? 1.2 : 6) } },
      tunnel: () => { stars(30); mist(W / 2, 420, 340, 'aa'); for (let i = 0; i < 11; i++) { const q = 1.36 ** i * 13; c.globalAlpha = 0.35 + i * 0.06; c.save(); c.translate(W / 2, 420); c.rotate(i * 0.11); c.beginPath(); c.roundRect(-q, -q, q * 2, q * 2, q * 0.6); c.stroke(); c.restore() } c.globalAlpha = 1 },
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
    for (let i = 0; i < n && this.bits.length < 260; i++) this.bits.push({ x: k.x + Math.random() * k.w, y: k.y + Math.random() * k.h, vx: (Math.random() - 0.5) * 260, vy: -30 - Math.random() * 150, a: Math.random() * 6, va: (Math.random() - 0.5) * 12, s: (k.w > 30 ? 3.5 : 2) + Math.random() * 3.5, life: 0.45 + Math.random() * 0.45, col: i % 3 ? col : mix(col, '#ffffff', 0.6) })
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

    if (g.net) { c.fillStyle = '#6fe9ff'; c.fillRect(0, NET_Y - 1, W, 2); c.globalAlpha = 0.16; c.fillRect(0, NET_Y - 6, W, 12); c.globalAlpha = 1 }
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
    if (g.kit.gun) for (const x of g.kit.gun === 2 ? [-p.w / 2 + 7, p.w / 2 - 7] : [0]) { c.fillStyle = LIGHT; c.beginPath(); c.roundRect(x - 3.5, -7, 7, 9, 2.5); c.fill(); c.fillStyle = RED; c.beginPath(); c.arc(x, -4, 1.6, 0, TAU); c.fill() }
    if (p.stun > 0) c.globalAlpha = 0.5
    this.paddle.draw(c, p.w, PADDLE_H)
    c.globalAlpha = 1
    if (g.magnet) for (const s of [-1, 1]) { c.fillStyle = RED; c.fillRect(s * p.w / 2 - 4, -3, 8, PADDLE_H + 4); c.fillStyle = LIGHT; c.fillRect(s * p.w / 2 - 4, -3, 8, 4) }
    c.restore()
  }

  /** La balle laisse un ruban de lumière effilé */
  drawBalls(g) {
    const c = this.c, r = g.radius(), pw = g.fx.power
    const tint = { fire: '#ff7a1e', zap: '#9ff3ff', foam: '#ff9fd0' }[pw] || this.ball.glow
    c.lineCap = 'butt'; c.strokeStyle = tint
    for (const b of g.balls) {
      let tr = this.trails.get(b); if (!tr) this.trails.set(b, tr = [])
      if (b.stuck) tr.length = 0; else tr.push(b.x, b.y)
      const max = pw ? 60 : 44; if (tr.length > max) tr.splice(0, tr.length - max)
      const n = tr.length / 2
      for (let i = 1; i < n; i++) { const f = i / n; c.globalAlpha = f * f * 0.4; c.lineWidth = r * (pw ? 1.9 : 1.4) * f; c.beginPath(); c.moveTo(tr[i * 2 - 2], tr[i * 2 - 1]); c.lineTo(tr[i * 2], tr[i * 2 + 1]); c.stroke() }
      c.globalAlpha = 1
    }
    for (const b of this.trails.keys()) if (!g.balls.includes(b)) this.trails.delete(b)
    const halo = this.stamp(`ball${tint}`, 80, 80, (q) => { const a = q.createRadialGradient(0, 0, 4, 0, 0, 38); a.addColorStop(0, tint + 'aa'); a.addColorStop(0.35, tint + '44'); a.addColorStop(1, tint + '00'); q.fillStyle = a; q.fillRect(-40, -40, 80, 80) })
    for (const b of g.balls) {
      const q = r * (pw ? 5.2 : 3.8); c.drawImage(halo, b.x - q, b.y - q, q * 2, q * 2)
      c.save(); c.translate(b.x, b.y)
      if (pw) { c.beginPath(); c.arc(0, 0, r + 2.5 + Math.sin(this.t * 20), 0, TAU); c.fillStyle = tint; c.fill() }
      c.scale(r / 10, r / 10); c.rotate(b.x / 24); this.ball.draw(c); c.restore()
    }
  }

  drawEffects(dt) {
    const c = this.c
    this.bits = this.bits.filter((b) => { b.life -= dt; b.vy += 420 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.a += b.va * dt; c.save(); c.globalAlpha = Math.min(1, b.life * 3.5); c.translate(b.x, b.y); c.rotate(b.a); c.fillStyle = b.col; c.beginPath(); c.roundRect(-b.s / 2, -b.s / 4, b.s, b.s / 2, b.s / 4); c.fill(); c.restore(); return b.life > 0 && b.y < H })
    this.waves = this.waves.filter((w) => { w.t += dt * 3; if (w.t >= 1) return false; const q = w.r * (1 - (1 - w.t) ** 3); c.beginPath(); c.arc(w.x, w.y, q, 0, TAU); c.lineWidth = w.w * (1 - w.t); c.strokeStyle = w.col; c.stroke(); return true })
    this.bolts = this.bolts.filter((b) => {
      b.t += dt * 5; if (b.t >= 1) return false
      c.globalAlpha = 1 - b.t; c.lineJoin = 'miter'
      for (const to of b.to) for (const [w, col] of [[6, '#2f9fc0'], [2.4, '#ffffff']]) { c.beginPath(); c.moveTo(b.from.x, b.from.y); for (let i = 1; i < 4; i++) c.lineTo(b.from.x + (to.x - b.from.x) * i / 4 + (i % 2 ? 6 : -6), b.from.y + (to.y - b.from.y) * i / 4 + (i % 2 ? -5 : 5)); c.lineTo(to.x, to.y); c.lineWidth = w; c.strokeStyle = col; c.stroke() }
      c.globalAlpha = 1; return true
    })
    c.textAlign = 'center'; c.textBaseline = 'middle'
    this.words = this.words.filter((w) => { w.t += dt; if (w.t > 1) return false; c.globalAlpha = Math.min(1, (1 - w.t) * 3); c.font = '700 18px Saira, sans-serif'; c.lineWidth = 5; c.lineJoin = 'round'; c.strokeStyle = this.world.shade; c.strokeText(w.text, w.x, w.y - w.t * 26); c.fillStyle = LIGHT; c.fillText(w.text, w.x, w.y - w.t * 26); c.globalAlpha = 1; return true })
  }

  banner({ title, line }) {
    const c = this.c; c.textAlign = 'center'; c.textBaseline = 'middle'
    c.font = '700 40px Saira, sans-serif'; c.fillStyle = LIGHT; glow(c, this.world.inks[0], 9, () => c.fillText(title, W / 2, 445))
    c.font = '500 15px Saira, sans-serif'; c.lineWidth = 6; c.lineJoin = 'round'; c.strokeStyle = this.world.bg; c.strokeText(line, W / 2, 482); c.fillText(line, W / 2, 482)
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
      sign(c, kind, x + 14, y + (left ? 9.2 : 11), left ? 0.72 : 0.8, good ? LIGHT : '#ff8a9c')
      if (left) { c.fillStyle = col; c.beginPath(); c.roundRect(x + 4, y + 17, 20 * left / BALL_TIME, 2, 1); c.fill() }
      if (n > 1) { c.fillStyle = LIGHT; c.beginPath(); c.arc(x + 24.5, y + 1.5, 6, 0, TAU); c.fill(); c.fillStyle = DARK; c.font = '700 10px Saira, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(n, x + 24.5, y + 2) }
    })
  }
}
