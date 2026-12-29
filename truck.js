'use strict';
// Evakuator (avtovoz, DAF LF turidagi): kabina va rama, suriladigan va egiladigan platforma, g'ildirak, yozuvlar. Oldi +x, hammasi kodda chizilgan.
const Truck = (() => {
  const { PI, sin, cos, sheet, face, box, rod, part, mul, place, turn } = T3;
  const WH = [.80, .81, .82], BL = [.02, .09, .34], DK = [.035, .036, .04], MT = [.30, .31, .33], LT = [.50, .52, .54], RB = [.022, .022, .025], RD = [.60, .03, .02], YL = [.85, .50, .03];
  const DECK = 1.06, PIVOT = -4.7, LONG = 6.1, SLIDE = 3.5, TILT = Math.asin(DECK / SLIDE), WHEELS = [[2.55, .98], [-3.15, .92]], RAD = .46;
  const cab = part(() => {
    const P = [[1.62, .62], [3.46, .50], [3.56, .80], [3.56, 1.38], [3.50, 1.58], [3.24, 2.48], [3.02, 2.66], [1.80, 2.74], [1.62, 2.60]], H = 1.10;
    for (let i = 1; i < P.length; i++) { const [a, b] = P[i - 1], [c, d] = P[i], l = Math.hypot(c - a, d - b), n = [(d - b) / l, -(c - a) / l, 0]; face([[a, b, -H], [a, b, H], [c, d, H], [c, d, -H]], n, 0, WH); } face([[1.62, 2.6, -H], [1.62, 2.6, H], [1.62, .62, H], [1.62, .62, -H]], [-1, 0, 0], 0, WH);
    for (const s of [-1, 1]) { const z = s * H, q = (a, k = 0, col = WH, o = 0) => face(s > 0 ? a.map(([x, y]) => [x, y, z + o]) : a.slice().reverse().map(([x, y]) => [x, y, z - o]), [0, 0, s], k, col);
      q([[1.62, .62], [3.46, .50], [3.56, .80], [1.62, .80]]); q([[1.62, .80], [3.56, .80], [3.56, 1.38], [1.62, 1.38]]); q([[1.62, 1.38], [3.56, 1.38], [3.50, 1.58], [1.62, 1.58]]); q([[1.62, 1.58], [3.50, 1.58], [3.24, 2.48], [1.62, 2.48]]); q([[1.62, 2.48], [3.24, 2.48], [3.02, 2.66], [1.62, 2.66]]);
      q([[2.12, 1.62], [3.38, 1.62], [3.16, 2.38], [2.12, 2.38]], 47, [1, 1, 1], .012); q([[1.62, 1.22], [3.56, 1.22], [3.56, 1.38], [1.62, 1.38]], 0, BL, .008); // yon oyna va ko'k chiziq
      sheet(18, 1, (u, v) => { const a = u * PI, r = .50 + v * .09; return [2.55 + r * cos(a), RAD + r * sin(a), z + s * .015]; }, 0, DK); sheet(18, 1, (u, v) => { const a = u * PI; return [2.55 + .5 * v * cos(a), RAD + .5 * v * sin(a), z + s * .012]; }, 0, RB); // g'ildirak kamarasi
      box([2.12, 1.46, z + s * .03], [.10, .02, .02], 0, DK); box([2.0, .50, s * .98], [.22, .04, .14], 0, DK); // tutqich, zina
      rod([3.36, 2.3, s * 1.1], [3.52, 2.25, s * 1.36], .02, .02, 0, DK, 5); box([3.52, 2.0, s * 1.36], [.05, .27, .11], 0, DK); // ko'zgu
      box([3.555, .92, s * .82], [.03, .13, .20], 0, [.95, .95, .92]); box([3.56, .73, s * .84], [.03, .05, .18], 0, YL); // chiroqlar
      box([-4.55, .72, s * .92], [.05, .10, .18], 0, RD); box([-1.0, .56, s * .92], [.75, .20, .16], 0, MT); box([.55, .56, s * .90], [.42, .22, .18], 0, DK); // orqa chiroq, bak, quti
      for (const x of [-3.15]) sheet(12, 1, (u, v) => { const a = .15 * PI + u * .7 * PI, r = .50; return [x + r * cos(a), RAD + r * sin(a), s * (.70 + v * .44)]; }, 0, DK); }
    face([[3.515, 1.56, -1.0], [3.515, 1.56, 1.0], [3.262, 2.44, .94], [3.262, 2.44, -.94]], [.96, .28, 0], 47, [1, 1, 1]); box([3.565, 1.14, 0], [.02, .17, .74], 0, DK); for (const y of [1.04, 1.14, 1.24]) box([3.585, y, 0], [.012, .015, .70], 0, LT); box([3.54, .60, 0], [.07, .13, 1.08], 0, DK); // old oyna, panjara, bamper
    box([2.35, 2.79, 0], [.13, .05, .78], 0, DK); for (const s of [-1, 1]) box([2.35, 2.87, s * .52], [.10, .06, .24], 0, YL); // sariq mayoqlar
    for (const s of [-.42, .42]) box([-1.55, .74, s], [3.15, .10, .06], 0, DK); for (const x of [-4.5, -2.4, -.4, 1.2]) box([x, .74, 0], [.06, .08, .44], 0, DK); box([-4.66, .58, 0], [.04, .09, 1.05], 0, RD); for (const [x] of WHEELS) rod([x, RAD, -.8], [x, RAD, .8], .07, .07, 0, DK, 8);
    rod([1.0, .85, 0], [-1.2, .85, 0], .07, .07, 0, LT, 8);
  });
  const bed = part(() => { // boshi (0,0): old chetining usti; -x tomonga cho'ziladi
    box([-LONG / 2, -.06, 0], [LONG / 2, .06, 1.20], 0, MT); for (const s of [-1, 1]) { box([-LONG / 2, .012, s * .74], [LONG / 2 - .1, .012, .27], 0, LT); for (let i = 0; i < 20; i++) box([-.35 - i * .285, .028, s * .74], [.018, .008, .26], 0, DK); box([-LONG / 2, -.07, s * 1.23], [LONG / 2, .15, .03], 0, BL); box([-LONG + .5, -.07, s * 1.265], [.45, .10, .008], 0, RD); box([-.5, -.07, s * 1.265], [.4, .10, .008], 0, YL); }
    box([-.05, .34, 0], [.05, .05, 1.18], 0, WH); for (const z of [-1.12, -.4, .4, 1.12]) box([-.05, .15, z], [.04, .2, .04], 0, WH); rod([-.32, .15, -.24], [-.32, .15, .24], .11, .11, 0, DK, 10); box([-.32, .10, 0], [.16, .10, .32], 0, RD); // old to'siq va lebyodka
    face([[-LONG, 0, -1.2], [-LONG, 0, 1.2], [-LONG - .28, -.10, 1.2], [-LONG - .28, -.10, -1.2]], [-.3, .95, 0], 0, DK);
  });
  const wheel = part(() => { const disc = (r0, r1, z, col, s) => sheet(20, 1, (u, v) => { const a = u * 2 * PI * s, r = r0 + (r1 - r0) * v; return [r * cos(a), r * sin(a), z]; }, 0, col); rod([0, 0, -.15], [0, 0, .15], RAD, RAD, 0, RB, 20); for (const s of [-1, 1]) { disc(0, .27, s * .13, LT, s); disc(.27, RAD, s * .151, RB, s); for (let i = 0; i < 8; i++) { const a = i / 8 * 2 * PI; box([.19 * cos(a), .19 * sin(a), s * .14], [.022, .022, .015], 0, DK); } } });
  const text = part(() => Landmarks.letters('EVAKUATOR', -.09, .01, .19, [.95, .95, .95])), badge = part(() => Landmarks.letters('ZAYRO', 0, .01, .17, [.75, .77, .80]));
  text.rare = badge.rare = true; Object.assign(Shapes, { truckCab: cab, truckBed: bed, truckWheel: wheel, truckText: text, truckBadge: badge });
  // yuk platformasi holati: d surilgan masofa, a qiyalik
  const bedAt = (m, d, a) => mul(mul(mul(m, place(PIVOT, DECK, 0)), T3.rotZ(a)), place(LONG - d, 0, 0));
  // platforma orqa chetidan s masofadagi nuqta (mashina g'ildiragi turadigan joy), manfiy s: yerda
  const rest = (s, d, a) => (s < 0 ? [PIVOT - d * cos(a) + s, DECK - d * sin(a)] : [PIVOT - (d - s) * cos(a), DECK - (d - s) * sin(a)]);
  const draw = (out, m, d, a, spin, T) => {
    const add = (shape, k, cast = true) => out.push({ shape, m: k, cast }), b = bedAt(m, d, a); add(cab, m); add(bed, b); for (const [x, z] of WHEELS) for (const s of [-1, 1]) add(wheel, mul(mul(m, place(x, RAD, s * z)), T3.rotZ(-spin)));
    add(text, mul(b, place(-LONG / 2, -.07, 1.262)), false); add(text, mul(b, turn(-LONG / 2, -.07, -1.262, PI)), false); add(badge, mul(m, turn(3.6, .55, 0, PI / 2)), false);
    for (const s of [-1, 1]) if (Math.floor(T * 5) % 2 === (s > 0 ? 1 : 0)) { const q = mul(m, place(2.35, 2.95, s * .52)); out.push({ shape: Shapes.truckBadge, m: mul(q, place(0, -40, 0)), glow: [q[12], q[13], q[14]], col: [1, .55, .05] }); }
    return b;
  };
  return { DECK, PIVOT, LONG, SLIDE, TILT, RAD, rest, draw };
})();
