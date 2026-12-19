const CACHE='kanji-ops-5fcfb6d48396'
const RELEASE='1.2.1'
const ASSETS=["./","KanjiVG.txt","app.js","app.webmanifest","apple-touch-icon.png","audio.js","award.js","barlow-condensed.txt","barlow.woff2","base.webp","cheers.js","crest.js","font.css","font/noto-sans-jp-100-700-normal.woff2","font/noto-sans-jp-101-700-normal.woff2","font/noto-sans-jp-102-700-normal.woff2","font/noto-sans-jp-103-700-normal.woff2","font/noto-sans-jp-104-700-normal.woff2","font/noto-sans-jp-105-700-normal.woff2","font/noto-sans-jp-106-700-normal.woff2","font/noto-sans-jp-107-700-normal.woff2","font/noto-sans-jp-108-700-normal.woff2","font/noto-sans-jp-109-700-normal.woff2","font/noto-sans-jp-110-700-normal.woff2","font/noto-sans-jp-111-700-normal.woff2","font/noto-sans-jp-112-700-normal.woff2","font/noto-sans-jp-113-700-normal.woff2","font/noto-sans-jp-114-700-normal.woff2","font/noto-sans-jp-115-700-normal.woff2","font/noto-sans-jp-116-700-normal.woff2","font/noto-sans-jp-117-700-normal.woff2","font/noto-sans-jp-118-700-normal.woff2","font/noto-sans-jp-119-700-normal.woff2","font/noto-sans-jp-18-700-normal.woff2","font/noto-sans-jp-60-700-normal.woff2","font/noto-sans-jp-63-700-normal.woff2","font/noto-sans-jp-65-700-normal.woff2","font/noto-sans-jp-66-700-normal.woff2","font/noto-sans-jp-67-700-normal.woff2","font/noto-sans-jp-69-700-normal.woff2","font/noto-sans-jp-70-700-normal.woff2","font/noto-sans-jp-71-700-normal.woff2","font/noto-sans-jp-72-700-normal.woff2","font/noto-sans-jp-73-700-normal.woff2","font/noto-sans-jp-76-700-normal.woff2","font/noto-sans-jp-77-700-normal.woff2","font/noto-sans-jp-79-700-normal.woff2","font/noto-sans-jp-80-700-normal.woff2","font/noto-sans-jp-81-700-normal.woff2","font/noto-sans-jp-82-700-normal.woff2","font/noto-sans-jp-83-700-normal.woff2","font/noto-sans-jp-84-700-normal.woff2","font/noto-sans-jp-85-700-normal.woff2","font/noto-sans-jp-86-700-normal.woff2","font/noto-sans-jp-87-700-normal.woff2","font/noto-sans-jp-88-700-normal.woff2","font/noto-sans-jp-89-700-normal.woff2","font/noto-sans-jp-90-700-normal.woff2","font/noto-sans-jp-91-700-normal.woff2","font/noto-sans-jp-92-700-normal.woff2","font/noto-sans-jp-93-700-normal.woff2","font/noto-sans-jp-94-700-normal.woff2","font/noto-sans-jp-95-700-normal.woff2","font/noto-sans-jp-96-700-normal.woff2","font/noto-sans-jp-97-700-normal.woff2","font/noto-sans-jp-98-700-normal.woff2","font/noto-sans-jp-99-700-normal.woff2","font/noto-sans-jp-latin-700-normal.woff2","icon192.png","icon512-maskable.png","icon512.png","icons.js","index.html","judge.js","kanji.json","music/home.mp3","music/mission.mp3","music/study.mp3","noto-sans-jp.txt","parent.js","peaks-hd.webp","style.css","success.css","update.js","voices/guide.json","voices/words0.json","voices/words1.json","voices/words2.json","voices/words3.json","voices/words4.json","voices/words5.json","voices/words6.json","voices/words7.json","wind.js","yuki-hd.webp","yuki-still.webp","yuki.css","yuki.js"]
self.addEventListener('install', e => e.waitUntil((async () => {
  const cache = await caches.open(CACHE)
  try {
    await cache.addAll(ASSETS.map(path => new Request(path, { cache: 'reload' })))
    const bundle = await cache.match('app.js')
    if (!bundle || !(await bundle.text()).includes("const APP_BUILD = '5fcfb6d48396'")) {
      throw Error('App and service worker builds do not match')
    }
  } catch (error) {
    await caches.delete(CACHE)
    throw error
  }
  await self.skipWaiting()
})()))
self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const key of await caches.keys()) {
    if (key.startsWith('kanji-ops-') && key !== CACHE) await caches.delete(key)
  }
  await self.clients.claim()
})()))
self.addEventListener('message', e => {
  if (e.data === 'kanji-ops-build') {
    e.ports[0]?.postMessage({ release: RELEASE, build: CACHE.slice('kanji-ops-'.length) })
  }
})
self.addEventListener('fetch', e => {
  if (e.request.method === 'GET' && e.request.url.startsWith(self.registration.scope)) {
    e.respondWith(caches.open(CACHE).then(async cache =>
      (await cache.match(e.request, { ignoreSearch: true })) || fetch(e.request)
    ))
  }
})
