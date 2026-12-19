// node preview/2026-12-19_photo/_build.js ：職業圖換真的照片的預覽頁（老師說「同意」才換進 quiz.html）。
// 照片 ＝ 主網站 dream/ph 已經有、老師看過的 Pexels 照片（免費授權）；沒有的職業先留空，下一個對話再找。
const fs = require('fs'), path = require('path'), D = __dirname;
const h = fs.readFileSync(path.join(D, '..', '..', 'quiz.html'), 'utf8');
const WD = JSON.parse(/const WD=(\{.*?\});/.exec(h)[1]);
const SRC = process.env.DREAM_PH || '/home/user/AI-Agent-Open-Code/dream/ph';
const MAP = { veterinarian: 'vet', chef: 'cook', hairstylist: 'hairdresser', painter: 'artist' };
const CR = fs.existsSync(path.join(SRC, 'credits.json')) ? JSON.parse(fs.readFileSync(path.join(SRC, 'credits.json'), 'utf8')) : null;
const KEEP = path.join(D, 'credits.json'); let OUT = fs.existsSync(KEEP) ? JSON.parse(fs.readFileSync(KEEP, 'utf8')) : {};
if (CR) { OUT = {}; const ck = {}; Object.keys(CR).forEach(k => ck[k.toLowerCase()] = k);
  Object.keys(WD).forEach(e => { const k = ck[(MAP[e] || e).toLowerCase()]; if (!k) return; const c = CR[k][0], f = e.replace(/ /g, '_') + '.jpg';
    fs.copyFileSync(path.join(SRC, c.f + '_s.jpg'), path.join(D, 'ph', f)); OUT[e] = { f, url: c.url, by: c.by, lic: c.lic }; });
  fs.writeFileSync(KEEP, JSON.stringify(OUT, null, 1)); }
const all = Object.keys(WD), yes = all.filter(e => OUT[e]), no = all.filter(e => !OUT[e]);
const card = e => { const w = WD[e], o = OUT[e];
  return '<div class="pc' + (o ? '' : ' no') + '"><div class="pn">' + e + '<small>' + w[1] + '</small></div><div class="pr"><div class="pb"><em>現在</em><div class="pi">' + w[2] + '</div></div><div class="pa">➜</div><div class="pb"><em>真的照片</em>' + (o ? '<img src="ph/' + o.f + '" alt="' + e + '" loading="lazy">' : '<div class="pi pw">⏳<small>還沒找</small></div>') + '</div></div></div>'; };
const demo = yes.includes('firefighter') ? 'firefighter' : yes[0];
const html = `<!DOCTYPE html><html lang="zh-Hant"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>預覽：職業圖換真的照片</title>
<style>*{box-sizing:border-box}body{margin:0;padding:18px 14px 60px;background:#0B1020;color:#fff;font-family:"Noto Sans TC","PingFang TC","Microsoft JhengHei",sans-serif}
h1{font-size:clamp(28px,4.4vw,42px);margin:6px 0;color:#FFE38A;text-align:center}h2{font-size:clamp(24px,3.4vw,32px);color:#9BF5B8;margin:28px 0 10px;text-align:center}
.lead{font-size:clamp(20px,2.6vw,26px);line-height:1.6;max-width:1000px;margin:0 auto 8px;text-align:center;color:#CFE0FF}.lead b{color:#FFE38A}
.pg{display:grid;grid-template-columns:repeat(auto-fill,minmax(330px,1fr));gap:14px;max-width:1240px;margin:0 auto}
.pc{background:#141C40;border:3px solid #3A4780;border-radius:20px;padding:10px 12px 14px}.pc.no{opacity:.75}
.pn{font-size:26px;font-weight:900;text-align:center;font-family:Andika,"Comic Sans MS",sans-serif}.pn small{display:block;font-size:20px;color:#CFE0FF;font-family:inherit;font-weight:700}
.pr{display:flex;align-items:center;justify-content:center;gap:8px;margin-top:8px}.pb{flex:1 1 0;text-align:center}.pb em{display:block;font-style:normal;font-size:20px;font-weight:800;color:#8FA4D8;margin-bottom:4px}
.pi{height:140px;border-radius:16px;background:#0B1230;border:2px solid #3A4780;display:flex;flex-direction:column;align-items:center;justify-content:center;font-size:76px;line-height:1}.pi small{font-size:20px;color:#8FA4D8}.pw{font-size:44px}
.pb img{width:100%;height:140px;object-fit:cover;border-radius:16px;border:2px solid #FFD54A;display:block}.pa{font-size:28px;color:#FFD54A;font-weight:900}
.dm{display:flex;gap:18px;justify-content:center;flex-wrap:wrap;max-width:1100px;margin:0 auto}.dmb{flex:1 1 420px;max-width:520px;background:#0A1028;border:3px solid #2C3A70;border-radius:24px;padding:16px;text-align:center}
.dmb em{display:block;font-style:normal;font-size:22px;font-weight:900;color:#CFE0FF;margin-bottom:10px}.rad{position:relative;height:300px;border-radius:20px;background:radial-gradient(circle,#0F3550 0,#0A1028 70%);overflow:hidden;display:flex;align-items:center;justify-content:center}
.rad:before,.rad:after{content:"";position:absolute;border:2px solid rgba(90,200,255,.25);border-radius:50%;width:220px;height:220px}.rad:after{width:360px;height:360px}
.cen{position:relative;z-index:1;border-radius:22px;border:3px solid #5AC8FF;background:#0B1230;padding:10px 14px;font-size:24px;font-weight:900}.cen .pi{border:0;background:none;height:110px;width:150px;font-size:84px}.cen img{width:190px;height:150px;object-fit:cover;border-radius:14px;display:block;margin-bottom:6px}
.cr{max-width:1000px;margin:24px auto 0;font-size:18px;color:#8FA4D8;line-height:1.7}.cr a{color:#7FDBFF}</style></head><body>
<h1>📷 預覽：職業圖換成真的照片</h1>
<div class="lead">老師上次選「<b>乙：換真的職業照片（先做預覽頁）</b>」。這一頁只是給老師看的樣子，<b>正式的遊戲還沒換</b>。<br>36 個職業裡，<b>${yes.length} 個</b>已經有合法的真實照片（Pexels 免費授權，主網站「我的夢想」用過的那一批）；<b>${no.length} 個</b>還沒找。</div>
<h2>① 放進遊戲裡的樣子（玩法 A 🛰 訊號鎖定的正中央）</h2>
<div class="dm"><div class="dmb"><em>現在</em><div class="rad"><div class="cen"><div class="pi">${WD[demo][2]}</div>${WD[demo][1]}</div></div></div><div class="dmb"><em>換成真的照片</em><div class="rad"><div class="cen"><img src="ph/${OUT[demo].f}" alt="">${WD[demo][1]}</div></div></div></div>
<h2>② 已經有照片的 ${yes.length} 個職業</h2><div class="pg">${yes.map(card).join('')}</div>
<h2>③ 還沒找照片的 ${no.length} 個職業（老師同意以後再一張一張找、一張一張看過）</h2><div class="pg">${no.map(card).join('')}</div>
<div class="cr">照片出處（全部是 Pexels License，可以免費使用）：<br>${yes.map(e => e + '：<a href="' + OUT[e].url + '" target="_blank" rel="noopener">' + OUT[e].url + '</a>').join('<br>')}</div>
</body></html>`;
fs.writeFileSync(path.join(D, 'index.html'), html); console.log('photo preview ok：有照片 ' + yes.length + '、還沒 ' + no.length);
