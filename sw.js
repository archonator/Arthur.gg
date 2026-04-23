/**
 * Service Worker fuer Arthurs Bossfight.
 * Cache-first fuer App-Shell + Assets.
 */
const CACHE = 'arthurs-bossfight-v5';

const APP_SHELL = [
  './',
  './index.html',
  './play.html',
  './manifest.json',
  './css/landing.css',
  './css/style.css',
  './js/storage.js',
  './js/sound.js',
  './js/music.js',
  './js/background.js',
  './js/bird.js',
  './js/pipe.js',
  './js/pearl.js',
  './js/enemy.js',
  './js/story.js',
  './js/cutscene.js',
  './js/boss.js',
  './js/menu.js',
  './js/game.js',
  './js/main.js',
  './assets/arthur_real.jpg',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/apple-touch-icon.png',
  './icons/favicon-32.png',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE).then((cache) => cache.addAll(APP_SHELL)).catch(() => {})
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(
      keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))
    )).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  // Groessere Audio-Dateien: Netzwerk zuerst, Cache als Fallback
  if (url.pathname.endsWith('.mp3')) {
    event.respondWith(
      fetch(req).then((res) => {
        const copy = res.clone();
        caches.open(CACHE).then((c) => c.put(req, copy)).catch(() => {});
        return res;
      }).catch(() => caches.match(req))
    );
    return;
  }

  // Alles andere: Cache first, dann Netzwerk
  event.respondWith(
    caches.match(req).then((cached) => {
      if (cached) return cached;
      return fetch(req).then((res) => {
        if (res && res.status === 200 && res.type === 'basic') {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(req, copy)).catch(() => {});
        }
        return res;
      }).catch(() => {
        // Offline-Fallback fuer Navigationen
        if (req.mode === 'navigate') return caches.match('./index.html');
      });
    })
  );
});
