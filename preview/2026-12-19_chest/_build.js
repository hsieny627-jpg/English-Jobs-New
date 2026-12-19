// 預覽頁產生器：node preview/2026-12-19_chest/_build.js
// 單字（WD）、五站的字（STN）、字型 ➜ 全部從 ../../quiz.html 讀（不另外維護一份）。
const fs = require('fs'), path = require('path'), root = path.join(__dirname, '../..');
const h = fs.readFileSync(path.join(root, 'quiz.html'), 'utf8');
const m = h.match(/const STN=(\[\[.*?\]\]),SIM=/), WD = h.match(/const WD=(\{.*?\});/), font = h.match(/@font-face\{font-family:'AndikaEmbed'[^}]*\}/);
if (!m || !WD || !font) { console.error('quiz.html 讀不到 STN／WD／字型'); process.exit(1); }
const data = 'const STN=' + m[1] + ',WD=' + WD[1] + ';';
const out = fs.readFileSync(path.join(__dirname, '_tpl.html'), 'utf8').replace('/*FONT*/', () => font[0]).replace('/*DATA*/', () => data);
fs.writeFileSync(path.join(__dirname, 'index.html'), out);
console.log('✔ index.html ' + Math.round(out.length / 1024) + ' KB');
