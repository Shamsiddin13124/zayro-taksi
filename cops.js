'use strict';
// "Bodring" (DPS) postlari va zaryad tugaganda chiqadigan oyna.
(() => {
  const { PI, cos, sin, hypot, floor, tan } = Math, $ = (id) => document.getElementById(id), POST_LIMIT = 70;
  const posts = City.segments.filter((s) => s.wide && s.len > 78).filter((_, i) => i % 4 !== 1).map((s) => {
    const u = s.from + s.len * .36, side = s.id % 2 ? -1 : 1, ax = s.axis === 'x', off = s.half + 1.0, car = s.half + 3.1;
    return { s, u, x: ax ? u : s.c + side * off, z: ax ? s.c + side * off : u, cx: ax ? u + 4.5 : s.c + side * car, cz: ax ? s.c + side * car : u + 4.5, yaw: ax ? 0 : PI / 2, face: ax ? -side * PI / 2 : side > 0 ? PI : 0, man: null, wait: 0 };
  });
  for (const p of posts) { // inspektor yashil nimchada, yonida patrul mashina
    p.man = Life.newMan({ stand: true, wave: false, x: p.x, z: p.z, y: City.ground(p.x, p.z), style: 0, k: 1.04, col: [.10, .50, .03], look: p.face, yaw: p.face });
    City.block(p.cx, p.cz, p.s.axis === 'x' ? 2.3 : 1, p.s.axis === 'x' ? 1 : 2.3, 1.6);
  }
  const near = (p, x, z, d) => hypot(p.x - x, p.z - z) < d;
  const cars = Extra.cars, scene = Extra.scene, step = Extra.step;
  Extra.cars = (list) => {
    const out = cars(list); if (Extra.road || !window.Game) return out; const x = Game.car.p[0], z = Game.car.p[2];
    return out.concat(posts.filter((p) => near(p, x, z, 220)).map((p) => ({ id: 2, kind: 0, x: p.cx, z: p.cz, m: T3.heading(p.cx, City.ground(p.cx, p.cz), p.cz, p.yaw), col: [1, 1, 1], spin: 0, steer: 0, brake: 0, turn: 0, lit: 0 })));
  };
  Extra.scene = (car, T) => {
    const out = scene(car, T); if (Extra.road) return out;
    for (const p of posts) if (near(p, car.p[0], car.p[2], 130)) { const y = City.ground(p.cx, p.cz); out.push({ s: 'siren', m: T3.heading(p.cx, y + 1.55, p.cz, p.yaw), glow: [p.cx, y + 1.7, p.cz], col: floor(T * 4) % 2 ? [1, .05, .05] : [.05, .2, 1] }); }
    return out;
  };
  Extra.step = (car, dt) => {
    const out = step(car, dt); if (Extra.road) return out;
    const x = car.p[0], z = car.p[2], kmh = hypot(car.v[0], car.v[2]) * 3.6;
    for (const p of posts) {
      p.wait -= dt; const close = near(p, x, z, 45); p.man.wave = close && kmh > 45; p.man.look = close ? Math.atan2(z - p.z, x - p.x) : p.face; p.man.gone = false;
      if (kmh > POST_LIMIT && p.wait <= 0 && near(p, x, z, p.s.half + 6)) { p.wait = 20; Extra.alarm(); }
    }
    return out;
  };

  // --- yozuv: inspektor va patrul ustida "Bodring" ---
  const tags = [0, 1, 2, 3].map(() => { const e = document.createElement('b'); e.className = 'bodring'; e.textContent = 'Bodring'; e.hidden = true; document.body.appendChild(e); return e; });
  const label = () => {
    requestAnimationFrame(label); const on = window.Game && Game.phase === 'play' && !Extra.road && $('menu').hidden; let n = 0;
    if (on) {
      const c = Game.cam, V = T3.mul(T3.lens(c.fov, innerWidth / innerHeight, .3, 2600), T3.lookAt(c.eye, c.to, c.up)), list = posts.map((p) => [p.x, City.ground(p.x, p.z) + 2.2, p.z]);
      if (Extra.cop) list.push([Extra.cop.x, City.ground(Extra.cop.x, Extra.cop.z) + 2.1, Extra.cop.z]);
      for (const q of list.sort((a, b) => hypot(a[0] - c.eye[0], a[2] - c.eye[2]) - hypot(b[0] - c.eye[0], b[2] - c.eye[2]))) {
        if (n >= tags.length || hypot(q[0] - c.eye[0], q[2] - c.eye[2]) > 80) break; const w = V[3] * q[0] + V[7] * q[1] + V[11] * q[2] + V[15]; if (w < 1) continue;
        const sx = (V[0] * q[0] + V[4] * q[1] + V[8] * q[2] + V[12]) / w, sy = (V[1] * q[0] + V[5] * q[1] + V[9] * q[2] + V[13]) / w; if (Math.abs(sx) > 1 || Math.abs(sy) > 1) continue;
        const e = tags[n++]; e.hidden = false; e.style.transform = `translate(${(sx + 1) / 2 * innerWidth}px, ${(1 - sy) / 2 * innerHeight}px) translate(-50%, -100%)`;
      }
    }
    for (; n < tags.length; n++) tags[n].hidden = true;
  };
  label();

  // --- zaryad tugadi ---
  const box = document.createElement('section'); box.id = 'empty'; box.hidden = true; box.setAttribute('role', 'dialog'); let later = false;
  box.innerHTML = '<h2></h2><button type="button" class="main" id="e-tow"></button><button type="button" id="e-full"></button><button type="button" id="e-later">Keyinroq</button>'; document.body.appendChild(box);
  let wait = 0, seenAt = 0;
  setInterval(() => {
    if (!window.Game || Game.phase !== 'play' || Extra.road || Rescue.on) { box.hidden = true; return; }
    if (Extra.tank() > 0) { later = false; box.hidden = true; return; }
    const c = Game.car, ev = !!c.spec.ev; if (later || Extra.charging || Job.busy || hypot(c.v[0], c.v[2]) > 1) return; if (box.hidden) wait = 5; const now = performance.now(); if (!Phone.open && $('menu').hidden) wait -= Math.min(.6, (now - seenAt) / 1000); seenAt = now; if (wait <= 0) { box.hidden = true; Rescue.start(); return; }
    box.querySelector('h2').textContent = (ev ? 'Zaryad' : 'Benzin') + ' tugadi!'; $('e-full').textContent = 'Shu yerda 100%: 200 000 so\'m'; $('e-full').disabled = Job.save.money < 200000;
    $('e-tow').textContent = "Evakuator, 100%: 500 000 so'm (" + Math.ceil(wait) + ' s)'; box.hidden = false;
  }, 300);
  $('e-full').addEventListener('click', () => { if (!Extra.pay(200000)) return; Extra.fill(1); Extra.keep(); Sound.play('done'); box.hidden = true; Hud.note('100% to\'ldirildi: 200 000 so\'m', false, 3); });
  $('e-tow').addEventListener('click', () => { box.hidden = true; Rescue.start(); });
  $('e-later').addEventListener('click', () => { later = true; box.hidden = true; });
})();
