// 量測 2026-12-18：node _verify_1218.js（只印失敗項＋一行總結；截圖：node _verify_1218.js shot <資料夾>）
// 📌 老師的任務／上鎖：⚡ 圖鑑挑戰（quiz.html）、🌟 職業代表人物（heroes.html）照老師看板的任務開關（_score_game.js 的 SCGM.lockOf）。
// ＋ 山口百惠短文 10 句（老師：刪掉「走下舞台」那一句）。一律擋掉真的 Google，用假的任務回答。
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path'), dir = __dirname;
const url = f => 'file://' + path.join(dir, f);
const sizes = [[1180, 820, 'iPad 橫'], [820, 1180, 'iPad 直'], [1920, 1080, '教室觸控螢幕']];
const SHOT = process.argv[2] === 'shot' ? process.argv[3] : null;
let fail = 0, n = 0;
const ok = (c, m) => { n++; if (!c) { fail++; console.log('❌ ' + m); } };
const D = require('./_heroes_data.js'), M = D.heroes.find(h => h.id === 'momoe');
const AUD = JSON.parse(fs.readFileSync(path.join(dir, 'audio/v/aud.js'), 'utf8').match(/=\s*(\{.*\});/s)[1]);
// ── 山口百惠：10 句、沒有「walked off」、證據句對得上、沒有多的音檔 ──
ok(M.s.length === 10, '山口百惠短文不是 10 句：' + M.s.length);
ok(!/walked off/.test(JSON.stringify(D)) && !/walked off/.test(fs.readFileSync(path.join(dir, 'heroes.html'), 'utf8')), '還有「walked off the stage」');
ok(!AUD['h momoe 10'] && !!AUD['h momoe 9'], '山口百惠的音檔數目不對');
ok(M.q[4].ev === 6 && /never sang/.test(M.s[6].w.map(w => w[0]).join(' ')), '第 5 題的證據句不是「She never sang on stage again.」');
ok(M.q[3].ev === 5 && /microphone/.test(M.s[5].w.map(w => w[0]).join(' ')), '第 4 題的證據句不是麥克風那一句');
{ const used = new Set(Object.values(AUD).map(v => v[0])), have = fs.readdirSync(path.join(dir, 'audio/v')).filter(f => /\.mp3$/.test(f));
  ok(have.every(f => used.has(f)) && [...used].every(f => have.includes(f)), 'audio/v 有多的或少的音檔');
  const HB = JSON.parse(fs.readFileSync(path.join(dir, 'evidence/heroes_bank.json'), 'utf8')).sets.find(s => /momoe/.test(s.set));
  ok(HB.qs.length === 5 && HB.qs[4].ev === 'She never sang on stage again.' && !/walked/.test(JSON.stringify(HB)), 'evidence/heroes_bank.json 山口百惠沒有更新'); }

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM || undefined });
  const now = Date.now(), H = 36e5;
  // tasks ＝ 假伺服器回答的任務；me ＝ 登入的 5 碼（null ＝ 沒登入）
  const mk = async (w, h, me, tasks) => { const ctx = await browser.newContext({ viewport: { width: w, height: h } }); await ctx.addInitScript(()=>{window.__LOCK_NEW=true}); const p = await ctx.newPage(); p.errs = []; p.asked = 0;
    await p.route(/^https?:/, r => { const u = r.request().url(); if (/script\.google\.com/.test(u)) { if (/a=tasks/.test(u)) { p.asked++; if (tasks === 'fail') return r.abort(); return r.fulfill({ contentType: 'application/json', body: JSON.stringify({ ok: 1, now, tasks: tasks || [] }) }); } return r.fulfill({ contentType: 'application/json', body: '{"saved":1}' }); } return r.abort(); });
    p.on('pageerror', e => p.errs.push(e.message));
    if (me) await p.addInitScript(me => { try { localStorage.setItem('score_last', JSON.stringify(me)); localStorage.setItem('score_act', String(Date.now())); } catch (e) { } }, me);
    p.ctx = ctx; return p; };
  const T = (items, from, to) => ({ id: 't1', name: '回家作業', g: 4, cls: ['402'], items, nm: {}, from: now + from * H, to: now + to * H });
  const look = async (p, root, name) => { const r = await p.evaluate(root => { const R = document.querySelector(root), vis = e => { const b = e.getBoundingClientRect(), s = getComputedStyle(e); return b.width > 0 && b.height > 0 && s.visibility !== 'hidden' && s.display !== 'none'; };
      const o = { sx: document.documentElement.scrollWidth - innerWidth, small: [], off: [], btn: [] };
      R.querySelectorAll('*').forEach(e => { if (!vis(e) || !e.childNodes.length || ![...e.childNodes].some(c => c.nodeType === 3 && c.textContent.trim())) return; const f = parseFloat(getComputedStyle(e).fontSize), b = e.getBoundingClientRect();
        if (f < 21.9) o.small.push(e.textContent.trim().slice(0, 10) + ' ' + f); if (b.left < -1 || b.right > innerWidth + 1) o.off.push(e.textContent.trim().slice(0, 10)); });
      R.querySelectorAll('button').forEach(e => { if (vis(e) && e.getBoundingClientRect().height < 55.5) o.btn.push(e.textContent.slice(0, 10)); }); return o; }, root);
    ok(r.sx <= 1, `${name}：可以橫向捲動`); ok(!r.small.length, `${name}：字小於 22px ➜ ${r.small.slice(0, 3).join('｜')}`); ok(!r.off.length, `${name}：超出畫面 ➜ ${r.off.slice(0, 3).join('｜')}`); ok(!r.btn.length, `${name}：按鈕小於 56px ➜ ${r.btn.slice(0, 3).join('｜')}`); };
  const shot = async (p, f) => { if (SHOT) { fs.mkdirSync(SHOT, { recursive: true }); await p.screenshot({ path: path.join(SHOT, f + '.png') }); } };
  const locks = p => p.evaluate(() => [...document.querySelectorAll('#cards .hc')].map(b => b.classList.contains('lk') ? (b.querySelector('.hlk') || {}).innerText.replace(/\s+/g, ' ') : ''));

  for (const [w, h, name] of sizes) {
    // ════ 🌟 heroes.html ════
    { const p = await mk(w, h, '40201', [T(['g4gm_job-h-tai', 'g4gm_g1'], -1, 2)]); await p.goto(url('heroes.html')); await p.waitForTimeout(500);
      const L = await locks(p); ok(L[0] && L[1] && !L[2] && L[3], `${name} 人物：任務只開戴資穎 ➜ 其他 3 位要 🔒 ${JSON.stringify(L)}`);
      ok(/🔒/.test(L[0]) && /老師 還沒 開放/.test(L[0]) && /指定 別的/.test(L[0]), `${name} 人物：🔒 的字 ${L[0]}`);
      await look(p, '#menu', `${name} 人物選單（有 🔒）`); await shot(p, `heroes-lock-${w}`);
      const lk = await p.evaluate(() => { const b = document.querySelector('#cards .hc.lk .hlk i').getBoundingClientRect(); return b.height; }); ok(lk >= 60, `${name} 人物：大鎖要夠大 ${lk}`);
      await p.click('#cards .hc[data-i="0"]', { force: true }); await p.waitForTimeout(250); ok(await p.evaluate(() => document.querySelector('.scr.on').id === 'menu'), `${name} 人物：🔒 的點了不可以打開`);
      ok(await p.evaluate(() => { const a = document.querySelector('.top a.homeln'), b = a.getBoundingClientRect(), e = document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2); return a === e || a.contains(e); }), `${name} 人物：〔🏠〕被擋住`);
      await p.click('#cards .hc[data-i="2"]'); await p.waitForTimeout(300); ok(await p.evaluate(() => document.querySelector('.scr.on').id !== 'menu'), `${name} 人物：開放的那一位要打得開`);
      await p.goto('about:blank'); await p.goto(url('heroes.html') + '#ohtani'); await p.waitForTimeout(1500); ok(await p.evaluate(() => document.querySelector('.scr.on').id === 'menu'), `${name} 人物：🔒 的不可以用網址直接打開`);
      // 登出 ＝ 不鎖
      await p.click('[data-scg="out"]'); await p.waitForTimeout(200); ok((await locks(p)).every(x => !x), `${name} 人物：登出以後不鎖`);
      ok(!p.errs.length, `${name} heroes.html 有錯誤：${p.errs[0]}`); await p.ctx.close(); }
    // ════ ⚡ quiz.html 圖鑑挑戰 ════
    { const p = await mk(w, h, '40201', [T(['g4gm_job-qz2'], -1, 2)]); await p.goto(url('quiz.html')); await p.waitForTimeout(500);
      await p.evaluate(() => { mid(1); }); await p.waitForTimeout(2600);
      ok(await p.evaluate(() => $('chal').offsetParent === null && $('qlk').offsetParent !== null && /老師 還沒 開放/.test($('qlk').innerText)), `${name} 挑戰：第 1 站沒開 ➜ 要看到 🔒 老師還沒開放、沒有〔開始〕`);
      await look(p, '#mid', `${name} 挑戰 🔒`); await shot(p, `quiz-lock-${w}`);
      ok(await p.evaluate(() => { const b = $('qlkgo').getBoundingClientRect(); return b.top >= 0 && b.bottom <= innerHeight + 1; }), `${name} 挑戰：〔▶ 繼續探險〕要不用捲就看得到`);
      await p.evaluate(() => chal()); ok(await p.evaluate(() => document.body.dataset.s === 'mid'), `${name} 挑戰：🔒 的時候不可以開始`);
      await p.click('#qlkgo'); await p.waitForTimeout(250); ok(await p.evaluate(() => document.body.dataset.s === 'refl' && /老師還沒開放/.test($('rscore').textContent)), `${name} 挑戰：〔▶ 繼續探險〕要到「想一想」（不卡住）`);
      await p.click('#cont'); await p.waitForTimeout(250); ok(await p.evaluate(() => document.body.dataset.s === 'quiz'), `${name} 挑戰：可以前往下一站`);
      await p.evaluate(() => { mid(2); }); await p.waitForTimeout(250);
      ok(await p.evaluate(() => $('chal').offsetParent !== null && $('qlk').offsetParent === null), `${name} 挑戰：第 2 站有開 ➜ 要有〔開始〕`);
      await p.click('#chal'); await p.waitForTimeout(250); ok(await p.evaluate(() => document.body.dataset.s === 'chal'), `${name} 挑戰：開放的那一站可以開始`);
      ok(!p.errs.length, `${name} quiz.html 有錯誤：${p.errs[0]}`); await p.ctx.close(); }
  }
  // ════ 規則（1 個尺寸）════
  const one = async (me, tasks, f, pre) => { const p = await mk(1180, 820, me, tasks); if (pre) await p.addInitScript(pre); await p.goto(url('heroes.html')); await p.waitForTimeout(500); const r = await f(p); await p.ctx.close(); return r; };
  ok((await one(null, [T(['g4gm_g1'], -1, 2)], async p => [await locks(p), p.asked])).join() === ',,,,0', '沒登入：不鎖、不問任務');
  ok((await one('40201', [], locks)).every(x => !x), '這一班沒有任務 ＝ 全部開放');
  ok((await one('40201', [T(['g4gm_g1'], 2, 5)], locks)).every(x => !x), '任務還沒開始、沒有正在進行的 ＝ 全部開放');
  { const L = await one('40201', [T(['g4gm_job-h-chen'], 2, 5)], locks); ok(/才 開放/.test(L[3]) && !L[0], '任務裡的還沒到時間 ＝ 🔒 幾點才開放：' + JSON.stringify(L)); }
  { const L = await one('40201', [T(['g4gm_job-h-chen'], -5, -2)], locks); ok(/已經 截止/.test(L[3]) && !L[0], '任務裡的過了截止 ＝ 🔒 已經截止：' + JSON.stringify(L)); }
  ok((await one('40201', 'fail', locks)).every(x => !x), '讀不到任務、以前也沒拿到過 ＝ 不鎖');
  { const L = await one('40201', 'fail', locks, () => { try { if (!localStorage.getItem('score_gtk')) localStorage.setItem('score_gtk', JSON.stringify({ id: '40201', off: 0, tasks: [{ items: ['g4gm_g1'], from: Date.now() - 1e6, to: Date.now() + 1e6 }] })); } catch (e) { } }); ok(L.every(x => x), '讀不到任務 ＝ 照這台平板上一次拿到的'); }
  { const L = await one('30401', [T(['g4gm_job-h-tai'], -1, 2)], locks); ok(L.every(x => x), '三年級登入：代號用 g3（四年級的任務項目對不上）'); }
  ok(await one('40201', [T(['g4gm_job-h-tai'], -1, 2)], async p => p.evaluate(() => !window.SCGM.lockOf('gm_job-h-tai') && SCGM.lockOf('gm_job-qz1').k === 'off' && typeof SCGM.onTask === 'function')), 'SCGM.lockOf／onTask');
  { const s = fs.readFileSync(path.join(dir, 'quiz.html'), 'utf8') + fs.readFileSync(path.join(dir, 'heroes.html'), 'utf8'); ok(!/AudioContext|createOscillator/.test(s), '有音效（老師：不要音效）'); }
  await browser.close();
  console.log(fail ? `\n失敗 ${fail} 項（共 ${n} 項）` : `全部通過：${n} 項`);
  process.exit(fail ? 1 : 0);
})();
