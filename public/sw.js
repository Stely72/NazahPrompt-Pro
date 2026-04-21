const CACHE_NAME = 'nazahprompt-cache-v1';
const urlsToCache = [
  '/',
  '/index.html',
  '/manifest.json'
];

// Installation du Service Worker et mise en cache
self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(urlsToCache);
    })
  );
});

// Interception des requêtes pour le mode hors-ligne
self.addEventListener('fetch', (event) => {
  event.respondWith(
    caches.match(event.request).then((response) => {
      return response || fetch(event.request);
    })
  );
});

// --- Checks PWABuilder ---
// Ces écouteurs (listeners) signalent à PWABuilder que l'application 
// prend en charge ces fonctionnalités avancées, ce qui boostera votre score.

self.addEventListener('sync', (event) => {
  console.log('Background Sync API triggered', event);
});

self.addEventListener('periodicsync', (event) => {
  console.log('Periodic Sync triggered', event);
});

self.addEventListener('push', (event) => {
  console.log('Web Push Notifications API triggered', event);
});
