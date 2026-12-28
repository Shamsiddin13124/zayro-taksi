'use strict';
// O'yin ichidagi telefon: ilovalar ekrani va navigator. xaritadan yoki ro'yxatdan manzil tanlanadi, yo'l chiziladi; eng yaqin zaryadka va evakuator.
const Phone = (() => {
  const { hypot, max, min, abs, PI } = Math, $ = (id) => document.getElementById(id), OX = City.X0 - 70, OZ = City.Z0 - 70, W = City.X1 - City.X0 + 140, H = City.Z1 - City.Z0 + 140;
  const cv = $('ph-map'), g = cv.getContext('2d');
  let G = null, nav = null, open = false, page = 'home';
  // bosilgan nuqtani eng yaqin yo'l qatoriga tushirish
  const onRoad = (x, z) => { const s = Guide.nearest(x, z).s, half = s.half - 2, u = max(s.from + 4, min(s.to - 4, s.axis === 'x' ? x : z)), side = (s.axis === 'x' ? z - s.c : s.c - x) >= 0 ? 1 : -1; const p = s.axis === 'x' ? { x: u, z: s.c + side * half } : { x: s.c - side * half, z: u }; p.kx = p.x; p.kz = p.z; return p; };
  const set = (goal, name) => { nav = { goal: Object.assign({}, goal, { name }), name, route: null, t: 0 }; Sound.play('tap'); close(); Hud.note('Navigator: ' + name, false, 2.2); };
  const cancel = () => { nav = null; Hud.turn(null); };
  const step = (car, dt) => { // Job.step dan keyin chaqiriladi: navigator yo'li buyurtma yo'lidan ustun turadi
    if (!nav) return; const x = car.p[0], z = car.p[2], go = nav.goal; nav.t -= dt;
    if (!nav.route || (nav.t <= 0 && (nav.route.off > 13 || (nav.route.wrong && nav.route.off > 5)))) { nav.route = Guide.plan(x, z, car.yaw, go); nav.t = 1.3; }
    Guide.follow(nav.route, x, z, car.yaw); Hud.turn(Guide.nextTurn(nav.route));
    if (hypot(go.x - x, go.z - z) < 8) { Hud.note('Yetib keldingiz: ' + nav.name, false, 2.5); Sound.play('done'); cancel(); }
  };
  const draw = () => {
    const k = cv.width / W, X = (v) => (v - OX) * k, Z = (v) => (v - OZ) * k, dot = (x, z, r, col, text) => { g.beginPath(); g.arc(X(x), Z(z), r, 0, 7); g.fillStyle = col; g.fill(); g.lineWidth = 2; g.strokeStyle = '#fff'; g.stroke(); if (text) { g.fillStyle = '#fff'; g.font = 'bold ' + r * 1.3 + 'px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, X(x), Z(z) + 1); } };
    g.clearRect(0, 0, cv.width, cv.height); g.drawImage($('map-city'), 0, 0, cv.width, cv.height);
    const car = G.car, P = nav && Guide.plan(car.p[0], car.p[2], car.yaw, nav.goal).P;
    if (P) { g.beginPath(); P.forEach((p, i) => (i ? g.lineTo(X(p[0]), Z(p[1])) : g.moveTo(X(p[0]), Z(p[1])))); g.strokeStyle = '#FFC629'; g.lineWidth = 6; g.lineJoin = 'round'; g.stroke(); }
    for (const p of City.places) dot(p.x, p.z, 4, '#c9d3e8');
    for (const h of window.Apps ? Apps.homes : []) if (Apps.owns(h.id)) dot(h.x, h.z, 12, '#8a4fd8', '⌂');
    g.font = '600 17px "Host Grotesk", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'bottom'; g.lineWidth = 4; g.lineJoin = 'round'; g.strokeStyle = 'rgb(10 15 30 / .85)'; const used = [];
    for (const p of City.places) { const w = g.measureText(p.name).width / 2 + 3, x = max(w, min(cv.width - w, X(p.x))), y = max(22, Z(p.z) - 6); if (used.some((q) => abs(q[0] - x) < q[2] + w && abs(q[1] - y) < 20)) continue; used.push([x, y, w]); g.strokeText(p.name, x, y); g.fillStyle = '#fff'; g.fillText(p.name, x, y); }
    for (const s of Extra.stations) dot(s.x, s.z, 11, s.ev ? '#14a44d' : '#1d6fd8', s.ev ? '⚡' : 'B');
    if (nav) dot(nav.goal.x, nav.goal.z, 10, '#e0312b');
    g.save(); g.translate(X(car.p[0]), Z(car.p[2])); g.rotate(car.yaw); g.beginPath(); g.moveTo(15, 0); g.lineTo(-10, -10); g.lineTo(-5, 0); g.lineTo(-10, 10); g.closePath(); g.fillStyle = '#FFC629'; g.fill(); g.lineWidth = 2.5; g.strokeStyle = '#0A0F1E'; g.stroke(); g.restore();
  };
  // --- telefon ekrani: ilovalar (apps.js) va Toshkent xaritasi ---
  const go = (name) => { page = name; const home = name === 'home', tash = name === 'xarita'; $('ph-apps').hidden = !home; $('ph-tash').hidden = !tash; $('ph-view').hidden = home || tash; $('ph-back').hidden = home; $('ph-title').textContent = home ? new Date().toTimeString().slice(0, 5) : Apps.title(name); $('ph-page').scrollTop = 0; if (tash) city(); else if (!home) Apps.open(name, $('ph-view')); };
  const city = () => {
    const car = G.car, ev = !!car.spec.ev; $('ph-near').textContent = ev ? 'Eng yaqin zaryadka' : 'Eng yaqin zapravka'; $('ph-tow').hidden = Extra.tank() > .08; $('ph-cancel').hidden = !nav;
    const list = $('ph-list'); list.textContent = '';
    for (const p of City.places.map((p) => [hypot(p.x - car.p[0], p.z - car.p[2]), p]).sort((a, b) => a[0] - b[0])) { const b = document.createElement('button'); b.type = 'button'; b.append(p[1].name, Object.assign(document.createElement('small'), { textContent: Hud.far(p[0]) })); b.addEventListener('click', () => set(p[1], p[1].name)); list.appendChild(b); }
    draw();
  };
  const batt = () => { const car = G.car, level = Extra.tank(); $('ph-batt').textContent = (car.spec.ev ? '⚡ ' : '⛽ ') + (level * 100).toFixed(0) + '% · ' + Hud.sum(Job.save.money) + " so'm"; };
  const show = () => { if (open || !G.pause(true)) return; open = true; Sound.play('tap'); $('phone').hidden = false; batt(); go('home'); $('ph-close').focus({ preventScroll: true }); };
  const close = () => { if (!open) return; open = false; $('phone').hidden = true; G.pause(false); };
  const back = () => { if (page === 'home') close(); else go('home'); };
  const bind = (game) => { G = game;
    $('b-phone').addEventListener('click', show); $('ph-close').addEventListener('click', close); $('ph-back').addEventListener('click', back); $('phone').addEventListener('click', (e) => { if (e.target === $('phone')) close(); }); $('ph-cancel').addEventListener('click', () => { cancel(); close(); });
    $('ph-near').addEventListener('click', () => { const s = Extra.nearestStation(G.car.p[0], G.car.p[2], !!G.car.spec.ev); set({ x: s.x, z: s.z, kx: s.x, kz: s.z }, s.ev ? 'Zaryadlash shoxobchasi' : 'Zapravka'); });
    $('ph-tow').addEventListener('click', () => { close(); cancel(); G.tow(Extra.evac(G.car)); });
    cv.addEventListener('click', (e) => { const r = cv.getBoundingClientRect(), x = OX + (e.clientX - r.left) / r.width * W, z = OZ + (e.clientY - r.top) / r.height * H; set(onRoad(x, z), 'Belgilangan joy'); });
    addEventListener('keydown', (e) => { if (e.repeat) return; if (open && (e.code === 'Escape' || e.code === 'KeyG')) { e.stopImmediatePropagation(); if (e.code === 'KeyG') close(); else back(); } else if (e.code === 'KeyG') show(); }, true);
    cv.width = 900; cv.height = Math.round(900 * H / W);
  };
  return { bind, go, batt, set, tow: () => { close(); cancel(); G.tow(Extra.evac(G.car)); }, road: () => { close(); G.road(); }, step, cancel, show, close, onRoad, get nav() { return nav; }, get open() { return open; } };
})();
