import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync, existsSync } from 'node:fs'

const root = new URL('../', import.meta.url), read = (f) => readFileSync(new URL(f, root), 'utf8')
test('hors connexion : tout ce que le jeu charge est mis de côté', () => {
  const sw = read('sw.js'), list = new Function(`return ${sw.match(/const FILES = (\[[\s\S]*?\.js`\)\])/)[1]}`)()
  for (const f of list) assert.ok(f === './' || existsSync(new URL(f, root)), `${f} n'existe pas : l'installation échouerait`)
  const need = ['css/style.css', ...readdirSync(new URL('js/', root)).map((f) => `js/${f}`), ...readdirSync(new URL('assets/', root)).filter((f) => f.endsWith('.woff2')).map((f) => `assets/${f}`), ...JSON.parse(read('manifest.webmanifest')).icons.map((i) => i.src)]
  for (const f of need) assert.ok(list.includes(f), `${f} manque dans sw.js`)
  assert.match(sw, /^const VERSION = 'dev'$/m, 'la publication remplace cette ligne')
})
