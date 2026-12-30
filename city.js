'use strict';
// Shahar rejasi: ko'chalar to'ri, kvartallar, binolar, daraxtlar, chiroqlar, to'siqlar va yer balandligi.
// x sharqqa, z janubga o'sadi. Harakat o'ng tomonlama. Reja har safar bir xil chiqadi (tasodif urug'i o'zgarmas).
const City = (() => {
  const { PI, sin, cos, atan2, abs, min, max, hypot, floor, ceil, round, mix, clamp, random, turn, mul, mat } = T3;
  const R = random(20261227), pick = (a) => a[floor(R() * a.length)], WHITE = [1, 1, 1];
  const VX = [0, 102, 204, 308, 412, 516, 620, 722, 824], VZ = [0, 98, 198, 300, 356, 460, 566, 668, 766], MX = VX[4], MZ = VZ[5]; // ko'cha o'qlari; MX, MZ: ikki shoh ko'cha
  const wideX = (i) => i === 0 || i === 4 || i === 8, wideZ = (j) => j === 0 || j === 5 || j === 8, HALF = [5.6, 10.6], halfX = (i) => HALF[+wideX(i)], halfZ = (j) => HALF[+wideZ(j)];
  const CURB = .11, BACK = 8.6, ROUND = 6.5, ZEBRA = 5.2, MEDIAN = .95, ARCH = [312.1, 343.9, 1.1]; // bordyur, uygacha masofa, burchak radiusi, o'tish joyi, bo'luvchi yo'lak, ko'prik

  // --- kvartallar ---
  const TYPES = ['mmoogomm', 'mmssssmm', 'sgbbbgss', '........', 'ssggppgs', 'sbgbssbg', 'ttssssdd', 'tttsstsg'].map((r) => [...r]);
  const MERGED = [[0, 2, 3], [2, 4, 3], [4, 6, 3], [6, 8, 3], [4, 6, 4], [6, 8, 6], [0, 2, 6], [2, 4, 1]], blocks = [], grid = TYPES.map((r) => r.map(() => null)); // birlashgan kvartallar: ustundan, ustungacha, qator
  const rect = (x0, x1, z0, z1, kind, r = ROUND) => { const b = { id: blocks.length, x0, x1, z0, z1, kind, r, cx: (x0 + x1) / 2, cz: (z0 + z1) / 2, hx: (x1 - x0) / 2, hz: (z1 - z0) / 2 }; blocks.push(b); return b; };
  for (const [a, b, j] of MERGED) { const q = rect(VX[a] + halfX(a), VX[b] - halfX(b), VZ[j] + halfZ(j), VZ[j + 1] - halfZ(j + 1), j === 3 ? 'w' : TYPES[j][a]); for (let i = a; i < b; i++) grid[j][i] = q; }
  for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) if (!grid[j][i]) grid[j][i] = rect(VX[i] + halfX(i), VX[i + 1] - halfX(i + 1), VZ[j] + halfZ(j), VZ[j + 1] - halfZ(j + 1), TYPES[j][i]);
  for (const k in Landmarks.MARK) { const [j, i] = k.split('_'); grid[j][i].mark = Landmarks.MARK[k]; }
  const BELT = 95, X0 = -HALF[1], X1 = VX[8] + HALF[1], Z0 = -HALF[1], Z1 = VZ[8] + HALF[1];
  const belts = { n: rect(X0 - BELT, X1 + BELT, Z0 - BELT, Z0, 'n', .1), s: rect(X0 - BELT, X1 + BELT, Z1, Z1 + BELT, 'n', .1), w: rect(X0 - BELT, X0, Z0, Z1, 'n', .1), e: rect(X1, X1 + BELT, Z0, Z1, 'n', .1) };
  const inside = (b, x, z) => { const a = abs(x - b.cx) - b.hx + b.r, c = abs(z - b.cz) - b.hz + b.r; return b.r - hypot(max(a, 0), max(c, 0)) - min(max(a, c), 0); }; // bordyurdan ichkariga masofa
  const cell = (list, v) => { let i = 0; while (i < 7 && v >= list[i + 1]) i++; return i; };
  const blockAt = (x, z) => (z < Z0 ? belts.n : z > Z1 ? belts.s : x < X0 ? belts.w : x > X1 ? belts.e : grid[cell(VZ, z)][cell(VX, x)]);

  // --- chorrahalar va ko'cha bo'laklari ---
  const vert = (i, j) => j >= 0 && j < 8 && !(grid[j][i - 1] && grid[j][i - 1] === grid[j][i]), nodes = [], nodeAt = {};
  for (let j = 0; j < 9; j++) for (let i = 0; i < 9; i++) if (vert(i, j - 1) || vert(i, j) || i === 0 || i === 8) { const n = { id: nodes.length, i, j, x: VX[i], z: VZ[j], hx: halfX(i), hz: halfZ(j), arms: [], light: false }; nodes.push(n); nodeAt[i + '_' + j] = n; }
  const segments = [], link = (a, b, axis) => { // axis: 'x' sharq-g'arb, 'z' shimol-janub
    const wide = axis === 'x' ? wideZ(a.j) : wideX(a.i), s = { id: segments.length, a, b, axis, wide, half: HALF[+wide], c: axis === 'x' ? a.z : a.x, from: (axis === 'x' ? a.x + a.hx : a.z + a.hz) + ROUND, to: (axis === 'x' ? b.x - b.hx : b.z - b.hz) - ROUND };
    s.len = s.to - s.from; s.bridge = axis === 'z' && a.j === 3; s.name = axis === 'x' ? NAMES.x[a.j] : NAMES.z[a.i]; segments.push(s); a.arms.push({ s, dir: 1 }); b.arms.push({ s, dir: -1 }); return s;
  };
  const NAMES = { x: ["Shimoliy halqa yo'li", "Labzak ko'chasi", "Navoiy ko'chasi", "Anhor bo'yi", "Sharof Rashidov ko'chasi", "Mustaqillik shoh ko'chasi", "Bunyodkor shoh ko'chasi", "Shota Rustaveli ko'chasi", "Janubiy halqa yo'li"], z: ["G'arbiy halqa yo'li", "Farobiy ko'chasi", "Beruniy ko'chasi", "Buyuk Ipak yo'li ko'chasi", "Amir Temur shoh ko'chasi", "Oqtepa ko'chasi", "Sergeli ko'chasi", "Olmazor ko'chasi", "Sharqiy halqa yo'li"] };
  for (let j = 0; j < 9; j++) { const row = nodes.filter((n) => n.j === j); for (let k = 0; k + 1 < row.length; k++) link(row[k], row[k + 1], 'x'); }
  for (let i = 0; i < 9; i++) { const col = nodes.filter((n) => n.i === i); for (let k = 0; k + 1 < col.length; k++) if (vert(i, col[k].j)) link(col[k], col[k + 1], 'z'); }
  for (const n of nodes) n.light = n.arms.length > 2 && (wideX(n.i) || wideZ(n.j) || (n.i + n.j) % 3 === 0 && n.arms.length > 3); // svetofor bor joylar

  // --- yer: balandlik va yuza turi (0 asfalt, 1 plitka, 2 maysa, 3 tuproq) ---
  const arch = (z) => (z > ARCH[0] && z < ARCH[1] ? ARCH[2] * sin(PI * (z - ARCH[0]) / (ARCH[1] - ARCH[0])) ** 2 : 0);
  const lift = (x, z) => { if (z <= ARCH[0] || z >= ARCH[1]) return 0; for (let i = 0; i < 9; i += 2) if (abs(x - VX[i]) < halfX(i) + 3.2) return arch(z); return 0; };
  const strip = segments.filter((s) => s.wide), median = (x, z) => { for (const s of strip) { const v = abs((s.axis === 'x' ? z : x) - s.c); if (v > MEDIAN) continue; const u = s.axis === 'x' ? x : z, a = max(s.from + 5 + MEDIAN - u, u - s.to + 5 + MEDIAN, 0); return MEDIAN - hypot(a, v); } return -1; };
  const ramps = [], ARENA = { x: 1750, z: 383, hx: 400, hz: 400, out: 90 }; // drift maydoni: shahardan tashqarida 800 x 800 m tekis asfalt, ichida to'siq yo'q
  const ground = (x, z) => {
    if (x > 1000 && z < 1500) return 0;
    let h = lift(x, z); const d = inside(blockAt(x, z), x, z); if (d > 0) h += CURB * min(1, d / .14); else { const m = median(x, z); if (m > 0) h += CURB * min(1, m / .14); }
    for (const r of ramps) { const u = (x - r.x) * r.c + (z - r.z) * r.s, v = abs((z - r.z) * r.c - (x - r.x) * r.s); if (u > -9 && u < 0 && v < 2.4) h = max(h, CURB + 1.25 * ((u + 9) / 9) ** 1.35); } // trampolin sal egri
    return h;
  };
  const PAVED = { p: 2, d: 0, g: 1, n: 2, m: 2, o: 1, s: 2, b: 1, t: 2, w: 1 };
  const surface = (x, z) => { if (x > 1000 && z < 1500) return abs(x - ARENA.x) < ARENA.hx && abs(z - ARENA.z) < ARENA.hz ? 0 : 2; const b = blockAt(x, z), d = inside(b, x, z); if (b.kind === 'n') for (const q of plots) { const [gx, gz] = q.w(Hovli.GATE, -4); if (abs(x - gx) < (abs(q.fz) > .5 ? 2.8 : 13) && abs(z - gz) < (abs(q.fz) > .5 ? 13 : 2.8)) return d <= .1 ? 0 : 1; } if (d <= .1) return median(x, z) > .1 ? 2 : 0; if (d < 2.7) return 1; if (b.plaza && b.plaza(x, z)) return 1; if (b.kind === 'd') return 0; if (d < 5.5) return 2; return d < BACK ? 1 : PAVED[b.kind]; };

  // --- narsalar ro'yxati va to'siqlar ---
  const things = [], solids = [], posts = [], lamps = [], loose = [], stands = [], people = [];
  const add = (pass, s, x, z, o = {}) => { const t = { pass, near: s, far: null, p: 0, q: 0, x, z, y: CURB, a: 0, k: 1, r: 6, end: 260, cast: true, hide: 0, col: WHITE, seed: 0, soft: 1, ...o }; t.m = o.m || turn(x, t.y, z, t.a, t.k); things.push(t); return t; };
  const solid = (x, z, hx, hz, h = 9) => solids.push({ x, z, hx, hz, h }), post = (x, z, r, o) => { const p = { x, z, r, ...o }; posts.push(p); return p; };
  const WALLS = [[.60, .50, .35], [.66, .60, .48], [.56, .55, .52], [.62, .44, .32], [.66, .57, .36], [.47, .51, .45], [.52, .55, .58]];
  const put = (h, x, z, a, o = {}) => { // bitta bino: devor, tom va mayda qismlari, to'sig'i
    const side = abs(sin(a)) > .5, tone = .9 + R() * .2, col = (o.col || pick(WALLS)).map((c) => c * tone), seed = o.seed ?? R(), base = { a, r: hypot(h.w, h.d) / 2 + 1, end: h.h > 20 ? 900 : 430, col, seed, h: h.h };
    add('wall', h.wall, x, z, base); if (h.near) add('town', h.near, x, z, { ...base, far: h.far, p: h.p, q: h.q, end: h.far ? base.end : 170 }); solid(x, z, (side ? h.d : h.w) / 2, (side ? h.w : h.d) / 2, h.h); return h;
  };
  const fence = (x, z, w, a) => { const s = w / 10, m = mul(turn(x, CURB, z, a), [s, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]); add('town', Shapes.fence, x, z, { m, r: w / 2 + 1, end: 190, seed: R() }); const side = abs(sin(a)) > .5; solid(x, z, side ? .16 : w / 2, side ? w / 2 : .16, 1.8); };
  const tree = (x, z, kind, k = 1, yard = false) => { // yard: hovli ichi, ko'chadan deyarli ko'rinmaydi
    const t = Shapes.trees[kind], g = k * (.88 + R() * .3), hue = R(), bush = kind === 2, a = R() * 6.28;
    if (t.trunk) { add('town', t.trunk, x, z, { a, k: g, end: 130, r: 3 * g, hide: 1.6 * g }); post(x, z, (kind === 3 ? .30 : .22) * g); }
    add('leaf', t.leaf, x, z, { a, k: g, far: t.far, p: bush ? 20 : yard ? 14 : 28, q: bush ? 32 : yard ? 24 : 44, end: bush ? 90 : yard ? 150 : 320, r: (bush ? 1.3 : 3.6) * g, h: t.top * g, hide: bush ? .7 : 2.2 * g, col: [mix(.86, 1.14, hue), mix(.92, 1.06, R()), mix(.80, 1.05, hue)] });
  };
  const lamp = (x, z, a, k, glow = 1) => { const y = CURB + lift(x, z), o = { a, k, y, hide: .5 }; add('town', Shapes.pole, x, z, { ...o, far: Shapes.poleFar, p: 24, q: 40, r: 3 * k, end: 260, cast: true }); add('town', Shapes.bulb, x, z, { ...o, r: 3 * k, end: 200, cast: false }); post(x, z, .1 * k); lamps.push({ x, z, a, k, y, hx: x - sin(a) * 1.62 * k, hz: z - cos(a) * 1.62 * k, h: y + 4.1 * k, glow }); };

  // kvartalning to'rt tomoni: [boshlanish nuqtasi, yo'nalish, ichkariga yo'nalish, uylarning burilishi]
  const sides = (b) => [{ x: b.x0, z: b.z0, ux: 1, uz: 0, nx: 0, nz: 1, a: PI, len: b.x1 - b.x0 }, { x: b.x1, z: b.z1, ux: -1, uz: 0, nx: 0, nz: -1, a: 0, len: b.x1 - b.x0 }, { x: b.x0, z: b.z1, ux: 0, uz: -1, nx: 1, nz: 0, a: -PI / 2, len: b.z1 - b.z0 }, { x: b.x1, z: b.z0, ux: 0, uz: 1, nx: -1, nz: 0, a: PI / 2, len: b.z1 - b.z0 }];
  const spot = (s, u, d) => [s.x + s.ux * u + s.nx * d, s.z + s.uz * u + s.nz * d];
  const F = Shapes.front, K = Shapes.back, HOMES = { m: [F[2], F[2], F[4], F[4], F[1]], o: [F[1], F[3], F[1], F[2], F[3]], s: [F[0], F[1], F[3], F[5], F[4], K[1]], b: [F[3], F[1], K[2], F[5]], t: [Shapes.tall[0], Shapes.tall[1]], n: [F[0], F[4], F[5], F[2], F[1], K[2]] };
  const row = (s, from, to, list, o = {}) => { // bir tomonni uylar bilan to'ldirish, oralari devor
    const homes = []; let left = to - from; const least = min(...list.map((h) => h.w)); while (left > least + 2.4) { let h = pick(list), n = 0; while (h.w > left - 2.4 && n++ < 20) h = pick(list); if (h.w > left - 2.4) break; homes.push(h); left -= h.w + 2.4; }
    const gap = 2.4 + left / (homes.length + 1); let u = from + (o.tight ? 0 : gap / 2); const deep = o.deep || 0;
    homes.forEach((h, k) => { const [x, z] = spot(s, u + h.w / 2, BACK + deep + h.d / 2); put(h, x, z, s.a); u += h.w; const last = k === homes.length - 1, g = last ? to - u : gap; if (g > .7 && !o.open) { const [fx, fz] = spot(s, u + g / 2, BACK + deep + .7); fence(fx, fz, g, s.a); if (g > 3.4 && R() < .7) { const [tx, tz] = spot(s, u + g / 2, BACK + deep + 4); tree(tx, tz, 0); } } u += g; });
    if (!o.open && homes.length && gap / 2 > .7) { const [fx, fz] = spot(s, from + gap / 4, BACK + deep + .7); fence(fx, fz, gap / 2, s.a); } return max(0, ...homes.map((h) => h.d));
  };
  const street = (b, k) => { // ko'cha bo'yi: daraxtlar, butalar, chiroqlar, o'rindiq va urnalar
    sides(b).forEach((s, i) => {
      const wide = k ? k[i] : false, corner = 13.5; if (wide === null) return; const step = wide ? 9.2 : 8;
      for (let u = corner; u < s.len - corner; u += step) { const [x, z] = spot(s, u + (R() - .5) * 1.6, 4 + (R() - .5) * .5); if (R() > .1) tree(x, z, b.kind === 'm' && R() > .5 ? 1 : wide ? 3 : R() > .6 ? 3 : 0, wide ? 1.35 : 1.08); for (let q = 0; q < 2; q++) if (R() > .35) { const [bx, bz] = spot(s, u + step * (.33 + .33 * q), 4.1 + (R() - .5) * .8); tree(bx, bz, 2, 1.05); } }
      const n = max(1, round((s.len - 20) / (wide ? 27 : 25))), lap = (s.len - 20) / n; for (let q = 0; q <= n; q++) { if (!wide && (q + i) % 2) continue; const [x, z] = spot(s, 10 + lap * q, .75); lamp(x, z, s.a + PI, wide ? 2 : 1.5); }
      for (let u = 22; u < s.len - 20; u += 31 + R() * 14) { const [x, z] = spot(s, u, 6.3), [bx, bz] = spot(s, u + 1.5, 6.2); add('town', Shapes.bench, x, z, { a: s.a, r: 1.2, end: 80, cast: false }); loose.push({ kind: 'bin', x: bx, z: bz }); }
    });
  };

  // --- har turdagi kvartal ---
  const fill = { m: 0, o: 0, s: 0, b: 0 };
  const cityBlock = (b) => {
    const list = HOMES[b.kind], S = sides(b), len = S[0].len, dep = S[2].len, d0 = row(S[0], BACK, len - BACK, list, { tight: true }), d1 = row(S[1], BACK, len - BACK, list, { tight: true });
    row(S[2], BACK + d1 + 3, dep - BACK - d0 - 3, list); row(S[3], BACK + d0 + 3, dep - BACK - d1 - 3, list);
    const ix = b.hx - BACK - 13, iz = b.hz - BACK - 13; if (ix > 12 && iz > 9) { const h = b.kind === 'm' ? null : b.kind === 'b' ? pick(Shapes.tall) : pick([...K, Shapes.tall[1]]); if (h && ix > h.w / 2 + 1) put(h, b.cx + (R() - .5) * 6, b.cz + (R() - .5) * 4, R() < .5 ? 0 : PI); for (let i = 0; i < 9; i++) { const x = b.cx + (R() * 2 - 1) * ix, z = b.cz + (i % 2 ? 1 : -1) * (iz - R() * 3); if (!h || abs(x - b.cx) > h.w / 2 + 3 || abs(z - b.cz) > h.d / 2 + 4) tree(x, z, i % 3 === 0 ? 3 : 0, 1.1, true); } }
    street(b, wideSides(b));
  };
  const wideSides = (b) => { const f = (list, v, w) => { for (let i = 0; i < 9; i++) if (abs(list[i] - v) < 12) return w(i); return false; }; return [f(VZ, b.z0, wideZ), f(VZ, b.z1, wideZ), f(VX, b.x0, wideX), f(VX, b.x1, wideX)]; };
  const panels = (b) => { // to'qqiz qavatli uylar, keng hovli
    const S = sides(b); for (const s of [S[0], S[1]]) { let u = BACK + 6; while (u < s.len - 32) { const h = pick(Shapes.tall.slice(0, 2)); if (u + h.w > s.len - BACK) break; const [x, z] = spot(s, u + h.w / 2, BACK + 6 + h.d / 2); put(h, x, z, s.a, { col: pick([[.60, .58, .52], [.64, .60, .50], [.55, .56, .57], [.62, .55, .46]]) }); u += h.w + 12 + R() * 6; } }
    for (let i = 0; i < b.hx / 2.6; i++) { const x = b.x0 + 16 + R() * (b.x1 - b.x0 - 32), z = b.cz + (R() * 2 - 1) * (b.hz - 32); tree(x, z, R() > .5 ? 3 : 0, 1.15); }
    for (let i = 0; i < b.hx / 14; i++) { const x = b.x0 + 18 + R() * (b.x1 - b.x0 - 36); add('town', Shapes.bench, x, b.cz, { r: 1.2, end: 80, cast: false }); solid(x, b.cz, .9, .3, .8); }
    street(b, wideSides(b));
  };
  const towers = (b) => { // ish markazi: shisha minoralar, toshli maydon
    const q = [[-1, -1], [1, 1], [1, -1], [-1, 1]].slice(0, b.hx > 44 ? 3 : 2); q.forEach(([sx, sz], i) => { const h = Shapes.glass[(b.id + i) % 4], x = b.cx + sx * (b.hx - BACK - 4 - h.w / 2), z = b.cz + sz * (b.hz - BACK - 4 - h.d / 2); put(h, x, z, sz > 0 ? 0 : PI, { col: pick([[.10, .16, .20], [.07, .13, .20], [.13, .16, .16], [.16, .15, .13]]) }); });
    b.plaza = (x, z) => inside(b, x, z) > 5.5; for (let i = 0; i < 6; i++) { const x = b.cx + (i - 2.5) * 7, z = b.cz + (i % 2 ? 3 : -3); tree(x, z, 0, .95); } street(b, wideSides(b));
  };
  const park = (b) => { // markaziy bog': favvora, xiyobonlar, ustunli arka
    Landmarks.statue(b, { add, post });
    b.paths = true; b.plaza = (x, z) => abs(z - b.cz) < 3.2 || abs(x - b.cx) < 3.2 || hypot(x - b.cx, z - b.cz) < 15 || hypot(abs(x - b.cx) - 34, z - b.cz) < 8;
    const ax = b.x0 + 22; add('town', Shapes.arch, ax, b.cz, { a: PI / 2, k: .82, r: 14, end: 420 }); for (let i = 0; i < 8; i++) post(ax, b.cz + (i - 3.5) * 3.4 * .82, .42);
    for (let i = 0; i < 120; i++) { const x = b.x0 + 9 + R() * (b.x1 - b.x0 - 18), z = b.z0 + 9 + R() * (b.z1 - b.z0 - 18); if (abs(z - b.cz) > 5.6 && abs(x - b.cx) > 5.6 && hypot(x - b.cx, z - b.cz) > 18 && hypot(x - ax, z - b.cz) > 9 && hypot(abs(x - b.cx) - 34, z - b.cz) > 10) tree(x, z, [3, 0, 1, 2, 2, 3][i % 6], 1.2); }
    for (let u = b.x0 + 34; u < b.x1 - 12; u += 13) for (const s of [-1, 1]) if (abs(u - b.cx) > 17 && abs(abs(u - b.cx) - 34) > 9) { add('town', Shapes.bench, u, b.cz + s * 3.9, { a: s > 0 ? PI : 0, r: 1.2, end: 90, cast: false }); if (floor(u / 13) % 2) lamp(u + 4, b.cz + s * 3.8, s > 0 ? 0 : PI, 1.05, .7); }
    street(b, wideSides(b));
  };
  const lot = (b) => { // katta avtoturargoh va savdo markazi: erkin burilish mashqi uchun joy
    put({ ...Shapes.glass[2], wall: Shapes.glass[2].wall }, b.x0 + 30, b.cz - 6, PI / 2, { col: [.13, .17, .19] }); put(F[1], b.x0 + 30, b.z1 - BACK - 5, 0); b.bays = true;
    ramps.push({ x: b.x1 - 62, z: b.cz + 16, c: 1, s: 0 }, { x: b.x1 - 40, z: b.cz + 16, c: -1, s: 0 }); for (const r of ramps) add('town', Shapes.ramp, r.x, r.z, { a: r.c > 0 ? 0 : PI, r: 8, end: 220 });
    for (let i = 0; i < 9; i++) loose.push({ kind: 'cone', x: b.x1 - 96 + i * 8.5, z: b.cz - 22 }); for (const [x, z] of [[b.cx + 6, b.cz], [b.x1 - 26, b.cz - 4]]) for (const a of [0, PI]) lamp(x, z + (a ? -.3 : .3), a, 2.1);
    street(b, wideSides(b).map((w) => w));
  };
  const water = (b) => { // anhor: ikki qirg'oq, panjara, ko'priklar orasi
    const S = sides(b); for (const s of S.slice(0, 2)) for (let u = 3.2; u < s.len - 4; u += 4) { const [x, z] = spot(s, u + 2, 2.9); add('town', Shapes.rail, x, z, { a: s.a, r: 2.4, end: 120, cast: false, col: [.5, .62, .6] }); }
    for (const s of S.slice(2)) for (let u = 3.2; u < s.len - 5; u += 4) { const [x, z] = spot(s, u + 2, 2.9), y = CURB + arch(z), g = (arch(z + 1) - arch(z - 1)) / 2 * s.uz; add('town', Shapes.rail, x, z, { m: mul(turn(x, y, z, s.a), [1, g * (s.a > 0 ? -1 : -1), 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]), r: 2.4, end: 150, cast: false, col: [.5, .62, .6] }); }
    solid(b.cx, b.cz, b.hx - 2.8, b.hz - 2.8, 1.2); const s0 = S[0], s1 = S[1]; for (const s of [s0, s1]) for (let u = 14; u < s.len - 12; u += 11) { const [x, z] = spot(s, u, 1.6); if (floor(u / 11) % 2) lamp(x, z, s.a + PI, 1.35); else tree(x, z, 1, 1.05); }
  };
  const fountains = [];
  // --- shahar cheti va to'rtta mo'ljal bino ---
  const outskirts = () => {
    const { n, s, w, e } = belts, side = (b, k) => sides(b)[k], N = side(n, 1), So = side(s, 0), We = side(w, 3), Ea = side(e, 2), at = (S, v) => (S.ux || S.uz) > 0 ? v - (S.uz ? S.z : S.x) : (S.uz ? S.z : S.x) - v; // u koordinata
    const cut = (S, mid, gap, b) => { const m = at(S, mid), lo = BELT + 6, hi = S.len - lo; S.uz ? (row(S, 8, m - gap, HOMES.n), row(S, m + gap, S.len - 8, HOMES.n)) : (row(S, lo, m - gap, HOMES.n), row(S, m + gap, hi, HOMES.n)); };
    cut(N, MX, 74); cut(So, MX, 62); cut(We, MZ, 50); { const m = at(Ea, MZ), k = at(Ea, 150); row(Ea, 8, m - 52, HOMES.n); row(Ea, m + 52, k - 68, HOMES.n); row(Ea, k + 60, Ea.len - 8, HOMES.n); Landmarks.airport(X1 + BACK + 26, 150, { add, solid, post }); }
    for (const [S, wide] of [[N, 1], [So, 1], [We, 1], [Ea, 1]]) { const lo = S.uz ? 14 : BELT + 14; for (let u = lo; u < S.len - lo; u += 9.4) { const [x, z] = spot(S, u, 4); if (R() > .08) tree(x, z, R() > .4 ? 3 : 1, 1.3); const [bx, bz] = spot(S, u + 4.6, 4.1); if (R() > .4) tree(bx, bz, 2, 1.1); } const k = round((S.len - 2 * lo) / 28); for (let q = 0; q <= k; q++) { const [x, z] = spot(S, lo + (S.len - 2 * lo) / k * q, .75); lamp(x, z, S.a + PI, 2); } for (let u = lo; u < S.len - lo; u += 7) { const [x, z] = spot(S, u, 34 + R() * 22); if (R() > .25 && !near(x, z)) tree(x, z, R() > .6 ? 1 : 3, 1.7); } }
    // shimol: bozor
    const bz = Z0 - BACK - 34; add('town', Shapes.bazaar, MX, bz, { r: 26, end: 1200, soft: .7 }); post(MX, bz, 24.4); for (const s1 of [-1, 1]) { add('town', Shapes.bazaar, MX + s1 * 45, bz + 9, { k: .5, r: 14, end: 900, soft: .8 }); post(MX + s1 * 45, bz + 9, 12.2); }
    n.plaza = (x) => abs(x - MX) < 78; for (let i = 0; i < 7; i++) { const x = MX + (i - 3) * 15.5; if (i === 3) continue; stall(x, Z0 - 12.5, 0); } for (let i = 0; i < 16; i++) loose.push({ kind: 'crate', x: MX + (R() - .5) * 104, z: Z0 - 9.4 - R() * 1.2 });
    // sharq: madrasa
    const mx = X1 + BACK + 20, G = (x, z, a, k) => turn(x, CURB, z, a, k), base = G(mx, MZ, -PI / 2, 5.3), sub = (s, x, y, z, k, o) => add('town', s, mx, MZ, { m: mul(base, T3.place(x, y, z, k)), r: 34, end: 1200, soft: .7, ...o }); sub(Shapes.portal, 0, 0, 0, 1, { seed: 1 }); for (const q of [-1, 1]) { sub(Shapes.wing, 3.6 * q, 0, -.2, 1, { seed: 2 }); sub(Shapes.wing, 7 * q, 0, -.2, 1, { seed: 2 }); sub(Shapes.tower, 9.2 * q, 0, .4, 1); post(mx, MZ + 9.2 * 5.3 * q, 2.6); } sub(Shapes.dome, 0, 2.7, -2.6, 1.08); solid(mx, MZ, 4, 47, 26); e.plaza = (x, z) => abs(z - MZ) < 54 || abs(z - 154) < 64;
    // janub: vokzal
    const sz = Z1 + BACK + 19; for (let i = -3; i <= 3; i++) if (i) add('town', Shapes.wing, MX + i * 13.6, sz, { a: PI, k: 4, r: 11, end: 1000, soft: .75, seed: 2 }); add('town', Shapes.clock, MX, sz - 1, { r: 9, end: 1200, soft: .7 }); solid(MX, sz, 48, 3, 12); solid(MX, sz - 1, 3.5, 3.5, 26); s.plaza = (x) => abs(x - MX) < 66;
    // g'arb: teleminora
    const tx = X0 - BACK - 42; add('town', Shapes.telecom, tx, MZ, { r: 30, end: 3000, soft: .55, h: 204 }); for (let i = 0; i < 3; i++) { const a = -(i * 2 * PI / 3 + PI); post(tx + cos(a) * 26, MZ + sin(a) * 26, 3.2); } post(tx, MZ, 7.2); w.plaza = (x, z) => abs(z - MZ) < 48;
    for (const [b, x, z, hx, hz] of [[n, MX, n.z0, 600, 34], [s, MX, s.z1, 600, 34], [w, w.x0, 383, 24, 500], [e, e.x1, 383, 30, 500]]) solid(x, z, hx, hz, 9); // dunyo cheti
    for (const x of [340, 484]) add('town', Shapes.board, x, Z0 - 7, { r: 5, end: 300, seed: x > 400 ? .3 : .7 });
  { // bosh sahifa maydonchasi (shahardan tashqarida): orqasida daraxtzor. LOT.f: orqaga, LOT.r: o'ngga
    const f = [.605, -.796], r = [.796, .605]; for (let i = 0; i < 80; i++) { const a = 17.5 + R() * 17, b = -34 + i * .86 + (R() - .5) * 2; tree(MX + f[0] * a + r[0] * b, Z0 - 260 + f[1] * a + r[1] * b, i % 5 === 1 ? 1 : i % 9 === 4 ? 3 : 0, .9 + R() * .3); }
    for (let i = 0; i < 14; i++) for (const s of [-1, 1]) { const a = -6 + i * 1.7 + R(), b = s * (22.5 + R() * 6); tree(MX + f[0] * a + r[0] * b, Z0 - 260 + f[1] * a + r[1] * b, 0, .9); }
  }
  };
  const near = (x, z) => hypot(x - MX, z - Z0 + 40) < 75 || hypot(x - X1 - 40, z - MZ) < 64 || x > X1 && abs(z - 154) < 72 || hypot(x - MX, z - Z1 - 34) < 62 || hypot(x - X0 + 50, z - MZ) < 50;
  const stall = (x, z, a) => { add('town', Shapes.stall, x, z, { a, r: 4, end: 150, seed: R() }); for (const sx of [-2.4, 2.4]) for (const sz of [-1.3, 1.3]) post(x + sx, z + sz, .06); stands.push({ x, z: z + (a ? -1.0 : 1.0), n: 0 }); };

  outskirts();
  const mk = { add, solid, post, put, tree, lamp, street, wideSides, inside, fountains, CURB };
  for (const b of blocks) { if (b.mark) Landmarks.fill(b.mark, b, mk); else if (b.kind === 'p') park(b); else if (b.kind === 'g') towers(b); else if (b.kind === 'd') lot(b); else if (b.kind === 'w') water(b); else if (b.kind === 't') panels(b); else if (b.kind !== 'n') cityBlock(b); }

  // --- hovlili uylar: joyidagi eski bino va daraxtlar olinadi, o'rniga hovli tushadi ---
  const taken = Hovli.ALL.filter((o) => o.at !== undefined).map((o) => [o.bel, o.at, o.W]), plots = [...Hovli.ALL].sort((p, q) => (p.at === undefined) - (q.at === undefined) || (q.big || 0) - (p.big || 0)).map((o) => {
    if (o.at === undefined) { // yangi uylarga shahar chetidan bo'sh joy topiladi
      const BAN = { N: [[MX, 80]], S: [[MX, 68]], W: [[MZ, 52], [328, 22]], E: [[MZ, 58], [150, 70], [328, 22]] }, fit = (B, at) => { const hr = B === 'N' || B === 'S', gate = B === 'N' || B === 'E' ? at + 4.5 : at - 4.5; return !BAN[B].some(([c, r]) => abs(at - c) < r + o.W) && !taken.some(([b, c, w]) => b === B && abs(c - at) < w + o.W + .7) && (hr ? VX : VZ).every((v) => abs(gate - v) > 19) && lamps.every((l) => { const [u, v] = hr ? [l.x, l.z] : [l.z, l.x], e = { N: Z0, S: Z1, W: X0, E: X1 }[B]; return abs(v - e) > 12 || abs(u - gate) > 5.2; }); };
      let ok = false; for (const B of [o.bel, ...'NSWE'.replace(o.bel, '')]) { const L0 = B === 'N' || B === 'S' ? VX[8] : VZ[8]; for (let at = o.W + 2; at < L0 - o.W - 2; at += 1) if (fit(B, at)) { o.bel = B; o.at = at; ok = true; break; } if (ok) break; } if (!ok) return null; taken.push([o.bel, o.at, o.W]); }
    const hor = o.bel === 'N' || o.bel === 'S', a = { N: 0, S: PI, W: PI / 2, E: -PI / 2 }[o.bel], fx = round(sin(a)), fz = round(cos(a)), edge = { N: Z0, S: Z1, W: X0, E: X1 }[o.bel], back = edge - (hor ? fz : fx) * BACK;
    const make = (at) => { const ox = hor ? at : back, oz = hor ? back : at, w = (x, z) => [ox + x * fz + z * fx, oz - x * fx + z * fz]; return { o, a, ox, oz, w, fx, fz }; };
    const free = (q) => lamps.every((l) => { const [x, z] = q.w(Hovli.GATE, 5); return hypot(l.x - x, l.z - z) > 6 && hypot(l.x - q.w(Hovli.GATE, 8)[0], l.z - q.w(Hovli.GATE, 8)[1]) > 4.2; });
    let q = make(o.at); for (let i = 1; i < 40 && Hovli.LIST[o.b].id === o.id && o.b < 11 && !free(q); i++) q = make(o.at + (i % 2 ? 1 : -1) * ceil(i / 2)); const in2 = (x, z, m) => { const dx = x - q.ox, dz = z - q.oz, u = dx * q.fz - dz * q.fx, v = dx * q.fx + dz * q.fz; return abs(u) < o.W + m && v > -o.D - m && v < .6 + m || abs(u - Hovli.GATE) < 3.6 && v > -1 && v < 9; };
    const gone = new Set(), key = (x, z) => x.toFixed(2) + '_' + z.toFixed(2); for (let i = solids.length - 1; i >= 0; i--) { const s = solids[i]; if (s.hx > 60 || s.hz > 60) continue; let hit = false; for (let k = -1; k <= 1 && !hit; k += .25) for (let m = -1; m <= 1; m += .25) if (in2(s.x + s.hx * k, s.z + s.hz * m, .2)) { hit = true; break; } if (hit) { gone.add(key(s.x, s.z)); solids.splice(i, 1); } }
    for (let i = posts.length - 1; i >= 0; i--) if (in2(posts[i].x, posts[i].z, 2.4)) { gone.add(key(posts[i].x, posts[i].z)); posts.splice(i, 1); } for (let i = things.length - 1; i >= 0; i--) if (gone.has(key(things[i].x, things[i].z)) || in2(things[i].x, things[i].z, 2.4)) things.splice(i, 1);
    q.inside = (x, z) => { const dx = x - q.ox, dz = z - q.oz; return abs(dx * q.fz - dz * q.fx) < o.W && dx * q.fx + dz * q.fz < 0 && dx * q.fx + dz * q.fz > -o.D; }; return q;
  }).filter(Boolean).sort((p, q) => Hovli.ALL.indexOf(p.o) - Hovli.ALL.indexOf(q.o));
  for (const q of plots) { const box = (x, z, hx, hz, h) => { const [X, Z] = q.w(x, z), s = abs(q.fx) > .5, o = { x: X, z: Z, hx: s ? hz : hx, hz: s ? hx : hz, h }; solids.push(o); return o; }; for (const t of Hovli.TOSIQ(q.o)) box(...t); q.gate = box(4.5, 0, 2.3, .14, 2.1); q.gateAt = [q.gate.x, q.gate.z]; q.gk = 0; if (q.o.gar) { const g = q.o.gar; q.gdoor = box(g.x, g.z - .1, Hovli.garOw(g) / 2, .12, 3); q.gdoorAt = q.gdoor.x; q.gar = 0; q.garTo = 0; q.lamp = true; } q.m = turn(q.ox, CURB, q.oz, q.a);
    const Q = random(300 + q.o.at); for (const [x, z, k] of q.o.big ? [[-15.4, -9.4, 1], [-15.4, -12.4, 1], [-4.4, -6.0, 0], [11.6, -4.6, 0], [14.6, -9.0, 0], [14.4, -26, 1], [14.4, -30, 1], [14.4, -34, 1], [12.0, -39, 3], [-15.6, -24.4, 1], [3.6, -24.6, 0], [15.4, -2.2, 3]] : [[-8.6, -4.6, 0], [-9.2, -10.6, 1], [9.2, -8.8, 0], [9.2, -20, 1], [-10, -24.6, 3]]) { if (q.o.pool && x === -8.6 || q.o.gar && !q.o.big && x === 9.2 && z > -10) continue; const [X, Z] = q.w(x, z), t = Shapes.trees[k], g = k === 3 ? .8 : .62 + Q() * .12, h = Q(); if (t.trunk) { add('town', t.trunk, X, Z, { a: h * 6, k: g, end: 130, r: 3 * g, hide: 1.6 * g }); post(X, Z, .2 * g); } add('leaf', t.leaf, X, Z, { a: h * 6, k: g, far: t.far, p: 28, q: 44, end: 320, r: 3.6 * g, h: t.top * g, hide: 2.2 * g, col: [mix(.86, 1.14, h), 1, mix(.8, 1.05, h)] }); }
    { const t = Shapes.trees[2], bush = (x, z, y, g) => { const [X, Z] = q.w(x, z), h = Q(); add('leaf', t.leaf, X, Z, { a: h * 6, k: g, y, far: t.far, p: 30, q: 44, end: 150, r: 1.3 * g, h: t.top * g, hide: .3, col: [mix(.86, 1.14, h), mix(.92, 1.06, Q()), mix(.8, 1.05, h)] }); }; if (!q.o.gar) for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) bush(2.1 + j * 1.6 + Q() * .5, -4 - i * 1.5 - Q() * .5, CURB + 2.55, .62 + Q() * .2); if (!q.o.big) for (let i = 0; i < 9; i++) bush(10.1, -2.2 - i * 1.25, CURB, .5 + Q() * .15); else for (let i = 0; i < 26; i++) { bush(16.1, -1.6 - i * 1.5, CURB, .62 + Q() * .15); bush(-16.1, -1.6 - i * 1.5, CURB, .62 + Q() * .15); } } // so'ridagi tok va devor yonidagi butalar
    const s = segments.filter((e) => e.wide && (e.axis === 'x' ? abs(q.fz) > .5 : abs(q.fx) > .5)).map((e) => { const [X, Z] = q.w(Hovli.GATE, 0), u = e.axis === 'x' ? X : Z, v = e.axis === 'x' ? Z : X; return { e, u: clamp(u, e.from + 5, e.to - 5), v, d: abs(v - e.c) + abs(u - clamp(u, e.from, e.to)) }; }).sort((x, y) => x.d - y.d)[0], v = s.e.c + (s.v > s.e.c ? 1 : -1) * (s.e.half - 1.35); q.road = s.e.axis === 'x' ? { x: s.u, z: v, kx: s.u, kz: v } : { x: v, z: s.u, kx: v, kz: s.u }; }

  // bo'luvchi yo'lakdagi daraxt va gullar
  for (const s of strip) for (let u = s.from + 11; u < s.to - 9; u += 8.5) { const x = s.axis === 'x' ? u : s.c, z = s.axis === 'x' ? s.c : u; if (lift(x, z)) continue; if (floor(u / 8.5) % 3 === 0) tree(x, z, 1, .82); else { tree(x, z, 2, .8); tree(x + (s.axis === 'x' ? 2.6 : 0), z + (s.axis === 'x' ? 0 : 2.6), 2, .75); } }

  // --- drift maydoni atrofi: daraxt, projektor va taxtalar faqat chetdan 100 m narida, hammasi to'siqsiz ---
  { const A = ARENA, Q = random(909), far = A.out + 14; for (const [ux, uz, a] of [[1, 0, 0], [-1, 0, PI], [0, 1, -PI / 2], [0, -1, PI / 2]]) { const L = A.hx + far, at = (u, d) => [A.x + (ux ? ux * u : -uz * (L + d)), A.z + (uz ? uz * u : ux * (L + d))];
    for (let u = -L; u < L; u += 9) { const [x, z] = at(u + Q() * 4, Q() * 26), t = Shapes.trees[Q() > .35 ? 3 : 1], k = 1.7 + Q() * .8, h = Q(); if (t.trunk) add('town', t.trunk, x, z, { y: 0, a: h * 6, k, end: 170, r: 3 * k, cast: false }); add('leaf', t.leaf, x, z, { y: 0, a: h * 6, k, far: t.far, p: 40, q: 60, end: 620, r: 3.6 * k, h: t.top * k, cast: false, col: [mix(.86, 1.14, h), 1, mix(.8, 1.05, h)] }); }
    for (let u = -L + 60; u < L; u += 124) { const [x, z] = at(u, -4), b = atan2(-(A.x - x), -(A.z - z)), o = { a: b, k: 5, y: 0, r: 15, end: 900, cast: false }; add('town', Shapes.pole, x, z, { ...o, far: Shapes.poleFar, p: 60, q: 90 }); add('town', Shapes.bulb, x, z, o); lamps.push({ x, z, a: b, k: 5, y: 0, hx: x - sin(b) * 8.1, hz: z - cos(b) * 8.1, h: 20.5, glow: 0 }); } } }

  // --- svetoforlar: har yo'nalish uchun bittadan ustun ---
  const signals = [];
  for (const n of nodes) if (n.light) for (const { s, dir } of n.arms) { // dir 1: ko'cha chorrahadan +o'q tomonga ketadi, haydovchi -o'q tomonga keladi
    const along = (s.axis === 'x' ? n.hx : n.hz) + ROUND + .4, side = s.half + .8, x = s.axis === 'x' ? n.x + dir * along : n.x + dir * side, z = s.axis === 'x' ? n.z - dir * side : n.z + dir * along, a = s.axis === 'x' ? dir * PI / 2 : dir > 0 ? 0 : PI, wide = s.wide;
    add('town', wide ? Shapes.signalB : Shapes.signalA, x, z, { a, r: 6, end: 190, y: CURB }); post(x, z, wide ? .12 : .08); signals.push({ node: n, axis: s.axis, x, z, a, wide, y: CURB });
  }

  // --- to'siqlarni tez topish uchun katak ---
  const CELL = 16, OX = X0 - BELT - 40, OZ = Z0 - BELT - 40, NX = ceil((X1 + BELT + 40 - OX) / CELL), NZ = ceil((Z1 + BELT + 40 - OZ) / CELL), hash = Array.from({ length: NX * NZ }, () => null);
  const drop = (o, hx, hz) => { for (let i = max(0, floor((o.x - hx - OX) / CELL)); i <= min(NX - 1, floor((o.x + hx - OX) / CELL)); i++) for (let j = max(0, floor((o.z - hz - OZ) / CELL)); j <= min(NZ - 1, floor((o.z + hz - OZ) / CELL)); j++) (hash[j * NX + i] || (hash[j * NX + i] = [])).push(o); };
  for (const s of solids) drop(s, s.hx, s.hz); for (const p of posts) drop(p, p.r, p.r);
  let stamp = 0; const around = (x, z, r, out = []) => { out.length = 0; stamp++; for (let i = max(0, floor((x - r - OX) / CELL)); i <= min(NX - 1, floor((x + r - OX) / CELL)); i++) for (let j = max(0, floor((z - r - OZ) / CELL)); j <= min(NZ - 1, floor((z + r - OZ) / CELL)); j++) { const l = hash[j * NX + i]; if (l) for (const o of l) if (o.stamp !== stamp) { o.stamp = stamp; out.push(o); } } return out; };
  const sight = (ax, az, bx, bz) => { // a dan b gacha birinchi devorgacha masofa ulushi (0..1), kamera uchun
    let best = 1; const dx = bx - ax, dz = bz - az; for (const o of around((ax + bx) / 2, (az + bz) / 2, hypot(dx, dz) / 2 + 1)) { if (!o.hx || o.h < 2.2) continue; let lo = 0, hi = 1; for (const [p, d, c, h] of [[ax, dx, o.x, o.hx + .25], [az, dz, o.z, o.hz + .25]]) { if (abs(d) < 1e-6) { if (abs(p - c) > h) { hi = -1; break; } continue; } const a = (c - h - p) / d, b = (c + h - p) / d; lo = max(lo, min(a, b)); hi = min(hi, max(a, b)); } if (hi >= lo && lo < best && lo >= 0) best = lo; } return best;
  };

  // --- buyurtma nuqtalari: yo'l cheti, nomi va mo'ljali ---
  const places = [
    ['Chorsu bozori', MX - 26, 0, 'x'], ['Chorsu sharqi', MX + 40, 0, 'x'], ['Hazrati Imom', 824, MZ - 22, 'z'], ['Toshkent vokzali', MX + 24, VZ[8], 'x'], ['Toshkent teleminorasi', 0, MZ + 22, 'z'], ['Amir Temur xiyoboni', 470, VZ[4], 'x'], ["Milliy bog'", MX, 410, 'z'], ['Samarqand Darvoza', 664, VZ[6], 'x'], ['Avtoturargoh', 722 + 54, VZ[7], 'x'], ['Tashkent City', 350, MZ, 'x', -1], ['Shifoxona', 154, VZ[4], 'x'], ['Milliy universitet', 308, 514, 'z'], ['Navoiy teatri', 568, 198, 'x', 1], ['Milliy kutubxona', 256, 300, 'x'], ['Maktab', 102, 148, 'z'], ['Yunusobod mahallasi', 50, 98, 'x'], ['Olmazor mahallasi', 772, 98, 'x'], ['Chilonzor mahallasi', 154, VZ[7], 'x'], ["To'yxona", 620, 248, 'z'], ['Nonvoyxona', 516, 148, 'z'], ['Choyxona', 722, 248, 'z'], ['Milliy stadion', 722, 712, 'z', 1], ["O'zbekiston mehmonxonasi", 620, 405, 'z', 1], ['Anhor sohili', 154, 300, 'x'], ['Sergeli uylari', 260, VZ[8], 'x'], ['IT Park', 0, 614, 'z'], ['Toshkent aeroporti', 824, 150, 'z'], ['Chorsu metro', MX - 62, 0, 'x'], ['Mustaqillik metro', 360, VZ[5], 'x'], ['Paxtakor metro', 560, VZ[7], 'x'], ['Mustaqillik maydoni', 256, MZ, 'x', -1], ['Humo Arena', 722, 514, 'z', 1], ['Minor masjidi', 140, 300, 'x', -1], ["Ko'kaldosh madrasasi", 480, 0, 'x', 1], ['Novikov Cafe', 337, MZ, 'x', 1], ["Axmad Oltin Jo'ja", 240, VZ[8], 'x', -1], ...Landmarks.MORE.map((m) => m.slice(1))
  ].map(([name, x, z, axis, way], id) => { const s = segments.find((q) => q.axis === axis && abs(q.c - (axis === 'x' ? z : x)) < 1 && (axis === 'x' ? x : z) > q.from - 20 && (axis === 'x' ? x : z) < q.to + 20), v = s.half - 1.35, u = clamp(axis === 'x' ? x : z, s.from + 12, s.to - 12), side = way || (axis === 'x' ? (z === VZ[8] || z === MZ ? 1 : z === 0 ? -1 : id % 2 ? 1 : -1) : (x === 0 ? -1 : x === 824 ? 1 : id % 2 ? 1 : -1)); return axis === 'x' ? { id, name, s, x: u, z: s.c + side * v, kx: u, kz: s.c + side * (s.half + 1.3) } : { id, name, s, x: s.c + side * v, z: u, kx: s.c + side * (s.half + 1.3), kz: u }; });

  return { add, block: (x, z, hx, hz, h) => { const o = { x, z, hx, hz, h }; solids.push(o); drop(o, hx, hz); }, ARENA, VX, VZ, MX, MZ, HALF, CURB, BACK, ROUND, ZEBRA, MEDIAN, ARCH, X0, X1, Z0, Z1, BELT, blocks, belts, nodes, segments, strip, things, solids, posts, lamps, signals, loose, stands, fountains, ramps, places, plots, inside, blockAt, ground, surface, arch, lift, around, sight, sides, spot, random: R, halfX, halfZ };
})();
