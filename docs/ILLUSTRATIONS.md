# 圖解與頁面設計規範

全站的圖解分成兩種。`<Scene3D id="…">` 會自動選擇：`src/components/plates/art/<id>.astro` 存在就畫 2D，否則載入 three.js 場景。嵌入的寫法完全一樣。

- **2D 圖解（plate）**：流程、概念、資料、地圖。伺服器端輸出 SVG／HTML，沒有 JavaScript 也看得到。
- **3D 場景**：只留給「轉動或拆開才看得懂」的立體結構：`cowos`、`hbm`、`gpu-scale`、`wafer-transistor`、`datacenter`。

## 1. 視覺語言：工程剖面圖鑑

像一本印得很好的工程圖鑑：平塗色塊、清楚的輪廓、少量深色襯底、一種暖黃色代表能量與資料。不要漸層光暈、玻璃質感、霓虹、裝飾用的線條與圓點。

| 類別 | 用途 |
|---|---|
| `a` `b` `c` `d` | 目前色相 `--k` 的強、中、淡、深 |
| `p` 紙、`n` 墨、`night` 深色螢幕、`m` 金屬、`g` 能量黃、`leaf` 植物、`fog` 蒸氣、`halo` 淡光 | 中性與固定色 |
| `sa` `sp` `sn` `sm` `sg` | 線條：色相、紙、墨、金屬、能量 |
| `flow` `wire` `fib f0|f1|f2` | 流動的虛線（自動有動畫） |
| `cold` `hot` `beam` | 冷水、熱水、光束 |

用法：`<svg class="art" style="--k: var(--hue-memory-storage)">`，群組可以再用 `style="--k: …"` 換色相。色相只用 `--hue-<環節 id>` 與 `--hue-<層 id>`（`foundation`、`silicon`、`systems`、`cloud-models`、`applications`）。**不要寫死色碼**，也不要在圖裡用 `--seg-*`（那是文字用的深色）。圖的底色是 `--plate-bg`，深淺兩個主題會自動換。

`src/components/plates/draw.ts` 有現成的零件：`person`、`rack`、`plant`、`wafer`、`hbmStack`、`tower`、`pylon`、`turbine`、`solar`、`cyl`、`bubble`，以及 `r`（矩形）、`ci`（圓）、`pa`（路徑）、`times`（重複）。14 個環節的插畫在 `room-art.ts`，用 `<RoomArt id="…" />` 取用。先用現成零件，不夠再在自己的檔案裡加。

AI Agent 一律畫成同一個機器人，讀者在不同頁面才認得出是同一個角色：`agent-loop`、`agent-harness`、`agent-security` 三張圖解與首頁的小插畫（`src/components/home/home-art.ts` 的 `bot`）都用這個造型。**代表危險的東西**（惡意指令、有問題的工具、沒登記的 Agent）用紅色 `--hue-foundry-packaging`，而且一定要同時有形狀或文字說明，不能只靠顏色分辨。資安圖解只畫原理，不放看起來能直接使用的攻擊文字。

文字在圖裡只用 `var(--c-fg)`、`var(--c-fg-muted)`，或放在淺色標籤上的深色字。每張圖最多三級字級。

## 2. 2D 圖解的寫法

一個檔案：`src/components/plates/art/<id>.astro`，props 是 `PlateArtProps`（`variant`、`step`、`data`、`height`）。外框、導覽按鈕、說明文字、文字替代都由 `Plate.astro` 產生，圖解檔只畫圖。

```astro
<div class="xx">               ← 前綴自取，不要和別的圖重複
  <svg class="art" …>
    <g data-on="1 2">…</g>      步驟 1、2 保持明亮，其他步驟變淡；步驟 0（總覽）全部明亮
    <g data-show="3">…</g>      只在步驟 3 出現（用來放強調框、箭頭、補充標籤）
    <g data-variant="rag">…</g> 只在變體 rag 出現
  </svg>
</div>
<style is:inline>…</style>
```

- `data-on`、`data-show` 的數字是 `meta.json` 裡 `steps` 的索引（0 起算）。步驟有 `variant` 時，切到該步驟會自動換變體；所以步驟 0 在每個變體都要好看。
- 樣式一律 `<style is:inline>`，選擇器都帶自己的前綴。不要用一般的 `<style>`（會被打包到每一頁）。不要寫 `<script>`。
- 動畫只用 CSS，放在 `@media (prefers-reduced-motion: no-preference)` 裡。
- 計算放在同資料夾外的 TS 檔 `src/components/plates/<id>.ts`。`.astro` 裡的 `x! / 100` 會被檢查工具誤判成正規表示式；SVG 的 `<title>` 要寫成 `<title set:text={…} />`。

### 版面與手機

- 舞台寬度在電腦約 1,040px，在手機約 350px。**優先用 HTML 格線排版，把 SVG 當成格子裡的插圖，文字用 HTML**，窄螢幕就能換行重排（範例：`chain-panorama.astro`）。
- 同一個場面要講好幾個步驟時，把零件放在固定的平面座標上，用 CSS 變數 `--x --y --w --h` 定位，手機另給一組座標；文字仍是 HTML，字級不會跟著縮放（範例：`agent-security.astro`，電腦 1000 × 424、手機 340 × 560）。
- 地圖、散布圖這類必須是一整張 SVG 的，用 `@container plate (max-width: 44rem)` 放大重要標籤、隱藏次要標籤（範例：`company-globe.astro`）。
- 電腦上高度約 420–640px。畫面要填滿，主角占大部分面積，不要留大片空白。
- 字級：電腦至少 12px，手機至少 11px（實際顯示大小）。標籤不可以互疊、被切掉或壓在主角上。

### 內容

- 先想清楚「讀者看完要記得什麼」，再決定畫什麼；一張圖講一件事，步驟則一次多講一點。
- `meta.json` 的 `title`、`description`、`steps[].caption`、`hotspots[].detail` 如果還在描述 3D 畫面（旋轉、光點飛過、柱子、拖曳），改成符合新圖的說明。步驟的 `id`、數量、順序與 `variants` 不要改。技術內容要正確，數字只能沿用原場景、原說明或站內資料已有的，不要新增沒有來源的數字。用字遵守 `docs/STYLE-zh-TW.md`。

## 3. 3D 場景的打光與材質

- 在場景的 `meta` 加 `studio: { floorY }`：環境光、柔和陰影與接影地板都由 `src/three/core/studio.ts` 處理。
- 顏色取自 `ctx.palette.seg[…]`（已改成鮮明的色相）。矽是深色、圖樣是鮮明色，基板是深綠、被動元件是金黃（範例：`src/three/scenes/hbm`）。避免把顏色混進背景變成灰濁。
- 主角要填滿畫面的 70% 以上；標籤不要蓋住主角。

## 4. 頁面

- 頁首用 `<PageHero>`（`src/components/ui/PageHero.astro`）：左邊標題，右邊一幅站在地板線上的插畫。要直接放在 `BaseLayout` 裡，不要包在 `.container` 內。
- 卡片是無框的淡色塊（`--c-bg-elev`），不要再加細邊框與陰影；只有輸入框、表格分隔線保留線條。卡片裡面不要再放卡片。
- 能用圖就不要只用字：環節用 `<RoomArt>`；清單型頁面要有一眼看得出差異的層次（最重要的一項放大，其他縮小），不要整頁都是一樣大的卡片。
- 標題上方的小字（kicker）只有在提供新資訊時才放，不要重複麵包屑。不要裝飾用的短橫線、左側色條、圓點。
- 內文最小 `--fs-s`；`--fs-xs` 只用在表格註記與來源。
- 按鈕樣式只有 `<Button>` 一種來源，圓角一致。

## 5. 檢查工具

開發時用 `/dev/plates/<id>/`（所有變體）與 `/dev/scenes/<id>/`（3D 沙盒）。
