# teacher 的 TEA 語調改成「高平」（2026-12-19 第二次，老師：「TEA 的語調必須改成接近注音的一聲；目前接近中文的四聲」）。
# 用法：TTS_MODELS=/tmp/models python3 _tts/fix_teacher2.py（要先跑過 fix_teacher.py）
# 做法：不重新合成，用 pyworld 把音高線改掉：① 音節 tea 整段 ＝ 一樣高（原本最高的那個音高）；② 整個字 teacher 的 tea 那一段 ＝ 一樣高，cher 不動。
import sys, os, re, json, hashlib, shutil, subprocess, numpy as np, pyworld as pw
D = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(D); sys.path.insert(0, D)
import asr, lameenc
SR = 24000; OUT = os.path.join(ROOT, 'audio', 'syl'); PV = os.path.join(ROOT, 'preview', '2026-12-19_teacher', 'au')
def load(p): return np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', p, '-f', 'f32le', '-ac', '1', '-ar', str(SR), '-'], capture_output=True).stdout, dtype=np.float32)
def mp3(a, path):
    e = lameenc.Encoder(); e.set_bit_rate(48); e.set_in_sample_rate(SR); e.set_channels(1); e.set_quality(2)
    open(path, 'wb').write(e.encode((np.clip(a, -1, 1) * 32767).astype(np.int16).tobytes()) + e.flush()); return round(len(a) / SR, 3)
def flat(a, t1=None):
    x = a.astype(np.float64); f0, t = pw.harvest(x, SR, f0_floor=120, f0_ceil=500); sp = pw.cheaptrick(x, f0, t, SR); ap = pw.d4c(x, f0, t, SR)
    v = (f0 > 0) & ((t < t1) if t1 else True); old = f0[v].copy(); hi = float(np.percentile(old, 85)); f0[v] = hi
    y = pw.synthesize(f0, sp, ap, SR).astype(np.float32)[:len(a)]; y *= np.max(np.abs(a)) / max(1e-6, np.max(np.abs(y)))
    return y, [round(float(old[0])), round(float(old[-1])), round(hi)]
man_p = os.path.join(OUT, 'aud.js'); man = json.loads(re.search(r'=\s*(\{.*\});', open(man_p, encoding='utf8').read(), re.S).group(1))
fix_p = os.path.join(OUT, '_fix.json'); fix = json.load(open(fix_p, encoding='utf8')); rep = {}
for k in ['word teacher', 'syl teacher 0']:
    src = os.path.join(OUT, man[k][0]); a = load(src); keep = os.path.join(PV, 'v1_' + k.replace(' ', '_') + '.mp3')
    if not os.path.exists(keep): shutil.copy(src, keep)   # 第一次重做的版本留在試聽頁
    a = load(keep); t1 = None
    if k == 'word teacher':   # tea 那一段 ＝ 到中間那段靜音／ch 以前
        e = np.array([np.sqrt(np.mean(a[i:i + 240] ** 2)) for i in range(0, len(a) - 240, 240)]); pk = e.max(); on = np.where(e > pk * .15)[0][0]
        gap = next(i for i in range(on + 8, len(e)) if e[i] < pk * .08); t1 = gap * .01
    y, f = flat(a, t1); fn = hashlib.sha1(('fix1219b|' + k).encode()).hexdigest()[:12] + '.mp3'; sec = mp3(y, os.path.join(OUT, fn))
    b = load(os.path.join(OUT, fn)); bb = b.astype(np.float64); f0, tt = pw.dio(bb, SR, f0_floor=120, f0_ceil=500); f0 = pw.stonemask(bb, f0, tt, SR)
    run = max(re.finditer('1+', ''.join('1' if x > 0 else '0' for x in f0)), key=lambda m: m.end() - m.start()) if not t1 else next(m for m in re.finditer('1+', ''.join('1' if x > 0 else '0' for x in f0)) if m.end() - m.start() >= 12)
    vv = f0[run.start():run.end()]   # 音節 tea ＝ 最長的一段有聲；整個字 ＝ 第一段有聲（＝ tea 的母音）
    rep[k] = {'file': fn, 'hear': asr.hear(b, SR), '原本音高 開頭➜結尾 Hz': f[:2], '改成 Hz': f[2], '量到 開頭➜結尾 Hz': (lambda w: [round(float(np.median(w[:len(w)//3]))), round(float(np.median(w[-(len(w)//3):])))])(vv[int(len(vv)*.15):int(len(vv)*.85)]), 'tea 到幾秒': t1}   # 量：頭尾各去掉 15%（聲音剛開始、快結束時電腦量不準）
    old = man[k][0]; man[k] = [fn, sec]; fix[k] = [fn, sec]
    if old != fn and os.path.exists(os.path.join(OUT, old)): os.remove(os.path.join(OUT, old))
ok = asr.same(rep['word teacher']['hear'], 'teacher') and asr.norm(rep['syl teacher 0']['hear']) in ('t', 'tea', 'tee')
for k in rep: s, e2 = rep[k]['量到 開頭➜結尾 Hz']; ok = ok and abs(s - e2) <= max(s, e2) * .06
rep['ok'] = bool(ok)
open(man_p, 'w', encoding='utf8').write('/* 由 _syl_audio.py 產生，不要手改。鑰匙 ➜ [檔名, 秒數] */\nwindow.SYLAUD=' + json.dumps(man, ensure_ascii=False, sort_keys=True) + ';\n')
json.dump(fix, open(fix_p, 'w', encoding='utf8'), ensure_ascii=False, indent=1, sort_keys=True)
json.dump(rep, open(os.path.join(ROOT, 'evidence', 'teacher_fix2.json'), 'w', encoding='utf8'), ensure_ascii=False, indent=1)
print(json.dumps(rep, ensure_ascii=False, indent=1)); sys.exit(0 if ok else 1)
