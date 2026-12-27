'use strict';
// Mashinalar ro'yxati. Birinchisi asosiy. Yangi mashina qo'shish: modelini *.json ga aylantiring va shu yerga bitta yozuv qo'shing.
// wheel = [g'ildirak o'qi x, yon masofa] (model birligida), roof: tom balandligi farqi, paint: kuzov bo'yog'i ko'paytiruvchisi.
const Cars = (() => {
  const G = Physics.GENTRA, K = .942;
  // fizika Gentra asosida, har mashinaning og'irligi, g'ildirak bazasi va kuchi o'zgartirilgan
  const spec = (o) => {
    const s = Object.assign({}, G, o);
    s.inertia = G.inertia.map((v) => v * s.mass / G.mass);
    for (const k of ['spring', 'bump', 'rebound', 'bar', 'brake']) s[k] = G[k].map((v) => v * s.mass / G.mass);
    s.tyre = G.tyre * s.mass / G.mass; s.tyreDamp = G.tyreDamp * s.mass / G.mass; s.hand = G.hand * s.mass / G.mass; s.torque = G.torque.map(([r, t]) => [r, t * (o.boost || 1)]);
    return s;
  };
  // ko'rinish: asl model bilan Gentra o'rtasidagi farqdan joylashuvlar hisoblanadi
  const make = (id, name, info, roof, fx, radius, track, s, more) => Object.assign({
    id, name, info, file: id + '.json', radius, hubs: [fx / K, track / K], spec: s,
    sign: [-.30, roof / K + .02], eye: [-.115, 1.165 + (roof / K - 1.53), -.335], hood: [.70, 1.16 + (roof / K - 1.53) * .6, 0],
    helm: [.414, .829 + (roof / K - 1.53), -.344], head: [1.98, .66, .58], tail: [-2.12, .84, .64], hinge: [-.235, .80]
  }, more);
  // ko'rsatkichlar zavod ma'lumotlariga yaqinlashtirilgan (taxminiy). turbo: o'yin rejimi, real hayotda bunday emas
  const list = [
    make('byd', 'BYD Song Plus Champion', 'Elektr krossover', 1.687, 1.342, .362, .794,
      spec({ mass: 2000, front: 1.30, rear: 1.384, half: .794, radius: .362, cg: .56, drag: .50, grip: [1.02, .98], size: [2.35, .95, 1.66], ev: { power: 150000, force: 7200, top: 175 / 3.6, awd: false } }),
      { head: [2.3, .90, .68], tail: [-2.3, 1.12, .64], hinge: [-.45, .93], hp: 218, zero: 9.3, max: 175, turbo: { top: 400, to100: 5, after: 30, stop: 45 } }),
    make('u9', 'BYD Yangwang U9', 'Elektr superkar, 4x4', 1.358, 1.449, .363, .841,
      spec({ mass: 2475, front: 1.45, rear: 1.448, half: .84, radius: .363, cg: .46, drag: .42, grip: [1.5, 1.45], brake: [4300, 2500], size: [2.45, 1.0, 1.36], ev: { power: 900000, force: 31000, top: 309 / 3.6, awd: true } }),
      { head: [2.3, .66, .72], tail: [-2.36, .88, .64], hinge: [-.2, .98], hp: 1300, zero: 2.4, max: 309, turbo: { top: 500, to100: 2, after: 45, stop: 55 } }),
    make('gentra', 'Chevrolet Gentra (Lacetti)', '1.5 sedan, avtomat', 1.441, 1.30, .298, .725, Object.assign({}, G), { roof: 0, sign: [-.30, 1.588], eye: [-.115, 1.165, -.335], hood: [.70, 1.16, 0], helm: [.414, .829, -.344], hp: 107, zero: 12, max: 180 }),
    make('cobalt', 'Chevrolet Cobalt', '1.5 sedan, avtomat', 1.538, 1.355, .322, .736,
      spec({ mass: 1275, front: 1.19, rear: 1.52, half: .736, radius: .322, cg: .55, boost: 1.02, final: 4.35, size: [2.24, .87, 1.51] }),
      { head: [2.22, .72, .66], tail: [-2.28, 1.0, .70], hinge: [-.16, .91], eye: [-.115, 1.13, -.335], hp: 106, zero: 11.7, max: 170 }),
    make('malibu', 'Chevrolet Malibu 2', '2.0 turbo biznes sedan', 1.488, 1.431, .347, .808,
      spec({ mass: 1520, front: 1.26, rear: 1.602, half: .808, radius: .347, cg: .54, boost: 2.3, final: 3.5, grip: [1.02, .97], brake: [2000, 920], size: [2.46, .93, 1.47] }),
      { head: [2.5, .72, .72], tail: [-2.54, 1.02, .70], hinge: [-.12, .98], hp: 250, zero: 7, max: 230 })
  ];
  // ranglar: ekranda ko'rinadigan rang va shaderdagi ko'paytiruvchi
  const paints = [
    ['Oq', '#eeeae0', [1, 1, 1]], ['Qora', '#17181b', [.022, .024, .030]], ['Kumush', '#a9adb3', [.48, .52, .60]],
    ['Ko\'k', '#1f4f8f', [.04, .13, .46]], ['Qizil', '#a5141c', [.52, .012, .014]], ['Feruza', '#3f8b96', [.09, .36, .46]]
  ];
  const get = (id) => list.find((c) => c.id === id) || list[0];
  return { list, paints, get };
})();
