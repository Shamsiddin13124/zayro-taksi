'use strict';
// Chizuvchi: shaharning qimirlamas qismini kataklarga bo'lib saqlaydi, har kadrda faqat ko'rinadiganini videokartaga yuboradi.
// Tartib: yaqin soya, (kerak bo'lsa) uzoq soya, mashinada aks etadigan manzara, asosiy manzara, shaffof narsalar.
const Render = (cv) => {
  const { PI, sin, cos, abs, min, max, hypot, floor, ceil, round, sqrt, mix, clamp, ease, sub, dot, cross, unit, mul, place, turn, heading, undo, lookAt, lens } = T3;
  const gl = cv.getContext('webgl2', { antialias: window.AA !== 0, alpha: false, powerPreference: 'high-performance', stencil: false }); if (!gl) return null;
  const SH = Shaders, S = Shapes, SCALE = .942, TINY = SCALE / 12000; // model aslidan 6% katta: haqiqiy o'lchamga keltiriladi

  // --- dasturlar: hammasi birdan kompilyatsiyaga beriladi, natija birinchi ishlatilganda so'raladi ---
  const program = (vs, fs) => { const p = gl.createProgram(); for (const [t, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) { const s = gl.createShader(t); gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(p, s); } gl.linkProgram(p); return { p }; };
  const UNIT = { uS: 0, uS2: 1, uT: 2, uSky: 3, uLeaf: 4, uBoard: 5, uMat: 6, uGlow: 7, uShade: 8, uEnv: 9, uD: 10, uD2: 11, uRel: 12, uScr: 13, uLive: 14 }; // uD, uD2: o'sha soya xaritalari, taqqoslashsiz (barglar uchun)
  const ready = (q) => {
    if (q.u) return q; if (!gl.getProgramParameter(q.p, gl.LINK_STATUS) && !gl.isContextLost()) throw Error((gl.getProgramInfoLog(q.p) || '') + gl.getAttachedShaders(q.p).map((s) => gl.getShaderInfoLog(s)).join('\n'));
    q.u = {}; gl.useProgram(q.p); for (let i = (gl.getProgramParameter(q.p, gl.ACTIVE_UNIFORMS) || 0) - 1; i >= 0; i--) { const n = gl.getActiveUniform(q.p, i).name.replace('[0]', ''); q.u[n] = gl.getUniformLocation(q.p, n); if (n in UNIT) gl.uniform1i(q.u[n], UNIT[n]); } return q;
  };
  const NOPZ = new Float32Array(24);
  const send = (q, vals) => { for (const k in vals) { const l = q.u[k], v = vals[k], n = v.length; if (!l) continue; if (n === undefined) gl.uniform1f(l, v); else if (n === 16) gl.uniformMatrix4fv(l, false, v); else if (n === 9) gl.uniformMatrix3fv(l, false, v); else if (n > 16) gl.uniform4fv(l, v); else if (n === 12) gl.uniform4fv(l, v); else gl['uniform' + n + 'fv'](l, v); } };
  // har manzara dasturining ikki xili bor: to'liq va kunduzgi (chiroqlar hisobisiz, arzonroq)
  const pro = {}, twin = {}, make = (name, vs, fs, both) => { pro[name] = program(vs, fs); if (both) { const d = (s) => s.replace('#version 300 es\n', '#version 300 es\n#define DAYONLY\n'); twin[name] = { all: pro[name], day: program(d(vs), d(fs)) }; } };
  make('bake', SH.QUAD, SH.BAKE); make('relief', SH.QUAD, SH.RELIEF); make('cast', SH.VS, SH.PLAIN); make('sift', SH.VS, SH.SIFT); make('folkCast', SH.VS_FOLK, SH.PLAIN); make('mini', SH.VS, SH.MINI); make('miniLand', SH.VS_LAND, SH.MINI_LAND); make('sky', SH.VS, SH.SKY); make('fx', SH.VS, SH.FX); make('glass', SH.VS_DENTS, SH.PANE); make('uy', SH.VS, SH.INDOOR);
  make('road', SH.VS_LAND, SH.ROAD, true); make('land', SH.VS_LAND, SH.BLOCK, true); make('wall', SH.VS, SH.WALL, true); make('shiny', SH.VS, SH.GLASS, true); make('town', SH.VS, SH.TOWN, true); make('rare', SH.VS, SH.RARE, true); make('leaf', SH.VS_LEAF, SH.LEAF, true); make('car', SH.VS_DENTS, SH.CAR, true); make('folk', SH.VS_FOLK, SH.FOLK, true);
  // --- buferlar ---
  const attr = (list, stride) => list.forEach(([n, type, norm, o], i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, type, norm, stride, o); });
  const mesh = (data, index, use, list, stride) => { const vao = gl.createVertexArray(), vb = gl.createBuffer(); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, data, use); if (index) { gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, index, gl.STATIC_DRAW); } attr(list, stride); return { vao, vb }; };
  const F = gl.FLOAT, F40 = [[3, F, false, 0], [3, F, false, 12], [3, F, false, 24], [1, F, false, 36]], solid = mesh(new Float32Array(T3.V), new Uint32Array(T3.I), gl.STATIC_DRAW, F40, 40);
  const INST = 24; let ROOM = 5000, inst = new Float32Array(ROOM * INST); const instB = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, instB); gl.bufferData(gl.ARRAY_BUFFER, inst.byteLength, gl.DYNAMIC_DRAW);
  const many = (vao) => { gl.bindVertexArray(vao); for (let i = 4; i < 10; i++) { gl.enableVertexAttribArray(i); gl.vertexAttribDivisor(i, 1); } }; many(solid.vao);
  // shu'la, tutun, uchqun, yomg'ir: har kadrda yangidan yoziladigan to'rtburchaklar
  const QUADS = 2800, live = new Float32Array(QUADS * 40), quadI = new Uint32Array(QUADS * 6); for (let i = 0; i < QUADS; i++) quadI.set([0, 1, 2, 0, 2, 3].map((k) => i * 4 + k), i * 6);
  const ribbon = mesh(live, quadI, gl.DYNAMIC_DRAW, F40, 40); many(ribbon.vao);
  const SKIDS = 1600, skidV = new Float32Array(SKIDS * 40), skids = mesh(skidV, quadI.length >= SKIDS * 6 ? quadI : (() => { const q = new Uint32Array(SKIDS * 6); for (let i = 0; i < SKIDS; i++) q.set([0, 1, 2, 0, 2, 3].map((k) => i * 4 + k), i * 6); return q; })(), gl.DYNAMIC_DRAW, F40, 40); many(skids.vao); let skidN = 0, skidAt = 0;

  // --- yer to'ri ---
  const land = (() => {
    const V = [], I = [], C = City, v = (p, n, u, a) => { V.push(...p, ...n, ...u, ...a); return V.length / 14 - 1; }, quad = (a, b, c, d) => I.push(a, b, c, a, c, d), UP = [0, 1, 0];
    const slope = (x, z) => { const g = (C.lift(x, z + .3) - C.lift(x, z - .3)) / .6; return unit([0, 1, -g]); };
    for (const s of C.segments) { // ko'cha bo'laklari
      const cuts = [0]; if (s.bridge) for (let z = C.ARCH[0]; z <= C.ARCH[1] + .01; z += (C.ARCH[1] - C.ARCH[0]) / 20) cuts.push(z - s.from); cuts.push(s.len); const flags = [0, s.a.arms.length > 2 ? 1 : 0, s.b.arms.length > 2 ? 1 : 0, 0]; let last = null;
      for (const u of cuts) { const row = [-s.half, s.half].map((w) => { const x = s.axis === 'x' ? s.from + u : s.c - w, z = s.axis === 'x' ? s.c + w : s.from + u; return v([x, C.lift(x, z), z], s.bridge ? slope(x, z) : UP, [u, w, s.len, +s.wide], flags); }); if (last) quad(last[0], row[0], row[1], last[1]); last = row; }
    }
    for (const n of C.nodes) { const x = n.hx + C.ROUND, z = n.hz + C.ROUND; quad(...[[-x, -z], [x, -z], [x, z], [-x, z]].map(([a, b]) => v([n.x + a, 0, n.z + b], UP, [a, b, n.hx, n.hz], [1, 0, 0, 0]))); }
    const A = C.ARENA; quad(...[[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => v([A.x + a * A.hx, 0, A.z + b * A.hz], UP, [a * A.hx, b * A.hz, A.hx, A.hz], [7, 0, 0, 0]))); // drift maydoni
    const split = I.length; // shu yergacha yo'llar, keyin kvartallar
    const outline = (b, r, seg, step) => { // yumaloq burchakli to'rtburchak chegarasi
      const P = []; for (const [sx, sz, a0] of [[1, 1, 0], [-1, 1, PI / 2], [-1, -1, PI], [1, -1, 1.5 * PI]]) for (let i = 0; i <= seg; i++) { const a = a0 + i / seg * PI / 2; P.push([b.cx + sx * (b.hx - r) + r * cos(a), b.cz + sz * (b.hz - r) + r * sin(a), cos(a), sin(a)]); }
      if (!step) return P; const Q = []; P.forEach((p, i) => { const q = P[(i + 1) % P.length], l = hypot(q[0] - p[0], q[1] - p[1]), n = max(1, ceil(l / step)); for (let k = 0; k < n; k++) Q.push(p.map((e, d) => mix(e, q[d], k / n))); }); return Q;
    };
    const kerb = (P) => { let s = 0, last = null, first = null; const at = (p, d, y) => { const x = p[0] - p[2] * d, z = p[1] - p[3] * d; return [x, y + C.lift(x, z), z]; }; for (let i = 0; i <= P.length; i++) { const p = P[i % P.length], q = P[(i + P.length - 1) % P.length]; if (i) s += hypot(p[0] - q[0], p[1] - q[1]); const out = [p[2], .12, p[3]], row = [v(at(p, 0, -.25), out, [s, 0, 0, 0], [3, 0, 0, 0]), v(at(p, 0, C.CURB - .03), out, [s, .3, 0, 0], [3, 0, 0, 0]), v(at(p, .03, C.CURB), UP, [s, .35, 0, 0], [3, 0, 0, 0]), v(at(p, .17, C.CURB), UP, [s, .5, 0, 0], [3, 0, 0, 0])]; if (last) for (let k = 0; k < 3; k++) quad(last[k], last[k + 1], row[k + 1], row[k]); last = row; } };
    const top = (b, P, kind, style, r) => { const mid = v([b.cx, C.CURB, b.cz], UP, [0, 0, b.hx, b.hz], [kind, r, style, 0]); let last = null; for (let i = 0; i <= P.length; i++) { const p = P[i % P.length], x = p[0] - p[2] * .17, z = p[1] - p[3] * .17, k = v([x, C.CURB + C.lift(x, z), z], UP, [x - b.cx, z - b.cz, b.hx, b.hz], [kind, r, style, 0]); if (last !== null) I.push(mid, k, last); last = k; } };
    const STYLE = { p: 3, d: 2, g: 1, b: 1, o: 1 };
    for (const b of C.blocks) {
      if (b.kind === 'n') { // shahar cheti: maydonlar oldida plitka
        const along = b.hx > b.hz, cuts = along ? (b === C.belts.n ? [b.x0, C.MX - 78, C.MX + 78, b.x1] : [b.x0, C.MX - 66, C.MX + 66, b.x1]) : (b === C.belts.w ? [b.z0, C.MZ - 48, C.MZ + 48, b.z1] : [b.z0, 90, 218, C.MZ - 54, C.MZ + 54, b.z1]);
        for (let i = 0; i < cuts.length - 1; i++) quad(...(along ? [[cuts[i], b.z0], [cuts[i + 1], b.z0], [cuts[i + 1], b.z1], [cuts[i], b.z1]] : [[b.x0, cuts[i]], [b.x1, cuts[i]], [b.x1, cuts[i + 1]], [b.x0, cuts[i + 1]]]).map(([x, z]) => v([x, C.CURB, z], UP, [x - b.cx, z - b.cz, b.hx, b.hz], [2, .1, i % 2, 0]))); kerb(outline(b, .1, 1)); continue;
      }
      if (b.kind === 'w') { // anhor: qirg'oq, tosh devor, suv
        const P = outline(b, b.r, 7, 1.6); kerb(P); let last = null, s = 0; for (let i = 0; i <= P.length; i++) { const p = P[i % P.length], q = P[(i + P.length - 1) % P.length]; if (i) s += hypot(p[0] - q[0], p[1] - q[1]); const at = (d, y, bank) => { const x = p[0] - p[2] * d, z = p[1] - p[3] * d; return [x, y + (bank ? 0 : C.lift(x, z)), z]; }, U = (d) => { const x = p[0] - p[2] * d - b.cx, z = p[1] - p[3] * d - b.cz; return [x, z, b.hx, b.hz]; }, inn = [-p[2], .1, -p[3]]; const row = [v(at(.17, C.CURB), UP, U(.17), [2, b.r, 1, 0]), v(at(3.05, C.CURB), UP, U(3.05), [2, b.r, 1, 0]), v(at(3.05, C.CURB), inn, [s, 0, 0, 0], [5, 0, 0, 0]), v(at(3.35, -1.7, true), inn, [s, 1.8, 0, 0], [5, 0, 0, 0])]; if (last) { quad(last[0], last[1], row[1], row[0]); quad(last[2], last[3], row[3], row[2]); } last = row; }
        quad(...[[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, z]) => v([b.cx + x * (b.hx - 3.1), -1.05, b.cz + z * (b.hz - 3.1)], UP, [0, 0, 0, 0], [4, 0, 0, 0]))); continue;
      }
      const P = outline(b, b.r, 8); kerb(P); top(b, P, 2, STYLE[b.kind] || 0, b.r);
    }
    for (const s of C.strip) { const l = s.len / 2 - 5, m = s.from + s.len / 2, b = s.axis === 'x' ? { cx: m, cz: s.c, hx: l, hz: C.MEDIAN } : { cx: s.c, cz: m, hx: C.MEDIAN, hz: l }, P = outline(b, C.MEDIAN - .001, 5, s.bridge ? 1.6 : 0); kerb(P); if (!s.bridge) top(b, P, 6, 0, C.MEDIAN); else { let last = null; for (let u = m - l + 1; u <= m + l - .99; u += (2 * l - 2) / 24) { const row = [-.78, .78].map((w) => v([s.c + w, C.CURB + C.lift(s.c, u), u], slope(s.c, u), [w, u - m, C.MEDIAN, l], [6, C.MEDIAN, 0, 0])); if (last) quad(last[0], last[1], row[1], row[0]); last = row; } } }
    for (const [x0, z0, x1, z1] of [[-740, -740, 740, -400], [-740, 400, 740, 740], [-740, -400, -400, 400], [400, -400, 740, 400]]) quad(...[[x0, z0], [x1, z0], [x1, z1], [x0, z1]].map(([x, z]) => v([A.x + x, 0, A.z + z], UP, [0, 0, 5000, 5000], [6, 0, 0, 0]))); // maydon atrofidagi maysa
    quad(...[[-1600, -1600], [4200, -1600], [4200, 2400], [-1600, 2400]].map(([x, z]) => v([x, -.32, z], UP, [0, 0, 5000, 5000], [6, 0, 0, 0]))); // uzoqdagi dalalar
    return { ...mesh(new Float32Array(V), new Uint32Array(I), gl.STATIC_DRAW, [[3, F, false, 0], [3, F, false, 12], [4, F, false, 24], [4, F, false, 40]], 56), n: I.length, split };
  })();

  // --- rasmlar ---
  const wide = gl.getExtension('EXT_texture_filter_anisotropic');
  const image = (unit, kind, wrap, mips = true) => { const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(kind, t); gl.texParameteri(kind, gl.TEXTURE_MIN_FILTER, mips ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR); gl.texParameteri(kind, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(kind, gl.TEXTURE_WRAP_S, wrap); gl.texParameteri(kind, gl.TEXTURE_WRAP_T, wrap); return t; };
  const depth = (unit, size) => { const t = image(unit, gl.TEXTURE_2D, gl.CLAMP_TO_EDGE, false), fb = gl.createFramebuffer(); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, size, size); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, t, 0); return { t, fb, size }; };
  const near1 = depth(0, 1536), far1 = depth(1, 2048), bare = gl.createSampler(); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST], [gl.TEXTURE_COMPARE_MODE, gl.NONE], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.samplerParameteri(bare, k, v); [near1, far1].forEach((d, i) => { gl.activeTexture(gl.TEXTURE10 + i); gl.bindTexture(gl.TEXTURE_2D, d.t); gl.bindSampler(10 + i, bare); }); image(2, gl.TEXTURE_2D, gl.CLAMP_TO_EDGE);
  image(3, gl.TEXTURE_2D, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4)); gl.generateMipmap(gl.TEXTURE_2D);
  image(4, gl.TEXTURE_2D, gl.CLAMP_TO_EDGE); image(5, gl.TEXTURE_2D, gl.CLAMP_TO_EDGE); if (wide) gl.texParameterf(gl.TEXTURE_2D, wide.TEXTURE_MAX_ANISOTROPY_EXT, 4);
  const matTex = image(6, gl.TEXTURE_2D_ARRAY, gl.REPEAT); gl.texStorage3D(gl.TEXTURE_2D_ARRAY, 10, gl.RGBA8, 512, 512, 4); if (wide) gl.texParameterf(gl.TEXTURE_2D_ARRAY, wide.TEXTURE_MAX_ANISOTROPY_EXT, 4);
  { // materiallar
    const fb = gl.createFramebuffer(), q = ready(pro.bake); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.viewport(0, 0, 512, 512); gl.useProgram(q.p); gl.bindVertexArray(gl.createVertexArray()); gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND);
    for (let k = 0; k < 4; k++) { gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, matTex, 0, k); gl.uniform1i(q.u.uLayer, k); gl.uniform4fv(q.u.uP, [[64, 3, 4, 0], [48, 4, 64, 0], [5, 3, 5, 0], [14, 3, 70, 0]][k]); gl.drawArrays(gl.TRIANGLES, 0, 3); }
    const rel = image(12, gl.TEXTURE_2D_ARRAY, gl.REPEAT); gl.texStorage3D(gl.TEXTURE_2D_ARRAY, 10, gl.RGBA8, 512, 512, 3); const r = ready(pro.relief); gl.useProgram(r.p); for (let k = 0; k < 3; k++) { gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, rel, 0, k); gl.uniform1i(r.u.uLayer, k); gl.drawArrays(gl.TRIANGLES, 0, 3); }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.deleteFramebuffer(fb); for (const u of [gl.TEXTURE6, gl.TEXTURE12]) { gl.activeTexture(u); gl.generateMipmap(gl.TEXTURE_2D_ARRAY); }
  }
  // uydagi ekranlar: 13: atlas, 14: televizor. Birinchi marta xonaga kirilganda yaratiladi
  let shown = false; const screens = (live, still) => { if (!shown) { shown = true; image(13, gl.TEXTURE_2D, gl.CLAMP_TO_EDGE); image(14, gl.TEXTURE_2D, gl.CLAMP_TO_EDGE, false); for (const u of [13, 14]) { gl.activeTexture(gl.TEXTURE0 + u); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([8, 10, 14, 255])); } gl.activeTexture(gl.TEXTURE13); gl.generateMipmap(gl.TEXTURE_2D); } if (still) upload(13, still); if (live) { gl.activeTexture(gl.TEXTURE14); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, live); } };
  const sheetOf = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };
  const upload = (unit, c, premul = false) => { gl.activeTexture(gl.TEXTURE0 + unit); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, premul); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.generateMipmap(gl.TEXTURE_2D); };
  { // barglar: to'rt xil shoxcha
    const [c, x] = sheetOf(512, 512), rnd = (n) => { const v = sin(n * 91.7 + 1.3) * 43758.5453; return v - floor(v); };
    for (let t = 0; t < 4; t++) {
      x.save(); x.beginPath(); x.rect(t % 2 * 256, (t >> 1) * 256, 256, 256); x.clip(); x.translate(t % 2 * 256 + 128, (t >> 1) * 256 + 128);
      for (let i = 0; i < 230; i++) {
        const q = (k) => rnd(t * 1700 + i * 7.3 + k), b = i % 5, ba = b * 1.257 + t + rnd(t * 9 + b), br = 26 + 44 * rnd(t * 5 + b + .5), a0 = q(0) * 2 * PI, r0 = 50 * sqrt(q(1)), px = cos(ba) * br + cos(a0) * r0, py = sin(ba) * br + sin(a0) * r0, a = Math.atan2(py, px), r = hypot(px, py), L = 8 + 6 * q(2), W = L * (.40 + .18 * q(3)), h = 74 + 32 * q(4), l = 13 + 15 * (i / 230) + 8 * q(5);
        x.save(); x.translate(cos(a) * r, sin(a) * r); x.rotate(a + (q(6) - .5) * 2.4); x.fillStyle = 'hsl(' + h + ' ' + (30 + 14 * q(7)) + '% ' + l + '%)'; x.beginPath(); x.moveTo(-L, 0); x.quadraticCurveTo(-L * .2, -W * 1.5, L, 0); x.quadraticCurveTo(-L * .2, W * 1.5, -L, 0); x.fill();
        x.strokeStyle = 'hsl(' + h + ' 26% ' + (l + 8) + '%)'; x.lineWidth = .8; x.beginPath(); x.moveTo(-L, 0); x.lineTo(L * .8, 0); x.stroke(); x.restore();
      }
      x.restore();
    }
    upload(4, c, true);
  }
  const [c2, x2] = sheetOf(1024, 1024), font = (w, s) => w + ' ' + s + 'px "Host Grotesk", system-ui, sans-serif'; let tag = ['01', 'A 777 AA'];
  const plate = (region, words) => { // rasm 512 x 102 joyga chiziladi, taxtacha esa 52 x 11 sm
    if (region) tag = [region, words]; const x = x2, y0 = 361, h = 102.4, m = y0 + h / 2 + 4; x.save(); x.fillStyle = '#f6f6f2'; x.fillRect(0, y0, 512, h); x.strokeStyle = '#111'; x.lineWidth = 5; x.beginPath(); x.roundRect(5, y0 + 5, 502, h - 10, 12); x.stroke(); x.fillStyle = '#111'; x.fillRect(97, y0 + 5, 4, h - 10);
    x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = font(700, 74); x.fillText(tag[0], 53, m, 78); x.font = font(700, 88); x.fillText(tag[1], 276, m, 326);
    x.fillStyle = '#1e9ad6'; x.fillRect(450, y0 + 24, 44, 9); x.fillStyle = '#d8262c'; x.fillRect(450, y0 + 33, 44, 10); x.fillStyle = '#fff'; x.fillRect(450, y0 + 34.500, 44, 7); x.fillStyle = '#1f9d4a'; x.fillRect(450, y0 + 43, 44, 9); x.fillStyle = '#1a6fae'; x.font = font(800, 27); x.fillText('UZ', 472, y0 + 72); x.restore(); upload(2, c2);
  };
  const letters = () => { // mashina, do'kon va reklama yozuvlari
    x2.setTransform(2, 0, 0, 2, 0, 0); x2.clearRect(0, 0, 512, 512); x2.fillStyle = '#000'; x2.textAlign = 'center'; x2.textBaseline = 'middle'; const write = (words, y, size) => { x2.font = font(700, size); x2.fillText(words, 256, y, 500); }; write('ZAYRO', 52, 92); write('TAKSI', 208, 176); plate();
    const [b, y] = sheetOf(1024, 1536); y.textAlign = 'center'; y.textBaseline = 'middle';
    [['DORIXONA', '#0E6B45', '#F4F7F2'], ['NON VA SOMSA', '#7A3B14', '#FFE9C4'], ['OSHXONA', '#8E1F1B', '#FFF1DC'], ['OZIQ-OVQAT', '#17467E', '#F5F8FC'], ["GO'ZALLIK SALONI", '#4B2A55', '#F7E9F4'], ['CHOYXONA', '#1F4D3A', '#F3E6B8'], ['KITOBLAR', '#27313F', '#F0ECE2'], ['GULLAR', '#E9E2D2', '#A02C49']].forEach(([w, back, ink], i) => { y.fillStyle = back; y.fillRect(0, i * 128, 1024, 128); y.fillStyle = ink; y.font = font(600, 84); y.fillText(w, 512, i * 128 + 68, 940); });
    const cell = (cx, cy, w, h, back) => { y.fillStyle = back; y.fillRect(cx, cy, w, h); };
    cell(0, 1024, 512, 256, '#1D4ED8'); y.fillStyle = '#FFC629'; y.fillRect(0, 1240, 512, 40); y.fillStyle = '#fff'; y.font = font(700, 92); y.fillText('ZAYRO PRO', 256, 1108, 470); y.font = font(500, 38); y.fillText("Haydovchilar uchun ilova", 256, 1186, 470);
    cell(512, 1024, 512, 256, '#F2E3C2'); y.fillStyle = '#7A2F16'; y.font = font(700, 74); y.fillText("Osh tayyor!", 768, 1108, 460); y.font = font(500, 36); y.fillText("Choyxona, Sergeli ko'chasi", 768, 1186, 470);
    cell(0, 1280, 512, 256, '#12324A'); y.fillStyle = '#FFC629'; y.font = font(700, 66); y.fillText("Taksi kerakmi?", 256, 1376, 470); y.fillStyle = '#E8F0F5'; y.font = font(500, 40); y.fillText("ZAYRO", 256, 1450, 470);
    cell(512, 1280, 192, 256, '#1C5FB8'); y.fillStyle = '#fff'; y.fillRect(536, 1304, 144, 150); y.fillStyle = '#101418'; y.fillRect(560, 1330, 96, 74); y.fillStyle = '#fff'; y.fillRect(568, 1340, 38, 30); y.fillRect(612, 1340, 38, 30); y.fillStyle = '#101418'; for (const k of [578, 638]) { y.beginPath(); y.arc(k, 1412, 13, 0, 7); y.fill(); } y.fillStyle = '#fff'; y.font = font(700, 38); y.fillText('BEKAT', 608, 1496, 180);
    upload(5, b);
  };
  letters();
  // yorug'lik xaritasi (chiroqlar yerni qayerda, qaysi tomondan yoritadi) va binolar yonidagi soya
  const MAP = [City.X0 - City.BELT, City.Z0 - City.BELT, 1 / (City.X1 - City.X0 + 2 * City.BELT), 1 / (City.Z1 - City.Z0 + 2 * City.BELT)];
  {
    const N = 1024, px = 1 / (MAP[2] * N), pz = 1 / (MAP[3] * N), acc = new Float32Array(N * N * 3), out = new Uint8Array(N * N * 4), splat = (x, z, h, power) => { const r = h * 3.1, i0 = max(0, floor((x - r - MAP[0]) / px)), i1 = min(N - 1, ceil((x + r - MAP[0]) / px)), j0 = max(0, floor((z - r - MAP[1]) / pz)), j1 = min(N - 1, ceil((z + r - MAP[1]) / pz)); for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const dx = x - (MAP[0] + (i + .5) * px), dz = z - (MAP[1] + (j + .5) * pz), d = hypot(dx, dz) / h, k = (1 + d * d) ** -1.5 * (1 - ease(2.2, 3.1, d)) * power, o = (j * N + i) * 3; acc[o] += dx / h * k * .55; acc[o + 1] += dz / h * k * .55; acc[o + 2] += k; } };
    for (const l of City.lamps) splat(l.hx, l.hz, l.h - l.y, l.glow * (l.k > 1.8 ? 1.15 : 1)); for (const s of City.stands) splat(s.x, s.z, 2.4, .7); for (let i = 0; i < N * N; i++) { out[i * 4] = clamp(acc[i * 3] * .5 + .5, 0, 1) * 255; out[i * 4 + 1] = clamp(acc[i * 3 + 1] * .5 + .5, 0, 1) * 255; out[i * 4 + 2] = min(1, acc[i * 3 + 2] / 2.2) * 255; out[i * 4 + 3] = 255; }
    image(7, gl.TEXTURE_2D, gl.CLAMP_TO_EDGE, false); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, N, N, 0, gl.RGBA, gl.UNSIGNED_BYTE, out);
    const [c, x] = sheetOf(2048, 2048), sx = 2048 * MAP[2], sz = 2048 * MAP[3]; x.fillStyle = '#fff'; x.fillRect(0, 0, 2048, 2048); for (const s of City.solids) if (s.h > 1.5 && s.hx < 90 && s.hz < 90) for (let i = 0; i < 6; i++) { const e = i * (s.h > 4 ? .42 : .16); x.fillStyle = 'rgba(0,0,0,' + (.17 - i * .012) + ')'; x.beginPath(); x.roundRect((s.x - s.hx - e - MAP[0]) * sx, (s.z - s.hz - e - MAP[1]) * sz, (s.hx + e) * 2 * sx, (s.hz + e) * 2 * sz, e * sx); x.fill(); }
    for (const t of City.things) if (t.pass === 'leaf') for (let i = 0; i < 4; i++) { const r = t.r * [.34, .22, .13, .07][i]; x.fillStyle = 'rgba(0,0,0,.10)'; x.beginPath(); x.ellipse((t.x - MAP[0]) * sx, (t.z - MAP[1]) * sz, r * sx, r * sz, 0, 0, 7); x.fill(); }
    image(8, gl.TEXTURE_2D, gl.CLAMP_TO_EDGE); gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, gl.RED, gl.UNSIGNED_BYTE, c); gl.generateMipmap(gl.TEXTURE_2D);
  }
  const sky = (bitmap) => { gl.activeTexture(gl.TEXTURE3); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, bitmap); gl.generateMipmap(gl.TEXTURE_2D); };

  // --- aks manzarasi: mashina atrofidan ko'rinadigan olti tomon. Ikki nusxa: biri chizilayotganda ikkinchisi ko'rsatiladi ---
  const ENV = 128, cubes = [0, 1].map(() => { gl.activeTexture(gl.TEXTURE9); const t = gl.createTexture(), rb = gl.createRenderbuffer(); gl.bindTexture(gl.TEXTURE_CUBE_MAP, t); gl.texStorage2D(gl.TEXTURE_CUBE_MAP, 8, gl.RGBA8, ENV, ENV); gl.texParameteri(gl.TEXTURE_CUBE_MAP, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_CUBE_MAP, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.bindRenderbuffer(gl.RENDERBUFFER, rb); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, ENV, ENV); const fbs = [0, 1, 2, 3, 4, 5].map((i) => { const fb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_CUBE_MAP_POSITIVE_X + i, t, 0); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, rb); gl.clearColor(.3, .32, .35, 1); gl.clear(gl.COLOR_BUFFER_BIT); return fb; }); gl.generateMipmap(gl.TEXTURE_CUBE_MAP); return { t, fbs }; });
  const FACES = [[[1, 0, 0], [0, -1, 0]], [[-1, 0, 0], [0, -1, 0]], [[0, 1, 0], [0, 0, 1]], [[0, -1, 0], [0, 0, -1]], [[0, 0, 1], [0, -1, 0]], [[0, 0, -1], [0, -1, 0]]]; let cube = 0, faceAt = 0, envEye = null; gl.bindFramebuffer(gl.FRAMEBUFFER, null);

  // --- Gentra modeli: har nuqta 12 bayt ---
  const models = {}; let real = null; const fit = (id, g0) => { const g = Anim.split(id, g0); const { vao } = mesh(g.v, new Uint32Array(g.i), gl.STATIC_DRAW, [[3, gl.SHORT, false, 0], [3, gl.BYTE, true, 8], [1, gl.UNSIGNED_BYTE, true, 7], [1, gl.UNSIGNED_BYTE, false, 6]], 12); many(vao); const m = models[id] = {}; for (const k in g.parts) m[k] = [...g.parts[k], vao]; real = m; m.tags = seats(id, g); };
  const seats = (id, g) => {
    const v = new Int16Array(g.v.buffer, g.v.byteOffset, g.v.byteLength >> 1), [from, n] = g.parts.body, y = Cars.get(id).tags || [.468, .745];
    const cast = (s, y0, z0) => { let best = -9; for (let i = from; i < from + n; i += 3) { const [a, b, c] = [g.i[i] * 6, g.i[i + 1] * 6, g.i[i + 2] * 6], Y = y0 * 12000, Z = z0 * 12000, ay = v[a + 1], az = v[a + 2], by = v[b + 1], bz = v[b + 2], cy = v[c + 1], cz = v[c + 2]; if (Y < min(ay, by, cy) || Y > max(ay, by, cy) || Z < min(az, bz, cz) || Z > max(az, bz, cz)) continue; const d = (by - ay) * (cz - az) - (cy - ay) * (bz - az); if (!d) continue; const p = ((Y - ay) * (cz - az) - (cy - ay) * (Z - az)) / d, q = ((by - ay) * (Z - az) - (Y - ay) * (bz - az)) / d; if (p < 0 || q < 0 || p + q > 1) continue; best = max(best, s * (v[a] + p * (v[b] - v[a]) + q * (v[c] - v[a])) / 12000); } return best; };
    return [1, -1].map((s, i) => { const line = (h) => max(...[-.24, -.12, .001, .12, .24].map((z) => cast(s, y[i] + h, z))), lo = line(-.05), hi = line(.05), mid = max(line(0), line(.025), line(-.025)); if (max(lo, hi, mid) < 0) return null; const t = clamp((lo - hi) / .1, -.45, .45), x = max(mid, (lo + hi) / 2, lo - .05 * t, hi + .05 * t) + .012; return mul(mul(place(s * x, y[i], 0), T3.rotY(s > 0 ? 0 : PI)), T3.rotZ(Math.atan(t))); });
  };

  // --- yorug'lik: tun, tong, kun ---
  const KEYS = [
    { t: 0, sun: [0, 0, 0], zen: [.0016, .0030, .0100], mid: [.0040, .0068, .0190], haze: [.0230, .0265, .0430], up: [.062, .080, .150], down: [.030, .029, .036], ca: [.026, .030, .046], cb: [.012, .015, .028] },
    { t: .34, sun: [0, 0, 0], zen: [.0100, .0230, .0800], mid: [.0300, .0480, .1350], haze: [.4200, .2100, .1500], up: [.170, .205, .360], down: [.110, .085, .085], ca: [.62, .30, .24], cb: [.12, .12, .22] },
    { t: .58, sun: [2.7, 1.30, .52], zen: [.0160, .0660, .2500], mid: [.0520, .1200, .3000], haze: [.6800, .4700, .3200], up: [.400, .470, .660], down: [.260, .205, .165], ca: [.82, .56, .37], cb: [.26, .26, .36] },
    { t: 1, sun: [2.85, 2.55, 2.12], zen: [.0130, .1000, .3900], mid: [.0370, .1800, .5200], haze: [.4300, .6100, .8200], up: [.700, .840, 1.06], down: [.350, .320, .280], ca: [.74, .72, .685], cb: [.27, .33, .43] }
  ];
  const light = (t, wet) => { // kalitlar orasida bir tekis (monoton kub egri chiziq); yomg'irda bulut quyoshni to'sadi
    let i = 0; while (i < KEYS.length - 2 && t > KEYS[i + 1].t) i++;
    const o = {}, h = KEYS[i + 1].t - KEYS[i].t, s = clamp((t - KEYS[i].t) / h, 0, 1), rise = (k, n, d) => (k < 0 || k > KEYS.length - 2 ? 0 : (KEYS[k + 1][n][d] - KEYS[k][n][d]) / (KEYS[k + 1].t - KEYS[k].t)), bend = (a, b) => (a * b > 0 ? 2 * a * b / (a + b) : 0);
    for (const n in KEYS[0]) if (n !== 't') o[n] = KEYS[i][n].map((a, d) => { const b = KEYS[i + 1][n][d], m = rise(i, n, d), p = bend(rise(i - 1, n, d), m) * h, q = bend(m, rise(i + 1, n, d)) * h, e = b - a; return a + s * (p + s * (3 * e - 2 * p - q + s * (p + q - 2 * e))); });
    const el = mix(-.05, .775, ease(.34, 1, t)), az = mix(1.15, 2.0, ease(.34, 1, t)); o.dir = [cos(el) * cos(az), sin(max(el, .06)), cos(el) * sin(az)]; o.lamps = max(1 - ease(.16, .36, t), 0);
    if (wet > 0) { const g = (c, k, m) => { const l = c[0] * .3 + c[1] * .5 + c[2] * .2; return c.map((e) => mix(e, l * m, wet * k)); }; o.sun = o.sun.map((e) => e * (1 - wet * .93)); o.up = g(o.up, .8, .82); o.down = g(o.down, .6, .9); o.haze = g(o.haze, .85, .80); o.mid = g(o.mid, .9, 1.35); o.zen = g(o.zen, .9, 2.2); o.ca = g(o.ca, .7, .55); o.cb = g(o.cb, .7, .75); }
    return o;
  };

  // --- chizish ro'yxatlari ---
  class Bin { constructor(s) { this.s = s; this.a = new Float32Array(8 * INST); this.n = 0; this.d = 0; this.from = 0; } }
  const lists = {}; for (const n of ['cast', 'sift', 'folkCast', 'castFar', 'siftFar', 'car', 'wall', 'shiny', 'town', 'rare', 'leaf', 'folk', 'car~', 'wall~', 'shiny~', 'town~', 'rare~', 'blot', 'sky', 'glass', 'fx', 'mini', 'uy']) lists[n] = new Map();
  const FADES = { car: 'car~', wall: 'wall~', town: 'town~', rare: 'rare~', shiny: 'shiny~' }; // so'nayotgan nusxalar alohida: ular qimmatroq chiziladi
  const put = (pass, s, m, col, seed, a = 1, soft = 1, d = 0, u = 0, w = 0) => { if (s.rare && pass === 'town') pass = 'rare'; else if (s.glass && pass === 'wall') pass = 'shiny'; if (a < .996 && FADES[pass]) pass = FADES[pass]; let b = lists[pass].get(s); if (!b) lists[pass].set(s, b = new Bin(s)); if (!b.n || d < b.d) b.d = d; let k = b.n * INST; if (k + INST > b.a.length) { const g = new Float32Array(b.a.length * 2); g.set(b.a); b.a = g; } const A = b.a; for (let i = 0; i < 16; i++) A[k + i] = m[i]; A[k + 16] = col[0]; A[k + 17] = col[1]; A[k + 18] = col[2]; A[k + 19] = seed; A[k + 20] = a; A[k + 21] = soft; A[k + 22] = u; A[k + 23] = w; b.n++; };
  const WHITE = [1, 1, 1], ONE = place(0, 0, 0);

  // --- qimirlamas narsalar kataklarda ---
  const CH = 40, chunks = new Map(); for (const t of City.things) { const key = floor(t.x / CH) + '_' + floor(t.z / CH); let c = chunks.get(key); if (!c) chunks.set(key, c = { x: (floor(t.x / CH) + .5) * CH, z: (floor(t.z / CH) + .5) * CH, r: 0, h: 0, end: 0, list: [] }); c.list.push(t); t.h = t.h || (t.r > 5 ? 9 : 6 * t.k); t.R = hypot(t.r, t.h / 2); c.r = max(c.r, hypot(t.x - c.x, t.z - c.z) + t.r); c.h = max(c.h, t.h); c.end = max(c.end, t.end); } const cells = [...chunks.values()];

  let quads = 0, farAt = null, farDir = null; const out = { sharp: 1, dpr: 1.5, count: null };
  const quad4 = (p, n, x, y, w, h, k, c = 0) => { // kameraga qaragan to'rtburchak
    if (quads >= QUADS) return; let o = quads++ * 40; for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { live[o] = p[0] + x[0] * a * w + y[0] * b * h; live[o + 1] = p[1] + x[1] * a * w + y[1] * b * h; live[o + 2] = p[2] + x[2] * a * w + y[2] * b * h; live[o + 3] = n[0]; live[o + 4] = n[1]; live[o + 5] = n[2]; live[o + 6] = a; live[o + 7] = b; live[o + 8] = c; live[o + 9] = k; o += 10; }
  };
  // shina izi: har bo'lak to'rt nuqta. Eskisi yangisi bilan almashadi
  const skid = (a, b, c, d, dark0, dark1) => { let o = skidAt * 40; for (const [p, x, k] of [[a, -1, dark0], [b, 1, dark0], [c, 1, dark1], [d, -1, dark1]]) { skidV.set([p[0], p[1] + .012, p[2], 0, 1, 0, x, 0, k, 15], o); o += 10; } gl.bindBuffer(gl.ARRAY_BUFFER, skids.vb); gl.bufferSubData(gl.ARRAY_BUFFER, skidAt * 160, skidV, skidAt * 40, 40); skidAt = (skidAt + 1) % SKIDS; skidN = min(SKIDS, skidN + 1); };

  const SIDES = [[1, -1], [1, 1], [-1, -1], [-1, 1]];
  const draw = (V) => {
    const dpr = min(out.dpr, window.devicePixelRatio || 1) * out.sharp, w = max(2, round((cv.clientWidth || 640) * dpr)), h = max(2, round((cv.clientHeight || 360) * dpr)); if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
    for (const n in lists) for (const b of lists[n].values()) b.n = 0; quads = 0;
    const { eye, to } = V, asp = w / h, fov = V.fov, VP = mul(lens(fov, asp, V.near || .3, 2600), lookAt(eye, to, V.up)), L = light(V.day, V.wet), flash = V.flash || 0, sunny = L.sun[0] > .001, T = V.taxi, one = V.focus || T.p;
    if (flash > .01) for (const k of ['up', 'down', 'zen', 'mid', 'haze', 'ca', 'cb']) L[k] = L[k].map((v) => v + flash * (k === 'down' ? .25 : .7)); // chaqmoq
    // ko'rish piramidasi
    const P = [[3, 0, 1], [3, 0, -1], [3, 1, 1], [3, 1, -1]].map(([a, b, s]) => { const p = [0, 4, 8, 12].map((k) => VP[k + a] + s * VP[k + b]), l = hypot(p[0], p[1], p[2]); return p.map((e) => e / l); }), seen = (x, y, z, r) => { for (const p of P) if (p[0] * x + p[1] * y + p[2] * z + p[3] < -r) return false; return true; };
    // yaqin soya: kunduzi quyosh, tunda taksi ustidagi eng yaqin chiroq
    let keyDir = L.dir, reach = 23, lampKey = 0; const ahead = unit([to[0] - eye[0], 0, to[2] - eye[2]]), spot = V.room ? V.room.at : [one[0] + ahead[0] * 13, 0, one[2] + ahead[2] * 13]; if (V.room) reach = V.room.reach;
    if (!sunny) { let best = 1e9, l0 = null; for (const l of V.lamps || City.lamps) { const d = hypot(l.hx - one[0], l.hz - one[2]); if (d < best) { best = d; l0 = l; } } keyDir = l0 ? unit([l0.hx - one[0], l0.h, l0.hz - one[2]]) : [0, 1, 0]; if (keyDir[1] < .35) keyDir = unit([keyDir[0], .5, keyDir[2]]); spot[0] = one[0]; spot[2] = one[2]; reach = 8; lampKey = l0 ? 1 - ease(5, 11, best) : 0; }
    const basis = (dir) => { const x = unit(cross([0, 1, 0], dir)), y = cross(dir, x); return { x, y, z: dir }; }, B = basis(keyDir);
    const ortho = (b, c, r, size, deep) => { const u = round(dot(c, b.x) * size / 2 / r) * 2 * r / size, v = round(dot(c, b.y) * size / 2 / r) * 2 * r / size, d = dot(c, b.z); return [b.x[0] / r, b.y[0] / r, -b.z[0] / deep, 0, b.x[1] / r, b.y[1] / r, -b.z[1] / deep, 0, b.x[2] / r, b.y[2] / r, -b.z[2] / deep, 0, -u / r, -v / r, d / deep, 1]; }; // soya chetlari titramasin: xarita butun pikselga suriladi
    const uL = ortho(B, spot, reach, near1.size, 70), cu = dot(spot, B.x), cv1 = dot(spot, B.y);
    const farC = [eye[0] + ahead[0] * 75, 0, eye[2] + ahead[2] * 75], FR = 150, redo = sunny && (!farAt || hypot(farC[0] - farAt[0], farC[2] - farAt[2]) > 26 || dot(farDir, L.dir) < .99997); if (redo) { farAt = farC; farDir = L.dir.slice(); out.uM = ortho(basis(L.dir), farC, FR, far1.size, 260); } const FB = redo ? basis(L.dir) : null, fu = redo ? dot(farC, FB.x) : 0, fv = redo ? dot(farC, FB.y) : 0;
    // kamera bilan taksi orasiga tushgan narsa ko'rinmay turadi
    const ax = eye[0] - one[0], az = eye[2] - one[2], al = hypot(ax, az) || 1, clear = (x, z, r) => { const u = ((x - one[0]) * ax + (z - one[2]) * az) / al; return u < .8 || u > al + r + 1 ? 1 : ease(r, r + (r < 1 ? 1.4 : 2.4), abs((x - one[0]) * az - (z - one[2]) * ax) / al); };
    const mirror = V.mirror !== false && real, envR = 95; if (faceAt === 0) envEye = [T.p[0], T.p[1] + .75, T.p[2]];
    for (const c of cells) {
      const cx = c.x - eye[0], cz = c.z - eye[2], cd = hypot(cx, cz); if (cd - c.r > c.end && !redo) continue; const inView = cd - c.r <= c.end && seen(c.x, c.h / 2, c.z, hypot(c.r, c.h / 2)), close = hypot(c.x - spot[0], c.z - spot[2]) - c.r < reach + 60, env1 = mirror && hypot(c.x - envEye[0], c.z - envEye[2]) - c.r < envR, wide1 = redo && hypot(c.x - farC[0], c.z - farC[2]) - c.r < FR + 60; if (!inView && !close && !env1 && !wide1) continue;
      for (const t of c.list) {
        const dx = t.x - eye[0], dz = t.z - eye[2], d = sqrt(dx * dx + dz * dz);
        if (inView && d < t.end && seen(t.x, t.y + t.h / 2, t.z, t.R)) {
          const e = t.end * .86; let a = d > e ? (t.end - d) / (t.end - e) : 1; if (t.hide && d < al + 3) a *= clear(t.x, t.z, t.hide);
          if (a > .02) { if (!t.far) put(t.pass, t.near, t.m, t.col, t.seed, a, t.soft, d); else { const g = (t.q - t.p) / 2, n = a * min(1, (t.q - d) / g), f = a * min(1, (d - t.p) / g); if (n > .02) put(t.pass, t.near, t.m, t.col, t.seed, n, t.soft, d); if (f > .02) put(t.pass, t.far, t.m, t.col, t.seed, f, t.soft, d); } }
        }
        if (close && t.cast) { const u = t.x * B.x[0] + t.h * .5 * B.x[1] + t.z * B.x[2] - cu, v = t.x * B.y[0] + t.h * .5 * B.y[1] + t.z * B.y[2] - cv1; if (abs(u) < reach + t.R && abs(v) < reach + t.R) put(t.pass === 'leaf' ? 'sift' : 'cast', t.far || t.near, t.m, WHITE, 1); }
        if (wide1 && t.cast && t.r > 2) { const u = t.x * FB.x[0] + t.h * .5 * FB.x[1] + t.z * FB.x[2] - fu, v = t.x * FB.y[0] + t.h * .5 * FB.y[1] + t.z * FB.y[2] - fv; if (abs(u) < FR + t.R && abs(v) < FR + t.R) put(t.pass === 'leaf' ? 'siftFar' : 'castFar', t.far || t.near, t.m, WHITE, 1); }
        if (env1 && (t.pass === 'wall' || t.pass === 'leaf' && t.r > 2 || t.near === S.bulb)) { const e = hypot(t.x - envEye[0], t.z - envEye[2]); if (e < envR && e > .5) put('mini', t.far || t.near, t.m, t.col, t.seed); }
      }
    }

    // --- mashinalar ---
    const glows = [], onCar = (m, x, y, z) => [m[12] + m[0] * x + m[4] * y + m[8] * z, m[13] + m[1] * x + m[5] * y + m[9] * z, m[14] + m[2] * x + m[6] * y + m[10] * z];
    const beamsOf = (m, x, y, z, col, power, size) => { for (const s of [-1, 1]) { const p = onCar(m, x, y, z * s), f = unit(sub(eye, p)), face1 = (m[0] * f[0] + m[1] * f[1] + m[2] * f[2]) * (x > 0 ? 1 : -1); if (face1 > .02) glows.push({ p, size, col, power: power * face1 ** 1.4 }); } };
    const mineCar = V.taxi.car, wheel = (car, m, k, steer, spin, up = 0) => { const [fore, s] = SIDES[k]; let q = mul(m, place((fore > 0 ? car.hubs[0] : -(car.hubs[2] || car.hubs[0])) * SCALE, car.radius + up, s * car.hubs[1] * SCALE)); if (steer) q = mul(q, turn(0, 0, 0, -steer)); if (s < 0) q = mul(q, turn(0, 0, 0, PI)); return [q, mul(q, T3.rotZ(-s * spin))]; };
    for (const k in twin) pro[k] = twin[k][V.day > .82 ? 'day' : 'all'];
    const small = place(0, 0, 0, TINY), dusk = 1 - .75 * ease(.45, 1, V.day), lampsOn = L.lamps > .02;
    if (real) {
      real = models[mineCar.id]; const b = mul(T.shell, small), mine = (part, m, soft) => { if (real[part] && real[part][1]) put(part.startsWith('pane') ? 'glass' : 'car', real[part], m, part.startsWith('pane') ? (V.tint ? [.3, .3, .3] : WHITE) : T.col, 0, 1, soft, 0); }; mine('core', b, 1); mine('salon', b, 0); mine('pane', b, 1); if (real.tags) for (const q of real.tags) if (q) put('town', S.plate, mul(mul(T.shell, place(0, 0, 0, SCALE)), q), WHITE, 0, 1, 1, 0); put('cast', real.tiny, b, WHITE, 0);
      for (const s of ['FL', 'FR', 'L', 'R', 'T']) { const m = T.open[s] ? mul(T.shell, mul(T.open[s], small)) : b; mine('core' + s, m, 1); mine('salon' + s, m, 0); mine('pane' + s, m, 1); }
      for (const a of V.actors || []) { put(a.pass || 'folk', a.shape, a.m, a.col || WHITE, a.seed || 0, 1, a.pass ? a.soft || 1 : a.soft ?? 0, 0, a.u || 0, a.pass ? a.w || 0 : a.w ?? -40); if (a.cast) put('folkCast', a.cast, a.m, a.col || WHITE, a.seed || 0, 1, 1, 0, a.u || 0, a.w ?? -40); } if (T.helm) put('town', S.helm, T.helm, WHITE, 0, 1, 1, 0); // eshiklar, yukxona va rul alohida harakat qiladi
      for (let k = 0; k < 4; k++) { const q = T.wheels[k], [hub, spun] = wheel(mineCar, T.chassis, k, q.steer, q.angle, q.up); const s = mul(spun, small); put('car', real.wheel, s, V.rim || WHITE, 0, 1, 1, 0); if (real.brake[1]) put('car', real.brake, mul(hub, small), WHITE, 0, 1, 1, 0); }
      for (const e of V.extra || []) { put(e.pass || 'town', e.shape || S[e.s], e.m, e.tone || WHITE, 0, 1, 1, 0); if (e.cast) put('cast', e.shape || S[e.s], e.m, WHITE, 0); if (e.glow) glows.push({ p: e.glow, size: 2.2, col: e.col, power: .7 }); }
      if (V.spoiler) put('town', S.spoiler, mul(T.open.T ? mul(T.shell, T.open.T) : T.shell, place(V.spoiler[0] * SCALE, V.spoiler[1] * SCALE, 0, SCALE)), WHITE, 0, 1, 1, 0);
      if (V.garage) { const g = V.garage, m = heading(g.x, g.y, g.z, g.a); put('town', S.garage, m, WHITE, 0, 1, 1, 0); for (const [x, z, k, seed] of [[12.5, -4.6, .78, .2], [13.5, 5.4, .72, .8]]) put('town', S.board, mul(m, mul(place(x, 0, z), turn(0, 0, 0, Math.PI / 2, k))), WHITE, seed, 1, 1, 0); for (const s of [-1, 1]) { const p = onCar(m, 3.0, 1.34, s * 7.4); glows.push({ p, size: .55, col: [1, .96, .85], power: .35 }); } }
      if (T.sign) { const m = mul(T.shell, place(mineCar.sign[0] * SCALE, mineCar.sign[1] * SCALE, 0, SCALE)); put('town', S.sign, m, WHITE, 0, 1, 1, 0); put('cast', S.sign, m, WHITE, 0); if (T.lit > .02) glows.push({ p: m.slice(12, 15), size: .9, col: [1, .60, .14], power: T.lit * .32 * dusk }); }
      if (T.beam > .02 && !V.inside) beamsOf(T.shell, ...mineCar.head, [1, .93, .80], .62 * T.beam * mix(.35, 1, dusk), .72); if (T.brake > .05) beamsOf(T.shell, ...mineCar.tail, [1, .10, .05], .28 * T.brake * dusk, .5);
      for (const c of V.cars) {
        const d = hypot(c.x - eye[0], c.z - eye[2]); if (d > 250) continue; const kind = Cars.list[c.id % Cars.city]; real = models[kind.id]; const near2 = hypot(c.x - spot[0], c.z - spot[2]) < reach + 4, vis = seen(c.x, .8, c.z, 3); if (!vis && !near2) continue; const a = min(1, (250 - d) / 40), m = c.m, k = mul(m, small), A = a * clamp((44 - d) / 7, 0, 1), near3 = d < 44; if (vis) {
          const f = a * clamp((44 - d) / 7, 0, 1), l = a * clamp((d - 32) / 6, 0, 1); if (f > .02) put('car', real.farBody, k, c.col, c.kind, f, 1, d, c.brake, c.turn); if (l > .02) put('car', real.tiny, k, c.col, c.kind, l, 1, d, c.brake, c.turn); if (A > .02) put('car', real.glass, k, WHITE, c.kind, A, 1, d);
          if (near3) for (let q = 0; q < 4; q++) { const s = mul(wheel(kind, m, q, q < 2 ? c.steer : 0, c.spin)[1], small); if (A > .02) put('car', real.farWheel, s, WHITE, c.kind, A, 1, d); }
          put('blot', S.under, m, WHITE, 0, a, 1, d); if (c.lit > .02) { if (d < 160) beamsOf(m, ...kind.head, [1, .95, .86], mix(.16, .75, ease(.9, .4, V.day)) * c.lit, .7); if (lampsOn || V.wet > .3) put('fx', S.pool, m, WHITE, 0, a * c.lit * max(L.lamps, V.wet * .4), 1, d); } if (c.brake > .3 && lampsOn && d < 120) beamsOf(m, ...kind.tail, [1, .10, .05], .26 * c.brake, .45); if (c.turn && d < 90) for (const s of c.turn > 1 ? [-1, 1] : [c.turn]) for (const x of [1.95, -2.1]) glows.push({ p: onCar(m, x, .68, s * .7), size: .35, col: [1, .50, .05], power: .5 * dusk });
        }
        if (near2) put('cast', real.tiny, k, WHITE, 1);
      }
      real = models[mineCar.id]; put('blot', S.under, T.flat, WHITE, 0, T.ground, 1, 0);
    }
    for (const p of V.people) { if (p.gone) continue; const d = hypot(p.x - eye[0], p.z - eye[2]), a = min(1, (120 - d) / 25) * (p.a ?? 1); if (a < .02 || !seen(p.x, 1, p.z, 1.2)) continue; const s = S.people[p.style], m = p.m || turn(p.x, p.y, p.z, -p.yaw, p.k), n = a * min(1, (30 - d) / 5), f = a * min(1, (d - 20) / 5); if (n > .02) put('folk', s.near, m, p.col, p.seed, n, p.dress || p.style, d, p.phase, p.swing); if (f > .02) put('folk', s.far, m, p.col, p.seed, f, p.dress || p.style, d, p.phase, p.swing); if (hypot(p.x - spot[0], p.z - spot[2]) < reach) put('folkCast', s.far, m, p.col, p.seed, 1, 1, 0, p.phase, p.swing); }
    for (const p of V.props) { const d = hypot(p.p[0] - eye[0], p.p[2] - eye[2]); if (d > 110 || !seen(p.p[0], p.p[1], p.p[2], 1)) continue; const a = min(1, (110 - d) / 20), low = p.shape === 'melon' && d > 26 ? S.melonFar : S[p.shape]; put('town', low, p.m, p.col || WHITE, p.seed || 0, a, 1, d); if (d < 40) put('cast', p.shape === 'melon' ? S.melonFar : S[p.shape], p.m, WHITE, 0); }
    for (const s of City.signals) { const d = hypot(s.x - eye[0], s.z - eye[2]); if (d > 190) continue; const lit = V.signal(s), a = min(1, (190 - d) / 30); for (const [x, y] of s.wide ? [[0, 2.9], [-5.1, 5.65]] : [[0, 3.0]]) { const c = cos(s.a), n = sin(s.a), px = s.x + c * x + n * (s.wide ? .295 : .195), pz = s.z - n * x + c * (s.wide ? .295 : .195), py = s.y + y; if (!seen(px, py, pz, .6)) continue; put('town', S.lens, turn(px, py, pz, s.a), WHITE, lit, a, 1, d); const f = unit([eye[0] - px, eye[1] - py, eye[2] - pz]), face1 = f[0] * n + f[2] * c; if (face1 > .1) glows.push({ p: [px, py + .285 * (1 - lit), pz], size: .42 + d * .003, col: [[1, .08, .05], [1, .55, .06], [.10, 1, .45]][lit], power: face1 * mix(.55, .10, ease(.2, .7, V.day)) * a }); } }
    if (lampsOn) for (const l of City.lamps) { const d = hypot(l.hx - eye[0], l.hz - eye[2]); if (d > 210 || !seen(l.hx, l.h, l.hz, 2)) continue; const a = min(1, (210 - d) / 50) * L.lamps * l.glow; if (glows.length < QUADS - 400) glows.push({ p: [l.hx, l.h - .1, l.hz], size: 1.0 * (l.k * .6 + .4), col: [1, .82, .58], power: .60 * mix(1, .32, ease(30, 160, d)) * a }); if (d < 34) put('fx', S.cone, turn(l.x, l.y, l.z, l.a, l.k), WHITE, 0, a * ease(34, 20, d) * .8, 1, d); }
    for (const f of City.fountains) if (hypot(f.x - eye[0], f.z - eye[2]) < 160) for (let i = 0; i < 26; i++) { const u = (V.T * .62 + i / 26) % 1, a = i * 2.39996, r = u * 2.6 * (i % 2 ? 1 : .55), y = 2.9 + (i % 2 ? 3.6 : 5.6) * u - 8.5 * u * u; if (y > .45) quad4([f.x + cos(a) * r, y, f.z + sin(a) * r], WHITE, ...facing([f.x, y, f.z]), .16 + u * .34, .16 + u * .34, 12, 0); }
    function facing(p) { const z = unit(sub(eye, p)), x = unit(cross([0, 1, 0], z)); return [x, cross(z, x)]; }
    const pathQ = quads; if (V.path && V.path.length > 1) { // yo'ldagi sariq liniya: uzoqda asta so'nadi
      const Q = V.path, from = Q[0][2] + 5; let last = null; for (let i = 0; i < Q.length; i++) { const p = Q[i], a = Q[max(0, i - 1)], c = Q[min(Q.length - 1, i + 1)], l = hypot(c[0] - a[0], c[1] - a[1]) || 1, nx = -(c[1] - a[1]) / l, nz = (c[0] - a[0]) / l, y = City.lift(p[0], p[1]) + .035, u = p[2] - from, k = clamp(u / 5, 0, 1) * clamp((138 - u) / 45, 0, 1), row = [p[0], y, p[1], nx, nz, p[2], k]; if (last && quads < QUADS && (k > 0 || last[6] > 0)) { let o = quads++ * 40; for (const [r, s] of [[last, -1], [last, 1], [row, 1], [row, -1]]) { live[o] = r[0] + r[3] * s * .16; live[o + 1] = r[1]; live[o + 2] = r[2] + r[4] * s * .16; live[o + 3] = 0; live[o + 4] = 1; live[o + 5] = 0; live[o + 6] = s; live[o + 7] = r[5]; live[o + 8] = r[6]; live[o + 9] = 16; o += 10; } } last = row; }
    }
    const mistQ = quads; for (const s of V.smoke) { const [x, y] = facing(s.p); quad4(s.p, WHITE, x, y, s.r, s.r, 12); s.at = quads - 1; } const smokeQ = quads;
    for (const g of glows) { if (g.power < .012) continue; const z = unit(sub(eye, g.p)), x = unit(cross([0, 1, 0], z)), y = cross(z, x); quad4([g.p[0] + z[0] * .12, g.p[1] + z[1] * .12, g.p[2] + z[2] * .12], [g.col[0] * g.power, g.col[1] * g.power, g.col[2] * g.power], x, y, g.size, g.size, 7); }
    for (const s of V.sparks) { const d = unit(s.v), z = unit(sub(eye, s.p)), x = unit(cross(d, z)); quad4(s.p, [1 * s.a, .62 * s.a, .22 * s.a], x, d, .012, .05 + .012 * hypot(...s.v), 13); } const glowQ = quads;
    if (V.wet > .02) { // yomg'ir: yaqindagi zich qatlam, uzoqdagi parda va yerga urilgan tomchilar
      const R = T3.random(77), fall1 = unit([V.wind[0] - V.move[0] * .55, -9.5, V.wind[1] - V.move[2] * .55]), inCar = V.inside ? eye : V.taxi.p, f2 = unit([to[0] - eye[0], 0, to[2] - eye[2]]);
      for (const [count, box1, tallness, len, wide, k0] of [[820, 14, 10, .24, .0052, 1], [460, 44, 18, .55, .013, .55]]) { const n = round(count * V.wet), cx = eye[0] + f2[0] * box1 * .28, cz = eye[2] + f2[2] * box1 * .28, wrap1 = (v, o) => ((v - o) % box1 + box1) % box1 - box1 / 2 + o;
        for (let i = 0; i < n; i++) { const a = R(), b = R(), c = R(), sp = 10 + 5 * R(), x = wrap1(a * box1 + V.wind[0] * V.T * .6, cx), y = eye[1] - tallness * .42 + ((b * tallness - V.T * sp) % tallness + tallness) % tallness, z = wrap1(c * box1 + V.wind[1] * V.T * .6, cz), p = [x, y, z];
          if (V.inside && hypot(x - inCar[0], z - inCar[2]) < 2.3 && y < inCar[1] + .5) continue; const q = unit(sub(eye, p)), s = unit(cross(fall1, q)), d = hypot(x - eye[0], z - eye[2]); quad4(p, [k0, k0, k0], s, fall1, wide + .0012 * min(d, 20), len * (.7 + .6 * R()), 14); } }
      const base = City.ground(one[0], one[2]), gx = eye[0] + f2[0] * 8, gz = eye[2] + f2[2] * 8, up = [0, 1, 0];
      for (let i = 0, n = round(190 * V.wet); i < n; i++) { const t = V.T * (2.3 + (i % 7) * .17) + i * .618, cycle = floor(t), u = t - cycle, h1 = sin(i * 127.1 + cycle * 311.7) * 43758.5453, h2 = sin(i * 269.5 + cycle * 183.3) * 43758.5453, x = gx + (h1 - floor(h1) - .5) * 19, z = gz + (h2 - floor(h2) - .5) * 19, y = City.ground(x, z);
        if (V.inside && hypot(x - inCar[0], z - inCar[2]) < 2.6) continue; quad4([x, y + .012, z], up, [1, 0, 0], [0, 0, 1], .025 + u * .11, .025 + u * .11, 17, u);
        if (u < .45) { const view = unit(sub(eye, [x, y, z])), side = unit(cross(up, view)), rise = sin(u / .45 * 3.14159) * .09; quad4([x, y + rise * .5 + .01, z], WHITE, side, up, .010 + u * .03, rise * .5 + .012, 18, u / .45); } } }
    const rainQ = quads;
    for (const k of V.marks) { const m = turn(k.x, k.y || 0, k.z, 0, k.r); m[5] = k.h; put('fx', out.ring, m, k.col, 0, k.a, 1, 0); }

    put('sky', S.quad, ONE, WHITE, 0); let mainQ = 0;
    // hamma ro'yxatlar bitta buferga yig'iladi
    let used = 0; for (const n in lists) for (const b of lists[n].values()) used += b.n; if (used + 4 > ROOM) { ROOM = used + 2000; inst = new Float32Array(ROOM * INST); gl.bindBuffer(gl.ARRAY_BUFFER, instB); gl.bufferData(gl.ARRAY_BUFFER, inst.byteLength, gl.DYNAMIC_DRAW); }
    used = 0; for (const n in lists) for (const b of lists[n].values()) { if (!b.n) continue; b.from = used; inst.set(b.n * INST === b.a.length ? b.a : b.a.subarray(0, b.n * INST), used * INST); used += b.n; } const last = used++; inst.set(ONE, last * INST); inst.fill(1, last * INST + 16, last * INST + 24);
    gl.bindBuffer(gl.ARRAY_BUFFER, instB); gl.bufferSubData(gl.ARRAY_BUFFER, 0, inst, 0, used * INST); if (quads) { gl.bindBuffer(gl.ARRAY_BUFFER, ribbon.vb); gl.bufferSubData(gl.ARRAY_BUFFER, 0, live, 0, quads * 40); } gl.bindBuffer(gl.ARRAY_BUFFER, instB);
    const at = (vao, from) => { gl.bindVertexArray(vao); for (let i = 0; i < 6; i++) gl.vertexAttribPointer(4 + i, 4, F, false, INST * 4, (from * INST + i * 4) * 4); };
    const batch = (vao, first, count, from, n) => { at(vao, from); gl.drawElementsInstanced(gl.TRIANGLES, count, gl.UNSIGNED_INT, first * 4, n); }; let calls = 0, tris = 0;
    const run = (name, prog, vals) => { if (out.probe && !prog.quiet) out.probe(name); if (out.skip && out.skip[name]) return; const all = []; for (const b of lists[name].values()) if (b.n) all.push(b); if (!all.length) return; const q = ready(prog); gl.useProgram(q.p); if (vals) send(q, vals); all.sort((a, b) => a.d - b.d); for (const { s, from, n } of all) { batch(s[2] || solid.vao, s[0], s[1], from, n); calls++; tris += s[1] / 3 * n; } };

    const head = (z) => { const p = onCar(T.shell, 1.98, .66, .58 * z); return [...p, T.beam * mix(1, .10, ease(.45, 1, V.day))]; }, dir = unit([T.shell[0], T.shell[1], T.shell[2]]);
    const vals = { uEye: eye, uSun: L.dir, uSunC: L.sun, uUp: L.up, uDown: L.down, uZen: L.zen, uMidS: L.mid, uHaze: L.haze, uCloudA: L.ca, uCloudB: L.cb, uNow: [V.day, L.lamps, V.T % 720, max(V.wet, V.gloss || 0)], uFx: [T.beam, T.lit, V.wet, lampKey], uMap: MAP, uHead: [...head(-1), ...head(1), ...dir, T.high || 0], uSig: [T.brake, T.turn], uGlass: [V.glassY || 1.1, V.wet, 0, 0], uFog: mix(430, 260, V.wet) * mix(.72, 1, V.day), uInv: undo(T.flat), uL, uM: out.uM || uL, uPx: [w, h], uPz: V.pz || NOPZ };
    gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.disable(gl.BLEND); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1.5, 3); const shadow = (map, m, a, b, folk) => { gl.bindFramebuffer(gl.FRAMEBUFFER, map.fb); gl.viewport(0, 0, map.size, map.size); gl.clear(gl.DEPTH_BUFFER_BIT); const v = { uVP: m, uNow: vals.uNow, uPz: vals.uPz }; run(a, pro.cast, v); run(b, pro.sift, v); if (folk) run(folk, pro.folkCast, v); };
    // soyalar. Xarita o'ziga yozilayotganda undan o'qib bo'lmaydi, shuning uchun vaqtincha uziladi
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, null); shadow(near1, uL, 'cast', 'sift', 'folkCast'); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, near1.t);
    if (redo) { gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, null); shadow(far1, out.uM, 'castFar', 'siftFar'); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, far1.t); } gl.disable(gl.POLYGON_OFFSET_FILL);

    if (mirror) { // aks: har kadrda out.faces ta tomon
      const c = cubes[1 - cube]; gl.activeTexture(gl.TEXTURE9); gl.bindTexture(gl.TEXTURE_CUBE_MAP, null); gl.viewport(0, 0, ENV, ENV); for (let i = 0; i < out.faces && faceAt < 6; i++, faceAt++) { const [f, up] = FACES[faceAt], m = mul(lens(PI / 2, 1, .4, 400), lookAt(envEye, [envEye[0] + f[0], envEye[1] + f[1], envEye[2] + f[2]], up)), z = f.map((e) => -e), x = unit(cross(up, z)), y = cross(z, x), e = { ...vals, uVP: m, uEye: envEye, uRay: [...x, ...y, ...f], uFog: 170 }; gl.bindFramebuffer(gl.FRAMEBUFFER, c.fbs[faceAt]); gl.clear(gl.DEPTH_BUFFER_BIT); run('mini', pro.mini, e); const q = ready(pro.miniLand); gl.useProgram(q.p); send(q, e); gl.bindVertexArray(land.vao); gl.drawElements(gl.TRIANGLES, land.n, gl.UNSIGNED_INT, 0); gl.depthFunc(gl.LEQUAL); run('sky', pro.mini, e); gl.depthFunc(gl.LESS); }
      if (faceAt >= 6) { faceAt = 0; cube = 1 - cube; gl.activeTexture(gl.TEXTURE9); gl.bindTexture(gl.TEXTURE_CUBE_MAP, cubes[cube].t); gl.generateMipmap(gl.TEXTURE_CUBE_MAP); } else { gl.activeTexture(gl.TEXTURE9); gl.bindTexture(gl.TEXTURE_CUBE_MAP, cubes[cube].t); }
    }

    // --- asosiy manzara: avval mashinalar, keyin yaqindan uzoqqa ---
    const X = unit(cross(V.up || [0, 1, 0], unit(sub(eye, to)))), Z = unit(sub(eye, to)), Y = cross(Z, X), a = Math.tan(fov / 2); vals.uVP = VP; vals.uRay = [...X.map((e) => e * a * asp), ...Y.map((e) => e * a), ...Z.map((e) => -e)]; vals.uMoon = unit([-.60, .42, -.62]); vals.uDent = T.dents; vals.uPush = T.push;
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, w, h); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.colorMask(false, false, false, false); run('wall', pro.cast, vals); run('shiny', pro.cast, vals); gl.colorMask(true, true, true, true); // devorlar chuqurligi oldindan: orqada qolgani bo'yalmaydi
    run('car', pro.car, vals); gl.depthFunc(gl.LEQUAL); run('wall', pro.wall, vals); run('shiny', pro.shiny, vals); gl.depthFunc(gl.LESS); if (V.room) run('uy', pro.uy, { ...vals, ...V.room.vals }); run('town', pro.town, vals); run('rare', pro.rare, vals); run('leaf', pro.leaf, vals); gl.enable(gl.SAMPLE_ALPHA_TO_COVERAGE); run('car~', pro.car, vals); run('folk', pro.folk, vals); run('town~', pro.town, vals); run('rare~', pro.rare, vals); run('wall~', pro.wall, vals); run('shiny~', pro.shiny, vals); gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE);
    if (out.probe) out.probe('land'); for (const [k, from, n] of [['land', land.split, land.n - land.split], ['road', 0, land.split]]) { const q = ready(pro[k]); gl.useProgram(q.p); send(q, vals); gl.bindVertexArray(land.vao); gl.drawElements(gl.TRIANGLES, n, gl.UNSIGNED_INT, from * 4); }
    const fx = ready(pro.fx), strip = (vao, from, n) => { if (n <= 0) return; gl.useProgram(fx.p); send(fx, vals); at(vao, last); gl.drawElementsInstanced(gl.TRIANGLES, n * 6, gl.UNSIGNED_INT, from * 24, 1); };
    gl.enable(gl.BLEND); gl.depthMask(false); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(-1, -2); strip(skids.vao, 0, skidN); gl.disable(gl.POLYGON_OFFSET_FILL); run('blot', pro.fx, vals); gl.disable(gl.BLEND);
    gl.depthFunc(gl.LEQUAL); run('sky', pro.sky, vals); gl.depthFunc(gl.LESS);
    gl.enable(gl.BLEND); strip(ribbon.vao, 0, mistQ); // favvora va liniya
    if (V.smoke.length) { gl.useProgram(fx.p); send(fx, vals); at(ribbon.vao, last); gl.disableVertexAttribArray(8); gl.disableVertexAttribArray(9); for (const s of V.smoke) { gl.vertexAttrib4f(8, s.col[0], s.col[1], s.col[2], s.seed); gl.vertexAttrib4f(9, s.a, 1, 0, 0); gl.drawElements(gl.TRIANGLES, 6, gl.UNSIGNED_INT, s.at * 24); } gl.enableVertexAttribArray(8); gl.enableVertexAttribArray(9); }
    gl.enable(gl.CULL_FACE); for (const side of [gl.FRONT, gl.BACK]) { gl.cullFace(side); run('glass', pro.glass, vals); } gl.disable(gl.CULL_FACE);
    gl.blendFunc(gl.ONE, gl.ONE); run('fx', pro.fx, vals); strip(ribbon.vao, smokeQ, glowQ - smokeQ); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); strip(ribbon.vao, glowQ, rainQ - glowQ); gl.depthMask(true); gl.disable(gl.BLEND); gl.bindVertexArray(null);
    if (out.probe) out.probe(''); out.count = { calls, tris: round(tris), used, quads, redo }; out.lists = lists; out.pro = pro; out.program = program; out.VP = VP;
  };
  // hamma dasturlarni oldindan tayyorlash: o'yin boshlangach birinchi marta ishlatilgan shader kadrni to'xtatib qo'ymasin
  const slow = gl.getExtension('KHR_parallel_shader_compile'), all = () => [...new Set([...Object.values(pro), ...Object.values(twin).flatMap((t) => [t.all, t.day])])];
  const warm = async (tell) => { const list = all(); for (let i = 0; i < list.length; i++) { while (slow && !gl.isContextLost() && !gl.getProgramParameter(list[i].p, slow.COMPLETION_STATUS_KHR)) await new Promise((r) => setTimeout(r, 12)); ready(list[i]); if (tell) tell((i + 1) / list.length); if (i % 4 === 3) await new Promise((r) => setTimeout(r, 0)); } };
  out.faces = 2; Object.assign(out, { screens, warm, gl, draw, fit, sky, letters, plate, models, skid, light, ready: () => !!real, SCALE, ring: S.ring, size: () => [cv.width, cv.height], clearSkids: () => { skidN = skidAt = 0; } });
  return out;
};
