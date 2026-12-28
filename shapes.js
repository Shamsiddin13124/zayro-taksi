'use strict';
// Shahar shakllari. Hammasi kodda yasaladi va bitta buferda turadi; bir shakl ko'p marta takror chiziladi.
// Uchinchi maydon (vC) har turda boshqa ma'noda: rang, rasm koordinatasi yoki o'lcham. Tur raqamlari shaderlar bilan umumiy.
const Shapes = (() => {
  const { PI, sin, cos, abs, sign, min, max, sqrt, hypot, floor, ceil, round, atan2, mix, sub, cross, unit, part, sheet, face, box, spin, rod, blob, slab, curve } = T3;
  const W = [1, 1, 1], FLOOR = 2.7, BASE = .45, CONC = [.42, .41, .39], PALE = [.62, .61, .58], DARK = [.055, .05, .045], METAL = [.30, .31, .32];
  const rnd = (n) => { const v = sin(n * 127.1 + 3.7) * 43758.5453; return v - floor(v); };

  // --- binolar. Old tomoni +z, deraza qadami 3,1 m, qavat 2,7 m: shader ham shu to'rdan foydalanadi ---
  const house = (n, floors, d, type) => {
    const w = 1.2 + 3.1 * n, h = BASE + floors * FLOOR + .5, z = d / 2, cx = (c) => -w / 2 + .6 + 3.1 * (c + .5), fy = (f) => BASE + f * FLOOR, shop = type === 'shop', tall = floors > 6;
    const wall = part(() => box([0, h / 2 - .5, 0], [w / 2, h / 2 + .5, z], shop ? 50 : 22, [w / 40, h / 40, d / 40], true));
    const lite = part(() => {
      if (type === 'old') { // nishab tunuka tom
        const o = .45, H = d * .30, A = [-w / 2 - o, h, z + o], B = [w / 2 + o, h, z + o], C = [w / 2 + o, h, -z - o], D = [-w / 2 - o, h, -z - o], P = [-w / 2 + d * .28, h + H, 0], Q = [w / 2 - d * .28, h + H, 0], s = hypot(H, z + o);
        face([A, B, Q, P], [0, (z + o) / s, H / s], 46, W); face([C, D, P, Q], [0, (z + o) / s, -H / s], 46, W);
        const t = hypot(H, d * .28 + o); face([D, A, P, P], [-H / t, (d * .28 + o) / t, 0], 46, W); face([B, C, Q, Q], [H / t, (d * .28 + o) / t, 0], 46, W);
        box([0, h - .06, 0], [w / 2 + o, .07, z + o], 0, PALE);
      } else { box([0, h + .02, 0], [w / 2 + .10, .10, z + .10], 0, PALE); if (tall) box([w * .18, h + 1.3, -z * .2], [2.2, 1.3, 1.9], 0, CONC); }
    });
    const more = part(() => {
      const R = (q) => rnd(n * 17 + floors * 5 + q);
      if (!shop && type !== 'old') { // kirish eshigi va soyaboni
        const e = cx(floor(n / 2)); box([e, BASE + .62, z + .03], [.62, 1.22, .04], 0, DARK); box([e, BASE + 2.02, z + .62], [1.05, .07, .66], 0, CONC); box([e, .15, z + .60], [1.0, .16, .62], 0, CONC, true); box([e, .30, z + .42], [.85, .16, .44], 0, CONC, true);
      }
      for (let c = 0; c < n; c++) for (let f = shop ? 1 : 0; f < floors; f++) {
        const x = cx(c), y = fy(f), q = c * 7 + f * 13;
        if (type === 'flat' && f && (c === 0 || c === n - 1 || n > 4 && c === 2)) { // balkon
          box([x, y - .02, z + .52], [1.32, .07, .54], 0, CONC); box([x, y + .52, z + 1.03], [1.32, .50, .025], 47, W); for (const s of [-1, 1]) box([x + s * 1.30, y + .52, z + .52], [.025, .50, .52], 47, W);
          if (!tall) box([x, y + 1.04, z + 1.03], [1.34, .03, .045], 0, METAL);
          if (R(q) > .42) { box([x, y + 1.72, z + 1.02], [1.30, .66, .02], 51, W); for (const s of [-1, 1]) box([x + s * 1.29, y + 1.72, z + .52], [.02, .66, .50], 51, W); if (!tall) box([x, y + 2.41, z + .54], [1.36, .04, .56], 0, METAL); }
        } else if (R(q + 3) > (tall ? .72 : .62)) box([x + 1.05, y + .74, z + .19], [.36, .26, .15], 48, W); // konditsioner
      }
      box([-w / 2 + .16, h / 2, z + .06], [.05, h / 2 - .1, .05], 0, METAL); box([w / 2 - .16, h / 2, z + .06], [.05, h / 2 - .1, .05], 0, METAL);
      if (shop) {
        box([0, BASE + FLOOR + .02, z + .16], [w / 2 + .06, .10, .20], 0, PALE);
        const m = floor(n / 2) || 1, sw = (w - 1.2) / m;
        for (let i = 0; i < m; i++) {
          const x = -w / 2 + .6 + sw * (i + .5), a = min(2.7, sw / 2 - .2), y0 = BASE + 2.36; box([x, y0, z + .15], [a + .05, .37, .06], 0, METAL);
          face([[x - a, y0 - .33, z + .22], [x + a, y0 - .33, z + .22], [x + a, y0 + .33, z + .22], [x - a, y0 + .33, z + .22]], [0, 0, 1], 27, [[0, 1, i], [1, 1, i], [1, 0, i], [0, 0, i]]);
          if ((i + n) % 2) { const y = BASE + 1.95; face([[x - a, y - .42, z + 1.25], [x + a, y - .42, z + 1.25], [x + a, y + .04, z + .10], [x - a, y + .04, z + .10]], [0, .93, .37], 26, W); face([[x - a, y - .60, z + 1.25], [x + a, y - .60, z + 1.25], [x + a, y - .42, z + 1.25], [x - a, y - .42, z + 1.25]], [0, 0, 1], 26, W); }
        }
      }
      if (type !== 'old') { // tomdagi buyumlar
        box([w * .22, h + .55, -z * .3], [.9, .5, .8], 0, CONC); box([-w * .28, h + .40, z * .1], [.35, .36, .35], 0, METAL);
        rod([w * .05, h, -z * .4], [w * .05, h + 2.6, -z * .4], .035, .02, 0, METAL, 5); for (const y of [1.9, 2.2, 2.5]) rod([w * .05 - .45, h + y, -z * .4], [w * .05 + .45, h + y, -z * .4], .012, .012, 0, METAL, 4);
      }
    });
    return { wall, near: [lite[0], lite[1] + more[1]], far: lite, w, d, h, p: tall ? 62 : 42, q: tall ? 92 : 64 };
  };
  // shisha minora: korpus shaderda oynalarga bo'linadi
  const glassy = (w, floors, d, top) => {
    const h = 1 + floors * 3.4, wall = part(() => { box([0, h / 2, 0], [w / 2, h / 2, d / 2], 54, [w / 40, h / 100, d / 40], true); if (top) box([0, h + top / 2, 0], [w * .36, top / 2, d * .36], 54, [w * .72 / 40, (h + top) / 100, d * .72 / 40], true); });
    const near = part(() => {
      box([0, h + .25, 0], [w / 2 + .12, .30, d / 2 + .12], 0, METAL); if (top) box([0, h + top + .2, 0], [w * .36 + .1, .25, d * .36 + .1], 0, METAL);
      box([0, 4.1, d / 2 + 1.6], [w * .26, .16, 1.7], 0, METAL); for (const s of [-1, 1]) rod([s * w * .22, 0, d / 2 + 2.9], [s * w * .22, 4, d / 2 + 2.9], .12, .12, 0, PALE, 10);
      rod([0, h + top, 0], [0, h + top + 9, 0], .12, .04, 0, METAL, 6);
    });
    return { wall, near, far: null, w, d, h: h + top, p: 0, q: 0 };
  };

  // --- daraxtlar: tana, shoxlar va barg to'plamlari (ikki tomoni ko'rinadigan kartalar) ---
  const crown = (seed, n, size, lobes) => part(() => {
    for (let i = 0; i < n; i++) {
      const q = (k) => rnd(seed * 31 + i * 5.3 + k), [c, r] = lobes[i % lobes.length], y = 1 - 2 * (floor(i / lobes.length) + .5) / ceil(n / lobes.length), s = sqrt(max(0, 1 - y * y)), a = i * 2.39996 + q(1), k = .55 + .45 * sqrt(q(2));
      const out = [s * cos(a), y, s * sin(a)], p = out.map((e, d) => c[d] + e * r[d] * k), f = unit(out.map((e, d) => e * .7 + (q(3 + d) - .5) * 1.5)), u = unit(cross(f, unit([q(6) - .5, q(7) - .2, q(8) - .5]))), v = cross(u, f);
      const g = size * (.78 + .5 * q(9)), tile = floor(q(10) * 4), tu = tile % 2 * .5, tv = floor(tile / 2) * .5, dim = mix(.42, 1, (k - .55) / .45 * .45 + (y * .5 + .5) * .55);
      const P = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([e, h]) => p.map((o, d) => o + (u[d] * e + v[d] * h) * g / 2));
      face(P, P.map((o) => unit([0, 1, 2].map((d) => (o[d] - c[d]) / r[d] + (d === 1 ? .25 : 0)))), 45, [[0, 0], [1, 0], [1, 1], [0, 1]].map(([e, h]) => [tu + e * .5, tv + h * .5, dim]));
    }
  });
  const trunk = (h, r, arms) => part(() => {
    spin([[r * 1.7, -.3], [r * 1.15, .22], [r, .7], [r * .82, h]], 44, W, 9);
    for (const [a, y, l, up] of arms) rod([0, y, 0], [cos(a) * l, y + up, sin(a) * l], r * .55, r * .22, 44, W, 6);
  });
  const plane = [[[0, 4.5, 0], [1.7, 1.45, 1.7]], [[.9, 3.9, .5], [1.35, 1.1, 1.35]], [[-.95, 4.0, -.35], [1.35, 1.15, 1.35]], [[.1, 5.3, -.4], [1.15, .95, 1.15]]], poplar = [[[0, 3.4, 0], [.78, 1.7, .78]], [[0, 5.3, 0], [.70, 1.6, .70]], [[.05, 6.9, 0], [.45, 1.15, .45]]], bush = [[[0, .55, 0], [.75, .52, .55]], [[.55, .45, .1], [.55, .42, .5]], [[-.55, .48, -.1], [.55, .45, .5]]];
  const wide = [[[0, 4.9, 0], [2.0, 1.5, 2.0]], [[1.35, 4.2, .7], [1.5, 1.2, 1.5]], [[-1.3, 4.3, -.55], [1.55, 1.25, 1.55]], [[.2, 4.1, -1.35], [1.4, 1.1, 1.4]], [[-.35, 4.35, 1.35], [1.4, 1.1, 1.4]], [[.1, 5.9, -.2], [1.35, 1.0, 1.35]]]; // keksa chinor
  const trees = [
    { trunk: trunk(3.1, .15, [[.4, 2.3, 1.1, 1.5], [2.6, 2.5, 1.15, 1.3], [4.4, 2.2, .9, 1.7]]), leaf: crown(1, 104, 1.22, plane), far: crown(2, 30, 2.0, plane), top: 6.3 },
    { trunk: trunk(5.4, .11, []), leaf: crown(3, 84, .94, poplar), far: crown(4, 26, 1.55, poplar), top: 8 },
    { leaf: crown(5, 40, .66, bush), far: crown(6, 11, 1.15, bush), top: 1.1 },
    { trunk: trunk(3.3, .21, [[.5, 2.2, 1.6, 1.8], [2.7, 2.4, 1.65, 1.7], [4.5, 2.1, 1.5, 1.9], [1.7, 2.6, 1.5, 1.7]]), leaf: crown(7, 150, 1.36, wide), far: crown(8, 42, 2.3, wide), top: 7 }
  ];

  // --- ko'cha chirog'i: poydevor, ingichkalashib boradigan ustun, yoy yelka va yupqa LED bosh bitta silliq sirt ---
  const sweep = (path, seg, kind, col = W) => sheet(seg, path.length - 1, (u, v) => { // path: balandlik, uzoqlik, yarim eni, yarim qalinligi, kesim burchakliligi
    const i = round(v * (path.length - 1)), [y, z, w, h, e = 1] = path[i], a = path[max(0, i - 1)], b = path[min(path.length - 1, i + 1)], l = hypot(b[0] - a[0], b[1] - a[1]) || 1, q = (k) => (abs(k) < 1e-6 ? 0 : sign(k) * abs(k) ** e), s = q(sin(2 * PI * u)) * h;
    return [q(cos(2 * PI * u)) * w, y - s * (b[1] - a[1]) / l, z + s * (b[0] - a[0]) / l];
  }, kind, col);
  const HEAD = [[.35, 0, 0], [.36, .088, .010], [.42, .102, .014], [.84, .102, .014], [.91, .090, .010], [.92, 0, 0]];
  const lamp = (fine) => {
    const n = fine ? 15 : 6, stem = (list) => list.map(([y, r]) => [y, 0, r, r]);
    const foot = stem(fine ? [[-.2, .185], [.028, .185], [.052, .162], [.074, .112], [.115, .100], [.50, .091], [.522, .106], [.562, .106], [.592, .082], [.66, .062], [1.9, .052], [3.28, .042], [3.30, .053], [3.355, .053], [3.375, .041]] : [[-.2, .150], [.085, .102], [.66, .062], [3.3, .043]]);
    const arm = Array.from({ length: n + 1 }, (_, i) => { const a = i / n * 1.43, r = mix(.041, .030, i / n); return [3.4 + .8 * sin(a), -1.15 * (1 - cos(a)), r, r]; });
    const head = [[.10, .034, .032, .9], [.21, .062, .034, .72], [.32, .102, .036, .58], [.45, .122, .037, .5], [.80, .124, .035, .5], [.93, .117, .032, .5], [1.0, .096, .026, .55], [1.035, .060, .015, .7], [1.045, 0, 0]].filter((_, i) => fine || ![1, 4, 7].includes(i)).map(([d, w, h, e]) => [4.192 + d * .0986, -.989 - d, w, h, e]);
    sweep([...foot, ...arm, ...head], fine ? 16 : 6, 53);
    if (fine) sweep(Array.from({ length: 13 }, (_, i) => { const t = i / 12, k = 1 - t; return [k * k * 2.86 + 2 * k * t * 3.70 + t * t * 4.172, -k * t * .06 - t * t * .88, .0125, .0125]; }), 7, 53);
  };

  // --- madrasa: peshtoq, gumbaz, minora ---
  const bulb = curve([[0, 1.5], [.08, 1.64], [.2, 1.74], [.35, 1.68], [.5, 1.46], [.65, 1.12], [.8, .68], [.92, .27], [1, .02]]), dome = [[1.42, 0], [1.42, 1.5], [1.56, 1.56], [1.5, 1.66]];
  for (let i = 0; i <= 26; i++) dome.push([bulb(i / 26), 1.66 + 3.1 * i / 26]);
  // bozor gumbazi: yassiroq, qovurg'ali
  const cap = curve([[0, 1], [.12, .995], [.3, .945], [.5, .84], [.68, .69], [.83, .5], [.94, .27], [1, .015]]), bazaar = [[23, 0], [23, 4.6], [24.2, 4.8], [24.2, 5.3], [23.2, 5.4]];
  for (let i = 0; i <= 18; i++) bazaar.push([23 * cap(i / 18), 5.4 + 15.5 * i / 18]);
  bazaar.push([1.6, 20.95], [1.5, 22.6], [1.75, 22.7], [.9, 23.6], [.02, 24.4]);

  // --- odam: gavda, oyoq va qo'llar egiladi (shaderda), vC = a'zo raqami, mato turi ---
  const person = (style, fine) => part(() => {
    const seg = fine ? 12 : 6, loft = (rings, bone, cloth, at = [0, 0]) => sheet(seg, rings.length - 1, (u, v) => { const [y, a, b, dx = 0, dz = 0] = rings[round(v * (rings.length - 1))], t = 2 * PI * u; return [at[0] + dx + b * cos(t), y, at[1] + dz + a * sin(t)]; }, 58, [bone, cloth, 0]); // x: oldinga, z: yonga
    const dress = style === 1;
    loft(dress ? [[.93, .150, .115], [1.02, .128, .100], [1.16, .150, .112], [1.28, .168, .122], [1.38, .178, .110], [1.45, .120, .085], [1.49, .055, .055]] : [[.86, .160, .110], [.95, .158, .112], [1.05, .150, .105], [1.18, .168, .115], [1.30, .190, .122], [1.40, .200, .108], [1.46, .130, .085], [1.50, .058, .058]], 0, 1);
    if (dress) loft([[1.0, .132, .104], [.90, .165, .130], [.74, .200, .165], [.56, .225, .195], [.44, .235, .205]], 8, 1);
    for (const s of [-1, 1]) {
      const leg = [[.90, .088, .092], [.74, .080, .086], [.56, .062, .068], [.48, .058, .062], [.36, .058, .062], [.20, .044, .048], [.09, .040, .046]];
      loft(leg, s < 0 ? 1 : 2, dress ? 0 : 2, [0, s * .085]); blob([.045, .045, s * .085], [.135, .05, .048], 2.6, 58, [s < 0 ? 1 : 2, 3, 0], fine ? 10 : 6);
      loft([[1.462, .020, .036, 0, -s * .060], [1.445, .044, .050, 0, -s * .036], [1.405, .050, .054, 0, -s * .012], [1.34, .049, .053], [1.24, .043, .046], [1.12, .038, .040], [1.02, .034, .036], [.92, .028, .031]], s < 0 ? 3 : 4, 1, [0, s * .208]); blob([.01, .87, s * .208], [.035, .06, .025], 2, 58, [s < 0 ? 3 : 4, 0, 0], fine ? 8 : 6);
    }
    loft([[1.46, .052, .054], [1.56, .048, .050]], 5, 0, [.008, 0]); blob([.018, 1.635, 0], [.098, .122, .078], 2.1, 58, [5, 0, 0], fine ? 14 : 8); // bosh
    if (style === 2) { sheet(fine ? 14 : 8, 3, (u, v) => { const t = 2 * PI * u, r = [.108, .103, .092, .001][round(v * 3)], y = [1.665, 1.735, 1.755, 1.758][round(v * 3)]; return [.008 + r * cos(t), y, r * .92 * sin(t)]; }, 58, [5, 6, 0]); } // do'ppi
    sheet(fine ? 14 : 8, fine ? 7 : 4, (u, v) => { const t = 2 * PI * u, a = v * (dress ? 2.15 : 1.75), k = dress ? 1.10 : 1.06, back = max(0, -cos(t)); return [-.004 + .103 * k * sin(a) * cos(t) * (cos(t) > .35 && a > 1.05 ? .86 : 1) - .018 * back, 1.642 + .128 * k * cos(a) - (dress ? .10 * back * v : 0), .086 * k * sin(a) * sin(t)]; }, 58, [5, 4, 0]); // soch
  });

  // --- mashina ichida o'tirgan odam: chanoq y = .90 da, oldi +x ---
  const lean = (y) => -max(0, y - .9) * .06;
  const torso = part(() => { const rings = [[.84, .14, .10], [.95, .158, .112], [1.05, .150, .105], [1.18, .168, .115], [1.30, .190, .122], [1.40, .200, .108], [1.46, .130, .085], [1.50, .058, .058]]; sheet(14, rings.length - 1, (u, v) => { const [y, a, b] = rings[round(v * (rings.length - 1))], t = 2 * PI * u; return [lean(y) + b * cos(t), y, a * sin(t)]; }, 58, [0, 1, 0]); rod([lean(1.46), 1.46, 0], [-.01, 1.57, 0], .052, .047, 58, [0, 0, 0], 10); });
  const legs = (skirt) => part(() => { const c = skirt ? 1 : 2; for (const s of [-1, 1]) { rod([-.01, .90, s * .09], [.40, .93, s * .12], .088, .062, 58, [0, c, 0], 10); blob([.40, .93, s * .12], [.064, .064, .064], 2, 58, [0, c, 0], 10); rod([.40, .93, s * .12], [.64, .56, s * .12], .060, .042, 58, [0, c, 0], 10); blob([.70, .54, s * .12], [.11, .045, .052], 2.6, 58, [0, 3, 0], 10); } blob([-.02, .89, 0], [.13, .10, .17], 2.4, 58, [0, c, 0], 12); });
  const sitHead = (style) => part(() => { const dress = style === 1; blob([.018, 1.635, 0], [.098, .122, .078], 2.1, 58, [5, 0, 0], 18); for (const s of [-1, 1]) blob([.01, 1.63, s * .08], [.018, .03, .012], 2, 58, [0, 0, 0], 8); blob([.115, 1.622, 0], [.018, .024, .016], 2, 58, [0, 0, 0], 8);
    if (style === 2) sheet(14, 3, (u, v) => { const t = 2 * PI * u, r = [.108, .103, .092, .001][round(v * 3)], y = [1.665, 1.735, 1.755, 1.758][round(v * 3)]; return [.008 + r * cos(t), y, r * .92 * sin(t)]; }, 58, [5, 6, 0]);
    sheet(16, 8, (u, v) => { const t = 2 * PI * u, a = v * (dress ? 2.15 : 1.75), k = dress ? 1.10 : 1.06, back = max(0, -cos(t)); return [-.004 + .103 * k * sin(a) * cos(t) * (cos(t) > .35 && a > 1.05 ? .86 : 1) - .018 * back, 1.642 + .128 * k * cos(a) - (dress ? .10 * back * v : 0), .086 * k * sin(a) * sin(t)]; }, 58, [5, 4, 0]); });
  const bone = (r0, r1, cloth) => part(() => { sheet(10, 1, (u, v) => { const r = mix(r0, r1, v), t = 2 * PI * u; return [v, 1 + r * cos(t), r * sin(t)]; }, 58, [0, cloth, 0]); for (const [x, r] of [[0, r0], [1, r1]]) sheet(10, 4, (u, v) => { const t = 2 * PI * u, a = PI * v; return [x + r * 2.2 * cos(a), 1 + r * sin(a) * cos(t), r * sin(a) * sin(t)]; }, 58, [0, cloth, 0]); });
  const sit = { torso, legs: [legs(false), legs(true)], head: [0, 1, 2].map(sitHead), upper: bone(.050, .040, 1), fore: bone(.040, .028, 1), hand: part(() => { blob([.5, 1, 0], [.62, .022, .040], 2.4, 58, [0, 0, 0], 10); }) };
  // yuklar: (0,0,0) tagining markazi
  const cargo = {
    case: part(() => { slab([0, .28, 0], [.20, .28, .11], .05, 58, [0, 1, 0], 24); for (const s of [-1, 1]) rod([s * .07, .55, 0], [s * .07, .70, 0], .012, .012, 58, [0, 4, 0], 6); rod([-.07, .70, 0], [.07, .70, 0], .016, .016, 58, [0, 4, 0], 6); for (const s of [-1, 1]) blob([s * .14, .02, 0], [.035, .03, .05], 2, 58, [0, 4, 0], 8); box([0, .28, 0], [.205, .02, .115], 58, [0, 4, 0]); }),
    bag: part(() => { slab([0, .16, 0], [.24, .16, .12], .09, 58, [0, 1, 0], 24); rod([-.10, .30, 0], [-.05, .40, 0], .014, .014, 58, [0, 4, 0], 6); rod([-.05, .40, 0], [.05, .40, 0], .014, .014, 58, [0, 4, 0], 6); rod([.05, .40, 0], [.10, .30, 0], .014, .014, 58, [0, 4, 0], 6); }),
    basket: part(() => { sheet(18, 3, (u, v) => { const t = 2 * PI * u, r = [.13, .17, .19, .20][round(v * 3)]; return [r * cos(t), v * .20, r * .75 * sin(t)]; }, 58, [0, 1, 0]); for (const [x, z] of [[-.08, -.04], [0, .05], [.08, -.02], [-.02, -.06], [.05, .06]]) blob([x, .21, z], [.04, .05, .04], 2, 58, [0, 0, 0], 8); }),
    pot: part(() => { sheet(20, 4, (u, v) => { const t = 2 * PI * u, r = [.12, .20, .22, .21, .17][round(v * 4)]; return [r * cos(t), v * .24, r * sin(t)]; }, 58, [0, 4, 0]); blob([0, .25, 0], [.18, .05, .18], 2, 58, [0, 4, 0], 16); blob([0, .31, 0], [.03, .025, .03], 2, 58, [0, 3, 0], 8); }),
    dutar: part(() => { blob([0, .17, 0], [.13, .17, .075], 2, 58, [0, 1, 0], 14); rod([0, .30, 0], [0, .86, 0], .018, .014, 58, [0, 1, 0], 8); blob([0, .88, 0], [.03, .045, .02], 2.4, 58, [0, 3, 0], 8); rod([0, .08, .078], [0, .84, .022], .003, .003, 58, [0, 3, 0], 4); }),
    tub: part(() => { box([0, -.01, 0], [.27, .01, .66], 58, [0, 3, 0]); box([.28, .15, 0], [.012, .15, .66], 58, [0, 3, 0]); box([-.28, .11, 0], [.012, .11, .66], 58, [0, 3, 0]); for (const s of [-1, 1]) box([0, .14, s * .67], [.28, .14, .012], 58, [0, 3, 0]); })
  };

  const RED = [.62, .035, .025], WHITE = [.78, .78, .76], ORANGE = [.85, .20, .02], WOOD = [.34, .20, .10], GREEN = [.05, .16, .10], BLACK = [.03, .03, .032];
  const catalog = {
    rnd, trees, BASE, FLOOR,
    front: [house(5, 3, 9, 'flat'), house(5, 2, 8, 'shop'), house(3, 2, 8, 'old'), house(4, 3, 9, 'shop'), house(4, 2, 8, 'flat'), house(5, 3, 9, 'brick')],
    back: [house(6, 4, 10, 'flat'), house(4, 5, 11, 'brick'), house(5, 4, 10, 'brick')],
    tall: [house(7, 9, 12, 'flat'), house(5, 12, 13, 'flat'), house(9, 9, 12, 'flat')], glass: [glassy(24, 15, 20, 0), glassy(20, 22, 20, 7), glassy(30, 10, 18, 0), glassy(17, 28, 17, 5)],
    quad: part(() => sheet(1, 1, (u, v) => [2 * u - 1, 2 * v - 1, 0], 20)),
    fence: part(() => { box([0, .75, 0], [5, .95, .10], 49, W, true); for (let i = -2; i <= 2; i++) box([i * 2.45, .85, 0], [.16, 1.07, .16], 0, PALE, true); box([0, 1.74, 0], [5.05, .05, .16], 0, PALE); }),
    portal: part(() => slab([0, 2.5, 0], [1.95, 2.5, .7], .06, 23, [.195, .5, .105], 28)), wing: part(() => slab([0, 1.35, 0], [1.7, 1.35, .7], .06, 23, [.17, .27, .046], 28)),
    dome: part(() => spin(dome, 24, [0, .16, 0], 60)), tower: part(() => spin([[.52, 0], [.34, 6.6], [.54, 6.8], [.54, 7.05], [.28, 7.1], [.26, 7.9], [.36, 7.95], [.30, 8.3], [.14, 8.7], [.01, 9]], 25, [0, .71, 0], 24)),
    bazaar: part(() => spin(bazaar, 24, [1, .54, 1], 72)),
    pole: part(() => lamp(true)), poleFar: part(() => lamp(false)), bulb: part(() => sweep(HEAD.map(([d, w, h]) => [4.192 + d * .0986 - .032, -.989 - d, w, h, .5]), 12, 11)),
    cone: part(() => sheet(40, 1, (u, v) => { const r = mix(2.9, .12, v), a = 2 * PI * u; return [r * 1.15 * cos(a) + .5 * (1 - v), 4.18 * v, r * .92 * sin(a) - 1.62 - .05 * (1 - v)]; }, 28)), // tunda chiroq nuri havoda
    under: part(() => face([[-2.8, .016, -1.4], [2.8, .016, -1.4], [2.8, .016, 1.4], [-2.8, .016, 1.4]], [0, 1, 0], 8, W)), pool: part(() => face([[1.6, .02, -4], [22, .02, -4], [22, .02, 4], [1.6, .02, 4]], [0, 1, 0], 9, W)), // mashina ostidagi soya va faralar shu'lasi
    garage: part(() => { // bosh sahifa maydonchasi. +X: orqa tomon (kameradan uzoq), +Z: o'ng
      const FL = [.27, .27, .25], LINE = [.13, .13, .12], POST = [.10, .11, .12], DK = [.035, .037, .045], YEL = [.85, .50, .02], WHT = [.75, .77, .80], ROOF = [.20, .05, .03], WALL = [.50, .42, .28];
      box([0, .004, 0], [24, .006, 24], 0, FL);
      for (let k = -7; k <= 7; k++) { box([k * 3.3, .0125, 0], [.025, .003, 24], 0, LINE); box([0, .0125, k * 3.3], [24, .003, .025], 0, LINE); }
      for (const s of [-1, 1]) box([0, .02, s * 2.6], [3.6, .003, .06], 0, YEL); box([3.6, .02, 0], [.06, .003, 2.66], 0, YEL);
      // panjara: orqa va yon tomonlar
      const rail = (x0, z0, x1, z1) => { const n = Math.ceil(hypot(x1 - x0, z1 - z0) / 2.2); for (let i = 0; i <= n; i++) { const x = mix(x0, x1, i / n), z = mix(z0, z1, i / n); rod([x, 0, z], [x, 1.55, z], .05, .05, 0, POST, 6); } for (const y of [.45, .95, 1.45]) rod([x0, y, z0], [x1, y, z1], .028, .028, 0, POST, 5); };
      rail(15, -20, 15, 20); rail(-4, -20, 15, -20); rail(-4, 20, 15, 20);
      // chiroq minoralari
      for (const s of [-1, 1]) { const x = 3.2, z = s * 7.4; for (const [dx, dz] of [[.35, 0], [-.2, .3], [-.2, -.3]]) rod([x + dx, 0, z + dz], [x, .75, z], .03, .03, 0, DK, 5); rod([x, .7, z], [x, 1.15, z], .035, .035, 0, DK, 6); box([x, 1.34, z], [.14, .2, .34], 0, DK); box([x - .15, 1.34, z], [.012, .16, .29], 0, [3.2, 3.1, 2.8]); }
      // bayroq
      rod([9.5, 0, 8.8], [9.5, 4.3, 8.8], .045, .03, 0, WHT, 6); for (let i = 0; i < 14; i++) { const u = i / 14, w = .15 + .72 * sin(PI * min(1, u * .92 + .08)); box([9.5, 1.3 + u * 2.9, 8.8 + .05 + w / 2], [.015, .108, w / 2], 0, i > 4 && i < 9 ? DK : [1.5, .85, .02]); }
      // ayvon (chap orqada)
      box([11.5, 1.6, -13.5], [2.2, 1.6, 3.2], 0, WALL); box([11.5, 3.3, -13.5], [2.7, .14, 3.7], 0, ROOF); box([11.5, 3.6, -13.5], [1.9, .18, 2.9], 0, ROOF); for (const z of [-15, -13.5, -12]) box([9.28, 1.3, z], [.02, .65, .5], 0, DK); box([9.25, 2.55, -13.5], [.03, .3, 2.6], 0, YEL);
      // zaryad ustuni
      box([9, .8, 4.4], [.18, .8, .28], 0, WHT); box([8.81, 1.2, 4.4], [.012, .22, .18], 0, DK); box([8.8, .55, 4.4], [.012, .08, .2], 0, [.1, 1.6, .6]);
    }),
    highway: part(() => { const G = [.035, .09, .02], A = [.045, .047, .052], Wt = [.7, .72, .74], Y = [.85, .5, .02], Rl = [.35, .37, .4];
      box([0, -.03, 0], [20, .02, 80], 0, G); box([0, -.004, 0], [20, .01, 11], 0, A);
      for (const z of [-5, 0, 5]) for (const x of [-15, -5, 5, 15]) box([x, .008, z], [2.4, .004, .09], 0, Wt);
      for (const s of [-1, 1]) { box([0, .008, s * 10], [20, .004, .12], 0, Y); box([0, .62, s * 10.9], [20, .16, .07], 0, Rl); for (let x = -18; x < 20; x += 8) box([x, .3, s * 10.95], [.07, .34, .07], 0, Rl); }
      box([0, 3.5, 13], [.1, 3.5, .1], 0, Rl); box([0, 7, 12], [.12, .1, 1.2], 0, Rl); }),
    gate: part(() => { const R = [.55, .03, .02], Wt = [.8, .8, .8]; for (const s of [-1, 1]) box([0, 2.8, s * 11], [.25, 2.8, .25], 0, R); box([0, 5.6, 0], [.3, .5, 11.2], 0, R); for (let z = -10; z <= 10; z += 2) { box([0, 5.6, z], [.32, .25, .5], 0, Wt); box([0, .012, z], [.5, .004, .5], 0, Wt); } }),
    station: part(() => { const B = [.02, .2, .55], Wt = [.75, .77, .8], D = [.04, .04, .05]; box([0, 3.4, 0], [3.4, .22, 1.8], 0, Wt); box([0, 3.4, 0], [3.45, .08, 1.85], 0, B); for (const s of [-3, 3]) box([s, 1.7, 0], [.12, 1.7, .12], 0, Wt); for (const s of [-1.3, 1.3]) { box([s, .75, 0], [.34, .75, .26], 0, B); box([s, 1.15, -.27], [.22, .2, .02], 0, D); box([s, 1.65, 0], [.38, .1, .3], 0, Wt); } box([0, .06, 0], [2.4, .06, .6], 0, D); }),
    tow: part(() => { // DAF LF avtovoz (evakuator): oq kabina, ko'k chiziq, past platforma, platformada mashina. Oldi +x
      const WH = [.93, .93, .92], BL = [.12, .32, .72], DK = [.07, .07, .08], MT = [.36, .37, .40], RB = [.04, .04, .045];
      box([2.35, 1.75, 0], [1.08, 1.02, 1.12], 0, WH); // kabina
      box([3.38, 1.12, 0], [.52, .42, 1.02], 0, WH); // kapot
      box([3.42, 2.05, 0], [.05, .42, .92], 47, W); // old oyna
      box([2.35, 2.66, 0], [1.02, .08, 1.00], 0, BL); // tom
      box([2.35, 1.72, 0], [1.1, .1, 1.14], 0, BL); // ko'k chiziq
      box([.9, .68, 0], [4.0, .14, .48], 0, DK); // rama
      box([-1.1, 1.34, 0], [3.9, .09, 1.18], 0, MT); // platforma
      for (const z of [-1.1, 1.1]) box([-1.1, 1.62, z], [3.9, .2, .05], 0, DK); // platforma relslari
      box([-4.85, 1.2, 0], [.25, .02, 1.02], 0, MT); // trap
      box([-1.25, 2.0, 0], [2.0, .48, .92], 0, [.62, .08, .07]); // tashilayotgan mashina korpusi
      box([-1.35, 2.58, 0], [1.05, .34, .8], 0, [.2, .2, .22]); // mashina kabinasi
      for (const x of [-2.9, -.7, 2.35]) for (const z of [-1.12, 1.12]) box([x, .5, z], [.5, .5, .16], 0, RB); // g'ildiraklar
      box([2.35, .6, 0], [.25, .2, .2], 0, DK); // bampyer ostida
    }),
    charger: part(() => { const G = [.01, .35, .09], Wt = [.75, .77, .8], D = [.03, .03, .04], Y = [.9, .65, .02]; box([0, 3.3, 0], [3.2, .18, 1.7], 0, Wt); box([0, 3.3, 0], [3.25, .07, 1.75], 0, G); for (const s of [-2.9, 2.9]) box([s, 1.65, 0], [.11, 1.65, .11], 0, Wt); for (const s of [-1.3, 1.3]) { box([s, .8, 0], [.28, .8, .2], 0, Wt); box([s, 1.62, 0], [.3, .06, .22], 0, G); box([s, 1.2, -.21], [.19, .2, .015], 0, D); box([s, .75, -.21], [.07, .1, .015], 0, G); } box([0, 3.75, -1.6], [.9, .3, .08], 0, G); rod([.14, 3.98, -1.7], [-.1, 3.73, -1.7], .07, .05, 0, Y); rod([-.1, 3.73, -1.7], [.1, 3.75, -1.7], .05, .05, 0, Y); rod([.1, 3.75, -1.7], [-.14, 3.5, -1.7], .05, .02, 0, Y); box([0, .05, 0], [2.3, .05, .55], 0, D); }),
    cable: part(() => { box([.5, 0, 0], [.5, .028, .028], 0, [.012, .012, .014]); }),
    metro: part(() => { const St = [.55, .5, .4], B = [.02, .12, .5], D = [.02, .02, .025], Wt = [.8, .8, .82]; box([0, 1.4, -1.0], [1.5, 1.4, .25], 0, St); for (const s of [-1.4, 1.4]) box([s, 1.4, 0], [.18, 1.4, 1.2], 0, St); box([0, 2.95, 0], [1.9, .18, 1.6], 0, B); box([0, .9, -.7], [1.1, .9, .04], 0, D); box([0, 3.55, 1.3], [.55, .42, .08], 0, B); for (const s of [-.28, .28]) box([s, 3.55, 1.4], [.06, .28, .02], 0, Wt); box([-.14, 3.66, 1.4], [.06, .14, .02], 0, Wt); box([.14, 3.66, 1.4], [.06, .14, .02], 0, Wt); box([0, 3.54, 1.4], [.06, .1, .02], 0, Wt); }),
    spoiler: part(() => { const D = [.012, .012, .015]; box([0, .14, 0], [.16, .022, .74], 0, D); for (const s of [-.5, .5]) box([.04, .05, s], [.04, .09, .03], 0, D); for (const s of [-.75, .75]) box([0, .13, s], [.19, .07, .018], 0, D); }),
    siren: part(() => { box([0, 0, -.22], [.14, .07, .2], 0, [.8, .02, .02]); box([0, 0, .22], [.14, .07, .2], 0, [.02, .08, .8]); box([0, -.06, 0], [.17, .025, .48], 0, [.05, .05, .06]); }),
    sign: part(() => { blob([0, 0, 0], [.092, .075, .28], 5, 29, W, 36); slab([0, -.082, 0], [.062, .016, .22], .012, 0, [.010, .010, .012], 12); }), // TAKSI belgisi
    flock: part(() => { for (const [x, y, z, a] of [[0, 0, 0, 0], [1.6, .5, 1.1, 1], [-1.5, .3, 1.3, 2], [3.1, .9, 2.4, 3], [-3.0, .8, 2.7, 4], [.4, 1.2, 3.4, 5]]) for (const s of [-1, 1]) face([[x, y, z - .16], [x + s * .75, y, z + .10], [x + s * .75, y, z + .22], [x, y, z + .20]], [0, 1, 0], 52, [[0, a, 0], [1, a, 0], [1, a, 0], [0, a, 0]]); }),

    // --- yo'l jihozlari ---
    signalA: part(() => { rod([0, -.1, 0], [0, 3.5, 0], .062, .055, 0, METAL, 10); box([0, 3.0, .02], [.20, .52, .02], 0, BLACK); box([0, 3.0, .11], [.145, .45, .08], 0, BLACK); }),
    signalB: part(() => { rod([0, -.1, 0], [0, 6.1, 0], .11, .085, 0, METAL, 12); rod([0, 5.75, 0], [-5.4, 6.15, 0], .07, .045, 0, METAL, 8); for (const [x, y] of [[0, 2.9], [-5.1, 5.65]]) { box([x, y, .11], [.22, .56, .02], 0, WHITE); box([x, y, .13], [.20, .54, .02], 0, BLACK); box([x, y, .21], [.145, .45, .08], 0, BLACK); } }),
    lens: part(() => { for (let i = 0; i < 3; i++) { const y = .285 * (1 - i); face([[-.115, y - .115, 0], [.115, y - .115, 0], [.115, y + .115, 0], [-.115, y + .115, 0]], [0, 0, 1], 55, [[-1, -1, i], [1, -1, i], [1, 1, i], [-1, 1, i]]); sheet(10, 1, (u, v) => { const a = -.25 + (PI + .5) * u; return [.12 * cos(a), y + .12 * sin(a), .13 * v]; }, 0, BLACK); } }),
    rail: part(() => { rod([-2, .98, 0], [2, .98, 0], .034, .034, 53, W, 6); box([0, .16, 0], [2, .025, .025], 53, W); for (let i = -2; i <= 2; i++) box([i * .8, .48, 0], [.016, .50, .016], 53, W); for (const s of [-1.98, 1.98]) box([s, .5, 0], [.05, .56, .05], 53, W); }),
    radar: part(() => { rod([0, -.1, 0], [0, 3.6, 0], .06, .05, 0, METAL, 10); box([0, 3.75, .05], [.20, .17, .26], 0, WHITE); box([0, 3.75, .32], [.14, .11, .02], 0, BLACK); }),
    stopSign: part(() => { rod([0, -.1, 0], [0, 2.7, 0], .035, .035, 0, METAL, 8); box([0, 2.35, .04], [.26, .34, .015], 59, [0, 0, 9]); }),
    shelter: part(() => { // bekat
      for (const x of [-1.9, 1.9]) for (const z of [-.75, .55]) box([x, 1.2, z], [.045, 1.25, .045], 0, METAL); box([0, 2.48, -.05], [2.2, .06, 1.0], 0, [.10, .20, .34]);
      face([[-1.85, .35, -.74], [1.85, .35, -.74], [1.85, 2.2, -.74], [-1.85, 2.2, -.74]], [0, 0, 1], 59, [[0, 1, 0], [1, 1, 0], [1, 0, 0], [0, 0, 0]]); box([0, 1.28, -.78], [1.86, .95, .02], 0, METAL); box([0, .48, -.42], [1.5, .035, .20], 0, WOOD); for (const x of [-1.2, 1.2]) box([x, .24, -.42], [.03, .24, .16], 0, METAL);
    }),
    bench: part(() => { for (let i = 0; i < 3; i++) box([0, .46, -.14 + i * .14], [.85, .022, .055], 0, WOOD); for (let i = 0; i < 2; i++) box([0, .66 + i * .15, -.25 - i * .03], [.85, .055, .018], 0, WOOD); for (const s of [-.7, .7]) { box([s, .22, 0], [.03, .24, .2], 0, BLACK); box([s, .62, -.27], [.025, .22, .02], 0, BLACK); } }),
    bin: part(() => { spin([[.20, 0], [.24, .72], [.265, .74], [.265, .80], [.22, .80], [.20, .30], [.01, .30]], 0, GREEN, 14); }),
    trafficCone: part(() => { box([0, .02, 0], [.19, .02, .19], 0, ORANGE, true); for (const [a, b, c] of [[0, .28, ORANGE], [.28, .46, WHITE], [.46, .58, ORANGE], [.58, .68, WHITE], [.68, .76, ORANGE]]) rod([0, .03 + a * .92, 0], [0, .03 + b * .92, 0], .135 * (1 - a * 1.12), .135 * (1 - b * 1.12), 0, c, 12); }),
    crate: part(() => { box([0, .3, 0], [.32, .3, .26], 0, [.42, .28, .15]); box([0, .3, 0], [.325, .035, .265], 0, [.55, .45, .3]); }), barrier: part(() => { box([0, .85, 0], [1.2, .14, .03], 60, W); box([0, .45, 0], [1.2, .11, .03], 60, W); for (const s of [-1, 1]) { box([s, .5, 0], [.03, .5, .03], 0, METAL); box([s, .02, 0], [.05, .02, .35], 0, METAL); } }),
    board: part(() => { rod([0, -.2, 0], [0, 4.2, 0], .17, .15, 0, METAL, 12); box([0, 5.7, 0], [3.15, 1.62, .10], 0, METAL); for (const s of [-1, 1]) face([[-3 * s, 4.2, .11 * s], [3 * s, 4.2, .11 * s], [3 * s, 7.2, .11 * s], [-3 * s, 7.2, .11 * s]], [0, 0, s], 59, [[0, 1, 1], [1, 1, 1], [1, 0, 1], [0, 0, 1]]); }),
    stall: part(() => { for (const x of [-2.4, 2.4]) for (const z of [-1.3, 1.3]) rod([x, 0, z], [x, 2.5, z], .035, .035, 0, METAL, 6); const y = 2.45; face([[-2.7, y, 1.7], [2.7, y, 1.7], [2.7, y + .65, 0], [-2.7, y + .65, 0]], [0, .93, .37], 26, W); face([[2.7, y, -1.7], [-2.7, y, -1.7], [-2.7, y + .65, 0], [2.7, y + .65, 0]], [0, .93, -.37], 26, W); for (const z of [1.7, -1.7]) face([[-2.7, y - .22, z], [2.7, y - .22, z], [2.7, y, z], [-2.7, y, z]], [0, 0, sign(z)], 26, W); box([0, .42, -.6], [2.2, .04, .5], 0, WOOD); for (const x of [-2, 0, 2]) box([x, .2, -.6], [.04, .22, .4], 0, WOOD); }), // qovun-tarvuz rastasi
    melon: part(() => blob([0, 0, 0], [.19, .165, .165], 2, 62, W, 14)), melonFar: part(() => blob([0, 0, 0], [.19, .165, .165], 2, 62, W, 7)),
    ramp: part(() => { const w = 2.4, l = 9, h = 1.25, n = 9, y = (k) => h * (k / n) ** 1.35, x = (k) => -l + l * k / n; for (let k = 0; k < n; k++) { const s = unit([-(y(k + 1) - y(k)), l / n, 0]); face([[x(k), y(k), w], [x(k + 1), y(k + 1), w], [x(k + 1), y(k + 1), -w], [x(k), y(k), -w]], s, 60, [[-1, 0, 0], [1, 0, 0], [1, 1, 0], [-1, 1, 0]]); for (const q of [-1, 1]) face([[x(k), 0, q * w], [x(k + 1), 0, q * w], [x(k + 1), y(k + 1), q * w], [x(k), y(k), q * w]], [0, 0, q], 0, METAL); } face([[0, 0, -w], [0, h, -w], [0, h, w], [0, 0, w]], [1, 0, 0], 0, METAL); }),
    helm: part(() => { // rul: X o'qi haydovchi tomonga qaragan
      const D = [.030, .030, .032], M = [.20, .20, .21]; sheet(44, 10, (u, v) => { const a = 2 * PI * u, b = 2 * PI * v, r = .172 + .0145 * cos(b); return [.0145 * sin(b), r * sin(a), r * cos(a)]; }, 0, D); slab([-.012, 0, 0], [.028, .052, .062], .022, 0, D, 20); slab([-.043, .002, 0], [.004, .015, .020], .0035, 0, M, 12);
      for (const [a, w] of [[.14, .020], [PI - .14, .020], [-PI / 2 - .42, .015], [-PI / 2 + .42, .015]]) { const c = [cos(a), sin(a)], n = 8; for (const s of [-1, 1]) face([[-.018 + s * .008, .045 * c[1] - w * c[0], .045 * c[0] + w * c[1]], [-.002 + s * .007, .166 * c[1] - w * .8 * c[0], .166 * c[0] + w * .8 * c[1]], [-.002 + s * .007, .166 * c[1] + w * .8 * c[0], .166 * c[0] - w * .8 * c[1]], [-.018 + s * .008, .045 * c[1] + w * c[0], .045 * c[0] - w * c[1]]], [s, 0, 0], 0, D); }
      rod([.01, 0, 0], [.30, 0, 0], .030, .034, 0, D, 12);
    }),
    ring: part(() => { const n = 40; for (let i = 0; i < n; i++) { const a = i / n, b = (i + 1) / n, p = (u, y) => [cos(2 * PI * u), y, sin(2 * PI * u)]; face([p(a, 0), p(b, 0), p(b, 1), p(a, 1)], [cos(2 * PI * a), 0, sin(2 * PI * a)], 10, [[a, 0, 0], [b, 0, 0], [b, 1, 0], [a, 1, 0]]); } }), // manzil belgisi
    fountain: part(() => { spin([[6.2, 0], [6.2, .55], [5.8, .6], [5.7, .3]], 0, PALE, 48); spin([[.9, .2], [.55, 1.2], [1.9, 1.75], [1.8, 1.85], [.4, 1.55], [.35, 2.5], [.95, 2.9], [.9, 2.98], [.05, 2.8]], 0, PALE, 28); }), basin: part(() => sheet(48, 1, (u, v) => [5.9 * v * cos(2 * PI * u), .42, 5.9 * v * sin(2 * PI * u)], 57)),
    arch: part(() => { for (let i = 0; i < 8; i++) { const x = (i - 3.5) * 3.4; rod([x, 0, 0], [x, 8.6, 0], .42, .36, 0, WHITE, 16); box([x, .2, 0], [.62, .22, .62], 0, PALE, true); box([x, 8.75, 0], [.60, .20, .60], 0, WHITE); } box([0, 9.35, 0], [12.9, .45, .75], 0, WHITE); box([0, 9.95, 0], [13.3, .14, .95], 0, PALE); }), // ustunli arka
    telecom: part(() => { // teleminora: uchta oyoq, tana, ikki qavatli aylanma qism, antenna
      for (let i = 0; i < 3; i++) { const a = i * 2 * PI / 3 + PI, c = cos(a), s = sin(a); rod([c * 26, 0, s * 26], [c * 3.2, 62, s * 3.2], 3.0, 1.9, 0, PALE, 12); }
      spin([[7, 0], [5.6, 20], [4.6, 60], [4.2, 92], [9.5, 97], [10.4, 100], [10.4, 104], [8, 107], [4, 109], [3.4, 126], [6.4, 129], [6.8, 132], [5.2, 135], [2.6, 137]], 0, PALE, 28); spin([[10.6, 100.4], [10.6, 103.6]], 0, [.10, .15, .20], 28); spin([[2.4, 137], [1.9, 158], [1.3, 172], [.5, 196], [.05, 204]], 60, [2, 1, 1], 14);
    }),
    clock: part(() => { box([0, 13, 0], [3.4, 13, 3.4], 0, [.60, .53, .42], true); box([0, 26.3, 0], [3.9, .35, 3.9], 0, PALE); box([0, 28.4, 0], [2.7, 1.9, 2.7], 0, [.60, .53, .42]); spin([[3.4, 30.3], [2.2, 32], [.2, 36], [.02, 38]], 46, W, 8); for (const [n, u] of [[[0, 0, 1], [1, 0, 0]], [[0, 0, -1], [-1, 0, 0]], [[1, 0, 0], [0, 0, -1]], [[-1, 0, 0], [0, 0, 1]]]) face([[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => [n[0] * 3.46 + u[0] * a * 2.3, 22 + b * 2.3, n[2] * 3.46 + u[2] * a * 2.3]), n, 63, [[-1, -1, 0], [1, -1, 0], [1, 1, 0], [-1, 1, 0]]); }),
    sit, cargo,
    people: [0, 1, 2].map((s) => ({ near: person(s, true), far: person(s, false) }))
  };
  for (const k of ['portal', 'wing', 'dome', 'tower', 'bazaar', 'sign', 'flock', 'lens', 'stopSign', 'shelter', 'board', 'barrier', 'melon', 'melonFar', 'ramp', 'basin', 'telecom', 'clock', 'ring']) catalog[k].rare = true; // kam uchraydigan turlar alohida shaderda
  for (const g of catalog.glass) g.wall.glass = true;
  return catalog;
})();
