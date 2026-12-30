// Sauvegarde dans le navigateur. Sans localStorage, on joue quand même : rien n'est gardé, c'est tout.
const KEY = 'brick-badaboum'
const blank = () => ({ v: 1, lang: null, sound: true, shake: true, buzz: true, open: 1, stars: {}, best: {}, fails: {}, seen: [], paddle: 'plain', ball: 'plain', feats: { downed: 0, multi: 0, combo: 0 }, run: null })
function read() { try { const s = JSON.parse(localStorage.getItem(KEY)); return s?.v === 1 ? { ...blank(), ...s, feats: { ...blank().feats, ...s.feats } } : blank() } catch { return blank() } }
export const save = read()
export function keep() { try { localStorage.setItem(KEY, JSON.stringify(save)) } catch { /* navigation privée */ } }
export function erase() { const { lang, sound, shake, buzz } = save; Object.assign(save, blank(), { lang, sound, shake, buzz }); keep() }
