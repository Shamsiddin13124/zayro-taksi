'use strict';
// Ekrandagi ko'rsatkichlar: spidometr, xarita, yozuvlar. Matn faqat o'zgarganda yangilanadi.
const Hud = (() => {
  const $ = (id) => document.getElementById(id), { PI, sin, cos, min, max, abs, hypot, round, floor } = Math, set = (id, text) => { const e = $(id); if (e.textContent !== text) e.textContent = text; }, show = (id, on) => { const e = $(id); if (e.hidden === on) e.hidden = !on; };
  const sum = (n) => String(round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ' '), far = (m) => (m < 950 ? max(10, round(m / 10) * 10) + ' m' : (m / 1000).toFixed(1).replace('.', ',') + ' km');

  // --- spidometr ---
  let top = 200; const A0 = 135, SWEEP = 270, pt = (r, deg) => [110 + r * cos(deg * PI / 180), 110 + r * sin(deg * PI / 180)], arc = (r, a, b) => { const [x0, y0] = pt(r, a), [x1, y1] = pt(r, b); return 'M' + x0.toFixed(1) + ' ' + y0.toFixed(1) + 'A' + r + ' ' + r + ' 0 ' + (b - a > 180 ? 1 : 0) + ' 1 ' + x1.toFixed(1) + ' ' + y1.toFixed(1); }, onDial = (v) => A0 + SWEEP * min(top, v) / top;
  const scale = (max) => { top = max;
  $('d-back').setAttribute('d', arc(100, A0, A0 + SWEEP)); $('d-red').setAttribute('d', arc(100, onDial(top * .85), onDial(top))); { let s = ''; for (let v = 0; v <= top; v += top / 20) { const a = onDial(v), big = v % (top / 10) === 0, [x0, y0] = pt(97, a), [x1, y1] = pt(big ? 86 : 91, a); s += '<line x1="' + x0.toFixed(1) + '" y1="' + y0.toFixed(1) + '" x2="' + x1.toFixed(1) + '" y2="' + y1.toFixed(1) + '"/>'; if (v % (top / 5) === 0) { const [x, y] = pt(72, a); s += '<text x="' + x.toFixed(1) + '" y="' + y.toFixed(1) + '">' + v + '</text>'; } } $('d-ticks').innerHTML = s; }
  }; scale(200);
  let shownRpm = -1, shownV = -1; const dial = (car, info) => {
    const want = car.spec.turbo ? car.spec.turbo.top : car.spec.ev && car.spec.ev.top > 60 ? 360 : car.spec.ev ? 200 : 240; if (want !== top) { scale(want); shownV = -1; }
    const v = abs(car.speed) * 3.6, q = round(v * 5) / 5; if (q !== shownV) { shownV = q; $('needle').style.transform = 'rotate(' + (onDial(v) + 90).toFixed(1) + 'deg)'; set('speed', String(round(v))); }
    const n = round(car.rpm / 25); if (n !== shownRpm) { shownRpm = n; $('tach').style.transform = 'rotate(' + (-95 + 190 * min(1, n * 25 / 7000)).toFixed(1) + 'deg)'; } const g = car.shift && !car.shift.dir ? car.shift.to : car.gear; set('gear', g < 0 ? 'R' : info.parked ? 'P' : car.spec.ev ? 'D' : (car.aid.manual ? 'M' : 'D') + g);
    const on = (id, k) => $(id).classList.toggle('on', !!k); on('i-left', info.blink && info.turn <= -1 || info.blink && info.turn === 2); on('i-right', info.blink && info.turn >= 1); on('i-abs', car.abs > .1 || car.esc > .1); on('i-hand', info.hand); on('i-beam', info.beam);
  };

  // --- xarita: shahar bir marta chiziladi, keyin faqat aylantirib ko'rsatiladi ---
  const PX = 2, OX = City.X0 - 70, OZ = City.Z0 - 70, plan = $('map-city'), way = $('map-way'); plan.width = round((City.X1 - City.X0 + 140) * PX); plan.height = round((City.Z1 - City.Z0 + 140) * PX);
  { const x = plan.getContext('2d'), X = (v) => (v - OX) * PX, Z = (v) => (v - OZ) * PX, COL = { p: '#2f6b41', w: '#2d6f9e', d: '#3b4357', g: '#3a4560', n: '#2b3a3c' }; x.fillStyle = '#7d879b'; x.fillRect(0, 0, plan.width, plan.height);
    for (const b of City.blocks) { x.fillStyle = COL[b.kind] || '#2c3547'; x.beginPath(); x.roundRect(X(b.x0), Z(b.z0), (b.x1 - b.x0) * PX, (b.z1 - b.z0) * PX, b.r * PX); x.fill(); } x.fillStyle = '#434e66'; for (const s of City.solids) if (s.hx < 60 && s.h > 3) x.fillRect(X(s.x - s.hx), Z(s.z - s.hz), s.hx * 2 * PX, s.hz * 2 * PX);
    x.fillStyle = '#7d879b'; for (const s of City.segments) if (s.bridge) x.fillRect(X(s.c - s.half), Z(s.from), s.half * 2 * PX, s.len * PX); x.fillStyle = '#3f9fb0'; x.beginPath(); x.arc(X(City.MX), Z(City.Z0 - 42), 24 * PX, 0, 7); x.fill(); }
  for (const c of [plan, way]) { c.style.width = plan.width / PX + 'px'; c.style.height = plan.height / PX + 'px'; } way.width = plan.width / 2; way.height = plan.height / 2;
  const map = $('map'), inner = $('map-in'), g = way.getContext('2d'); let drawn = null, drawnAt = 0, clean = true; const draw = (o) => { // o: x, z, yaw, look, zoom, route, pins. Tayyor rasm faqat suriladi va aylantiriladi
    const w = o.w || (o.w = map.clientWidth), h = map.clientHeight, cx = w / 2, cy = h * .66, a = -o.yaw - PI / 2, k = o.zoom, c = cos(a), s = sin(a), at = (x, z) => [cx + ((x - o.x) * c - (z - o.z) * s) * k, cy + ((x - o.x) * s + (z - o.z) * c) * k]; if (!w) return; const [tx, ty] = at(OX, OZ); inner.style.transform = 'matrix(' + [c * k, s * k, -s * k, c * k, tx, ty].map((v) => v.toFixed(4)).join() + ')';
    if (o.route !== drawn || o.route && abs(o.from - drawnAt) > 25) { drawn = o.route; drawnAt = o.from; if (!clean || drawn) g.clearRect(0, 0, way.width, way.height); clean = !drawn; if (drawn) { const e = way.width / (plan.width / PX); g.beginPath(); for (let i = max(0, o.start); i < drawn.length; i++) { const x = (drawn[i][0] - OX) * e, z = (drawn[i][1] - OZ) * e; if (i === max(0, o.start)) g.moveTo(x, z); else g.lineTo(x, z); } g.lineJoin = g.lineCap = 'round'; g.strokeStyle = '#0A0F1E'; g.lineWidth = 11; g.stroke(); g.strokeStyle = '#FFC629'; g.lineWidth = 7; g.stroke(); } }
    const hold = (id, x, y, m) => { $(id).style.transform = 'translate(' + max(m, min(w - m, x)).toFixed(1) + 'px,' + max(m, min(h - m, y)).toFixed(1) + 'px)'; }; const p = o.pins && o.pins[0]; show('pin', !!p); if (p) { hold('pin', ...at(p.x, p.z), 11); if ($('pin').style.background !== p.col) $('pin').style.background = p.col; } const [nx, ny] = at(o.x, o.z - 900); hold('north', nx, ny, 12); $('me').style.transform = 'rotate(' + ((o.look || 0) * 180 / PI).toFixed(1) + 'deg)';
  };
  // --- yozuvlar ---
  let talkT = 0, noteT = 0; const talk = (text, t = 4.6) => { set('talk', text); show('talk', true); talkT = t; }, note = (text, bad = false, t = 2.6) => { set('note', text); $('note').classList.toggle('bad', bad); show('note', true); noteT = t; };
  const step = (dt) => { if (talkT > 0 && (talkT -= dt) <= 0) show('talk', false); if (noteT > 0 && (noteT -= dt) <= 0) show('note', false); };
  const WAY = { S: 'M24 40V12M13 22l11-11 11 11', R: 'M14 40V26a6 6 0 0 1 6-6h16M27 10l10 10-10 10', L: 'M34 40V26a6 6 0 0 0-6-6H12M21 10 11 20l10 10', U: 'M15 40V19a9 9 0 0 1 18 0v14M23 25l10 10 9-10', G: 'M24 42s13-13 13-22a13 13 0 0 0-26 0c0 9 13 22 13 22ZM24 24a4 4 0 1 0 0-8 4 4 0 0 0 0 8' };
  const turn = (t) => { show('turn', !!t); if (t) { $('turn-way').setAttribute('d', WAY[t.kind]); set('turn-text', t.text); } };
  const bar = (id, v) => { const e = $(id), s = 'scaleX(' + max(0, min(1, v)).toFixed(3) + ')'; if (e.style.transform !== s) { e.style.transform = s; e.classList.toggle('low', v < .3); } };
  const flash = () => { const f = $('flash'); if (f.animate) f.animate([{ opacity: .85 }, { opacity: 0 }], 320); }, fade = (on) => { $('fade').style.opacity = on ? 1 : 0; };
  return { $, set, show, sum, far, dial, map: draw, talk, note, step, turn, bar, flash, fade, hush: () => { talkT = noteT = 0; show('talk', false); show('note', false); } };
})();
