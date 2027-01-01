'use strict';
// Qo'shimcha o'yin qismlari: garaj do'koni va tyuning, yoqilg'i, DPS quvishi, katta trassa va botlar bilan poyga, metro.
const Extra = (() => {
  const { PI, sin, cos, abs, min, max, hypot, floor, atan2 } = Math, $ = (id) => document.getElementById(id);
  const HZ = City.Z1 + 3000, LINE = 2000, START = 200;
  const PRICE = { byd: 0, gentra: 0, cobalt: 100000, malibu: 300000, u9: 900000, zayro: 500000, damas: 30000, matiz: 30000, nexia1: 40000, spark: 50000, nexia2: 60000, lacetti: 80000, nexia3: 90000, orlando: 140000, onix: 160000, captiva: 180000, tracker: 200000, equinox: 260000, traverse: 400000, tahoe: 600000, gold: 5000000 };
  const SPOIL = { byd: [-1.86, 1.66], gentra: [-1.98, 1.13], cobalt: [-2.12, 1.20], malibu: [-2.34, 1.14] };
  const RIMS = [['Zavod', [1, 1, 1]], ['Oltin', [2.2, 1.35, .25]], ['Qora', [.08, .08, .09]], ['Qizil', [1.9, .08, .06]]];
  const shop = { owned: [], up: {}, tank: {}, bonus: false, gift: '', level: 1 };
  const keep = () => { if (!Auth.user) return; try { localStorage.setItem(Auth.key('zayro-garaj'), JSON.stringify(shop)); } catch (e) { /* xotira yopiq */ } };
  const load = () => { // joriy akkauntning garaji. Admin: hamma mashina ochiq
    for (const k of Object.keys(shop)) delete shop[k]; // oldingi akkauntning jarimasi va obunachilari o'tib qolmasin
    Object.assign(shop, { owned: ['byd', 'gentra'], up: {}, tank: {}, bonus: false, gift: '', level: 1, flat: {}, homes: [], home: '', bag: {}, rentAt: 0, dep: 0, depAt: 0, seen: [], life: null, back: 0 });
    try { Object.assign(shop, JSON.parse(localStorage.getItem(Auth.key('zayro-garaj')) || '{}')); } catch (e) { /* xotira yopiq */ }
    if (!Auth.user) return;
    { const old = shop.homes.filter((id) => Hovli.ESKI[id]); if (old.length) { const sum = old.reduce((a, id) => a + Hovli.ESKI[id], 0); shop.homes = shop.homes.filter((id) => !Hovli.ESKI[id]); shop.home = shop.homes[0] || ''; shop.back = (shop.back || 0) + sum; Job.save.money += sum; Job.keep(); } } // eski uylar olib tashlandi, puli qaytarildi
    if (!shop.bonus) { shop.bonus = true; Job.save.money += 200000; Job.keep(); }
    if (Auth.admin) { shop.owned = Object.keys(PRICE).filter((k) => k !== 'gold'); Job.save.money = max(Job.save.money, 100000000); Job.keep(); }
    keep();
  };
  load();
  const upOf = (id) => shop.up[id] || (shop.up[id] = { engine: 0, brake: 0, spoiler: 0, rim: 0, tint: 0, light: 0, siren: 0 });
  const owns = (id) => shop.owned.includes(id);
  const cost = (u, k) => ({ engine: u.engine < 3 ? 60000 * (u.engine + 1) : 0, brake: u.brake < 3 ? 40000 * (u.brake + 1) : 0, spoiler: u.spoiler ? 0 : 50000, rim: 30000, tint: u.tint ? 0 : 30000, light: u.light ? 0 : 80000, siren: u.siren ? 0 : 60000 })[k];
  const tune = (spec, id) => { // dvigatel va tormoz kuchaytirish
    const u = upOf(id), e = 1 + .08 * u.engine, b = 1 + .12 * u.brake; if (e === 1 && b === 1) return spec;
    const s = Object.assign({}, spec, { brake: spec.brake.map((v) => v * b), torque: spec.torque.map(([r, t]) => [r, t * e]) });
    if (spec.ev) s.ev = Object.assign({}, spec.ev, { power: spec.ev.power * e, force: spec.ev.force * e }); return s;
  };
  const pay = (n) => { if (!Job.pay(n)) { Hud.note('Pul yetmaydi', true, 1.5); wallet(); return false; } wallet(); return true; };
  const wallet = () => { $('wallet').textContent = Hud.sum(Job.save.money) + " so'm"; };

  // --- DPS quvishi: patrul o'yinchi yurgan izdan boradi, shuning uchun devorga urilmaydi ---
  let trail = [], cop = null, fast = 0, calm = 0, caught = 0, chaseT = 0, wanted = false;
  const police = (car, dt) => {
    const x = car.p[0], z = car.p[2], last = trail[trail.length - 1], v = hypot(car.v[0], car.v[2]);
    if (!last || hypot(x - last[0], z - last[1]) > 1) trail.push([x, z, last ? last[2] + hypot(x - last[0], z - last[1]) : 0]);
    if (last && hypot(x - last[0], z - last[1]) > 25) { trail = []; cop = null; return; }
    if (trail.length > 600) trail.splice(0, 100);
    calm -= dt; fast = v * 3.6 > 100 ? fast + dt : 0; if (wanted && calm > 0) wanted = false; const total = trail[trail.length - 1][2];
    if (!cop && calm <= 0 && (wanted || fast > 1.2 && (!api.sees || api.sees(x, z))) && total - trail[0][2] > 40) { const why = typeof wanted === "string" ? wanted : "Tezlikni oshirdingiz"; wanted = false; cop = { id: 2, s: total - 35, v: v * .7, x, z, yaw: car.yaw, spin: 0 }; caught = chaseT = 0; Hud.note("Bodring: to'xtang! " + why, true, 3); Sound.play('radar'); }
    if (!cop) return;
    chaseT += dt; const gap = total - cop.s, want = gap < 7 ? min(v, 45) : 47; cop.v += max(-14 * dt, min(8 * dt, want - cop.v)); cop.s = min(total - 5.5, cop.s + cop.v * dt);
    let i = trail.length - 1; while (i > 1 && trail[i - 1][2] > cop.s) i--; const a = trail[max(0, i - 1)], b = trail[i], k = (cop.s - a[2]) / ((b[2] - a[2]) || 1);
    if (b !== a) { cop.x = a[0] + (b[0] - a[0]) * k; cop.z = a[1] + (b[1] - a[1]) * k; if (cop.v > .5) cop.yaw = atan2(b[1] - a[1], b[0] - a[0]); } cop.spin += cop.v * dt / .3;
    caught = gap < 9 && v < 3 ? caught + dt : 0;
    if (caught > 1.5) { const due = 50000 + (api.law ? api.law('ushladi') : 0), fine = min(due, Job.save.money), left = due - fine; Job.pay(fine); if (left > 0 && api.qarz) api.qarz(left); Hud.note('Bodring ushladi: ' + Hud.sum(fine) + " so'm to'landi" + (left > 0 ? ', ' + Hud.sum(left) + " so'm qarz qoldi" : ''), true, 3.5); cop = null; calm = 30; }
    else if (gap > 170 || chaseT > 60) { Hud.note(api.law ? "Qochdingiz, lekin raqamingiz eslab qolindi" : 'Bodringdan qutuldingiz!', !!api.law, 3); if (api.law) api.law('qochdi'); cop = null; calm = 30; }
  };

  // --- yoqilg'i va zaryad: elektromobillar zaryadlash shoxobchasida, qolganlari zapravkada to'ldiradi ---
  const spotAt = (x, z, ev) => { const s = Guide.nearest(x, z).s; return { load, ev, x, z: s.c + (s.half - 2), px: x, pz: s.c + s.half + 3 }; };
  const stations = [spotAt(166, City.MZ, false), spotAt(582, City.VZ[2], false), spotAt(260, City.VZ[1], true), spotAt(470, City.MZ, true), spotAt(684, City.VZ[6], true), spotAt(144, City.VZ[7], true)];
  const tank = () => (shop.tank[api.id] === undefined ? 1 : shop.tank[api.id]), fill = (v) => { shop.tank[api.id] = max(0, min(1, v)); };
  let charge = null, warned = false, saveT = 0, paid = 0, poor = false, lastAt = null;
  const nearestStation = (x, z, ev) => stations.filter((s) => s.ev === ev).sort((a, b) => hypot(a.x - x, a.z - z) - hypot(b.x - x, b.z - z))[0];
  const fuel = (car, dt) => {
    const v = hypot(car.v[0], car.v[2]), ev = !!car.spec.ev, before = tank(); let level = before - v * dt / 12000 * min(6, 1 + (v * 3.6 / 90) ** 2) * (car.spec.turbo ? 1.5 : 1);
    if (ev && car.input.brake > .1 && v > 3 && car.gear > 0) level += v * dt / 30000 * car.input.brake; // rekuperatsiya: tormozda zaryad qaytadi
    fill(level);
    const at = stations.find((s) => s.ev === ev && hypot(s.x - car.p[0], s.z - car.p[2]) < 6) || null; charge = null;
    if (at !== lastAt) { lastAt = at; paid = 0; poor = false; }
    if (at && v < 1 && tank() < .999) {
      if (!at.busy) { at.busy = true; Sound.play('plug'); }
      let add = min(1 - tank(), dt * .12); const cost1 = Math.max(1, Math.round((paid += add * 100000))); if (Job.pay(cost1)) { paid -= cost1; poor = false; } else { if (!poor) { Sound.play('bad'); Hud.note("Pul tugadi: " + (ev ? 'zaryad' : 'yoqilg\'i') + " to'xtatildi", true, 3); } poor = true; paid = 0; add = 0; } // har kadr uchun puli yechiladi, pul bo'lmasa quyilmaydi
      fill(tank() + add); charge = at;
      if (tank() >= .999) { fill(1); Hud.note(ev ? 'Zaryad 100%' : "Bak to'ldi", false, 2); Sound.play('done'); keep(); }
    } else for (const s of stations) s.busy = false;
    const now = tank();
    if (now < .15 && !warned) { warned = true; Sound.play('low'); Hud.note(ev ? "Zaryad kam: telefondan eng yaqin zaryadkani tanlang" : 'Benzin kam: telefondan eng yaqin zapravkani tanlang', true, 3.5); } if (now > .3) warned = false;
    if (now <= 0 && before > 0) { Sound.play('low'); Hud.note((ev ? 'Zaryad' : 'Benzin') + ' tugadi!', true, 4); }
    if (now <= 0) { car.input.gas = 0; if (v < 1) { car.input.brake = 0; car.input.hand = 1; } } // bo'sh: mashina to'xtab qoladi
    if ((saveT += dt) > 5) { saveT = 0; keep(); }
    const box = $('charge'); box.hidden = !charge; if (charge) box.textContent = (ev ? '⚡ Zaryadlanmoqda ' : '⛽ Quyilmoqda ') + (now * 100).toFixed(0) + '% · 1% = ' + '1 000' + " so'm" + (poor ? ' · pul yetmadi' : '');
    gauge(car);
  };
  const burn = (car, dt) => { const v = hypot(car.v[0], car.v[2]); if (tank() > .05) fill(max(.05, tank() - v * dt / 12000)); if ((saveT += dt) > 5) { saveT = 0; keep(); } gauge(car); }; // trassa va drift maydonida ham quvvat ketadi, lekin u yerda shoxobcha yo'q: 5% dan pastga tushmaydi
  const gauge = (car) => { const now = tank(); $('fuel-fill').style.width = (now * 100).toFixed(0) + '%'; $('fuel').classList.toggle('low', now < .15); $('fuel-name').textContent = (car.spec.ev ? 'Zaryad ' : 'Benzin ') + (now * 100).toFixed(0) + '%'; };

  // --- trassa va poyga ---
  let road = false, race = null, bots = [], back = null;
  const bot = (i, lane, f, me) => ({ id: i, x: START, z: HZ + lane, v: 0, top: me.top / 3.6 * f, a: 27.8 / me.zero * f, col: [[.04, .13, .46], [.52, .012, .014], [.022, .024, .03]][i % 3], spin: 0, done: 0 });
  const goRoad = (car, racing, me) => {
    road = true; cop = null; trail = []; charge = null; $('charge').hidden = true; car.place(START, HZ + 2.5, 0); car.grip = 1; Job.mode('free'); $('map').style.visibility = 'hidden';
    if (racing) { bots = [bot(0, -2.5, .93 + Math.random() * .04, me), bot(1, 7.5, .97 + Math.random() * .04, me), bot(3, -7.5, 1 + Math.random() * .03, me)]; race = { t: -3.5, place: 0, over: false, said: 4 }; }
    else { bots = []; race = null; Hud.talk('Katta trassa: cheksiz yo\'l. Gazni bosing!', 4); }
    if (racing) Hud.show('talk', false);
  };
  const goCity = () => { road = false; race = null; bots = []; $('map').style.visibility = ''; $('race').hidden = true; };
  const racing = (car, dt) => {
    if (!race) return; const R = race; R.t += dt; const box = $('race'); box.hidden = false;
    if (R.t < 0) { car.input.gas = 0; car.input.brake = 0; car.input.hand = 1; const n = Math.ceil(min(3, -R.t)); if (n !== R.said) { R.said = n; Sound.play('beep'); } box.textContent = 'Start: ' + n; return; }
    if (R.said) { R.said = 0; Sound.play('go'); }
    for (const b of bots) { const k = b.v / b.top; b.v = min(b.top, b.v + min(b.a, b.a * 1.15 * (1 - k * k)) * dt + (b.v < b.top ? .4 * dt : 0)); b.x += b.v * dt; b.spin += b.v * dt / .3;
      const dx = car.p[0] - b.x, dz = car.p[2] - b.z; if (abs(dx) < 4.7 && abs(dz) < 1.95) { const s = dz >= 0 ? 1 : -1; car.p[2] += s * (1.95 - abs(dz)); car.v[2] += s * 1.5; car.v[0] *= .99; b.v *= .985; Sound.scrape(3); }
      if (!b.done && b.x >= START + LINE) b.done = R.t; }
    const ahead = bots.filter((b) => (R.over ? false : b.x > car.p[0])).length, gone = max(0, car.p[0] - START);
    if (!R.over) box.textContent = 'O\'rin ' + (ahead + 1) + '/4 · ' + Math.round(max(0, LINE - gone)) + ' m';
    if (!R.over && car.p[0] >= START + LINE) { R.over = true; const place = bots.filter((b) => b.done && b.done <= R.t).length + 1, prize = [80000, 40000, 15000, 0][place - 1]; Job.save.money += prize; Job.keep(); Job.purse();
      box.textContent = place + "-o'rin" + (prize ? ' · +' + Hud.sum(prize) + " so'm" : ''); Hud.note(place === 1 ? "G'alaba! Siz birinchisiz!" : place + "-o'ringa keldingiz", place > 2, 3.5); Sound.play('yes'); }
  };
  const rails = (car, dt) => { // to'siqlar va yo'lning takrorlanishi
    const d = car.p[2] - HZ; if (abs(d) > 10) { const s = d > 0 ? 1 : -1; car.p[2] = HZ + s * 10; if (car.v[2] * s > 0) { if (car.v[2] * s > 2) Sound.scrape(car.v[2] * s); car.v[2] *= -.2; car.v[0] *= .992; } }
    if (car.p[0] < 40) { car.p[0] = 40; if (car.v[0] < 0) car.v[0] = 0; }
    if (!race && car.p[0] > 4200) { car.p[0] -= 3600; return true; } return false;
  };

  const carOf = (o, col, model) => ({ id: model, kind: 0, x: o.x, z: o.z, m: T3.heading(o.x, City.ground(o.x, o.z), o.z, o.yaw || 0), col, spin: o.spin, steer: 0, brake: 0, turn: 0, lit: 0 });
  const api = { load, gauge, calmDown: () => { trail = []; cop = null; },  alarm: (why) => { if (!cop && calm <= 0) wanted = why || true; },
    id: 'byd', tank, fill, nearestStation, get charging() { return charge; }, HZ, PRICE, SPOIL, RIMS, shop, upOf, owns, cost, tune, wallet, keep, pay, stations, goRoad, goCity,
    get road() { return road; }, get race() { return race; }, get cop() { return cop; }, get bots() { return bots; },
    burn, get poor() { return poor; }, step: (car, dt) => { if (road) { racing(car, dt); burn(car, dt); return rails(car, dt); } police(car, dt); fuel(car, dt); return false; },
    cars: (list) => { if (road) return bots.map((b) => carOf(b, b.col, b.id)); return cop ? list.concat(carOf(cop, [1, 1, 1], 2)) : list; },
    scene: (car, T) => { // chizishga qo'shimcha narsalar
      const out = []; if (road) { const i0 = floor(car.p[0] / 40); for (let i = i0 - 6; i <= i0 + 22; i++) { out.push({ s: 'highway', m: T3.place(i * 40 + 20, 0, HZ) }); if (i >= i0 - 2 && i < i0 + 9) for (const s of [-1, 1]) { const t = Shapes.trees[0], x = i * 40 + (s > 0 ? 8 : 28), m = T3.place(x, 0, HZ + s * 17); if (t.trunk) out.push({ shape: t.trunk, m }); out.push({ shape: t.leaf, m, pass: 'leaf' }); } } if (race) for (const x of [START, START + LINE]) out.push({ s: 'gate', m: T3.place(x + 2.5, 0, HZ) }); }
      if (charge && charge.ev) { const bx = charge.px - 1.3, bz = charge.pz + 2 - .3, dx = car.p[0] - 1.6 * cos(car.yaw) - bx, dz = car.p[2] + 1.0 - bz; out.push({ s: 'cable', m: [dx, 0, dz, 0, 0, 1, 0, 0, -dz / hypot(dx, dz), 0, dx / hypot(dx, dz), 0, bx, City.ground(bx, bz) + .9, bz, 1] }); }
      if (cop) out.push({ s: 'siren', m: T3.heading(cop.x, City.ground(cop.x, cop.z) + 1.55, cop.z, cop.yaw), glow: [cop.x, City.ground(cop.x, cop.z) + 1.7, cop.z], col: floor(T * 6) % 2 ? [1, .05, .05] : [.05, .2, 1] });
      return out;
    },
    marks: (list, car) => { if (!road) for (const s of stations) if (s.ev === !!car.spec.ev && (tank() < .9 || hypot(s.x - car.p[0], s.z - car.p[2]) < 25)) list.push({ x: s.x, z: s.z, y: City.ground(s.x, s.z), r: 2.6, h: 1.3, col: s.ev ? [.1, 1, .35] : [.1, .8, 1], a: .75 }); }
  };

  // --- shahardagi zapravka va metro binolari ---
  for (const s of stations) { City.add('town', s.ev ? Shapes.charger : Shapes.station, s.px, s.pz + 2, { r: 8, end: 260 }); City.block(s.px, s.pz + 2, 2.2, .5, 2); }
  for (const p of City.places) { const sign = Shapes['sign ' + p.name], metro = /metro/.test(p.name); if (!sign && !metro) continue; const dx = p.kx - p.x, dz = p.kz - p.z, l = hypot(dx, dz) || 1, nx = dx / l, nz = dz / l, a = atan2(dx, dz) + PI;
    const at = (u, d) => [p.kx + nx * d + nz * u, p.kz + nz * d - nx * u], room = (x, z, r) => City.around(x, z, r + 2).reduce((m, o) => min(m, o.hx ? max(abs(o.x - x) - o.hx, abs(o.z - z) - o.hz) : hypot(o.x - x, o.z - z) - (o.r || 0)), r);
    const best = (list, d, spread, need) => { let q = null, w = -9; for (const u of list) { const k = min(...spread.map((v) => room(...at(u + v, d), need))) - abs(u) * .01; if (k > w) { w = k; q = u; } } return [q, w]; }, U = Array.from({ length: 25 }, (_, i) => i * .75 - 9);
    let mu = 0; if (metro) { mu = best(U, 3.6, [0], 2.4)[0]; const [x, z] = at(mu, 3.6); City.add('town', Shapes.metro, x, z, { a, r: 6, end: 260 }); City.block(x, z, 1.4, 1.4, 3); }
    if (sign) { const w = sign.wide - .12, u = best(U, -.6, [-w, -w * .5, 0, w * .5, w], .8)[0]; const [x, z] = at(u, -.6); City.add('town', sign, x, z, { a, r: 7, h: 5, end: 230 }); for (const v of [-w, w]) { const [px, pz] = at(u + v, -.6); City.block(px, pz, .08, .08, 4); }
      if (/bozori/.test(p.name)) for (const side of [-1, 1]) { const [q, k] = best(U.filter((v) => v * side > 2.6), 4.4, [-1.8, 0, 1.8], 2); if (k < .7) continue; const [sx, sz] = at(q, 4.4); City.add('town', Shapes.stall, sx, sz, { a: a, r: 4, end: 150, seed: Math.random() }); City.block(sx, sz, abs(nx) > .5 ? 1.2 : 2.3, abs(nx) > .5 ? 2.3 : 1.2, 1.2); } } }
  return api;
})();
