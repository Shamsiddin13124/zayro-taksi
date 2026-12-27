'use strict';
// Mashina ovozi, jonli hisoblanadi: to'rt silindrning chaqnashi, chiqarish quvuri rezonansi, havo so'rish, klapanlar, shina va shamol.
// Bitta fayl ikki joyda ishlaydi: audio oqimida (AudioWorklet) va u bo'lmasa, oddiy sahifada.
class CarVoice {
  constructor(rate) {
    this.sr = rate; this.phase = 0; this.seed = 1234567; this.p = { rpm: 0, load: 0, speed: 0, slide: 0, grass: 0, wet: 0, whine: 0, run: 0, ev: 0 }; this.hum = [0, 0, 0]; this.s = { ...this.p };
    this.fast = new Float64Array(4); this.slow = new Float64Array(4); this.hiss = new Float64Array(4); this.gain = [1, .93, 1.05, .97]; this.at = [0, .2532, .4982, .7520]; this.vary = [1, 1, 1, 1];
    this.pipe = new Float64Array(4096); this.pi = 0; this.lp = new Float64Array(24); this.res = []; this.tick = 0; this.t = 0; this.wob = [0, 0, 0, 0]; this.sq = [0, 0, 0]; this.pop = 0; this.tone = [0, 0];
    this.modes = [[92, 2.0, .40], [178, 2.6, .46], [330, 2.8, .34], [640, 2.4, .20], [1240, 1.8, .13]].map(([f, q, g]) => ({ ...this.band(f, q), g, a: 0, b: 0 })); // kuzov va quvur rezonanslari
    this.intake = [[310, 3.2, .6], [590, 3.4, .42], [980, 3, .22]].map(([f, q, g]) => ({ ...this.band(f, q), g, a: 0, b: 0 })); this.noiseBand = { ...this.band(1700, .9), a: 0, b: 0 }; this.valve = { ...this.band(3600, 1.6), a: 0, b: 0 };
    this.sing = [[1, 26, 1], [2.02, 22, .42], [3.05, 18, .20]].map(([m, q, g]) => ({ m, q, g, a: 0, b: 0, a2: 0, b2: 0 })); this.wind1 = { ...this.band(520, .7), a: 0, b: 0 }; this.wind2 = { ...this.band(1500, .8), a: 0, b: 0 }; this.road1 = { ...this.band(150, .8), a: 0, b: 0 }; this.road2 = { ...this.band(760, .7), a: 0, b: 0 };
  }
  noise() { let s = this.seed; s ^= s << 13; s ^= s >>> 17; s ^= s << 5; this.seed = s; return s / 2147483648; }
  band(f, q) { const g = Math.tan(Math.PI * Math.min(f, this.sr * .45) / this.sr), k = 1 / q, a1 = 1 / (1 + g * (g + k)); return { a1, a2: g * a1, k }; } // holat o'zgaruvchili polosali filtr
  pass(r, x) { const v3 = x - r.b, v1 = r.a1 * r.a + r.a2 * v3, v2 = r.b + r.a2 / r.a1 * v1; r.a = 2 * v1 - r.a; r.b = 2 * v2 - r.b; return v1 * r.k; }
  render(L, R, n) {
    const { sr, p, s, fast, slow, hiss, pipe, lp } = this, k = 1 - Math.exp(-1 / (.018 * sr)), k2 = 1 - Math.exp(-1 / (.045 * sr)), dt = 1 / sr;
    const cyc0 = Math.max(s.rpm, 60) / 120, dSlow = Math.exp(-dt / Math.min(.0085, .046 / cyc0)), dFast = Math.exp(-dt / Math.min(.0011, .0065 / cyc0)), dHiss = Math.exp(-dt / .0026), cut = 1 - Math.exp(-2 * Math.PI * (420 + 2300 * s.load + s.rpm * .16) / sr), cut2 = 1 - Math.exp(-2 * Math.PI * (900 + 3400 * s.load + s.rpm * .30) / sr), hp = 1 - Math.exp(-2 * Math.PI * 26 / sr);
    const d1 = Math.min(4000, Math.round(.0062 * sr)), d2 = Math.round(.0024 * sr), lpp = 1 - Math.exp(-2 * Math.PI * 1100 / sr);
    const f0 = 560 + Math.min(420, s.slide * 38), wob = this.wob; for (const q of this.sing) Object.assign(q, this.band(f0 * q.m * (1 + .035 * wob[0]), q.q)); Object.assign(this.road2, this.band(420 + s.speed * 22, .7)); Object.assign(this.wind1, this.band(360 + s.speed * 9, .7));
    for (let i = 0; i < n; i++) {
      s.rpm += (p.rpm - s.rpm) * k; s.load += (p.load - s.load) * k; s.speed += (p.speed - s.speed) * k2; s.slide += (p.slide - s.slide) * (p.slide > s.slide ? k : k2); s.grass += (p.grass - s.grass) * k2; s.wet += (p.wet - s.wet) * k2; s.whine += (p.whine - s.whine) * k2; s.run += (p.run - s.run) * k2;
      const w = this.noise(), old = this.phase; this.phase += s.rpm / 120 * dt; if (this.phase >= 1) this.phase -= 1; let x = 0, h = 0; // 1 = ikki aylanish
      for (let c = 0; c < 4; c++) {
        const a = this.at[c]; if (this.phase >= old ? old < a && this.phase >= a || a === 0 && old === 0 : a > old || a <= this.phase) { const rough = .16 * Math.exp(-s.rpm / 1500) + .035, v = this.vary[c] = 1 + rough * (this.noise() + this.noise()) * .8, e = (.30 + .70 * s.load) * v * this.gain[c]; fast[c] += e; slow[c] += e; hiss[c] += e * (.35 + .65 * s.load); if (s.load < .06 && s.rpm > 3300 && this.noise() > .93) this.pop = .8 + .6 * this.noise(); } // gaz qo'yib yuborilganda quvurda otilish
        fast[c] *= dFast; slow[c] *= dSlow; hiss[c] *= dHiss; x += slow[c] - fast[c]; h += hiss[c];
      }
      if (this.pop > .001) { x += this.pop * w * .5; this.pop *= dHiss; }
      lp[0] += (x - lp[0]) * hp; x -= lp[0]; const r1 = pipe[(this.pi - d1) & 4095], r2 = pipe[(this.pi - d2) & 4095]; lp[1] += (r1 - lp[1]) * lpp; let y = x - .46 * lp[1] + .22 * r2; pipe[this.pi] = y; this.pi = (this.pi + 1) & 4095; // quvurdan qaytgan to'lqin
      lp[2] += (y - lp[2]) * cut; lp[3] += (lp[2] - lp[3]) * cut2; let e = lp[3] * .85; for (const m of this.modes) e += this.pass(m, y) * m.g * 1.5; const roar = x * (.35 + .65 * s.load) + w * h * .25; let air = 0; for (const m of this.intake) air += this.pass(m, roar) * m.g; e += air * (.22 + 1.5 * s.load);
      e += this.pass(this.noiseBand, w * h) * (.10 + .26 * s.load); this.tick += s.rpm / 120 * 8 * dt; if (this.tick >= 1) { this.tick -= 1; lp[4] = .8 + .4 * this.noise(); } lp[4] *= Math.exp(-dt / .0012); e += this.pass(this.valve, w * lp[4]) * .05 * Math.min(1, s.rpm / 700); // klapanlar chirsillashi
      this.tone[0] += (s.rpm / 60 * 7.3 + 20) * dt; this.tone[1] += s.speed * 38 * dt; e += Math.sin(6.2832 * this.tone[0]) * .006 * Math.min(1, s.rpm / 3000) + Math.sin(6.2832 * this.tone[1]) * .030 * s.whine * Math.min(1, s.speed / 5); // generator va quti ingillashi
      const drive = (.50 + .36 * s.load + .26 * Math.min(1, s.rpm / 6000)) * s.run; e = Math.tanh(e * drive * 1.45) * .8;
      s.ev += (p.ev - s.ev) * k2; if (s.ev > .001) { // elektromotor: silindr ovozi o'rniga tezlik bilan ko'tariladigan mayin guvillash
        const H = this.hum, base = 70 + s.speed * 26; H[0] = (H[0] + base * dt) % 1; H[1] = (H[1] + base * 3.02 * dt) % 1; H[2] = (H[2] + (900 + s.speed * 55) * dt) % 1;
        const m = (Math.sin(6.2832 * H[0]) * .055 + Math.sin(6.2832 * H[1]) * .022 + Math.sin(6.2832 * H[2]) * .008 * (.3 + s.load)) * (.22 + .9 * s.load + .35 * Math.min(1, s.speed / 40)) * Math.min(1, .12 + s.speed / 5 + s.load) * s.run;
        e = e * (1 - s.ev) + m * s.ev; }
      // shina, yo'l, shamol
      this.t += dt; if ((i & 63) === 0) for (let c = 0; c < 4; c++) wob[c] += (this.noise() - wob[c]) * .12; const v = s.speed, w2 = this.noise(), sl = Math.min(1, Math.max(0, s.slide - 1.6) / 6.5), dry = (1 - s.grass) * (1 - .82 * s.wet); let q = 0;
      if (sl > .002) { this.sq[0] += f0 * (1 + .05 * wob[1] + .035 * w2) * dt; const saw = 2 * (this.sq[0] % 1) - 1, ex = (w2 * .9 + saw * .55) * (.72 + .28 * wob[2]); for (const m of this.sing) q += this.pass(m, ex) * m.g * 3.1; q *= sl ** .8 * dry * .60; q += (w2 * .20 + lp[8]) * sl * (.25 + .6 * s.grass); } lp[8] += (w2 - lp[8]) * .25;
      const roll = Math.min(1, v / 34), road = (this.pass(this.road1, w2) * 1.5 * roll + this.pass(this.road2, w2) * .42 * roll ** 1.4) * (1 + 1.6 * s.grass) + w * .10 * s.wet * roll, air1 = (this.pass(this.wind1, w) * (1 + .5 * wob[3]) + this.pass(this.wind2, w) * .35) * Math.min(1.2, (v / 42) ** 2) * .9;
      const a = e + q + road * .55 + air1; L[i] = a + .12 * (air1 - road); R[i] = a - .12 * (air1 - road);
    }
  }
}
if (typeof registerProcessor === 'function') registerProcessor('car-voice', class extends AudioWorkletProcessor {
  constructor() { super(); this.v = new CarVoice(sampleRate); this.port.onmessage = (e) => Object.assign(this.v.p, e.data); }
  process(_, [out]) { this.v.render(out[0], out[1] || out[0], out[0].length); return true; }
});
