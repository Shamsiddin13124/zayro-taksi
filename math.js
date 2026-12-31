'use strict';
// Umumiy matematika va shakl yasash asboblari. Matritsalar ustunma-ustun, 16 ta son.
const T3 = (() => {
  const { PI, sin, cos, tan, abs, sign, min, max, exp, sqrt, hypot, floor, ceil, round, atan2 } = Math;
  const mix = (a, b, t) => a + (b - a) * t, clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
  const ease = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const wrap = (a) => a - 2 * PI * floor((a + PI) / (2 * PI)); // burchakni -PI..PI oralig'iga keltiradi
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const unit = (a) => { const l = hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
  const mat = (x, y, z, p) => [...x, 0, ...y, 0, ...z, 0, ...p, 1];
  const mul = (a, b, o = new Array(16)) => {
    for (let c = 0; c < 16; c += 4) { const p = b[c], q = b[c + 1], r = b[c + 2], s = b[c + 3]; for (let k = 0; k < 4; k++) o[c + k] = a[k] * p + a[4 + k] * q + a[8 + k] * r + a[12 + k] * s; }
    return o;
  };
  const place = (x, y, z, k = 1) => [k, 0, 0, 0, 0, k, 0, 0, 0, 0, k, 0, x, y, z, 1];
  const turn = (x, y, z, a, k = 1) => { const c = cos(a) * k, s = sin(a) * k; return [c, 0, -s, 0, 0, k, 0, 0, s, 0, c, 0, x, y, z, 1]; }; // tik o'q atrofida burilgan
  const heading = (x, y, z, yaw, k = 1) => turn(x, y, z, -yaw, k); // yaw: X dan Z ga qarab (o'ngga) burilish
  const rotX = (a) => [1, 0, 0, 0, 0, cos(a), sin(a), 0, 0, -sin(a), cos(a), 0, 0, 0, 0, 1];
  const rotY = (a) => turn(0, 0, 0, a);
  const rotZ = (a) => [cos(a), sin(a), 0, 0, -sin(a), cos(a), 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
  const undo = (m) => { // burish, siljitish va bir xil masshtabning teskarisi
    const q = 1 / (m[0] * m[0] + m[1] * m[1] + m[2] * m[2]), p = [m[12], m[13], m[14]], c = (i) => -(m[i] * p[0] + m[i + 1] * p[1] + m[i + 2] * p[2]) * q;
    return [m[0] * q, m[4] * q, m[8] * q, 0, m[1] * q, m[5] * q, m[9] * q, 0, m[2] * q, m[6] * q, m[10] * q, 0, c(0), c(4), c(8), 1];
  };
  const lookAt = (eye, to, up = [0, 1, 0]) => { const z = unit(sub(eye, to)), x = unit(cross(up, z)); return undo(mat(x, cross(z, x), z, eye)); };
  const lens = (fov, asp, n, f) => { const k = 1 / tan(fov / 2); return [k / asp, 0, 0, 0, 0, k, 0, 0, 0, 0, (f + n) / (n - f), -1, 0, 0, 2 * f * n / (n - f), 0]; };
  const random = (seed) => { let s = seed >>> 0 || 1; return () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };

  // --- shakllar ombori: har nuqta = joy(3) normal(3) qo'shimcha(3) tur(1) ---
  const V = [], I = [], W = [1, 1, 1];
  const part = (fn) => { const from = I.length; fn(); return [from, I.length - from]; };
  const sheet = (nu, nv, f, kind, col = W) => { // egri sirt: f(u, v) nuqtani beradi, normallar o'zi hisoblanadi
    const base = V.length / 10, P = [], N = [], weld = new Map();
    for (let b = 0; b <= nv; b++) for (let a = 0; a <= nu; a++) { P.push(f(a / nu, b / nv)); N.push([0, 0, 0]); }
    const tri = (i, j, k) => { const n = cross(sub(P[j], P[i]), sub(P[k], P[i])); for (const q of [i, j, k]) for (let d = 0; d < 3; d++) N[q][d] += n[d]; I.push(base + i, base + j, base + k); };
    for (let b = 0; b < nv; b++) for (let a = 0; a < nu; a++) { const i = b * (nu + 1) + a, k = i + nu + 1; tri(i, i + 1, k + 1); tri(i, k + 1, k); }
    const mid = [0, 0, 0], keys = P.map((p, i) => { const key = p.map((x) => round(x * 1e4)).join(), w = weld.get(key) || weld.set(key, [0, 0, 0]).get(key); for (let d = 0; d < 3; d++) { w[d] += N[i][d]; mid[d] += p[d] / P.length; } return key; });
    let out = 0; P.forEach((p, i) => { out += dot(N[i], sub(p, mid)); });
    P.forEach((p, i) => { const n = unit(weld.get(keys[i])).map((x) => x * (sign(out) || 1)); V.push(...p, ...n, ...(typeof col === 'function' ? col((i % (nu + 1)) / nu, floor(i / (nu + 1)) / nv) : col), kind); });
  };
  const face = (P, n, kind, cols = W) => { const at = V.length / 10; P.forEach((p, i) => V.push(...p, ...(n[0].length ? n[i] : n), ...(cols[0].length ? cols[i] : cols), kind)); I.push(at, at + 1, at + 2, at, at + 2, at + 3); }; // to'rtburchak
  const box = ([x, y, z], [a, b, c], kind, col = W, floorless = false) => {
    for (const [n, u, v] of [[[1, 0, 0], [0, 0, -1], [0, 1, 0]], [[-1, 0, 0], [0, 0, 1], [0, 1, 0]], [[0, 1, 0], [1, 0, 0], [0, 0, -1]], [[0, -1, 0], [1, 0, 0], [0, 0, 1]], [[0, 0, 1], [1, 0, 0], [0, 1, 0]], [[0, 0, -1], [-1, 0, 0], [0, 1, 0]]]) {
      if (floorless && n[1] < 0) continue;
      face([[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([s, t]) => [x + a * (n[0] + u[0] * s + v[0] * t), y + b * (n[1] + u[1] * s + v[1] * t), z + c * (n[2] + u[2] * s + v[2] * t)]), n, kind, col);
    }
  };
  const spin = (pts, kind, col = W, seg = 28, at = [0, 0, 0]) => sheet(seg, pts.length - 1, (u, v) => { const [r, y] = pts[round(v * (pts.length - 1))]; return [at[0] + r * cos(2 * PI * u), at[1] + y, at[2] + r * sin(2 * PI * u)]; }, kind, col); // aylanma jism
  const rod = (a, b, r0, r1, kind, col = W, seg = 7) => { // quvur yoki shox bo'lagi
    const f = unit(sub(b, a)), x = unit(cross(f, abs(f[1]) > .9 ? [1, 0, 0] : [0, 1, 0])), y = cross(f, x);
    sheet(seg, 1, (u, v) => { const r = mix(r0, r1, v), c = cos(2 * PI * u) * r, s = sin(2 * PI * u) * r; return [0, 1, 2].map((d) => mix(a[d], b[d], v) + x[d] * c + y[d] * s); }, kind, col);
  };
  const ring = (a, n) => { const c = cos(a), s = sin(a), k = (abs(c) ** n + abs(s) ** n) ** (-1 / n); return [c * k, s * k]; };
  const blob = (at, r, n, kind, col = W, seg = 20) => sheet(seg, seg >> 1, (u, v) => { const [h, g] = ring(PI * v, n), [c, s] = ring(2 * PI * u, n); return [at[0] + r[0] * g * c, at[1] - r[1] * h, at[2] + r[2] * g * s]; }, kind, col); // yumaloq jism
  const slab = (at, half, r, kind, col = W, seg = 32) => sheet(seg, seg >> 1, (u, v) => { const a = 2 * PI * u, b = PI * v; return [sin(b) * cos(a), -cos(b), sin(b) * sin(a)].map((x, i) => at[i] + (abs(x) < 1e-6 ? 0 : sign(x)) * (half[i] - r) + x * r); }, kind, col); // qirralari yumaloqlangan quti
  const curve = (pts) => (x) => {
    let k = 0; while (k < pts.length - 2 && x > pts[k + 1][0]) k++;
    const slope = (i) => { const a = pts[max(0, i - 1)], b = pts[min(pts.length - 1, i + 1)]; return (b[1] - a[1]) / (b[0] - a[0]); };
    const [x0, y0] = pts[k], [x1, y1] = pts[k + 1], h = x1 - x0, t = clamp((x - x0) / h, 0, 1), a = slope(k) * h, b = slope(k + 1) * h, d = y1 - y0;
    return y0 + t * (a + t * (3 * d - 2 * a - b + t * (a + b - 2 * d)));
  };
  return { PI, sin, cos, tan, abs, sign, min, max, exp, sqrt, hypot, floor, ceil, round, atan2, mix, clamp, ease, wrap, sub, dot, cross, unit, mat, mul, place, turn, heading, rotX, rotY, rotZ, undo, lookAt, lens, random, V, I, part, sheet, face, box, spin, rod, ring, blob, slab, curve };
})();
