// Affichage d'une partie sur le canvas. Il est transparent : le décor est une image fixe posée dessous (frame.js).
// Règle de fluidité : aplats et traits seulement. Ni ombre, ni flou, ni dégradé, ni mélange, ni aplat plein écran.
import { W, H, PADDLE_Y, PADDLE_H, NET_Y } from './engine.js'
import { CAPS, BALL_TIME } from './catalog.js'
import { brick, capsule, foe, shape, sign, mix, inkOf, PADDLES, BALLS, LIGHT, RED, STEEL, AMBER, GREEN } from './draw.js'

const calm = matchMedia('(prefers-reduced-motion: reduce)')
const TAU = Math.PI * 2
const DIGITS = '0147+=<>'
const type = (px, weight = 600) => `${weight} ${px}px "Saira", sans-serif`
export const sharp = () => Math.min(2, devicePixelRatio || 1) // au-delà, on paie sans rien voir
/** Fait vivre une liste sans en créer une nouvelle à chaque image */
const sweep = (list, alive) => { let n = 0; for (let i = 0; i < list.length; i++) { const o = list[i]; if (alive(o)) list[n++] = o } list.length = n }

export class View {
  constructor(canvas) {
    this.canvas = canvas; this.c = canvas.getContext('2d')
    this.sprites = new Map(); this.trails = new Map(); this.paddle = PADDLES[0]; this.ball = BALLS[0]
    this.t = 0; this.lean = 0; this.scale = 1; this.held = -1; this.shaking = true; this.clear()
  }
  resize(px) {
    this.scale = px * sharp()
    this.canvas.width = Math.round(W * this.scale); this.canvas.height = Math.round(H * this.scale); this.sprites.clear()
  }
  theme(world) { this.world = world; this.sprites.clear() }
  clear() {
    this.bits = []; this.sparks = []; this.rings = []; this.boxes = []; this.marks = []; this.bolts = []; this.words = []; this.trails.clear()
    this.age = calm.matches ? 9 : 0; this.born = 1; this.fall = this.lastX = null; this.shake = this.streak = this.alarm = this.squash = this.hold = this.slow = this.seen = 0
  }
  wipe() { this.c.setTransform(1, 0, 0, 1, 0, 0); this.c.clearRect(0, 0, this.canvas.width, this.canvas.height) }

  /** Dessin gardé en mémoire. L'origine est à (ox, oy). */
  stamp(key, w, h, ox, oy, paint) {
    let s = this.sprites.get(key)
    if (!s) { s = document.createElement('canvas'); s.width = Math.ceil(w * this.scale); s.height = Math.ceil(h * this.scale); const q = s.getContext('2d'); q.scale(this.scale, this.scale); q.translate(ox, oy); paint(q); this.sprites.set(key, s) }
    return s
  }
  /** Posé pile sur les pixels de l'écran : net, et sans calcul de lissage */
  put(s, x, y) { const z = this.scale; this.c.drawImage(s, Math.round(x * z) / z, Math.round(y * z) / z, s.width / z, s.height / z) }
  inkOf(k) { return inkOf(k.type, k.ink || this.world.inks[k.row % this.world.inks.length]) }
  sprite(k) {
    const ink = k.ink || this.world.inks[k.row % this.world.inks.length]
    return this.stamp(`${k.type}${k.glyph ? k.glyph.text + (k.w | 0) : k.hp}${ink}`, k.w + 2, k.h + 2, 1, 1, (c) => brick(c, k, ink))
  }
  trail() { return this.ball.trail || this.world.inks[0] }

  // ---- Effets : chiffres, étincelles, contours. Rien ne fond : tout est net, bref, puis disparaît.
  digit(x, y, vx, vy, col, life) { if (this.bits.length < 150) this.bits.push({ x, y, vx, vy, col, life, n: Math.random() * 8 | 0 }) }
  /** Une brique se défait en chiffres qui tombent */
  crumble(k, n = 6) {
    if (calm.matches) return
    const col = this.inkOf(k)
    for (let i = 0; i < n; i++) this.digit(k.x + (i + 0.5) / n * k.w, k.y + Math.random() * k.h, (Math.random() - 0.5) * 110, -60 + Math.random() * 200, i % 3 ? col : LIGHT, 0.3 + Math.random() * 0.45)
  }
  spray(x, y, n, col, force = 420, dir = 0, wide = Math.PI) {
    if (calm.matches) return
    for (let i = 0; i < n && this.sparks.length < 90; i++) { const a = dir + (Math.random() - 0.5) * wide * 2, v = force * (0.4 + Math.random() * 0.8); this.sparks.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 0.1 + Math.random() * 0.18, col }) }
  }
  ring(x, y, r, col = this.world.inks[0], w = 2) { this.rings.push({ x, y, r, col, w, t: 0 }) }
  box(k, col) { if (this.boxes.length < 40) this.boxes.push({ x: k.x, y: k.y, w: k.w, h: k.h, col, t: 0 }) }
  word(text, x, y, size, col = LIGHT) { if (this.words.length > 7) this.words.shift(); this.words.push({ text, size, col, x: Math.max(60, Math.min(W - 60, x)), y, t: 0 }) }
  jolt(n) { if (this.shaking && !calm.matches) this.shake = Math.max(this.shake, n) }
  /** Un arrêt de deux images, qui donne du poids au choc */
  stop(n) { if (!calm.matches && this.t - this.held > 0.3) { this.hold = n; this.held = this.t } }
  /** Un choc écarte un instant les briques voisines */
  push(g, x, y, reach, force) {
    if (calm.matches) return
    for (const k of g.bricks) { const dx = k.x + k.w / 2 - x, dy = k.y + k.h / 2 - y, d = Math.hypot(dx, dy); if (d > 1 && d < reach) { const n = force * (1 - d / reach) / d; k.px = (k.px || 0) + dx * n; k.py = (k.py || 0) + dy * n } }
  }
  lost(x) {
    this.ring(x, H, 120, RED, 3); this.spray(x, H - 6, 22, RED, 620, -Math.PI / 2, 1.2)
    if (!calm.matches) for (let i = 0; i < 12; i++) this.digit(x, H - 10, (Math.random() - 0.5) * 420, -160 - Math.random() * 360, i % 3 ? this.trail() : RED, 0.4 + Math.random() * 0.4)
  }

  react(e, game, say) {
    const k = e.b, cx = k ? k.x + k.w / 2 : e.x, cy = k ? k.y + k.h / 2 : e.y, px = game.paddle.x, up = -Math.PI / 2
    const on = {
      break: () => {
        const col = this.inkOf(k), won = game.score - this.seen
        this.crumble(k, k.glyph ? 10 : 6); this.box(k, col); this.spray(cx, cy, 4, LIGHT, 480); this.push(game, cx, cy, 80, 6); this.jolt(1.4); this.streak = e.combo
        if (won > 0 && !k.glyph) this.word(`+${won}`, cx, cy, 13, col)
        if (e.combo >= 5 && e.combo % 5 === 0) { sweep(this.words, (w) => w.size < 20); this.word(`${e.combo} ${say('streak')}`, cx, cy - 20, Math.min(34, 20 + e.combo * 0.6)) }
      },
      hit: () => { if (!calm.matches) k.py = (k.py || 0) - 4; this.spray(cx, cy + k.h / 2, 5, this.inkOf(k), 360, -up, 1.3) },
      clank: () => this.spray(cx, k ? cy + k.h / 2 : cy, 6, LIGHT, 420, -up, 1.3),
      wall: () => { if (this.marks.length < 20) this.marks.push({ x: e.x, y: e.y, t: 0 }) },
      launch: () => this.spray(px, PADDLE_Y - 6, 8, LIGHT, 420, up, 0.7),
      reveal: () => { this.box(k, LIGHT); this.crumble(k, 3) },
      boom: () => { this.ring(cx, cy, 90, AMBER, 4); this.ring(cx, cy, 52, LIGHT, 2); this.spray(cx, cy, 18, AMBER, 900); this.push(game, cx, cy, 140, 17); this.jolt(9); this.stop(0.034) },
      zap: () => this.bolts.push({ ...e, t: 0 }),
      down: () => { this.ring(cx, cy, 44, AMBER, 3); this.spray(cx, cy, 14, AMBER, 640); this.jolt(4); this.word('+100', cx, cy, 18, AMBER) },
      hurt: () => { this.ring(cx, cy, 80, RED, 4); this.spray(cx, cy, 16, RED, 640); this.jolt(10); this.stop(0.05) },
      paddle: () => { this.squash = 1; this.streak = 0; this.spray(e.x, PADDLE_Y - 2, 5, LIGHT, 380, up, 1.3) },
      stick: () => { this.squash = 1; this.streak = 0 }, net: () => this.ring(cx, NET_Y, 40, GREEN),
      unlock: () => { for (const b of game.bricks) if (b.type === 'l') this.box(b, AMBER) },
      take: () => { const col = CAPS[e.kind].good ? GREEN : RED; this.box({ x: px - game.paddle.w / 2, y: PADDLE_Y, w: game.paddle.w, h: PADDLE_H }, col); this.spray(px, PADDLE_Y, 10, col, 460, up, 1.4) },
      heal: () => this.box(k, GREEN), foam: () => this.ring(cx, cy, 14),
      // Balle perdue : elle éclate en bas, la suivante surgit sur la raquette
      miss: () => { this.lost(e.x); this.jolt(8); this.alarm = 1; this.born = 0; this.streak = 0 },
      // Dernière brique : le temps ralentit
      won: () => { this.slow = calm.matches ? 0 : 0.42; this.ring(W / 2, 240, 300, undefined, 3); this.ring(W / 2, 240, 180, LIGHT) },
      // Partie perdue : le mur s'écroule et la raquette se brise
      over: () => { this.lost(e.x); this.jolt(14); this.alarm = 1; this.fall = 0; this.stop(0.07) },
    }
    on[e.type]?.(); this.seen = game.score
  }

  // ---- Une image
  draw(g, dt, { banner, hud = true } = {}) {
    const c = this.c; this.wipe(); this.t += dt; this.age += dt; this.born = Math.min(1, this.born + dt * 4)
    this.shake *= Math.exp(-dt * 12); if (this.shake < 0.15) this.shake = 0
    c.setTransform(this.scale, 0, 0, this.scale, (Math.random() - 0.5) * this.shake * this.scale, (Math.random() - 0.5) * this.shake * this.scale)

    if (this.alarm > 0) { this.alarm = Math.max(0, this.alarm - dt * 1.8); c.globalAlpha = this.alarm; c.fillStyle = RED; c.fillRect(0, H - 4, W, 4); c.globalAlpha = 1 }
    for (const m of this.marks) { const n = 26 * (1 - m.t); c.fillStyle = LIGHT; if (m.y === 0) c.fillRect(m.x - n, 0, n * 2, 2); else c.fillRect(m.x ? W - 2 : 0, m.y - n, 2, n * 2) }
    if (this.fall === null) this.drawWall(g, dt); else { this.fall += dt; this.collapse(g) }
    if (banner) this.banner(banner)
    if (g.net) { c.fillStyle = GREEN; c.fillRect(0, NET_Y - 1, W, 2) }
    if (this.fall === null || calm.matches) this.drawPaddle(g, dt); else this.snap(g)
    c.fillStyle = LIGHT; for (const s of g.shots) c.fillRect(s.x - 1.25, s.y - 9, 2.5, 18)
    for (const k of g.caps) this.put(this.stamp(`cap${k.kind}`, 48, 24, 24, 12, (q) => capsule(q, k.kind, CAPS[k.kind].good)), k.x - 24, k.y - 12)
    for (const f of g.foes) { c.save(); c.translate(f.x, f.y); foe(c, f, this.t); c.restore() }
    this.drawBalls(g); this.drawEffects(dt)
    if (hud) this.drawStatus(g)
  }

  drawWall(g, dt) {
    const c = this.c, settled = this.age > 0.7, still = Math.exp(-dt * 18)
    for (const k of g.bricks) {
      // Entrée en jeu : les briques tombent en place, en vague
      let y = k.y, a = 1
      if (!settled) { a = Math.max(0, Math.min(1, (this.age - (k.col + k.row * 1.6) * 0.014) / 0.26)); if (!a) continue; y -= (1 - a) ** 3 * 60 }
      if (k.px || k.py) { k.px = (k.px || 0) * still; k.py = (k.py || 0) * still; if (Math.abs(k.px) + Math.abs(k.py) < 0.1) k.px = k.py = 0 }
      if (!k.solid) a *= 0.22
      if (a !== 1) c.globalAlpha = a
      const x = k.x + (k.px || 0); y += k.py || 0; this.put(this.sprite(k), x - 1, y - 1)
      if (k.flash > 0) { c.save(); c.translate(x, y); shape(c, k, LIGHT); c.restore() }
      if (a !== 1) c.globalAlpha = 1
    }
  }

  drawPaddle(g, dt) {
    const c = this.c, p = g.paddle
    this.squash = Math.max(0, this.squash - dt * 8)
    if (dt && this.lastX !== null) this.lean += (Math.max(-1, Math.min(1, (p.x - this.lastX) / dt / 1800)) * 0.08 - this.lean) * Math.min(1, dt * 20)
    this.lastX = p.x
    c.save(); c.translate(p.x + (p.stun > 0 ? Math.round(Math.sin(this.t * 60)) * 3 : 0), PADDLE_Y + this.squash * 4)
    if (!calm.matches) { c.translate(0, PADDLE_H / 2); c.rotate(this.lean); c.translate(0, -PADDLE_H / 2) } // elle penche dans son élan
    c.fillStyle = LIGHT; if (g.kit.gun) for (const x of g.kit.gun === 2 ? [-p.w / 2 + 7, p.w / 2 - 7] : [0]) c.fillRect(x - 1.5, -8, 3, 9)
    if (p.stun > 0) c.globalAlpha = 0.45
    this.paddle.draw(c, p.w, PADDLE_H, this.world.inks[0]); c.globalAlpha = 1
    if (g.magnet) { c.fillStyle = RED; for (const s of [-1, 1]) c.fillRect(s * p.w / 2 - 3, -4, 6, PADDLE_H + 4) }
    c.restore()
  }

  /** Les briques lâchent rangée par rangée, celles du bas d'abord, et tombent en tournant */
  collapse(g) {
    const c = this.c, t = this.fall, low = Math.max(0, ...g.bricks.map((k) => k.row))
    for (const k of g.bricks) {
      if (calm.matches) { c.globalAlpha = Math.max(0, 1 - t * 2); this.put(this.sprite(k), k.x - 1, k.y - 1); continue }
      const luck = Math.sin(k.x * 12.9 + k.row * 78.2), d = Math.max(0, t - (low - k.row) * 0.026 - (luck + 1) * 0.05), y = k.y + 1050 * d * d
      if (y > H + 30) continue
      const shiver = d ? 0 : Math.sin(t * 90 + k.x) * 1.4
      c.globalAlpha = k.solid ? 1 : 0.22; c.save(); c.translate(k.x + k.w / 2 + shiver + luck * 60 * d, y + k.h / 2); c.rotate(luck * 2.4 * d); const s = this.sprite(k); c.drawImage(s, -k.w / 2 - 1, -k.h / 2 - 1, s.width / this.scale, s.height / this.scale); c.restore()
    }
    c.globalAlpha = 1
  }
  /** La raquette se casse en deux, chaque moitié bascule de son côté */
  snap(g) {
    const c = this.c, p = g.paddle, t = this.fall
    for (const s of [-1, 1]) {
      c.save(); c.translate(p.x + s * (p.w / 4 + 70 * t), PADDLE_Y + PADDLE_H / 2 - 190 * t + 620 * t * t); c.rotate(s * 3.4 * t)
      c.beginPath(); c.moveTo(-s * p.w / 4 - 3, -20); c.lineTo(-s * p.w / 4 + 3, 0); c.lineTo(-s * p.w / 4 - 3, 20); c.lineTo(s * p.w, 20); c.lineTo(s * p.w, -20); c.closePath(); c.clip()
      c.translate(-s * p.w / 4, -PADDLE_H / 2); this.paddle.draw(c, p.w, PADDLE_H, this.world.inks[0]); c.restore()
    }
  }

  /** La balle tire un ruban plein, effilé, qui garde les angles des rebonds */
  drawBalls(g) {
    const c = this.c, r = g.radius(), pw = g.fx.power, tint = { fire: '#ff6a2b', zap: '#58c8ff', foam: '#ff9ac6' }[pw] || this.trail()
    const max = 2 * (pw ? 26 : 16 + Math.min(12, this.streak)); c.fillStyle = tint; c.globalAlpha = pw ? 0.75 : 0.5
    for (const b of g.balls) {
      let tr = this.trails.get(b); if (!tr) this.trails.set(b, tr = [])
      if (b.stuck) { tr.length = 0; continue }
      tr.push(b.x, b.y); if (tr.length > max) tr.splice(0, tr.length - max)
      const n = tr.length / 2; if (n < 3) continue
      c.beginPath()
      for (let s = 1; s >= -1; s -= 2) for (let j = 0; j < n; j++) { const i = s > 0 ? j : n - 1 - j, a = Math.max(0, i - 1) * 2, e = Math.min(n - 1, i + 1) * 2, dx = tr[e] - tr[a], dy = tr[e + 1] - tr[a + 1], q = r * 0.8 * i / n * s / (Math.hypot(dx, dy) || 1); c.lineTo(tr[i * 2] - dy * q, tr[i * 2 + 1] + dx * q) }
      c.fill()
    }
    c.globalAlpha = 1
    for (const b of this.trails.keys()) if (!g.balls.includes(b)) this.trails.delete(b)
    for (const b of g.balls) {
      if (pw) { c.beginPath(); c.arc(b.x, b.y, r + 3, 0, TAU); c.fillStyle = tint; c.fill() }
      const z = r / 10 * (b.stuck ? Math.max(0.01, this.born) : 1); c.save(); c.translate(b.x, b.y); c.scale(z, z); c.rotate(b.x / 24); this.ball.draw(c); c.restore()
    }
  }

  drawEffects(dt) {
    const c = this.c, drag = Math.exp(-dt * 2.4); c.lineCap = 'butt'
    sweep(this.bits, (b) => (b.life -= dt) > 0 && (b.y += (b.vy += 900 * dt) * dt) < H)
    for (const b of this.bits) { b.x += b.vx * dt; const d = DIGITS[(b.n + b.life * 14 | 0) % 8]; this.put(this.stamp(`d${d}${b.col}`, 10, 12, 5, 6, (q) => { q.font = type(11, 700); q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillStyle = b.col; q.fillText(d, 0, 0.5) }), b.x - 5, b.y - 6) }
    sweep(this.sparks, (s) => (s.life -= dt) > 0); c.lineWidth = 1.4
    for (const s of this.sparks) { s.x += s.vx * dt; s.y += s.vy * dt; s.vx *= drag; s.vy *= drag; const n = Math.min(0.03, s.life * 0.2); c.strokeStyle = s.col; c.beginPath(); c.moveTo(s.x, s.y); c.lineTo(s.x - s.vx * n, s.y - s.vy * n); c.stroke() }
    sweep(this.marks, (m) => (m.t += dt * 6) < 1)
    // Contour d'une brique cassée, qui s'ouvre et s'amincit
    sweep(this.boxes, (b) => (b.t += dt * 6) < 1)
    for (const b of this.boxes) { const o = 9 * (1 - (1 - b.t) ** 2); c.strokeStyle = b.col; c.lineWidth = 2 * (1 - b.t); c.strokeRect(b.x - o, b.y - o, b.w + 2 * o, b.h + 2 * o) }
    sweep(this.rings, (w) => (w.t += dt * 3.4) < 1)
    for (const w of this.rings) { c.beginPath(); c.arc(w.x, w.y, w.r * (1 - (1 - w.t) ** 3), 0, TAU); c.lineWidth = w.w * (1 - w.t); c.strokeStyle = w.col; c.stroke() }
    sweep(this.bolts, (b) => (b.t += dt * 6) < 1); c.strokeStyle = LIGHT; c.lineJoin = 'miter'
    for (const b of this.bolts) for (const to of b.to) { c.lineWidth = 2.4 * (1 - b.t); c.beginPath(); c.moveTo(b.from.x, b.from.y); for (let i = 1; i < 4; i++) c.lineTo(b.from.x + (to.x - b.from.x) * i / 4 + (i % 2 ? 6 : -6), b.from.y + (to.y - b.from.y) * i / 4 + (i % 2 ? -5 : 5)); c.lineTo(to.x, to.y); c.stroke() }
    c.textAlign = 'center'; c.textBaseline = 'middle'
    sweep(this.words, (w) => (w.t += dt) < (w.size > 18 ? 0.8 : 0.45))
    for (const w of this.words) { const big = w.size > 18, s = this.stamp(`w${w.text}${w.size | 0}${w.col}`, w.text.length * w.size * 0.62 + 8, w.size * 1.3, (w.text.length * w.size * 0.62 + 8) / 2, w.size * 0.65, (q) => { q.font = type(w.size); q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillStyle = w.col; q.fillText(w.text, 0, 0) }), z = this.scale; this.put(s, w.x - s.width / z / 2, w.y - 24 * (1 - Math.exp(-w.t * 9)) - s.height / z / 2 - (big ? 4 : 0)) }
  }

  banner({ title, line }) {
    const c = this.c, a = calm.matches ? 1 : Math.min(1, this.age / 0.2), e = 1 - (1 - a) ** 3; c.textAlign = 'center'; c.textBaseline = 'middle'
    c.fillStyle = this.world.inks[0]; c.fillRect(W / 2 - 170 * e, 466, 340 * e, 1.5)
    c.globalAlpha = a; c.font = type(38, 500); c.fillStyle = LIGHT; c.fillText(title, W / 2, 440); c.font = type(15.5, 500); c.fillStyle = mix(this.world.inks[0], '#ffffff', 0.4); c.fillText(line, W / 2, 488); c.globalAlpha = 1
  }

  /** Effets en cours, sous la raquette. Le trait montre le temps qui reste ; sans trait, l'effet dure. */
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
      const x = 8 + i * 34, y = 612, col = CAPS[kind].good ? LIGHT : RED
      this.put(this.stamp(`s${kind}`, 24, 20, 12, 10, (q) => sign(q, kind, 0, 0, 0.8, col)), x, y)
      if (left) { c.fillStyle = col; c.fillRect(x + 2, y + 21, 20 * left / BALL_TIME, 1.5) }
      if (n > 1) { c.fillStyle = col; c.font = type(11); c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillText(n, x + 23, y + 4) }
    })
  }
}
