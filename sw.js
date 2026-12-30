// Jeu hors connexion. Tout est mis de côté à l'installation, puis servi d'ici ; chaque publication remplace l'ensemble d'un bloc.
// 'dev' est remplacé par le numéro du commit à la publication (.github/workflows). En local, le réseau passe d'abord.
const VERSION = 'dev'
const PREFIX = 'badaboum-', NAME = PREFIX + VERSION // aremy.github.io est partagé avec d'autres sites : ne toucher qu'à nos caches
const FILES = ['./', 'manifest.webmanifest', 'css/style.css', 'assets/russo-one.woff2', 'assets/saira-600.woff2', 'assets/icon.svg', 'assets/icon-180.png', 'assets/icon-512.png', 'assets/icon-maskable.png',
  ...['bot', 'catalog', 'draw', 'engine', 'frame', 'levels', 'main', 'progress', 'render', 'sound', 'store', 'strings'].map((f) => `js/${f}.js`)]

addEventListener('install', (e) => e.waitUntil(caches.open(NAME).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'reload' })))).then(() => skipWaiting())))
addEventListener('activate', (e) => e.waitUntil(caches.keys().then((all) => Promise.all(all.filter((k) => k.startsWith(PREFIX) && k !== NAME).map((k) => caches.delete(k)))).then(() => clients.claim())))
addEventListener('fetch', (e) => {
  const { request: r } = e
  if (r.method !== 'GET' || !r.url.startsWith(registration.scope)) return
  const kept = () => caches.open(NAME).then((c) => c.match(r.mode === 'navigate' ? './' : r, { ignoreSearch: true }))
  e.respondWith(VERSION === 'dev' ? fetch(r).catch(async () => (await kept()) || Response.error()) : kept().then((x) => x || fetch(r)))
})
