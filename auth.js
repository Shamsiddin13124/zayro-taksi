'use strict';
// Akkauntlar: shu qurilmada saqlanadi, serverdagi nusxasini akk.js yuritadi. Parol ochiq holda emas, tuzlangan xesh ko'rinishida turadi.
const Auth = (() => {
  const K = [], H0 = []; for (let n = 2, i = 0; i < 64; n++) { let prime = true; for (let d = 2; d * d <= n; d++) if (n % d === 0) { prime = false; break; } if (!prime) continue; if (i < 8) H0.push((Math.sqrt(n) % 1) * 4294967296 >>> 0); K.push((Math.cbrt(n) % 1) * 4294967296 >>> 0); i++; }
  const rot = (x, n) => (x >>> n) | (x << (32 - n));
  const sha256 = (text) => {
    const data = new TextEncoder().encode(text), len = ((data.length + 9 + 63) >> 6) << 6, m = new DataView(new ArrayBuffer(len)); data.forEach((v, i) => m.setUint8(i, v)); m.setUint8(data.length, 128); m.setUint32(len - 4, data.length * 8); const H = H0.slice(), w = new Uint32Array(64);
    for (let o = 0; o < len; o += 64) {
      for (let i = 0; i < 64; i++) w[i] = i < 16 ? m.getUint32(o + i * 4) : (w[i - 16] + (rot(w[i - 15], 7) ^ rot(w[i - 15], 18) ^ (w[i - 15] >>> 3)) + w[i - 7] + (rot(w[i - 2], 17) ^ rot(w[i - 2], 19) ^ (w[i - 2] >>> 10))) >>> 0;
      let [a, b, c, d, e, f, g, h] = H;
      for (let i = 0; i < 64; i++) { const t1 = (h + (rot(e, 6) ^ rot(e, 11) ^ rot(e, 25)) + ((e & f) ^ (~e & g)) + K[i] + w[i]) >>> 0, t2 = ((rot(a, 2) ^ rot(a, 13) ^ rot(a, 22)) + ((a & b) ^ (a & c) ^ (b & c))) >>> 0; h = g; g = f; f = e; e = (d + t1) >>> 0; d = c; c = b; b = a; a = (t1 + t2) >>> 0; }
      [a, b, c, d, e, f, g, h].forEach((v, i) => { H[i] = (H[i] + v) >>> 0; });
    }
    return H.map((v) => v.toString(16).padStart(8, '0')).join('');
  };
  const hash = (pass, salt) => { let h = salt + ':' + pass; for (let i = 0; i < 1200; i++) h = sha256(h + salt); return h; };
  const DB = 'zayro-akkauntlar', DATA = ['zayro-taksi', 'zayro-garaj', 'zayro-taksi-sozlama', 'zayro-kalit', 'zayro-tarif'], ADMIN = { name: 'devcore', salt: 'zayro-adm-7q2', hash: 'cc9797c7795aeb0af13afb246e0b61cbb6d57b3eef4e9860790682f5d33092f5' };
  const db = { users: {}, current: null }; try { Object.assign(db, JSON.parse(localStorage.getItem(DB) || '{}')); } catch (e) { /* xotira yopiq */ }
  const keep = () => { try { localStorage.setItem(DB, JSON.stringify(db)); return true; } catch (e) { return false; } };
  const clean = (s) => String(s || '').trim().toLowerCase(), has = (n) => Object.prototype.hasOwnProperty.call(db.users, n);
  if (db.current && db.current !== ADMIN.name && !has(db.current)) db.current = null;
  const register = (login, pass, again) => {
    const n = clean(login); if (!/^[a-z0-9_]{3,16}$/.test(n)) return "Login 3–16 ta lotin harfi, raqam yoki _ bo'lsin"; if (n === ADMIN.name || has(n)) return 'Bunday login band'; if (String(pass).length < 4) return "Parol kamida 4 ta belgi bo'lsin"; if (again !== undefined && pass !== again) return 'Parollar bir xil emas';
    const salt = Array.from({ length: 12 }, () => Math.floor(Math.random() * 36).toString(36)).join(''), first = !Object.keys(db.users).length; db.users[n] = { salt, hash: hash(pass, salt), made: Date.now() }; db.current = n;
    if (first) try { for (const k of DATA) { const v = localStorage.getItem(k); if (v !== null) { localStorage.setItem(k + ':' + n, v); localStorage.removeItem(k); } } } catch (e) { /* eski yutuqlar birinchi akkauntga o'tadi */ }
    keep(); return null;
  };
  const login = (name, pass) => { const n = clean(name), u = n === ADMIN.name ? ADMIN : has(n) ? db.users[n] : null; if (!u || hash(pass, u.salt) !== u.hash) return "Login yoki parol noto'g'ri"; db.current = n; if (u !== ADMIN) u.seen = Date.now(); keep(); return null; };
  // serverdan kelgan akkaunt shu telefonga yoziladi
  const put = (name, pass, data) => { const n = clean(name); if (n === ADMIN.name || !/^[a-z0-9_]{3,16}$/.test(n)) return false; const salt = Array.from({ length: 12 }, () => Math.floor(Math.random() * 36).toString(36)).join(''); db.users[n] = { salt, hash: hash(pass, salt), made: Date.now(), seen: Date.now() }; db.current = n; try { for (const k of SYNC) if (typeof data[k] === 'string') localStorage.setItem(k + ':' + n, data[k]); } catch (e) { return false; } return keep(); };
  const SYNC = ['zayro-taksi', 'zayro-garaj', 'zayro-taksi-sozlama', 'zayro-kalit'], srv = (name, pass) => hash(pass, 'zayro-srv:' + clean(name)); // srv: serverga parol o'rniga ketadigan xesh
  const pack = () => { const o = {}; if (!db.current) return '{}'; for (const k of SYNC) try { const v = localStorage.getItem(k + ':' + db.current); if (v !== null) o[k] = v; } catch (e) { /* xotira yopiq */ } return JSON.stringify(o); }, unpack = (o) => { try { for (const k of SYNC) if (typeof o[k] === 'string') localStorage.setItem(k + ':' + db.current, o[k]); return true; } catch (e) { return false; } };
  const logout = () => { db.current = null; keep(); };
  const remove = () => { const n = db.current; if (!n || n === ADMIN.name) return; delete db.users[n]; try { for (const k of DATA) localStorage.removeItem(k + ':' + n); } catch (e) { /* xotira yopiq */ } logout(); };
  return { put, srv, pack, unpack, keep, clean, has, get me() { return db.current && db.users[db.current] || null; }, names: () => Object.keys(db.users).sort((x, y) => (db.users[y].seen || db.users[y].made || 0) - (db.users[x].seen || db.users[x].made || 0)), register, login, logout, remove, sha256, key: (base) => (db.current ? base + ':' + db.current : base), get user() { return db.current; }, get admin() { return db.current === ADMIN.name; } };
})();
