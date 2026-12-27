'use strict';
// Boshqaruv: klaviatura, sichqoncha, sensorli ekran va geympad bitta holatga yig'iladi.
const Input = (() => {
  const $ = (id) => document.getElementById(id), { min, max, abs, hypot, atan2, PI } = Math, clamp = (x, a, b) => max(a, min(b, x));
  const keys = new Set(), state = { gas: 0, brake: 0, steer: 0, hand: 0, free: 0, horn: false, back: false, lookX: 0, lookY: 0, looked: 1e9, kind: 'keys' }, fire = {}, on = (name, fn) => { (fire[name] || (fire[name] = [])).push(fn); }, send = (name, v) => { for (const f of fire[name] || []) f(v); };
  const MAP = { KeyW: 'up', ArrowUp: 'up', KeyS: 'down', ArrowDown: 'down', KeyA: 'left', ArrowLeft: 'left', KeyD: 'right', ArrowRight: 'right', Space: 'hand', KeyH: 'horn', KeyB: 'back' }, ONCE = { KeyC: 'camera', KeyL: 'lamps', KeyR: 'reset', KeyN: 'radio', Escape: 'menu', KeyP: 'menu', Enter: 'yes', Backspace: 'no', KeyQ: 'gearDown', KeyE: 'gearUp', KeyF: 'full', KeyM: 'mute', KeyY: 'signal' };
  let playing = false; const typing = (e) => e.target && /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName);
  addEventListener('keydown', (e) => {
    if (typing(e) || e.ctrlKey || e.metaKey || e.altKey) return; const inButton = e.target && e.target.tagName === 'BUTTON';
    if (MAP[e.code] && playing) { keys.add(MAP[e.code]); state.kind = 'keys'; e.preventDefault(); if (inButton) e.target.blur(); }
    if (ONCE[e.code] && !e.repeat && (playing || ONCE[e.code] === 'menu')) { if (e.code === 'Enter' && inButton) return; send(ONCE[e.code]); if (e.code !== 'Enter') e.preventDefault(); }
  });
  addEventListener('keyup', (e) => { if (MAP[e.code]) keys.delete(MAP[e.code]); }); addEventListener('blur', () => { keys.clear(); held.clear(); drawTouch(); });

  // atrofga qarash: sichqoncha yoki barmoq bilan bo'sh joydan surish
  const view = $('view'), drags = new Map(); view.addEventListener('pointerdown', (e) => { if (!playing) return; drags.set(e.pointerId, [e.clientX, e.clientY]); try { view.setPointerCapture(e.pointerId); } catch (x) { /* ko'rsatkich allaqachon qo'yib yuborilgan */ } send('touch', e.pointerType); });
  view.addEventListener('pointermove', (e) => { const d = drags.get(e.pointerId); if (!d) return; const k = 4.2 / max(420, min(innerWidth, 1400)); state.lookX = clamp(state.lookX + (e.clientX - d[0]) * k, -3.1, 3.1); state.lookY = clamp(state.lookY + (e.clientY - d[1]) * k * .8, -.34, .75); state.looked = 0; drags.set(e.pointerId, [e.clientX, e.clientY]); }); for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) view.addEventListener(n, (e) => drags.delete(e.pointerId));
  view.addEventListener('contextmenu', (e) => e.preventDefault());

  // telefon: rul aylantiriladi, pedallar bosiladi
  const helm = $('helm'), held = new Set(), PADS = { 't-gas': 'gas', 't-brake': 'brake', 't-hand': 'hand', 't-horn': 'horn' }; let turn = 0, grab = null;
  const angle = (e) => { const r = helm.getBoundingClientRect(); return [atan2(e.clientY - r.top - r.height / 2, e.clientX - r.left - r.width / 2), hypot(e.clientY - r.top - r.height / 2, e.clientX - r.left - r.width / 2)]; };
  const drawTouch = () => { helm.firstElementChild.style.transform = 'rotate(' + (turn * 180 / PI).toFixed(1) + 'deg)'; for (const id in PADS) $(id).classList.toggle('down', held.has(PADS[id])); };
  helm.addEventListener('pointerdown', (e) => { grab = { id: e.pointerId, a: angle(e)[0] }; try { helm.setPointerCapture(e.pointerId); } catch (x) { /* ko'rsatkich allaqachon qo'yib yuborilgan */ } state.kind = 'touch'; e.preventDefault(); });
  helm.addEventListener('pointermove', (e) => { if (!grab || grab.id !== e.pointerId) return; const [a, r] = angle(e); if (r < 14) return; let d = a - grab.a; d -= 2 * PI * Math.round(d / (2 * PI)); turn = clamp(turn + d, -2.1, 2.1); grab.a = a; drawTouch(); }); for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) helm.addEventListener(n, (e) => { if (grab && grab.id === e.pointerId) grab = null; });
  for (const id in PADS) { const b = $(id), up = () => { held.delete(PADS[id]); drawTouch(); }; b.addEventListener('pointerdown', (e) => { held.add(PADS[id]); state.kind = 'touch'; try { b.setPointerCapture(e.pointerId); } catch (x) { /* ko'rsatkich allaqachon qo'yib yuborilgan */ } drawTouch(); e.preventDefault(); }); for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(n, up); b.addEventListener('contextmenu', (e) => e.preventDefault()); }

  // geympad
  let was = []; const pad = () => { try { return [...(navigator.getGamepads ? navigator.getGamepads() : [])].find((p) => p && p.connected && p.axes.length >= 2) || null; } catch (e) { return null; } };
  const dead = (x) => (abs(x) < .12 ? 0 : (x - Math.sign(x) * .12) / .88), rumble = (strong, weak, ms) => { const p = pad(), a = p && p.vibrationActuator; if (a && a.playEffect && state.kind === 'pad') a.playEffect('dual-rumble', { duration: ms, strongMagnitude: min(1, strong), weakMagnitude: min(1, weak) }).catch(() => {}); };

  const step = (dt) => { // har kadrda: qaysi qurilma ishlatilsa, o'shaniki olinadi
    const p = pad(); state.looked += dt; if (p) {
      const b = p.buttons.map((q) => q.value), s = dead(p.axes[0]), any = b.some((v) => v > .2) || abs(s) > 0 || abs(dead(p.axes[2] || 0)) > 0; if (any) state.kind = 'pad'; if (playing || b[9] > .5) { const once = { 3: 'camera', 9: 'menu', 0: 'yes', 1: 'no', 4: 'gearDown', 5: 'gearUp', 12: 'lamps', 13: 'reset', 14: 'radio', 8: 'camera' }; for (const i in once) if (b[i] > .5 && !(was[i] > .5)) send(once[i]); } was = b;
      if (state.kind === 'pad') { const x = dead(p.axes[2] || 0), y = dead(p.axes[3] || 0); Object.assign(state, { gas: b[7] || 0, brake: b[6] || 0, steer: Math.sign(s) * abs(s) ** 1.6, hand: b[2] > .5 ? 1 : 0, horn: b[10] > .5, back: b[11] > .5, free: 1 }); if (x || y) { state.lookX = clamp(state.lookX + x * dt * 3, -3.1, 3.1); state.lookY = clamp(state.lookY + y * dt * 2, -.34, .75); state.looked = 0; } return; }
    }
    if (state.kind === 'touch') { if (!grab) { turn *= Math.exp(-dt * 7.5); if (abs(turn) < .002) turn = 0; drawTouch(); } const s = clamp(turn / 1.75, -1, 1); Object.assign(state, { gas: held.has('gas') ? 1 : 0, brake: held.has('brake') ? 1 : 0, hand: held.has('hand') ? 1 : 0, horn: held.has('horn'), steer: Math.sign(s) * abs(s) ** 1.25, free: 1, back: false }); return; }
    const k = (n) => (keys.has(n) ? 1 : 0); Object.assign(state, { gas: k('up'), brake: k('down'), steer: k('right') - k('left'), hand: k('hand'), horn: !!k('horn'), back: !!k('back'), free: 0 });
  };
  return { state, on, step, rumble, play: (v) => { playing = v; if (!v) { keys.clear(); held.clear(); turn = 0; drawTouch(); } }, coarse: () => matchMedia('(pointer: coarse)').matches };
})();
