# AI 產業鏈全景：工作進度紀錄

## ✅ 專案完成（2026-10-20）

所有內容、3D 場景、頁面模板、整合與 QA 都已完成。完整驗證結果、已知限制與部署方式見 **`docs/QA-REPORT.md`**。

| 檢查 | 結果 |
|---|---|
| `astro check` | 0 錯誤 |
| `validate-data` | 1,656 個檔案，0 錯誤 |
| 建置 | 861 頁，Pagefind 索引 857 頁 |
| 連結檢查 | 32,279 條連結，0 失效 |
| 路由冒煙測試 | 1,723 項通過 |
| 無障礙（axe） | 68/68 |
| 3D 場景測試 | 184/184 |
| 大小預算 | 全部在預算內 |
| GitHub Pages（base path） | 驗證通過 |

- 整合 run：`wf_6f186578-e36`，5 個步驟全數成功。
- 截圖總覽：`artifacts/screens/index.html`。
- 部署前一定要設定 `SITE_URL`（必要時也設定 `BASE_PATH`）。
- **已上線（2026-10-20）**：https://skywitness.github.io/ai-chain/
  - GitHub repo：https://github.com/skywitness/ai-chain（公開，分支 `main`）。
  - push 到 `main` 時，`.github/workflows/deploy.yml` 會以 `BASE_PATH=/ai-chain/` 自動建置並部署。
  - 第一次部署 run 39434199569 成功。線上檢查結果：首頁 3D 場景正常、console 沒有錯誤、中文搜尋「台積電」的第 2 筆就是公司頁。
- **之後的更新**請依 **`docs/UPDATING.md`**。根目錄的 `CLAUDE.md` 會讓新的 session 自動讀到這份指南。
  - 參數產生器：`scripts/plan/make-update-args.mjs`。
  - `content-wf.js` 新增了 `financials-update` 與 `refresh` 兩種類型，以及 `asOf`（資料基準日）參數。

## 「AI 伺服器供應鏈」專題、行事曆、內容更新與合併（2027-01-01 上線）

使用者要求「做1/2/3」「請整合頁面內容減少重複的部分」（更新停在 10 月的內容、行事曆、AI 伺服器專題、減少重複）。

- **`/servers/`（5 頁）**：18 種機櫃、10 家公司的晶片藍圖、13 種零件與 107 家供應商、正在換的六件事、未來發展（71 項時程、21 份預測）。台灣廠商月營收由 `src/content/financials/` 計算，更新財報後會自動跟著變。
- **`/calendar/`**：自動收集各專題時程與趨勢里程碑，其餘在 `src/data/calendar/`；首頁有「接下來看什麼」。
- **合併 20 篇**：17 篇趨勢與 3 篇學習文章併入主頁，對照表在 `src/data/merged.json`，舊網址會轉址。現在是 23 篇趨勢、41 篇學習文章。「每個主題只有一個主頁」的規則在 `docs/CONTENT-GUIDE.md` §7，合併步驟在 `docs/UPDATING.md` §2.16。
- **更新**：14 個環節、23 篇趨勢、26 篇學習文章、29 家公司與記憶體專題。共查核 2,201 個說法，修正 350 處。
- **資料的限制**：美國《出口管制現代化法》截至 2027-01-01 沒有查到正式生效的公告，頁面寫「預定」；輝達 Kyber 機櫃的時程各方說法不同，頁面並列；各機構的 AI 伺服器台數定義不同，不合併。
- **短期內要更新**：CES 2027（1 月 5 日起）的新機與新晶片；1–2 月財報季後的財報模型與公司文字。

## ✅ 「機器人」與「自駕車」專題（2027-01-01 上線）

使用者要求「再幫我做個機器人專題頁面」「請再加更多未來發展的部分」「自駕車也幫我做專題頁面」。

- **`/robots/`（6 頁）**：96 台機器人、35 個使用地點、10 個零件、機器人模型與電腦、28 種買得到的產品與 5 套配置、未來發展（50 項時程、16 筆預測）。
- **`/driving/`（6 頁）**：26 家營運者與 90 個地點、31 套輔助駕駛、感測器與晶片、18 起事故與 22 項法規、未來發展（52 項時程、16 筆預測）。
- **導覽列**：新增「專題」選單，資安、記憶體、財報模型也移到裡面。首頁、實體 AI 環節頁與相關公司頁都有連結。
- **長清單改成可展開**：`src/components/topic/Fold.astro`，從別頁連到某一台時會自動打開。
- **資料的限制**：各機構的人形機器人出貨量差很多（定義不同），頁面並列不合併；不少使用地點只有公司說法或單一媒體報導；沒有公布的規格留白。
- **短期內要更新**：CES 2027（1 月 5 日起）的新機、歐盟對特斯拉輔助駕駛的正式核准、小鵬 IRON 量產。

## ✅ 開源模型：AI 伺服器與影片模型（2026-12-31 上線）

使用者要求「B300/GB300 等機器請幫我加進去」「開源影片模型介紹的不夠多不夠新」。

- **`/models/open/servers/`**：8 種機器（DGX Station GB300、8×RTX PRO 6000、HGX H200／B200／B300、8×MI355X、GB300 NVL72、Vera Rubin NVL72）的規格、價格、用電、實測速度、租金與能跑的模型。資料在 `servers.yaml`。
- **`/models/open/video/`**：33 個影片模型分五類，附顯示記憶體、生成時間、授權與分支。資料在 `video.yaml`；`media.yaml` 改為只收圖像、語音與音樂。
- **限制**：伺服器沒有官方定價，用的是經銷商標價或估計值（頁面有標示）；部分影片模型的官方文件沒寫顯示記憶體或生成時間，保留空白；很多生成時間是廠商或社群自測。

## ✅ 「開源模型」專題 `/models/open/`（2026-12-31 上線）

- 32 個系列、216 個版本、24 個圖像與影音模型；資料在 `src/data/open-models/`，更新方式見 `docs/UPDATING.md` §2.12。
- 四種頁面：專題首頁（依機器找模型、系列與大小對照）、系列頁（分支、每個版本、別人做的版本）、全部版本比較表、買什麼機器（7 套配置與各自裝得下的最強模型、21 種機器、36 筆實測速度、租用與 API 費用）。
- 檔案大小與下載次數由 `scripts/harvest/open-models.ts` 讀 Hugging Face 公開 API（458 個檔案庫）；匿名上限是每 5 分鐘 500 次，超過會停下並提示何時再跑。
- 需要的記憶體是本站估算：檔案大小加 12%（最少 1.5 GB、最多 8 GB）。約 55 個版本沒有現成的 4 位元檔，用參數量估算並標「約」。
- 限制：Ryzen AI Max+ 395 的 128 GB 主機在台灣查不到現貨標價，用海外官網價換算並註明；機器價格是 2026-12-31 的快照。

## ✅ 366 家公司的最新一季財報（2026-12-25）

使用者要求「更新其他公司的最新季財報，通過就直接上線」。數字用新程式 `scripts/harvest/update-financials.ts` 更新（流程見 `docs/UPDATING.md` §2.1 A），另外更新匯率到 2026-11。

- **範圍**：366 家新增 2026Q3（或截至 10、11 月）的營收，多數也有毛利率與營業利益率；19 家新增完整會計年度；119 家台股月營收到 2026-11。舊數字都沒有改。
- **核對**：約 270 家有官方來源（SEC、證交所／櫃買中心、A 股財報資料、公司公告；13 家會計年度剛結束的美國公司以 SEC 全年營收核對），96 家只有 Stock Analysis，已在各檔 `editorial.notes` 註明。
- **沒有更新**：Resonac、Thomson Reuters（把停業部門移出營收，和舊數列不能比）、Blaize（找不到正式財報）；約 30 家半年報公司或未公開財報的公司沒有新資料。
- **利潤率停在上一季**：56 家的營業利益率口徑和來源不同（一線有 Adobe、博通、阿里巴巴、高通、SAP、小米等 18 家），所以沒有接上。
- **還沒做**：約 65 家一線公司的「營收表現解讀」、業務組成與財測仍是前一季內容（§2.1 B）。

## ✅ 群聯與美光財報模型：2027 年價格展望（2026-12-25）

使用者要求「更新群聯和美光財報模型，通過就直接上線」。兩家公司沒有新財報，這次只更新價格假設與事件。

- **來源**：TrendForce 12 月 21–24 日的報告（只看公開摘要，沒有百分比）比 11 月保守；最新的公開百分比仍是 11-19（NAND）與 11-27（DRAM）新聞稿附表。補上先前漏看的 NAND 2027Q2（季減 0–5%）。
- **價格路徑**：2027 年起，基準取區間下緣、樂觀取上緣、保守取下緣再低 5 個百分點。NAND 基準 −5／−5／−15／−20（2027Q3–Q4 為本站假設，全年平均約 +3%，接近 TrendForce 的「大致持平」）；美光一般型 DRAM 基準 +3／+2／0。
- **結果（基準）**：群聯 2027 年 EPS 436.1 → 397.0 元、毛利率 43.0% → 41.2%；美光 FY2027 非 GAAP EPS 191.7 → 186.1 美元、毛利率 87.8% → 87.5%。
- **敏感度**：群聯新增「上一版價格路徑」與「2026Q4 存貨金額維持第三季水準」（執行長 12 月 8 日說庫存大致持平）。
- 等 TrendForce 公布 2027Q1 的正式季度預測後，要把 `market-prices.yaml` 換成新區間並重跑。

## ✅ 上線後的小修正（2026-12-25）

使用者要求「把還沒處理的小問題修好，通過就直接上線」。

- **搜尋**：中文斷詞把「資安」拆成「資＋安」，標題相符的頁面排不到前面。`src/client/search-loader.ts` 的 `titleFirst` 把前 12 筆中標題以搜尋詞開頭的頁面往前移；382 個中文公司名稱中，自己的頁面排第一的由 278 家增加到 323 家，「資安」由第 10 名變第 1 名。
- **模型定位圖**：總覽箭頭改用 `clearCurve` 自動避開標記與名稱，日後數據變動也不會再壓到。
- **營收數字**：基礎模型環節、AI 營收化趨勢與 OpenAI 公司頁改用 Anthropic 10 月底約 810 億美元（招股書）、OpenAI 9 月底約 500 億美元（媒體報導，公司未公開證實）、ChatGPT 每週 12 億人（9 月 29 日開發者大會），並註明兩家營收口徑不同。
- **折線圖斷線**：兩個系列日期不同時，時間軸折線會斷掉，營收走勢圖因此缺了大半；`LinesPlot` 新增 `join`。查過全站只有這兩張圖受影響。
- **價格圖**：期間只有幾週時，橫軸改標月／日，不再重複月份。
- **影片模型**：AA 含音訊與無音訊是兩個榜，圖表只畫含音訊榜，Runway Gen-4.5 另外標示「無音訊榜」（`isSilentBoard`）。
- **趨勢頁**：「現在」的位置改在最後一件已發生的事之後，不再固定在 `DATA_DATE`。

## ✅ 大模型更新、「AI 工具」與「資安」專題（2026-12-24～25）

使用者要求：更新大模型資訊；新增頁面講解 harness、Skill、Grok Bot、Claude Duet 等 AI 應用工具；新增資安議題頁面，並納入資安產業。規劃（約 90 個 agent）已說明，使用者回覆「請也加入資安相關產業」。2026-12-25 給使用者看過截圖與測試結果後，使用者回覆「測試通過就直接上線」。

- **大模型**：`research/plan/workflows/models-update-2026-12-wf.js`（run `wf_9589c1b6-cd7`），49 個系列更新到 2026-12-24，排行榜快照在 `research/staging/models/leaderboards-2026-12-24.json`（不進 repo）。
- **新專題**：`research/plan/workflows/tools-security-wf.js`（第一次 run 開始後不久，使用者要求加入熱門開源工具，因此停掉、修改後重跑；完成的是 run `wf_8e2d90da-76d`，57 個 agent 全部成功）。`/tools/` 22 個工具（含 15 個公開原始碼的工具）、`/security/` 專題頁、6 篇新文章、20 家資安公司、名詞分類「資訊安全」、兩張新圖解（`agent-harness`、`agent-security`）。
- 導覽列改為 11 項，部分名稱縮短（學習、公司、趨勢、台灣）。
- **公司頁**：12 家公司的模型資訊補到最新並由另一個 agent 獨立查核；鴻海補上 2026 年第三季財報與 10、11 月營收，主 session 用證交所公開資料核對過。
- **模型定位圖**：主 session 修正四處錯誤（未釋出權重的模型被當成最強開放模型、不同版本的 AA 分數互比、前一版型號接錯、「同能力降價」幅度過大）。比較表、卡片與旗艦圖標出 AA 指數版本，還在 v5.0 的三個模型另外註明。
- **頁尾**：保留 `DATA_DATE`（全站完整查核日），另加「最近更新」日期。
- **工具狀態**：資料框改寫「目前：…」，和首次公開日期分開；新增 `maintenance`（維護模式），Cline 適用。
- **驗證**：全部通過，結果見 `docs/QA-REPORT.md` 開頭的表格。瀏覽器測試第一次開了 12 個 worker，造成 16 項假性逾時；規則已寫進 `docs/QA.md` §5.2（總數不超過 5 個）。

## ✅ 全站改版：2D 圖解與新版面（2026-12-23～24）

使用者要求美化整個網站與 3D 場景，2D 更好的就改用 2D。先做樣板（首頁、產業鏈、公司地圖、HBM）給使用者看，使用者同意照這個風格完成其餘部分。

- **視覺方向**：「工程剖面圖鑑」。平塗插畫、深墨色結構線、一種代表電與資料的黃色；不用漸層光暈、細框卡片與裝飾短線。規範在 `docs/ILLUSTRATIONS.md`。
- **場景**：24 個場景中 19 個改成 2D 圖解（`src/components/plates/`，建置時就畫好、不載入 three.js），5 個保留 3D 並重新打光上色（cowos、hbm、gpu-scale、wafer-transistor、datacenter）。被取代的 three.js 程式、海報、示意資料與地球儀工具已刪除，只留 `meta.json`。
- **頁面**：所有頁面類型改用 `PageHero` 頁首與插畫，共用元件（按鈕、標籤、卡片、頁尾、MDX 元件）統一。
- **做法**：run `wf_5b73d805-071`，33 個 agent（17 個圖解、4 個 3D、8 組頁面、4 個審查），全部成功。文章中描述舊 3D 畫面的句子由主 session 統一修改（26 個檔案）。
- **海報**：改為每個變體一張（26 張），頁面嵌入哪個變體就顯示哪一張。
- **測試**：新增 `tests/e2e/plates.spec.ts`，逐步點過每張圖解，檢查文字太小、超出或重疊。
- **測試抓到並修正**：320 px 手機上模型定位圖的名稱超出畫面；產業鏈說明卡的公司連結太密；網路與 Agent 圖解各一處對比不足；長公式無法用鍵盤捲動；`memory-core.css` 在 `/memory/` 重複載入；3D 沙盒頁缺少 `js` 標記而藏起按鈕。
- **驗證**：結果見 `docs/QA-REPORT.md` 開頭的表格。
- **上線後修正**：搜尋結果標題多出 `___END_PAGEFIND_WEIGHT___`，因為 `data-pagefind-weight` 放在行內的 `<span slot="title">` 上；已移回 `PageHero` 的 `<h1>`，並在 `tests/e2e/search.spec.ts` 檢查結果文字。

## ✅ 分享圖、最近更新、RSS 與美光模型更新（2026-12-23）

使用者問「怎麼優化 100 倍」。盤點後建議先做容易被找到與讓人回訪的部分，使用者選擇先做四項，並授權驗證通過後直接上線。

- **公司分享圖**：710 家各一張 1200×630 JPEG，建置時產生（`src/lib/og-card.ts`、`src/pages/og/companies/[slug].jpg.ts`），公司頁的 `og:image` 改用它。CI 會安裝 `fonts-noto-cjk`，找不到中文字型就中止部署。
- **最近更新** `/updates/`：本站更新來自 `src/data/updates.yaml`（每次上線都要加一筆），近期產業大事取自公司頁 `timeline` 中有完整日期與來源的事件，範圍 45 天。首頁另有「近期產業大事」5 則。
- **RSS** `/rss.xml`：本站更新加上 45 天內的產業大事，最多 80 則。
- **美光模型**：納入 FY2027 第一季財報（2026-12-17）。
  - 實際營收 636.13 億美元、非 GAAP 毛利率 87.0%、非 GAAP EPS 39.93 美元；本站 12-11 的基準是 596.09 億、85.81%、36.76 美元，五項指標都高於本站的樂觀情境，公司財測比本站預測更接近。頁面新增「預測 vs 實際」。
  - 基準預測：FY2027 第二季營收 688.81 → 731.84 億美元、EPS 42.97 → 47.38 美元；FY2027 全年 EPS 175.11 → 191.67 美元（保守 167.64、樂觀 209.37）。
  - 第二季基準比公司財測中位數高 7.6%，也高於財測上緣，主因是沿用「2027 年第一季 HBM 重新議價加 10 個百分點」的假設，頁面已說明並附敏感度。
  - 主 session 以新聞稿與法說講稿原文核對關鍵數字，全部吻合。
- **驗證**：`astro check`、`validate-data`（1,659 檔）、`check-forecast`、`check-memory`、`check-zh`、`check-content-rules`、`check-roster` 都是 0 錯誤；`BASE_PATH=/ai-chain/` 建置 874 頁，連結 35,914 條 0 失效；預算全過（`/memory/` HTML 200.9／210 KB）；海報 24 個場景 0 問題；E2E 1,755 項通過、1 項略過；axe 9 頁 36 項通過。
  - E2E 用 4 個 worker 單獨跑，約 12 分鐘。2026-12-23 曾同時開兩組分片加 axe（共 8 個 worker），瀏覽器程序累積到 290 個、記憶體剩 0.6 GB，造成大量假性逾時，所以不要並行。
- **同步更正**：記憶體超級循環趨勢、記憶體環節與 `dram.yaml` 的 2027 年第一季 DRAM 展望，由「漲幅再擴大」改為 TrendForce 11-27 的季增 3–8%。
- **待追蹤**：
  - `market-prices.yaml` 尚未納入一般型 DRAM 1Q27 +3–8%，備註仍寫沒有 2027 年季度數字；這個檔案與群聯共用，更新時兩個模型都要重跑。
  - TrendForce 12-23 的 1Q27 價格報告只看得到摘要（NAND 除企業級 SSD 持平外全面下跌），群聯模型尚未反映。
  - 美光財務長對其餘各季毛利率的說法只有第三方逐字稿。
  - 尚未做：約 366 家公司的季財報、大模型系列更新、Character.AI 出售結果；自訂網域、Search Console 與流量統計需要使用者自己開帳號。

## ✅ 緊急更新：公司動態、財報模型與過時文字（2026-12-11）

使用者要求「請幫我更新資料」。先做唯讀稽核（`research/plan/audit-2026-12-11.md`），使用者選「只做最急的」：Anthropic、輝達與併購等公司動態、財報模型頁、已經過時的文字；約 366 家公司的季財報與台股月營收、47 個大模型系列、全站 `DATA_DATE`（仍為 2026-10-06）留到下次。

- **抓資料修正**：stockanalysis 改了頁面格式（資料改在 `data:{revenue:[…]}`，日期在 `overviewPeriods`），`scripts/harvest/fin.ts` 的 `extract()` 已相容新舊格式；重抓後 138 家成功、1 家失敗（fermi-america）。
- **公司動態＋趨勢**（`content-wf.js`，參數由 `research/plan/make-urgent-args-2026-12.mjs` 產生，run `wf_ba282ff1-dc8`，44 個 agent、0 錯誤；查核 1,864 項、修正 211 處）：
  - 7 家財報＋事件：輝達（FY2027Q3、黃仁勳 11-11 辭職與 11-22 復職、內控重大缺失、12-09 的 10-Q）、Anthropic（11-18 訂價 83 美元、11-19 在 Nasdaq 以 ANT 掛牌；財報檔改為招股書的 7 季 US GAAP 數字）、CrowdStrike（收購 Zscaler）、Modine（更名 Modexus Solutions、三星收購）、Tempus AI（完成收購 Personalis）、特斯拉與 SpaceX（合併評估終止、Apollo 租約約 513 億美元）。
  - 19 家公司事件與過期文字：World Labs 與 Taalas 併入 AMD（11-13、11-17）、Character.AI 拍賣結果、Cohere 完成收購 AISLE、Amazon 與 Decart、Cognition 780 億美元估值、CoreWeave 增資、Blaize 執行長異動與財報不可依賴、Nscale 上市延至 2027、階躍星辰暫停港股上市、Jio Platforms 10-28 在印度掛牌等。
  - 5 篇趨勢：AI 上市潮、著作權與資料授權（和解金首批發放）、前沿資安能力、主權 AI（EuroHPC 截止日延後）、美中出口管制（BIS 遠端存取規則 11-19 生效、正式廢止 AI 擴散規則）。
- **跨頁一致性**（1 個 agent）：10 個檔案的同一批事實改為最新（World Labs／Taalas 完成收購、Modexus 新名、Anthropic 掛牌、Character.AI 拍賣、台積電子公司認購 Anthropic N 類股）。
- **名冊**（主 session，依已查核的公司頁）：anthropic 與 reliance-jio 改為上市（NASDAQ ANT、NSE JPL）；world-labs、taalas 改為 acquired、parent amd；modine 名稱改為 Modexus Solutions（id 不變）；blaize 總部改為聖荷西；另更新 20 家的 statusNote、aleph-alpha 的模型名（Bienenelfe，原名 Kolibri）、hugging-face 的收購金額說明。
- **財報模型**（`research/plan/workflows/forecast-update-wf.js`，run `wf_8658ce1f-11f`，12 個 agent、0 錯誤；另 2 個 agent 處理美光）：
  - 群聯：11 月營收、庫藏股 200 萬股（EPS 股數扣除）、TrendForce 11-19 下修 NAND 4Q26 為 +8–13%、1Q27 −0–5%（`market-prices.yaml`）。2027 年基準 EPS 555.2 → 436.1 元。
  - 美光：NAND 情境路徑改用新預測，FY2027 基準 EPS 182.94 → 175.11 美元；FY2027Q1 基準營收 596 億美元，略低於財測下緣。`nand.yaml` 與名詞、環節、趨勢各一處同步；`dram.yaml` 加入 TrendForce 11-27 的 2027–2028 年展望，記憶體專題的風險段落改用 11 月的 NAND 預測。
  - 台積電、聯發科：11 月營收與 12 月隱含值；聯發科基準第四季高於財測上緣（12 月需月增約 39%），頁面已說明。
  - 輝達：法說會逐字稿（FY2028 約 75%）、10-Q 地區與客戶集中度、11 月約 127 億美元未實現利益計入 FY2027Q4（基準 EPS 2.98 → 3.42），執行長事件與內控缺失；基準情境沒有拉到公司展望，頁面說明差距。
  - Anthropic：改為已上市的文字（`FC_META.anthropic`、Basics、限制說明），數字不變。SpaceX／特斯拉：Apollo 租約與合併終止，數字不變。
- **驗證**：`astro check` 0 錯誤；`check-forecast`（9 家都可重現）、`check-memory`、`validate-data`（1,659 檔）、`check-zh`、`check-content-rules`、`check-roster` 0 錯誤；`BASE_PATH=/ai-chain/` 建置 873 頁，連結 35,703 條 0 失效；海報 24 個場景 0 問題；預算通過，其中 `/memory/` HTML 壓縮後 200.1 KB（NAND 圖表多一季預測欄），上限由 200 KB 改為 210 KB 並在 `scripts/check-budgets.ts` 註明原因；E2E 1,747 項通過、1 項略過（第一次在高負載下 44 項逾時，只重跑這些後全部通過）；axe 48 項通過（總覽、輝達、Anthropic、聯發科模型頁，記憶體專題、群聯、美光，Anthropic、輝達、Modexus、World Labs 公司頁，AI 上市潮；淺色與深色、桌機與手機）。
- **待追蹤**：美光 FY2027Q1（12-17）；Character.AI 出售聽證（12-14／15）與交割（約 12-31）；Cohere／Aleph Alpha 合併仍未完成；Anthropic 著作權和解最後一期（約 12-20）；Nscale 的輝達增資與 Anthropic 第二棟合約；Blaize 重編財報（`financials/blaize.json` 尚未加註）；HPE FY2026Q4 與 Nittobo 上半年財報檔；階躍星辰 Step 5、World Labs 模型頁（Marble 2027-01-08 停止服務）、OpenAI GPT-6.2 等模型頁留給下次大模型更新。

## ✅ 財報模型：輝達與 Anthropic（2026-11-18 上線）

使用者要求：輝達等 FY2027Q3 財報（2026-11-17 美股盤後）公布後再做；之後加做 Anthropic（2026-10-26 公開 S-1，預計 11-18 訂價、11-19 在 Nasdaq 以 ANT 掛牌）。

- **Workflow**：同一支 `research/plan/workflows/forecast2-wf.js`（`platform:false`，新增 `note` 參數附加到所有 agent 的共同說明），兩個 run 同時執行，各 6 個 agent、0 錯誤：輝達 `wf_abd6b8e1-029`，Anthropic `wf_a70a0aae-d7f`。`FORECAST_COMPANIES` 加入 `anthropic`，`FC_META.anthropic` 由主 session 先寫、資料 agent 依招股書修正。
- **資料**：
  - 輝達 43 個會計季（FY2017Q1–FY2027Q3）＋22 條驅動因子（五大雲端業者資本支出、CoWoS 產能、中國營收、財測）；與 `src/content/financials/nvidia.json` 重疊的 60 個數值完全一致。新舊兩種平台分類並存（FY2027 起改為超大規模、ACIE、邊緣運算）。
  - Anthropic 7 季（2025Q1–2026Q3）＋2023–2025 年度＋25 條驅動因子（年化營收、算力費用與效率、客戶數、雲端市集占比、算力承諾）。S-1 主檔太大讀不到，改讀公司在 EDGAR 的 FWP（歐洲版招股書與日本招股書英譯本，依 11-10 的 S-1/A 第 2 號）；11-17 的 S-1/A 第 3 號未讀，頁面已註明。
- **模型**：
  - 輝達「雲端資本支出比例模型」：7 季回測營收 MAPE 5.3%、毛利率 1.1 個百分點；一季前不如輝達財測（4.7%）與延續成長的天真模型（3.5%），但連續推估最好（4.4%），頁首已並列。基準 FY2027Q4 營收 1,363 億美元（財測 1,261–1,339 億）；FY2028 營收 6,657 億美元（4,768–7,537 億）、EPS 14.9 美元，低於公司 8 月說的約 70% 成長。
  - Anthropic「年化營收換算模型」：5 季回測，代入當季年化營收時營收誤差 6.9%，只用季初資訊時 17.8%（對天真模型不顯著）；嚴格只用季初以前說法約 32%。基準 2026Q4 營收 223 億美元（191–230 億）、毛利率約 86%；2027 年 1,541 億美元（1,274–1,777 億）。只預測營收、毛利率與營業損益，不預測淨利與 EPS（淨損主要是金融工具公允價值變動）。頁面有利益揭露（本站由 Claude 撰寫），風險因素與成長數字並列。
- **共用程式的修改**（審查 agent）：頁首在延續成長的天真模型較準時也列出它；敏感度表的「變動」欄可引用來源；`/companies/<id>/` 模型頁連結的頁尾依各公司 `noticeInputs`；專題卡片避免單字換行；沒有 EPS 預測時摘要卡隱藏 EPS 列、候選模型註腳不提 EPS；`oiLabel` 為「營業損益」時手機卡片也用同一詞；`/companies/anthropic/` 補上模型頁連結並改寫「沒有公開財報」的說明。群聯、美光頁內容不變。
- **驗證**：`astro check` 0 錯誤；`check-forecast`（9 家都可重現）、`validate-data`、`check-zh`、`check-content-rules`、`check-memory`、`check-roster` 0 錯誤；`BASE_PATH=/ai-chain/` 建置後連結 873 頁、35,245 條 0 失效；預算與海報通過；E2E 1,747 項通過（1 項略過）；axe 32 項通過（總覽、輝達與 Anthropic 模型頁和公司頁、台積電、SpaceX、美光，淺色與深色、桌機與手機）。
- **待辦**（2026-12-11 已完成，見上一節）：`/companies/anthropic/` 的公司內容仍停在 2026-10-06（寫「私人公司」、年化營收到 5 月），要在 11-19 掛牌後依 `docs/UPDATING.md` 更新，並把 `FC_META.anthropic.nameFull` 的「預計代號 ANT」改掉；輝達 11-17 法說會逐字稿公布後，複查 FY2028 毛利率（72–73%）與營收（約 70%）的錨點。

## ✅ 財報模型專題 `/forecast/`：台積電、聯發科、SpaceX、特斯拉（2026-11-18 上線）

使用者要求：仿照 `/memory/phison/`，做台積電、聯發科、NVIDIA、SpaceX、Tesla 的財報模型頁。決定：新專題 `/forecast/`（總覽頁加入頂部導覽「財報模型」，群聯與美光也列入總覽但網址不變）；NVIDIA 等 FY2027Q3 財報公布後再做；驗證後直接上線。

- **契約**（主 session）：`src/schemas/forecast.ts`（`FORECAST_COMPANIES`、`companyDrivers`；`companyInputs.quarters` 下限改為 4 季，因 SpaceX 上市後只有 7 季）、`scripts/check-forecast.ts`（涵蓋 7 家與驅動因子檔，重跑 `buildModel(inputs, prices, drivers)` 確認可重現）。
- **Workflow**：`research/plan/workflows/forecast2-wf.js`，run `wf_e1bac889-504`（22 個 agent、0 錯誤）：每家資料→獨立查核→建模→獨立模型審查；平台；各家專屬段落；整體審查（11 個問題修 8 個）。
- **資料**（`src/data/forecast/`）：台積電 43 季＋130 個月＋39 條驅動因子（製程、平台、地區比重、晶圓出貨、匯率、財測、稀釋）；聯發科 43 季＋130 個月＋21 條（產品線、IDC 手機出貨、ASIC、匯率）；SpaceX 7 季＋24 條（Starlink 用戶與 ARPU、發射、額定算力、未完成合約）；特斯拉 43 季＋18 條（交車、租賃、儲能部署、監管積分、分析師共識）。
- **模型**（`scripts/models/{tsmc,mediatek,spacex,tesla}.ts` 與各自的 `-lib.ts`；回測 2025Q1–2026Q3，SpaceX 為 2025Q3–2026Q3）：
  - 台積電「成本彈性模型」：條件式回測毛利率誤差 1.14 個百分點（天真 1.54）；事前版本 1.44，與台積電財測相當。基準 2026Q4 營收約 1.72 兆元、毛利率 66.9%；2027 年 EPS 146.1 元（113.3–175.2）。
  - 聯發科「財測校正模型」：營收 MAPE 1.9%（事前 3.0%，公司財測 4.1%）；基準 2026Q4 營收 2,246 億元（高於財測上緣，10 月只占 25%，頁面已說明）；2027 年依 ASIC 約 160 億美元目標推算 EPS 174.6 元。
  - SpaceX「部門單位經濟（邊際每瓦營收）」：營收 MAPE 17.4%（天真 26.3%），只有 5 季，排名主要取決於一季；2027Q1 基準 361 億美元（公司財測 330–370 億）；2027 年 2,237 億美元（1,051–3,811 億），差距來自算力擴充速度與每瓦營收。
  - 特斯拉「交車驅動的單位經濟模型」：營收 MAPE 2.1%（不估參數版本 2.6%，差距不顯著），毛利率沒有贏過天真模型；2027 年基準營業利益約 −10 億美元，主要因營業費用照近八季平均增幅延續（維持 2026Q3 水準時多約 44 億美元）。
- **頁面**：`src/pages/forecast/index.astro`（總覽，依產業鏈分層的卡片）、`src/pages/forecast/[company].astro`（有模型檔才產生頁面）、`src/lib/forecast-config.ts`（`FC_META`）、`src/components/forecast/`（通用元件與 `registry.ts`，公司專屬段落在 `<id>/`）；`/companies/<id>/` 自動出現模型頁連結；`/memory/` 連到總覽；群聯、美光頁內容不變。台積電以美元給財測，頁面由驅動因子的財測序列乘上公司匯率假設換算。
- **驗證**：`astro check` 0 錯誤；`check-forecast`（7 家都可重現）、`validate-data`、`check-zh`、`check-content-rules`、`check-memory`、`check-roster` 0 錯誤；`BASE_PATH=/ai-chain/` 建置 867 頁；連結 35,017 條 0 失效；預算與海報通過；E2E 1,743 項通過（1 項略過）；axe 36 項通過（總覽、四個公司頁、群聯、美光、特斯拉與 SpaceX 公司頁，淺色與深色、桌機與手機）。
- **已知限制**：特斯拉 2027 年基準的營業費用假設；SpaceX 樣本少、每瓦營收只由一季估計；台積電模型的匯率敏感度（0.25）低於公司說法（0.4），頁面已註明；台積電、聯發科的來源清單有部分已登記但未在內文引用的驅動因子資料點。

## ✅ 大模型、公司動態、趨勢與環節更新（2026-11-13）

依 `research/plan/audit-2026-11-13.md`，同時跑兩個 workflow：

- **大模型**（`research/plan/workflows/models-update-wf.js`，run `wf_8c852406-c95`，58 個 agent、0 錯誤；查核 2,178 項、修正 186 處）：
  - Artificial Analysis 智慧指數 10-27 改版為 v5：新增 benchmark id `aa-intelligence-index-v5`，舊的 `aa-intelligence-index` 標為 v4（至 2026-10），兩者不可比較；`positioning.capability` 改用 v5（規則與 v4→v5 換算節點見 `docs/CONTENT-GUIDE.md` §4.5）；模型星系、旗艦表、系列卡片、`/models/` 都改用 v5。排行榜快照在 `research/staging/models/leaderboards-2026-11-13.json`（不進 repo）。
  - 47 個系列全部更新，新增 `meituan-longcat`、`reflection-beam`。新增 benchmark `terminal-bench-4`（舊的 `terminal-bench` 為 4.0 以前），`/models/` 跨系列比較不再混用不同版本的評測。`/models/` 與比較頁的資料日期改由模型檔的最新日期計算。
- **公司動態＋趨勢＋環節**（`research/plan/workflows/events-wf.js`，由 `content-wf.js` 嵌入 `research/plan/events-args-2026-11-13.json` 產生，run `wf_0b7f7575-5f7`，134 個 agent、0 錯誤；查核 5,907 項、修正 419 處）：31 家上市公司補第三季財報與事件、37 家公司事件與過期文字、12 篇趨勢、5 個環節。
- **名冊**：主 session 派 1 個 agent 套用 47 處名冊修改（12 個檔案），依據是已查核的公司頁；例如 agility-robotics 改為上市（NASDAQ AGLT）、character-ai 破產程序、firmus 撤回 IPO、scale-ai 新執行長、kunlunxin 移除無來源的持股比例。
- **待追蹤**：character-ai（12-03/04 出售聽證）、taalas（AMD 交割）、jsr（三井化學交割）、lumentum（Marvell 交割）、cohere／aleph-alpha 合併；agility-robotics 已有 stockanalysis 路徑但還沒有財報檔；部分 10 月中以前的公司頁與名冊有小矛盾（hailo、openrouter、幾家 hq／website），未處理。
- **尚未更新**：NVIDIA 與 Anthropic（等 11/17 財報、約 11/19 掛牌）、其餘約 280 家公司的第三季財報與台股 9、10 月營收、全站 `DATA_DATE`（仍為 2026-10-06）。

## ✅ 記憶體專題與群聯模型更新（2026-11-13 上線）

2026-11-13 盤點全站待更新資料，結果在 `research/plan/audit-2026-11-13.md`（季財報 310 家、台股月營收 119 家、大模型 47 個系列受 AA v5 改版影響、約 40 家公司動態、約 12 篇趨勢、記憶體 7 個檔案）。使用者決定**先只做記憶體專題＋群聯模型**；**其他部分尚未更新**，建議在 11/20 左右（NVIDIA 11/17 財報、Anthropic 約 11/19 掛牌之後）用該盤點檔做大更新，12 月中再補美光 FY2027Q1、TrendForce 第三季排名等。

- Workflow：`research/plan/workflows/memory-update-wf.js`（run `wf_b8f2e2dd-242`，10 個 agent、0 錯誤）。
- 資料：`phison-inputs.yaml` 加入 2026Q3 實際財報、10 月營收 315.3 億元、法說事件，以及新欄位 `pastForecasts`（2026-10-23 發布的預測，取自 commit 97e96c3）；`market-prices.yaml`、`dram.yaml`、`nand.yaml`、`hbm.yaml`、`storage.yaml`、`fabs.yaml` 依第三季財報與 TrendForce 11 月資料更新，全部經獨立查核。
- 模型：群聯模型預測改從 2026Q4 開始，新增 `liveChecks`／`liveCheckSummary`（2026Q3 預測 vs 實際：毛利率高估 5.4 個百分點，EPS 誤差 +0.7%，兩個誤差互相抵銷）；事後測試的 7 種修改都沒有採用；預測用的營業費用參數改為沿用回測期估計（逐季重估在原測試期誤差較大）。美光模型重跑，結果不變。
- 頁面：`/memory/phison/` 新增「預測 vs 實際：2026 年第三季」段落（`LiveCheck.astro`），2026Q3 改為已公布。
- 驗證：`astro check`、`validate-data`、`check-zh`、`check-content-rules`、`check-memory`、`check-forecast` 0 錯誤；`BASE_PATH=/ai-chain/` 建置 860 頁；連結 32,991 條 0 失效；預算通過；相關路由 21 項與 axe 12 項通過。

## ✅ 群聯與美光財報模型子頁（2026-10-23 上線）

使用者要求：在記憶體專題加兩個子頁 `/memory/phison/`、`/memory/micron/`。群聯用不同時期的 NAND 合約價估算購入成本，對應各期銷售數量與營業額；以過去資料回測 2025–2026，找出好的模型，再預測 2026Q3、2026Q4 與 2027。美光另外考慮生產成本，使用會計季度（回測 FY2025–FY2026，預測 FY2027）。

- **資料**（`src/data/memory/forecast/`）：`market-prices.yaml`（19 條 NAND／DRAM／SSD 價格序列、421 點，2015Q4–2026Q4，主要為 TrendForce）、`phison-inputs.yaml`（2016Q1–2026Q2 共 42 季、129 個月營收、2016–2025 年報產銷量值與供應商進貨）、`micron-inputs.yaml`（FY2016Q1–FY2026Q4 共 44 季，含位元與 ASP 季變化、財測、稼動率不足費用）。三份各經獨立查核（約 2,420、1,495、421 個數值）。
- **模型**：`scripts/models/{phison,micron}.ts`（共用 `scripts/models/lib.ts`），輸出 `*-model.json`，`scripts/check-forecast.ts` 會重跑確認可重現。
  - 群聯選定「移動加權平均存貨」：回測 2025Q1–2026Q2 毛利率誤差 5.5 個百分點、EPS 5.8 元（天真模型 6.4、10.1）；但事前價格或多季預測時不比天真模型好，頁面已註明。
  - 美光選定「單位經濟＋HBM 組合」：回測 FY2025–FY2026 營收 MAPE 5.1%、非 GAAP 毛利率誤差 1.1 個百分點（美光財測 8.7%、3 個百分點）。
- **頁面**：`src/pages/memory/[company].astro`、`src/components/memory/forecast/**`、`src/lib/forecast-data.ts`；`/memory/` 新增「財報模型」段落，群聯與美光公司頁有連結。
- **Workflow**：`research/plan/workflows/forecast-wf.js`（run `wf_ff48d56e-e48`，12 個 agent、0 錯誤）。
- **驗證**：`astro check` 0 錯誤；`validate-data`、`check-zh`、`check-content-rules`、`check-memory`、`check-forecast` 0 錯誤；`BASE_PATH=/ai-chain/` 建置 860 頁；連結 32,934 條 0 失效；預算通過；路由測試 1,729 項通過；axe 20 項通過。
- **更新方式**：`docs/UPDATING.md` §2.9。

## ✅ 記憶體與儲存專題 `/memory/`（2026-10-23 上線）

使用者要求：新專題頁（加入頂部導覽），討論 HBM／DRAM／NAND 與 SSD／HDD 與儲存的供給量、需求量、市占、產能現況與擴產狀況，並新增 3D 場景「全球記憶體產能地圖」（`memory-fab-map`）。完成後驗證、建置並直接推送上線。執行中使用者改為**不限制 workflow 與 agent 數**。

- **資料**：`src/data/memory/{hbm,dram,nand,storage,fabs}.yaml`，格式 `src/schemas/memory.ts`，檢查 `npx tsx scripts/check-memory.ts`。5 類各由一個撰寫 agent 與一個查核 agent 完成（查核約 936 項、修正 77 處）。資料截至 2026-10-22；`fabs.yaml` 為 2026-10-23（60 座廠區，18 座有月產能，多為研究機構或媒體估計）。
- **頁面**：`src/pages/memory/index.astro`、`src/components/memory/**`、`src/lib/memory-data.ts`、`src/lib/scene-data/memory-fabs.ts`、導讀 `src/content/pages/memory.mdx`。頂部導覽「記憶體」；環節頁 memory-storage、首頁、兩篇記憶體趨勢都有連結。固定段落列 `.mem-bar`。HTML gzip 約 170 KB（`check-budgets.ts` 對 `/memory/` 設 200 KB 例外）。
- **3D 場景**：`src/three/scenes/memory-fab-map/`（fixture `src/three/fixtures/memory-fab-map.json` 為示意資料）。產能面板只加總已公開的晶圓廠，部分公開時顯示「≥」與「有數字的廠數／晶圓廠數」，避免中國（數字較齊全）看起來比韓國大。
- **Workflow**：`research/plan/workflows/memory-wf.js`（run `wf_10e6ad94-530`，12 個 agent）、`scenes-wf.js`（args `research/plan/scenes-args-memory.json`，run `wf_348aad77-fcc`）、`fab-capacity-wf.js`（run `wf_db61d78b-0c5`，3 個區域研究＋1 個查核合併）。
- **驗證**：`astro check` 0 錯誤；`validate-data` 1,657 檔 0 錯誤；`check-zh`、`check-content-rules`、`check-memory` 0 錯誤；建置 858 頁（含 `BASE_PATH=/ai-chain/`）；連結 32,665 條 0 失效；預算全數通過；路由測試 1,725 項通過；axe（`/memory/` 與相關頁）80 項通過；場景測試 8/8；poster 48 張無問題。
- **已知限制**：多數韓國廠的月產能只有 2021–2022 年的媒體估計，日本、美國、新加坡多數廠未公開；擴產總表與各類別時間軸有部分重複；手機版頁長約 85,000 px（已有固定段落列）。
- **之後的更新**：見 `docs/UPDATING.md` §2.8。

---

## （歷史紀錄）最新狀態與接手方式（2026-10-18，用量即將用完前記錄）

**已完成**
- 23 個 3D 場景
- 6 組頁面模板
- 38 篇學習文章
- 40 篇趨勢文章
- 47 份模型分析
- 14 篇環節頁
- 299 個術語
- 99 家完整公司檔案（含財報）
- 頁面導言、來源名錄、台灣聚落與 AI 園區資料

以上全部都已撰寫並查核。2026-10-17 的全量驗證結果為 0 錯誤。

**進行中**：精簡公司檔案。總共 67 批。
- 先前的 run `wf_09fe94bd-c6b` 做到第 1–43 批後，碰到每週用量上限（10/23 17:00 重置）而中斷。
- 2026-10-19 用 `next-batches.mjs` 重新計算後，以 run `wf_389e3810-2d9` 接續（limit 1），剩下的工作是：
  - compact-22：只需重新查核。
  - compact-44 到 compact-67：共 24 批，需要撰寫加查核。
- 中斷時磁碟上共有 489 份公司檔案。
- ✅ 2026-10-20：run `wf_389e3810-2d9` 完成，49 個 agent 全數成功，**67 批精簡公司檔案全部完成**。
  - 全量驗證結果為 0 錯誤（1,655 個檔案）。
  - 名冊 710 家中只缺百度（baidu）。原因是 full-27 批次的撰寫 agent 只完成了阿里巴巴與騰訊，百度的財報已驗證，但公司檔沒寫。
  - 已用 run `wf_123189f6-24b` 補寫並查核百度。
  - 同時在背景試跑完整的 `astro build`，log 寫在 `research/tmp/build1.log`，用來為整合階段找出問題。
  - ✅ 試跑結果：建置成功，863 頁、29 秒，exit 0。發現的問題：
    - 百度的引用警告，補寫完成後就會消失。
    - `/dev/` 測試頁被建進正式版。
    - 名詞頁約 1.3 MB、`sources/bibliography.json` 約 2 MB，都需要處理。
    - 公司頁合計 71 MB，平均每頁約 100 KB（未壓縮）。
- **下一步**：整合與 QA。腳本為 `research/plan/workflows/integration-wf.js`，沒有 args，依序跑 5 個 agent，每次 1 個：
  1. 修正已知問題
  2. 正式建置、Pagefind 與場景海報
  3. 自動 QA
  4. 視覺審查
  5. 最終驗證與 `docs/QA-REPORT.md`
  - 等百度的 workflow 完成後再啟動，遵守一次一個 workflow 的規則。
- ✅ 百度已補寫並查核完成（run `wf_123189f6-24b`），**710 家公司全部完成**。
- 整合與 QA 執行中：run `wf_6f186578-e36`。若中斷，可以用 resumeFromRunId 續跑，已完成的步驟會使用快取；換成新的對話則直接重跑 `integration-wf.js`，每個步驟都會先檢查現況。

**剩下的工作**
1. 精簡公司檔案的剩餘批次。依磁碟狀態計算，在 2026-10-18 時：
   - 29 批需要撰寫加查核：compact-39 到 compact-67。
   - 2 批只需查核：compact-22、compact-38。
2. 整合與 QA，待辦清單見第 5d 節「待整合處理」：
   - 修正 FinNotes.astro 的 TS 錯誤
   - 修正 ProfileLayout 的焦點順序
   - 調整名詞頁的大小預算
   - 執行 `astro build` 與 Pagefind
   - 執行連結檢查、e2e、axe，產生場景海報並審查截圖

**接手步驟（新的對話也適用，不依賴舊 session 的快取）**
1. 執行 `node research/plan/next-batches.mjs`。它會依 `src/content/companies/*.mdx` 是否存在、以及是否已標為 `fact-checked`，產生 `research/plan/next-args.json`，裡面只包含還沒完成的批次。
2. 用 Workflow 執行 `research/plan/workflows/content-wf.js`（scriptPath 指向這份 repo 內的複本），args 就是 `next-args.json` 的內容。
   - 腳本已支援 `limit`（同時數量）與 `skipWrite`（只查核）。
   - **使用者要求一次只跑一個 workflow，並保持 limit 1。**
3. 精簡公司檔案完成後，進入整合與 QA。
4. 開發伺服器：桌面 App 用 `preview_start`（name 為 `astro-dev`，設定在 `.claude/launch.json`）；或在背景執行 `npx astro dev --port 4321 --host 127.0.0.1`。內容 agent 不需要伺服器，場景與頁面 agent 才需要。
5. 暫停時：用 TaskStop 停止 workflow、關閉 4300–4699 埠上的 node 程序，並用 `next-batches.mjs` 重新計算剩餘工作。

> 最近一次暫停：2026-10-09（使用者第三次要求暫停）。所有背景 workflow 都已停止，所有開發伺服器也已關閉。最新狀態請看第 5c 節。
> 繼續時請先讀完這份檔案。

## 1. 專案概要
- **目標**：繁體中文 AI 產業鏈教學網站，內容由淺入深。包含公司資料庫（產品、技術、營收）、大模型特性分析、未來趨勢，每章都有 three.js 3D 互動場景。網站不做測驗。
- **技術**：Astro 7.3（靜態輸出）、three.js r186（原生 TypeScript）、Pagefind 搜尋、建置時產生的 SVG 圖表、TypeScript 6、Playwright 測試。
- **使用者決定**：Astro + three.js、全站繁體中文、最完整的公司範圍（一二三線廠商加新創）、每章一個 3D 主題場景。

## 2. 重要文件
| 文件 | 用途 |
|---|---|
| `research/design/architecture.md` | 主架構設計，包括 schema、路由、課程、財報呈現與驗證 |
| `research/design/scenes3d.md` | 3D 引擎與場景設計 |
| `docs/SEGMENTS.md` | 14 環節的定義與邊界 |
| `docs/SCENES.md` | 23 個場景的契約，包括 id、變體與資料格式 |
| `docs/SCENE-CONTRACT.md` | 場景開發 API，由 3D 核心 agent 撰寫 |
| `docs/CONTENT-GUIDE.md` | 內容範本、MDX 元件、調研規則與暫存區流程 |
| `docs/STYLE-zh-TW.md` | 台灣用語與排版規範 |
| `docs/QA.md` | 測試與檢查指令 |
| `research/scouts/*.json`、`research/critique.json` | 2026-10 產業盤點的原始調研（未完整查證） |

## 3. 已完成 ✅
1. **骨架與規格**：package.json（已安裝所有相依套件）、astro.config、tsconfig（已移除 TS6 棄用的 baseUrl）、`src/schemas/*`、`src/content.config.ts`。
2. **名冊**：
   - `src/data/roster/*.yaml`：14 個環節共 **710 家公司**，其中 99 家為完整檔案。
   - `src/data/curriculum.yaml`：38 篇學習文章。
   - `src/data/models-index.yaml`：47 個模型系列。
   - `src/data/trends-index.yaml`：41 篇趨勢文章。
   - `src/data/glossary-index/*.yaml`：299 個術語。
   - `src/data/benchmarks.yaml`。
3. **財報管線**：
   - `scripts/harvest/fin.ts` 從 stockanalysis.com 與 Yahoo 股市擷取資料，437 家上市公司與 119 家台股月營收全部成功。
   - `scripts/harvest/build-financials.ts` 產生 435 份財務 JSON 初稿，全部通過驗證。
4. **基礎建設**：
   - 設計系統：`src/styles`、`src/layouts`、`src/components/{ui,layout,content}`、`src/lib/{paths,seo,collections}`。
   - 圖表與財務函式庫：`src/components/charts`、`src/lib/{format,fiscal,fx,financial-metrics}`、`src/data/fx`。
   - 3D 引擎：`src/three/core`、`src/three/kit`、`Scene3D.astro`、`/dev/scenes/[id]`、`src/data/geo`。
   - QA 工具：playwright.config、`tests/*`、`scripts/check-*`。
   - `astro check` 結果為 0 錯誤。
5. **檢查腳本**：`scripts/validate-data.ts`、`check-zh.ts`（已修正 OpenCC 誤判上游、占、干等字）、`check-content-rules.ts`、`check-roster.ts`。
6. **已寫入 src/content 的內容（只完成撰寫，尚未經查核 agent 核實）**：
   - glossary 299／299
   - segments 14／14
   - models 46／47（缺 midjourney、runway-gen、kling 這一批中的部分）
   - trends 3／41
   - companies 76／710
   - learn 0／38
   - financials 440
   - pages 0、sources 0

## 4. 未完成 ⏳（依建議順序）
各批次的撰寫完成狀態記錄在 `research/plan/done-agents.json`。**目前沒有任何查核（check）agent 完成。**

| 項目 | 剩餘工作 |
|---|---|
| 內容第一批（c1） | trends 13 批（除 trends-02 以外）、models-14、所有 57 個查核 |
| 內容第二批（c2） | 完整公司檔案 11 批：full-18、21、25、26、27、31、32、34、35、36、37；學習文章 19 批；所有查核 |
| 頁面內容（c0-pages） | `src/content/pages/*.mdx`、`src/data/taiwan/sites.yaml`、`src/data/campuses.yaml`、`src/content/sources/*.yaml` |
| 3D 場景 | 已有 19 個資料夾，但多數 agent 中途失敗，需要逐一檢查是否完整。尚缺 company-globe、roadmap-tunnel、taiwan-map、learn-mountain、embedding-space；所有場景都還沒有審查 |
| 頁面模板 | 6 組頁面家族都已部分寫入 `src/pages/*`，但 agent 中途失敗，需要重跑建置與審查 |
| 內容第三批（c3a、c3b） | 610 家精簡公司檔案（67 批），尚未開始 |
| 整合與 QA | 完整驗證、`astro build`、Pagefind、連結檢查、e2e、axe、場景海報、截圖審查、效能預算 |

## 5. 已知待清理
- `src/content/learn/zz-fixture-pages-learn.mdx`：頁面 agent 留下的測試檔，會造成 1 個驗證錯誤，**必須刪除**。
- `src/pages/dev/zz-foundation-review*.astro`：基礎審查 agent 留下的 3 個測試頁，應刪除。
- `research/staging/content/`：失敗 agent 留下的半成品（companies 4、financials 4、models 1、trends 8），續跑的 agent 會處理，或可直接清空。
- 財務驗證有約 600 個警告，主要是季增減超過 60% 但缺少附註，以及仍為未查證的初稿。這些應由公司 agent 補上。

## 5b. 2026-10-09 繼續後的執行紀錄（第二次暫停）
- 已清除 `zz-fixture` 與 `zz-foundation-review` 測試殘檔，並重新啟動開發伺服器。
- 啟動 3 個 workflow，腳本已加入「接手中斷工作」的說明：
  - 3D 場景：run `wf_3665b258-bcd`。**已手動停止**，16 個 agent 開始過，0 個完成。
  - 頁面模板：run `wf_2d9230ea-da8`。**已手動停止**，6 個 agent 開始過，0 個完成。
  - 頁面內容：run `wf_6918c5c4-bb1`。**撰寫已完成**，查核未完成，已停止。產出包括：
    - `src/content/pages/*.mdx` 7 篇
    - `src/content/sources/*.yaml` 60 份
    - `src/data/taiwan/sites.yaml`
    - `src/data/campuses.yaml`
- 使用者要求暫停，所以停止了所有 workflow。另外關閉了 4321 開發伺服器，以及 agent 自行開在 4500–4605 埠的 13 個孤兒 node 伺服器。
- 再次刪除頁面 agent 重新產生的 `src/content/learn/zz-fixture-pages-learn.mdx`。暫停時全量驗證結果為 0 錯誤（946 個檔案，638 個警告）。
- `research/plan/done-agents.json` 已更新，包含這三個 run 的完成狀態。
- **注意**：3D 場景與頁面模板的檔案目前都只完成一半（`src/three/scenes/*`、`src/pages/*`、`src/components/{home,chain,learn,company,model,trend,taiwan,reference}`）。繼續時應用目前的腳本開新 run，腳本裡已有接手說明。
- 頁面 learn agent 習慣建立 `zz-fixture-*.mdx` 測試檔。建議在 pages-wf.js 加上「測試檔不得放進 src/content，用完必須刪除」的規定。

## 5c. 2026-10-09 第三次繼續（使用者選擇「完整多 agent workflow」）
- 開發伺服器改由桌面 App 管理（`.claude/launch.json` 中的 `astro-dev`），沒有 2 小時的背景時限。
- workflow 腳本已加入規定：測試檔不得放進 `src/content` 或 `src/pages`。
- 第一輪啟動後，使用者再次要求暫停（第三次暫停），兩個 workflow 都已手動停止：
  - 頁面模板：run `wf_4c22c750-b74`，6 個 agent 開始過，0 個完成
  - 3D 場景：run `wf_4bfa1b55-8c7`，16 個 agent 開始過，0 個完成
- 暫停時處理：
  - 用 `preview_stop` 關閉 App 管理的開發伺服器。
  - 停止 13 個孤兒 node 伺服器與 4 個 Playwright 瀏覽器。
  - 全量驗證結果為 0 錯誤（945 個檔案）。
  - `research/plan/done-agents.json` 已更新。
- **繼續時**：
  1. 用 `preview_start`（name 為 `astro-dev`）啟動伺服器。
  2. 用目前的 `pages-wf.js` 與 `scenes-wf.js` 開新 run，腳本已有接手與禁止測試檔的規定，場景的 args 用 `research/plan/scenes-args.json`。
  3. 3D 場景與頁面模板目前仍是前幾輪留下的半成品。

## 5d. 2026-10-15 第四次繼續
- 開發伺服器：`preview_start astro-dev`。
- 使用者要求**減少平行 agent 以降低用量消耗**。因此停止了 `wf_5277c834-a5f` 與 `wf_f3a6c69f-6e6`，並把三個 workflow 腳本（scenes、pages、content）改成用 `limitedPipeline`，以 `args.limit` 控制同時處理的項目數，預設為 2。
- 第一輪執行中（每個 workflow 同時 2 個 agent，總共 4 個）：
  - 頁面模板：run `wf_24f0c538-78c`，args 為 `{"limit":2}`
  - 3D 場景：run `wf_9a30a7ca-540`，args 為 `research/plan/scenes-args-ordered.json`（limit 2，總覽頁的場景排在前面）
- 之後的內容 workflow 也要在 args 加上 `"limit": 2`。
- ✅ **頁面模板完成**（run `wf_24f0c538-78c`，12 個 agent 全數成功）：6 組頁面家族都已建置並經過審查。待整合處理的項目：
  - `src/components/company/FinNotes.astro:57` 有 1 個 TS 錯誤。
  - ProfileLayout 的側欄在 DOM 中排在主欄之前，焦點順序不對。
  - FlowSteps 在 36rem 寬就切成橫排，步驟多時太擠。
  - Card 標題的 CJK 斷行不自然。
  - Scene3D 在鍵盤導覽中缺少「跳過場景」連結。
  - `/glossary/` 約 255 KB gz，超過預算，需要放寬例外。
  - `home.mdx` 與 `chain.mdx` 的導言內容和頁面區塊重複。
  - Microsoft、Amazon、Alphabet 的財務資料缺少 capex 序列。
- **2026-10-15 使用者要求每個 workflow 同時只跑 1 個 agent**。因此停止了 `wf_9a30a7ca-540` 與 `wf_21d2fc55-d86`。停止前的完成狀態：
  - 3D 場景已完成製作與審查 9 個：learn-mountain、company-globe、model-galaxy、roadmap-tunnel、taiwan-map、cloud-globe、attention、gpu-scale、cowos。另外 hbm 已完成製作。
  - 學習文章 learn-01 到 learn-08 共 16 篇已撰寫並查核。
- 目前執行中（每個 workflow limit 1，總共 2 個 agent）：
  - 3D 場景：run `wf_e6fdc628-de8`，args 在 `research/plan/scenes-args-r3.json`，共 12 個場景，其中 hbm 只做審查（`skipBuild`）。
  - 內容：run `wf_669c334d-eae`，args 在 `research/plan/r3-args.json`，共 106 項，從 learn-09 開始。
- 2026-10-16 進度檢查：
  - 3D 場景：hbm、euv-litho、wafer-transistor、network、datacenter、chip-floorplan、train-infer 都已完成製作與審查。energy 已完成製作，但審查 agent 因 API 連線中斷（ECONNRESET）失敗，**需要用 skipBuild 補做審查**。agent-loop 正在審查，physical-ai、embedding-space、scaling-surface 還在排隊。
  - 內容：學習文章 38 篇全部完成撰寫與查核，趨勢文章 trends-01、03、04 也已完成撰寫與查核。
- ✅ **3D 場景 workflow 完成**（run `wf_e6fdc628-de8`）：23 個場景全部建好並審查完畢，只有 energy 的審查因連線中斷失敗。
  - energy 補審查：run `wf_08bab829-518`（skipBuild）。
  - ✅ energy 補審查完成，**23 個 3D 場景全部完成**。
  - 精簡公司檔案曾以 run `wf_e270fdc2-06f` 啟動，但使用者在 2026-10-16 要求**一次只跑一個 workflow**，因此停止。
    - compact-01 已完成撰寫與查核。
    - compact-02 撰寫到一半時被停止。
    - 剩餘清單在 `research/plan/c3-args-remaining.json`，共 66 批。
- **一次只跑一個 workflow（同時 1 個 agent）**，依序執行：
  1. ✅ 內容 r3（run `wf_669c334d-eae`）：142 個 agent 全數成功。
     - 學習文章 38、趨勢 40、模型 47、完整公司 99 都已完成撰寫與查核。
     - 2026-10-17 全量驗證：0 錯誤（1,055 個檔案），已查核的內容檔有 366 份、財報 107 份。
  2. 精簡公司檔案：run `wf_09fe94bd-c6b`，執行中，共 66 批（compact-02 到 compact-67），limit 1。
  3. 整合與 QA
- （已被取代）內容第二輪 r2 原本的規劃：run `wf_21d2fc55-d86`，limit 2，args 在 `research/plan/r2-args.json`。共 114 項，依序為學習文章 19 批、趨勢 13 批、models-14、完整公司 11 批（以上撰寫＋查核），接著是 70 項只需查核的既有內容。`content-wf.js` 新增 `skipWrite` 選項，供只需查核的項目使用。
- 若需要暫停：
  1. 用 TaskStop 停止兩個 workflow。
  2. 用 `preview_stop` 關閉伺服器。
  3. 關閉 4300–4699 埠上的 node 程序與 Playwright 瀏覽器。
  4. 從日誌更新 `research/plan/done-agents.json`。

### 繼續時建議順序（一次最多 2 個主要 workflow）
1. 3D 場景（腳本 `research/plan/workflows/scenes-wf.js`，args 用 `research/plan/scenes-args.json`）＋頁面模板（`pages-wf.js`，沒有 args）
2. 頁面內容查核（續跑 `wf_6918c5c4-bb1`），以及內容第一批（c1）續跑
3. 內容第二批（c2）續跑
4. 第三批：c3a、c3b
5. 整合、建置與 QA

## 6. 如何繼續
1. 啟動開發伺服器（背景執行，timeout 設 2 小時）：`npx astro dev --port 4321 --host 127.0.0.1`
2. **若仍是同一個 Claude 對話（session）**，可以用 resume 續跑，已完成的 agent 會直接使用快取：
   - c1：`Workflow({scriptPath: research/plan/workflows/content-wf.js 對應的 scratchpad 路徑, resumeFromRunId: "wf_e4bbf97b-60a", args: research/plan/c1-args.json})`
   - c2：`resumeFromRunId: "wf_b5a03b28-974"`，args 為 `research/plan/c2-args.json`
   - 3D 場景：`resumeFromRunId: "wf_cbe00821-535"`，args 為 `research/plan/scenes-args.json`（場景 workflow 腳本）
   - 頁面模板：`resumeFromRunId: "wf_ba9a3f0a-368"`（頁面 workflow 腳本，沒有 args）
   - 頁面內容：`resumeFromRunId: "wf_6918c5c4-bb1"`，args 為 `{"run":"c0-pages","searchBudget":4,"items":[{"type":"pages","label":"pages","ids":["pages"]}]}`
3. **若是新的對話**，resume 快取無法跨 session 使用。請用 `research/plan/done-agents.json` 排除已完成的撰寫批次，只把剩下的批次放進 args，再以 `research/plan/workflows/*.js` 重新啟動。已完成撰寫的批次只需要跑查核。
4. 之後執行第三批：`research/plan/c3a-args.json`（34 批）與 `c3b-args.json`（33 批）。
5. **用量提醒**：同時執行 3 個以上 workflow 會很快用完 session 用量（已發生兩次）。建議一次最多 2 個 workflow。查核階段可以考慮對精簡公司檔案改為抽樣查核。

## 7. 重要調研發現（2026-10 現況，內容撰寫時需再核實）
- OpenAI 推出 GPT-6（Astra、Sol、Luna）；Anthropic 推出 Claude Fable 5.1、Opus 5.5、Sonnet 5.5；Google 預覽 Gemini 4 Argon；Meta 改推 Muse 系列，Llama 停止更新；OpenAI 的 Sora 已停止服務。
- SpaceX 於 2026-02 併購 xAI（7 月改名 SpaceXAI），2026-06 上市，2026-08 以 600 億美元收購 Cursor。
- 上市潮：Cerebras（2026-05）、智譜與 MiniMax（2026-01 港股）、宇樹（2026-08 科創板）。
- NVIDIA 以約 200 億美元與 Groq 簽下授權加挖角交易（2025-12）；AMD 收購 World Labs（待完成）。
