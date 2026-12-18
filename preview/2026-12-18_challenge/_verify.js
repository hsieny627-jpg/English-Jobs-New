// 量測：NODE_PATH=/opt/node22/lib/node_modules node preview/2026-12-18_challenge/_verify.js   （只印失敗項＋一行總結；截圖：… _verify.js shot <資料夾>）
// 兩種玩法 ✕ 三種螢幕 ✕ 三種走法（全對／有答錯／時間到），每一回走完 7 題到結算；另外 1 回不快轉，量「唸完才能按下一題」。
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path'), dir = __dirname, root = path.join(dir, '../..');
const SHOT = process.argv[2] === 'shot' ? process.argv[3] : null;
const sizes = [[1180, 820, '橫'], [820, 1180, '直'], [1366, 1024, '大']];
let fail = 0, n = 0;
const ok = (c, m) => { n++; if (!c) { fail++; console.log('❌ ' + m); } };
const html = fs.readFileSync(path.join(dir, 'index.html'), 'utf8');
const m = html.match(/const STN=(\[\[.*?\]\]),SIM=(\{.*?\}),WZ=(\{.*?\}),ALLW=(\[.*?\]),ALSO=(\[\[.*?\]\]),WD=(\{.*?\}),SYL=(\{.*?\});/);
const STN = JSON.parse(m[1]), SIM = JSON.parse(m[2]), ALLW = JSON.parse(m[4]), ALSO = JSON.parse(m[5]), WD = JSON.parse(m[6]), SYL = JSON.parse(m[7]);
const also = (a, b) => ALSO.some(g => g.includes(a) && g.includes(b));
// ── 不用開瀏覽器的檢查 ──
ok(!/AudioContext|createOscillator/.test(html), '有音效（老師：不要音效）');
ok(!/localStorage|fetch\(|XMLHttpRequest|sendBeacon|score-url|_score_game/.test(html), '預覽頁不可以存資料、送成績');
ok(html.includes('預覽：老師同意才換上網站'), '最上面沒有「預覽：老師同意才換上網站」');
{ const q = fs.readFileSync(path.join(root, 'quiz.html'), 'utf8').match(/const STN=(\[\[.*?\]\]),SIM=(\{.*?\}),WZ=(\{.*?\}),ALLW=(\[.*?\]),ALSO=(\[\[.*?\]\]);/);
  ok(q && q[1] === m[1] && q[2] === m[2] && q[5] === m[5], '資料跟 quiz.html 不一樣了：重跑 node preview/2026-12-18_challenge/_build.js'); }
const AUD = JSON.parse(fs.readFileSync(path.join(root, 'audio/syl/aud.js'), 'utf8').match(/=\s*(\{.*\});?/s)[1]);
ALLW.forEach(e => { const A = AUD['word ' + e.toLowerCase()], f = A && path.join(root, 'audio/syl', A[0]); ok(!!A && fs.existsSync(f) && fs.statSync(f).size > 1500, '沒有音檔：' + e);
  ok(SYL[e].replace(/-/g, '') === e, '音節接起來不是原字：' + e); ok(SIM[e].length >= 5 && !SIM[e].some(x => also(x, e)), 'SIM 不夠或違反 ALSO：' + e); ok(!!WD[e] && !!WD[e][1] && !!WD[e][2], '沒有中文或圖：' + e); });

const layout = (tag) => p => p.evaluate(() => {
  const out = [], vw = innerWidth, vh = innerHeight, de = document.documentElement;
  if (de.scrollWidth > vw + 1 || de.scrollHeight > vh + 1 || document.body.scrollHeight > vh + 1) out.push('整頁超出畫面 ' + de.scrollWidth + '×' + de.scrollHeight);
  const pn = document.getElementById('pvstage').dataset.p, vis = el => { const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(el).visibility !== 'hidden' && !!el.offsetParent; };
  document.querySelectorAll('#pvapp *').forEach(el => { if (!vis(el)) return; const r = el.getBoundingClientRect(), cs = getComputedStyle(el), nm = el.id || el.className || el.tagName;
    if (el.classList.contains('back') || el.closest('.back') || el.id === 'pvsweep' || el.id === 'pvscope' || el.closest('#pvscope') || el.id === 'pvlock' || el.tagName === 'line') return;
    if (r.left < -1 || r.top < -1 || r.right > vw + 1 || r.bottom > vh + 1) out.push('超出畫面：' + nm);
    if ([...el.childNodes].some(c => c.nodeType === 3 && c.textContent.trim()) && parseFloat(cs.fontSize) < 20) out.push('字小於 20px：' + nm + ' ' + cs.fontSize);
    if (el.tagName === 'BUTTON' && r.height < 56) out.push('按鈕矮於 56px：' + nm + ' ' + Math.round(r.height));
    if (el.scrollWidth > el.clientWidth + 2 && cs.overflow !== 'visible' && el.id !== 'pvarena' && el.id !== 'pvbarw') out.push('內容被切掉：' + nm); });
  const hit = (a, b) => !(a.right <= b.left || b.right <= a.left || a.bottom <= b.top || b.bottom <= a.top);
  if (pn === 'play') { const ar = document.getElementById('pvarena').getBoundingClientRect();
    if (document.getElementById('pvplay').dataset.m === 'A') { const bl = [...document.querySelectorAll('.pvblip')].map(b => b.getBoundingClientRect()), co = document.getElementById('pvcoreA').getBoundingClientRect();
      bl.forEach((a, i) => { if (hit(a, co)) out.push('訊號蓋到中間'); if (a.left < ar.left || a.right > ar.right || a.top < ar.top || a.bottom > ar.bottom) out.push('訊號跑出雷達'); bl.forEach((b, j) => { if (j > i && hit(a, b)) out.push('兩個訊號重疊'); }); }); }
    else { const R = ['pvcoreB', 'pvcard', 'pvbtns'].map(i => document.getElementById(i).getBoundingClientRect()); if (hit(R[0], R[1]) || hit(R[1], R[2])) out.push('工作證跟上下重疊'); R.forEach(a => { if (a.left < ar.left || a.right > ar.right || a.top < ar.top || a.bottom > ar.bottom) out.push('玩法 B 超出框'); }); } }
  return out;
}).then(o => o.forEach(x => ok(false, tag + '：' + x)) || n++);

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM || undefined });
  const st = p => p.evaluate(() => window.__pv.st());
  const waitFor = (p, f, a, t = 15000) => p.waitForFunction(f, a, { timeout: t, polling: 50 });
  let run = 0;
  async function play(size, mode, plan, fast = true) {
    const [w, h, nm] = size, stn = run++ % 5 + 1, tag = `${nm} ${mode} 第${stn}站 ${plan}`;
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: true, deviceScaleFactor: 1 });
    await ctx.route(/^https?:/, r => r.abort());
    const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
    const shot = async s => { if (SHOT && fast) { fs.mkdirSync(SHOT, { recursive: true }); await p.screenshot({ path: path.join(SHOT, `${nm}_${mode}_${plan}_${s}.png`) }); } };
    await p.goto('file://' + path.join(dir, 'index.html') + `?m=${mode}&s=${stn}` + (fast ? '&fast=1' : '') + (plan === 'time' ? '&tq=1&tct=1' : ''));
    await layout(tag + ' 開始頁')(p); await shot('0開始');
    ok(await p.evaluate(() => document.getElementById('pvnote').getBoundingClientRect().top < 80), tag + '：預覽說明不在最上面');
    await p.click('#pvstart');
    const exp = [];
    for (let k = 0; k < 7; k++) {
      await waitFor(p, kk => { const s = window.__pv.st(); return s.p === 'play' && s.k === kk && s.open; }, k);
      await p.waitForTimeout(fast ? 120 : 500);
      const s = await st(p), q = s.qs[k], e = q.e;
      ok(q.o.length === 4 && new Set(q.o).size === 4 && q.o.includes(e), `${tag} 第${k + 1}題：選項不是 4 個不同的字或沒有正確答案`);
      ok(!q.o.some(x => x !== e && also(x, e)), `${tag} 第${k + 1}題：違反 ALSO（${q.o.join('、')}）`);
      ok(!!AUD['word ' + e.toLowerCase()], `${tag} 第${k + 1}題：沒有音檔 ${e}`);
      if (k < 6) ok(STN[stn - 1].includes(e), `${tag} 第${k + 1}題：不是這一站的字`); else ok(STN.slice(0, stn).flat().includes(e) && !!q.boss, `${tag} 第 7 題不是走過的站的字`);
      ok(await p.evaluate(t => t === 0 ? !!document.querySelector('#pvarena .pvsay') && !document.querySelector('#pvarena .pvpic') : !!document.querySelector('#pvarena .pvpic') && !document.querySelector('#pvarena .pvsay'), q.t), `${tag} 第${k + 1}題：題型畫面不對`);
      ok(!/[\u4e00-\u9fff]/.test(await p.evaluate(mm => mm === 'A' ? document.getElementById('pvblips').textContent : document.getElementById('pvcard').textContent + document.getElementById('pvqe').textContent, mode)), `${tag} 第${k + 1}題：選項有中文`);
      await layout(`${tag} 第${k + 1}題`)(p); if (k === 1) await shot('1題目');
      let want = 'ok'; if (plan === 'miss' && k === 2) want = 'pick'; if (plan === 'miss' && k === 4 && mode === 'B') want = 'pass'; if (plan === 'time' && k === 1) want = 'time';
      const tapBlip = async word => { const pt = await p.evaluate(wd => { const b = [...document.querySelectorAll('.pvblip')].find(x => x.dataset.e === wd), r = b.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2; return { x, y, hit: document.elementFromPoint(x, y) === b || b.contains(document.elementFromPoint(x, y)) }; }, word); ok(pt.hit, `${tag} 第${k + 1}題：手指點不到訊號`); await p.mouse.click(pt.x, pt.y); };
      const swipe = async right => { const r = await p.evaluate(() => { const b = document.getElementById('pvcard').getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2 }; }); await p.mouse.move(r.x, r.y); await p.mouse.down(); await p.mouse.move(r.x + (right ? 80 : -80), r.y, { steps: 3 }); await p.mouse.move(r.x + (right ? 180 : -180), r.y, { steps: 3 }); await p.mouse.up(); };
      if (want === 'time') { /* 不動，等時間到 */ }
      else if (mode === 'A') {
        if (k === 0) ok(await p.evaluate(() => document.querySelectorAll('.pvblip .pvscr').length > 0 || [...document.querySelectorAll('.pvblip')].every(b => b.classList.contains('full'))), `${tag}：訊號沒有一段一段解開`);
        await tapBlip(want === 'ok' ? e : q.o.find(x => x !== e));
      } else {
        const useSwipe = plan === 'all';
        for (let c = 0; c < 4; c++) {
          await waitFor(p, cc => window.__pv.st().card === cc && !!document.getElementById('pvcard'), c); await p.waitForTimeout(fast ? 60 : 260);
          const cw = await p.evaluate(() => document.getElementById('pvcard').dataset.e); ok(cw === q.o[c], `${tag} 第${k + 1}題：第 ${c + 1} 張工作證順序不對`);
          const isIt = cw === e;
          if (want === 'ok') { if (isIt) { useSwipe ? await swipe(true) : await p.click('#pvhire'); break; } useSwipe ? await swipe(false) : await p.click('#pvpass'); }
          else if (want === 'pick') { if (!isIt) { await p.click('#pvhire'); break; } await p.evaluate(() => 0); /* 第一張就是答案：改成放掉它 */ await p.click('#pvpass'); want = 'pass'; break; }
          else { if (isIt) { await p.click('#pvpass'); break; } await p.click('#pvpass'); }
        }
      }
      exp.push(want === 'ok' ? 1 : 0);
      if (want === 'ok') {
        await waitFor(p, kk => window.__pv.st().log[kk], k); const s2 = await st(p);
        ok(s2.log[k][0] === 1, `${tag} 第${k + 1}題：答對卻判錯`);
        ok(/＝ ＋\d+/.test(await p.textContent('#pvfb')), `${tag} 第${k + 1}題：沒有得分算式`); if (k === 3) await shot('2答對');
      } else {
        await waitFor(p, () => window.__pv.st().p === 'wrong');
        ok(await p.evaluate(() => document.getElementById('pvwnext').disabled), `${tag} 第${k + 1}題：綠底頁〔下一題〕一開始就能按`);
        const tx = await p.textContent('#pvwrong'), s2 = await st(p);
        ok(s2.log[k][0] === 0, `${tag} 第${k + 1}題：答錯卻判對`);
        ok(e.split(' ').every(x => tx.includes(x)) && tx.includes(WD[e][1]) && tx.includes(WD[e][2]), `${tag} 第${k + 1}題：綠底頁沒有正確答案（圖＋英文＋中文）`);
        ok(want === 'time' ? tx.includes('時間到') : want === 'pick' ? tx.includes('你選的') : tx.includes('放掉'), `${tag} 第${k + 1}題：綠底頁沒有寫原因`);
        ok(/rgb\(1[0-9], [5-9]\d, /.test(await p.evaluate(() => getComputedStyle(document.getElementById('pvwrong')).backgroundImage)), `${tag}：解說頁不是綠底`);
        await layout(`${tag} 第${k + 1}題 綠底頁`)(p); await shot('3答錯' + want);
        if (!fast) { await p.waitForTimeout(1200); ok(await p.evaluate(() => document.getElementById('pvwnext').disabled), `${tag}：還沒唸完〔下一題〕就亮了`); }
        await waitFor(p, () => !document.getElementById('pvwnext').disabled); await p.click('#pvwnext');
      }
    }
    const okN = exp.reduce((a, b) => a + b, 0);
    await waitFor(p, () => ['chest', 'res'].includes(window.__pv.st().p));
    let s = await st(p); ok((s.p === 'chest') === (okN >= 4), `${tag}：寶箱規則不對（答對 ${okN}）`);
    if (s.p === 'chest') { await layout(tag + ' 寶箱')(p); const before = s.pts; await p.click('.pvch >> nth=1'); s = await st(p); ok([100, 200, 300].includes(s.bonus) && s.pts === before + s.bonus, `${tag}：寶箱加分不對`); await shot('4寶箱'); await p.click('#pvchdone'); }
    await waitFor(p, () => window.__pv.st().p === 'res'); s = await st(p);
    const r = await p.evaluate(() => ({ ok: +document.getElementById('pvres').dataset.ok, pts: +document.getElementById('pvres').dataset.pts, tx: document.getElementById('pvnums').textContent, li: [...document.querySelectorAll('#pvlist span')].map(x => x.className === 'ok' ? 1 : 0) }));
    ok(r.ok === okN && s.ok === okN && r.tx.includes(okN + ' / 7') && r.tx.includes(Math.round(okN / 7 * 100) + '%'), `${tag}：結算答對數 ${r.ok} ≠ 實際 ${okN}`);
    ok(JSON.stringify(r.li) === JSON.stringify(exp), `${tag}：結算每一題對錯跟實際不一樣`);
    ok(r.pts === s.pts && r.tx.includes(String(s.pts)) && (okN > 0) === (s.pts > 0), `${tag}：結算積分不對`);
    await layout(tag + ' 結算')(p); await shot('5結算');
    ok(errs.length === 0, `${tag}：程式錯誤 ${errs[0]}`);
    await ctx.close();
  }
  for (const size of sizes) for (const mode of ['A', 'B']) for (const plan of ['all', 'miss', 'time']) await play(size, mode, plan);
  await play(sizes[0], 'A', 'miss', false); // 不快轉：真的等聲音（或保險計時），量「唸完才亮」
  await browser.close();
  console.log(fail ? `❌ ${fail} 項失敗／共 ${n} 項` : `✔ 0 失敗／共 ${n} 項`);
  process.exit(fail ? 1 : 0);
})();
