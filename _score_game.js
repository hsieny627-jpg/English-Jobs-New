/* _score_game.js — quiz.html（⚡ 圖鑑挑戰）和 heroes.html（📝 閱讀測驗）記進老師的成績系統（2026-12-17）
 * 跟 jobdex.html、story.html 同一張 Google 成績表（score-url.js）、同一個登入（localStorage score_…，5 碼：班級＋座號）。只寫 ES5。
 *   SCGM.id()                    ➜ 現在登入的 5 碼（沒有 ＝ null；3 分鐘沒動自動登出，跟 _score_cards.js 一樣）
 *   SCGM.login(cb)               ➜ 打開登入（打完 5 碼呼叫 cb）
 *   SCGM.mount(el)               ➜ 在 el 裡面放〔🔑 登入 記 成績〕／〔✅ 40201 👋 登出〕
 *   SCGM.send({set,name,m,qs,raw,sec}) ➜ 送一筆（set 不用寫年級：'gm_job-qz1' ➜ g4gm_job-qz1）；沒登入 ＝ 不送，回傳 false
 *     每題 ＝ [答對 1/0, 選了第幾個（0 ＝ 正解，-1 ＝ 時間到）, 用了幾秒, 秒按 1/0, 剩下秒數 ÷ 總秒數, 題庫裡第幾題]（跟主網站 score/_calc.js 的 clean 一樣）
 *   SCGM.pts(n)                  ➜ 這台平板的「⚡ 個人積分」加 n，回傳總分（速度分只是遊戲積分，不影響正確率）
 *   SCGM.lockOf('gm_job-qz1')    ➜ 老師的任務（2026-12-18）：null ＝ 可以玩；{k:'off'|'soon'|'end',txt:'…'} ＝ 🔒（規則 tkLock 抄自主網站 score/_calc.js，那邊改了這裡也要改）；沒登入、讀不到 ＝ 不鎖
 *   SCGM.onTask(fn)              ➜ 任務讀到了、登入、登出的時候呼叫 fn（重畫 🔒）
 * 量測：window.__SCORE_TEST_OFF ＝ 關掉；量測一律擋掉 Google，絕對不送到真的成績表。 */
var SCGM = (function () {
  var URL = String(window.SCORE_URL || '').trim(), ON = !!URL && !window.__SCORE_TEST_OFF, CLS = { 3: ['304', '307', '311'], 4: ['402', '406', '409', '410', '400'] }, IDLE = 180000;
  function g(k) { try { return JSON.parse(localStorage.getItem('score_' + k) || 'null') } catch (e) { return null } }
  function p(k, v) { try { localStorage.setItem('score_' + k, JSON.stringify(v)) } catch (e) { } }
  function id() { var x = g('last'), a = g('act'); if (!x) return null; if (a && Date.now() - a >= IDLE) { ['id_g3', 'id_g4', 'last'].forEach(function (k) { p(k, null) }); return null } return String(x) }
  function act() { if (g('last')) p('act', Date.now()) }
  function chk(s) { s = String(s).replace(/\D/g, ''); if (s.length !== 5) return { err: '要打 5 個數字' }; var c = s.slice(0, 3), n = +s.slice(3), gr = c.charAt(0) === '3' ? 3 : c.charAt(0) === '4' ? 4 : 0;
    if (!gr || CLS[gr].indexOf(c) < 0) return { err: '🏫 沒有 ' + c + ' 班（304、307、311、402、406、409、410、400）' }; if (n < 1 || n > 30) return { err: '🪑 座號要 01～30' }; return { id: s, g: gr } }
  function fetchJ(body) { return fetch(URL, { method: 'POST', body: JSON.stringify(body) }).then(function (r) { return r.json() }) }
  var BUSY = false;
  function flush() { if (!ON || BUSY) return; var Q = g('q') || []; if (!Q.length) return; BUSY = true; var r = Q[0];
    fetchJ({ a: 'rec', r: r }).then(function (j) { BUSY = false; if (j && (j.saved || j.err === 'bad')) { p('q', (g('q') || []).filter(function (x) { return x.u !== r.u })); flush() } }, function () { BUSY = false }) }
  function send(o) { var me = id(); if (!ON || !me || !o.qs || !o.qs.length) return false; var dev = g('dev'); if (!dev) { dev = Math.random().toString(36).slice(2, 8); p('dev', dev) }
    var Q = g('q') || []; Q.push({ id: me, set: 'g' + me.charAt(0) + o.set, name: o.name, m: o.m || 'g', qs: o.qs, raw: Math.round(o.raw || 0), fix: 0, mp: 0, mw: 0, sec: Math.round(o.sec || 0), src: 'school', dev: String(dev), u: me + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), t: Date.now() });
    p('q', Q.slice(-200)); flush(); return true }
  function pts(n) { var k = 'jobpts', v = 0; try { v = +localStorage.getItem(k) || 0 } catch (e) { } v += Math.round(n || 0); try { localStorage.setItem(k, String(v)) } catch (e) { } return v }
  /* 📌 老師的任務（2026-12-18 第一百二十八次）：跟 jobdex.html、story.html 同一套。登入以後問 a=tasks（這一班的任務、時間用伺服器的）；打開時、之後每 2 分鐘再問；
     讀不到 ＝ 用這台平板上一次拿到的；從來沒拿到 ＝ 不鎖。這一班沒有正在進行的任務 ＝ 全部開放；有任務正在進行 ＝ 只開任務裡的。 */
  var TK = null, TKCB = [];
  function tkLock(T, key, now) { var act = [], mine = [], i, t; for (i = 0; i < (T || []).length; i++) { t = T[i]; var on = t.from <= now && now <= t.to; if (on) act.push(t); if ((t.items || []).indexOf(key) >= 0) mine.push(t) }
    var a = mine.filter(function (x) { return x.from <= now && now <= x.to }); if (a.length) return { k: 'open' };
    if (mine.length) { var f = mine.filter(function (x) { return x.from > now }); return f.length ? { k: 'soon', from: Math.min.apply(null, f.map(function (x) { return x.from })) } : { k: 'end' } }
    if (act.length) return { k: 'off' }; return { k: 'free' } }
  function tkFire() { TKCB.forEach(function (f) { try { f() } catch (e) { } }) }
  function tkLoad() { var me = id(); if (!ON || !me || window.__TASK_TEST_OFF) return;
    fetch(URL + (URL.indexOf('?') < 0 ? '?' : '&') + 'a=tasks&id=' + me).then(function (r) { return r.json() }).then(function (j) { if (j && j.ok && me === id()) { TK = { id: me, off: (+j.now || Date.now()) - Date.now(), tasks: j.tasks || [] }; p('gtk', TK); tkFire() } }, function () { }) }
  function tm(ms) { var d = new Date(ms), z = function (n) { return (n < 10 ? '0' : '') + n }; return (d.getMonth() + 1) + '/' + d.getDate() + ' ' + z(d.getHours()) + ':' + z(d.getMinutes()) }
  var LOCK_NEW = window.__LOCK_NEW !== false;   /* 2026-12-18 第一百二十九次：主網站老師看板〔📌 任務〕〔🔒 開放／上鎖〕已經 有 圖鑑挑戰 5 站、代表人物 4 位 ➜ 打開（跟 7 個 遊戲 同 一套 規則） */
  function lockOf(set) { var me = ON && LOCK_NEW ? id() : null; if (!me) return null; if (!TK || TK.id !== me) { TK = g('gtk'); if (!TK || TK.id !== me || !TK.tasks) return null }
    var L = tkLock(TK.tasks, 'g' + me.charAt(0) + set, Date.now() + (TK.off || 0)); if (L.k === 'free' || L.k === 'open') return null;
    L.txt = L.k === 'soon' ? tm(L.from) + ' 才 開放' : L.k === 'end' ? '已經 截止 了' : '老師 指定 別的 練習'; return L }
  var css = '.scgm{font:inherit;font-weight:700;border-radius:16px;min-height:56px;padding:4px 16px;font-size:22px;border:3px solid #D9A520;background:#FFF8E1;color:#1B2B4B;cursor:pointer}.scgm.ok{border-color:#2E9358;background:#E5F4EA}' +
    '#scgov{position:fixed;inset:0;z-index:90;background:rgba(11,17,24,.9);display:none;align-items:center;justify-content:center;padding:16px}#scgov.on{display:flex}' +
    '#scgov .b{background:#fff;border:4px solid #D9A520;border-radius:24px;padding:18px;text-align:center;color:#1B2B4B;max-width:520px;width:100%;font-size:26px;font-weight:700}' +
    '#scgov .box{display:flex;justify-content:center;gap:8px;margin:12px 0}#scgov .box i{width:58px;height:72px;border:3px solid #9AA6BC;border-radius:14px;font-style:normal;font-size:44px;display:flex;align-items:center;justify-content:center}#scgov .box i.c{border-color:#D9A520;background:#FFF8E1}' +
    '#scgov .k{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}#scgov .k button{font:inherit;min-height:64px;font-size:32px;border:2px solid #C8D0DE;border-radius:14px;background:#F4F6FA;color:#1B2B4B;cursor:pointer}#scgov .m{min-height:1.5em;color:#C0392B;font-size:22px}';
  var T = '', CB = null, MOUNT = [];
  function paint() { var me = ON ? id() : null; MOUNT.forEach(function (el) { el.innerHTML = !ON ? '' : me ? '<button class="scgm ok" data-scg="out">✅ ' + me.slice(0, 3) + ' 班 ' + (+me.slice(3)) + ' 號　👋 登出</button>' : '<button class="scgm" data-scg="in">🔑 登入 記 成績</button>' }) }
  function draw(msg) { var o = document.getElementById('scgov'), b = ''; for (var i = 0; i < 5; i++) b += '<i' + (i === T.length ? ' class="c"' : '') + '>' + (T.charAt(i) || '') + '</i>';
    o.innerHTML = '<div class="b"><div>🔑 打你的 5 碼<br>🏫 班級（3 個數字）＋ 🪑 座號（2 個數字）</div><div class="box">' + b + '</div><div class="m">' + (msg || '') + '</div><div class="k">' +
      [1, 2, 3, 4, 5, 6, 7, 8, 9, '⌫', 0, '✕'].map(function (k) { return '<button data-scgk="' + k + '">' + k + '</button>' }).join('') + '</div></div>' }
  function login(cb) { if (!ON) { if (cb) cb(); return } CB = cb || null; T = ''; document.getElementById('scgov').className = 'on'; draw() }
  function key(k) { var o = document.getElementById('scgov'); if (k === '✕') { o.className = ''; var c0 = CB; CB = null; if (c0) c0(); return } if (k === '⌫') T = T.slice(0, -1); else if (T.length < 5) T += k; draw();
    if (T.length === 5) { var r = chk(T); if (r.err) { T = ''; draw(r.err); return } p('last', r.id); p('id_g' + r.g, r.id); p('act', Date.now()); o.className = ''; paint(); tkLoad(); tkFire(); var c = CB; CB = null; if (c) c() } }
  function init() { var s = document.createElement('style'); s.textContent = css; document.head.appendChild(s); var o = document.createElement('div'); o.id = 'scgov'; document.body.appendChild(o);
    document.addEventListener('pointerdown', act, { passive: true, capture: true });
    document.addEventListener('click', function (e) { var b = e.target.closest && e.target.closest('[data-scg],[data-scgk]'); if (!b) return; e.stopPropagation();
      if (b.getAttribute('data-scg') === 'in') login(); else if (b.getAttribute('data-scg') === 'out') { ['id_g3', 'id_g4', 'last'].forEach(function (k) { p(k, null) }); paint(); tkFire() } else key(b.getAttribute('data-scgk')) }, true);
    setInterval(paint, 30000); setTimeout(flush, 1500); paint(); tkLoad(); setInterval(tkLoad, 120000) }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
  return { id: id, on: function () { return ON }, login: login, send: send, pts: pts, lockOf: lockOf, onTask: function (f) { TKCB.push(f) }, mount: function (el) { if (el) { MOUNT.push(el); paint() } } }
})();
