import { Game, W, H, freshKit, levelBricks } from './engine.js'
import { Bot } from './bot.js'
import { View } from './render.js'
import { BRICKS, CAPS } from './catalog.js'
import { COUNT, PAR, WORLDS, worldOf } from './levels.js'
import { brick, capsule, PADDLES, BALLS } from './draw.js'
import { S } from './strings.js'
import { save, keep, erase } from './store.js'
import { count, total, owned, wardrobe } from './progress.js'
import { play, wake, sound } from './sound.js'

const $ = (s) => document.querySelector(s)
const app = $('#app'), field = $('#field'), panel = $('#panel'), bar = $('#bar')
const calm = matchMedia('(prefers-reduced-motion: reduce)')
const view = new View($('canvas'))

// ---- Langue
let L = 0
const tr = (pair) => pair[L]
const t = (key, v = {}) => tr(S[key]).replace(/\{(\w+)\}/g, (_, k) => v[k])
function setLang(lang) { save.lang = lang; L = lang === 'fr' ? 0 : 1; document.documentElement.lang = lang }
setLang(save.lang || (navigator.languages.map((l) => l.slice(0, 2)).find((l) => l === 'fr' || l === 'en') || 'en'))
const clock = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`

// ---- Petites briques d'interface
function h(tag, props = {}, ...kids) {
  const e = document.createElement(tag)
  for (const [k, v] of Object.entries(props)) if (v !== undefined && v !== null && v !== false) { if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else if (k === 'style') e.style.cssText = v; else e.setAttribute(k, v === true ? '' : v) }
  e.append(...kids.flat(9).filter((x) => x !== null && x !== undefined && x !== false)); return e
}
const button = (label, onclick, cls = '', props = {}) => h('button', { type: 'button', class: cls, onclick: (e) => { wake(); play('tap'); onclick(e) }, ...props }, label)
/** Un dessin du jeu dans l'interface, net sur tous les écrans */
function picture(w, hh, paint, zoom = 1) {
  const r = Math.min(3, devicePixelRatio || 1) * zoom, e = h('canvas', { width: w * r, height: hh * r, style: `width:${w * zoom}px;height:${hh * zoom}px`, 'aria-hidden': 'true' }), c = e.getContext('2d')
  c.scale(r, r); paint(c); return e
}
const brickPic = (type, ink = world().inks[0], zoom = 1.5) => picture(52, 33, (c) => { c.translate(6, 6); const def = BRICKS[type]; brick(c, { type, hp: def.hp, max: def.hp, w: 40, h: 21 }, ink) }, zoom)
const capPic = (kind, zoom = 1.5) => picture(52, 34, (c) => { c.translate(26, 17); capsule(c, kind, CAPS[kind].good) }, zoom)
const starPic = (on) => { const e = h('span', { class: on ? 'star on' : 'star', 'aria-hidden': 'true' }); return e }

// ---- État
let game = null, bot = null, screen = 'home', card = null, tempo = 1, keys = new Set(), touch = null, kitAtStart = null
let look = 1 // niveau dont on montre les couleurs
const world = () => worldOf(look)
const playing = () => screen === 'game'

function paint(level) {
  look = level; const w = world(); view.theme(w)
  for (const [k, v] of Object.entries({ bg: w.bg, tone: w.tone, shade: w.shade, accent: w.inks[0], second: w.inks[1] })) document.documentElement.style.setProperty(`--${k}`, v)
  $('meta[name=theme-color]').content = w.shade
}
function dressUp() { view.paddle = PADDLES.find((p) => p.id === save.paddle) || PADDLES[0]; view.ball = BALLS.find((b) => b.id === save.ball) || BALLS[0] }

// ---- Accueil : le titre est fait de lettres à casser, et une partie automatique s'en charge
const ruler = document.createElement('canvas').getContext('2d')
/** Pose un mot sur toute la largeur `width`, haut à `y`. Rend une brique par lettre et le bas du mot. */
function wall(word, y, width, gap, inks) {
  const measure = (px) => { ruler.font = `800 ${px}px "Funnel Display", sans-serif`; return [...word].map((g) => ruler.measureText(g)) }
  const wide = (list) => list.reduce((n, m) => n + m.actualBoundingBoxLeft + m.actualBoundingBoxRight, 0)
  const px = 100 * (width - gap * (word.length - 1)) / wide(measure(100)), sizes = measure(px), hh = Math.max(...sizes.map((m) => m.actualBoundingBoxAscent + m.actualBoundingBoxDescent))
  let x = (W - width) / 2
  return [...word].map((text, i) => {
    const m = sizes[i], w = m.actualBoundingBoxLeft + m.actualBoundingBoxRight, k = { type: '1', x, y, w, h: hh, row: 0, col: 0, ink: inks[i % inks.length], glyph: { text, font: ruler.font, dx: m.actualBoundingBoxLeft, dy: -m.actualBoundingBoxDescent } }
    x += w + gap; return k
  })
}
function demo() {
  const [a, b] = world().inks, top = wall('BRICK', 40, 384, 9, ['#f1f4f7']), low = wall('BADABOUM', 40 + top[0].h + 14, 384, 6, [a, a, b, b])
  view.clear()
  game = new Game({ level: 1, bricks: [...top, ...low], lives: 99 })
  game.bricks.forEach((k, i) => { k.hp = k.max = 3; k.col = i * 2 })
  bot = new Bot(game, { error: 0.45 })
}

// ---- Partie
function start(level, { kit = freshKit(), lives = 3, help = false } = {}) {
  paint(level); view.clear(); kitAtStart = { ...kit }
  game = new Game({ level, kit, lives, help }); bot = null; screen = 'game'; tempo = 1; keys.clear()
  if (level === save.open) save.run = { level, kit: kitAtStart, lives: game.lives }
  keep()
  show()
  const types = [...new Set(levelBricks(level).map((b) => b.type))].filter((x) => x !== '1' && (BRICKS[x].from === level || !save.seen.includes(x)))
    .sort((a, b) => BRICKS[b].from - BRICKS[a].from).slice(0, 2)
  if (types.length) {
    open('intro', [h('h2', {}, t(types.length > 1 ? 'newBricks' : 'newBrick')), h('ul', { class: 'news' }, types.map((x) => h('li', {}, brickPic(x, undefined, 1.6), h('div', {}, h('h3', {}, tr(BRICKS[x].name)), h('p', {}, tr(BRICKS[x].text)))))), button(t('start'), close, 'main')])
    save.seen.push(...types.filter((x) => !save.seen.includes(x))); keep()
  }
}
function effectNote(kind) { const c = CAPS[kind]; return c.opp && !['multi', 'solo'].includes(kind) ? h('p', { class: 'note' }, t(c.ball ? 'lasts' : 'stays', { o: tr(CAPS[c.opp].name).toLowerCase() })) : null }

function firstTime(kind) {
  if (save.seen.includes(kind)) return
  save.seen.push(kind); keep()
  const c = CAPS[kind]
  open('intro', [h('h2', {}, t(c.good ? 'firstGood' : 'firstBad')), h('ul', { class: 'news' }, h('li', {}, capPic(kind, 1.6), h('div', {}, h('h3', {}, tr(c.name)), h('p', {}, tr(c.text)), effectNote(kind)))), button(t('goOn'), close, 'main')])
}

const soundLabel = () => `${t('sound')}${L ? '' : ' '}: ${t(save.sound ? 'on' : 'off')}`
function pause() {
  if (!playing() || card || game.state !== 'play') return
  open('pause', [h('h2', {}, t('pause')), !matchMedia('(pointer: coarse)').matches && h('p', { class: 'note' }, t('keys')), button(t('goOn'), close, 'main'), button(t('restart'), () => { close(); start(game.level, { kit: kitAtStart }) }), button(soundLabel(), (e) => { toggle('sound'); e.target.textContent = soundLabel() }), button(t('quit'), home)])
}

function win() {
  const { level } = game, before = wardrobe(save)
  const bits = 1 | (game.lost ? 0 : 2) | (game.time <= PAR[level - 1] ? 4 : 0)
  save.stars[level] = (save.stars[level] || 0) | bits
  const record = Math.max(save.best[level] || 0, game.score); save.best[level] = record
  save.open = Math.max(save.open, Math.min(COUNT, level + 1)); save.fails[level] = 0
  const kit = { ...game.kit }, lives = game.lives
  if (level + 1 === save.open) save.run = { level: level + 1, kit, lives: Math.max(3, lives) }
  const fresh = wardrobe(save).filter((x) => !before.includes(x)).map((x) => { const [k, id] = x.split(':'); return { k, item: (k === 'paddle' ? PADDLES : BALLS).find((i) => i.id === id) } })
  keep()
  const goals = [['starDone', 1], ['starSafe', 2], ['starTime', 4]]
  setTimeout(() => {
    if (!playing() || game.state !== 'won') return
    open('won', [
      h('h2', {}, t(level === COUNT ? 'end' : 'won')), level === COUNT && h('p', {}, t('endText')),
      h('ul', { class: 'goals' }, goals.map(([k, b]) => h('li', { class: bits & b ? 'got' : '' }, starPic(bits & b), t(k, { t: clock(PAR[level - 1]) }), k === 'starTime' && h('span', { class: 'mine' }, clock(game.time))))),
      h('p', { class: 'note' }, `${t('score', { n: game.score })}, ${t('best', { n: record }).toLowerCase()}`),
      fresh.map(({ k, item }) => h('div', { class: 'gift' }, stylePic(k, item), h('p', {}, t('gained', { n: tr(item.name) })))),
      level < COUNT ? button(t('next'), () => { close(); start(level + 1, { kit, lives }) }, 'main') : button(t('levels'), () => go('levels'), 'main'),
      button(t('restart'), () => { close(); start(level, { kit: kitAtStart }) }), fresh.length > 0 && button(t('styles'), () => go('styles')),
    ])
  }, 480)
}
function lose() {
  const { level, left } = game, n = save.fails[level] = (save.fails[level] || 0) + 1
  if (level === save.open) save.run = null
  if (n >= 6) save.open = Math.max(save.open, Math.min(COUNT, level + 1))
  keep()
  setTimeout(() => {
    if (!playing() || game.state !== 'over') return
    const again = (help) => () => { close(); start(level, { help }) }
    open('over', [h('h2', {}, t('over')), h('p', {}, left === 1 ? t('overOne') : t('overText', { n: left })), n >= 3 && h('p', { class: 'note' }, t('helpText')),
      n >= 3 && button(t('help'), again(true), 'main'), button(t('retry'), again(false), n >= 3 ? '' : 'main'), n >= 6 && level < COUNT && button(t('skip'), () => { close(); start(level + 1) }), button(t('quit'), home)])
  }, calm.matches ? 500 : 1100) // le temps que le mur s'écroule
}

// ---- Cartes et écrans
function open(kind, kids) {
  card = kind; keys.clear(); field.querySelector('.card')?.remove()
  const e = h('div', { class: `card ${kind}`, role: 'dialog', 'aria-modal': 'true' }, kids); e.setAttribute('aria-label', e.querySelector('h2').textContent)
  field.append(e); app.classList.add('carded'); e.querySelector('button.main')?.focus({ preventScroll: true })
}
function close() { card = null; field.querySelector('.card')?.remove(); app.classList.remove('carded'); tempo = 0.5; document.activeElement?.blur?.() } // reprise en douceur
/** Où reprendre : le dernier niveau ouvert, avec l'équipement gardé */
const resumeAt = () => (save.run?.level === save.open ? save.run : { level: save.open })
function home() { close(); paint(save.open); demo(); go('home') }
function go(name) { if (card) close(); if (playing() && name !== 'game') { paint(look); demo() } screen = name; show() }

const heading = (key) => h('header', {}, button(t('back'), home, 'back'), h('h1', {}, t(key)))
const starSum = () => h('p', { class: 'sum' }, starPic(true), t('stars', { n: total(save), m: COUNT * 3 }))

const SCREENS = {
  home: () => {
    const { level, kit, lives } = resumeAt(), fresh = level === 1 && !save.stars[1]
    return [h('h1', { class: 'hidden' }, 'Brick Badaboum'), h('nav', {}, button(fresh ? t('play') : t('resume', { n: level }), () => start(level, { kit: { ...freshKit(), ...kit }, lives }), 'main'),
      h('div', { class: 'pair' }, button(t('levels'), () => go('levels')), button(t('styles'), () => go('styles')), button(t('book'), () => go('book')), button(t('settings'), () => go('settings'))), !fresh && starSum())]
  },
  levels: () => [heading('levels'), starSum(), WORLDS.map((w, i) => h('section', { class: 'world', style: `--bg:${w.bg};--shade:${w.shade};--tone:${w.tone};--accent:${w.inks[0]}` }, h('h2', {}, tr(w.name)), h('ol', {}, [...Array(10)].map((_, j) => {
    const n = i * 10 + j + 1, off = n > save.open, s = count(save.stars[n])
    return h('li', {}, button([h('b', {}, n), h('span', { class: 'stars' }, [0, 1, 2].map((q) => starPic(q < s)))], () => start(n), s ? 'done' : '', { disabled: off, 'aria-label': `${t('level', { n })}, ${t('needStars', { n: s })}` }))
  }))))],
  book: () => {
    const tabs = { bricks: ['bricks', 'brickText'], good: ['good', 'goodText'], bad: ['bad', 'badText'] }, list = h('div', { role: 'tabpanel' }), row = h('div', { class: 'tabs', role: 'tablist' })
    const pick = (k) => {
      for (const b of row.children) b.setAttribute('aria-selected', b.dataset.k === k)
      const all = k === 'bricks' ? Object.entries(BRICKS).sort((a, b) => a[1].from - b[1].from).map(([x, d]) => [brickPic(x, undefined, 1.4), d]) : Object.entries(CAPS).filter(([, c]) => c.good === (k === 'good')).sort((a, b) => a[1].from - b[1].from).map(([x, d]) => [capPic(x, 1.4), d])
      list.replaceChildren(h('p', { class: 'lead' }, t(tabs[k][1])), h('ul', { class: 'book' }, all.map(([pic, d]) => h('li', {}, pic, h('div', {}, h('h2', {}, tr(d.name)), h('p', {}, tr(d.text)), h('p', { class: 'note' }, t('from', { n: d.from })))))))
    }
    row.append(...Object.keys(tabs).map((k) => button(t(tabs[k][0]), () => pick(k), '', { role: 'tab', 'data-k': k }))); pick('bricks')
    return [heading('book'), row, list]
  },
  styles: () => [heading('styles'), starSum(), h('p', { class: 'lead' }, t('stylesText')), [['paddle', PADDLES, 'paddles'], ['ball', BALLS, 'balls']].map(([k, items, title]) => h('section', {}, h('h2', {}, t(title)), h('ul', { class: `styles ${k}` }, items.map((i) => {
    const has = owned(i, save), on = save[k] === i.id
    return h('li', {}, button([stylePic(k, i), h('b', {}, tr(i.name)), h('span', { class: 'note' }, has ? (on ? t('worn') : '') : typeof i.need === 'number' ? t('needStars', { n: i.need }) : t(i.need))], () => { save[k] = i.id; keep(); dressUp(); const y = panel.scrollTop; show(); panel.scrollTop = y }, '', { disabled: !has, 'aria-pressed': on }))
  }))))],
  settings: () => {
    const row = (label, value, act) => h('li', {}, button([label, h('b', {}, value)], act))
    const flip = (k) => row(t(k), t(save[k] ? 'on' : 'off'), () => { toggle(k); show() })
    let sure = false
    return [heading('settings'), h('ul', { class: 'settings' }, flip('sound'), flip('shake'), 'vibrate' in navigator && flip('buzz'), row(t('language'), L ? 'English' : 'Français', () => { setLang(L ? 'fr' : 'en'); keep(); show() })), h('p', { class: 'lead' }, t('keys')), h('p', { class: 'lead' }, t('privacy')),
      button(t('reset'), (e) => { if (!sure) { sure = true; e.target.textContent = t('resetSure') } else { erase(); dressUp(); paint(1); demo(); e.target.textContent = t('resetDone'); e.target.disabled = true } }, 'danger')]
  },
}
const stylePic = (k, i) => (k === 'paddle' ? picture(100, 26, (c) => { c.translate(50, 6); i.draw(c, 90, 14) }) : picture(26, 26, (c) => { c.translate(13, 13); i.draw(c) }, 1.7))
function toggle(k) { save[k] = !save[k]; sound.on = save.sound; view.shaking = save.shake; keep(); if (save.sound) wake() }

let dials = {}
function show() {
  app.dataset.screen = screen
  panel.replaceChildren(...(playing() ? [] : SCREENS[screen]().flat(9).filter(Boolean))); panel.scrollTop = 0
  if (playing()) {
    dials = { score: h('span', { class: 'score' }), time: h('span', { class: 'time' }), lives: h('span', { class: 'lives', role: 'img' }) }
    bar.replaceChildren(h('b', {}, t('level', { n: game.level })), dials.lives, dials.time, dials.score, button(h('i'), pause, 'pause', { 'aria-label': t('pause') }))
  } else bar.replaceChildren()
}
function dial() {
  const set = (e, v) => { if (e.textContent !== v) e.textContent = v }
  set(dials.score, String(game.score)); const par = PAR[game.level - 1]
  set(dials.time, `${clock(game.time)} / ${clock(par)}`); dials.time.classList.toggle('late', game.time > par)
  if (dials.had !== game.lives) { const gone = dials.had > game.lives; dials.had = game.lives; dials.lives.replaceChildren(...[...Array(Math.max(0, game.lives))].map(() => h('i')), ...(gone ? [h('i', { class: 'gone' })] : [])); dials.lives.setAttribute('aria-label', t('reserve', { n: game.lives })) }
}

// ---- Commandes : souris directe, doigt relatif (il ne cache pas la raquette), clavier
const isUI = (e) => e.target.closest?.('button, a, .card, #panel')
const toField = (x) => { const r = view.canvas.getBoundingClientRect(); return (x - r.left) / r.width * W }
const live = () => playing() && !card
addEventListener('pointermove', (e) => {
  if (!live()) return
  if (e.pointerType === 'mouse') game.paddle.target = toField(e.clientX)
  else if (touch?.id === e.pointerId) { game.paddle.target = Math.max(0, Math.min(W, touch.from + (toField(e.clientX) - touch.x) * 1.35)) ; touch.moved = Math.max(touch.moved, Math.abs(e.clientX - touch.cx)) }
})
addEventListener('pointerdown', (e) => {
  wake(); if (!live() || isUI(e)) return
  if (e.pointerType === 'mouse') { if (e.button === 0) game.launch() } else touch = { id: e.pointerId, x: toField(e.clientX), cx: e.clientX, from: game.paddle.x, moved: 0 }
})
addEventListener('pointerup', (e) => { if (touch?.id !== e.pointerId) return; const tap = touch.moved < 12; touch = null; if (tap && live()) game.launch() })
addEventListener('pointercancel', () => { touch = null })
addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && !playing() && screen !== 'home') return home()
  if (!playing()) return
  if (e.key === 'Escape' || e.key === 'p' || e.key === 'P') { if (card === 'pause') close(); else pause(); return }
  if (card) return
  if (['ArrowLeft', 'ArrowRight', ' '].includes(e.key)) e.preventDefault()
  if (e.key === ' ' && !e.repeat) { wake(); game.launch() } else keys.add(e.key.length === 1 ? e.key.toLowerCase() : e.key)
})
addEventListener('keyup', (e) => keys.delete(e.key.length === 1 ? e.key.toLowerCase() : e.key))
addEventListener('blur', () => { keys.clear(); pause() })
document.addEventListener('visibilitychange', () => { if (document.hidden) pause() })

function steer() {
  const d = (keys.has('ArrowRight') || keys.has('d')) - (keys.has('ArrowLeft') || keys.has('q') || keys.has('a'))
  const p = game.paddle
  if (d) { steer.on = true; p.target = p.x + d * [4, 7.5, 11][game.kit.speed + 1] * steer.f } else if (steer.on) { steer.on = false; p.target = p.x }
}

// ---- Boucle
const NAMES = { take: (e) => (CAPS[e.kind].good ? 'good' : 'bad') }
function react(e) {
  view.react(e, game, t)
  if (!playing()) return
  play(NAMES[e.type]?.(e) || e.type, e)
  if (save.buzz && ['boom', 'hurt', 'miss'].includes(e.type)) navigator.vibrate?.(e.type === 'boom' ? 20 : 60)
  if (e.type === 'take') firstTime(e.kind)
  if (e.type === 'break') save.feats.combo = Math.max(save.feats.combo, e.combo)
  if (e.type === 'down') save.feats.downed++
  if (e.type === 'take') save.feats.multi = Math.max(save.feats.multi, game.balls.length)
  if (e.type === 'won') win()
  if (e.type === 'over') lose()
}
let then = 0
function frame(now) {
  requestAnimationFrame(frame)
  const dt = Math.min(0.05, (now - then) / 1000 || 0); then = now
  const still = !playing() && (calm.matches || screen !== 'home')
  tempo = Math.min(1, tempo + dt * 1.8)
  if (!card && !still) {
    if (bot) { bot.play(dt); if (!playing() && (game.left < 5 || game.state !== 'play')) demo() } else { steer.f = dt * 60; steer() }
    game.step(dt * tempo)
    for (const e of game.events.splice(0)) react(e)
  }
  if (screen !== 'home' && !playing()) return // un écran plein recouvre le terrain
  const ready = playing() && !card && game.state === 'play' && game.time === 0 && game.balls[0]?.stuck
  view.draw(game, card ? 0 : dt, { hud: playing(), banner: ready ? { title: t('level', { n: game.level }), line: t(matchMedia('(pointer: coarse)').matches ? 'serveTouch' : 'serveMouse') } : null })
  if (playing()) dial()
}

function resize() {
  const top = 52, w = innerWidth, hh = innerHeight
  const u = Math.min(w / W, (hh - top) / H)
  app.style.setProperty('--u', `${u}px`); view.resize(u)
}
addEventListener('resize', resize)
sound.on = save.sound; view.shaking = save.shake
dressUp(); paint(save.open); resize(); demo(); show()
// Les lettres du titre se mesurent une fois la police arrivée
document.fonts.load('800 20px "Funnel Display"').finally(() => { view.sprites.clear(); if (screen === 'home') demo(); requestAnimationFrame(frame) })

// Pour les essais dans un navigateur : ?essai ouvre l'accès à la partie en cours
if (new URLSearchParams(location.search).has('essai')) window.essai = { get game() { return game }, start(...a) { dressUp(); start(...a) }, go, home, save, auto() { bot = new Bot(game, { error: 0.4 }) } }
