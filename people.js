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
  const SKULL = [[1.520, .030, .004, .014], [1.525, .066, .026, .036], [1.536, .080, .044, .0510], [1.556, .084, .058, .0585], [1.575, .086, .069, .0625], [1.595, .087, .078, .0662], [1.615, .087, .086, .0697], [1.635, .086, .092, .0722], [1.655, .087, .097, .0738], [1.675, .088, .1005, .0752], [1.695, .0865, .101, .0755], [1.715, .080, .097, .0730], [1.733, .067, .086, .0650], [1.747, .049, .066, .0500], [1.756, .026, .039, .0290], [1.760, .001, .001, .001]];
  const [FX, BX, WZ] = [1, 2, 3].map((k) => curve(SKULL.map((r) => [r[0], r[k]])));
  // jag' chizig'i: iyakdan quloq ostiga qarab ko'tariladi, ensada bo'yinga ulanadi
  const JAW = curve([[0, 0], [.50, .0015], [.90, .0075], [1.20, .0145], [1.42, .0225], [1.62, .036], [1.85, .050], [2.3, .056], [PI, .056]]), jawY = (y, t) => { const a = abs(((t + PI) % (2 * PI) + 2 * PI) % (2 * PI) - PI); return y >= 1.630 ? y : y + JAW(a) * ease(1.630, 1.520, y); };
  const skull = (y, t, off, girl) => { const Y = clamp(y, 1.520, 1.760), c = cos(t), s = sin(t), jaw = girl ? mix(.84, 1, ease(1.53, 1.64, Y)) : 1, low = 1 - ease(1.540, 1.632, Y), e = mix(.93, 1.04, low); return [(c > 0 ? FX(Y) * (girl ? .985 : 1) : BX(Y)) * q(c, c > 0 ? mix(.93, 1.62, low) : mix(.93, 1.38, low)) + off * c, y, WZ(Y) * jaw * q(s, e) + off * s]; };
  const unjaw = (y, t) => { if (y >= 1.630) return y; let a = 1.520, b = 1.630; for (let i = 0; i < 14; i++) { const m = (a + b) / 2; if (jawY(m, t) < y) a = m; else b = m; } return b; }; // jawY ning teskarisi
  const face = (p, girl) => { // yuz bo'rtmalari: burun, qosh usti, ko'z chuqurchasi, yonoq, lab, iyak
    const [x, y, z] = p, a = abs(z), S = sign(z); let w = 0; // yon tomon: yonoq yoyi, chakka chuquri, chaynash mushagi, lunj chuquri
    { const f = ease(-.030, -.008, x) * ease(.022, .046, a), g = girl ? .40 : 1; w += .0030 * g * bell(y - (1.6410 - .30 * max(x, 0)), .0105) * ease(.078, .058, x); w -= .0050 * g * bell(x - .034, .021) * bell(y - 1.682, .0165); w -= (girl ? .0014 : .0030) * bell(x - .041, .019) * bell(y - (1.598 + .10 * (x - .04)), .0165);
      w += (girl ? .0008 : .0028) * bell(x - .012, .0165) * bell(y - 1.594, .0230); w *= f; }
    if (x < .02) return [x, y, z + S * w]; let d = 0;
    const nose = y > 1.6095 ? mix(girl ? .0165 : .0200, .0026 * ease(1.700, 1.672, y), ease(1.612, 1.664, y)) : (girl ? .0165 : .0200) * ease(1.5955, 1.6095, y);
    d += nose * exp(-((a / mix(girl ? .0118 : .0132, girl ? .0070 : .0080, ease(1.606, 1.632, y))) ** 2)); d += .006 * bell(a - .0135, .0050) * bell(y - 1.6050, .0060); d -= .0022 * bell(a - .0205, .0045) * bell(y - 1.604, .009); d += .0016 * bell(a, .0045) * bell(y - 1.655, .010); // burun qanotlari
    d -= .0092 * bell(a - .0315, .0175) * bell(y - 1.649, .0120); d -= .0024 * bell(a, .010) * bell(y - 1.662, .008); d += .0020 * bell(a - .028, .018) * bell(y - 1.702, .016); d -= .0028 * bell(a - .060, .012) * bell(y - 1.665, .016); d += (girl ? .0022 : .0045) * bell(y - 1.668, .0075) * bell(a - .024, .026);
    d += .0050 * bell(a - .043, .017) * bell(y - 1.620, .013); d -= (girl ? .0022 : .0040) * bell(a - .047, .013) * bell(y - 1.578, .016);
    d += (girl ? .0062 : .0045) * bell(a, .021) * (bell(y - 1.5795, .0050) + 1.1 * bell(y - 1.5680, .0055)); d -= .0030 * bell(a, .020) * bell(y - 1.5742, .0022);
    d -= .0030 * bell(a, .020) * bell(y - 1.5575, .0055); d += (girl ? .0035 : .0060) * bell(a, .019) * bell(y - 1.5415, .0105);
    d += .0013 * bell(a - .0052, .0022) * bell(y - 1.5885, .0055) - .0010 * bell(a, .0026) * bell(y - 1.5885, .0060); // lab usti ariqchasi
    d += (girl ? .0008 : .0022) * bell(a - .0125, .0085) * bell(y - 1.5385, .0075); d += (girl ? .0014 : .0010) * bell(a - .0470, .0120) * bell(y - 1.6290, .0095);
    return [x + d, y, z + S * w];
  };
  // quloq: chig'anoq gardishi, ichki do'nglik, chuqurcha va yumshoq qismi bitta silliq sirtda
  const ear = (s, girl) => sheet(26, 16, (u, v) => {
    const a = 2 * PI * u, c = cos(a), k = sin(a), r = min(1, v / .78), back = max(0, (v - .78) / .22), low = ease(-.35, -.95, k), w = .0160 * (1 - .30 * low), h = (girl ? .0265 : .0288), R = r * (1 - .02 * back);
    let x = w * c * R, y = h * k * R, z = .0035 + .0085 * ease(.30, .62, r) * (1 - .55 * low) - .0050 * bell(r - .79, .08) * (1 - low) + .0065 * ease(.80, .93, r) * (1 - low) * ease(.95, .35, c) - .0040 * ease(.94, 1, r) - .0045 * bell(x - .004, .006) * bell(y + .004, .009) + .0045 * bell(x - .0145, .0035) * bell(y + .004, .006) + .0040 * low * r;
    z += (.0015 - x * .20) * ease(.1, .9, r); if (back) { z = mix(z, -.004, ease(0, 1, back)); x = mix(x, x * .72 + .004, back); y *= 1 - .12 * back; }
    return [-.0085 + x - y * .20, 1.6385 + y + x * .16, s * (.0700 + z * .92)];
  }, KIND, [5, 0, 0]);
  const head = (fine, girl, bald) => {
    const rows = fine ? [1.520, 1.523, 1.528, 1.534, 1.540, 1.546, 1.552, 1.5575, 1.5625, 1.567, 1.571, 1.5742, 1.577, 1.581, 1.586, 1.591, 1.5950, 1.5985, 1.602, 1.6055, 1.609, 1.613, 1.618, 1.623, 1.630, 1.637, 1.643, 1.648, 1.653, 1.659, 1.665, 1.671, 1.679, 1.690, 1.705, 1.722, 1.737, 1.750, 1.757, 1.760] : [1.520, 1.534, 1.560, 1.590, 1.6055, 1.640, 1.675, 1.715, 1.745, 1.760], n = rows.length - 1;
    sheet(fine ? 100 : 10, n, (u, v) => { const a = 2 * PI * u + PI, t = a - (fine ? .56 : .3) * sin(a), y = rows[round(v * n)], p = face(skull(y, t, 0, girl), girl); p[1] = jawY(y, t); return p; }, KIND, [5, 0, 0]);
    const W = girl ? .84 : 1, at = V.length; tube([[1.405, .078 * W, .056, .066, -.022], [1.440, .062 * W, .049, .058, -.019], [1.475, .0530 * W, .046 * W, .054 * W, -.015], [1.515, .0495 * W, .043 * W, .053 * W, -.013], [1.555, .0485 * W, .041 * W, .052 * W, -.013], [1.600, .046 * W, .040, .046, -.012]], fine ? 64 : 6, fine ? 22 : 1, 5, 0); // bo'yin oldinga sal egilgan
    if (fine) { // bo'yin: quloq ortidan to'sh suyagiga tushadigan ikki mushak, kekirdak, orqada trapetsiya
      const g = girl ? .60 : 1, bump = (y, t) => { const a = abs(T3.wrap(t)), k = ease(1.415, 1.600, y), c = mix(.30, 1.95, k ** .80), wide = mix(.17, .34, k), fade = ease(1.408, 1.432, y);
        return fade * g * (.0062 * bell(a - c, wide) - .0034 * bell(a - c + wide * 1.75, .22) - .0022 * bell(a - c - wide * 1.6, .26)) + (girl ? .0012 : .0058) * bell(a, .27) * bell(y - 1.503, .0105) + g * .0016 * bell(a, .34) * (1 + .5 * sin(y * 900)) * bell(y - 1.470, .020) - .0045 * g * bell(a, .16) * bell(y - 1.440, .011) + g * .0030 * bell(a - 2.62, .30) * ease(1.60, 1.50, y); };
      const cx = curve([[1.405, -.022], [1.440, -.019], [1.475, -.015], [1.515, -.013], [1.600, -.012]]), pos = (p, e) => { const y = p[1], x = p[0] - cx(y), l = Math.hypot(x, p[2]) || 1, h = bump(y, Math.atan2(p[2], x)); return [p[0] + x / l * h, y, p[2] + p[2] / l * h]; };
      const RW = curve([[1.405, .078], [1.440, .062], [1.475, .0530], [1.515, .0495], [1.555, .0485], [1.600, .046]]), RF = curve([[1.405, .056], [1.440, .049], [1.475, .046 * W], [1.515, .043 * W], [1.555, .041 * W], [1.600, .040]]), RB = curve([[1.405, .066], [1.440, .058], [1.475, .054 * W], [1.515, .053 * W], [1.555, .052 * W], [1.600, .046]]);
      const field = (p) => { const y = clamp(p[1], 1.405, 1.60), x = p[0] - cx(y), l = Math.hypot(x, p[2]), q = Math.hypot(x / (x > 0 ? RF(y) : RB(y)), p[2] / (RW(y) * W)); return q < 1e-4 ? -.03 : l * (1 - 1 / q) - bump(y, Math.atan2(p[2], x)); };
      for (let i = at; i < V.length; i += 10) { const p = [V[i], V[i + 1], V[i + 2]], x = p[0] - cx(p[1]), l = Math.hypot(x, p[2]) || 1, t = Math.atan2(p[2], x), e = .004, ht = (bump(p[1], t + e / l) - bump(p[1], t - e / l)) / (2 * e), hy = (bump(p[1] + e * .5, t) - bump(p[1] - e * .5, t)) / e, q = pos(p); const n = T3.unit([V[i + 3] + p[2] / l * ht, V[i + 4] - hy, V[i + 5] - x / l * ht]); V[i] = q[0]; V[i + 2] = q[2]; V[i + 3] = n[0]; V[i + 4] = n[1]; V[i + 5] = n[2]; } neck = { at, to: V.length, field }; }
    if (!fine) return;
    for (const s of [-1, 1]) { blob([.0590, 1.6478, s * .0318], [.0150, .0145, .0164], 2, KIND, [5, 7, 0], 20); if (!bald) ear(s, girl); } // ko'z va quloq
  };

  // --- soch: bosh ustidagi qobiq. edge(t): pastki chegarasi, t: yuzdan ensagacha burchak ---
  const CROP = curve([[0, 1.7225], [.38, 1.7215], [.68, 1.7165], [.86, 1.700], [1.00, 1.676], [1.16, 1.652], [1.36, 1.636], [1.55, 1.655], [1.85, 1.632], [2.4, 1.596], [PI, 1.586]]), SHORT = curve([[0, 1.721], [.55, 1.717], [.9, 1.699], [1.12, 1.668], [1.36, 1.640], [1.55, 1.655], [1.85, 1.635], [2.4, 1.600], [PI, 1.590]]), LONG = curve([[0, 1.727], [.5, 1.720], [.82, 1.692], [1.02, 1.640], [1.2, 1.50], [1.6, 1.41], [2.2, 1.345], [PI, 1.325]]), TIED = curve([[0, 1.726], [.55, 1.717], [.9, 1.697], [1.2, 1.660], [1.5, 1.664], [1.9, 1.622], [2.5, 1.576], [PI, 1.562]]);
  // vC.z: tomirdan uchigacha 0..1, chetida tolalar siyraklashadi (FOLK soyalovchisida)
  const hair = (fine, edge, thick, girl, wavy = 0, quiff = 0) => sheet(fine ? 96 : 10, fine ? 34 : 5, (u, v) => {
    const t = (2 * PI * u + PI) % (2 * PI), a = min(t, 2 * PI - t), e = edge(clamp(a, 0, PI)), long = e < 1.52, w = long ? v : 1 - (1 - v) ** 1.18, y = mix(1.760, e, w), low = ease(1.70, 1.60, y), fall1 = long ? low : 0, Y = mix(y, max(y, 1.655), fall1);
    const lump = fine ? (.0016 * sin(t * 13 + 3 * sin(t * 4 + y * 30)) + .0011 * sin(t * 29 + y * 90)) * ease(0, .25, v) * (long ? .8 : 1) : 0, top = long ? 1 : mix(.10, 1, ease(1.640, 1.758, y));
    const off = mix(thick * top * (1 + (long ? .30 : .10) * ease(1.1, .2, a) * ease(1.69, 1.74, y)), long ? .0040 : .0008, ease(long ? mix(.90, .52, ease(1.05, .8, a)) : .70, 1, v)) * (long ? 1 - .75 * exp(-((a / .085) ** 2)) * ease(1.712, 1.725, y) : 1) + lump * top + wavy * sin(t * 9 + y * 60) * .0016 * top + quiff * .30 * ease(1.25, .1, a) * ease(1.700, 1.735, y) * ease(1.0, .80, v), flat = off * (1 - .62 * ease(1.712, 1.752, y)), p = skull(long ? Y : unjaw(Y, t), t, flat, girl);
    if (fall1) { p[1] = y; p[0] -= .010 * fall1; p[2] *= 1 - .12 * ease(1.6, 1.33, y); p[0] *= 1 - .10 * ease(1.58, 1.36, y) * (p[0] < 0 ? 1 : 0); } else p[1] = y + thick * 1.05 * ease(1.70, 1.757, y) * (long ? 1 - ease(.45, 1, v) : 1) + quiff * mix(ease(1.5, .2, a), .45, ease(1.742, 1.7595, y)) * ease(1.712, 1.748, y); return p;
  }, KIND, fine ? (u, v) => [5, 4, v] : [5, 4, 0]);
  // qisqa soch: bosh terisi ustidagi qatlamlar. vC.z = 2 * qatlam + chetigacha masofa; yuqori qatlamda faqat uzun tolalar qoladi
  const crop = (edge, top, side, lift) => { const N = 7; for (let l = 0; l < N; l++) { const h = l / (N - 1); sheet(l ? 44 : 60, l ? 15 : 20, (u, v) => {
    const t = (2 * PI * u + PI) % (2 * PI), a = min(t, 2 * PI - t), e = edge(clamp(a, 0, PI)), w = 1 - (1 - v) ** 1.15, y = mix(1.760, e, w), up = ease(1.672, 1.742, y), fr = ease(1.2, .15, a) * ease(1.700, 1.730, y);
    const tall = mix(side * mix(.30, 1, ease(1.605, 1.690, y)), top, up) * ease(1.02, mix(.60, .86, fr), v) * (1 + .16 * sin(t * 5 + 1.3) * up + .10 * sin(t * 11 + y * 70)) + lift * fr * ease(1.02, .80, v), off = .0012 + tall * h, p = skull(unjaw(y, t), t, off * (1 - .55 * ease(1.722, 1.756, y)), false);
    p[1] = y + off * (.10 + .95 * ease(1.700, 1.757, y)) + lift * fr * h * .45; p[0] += off * h * (.55 * up - .10); p[2] += off * h * .38 * up; p[1] -= off * h * .55 * (1 - up); return p;
  }, KIND, (u, v) => [5, 4, 2 * l + v * .999]); } };
  const cap = (fine) => tube([[1.700, .0835, .0915, .1055], [1.722, .0835, .0905, .1050], [1.748, .0800, .0860, .1000], [1.768, .0740, .0790, .0920], [1.774, .0600, .0640, .0760], [1.777, .0010, .0010, .0010]], fine ? 28 : 8, fine ? 10 : 3, 5, 6, .84);
  const braid = (fine) => { for (let i = 0; i < (fine ? 17 : 4); i++) { const k = i / (fine ? 16 : 3), y = mix(1.585, 1.12, k), r = mix(.0215, .0125, k); blob([-.098 - .030 * ease(0, .35, k) + .010 * ease(.5, 1, k), y, (fine ? (i % 2 ? 1 : -1) * .0065 : 0)], [r * .92, fine ? .027 : .085, r * .86], 2, KIND, [5, 4, 0], fine ? 14 : 6); } };
  const OPEN = curve([[1.40, 0], [1.500, .02], [1.518, .42], [1.545, .80], [1.60, .93], [1.66, .90], [1.700, .66], [1.722, .32], [1.734, .02], [1.78, 0]]), SCARF = [[1.777, .001, .001, .001], [1.770, .034, .030, .048], [1.750, .064, .064, .086], [1.720, .083, .088, .107], [1.685, .0875, .0985, .113], [1.645, .086, .1005, .112], [1.605, .081, .1005, .107], [1.565, .074, .0985, .101], [1.535, .071, .092, .100], [1.505, .080, .080, .105], [1.475, .108, .084, .112], [1.440, .146, .098, .118], [1.405, .172, .116, .126]];
  const scarf = (fine) => { const n = SCARF.length - 1, f = [0, 1, 2, 3].map((k) => curve(SCARF.map((r, i) => [i, r[k]]))); sheet(fine ? 40 : 12, fine ? 30 : 9, (u, v) => { const i = v * n, y = f[0](i), o = max(0, OPEN(y)), t = mix(o, 2 * PI - o, u), c = cos(t), s = sin(t), w = 1 + .018 * sin(t * 7 + y * 40) * ease(1.56, 1.45, y); return [(c > 0 ? f[2](i) : f[3](i)) * q(c, .95) * w, y, f[1](i) * q(s, .95) * w]; }, KIND, [5, 8, 0]); };

  // --- gavda va kiyim ---
  const NECK = [[1.435, .172, .084, .098], [1.460, .124, .064, .084], [1.482, .078, .044, .072], [1.496, .0535, .0275, .0635], [1.512, .0420, .0180, .0540]], HERNECK = [[1.432, .146, .072, .087], [1.456, .102, .055, .074], [1.476, .064, .039, .063], [1.490, .0450, .0235, .0555], [1.506, .0345, .0140, .0460]];
  const CHEST = [[1.02, .147, .106, .102], [1.12, .152, .112, .101], [1.24, .166, .122, .110], [1.33, .178, .121, .117], [1.39, .180, .104, .111], ...NECK], BUST = [[1.09, .131, .095, .095], [1.17, .140, .104, .098], [1.265, .156, .136, .104], [1.33, .166, .117, .106], [1.39, .168, .092, .100], ...HERNECK];
  const BODY = [
    [[.835, .170, .114, .125], [.92, .164, .111, .126], ...CHEST],
    [[.45, .232, .180, .198], [.56, .222, .170, .186], [.74, .200, .148, .168], [.88, .182, .124, .150], [.98, .156, .106, .120], ...BUST],
    [[.70, .196, .138, .146], [.80, .188, .130, .140], [.92, .178, .124, .132], ...CHEST.map((r, i) => (i < 4 ? [r[0], r[1] * 1.04, r[2] * 1.06, r[3] * 1.04] : r))],
    [[.85, .172, .110, .136], [.93, .172, .110, .138], [1.01, .148, .102, .112], ...BUST],
    [[.765, .190, .128, .142], [.85, .184, .124, .140], [.94, .175, .121, .130], [1.03, .164, .118, .114], [1.13, .168, .122, .110], [1.24, .184, .131, .118], [1.33, .200, .128, .123], [1.392, .206, .109, .116], [1.438, .184, .088, .102], [1.465, .134, .071, .089], [1.488, .086, .061, .073]],
    [[.33, .240, .186, .204], [.50, .232, .180, .198], [.72, .214, .168, .182], [.90, .198, .150, .166], [1.03, .180, .140, .138], [1.14, .170, .140, .124], [1.25, .172, .146, .118], [1.33, .174, .124, .116], [1.39, .172, .097, .104], ...HERNECK]
  ];
  const LEG = [[.925, .064, .082, .092], [.86, .072, .087, .096], [.79, .080, .089, .094], [.67, .076, .081, .080], [.55, .064, .070, .065], [.48, .061, .067, .061], [.37, .058, .058, .066], [.23, .052, .050, .056], [.13, .051, .052, .054], [.070, .053, .058, .052]], SLIM = LEG.map(([y, w, f, b]) => [y, w * mix(.80, .97, ease(.3, .85, y)), f * mix(.78, .97, ease(.3, .85, y)), b * mix(.80, 1, ease(.3, .85, y))]), BARE = [[.60, .050, .056, .054], [.48, .046, .052, .048], [.37, .044, .042, .054], [.23, .034, .034, .040], [.12, .029, .031, .036], [.075, .031, .036, .040]];
  const ARM = [[1.446, .010, .016, .016, 0, -.084], [1.438, .027, .034, .036, 0, -.060], [1.416, .043, .050, .052, 0, -.031], [1.380, .050, .057, .058, 0, -.013], [1.325, .0505, .057, .057, 0, -.003], [1.240, .0445, .050, .050], [1.140, .041, .045, .046], [1.040, .039, .042, .041], [.950, .033, .036, .036], [.912, .0335, .037, .037]];
  const shoe = (s, z, fine, girl) => { const P = [[-.082, .010, .040], [-.076, .026, .066], [-.050, .034, .092], [-.010, .036, .100], [.040, .039, .088], [.090, .045, .066], [.135, .045, .054], [.172, .037, .045], [.194, .020, .034], [.200, .003, .022]].map(([x, w, h]) => [x * (girl ? .92 : 1), w * (girl ? .84 : 1), h]), n = P.length - 1, X = [0, 1, 2].map((k) => curve(P.map((r, i) => [i, r[k]])));
    sheet(fine ? 16 : 6, fine ? 14 : 4, (u, v) => { const i = v * n, a = 2 * PI * u, c = cos(a), y = sin(a), h = X[2](i), m = .016; return [X[0](i), y > 0 ? m + (h - m) * y ** .85 : m + (m - .001) * -q(-y, .4), z + X[1](i) * q(c, .75) + s * .004 * ease(4, 9, i)]; }, KIND, [s < 0 ? 1 : 2, 3, 0]); };
  // --- bitta silliq sirt: bo'laklar masofa maydoni orqali bir-biriga qo'shiladi, nuqtalar shu sirtga tortiladi ---
  let neck = null; const V = T3.V, mark = () => V.length, smin = (a, b, k) => { if (k <= 1e-6) return min(a, b); const h = max(k - abs(a - b), 0) / k; return min(a, b) - h * h * k * .25; };
  const cone = (p, a, b, r0, r1) => { const bx = b[0] - a[0], by = b[1] - a[1], bz = b[2] - a[2], px = p[0] - a[0], py = p[1] - a[1], pz = p[2] - a[2], h = clamp((px * bx + py * by + pz * bz) / (bx * bx + by * by + bz * bz), 0, 1); return Math.hypot(px - bx * h, py - by * h, pz - bz * h) - (r0 + (r1 - r0) * h); };
  const slope = (f, p, e) => [0, 1, 2].map((d) => { const a = p.slice(), b = p.slice(); a[d] += e; b[d] -= e; return (f(a) - f(b)) / (2 * e); });
  const melt = (from, f, amount, e, reach, to = V.length, only = false) => { for (let i = from; i < to; i += 10) { // e: qadam, reach: soya masofasi
    const p = [V[i], V[i + 1], V[i + 2]], w = amount ? amount(p) : 1, o = p.slice(); if (only && w <= 0) continue; if (w > 0) { for (let k = 0; k < 6; k++) { const g = slope(f, p, e), l = g[0] * g[0] + g[1] * g[1] + g[2] * g[2] + 1e-5, d = clamp(f(p) / l, -.02, .02); if (abs(d) < 6e-5) break; for (let q = 0; q < 3; q++) p[q] -= g[q] * d; } for (let q = 0; q < 3; q++) V[i + q] = mix(o[q], p[q], w); }
    const P = [V[i], V[i + 1], V[i + 2]], n = T3.unit(slope(f, P, e)); if (w > 0) { const N = T3.unit([0, 1, 2].map((q) => mix(V[i + 3 + q], n[q], w))); V[i + 3] = N[0]; V[i + 4] = N[1]; V[i + 5] = N[2]; }
    const m = [V[i + 3], V[i + 4], V[i + 5]], ao = clamp(min(f([0, 1, 2].map((q) => P[q] + m[q] * reach)) / reach, f([0, 1, 2].map((q) => P[q] + m[q] * reach * .4)) / (reach * .4)), 0, 1); V[i + 8] = round(V[i + 8]) + .45 * (1 - ao); // vC.z kasri: bo'laklar orasidagi soya
  } };
  // --- qo'l kafti. Mahalliy: x bosh barmoq tomonga, y tepaga, w kaft orqasiga ---
  const KN = [[.0315, .822], [.0105, .826], [-.0100, .821], [-.0290, .812]], LEN = [.079, .088, .082, .064], WIDE = [.0050, .0012, -.0030, -.0080], FR = [.0090, .0092, .0088, .0078];
  const palmField = (p) => { let d = min(cone(p, [.0095, .965, 0], [.0085, .905, 0], .0185, .0165), cone(p, [-.0095, .965, 0], [-.0085, .905, 0], .0185, .0165)); d = smin(d, cone(p, [0, .890, -.002], [.001, .838, -.001], .0145, .0115), .016);
    KN.forEach(([x, y], i) => { d = smin(d, cone(p, [x * .50, .902, .001], [x, y + .002, .0015], .0118, FR[i] + .0014), .0085); });
    d = smin(d, cone(p, [.014, .898, -.0065], [.033, .853, -.0120], .0125, .0118), .011); return smin(d, cone(p, [-.017, .892, -.0065], [-.0265, .838, -.0060], .0115, .0100), .011); };
  const fingerField = (p, i) => { const [x, y] = KN[i], l = LEN[i], r = FR[i], at = (t) => [x + WIDE[i] * t, y - l * t, .0008 - .0030 * t * t]; let d = cone(p, [x * .97, y + .006, .001], at(.42), r * 1.04, r * .93); d = smin(d, cone(p, at(.42), at(.46), r * .99, r * .99), .003); d = smin(d, cone(p, at(.46), at(.74), r * .92, r * .86), .003); d = smin(d, cone(p, at(.74), at(.78), r * .90, r * .90), .002); return smin(d, cone(p, at(.78), at(.915), r * .84, r * .72), .003); };
  const TH = [[.022, .893, -.0075], [.0405, .857, -.0135], [.0505, .829, -.0165], [.0545, .806, -.0172]], thumbField = (p) => smin(smin(cone(p, TH[0], TH[1], .0115, .0108), cone(p, TH[1], TH[2], .0106, .0096), .004), cone(p, TH[2], TH[3], .0101, .0080), .003);
  const handField = (p) => { let d = palmField(p); d = smin(d, thumbField(p), .012); let q = 9; for (let i = 0; i < 4; i++) q = smin(q, fingerField(p, i), .0022); return smin(d, q, .0055); };
  const saved = new Map(), hand = (s, z, fine, girl) => { // kaft bir marta hisoblanadi, qolganlari undan ko'chiriladi
    const key = (fine ? 1 : 0) + (girl ? 2 : 0); let h = saved.get(key); if (!h) { const v0 = V.length, i0 = T3.I.length; mold(1, 0, fine, girl); const at = v0 / 10; h = { v: V.slice(v0), i: T3.I.slice(i0).map((q) => q - at) }; saved.set(key, h); V.length = v0; T3.I.length = i0; }
    const at = V.length / 10, B = s < 0 ? 3 : 4; for (let q = 0; q < h.v.length; q += 10) V.push(h.v[q], h.v[q + 1], z + s * h.v[q + 2], h.v[q + 3], h.v[q + 4], s * h.v[q + 5], B, h.v[q + 7], h.v[q + 8], h.v[q + 9]); for (const q of h.i) T3.I.push(at + q); };
  const mold = (s, z, fine, girl) => { const B = s < 0 ? 3 : 4, k = girl ? .87 : 1, from = mark(), K = girl ? .93 : 1, top1 = .925, L = (x, y, w) => [.003 + x * k, top1 + (y - top1) * K, z + s * w * k], back = (p) => [(p[0] - .003) / k, top1 + (p[1] - top1) / K, s * (p[2] - z) / k], field = (p) => handField(back(p)) * k;
    sheet(fine ? 20 : 6, fine ? 15 : 2, (u, v) => { const t = 2 * PI * u, y = mix(.950, .814, v), a = (.026 + .016 * ease(.905, .86, y)) * (v > .97 ? .4 : 1); return L(a * cos(t) + .002, y, .015 * (v > .97 ? .5 : 1) * sin(t)); }, KIND, [B, 0, 0]);
    const line = (pts, r, id, seg, rows) => { const f = [0, 1, 2].map((d) => curve(pts.map((q, i) => [i, q[d]]))), n = pts.length - 1; sheet(seg, rows, (u, v) => { const i = min(v / .90, 1) * n, t = 2 * PI * u, e = v > .90 ? Math.sqrt(max(0, 1 - ((v - .90) / .10) ** 2)) : 1; return L(f[0](i) + r * e * cos(t), f[1](i) - r * Math.sqrt(1 - e * e), f[2](i) + r * e * sin(t)); }, KIND, [B, 0, id]); };
    for (let i = 0; i < 4; i++) { const [x, y] = KN[i], l = LEN[i]; line([-.24, 0, .33, .66, .915].map((t) => [x * (t < 0 ? .94 : 1) + WIDE[i] * max(t, 0), y - l * t, .0008 - .003 * t * t]), FR[i] * .85, i + 1, fine ? 12 : 4, fine ? 18 : 3); } line(TH, .009, 5, fine ? 12 : 4, fine ? 13 : 3);
    melt(from, field, null, .0006, .011); if (!fine) return;
    for (let i = 0; i < 4; i++) { const [x, y] = KN[i], l = LEN[i], r = FR[i], c = L(x + WIDE[i] * .90, y - l * .895, r * .61 - .0024); blob(c, [r * .60 * k, l * .088 * K, r * .185 * k], 2.7, KIND, [B, 10, i + 1], 8); } blob(L(TH[3][0] + .0060, .8075, -.0162), [.0021 * k, .0082 * K, .0060 * k], 2.6, KIND, [B, 10, 5], 8); };

  // qaytarma yoqa: oldi ochiq, uchlari pastga tushgan. vC.z = 1: futbolkada chizilmaydi
  const collar = (fine, cloth, k = 1) => { const lo = curve([[0, 1.447], [.45, 1.462], [1.1, 1.478], [2, 1.483], [PI, 1.484]]); for (const [out, thick] of [[1, 0], [1, .0022]]) sheet(fine ? 40 : 10, fine ? 6 : 1, (u, v) => { const o = .13 + .20 * v, t = mix(o, 2 * PI - o, u), a = min(t, 2 * PI - t), c = cos(t), z = sin(t), y = mix(1.5130 - .012 * ease(1.2, .1, a), lo(a), v), r = mix(.0620, .0800, ease(0, 1, v)) * k * out + thick + .0025 * sin(v * PI); return [-.013 + (c > 0 ? r * (.86 + .30 * v) : r * 1.02) * c, y, r * z]; }, KIND, [0, cloth, 1]); };
  const make = (style, fine) => part(() => {
    const girl = FEMALE[style], skirt = style === 1 || style === 5, lz = girl ? .080 : .088, az = girl ? .180 : style === 4 ? .204 : .197, seg = fine ? 28 : 8;
    const k = girl ? .86 : style === 4 ? 1.03 : .95, by = (rings, c) => { const f = curve(rings.map((r) => [r[0], r[c] || 0]).sort((a, b) => a[0] - b[0])), t = Float64Array.from({ length: 602 }, (_, i) => f(.3 + i / 500)); return (y) => { const q = clamp((y - .3) * 500, 0, 600), i = q | 0; return t[i] + (t[i + 1] - t[i]) * (q - i); }; }, TB = [1, 2, 3].map((c) => by(BODY[style], c)), AR = [1, 2, 3, 4, 5].map((c) => by(ARM, c)); // gavda va yengning umumiy sirti
    const radial = (x, z, w, f, o) => { const q = Math.hypot(x / (x > 0 ? f : o), z / w), l = Math.hypot(x, z); return q < 1e-4 ? -min(w, f) : l * (1 - 1 / q); }, bodyD = (p) => radial(p[0], p[2], TB[0](p[1]), TB[1](p[1]), TB[2](p[1])), armD = (p) => { const y = min(p[1], 1.436), d = radial(p[0] - AR[3](y), abs(p[2]) - az - AR[4](y), AR[0](y) * k, AR[1](y) * k, AR[2](y) * k); return p[1] > 1.436 ? Math.hypot(max(d, 0), p[1] - 1.436) + min(d, 0) * .5 : d; };
    const cloth = (p) => smin(bodyD(p), armD(p), .060 * ease(1.315, 1.405, p[1])), near1 = (p) => ease(1.30, 1.37, p[1]) * (1 - ease(1.462, 1.485, p[1])); let from = mark();
    tube(BODY[style], seg, fine ? 30 : 7, skirt ? 8 : 0, 1, .9); melt(from, cloth, near1, .002, .05); const bodyEnd = V.length, bodyAt = from;
    if (!skirt) tube([[1.00, .134, .090, .094], [.90, .144, .094, .110], [.83, .143, .092, .108], [.775, .120, .070, .086], [.755, .070, .040, .050]], fine ? 22 : 7, fine ? 8 : 2, 0, 2, .95);
    for (const s of [-1, 1]) {
      const b = s < 0 ? 1 : 2; tube(style === 5 ? BARE : girl ? SLIM : LEG, fine ? 16 : 6, fine ? 20 : 5, b, style === 5 ? 0 : 2, 1, 0, s * lz); if (style === 1) tube([[.13, .028, .031, .036], [.075, .031, .036, .040]], fine ? 12 : 5, 1, b, 0, 1, 0, s * lz); shoe(s, s * lz, fine, girl);
      from = mark(); tube(ARM.map(([y, w, f, o, dx = 0, dz = 0]) => [y, w * k, f * k, o * k, dx, dz * s]), fine ? 18 : 6, fine ? 24 : 5, s < 0 ? 3 : 4, 1, 1, 0, s * az); melt(from, cloth, near1, .002, .05); for (let i = from; i < V.length; i += 10) { const p = [V[i], V[i + 1], V[i + 2]]; V[i + 6] -= .45 * ease(1.29, 1.34, p[1]) * (1 - ease(-.030, .012, bodyD(p) - armD(p))); } /* qo'ltiqqa yaqin joy kamroq buriladi */ if (fine) tube(ARM.map(([y, w, f, o, dx = 0, dz = 0]) => [y, w * k * .955, f * k * .955, o * k * .955, dx, dz * s]).filter((r) => r[0] > 1.2), 14, 9, s < 0 ? 3 : 4, 1, 1, 0, s * az); /* ichki yeng: qo'l ko'tarilganda qo'ltiq ochilib qolmaydi */ hand(s, s * az, fine, girl);
    }
    top(style, fine, girl);
    if (fine) { const sheath = (p) => { const y = p[1], d = bodyD([p[0], min(y, 1.478), p[2]]); return y > 1.478 ? Math.hypot(max(d, 0), y - 1.478) + min(d, 0) * .3 : d; }, joint = (p) => smin(sheath(p), neck.field(p), .034), am = (p) => ease(1.425, 1.450, p[1]) * (1 - ease(1.535, 1.560, p[1])) * (1 - ease(.095, .125, abs(p[2]))); melt(neck.at, joint, am, .0015, .03, neck.to, true); melt(bodyAt, joint, am, .0015, .03, bodyEnd, true);
      const sink = (a, b, f) => { for (let i = a; i < b; i += 10) if (abs(V[i + 2]) < .11 && V[i + 1] > 1.40) { const h = .0045 * f(V[i + 1] - .021 * (1 - ease(-.045, 0, V[i]))); for (let q = 0; q < 3; q++) V[i + q] -= V[i + 3 + q] * h; } }; sink(bodyAt, bodyEnd, (y) => ease(1.464, 1.486, y)); sink(neck.at, neck.to, (y) => 1 - ease(1.450, 1.468, y)); } // bosh burilganda ikki qatlam bir-birini yormaydi

  });
  // bosh, soch va yoqa: mashinada o'tirganlar uchun alohida ham kerak
  const top = (style, fine, girl) => {
    head(fine, girl, style === 3 || style === 5);
    if (style === 0) { if (fine) crop(CROP, .0215, .0075, .0085); else hair(fine, SHORT, .0150, false, 1, .009); tube([[1.462, .078, .062, .074, -.008], [1.488, .066, .056, .066, -.011], [1.510, .0610, .052, .063, -.013]], fine ? 26 : 7, fine ? 4 : 1, 0, 1, 1, 0, 0, 1); collar(fine, 1); }
    if (style === 4) { if (fine) crop(CROP, .0170, .0055, .0060); else hair(fine, SHORT, .0125, false, .4, .007); tube([[1.455, .080, .060, .074, -.008], [1.490, .063, .054, .065, -.012], [1.512, .0610, .052, .063, -.013]], fine ? 26 : 7, fine ? 4 : 1, 0, 9); collar(fine, 9, .97); }
    if (style === 2) { hair(fine, SHORT, .0050, false); cap(fine); tube([[1.462, .076, .061, .073, -.008], [1.504, .0610, .053, .063, -.013]], fine ? 24 : 7, fine ? 3 : 1, 0, 1); }
    if (style === 1) { hair(fine, TIED, .0070, true); cap(fine); braid(fine); }
    if (style === 3) hair(fine, LONG, .0165, true, 1);
    if (style === 5) scarf(fine);
  };
  // rulni yoki tizzani ushlagan kaft: x bilakdan barmoqqa 0..1.1 (1 = 8,5 sm), y kaft orqasiga, z yonga
  const grip = (s) => part(() => { const from = V.length; hand(1, 0, true, false); const bend = (p, y, w, a) => { const c = cos(a), n = sin(a), dy = p[1] - y, dw = p[2] - w; return [p[0], y + dy * c - dw * n, w + dy * n + dw * c]; };
    for (let i = from; i < V.length; i += 10) { const id = round(V[i + 8]), y0 = V[i + 1]; let p = [V[i], y0, V[i + 2]], n = [V[i + 3], V[i + 4], V[i + 5]]; const turn1 = (y, a) => { p = bend(p, y, -.004, a); n = bend(n, 0, 0, a); }; if (V[i + 7] > 9) V[i + 7] = 10;
      if (id >= 1 && id < 5) { const l = LEN[id - 1]; turn1(.822 - l * .76, .55 * ease(.822 - l * .69, .822 - l * .83, y0)); turn1(.822 - l * .44, .95 * ease(.822 - l * .35, .822 - l * .53, y0)); turn1(.822, .75 * ease(.831, .811, y0)); } else if (id === 0 && y0 < .85) turn1(.822, .75 * ease(.831, .811, y0));
      V[i] = (.925 - p[1]) / .085; V[i + 1] = 1 + p[2] + .010; V[i + 2] = s * p[0]; V[i + 3] = -n[1] / .085; V[i + 4] = n[2]; V[i + 5] = s * n[0]; const l = Math.hypot(V[i + 3], V[i + 4], V[i + 5]); for (let q = 3; q < 6; q++) V[i + q] /= l; V[i + 6] = 9; } });
  return { make, grip, top: (style) => part(() => top(style, true, FEMALE[style])), count: 6, FEMALE };
})();
