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
.chests{display:flex;justify-content:center;gap:24px;margin:24px 0;flex-wrap:wrap}
.chest{width:clamp(120px,22vw,200px);min-height:clamp(120px,22vw,200px);border-radius:24px;border:4px solid var(--gold);background:linear-gradient(#FFF8E1,#F7E9BE);font-size:clamp(56px,10vw,96px);cursor:pointer;display:flex;flex-direction:column;align-items:center;justify-content:center;animation:bob 1.6s ease-in-out infinite}
.chest:nth-child(2){animation-delay:.2s}.chest:nth-child(3){animation-delay:.4s}
@keyframes bob{50%{transform:translateY(-8px)}}
.chest b{font-size:28px;color:var(--goldt);min-height:1.2em}
.chest.open{animation:pop .5s;background:#fff}.chest.dim{opacity:.55;animation:none}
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
 .cwok .pic{font-size:56px}.chests{margin:12px 0}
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
  <div class="crule">
   <div><b>⏱</b><span>每題 15 秒</span></div>
   <div><b>⚡</b><span>愈快答對，分數愈高</span></div>
   <div class="x2"><b>🔥</b><span>連對 3 題：分數 ✖2</span></div>
   <div class="x2"><b>👑</b><span>第 7 題總複習：分數 ✖2</span></div>
  </div>
  <div class="cbest" id="cbest"></div>
  <div class="clog" id="clog"></div>
  <div class="startbar" style="margin-top:8px"><button class="go gold" id="cgo">▶ 開始挑戰</button></div>
  <p class="cnote">⚡ 圖鑑挑戰只練英文，<b>不算進興趣分數</b>。</p>
 </div>
 <div class="cp cp-play">
  <div class="chd"><span id="chn"></span><span class="chsc" id="chsc">⚡ <b id="cpts">0</b></span></div>
  <div class="crys" id="crys"></div>
  <div class="ctime" id="ctime"><i id="cbar"></i><b id="csec">15</b></div>
  <div class="cban" id="cban"></div>
  <div class="cq"><span class="en" id="cqe"></span><small id="cqz"></small></div>
  <div class="cstem" id="cstem"></div>
  <div class="copts" id="copts"></div>
  <div class="cfb" id="cfb" aria-live="polite"></div>
 </div>
 <div class="cp cp-wrong" id="cw">
  <div class="cwt" id="cwt"></div>
  <div class="cwyou" id="cwyou"></div>
  <div class="cwt">✅ 正確答案</div>
  <div class="cwok" id="cwok"></div>
  <div class="cwbar"><button class="cwsay" id="cwsay" aria-label="再聽一次正確答案">🔊</button><button class="go" id="cwnext" disabled>▶ 下一題</button></div>
 </div>
 <div class="cp cp-chest">
  <div class="ctitle">🎁 選一個寶箱</div>
  <div class="cbest" id="chwhy"></div>
  <div class="chests" id="chests"></div>
  <div class="startbar"><button class="go gold" id="chdone" style="visibility:hidden">▶ 看成績</button></div>
 </div>
 <div class="cp cp-res">
  <div class="ctitle" id="crt"></div>
  <div class="cbig" id="crp">0</div>
  <div class="cstars" id="crs"></div>
  <div class="crow" id="crow"></div>
  <div class="csent" id="csent"></div>
  <div class="startbar" style="margin-top:8px"><button class="go gold" id="cdone">▶ 繼續</button></div>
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
function show(id){document.body.dataset.s=id==='chal-s'?'chal':id;document.querySelectorAll('.scr').forEach(s=>s.classList.toggle('on',s.id===id));window.scrollTo(0,0)}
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
   C：每題 15 秒；答對 100 ＋ 速度（剩幾秒 ÷ 15 × 900）＋ 連對 × 20；🔥 連對 3 題起 ✖2；👑 第 7 題 ✖2；🎁 寶箱只有好事。速度分只是遊戲積分，正確率只看對錯。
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
 $('cit').textContent='⚡ 圖鑑挑戰・第 '+lvl+' 站（7 題）';const b=lsGet('jobq_best',{})[lvl];
 $('cbest').textContent=b?'🏁 你的最高紀錄：'+b.p+' 分・答對 '+b.ok+' / 7':'🏁 第一次挑戰：留下你的紀錄！';SCGM.mount($('clog'))}
function chPanel(p){$('chal-s').dataset.p=p;window.scrollTo(0,0)}
function chGo(){chPanel('play');chRender()}
function chMult(){return (chStreak>=3?2:1)*(chQs[chk].boss?2:1)}
function chRender(){const q=chQs[chk],e=q.e;chOpen=true;
 $('chn').textContent='第 '+lvl+' 站・第 '+(chk+1)+' / 7 題';$('cpts').textContent=chPts;
 $('crys').innerHTML=chQs.map((x,i)=>'<i class="'+(chLog[i]?(chLog[i][0]?'ok':'no'):i===chk?'now':'')+(x.boss?' boss':'')+'">'+(x.boss?'👑':chLog[i]?(chLog[i][0]?'✔':'✖'):i+1)+'</i>').join('');
 $('cban').innerHTML=(q.boss?'<span>👑 總複習 ✖2</span>':'')+(chStreak>=3?'<span class="fv">🔥 連對 '+chStreak+' 題 ✖2</span>':chStreak>0?'<span>🔥 連對 '+chStreak+'</span>':'');
 $('chal-s').classList.toggle('fever',chStreak>=3);
 $('cqe').textContent=q.t===0?'🎧 Listen. Which job is it?':'Which job is this?';$('cqz').textContent=q.t===0?'聽一聽，是哪一個職業？':'這是哪一個職業？';
 $('cstem').innerHTML=q.t===0?'<button class="bigsay" id="csay" aria-label="再聽一次英文">🔊</button>':'<span class="pic">'+WD[e][2]+'</span><span class="pz">'+WD[e][1]+'</span>';
 $('copts').innerHTML=q.o.map(x=>'<button class="copt" data-e="'+x+'"'+(x===e?' data-ok="1"':'')+'>'+x+'</button>').join('');
 $('cfb').innerHTML='';$('cbar').style.width='100%';$('csec').textContent=CT;$('ctime').classList.remove('low');
 clearInterval(chTm);chT0=0;const my=chk;
 setTimeout(()=>{if(my!==chk||!chOpen)return;if(q.t===0)sayC();chT0=Date.now();chTm=setInterval(chTick,100)},350)}
function chTick(){const left=Math.max(0,CT-(Date.now()-chT0)/1000);$('cbar').style.width=(left/CT*100)+'%';$('csec').textContent=Math.ceil(left);$('ctime').classList.toggle('low',left<=5);if(left<=0)chAns(null)}
function sayC(){const b=$('csay');if(b){b.classList.remove('ring');void b.offsetWidth;b.classList.add('ring')}sayW(chQs[chk].e,1)}
function chPick(btn){chAns(btn)}
function chAns(btn){if(!chOpen)return;chOpen=false;clearInterval(chTm);const q=chQs[chk],e=q.e,sec=chT0?Math.min(CT,(Date.now()-chT0)/1000):0,left=CT-sec,ok=!!btn&&btn.dataset.e===e;
 document.querySelectorAll('.copt').forEach(b=>b.disabled=true);chSecAll+=sec;
 chLog[chk]=[ok?1:0,!btn?-1:ok?0:1,Math.round(sec*10)/10,btn&&sec<1?1:0,ok?Math.round(left/CT*1000)/1000:0,ALLW.indexOf(e)*2+q.t];
 let miss=lsGet('jobq_miss',[]).filter(x=>x!==e);
 if(ok){chOk++;chStreak++;const sp=Math.round(left/CT*900),st=chStreak*20,m=chMult(),add=(100+sp+st)*m;chPts+=add;btn.classList.add('ok');lsPut('jobq_miss',miss);
  $('cfb').innerHTML='<span>✅ 答對</span><span class="eq">100</span>＋<span class="eq">⚡ 速度 '+sp+'</span>＋<span class="eq">🔥 連對 '+st+'</span>'+(m>1?'<span class="eq">✖'+m+'</span>':'')+'<span class="sum">＝ ＋'+add+'</span>';
  $('cpts').textContent=chPts;const c=$('chsc');c.classList.remove('bump');void c.offsetWidth;c.classList.add('bump');const cr=$('crys').children[chk];cr.className='ok'+(q.boss?' boss':'');if(!q.boss)cr.textContent='✔';
  sayW(e,1);const my=chk;setTimeout(()=>{if(my===chk&&$('chal-s').dataset.p==='play'&&$('chal-s').classList.contains('on'))chNext()},1500)}
 else{chStreak=0;miss.push(e);lsPut('jobq_miss',miss.slice(-40));if(btn)btn.classList.add('no');setTimeout(()=>chWrong(btn?btn.dataset.e:null),btn?450:50)}}
function tokHTML(e){return (WZ[e]||[[e,WD[e][1]]]).map(p=>'<span class="tk"><b>'+p[0]+'</b><small>'+p[1]+'</small></span>').join('')}
function chWrong(pick){const e=chQs[chk].e;chPanel('wrong');$('chal-s').classList.remove('fever');
 $('cwt').textContent=pick?'👀 看清楚，再記一次':'⏰ 時間到！看清楚，再記一次';
 $('cwyou').innerHTML=pick?'你選的：<s>'+pick+' ✖</s> ＝ '+WD[pick][2]+' '+WD[pick][1]:'';
 $('cwok').innerHTML='<span class="pic">'+WD[e][2]+'</span>'+tokHTML(e)+(WZ[e]?'<span class="tk"><b>＝</b><small>&nbsp;</small></span><span class="tk"><b style="font-family:inherit">'+WD[e][1]+'</b><small>整個意思</small></span>':'');
 const n=$('cwnext');n.disabled=true;n.textContent=chk<6?'▶ 下一題':'▶ 完成挑戰';const my=chk;sayW(e,2,()=>{if(my===chk)n.disabled=false})}
function chNext(){stop();if(chk<6){chk++;chPanel('play');chRender();return}if(chEnd)return;chEnd=true;chFin()}
function chFin(){$('chal-s').classList.remove('fever');
 if(chOk>=4){chPanel('chest');$('chwhy').textContent='答對 '+chOk+' 題，送你一個寶箱（只有好事）';const v=shuffle([100,200,300]);
  $('chests').innerHTML=v.map(x=>'<button class="chest" data-v="'+x+'" aria-label="寶箱">🎁<b></b></button>').join('');$('chdone').style.visibility='hidden'}
 else chRes()}
function chChest(b){if(chBonus)return;chBonus=+b.dataset.v;chPts+=chBonus;document.querySelectorAll('.chest').forEach(x=>{x.disabled=true;x.classList.add(x===b?'open':'dim');x.firstChild.textContent=x===b?'💎':'📦';x.querySelector('b').textContent='＋'+x.dataset.v});
 $('chwhy').textContent='💎 多拿 ＋'+chBonus+' 分！';$('chdone').style.visibility='visible'}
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
$('chal').onclick=chal;$('qlkgo').onclick=qLockSkip;SCGM.onTask(()=>{if(document.body.dataset.s==='mid')qLockPaint()});$('cgo').onclick=chGo;$('cstem').onclick=ev=>{if(ev.target.closest('#csay'))sayC()};$('cwsay').onclick=()=>sayW(chQs[chk].e,1);$('cwnext').onclick=chNext;$('cont').onclick=cont;
$('copts').onclick=ev=>{const b=ev.target.closest('.copt');if(b&&!b.disabled)chPick(b)};
$('chests').onclick=ev=>{const b=ev.target.closest('.chest');if(b&&!b.disabled)chChest(b)};$('chdone').onclick=chRes;$('cdone').onclick=refl;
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
