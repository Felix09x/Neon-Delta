// Service Worker: läuft im Hintergrund und sorgt dafür, dass das Spiel auch ohne Internet startet.
// Mit Internet kommt immer die neueste Version, ohne Internet (oder wenn es zu lange dauert) die gespeicherte Kopie.

// Neue Spieldatei angelegt? Dann hier eintragen, sonst fehlt sie ohne Internet.
const FILES = [
    './', 'index.html', 'style.css', 'icons.js', 'textures.js', 'designs.js', 'storage.js', 'pieces.js', 'game.js', 'friends.js', 'backup.js', 'ui.js', 'install.js',
    'manifest.webmanifest', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/icon-maskable-512.png', 'icons/apple-touch-icon.png'
];
const CACHE_NAME = 'neon-delta-1';
const MAX_WAIT = 2000; // So viele Millisekunden auf das Internet warten, bevor die Kopie genommen wird
const fileUrls = new Set(FILES.map(file => new URL(file, self.location).href));

// Beim ersten Besuch alle Dateien speichern
self.addEventListener('install', event => {
    event.waitUntil(caches.open(CACHE_NAME).then(cache => cache.addAll(FILES.map(file => new Request(file, { cache: 'reload' })))).then(() => self.skipWaiting()));
});

// Kopien von früheren Versionen löschen
self.addEventListener('activate', event => {
    event.waitUntil(caches.keys().then(names => Promise.all(names.filter(name => name.startsWith('neon-delta-') && name !== CACHE_NAME).map(name => caches.delete(name)))).then(() => self.clients.claim()));
});

async function loadFile(event, url) {
    const cache = await caches.open(CACHE_NAME);
    const fromInternet = fetch(url, { cache: 'no-cache' }).then(async response => {
        if (!response.ok) throw new Error(`Status ${response.status}`);
        await cache.put(url, response.clone()); return response;
    });
    event.waitUntil(fromInternet.catch(() => {})); // Auch nach der Wartezeit fertig laden, dann ist die Kopie beim nächsten Start aktuell
    const tooSlow = new Promise((resolve, reject) => setTimeout(() => reject(new Error('Zu langsam')), MAX_WAIT));
    try { return await Promise.race([fromInternet, tooSlow]); }
    catch (error) { return await cache.match(url) || fromInternet; }
}

self.addEventListener('fetch', event => {
    const url = event.request.url.split(/[?#]/)[0];
    if (event.request.method === 'GET' && fileUrls.has(url)) event.respondWith(loadFile(event, url));
});
