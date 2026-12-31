'use strict';
// Chevrolet Gentra 1.5 fizikasi. Kuzov: olti erkinlik darajali qattiq jism; har g'ildirak: osma, tik harakat, aylanish va sirpanish.
// O'qlar: X oldinga, Y tepaga, Z o'ngga. Birliklar: metr, kilogramm, sekund, nyuton.
const Physics = (() => {
  const { PI, sin, cos, tan, atan, abs, sign, min, max, sqrt, hypot } = Math;
  const clamp = (x, a, b) => (x < a ? a : x > b ? b : x), mix = (a, b, t) => a + (b - a) * t;
  const G = 9.81, STEP = 1 / 480;

  // Zavod ko'rsatkichlari: 1485 sm3, 107 o.k. 5800 aylanishda, 141 Nm 3800 aylanishda, GM 6T30 avtomat qutisi, 195/55 R15 shina
  const GENTRA = {
    mass: 1320, inertia: [470, 2150, 1960], cg: .54, front: 1.04, rear: 1.56, half: .735, radius: .298, // inersiya: yonga, buralish, bo'ylama
    size: [2.25, .86, 1.42], // yarim uzunlik, yarim en, balandlik
    spring: [23500, 20500], bump: [1500, 1350], rebound: [2700, 2300], bar: [12500, 5200], unsprung: 36, tyre: 205000, tyreDamp: 420, droop: .085, travel: .078, rollCentre: [.07, .11],
    grip: [.945, .895], peak: [.105, .135], relax: [.14, .34], wheelInertia: .95, // eng katta ishqalanish, u olinadigan sirpanish, cho'zilish masofasi
    torque: [[0, 0], [600, 78], [1000, 96], [1500, 112], [2000, 122], [2500, 130], [3000, 136], [3800, 141], [4500, 139.5], [5200, 135], [5800, 129.6], [6200, 119], [6500, 104], [6900, 40]],
    idle: 780, redline: 6400, engineInertia: .13, gears: [4.449, 2.908, 1.893, 1.446, 1, .742], reverse: 2.871, final: 4.11, loss: .87,
    brake: [1750, 800], hand: 1500, drag: .5 * 1.2 * .315 * 2.08, roll: .0125, lock: .62
  };
  const SURFACE = [ // yuzalar: ishqalanish, g'ildirashga qarshilik, notekislik (metr), to'lqin uzunligi
    { name: 'asfalt', grip: 1, roll: 1, rough: .0022, wave: 1.9 }, { name: 'plitka', grip: .93, roll: 1.4, rough: .0040, wave: .62 },
    { name: 'maysa', grip: .60, roll: 6.5, rough: .014, wave: 1.25 }, { name: 'tuproq', grip: .70, roll: 3.5, rough: .012, wave: 1.6 }
  ];

  const curve = (pts, x) => { let i = 1; while (i < pts.length - 1 && x > pts[i][0]) i++; const [a, p] = pts[i - 1], [b, q] = pts[i]; return p + (q - p) * clamp((x - a) / (b - a), 0, 1); };
  // Sirpanish oshgani sari kuch avval o'sadi, cho'qqidan keyin shina sirg'alib, kuch pasayadi
  const bite = (r) => { if (r < 1) return sin(1.8 * Math.atan(1.1918 * r)); const s = (r - 1) * (r - 1); return 1 - .235 * s / (s + 5); };
  const ENVELOPE = [-.82, -.42, 0, .42, .82]; // g'ildirak doirasining yerga tegishi mumkin bo'lgan nuqtalari

  class Car {
    constructor(world) {
      this.world = world; this.spec = GENTRA; // boshqa mashina tanlansa, spec almashtiriladi
      this.grip = 1; this.extra = 0; // extra: yo'lovchi va yuk, kg
      this.aid = { abs: true, esc: true, manual: false };
      this.input = { gas: 0, brake: 0, hand: 0, steer: 0 }; // steer: -1 chap, 1 o'ng
      this.wheels = [0, 1, 2, 3].map((i) => ({ front: i < 2, side: i % 2 ? 1 : -1, x: 0, z: 0, c: 0, cv: 0, spin: 0, angle: 0, steer: 0, load: 0, k: 0, a: 0, fx: 0, fy: 0, slip: 0, slide: 0, press: 1, surface: 0, touch: false, px: 0, py: 0, pz: 0, tilt: 0, thump: 0 }));
      this.place(0, 0, 0);
    }
    place(x, z, yaw, speed = 0) {
      const S = this.spec, g = this.world.ground(x, z);
      this.p = [x, g + S.cg, z]; this.q = [0, sin(-yaw / 2), 0, cos(-yaw / 2)]; this.v = [cos(yaw) * speed, 0, sin(yaw) * speed]; this.w = [0, 0, 0];
      this.gas = this.pedal = this.steer = this.hold = 0; this.rpm = S.idle; this.gear = 1; this.shift = null; this.dwell = 0; this.lockup = 0; this.cut = 0; this.load = 0; this.alive = true;
      this.sk = 0; this.pull = 0; this.power = 1; this.acc = [0, 0, 0]; this.air = 0; this.scrape = 0; this.esc = 0; this.abs = 0; this.time = 0; this.phase = 0;
      const L = S.front + S.rear;
      for (const w of this.wheels) {
        w.x = w.front ? S.front : -S.rear; w.z = w.side * S.half; w.stat = S.mass * G * (w.front ? S.rear : S.front) / L / 2; w.c = w.stat / S.spring[w.front ? 0 : 1]; w.c0 = w.c;
        w.hub = S.radius - (w.stat + S.unsprung * G) / S.tyre - S.cg - w.c; w.cv = w.k = w.a = w.fx = w.fy = w.slip = w.slide = w.thump = 0; w.press = 1; w.spin = speed / S.radius; w.load = w.stat;
      }
      this.frame();
    }
    frame() { // burilishdan kuzov o'qlari
      const [x, y, z, w] = this.q;
      this.F = [1 - 2 * (y * y + z * z), 2 * (x * y + z * w), 2 * (x * z - y * w)]; this.U = [2 * (x * y - z * w), 1 - 2 * (x * x + z * z), 2 * (y * z + x * w)]; this.R = [2 * (x * z + y * w), 2 * (y * z - x * w), 1 - 2 * (x * x + y * y)];
    }
    get speed() { return this.v[0] * this.F[0] + this.v[1] * this.F[1] + this.v[2] * this.F[2]; } // oldinga tezlik
    get yaw() { return Math.atan2(this.F[2], this.F[0]); }
    get drift() { const u = this.speed, s = this.v[0] * this.R[0] + this.v[1] * this.R[1] + this.v[2] * this.R[2]; return hypot(u, s) < 2 ? 0 : Math.atan2(s, abs(u)); } // kuzov qiyshiqligi

    // --- haydovchi: tugma va pedallar haqiqiy qo'l va oyoq tezligida harakat qiladi ---
    driver(dt) {
      const S = this.spec, I = this.input, u = this.speed, v = hypot(this.v[0], this.v[2]), L = S.front + S.rear;
      let gas = I.gas, brake = I.brake; const back = this.gear < 0;
      // gaz va tormoz o'rni: to'xtagan mashinada orqaga, orqaga ketayotganda gaz tormoz bo'ladi
      this.idle = abs(u) < .5 && I.brake > .05 ? (this.idle || 0) + dt : 0; // to'xtagach, tormoz yana yarim sekund bosib turilsa, orqaga yuradi
      if (I.brake > .05 && I.gas < .05 && u < .7 && !this.input.only) { if (!back && this.idle > .55) this.select(-1); if (this.gear < 0) { gas = I.brake * .75; brake = 0; } }
      else if (I.gas > .05 && back) { if (u > -.7) this.select(1); else { gas = 0; brake = I.gas; } }
      if (this.shift && this.shift.dir) gas = 0;
      const idle = I.gas < .02 && I.brake < .02 && v < .55; this.hold = clamp(this.hold + (idle ? 3 : -8) * dt, 0, 1); // to'xtaganda o'zi ushlab turadi
      this.gas += clamp(gas - this.gas, -9 * dt, 5.5 * dt); const push = I.free || I.hand > .5 || this.pedal < .40 ? 6.5 : 1.25; this.pedal += clamp(max(brake, this.hold * .35) - this.pedal, -9 * dt, push * dt); // tugma bilan: avval yumshoq, bosib turilsa to'liq
      // rul: katta tezlikda burchak shina ko'tara oladigan darajada cheklanadi, sirpanganda g'ildiraklar yo'nalishga qarab turadi
      const g = this.grip * SURFACE[this.wheels[0].surface].grip, side = u > 3 ? Math.atan2(this.v[0] * this.R[0] + this.v[2] * this.R[2] + this.spin() * S.front, u) : 0;
      const limit = min(S.lock, atan(L * 8.6 * g / max(v * v, 1)) + .105 * (S.turbo ? min(1, 25 / max(v, 1)) : 1)), assist = side * clamp((v - 4) / 6, 0, 1) * (I.free ? 0 : .82);
      const vs = this.v[0] * this.R[0] + this.v[2] * this.R[2], bend = v > 2 ? Math.atan2(-vs, abs(u)) : 0; // bend: kuzov yo'nalishi harakatdan qancha o'ngga qaragan
      const slideOn = this.skate && u > 0 && v > 6 && (abs(I.steer) > .3 && (I.gas > .1 || I.hand > .5) || this.sk > .1 && (abs(bend) > .12 || abs(I.steer) > .15)); this.sk = this.skate ? clamp(this.sk + (slideOn ? 2.6 : -2) * dt, 0, 1) : 0;
      const want = I.aim !== undefined ? clamp(I.aim, -S.lock, S.lock) : clamp(mix(I.steer * limit + clamp(assist, -.5, .5), -bend * .85, this.sk), -S.lock, S.lock), rate = mix(2.6, 1.5, clamp(v / 40, 0, 1)) * (abs(want) < abs(this.steer) ? 1.6 : 1), move = (want - this.steer) * (1 - Math.exp(-dt * 13));
      this.steer += clamp(move, -rate * dt, rate * dt);
    }
    spin() { return -this.w[1]; } // o'ngga burilish musbat
    select(to) { if (this.gear === to || this.shift) return; this.shift = { from: this.gear, to, t: 0, len: .32, dir: true }; }
    ratio(g) { return g < 0 ? -this.spec.reverse : this.spec.gears[g - 1]; }

    gearbox(dt, turbine) { // qachon almashtirish: gaz bosilishiga va aylanishga qarab
      this.dwell += dt; const S = this.spec;
      if (this.shift) { this.shift.t += dt; if (this.shift.t >= this.shift.len) { this.gear = this.shift.to; this.shift = null; this.dwell = 0; } return; }
      if (this.gear < 1 || S.ev) return;
      const free = this.wheels[0].slip > .25 || this.wheels[1].slip > .25, n = abs(turbine) * 30 / PI, g = this.gear, t = this.gas, up = 1750 + 4250 * t ** 1.4, at = (k) => n * S.gears[k - 1] / S.gears[g - 1];
      if (this.aid.manual) { if (n > 6350 && g < 6 && this.dwell > .3) this.shiftTo(g + 1); if (n < 900 && g > 1 && this.dwell > .3) this.shiftTo(g - 1); return; }
      if (g < 6 && n > up && this.dwell > .55 && !(free && n < 5600)) return this.shiftTo(g + 1);
      let low = g; const down = 1080 + 2700 * t ** 2.2; while (low > 1 && at(low) < down && at(low - 1) < 1750 + 4250 * t ** 1.4 - 350) low--;
      if (this.pedal > .55) while (low > 1 && at(low) < 1900 && at(low - 1) < 4200) low--;
      if (low < g && this.dwell > (t > .85 ? .25 : .5)) this.shiftTo(max(low, g - 2));
    }
    shiftTo(to) { if (this.shift || to < 1 || to > 6 || to === this.gear) return; this.shift = { from: this.gear, to, t: 0, len: to > this.gear ? .26 : .22 }; }

    step(dt) { // bir kadr: 1/480 sekundlik bo'laklarga bo'linadi
      if (this.p.every(isFinite) && this.v.every(isFinite)) this.good = [this.p[0], this.p[2], this.yaw]; else if (this.good) this.place(...this.good); // hisob buzilsa, oxirgi to'g'ri joyga qaytadi
      dt = min(dt, .05); this.driver(dt); this.rest = (this.rest || 0) + dt; const [ax, ay, az] = this.v; let n = 0;
      for (const w of this.wheels) { // yuza va ko'ndalang qiyalik kadrda bir marta
        w.surface = this.world.surface(w.px, w.pz); const e = .12; w.tilt = (this.world.ground(w.px + this.R[0] * e, w.pz + this.R[2] * e) - this.world.ground(w.px - this.R[0] * e, w.pz - this.R[2] * e)) / (2 * e); if (abs(w.tilt) > .25) w.tilt = 0; w.thump = 0;
      }
      this.scrape = 0;
      while (this.rest >= STEP) { this.rest -= STEP; this.sub(STEP); n++; }
      if (n) { const t = n * STEP, k = min(1, t * 14); for (let i = 0; i < 3; i++) this.acc[i] += ((this.v[i] - [ax, ay, az][i]) / t - this.acc[i]) * k; }
      this.time += dt;
    }

    sub(dt) {
      const S = this.spec, { p, v, w, F, U, R } = this, W = this.wheels, world = this.world, m = S.mass + this.extra, r = S.radius, I = this.input;
      const u = v[0] * F[0] + v[1] * F[1] + v[2] * F[2], fast = hypot(v[0], v[1], v[2]);
      let fx = -S.drag * fast * v[0], fy = -m * G - S.drag * fast * v[1], fz = -S.drag * fast * v[2], tx = 0, ty = 0, tz = 0;
      const push = (ax, ay, az, bx, by, bz) => { fx += ax; fy += ay; fz += az; tx += by * az - bz * ay; ty += bz * ax - bx * az; tz += bx * ay - by * ax; }; // kuch a, og'irlik markazidan b masofada

      // --- dvigatel va quti ---
      const sh = this.shift, blend = sh ? clamp(sh.t / sh.len, 0, 1) : 1, neutral = sh && sh.dir, ratio = (sh ? mix(this.ratio(sh.from), this.ratio(sh.to), blend * blend * (3 - 2 * blend)) : this.ratio(this.gear)) * S.final;
      const turbine = (W[0].spin + W[1].spin) / 2 * ratio, we = this.rpm * PI / 30; this.gearbox(dt, turbine);
      if (this.cut > 0) this.cut -= dt; else if (this.rpm > S.redline) this.cut = .07;
      let gas = this.gas * (this.cut > 0 ? 0 : 1) * (sh && !sh.dir ? 1 - .55 * sin(PI * blend) : 1);
      const skid = max(W[0].slip, W[1].slip); if (this.aid.esc && !this.skate && I.hand < .5 && skid > .16 && fast > 1.5) gas *= clamp(1 - (skid - .16) * 5, .15, 1); // shatakka tushsa, gaz kamayadi
      const top = curve(S.torque, this.rpm) * this.power, fric = 9 + this.rpm * .0046, idle = clamp((S.idle + 25 - this.rpm) * .45, 0, 60); // sovuq turishda aylanishni ushlab turadi
      const engine = this.alive ? top * gas - fric * (1 - gas) * clamp((this.rpm - 500) / 400, 0, 1) + idle * (1 - gas) : -fric; this.load = this.alive ? gas : 0;
      const sr = we > 1 ? turbine / we : 0, drive = neutral ? 0 : 1; let pump, out;
      const lockable = !sh && this.gear > 1 && sr > .84 && sr < 1.25 && abs(u) > 7; this.lockup = clamp(this.lockup + (lockable ? 3.5 : -7) * dt, 0, 1);
      if (sr <= 1) { const c = .00218 * (1 - max(sr, 0) ** 7) * (sr < 0 ? 1 : 1); pump = c * we * we; out = pump * (sr < .86 ? 1.95 - .95 * max(sr, 0) / .86 : 1); } else { pump = -.0011 * turbine * turbine * (1 - 1 / (sr * sr)); out = pump; } // gidrotransformator: joyidan qo'zg'alishda momentni ikki barobargacha oshiradi
      const clutch = clamp((we - turbine) * 5.5, -210, 210) * this.lockup; pump = (pump * (1 - this.lockup) + clutch) * drive; out = (out * (1 - this.lockup) + clutch) * drive;
      this.rpm = clamp((we + (engine - pump) / S.engineInertia * dt) * 30 / PI, 0, 7200); if (this.alive && this.rpm < 420) this.rpm = 420;
      const axle = out * ratio * S.loss / 2;
      const drive4 = [axle, axle, 0, 0];
      if (S.ev) { // elektr motor: kuch = min(eng katta tortish, quvvat / tezlik), eng katta tezlikda uziladi
        const E = S.ev, back = this.gear < 0, lim = back ? 12 : E.top, V = abs(u), F0 = this.alive && !neutral && !(S.turbo && !back) ? this.gas * this.power * min(E.force, E.power / max(V, 1)) * clamp((lim - V) / 1.5, 0, 1) : 0;
        const share = E.awd ? [.25, .25, .25, .25] : [.5, .5, 0, 0], regen = this.gas < .02 && this.pedal < .05 && V > 1.5 ? min(1, (V - 1.5) / 4) * .9 * m * r : 0; // gaz qo'yib yuborilsa, motor sekinlatadi
        for (let i = 0; i < 4; i++) { const q = W[i]; q.tc = clamp((q.tc === undefined ? 1 : q.tc) + (this.aid.esc && q.slip > .13 ? -14 : 5) * dt, .1, 1); drive4[i] = (back ? -1 : 1) * F0 * r * share[i] * q.tc - (i < 2 ? regen / 2 * sign(u) : 0); }
        this.rpm = 800 + min(1, V / E.top) * 5400; this.load = this.gas; this.lockup = 0;
      }

      // --- ESC: mashina ko'zda tutilganidan ko'p yoki kam burilsa, bitta g'ildirak tormozlanadi ---
      const yawing = -(w[0] * U[0] + w[1] * U[1] + w[2] * U[2]), L = S.front + S.rear; let escL = 0, escR = 0, escBack = 0;
      if (this.aid.esc && !this.skate && u > 6 && I.hand < .3) { const cap = 8.8 * this.grip / u, ref = clamp(u * tan(this.steer) / (L * (1 + u * u / 560)), -cap, cap), e = yawing - ref, over = e * sign(yawing); if (over > .14 && abs(yawing) > .1) { const b = min(1, (over - .14) * 4.5); if (yawing > 0) escL = b; else escR = b; } else if (over < -.16 && abs(ref) > .12) escBack = min(1, (-over - .16) * 2); }
      this.esc = max(escL, escR, escBack);

      // --- g'ildiraklar ---
      const ts = tan(this.steer + this.pull), inv = abs(ts) < 1e-4 ? 0 : ts / L; let ground = 0; this.phase += dt;
      for (let i = 0; i < 4; i++) {
        const q = W[i], f = q.front ? 0 : 1, y = q.hub + q.c, d = q.front ? (inv ? atan(L * inv / (1 - inv * q.side * S.half)) : 0) : 0; q.steer = d; // ichki g'ildirak ko'proq buriladi
        const bx = F[0] * q.x + U[0] * y + R[0] * q.z, by = F[1] * q.x + U[1] * y + R[1] * q.z, bz = F[2] * q.x + U[2] * y + R[2] * q.z, X = p[0] + bx, Y = p[1] + by, Z = p[2] + bz, cd = cos(d), sd = sin(d);
        const wx = F[0] * cd + R[0] * sd, wy = F[1] * cd + R[1] * sd, wz = F[2] * cd + R[2] * sd, hl = hypot(wx, wz) || 1, hx = wx / hl, hz = wz / hl;
        const vx = v[0] + w[1] * bz - w[2] * by, vy = v[1] + w[2] * bx - w[0] * bz, vz = v[2] + w[0] * by - w[1] * bx; // g'ildirak o'qining tezligi
        // g'ildirak doirasi yerga qayerda tegadi: bordyurga chiqish ham, qiyalik ham shundan
        const surf = SURFACE[q.surface]; let best = -1e9, at = 0; const H = q.H || (q.H = [0, 0, 0, 0, 0]);
        for (let k = 0; k < 5; k++) { const o = ENVELOPE[k]; H[k] = world.ground(X + hx * o * r, Z + hz * o * r) + r * sqrt(1 - o * o); if (H[k] > best) { best = H[k]; at = k; } }
        let o = ENVELOPE[at]; if (at > 0 && at < 4) { const a = H[at - 1], b = H[at + 1], c = a + b - 2 * best; if (c < -1e-6) { const s = clamp(.5 * (a - b) / c, -.5, .5); o += s * .41; best -= .25 * (a - b) * s; } }
        const along = X * hx + Z * hz; best += surf.rough * (sin(along * 6.2832 / surf.wave + i * 1.7) + .6 * sin(along * 6.2832 / surf.wave * 2.73 + i)) * min(1, fast / 3); // mayda notekislik
        const pen = best - Y < .28 ? best - Y : -1; q.touch = pen > 0; const c1 = sqrt(max(0, 1 - o * o)); let nx = -hx * o - (-hz) * 0, ny = c1, nz = -hz * o; { const a = -q.tilt; nx += R[0] * a; nz += R[2] * a; const l = hypot(nx, ny, nz); nx /= l; ny /= l; nz /= l; }
        const vn = (vx + U[0] * q.cv) * nx + (vy + U[1] * q.cv) * ny + (vz + U[2] * q.cv) * nz, N = q.touch ? max(0, S.tyre * pen - S.tyreDamp * vn) : 0;
        if (N > q.load * 1.6 + 1500) q.thump = max(q.thump, (N - q.load) / 9000); q.load += (N - q.load) * min(1, dt * 160);
        // tegish joyidagi yo'nalishlar
        let gx = wx - nx * (wx * nx + wy * ny + wz * nz), gy = wy - ny * (wx * nx + wy * ny + wz * nz), gz = wz - nz * (wx * nx + wy * ny + wz * nz); { const l = hypot(gx, gy, gz) || 1; gx /= l; gy /= l; gz /= l; }
        const sx = gy * nz - gz * ny, sy = gz * nx - gx * nz, sz = gx * ny - gy * nx; // o'ng tomon
        const cx = bx - nx * r, cy = by - ny * r, cz = bz - nz * r, ux = v[0] + w[1] * cz - w[2] * cy, uy = v[1] + w[2] * cx - w[0] * cz, uz = v[2] + w[0] * cy - w[1] * cx;
        const vl = ux * gx + uy * gy + uz * gz, vs = ux * sx + uy * sy + uz * sz, slideX = vl - q.spin * r; // bo'ylama va yon tezlik, sirpanish
        const slide = hypot(slideX, vs), roll = abs(vl) + slide / 1.5;
        q.k = (q.k - slideX * dt / S.relax[0]) / (1 + roll * dt / S.relax[0]); q.a = (q.a - vs * dt / S.relax[1]) / (1 + roll * dt / S.relax[1]);
        let Fl = 0, Fs = 0;
        if (N > 0) {
          const a = q.k / S.peak[0], b = q.a / S.peak[1], rho = hypot(a, b), mu = this.grip * surf.grip * max(.25, 1.03 - .055 * N / 3300), g = rho > 1e-6 ? bite(rho) / rho : 2.145; Fl = S.grip[0] * mu * N * g * a; Fs = S.grip[1] * mu * N * g * b;
          const slow = clamp(1 - abs(vl) / 3, 0, 1); if (slow) { Fl -= 1500 * slow * slideX; Fs -= 2600 * slow * vs; const lim = S.grip[0] * mu * N, l = hypot(Fl, Fs); if (l > lim && l > 0) { Fl *= lim / l; Fs *= lim / l; } } // to'xtash oldidan tebranishni so'ndiradi
          ground++;
        } else { q.k *= .98; q.a *= .98; }
        q.fx = Fl; q.fy = Fs; q.slide = N > 200 ? slide : 0; q.slip = N > 200 ? (q.spin * r - vl) / max(abs(vl), 2.2) : 0; q.px = X - nx * r; q.py = Y - ny * r; q.pz = Z - nz * r;
        // osma: prujina, amortizator, ko'ndalang turg'unlik tayoqchasi, chegara rezinalari
        const mate = W[i ^ 1], hit = q.c - (q.c0 + S.travel - .03), fs = max(0, S.spring[f] * q.c + (q.cv > 0 ? S.bump[f] : S.rebound[f]) * q.cv + S.bar[f] * (q.c - mate.c) + (hit > 0 ? (9e4 * hit + 2.6e6 * hit * hit) * (q.cv > 0 ? 1 : .30) : 0)); // chegara rezinasi energiyaning ko'pini yutadi
        const Gx = N * nx + Fl * gx + Fs * sx, Gy = N * ny + Fl * gy + Fs * sy, Gz = N * nz + Fl * gz + Fs * sz, gu = Gx * U[0] + Gy * U[1] + Gz * U[2];
        q.cv += (gu - fs - S.unsprung * G * U[1]) / S.unsprung * dt; q.c += q.cv * dt; const lo = q.c0 - S.droop, hi = q.c0 + S.travel + .02; if (q.c < lo) { q.c = lo; if (q.cv < 0) q.cv = 0; } else if (q.c > hi) { q.c = hi; if (q.cv > 0) q.cv = 0; }
        push(U[0] * fs, U[1] * fs, U[2] * fs, bx, by, bz); const rc = S.rollCentre[f]; push(Gx - U[0] * gu, Gy - U[1] * gu, Gz - U[2] * gu, cx + U[0] * rc, cy + U[1] * rc, cz + U[2] * rc);
        // aylanish: dvigatel aylantiradi, tormoz va shina to'xtatadi
        let stop = S.brake[f] * (f ? min(this.pedal, .35 + .3 * (this.pedal - .35)) : this.pedal);
        const real = (q.spin * r - vl) / max(abs(vl), 1.4) * sign(vl || 1); // ABS: g'ildirak qulflana boshlasa, bosim tushadi
        if (this.aid.abs && this.pedal > .1 && fast > 1.8 && real < -.155) { q.press = max(.08, q.press - 26 * dt); this.abs = 1; } else q.press = min(1, q.press + 9 * dt); stop *= q.press;
        const aid = q.front ? (q.side < 0 ? escL : escR) * 1300 : (q.side < 0 ? (yawing < 0 || this.steer < 0 ? escBack : 0) : (yawing > 0 || this.steer > 0 ? escBack : 0)) * 420; stop += real > -.2 ? aid : 0;
        if (!q.front) stop += S.hand * I.hand; stop += S.roll * surf.roll * N * r;
        const J = S.wheelInertia, spun = q.spin + (drive4[i] - Fl * r) / J * dt, brake = stop / J * dt; q.spin = abs(spun) <= brake ? 0 : spun - sign(spun) * brake; q.angle += q.spin * dt;
      }
      if (this.abs) this.abs = max(0, this.abs - 6 * dt); this.air = ground ? 0 : this.air + dt;
      if (this.air > .05) { const J = S.inertia, tilt = [U[2], 0, -U[0]], k = m / S.mass, damp = (a, j) => -(w[0] * a[0] + w[1] * a[1] + w[2] * a[2]) * 2.5 * j * k, a = damp(F, J[0]), b = damp(R, J[2]); for (let i = 0; i < 3; i++) { const e = F[i] * a + R[i] * b + (U[1] > .2 ? tilt[i] * 9500 * k : 0); if (i === 0) tx += e; else if (i === 1) ty += e; else tz += e; } } // havoda aylanib ketmasin

      // --- kuzov yerga yoki tomiga tegsa ---
      if (U[1] < .8 || this.air > .05 || p[1] - world.ground(p[0], p[2]) < .44) for (const [a0, b0, c0] of SHELL) {
        const a = a0 * S.size[0] / 2.25, b = b0 > 0 ? b0 * (S.size[2] - S.cg) / .88 : b0, c = c0 * S.size[1] / .86;
        const bx = F[0] * a + U[0] * b + R[0] * c, by = F[1] * a + U[1] * b + R[1] * c, bz = F[2] * a + U[2] * b + R[2] * c, deep = world.ground(p[0] + bx, p[2] + bz) - (p[1] + by); if (deep <= 0) continue;
        const vx = v[0] + w[1] * bz - w[2] * by, vy = v[1] + w[2] * bx - w[0] * bz, vz = v[2] + w[0] * by - w[1] * bx, N = max(0, 1.6e5 * min(deep, .2) * (vy < 0 ? 1 : .22) - 7000 * vy), s = hypot(vx, vz), k = .55 * N / max(s, .4); push(-vx * k, N, -vz * k, bx, by, bz); this.scrape = max(this.scrape, min(1, s * N / 6e4));
      }

      // --- turbo (o'yin rejimi): har mashinaning 100 gacha vaqti va eng katta tezligi spec.turbo da ---
      const T = S.turbo;
      if (T && !this.skate && ground >= 2 && I.hand < .5 && this.gear > 0) {
        let d = 0; if (I.gas > .05 && I.brake < .05) d = min(((u < 100 / 3.6 ? 100 / 3.6 / T.to100 : T.after) + S.drag * u * u / m) * I.gas * dt, max(0, T.top / 3.6 - u)); else if (I.brake > .05 && u > 2) d = -min(T.stop * I.brake * dt, u - 2);
        if (d || (I.gas > .05 && u > 40)) { for (let i = 0; i < 3; i++) v[i] += F[i] * d; for (const q of W) { q.spin = (u + d) / r; q.k = 0; } }
        if (u > 25 && v[1] > 0) v[1] *= .9; // katta tezlikda yerdan uzilmasin
      }

      // --- drift maydoni: rul burchakni, gaz tezlikni ushlaydi; kuzov harakat yo'nalishiga qiya holda silliq aylanadi ---
      const flat = hypot(v[0], v[2]); if (this.sk > 0 && ground >= 3 && flat > 3) {
        const c = this.sk, dx = v[0] / flat, dz = v[2] / flat, bend = Math.atan2(-(v[0] * R[0] + v[2] * R[2]), v[0] * F[0] + v[2] * F[2]), side = I.steer * 7 * min(1, flat / 9), ahead = I.brake > .1 ? -6 * I.brake : I.gas > .1 ? clamp((15 - flat) * 1.2, -3, 4) : -1.6;
        const ex = ahead * dx - side * dz - fx / m, ez = ahead * dz + side * dx - fz / m; fx += ex * m * c; fz += ez * m * c;
        const aim = side / flat + 3 * (clamp(I.steer * .78 * (1 + .2 * I.hand), -.95, .95) - bend), J1 = S.inertia[1] * m / S.mass, more = (-(aim - yawing) * 9 * J1 - (tx * U[0] + ty * U[1] + tz * U[2])) * c; tx += U[0] * more; ty += U[1] * more; tz += U[2] * more;
      }

      // --- harakat tenglamalari ---
      v[0] += fx / m * dt; v[1] += fy / m * dt; v[2] += fz / m * dt; const J = S.inertia, k = m / S.mass, wx = w[0] * F[0] + w[1] * F[1] + w[2] * F[2], wy = w[0] * U[0] + w[1] * U[1] + w[2] * U[2], wz = w[0] * R[0] + w[1] * R[1] + w[2] * R[2];
      const ax = wx + ((tx * F[0] + ty * F[1] + tz * F[2]) / k - (J[2] - J[1]) * wy * wz) / J[0] * dt, ay = wy + ((tx * U[0] + ty * U[1] + tz * U[2]) / k - (J[0] - J[2]) * wz * wx) / J[1] * dt, az = wz + ((tx * R[0] + ty * R[1] + tz * R[2]) / k - (J[1] - J[0]) * wx * wy) / J[2] * dt;
      for (let i = 0; i < 3; i++) { w[i] = F[i] * ax + U[i] * ay + R[i] * az; p[i] += v[i] * dt; }
      const Q = this.q, [a, b, c, e] = Q, h = dt / 2; Q[0] += h * (w[0] * e + w[1] * c - w[2] * b); Q[1] += h * (w[1] * e + w[2] * a - w[0] * c); Q[2] += h * (w[2] * e + w[0] * b - w[1] * a); Q[3] += h * (-w[0] * a - w[1] * b - w[2] * c); const l = hypot(Q[0], Q[1], Q[2], Q[3]); for (let i = 0; i < 4; i++) Q[i] /= l;
      this.frame();
    }

    // zarba: (j) impuls, (at) dunyodagi nuqta
    impulse(jx, jy, jz, x, y, z) {
      const { v, w, p, F, U, R } = this, S = this.spec, m = S.mass + this.extra, k = m / S.mass, bx = x - p[0], by = y - p[1], bz = z - p[2], tx = by * jz - bz * jy, ty = bz * jx - bx * jz, tz = bx * jy - by * jx, J = S.inertia;
      v[0] += jx / m; v[1] += jy / m; v[2] += jz / m; const a = (tx * F[0] + ty * F[1] + tz * F[2]) / J[0] / k, b = (tx * U[0] + ty * U[1] + tz * U[2]) / J[1] / k, c = (tx * R[0] + ty * R[1] + tz * R[2]) / J[2] / k;
      for (let i = 0; i < 3; i++) w[i] += F[i] * a + U[i] * b + R[i] * c;
    }
    // nuqtaning tezligi va shu yo'nalishda "yengilligi": to'qnashuv hisobi uchun
    at(x, y, z) { const { v, w, p } = this, bx = x - p[0], by = y - p[1], bz = z - p[2]; return [v[0] + w[1] * bz - w[2] * by, v[1] + w[2] * bx - w[0] * bz, v[2] + w[0] * by - w[1] * bx]; }
    ease(nx, ny, nz, x, y, z) {
      const { p, F, U, R } = this, S = this.spec, m = S.mass + this.extra, k = m / S.mass, bx = x - p[0], by = y - p[1], bz = z - p[2], tx = by * nz - bz * ny, ty = bz * nx - bx * nz, tz = bx * ny - by * nx, J = S.inertia;
      return 1 / m + (tx * F[0] + ty * F[1] + tz * F[2]) ** 2 / J[0] / k + (tx * U[0] + ty * U[1] + tz * U[2]) ** 2 / J[1] / k + (tx * R[0] + ty * R[1] + tz * R[2]) ** 2 / J[2] / k;
    }
  }
  // kuzovning yerga tegishi mumkin bo'lgan nuqtalari (og'irlik markaziga nisbatan)
  const SHELL = [[2.05, -.36, .7], [2.05, -.36, -.7], [-2.15, -.34, .7], [-2.15, -.34, -.7], [0, -.37, .72], [0, -.37, -.72], [.45, .86, .52], [.45, .86, -.52], [-.95, .86, .52], [-.95, .86, -.52], [1.9, .2, .78], [1.9, .2, -.78], [-2.1, .42, .78], [-2.1, .42, -.78]];
  return { Car, GENTRA, SURFACE, curve, bite };
})();
