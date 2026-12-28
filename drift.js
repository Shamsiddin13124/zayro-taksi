'use strict';
// Drift maydoni (shahardan tashqarida), balon yorilishi, migalka va serena, telefonni yonboshiga ushlash ko'rsatmasi.
const Drift = (() => {
  const { hypot, max, min, floor, random } = Math, $ = (id) => document.getElementById(id), clamp = (x, a, b) => max(a, min(b, x));
  const A = City.ARENA, EDGE = 60, SIDE = .025, TYRE = 500000;
  let on = false, heat = 0, score = 0, warnT = 0, dismissed = false, signal = false;
  const flats = () => Extra.shop.flat || (Extra.shop.flat = {});
  const flatNow = () => !!flats()[Extra.id];
  const signalOn = () => signal && !!Extra.upOf(Extra.id).siren;
  const toggleSignal = () => { const u = Extra.upOf(Extra.id); if (!u.light) { Hud.note("Avval tyuningdan migalka o'rnating", true, 2.5); return; } signal = !signal; Hud.note(signal ? (u.siren ? 'Migalka va serena yoqildi' : 'Migalka yoqildi') : "Migalka o'chirildi", false, 1.6); Sound.play('tap'); };

  // --- drift maydoni: shahar tashqarisidagi 800 x 800 m to'siqsiz asfalt (City.ARENA), orqa g'ildiraklar sirpansa ball beriladi ---
  const start = () => {
    if (Game.phase === 'ready') Game.begin('free');
    if (Game.phase !== 'play') return;
    Job.mode('free'); on = true; heat = 0; score = 0; Phone.cancel(); Game.car.place(A.x, A.z + 60, 0); Game.cam.yaw = 0; $('map').style.visibility = 'hidden';
    Hud.show('talk', false); $('race').hidden = false; Hud.note('Drift maydoni: tezlik oling, keyin gazni bosib rulni burang', false, 4);
  };
  const stop = () => { if (!on) return; on = false; $('race').hidden = true; };
  const burst = (car) => { // balon yorildi: mashina o'sha tomonga tortadi, ta'mirlash narxi 500 000
    const rear = [car.wheels[2], car.wheels[3]], w = rear[0].slide >= rear[1].slide ? rear[0] : rear[1];
    flats()[Extra.id] = { side: w.side }; heat = 0; Extra.keep(); Sound.play('hiss'); Sound.play('bad', .6); Hud.flash(); Hud.note("Balon yorildi! Almashtirish: 500 000 so'm", true, 4.5);
  };
  const zone = (car, dt) => {
    const x0 = A.x - A.hx - EDGE, x1 = A.x + A.hx + EDGE, z0 = A.z - A.hz - EDGE, z1 = A.z + A.hz + EDGE, x = car.p[0], z = car.p[2];
    if (x < x0 || x > x1 || z < z0 || z > z1) { car.p[0] = clamp(x, x0, x1); car.p[2] = clamp(z, z0, z1); car.v[0] *= .3; car.v[2] *= .3; if ((warnT -= dt) <= 0) { warnT = 2; Hud.note('Zona chegarasi: qaytib keling', true, 1.4); } }
    const rear = [car.wheels[2], car.wheels[3]], sl = (rear[0].touch ? rear[0].slide : 0) + (rear[1].touch ? rear[1].slide : 0), slide = sl / 2, kmh = hypot(car.v[0], car.v[2]) * 3.6;
    if (slide > 3.5 && kmh > 15) { heat += dt; score += slide * dt; } else heat = max(0, heat - dt * .5);
    if (!flatNow() && heat > 25 && random() < dt * .12 * (heat - 25)) burst(car);
    $('race').textContent = 'Drift: ' + floor(score) + ' ball' + (flatNow() ? ' · balon yorilgan' : ' · balon qizishi ' + min(100, floor(heat * 4)) + '%');
  };
  const step0 = Extra.step;
  Extra.step = (car, dt) => { // har kadrda: balon ta'siri (tortish va ushlash) va drift zonasi
    const f = flats()[Extra.id];
    car.pull = f ? f.side * SIDE : 0; car.skate = on; car.grip = (on ? .85 : 1) * (f ? .86 : 1) * (Life.grip || 1);
    if (on) { zone(car, dt); return false; }
    return step0(car, dt);
  };
  const scene0 = Extra.scene;
  Extra.scene = (car, T) => { // tomdagi migalka
    const out = scene0(car, T), u = Extra.upOf(Extra.id);
    if (u.light && window.Game && Game.view && Game.view.shell) { // tom ustidagi chiroq paneli: TAKSI belgisi ustiga, mashina matritsasi bo'yicha
      const SC = .942, sg = Game.view.car.sign, m = T3.mul(Game.view.shell, T3.place(sg[0] * SC, (sg[1] + .13) * SC, 0, SC)), on2 = signal && (floor(T * 6) % 2);
      out.push({ s: 'siren', m, glow: signal ? [m[12], m[13] + .05, m[14]] : null, col: signal ? (on2 ? [1, .05, .05] : [.05, .25, 1]) : [.12, .12, .13] });
    }
    return out;
  };
  // Extra.goCity va goRoad drift maydonidan chiqaradi
  const gc = Extra.goCity, gr = Extra.goRoad;
  Extra.goCity = () => { stop(); gc(); };
  Extra.goRoad = (...a) => { stop(); return gr(...a); };
  // Evakuator: mashinani shoxobchaga tushirgach, DAF LF avtovoz oldinda 3 s turadi va yo'l bo'ylab jo'nab ketadi
  const evac0 = Extra.evac, scene1 = Extra.scene; let tow = null;
  Extra.evac = (car) => { const s = evac0(car); tow = { x: s.x + 11, z: s.z, t0: null }; return s; };
  Extra.scene = (car, T) => { const L = scene1(car, T); if (tow) { if (tow.t0 === null) tow.t0 = T; const t = T - tow.t0, k = max(0, t - 3); if (t > 9) tow = null; else L.push({ s: 'tow', shape: Shapes.tow, m: T3.heading(tow.x + 1.6 * k * k, 0, tow.z, 0) }); } return L; };
  const repair = () => { delete flats()[Extra.id]; Extra.keep(); };

  // --- ulanishlar va ko'rsatma ---
  $('go-drift').addEventListener('click', start);
  $('b-signal').addEventListener('click', toggleSignal);
  const turn = () => { const el = $('turnphone'); if (!el) return; if (innerHeight <= innerWidth) dismissed = false; el.hidden = !(Game.phase === 'play' && innerHeight > innerWidth && !dismissed); };
  $('turnphone').addEventListener('click', () => { dismissed = true; $('turnphone').hidden = true; });
  setInterval(() => { if (!window.Game) return; turn(); $('b-signal').hidden = !(Game.phase === 'play' && Extra.upOf(Extra.id).light); }, 300);
  addEventListener('resize', turn);
  Extra.toggleSignal = toggleSignal; Extra.signalOn = signalOn;
  return { start, stop, home: [A.x, A.z + 60], inside: (x, z) => [clamp(x || A.x, A.x - A.hx + 10, A.x + A.hx - 10), clamp(z || A.z, A.z - A.hz + 10, A.z + A.hz - 10)], get on() { return on; }, flatNow, repair, signalOn, toggleSignal, burst: (car) => burst(car || Game.car) };
})();
window.Drift = Drift;
