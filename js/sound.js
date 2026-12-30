// Sons synthétisés : aucun fichier à charger. Le contexte ne s'ouvre qu'après un geste.
let ctx = null, out = null, last = {}
export const sound = { on: true }
export function wake() {
  if (!sound.on) return
  try {
    if (!ctx) { ctx = new (window.AudioContext || window.webkitAudioContext)(); out = ctx.createGain(); out.gain.value = 0.35; const k = ctx.createDynamicsCompressor(); out.connect(k); k.connect(ctx.destination); hiss = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate); const a = hiss.getChannelData(0); for (let i = 0; i < a.length; i++) a[i] = Math.random() * 2 - 1 }
    if (ctx.state === 'suspended') ctx.resume()
  } catch { sound.on = false }
}
function tone(f, d, { type = 'triangle', v = 0.4, to = f, at = 0 } = {}) {
  const t = ctx.currentTime + at, o = ctx.createOscillator(), g = ctx.createGain()
  o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + d)
  g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.001, t + d); o.connect(g); g.connect(out); o.start(t); o.stop(t + d)
}
let hiss
/** Souffle filtré. `crisp` : on ne garde que l'aigu, pour des éclats de verre. */
function noise(d, f, v = 0.5, { crisp = false, at = 0 } = {}) {
  const t = ctx.currentTime + at, s = ctx.createBufferSource(), l = ctx.createBiquadFilter(), g = ctx.createGain()
  s.buffer = hiss; l.type = crisp ? 'highpass' : 'lowpass'; l.frequency.setValueAtTime(f, t); if (!crisp) l.frequency.exponentialRampToValueAtTime(80, t + d)
  g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.001, t + d); s.connect(l); l.connect(g); g.connect(out); s.start(t); s.stop(t + d)
}
const SCALE = [0, 2, 4, 7, 9]
const note = (n) => 262 * 2 ** ((SCALE[n % 5] + 12 * Math.floor(n / 5)) / 12)
const arp = (l, gap, o) => l.forEach((n, i) => tone(note(n), 0.18, { ...o, at: i * gap }))
const SOUNDS = {
  move: () => tone(520, 0.04, { type: 'square', v: 0.05, to: 700 }),
  // Cassée : un éclat brillant, un grave qui claque, trois notes qui montent, plus haut à chaque brique de la série
  break: (e) => {
    const n = note(Math.min(12, e.combo || 0))
    tone(240, 0.13, { type: 'sine', v: 0.9, to: 42 }); noise(0.1, 3200, 0.55, { crisp: true }); noise(0.16, 5200, 0.28, { crisp: true, at: 0.05 })
    tone(n, 0.12, { type: 'square', v: 0.13 }); tone(n * 1.5, 0.16, { v: 0.3, at: 0.035 }); tone(n * 2, 0.26, { v: 0.3, at: 0.07 })
  },
  // Pas cassée : un toc sourd, court, sans note
  hit: () => { tone(135, 0.055, { type: 'sine', v: 0.55, to: 80 }); noise(0.03, 700, 0.4) }, clank: () => { tone(1250, 0.07, { type: 'square', v: 0.07 }); tone(1870, 0.09, { v: 0.12 }) },
  wall: () => tone(170, 0.05, { v: 0.16 }), paddle: () => tone(150, 0.1, { v: 0.5, to: 95 }), stick: () => tone(120, 0.12, { v: 0.4, to: 240 }), launch: () => tone(180, 0.14, { v: 0.35, to: 520 }),
  boom: () => { noise(0.05, 9000, 0.7); noise(0.55, 1800, 0.9); tone(130, 0.5, { type: 'sine', v: 1, to: 28 }) }, zap: () => tone(1700, 0.12, { type: 'sawtooth', v: 0.1, to: 240 }), shoot: () => tone(900, 0.07, { type: 'square', v: 0.05, to: 300 }),
  good: () => arp([5, 7, 9], 0.06, { v: 0.3 }), bad: () => { tone(230, 0.16, { type: 'sawtooth', v: 0.14 }); tone(160, 0.26, { type: 'sawtooth', v: 0.14, at: 0.12 }) },
  hurt: () => { noise(0.3, 900, 0.8); tone(90, 0.3, { type: 'square', v: 0.25, to: 40 }) }, down: () => { noise(0.18, 3000, 0.4); tone(620, 0.2, { v: 0.3, to: 180 }) }, dive: () => tone(420, 0.35, { type: 'sawtooth', v: 0.06, to: 700 }),
  floor: () => { tone(70, 0.45, { type: 'sine', v: 0.8, to: 160 }); noise(0.4, 700, 0.35) },
  guard: () => { tone(55, 0.9, { type: 'sawtooth', v: 0.3, to: 90 }); noise(0.8, 500, 0.5) }, act: () => tone(300, 0.16, { type: 'square', v: 0.07, to: 140 }), laid: () => tone(420, 0.05, { v: 0.15 }),
  strike: (e) => { tone(e.heart ? 520 : 200, 0.12, { type: 'square', v: 0.16, to: e.heart ? 900 : 90 }); noise(0.06, 6000, 0.3) }, slain: () => { noise(0.9, 2400, 1); tone(160, 0.9, { type: 'sine', v: 1, to: 24 }) },
  reveal: () => arp([3, 6], 0.05, { v: 0.25 }), unlock: () => arp([4, 6, 8, 10], 0.07, { v: 0.3 }), net: () => tone(300, 0.2, { v: 0.4, to: 600 }), heal: () => tone(note(6), 0.2, { v: 0.12 }), foam: () => tone(110, 0.08, { v: 0.3 }),
  miss: () => tone(330, 0.5, { v: 0.4, to: 70 }), over: () => { tone(330, 0.3, { v: 0.35, to: 200 }); tone(200, 0.6, { v: 0.35, to: 60, at: 0.28 }) }, won: () => arp([5, 7, 9, 10, 12, 14], 0.08, { v: 0.32 }), tap: () => tone(240, 0.06, { v: 0.25, to: 320 }),
}
export function play(name, e = {}) {
  if (!sound.on || !ctx || ctx.state !== 'running' || !SOUNDS[name]) return
  if (ctx.currentTime - (last[name] ?? -1) < 0.025) return // un pétard casse dix briques d'un coup
  last[name] = ctx.currentTime; SOUNDS[name](e)
}
