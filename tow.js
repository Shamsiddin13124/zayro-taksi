'use strict';
// Zaryad (benzin) tugaganda yordam sahnasi: yo'lovchini boshqa taksi olib ketadi, evakuator mashinani platformaga tortib chiqaradi,
// shoxobchaga olib boradi, tushiradi va u yerda 100% to'ldiriladi. Narxi 500 000 so'm.
const Rescue = (() => {
  const { PI, sin, cos, abs, min, max, hypot, atan2, wrap, clamp, ease, mix, heading, place, mul } = T3, $ = (id) => document.getElementById(id);
  const PRICE = 500000, soft = (k) => k * k * (3 - 2 * k), S = Truck, G = () => Game.car;
  let play = null, dt = 0, T = 0, truck = null, taxi = null, side = [], lie = null, work = false, shot = null, cut = true, charging = false, station = null, base = null, inner = false, cable = null, taxiSwap = null, goalNow = 1;

  // --- yo'l chizig'i va u bo'ylab yuradigan mashina ---
  const line = (P) => { const Q = [], c = [0]; for (const p of P) { const l = Q[Q.length - 1]; if (l) { const d = hypot(p[0] - l[0], p[1] - l[1]); if (d < .05) continue; c.push(c[c.length - 1] + d); } Q.push(p); } return { P: Q, c, len: c[c.length - 1] }; };
  const at = (r, s) => { const { P, c } = r; let i = 1; while (i < P.length - 1 && s > c[i]) i++; const a = P[i - 1], b = P[i], t = (s - c[i - 1]) / (c[i] - c[i - 1]); return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; };
  const newRig = (o) => ({ x: 0, z: 0, yaw: 0, v: 0, spin: 0, d: 0, a: 0, brake: 0, steer: 0, turn: 0, ...o });
  const pose = (g, s, back = 0) => { const a = at(g.road, s - 1.6), b = at(g.road, s + 1.6), [x, z] = at(g.road, s); g.x = x; g.z = z; g.yaw = atan2(b[1] - a[1], b[0] - a[0]); g.s = s; };
  const busy = (g) => { for (const c of Life.cars) { if (abs(c.x - g.x) > 18 || abs(c.z - g.z) > 18) continue; for (const e of [6.5, 9, 11.5]) { const [x, z] = at(g.road, g.s + e); if (hypot(c.x - x, c.z - z) < 1.9) return true; } } return false; };
  // stop: shu nuqtada to'xtaydi; Infinity: to'xtamay ketadi. Tugasa true
  const roll = (g, stop, top, look = false) => { const left = stop - g.s, near = wrap(yawAt(g, g.s + 9) - g.yaw); let want = abs(near) > .12 ? min(top, 5) : top; if (stop < 1e8) want = min(want, Math.sqrt(max(0, 2 * 2.1 * left)) + .12); if (look && busy(g)) want = 0; const dv = clamp(want - g.v, -5 * dt, 2.6 * dt); g.v = max(0, g.v + dv); g.brake = dv < -.5 * dt || g.v < .1 ? 1 : 0; const old = g.yaw; pose(g, min(stop, g.s + g.v * dt)); g.spin += g.v * dt / (g.r || S.RAD); g.steer = clamp(wrap(g.yaw - old) / max(.001, g.v * dt) * 3, -.5, .5); if (left < .06) { g.v = 0; return true; } return false; };
  const yawAt = (g, s) => { const a = at(g.road, s - 1.6), b = at(g.road, s + 1.6); return atan2(b[1] - a[1], b[0] - a[0]); };
  // base: mashina turgan qator. u: undan oldinga masofa, w: o'ngga
  const spot = (u, w) => [base.x + cos(base.yaw) * u - sin(base.yaw) * w, base.z + sin(base.yaw) * u + cos(base.yaw) * w];
  const pass = (from, to, merge, w, w1 = 0) => { const P = []; for (let u = from; u <= to + 30; u += 1) P.push(spot(u, u > merge ? mix(w, w1, ease(merge, to - 1, u)) : w)); return line(P); };
  const away = (g, goal) => { // oldinga ketadigan yo'l: orqaga burilishsiz
    const goals = [goal, ...City.places].filter(Boolean); let r = null; for (const q of goals) { const p = Guide.plan(g.x, g.z, g.yaw, q); if (p.len < 130 || p.turns[0] && p.turns[0].kind === 'U') continue; r = p; break; } if (!r) return line([[g.x, g.z], [g.x + cos(g.yaw) * 200, g.z + sin(g.yaw) * 200]]);
    const c = cos(g.yaw), s = sin(g.yaw), P = r.P.map((p) => [p[0], p[1], p[2]]), ox = g.x - P[0][0], oz = g.z - P[0][1]; return line([[g.x - c * 8, g.z - s * 8], ...P.map((p) => { const k = 1 - ease(3, 18, p[2]); return [p[0] + ox * k, p[1] + oz * k]; })]); };
  const go = (g, goal) => { g.road = away(g, goal); g.s = 8; };

  // --- o'yinchi mashinasi holati: g'ildirak yerda yoki platformada ---
  const setCar = (x, y, z, yaw, tilt, roll = 0) => { // x, y, z: orqa o'q yerga tekkan nuqta
    const c = G(), a = sin(-yaw / 2), b = cos(-yaw / 2), s = sin(tilt / 2), k = cos(tilt / 2), sp = c.spec; c.q = [a * s, a * k, b * s, b * k]; c.frame(); for (let i = 0; i < 3; i++) c.p[i] = [x, y, z][i] + c.F[i] * sp.rear + c.U[i] * sp.cg; c.v = [0, 0, 0]; c.w = [0, 0, 0]; c.acc = [0, 0, 0]; c.steer = 0; if (roll) for (const w of c.wheels) w.angle += roll / sp.radius; };
  const load = (s, roll = 0) => { // orqa o'q platforma chetidan s masofada
    const sp = G().spec, wb = sp.front + sp.rear, r = S.rest(s, truck.d, truck.a), f = S.rest(s + wb, truck.d, truck.a), tilt = atan2(f[1] - r[1], f[0] - r[0]), g = City.ground(truck.x, truck.z), c = cos(truck.yaw), n = sin(truck.yaw); truck.at = s;
    setCar(truck.x + c * r[0] - n * (truck.off || 0), g + r[1], truck.z + n * r[0] + c * (truck.off || 0), truck.yaw + (truck.skew || 0), tilt, roll); };
  const onDeck = () => S.LONG / 2 - .15 - G().spec.rear + .2, onRoad = () => -.9 - G().spec.size[0] + .26 - G().spec.rear; // platformadagi va yerdagi joyi
  const reach = () => -(S.PIVOT - S.SLIDE * cos(S.TILT)) + .9 + G().spec.size[0] - .26; // evakuator markazi mashinadan qancha oldinda turadi

  // --- kadr: ko'z va nishon, base bo'yicha ---
  const film = (f, jump) => { shot = f; if (jump) cut = true; };
  const say = (t, s = 4) => Hud.note(t, false, s), fade = function* () { Hud.fade(true); yield* wait(.32); }, wait = function* (t) { while ((t -= dt) > 0) yield; };
  const tween = function* (t, f) { let k = 0; while (k < 1) { k = min(1, k + dt / t); f(soft(k)); yield; } };
  const bed = function* (down) { Sound.play('hiss', .5); const d0 = truck.d, a0 = truck.a, slide = (k) => { truck.d = mix(d0, down ? S.SLIDE : 0, k); if (truck.at !== undefined && truck.held) load(truck.at); }, tilt = (k) => { truck.a = mix(a0, down ? S.TILT : 0, k); if (truck.at !== undefined && truck.held) load(truck.at); }; if (down) { yield* tween(1.7, slide); yield* tween(1.7, tilt); } else { yield* tween(1.9, tilt); yield* tween(1.7, slide); } };

  // --- joy tayyorlash: mashina qatorda turibdimi, oldida evakuatorga joy bormi ---
  const settle = () => {
    const c = G(), n = Guide.nearest(c.p[0], c.p[2]), good = (s) => !s.bridge && s.to - s.from > 56; let s = n.s, u = n.u, v = n.v, yaw = c.yaw, moved = false;
    const lift = (q, w) => { const o = q.axis === 'x' ? City.lift(w, q.c) : City.lift(q.c, w); return o > .02; };
    if (!good(s) || lift(s, u) || lift(s, clamp(u + 16, s.from, s.to)) || lift(s, clamp(u - 16, s.from, s.to))) { let best = 1e9; for (const q of City.segments) { if (!good(q)) continue; for (const w of [q.from + 22, (q.from + q.to) / 2, q.to - 26]) { if (lift(q, w) || lift(q, w - 16) || lift(q, w + 16)) continue; const d = q.axis === 'x' ? hypot(w - c.p[0], q.c - c.p[2]) : hypot(q.c - c.p[0], w - c.p[2]); if (d < best) { best = d; s = q; u = w; v = 1; } } } moved = true; yaw = s.axis === 'x' ? 0 : PI / 2; }
    const dir = moved ? 1 : (s.axis === 'x' ? cos(yaw) : sin(yaw)) >= 0 ? 1 : -1, line0 = s.axis === 'x' ? (dir > 0 ? 0 : PI) : dir * PI / 2, offs = s.wide ? [6.3, 2.9] : [1.78], w = v * dir, off = moved ? offs[0] : offs.reduce((a, b) => (abs(b - w) < abs(a - w) ? b : a));
    const along = dir > 0 ? u - s.from : s.to - u, len = s.to - s.from, along2 = clamp(along, 16, len - 24); if (abs(along2 - along) > .5 || abs(wrap(yaw - line0)) > .2 || abs(w - off) > 1.2) moved = true;
    const U = moved ? (dir > 0 ? s.from + along2 : s.to - along2) : u, W = moved ? off : w, x = s.axis === 'x' ? U : s.c - dir * W, z = s.axis === 'x' ? s.c + dir * W : U; if (moved) c.place(x, z, line0); base = { x: moved ? x : c.p[0], z: moved ? z : c.p[2], yaw: line0, seg: s, wide: s.wide, w: s.wide && off < 4 ? 3.4 : -3.4 };
    const st = dir > 0 ? s.a : s.b, on = City.segments.some((q) => q !== s && q.axis === s.axis && q.c === s.c && (q.a === st || q.b === st)); base.back = on ? 46 : min(46, along2 + 6);
    Life.clearRoad(x, z, 60);
  };
  const clearStation = (s) => { Life.clearRoad(s.x, s.z, 62); for (let i = Life.cars.length - 1; i >= 0; i--) { const c = Life.cars[i]; if (!c.road && c.x > s.x - 32 && c.x < s.x + 26 && abs(c.z - s.z) < 2.7) Life.cars.splice(i, 1); } };

  const script = function* () {
    const c = G(), ev = !!c.spec.ev, sp = c.spec, rider = Job.state === 'ride'; work = Job.state !== 'off'; const lost = Job.state === 'pickup' || Job.state === 'offer';
    if (!rider) { inner = true; Job.mode('free'); inner = false; if (lost) Hud.talk('Mijozga boshqa taksi yuborildi', 4); } Hud.show('purse', work);
    station = Extra.nearestStation(c.p[0], c.p[2], ev); Sound.play('order'); yield* fade(); settle(); yield; Hud.fade(false);
    const L = base.w < 0 ? -1 : 1; let drift = 0; const three = (u0, w0, h, u1, h1 = 1) => () => { drift += dt; const [x, z] = spot(u0 + drift * .12, w0 * L), [a, b] = spot(u1, 0), g = City.ground(base.x, base.z); return [[x, g + h, z], [a, g + h1, b]]; };
    film(three(-9, 5.2, 2.9, 1.5), true);
    if (rider) { // yo'lovchi boshqa taksiga o'tadi
      say('Yo\'lovchiga boshqa taksi chaqirildi', 4); Hud.talk('Zaryadimiz tugadi. Sizni boshqa taksi olib ketadi.', 5); taxi = newRig({ r: .3, turn: 0 }); taxi.road = pass(-base.back, 12, 3.2, base.w); pose(taxi, 1.7); taxi.v = 9; const end = base.back + 12; taxi.turn = 1;
      let stop = null; { let k = 0, best = 1e9; for (let s = 2; s < taxi.road.len - 2; s += .5) { const [x, z] = at(taxi.road, s), [a, b] = spot(12, 0), d = hypot(x - a, z - b); if (d < best) { best = d; k = s; } } stop = k; } while (!roll(taxi, stop, 11)) yield; taxi.turn = 2; Sound.play('hello');
      film(three(-8.5, 3.7 * -L, 2.7, 4, 1), false); const local = (x, w) => () => ({ x: taxi.x + cos(taxi.yaw) * x - sin(taxi.yaw) * w, z: taxi.z + sin(taxi.yaw) * x + cos(taxi.yaw) * w }); taxiSwap = Job.swap(local(-.75, 1.42), local(-.70, .45)); let t = 0; while (!taxiSwap(dt) && (t += dt) < 32) yield; taxiSwap = null; Hud.note("Yo'lovchi yo'lida davom etdi", false, 3); yield* wait(.5);
      inner = true; Job.mode('free'); inner = false; Hud.show('purse', work); taxi.turn = 0; go(taxi, station); const cab = taxi; side.push(() => { roll(cab, Infinity, 12, true); if (hypot(cab.x - base.x, cab.z - base.z) > 95 || cab.s > cab.road.len - 6) { if (taxi === cab) taxi = null; return true; } return false; }); yield* wait(2.2);
    }
    // evakuator keladi: chapdan o'tib oldiga chiqadi va orqasi bilan yaqinlashadi
    say('Evakuator yetib kelyapti', 4); film(three(-10, 5.4, 3.2, 3, 1.2), false); truck = newRig({}); const far = reach(), ahead = far + 6; truck.road = pass(-base.back, ahead, 8.5, base.w); pose(truck, 1.7); truck.v = 9;
    { let k = 0, best = 1e9; const [a, b] = spot(ahead, 0); for (let s = 2; s < truck.road.len - 2; s += .5) { const [x, z] = at(truck.road, s), d = hypot(x - a, z - b); if (d < best) { best = d; k = s; } } while (!roll(truck, k, 11)) yield; } yield* wait(.4);
    { const from = ahead; let beep = 0; film(three(-7, 6.4, 2.7, 3.6, 1.1), false); yield* tween(3.4, (k) => { const u = mix(from, far, k), old = truck.x + truck.z; [truck.x, truck.z] = spot(u, 0); truck.yaw = base.yaw; truck.spin -= 6 / 3.4 * dt * 1.2 / S.RAD; truck.brake = 1; if ((beep -= dt) <= 0) { beep = .7; Sound.play('beep', .5); } }); }
    yield* bed(true); say(Drift.flatNow() ? 'Mashina platformaga tortilyapti (balon ham yorilgan)' : 'Mashina platformaga tortilyapti', 4);
    { const s0 = onRoad(), s1 = onDeck(), c0 = [c.p[0], c.p[2]], dx = c0[0] - base.x, sk = wrap(c.yaw - base.yaw); cable = true; film(three(-4.5, 7.6, 2.4, 4.6, 1.2), false); yield* tween(5.2, (k) => { const s = mix(s0, s1, k), was = truck.at === undefined ? s0 : truck.at; truck.skew = sk * (1 - min(1, k * 3)); load(s, s - was); }); cable = null; truck.held = true; Sound.play('close', .8); }
    yield* bed(false); yield* wait(.4);
    // yo'lda
    say((ev ? 'Zaryadlash shoxobchasiga' : 'Zapravkaga') + ' ketyapmiz', 4); go(truck, { x: station.x, z: station.z }); const chase = () => { const f = truck.yaw, n = [cos(f), sin(f)], g = City.ground(truck.x, truck.z); return [[truck.x - n[0] * 13.5 - n[1] * 3.6 * L * -1, g + 4.4, truck.z - n[1] * 13.5 + n[0] * 3.6 * L], [truck.x - n[0] * .5, g + 1.6, truck.z - n[1] * .5]]; }; film(chase, false);
    { let t = 0; while ((t += dt) < 8 && truck.s < truck.road.len - 8) { roll(truck, Infinity, 12.5, true); load(truck.at); yield; } }
    // shoxobcha
    yield* fade(); taxi = null; side = []; { const s = Guide.nearest(station.x, station.z).s, off = s.wide ? 6.3 : 1.78; base = { x: station.x, z: station.z, yaw: 0, seg: s, wide: s.wide, w: s.c + off - station.z, back: 44 }; if (base.w > -.4) base.w = 0; } clearStation(station);
    truck.road = pass(-44, reach(), -12, base.w); pose(truck, 14); truck.v = 8; load(truck.at); const three2 = (u0, w0, h, u1, h1 = 1) => () => { drift += dt; const [x, z] = spot(u0 + drift * .10, w0), [a, b] = spot(u1, 0), g = City.ground(base.x, base.z); return [[x, g + h, z], [a, g + h1, b]]; }; drift = 0; film(three2(-9, -5.4, 3.2, 3, 1.3), true); yield; Hud.fade(false);
    { let k = 0, best = 1e9; const [a, b] = spot(reach(), 0); for (let s = 2; s < truck.road.len - 2; s += .1) { const [x, z] = at(truck.road, s), d = hypot(x - a, z - b); if (d < best) { best = d; k = s; } } while (!roll(truck, k, 9)) { load(truck.at); yield; } } load(truck.at); yield* wait(.4);
    truck.yaw = 0; [truck.x, truck.z] = spot(reach(), 0); film(three2(-5.5, -7.2, 2.6, 3.4, 1.1), false); say('Mashina tushirilyapti', 3); yield* bed(true); truck.held = false; cable = true;
    { const s0 = truck.at, s1 = onRoad(); yield* tween(4.2, (k) => { const s = mix(s0, s1, k); load(s, s - truck.at); }); cable = null; } c.place(station.x, station.z, 0); yield* bed(false); truck.at = undefined;
    go(truck, null); { const g = truck; side.push(() => { roll(g, Infinity, 12, true); if (hypot(g.x - base.x, g.z - base.z) > 95 || g.s > g.road.len - 6) { if (truck === g) truck = null; return true; } return false; }); }
    yield* bill(true);
  };
  // to'lov va to'ldirish. Pul yetmasa, bor puliga yarasha to'ldiriladi (kamida 10%)
  const bill = function* (slow) {
    const ev = !!G().spec.ev, have = Job.save.money, paid = min(PRICE, have), goal = paid >= PRICE ? 1 : max(.1, Extra.tank(), Math.floor(paid / PRICE * 100) / 100), from = Extra.tank(); goalNow = goal; if (paid > 0) Job.pay(paid); Extra.wallet(); Sound.play('cash');
    if (slow) { charging = true; Sound.play('plug'); film(((d) => () => { d += dt; const a = -2.3 + d * .07, [x, z] = spot(cos(a) * 6.2, sin(a) * 6.2), [e, f] = spot(.4, 0), g = City.ground(base.x, base.z); return [[x, g + 2.2, z], [e, g + .9, f]]; })(0), false); const box = $('charge'); box.hidden = false; yield* tween(6.5, (k) => { Extra.fill(mix(from, goal, k)); Extra.gauge(G()); box.textContent = (ev ? '⚡ Zaryadlanmoqda ' : '⛽ Quyilmoqda ') + (Extra.tank() * 100).toFixed(0) + '%'; }); box.hidden = true; charging = false; }
    Extra.fill(goal); Extra.gauge(G()); Extra.keep(); Sound.play('done'); Hud.note(goal >= 1 ? (ev ? 'Zaryad 100%' : 'Bak 100%') + ": evakuator va to'ldirish " + Hud.sum(paid) + " so'm" : "Pulingiz to'liq yetmadi: " + Math.round(goal * 100) + "% to'ldirildi", goal < 1, 4.5);
  };

  const end = () => { // boshqaruv o'yinchiga qaytadi
    play = null; if (!side.length || !base || truck && truck.at !== undefined) { side = []; truck = taxi = null; } cable = null; charging = false; shot = null; taxiSwap = null; warn(); $('b-skip').hidden = true; $('hud').classList.remove('film'); $('charge').hidden = true; Hud.fade(false);
  };
  const start = () => { Walk.off(true);
    if (play || !window.Game || Game.phase !== 'play') return; if (Game.outside) { Hud.note('Evakuator faqat shahar ichida keladi', true, 2.5); return; } if (Job.busy) { Hud.note("Yo'lovchi o'tirib yoki tushib bo'lsin", true, 2.5); return; }
    Phone.cancel(); Extra.calmDown(); T = 0; side = []; truck = taxi = null; play = script(); $('charge').hidden = true; $('race').hidden = true; Hud.show('talk', false); $('b-skip').hidden = false; $('hud').classList.add('film');
  };
  const skip = () => { if (!play) return; Sound.play('tap'); const w = work, s = station || Extra.nearestStation(G().p[0], G().p[2], !!G().spec.ev), paid = charging; inner = true; Job.mode(w ? 'work' : 'free'); inner = false; clearStation(s); side = []; truck = taxi = null; G().place(s.x, s.z, 0); if (paid) { Extra.fill(goalNow); Extra.gauge(G()); Extra.keep(); Hud.note("To'ldirildi", false, 3); } else { const b = bill(false); b.next(); } end(); Game.cam.yaw = G().yaw; };
  const abort = () => { if (!play || inner) return; const c = G(), b = base; if (charging) { Extra.fill(goalNow); Extra.keep(); } end(); if (b) c.place(b.x, b.z, b.yaw); };
  const warn = () => { for (let i = Life.hazard.length - 1; i >= 0; i--) if (!Life.hazard[i].walk) Life.hazard.splice(i, 1); for (const [g, U] of [[truck, [-6, -3, 0, 3]], [taxi, [-1.4, 1.4]]]) if (g) for (const u of U) Life.hazard.push({ x: g.x + cos(g.yaw) * u, z: g.z + sin(g.yaw) * u, r: 1.25, vx: cos(g.yaw) * g.v, vz: sin(g.yaw) * g.v }); };
  const leaving = (d) => { if (!play && (side.length || Life.hazard.some((h) => !h.walk))) { dt = d; T += d; if (Extra.road) { side = []; truck = taxi = null; } side = side.filter((f) => !f()); if (!side.length) truck = taxi = null; warn(); } }, step0 = Extra.step; Extra.step = (car, d) => { leaving(d); return step0(car, d); }; // jo'nab ketayotganlar
  const step = (d) => {
    dt = d; T += d; Input.state.looked = 0; const c = G(); Object.assign(c.input, { gas: 0, brake: 0, steer: 0, hand: 1 }); c.v = [0, 0, 0]; side = side.filter((f) => !f());
    const r = play.next(); if (!play) return; warn();
    if (r.done) { const w = work; inner = true; Job.mode(w ? 'work' : 'free'); inner = false; end(); }
  };
  const look = (cam, d) => { if (!shot) return; const [e, t] = shot(), k = cut ? 1 : 1 - Math.exp(-d * 2.4); cut = false; const f = min(1, City.sight(t[0], t[2], e[0], e[2]) * 1.0), q = f < 1 ? max(.3, f - .06) : 1; for (let i = 0; i < 3; i++) { const w = i === 1 ? e[1] : t[i] + (e[i] - t[i]) * q; cam.eye[i] += (w - cam.eye[i]) * k; cam.to[i] += (t[i] - cam.to[i]) * k; } cam.up = [0, 1, 0]; const tall = innerHeight > innerWidth; cam.fov += ((tall ? 1.2 : .92) - cam.fov) * k; };

  // --- chizish ---
  const cars0 = Extra.cars, scene0 = Extra.scene, TAXI = Cars.list.findIndex((c) => c.id === 'gentra');
  Extra.cars = (list) => { const out = cars0(list); if (!taxi) return out; return out.concat({ id: TAXI, kind: 0, x: taxi.x, z: taxi.z, m: heading(taxi.x, City.ground(taxi.x, taxi.z), taxi.z, taxi.yaw), col: [1.0, .62, .06], spin: taxi.spin, steer: taxi.steer, brake: taxi.brake, turn: taxi.turn && T % .72 < .4 ? taxi.turn : 0, lit: 0 }); };
  Extra.scene = (car, t) => {
    const out = scene0(car, t); if (!play && !side.length) return out;
    if (taxi) { const s = Cars.list[TAXI].sign, K = .942; out.push({ s: 'sign', m: mul(heading(taxi.x, City.ground(taxi.x, taxi.z), taxi.z, taxi.yaw), place(s[0] * K, s[1] * K, 0, K)) }); }
    if (truck) { const m = heading(truck.x, City.ground(truck.x, truck.z), truck.z, truck.yaw), b = S.draw(out, m, truck.d, truck.a, truck.spin, t); if (cable) { const h = mul(b, place(-.42, .16, 0)), a = [h[12], h[13], h[14]], n = [0, 1, 2].map((i) => car.p[i] + car.F[i] * (car.spec.size[0] - .30) - car.U[i] * (car.spec.cg - .42)), d = [0, 1, 2].map((i) => n[i] - a[i]), l = hypot(d[0], d[2]) || 1; out.push({ s: 'cable', m: [d[0], d[1], d[2], 0, 0, 1, 0, 0, -d[2] / l, 0, d[0] / l, 0, a[0], a[1], a[2], 1] }); } }
    if (charging && car.spec.ev && station) { const bx = station.px - 1.3, bz = station.pz + 1.7, dx = car.p[0] - 1.6 * cos(car.yaw) - bx, dz = car.p[2] + 1.0 - bz, l = hypot(dx, dz); out.push({ s: 'cable', m: [dx, 0, dz, 0, 0, 1, 0, 0, -dz / l, 0, dx / l, 0, bx, City.ground(bx, bz) + .9, bz, 1] }); }
    return out;
  };
  // garaj, trassa, drift yoki rejim almashsa, sahna to'xtaydi
  const marks0 = Extra.marks; Extra.marks = (list, car) => { if (!play) marks0(list, car); }; const mode0 = Job.mode, road0 = Extra.goRoad, city0 = Extra.goCity; Job.mode = (m) => { abort(); mode0(m); }; Extra.goRoad = (...a) => { abort(); return road0(...a); }; Extra.goCity = () => { abort(); city0(); };
  $('b-skip').addEventListener('click', skip);
  return { leaving, start, skip, step, look, PRICE, get on() { return !!play; }, get charging() { return charging; }, get truck() { return truck; }, get taxi() { return taxi; }, get station() { return station; } };
})();
window.Rescue = Rescue;
