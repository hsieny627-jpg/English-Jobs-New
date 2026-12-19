# CLAUDE.md — 職業英文單字網站（給接手的 AI 讀）

網址：https://hsieny627-jpg.github.io/English-Jobs-New/ （GitHub Pages，推到 `main` 就上線，約 1 分鐘）
使用者：國小英語老師，**不懂程式**。學生：國小三、四年級。上課用 **iPad** 和**教室前方觸控螢幕**。


> 2026-12-19（第三次）teacher 的 TEA 像四聲 ➜ 改成高平（像注音一聲）：`_tts/fix_teacher2.py`（pyworld 把 tea 段音高拉平，cher 不動）；上一版留在 `preview/2026-12-19_teacher/au/v1_*.mp3` 給老師比；量測 `node preview/2026-12-19_teacher/_verify.js`（138）。

## 一、工作規則（一定照做）

1. **先規劃、等同意、再動手。** 新功能或新課程：先把規劃（頁面、內容清單、證據來源、要問的問題）寫給使用者看，**使用者說 OK 才寫程式**。看不懂或跟規格衝突，先全部列出來問。
2. **一次只做一件事**，做完一件才做下一件。
3. **事實 100% 要有出處，而且要拿原文核對。** 沒有證據的不放。出處要對應到「那一個字、那一張卡、那一句話」，不能只放通則。
4. **網站上原本就有的資料也要重新拿原始資料核對**，不可以直接相信（教訓：舊的四榜綜合寫錯 PISA 名次，上一個對話一開始沒抓到）。
5. **改完 → build → 量測 0 失敗 → 才推 `main`。** 不要一頁一頁截圖給使用者，全部做完一次回報。
6. 跟使用者說話：繁體中文、簡單、秒懂、用表格；不講程式術語。數字比較一律寫「A 出現 1 次，B 就出現約 N 次」，不要只寫「N 倍」。
7. 每個決定寫回本檔，下一個對話才不會改回去。
8. **使用者的話有兩種以上意思，一定先問，絕對不要自己猜。**（教訓 2026/10/9：使用者說「音節切分：請暫時照**我的**切分方式」，指的是學生的 me·cha·nic；我卻當成「網站原本的切法」，做完整套又全部重做，浪費使用者的時間和額度。）做法：
   - 看到「我的」「原本的」「照之前的」「這個」「那樣」這類指來指去的詞，先對照上下文找出**所有可能的意思**；只要超過一種，就用選擇題問，每個選項寫出**具體的結果**（例：「mechanic 切成 me·cha·nic」vs「維持 me·chan·ic」），不要只寫抽象的名稱（例：「規則 A」「字典的切法」）。
   - 使用者回答以後，**用使用者自己的例子再對一次**（例：照這樣做，mechanic 會變成 me·cha·nic，對嗎？），對得上才動手。
   - 問題要寫得秒懂：一句話＋左右對照的表，不用術語（教訓：寫「一個子音跟後面走、照 Cambridge 切點」使用者看不懂，改成「現在 ➜ 改之後」的表就懂了）。

## 2026-12-19（第二次，先讀）🎁 新寶箱換進正式版：職業金屬徽章＋🏅 徽章櫃

老師 2026-12-19：「🎁 新寶箱：同意換進正式版。隱藏職業：要。」（預覽頁 `preview/2026-12-19_chest/`，最上面已經加「✅ 已經換進正式版」）

| 東西 | 規則 | 檔案／指令 |
|---|---|---|
| 什麼時候有寶箱 | 跟以前一樣：⚡ 圖鑑挑戰**答對 ≧ 4 題**。舊的「三選一 ＋100／200／300、點一下就開」整個拿掉（`chChest`、`.chest`、`#chests`、`#chdone` 都沒有了）。 | `_build_quiz.js` `chFin()` ➜ `bxBegin(機率表, null, true)` |
| 開箱流程 | 蓋一整頁深色畫面 `#bxstage`：三個寶箱選一個 ➜ **點 3 下**（裂縫、搖晃、透光；**6 秒沒點自己開**）➜ 光柱從銅色一級一級往上跳 ➜ 閃光 ➜ 徽章轉出來＋等級大字＋「NEW!」或「升級 銀 ➜ 金」＋自動唸 1 次英文 ➜〔🏅 放進徽章櫃 ▶〕➜ 徽章櫃（剛拿到的那一枚金框）➜〔▶ 看成績〕➜ 原本的結算頁 `chRes()`。 | `bxBegin`、`bxChoose`、`bxHit`、`bxBeam`、`bxReveal`、`bxBurst`、`bxCab`、`bxClose` |
| 等級和機率 | 0～4 ＝ 銅 Bronze／銀 Silver／金 Gold／鑽石 Diamond／傳說 Legend。答對 4 題：銅 70／銀 25／金 5；**5～6 題**：銀 50／金 35／鑽石 15；**7 題全對**：金 50／鑽石 35／傳說 15。 | `bxTIER`、`bxODDS`、`bxRoll(b)`（b ＝ 4／5／7） |
| 開到哪一個職業 | 這一站考的字，**還沒有的優先**；都有了 ➜ 等級最低的那一枚升級。**重複**：抽到的等級比手上的高 ＝ 直接變那個等級；沒有比較高 ＝ 升一級（最高 傳說）。 | `bxPick(b)`、`bxDraw(b,force)` |
| **隱藏職業 10 個（老師：要）** | 不在五站裡的 10 個字（YouTuber、engineer、content creator、esports player、pilot、influencer、entertainer、fortune teller、computer engineer、architect）。**7 題全對 ＝ 大約 4 成機會開到；這一站都收齊了 ＝ 大約 5 成。** 徽章櫃裡這 10 格寫「隱藏職業」。 | `bxHID`（自動算：`WD` 裡不在 `STN` 的字） |
| 積分 | 銅、銀 ＋100；金 ＋200；鑽石、傳說 ＋300。加在**原本寶箱加分的同一個地方**（`chBonus`、`chPts`，徽章轉出來那一刻加，只加一次）➜ 只進「⚡ 個人積分」，**不影響正確率**。**算式、`chLog` 格式、成績代號 `g?gm_job-qz1～5`、送出去的內容都沒動。** | `bxReveal()` |
| 存在哪裡 | **只存在這台平板**：`localStorage` `jobq_badge` ＝ `{"doctor":2,…}`（等級 0～4）。換平板看不到；沒有改主網站成績伺服器。存檔被亂改 ➜ 只留看得懂的（`bxLoad`）。 | `BXKEY`、`bxLoad`、`bxSave` |
| 🏅 徽章櫃入口（兩個） | ① `quiz.html` 第一個畫面（探險開始前，標題下面）〔🏅 徽章櫃〕`#bxhome` ② 挑戰結算頁〔🏅 徽章櫃〕`#bxresb`（在〔▶ 繼續〕左邊）。36 格：沒拿到 ＝ 暗色「？」；「收集 12／36」＋每一級幾枚；**點徽章 ＝ 唸那個職業的英文**（`sayW`，錄好的音檔）；上面那一條（標題＋〔✖ 關上徽章櫃〕）捲動時黏在最上面。 | `bxCab(mark, back)` |
| 命名／樣板 | CSS class、id、JS 全部 **`bx` 開頭**（等級顏色 ＝ `.bxt0～.bxt4`；狀態 class 也是 `bxon`、`bxgo`、`bxup`、`bxfresh`、`bxhid`…，**不要用 `.go`、`.on`、`.new`**：`.go` 是網站的按鈕 class，會撞名）。樣板字串裡不可以有反引號、`${`、反斜線。 | `_build_quiz.js`（CSS「🎁 寶箱 ＝ 職業金屬徽章」那一段；HTML `#bxstage`＋SVG `bxg0～4`、`bxen`；JS `bx…`） |
| 不要音效 | 沒有 `AudioContext`；只唸錄好的英文（`sayW(e,1)`）。 | — |
| 換畫面 | `show()` 會先 `bxQuiet()`（寶箱還開著就收起來，不會蓋住別的畫面）。 | `bxQuiet` |
| 量測快轉 | `window.__PVFAST=true`：寶箱的等待時間 ✕ 0.1（6 秒自己開 ➜ 0.6 秒）。正式頁不會有這個旗標。 | `bxK` |
| AI 自己做的判斷（老師沒說的地方） | ① 徽章櫃多一行小字說明（答對 4 題以上 ＝ 寶箱；隱藏職業怎麼拿；點徽章 ＝ 聽英文）② 開出徽章以後只有一顆按鈕〔🏅 放進徽章櫃 ▶〕，從徽章櫃按〔▶ 看成績〕才到結算頁 ③ 徽章櫃的字從預覽頁的 20px 放大到 22px（跟網站其他頁的量測標準一樣）④ 正式版**沒有**預覽頁的〔🔄 清空重來〕（學生不會不小心清掉）⑤ 積分那一行寫「⚡ 個人積分 ＋N（不影響正確率）」。 | — |
| 預覽頁 | `preview/2026-12-19_chest/` 留著（最上面「✅ 已經換進正式版」）。**`quiz.html` 重 build 以後，兩個預覽頁（`2026-12-18_challenge`、`2026-12-19_chest`）的 `_build.js` 都要重跑。** | `node preview/2026-12-18_challenge/_build.js`、`node preview/2026-12-19_chest/_build.js` |
| 量測（全部 0 失敗才推） | `export NODE_PATH=/opt/node22/lib/node_modules` ➜ `node _verify_1217.js`（**第 ⑥ 段 ＝ 新寶箱**：機率各抽 3 萬次、抽哪個字、升級、隱藏職業、存檔被亂改；四種螢幕 1180×820／820×1180／1366×1024／1920×1080 ✕ 首頁徽章櫃 ➜ 答對 4／6／7 題真的走 `chFin` ➜ 點 3 下 ➜ 徽章 ➜ 徽章櫃 ➜ 結算頁；五個等級；重新整理還在；6 秒自己開；真的時間；減少動態；字 ≧ 22px、按鈕 ≧ 56px、不重疊不超出）、`node _verify_1218.js`、`node _verify.js`、`node preview/2026-12-18_challenge/_verify.js`、`node preview/2026-12-19_chest/_verify.js`。都擋掉網路、不送真的成績。 | — |
| 不要碰 | `jobdex.html`、`_build_jobdex.js`、`_jobdex*`（老師自己改好的）。 | — |

## 2026-12-19（先讀）⚡ 圖鑑挑戰換成新玩法（丙：兩個輪流）、開場說明 3 幕、teacher 發音重做、🎁 寶箱新機制預覽頁

| 東西 | 規則（老師的決定） | 檔案／指令 |
|---|---|---|
| ⚡ 圖鑑挑戰的作答方式 | 老師選 **丙 兩個輪流**：**第 1、3、5 站 ＝ 玩法 A 🛰 Signal Lock 訊號鎖定；第 2、4 站 ＝ 玩法 B 🪪 Hire or Pass 徵才快判**（`pvMode()` ＝ 站數單數 A、雙數 B）。**沒變的**：出題 `chMake`、計分算式、綠底答錯頁 `chWrong`、`chFin`、`chRes`、`chSend`、`chLog` 格式、成績代號 `g?gm_job-qz1～5`。舊的四個按鈕（`#cstem`、`#copts`）拿掉了（`.copt` 等舊 CSS 還留著沒用到）。 | `_build_quiz.js` 裡 `pv` 開頭的 CSS／JS（`pvDeck`、`pvDraw`、`pvDecide`、`pvRev`、`pvLine`…）➜ `node _build_quiz.js` |
| 玩法 A | 要找的職業在雷達正中央；四個訊號的英文照音節一段一段解開（每 0.9 秒一段），愈早鎖定速度分愈高；點訊號 ＝ 作答 | `chRender`、`pvRevStep` |
| 玩法 B 的牌組 | **每題 5 張工作證**：1 張正確＋4 張最像的錯字（先用這一題原本的 3 個錯選項，再從 `SIM` 補 1 張；避開 `ALSO`；不夠才用同一站的字）。**正確那張隨機在第 1～4 張，永遠不是最後一張**（所以「前面都放掉、最後一張一定對」猜不到）。**畫面不顯示第幾張、共幾張、剩幾張。** 放掉正確那張 ＝ 答錯，綠底頁第一行「🪪 你放掉了正確的工作證」；錄取錯的 ＝ 答錯（照原本的綠底頁）。`chLog` 格式不變（放掉 ＝ 記成答錯）。 | `pvDeck(q)`、`pvDecide(hire)`、`chAns(btn,'pass')`、`chWrong(pick,pass)` |
| 開場說明頁（每種玩法） | 進挑戰先看 **3 幕自動播放的小動畫**（用遊戲自己的元件示範）：🎯 怎麼玩 ➜ ⚠ 注意 ➜ 📘 你會學會；每幕一句話（≦ 16 個中文字）＋大圖示，字 ≧ 22px；〔⏸ 暫停〕〔🔁 再播一次〕〔🐢 慢速〕；金色〔👌 懂了，開始！〕**三幕演完才亮**（灰色不能按）。看過一次記在這台平板（`localStorage` `jobq_tutA`／`jobq_tutB`）➜ 下次按鈕直接亮（動畫照樣播）。示範用的字固定：A ＝ firefighter；B ＝ doctor／actor。 | `pvTut`、`pvSteps`、`pvSeen`、`PVCAP`、`PVEX` |
| 挑戰中的〔❓ 怎麼玩〕 | 做法：**蓋一整頁重播那 3 幕，時鐘暫停**；按〔▶ 回到題目〕時把暫停的時間加回去（`chT0+=暫停的毫秒`），音節解開也停住。時鐘還沒開始跑（題目剛出來 0.35 秒內）按了沒反應。 | `pvHelp()`、`pvBack()`、`#pvhelpbox` |
| 量測用快轉 | `window.__PVFAST=true`（開頁以前設）：說明動畫每一步 ≦ 30ms、音節 0.15 秒解一段、不唸示範字。**正式頁不會有這個旗標。** | `_verify_1217.js` 的 `mk()`、`_verify.js` |
| 🎁 寶箱的字 | 刪掉「（只有好事）」「只有好事」（畫面上所有地方）。（寶箱機制在「2026-12-19（第二次）」換成職業金屬徽章了。） | `chFin` |
| `teacher` 發音 | 量到的問題：① 整個字最前面有約 0.05 秒多出來的聲音（放慢時電腦聽成「A teacher」）、/iː/ 只有約 0.12 秒；② 音節 `tea` 電腦聽成「a T」；③ 音節 `cher` 電腦聽成「char」（Kokoro 單獨唸重音 /ɝ/ 會像 /ɑr/）。重做：整個字 ＝ af_bella 速度 0.75＋切掉開頭多出來的聲音（聽寫 ＝ teacher）；`tea` ＝ 唸單字 tea 0.85＋切開頭；**`cher` ＝ 從新的整個字切出後半段**（單獨合成的都像 char）。`cher` 不是英文字，電腦聽寫沒辦法核對 ➜ **等老師用耳朵聽**。舊檔留在試聽頁；備用 B ＝ 整個字速度 0.85。 | `TTS_MODELS=/tmp/models python3 _tts/fix_teacher.py` ➜ `audio/syl/aud.js`、`evidence/teacher_fix.json`；試聽頁 `preview/2026-12-19_teacher/`（https://hsieny627-jpg.github.io/English-Jobs-New/preview/2026-12-19_teacher/ ） |
| ⚠ `audio/syl/_fix.json` | 記著「手動修過的鑰匙」（現在 ＝ teacher 的 3 個）。**`_syl_audio.py` 重跑時會跳過這些鑰匙、不刪它們的檔**；不要把這個檔刪掉，不然 teacher 會被蓋回舊的做法。`jobdex.html` 也是讀 `audio/syl/aud.js`，所以自動用到新檔（`jobdex.html` 本身沒有動）。 | `_syl_audio.py` |
| ❓ 還沒處理（要先問老師） | 同樣的毛病別的字可能也有：音節檔開頭多出來的聲音、「-er」音節單獨唸像「ar」（量到 baker 的 `ker` 聽成 car、painter 的 `ter` 聽成 tar）。這次只修 teacher（老師只說這一個字）。 | — |
| 🎁 寶箱新機制 ＝ **已經換進正式版**（2026-12-19 第二次，老師同意；隱藏職業：要） | 職業金屬徽章 36 個 ✕ 5 級（銅／銀／金／鑽石／傳說）、答對愈多等級愈高、重複 ＝ 升級、點 3 下開箱＋等級懸疑、🏅 徽章櫃。規則看上面「2026-12-19（第二次）」那一節；預覽頁留著（最上面「✅ 已經換進正式版」），當時的 5 個判斷、🔒 新遊戲元素檢驗表在 README。 | `_build_quiz.js` 的 `bx…`；預覽頁 `preview/2026-12-19_chest/`（`_tpl.html` ➜ `node preview/2026-12-19_chest/_build.js`；`README.md`）https://hsieny627-jpg.github.io/English-Jobs-New/preview/2026-12-19_chest/ |
| 📷 職業圖換真的照片 ＝ **只有預覽頁** | 老師選「乙 換真的職業照片（先做預覽頁）」。36 個職業裡 19 個已經有合法照片（主網站 `dream/ph` 的 Pexels 照片，第一張；veterinarian ＝ vet、chef ＝ cook、hairstylist ＝ hairdresser、painter ＝ artist），另外 17 個還沒找。**老師說「同意」才找另外 17 張（一張一張看過）、才換進 `quiz.html`。** 出處在 `credits.json`、頁面最下面。 | `preview/2026-12-19_photo/`（`node preview/2026-12-19_photo/_build.js`；主網站不在旁邊時用 `DREAM_PH=…/dream/ph`，沒有就用已經複製好的 `ph/`＋`credits.json`）https://hsieny627-jpg.github.io/English-Jobs-New/preview/2026-12-19_photo/ |
| 舊預覽頁 | `preview/2026-12-18_challenge/` 留著，最上面加「✅ 已經換進正式版」。**`quiz.html` 重 build 以後，兩個預覽頁的 `_build.js` 都要重跑**（它們從 `quiz.html` 讀資料，量測會抓不一樣）。 | — |
| 量測（全部 0 失敗才推） | `export NODE_PATH=/opt/node22/lib/node_modules` ➜ `node _verify_1217.js`（第 ⑤ 段 ＝ 新玩法：牌組規則、說明動畫真的時間、三種螢幕 ✕ 兩種玩法 ✕ 三種走法、❓ 暫停、成績格式）、`node _verify_1218.js`、`node _verify.js`、`node preview/2026-12-18_challenge/_verify.js`、`node preview/2026-12-19_chest/_verify.js`、`node preview/2026-12-19_teacher/_verify.js`。都擋掉網路、不送真的成績。 | — |
| 不要碰 | `jobdex.html`、`_build_jobdex.js`、`_jobdex*`（老師自己改好的）；不要加任何音效。 | — |

## 2026-12-18（先讀）第一百二十九次：山口百惠刪第 7 句、⚡ 圖鑑挑戰新玩法預覽頁、📌 任務／上鎖

| 東西 | 規則 | 檔案／指令 |
|---|---|---|
| 山口百惠短文 | 老師 Q1 乙：刪掉「Then she walked off the stage.」➜ **10 句、63 個字**；第 5 題的證據句改指第 7 句（`ev:6`）；語音鑰匙 `h momoe 0～9`（舊的 5 個檔刪掉） | `_heroes_data.js` ➜ `node _build_heroes.js` |
| ⚡ 圖鑑挑戰新玩法**預覽頁** | 老師 Q2 乙：先預覽，**老師說「同意」才換進 `quiz.html`**。玩法 A 🛰 Signal Lock（四個訊號照音節一段一段解開，愈早鎖定分數愈高）、玩法 B 🪪 Hire or Pass（工作證一張一張，是／不是）。出題、計分、綠底解說頁跟正式版一樣。怎麼換進正式版、檢驗表 ＝ `preview/2026-12-18_challenge/README.md` | `node preview/2026-12-18_challenge/_build.js`；量測 `node preview/2026-12-18_challenge/_verify.js` |
| 📌 老師的任務／上鎖（⚡ 圖鑑挑戰 5 站、🌟 代表人物 4 位） | `SCGM.lockOf('gm_job-qz1')`／`SCGM.onTask(fn)`（`_score_game.js`；規則 `tkLock` 抄自主網站 `score/_calc.js`）。圖鑑挑戰被鎖 ＝ 顯示 🔒＋〔▶ 繼續探險〕（不卡住探險）；人物被鎖 ＝ 那一張卡 🔒。**開關 `LOCK_NEW`**（`_score_game.js`）：第一百二十九次 ③ 做好 ➜ 已經 打開（量測 可以 用 `window.__LOCK_NEW=false` 關） | 量測 `node _verify_1218.js`（92 項） |
| 等老師回答（新玩法 3 題） | ① 換哪一個：甲 A／乙 B／丙 兩個輪流（1、3、5 站 A；2、4 站 B）／丁 都不換 ② 玩法 B 前 3 張都放掉、第 4 張一定是答案：甲 可以／乙 答案只在前 3 張 ③ 職業圖：甲 維持圖示／乙 換真的照片（先預覽） | — |

## 2026-12-17（先讀）🧭 職業興趣探險的限時挑戰 ＋ 🌟 職業代表人物（老師 2026-10-11 四-2、2026-12-17 Q3／Q4）

| 東西 | 規則 | 檔案／指令 |
|---|---|---|
| **不要音效** | 上一個對話全部刪掉了，**不要加回來**（量測會抓 `AudioContext`） | — |
| 六種型英文（Realistic…Conventional） | 每一個出現的地方都是按鈕 `.tyen`：點了唸美式發音（錄好的檔 `ty R`…`ty C`）＋亮起來；窄的地方（六張卡、圖鑑欄）🔊 放在字下面 | `_build_quiz.js` `tyEn()`、`sayTy()` |
| ⚡ 圖鑑挑戰（每一站後面） | **7 題**：前 6 題 ＝ 這一站解鎖的每一個字都考到（🎧 聽音選字／看圖＋中文選字 輪流；第 5 站只有 5 個不同的字 ➜ 第 6 題換題型再考一個）；**第 7 題 👑 總複習** ＝ 之前走過的站的字（第 1 站 ＝ 本站），以前答錯的字優先（`jobq_miss`），選項全部來自走過的站 | `chMake(k)` |
| 選項 | 全英文四選一；錯選項 ＝ `SIM`（每個字最像的 5 個）；`ALSO` ＝ 不可以一起當選項的（其實也算對） | `_build_quiz.js` 最上面 |
| 時間、分數 | 每題 **15 秒**；答對 100 ＋ ⚡ 速度（剩幾秒 ÷ 15 × 900）＋ 🔥 連對 × 20；連對 ≧ 3 題 ✖2；👑 第 7 題 ✖2；答對 ≧ 4 題 ➜ 🎁 寶箱（2026-12-19 第二次起 ＝ 職業金屬徽章，積分 ＋100／200／300 照給；看最上面那一節）；★ 7 題 ＝ 3、5～6 ＝ 2、3～4 ＝ 1 | `chAns`、`chFin` |
| 正確率 vs 積分 | **正確率只看對錯**；速度分 ＝ 這台平板的「⚡ 個人積分」（`jobpts`）＋ 每站最高紀錄（`jobq_best`），不影響正確率 | `SCGM.pts()` |
| 答錯／時間到 | **綠底解說頁**：你選的（紅）➜ 正確答案（圖＋英文＋每個字正下方中文）＋ 唸 2 次，唸完〔▶ 下一題〕才亮 | `chWrong` |
| 🌟 職業代表人物 `heroes.html` | 4 位（大谷翔平、山口百惠、戴資穎、陳傑憲）：選單 ➜ 短文動畫（一句一句、自動唸、唸到哪亮到哪、每個字正下方中文、唸完才出整句中文＋〔下一句〕才亮；〔⏸〕〔🔁〕〔🐢〕）➜ 💡 我學到什麼 ➜ 📝 5 題（15 秒、計分同上、沒有 ✖2）➜ 綠底解說頁（正確答案＋短文的證據句）➜ 成績 | **資料 `_heroes_data.js`** ➜ `node _build_heroes.js` |
| 短文規則（build 會擋） | 每篇 50～80 個英文字、每句 5～8 個字、現在式為主；**每一句事實都要有打開原文核對過的出處**（`src[].op:1`＋網址＋原文引句；頁面右上角〔📚 出處〕）；查不到的不放；觀點句標 `view:1`；只寫正面、已證實的事，不寫私生活；不用真人照片（自己畫的 SVG `SCN`） | `_build_heroes.js` |
| 語音 | 跟網站一樣的聲音（Kokoro af_bella 0.85）；**每一個檔用 Whisper 聽寫，對了才留**；人名用 `say:` 寫唸法（人名不比對，請老師用耳朵聽） | `TTS_MODELS=/tmp/models python3 _voice.py` ➜ `audio/v/`＋`audio/v/aud.js`（`VAUD`）＋`evidence/voice.json` |
| 成績 | 共用登入（5 碼，`_score_game.js` 的 `SCGM`）；挑戰 ＝ `g年級gm_job-qz1～qz5`（遊戲格式、7 題）；人物測驗 ＝ `g年級gm_job-h-ohtani／momoe／tai／chen`（題目格式、5 題）；沒登入不送、成績頁有〔🔑 登入送成績〕 | `SCGM.send()` |
| ⚠ 主網站要配合 | 老師看板要認得新代號：在 AI-Agent-Open-Code `score/_bank.js`（＋看板職業成績表）登記；題庫清單已經輸出在 `evidence/quiz_bank.json`、`evidence/heroes_bank.json`。老師的任務／上鎖這兩個新東西還沒接 | — |
| 量測 | `NODE_PATH=$(npm root -g) node _verify_1217.js`（三種螢幕、擋網路、假伺服器收成績；截圖加 `shot 資料夾`）；舊的 `_verify.js` 的挑戰流程也改成 7 題 | — |
| 加一位人物 | `_heroes_data.js` 加一筆 ➜ `_voice.py` ➜ `_build_heroes.js` ➜ 量測；代號 `h-名字` 連前面 `job-` 不可以超過 16 個字 | — |

## 2026-10-17 單字卡（story.html）也記進老師的成績系統（使用者：「職業單字網站：全部連到老師的成績系統」，選擇題回答「字卡也要算」）

| 東西 | 規則 | 做法 |
|---|---|---|
| 登入 | 跟 jobdex.html 同一個（同一個網域，localStorage `score_…` 共用）；右上角〔🔑 登入 記 練習〕（5 碼）／〔✅ 40201 記 練習中　👋 登出〕；不登入也可以看，只是不記 | `_score_cards.js`（`story.html` 最下面載入，`score-url.js` 同一張成績表） |
| 👀 看字卡 | 點、捲動之間最多算 2 分鐘；3 分鐘沒動不算；5 分鐘或離開這一頁存一筆（代號 `g年級v_job`）➜ 加進練習時間 | `vAct`／`vSave` |
| 🎧 聽完字卡 | 一張卡 6 步都看完（走到第 6 步）＝ 聽完 1 張；**一站 6 張**（第 1～6 張 ＝ 第 1 站…共 6 站）都聽完 ＝ 送一筆（代號 `g年級l_job-s1～s6`）＝ 練習次數 ＋1、那一天算練了 1 天 | `story.html` 的 `draw()` 第 6 步呼叫 `SCJOB.heard(i, W.length)` |
| 老師的任務 | 老師看板〔📌 任務〕〔📅 一鍵設定〕的「💼 職業單字」那一組多了「📇 字卡 第 1～6 站」；有任務正在進行、沒開這一站 ＝ 那一張卡 🔒 | `SCJOB.lockOf(i)`（規則跟 AI-Agent-Open-Code `score/_calc.js` 的 tkLock 一樣，改那邊這裡也要改） |
| 量測 | `NODE_PATH=$(npm root -g) node _verify_cards.js`（假的成績系統：AI-Agent-Open-Code 的 `score/_gas_stub.js`，**絕對不送到真的成績表**）；`_verify.js` 開頭一律擋掉 Google、關掉成績紀錄 | — |

## 二、檔案（改內容先找對檔案）

| 檔案 | 是什麼 | 怎麼改 |
|---|---|---|
| `index.html` | 首頁（主題式） | **產生出來的**，改 `_build_home.js` 再 `node _build_home.js` |
| `story.html` | 36 張單字卡（每張 6 步）＋挑戰 1～4＋複習＋進階 | 資料在檔案裡的 `const W=[…]`、`SYL`、`TIP`、`AKA`、`SILENT`；**卡片順序由 `_build_mix.py` 決定**，不要手動排 |
| `games.html` | 10 種遊戲（只有 21 個學生職業，大人 13＋中學生 2 還沒進遊戲） | 資料在 `const DATA=` |
| `quiz.html` | 🧭 職業興趣探險（30 題，何倫六型，5 站＋圖鑑挑戰＋興趣羅盤＋職業圖鑑）＋📚 給老師看的證據 | 題目改 `_quiz_check.py` 的 `ITEMS` → `python3 _quiz_check.py`（抓 O*NET 原文核對 → `evidence/quiz.json`）→ `node _build_quiz.js` |
| `jobdex.html` | 📖 職業圖鑑（全部＋六型各一本＋還沒有分數）＋🎮 7 種複習遊戲＋Google 成績表登入 | **產生出來的**：改 `_jobdex_app.js`（程式）、`_jobdex.css`（樣式）、`_build_jobdex.js`（資料、頁面骨架）→ `node _build_jobdex.js`。資料全部從 `evidence/quiz.json`、story.html 讀，不手寫。卡包樣式／翻卡的話抄自參考頁，在 `_jobdex_ref.json`。成績表網址在 `score-url.js`（抄自 AI-Agent-Open-Code/score/url.js，那邊改了這裡也要改） |
| `rank-tw.html` | 2026 台灣中小學生前 10 名＋證據 | `node _build_rank.js` |
| `rank-mix.html` | 四榜綜合排序＋證據 | `python3 _build_mix.py`（會重排 story.html），再 `node _build_home.js` |
| `word-check.html` | 英文用字考證（字典、O*NET、Ngram、每句話的原文、音節、改正紀錄） | `python3 _build_check.py` |
| `evidence/*.json` | 所有查證的原始結果 | `_ngram.py`、`_ngram_us_gb.py`、`_dict_check.py`、`_onet_check.py`、`_audit.py` 重抓 |
| `notebooklm/` | 給 NotebookLM 的前 10 名英文單字 | 手寫 Markdown |

網址直接進入：`jobdex.html#memory／#mole／#lava／#dark／#beat／#detect／#magnet`（遊戲開始畫面：👀 觀看示範／▶ 開始遊戲；舊的 #ninja 回大廳）、`jobdex.html#dex`、`#dex-R`～`#dex-C`、`#dex-X`（圖鑑）；`story.html#c1～#c4`（挑戰）、`#w1～#w36`（第幾張卡）、`#rev`、`#adv0～#adv2`；`games.html#g1～#g10`；`quiz.html`、`quiz.html#ev`（證據）。每頁左上角都有 🏠 首頁（jobdex.html 例外：🏠 在下面固定的那一排，2026/10/9）。

## 三、指令

```
node _build_home.js && node _build_rank.js && python3 _build_check.py && node _build_quiz.js && node _build_jobdex.js   # 重建
python3 _quiz_check.py         # 測驗：30 題、32 個職業興趣分數（含 34 種工程師）、職稱資料庫、11 項說法重抓原文核對
python3 _audit.py              # 每一句英文說法對原文（新增卡片文字就在 C 清單加一條）
NODE_PATH=$(npm root -g) node _verify.js   # 量測，只印失敗項＋一行總結；必須 0 失敗（約 20 分鐘；會呼叫 _verify_jobdex.js）
NODE_PATH=$(npm root -g) node _verify_jobdex.js   # 只量 jobdex.html（約 8 分鐘）
python3 _syl_rule.py [--write]   # 音節照學生的規則算（--write 寫回 story.html）
TTS_MODELS=<模型資料夾> python3 _syl_audio.py   # 音節的聲音（audio/syl）：音節改了才要重做；模型 Kokoro v1.0＋Whisper small.en（sherpa-onnx），不放進 repo
```
量測涵蓋：手機／iPad 直／iPad 橫／1920 觸控螢幕不橫向捲動、按鈕 ≥ 48px、36 張卡每一步不超出、每個連結打開正確畫面、
卡片順序＝四榜綜合、`evidence/audit.json` 全部通過（含母音／不發音）、舊錯誤寫法不能再出現；測驗每個尺寸走完 30 題＋5 次挑戰、結果頁、圖鑑、三種音節動畫、8 秒保險（量測時用假的語音，唸完立刻結束）。

## 四、查證方法（已驗證可用）

| 要查什麼 | 用什麼 | 注意 |
|---|---|---|
| 字源 | Etymonline `https://www.etymonline.com/word/<字>` | `engineer` 單字頁會無限轉址 → 用 `/search?q=engineer`；原文逗號在引號內（`"teacher,"`） |
| 有沒有這個字、定義、口語標記 | Cambridge `dictionary.cambridge.org/dictionary/english/<字>`、Merriam-Webster | Cambridge 美式音標用「.」分音節（`_audit.py` 有擷取寫法） |
| 美國正式職稱 | O*NET `onetonline.org/link/summary/<代碼>`（列「實際使用的職稱」） | BLS 網站擋自動抓取，用 O*NET |
| 哪個說法最常用 | Google Books Ngram JSON API（`books.google.com/ngrams/json`，corpus `en`、`en-US`、`en-GB`） | 只代表書；一字多義（vet、cook、mechanic）不能直接比 |
| 調查名次 | 國語日報原始統計圖、OECD《Dream Jobs?》PDF Table 1.1、1111 人力銀行新聞、Remitly 原文 | 都已存在 `_build_mix.py` 的 `SRC` |

## 五、已決定的事

- 單字卡排序＝**四榜綜合**（規則寫在 rank-mix.html）。上 2 份榜單 8 個 → 上 1 份 26 個 → 國語日報中學生榜 2 個。
- hairstylist、computer engineer、professional athlete 保留；卡片最後一步有「也可以說」（hairdresser／software engineer／pro athlete）＋原因＋證據。
- 國語日報沒有公布百分比 → 網站不寫百分比。
- 2026/10/4 查證後改正 11 處（列在 word-check.html「查證後改正的地方」）。
- **職業興趣探險（quiz.html，2026/10/8 使用者同意）**：
  - 架構照 O*NET 迷你興趣量表（Mini-IP）：六型 × 5 題 = 30 題、六型輪流出；5 個表情作答（😍5～😖1）。每 6 題一關，中場有徽章。
  - 每一題 = 36 個職業之一的 O*NET 工作內容逐字原文改寫，且該職業 O*NET 興趣分數前 3 名有這一型。改寫後**不是正式量表**，頁面要說是探索活動、僅供參考（開場、結果頁、首頁各一次）。
  - 結果：六型全部顯示（六角形＋長條）；說「你**今天**最常按「喜歡」的是…」（喜歡加引號，2026/10/9），不說「你是…型」；最高型同分並列，只有一型時加第二高（第二高 ≥3 型同分就不加）；職業寫「可以去認識」。不問性別、名字，不存資料。
  - 第 27 題（DJ）原本「用 DJ 機器播放音樂」學生看不懂，2026/10/9 改成「選大家喜歡的歌，放給大家聽」（O*NET：Select and play music incorporating crowd preferences and mood.）。
  - 結果頁職業＝O*NET 興趣前 3 名有這一型；📋 事務型只列前 2 名。
  - O*NET 沒有直接資料的 7 個字：2026/10/9 起 esports player、entertainer、engineer 歸類（見下面「quiz 改版」）；YouTuber、content creator、influencer 列在「這些職業也可以認識」，**fortune teller 不列**。
  - 只測興趣，不測能力（四年級太累；能力不是短測驗測得出來）。
  - 根據：O*NET IP/Mini-IP/Emoji 報告、Tracey & Ward 1998、Tracey 2002（小孩興趣結構還在變）、教育部議題融入說明手冊（涯E4、E8、E9、性E3）、大考中心六型中文名稱。網址都在 `_quiz_check.py` 的 `CLAIMS`。
- **quiz 改版（2026/10/9 完成，照使用者同意的規劃做）**：
  - 頁面流程：開場（標題 → 研究根據 3 張卡 → 為什麼做這個測驗 → 六種興趣 → 三句話 → 開始）→ 🧭 指南針定位＋探險地圖 5 站 → 作答（卡片翻面解鎖職業、飛進右上角「📖 職業圖鑑 n / 26」，英文自動唸 3 次，唸完或最多 8 秒「下一題」才亮；回上一題不用再聽）→ 每站結束：🏅 站點點亮 → ⚡ 圖鑑挑戰 3 題（只練英文、不算分）→ 💭 想一想 → 結果：🧭 興趣羅盤（指針停在最高的型、六角形長出來）→ 推薦的型 → 其他方向 → 也可以認識 → 📖 我的職業圖鑑（6 欄；iPad 直放 3 欄、手機 2 欄；點卡看興趣成分＋👏🚂✂️ 三種音節動畫）。
  - 顏色：深藍 #1B2B4B、金色 #D9A520、白底＋六型固定色（R #D9692B、I #2C6FC9、A #9A4FC4、S #2E9358、E #CF3F55、C #14868A）。字級三級（--t1 標題、--t2 內文 iPad ≥22px、--t3 說明）。
  - 網頁不提教育部、教育局、其他測驗；教育部手冊和大考中心名稱的原文核對留在 `_quiz_check.py` 的 CLAIMS（page=False，不顯示）。
  - 第 6 題換 programmer；其他 13 題改字（見 `_quiz_check.py` ITEMS）。第 29 題 2026/10/9 使用者再決定：改回企業經理「選出新的工作夥伴，教他們怎麼做事」（O*NET：Perform personnel functions, such as selection, training, or evaluation.；企業型 100 最高分），律師只留第 11 題。
  - 歸類：esports player（27-2021.00，分數是全部運動員一起算）、entertainer（27-2011.00 演員的分數）、engineer（O*NET 34 種工程師的平均）。不歸類：content creator、YouTuber、influencer（列「也可以認識」），fortune teller（不列）。
- **2026/10/9 重新核對原始資料後，規劃裡寫錯、已更正的地方**（`_quiz_check.py` 現在自動核對職稱資料庫）：
  | 規劃原本寫 | 原始資料其實是 |
  |---|---|
  | influencer：職稱資料庫裡沒有 | 有「Influencer」，列在 41-9012.00 Models（模特兒）→ 意思不同，仍不歸類 |
  | content creator 在 15-1255.01 | 在 3 個職業：15-1255.01 電玩設計師、27-3043.00 作家、27-4032.00 影片剪輯師 → 仍不歸類 |
  | entertainer 也列在 27-2099.00 | 是列在 27-3011.00 廣播主持人／電台 DJ（A78 E56 S42）；和演員一樣前 3 名是 A、S、E → 歸類不變 |
  | 有分數的 29 種工程師（17-2021～） | 17-2000 大類有分數的是 **34 種**（17-2011～17-2199.11），前 3 名全部是 R、I、C |
  | 「美國勞動部替 900 多種工作做過**調查**」 | O*NET 興趣分數來源是 Machine Learning／Expert（career_interest_types.csv），不是問卷調查 → 網頁改成「替 900 多種工作打了六種興趣的分數」（有分數的職業 923 種，自動核對）。職業圖鑑和興趣成分加「🤔 分數怎麼來的？」三步驟（給四年級）：①研究興趣的大學教授和受過訓練的專家先替 269 種工作打分數 ②電腦讀每個工作的說明和「每天要做的事」，跟著專家的分數學打分數 ③電腦替 923 種工作都打好分數。出處：O*NET 報告 ML_OIPs（html＋pdf），原文在 CLAIMS 自動核對 |
  | 第 6 題說明「美國調查：…」 | 改成「美國勞動部的資料：…」 |
- **母音紅色、不發音灰色（2026/10/9）**：`_audit.py` 的 ALIGN 把每個字拆成「字母→Cambridge 美式音標」，音標接起來要和字典一模一樣；沒有聲音的字母＝灰，a e i o u y 有母音的聲音＝紅，其他黑。story.html 改用 `VOW`、`SILENT`（JSON）資料，不再用「y 不在開頭就是母音」的規則。改正 2 處：business 的灰色原本標在 s（應該是 i）、lawyer 的 y（/j/ 子音）。professional 的 i **維持紅色**（2026/10/9 使用者決定：ss 一起唸 /ʃ/、io 一起唸 /ə/）。記在 word-check.html「查證後改正的地方」和新的「母音和不發音」表。
- Etymonline 從雲端機器抓會被 Cloudflare 擋（"Just a moment..."）：`_audit.py` 這時沿用上一次核對成功的原文句子（標 kept，考證頁會註明條數），不會把擋住的頁面存進快取。

- **📖 職業圖鑑＋🎮 5 種複習遊戲（jobdex.html，2026/10/9 完成；同一天又改版，音節忍者拿掉、變 7 種，見下一條）**：
  - 圖鑑：全部 35（fortune teller 不放）；依 O*NET 最高分那一型分本（同分兩本都放，卡上標「同分」）：實用型 13、研究型 2、藝術型 6、社會型 6、企業型 4、事務型 3；還沒有分數 3（YouTuber、content creator、influencer）。卡片＝圖示、英文（母音紅／不發音灰）、中文、🔊、音節；點開＝興趣成分＋👏🚂✂️ 三種音節動畫（和 quiz 同一套）。
  - 遊戲框架照參考頁 AI-Agent-Open-Code/sentences/games.html：每題 15 秒、答對 100＋速度（剩幾秒÷總秒數×900）＋連對×20，再乘驚喜卡倍數；連對 3 題開驚喜卡（二～五選一 40/30/20/10%，只有好事；每個遊戲用參考頁 38 種卡包裡自己那幾種）；答錯 ➜ 整頁看清楚（唸 3 次、倒數 8 秒）➜ ⭐ 加分（再看 8 秒 ➜ 同一題用遊戲本來的玩法再玩一次，答對 500×2）；答錯的題目過 2～3 題再出；結束 ➜ 答錯整理 ➜ 成績；語速 0.5～1.0；下面一排 ⬅ 回遊戲大廳｜🗣 語速｜🏠 首頁。參考頁的「✂️ 刪掉錯的選項」卡不放（沒有選項），改「💡 送你提示」。
  - 使用者 2026/10/9 決定：**每場 1 分 30 秒**；答錯頁、驚喜卡、加分視窗、加分題的時間不算；磁鐵、黑夜、忍者、火山答對的算式在旁邊飄出來（不停下來），神探照參考頁跳加分視窗；開始前 3、2、1 倒數（不算時間）；**不能全部是四選一**，母音救援隊（拼字）刪掉。
  - 5 種：🧲 興趣磁鐵（甩卡片進六角形的磁鐵；固定用全部 32 個有分數的；每張卡從 10 秒越掉越快、最少 5 秒；最後 15 秒磁暴 ×2）、🔦 黑夜搜查（手指當手電筒找英文；長得像的字當干擾；連對越多光越大）、🥷 音節忍者（一刀切在音節中間；1 個音節按「不用切」；切完一拍一鼓）、🕵️ 職業神探（線索 0／4／8 秒亮：① 題目的興趣類型 ② 題目的工作句子 ③ 中文名第一個字；拖放大鏡抓人；只出 quiz 30 題裡的 26 個職業；沒有「還沒有分數」那本）、🌋 火山大逃亡（聽英文跳上對的石頭；岩漿＝這一題的時間；圖示一樣的字不同時出現）。
  - 成績：接參考頁同一張 Google 成績表（score-url.js），三、四年級共用（年級看 5 碼），題組代號 `g年級gm_job-遊戲`（成績表類別＝🎮 遊戲、名稱「職業單字・遊戲名」）；成績畫面照參考頁遊戲版三幕。登入改版：① 打班級 ➜ ② 打座號 ➜ ③ 按 ✅，正在做的那一步會亮；**班級打錯（第 3 個數字打完就檢查）立刻清空**並列出正確班級；座號打錯只清座號。**每一班座號 1～30**（2026/10/9 使用者決定，`_jobdex_app.js` 的 SCMAX；Google 成績表伺服器 Code.gs 目前還收 1～40，要在 AI-Agent-Open-Code 那邊一起改）。量測時用假的伺服器，絕對不送到真的成績表。
  - 入口：首頁「職業興趣探險」下面、quiz 結果頁最後。

- **2026/10/9 jobdex 變簡單＋音節（使用者同意的規劃，「其他照您的建議」）**：
  - 30 句工作內容換了 8 句（quiz 和職業神探同一份，`_quiz_check.py` ITEMS，全部 O*NET 原文核對通過）：3 畫家「用筆、水彩或炭筆畫畫」（拿掉電腦，免得和設計師搞混）、10 護理師「在學校或醫院幫人急救、打預防針」（原本的「擦藥、包紮」原文沒有）、12 空服員「示範怎麼用安全帶、救生衣和氧氣面罩」（原本「檢查急救箱和滅火器」學生抗議不像）、15 歌手加原文「Sing as a soloist…」（原本原文沒有「唱歌」）、18 警察「巡邏的時候，注意並記下奇怪的人和事」、20 機械工程師「研究、設計新的機器」（原本和汽車技師太像）、26 心理師「用測驗了解一個人的興趣和個性」（原本和諮商師幾乎一樣）、30 髮型師「記下每位客人做過哪些美髮服務」（原本「排預約」不像髮型師）。題目的型、職業、平衡都沒變。
  - 職業神探：拿掉「興趣類型」線索（和圖鑑、磁鐵說的最高型會不一樣）；線索只剩 ① 他的工作 ② 中文第一個字（6 秒後）；容易搞混的職業不和答案同一題（`_build_jobdex.js` 的 CONF：醫生／護理師／獸醫、心理師／諮商師、程式設計師／遊戲試玩員、汽車技師／機械工程師、畫家／設計師、企業經理／廚師、警察／律師）。
  - ~~音節切法照網站原本的 SYL~~（**誤會**：使用者說「照我的切分方式」是指學生的 me·cha·nic，見下一條，已改）。mechanic：Cambridge /məˈkæn.ɪk/、Merriam-Webster 斷行點 me·chan·ic → me｜chan｜ic；M-W 發音欄同一頁有 mi-ˈka-nik 和 mi-ˈkan-ik 兩種；參考網站 AI-Agent-Open-Code 的規則（一個子音跟後面走）會切 me｜cha｜nic。36 個字約 23 個字字典和參考網站切法不同，**拍數全部一樣**。
  - 「為什麼這樣切」：`_syl_why.js` 用學生聽得懂的一句話說每一刀（字尾 er 自己一拍、兩個子音從中間切、ch 兩個字母一個聲音…），圖鑑 ℹ️ 說明和 quiz 圖鑑都顯示。
  - 音節動畫（`_syl_anim.js`，jobdex、quiz 共用）：① 紅色母音一個一個亮、頭上 ①②③ ➜「N 個母音的聲音＝N 拍」② 一刀一刀切，每一刀說原因 ③ 一節一節唸（那一節放大變亮，唸那一節的聲音）④ 唸整個字。👏🚂✂️ 三種走同一套；火車沒有輪子。
  - 一節一節的聲音：`_syl_audio.py` 照 Cambridge 音標切成網站的音節，用參考網站同一套離線語音（Kokoro v1.0 美式女聲 af_bella，`_tts/` 抄自 AI-Agent-Open-Code/tools）照音標唸；整個字做好當場用 Whisper 聽一次，聽錯換語速重做，36 個字全部聽對。檔案在 `audio/syl/`。
  - 🎮 遊戲：**音節忍者拿掉**（切的位置字典之間不一樣，遊戲只算一種對；以後可以改成「只數拍數」再放回來）。新增 🃏 記憶翻牌（圖示＋中文配英文，6→8→10 對，翻錯不算錯，每一對 15 秒）、🔨 打地鼠（敲舉著對的英文的地鼠，敲錯算錯）、🥁 拍數節奏（聽字拍鼓，拍數＝母音的聲音數，只數不切）。共 7 種：memory、mole、lava、dark、beat、detect、magnet。成績表題組代號照舊 `g年級gm_job-遊戲id`。
  - 每個遊戲開始前：👀 觀看示範（手指照玩法自己答對 2 題，不計時、不算分、不送成績，玩完回開始畫面）／▶ 開始遊戲；**不用再選一本**，一律用全部的字。
  - 畫面變簡單：大廳＝標題＋🎮 遊戲／📖 圖鑑兩個大按鈕；遊戲卡只有大圖示＋名字＋一句話；下面一排固定：⬅ 返回｜🐢 慢／🐇 正常｜🏠 首頁（大廳的 ⬅ 隱藏但位置保留）；O*NET 說明收進「📚 給老師看」。
  - 圖鑑字卡：**點英文＝只唸**（那張卡邊框變金色、英文放大變亮）；「ℹ️ 說明」才打開音節＋興趣成分；「▶ 從第一張自動播放」每個字唸 3 次、自動換下一張、再按一次停止。

- **2026/10/9 晚上再改（使用者要求）**：
  - **音節＝學生的切法，和 AI-Agent-Open-Code 同一條規則**：兩個母音中間只有 1 個子音的聲音（ch、ll、mm、ng、ss、tt… 兩個字母一個聲音算 1 個）➜ 跟後面走；2 個以上 ➜ 照 Cambridge 美式音標的切點；ar／er／or 的 r、aw／ay 的 w／y 跟著前面的母音；不出聲的字母跟著前面。`_syl_rule.py` 照這條規則從 evidence/audit.json 算出來，`python3 _syl_rule.py --write` 寫回 story.html 的 SYL（量測會比對）。改了 21 個字：me·cha·nic、me·cha·ni·cal、tea·cher、ba·ker、pain·ter、si·nger、tes·ter、te·ller、ma·na·ger、in·flu·en·cer、en·ter·tai·ner、de·sig·ner、psy·cho·lo·gist、hair·sty·list、fire·figh·ter、pro·gra·mmer、pro·fe·ssio·nal、o·ffi·cer、a·tten·dant、e·state、ve·ter·i·nar·i·an（使用者看過整張表才同意）。拍數全部不變。「為什麼這樣切」（`_syl_why.js`）和一節一節的錄音（audio/syl）都照新切法重做。
  - **英文不合字**：Andika 字型會把 fi、ffi 合成一個字，firefighter、officer 的紅色 i 變黑。全站加 `font-variant-ligatures:none`（每一頁的 `<style>` 第一行）。
  - 🔇 **2026/12/17 使用者：音效全部刪除**（字卡、音節動畫、所有題目、所有遊戲；jobdex 和 quiz 的 `tone()` 變空殼、〔🔔 音效〕按鈕拿掉；英文發音照常。要加回來只改 `tone()`）。下面這一條是舊的：
  - 🔔 **音效開關**：jobdex 下面那一排，金色、顯眼；只關叮咚聲，英文發音照常；記在這台平板。
  - 🥁 **拍數節奏**：只聽單字的聲音（看不到字、圖示、中文），拍出幾個音節；答對才出現那個字（母音紅、不發音灰）＋一節一節亮。
  - **驚喜卡加的時間：一場加起來最多 20 秒**（多給時間、時間膠囊、大沙漏、冷凍都算；大沙漏 40 ➜ 20 秒；用完就不再出現加時間的卡）。
  - 🔒 **老師的任務**（2026/10/9 使用者改：不用「任務表」試算表了，`task-url.js` 刪掉）：老師在 AI-Agent-Open-Code 的老師看板〔📌 任務〕派（哪幾班、哪些遊戲、從幾點到幾點）。網站登入以後問成績表伺服器 `a=tasks&id=5碼`（打開時、之後每 2 分鐘），時間用伺服器的；讀不到照這台平板上一次拿到的，從來沒拿到 ＝ 全部開放。鎖的規則 `tkLock` 抄自 AI-Agent-Open-Code/score/_calc.js（那邊改了這裡也要改）：這一班沒有正在進行的任務 ＝ 全部開放；有 ＝ 只開任務裡的（其他「🔒 老師現在指定別的」）；任務裡的還沒到 ＝ 🔒 幾點開放、過了 ＝ 🔒 已經截止。題組代號 `g年級gm_job-遊戲`。鎖住的遊戲：大廳灰色＋🔒 原因，開始畫面不能按「開始遊戲」（觀看示範可以）。老師看板的錯題分析題庫由 AI-Agent-Open-Code 的 `node score/_jobs_bank.js` 打開這裡的 jobdex.html 讀出來（遊戲的 deck 改了要去那邊重跑）。
  - 新對話開場白：`新對話開場白.md`（用選擇題問、一次做完、有兩種意思先問）。

## 六、還沒做／等使用者決定

- ✅ **課後班 400**（2026/10/9）：`SCCLS[4]` 加了 '400'、登入錯誤訊息寫「400（課後班）」；只有四年級、最多 30 號、不放進班際比較。**AI-Agent-Open-Code 的 Code.gs 要老師重新部署（score/update.html）以後才收 400**。
- **AI-Agent-Open-Code 網站的登入也要照 jobdex 的新登入改**（使用者 2026/10/9 要求：所有題目和遊戲的登入介面秒懂、班級打錯立刻清空）。這個對話沒有那個 repo 的寫入權限，還沒做。

- 我建議的「📚 上課順序」（6 單元，學生最愛的先教、句型 I want to be a/an ___.）**使用者還沒同意**，不要自己做。
- 大人 13＋中學生 2 個字還沒進 10 種遊戲。
- 音節忍者以後可以改成「只數拍數」再放回來（使用者 2026/10/9）。
- 發音用裝置內建語音（en-US），沒有逐字檢查。
