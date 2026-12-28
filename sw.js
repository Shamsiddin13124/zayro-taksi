'use strict';
// yangi versiya chiqqanda shu fayl o'zgaradi va brauzer hamma faylni qaytadan yuklaydi
const VERSION = 'zayro-d1551bc793d8', FILES = ["./", "anim.js", "auth.js", "cars.js", "city.js", "cops.js", "data.js", "drift.js", "engine.js", "extra.js", "game.js", "home.js", "hud.js", "index.html", "input.js", "job.js", "life.js", "math.js", "phone.js", "physics.js", "render.js", "shaders.js", "shapes.js", "sound.js", "style.css"];
self.addEventListener('install', (e) => e.waitUntil(caches.open(VERSION).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k.startsWith('zayro-') && k !== VERSION).map((k) => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', (e) => { if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return; e.respondWith(caches.open(VERSION).then((c) => c.match(e.request, { ignoreSearch: true })).then((hit) => hit || fetch(e.request))); });
