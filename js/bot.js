// Un joueur automatique et maladroit : il anime l'accueil, et vérifie dans les tests que chaque niveau se termine.
import { W, PADDLE_Y } from './engine.js'

export class Bot {
  constructor(game, { error = 0.25, rng = Math.random, dodge = true } = {}) { Object.assign(this, { game, error, rng, dodge, aim: 0, last: null }) }
  play(dt) {
    const g = this.game, p = g.paddle
    if (g.balls.some((b) => b.stuck)) { this.wait = (this.wait || 0) + dt; if (this.wait > 0.5) { this.wait = 0; g.launch() } }
    const down = g.balls.filter((b) => !b.stuck && b.vy > 0).sort((a, b) => (PADDLE_Y - a.y) / a.vy - (PADDLE_Y - b.y) / b.vy)[0]
    if (down !== this.last) { this.last = down; this.aim = (this.rng() * 2 - 1) * this.error * 2 }
    let goal = p.x
    if (down) {
      const span = W - 14
      let x = down.x - 7 + down.vx / down.vy * (PADDLE_Y - down.y)
      x = ((x % (2 * span)) + 2 * span) % (2 * span)
      goal = (x > span ? 2 * span - x : x) + 7 + this.aim * p.w / 2
    } else if (g.caps.length) goal = g.caps[0].x
    const max = 420 * dt
    p.target = p.x + Math.max(-max, Math.min(max, goal - p.x))
  }
}
