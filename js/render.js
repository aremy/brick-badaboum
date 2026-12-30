// Affichage d'une partie sur le canvas : décor, briques, ombres, effets.
import { W, H, PADDLE_Y, PADDLE_H, NET_Y } from './engine.js'
import { CAPS, BALL_TIME } from './catalog.js'
import { brick, capsule, foe, shape, sign, mix, inkOf, PADDLES, BALLS, LIGHT, DARK, RED, STEEL, AMBER, GREEN } from './draw.js'

const calm = matchMedia('(prefers-reduced-motion: reduce)')
const TAU = Math.PI * 2
const SWAY = 14 // course latérale du décor, de chaque côté
const PAD = 20 // place laissée autour d'une brique pour son ombre
const FONT = '"Funnel Display", sans-serif'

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

  /** Décor en lignes fines : un motif par monde, dessiné une seule fois. */
  paintBackdrop() {
    const o = document.createElement('canvas'); o.width = this.canvas.width + Math.round(SWAY * 2 * this.scale); o.height = this.canvas.height // plus large : le décor glisse avec la raquette
    const c = o.getContext('2d'), { bg, tone, art, shade } = this.world
    c.scale(o.width / W, this.scale)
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

  /** Dessin gardé en mémoire : une ombre floue coûte trop cher pour être refaite à chaque image. L'origine est à (ox, oy). */
  stamp(key, w, h, ox, oy, paint) {
    let s = this.sprites.get(key)
    if (!s) { s = document.createElement('canvas'); s.width = Math.ceil(w * this.scale); s.height = Math.ceil(h * this.scale); const q = s.getContext('2d'); q.scale(this.scale, this.scale); q.translate(ox, oy); paint(q); this.sprites.set(key, s) }
    return s
  }
  /** Peint une forme avec son ombre douce, portée vers le bas à droite */
  cast(c, n, paint) {
    c.save(); c.shadowColor = '#000000a0'; c.shadowBlur = n * 1.6 * this.scale; c.shadowOffsetX = n * 0.5 * this.scale; c.shadowOffsetY = n * this.scale; paint(); c.restore()
  }
  put(s, x, y) { this.c.drawImage(s, x, y, s.width / this.scale, s.height / this.scale) }
  sprite(k) {
    const inks = this.world.inks, ink = k.ink || inks[k.row % inks.length]
    return this.stamp(`${k.type}${k.glyph ? k.glyph.text + (k.w | 0) : k.hp}${ink}`, k.w + 4, k.h + 4, 2, 2, (c) => brick(c, k, ink))
  }
  shadowOf(k) { return this.stamp(`shadow${k.glyph?.text || ''}${k.w | 0}`, k.w + 2 * PAD, k.h + 2 * PAD, PAD, PAD, (c) => this.cast(c, 4, () => shape(c, k, this.world.tone))) }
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
  ground(x, y, r) { const s = this.stamp('ground', 60, 60, 30, 30, (q) => { const g = q.createRadialGradient(0, 0, 4, 0, 0, 28); g.addColorStop(0, '#00000080'); g.addColorStop(1, '#00000000'); q.fillStyle = g; q.fillRect(-30, -30, 60, 60) }), n = r * 4; this.c.drawImage(s, x - n / 2 + r * 0.45, y - n / 2 + r * 0.9, n, n) }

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
    this.words = this.words.filter((w) => { w.t += dt; if (w.t > 1) return false; c.globalAlpha = Math.min(1, (1 - w.t) * 3); c.font = `700 ${w.size * (1 + 0.5 * Math.max(0, 1 - w.t * 8))}px ${FONT}`; c.lineWidth = 5; c.lineJoin = 'round'; c.strokeStyle = this.world.bg; c.strokeText(w.text, w.x, w.y - w.t * 26); c.fillStyle = LIGHT; c.fillText(w.text, w.x, w.y - w.t * 26); c.globalAlpha = 1; return true })
  }

  banner({ title, line }) {
    const c = this.c; c.textAlign = 'center'; c.textBaseline = 'middle'
    c.lineJoin = 'round'; c.strokeStyle = this.world.bg; c.fillStyle = LIGHT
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
      const x = 5 + i * 32, y = 614, good = CAPS[kind].good, col = good ? LIGHT : RED
      c.fillStyle = this.world.tone; c.beginPath(); c.roundRect(x, y, 28, 22, 6); c.fill()
      sign(c, kind, x + 14, y + (left ? 9.2 : 11), left ? 0.72 : 0.8, col)
      if (left) { c.fillStyle = col; c.beginPath(); c.roundRect(x + 4, y + 17, 20 * left / BALL_TIME, 2, 1); c.fill() }
      if (n > 1) { c.fillStyle = LIGHT; c.beginPath(); c.arc(x + 24.5, y + 1.5, 6, 0, TAU); c.fill(); c.fillStyle = DARK; c.font = `700 10px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(n, x + 24.5, y + 2) }
    })
  }
}
