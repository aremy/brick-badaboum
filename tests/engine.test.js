import test from 'node:test'
import assert from 'node:assert/strict'
import { Game, WIDTHS, W, BW, BH, TOP, PADDLE_Y, freshKit, levelBricks } from '../js/engine.js'
import { harm } from '../js/guards.js'
import { CAPS, BRICKS, GUARDS, BALL_TIME } from '../js/catalog.js'
import { S } from '../js/strings.js'
import { PADDLES, BALLS, hasSign } from '../js/draw.js'
import { FEATS, count, owned } from '../js/progress.js'

const at = (type, col, row) => ({ type, x: col * BW, y: 100 + row * BH, w: BW, h: BH, row, col })
const make = (list, o = {}) => new Game({ level: 90, rng: () => 0.99, bricks: list.map((a) => at(...a)), ...o })
const run = (g, s) => { for (let i = 0; i < s * 60; i++) g.step(1 / 60) }
const kinds = (g) => g.events.map((e) => e.type)

test('raquette : l’effet reste jusqu’à son contraire', () => {
  const g = make([['1', 0, 0]]); g.take('wide'); g.launch(); g.balls[0].vy = 0; run(g, 0.1)
  assert.equal(g.kit.width, 1); g.take('narrow'); assert.equal(g.kit.width, 0)
  g.take('gun2'); g.take('gun'); assert.equal(g.kit.gun, 2, 'un tir simple ne retire pas le double'); g.take('disarm'); assert.equal(g.kit.gun, 1)
  for (let i = 0; i < 9; i++) g.take('narrow'); assert.equal(WIDTHS[g.kit.width + 2], 50)
})

test('balle : l’effet s’use, ou s’annule avec son contraire', () => {
  const g = make([['#', 0, 0], ['1', 10, 0]]); g.take('big'); g.take('fire'); g.launch(); g.magnet = 0
  const alive = () => { g.balls = [{ x: 220, y: 400, vx: 0, vy: -1, hits: 0, bored: 0 }] }
  for (let i = 0; i < BALL_TIME + 1; i++) { alive(); run(g, 1) }
  assert.equal(g.fx.size, 0); assert.equal(g.fx.power, null)
  g.take('quick'); g.take('slow'); assert.equal(g.fx.pace, 0); g.take('fire'); g.take('foam'); assert.equal(g.fx.power, null)
})

test('une balle perdue coûte une réserve, le filet la sauve', () => {
  const g = make([['1', 0, 0]]); const fall = () => { g.balls = [{ x: 400, y: 600, vx: 0, vy: 1, hits: 0, bored: 0 }]; g.paddle.x = g.paddle.target = 60 }
  g.net = 1; fall(); run(g, 0.3); assert.equal(g.lives, 3); assert.equal(g.net, 0)
  fall(); run(g, 0.5); assert.equal(g.lives, 2); assert.equal(g.lost, 1)
})

test('pétard, clé, casque, mystère, acier', () => {
  let g = make([['x', 4, 1], ['2', 5, 1], ['#', 3, 1], ['1', 9, 5]]); g.damage(g.bricks[0], 1); assert.deepEqual(g.bricks.map((b) => b.type), ['#', '1'])
  g = make([['l', 4, 1], ['k', 8, 1]]); g.damage(g.bricks[0], 1); assert.equal(g.left, 2); g.damage(g.bricks[1], 1); assert.ok(kinds(g).includes('unlock')); g.damage(g.bricks[0], 1); assert.equal(g.left, 0)
  g = make([['h', 5, 1]]); g.touch({ x: 220, y: 100 + 2 * BH + 3, vx: 0, vy: -1 }, g.bricks[0], 6.5); assert.equal(g.left, 1, 'protégée par en dessous'); g.touch({ x: 220, y: 100 + BH - 3, vx: 0, vy: 1 }, g.bricks[0], 6.5); assert.equal(g.left, 0)
  g = make([['?', 5, 1]]); g.damage(g.bricks[0], 1); assert.equal(g.left, 1); assert.notEqual(g.bricks[0].type, '?')
})

test('bombes et intrus : un choc rétrécit, un tir n’arrête que les non blindés', () => {
  for (const armor of [false, true]) {
    const g = make([['1', 0, 0]]); g.foes = [{ kind: 'bomb', armor, x: 220, y: 300, vy: 50, t: 0 }]; g.shots = [{ x: 220, y: 330 }]; run(g, 0.2)
    assert.equal(g.foes.length, armor ? 1 : 0)
  }
  const g = make([['1', 0, 0]]); g.foes = [{ kind: 'bomb', armor: true, x: 220, y: PADDLE_Y - 20, vy: 200, t: 0 }]; run(g, 0.3)
  assert.equal(g.kit.width, -1); assert.equal(g.lives, 3)
  for (const type of 'nN') { const n = make([[type, 5, 0], ['1', 0, 0]]); n.damage(n.bricks[0], 1); run(n, 6); assert.equal(n.foes.length, 0, 'il finit par sortir ou toucher') }
})

test('la raquette suit un geste vif sans traîner, sauf quand elle est lourde', () => {
  for (const speed of [-1, 0, 1]) {
    const g = make([['1', 0, 0]]); g.kit.speed = speed; let late = 0
    for (let i = 0; i <= 8; i++) { g.paddle.target = 60 + i * 40; g.step(1 / 60); if (i > 2) late = Math.max(late, Math.abs(g.paddle.target - g.paddle.x)) }
    assert.ok(speed < 0 ? late > 100 : late < 1, `${speed} ${late}`)
  }
})

test('en mode tir, toutes les colonnes sont à portée, bords compris', () => {
  for (const gun of [1, 2]) for (const width of [-2, 0, 2]) for (const side of [0, W]) {
    const g = make([['1', 0, 0], ['1', 10, 0], ['1', 5, 0]]); g.kit = { width, speed: 0, gun }; g.balls[0].stuck = true
    g.paddle.target = side; run(g, 1); g.shots = []; g.launch(); g.balls[0].y = 300; g.balls[0].vx = 0; g.balls[0].vy = 0.0001
    run(g, 0.7); assert.ok(g.shots.some((s) => side ? s.x > W - 40 && s.x < W : s.x > 0 && s.x < 40), `${gun} ${width} ${side}`)
    g.kit.gun = 0; run(g, 0.5); assert.ok(g.paddle.x >= g.paddle.w / 2 - 0.01 && g.paddle.x <= W - g.paddle.w / 2 + 0.01, 'sans canon, elle revient entière')
  }
})

test('un bonus tiré est toujours utile', () => {
  let i = 0; const g = make([['1', 0, 0]], { rng: () => (i = (i + 0.137) % 1) }); g.kit = { width: 2, speed: 1, gun: 2 }
  for (let n = 0; n < 200; n++) { const k = g.pick(true); assert.ok(CAPS[k].good && !['wide', 'swift', 'gun', 'gun2'].includes(k), k) }
})

test('le tirage suit le niveau en cours', () => {
  let i = 0; const rng = () => (i = (i + 0.137) % 1), all = (g, n = 300) => new Set([...Array(n)].map(() => g.pick(true)))
  const early = new Game({ level: 3, rng }); for (const k of all(early)) assert.ok(CAPS[k].from <= 3, k)
  assert.ok(!all(make([['h', 0, 0], ['h', 1, 0], ['h', 2, 0]], { rng })).has('gun'), 'un tir rebondit sur les casques')
  assert.ok(!all(make([['1', 0, 0]], { rng })).has('fire'), 'pas de feu pour une seule brique')
  const g = make([...Array(8)].map((_, c) => ['1', c, 0]), { rng }); assert.ok(!all(g).has('swift'), 'raquette vive : inutile au doigt'); g.typed = true; assert.ok(all(g).has('swift'))
  g.drop(100, 100, 'fire'); assert.ok(!all(g).has('fire'), 'jamais deux fois la même à l’écran')
})

test('rien ne tombe d’une brique incassable', () => {
  const steel = [...Array(9)].map((_, c) => ['#', c, 0])
  for (let n = 0; n < 40; n++) {
    const g = make([...steel, ['1', 10, 4]], { rng: Math.random }); g.launch(); g.balls = [{ x: 100, y: 400, vx: 0, vy: -1, hits: 0, bored: 0 }]; g.idle = 5; g.step(1 / 60)
    assert.equal(g.caps.length, 1); assert.ok(g.caps[0].y < 0 && g.caps[0].x > 9 * BW, 'il tombe du haut, loin de l’acier')
  }
  const g = make([['l', 4, 1], ['k', 8, 1]]); g.damage(g.bricks[1], 1); assert.equal(g.bricks[0].type, '1', 'cadenas ouvert : une brique simple')
})

test('chaque niveau repart à neuf', () => { const g = new Game({ level: 40 }); assert.deepEqual(g.kit, freshKit()); assert.equal(g.lives, 3) })

test('le mur descend étage par étage, l’acier s’effrite en bas', () => {
  const g = new Game({ level: 79 }); assert.equal(g.drops.length, 4); assert.ok(Math.min(...g.bricks.map((b) => b.y)) < 0)
  assert.ok(levelBricks(5).every((b) => b.y >= TOP), 'les dix premiers niveaux tiennent à l’écran')
  for (let i = 0; i < 4000 && g.left; i++) { g.balls = [{ x: 220, y: 500, vx: 0, vy: 0.01, hits: 0, bored: 0 }]; const k = g.bricks.find((b) => b.type !== '#' && !g.isHard(b) && b.y > 0); if (k && i % 5 === 0) g.damage(k, 9, 'ball'); g.foes = []; g.caps = []; g.step(1 / 60); assert.ok(g.bricks.every((b) => b.y + b.h <= 401)) }
  assert.equal(g.floor, 4); assert.equal(g.state, 'won')
})

test('un gardien attend au bout de chaque monde', () => {
  assert.equal(GUARDS.length, 10)
  for (let w = 0; w < 10; w++) {
    const g = new Game({ level: w * 10 + 10 }), keep = () => { g.caps = []; g.balls = [{ x: 20, y: 500, vx: 0, vy: 0.01, hits: 0, bored: 0 }] } // sans capsule : un canon l'abattrait trop tôt
    g.bricks = []; keep(); g.step(1 / 60); assert.ok(g.boss && g.state === 'play', 'le mur vidé, il arrive')
    let acts = 0; for (let i = 0; i < 60 * 25; i++) { keep(); g.step(1 / 60); acts += g.events.splice(0).filter((e) => e.type === 'act').length; assert.ok(g.bricks.length <= 12 && g.boss.x > 80 && g.boss.x < W - 80) }
    assert.ok(acts >= 3); assert.equal(g.lives, 3, 'ses attaques ne coûtent pas de balle')
    for (const k of g.bricks) assert.ok(BRICKS[k.type].from <= g.level && k.y > 100 && k.y < 220, `${k.type} ${k.y}`)
    for (let i = 0; i < 6000 && g.boss; i++) { keep(); g.step(1 / 60); if (!g.boss) break; const key = g.bricks.find((b) => b.type === 'k'); if (key) g.damage(key, 9, 'ball'); harm(g, 1, g.boss.x + g.boss.core, 80, false) }
    g.step(1 / 60); assert.equal(g.state, 'won')
  }
  assert.equal(new Game({ level: 41 }).guard, false)
})

test('textes en deux langues, signes et récompenses au complet', () => {
  for (const [k, v] of Object.entries(S)) assert.ok(v.length === 2 && v[0] && v[1], k)
  for (const d of [...Object.values(BRICKS), ...Object.values(CAPS), ...GUARDS]) for (const f of ['name', 'text']) assert.ok(d[f].length === 2 && d[f][0] && d[f][1])
  for (const [k, c] of Object.entries(CAPS)) { assert.ok(hasSign(k), k); if (c.opp) assert.ok(CAPS[c.opp].good !== c.good, k) }
  const s = { stars: { 1: 7 }, feats: {} }
  for (const i of [...PADDLES, ...BALLS]) { if (typeof i.need === 'string') assert.ok(FEATS[i.need] && S[i.need], i.id); else assert.ok(i.need <= 300); owned(i, s) }
  assert.equal(count(5), 2)
})
