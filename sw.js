'use strict';
// yangi versiya chiqqanda shu fayl o'zgaradi va brauzer hamma faylni qaytadan yuklaydi
const VERSION = 'zayro-6b511250e688', FILES = ["./", "anim.js", "apps.js", "auth.js", "cars.js", "city.js", "cops.js", "data.js", "drift.js", "engine.js", "extra.js", "game.js", "home.js", "hud.js", "index.html", "input.js", "job.js", "landmarks.js", "life.js", "math.js", "people.js", "phone.js", "physics.js", "render.js", "rooms.js", "screens.js", "shaders.js", "shapes.js", "sound.js", "style.css", "toshkent.js", "tow.js", "truck.js", "walk.js", "img/drift.webp", "img/erkin.webp", "img/ish.webp", "img/poyga.webp", "img/trassa.webp", "img/yuklash-tik.webp", "img/yuklash.webp"];
// garajdagi qo'shimcha modellar tanlanganda yuklanadi va shu yerda qoladi; model fayli o'zgarsa raqam ham o'zgaradi
const MODELS = 'zayro-modellar-5590b964';
self.addEventListener('install', (e) => e.waitUntil(caches.open(VERSION).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k.startsWith('zayro-') && k !== VERSION && k !== MODELS).map((k) => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', (e) => { if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  if (/\/cars\/\w+\.js$/.test(new URL(e.request.url).pathname)) { e.respondWith(caches.open(MODELS).then((c) => c.match(e.request, { ignoreSearch: true }).then((hit) => hit || fetch(e.request).then((r) => { if (r.ok) c.put(e.request, r.clone()); return r; })))); return; }
  e.respondWith(caches.open(VERSION).then((c) => c.match(e.request, { ignoreSearch: true })).then((hit) => hit || fetch(e.request))); });
