# 來源與素材署名

本作程式：MIT，Copyright (c) 2026 Emberline: Last Haven contributors。

| 來源 | 使用內容 | 授權與署名 |
|---|---|---|
| 灰燼護航／ashes-convoy，mars-tw | `src/origins/convoy.js` 的原封不動規則片段、latch config、`vendor/ashes/` 規則與測試 | MIT，Copyright (c) 2026 mars-tw；保留 `vendor/ashes/LICENSE` |
| 暴風啟示錄，mars-tw | 三落點誘餌 `src/origins/baitLayout.ts`、來源規則與測試快照 | MIT，Copyright (c) 2026 mars-tw；保留 `vendor/storm/LICENSE` |
| 夜行列車：守夜協定 contributors | `vendor/train/src/game/` 引擎、觀察／判讀、原測試與任務表 | MIT，Copyright (c) 2026 Night Train Watch Protocol contributors；保留 `vendor/train/LICENSE` |
| 灰燼護航專案生成圖像 | `public/art/` 的公路、雪地、車輛、熹與 runner／shambler walk／attack／hurt／death | 專案原始 MIT 授權範圍，署名 mars-tw。完整原來源說明保存在 `vendor/ashes/CREDITS.md`；早期圖像精確生成模型未保存，不補造 slug |
| 夜行列車：守夜協定 contributors | `public/art/train/carriages/sleep.webp`、`a07-clips/listen.webp`、`startle.webp` | **CC BY 4.0**（https://creativecommons.org/licenses/by/4.0/），署名「夜行列車：守夜協定 contributors」。授權聲明保存在 `vendor/train/SOURCE_README.md`；整合時僅在 Canvas 依共用版面呈現與疊加色調，沒有改寫原檔 |
| Kenney Vleugels／Kenney，Top-Down Tanks／Remastered | `public/art/env/kenney_road_debris.png`，作據點障礙物 | CC0 1.0，https://kenney.nl/assets/top-down-tanks-remastered；灰燼既有裁切、縮放與 atlas 衍生，未改原始檔 |

0.21.2 起，遊戲裡已經沒有用到的舊圖（第一到第四輪被取代的版本、上表的 Kenney 障礙物與夜行列車車廂圖）不再放在目錄裡，檔案留在 Git 歷史。各輪清單和署名照舊保留。

既有 `oga_` 檔名在灰燼 R71 已改用專案生成圖像，不能把目前內容誤標成 OpenGameArt 原圖。A-07 為既有真幀圖集，manifest 的 `sourceModelIdentifier` 是 null；沒有新聲稱 gpt-image-2。北方燈塔的 SVG 圖示和 Web Audio 合成音效，2.1.2（7）起已經全部移除。字型使用裝置已安裝的 Microsoft JhengHei／PingFang TC／DFKai-SB／BiauKai／系統 monospace，不散布字型檔。

沿用的灰燼 R79 氣氛圖原來源已記錄 `gpt-image-2`；原 manifest 保存在 `vendor/ashes/start-art-manifest.json`。上述原圖與 CC BY 素材保留原檔與署名，R1 不覆寫既有來源。實際複製檔案、SHA-256 與本機來源 HEAD 見 `docs/evidence/source-manifest.json`；完整素材清單見 `docs/store/asset-manifest.json`。

## R1 專屬新美術（2026-10-16）

12 項原創生成美術：燈塔撤離封面、廢墟公路、中繼站、夜間撤離車廂、熹三視圖、A-07 四姿態、誘餌擴音機、鏽紅金屬面板、四裝備圖示 atlas、燼途 Logo、App 圖示提案、俯視救援車與拖車 sheet。署名「Emberline: Last Haven contributors / OpenAI image_gen」，以本專案 MIT 範圍散布；未使用第三方生成圖像或借用開源研究的圖像。實際工具為 `image_gen__imagegen`，工具回傳沒有模型 slug；雖要求 `gpt-image-2`，不能確認實際 slug，因此記為 null，沒有補造模型證明。

原始生成檔、opaque 檢視母版、alpha mask、清除不可見 RGB 的 RGBA 與 runtime 導出 hash 見 `docs/art/ASSET_MANIFEST.json`；全提示詞見 `docs/art/PROMPTS.json`。透明圖保留工具真 alpha，背景採 WebP，角色／道具／Logo 為 RGBA PNG。App 1024 提案放 docs，不隨遊戲快取。R1 新圖不宣稱完成攀車專用攻擊 atlas，沿用敵人與砲手的既有真幀。

開發工具：Vite（MIT）、TypeScript（Apache-2.0）、Vitest（MIT）、Playwright（Apache-2.0），精確版本由 package-lock.json 鎖定，不隨遊戲 runtime 下載。來源公開遠端未在本輪連線核對，不杜撰專案 URL；本地來源與 commit 足以定位本輪快照。

## R2 專屬新美術（2026-10-16）

12 項新生成資產：冷灰海岸出發場景、連續三段公路、海岸中繼站、冷窗夜車、熹三視圖／肖像／四幀砲手 atlas、踉蹌者 16 幀 atlas、疾行者 16 幀 atlas、八件殘骸／誘餌道具 atlas、四裝備圖示 atlas、焦邊行車紙面、燼途燈塔 Logo、App 圖示提案。衍生 35 個 runtime 檔。熹固定棕短髮、鏽橙外套與琥珀圍巾；A-07 與救援車沿用 R1，身份分開。

署名「Emberline: Last Haven contributors / OpenAI image_gen」，以本專案 MIT 範圍散布。實際工具 **image_gen__imagegen**；工具沒有提供 model slug，actualModelSlug=null，無法確認為特定 API 型號。未讀取或寫入 API key，未借用其他遊戲新素材。

提示詞與共同前綴見 `docs/art/PROMPTS.json` 的 round2 以及 `PROMPTS_R2.json`；原圖／opaque 檢視版／mask／RGBA／校色母版／runtime 雜湊見 `ASSET_MANIFEST_R2.json`。保留原生 alpha，清除不可見 RGB，切格時移除鄰格零散碎片；敵人只做保留 hue 的曝光／飽和校準，不改肢體幾何。公路循環以 144px 首尾疊合處理，背景導出 WebP；角色與道具為真正 RGBA PNG。1024px App 提案在 docs，不隨遊戲快取。所有 R1 與更早素材及其授權保留。

# R3 美術更新（2026-10-16）

本輪 10 項新生成資產由本專案使用 OpenAI `image_gen__imagegen` 製作：熹身份／砲手 atlas、安四姿態外套識別修訂、兩種敵人各 16 格 atlas、站場戰後差分、救援車、薄焦邊紙紋、資源圖示、標題字標、App 圖示提案。衍生檔與母版見 `docs/art/ASSET_MANIFEST_R3.json`，提示詞見 `PROMPTS_R3.json`。

要求模型為 gpt-image-2；工具未提供實際 slug，因此 `actualModelSlug=null`。生成原圖、原生 alpha、opaque 檢視版、遮罩、RGBA 與導出雜湊均保留。背景 WebP；角色與圖示為真 RGBA PNG。新圖依本專案 MIT 範圍散布；原有 R1／R2 及第三方來源署名與授權完整保留。未使用第三方新圖或複製研究網站素材。

## R4 美術更新（2026-10-18）

9 項新生成資產：依 R3 正臉定版的熹正／側／背／表情及車頂四幀設定表、同身份夜車四姿態、守點全身四射擊幀、攀車者四幀、同一中繼站待命差分、焦邊紙紋、四個資源圖示、燈塔字標、App 圖示提案。另將 R3 兩敵種八張真幀圖集作曝光、冷灰補色與1px外輪廓後製；此八檔不重算新生成素材。共26個 runtime 檔。

署名「Emberline: Last Haven contributors / OpenAI image_gen」，以本專案 MIT 範圍散布。實際工具 **image_gen__imagegen**；要求 gpt-image-2，但工具未回傳實際模型 slug，故 `actualModelSlug=null`。沒有使用 CLI/API 備援、金鑰或其他遊戲的新素材。

共同前綴、完整提示詞與參考角色見 `docs/art/PROMPTS_R4.json` 及 `PROMPTS.json` round4；原圖、alpha／opaque／mask／RGBA、切格與曝光方法、runtime尺寸格式及SHA-256見 `ASSET_MANIFEST_R4.json`。設定表另存 `docs/art/character-sheets/`。保留原生 alpha；清理鄰格碎片、不可見RGB及邊緣；背景與紙紋WebP，人物／圖示RGBA PNG。App 1024提案在docs，192／512接入本機網頁manifest。所有舊圖與第三方MIT／CC BY 4.0／CC0署名維持完整。

## R5 送審前深度優化（2026-10-18）

9項新生成資產：帶凹陷頂板與斜燈的直幅／橫幅兩張夜車背景、同站橫幅中繼站、成人熹身份／正側背／肖像及四夜車姿態表、四件中繼站物件、焦邊任務紙、四資源圖示、燈塔標題Logo、App圖示提案。另有保留真姿勢的R4敵人冷灰邊光／曝光導出、原砲手／射擊幀與R2出發背景重編碼；衍生不算新生成數量。

實際工具 image_gen__imagegen，工具未公開實際模型slug，actualModelSlug=null。署名「Emberline: Last Haven contributors / OpenAI image_gen」，以本專案MIT範圍散布。原圖、原生alpha、opaque檢視母版、mask、清除不可見RGB的RGBA及runtime雜湊見 docs/art/ASSET_MANIFEST_R5.json；共同前綴與完整提示詞見 PROMPTS_R5.json、PROMPTS.json round5。背景WebP，透明角色RGBA PNG，App小圖採256色RGB量化再RGBA封裝（alpha全255），1024提案留原色。所有舊素材與MIT／CC BY 4.0／CC0授權保留。

## 新內容第一輪（2026-10-18）

整備桌插圖 1 張，實際工具 `image_gen__imagegen`，未公開模型 slug（`actualModelSlug=null`）。署名 Emberline: Last Haven contributors / OpenAI image_gen，以本專案 MIT 範圍散布。原圖 `docs/art/masters/content-r1/relay-table.png`，執行圖 `public/art/content-r1/relay-table.webp`；原始提示詞、R5 共用風格前綴與尺寸／SHA-256 見 `docs/art/PROMPTS_CONTENT_R1.json`、`docs/art/ASSET_MANIFEST_CONTENT_R1.json`。只作 Lanczos 縮圖與 WebP 編碼。所有既有授權與署名保留。
# 新內容第二輪（0.8.0）

冷庫與燈塔補給站場景由 `image_gen__imagegen` 生成，沿用既有墨線水粉提示詞前綴；工具未回傳模型 slug。PNG 原圖與 WebP 執行素材的尺寸、雜湊及完整提示詞保留於 `docs/art/ASSET_MANIFEST_CONTENT_R2.json`、`docs/art/PROMPTS_CONTENT_R2.json`。作為本專案美術隨 MIT 專案提供，不改動既有來源署名與授權。

# 新內容第三輪（0.9.0）

席安輪班肖像：本專案原創生成美術，工具 `image_gen__imagegen`，未回傳模型 slug，MIT。原圖與縮圖雜湊、尺寸及完整提示詞見 `docs/art/ASSET_MANIFEST_CONTENT_R3.json` 與 `PROMPTS_CONTENT_R3.json`。熹、安及整備桌沿用既有署名。動態側別線與疲勞格為遊戲資訊，沒有計為生成美術。

## 新內容第五輪（0.11.0）

救援包與工具箱實物插圖：工具 `image_gen__imagegen` 實際生成一張雙物件圖集，裁切為兩個執行圖示，未回傳模型 slug，MIT。完整提示詞、原圖與 lossless WebP 雜湊見 `docs/art/PROMPTS_CONTENT_R5.json`、`ASSET_MANIFEST_CONTENT_R5.json`。參考 Wesnoth 官方繪畫教學的色盤與材質方法，未複製其圖像。其餘素材與署名保留。

## 新內容第六輪（0.11.1）

熹護窗擋擊插圖：OpenAI image_gen__imagegen，依本作既有角色與墨線水粉前綴生成一張，保留alpha並轉lossless WebP。模型slug未公開。原圖、提示詞、雜湊見docs/art/ASSET_MANIFEST_CONTENT_R6.json。專案貢獻者以MIT授權整合；資訊頭標、進度與訊號小圖為程式繪製介面，未冒充生成美術。

Content R7: An ink-and-gouache crew portrait generated with OpenAI image_gen__imagegen (two calls, one integrated portrait). Actual model slug not exposed. Source, full prompts and hashes: docs/art/ASSET_MANIFEST_CONTENT_R7.json and PROMPT_CONTENT_R7_FULL.txt. Project-owned generated artwork under MIT.

Content R9: one unified three-person portrait atlas and one Xi roof-bracing cutout, created with image_gen__imagegen (four calls including two retained tonal-correction drafts; four integrated WebP images). Actual model slug was not exposed. MIT project artwork. Sources, full prompts, actual HSV measurements and hashes: docs/art/ASSET_MANIFEST_CONTENT_R9.json, ART_GATES_CONTENT_R9.json and PROMPT_CONTENT_R9_FULL.txt. Window bracing and enemy motion continue to use the credited earlier atlases; two bracing stills are not claimed as a newly generated animation.

## Content R10

Railway hand-cranked radio illustration: generated with OpenAI image_gen__imagegen, 2026-10-20. One original PNG converted to WebP. Actual model slug not exposed by the tool. Prompt and hashes: docs/art/ASSET_MANIFEST_CONTENT_R10.json. MIT project asset.


Content R14: rescue-team duo illustration, Lao Xi duty cutout and An rest/roof-guard two-pose atlas generated with image_gen__imagegen (three calls, three original PNGs, three lossless WebP runtime images). Actual model slug not exposed. Transparent alpha preserved; only uniform downscale and format conversion. MIT project artwork. Prompts and hashes: docs/art/PROMPTS_CONTENT_R14.json and ASSET_MANIFEST_CONTENT_R14.json. These are still illustrations, not a new frame animation.

Content R16: Lin Shu repairing and A He watching the window, one transparent atlas generated with image_gen__imagegen (one call). One lossless WebP atlas and one paired 64px portrait crop derived from the same source. Generated alpha retained with faint fringe cleanup and uniform downscale. Actual model slug not exposed; requested gpt-image-2 remains unverified. MIT project artwork. Source, prompt and hashes: docs/art/ASSET_MANIFEST_CONTENT_R16.json and PROMPT_CONTENT_R16.txt. Still role illustrations, not frame animation.

## R19 圖示與開場主視覺（2026-11-02）

新圖示「亮著頭燈的裝甲卡車駛出灰燼」由 OpenAI `gpt-image-2-2026-04-21`（API，1024×1024，quality high）生成，同批三張選用 `ac_a_1`。原圖保存在 `docs/art/masters/r19/ac_a_1.png`（SHA-256 `b091dd3ace3d594fa3e7b1cc90b50a85848b618ec4edd19c7cb5ec4409a2cd4b`），完整提示詞與每個衍生檔的雜湊見 `docs/art/ASSET_MANIFEST_R19.json`。

網頁版所有圖示都由這一張縮出：`public/icons/` 的 icon-192／icon-512／maskable-512／apple-touch-icon／favicon-32、`public/favicon.ico`，以及開場主視覺 `public/art/r19/keyart.webp`。只做 Lanczos 縮圖與格式轉換；maskable 版把原圖縮到安全區內，四邊以原圖邊緣色淡出，沒有重繪。舊的 R5 app-192／app-512 與手繪燈塔向量圖示不再被頁面或 manifest 使用，R5 檔案留在 `public/art/r5/` 作為歷史紀錄，不再進離線快取。

署名「Emberline: Last Haven contributors / OpenAI gpt-image-2」，以本專案 MIT 範圍散布。原生 App 殼（`game-store-publisher/native-kit/apps/ashes-convoy`）的圖示另行處理，本輪未改動。

## R21 乘客、冰河、漲潮與結局（2026-12-22）

30 位乘客的立繪與路邊立姿、冰河與海岸公路、漲潮水面、夜車車廂變化、卡車剖面與四張結局圖。後製由 `scripts/art-r21.py` 完成：裁切、去背、縮放、接縫淡化和暗部提亮。人物都是虛構的。隨本專案 MIT 範圍散布。

## R22 裂冰與大浪（2026-12-23）

冰面裂紋、冰洞、大浪、浪花和退潮白沫。後製由 `scripts/art-r22.py` 完成：去底、裁切、旋轉、縮放，裂紋沿著原圖的裂縫一格一格往外長，浪沿著水流方向推成連續格。隨本專案 MIT 範圍散布。

## 2.1.2（7）光影、敵人、介面、車廂與聲音（2026-12-24）

檔案在 `public/art/r24/` 和 `public/audio/`。

| 檔案 | 來源 | 授權 | 怎麼做的 |
|---|---|---|---|
| `runner*`、`shambler*` | 本專案 R3 的敵人圖集母檔（OpenAI image_gen，見上面 R3） | 本專案 MIT | `scripts/art/foe_sheet.py`：切格、縮放、調色、加邊緣光、標眼睛位置 |
| `climber`、`beast-face` | 本專案 R4 的攀車者圖集母檔（OpenAI image_gen，見上面 R4） | 本專案 MIT | 同上 |
| `beast`、`beast-claw`、`xi-guard`、`xi-watch` | 本專案 R5 的夜車背景與熹姿態表母檔（OpenAI image_gen，見上面 R5） | 本專案 MIT | 同上 |
| `plate*`、`turn-*`、`pause`、`disc-hot`、`panel` | 本專案 R2 路牌與 R3 救援車母檔（OpenAI image_gen，見上面 R2、R3） | 本專案 MIT | `scripts/art/ui_kit.py`：裁切、拼接、調色 |
| `flame`、`smoke`、`burst`、`air` | Blender Mantaflow 模擬與 Cycles 算圖 | 自製，本專案 MIT | `scripts/art/fx.py` |
| `glow` | Python 算的柔光貼圖 | 自製，本專案 MIT | 只用在燈光的柔邊 |
| `train*`、`lamp-*`、`frost-*`、`glass*`、`view-*` | 本專案既有插圖 | 本專案 MIT | `scripts/art/carriage.py`：裁切、去燈、分層 |
| Music | Commercial edition only | No recordings included in this source distribution | |
| `audio/` 的打擊與機件聲 | Kenney Impact Sounds 1.0 | CC0 1.0，<https://kenney.nl/assets/impact-sounds> | `scripts/audio-build.py` |
| `audio/` 的引擎、風、浪、火、怪聲 | BigSoundBank（Joseph SARDIN）實錄，編號見 `docs/audio/實錄清單.json` | CC0 1.0，<https://bigsoundbank.com/> | `scripts/audio-build.py` |

本版僅提供 CC0 音效。舊的攀車紅圈、路程條、誘餌虛線和敵人腳下的圈，這一版全部拿掉。

## 手機 App 使用的元件

原生殼使用 Capacitor 8.5.2（MIT，Copyright (c) 2017-present Drifty Co.）、@capacitor/app 8.1.2 與 @capacitor/preferences 8.0.1（MIT，Copyright 2020-present Ionic），以及 @capacitor-community/admob 8.3.2（MIT，Copyright (c) 2021 Capacitor Community）。MIT 條款全文同隨附的 LICENSE.txt。獎勵廣告由 Google Mobile Ads SDK 播放，依 Google 的服務條款使用。網頁版不含這些元件。

## 2.3.0 夜車與沿線車站

| 遊戲內插畫 | 來源及用途 |
|---|---|
| `art/u7/dawn.webp`、`fleet.webp` | 以本作車廂的色彩和材質為參考，用 OpenAI 圖像工具生成開場海報、柴油機車和三階改裝外觀。 |
| `art/u7/cars.webp`、`sites.webp`、`rack.webp` | 同系列生成的醫護車、餐車、駕駛室、三地月台及夜車設備。分層顯示，設備燈光跟隨警報。 |
| `art/u7/flung.webp` | 依本作攀車者造型生成八格翻摔姿勢，和原本的倒地分開播放。 |

這六張圖經 FFmpeg 編碼為 WebP，隨本專案依 MIT 條款提供。

## 2.3.0（10）末班車

- `art/u10/roads/` 的市區、山路、隧道、雪路和海邊，以及 `boarding.webp` 的貨車換乘場景，使用 OpenAI 圖像工具生成，經 FFmpeg 轉為 WebP。
- `art/u10/shards.webp` 是同系列生成的八格投石與碎裂圖。四種公路敵人沿用本作的逐格追逐、撲擊和翻摔動作。
