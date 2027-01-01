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
      { head: [2.3, .90, .68], tail: [-2.3, 1.12, .64], hinge: [-.45, .93], tags: [.50, .80], hp: 218, zero: 9.3, max: 175, turbo: { top: 400, to100: 5, after: 30, stop: 45 } }),
    make('u9', 'BYD Yangwang U9', 'Elektr superkar, 4x4', 1.358, 1.449, .363, .841,
      spec({ mass: 2475, front: 1.45, rear: 1.448, half: .84, radius: .363, cg: .46, drag: .42, grip: [1.5, 1.45], brake: [4300, 2500], size: [2.45, 1.0, 1.36], ev: { power: 900000, force: 31000, top: 309 / 3.6, awd: true } }),
      { head: [2.3, .66, .72], tail: [-2.36, .88, .64], hinge: [-.2, .98], hp: 1300, zero: 2.4, max: 309, turbo: { top: 500, to100: 2, after: 45, stop: 55 } }),
    make('gentra', 'Chevrolet Gentra (Lacetti)', '1.5 sedan, avtomat', 1.441, 1.30, .298, .725, Object.assign({}, G), { roof: 0, sign: [-.30, 1.588], eye: [-.115, 1.165, -.335], hood: [.70, 1.16, 0], helm: [.414, .829, -.344], hp: 107, zero: 12, max: 180 }),
    make('cobalt', 'Chevrolet Cobalt', '1.5 sedan, avtomat', 1.538, 1.355, .322, .736,
      spec({ mass: 1275, front: 1.19, rear: 1.52, half: .736, radius: .322, cg: .55, boost: 1.02, final: 4.35, size: [2.24, .87, 1.51] }),
      { head: [2.22, .72, .66], tail: [-2.28, 1.0, .70], hinge: [-.16, .91], eye: [-.115, 1.13, -.335], hp: 106, zero: 11.7, max: 170 }),
    make('malibu', 'Chevrolet Malibu 2', '2.0 turbo biznes sedan', 1.488, 1.431, .347, .808,
      spec({ mass: 1520, front: 1.26, rear: 1.602, half: .808, radius: .347, cg: .54, boost: 2.3, final: 3.5, grip: [1.02, .97], brake: [2000, 920], size: [2.46, .93, 1.47] }),
      { head: [2.5, .72, .72], tail: [-2.54, 1.02, .70], hinge: [-.12, .98], tags: [.468, .868], hp: 250, zero: 7, max: 230 }),
    make('zayro', 'ZAYRO EV Sport', "O'zimizning elektr sportkar, 4x4", 1.24, 1.35, .352, .835,
      spec({ mass: 1650, front: 1.33, rear: 1.37, half: .835, radius: .352, cg: .42, drag: .38, grip: [1.42, 1.40], brake: [3300, 1900], size: [2.28, 1.0, 1.24], ev: { power: 520000, force: 19000, top: 320 / 3.6, awd: true } }),
      { head: [2.2, .58, .70], tail: [-2.3, .76, .72], hinge: [-.2, .86], tags: [.375, .555], helm: [.36, .80, -.382], eye: [-.17, 1.085, -.382], hood: [.95, 1.0, 0], sign: [-.30, 1.335], hp: 707, zero: 2.9, max: 320, turbo: { top: 480, to100: 2.2, after: 42, stop: 55 } }),
    make('spark', 'Chevrolet Spark', 'LS, 1.0', 1.52, 1.104, 0.281, 0.645,
      spec({ mass: 930, front: 0.992, rear: 1.371, half: 0.645, radius: 0.281, cg: 0.54, boost: 0.72, final: 4.6, size: [1.748, 0.8, 1.52] }),
      { hubs: [1.1720, 0.6847, 1.3365], head: [1.79,0.73,0.55], tail: [-1.81,1.02,0.61], tags: [0.531,0.786], helm: [0.386,0.936,-0.401], eye: [-0.144, 1.266, -0.391], hp: 68, zero: 14.9, max: 152 }),
    make('matiz', 'Daewoo Matiz', 'Best, 0.8', 1.455, 1.098, 0.273, 0.639,
      spec({ mass: 800, front: 0.965, rear: 1.388, half: 0.639, radius: 0.273, cg: 0.54, boost: 0.62, final: 4.8, size: [1.748, 0.75, 1.46] }),
      { hubs: [1.1656, 0.6783, 1.3323], head: [1.71,0.75,0.56], tail: [-1.78,0.86,0.66], tags: [0.456,0.743], helm: [0.5,0.879,-0.367], eye: [-0.030, 1.209, -0.357], hp: 51, zero: 17, max: 144 }),
    make('nexia1', 'Daewoo Nexia 1', 'GLE, 1.5', 1.39, 1.33, 0.295, 0.758,
      spec({ mass: 1000, front: 1.055, rear: 1.458, half: 0.758, radius: 0.295, cg: 0.54, boost: 0.9, final: 4.2, size: [2.241, 0.83, 1.39] }),
      { hubs: [1.4119, 0.8047, 1.2558], head: [2.22,0.67,0.69], tail: [-2.24,0.85,0.75], tags: [0.467,0.446], helm: [0.502,0.864,-0.427], eye: [-0.028, 1.194, -0.417], hp: 75, zero: 12.5, max: 163 }),
    make('nexia2', 'Chevrolet Nexia 2', 'SOHC, 1.5', 1.383, 1.349, 0.284, 0.667,
      spec({ mass: 1040, front: 1.058, rear: 1.46, half: 0.667, radius: 0.284, cg: 0.54, boost: 0.93, final: 4.2, size: [2.258, 0.83, 1.39] }),
      { hubs: [1.4321, 0.7081, 1.2410], head: [2.28,0.57,0.62], tail: [-2.29,0.81,0.7], tags: [0.403,0.764], helm: [0.48,0.808,-0.36], eye: [-0.050, 1.138, -0.350], hp: 80, zero: 12.2, max: 170 }),
    make('nexia3', 'Chevrolet Nexia 3', 'LTZ, 1.5', 1.493, 1.39, 0.283, 0.736,
      spec({ mass: 1130, front: 1.087, rear: 1.5, half: 0.736, radius: 0.283, cg: 0.54, boost: 1, final: 4.3, size: [2.155, 0.855, 1.5] }),
      { hubs: [1.4756, 0.7813, 1.2707], head: [2.08,0.78,0.66], tail: [-2.13,0.94,0.64], tags: [0.552,0.828], helm: [0.605,0.993,-0.379], eye: [0.075, 1.323, -0.369], hp: 105, zero: 11.9, max: 174 }),
    make('lacetti', 'Chevrolet Lacetti', 'CDX, 1.8', 1.378, 1.379, 0.311, 0.744,
      spec({ mass: 1250, front: 1.118, rear: 1.482, half: 0.744, radius: 0.311, cg: 0.54, boost: 1.12, final: 4.2, size: [2.257, 0.863, 1.45] }),
      { hubs: [1.4639, 0.7898, 1.2962], head: [2.19,0.69,0.6], tail: [-2.24,0.94,0.73], tags: [0.446,0.775], helm: [0.552,0.844,-0.399], eye: [0.022, 1.174, -0.389], hp: 121, zero: 10.7, max: 194 }),
    make('onix', 'Chevrolet Onix', 'Premier, 1.2 Turbo', 1.476, 1.389, 0.315, 0.742,
      spec({ mass: 1120, front: 1.089, rear: 1.505, half: 0.742, radius: 0.315, cg: 0.54, boost: 1.18, final: 4.1, size: [2.237, 0.865, 1.48] }),
      { hubs: [1.4745, 0.7877, 1.2792], head: [2.2,0.79,0.73], tail: [-2.26,0.99,0.64], tags: [0.51,0.849], helm: [0.596,0.954,-0.39], eye: [0.066, 1.284, -0.380], hp: 132, zero: 9.9, max: 190 }),
    make('tracker', 'Chevrolet Tracker', 'RS, 1.2 Turbo', 1.58, 1.249, 0.318, 0.767,
      spec({ mass: 1270, front: 1.093, rear: 1.448, half: 0.767, radius: 0.318, cg: 0.6, boost: 1.2, final: 4.3, size: [2.135, 0.895, 1.62] }),
      { hubs: [1.3259, 0.8142, 1.3715], head: [2.09,0.91,0.82], tail: [-2.1,1.17,0.66], tags: [0.616,0.552], helm: [0.364,1.028,-0.413], eye: [-0.166, 1.358, -0.403], hp: 132, zero: 10.9, max: 185 }),
    make('orlando', 'Chevrolet Orlando', 'LTZ, 1.8', 1.562, 1.397, 0.344, 0.853,
      spec({ mass: 1530, front: 1.227, rear: 1.499, half: 0.853, radius: 0.344, cg: 0.6, boost: 1.15, final: 4.4, size: [2.342, 0.918, 1.63] }),
      { hubs: [1.4830, 0.9055, 1.4108], head: [2.34,0.81,0.82], tail: [-2.27,1.11,0.84], tags: [0.478,0.913], helm: [0.562,1.028,-0.467], eye: [0.032, 1.358, -0.457], hp: 141, zero: 11.6, max: 185 }),
    make('captiva', 'Chevrolet Captiva', 'LTZ, 2.4', 1.721, 1.402, 0.358, 0.776,
      spec({ mass: 1770, front: 1.252, rear: 1.47, half: 0.776, radius: 0.358, cg: 0.66, boost: 1.45, final: 4.4, size: [2.337, 0.925, 1.73] }),
      { hubs: [1.4883, 0.8238, 1.4013], head: [2.32,0.59,0.77], tail: [-2.36,1.17,0.77], tags: [0.478,1.04], helm: [0.746,1.114,-0.387], eye: [0.216, 1.444, -0.377], hp: 167, zero: 10.8, max: 186 }),
    make('equinox', 'Chevrolet Equinox', 'LT, 2.4', 1.709, 1.459, 0.384, 0.808,
      spec({ mass: 1710, front: 1.359, rear: 1.595, half: 0.808, radius: 0.384, cg: 0.66, boost: 1.5, final: 4.3, size: [2.385, 0.92, 1.72] }),
      { hubs: [1.5488, 0.8577, 1.5870], head: [2.32,0.96,0.76], tail: [-2.39,1.19,0.81], tags: [0.552,0.87], helm: [0.395,1.176,-0.439], eye: [-0.135, 1.506, -0.429], hp: 182, zero: 9.6, max: 190 }),
    make('traverse', 'Chevrolet Traverse', 'LT, 2025', 1.794, 1.561, 0.403, 0.844,
      spec({ mass: 2050, front: 1.463, rear: 1.584, half: 0.844, radius: 0.403, cg: 0.66, boost: 2.2, final: 4.1, size: [2.57, 0.985, 1.8] }),
      { hubs: [1.6571, 0.8960, 1.5775], head: [2.55,1.1,0.86], tail: [-2.67,1.26,0.79], tags: [0.594,1.083], eye: [0.05, 1.539, -.40], hp: 328, zero: 7, max: 210 }),
    make('tahoe', 'Chevrolet Tahoe', 'RST, 2021', 1.823, 1.628, 0.395, 0.831,
      spec({ mass: 2500, front: 1.445, rear: 1.504, half: 0.831, radius: 0.395, cg: 0.72, boost: 2.9, final: 4, size: [2.57, 1, 1.92] }),
      { hubs: [1.7282, 0.8822, 1.4023], head: [2.56,1.06,0.79], tail: [-2.57,1.23,0.91], tags: [0.637,1.115], helm: [0.7,1.307,-0.432], eye: [0.170, 1.637, -0.422], hp: 355, zero: 7.2, max: 200 }),
    make('damas', 'Chevrolet Damas', 'Van, 0.8', 1.92, 0.815, 0.282, 0.61,
      spec({ mass: 820, front: 0.879, rear: 0.991, half: 0.61, radius: 0.282, cg: 0.48, boost: 0.62, final: 5, size: [1.742, 0.7, 1.92] }),
      { hubs: [0.8652, 0.6476, 1.1200], head: [1.75,0.94,0.67], tail: [-1.86,0.94,0.67], tags: [0.552,0.791], helm: [1.121,1.186,-0.351], eye: [0.591, 1.516, -0.341], hp: 38, zero: 25, max: 115 })
  ];
  // faqat "Zayro" tarifida: ZAYRO EV modelining kuchliroq oltin nusxasi. Fayli umumiy (base)
  { const z = list.find((c) => c.id === 'zayro'); list.push(Object.assign({}, z, { id: 'gold', base: 'zayro', zayro: true, name: 'ZAYRO Gold', info: 'Faqat Zayro tarifida, 4x4', hp: 900, zero: 2.5, max: 340, spec: Object.assign({}, z.spec, { ev: Object.assign({}, z.spec.ev, { power: 660000, force: 23000, top: 340 / 3.6 }) }) })); }
  // ranglar: ekranda ko'rinadigan rang va shaderdagi ko'paytiruvchi
  const paints = [
    ['Oq', '#eeeae0', [1, 1, 1]], ['Qora', '#17181b', [.022, .024, .030]], ['Kumush', '#a9adb3', [.48, .52, .60]],
    ['Ko\'k', '#1f4f8f', [.04, .13, .46]], ['Qizil', '#a5141c', [.52, .012, .014]], ['Feruza', '#3f8b96', [.09, .36, .46]],
    ['Oltin', '#d9a521', [1.15, .66, .07], true], ['Binafsha', '#6d2bb8', [.20, .035, .62], true], ['Zumrad', '#0b8f5a', [.008, .34, .15], true] // oxirgi uchtasi faqat Zayro tarifida
  ];
  const get = (id) => list.find((c) => c.id === id) || list[0];
  return { list, paints, get, city: 5 }; // city: shahar oqimida yuradigan (boshida yuklanadigan) mashinalar soni, qolganlari tanlanganda yuklanadi
})();
