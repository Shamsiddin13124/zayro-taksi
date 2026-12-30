'use strict';
// Holat: odamning o'tirishi, yotishi va qo'l harakatlari. Qo'l uchi kerakli nuqtaga yetadigan qilib yelka, tirsak va bilak burchagi hisoblanadi.
// Odam o'lchami: x oldinga, y tepaga, z yonga (chap -, o'ng +). Burchaklar VS_FOLK dagi uPz bilan bir xil tartibda.
const Holat = (() => {
  const { sin, cos, min, max, acos, hypot, abs, PI } = Math, P = new Float32Array(24), cl = (x, a, b) => max(a, min(b, x));
  // P: 0-3 son va tizza (chap, o'ng), 4-7 chap qo'l (yelka, tirsak, yonga, ichkariga), 8-11 o'ng qo'l, 12 egilish, 13 bosh pastga, 14 bosh yonga, 15 pasayish, 16-17 barmoqlar, 18-19 bilak bukilishi, 20-21 kaft burilishi (1.57: kaft pastga)
  const REST = [0, 0, 0, 0, .04, .16, .09, .02, .04, .16, .09, .02, 0, 0, 0, 0, .32, .32, 0, 0, 0, 0, 0, 0];
  const bend = (p, y, a) => { const c = cos(a), s = sin(a), v = p[1] - y; return [p[0] * c - v * s, p[0] * s + v * c + y, p[2]]; }, tip = (p, y, z, a) => { const c = cos(a), s = sin(a), v = p[1] - y, w = p[2] - z; return [p[0], v * c - w * s + y, v * s + w * c + z]; };
  // kaft nuqtasi qayerda turadi
  const at = (P, side, q) => { const o = side < 0 ? 4 : 8, z0 = side * .19, tw = -side * P[side < 0 ? 20 : 21], ct = cos(tw), st = sin(tw), dx = q[0] - .002, dz = q[2] - side * .185; q = [dx * ct - dz * st + .002, q[1], dx * st + dz * ct + side * .185]; let p = bend(q, .905, P[side < 0 ? 18 : 19]); p = tip(p, 1.14, z0, -side * P[o + 3]); p = bend(p, 1.14, P[o + 1]); p = tip(p, 1.42, z0, side * P[o + 2]); p = bend(p, 1.42, P[o]); p = bend(p, .93, -P[12]); p[1] -= P[15]; return p; };
  const PALM = (s) => [.004, .815, s * .175];
  const LIM = [[-.6, 2.6], [.05, 2.45], [-.05, 1.1], [-.5, 1.15]], solve = (P, side, goal) => { // eng yaqin burchaklarni topish
    const o = side < 0 ? 4 : 8, REF = [.35, .9, .10, .15], cost = () => { const p = at(P, side, PALM(side)); let c = (p[0] - goal[0]) ** 2 + (p[1] - goal[1]) ** 2 + (p[2] - goal[2]) ** 2; for (let i = 0; i < 4; i++) c += .00025 * (P[o + i] - REF[i]) ** 2 * (i === 2 ? 6 : 1); return c; };
    let best = cost(); for (let h = .32; h > .006; h *= .62) for (let r = 0; r < 2; r++) for (let i = 0; i < 4; i++) for (const s of [h, -h]) { const was = P[o + i]; P[o + i] = cl(was + s, ...LIM[i]); const c = cost(); if (c < best) best = c; else P[o + i] = was; } };
  P.set(REST); const want = Float32Array.from(REST);
  // spec: { seat (o'rindiq balandligi), lie, lean, nod, turn, L, R: qo'l nuqtalari, curl: [chap, o'ng], wrist, legs }
  const aim = (s, k) => { const W = want, prev = Array.from(W); for (let i = 0; i < 24; i++) W[i] = REST[i]; if (s.seat) { const H = s.seat + .075, a = acos(cl((H - .5) / .4, -.3, 1)); W[0] = W[2] = a; W[1] = W[3] = a + (s.tuck || 0); W[15] = .9 - H; } if (s.legs) for (let i = 0; i < 4; i++) W[i] = s.legs[i]; W[12] = s.lean || 0; W[13] = s.nod || 0; W[14] = s.turn || 0; if (s.drop !== undefined) W[15] = s.drop; if (s.curl) { W[16] = s.curl[0]; W[17] = s.curl[1]; } if (s.wrist) { W[18] = s.wrist[0]; W[19] = s.wrist[1]; }
    if (s.twist) { W[20] = s.twist[0]; W[21] = s.twist[1]; } P[20] += (W[20] - P[20]) * k; P[21] += (W[21] - P[21]) * k;
    for (const [side, g, o] of [[-1, s.L, 4], [1, s.R, 8]]) if (g) { for (let i = 0; i < 4; i++) W[o + i] = prev[o + i]; solve(W, side, g); } for (let i = 0; i < 24; i++) P[i] += (W[i] - P[i]) * k; };
  const clear = () => { for (let i = 0; i < 24; i++) P[i] = want[i] = REST[i]; };
  // qo'ldagi narsa uchun matritsa: x bosh barmoq tomonga, y barmoqlarga teskari, z yonga
  const grip = (side, off = [0, 0, 0]) => { const q = PALM(side), o = at(P, side, [q[0] + off[0], q[1] + off[1], q[2] + side * off[2]]), ax = [0, 1, 2].map((i) => { const d = [0, 0, 0]; d[i] = .1; const p = at(P, side, [q[0] + off[0] + d[0], q[1] + off[1] + d[1], q[2] + side * off[2] + d[2]]); return p.map((v, j) => (v - o[j]) / .1); }); return [...ax[0], 0, ...ax[1], 0, ...ax[2], 0, ...o, 1]; };
  return { P, REST, aim, clear, grip, at, PALM, off: () => { let d = 0; for (let i = 0; i < 24; i++) d = max(d, abs(P[i] - REST[i])); return d; } };
})();
