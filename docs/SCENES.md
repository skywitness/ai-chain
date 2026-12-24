# 場景與圖解目錄（契約）

2026-12-23 起，場景分成兩種，嵌入方式相同（`<Scene3D id … />`）：

- **2D 圖解**（表中「形式」為 2D）：`src/components/plates/art/<id>.astro`，建置時就畫好的 SVG／HTML，不載入 three.js。寫法見 `docs/ILLUSTRATIONS.md`。`src/three/scenes/<id>/` 只留 `meta.json`（標題、變體、導覽步驟、說明文字）。
- **3D 場景**（形式為 3D）：只用在需要轉著看的立體結構，共 5 個：`cowos`、`hbm`、`gpu-scale`、`wafer-transistor`、`datacenter`。

`Scene3D.astro` 會自動判斷：有圖解檔就用 2D（`Plate.astro`），否則用 3D（`Stage3D.astro`）。

以下規則適用 3D 場景；第 2、3、4 點也適用 2D 圖解。技術細節（引擎、生命週期、品質分級、無障礙、預算）以 `research/design/scenes3d.md` 第 A 節為準，並套用下列**覆寫規則**：

1. **場景探索**：每個場景是 `src/three/scenes/<id>/` 資料夾，內含 `index.ts`（`export default` 一個 `SceneModule`）與 `meta.json`（符合 `src/schemas/scene.ts`）。引擎以 `import.meta.glob('/src/three/scenes/*/index.ts')` 自動發現，**不需要共用的 registry 檔**。
2. **變體＋導覽步驟取代 depth 參數**：`variant` 決定場景版本，`steps`（meta.json）提供由淺入深的導覽：step 0 是總覽（入門），後面的步驟逐步加深（進階 → 深入）。工具列顯示「導覽 1/4」與上一步／下一步。
3. 頁面嵌入一律透過 `<Scene3D id variant caption data? autoload? height? />`（`src/components/scene/Scene3D.astro`）。2D 圖解會忽略 `autoload`。
4. 場景不得寫死產業數字。需要數字的場景，從頁面傳入的 `data` 取得（build-time 由內容集合計算），或在 meta 的 hotspot `detail` 中以「示意」標註。
5. 只用程序化幾何（procedural），不下載外部模型；中文文字一律用 HTML 標籤層（LabelLayer），不做 3D 文字。

| id | 形式 | 名稱 | 變體（variants，第一個為預設） | 主要頁面 | 學習目標 | data |
|---|---|---|---|---|---|---|
| `chain-panorama` | 2D | AI 產業鏈大樓 | `hero`, `explore` | `/`、`/chain/`、learn 102 | 一棟大樓的剖面，5 層 14 個房間由下而上：電力→晶片→系統→雲與模型→應用；右側管道標示每一層交給上一層的東西；點房間前往環節頁 | segments（id、標題、層、代表公司） |
| `learn-mountain` | 2D | 學習之山 | `default` | `/learn/` | 登山步道圖：三層台地（入門／進階／深入）上依編號排列的文章站點，最後一步點亮一篇山頂文章的先修文章；點擊開啟文章 | curriculum |
| `neural-net` | 2D | 神經網路如何學習 | `forward`, `backprop` | learn 104 | 神經元、權重（線粗細）、啟動值亮起；反向傳播時誤差流回、權重更新 | none |
| `embedding-space` | 2D | 嵌入向量空間 | `semantic`, `rag` | learn 201、206 | 詞語點雲依語意聚類；向量加減示範；RAG：查詢向量找最近鄰文件片段 | none |
| `attention` | 2D | Transformer 注意力劇場 | `attention`, `layers`, `moe` | learn 202、303；環節 foundation-models | Token 方塊、Q/K/V、注意力弧線（滑過 token 顯示權重）；層層堆疊；MoE 路由器把 token 分派給專家 | none |
| `train-infer` | 2D | 訓練與推論 | `training`, `inference`, `pipeline` | learn 203、210、304；環節 devtools-data-mlops | 訓練：大量 GPU 同步、梯度 all-reduce；推論：請求批次、KV cache、prefill/decode；pipeline：資料→清洗→訓練→評測→部署 | none |
| `scaling-surface` | 2D | 縮放定律地圖 | `default` | learn 301 | (參數量, 資料量) 上的 loss 等高線地圖、固定預算的 U 形剖面與運算最適脊線 | none |
| `euv-litho` | 2D | EUV 微影光路 | `euv`, `high-na` | 環節 semi-equipment-materials；learn 307 | 錫滴→CO₂ 雷射→電漿 13.5nm 光→集光鏡→光罩→反射鏡組→晶圓台；High-NA 變形光學 | none |
| `wafer-transistor` | 3D | 從晶圓到電晶體 | `wafer`, `transistor`, `bspdn` | 環節 foundry-packaging；learn 107、211、306 | 晶圓→晶粒→電晶體縮放；平面→FinFET→GAA→CFET 形變；背面供電 | none |
| `cowos` | 3D | CoWoS 先進封裝拆解 | `cowos`, `soic` | learn 212、308 | 爆炸圖：載板、中介層、邏輯晶粒、HBM 堆疊；SoIC 混合鍵合 | none |
| `hbm` | 3D | HBM 堆疊與頻寬 | `hbm`, `hierarchy` | 環節 memory-storage；learn 213、309 | DRAM 晶粒、TSV、基底晶粒、頻寬流；記憶體階層展台（平台寬度＝容量、長條＝延遲與頻寬）與記憶體牆 | none |
| `chip-floorplan` | 2D | 晶片平面圖 | `floorplan` | 環節 eda-ip-design | 晶粒俯視圖：運算核心、L2、NoC、HBM PHY、SerDes、PCIe；步驟依設計流程：自研或授權 IP、RTL、合成、佈局繞線、簽核、光罩；滑過名稱會點亮區塊 | none |
| `gpu-scale` | 3D | 從晶片到超級機櫃 | `chip`, `die`, `rack` | 環節 ai-accelerators、servers-systems；learn 106、209 | GPU 晶粒→模組→運算托盤→NVL72 機櫃→叢集，逐級放大；die：SM、Tensor Core、L2、HBM；rack：托盤、交換托盤、電源、液冷管 | none |
| `network` | 2D | AI 網路與光通訊 | `scale-up`, `scale-out`, `cpo` | 環節 networking-optics；learn 214、310 | 機櫃內 NVLink 網域 vs 葉脊架構封包流；銅線 vs 光纖 vs CPO 光引擎 | none |
| `datacenter` | 3D | AI 資料中心剖面 | `overview`, `liquid`, `power-chain` | 環節 datacenter-infra；learn 108、311 | 機房：機櫃列、冷熱通道；氣冷 vs 直接液冷 vs 浸沒；電網→變電→UPS→PDU→機櫃→晶片 | none |
| `energy` | 2D | GW 級 AI：電力與能源 | `grid`, `onsite` | 環節 energy-power | 電網、發電廠（燃氣、核能／SMR、太陽能＋儲能）供電給 GW 級園區；功率尺度比較 | none |
| `cloud-globe` | 2D | 雲端與新雲版圖 | `globe` | 環節 cloud-neocloud；learn 312 | 地球儀上的雲端區域與大型 AI 園區；資本支出柱狀 | custom（園區清單：名稱、經緯度、業者、MW） |
| `model-galaxy` | 2D | 大模型定位圖 | `galaxy` | `/models/`、learn 208 | 語言模型系列的能力 × 價格（對數）散布圖：顏色是來源地區，越空心越開放；步驟依序是封閉與開放的最高分、效率前沿階梯、新舊版本箭頭、同能力降價 | models |
| `agent-loop` | 2D | AI Agent 運作迴圈與 MCP | `loop` | 環節 apps-agents；learn 207 | 剖面工作室：機器人（LLM）規劃→工具呼叫沿管道通過防護欄到五台 MCP 伺服器→結果送回上下文視窗→長期記憶；含人工核准與提示注入 | none |
| `agent-harness` | 2D | Harness 與 Skill：模型外面的那一層 | `anatomy`, `skills` | learn 215、216 | 剖開的房子：中央小艙是語言模型，左邊房間給它看資料（規則檔、記憶、Skill），右邊房間替它動手（工具、MCP、子 Agent），樓下把關（Hook、沙箱、權限閘門），屋頂是排程；`skills` 是圖書室：平常只看書背，需要時才翻開 SKILL.md | none |
| `agent-security` | 2D | Agent 資安：從哪裡被騙、在哪裡擋住 | `injection`, `supply-chain`, `defense` | learn 217、218、315 | 一間由 AI 助理看守的辦公室，輸送帶從左到右：外來內容、私人資料、對外出口，三個條件湊齊才危險；接著看裝進來的 Skill、外掛與 MCP，最後是五道防線與企業控制室。只畫原理，不放可照抄的攻擊文字 | none |
| `physical-ai` | 2D | 實體 AI：感知→模型→動作 | `robot`, `autonomy` | 環節 physical-ai；learn 314 | 人形機器人或機械臂的感知—決策—動作；光達點雲街景與自駕 | none |
| `company-globe` | 2D | 全球 AI 企業地圖 | `globe` | `/companies/` | 一個點是一家公司的總部，依層著色，同一都會區聚成圓盤；最後一步改用圓面積表示營收 | companies |
| `roadmap-tunnel` | 2D | AI 產業路線圖 2024–2031 | `tunnel` | `/trends/` | 興建中的大樓剖面：四層樓是四條軌道（硬體／軟體／市場／政策），一塊磚是一個里程碑，實心是已發生、空心是預期、虛線是推測 | trends |
| `taiwan-map` | 2D | 台灣 AI 供應鏈地圖 | `map` | `/taiwan/` | 台灣平面地圖，公司總部圓點、西部走廊道路上的晶圓廠與封測廠、進口箭頭與出口航線 | taiwan |
| `memory-fab-map` | 2D | 全球記憶體產能地圖 | `globe` | `/memory/` | 東亞地圖上的記憶體／HBM 封裝／NAND／硬碟廠，一棟小廠房＝一座廠區，顏色＝產品，畫法＝狀態（營運、擴產、興建、規劃）；韓國近景與中國自主／外資兩步以樓層表示月產能（一層樓＝每月 2 萬片） | custom（`src/data/memory/fabs.yaml` 的 fabs 陣列） |

## 頁面資料（data）形狀
- `segments`：`{ id, title, titleEn, layer, order, tagline, href, companies: [{ id, name, nameZh }] }[]`
- `curriculum`：`{ slug, title, level, order, track, prereqs: string[], href }[]`
- `models`：`{ id, title, lab, origin, capability, costIndex, openness, released, href, kind }[]`
- `companies`：`{ id, name, nameZh, lat, lon, layer, segment, tier, revenueUsdM: number | null, href, city }[]`
- `trends`：`{ id, title, category, milestones: [{ date, label, status }], href }[]`
- `taiwan`：`{ sites: [{ id, name, lat, lon, kind, companies: string[] }], companies: [{ id, nameZh, site, segment }] }`
- `custom`（cloud-globe）：`{ campuses: [{ name, lat, lon, operator, mw, status }] }`
- `custom`（memory-fab-map）：`{ asOf, fabs: [{ id, company, companyName, href, name, city, country, lat, lon, products: ('dram'|'hbm'|'hbm-packaging'|'nand'|'hdd'|'ssd'|'other')[], status: 'operating'|'expanding'|'construction'|'planned'|'delayed', capacityKwpm?, capacityStatus?: 'actual'|'estimate'|'forecast', addKwpm?, capex?, timeline?, note? }] }`（由 `src/lib/scene-data/memory-fabs.ts` 從 `src/data/memory/fabs.yaml` 產生；`companyName` 取名冊中文名，`href` 為 `/companies/<id>/`，不含 base）

資料型圖解都由頁面傳入 data；開發頁 `/dev/plates/<id>/` 不傳 data，這類圖解請到實際頁面檢查。
