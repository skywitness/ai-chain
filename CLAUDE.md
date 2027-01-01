# AI 產業鏈全景（C:\dev2）

繁體中文（台灣用語）的 AI 產業鏈教學網站，以 Astro 7.3 靜態輸出製作，圖解以 2D 插畫（SVG）為主，另有 5 個 three.js r186 互動 3D 場景。網站已在 2026-10-20 完成，資料基準日是 `src/lib/seo.ts` 的 `DATA_DATE`。

- 內容規模：14 個產業鏈環節、730 家公司（99 家完整檔案含財報）、49 個模型系列、23 篇趨勢、41 篇學習文章、320 個名詞、22 個 AI 工具、21 張 2D 圖解與 5 個 3D 場景（2026-12-23 全站改版），以及記憶體與儲存專題 `/memory/`（2026-10-23 加入）。
- 記憶體專題的資料在 `src/data/memory/*.yaml`（格式見 `src/schemas/memory.ts`），更新方式見 `docs/UPDATING.md` §2.8。
- 記憶體專題有兩個財報模型子頁：`/memory/phison/`「群聯財報模型」與 `/memory/micron/`「美光財報模型」（路由 `src/pages/memory/[company].astro`，元件 `src/components/memory/forecast/`）。輸入在 `src/data/memory/forecast/*.yaml`，模型結果 `*-model.json` 由 `scripts/models/<公司>.ts` 產生、不要手改（格式見 `src/schemas/forecast.ts`），更新方式見 `docs/UPDATING.md` §2.9。
- 財報模型專題 `/forecast/`「財報模型」（2026-11-17 加入，導覽列「財報模型」）：專題首頁 `src/pages/forecast/index.astro` 列出所有模型頁（含群聯、美光），公司頁 `/forecast/<公司>/`（`src/pages/forecast/[company].astro`：台積電、聯發科、輝達、SpaceX、特斯拉、Anthropic；有模型檔才產生頁面）。資料在 `src/data/forecast/<公司>-inputs.yaml`、`<公司>-drivers.yaml`（驅動因子）與 `<公司>-model.json`（由 `scripts/models/<公司>.ts` 產生、不要手改）；每家公司的標題、期間與口徑設定在 `src/lib/forecast-config.ts`（`FC_META`），讀取在 `src/lib/forecast-data.ts`，公司專屬段落放在 `src/components/forecast/<公司>/`（`Basics`、`Drivers`、`Volume`…，見 `src/components/forecast/registry.ts`）。更新與新增公司見 `docs/UPDATING.md` §2.9。
- 「AI 工具」`/tools/`（每個工具一頁 `/tools/<id>/`）與「資安」`/security/` 專題（2026-12-24 起製作）：資料在 `src/data/tools/*.yaml`、`src/data/security/*.yaml`（格式見 `src/schemas/tools.ts`、`src/schemas/security.ts`），讀取在 `src/lib/tools-data.ts`、`src/lib/security-data.ts`，用 `npx tsx scripts/check-topics.ts` 驗證；harness、Skill 與資安文章在學習路徑。更新方式見 `docs/UPDATING.md` §2.11。
- 「開源模型」專題 `/models/open/`（2026-12-31 加入，放在「大模型」底下）：每個系列一頁 `/models/open/<id>/`、全部版本比較表 `/models/open/compare/`、買什麼機器 `/models/open/hardware/`、B300 與 GB300 等伺服器 `/models/open/servers/`、影片模型 `/models/open/video/`。資料在 `src/data/open-models/`（系列檔、`media.yaml`、`video.yaml`、`machines.yaml`、`servers.yaml`，以及腳本產生的 `hf.json`），格式見 `src/schemas/open-models.ts`，讀取與記憶體計算在 `src/lib/open-models.ts`。更新方式見 `docs/UPDATING.md` §2.12。
- 「機器人」`/robots/` 與「自駕車」`/driving/` 專題（2027-01-01 加入，各 6 頁，都有「未來發展」頁）：資料在 `src/data/robots/`、`src/data/driving/`，格式見 `src/schemas/robots.ts`、`src/schemas/driving.ts`（共用 `topic-kit.ts`），共用元件在 `src/components/topic/`。更新方式見 `docs/UPDATING.md` §2.13。導覽列的專題（AI 伺服器、機器人、自駕車、資安、記憶體、財報模型、行事曆）收在「專題」選單，設定在 `src/lib/paths.ts` 的 `NAV`。
- 「AI 伺服器供應鏈」專題 `/servers/`（2027-01 加入，5 頁：總覽、每一代機櫃、零件與供應商、正在換的六件事、未來發展）：資料在 `src/data/servers/`，格式見 `src/schemas/servers.ts`，讀取在 `src/lib/servers.ts`，台灣廠商月營收由 `src/content/financials/` 計算。更新方式見 `docs/UPDATING.md` §2.14。
- 「行事曆」`/calendar/`（2027-01 加入，首頁也有「接下來看什麼」）：自動收集各專題時程與趨勢里程碑，其餘寫在 `src/data/calendar/`。更新方式見 `docs/UPDATING.md` §2.15。
- **每個主題只有一個主頁**（2027-01 使用者要求減少重複）：對照表在 `docs/CONTENT-GUIDE.md` §7；已併入其他頁面的文章列在 `src/data/merged.json`，舊網址會轉址，不要再用那些 id。
- 「最近更新」`/updates/` 與 RSS `/rss.xml`（2026-12-23 加入）：本站更新寫在 `src/data/updates.yaml`（**每次上線都要加一筆**），近期產業大事自動取自公司頁的 `timeline`；公司分享圖 `/og/companies/<id>.jpg` 在建置時產生。說明見 `docs/UPDATING.md` §2.10。
- 完成狀態與歷程見 `PROGRESS.md`；驗證結果、已知限制與部署方式見 `docs/QA-REPORT.md`。

## 要更新網站時

**先讀 `docs/UPDATING.md`。** 裡面有每季財報、大模型、公司動態、新增公司、文章與全站查核的完整步驟，以及可直接使用的指令範本。

## 使用者偏好（必須遵守）

- Workflow 數量與 agent 並行數**不設限**（2026-10-22 使用者要求）：可同時跑多個 workflow，args 的 `limit` 依工作量設定（例如等於項目數）。
- 啟動大型 workflow 前，先說明規模並取得同意。
- **測試從簡、少占電腦資源**（2026-12-25 使用者要求，網站主要是自己看）：
  - 只改內容：跑相關的資料檢查、建置與連結檢查，不跑瀏覽器測試。
  - 改版面或程式：另跑精簡測試 `ROUTES_FROM=quick`，只看受影響的頁面，用預設的 2 個瀏覽器。
  - 完整測試（全部頁面、無障礙、3D 場景）只在全站改版或使用者要求時才跑，先說明規模。
  - 重的工作不要同時跑；用完就關掉開發與預覽伺服器。
- 所有網站內容都使用繁體中文（台灣用語），回覆使用者也用繁體中文。

## 重要文件

| 文件 | 用途 |
|---|---|
| `docs/UPDATING.md` | 更新流程 |
| `docs/CONTENT-GUIDE.md` | 內容範本、MDX 元件、調研規則、暫存區流程 |
| `docs/STYLE-zh-TW.md` | 用字、標點、引用規範 |
| `docs/SEGMENTS.md` | 14 個環節的定義與邊界 |
| `docs/ILLUSTRATIONS.md` | 視覺規範：2D 圖解、3D 打光與頁面設計（改版面或畫圖前先讀） |
| `docs/SCENES.md`、`docs/SCENE-CONTRACT.md` | 圖解與 3D 場景的目錄、3D 開發 API |
| `docs/QA.md` | 所有檢查指令、日常精簡驗證（§5.0）與完整驗證流程（§5） |
| `src/schemas/index.ts`、`src/schemas/roster.ts`、`src/schemas/memory.ts`、`src/schemas/forecast.ts` | 資料格式（strictObject，不允許多餘欄位） |
| `src/lib/forecast-config.ts` | 財報模型頁的公司設定（標題、期間、口徑、路徑、環節） |
| `research/design/architecture.md`、`research/design/scenes3d.md` | 原始架構設計 |

## 常用指令

```bash
npm run dev                                # 開發伺服器（桌面 App 可用 preview_start，name 為 astro-dev）
npm run build                              # astro build 加上 Pagefind 搜尋索引
npx astro preview                          # 預覽正式版
npx astro check                            # 型別檢查
npx tsx scripts/validate-data.ts           # 內容驗證（加 --only <files> 只驗證指定檔案）
npx tsx scripts/check-zh.ts                # 繁中用字檢查
npx tsx scripts/check-content-rules.ts     # 內容結構規則
npx tsx scripts/check-roster.ts            # 公司名冊檢查
npx tsx scripts/check-memory.ts            # 記憶體專題資料檢查（src/data/memory/*.yaml）
npx tsx scripts/models/phison.ts           # 重跑群聯財報模型 → src/data/memory/forecast/phison-model.json（加 --dir 改用暫存區）
npx tsx scripts/models/micron.ts           # 重跑美光財報模型 → src/data/memory/forecast/micron-model.json
npx tsx scripts/models/<公司>.ts           # 重跑 /forecast/ 的財報模型（tsmc、mediatek、nvidia、spacex、tesla、anthropic）→ src/data/forecast/<公司>-model.json
npx tsx scripts/check-forecast.ts          # 財報模型資料檢查（schema、來源、季度連續，並確認模型 JSON 可重現）
npx tsx scripts/check-topics.ts            # AI 工具與資安專題資料檢查（src/data/tools、src/data/security）
npx tsx scripts/check-open-models.ts       # 開源模型專題資料檢查（src/data/open-models）
npx tsx scripts/check-robots.ts            # 機器人專題資料檢查（src/data/robots）
npx tsx scripts/check-driving.ts           # 自駕車專題資料檢查（src/data/driving）
npx tsx scripts/check-servers.ts           # AI 伺服器專題資料檢查（src/data/servers）
npx tsx scripts/check-calendar.ts          # 行事曆資料檢查（src/data/calendar）
npx tsx scripts/harvest/open-models.ts --as-of <日期>  # 重抓檔案大小與下載次數 → src/data/open-models/hf.json（加 --missing 只補新的）
npx tsx scripts/check-links.ts             # 站內連結檢查（需要先建置）
node scripts/plan/make-update-args.mjs ... # 產生更新 workflow 的參數（見 docs/UPDATING.md）
```

## 規則摘要

- 內容變更要先寫在 `research/staging/content/…`，驗證通過後再用 `mv` 搬進 `src/content/`。
- 只能引用名冊中存在的 id。新增公司、模型、趨勢或文章時，要先改名冊。
- 每個數字都要附來源與存取日期，查不到的內容寧可省略。網站內容不提供投資建議。
- 不要在 `src/content`、`src/pages` 留下測試檔。
- 部署：GitHub repo 是 https://github.com/skywitness/ai-chain（公開，分支 `main`）。push 到 `main` 會自動部署到 https://skywitness.github.io/ai-chain/（`.github/workflows/deploy.yml`，`BASE_PATH=/ai-chain/`）。只在使用者要求時才 commit 或 push。
