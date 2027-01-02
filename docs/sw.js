const key = 'loop-listening-v1-046'
const assets = [
  './',
  'index.html',
  'style.css',
  'app.js',
  'store.js',
  'manage.js',
  'study.js',
  'work.js',
  'fflate.js',
  'manifest.webmanifest',
  'logo.svg',
  'icon.png',
  'demo.json',
  'ten.json',
  ...Array.from({ length: 10 }, (_, i) => i + '.pcm'),
]
self.oninstall = (e) =>
  e.waitUntil(
    caches
      .open(key)
      .then((c) =>
        c.addAll(assets.map((x) => new Request(x, { cache: 'reload' }))),
      )
      .then(() => self.skipWaiting()),
  )
self.onactivate = (e) =>
  e.waitUntil(
    caches
      .keys()
      .then((list) =>
        Promise.all(
          list
            .filter((x) => x.startsWith('loop-listening-v1-') && x !== key)
            .map((x) => caches.delete(x)),
        ),
      )
      .then(() => self.clients.claim()),
  )
self.onfetch = (e) => {
  const r = e.request
  if (r.method !== 'GET' || !r.url.startsWith(self.registration.scope)) return
  e.respondWith(
    caches
      .open(key)
      .then(
        async (c) => (await c.match(r, { ignoreSearch: true })) || fetch(r),
      ),
  )
}

