const CACHE_NAME = 'lunara-shell-v8';
const SHELL_ASSETS = [
  '/',
  '/manifest.json',
  '/src/styles.css',
  '/src/boot.js',
  '/src/app.js',
  '/src/screens.js',
  '/src/components.js',
  '/src/i18n.js',
  '/src/motion.js',
  '/src/opening-loader.js',
  '/src/period-picker.js',
  '/src/wellness-sheets.js',
  '/src/lunar-wrapped.js',
  '/src/cycle-sync-data.js',
  '/src/mood-companion.js',
  '/src/symptom-visuals.js',
  '/src/report-data.js',
  '/src/wellness-data.js',
  '/src/wellness-ratings.js',
  '/src/pregnancy-data.js',
  '/src/reminders.js',
  '/src/health-import.js',
  '/assets/catalog.json',
  '/assets/brand/logo-primary.svg',
  '/assets/brand/logo-mark.svg',
  '/assets/brand/logo-dark.svg',
  '/assets/fonts/fraunces-latin.woff2',
  '/assets/fonts/plus-jakarta-sans-latin.woff2',
];

self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE_NAME).then(cache => cache.addAll(SHELL_ASSETS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE_NAME).map(k => caches.delete(k)))).then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', event => {
  const url = new URL(event.request.url);
  if (event.request.method !== 'GET' || url.pathname.startsWith('/api/') || url.pathname === '/healthz') return;
  event.respondWith(
    fetch(event.request).catch(() => caches.match(event.request)),
  );
});

self.addEventListener('notificationclick', event => {
  event.notification.close();
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(clients => {
      for (const client of clients) {
        if ('focus' in client) return client.focus();
      }
      return self.clients.openWindow('/#/home');
    }),
  );
});
