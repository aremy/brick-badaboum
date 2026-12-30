import test from 'node:test'
import assert from 'node:assert/strict'
import { LEVELS, floorsOf, COUNT, COLS, PAR, WORLDS } from '../js/levels.js'
import { BRICKS } from '../js/catalog.js'
import { Game } from '../js/engine.js'
import { Bot } from '../js/bot.js'

const dice = (seed) => () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 2 ** 32 }

test('100 niveaux bien formés, tous différents, chacun avec son temps', () => {
  assert.equal(COUNT, 100); assert.equal(PAR.length, 100); assert.equal(WORLDS.length, 10)
  assert.equal(new Set(LEVELS.map((l) => l.join('/'))).size, 100)
  LEVELS.forEach((l, i) => { assert.ok(l.length <= 13); for (const r of l) { assert.equal(r.length, COLS, `niveau ${i + 1}`); for (const t of r) assert.ok(t === '.' || BRICKS[t], `niveau ${i + 1} : ${t}`) } })
})

test('chaque brique arrive au niveau annoncé, jamais avant', () => {
  for (const [type, { from }] of Object.entries(BRICKS)) {
    const first = LEVELS.findIndex((l) => l.some((r) => r.includes(type))) + 1
    assert.equal(first, from, `brique ${type}`)
  }
})

test('les étages sont de plus en plus nombreux, avec des briques déjà connues', () => {
  let before = 1
  for (let n = 1; n <= 100; n++) { const f = floorsOf(n); if (n % 10 === 0) f.push([]) /* le gardien */; assert.ok(f.length >= before && f.length <= 4); before = f.length; for (const r of f.slice(1).flat()) { assert.equal(r.length, COLS); for (const t of r) assert.ok(t === '.' || (BRICKS[t].from <= n && !'#lk'.includes(t)), `niveau ${n} : ${t}`) } }
  assert.equal(before, 4)
})

test('aucune brique n’est hors d’atteinte', () => {
  // On ouvre les cases de proche en proche depuis le bas, comme le ferait la balle
  LEVELS.forEach((rows, i) => {
    const h = rows.length + 1, at = (r, c) => (r < 0 || r >= h || c < 0 || c >= COLS ? null : r === h - 1 ? '.' : rows[r][c])
    const open = new Set([...Array(COLS)].map((_, c) => `${h - 1},${c}`)); let again = true
    const keysLeft = () => rows.some((row, r) => [...row].some((t, c) => t === 'k' && !open.has(`${r},${c}`)))
    while (again) {
      again = false
      for (let r = 0; r < h; r++) for (let c = 0; c < COLS; c++) {
        const t = at(r, c); if (open.has(`${r},${c}`) || t === '#' || (t === 'l' && keysLeft())) continue
        const from = [[r - 1, c], [r, c - 1], [r, c + 1], ...(t === 'h' ? [] : [[r + 1, c]])]
        if (from.some(([y, x]) => open.has(`${y},${x}`))) { open.add(`${r},${c}`); again = true }
      }
    }
    rows.forEach((row, r) => [...row].forEach((t, c) => { if (t !== '.' && t !== '#') assert.ok(open.has(`${r},${c}`), `niveau ${i + 1}, ligne ${r + 1}, colonne ${c + 1}`) }))
  })
})

for (let w = 0; w < 10; w++) test(`un joueur maladroit finit les niveaux ${w * 10 + 1} à ${w * 10 + 10}`, () => {
  for (let n = w * 10 + 1; n <= w * 10 + 10; n++) {
    let won = false
    for (let go = 0; go < 3 && !won; go++) {
      const rng = dice(n * 31 + go), g = new Game({ level: n, rng }), bot = new Bot(g, { error: 0.55, rng })
      while (g.state === 'play' && g.time < 1200) { bot.play(1 / 60); g.step(1 / 60); g.events.length = 0 }
      won = g.state === 'won'
    }
    assert.ok(won, `niveau ${n}`)
  }
})
