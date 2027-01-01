'use strict';
// Bosh sahifa: kirish oynasi, akkaunt, kunlik sovg'a, daraja, kartalar va garaj ko'rinishi.
const Home = (() => {
  const $ = (id) => document.getElementById(id), GIFT = 20000, PER_LEVEL = 5, today = () => { const d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); };
  let ready = false, thumbs = '', tab = 'in', sure = 0;
  const views = ['home', 'shop', 'modes'];
  const show = (name) => { // 'home' | 'shop' | 'modes'
    for (const v of views) $(v).hidden = v !== name && !(name === 'modes' && v === 'home'); Game.garageView = name === 'shop'; $('start').className = name; if (name === 'home') refresh(); if (name !== 'shop') { $('tuning').hidden = true; doors(false); }
  };
  const doors = (on) => { for (const k in Anim.manual) Anim.manual[k] = on ? 1 : 0; $('s-doors').setAttribute('aria-pressed', String(on)); $('s-doors').textContent = on ? 'Eshiklarni yopish' : 'Eshiklarni ochish'; };
  const level = () => 1 + Math.floor(Job.save.rides / PER_LEVEL), reward = (l) => 30000 * (l - 1);
  const toast = (text) => { const n = document.createElement('p'); n.className = 'toast'; n.textContent = text; document.body.appendChild(n); setTimeout(() => n.remove(), 2600); };
  const refresh = () => {
    if (!Auth.user) return; const shop = Extra.shop, l = level();
    if (l > shop.level) { let sum = 0; for (let i = shop.level + 1; i <= l; i++) sum += reward(i); shop.level = l; Job.save.money += sum; Job.keep(); Extra.keep(); toast(l + "-daraja! Sovg'a: " + Hud.sum(sum) + " so'm"); }
    $('h-money').textContent = Hud.sum(Job.save.money); $('h-stars').textContent = Job.save.rides ? (Job.save.stars / Job.save.rides).toFixed(1).replace('.', ',') : '—'; $('h-name').textContent = Auth.user;
    $('h-level').textContent = l; $('h-next').textContent = Hud.sum(reward(l + 1)); $('h-xp').textContent = (Job.save.rides % PER_LEVEL) + '/' + PER_LEVEL + ' safar'; $('h-ring').style.setProperty('--k', (Job.save.rides % PER_LEVEL) / PER_LEVEL); $('h-xp-fill').style.width = (Job.save.rides % PER_LEVEL) / PER_LEVEL * 100 + '%';
    const got = shop.gift === today(); $('h-gift').classList.toggle('got', got); $('h-gift-state').textContent = got ? 'ertaga yana keling' : 'bosib oling';
    $('h-weather-name').textContent = { off: 'Quyoshli', on: "Yomg'ir", auto: "O'zgaruvchan" }[Game.opt.rain];
    $('h-count').textContent = (window.Zayro && Zayro.faol ? Cars.list.length : shop.owned.length) + ' / ' + Cars.list.length + ' mashina'; const car = Cars.get(Game.opt.car); $('h-car').textContent = car.name; Extra.wallet(); pictures();
  };
  const pictures = () => { // kartalardagi rasmlar o'yinning o'zida chiziladi
    const key = Game.opt.car + Game.opt.paint + innerWidth + 'x' + innerHeight; if (!ready || thumbs === key) return; thumbs = key; const [tune, garage, drive] = [...document.querySelectorAll('#h-cards canvas')];
    Game.snap(tune, { car: Game.opt.car, place: [383, -6.5, 0], day: .5, gloss: .9, eye: [2.45, 6.2, 1.0], look: [0, .1, 0], fov: .56 });
    Game.snap(garage, { car: 'malibu', day: .52, gloss: .9, eye: [-.55, 10.5, 2.9], look: [0, -.55, 0], fov: .56, others: [['cobalt', -1.1, -3.7, Game.SHOW.yaw, 5], ['u9', .9, 3.7, Game.SHOW.yaw, 3], ['gentra', -2.6, 7.2, Game.SHOW.yaw, 1], ['byd', 2.6, -7.3, Game.SHOW.yaw, 2]] });
    Game.snap(drive, { car: Game.opt.car, place: [383, -6.5, 0], day: .5, gloss: .9, eye: [-2.75, 7.6, 1.1], look: [0, .25, -.25], fov: .62 });
  };
  // --- kirish ---
  const setTab = (t) => { tab = t; $('g-tab-in').setAttribute('aria-selected', String(t === 'in')); $('g-tab-new').setAttribute('aria-selected', String(t === 'new')); $('g-again-row').hidden = t !== 'new'; $('g-submit').textContent = t === 'in' ? 'Kirish' : 'Akkaunt ochish'; $('g-pass').autocomplete = t === 'in' ? 'current-password' : 'new-password'; $('g-error').textContent = ''; };
  const form = (t) => { $('g-form').hidden = !t; $('g-start').hidden = !!t; $('gate').classList.toggle('open', !!t); if (t) setTab(t); };
  const gate = () => { setTab('in'); $('g-login').value = $('g-pass').value = $('g-again').value = ''; $('gate').hidden = false; $('start').hidden = true; form(null);
    $('g-kochir').hidden = location.hostname !== 'zayro.crystalai.uz' || Auth.names().length > 0; const names = Auth.names().slice(0, 3); $('g-known').replaceChildren(...names.map((n) => { const b = document.createElement('button'), i = document.createElement('i'), t = document.createElement('span'); b.type = 'button'; i.textContent = n[0].toUpperCase(); t.textContent = n; b.append(i, t); b.addEventListener('click', () => { form('in'); $('g-login').value = n; $('g-pass').focus(); }); return b; })); $('g-known').hidden = !names.length; };
  let who = null; const enter = () => { // akkaunt ma'lumotlari yuklanadi
    if (who && who !== Auth.user) { location.reload(); return; } who = Auth.user; // boshqa akkaunt: hamma narsa toza holatdan boshlanadi
    Job.load(); Extra.load(); Game.loadOpt(); if (window.Zayro) Zayro.load(); if (!Extra.owns(Game.opt.car)) Game.opt.car = 'byd'; Game.apply(); Game.pick(); $('gate').hidden = true; $('start').hidden = false; thumbs = ''; show('home'); if (Extra.shop.back) { toast('Eski uylar yangilandi: ' + Hud.sum(Extra.shop.back) + " so'm qaytarildi"); Extra.shop.back = 0; Extra.keep(); }
  };
  $('g-enter').addEventListener('click', () => { form('in'); $('g-login').focus(); }); $('g-new').addEventListener('click', () => { form('new'); $('g-login').focus(); }); $('g-back').addEventListener('click', () => { document.activeElement.blur(); form(null); });
  $('g-tab-in').addEventListener('click', () => setTab('in')); $('g-tab-new').addEventListener('click', () => setTab('new'));
  const submit = () => { if ($('g-submit').disabled) return; const name = $('g-login').value, pass = $('g-pass').value; $('g-submit').disabled = true; $('g-error').textContent = 'Tekshirilmoqda…';
    setTimeout(async () => { const isNew = tab === 'new'; let err = null; try { if (isNew && window.Akk) { err = Akk.shakl(name, pass, $('g-again').value) || await Akk.band(name, pass); } if (!err) err = isNew ? Auth.register(name, pass, $('g-again').value) : Auth.login(name, pass); if (err && !isNew && window.Akk && !Auth.has(Auth.clean(name))) { $('g-error').textContent = 'Serverdan qidirilmoqda…'; err = await Akk.kir(name, pass); } } catch (e) { err = 'Xato chiqdi, qayta urining'; } $('g-submit').disabled = false; $('g-error').textContent = err || ''; if (err) return; $('g-pass').value = $('g-again').value = ''; document.activeElement.blur(); Sound.play('yes'); enter(); if (window.Akk) Akk.ulash(name, pass); }, 30); };
  // sahifa ichiga joylanganda forma yuborish taqiqlanishi mumkin, shuning uchun tugma va Enter alohida ushlanadi
  $('g-submit').addEventListener('click', submit); $('g-form').addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target.tagName === 'INPUT') { e.preventDefault(); submit(); } }); $('g-form').addEventListener('submit', (e) => e.preventDefault());
  $('g-eye').addEventListener('click', () => { const on = $('g-pass').type === 'password'; $('g-pass').type = $('g-again').type = on ? 'text' : 'password'; $('g-eye').setAttribute('aria-pressed', String(on)); $('g-eye').setAttribute('aria-label', on ? 'Parolni yashirish' : "Parolni ko'rsatish"); });
  // --- yuklanish oynasi: foiz va maslahatlar ---
  const TIPS = ['Tez yursangiz zaryad tezroq tugaydi.', "Zaryadkada 1% narxi 1 000 so'm.", 'Bodring turgan joyda 70 km/soatdan oshirmang.', 'Silliq haydasangiz, choychaqa ko\'payadi.', "Har kuni kirib, 20 000 so'm sovg'a oling.", 'Yomg\'irda tormoz yo\'li uzayadi.'];
  let tip = Math.floor(Math.random() * TIPS.length), ticks = 0;
  const loading = () => { const box = $('load'); if (box.hidden) { clearInterval(timer); return; } const p = $('load-bar').style.getPropertyValue('--p'); $('load-pct').textContent = p; box.querySelector('.l-road').style.setProperty('--p', p || '0%'); if (ticks++ % 14 === 0) $('load-tip').textContent = TIPS[tip++ % TIPS.length]; };
  const timer = setInterval(loading, 200); loading();
  // --- bosh sahifa tugmalari ---
  $('h-gift').addEventListener('click', () => { if (Extra.shop.gift === today()) { toast("Bugungi sovg'a olingan"); return; } Extra.shop.gift = today(); Job.save.money += GIFT; Job.keep(); Extra.keep(); toast('+' + Hud.sum(GIFT) + " so'm"); refresh(); });
  $('h-weather').addEventListener('click', () => { Game.opt.rain = { off: 'on', on: 'auto', auto: 'off' }[Game.opt.rain]; Game.apply(); Game.keep(); refresh(); });
  $('c-tune').addEventListener('click', () => { show('shop'); $('tuning').hidden = !Extra.owns(Game.opt.car); }); $('c-garage').addEventListener('click', () => show('shop')); $('c-drive').addEventListener('click', () => { if (!ready) return; if (!Extra.owns(Game.opt.car)) show('shop'); else show('modes'); });
  $('s-back').addEventListener('click', () => { if (!Extra.owns(Game.opt.car)) { Game.opt.car = 'byd'; Game.pick(); } show('home'); }); $('s-drive').addEventListener('click', () => show('modes')); $('md-close').addEventListener('click', () => show('home')); $('s-doors').addEventListener('click', () => doors($('s-doors').getAttribute('aria-pressed') !== 'true'));
  for (const id of ['go-work', 'go-free', 'go-birga', 'go-global', 'go-road', 'go-race']) $(id).addEventListener('click', () => { doors(false); if (Input.coarse() && !document.fullscreenElement && document.documentElement.requestFullscreen) try { const p = document.documentElement.requestFullscreen({ navigationUI: 'hide' }); if (p) p.catch(() => {}); } catch (e) { /* ruxsat yo'q */ } }, true); // telefonda brauzer satri ekranni egallamasin
  const settings = (on) => { $('menu').hidden = !on; $('menu').classList.toggle('set', on); $('m-title').textContent = on ? 'Sozlamalar' : 'Tanaffus'; if (!on) refresh(); };
  $('h-set').addEventListener('click', () => settings(true)); $('m-close').addEventListener('click', () => settings(false));
  // --- akkaunt oynasi ---
  $('h-user').addEventListener('click', () => { sure = 0; $('a-name').textContent = Auth.user; $('a-role').textContent = Auth.admin ? 'Administrator: hamma mashina ochiq' : "O'yinchi"; $('a-money').textContent = Hud.sum(Job.save.money) + " so'm"; $('a-rides').textContent = Job.save.rides; $('a-cars').textContent = (window.Zayro && Zayro.faol ? Cars.list.length : Extra.shop.owned.length) + '/' + Cars.list.length; $('a-del').hidden = Auth.admin; $('a-del').textContent = "Akkauntni o'chirish"; $('account').hidden = false; if (window.Akk) Akk.panel(); });
  $('a-close').addEventListener('click', () => { $('account').hidden = true; });
  $('a-out').addEventListener('click', async () => { $('account').hidden = true; if (window.Akk) await Akk.chiqish(); Auth.logout(); gate(); });
  $('a-del').addEventListener('click', async () => { if (!sure++) { $('a-del').textContent = Zayro.faol ? "Zayro tarifi ham o'chadi! Yana bosing" : "Serverdan ham o'chadi. Yana bosing"; return; } $('a-del').disabled = true; const xato = window.Akk ? await Akk.ochir() : ''; $('a-del').disabled = false; if (xato) { $('a-del').textContent = xato; sure = 0; return; } $('account').hidden = true; Auth.remove(); gate(); });
  let resized = 0; addEventListener('resize', () => { clearTimeout(resized); resized = setTimeout(() => { if (!$('home').hidden && !$('start').hidden) refresh(); }, 350); });
  // o'yin yuklanmaguncha kirish oynasi ko'rsatilmaydi
  const redraw = () => { thumbs = ''; if (!$('home').hidden && !$('start').hidden) refresh(); };
  return { show, refresh, redraw, ready: () => { ready = true; if (Auth.user) enter(); else gate(); } };
})();
window.Home = Home;

// Avto-yangilanish (faqat internetdagi nusxada): yangi versiya fonda yuklanadi, o'yin o'ynalmayotgan paytda sahifa yangilanadi.
if (location.protocol === 'https:' && 'serviceWorker' in navigator && !window.claude) {
  const had = !!navigator.serviceWorker.controller; let waiting = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (!had || waiting) return; waiting = true; if (window.Game && Game.phase === 'play') Hud.note("Yangi versiya tayyor: garajga chiqsangiz, o'zi yangilanadi", false, 6); const t = setInterval(() => { if (window.Game && Game.phase === 'ready' && document.activeElement.tagName !== 'INPUT') { clearInterval(t); location.reload(); } }, 1000); });
  navigator.serviceWorker.register('sw.js').then((r) => { document.addEventListener('visibilitychange', () => { if (!document.hidden) r.update().catch(() => {}); }); }).catch(() => {});
}
