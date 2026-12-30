import { Game, W, H, levelBricks } from './engine.js'
import { Bot } from './bot.js'
import { View, sharp } from './render.js'
import { BRICKS, CAPS, GUARDS } from './catalog.js'
import { COUNT, PAR, floorCount, guarded, WORLDS, worldOf } from './levels.js'
import { brick, capsule, guard, foe, eye, PADDLES, BALLS } from './draw.js'
import { paintFrame, SIDE, TOP_BAR, FOOT } from './frame.js'
import { S } from './strings.js'
import { save, keep, erase } from './store.js'
import { count, total, owned, wardrobe } from './progress.js'
import { play, wake, sound } from './sound.js'

const $ = (s) => document.querySelector(s)
const app = $('#app'), field = $('#field'), panel = $('#panel'), bar = $('#bar')
const calm = matchMedia('(prefers-reduced-motion: reduce)')
const view = new View($('#field canvas'))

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
/** Une ligne de menu : du texte, une bille devant quand elle est choisie */
const item = (label, act, cls = '', props = {}) => button(label, act, `item ${cls}`, props)
let unit = 1 // taille d'une unité de jeu en pixels ; 1rem en vaut dix
/** Un dessin du jeu dans l'interface, net sur tous les écrans */
function picture(w, hh, paint, zoom = 1) {
  const r = Math.min(3, devicePixelRatio || 1) * zoom * unit, e = h('canvas', { width: w * r, height: hh * r, style: `width:${w * zoom / 10}rem;height:${hh * zoom / 10}rem`, 'aria-hidden': 'true' }), c = e.getContext('2d')
  c.scale(r, r); paint(c); return e
}
const brickPic = (type, ink = world().inks[0], zoom = 1.5) => picture(52, 33, (c) => { c.translate(6, 6); const def = BRICKS[type]; brick(c, { type, hp: def.hp, max: def.hp, w: 40, h: 21 }, ink) }, zoom)
/** La brique, et ce qui en sort */
const nestPic = (type) => picture(52, 50, (c) => { c.save(); c.translate(6, 1); brick(c, { type, hp: 1, max: 1, w: 40, h: 21 }, world().inks[0]); c.restore(); c.translate(26, 37); c.scale(0.8, 0.8); foe(c, { kind: 'bB'.includes(type) ? 'bomb' : 'hornet', armor: 'BN'.includes(type) }) }, 1.7)
const capPic = (kind, zoom = 1.5) => picture(52, 34, (c) => { c.translate(26, 17); capsule(c, kind, CAPS[kind].good) }, zoom)
const guardPic = (w, zoom = 0.52) => picture(168, 56, (c) => { c.translate(84, 28); guard(c, w, WORLDS[w].inks[0]); eye(c, 0, 2, 11, 0, 0.6) }, zoom)
const starPic = (on) => { const e = h('span', { class: on ? 'star on' : 'star', 'aria-hidden': 'true' }); return e }

// ---- État
let game = null, bot = null, screen = 'home', card = null, tempo = 1, keys = new Set(), touch = null
let offer = null, stale = false // proposition d'installation du navigateur ; nouvelle version prête
let look = 1 // niveau dont on montre les couleurs
const world = () => worldOf(look)
const playing = () => screen === 'game'

function paint(level) {
  look = level; const w = world(); view.theme(w)
  for (const [k, v] of Object.entries({ bg: w.bg, tone: w.tone, shade: w.shade, accent: w.inks[0], second: w.inks[1] })) document.documentElement.style.setProperty(`--${k}`, v)
  $('meta[name=theme-color]').content = w.shade; furnish()
}
function dressUp() { view.paddle = PADDLES.find((p) => p.id === save.paddle) || PADDLES[0]; view.ball = BALLS.find((b) => b.id === save.ball) || BALLS[0] }

// ---- Accueil : le titre est fait de lettres à casser, et une partie automatique s'en charge
const ruler = document.createElement('canvas').getContext('2d')
/** Pose un mot sur toute la largeur `width`, haut à `y`. Rend une brique par lettre et le bas du mot. */
function wall(word, y, width, gap, inks) {
  const measure = (px) => { ruler.font = `600 expanded ${px}px "Saira", sans-serif`; return [...word].map((g) => ruler.measureText(g)) }
  const wide = (list) => list.reduce((n, m) => n + m.actualBoundingBoxLeft + m.actualBoundingBoxRight, 0)
  const px = 100 * (width - gap * (word.length - 1)) / wide(measure(100)), sizes = measure(px), hh = Math.max(...sizes.map((m) => m.actualBoundingBoxAscent + m.actualBoundingBoxDescent))
  let x = (W - width) / 2
  return [...word].map((text, i) => {
    const m = sizes[i], w = m.actualBoundingBoxLeft + m.actualBoundingBoxRight, k = { type: '1', x, y, w, h: hh, row: 0, col: 0, ink: inks[i % inks.length], glyph: { text, font: ruler.font, dx: m.actualBoundingBoxLeft, dy: -m.actualBoundingBoxDescent } }
    x += w + gap; return k
  })
}
function demo() {
  const top = wall('BRICK', 34, 392, 8, ['#f2f6fb']), low = wall('BADABOUM', 34 + top[0].h + 18, 392, 5, [world().inks[0]])
  view.clear()
  game = new Game({ level: 1, bricks: [...top, ...low], lives: 99 })
  game.bricks.forEach((k, i) => { k.hp = k.max = 3; k.col = i * 2 }); view.prepare(game.bricks)
  bot = new Bot(game, { error: 0.45 })
}

// ---- Partie
/** Chaque niveau repart de zéro : trois balles, raquette nue */
function start(level, { help = false } = {}) {
  paint(level); view.clear()
  game = new Game({ level, help }); view.prepare(game.bricks, guarded(level) ? level / 10 - 1 : -1); bot = null; screen = 'game'; tempo = 1; keys.clear()
  keep()
  show()
  const types = [...new Set(levelBricks(level).map((b) => b.type))].filter((x) => x !== '1' && (BRICKS[x].from === level || !save.seen.includes(x)))
    .sort((a, b) => BRICKS[b].from - BRICKS[a].from).slice(0, 2)
  const tall = level > 10 && floorCount(level) > 1 && !save.seen.includes('tall')
  if (types.length || tall) {
    open('intro', [h('h2', {}, t(tall ? 'tall' : types.length > 1 ? 'newBricks' : 'newBrick')), tall && h('p', {}, t('tallText')), types.length > 0 && h('ul', { class: 'news' }, types.map((x) => h('li', {}, brickPic(x, undefined, 1.9), h('div', {}, h('h3', {}, tr(BRICKS[x].name)), h('p', {}, tr(BRICKS[x].text)))))), item(t('start'), close, 'main')])
    save.seen.push(...types.filter((x) => !save.seen.includes(x)), ...(tall ? ['tall'] : [])); keep()
  }
}
function effectNote(kind) { const c = CAPS[kind]; return c.opp && !['multi', 'solo'].includes(kind) ? h('p', { class: 'note' }, t(c.ball ? 'lasts' : 'stays', { o: tr(CAPS[c.opp].name).toLowerCase() })) : null }

function firstTime(kind) {
  if (save.seen.includes(kind)) return
  save.seen.push(kind); keep()
  const c = CAPS[kind]
  open('intro', [h('h2', {}, t(c.good ? 'firstGood' : 'firstBad')), h('ul', { class: 'news' }, h('li', {}, capPic(kind, 1.9), h('div', {}, h('h3', {}, tr(c.name)), h('p', {}, tr(c.text)), effectNote(kind)))), item(t('goOn'), close, 'main')])
}

/** Un gardien se présente : une carte la première fois, son nom ensuite */
function meet(w) {
  const G = GUARDS[w], first = !save.seen.includes('guard')
  if (save.seen.includes(`guard${w}`)) return view.word(tr(G.name), W / 2, 330, 30)
  save.seen.push(`guard${w}`, ...(first ? ['guard'] : [])); keep()
  open('intro', [h('h2', {}, tr(G.name)), first && h('p', {}, t('guardText')), h('ul', { class: 'news' }, h('li', {}, guardPic(w), h('p', {}, tr(G.text)))), item(t('start'), close, 'main')])
}

const soundLabel = () => `${t('sound')}${L ? '' : ' '}: ${t(save.sound ? 'on' : 'off')}`
function pause() {
  if (!playing() || card || game.state !== 'play') return
  open('pause', [h('h2', {}, t('pause')), !matchMedia('(pointer: coarse)').matches && h('p', { class: 'note' }, t('keys')), item(t('goOn'), close, 'main'), item(t('restart'), () => { close(); start(game.level) }), item(soundLabel(), (e) => { toggle('sound'); e.target.textContent = soundLabel() }), item(t('quit'), home)])
}

function win() {
  const { level } = game, before = wardrobe(save)
  const bits = 1 | (game.lost ? 0 : 2) | (game.time <= PAR[level - 1] ? 4 : 0)
  save.stars[level] = (save.stars[level] || 0) | bits
  const record = Math.max(save.best[level] || 0, game.score); save.best[level] = record
  save.open = Math.max(save.open, Math.min(COUNT, level + 1)); save.fails[level] = 0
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
      level < COUNT ? item(t('next'), () => { close(); start(level + 1) }, 'main') : item(t('levels'), () => go('levels'), 'main'),
      item(t('restart'), () => { close(); start(level) }), fresh.length > 0 && item(t('styles'), () => go('styles')),
    ])
  }, 480)
}
function lose() {
  const { level, left } = game, n = save.fails[level] = (save.fails[level] || 0) + 1
  if (n >= 6) save.open = Math.max(save.open, Math.min(COUNT, level + 1))
  keep()
  setTimeout(() => {
    if (!playing() || game.state !== 'over') return
    const again = (help) => () => { close(); start(level, { help }) }
    open('over', [h('h2', {}, t('over')), h('p', {}, game.boss ? t('overGuard') : left === 1 ? t('overOne') : t('overText', { n: left })), n >= 3 && h('p', { class: 'note' }, t('helpText')),
      n >= 3 && item(t('help'), again(true), 'main'), item(t('retry'), again(false), n >= 3 ? '' : 'main'), n >= 6 && level < COUNT && item(t('skip'), () => { close(); start(level + 1) }), item(t('quit'), home)])
  }, calm.matches ? 500 : 1100) // le temps que le mur s'écroule
}

// ---- Cartes et écrans
function open(kind, kids) {
  card = kind; keys.clear(); field.querySelector('.card')?.remove()
  const e = h('div', { class: `card ${kind}`, role: 'dialog', 'aria-modal': 'true' }, kids); e.setAttribute('aria-label', e.querySelector('h2').textContent)
  field.append(e); app.classList.add('carded'); e.querySelector('button')?.focus({ preventScroll: true })
}
function close() { card = null; field.querySelector('.card')?.remove(); app.classList.remove('carded'); tempo = 0.5; document.activeElement?.blur?.() } // reprise en douceur
/** Où reprendre : le dernier niveau ouvert, avec l'équipement gardé */
function home() { if (stale) return location.reload(); close(); paint(save.open); demo(); go('home') }
function go(name) {
  if (card) close()
  if (playing()) { paint(look); demo() }
  if (name === 'levels') at.world = Math.floor((look - 1) / 10)
  at.page = 0; screen = name; show()
}

// ---- Écrans de menu : des pages qu'on tourne, jamais de défilement
const at = { world: 0, tab: 'bricks', shelf: 'paddle', page: 0 }
const backItem = () => item(t('back'), home, 'back')
/** Titre entre deux flèches */
const pager = (label, turn) => h('div', { class: 'pager' }, button(h('i'), () => { turn(-1); show('.prev') }, 'prev', { 'aria-label': t('prev') }), h('h2', {}, label), button(h('i'), () => { turn(1); show('.next') }, 'next', { 'aria-label': t('after') }))
const tabs = (names, now, pick) => h('div', { class: 'tabs', role: 'tablist' }, names.map(([k, label]) => button(label, () => { pick(k); at.page = 0; show('[aria-selected=true]') }, 'tab', { role: 'tab', 'aria-selected': String(k === now) })))
const paged = (list, size) => { const n = Math.max(1, Math.ceil(list.length / size)); at.page = (at.page + n) % n; return [list.slice(at.page * size, (at.page + 1) * size), n > 1 && pager(`${at.page + 1} / ${n}`, (d) => { at.page += d })] }

/** Aperçu d'un niveau : son mur, son record */
function glimpse(n) {
  const wall = levelBricks(n), inks = worldOf(n).inks, top = Math.min(40, ...wall.map((b) => b.y)) - 40, low = Math.max(...wall.map((b) => b.y + b.h)) - top, tall = floorCount(n)
  return [picture(W, low + 6, (c) => { for (const b of wall) { c.save(); c.translate(b.x, b.y - top); brick(c, { type: b.type, hp: BRICKS[b.type].hp, max: BRICKS[b.type].hp, w: b.w, h: b.h }, inks[b.row % inks.length]); c.restore() } }, Math.min(0.62, 195 / low)),
    h('p', { class: 'facts' }, [starPic(save.stars[n] & 4), t('starTime', { t: clock(PAR[n - 1]) }), guarded(n) ? h('span', {}, tr(GUARDS[n / 10 - 1].name)) : tall > 1 ? h('span', {}, t('floors', { n: tall })) : '', save.best[n] ? h('span', {}, t('best', { n: save.best[n] })) : ''])]
}

const SCREENS = {
  home: () => {
    const level = save.open, fresh = level === 1 && !save.stars[1]
    return [h('h1', { class: 'hidden' }, 'Brick Badaboum'), h('nav', {}, item(fresh ? t('play') : t('resume', { n: level }), () => start(level), 'main'),
      ['levels', 'styles', 'book', 'settings'].map((k) => item(t(k), () => go(k))))]
  },
  levels: () => {
    const w = WORLDS[at.world], first = at.world * 10 + 1, view = h('div', { class: 'glimpse' })
    const look = (n) => { if (view.dataset.n !== String(n)) { view.dataset.n = n; view.replaceChildren(...glimpse(n)) } }
    look(Math.max(first, Math.min(save.open, first + 9)))
    return [pager(tr(w.name), (d) => { at.world = (at.world + d + 10) % 10; paint(at.world * 10 + 1) }), h('ol', { class: 'wall', onfocusin: (e) => { const b = e.target.closest('button'); if (b) look(+b.dataset.n) } }, [...Array(10)].map((_, j) => {
      const n = first + j, off = n > save.open, s = count(save.stars[n])
      return h('li', {}, button([picture(76, 40, (c) => brick(c, { type: '1', w: 76, h: 40 }, off ? '#3b4350' : w.inks[j % 5])), h('b', {}, n), h('span', { class: 'stars' }, [0, 1, 2].map((q) => starPic(q < s)))], () => start(n), n === Math.min(save.open, first + 9) ? 'here' : '', { disabled: off, 'data-n': n, 'aria-label': `${t('level', { n })}, ${t('needStars', { n: s })}` }))
    })), view, backItem()]
  },
  book: () => {
    const all = at.tab === 'bricks' ? Object.entries(BRICKS).map(([x, d]) => [() => ('bBnN'.includes(x) ? nestPic(x) : brickPic(x, undefined, 1.7)), d, x === '1' || save.seen.includes(x) || d.from < save.open]) : at.tab === 'guards' ? GUARDS.map((d, w) => [() => guardPic(w), { ...d, from: w * 10 + 10 }, save.seen.includes(`guard${w}`)]) : Object.entries(CAPS).filter(([, c]) => c.good === (at.tab === 'good')).map(([x, d]) => [() => capPic(x, 1.7), d, save.seen.includes(x)])
    const known = all.filter((x) => x[2]), [list, turn] = paged(known.sort((a, b) => a[1].from - b[1].from), 4) // rien ne se dévoile avant la rencontre
    return [tabs(['bricks', 'good', 'bad', 'guards'].map((k) => [k, t(k)]), at.tab, (k) => { at.tab = k }), h('p', { class: 'lead' }, t({ bricks: 'brickText', good: 'goodText', bad: 'badText', guards: 'guardText' }[at.tab])), h('p', { class: 'found' }, t('found', { n: known.length, m: all.length })), !known.length && h('p', { class: 'lead' }, t('unknown')),
      h('ul', { class: 'book' }, list.map(([pic, d]) => h('li', {}, pic(), h('div', {}, h('h3', {}, tr(d.name)), h('p', {}, tr(d.text)), h('p', { class: 'note' }, t(at.tab === 'guards' ? 'level' : 'from', { n: d.from })))))), turn, backItem()]
  },
  styles: () => {
    const k = at.shelf, [list, turn] = paged(k === 'paddle' ? PADDLES : BALLS, 6)
    return [tabs([['paddle', t('paddles')], ['ball', t('balls')]], k, (x) => { at.shelf = x }), h('p', { class: 'lead' }, t('stylesText')), h('ul', { class: `shelf ${k}` }, list.map((i) => {
      const has = owned(i, save), on = save[k] === i.id
      return h('li', {}, button([stylePic(k, i), h('b', {}, tr(i.name)), h('span', { class: 'note' }, has ? (on ? t('worn') : '') : typeof i.need === 'number' ? t('needStars', { n: i.need }) : t(i.need))], () => { save[k] = i.id; keep(); dressUp(); show('[aria-pressed=true]') }, 'slot', { disabled: !has, 'aria-pressed': String(on) }))
    })), turn, backItem()]
  },
  settings: () => {
    const row = (id, label, value, act) => item([h('span', {}, label), h('b', {}, value)], () => { act(); show(`.${id}`) }, `row ${id}`)
    const flip = (k) => row(k, t(k), t(save[k] ? 'on' : 'off'), () => toggle(k))
    let sure = false
    return [h('nav', {}, flip('sound'), flip('shake'), 'vibrate' in navigator && flip('buzz'), document.fullscreenEnabled && row('full', t('full'), t(document.fullscreenElement ? 'on' : 'off'), fullscreen), row('lang', t('language'), L ? 'English' : 'Français', () => { setLang(L ? 'fr' : 'en'); keep() }),
      offer && item(t('install'), async () => { const o = offer; offer = null; await o.prompt(); show() }, 'install'),
      item(t('reset'), (e) => { if (!sure) { sure = true; e.currentTarget.textContent = t('resetSure') } else { erase(); dressUp(); paint(1); demo(); view.wipe(); e.currentTarget.textContent = t('resetDone'); e.currentTarget.disabled = true } }, 'danger')),
      h('p', { class: 'lead' }, t(navigator.standalone === false && navigator.maxTouchPoints > 1 ? 'installIos' : 'keys')), h('p', { class: 'lead' }, t('privacy')), backItem()]
  },
}
const stylePic = (k, i) => (k === 'paddle' ? picture(100, 26, (c) => { c.translate(50, 6); i.draw(c, 90, 14) }, 1.5) : picture(26, 26, (c) => { c.translate(13, 13); i.draw(c) }, 1.9))
function fullscreen() { if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen().catch(() => {}) }
document.addEventListener('fullscreenchange', () => { if (screen === 'settings') show('.full') })
function toggle(k) { save[k] = !save[k]; sound.on = save.sound; view.shaking = save.shake; keep(); if (save.sound) wake() }

let dials = {}
/** Affiche l'écran courant ; `mark` désigne la ligne à garder choisie */
function show(mark) {
  const moved = app.dataset.screen !== screen
  app.dataset.screen = screen
  panel.replaceChildren(...(playing() ? [] : SCREENS[screen]().flat(9).filter(Boolean)))
  if (playing()) {
    dials = { score: h('span', { class: 'lcd score' }), time: h('span', { class: 'lcd time' }), lives: h('span', { class: 'lives', role: 'img' }) }
    bar.replaceChildren(h('b', { class: 'lcd' }, t('level', { n: game.level })), dials.lives, dials.time, dials.score, button(h('i'), pause, 'pause', { 'aria-label': t('pause') }))
  } else {
    bar.replaceChildren(screen === 'home' ? h('span') : h('h1', {}, t(screen)), h('span', { class: 'lcd sum' }, starPic(true), h('span', { 'aria-label': t('stars', { n: total(save), m: COUNT * 3 }) }, `${total(save)} / ${COUNT * 3}`)))
    if (screen !== 'home') view.wipe()
    ;(panel.querySelector(mark || '.main, .here, [aria-selected=true]') || panel.querySelector('button:not(:disabled)'))?.focus({ preventScroll: true })
  }
  panel.classList.toggle('enter', moved)
}
/** Ne touche que les chiffres qui changent : le score bouge à chaque brique */
function digits(e, v) {
  if (e.dataset.v === v) return
  e.dataset.v = v; while (e.children.length < v.length) e.append(h('i')); while (e.children.length > v.length) e.lastChild.remove()
  for (let i = 0; i < v.length; i++) { const d = e.children[i]; if (d.textContent !== v[i]) { d.textContent = v[i]; d.className = v[i] === ':' ? '' : 'd' } }
}
function dial() {
  digits(dials.score, String(game.score).padStart(6, '0')); const par = PAR[game.level - 1]
  digits(dials.time, clock(Math.max(0, Math.ceil(par - game.time)))); dials.time.classList.toggle('late', game.time > par)
  if (dials.had !== game.lives) { const gone = dials.had > game.lives; dials.had = game.lives; dials.lives.replaceChildren(...(game.lives > 3 ? [h('i'), h('b', {}, `×${game.lives}`)] : [...Array(Math.max(0, game.lives))].map(() => h('i'))), ...(gone ? [h('i', { class: 'gone' })] : [])); dials.lives.setAttribute('aria-label', t('reserve', { n: game.lives })) }
}

// ---- Navigation dans les menus : flèches, Entrée, et la souris choisit en survolant
function choose(b) { if (!b || b === document.activeElement) return; b.focus({ preventScroll: true }); play('move') }
function steerMenu(dx, dy) {
  const all = [...(card ? field.querySelectorAll('.card button') : panel.querySelectorAll('button'))].filter((b) => !b.disabled), from = document.activeElement
  if (!all.includes(from)) return choose(all[0])
  const mid = (b) => { const r = b.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2] }, [x, y] = mid(from)
  let best = null, score = Infinity
  for (const b of all) { if (b === from) continue; const [bx, by] = mid(b), ahead = (bx - x) * dx + (by - y) * dy, side = Math.abs((bx - x) * dy) + Math.abs((by - y) * dx); if (ahead > 4 && ahead + side * (dy ? 0.6 : 3) < score) { score = ahead + side * (dy ? 0.6 : 3); best = b } }
  if (best) choose(best); else if (dy) choose(dy > 0 ? all[0] : all.at(-1))
}
addEventListener('pointerover', (e) => { if (e.pointerType === 'mouse' && !live()) choose(e.target.closest?.('#panel button:not(:disabled), .card button:not(:disabled)')) })
addEventListener('contextmenu', (e) => e.preventDefault())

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
  if ((e.key === 'f' || e.key === 'F') && !e.ctrlKey && !e.metaKey && document.fullscreenEnabled) return fullscreen()
  if (e.key === 'Escape' && !playing() && screen !== 'home') return home()
  const way = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]
  if (way && !live()) { e.preventDefault(); return steerMenu(...way) }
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
  if (d) { steer.on = true; p.target = p.x + d * 7.5 * steer.f } else if (steer.on) { steer.on = false; p.target = p.x }
}

// ---- Boucle
const NAMES = { take: (e) => (CAPS[e.kind].good ? 'good' : 'bad') }
function react(e) {
  view.react(e, game, t)
  if (!playing()) return
  play(NAMES[e.type]?.(e) || e.type, e)
  if (save.buzz && ['boom', 'hurt', 'miss', 'slain'].includes(e.type) && performance.now() - buzzed > 80 && (buzzed = performance.now())) navigator.vibrate?.(e.type === 'boom' ? 20 : 60)
  if (e.type === 'take') firstTime(e.kind)
  if (e.type === 'guard') meet(e.w)
  if (e.type === 'break') save.feats.combo = Math.max(save.feats.combo, e.combo)
  if (e.type === 'down') save.feats.downed++
  if (e.type === 'take') save.feats.multi = Math.max(save.feats.multi, game.balls.length)
  if (e.type === 'won') win()
  if (e.type === 'over') lose()
}
let then = 0, buzzed = 0
function frame(now) {
  requestAnimationFrame(frame)
  const dt = Math.min(0.05, (now - then) / 1000 || 0); then = now
  const still = !playing() && (calm.matches || screen !== 'home')
  tempo = Math.min(1, tempo + dt * 1.8)
  let vdt = dt; if (view.slow > 0 && !card) { view.slow -= dt; vdt *= 0.3 }
  if (!card && !still) {
    if (bot) { bot.play(dt); if (!playing() && (game.left < 5 || game.state !== 'play')) demo() } else { steer.f = dt * 60; steer() }
    game.step(dt * tempo)
    for (const e of game.events.splice(0)) react(e)
  }
  if (screen !== 'home' && !playing()) return // un écran plein recouvre le terrain
  const ready = playing() && !card && game.state === 'play' && game.time === 0 && game.balls[0]?.stuck
  view.draw(game, card ? 0 : vdt, { hud: playing(), banner: ready ? { title: t('level', { n: game.level }), line: t(matchMedia('(pointer: coarse)').matches ? 'serveTouch' : 'serveMouse') } : null })
  if (playing()) dial()
}

/** Tout l'écran est une seule image qu'on agrandit d'un bloc : terrain, cadre et textes gardent leurs proportions */
function furnish() {
  const f = field.getBoundingClientRect(); if (f.width) paintFrame($('#frame'), world(), { u: unit, x: f.left, y: f.top, w: W, h: H, r: sharp() })
}
function resize() {
  unit = Math.min(innerWidth / (W + 2 * SIDE), innerHeight / (H + TOP_BAR + FOOT))
  document.documentElement.style.fontSize = `${unit * 10}px`; view.resize(unit); furnish()
  if (!playing()) show()
}
addEventListener('resize', resize)
sound.on = save.sound; view.shaking = save.shake
look = save.open; dressUp(); paint(save.open); demo(); resize()
// Les lettres du titre se mesurent une fois la police arrivée
Promise.all(['600 20px "Saira"', '600 expanded 20px "Saira"'].map((f) => document.fonts.load(f))).finally(() => { view.fresh(); furnish(); if (screen === 'home') demo(); requestAnimationFrame(frame) })

// ---- Application : installation, jeu hors connexion, mises à jour
async function setUpApp() {
  const worker = navigator.serviceWorker, updating = !!worker.controller
  worker.addEventListener('controllerchange', () => { if (!updating) return; stale = true; if (screen === 'home') location.reload() }) // jamais au milieu d'une partie
  const site = await worker.register('sw.js')
  document.addEventListener('visibilitychange', () => { if (!document.hidden) site.update().catch(() => {}) }) // une application reste ouverte des jours
  if (matchMedia('(display-mode: standalone)').matches) navigator.storage?.persist?.()
}
addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); offer = e; if (screen === 'settings') show() })
addEventListener('appinstalled', () => { offer = null; if (screen === 'settings') show() })
setUpApp().catch(() => {}) // navigateur sans service worker : le jeu marche quand même, en ligne

// Pour les essais dans un navigateur : ?essai ouvre l'accès à la partie en cours
if (new URLSearchParams(location.search).has('essai')) window.essai = { get game() { return game }, start(...a) { dressUp(); start(...a) }, go, home, save, auto() { bot = new Bot(game, { error: 0.4 }) } }
