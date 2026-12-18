// 量測 2026-12-17：node _verify_1217.js（只印失敗項＋一行總結；截圖：node _verify_1217.js shot <資料夾>）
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
  const mk = async (w, h, me) => { const ctx = await browser.newContext({ viewport: { width: w, height: h } }); const p = await ctx.newPage(); p.recs = []; p.auds = []; p.errs = [];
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
    await p.click('#chal'); await p.waitForTimeout(300);
    await look(p, '#chal-s', N + ' 挑戰說明', ['#cgo']); await shot(p, 'q_intro_' + w);
    ok((await p.$eval('#chal-s', e => e.textContent)).includes('15 秒'), `${N}：挑戰說明沒有寫 15 秒`);
    await p.click('#cgo'); await p.waitForTimeout(500);
    ok(await p.$eval('#csec', e => e.textContent) === '15', `${N}：倒數不是從 15 開始`);
    await look(p, '#chal-s', N + ' 挑戰題目', ['#copts', '#ctime'], '.copt'); await shot(p, 'q_play_' + w);
    await p.waitForTimeout(1100); ok(['14', '13'].includes(await p.$eval('#csec', e => e.textContent)), `${N}：倒數沒有在走`);
    ok(/^[\x20-\x7e🎧 ]+$/u.test(await p.$eval('#cqe', e => e.textContent)) && (await p.$eval('#cqz', e => e.textContent)).length > 3, `${N}：題目不是英文＋小中文`);
    // 第 1 題：5 秒答對 ➜ 100 ＋ 600 ＋ 20
    let st = await p.evaluate(() => { chT0 = Date.now() - 5000; chPick(document.querySelector('.copt[data-ok]')); return { pts: chPts, log: chLog[0], fb: document.getElementById('cfb').textContent }; });
    ok(Math.abs(st.pts - 720) <= 3 && st.log[0] === 1 && st.log[1] === 0 && Math.abs(st.log[4] - .667) < .01, `${N}：5 秒答對不是 100＋600＋20（拿到 ${st.pts}）`);
    ok(/100/.test(st.fb) && /速度/.test(st.fb) && /連對/.test(st.fb), `${N}：答對沒有把分數排成算式`);
    await p.waitForTimeout(1900); ok(await p.evaluate(() => chk) === 1, `${N}：答對以後沒有自己進下一題`);
    // 第 2 題：馬上答對（速度分接近 900）；第 3 題：連對 3 ➜ ✖2
    st = await p.evaluate(() => { const a = chPts; chPick(document.querySelector('.copt[data-ok]')); return chPts - a; }); ok(st > 720 + 200 && st <= 100 + 900 + 40, `${N}：愈快答對分數沒有愈高（馬上答 ${st}）`);
    await p.evaluate(() => chNext()); await p.waitForTimeout(450);
    st = await p.evaluate(() => { const a = chPts; chT0 = Date.now() - 7500; chPick(document.querySelector('.copt[data-ok]')); return chPts - a; }); ok(Math.abs(st - (100 + 450 + 60) * 2) <= 6, `${N}：連對 3 題沒有 ✖2（拿到 ${st}）`);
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
    await p.click('.copt:not([data-ok])'); await p.waitForTimeout(700);
    ok((await p.$eval('#cwyou', e => e.textContent)).includes('你選的') && await p.evaluate(() => chLog[4][1]) === 1, `${N}：選錯沒有顯示「你選的」`);
    await p.waitForFunction(() => !document.getElementById('cwnext').disabled, null, { timeout: 12000 }).catch(() => { }); await p.click('#cwnext'); await p.waitForTimeout(450);
    await p.evaluate(() => { chPick(document.querySelector('.copt[data-ok]')); chNext(); }); await p.waitForTimeout(450);
    ok((await p.$eval('#cban', e => e.textContent)).includes('總複習') && await p.evaluate(() => !!chQs[6].boss), `${N}：第 7 題沒有標「總複習」`);
    await look(p, '#chal-s', N + ' 第 7 題', ['#copts'], '.copt');
    st = await p.evaluate(() => { const a = chPts; chT0 = Date.now() - 7500; chPick(document.querySelector('.copt[data-ok]')); return chPts - a; }); ok(Math.abs(st - (100 + 450 + 40) * 2) <= 6, `${N}：第 7 題沒有 ✖2（拿到 ${st}）`);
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
    await p.evaluate(() => { cont(); for (let k = 6; k < 30; k++) { pick(k % 5 + 1); unlock(k); next(); if (k % 6 === 5) { chal(); chGo(); for (let c = 0; c < 7; c++) { chPick(document.querySelector('.copt[data-ok]')); chNext(); } cont(); } } }); await p.waitForTimeout(600);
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
  await browser.close();
  console.log(`${fail ? '❌' : '✅'} 2026-12-17 量測 ${n} 項，${fail} 項失敗`);
  process.exit(fail ? 1 : 0);
})();
