# _voice.py — 🧭 六種興趣類型的英文（quiz.html）＋🌟 職業代表人物（heroes.html）的語音（2026-12-17）
# 聲音跟這個網站原本錄好的一樣：Kokoro v1.0 美式女聲 af_bella、語速 0.85（_syl_audio.py）。
# 每一個新音檔做好當場用 Whisper small.en 聽寫一次：聽寫對了才留；聽錯換語速重做；都不對 ➜ 留第一個，列在 evidence/voice.json 的 fail（請老師用耳朵聽）。
# 人名（Ohtani、Tzu-ying…）聽寫一定對不上 ➜ 只比對人名以外的字，結果標 name（也請老師聽）。
# 用法：TTS_MODELS=<模型資料夾> python3 _voice.py     輸出 audio/v/*.mp3 ＋ audio/v/aud.js（window.VAUD：鑰匙 ➜ [檔名, 秒數]）
import json, os, re, hashlib, sys, subprocess
DIR = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.join(DIR, 'audio', 'v')
SID, SPD, MODEL = 2, 0.85, 'k1|af_bella|0.85'
TYPES = {'R': 'Realistic', 'I': 'Investigative', 'A': 'Artistic', 'S': 'Social', 'E': 'Enterprising', 'C': 'Conventional'}
NAMES = ['shohei', 'ohtani', 'show', 'hey', 'oh', 'tah', 'nee', 'momoe', 'yamaguchi', 'moh', 'eh', 'yah', 'mah', 'goo', 'chee', 'tai', 'tzu', 'ying', 'die', 'zih', 'dzuh', 'tie', 'tsoo', 'zoo', 'dai', 'xing', 'zhu', 'zi', 'kaohsiung', 'gow', 'shyong',
         'chen', 'chieh', 'hsien', 'jyeh', 'shyen']
ONES = 'zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split()
TENS = 'x x twenty thirty forty fifty sixty seventy eighty ninety'.split()
def n2w(n):
    if n < 20: return ONES[n]
    if n < 100: return TENS[n // 10] + ('' if n % 10 == 0 else ' ' + ONES[n % 10])
    if n < 1000: return ONES[n // 100] + ' hundred' + ('' if n % 100 == 0 else ' ' + n2w(n % 100))
    return str(n)
def num(m):
    n = int(m.group(0))
    if 1900 <= n <= 2099 and not 2000 <= n <= 2009: return n2w(n // 100) + ' ' + n2w(n % 100)
    return n2w(n)
def words(s, drop_names):
    s = re.sub(r'(\d+)-(\d+)', r'\1 to \2', s.lower()).replace('premiere', 'premier').replace('-', ' ').replace('’', "'")
    s = re.sub(r'\d+', num, s); s = re.sub(r"[^a-z' ]+", ' ', s).replace("'s", ' s').replace("'", '')
    s = re.sub(r'\bm l b\b', 'mlb', s); s = re.sub(r'\bm v p\b', 'mvp', s); s = s.replace(' and ', ' ').replace('uni president', 'unipresident')
    w = [x for x in s.split() if x not in ('a', 'the', 'an', 's')]
    return [x for x in w if not (drop_names and x in NAMES)]
def items():
    H = json.loads(subprocess.check_output(['node', '-e', "process.stdout.write(JSON.stringify(require('./_heroes_data.js')))"], cwd=DIR))
    out = [('ty ' + k, v) for k, v in TYPES.items()]
    for h in H['heroes']:
        for i, s in enumerate(h['s']): out.append(('h %s %d' % (h['id'], i), s.get('say') or ' '.join(w[0] for w in s['w']).replace('"', '')))
        out.append(('hl ' + h['id'], h['lesson']['say']))
        for i, q in enumerate(h['q']): out.append(('ha %s %d' % (h['id'], i), q.get('say') or q['o'][0]))
    return out
def main():
    sys.path.insert(0, os.path.join(DIR, '_tts')); import numpy as np, tts_kokoro as T, asr
    if not asr.ok(): raise SystemExit('沒有 Whisper 模型：不能聽寫核對，不做')
    os.makedirs(OUT, exist_ok=True); man_p = os.path.join(OUT, 'aud.js'); ev_p = os.path.join(DIR, 'evidence', 'voice.json')
    old = json.loads(re.search(r'=\s*(\{.*\});', open(man_p, encoding='utf8').read(), re.S).group(1)) if os.path.exists(man_p) else {}
    oldev = {r['k']: r for r in json.load(open(ev_p, encoding='utf8'))['items']} if os.path.exists(ev_p) else {}
    man, rep = {}, []
    for key, text in items():
        fn = hashlib.sha1((MODEL + '|' + key + '|' + text).encode()).hexdigest()[:12] + '.mp3'
        if key in old and old[key][0] == fn and os.path.exists(os.path.join(OUT, fn)) and key in oldev and oldev[key]['ok']: man[key] = old[key]; rep.append(oldev[key]); continue
        hasname = any(x in NAMES for x in words(text, False)); want = words(text, True); best = None
        for sp in (SPD, 0.9, 0.8, 1.0, 0.75):
            a = np.array(T.word(text, SID, sp), dtype=np.float32).ravel(); h = asr.hear(a, 24000); got = words(h, True)
            ok = got == want or (hasname and all(x in got for x in want))
            if best is None: best = (a, h, sp, ok)
            if ok: best = (a, h, sp, ok); break
            print('  聽成', repr(h), '➜ 換語速重做', key, sp)
        a, h, sp, ok = best
        man[key] = [fn, T.mp3(a, os.path.join(OUT, fn))]
        rep.append({'k': key, 'say': text, 'heard': h, 'spd': sp, 'ok': bool(ok), 'name': bool(hasname)}); print('做好' if ok else '⚠️ 聽寫對不上', key, repr(h))
    keep = {v[0] for v in man.values()}
    for f in os.listdir(OUT):
        if f.endswith('.mp3') and f not in keep: os.remove(os.path.join(OUT, f))
    open(man_p, 'w', encoding='utf8').write('/* 由 _voice.py 產生，不要手改。鑰匙 ➜ [檔名, 秒數] */\nwindow.VAUD=' + json.dumps(man, ensure_ascii=False, sort_keys=True) + ';\n')
    json.dump({'model': MODEL, 'asr': 'whisper small.en', 'items': rep, 'fail': [r['k'] for r in rep if not r['ok']], 'name': [r['k'] for r in rep if r['name']]}, open(ev_p, 'w', encoding='utf8'), ensure_ascii=False, indent=1)
    print('語音', len(man), '個；聽寫對不上', sum(1 for r in rep if not r['ok']), '個；有人名（只比對其他字）', sum(1 for r in rep if r['name']), '個')
if __name__ == '__main__': main()
