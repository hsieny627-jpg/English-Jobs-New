// 產生職業興趣探險 quiz.html：python3 _quiz_check.py 核對原文之後，再跑 node _build_quiz.js
// 題目、職業興趣分數、研究出處都從 evidence/quiz.json 讀；單字（中文、圖示、第幾張卡、音節、母音、不發音）從 story.html 讀。
const fs = require('fs');
const path = require('path');
const dir = __dirname;
const story = fs.readFileSync(path.join(dir, 'story.html'), 'utf8');
const Q = JSON.parse(fs.readFileSync(path.join(dir, 'evidence', 'quiz.json'), 'utf8'));
const AUD = JSON.parse(fs.readFileSync(path.join(dir, 'evidence', 'audit.json'), 'utf8'));
const WHYF = require('./_syl_why.js').why;   // 每一刀為什麼切在這裡
const SA = require('./_syl_anim.js');        // 音節動畫（和 jobdex.html 共用）

const font = story.match(/@font-face\{[^}]*\}/)[0];
const words = [...story.matchAll(/\{no:(\d+),e:'([^']+)',z:'([^']+)',ic:'([^']+)'/g)]
  .map(m => ({ no: +m[1], e: m[2], z: m[3], ic: m[4] }));
const W = Object.fromEntries(words.map(w => [w.e, w]));
const SYL = JSON.parse(story.match(/const SYL=(\{.*?\});/)[1]);
const VOW = JSON.parse(story.match(/const VOW=(\{.*?\});/)[1]);
const SILENT = JSON.parse(story.match(/const SILENT=(\{.*?\});/)[1]);
const bad = Q.items.filter(i => !i.ok).length + Q.claims.filter(c => !c.ok).length + Object.values(Q.jobs).filter(j => !j.ok).length
  + Q.no_data.filter(x => !x.ok).length + (Q.titles_db.ok ? 0 : 1) + AUD.letters.filter(l => !(l.ok && l.site_ok)).length;
if (bad || !Q.balanced || Q.items.length !== 30) throw new Error('evidence/quiz.json 或 audit.json 有沒通過的項目，先跑 python3 _quiz_check.py、python3 _audit.py');
for (const i of Q.items) if (!W[i.e]) throw new Error('題目的職業不在單字卡裡：' + i.e);

// 六型：大考中心正式名稱＋英文原文＋一句說明（2026/10/9 使用者同意）；顏色全頁固定
const TY = {
  R: { ic: '🔧', f: '實用型', en: 'Realistic', d: '喜歡動手做、修東西', act: '動手做、修東西', c: '#D9692B', bg: '#FCEEE4' },
  I: { ic: '🔬', f: '研究型', en: 'Investigative', d: '喜歡觀察、研究', act: '觀察、研究', c: '#2C6FC9', bg: '#E6EFFA' },
  A: { ic: '🎨', f: '藝術型', en: 'Artistic', d: '喜歡創作、表演', act: '創作、表演', c: '#9A4FC4', bg: '#F3E9F9' },
  S: { ic: '🤝', f: '社會型', en: 'Social', d: '喜歡幫助、教別人', act: '幫助、教別人', c: '#2E9358', bg: '#E5F4EA' },
  E: { ic: '📣', f: '企業型', en: 'Enterprising', d: '喜歡帶領、說服別人', act: '帶領、說服別人', c: '#CF3F55', bg: '#FBE8EB' },
  C: { ic: '📋', f: '事務型', en: 'Conventional', d: '喜歡照步驟整理資料', act: '照步驟整理資料', c: '#14868A', bg: '#E1F3F3' },
};
const ORDER = 'RIASEC';
const SC = Object.fromEntries(words.filter(w => Q.jobs[w.e]).map(w => { const j = Q.jobs[w.e];
  return [w.e, { s: j.scores, top3: j.top3, url: j.url, code: j.code, note: j.note || '' }]; }));
// 第 6 題的說明（給學生和老師）
const NOTE6 = '第 6 題要考「事務型」（喜歡照步驟、把事情整理好）。美國勞動部的資料：程式設計師的六種分數裡，事務型 ' + Q.jobs.programmer.scores.C + ' 分最高，所以用程式設計師的工作出題。';
const FUN = { programmer: NOTE6 };
// 結果頁每一型列哪些職業：O*NET 興趣分數前 3 名有這一型；📋 事務型只列前 2 名
const JOBS = {};
for (const t of ORDER) {
  const max = t === 'C' ? 2 : 3;
  JOBS[t] = words.filter(w => SC[w.e] && SC[w.e].top3.slice(0, max).includes(t))
    .sort((a, b) => SC[a.e].top3.indexOf(t) - SC[b.e].top3.indexOf(t) || SC[b.e].s[t] - SC[a.e].s[t])
    .map(w => w.e);
}
// 職業圖鑑：每個職業放在它分數最高的那一欄（同分兩欄都放）
const DEX = {};
for (const t of ORDER) DEX[t] = [];
for (const w of words) if (SC[w.e]) { const s = SC[w.e].s, mx = Math.max(...Object.values(s));
  for (const t of ORDER) if (s[t] === mx) DEX[t].push(w.e); }
for (const t of ORDER) DEX[t].sort((a, b) => SC[b].s[t] - SC[a].s[t]);
const TIE = Object.fromEntries(Object.keys(SC).map(e => { const s = SC[e].s, mx = Math.max(...Object.values(s)); return [e, ORDER.split('').filter(t => s[t] === mx).length > 1]; }));
const EXTRA = Q.no_data.filter(x => x.show).map(x => x.e);
const ITEMS = Q.items.map(i => ({ t: i.t, ic: i.ic, zh: i.zh, e: i.e }));
const QJOBS = [...new Set(ITEMS.map(i => i.e))];
// ⚡ 圖鑑挑戰（2026-12-17 老師四-2 (2) B、C）：每一站 7 題；STN ＝ 每一站解鎖的職業；SIM ＝ 每個字最像的錯選項；WZ ＝ 每個英文字正下方的中文
const STN = [0, 1, 2, 3, 4].map(k => [...new Set(ITEMS.slice(k * 6, k * 6 + 6).map(i => i.e))]);
const ALLW = words.filter(w => w.e !== 'fortune teller').map(w => w.e);
// 「其實也算對」的組合不當選項（大類／小類、幾乎同義、jobdex 的 CONF）
const ALSO = [['engineer', 'mechanical engineer'], ['engineer', 'computer engineer'], ['computer engineer', 'programmer'], ['entertainer', 'singer'], ['entertainer', 'actor'], ['entertainer', 'DJ'],
  ['professional athlete', 'esports player'], ['content creator', 'YouTuber'], ['content creator', 'influencer'], ['YouTuber', 'influencer'], ['doctor', 'veterinarian'], ['doctor', 'nurse'], ['counselor', 'psychologist'],
  ['chef', 'baker'], ['game tester', 'esports player'], ['designer', 'painter'], ['game tester', 'programmer'], ['designer', 'architect']];
const also = (a, b) => ALSO.some(g => g.includes(a) && g.includes(b));
const lev = (a, b) => { const d = [...Array(a.length + 1)].map((_, i) => [i]); for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); return d[a.length][b.length]; };
const simScore = (a, b) => { const x = a.toLowerCase(), y = b.toLowerCase(); return (x[0] === y[0] ? 3 : 0) + (x.slice(-2) === y.slice(-2) ? 2 : 0) + (x.slice(-3) === y.slice(-3) ? 1 : 0) + 6 * (1 - lev(x, y) / Math.max(x.length, y.length))
  + (x.split(' ').length === y.split(' ').length ? 1 : 0) + (x.split(' ').some(t => y.split(' ').includes(t)) ? 2 : 0); };
const SIM = Object.fromEntries(ALLW.map(a => [a, ALLW.filter(b => b !== a && !also(a, b)).sort((b, c) => simScore(a, c) - simScore(a, b)).slice(0, 5)]));
const WZ = { 'professional athlete': [['professional', '職業的'], ['athlete', '運動員']], 'police officer': [['police', '警察'], ['officer', '人員']], 'content creator': [['content', '內容'], ['creator', '創作者']],
  'esports player': [['esports', '電競'], ['player', '選手']], 'business manager': [['business', '企業'], ['manager', '經理']], 'game tester': [['game', '遊戲'], ['tester', '試玩員']], 'tour guide': [['tour', '旅遊'], ['guide', '帶路的人']],
  'flight attendant': [['flight', '班機'], ['attendant', '服務員']], 'computer engineer': [['computer', '電腦'], ['engineer', '工程師']], 'real estate agent': [['real estate', '房地產'], ['agent', '仲介']], 'mechanical engineer': [['mechanical', '機械的'], ['engineer', '工程師']] };
STN.forEach((a, k) => { if (a.length < 5) { console.error('第 ' + (k + 1) + ' 站不到 5 個職業'); process.exit(1); } });
ALLW.forEach(e => { if (e.includes(' ') && !WZ[e]) { console.error('WZ 少了 ' + e); process.exit(1); } if (SIM[e].length < 5) { console.error('SIM 不夠 ' + e); process.exit(1); } });
// 老師看板登記用：題組代號 g年級gm_job-qz1～qz5，題庫第幾題 ＝ ALLW 第幾個字 ×2 ＋ 題型（0 聽、1 看圖和中文）
fs.writeFileSync(path.join(dir, 'evidence', 'quiz_bank.json'), JSON.stringify({ note: '⚡ 圖鑑挑戰（quiz.html）：成績代號 g年級gm_job-qz1～qz5（m:g，一筆 7 題）；題庫第幾題 ＝ ALLW 第幾個字 ×2 ＋ 題型',
  sets: [1, 2, 3, 4, 5].map(k => ({ set: 'g*gm_job-qz' + k, name: '💼 職業單字｜⚡ 圖鑑挑戰 第 ' + k + ' 站', words: STN[k - 1] })),
  qs: ALLW.flatMap(e => [{ k: 'g', kn: '⚡ 圖鑑挑戰', q: '🎧 Listen. Which job is it?（聽 ' + e + '）', o: [e, '❌ 沒答對'], say: e }, { k: 'g', kn: '⚡ 圖鑑挑戰', q: 'Which job is this? ' + W[e].ic + ' ' + W[e].z, o: [e, '❌ 沒答對'], say: e }]) }, null, 1) + '\n');
const tyEn = t => `<button type="button" class="tyen" data-ty="${t}" aria-label="聽 ${TY[t].en} 的美式發音">${TY[t].en}<i>🔊</i></button>`;
const FACES = [['😍', '好喜歡', 5], ['🙂', '喜歡', 4], ['😐', '不確定', 3], ['🙁', '不喜歡', 2], ['😖', '很不喜歡', 1]];
const RATED = Math.floor(Q.titles_db.rated / 100) * 100;
const claim = k => Q.claims.find(c => c.name.startsWith(k));
const doi = { 'Tracey & Ward 1998': 'https://doi.org/10.1037/0022-0167.45.3.290', 'Tracey 2002': 'https://doi.org/10.1037/0022-0167.49.2.148' };

const HOW = '<div class="how"><b>🤔 分數怎麼來的？</b><ol><li>研究「興趣」的大學教授和受過訓練的專家，先替 269 種工作打分數。</li><li>電腦讀每個工作的說明和「每天要做的事」，跟著專家的分數學打分數。</li><li>電腦學會以後，替 ' + Q.titles_db.rated + ' 種工作都打好分數。</li></ol><a href="https://www.onetcenter.org/reports/ML_OIPs.html" target="_blank" rel="noopener">出處：O*NET 研究報告 ↗</a></div>';
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
// 母音紅、不發音灰（資料：story.html 的 VOW、SILENT，已對 Cambridge 美式音標）
const colorWord = e => [...e].map((c, i) => c === ' ' ? '<span class="sp"> </span>'
  : (SILENT[e] || []).includes(i) ? `<span class="lg">${esc(c)}</span>` : (VOW[e] || []).includes(i) ? `<span class="lv">${esc(c)}</span>` : esc(c)).join('');
const typeChip = t => `<span class="chip" style="--c:${TY[t].c};--b:${TY[t].bg}">${TY[t].ic} ${TY[t].f}</span>`;
const dexCard = (e, t) => { const w = W[e];
  return `<div class="dc" data-e="${esc(e)}" role="button" tabindex="0" aria-label="${esc(e)} ${esc(w.z)}：看興趣成分">${TIE[e] ? '<span class="tie">同分</span>' : ''}<span class="got" aria-hidden="true">🔓</span>
<span class="dci">${w.ic}</span><span class="dce">${colorWord(e)}</span><span class="dcz">${esc(w.z)}</span>
<span class="dcb"><button class="b48 say1" data-e="${esc(e)}" aria-label="聽 ${esc(e)}">🔊</button><button class="b48 sylb" data-e="${esc(e)}">音節</button></span></div>`; };

const evItems = Q.items.map(i => `<tr><td>${i.n}</td><td>${TY[i.t].ic} ${TY[i.t].f}</td><td>${i.ic} ${esc(i.zh)}</td><td><b>${esc(i.e)}</b></td>
<td>${i.q.map(q => '“' + esc(q) + '”').join('<br>')}</td><td>${TY[i.t].f} ${i.score}（第 ${i.rank} 高）<br><a href="${i.url}" target="_blank" rel="noopener">O*NET ${i.code}</a></td></tr>`).join('\n');
const evJobs = words.filter(w => SC[w.e]).map(w => { const j = SC[w.e];
  return `<tr><td>${w.ic} <b>${esc(w.e)}</b> ${esc(w.z)}</td><td>${ORDER.split('').map(t => (j.top3.includes(t) ? '<b>' : '') + TY[t].f + ' ' + j.s[t] + (j.top3.includes(t) ? '</b>' : '')).join('、')}${j.note ? '<br><small>' + esc(j.note) + '</small>' : ''}</td><td><a href="${j.url}" target="_blank" rel="noopener">${esc(j.code)}</a></td></tr>`; }).join('\n');
const evEng = Q.engineers.map(e => `<tr><td>${esc(e.title)}</td><td>${e.top3.map(t => TY[t].f + ' ' + e.scores[t]).join('、')}</td><td><a href="${e.url}" target="_blank" rel="noopener">${e.code}</a></td></tr>`).join('\n');
const evNo = Q.no_data.map(x => `<tr><td>${W[x.e].ic} <b>${esc(x.e)}</b> ${esc(W[x.e].z)}</td><td>${esc(x.why)}<br><small>資料庫裡的職稱：${x.listed.length ? x.listed.map(l => esc(l[1]) + '（' + l[0] + '）').join('、') : '沒有'}</small></td><td>${x.show ? '結果頁列在「這些職業也可以認識」' : '結果頁不列；單字卡照舊'}</td></tr>`).join('\n');
const evClass = ['esports player', 'entertainer', 'engineer'].map(e => { const j = Q.jobs[e];
  return `<tr><td>${W[e].ic} <b>${e}</b> ${esc(W[e].z)}</td><td>${j.titles ? j.titles.map(t => '“' + esc(t[1]) + '” 列在 ' + t[0]).join('<br>') + '<br>' : ''}${esc(j.note)}</td><td>${j.top3.map(t => TY[t].f + ' ' + j.scores[t]).join('、')}</td></tr>`; }).join('\n');
const evClaims = Q.claims.filter(c => c.page).map(c => `<tr><td>${esc(c.name)}</td><td>${c.quotes.map(q => '“' + esc(q) + '”').join('<br>')}</td><td><a href="${c.url.replace(/^https:\/\/api\.openalex\.org\/works\/doi:/, 'https://doi.org/')}" target="_blank" rel="noopener">原文</a></td></tr>`).join('\n');
const evDefs = ORDER.split('').map(t => `<tr><td>${TY[t].ic} ${TY[t].f} ${tyEn(t)}</td><td>${TY[t].d}</td><td>“${esc(Q.defs[t])}”</td></tr>`).join('\n');

const ipC = claim('改編自'), holC = claim('何倫'), trC = claim('Tracey &'), tr2C = claim('Tracey 2002');
const teacher = SC.teacher.s, tMax = Math.max(...Object.values(teacher));

const html = `<!DOCTYPE html>
<html lang="zh-Hant-TW">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>職業興趣探險</title>
<style>
/* 英文不合字（2026/10/9）：Andika 會把 fi、ffi 合成一個字，紅色的 i 就變黑色 */
*{font-variant-ligatures:none;font-feature-settings:"liga" 0,"clig" 0}
${font}
:root{--navy:#1B2B4B;--navy2:#2E4470;--soft:#5B6782;--line:#DFE4EE;--tint:#F4F6FA;--gold:#D9A520;--gold2:#F7E9BE;--goldt:#8A6408;--vow:#D7362F;--sil:#8C93A3;
--r:20px;--sh:0 1px 2px rgba(27,43,75,.06),0 8px 24px rgba(27,43,75,.07);
--t1:clamp(30px,calc(18px + 2.2vw),52px);--t2:clamp(20px,calc(14px + 1.1vw),28px);--t3:clamp(16px,calc(12px + .6vw),20px);--big:clamp(24px,calc(15px + 1.6vw),38px)}
*{box-sizing:border-box}
html{scroll-behavior:smooth}
body{margin:0;background:#fff;color:var(--navy);font-family:"PingFang TC","Noto Sans TC","Microsoft JhengHei",sans-serif;font-size:var(--t2);line-height:1.5;-webkit-text-size-adjust:100%;overflow-x:hidden}
.en,.dce,.rve,.copt b{font-family:'AndikaEmbed',"PingFang TC","Noto Sans TC",sans-serif}
button{font-family:inherit;color:inherit;font-size:inherit}
a{color:var(--navy2)}
.app{max-width:1600px;margin:0 auto;padding:8px 16px 48px}
.lv{color:var(--vow)}.lg{color:var(--sil);background:#ECEEF2;border-radius:6px;padding:0 2px}.sp{display:inline-block;width:.32em}
/* 上方 */
.top{display:flex;justify-content:space-between;align-items:center;gap:8px;min-height:64px}
.homeln,.evln{display:inline-flex;align-items:center;gap:8px;min-height:48px;padding:0 16px;border-radius:14px;border:1px solid var(--line);background:#fff;color:var(--navy);font-size:var(--t3);font-weight:700;text-decoration:none;box-shadow:var(--sh)}
.dexc{display:none;align-items:center;gap:8px;min-height:48px;padding:0 16px;border-radius:14px;background:var(--navy);color:#fff;font-size:var(--t3);font-weight:700}
.dexc b{color:var(--gold);font-size:1.2em}
.dexc.bump{animation:bump .5s;transform-origin:right center}
@keyframes bump{40%{transform:scale(1.18)}}
body[data-s=quiz] .dexc,body[data-s=mid] .dexc,body[data-s=chal] .dexc,body[data-s=refl] .dexc{display:inline-flex}
body[data-s=quiz] .evln,body[data-s=mid] .evln,body[data-s=chal] .evln,body[data-s=refl] .evln,body[data-s=mission] .evln{display:none}
body:not([data-s=start]):not([data-s=res]) #ev{display:none}
/* 共用 */
.scr{display:none}.scr.on{display:block;animation:fadein .4s ease}
@keyframes fadein{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}
.card{background:#fff;border:1px solid var(--line);border-radius:var(--r);box-shadow:var(--sh)}
.sec{margin:48px 0 0}
.sec>h2,.h2{font-size:var(--t1);line-height:1.25;margin:0 0 8px;text-align:center}
.sec>.one,.one{font-size:var(--t2);color:var(--soft);text-align:center;margin:0 0 24px}
.cap{font-size:var(--t3);color:var(--soft)}
.go{display:inline-flex;align-items:center;justify-content:center;gap:8px;min-height:72px;padding:8px 40px;border-radius:18px;border:0;background:var(--navy);color:#fff;font-size:var(--big);font-weight:700;cursor:pointer;box-shadow:0 4px 0 #0E1A31,var(--sh);-webkit-tap-highlight-color:transparent;text-decoration:none}
.go:active{transform:translateY(3px);box-shadow:0 1px 0 #0E1A31}
.go:disabled{background:#B7BFCF;box-shadow:none;cursor:default}
.go.gold{background:var(--gold);color:var(--navy);box-shadow:0 4px 0 #A57A10,var(--sh)}
.ghost{display:inline-flex;align-items:center;justify-content:center;gap:8px;min-height:64px;padding:8px 24px;border-radius:18px;border:2px solid var(--navy);background:#fff;color:var(--navy);font-size:var(--t2);font-weight:700;cursor:pointer;text-decoration:none}
.ghost:disabled{opacity:.3;cursor:default}
.b48{min-width:48px;min-height:48px;padding:0 12px;border-radius:14px;border:1px solid var(--line);background:#fff;font-size:var(--t3);font-weight:700;cursor:pointer;-webkit-tap-highlight-color:transparent}
.b48:active{transform:scale(.95)}
.chip{display:inline-flex;align-items:center;gap:4px;padding:2px 12px;border-radius:999px;background:var(--b);color:var(--c);font-weight:700;font-size:var(--t3);white-space:nowrap}
/* 開場 */
.hero{text-align:center;padding:24px 0 0}
.hero h1{font-size:clamp(36px,calc(20px + 3vw),64px);margin:0;line-height:1.2;letter-spacing:.02em}
.hero .kick{display:inline-block;font-size:var(--t3);font-weight:700;color:var(--goldt);background:var(--gold2);border-radius:999px;padding:4px 16px;margin-bottom:16px}
.hero p{font-size:var(--t2);color:var(--soft);margin:16px auto 0;max-width:820px}
.compass0{width:clamp(96px,14vw,150px);height:auto;display:block;margin:24px auto 0}
.compass0 .ndl{transform-origin:60px 60px;animation:swing 4s ease-in-out infinite}
@keyframes swing{0%,100%{transform:rotate(-14deg)}50%{transform:rotate(14deg)}}
.g3{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:16px}
.rc{padding:24px;display:flex;flex-direction:column;gap:8px}
.rc .ri{font-size:44px;line-height:1}
.rc h3{margin:0;font-size:var(--t2);line-height:1.4}
.rc q{display:block;quotes:none;font-family:Georgia,serif;font-style:italic;color:var(--soft);font-size:var(--t3)}
.rc a{display:inline-flex;align-items:center;min-height:48px;font-size:var(--t3);font-weight:700;margin-top:auto}
.why{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:16px;counter-reset:w}
.why div{padding:24px;text-align:center}
.why b{display:block;font-size:48px;line-height:1.1;margin-bottom:8px}
.why div{font-size:var(--big);font-weight:700}
.nowx{font-style:normal;color:var(--goldt);background:linear-gradient(transparent 60%,var(--gold2) 60%)}
.g6{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:16px}
.tc{padding:24px 8px;text-align:center;border-top:6px solid var(--c);display:flex;flex-direction:column;align-items:center;gap:4px}
.tc .ti{font-size:48px;line-height:1.1}
.tc .tf{font-size:var(--t2);font-weight:700;color:var(--c)}
.tc .te{font-family:'AndikaEmbed',sans-serif;font-size:var(--t3);color:var(--soft)}
.tc .td{font-size:var(--t3);line-height:1.45}
.three{max-width:980px;margin:0 auto;display:flex;flex-direction:column;gap:16px}
.three div{display:flex;gap:16px;align-items:flex-start;padding:24px;font-size:var(--big);font-weight:700;line-height:1.45}
.three span{flex:none;font-size:1.2em;line-height:1.2}
.three em{font-style:normal;color:var(--goldt);background:linear-gradient(transparent 60%,var(--gold2) 60%)}
.startbar{text-align:center;margin:32px 0 0}
.qlk{display:flex;flex-direction:column;align-items:center;gap:8px;margin:20px auto 0;max-width:640px;padding:14px;border:3px solid #1B2B4B;border-radius:24px;background:#F4F6FA}
.qlk[hidden],#chal[hidden]{display:none}.qlk i{font-style:normal;font-size:72px;line-height:1}.qlk b{font-size:28px}.qlk small{font-size:22px;font-weight:700}.qlk .go{min-height:60px}
.note{max-width:980px;margin:24px auto 0;padding:16px 24px;border-radius:16px;background:var(--tint);font-size:var(--t3);color:var(--soft);text-align:left}
.note b{color:var(--navy)}
/* 地圖 */
.map{position:relative;max-width:1000px;margin:0 auto;padding:16px;background:linear-gradient(#FBF6E8,#F6EED6);border:1px solid #E9DDB8;border-radius:var(--r);box-shadow:var(--sh)}
.map svg{display:block;width:100%;height:auto}
.map.unfold{animation:unfold 1s cubic-bezier(.2,1,.3,1) both}
@keyframes unfold{from{transform:perspective(900px) rotateX(70deg) scaleY(.2);opacity:0}to{transform:none;opacity:1}}
.route{fill:none;stroke:var(--navy2);stroke-width:6;stroke-dasharray:14 12;stroke-linecap:round}
.st circle{fill:#fff;stroke:var(--navy);stroke-width:5}
.st text{font-size:30px;font-weight:700;fill:var(--navy);text-anchor:middle;font-family:"PingFang TC","Noto Sans TC",sans-serif}
.st.lit circle{fill:var(--gold);stroke:#A57A10}
.st.pop{animation:spop .5s cubic-bezier(.3,1.7,.5,1) both}
@keyframes spop{from{transform:scale(0)}}
.st{transform-box:fill-box;transform-origin:center}
.mis{text-align:center}
.mis .cmp{width:clamp(72px,11vh,140px);display:block;margin:8px auto}
.mis .map{max-width:min(1000px,100vh);padding:8px 16px}
.mis .brief p{margin:0}
.mis .h2{font-size:var(--t2);font-weight:700;margin:0 0 8px}
.mis .cmp .ndl{transform-origin:60px 60px;animation:locate 1.6s cubic-bezier(.2,.9,.3,1) both}
@keyframes locate{0%{transform:rotate(0)}80%{transform:rotate(1060deg)}100%{transform:rotate(1080deg)}}
.mis .brief{max-width:1000px;margin:16px auto 0;padding:16px 24px;text-align:left;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px 24px;font-size:var(--t3)}
@media (max-width:720px){.mis .brief{grid-template-columns:minmax(0,1fr)}}
.mis .startbar{margin-top:16px}
.mis .brief div{display:flex;gap:12px;align-items:flex-start}
.mis .brief span{flex:none;font-size:1.3em;line-height:1.2}
.hide0{opacity:0}
.show1{animation:fadein .5s ease both}
/* 題目 */
.strip{display:flex;align-items:center;gap:8px;margin:0 0 16px}
.rail{position:relative;flex:1;height:48px}
.rail::before{content:'';position:absolute;left:12px;right:12px;top:50%;border-top:4px dashed #B9C2D3}
.rail .fill{position:absolute;left:12px;top:50%;height:4px;margin-top:-2px;background:var(--gold);border-radius:2px;transition:width .5s}
.rail .sn{position:absolute;top:50%;width:32px;height:32px;margin:-16px 0 0 -16px;border-radius:50%;background:#fff;border:3px solid var(--navy);font-size:16px;font-weight:700;display:flex;align-items:center;justify-content:center}
.rail .sn.lit{background:var(--gold);border-color:#A57A10}
.rail .ship{position:absolute;top:50%;font-size:32px;line-height:1;transform:translate(-50%,-78%);transition:left .5s cubic-bezier(.3,1.3,.5,1)}
.rail .goal{position:absolute;right:-8px;top:50%;transform:translateY(-50%);font-size:28px}
.pn{font-size:var(--t3);font-weight:700;white-space:nowrap;color:var(--soft)}
.qwrap{display:grid;grid-template-columns:minmax(0,1fr);gap:16px}
.qc{padding:clamp(12px,2.2vh,32px) clamp(12px,2.4vw,32px);text-align:center}
.qc.in{animation:slidein .45s cubic-bezier(.2,1.2,.4,1)}
@keyframes slidein{from{opacity:0;transform:translateX(48px)}to{opacity:1;transform:none}}
.qlv{display:inline-block;font-size:var(--t3);font-weight:700;color:var(--goldt);background:var(--gold2);border-radius:999px;padding:2px 16px}
.qi{font-size:clamp(52px,min(10vw,10vh),112px);line-height:1.15;margin:8px 0 0}
.qz{font-size:clamp(23px,min(3.6vw,4.6vh),46px);font-weight:700;line-height:1.35;min-height:2.7em;display:flex;align-items:center;justify-content:center}
.qa{font-size:var(--t3);color:var(--soft);margin:0 0 8px}
.faces{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:clamp(4px,1vw,16px)}
.fc{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;min-height:clamp(80px,min(12vw,15vh),160px);border-radius:18px;border:2px solid var(--line);background:#fff;cursor:pointer;-webkit-tap-highlight-color:transparent;transition:transform .12s,border-color .12s,background .12s;padding:4px 2px}
.fc b{font-size:clamp(34px,min(5.6vw,6.4vh),68px);line-height:1.1}
.fc span{font-size:var(--t3);font-weight:700;white-space:nowrap}
.fc:active{transform:scale(.94)}
.fc.sel{border-color:var(--gold);background:#FFF8E3;box-shadow:0 0 0 3px var(--gold2);animation:pop .35s}
@keyframes pop{40%{transform:scale(1.1)}}
.flip{perspective:1400px;min-height:clamp(120px,17vh,190px)}
.flip .in{position:relative;width:100%;height:100%;min-height:inherit;transition:transform .7s cubic-bezier(.3,1.25,.5,1);transform-style:preserve-3d}
.flip.on .in{transform:rotateY(180deg)}
.flip.now .in{transition:none}
.face{position:absolute;inset:0;backface-visibility:hidden;-webkit-backface-visibility:hidden;border-radius:var(--r);display:flex;align-items:center;justify-content:center;gap:16px;padding:12px 16px}
.front{background:repeating-linear-gradient(45deg,var(--navy) 0 18px,var(--navy2) 18px 36px);color:#fff;flex-direction:column;gap:4px;border:3px solid var(--gold)}
.front b{font-size:clamp(36px,6vh,60px);line-height:1}
.front span{font-size:var(--t3);font-weight:700}
.back{transform:rotateY(180deg);background:#fff;border:3px solid var(--gold);box-shadow:var(--sh)}
.rvi{font-size:clamp(44px,8vh,84px);line-height:1}
.rvt{display:flex;flex-direction:column;align-items:flex-start;gap:4px;min-width:0}
.rve{font-size:clamp(30px,min(4.4vw,6vh),56px);font-weight:700;line-height:1.1;letter-spacing:.02em}
.rvz{font-size:var(--t3);color:var(--soft)}
.rvs{min-height:48px;padding:0 16px;border-radius:14px;border:2px solid var(--navy);background:#fff;font-size:var(--t3);font-weight:700;cursor:pointer}
.nav{display:flex;justify-content:space-between;gap:16px;margin-top:16px}
#back{border-width:3px}
#next{min-width:min(50%,360px)}
.fly{position:fixed;z-index:30;pointer-events:none;font-size:56px;line-height:1}
@media (min-width:900px) and (min-aspect-ratio:1/1){
 .qwrap{grid-template-columns:minmax(0,1.55fr) minmax(0,1fr)}
 .flip{min-height:0}
 .face{flex-direction:column;gap:8px;text-align:center}
 .rvt{align-items:center}
}
/* 關卡、挑戰、反思 */
.cen{text-align:center}
.medal{font-size:clamp(88px,14vw,150px);line-height:1.1;animation:tpop .8s cubic-bezier(.3,1.7,.5,1)}
@keyframes tpop{0%{transform:scale(.2) rotate(-30deg)}100%{transform:none}}
.mt{font-size:var(--t1);font-weight:700;margin:8px 0}
.ms{font-size:var(--t2);color:var(--soft);margin:0 0 24px}
.chn{font-size:var(--t3);color:var(--soft)}
/* 六種型的英文：點了唸美式發音（2026-12-17，audio/v） */
.tyen{display:inline-flex;align-items:center;gap:6px;min-height:48px;padding:2px 12px;border-radius:14px;border:2px dashed currentColor;background:rgba(255,255,255,.14);color:inherit;font-family:'AndikaEmbed',sans-serif;font-size:max(22px,var(--t3));font-weight:700;cursor:pointer;-webkit-tap-highlight-color:transparent;white-space:nowrap;transition:transform .2s}
.tyen i{font-style:normal;font-size:.8em}
.tyen.on{transform:scale(1.15);border-style:solid;background:var(--gold2);color:var(--navy);box-shadow:0 0 0 4px var(--gold)}
.dcolh .tyen,.tc .tyen{opacity:1;padding:2px 3px;gap:0;flex-direction:column;font-weight:400;line-height:1.15;border-width:1.5px}
.dcolh .tyen i,.tc .tyen i{font-size:.75em;line-height:1}
/* ⚡ 圖鑑挑戰（2026-12-17）：每題 15 秒、愈快分數愈高、連對 ✖2、第 7 題總複習 ✖2、寶箱；答錯綠底解說頁 */
#chal-s{overflow:hidden;max-width:1100px;margin:0 auto}
#chal-s .cp{display:none}
#chal-s[data-p=intro] .cp-intro,#chal-s[data-p=play] .cp-play,#chal-s[data-p=wrong] .cp-wrong,#chal-s[data-p=chest] .cp-chest,#chal-s[data-p=res] .cp-res{display:block;animation:fadein .3s ease}
.ctitle{font-size:var(--t1);font-weight:700;line-height:1.2;margin:8px 0}
.crule{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;max-width:900px;margin:16px auto}
.crule div{display:flex;align-items:center;gap:12px;padding:12px 16px;border-radius:18px;background:var(--tint);border:2px solid var(--line);font-size:max(22px,var(--t2));font-weight:700;text-align:left;line-height:1.25}
.crule b{font-size:40px;line-height:1}
.crule .x2{background:#FFF8E1;border-color:var(--gold)}
.cbest{font-size:max(22px,var(--t2));font-weight:700;color:var(--goldt);min-height:1.5em}
.clog{margin:8px 0;min-height:56px}
.chd{display:flex;justify-content:space-between;align-items:center;gap:8px;font-size:max(22px,var(--t3));font-weight:700}
.chsc{display:inline-flex;align-items:center;gap:6px;padding:4px 16px;border-radius:999px;background:var(--navy);color:#fff}
.chsc b{color:var(--gold);font-size:1.25em;min-width:3ch;text-align:right}
.chsc.bump{animation:bump .4s}
.crys{display:flex;justify-content:center;gap:8px;margin:8px 0}
.crys i{font-style:normal;width:44px;height:44px;border-radius:12px;border:3px solid var(--line);background:#fff;display:flex;align-items:center;justify-content:center;font-size:22px;font-weight:700;color:var(--soft);transition:all .3s}
.crys i.now{border-color:var(--navy);transform:scale(1.15)}
.crys i.ok{background:var(--gold);border-color:#A57A10;color:var(--navy);box-shadow:0 0 12px rgba(217,165,32,.8)}
.crys i.no{background:#E3E7EF;border-color:#B7BFCF;color:#7B869C}
.crys i.boss{border-color:var(--gold);border-style:double;border-width:5px}
.ctime{position:relative;height:28px;border-radius:14px;background:var(--tint);border:2px solid var(--line);overflow:hidden;max-width:900px;margin:0 auto}
.ctime i{position:absolute;left:0;top:0;bottom:0;width:100%;background:linear-gradient(90deg,#2E9358,#D9A520);border-radius:12px}
.ctime.low i{background:linear-gradient(90deg,#CF3F55,#D9692B)}
.ctime b{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font-size:22px;line-height:1;color:var(--navy)}
.cban{min-height:40px;font-size:max(22px,var(--t3));font-weight:700;color:var(--goldt);display:flex;justify-content:center;gap:12px;align-items:center;margin-top:4px}
.cban span{padding:0 14px;border-radius:999px;background:#FFF8E1;border:2px solid var(--gold)}
.cban .fv{background:#CF3F55;border-color:#9E2437;color:#fff;animation:pulse .8s infinite}
@keyframes pulse{50%{transform:scale(1.08)}}
#chal-s.fever .cp-play{box-shadow:0 0 0 6px #CF3F55,0 0 40px rgba(207,63,85,.5);border-radius:24px}
.cp-play{padding:8px 12px 12px;transition:box-shadow .3s}
.cq{font-size:var(--big);font-weight:700;margin:4px 0 0;line-height:1.25}
.cq .en{display:block}
.cq small{display:block;font-size:max(22px,var(--t3));color:var(--soft);font-weight:400}
.cstem{display:flex;align-items:center;justify-content:center;gap:16px;min-height:112px;margin:4px 0;padding:10px 0}
.cstem .pic{font-size:72px;line-height:1}
.cstem .pz{font-size:var(--t1);font-weight:700}
.bigsay{min-width:104px;min-height:104px;border-radius:50%;border:0;background:var(--navy);color:#fff;font-size:48px;cursor:pointer;box-shadow:0 0 0 8px var(--gold2)}
.bigsay.ring{animation:ring 1s ease}
@keyframes ring{30%{box-shadow:0 0 0 20px var(--gold2)}}
.copts{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;max-width:900px;margin:0 auto}
.copt{display:flex;align-items:center;justify-content:center;min-height:84px;border-radius:var(--r);border:3px solid var(--line);background:#fff;box-shadow:var(--sh);cursor:pointer;padding:8px 12px;-webkit-tap-highlight-color:transparent;font-family:'AndikaEmbed',sans-serif;font-size:clamp(24px,calc(14px + 1.4vw),34px);font-weight:700;line-height:1.2;color:var(--navy)}
.copt:active{transform:scale(.97)}
.copt.ok{border-color:#2E9358;background:#E9F7EE;animation:pop .4s}
.copt.no{border-color:#CF3F55;background:#FBE8EB;animation:shake .4s}
.copt[disabled]{cursor:default}
@keyframes shake{25%{transform:translateX(-8px)}75%{transform:translateX(8px)}}
.cfb{min-height:44px;font-size:max(22px,var(--t2));font-weight:700;margin:8px 0 0;display:flex;flex-wrap:wrap;justify-content:center;gap:4px 12px;align-items:center}
.cfb .eq{padding:0 12px;border-radius:999px;background:var(--tint)}
.cfb .sum{color:var(--goldt);font-size:1.2em}
.cnote{font-size:max(22px,var(--t3));color:var(--soft);margin:12px 0 0}
/* ══ ⚡ 圖鑑挑戰 新玩法（2026-12-19 老師同意：丙 兩個輪流）：第 1、3、5 站 ＝ 玩法 A 🛰 訊號鎖定；第 2、4 站 ＝ 玩法 B 🪪 徵才快判。class 一律 pv 開頭。 ══ */
#chal-s[data-p=play] .pvplay{position:fixed;inset:0;z-index:35;display:flex;flex-direction:column;gap:6px;padding:8px 14px 10px;color:#e8eefc;text-align:center;animation:pvfade .3s ease;border-radius:0;
 background:#070b14;background-image:radial-gradient(1200px 700px at 80% -10%,#16233f 0,transparent 60%),radial-gradient(900px 600px at 0 110%,#10283a 0,transparent 60%)}
@keyframes pvfade{from{opacity:0}}
#chal-s.fever .pvplay{box-shadow:none;border-radius:0}
.pvplay .chd{color:#bcd0ff;font-size:22px}
.pvplay .chsc{border:1.5px solid #38508a;background:#141d31}
.pvhelp{min-height:56px;padding:0 16px;border-radius:14px;background:#141d31;border:2px solid #2a3a5e;color:#e8eefc;font-size:22px;font-weight:700;line-height:1;font-family:inherit;cursor:pointer;white-space:nowrap;touch-action:manipulation}
.pvplay .crys{margin:0}
.pvplay .crys i{background:#141d31;border-color:#2a3a5e;color:#7f93ba}
.pvplay .crys i.now{border-color:#ffd45e;color:#ffd45e;box-shadow:0 0 12px #ffd45e88}
.pvplay .crys i.ok{background:#12492f;border-color:#35d08a;color:#b7ffdc;box-shadow:none}
.pvplay .crys i.no{background:#4a1a22;border-color:#ff6b7d;color:#ffc9d0}
.pvplay .crys i.boss{border-color:#ffd45e}
.pvplay .ctime{background:#141d31;border-color:#2a3a5e;width:100%;max-width:none;flex:none}
.pvplay .ctime i{background:linear-gradient(90deg,#39d7ff,#5c8dff)}
.pvplay .ctime.low i{background:linear-gradient(90deg,#ff5d6c,#ff9a3c)}
.pvplay .ctime b{color:#fff;text-shadow:0 1px 3px #000}
.pvplay .cban{color:#ffd97a;min-height:36px;margin:0;font-size:22px}
.pvplay .cban span{background:#241c06;border-color:#c99a25}
.pvplay .cban .fv{background:#3a1305;border-color:#ff8a3c;color:#ffc59a}
.pvplay .cq{margin:0;font-size:26px;display:flex;justify-content:center;align-items:baseline;gap:6px 14px;flex-wrap:wrap}
.pvplay .cq small{color:#9fb4dc;font-size:22px}
.pvplay .cfb{margin:0;min-height:48px;font-size:22px}
.pvplay .cfb .eq{background:#141d31;border:1.5px solid #2a3a5e}
.pvplay .cfb .sum{color:#ffd45e}
.pvhint{color:#8fa3c8;font-weight:500;font-size:22px}
#pvarena{flex:1;min-height:0;position:relative;border-radius:24px;overflow:hidden;border:1.5px solid #24365c;background:#0a1120}
#chal-s.fever #pvarena{border-color:#ff8a3c;box-shadow:0 0 0 2px #ff8a3c55,0 0 36px #ff6a0044 inset}
.pvpic{font-size:72px;line-height:1}
.pvzh{font-size:26px;font-weight:700;color:#fff}
.pvsay{width:112px;height:112px;border-radius:50%;border:0;color:#fff;font-size:50px;cursor:pointer;background:radial-gradient(circle at 35% 30%,#5aa0ff,#1c3fb8);box-shadow:0 0 0 6px #2b5cff33,0 0 30px #2b5cff88;touch-action:manipulation}
.pvsay.ring{animation:pvring .7s}
@keyframes pvring{0%{box-shadow:0 0 0 0 #7fb0ffcc}100%{box-shadow:0 0 0 34px #7fb0ff00}}
/* 玩法 A：訊號鎖定 */
#pvA{position:absolute;inset:0;display:none}
.pvplay[data-m=A] #pvA{display:block}
.pvscope{position:absolute;left:50%;top:50%;width:min(94%,150vh);aspect-ratio:1;transform:translate(-50%,-50%);border-radius:50%;
 background:repeating-radial-gradient(circle,transparent 0 58px,#1d3b5c55 58px 60px),radial-gradient(circle,#0e2a3d 0,#0a1120 70%)}
.pvsweep{position:absolute;inset:0;border-radius:50%;background:conic-gradient(from 0deg,#39d7ff00 0 300deg,#39d7ff55 358deg,#39d7ff00 360deg);animation:pvspin 4s linear infinite}
@keyframes pvspin{to{transform:rotate(360deg)}}
.pvaxis{position:absolute;inset:0;background:linear-gradient(#1d3b5c66,#1d3b5c66) center/100% 2px no-repeat,linear-gradient(#1d3b5c66,#1d3b5c66) center/2px 100% no-repeat}
.pvlock{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}
.pvlock line{stroke:#ffd45e;stroke-width:4;stroke-linecap:round;stroke-dasharray:10 8;opacity:0}
.pvlock line.on{opacity:1}
.pvlock line.no{stroke:#ff6b7d}
#pvcoreA,.pvtcore{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);display:flex;flex-direction:column;align-items:center;gap:4px;padding:12px 22px;border-radius:24px;background:#0b1526ee;border:2px solid #39d7ff88;box-shadow:0 0 30px #39d7ff33;text-align:center;max-width:42%}
.pvblip{position:absolute;transform:translate(-50%,-50%);min-height:66px;min-width:190px;max-width:44%;padding:8px 18px;border-radius:18px;background:linear-gradient(180deg,#14324a,#0d2233);border:2px solid #39d7ffaa;color:#eaffff;cursor:pointer;touch-action:manipulation;
 font-family:'AndikaEmbed',"Segoe UI",Arial,sans-serif;font-size:27px;font-weight:700;line-height:1.3;white-space:nowrap;box-shadow:0 0 18px #39d7ff44;animation:pvdrift 5s ease-in-out infinite}
.pvblip:nth-of-type(2){animation-duration:6.2s;animation-direction:reverse}.pvblip:nth-of-type(3){animation-duration:5.6s;animation-delay:-2s}.pvblip:nth-of-type(4){animation-duration:6.8s;animation-delay:-3s;animation-direction:reverse}
@keyframes pvdrift{0%,100%{translate:-9px 4px}25%{translate:6px -7px}50%{translate:9px 5px}75%{translate:-5px 8px}}
.pvscr{display:inline-block;margin-left:3px;letter-spacing:2px;color:#39d7ff;animation:pvscr .5s steps(2) infinite}
@keyframes pvscr{50%{opacity:.25}}
.pvblip.full{border-color:#eaffff}
.pvblip.ok{background:linear-gradient(180deg,#17794c,#0e5234);border-color:#7dffc0;box-shadow:0 0 34px #35d08acc;animation:none}
.pvblip.no{background:linear-gradient(180deg,#7a2230,#501520);border-color:#ff9aa6;animation:pvshake .4s}
.pvblip.dim{opacity:.25}
@keyframes pvshake{20%{translate:-12px 0}40%{translate:12px 0}60%{translate:-8px 0}80%{translate:8px 0}}
/* 玩法 B：徵才快判 */
#pvB{position:absolute;inset:0;display:none;flex-direction:column;align-items:center;justify-content:space-evenly;padding:10px;background:linear-gradient(180deg,#0c1528,#0a1120)}
.pvplay[data-m=B] #pvB{display:flex}
#pvcoreB,.pvtcoreB{display:flex;align-items:center;gap:16px;padding:8px 22px;border-radius:20px;background:#0b1526;border:2px solid #5c8dff88}
#pvcoreB .pvpic{font-size:64px}
#pvcoreB .pvsay{width:88px;height:88px;font-size:40px}
#pvcoreB>small{font-size:22px;color:#9fb4dc}
#pvdeck{position:relative;width:min(560px,86%);height:clamp(150px,34%,260px)}
.pvcard{position:absolute;inset:0;border-radius:24px;background:linear-gradient(160deg,#f7f9ff,#dfe7fa);color:#0e1830;border:3px solid #fff;box-shadow:0 18px 40px #000a,0 0 0 6px #5c8dff33;
 display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;touch-action:none;user-select:none;-webkit-user-select:none;cursor:grab;transition:transform .22s,opacity .22s}
.pvcard.drag{transition:none;cursor:grabbing}
.pvcard::before{content:"";position:absolute;top:10px;left:50%;width:74px;height:12px;margin-left:-37px;border-radius:8px;background:#0e183033}
.pvct{font-family:'AndikaEmbed',sans-serif;font-size:22px;font-weight:800;letter-spacing:3px;color:#3350a8}
.pvcw{font-family:'AndikaEmbed',sans-serif;font-size:clamp(34px,5.2vmin,54px);font-weight:800;text-align:center;line-height:1.1;padding:0 14px}
.pvstamp{font-family:'AndikaEmbed',sans-serif;position:absolute;top:16px;font-size:26px;font-weight:900;padding:2px 14px;border-radius:10px;border:4px solid;opacity:0;letter-spacing:2px;line-height:1.3}
.pvstamp.h{right:16px;color:#0c8a4f;transform:rotate(10deg)}.pvstamp.p{left:16px;color:#c22a3c;transform:rotate(-10deg)}
.pvcard.back{transform:scale(.94) translateY(14px);opacity:.55;pointer-events:none}
.pvcard.outL{transform:translateX(-130%) rotate(-18deg);opacity:0}
.pvcard.ok{box-shadow:0 0 0 6px #35d08a,0 0 46px #35d08acc}.pvcard.ok .pvstamp.h{opacity:1}
.pvcard.no{box-shadow:0 0 0 6px #ff6b7d,0 0 40px #ff6b7daa;animation:pvshake .4s}
#pvbtns{display:flex;gap:18px;width:min(560px,86%)}
#pvbtns button,.pvtbtn{flex:1;min-height:72px;border-radius:20px;font-family:'AndikaEmbed',"PingFang TC","Noto Sans TC",sans-serif;font-size:26px;font-weight:800;line-height:1.2;cursor:pointer;touch-action:manipulation}
#pvpass,.pvtbtn.p{background:linear-gradient(180deg,#3a2230,#2a1620);border:2px solid #ff8394;color:#ffd4da}
#pvhire,.pvtbtn.h{background:linear-gradient(180deg,#135a3b,#0d3f2a);border:2px solid #57e6a3;color:#d4ffe9}
#pvbtns small,.pvtbtn small{display:block;font-size:22px;font-weight:500;opacity:.85}
/* 開場說明：3 幕秒懂動畫（🎯 怎麼玩 ➜ ⚠ 注意 ➜ 📘 你會學會） */
.pvtut{max-width:900px;margin:8px auto 0;--pvk:1}
.pvtabs{display:flex;gap:8px;justify-content:center;margin-bottom:8px}
.pvtabs i{font-style:normal;flex:1;max-width:260px;padding:6px 8px;border-radius:14px;border:2px solid var(--line);background:var(--tint);color:var(--soft);font-size:22px;font-weight:700;line-height:1.3;white-space:nowrap}
.pvtabs i.on{background:#1B2B4B;border-color:#1B2B4B;color:#ffd45e;box-shadow:0 0 0 3px #D9A52066}
.pvtabs i.did{border-color:#2E9358;color:#1F7A44}
.pvstage{position:relative;height:clamp(250px,36vh,400px);border-radius:22px;overflow:hidden;background:#0a1120;border:2px solid #24365c;color:#e8eefc;text-align:center}
.pvstage *{box-sizing:border-box}
.pvstage .pvblip{cursor:default;min-width:0;min-height:56px;font-size:24px;padding:6px 14px;animation:none;transition:opacity .3s,background .3s}
.pvstage .pvpic{font-size:52px}.pvstage .pvzh{font-size:24px}
.pvtcore{padding:8px 16px}
.pvstage .pvscope{width:min(90%,560px)}
.pvfing{position:absolute;z-index:5;font-size:54px;line-height:1;left:50%;top:110%;transition:left calc(.6s*var(--pvk)),top calc(.6s*var(--pvk)),opacity .3s;pointer-events:none;filter:drop-shadow(0 4px 6px #000a)}
.pvfing.tap{animation:pvtap .45s}
@keyframes pvtap{50%{transform:scale(.72)}}
.pvcol{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:space-evenly;padding:10px 14px}
.pvrow{display:flex;align-items:center;justify-content:center;gap:14px;flex-wrap:wrap;opacity:0;transform:translateY(10px);transition:opacity .4s,transform .4s;width:100%}
.pvrow.on{opacity:1;transform:none}
.pvlab{font-size:24px;font-weight:700;white-space:nowrap}
.pvmeter{flex:1;max-width:360px;height:26px;border-radius:999px;background:#141d31;border:1px solid #2a3a5e;overflow:hidden}
.pvmeter i{display:block;height:100%;width:0;border-radius:999px;background:linear-gradient(90deg,#39d7ff,#ffd45e);transition:width calc(.9s*var(--pvk))}
.pvnum{font-family:'AndikaEmbed',sans-serif;font-size:32px;font-weight:800;color:#ffd45e;min-width:110px;text-align:left}
.pvnum.lo{color:#9fb4dc}
.pvbad{font-size:26px;font-weight:800;color:#ff9aa6}
.pvchip{padding:6px 16px;border-radius:999px;background:#141d31;border:1.5px solid #38508a;font-size:22px;font-weight:700;white-space:nowrap}
.pvsyl{font-family:'AndikaEmbed',sans-serif;font-size:clamp(44px,7vw,76px);font-weight:800;line-height:1.1;white-space:nowrap}
.pvsyl span{color:#33486e;transition:color .3s,text-shadow .3s;padding:0 2px}
.pvsyl span.on{color:#39d7ff;text-shadow:0 0 18px #39d7ff88}
.pvsyl.all span{color:#fff;text-shadow:0 0 22px #ffd45eaa}
.pvsyl span.same{color:#5d6f92}.pvsyl span.diff{color:#ffd45e;text-shadow:0 0 18px #ffd45e99;border-bottom:5px solid #ffd45e}
.pvtdeck{position:relative;width:min(380px,74%);height:104px;flex:none}
.pvstage .pvtcoreB{padding:2px 16px;gap:10px}.pvstage .pvtcoreB .pvpic{font-size:42px}
.pvtop{display:flex;align-items:center;justify-content:center;gap:10px;flex-wrap:wrap}.pvtop .pvchip{opacity:0;transition:opacity .4s}.pvtop .pvchip.on{opacity:1}
.pvtdeck .pvcard{cursor:default;transition:transform calc(.5s*var(--pvk)),opacity .3s}
.pvtdeck .pvcw{font-size:36px;line-height:1}.pvtdeck .pvct{font-size:22px;letter-spacing:1px;line-height:1.1;margin-top:8px}.pvtdeck .pvcard{gap:2px}
.pvtdeck .pvstamp{font-size:22px;top:8px;transition:opacity .3s}.pvtdeck .pvstamp.on{opacity:1}
.pvtdeck .pvx{position:absolute;right:10px;bottom:-4px;line-height:1;font-size:60px;font-weight:900;color:#ff4d63;opacity:0;transform:scale(2);transition:opacity .25s,transform .25s;text-shadow:0 0 14px #000;z-index:3}
.pvtdeck .pvx.on{opacity:1;transform:none}
.pvtbtns{display:flex;gap:12px;width:min(380px,74%)}
.pvtbtn{min-height:50px;font-size:22px;display:flex;align-items:center;justify-content:center;cursor:default;transition:box-shadow .3s,transform .3s}
.pvtbtn.on{box-shadow:0 0 0 4px #ffd45e,0 0 22px #ffd45e88;transform:scale(1.05)}
.pvpair{display:flex;gap:18px;justify-content:center;width:100%}
.pvpair>div{display:flex;flex-direction:column;align-items:center;gap:6px;flex:1;max-width:400px}
.pvpair .pvtdeck{width:100%}
.pvcap{min-height:44px;margin:8px 0 4px;font-size:clamp(24px,calc(15px + 1.2vw),32px);font-weight:700;line-height:1.3}
.pvctl{display:flex;justify-content:center;gap:10px;flex-wrap:wrap}
.pvctl button{min-height:56px;padding:0 18px;border-radius:14px;border:2px solid var(--line);background:#fff;color:var(--navy);font-size:22px;font-weight:700;line-height:1;font-family:inherit;cursor:pointer;white-space:nowrap;touch-action:manipulation}
.pvctl button.on{background:#1B2B4B;border-color:#1B2B4B;color:#fff}
.pvpaused *{animation-play-state:paused!important}
.cp-intro .ctitle small{display:block;font-size:max(22px,var(--t2));color:var(--goldt)}
.cp-intro .startbar{margin-top:8px}
.cp-intro .cbest{min-height:0}.cp-intro .clog{min-height:0;margin:4px 0}
#cgo:disabled{background:#B7BFCF;color:#fff;box-shadow:none}
#cgo.pvready{animation:pvglow 1.2s ease-in-out infinite}
@keyframes pvglow{50%{box-shadow:0 4px 0 #A57A10,0 0 0 8px #D9A52055,0 0 30px #D9A520}}
/* 挑戰中〔❓ 怎麼玩〕：整個蓋住、計時暫停 */
#pvhelpbox{position:fixed;inset:0;z-index:36;background:#070b14f2;display:flex;align-items:center;justify-content:center;padding:12px;overflow:auto}
#pvhelpbox[hidden]{display:none}
.pvhelpin{width:min(940px,100%);text-align:center;color:#e8eefc}
.pvhelpin .pvtabs i{background:#141d31;border-color:#2a3a5e;color:#8fa3c8}
.pvhelpin .pvtabs i.on{background:#ffd45e;border-color:#ffd45e;color:#1B2B4B}
.pvhelpin .pvctl button{background:#141d31;border-color:#2a3a5e;color:#e8eefc}
.pvhelpin .pvctl button.on{background:#2b5cff;border-color:#8fb0ff}
.pvhelpin .go{margin-top:10px}
.pvhpz{font-size:22px;color:#8fa3c8;margin-bottom:6px}
@media (max-height:860px) and (orientation:landscape){
 .pvplay .crys i{width:38px;height:38px;font-size:22px}.pvpic{font-size:60px}.pvsay{width:96px;height:96px;font-size:44px}
 .pvstage{height:clamp(230px,33vh,300px)}.cp-intro .ctitle{font-size:30px}.pvcap{margin:4px 0 2px;min-height:38px}
 .cp-intro .cnote{margin:6px 0 0}
}
@media (max-width:560px){.pvtabs i{font-size:22px;white-space:normal}.pvblip{min-width:150px}.cp-intro .startbar{position:sticky;bottom:6px;z-index:3}.cp-intro .ctitle{font-size:26px}.pvstage{height:200px}}
@media (prefers-reduced-motion:reduce){.pvblip,.pvsweep,.pvscr,#cgo.pvready{animation:none}}
/* 答錯：綠底解說頁 */
.cp-wrong{background:#E3F4E8;border:4px solid #2E9358;border-radius:24px;padding:16px;color:#123D22}
.cwt{font-size:var(--big);font-weight:700}
.cwyou{font-size:max(22px,var(--t2));margin:8px 0;min-height:1.5em}
.cwyou s{display:inline-block;text-decoration:none;font-family:'AndikaEmbed',sans-serif;font-weight:700;color:#B3261E;background:#FBE8EB;border:2px solid #CF3F55;border-radius:12px;padding:0 12px}
.cwok{display:flex;align-items:flex-end;justify-content:center;gap:16px;flex-wrap:wrap;background:#fff;border-radius:20px;padding:12px 16px;margin:8px auto;max-width:900px}
.cwok .pic{font-size:72px;line-height:1}
.cwok .tk{display:flex;flex-direction:column;align-items:center}
.cwok .tk b{font-family:'AndikaEmbed',sans-serif;font-size:clamp(34px,calc(18px + 3vw),64px);line-height:1.15;color:var(--navy)}
.cwok .tk small{font-size:max(22px,var(--t2));font-weight:700;color:#1F7A44}
.cwz{font-size:var(--big);font-weight:700}
.cwbar{display:flex;justify-content:center;gap:16px;align-items:center;margin-top:12px;flex-wrap:wrap}
.cwsay{min-width:72px;min-height:72px;border-radius:50%;border:0;background:#1F7A44;color:#fff;font-size:32px;cursor:pointer}
/* 寶箱、成績 */
/* 🎁 寶箱 ＝ 職業金屬徽章（2026-12-19 第二次：從 preview/2026-12-19_chest 換進來）。全部 bx 開頭；蓋一整頁（深色）。 */
#bxstage{position:fixed;inset:0;z-index:60;display:none;overflow:hidden;overscroll-behavior:contain;background:#0a1120;background-image:radial-gradient(1200px 700px at 80% -10%,#16233f 0,transparent 60%),radial-gradient(900px 600px at 0 110%,#10283a 0,transparent 60%);color:#e8eefc;font-size:22px;line-height:1.35;text-align:center}
#bxstage[data-p=pick],#bxstage[data-p=open],#bxstage[data-p=show]{display:flex}
#bxstage[data-p=cab]{display:block;overflow-y:auto;-webkit-overflow-scrolling:touch}
.bxp{display:none;flex:1;flex-direction:column;align-items:center;justify-content:center;gap:16px;text-align:center;padding:16px;position:relative;min-width:0}
#bxstage[data-p=pick] #bxpick,#bxstage[data-p=open] #bxopen,#bxstage[data-p=show] #bxshow,#bxstage[data-p=cab] #bxcab{display:flex}
.bxbar{display:flex;flex-wrap:wrap;gap:8px;align-items:center;justify-content:center}
.bxbtn{min-height:64px;padding:0 24px;border-radius:16px;background:#141d31;border:2px solid #2a3a5e;color:#e8eefc;font-size:24px;font-weight:700;white-space:nowrap;cursor:pointer;touch-action:manipulation}
.bxbtn.bxgold{background:linear-gradient(180deg,#ffd45e,#f0a51c);color:#231700;border-color:#ffe9a8}
.bxh{font-size:34px;font-weight:800}
.bxs{font-size:26px;color:#a9bbdf}
#bxchests{display:flex;gap:clamp(14px,4vw,48px);align-items:flex-end;justify-content:center}
.bxchest{position:relative;width:clamp(150px,22vw,230px);aspect-ratio:1/.86;background:none;border:0;padding:0;cursor:pointer;touch-action:manipulation;animation:bxbob 2.2s ease-in-out infinite;filter:drop-shadow(0 0 12px #ffd45e66) drop-shadow(0 8px 8px #000a)}
.bxchest:nth-child(2){animation-delay:-.7s}.bxchest:nth-child(3){animation-delay:-1.4s}
@keyframes bxbob{50%{transform:translateY(-10px)}}
.bxlid,.bxbox{position:absolute;left:0;right:0;border:4px solid #1c0f05;background:linear-gradient(180deg,#8a5a2c,#5a3819)}
.bxlid{top:0;height:42%;border-radius:46% 46% 8px 8px/70% 70% 8px 8px;background:linear-gradient(180deg,#a8703a,#6e4520);transform-origin:50% 100%;transition:transform .35s cubic-bezier(.3,1.6,.5,1)}
.bxbox{bottom:0;height:60%;border-radius:8px 8px 14px 14px}
.bxlid::before,.bxbox::before{content:"";position:absolute;top:0;bottom:0;left:16%;width:12%;background:linear-gradient(90deg,#b8862a,#ffd45e,#b8862a);box-shadow:calc(clamp(150px,22vw,230px)*.56) 0 0 #d9a520;border-left:2px solid #0b0f1a;border-right:2px solid #0b0f1a}
#bxbig .bxlid::before,#bxbig .bxbox::before{box-shadow:calc(clamp(200px,30vmin,300px)*.56) 0 0 #d9a520}
.bxbox::after{content:"";position:absolute;left:50%;top:-14%;width:20%;aspect-ratio:1/1.15;transform:translateX(-50%);border-radius:6px 6px 40% 40%;background:radial-gradient(circle at 50% 42%,#0b0f1a 0 16%,transparent 17%),linear-gradient(180deg,#ffe08a,#d9a520);border:3px solid #0b0f1a}
.bxseam{position:absolute;left:4%;right:4%;top:40%;height:6%;border-radius:50%;background:var(--bxc,#fff);filter:blur(6px);opacity:0;transition:opacity .25s,height .25s}
.bxcrack{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}
.bxcrack path{fill:none;stroke:var(--bxc,#fff);stroke-width:2.2;stroke-linecap:round;opacity:0;filter:drop-shadow(0 0 5px var(--bxc,#fff))}
.bxchest[data-hit="1"] .bxcrack path:nth-child(-n+2),.bxchest[data-hit="2"] .bxcrack path:nth-child(-n+5),.bxchest[data-hit="3"] .bxcrack path{opacity:1}
.bxchest[data-hit="1"] .bxseam{opacity:.5}.bxchest[data-hit="2"] .bxseam{opacity:.8;height:9%}.bxchest[data-hit="3"] .bxseam{opacity:1;height:14%}
.bxchest.bxdim{opacity:0;transform:scale(.6);transition:opacity .4s,transform .4s;animation:none;pointer-events:none}
#bxopen{justify-content:flex-end;padding-bottom:28px;gap:10px}
#bxbig{width:clamp(200px,30vmin,300px);animation:none;z-index:3}
#bxbig.bxs1{animation:bxsh1 .35s}#bxbig.bxs2{animation:bxsh2 .4s}#bxbig.bxs3{animation:bxsh3 .5s}
@keyframes bxsh1{25%{transform:translateX(-5px) rotate(-1deg)}75%{transform:translateX(5px) rotate(1deg)}}
@keyframes bxsh2{20%{transform:translateX(-10px) rotate(-2deg)}40%{transform:translateX(10px) rotate(2deg)}60%{transform:translateX(-8px)}80%{transform:translateX(8px)}}
@keyframes bxsh3{15%{transform:translate(-16px,3px) rotate(-3deg)}30%{transform:translate(16px,-3px) rotate(3deg)}45%{transform:translate(-14px,2px) rotate(-2deg)}60%{transform:translate(14px,-2px) rotate(2deg)}80%{transform:translate(-6px,0)}}
#bxbig.bxpop .bxlid{transform:translateY(-34%) rotate(-24deg)}
#bxbig.bxpop .bxseam{opacity:1;height:22%;filter:blur(10px)}
#bxpips{display:flex;gap:12px;justify-content:center}
#bxpips i{width:22px;height:22px;border-radius:50%;border:3px solid #5d6f92;transition:all .2s}
#bxpips i.bxon{background:#ffd45e;border-color:#ffd45e;box-shadow:0 0 14px #ffd45e}
#bxtap{font-size:30px;font-weight:800;min-height:42px}
#bxbeam{position:absolute;left:50%;bottom:22%;width:clamp(90px,16vmin,170px);height:0;transform:translateX(-50%);border-radius:60px 60px 0 0;opacity:0;z-index:2;background:linear-gradient(0deg,var(--bxc) 0,transparent 100%);
 background:linear-gradient(0deg,var(--bxc) 0,color-mix(in srgb,var(--bxc) 55%,transparent) 55%,transparent 100%);filter:blur(3px);transition:height .5s cubic-bezier(.2,.9,.3,1),opacity .3s,width .3s}
#bxbeam.bxon{height:80%;opacity:.95}
#bxbeam.bxrb{background:linear-gradient(90deg,#ff5d6c,#ffb03a,#ffe75e,#5fe38a,#4fc3ff,#b07cff,#ff7ad9);-webkit-mask:linear-gradient(0deg,#000 0,#000 50%,transparent 100%);mask:linear-gradient(0deg,#000 0,#000 50%,transparent 100%);filter:blur(2px)}
#bxbeam.bxw1{width:clamp(110px,20vmin,210px)}#bxbeam.bxw2{width:clamp(130px,24vmin,250px)}#bxbeam.bxw3{width:clamp(150px,28vmin,290px)}#bxbeam.bxw4{width:clamp(180px,34vmin,340px)}
#bxbeam.bxjump{animation:bxjump .45s}
@keyframes bxjump{0%{filter:blur(3px) brightness(3)}40%{transform:translateX(-50%) scaleX(1.5)}100%{filter:blur(3px) brightness(1)}}
#bxtier{position:absolute;left:0;right:0;top:9%;font-size:clamp(40px,8vmin,84px);font-weight:900;letter-spacing:6px;color:var(--bxc);text-shadow:0 0 26px var(--bxc);opacity:0;z-index:4;pointer-events:none}
#bxtier.bxon{opacity:1;animation:bxtin .4s}
@keyframes bxtin{from{transform:scale(1.8);opacity:0}}
#bxstage.bxquake{animation:bxquake .45s}
@keyframes bxquake{20%{transform:translate(-6px,3px)}40%{transform:translate(6px,-3px)}60%{transform:translate(-4px,2px)}80%{transform:translate(4px,-2px)}}
#bxflash{position:absolute;inset:0;background:#fff;opacity:0;pointer-events:none;z-index:9}
#bxflash.bxon{animation:bxflash .7s ease-out}
#bxflash.bxlong{animation:bxflash 1.3s ease-out}
@keyframes bxflash{0%{opacity:0}18%{opacity:1}100%{opacity:0}}
#bxshow{gap:8px}
#bxrays{position:absolute;left:50%;top:44%;width:160vmax;height:160vmax;margin:-80vmax 0 0 -80vmax;border-radius:50%;opacity:0;pointer-events:none;background:repeating-conic-gradient(from 0deg,#ffffff22 0 7deg,transparent 7deg 20deg);
 background:repeating-conic-gradient(from 0deg,color-mix(in srgb,var(--bxc) 34%,transparent) 0 7deg,transparent 7deg 20deg);-webkit-mask:radial-gradient(circle,#000 0,transparent 46%);mask:radial-gradient(circle,#000 0,transparent 46%);animation:bxspin 26s linear infinite}
#bxshow.bxgo #bxrays{opacity:.8;transition:opacity .8s}
@keyframes bxspin{to{transform:rotate(360deg)}}
#bxstage.bxlegend{background:radial-gradient(circle at 50% 44%,#5a4206 0,#2a1d02 55%,#120c00 100%);box-shadow:0 0 0 3px #ffd45e88 inset,0 0 60px #ffb03a88 inset}
#bxstage.bxlegend #bxrays{background:repeating-conic-gradient(from 0deg,#ffe9a8aa 0 6deg,transparent 6deg 15deg)}
#bxnew{font-size:34px;font-weight:900;letter-spacing:2px;padding:2px 22px;border-radius:999px;background:#ff3d6e;color:#fff;box-shadow:0 0 24px #ff3d6eaa;opacity:0;z-index:2}
#bxnew.bxup{background:linear-gradient(90deg,#2b5cff,#8a5cff)}
#bxshow.bxgo #bxnew{opacity:1;animation:bxtin .45s .9s both}
#bxbadgeW{position:relative;z-index:2;width:clamp(210px,36vmin,330px);aspect-ratio:1;opacity:0}
#bxshow.bxgo #bxbadgeW{opacity:1;animation:bxout 1.1s cubic-bezier(.2,1.3,.4,1) both}
#bxstage.bxlegend #bxshow.bxgo #bxbadgeW{animation-duration:1.9s}
@keyframes bxout{0%{transform:scale(.05) rotateY(900deg);filter:brightness(4)}70%{filter:brightness(1.6)}100%{transform:none;filter:none}}
#bxtname{font-size:clamp(34px,6vmin,58px);font-weight:900;letter-spacing:4px;color:var(--bxc);text-shadow:0 0 22px var(--bxc);z-index:2;line-height:1.1}
#bxword{z-index:2;display:flex;align-items:baseline;gap:14px;flex-wrap:wrap;justify-content:center;background:none;border:0;padding:4px 10px;min-height:60px;border-radius:14px;cursor:pointer;color:inherit}
#bxword b{font-family:'AndikaEmbed',sans-serif;font-size:clamp(34px,5.4vmin,52px);color:#fff}
#bxword span{font-size:26px;color:#cfe0ff}
#bxplus{z-index:2;font-size:24px;font-weight:700;color:#ffd45e}
#bxshow .bxbar{z-index:2}
.bxpt{position:absolute;left:50%;top:44%;width:12px;height:12px;border-radius:3px;background:var(--bxc);pointer-events:none;z-index:1;animation:bxpt 1.4s ease-out forwards}
@keyframes bxpt{to{transform:translate(var(--dx),var(--dy)) rotate(540deg);opacity:0}}
.bxbadge{position:relative;display:block;width:100%;aspect-ratio:1;background:none;border:0;padding:0;border-radius:50%;cursor:pointer;touch-action:manipulation}
.bxbadge svg{position:absolute;inset:0;width:100%;height:100%;overflow:visible;filter:drop-shadow(0 4px 0 var(--bxd)) drop-shadow(0 9px 10px #000a)}
.bxbadge .bxic{position:absolute;left:0;right:0;top:50%;transform:translateY(-54%);font-size:var(--bxi,84px);line-height:1;text-align:center;filter:drop-shadow(0 3px 3px #0009)}
.bxbadge .bxshine{position:absolute;inset:7%;border-radius:50%;overflow:hidden;pointer-events:none}
.bxbadge .bxshine::after{content:"";position:absolute;top:-20%;bottom:-20%;left:-60%;width:38%;transform:skewX(-20deg);background:linear-gradient(90deg,transparent,#fff9,transparent);animation:bxsweep 3.2s ease-in-out infinite}
@keyframes bxsweep{0%,55%{left:-60%}100%{left:130%}}
.bxbadge[data-t="4"]::before{content:"";position:absolute;inset:-5%;border-radius:50%;background:conic-gradient(#ff5d6c,#ffb03a,#ffe75e,#5fe38a,#4fc3ff,#b07cff,#ff7ad9,#ff5d6c);filter:blur(9px);opacity:.85;animation:bxspin 6s linear infinite}
.bxstars{position:absolute;left:0;right:0;bottom:9%;text-align:center;font-size:calc(var(--bxi,84px)*.2);letter-spacing:1px;color:#fff;text-shadow:0 1px 2px #000}
.bxt0{--bxc:#e0a06a;--bxd:#5b3413}.bxt1{--bxc:#dfe9f5;--bxd:#56616f}.bxt2{--bxc:#ffd45e;--bxd:#8a5f06}.bxt3{--bxc:#6fe6ff;--bxd:#0d5a78}.bxt4{--bxc:#ff9ae0;--bxd:#7a3fb0}
#bxcab{justify-content:flex-start;gap:10px;padding:0 12px 20px;min-height:100%}
#bxcabtop{position:sticky;top:0;z-index:5;width:100%;display:flex;flex-wrap:wrap;gap:8px 20px;align-items:center;justify-content:center;padding:10px 0 8px;background:#0a1120;border-bottom:1.5px solid #24365c}
#bxcabh{font-size:32px;font-weight:800}
#bxcabh b{color:#ffd45e;font-family:'AndikaEmbed',sans-serif}
#bxcnt{display:flex;gap:8px;flex-wrap:wrap;justify-content:center}
#bxcnt span{padding:3px 14px;border-radius:999px;border:2px solid var(--bxc);color:var(--bxc);font-size:22px;font-weight:700;background:#0b1526}
#bxcabtip{font-size:22px;color:#a9bbdf;max-width:1100px}
#bxgrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(160px,1fr));gap:10px;width:100%;max-width:1400px;min-width:0}
.bxcell{min-width:0;display:flex;flex-direction:column;align-items:center;gap:2px;padding:10px 4px 8px;border-radius:16px;background:#0e1830;border:1.5px solid #22324f;min-height:200px}
.bxcb{width:96px}
.bxcell .bxbadge{--bxi:38px}
.bxcell.bxfresh{border-color:#ffd45e;box-shadow:0 0 0 3px #ffd45e88,0 0 26px #ffd45e66;animation:bxtin .5s}
.bxcell b{font-family:'AndikaEmbed',sans-serif;font-size:22px;line-height:1.15;text-align:center;color:#fff;overflow-wrap:anywhere;max-width:100%}
.bxcell small{font-size:22px;color:#a9bbdf;line-height:1.2;text-align:center}
.bxcell em{font-style:normal;font-size:22px;font-weight:800;color:var(--bxc)}
.bxlock{width:96px;height:96px;border-radius:50%;background:radial-gradient(circle at 40% 35%,#1c2740,#0b111f);border:3px dashed #2f4064;display:grid;place-items:center;font-size:44px;font-weight:900;color:#3d5180}
.bxcell.bxhid .bxlock{border-color:#5a3f86;color:#6f52a3}
#bxresb{margin:0 12px 8px 0}
@media (prefers-reduced-motion:reduce){.bxpt{display:none}}
.cbig{font-size:clamp(64px,12vw,120px);font-weight:700;color:var(--goldt);line-height:1}
.cstars{font-size:56px;letter-spacing:8px;line-height:1.2}
.cstars i{font-style:normal;color:#D5DAE4}.cstars i.on{color:var(--gold);animation:tpop .6s both}
.crow{display:flex;justify-content:center;gap:12px;flex-wrap:wrap;margin:12px 0}
.crow div{padding:8px 20px;border-radius:18px;background:var(--tint);border:2px solid var(--line);font-size:max(22px,var(--t2));font-weight:700}
.crow .up{background:#E9F7EE;border-color:#2E9358;color:#1F7A44}
.csent{min-height:56px;font-size:max(22px,var(--t2));font-weight:700;margin:8px 0}
.rlist{max-width:900px;margin:0 auto 24px;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;text-align:left}
.rlist div{padding:12px 16px;display:flex;gap:12px;align-items:center;font-size:var(--t3)}
.rlist span{font-size:36px;line-height:1}
.think{max-width:900px;margin:0 auto 24px;padding:24px;font-size:var(--big);font-weight:700;border:2px dashed var(--gold);background:#FFFBEF}
.think small{display:block;font-size:var(--t3);font-weight:400;color:var(--soft)}
.fx{position:fixed;inset:0;pointer-events:none;overflow:hidden;z-index:40}
.fx i{position:absolute;top:-30px;width:12px;height:18px;border-radius:3px;animation:fall 1.8s ease-in forwards}
@keyframes fall{to{transform:translateY(110vh) rotate(540deg)}}
#mid .map{max-width:min(1000px,88vh)}
.strip{padding-left:12px}
@media (max-height:860px){
 .medal{font-size:clamp(64px,11vh,110px)}
 .mt{margin:0}.ms{margin:0 0 12px}
 #mid .map{max-width:min(1000px,72vh);padding:8px}
 #mid .startbar,#refl .startbar{margin-top:16px}
 .bigsay{min-width:84px;min-height:84px;font-size:38px}
 .cstem{min-height:88px}.cstem .pic{font-size:56px}
 .copt{min-height:72px}
 .crule div{padding:8px 16px}.crule{margin:8px auto}.ctitle{margin:0}
 .cwok .pic{font-size:56px}
 .rlist div{padding:8px 16px}
 .think{padding:16px 24px;margin-bottom:16px}
}
/* 結果 */
.warn{max-width:1100px;margin:8px auto 0;padding:16px 24px;border-radius:16px;background:var(--gold2);border:1px solid #E8D18A;font-size:var(--t2)}
.warn b{color:var(--goldt)}
.cbox{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:24px;align-items:center;padding:24px}
.cmpr{width:100%;max-width:480px;margin:0 auto;display:block}
.cmpr .ndl{transform-origin:200px 200px;transition:transform 2.4s cubic-bezier(.15,.9,.25,1)}
.cmpr .shape{transform-origin:200px 200px;transform:scale(0);transition:transform 1.2s cubic-bezier(.2,1.3,.4,1)}
.cmpr.grow .shape{transform:scale(1)}
.cmpr .ti{transition:transform .4s}
.cmpr .glow{opacity:0;transition:opacity .6s}
.cmpr.grow .glow{opacity:1}
.tag{text-align:center;font-size:var(--t2);font-weight:700;color:var(--goldt);margin:16px 0 0}
.bars{display:flex;flex-direction:column;gap:12px}
.bar{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:4px 8px;align-items:center;font-size:var(--t2);font-weight:700}
.bar small{font-family:'AndikaEmbed',sans-serif;font-size:var(--t3);color:var(--soft);font-weight:400}
.bt{height:20px;border-radius:10px;background:var(--tint);overflow:hidden;grid-column:1/-1}
.bt i{display:block;height:100%;width:0;border-radius:10px;transition:width 1.2s ease}
.say1x{text-align:center;font-size:var(--t1);font-weight:700;line-height:1.4;margin:32px 0 8px}
.sub{text-align:center;font-size:var(--t2);color:var(--soft);margin:0 0 16px}
.tg{border-radius:var(--r);padding:24px;margin-top:16px;background:var(--b);border:1px solid var(--line)}
.tg h3{margin:0 0 4px;font-size:var(--t1);color:var(--c)}
.tg h3 small{font-family:'AndikaEmbed',sans-serif;font-size:var(--t3);color:var(--soft);font-weight:400}
.tg p{margin:0 0 16px}
.jg{display:grid;grid-template-columns:repeat(auto-fill,minmax(176px,1fr));gap:12px}
.jt{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;min-height:148px;padding:12px 8px;border-radius:16px;background:#fff;border:1px solid var(--line);box-shadow:var(--sh);text-align:center;cursor:pointer;opacity:0;transform:scale(.7);transition:transform .35s cubic-bezier(.3,1.6,.5,1),opacity .35s}
.jt.on,details[open] .jt{opacity:1;transform:none}
.jt .ji{font-size:44px;line-height:1.15}.jt .je{font-size:var(--t2);font-weight:700;line-height:1.2}.jt .jz{font-size:var(--t3);color:var(--soft)}
details.tg summary{cursor:pointer;list-style:none;min-height:56px;display:flex;align-items:center;gap:8px;font-size:var(--t2);font-weight:700;color:var(--c)}
details.tg summary::-webkit-details-marker{display:none}
details.tg summary::after{content:'▼';font-size:16px;margin-left:auto;color:var(--soft)}
details.tg[open] summary::after{content:'▲'}
details.tg summary small{font-family:'AndikaEmbed',sans-serif;font-size:var(--t3);font-weight:400;color:var(--soft)}
.again{display:flex;justify-content:center;gap:16px;flex-wrap:wrap;margin:48px 0 8px}
/* 職業圖鑑 */
.demo{display:grid;grid-template-columns:minmax(0,1.3fr) auto minmax(0,1fr);gap:16px;align-items:center;padding:24px;margin:0 0 24px}
.demo .dh{grid-column:1/-1;margin:0;font-size:var(--t2);font-weight:700}
.dbar{display:grid;grid-template-columns:7.5em minmax(0,1fr) 3em;gap:8px;align-items:center;font-size:var(--t3);margin:4px 0}
.dbar i{display:block;height:16px;border-radius:8px;background:var(--c);width:0;transition:width 1s ease}
.demo.go .dbar i{width:calc(var(--w) * 1%)}
.dbar.max{font-weight:700}
.demo.go .dbar.max i{box-shadow:0 0 0 3px var(--gold2);animation:glow 1s 1.1s 2}
@keyframes glow{50%{box-shadow:0 0 0 6px var(--gold)}}
.darr{font-size:40px;color:var(--gold)}
.dcol{border-radius:16px;border:2px solid var(--c);background:var(--b);padding:12px;text-align:center;min-height:150px;position:relative}
.dcol b{display:block;color:var(--c)}
.dchip{display:inline-flex;align-items:center;gap:4px;margin-top:8px;padding:4px 12px;border-radius:12px;background:#fff;border:1px solid var(--line);font-family:'AndikaEmbed',sans-serif;font-weight:700;opacity:0}
.demo.go .dchip{animation:flyin 1s 1.8s cubic-bezier(.3,1.3,.5,1) both}
@keyframes flyin{from{opacity:0;transform:translateX(-160px) scale(.6)}to{opacity:1;transform:none}}
.demo .rp{grid-column:1/-1;justify-self:start}
.dex{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:12px;align-items:start}
.dcolh{position:relative;border-radius:16px 16px 0 0;background:var(--c);color:#fff;text-align:center;padding:12px 4px}
.dcolh b{display:block;font-size:var(--t2)}
.dcolh small{font-family:'AndikaEmbed',sans-serif;font-size:var(--t3);opacity:.9}
.dcolb{display:flex;flex-direction:column;gap:12px;padding:12px 0 0}
.dc{position:relative;display:flex;flex-direction:column;align-items:center;gap:4px;padding:12px 8px;border-radius:16px;background:#fff;border:1px solid var(--line);border-top:4px solid var(--c);box-shadow:var(--sh);text-align:center;cursor:pointer;-webkit-tap-highlight-color:transparent}
.dc:active{transform:scale(.97)}
.dci{font-size:44px;line-height:1.1}
.dce{font-size:clamp(18px,calc(12px + .55vw),24px);font-weight:700;line-height:1.2}
.dcz{font-size:var(--t3);color:var(--soft)}
.dcb{display:flex;gap:8px;justify-content:center;margin-top:4px}
.tie{position:absolute;left:8px;top:8px;font-size:16px;font-weight:700;color:var(--goldt);background:var(--gold2);border-radius:8px;padding:0 8px}
.got{position:absolute;right:8px;top:8px;font-size:16px;display:none}
.dc.un .got{display:block}
.how{margin:24px 0 0;padding:24px;border-radius:var(--r);background:var(--tint);font-size:var(--t2)}
.how ol{margin:8px 0;padding-left:1.6em}.how li{margin:4px 0}
.how a{display:inline-flex;align-items:center;min-height:48px;font-size:var(--t3);font-weight:700}
.dexn{text-align:center;font-size:var(--t3);color:var(--soft);margin:16px 0 0}
/* 興趣成分＋音節（打開職業卡） */
#sheet{position:fixed;inset:0;z-index:50;display:none;background:rgba(27,43,75,.55);padding:16px;overflow-y:auto;-webkit-overflow-scrolling:touch}
#sheet.on{display:block;animation:fadein .25s}
.panel{position:relative;max-width:900px;margin:16px auto;background:#fff;border-radius:24px;padding:24px;box-shadow:0 24px 64px rgba(0,0,0,.25)}
.x{position:absolute;right:12px;top:12px;width:56px;height:56px;border-radius:50%;border:1px solid var(--line);background:#fff;font-size:24px;cursor:pointer}
.ph{display:flex;align-items:center;gap:16px;padding-right:56px;flex-wrap:wrap}
.ph .pi{font-size:72px;line-height:1}
.ph .pe{font-family:'AndikaEmbed',sans-serif;font-size:var(--t1);font-weight:700;line-height:1.1}
.ph .pz{font-size:var(--t2);color:var(--soft)}
.hows{margin:0 0 16px}.hows summary{cursor:pointer;min-height:48px;display:flex;align-items:center;font-size:var(--t3);font-weight:700}.hows .how{margin:0;padding:16px;font-size:var(--t3)}
.pexp{margin:16px 0;padding:16px;border-radius:16px;background:var(--tint);font-size:var(--t3)}
.pbars{display:flex;flex-direction:column;gap:8px}
.pb{display:grid;grid-template-columns:2.2em 8.2em minmax(0,1fr) 3.2em;gap:8px;align-items:center;font-size:var(--t2);opacity:0;transform:translateX(-12px);transition:opacity .3s,transform .3s}
.pb.on{opacity:1;transform:none}
.pb .md{font-size:1.2em;text-align:center}
.pb .pn2{font-weight:700;color:var(--c);white-space:nowrap}
.pb .pt{height:22px;border-radius:11px;background:var(--tint);overflow:hidden}
.pb .pt i{display:block;height:100%;width:0;background:var(--c);border-radius:11px;transition:width .9s cubic-bezier(.3,1,.4,1)}
.pb .pv{text-align:right;font-weight:700}
.psay{margin:16px 0 0;font-size:var(--t2);font-weight:700;line-height:1.5}
.pnote{margin:8px 0 0;font-size:var(--t3);color:var(--soft)}
.pnote a{display:inline-flex;align-items:center;min-height:48px}
.pfun{margin:16px 0 0;padding:16px;border-radius:16px;border:1px dashed var(--gold);background:#FFFBEF;font-size:var(--t3)}
.syls{margin:24px 0 0;padding:24px 0 0;border-top:1px solid var(--line)}
.syls h3{margin:0 0 16px;font-size:var(--t2)}
.plink{display:flex;gap:12px;flex-wrap:wrap;margin:24px 0 0}
/* 給老師看的證據 */
#ev{margin-top:48px;border:1px solid var(--line);border-radius:var(--r);padding:8px 16px 16px;box-shadow:var(--sh)}
#ev>summary{cursor:pointer;min-height:56px;display:flex;align-items:center;font-size:var(--t2);font-weight:700}
#ev h4{font-size:20px;margin:24px 0 8px}
#ev p,#ev li{font-size:17px;line-height:1.7}
.tw{overflow-x:auto;-webkit-overflow-scrolling:touch}
#ev table{border-collapse:collapse;font-size:16px;line-height:1.5;min-width:640px;width:100%}
#ev th,#ev td{border:1px solid var(--line);padding:8px;vertical-align:top;text-align:left}
#ev th{background:var(--tint)}
#ev small{font-size:16px;color:var(--soft)}
@media (max-width:999px){
 .g6{grid-template-columns:repeat(3,minmax(0,1fr))}
 .dex{grid-template-columns:repeat(3,minmax(0,1fr))}
}
@media (max-width:720px){
 .g3,.why{grid-template-columns:minmax(0,1fr)}
 .why div{display:flex;gap:16px;align-items:center;text-align:left;padding:16px}
 .why b{margin:0;font-size:40px}
 .rc{padding:16px}
 .cbox{grid-template-columns:minmax(0,1fr);padding:16px}
 .demo{grid-template-columns:minmax(0,1fr);padding:16px}
 .darr{transform:rotate(90deg);justify-self:center}
 .three div{padding:16px;gap:12px}
}
@media (max-width:600px){
 .app{padding:4px 12px 40px}
 .g6{grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}
 .dex{grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}
 .tc{padding:16px 4px}
 .top{min-height:56px}
 .homeln,.evln,.dexc{padding:0 12px}
 .strip{margin-bottom:8px}
 .qwrap{gap:8px}
 .qc{padding:12px 8px}
 .qi{font-size:48px;margin:0}
 .qz{font-size:22px;min-height:2.8em}
 .qa{margin-bottom:4px}
 .faces{gap:4px}
 .fc{min-height:76px;border-radius:14px}.fc b{font-size:32px}
 .fc span{white-space:normal;font-size:16px;line-height:1.15}
 .flip{min-height:112px}
 .face{padding:8px 12px;gap:12px}
 .rvi{font-size:44px}.rve{font-size:28px}
 .nav{margin-top:8px}
 .go{min-height:60px;padding:8px 20px}
 #quiz .go{font-size:22px}
 .ghost{min-height:60px;padding:8px 16px}
 .copts{gap:8px}.copt{min-height:72px;padding:4px 6px;font-size:22px}
 .bigsay{min-width:72px;min-height:72px;font-size:32px;box-shadow:0 0 0 6px var(--gold2)}
 .cstem{min-height:76px}.cstem .pic{font-size:48px}
 .crule{grid-template-columns:minmax(0,1fr);gap:6px}.crule div{padding:6px 12px}.crule b{font-size:30px}
 .crys i{width:34px;height:34px;font-size:18px}.crys{gap:4px}
 #chal-s .go{min-height:56px}
 .tyen{padding:2px 8px}
 .medal{font-size:64px}
 .rlist{gap:4px;margin-bottom:12px}.rlist div{padding:8px;gap:8px;font-size:16px;line-height:1.3}.rlist span{font-size:24px}
 .think{padding:12px 16px;font-size:20px;margin-bottom:12px}
 #refl .mt{font-size:26px}#refl .startbar{margin-top:12px}
 .panel{padding:16px;margin:8px auto}
 .pb{grid-template-columns:1.8em 6.4em minmax(0,1fr) 2.8em;gap:4px;font-size:18px}
 .ph .pi{font-size:56px}
 .dce{font-size:18px}
 .dc{padding:12px 4px}
 .dcolh{padding:8px 2px}
}
@media (min-width:1600px){:root{--t2:32px;--t3:24px;--big:42px;--t1:56px}.rail .sn{width:40px;height:40px;margin:-20px 0 0 -20px;font-size:20px}}
@media (prefers-reduced-motion:reduce){*{animation:none!important;transition:none!important}.fx{display:none}.cmpr .shape{transform:scale(1)}.jt{opacity:1;transform:none}.pb{opacity:1;transform:none}}
${SA.CSS}
</style>
</head>
<body data-s="start">
<main class="app">
<div class="top"><a class="homeln" href="index.html">🏠 首頁</a><a class="evln" href="#ev" id="evgo">📚 給老師看的證據</a><div class="dexc" id="dexc" aria-live="polite">📖 職業圖鑑 <b id="dexn">0</b> / ${QJOBS.length}</div></div>

<section class="scr on" id="start">
 <div class="hero">
  <span class="kick">🧭 職業探險家任務</span>
  <h1>職業興趣探險</h1>
  <svg class="compass0" viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="54" fill="#fff" stroke="#1B2B4B" stroke-width="5"/><circle cx="60" cy="60" r="44" fill="none" stroke="#D9A520" stroke-width="2"/><g class="ndl"><polygon points="60,18 68,60 52,60" fill="#D9A520"/><polygon points="60,102 68,60 52,60" fill="#1B2B4B"/></g><circle cx="60" cy="60" r="6" fill="#fff" stroke="#1B2B4B" stroke-width="3"/></svg>
  <p>30 件工作上真的會做的事，你喜歡哪些？走完 5 個關卡站，收集職業、學會英文，最後打開你的「興趣羅盤」。</p>
  <div class="startbar" style="margin-top:16px"><button class="go" id="bxhome">🏅 徽章櫃</button></div>
 </div>

 <section class="sec" aria-labelledby="h-res">
  <h2 id="h-res">研究根據</h2>
  <p class="one">這個活動不是隨便出題，每一個部分都有出處。</p>
  <div class="g3">
   <div class="card rc"><span class="ri">🇺🇸</span><h3>改編自美國勞動部 O*NET「職業興趣量表」</h3><q>“${esc(ipC.quotes[0])}”</q><a href="https://www.onetcenter.org/IP.html" target="_blank" rel="noopener">onetcenter.org/IP.html ↗</a></div>
   <div class="card rc"><span class="ri">📚</span><h3>何倫 Holland 六種興趣理論：研究歷史很長、輔導老師很常使用</h3><q>“${esc(holC.quotes[1])}”<br>“${esc(holC.quotes[2])}”</q><a href="https://www.onetcenter.org/IP.html" target="_blank" rel="noopener">onetcenter.org/IP.html ↗</a></div>
   <div class="card rc"><span class="ri">🔬</span><h3>研究發現：小學生的興趣還在改變</h3><q>“${esc(tr2C.quotes[0])}”</q><a href="${doi['Tracey & Ward 1998']}" target="_blank" rel="noopener">Tracey &amp; Ward 1998 ↗</a><a href="${doi['Tracey 2002']}" target="_blank" rel="noopener" style="margin-top:0">Tracey 2002 ↗</a></div>
  </div>
 </section>

 <section class="sec" aria-labelledby="h-why">
  <h2 id="h-why">為什麼做這個測驗</h2>
  <p class="one">這個測驗幫你做到三件事：</p>
  <div class="why">
   <div class="card"><b>🔍</b>發現自己<em class="nowx">現在</em>最喜歡做哪些事</div>
   <div class="card"><b>🗺️</b>認識很多以前不知道的工作</div>
   <div class="card"><b>🔤</b>學會這些工作的英文</div>
  </div>
 </section>

 <section class="sec" aria-labelledby="h-six">
  <h2 id="h-six">六種興趣</h2>
  <p class="one">每個人六種興趣都有，只是多少不一樣。</p>
  <div class="g6">
${ORDER.split('').map(t => `   <div class="card tc" style="--c:${TY[t].c}"><span class="ti">${TY[t].ic}</span><span class="tf">${TY[t].f}</span><span class="te">${tyEn(t)}</span><span class="td">${TY[t].d}</span></div>`).join('\n')}
  </div>
 </section>

 <section class="sec" aria-labelledby="h-three">
  <h2 id="h-three">開始之前，先記住三句話</h2>
  <div class="three">
   <div class="card"><span>1️⃣</span><p style="margin:0">這個測驗幫你發現：你<em>現在</em>最喜歡做哪些事。</p></div>
   <div class="card"><span>2️⃣</span><p style="margin:0">你現在喜歡的事，長大以後可能會不一樣——就像以前喜歡的玩具，現在可能不玩了。</p></div>
   <div class="card"><span>3️⃣</span><p style="margin:0">所以結果不是「你以後一定要做什麼」，而是「可以先去認識哪些工作」。</p></div>
  </div>
  <div class="startbar"><button class="go gold" id="go">🧭 開始探險任務 ▶</button></div>
  <div class="note">⚠️ <b>僅供參考</b>：這是參考 O*NET 興趣量表改寫的<b>探索活動</b>，不是正式的測驗。不問名字、不存資料；每一種工作男生女生都可以做。</div>
 </section>
</section>

<section class="scr mis" id="mission">
 <svg class="cmp" viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="54" fill="#fff" stroke="#1B2B4B" stroke-width="5"/><text x="60" y="22" text-anchor="middle" font-size="14" font-weight="700" fill="#1B2B4B">N</text><circle cx="60" cy="60" r="44" fill="none" stroke="#D9A520" stroke-width="2"/><g class="ndl"><polygon points="60,18 68,60 52,60" fill="#D9A520"/><polygon points="60,102 68,60 52,60" fill="#1B2B4B"/></g><circle cx="60" cy="60" r="6" fill="#fff" stroke="#1B2B4B" stroke-width="3"/></svg>
 <div class="h2" id="loc">🧭 定位中…</div>
 <div class="map hide0" id="map1"></div>
 <div class="card brief hide0" id="brief">
  <div><span>🏝️</span><p>任務：走完 <b>5 個關卡站</b>，每一站有 6 件工作上會做的事。</p></div>
  <div><span>🔓</span><p>每回答一題，卡片就會翻面，<b>解鎖一個職業</b>，收進你的 📖 職業圖鑑。</p></div>
  <div><span>⚡</span><p>每一站最後有「圖鑑挑戰」：聽英文，找出剛剛解鎖的職業。</p></div>
  <div><span>💗</span><p>沒有對錯，照你<b>現在</b>的感覺選。</p></div>
 </div>
 <div class="startbar hide0" id="sailbar"><button class="go gold" id="sail">⛵ 出發！</button></div>
</section>

<section class="scr" id="quiz" aria-live="polite">
 <div class="strip"><div class="rail" id="rail" aria-hidden="true"><div class="fill" id="fill"></div>${[1, 2, 3, 4, 5].map(k => `<span class="sn" style="left:calc(12px + (100% - 24px) * ${k / 5 - 0.1})">${k}</span>`).join('')}<span class="ship" id="ship">⛵</span></div><span class="pn" id="pn"></span></div>
 <div class="qwrap">
  <div class="card qc" id="qc">
   <span class="qlv" id="lv"></span>
   <div class="qi" id="qi"></div>
   <div class="qz" id="qz"></div>
   <div class="qa">你喜歡做這件事嗎？</div>
   <div class="faces" id="faces">
${FACES.map(([f, t, v]) => `    <button class="fc" data-v="${v}" aria-label="${t}"><b>${f}</b><span>${t}</span></button>`).join('\n')}
   </div>
  </div>
  <div class="flip" id="flip">
   <div class="in">
    <div class="face front"><b>🔒</b><span>回答後，翻開一個職業</span></div>
    <div class="face back"><span class="rvi" id="ri"></span><span class="rvt"><span class="rve" id="re"></span><span class="rvz" id="rz"></span><button class="rvs" id="say">🔊 再聽一次</button></span></div>
   </div>
  </div>
 </div>
 <div class="nav"><button class="ghost" id="back">◀ 上一題</button><button class="go" id="next" disabled>下一題 ▶</button></div>
</section>

<section class="scr cen" id="mid">
 <div class="medal">🏅</div>
 <div class="mt" id="mt"></div>
 <div class="ms" id="ms"></div>
 <div class="map" id="map2"></div>
 <div class="startbar"><button class="go gold" id="chal">⚡ 開始圖鑑挑戰 ▶</button></div>
 <div class="qlk" id="qlk" hidden><i>🔒</i><b>⚡ 圖鑑挑戰：老師 還沒 開放</b><small id="qlkt"></small><button class="go" id="qlkgo">▶ 繼續探險</button></div>
</section>

<section class="scr cen" id="chal-s" data-p="intro">
 <div class="cp cp-intro">
  <div class="ctitle" id="cit"></div>
  <div class="pvtut" id="pvtut"></div>
  <div class="startbar"><button class="go gold" id="cgo" disabled>👌 懂了，開始！</button></div>
  <div class="cbest" id="cbest"></div>
  <div class="clog" id="clog"></div>
  <p class="cnote">⏱ 每題 15 秒　🔥 連對 3 題 ✖2　👑 第 7 題總複習 ✖2　｜　只練英文，<b>不算進興趣分數</b></p>
 </div>
 <div class="cp cp-play pvplay" id="pvplay" data-m="A">
  <div class="chd"><span id="chn"></span><button type="button" class="pvhelp" id="pvhelp">❓ 怎麼玩</button><span class="chsc" id="chsc">⚡ <b id="cpts">0</b></span></div>
  <div class="crys" id="crys"></div>
  <div class="ctime" id="ctime"><i id="cbar"></i><b id="csec">15</b></div>
  <div class="cban" id="cban"></div>
  <div class="cq"><span class="en" id="cqe"></span><small id="cqz"></small></div>
  <div id="pvarena">
   <div id="pvA">
    <div class="pvscope"><div class="pvaxis"></div><div class="pvsweep"></div></div>
    <svg class="pvlock"><line id="pvline" x1="0" y1="0" x2="0" y2="0"/></svg>
    <div id="pvcoreA"></div>
    <div id="pvblips"></div>
   </div>
   <div id="pvB">
    <div id="pvcoreB"></div>
    <div id="pvdeck"></div>
    <div id="pvbtns"><button type="button" id="pvpass">✖ PASS<small>不是，換下一張</small></button><button type="button" id="pvhire">✔ HIRE<small>就是這個！</small></button></div>
   </div>
  </div>
  <div class="cfb" id="cfb" aria-live="polite"></div>
 </div>
 <div id="pvhelpbox" hidden><div class="pvhelpin"><div class="pvhpz">⏸ 計時暫停中</div><div class="pvtut" id="pvtut2"></div><button type="button" class="go gold" id="pvback">▶ 回到挑戰</button></div></div>
 <div class="cp cp-wrong" id="cw">
  <div class="cwt" id="cwt"></div>
  <div class="cwyou" id="cwyou"></div>
  <div class="cwt">✅ 正確答案</div>
  <div class="cwok" id="cwok"></div>
  <div class="cwbar"><button class="cwsay" id="cwsay" aria-label="再聽一次正確答案">🔊</button><button class="go" id="cwnext" disabled>▶ 下一題</button></div>
 </div>
 <div class="cp cp-chest"></div>
 <div class="cp cp-res">
  <div class="ctitle" id="crt"></div>
  <div class="cbig" id="crp">0</div>
  <div class="cstars" id="crs"></div>
  <div class="crow" id="crow"></div>
  <div class="csent" id="csent"></div>
  <div class="startbar" style="margin-top:8px"><button class="go" id="bxresb">🏅 徽章櫃</button><button class="go gold" id="cdone">▶ 繼續</button></div>
 </div>
</section>

<section class="scr cen" id="refl">
 <div class="mt">💭 想一想</div>
 <div class="ms" id="rscore"></div>
 <div class="card think">剛剛 6 件事，你最喜歡哪一件？為什麼？<small>（不用作答，在心裡想一想，或和旁邊的同學說一說）</small></div>
 <div class="rlist" id="rlist"></div>
 <div class="startbar"><button class="go gold" id="cont">繼續探險 ▶</button></div>
</section>

<section class="scr" id="res">
 <div class="warn">⚠️ <b>僅供參考</b>：這是你<b>今天</b>的興趣，不是你以後一定要做的工作。研究發現，小學生的興趣還會一直改變；喜歡做的事也不等於能力，能力可以慢慢練出來。</div>
 <section class="sec" style="margin-top:32px">
  <h2>🧭 我的興趣羅盤</h2>
  <p class="one">每個人六種興趣都有，只是多少不一樣。</p>
  <div class="card cbox">
   <svg class="cmpr" id="cmpr" viewBox="0 0 400 400" role="img" aria-label="我的興趣羅盤"></svg>
   <div class="bars" id="bars"></div>
  </div>
  <p class="tag">🧭 羅盤告訴你可以先往哪裡探索，不是終點。</p>
 </section>
 <div class="say1x" id="top"></div>
 <p class="sub" id="topsub"></p>
 <div id="tops"></div>
 <section class="sec">
  <h2>其他方向也可以去看看</h2>
  <div id="others"></div>
  <details class="tg" style="--c:var(--navy);--b:var(--tint)" id="extra">
   <summary>🌟 這些職業也可以認識 <small>（還沒有自己的興趣分數）</small></summary>
   <p>美國勞動部替 ${RATED} 多種工作打了六種興趣的分數，（怎麼打的，看下面「📖 我的職業圖鑑」的說明），但 YouTuber、網紅、內容創作者還沒有自己的一項分數，所以先不分類，不代表它們不好。</p>
   <div class="jg">${EXTRA.map(e => `<a class="jt" href="story.html#w${W[e].no}" data-e="${esc(e)}"><span class="ji">${W[e].ic}</span><span class="je en">${colorWord(e)}</span><span class="jz">${esc(W[e].z)}</span></a>`).join('')}</div>
  </details>
 </section>
 <div class="card think" style="margin-top:48px">💬 想一想、說一說
  <small style="font-size:var(--t2);line-height:1.8;color:var(--navy)">1️⃣ 30 件事裡，你最喜歡哪一件？為什麼？<br>2️⃣ 和老師、家人聊聊你的發現。<br>3️⃣ 打開下面的職業圖鑑，學這些職業的英文！</small></div>

 <section class="sec" id="dexs" aria-labelledby="h-dex">
  <h2 id="h-dex">📖 我的職業圖鑑</h2>
  <p class="one">每個職業放在它<b>分數最高</b>的那一欄。點職業卡，看它的「興趣成分」。</p>
  <div class="card demo" id="demo" style="--c:${TY.S.c};--b:${TY.S.bg}">
   <p class="dh">例如：老師 teacher 的六種分數</p>
   <div>${ORDER.split('').map(t => `<div class="dbar${teacher[t] === tMax ? ' max' : ''}" style="--c:${TY[t].c};--w:${teacher[t]}"><span>${TY[t].ic} ${TY[t].f}</span><i></i><span>${teacher[t]}</span></div>`).join('')}</div>
   <span class="darr" aria-hidden="true">➜</span>
   <div class="dcol"><b>${TY.S.ic} ${TY.S.f}</b><span class="cap">最長的是社會型 ${teacher.S}</span><br><span class="dchip">🧑‍🏫 teacher</span></div>
   <button class="b48 rp" id="replay">▶ 再看一次</button>
  </div>
  <div class="dex" id="dex">
${ORDER.split('').map(t => `   <div class="dcolw" style="--c:${TY[t].c};--b:${TY[t].bg}"><div class="dcolh"><b>${TY[t].ic} ${TY[t].f}</b><small>${tyEn(t)}</small></div><div class="dcolb">${DEX[t].map(e => dexCard(e, t)).join('')}</div></div>`).join('\n')}
  </div>
  ${HOW}
  <p class="dexn">兩型同分的職業，兩欄都放，卡片上標「同分」。🔓＝這次探險解鎖的職業。</p>
 </section>
 <div class="again"><button class="go gold" id="again">🔄 再玩一次</button><a class="ghost" href="jobdex.html">📖 職業圖鑑＋複習遊戲 ▶</a><a class="ghost" href="index.html">🏠 回首頁</a></div>
</section>

<details id="ev">
 <summary>📚 給老師看的證據（原始量表、研究、每一題的出處）</summary>
 <h4>這是什麼</h4>
 <p>參考美國勞動部 <b>O*NET 興趣量表 30 題迷你版</b>的架構（何倫 Holland 六種興趣，每型 5 題、輪流出題），把題目改寫成四年級看得懂的句子。每一題都是網站上 36 個職業之一的真實工作內容（O*NET 逐字原文），而且那個職業的 O*NET 興趣分數前 3 名一定有這一型；每一型的題目優先用這一型分數最高的職業。
 <b>改寫以後沒有量過信度，不是正式量表，是「探索活動」，僅供參考。</b></p>
 <p>💡 ${esc(NOTE6)}</p>
 <h4>怎麼計分、怎麼呈現</h4>
 <ul>
  <li>作答：5 個表情（O*NET 用表情符號作答的研究）。😍 5 分、🙂 4、😐 3、🙁 2、😖 1；每型 5 題，最少 5 分、最多 25 分。</li>
  <li>⚡ 每關的「圖鑑挑戰」只練英文，不算進興趣分數。</li>
  <li>六型全部顯示（羅盤六角形＋長條），不只給一個答案；說法是「你<b>今天</b>最常按「喜歡」的是…」，不說「你是…型的人」。</li>
  <li>列出最高分的型（同分並列）；只有一型最高時，再加上第二高的型（第二高有 3 型以上同分就不加）。六型一樣高，或最高分不到 11 分（平均是「不喜歡」），會出現另外的鼓勵說法。</li>
  <li>職業清單寫「可以去認識」，不寫「適合你」；不問性別、不問名字、不存任何資料。</li>
  <li>結果頁每一型列出的職業：O*NET 興趣分數前 3 名有這一型（📋 事務型只列前 2 名）。職業圖鑑：每個職業放在分數最高的那一欄，同分兩欄都放。</li>
  <li>英文單字：母音紅色、不發音灰色，每個字母都對過 Cambridge 美式音標（<a href="word-check.html#letters">考證頁</a>）。</li>
 </ul>
 <h4>原始量表和研究（每一句都用 <code>_quiz_check.py</code> 抓原文自動核對）</h4>
 <div class="tw"><table><thead><tr><th>說法</th><th>原文</th><th>出處</th></tr></thead><tbody>
${evClaims}
 </tbody></table></div>
 <h4>六種興趣：網頁的說法 ↔ O*NET 定義</h4>
 <div class="tw"><table><thead><tr><th>型</th><th>網頁的說法</th><th>O*NET 原文</th></tr></thead><tbody>
${evDefs}
 </tbody></table></div>
 <h4>30 題：題目 ↔ O*NET 工作內容原文</h4>
 <div class="tw"><table><thead><tr><th>#</th><th>型</th><th>題目</th><th>職業</th><th>O*NET 工作內容（原文）</th><th>這一型的興趣分數</th></tr></thead><tbody>
${evItems}
 </tbody></table></div>
 <h4>${Object.keys(SC).length} 個職業的 O*NET 興趣分數（粗體＝前 3 名）</h4>
 <div class="tw"><table><thead><tr><th>職業</th><th>六型分數</th><th>O*NET</th></tr></thead><tbody>
${evJobs}
 </tbody></table></div>
 <h4>單字卡上沒有自己一個 O*NET 職業的字：用官方職稱資料庫決定</h4>
 <p>O*NET 官方職稱資料庫（<a href="${Q.titles_db.url}" target="_blank" rel="noopener">job_titles.csv</a>，${Q.titles_db.n.toLocaleString('en-US')} 個職稱）；有興趣分數的職業 ${Q.titles_db.rated} 種（<a href="${Q.titles_db.rated_url}" target="_blank" rel="noopener">career_interest_types.csv</a>）。</p>
 <div class="tw"><table><thead><tr><th>歸類的職業</th><th>根據</th><th>前 3 名</th></tr></thead><tbody>
${evClass}
 </tbody></table></div>
 <div class="tw" style="margin-top:16px"><table><thead><tr><th>沒有歸類</th><th>原因</th><th>網站怎麼處理</th></tr></thead><tbody>
${evNo}
 </tbody></table></div>
 <h4>engineer：O*NET 的 ${Q.engineers.length} 種工程師（前 3 名）</h4>
 <div class="tw"><table><thead><tr><th>工程師</th><th>前 3 名</th><th>O*NET</th></tr></thead><tbody>
${evEng}
 </tbody></table></div>
</details>
</main>
<div id="sheet" role="dialog" aria-modal="true" aria-labelledby="pe"><div class="panel" id="panel"></div></div>
<div class="fx" id="fx"></div>
<div id="bxstage" data-p="off">
 <div class="bxp" id="bxpick">
  <div class="bxh" id="bxwhy"></div>
  <div id="bxchests"></div>
  <div class="bxs">👆 選一個寶箱</div>
 </div>
 <div class="bxp" id="bxopen">
  <div id="bxtier" class="en"></div>
  <div id="bxbeam"></div>
  <button type="button" class="bxchest" id="bxbig" aria-label="點 3 下打開寶箱"></button>
  <div id="bxpips"><i></i><i></i><i></i></div>
  <div id="bxtap">👆 點 3 下，打開它！</div>
 </div>
 <div class="bxp" id="bxshow">
  <div id="bxrays"></div>
  <div id="bxnew" class="en">NEW!</div>
  <div id="bxbadgeW"></div>
  <div id="bxtname"></div>
  <button type="button" id="bxword" aria-label="聽這個職業的英文"></button>
  <div id="bxplus"></div>
  <div class="bxbar"><button type="button" class="bxbtn bxgold" id="bxtocab">🏅 放進徽章櫃 ▶</button></div>
 </div>
 <div class="bxp" id="bxcab">
  <div id="bxcabtop"><div id="bxcabh"></div><button type="button" class="bxbtn bxgold" id="bxcabx"></button></div>
  <div id="bxcnt"></div>
  <div id="bxcabtip">🎁 圖鑑挑戰答對 4 題以上 ＝ 一個寶箱；答對愈多，等級愈高。<br>隱藏職業：7 題全對，或這一站都收齊，才有機會開到。<br>👆 點徽章 ＝ 聽英文</div>
  <div id="bxgrid"></div>
 </div>
 <div id="bxflash"></div>
</div>
<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>
 <linearGradient id="bxg0" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f3c79a"/><stop offset=".35" stop-color="#b9713a"/><stop offset=".6" stop-color="#e9b383"/><stop offset="1" stop-color="#7a4318"/></linearGradient>
 <linearGradient id="bxg1" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset=".35" stop-color="#9aa7b8"/><stop offset=".6" stop-color="#eef4fb"/><stop offset="1" stop-color="#6c7888"/></linearGradient>
 <linearGradient id="bxg2" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff3b0"/><stop offset=".35" stop-color="#d79a12"/><stop offset=".6" stop-color="#ffe36e"/><stop offset="1" stop-color="#9a6a05"/></linearGradient>
 <linearGradient id="bxg3" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#e9fdff"/><stop offset=".35" stop-color="#37b9e6"/><stop offset=".6" stop-color="#bff6ff"/><stop offset="1" stop-color="#136e94"/></linearGradient>
 <linearGradient id="bxg4" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff7c2"/><stop offset=".3" stop-color="#ffb03a"/><stop offset=".55" stop-color="#ff7ad9"/><stop offset=".8" stop-color="#8f7bff"/><stop offset="1" stop-color="#4fc3ff"/></linearGradient>
 <radialGradient id="bxen" cx=".4" cy=".35" r=".8"><stop offset="0" stop-color="#2a3d66"/><stop offset="1" stop-color="#0a1120"/></radialGradient>
</defs></svg>
<script src="audio/syl/aud.js"></script>
<script src="audio/v/aud.js"></script>
<script src="score-url.js"></script>
<script src="_score_game.js"></script>
<script>
const TY=${JSON.stringify(TY)};
const ORDER='${ORDER}';
const ITEMS=${JSON.stringify(ITEMS)};
const JOBS=${JSON.stringify(JOBS)};
const SC=${JSON.stringify(SC)};
const FUN=${JSON.stringify(FUN)};
const WD=${JSON.stringify(Object.fromEntries(words.map(w => [w.e, [w.no, w.z, w.ic]])))};
const SYL=${JSON.stringify(Object.fromEntries(Object.keys(SC).concat(EXTRA).map(e => [e, SYL[e]])))};
const VOW=${JSON.stringify(Object.fromEntries(Object.entries(VOW).filter(([e]) => SC[e] || EXTRA.includes(e))))};
const SILENT=${JSON.stringify(Object.fromEntries(Object.entries(SILENT).filter(([e]) => SC[e] || EXTRA.includes(e))))};
const WHY=${JSON.stringify(Object.fromEntries(Object.keys(SC).concat(EXTRA).map(e => [e, WHYF(e, SYL[e], VOW[e] || [], SILENT[e] || [])])))};
${SA.JS}
const QN=${QJOBS.length};
const $=id=>document.getElementById(id);
let ans=[],cur=0,heard=[],unlocked=new Set(),lvl=0,chk=0,chOk=0,lockT=0;
/* ---- 聲音 ---- */
let sayTok=0;
function speak(t,n,done){n=n||1;const tok=++sayTok;let fin=false;const end=()=>{if(fin||tok!==sayTok)return;fin=true;if(done)done()};
 try{const ss=window.speechSynthesis;ss.cancel();for(let k=0;k<n;k++){const u=new SpeechSynthesisUtterance(t);u.lang='en-US';u.rate=.8;if(k===n-1){u.onend=end;u.onerror=end}ss.speak(u)}}catch(e){setTimeout(end,10)}}
let stop=function(){sayTok++;try{speechSynthesis.cancel()}catch(e){}}
/* 2026/12/17 使用者：音效全部刪除（英文發音照常）*/
function tone(){}
const sfx={ok:()=>tone([660,880,1320],.18,'triangle'),no:()=>tone([220,180],.22,'square',.06),pop:()=>tone([520,780],.12,'triangle',.12),clap:()=>tone([180],.08,'square',.08),snip:()=>tone([1400,900],.06,'square',.06),lvl:()=>tone([523,659,784,1047],.2,'triangle')};
/* ---- 共用 ---- */
function show(id){bxQuiet();document.body.dataset.s=id==='chal-s'?'chal':id;document.querySelectorAll('.scr').forEach(s=>s.classList.toggle('on',s.id===id));window.scrollTo(0,0)}
function confetti(){const fx=$('fx');fx.innerHTML='';const cs=['#D9A520','#1B2B4B'].concat(ORDER.split('').map(t=>TY[t].c));
 for(let k=0;k<40;k++){const i=document.createElement('i');i.style.left=Math.random()*100+'%';i.style.background=cs[k%cs.length];i.style.animationDelay=Math.random()*.6+'s';fx.appendChild(i)}
 setTimeout(()=>fx.innerHTML='',2600)}
function colorWord(e){const v=VOW[e]||[],s=SILENT[e]||[];return [...e].map((c,i)=>c===' '?'<span class="sp"> </span>':s.indexOf(i)>-1?'<span class="lg">'+c+'</span>':v.indexOf(i)>-1?'<span class="lv">'+c+'</span>':c).join('')}
function colorRange(e,a,b){const v=VOW[e]||[],s=SILENT[e]||[];let o='';for(let i=a;i<b;i++){const c=e[i];o+=s.indexOf(i)>-1?'<span class="lg">'+c+'</span>':v.indexOf(i)>-1?'<span class="lv">'+c+'</span>':c}return o}
/* ---- 地圖 ---- */
const PATH='M40,230 C160,40 260,60 330,170 S520,300 600,150 S800,20 960,110';
function mapSVG(el,done,anim){
 el.innerHTML='<svg viewBox="0 0 1000 300" aria-hidden="true"><path class="route" d="'+PATH+'"/><text x="975" y="80" font-size="44" text-anchor="middle">🧭</text><g id="'+el.id+'s"></g><text class="mship" font-size="48" text-anchor="middle">⛵</text></svg>';
 const p=el.querySelector('path'),L=p.getTotalLength?p.getTotalLength():0,g=el.querySelector('g');let h='';
 for(let k=1;k<=5;k++){const pt=L?p.getPointAtLength(L*(k/5-0.1)):{x:k*180,y:150};
  h+='<g class="st'+(k<=done?' lit':'')+(anim?' pop':'')+'" style="animation-delay:'+(anim?0.5+k*0.2:0)+'s"><circle cx="'+pt.x+'" cy="'+pt.y+'" r="30"/><text x="'+pt.x+'" y="'+(pt.y+11)+'">'+k+'</text></g>'}
 g.innerHTML=h;
 const sp=done?(L?p.getPointAtLength(L*(done/5-0.1)):{x:done*180,y:150}):(L?p.getPointAtLength(0):{x:40,y:230});
 const sh=el.querySelector('.mship');sh.setAttribute('x',sp.x);sh.setAttribute('y',sp.y-34);
}
/* ---- 開場 → 任務 ---- */
function mission(){show('mission');
 ['map1','brief','sailbar'].forEach(id=>{$(id).classList.remove('show1','unfold');$(id).classList.add('hide0')});
 $('loc').textContent='🧭 定位中…';
 setTimeout(()=>{$('loc').textContent='🗺️ 探險地圖';mapSVG($('map1'),0,true);$('map1').classList.remove('hide0');$('map1').classList.add('unfold')},1500);
 setTimeout(()=>{$('brief').classList.remove('hide0');$('brief').classList.add('show1')},2500);
 setTimeout(()=>{$('sailbar').classList.remove('hide0');$('sailbar').classList.add('show1')},3000);
}
function start(){ans=[];heard=[];cur=0;unlocked=new Set();$('dexn').textContent='0';mission()}
/* ---- 題目 ---- */
function render(anim){
 const it=ITEMS[cur],qc=$('qc');
 if(anim!==false){qc.classList.remove('in');void qc.offsetWidth;qc.classList.add('in')}
 $('pn').textContent='第 '+(cur+1)+' / '+ITEMS.length+' 題';
 const p=cur/ITEMS.length;$('fill').style.width='calc((100% - 24px) * '+p+')';$('ship').style.left='calc(12px + (100% - 24px) * '+p+')';
 document.querySelectorAll('#rail .sn').forEach((s,k)=>s.classList.toggle('lit',(k+1)*6<=cur));
 $('lv').textContent='第 '+(Math.floor(cur/6)+1)+' 站・第 '+(cur%6+1)+' / 6 件事';
 $('qi').textContent=it.ic;$('qz').textContent=it.zh;
 document.querySelectorAll('.fc').forEach(b=>b.classList.toggle('sel',+b.dataset.v===ans[cur]));
 const w=WD[it.e];$('ri').textContent=w[2];$('re').innerHTML=colorWord(it.e);$('rz').textContent=w[1]+'會做這件事';
 const f=$('flip');f.classList.add('now');f.classList.toggle('on',!!ans[cur]);void f.offsetWidth;f.classList.remove('now');
 setNext();$('back').disabled=cur===0;
}
function setNext(){const n=$('next');n.disabled=!ans[cur]||!heard[cur];
 n.textContent=!ans[cur]?'先選一個表情':!heard[cur]?'🔊 聽英文…':(cur%6===5?'完成這一站 ▶':'下一題 ▶')}
function unlock(k){clearTimeout(lockT);if(!heard[k]){heard[k]=true;if(k===cur)setNext()}}
function flyTo(e){const from=$('ri').getBoundingClientRect(),to=$('dexc').getBoundingClientRect();
 const d=document.createElement('div');d.className='fly';d.textContent=WD[e][2];document.body.appendChild(d);
 d.style.left=from.left+'px';d.style.top=from.top+'px';
 const dx=to.left+to.width/2-from.left-28,dy=to.top+to.height/2-from.top-28;
 const fin=()=>{d.remove();$('dexn').textContent=unlocked.size;$('dexc').classList.remove('bump');void $('dexc').offsetWidth;$('dexc').classList.add('bump')};
 try{const a=d.animate([{transform:'none',opacity:1},{transform:'translate('+dx*.5+'px,'+(dy*.5-60)+'px) scale(.9)',opacity:1},{transform:'translate('+dx+'px,'+dy+'px) scale(.3)',opacity:.4}],{duration:900,easing:'cubic-bezier(.4,0,.2,1)'});a.onfinish=fin}catch(x){fin()}}
function pick(v){
 const first=!ans[cur],k=cur;ans[cur]=v;
 document.querySelectorAll('.fc').forEach(b=>b.classList.toggle('sel',+b.dataset.v===v));
 if(!first){setNext();return}
 $('flip').classList.add('on');sfx.pop();setNext();
 const e=ITEMS[k].e;
 if(!unlocked.has(e)){unlocked.add(e);setTimeout(()=>{if(cur===k)flyTo(e);else $('dexn').textContent=unlocked.size},650)}
 // 自動唸 3 次，唸完「下一題」才亮；保險：最多 8 秒一定會亮
 lockT=setTimeout(()=>unlock(k),8000);
 speak(e,3,()=>unlock(k));
}
function next(){
 if(!ans[cur]||!heard[cur])return;
 if(cur%6===5){mid(Math.floor(cur/6)+1);return}
 cur++;render();
}
/* ---- 關卡完成 → 圖鑑挑戰 → 想一想 ---- */
function mid(k){lvl=k;stop();
 $('mt').textContent='第 '+k+' 站完成！';
 $('ms').textContent=k<5?'已經探險 '+k*6+' 件事，還有 '+(ITEMS.length-k*6)+' 件。':'30 件事全部完成！最後一個挑戰之後，打開你的興趣羅盤。';
 show('mid');mapSVG($('map2'),k,false);
 const st=$('map2').querySelectorAll('.st')[k-1];if(st){st.classList.add('pop')}
 confetti();sfx.lvl();qLockPaint();
}
/* 📌 老師的任務（2026-12-18）：有任務正在進行、沒開這一站的 ⚡ 圖鑑挑戰 ＝ 🔒，可以直接繼續探險（不卡住）。SCGM.lockOf 在 _score_game.js；沒登入 ＝ 不鎖。 */
function qLock(){return SCGM.lockOf('gm_job-qz'+lvl)}
function qLockPaint(){const L=qLock();$('chal').hidden=!!L;$('qlk').hidden=!L;if(L)$('qlkt').textContent=L.txt}
function qLockSkip(){chOk=0;chPts=0;refl();$('rscore').textContent='🔒 這一站的圖鑑挑戰：老師還沒開放'}
function shuffle(a){a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
function lvlJobs(k){return STN[k-1]}
function tyEn(t){return '<button type="button" class="tyen" data-ty="'+t+'" aria-label="聽 '+TY[t].en+' 的美式發音">'+TY[t].en+'<i>🔊</i></button>'}
/* ══ ⚡ 圖鑑挑戰（2026-12-17 老師四-2 (2) B、C）══
   B：這一站解鎖的每一個職業都出一題（不到 6 個字 ➜ 用另一種題型再考一次，湊滿 6 題）；第 7 題 ＝ 👑 總複習（第 1 站複習本站；第 2 站起複習走過的每一站，以前答錯的字先出）
   C：每題 15 秒；答對 100 ＋ 速度（剩幾秒 ÷ 15 × 900）＋ 連對 × 20；🔥 連對 3 題起 ✖2；👑 第 7 題 ✖2；🎁 寶箱不扣分。速度分只是遊戲積分，正確率只看對錯。
   題型 0 ＝ 🎧 聽英文選字；題型 1 ＝ 看圖和中文選英文。選項全英文；錯的選項 ＝ 長得最像的字（SIM），「其實也算對」的不放（ALSO）。 */
const STN=${JSON.stringify(STN)},SIM=${JSON.stringify(SIM)},WZ=${JSON.stringify(WZ)},ALLW=${JSON.stringify(ALLW)},ALSO=${JSON.stringify(ALSO)};
const CT=15;
let chQs=[],chPts=0,chStreak=0,chLog=[],chT0=0,chTm=0,chOpen=false,chBonus=0,chSecAll=0,chSent=false,chDemo=false,chEnd=false;
function lsGet(k,d){try{const v=JSON.parse(localStorage.getItem(k)||'null');return v==null?d:v}catch(e){return d}}
function lsPut(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}
function also(a,b){return ALSO.some(g=>g.indexOf(a)>-1&&g.indexOf(b)>-1)}
/* 錄好的聲音（audio/syl 的整個字、audio/v 的六種型）；沒有或放不出來 ➜ 裝置語音 */
let chAu=null;
function playFile(src,fallback,n,done){stop();const tok=sayTok;let fin=false,left=n||1;const end=()=>{if(fin||tok!==sayTok)return;fin=true;clearTimeout(st);if(done)done()};const st=setTimeout(end,(n||1)*3500+1500);
 const fb=()=>{if(tok!==sayTok)return;speak(fallback,left,end)};
 try{if(!chAu)chAu=new Audio();chAu.onended=()=>{if(tok!==sayTok)return;if(--left>0){setTimeout(()=>{if(tok===sayTok){chAu.currentTime=0;chAu.play().catch(fb)}},350)}else end()};chAu.onerror=fb;chAu.src=src;const p=chAu.play();if(p&&p.catch)p.catch(fb)}catch(e){fb()}}
const stop0=stop;stop=function(){stop0();try{if(chAu){chAu.onended=null;chAu.onerror=null;chAu.pause()}}catch(e){}};
function sayW(e,n,done){const A=(window.SYLAUD||{})['word '+e.toLowerCase()];if(A)playFile('audio/syl/'+A[0],e,n,done);else{stop();speak(e,n,done)}}
function sayTy(t,el){const A=(window.VAUD||{})['ty '+t];document.querySelectorAll('.tyen.on').forEach(x=>x.classList.remove('on'));if(el)el.classList.add('on');const off=()=>{if(el)el.classList.remove('on')};
 if(A)playFile('audio/v/'+A[0],TY[t].en,1,off);else{stop();speak(TY[t].en,1,off)}}
function chMake(k){const ws=shuffle(STN[k-1]),qs=ws.map((e,i)=>({e,t:i%2}));let n=0;
 while(qs.length<6){const e=ws[n++%ws.length];qs.push({e,t:1-qs.filter(q=>q.e===e)[0].t,again:1})}
 const pool=[...new Set(STN.slice(0,k).reduce((a,b)=>a.concat(b),[]))],old=k>1?[...new Set(STN.slice(0,k-1).reduce((a,b)=>a.concat(b),[]))]:pool,miss=lsGet('jobq_miss',[]).filter(e=>pool.indexOf(e)>-1);
 const be=miss.length?miss[miss.length-1]:shuffle(old)[0];
 qs.push({e:be,t:Math.random()<.5?0:1,boss:1,pool});
 qs.forEach(q=>{let c=SIM[q.e].slice();if(q.boss){const inP=c.filter(x=>q.pool.indexOf(x)>-1),more=shuffle(q.pool.filter(x=>x!==q.e&&inP.indexOf(x)<0&&!also(x,q.e)));c=inP.concat(more).slice(0,5)}
  q.o=shuffle([q.e].concat(shuffle(c).slice(0,3)))});
 return qs}
function chal(){if(qLock()){qLockPaint();return}chEnd=false;chk=0;chOk=0;chPts=0;chStreak=0;chLog=[];chBonus=0;chSecAll=0;chSent=false;chQs=chMake(lvl);show('chal-s');chPanel('intro');
 const M=pvMode(),g=$('cgo');$('cit').innerHTML='⚡ 圖鑑挑戰・第 '+lvl+' 站（7 題）<small>'+(M==='A'?'玩法 🛰 <span class="en">Signal Lock</span> 訊號鎖定':'玩法 🪪 <span class="en">Hire or Pass</span> 徵才快判')+'</small>';
 g.disabled=!pvSeen(M);g.classList.toggle('pvready',!g.disabled);pvTut($('pvtut'),M,false);const b=lsGet('jobq_best',{})[lvl];
 $('cbest').textContent=b?'🏁 你的最高紀錄：'+b.p+' 分・答對 '+b.ok+' / 7':'🏁 第一次挑戰：留下你的紀錄！';SCGM.mount($('clog'))}
function chPanel(p){$('chal-s').dataset.p=p;window.scrollTo(0,0)}
function chGo(){pvTStop();stop();chPanel('play');chRender()}
function chMult(){return (chStreak>=3?2:1)*(chQs[chk].boss?2:1)}
function chRender(){const q=chQs[chk],e=q.e;chOpen=true;
 $('chn').textContent='第 '+lvl+' 站・第 '+(chk+1)+' / 7 題';$('cpts').textContent=chPts;
 $('crys').innerHTML=chQs.map((x,i)=>'<i class="'+(chLog[i]?(chLog[i][0]?'ok':'no'):i===chk?'now':'')+(x.boss?' boss':'')+'">'+(x.boss?'👑':chLog[i]?(chLog[i][0]?'✔':'✖'):i+1)+'</i>').join('');
 $('cban').innerHTML=(q.boss?'<span>👑 總複習 ✖2</span>':'')+(chStreak>=3?'<span class="fv">🔥 連對 '+chStreak+' 題 ✖2</span>':chStreak>0?'<span>🔥 連對 '+chStreak+'</span>':'');
 $('chal-s').classList.toggle('fever',chStreak>=3);
 const M=pvMode(),core=q.t===0?'<button type="button" class="pvsay" id="csay" aria-label="再聽一次英文">🔊</button>':'<span class="pvpic">'+WD[e][2]+'</span><span class="pvzh">'+WD[e][1]+'</span>';$('pvplay').dataset.m=M;
 $('cqe').textContent=M==='A'?(q.t===0?'🎧 Listen. Lock the right signal.':'Which job is this? Lock the right signal.'):(q.t===0?'🎧 Listen. Is this the job?':'Is this the job?');
 $('cqz').textContent=M==='A'?(q.t===0?'聽一聽，鎖定對的訊號':'這是哪一個職業？鎖定對的訊號'):(q.t===0?'聽一聽，這張工作證對嗎？':'這張工作證對嗎？');
 clearInterval(pvRevT);$('pvcoreA').innerHTML='';$('pvcoreB').innerHTML='';$('pvblips').innerHTML='';$('pvdeck').innerHTML='';
 if(M==='A'){$('pvcoreA').innerHTML=core;$('pvline').setAttribute('class','');const pos=shuffle([[26,16],[74,16],[26,84],[74,84]]);q.rev=1;
  $('pvblips').innerHTML=q.o.map((x,i)=>'<button type="button" class="pvblip" data-e="'+pvEsc(x)+'" style="left:'+pos[i][0]+'%;top:'+pos[i][1]+'%">'+pvRev(x,1)+'</button>').join('');pvFull()}
 else{if(!q.d)q.d=pvDeck(q);pvCardI=0;$('pvcoreB').innerHTML=core+(q.t===0?'<small>再聽一次</small>':'');pvDraw()}
 $('cfb').innerHTML='<span class="pvhint">'+(M==='A'?'⚡ 愈早鎖定，分數愈高':'👉 往右滑 ＝ HIRE　👈 往左滑 ＝ PASS')+'</span>';$('cbar').style.width='100%';$('csec').textContent=CT;$('ctime').classList.remove('low');
 clearInterval(chTm);chT0=0;const my=chk;
 setTimeout(()=>{if(my!==chk||!chOpen)return;if(q.t===0)sayC();chT0=Date.now();chTm=setInterval(chTick,100);if(M==='A')pvRevT=setInterval(pvRevStep,PVF?150:900)},350)}
function chTick(){const left=Math.max(0,CT-(Date.now()-chT0)/1000);$('cbar').style.width=(left/CT*100)+'%';$('csec').textContent=Math.ceil(left);$('ctime').classList.toggle('low',left<=5);if(left<=0)chAns(null)}
function sayC(){const b=$('csay');if(b){b.classList.remove('ring');void b.offsetWidth;b.classList.add('ring')}sayW(chQs[chk].e,1)}
function chPick(btn){chAns(btn)}
function chAns(btn,why){if(!chOpen)return;chOpen=false;clearInterval(chTm);clearInterval(pvRevT);const pass=why==='pass',q=chQs[chk],e=q.e,sec=chT0?Math.min(CT,(Date.now()-chT0)/1000):0,left=CT-sec,ok=!!btn&&!pass&&btn.dataset.e===e;
 document.querySelectorAll('#pvblips .pvblip').forEach(b=>{b.disabled=true;b.innerHTML=pvEsc(b.dataset.e);if(b!==btn)b.classList.add('dim')});if(btn&&btn.classList.contains('pvblip'))pvLine(btn,ok);chSecAll+=sec;
 chLog[chk]=[ok?1:0,!btn?-1:ok?0:1,Math.round(sec*10)/10,btn&&sec<1?1:0,ok?Math.round(left/CT*1000)/1000:0,ALLW.indexOf(e)*2+q.t];
 let miss=lsGet('jobq_miss',[]).filter(x=>x!==e);
 if(ok){chOk++;chStreak++;const sp=Math.round(left/CT*900),st=chStreak*20,m=chMult(),add=(100+sp+st)*m;chPts+=add;btn.classList.add('ok');lsPut('jobq_miss',miss);
  $('cfb').innerHTML='<span>✅ 答對</span><span class="eq">100</span>＋<span class="eq">⚡ 速度 '+sp+'</span>＋<span class="eq">🔥 連對 '+st+'</span>'+(m>1?'<span class="eq">✖'+m+'</span>':'')+'<span class="sum">＝ ＋'+add+'</span>';
  $('cpts').textContent=chPts;const c=$('chsc');c.classList.remove('bump');void c.offsetWidth;c.classList.add('bump');const cr=$('crys').children[chk];cr.className='ok'+(q.boss?' boss':'');if(!q.boss)cr.textContent='✔';
  sayW(e,1);const my=chk;setTimeout(()=>{if(my===chk&&$('chal-s').dataset.p==='play'&&$('chal-s').classList.contains('on'))chNext()},1500)}
 else{chStreak=0;miss.push(e);lsPut('jobq_miss',miss.slice(-40));if(btn&&!pass)btn.classList.add('no');setTimeout(()=>chWrong(pass?null:btn?btn.dataset.e:null,pass),btn?450:50)}}
/* ══ 新玩法（2026-12-19 老師同意：丙 兩個輪流）══ 第 1、3、5 站 ＝ 玩法 A 🛰 Signal Lock 訊號鎖定；第 2、4 站 ＝ 玩法 B 🪪 Hire or Pass 徵才快判。
   出題（chMake）、計分（chAns 的算式）、綠底解說頁、寶箱、成績、chLog 格式都沒變；換的只有「怎麼作答」。
   玩法 B：每題 5 張工作證（1 張正確＋4 張最像的錯字），正確那一張隨機在第 1～4 張，永遠不是最後一張；畫面不顯示第幾張、剩幾張 ➜ 不能用「只剩最後一張」來猜。
   量測旗標：window.__PVFAST ＝ 開場說明動畫快轉、音節解開加快。 */
const PVF=!!window.__PVFAST;
let pvRevT=0,pvCardI=0,pvPz=0;
function pvMode(){return lvl%2?'A':'B'}
function pvEsc(s){return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;')}
function pvParts(e){const out=[],s=SYL[e]&&SYL[e].replace(/-/g,'')===e?SYL[e]:e;s.split(' ').forEach((w,i)=>w.split('-').forEach((x,j)=>out.push((i&&!j?' ':'')+x)));return out}
function pvRev(e,n){const p=pvParts(e);return n>=p.length?pvEsc(e):pvEsc(p.slice(0,n).join(''))+'<span class="pvscr">▒▒</span>'}
function pvFull(){document.querySelectorAll('#pvblips .pvblip').forEach(b=>b.classList.toggle('full',!b.querySelector('.pvscr')))}
function pvRevStep(){if(!chOpen||pvPz)return;const q=chQs[chk];q.rev++;document.querySelectorAll('#pvblips .pvblip').forEach(b=>{b.innerHTML=pvRev(b.dataset.e,q.rev)});pvFull()}
function pvLine(el,ok){const a=$('pvA').getBoundingClientRect(),r=el.getBoundingClientRect(),l=$('pvline');l.setAttribute('x1',a.width/2);l.setAttribute('y1',a.height/2);l.setAttribute('x2',r.left+r.width/2-a.left);l.setAttribute('y2',r.top+r.height/2-a.top);l.setAttribute('class','on'+(ok?'':' no'))}
function pvDeck(q){const e=q.e,w=q.o.filter(x=>x!==e),can=x=>x!==e&&w.indexOf(x)<0&&!also(x,e);
 let more=shuffle((q.boss?q.pool:SIM[e]).filter(can));if(!more.length)more=shuffle(STN[lvl-1].filter(can));if(!more.length)more=shuffle(ALLW.filter(can));
 const d=shuffle(w.concat(more.slice(0,1)));d.splice(Math.floor(Math.random()*Math.min(4,d.length)),0,e);return d}
function pvDraw(){const q=chQs[chk],d=$('pvdeck'),w=q.d[pvCardI],nx=q.d[pvCardI+1];
 d.innerHTML=(nx?'<div class="pvcard back"><span class="pvct">JOB ID</span></div>':'')+'<div class="pvcard" id="pvcard" data-e="'+pvEsc(w)+'"><span class="pvstamp p">PASS</span><span class="pvstamp h">HIRED</span><span class="pvct">JOB ID</span><span class="pvcw">'+pvEsc(w)+'</span></div>';
 const c=$('pvcard');let sx=0,dx=0,on=false;
 c.onpointerdown=ev=>{if(!chOpen||pvPz)return;on=true;sx=ev.clientX;dx=0;c.classList.add('drag');try{c.setPointerCapture(ev.pointerId)}catch(e){}};
 c.onpointermove=ev=>{if(!on)return;dx=ev.clientX-sx;c.style.transform='translateX('+dx+'px) rotate('+(dx/22)+'deg)';c.querySelector('.h').style.opacity=dx>30?Math.min(1,dx/110):0;c.querySelector('.p').style.opacity=dx<-30?Math.min(1,-dx/110):0};
 c.onpointerup=c.onpointercancel=()=>{if(!on)return;on=false;c.classList.remove('drag');c.style.transform='';c.querySelector('.h').style.opacity='';c.querySelector('.p').style.opacity='';if(dx>100)pvDecide(true);else if(dx<-100)pvDecide(false)}}
function pvDecide(hire){if(!chOpen||pvPz||pvMode()!=='B')return;const q=chQs[chk],c=$('pvcard');if(!c)return;const w=c.dataset.e;
 if(hire)return chAns(c);
 if(w===q.e)return chAns(c,'pass');
 c.classList.add('outL');c.id='';pvCardI++;$('cfb').innerHTML='<span class="pvhint">✔ <b class="en">'+pvEsc(w)+'</b> 不是。下一張 ➜</span>';
 const my=chk;setTimeout(()=>{if(my===chk&&chOpen)pvDraw()},PVF?40:200)}
/* 挑戰中〔❓ 怎麼玩〕：整個畫面蓋住、計時和音節解開都暫停；〔▶ 回到挑戰〕接著算（選這個做法 ＝ 簡單可靠，而且看說明的時候看不到題目）。 */
function pvHelp(){if(!chOpen||pvPz||!chT0)return;pvPz=Date.now();clearInterval(chTm);clearInterval(pvRevT);stop();$('pvhelpbox').hidden=false;pvTut($('pvtut2'),pvMode(),true)}
function pvBack(){if(!pvPz)return;pvTStop();$('pvhelpbox').hidden=true;chT0+=Date.now()-pvPz;pvPz=0;if(!chOpen)return;chTm=setInterval(chTick,100);if(pvMode()==='A')pvRevT=setInterval(pvRevStep,PVF?150:900)}
/* ── 開場說明：3 幕自動播放（🎯 怎麼玩 ➜ ⚠ 注意 ➜ 📘 你會學會），用遊戲本身的元件示範。三幕演完〔👌 懂了，開始！〕才亮；看過一次（這台平板記住）下次直接亮。 ── */
let pvT={q:[],i:0,tm:0,paused:false,slow:false,host:null,m:'A',help:false,done:false};
const PVCAP={A:['看出是哪一個字，就點它鎖定！','愈早鎖定分數愈高；鎖錯 ＝ 答錯','看前面的音節，就讀出整個字'],B:['是它 ➜ 往右滑；不是 ➜ 往左滑','錄取錯的、放掉對的，都算答錯','仔細讀每個字母，分清楚很像的字']};
const PVEX={a:'firefighter',ao:['flight attendant','painter','designer'],b:'doctor',bo:'actor'};
function pvSeen(m){return !!lsGet('jobq_tut'+m,0)}
function pvTStop(){clearTimeout(pvT.tm);pvT.q=[];pvT.i=0}
function pvQ(s){return pvT.host.querySelector(s)}
function pvQA(s){return [].slice.call(pvT.host.querySelectorAll(s))}
function pvTut(host,m,help){pvTStop();pvT={q:[],i:0,tm:0,paused:false,slow:false,host:host,m:m,help:!!help,done:false};host.classList.remove('pvpaused');host.style.setProperty('--pvk',1);
 host.innerHTML='<div class="pvtabs"><i>🎯 怎麼玩</i><i>⚠ 注意</i><i>📘 你會學會</i></div><div class="pvstage"></div><div class="pvcap" aria-live="polite"></div><div class="pvctl"><button type="button" data-a="pause">⏸ 暫停</button><button type="button" data-a="replay">🔁 再播一次</button><button type="button" data-a="slow">🐢 慢速</button></div>';
 host.onclick=ev=>{const b=ev.target.closest('.pvctl button');if(!b)return;const a=b.dataset.a;
  if(a==='pause'){pvT.paused=!pvT.paused;b.classList.toggle('on',pvT.paused);b.textContent=pvT.paused?'▶ 繼續':'⏸ 暫停';host.classList.toggle('pvpaused',pvT.paused);clearTimeout(pvT.tm);if(!pvT.paused)pvTNext()}
  else if(a==='slow'){pvT.slow=!pvT.slow;b.classList.toggle('on',pvT.slow);host.style.setProperty('--pvk',pvT.slow?2:1)}
  else{const p=pvQ('[data-a=pause]');pvT.paused=false;p.classList.remove('on');p.textContent='⏸ 暫停';host.classList.remove('pvpaused');pvTPlay()}};
 pvTPlay()}
function pvTPlay(){clearTimeout(pvT.tm);pvT.q=pvSteps(pvT.m);pvT.i=0;pvT.host.dataset.sc='';pvQA('.pvtabs i').forEach(x=>{x.className=''});pvTNext()}
function pvTNext(){if(pvT.paused)return;if(pvT.i>=pvT.q.length)return;const s=pvT.q[pvT.i];pvT.tm=setTimeout(()=>{pvT.i++;s[1]();pvTNext()},PVF?Math.min(30,s[0]):s[0]*(pvT.slow?2:1))}
function pvScene(n,html){pvQA('.pvtabs i').forEach((x,i)=>{x.className=i===n?'on':i<n?'did':''});pvQ('.pvstage').innerHTML=html+'<span class="pvfing">👆</span>';pvQ('.pvcap').textContent=PVCAP[pvT.m][n];pvT.host.dataset.sc=n+1}
function pvFing(x,y){const f=pvQ('.pvfing');f.style.left=x;f.style.top=y;f.style.opacity=1}
function pvTap(){const f=pvQ('.pvfing');f.classList.remove('tap');void f.offsetWidth;f.classList.add('tap')}
function pvOn(s,c){pvQA(s).forEach(x=>x.classList.add(c||'on'))}
function pvTEnd(){pvT.done=true;pvT.host.dataset.sc='end';pvQA('.pvtabs i').forEach(x=>{x.className='did'});if(pvT.help)return;lsPut('jobq_tut'+pvT.m,1);pvReady()}
function pvReady(){const g=$('cgo');g.disabled=false;g.classList.add('pvready')}
function pvCardH(w){return '<div class="pvcard" data-w="'+w+'"><span class="pvstamp p">PASS</span><span class="pvstamp h">HIRED</span><span class="pvct">JOB ID</span><span class="pvcw">'+w+'</span></div>'}
function pvSteps(m){const X=PVEX;
 if(m==='A'){const ws=[X.a].concat(X.ao),pos=[[25,20],[76,20],[24,82],[75,82]],parts=pvParts(X.a);let rv=1;
  const blips=()=>ws.map((w,i)=>'<span class="pvblip" data-e="'+w+'" style="left:'+pos[i][0]+'%;top:'+pos[i][1]+'%">'+pvRev(w,rv)+'</span>').join('');
  const up=()=>{rv++;pvQA('.pvstage .pvblip').forEach(b=>{b.innerHTML=pvRev(b.dataset.e,rv)})};
  return [[200,()=>{rv=1;pvScene(0,'<div class="pvscope"><div class="pvaxis"></div><div class="pvsweep"></div></div><svg class="pvlock"><line x1="50%" y1="50%" x2="'+pos[0][0]+'%" y2="'+pos[0][1]+'%"/></svg><div class="pvtcore"><span class="pvpic">'+WD[X.a][2]+'</span><span class="pvzh">'+WD[X.a][1]+'</span></div>'+blips())}],
   [1100,up],[1100,up],[700,()=>pvFing('60%','60%')],[500,()=>pvFing(pos[0][0]+'%',(pos[0][1]+8)+'%')],
   [800,()=>{pvTap();pvQA('.pvstage .pvblip').forEach((b,i)=>{b.innerHTML=pvEsc(b.dataset.e);b.classList.add(i?'dim':'ok')});pvOn('.pvlock line')}],
   [1900,()=>pvScene(1,'<div class="pvcol"><div class="pvrow"><span class="pvchip">⏱ 每題 15 秒</span></div><div class="pvrow"><span class="pvlab">⚡ 早鎖定</span><span class="pvmeter"><i data-w="92"></i></span><span class="pvnum">＋900</span></div><div class="pvrow"><span class="pvlab">🐢 晚鎖定</span><span class="pvmeter"><i data-w="22"></i></span><span class="pvnum lo">＋200</span></div><div class="pvrow"><span class="pvblip no" style="position:static;transform:none">'+X.ao[1]+' ✖</span><span class="pvbad">鎖錯 ＝ 答錯</span></div></div>')],
   [300,()=>pvOn('.pvrow:nth-child(1)')],[700,()=>{pvOn('.pvrow:nth-child(2)');const i=pvQ('.pvrow:nth-child(2) i');i.style.width=i.dataset.w+'%'}],[1200,()=>{pvOn('.pvrow:nth-child(3)');const i=pvQ('.pvrow:nth-child(3) i');i.style.width=i.dataset.w+'%'}],[1300,()=>pvOn('.pvrow:nth-child(4)')],
   [2200,()=>pvScene(2,'<div class="pvcol"><div class="pvsyl">'+parts.map(p=>'<span>'+p+'</span>').join('')+'</div><div class="pvrow"><span class="pvpic">'+WD[X.a][2]+'</span><span class="pvzh">'+WD[X.a][1]+'</span></div></div>')]]
   .concat(parts.map((p,i)=>[800,()=>pvQA('.pvsyl span')[i].classList.add('on')]))
   .concat([[800,()=>{pvQ('.pvsyl').classList.add('all');pvOn('.pvrow');if(!pvT.help&&!PVF)sayW(X.a,1)}],[1300,pvTEnd]])}
 const core='<div class="pvtcoreB"><span class="pvpic">'+WD[X.b][2]+'</span><span class="pvzh">'+WD[X.b][1]+'</span></div>',A=X.bo,B=X.b;
 let k=0;while(k<A.length&&k<B.length&&A[A.length-1-k]===B[B.length-1-k])k++;
 const dif=w=>'<span class="pvd">'+w.slice(0,w.length-k)+'</span><span class="pvs">'+w.slice(w.length-k)+'</span>';
 return [[200,()=>pvScene(0,'<div class="pvcol">'+core+'<div class="pvtdeck">'+pvCardH(A)+'</div><div class="pvtbtns"><span class="pvtbtn p">✖ PASS</span><span class="pvtbtn h">✔ HIRE</span></div></div>')],
  [700,()=>pvFing('50%','46%')],[800,()=>{pvFing('36%','46%');const c=pvQ('.pvtdeck .pvcard');c.style.transform='translateX(-90px) rotate(-7deg)';pvOn('.pvtdeck .pvstamp.p')}],
  [1100,()=>{pvQ('.pvtdeck .pvcard').classList.add('outL');pvQ('.pvtdeck .pvcard').style.transform=''}],
  [500,()=>{pvQ('.pvtdeck').innerHTML=pvCardH(B);pvFing('50%','46%')}],
  [900,()=>{pvFing('64%','46%');const c=pvQ('.pvtdeck .pvcard');c.style.transform='translateX(90px) rotate(7deg)';pvOn('.pvtdeck .pvstamp.h')}],
  [1000,()=>{const c=pvQ('.pvtdeck .pvcard');c.style.transform='';c.classList.add('ok');pvQ('.pvfing').style.opacity=0}],
  [900,()=>{pvOn('.pvtbtn');pvFing('66%','84%')}],[500,pvTap],
  [1700,()=>pvScene(1,'<div class="pvcol"><div class="pvtop">'+core+'<span class="pvchip">👀 一次只看得到一張</span><span class="pvchip">⏱ 每題 15 秒</span></div><div class="pvpair"><div><div class="pvtdeck">'+pvCardH(A)+'<span class="pvx">✖</span></div><span class="pvbad">錄取錯的</span></div><div><div class="pvtdeck">'+pvCardH(B)+'<span class="pvx">✖</span></div><span class="pvbad">放掉對的</span></div></div></div>')],
  [700,()=>pvQ('.pvpair>div:nth-child(1) .pvstamp.h').classList.add('on')],[600,()=>pvQ('.pvpair>div:nth-child(1) .pvx').classList.add('on')],
  [800,()=>pvQ('.pvpair>div:nth-child(2) .pvstamp.p').classList.add('on')],[600,()=>pvQ('.pvpair>div:nth-child(2) .pvx').classList.add('on')],[700,()=>pvOn('.pvtop .pvchip')],
  [2200,()=>pvScene(2,'<div class="pvcol"><div class="pvrow"><span class="pvpic">'+WD[B][2]+'</span><span class="pvsyl">'+dif(B)+'</span><span class="pvzh">'+WD[B][1]+'</span></div><div class="pvrow"><span class="pvpic">'+WD[A][2]+'</span><span class="pvsyl">'+dif(A)+'</span><span class="pvzh">'+WD[A][1]+'</span></div><div class="pvrow"><span class="pvchip">🟡 不一樣的字母，看清楚</span></div></div>')],
  [300,()=>{pvOn('.pvrow:nth-child(1)');pvOn('.pvsyl span')}],[900,()=>pvOn('.pvrow:nth-child(2)')],
  [1100,()=>{pvQA('.pvsyl .pvs').forEach(x=>{x.className='pvs same'});pvQA('.pvsyl .pvd').forEach(x=>{x.className='pvd diff'});pvOn('.pvrow:nth-child(3)')}],[1800,pvTEnd]]}
function tokHTML(e){return (WZ[e]||[[e,WD[e][1]]]).map(p=>'<span class="tk"><b>'+p[0]+'</b><small>'+p[1]+'</small></span>').join('')}
function chWrong(pick,pass){const e=chQs[chk].e;chPanel('wrong');$('chal-s').classList.remove('fever');
 $('cwt').textContent=pass?'🪪 你放掉了正確的工作證':pick?'👀 看清楚，再記一次':'⏰ 時間到！看清楚，再記一次';
 $('cwyou').innerHTML=pass?'👀 看清楚，再記一次':pick?'你選的：<s>'+pick+' ✖</s> ＝ '+WD[pick][2]+' '+WD[pick][1]:'';
 $('cwok').innerHTML='<span class="pic">'+WD[e][2]+'</span>'+tokHTML(e)+(WZ[e]?'<span class="tk"><b>＝</b><small>&nbsp;</small></span><span class="tk"><b style="font-family:inherit">'+WD[e][1]+'</b><small>整個意思</small></span>':'');
 const n=$('cwnext');n.disabled=true;n.textContent=chk<6?'▶ 下一題':'▶ 完成挑戰';const my=chk;sayW(e,2,()=>{if(my===chk)n.disabled=false})}
function chNext(){stop();if(chk<6){chk++;chPanel('play');chRender();return}if(chEnd)return;chEnd=true;chFin()}
function chFin(){$('chal-s').classList.remove('fever');
 if(chOk>=4){chPanel('chest');bxBegin(chOk>=7?7:chOk>=5?5:4,null,true)}
 else chRes()}
/* ---- 🎁 寶箱 ＝ 職業金屬徽章（2026-12-19 第二次，老師同意；規則 ＝ preview/2026-12-19_chest/README.md）----
   答對 ≧ 4 題 ➜ 三選一 ➜ 點 3 下（6 秒沒點自己開）➜ 光柱一級一級往上 ➜ 一枚職業徽章（這一站的字，還沒有的優先；重複 ＝ 升級）。
   等級 0～4 ＝ 銅 銀 金 鑽石 傳說；積分 100／100／200／300／300 加在原本寶箱加分的同一個地方（chBonus、chPts），不影響正確率、不改 chLog。
   只存在這台平板：localStorage jobq_badge ＝ {"doctor":2,…}。沒有音效，只唸錄好的英文（sayW）。量測快轉 ＝ window.__PVFAST。 */
const bxK=PVF?.1:1,bxRM=!!(window.matchMedia&&matchMedia('(prefers-reduced-motion:reduce)').matches),BXKEY='jobq_badge';
const bxTIER=[{zh:'銅',en:'BRONZE',c:'#e0a06a',pt:100},{zh:'銀',en:'SILVER',c:'#dfe9f5',pt:100},{zh:'金',en:'GOLD',c:'#ffd45e',pt:200},{zh:'鑽石',en:'DIAMOND',c:'#6fe6ff',pt:300},{zh:'傳說',en:'LEGEND',c:'#ff9ae0',pt:300}];
/* 等級機率（看這一站答對幾題）：4 題 ➜ 銅 70／銀 25／金 5；5～6 題 ➜ 銀 50／金 35／鑽石 15；7 題全對 ➜ 金 50／鑽石 35／傳說 15 */
const bxODDS={4:[70,25,5,0,0],5:[0,50,35,15,0],7:[0,0,50,35,15]};
const bxALL=Object.keys(WD),bxIN={};STN.forEach(a=>a.forEach(e=>{bxIN[e]=1}));
const bxHID=bxALL.filter(e=>!bxIN[e]); /* 隱藏職業 ＝ 不在五站裡的字 */
let bxOwn=bxLoad(),bxCur=null,bxHits=0,bxT=0,bxBusy=false,bxGen=0,bxBack='';
function bxLoad(){const v=lsGet(BXKEY,{}),o={};if(v&&typeof v==='object')Object.keys(v).forEach(e=>{if(WD[e]&&[0,1,2,3,4].indexOf(v[e])>-1)o[e]=v[e]});return o}
function bxSave(){lsPut(BXKEY,bxOwn)}
function bxRoll(b){const o=bxODDS[b],r=Math.random()*100;let s=0;for(let i=0;i<5;i++){s+=o[i];if(r<s)return i}return o.lastIndexOf(Math.max.apply(null,o))}
/* 抽哪一個職業：這一站考的字，還沒有的優先；7 題全對（大約 4 成）或這一站都收齊了（大約 5 成）有機會開到隱藏職業；都有了 ➜ 等級最低的那一枚升級 */
function bxPick(b){const ws=STN[lvl-1].filter((e,i,a)=>a.indexOf(e)===i),fresh=ws.filter(e=>bxOwn[e]==null),hid=bxHID.filter(e=>bxOwn[e]==null);
 if(hid.length&&((b===7&&Math.random()<.4)||(!fresh.length&&Math.random()<.5)))return shuffle(hid)[0];
 if(fresh.length)return shuffle(fresh)[0];
 const low=Math.min.apply(null,ws.map(e=>bxOwn[e]));return shuffle(ws.filter(e=>bxOwn[e]===low))[0]}
/* 重複：抽到的等級比手上的高 ＝ 直接變那個等級；沒有比較高 ＝ 升一級（最高 傳說） */
function bxDraw(b,force){const t=force!=null?force:bxRoll(b),e=bxPick(b),had=bxOwn[e],fin=had==null?t:Math.min(4,Math.max(had+1,t));
 return {e:e,b:b,roll:t,from:had==null?-1:had,tier:fin,max:had===4,pt:bxTIER[fin].pt}}
/* 徽章：每一個等級外框不一樣（銅 圓／銀 齒輪邊／金 太陽邊／鑽石 六角切面／傳說 八角星＋皇冠＋彩虹光） */
function bxPoly(n,r1,r2,rot){const p=[];for(let i=0;i<n*2;i++){const a=Math.PI*i/n+(rot||0),r=i%2?r2:r1;p.push((100+r*Math.sin(a)).toFixed(1)+','+(100-r*Math.cos(a)).toFixed(1))}return p.join(' ')}
function bxBadge(e,t){const g='url(#bxg'+t+')';let s='';
 if(t===0)s='<circle cx="100" cy="100" r="92" fill="'+g+'"/>';
 else if(t===1)s='<polygon points="'+bxPoly(18,95,88)+'" fill="'+g+'"/>';
 else if(t===2)s='<polygon points="'+bxPoly(16,98,84)+'" fill="'+g+'"/><circle cx="100" cy="100" r="80" fill="'+g+'" transform="rotate(90 100 100)"/>';
 else if(t===3){const h=bxPoly(3,97,97,0).split(' ');s='<polygon points="'+h.join(' ')+'" fill="'+g+'"/>'+h.map((p,i)=>'<polygon points="100,100 '+p+' '+h[(i+1)%6]+'" fill="#fff" opacity="'+[.38,.05,.2,.02,.3,.12][i]+'"/>').join('')}
 else s='<polygon points="'+bxPoly(8,99,72)+'" fill="'+g+'"/><polygon points="'+bxPoly(8,86,66,Math.PI/8)+'" fill="'+g+'" transform="rotate(180 100 100)" opacity=".85"/><path d="M78 20 L84 6 L92 15 L100 2 L108 15 L116 6 L122 20 Z" fill="#fff3b0" stroke="#9a6a05" stroke-width="2"/>';
 s+='<circle cx="100" cy="100" r="'+(t===4?57:62)+'" fill="url(#bxen)" stroke="'+g+'" stroke-width="5"/><circle cx="100" cy="100" r="'+(t===4?50:55)+'" fill="none" stroke="#ffffff33" stroke-width="1.5"/>';
 return '<button type="button" class="bxbadge bxt'+t+'" data-t="'+t+'" data-e="'+e+'" aria-label="'+bxTIER[t].zh+'徽章 '+e+'"><svg viewBox="0 0 200 200">'+s+'</svg><span class="bxic">'+WD[e][2]+'</span><span class="bxshine"></span><span class="bxstars">'+'★★★★★'.slice(0,t+1)+'</span></button>'}
function bxChestHTML(){return '<div class="bxlid"></div><div class="bxbox"></div><div class="bxseam"></div><svg class="bxcrack" viewBox="0 0 100 86" preserveAspectRatio="none"><path d="M50 36 L46 50 L53 60"/><path d="M20 38 L27 52"/><path d="M72 37 L66 49 L74 58 L70 70"/><path d="M33 40 L38 56 L31 66"/><path d="M84 40 L88 54"/><path d="M12 44 L18 60 L13 72"/><path d="M58 40 L61 54 L55 66 L60 78"/><path d="M42 62 L47 76"/></svg>'}
function bxPanel(p){const s=$('bxstage');s.dataset.p=p;s.scrollTop=0}
function bxWait(ms,f){const g=bxGen;return setTimeout(()=>{if(g===bxGen)f()},(bxRM?Math.min(ms,250):ms)*bxK)}
/* ① 選寶箱（live ＝ 真的挑戰：分數才會加） */
function bxBegin(b,force,live){stop();clearTimeout(bxT);bxGen++;bxBusy=false;$('bxstage').className='';bxCur=bxDraw(b,force);bxCur.live=!!live;bxHits=0;
 $('bxwhy').textContent=(b===7?'🏆 7 題全對！':'答對 '+(live?chOk:b)+' 題，')+'送你一個寶箱';
 $('bxchests').innerHTML=[0,1,2].map(()=>'<button type="button" class="bxchest" aria-label="寶箱">'+bxChestHTML()+'</button>').join('');bxPanel('pick')}
/* ② 點 3 下（6 秒沒點自己開） */
function bxChoose(btn){if(bxBusy)return;bxBusy=true;document.querySelectorAll('#bxchests .bxchest').forEach(x=>{if(x!==btn)x.classList.add('bxdim')});
 bxWait(350,()=>{const b=$('bxbig');b.innerHTML=bxChestHTML();b.className='bxchest';b.dataset.hit=0;b.style.setProperty('--bxc','#fff');b.disabled=false;$('bxbeam').className='';$('bxtier').className='en';$('bxtier').textContent='';
  [...$('bxpips').children].forEach(i=>{i.className=''});$('bxtap').textContent='👆 點 3 下，打開它！';$('bxtap').style.visibility='visible';$('bxpips').style.visibility='visible';bxPanel('open');bxBusy=false;bxArm()})}
function bxArm(){clearTimeout(bxT);bxT=setTimeout(()=>bxHit(true),6000*bxK)}
function bxHit(auto){if($('bxstage').dataset.p!=='open'||bxHits>=3)return;bxHits++;const b=$('bxbig');b.dataset.hit=bxHits;b.classList.remove('bxs1','bxs2','bxs3');void b.offsetWidth;b.classList.add('bxs'+bxHits);$('bxpips').children[bxHits-1].className='bxon';
 $('bxtap').textContent=bxHits===1?'💥 裂開了！再點！':bxHits===2?'✨ 光透出來了！最後一下！':'…';
 if(bxHits<3){if(auto)bxT=setTimeout(()=>bxHit(true),500*bxK);else bxArm();return}
 clearTimeout(bxT);b.disabled=true;$('bxtap').style.visibility='hidden';$('bxpips').style.visibility='hidden';bxWait(450,bxBeam)}
/* ③ 光柱：從銅色開始，一級一級往上跳（還不知道會停在哪），停在真正的等級 */
function bxBeam(){const b=$('bxbig'),bm=$('bxbeam'),st=$('bxstage'),T=bxCur.tier;let i=0;b.classList.add('bxpop');
 function step(){const t=bxTIER[i];st.style.setProperty('--bxc',t.c);b.style.setProperty('--bxc',t.c);bm.className='bxon bxw'+i+(i===4?' bxrb':'')+(i?' bxjump':'');
  const tx=$('bxtier');tx.className='en';void tx.offsetWidth;tx.textContent=i<T?'?':t.en;tx.className='en bxon';
  if(i){st.classList.remove('bxquake');void st.offsetWidth;st.classList.add('bxquake')}
  if(i<T){i++;bxWait(i===T?1250:720,step)}else bxWait(T===4?1500:900,bxReveal)}
 step()}
/* ④ 閃光 ➜ 徽章從光裡轉出來；這時候才存徽章、加積分（只加一次） */
function bxReveal(){const c=bxCur,t=c.tier,T=bxTIER[t],st=$('bxstage'),f=$('bxflash');f.className='';void f.offsetWidth;f.className=t===4?'bxon bxlong':'bxon';
 bxOwn[c.e]=t;bxSave();if(c.live&&!chBonus){chBonus=c.pt;chPts+=chBonus}
 bxWait(120,()=>{st.classList.remove('bxquake');st.classList.toggle('bxlegend',t===4);st.style.setProperty('--bxc',T.c);const s=$('bxshow');s.className='bxp bxt'+t;$('bxbadgeW').innerHTML=bxBadge(c.e,t);$('bxbadgeW').firstChild.style.setProperty('--bxi','clamp(76px,13vmin,120px)');
  const n=$('bxnew');if(c.from<0){n.className='en';n.textContent='NEW!'}else{n.className='bxup';n.textContent='升級　'+bxTIER[c.from].zh+' ➜ '+T.zh}
  if(c.max){n.className='bxup';n.textContent='已經是最高的 傳說'}
  $('bxtname').innerHTML='<span class="en">'+T.en+'</span>　'+T.zh+'徽章';$('bxword').innerHTML='<b>'+c.e+'</b><span>'+WD[c.e][1]+'　🔊</span>';$('bxplus').textContent='⚡ 個人積分 ＋'+c.pt+'（不影響正確率）';
  bxPanel('show');void s.offsetWidth;s.classList.add('bxgo');bxBurst(t);bxWait(t===4?1700:1000,()=>sayW(c.e,1))})}
function bxBurst(t){document.querySelectorAll('.bxpt').forEach(x=>x.remove());if(bxRM)return;const n=[14,18,26,34,60][t],s=$('bxshow');
 for(let i=0;i<n;i++){const p=document.createElement('i');p.className='bxpt';const a=Math.random()*6.283,d=160+Math.random()*(t===4?520:340);p.style.setProperty('--dx',Math.cos(a)*d+'px');p.style.setProperty('--dy',Math.sin(a)*d+'px');p.style.animationDelay=(Math.random()*(t===4?.9:.25))+'s';
  if(t===4)p.style.background=['#ff5d6c','#ffb03a','#ffe75e','#5fe38a','#4fc3ff','#b07cff','#ff7ad9'][i%7];s.appendChild(p)}}
/* 🏅 徽章櫃（back ＝ 'res'：剛開完寶箱，關上以後看成績；其他 ＝ 關上就回原本那一頁） */
function bxCab(mark,back){stop();clearTimeout(bxT);bxGen++;bxBack=back||'';$('bxstage').className='';const got=bxALL.filter(e=>bxOwn[e]!=null);
 $('bxcabh').innerHTML='🏅 徽章櫃　收集 <b>'+got.length+'／'+bxALL.length+'</b>';$('bxcabx').textContent=bxBack==='res'?'▶ 看成績':'✖ 關上徽章櫃';
 $('bxcnt').innerHTML=bxTIER.map((T,i)=>'<span class="bxt'+i+'">'+T.zh+' '+got.filter(e=>bxOwn[e]===i).length+'</span>').join('');
 $('bxgrid').innerHTML=bxALL.map(e=>{const t=bxOwn[e],h=!bxIN[e];
  return t==null?'<div class="bxcell'+(h?' bxhid':'')+'" data-e="'+e+'"><div class="bxlock">？</div><small>'+(h?'隱藏職業':'還沒拿到')+'</small></div>'
   :'<div class="bxcell bxt'+t+(e===mark?' bxfresh':'')+'" data-e="'+e+'" data-t="'+t+'"><div class="bxcb">'+bxBadge(e,t)+'</div><b>'+e+'</b><small>'+WD[e][1]+'</small><em>'+bxTIER[t].zh+'</em></div>'}).join('');
 bxPanel('cab');const m=mark&&document.querySelector('.bxcell.bxfresh');if(m){const s=$('bxstage');s.scrollTop=Math.max(0,m.offsetTop-s.clientHeight/2+m.offsetHeight/2)}}
/* 換到別的畫面（show）時寶箱還開著 ➜ 收起來，不會蓋住別的畫面 */
function bxQuiet(){const s=$('bxstage');if(s.dataset.p==='off')return;clearTimeout(bxT);bxGen++;bxBack='';s.dataset.p='off';s.className=''}
function bxClose(){stop();clearTimeout(bxT);bxGen++;$('bxstage').dataset.p='off';$('bxstage').className='';const r=bxBack==='res';bxBack='';if(r)chRes()}
function chSend(){if(chSent||!SCGM.id())return chSent;chSent=SCGM.send({set:'gm_job-qz'+lvl,name:'職業單字・⚡ 圖鑑挑戰 第 '+lvl+' 站',m:'g',qs:chLog,raw:chPts,sec:chSecAll});return chSent}
function chRes(){chPanel('res');const B=lsGet('jobq_best',{}),old=B[lvl]||null,stars=chOk>=7?3:chOk>=5?2:chOk>=3?1:0,tot=SCGM.pts(chPts);
 $('crt').textContent=chOk===7?'🏆 全對！第 '+lvl+' 站完美通過':'⚡ 第 '+lvl+' 站挑戰完成';$('crp').textContent=chPts;
 $('crs').innerHTML=[1,2,3].map(i=>'<i'+(i<=stars?' class="on" style="animation-delay:'+(i*.25)+'s"':'')+'>★</i>').join('');
 $('crow').innerHTML='<div>✔ 答對 '+chOk+' / 7</div>'+(old?'<div class="'+(chPts>old.p?'up':'')+'">上一次最高 '+old.p+' ➜ 這一次 '+chPts+(chPts>old.p?' ⬆ 新紀錄':'')+'</div>':'<div class="up">🏁 第一次紀錄</div>')+'<div>⚡ 個人積分 '+tot+'</div>';
 if(!old||chPts>old.p){B[lvl]={p:chPts,ok:chOk,s:stars};lsPut('jobq_best',B)}
 chSentPaint();if(chOk===7)confetti()}
function chSentPaint(){const el=$('csent');if(!SCGM.on()){el.textContent='';return}
 if(chSend())el.textContent='✅ 成績已經記下來，送給老師了';else{el.innerHTML='<button class="scgm" id="clater">🔑 登入，把這次成績送給老師</button>';$('clater').onclick=()=>SCGM.login(chSentPaint)}}
function refl(){show('refl');
 $('rscore').textContent='⚡ 圖鑑挑戰答對 '+chOk+' / 7 題・'+chPts+' 分'+(chOk===7?'，太厲害了！':'，下一站再挑戰！');
 $('rlist').innerHTML=ITEMS.slice((lvl-1)*6,lvl*6).map(i=>'<div class="card"><span>'+i.ic+'</span>'+i.zh+'</div>').join('');
 $('cont').textContent=lvl<5?'⛵ 前往第 '+(lvl+1)+' 站 ▶':'🧭 打開我的興趣羅盤 ▶'}
function cont(){if(lvl>=5){result();return}cur=lvl*6;show('quiz');render()}
/* ---- 結果 ---- */
function score(){const s={};for(const t of ORDER)s[t]=0;ITEMS.forEach((it,i)=>s[it.t]+=ans[i]||0);return s}
function tile(e){const w=WD[e];return '<button class="jt" data-e="'+e+'"><span class="ji">'+w[2]+'</span><span class="je en">'+colorWord(e)+'</span><span class="jz">'+w[1]+'</span></button>'}
function group(t,open){const y=TY[t],st='--c:'+y.c+';--b:'+y.bg;
 const head=y.ic+' '+y.f+' <small>'+tyEn(t)+'</small>';
 return open?'<section class="tg" style="'+st+'" data-t="'+t+'"><h3>'+head+'</h3><p>'+y.d+'。可以去認識這些職業：</p><div class="jg">'+JOBS[t].map(tile).join('')+'</div></section>'
 :'<details class="tg" style="'+st+'" data-t="'+t+'"><summary>'+head+'</summary><p>'+y.d+'。</p><div class="jg">'+JOBS[t].map(tile).join('')+'</div></details>'}
function compass(s,tops){
 const c=200,R=118,pt=(k,r)=>[c+r*Math.sin(Math.PI/3*k),c-r*Math.cos(Math.PI/3*k)];
 let g='<circle cx="200" cy="200" r="194" fill="#fff" stroke="#1B2B4B" stroke-width="6"/><circle cx="200" cy="200" r="182" fill="none" stroke="#D9A520" stroke-width="2"/>';
 for(let a=0;a<72;a++){const r1=a%6===0?168:176,x1=c+r1*Math.sin(a*Math.PI/36),y1=c-r1*Math.cos(a*Math.PI/36),x2=c+182*Math.sin(a*Math.PI/36),y2=c-182*Math.cos(a*Math.PI/36);g+='<line x1="'+x1+'" y1="'+y1+'" x2="'+x2+'" y2="'+y2+'" stroke="#9AA6BD" stroke-width="'+(a%6===0?3:1.5)+'"/>'}
 for(const f of [1,.6,.2])g+='<polygon points="'+[0,1,2,3,4,5].map(k=>pt(k,R*f).join(',')).join(' ')+'" fill="'+(f===1?'#F4F6FA':'none')+'" stroke="#DFE4EE" stroke-width="2"/>';
 for(let k=0;k<6;k++){const [x,y]=pt(k,R);g+='<line x1="200" y1="200" x2="'+x+'" y2="'+y+'" stroke="#DFE4EE" stroke-width="2"/>'}
 const sh=[...ORDER].map((t,k)=>pt(k,R*Math.max(.08,(s[t]-5)/20)).join(',')).join(' ');
 g+='<polygon class="shape" points="'+sh+'" fill="rgba(217,165,32,.32)" stroke="#D9A520" stroke-width="4" stroke-linejoin="round"/>';
 [...ORDER].forEach((t,k)=>{const [x,y]=pt(k,150);const on=tops.indexOf(t)>-1;
  g+=(on?'<circle class="glow" cx="'+x+'" cy="'+y+'" r="27" fill="'+TY[t].bg+'" stroke="'+TY[t].c+'" stroke-width="4"/>':'')+'<text class="ti" x="'+x+'" y="'+(y+12)+'" text-anchor="middle" font-size="32">'+TY[t].ic+'</text>'});
 g+='<g class="ndl"><polygon points="200,92 212,200 188,200" fill="#D9A520" stroke="#A57A10" stroke-width="2"/><polygon points="200,300 212,200 188,200" fill="#1B2B4B"/><circle cx="200" cy="200" r="11" fill="#fff" stroke="#1B2B4B" stroke-width="4"/></g>';
 const el=$('cmpr');el.innerHTML=g;el.classList.remove('grow');
 const n=el.querySelector('.ndl');n.style.transform='rotate(0deg)';
 const tgt=tops.length?ORDER.indexOf(tops[0])*60:0;
 setTimeout(()=>{n.style.transform='rotate('+(1080+tgt)+'deg)'},120);
 setTimeout(()=>el.classList.add('grow'),2400);
}
function result(){stop();
 const s=score(),vals=ORDER.split('').map(t=>s[t]),max=Math.max(...vals);
 const best=ORDER.split('').filter(t=>s[t]===max);
 let top=best.slice();
 if(top.length===1){const sec=Math.max(...vals.filter(v=>v<max)),two=ORDER.split('').filter(t=>s[t]===sec);if(two.length<=2)top=top.concat(two)}
 const flat=vals.every(v=>v===max);
 if(flat)top=[];
 show('res');
 compass(s,flat?[]:best);
 $('bars').innerHTML=ORDER.split('').map(t=>'<div class="bar" data-t="'+t+'"><span>'+TY[t].ic+' '+TY[t].f+' <small>'+tyEn(t)+'</small></span><span>'+s[t]+' 分</span><div class="bt"><i style="background:'+TY[t].c+'" data-w="'+(s[t]/25*100)+'"></i></div></div>').join('');
 setTimeout(()=>document.querySelectorAll('.bt i').forEach(i=>i.style.width=i.dataset.w+'%'),80);
 const nm=top.map(t=>TY[t].ic+' '+TY[t].f).join('、');
 $('top').innerHTML=flat?'你六種興趣今天一樣多！':'你今天最常按「喜歡」的是：<br>'+nm;
 $('topsub').textContent=flat?'每一個方向都可以去看看，慢慢找出你最喜歡的。':max<=10?'今天好像都不太喜歡也沒關係，興趣會慢慢出現，多認識不同的工作就會發現。':'這些方向的職業，可以先去認識看看（不是一定要做這些工作喔）。';
 $('tops').innerHTML=top.map(t=>group(t,true)).join('');
 $('others').innerHTML=ORDER.split('').filter(t=>!top.includes(t)).map(t=>group(t,false)).join('');
 document.querySelectorAll('.dc').forEach(d=>d.classList.toggle('un',unlocked.has(d.dataset.e)));
 confetti();
 document.querySelectorAll('#tops .jt').forEach((a,i)=>setTimeout(()=>a.classList.add('on'),400+i*90));
 watchDemo();
}
/* ---- 職業圖鑑：示範動畫 ---- */
function playDemo(){const d=$('demo');d.classList.remove('go');void d.offsetWidth;d.classList.add('go')}
let demoSeen=false;
function watchDemo(){demoSeen=false;$('demo').classList.remove('go');
 try{const io=new IntersectionObserver(es=>{es.forEach(x=>{if(x.isIntersecting&&!demoSeen){demoSeen=true;playDemo();io.disconnect()}})},{threshold:.4});io.observe($('demo'))}catch(e){playDemo()}}
/* ---- 興趣成分＋音節 ---- */
const MED=['🥇','🥈','🥉'];
const HOWX=${JSON.stringify(HOW)};
function openSheet(e,sylMode){const w=WD[e],j=SC[e];
 let h='<button class="x" id="xbtn" aria-label="關閉">✕</button><div class="ph"><span class="pi">'+w[2]+'</span><div><div class="pe en" id="pe">'+colorWord(e)+'</div><div class="pz">'+w[1]+'</div></div><button class="b48" id="psay" aria-label="聽英文">🔊</button></div>';
 if(j){const s=j.s,arr=ORDER.split('').sort((a,b)=>s[b]-s[a]||ORDER.indexOf(a)-ORDER.indexOf(b)),mx=s[arr[0]],tops=arr.filter(t=>s[t]===mx);
  h+='<div class="pexp">🧪 <b>興趣成分</b>：每個工作都會用到六種興趣，只是多少不一樣。美國勞動部替每個工作的六種興趣打分數（0～100 分），分數越高，這個工作越常做這一型的事。</div><details class="hows"><summary>🤔 分數怎麼來的？</summary>'+HOWX+'</details><div class="pbars">'
   +arr.map(t=>{const rk=1+ORDER.split('').filter(u=>s[u]>s[t]).length;return '<div class="pb" style="--c:'+TY[t].c+'" data-t="'+t+'"><span class="md">'+(rk<=3?MED[rk-1]:'')+'</span><span class="pn2">'+TY[t].ic+' '+TY[t].f+'</span><span class="pt"><i data-w="'+s[t]+'"></i></span><span class="pv">'+s[t]+'</span></div>'}).join('')+'</div>'
   +'<p class="psay" id="psayt">'+w[1]+'最常做的是'+tops.map(t=>'『'+TY[t].f+'』').join('和')+'的事：'+tops.map(t=>TY[t].act).join('；')+'（'+(tops.length>1?'都是 ':'')+mx+' 分）。</p>'
   +(j.note?'<p class="pnote">※ '+j.note+'</p>':'')+(FUN[e]?'<p class="pfun">💡 '+FUN[e]+'</p>':'')
   +'<p class="pnote">資料：<a href="'+j.url+'" target="_blank" rel="noopener">O*NET '+j.code+'</a></p>'}
 else h+='<div class="pexp">這個工作還沒有自己的興趣分數。</div>';
 h+='<div class="syls" id="syls"><h3>✂️ 音節：有幾拍？怎麼切？</h3><div id="sabox"></div></div>'
  +'<div class="plink"><a class="ghost" id="plink" href="story.html#w'+w[0]+'">📚 學這個字（單字卡）▶</a></div>';
 $('panel').innerHTML=h;$('sheet').classList.add('on');$('sheet').dataset.e=e;$('sheet').scrollTop=0;
 document.querySelectorAll('.pb').forEach((b,i)=>setTimeout(()=>{b.classList.add('on');const x=b.querySelector('i');x.style.width=x.dataset.w+'%'},200+i*260));
 SA.mount($('sabox'),saOpt(e));
 if(sylMode){setTimeout(()=>{$('syls').scrollIntoView({block:'start'});SA.run($('sabox'),saOpt(e),sylMode)},300)}else speak(e,1);
}
function closeSheet(){$('sheet').classList.remove('on');SA.stop();stop()}
/* 音節動畫：和 jobdex.html 共用（_syl_anim.js） */
function saOpt(e){return {e,syl:SYL[e]||e,v:VOW[e]||[],g:SILENT[e]||[],why:WHY[e]||[],say:(t,cb)=>speak(t,1,cb),sfx:{pop:sfx.pop,snip:sfx.snip,clap:sfx.clap,drum:sfx.pop,clank:sfx.pop}}}
/* ---- 事件 ---- */
$('go').onclick=start;$('again').onclick=start;
$('sail').onclick=()=>{cur=0;show('quiz');render()};
document.querySelectorAll('.fc').forEach(b=>b.onclick=()=>pick(+b.dataset.v));
$('next').onclick=next;
$('back').onclick=()=>{if(cur>0){cur--;render()}};
$('say').onclick=()=>{const k=cur;speak(ITEMS[k].e,1,()=>unlock(k))};
$('chal').onclick=chal;$('qlkgo').onclick=qLockSkip;SCGM.onTask(()=>{if(document.body.dataset.s==='mid')qLockPaint()});$('cgo').onclick=chGo;$('pvarena').onclick=ev=>{if(ev.target.closest('#csay'))return sayC();const b=ev.target.closest('#pvblips .pvblip');if(b&&!b.disabled&&chOpen&&!pvPz)chPick(b)};$('pvhire').onclick=()=>pvDecide(true);$('pvpass').onclick=()=>pvDecide(false);$('pvhelp').onclick=pvHelp;$('pvback').onclick=pvBack;$('cwsay').onclick=()=>sayW(chQs[chk].e,1);$('cwnext').onclick=chNext;$('cont').onclick=cont;
$('cdone').onclick=refl;
$('bxchests').onclick=ev=>{const b=ev.target.closest('.bxchest');if(b)bxChoose(b)};$('bxbig').onclick=()=>bxHit(false);$('bxtocab').onclick=()=>bxCab(bxCur&&bxCur.e,bxCur&&bxCur.live?'res':'');$('bxcabx').onclick=bxClose;$('bxresb').onclick=()=>bxCab();$('bxhome').onclick=()=>bxCab();
$('bxstage').addEventListener('click',ev=>{if(ev.target.closest('#bxword')&&bxCur){sayW(bxCur.e,1);return}const b=ev.target.closest('.bxbadge');if(b)sayW(b.dataset.e,1)});
/* 六種型的英文：點了唸美式發音；在 <summary> 裡面不要順便開關 */
document.addEventListener('click',ev=>{const b=ev.target.closest('.tyen');if(b){ev.preventDefault();ev.stopPropagation();sayTy(b.dataset.ty,b)}},true);
$('replay').onclick=playDemo;
document.addEventListener('click',ev=>{
 const sb=ev.target.closest('.say1');if(sb){ev.stopPropagation();speak(sb.dataset.e,1);return}
 const yb=ev.target.closest('.sylb');if(yb){ev.stopPropagation();openSheet(yb.dataset.e,'clap');return}
 const dc=ev.target.closest('.dc,#res button.jt');if(dc){openSheet(dc.dataset.e);return}
});
document.addEventListener('keydown',ev=>{const dc=ev.target.closest&&ev.target.closest('.dc');if(dc&&(ev.key==='Enter'||ev.key===' ')&&ev.target===dc){ev.preventDefault();openSheet(dc.dataset.e)}
 if(ev.key==='Escape'&&$('sheet').classList.contains('on'))closeSheet()});
$('sheet').addEventListener('click',ev=>{if(ev.target.id==='sheet'||ev.target.closest('#xbtn')){closeSheet();return}
 if(ev.target.closest('#psay')){speak($('sheet').dataset.e,1);return}
});
$('evgo').onclick=e=>{e.preventDefault();$('ev').open=true;$('ev').scrollIntoView()};
function evHash(){if(location.hash==='#ev'){$('ev').open=true;setTimeout(()=>$('ev').scrollIntoView(),50)}}
evHash();addEventListener('hashchange',evHash);
</script>
</body>
</html>
`;
fs.writeFileSync(path.join(dir, 'quiz.html'), html);
console.log('quiz.html 完成：' + ITEMS.length + ' 題、解鎖職業 ' + QJOBS.length + ' 個、結果頁職業 ' + ORDER.split('').map(t => t + JOBS[t].length).join(' ')
  + '、圖鑑 ' + ORDER.split('').map(t => t + DEX[t].length).join(' ') + '、也可以認識 ' + EXTRA.length + ' 個');
