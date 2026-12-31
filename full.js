'use strict';
// Telefonda sayt faqat to'liq ekranda ochiladi: tepadagi havola satri ko'rinmaydi. Ilovada (APK) va bosh ekran belgisidan ochilganda satr yo'q, so'ralmaydi.
(() => {
  const D = document, R = D.documentElement, UA = navigator.userAgent, LINK = location.hostname ? location.host + location.pathname.replace(/[^/]*$/, '') : 'zayro.crystalai.uz/';
  const phone = matchMedia('(pointer: coarse)').matches && !matchMedia('(any-pointer: fine) and (min-width: 1100px)').matches;
  const ios = /iPhone|iPad|iPod/.test(UA) || /Macintosh/.test(UA) && navigator.maxTouchPoints > 1, inApp = /; wv\)/.test(UA), ask = R.requestFullscreen || R.webkitRequestFullscreen;
  let app = /ilova/.test(location.hash) || navigator.standalone === true || matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches && !D.fullscreenElement, fails = 0, held = false, box = null;
  const isFull = () => !!(D.fullscreenElement || D.webkitFullscreenElement);
  // eski APK: ilova oynasi yotiq ekranni to'liq egallaydi, boshqa dasturlarning ichki brauzerida esa tepada satr qoladi
  const bare = () => inApp && innerWidth > innerHeight && Math.min(screen.width, screen.height) - innerHeight <= 6;
  const can = () => !!ask && (D.fullscreenEnabled || D.webkitFullscreenEnabled);
  const el = (t, c, x) => { const e = D.createElement(t); if (c) e.className = c; if (x) e.textContent = x; return e; };
  const go = () => { let p; try { p = ask.call(R, { navigationUI: 'hide' }); } catch (e) { p = Promise.reject(e); } Promise.resolve(p).catch(() => { fails++; draw(); }); };
  const draw = () => {
    const b = el('div', 'f-box'), ok = can() && fails < 2; b.append(el('h1', '', 'ZAYRO Taksi'));
    if (ok) { b.append(el('p', '', fails ? "To'liq ekran ochilmadi. Yana bir marta bosing." : "O'yin faqat to'liq ekranda ishlaydi.")); const k = el('button', '', "O'yinni ochish"); k.type = 'button'; k.addEventListener('click', go); b.append(k); }
    else {
      b.append(el('p', '', ios ? "Bu brauzer to'liq ekranni bermaydi. O'yinni bosh ekranga qo'shing, tepadagi havola yo'qoladi:" : "Bu brauzer to'liq ekranni bermaydi. O'yinni Chrome'da yoki ZAYRO Taksi ilovasida oching."));
      if (ios) { const l = el('ol'); for (const s of ["Safari'da «Ulashish» tugmasini bosing", "«Bosh ekranga qo'shish» ni tanlang", 'Yangi ZAYRO Taksi belgisidan oching']) l.append(el('li', '', s)); b.append(l); }
      else if (/Android/.test(UA)) { const a = el('a', 'f-go', "Chrome'da ochish"); a.href = 'intent://' + LINK + '#Intent;scheme=https;package=com.android.chrome;end'; b.append(a); }
    }
    box.replaceChildren(b);
  };
  const check = () => {
    if (!app && bare()) app = true;
    const need = phone && !app && !isFull();
    if (need && !box) { box = el('div'); box.id = 'full'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-label', "To'liq ekran"); draw(); D.body.append(box); if (window.Game && Game.pause && !held) { const m = D.getElementById('menu'); if (m && m.hidden) { Game.pause(true); held = !m.hidden; } } }
    else if (!need && box) { box.remove(); box = null; fails = 0; if (held) { held = false; Game.pause(false); } }
  };
  for (const n of ['fullscreenchange', 'webkitfullscreenchange']) D.addEventListener(n, check); addEventListener('resize', check); addEventListener('orientationchange', check);
  window.Full = { check, get need() { return !!box; } }; check();
})();
