// 預覽頁產生器：node preview/2026-12-18_challenge/_build.js
// 單字、相似字（SIM）、不可一起當選項（ALSO）、五站的字（STN）、逐字中文（WZ）、音節（SYL）、字型 ➜ 全部從 ../../quiz.html 讀（不另外維護一份）。
const fs = require('fs'), path = require('path'), root = path.join(__dirname, '../..');
const h = fs.readFileSync(path.join(root, 'quiz.html'), 'utf8');
const m = h.match(/const STN=(\[\[.*?\]\]),SIM=(\{.*?\}),WZ=(\{.*?\}),ALLW=(\[.*?\]),ALSO=(\[\[.*?\]\]);/);
const WD = h.match(/const WD=(\{.*?\});/), SYL = h.match(/const SYL=(\{.*?\});/), font = h.match(/@font-face\{font-family:'AndikaEmbed'[^}]*\}/);
if (!m || !WD || !SYL || !font) { console.error('quiz.html 讀不到 STN／SIM／WD／SYL／字型'); process.exit(1); }
const syl = JSON.parse(SYL[1]), allw = JSON.parse(m[4]), S = {};
allw.forEach(e => { S[e] = syl[e] && syl[e].replace(/-/g, '') === e ? syl[e] : e; });
const data = 'const STN=' + m[1] + ',SIM=' + m[2] + ',WZ=' + m[3] + ',ALLW=' + m[4] + ',ALSO=' + m[5] + ',WD=' + WD[1] + ',SYL=' + JSON.stringify(S) + ';';
const out = fs.readFileSync(path.join(__dirname, '_tpl.html'), 'utf8').replace('/*FONT*/', () => font[0]).replace('/*DATA*/', () => data);
fs.writeFileSync(path.join(__dirname, 'index.html'), out);
console.log('✔ index.html ' + Math.round(out.length / 1024) + ' KB');
