// Les règles du jeu, sans affichage ni son : le jeu, la démo de l'accueil et les tests s'en servent tel quel.
import { BRICKS, CAPS, BALL_TIME } from './catalog.js'
import { floorsOf, floorCount, guarded, COLS } from './levels.js'
import { enter, moveGuard, harm, bounce, GW, GH } from './guards.js'

export const W = 440, H = 640, PADDLE_Y = 584, PADDLE_H = 14, NET_Y = 608
export const BW = W / COLS, BH = 21, TOP = 40
export const WIDTHS = [50, 66, 86, 110, 134] // du cran -2 au cran +2
const STEP = 1 / 240
const LINE = 400 // le mur ne descend jamais plus bas
const THIN = 14 // briques restantes à l'écran qui font venir l'étage suivant
const MAX_BALLS = 9
const GUN_EDGE = 10 // distance minimale entre le canon central et le mur
const clamp = (v, a, b) => Math.max(a, Math.min(b, v))

/** Équipement de la raquette : remis à neuf à chaque niveau. */
export const freshKit = () => ({ width: 0, speed: 0, gun: 0 })

/** Descente à faire pour que chaque étage entre en entier : le premier est déjà là, une rangée vide les sépare. */
export const drops = (level) => { let n = 0; return floorsOf(level).map((f, i) => (i ? n += (f.length + 1) * BH : 0)) }
/** Tout le mur. Les étages à venir sont au-dessus de l'écran, à des hauteurs négatives. */
export const levelBricks = (level) => {
  const down = drops(level), last = Math.round(down.at(-1) / BH)
  return floorsOf(level).flatMap((rows, i) => rows.flatMap((row, r) => [...row].flatMap((type, c) =>
    type === '.' ? [] : [{ type, x: c * BW, y: TOP + r * BH - down[i], w: BW, h: BH, row: last + r - Math.round(down[i] / BH), col: c }])))
}
const seen = (k) => k.y + k.h > 0

/** Vitesse de départ de la balle : trois niveaux pour s'échauffer, puis une montée douce */
export const ballSpeed = (level) => 400 + 40 * Math.min(1, (level - 1) / 5) + 80 * ((level - 1) / 99)

export class Game {
  constructor({ level = 1, lives = 3, rng = Math.random, bricks = null, help = false }) {
    Object.assign(this, { level, rng, lives, kit: freshKit(), typed: false })
    this.drops = bricks ? [0] : drops(level); this.floor = 1; this.sunk = 0
    this.floors = bricks ? 1 : floorCount(level); this.guard = !bricks && guarded(level); this.boss = null; this.W = W; this.size = { BW, BH, TOP }
    this.bricks = (bricks || levelBricks(level)).map((b) => this.dress({ ...b }, b.type))
    this.paddle = { x: W / 2, target: W / 2, w: WIDTHS[this.kit.width + 2], stun: 0 }
    this.fx = { size: 0, sizeT: 0, pace: 0, paceT: 0, power: null, powerT: 0 }
    this.balls = []; this.caps = []; this.foes = []; this.shots = []; this.events = []
    this.net = 0; this.magnet = 0
    this.time = 0; this.score = 0; this.combo = 0; this.bestCombo = 0; this.lost = 0; this.downed = 0
    this.idle = 0; this.reload = 0; this.acc = 0; this.state = 'play'
    if (help) { this.kit.width = Math.max(1, this.kit.width); this.net = 1 }
    this.serve()
  }

  emit(type, data = {}) { this.events.push({ type, ...data }) }
  get locked() { return this.bricks.some((b) => b.type === 'k') }
  get left() { return this.bricks.reduce((n, b) => n + (b.type !== '#'), 0) }

  dress(b, type) {
    const def = BRICKS[type]
    Object.assign(b, { type, hp: def.hp, max: def.hp, heal: 0, flash: 0, solid: true })
    if (type === 'm') b.vx = (b.x + b.w / 2 < W / 2 ? 1 : -1) * (34 + this.level * 0.25)
    return b
  }

  // ---- Balles
  radius() { return [4.5, 6.5, 11][this.fx.size + 1] }
  speed(ball) {
    return ballSpeed(this.level) * (1 + Math.min(0.28, ball.hits * 0.025)) * [0.72, 1, 1.24][this.fx.pace + 1]
  }
  serve() {
    this.balls = [{ x: this.paddle.x, y: 0, vx: 0, vy: -1, stuck: true, off: 8, hits: 0, dull: false, bored: 0 }]
  }
  launch() {
    if (this.state !== 'play') return
    for (const b of this.balls) if (b.stuck) { b.stuck = false; this.aim(b); this.emit('launch') }
  }
  /** Le point de contact sur la raquette décide de l'angle. */
  aim(b) {
    const a = clamp((b.x - this.paddle.x) / (this.paddle.w / 2), -1, 1) * 1.05
    b.vx = Math.sin(a); b.vy = -Math.cos(a)
    // Fin de niveau : la balle penche un peu vers la brique la plus proche de sa route
    if (this.left > 4 && !this.boss) return
    let turn = this.boss ? Math.atan2(this.boss.x + this.boss.core - b.x, b.y - this.boss.y) - a : null
    for (const k of this.bricks) if (!this.isHard(k)) { const d = Math.atan2(k.x + k.w / 2 - b.x, b.y - k.y - k.h / 2) - a; if (turn === null || Math.abs(d) < Math.abs(turn)) turn = d }
    if (turn !== null) { const n = a + clamp(turn, -0.2, 0.2); b.vx = Math.sin(n); b.vy = -Math.cos(n) }
  }

  // ---- Boucle
  step(dt) {
    this.acc = Math.min(this.acc + dt, 0.1)
    while (this.acc >= STEP && this.state === 'play') { this.acc -= STEP; this.tick(STEP) }
  }

  tick(dt) {
    const p = this.paddle
    const waiting = this.balls.every((b) => b.stuck)
    if (!waiting) { this.time += dt; this.idle += dt }

    // Raquette
    p.w += (WIDTHS[this.kit.width + 2] - p.w) * Math.min(1, dt * 14)
    if (p.stun > 0) p.stun -= dt
    else {
      // À la souris et au doigt, la raquette colle au geste ; seule la raquette lourde traîne. Le clavier a ses vitesses dans main.js.
      const max = (this.kit.speed < 0 ? 520 : 9000) * dt
      p.x += clamp(p.target - p.x, -max, max)
    }
    // Avec un seul canon, au centre, la raquette dépasse du terrain pour viser les briques du bord.
    // Avec deux canons, chacun atteint déjà son bord. Le retour se fait en douceur.
    p.over = clamp((p.over || 0) + (this.kit.gun === 1 ? dt : -dt) * 6, 0, 1)
    const edge = p.w / 2 + (GUN_EDGE - p.w / 2) * p.over
    p.x = clamp(p.x, edge, W - edge)

    // Effets temporaires de la balle
    if (!waiting) for (const [k, zero] of [['size', 0], ['pace', 0], ['power', null]]) {
      if (this.fx[k + 'T'] > 0 && (this.fx[k + 'T'] -= dt) <= 0) { this.fx[k] = zero; this.emit('fade', { k }) }
    }

    this.moveWall(dt); this.moveBricks(dt); if (this.boss) moveGuard(this, dt, waiting)
    for (const b of this.balls) this.moveBall(b, dt)
    const before = this.balls.length, last = this.balls[0]?.x
    this.balls = this.balls.filter((b) => b.y < H + 24)
    if (!this.balls.length && before) return this.miss(last)

    this.moveShots(dt, waiting)
    this.moveCaps(dt)
    this.moveFoes(dt)

    // Coup de main : les dernières briques ne doivent pas traîner en longueur
    if (this.idle > 4 && this.left <= 8 && !this.caps.length) {
      this.idle = 0
      // Il tombe du haut de l'écran, dans une colonne sans acier : rien ne doit sembler sortir d'une brique incassable
      const free = [...Array(COLS)].map((_, c) => (c + 0.5) * BW).filter((x) => !this.bricks.some((k) => k.type === '#' && Math.abs(k.x + k.w / 2 - x) < k.w * 0.6))
      const kinds = ['multi', 'fire', 'gun'].filter((k) => CAPS[k].from <= this.level && !(k === 'gun' && (this.kit.gun || (!this.boss && this.bricks.every((b) => 'h#'.includes(b.type))))))
      this.drop(free.length ? free[Math.floor(this.rng() * free.length)] : W / 2, -10, kinds[Math.floor(this.rng() * kinds.length)])
    }
    if (this.state !== 'play' || this.left || this.boss) return
    if (this.guard) { this.guard = false; this.floor = this.floors; enter(this) } else { this.state = 'won'; this.emit('won') }
  }

  /** Le mur s'éclaircit : l'étage suivant descend. Une brique restée trop bas le retient ; l'acier, lui, s'effrite. */
  moveWall(dt) {
    if (this.sunk >= this.drops.at(-1)) return
    let n = 0, low = 0
    for (const k of this.bricks) if (k.type !== '#' && seen(k)) { if (k.y > TOP - 1) n++; low = Math.max(low, k.y + k.h) }
    const goal = this.drops[this.floor - 1]
    if (this.sunk >= goal) { if (n < THIN) { this.floor++; this.emit('floor', { n: this.floor, of: this.floors }) } return }
    const d = Math.min(230 * dt, goal - this.sunk, LINE - low)
    if (d <= 0) return
    this.sunk += d; for (const k of this.bricks) k.y += d
    this.bricks = this.bricks.filter((k) => k.type !== '#' || k.y + k.h < LINE || this.emit('dust', { b: k }))
  }

  moveBricks(dt) {
    if (this.boss) this.bricks = this.bricks.filter((b) => !b.life || (b.life -= dt) > 0 || this.emit('dust', { b }))
    for (const b of this.bricks) {
      if (b.flash > 0) b.flash -= dt
      if (b.type === 'f') b.solid = (this.time + b.col * 0.35 + b.row * 0.2) % 4.6 < 3
      if (b.type === 'r' && b.hp < b.max && (b.heal -= dt) <= 0) { b.hp = b.max; this.emit('heal', { b }) }
      if (b.type !== 'm') continue
      const nx = b.x + b.vx * dt
      const hit = nx < 0 || nx + b.w > W || this.bricks.some((o) => o !== b && o.row === b.row && nx < o.x + o.w && nx + b.w > o.x && Math.sign(o.x - b.x) === Math.sign(b.vx))
      if (hit) b.vx *= -1; else b.x = nx
    }
  }

  moveBall(b, dt) {
    const p = this.paddle, r = this.radius()
    if (b.stuck) { b.off = clamp(b.off, -p.w / 2, p.w / 2); b.x = clamp(p.x + b.off, r, W - r); b.y = PADDLE_Y - r; return }
    const s = this.speed(b)
    b.x += b.vx * s * dt; b.y += b.vy * s * dt; b.bored += dt
    if (b.x < r) { b.x = r; b.vx = Math.abs(b.vx); this.emit('wall', { x: 0, y: b.y }) }
    if (b.x > W - r) { b.x = W - r; b.vx = -Math.abs(b.vx); this.emit('wall', { x: W, y: b.y }) }
    if (b.y < r) { b.y = r; b.vy = Math.abs(b.vy); this.emit('wall', { x: b.x, y: 0 }) }

    if (b.vy > 0 && b.y + r > PADDLE_Y && b.y < PADDLE_Y + PADDLE_H && Math.abs(b.x - p.x) < p.w / 2 + r * 0.8) {
      this.combo = 0; b.hits++; b.bored = 0
      b.y = PADDLE_Y - r
      this.aim(b)
      if (this.magnet > 0) { this.magnet--; b.stuck = true; b.off = b.x - p.x; this.emit('stick') }
      else this.emit('paddle', { x: b.x })
      return
    }
    if (this.net && b.vy > 0 && b.y + r > NET_Y) { this.net--; b.y = NET_Y - r; b.vy = -Math.abs(b.vy); b.bored = 0; this.emit('net', { x: b.x }) }

    // Une seule brique par pas : la plus proche du centre de la balle
    let best = null, bd = r * r
    for (const k of this.bricks) {
      if (!k.solid) continue
      const dx = b.x - clamp(b.x, k.x, k.x + k.w), dy = b.y - clamp(b.y, k.y, k.y + k.h), d = dx * dx + dy * dy
      if (d < bd) { bd = d; best = k }
    }
    if (best) this.touch(b, best, r)
    else if (this.boss) bounce(this, b, r)

    // Jamais de va-et-vient horizontal sans fin, ni de boucle entre deux aciers
    if (b.bored > 6) { b.bored = 3; const a = Math.atan2(b.vy, b.vx) + (this.rng() - 0.5) * 0.7; b.vx = Math.cos(a); b.vy = Math.sin(a) }
    if (Math.abs(b.vy) < 0.24) b.vy = 0.24 * (b.vy < 0 ? -1 : 1)
    const n = Math.hypot(b.vx, b.vy); b.vx /= n; b.vy /= n
  }

  touch(b, k, r) {
    const hard = this.isHard(k)
    if (this.fx.power === 'fire' && !hard) { this.damage(k, Infinity, 'fire'); b.bored = 0; return }
    // Face touchée : celle où la balle est la moins enfoncée, sans tenir compte d'une face collée à une autre brique
    const free = (dx, dy) => !this.bricks.some((o) => o !== k && o.solid && Math.abs(o.x + o.w / 2 - (k.x + k.w / 2 + dx * k.w)) < k.w * 0.45 && Math.abs(o.y - (k.y + dy * k.h)) < 2)
    const faces = [
      { nx: 0, ny: 1, d: k.y + k.h + r - b.y }, { nx: 0, ny: -1, d: b.y - (k.y - r) },
      { nx: 1, ny: 0, d: k.x + k.w + r - b.x }, { nx: -1, ny: 0, d: b.x - (k.x - r) },
    ].filter((f) => b.vx * f.nx + b.vy * f.ny < 0 && free(f.nx, f.ny)).sort((a, c) => a.d - c.d)
    const f = faces[0]
    if (!f) { // coincée dans un angle rentrant : demi-tour
      b.vx *= -1; b.vy *= -1
    } else {
      if (f.nx) { b.vx = f.nx * Math.abs(b.vx); b.x += f.nx * f.d } else { b.vy = f.ny * Math.abs(b.vy); b.y += f.ny * f.d }
    }
    if (hard || (k.type === 'h' && f?.ny === 1)) { k.flash = 0.12; this.emit('clank', { b: k }); return }
    if (this.fx.power === 'foam' && (b.dull = !b.dull)) { this.emit('foam', { x: b.x, y: b.y }); return }
    b.bored = 0
    const near = this.fx.power === 'zap' ? this.near(k, 78).slice(0, 3) : []
    this.damage(k, this.fx.size > 0 ? 2 : 1, 'ball')
    if (near.length) this.emit('zap', { from: { x: k.x + k.w / 2, y: k.y + k.h / 2 }, to: near.map((o) => ({ x: o.x + o.w / 2, y: o.y + o.h / 2 })) })
    for (const o of near) this.damage(o, 1, 'zap')
  }

  isHard(k) { return k.type === '#' || (k.type === 'l' && this.locked) }
  near(k, dist) {
    const d = (o) => Math.hypot(o.x - k.x, (o.y - k.y) * 1.4)
    return this.bricks.filter((o) => o !== k && seen(o) && !this.isHard(o) && d(o) < dist).sort((a, b) => d(a) - d(b))
  }

  damage(k, n, how) {
    if (!this.bricks.includes(k) || this.isHard(k)) return
    this.idle = 0
    if (k.type === '?') { // se révèle, et ce coup ne compte pas
      const pool = Object.keys(BRICKS).filter((t) => !'#?lkh'.includes(t) && BRICKS[t].from <= this.level)
      this.dress(k, pool[Math.floor(this.rng() * pool.length)]); k.flash = 0.2
      this.emit('reveal', { b: k })
      if (n !== Infinity) return
    }
    k.hp -= n; k.flash = 0.1; k.heal = 6
    if (k.hp > 0) return this.emit('hit', { b: k, how })
    this.bricks.splice(this.bricks.indexOf(k), 1)
    this.combo++; this.bestCombo = Math.max(this.bestCombo, this.combo)
    this.score += 10 * k.max * Math.min(8, 1 + Math.floor(this.combo / 4))
    this.emit('break', { b: k, how, combo: this.combo })
    const cx = k.x + k.w / 2, cy = k.y + k.h / 2
    if (k.type === 'x') {
      this.emit('boom', { x: cx, y: cy })
      for (const o of this.near(k, 62)) this.damage(o, 2, 'boom')
    } else if (k.type === 'k') {
      // Cadenas ouverts : ils deviennent des briques simples, et cela se voit
      if (!this.locked) { const open = this.bricks.filter((b) => b.type === 'l'); for (const b of open) this.dress(b, '1'); this.emit('unlock', { open }) }
    }
    else if ('bB'.includes(k.type)) this.foes.push({ kind: 'bomb', armor: k.type === 'B', x: cx, y: cy, t: 0, vx: 0, vy: 50 })
    else if ('nN'.includes(k.type)) this.foes.push({ kind: 'hornet', armor: k.type === 'N', x: cx, y: cy, x0: clamp(cx, 70, W - 70), y0: cy, t: 0, dir: this.rng() < 0.5 ? -1 : 1 })
    else if (k.type === 'g') this.drop(cx, cy, this.pick(true))
    else if (this.rng() < 0.2 && this.caps.length < 4) this.drop(cx, cy, this.pick())
  }

  // ---- Bonus et malus
  /** Tire une capsule qui a du sens ici : selon l'équipement, les briques à l'écran et le niveau. */
  pick(good) {
    const { width, speed, gun } = this.kit, fx = this.fx
    const near = this.bricks.filter((k) => k.type !== '#' && seen(k)), part = (f) => near.filter(f).length / (near.length || 1)
    const tough = part((k) => k.hp > 1), helmets = part((k) => k.type === 'h'), prey = part((k) => 'bn'.includes(k.type)) > 0 || this.foes.some((f) => !f.armor), few = this.left < 5 && !this.boss
    const useless = {
      fire: few, zap: few || !!this.boss, foam: few,
      wide: width >= 2, narrow: width <= -2, swift: speed >= (this.typed ? 1 : 0), /* au doigt et à la souris, elle ne sert qu'à annuler la raquette lourde */ heavy: speed <= -1, gun: gun >= 1 || helmets > 0.6, gun2: gun !== 1 || helmets > 0.6, disarm: gun === 0,
      solo: this.balls.length < 2, multi: this.balls.length > 6, net: this.net > 0, magnet: this.magnet > 0, life: this.lives >= 5,
      big: fx.size > 0, small: fx.size < 0, slow: fx.pace < 0, quick: fx.pace > 0,
    }
    // La part des malus monte de 15 % à 38 %
    const fit = { big: 1 + 2 * tough, fire: 1 + 2 * tough, zap: near.length > 20 ? 1.6 : 1, multi: near.length > 20 ? 1.4 : 1, gun: (prey ? 2 : 1) * (1 - helmets), gun2: (prey ? 2 : 1) * (1 - helmets) }
    const weigh = (k, c) => c.weight * (fit[k] ?? 1) * (this.level - c.from < 5 ? 1.8 : 1) // les nouveautés se montrent
    const wantGood = good ?? this.rng() > (this.level < 4 ? 0 : 0.15 + 0.23 * (this.level / 100))
    const pool = Object.entries(CAPS).filter(([k, c]) => c.good === wantGood && c.from <= this.level && !useless[k] && !this.caps.some((o) => o.kind === k))
    let n = this.rng() * pool.reduce((s, [k, c]) => s + weigh(k, c), 0)
    for (const [k, c] of pool) if ((n -= weigh(k, c)) <= 0) return k
    return pool.at(-1)?.[0] ?? 'multi'
  }
  drop(x, y, kind) { this.caps.push({ x: clamp(x, 14, W - 14), y, kind, t: 0 }) }

  moveCaps(dt) {
    const p = this.paddle
    this.caps = this.caps.filter((c) => {
      c.t += dt; c.y += (150 + this.level * 0.4) * dt
      if (c.y > PADDLE_Y - 9 && c.y < PADDLE_Y + PADDLE_H + 6 && Math.abs(c.x - p.x) < p.w / 2 + 10) { this.take(c.kind); return false }
      return c.y < H + 20
    })
  }

  take(kind) {
    const k = this.kit, fx = this.fx
    const shift = (key, by) => { fx[key] = clamp(fx[key] + by, -1, 1); fx[key + 'T'] = fx[key] ? BALL_TIME : 0 }
    // Le contraire annule d'abord : feu + mousse = balle normale
    const power = (v, against) => { const off = against.includes(fx.power); fx.power = off ? null : v; fx.powerT = off ? 0 : BALL_TIME }
    const act = {
      wide: () => { k.width = Math.min(2, k.width + 1) }, narrow: () => { k.width = Math.max(-2, k.width - 1) },
      swift: () => { k.speed = Math.min(1, k.speed + 1) }, heavy: () => { k.speed = Math.max(-1, k.speed - 1) },
      gun: () => { k.gun = Math.max(1, k.gun) }, gun2: () => { k.gun = 2 }, disarm: () => { k.gun = Math.max(0, k.gun - 1) },
      big: () => shift('size', 1), small: () => shift('size', -1), quick: () => shift('pace', 1), slow: () => shift('pace', -1),
      fire: () => power('fire', ['foam']), zap: () => power('zap', ['foam']), foam: () => power('foam', ['fire', 'zap']),
      net: () => { this.net = 1 }, magnet: () => { this.magnet = 5 }, life: () => { this.lives = Math.min(5, this.lives + 1) },
      multi: () => {
        for (const b of [...this.balls]) for (const a of [-0.35, 0.35]) if (this.balls.length < MAX_BALLS) {
          const base = b.stuck ? -Math.PI / 2 : Math.atan2(b.vy, b.vx)
          this.balls.push({ ...b, stuck: false, vx: Math.cos(base + a), vy: Math.sin(base + a) })
        }
      },
      solo: () => { this.balls = [this.balls.reduce((a, b) => (b.y < a.y ? b : a))] },
    }
    act[kind]()
    this.score += CAPS[kind].good ? 50 : 0
    this.emit('take', { kind })
  }

  // ---- Tirs
  moveShots(dt, waiting) {
    if (this.kit.gun && !waiting && this.paddle.stun <= 0 && (this.reload -= dt) <= 0) {
      this.reload = 0.6
      const p = this.paddle
      for (const x of this.kit.gun === 2 ? [p.x - p.w / 2 + 7, p.x + p.w / 2 - 7] : [p.x]) this.shots.push({ x, y: PADDLE_Y - 6 })
      this.emit('shoot')
    }
    this.shots = this.shots.filter((s) => {
      s.y -= 520 * dt
      const foe = this.foes.find((f) => Math.abs(f.x - s.x) < 14 && Math.abs(f.y - s.y) < 14)
      if (foe) {
        if (foe.armor) this.emit('clank', { x: s.x, y: s.y })
        else { this.foes.splice(this.foes.indexOf(foe), 1); this.downed++; this.score += 100; this.emit('down', { x: foe.x, y: foe.y }) }
        return false
      }
      const B = this.boss
      if (B && !B.ghost && Math.abs(s.x - B.x) < GW && Math.abs(s.y - B.y) < GH) { harm(this, 1, s.x, s.y, true); return false }
      const k = this.bricks.find((o) => o.solid && s.x > o.x && s.x < o.x + o.w && s.y < o.y + o.h && s.y > o.y)
      if (!k) return s.y > -10
      if (this.isHard(k) || k.type === 'h') { k.flash = 0.12; this.emit('clank', { b: k }) } else this.damage(k, 1, 'shot')
      return false
    })
  }

  // ---- Bombes et intrus
  moveFoes(dt) {
    const p = this.paddle
    this.foes = this.foes.filter((f) => {
      f.t += dt
      if (f.kind === 'bomb') { f.vy = Math.min(270, f.vy + 210 * dt); f.y += f.vy * dt }
      else if (f.t < 2.4) { // une boucle qui dérive vers le bas…
        const a = f.t * 3.4, k = Math.min(1, f.t * 2)
        f.x = f.x0 + Math.sin(a) * 52 * f.dir * k; f.y = f.y0 + f.t * 42 + (1 - Math.cos(a)) * 16
        f.x = clamp(f.x, 12, W - 12)
      } else { // …puis une ligne droite vers l'endroit où se trouvait la raquette
        if (!f.vy) {
          const dx = p.x - f.x, dy = PADDLE_Y - f.y, n = Math.hypot(dx, dy) || 1, s = 190 + this.level * 0.5
          f.vx = dx / n * s; f.vy = Math.max(60, dy / n * s); this.emit('dive', { x: f.x, y: f.y })
        }
        f.x += f.vx * dt; f.y += f.vy * dt
      }
      if (this.fx.power === 'fire' && !f.armor && this.balls.some((b) => Math.hypot(b.x - f.x, b.y - f.y) < 18)) {
        this.downed++; this.score += 100; this.emit('down', { x: f.x, y: f.y }); return false
      }
      if (f.y > PADDLE_Y - 9 && f.y < PADDLE_Y + PADDLE_H + 4 && Math.abs(f.x - p.x) < p.w / 2 + 9) { this.hurt(f); return false }
      return f.y < H + 20
    })
  }
  /** Un choc ne coûte jamais une balle : un cran de largeur, ou une seconde d'étourdissement. */
  hurt(f) {
    if (this.kit.width > -2) this.kit.width--; else this.paddle.stun = 1
    this.emit('hurt', { x: f.x, y: f.y })
  }

  miss(x = W / 2) {
    this.lives--; this.lost++; this.combo = 0
    this.caps = []; this.foes = []; this.shots = []; this.magnet = 0
    Object.assign(this.fx, { size: 0, sizeT: 0, pace: 0, paceT: 0, power: null, powerT: 0 })
    if (this.lives <= 0) { this.state = 'over'; this.emit('over', { x }) } else { this.serve(); this.emit('miss', { x }) }
  }
}
