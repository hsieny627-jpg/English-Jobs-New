# teacher 的聲音重做（2026-12-19，老師：「teacher 英語發音不正確」）。用法：TTS_MODELS=/tmp/models python3 _tts/fix_teacher.py
# 查到的問題（evidence/teacher_fix.json 有數字）：
#   ① 整個字：Kokoro 單獨唸 teacher 的時候，t 的前面多出一小段母音（舊檔約 50 毫秒；放慢更明顯，Whisper 會聽成 "A teacher"／"The teacher"）➜ 聽起來像「ㄜ-teacher」。
#   ② 整個字：tea 的長母音 /iː/ 只有約 0.12 秒，比後面不重讀的 er（約 0.27 秒）短一半。
#   ③ 音節「cher」：舊做法 ＝ 照音標 /tʃ ˈɜ ɹ/ 單獨唸；這個聲音單獨唸重音的 er 會偏向 /ɑr/（Whisper 聽成 "char"；連真的字 her、fur 單獨唸也聽成 hard、far）➜ 「tea ＋ char」拼不回 teacher。
#   ④ 音節「tea」：t 前面一樣多出一小段母音（Whisper 聽成 "a T"）。
# 做法：同一個聲音（Kokoro af_bella）。整個字放慢到 0.75（/iː/ 變長）＋把 t 前面多出來的母音切掉；「tea」＝ 照字唸 tea（0.85）＋切掉前面；
#       「cher」＝ 直接從新的整個字切出來（從 ch 開始到最後）➜ 兩節接起來就是 teacher。前面留 80 毫秒、後面留 100 毫秒靜音。Whisper 聽寫：整個字 ＝ teacher、tea ＝ T／tea 才留。
# 做好的檔名寫進 audio/syl/_fix.json：_syl_audio.py 重跑的時候不會把它改回去。
import sys, os, re, json, hashlib, shutil, subprocess, numpy as np
D = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(D); sys.path.insert(0, D)
import tts_kokoro as T, asr, lameenc
SR = 24000; OUT = os.path.join(ROOT, 'audio', 'syl'); PV = os.path.join(ROOT, 'preview', '2026-12-19_teacher', 'au')
def seg(a, hop=240):
    P = []
    for i in range(0, len(a) - hop, hop):
        f = a[i:i + hop]; P.append((float(np.sqrt(np.mean(f * f))), float(np.mean(np.abs(np.diff(np.sign(f))) > 0))))
    pk = max(e for e, z in P)
    return ''.join('.' if e < pk * .03 else ('S' if z > .25 else 'V' if e > pk * .15 else 'v') for e, z in P)   # 每格 10 毫秒：. 靜音、S 摩擦／送氣、V 母音
def trim(a):
    a = np.array(a, dtype=np.float32).ravel(); m = re.search(r'S{3,}', seg(a)); cut = max(0, m.start() * 240 - 240) if m and m.start() <= 30 else 0
    b = a[cut:].copy(); n = int(.005 * SR); b[:n] *= np.linspace(0, 1, n)
    b = b[:len(seg(b).rstrip('.')) * 240 + 480]; n = int(.02 * SR); b[-n:] *= np.linspace(1, 0, n); return b
def cher(a):
    m = list(re.finditer(r'S{5,}', seg(a)))[1]; b = a[m.start() * 240 - 240:].copy(); n = int(.005 * SR); b[:n] *= np.linspace(0, 1, n); return b
def mp3(a, path):
    a = np.concatenate([np.zeros(int(.08 * SR), np.float32), np.clip(a, -1, 1), np.zeros(int(.10 * SR), np.float32)])
    e = lameenc.Encoder(); e.set_bit_rate(48); e.set_in_sample_rate(SR); e.set_channels(1); e.set_quality(2)
    open(path, 'wb').write(e.encode((a * 32767).astype(np.int16).tobytes()) + e.flush()); return round(len(a) / SR, 3)
def load(p): return np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', p, '-f', 'f32le', '-ac', '1', '-ar', str(SR), '-'], capture_output=True).stdout, dtype=np.float32)
def info(a): s = seg(a).strip('.'); return {'sec': round(len(s) / 100, 2), 'hear': asr.hear(a, SR), 'seg': s}

man_p = os.path.join(OUT, 'aud.js'); man = json.loads(re.search(r'=\s*(\{.*\});', open(man_p, encoding='utf8').read(), re.S).group(1))
fix_p = os.path.join(OUT, '_fix.json'); fix = json.load(open(fix_p, encoding='utf8')) if os.path.exists(fix_p) else {}
os.makedirs(PV, exist_ok=True); rep = {'old': {}, 'new': {}, 'alt': {}}
keys = ['word teacher', 'syl teacher 0', 'syl teacher 1']
for k in keys:   # 舊檔留一份在試聽頁
    if k in fix: continue
    src = os.path.join(OUT, man[k][0]); dst = os.path.join(PV, 'old_' + k.replace(' ', '_') + '.mp3')
    if os.path.exists(src): shutil.copy(src, dst)
for k in keys:
    p = os.path.join(PV, 'old_' + k.replace(' ', '_') + '.mp3')
    if os.path.exists(p): rep['old'][k] = info(load(p))
W = trim(T.word('teacher', 2, 0.75)); TEA = trim(T.word('tea', 2, 0.85)); CH = cher(W); ALT = trim(T.word('teacher', 2, 0.85))
new = {'word teacher': W, 'syl teacher 0': TEA, 'syl teacher 1': CH}
for k, a in new.items():
    fn = hashlib.sha1(('fix1219|' + k).encode()).hexdigest()[:12] + '.mp3'; sec = mp3(a, os.path.join(OUT, fn))
    b = load(os.path.join(OUT, fn)); rep['new'][k] = info(b); rep['new'][k]['file'] = fn
    old = man[k][0]; man[k] = [fn, sec]; fix[k] = [fn, sec]
    if old != fn and os.path.exists(os.path.join(OUT, old)): os.remove(os.path.join(OUT, old))
mp3(ALT, os.path.join(PV, 'alt_word_teacher.mp3')); rep['alt']['word teacher'] = info(load(os.path.join(PV, 'alt_word_teacher.mp3')))
ok = asr.same(rep['new']['word teacher']['hear'], 'teacher') and asr.norm(rep['new']['syl teacher 0']['hear']) in ('t', 'tea', 'tee')
rep['ok'] = bool(ok); rep['note'] = '「cher」單獨一節電腦聽寫沒辦法核對（不是一個英文字），請老師用耳朵聽'
open(man_p, 'w', encoding='utf8').write('/* 由 _syl_audio.py 產生，不要手改。鑰匙 ➜ [檔名, 秒數] */\nwindow.SYLAUD=' + json.dumps(man, ensure_ascii=False, sort_keys=True) + ';\n')
json.dump(fix, open(fix_p, 'w', encoding='utf8'), ensure_ascii=False, indent=1, sort_keys=True)
json.dump(rep, open(os.path.join(ROOT, 'evidence', 'teacher_fix.json'), 'w', encoding='utf8'), ensure_ascii=False, indent=1)
print(json.dumps(rep, ensure_ascii=False, indent=1)); sys.exit(0 if ok else 1)
