// 產生 🌟 職業代表人物 heroes.html（2026-12-17，老師 2026-10-11 四-2 (3)）：node _build_heroes.js
// 資料 ＝ _heroes_data.js（短文、逐字中文、閱讀測驗、每一句事實的出處）；語音 ＝ audio/v（_voice.py，聽寫核對過）；字型抄 story.html。
// 規則：每篇 50～80 個英文字；每一句事實都有「打開原文核對過」的出處；每一句、每一題的正確答案都有音檔。不合 ➜ build 失敗。
const fs = require('fs'), path = require('path'), dir = __dirname;
const D = require('./_heroes_data.js');
const story = fs.readFileSync(path.join(dir, 'story.html'), 'utf8');
const font = story.match(/@font-face\{[^}]*\}/)[0];
const AUD = JSON.parse(fs.readFileSync(path.join(dir, 'audio', 'v', 'aud.js'), 'utf8').match(/=\s*(\{.*\});/s)[1]);
const VO = JSON.parse(fs.readFileSync(path.join(dir, 'evidence', 'voice.json'), 'utf8'));
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const bad = [];
const wc = h => h.s.reduce((n, s) => n + s.w.map(w => w[0]).join(' ').split(/\s+/).length, 0);
D.heroes.forEach(h => {
  const n = wc(h); if (n < 50 || n > 80) bad.push(h.id + ' 短文 ' + n + ' 個字（要 50～80）');
  h.s.forEach((s, i) => { if (!AUD['h ' + h.id + ' ' + i]) bad.push(h.id + ' 第 ' + (i + 1) + ' 句沒有音檔');
    if (!s.view && !s.f.length) bad.push(h.id + ' 第 ' + (i + 1) + ' 句沒有出處'); s.f.forEach(k => { if (!h.src[k] || !h.src[k].op || !h.src[k].url) bad.push(h.id + ' 第 ' + (i + 1) + ' 句的出處沒有打開原文核對'); });
    s.w.forEach(w => { if (!w[0] || !w[1]) bad.push(h.id + ' 第 ' + (i + 1) + ' 句有字沒有中文'); }); });
  if (!AUD['hl ' + h.id]) bad.push(h.id + ' 💡 沒有音檔');
  if (h.q.length !== 5) bad.push(h.id + ' 閱讀測驗不是 5 題');
  h.q.forEach((q, i) => { if (!AUD['ha ' + h.id + ' ' + i]) bad.push(h.id + ' 第 ' + (i + 1) + ' 題的答案沒有音檔'); if (q.o.length !== 4 || q.oz.length !== 4 || new Set(q.o).size !== 4) bad.push(h.id + ' 第 ' + (i + 1) + ' 題不是 4 個不同的選項');
    if (!h.s[q.ev]) bad.push(h.id + ' 第 ' + (i + 1) + ' 題沒有證據句'); if (/[\u4e00-\u9fff]/.test(q.q + q.o.join(''))) bad.push(h.id + ' 第 ' + (i + 1) + ' 題的題目或選項有中文'); });
});
if (VO.fail.length) bad.push('語音聽寫對不上：' + VO.fail.join('、'));
if (bad.length) { console.error('heroes.html 沒有產生：\n' + bad.join('\n')); process.exit(1); }

// 自己畫的簡單場景（不用真人照片）
const SCN = {
  ball: '<svg viewBox="0 0 320 180" aria-hidden="true"><rect width="320" height="180" rx="18" fill="#CFE8FF"/><path d="M0 120 Q160 70 320 120 V180 H0Z" fill="#6DBE6D"/><path d="M160 96 L226 140 L160 176 L94 140Z" fill="#D9A066"/><path d="M160 112 L204 140 L160 164 L116 140Z" fill="#6DBE6D"/><g fill="#fff" stroke="#1B2B4B" stroke-width="2"><rect x="152" y="90" width="16" height="10" rx="2"/><rect x="218" y="134" width="16" height="10" rx="2"/><rect x="86" y="134" width="16" height="10" rx="2"/><path d="M152 168 h16 v6 l-8 6 l-8 -6z"/></g><circle class="fly" cx="70" cy="46" r="15" fill="#fff" stroke="#1B2B4B" stroke-width="3"/><path class="fly" d="M61 36 q9 10 0 20 M79 36 q-9 10 0 20" fill="none" stroke="#CF3F55" stroke-width="2.5"/><g transform="translate(236 30)"><rect width="60" height="60" rx="6" fill="#fff" stroke="#1B2B4B" stroke-width="3"/><path d="M20 0v60M40 0v60M0 20h60M0 40h60" stroke="#1B2B4B" stroke-width="2"/><rect x="21" y="21" width="18" height="18" fill="#D9A520"/></g></svg>',
  stage: '<svg viewBox="0 0 320 180" aria-hidden="true"><rect width="320" height="180" rx="18" fill="#2B1B4B"/><path class="beam" d="M60 0 L20 150 H130Z" fill="#F7E9BE" opacity=".25"/><path class="beam" d="M260 0 L190 150 H300Z" fill="#F7E9BE" opacity=".25"/><path class="beam" d="M160 0 L110 150 H210Z" fill="#fff" opacity=".3"/><rect y="140" width="320" height="40" fill="#7A4A2A"/><rect y="140" width="320" height="6" fill="#A86B3C"/><g transform="translate(160 140) rotate(-62)"><rect x="-4" y="-4" width="50" height="9" rx="4" fill="#C9CED8" stroke="#1B2B4B" stroke-width="2"/><circle cx="54" cy="0" r="11" fill="#8C93A3" stroke="#1B2B4B" stroke-width="2"/></g><g fill="#D9A520"><circle cx="40" cy="30" r="3"/><circle cx="290" cy="50" r="3"/><circle cx="230" cy="24" r="2.5"/><circle cx="96" cy="60" r="2.5"/></g></svg>',
  court: '<svg viewBox="0 0 320 180" aria-hidden="true"><rect width="320" height="180" rx="18" fill="#DFF3E6"/><path d="M40 170 L90 70 H230 L280 170Z" fill="#2E9358"/><path d="M40 170 L90 70 H230 L280 170Z M160 70V170 M65 120H255" fill="none" stroke="#fff" stroke-width="3"/><path d="M52 112 H268" stroke="#1B2B4B" stroke-width="3"/><path d="M52 112 V86 H268 V112" fill="rgba(255,255,255,.55)" stroke="#1B2B4B" stroke-width="2"/><g class="fly" transform="translate(200 30) rotate(35)"><path d="M-12 -22 L12 -22 L6 4 H-6Z" fill="#fff" stroke="#1B2B4B" stroke-width="2.5"/><path d="M-4 -22 L-2 4 M4 -22 L2 4" stroke="#1B2B4B" stroke-width="1.5"/><circle cx="0" cy="9" r="7" fill="#D9A520" stroke="#1B2B4B" stroke-width="2.5"/></g><text x="34" y="46" font-size="30">🥈</text></svg>',
  dome: '<svg viewBox="0 0 320 180" aria-hidden="true"><rect width="320" height="180" rx="18" fill="#FFE9D6"/><path d="M30 130 Q160 10 290 130Z" fill="#fff" stroke="#1B2B4B" stroke-width="3"/><path d="M70 130 Q160 50 250 130 M110 130 Q160 80 210 130 M160 70V130" fill="none" stroke="#C9CED8" stroke-width="2"/><rect x="20" y="130" width="280" height="22" rx="4" fill="#D9692B" stroke="#1B2B4B" stroke-width="3"/><rect y="152" width="320" height="28" fill="#6DBE6D"/><g class="fly"><circle cx="250" cy="40" r="13" fill="#fff" stroke="#1B2B4B" stroke-width="3"/><path d="M242 32 q8 8 0 17 M258 32 q-8 8 0 17" fill="none" stroke="#CF3F55" stroke-width="2"/></g><g transform="translate(44 34)"><path d="M0 0h36v14a18 18 0 0 1-36 0z" fill="#D9A520" stroke="#1B2B4B" stroke-width="3"/><path d="M0 4h-8a8 8 0 0 0 10 12M36 4h8a8 8 0 0 1-10 12" fill="none" stroke="#1B2B4B" stroke-width="3"/><rect x="14" y="32" width="8" height="10" fill="#D9A520" stroke="#1B2B4B" stroke-width="2"/><rect x="6" y="42" width="24" height="7" rx="2" fill="#1B2B4B"/></g></svg>',
};
const H = D.heroes.map(h => ({ id: h.id, en: h.en, zh: h.zh, job: h.job, jobZh: h.jobZh, ic: h.ic, scene: h.scene, c: h.c, bg: h.bg, theme: h.theme, lesson: h.lesson, n: wc(h),
  s: h.s.map(s => ({ w: s.w, zh: s.zh })), q: h.q.map(q => ({ q: q.q, qz: q.qz, o: q.o, oz: q.oz, ev: q.ev, ev2: q.ev2 })), src: h.src }));
// 老師看板登記用：題組代號、題目清單
fs.writeFileSync(path.join(dir, 'evidence', 'heroes_bank.json'), JSON.stringify({ note: '🌟 職業代表人物 閱讀測驗（heroes.html）：成績代號 g年級gm_job-h-人物（m:q，一筆 5 題；題庫第幾題 ＝ 第幾題）',
  sets: D.heroes.map(h => ({ set: 'g*gm_job-h-' + h.id, name: '💼 職業單字｜🌟 代表人物 ' + h.zh + ' 閱讀測驗', qs: h.q.map(q => ({ k: 'q', kn: '📖 閱讀測驗', q: q.q + '（' + q.qz + '）', o: q.o, say: q.say || q.o[0], ev: h.s[q.ev].w.map(w => w[0]).join(' ') })) })) }, null, 1) + '\n');

const html = `<!DOCTYPE html>
<html lang="zh-Hant">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>🌟 職業代表人物｜英語短文動畫＋閱讀測驗</title>
<style>
*{font-variant-ligatures:none;font-feature-settings:"liga" 0,"clig" 0;box-sizing:border-box}
${font}
:root{--navy:#1B2B4B;--soft:#4F5B76;--line:#DFE4EE;--tint:#F4F6FA;--gold:#D9A520;--gold2:#F7E9BE;--goldt:#8A6408;--r:20px;--sh:0 1px 2px rgba(27,43,75,.06),0 8px 24px rgba(27,43,75,.08);
--t1:clamp(30px,calc(18px + 2.2vw),52px);--t2:clamp(22px,calc(14px + 1.1vw),30px);--t3:clamp(22px,calc(14px + .8vw),26px);--big:clamp(26px,calc(15px + 1.6vw),40px);--en:clamp(34px,calc(16px + 3.2vw),64px)}
body{margin:0;background:#fff;color:var(--navy);font-family:"PingFang TC","Noto Sans TC","Microsoft JhengHei",sans-serif;font-size:var(--t2);line-height:1.45;-webkit-text-size-adjust:100%;overflow-x:hidden}
.en{font-family:'AndikaEmbed',"PingFang TC",sans-serif}
button{font-family:inherit;color:inherit;font-size:inherit;-webkit-tap-highlight-color:transparent}
.app{max-width:1500px;margin:0 auto;padding:8px 16px 32px}
.top{display:flex;justify-content:space-between;align-items:center;gap:8px;min-height:64px;flex-wrap:wrap}
[hidden]{display:none!important}
.pill{display:inline-flex;align-items:center;gap:8px;min-height:56px;padding:0 18px;border-radius:16px;border:2px solid var(--line);background:#fff;color:var(--navy);font-size:var(--t3);font-weight:700;text-decoration:none;box-shadow:var(--sh);cursor:pointer}
.scr{display:none}.scr.on{display:block;animation:fadein .35s ease}
@keyframes fadein{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}
h1{font-size:var(--t1);line-height:1.2;margin:8px 0;text-align:center}
.one{font-size:var(--t2);color:var(--soft);text-align:center;margin:0 0 16px}
.go{display:inline-flex;align-items:center;justify-content:center;gap:8px;min-height:72px;padding:8px 32px;border-radius:18px;border:0;background:var(--navy);color:#fff;font-size:var(--big);font-weight:700;cursor:pointer;box-shadow:0 4px 0 #0E1A31,var(--sh)}
.go:active{transform:translateY(3px);box-shadow:0 1px 0 #0E1A31}
.go:disabled{background:#B7BFCF;box-shadow:none;cursor:default}
.go.gold{background:var(--gold);color:var(--navy);box-shadow:0 4px 0 #A57A10,var(--sh)}
.go:disabled,.go.gold:disabled{background:#C9CFDB;color:#fff;box-shadow:none;cursor:default}
.b2{display:inline-flex;align-items:center;justify-content:center;gap:6px;min-height:64px;min-width:64px;padding:6px 18px;border-radius:18px;border:2px solid var(--navy);background:#fff;color:var(--navy);font-size:var(--t3);font-weight:700;cursor:pointer}
.b2.on{background:var(--gold2);border-color:var(--gold)}
.b2:disabled{opacity:.35;cursor:default}
.bar{display:flex;justify-content:center;align-items:center;gap:12px;flex-wrap:wrap;margin-top:12px}
/* 人物選單 */
.menu{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:16px}
.hc{display:flex;flex-direction:column;align-items:center;gap:6px;padding:12px;border-radius:24px;border:3px solid var(--c);background:var(--b);cursor:pointer;text-align:center;box-shadow:var(--sh);min-height:56px}
.hc:active{transform:scale(.98)}
.hc svg{width:100%;height:auto;border-radius:16px;display:block}
.hc .nz{font-size:var(--big);font-weight:700;line-height:1.2}
.hc .ne{font-size:var(--t2);font-weight:700;color:var(--c)}
.hc .jb{font-size:var(--t3)}
.hc .th{font-size:var(--t3);font-weight:700;padding:2px 12px;border-radius:999px;background:#fff;border:2px solid var(--c)}
.hc .st{font-size:var(--t3);color:var(--goldt);font-weight:700;min-height:1.4em}
.hc{position:relative}
.hc.lk{cursor:not-allowed}.hc.lk>*:not(.hlk){opacity:.28;filter:grayscale(1)}
.hc .hlk{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;border-radius:21px;color:#1B2B4B}
.hc .hlk i{font-style:normal;font-size:clamp(64px,9vw,110px);line-height:1}
.hc .hlk b{font-size:var(--t2);background:#fff;border:3px solid #1B2B4B;border-radius:16px;padding:4px 14px}
.hc .hlk small{max-width:94%;font-size:var(--t3);font-weight:700;background:#fff;border-radius:12px;padding:2px 10px}
.note{font-size:var(--t3);color:var(--soft);text-align:center;margin:16px auto 0;max-width:1000px}
/* 短文動畫 */
.shead{display:flex;align-items:center;justify-content:space-between;gap:12px;font-size:var(--t3);font-weight:700}
.shead .who{display:flex;align-items:center;gap:8px;font-size:var(--t2)}
.dots{display:flex;gap:6px;justify-content:center;flex-wrap:wrap;margin:6px 0}
.dots i{width:22px;height:10px;border-radius:5px;background:var(--line)}.dots i.done{background:var(--c)}.dots i.now{background:var(--gold);width:36px}
.stage{display:grid;grid-template-columns:minmax(0,300px) minmax(0,1fr);gap:16px;align-items:center;margin-top:4px}
.stage svg{width:100%;height:auto;display:block;border-radius:18px;box-shadow:var(--sh)}
.fly{animation:fly 2.4s ease-in-out infinite}
@keyframes fly{50%{transform:translate(8px,-8px)}}
.beam{animation:beam 3s ease-in-out infinite}
@keyframes beam{50%{opacity:.5}}
.sbox{border-radius:24px;border:3px solid var(--c);background:var(--b);padding:16px 12px;min-height:240px;display:flex;flex-direction:column;justify-content:center}
.sent{display:flex;flex-wrap:wrap;justify-content:center;gap:10px 18px}
.tk{display:flex;flex-direction:column;align-items:center;padding:2px 6px;border-radius:14px;border:3px solid transparent;transition:transform .15s,background .15s}
.tk b{font-family:'AndikaEmbed',sans-serif;font-size:var(--en);line-height:1.3;font-weight:700;white-space:nowrap}
.tk small{font-size:var(--t3);font-weight:700;color:var(--soft);line-height:1.2;white-space:nowrap}
.tk.hi{background:#FFF3C4;border-color:var(--gold);transform:scale(1.1)}
.tk.hi small{color:var(--goldt)}
.tk.was b{color:var(--c)}
.szh{text-align:center;font-size:var(--big);font-weight:700;margin-top:12px;min-height:1.5em;opacity:0;transition:opacity .4s}
.szh.on{opacity:1}
.wait{font-size:var(--t3);color:var(--soft);text-align:center;min-height:1.5em;margin-top:4px}
/* 我學到什麼、全文 */
.lesson{max-width:1100px;margin:0 auto;border-radius:24px;border:4px dashed var(--gold);background:#FFFBEF;padding:20px 12px;text-align:center}
.lesson .k{font-size:var(--t2);font-weight:700;color:var(--goldt);margin-top:8px}
.full{max-width:1200px;margin:0 auto;display:flex;flex-direction:column;gap:8px}
.fl{display:block;width:100%;text-align:left;border-radius:16px;border:2px solid var(--line);background:#fff;padding:8px 16px;cursor:pointer;min-height:56px}
.fl b{display:block;font-family:'AndikaEmbed',sans-serif;font-size:var(--big);line-height:1.25}
.fl small{font-size:var(--t3);color:var(--soft)}
.fl.on{border-color:var(--gold);background:#FFF8E1}
/* 閱讀測驗 */
.qhd{display:flex;justify-content:space-between;align-items:center;gap:8px;font-size:var(--t3);font-weight:700}
.qsc{display:inline-flex;gap:6px;align-items:center;padding:4px 16px;border-radius:999px;background:var(--navy);color:#fff}.qsc b{color:var(--gold);font-size:1.2em}
.qtime{position:relative;height:28px;border-radius:14px;background:var(--tint);border:2px solid var(--line);overflow:hidden;max-width:1000px;margin:8px auto}
.qtime i{position:absolute;left:0;top:0;bottom:0;width:100%;background:linear-gradient(90deg,#2E9358,#D9A520)}
.qtime.low i{background:linear-gradient(90deg,#CF3F55,#D9692B)}
.qtime b{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font-size:22px;line-height:1}
.qq{text-align:center;margin:8px 0}
.qq b{display:block;font-family:'AndikaEmbed',sans-serif;font-size:var(--en);line-height:1.2}
.qq small{font-size:var(--t3);color:var(--soft)}
.opts{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;max-width:1100px;margin:0 auto}
.opt{display:flex;flex-direction:column;align-items:center;justify-content:center;min-height:96px;border-radius:var(--r);border:3px solid var(--line);background:#fff;box-shadow:var(--sh);cursor:pointer;padding:8px 12px;text-align:center}
.opt b{font-family:'AndikaEmbed',sans-serif;font-size:var(--big);line-height:1.2}
.opt small{font-size:var(--t3);color:var(--soft)}
.opt.ok{border-color:#2E9358;background:#E9F7EE}.opt.no{border-color:#CF3F55;background:#FBE8EB}
.opt[disabled]{cursor:default}
.qfb{min-height:48px;text-align:center;font-size:var(--t2);font-weight:700;margin-top:8px;color:var(--goldt)}
.wrong{background:#E3F4E8;border:4px solid #2E9358;border-radius:24px;padding:16px 12px;color:#123D22;text-align:center}
.wrong h2{font-size:var(--big);margin:0 0 4px}
.wrong .wq b{font-size:var(--big)}.wrong .wq small{font-size:var(--t3)}
.wrong .ev .s2{margin-top:10px;padding-top:8px;border-top:2px dashed #9CCFAE}
.wrong .you{font-size:var(--t2);min-height:1.5em}
.wrong .you s{text-decoration:none;font-family:'AndikaEmbed',sans-serif;font-weight:700;color:#B3261E;background:#FBE8EB;border:2px solid #CF3F55;border-radius:12px;padding:0 12px}
.wrong .ans{font-family:'AndikaEmbed',sans-serif;font-size:var(--en);font-weight:700;line-height:1.2;color:var(--navy);background:#fff;border-radius:18px;padding:6px 16px;display:inline-block;margin:4px 0}
.wrong .ansz{font-size:var(--t2);font-weight:700}
.wrong .evt{font-size:var(--t2);font-weight:700;margin-top:10px}
.wrong .ev{background:#fff;border-radius:18px;padding:10px;margin-top:6px}
.wrong .ev .tk b{font-size:clamp(28px,calc(14px + 2.4vw),48px)}
.res{text-align:center}
.cbig{font-size:clamp(64px,12vw,120px);font-weight:700;color:var(--goldt);line-height:1}
.stars{font-size:56px;letter-spacing:8px;line-height:1.2}.stars i{font-style:normal;color:#D5DAE4}.stars i.on{color:var(--gold)}
.row{display:flex;justify-content:center;gap:12px;flex-wrap:wrap;margin:12px 0}
.row div{padding:8px 20px;border-radius:18px;background:var(--tint);border:2px solid var(--line);font-size:var(--t2);font-weight:700}
.row .up{background:#E9F7EE;border-color:#2E9358;color:#1F7A44}
.sent2{min-height:56px;font-size:var(--t2);font-weight:700;margin:8px 0}
#mlog{min-height:56px;display:flex;justify-content:center;margin:8px 0}
/* 出處 */
.srct{width:100%;border-collapse:collapse;font-size:22px;line-height:1.4}
.srct th,.srct td{border:2px solid var(--line);padding:8px 10px;vertical-align:top;text-align:left}
.srct th{background:var(--tint)}
.srct .qt{font-family:'AndikaEmbed',sans-serif}
.srct a{display:inline-flex;align-items:center;min-height:56px;padding:0 12px;border-radius:12px;border:2px solid var(--navy);font-weight:700;text-decoration:none;color:var(--navy)}
.srcw{overflow-x:auto}
@media (max-width:999px){.menu{grid-template-columns:repeat(2,minmax(0,1fr))}.stage{grid-template-columns:minmax(0,1fr)}.stage svg{max-width:300px;margin:0 auto}.sbox{min-height:200px}}
@media (max-width:600px){.app{padding:4px 8px 24px}.menu{gap:8px}.opts{gap:8px}.opt{min-height:84px;padding:4px}.go{min-height:60px;padding:8px 18px}.b2{min-height:56px;padding:4px 10px}.stage svg{max-width:200px}.tk{padding:0 2px}.sent{gap:6px 8px}}
@media (max-height:860px) and (min-width:1000px){.wrong{padding:8px 12px}.wrong h2{margin:0;font-size:var(--t2)}.wrong .ans{font-size:var(--big);padding:2px 16px}.wrong .evt{margin-top:4px}.wrong .ev{padding:4px 8px;margin-top:2px}.wrong .ev .tk b{font-size:30px;line-height:1.2}.wrong .ev .s2{margin-top:4px;padding-top:4px}.wrong .bar{margin-top:6px}.wrong .ev .sent{gap:2px 14px}.stage{grid-template-columns:minmax(0,240px) minmax(0,1fr)}.sbox{min-height:200px}h1{margin:0}}
@media (min-width:1600px){:root{--t2:32px;--t3:26px;--big:44px;--t1:56px;--en:72px}.stage{grid-template-columns:minmax(0,420px) minmax(0,1fr)}.sent{gap:14px 30px}.opt{min-height:120px}}
@media (prefers-reduced-motion:reduce){*{animation:none!important;transition:none!important}}
</style>
</head>
<body>
<main class="app">
<div class="top"><a class="pill homeln" href="index.html">🏠 首頁</a><button class="pill" id="tomenu" hidden>👥 換一位人物</button><button class="pill" id="tosrc">📚 出處（給老師看）</button></div>

<section class="scr on" id="menu">
 <h1>🌟 職業代表人物</h1>
 <p class="one">選一位 ➜ 📖 讀英文短文 ➜ 💡 我學到什麼 ➜ 📝 5 題閱讀測驗</p>
 <div id="mlog"></div>
 <div class="menu" id="cards"></div>
 <p class="note">每一句話都查過出處（按右上角〔📚 出處〕）。圖是自己畫的，不是照片。</p>
</section>

<section class="scr" id="story">
 <div class="shead"><span class="who" id="who"></span><span id="cnt"></span></div>
 <div class="dots" id="dots"></div>
 <div class="stage"><div id="scene"></div>
  <div class="sbox" id="sbox"><div class="sent" id="sent"></div><div class="szh" id="szh"></div></div></div>
 <div class="wait" id="wait"></div>
 <div class="bar"><button class="b2" id="prev">◀ 上一句</button><button class="b2" id="pause">⏸ 暫停</button><button class="b2" id="again">🔁 再一次</button><button class="b2" id="slow">🐢 慢速</button><button class="go gold" id="nexts" disabled>下一句 ▶</button></div>
</section>

<section class="scr" id="lesson">
 <h1>💡 我學到什麼</h1>
 <div class="lesson" id="lbox"></div>
 <div class="bar"><button class="b2" id="lsay">🔊 再聽一次</button><button class="b2" id="tofull">📖 再看一次全文</button><button class="go gold" id="toquiz">📝 開始 5 題閱讀測驗 ▶</button></div>
</section>

<section class="scr" id="full">
 <h1 id="fullt"></h1>
 <p class="one">👆 點一句 ＝ 再聽一次</p>
 <div class="full" id="fulls"></div>
 <div class="bar"><button class="go gold" id="toquiz2">📝 開始 5 題閱讀測驗 ▶</button></div>
</section>

<section class="scr" id="quiz">
 <div class="qhd"><span id="qn"></span><span class="qsc">⚡ <b id="qpts">0</b></span></div>
 <div class="qtime" id="qtime"><i id="qbar"></i><b id="qsec">15</b></div>
 <div class="qq"><b id="qe"></b><small id="qz"></small></div>
 <div class="opts" id="opts"></div>
 <div class="qfb" id="qfb" aria-live="polite"></div>
</section>

<section class="scr" id="wrong">
 <div class="wrong">
  <h2 id="wt"></h2>
  <div class="wq"><b class="en" id="wq"></b> <small id="wqz"></small></div>
  <div class="you" id="wyou"></div>
  <h2>✅ 正確答案</h2>
  <div><span class="ans" id="wans"></span></div><div class="ansz" id="wansz"></div>
  <div class="evt">📖 短文裡的證據（第 <span id="wevn"></span> 句）</div>
  <div class="ev"><div class="sent" id="wev"></div><div class="ansz" id="wevz"></div><div class="s2" id="wev2b" hidden><div class="sent" id="wev2"></div><div class="ansz" id="wev2z"></div></div></div>
  <div class="bar"><button class="b2" id="wsay">🔊 再聽一次</button><button class="go" id="wnext" disabled>▶ 下一題</button></div>
 </div>
</section>

<section class="scr res" id="res">
 <h1 id="rt"></h1>
 <div class="cbig" id="rp">0</div>
 <div class="stars" id="rs"></div>
 <div class="row" id="rrow"></div>
 <div class="sent2" id="rsent"></div>
 <div class="bar"><button class="b2" id="reread">📖 再讀一次短文</button><button class="b2" id="requiz">🔁 再測驗一次</button><button class="go gold" id="rmenu">👥 換一位人物 ▶</button></div>
</section>

<section class="scr" id="src">
 <h1>📚 出處：每一句話是哪裡查到的</h1>
 <p class="one">全部打開原文核對過；查不到可靠原文的說法沒有放進短文。</p>
 <div id="srcs"></div>
</section>
</main>
<script src="audio/v/aud.js"></script>
<script src="score-url.js"></script>
<script src="_score_game.js"></script>
<script>
const H=${JSON.stringify(H)};
const SCN=${JSON.stringify(SCN)};
const $=id=>document.getElementById(id);
const CT=15;
let h=null,si=0,heard=[],slow=false,paused=false,au=null,tok=0,raf=0,cur=null,safe=0;
let qi=0,qOrd=[],qLog=[],qPts=0,qOk=0,qStreak=0,qT0=0,qTm=0,qOpen=false,qSec=0,qSent=false,qEnd=false,qRun=0;
function esc(s){return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')}
function lsGet(k,d){try{const v=JSON.parse(localStorage.getItem(k)||'null');return v==null?d:v}catch(e){return d}}
function lsPut(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}
function shuffle(a){a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
function show(id){if(id!=='quiz'&&id!=='wrong'&&id!=='res'){clearInterval(qTm);qOpen=false;qRun++}document.querySelectorAll('.scr').forEach(s=>s.classList.toggle('on',s.id===id));document.body.dataset.s=id;$('tomenu').hidden=id==='menu';window.scrollTo(0,0)}
/* ── 聲音：錄好的檔（audio/v）；唸到哪個字亮到哪（照每個字的長度分時間）；放不出來 ➜ 裝置語音 ── */
function halt(){tok++;cancelAnimationFrame(raf);clearTimeout(safe);try{if(au){au.onended=null;au.onerror=null;au.pause()}}catch(e){}try{speechSynthesis.cancel()}catch(e){}cur=null}
function toks(w){return w.map(x=>'<span class="tk"><b>'+esc(x[0])+'</b><small>'+esc(x[1])+'</small></span>').join('')}
function wt(t){return Math.max(2,t.replace(/[^A-Za-z]/g,'').length+3*t.replace(/[^0-9]/g,'').length)+(/[.,]/.test(t)?2:0)}
function play(key,text,els,done){halt();const my=tok,A=(window.VAUD||{})[key],rate=slow?.7:1;let fin=false;
 const end=()=>{if(fin||my!==tok)return;fin=true;clearTimeout(safe);cancelAnimationFrame(raf);if(els)els.forEach(e=>{e.classList.remove('hi');e.classList.add('was')});cur=null;if(done)done()};
 const W=els?els.map(e=>wt(e.firstChild.textContent)):[],sum=W.reduce((a,b)=>a+b,0)||1;
 const mark=f=>{if(!els)return;let acc=0,k=els.length-1;for(let i=0;i<W.length;i++){acc+=W[i]/sum;if(f<acc){k=i;break}}els.forEach((e,i)=>{e.classList.toggle('hi',i===k);if(i<k)e.classList.add('was')})};
 const fb=()=>{if(my!==tok||fin)return;try{const u=new SpeechSynthesisUtterance(text);u.lang='en-US';u.rate=slow?.6:.85;u.onend=end;u.onerror=end;speechSynthesis.speak(u)}catch(e){}
  const t0=Date.now(),d=Math.max(1500,text.length*90/rate);const step=()=>{if(my!==tok||fin)return;const f=(Date.now()-t0)/d;if(f>=1){end();return}mark(f);raf=requestAnimationFrame(step)};step()};
 if(!A){fb();return}
 const dur=A[1];safe=setTimeout(end,dur/rate*1000+4000);cur={end,dur};
 try{if(!au)au=new Audio();au.onerror=fb;au.onended=end;au.src='audio/v/'+A[0];au.playbackRate=rate;const p=au.play();if(p&&p.catch)p.catch(fb);
  const step=()=>{if(my!==tok||fin)return;const d=au.duration&&isFinite(au.duration)?au.duration:dur;mark(Math.min(.999,Math.max(0,(au.currentTime-.1)/Math.max(.2,d-.25))));raf=requestAnimationFrame(step)};step()}catch(e){fb()}}
/* ── 人物選單 ── */
/* 📌 老師的任務（2026-12-18）：有任務正在進行、沒開這一位 ＝ 🔒（_score_game.js 的 SCGM.lockOf；沒登入 ＝ 不鎖）。鎖的是整位人物（短文＋測驗）。 */
function hLock(x){return SCGM.lockOf('gm_job-h-'+x.id)}
function menu(){halt();show('menu');const B=lsGet('hero_best',{});
 $('cards').innerHTML=H.map((x,i)=>'<button class="hc" data-i="'+i+'" style="--c:'+x.c+';--b:'+x.bg+'">'+SCN[x.scene]+'<span class="nz">'+x.ic+' '+x.zh+'</span><span class="ne en">'+x.en+'</span><span class="jb"><span class="en">'+x.job+'</span>・'+x.jobZh+'</span><span class="th">'+x.theme+'</span><span class="st">'+(B[x.id]?'🏁 最高 '+B[x.id].p+' 分・答對 '+B[x.id].ok+' / 5':'📖 '+x.n+' 個英文字')+'</span>'+(hLock(x)?'<span class="hlk"><i>🔒</i><b>老師 還沒 開放</b><small>'+hLock(x).txt+'</small></span>':'')+'</button>').join('');
 [...$('cards').children].forEach((b,i)=>{if(hLock(H[i])){b.classList.add('lk');b.setAttribute('aria-disabled','true')}});
 SCGM.mount($('mlog'))}
function open(i){if(hLock(H[i])){menu();return}h=H[i];si=0;heard=[];paused=false;document.documentElement.style.setProperty('--c',h.c);document.documentElement.style.setProperty('--b',h.bg);
 $('who').innerHTML=h.ic+' <span class="en">'+h.en+'</span> '+h.zh;$('scene').innerHTML=SCN[h.scene];show('story');sent()}
/* ── 短文動畫：一句一句出現、自動唸、唸完才能下一句 ── */
function sent(){const s=h.s[si];$('cnt').textContent='第 '+(si+1)+' / '+h.s.length+' 句';
 $('dots').innerHTML=h.s.map((x,i)=>'<i class="'+(i<si?'done':i===si?'now':'')+'"></i>').join('');
 $('sent').innerHTML=toks(s.w);$('szh').textContent=s.zh;$('szh').classList.toggle('on',!!heard[si]);
 $('prev').disabled=si===0;$('nexts').textContent=si<h.s.length-1?'下一句 ▶':'💡 我學到什麼 ▶';paused=false;$('pause').textContent='⏸ 暫停';sayS()}
function sayS(){const my=si;$('nexts').disabled=!heard[si];$('wait').textContent=heard[si]?'':'👂 聽完這一句，才能按下一句';
 play('h '+h.id+' '+si,h.s[si].w.map(w=>w[0]).join(' '),[...$('sent').children],()=>{if(my!==si)return;heard[si]=true;$('nexts').disabled=false;$('szh').classList.add('on');$('wait').textContent=''})}
function pause(){if(!au||!cur)return;paused=!paused;$('pause').textContent=paused?'▶ 繼續':'⏸ 暫停';
 if(paused){clearTimeout(safe);try{au.pause()}catch(e){}}else{const c=cur;safe=setTimeout(c.end,Math.max(0,c.dur-(au.currentTime||0))/(slow?.7:1)*1000+4000);try{const p=au.play();if(p&&p.catch)p.catch(c.end)}catch(e){c.end()}}}
/* ── 我學到什麼、全文 ── */
function lesson(){halt();show('lesson');const L=h.lesson;$('lbox').innerHTML='<div class="sent" id="lsent">'+toks(L.w)+'</div><div class="szh on">'+L.zh+'</div><div class="k">'+h.ic+' '+h.zh+'：'+L.k+'</div>';sayL()}
function sayL(){play('hl '+h.id,h.lesson.en,[...$('lsent').children])}
function full(){halt();show('full');$('fullt').innerHTML=h.ic+' <span class="en">'+h.en+'</span>';
 $('fulls').innerHTML=h.s.map((s,i)=>'<button class="fl" data-i="'+i+'"><b>'+esc(s.w.map(w=>w[0]).join(' '))+'</b><small>'+esc(s.zh)+'</small></button>').join('')}
/* ── 📝 閱讀測驗：5 題、每題 15 秒；答對 100 ＋ 速度（剩幾秒 ÷ 15 × 900）＋ 連對 × 20；正確率只看對錯 ── */
function quiz(){halt();qRun++;qEnd=false;qi=0;qOrd=shuffle([0,1,2,3,4]);qLog=[];qPts=0;qOk=0;qStreak=0;qSec=0;qSent=false;show('quiz');qRender()}
function qRender(){const k=qOrd[qi],q=h.q[k];qOpen=true;$('qn').textContent=h.ic+' '+h.zh+'・第 '+(qi+1)+' / 5 題';$('qpts').textContent=qPts;$('qe').textContent=q.q;$('qz').textContent=q.qz;
 $('opts').innerHTML=shuffle([0,1,2,3]).map(j=>'<button class="opt" data-j="'+j+'"'+(j===0?' data-ok="1"':'')+'><b>'+esc(q.o[j])+'</b><small>'+esc(q.oz[j])+'</small></button>').join('');
 $('qfb').textContent='';$('qbar').style.width='100%';$('qsec').textContent=CT;$('qtime').classList.remove('low');clearInterval(qTm);qT0=Date.now();qTm=setInterval(qTick,100)}
function qTick(){const left=Math.max(0,CT-(Date.now()-qT0)/1000);$('qbar').style.width=(left/CT*100)+'%';$('qsec').textContent=Math.ceil(left);$('qtime').classList.toggle('low',left<=5);if(left<=0)qAns(null)}
function qAns(btn){if(!qOpen)return;qOpen=false;clearInterval(qTm);const k=qOrd[qi],sec=Math.min(CT,(Date.now()-qT0)/1000),left=CT-sec,ok=!!btn&&btn.dataset.j==='0';qSec+=sec;
 document.querySelectorAll('.opt').forEach(b=>b.disabled=true);
 qLog[qi]=[ok?1:0,!btn?-1:+btn.dataset.j,Math.round(sec*10)/10,btn&&sec<1?1:0,ok?Math.round(left/CT*1000)/1000:0,k];
 if(ok){qOk++;qStreak++;const sp=Math.round(left/CT*900),st=qStreak*20,add=100+sp+st;qPts+=add;btn.classList.add('ok');$('qpts').textContent=qPts;
  $('qfb').textContent='✅ 答對　100 ＋ ⚡ 速度 '+sp+' ＋ 🔥 連對 '+st+' ＝ ＋'+add;const my=qi,run=qRun;play('ha '+h.id+' '+k,h.q[k].o[0],null,()=>{});setTimeout(()=>{if(my===qi&&run===qRun&&document.body.dataset.s==='quiz')qNext()},1700)}
 else{qStreak=0;if(btn)btn.classList.add('no');{const run=qRun;setTimeout(()=>{if(run===qRun&&document.body.dataset.s==='quiz')qWrong(btn?+btn.dataset.j:-1)},btn?450:50)}}}
function qWrong(j){const k=qOrd[qi],q=h.q[k],s=h.s[q.ev];show('wrong');$('wt').textContent=j<0?'⏰ 時間到！回短文找答案':'👀 回短文找答案';
 $('wyou').innerHTML=j<0?'':'你選的：<s>'+esc(q.o[j])+' ✖</s> ＝ '+esc(q.oz[j]);$('wans').textContent=q.o[0];$('wansz').textContent=q.oz[0];
 $('wq').textContent=q.q;$('wqz').textContent=q.qz;$('wevn').textContent=q.ev2!=null?(q.ev+1)+'、'+(q.ev2+1):q.ev+1;$('wev').innerHTML=toks(s.w);$('wevz').textContent=s.zh;$('wev2b').hidden=q.ev2==null;if(q.ev2!=null){$('wev2').innerHTML=toks(h.s[q.ev2].w);$('wev2z').textContent=h.s[q.ev2].zh}$('wnext').disabled=true;$('wnext').textContent=qi<4?'▶ 下一題':'▶ 看成績';wSay(true)}
function wSay(first){const k=qOrd[qi],q=h.q[k],my=qi;play('ha '+h.id+' '+k,q.o[0],null,()=>{if(my!==qi)return;setTimeout(()=>{if(my!==qi||document.body.dataset.s!=='wrong')return;
 play('h '+h.id+' '+q.ev,h.s[q.ev].w.map(w=>w[0]).join(' '),[...$('wev').children],()=>{if(my!==qi)return;if(q.ev2==null){$('wnext').disabled=false;return}play('h '+h.id+' '+q.ev2,h.s[q.ev2].w.map(w=>w[0]).join(' '),[...$('wev2').children],()=>{if(my===qi)$('wnext').disabled=false})})},350)})}
function qNext(){halt();if(qi<4){qi++;show('quiz');qRender();return}if(qEnd)return;qEnd=true;qRes()}
function qSend(){if(qSent||!SCGM.id())return qSent;qSent=SCGM.send({set:'gm_job-h-'+h.id,name:'職業單字・🌟 代表人物 '+h.zh+' 閱讀測驗',m:'q',qs:qLog,raw:qPts,sec:qSec});return qSent}
function qRes(){show('res');const B=lsGet('hero_best',{}),old=B[h.id]||null,stars=qOk>=5?3:qOk>=4?2:qOk>=2?1:0,tot=SCGM.pts(qPts);
 $('rt').textContent=qOk===5?'🏆 全對！你讀懂 '+h.zh+' 的故事了':'📝 '+h.zh+' 閱讀測驗完成';$('rp').textContent=qPts;
 $('rs').innerHTML=[1,2,3].map(i=>'<i'+(i<=stars?' class="on"':'')+'>★</i>').join('');
 $('rrow').innerHTML='<div>✔ 答對 '+qOk+' / 5</div>'+(old?'<div class="'+(qPts>old.p?'up':'')+'">上一次最高 '+old.p+' ➜ 這一次 '+qPts+(qPts>old.p?' ⬆ 新紀錄':'')+'</div>':'<div class="up">🏁 第一次紀錄</div>')+'<div>⚡ 個人積分 '+tot+'</div>';
 if(!old||qPts>old.p){B[h.id]={p:qPts,ok:qOk};lsPut('hero_best',B)}sentPaint()}
function sentPaint(){const el=$('rsent');if(!SCGM.on()){el.textContent='';return}
 if(qSend())el.textContent='✅ 成績已經記下來，送給老師了';else{el.innerHTML='<button class="scgm" id="rlater">🔑 登入，把這次成績送給老師</button>';$('rlater').onclick=()=>SCGM.login(sentPaint)}}
/* ── 出處 ── */
function src(){halt();show('src');$('srcs').innerHTML=H.map(x=>'<h1 style="text-align:left;font-size:var(--big)">'+x.ic+' '+x.zh+' <span class="en">'+x.en+'</span>（'+x.n+' 個英文字）</h1><div class="srcw"><table class="srct"><thead><tr><th>短文的句子</th><th>查到的事實</th><th>來源</th><th>核對到的原文</th></tr></thead><tbody>'+
 x.src.map((r,k)=>'<tr><td class="qt">'+(x.s.map((s,i)=>[s,i]).filter(p=>(${JSON.stringify(Object.fromEntries(D.heroes.map(h => [h.id, h.s.map(s => s.f)])))}[x.id][p[1]]||[]).indexOf(k)>-1).map(p=>(p[1]+1)+'. '+esc(p[0].w.map(w=>w[0]).join(' '))).join('<br>')||'—')+'</td><td>'+esc(r.fact)+'</td><td>'+esc(r.name)+(r.url?'<br><a href="'+r.url+'" target="_blank" rel="noopener">🔗 打開原文</a>':'')+'</td><td class="qt">'+(r.op?'✅ ':'⚠ ')+esc(r.quote)+'</td></tr>').join('')+'</tbody></table></div>').join('')}
/* ── 事件 ── */
$('cards').onclick=e=>{const b=e.target.closest('.hc');if(b)open(+b.dataset.i)};
$('tomenu').onclick=menu;$('rmenu').onclick=menu;$('tosrc').onclick=src;
$('nexts').onclick=()=>{if(si<h.s.length-1){si++;sent()}else lesson()};
$('prev').onclick=()=>{if(si>0){si--;sent()}};
$('again').onclick=()=>{paused=false;$('pause').textContent='⏸ 暫停';sayS()};
$('pause').onclick=pause;
$('slow').onclick=()=>{slow=!slow;$('slow').classList.toggle('on',slow);$('slow').textContent=slow?'🐢 慢速（開）':'🐢 慢速';paused=false;$('pause').textContent='⏸ 暫停';sayS()};
$('lsay').onclick=sayL;$('tofull').onclick=full;$('toquiz').onclick=quiz;$('toquiz2').onclick=quiz;$('requiz').onclick=quiz;$('reread').onclick=()=>open(H.indexOf(h));
$('fulls').onclick=e=>{const b=e.target.closest('.fl');if(!b)return;document.querySelectorAll('.fl.on').forEach(x=>x.classList.remove('on'));b.classList.add('on');const i=+b.dataset.i;play('h '+h.id+' '+i,h.s[i].w.map(w=>w[0]).join(' '),null,()=>b.classList.remove('on'))};
$('opts').onclick=e=>{const b=e.target.closest('.opt');if(b&&!b.disabled)qAns(b)};
$('wsay').onclick=()=>wSay();$('wnext').onclick=qNext;
menu();
SCGM.onTask(()=>{const on=document.querySelector('.scr.on');if(on&&(on.id==='menu'||(on.id==='story'&&h&&hLock(h))))menu()});   /* 任務晚一點才讀到：還在讀短文 ＝ 回選單；已經在測驗 ＝ 讓他做完 */
if(location.hash==='#src')src();else{const k=H.findIndex(x=>'#'+x.id===location.hash);if(k>-1)open(k)}
</script>
</body>
</html>
`;
fs.writeFileSync(path.join(dir, 'heroes.html'), html);
console.log('heroes.html 完成：' + D.heroes.map(h => h.zh + ' ' + wc(h) + ' 字').join('、') + '；語音 ' + Object.keys(AUD).length + ' 個');
