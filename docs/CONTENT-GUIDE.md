# 內容撰寫指南（Content agents 必讀）

資料基準日：**2026-10-06**（2027-01-01 起的局部更新用實際讀取日）。全站繁體中文（台灣用語），遵守 `docs/STYLE-zh-TW.md`。
Schema 定義：`src/schemas/index.ts`（frontmatter 必須完全符合，`strictObject` 不允許多餘欄位）。
環節定義：`docs/SEGMENTS.md`。公司 id 名冊：`src/data/roster/*.yaml`（只能引用名冊中存在的 id）。

---

## 1. 調研規則

1. **一手來源優先**：公司 IR 新聞稿／財報／法說簡報、SEC EDGAR、公開資訊觀測站、官方部落格、官方定價頁、標準組織、政府文件。其次是可靠媒體與維基百科（需交叉查證）。
2. **每個數字都要有來源**，並記錄 `accessed: "2026-10-06"`（或實際讀取日）。
3. **查不到就省略**，絕不猜測或捏造。估計值必須標 `status: estimate` 與 `estimateBasis`。
4. **WebSearch 額度很少**（整個 workflow 共用約 200 次）：每個 agent 最多使用指派的次數（通常 ≤ 4 次）。請改用 **WebFetch** 直接讀取已知網址：
   - 維基百科：`https://en.wikipedia.org/wiki/<Title>`、`https://zh.wikipedia.org/wiki/<標題>`
   - 季營收與財務：`https://stockanalysis.com/<path>/financials/?p=quarterly`（path 見名冊的 `stockanalysis` 欄位）；年度：`.../financials/`；營收分項：`.../revenue/`
   - 台股月營收：`https://tw.stock.yahoo.com/quote/<code>.TW/revenue`（上櫃用 `.TWO`）
   - 公司官網、IR 網站、新聞稿頁面、官方部落格
   - SEC：`https://www.sec.gov/cgi-bin/browse-edgar?action=getcompany&company=<name>&type=10-Q`
   - 模型：官方 model card、定價頁、技術報告、Hugging Face 模型頁 `https://huggingface.co/<org>/<model>`、`https://artificialanalysis.ai/models`、`https://lmarena.ai/leaderboard`
5. 也可以用 Bash 的 `curl -sL -A "Mozilla/5.0"` 取得原始 HTML，再用 node 擷取需要的數字（無額度限制）。
6. 已預先擷取的財務資料：`research/fin/<company-id>.json`（stockanalysis 季／年資料）與 `research/fin-tw/<company-id>.json`（台股月營收）。若存在，請直接使用並與一手來源核對最新一季。
7. 調研初稿可參考 `research/scouts/*.json`（2026-10 初步盤點，**未經完整查證**，數字仍需以一手來源確認）。

## 2. Source 物件格式（frontmatter）

```yaml
sources:
  - key: tsmc-q2-2026            # 選填；內文 <Cite k="tsmc-q2-2026" /> 引用時必填
    title: "TSMC Reports Second Quarter EPS of NT$15.36"
    publisher: TSMC
    url: "https://pr.tsmc.com/english/news/3237"
    type: press-release           # filing | annual-report | ir-presentation | earnings-call | press-release | monthly-revenue | company-site | paper | docs | standard | government | dataset | leaderboard | news | analyst | book | other
    lang: en                      # zh-TW | zh-CN | en | ja | ko | de | fr | other
    published: "2026-07-17"       # 選填
    accessed: "2026-10-06"
```
所有日期、ticker、看起來像數字的字串一律加引號。

## 3. MDX 內文可用元件（不需 import，直接使用）

| 元件 | 用途 | 範例 |
|---|---|---|
| `<Term id="hbm">HBM</Term>` | 名詞解釋浮動卡片；id 必須列在 frontmatter `glossary` 中，且存在於名詞索引 | |
| `<Cite k="key" />` | 引用標記，對應 `sources[].key` | `營收年增 53%<Cite k="tsmc-aug" />。` |
| `<CompanyChip id="tsmc" />` | 公司連結小卡（可加文字子元素） | `<CompanyChip id="nvidia">輝達</CompanyChip>` |
| `<ModelChip id="anthropic-claude" />` | 模型系列連結 | |
| `<SegmentChip id="foundry-packaging" />` | 環節連結 | |
| `<LearnLink id="what-is-llm">文字</LearnLink>` | 學習文章連結 | |
| `<TrendLink id="custom-asic-rise">文字</TrendLink>` | 趨勢文章連結 | |
| `<TopicLink to="/servers/tech/#cooling">文字</TopicLink>` | 專題頁連結（記憶體、機器人、自駕車、AI 伺服器、開源模型、資安、財報模型） | |
| `<Callout type="info" title="標題">…</Callout>` | 提示框；type: info / tip / warn / analogy（生活化比喻）/ data | |
| `<DeepDive title="深入一點：…">…</DeepDive>` | 可展開的進階內容 | |
| `<LevelSection level={1} title="這一環在做什麼">…</LevelSection>` | 分級段落（環節頁使用；1 入門／2 進階／3 深入） | |
| `<MathTeX tex="R = k_1 \frac{\lambda}{NA}" display />` | 數學公式（建置時轉 MathML） | |
| `<Scene3D id="cowos" variant="exploded" caption="…" />` | 嵌入 2D 圖解或 3D 場景（依 id 自動判斷，清單與變體見 `docs/SCENES.md`）；id 必須是 `SCENE_IDS` 之一。caption 不要寫操作方式（例如「拖曳旋轉」） | |
| `<FlowSteps steps={["設計","光罩","晶圓製造","封裝","測試"]} title="…" />` | 流程步驟圖；容器夠寬時才橫排，所需寬度依步驟數、標題長度與是否有 `detail` 而定。有 `detail` 時：3 步以下 36rem、4 步 44rem、5 步 52rem、6 步 62rem 以上才橫排，7 步以上一律直排；文章欄寬約 48rem，所以 5 步以上會維持直排。所有步驟都沒有 `detail` 又維持直排時，改以編號串成的細線呈現（不加外框） | |
| `<Compare title="…" left={{ title: "FinFET", items: ["…","…"] }} right={{ title: "GAA", items: ["…"] }} />` | 左右比較 | |
| `<StatGrid items={[{ label: "全球 EUV 市占", value: "≈100%", note: "ASML，2026" }]} />` | 數字卡片 | |
| `<BarChart title="…" unit="十億美元" data={[{ label: "2024", value: 230 }]} source="key" />` | 簡易長條圖（建置時 SVG） | |
| `<LineChart title="…" unit="…" series={[{ name: "Microsoft", points: [{ x: "2024", y: 55.7 }] }]} source="key" />` | 簡易折線圖 | |

Markdown 表格、清單、粗體都可以用。不要使用圖片檔、HTML `<div>`、`<style>`、`<script>`。

排版由建置處理，不必手動調整（`src/lib/mdast-cjk.mjs`）：行內元件或粗體前後若兩側都是中文，多打的半形空格會在輸出時去掉（`**…。** 其中`、`要靠 <Term>交換器</Term> 互相` 都會變成緊接；中英文之間的空格保留）；`<Cite>` 會和前一個字黏在一起，不會單獨落到行首；小卡與 `<Term>` 後面的「。，、）」等標點不會被擠到下一行行首。

## 4. 各集合範本

### 4.1 公司 `src/content/companies/<id>.mdx`
- `profile` 與 `tier` 必須與名冊一致；`hasFinancials` 必須與 `src/content/financials/<id>.json` 是否存在一致。
- `summary`（60–420 字）：這家公司是誰、做什麼、為何在 AI 鏈中重要。
- `chainRole`：在產業鏈中的位置與上下游。
- `products`：完整檔案 ≥3、精簡檔案 ≥1，每項有 `status` 與 `description`。
- `technologies`：完整檔案 ≥2。
- `timeline`：完整檔案 ≥5（含 2025–2026 重要事件）。
- `keyMetrics`：例如市占率、產能、客戶集中度、ARR、員工數（每項附來源與日期）。
- `competitors`：只能填名冊中存在的 id。
- 私人公司：`funding`（輪次、金額、估值、日期、來源）。
- **完整檔案（full）內文必須包含以下 H2**：
  `## 公司概況`、`## 產品與技術`、`## 營收表現解讀`、`## 競爭格局`、`## 風險與觀察重點`，總長 1,500–3,000 字。
- **精簡檔案（compact）內文**：200–600 字，包含 `## 公司概況`，可加 `## 近期動態`。

### 4.2 財務 `src/content/financials/<id>.json`
- 單位：一律存 **百萬（million）** 原幣；百分比用 `unit: percent`。
- 期別標籤：公司財年 `FY2027-Q2`（第二季）、`FY2025`（全年）、月 `2026-08`；`start`／`end` 必須是確切日期。
- `fiscalYear.naming`：財年以結束年份命名者為 `end-year`（例如 NVIDIA FY2027 結束於 2027 年 1 月）。
- 一線上市公司：季營收 **至少 8 季連續**（建議 12 季以上），加上毛利率與營業利益率；有揭露者加上業務分項 `mix`、財測 `guidance`。
- 台股：另加 `periodType: month` 的月營收（至少 13 個月，建議 24 個月），單位 million TWD。
- 私人公司：可用 `metric: arr` 或 `revenue` 加 `status: estimate`，必附 `estimateBasis`。
- 若 `research/fin/<id>.json` 已由腳本產生初稿，請核對最新一季與一手來源，並補上 `mix`、`guidance` 與 IR 來源。

### 4.3 學習文章 `src/content/learn/<slug>.mdx`
內文結構（H2）：
1. `## 一句話解釋`
2. `## 生活化比喻`（使用 `<Callout type="analogy">`）
3. `## 原理`（可多個 H2／H3）
4. `<DeepDive title="深入一點：…">`
5. `## 與產業鏈的連結`（使用 CompanyChip／SegmentChip）
6. 重點整理由版面自動從 `keyTakeaways` 產生，內文不用重寫。

長度：入門 2,000–3,000 字；進階 3,000–5,000 字；深入 4,000–7,000 字。frontmatter 的 `scenes` 與內文 `<Scene3D>` 的 id 需一致。

### 4.4 環節 `src/content/segments/<id>.mdx`
頁面另外會列出關鍵數字（`keyMetrics`）、市場規模（`marketSize`）、關鍵公司、台灣廠商與上下游，**內文不要重複這些清單與數字**，只解釋它們代表什麼。
- `level={1} title="這一環在做什麼"`：白話說明與比喻
- `level={2} title="關鍵技術與商業模式"`：怎麼賺錢、成本在哪裡、誰有議價力
- `level={3} title="深入議題"`：現在卡在哪裡、接下來兩三年看什麼
- `## 台灣的角色`：一段話加三到四個重點，公司清單由頁面產生
- 總長 1,400–2,800 字。有專題的環節（記憶體、伺服器、網通、資料中心、封裝、實體 AI）更短，細節連到專題。`featuredCompanies` 為 3–12 個名冊 id。

### 4.5 模型 `src/content/models/<id>.mdx`
- `versions`：列出近 18 個月的重要版本（含已退役者，標 `status`）。
- `pricing`：取自官方定價頁（USD／百萬 tokens），附日期。
- `benchmarks`：只使用 `src/data/benchmarks.yaml` 中的 id；每筆附日期、來源與 `reportedBy`。
  - **AA 綜合智慧指數改版（2026-10-27）**：Artificial Analysis 把智慧指數改為 v5，題組與權重全部換新，分數不能與 v4 互比。新分數一律記在 `aa-intelligence-index-v5`：`score` 取 AA 顯示的整數，`setting` 寫明指數版本與推理設定（例如 `"v5.1.1，Max 推理強度（含預設備援）"`），`reportedBy: third-party`，來源用 AA 排行榜頁（`type: leaderboard`）。
  - **v5 的小改版**：v5.0（2026-10-27）→ v5.0.1 → v5.0.2（2026-11，改用 Terminal-Bench 4.1）→ v5.1（2026-12-18，以 FrontierPhysics 取代 CritPt v2，AutomationBench-AA 與 GDP.pdf 換新版）→ v5.1.1（2026-12，更新代理框架與評分）。四大類與各項權重不變，所以沿用同一個 id；但 AA 說明 v5.1 的分數平均比 v5.0.2 低約 3 分，57 組同模型同設定的 v5.0.1 與 v5.1.1 分數也平均差 2.9 分（最多 4.9 分）。因此：
    - AA 已有 v5.1.x 分數的版本：把原本的 v5 列更新成新分數（`score`、`setting`、`date`、`source` 一起改），同一版本、同一設定只留一列 v5。分數下降是指數改版，不要寫成模型退步。
    - AA 沒有重測的版本（多半已被新版取代）：保留 v5.0.x 列與原本的日期、版本標示，視為歷史紀錄，不要自行換算後寫成評測列。
    - 內文、表格與圖表不要把 v5.0.x 與 v5.1.x 的分數放在一起排名；必須並列時要標明版本。各實驗室發表文引用的 AA 分數多半是發表當時的版本（例如 v5.0.2），以共用快照的數字為準。
  - `frontiercode-2` 只收官方 FrontierCode 2.0 的 Main 分數（實驗室自報為 `reportedBy: lab`）；AA 執行的 FrontierCode-AA 2.0 只能寫在內文。`terminal-bench-science` 的 `setting` 寫明版本（0.1）、代理框架與由誰執行。兩者在 2026-12-24 加入，因為已有多家實驗室在發表文中採用。
  - 既有的 `aa-intelligence-index` 列是 v4.x（使用到 2026-10）的歷史紀錄：保留，不要刪除、不要改寫成 v5，也不要在內文、表格或圖表中把 v4 與 v5 的分數放在一起比較或排名。
  - Terminal-Bench 4.x（4.0、4.1）記在 `terminal-bench-4`；`terminal-bench` 只放 4.0 以前的版本（初版、1.0、2.0、2.1、3.0、AA 的 Hard 子集），`setting` 都要寫明版本。兩者難度差很多，不要放在同一條軸上比較（2026-11-13 拆分）。`/models/` 的跨系列表格與圖表不使用 `terminal-bench` 與 `hle`（後者混有含工具、不含工具、純文字子集與 HLE-Diamond 的分數）。
  - LMArena 文字競技場（`lmarena-text`）照舊，`setting` 寫明排行榜日期、名稱中的設定（例如 High）、誤差範圍與名次。2026-12-24 起改讀 LMArena 在 Hugging Face 發布的官方資料集（`lmarena-ai/leaderboard-dataset`，`text_style_control` 設定，與網頁預設檢視相同），因為網頁只提供前 15 名；資料集沒有 Preliminary 標記，新列不要寫是否為 Preliminary。
  - 更新時先把排行榜讀成一份共用快照，所有系列用同一份數字（最近一次為 `research/staging/models/leaderboards-2026-12-24.json`，前一次為 `leaderboards-2026-11-13.json`）。快照也收錄 AA 的文生圖與影片競技場；影片分含音訊與無音訊（Silent）兩個榜，不能互比。
- `positioning`（模型定位圖的座標）：
  - **capability（0–100）**，語言模型：
    1. 取旗艦版本的 AA 綜合智慧指數 v5 分數（目前版本為 v5.1.1），設定採 AA 為該模型列出的最高推理設定（max ＞ xhigh ＞ high ＞ medium ＞ low ＞ 不推理；AA 只列一個設定時就用該設定），取整數，`method: computed`。旗艦版本要有同一分數的 `aa-intelligence-index-v5` 列，星系的版本軌跡靠它比對。
    2. AA 沒有用目前的版本（v5.1.1）評測旗艦：換算成 v5.1.1 尺度的估計值，取整數，`method: editorial`，note 寫明「估計」、原始分數與版本、換算結果。換算值只能用在 capability，不能寫成評測列。
       - 有 v5.0.1 分數：乘以 0.93（57 組對照，誤差多在 ±1.5 以內、最大約 3）。
       - 只有 v4.3.x 分數：用下列對照點線性內插。對照點由 2026-11-13 同時有 v4.3.x 與 v5.0.1 分數的 31 個模型整理，再乘以 0.93，誤差多在 ±2 以內、最大約 4：v4 0 → v5.1.1 0、5 → 2、13 → 5、19 → 6.5、24 → 11、29 → 17、34 → 19.5、38 → 25、42 → 27.5、46 → 31、52 → 50、58 → 55。
    3. AA 從未評測：編輯估計，以 AA v5 有分數、能力相近的模型為錨點（同規模的開放權重模型、同期同級的產品），note 寫明比較對象與理由，`method: editorial`。原本以 v4 尺度訂的編輯估計值，先用上列對照點換算，再視需要調整。
    4. 不要直接沿用 v4 分數：v5 的題目更難，中低階模型的分數大多只剩 v4 的三到七成，混用會把舊尺度的系列畫得過高。
  - **capability**，非語言模型（圖像、影片、語音、世界模型、機器人）：維持原做法（各自排行榜換算或編輯判斷），與語言模型不能互比。
  - **costIndex（0–100）**：旗艦的官方標準價，以輸入與輸出 3：1 混合的每百萬 tokens 價格取對數換算：$0.05/M → 0，$100/M → 100。
  - **openness**：0 封閉、0.5 開放權重受限授權、0.8 開放權重寬鬆授權、1 完全開源含資料。
  - **asOf** 填讀取排行榜與定價頁的日期；**note** 依序寫三個座標的依據。格式範例：「capability 取旗艦 Claude Opus 5.6 的 AA 綜合智慧指數 v5.1.1（Max 推理強度，含預設備援）= 65（2026-12-24 讀取）。costIndex 以 3：1 混合價格（(3×4 + 20)÷4 = 8 美元／百萬 tokens）對數換算（0.05 美元 → 0、100 美元 → 100）得 66.8，取 67。openness 為 0（封閉權重）。」估計值範例：「capability 為估計值：AA 尚未以 v5.1.1 評測旗艦 X，依其 v5.0.1 分數 8 乘以 0.93，換算為 7。」
- 內文 H2：`## 系列概覽`、`## 特性分析`、`## 適合與不適合的用途`、`## 版本演進`、`## 評測解讀`（提醒評測日期與方法差異；說明 AA 指數在 2026-10-27 改版為 v5、v4 與 v5 的分數不能互比，v5.1 的分數又比 v5.0.x 平均低約 3 分；引用 v4 或 v5.0.x 分數時標明版本與日期）。1,200–2,500 字。

### 4.6 趨勢 `src/content/trends/<slug>.mdx`
頁面會把 frontmatter 印成「里程碑、觀察指標、反方觀點、影響的環節與公司」，**所以這四件事只寫在 frontmatter，內文不要再寫一次**。
- `milestones`（5–12 筆，2024–2031）：`done`／`expected`／`speculative`，重要的日期加 `src`（`sources` 的 key）。未來的里程碑會自動出現在 `/calendar/`。
- `signals`（3–6 筆）：可以追蹤的數字，附日期與來源；寫「看什麼」加上最新一次的數字。
- `counterpoints`（2–4 筆）：`{ text, src }`，每筆一到兩句。
- 內文只有三個 H2：`## 趨勢摘要`（先講結論與類比）、`## 為什麼重要`、`## 關鍵驅動力`。800–1,800 字。
- 同一個數字在一篇裡只出現一次；別頁已經有完整說明的，用一句話加連結帶過（§7）。

### 4.7 名詞 `src/content/glossary/<id>.yaml`
`term`、`zh`、`en`、`category`、`level`、`short`（≤90 字的浮動卡片說明）、`definition`（40–700 字）、`example`（選填）、`related`（其他名詞 id）、`learnMore`（學習文章 slug）、`segments`。

## 5. 編輯狀態
`editorial: { status: researched, author: <你的 agent 標籤> }`。只有查核 agent 可以把狀態改成 `fact-checked`，且 `checkedBy` 必須與 `author` 不同。

## 6. 自我檢查（完成前必跑）
```
npx tsx scripts/validate-data.ts --only <你的檔案路徑...>
npx tsx scripts/check-zh.ts <你的檔案路徑...>
npx tsx scripts/check-content-rules.ts <你的檔案路徑...>
```
三者都要零錯誤。**不要**執行 `astro build`、`npm install` 或任何 git 指令。只寫入指派給你的檔案。

## 7. 每個主題只有一個主頁（2027-01-01 起）

同一件事只在主頁寫完整，其他頁面用一兩句話說結論，再用連結帶過去。**不要把主頁的數字、表格或清單抄到別頁**，這樣更新時只要改一個地方。

| 主題 | 主頁 | 其他頁面只寫 |
|---|---|---|
| 記憶體：供需、價格、市占、擴產、HBM 產品世代 | `/memory/`（資料檔 `src/data/memory/`） | 環節頁：這一環怎麼運作；學習文章：原理 |
| AI 伺服器：機櫃世代、晶片藍圖、零件與供應商、液冷、800V、CPO、互連標準、CoWoS 產能 | `/servers/`（`src/data/servers/`） | 環節頁與學習文章：原理與角色，不列規格表 |
| 買或租機器來跑模型：價格、租金、速度 | `/models/open/hardware/`、`/models/open/servers/` | 連結 |
| 開源模型有哪些、版本、授權 | `/models/open/` | 學習文章 `open-vs-closed-models`：差別與競賽現況 |
| 機器人、自駕車：產品、地點、時程、市場 | `/robots/`、`/driving/` | 環節頁與 `physical-ai-deep`：原理 |
| 資安事件與防護 | `/security/` 與資安線文章 | 趨勢 `frontier-cyber-capabilities`：模型的攻擊能力 |
| AI 資本支出、融資、折舊爭論的數字 | 趨勢 `hyperscaler-capex` | 學習文章 `ai-capex-economics`：怎麼看懂這些數字 |
| 推論用量、推理模型帶動的算力 | 趨勢 `inference-demand` | 學習文章 `reasoning-models`：原理 |
| AI 公司的營收與定價 | 趨勢 `ai-monetization`；個別公司看公司頁與財報模型 | 連結 |
| 電力供應：燃氣、核能、併網 | 趨勢 `power-bottleneck-onsite-generation` | 環節頁 `energy-power`：這一環怎麼運作 |
| 各國 AI 法規 | 學習文章 `ai-safety-and-regulation` | 連結 |
| 出口管制、中國自製 | 趨勢 `export-controls-us-china`、`china-self-sufficiency` | 連結 |
| 接下來的日期 | `/calendar/`（自動收集各專題時程與趨勢里程碑） | 不另外列時間表 |

已經併入其他頁面的文章 id 列在 `src/data/merged.json`（舊網址會自動轉址），不要再用這些 id。
