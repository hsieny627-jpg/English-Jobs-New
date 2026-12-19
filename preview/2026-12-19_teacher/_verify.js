// 量測：NODE_PATH=/opt/node22/lib/node_modules node preview/2026-12-19_teacher/_verify.js   （只印失敗項＋一行總結）
// 試聽頁：每顆按鈕都真的放出對的音檔（新的 ＝ 網站現在用的檔；舊的 ＝ 留在 au/ 的舊檔）、字 ≧ 20px、按鈕 ≧ 56px、不超出；網站三個鑰匙都換成新檔。
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path'), dir = __dirname, root = path.join(dir, '../..');
let fail = 0, n = 0; const ok = (c, m) => { n++; if (!c) { fail++; console.log('❌ ' + m); } };
const AUD = JSON.parse(fs.readFileSync(path.join(root, 'audio/syl/aud.js'), 'utf8').match(/=\s*(\{.*\});?/s)[1]);
const ev = JSON.parse(fs.readFileSync(path.join(root, 'evidence/teacher_fix.json'), 'utf8')), fix = JSON.parse(fs.readFileSync(path.join(root, 'audio/syl/_fix.json'), 'utf8'));
/* 12/19 第二次：TEA 改成高平 ➜ 兩個檔換成 fix_teacher2.py 做的（evidence/teacher_fix2.json）*/
const ev2 = JSON.parse(fs.readFileSync(path.join(root, 'evidence/teacher_fix2.json'), 'utf8')); ['word teacher', 'syl teacher 0'].forEach(k => { ev.new[k].file = ev2[k].file; const p = ev2[k]['量到 開頭➜結尾 Hz']; ok(ev2.ok && Math.abs(p[0] - p[1]) <= 12, k + ' 的 TEA 不是高平 ' + p); });
const KEYS = ['word teacher', 'syl teacher 0', 'syl teacher 1'], OLD = ['a2ea2238f7ff.mp3', '0317b0a3bac7.mp3', '88e4c51ec3ba.mp3'];
KEYS.forEach((k, i) => { const f = AUD[k] && AUD[k][0]; ok(f && f === ev.new[k].file && f !== OLD[i] && fs.existsSync(path.join(root, 'audio/syl', f)) && fs.statSync(path.join(root, 'audio/syl', f)).size > 1500, '網站的 ' + k + ' 沒有換成新檔');
  ok(!fs.existsSync(path.join(root, 'audio/syl', OLD[i])), '舊檔還在 audio/syl：' + OLD[i]); ok(k in fix, '_fix.json 沒有記 ' + k + '（重跑 _syl_audio.py 會被蓋回去）'); });
ok(ev.new['word teacher'].hear.toLowerCase().replace(/[^a-z]/g, '') === 'teacher', '新的整個字電腦聽寫不是 teacher');
['old_word_teacher.mp3', 'old_syl_teacher_0.mp3', 'old_syl_teacher_1.mp3', 'alt_word_teacher.mp3'].forEach(f => ok(fs.existsSync(path.join(dir, 'au', f)) && fs.statSync(path.join(dir, 'au', f)).size > 1500, '試聽頁少了 ' + f));
const html = fs.readFileSync(path.join(dir, 'index.html'), 'utf8'); ok(!/AudioContext|createOscillator/.test(html), '有音效'); ok(!/fetch\(|XMLHttpRequest|sendBeacon/.test(html), '試聽頁不可以連外');
(async () => {
  const browser = await chromium.launch();
  for (const [w, h, nm] of [[1180, 820, '橫'], [820, 1180, '直'], [1366, 1024, '大']]) { const p = await browser.newPage({ viewport: { width: w, height: h } }); const net = [];
    await p.route(/^https?:/, r => { net.push(r.request().url()); r.abort(); }); p.on('pageerror', e => ok(false, nm + ' 程式錯誤：' + e.message));
    await p.addInitScript(() => { window.__src = []; HTMLMediaElement.prototype.play = function () { window.__src.push(this.src); const a = this; setTimeout(() => { a.dispatchEvent(new Event('ended')); }, 30); return Promise.resolve(); }; });
    await p.goto('file://' + path.join(dir, 'index.html'));
    const btns = await p.$$eval('button', b => b.map(x => ({ src: x.dataset.src || '', key: x.dataset.key || '', seq: x.dataset.seq || '', seqkey: x.dataset.seqkey || '', h: x.getBoundingClientRect().height, t: x.textContent.trim() })));
    ok(btns.length >= 9 && btns.filter(b => /舊的/.test(b.t)).length >= 4 && btns.filter(b => /新的/.test(b.t)).length >= 4, nm + '：按鈕不齊 ' + btns.length);
    for (let i = 0; i < btns.length; i++) { const b = btns[i]; ok(b.h >= 56, nm + '：按鈕矮於 56px「' + b.t + '」' + Math.round(b.h)); await p.evaluate(() => { window.__src = []; }); await p.locator('button').nth(i).click(); await p.waitForTimeout(b.seq || b.seqkey ? 1300 : 80); const src = (await p.evaluate(() => window.__src)).map(s => s.split('/').slice(-2).join('/'));
      const want = b.src ? [b.src] : b.key ? ['syl/' + AUD[b.key][0]] : b.seq ? b.seq.split('|') : b.seqkey ? b.seqkey.split('|').map(k => 'syl/' + AUD[k][0]) : [];
      ok(want.length > 0 && JSON.stringify(src) === JSON.stringify(want), nm + '：「' + b.t + '」放的檔不對 ' + src + ' ≠ ' + want);
      want.forEach(f => ok(fs.existsSync(path.join(f.startsWith('syl/') ? path.join(root, 'audio') : dir, f)), nm + '：檔案不存在 ' + f)); }
    const lay = await p.evaluate(() => { const o = [], vw = innerWidth; if (document.documentElement.scrollWidth > vw + 1) o.push('整頁左右超出');
      document.querySelectorAll('body *').forEach(el => { const r = el.getBoundingClientRect(), cs = getComputedStyle(el); if (!r.width || !el.offsetParent) return; if (r.left < -1 || r.right > vw + 1) o.push('超出：' + (el.id || el.className || el.tagName));
        if ([...el.childNodes].some(c => c.nodeType === 3 && c.textContent.trim()) && parseFloat(cs.fontSize) < 20) o.push('字小於 20px：' + (el.id || el.className || el.tagName) + ' ' + cs.fontSize); }); return [...new Set(o)]; });
    n++; lay.forEach(x => ok(false, nm + '：' + x)); ok(net.length === 0, nm + '：連到外面 ' + net[0]);
    if (process.argv[2] === 'shot') await p.screenshot({ path: path.join(process.argv[3], 'tea_' + nm + '.png'), fullPage: true }); await p.close(); }
  await browser.close(); console.log((fail ? '❌ ' : '✅ ') + 'teacher 試聽頁：' + n + ' 項，' + fail + ' 失敗'); process.exit(fail ? 1 : 0);
})();
