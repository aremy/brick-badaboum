// Affichage d'une partie sur le canvas : décor, briques, ombres, effets.
import { W, H, PADDLE_Y, PADDLE_H, NET_Y } from './engine.js'
import { CAPS, BALL_TIME } from './catalog.js'
import { terrain, CELL } from './terrain.js'
import { brick, capsule, foe, shape, block, gloss, sign, mix, inkOf, PADDLES, BALLS, LIGHT, DARK, RED, STEEL, AMBER, GREEN, MINT } from './draw.js'

const calm = matchMedia('(prefers-reduced-motion: reduce)')
const TAU = Math.PI * 2
const SWAY = 14 // course latérale du décor, de chaque côté
const edge = (k) => (k.glyph ? 8 : 1) // marge du dessin d'une brique : l'épaisseur des lettres du titre dépasse
const PAD = 20 // place laissée autour d'une brique pour son ombre
const FACE = '"Saira", sans-serif'
// Un canvas ne connaît la largeur des lettres que par mot-clé
const type = (px, weight = 800) => `${weight} condensed ${px}px ${FACE}`

export class View {
  constructor(canvas) {
    this.canvas = canvas; this.c = canvas.getContext('2d')
    this.sprites = new Map(); this.bits = []; this.sparks = []; this.lights = []; this.waves = []; this.bolts = []; this.words = []; this.trails = new Map(); this.kick = 0; this.blaze = 0; this.hold = 0; this.slow = 0; this.held = -1; this.thrift = false
    this.shake = 0; this.t = 0; this.age = 0; this.lean = 0; this.drift = 0; this.streak = 0; this.fall = null; this.alarm = 0; this.born = 1; this.scale = 1; this.paddle = PADDLES[0]; this.ball = BALLS[0]; this.shaking = true
  }
  resize(px) {
    this.scale = px * Math.min(3, devicePixelRatio || 1)
    this.canvas.width = Math.round(W * this.scale); this.canvas.height = Math.round(H * this.scale)
    this.sprites.clear(); this.backdrop = null
  }
  theme(world) { this.world = world; this.sprites.clear(); this.backdrop = null }
  clear() { this.bits = []; this.sparks = []; this.lights = []; this.kick = this.blaze = this.hold = this.slow = 0; this.seen = 0; this.waves = []; this.bolts = []; this.words = []; this.trails.clear(); this.shake = 0; this.age = calm.matches ? 9 : 0; this.streak = 0; this.lastX = null; this.fall = null; this.alarm = 0; this.born = 1 }

  /** Décor : un sol en cubes, un relief par monde, dessiné une seule fois. */
  paintBackdrop() {
    const o = document.createElement('canvas'); o.width = this.canvas.width + Math.round(SWAY * 2 * this.scale); o.height = this.canvas.height // plus large : le décor glisse avec la raquette
    const c = o.getContext('2d'), { shade } = this.world
    c.fillStyle = shade; c.fillRect(0, 0, o.width, o.height); c.scale(this.scale, this.scale); terrain(c, this.world, { x: 0, y: 0, w: W + SWAY * 2, h: H })
    const v = c.createRadialGradient(W / 2, H * 0.4, 60, W / 2, H * 0.45, 440); v.addColorStop(0, shade + '20'); v.addColorStop(1, shade + 'c4'); c.fillStyle = v; c.fillRect(0, 0, W + SWAY * 2, H)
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
    c.save(); c.shadowColor = '#000000a8'; c.shadowBlur = 5 * this.scale; c.shadowOffsetY = n * 1.2 * this.scale; paint(); c.restore()
  }
  put(s, x, y) { this.c.drawImage(s, x, y, s.width / this.scale, s.height / this.scale) }
  sprite(k) {
    const inks = this.world.inks, ink = k.ink || inks[k.row % inks.length]
    return this.stamp(`${k.type}${k.glyph ? k.glyph.text + (k.w | 0) : k.hp}${ink}`, k.w + 2 * edge(k), k.h + 2 * edge(k), edge(k), edge(k), (c) => brick(c, k, ink))
  }
  shadowOf(k) { return this.stamp(`shadow${k.glyph?.text || ''}${k.w | 0}`, k.w + 2 * PAD, k.h + 2 * PAD, PAD, PAD, (c) => this.cast(c, 6, () => shape(c, k, this.world.tone))) }
  inkOf(k) { return inkOf(k.type, k.ink || this.world.inks[k.row % this.world.inks.length]) }

  // ---- Effets : cubes, étincelles, lumières. Rien ne fond en transparence : tout rétrécit, l'image reste nette.
  /** Une lumière brève sur le sol et les briques */
  light(x, y, r, col, a = 0.8, fade = 5) { if (this.lights.length < 40) this.lights.push({ x, y, r, col, a, fade }) }
  glow(x, y, r, col, a) {
    let s = this.sprites.get(`glow${col}`)
    if (!s) { s = document.createElement('canvas'); s.width = s.height = 32; const q = s.getContext('2d'), g = q.createRadialGradient(16, 16, 0, 16, 16, 16); g.addColorStop(0, col + 'c0'); g.addColorStop(0.3, col + '58'); g.addColorStop(0.65, col + '16'); g.addColorStop(1, col + '00'); q.fillStyle = g; q.fillRect(0, 0, 32, 32); this.sprites.set(`glow${col}`, s) }
    const z = this.zone; z[0] = Math.min(z[0], x - r); z[1] = Math.min(z[1], y - r); z[2] = Math.max(z[2], x + r); z[3] = Math.max(z[3], y + r)
    this.l.globalAlpha = a; this.l.drawImage(s, x - r, y - r, r * 2, r * 2)
  }
  /** Toutes les lumières se mélangent dans une image six fois plus petite, posée d'un coup : dix fois moins cher que de grands halos */
  drawLights(g, dt) {
    if (!this.lamp) { this.lamp = document.createElement('canvas'); this.lamp.width = Math.ceil(W / 6); this.lamp.height = Math.ceil(H / 6); this.l = this.lamp.getContext('2d') }
    const q = this.l, c = this.c; this.zone = [W, H, 0, 0]
    if (this.thrift) { this.lights = []; return }
    q.setTransform(1, 0, 0, 1, 0, 0); q.globalAlpha = 1; q.globalCompositeOperation = 'source-over'; q.fillStyle = '#000'; q.fillRect(0, 0, this.lamp.width, this.lamp.height); q.setTransform(1 / 6, 0, 0, 1 / 6, 0, 0); q.globalCompositeOperation = 'lighter'
    this.lights = this.lights.filter((l) => { l.a *= Math.exp(-dt * l.fade); return l.a > 0.03 })
    for (const l of this.lights) this.glow(l.x, l.y, l.r, l.col, Math.min(1, l.a))
    const col = { fire: '#ff5a1f', zap: '#58c8ff', foam: '#ff9ac6' }[g.fx.power] || this.ball.trail
    for (const b of g.balls) this.glow(b.x, b.y, 78, col, 0.42 + Math.min(0.3, this.streak * 0.02))
    for (const k of g.caps) this.glow(k.x, k.y, 40, CAPS[k.kind].good ? '#9fc4ff' : RED, 0.5)
    for (const s of g.shots) this.glow(s.x, s.y, 34, RED, 0.7)
    for (const f of g.foes) this.glow(f.x, f.y, 44, f.kind === 'bomb' ? AMBER : MINT, 0.45)
    c.globalCompositeOperation = 'lighter'; const x = Math.max(0, Math.floor(this.zone[0] / 6)), y = Math.max(0, Math.floor(this.zone[1] / 6)), w = Math.min(this.lamp.width, Math.ceil(this.zone[2] / 6)) - x, h = Math.min(this.lamp.height, Math.ceil(this.zone[3] / 6)) - y
    if (w > 0 && h > 0) c.drawImage(this.lamp, x, y, w, h, x * 6, y * 6, w * 6, h * 6) // seulement la partie éclairée
   ; c.globalCompositeOperation = 'source-over'
  }
  cube(x, y, vx, vy, s, col, life) { if (this.bits.length < (this.thrift ? 200 : 620)) this.bits.push({ x, y, vx, vy, s, col, low: mix(col, '#05070c', 0.6), life, age: 0 }) }
  spray(x, y, n, col, force = 420, dir = null, wide = 1.1) {
    if (calm.matches) return
    for (let i = 0; i < n && this.sparks.length < 160; i++) { const a = dir === null ? Math.random() * TAU : dir + (Math.random() - 0.5) * wide * 2, v = force * (0.35 + Math.random() * 0.9); this.sparks.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 0.12 + Math.random() * 0.22, col }) }
  }
  /** Les cases pleines d'une brique ; pour une lettre du titre, on lit son dessin */
  cellsOf(k) {
    const step = k.glyph ? 9 : 6.2, key = `cells${k.glyph?.text || ''}${k.w | 0}`; let list = this.sprites.get(key); if (list) return list
    list = []; const s = k.glyph && this.sprite(k), px = s && s.getContext('2d').getImageData(0, 0, s.width, s.height)
    for (let y = step / 2; y < k.h; y += step) for (let x = step / 2; x < k.w; x += step) if (!px || px.data[(Math.floor((y + edge(k)) * this.scale) * s.width + Math.floor((x + edge(k)) * this.scale)) * 4 + 3] > 128) list.push([x, y])
    this.sprites.set(key, list); return list
  }
  /** Une brique éclate en ses propres cubes, projetés depuis le point d'impact */
  shards(k, g, force = 1) {
    const col = this.inkOf(k), cx = k.x + k.w / 2, cy = k.y + k.h / 2, list = this.cellsOf(k)
    let from = null; for (const b of g.balls) { const d = Math.hypot(b.x - cx, b.y - cy); if (d < 60 && (!from || d < from.d)) from = { x: b.x, y: b.y, d } }
    if (!from) from = { x: cx, y: cy + 6 }
    list.forEach(([x, y], i) => {
      if (calm.matches && i % 4) return
      const dx = k.x + x - from.x, dy = k.y + y - from.y, d = Math.max(8, Math.hypot(dx, dy)), v = (150 + Math.random() * 330) * force
      this.cube(k.x + x, k.y + y, dx / d * v + (Math.random() - 0.5) * 130, dy / d * v + (Math.random() - 0.5) * 130 - 40, 4.2 + Math.random() * 3.2, i % 5 ? col : mix(col, '#ffffff', 0.55), 0.35 + Math.random() * 0.55)
    })
  }
  wave(x, y, r, col = this.world.inks[0], w = 5) { this.waves.push({ x, y, r, col, w, t: 0 }) }
  word(text, x, y, size = 19, col = LIGHT) { if (this.words.length > 9) this.words.shift(); this.words.push({ text, size, col, x: Math.max(50, Math.min(W - 50, x)), y, t: 0 }) }
  /** Un arrêt de deux images, qui donne du poids au choc */
  stop(n) { if (!calm.matches && this.t - this.held > 0.3) { this.hold = n; this.held = this.t } }
  jolt(n) { if (this.shaking && !calm.matches) this.shake = Math.max(this.shake, n) }

  /** Un choc écarte un instant les briques voisines */
  push(g, x, y, reach, force) {
    if (calm.matches) return
    for (const k of g.bricks) { const dx = k.x + k.w / 2 - x, dy = k.y + k.h / 2 - y, d = Math.hypot(dx, dy); if (d > 1 && d < reach) { const n = force * (1 - d / reach) / d; k.px = (k.px || 0) + dx * n; k.py = (k.py || 0) + dy * n } }
  }

  lost(x) {
    this.wave(x, H - 6, 150, RED, 6); this.light(x, H - 10, 240, RED, 1, 2.5); this.spray(x, H - 8, 26, '#ffd0a0', 620, -Math.PI / 2, 1.2)
    for (let i = 0; i < (calm.matches ? 4 : 34); i++) this.cube(x, H - 8, (Math.random() - 0.5) * 560, -120 - Math.random() * 460, 4 + Math.random() * 4, i % 3 ? this.ball.trail : RED, 0.4 + Math.random() * 0.5)
  }

  react(e, game, say) {
    const k = e.b, cx = k ? k.x + k.w / 2 : e.x, cy = k ? k.y + k.h / 2 : e.y
    const on = {
      break: () => {
        const col = this.inkOf(k), won = game.score - this.seen
        this.shards(k, game); this.light(cx, cy, 95, col, 0.6, 6); this.spray(cx, cy, 5, '#ffffff', 520); this.push(game, cx, cy, 80, 6); this.jolt(1.6); this.streak = e.combo
        if (won > 0 && !k.glyph) this.word(`+${won}`, cx, cy, 15, mix(col, '#ffffff', 0.5))
        if (e.combo >= 5 && e.combo % 5 === 0) { this.words = this.words.filter((w) => w.size < 22); this.word(`${e.combo} ${say('streak')}`, cx, cy - 22, Math.min(44, 22 + e.combo * 0.8)); this.wave(cx, cy, 90 + Math.min(90, e.combo * 2), undefined, 3) }
      },
      hit: () => { if (!calm.matches) k.py = (k.py || 0) - 4; this.spray(cx, cy + k.h / 2, 7, this.inkOf(k), 380); this.light(cx, cy, 60, this.inkOf(k), 0.7, 8) },
      clank: () => { this.spray(cx, k ? cy + k.h / 2 : cy, 9, '#ffe2b0', 460); this.light(cx, cy, 46, AMBER, 0.6, 9) },
      wall: () => { this.spray(cx, cy, 4, this.ball.trail, 300); this.light(cx, cy, 42, this.ball.trail, 0.7, 8) },
      launch: () => { this.spray(game.paddle.x, PADDLE_Y - 6, 12, this.ball.trail, 420, -Math.PI / 2, 0.7); this.light(game.paddle.x, PADDLE_Y, 80, this.ball.trail, 0.9, 6) },
      shoot: () => this.light(game.paddle.x, PADDLE_Y - 8, 50, RED, 0.8, 11),
      reveal: () => { this.wave(cx, cy, 34); this.light(cx, cy, 70, LIGHT, 0.7, 6); this.spray(cx, cy, 10, LIGHT) },
      boom: () => { this.wave(cx, cy, 170, AMBER, 5); this.light(cx, cy, 210, '#ff6a1f', 1, 3.2); this.light(cx, cy, 80, '#ffffff', 1, 9); this.spray(cx, cy, 24, '#ffc46b', 820); this.push(game, cx, cy, 140, 17); this.jolt(9); this.kick = 1; this.blaze = Math.max(this.blaze, 0.16); this.stop(0.034) },
      zap: () => { this.bolts.push({ ...e, t: 0 }); for (const p of e.to) { this.light(p.x, p.y, 70, '#58c8ff', 0.9, 6); this.spray(p.x, p.y, 5, '#bfeaff') } },
      down: () => { this.wave(cx, cy, 110, AMBER, 4); this.light(cx, cy, 120, AMBER, 1, 4); this.spray(cx, cy, 16, '#ffe2b0', 600); this.jolt(4); for (let i = 0; i < 18; i++) this.cube(cx, cy, (Math.random() - 0.5) * 520, (Math.random() - 0.5) * 520, 3 + Math.random() * 4, i % 2 ? AMBER : '#2b3240', 0.3 + Math.random() * 0.4); this.word('+100', cx, cy, 20, AMBER) },
      hurt: () => { this.wave(cx, cy, 130, RED, 6); this.light(cx, cy, 190, RED, 1, 3); this.spray(cx, cy, 20, RED, 620); this.jolt(10); this.kick = 1; this.stop(0.05) },
      paddle: () => { this.squash = 1; this.streak = 0; this.spray(e.x, PADDLE_Y - 2, 7, this.ball.trail, 380, -Math.PI / 2, 1.3); this.light(e.x, PADDLE_Y - 2, 62, this.ball.trail, 0.8, 7) },
      stick: () => { this.squash = 1; this.streak = 0 }, net: () => { this.wave(cx, NET_Y, 70, GREEN, 3); this.light(cx, NET_Y, 110, GREEN, 0.9, 5) },
      unlock: () => { for (const b of game.bricks) if (b.type === 'l') { this.wave(b.x + b.w / 2, b.y + b.h / 2, 26, undefined, 3); this.light(b.x + b.w / 2, b.y + b.h / 2, 60, AMBER, 0.8) } },
      take: () => { const col = CAPS[e.kind].good ? GREEN : RED; this.wave(game.paddle.x, PADDLE_Y + 6, 90, col, 4); this.light(game.paddle.x, PADDLE_Y, 130, col, 1, 4); this.spray(game.paddle.x, PADDLE_Y, 14, col, 460, -Math.PI / 2, 1.4) },
      heal: () => this.wave(cx, cy, 24, GREEN, 3), foam: () => this.wave(cx, cy, 14, undefined, 2),
      // Balle perdue : elle éclate en bas, la suivante surgit sur la raquette
      miss: () => { this.lost(e.x); this.jolt(8); this.alarm = 1; this.born = 0; this.streak = 0 },
      // Dernière brique : le temps ralentit
      won: () => { this.slow = calm.matches ? 0 : 0.42; this.wave(W / 2, 240, 460, undefined, 5); this.blaze = Math.max(this.blaze, 0.12) },
      // Partie perdue : le mur s'écroule et la raquette se brise
      over: () => { this.lost(e.x); this.jolt(15); this.alarm = 1; this.fall = 0; this.wave(e.x, H, 480, RED, 6); this.stop(0.07) },
    }
    on[e.type]?.()
    this.seen = game.score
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
    this.shake *= Math.exp(-dt * 11); if (this.shake < 0.15) this.shake = 0
    this.kick *= Math.exp(-dt * 13)
    c.setTransform(this.scale, 0, 0, this.scale, 0, 0)
    if (this.shake) c.translate((Math.random() - 0.5) * this.shake, (Math.random() - 0.5) * this.shake)
    if (this.kick > 0.02) { const z = 1 + this.kick * 0.014; c.translate(W / 2, H / 2); c.scale(z, z); c.translate(-W / 2, -H / 2) }
    this.drawFloor(g, dt)

    // Toutes les ombres d'abord, pour qu'aucune ne tombe sur une brique voisine
    this.age += dt; this.born = Math.min(1, this.born + dt * 3)
    const settled = this.age > 0.8, calmDown = Math.exp(-dt * 16)
    c.globalAlpha = settled ? Math.min(1, (this.age - 0.8) * 6) : 0; if (settled && this.fall === null) this.drawShadows(g)
    if (this.fall !== null) { this.fall += dt; this.collapse(g) } else    for (const k of g.bricks) {
      // Entrée en jeu : les briques tombent en place, en vague
      const a = settled ? 1 : Math.max(0, Math.min(1, (this.age - (k.col + k.row * 1.6) * 0.016) / 0.32)), ease = 1 - (1 - a) ** 3
      if (k.px || k.py) { k.px = (k.px || 0) * calmDown; k.py = (k.py || 0) * calmDown; if (Math.abs(k.px) + Math.abs(k.py) < 0.1) k.px = k.py = 0 }
      c.globalAlpha = (k.solid ? 1 : 0.25) * a; this.put(this.sprite(k), k.x - edge(k) + (k.px || 0), k.y - edge(k) + (k.py || 0) - (1 - ease) * 60)
      if (k.flash > 0) { c.globalAlpha = Math.min(0.75, k.flash * 7); c.save(); c.translate(k.x, k.y); shape(c, k, LIGHT); c.restore() }
    }
    c.globalAlpha = 1
    this.drawLights(g, dt) // sur le sol et sur les briques : un impact éclaire ses voisines
    if (this.alarm > 0) { this.alarm = Math.max(0, this.alarm - dt * 1.8); const a = c.createLinearGradient(0, H, 0, H - 230); a.addColorStop(0, RED); a.addColorStop(1, RED + '00'); c.globalAlpha = this.alarm ** 2 * 0.55; c.fillStyle = a; c.fillRect(0, H - 230, W, 230); c.globalAlpha = 1 }
    if (banner) this.banner(banner)

    if (g.net) { c.fillStyle = GREEN; c.fillRect(0, NET_Y - 1.5, W, 3) }
    if (this.fall === null || calm.matches) this.drawPaddle(g, dt); else this.snap(g)

    for (const s of g.shots) { c.fillStyle = RED; c.fillRect(s.x - 2, s.y - 9, 4, 20); c.fillStyle = '#ffffff'; c.fillRect(s.x - 1, s.y - 9, 2, 12) }
    for (const k of g.caps) this.put(this.stamp(`cap${k.kind}`, 72, 60, 36, 24, (q) => { this.cast(q, 5, () => capsule(q, k.kind, CAPS[k.kind].good)); capsule(q, k.kind, CAPS[k.kind].good) }), k.x - 36, k.y - 24 + Math.sin(k.t * 5) * 1.5)
    for (const f of g.foes) { this.ground(f.x, f.y, 10); c.save(); c.translate(f.x, f.y); foe(c, f, this.t); c.restore() }
    this.drawBalls(g)
    this.drawEffects(dt)
    if (hud) this.drawStatus(g)
  }

  /** Le sol réagit : ses cubes se soulèvent au passage des ondes */
  drawFloor(g, dt) {
    const c = this.c
    this.waves = this.waves.filter((w) => (w.t += dt * 2.6) < 1)
    if (!calm.matches) for (const w of this.waves) {
      if (w.r < 60) continue
      const q = w.r * (1 - (1 - w.t) ** 2.4), band = 26, off = this.drift - SWAY, up = 7 * (1 - w.t), top = mix(this.world.tone, w.col, 0.55), low = mix(top, '#05070c', 0.6)
      for (let j = Math.max(0, Math.floor((w.y - q) / CELL)); j <= Math.min(H / CELL, (w.y + q) / CELL); j++) for (let i = Math.max(0, Math.floor((w.x - q - off) / CELL)); i <= Math.min(W / CELL + 1, (w.x + q - off) / CELL); i++) {
        const x = i * CELL + off, y = j * CELL, d = Math.abs(Math.hypot(x + 10 - w.x, y + 10 - w.y) - q + band / 2); if (d > band / 2) continue
        const n = 1 - d / (band / 2); c.globalAlpha = n * (1 - w.t) * 0.85; c.fillStyle = low; c.fillRect(x, y + CELL - up * n, CELL - 1, up * n); c.fillStyle = top; c.fillRect(x, y - up * n, CELL - 1, CELL - 1)
      }
    }
    c.globalAlpha = 1
  }

  /** Ombre portée d'un objet rond de rayon r */
  ground(x, y, r) { const s = this.stamp('ground', 60, 60, 30, 30, (q) => { const g = q.createRadialGradient(0, 0, 4, 0, 0, 28); g.addColorStop(0, '#000000b0'); g.addColorStop(0.42, '#000000a0'); g.addColorStop(0.62, '#00000000'); g.addColorStop(1, '#00000000'); q.fillStyle = g; q.fillRect(-30, -30, 60, 60) }), n = r * 4; this.c.drawImage(s, x - n / 2, y - n / 2 + 6, n, n) }

  drawPaddle(g, dt) {
    const c = this.c, p = g.paddle
    this.squash = Math.max(0, (this.squash || 0) - dt * 7)
    const w = Math.round(p.w)
    this.put(this.stamp(`paddle${w}`, w + 2 * PAD, PADDLE_H + 2 * PAD, PAD, PAD, (q) => this.cast(q, 7, () => { q.beginPath(); q.roundRect(2, 1, w - 4, PADDLE_H - 2, 6); q.fillStyle = this.world.tone; q.fill() })), p.x - w / 2 - PAD, PADDLE_Y - PAD)
    c.save(); c.translate(p.x + (p.stun > 0 ? Math.round(Math.sin(this.t * 60)) * 3 : 0), PADDLE_Y + this.squash * 4)
    // La raquette penche dans son élan
    if (dt && this.lastX !== null) this.lean += (Math.max(-1, Math.min(1, (p.x - this.lastX) / dt / 1800)) * 0.09 - this.lean) * Math.min(1, dt * 18)
    this.lastX = p.x; if (!calm.matches) { c.translate(0, PADDLE_H / 2); c.rotate(this.lean); c.scale(1 + this.squash * 0.05, 1 - this.squash * 0.18); c.translate(0, -PADDLE_H / 2) }
    if (g.kit.gun) for (const x of g.kit.gun === 2 ? [-p.w / 2 + 7, p.w / 2 - 7] : [0]) { c.fillStyle = RED; c.fillRect(x - 3, -8, 6, 10); c.fillStyle = '#fff'; c.fillRect(x - 1, -8, 2, 6) }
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
      if (calm.matches) { c.globalAlpha = Math.max(0, 1 - t * 2); this.put(this.sprite(k), k.x - edge(k), k.y - edge(k)); continue }
      const luck = Math.sin(k.x * 12.9 + k.row * 78.2), d = Math.max(0, t - (low - k.row) * 0.026 - (luck + 1) * 0.05), y = k.y + 1050 * d * d
      if (y > H + 30) continue
      const shiver = d ? 0 : Math.sin(t * 90 + k.x) * 1.4
      c.globalAlpha = k.solid ? 1 : 0.25; c.save(); c.translate(k.x + k.w / 2 + shiver + luck * 60 * d, y + k.h / 2); c.rotate(luck * 2.4 * d); this.put(this.sprite(k), -k.w / 2 - edge(k), -k.h / 2 - edge(k)); c.restore()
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
    c.globalCompositeOperation = 'lighter'
    for (const b of g.balls) {
      let tr = this.trails.get(b); if (!tr) this.trails.set(b, tr = [])
      if (b.stuck) tr.length = 0; else tr.push(b.x, b.y)
      const hot = Math.min(1, this.streak / 12), max = pw ? 60 : 36 + Math.round(hot * 14) * 2; if (tr.length > max) tr.splice(0, tr.length - max)
      const n = tr.length / 2
      if (n < 3) continue
      // Un seul ruban effilé, de la queue vers la balle
      const w = r * (pw ? 1.05 : 0.8 + hot * 0.2), side = (i, k) => { const a = Math.max(0, i - 1) * 2, e = Math.min(n - 1, i + 1) * 2, dx = tr[e] - tr[a], dy = tr[e + 1] - tr[a + 1], d = Math.hypot(dx, dy) || 1, q = w * (i / n) * k; c.lineTo(tr[i * 2] - dy / d * q, tr[i * 2 + 1] + dx / d * q) }
      const g = c.createLinearGradient(tr[0], tr[1], b.x, b.y); g.addColorStop(0, tint + '00'); g.addColorStop(1, tint + (pw || hot > 0.5 ? 'f0' : 'b0')); c.fillStyle = g
      c.beginPath(); for (let i = 0; i < n; i++) side(i, 1); for (let i = n - 1; i >= 0; i--) side(i, -1); c.fill()
      c.globalAlpha = 1
    }
    c.globalCompositeOperation = 'source-over'
    for (const b of this.trails.keys()) if (!g.balls.includes(b)) this.trails.delete(b)
    for (const b of g.balls) {
      this.ground(b.x, b.y, r)
      c.save(); c.translate(b.x, b.y)
      if (pw) { c.beginPath(); c.arc(0, 0, r + 2.5 + Math.sin(this.t * 20), 0, TAU); c.fillStyle = tint; c.fill() }
      if (!b.stuck && !calm.matches) { const v = Math.atan2(b.vy, b.vx), z = Math.min(0.2, g.speed(b) / 3200); c.rotate(v); c.scale(1 + z, 1 - z * 0.7); c.rotate(-v) }
      if (b.stuck && this.born < 1) { const n = this.born, z = calm.matches ? 1 : 1 + 2.7 * (n - 1) ** 3 + 1.7 * (n - 1) ** 2; c.scale(Math.max(0.01, z), Math.max(0.01, z)) }
      c.scale(r / 10, r / 10); c.rotate(b.x / 24); this.ball.draw(c); c.restore()
      if (this.ball.raw) continue
      const n = r * 2.2 * (b.stuck ? Math.max(0.01, this.born) : 1); c.drawImage(this.stamp('gloss', 44, 44, 22, 22, (q) => { q.scale(2, 2); gloss(q) }), b.x - n / 2, b.y - n / 2, n, n)
    }
  }

  drawEffects(dt) {
    const c = this.c
    const drag = Math.exp(-dt * 2.2)
    this.bits = this.bits.filter((b) => { b.life -= dt; b.age += dt; b.vx *= drag; b.vy = b.vy * drag + 620 * dt; b.x += b.vx * dt; b.y += b.vy * dt; if (b.x < 3 || b.x > W - 3) { b.vx *= -0.6; b.x = Math.max(3, Math.min(W - 3, b.x)) } return b.life > 0 && b.y < H })
    for (const b of this.bits) { const s = b.s * Math.min(1, b.life * 5), x = b.x - s / 2, y = b.y - s / 2; c.fillStyle = b.low; c.fillRect(x, y + s * 0.7, s, s * 0.55); c.fillStyle = b.age < 0.05 ? '#ffffff' : b.col; c.fillRect(x, y, s, s * 0.8) }
    c.globalCompositeOperation = 'lighter'; c.lineCap = 'butt'
    this.sparks = this.sparks.filter((s) => { s.life -= dt; s.x += s.vx * dt; s.y += s.vy * dt; s.vx *= drag; s.vy *= drag; if (s.life <= 0) return false; const n = Math.min(0.03, s.life * 0.16); c.strokeStyle = s.col; c.lineWidth = 1.5; c.beginPath(); c.moveTo(s.x, s.y); c.lineTo(s.x - s.vx * n, s.y - s.vy * n); c.stroke(); return true })
    for (const w of this.waves) { if (w.r >= 60 && !calm.matches) continue; const q = w.r * (1 - (1 - w.t) ** 3); c.globalAlpha = 1 - w.t; c.beginPath(); c.arc(w.x, w.y, q, 0, TAU); c.lineWidth = Math.max(0.6, w.w * (1 - w.t)); c.strokeStyle = w.col; c.stroke() }
    c.globalAlpha = 1
    if (this.blaze > 0.01) { this.blaze *= Math.exp(-dt * 12); if (!calm.matches) { c.fillStyle = `rgba(255,190,130,${this.blaze})`; c.fillRect(0, 0, W, H) } }
    c.globalCompositeOperation = 'source-over'
    this.bolts = this.bolts.filter((b) => {
      b.t += dt * 5; if (b.t >= 1) return false
      c.globalAlpha = 1 - b.t; c.lineJoin = 'miter'
      for (const to of b.to) for (const [w, col] of [[6, '#4f9fc4'], [2.4, LIGHT]]) { c.beginPath(); c.moveTo(b.from.x, b.from.y); for (let i = 1; i < 4; i++) c.lineTo(b.from.x + (to.x - b.from.x) * i / 4 + (i % 2 ? 6 : -6), b.from.y + (to.y - b.from.y) * i / 4 + (i % 2 ? -5 : 5)); c.lineTo(to.x, to.y); c.lineWidth = w; c.strokeStyle = col; c.stroke() }
      c.globalAlpha = 1; return true
    })
    c.textAlign = 'center'; c.textBaseline = 'middle'
    this.words = this.words.filter((w) => {
      w.t += dt; const end = w.size > 18 ? 0.95 : 0.55; if (w.t > end) return false
      const y = w.y - 30 * (1 - Math.exp(-w.t * 6)); c.globalAlpha = Math.min(1, (end - w.t) * 6); c.font = type(w.size * (1 + 0.8 * Math.max(0, 1 - w.t * 12)))
      c.fillStyle = '#000b'; c.fillText(w.text, w.x, y + 2); c.fillStyle = w.col; c.fillText(w.text, w.x, y); c.globalAlpha = 1; return true
    })
  }

  banner({ title, line }) {
    const c = this.c, a = calm.matches ? 1 : Math.min(1, this.age / 0.22), e = 1 - (1 - a) ** 3; c.textAlign = 'center'; c.textBaseline = 'middle'
    c.fillStyle = this.world.shade + 'd0'; c.fillRect(W / 2 - W / 2 * e, 402, W * e, 104); c.fillStyle = this.world.inks[0]; c.fillRect(W / 2 - W / 2 * e, 402, W * e, 2)
    c.globalAlpha = a; c.font = type(52); c.fillStyle = LIGHT; c.fillText(title, W / 2 + (1 - e) * 60, 443)
    c.font = `600 semi-condensed 17px ${FACE}`; c.fillStyle = mix(this.world.inks[0], '#ffffff', 0.4); c.fillText(line, W / 2 - (1 - e) * 60, 483); c.globalAlpha = 1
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
      const x = 6 + i * 32, y = 612, good = CAPS[kind].good, col = good ? LIGHT : '#ffb3ab'
      block(c, x, y, 28, 24, good ? '#2b3646' : '#8c1526', 3)
      sign(c, kind, x + 14, y + (left ? 9.2 : 11), left ? 0.72 : 0.8, col)
      if (left) { c.fillStyle = col; c.beginPath(); c.roundRect(x + 4, y + 17, 20 * left / BALL_TIME, 2, 1); c.fill() }
      if (n > 1) { c.fillStyle = LIGHT; c.beginPath(); c.arc(x + 24.5, y + 1.5, 6, 0, TAU); c.fill(); c.fillStyle = DARK; c.font = type(11); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(n, x + 24.5, y + 2) }
    })
  }
}
