'use strict';
// Eshik va yukxonani model geometriyasidan ajratish, ularni ochib-yopish, rulda va o'rindiqda o'tirgan odamlar.
const Anim = (() => {
  const { PI, sin, cos, abs, min, max, hypot, round } = Math, UNIT = 12000;
  // yon ko'rinishdagi kesish chiziqlari (model o'lchamida): [x, y] ko'pburchaklar, soat miliga teskari, har biri qavariq
  const CUT = {
    byd: { glass: 1.24, F: [[[-.18, .36], [.96, .36], [.96, 1.22], [.08, 1.71], [-.18, 1.71]]], R: [[[-.98, .36], [-.18, .36], [-.18, 1.71], [-1.12, 1.69], [-1.24, 1.05], [-1.12, .70]]],
      T: [{ poly: [[-2.8, .92], [-2.02, .92], [-1.66, 1.95], [-2.8, 1.95]], z: .76 }], hf: [.95, .93], hr: [-.19, .93], ht: [-1.74, 1.70], bin: [-2.02, .86], lift: 1.25 },
    u9: { glass: .95, F: [[[-.05, .25], [.88, .25], [1.08, .95], [-.38, 1.31], [-.56, 1.02]]], hf: [.98, .93], scissor: true },
    gentra: { glass: 1.03, F: [[[-.22, .26], [.83, .26], [.85, .98], [.07, 1.46], [-.38, 1.46]]], R: [], T: [{ poly: [[-2.8, .93], [-1.93, .93], [-1.93, 1.30], [-2.8, 1.30]], z: .70 }], hf: [.83, .86], hr: [-.235, .85], ht: [-1.93, 1.10], bin: [-1.98, .66], lift: 1.0 },
    cobalt: { glass: 1.08, F: [[[-.17, .29], [.95, .29], [.96, 1.02], [.09, 1.49], [-.26, 1.49]]], R: [], T: [{ poly: [[-2.8, .99], [-1.84, .99], [-1.84, 1.36], [-2.8, 1.36]], z: .70 }], hf: [.95, .88], hr: [-.17, .86], ht: [-1.84, 1.15], bin: [-1.93, .68], lift: 1.0 },
    malibu: { glass: 1.08, F: [[[-.27, .33], [.90, .33], [.93, 1.06], [.08, 1.52], [-.38, 1.52]]], R: [[[-1.06, .33], [-.27, .33], [-.38, 1.52], [-1.16, 1.46], [-1.38, 1.08], [-1.24, .70]]],
      T: [{ poly: [[-2.9, .97], [-2.06, .97], [-2.06, 1.34], [-2.9, 1.34]], z: .74 }], hf: [.90, .98], hr: [-.29, .98], ht: [-2.06, 1.12], bin: [-2.16, .66], lift: 1.0 },
    zayro: { glass: 1.13, F: [[[-.138, .365], [.985, .365], [1.02, .74], [1.0, 1.04], [.22, 1.60], [-.138, 1.64]]], R: [[[-.915, .365], [-.138, .365], [-.138, 1.64], [-1.05, 1.60], [-1.32, 1.10], [-1.31, .95], [-1.08, .76]]],
      T: [{ poly: [[-2.7, .80], [-2.02, .80], [-1.68, 1.40], [-1.64, 1.47], [-2.7, 1.47]], z: .74 }], hf: [1.0, .95], hr: [-.15, .96], ht: [-1.66, 1.46], bin: [-1.80, .68], lift: 1.2 },
    // yangi mashinalar: chiziqlar modelning eshik tirqishlari bo'ylab olingan. z: kesish boshlanadigan yon masofa, slide: suriladigan eshik
    spark: { glass: 1.08, z: .50, F: [[[-.33, .27], [.74, .25], [.82, .90], [.78, 1.10], [.50, 1.37], [.10, 1.54], [-.45, 1.57]]], R: [[[-.87, .28], [-.33, .27], [-.45, 1.57], [-1.0, 1.55], [-1.27, 1.42], [-1.38, 1.15], [-1.35, .90]]],
      T: [{ poly: [[-2.4, .80], [-1.72, .80], [-1.36, 1.54], [-2.4, 1.54]], z: .54 }], hf: [.80, .72], hr: [-.35, .74], ht: [-1.36, 1.50], bin: [-1.45, .74], lift: 1.25 },
    matiz: { glass: 1.03, z: .50, F: [[[-.32, .29], [.74, .29], [.79, .70], [.79, 1.0], [.50, 1.27], [.15, 1.44], [-.44, 1.47]]], R: [[[-.80, .29], [-.32, .29], [-.44, 1.47], [-1.0, 1.46], [-1.25, 1.35], [-1.36, 1.10], [-1.30, .75]]],
      T: [{ poly: [[-2.4, .70], [-1.76, .70], [-1.36, 1.48], [-2.4, 1.48]], z: .52 }], hf: [.77, .72], hr: [-.34, .74], ht: [-1.36, 1.45], bin: [-1.45, .68], lift: 1.25 },
    nexia1: { glass: 1.0, F: [[[-.21, .32], [.80, .32], [.85, .65], [.83, .95], [.28, 1.36], [.18, 1.40], [-.29, 1.42]]], R: [[[-.87, .32], [-.21, .32], [-.29, 1.42], [-1.0, 1.39], [-1.19, .95], [-1.15, .62]]],
      T: [{ poly: [[-2.8, .97], [-1.70, .97], [-1.70, 1.28], [-2.8, 1.28]], z: .64 }], hf: [.83, .82], hr: [-.22, .82], ht: [-1.70, 1.07], bin: [-1.90, .64], lift: 1.0 },
    nexia2: { glass: .98, F: [[[-.21, .20], [.81, .19], [.86, .50], [.84, .86], [.28, 1.36], [.10, 1.40], [-.28, 1.41]]], R: [[[-.84, .21], [-.21, .20], [-.28, 1.41], [-1.0, 1.39], [-1.17, .90], [-1.15, .57]]],
      T: [{ poly: [[-2.8, .94], [-1.68, .94], [-1.68, 1.25], [-2.8, 1.25]], z: .62 }], hf: [.84, .76], hr: [-.22, .76], ht: [-1.68, 1.05], bin: [-1.90, .60], lift: 1.0 },
    nexia3: { glass: 1.07, F: [[[-.16, .33], [.99, .33], [1.04, .65], [1.03, .98], [.88, 1.15], [.40, 1.43], [-.28, 1.53]]], R: [[[-.80, .34], [-.16, .33], [-.28, 1.53], [-.85, 1.47], [-1.20, 1.28], [-1.29, 1.10], [-1.25, .85]]],
      T: [{ poly: [[-2.8, 1.04], [-1.72, 1.04], [-1.72, 1.40], [-2.8, 1.40]], z: .64 }], hf: [1.02, .84], hr: [-.18, .84], ht: [-1.72, 1.17], bin: [-1.88, .68], lift: 1.0 },
    lacetti: { glass: 1.0, F: [[[-.18, .27], [.90, .27], [.92, .60], [.90, .92], [.50, 1.22], [.20, 1.36], [-.30, 1.40]]], R: [[[-.90, .27], [-.18, .27], [-.30, 1.40], [-.80, 1.36], [-1.15, 1.22], [-1.24, 1.0], [-1.22, .68]]],
      T: [{ poly: [[-2.8, .95], [-1.78, .95], [-1.78, 1.30], [-2.8, 1.30]], z: .66 }], hf: [.91, .84], hr: [-.20, .84], ht: [-1.78, 1.07], bin: [-1.95, .64], lift: 1.0 },
    onix: { glass: 1.06, F: [[[-.07, .27], [.97, .26], [1.02, .60], [1.01, .98], [.60, 1.34], [.30, 1.47], [-.19, 1.51]]], R: [[[-.72, .29], [-.07, .27], [-.19, 1.51], [-.70, 1.48], [-1.10, 1.34], [-1.16, 1.10], [-1.14, .95]]],
      T: [{ poly: [[-2.8, 1.08], [-1.82, 1.08], [-1.82, 1.45], [-2.8, 1.45]], z: .66 }], hf: [1.0, .86], hr: [-.09, .86], ht: [-1.82, 1.20], bin: [-1.95, .68], lift: 1.0 },
    tracker: { glass: 1.13, F: [[[-.22, .32], [.81, .32], [.86, .70], [.86, 1.12], [.40, 1.42], [.10, 1.55], [-.34, 1.58]]], R: [[[-.90, .36], [-.22, .32], [-.34, 1.58], [-1.05, 1.56], [-1.25, 1.25], [-1.30, 1.10], [-1.21, .80]]],
      T: [{ poly: [[-2.8, .88], [-2.08, .88], [-1.66, 1.68], [-2.8, 1.68]], z: .62 }], hf: [.85, .88], hr: [-.24, .90], ht: [-1.68, 1.58], bin: [-1.80, .80], lift: 1.25 },
    orlando: { glass: 1.11, F: [[[-.07, .40], [.99, .36], [1.02, .70], [1.0, 1.06], [.50, 1.42], [.20, 1.54], [-.20, 1.56]]], R: [[[-.93, .41], [-.07, .40], [-.20, 1.56], [-1.07, 1.53], [-1.20, 1.20], [-1.22, .85]]],
      T: [{ poly: [[-2.8, .85], [-2.20, .85], [-1.76, 1.74], [-2.8, 1.74]], z: .70 }], hf: [1.0, .98], hr: [-.10, 1.0], ht: [-1.78, 1.58], bin: [-1.95, .80], lift: 1.25 },
    captiva: { glass: 1.22, F: [[[-.19, .54], [.92, .53], [.95, .80], [.93, 1.20], [.60, 1.50], [.20, 1.67], [-.30, 1.72]]], R: [[[-.87, .57], [-.19, .54], [-.30, 1.72], [-1.06, 1.70], [-1.23, 1.28], [-1.25, .98]]],
      T: [{ poly: [[-2.9, .90], [-2.25, .90], [-1.86, 1.86], [-2.9, 1.86]], z: .68 }], hf: [.94, .92], hr: [-.21, .94], ht: [-1.88, 1.74], bin: [-2.02, .84], lift: 1.25 },
    equinox: { glass: 1.25, F: [[[-.22, .47], [.92, .46], [.94, .90], [.91, 1.22], [.60, 1.50], [.20, 1.69], [-.33, 1.74]]], R: [[[-1.08, .50], [-.22, .47], [-.33, 1.74], [-.95, 1.71], [-1.35, 1.45], [-1.44, 1.30], [-1.43, .95]]],
      T: [{ poly: [[-2.9, .90], [-2.30, .90], [-1.82, 1.86], [-2.9, 1.86]], z: .70 }], hf: [.93, .94], hr: [-.24, .96], ht: [-1.85, 1.74], bin: [-2.05, .88], lift: 1.25 },
    traverse: { glass: 1.29, F: [[[-.02, .50], [1.10, .49], [1.16, .90], [1.14, 1.24], [.60, 1.60], [.30, 1.77], [-.10, 1.80]]], R: [[[-1.03, .51], [-.02, .50], [-.10, 1.80], [-1.08, 1.79], [-1.20, 1.35], [-1.25, 1.0]]],
      T: [{ poly: [[-3.0, .95], [-2.50, .95], [-2.10, 1.96], [-3.0, 1.96]], z: .72 }], hf: [1.14, .98], hr: [-.04, 1.0], ht: [-2.14, 1.80], bin: [-2.22, .92], lift: 1.25 },
    tahoe: { glass: 1.33, F: [[[0, .46], [1.07, .45], [1.17, .90], [1.15, 1.35], [.85, 1.60], [.50, 1.80], [-.03, 1.87]]], R: [[[-.82, .48], [0, .46], [-.03, 1.87], [-.95, 1.86], [-1.13, 1.45], [-1.16, 1.20], [-1.05, .92]]],
      T: [{ poly: [[-3.0, .75], [-2.53, .75], [-2.25, 1.96], [-3.0, 1.96]], z: .78 }], hf: [1.15, 1.0], hr: [-.02, 1.02], ht: [-2.28, 1.86], bin: [-2.25, .90], lift: 1.25 },
    damas: { glass: 1.26, z: .48, slide: true, F: [[[.42, .68], [1.27, .68], [1.34, 1.20], [1.0, 1.66], [.88, 1.75], [.42, 1.78]]], R: [[[-.74, .42], [.36, .42], [.36, 1.80], [-.74, 1.80]]],
      T: [{ poly: [[-2.4, .72], [-1.70, .72], [-1.46, 1.95], [-2.4, 1.95]], z: .58 }], hf: [1.30, .74], hr: [.36, .74], ht: [-1.50, 1.86], bin: [-1.50, .72], lift: 1.25 }
  };

  // --- uchburchaklarni tekisliklar bo'yicha kesish ---
  const planes = (poly, z) => { const out = []; for (let i = 0; i < poly.length; i++) { const [ax, ay] = poly[i], [bx, by] = poly[(i + 1) % poly.length], nx = by - ay, ny = ax - bx; out.push([nx, ny, 0, nx * ax + ny * ay]); } return out.concat(z); }; // n·p <= d bo'lsa ichkarida
  const mixV = (a, b, t) => ({ p: a.p.map((v, i) => v + (b.p[i] - v) * t), n: a.n.map((v, i) => v + (b.n[i] - v) * t), c: a.c + (b.c - a.c) * t, k: a.k });
  const halve = (poly, [a, b, c, d]) => { const ins = [], out = []; for (let i = 0; i < poly.length; i++) { const p = poly[i], q = poly[(i + 1) % poly.length], e = a * p.p[0] + b * p.p[1] + c * p.p[2] - d, f = a * q.p[0] + b * q.p[1] + c * q.p[2] - d; (e <= 0 ? ins : out).push(p); if (e * f < 0) { const m = mixV(p, q, e / (e - f)); ins.push(m); out.push(m); } } return [ins.length > 2 ? ins : null, out.length > 2 ? out : null]; };
  const carve = (polys, pieces) => { const taken = []; let rest = polys; for (const piece of pieces) { const next = []; for (const poly of rest) { let cur = poly; const left = []; for (const pl of piece) { const [ins, out] = halve(cur, pl); if (out) left.push(out); cur = ins; if (!cur) break; } if (cur) { taken.push(cur); next.push(...left); } else next.push(poly); } rest = next; } return [taken, rest]; };

  const split = (id, g) => { // g = { parts, v: Uint8Array (12 bayt), i }
    const C = CUT[id]; if (!C) return g;
    const src = new DataView(g.v.buffer, g.v.byteOffset, g.v.byteLength), I = g.i, verts = [], index = [], parts = {};
    for (let k = 0; k < g.v.length; k++) verts.push(g.v[k]);
    let count = g.v.length / 12; const made = new Map();
    const read = (j) => { const o = j * 12; return { j, p: [src.getInt16(o, true) / UNIT, src.getInt16(o + 2, true) / UNIT, src.getInt16(o + 4, true) / UNIT], k: src.getUint8(o + 6), c: src.getUint8(o + 7), n: [src.getInt8(o + 8), src.getInt8(o + 9), src.getInt8(o + 10)] }; };
    const write = (q) => { if (q.j !== undefined) return q.j; const key = q.p.map((v) => round(v * UNIT)).join() + ',' + q.k + ',' + round(q.c); let j = made.get(key); if (j !== undefined) return j; const b = new DataView(new ArrayBuffer(12)); q.p.forEach((v, i) => b.setInt16(i * 2, max(-32767, min(32767, round(v * UNIT))), true)); b.setUint8(6, q.k); b.setUint8(7, round(q.c)); q.n.forEach((v, i) => b.setInt8(8 + i, round(v))); for (let i = 0; i < 12; i++) verts.push(b.getUint8(i)); j = count++; made.set(key, j); return j; };
    const emit = (name, polys) => { const from = index.length; for (const p of polys) { const ids = p.map(write); for (let i = 1; i + 1 < ids.length; i++) index.push(ids[0], ids[i], ids[i + 1]); } parts[name] = [from, index.length - from]; };
    const side = (s, z) => [[0, 0, -s, -z]]; // s = -1 chap (z < -z0), +1 o'ng
    for (const name in g.parts) if (!/^(core|salon|pane)/.test(name)) { const [from, n] = g.parts[name], at = index.length; for (let k = from; k < from + n; k++) index.push(I[k]); parts[name] = [at, n]; }
    for (const base of ['core', 'salon', 'pane']) {
      let polys = []; const [from, n] = g.parts[base]; for (let k = from; k < from + n; k += 3) polys.push([read(I[k]), read(I[k + 1]), read(I[k + 2])]);
      const zmin = (C.z || .56) + (base === 'salon' ? .10 : 0);
      for (const [key, list, s] of [['FL', C.F, -1], ['FR', C.F, 1], ['L', C.R, -1], ['R', C.R, 1]]) {
        const have = g.parts[base + key]; if (have && have[1]) { const at = index.length; for (let k = have[0]; k < have[0] + have[1]; k++) index.push(I[k]); parts[base + key] = [at, have[1]]; continue; }
        if (!list || !list.length) { parts[base + key] = [index.length, 0]; continue; }
        const [taken, rest] = carve(polys, list.map((p) => planes(p, side(s, zmin)))); polys = rest; emit(base + key, taken);
      }
      if (C.T) { const [taken, rest] = carve(polys, C.T.map((t) => planes(t.poly, [[0, 0, 1, t.z], [0, 0, -1, t.z]]))); polys = rest; emit(base + 'T', taken); }
      emit(base, polys);
    }
    return { parts, v: Uint8Array.from(verts), i: Uint32Array.from(index) };
  };

  // --- ochilish holati: ish (yo'lovchi) va qo'lda (garaj, haydovchi) talablaridan kattasi ---
  const KEYS = ['FL', 'FR', 'L', 'R', 'T'], now = { FL: 0, FR: 0, L: 0, R: 0, T: 0 }, manual = { FL: 0, FR: 0, L: 0, R: 0, T: 0 }, job = { FL: 0, FR: 0, L: 0, R: 0, T: 0 };
  const step = (dt) => { for (const k of KEYS) { const want = max(manual[k], job[k]), d = want - now[k]; now[k] += max(-1.9 * dt, min(1.5 * dt, d)); } };
  const reset = () => { for (const k of KEYS) now[k] = manual[k] = job[k] = 0; };
  const ease = (x) => x * x * (3 - 2 * x), T3m = () => T3;
  // har bir qism uchun mashina koordinatasidagi burilish matritsasi
  const matrices = (id, SCALE) => {
    const C = CUT[id], { mul, place, heading, rotZ } = T3m(), out = {};
    const around = (x, y, z, r) => mul(place(x * SCALE, y * SCALE, z * SCALE), mul(r, place(-x * SCALE, -y * SCALE, -z * SCALE)));
    for (const k of KEYS) {
      const a = ease(now[k]); if (a < .004) { out[k] = null; continue; }
      if (k === 'T') { if (C.ht) out[k] = around(C.ht[0], C.ht[1], 0, rotZ(-C.lift * a)); continue; }
      const s = k.endsWith('L') ? -1 : 1, front = k[0] === 'F', h = front ? C.hf : C.hr; if (!h) continue; if (C.slide && !front) { out[k] = place(-1.02 * a * SCALE, 0, s * .09 * min(1, a * 5) * SCALE); continue; }
      out[k] = C.scissor ? around(h[0], .80, s * h[1], mul(heading(0, 0, 0, -s * .30 * a), rotZ(-.95 * a))) : around(h[0], 0, s * h[1], heading(0, 0, 0, -s * (front ? 1.05 : 1.0) * a));
    }
    return out;
  };

  // --- odamlar ---
  const K = .92; // odam modeli o'lchami
  const xform = (m, p) => [m[12] + m[0] * p[0] + m[4] * p[1] + m[8] * p[2], m[13] + m[1] * p[0] + m[5] * p[1] + m[9] * p[2], m[14] + m[2] * p[0] + m[6] * p[1] + m[10] * p[2]];
  const norm = (v) => { const l = hypot(...v) || 1; return v.map((x) => x / l); }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const limb = (a, b, r) => { // birlik bo'lak (x bo'ylab, y = 1 da) ni a dan b gacha cho'zish
    const x = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], d = norm(x), y = norm(cross(cross(d, abs(d[1]) > .95 ? [1, 0, 0] : [0, 1, 0]), d)), z = cross(d, y);
    return [x[0], x[1], x[2], 0, y[0] * r, y[1] * r, y[2] * r, 0, z[0] * r, z[1] * r, z[2] * r, 0, a[0] - y[0] * r, a[1] - y[1] * r, a[2] - y[2] * r, 1];
  };
  const elbow = (s, h, out) => { // yelka va qo'l uchi orasidagi tirsak: pastga va yonga bukiladi
    const L = .30, mid = s.map((v, i) => (v + h[i]) / 2), d = hypot(h[0] - s[0], h[1] - s[1], h[2] - s[2]), k = Math.sqrt(max(0, L * L - d * d / 4)), o = norm(out); return mid.map((v, i) => v + o[i] * k);
  };
  const up = (m, v) => [m[0] * v[0] + m[4] * v[1] + m[8] * v[2], m[1] * v[0] + m[5] * v[1] + m[9] * v[2], m[2] * v[0] + m[6] * v[1] + m[10] * v[2]];
  // o'tirgan odam: shell = mashina matritsasi, head = bosh markazi (sahna birligida), hands = ikki qo'l nuqtasi (mashina koordinatasida)
  const seated = (out, shell, head, col, seed, style, hands, hide) => {
    const { mul, place } = T3m(), o = [head[0] - K * .018, head[1] - K * 1.635, head[2]], m = mul(shell, mul(place(o[0], o[1], o[2]), [K, 0, 0, 0, 0, K, 0, 0, 0, 0, K, 0, 0, 0, 0, 1])), S = Shapes.sit;
    const push = (shape, mat) => out.push({ shape, m: mat, col, seed, soft: style });
    push(S.legs[style === 1 || style === 5 ? 1 : 0], m); if (!hide) { push(S.torso, m); push(S.head[style], m); }
    [-1, 1].forEach((s, i) => { const sh = [o[0] - K * .035, o[1] + K * 1.40, o[2] + s * K * .20], h = hands[i], e = elbow(sh, h, [-.2, -1, s * .8]);
      push(S.upper, limb(xform(shell, sh), xform(shell, e), 1)); push(S.fore, limb(xform(shell, e), xform(shell, h), 1)); const d = norm([h[0] - e[0], h[1] - e[1], h[2] - e[2]]); push(S.hand, limb(xform(shell, h), xform(shell, [h[0] + d[0] * .085, h[1] + d[1] * .085, h[2] + d[2] * .085]), 1)); });
  };
  const driver = (out, shell, car, steer, inside) => {
    const { mul, place, rotZ, rotX } = T3m(), head = [car.eye[0] - .075, car.eye[1] - .012, car.eye[2]], a = max(-1.25, min(1.25, steer * 13)), w = mul(place(...car.helm), mul(rotZ(-.42), rotX(a)));
    seated(out, shell, head, [.42, .55, .74], .31, 0, [xform(w, [.005, .02, -.168]), xform(w, [.005, .02, .168])], inside);
  };
  const rider = (out, shell, car, side, col, seed, style, front) => {
    const head = [car.eye[0] - (front ? .12 : .98), car.eye[1] - .03, side * abs(car.eye[2]) * (front ? 1 : 1.12)], o = [head[0] - K * .018, head[1] - K * 1.635, head[2]];
    seated(out, shell, head, col, seed, style, [[o[0] + .27, o[1] + K * 1.0, o[2] - .10], [o[0] + .27, o[1] + K * 1.0, o[2] + .10]], false);
  };
  return { CUT, split, step, reset, matrices, now, manual, job, driver, rider, limb };
})();
