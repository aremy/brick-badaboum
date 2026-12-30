// Affichage d'une partie sur le canvas. Il est transparent : le décor est une image fixe posée dessous (frame.js).
// Règles de fluidité, pour un téléphone à 120 images par seconde : aplats et traits seulement ; tous les dessins sur une même planche,
// préparée avant le niveau ; aucune image créée en pleine partie ; peu de particules, tracées d'un seul coup par couleur.
import { W, H, TOP, BW, BH, PADDLE_Y, PADDLE_H, NET_Y } from './engine.js'
import { BRICKS, CAPS, GUARDS, BALL_TIME } from './catalog.js'
import { brick, capsule, foe, guard, eye, shape, sign, mix, inkOf, PADDLES, BALLS, LIGHT, RED, STEEL, AMBER, GREEN } from './draw.js'

const calm = matchMedia('(prefers-reduced-motion: reduce)')
const TAU = Math.PI * 2
const DIGITS = '0147+=<>', SCORE = '+0123456789'
const SHEET = 1536 // côté d'une planche, en pixels
const type = (px, weight = 600) => `${weight} ${px}px "Saira", sans-serif`
export const sharp = () => Math.min(2, devicePixelRatio || 1) // au-delà, on paie sans rien voir
/** Fait vivre une liste sans en créer une nouvelle à chaque image */
const sweep = (list, alive) => { let n = 0; for (let i = 0; i < list.length; i++) { const o = list[i]; if (alive(o)) list[n++] = o } list.length = n }

export class View {
  constructor(canvas) {
    this.canvas = canvas; this.c = canvas.getContext('2d')
    this.sprites = new Map(); this.sheets = []; this.trails = new Map(); this.paddle = PADDLES[0]; this.ball = BALLS[0]
    this.t = 0; this.lean = 0; this.look = { x: 0, y: -1 }; this.scale = 1; this.shaking = true; this.clear()
  }
  resize(px) {
    this.scale = px * sharp()
    this.canvas.width = Math.round(W * this.scale); this.canvas.height = Math.round(H * this.scale); this.fresh()
  }
  theme(world) { this.world = world; this.fresh() }
  fresh() { this.sprites.clear(); for (const s of this.sheets) s.c.clearRect(0, 0, SHEET, SHEET); this.sheets.length = Math.min(1, this.sheets.length); this.at = { x: 0, y: 0, h: 0 } }
  clear() {
    this.bits = []; this.sparks = []; this.rings = []; this.boxes = []; this.marks = []; this.bolts = []; this.words = []; this.trails.clear()
    this.age = calm.matches ? 9 : 0; this.born = 1; this.fall = this.lastX = null; this.shake = this.streak = this.alarm = this.squash = this.slow = this.seen = 0
  }
  wipe() { this.c.setTransform(1, 0, 0, 1, 0, 0); this.c.clearRect(0, 0, this.canvas.width, this.canvas.height) }

  /** Dessin gardé sur la planche : un rectangle { img, x, y, w, h }. L'origine est à (ox, oy). */
  stamp(key, w, h, ox, oy, paint) {
    let s = this.sprites.get(key); if (s) return s
    const pw = Math.ceil(w * this.scale), ph = Math.ceil(h * this.scale), at = this.at
    if (at.x + pw > SHEET) { at.x = 0; at.y += at.h + 2; at.h = 0 }
    if (!this.sheets.length || at.y + ph > SHEET) { const img = document.createElement('canvas'); img.width = img.height = SHEET; this.sheets.push({ img, c: img.getContext('2d') }); at.x = at.y = at.h = 0 }
    const { img, c } = this.sheets.at(-1); s = { img, x: at.x, y: at.y, w: pw, h: ph }
    c.save(); c.beginPath(); c.rect(s.x, s.y, pw, ph); c.clip(); c.translate(s.x, s.y); c.scale(this.scale, this.scale); c.translate(ox, oy); paint(c); c.restore()
    at.x += pw + 2; at.h = Math.max(at.h, ph); this.sprites.set(key, s); return s
  }
  /** Posé pile sur les pixels de l'écran : net, et sans calcul de lissage */
  put(s, x, y) { const z = this.scale; this.c.drawImage(s.img, s.x, s.y, s.w, s.h, Math.round(x * z) / z, Math.round(y * z) / z, s.w / z, s.h / z) }
  /** Avant le niveau : tout ce qui pourra apparaître est déjà dessiné */
  prepare(bricks, w = -1) {
    if (w >= 0) { this.hull(w); this.hull(w, true); bricks = bricks.concat([...GUARDS[w].lays].flatMap((type) => [6, 7].map((row) => ({ type, row, w: BW, h: BH })))) }
    const inks = new Set([LIGHT, RED, AMBER, this.trail()])
    bricks = bricks.flatMap((k) => (k.type === 'l' ? [k, { ...k, type: '1' }] : [k])) // un cadenas ouvert devient simple
    for (const k of bricks) {
      inks.add(this.inkOf(k)); if (k.glyph) { this.sprite(k); continue }
      for (const type of k.type === '?' ? ['?', ...Object.keys(BRICKS)] : [k.type]) for (let hp = BRICKS[type].hp; hp > 0; hp = hp === Infinity ? 0 : hp - 1) this.sprite({ ...k, type, hp, max: BRICKS[type].hp })
    }
    for (const col of inks) { for (const d of DIGITS) this.letter(d, 11, col); for (const d of SCORE) this.letter(d, 13, col) }
    for (const kind of Object.keys(CAPS)) { this.cap(kind); this.badge(kind) }
  }
  hull(w, white) { const ink = this.world.inks[0]; return this.stamp(`guard${white ? 1 : 0}`, 168, 56, 84, 28, (q) => guard(q, w, ink, white && LIGHT)) }
  letter(d, px, col) { return this.stamp(`${d}${px}${col}`, px, px * 1.1, px / 2, px * 0.55, (q) => { q.font = type(px, 700); q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillStyle = col; q.fillText(d, 0, 0.5) }) }
  cap(kind) { return this.stamp(`cap${kind}`, 48, 24, 24, 12, (q) => capsule(q, kind, CAPS[kind].good)) }
  badge(kind) { return this.stamp(`s${kind}`, 24, 20, 12, 10, (q) => sign(q, kind, 0, 0, 0.8, CAPS[kind].good ? LIGHT : RED)) }
  inkOf(k) { return inkOf(k.type, k.ink || this.world.inks[k.row % this.world.inks.length]) }
  sprite(k) {
    const ink = k.ink || this.world.inks[k.row % this.world.inks.length]
    return this.stamp(`${k.type}${k.glyph ? k.glyph.text + (k.w | 0) : k.hp}${ink}`, k.w + 2, k.h + 2, 1, 1, (c) => brick(c, k, ink))
  }
  trail() { return this.ball.trail || this.world.inks[0] }

  // ---- Effets : chiffres, étincelles, contours. Rien ne fond : tout est net, bref, puis disparaît.
  digit(x, y, vx, vy, col, life) { if (this.bits.length < 44) this.bits.push({ x, y, vx, vy, col, life, n: Math.random() * 8 | 0 }) }
  /** Une brique se défait en chiffres qui tombent */
  crumble(k, n = 4) {
    if (calm.matches) return
    const col = this.inkOf(k)
    for (let i = 0; i < n; i++) this.digit(k.x + (i + 0.5) / n * k.w, k.y + Math.random() * k.h, (Math.random() - 0.5) * 110, -60 + Math.random() * 200, i % 3 ? col : LIGHT, 0.3 + Math.random() * 0.45)
  }
  spray(x, y, n, col, force = 420, dir = 0, wide = Math.PI) {
    if (calm.matches) return
    for (let i = 0; i < n && this.sparks.length < 36; i++) { const a = dir + (Math.random() - 0.5) * wide * 2, v = force * (0.4 + Math.random() * 0.8); this.sparks.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 0.1 + Math.random() * 0.18, col }) }
  }
  ring(x, y, r, col = this.world.inks[0], w = 2) { if (this.rings.length < 4) this.rings.push({ x, y, r, col, w, t: 0 }) }
  box(k, col) { if (this.boxes.length < 8) this.boxes.push({ x: k.x, y: k.y, w: k.w, h: k.h, col, t: 0 }) }
  word(text, x, y, size, col = LIGHT) { if (this.words.length > 7) this.words.shift(); this.words.push({ text, size, col, x: Math.max(8 + text.length * size * 0.28, Math.min(W - 8 - text.length * size * 0.28, x)), y, t: 0 }) }
  jolt(n) { if (this.shaking && !calm.matches) this.shake = Math.max(this.shake, n) }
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
        const chain = e.how === 'boom'
        this.crumble(k, chain ? 2 : k.glyph ? 8 : 4); if (!chain) { this.box(k, col); this.spray(cx, cy, 4, LIGHT, 480); this.push(game, cx, cy, 80, 6) }; this.jolt(1.4); this.streak = e.combo
        if (won > 0 && !k.glyph && !chain) this.word(`+${won}`, cx, cy, 13, col)
        if (e.combo >= 5 && e.combo % 5 === 0) { sweep(this.words, (w) => w.size < 20); this.word(`${e.combo} ${say('streak')}`, cx, cy - 20, Math.min(34, 20 + e.combo * 0.6)) }
      },
      hit: () => { if (!calm.matches) k.py = (k.py || 0) - 4; this.spray(cx, cy + k.h / 2, 5, this.inkOf(k), 360, -up, 1.3) },
      clank: () => this.spray(cx, k ? cy + k.h / 2 : cy, 6, LIGHT, 420, -up, 1.3),
      wall: () => { if (this.marks.length < 20) this.marks.push({ x: e.x, y: e.y, t: 0 }) },
      launch: () => this.spray(px, PADDLE_Y - 6, 8, LIGHT, 420, up, 0.7),
      dust: () => this.crumble(k, 3),
      // Un étage arrive : on l'annonce, et tout le terrain accuse le coup
      floor: () => { sweep(this.words, (w) => w.size < 20); this.word(`${say('floor')} ${e.n}/${e.of}`, W / 2, 330, 30); this.jolt(3) },
      // Gardien : il entre, encaisse, et vole en éclats
      guard: () => this.jolt(6), laid: () => this.box(k, LIGHT), act: () => this.ring(cx, cy, 34, RED),
      strike: () => { this.spray(cx, cy, e.heart ? 14 : 6, e.heart ? AMBER : LIGHT, e.heart ? 620 : 420); if (e.heart) { this.ring(cx, cy, 40, AMBER, 3); this.jolt(4) } },
      slain: () => { this.ring(cx, cy, 200, AMBER, 5); this.ring(cx, cy, 120, LIGHT, 3); this.spray(cx, cy, 30, AMBER, 1000); this.jolt(14); if (!calm.matches) for (let i = 0; i < 40; i++) this.digit(cx + (Math.random() - 0.5) * 130, cy, (Math.random() - 0.5) * 320, -200 * Math.random(), i % 3 ? this.world.inks[0] : LIGHT, 0.6 + Math.random() * 0.6) },
      reveal: () => { this.box(k, LIGHT); this.crumble(k, 3) },
      boom: () => { this.ring(cx, cy, 90, AMBER, 4); this.spray(cx, cy, 12, AMBER, 900); this.push(game, cx, cy, 140, 17); this.jolt(9) },
      zap: () => this.bolts.push({ ...e, t: 0 }),
      down: () => { this.ring(cx, cy, 44, AMBER, 3); this.spray(cx, cy, 14, AMBER, 640); this.jolt(4); this.word('+100', cx, cy, 18, AMBER) },
      hurt: () => { this.ring(cx, cy, 80, RED, 4); this.spray(cx, cy, 16, RED, 640); this.jolt(10) },
      paddle: () => { this.squash = 1; this.streak = 0; this.spray(e.x, PADDLE_Y - 2, 5, LIGHT, 380, up, 1.3) },
      stick: () => { this.squash = 1; this.streak = 0 }, net: () => this.ring(cx, NET_Y, 40, GREEN),
      unlock: () => { for (const b of e.open) this.box(b, AMBER) },
      take: () => { const col = CAPS[e.kind].good ? GREEN : RED; this.box({ x: px - game.paddle.w / 2, y: PADDLE_Y, w: game.paddle.w, h: PADDLE_H }, col); this.spray(px, PADDLE_Y, 10, col, 460, up, 1.4) },
      heal: () => this.box(k, GREEN), foam: () => this.ring(cx, cy, 14),
      // Balle perdue : elle éclate en bas, la suivante surgit sur la raquette
      miss: () => { this.lost(e.x); this.jolt(8); this.alarm = 1; this.born = 0; this.streak = 0 },
      // Dernière brique : le temps ralentit
      won: () => { this.slow = calm.matches ? 0 : 0.42; this.ring(W / 2, 240, 300, undefined, 3); this.ring(W / 2, 240, 180, LIGHT) },
      // Partie perdue : le mur s'écroule et la raquette se brise
      over: () => { this.lost(e.x); this.jolt(14); this.alarm = 1; this.fall = 0 },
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
    if (g.boss) this.drawGuard(g)
    if (this.fall === null) this.drawWall(g, dt); else { this.fall += dt; this.collapse(g) }
    if (banner) this.banner(banner)
    if (g.net) { c.fillStyle = GREEN; c.fillRect(0, NET_Y - 1, W, 2) }
    if (this.fall === null || calm.matches) this.drawPaddle(g, dt); else this.snap(g)
    c.fillStyle = LIGHT; for (const s of g.shots) c.fillRect(s.x - 1.25, s.y - 9, 2.5, 18)
    for (const k of g.caps) this.put(this.cap(k.kind), k.x - 24, k.y - 12)
    for (const f of g.foes) { c.save(); c.translate(f.x, f.y); foe(c, f, this.t); c.restore() }
    this.drawBalls(g); this.drawEffects(dt)
    if (hud) this.drawStatus(g)
  }

  drawGuard(g) {
    const c = this.c, B = g.boss, ink = this.world.inks[0], x = B.x + B.core
    if (B.ghost) c.globalAlpha = 0.18
    this.put(this.hull(B.w, B.flash > 0), B.x - 84, B.y - 28)
    // Le cœur vire au rouge juste avant une attaque
    const hot = B.next < 0.5; const [dx, dy] = this.gaze(g, x, B.y)
    if (g.locked) { c.beginPath(); c.arc(x, B.y + 2, 10, 0, TAU); c.fillStyle = STEEL; c.fill() } else eye(c, x, B.y + 2, hot ? 13 : 11, dx, dy, hot ? RED : LIGHT)
    if (g.locked) sign(c, 'l', x, B.y + 2, 0.8, '#05080c')
    c.globalAlpha = 1
    if (B.shut) { c.fillStyle = LIGHT; c.fillRect(B.x - 80, B.y + 26, 160, 4) }
    c.fillStyle = this.world.tone; c.fillRect(W / 2 - 110, 10, 220, 4); c.fillStyle = ink; c.fillRect(W / 2 - 110, 10, 220 * Math.max(0, B.hp / B.max), 4)
  }

  drawWall(g, dt) {
    const c = this.c, settled = this.age > 0.7, still = Math.exp(-dt * 18)
    for (const k of g.bricks) {
      if (k.y + k.h < 0) continue
      // Entrée en jeu : les briques tombent en place, en vague
      let y = k.y, a = 1
      if (!settled) { a = Math.max(0, Math.min(1, (this.age - (k.col + (k.y - TOP) / k.h * 1.6) * 0.014) / 0.26)); if (!a) continue; y -= (1 - a) ** 3 * 60 }
      if (k.px || k.py) { k.px = (k.px || 0) * still; k.py = (k.py || 0) * still; if (Math.abs(k.px) + Math.abs(k.py) < 0.1) k.px = k.py = 0 }
      if (!k.solid) a *= 0.22
      if (a !== 1) c.globalAlpha = a
      const x = k.x + (k.px || 0); y += k.py || 0; this.put(this.sprite(k), x - 1, y - 1)
      if (k.flash > 0) { c.save(); c.translate(x, y); shape(c, k, LIGHT); c.restore() }
      if (a !== 1) c.globalAlpha = 1
    }
  }

  /** Vers la balle la plus basse */
  gaze(g, x, y) { let b = g.balls[0]; for (const o of g.balls) if (o.y > b.y) b = o; if (!b) return [0, 0]; const dx = b.x - x, dy = b.y - y, n = Math.hypot(dx, dy) || 1; return [dx / n, dy / n] }

  drawPaddle(g, dt) {
    const c = this.c, p = g.paddle
    { const [x, y] = this.gaze(g, p.x, PADDLE_Y), n = Math.min(1, dt * 14); this.look.x += (x - this.look.x) * n; this.look.y += (y - this.look.y) * n }
    this.squash = Math.max(0, this.squash - dt * 8)
    if (dt && this.lastX !== null) this.lean += (Math.max(-1, Math.min(1, (p.x - this.lastX) / dt / 1800)) * 0.08 - this.lean) * Math.min(1, dt * 20)
    this.lastX = p.x
    c.save(); c.translate(p.x + (p.stun > 0 ? Math.round(Math.sin(this.t * 60)) * 3 : 0), PADDLE_Y + this.squash * 4)
    if (!calm.matches) { c.translate(0, PADDLE_H / 2); c.rotate(this.lean); c.scale(1 + this.squash * 0.07, 1 - this.squash * 0.28); c.translate(0, -PADDLE_H / 2) } // elle s'écrase au rebond, et penche dans son élan
    c.fillStyle = LIGHT; if (g.kit.gun) for (const x of g.kit.gun === 2 ? [-p.w / 2 + 7, p.w / 2 - 7] : [0]) c.fillRect(x - 1.5, -8, 3, 9)
    if (p.stun > 0) c.globalAlpha = 0.45
    this.paddle.draw(c, p.w, PADDLE_H, this.world.inks[0], this.look.x, this.look.y); c.globalAlpha = 1
    if (g.magnet) { c.fillStyle = RED; for (const s of [-1, 1]) c.fillRect(s * p.w / 2 - 3, -4, 6, PADDLE_H + 4) }
    c.restore()
  }

  /** Les briques lâchent rangée par rangée, celles du bas d'abord, et tombent en tournant */
  collapse(g) {
    const c = this.c, t = this.fall, low = Math.max(0, ...g.bricks.map((k) => k.row))
    for (const k of g.bricks) {
      if (k.y + k.h < 0) continue
      if (calm.matches) { c.globalAlpha = Math.max(0, 1 - t * 2); this.put(this.sprite(k), k.x - 1, k.y - 1); continue }
      const luck = Math.sin(k.x * 12.9 + k.row * 78.2), d = Math.max(0, t - (low - k.row) * 0.026 - (luck + 1) * 0.05), y = k.y + 1050 * d * d
      if (y > H + 30) continue
      const shiver = d ? 0 : Math.sin(t * 90 + k.x) * 1.4
      c.globalAlpha = k.solid ? 1 : 0.22; c.save(); c.translate(k.x + k.w / 2 + shiver + luck * 60 * d, y + k.h / 2); c.rotate(luck * 2.4 * d); const s = this.sprite(k); c.drawImage(s.img, s.x, s.y, s.w, s.h, -k.w / 2 - 1, -k.h / 2 - 1, s.w / this.scale, s.h / this.scale); c.restore()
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
    const long = pw ? 190 : 110 + Math.min(80, this.streak * 7); c.fillStyle = tint; c.globalAlpha = pw ? 0.75 : 0.5
    for (const b of g.balls) {
      let tr = this.trails.get(b); if (!tr) this.trails.set(b, tr = { turns: [] })
      if (b.stuck) { tr.turns.length = 0; tr.x = undefined; continue }
      const v = Math.hypot(b.vx, b.vy) || 1, ux = b.vx / v, uy = b.vy / v
      if (tr.x === undefined) tr.turns.push([b.x, b.y]); else if (ux * tr.ux + uy * tr.uy < 0.999) tr.turns.push([tr.x, tr.y])
      tr.x = b.x; tr.y = b.y; tr.ux = ux; tr.uy = uy; if (tr.turns.length > 6) tr.turns.shift()
      // De la balle vers la queue, un quadrilatère par segment, de plus en plus fin
      let x = b.x, y = b.y, left = long; c.beginPath()
      for (let i = tr.turns.length - 1; i >= 0 && left > 0; i--) {
        const [tx, ty] = tr.turns[i], d = Math.hypot(tx - x, ty - y); if (d < 0.5) continue
        const n = Math.min(1, left / d), ex = x + (tx - x) * n, ey = y + (ty - y) * n, a = r * 0.8 * left / long, z = r * 0.8 * Math.max(0, left - d) / long, nx = (y - ty) / d, ny = (tx - x) / d
        c.moveTo(x + nx * a, y + ny * a); c.lineTo(ex + nx * z, ey + ny * z); c.lineTo(ex - nx * z, ey - ny * z); c.lineTo(x - nx * a, y - ny * a); c.closePath(); left -= d; x = tx; y = ty
      }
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
    for (const b of this.bits) { b.x += b.vx * dt; this.put(this.letter(DIGITS[(b.n + b.life * 14 | 0) % 8], 11, b.col), b.x - 5.5, b.y - 6) }
    sweep(this.sparks, (s) => (s.life -= dt) > 0); c.lineWidth = 1.4
    for (const col of new Set(this.sparks.map((s) => s.col))) { // un seul tracé par couleur
      c.strokeStyle = col; c.beginPath()
      for (const s of this.sparks) { if (s.col !== col) continue; s.x += s.vx * dt; s.y += s.vy * dt; s.vx *= drag; s.vy *= drag; const n = Math.min(0.03, s.life * 0.2); c.moveTo(s.x, s.y); c.lineTo(s.x - s.vx * n, s.y - s.vy * n) }
      c.stroke()
    }
    sweep(this.marks, (m) => (m.t += dt * 6) < 1)
    // Contour d'une brique cassée, qui s'ouvre et s'amincit
    sweep(this.boxes, (b) => (b.t += dt * 6) < 1)
    for (const b of this.boxes) { const o = 9 * (1 - (1 - b.t) ** 2); c.strokeStyle = b.col; c.lineWidth = 2 * (1 - b.t); c.strokeRect(b.x - o, b.y - o, b.w + 2 * o, b.h + 2 * o) }
    sweep(this.rings, (w) => (w.t += dt * 3.4) < 1)
    for (const w of this.rings) { c.beginPath(); c.arc(w.x, w.y, w.r * (1 - (1 - w.t) ** 3), 0, TAU); c.lineWidth = w.w * (1 - w.t); c.strokeStyle = w.col; c.stroke() }
    sweep(this.bolts, (b) => (b.t += dt * 6) < 1); c.strokeStyle = LIGHT; c.lineJoin = 'miter'
    for (const b of this.bolts) for (const to of b.to) { c.lineWidth = 2.4 * (1 - b.t); c.beginPath(); c.moveTo(b.from.x, b.from.y); for (let i = 1; i < 4; i++) c.lineTo(b.from.x + (to.x - b.from.x) * i / 4 + (i % 2 ? 6 : -6), b.from.y + (to.y - b.from.y) * i / 4 + (i % 2 ? -5 : 5)); c.lineTo(to.x, to.y); c.stroke() }
    sweep(this.words, (w) => (w.t += dt) < (w.size > 18 ? 0.8 : 0.45))
    for (const w of this.words) {
      const y = w.y - 24 * (1 - Math.exp(-w.t * 9))
      if (w.text[0] === '+') { const n = w.text.length; for (let i = 0; i < n; i++) this.put(this.letter(w.text[i], 13, w.col), w.x + (i - n / 2) * 8.4 - 2, y - 7) } else { c.font = type(w.size); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = w.col; c.fillText(w.text, w.x, y) }
    }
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
    if (k.gun) list.push([k.gun > 1 ? 'gun2' : 'gun'])
    if (g.magnet) list.push(['magnet', null, g.magnet])
    if (f.size) list.push([f.size > 0 ? 'big' : 'small', f.sizeT])
    if (f.pace) list.push([f.pace > 0 ? 'quick' : 'slow', f.paceT])
    if (f.power) list.push([f.power, f.powerT])
    // Une petite tour, à droite : les étages encore debout
    const tall = g.floors
    if (tall > 1) for (let i = 0; i < tall; i++) { c.fillStyle = i < tall - g.floor + 1 ? this.world.inks[0] : this.world.tone; c.fillRect(W - 20, 628 - i * 5, 12, 3) }
    list.forEach(([kind, left, n], i) => {
      const x = 8 + i * 34, y = 612, col = CAPS[kind].good ? LIGHT : RED
      this.put(this.badge(kind), x, y)
      if (left) { c.fillStyle = col; c.fillRect(x + 2, y + 21, 20 * left / BALL_TIME, 1.5) }
      if (n > 1) { c.fillStyle = col; c.font = type(11); c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillText(n, x + 23, y + 4) }
    })
  }
}
