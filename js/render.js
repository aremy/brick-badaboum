// Affichage d'une partie sur le canvas : décor, briques, ombres, effets.
import { W, H, PADDLE_Y, PADDLE_H, NET_Y } from './engine.js'
import { CAPS, BALL_TIME } from './catalog.js'
import { brick, capsule, foe, shape, bevel, gloss, sign, mix, inkOf, PADDLES, BALLS, LIGHT, DARK, RED, STEEL, AMBER, GREEN } from './draw.js'

const calm = matchMedia('(prefers-reduced-motion: reduce)')
const TAU = Math.PI * 2
const SWAY = 14 // course latérale du décor, de chaque côté
const PAD = 20 // place laissée autour d'une brique pour son ombre
const TITLE = '"Russo One", sans-serif'

export class View {
  constructor(canvas) {
    this.canvas = canvas; this.c = canvas.getContext('2d')
    this.sprites = new Map(); this.bits = []; this.waves = []; this.bolts = []; this.words = []; this.trails = new Map()
    this.shake = 0; this.t = 0; this.age = 0; this.lean = 0; this.drift = 0; this.streak = 0; this.fall = null; this.alarm = 0; this.born = 1; this.scale = 1; this.paddle = PADDLES[0]; this.ball = BALLS[0]; this.shaking = true
  }
  resize(px) {
    this.scale = px * Math.min(3, devicePixelRatio || 1)
    this.canvas.width = Math.round(W * this.scale); this.canvas.height = Math.round(H * this.scale)
    this.sprites.clear(); this.backdrop = null
  }
  theme(world) { this.world = world; this.sprites.clear(); this.backdrop = null }
  clear() { this.bits = []; this.waves = []; this.bolts = []; this.words = []; this.trails.clear(); this.shake = 0; this.age = calm.matches ? 9 : 0; this.streak = 0; this.lastX = null; this.fall = null; this.alarm = 0; this.born = 1 }

  /** Décor : un carrelage en relief, un motif par monde, dessiné une seule fois. */
  paintBackdrop() {
    const o = document.createElement('canvas'); o.width = this.canvas.width + Math.round(SWAY * 2 * this.scale); o.height = this.canvas.height // plus large : le décor glisse avec la raquette
    const c = o.getContext('2d'), { bg, tone, art, shade } = this.world
    c.scale(o.width / W, this.scale)
    const hi = mix(bg, tone, 0.62), mid = mix(bg, tone, 0.24), lo = mix(bg, '#000000', 0.55)
    c.fillStyle = bg; c.fillRect(0, 0, W, H)
    /** Une forme fermée en relief : ombre décalée, arête claire, face en dégradé */
    const tile = (x, y, q, path, up = 1) => {
      const g = c.createLinearGradient(x - q, y - q, x + q, y + q); g.addColorStop(0, up > 0 ? mix(bg, tone, 0.36) : lo); g.addColorStop(1, up > 0 ? mix(bg, '#000000', 0.12) : mid)
      for (const [d, col] of [[1.6, lo], [-1.2, hi]]) { c.save(); c.translate(x + d * up, y + d * up); c.beginPath(); path(); c.closePath(); c.fillStyle = col; c.fill(); c.restore() }
      c.save(); c.translate(x, y); c.beginPath(); path(); c.closePath(); c.fillStyle = g; c.fill(); c.restore()
    }
    const grid = (sx, sy, fn, shift = 0) => { for (let j = -1; j * sy < H + sy; j++) for (let i = -1; i * sx < W + sx; i++) fn(i * sx + (j & 1 ? shift : 0), j * sy, i, j) }
    const poly = (n, q, a = 0) => () => { for (let k = 0; k < n; k++) c.lineTo(Math.sin(a + k * TAU / n) * q, Math.cos(a + k * TAU / n) * q) }
    const box = (w, h) => () => c.rect(-w / 2, -h / 2, w, h)
    const dot = (q) => () => c.arc(0, 0, q, 0, TAU)
    const arts = {
      grid: () => grid(55, 53.3, (x, y) => { tile(x + 27, y + 27, 26, box(50, 48)); tile(x + 27, y + 27, 9, dot(7), -1) }),
      rays: () => grid(44, 44, (x, y) => { tile(x + 22, y + 22, 22, poly(4, 21)); tile(x, y, 8, poly(4, 8), -1) }),
      circuit: () => grid(88, 44, (x, y) => { tile(x + 44, y + 22, 44, box(84, 40)); for (const s of [-1, 1]) for (const t of [-1, 1]) tile(x + 44 + s * 35, y + 22 + t * 13, 4, dot(3), -1) }, 44),
      crew: () => { for (let j = 16; j >= -1; j--) for (let i = -1; i < 10; i++) tile(i * 49 + (j & 1 ? 24.5 : 0), j * 42, 27, dot(27)) },
      scope: () => grid(40, 40, (x, y, i, j) => { const f = (i + j) & 1; for (let k = 0; k < 3; k++) tile(x + 20 + (f ? 0 : (k - 1) * 13), y + 20 + (f ? (k - 1) * 13 : 0), 20, f ? box(38, 10) : box(10, 38)) }),
      moon: () => grid(55, 55, (x, y) => { tile(x + 27, y + 27, 26, dot(25)); tile(x + 27, y + 27, 18, dot(17), -1); tile(x, y, 7, poly(4, 9)) }),
      city: () => grid(73.4, 40, (x, y) => tile(x + 36, y + 20, 36, box(70, 36)), 36.7),
      hex: () => { const q = 31; grid(q * 1.732, q * 1.5, (x, y) => tile(x, y, q, poly(6, q - 1.6)), q * 0.866) },
      discs: () => grid(62.9, 64, (x, y) => { tile(x + 31, y + 32, 30, box(58, 59)); tile(x + 31, y + 32, 20, dot(20), -1); tile(x + 31, y + 32, 11, dot(11)) }),
      tunnel: () => grid(62.9, 54, (x, y, i, j) => { const f = (i + j) & 1; tile(x + 31, y + (f ? 34 : 20), 34, poly(3, 33, f ? Math.PI : 0)) }),
    }
    arts[art]()
    // Assombri vers les bords et en bas, pour que le jeu reste devant
    const v = c.createRadialGradient(W / 2, H * 0.42, 90, W / 2, H * 0.45, 460); v.addColorStop(0, shade + '55'); v.addColorStop(1, shade + 'e8'); c.fillStyle = v; c.fillRect(0, 0, W, H)
    this.backdrop = o
  }
  /** Le décor seul, sous les écrans de menu */
  plain() { if (!this.backdrop) this.paintBackdrop(); const c = this.c; c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(this.backdrop, Math.round(-SWAY * this.scale), 0) }

  /** Dessin gardé en mémoire : une ombre floue coûte trop cher pour être refaite à chaque image. L'origine est à (ox, oy). */
  stamp(key, w, h, ox, oy, paint) {
    let s = this.sprites.get(key)
    if (!s) { s = document.createElement('canvas'); s.width = Math.ceil(w * this.scale); s.height = Math.ceil(h * this.scale); const q = s.getContext('2d'); q.scale(this.scale, this.scale); q.translate(ox, oy); paint(q); this.sprites.set(key, s) }
    return s
  }
  /** Peint une forme avec son ombre portée, nette et décalée vers le bas à droite */
  cast(c, n, paint) {
    c.save(); c.shadowColor = '#000000a8'; c.shadowBlur = 1.5 * this.scale; c.shadowOffsetX = n * this.scale; c.shadowOffsetY = n * 1.15 * this.scale; paint(); c.restore()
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
    for (let i = 0; i < n && this.bits.length < 260; i++) this.bits.push({ x: k.x + Math.random() * k.w, y: k.y + Math.random() * k.h, vx: (Math.random() - 0.5) * 420, vy: -40 - Math.random() * 230, a: Math.random() * 6, va: (Math.random() - 0.5) * 12, s: 4 + Math.random() * 5, life: 0.45 + Math.random() * 0.45, col: i % 3 ? col : mix(col, '#ffffff', 0.6) })
  }
  wave(x, y, r, col = this.world.inks[0], w = 5) { this.waves.push({ x, y, r, col, w, t: 0 }) }
  word(text, x, y, size = 19) { this.words.push({ text, size, x: Math.max(50, Math.min(W - 50, x)), y, t: 0 }) }
  jolt(n) { if (this.shaking && !calm.matches) this.shake = Math.max(this.shake, n) }

  /** Un choc écarte un instant les briques voisines */
  push(g, x, y, reach, force) {
    if (calm.matches) return
    for (const k of g.bricks) { const dx = k.x + k.w / 2 - x, dy = k.y + k.h / 2 - y, d = Math.hypot(dx, dy); if (d > 1 && d < reach) { const n = force * (1 - d / reach) / d; k.px = (k.px || 0) + dx * n; k.py = (k.py || 0) + dy * n } }
  }

  lost(x) {
    this.wave(x, H - 6, 80, RED, 10); this.wave(x, H - 6, 46, LIGHT, 5)
    for (let i = 0; i < (calm.matches ? 4 : 16); i++) this.bits.push({ x, y: H - 8, vx: (Math.random() - 0.5) * 380, vy: -160 - Math.random() * 300, a: Math.random() * 6, va: (Math.random() - 0.5) * 14, s: 4 + Math.random() * 4, life: 0.5 + Math.random() * 0.4, col: i % 3 ? this.ball.trail : RED })
  }

  react(e, game, say) {
    const k = e.b, cx = k ? k.x + k.w / 2 : e.x, cy = k ? k.y + k.h / 2 : e.y
    const on = {
      break: () => { this.shards(k, 11); this.push(game, cx, cy, 76, 5); this.streak = e.combo; if (e.combo >= 5 && e.combo % 5 === 0) { this.word(`${e.combo} ${say('streak')}`, cx, cy, Math.min(34, 17 + e.combo * 0.7)); this.wave(cx, cy, 34 + Math.min(40, e.combo), undefined, 4) } },
      hit: () => { if (!calm.matches) { k.py = (k.py || 0) - 3 } },
      reveal: () => { this.wave(cx, cy, 34); this.shards(k, 5) },
      boom: () => { this.wave(cx, cy, 72, AMBER, 12); this.wave(cx, cy, 48, RED, 7); this.push(game, cx, cy, 130, 14); this.jolt(7) },
      zap: () => this.bolts.push({ ...e, t: 0 }),
      down: () => { this.wave(cx, cy, 30, AMBER, 8); this.shards({ x: cx - 8, y: cy - 8, w: 31, h: 16, type: 'n' }, 8) },
      hurt: () => { this.wave(cx, cy, 60, RED, 12); this.jolt(8) },
      paddle: () => { this.squash = 1; this.streak = 0 }, stick: () => { this.squash = 1; this.streak = 0 }, net: () => this.wave(cx, NET_Y, 40, GREEN, 4),
      unlock: () => { for (const b of game.bricks) if (b.type === 'l') this.wave(b.x + b.w / 2, b.y + b.h / 2, 22, undefined, 3) },
      take: () => { this.wave(game.paddle.x, PADDLE_Y + 6, 46, CAPS[e.kind].good ? GREEN : RED, 6) },
      heal: () => this.wave(cx, cy, 24, GREEN, 3), foam: () => this.wave(cx, cy, 14, undefined, 2), // Balle perdue : elle éclate en bas, la suivante surgit sur la raquette
      miss: () => { this.lost(e.x); this.jolt(6); this.alarm = 1; this.born = 0; this.streak = 0 },
      // Partie perdue : le mur s'écroule et la raquette se brise
      over: () => { this.lost(e.x); this.jolt(13); this.alarm = 1; this.fall = 0; this.wave(e.x, H, 420, RED, 14) },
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
    c.setTransform(1, 0, 0, 1, 0, 0)
    if (!calm.matches) this.drift += ((g.paddle.x / W - 0.5) * -2 * SWAY - this.drift) * Math.min(1, dt * 6)
    c.drawImage(this.backdrop, Math.round((this.drift - SWAY) * this.scale), 0)
    this.shake = Math.max(0, this.shake - dt * 22)
    c.setTransform(this.scale, 0, 0, this.scale, 0, 0)
    if (this.shake) c.translate((Math.random() - 0.5) * this.shake, (Math.random() - 0.5) * this.shake)

    // Toutes les ombres d'abord, pour qu'aucune ne tombe sur une brique voisine
    this.age += dt; this.born = Math.min(1, this.born + dt * 3)
    const settled = this.age > 0.8, calmDown = Math.exp(-dt * 16)
    c.globalAlpha = settled ? Math.min(1, (this.age - 0.8) * 6) : 0; if (settled && this.fall === null) this.drawShadows(g)
    if (this.fall !== null) { this.fall += dt; this.collapse(g) } else    for (const k of g.bricks) {
      // Entrée en jeu : les briques tombent en place, en vague
      const a = settled ? 1 : Math.max(0, Math.min(1, (this.age - (k.col + k.row * 1.6) * 0.016) / 0.32)), ease = 1 - (1 - a) ** 3
      if (k.px || k.py) { k.px = (k.px || 0) * calmDown; k.py = (k.py || 0) * calmDown; if (Math.abs(k.px) + Math.abs(k.py) < 0.1) k.px = k.py = 0 }
      c.globalAlpha = (k.solid ? 1 : 0.25) * a; this.put(this.sprite(k), k.x - 2 + (k.px || 0), k.y - 2 + (k.py || 0) - (1 - ease) * 60)
      if (k.flash > 0) { c.globalAlpha = Math.min(0.75, k.flash * 7); c.save(); c.translate(k.x, k.y); shape(c, k, LIGHT); c.restore() }
    }
    c.globalAlpha = 1
    if (this.alarm > 0) { this.alarm = Math.max(0, this.alarm - dt * 1.8); const a = c.createLinearGradient(0, H, 0, H - 230); a.addColorStop(0, RED); a.addColorStop(1, RED + '00'); c.globalAlpha = this.alarm ** 2 * 0.55; c.fillStyle = a; c.fillRect(0, H - 230, W, 230); c.globalAlpha = 1 }
    if (banner) this.banner(banner)

    if (g.net) { c.fillStyle = GREEN; c.fillRect(0, NET_Y - 1.5, W, 3) }
    if (this.fall === null || calm.matches) this.drawPaddle(g, dt); else this.snap(g)

    c.fillStyle = RED; for (const s of g.shots) { c.beginPath(); c.roundRect(s.x - 2, s.y - 8, 4, 15, 2); c.fill() }
    for (const k of g.caps) this.put(this.stamp(`cap${k.kind}`, 72, 60, 36, 24, (q) => { this.cast(q, 5, () => capsule(q, k.kind, CAPS[k.kind].good)); capsule(q, k.kind, CAPS[k.kind].good) }), k.x - 36, k.y - 24 + Math.sin(k.t * 5) * 1.5)
    for (const f of g.foes) { this.ground(f.x, f.y, 10); c.save(); c.translate(f.x, f.y); foe(c, f, this.t); c.restore() }
    this.drawBalls(g)
    this.drawEffects(dt)
    if (hud) this.drawStatus(g)
  }

  /** Ombre portée d'un objet rond de rayon r */
  ground(x, y, r) { const s = this.stamp('ground', 60, 60, 30, 30, (q) => { const g = q.createRadialGradient(0, 0, 4, 0, 0, 28); g.addColorStop(0, '#000000b0'); g.addColorStop(0.42, '#000000a0'); g.addColorStop(0.62, '#00000000'); g.addColorStop(1, '#00000000'); q.fillStyle = g; q.fillRect(-30, -30, 60, 60) }), n = r * 4; this.c.drawImage(s, x - n / 2 + 6, y - n / 2 + 7, n, n) }

  drawPaddle(g, dt) {
    const c = this.c, p = g.paddle
    this.squash = Math.max(0, (this.squash || 0) - dt * 7)
    const w = Math.round(p.w)
    this.put(this.stamp(`paddle${w}`, w + 2 * PAD, PADDLE_H + 2 * PAD, PAD, PAD, (q) => this.cast(q, 7, () => { q.beginPath(); q.roundRect(2, 1, w - 4, PADDLE_H - 2, 6); q.fillStyle = this.world.tone; q.fill() })), p.x - w / 2 - PAD, PADDLE_Y - PAD)
    c.save(); c.translate(p.x + (p.stun > 0 ? Math.round(Math.sin(this.t * 60)) * 3 : 0), PADDLE_Y + this.squash * 4)
    // La raquette penche dans son élan
    if (dt && this.lastX !== null) this.lean += (Math.max(-1, Math.min(1, (p.x - this.lastX) / dt / 1800)) * 0.09 - this.lean) * Math.min(1, dt * 18)
    this.lastX = p.x; if (!calm.matches) { c.translate(0, PADDLE_H / 2); c.rotate(this.lean); c.scale(1 + this.squash * 0.05, 1 - this.squash * 0.18); c.translate(0, -PADDLE_H / 2) }
    if (g.kit.gun) for (const x of g.kit.gun === 2 ? [-p.w / 2 + 7, p.w / 2 - 7] : [0]) { c.fillStyle = RED; c.beginPath(); c.roundRect(x - 3, -7, 6, 10, 2); c.fill() }
    if (p.stun > 0) c.globalAlpha = 0.5
    this.paddle.draw(c, p.w, PADDLE_H)
    c.globalAlpha = 1
    if (g.magnet) for (const s of [-1, 1]) { c.fillStyle = RED; c.fillRect(s * p.w / 2 - 4, -3, 8, PADDLE_H + 4); c.fillStyle = STEEL; c.fillRect(s * p.w / 2 - 4, -3, 8, 4) }
    c.restore()
  }

  /** Les briques lâchent rangée par rangée, celles du bas d'abord, et tombent en tournant */
  collapse(g) {
    const c = this.c, t = this.fall, low = Math.max(0, ...g.bricks.map((k) => k.row))
    for (const k of g.bricks) {
      if (calm.matches) { c.globalAlpha = Math.max(0, 1 - t * 2); this.put(this.sprite(k), k.x - 2, k.y - 2); continue }
      const luck = Math.sin(k.x * 12.9 + k.row * 78.2), d = Math.max(0, t - (low - k.row) * 0.026 - (luck + 1) * 0.05), y = k.y + 1050 * d * d
      if (y > H + 30) continue
      const shiver = d ? 0 : Math.sin(t * 90 + k.x) * 1.4
      c.globalAlpha = k.solid ? 1 : 0.25; c.save(); c.translate(k.x + k.w / 2 + shiver + luck * 60 * d, y + k.h / 2); c.rotate(luck * 2.4 * d); this.put(this.sprite(k), -k.w / 2 - 2, -k.h / 2 - 2); c.restore()
    }
    c.globalAlpha = 1
  }
  /** La raquette se casse en deux, chaque moitié bascule de son côté */
  snap(g) {
    const c = this.c, p = g.paddle, t = this.fall
    for (const s of [-1, 1]) {
      c.save(); c.translate(p.x + s * (p.w / 4 + 70 * t), PADDLE_Y + PADDLE_H / 2 - 190 * t + 620 * t * t); c.rotate(s * 3.4 * t)
      c.beginPath(); c.moveTo(-s * p.w / 4 - 3, -20); c.lineTo(-s * p.w / 4 + 3, 0); c.lineTo(-s * p.w / 4 - 3, 20); c.lineTo(s * p.w, 20); c.lineTo(s * p.w, -20); c.closePath(); c.clip()
      c.translate(-s * p.w / 4, -PADDLE_H / 2); this.paddle.draw(c, p.w, PADDLE_H); c.restore()
    }
  }

  /** La balle laisse une traînée effilée */
  drawBalls(g) {
    const c = this.c, r = g.radius(), pw = g.fx.power
    const tint = { fire: '#ff5a1f', zap: '#7cc8e8', foam: '#f0a3c4' }[pw] || this.ball.trail
    c.lineCap = 'butt'; c.strokeStyle = tint
    for (const b of g.balls) {
      let tr = this.trails.get(b); if (!tr) this.trails.set(b, tr = [])
      if (b.stuck) tr.length = 0; else tr.push(b.x, b.y)
      const hot = Math.min(1, this.streak / 12), max = pw ? 60 : 36 + Math.round(hot * 14) * 2; if (tr.length > max) tr.splice(0, tr.length - max)
      const n = tr.length / 2
      for (let i = 1; i < n; i++) { const f = i / n; c.globalAlpha = f * f * (pw ? 0.6 : 0.4 + hot * 0.3); c.lineWidth = r * (pw ? 1.9 : 1.5 + hot * 0.4) * f; c.beginPath(); c.moveTo(tr[i * 2 - 2], tr[i * 2 - 1]); c.lineTo(tr[i * 2], tr[i * 2 + 1]); c.stroke() }
      c.globalAlpha = 1
    }
    for (const b of this.trails.keys()) if (!g.balls.includes(b)) this.trails.delete(b)
    for (const b of g.balls) {
      this.ground(b.x, b.y, r)
      c.save(); c.translate(b.x, b.y)
      if (pw) { c.beginPath(); c.arc(0, 0, r + 2.5 + Math.sin(this.t * 20), 0, TAU); c.fillStyle = tint; c.fill() }
      if (!b.stuck && !calm.matches) { const v = Math.atan2(b.vy, b.vx), z = Math.min(0.2, g.speed(b) / 3200); c.rotate(v); c.scale(1 + z, 1 - z * 0.7); c.rotate(-v) }
      if (b.stuck && this.born < 1) { const n = this.born, z = calm.matches ? 1 : 1 + 2.7 * (n - 1) ** 3 + 1.7 * (n - 1) ** 2; c.scale(Math.max(0.01, z), Math.max(0.01, z)) }
      c.scale(r / 10, r / 10); c.rotate(b.x / 24); this.ball.draw(c); c.restore()
      const n = r * 2.2 * (b.stuck ? Math.max(0.01, this.born) : 1); c.drawImage(this.stamp('gloss', 44, 44, 22, 22, (q) => { q.scale(2, 2); gloss(q) }), b.x - n / 2, b.y - n / 2, n, n)
    }
  }

  drawEffects(dt) {
    const c = this.c
    this.bits = this.bits.filter((b) => { b.life -= dt; b.vy += 760 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.a += b.va * dt; c.save(); c.globalAlpha = Math.min(1, b.life * 3.5); c.translate(b.x, b.y); c.rotate(b.a); c.fillStyle = b.col; c.beginPath(); c.roundRect(-b.s / 2, -b.s / 3, b.s, b.s * 0.66, 1); c.fill(); c.restore(); return b.life > 0 && b.y < H })
    this.waves = this.waves.filter((w) => { w.t += dt * 3; if (w.t >= 1) return false; const q = w.r * (1 - (1 - w.t) ** 3); c.beginPath(); c.arc(w.x, w.y, q, 0, TAU); c.lineWidth = w.w * (1 - w.t); c.strokeStyle = w.col; c.stroke(); return true })
    this.bolts = this.bolts.filter((b) => {
      b.t += dt * 5; if (b.t >= 1) return false
      c.globalAlpha = 1 - b.t; c.lineJoin = 'miter'
      for (const to of b.to) for (const [w, col] of [[6, '#4f9fc4'], [2.4, LIGHT]]) { c.beginPath(); c.moveTo(b.from.x, b.from.y); for (let i = 1; i < 4; i++) c.lineTo(b.from.x + (to.x - b.from.x) * i / 4 + (i % 2 ? 6 : -6), b.from.y + (to.y - b.from.y) * i / 4 + (i % 2 ? -5 : 5)); c.lineTo(to.x, to.y); c.lineWidth = w; c.strokeStyle = col; c.stroke() }
      c.globalAlpha = 1; return true
    })
    c.textAlign = 'center'; c.textBaseline = 'middle'
    this.words = this.words.filter((w) => { w.t += dt; if (w.t > 1) return false; c.globalAlpha = Math.min(1, (1 - w.t) * 3); c.font = `${w.size * (1 + 0.5 * Math.max(0, 1 - w.t * 8))}px ${TITLE}`; c.lineWidth = 5; c.lineJoin = 'round'; c.strokeStyle = this.world.bg; c.strokeText(w.text, w.x, w.y - w.t * 26); c.fillStyle = LIGHT; c.fillText(w.text, w.x, w.y - w.t * 26); c.globalAlpha = 1; return true })
  }

  banner({ title, line }) {
    const c = this.c; c.textAlign = 'center'; c.textBaseline = 'middle'
    c.font = `46px ${TITLE}`
    for (const [d, col] of [[4, '#000c'], [2, mix(this.world.inks[0], '#000000', 0.6)], [-1.2, '#fff']]) { c.fillStyle = col; c.fillText(title, W / 2 + d, 440 + d) }
    const g = c.createLinearGradient(0, 420, 0, 460); g.addColorStop(0, '#fff'); g.addColorStop(0.5, this.world.inks[0]); g.addColorStop(1, mix(this.world.inks[0], '#000000', 0.25)); c.fillStyle = g; c.fillText(title, W / 2, 440)
    if (this.t % 1 < 0.72) { c.font = '600 18px "Saira Semi Condensed", sans-serif'; c.fillStyle = '#000c'; c.fillText(line, W / 2 + 1.5, 481.5); c.fillStyle = LIGHT; c.fillText(line, W / 2, 480) }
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
      const x = 5 + i * 32, y = 614, good = CAPS[kind].good, col = good ? LIGHT : '#ffb3ab'
      bevel(c, x, y, 28, 22, good ? '#3a4657' : '#6b1a20', 2)
      sign(c, kind, x + 14, y + (left ? 9.2 : 11), left ? 0.72 : 0.8, col)
      if (left) { c.fillStyle = col; c.beginPath(); c.roundRect(x + 4, y + 17, 20 * left / BALL_TIME, 2, 1); c.fill() }
      if (n > 1) { c.fillStyle = LIGHT; c.beginPath(); c.arc(x + 24.5, y + 1.5, 6, 0, TAU); c.fill(); c.fillStyle = DARK; c.font = `10px ${TITLE}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(n, x + 24.5, y + 2) }
    })
  }
}
