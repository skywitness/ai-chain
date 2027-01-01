# 網站更新指南（給維護者與新的 Claude session）

這份文件說明網站完成後如何持續更新。任何新的 Claude Code session 開啟 `C:\dev2` 時，都會透過根目錄的 `CLAUDE.md` 讀到這裡。

> **使用者偏好（必須遵守）**
> - Workflow 數量與 agent 並行數**不設限**（2026-10-22 使用者要求）：可同時跑多個 workflow，`limit` 依工作量設定。若用量吃緊，再把 `limit` 調低。
> - 啟動大型 workflow 前，先向使用者說明規模並取得同意。

---

## 0. 基本觀念

| 項目 | 位置 |
|---|---|
| 資料基準日（全站「今天」） | `src/lib/seo.ts` 的 `DATA_DATE`；`docs/CONTENT-GUIDE.md` 與 `docs/STYLE-zh-TW.md` 開頭的日期；workflow args 的 `asOf` |
| 公司名冊（730 家） | `src/data/roster/<環節>.yaml` |
| 其他名冊 | `src/data/curriculum.yaml`（學習文章）、`models-index.yaml`、`trends-index.yaml`、`glossary-index/*.yaml`、`benchmarks.yaml` |
| 內容 | `src/content/{companies,financials,models,trends,learn,segments,glossary,pages,sources}/` |
| 資料規格 | `src/schemas/index.ts`；寫作規範在 `docs/CONTENT-GUIDE.md` 與 `docs/STYLE-zh-TW.md` |
| 內容 workflow | `research/plan/workflows/content-wf.js`，可撰寫、更新、查核 |
| 產生 workflow 參數 | `scripts/plan/make-update-args.mjs` |
| 財報擷取 | `scripts/harvest/fin.ts`（stockanalysis.com 與 Yahoo 股市）；`scripts/harvest/build-financials.ts` 只產生**新公司**的財報初稿，不覆寫既有檔 |
| 驗證與 QA | `docs/QA.md`；上次的完整結果見 `docs/QA-REPORT.md` |

`content-wf.js` 的每個項目都會跑兩個階段：先由撰寫或更新 agent 處理，再由**獨立的查核 agent** 逐項核對來源並修正，查核通過後狀態設為 `fact-checked`。如果只想查核，在項目加上 `skipWrite: true`，參數產生器對應的選項是 `--check-only`。

---

## 1. 標準更新流程（任何類型都適用）

> `DATA_DATE` 代表「全站完整查核」的日期，只在做完整更新時才往前移。局部更新（例如只更新大模型或新增專題）不要改它；頁尾的「最近更新」會自動取 `src/data/updates.yaml` 第一筆的日期。

1. **決定新的資料基準日**，例如 `2027-01-31`。
2. **更新基準日**：修改 `src/lib/seo.ts` 的 `DATA_DATE`，以及 `docs/CONTENT-GUIDE.md`、`docs/STYLE-zh-TW.md` 開頭提到基準日的地方。
3. **產生參數**：用 `node scripts/plan/make-update-args.mjs …` 產生 `research/plan/update-args.json`，用法見下面各節。
4. **執行 workflow**：以 `research/plan/workflows/content-wf.js` 為 scriptPath，args 為 `update-args.json` 的內容。`limit` 依項目數設定，不設上限。
5. **驗證**：依 `docs/QA.md` §5.0 跑精簡驗證，至少要跑：
   - `npx astro check`
   - `npx tsx scripts/validate-data.ts`
   - `npx tsx scripts/check-zh.ts`
   - `npx tsx scripts/check-content-rules.ts`
   - `npx tsx scripts/check-memory.ts`（有改 `src/data/memory/*.yaml` 時）
   - `npm run build`
   - `npx tsx scripts/check-links.ts`
6. **部署**：本 repo 已設定 GitHub Pages 自動部署。只要 commit 並 push 到 `main`（需經使用者同意），`.github/workflows/deploy.yml` 就會建置並發布到 https://skywitness.github.io/ai-chain/ 。其他平台的部署方式見 `docs/QA-REPORT.md` §6。

如果 workflow 中途中斷（例如用量用完），重新執行相同的參數產生指令即可。查核完成的檔案會更新 `lastVerified` 與 `editorial.status`，可以用來判斷哪些已經做完。新公司的批次則可以用 `node research/plan/next-batches.mjs` 的作法，以磁碟上的檔案是否存在來判斷。

---

## 2. 常見更新類型

### 2.1 每季財報更新（最常見）

公司公布新一季財報後執行。台股月營收也一起更新。分兩步：**A 用程式更新全部公司的數字**（不用 agent），**B 再用 agent 更新一線公司的文字、業務組成與財測**（可以晚一點做，啟動前先說明規模）。

**A. 用程式補上新的季度、年度與月營收**

```bash
# (1) 重新擷取原始資料（Stock Analysis、Yahoo 股市）；用 --only 只抓指定公司
npx tsx scripts/harvest/fin.ts --force
# (2) 下載官方彙總資料到 research/fin-open/（見下表）
# (3) 先看報告（不寫檔），再加 --write 寫進 research/staging/content/financials/
npx tsx scripts/harvest/update-financials.ts --as-of 2027-03-31
npx tsx scripts/harvest/update-financials.ts --as-of 2027-03-31 --write
# (4) 驗證後用 mv 搬進 src/content/financials/；補匯率：npx tsx scripts/fetch-fx.ts
```

| `research/fin-open/` 檔名 | 來源 |
|---|---|
| `L_ci.json`、`O_ci.json` | 台股累計損益表：`https://openapi.twse.com.tw/v1/opendata/t187ap06_L_ci`、`https://www.tpex.org.tw/openapi/v1/mopsfin_t187ap06_O_ci` |
| `L_rev.json`、`O_rev.json` | 台股最新月營收：同上兩個網站的 `t187ap05_L`、`mopsfin_t187ap05_O` |
| `sec_<項目>_CY2026Q3.json` | 美股：`https://data.sec.gov/api/xbrl/frames/us-gaap/<項目>/USD/CY2026Q3.json`。要新一季**和前一季**，項目有 `Revenues`、`RevenueFromContractWithCustomerExcludingAssessedTax`、`RevenueFromContractWithCustomerIncludingAssessedTax`、`GrossProfit`、`OperatingIncomeLoss` |
| `em_cn_is.json` | 中國 A 股累計利潤表：東方財富 `RPT_DMSK_FN_INCOME`，今年到目前為止每一季的 `REPORT_DATE` 合成一個陣列 |

- 程式只新增、不改舊數字。檔案裡最近幾季要和原始資料一致才會接上新的一季；不一致（口徑不同、來源缺季、公司重編）會列在報告的「needs attention」，要逐家讀公司公告處理，或停在上一季。
- 程式會讀取 `research/fin-open/` 裡所有的 `sec_*` 檔；換季時先清掉舊檔，再下載新一季和前一季。
- SEC 的季資料沒有會計年度第四季；這些公司改用全年資料（`…/USD/CY2026.json`）核對全年營收與四季加總。
- 有官方資料的公司會改用官方來源；日、韓、歐洲與港股多半只有 Stock Analysis，會在 `editorial.notes` 註明「只有一個來源」。
- Stock Analysis 的營業利益常把一次性項目排除（例如 Intuitive Surgical 2026Q3 的和解費），和 GAAP 不同時以公司或 SEC 為準。有些日本公司的上半年會被平均拆成兩季，不能直接用。
- 公司把停業部門移出營收時（2026Q3 的 Resonac、Thomson Reuters），新一季不能接在舊口徑後面，要等公司提供重編後的各季數字。

**B. 一線公司的文字、業務組成與財測**

```bash
# 產生參數：一線上市公司（約 93 家，每批 3 家）
node scripts/plan/make-update-args.mjs --type financials-update --as-of 2027-01-31 --tier 1 --listed
# 只更新台股：加上 --region TW；只更新特定公司：--ids tsmc,nvidia,sk-hynix
```

更新 agent 會在 `src/content/financials/<id>.json` 加入新的季度與月份，與公司 IR 核對最新一季，並更新業務組成與財測，再同步公司頁的 keyMetrics、timeline 與「營收表現解讀」。

精簡檔案公司的數字用步驟 A 更新就好；文字建議每半年更新一次，或只挑重點公司更新。

### 2.2 大模型更新（新版本、價格、評測）

```bash
node scripts/plan/make-update-args.mjs --type refresh --collection models --all --as-of 2027-01-31 --focus "new versions since lastVerified, official API pricing, benchmark standings with dates"
```

- 出現**全新的模型系列**時，先在 `src/data/models-index.yaml` 新增 id、title、lab、origin、kind，再用 `--type model --ids <新 id>` 撰寫。
- 新的評測項目要先加到 `src/data/benchmarks.yaml`。
- 模型定位圖（`model-galaxy`）的資料會在建置時自動從模型檔計算，不需要手動修改。

### 2.3 公司動態（融資、IPO、併購、改名）

```bash
node scripts/plan/make-update-args.mjs --type refresh --collection companies --ids openai,anthropic,spacex --as-of 2027-01-31 --focus "funding, valuation, corporate status, latest products"
# 一次更新整個環節：--segment foundation-models --all
```

- 公司**被併購或下市**時，同時修改名冊 `src/data/roster/<環節>.yaml` 的 `status`、`statusNote`、`ownership`，並執行 `npx tsx scripts/check-roster.ts`。
- 公司上市後若要開始有財報：在名冊補上 `listings` 與 `stockanalysis` 路徑，執行 `npx tsx scripts/harvest/fin.ts --only <id>` 與 `npx tsx scripts/harvest/build-financials.ts --only <id>`，再用 `--type financials-update --ids <id>` 核對，並把公司檔的 `hasFinancials` 改為 `true`。

### 2.4 新增公司

1. 在對應環節的 `src/data/roster/<環節>.yaml` 新增條目，格式參考同檔其他公司，必要欄位見 `src/schemas/roster.ts`。執行 `npx tsx scripts/check-roster.ts` 確認沒有錯誤或重複。
2. 上市公司先擷取財報：
   - `npx tsx scripts/harvest/fin.ts --only <id>`
   - `npx tsx scripts/harvest/build-financials.ts --only <id>`
3. 撰寫：`node scripts/plan/make-update-args.mjs --type company-compact --ids <id1>,<id2> --as-of <日期>`。一線大廠改用 `company-full`，並把名冊的 `profile` 設為 `full`。

### 2.5 新增或改寫文章（學習、趨勢、環節）

- **新學習文章**：先在 `src/data/curriculum.yaml` 加入 order、slug、level、track、title、prereqs、scene，再用 `--type learn --ids <slug>`。
- **新趨勢**：先在 `src/data/trends-index.yaml` 加入，再用 `--type trend --ids <id>`。
- **既有文章更新**：`--type refresh --collection trends --all`。也可以用 `--collection learn` 或 `--collection segments`。
- **新術語**：在 `src/data/glossary-index/<分類>.yaml` 加入 id，再撰寫 `src/content/glossary/<id>.yaml`。數量少時直接手寫即可。

### 2.6 定期全站查核（不改內容，只核實）

```bash
node scripts/plan/make-update-args.mjs --type refresh --collection companies --all --check-only --as-of 2027-01-31
```

`/sources/` 頁面的「資料新鮮度」表會列出 `lastVerified` 超過 180 天的條目，`validate-data` 也會對這些條目發出警告。可以依此決定優先更新哪些內容。

### 2.7 圖解、3D 場景或頁面修改

- **2D 圖解**：依 `docs/ILLUSTRATIONS.md` 修改 `src/components/plates/art/<id>.astro`，步驟文字在 `src/three/scenes/<id>/meta.json`。開發頁 `/dev/plates/<id>/` 會列出所有變體。修改後執行 `npx playwright test tests/e2e/plates.spec.ts`。
- **3D 場景**（`cowos`、`hbm`、`gpu-scale`、`wafer-transistor`、`datacenter`）：依 `docs/SCENE-CONTRACT.md` 與 `docs/SCENES.md` 修改 `src/three/scenes/<id>/`。修改後執行場景測試，並重新產生海報：
  ```bash
  npm run test:scene
  npx tsx scripts/capture-posters.ts
  ```
  `research/plan/workflows/scenes-wf.js` 可以用 `skipBuild` 只做審查。
- **頁面**：修改 `src/pages/`、`src/components/`。修改後跑 e2e 與 a11y 測試，見 `docs/QA.md`。

### 2.8 記憶體與儲存專題（`/memory/`）

專題頁的數字全部來自 `src/data/memory/`，頁面只負責計算與呈現：

| 檔案 | 內容 |
|---|---|
| `hbm.yaml`、`dram.yaml`、`nand.yaml`、`storage.yaml` | 各類別的摘要、重點、市場規模、供給與需求、需求結構、供需狀態（`balance`）、市占、價格、產能、擴產與技術路線 |
| `fabs.yaml` | 全球記憶體廠區（產能地圖 `memory-fab-map` 與「廠區一覽」表格） |

格式定義在 `src/schemas/memory.ts`（strictObject，不允許多餘欄位）。頁面由 `src/lib/memory-data.ts` 讀取並驗證，元件在 `src/components/memory/`，場景資料由 `src/lib/scene-data/memory-fabs.ts` 產生。

更新步驟：

1. 先複製到暫存區（例如 `research/staging/memory/dram.yaml`）修改，數字照 `docs/CONTENT-GUIDE.md` §1–2 附來源與存取日期；每個項目的 `src` 要對到同一檔 `sources` 裡的 key，估計值標 `status: estimate`、預測值標 `status: forecast`。
2. 更新檔案的 `asOf` 與 `lastVerified`；`balance` 要有一期涵蓋新的資料日期，頁面的「供需燈號」以及首頁、環節頁、趨勢頁的專題卡片都會自動改用那一期。
3. 驗證暫存檔，通過後再用 `mv` 覆蓋 `src/data/memory/` 的檔案，最後對正式檔再跑一次：
   ```bash
   npx tsx scripts/check-memory.ts research/staging/memory/dram.yaml   # 暫存檔
   npx tsx scripts/check-memory.ts                                      # 全部正式檔
   npx tsx scripts/check-zh.ts src/data/memory/*.yaml
   ```
   `check-memory` 會檢查 schema、公司 id 是否在名冊中、`src` 是否存在、市占加總不超過 100%、需求結構加總約 100%，以及佔位字。
4. 開啟 `/memory/` 檢查燈號、圖表與表格；頁面導讀在 `src/content/pages/memory.mdx`，引用的數字若有變動也要一起更新。

注意：各檔案的來源會合併成頁末的一份清單（同一網址只列一次），所以同一個 key 在不同檔案中應指向同一網址；公司只能用名冊中的 id（名冊外用 `other`）。

### 2.9 財報模型（`/forecast/`、`/memory/phison/`、`/memory/micron/`）

財報模型頁用公開財報與「驅動因子」推估公司的營收、毛利率與 EPS：先比較幾個候選模型在 2025–2026 年的回測誤差（每季只用當時已知的資料），依頁面寫明的規則選一個模型，再以保守、基準、樂觀三種情境推估接下來幾季與全年，並和公司自己的財測對照。頁面只負責呈現，數字全部來自資料檔與模型程式。

- **財報模型專題** `/forecast/`（`src/pages/forecast/index.astro`）：說明做法與「是／不是」，依產業鏈列出所有模型頁的卡片（下一季基準情境與區間、選定模型與回測誤差、資料日期）。卡片只會出現在模型檔存在的公司，新公司的模型完成後會自動出現。
- **公司頁** `/forecast/<公司>/`（`src/pages/forecast/[company].astro`，台積電、聯發科、輝達、SpaceX、特斯拉、Anthropic）與記憶體專題的兩個子頁 `/memory/phison/`、`/memory/micron/`（`src/pages/memory/[company].astro`）。
- **公司設定**（名稱、標題、H1、摘要期間、幣別與 EPS 口徑、頁面路徑、環節、回測說明文字）集中在 `src/lib/forecast-config.ts` 的 `FC_META`；讀取與驗證在 `src/lib/forecast-data.ts`。
- `/memory/` 的「財報模型」段落、各公司檔案頁 `/companies/<公司>/` 的財報模型卡片會自動連到有模型的頁面。

| 檔案 | 內容 | 誰來改 |
|---|---|---|
| `src/data/memory/forecast/market-prices.yaml` | TrendForce 的 NAND／DRAM 合約價季變化（含季初預測與區間）、現貨價、產業營收；記憶體相關模型共用 | 手動（附來源） |
| `src/data/memory/forecast/phison-inputs.yaml`、`micron-inputs.yaml` | 群聯、美光的季財報、月營收、年報、財測、事件（`companyInputs`） | 手動（附來源） |
| `src/data/forecast/<公司>-inputs.yaml` | 台積電、聯發科、輝達、SpaceX、特斯拉、Anthropic 的季財報、月營收、財測（`quarters[].guidance`）、事件（`companyInputs`） | 手動（附來源） |
| `src/data/forecast/<公司>-drivers.yaml` | 公司特有的驅動因子序列：製程與平台比重、交車量、用戶、算力、匯率、財測序列……（`companyDrivers`，`category` 用來分組顯示） | 手動（附來源） |
| `<公司>-model.json`（兩個資料夾） | 候選模型、參數、回測、三種情境、敏感度與限制（`modelOutput`） | **只能由 `scripts/models/<公司>.ts` 產生，不要手改** |

格式在 `src/schemas/forecast.ts`（strictObject，不允許多餘欄位）；模型程式是 `scripts/models/<公司>.ts`（匯出 `buildModel(inputs, prices, drivers)`；共用函式 `scripts/models/lib.ts` 不要改，公司專用的放在 `<公司>-lib.ts`）。共用元件在 `src/components/memory/forecast/`（摘要卡、回測、情境表…）與 `src/components/forecast/`（驅動因子表、推算序列表、財測對照、通用的「一分鐘看懂」）；公司專屬段落放在 `src/components/forecast/<公司>/`（見下方「公司專屬段落」），群聯與美光的在 `src/components/memory/forecast/phison/`、`micron/`。

什麼時候更新：每季財報與法說會（台積電、聯發科約 1、4、7、10 月；輝達約 2、5、8、11 月；特斯拉、SpaceX 約 1、4、7、10 月；Anthropic 上市後依公司公布季報的時間；群聯約 3、5、8、11 月；美光約 3、6、9、12 月）；台股每月 10 日前後公布月營收；特斯拉每季初公布交車與儲能部署；TrendForce 每季季末公布合約價的估計與下一季預測。

TrendForce 新聞稿的**附表是圖片**，內文不一定寫出全部季度：更新合約價時要開啟圖檔核對（2026-12 就漏看過 NAND 2027Q2 的季減 0–5%）。群聯與美光的情境對預測區間取哪一端，寫在 `scripts/models/phison.ts` 的 `RANGE_RULE`、`ASSUMED_QOQ` 與 `scripts/models/micron.ts` 的 `SCENARIOS`、`EDGE_2027`；兩個檔案的 NAND 路徑要一致。

更新步驟（每家公司都一樣）：

1. 把該公司的檔案複製到暫存區（例如 `research/staging/data/forecast/`；群聯、美光連同 `market-prices.yaml` 複製到 `research/staging/memory/forecast/`），在暫存區修改輸入檔：新增季度（`quarters` 要連續、不跳季）、月營收、驅動因子的新資料點（估計標 `status: estimate`、預測 `forecast`、公司財測 `guidance`，區間寫在 `low`／`high`）、事件與 `sources`；每個數字都要有 `src` 與存取日期（`docs/CONTENT-GUIDE.md` §1–2）。更新 `asOf` 與 `lastVerified`。
2. 在暫存區重跑模型，再驗證：
   ```bash
   npx tsx scripts/models/<公司>.ts --dir research/staging/data/forecast
   npx tsx scripts/check-forecast.ts --dir research/staging/data/forecast
   npx tsx scripts/check-zh.ts research/staging/data/forecast/*
   ```
   （群聯、美光把 `--dir` 換成 `research/staging/memory/forecast`。）預測期移動時（新一季財報公布），模型程式裡的回測期、預測期與情境假設也要跟著改（`TRAIN`、`TEST` 與各情境的路徑），並重新檢查選模結果與 `summary`、`limitations` 的文字。
3. 通過後用 `mv` 覆蓋正式檔（`src/data/forecast/` 或 `src/data/memory/forecast/`），對正式檔再跑一次：
   ```bash
   npx tsx scripts/check-forecast.ts        # 所有公司：schema、來源 key、季度連續，並重跑模型確認 JSON 可重現
   npx astro check
   ```
4. 檢查頁面文字：大部分文字由資料計算，跟期間有關的設定在 `src/lib/forecast-config.ts` 的 `FC_META`（`summaryQuarters` 預測摘要的季數、`historyFrom` 歷史圖表與驅動因子表的起點、`backtest.known` 回測代入了什麼）。群聯、美光另有幾處寫在元件裡：`src/components/memory/forecast/micron/MicronPriceCost.astro`（財測隱含的成本墊高說明）、`micron/MicronCapacity.astro`（資本支出展望）、`micron/MicronVolume.astro`（週數說明）；可用 `grep -rn "FY202\|202[5-8]" src/components/memory/forecast src/components/forecast src/pages/memory src/pages/forecast` 找出來。
5. 開啟 `/forecast/`、該公司的頁面與 `/companies/<公司>/` 檢查預測摘要、圖表與表格。建置時若有 `[forecast] … citation … is not in the page's source list` 的警告，表示元件引用了 `pageSourceKeys()` 沒有收集的來源：通用來源（模型的 `sourceKeys`、模型文字裡的 key、`historyFrom` 之後的季度與財測、頁面區間內的驅動因子點）在 `src/lib/forecast-data.ts` 補；公司段落額外引用的 key 寫在 `src/components/forecast/<公司>/sources.ts`。

公司的財測要出現在「預測摘要」與「各期預測」，模型程式要把它寫進 `parameters`，名稱以期間開頭：`2026Q4 財測：營收中值`（或 `2027Q1 營收財測中值`，數值為百萬；`note` 寫區間「2,101–2,218 億元」、「± 3 億美元」或以中值百分比表示的「± 2%」（輝達），以及全形括號內的來源 key「（tr-q3-2026）」）、`2026Q4 財測：毛利率中值`、`2026Q4 財測：EPS…`（美光是 `財測：非 GAAP 毛利率`、`財測：非 GAAP EPS`）。過去各季的財測寫在 `quarters[].guidance`，回測段落會自動列出「和公司自己的財測比較」。模型參數裡沒有財測時，`nextGuidance()` 會改讀驅動因子檔的 `guidance-revenue`（或 `guidance-revenue-usd` 乘上 `fx-guidance`，例如台積電以美元給財測）與 `guidance-gross-margin` 序列在該期的點，頁面會註明換算方式。

#### 新增一家公司的財報模型

1. 名冊（`src/data/roster/`）裡要已有這家公司；在 `src/schemas/forecast.ts` 的 `FORECAST_COMPANIES` 加上它的 id。
2. 在 `src/lib/forecast-config.ts` 的 `FC_META` 加一筆（`topic: 'forecast'`、`path: '/forecast/<id>/'`、`segment`、名稱與標題、幣別、`summaryQuarters`、`historyFrom`、各指標的口徑標籤、`backtest` 的說明文字、`basicsTitle`、`descLead`；會計年度不是日曆年的公司加 `fyStartMonth`，例如輝達 2）。
3. 依上面的步驟在暫存區建立 `<id>-inputs.yaml`、`<id>-drivers.yaml`，寫 `scripts/models/<id>.ts`（匯出 `buildModel(inputs, prices, drivers)`，用 `--dir` 讀暫存區、寫出 `<id>-model.json`），以 `npx tsx scripts/check-forecast.ts --dir research/staging/data/forecast` 驗證後 `mv` 進 `src/data/forecast/`。
4. 模型檔一存在，`/forecast/<id>/` 頁面、專題卡片與公司檔案頁的連結就會自動出現；沒有公司專屬段落時，頁面會用通用內容（模型摘要、驅動因子表、營收與利潤率圖、推算序列表）。
5. 需要時加上公司專屬段落（下一節），再跑 `npx astro check`、`npx tsx scripts/check-forecast.ts`、`npx tsx scripts/check-zh.ts` 並在開發伺服器檢查桌機與手機、淺色與深色。

#### 公司專屬段落（`src/components/forecast/<id>/`）

檔名就是登記方式（`src/components/forecast/registry.ts` 以 glob 自動載入），沒有的檔案不會顯示任何東西，頁面改用通用內容：

| 檔案 | 位置 | 說明 |
|---|---|---|
| `Basics.astro` | 「一分鐘看懂」 | 頁面已有 H2（`FC_META.basicsTitle`），元件放下面的內容；取代通用的模型摘要 |
| `Drivers.astro` | 「驅動因子」最上面 | 最能說明問題的圖表；有這個檔案時，通用的全部驅動因子表會收進下方的「全部驅動因子序列」折疊區 |
| `Volume.astro` | 「數量與營收」最上面 | 取代通用的營收與利潤率圖；模型推算序列表移到折疊區 |
| `Method.astro`、`Backtest.astro`、`Scenarios.astro` | 各段落的末尾（`Method` 在參數表之前） | 補充說明 |
| `sources.ts` | — | `export function sourceKeys(b: FcBundle): string[]`：段落額外引用、預設來源清單沒有的 key |

每個元件只收一個 prop `b`（`FcBundle`：`b.inputs`、`b.drivers`、`b.model`、`b.meta`、`b.sourceByKey`），標題從 h3 開始，引用用 `src/components/memory/forecast/FcCite.astro`，圖表用 `src/components/charts/` 與 `src/components/memory/forecast/QuarterBars.astro`；估計、預測與財測要標示清楚，不寫目標價或買賣建議。

### 2.10 「最近更新」頁、RSS 與公司分享圖

- **`/updates/` 與 `/rss.xml`**（`src/lib/updates.ts`）分兩部分：
  - **本站更新**：手動寫在 `src/data/updates.yaml`（格式見 `src/schemas/updates.ts`）。**每次上線都在最上面加一筆**：`id`（上線後不要改，RSS 用它辨識）、上線日期、`kind`（`data` 資料更新／`feature` 新功能）、標題、摘要、相關頁面。格式錯誤會讓建置失敗。
  - **近期產業大事**：自動取自各公司頁 `timeline` 裡有完整日期、有來源、而且日期不晚於該頁 `lastVerified` 的事件（以最新一則往前 45 天）。不用另外維護，更新公司頁就會出現；首頁另外列出一線公司的最新 5 則。
- **公司分享圖** `/og/companies/<id>.jpg`：建置時由 `src/lib/og-card.ts` 依名冊資料產生（名稱、代號、環節、角色），不放進 repo。部署時由 `.github/workflows/deploy.yml` 安裝 `fonts-noto-cjk` 提供繁中字型；本機建置使用系統的 Noto Sans TC 或微軟正黑體。
- 檢查：`tests/e2e/updates.spec.ts`。

---

### 2.11 「AI 工具」與「資安」專題（`/tools/`、`/security/`）

| 檔案 | 內容 |
|---|---|
| `src/data/tools/<id>.yaml` | 一個工具一個檔：價格、台灣能不能用、能碰什麼、哪些動作會先問、harness 零件、資安事件（格式 `src/schemas/tools.ts`） |
| `src/data/open-source-projects.yaml` | `/tools/` 頁「更多開源專案」表格，每個專案一行，不另開頁面 |
| `src/data/security/categories.yaml` | 資安產業的九種分工與收錄的公司 |
| `src/data/security/market.yaml`、`deals.yaml` | 全球與台灣市場規模（各機構口徑不同，不可畫成同一條線）、併購 |
| `src/data/security/incidents.yaml` | AI 工具與 Agent 的資安事件；`evidence` 要分清楚真實事件、研究示範與曝險 |

- 工具變化很快，**建議每月檢查一次**：價格、方案、推出地區、是否改名或停止。查證後更新 `asOf` 與 `lastVerified`；查不到的欄位寫 `unconfirmed`，不要猜。
- `released` 是首次公開的日期（含預覽版），`status` 是**現在**的狀態：`preview` 預覽、`beta` 測試版、`ga` 正式版、`maintenance` 維護模式（還能用，但不再開發或不保證修補）、`retired` 已停止。中間的轉換日期寫在 `statusNote`。
- 開源工具：`openSource.stars` 用 GitHub API 讀取並更新 `starsAsOf`；授權要讀 LICENSE 原文，fair-code 或加了條件的授權 `osiApproved` 填 `false`。星數只代表熱門程度，不代表品質或安全。
- 新增工具：複製一個現有檔案改寫，`order` 接在最後，頁面 `/tools/<id>/` 會自動產生。開發商在名冊中時填 `maker.company`，公司頁會自動列出這個工具。
- 新增資安公司：先照 §2.4 加進名冊與公司頁，再加到 `categories.yaml` 的 `companies`。
- 文章在學習路徑的「資安線」與「模型線」（`src/data/curriculum.yaml`），更新方式同 §2.5。資安內容只寫防護，不放可以直接拿去攻擊的字串或步驟。
- 驗證：`npx tsx scripts/check-topics.ts`（可加檔案路徑檢查暫存檔）。

### 2.12 「開源模型」專題（`/models/open/`）

| 檔案 | 內容 |
|---|---|
| `src/data/open-models/families/<id>.yaml` | 一個模型系列一個檔：分支、每個版本的特性與授權、限制、別人做的版本（格式 `src/schemas/open-models.ts`） |
| `src/data/open-models/media.yaml` | 圖像、語音與音樂的開源模型 |
| `src/data/open-models/video.yaml` | 影片模型：五類（生成、人物、修改、放大修復、可操控的世界），每個模型的顯示記憶體、生成時間、授權與分支 |
| `src/data/open-models/machines.yaml` | 機器規格與台灣售價、建議配置、實測速度、租 GPU 與 API 價格、電費 |
| `src/data/open-models/servers.yaml` | B300、GB300 等資料中心機器：規格、價格、租金、實測速度與型號說明 |
| `src/data/open-models/hf.json` | 檔案大小、下載次數、授權標籤。**由腳本產生，不要手改** |

- 頁面：首頁 `/models/open/`、每個系列 `/models/open/<id>/`、全部版本 `/models/open/compare/`、買什麼機器 `/models/open/hardware/`、AI 伺服器 `/models/open/servers/`、影片模型 `/models/open/video/`。`/models/<id>/` 也會自動多出「可以下載的版本」一段（系列檔有填 `model` 時）。
- 「需要多少記憶體」「裝得下哪些機器」全部由 `src/lib/open-models.ts` 用檔案大小計算，不要手寫。機器分級在同一個檔案的 `TIERS`。
- 檔案裡有一部分可以留在 SSD（例如 Qwen4、DeepSeek V4.1、Hy4.1 的查詢表）時，在版本填 `offloadGB`，並在 `traits` 寫明來源；計算記憶體時會扣掉。
- 專門用途的版本要填 `task`（寫程式 `code`、文件辨識 `docs`、搜尋 `embed`、翻譯 `translate`、語音 `speech`、操作電腦 `computer`、審查 `guard`、醫療 `medical`、研究 `research`）。「依你的機器找模型」只列一般模型（不填）與 `code`；AA 指數 10 分以上的排前面，其餘依近 30 天下載次數。
- 實測速度（`speeds`）只收單一使用者、沒有開推測解碼的數字；廠商自測的要在 `note` 註明。
- 有新模型時：複製一個現有系列檔改寫（或在系列檔加一個 `variants` 項目，舊版改成 `status: older`），再執行 `npx tsx scripts/harvest/open-models.ts --as-of <今天> --missing` 補檔案大小。不加 `--missing` 會重抓全部，用來更新下載次數。
- 機器價格變動很快，**建議每月檢查一次**：原價屋 `evaluate.php`、Apple 台灣購買頁。更新 `priceTWD`、建議配置的 `parts` 與 `asOf`，總價會自動加總。
- 影片模型更新很快，**建議每月檢查一次**：看 Hugging Face 的 text-to-video、image-to-video、video-to-video 熱門清單。`vram` 與 `speed` 只填文件寫明的數字，並寫清楚條件；舊款改成 `status: previous`。不收成人向與換臉專用的模型。
- 伺服器價格沒有官方定價：`price.kind` 分成 `listing`（經銷商標價）與 `estimate`（估計），`note` 要寫出處。每小時租金直接讀 RunPod、Lambda、Nebius、CoreWeave 的價目頁。能跑哪些模型由 `serverFit` 計算，不要手寫。
- 不收錄「uncensored」「abliterated」這類移除安全限制的版本。
- 驗證：`npx tsx scripts/check-open-models.ts`（`--dir` 改查暫存區，`--only` 只查指定檔案）。它會比對參數、授權與日期是否和 Hugging Face 一致。

### 2.13 「機器人」與「自駕車」專題（`/robots/`、`/driving/`）

兩個專題用同一套架構：資料在 YAML，格式分別是 `src/schemas/robots.ts`、`src/schemas/driving.ts`（共用的部分在 `src/schemas/topic-kit.ts`），讀取在 `src/lib/robots.ts`、`src/lib/driving.ts`、`src/lib/topic-kit.ts`，共用元件在 `src/components/topic/`。

| 檔案 | 內容 | 頁面 |
|---|---|---|
| `src/data/robots/catalog/*.yaml` | 每台機器人的規格、現況、價格（外國人形、中國人形、其他種類各一檔） | `/robots/compare/` |
| `src/data/robots/parts.yaml` | 十種零件、成本估計、台灣廠商進度 | `/robots/parts/` |
| `src/data/robots/brains.yaml` | 機器人模型、運算板、模擬器與資料集 | `/robots/brains/` |
| `src/data/robots/work.yaml`、`market.yaml` | 實際使用的地點；市場、募資、大事、安全 | `/robots/` |
| `src/data/robots/start.yaml` | 買得到的機器人與套件、建議組合 | `/robots/start/` |
| `src/data/robots/future.yaml` | 時程、預測、關卡、過去的預測、三種走法 | `/robots/future/` |
| `src/data/driving/services.yaml` | 營運者與城市（無人計程車、卡車、送貨、巴士、礦區） | `/driving/robotaxi/` |
| `src/data/driving/cars.yaml` | L0–L5、各家輔助駕駛、台灣能不能用 | `/driving/cars/` |
| `src/data/driving/tech.yaml` | 感測器、晶片、模型、成本、台灣廠商 | `/driving/tech/` |
| `src/data/driving/safety.yaml`、`market.yaml` | 統計、事故、法規；市場、募資、大事 | `/driving/safety/`、`/driving/` |
| `src/data/driving/future.yaml` | 同機器人 | `/driving/future/` |

- **建議每月檢查一次**：`services.yaml` 的城市階段與每週趟數、`work.yaml` 的使用地點、`cars.yaml` 的台灣開放情形；每季檢查價格、市場與 `future.yaml`。
- 「現況」與「階段」從嚴認定：展示影片、簽約與宣布都不算在工作或在營運；城市只有在車上沒有安全員、一般人叫得到時才填 `driverless`。
- 規格只填原廠公布的數字，沒公布就不填。公司的目標價填 `target`、外界估計填 `estimate`，不要填成定價。
- `future.yaml` 的時程到期後：做到了就從 `roadmap` 移除；沒做到、且是有名的承諾，移到 `missed` 並寫結果。各機構的預測算法不同，每份一筆，不要合併或平均。
- 來源代號只在同一個檔案裡有效；頁面會自動合併、去掉重複網址並重新編號。
- 外幣價格用 `src/data/fx/usd-rates.json` 最新一個月的匯率換算，不用手寫台幣。
- 公司頁會自動出現「在機器人專題」「在自駕車專題」的連結（`src/lib/topic-mentions.ts`），前提是 `company` 填名冊裡的 id。
- 插畫在 `src/components/topic/topic-art.ts`，用程式畫，不用圖檔。
- 不收錄武裝或軍用的機器人。
- 驗證：`npx tsx scripts/check-robots.ts`、`npx tsx scripts/check-driving.ts`（`--dir research/staging/robots` 改查暫存區，`--only parts,brains` 只查指定檔案）。

### 2.14 「AI 伺服器供應鏈」專題（`/servers/`）

架構與機器人、自駕車專題相同（§2.13）：格式在 `src/schemas/servers.ts`，讀取在 `src/lib/servers.ts`，專用元件在 `src/components/servers/`，插圖在 `src/components/topic/server-art.ts`。

| 檔案 | 內容 | 頁面 |
|---|---|---|
| `src/data/servers/racks.yaml` | 每一種機櫃系統、各家晶片藍圖 | `/servers/racks/` |
| `src/data/servers/parts.yaml` | 十三種零件與供應商、成本估計、L1–L12 組裝步驟 | `/servers/parts/` |
| `src/data/servers/tech.yaml` | 液冷、800V、光學、互連、封裝、電路板：現況、做法、廠商、反方觀點 | `/servers/tech/` |
| `src/data/servers/market.yaml` | 出貨、市場、市占、大事、台灣；`revenue` 是月營收表的公司分組 | `/servers/` |
| `src/data/servers/future.yaml` | 時程、預測、關卡、過去的承諾 | `/servers/future/` |

- **台灣廠商的月營收不用另外更新**：數字在建置時由 `src/content/financials/` 計算，更新月營收（§2.1）後會自動換成新月份。
- 每季檢查 `racks.yaml` 的現況（已發表 → 剛出貨 → 量產）、`tech.yaml` 的滲透率與產能、`market.yaml` 的出貨與市占。GTC、Computex、OCP 之後檢查晶片藍圖。
- 買一台或租一台的價格與速度寫在開源模型專題的 `src/data/open-models/servers.yaml`，這裡不要重複。
- 驗證：`npx tsx scripts/check-servers.ts`（`--dir research/staging/servers`、`--only racks,parts`）。

### 2.15 「行事曆」（`/calendar/` 與首頁的「接下來看什麼」）

行事曆從四個地方收集未來的日期（`src/lib/calendar.ts`）：

1. `src/data/calendar/money.yaml`（財報、月營收、上市與併購）與 `industry.yaml`（展覽、產品、法規、判決）。格式見 `src/schemas/calendar.ts`。
2. AI 伺服器、機器人、自駕車專題 `future.yaml` 的 `roadmap`。
3. 趨勢文章 `milestones` 裡 `status: expected` 的項目。

- **同一個日期只寫在一個地方**：專題與趨勢已經有的，不要再寫進 `src/data/calendar/`。
- 過去的日子在建置時不會列出，網站放著沒更新時也會由頁面自動藏起來，所以舊項目可以留到下次整理再刪。
- 公司公布正式日期後，把 `certainty: expected` 改成 `confirmed`，並刪掉 `dateNote` 的推估說明。
- **建議每月補一次**：下一季的財報日期通常在前一個月公布。
- 驗證：`npx tsx scripts/check-calendar.ts`。

### 2.16 合併文章（避免內容重複）

每個主題只有一個主頁，對照表在 `docs/CONTENT-GUIDE.md` §7。要把一篇文章併入另一頁時：

1. 把還有用的內容寫進主頁（走暫存區），刪掉舊的 `.mdx`。
2. 從 `src/data/trends-index.yaml` 或 `src/data/curriculum.yaml`（文章與 `paths`）拿掉舊 id，並在 `src/data/merged.json` 加一行「舊 id → 新網址」，舊網址會自動轉到新頁面。
3. 把其他檔案裡指向舊 id 的 `<TrendLink>`、`<LearnLink>`、`relatedTrends`、`relatedLearn` 改掉；`validate-data` 會列出漏改的。
4. 首頁精選（`src/components/home/home-data.ts`）、趨勢時間軸的旗標（`src/components/plates/roadmap-tunnel.ts`）與圖解連結若用到舊 id 也要改。

## 3. 給新 session 的指令範本（直接貼上）

> 請讀 `CLAUDE.md` 與 `docs/UPDATING.md`，把網站的資料基準日更新為 2027-01-31，執行 §2.1 的每季財報更新（一線上市公司），完成後跑 `docs/QA.md` §5.0 的精簡驗證並回報。

> 請依 `docs/UPDATING.md` §2.2 更新所有大模型的版本、價格與評測到 2027-01-31，完成後驗證並建置。

> 請依 `docs/UPDATING.md` §2.4 新增以下公司到產業鏈資料庫：○○○（環節：△△）、□□□（環節：▽▽），撰寫並查核後驗證。

> 請依 `docs/UPDATING.md` §2.6 對 foundation-models 環節的公司做一次只查核不改寫的全面查核。

> 請依 `docs/UPDATING.md` §2.8 把記憶體與儲存專題的資料（`src/data/memory/*.yaml`）更新到 2027-01-31，跑 `scripts/check-memory.ts` 後檢查 `/memory/` 頁面並回報。

> 請依 `docs/UPDATING.md` §2.9 把群聯與美光財報模型的輸入（`src/data/memory/forecast/`）更新到最新一季財報與 TrendForce 合約價，經暫存區重跑 `scripts/models/phison.ts`、`scripts/models/micron.ts` 與 `scripts/check-forecast.ts`，再檢查 `/memory/phison/`、`/memory/micron/` 並回報回測誤差的變化。

> 請依 `docs/UPDATING.md` §2.9 把台積電的財報模型（`src/data/forecast/tsmc-*`）更新到最新一季財報、月營收與下一季財測，經暫存區重跑 `scripts/models/tsmc.ts` 與 `scripts/check-forecast.ts`，再檢查 `/forecast/tsmc/` 與 `/forecast/` 並回報回測誤差與預測的變化。

---

## 4. 注意事項

- **暫存區**：所有內容變更都要先寫在 `research/staging/content/…`，通過驗證後再用 `mv` 搬進 `src/content/`，避免讓開發伺服器讀到壞檔。workflow 的 agent 已內建這條規則。
- **WebSearch 額度很少**：每個 workflow 共用約 200 次搜尋。agent 主要使用 WebFetch 讀一手來源，例如 IR、SEC、MOPS、官方定價頁、Hugging Face、Wikipedia。
- **測試殘檔**：不可在 `src/content` 或 `src/pages` 留下測試檔，例如 `zz-*`。
- **用量**：大型更新（例如全部 730 家公司）會消耗大量用量。請分批進行；若接近用量上限，可調低 `limit`。中斷後重新產生參數即可接續。
- **暫停**：要暫停時，用 TaskStop 停止 workflow，並關閉 4300–4699 埠上 agent 自行啟動的 node 開發伺服器。
