'use strict';
// Odamlar shakli: bosh, yuz, soch, kiyim, qo'l va oyoq. x oldinga, y tepaga, z yonga; bo'y 1,76 m.
// vC = [suyak, mato, 0]. Suyak: 0 gavda, 1-2 oyoq, 3-4 qo'l, 5 bosh, 8 etak (egilishi VS_FOLK da).
// Mato: 0 teri, 1 ustki kiyim, 2 shim, 3 poyabzal, 4 soch, 6 do'ppi, 7 ko'z, 8 ro'mol, 9 oq yoqa.
const Folk = (() => {
  const { PI, sin, cos, abs, sign, min, max, round, exp, mix, clamp, ease, part, sheet, blob, curve } = T3, KIND = 58;
  // qiyofalar: 0 yigit, 1 atlas ko'ylakli qiz, 2 do'ppili kishi, 3 zamonaviy ayol, 4 kostyumli kishi, 5 ro'molli buvi
  const FEMALE = [false, true, false, true, false, true], q = (k, e) => (abs(k) < 1e-6 ? 0 : sign(k) * abs(k) ** e), bell = (x, w) => exp(-(x * x) / (w * w));

  // halqalardan silliq quvur. Halqa: [y, yon yarim en, oldi, orqasi, dx, dz]
  const tube = (rings, seg, rows, bone, cloth, e = 1, x0 = 0, z0 = 0, id = 0) => {
    const n = rings.length - 1, f = [0, 1, 2, 3, 4, 5].map((k) => curve(rings.map((r, i) => [i, r[k] || 0])));
    sheet(seg, rows, (u, v) => { const i = v * n, t = 2 * PI * u + PI, c = cos(t), s = sin(t); return [x0 + f[4](i) + max(.0005, c > 0 ? f[2](i) : f[3](i)) * q(c, e), f[0](i), z0 + f[5](i) + max(.0005, f[1](i)) * q(s, e)]; }, KIND, [bone, cloth, id]);
  };

  // --- bosh: [y, yuz oldi, ensa, yarim en] ---
  const SKULL = [[1.520, .030, .004, .010], [1.525, .066, .026, .027], [1.536, .080, .044, .038], [1.556, .084, .058, .0475], [1.575, .086, .069, .0550], [1.595, .087, .078, .0620], [1.615, .087, .086, .0675], [1.635, .086, .092, .0715], [1.655, .087, .097, .0738], [1.675, .088, .1005, .0752], [1.695, .0865, .101, .0755], [1.715, .080, .097, .0730], [1.733, .067, .086, .0650], [1.747, .049, .066, .0500], [1.756, .026, .039, .0290], [1.760, .001, .001, .001]];
  const [FX, BX, WZ] = [1, 2, 3].map((k) => curve(SKULL.map((r) => [r[0], r[k]])));
  // jag' chizig'i: iyakdan quloq ostiga qarab ko'tariladi, ensada bo'yinga ulanadi
  const JAW = curve([[0, 0], [.55, .002], [.95, .013], [1.35, .034], [1.75, .052], [2.3, .056], [PI, .056]]), jawY = (y, t) => { const a = abs(((t + PI) % (2 * PI) + 2 * PI) % (2 * PI) - PI); return y >= 1.630 ? y : y + JAW(a) * ease(1.630, 1.520, y); };
  const skull = (y, t, off, girl) => { const Y = clamp(y, 1.520, 1.760), c = cos(t), s = sin(t), jaw = girl ? mix(.88, 1, ease(1.53, 1.64, Y)) : 1, e = mix(1.08, .93, ease(1.545, 1.64, Y)); return [(c > 0 ? FX(Y) * (girl ? .985 : 1) : BX(Y)) * q(c, e) + off * c, y, WZ(Y) * jaw * q(s, e) + off * s]; };
  const unjaw = (y, t) => { if (y >= 1.630) return y; let a = 1.520, b = 1.630; for (let i = 0; i < 14; i++) { const m = (a + b) / 2; if (jawY(m, t) < y) a = m; else b = m; } return b; }; // jawY ning teskarisi
  const face = (p, girl) => { // yuz bo'rtmalari: burun, qosh usti, ko'z chuqurchasi, yonoq, lab, iyak
    const [x, y, z] = p, a = abs(z); if (x < .02) return p; let d = 0;
    const nose = y > 1.6095 ? mix(girl ? .0165 : .0200, .0026 * ease(1.700, 1.672, y), ease(1.612, 1.664, y)) : (girl ? .0165 : .0200) * ease(1.5955, 1.6095, y);
    d += nose * exp(-((a / mix(girl ? .0118 : .0132, girl ? .0070 : .0080, ease(1.606, 1.632, y))) ** 2)); d += .006 * bell(a - .0135, .0050) * bell(y - 1.6050, .0060); d -= .0022 * bell(a - .0205, .0045) * bell(y - 1.604, .009); d += .0016 * bell(a, .0045) * bell(y - 1.655, .010); // burun qanotlari
    d -= .0092 * bell(a - .0315, .0175) * bell(y - 1.649, .0120); d -= .0024 * bell(a, .010) * bell(y - 1.662, .008); d += .0020 * bell(a - .028, .018) * bell(y - 1.702, .016); d -= .0028 * bell(a - .060, .012) * bell(y - 1.665, .016); d += (girl ? .0022 : .0045) * bell(y - 1.668, .0075) * bell(a - .024, .026);
    d += .0050 * bell(a - .043, .017) * bell(y - 1.620, .013); d -= (girl ? .0022 : .0040) * bell(a - .047, .013) * bell(y - 1.578, .016);
    d += (girl ? .0062 : .0045) * bell(a, .021) * (bell(y - 1.5795, .0050) + 1.1 * bell(y - 1.5680, .0055)); d -= .0030 * bell(a, .020) * bell(y - 1.5742, .0022);
    d -= .0030 * bell(a, .020) * bell(y - 1.5575, .0055); d += (girl ? .0035 : .0060) * bell(a, .019) * bell(y - 1.5415, .0105);
    return [x + d, y, z];
  };
  // quloq: chig'anoq gardishi, ichki do'nglik, chuqurcha va yumshoq qismi bitta silliq sirtda
  const ear = (s, girl) => sheet(26, 16, (u, v) => {
    const a = 2 * PI * u, c = cos(a), k = sin(a), r = min(1, v / .78), back = max(0, (v - .78) / .22), low = ease(-.35, -.95, k), w = .0172 * (1 - .30 * low), h = (girl ? .0290 : .0315), R = r * (1 - .02 * back);
    let x = w * c * R, y = h * k * R, z = .0035 + .0085 * ease(.30, .62, r) * (1 - .55 * low) - .0050 * bell(r - .79, .08) * (1 - low) + .0065 * ease(.80, .93, r) * (1 - low) * ease(.95, .35, c) - .0040 * ease(.94, 1, r) - .0045 * bell(x - .004, .006) * bell(y + .004, .009) + .0045 * bell(x - .0145, .0035) * bell(y + .004, .006) + .0040 * low * r;
    z += (.0015 - x * .20) * ease(.1, .9, r); if (back) { z = mix(z, -.004, ease(0, 1, back)); x = mix(x, x * .72 + .004, back); y *= 1 - .12 * back; }
    return [-.0085 + x - y * .20, 1.6385 + y + x * .16, s * (.0700 + z * .92)];
  }, KIND, [5, 0, 0]);
  const head = (fine, girl, bald) => {
    const rows = fine ? [1.520, 1.523, 1.528, 1.534, 1.540, 1.546, 1.552, 1.5575, 1.5625, 1.567, 1.571, 1.5742, 1.577, 1.581, 1.586, 1.591, 1.5950, 1.5985, 1.602, 1.6055, 1.609, 1.613, 1.618, 1.623, 1.630, 1.637, 1.643, 1.648, 1.653, 1.659, 1.665, 1.671, 1.679, 1.690, 1.705, 1.722, 1.737, 1.750, 1.757, 1.760] : [1.520, 1.534, 1.560, 1.590, 1.6055, 1.640, 1.675, 1.715, 1.745, 1.760], n = rows.length - 1;
    sheet(fine ? 76 : 10, n, (u, v) => { const a = 2 * PI * u + PI, t = a - (fine ? .62 : .3) * sin(a), y = rows[round(v * n)], p = face(skull(y, t, 0, girl), girl); p[1] = jawY(y, t); return p; }, KIND, [5, 0, 0]);
    const W = girl ? .84 : 1; tube([[1.405, .078 * W, .056, .066, -.022], [1.440, .062 * W, .049, .058, -.019], [1.475, .0540 * W, .046 * W, .054 * W, -.015], [1.515, .0515 * W, .044 * W, .053 * W, -.012], [1.555, .0515 * W, .043 * W, .052 * W, -.011], [1.600, .050 * W, .040, .046, -.012]], fine ? 24 : 6, fine ? 10 : 1, 5, 0); // bo'yin oldinga sal egilgan
    if (!fine) return;
    for (const s of [-1, 1]) { blob([.0590, 1.6478, s * .0318], [.0150, .0145, .0164], 2, KIND, [5, 7, 0], 20); if (!bald) ear(s, girl); } // ko'z va quloq
  };

  // --- soch: bosh ustidagi qobiq. edge(t): pastki chegarasi, t: yuzdan ensagacha burchak ---
  const SHORT = curve([[0, 1.721], [.55, 1.717], [.9, 1.699], [1.12, 1.668], [1.36, 1.640], [1.55, 1.655], [1.85, 1.635], [2.4, 1.600], [PI, 1.590]]), LONG = curve([[0, 1.727], [.5, 1.720], [.82, 1.692], [1.02, 1.640], [1.2, 1.50], [1.6, 1.41], [2.2, 1.345], [PI, 1.325]]), TIED = curve([[0, 1.726], [.55, 1.717], [.9, 1.697], [1.2, 1.660], [1.5, 1.664], [1.9, 1.622], [2.5, 1.576], [PI, 1.562]]);
  // vC.z: tomirdan uchigacha 0..1, chetida tolalar siyraklashadi (FOLK soyalovchisida)
  const hair = (fine, edge, thick, girl, wavy = 0, quiff = 0) => sheet(fine ? 96 : 10, fine ? 34 : 5, (u, v) => {
    const t = (2 * PI * u + PI) % (2 * PI), a = min(t, 2 * PI - t), e = edge(clamp(a, 0, PI)), long = e < 1.52, w = long ? v : 1 - (1 - v) ** 1.18, y = mix(1.760, e, w), low = ease(1.70, 1.60, y), fall1 = long ? low : 0, Y = mix(y, max(y, 1.655), fall1);
    const lump = fine ? (.0016 * sin(t * 13 + 3 * sin(t * 4 + y * 30)) + .0011 * sin(t * 29 + y * 90)) * ease(0, .25, v) * (long ? .8 : 1) : 0, top = long ? 1 : mix(.10, 1, ease(1.640, 1.758, y));
    const off = mix(thick * top * (1 + (long ? .30 : .10) * ease(1.1, .2, a) * ease(1.69, 1.74, y)), long ? .0040 : .0008, ease(long ? .90 : .70, 1, v)) + lump * top + wavy * sin(t * 9 + y * 60) * .0016 * top + quiff * .30 * ease(1.25, .1, a) * ease(1.700, 1.735, y) * ease(1.0, .80, v), flat = off * (1 - .62 * ease(1.712, 1.752, y)), p = skull(long ? Y : unjaw(Y, t), t, flat, girl);
    if (fall1) { p[1] = y; p[0] -= .010 * fall1; p[2] *= 1 - .12 * ease(1.6, 1.33, y); p[0] *= 1 - .10 * ease(1.58, 1.36, y) * (p[0] < 0 ? 1 : 0); } else p[1] = y + thick * 1.05 * ease(1.70, 1.757, y) + quiff * mix(ease(1.5, .2, a), .45, ease(1.742, 1.7595, y)) * ease(1.712, 1.748, y); return p;
  }, KIND, fine ? (u, v) => [5, 4, v] : [5, 4, 0]);
  const cap = (fine) => tube([[1.700, .0835, .0915, .1055], [1.722, .0835, .0905, .1050], [1.748, .0800, .0860, .1000], [1.768, .0740, .0790, .0920], [1.774, .0600, .0640, .0760], [1.777, .0010, .0010, .0010]], fine ? 28 : 8, fine ? 10 : 3, 5, 6, .84);
  const braid = (fine) => { for (let i = 0; i < (fine ? 17 : 4); i++) { const k = i / (fine ? 16 : 3), y = mix(1.585, 1.12, k), r = mix(.0215, .0125, k); blob([-.098 - .030 * ease(0, .35, k) + .010 * ease(.5, 1, k), y, (fine ? (i % 2 ? 1 : -1) * .0065 : 0)], [r * .92, fine ? .027 : .085, r * .86], 2, KIND, [5, 4, 0], fine ? 14 : 6); } };
  const OPEN = curve([[1.40, 0], [1.500, .02], [1.518, .42], [1.545, .80], [1.60, .93], [1.66, .90], [1.700, .66], [1.722, .32], [1.734, .02], [1.78, 0]]), SCARF = [[1.777, .001, .001, .001], [1.770, .034, .030, .048], [1.750, .064, .064, .086], [1.720, .083, .088, .107], [1.685, .0875, .0985, .113], [1.645, .086, .1005, .112], [1.605, .081, .1005, .107], [1.565, .074, .0985, .101], [1.535, .071, .092, .100], [1.505, .080, .080, .105], [1.475, .108, .084, .112], [1.440, .146, .098, .118], [1.405, .172, .116, .126]];
  const scarf = (fine) => { const n = SCARF.length - 1, f = [0, 1, 2, 3].map((k) => curve(SCARF.map((r, i) => [i, r[k]]))); sheet(fine ? 40 : 12, fine ? 30 : 9, (u, v) => { const i = v * n, y = f[0](i), o = max(0, OPEN(y)), t = mix(o, 2 * PI - o, u), c = cos(t), s = sin(t), w = 1 + .018 * sin(t * 7 + y * 40) * ease(1.56, 1.45, y); return [(c > 0 ? f[2](i) : f[3](i)) * q(c, .95) * w, y, f[1](i) * q(s, .95) * w]; }, KIND, [5, 8, 0]); };

  // --- gavda va kiyim ---
  const NECK = [[1.435, .172, .084, .098], [1.460, .124, .064, .084], [1.482, .078, .044, .072], [1.496, .0560, .030, .066], [1.512, .0495, .025, .062]], HERNECK = [[1.432, .146, .072, .087], [1.456, .102, .055, .074], [1.476, .064, .039, .063], [1.490, .0470, .026, .058], [1.506, .0415, .021, .054]];
  const CHEST = [[1.02, .158, .113, .108], [1.12, .161, .117, .105], [1.24, .176, .126, .112], [1.33, .190, .122, .118], [1.39, .194, .104, .112], ...NECK], BUST = [[1.09, .131, .095, .095], [1.17, .140, .104, .098], [1.265, .156, .136, .104], [1.33, .166, .117, .106], [1.39, .168, .092, .100], ...HERNECK];
  const BODY = [
    [[.835, .172, .117, .124], [.92, .170, .115, .128], ...CHEST],
    [[.45, .232, .180, .198], [.56, .222, .170, .186], [.74, .200, .148, .168], [.88, .182, .124, .150], [.98, .156, .106, .120], ...BUST],
    [[.70, .196, .138, .146], [.80, .188, .130, .140], [.92, .178, .124, .132], ...CHEST.map((r, i) => (i < 4 ? [r[0], r[1] * 1.04, r[2] * 1.06, r[3] * 1.04] : r))],
    [[.85, .172, .110, .136], [.93, .172, .110, .138], [1.01, .148, .102, .112], ...BUST],
    [[.765, .190, .128, .142], [.85, .184, .124, .140], [.94, .175, .121, .130], [1.03, .164, .118, .114], [1.13, .168, .122, .110], [1.24, .184, .131, .118], [1.33, .200, .128, .123], [1.392, .206, .109, .116], [1.438, .184, .088, .102], [1.465, .134, .071, .089], [1.488, .086, .061, .073]],
    [[.33, .240, .186, .204], [.50, .232, .180, .198], [.72, .214, .168, .182], [.90, .198, .150, .166], [1.03, .180, .140, .138], [1.14, .170, .140, .124], [1.25, .172, .146, .118], [1.33, .174, .124, .116], [1.39, .172, .097, .104], ...HERNECK]
  ];
  const LEG = [[.925, .082, .090, .102], [.80, .087, .091, .094], [.67, .076, .081, .080], [.55, .064, .070, .065], [.48, .061, .067, .061], [.37, .058, .058, .066], [.23, .052, .050, .056], [.13, .051, .052, .054], [.070, .053, .058, .052]], SLIM = LEG.map(([y, w, f, b]) => [y, w * mix(.80, .97, ease(.3, .85, y)), f * mix(.78, .97, ease(.3, .85, y)), b * mix(.80, 1, ease(.3, .85, y))]), BARE = [[.60, .050, .056, .054], [.48, .046, .052, .048], [.37, .044, .042, .054], [.23, .034, .034, .040], [.12, .029, .031, .036], [.075, .031, .036, .040]];
  const ARM = [[1.446, .010, .016, .016, 0, -.084], [1.438, .027, .034, .036, 0, -.060], [1.416, .043, .050, .052, 0, -.031], [1.380, .050, .057, .058, 0, -.013], [1.325, .0505, .057, .057, 0, -.003], [1.240, .0445, .050, .050], [1.140, .041, .045, .046], [1.040, .039, .042, .041], [.950, .033, .036, .036], [.912, .0335, .037, .037]];
  const shoe = (s, z, fine, girl) => { const P = [[-.082, .010, .040], [-.076, .026, .066], [-.050, .034, .092], [-.010, .036, .100], [.040, .039, .088], [.090, .045, .066], [.135, .045, .054], [.172, .037, .045], [.194, .020, .034], [.200, .003, .022]].map(([x, w, h]) => [x * (girl ? .92 : 1), w * (girl ? .84 : 1), h]), n = P.length - 1, X = [0, 1, 2].map((k) => curve(P.map((r, i) => [i, r[k]])));
    sheet(fine ? 16 : 6, fine ? 14 : 4, (u, v) => { const i = v * n, a = 2 * PI * u, c = cos(a), y = sin(a), h = X[2](i), m = .016; return [X[0](i), y > 0 ? m + (h - m) * y ** .85 : m + (m - .001) * -q(-y, .4), z + X[1](i) * q(c, .75) + s * .004 * ease(4, 9, i)]; }, KIND, [s < 0 ? 1 : 2, 3, 0]); };
  const hand = (s, z, fine, girl) => { const b = [s < 0 ? 3 : 4, 0, 0], k = girl ? .88 : 1; tube([[.940, .023 * k, .029 * k, .029 * k], [.905, .021 * k, .028 * k, .028 * k], [.880, .017 * k, .036 * k, .036 * k]], fine ? 10 : 5, fine ? 3 : 1, b[0], 0, 1, .004, z); if (fine) tube([[.900, .0165 * k, .0300 * k, .0290 * k], [.880, .0160 * k, .0350 * k, .0330 * k], [.860, .0150 * k, .0385 * k, .0385 * k], [.842, .0135 * k, .0395 * k, .0405 * k], [.828, .0115 * k, .0375 * k, .0395 * k], [.818, .0060 * k, .0300 * k, .0330 * k]], 16, 8, b[0], 0, .82, .002, z); else blob([.004, .862, z], [.0405 * k, .044, .0150], 2.5, KIND, b, 6);
    if (!fine) { blob([.004, .800, z - s * .006], [.034, .040, .012], 2.4, KIND, [b[0], 0, 2.5], 6); return; }
    // barmoqlar: uch bo'g'imli, uchi ingichka, tirnoqli. vC.z: barmoq raqami (1..4), 5 bosh barmoq; bukilishi VS_FOLK da
    [.071, .079, .073, .057].forEach((l, i) => { const x = (.0305 - i * .0200) * k, y0 = .834 - (i === 3 ? .007 : i === 0 ? .002 : 0), r = [.0086, .0088, .0084, .0074][i] * k, Z = z - s * .001, R = (t, w, h = w) => [y0 - l * t, r * h, r * w, r * w]; tube([R(-.10, .80), R(.02, 1.05, 1.0), R(.22, .93), R(.40, .96), R(.46, 1.02), R(.54, .92), R(.70, .87), R(.76, .92), R(.84, .84), R(.94, .62), R(1, .08)], 10, 15, b[0], 0, 1, x, Z, i + 1); blob([x, y0 - l * .885, Z + s * r * .66], [r * .60, l * .085, r * .30], 2.6, KIND, [b[0], 10, i + 1], 7); });
    blob([.030 * k, .870, z - s * .009], [.0165 * k, .034, .0135 * k], 2.1, KIND, b, 10); for (const [i, h] of [[0, .0], [1, .002], [2, .001], [3, -.003]]) blob([(.0305 - i * .0200) * k, .836 + h, z + s * .0066 * k], [.0085 * k, .0120, .0030 * k], 2, KIND, b, 8); // bosh barmoq osti va bo'g'im suyaklari
    tube([[.878, .0105 * k, .0100 * k, .0100 * k, -.006 * k, 0], [.864, .0112 * k, .0110 * k, .0110 * k, .012 * k, -s * .004], [.846, .0105 * k, .0100 * k, .0100 * k, .0215 * k, -s * .008], [.834, .0108 * k, .0102 * k, .0102 * k, .0260 * k, -s * .010], [.818, .0098 * k, .0090 * k, .0090 * k, .0300 * k, -s * .0115], [.808, .0070 * k, .0062 * k, .0062 * k, .0318 * k, -s * .012], [.803, .0010, .0010, .0010, .0322 * k, -s * .012]], 10, 12, b[0], 0, 1, .030 * k, z, 5); blob([.0635 * k, .8185, z - s * .0100], [.0042 * k, .0078, .0062 * k], 2.4, KIND, [b[0], 10, 5], 7); };

  // qaytarma yoqa: oldi ochiq, uchlari pastga tushgan. vC.z = 1: futbolkada chizilmaydi
  const collar = (fine, cloth, k = 1) => { const lo = curve([[0, 1.447], [.45, 1.462], [1.1, 1.478], [2, 1.483], [PI, 1.484]]); for (const [out, thick] of [[1, 0], [1, .0022]]) sheet(fine ? 40 : 10, fine ? 6 : 1, (u, v) => { const o = .13 + .20 * v, t = mix(o, 2 * PI - o, u), a = min(t, 2 * PI - t), c = cos(t), z = sin(t), y = mix(1.5130 - .012 * ease(1.2, .1, a), lo(a), v), r = mix(.0620, .0800, ease(0, 1, v)) * k * out + thick + .0025 * sin(v * PI); return [-.013 + (c > 0 ? r * (.86 + .30 * v) : r * 1.02) * c, y, r * z]; }, KIND, [0, cloth, 1]); };
  const make = (style, fine) => part(() => {
    const girl = FEMALE[style], skirt = style === 1 || style === 5, lz = girl ? .080 : .088, az = girl ? .180 : style === 4 ? .204 : .197, seg = fine ? 28 : 8;
    tube(BODY[style], seg, fine ? 26 : 7, skirt ? 8 : 0, 1, .9); if (!skirt) tube([[1.00, .146, .098, .100], [.90, .158, .100, .118], [.83, .150, .094, .112], [.775, .120, .070, .086], [.755, .070, .040, .050]], fine ? 22 : 7, fine ? 8 : 2, 0, 2, .95);
    for (const s of [-1, 1]) {
      const b = s < 0 ? 1 : 2; tube(style === 5 ? BARE : girl ? SLIM : LEG, fine ? 16 : 6, fine ? 20 : 5, b, style === 5 ? 0 : 2, 1, 0, s * lz); if (style === 1) tube([[.13, .028, .031, .036], [.075, .031, .036, .040]], fine ? 12 : 5, 1, b, 0, 1, 0, s * lz); shoe(s, s * lz, fine, girl);
      const k = girl ? .84 : style === 4 ? 1.03 : .95; tube(ARM.map(([y, w, f, o, dx = 0, dz = 0]) => [y, w * k, f * k, o * k, dx, dz * s]), fine ? 16 : 6, fine ? 20 : 5, s < 0 ? 3 : 4, 1, 1, 0, s * az); hand(s, s * az, fine, girl);
    }
    top(style, fine, girl);
  });
  // bosh, soch va yoqa: mashinada o'tirganlar uchun alohida ham kerak
  const top = (style, fine, girl) => {
    head(fine, girl, style === 3 || style === 5);
    if (style === 0) { hair(fine, SHORT, .0150, false, 1, .009); tube([[1.462, .078, .062, .074, -.008], [1.488, .066, .056, .066, -.011], [1.510, .0610, .052, .063, -.013]], fine ? 26 : 7, fine ? 4 : 1, 0, 1, 1, 0, 0, 1); collar(fine, 1); }
    if (style === 4) { hair(fine, SHORT, .0125, false, .4, .007); tube([[1.455, .080, .060, .074, -.008], [1.490, .063, .054, .065, -.012], [1.512, .0610, .052, .063, -.013]], fine ? 26 : 7, fine ? 4 : 1, 0, 9); collar(fine, 9, .97); }
    if (style === 2) { hair(fine, SHORT, .0050, false); cap(fine); tube([[1.462, .076, .061, .073, -.008], [1.504, .0610, .053, .063, -.013]], fine ? 24 : 7, fine ? 3 : 1, 0, 1); }
    if (style === 1) { hair(fine, TIED, .0070, true); cap(fine); braid(fine); }
    if (style === 3) hair(fine, LONG, .0165, true, 1);
    if (style === 5) scarf(fine);
  };
  return { make, top: (style) => part(() => top(style, true, FEMALE[style])), count: 6, FEMALE };
})();
