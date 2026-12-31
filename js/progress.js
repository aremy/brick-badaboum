// Étoiles et récompenses. Une étoile par bit : 1 terminé, 2 aucune balle perdue, 4 dans le temps.
import { PADDLES, BALLS } from './draw.js'
export const count = (bits = 0) => (bits & 1) + (bits >> 1 & 1) + (bits >> 2 & 1)
export const total = (s) => Object.values(s.stars).reduce((n, b) => n + count(b), 0)
export const FEATS = {
  downed: (s) => s.feats.downed >= 25, multi: (s) => s.feats.multi >= 7, combo: (s) => s.feats.combo >= 25,
  level10: (s) => (s.stars[10] & 1) === 1, level50: (s) => (s.stars[50] & 1) === 1, level100: (s) => (s.stars[100] & 1) === 1,
  world10: (s) => [...Array(10)].some((_, w) => [...Array(10)].every((_, i) => s.stars[w * 10 + i + 1] === 7)),
}
export const owned = (item, s) => (typeof item.need === 'number' ? total(s) >= item.need : FEATS[item.need](s))
export const wardrobe = (s) => [...PADDLES.map((p) => ['paddle', p]), ...BALLS.map((b) => ['ball', b])].filter(([, i]) => owned(i, s)).map(([k, i]) => `${k}:${i.id}`)
