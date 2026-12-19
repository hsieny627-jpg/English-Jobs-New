// 量測：NODE_PATH=/opt/node22/lib/node_modules node preview/2026-12-19_chest/_verify.js   （只印失敗項＋一行總結；截圖：… _verify.js shot <資料夾>）
// 機率、抽哪個職業、升級、開箱流程（點 3 下／6 秒自己開）、五個等級直接看、徽章櫃、清空、三種螢幕版面、減少動態。
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path'), dir = __dirname, root = path.join(dir, '../..');
const SHOT = process.argv[2] === 'shot' ? process.argv[3] : null;
const sizes = [[1180, 820, '橫'], [820, 1180, '直'], [1366, 1024, '大']];
let fail = 0, n = 0;
const ok = (c, m) => { n++; if (!c) { fail++; console.log('❌ ' + m); } };
const html = fs.readFileSync(path.join(dir, 'index.html'), 'utf8');
const m = html.match(/const STN=(\[\[.*?\]\]),WD=(\{.*?\});/), STN = JSON.parse(m[1]), WD = JSON.parse(m[2]), ALL = Object.keys(WD);
ok(!/AudioContext|createOscillator|<audio/.test(html), '有音效（老師：不要音效）');
ok(!/fetch\(|XMLHttpRequest|sendBeacon|score-url|_score_game|firebase/i.test(html), '預覽頁不可以送成績');
ok((html.match(/localStorage\.(get|set)Item\(KEY/g) || []).length === 2 && !/localStorage\.(get|set|remove)Item\((?!KEY)/.test(html) && html.includes("KEY='pv1219_chest'"), '存資料沒有只用自己的鑰匙 pv1219_chest');
ok(html.includes('這是預覽頁，老師說「同意」才會換進正式版'), '最上面沒有那一行大字');
ok(!html.includes('只有好事'), '還有「只有好事」');
ok(/<div id="bxdone"[^>]*>✅ 已經換進正式版/.test(html) && html.indexOf('id="bxdone"') < html.indexOf('id="bxnote"'), '最上面沒有「✅ 已經換進正式版」');
{ const q = fs.readFileSync(path.join(root, 'quiz.html'), 'utf8'), a = q.match(/const STN=(\[\[.*?\]\]),SIM=/), b = q.match(/const WD=(\{.*?\});/);
  ok(a && b && a[1] === m[1] && b[1] === m[2], '資料跟 quiz.html 不一樣了：重跑 node preview/2026-12-19_chest/_build.js'); }
ok(ALL.length === 36, '職業不是 36 個：' + ALL.length);
const AUD = JSON.parse(fs.readFileSync(path.join(root, 'audio/syl/aud.js'), 'utf8').match(/=\s*(\{.*\});?/s)[1]);
ALL.forEach(e => { const A = AUD['word ' + e.toLowerCase()], f = A && path.join(root, 'audio/syl', A[0]); ok(!!A && fs.existsSync(f) && fs.statSync(f).size > 1500, '沒有音檔：' + e); ok(!!WD[e][1] && !!WD[e][2], '沒有中文或圖：' + e); });

const layout = tag => p => p.evaluate(() => {
  const out = [], vw = innerWidth, vh = innerHeight, de = document.documentElement, st = document.getElementById('bxstage'), pn = st.dataset.p, sr = st.getBoundingClientRect();
  if (de.scrollWidth > vw + 1) out.push('整頁左右超出 ' + de.scrollWidth);
  if (pn !== 'cab' && pn !== 'idle' && (sr.top < -1 || sr.bottom > vh + 1)) out.push('舞台沒有整個在畫面裡 ' + Math.round(sr.top) + '～' + Math.round(sr.bottom) + '／' + vh);
  const vis = el => { const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(el).visibility !== 'hidden' && !!el.offsetParent; };
  document.querySelectorAll('#bxapp *').forEach(el => { if (!vis(el)) return; const r = el.getBoundingClientRect(), cs = getComputedStyle(el), nm = el.id || (el.className && el.className.baseVal != null ? el.className.baseVal : el.className) || el.tagName;
    if (el.closest('svg') || el.id === 'bxrays' || el.id === 'bxbeam' || el.id === 'bxflash' || el.classList.contains('bxpt') || el.classList.contains('bxshine') || el.classList.contains('bxseam')) return;
    if (r.left < -1 || r.right > vw + 1) out.push('左右超出畫面：' + nm);
    if (pn !== 'cab' && pn !== 'idle' && el.closest('#bxstage') && (r.top < sr.top - 1 || r.bottom > sr.bottom + 1)) out.push('跑出舞台：' + nm);
    if ([...el.childNodes].some(c => c.nodeType === 3 && c.textContent.trim()) && parseFloat(cs.fontSize) < 20 && !el.classList.contains('bxstars')) out.push('字小於 20px：' + nm + ' ' + cs.fontSize);
    if (el.tagName === 'BUTTON' && !el.classList.contains('bxbadge') && r.height < 56) out.push('按鈕矮於 56px：' + nm + ' ' + Math.round(r.height)); });
  const hit = (a, b) => !(a.right <= b.left + 1 || b.right <= a.left + 1 || a.bottom <= b.top + 1 || b.bottom <= a.top + 1);
  if (pn === 'show') { const R = ['bxnew', 'bxbadgeW', 'bxtname', 'bxword', 'bxplus', 'bxtocab'].map(i => document.getElementById(i).getBoundingClientRect()); for (let i = 0; i < R.length - 1; i++) if (hit(R[i], R[i + 1])) out.push('開出來那一頁第 ' + (i + 1) + '、' + (i + 2) + ' 樣東西重疊'); }
  if (pn === 'pick') { const R = [...document.querySelectorAll('#bxchests .bxchest')].map(x => x.getBoundingClientRect()); if (R.length !== 3 || hit(R[0], R[1]) || hit(R[1], R[2])) out.push('三個寶箱重疊或不是 3 個'); }
  if (pn === 'cab') { const R = [...document.querySelectorAll('.bxcell')].map(x => x.getBoundingClientRect()); R.forEach((a, i) => { if (i && hit(a, R[i - 1])) out.push('徽章櫃格子重疊 ' + i); }); }
  return out;
}).then(o => { n++; [...new Set(o)].forEach(x => ok(false, tag + '：' + x)); });

(async () => {
  const browser = await chromium.launch();
  const mk = async (w, h, opt = {}) => { const c = await browser.newContext({ viewport: { width: w, height: h }, reducedMotion: opt.rm ? 'reduce' : 'no-preference' }); const p = await c.newPage(); const net = [];
    await p.route(/^https?:/, r => { net.push(r.request().url()); r.abort(); }); p.on('pageerror', e => ok(false, '程式錯誤：' + e.message)); p.on('console', x => { if (x.type() === 'error' && !/ERR_FAILED|net::/.test(x.text())) ok(false, 'console：' + x.text()); });
    await p.goto('file://' + path.join(dir, 'index.html') + (opt.slow ? '' : '?fast=1')); p._net = net; return p; };
  const st = p => p.evaluate(() => __bx.st());
  const until = (p, pn, t = 8000) => p.waitForFunction(x => document.getElementById('bxstage').dataset.p === x, pn, { timeout: t }).then(() => true, () => false);

  // ① 機率和抽法（不演動畫，直接呼叫）
  { const p = await mk(1180, 820);
    const r = await p.evaluate(() => { const N = 30000, o = {}; [4, 5, 7].forEach(b => { const c = [0, 0, 0, 0, 0]; for (let i = 0; i < N; i++) c[__bx.roll(b)]++; o[b] = c.map(x => x / N * 100); }); return o; });
    const want = { 4: [70, 25, 5, 0, 0], 5: [0, 50, 35, 15, 0], 7: [0, 0, 50, 35, 15] };
    for (const b of [4, 5, 7]) want[b].forEach((w, i) => ok(w === 0 ? r[b][i] === 0 : Math.abs(r[b][i] - w) < 1.5, '機率不對：答對 ' + b + ' 題 等級 ' + i + ' 應 ' + w + '% 量到 ' + r[b][i].toFixed(1) + '%'));
    ok(JSON.stringify(await p.evaluate(() => __bx.ODDS)) === JSON.stringify(want), '機率表不是老師指定的');
    ok(JSON.stringify(await p.evaluate(() => __bx.TIER.map(t => t.zh + t.en + t.pt))) === JSON.stringify(['銅BRONZE100', '銀SILVER100', '金GOLD200', '鑽石DIAMOND300', '傳說LEGEND300']), '等級名字或積分不對');
    const hid = await p.evaluate(() => __bx.HID); ok(hid.length === 10 && hid.every(e => !STN.flat().includes(e)), '隱藏職業不是不在五站裡的 10 個');
    for (let s = 1; s <= 5; s++) { // 每一站：答對 4 題一直抽 ➜ 先把這一站沒有的拿完（不重複、都是這一站的字、不會抽到隱藏）
      const res = await p.evaluate(s => { __bx.set({}); document.querySelector('#bxstns [data-s="' + s + '"]').click(); const ws = [...new Set(STN[s - 1])], got = []; for (let i = 0; i < ws.length; i++) { const d = __bx.draw(4); got.push(d); const o = __bx.st().own; o[d.e] = d.tier; __bx.set(o); }
        const d2 = __bx.draw(5, 0), o = __bx.st().own; return { ws, got, d2, low: Math.min(...ws.map(e => o[e])), had: o[d2.e] }; }, s);
      ok(new Set(res.got.map(d => d.e)).size === res.ws.length && res.got.every(d => res.ws.includes(d.e) && d.from === -1), '第 ' + s + ' 站：沒有先抽「這一站還沒有的字」');
      ok((res.ws.includes(res.d2.e) ? res.had === res.low && res.d2.from === res.had && res.d2.tier === Math.min(4, res.had + 1) : hid.includes(res.d2.e) && res.d2.from === -1), '第 ' + s + ' 站收齊以後：應該是最低的那一枚升一級，或一枚新的隱藏職業'); }
    // 升級：有銅，抽到金 ➜ 金；有金，抽到銅 ➜ 鑽石；傳說 ➜ 還是傳說；7 題全對有機會隱藏
    const up = await p.evaluate(() => { document.querySelector('#bxstns [data-s="1"]').click(); const ws = [...new Set(STN[0])], o = {}; ws.forEach(e => o[e] = 0); __bx.HID.forEach(e => o[e] = 0); __bx.set(o); const a = __bx.draw(0, 2); ws.forEach(e => o[e] = 2); __bx.set(o); const b = __bx.draw(0, 0); ws.forEach(e => o[e] = 4); __bx.set(o); const c = __bx.draw(0, 1);
      __bx.set({}); let h = 0, h4 = 0; for (let i = 0; i < 400; i++) { if (__bx.HID.includes(__bx.draw(7).e)) h++; if (__bx.HID.includes(__bx.draw(4).e)) h4++; } return { a, b, c, h, h4 }; });
    ok(up.a.from === 0 && up.a.tier === 2, '有銅抽到金，應該變金'); ok(up.b.from === 2 && up.b.tier === 3, '有金抽到銅，應該升一級變鑽石'); ok(up.c.from === 4 && up.c.tier === 4 && up.c.max, '傳說再抽到，應該還是傳說');
    ok(up.h > 100 && up.h < 220 && up.h4 === 0, '隱藏職業：7 題全對大約 4 成、答對 4 題（這一站還沒收齊）不會出現；量到 ' + up.h + '／' + up.h4);
    await p.context().close(); }

  // ② 三種螢幕：三顆寶箱按鈕 ✕ 完整流程；五個等級直接看；徽章櫃；清空
  for (const [w, h, nm] of sizes) { const p = await mk(w, h), T = nm;
    ok((await p.textContent('#bxnote')).trim() === '這是預覽頁，老師說「同意」才會換進正式版' && await p.evaluate(() => parseFloat(getComputedStyle(document.getElementById('bxnote')).fontSize) >= 24), T + '：最上面那一行不對或太小');
    await layout(T + ' 開始')(p); if (SHOT) await p.screenshot({ path: path.join(SHOT, 'bx_' + nm + '_idle.png') });
    ok(await p.evaluate(() => [...document.querySelectorAll('#bxrun [data-b]')].map(b => b.textContent.replace(/^🎁\s*/, '')).join('|') === '答對 4 題的寶箱|答對 5～6 題的寶箱|7 題全對的寶箱' && document.querySelectorAll('#bxdirect [data-t]').length === 5), T + '：按鈕不齊');
    let total = 0;
    for (const b of [4, 5, 7]) { await p.click('#bxrun [data-b="' + b + '"]'); let s = await st(p); ok(s.p === 'pick' && s.cur.b === b, T + ' 答對 ' + b + '：沒有進三選一'); await layout(T + ' 三選一 ' + b)(p); if (SHOT && b === 4) await p.screenshot({ path: path.join(SHOT, 'bx_' + nm + '_pick.png') });
      const exp = s.cur; ok(!/只有好事|第.*張|剩/.test(await p.textContent('#bxpick')), T + '：三選一頁有不該有的字');
      await p.click('#bxchests .bxchest >> nth=' + (b % 3), { force: true }); ok(await until(p, 'open'), T + ' 答對 ' + b + '：選了寶箱沒有進開箱'); await layout(T + ' 開箱 ' + b)(p);
      for (let i = 1; i <= 3; i++) { ok((await st(p)).p === 'open', T + '：還沒點完 3 下就開了'); await p.click('#bxbig', { force: true }); s = await st(p); ok(s.hits === i && await p.evaluate(i => +document.getElementById('bxbig').dataset.hit === i && document.querySelectorAll('#bxpips i.on').length === i, i), T + '：點第 ' + i + ' 下，裂縫／燈沒有變');
        if (SHOT && b === 7 && i === 2) await p.screenshot({ path: path.join(SHOT, 'bx_' + nm + '_tap2.png') }); }
      await p.click('#bxbig', { force: true }).catch(() => {}); ok((await st(p)).hits === 3, T + '：點第 4 下還在加');
      ok(await until(p, 'show'), T + ' 答對 ' + b + '：沒有開出徽章'); await p.waitForTimeout(450); s = await st(p); total++;
      ok(s.cur.e === exp.e && s.cur.tier === exp.tier && s.own[exp.e] === exp.tier, T + '：開出來的跟抽到的不一樣，或沒有存');
      ok(STN[0].includes(exp.e) || (b === 7 && !STN.flat().includes(exp.e)), T + '：開到的不是這一站的字（也不是全對的隱藏職業）：' + exp.e);
      const v = await p.evaluate(() => ({ nw: document.getElementById('bxnew').textContent, tn: document.getElementById('bxtname').textContent, w: document.querySelector('#bxword b').textContent, zh: document.querySelector('#bxword span').textContent, pl: document.getElementById('bxplus').textContent, bt: document.querySelector('#bxbadgeW .bxbadge').dataset.t, ic: document.querySelector('#bxbadgeW .bxic').textContent, go: document.getElementById('bxshow').classList.contains('go'), pts: document.querySelectorAll('.bxpt').length, T: __bx.TIER }));
      ok(v.nw === 'NEW!' && v.tn.includes(v.T[exp.tier].en) && v.tn.includes(v.T[exp.tier].zh + '徽章') && v.w === exp.e && v.zh.includes(WD[exp.e][1]) && v.ic === WD[exp.e][2] && +v.bt === exp.tier && v.pl.includes('＋' + exp.pt) && v.go && v.pts > 0, T + ' 答對 ' + b + '：開出來那一頁內容不對 ' + JSON.stringify(v).slice(0, 160));
      ok(exp.tier >= { 4: 0, 5: 1, 7: 2 }[b] && exp.tier <= { 4: 2, 5: 3, 7: 4 }[b], T + '：等級超出這顆寶箱的範圍');
      ok(s.said >= 1, T + '：開出來沒有唸英文'); const sd = s.said; await p.click('#bxword'); ok((await st(p)).said === sd + 1, T + '：點英文沒有唸');
      await layout(T + ' 開出來 ' + b)(p); if (SHOT) await p.screenshot({ path: path.join(SHOT, 'bx_' + nm + '_show' + b + '.png') });
      await p.click('#bxtocab'); await p.waitForTimeout(150); s = await st(p); ok(s.p === 'cab', T + '：沒有進徽章櫃');
      const c = await p.evaluate(() => ({ h: document.getElementById('bxcabh').textContent, cells: document.querySelectorAll('.bxcell').length, got: document.querySelectorAll('.bxcell .bxbadge').length, lock: document.querySelectorAll('.bxcell .bxlock').length, nw: [...document.querySelectorAll('.bxcell.new')].map(x => x.dataset.e), cnt: [...document.querySelectorAll('#bxcnt span')].map(x => x.textContent), q: [...document.querySelectorAll('.bxlock')].every(x => x.textContent === '？'), names: [...document.querySelectorAll('.bxcell')].filter(x => !x.dataset.t).every(x => !x.querySelector('b')) }));
      ok(c.cells === 36 && c.got === total && c.lock === 36 - total && c.h.includes('收集 ' + total + '／36') && c.nw.length === 1 && c.nw[0] === exp.e && c.q && c.names, T + '：徽章櫃不對 ' + JSON.stringify(c).slice(0, 200));
      ok(c.cnt.length === 5 && c.cnt.reduce((a, x) => a + +x.replace(/\D/g, ''), 0) === total, T + '：每一級幾枚加起來不對 ' + c.cnt);
      await layout(T + ' 徽章櫃 ' + b)(p); }
    { const s0 = await st(p), e = Object.keys(s0.own)[0]; await p.click('.bxcell[data-e="' + e + '"] .bxbadge'); ok((await st(p)).said === s0.said + 1, T + '：點徽章櫃的徽章沒有唸'); }
    // 存起來：重新整理還在
    await p.reload(); await p.click('#bxcabb'); ok(await p.evaluate(() => document.querySelectorAll('.bxcell .bxbadge').length) === 3, T + '：重新整理以後徽章不見了');
    // 五個等級直接看（含「升級」字樣：先放一枚低一級的）
    for (let t = 0; t < 5; t++) { await p.evaluate(t => { const o = {}; if (t) [...new Set(STN[0]), ...__bx.HID].forEach(e => o[e] = t - 1); __bx.set(o); }, t);
      await p.click('#bxdirect [data-t="' + t + '"]'); let s = await st(p); ok(s.p === 'pick' && s.cur.tier === t, T + ' 直接看 ' + t + '：等級不對'); await p.click('#bxchests .bxchest >> nth=1', { force: true }); await until(p, 'open');
      await p.waitForTimeout(350); for (let i = 0; i < 3; i++) await p.click('#bxbig', { force: true });
      if (t === 4) { await p.waitForFunction(() => document.getElementById('bxbeam').classList.contains('rb'), null, { timeout: 5000 }).then(() => ok(true), () => ok(false, T + '：傳說的光柱沒有變彩虹')); }
      ok(await until(p, 'show'), T + ' 直接看 ' + t + '：沒有開出來'); await p.waitForTimeout(450);
      const v = await p.evaluate(() => ({ nw: document.getElementById('bxnew').textContent, bt: +document.querySelector('#bxbadgeW .bxbadge').dataset.t, lg: document.getElementById('bxstage').classList.contains('legend'), pts: document.querySelectorAll('.bxpt').length, T: __bx.TIER, c: getComputedStyle(document.getElementById('bxtname')).color }));
      ok(v.bt === t && (t ? v.nw.replace(/\s/g, '') === '升級' + v.T[t - 1].zh + '➜' + v.T[t].zh : v.nw === 'NEW!') && v.lg === (t === 4), T + ' 直接看 ' + v.T[t].zh + '：字樣或傳說特效不對（' + v.nw + '）');
      ok(v.pts === [14, 18, 26, 34, 60][t], T + '：粒子數量沒有愈高級愈多'); await layout(T + ' 直接看 ' + t)(p); if (SHOT) await p.screenshot({ path: path.join(SHOT, 'bx_' + nm + '_tier' + t + '.png') }); }
    // 徽章櫃：五種等級都放一枚 ➜ 外框五種都不一樣
    await p.evaluate(() => { const o = {}; Object.keys(WD).forEach((e, i) => { if (i < 20) o[e] = i % 5; }); __bx.set(o); }); await p.click('#bxcabb');
    const shapes = await p.evaluate(() => [0, 1, 2, 3, 4].map(t => document.querySelector('.bxcell[data-t="' + t + '"] svg').innerHTML.length)); ok(new Set(shapes).size === 5, T + '：五個等級的徽章外框沒有都不一樣');
    ok(await p.evaluate(() => document.querySelectorAll('.bxcell.hid').length > 0 && [...document.querySelectorAll('.bxcell.hid small')].every(x => x.textContent === '隱藏職業')), T + '：隱藏職業沒有標示');
    await layout(T + ' 徽章櫃 20 枚')(p); if (SHOT) await p.screenshot({ path: path.join(SHOT, 'bx_' + nm + '_cab.png'), fullPage: true });
    // 清空：按一次不清，再按一次才清
    await p.click('#bxreset'); ok(Object.keys((await st(p)).own).length === 20 && (await p.textContent('#bxreset')).includes('再按一次'), T + '：清空按一次就清了'); await p.click('#bxreset'); const s2 = await st(p);
    ok(Object.keys(s2.own).length === 0 && s2.p === 'idle' && await p.evaluate(() => localStorage.getItem('pv1219_chest') === '{}' && Object.keys(localStorage).length === 1), T + '：清空沒有清乾淨，或動到別的鑰匙');
    // 6 秒沒點 ➜ 自己開（快轉 ＝ 0.6 秒）
    await p.click('#bxrun [data-b="5"]'); await p.click('#bxchests .bxchest >> nth=0', { force: true }); await until(p, 'open'); ok(await until(p, 'show', 9000), T + '：沒點寶箱，沒有自己打開'); ok((await st(p)).hits === 3, T + '：自己打開沒有演完 3 下');
    // 演到一半按別的按鈕：不會卡住
    await p.click('#bxrun [data-b="7"]'); await p.click('#bxchests .bxchest >> nth=2', { force: true }); await until(p, 'open'); await p.click('#bxbig', { force: true }); await p.click('#bxcabb'); ok((await st(p)).p === 'cab', T + '：開到一半按徽章櫃沒有過去'); await p.waitForTimeout(900); ok((await st(p)).p === 'cab', T + '：開到一半離開，舊的計時把畫面拉回去了');
    ok(p._net.length === 0, T + '：連到外面的網路 ' + p._net[0]); await p.context().close(); }

  // ③ 不快轉跑一次（真的時間）：6 秒才自己開、懸疑光柱一級一級、唸真的音檔
  { const p = await mk(1180, 820, { slow: 1 }); await p.evaluate(() => { window.__src = []; const P = HTMLMediaElement.prototype.play; HTMLMediaElement.prototype.play = function () { window.__src.push(this.src); return P.call(this).catch(() => {}); }; });
    await p.click('#bxdirect [data-t="3"]'); await p.click('#bxchests .bxchest >> nth=0', { force: true }); await until(p, 'open'); const t0 = Date.now(); await p.waitForTimeout(5000); ok((await st(p)).hits === 0, '真的時間：不到 6 秒就自己開了');
    await p.waitForFunction(() => __bx.st().hits === 3, null, { timeout: 4000 }).catch(() => ok(false, '真的時間：6 秒沒點沒有自己開')); const seen = new Set();
    for (let i = 0; i < 60 && (await st(p)).p === 'open'; i++) { seen.add(await p.evaluate(() => document.getElementById('bxbeam').className + '|' + document.getElementById('bxtier').textContent)); await p.waitForTimeout(100); }
    ok([...seen].filter(x => x.includes('|?')).length >= 3 && [...seen].some(x => x.includes('DIAMOND')), '真的時間：光柱沒有一級一級往上（' + [...seen].join(' ') + '）'); const dt = Date.now() - t0; ok(dt > 9000 && dt < 14000, '真的時間：鑽石開箱（含等 6 秒）應該 9～14 秒，量到 ' + dt);
    if (SHOT) { await p.waitForTimeout(700); await p.screenshot({ path: path.join(SHOT, 'bx_real_show.png') }); }
    await p.waitForFunction(() => window.__src.length > 0, null, { timeout: 4000 }).catch(() => {}); const src = await p.evaluate(() => window.__src), e = (await st(p)).cur.e;
    ok(src.length === 1 && src[0].endsWith('/audio/syl/' + AUD['word ' + e.toLowerCase()][0]), '真的時間：開出來唸的不是這個字錄好的音檔'); await p.context().close(); }

  // ④ 減少動態：流程照走、沒有粒子、不搖
  { const p = await mk(1180, 820, { rm: 1 }); await p.click('#bxdirect [data-t="4"]'); await p.click('#bxchests .bxchest >> nth=1', { force: true }); await until(p, 'open'); for (let i = 0; i < 3; i++) await p.click('#bxbig', { force: true }); ok(await until(p, 'show'), '減少動態：沒有開出來'); await p.waitForTimeout(300);
    const v = await p.evaluate(() => ({ pts: document.querySelectorAll('.bxpt').length, an: getComputedStyle(document.getElementById('bxrays')).animationName, bd: getComputedStyle(document.getElementById('bxbadgeW')).animationName, op: getComputedStyle(document.getElementById('bxbadgeW')).opacity }));
    ok(v.pts === 0 && v.an === 'none' && v.bd === 'bxfade', '減少動態：還有粒子或旋轉 ' + JSON.stringify(v)); await layout('減少動態')(p); await p.context().close(); }

  await browser.close();
  console.log((fail ? '❌ ' : '✅ ') + '寶箱預覽：' + n + ' 項，' + fail + ' 失敗');
  process.exit(fail ? 1 : 0);
})();
