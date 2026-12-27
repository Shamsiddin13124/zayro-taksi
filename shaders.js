'use strict';
// Shaderlar. Yorug'lik hisobi sahna birligida, oxirida plyonka egri chizig'i va sRGB. vK = sirt turi (shapes.js bilan umumiy raqamlar).
const Shaders = (() => {
  const VS = `#version 300 es
precision highp float; precision highp int;
layout(location=0) in vec3 aP; layout(location=1) in vec3 aN; layout(location=2) in vec3 aC; layout(location=3) in float aK;
layout(location=4) in mat4 iM; layout(location=8) in vec4 iA; layout(location=9) in vec4 iB; // nusxaning joyi, rangi va raqami, (shaffoflik, tuman, erkin, erkin)
uniform mat4 uVP; uniform vec4 uNow;
#ifdef DENTS
uniform vec4 uDent[10], uPush[10]; out float vD; // zarba joyi va chuqurligi, yo'nalishi va radiusi; vD: shikast darajasi
#endif
out vec3 vW, vN, vO, vC, vM; flat out int vK; flat out vec4 vI; flat out vec4 vJ; invariant gl_Position;
void main() {
  vec3 p = aP, n = aN;
#ifdef DENTS
  vD = 0.;
  if (iA.a < .5) { vec3 q = p / 12000.; for (int i = 0; i < 10; i++) if (uDent[i].w > .001) { vec3 d = q - uDent[i].xyz; float R = uPush[i].w, r = dot(d, d) / (R * R); if (r < 1.) { float k = (1. - r) * (1. - r), f = .8 + .35 * sin(q.x * 31. + q.z * 23.) * sin(q.y * 37. + q.x * 11.), h = uDent[i].w * k * f; vD = max(vD, k * min(1., uDent[i].w * 11.)); q += uPush[i].xyz * h; vec3 g = -4. * (1. - r) * d / (R * R) * uDent[i].w * dot(uPush[i].xyz, normalize(aN)); n = normalize(normalize(n) - (g - normalize(n) * dot(g, normalize(n))) * 1.5); } } p = q * 12000.; }
#endif
  vec4 w = iM * vec4(p, 1.); vK = int(aK + .5); vI = iA; vJ = iB;
  if (vK == 45) w.xz += vec2(sin(uNow.z * 1.7 + w.x * .9 + aP.y * 1.3), cos(uNow.z * 1.3 + w.z * .8 + aP.y)) * .022 * min(aP.y, 4.); // shabada
  if (vK == 52) w.y += sin(uNow.z * 9. + aC.y * 2.) * .42 * aC.x;
  vW = w.xyz; vN = mat3(iM) * n; vO = aP; vC = aC; vM = aN; gl_Position = vK == 20 ? vec4(aP.xy, 1., 1.) : uVP * w;
}`;
  const VS_LAND = `#version 300 es
precision highp float; precision highp int;
layout(location=0) in vec3 aP; layout(location=1) in vec3 aN; layout(location=2) in vec4 aU; layout(location=3) in vec4 aV;
uniform mat4 uVP; out vec3 vW, vN; out vec4 vU; flat out vec4 vV;
void main() { vW = aP; vN = aN; vU = aU; vV = aV; gl_Position = uVP * vec4(aP, 1.); }`;
  // odamlar: oyoq va qo'llar yurishga mos egiladi. iB.z qadam fazasi, iB.w qadam kuchi (manfiy: qo'l ko'tarib turibdi)
  const VS_FOLK = `#version 300 es
precision highp float; precision highp int;
layout(location=0) in vec3 aP; layout(location=1) in vec3 aN; layout(location=2) in vec3 aC; layout(location=3) in float aK;
layout(location=4) in mat4 iM; layout(location=8) in vec4 iA; layout(location=9) in vec4 iB;
uniform mat4 uVP; out vec3 vW, vN, vO, vC, vM; flat out int vK; flat out vec4 vI; flat out vec4 vJ;
void bend(inout vec3 p, inout vec3 n, float y, float a) { float c = cos(a), s = sin(a); p.y -= y; p.xy = vec2(p.x * c - p.y * s, p.x * s + p.y * c); p.y += y; n.xy = vec2(n.x * c - n.y * s, n.x * s + n.y * c); }
void main() {
  vec3 p = aP, n = aN; float f = iB.z, md = iB.w < -5. ? floor(-iB.w / 10.) : 0., g = md > 0. ? -iB.w - 10. * md : max(iB.w, 0.), up = md > 0. ? 0. : max(-iB.w, 0.); int b = int(aC.x + .5);
  if (b == 1 || b == 2) { float h = f + (b == 2 ? 3.14159 : 0.), knee = max(0., sin(h - .9)) * 1.05 * g; if (p.y < .60) bend(p, n, .50, -knee * smoothstep(.58, .46, aP.y)); bend(p, n, .90, sin(h) * .52 * g); }
  if (b == 3 || b == 4) { float h = f + (b == 3 ? 3.14159 : 0.), wave = b == 4 ? up : 0.; bool both = md == 1. || md == 2.;
    if (both) { if (p.y < 1.24) bend(p, n, 1.14, md == 1. ? .95 : .30); bend(p, n, 1.42, md == 1. ? .32 : 1.15); }
    else if (md == 3. && b == 4) {}
    else if (wave > 0.) { float a = wave * (2.55 + .10 * sin(f * 1.7)); if (aP.y < 1.14) { float e = wave * .48 * sin(f * 1.7 + .5), c = cos(e), s = sin(e); vec2 q = vec2(p.z - .208, p.y - 1.14); p.z = .208 + q.x * c - q.y * s; p.y = 1.14 + q.x * s + q.y * c; n.zy = vec2(n.z * c - n.y * s, n.z * s + n.y * c); } float c = cos(a), s = sin(a); vec2 q = vec2(p.z - .20, p.y - 1.42); p.z = .20 + q.x * c - q.y * s; p.y = 1.42 + q.x * s + q.y * c; n.zy = vec2(n.z * c - n.y * s, n.z * s + n.y * c); }
    else { if (p.y < 1.24) bend(p, n, 1.14, (.30 + .25 * sin(h)) * g); bend(p, n, 1.42, sin(h) * .46 * g); } }
  if (md == 2. && b != 1 && b != 2 && b != 8 && aP.y > .93) bend(p, n, .93, -.5);
  if (b == 8) { p.x += sin(f) * .05 * g * (1. - p.y); }
  p.y += abs(sin(f)) * .025 * g; vec4 w = iM * vec4(p, 1.); vK = 58; vI = iA; vJ = iB; vW = w.xyz; vN = mat3(iM) * n; vO = aP; vC = aC; vM = aN; gl_Position = uVP * w;
}`;

  const HEAD = `#version 300 es
precision highp float; precision highp int; precision highp sampler2DShadow; precision highp sampler2DArray; precision mediump samplerCube;
#ifdef LAND
in vec3 vW, vN; in vec4 vU; flat in vec4 vV; const vec4 vI = vec4(1.), vJ = vec4(1., 1., 0., 0.);
#else
in vec3 vW, vN, vO, vC, vM; flat in int vK; flat in vec4 vI; flat in vec4 vJ;
#endif
out vec4 O;
#define uCol vI.rgb
#define uSeed vI.a
#define uA vJ.x
#define uSoft vJ.y
`, BASE = `uniform vec3 uEye, uSun, uSunC, uUp, uDown, uZen, uMidS, uHaze, uCloudA, uCloudB; uniform vec4 uNow, uFx, uMap, uHead[3]; uniform vec2 uPx, uSig; uniform float uFog; // uNow: kun ulushi, chiroqlar, vaqt, namlik
uniform mat4 uL, uM, uInv; uniform sampler2DShadow uS, uS2; uniform sampler2D uT, uSky, uLeaf, uBoard, uGlow, uShade; uniform sampler2DArray uMat; uniform samplerCube uEnv;
const vec3 LAMP = vec3(1., .85, .66);
float fall(float a, float b, float x) { return 1. - smoothstep(a, b, x); }
#ifdef DAYONLY
vec3 lamps(vec3 p, vec3 N, float key) { return vec3(0.); } // kunduzi chiroqlar hisoblanmaydi
vec3 beams(vec3 p, vec3 N) { return vec3(0.); }
#else
vec3 lamps(vec3 p, vec3 N, float key) { // ko'cha chiroqlari: oldindan yig'ilgan yorug'lik xaritasidan
  if (uNow.y < .01) return vec3(0.);
  vec4 t = textureLod(uGlow, (p.xz - uMap.xy) * uMap.zw, 0.); vec2 d = t.rg * 2. - 1.; float all = t.b * 2.2, high = fall(5., 17., p.y);
  return LAMP * uNow.y * high * 1.42 * ((all * max(N.y, 0.) + max(dot(d, N.xz), 0.) * 1.9) * key + all * .16);
}
vec3 beams(vec3 p, vec3 N) { // taksi faralari: uHead[0..1] joyi va kuchi, uHead[2] yo'nalishi va uzoq chiroq
  vec3 s = vec3(0.); if (uHead[0].w < .01) return s;
  for (int i = 0; i < 2; i++) { vec3 d = p - uHead[i].xyz; float l = length(d); if (l > 85.) continue; vec3 u = d / l; float f = dot(u, uHead[2].xyz); if (f < .3) continue; vec3 side = normalize(cross(uHead[2].xyz, vec3(0., 1., 0.))); float h = dot(u, side) / f, v = (u.y - uHead[2].y * f) / f, high = uHead[2].w;
    float k = exp(-h * h * mix(9., 13., high)) * fall(mix(-.055, -.02, high), mix(.012, .16, high), v) * (1. + 2.2 * exp(-h * h * 90. - v * v * 700.) * high); s += vec3(1., .95, .86) * k * uHead[i].w * 46. / (2.4 + l * .50 + l * l * .016) * (.34 + .66 * max(dot(N, -u), 0.)) * smoothstep(.2, 1.4, l); }
  return s;
}
#endif
float fog() { float d = length(vW - uEye) / uFog; return (1. - exp(-d * d)) * uSoft; }
vec3 around(vec3 N) { return mix(uDown, uUp, N.y * .5 + .5); }
`, CORE = BASE + `float rbox(vec2 p, vec2 b, float r) { vec2 q = abs(p) - b + r; return length(max(q, 0.)) + min(max(q.x, q.y), 0.) - r; }
float hash(vec2 p) { vec3 a = fract(p.xyx * .1031); a += dot(a, a.yzx + 33.33); return fract((a.x + a.y) * a.z); }
vec3 srgb(vec3 c) { return pow(max(c, 0.), vec3(1. / 2.2)); }
vec3 film(vec3 x) { x *= .62; return clamp(x * (2.51 * x + .03) / (x * (2.43 * x + .59) + .14), 0., 1.); } // plyonka egri chizig'i
float shade(vec3 n, float lift, float r) { // yaqin soya xaritasi har kadrda, uzoq xarita faqat joy almashganda yangilanadi
  vec3 c = (uL * vec4(vW + n * lift, 1.)).xyz; float e = max(abs(c.x), abs(c.y)), far = 1.;
  if (e > .84 && uSunC.r > .001) { vec3 k = (uM * vec4(vW + n * (lift + .14), 1.)).xyz; float g = max(abs(k.x), abs(k.y)); if (g < .99) { k = k * .5 + .5; k.z -= .0010; far = .5 * (textureLod(uS2, k + vec3(.0003, .0002, 0.), 0.) + textureLod(uS2, k + vec3(-.0003, -.0002, 0.), 0.)); far = mix(far, 1., smoothstep(.86, .98, g)); } }
  if (e > .99) return far;
  c = c * .5 + .5; c.z -= .0011; float s = textureLod(uS, c + vec3(r, r * .5, 0.), 0.) + textureLod(uS, c + vec3(-r * .5, r, 0.), 0.) + textureLod(uS, c + vec3(-r, -r * .5, 0.), 0.) + textureLod(uS, c + vec3(r * .5, -r, 0.), 0.);
  return mix(s * .25, far, smoothstep(.86, .98, e));
}
vec3 clear(float e) { return mix(mix(uHaze, uMidS, smoothstep(0., .115, e)), uZen, smoothstep(.10, .55, e)); } // bulutsiz osmon
vec3 heaven(vec3 d, float blur) { // osmon va bulutlar, ekran rangida. Bulutlar rasmi ufq bo'ylab to'liq aylana
  float e = max(d.y, 0.); vec3 c = clear(e); vec2 uv = vec2(atan(-d.z, d.x) / 6.2831853 + .5, 1. - (degrees(asin(clamp(d.y, -1., 1.))) + .5) / 28.);
  vec3 k = textureGrad(uSky, vec2(uv.x, max(uv.y, .002)), vec2(exp2(blur) / 8192., 0.), vec2(0., exp2(blur) / 640.)).rgb; k *= k * smoothstep(-.30, .0, uv.y);
  k = mix(k, vec3(.42, .60, .94), uFx.z * .93); // yomg'irli kunda osmonni bulut qoplaydi
  return c * (1. - k.b) + mix(k.r * uCloudA + k.g * uCloudB, uHaze * k.b, .35 * fall(0., .10, e));
}
vec4 done(vec3 c, vec3 emi) { return vec4(srgb(mix(film(c + emi), uHaze, fog() * (1. - .55 * min(1., max(emi.r, emi.g))))), 1.); }
vec3 env(vec3 r, float blur) { vec3 c = textureLod(uEnv, r, blur).rgb; return c * c * 3.; } // mashina atrofidagi haqiqiy manzara aksi
`, EDGE = `float on(float d) { return clamp(.5 - d / max(fwidth(d), 1e-5), 0., 1.); }
float stripe(float x, float w) { float f = max(fwidth(x), 1e-5); return clamp(.5 + (w - abs(x)) / f, 0., 1.) * min(1., 2. * w / f); }
float text(vec2 uv, float from, float to) { return texture(uT, vec2(uv.x, mix(from, to, uv.y))).a * step(abs(uv.x - .5), .5) * step(abs(uv.y - .5), .5); }
float melt() { return uA > .996 ? 1. : clamp(uA + (hash(gl_FragCoord.xy) - .5) * .22, 0., 1.); } // yaqin va uzoq nusxalar bir-biriga asta o'tadi
`, LIB = HEAD + CORE + EDGE; // BASE uchburchak uchlarida ham ishlaydi, qolgani faqat piksellarda

  const SKY = LIB + `
uniform mat3 uRay; uniform vec3 uMoon;
float ridge(float a, float s, float f) { return .5 * sin(a * f + s) + .28 * sin(a * f * 2.3 + s * 1.7) + .16 * sin(a * f * 5.1 + s * 2.9) + .08 * sin(a * f * 11.7 + s) + .05 * sin(a * f * 23. + s * 3.); }
void main() {
  vec3 d = normalize(uRay * vec3(vO.xy, 1.)), c = heaven(d, 0.); float day = uNow.x, night = 1. - smoothstep(.05, .38, day), e = max(d.y, 0.), a = atan(d.z, d.x);
  if (d.y < .13) { // Chimyon tog'lari: shimoli-sharqda, havo rangida
    float east = fall(.5, 2.2, abs(a + 1.0)), h1 = (.050 + .030 * ridge(a, 1., 5.)) * east, h2 = (.030 + .018 * ridge(a, 4., 7.)) * mix(.55, 1., east); float t1 = fall(-.0025, .0025, d.y - h1), t2 = fall(-.002, .002, d.y - h2);
    vec3 far = mix(uHaze, uMidS, .34), snow = mix(far, vec3(1.) * max(max(uHaze.r, uHaze.g), uHaze.b), smoothstep(.55, .95, d.y / max(h1, .001) + .18 * ridge(a, 9., 31.)) * .55 * step(.02, h1));
    c = mix(c, mix(snow, uHaze, .35 * fall(0., .035, d.y)), t1 * .82); c = mix(c, mix(uHaze, uMidS, .22), t2 * .75);
  }
  if (night > 0. && uFx.z < .9) {
    vec2 g = vec2(a, d.y) * 88., id = floor(g), f = fract(g) - .5 - (vec2(hash(id), hash(id + 7.)) - .5) * .8; float h = hash(id + 11.);
    float star = step(.70, hash(id + 3.)) * exp(-dot(f, f) * mix(420., 190., h * h)) * smoothstep(.08, .24, e) * (.12 + 1.3 * h * h * h) * (.82 + .18 * sin(uNow.z * 2.3 + h * 40.));
    vec3 X = normalize(cross(vec3(0., 1., 0.), uMoon)), Y = cross(uMoon, X); vec2 m = vec2(dot(d, X), dot(d, Y)) / .021; float r = length(m) + step(dot(d, uMoon), 0.) * 99., disc = clamp(.5 + (1. - r) / fwidth(r), 0., 1.);
    vec3 n = vec3(m.x, m.y, sqrt(max(0., 1. - r * r))); float lune = smoothstep(-.10, .55, dot(n, normalize(vec3(-.74, .30, .46)))), sea = textureLod(uMat, vec3(m * .10 + .37, 3.), 0.).b; lune *= mix(.60, 1.05, smoothstep(.30, .62, sea));
    c += (vec3(.80, .86, 1.) * star * (1. - disc) + vec3(.050, .062, .085) * exp(-max(r - 1., 0.) * .55) * (1. - disc)) * night * (1. - uFx.z); c = mix(c, c * .9 + vec3(.004, .005, .008) + vec3(.86, .83, .74) * lune, disc * night * (1. - uFx.z));
  }
  float q = dot(d, uSun); c += min(uSunC, vec3(2.)) * (1. - uFx.z) * (.9 * smoothstep(.99955, .99985, q) + .22 * pow(max(q, 0.), 420.) + .07 * pow(max(q, 0.), 24.)) * smoothstep(-.02, .05, d.y); // quyosh gardishi va shu'lasi
  O = vec4(srgb(mix(uHaze, c, smoothstep(-.012, .004, d.y))) + (hash(gl_FragCoord.xy) - .5) / 255., 1.);
}`;

  // yer: ko'cha bo'laklari, chorrahalar, kvartallar, bordyur, anhor
  const GROUND = (what) => LIB.replace('precision highp int;', 'precision highp int;\n#define LAND\n#define ' + what + '\n') + `
uniform sampler2DArray uRel; // tayyor relyef
float band(float z, float a, float b) { float f = max(fwidth(z), 1e-4); return clamp((z - a) / f + .5, 0., 1.) * clamp((b - z) / f + .5, 0., 1.); }
float arrow(vec2 p, float turn) { // yo'ldagi ko'rsatkich: p.x yo'nalish bo'ylab, p.y o'ngga
  float body = on(rbox(p - vec2(-.2, 0.), vec2(1.3, .075), .01)), head = on(max(abs(p.y) * 2.3 + p.x - 2., 1.05 - p.x)) * step(turn, .5); vec2 q = p - vec2(.95, .42 * sign(turn - 1.5)); float s = sign(turn - 1.5), side = step(.5, turn);
  float bend = on(rbox(p - vec2(1.05, .24 * s), vec2(.075, .30), .01)), tip = on(max(abs(p.x - 1.05) * 1.6 + p.y * s - 1.05, .52 - p.y * s)); return max(max(body, head), side * max(bend, tip));
}
void main() {
  int k = int(vV.x + .5); vec3 V = normalize(uEye - vW), N = vec3(0., 1., 0.), q = (uInv * vec4(vW, 1.)).xyz; float far = length(vW - uEye), sharp = fall(12., 40., far), x = vW.x, z = vW.z, wet = uNow.w;
#ifdef BLOCKS
  if (k == 4) { // suv
    vec2 u = vW.xz; float t = uNow.z; vec2 s = vec2(cos(u.x * 1.9 + t * 1.3) + .7 * cos(u.y * 3.1 - t * 1.7 + u.x) + .5 * cos(u.x * 5.3 + u.y * 4.1 + t * 2.6), sin(u.y * 2.3 + t * 1.1) + .7 * sin(u.x * 2.9 + t * 1.9 - u.y) + .5 * sin(u.y * 6.1 - u.x * 3.7 + t * 2.2)) * .030 * (.3 + .7 * sharp); N = normalize(vec3(-s.x, 1., -s.y));
    vec3 R = reflect(-V, N); R.y = abs(R.y); float F = .03 + .97 * pow(1. - max(dot(N, V), 0.), 5.); vec3 deep = vec3(.030, .075, .060) * (around(N) + uSunC * .35 * shade(vec3(0., 1., 0.), .05, .001)); vec3 c = film(deep + lamps(vW, N, 1.) * .03) * (1. - F) + heaven(R, 1.5) * F * .9; float g = max(dot(R, uSun), 0.); c += min(uSunC, vec3(1.5)) * smoothstep(.990, .999, g) * .8;
    O = vec4(srgb(mix(c, uHaze, fog())), 1.); return;
  }
#endif
  vec2 X = dFdx(vW.xz), Y = dFdy(vW.xz); vec4 b = texture(uMat, vec3(vW.zx / 21.05, 0.)), a = vec4(.5, .5, 0., .5), t = vec4(.5, .8, .5, .5), g = vec4(.5), G = vec4(.5);
  float road = 0., walk = 0., lawn = 0., line = 0., curb = 0., track = 0., oil = 0., edge = 0., yellow = 0.; vec3 tone = vec3(1.);
#ifdef ROADS
  if (k == 0) { // ko'cha bo'lagi: vU = bo'ylab, ko'ndalang, uzunlik, kengligi; vV.y, z = uchlarida o'tish joyi bormi
    float u = vU.x, v = vU.y, L = vU.z, wide = vU.w, av = abs(v), half1 = mix(5.6, 10.6, wide); road = 1.; float to = v > 0. ? L - u : u, has = v > 0. ? vV.z : vV.y, end = min(u + (1. - vV.y) * 99., L - u + (1. - vV.z) * 99.), lane = wide > .5 ? min(abs(av - 2.9), abs(av - 6.3)) : abs(av - 1.78);
    track = exp(-pow((lane - .74) / .30, 2.)); oil = exp(-pow(lane / .34, 2.)) * fall(6., 40., to) ; edge = half1 - av;
    float zebra = band(end, .9, 4.3) * on(abs(mod(v, 1.1) - .55) - .27), stop = band(to, 4.9, 5.35) * has * band(av, wide > .5 ? 1.3 : .12, wide > .5 ? 8. : 3.45), near1 = has * fall(20., 21., to);
    if (wide < .5) { line = stripe(v, .06) * max(near1, on(abs(mod(u, 9.) - 4.5) - 1.6)) * step(5.3, end); line = max(line, stripe(av - 3.5, .05) * step(9., end) * on(abs(mod(u, 2.) - 1.) - .55)); }
    else { line = stripe(av - 1.22, .06) * step(5.3, end); line = max(line, stripe(av - 4.6, .06) * max(near1, on(abs(mod(u, 9.) - 4.5) - 1.6)) * step(5.3, end)); line = max(line, stripe(av - 8., .07) * step(5.3, end) * on(abs(mod(u, 4.) - 2.) - .9)); }
    if (has > .5 && to > 9. && to < 15.5) { float dir = v > 0. ? 1. : -1.; if (wide > .5) line = max(line, max(arrow(vec2(12.2 - to, av - 2.9), 1.), arrow(vec2(12.2 - to, av - 6.3), 2.))); }
    line = max(line, max(zebra * step(.5, max(vV.y, vV.z)), stop));
  } else { road = 1.; edge = 9.; oil = .25 * texture(uMat, vec3(vW.xz / 9.7, 3.)).g; }
#else
  if (k == 2 || k == 6) { // kvartal usti: vU = markazdan masofa, yarim o'lchamlar; vV.y burchak radiusi, vV.z turi
    vec2 h = vU.zw; float d = -rbox(vU.xy, h, vV.y), style = vV.z; edge = d;
    if (k == 6) lawn = 1.; else {
      float w1 = band(d, 0., 2.6), l1 = band(d, 2.6, 5.4), w2 = band(d, 5.4, 8.6), in1 = clamp((d - 8.6) / max(fwidth(d), 1e-4) + .5, 0., 1.); walk = w1 + w2; lawn = l1;
      if (style < .5) lawn += in1; else if (style < 1.5) { walk += in1; } else if (style < 2.5) { road = in1 + l1 * step(h.x - 14., abs(vU.x)) * 0.; line = in1 * (stripe(mod(vU.x + 1.25, 2.5) - 1.25, .05) * step(5.4, abs(mod(vU.y + 9., 18.) - 9.)) + stripe(abs(mod(vU.y + 9., 18.) - 9.) - 5.4, .05) * 0.) * step(-h.x + 46., vU.x); }
      else if (style < 3.5) { float path = max(max(band(vU.y, -3.2, 3.2), band(vU.x, -3.2, 3.2)), fall(14.9, 15.1, length(vU.xy))) * in1; walk += path; lawn += in1 - path; tone = mix(vec3(1.), vec3(1.12, .92, .74), path); }
      else walk += in1;
      lawn = clamp(lawn, 0., 1.); walk = clamp(walk, 0., 1.);
    }
  } else if (k == 3) { curb = 1.; } else if (k == 5) { curb = 2.; }
#endif
  if (road > 0.) a = textureGrad(uMat, vec3(vW.xz / 2.7027, 0.), X / 2.7, Y / 2.7);
  if (walk > 0.) t = textureGrad(uMat, vec3(vW.zx / 1.6985, 1.), X.yx / 1.7, Y.yx / 1.7);
  if (lawn > 0.) { g = textureGrad(uMat, vec3(vW.xz / 1.9002, 2.), X / 1.9, Y / 1.9); G = textureGrad(uMat, vec3(vW.zx / 10.96, 2.), X.yx / 11., Y.yx / 11.); }
  // asfalt: mayda tosh, eski yamoqlar, darzlar, g'ildirak izi
  vec3 tar = vec3(.070, .069, .070) * (.62 + .76 * mix(.5, a.r, sharp)) * (.66 + .68 * b.g) * (1. + .16 * track - .20 * oil) * (1. - .55 * a.b * sharp);
  tar *= 1. - .20 * step(.86, hash(floor(vW.xz / vec2(4.1, 3.3)))) * smoothstep(.0, .1, a.g); tar *= mix(1., .62, fall(0., .5, edge) * road); // ariqcha cheti chang
  float wear = smoothstep(.20, .50, b.g + a.r * .30 - .10) * (1. - .7 * a.b); tar = mix(tar, vec3(.60, .60, .57) * (.8 + .3 * a.r), line * mix(.55, .95, wear));
  vec3 slab = mix(vec3(.105, .098, .088), mix(vec3(.31, .285, .25), vec3(.36, .30, .245), step(.62, t.r)) * (.70 + .60 * t.r), mix(.82, t.g, sharp)) * (.72 + .5 * b.g) * tone;
  vec3 grass = mix(vec3(.050, .098, .020), vec3(.105, .135, .034), G.g) * (.45 + 1.1 * mix(.5, g.r, sharp)) * (.75 + .5 * G.r); grass = mix(grass, vec3(.17, .125, .075) * (.6 + .8 * g.r), smoothstep(.62, .80, b.r + .25 * G.b - .06) * .7);
  vec3 base = tar * road + slab * walk + grass * lawn;
  if (curb > 1.5) { vec4 s = texture(uMat, vec3(vec2(vU.x, vU.y) / 2.4, 3.)); base = vec3(.33, .31, .28) * (.6 + .7 * s.r); base *= 1. - .5 * on((abs(fract(vU.x / 1.6) - .5) - .488) * -1.6); N = normalize(vN); }
  else if (curb > .5) { vec4 s = texture(uMat, vec3(vW.xz / 1.3, 3.)); base = mix(vec3(.26, .255, .245), vec3(.56, .55, .52), step(.5, fract(vU.x / 2.4)) * smoothstep(.25, .55, s.b + .1)) * (.7 + .6 * s.r); base *= 1. - .5 * stripe(abs(fract(vU.x / 1.2) - .5) - .5, .012) * sharp; N = normalize(vN); }
  if (sharp > .02 && curb < .5) { // relyef: mayda tosh, plitka choki, o't
    vec2 uv = lawn > .5 ? vW.xz / 1.9002 : walk > .5 ? vW.zx / 1.6985 : vW.xz / 2.7027; float layer = lawn > .5 ? 2. : walk > .5 ? 1. : 0.;
    vec2 s = (textureGrad(uRel, vec3(uv, layer), X / 2., Y / 2.).rg * 2. - 1.) * 128. * (lawn > .5 ? .010 : walk > .5 ? .0045 : .0026) * sharp * (1. - .6 * wet); if (walk > .5) s = s.yx; N = normalize(vec3(-s.x, 1., -s.y) + vec3(vN.x, 0., vN.z));
  }
  float ao = mix(.42, 1., texture(uShade, (vW.xz - uMap.xy) * uMap.zw).r), under = 1. - .86 * fall(-.32, .40, rbox(q.xz, vec2(2.02, .76), .33)) * fall(.25, .7, abs(q.y)), key = shade(vec3(0., 1., 0.), .02, .0009), sun = max(dot(N, uSun), 0.) * step(.001, uSunC.r);
  float puddle = wet * road * smoothstep(.50, .66, b.g * .6 + b.r * .5 + .05 * a.r), damp = wet * (road + walk * .7 + curb * .5); base *= 1. - .42 * damp;
  vec3 c = base * (around(N) * under * ao + uSunC * sun * key * mix(.55, 1., under) + lamps(vW, N, mix(1., key, uFx.w)) * mix(.45, 1., under) * mix(.7, 1., ao) + beams(vW, N) * 1.25);
  if (uSig.x > .01) { vec2 s = q.xz + vec2(2.75, 0.); c += base * vec3(1., .10, .06) * exp(-dot(s, s) * .8) * 2.4 * uSig.x * mix(1., .2, uNow.x); }
  float graze = 1. - max(V.y, 0.); graze *= graze * graze * graze * graze; vec3 sheen = clear(V.y) * .8; float fres = graze * mix(.10, .34, road) * (1. - .5 * a.r) * under;
  float rip = 0.; vec2 bend2 = vec2(0.); if (damp > .01 && far < 26.) for (int i = 0; i < 2; i++) { vec2 g = vW.xz * (2.4 + float(i) * .9) + float(i) * 7.3, id = floor(g), f = fract(g) - .5; float h = hash(id), t = uNow.z * (1.3 + h * .6) + h * 9., u = fract(t); f -= (vec2(hash(id + floor(t)), hash(id + floor(t) + 19.)) - .5) * .45; float r = length(f), w = r - u * .42, ring = sin(w * 46.) * max(0., 1. - abs(w) * 13.) * (1. - u) * fall(12., 26., far); bend2 += f / max(r, .02) * ring; rip += max(ring, 0.); }
  if (damp > .01) { vec3 n2 = normalize(mix(N, vec3(0., 1., 0.), puddle * .9 + .05)); n2.xz += bend2 * (.05 + .16 * puddle); vec3 R = reflect(-V, normalize(n2)); R.y = abs(R.y) + .01; vec3 m = film(env(R, mix(3.2, .8, puddle))); m = mix(m, vec3(dot(m, vec3(.30, .58, .12))) * vec3(.96, .99, 1.04), .8 * wet); sheen = mix(sheen, m, damp); fres = mix(fres, (.05 + .80 * pow(1. - max(V.y, 0.), 4.)) * mix(.42, 1., puddle) * mix(.5, 1., under), damp); }
  O = vec4(srgb(mix(mix(film(c), sheen, clamp(fres, 0., 1.)) + uHaze * rip * puddle * .10, uHaze, fog())), 1.);
}`;

  const TOWN = (what) => LIB + '#define ' + what + `
void main() {
  vec3 N = normalize(vN), V = normalize(uEye - vW), p = vO, base = vC * uCol, emi = vec3(0.); if (dot(N, V) < 0.) N = -N;
  float ao = 1., gloss = 0., far = length(vW - uEye), sharp = fall(30., 95., far), noon = uNow.x, lift = .05;
  vec3 mirror = vec3(0.), dir = vec3(0., 1., 0.); float glassy = 0., soften = 3.; // glassy: osmonni qancha aks ettiradi
#ifdef RARE
  if (vK == 52) { O = vec4(srgb(mix(vec3(.02), uMidS * .5, .55)), melt()); return; } // qushlar
#endif
#ifdef COMMON
  if (vK == 11) { O = vec4(srgb(mix(vec3(.34, .36, .38), vec3(1., .94, .82), uNow.y)), melt()); return; }
#endif
#ifdef GLASSY
  { // shisha minora: oyna panellari, qavat belbog'lari, tunda yoniq xonalar
    vec3 dim = vC * vec3(40., 100., 40.); float face = step(.7, abs(vM.z)), top = step(.7, vM.y), wide = mix(dim.z, dim.x, face), u = mix(p.z, p.x, face) + wide * .5, n = max(1., floor(wide / 1.55)), w = wide / n, cx = u / w, y = p.y / 3.4; vec2 id = vec2(floor(cx), floor(y)), f = vec2(fract(cx) - .5, fract(y));
    float h = hash(id + uSeed * 37.), mull = stripe((abs(f.x) - .5) * w, .045), belt = max(on(abs(f.y - .94) - .06), stripe((f.y - .22) * 3.4, .03)), lobby = step(p.y, 4.2);
    vec3 R = reflect(-V, N); R += vec3(hash(id + 3.) - .5, hash(id + 9.) - .5, hash(id + 5.) - .5) * .022 * sharp; R.y = abs(R.y) + .02; float nv = max(dot(N, V), 0.), F = .16 + .84 * pow(1. - nv, 4.), low = smoothstep(.0, .20, R.y);
    float awake = step(mix(.62, .82, step(.5, fract(uSeed * 9.))), hash(vec2(floor(id.x / 2.), id.y) + uSeed * 11.)) * step(noon, .32 + .2 * h), clear1 = (1. - max(mull, belt)) * (1. - top);
    base = mix(uCol * .55, vec3(.17, .18, .19), max(mull, belt)); base = mix(base, vec3(.16, .155, .15), top); dir = normalize(R); glassy = F * mix(.35, 1., low) * clear1; soften = 1.5; mirror = (vec3(.05, .07, .06) * around(vec3(0., .3, 1.)) * F * (1. - low) + uCol * around(N) * .28) * clear1;
    emi = mix(vec3(1., .80, .52), vec3(.78, .90, 1.), step(.7, h)) * (.35 + .55 * h) * awake * clear1 * (.6 + .4 * f.y) + vec3(1., .82, .55) * lobby * (1. - noon) * .55 * clear1; ao = mix(.6, 1., smoothstep(0., 2.5, p.y)); lift = .08;
  }
#endif
#ifdef WALLS
  { // uy: vC = eni, bo'yi, chuqurligi / 40
    vec3 dim = vC * 40.; float face = step(.7, abs(vM.z)), top = step(.7, vM.y), wide = mix(dim.z, dim.x, face), hw = wide * .5, u = mix(p.z, p.x, face), high = step(15., dim.y);
    float cols = max(1., floor((wide - 1.2) / 3.1 + .01)), stp = (wide - 1.2) / cols, rows = floor((dim.y - .95) / 2.7 + .01), y1 = p.y - .45;
    float cx = (u + hw - .6) / stp, col = floor(cx), a = (fract(cx) - .5) * stp, row = floor(y1 / 2.7), b = y1 - row * 2.7 - 1.52, shop = float(vK == 50) * step(row, .5) * face * step(0., row) * step(0., vM.z);
    vec4 tx = texture(uMat, vec3(vec2(u + uSeed * 9., p.y) / 3.6, 3.)), ty = texture(uMat, vec3(vec2(u, p.y) / 13. + uSeed, 3.));
    float brick = step(.70, fract(uSeed * 7.7)) * (1. - float(vK == 50) * step(row, .5)) * (1. - high);
    // devor: suvoq, panel choklari, yomg'ir izlari
    base = uCol * (.80 + .22 * tx.r + .20 * ty.b);
    if (brick > .5) { vec2 k = vec2(u / .26 + .5 * mod(floor(p.y / .085), 2.), p.y / .085); float j = max(stripe(fract(k.y) - .5 + .5 * sign(.5 - fract(k.y)), .09), stripe((fract(k.x) - .5 + .5 * sign(.5 - fract(k.x))) * 3., .09)); base = mix(vec3(.30, .125, .075) * (.72 + .56 * hash(floor(k)) * sharp + .28 * (1. - sharp)), vec3(.36, .33, .29), j * .75) * (.8 + .4 * ty.b); }
    else base *= 1. - .30 * sharp * max(stripe(y1 - floor(y1 / 2.7 + .5) * 2.7, .016), stripe((fract(cx + .5) - .5) * stp, .013) * step(.5, cols));
    float valid = step(0., col) * step(col, cols - 1.) * step(0., row) * step(row, rows - 1.) * (1. - top) * mix(step(abs(col - floor(cols * .5)), .5) * (1. - high), 1., face) * (1. - shop);
    if (high * (1. - face) * (1. - top) > .5) { // Toshkent panel uylarining yon devoridagi naqsh
      vec2 c = vec2(u, p.y - dim.y * .52), g = abs(c) - vec2(hw - 1.5, dim.y * .5 - 3.2); float in1 = on(max(g.x, g.y)), rim = on(abs(max(g.x, g.y)) - .16); vec2 m = vec2(u, p.y - dim.y * .52) / 3.6, i = floor(m + .5), f = m - i; float an = atan(f.y, f.x), r = length(f), s8 = cos(mod(an + .3927, .7854) - .3927), star = r * mix(s8, 1. / max(s8, .5), .35);
      vec3 blue = mix(vec3(.05, .20, .38), vec3(.04, .32, .36), step(.5, fract(uSeed * 3.7))), art = mix(vec3(.62, .56, .44), blue, on(star - .44)); art = mix(art, vec3(.66, .40, .10), on(star - .27)); art = mix(art, vec3(.66, .62, .52), on(star - .13)); art = mix(art, blue * .8, stripe(abs(f.x) - abs(f.y), .035) * step(.44, star)); base = mix(base, art * (.8 + .3 * tx.r), in1); base = mix(base, vec3(.45, .40, .32), rim);
    }
    float rain = smoothstep(.42, .72, tx.g) * (.35 + .65 * step(abs(a), .85) * smoothstep(-.70, -.85, b) * valid); base *= 1. - .22 * rain;
    base = mix(base, vec3(.185, .170, .150) * (.8 + .4 * tx.r), fall(.40, .46, p.y)); base *= mix(1., .74, fall(.4, 1.5, p.y) * tx.b); // poydevor va loy sachragan pastki qism
    ao = mix(.62, 1., smoothstep(0., 1.8, p.y)) * mix(1., .72, smoothstep(dim.y - .55, dim.y - .02, p.y) * (1. - top));
    vec3 T = face > .5 ? vec3(1., 0., 0.) : vec3(0., 0., 1.); // devor bo'ylab yo'nalish: bino burilgan bo'lishi mumkin
    vec3 TW = normalize(dFdx(vW) * dFdy(u) - dFdy(vW) * dFdx(u)); TW = abs(N.x) > .5 ? vec3(0., 0., 1.) : vec3(1., 0., 0.); float sg = sign(dot(vec3(dFdx(u), dFdy(u), 0.), vec3(dFdx(dot(vW, TW)), dFdy(dot(vW, TW)), 0.))); vec3 vt = vec3(dot(V, TW) * (sg == 0. ? 1. : sg), V.y, max(dot(V, N), .12));
    vec2 H = vec2(.74, .71), c0 = vec2(a, b);
    if (valid * step(rbox(c0, H + .16, .02), 0.) > .5) { // chuqurlashtirilgan deraza
      float hole = on(rbox(c0, H, .01)); vec2 q = c0 - vt.xy / vt.z * .15, r = c0 - vt.xy / vt.z * .42; float pane = on(rbox(q, H, .01)), h = hash(vec2(col, row) + uSeed * 31.), h2 = hash(vec2(row, col) + uSeed * 17.);
      vec3 reveal = base * mix(.55, 1.05, smoothstep(.1, -.1, q.y + H.y)); reveal *= mix(1., .55, smoothstep(-.02, .02, q.y - H.y));
      float bar = max(on(abs(rbox(q, H - .045, .01)) - .045), max(on(abs(q.x - .18) - .035), on(abs(q.y - .34) - .025) * step(q.x, .18)));
      float gap = mix(.10, .62, h2), fold = .72 + .28 * sin(r.x * 44. + 3. * sin(r.x * 9. + h * 9.)), drape = smoothstep(gap - .03, gap + .03, abs(r.x + .15 * (h - .5))) * step(.25, h);
      vec3 room = mix(vec3(.012, .013, .016), mix(vec3(.40, .37, .31), vec3(.34, .24, .20), step(.7, h2)) * fold, drape) * around(vec3(0., .2, 1.)) * .55;
      float awake = step(.66, h) * step(noon, .30 + .22 * h2); vec3 bulbC = mix(vec3(1., .56, .24), vec3(1., .74, .46), h2);
      vec3 inside = bulbC * (.55 + .8 * h2) * mix(1., .72 * fold, drape) * (.75 + .5 * smoothstep(-.7, .6, r.y)) * awake;
      vec3 R = reflect(-V, N); R.y = abs(R.y) + .02; float F = .07 + .90 * pow(1. - vt.z, 4.), up = smoothstep(.02, .16, R.y + .05 * sin(u * 3.1)), g = hole * pane, clear = g * (1. - bar);
      dir = normalize(R + vec3(0., (tx.r - .5) * .05, 0.)); glassy = F * 1.5 * up * clear; mirror = (room + vec3(.05, .075, .035) * around(vec3(0., 1., 0.)) * F * 1.5 * (1. - up)) * clear;
      base = mix(mix(base, reveal, hole * (1. - pane)), vec3(.64, .64, .62) * bar, g); emi += inside * clear;
      ao *= mix(1., .8, hole * (1. - pane));
    }
    if (shop > .5) { // do'kon vitrinasi
      float m = 1.55, s = (fract((u + hw) / m) - .5) * m, yy = p.y - .45; vec2 q = vec2(s, yy) - vt.xy / vt.z * .10; float glass = step(.35, yy) * step(yy, 2.05), bar = max(on(m * .5 - .045 - abs(q.x)), max(on(abs(yy - .38) - .045), on(abs(yy - 2.03) - .045)));
      vec2 r = vec2(u, yy) - vt.xy / vt.z * 1.3, i = vec2(floor(r.x * 7.), floor(r.y / .42)); float h = hash(i + 3.), rack = step(.22, hash(vec2(floor(r.x / 1.15), uSeed))), tall = .20 + .19 * hash(i + 9.), y2 = fract(r.y / .42) * .42; // javonlar va mollar
      vec3 goods = mix(vec3(.36, .33, .28), vec3(.30, .24, .17), step(y2, .035) * rack), item = mix(vec3(.42, .27, .14), mix(vec3(.16, .22, .27), mix(vec3(.46, .42, .36), vec3(.36, .10, .08), step(.86, h)), step(.55, h)), step(.30, h)) * (.75 + .5 * hash(i + 21.));
      goods = mix(goods, item, rack * step(.035, y2) * step(y2, tall) * step(abs(fract(r.x * 7.) - .5), .44) * step(r.y, 1.68) * step(0., r.y));
      vec3 R = reflect(-V, N); R.y = abs(R.y) + .02; float F = .06 + .85 * pow(1. - vt.z, 4.), open = step(.30, fract(uSeed * 5.3));
      float clear = glass * (1. - min(bar, 1.)); dir = normalize(R); glassy = F * 1.3 * smoothstep(-.02, .12, R.y) * clear;
      mirror = goods * vec3(.95, .82, .62) * mix(.34 * open + .03, .55, noon) * clear; base = mix(mix(vec3(.20, .19, .18), base, step(2.08, yy)), vec3(.10) * min(bar, 1.), glass); emi += goods * vec3(1., .78, .50) * .75 * open * (1. - noon) * clear;
    }
    base = mix(base, vec3(.13, .125, .12) * (.7 + .6 * tx.r), top);
  }
#endif
#ifdef COMMON
  if (vK == 0) { vec4 tx = texture(uMat, vec3((abs(vM.y) > .7 ? vW.xz : abs(vM.x) > .7 ? vW.zy : vW.xy) / 2.4024, 3.)); base *= .82 + .36 * tx.r; gloss = .06;
  } else if (vK == 27) { // do'kon peshlavhasi
    vec3 k = texture(uBoard, vec2(vC.x, (mod(floor(vC.z + .5) + floor(uSeed * 8.), 8.) + clamp(vC.y, .02, .98)) / 12.)).rgb; k *= k; base = k * .8; emi = k * 1.3 * (1. - noon) * step(.2, fract(uSeed * 5.3));
  } else if (vK == 53) { // ko'cha chirog'ining ustuni: xira kulrang metall, pastida yo'l changi
    base = mix(vec3(.17, .18, .19), vec3(.20, .175, .14), .6 * fall(0., .8, p.y)) * uCol * (.92 + .16 * texture(uMat, vec3(p.y / 1.7, atan(p.z, p.x) * .3, 3.)).r); ao = mix(.6, 1., smoothstep(0., .25, p.y)); gloss = .55; lift = .02;
  } else if (vK == 26) { float s = step(.5, fract(p.x * .8)); base = mix(vec3(.62, .58, .50), mix(vec3(.06, .16, .10), vec3(.30, .05, .045), step(.5, uSeed)), s); lift = .12;
  } else if (vK == 44) { vec4 tx = texture(uMat, vec3(vec2(atan(p.z, p.x) * .5, p.y * .22), 3.)); base = mix(vec3(.115, .085, .060), vec3(.26, .225, .180), smoothstep(.35, .7, tx.g)) * (.6 + .8 * tx.r); base = mix(base, vec3(.62, .60, .56), fall(.62, .66, p.y) * .75); ao = mix(.55, 1., smoothstep(0., .5, p.y)) * mix(1., .55, smoothstep(2., 3.2, p.y));
  } else if (vK == 46) { float g = abs(vM.x) > abs(vM.z) ? p.z : p.x; base = mix(mix(vec3(.22, .070, .045), vec3(.065, .115, .080), step(.3, uSeed)), mix(vec3(.085, .110, .150), vec3(.20, .115, .075), step(.8, uSeed)), step(.55, uSeed)) * (.85 + .3 * texture(uMat, vec3(p.xz / 5., 3.)).b); N = normalize(N + (abs(vM.x) > abs(vM.z) ? vec3(0., 0., 1.) : vec3(1., 0., 0.)) * .34 * sin(g * 17.) * sharp); gloss = .16;
  } else if (vK == 47) { float g = abs(vM.x) > .7 ? p.z : p.x; base = mix(vec3(.46, .47, .46), mix(vec3(.20, .30, .36), vec3(.44, .40, .30), step(.5, fract(uSeed * 3.1))), step(.35, uSeed)); N = normalize(N + (abs(vM.x) > .7 ? vec3(0., 0., 1.) : vec3(1., 0., 0.)) * .38 * sin(g * 42.) * sharp); base *= .85 + .15 * texture(uMat, vec3(vW.xy / 3.0075, 3.)).r;
  } else if (vK == 48) { base = vec3(.58, .58, .56) * mix(1., .55, step(.5, fract(p.y * 14.)) * step(.7, abs(vM.z)) * .8 * sharp);
  } else if (vK == 49) { vec4 tx = texture(uMat, vec3(p.xy / 3.1 + uSeed, 3.)); base = vec3(.60, .54, .43) * (.75 + .3 * tx.r) * (1. - .25 * smoothstep(.45, .7, tx.g)); vec2 g = abs(fract(p.xy * vec2(1.05, 1.15) + vec2(0., .2)) - .5); base *= 1. - .22 * on(abs(g.x + g.y - .36) - .035) * sharp; ao = mix(.6, 1., smoothstep(0., .9, p.y));
  } else if (vK == 51) { // oynali balkon
    float g = abs(vM.x) > .7 ? p.z : p.x, y = fract((p.y - .45) / 2.7); float bar = max(on(.5 * .86 - .04 - abs((fract(g / .86) - .5) * .86)), max(on(abs(y - .405) - .014), on(abs(y - .868) - .014))); vec3 R = reflect(-V, N); R.y = abs(R.y) + .02; float nv = max(dot(N, V), .1);
    float h = hash(vec2(floor(p.x / 3.1), floor(p.y / 2.7)) + uSeed * 23.), awake = step(.72, h) * step(noon, .34); base = vec3(.62) * bar; dir = normalize(R); glassy = (.07 + .85 * pow(1. - nv, 4.)) * 1.4 * (1. - bar); mirror = vec3(.05, .05, .045) * around(N) * (1. - bar); emi = vec3(1., .66, .34) * .75 * awake * (1. - bar);
  }
#endif
#ifdef RARE
  if (vK == 0) { vec4 tx = texture(uMat, vec3((abs(vM.y) > .7 ? vW.xz : abs(vM.x) > .7 ? vW.zy : vW.xy) / 2.4024, 3.)); base *= .82 + .36 * tx.r; gloss = .06;
  } else if (vK == 46) { base = vec3(.22, .070, .045); gloss = .16;
  } else if (vK == 23) { // peshtoq va qanotlar: vC = yarim eni, balandligi, ravoq yarim eni (/ 10), uSeed = ravoqlar soni
    vec3 dim = vC * 10.; float w = dim.x / uSeed, x = mod(p.x + dim.x, 2. * w) - w, f = step(.7, vM.z); vec2 q = vec2(x, p.y - dim.y * .5); float A = q.y > 0. ? length(vec2(abs(q.x) + dim.z * .55, q.y)) - dim.z * 1.55 : abs(q.x) - dim.z;
    base = vec3(.50, .37, .23) * (.75 + .5 * hash(floor(p.xy * vec2(9., 26.)))); float niche = on(A) * step(.05, p.y) * f, frame = on(abs(rbox(q, vec2(w - .26, dim.y * .5 - .26), .02)) - .13) * f, rim = on(abs(A) - .05) * f;
    vec2 t = fract(vec2(x, p.y) * 2.2) - .5; vec3 tile = mix(vec3(.025, .085, .30), mix(vec3(.06, .36, .42), vec3(.62, .62, .56), step(abs(t.x) + abs(t.y), .20)), step(abs(t.x) + abs(t.y), .36));
    base = mix(base, tile, max(frame, rim)); float in1 = clamp(p.y / dim.y, 0., 1.), door = on(rbox(vec2(x, p.y - dim.y * .19), vec2(dim.z * .46, dim.y * .19), .02)) * f; base = mix(base, mix(vec3(.24, .17, .11), vec3(.055, .040, .030), smoothstep(.15, .80, in1)) * (.8 + .4 * step(.5, fract(p.y * 5.))), niche); base = mix(base, vec3(.045, .026, .014), door);
    emi = (vec3(1., .58, .24) * niche * (.95 - .75 * in1) * (1. - .7 * door) + base * vec3(1., .72, .42) * (.62 - .42 * in1)) * (1. - noon);
  } else if (vK == 24) { // gumbaz: qovurg'alar va barabandagi koshin. vC: 0 madrasa, 1 bozor
    float a = atan(p.z, p.x), big = vC.x, rib = .5 + .5 * cos(a * mix(26., 64., big)), drum = step(p.y, vC.y * 10.), ph = p.y / mix(4.76, 24., big); vec2 t = fract(vec2(a * mix(5.09, 15.28, big), p.y * mix(2.2, .62, big))) - .5; vec3 top = mix(vec3(.045, .30, .36), vec3(.030, .30, .46), big);
    base = mix(top * mix(.55, 1.12, rib), mix(vec3(.025, .085, .30), vec3(.55, .50, .38), step(abs(t.x) + abs(t.y), .36)), drum); if (big > .5) { float net = max(stripe(fract(a * 10.186 + ph * 6.) - .5, .05), stripe(fract(a * 10.186 - ph * 6.) - .5, .05)); base = mix(base, vec3(.60, .58, .48), net * (1. - drum) * .55 * step(ph, .86)); base = mix(base, vec3(.62, .46, .16), step(.87, ph)); }
    gloss = .22 * (1. - drum); emi = base * vec3(.80, .92, 1.) * (.42 - .20 * smoothstep(.42, 1., ph)) * (1. - noon);
  } else if (vK == 25) { float a = atan(p.z, p.x); vec2 t = fract(vec2(a * 1.274 + p.y * .7, a * 1.274 - p.y * .7)) - .5; base = mix(vec3(.50, .37, .23), vec3(.03, .12, .34), step(.33, max(abs(t.x), abs(t.y))) * .75); base = mix(base, vec3(.045, .30, .36), step(vC.y * 10., p.y)); emi = base * vec3(1., .80, .56) * .34 * (1. - noon);
  } else if (vK == 55) { // svetofor ko'zi: uSeed = yongan chiroq (0 qizil, 1 sariq, 2 yashil)
    float r = length(vC.xy), lit = step(abs(vC.z - uSeed), .3); if (r > .92) discard; vec3 c = vC.z < .5 ? vec3(1., .045, .02) : vC.z < 1.5 ? vec3(1., .48, .02) : vec3(.05, 1., .38); float grid = .82 + .18 * step(.35, hash(floor(vC.xy * 6.))); O = vec4(srgb(mix(film(c * .03 + vec3(.012)), c * grid * (1.15 - .35 * r) + vec3(.35) * fall(0., .6, r), lit)), melt()); return;
  } else if (vK == 59) { // reklama taxtasi va bekat yozuvi
    vec2 uv = vC.z > 8. ? vec2(p.x / .52 + .5, .5 - (p.y - 2.35) / .68) : vC.xy, at = vC.z > 8. ? vec2(.5, 5.) : vC.z > .5 ? vec2(step(.5, uSeed) * .5, 4.) : vec2(0., 5.); vec3 k = texture(uBoard, vec2(at.x + clamp(uv.x, .01, .99) * (vC.z > 8. ? .1875 : .5), (at.y + clamp(uv.y, .01, .99)) / 6.)).rgb; k *= k; base = k * .85; emi = k * .9 * (1. - noon);
  } else if (vK == 60) { float s = vC.x > 1.5 ? p.y / 9. : (vC.y > .5 ? 0. : 0.) + (p.x + p.y + p.z) * 1.7; base = mix(vec3(.70, .70, .68), vec3(.62, .035, .025), step(.5, fract(s)));
  } else if (vK == 57) { base = vec3(.030, .095, .090); vec2 u = vW.xz; float t = uNow.z; N = normalize(vec3(.05 * sin(u.x * 5. + t * 3.) + .04 * sin(u.y * 8. - t * 4.), 1., .05 * sin(u.y * 6. + t * 3.4))); gloss = 1.2;
  } else if (vK == 62) { float a = atan(p.z, p.y), s = .5 + .5 * sin(a * 11. + 1.3 * sin(p.x * 34.) + .8 * sin(p.x * 71. + a * 3.)); base = mix(vec3(.030, .085, .022), vec3(.16, .30, .075), smoothstep(.35, .75, s)); gloss = .4;
  } else if (vK == 63) { float r = length(vC.xy), a = atan(vC.x, vC.y), h = 6.2832 * fract(uNow.z / 720. + .73), m = 6.2832 * fract(uNow.z / 60.); vec2 e = vC.xy; float t = on(abs(mod(a + .2618, .5236) - .2618) * r - .035) * step(.74, r) * step(r, .9); vec2 H = vec2(sin(h), cos(h)), M = vec2(sin(m), cos(m)); float hand = max(on(abs(e.x * H.y - e.y * H.x) - .045) * step(0., dot(e, H)) * step(dot(e, H), .5), on(abs(e.x * M.y - e.y * M.x) - .028) * step(0., dot(e, M)) * step(dot(e, M), .75)); if (r > 1.) discard; base = mix(vec3(.80, .78, .70), vec3(.03), max(max(t, hand), on(abs(r - .96) - .04))); emi = base * vec3(1., .86, .60) * .75 * (1. - noon);
  } else if (vK == 29) { // taksi chirog'i
    gloss = .5; float wide = step(.7, abs(vM.x)); vec2 uv = vec2(.5 - p.z * sign(p.x) / .50, (.052 - p.y) / .098), c = vec2(mix(p.x, p.z, wide), p.y + .071) / .034;
    float chk = step(.5, fract(floor(c.x) * .5)) * step(p.y, -.037) * step(-.071, p.y), ink = max(chk, smoothstep(.18, .62, text(uv, .1875, .59375)) * wide);
    base = mix(vec3(.86, .50, .025), vec3(.010, .011, .015), ink); emi = base * mix(.13 * (1. - noon), 1.5, uFx.y); lift = .02;
  }
#endif
  float key = shade(N, lift, .0009), nl = max(dot(N, uSun), 0.) * step(.001, uSunC.r); vec3 L = around(N) * ao + uSunC * nl * mix(1., key, smoothstep(0., .08, nl)) * mix(1., ao, .3) + lamps(vW, N, mix(1., key, uFx.w)) * ao + beams(vW, N) * .8;
  vec3 c = base * L * (1. - .18 * uNow.w) + mirror;
  if (gloss > 0.) { dir = normalize(reflect(-V, N) + vec3(0., .05, 0.)); soften = 5.; glassy = (.04 + .6 * pow(1. - max(dot(N, V), 0.), 5.)) * gloss * ao; }
  if (glassy > 0.) c += heaven(dir, soften) * glassy;
  O = vec4(done(c, emi).rgb, melt());
}`;
  // barg: yorug'lik va soya uchburchak uchlarida hisoblanadi, piksellar arzon qoladi
  const VS_LEAF = `#version 300 es
precision highp float; precision highp int; precision highp sampler2DShadow; precision highp sampler2DArray; precision mediump samplerCube;
layout(location=0) in vec3 aP; layout(location=1) in vec3 aN; layout(location=2) in vec3 aC; layout(location=3) in float aK;
layout(location=4) in mat4 iM; layout(location=8) in vec4 iA; layout(location=9) in vec4 iB;
uniform mat4 uVP; uniform highp sampler2D uD, uD2; out vec2 vT; out vec3 vL; out float vF; flat out vec4 vI; flat out float vA; vec3 vW; float uSoft;
` + BASE + `
void main() {
  vec4 w = iM * vec4(aP, 1.); w.xz += vec2(sin(uNow.z * 1.7 + w.x * .9 + aP.y * 1.3), cos(uNow.z * 1.3 + w.z * .8 + aP.y)) * .022 * min(aP.y, 4.); vW = w.xyz; uSoft = iB.y;
  vec3 V = normalize(uEye - vW), N = normalize(mat3(iM) * aN); float s = 1., dim = aC.z;
  if (uSunC.r > .001) { vec3 at = (uL * vec4(vW + uSun * .3, 1.)).xyz; if (max(abs(at.x), abs(at.y)) < .97) { at = at * .5 + .5; s = .5 * (step(at.z - .0011, textureLod(uD, at.xy, 0.).r) + step(at.z - .0011, textureLod(uD, at.xy + vec2(.0022, .0014), 0.).r)); } else { at = (uM * vec4(vW + uSun * .7, 1.)).xyz; if (max(abs(at.x), abs(at.y)) < .98) { at = at * .5 + .5; s = step(at.z - .0012, textureLod(uD2, at.xy, 0.).r); } } }
  vL = around(N) * dim * .95 + uSunC * max(dot(N, uSun) * .62 + .38, 0.) * mix(.30, 1., s) * mix(.45, 1., dim) + lamps(vW, normalize(N + vec3(0., .6, 0.)), 1.) * 2. * dim + beams(vW, N) * .7;
  vL += vec3(1.35, 1.15, .35) * uSunC * (.14 + .60 * pow(max(dot(-V, uSun), 0.), 3.)) * mix(.3, 1., s) * dim; // bargdan o'tgan nur
  vF = fog(); vT = aC.xy; vI = iA; vA = iB.x; gl_Position = uVP * w;
}`;
  const LEAF = `#version 300 es
precision highp float; in vec2 vT; in vec3 vL; in float vF; flat in vec4 vI; flat in float vA; uniform sampler2D uLeaf; uniform vec3 uHaze; out vec4 O;
void main() {
  vec4 t = texture(uLeaf, vT); vec3 h = fract(gl_FragCoord.xyx * .1031); h += dot(h, h.yzx + 33.33); float n = fract((h.x + h.y) * h.z); if (t.a < .42 + (n - .5) * .22 || vA < .02 + n * .96) discard; // chetlari va uzoqda so'nishi mayda donador
  vec3 x = pow(t.rgb / max(t.a, .08), vec3(2.2)) * vI.rgb * vL * .62; x = clamp(x * (2.51 * x + .03) / (x * (2.43 * x + .59) + .14), 0., 1.); O = vec4(pow(mix(x, uHaze, vF), vec3(1. / 2.2)), 1.);
}`;
  const FX = LIB + `
void main() {
  if (vK == 7) { float r = length(vC.xy); O = vec4(vN * (exp(-r * r * 6.) * .7 + exp(-r * r * 40.) * .6) * fall(.6, 1., r), 0.); return; } // yog'du
  if (vK == 8) { O = vec4(0., 0., 0., uA * .74 * fall(-.40, .40, rbox(vO.xz, vec2(2.06, .79), .34))); return; } // mashina ostidagi soya
  if (vK == 9) { float f = vO.x - 1.6, k = 0.; for (int i = 0; i < 2; i++) { float s = vO.z - (float(i) * 2. - 1.) * (.55 + f * .04), w = .3 + f * .22; k += exp(-s * s / (w * w)); } O = vec4(vec3(1., .94, .82) * k * smoothstep(0., 1.2, f) * exp(-f * .17) * .20 * uA * fall(16., 20., f), 0.); return; } // boshqa mashinalarning fara shu'lasi
  if (vK == 10) { float h = vC.y, s = .5 + .5 * sin(vC.x * 50.26 + uNow.z * 1.5); O = vec4(uCol * pow(1. - h, 2.2) * (.50 + .16 * s) * uA, 0.); return; } // manzil ustuni
  if (vK == 12) { float r = length(vC.xy); if (r > 1.) discard; float n = texture(uMat, vec3(vC.xy * .16 + uSeed * 3.1, 3.)).g, a = uA * fall(.25, 1., r + (n - .5) * .8); vec3 c = uCol * (around(vec3(0., 1., 0.)) + uSunC * .45 + lamps(vW, vec3(0., 1., 0.), 1.) + beams(vW, vec3(0., 1., 0.)) * .5); O = vec4(srgb(film(c)) * a, a); return; } // tutun va chang
  if (vK == 13) { O = vec4(vN * uA * fall(.0, 1., abs(vC.x)), 0.); return; } // uchqun
  if (vK == 14) { float a = uA * .30 * fall(.2, 1., abs(vC.x)) * smoothstep(0., .1, vC.y) * fall(.7, 1., vC.y); vec3 c = mix(uHaze, vec3(1.), .25) + lamps(vW, vec3(0., 1., 0.), 1.) * .25 + beams(vW, vec3(0., .3, 0.)) * .22; O = vec4(min(c, vec3(1.)) * a, a * .6); return; } // yomg'ir tomchisi
  if (vK == 17) { float r = length(vC.xy), ring = max(0., 1. - abs(r - .78) * 6.) + .5 * max(0., 1. - abs(r - .40) * 7.) * step(vC.z, .5), a = ring * (1. - vC.z) * .34 * uA; vec3 c = mix(uHaze, vec3(1.), .35) + lamps(vW, vec3(0., 1., 0.), 1.) * .3 + beams(vW, vec3(0., 1., 0.)) * .25; O = vec4(min(c, vec3(1.)) * a, a * .7); return; } // yerga urilgan tomchi halqasi
  if (vK == 18) { float r = length(vec2(vC.x, vC.y * .9)), a = fall(.35, 1., r) * step(.0, vC.y + .9) * (1. - vC.z) * .42 * uA; vec3 c = mix(uHaze, vec3(1.), .4) + lamps(vW, vec3(0., 1., 0.), 1.) * .3 + beams(vW, vec3(0., .5, 0.)) * .2; O = vec4(min(c, vec3(1.)) * a, a * .7); return; } // sachrash
  if (vK == 15) { float a = vC.z * fall(.62, 1., abs(vC.x)) * (.55 + .45 * texture(uMat, vec3(vW.xz * .9, 0.)).r); O = vec4(srgb(film(vec3(.010) * (around(vec3(0., 1., 0.)) + uSunC * .4))) * a, a); return; } // shina izi
  if (vK == 16) { float e = abs(vC.x), a = vC.z * fall(.80, 1., e), s = .78 + .22 * smoothstep(.3, .7, abs(fract(vC.y / 9. - uNow.z * .55) - .5) * 2.); O = vec4(vec3(1., .72, .10) * a * s * mix(.80, 1., uNow.x), a * .86); return; } // yo'ldagi sariq liniya
  float rim = abs(dot(normalize(vN), normalize(uEye - vW))); O = vec4(vec3(.17, .136, .092) * rim * rim * smoothstep(0., 4.4, vO.y) * uA, 0.); // chiroq nuri havoda
}`;
  const FOLK = LIB + `
void main() {
  vec3 N = normalize(vN), V = normalize(uEye - vW), p = vO; if (dot(N, V) < 0.) N = -N; int m = int(vC.y + .5); float s = uSeed;
  vec3 skin = mix(vec3(.50, .31, .20), vec3(.36, .20, .12), fract(s * 7.1)), top = uCol, leg = mix(vec3(.030, .035, .055), mix(vec3(.10, .085, .065), vec3(.055, .055, .06), step(.5, fract(s * 3.3))), step(.45, fract(s * 5.7))), base = skin;
  if (m == 1) { base = top; if (vJ.y > 1.5) { float a = atan(p.z, p.x) * 3.2, z = abs(fract(p.y * 5. + .5 * abs(fract(a) - .5)) - .5), k = floor(a) + floor(p.y * 5.); base = mix(top, mix(vec3(.62, .40, .04), mix(vec3(.05, .28, .22), vec3(.55, .06, .16), step(.5, hash(vec2(k, 3.)))), step(.4, hash(vec2(k, 1.)))), step(.18, z)); base = mix(base, vec3(.70, .66, .58), stripe(z - .18, .03)); } } // atlas ko'ylak
  else if (m == 2) base = leg; else if (m == 3) base = vec3(.035, .030, .028); else if (m == 4) base = mix(vec3(.018, .014, .012), vec3(.075, .045, .028), step(.72, fract(s * 9.1))); else if (m == 6) { vec2 q = fract(vec2(atan(p.z, p.x - .008) * 1.273, p.y * 26.)) - .5; base = mix(vec3(.012), vec3(.62), on(length(q * vec2(1.4, 1.)) - .20)); }
  if (m == 0 && vC.x > 4.5 && p.x > .06) { float e = min(length((p.yz - vec2(1.655, .034)) * vec2(1.6, 1.)), length((p.yz - vec2(1.655, -.034)) * vec2(1.6, 1.))); base = mix(base, vec3(.02), on(e - .011)); base = mix(base, base * vec3(.72, .45, .42), on(length((p.yz - vec2(1.578, 0.)) * vec2(3., 1.)) - .026)); base *= 1. - .35 * on(abs(p.y - 1.688) - .005) * step(.015, abs(p.z)) * step(abs(p.z), .052); }
  float key = shade(N, .03, .0009), nl = max(dot(N, uSun), 0.) * step(.001, uSunC.r), ao = mix(.55, 1., smoothstep(0., .9, p.y)); vec3 c = base * (around(N) * ao + uSunC * nl * key + lamps(vW, N, 1.) * ao + beams(vW, N));
  O = vec4(done(c, vec3(0.)).rgb, melt());
}`;

  // Gentra: kuzov hamma tomondan bir xil qaymoq-oq, hajmini aks va yengil soya beradi. pane: taksining shaffof oynalari, alohida dastur
  const CAR = (pane) => LIB + 'in float vD;' + (pane ? `
uniform vec4 uGlass; // dvornik o'qining balandligi, yomg'ir kuchi, -, -
vec4 water(vec3 p, vec3 n) { // p: mashina ichidagi joy (model o'lchamida), n: oyna normali. Natija: oldindan ko'paytirilgan rang
  float front = step(.25, n.x) * step(.1, n.y) * step(0., p.x), side = step(.55, abs(n.z)); vec2 g = vec2(p.z, p.y); if (side > .5) g = vec2(p.x, p.y);
  float period = 1.5, sweep = 1.75, ph = fract(uNow.z / period), ang = sweep * (.5 - .5 * cos(6.28318 * ph)), since = 9., blade = 0.;
  if (front > .5) for (int i = 0; i < 2; i++) { vec2 q = vec2(p.z - (i == 0 ? -.52 : .12), p.y - uGlass.x); float r = length(q), th = atan(q.y, q.x); if (r > .10 && r < .62 && th > 0. && th < sweep) { float t1 = acos(clamp(1. - 2. * th / sweep, -1., 1.)) / 6.28318, s = min(fract(ph - t1), fract(ph - (1. - t1))) * period; since = min(since, s); }
      vec2 d = vec2(cos(ang), sin(ang)); float along = clamp(dot(q, d), .08, .62); blade = max(blade, 1. - smoothstep(.008, .016, length(q - d * along))); }
  float a = 0., light = 0.;
  for (int layer = 0; layer < 2; layer++) { float k = (layer == 0 ? 40. : 83.) * (side > .5 ? 1.7 : 1.); vec2 q = g * k + float(layer) * 13.7; if (side > .5) q.y += uNow.z * (layer == 0 ? 1.6 : .5) * (.5 + hash(vec2(floor(q.x), 3.))); vec2 id = floor(q), f = fract(q) - .5; float h = hash(id + 5.); if (h > .62 * uGlass.y) continue; f -= (vec2(hash(id + 1.), hash(id + 2.)) - .5) * .5; if (side > .5) f.y *= .55; float r = length(f), size = .12 + .2 * hash(id + 9.), born = hash(id + 4.) * period * .9; if (since < born) continue; float m = 1. - smoothstep(size * .75, size, r); a = max(a, m); light = max(light, m * smoothstep(-.15, .25, f.y / max(size, .01) * .5 + r)); }
  float film1 = front > .5 ? .05 * smoothstep(0., 1.4, since) : .05; vec3 sky1 = srgb(film(around(vec3(0., 1., 0.)) * 1.25 + lamps(vW, vec3(0., 1., 0.), 1.) * .5));
  float alpha = max(a * (side > .5 ? .30 : .52), film1 * uGlass.y); vec3 col = mix(sky1 * .35, sky1 * 1.25 + .06, light);
  vec4 o = vec4(col * alpha, alpha); return mix(o, vec4(.012, .012, .014, .96), blade); }
void main() { // oyna: ustida ko'cha aksi, ortida salon va narigi tomondagi ko'cha. Ichki yuzi faqat sal qoraytiradi
  vec4 drops = vec4(0.); if (uGlass.y > .03 && uSeed < .5) drops = water(vO / 12000., normalize(mat3(uInv) * normalize(vN)));
  if (!gl_FrontFacing) { O = drops + vec4(0., 0., 0., .10) * (1. - drops.a); return; }
  if (vD > .12) { vec3 p = vO / 12000.; float c = max(texture(uMat, vec3(p.zy * .9 + p.x * .3, 0.)).b, texture(uMat, vec3(p.yz * 1.7 + .3, 0.)).b) * smoothstep(.12, .45, vD); if (c > .25) { vec3 w = srgb(film(around(vec3(0., 1., 0.)) * .7 + lamps(vW, vec3(0., 1., 0.), 1.) * .5)); O = vec4(w * c * .8, c * .8); return; } } // darz ketgan oyna
  vec3 N = normalize(vN), V = normalize(uEye - vW); float f = .055 + .945 * pow(1. - max(dot(N, V), 0.), 5.);
  O = vec4(srgb(film(env(reflect(-V, N), .6)) * f + .03) - srgb(vec3(.03)), .14 + .66 * f + (1. - uCol.r) * .66 * (1. - f)); // aks ekran rangida qo'shiladi, shuning uchun qorong'i joyga moslab kamaytirilgan
  O = drops + O * (1. - drops.a);
}` : `
void main() { // vC.x = burchaklardagi tabiiy soya. uSeed: 0 taksining o'zi, 1 to'xtab turgan, 2 yurayotgan mashina. uSoft = 0: salon ichi. vJ.z: tormoz, vJ.w: burilish chirog'i (-1, 1), 2 avariya
  vec3 N = normalize(vN), V = normalize(uEye - vW), p = vO / 12000., n = normalize(vM), base = vec3(.010, .011, .013), emi = vec3(0.), spec = vec3(.04); if (dot(N, V) < 0.) N = -N;
  float mine = step(uSeed, .5), lit = mix(step(1.5, uSeed) * smoothstep(.05, .6, uNow.y + uFx.z), uFx.x, mine), az = abs(p.z), ao = vC.x, gloss = .25, stop = mix(vJ.z, uSig.x, mine), turn = mix(vJ.w, uSig.y, mine); vec3 e = vec3(sign(p.x), .2, 0.); if (mine > .5) e = normalize(mat3(uInv) * V); bool paint = false;
  if (uSoft < .5) { // salon: och matoli o'rindiqlar, to'q panel, och shift
    float dash = smoothstep(.40, .46, p.x) * step(p.y, 1.24), top = smoothstep(1.27, 1.33, p.y), seat = step(az, .66) * (1. - dash) * (1. - top);
    base = vK == 43 ? mix(vec3(.46, .405, .325), vec3(.085, .080, .074), dash) : vK == 44 ? mix(vec3(.060, .058, .056), vec3(.205, .182, .150), seat) : vK == 30 ? vec3(.62, .58, .51) : vK == 33 ? vec3(.30) : vec3(.034, .034, .035);
    base = mix(base, vec3(.42, .40, .365), top * step(42.5, float(vK))); vec3 sky = around(N); sky = mix(sky, vec3(dot(sky, vec3(.30, .45, .25))), .75);
    float key = shade(N, .03, .0009), nl = max(dot(N, uSun), 0.) * step(.001, uSunC.r), hid = mix(.16, 1., ao);
    vec3 c = base * ((sky * 1.15 + vec3(1., .76, .50) * .30 * (1. - uNow.x) * (.35 + .65 * smoothstep(.5, 1.2, p.y))) * hid + uSunC * nl * key + lamps(vW, N, 1.) * hid * .40);
    O = vec4(srgb(film(c)), 1.); return;
  }
  if (vK == 30 && !gl_FrontFacing && p.y < .9) { gloss = .05;
  } else if (vK == 30) {
    paint = true; base = vec3(.80, .755, .665) * uCol; gloss = .85;
    vec2 uv = vec2((p.x + .70) / 1.20, (.8275 - p.y) / .225); if (p.z < 0.) uv.x = 1. - uv.x;
    base = mix(base, vec3(.0123, .0762, .6867), text(uv, 0., .1875) * step(.7, az) * mine);
    float front = step(0., p.x), ends = step(2.0, abs(p.x)) * step(.55, abs(n.x)); vec2 pl = vec2(p.z, p.y - mix(.745, .468, front));
    float plate = on(rbox(pl, vec2(.29, .072), .018)) * ends, words = text(vec2(pl.x * mix(1., -1., front) / .52 + .5, .5 - pl.y / .115), .705, .905) * mine;
    base = mix(base, mix(vec3(.80, .80, .78), vec3(.012, .014, .02), words), plate); gloss = mix(gloss, .3, plate);
    if (vD > .02) { float u = p.x + p.z * .8; vec4 s = texture(uMat, vec3(vec2(p.y * .95 + u * .06, u * .22), 3.)), w = texture(uMat, vec3(vec2(u, p.y) * .8, 3.)); float worn = smoothstep(.60, .74, s.g * .62 + w.b * .38 + vD * .20) * smoothstep(.06, .45, vD); base = mix(base, mix(vec3(.33, .32, .31), vec3(.10, .095, .09), smoothstep(.50, .72, w.b)), worn * .80); gloss = mix(gloss, .25, worn); } // tirnalgan bo'yoq
    emi = vec3(1., .52, .06) * uFx.y * exp(-dot(p - vec3(-.30, 1.53, 0.), p - vec3(-.30, 1.53, 0.)) * 16.) * .30 * mine;

  } else if (vK == 31) { base = vec3(.004, .005, .006); spec = vec3(.075); gloss = 1.; // boshqa mashinalarning to'q oynasi
  } else if (vK == 33) { base = vec3(.03); spec = vec3(.70, .72, .75); gloss = 1.;
  } else if (vK == 34) { // fara
    vec3 q = p - e * (.075 / max(e.x, .3)); float y = q.y, z = abs(q.z), a = length(vec2(z - .675, y - .700)), b = length(vec2(z - .535, y - .672)), d = min(a / .066, b / .052), bowl = fall(.90, 1., d), ring = fall(.0, .10, abs(d - .98));
    base = mix(vec3(.11, .115, .125), mix(vec3(.30, .31, .34), vec3(.80, .82, .84), smoothstep(.2, .9, d)), bowl); base = mix(base, vec3(.75, .77, .80), ring); base = mix(base, vec3(.9, .38, .05), smoothstep(.765, .785, z)); spec = vec3(.09); gloss = 1.;
    float side = step(.70, z) * max(step(.5, turn * sign(p.z)), step(1.5, turn)); emi = vec3(1.7, 1.55, 1.25) * lit * (bowl * (1.6 - .8 * d) + .16) * step(.5, p.y) + vec3(2.4, .85, .05) * side;
  } else if (vK == 35) { // orqa chiroq
    vec3 q = p - e * (.055 / max(-e.x, .3)); float y = q.y, z = abs(q.z), d = min(length(vec2(z - .700, y - .925)), length(vec2(z - .655, y - .790))) / .058, lamp = fall(.88, 1., d), ring = fall(0., .10, abs(d - 1.)), side = max(step(.5, turn * sign(p.z)), step(1.5, turn)) * step(y, .86);
    base = mix(vec3(.30, .006, .008), vec3(.62, .025, .020), max(lamp * .7, ring)); spec = vec3(.07); gloss = 1.; emi = vec3(1.1, .022, .014) * (.04 + .22 * lit + (lamp * (1.2 - .5 * d)) * (.8 * lit + 2.2 * stop)) + vec3(2.2, .75, .04) * side * (.3 + lamp);
  } else if (vK == 36) { float blink = max(step(.5, turn * sign(p.z)), step(1.5, turn)); paint = az > .84 && blink < .5; base = mix(mix(vec3(.80, .30, .03), vec3(.80, .755, .665) * uCol, step(.84, az)), vec3(.9, .34, .03), blink); gloss = .8; emi = vec3(3., 1.05, .06) * blink;
  } else if (vK == 48) { // boshqa modellarning farasi
    float side = step(.66, az) * max(step(.5, turn * sign(p.z)), step(1.5, turn)); base = vec3(.42, .45, .50); spec = vec3(.12); gloss = 1.; emi = vec3(1.7, 1.55, 1.25) * lit * .9 + vec3(2.4, .85, .05) * side;
  } else if (vK == 49) { // boshqa modellarning orqa chirog'i
    float side = step(.66, az) * max(step(.5, turn * sign(p.z)), step(1.5, turn)); base = vec3(.34, .008, .010); spec = vec3(.07); gloss = 1.; emi = vec3(1.1, .022, .014) * (.05 + .5 * lit + 1.8 * stop) + vec3(2.2, .75, .04) * side;
  } else if (vK == 38) { base = vec3(.014); gloss = .10;
  } else if (vK == 39) { base = vec3(.36, .365, .375) * uCol; spec = vec3(.36, .365, .38) * min(uCol, vec3(1.6)); gloss = .85;
  } else if (vK == 40) { base = vec3(.10, .10, .105); spec = vec3(.18); gloss = .4;
  } else if (vK == 41) { base = vec3(.50, .018, .012); gloss = .6; }
  float key = shade(N, mix(.16, .05, abs(n.y)), .0008), nl = max(dot(N, uSun), 0.) * step(.001, uSunC.r), low = smoothstep(.10, .60, p.y); vec3 c;
  if (paint) { // yorug'lik yo'nalishi rangni o'zgartirmaydi: eng qorong'i joyi ham o'sha oq
    vec3 up = around(vec3(0., 1., 0.)), E = mix(up, vec3(dot(up, vec3(.3, .5, .2))), .5) * .82 + around(N) * .16, pool = lamps(vec3(vW.x, .9, vW.z), vec3(0., 1., 0.), 1.);
    E = E * .86 + uSunC * (.17 + .17 * smoothstep(0., .5, nl) * key + .06 * max(N.y, 0.)) + mix(pool, vec3(dot(pool, vec3(.33))), .35) * (.42 + .26 * max(N.y, 0.)) + (mine > .5 ? vec3(0.) : beams(vW, N) * .6);
    c = base * E * mix(.34, 1., ao) * mix(.90, 1., max(low, smoothstep(.2, .8, n.y))) * mix(.70, 1., smoothstep(-.75, .25, N.y)); // choklar va tutqichlar bilinib tursin
  } else {
    if (vK >= 38 && vK < 48) ao *= (1. - .72 * smoothstep(.36, .56, p.y)) * mix(.55, 1., smoothstep(0., .35, p.y)); else ao *= mix(.55, 1., max(low, smoothstep(.1, .75, n.y)));
    c = base * (around(N) * ao + uSunC * nl * key + (lamps(vW, N, 1.) + lamps(vec3(vW.x, .9, vW.z), vec3(0., 1., 0.), 1.) * .22) * ao + (mine > .5 ? vec3(0.) : beams(vW, N)));
  }
  vec3 F = spec + (gloss - spec) * step(spec, vec3(gloss)) * pow(1. - max(dot(N, V), 0.), 5.), R = reflect(-V, N); vec3 seen = vK == 31 || vK == 33 || vK == 34 || vK == 35 ? env(R, .8) : env(R, paint ? 2.6 : 3.2);
  float s = max(dot(R, uSun), 0.); seen += min(uSunC, vec3(1.6)) * key * (paint || vK == 31 ? 3. * smoothstep(.9965, .9992, s) + .35 * pow(s, 60.) : .3 * pow(s, 30.));
  c = film(c * (1. - F) + emi) + film(seen) * F * mix(.35, 1., ao);
  O = vec4(srgb(mix(c, uHaze, fog() * (1. - .5 * min(1., max(emi.r, emi.g))))), melt());
}`);
  // aks uchun soddalashtirilgan manzara: kub xaritaning olti tomoniga chiziladi
  const MINI = `
void main() {
  vec3 N, c, emi = vec3(0.); float day = uNow.x;
#ifdef LAND
  int k = int(vV.x + .5); N = vec3(0., 1., 0.); float d = -rbox(vU.xy, vU.zw, vV.y); c = k <= 1 ? vec3(.066) : k == 2 ? mix(vec3(.24, .22, .19), vec3(.07, .11, .03), step(2.6, d) * step(d, 5.4) + step(8.6, d) * step(vV.z, .5)) : k == 4 ? vec3(.04, .09, .08) : vec3(.3);
  if (k == 0 && vU.w > .5 || k == 0) c = mix(c, vec3(.5), step(abs(abs(vU.y) - (vU.w > .5 ? 4.6 : 0.)), .08));
#else
  N = normalize(vN); vec3 V = normalize(uEye - vW);
  if (vK == 20) { vec3 d = normalize(uRay * vec3(vO.xy, 1.)); vec3 s = heaven(vec3(d.x, max(d.y, 0.), d.z), 2.5); s = -log(max(1. - min(s, .985), .004)) * .85; O = vec4(sqrt(min(s, 3.) / 3.), 1.); return; }
  if (vK == 11) { O = vec4(sqrt(mix(vec3(.12), vec3(1., .86, .62), uNow.y)), 1.); return; }
  if (vK == 45) { float t = texture(uLeaf, vC.xy).a; if (t < .35) discard; c = vec3(.055, .085, .025) * uCol * (.5 + vC.z); N = vec3(0., .6, 0.); }
  else if (vK == 22 || vK == 50 || vK == 54) { vec3 m = vK == 54 ? vec3(40., 100., 40.) : vec3(40.); vec3 dim = vC * m; float f = step(.7, abs(vM.z)), u = mix(vO.z, vO.x, f); vec2 g = vec2(u / (vK == 54 ? 1.55 : 3.1), (vO.y - .45) / (vK == 54 ? 3.4 : 2.7)), h = abs(fract(g) - .5); float win = step(h.x, vK == 54 ? .46 : .24) * step(h.y, vK == 54 ? .42 : .26) * step(abs(vM.y), .5), warm = step(.66, hash(floor(g) + floor(uSeed * 40.))) * step(day, .4); c = mix(uCol, vK == 54 ? uUp * .16 : vec3(.03), win); emi = vec3(1., .66, .36) * warm * win * .9; if (vK == 50 && vO.y < 2.6) emi += vec3(1., .75, .45) * .7 * (1. - day); }
  else c = vK == 24 ? vec3(.045, .30, .40) : vK == 23 || vK == 25 ? vec3(.45, .34, .22) : vK == 27 ? vec3(.3) : vC * uCol;
#endif
  vec3 L = c * (around(N) + uSunC * max(dot(N, uSun), 0.) * .8 + lamps(vW, N, 1.)) + emi; float d1 = length(vW - uEye) / uFog, f1 = 1. - exp(-d1 * d1); O = vec4(sqrt(min(mix(L, -log(max(1. - min(uHaze, .98), .01)) * .85, f1), 3.) / 3.), 1.);
}`;
  const PLAIN = '#version 300 es\nprecision mediump float; void main() {}', SIFT = '#version 300 es\nprecision highp float; in vec3 vC; uniform sampler2D uLeaf; void main() { if (texture(uLeaf, vC.xy).a < .45) discard; }', QUAD = '#version 300 es\nvoid main() { gl_Position = vec4(gl_VertexID == 1 ? 3. : -1., gl_VertexID == 2 ? 3. : -1., 0., 1.); }';
  // materiallar bir marta, videokartaning o'zida chiziladi: 0 asfalt, 1 yo'lak plitkasi, 2 maysa, 3 suvoq
  const BAKE = `#version 300 es
precision highp float; precision highp int; uniform int uLayer; uniform vec4 uP; out vec4 O; // uP: uch xil dona kattaligi
float h1(vec2 p, vec2 per, float s) { vec3 a = fract(mod(p, per).xyx * vec3(.1031, .1030, .0973) + s * .1371); a += dot(a, a.yzx + 33.33); return fract((a.x + a.y) * a.z); }
float vn(vec2 p, vec2 per, float s) { vec2 i = floor(p), f = p - i; f = f * f * (3. - 2. * f); return mix(mix(h1(i, per, s), h1(i + vec2(1., 0.), per, s), f.x), mix(h1(i + vec2(0., 1.), per, s), h1(i + 1., per, s), f.x), f.y); }
float fbm(vec2 u, float per, float s) { float r = 0., a = .5; for (int i = 0; i < 5; i++) { r += a * vn(u * per, vec2(per), s + float(i)); a *= .5; per *= 2.; } return r / .96875; }
vec3 cells(vec2 p, float per, float s) { vec2 i = floor(p), f = p - i; vec3 r = vec3(9., 9., 0.); for (int k = 0; k < 9; k++) { vec2 o = vec2(float(k % 3), float(k / 3)) - 1.; vec2 d = o + vec2(h1(i + o, vec2(per), s), h1(i + o, vec2(per), s + 3.)) - f; float q = dot(d, d); if (q < r.x) r = vec3(q, r.x, h1(i + o, vec2(per), s + 7.)); else r.y = min(r.y, q); } return vec3(sqrt(r.xy), r.z); }
void main() {
  vec2 u = gl_FragCoord.xy / 512.; float a = fbm(u, uP.x, 1.), b = fbm(u, uP.y, 20.), c = fbm(u, uP.z, 40.);
  vec2 k1 = uLayer == 2 ? vec2(90., 26.) : vec2(60., 3.), k2 = uLayer == 2 ? vec2(26., 84.) : vec2(22., 2.); float n1 = vn(u * k1 + vec2(uLayer == 2 ? a * 14. : 0., uLayer == 3 ? a : 0.), k1, 2.), n2 = vn(u * k2 + vec2(0., uLayer == 2 ? a * 12. : 0.), k2, 3.);
  if (uLayer == 0) { vec3 s = cells(u * 72., 72., 1.), k = cells((u + .05 * vec2(vn(u * 9., vec2(9.), 5.) + .5 * vn(u * 22., vec2(22.), 6.), vn(u * 9., vec2(9.), 7.) + .5 * vn(u * 22., vec2(22.), 8.))) * 3., 3., 5.); float st = smoothstep(.62, .18, s.x), crack = smoothstep(.022, .003, k.y - k.x) * smoothstep(.50, .62, c); O = vec4(.5 + (s.z - .5) * .55 * st + (a - .5) * .5, clamp((b - .5) * 1.6 + .5, 0., 1.), crack, st * (.5 + .5 * s.z) * (1. - crack)); }
  else if (uLayer == 1) { vec2 g = u * vec2(4., 8.); g.x += .5 * mod(floor(g.y), 2.); vec2 id = floor(g), f = fract(g) - .5; float d = min((.5 - abs(f.x)) * 2., .5 - abs(f.y)), joint = smoothstep(.035, .085, d); O = vec4(.5 + (h1(id, vec2(4., 8.), 7.) - .5) * .5 + (a - .5) * .5, joint, b, joint * (.7 + .3 * c)); }
  else if (uLayer == 2) { float n3 = vn(u * vec2(150., 60.), vec2(150., 60.), 4.), r = max(max(n1, n2), n3 * .92); O = vec4(clamp((r - .55) * 1.8 + .45, 0., 1.), clamp((b - .5) * 2. + .5, 0., 1.), a, r); }
  else O = vec4(clamp((a - .5) * 1.5 + .5, 0., 1.), clamp((n1 * .6 + n2 * .4 - .5) * 1.4 + .5, 0., 1.), clamp((b - .5) * 1.8 + .5, 0., 1.), c);
}`;
  const RELIEF = `#version 300 es
precision highp float; precision highp sampler2DArray; uniform sampler2DArray uMat; uniform int uLayer; out vec4 O;
void main() { ivec2 p = ivec2(gl_FragCoord.xy); vec2 g = vec2(texelFetch(uMat, ivec3((p.x + 1) & 511, p.y, uLayer), 0).a - texelFetch(uMat, ivec3((p.x - 1) & 511, p.y, uLayer), 0).a, texelFetch(uMat, ivec3(p.x, (p.y + 1) & 511, uLayer), 0).a - texelFetch(uMat, ivec3(p.x, (p.y - 1) & 511, uLayer), 0).a); O = vec4(clamp(g * .5 + .5, 0., 1.), 0., 1.); }`;
  const mini = (land) => (land ? LIB.replace('precision highp int;', 'precision highp int;\n#define LAND\n') : LIB + 'uniform mat3 uRay;\n') + MINI;
  return { VS, VS_LEAF, VS_DENTS: VS.replace('precision highp int;', 'precision highp int;\n#define DENTS'), VS_LAND, VS_FOLK, SKY, ROAD: GROUND('ROADS'), BLOCK: GROUND('BLOCKS'), WALL: TOWN('WALLS'), GLASS: TOWN('GLASSY'), TOWN: TOWN('COMMON'), RARE: TOWN('RARE'), LEAF, FX, FOLK, CAR: CAR(false), PANE: CAR(true), MINI: mini(false), MINI_LAND: mini(true), PLAIN, SIFT, QUAD, BAKE, RELIEF };
})();
