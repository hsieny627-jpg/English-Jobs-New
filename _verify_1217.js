// 量測 2026-12-17（2026-12-19 加 ⑤ 新玩法 A／B、開場說明、〔❓ 怎麼玩〕）：node _verify_1217.js（只印失敗項＋一行總結；截圖：node _verify_1217.js shot <資料夾>）
// 🧭 職業興趣探險 的「⚡ 圖鑑挑戰」（每站 7 題、15 秒、速度分、六種型英文會播音檔）＋ 🌟 職業代表人物 heroes.html。
// 一律擋掉真的 Google（絕對不送到真的成績表），用假的伺服器收成績、檢查送出去的格式。
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path'), dir = __dirname;
const url = f => 'file://' + path.join(dir, f);
const sizes = [[1180, 820, 'iPad 橫'], [820, 1180, 'iPad 直'], [1920, 1080, '教室觸控螢幕']];
const SHOT = process.argv[2] === 'shot' ? process.argv[3] : null;
const SETRE = /^g([34])(u\d{1,2}|gm|r\d{1,2}|v|lv|l|td)_[\w-]{1,16}$/; // 主網站 score/_calc.js 的代號規則
let fail = 0, n = 0;
const bad = m => { fail++; console.log('❌ ' + m); };
const ok = (c, m) => { n++; if (!c) bad(m); };
const D = require('./_heroes_data.js');
const AUD = JSON.parse(fs.readFileSync(path.join(dir, 'audio/v/aud.js'), 'utf8').match(/=\s*(\{.*\});/s)[1]);
const VO = JSON.parse(fs.readFileSync(path.join(dir, 'evidence/voice.json'), 'utf8'));

// ── 不用開瀏覽器的檢查 ──
Object.keys(AUD).forEach(k => { const f = path.join(dir, 'audio/v', AUD[k][0]); ok(fs.existsSync(f) && fs.statSync(f).size > 2000 && AUD[k][1] > .3, `音檔不見或太小：${k}`); });
'RIASEC'.split('').forEach(t => ok(!!AUD['ty ' + t], `六種型 ${t} 沒有音檔`));
ok(VO.fail.length === 0, `語音聽寫對不上：${VO.fail.join('、')}`);
ok(VO.items.length === Object.keys(AUD).length && VO.items.every(r => r.ok), '有音檔沒有聽寫核對紀錄');
ok(D.heroes.length === 4, '代表人物不是 4 位');
D.heroes.forEach(h => {
  const wc = h.s.reduce((a, s) => a + s.w.map(w => w[0]).join(' ').split(/\s+/).length, 0);
  ok(wc >= 50 && wc <= 80, `${h.zh} 短文 ${wc} 個字（要 50～80）`);
  h.s.forEach((s, i) => { const k = s.w.map(w => w[0]).join(' ').split(/\s+/).length; ok(k >= 5 && k <= 8, `${h.zh} 第 ${i + 1} 句 ${k} 個字（要 5～8）`);
    ok(!!AUD['h ' + h.id + ' ' + i], `${h.zh} 第 ${i + 1} 句沒有音檔`); ok(s.view || (s.f.length && s.f.every(k => h.src[k] && h.src[k].op && /^https:\/\//.test(h.src[k].url) && h.src[k].quote)), `${h.zh} 第 ${i + 1} 句沒有核對過的出處`);
    ok(s.w.every(w => w[0] && w[1]) && s.zh, `${h.zh} 第 ${i + 1} 句有字沒有中文`); });
  ok(h.q.length === 5, `${h.zh} 閱讀測驗不是 5 題`);
  h.q.forEach((q, i) => { ok(q.o.length === 4 && new Set(q.o).size === 4 && q.oz.length === 4 && !/[\u4e00-\u9fff]/.test(q.q + q.o.join('')) && q.qz, `${h.zh} 第 ${i + 1} 題：要全英文、4 個不同選項、有小中文`);
    ok(!!h.s[q.ev] && !!AUD['ha ' + h.id + ' ' + i], `${h.zh} 第 ${i + 1} 題沒有證據句或答案音檔`); });
  ok(new Set(h.q.map(q => q.ev)).size >= 4, `${h.zh} 5 題的證據太集中在同一句`);
  ok(!!AUD['hl ' + h.id] && h.lesson.w.every(w => w[0] && w[1]), `${h.zh} 💡 沒有音檔或逐字中文`);
});
{ const q = fs.readFileSync(path.join(dir, 'quiz.html'), 'utf8'), hh = fs.readFileSync(path.join(dir, 'heroes.html'), 'utf8'), ix = fs.readFileSync(path.join(dir, 'index.html'), 'utf8');
  ok(!/AudioContext|createOscillator/.test(q + hh), '有音效（老師：不要音效）'); ok(ix.includes('href="heroes.html"'), '首頁沒有「職業代表人物」的卡');
  ok(hh.includes('href="index.html"'), 'heroes.html 沒有 🏠 首頁'); ok(!/<img /.test(hh), 'heroes.html 有圖片檔（不用真人照片）'); }

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM || undefined });
  const mk = async (w, h, me, fast) => { const ctx = await browser.newContext({ viewport: { width: w, height: h } }); const p = await ctx.newPage(); await p.addInitScript(f => { window.__PVFAST = f; window.__ok = () => { const q = chQs[chk]; if (pvMode() === 'A') return chPick([...document.querySelectorAll('#pvblips .pvblip')].find(b => b.dataset.e === q.e)); pvCardI = q.d.indexOf(q.e); pvDraw(); pvDecide(true); }; }, fast !== false); p.recs = []; p.auds = []; p.errs = [];
    await p.route(/^https?:/, r => { const u = r.request().url(); if (/script\.google\.com/.test(u)) { try { const b = JSON.parse(r.request().postData() || '{}'); if (b.a === 'rec') p.recs.push(b.r); } catch (e) { } return r.fulfill({ contentType: 'application/json', body: '{"saved":1}' }); } return r.abort(); });
    p.on('request', r => { const m = r.url().match(/audio\/v\/([^/?]+\.mp3)/); if (m) p.auds.push(m[1]); }); p.on('pageerror', e => p.errs.push(e.message)); p.on('console', m => { if (m.type() === 'error' && !/ERR_FAILED|net::/.test(m.text())) p.errs.push(m.text()); });
    if (me) await p.addInitScript(me => { try { localStorage.setItem('score_last', JSON.stringify(me)); localStorage.setItem('score_act', String(Date.now())); } catch (e) { } }, me);
    p.ctx = ctx; return p; };
  // 版面：沒有橫向捲動、看得見的字 ≧ 22px、按鈕 ≧ 56px、沒有超出畫面、指定的東西不用捲就看得到、同一組按鈕不重疊
  const look = async (p, root, name, must, grp) => { const r = await p.evaluate(([root, must, grp]) => { const R = document.querySelector(root), vis = e => { const b = e.getBoundingClientRect(), s = getComputedStyle(e); return b.width > 0 && b.height > 0 && s.visibility !== 'hidden' && s.display !== 'none' && +s.opacity > .05; };
      const out = { sx: document.documentElement.scrollWidth - innerWidth, small: [], btn: [], off: [], cut: [], lap: 0 };
      const tw = document.createTreeWalker(R, NodeFilter.SHOW_TEXT); let t; const seen = new Set();
      while ((t = tw.nextNode())) { if (!t.textContent.trim()) continue; const e = t.parentElement; if (seen.has(e) || !vis(e) || e.closest('[hidden]')) continue; seen.add(e); let a = e, hid = false; while (a && a !== document.body) { if (!vis(a)) { hid = true; break; } a = a.parentElement; } if (hid) continue;
        const fs = parseFloat(getComputedStyle(e).fontSize); if (fs < 21.9) out.small.push(t.textContent.trim().slice(0, 12) + ' ' + fs);
        const b = e.getBoundingClientRect(); if (b.left < -1 || b.right > innerWidth + 1) out.off.push(t.textContent.trim().slice(0, 12)); }
      [...R.querySelectorAll('button,a')].concat([...document.querySelectorAll('.top .pill')]).filter(vis).forEach(e => { const b = e.getBoundingClientRect(); if (b.height < 55.5 || b.width < 55.5) out.btn.push((e.id || e.className || e.textContent).toString().slice(0, 14) + ' ' + Math.round(b.width) + '×' + Math.round(b.height));
        if (e.scrollWidth > e.clientWidth + 2) out.cut.push((e.id || e.textContent).slice(0, 14)); });
      (must || []).forEach(s => { const e = document.querySelector(s); if (!e || !vis(e)) { out.off.push('看不到 ' + s); return; } const b = e.getBoundingClientRect(); if (b.top < -1 || b.bottom > innerHeight + 1) out.off.push('要捲才看得到 ' + s); });
      if (grp) { const B = [...document.querySelectorAll(grp)].filter(vis).map(e => e.getBoundingClientRect()); for (let i = 0; i < B.length; i++) for (let j = i + 1; j < B.length; j++) if (B[i].left < B[j].right - 1 && B[j].left < B[i].right - 1 && B[i].top < B[j].bottom - 1 && B[j].top < B[i].bottom - 1) out.lap++; }
      return out; }, [root, must || null, grp || null]);
    ok(r.sx <= 1, `${name}：可以橫向捲動 ${r.sx}px`); ok(!r.small.length, `${name}：字小於 22px ➜ ${r.small.slice(0, 4).join('｜')}`); ok(!r.btn.length, `${name}：按鈕小於 56px ➜ ${r.btn.slice(0, 4).join('｜')}`);
    ok(!r.off.length, `${name}：超出畫面 ➜ ${r.off.slice(0, 4).join('｜')}`); ok(!r.cut.length, `${name}：按鈕裡的字被切掉 ➜ ${r.cut.slice(0, 4).join('｜')}`); ok(!r.lap, `${name}：有 ${r.lap} 組重疊`); };
  const shot = async (p, f) => { if (SHOT) { fs.mkdirSync(SHOT, { recursive: true }); await p.screenshot({ path: path.join(SHOT, f + '.png') }); } };

  // ════ ① 題目怎麼出（不看版面，1 個尺寸）════
  { const p = await mk(1180, 820); await p.goto(url('quiz.html'));
    const r = await p.evaluate(() => { const out = []; const uniq = a => [...new Set(a)];
      ok0(STN.length === 5 && STN.every(s => s.length === 6 || s.length === 5), '不是 5 站（每站 6 題興趣題解鎖的字）'); function ok0(c, m) { if (!c) out.push(m); }
      for (let k = 1; k <= 5; k++) { localStorage.removeItem('jobq_miss'); const pool = uniq(STN.slice(0, k).flat()), old = k > 1 ? uniq(STN.slice(0, k - 1).flat()) : pool, bossSeen = new Set();
        for (let t = 0; t < 60; t++) { const qs = chMake(k); ok0(qs.length === 7, `第 ${k} 站不是 7 題`);
          ok0(uniq(STN[k - 1]).every(e => qs.slice(0, 6).some(q => q.e === e)) && qs.slice(0, 6).every(q => STN[k - 1].indexOf(q.e) > -1), `第 ${k} 站前 6 題沒有考到這一站的每一個字`);
          const b = qs[6]; ok0(b.boss && old.indexOf(b.e) > -1, `第 ${k} 站第 7 題不是走過的關卡的總複習`); bossSeen.add(b.e);
          ok0(b.o.every(x => pool.indexOf(x) > -1), `第 ${k} 站第 7 題的選項不是全部來自走過的關卡`);
          qs.forEach((q, i) => { ok0(q.o.length === 4 && uniq(q.o).length === 4 && q.o.indexOf(q.e) > -1, `第 ${k} 站第 ${i + 1} 題不是 4 個不同選項或沒有正確答案`);
            ok0(q.o.every(x => x === q.e || !also(x, q.e)), `第 ${k} 站第 ${i + 1} 題有「其實也算對」的選項 ${q.e}｜${q.o.join(',')}`); ok0(q.o.every(x => /^[A-Za-z ]+$/.test(x)), `第 ${k} 站第 ${i + 1} 題選項不是全英文`); });
          const pairs = qs.slice(0, 6).map(q => q.e + q.t); ok0(uniq(pairs).length === 6, `第 ${k} 站同一個字同一種題型考兩次`); }
        ok0(bossSeen.size >= Math.min(4, old.length), `第 ${k} 站總複習老是同一個字`);
        if (k > 1) { localStorage.setItem('jobq_miss', JSON.stringify([STN[0][2]])); ok0(chMake(k)[6].e === STN[0][2], `第 ${k} 站：以前答錯的字沒有優先進總複習`); localStorage.removeItem('jobq_miss'); } }
      return out; });
    r.slice(0, 8).forEach(bad); n += 400; ok(!p.errs.length, `quiz.html 有錯誤：${p.errs[0]}`); await p.ctx.close(); }

  for (const [w, h, name] of sizes) {
    // ════ ② ⚡ 圖鑑挑戰：真的點一遍 ════
    const p = await mk(w, h, '40203'); const N = '探險 ' + name; await p.goto(url('quiz.html'));
    // 六種型英文：開場六張卡，點了 ➜ 播自己的音檔、亮起來
    await p.waitForTimeout(300);
    const vis = []; for (const e of await p.$$('.tyen')) if (await e.isVisible()) vis.push(e);
    ok(vis.length >= 6, `${N}：開場看不到 6 個六種型英文按鈕（看到 ${vis.length}）`);
    for (const e of vis.slice(0, 6)) { const t = await e.getAttribute('data-ty'); p.auds.length = 0; await e.scrollIntoViewIfNeeded(); await e.click(); await p.waitForTimeout(250);
      ok(p.auds.includes(AUD['ty ' + t][0]), `${N}：點六種型 ${t} 沒有播它的音檔`); ok(await e.evaluate(x => x.classList.contains('on')), `${N}：點六種型 ${t} 沒有亮`);
      const b = await e.boundingBox(); ok(b.height >= 47.5 && b.x >= 0 && b.x + b.width <= w + 1, `${N}：六種型 ${t} 按鈕太小或超出畫面`);
      ok(await e.evaluate(x => parseFloat(getComputedStyle(x).fontSize) >= 21.9), `${N}：六種型 ${t} 字小於 22px`); }
    await p.evaluate(() => { stop(); start(); }); await p.waitForTimeout(200);
    // 走到第 1 站的挑戰
    await p.evaluate(() => { document.getElementById('sail').click(); for (let k = 0; k < 6; k++) { pick(4); unlock(k); next(); } }); await p.waitForTimeout(1200);
    await p.click('#chal'); await p.waitForFunction(() => document.getElementById('pvtut').dataset.sc === 'end', null, { timeout: 8000 }).catch(() => bad(`${N}：開場說明沒有演完`)); n++; await p.waitForTimeout(300);
    await look(p, '#chal-s', N + ' 挑戰說明', ['#cgo']); await shot(p, 'q_intro_' + w);
    ok((await p.$eval('#chal-s', e => e.textContent)).includes('15 秒'), `${N}：挑戰說明沒有寫 15 秒`);
    await p.click('#cgo'); await p.waitForTimeout(500);
    ok(await p.$eval('#csec', e => e.textContent) === '15', `${N}：倒數不是從 15 開始`);
    await look(p, '#chal-s', N + ' 挑戰題目', ['#pvarena', '#ctime'], '#pvblips .pvblip'); await shot(p, 'q_play_' + w);
    await p.waitForTimeout(1100); ok(['14', '13'].includes(await p.$eval('#csec', e => e.textContent)), `${N}：倒數沒有在走`);
    ok(/^[\x20-\x7e🎧 ]+$/u.test(await p.$eval('#cqe', e => e.textContent)) && (await p.$eval('#cqz', e => e.textContent)).length > 3, `${N}：題目不是英文＋小中文`);
    // 第 1 題：5 秒答對 ➜ 100 ＋ 600 ＋ 20
    let st = await p.evaluate(() => { chT0 = Date.now() - 5000; __ok(); return { pts: chPts, log: chLog[0], fb: document.getElementById('cfb').textContent }; });
    ok(Math.abs(st.pts - 720) <= 3 && st.log[0] === 1 && st.log[1] === 0 && Math.abs(st.log[4] - .667) < .01, `${N}：5 秒答對不是 100＋600＋20（拿到 ${st.pts}）`);
    ok(/100/.test(st.fb) && /速度/.test(st.fb) && /連對/.test(st.fb), `${N}：答對沒有把分數排成算式`);
    await p.waitForTimeout(1900); ok(await p.evaluate(() => chk) === 1, `${N}：答對以後沒有自己進下一題`);
    // 第 2 題：馬上答對（速度分接近 900）；第 3 題：連對 3 ➜ ✖2
    st = await p.evaluate(() => { const a = chPts; __ok(); return chPts - a; }); ok(st > 720 + 200 && st <= 100 + 900 + 40, `${N}：愈快答對分數沒有愈高（馬上答 ${st}）`);
    await p.evaluate(() => chNext()); await p.waitForTimeout(450);
    st = await p.evaluate(() => { const a = chPts; chT0 = Date.now() - 7500; __ok(); return chPts - a; }); ok(Math.abs(st - (100 + 450 + 60) * 2) <= 6, `${N}：連對 3 題沒有 ✖2（拿到 ${st}）`);
    await p.evaluate(() => chNext()); await p.waitForTimeout(450);
    // 第 4 題：15 秒真的到 ➜ 綠底解說頁
    await p.evaluate(() => { chT0 = Date.now() - 14300; }); await p.waitForTimeout(350); ok(await p.$eval('#chal-s', e => e.dataset.p) === 'play', `${N}：還沒 15 秒就結束`);
    await p.waitForTimeout(1200); st = await p.evaluate(() => ({ p: document.getElementById('chal-s').dataset.p, t: document.getElementById('cwt').textContent, log: chLog[3], dis: document.getElementById('cwnext').disabled, bg: getComputedStyle(document.querySelector('.cp-wrong')).backgroundColor, tk: [...document.querySelectorAll('#cwok .tk')].map(e => [e.querySelector('b').textContent, e.querySelector('small').textContent.trim()]), e: chQs[3].e, streak: chStreak }));
    ok(st.p === 'wrong' && /時間到/.test(st.t) && st.log[0] === 0 && st.log[1] === -1 && st.log[4] === 0, `${N}：15 秒到了沒有算答錯＋進解說頁`);
    ok(st.dis, `${N}：答錯頁還沒唸完就可以下一題`); ok(st.streak === 0, `${N}：答錯連對沒有歸零`);
    { const m = st.bg.match(/\d+/g).map(Number); ok(m[1] > m[0] && m[1] > m[2], `${N}：答錯頁不是綠底（${st.bg}）`); }
    ok(st.tk.length >= 1 && st.tk.filter(t => t[0] !== '＝').every(t => t[0] && t[1]) && st.tk.map(t => t[0]).join(' ').includes(st.e.split(' ')[0]), `${N}：答錯頁正確答案沒有每個字正下方的中文`);
    await look(p, '#chal-s', N + ' 答錯頁', ['#cwnext', '#cwok']); await shot(p, 'q_wrong_' + w);
    await p.waitForFunction(() => !document.getElementById('cwnext').disabled, null, { timeout: 12000 }).catch(() => bad(`${N}：答錯頁「下一題」一直沒有亮`)); n++;
    await p.click('#cwnext'); await p.waitForTimeout(450);
    // 第 5 題：選錯的 ➜ 「你選的」；第 6 題答對；第 7 題 👑 ✖2
    await p.evaluate(() => [...document.querySelectorAll('#pvblips .pvblip')].find(b => b.dataset.e !== chQs[chk].e).click()); await p.waitForTimeout(700);
    ok((await p.$eval('#cwyou', e => e.textContent)).includes('你選的') && await p.evaluate(() => chLog[4][1]) === 1, `${N}：選錯沒有顯示「你選的」`);
    await p.waitForFunction(() => !document.getElementById('cwnext').disabled, null, { timeout: 12000 }).catch(() => { }); await p.click('#cwnext'); await p.waitForTimeout(450);
    await p.evaluate(() => { __ok(); chNext(); }); await p.waitForTimeout(450);
    ok((await p.$eval('#cban', e => e.textContent)).includes('總複習') && await p.evaluate(() => !!chQs[6].boss), `${N}：第 7 題沒有標「總複習」`);
    await look(p, '#chal-s', N + ' 第 7 題', ['#pvarena'], '#pvblips .pvblip');
    st = await p.evaluate(() => { const a = chPts; chT0 = Date.now() - 7500; __ok(); return chPts - a; }); ok(Math.abs(st - (100 + 450 + 40) * 2) <= 6, `${N}：第 7 題沒有 ✖2（拿到 ${st}）`);
    await p.evaluate(() => chNext()); await p.waitForTimeout(300);
    ok(await p.$eval('#chal-s', e => e.dataset.p) === 'chest' && await p.$$eval('.chest', x => x.length) === 3, `${N}：答對 5 題沒有 3 個寶箱`);
    await look(p, '#chal-s', N + ' 寶箱'); const before = await p.evaluate(() => chPts);
    await p.click('.chest', { force: true }); await p.waitForTimeout(200); st = await p.evaluate(() => chPts) - before; ok([100, 200, 300].includes(st), `${N}：寶箱不是 ＋100／200／300`);
    await shot(p, 'q_chest_' + w); await p.click('#chdone'); await p.waitForTimeout(400);
    st = await p.evaluate(() => ({ p: document.getElementById('chal-s').dataset.p, pts: +document.getElementById('crp').textContent, real: chPts, row: document.getElementById('crow').textContent, sent: document.getElementById('csent').textContent, best: JSON.parse(localStorage.getItem('jobq_best'))[1], tot: +localStorage.getItem('jobpts'), stars: document.querySelectorAll('#crs .on').length }));
    ok(st.p === 'res' && st.pts === st.real && st.row.includes('5 / 7') && st.best.p === st.real && st.tot === st.real && st.stars === 2, `${N}：成績頁的分數、答對題數、★、最高紀錄或個人積分不對 ${JSON.stringify(st)}`);
    ok(/送給老師/.test(st.sent), `${N}：登入了沒有寫成績送出`);
    await look(p, '#chal-s', N + ' 成績頁', ['#cdone']); await shot(p, 'q_res_' + w);
    await p.waitForTimeout(600); { const r = p.recs[0];
      ok(p.recs.length === 1 && r && r.set === 'g4gm_job-qz1' && SETRE.test(r.set) && r.m === 'g' && r.id === '40203' && r.qs.length === 7 && r.raw === st.real, `${N}：送出去的成績不對 ${JSON.stringify(r || null).slice(0, 200)}`);
      ok(r && r.qs.every(q => q.length === 6 && (q[0] === 0 || q[0] === 1) && q[5] >= 0 && q[5] < 70) && r.qs.filter(q => q[0]).length === 5, `${N}：每題的紀錄格式不對（正確率只看對錯）`); }
    await p.click('#cdone'); await p.waitForTimeout(300); ok((await p.$eval('#rscore', e => e.textContent)).includes('5 / 7'), `${N}：「想一想」的答對題數不對`);
    // 結果頁的六種型英文也會播
    await p.evaluate(() => { cont(); for (let k = 6; k < 30; k++) { pick(k % 5 + 1); unlock(k); next(); if (k % 6 === 5) { chal(); chGo(); for (let c = 0; c < 7; c++) { __ok(); chNext(); } cont(); } } }); await p.waitForTimeout(600);
    { const seen = new Set(); for (const e of await p.$$('.tyen')) { if (!(await e.isVisible())) continue; const t = await e.getAttribute('data-ty'); if (seen.has(t)) continue; seen.add(t); await e.scrollIntoViewIfNeeded(); p.auds.length = 0; await e.click(); await p.waitForTimeout(200); ok(p.auds.includes(AUD['ty ' + t][0]), `${N}：結果頁點六種型 ${t} 沒有播音檔`);
        const b = await e.boundingBox(); ok(b.x >= -1 && b.x + b.width <= w + 1, `${N}：結果頁六種型 ${t} 超出畫面`); }
      ok(seen.size === 6, `${N}：結果頁只有 ${seen.size} 種型的英文可以點`); ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), `${N}：結果頁可以橫向捲動`); }
    ok(!p.errs.length, `${N}：有錯誤 ${p.errs[0]}`); await p.ctx.close();

    // ════ ③ 🌟 職業代表人物 ════
    const q = await mk(w, h, '30412'); const M = '人物 ' + name; await q.goto(url('heroes.html')); await q.waitForTimeout(300);
    ok(await q.$$eval('.hc', x => x.length) === 4, `${M}：選單不是 4 位`); await look(q, '#menu', M + ' 選單', w > h ? ['.hc:last-child'] : null, '.hc'); await shot(q, 'h_menu_' + w);
    for (let hi = 0; hi < 4; hi++) { const H = D.heroes[hi], full = (w === 1180) || hi === 0; // iPad 橫：4 位每一句都真的聽完；其他尺寸：第 1 位真的聽、其他只量版面
      await q.evaluate(() => menu()); await q.click(`.hc[data-i="${hi}"]`); await q.waitForTimeout(250);
      for (let si = 0; si < H.s.length; si++) { const S = H.s[si], key = 'h ' + H.id + ' ' + si;
        let s = await q.evaluate(() => ({ dis: document.getElementById('nexts').disabled, zhOn: document.getElementById('szh').classList.contains('on'), tk: [...document.querySelectorAll('#sent .tk')].map(e => [e.querySelector('b').textContent, e.querySelector('small').textContent]), zh: document.getElementById('szh').textContent, cnt: document.getElementById('cnt').textContent }));
        ok(s.dis && !s.zhOn, `${M} ${H.zh} 第 ${si + 1} 句：還沒唸完就可以下一句（或整句中文先出來）`);
        ok(JSON.stringify(s.tk) === JSON.stringify(S.w) && s.zh === S.zh, `${M} ${H.zh} 第 ${si + 1} 句：英文、正下方中文或整句中文跟資料不一樣`);
        ok(q.auds.includes(AUD[key][0]), `${M} ${H.zh} 第 ${si + 1} 句：沒有自動唸`);
        await look(q, '#story', `${M} ${H.zh} 第 ${si + 1} 句`, ['#nexts', '#sent', '#pause', '#again', '#slow'], '#story .bar button');
        if (hi === 0 && si === 0) await shot(q, 'h_story_' + w);
        if (full) {
          if (si === 1) { // ⏸ 暫停 ➜ 不會解鎖；▶ 繼續 ➜ 唸完解鎖
            await q.waitForTimeout(500); ok(await q.$$eval('#sent .tk.hi', x => x.length) === 1, `${M} ${H.zh}：唸的時候沒有亮到那一個字`);
            await q.click('#pause'); await q.waitForTimeout(AUD[key][1] * 1000 + 5200); ok(await q.evaluate(() => au.paused && document.getElementById('nexts').disabled), `${M} ${H.zh}：暫停沒有停住`); await q.click('#pause'); }
          if (si === 2) { await q.click('#slow'); await q.waitForTimeout(200); ok(await q.evaluate(() => au.playbackRate < .8 && document.getElementById('slow').classList.contains('on')), `${M} ${H.zh}：慢速沒有變慢`); await q.click('#slow'); }
          if (si === 3) { await q.waitForTimeout(600); const a = q.auds.length; await q.click('#again'); await q.waitForTimeout(250); ok(await q.evaluate(() => au.currentTime < .5 && !au.paused) || q.auds.length > a, `${M} ${H.zh}：再一次沒有重唸`); }
          const t0 = Date.now(); await q.waitForFunction(() => !document.getElementById('nexts').disabled, null, { timeout: 20000 }).catch(() => bad(`${M} ${H.zh} 第 ${si + 1} 句：唸完「下一句」沒有亮`)); n++;
          if (si === 0) ok(Date.now() - t0 > AUD[key][1] * 1000 - 900, `${M} ${H.zh}：音檔還沒唸完就解鎖`);
          s = await q.evaluate(() => ({ zhOn: document.getElementById('szh').classList.contains('on'), was: document.querySelectorAll('#sent .tk.was').length, hi: document.querySelectorAll('#sent .tk.hi').length })); ok(s.zhOn && s.was === S.w.length && s.hi === 0, `${M} ${H.zh} 第 ${si + 1} 句：唸完沒有出現整句中文`);
        } else await q.evaluate(() => { halt(); heard[si] = true; document.getElementById('nexts').disabled = false; });
        await q.click('#nexts'); await q.waitForTimeout(120); }
      // 💡 我學到什麼
      ok(await q.evaluate(() => document.body.dataset.s) === 'lesson' && q.auds.includes(AUD['hl ' + H.id][0]) && (await q.$eval('#lbox', e => e.textContent)).includes(H.lesson.zh), `${M} ${H.zh}：最後沒有「💡 我學到什麼」或沒有唸`);
      await look(q, '#lesson', `${M} ${H.zh} 我學到什麼`, ['#toquiz'], '#lesson .bar button'); if (hi === 0) await shot(q, 'h_lesson_' + w);
      await q.click('#tofull'); await q.waitForTimeout(150); ok(await q.$$eval('.fl', x => x.length) === H.s.length, `${M} ${H.zh}：全文句數不對`); await look(q, '#full', `${M} ${H.zh} 全文`);
      if (hi === 0) { q.auds.length = 0; await q.click('.fl[data-i="2"]'); await q.waitForTimeout(200); ok(q.auds.includes(AUD['h ' + H.id + ' 2'][0]), `${M}：全文點一句沒有唸`); }
      // 📝 5 題：第 1 題 5 秒答對、第 2 題等 15 秒、第 3 題選錯、第 4、5 題答對
      await q.click('#toquiz2'); await q.waitForTimeout(250); q.recs.length = 0;
      for (let k = 0; k < 5; k++) { const qq = await q.evaluate(() => ({ k: qOrd[qi], q: document.getElementById('qe').textContent, z: document.getElementById('qz').textContent, o: [...document.querySelectorAll('.opt')].map(b => [b.querySelector('b').textContent, b.querySelector('small').textContent, b.dataset.j]), sec: document.getElementById('qsec').textContent }));
        const Q0 = H.q[qq.k]; ok(qq.q === Q0.q && qq.z === Q0.qz && qq.o.length === 4 && qq.o.every(o => Q0.o[+o[2]] === o[0] && Q0.oz[+o[2]] === o[1]) && qq.sec === '15', `${M} ${H.zh} 測驗第 ${k + 1} 題：題目、選項、小中文或 15 秒不對`);
        await look(q, '#quiz', `${M} ${H.zh} 測驗題 ${qq.k + 1}`, ['#opts', '#qtime'], '.opt'); if (hi === 0 && k === 0) await shot(q, 'h_quiz_' + w);
        if (k === 0) { const s = await q.evaluate(() => { qT0 = Date.now() - 5000; qAns(document.querySelector('.opt[data-ok]')); return { p: qPts, log: qLog[0] }; }); ok(Math.abs(s.p - 720) <= 3 && s.log[0] === 1 && s.log[5] === qq.k, `${M} ${H.zh}：5 秒答對不是 100＋600＋20（${s.p}）`); await q.waitForTimeout(2000); ok(await q.evaluate(() => qi) === 1, `${M} ${H.zh}：答對沒有自己下一題`); continue; }
        if (k === 1 || k === 2) {
          if (k === 1) { await q.evaluate(() => { qT0 = Date.now() - 14300; }); await q.waitForTimeout(300); ok(await q.evaluate(() => document.body.dataset.s) === 'quiz', `${M} ${H.zh}：還沒 15 秒就結束`); await q.waitForTimeout(1000); }
          else { await q.click('.opt:not([data-ok])'); await q.waitForTimeout(700); }
          const s = await q.evaluate(() => ({ s: document.body.dataset.s, t: document.getElementById('wt').textContent, you: document.getElementById('wyou').textContent, ans: document.getElementById('wans').textContent, ev: [...document.querySelectorAll('#wev .tk')].map(e => [e.querySelector('b').textContent, e.querySelector('small').textContent]), evn: document.getElementById('wevn').textContent, ev2: [...document.querySelectorAll('#wev2 .tk')].map(e => [e.querySelector('b').textContent, e.querySelector('small').textContent]), dis: document.getElementById('wnext').disabled, log: qLog[qi], bg: getComputedStyle(document.querySelector('.wrong')).backgroundColor }));
          ok(s.s === 'wrong' && (k === 1 ? /時間到/.test(s.t) && s.log[1] === -1 : s.you.includes('你選的') && s.log[1] > 0) && s.log[0] === 0, `${M} ${H.zh}：${k === 1 ? '15 秒到了' : '選錯'}沒有進綠底解說頁`);
          ok(s.ans === Q0.o[0] && JSON.stringify(s.ev) === JSON.stringify(H.s[Q0.ev].w) && parseInt(s.evn) === Q0.ev + 1 && (Q0.ev2 == null || JSON.stringify(s.ev2) === JSON.stringify(H.s[Q0.ev2].w)), `${M} ${H.zh}：解說頁沒有正確答案＋短文的證據句`); ok(s.dis, `${M} ${H.zh}：解說頁還沒唸完就可以下一題`);
          { const m = s.bg.match(/\d+/g).map(Number); ok(m[1] > m[0] && m[1] > m[2], `${M}：解說頁不是綠底`); }
          await look(q, '#wrong', `${M} ${H.zh} 解說頁 ${qq.k + 1}`, ['#wnext', '#wans']); if (hi === 0 && k === 1) await shot(q, 'h_wrong_' + w);
          ok(q.auds.includes(AUD['ha ' + H.id + ' ' + qq.k][0]), `${M} ${H.zh}：解說頁沒有唸正確答案`);
          await q.waitForFunction(() => !document.getElementById('wnext').disabled, null, { timeout: 20000 }).catch(() => bad(`${M} ${H.zh}：解說頁「下一題」一直沒有亮`)); n++;
          await q.click('#wnext'); await q.waitForTimeout(200); continue; }
        await q.evaluate(() => { qAns(document.querySelector('.opt[data-ok]')); qNext(); }); await q.waitForTimeout(200); }
      const s = await q.evaluate(() => ({ s: document.body.dataset.s, p: +document.getElementById('rp').textContent, real: qPts, row: document.getElementById('rrow').textContent, sent: document.getElementById('rsent').textContent, stars: document.querySelectorAll('#rs .on').length }));
      ok(s.s === 'res' && s.p === s.real && s.row.includes('3 / 5') && s.stars === 1 && /送給老師/.test(s.sent), `${M} ${H.zh}：成績頁不對 ${JSON.stringify(s)}`);
      await look(q, '#res', `${M} ${H.zh} 成績頁`, ['#rmenu'], '#res .bar button'); if (hi === 0) await shot(q, 'h_res_' + w);
      await q.waitForTimeout(500); const r = q.recs[0];
      ok(q.recs.length === 1 && r && r.set === 'g3gm_job-h-' + H.id && SETRE.test(r.set) && r.m === 'q' && r.id === '30412' && r.qs.length === 5 && r.qs.filter(x => x[0]).length === 3 && new Set(r.qs.map(x => x[5])).size === 5 && r.raw === s.real, `${M} ${H.zh}：送出去的成績不對 ${JSON.stringify(r || null).slice(0, 200)}`);
    }
    await q.evaluate(() => menu()); ok((await q.$eval('.hc .st', e => e.textContent)).includes('最高'), `${M}：做完回選單沒有顯示最高紀錄`);
    await q.click('#tosrc'); await q.waitForTimeout(200);
    const sr = await q.evaluate(() => ({ rows: document.querySelectorAll('.srct tbody tr').length, links: [...document.querySelectorAll('.srct a')].map(a => a.href), sx: document.documentElement.scrollWidth - innerWidth }));
    ok(sr.rows === D.heroes.reduce((a, x) => a + x.src.length, 0) && sr.links.length === D.heroes.reduce((a, x) => a + x.src.filter(r => r.url).length, 0) && sr.links.every(u => /^https:\/\//.test(u)) && sr.sx <= 1, `${M}：出處頁列數、連結不對或可以橫向捲動`);
    await look(q, '#src', M + ' 出處頁'); await shot(q, 'h_src_' + w);
    ok(!q.errs.length, `${M}：有錯誤 ${q.errs[0]}`); await q.ctx.close();
  }
  // ════ ④ 沒登入：不送成績、出現「登入」按鈕；聲音放不出來：保險計時會解鎖 ════
  { const q = await mk(1180, 820); await q.route(/audio\/v\//, r => r.abort()); await q.goto(url('heroes.html')); await q.click('.hc[data-i="3"]');
    await q.waitForFunction(() => !document.getElementById('nexts').disabled, null, { timeout: 15000 }).catch(() => bad('人物：音檔放不出來的時候「下一句」永遠不會亮')); n++;
    await q.evaluate(() => { halt(); quiz(); for (let k = 0; k < 5; k++) { qAns(document.querySelector('.opt[data-ok]')); qNext(); } }); await q.waitForTimeout(600);
    ok(q.recs.length === 0 && await q.$('#rlater') !== null && await q.evaluate(() => document.getElementById('rrow').textContent.includes('5 / 5') && document.querySelectorAll('#rs .on').length === 3), '人物：沒登入卻送了成績，或沒有「登入送成績」按鈕，或全對不是 3 顆 ★');
    await q.ctx.close(); }
  // ════ ⑤ 2026-12-19 新玩法（老師：丙 兩個輪流）：第 1、3、5 站 ＝ 玩法 A 🛰 訊號鎖定；第 2、4 站 ＝ 玩法 B 🪪 徵才快判 ════
  { const p = await mk(1180, 820); await p.goto(url('quiz.html'));
    const r = await p.evaluate(() => { const out = [], ok0 = (c, m) => { if (!c) out.push(m); };
      ok0([1, 2, 3, 4, 5].map(k => { lvl = k; return pvMode(); }).join('') === 'ABABA', '不是第 1、3、5 站玩法 A；第 2、4 站玩法 B');
      for (let k = 1; k <= 5; k++) { lvl = k; const pos = [0, 0, 0, 0, 0];
        for (let t = 0; t < 80; t++) chMake(k).forEach((q, i) => { const d = pvDeck(q), at = d.indexOf(q.e); pos[at]++;
          ok0(d.length === 5 && new Set(d).size === 5, `第 ${k} 站玩法 B 牌組不是 5 張不同的工作證：${d.join(',')}`); ok0(at >= 0 && at <= 3, `第 ${k} 站玩法 B 正確那一張在最後一張（或不見了）：${d.join(',')}`);
          ok0(d.every(x => x === q.e || !also(x, q.e)), `第 ${k} 站玩法 B 有「其實也算對」的工作證：${q.e}｜${d.join(',')}`); ok0(d.every(x => WD[x] && ALLW.indexOf(x) > -1 || WD[x]), `第 ${k} 站玩法 B 有不認識的字`);
          ok0(q.o.every(x => d.indexOf(x) > -1), `第 ${k} 站玩法 B 牌組沒有包含原本的 4 個選項`);
          if (q.boss) ok0(d.every(x => q.pool.indexOf(x) > -1), `第 ${k} 站玩法 B 總複習的工作證不是全部來自走過的站`); });
        ok0(pos[4] === 0 && pos.slice(0, 4).every(x => x > 60), `第 ${k} 站玩法 B 正確那一張沒有平均放在第 1～4 張 ${pos}`); }
      ALLW.forEach(e => { const pp = pvParts(e); ok0(pp.join('') === e && pp.length >= 1, `音節解開拼不回原字：${e}`); ok0(!!(window.SYLAUD || {})['word ' + e.toLowerCase()], `沒有錄好的聲音：${e}`); });
      return out; });
    r.slice(0, 8).forEach(bad); n += 400; ok(!/只有好事/.test(fs.readFileSync(path.join(dir, 'quiz.html'), 'utf8')), 'quiz.html 還有「只有好事」'); await p.ctx.close(); }
  // 開場說明（真的時間，不快轉；每種玩法 1 次）：三幕照順序演、演完〔👌 懂了，開始！〕才亮、看過一次下次直接亮、〔⏸〕〔🐢〕〔🔁〕有用
  for (const lv of [1, 2]) { const p = await mk(1180, 820, null, false); const N = '開場說明 玩法 ' + (lv === 1 ? 'A' : 'B'); await p.goto(url('quiz.html')); await p.evaluate(lv => { lvl = lv; chal(); }, lv);
    const st = () => p.evaluate(() => ({ sc: $('pvtut').dataset.sc, dis: $('cgo').disabled, i: pvT.i, n: pvT.q.length, seen: [localStorage.getItem('jobq_tutA'), localStorage.getItem('jobq_tutB')] }));
    let s = await st(); ok(s.dis && s.n >= 12, `${N}：第一次看，還沒演完按鈕就亮了`);
    const seen = [], t0 = Date.now(); let early = false;
    while (Date.now() - t0 < 40000) { s = await st(); if (seen[seen.length - 1] !== s.sc) seen.push(s.sc); if (s.sc !== 'end' && !s.dis) early = true; if (s.sc === 'end') break;
      if (s.sc === '2' && !p.didPause) { p.didPause = 1; await p.click('#pvtut [data-a=pause]'); const a = (await st()).i; await p.waitForTimeout(2600); const b = await st(); ok(a === b.i && b.sc === '2', `${N}：〔⏸ 暫停〕沒有停住`); await p.click('#pvtut [data-a=pause]');
        await p.click('#pvtut [data-a=slow]'); ok(await p.evaluate(() => pvT.slow && $('pvtut').style.getPropertyValue('--pvk') === '2'), `${N}：〔🐢 慢速〕沒有變慢`); await p.click('#pvtut [data-a=slow]'); }
      await p.waitForTimeout(120); }
    ok(seen.filter(x => x).join('>') === '1>2>3>end', `${N}：三幕沒有照順序演完（${seen.join('>')}）`); ok(!early, `${N}：三幕還沒演完按鈕就亮了`); ok(Date.now() - t0 > 9000, `${N}：演太快（${Date.now() - t0}ms），學生來不及看`);
    s = await st(); ok(!s.dis && s.seen[lv - 1] === '1' && s.seen[2 - lv] === null, `${N}：演完按鈕沒有亮，或沒有記住看過了`);
    await p.click('#pvtut [data-a=replay]'); await p.waitForTimeout(500); s = await st(); ok(s.sc === '1' && s.i >= 1 && s.i < 4 && !s.dis, `${N}：〔🔁 再播一次〕沒有從頭播`);
    await p.evaluate(lv => { pvTStop(); lvl = lv; chal(); }, lv); s = await st(); ok(!s.dis, `${N}：看過一次，下次按鈕沒有直接亮`);
    await p.click('#cgo'); await p.waitForTimeout(300); ok(await p.evaluate(() => $('chal-s').dataset.p === 'play' && pvT.q.length === 0), `${N}：按〔懂了，開始！〕沒有開始`);
    ok(!p.errs.length, `${N}：有錯誤 ${p.errs[0]}`); await p.ctx.close(); }
  for (const [w, h, name] of [[1180, 820, 'iPad 橫'], [820, 1180, 'iPad 直'], [1366, 1024, '教室觸控螢幕 1366']]) for (const lv of [1, 2]) {
    const M = lv === 1 ? 'A' : 'B';
    // 開場說明每一步的版面（一步一步走，不等動畫）：字 ≧ 22px、不超出舞台、一幕一句話 ≦ 16 個中文字
    { const p = await mk(w, h); const N = `新玩法 ${M} ${name} 開場說明`; await p.goto(url('quiz.html')); await p.addStyleTag({ content: '#pvtut *{transition:none!important}' });
      await p.evaluate(lv => { lvl = lv; chal(); clearTimeout(pvT.tm); pvT.paused = true; }, lv); const caps = new Set(); let steps = 0;
      for (;;) { const r = await p.evaluate(() => { if (pvT.i >= pvT.q.length) return null; pvT.q[pvT.i++][1](); const S = document.querySelector('#pvtut .pvstage').getBoundingClientRect(), out = [];
          document.querySelectorAll('#pvtut .pvstage *').forEach(e => { if (e.classList.contains('pvfing') || e.closest('svg') || e.classList.contains('pvscope') || e.closest('.pvscope')) return; const s = getComputedStyle(e); if (+s.opacity < .05 || e.closest('.outL')) return; if (![...e.childNodes].some(c => c.nodeType === 3 && c.textContent.trim())) return;
            const b = e.getBoundingClientRect(); if (b.left < S.left - 2 || b.right > S.right + 2 || b.top < S.top - 2 || b.bottom > S.bottom + 2) out.push(e.textContent.trim().slice(0, 10)); if (parseFloat(s.fontSize) < 21.9) out.push('小字 ' + e.textContent.trim().slice(0, 10) + s.fontSize); });
          return { out, cap: document.querySelector('#pvtut .pvcap').textContent, sc: $('pvtut').dataset.sc, i: pvT.i }; });
        if (!r) break; steps++; r.out.slice(0, 3).forEach(x => bad(`${N} 第 ${r.sc} 幕第 ${r.i} 步：超出舞台或字太小 ➜ ${x}`)); n++; if (r.sc !== 'end') caps.add(r.cap);
        if (SHOT && [5, 10].includes(r.i) || SHOT && r.sc === 'end') await shot(p, `tut_${M}_${w}_${r.i}`); }
      ok(caps.size === 3 && [...caps].every(c => c.replace(/[^\u4e00-\u9fff]/g, '').length <= 16 && c.length >= 6), `${N}：不是三幕各一句話（每句 ≦ 16 個中文字）${[...caps].join('｜')}`);
      await look(p, '#chal-s', N, ['#cgo', '#pvtut .pvstage', '#pvtut .pvctl']); ok(await p.evaluate(() => !$('cgo').disabled && $('cgo').textContent.includes('懂了，開始')), `${N}：演完〔👌 懂了，開始！〕沒有亮`);
      ok(!p.errs.length, `${N}：有錯誤 ${p.errs[0]}`); await p.ctx.close(); }
    for (const sc of ['全對', '有答錯', '時間到']) { const p = await mk(w, h, '40203'); const N = `新玩法 ${M} ${name} ${sc}`; await p.goto(url('quiz.html'));
      await p.evaluate(lv => { lvl = lv; chal(); }, lv); await p.waitForFunction(() => !document.getElementById('cgo').disabled, null, { timeout: 8000 }).catch(() => bad(`${N}：〔懂了，開始！〕沒有亮`)); await p.click('#cgo');
      const want = []; let helped = false;
      for (let k = 0; k < 7; k++) { await p.waitForFunction(k => chk === k && chOpen && chT0 > 0 && $('chal-s').dataset.p === 'play', k, { timeout: 8000 }).catch(() => bad(`${N}：第 ${k + 1} 題沒有出來`));
        const q = await p.evaluate(M => { const q = chQs[chk], R = e => { const b = e.getBoundingClientRect(); return [b.left, b.top, b.right, b.bottom]; }, hit = e => { const b = e.getBoundingClientRect(), t = document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2); return !!t && (t === e || e.contains(t)); };
          const o = { e: q.e, t: q.t, o: q.o, d: q.d || null, m: $('pvplay').dataset.m, sec: $('csec').textContent, vw: innerWidth, vh: innerHeight, pos: getComputedStyle($('pvplay')).position, aud: !!(window.SYLAUD || {})['word ' + q.e.toLowerCase()], coreOk: q.t === 0 ? !!$('csay') : document.querySelector(M === 'A' ? '#pvcoreA' : '#pvcoreB').textContent.includes(WD[q.e][1]) };
          if (M === 'A') { const B = [...document.querySelectorAll('#pvblips .pvblip')]; o.bl = B.map(b => ({ e: b.dataset.e, txt: b.textContent, r: R(b), hit: hit(b), fs: parseFloat(getComputedStyle(b).fontSize), full: b.classList.contains('full') })); o.core = R($('pvcoreA')); o.np = B.map(b => pvParts(b.dataset.e).length); }
          else { const c = $('pvcard'); o.card = c ? { e: c.dataset.e, r: R(c), hit: hit(c), fs: parseFloat(getComputedStyle(c.querySelector('.pvcw')).fontSize) } : null; o.back = !!document.querySelector('#pvdeck .pvcard.back'); o.core = R($('pvcoreB')); o.btn = [R($('pvpass')), R($('pvhire'))]; o.btnHit = hit($('pvpass')) && hit($('pvhire')); o.txt = $('pvB').innerText + ' ' + $('cfb').innerText; o.words = document.querySelectorAll('#pvdeck .pvcw').length; }
          o.ar = R($('pvarena')); return o; }, M);
        const lap = (a, b) => a[0] < b[2] - 1 && b[0] < a[2] - 1 && a[1] < b[3] - 1 && b[1] < a[3] - 1, inA = r => r[0] >= q.ar[0] - 12 && r[2] <= q.ar[2] + 12 && r[1] >= q.ar[1] - 12 && r[3] <= q.ar[3] + 12;
        ok(q.m === M && q.pos === 'fixed' && q.aud && q.coreOk, `${N} 第 ${k + 1} 題：玩法不對、沒有音檔，或看不到要找的職業`); ok(q.ar[3] <= q.vh + 1 && q.ar[2] <= q.vw + 1 && q.ar[3] - q.ar[1] >= 300, `${N} 第 ${k + 1} 題：作答區超出畫面或太矮（${Math.round(q.ar[3] - q.ar[1])}px）`);
        if (M === 'A') { ok(q.bl.length === 4 && q.bl.filter(b => b.e === q.e).length === 1 && q.bl.map(b => b.e).sort().join() === q.o.slice().sort().join(), `${N} 第 ${k + 1} 題：不是 4 個訊號或正確答案不在裡面`);
          ok(q.bl.every(b => b.hit && b.fs >= 20 && b.r[3] - b.r[1] >= 56 && inA(b.r)), `${N} 第 ${k + 1} 題：訊號手指點不到、字小於 20px、矮於 56px 或超出作答區`);
          let l = 0; for (let i = 0; i < 4; i++) { if (lap(q.bl[i].r, q.core)) l++; for (let j = i + 1; j < 4; j++) if (lap(q.bl[i].r, q.bl[j].r)) l++; } ok(!l, `${N} 第 ${k + 1} 題：訊號互相重疊或蓋到中間（${l} 組）`);
          ok(q.bl.every((b, i) => q.np[i] === 1 ? b.txt === b.e : (b.txt.includes('▒') && b.e.startsWith(b.txt.replace(/▒/g, '')) && b.txt.replace(/▒/g, '').length < b.e.length)), `${N} 第 ${k + 1} 題：一開始就看得到整個字（應該照音節一段一段解開）${q.bl.map(b => b.txt).join('｜')}`);
          if (k === 0) { await p.waitForTimeout(900); const t2 = await p.evaluate(() => [...document.querySelectorAll('#pvblips .pvblip')].map(b => b.textContent.replace(/▒/g, '').length)); ok(t2.some((x, i) => x > q.bl[i].txt.replace(/▒/g, '').length) || q.np.every(x => x === 1), `${N}：訊號沒有一段一段解開`); } }
        else { ok(q.d && q.d.length === 5 && q.d.indexOf(q.e) >= 0 && q.d.indexOf(q.e) <= 3, `${N} 第 ${k + 1} 題：不是 5 張工作證，或正確那一張在最後`); ok(q.card && q.card.e === q.d[0] && q.card.hit && q.card.fs >= 20 && q.btnHit, `${N} 第 ${k + 1} 題：第一張工作證不對、點不到或字太小`);
          ok(q.back && q.words === 1, `${N} 第 ${k + 1} 題：後面沒有疊著下一張（學生會知道這是最後一張），或一次看得到不只一個字`); ok(!/\d|剩|共|Card/.test(q.txt.replace(/15/g, '')), `${N} 第 ${k + 1} 題：畫面上有第幾張／剩幾張（${q.txt.replace(/\s+/g, ' ').slice(0, 40)}）`);
          ok(!lap(q.card.r, q.core) && !lap(q.card.r, q.btn[0]) && !lap(q.card.r, q.btn[1]) && q.btn.every(b => b[3] - b[1] >= 56 && inA(b)) && inA(q.card.r), `${N} 第 ${k + 1} 題：工作證跟上下重疊、按鈕矮於 56px 或超出作答區`); }
        if (k === 0) { await look(p, '#chal-s', N + ' 題目', ['#pvarena', '#ctime', '#cfb'], M === 'A' ? '#pvblips .pvblip' : '#pvcard,#pvcoreB,#pvbtns'); await shot(p, `play_${M}_${w}_${sc}`); }
        // 〔❓ 怎麼玩〕：計時暫停、蓋住題目；回來接著算
        if (k === 1 && sc === '全對' && !helped) { helped = true; await p.click('#pvhelp'); const a = await p.evaluate(() => ({ t0: chT0, sec: $('csec').textContent, vis: !$('pvhelpbox').hidden, top: (document.elementFromPoint(innerWidth / 2, innerHeight / 2) || document.body).closest('#pvhelpbox') !== null })); await p.waitForTimeout(1500);
          const b = await p.evaluate(() => ({ sec: $('csec').textContent, open: chOpen, sc: $('pvtut2').dataset.sc })); ok(a.vis && a.top && a.sec === b.sec && b.open && b.sc, `${N}：〔❓ 怎麼玩〕沒有蓋住題目、沒有暫停計時或沒有播說明`);
          await look(p, '#pvhelpbox', N + ' ❓ 說明', ['#pvback']); await shot(p, `help_${M}_${w}`); await p.click('#pvback'); const c = await p.evaluate(() => ({ t0: chT0, hid: $('pvhelpbox').hidden })); ok(c.hid && c.t0 - a.t0 >= 1400, `${N}：〔▶ 回到挑戰〕沒有把暫停的時間還回來`);
          await p.waitForTimeout(1300); ok(await p.evaluate(() => chOpen && +$('csec').textContent < 15), `${N}：回到挑戰以後計時沒有繼續`); }
        const act = sc === '全對' ? 'ok' : sc === '有答錯' ? (k === 1 ? 'wrong' : k === 3 ? (M === 'B' ? 'pass' : 'wrong') : k === 5 ? 'wrong' : 'ok') : (k === 2 || k === 4 ? 'time' : 'ok');
        const center = sel => p.evaluate(sel => { const b = (typeof sel === 'string' ? document.querySelector(sel) : null).getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height / 2]; }, sel);
        if (act === 'time') { await p.evaluate(() => { chT0 = Date.now() - 14700; }); await p.waitForTimeout(250); ok(await p.evaluate(() => chOpen), `${N}：還沒 15 秒就結束`); await p.waitForFunction(() => $('chal-s').dataset.p === 'wrong', null, { timeout: 3000 }).catch(() => bad(`${N}：15 秒到了沒有進綠底解說頁`)); want.push([0, -1]); }
        else if (M === 'A') { const tgt = act === 'ok' ? q.e : q.o.find(x => x !== q.e); const xy = await p.evaluate(e => { const b = [...document.querySelectorAll('#pvblips .pvblip')].find(b => b.dataset.e === e).getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height / 2]; }, tgt);
          await p.mouse.click(xy[0], xy[1]); want.push(act === 'ok' ? [1, 0] : [0, 1]);
          const a = await p.evaluate(() => ({ open: chOpen, line: $('pvline').getAttribute('class'), full: [...document.querySelectorAll('#pvblips .pvblip')].every(b => b.textContent === b.dataset.e && b.disabled) })); ok(!a.open && /on/.test(a.line) && (act === 'ok') === !/no/.test(a.line) && a.full, `${N} 第 ${k + 1} 題：點訊號沒有鎖定（光束、全部解開、不能再點）`); }
        else { // 玩法 B：前面不是的放掉（全對那一回用手指滑，其他按按鈕）；正確那一張錄取／放掉；答錯 ＝ 錄取第一張錯的（第一張就是正確的 ➜ 放掉它）
          const swipe = async dir => { const xy = await center('#pvcard'); await p.mouse.move(xy[0], xy[1]); await p.mouse.down(); await p.mouse.move(xy[0] + dir * 80, xy[1], { steps: 4 }); await p.mouse.move(xy[0] + dir * 190, xy[1], { steps: 4 }); await p.mouse.up(); };
          const cur = () => p.evaluate(() => { const c = $('pvcard'); return c ? c.dataset.e : null; }); let guard = 0, done = false;
          while (!done && guard++ < 8) { await p.waitForFunction(() => !!$('pvcard') || !chOpen, null, { timeout: 3000 }).catch(() => { }); const c = await cur(); if (!c) break;
            ok(await p.evaluate(() => !!document.querySelector('#pvdeck .pvcard.back') && !/\d|剩|共/.test($('pvdeck').innerText)), `${N} 第 ${k + 1} 題：這一張後面沒有下一張，或看得到張數`);
            if (c === q.e) { if (act === 'ok') { if (sc === '全對') await swipe(1); else await p.click('#pvhire'); want.push([1, 0]); } else { await p.click('#pvpass'); want.push([0, 1]); want.pass = k; } done = true; }
            else if (act === 'wrong') { await p.click('#pvhire'); want.push([0, 1]); done = true; }
            else if (act === 'pass' && false) { } else { if (sc === '全對') await swipe(-1); else await p.click('#pvpass'); await p.waitForTimeout(120); ok(await p.evaluate(() => chOpen), `${N} 第 ${k + 1} 題：放掉不是的工作證卻被算答錯`); } }
          ok(done, `${N} 第 ${k + 1} 題：走不到正確的工作證`); }
        const exp = want[want.length - 1];
        if (exp[0]) { const a = await p.evaluate(() => ({ log: chLog[chk], fb: $('cfb').textContent })); ok(a.log && a.log[0] === 1 && a.log[1] === 0 && /100/.test(a.fb) && /速度/.test(a.fb), `${N} 第 ${k + 1} 題：答對沒有記對或沒有分數算式`); await p.evaluate(() => chNext()); }
        else { await p.waitForFunction(() => $('chal-s').dataset.p === 'wrong', null, { timeout: 3000 }).catch(() => bad(`${N} 第 ${k + 1} 題：答錯沒有進綠底解說頁`));
          const a = await p.evaluate(() => ({ log: chLog[chk], t: $('cwt').textContent, you: $('cwyou').textContent, ok: $('cwok').textContent, e: chQs[chk].e, dis: $('cwnext').disabled, fixed: getComputedStyle($('pvplay')).display }));
          ok(a.log[0] === 0 && a.log[1] === exp[1] && a.ok.includes(a.e.split(' ')[0]) && a.dis && a.fixed === 'none', `${N} 第 ${k + 1} 題：答錯頁不對 ${JSON.stringify(a).slice(0, 160)}`);
          if (exp[1] === -1) ok(/時間到/.test(a.t), `${N} 第 ${k + 1} 題：時間到沒有寫「時間到」`); else if (want.pass === k) ok(a.t.includes('你放掉了正確的工作證'), `${N} 第 ${k + 1} 題：放掉正確的工作證，第一行沒有寫「你放掉了正確的工作證」（${a.t}）`); else ok(a.you.includes('你選的'), `${N} 第 ${k + 1} 題：選錯沒有寫「你選的」`);
          if (want.filter(x => !x[0]).length === 1) { await look(p, '#chal-s', N + ' 答錯頁', ['#cwnext', '#cwok']); await shot(p, `wrong_${M}_${w}_${sc}`); }
          await p.waitForFunction(() => !$('cwnext').disabled, null, { timeout: 12000 }).catch(() => bad(`${N} 第 ${k + 1} 題：答錯頁「下一題」一直沒有亮`)); await p.click('#cwnext'); } }
      const okN = want.filter(x => x[0]).length; await p.waitForTimeout(300);
      if (okN >= 4) { ok(await p.evaluate(() => $('chal-s').dataset.p === 'chest' && document.querySelectorAll('.chest').length === 3 && !/只有好事/.test(document.body.innerText) && $('chwhy').textContent.trim().length > 4), `${N}：答對 ${okN} 題沒有 3 個寶箱，或畫面上還有「只有好事」`); await look(p, '#chal-s', N + ' 寶箱'); await p.click('.chest', { force: true }); await p.waitForTimeout(150); await p.click('#chdone'); await p.waitForTimeout(300); }
      const st = await p.evaluate(() => ({ p: $('chal-s').dataset.p, row: $('crow').textContent, pts: chPts, bonus: chBonus, sent: $('csent').textContent, all: document.body.innerText.includes('只有好事'), exp: chQs.map(q => ALLW.indexOf(q.e) * 2 + q.t) }));
      ok(st.p === 'res' && st.row.includes(okN + ' / 7') && !st.all, `${N}：結算不對（應該答對 ${okN} 題）${st.row}`); await look(p, '#chal-s', N + ' 成績頁', ['#cdone']); await shot(p, `res_${M}_${w}_${sc}`);
      await p.waitForTimeout(500); const r = p.recs[0];
      ok(p.recs.length === 1 && r && r.set === 'g4gm_job-qz' + lv && SETRE.test(r.set) && r.m === 'g' && r.id === '40203' && r.name === '職業單字・⚡ 圖鑑挑戰 第 ' + lv + ' 站' && r.raw === st.pts && typeof r.sec === 'number' && Object.keys(r).sort().join() === 'id,m,name,qs,raw,sec,set'.split(',').concat(Object.keys(r).filter(x => !'id,m,name,qs,raw,sec,set'.split(',').includes(x))).sort().join(), `${N}：送出去的成績不對 ${JSON.stringify(r || null).slice(0, 220)}`);
      ok(r && r.qs.length === 7 && r.qs.every((x, i) => x.length === 6 && x[0] === want[i][0] && x[1] === want[i][1] && typeof x[2] === 'number' && (x[3] === 0 || x[3] === 1) && (x[0] ? x[4] > 0 && x[4] <= 1 : x[4] === 0) && x[5] === st.exp[i]), `${N}：每題的紀錄跟舊版格式不一樣，或對錯跟實際不一樣 ${JSON.stringify(r && r.qs).slice(0, 200)}`);
      ok(!p.errs.length, `${N}：有錯誤 ${p.errs[0]}`); await p.ctx.close(); } }
  await browser.close();
  console.log(`${fail ? '❌' : '✅'} 2026-12-17 量測 ${n} 項，${fail} 項失敗`);
  process.exit(fail ? 1 : 0);
})();
