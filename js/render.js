// Affichage d'une partie sur le canvas : décor, briques, ombres, effets.
import { W, H, PADDLE_Y, PADDLE_H, NET_Y } from './engine.js'
import { CAPS, BALL_TIME } from './catalog.js'
import { brick, capsule, foe, shape, sign, mix, inkOf, PADDLES, BALLS, LIGHT, DARK, RED, STEEL, AMBER, GREEN } from './draw.js'

const calm = matchMedia('(prefers-reduced-motion: reduce)')
const TAU = Math.PI * 2
const PAD = 20 // place laissée autour d'une brique pour son ombre
const FONT = '"Funnel Display", sans-serif'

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

  /** Décor : une architecture claire, éclairée d'en haut à gauche. Un volume par monde, dessiné une seule fois. */
  paintBackdrop() {
    const o = document.createElement('canvas'); o.width = this.canvas.width; o.height = this.canvas.height
    const c = o.getContext('2d'), { bg, tone, art } = this.world, hi = mix(bg, '#ffffff', 0.75), mid = mix(bg, tone, 0.5)
    c.scale(this.scale, this.scale)
    const lin = (x0, y0, x1, y1, a, b) => { const g = c.createLinearGradient(x0, y0, x1, y1); g.addColorStop(0, a); g.addColorStop(1, b); return g }
    const fill = (f, path) => { c.beginPath(); path(); c.fillStyle = f; c.fill() }
    const rnd = (i) => { const v = Math.sin(i * 127.1) * 43758.5; return v - Math.floor(v) }
    c.fillStyle = lin(0, 0, W * 0.4, H, bg, mix(bg, tone, 0.22)); c.fillRect(0, 0, W, H)
    const arts = {
      terrace: () => { for (let i = 0; i < 6; i++) { const y = 330 + i * i * 7 + i * 22; fill(lin(0, y, 0, y + 90 + i * 14, hi, mid), () => c.ellipse(W * (0.5 + (i % 2 ? 0.22 : -0.22)), y + 420, 560, 420, 0, 0, TAU)) } },
      shafts: () => { for (let i = 0; i < 5; i++) { const x = -180 + i * 150; fill(lin(x, 0, x + 260, 260, i % 2 ? mid : hi, bg), () => { c.moveTo(x + 210, 180); c.lineTo(x + 300, 180); c.lineTo(x + 90 - 60, H); c.lineTo(x - 60 - 60, H) }) } },
      fins: () => { for (let i = 0; i < 8; i++) { const x = i * 55, y = 300 + Math.abs(i - 2.6) * 34; fill(lin(x, 0, x + 55, 0, hi, mix(bg, tone, 0.75)), () => c.rect(x, y, 55, H)); fill(hi, () => { c.moveTo(x, y); c.lineTo(x + 20, y - 16); c.lineTo(x + 75, y - 16); c.lineTo(x + 55, y) }) } },
      shells: () => { for (let i = 6; i >= 0; i--) { const q = 74 + i * 48; fill(lin(W / 2 - q, 470 - q, W / 2 + q * 0.6, 470 + q, hi, mix(bg, tone, 0.7)), () => c.ellipse(W / 2 + (i % 2 ? 14 : -14), 480, q, q * 0.72, i * 0.35, 0, TAU)) } },
      waves: () => { for (let i = 0; i < 6; i++) { const y = 340 + i * 54, f = (x) => y + Math.sin(x / W * TAU * 0.8 + i * 0.9) * (46 - i * 3); fill(lin(0, y - 50, W * 0.3, y + 110, hi, mix(bg, tone, 0.7)), () => { c.moveTo(0, H); for (let x = 0; x <= W; x += 6) c.lineTo(x, f(x)); c.lineTo(W, H) }) } },
      moon: () => { const g = c.createRadialGradient(170, 360, 10, 220, 430, 190); g.addColorStop(0, '#ffffff'); g.addColorStop(0.55, mid); g.addColorStop(1, tone); fill(lin(120, 560, 120, H, mix(bg, tone, 0.65), bg), () => c.ellipse(262, 590, 190, 26, 0, 0, TAU)); fill(g, () => c.arc(W / 2, 430, 150, 0, TAU)) },
      towers: () => { for (const k of [0, 1, 2]) for (let i = 0; i < 6; i++) { const w = 56 + rnd(i + k * 9) * 26, x = i * 82 - 40 + k * 28, y = 330 + k * 74 + rnd(i * 5 + k) * 90; fill(lin(0, y, 0, H, hi, mix(bg, tone, 0.2)), () => c.rect(x, y, w * 0.6, H)); fill(lin(0, y, 0, H, mix(bg, tone, 0.85), mid), () => c.rect(x + w * 0.6, y, w * 0.4, H)) } },
      hex: () => { const q = 48; for (let j = 4; j < 11; j++) for (let i = -1; i < 7; i++) { const x = i * q * 1.732 + (j % 2) * q * 0.866, y = j * q * 1.5, d = rnd(i * 13 + j * 7 + 40); fill(lin(x - q, y - q, x + q, y + q, mix(hi, bg, d), mix(bg, tone, 0.25 + d * 0.5)), () => { for (let k = 0; k < 6; k++) c.lineTo(x + Math.sin(k * TAU / 6) * (q - 1.5), y + Math.cos(k * TAU / 6) * (q - 1.5)) }) } },
      rings: () => { for (let i = 7; i >= 0; i--) { const q = 34 + i * 40, up = i % 2; fill(lin(W / 2 - q * 0.7, 450 - q * 0.7, W / 2 + q * 0.7, 450 + q * 0.7, up ? hi : mix(bg, tone, 0.7), up ? mix(bg, tone, 0.7) : hi), () => c.arc(W / 2, 450, q, 0, TAU)) } },
      portal: () => { for (let i = 7; i >= 0; i--) { const q = 26 * 1.36 ** i, x = W / 2 + (7 - i) * 3; fill(lin(x - q, 440 - q, x + q, 440 + q, mix(hi, tone, (7 - i) * 0.08), mix(bg, tone, 0.45 + (7 - i) * 0.07)), () => c.roundRect(x - q, 440 - q * 1.15, q * 2, q * 2.3, q)) } },
    }
    arts[art]()
    // Le haut, derrière les briques, reste calme ; le bas s'éclaircit pour détacher la raquette
    c.fillStyle = lin(0, 0, 0, H * 0.66, bg, bg + '00'); c.fillRect(0, 0, W, H * 0.66)
    c.fillStyle = lin(0, H * 0.72, 0, H, bg + '00', bg + 'cc'); c.fillRect(0, H * 0.7, W, H * 0.3)
    this.backdrop = o
  }

  /** Dessin gardé en mémoire : une ombre floue coûte trop cher pour être refaite à chaque image. L'origine est à (ox, oy). */
  stamp(key, w, h, ox, oy, paint) {
    let s = this.sprites.get(key)
    if (!s) { s = document.createElement('canvas'); s.width = Math.ceil(w * this.scale); s.height = Math.ceil(h * this.scale); const q = s.getContext('2d'); q.scale(this.scale, this.scale); q.translate(ox, oy); paint(q); this.sprites.set(key, s) }
    return s
  }
  /** Peint une forme avec son ombre douce, portée vers le bas à droite */
  cast(c, n, paint) {
    c.save(); c.shadowColor = mix(this.world.tone, DARK, 0.5) + '80'; c.shadowBlur = n * 1.6 * this.scale; c.shadowOffsetX = n * 0.5 * this.scale; c.shadowOffsetY = n * this.scale; paint(); c.restore()
  }
  put(s, x, y) { this.c.drawImage(s, x, y, s.width / this.scale, s.height / this.scale) }
  sprite(k) {
    const inks = this.world.inks, ink = k.ink || inks[k.row % inks.length]
    return this.stamp(`${k.type}${k.glyph ? k.glyph.text + (k.w | 0) : k.hp}${ink}`, k.w + 4, k.h + 4, 2, 2, (c) => brick(c, k, ink))
  }
  shadowOf(k) { return this.stamp(`shadow${k.glyph?.text || ''}${k.w | 0}`, k.w + 2 * PAD, k.h + 2 * PAD, PAD, PAD, (c) => this.cast(c, 6, () => shape(c, k, this.world.tone))) }
  inkOf(k) { return inkOf(k.type, k.ink || this.world.inks[k.row % this.world.inks.length]) }

  // ---- Effets
  shards(k, n = 9) {
    if (calm.matches) n = 3
    const col = this.inkOf(k)
    for (let i = 0; i < n && this.bits.length < 260; i++) this.bits.push({ x: k.x + Math.random() * k.w, y: k.y + Math.random() * k.h, vx: (Math.random() - 0.5) * 260, vy: -30 - Math.random() * 150, a: Math.random() * 6, va: (Math.random() - 0.5) * 12, s: 4 + Math.random() * 5, life: 0.45 + Math.random() * 0.45, col: i % 3 ? col : mix(col, '#ffffff', 0.6) })
  }
  wave(x, y, r, col = this.world.inks[0], w = 5) { this.waves.push({ x, y, r, col, w, t: 0 }) }
  word(text, x, y) { this.words.push({ text, x: Math.max(50, Math.min(W - 50, x)), y, t: 0 }) }
  jolt(n) { if (this.shaking && !calm.matches) this.shake = Math.max(this.shake, n) }

  react(e, game, say) {
    const k = e.b, cx = k ? k.x + k.w / 2 : e.x, cy = k ? k.y + k.h / 2 : e.y
    const on = {
      break: () => { this.shards(k); if (e.combo % 10 === 0) this.word(`${e.combo} ${say('streak')}`, cx, cy) },
      reveal: () => { this.wave(cx, cy, 34); this.shards(k, 5) },
      boom: () => { this.wave(cx, cy, 72, AMBER, 12); this.wave(cx, cy, 48, RED, 7); this.jolt(5) },
      zap: () => this.bolts.push({ ...e, t: 0 }),
      down: () => { this.wave(cx, cy, 30, AMBER, 8); this.shards({ x: cx - 8, y: cy - 8, w: 31, h: 16, type: 'n' }, 8) },
      hurt: () => { this.wave(cx, cy, 60, RED, 12); this.jolt(8) },
      paddle: () => { this.squash = 1 }, stick: () => { this.squash = 1 }, net: () => this.wave(cx, NET_Y, 40, GREEN, 4),
      unlock: () => { for (const b of game.bricks) if (b.type === 'l') this.wave(b.x + b.w / 2, b.y + b.h / 2, 22, undefined, 3) },
      take: () => { this.wave(game.paddle.x, PADDLE_Y + 6, 46, CAPS[e.kind].good ? GREEN : RED, 6) },
      heal: () => this.wave(cx, cy, 24, GREEN, 3), foam: () => this.wave(cx, cy, 14, undefined, 2), miss: () => this.jolt(4),
    }
    on[e.type]?.()
  }

  /** Les ombres des briques immobiles tiennent dans un seul calque, refait quand le mur change */
  drawShadows(g) {
    const still = (k) => k.solid && k.type !== 'm'
    let sig = 0; for (const k of g.bricks) if (still(k)) sig = (sig * 31 + k.x * 7 + k.y) % 1e9
    if (!this.floor || this.floor.width !== this.canvas.width || this.floor.height !== this.canvas.height || this.floor.world !== this.world) { this.floor = document.createElement('canvas'); this.floor.width = this.canvas.width; this.floor.height = this.canvas.height; this.floor.world = this.world; this.floorSig = null }
    if (this.floorSig !== sig) {
      this.floorSig = sig; const q = this.floor.getContext('2d'), z = this.scale; q.clearRect(0, 0, this.floor.width, this.floor.height)
      for (const k of g.bricks) if (still(k)) q.drawImage(this.shadowOf(k), Math.round((k.x - PAD) * z), Math.round((k.y - PAD) * z))
    }
    this.put(this.floor, 0, 0)
    for (const k of g.bricks) if (k.solid && !still(k)) this.put(this.shadowOf(k), k.x - PAD, k.y - PAD)
  }

  // ---- Une image
  draw(g, dt, { banner, hud = true } = {}) {
    const c = this.c; this.t += dt
    if (!this.backdrop) this.paintBackdrop()
    c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(this.backdrop, 0, 0)
    this.shake = Math.max(0, this.shake - dt * 22)
    c.setTransform(this.scale, 0, 0, this.scale, 0, 0)
    if (this.shake) c.translate((Math.random() - 0.5) * this.shake, (Math.random() - 0.5) * this.shake)

    // Toutes les ombres d'abord, pour qu'aucune ne tombe sur une brique voisine
    this.drawShadows(g)
    for (const k of g.bricks) {
      c.globalAlpha = k.solid ? 1 : 0.25; this.put(this.sprite(k), k.x - 2, k.y - 2)
      if (k.flash > 0) { c.globalAlpha = Math.min(0.75, k.flash * 7); c.save(); c.translate(k.x, k.y); shape(c, k, LIGHT); c.restore() }
    }
    c.globalAlpha = 1
    if (banner) this.banner(banner)

    if (g.net) { c.fillStyle = GREEN; c.fillRect(0, NET_Y - 1.5, W, 3) }
    this.drawPaddle(g, dt)

    c.fillStyle = RED; for (const s of g.shots) { c.beginPath(); c.roundRect(s.x - 2, s.y - 8, 4, 15, 2); c.fill() }
    for (const k of g.caps) this.put(this.stamp(`cap${k.kind}`, 72, 60, 36, 24, (q) => { this.cast(q, 5, () => capsule(q, k.kind, CAPS[k.kind].good)); capsule(q, k.kind, CAPS[k.kind].good) }), k.x - 36, k.y - 24 + Math.sin(k.t * 5) * 1.5)
    for (const f of g.foes) { this.ground(f.x, f.y, 10); c.save(); c.translate(f.x, f.y); foe(c, f, this.t); c.restore() }
    this.drawBalls(g)
    this.drawEffects(dt)
    if (hud) this.drawStatus(g)
  }

  /** Ombre portée d'un objet rond de rayon r */
  ground(x, y, r) { const s = this.stamp('ground', 60, 60, 30, 30, (q) => { const g = q.createRadialGradient(0, 0, 4, 0, 0, 28); g.addColorStop(0, mix(this.world.tone, DARK, 0.5) + '90'); g.addColorStop(1, mix(this.world.tone, DARK, 0.5) + '00'); q.fillStyle = g; q.fillRect(-30, -30, 60, 60) }), n = r * 4; this.c.drawImage(s, x - n / 2 + r * 0.45, y - n / 2 + r * 0.9, n, n) }

  drawPaddle(g, dt) {
    const c = this.c, p = g.paddle
    this.squash = Math.max(0, (this.squash || 0) - dt * 7)
    const w = Math.round(p.w)
    this.put(this.stamp(`paddle${w}`, w + 2 * PAD, PADDLE_H + 2 * PAD, PAD, PAD, (q) => this.cast(q, 7, () => { q.beginPath(); q.roundRect(2, 1, w - 4, PADDLE_H - 2, 6); q.fillStyle = this.world.tone; q.fill() })), p.x - w / 2 - PAD, PADDLE_Y - PAD)
    c.save(); c.translate(p.x + (p.stun > 0 ? Math.round(Math.sin(this.t * 60)) * 3 : 0), PADDLE_Y + this.squash * 3)
    if (g.kit.gun) for (const x of g.kit.gun === 2 ? [-p.w / 2 + 7, p.w / 2 - 7] : [0]) { c.fillStyle = RED; c.beginPath(); c.roundRect(x - 3, -7, 6, 10, 2); c.fill() }
    if (p.stun > 0) c.globalAlpha = 0.5
    this.paddle.draw(c, p.w, PADDLE_H)
    c.globalAlpha = 1
    if (g.magnet) for (const s of [-1, 1]) { c.fillStyle = RED; c.fillRect(s * p.w / 2 - 4, -3, 8, PADDLE_H + 4); c.fillStyle = STEEL; c.fillRect(s * p.w / 2 - 4, -3, 8, 4) }
    c.restore()
  }

  /** La balle laisse une traînée effilée */
  drawBalls(g) {
    const c = this.c, r = g.radius(), pw = g.fx.power
    const tint = { fire: '#ff5a1f', zap: '#149be0', foam: '#f56fae' }[pw] || this.ball.trail
    c.lineCap = 'butt'; c.strokeStyle = tint
    for (const b of g.balls) {
      let tr = this.trails.get(b); if (!tr) this.trails.set(b, tr = [])
      if (b.stuck) tr.length = 0; else tr.push(b.x, b.y)
      const max = pw ? 60 : 44; if (tr.length > max) tr.splice(0, tr.length - max)
      const n = tr.length / 2
      for (let i = 1; i < n; i++) { const f = i / n; c.globalAlpha = f * f * (pw ? 0.55 : 0.28); c.lineWidth = r * (pw ? 1.9 : 1.5) * f; c.beginPath(); c.moveTo(tr[i * 2 - 2], tr[i * 2 - 1]); c.lineTo(tr[i * 2], tr[i * 2 + 1]); c.stroke() }
      c.globalAlpha = 1
    }
    for (const b of this.trails.keys()) if (!g.balls.includes(b)) this.trails.delete(b)
    for (const b of g.balls) {
      this.ground(b.x, b.y, r)
      c.save(); c.translate(b.x, b.y)
      if (pw) { c.beginPath(); c.arc(0, 0, r + 2.5 + Math.sin(this.t * 20), 0, TAU); c.fillStyle = tint; c.fill() }
      c.scale(r / 10, r / 10); c.rotate(b.x / 24); this.ball.draw(c); c.restore()
    }
  }

  drawEffects(dt) {
    const c = this.c
    this.bits = this.bits.filter((b) => { b.life -= dt; b.vy += 420 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.a += b.va * dt; c.save(); c.globalAlpha = Math.min(1, b.life * 3.5); c.translate(b.x, b.y); c.rotate(b.a); c.fillStyle = b.col; c.beginPath(); c.roundRect(-b.s / 2, -b.s / 3, b.s, b.s * 0.66, 1); c.fill(); c.restore(); return b.life > 0 && b.y < H })
    this.waves = this.waves.filter((w) => { w.t += dt * 3; if (w.t >= 1) return false; const q = w.r * (1 - (1 - w.t) ** 3); c.beginPath(); c.arc(w.x, w.y, q, 0, TAU); c.lineWidth = w.w * (1 - w.t); c.strokeStyle = w.col; c.stroke(); return true })
    this.bolts = this.bolts.filter((b) => {
      b.t += dt * 5; if (b.t >= 1) return false
      c.globalAlpha = 1 - b.t; c.lineJoin = 'miter'
      for (const to of b.to) for (const [w, col] of [[6, LIGHT], [2.6, '#149be0']]) { c.beginPath(); c.moveTo(b.from.x, b.from.y); for (let i = 1; i < 4; i++) c.lineTo(b.from.x + (to.x - b.from.x) * i / 4 + (i % 2 ? 6 : -6), b.from.y + (to.y - b.from.y) * i / 4 + (i % 2 ? -5 : 5)); c.lineTo(to.x, to.y); c.lineWidth = w; c.strokeStyle = col; c.stroke() }
      c.globalAlpha = 1; return true
    })
    c.textAlign = 'center'; c.textBaseline = 'middle'
    this.words = this.words.filter((w) => { w.t += dt; if (w.t > 1) return false; c.globalAlpha = Math.min(1, (1 - w.t) * 3); c.font = `700 19px ${FONT}`; c.lineWidth = 5; c.lineJoin = 'round'; c.strokeStyle = this.world.bg; c.strokeText(w.text, w.x, w.y - w.t * 26); c.fillStyle = DARK; c.fillText(w.text, w.x, w.y - w.t * 26); c.globalAlpha = 1; return true })
  }

  banner({ title, line }) {
    const c = this.c; c.textAlign = 'center'; c.textBaseline = 'middle'
    c.lineJoin = 'round'; c.strokeStyle = this.world.bg; c.fillStyle = DARK
    c.font = `800 44px ${FONT}`; c.lineWidth = 10; c.strokeText(title, W / 2, 440); c.fillText(title, W / 2, 440)
    c.font = `500 16px ${FONT}`; c.lineWidth = 7; c.strokeText(line, W / 2, 478); c.fillText(line, W / 2, 478)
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
      const x = 5 + i * 32, y = 614, good = CAPS[kind].good, col = good ? GREEN : RED
      c.fillStyle = LIGHT; c.beginPath(); c.roundRect(x, y, 28, 22, 5); c.fill()
      sign(c, kind, x + 14, y + (left ? 9.2 : 11), left ? 0.72 : 0.8, col)
      if (left) { c.fillStyle = col; c.beginPath(); c.roundRect(x + 4, y + 17, 20 * left / BALL_TIME, 2, 1); c.fill() }
      if (n > 1) { c.fillStyle = DARK; c.beginPath(); c.arc(x + 24.5, y + 1.5, 6, 0, TAU); c.fill(); c.fillStyle = LIGHT; c.font = `700 10px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(n, x + 24.5, y + 2) }
    })
  }
}
