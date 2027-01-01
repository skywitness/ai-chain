// AI 伺服器供應鏈專題（/servers/）的資料格式。檔案在 src/data/servers/，更新方式見 docs/UPDATING.md §2.14。
// 每個 src／srcs 都是同一個檔案 sources 裡的 key。查不到的欄位就省略，不要猜。
import { z } from 'astro/zod';
import { Currency, PartialDate, Region, Slug } from './common';
import { Fact, Maker, Meta, Price, SrcKey, Status, futureSchema, unique } from './topic-kit';

// ───────────── 每一代機櫃（racks.yaml） ─────────────
/** shipping 量產出貨中｜ramping 剛開始出貨｜announced 已發表、還沒出貨｜previous 上一代 */
export const RACK_STATUS = ['shipping', 'ramping', 'announced', 'previous'] as const;
export const serverRacks = z
  .strictObject({
    summary: z.string().min(60).max(360),
    /** 一個整機櫃系統一筆（GB300 NVL72、Helios、Trn3 UltraServer、TPU pod、Atlas SuperPoD…） */
    racks: z
      .array(
        z.strictObject({
          id: Slug,
          name: z.string().min(2).max(40),
          maker: Maker,
          status: z.enum(RACK_STATUS),
          released: PartialDate, // 開始出貨或預定出貨的時間
          releasedNote: z.string().max(40).optional(),
          what: z.string().min(20).max(150), // 白話：是什麼、給誰用
          chip: z.string().min(2).max(40),
          chips: z.number().int().positive(), // 一個 scale-up 系統裡的加速器數量
          cpu: z.string().max(50).optional(),
          memoryTB: z.number().positive().optional(), // 加速器的 HBM 總量
          linkTBs: z.number().positive().optional(), // scale-up 總頻寬（TB/s）
          linkName: z.string().max(40).optional(), // NVLink 6、UALink、NeuronLink
          powerKW: z.strictObject({ low: z.number().positive(), high: z.number().positive().optional(), status: Status, src: SrcKey }).optional(),
          cooling: z.enum(['liquid', 'hybrid', 'air', 'unknown']),
          facts: z.array(Fact).min(2).max(5),
          limits: z.array(Fact).min(1).max(3),
          prices: z.array(Price).max(3).default([]), // 多半是估計，kind 用 estimate
          assemblers: z.array(Maker).max(12).default([]), // 有來源證實的組裝廠
          url: z.url().optional(),
          src: SrcKey,
        }),
      )
      .min(8),
    /** 晶片藍圖：一家公司一列，依時間排列。取代原本的「GPU 藍圖」文章 */
    roadmap: z
      .array(
        z.strictObject({
          vendor: Maker,
          steps: z.array(z.strictObject({ when: PartialDate, whenNote: z.string().max(40).optional(), chip: z.string().min(2).max(40), system: z.string().max(50).optional(), memory: z.string().max(50).optional(), what: z.string().min(8).max(110), certainty: z.enum(['shipping', 'scheduled', 'target', 'rumor']), src: SrcKey })).min(2).max(8),
        }),
      )
      .min(4),
    /** 讀規格時要小心的地方（單位、算法、只有廠商說法） */
    cautions: z.array(z.strictObject({ title: z.string().min(4).max(30), text: z.string().min(20).max(240), src: SrcKey.optional() })).min(2).max(6),
    ...Meta,
  })
  .superRefine((d, ctx) => unique(d.racks.map((r) => r.id), 'racks', ctx));
export type ServerRacks = z.output<typeof serverRacks>;
export type Rack = ServerRacks['racks'][number];

// ───────────── 拆開一座機櫃（parts.yaml） ─────────────
/** 由裡到外：晶片 → 記憶體 → 板子 → 連線 → 電 → 熱 → 外殼 → 管理與組裝 */
export const SERVER_PART_IDS = ['gpu', 'hbm', 'cpu', 'substrate', 'pcb', 'memory', 'switch', 'cable', 'power', 'battery', 'cooling', 'chassis', 'management'] as const;
export const serverParts = z
  .strictObject({
    summary: z.string().min(60).max(360),
    parts: z
      .array(
        z.strictObject({
          id: z.enum(SERVER_PART_IDS),
          name: z.string().min(2).max(20),
          nameEn: z.string().min(2).max(60),
          like: z.string().min(4).max(40), // 一句比喻：「像建築物的總電箱」
          what: z.string().min(20).max(180),
          count: Fact.optional(), // 一座機櫃要幾個
          cost: Fact.optional(), // 大約多少錢或占比
          hard: Fact, // 難在哪裡、哪裡會卡住
          types: z.array(z.strictObject({ name: z.string().min(2).max(40), what: z.string().min(8).max(110), src: SrcKey })).max(5).default([]),
          suppliers: z.array(z.strictObject({ company: Slug.optional(), name: z.string().min(1).max(40), region: Region, what: z.string().min(4).max(90), src: SrcKey })).min(2).max(14),
          trends: z.array(Fact).max(3).default([]),
          glossary: z.array(Slug).default([]),
        }),
      )
      .length(SERVER_PART_IDS.length),
    /** 成本拆解：每家機構的估法不同，不可以合併 */
    costs: z
      .array(
        z.strictObject({
          agency: z.string().max(40),
          system: z.string().max(60), // 估的是哪一座機櫃
          date: PartialDate,
          totalLow: z.number().positive().optional(),
          totalHigh: z.number().positive().optional(),
          currency: Currency.optional(),
          shares: z.array(z.strictObject({ label: z.string().max(40), part: z.enum(SERVER_PART_IDS).optional(), pct: z.number().positive().max(100) })).default([]),
          note: z.string().max(200).optional(),
          src: SrcKey,
        }),
      )
      .min(1),
    /** 從零件到整櫃：L1–L12 組裝層級，每一步誰在做 */
    steps: z.array(z.strictObject({ level: z.string().regex(/^L\d{1,2}(?:–L?\d{1,2})?$/), name: z.string().min(2).max(24), what: z.string().min(12).max(140), who: z.array(Maker).max(8).default([]), src: SrcKey })).min(4).max(10),
    risks: z.array(Fact).min(2).max(6),
    ...Meta,
  })
  .superRefine((d, ctx) => unique(d.parts.map((p) => p.id), 'parts', ctx));
export type ServerParts = z.output<typeof serverParts>;

// ───────────── 正在換的六件事（tech.yaml） ─────────────
/** 液冷｜800V 直流供電｜共同封裝光學｜晶片互連標準｜先進封裝｜電路板。取代原本六篇趨勢文章 */
export const SHIFT_IDS = ['cooling', 'power', 'optics', 'fabric', 'packaging', 'board'] as const;
export const serverTech = z
  .strictObject({
    summary: z.string().min(60).max(360),
    shifts: z
      .array(
        z.strictObject({
          id: z.enum(SHIFT_IDS),
          name: z.string().min(2).max(24), // 「液冷」「800V 直流供電」
          from: z.string().min(2).max(40), // 現在或以前的做法
          to: z.string().min(2).max(40), // 正在換成什麼
          why: z.string().min(40).max(260), // 為什麼非換不可，先講直覺再講數字
          now: z.array(Fact).min(2).max(5), // 現在做到哪裡
          /** 幾種做法比較 */
          options: z.array(z.strictObject({ name: z.string().min(2).max(40), what: z.string().min(12).max(140), stage: z.enum(['main', 'growing', 'early', 'old']), spec: z.string().max(70).optional(), who: z.string().max(90).optional(), src: SrcKey })).min(2).max(8),
          /** 滲透率、產能或產值的時間序列；同一條線只能來自同一家機構 */
          series: z.array(z.strictObject({ label: z.string().min(4).max(50), agency: z.string().max(40), unit: z.string().max(12), points: z.array(z.strictObject({ period: z.string().max(12), value: z.number(), status: Status })).min(2).max(10), src: SrcKey })).max(2).default([]),
          makers: z.array(z.strictObject({ company: Slug.optional(), name: z.string().min(1).max(40), region: Region, what: z.string().min(4).max(90), src: SrcKey })).min(3).max(16),
          doubts: z.array(Fact).min(1).max(4), // 反方觀點與風險
          signal: z.string().min(10).max(120), // 看到什麼就代表真的換過去了
          learn: z.array(Slug).max(3).default([]), // 想懂原理：學習文章 id
          glossary: z.array(Slug).default([]),
        }),
      )
      .length(SHIFT_IDS.length),
    ...Meta,
  })
  .superRefine((d, ctx) => unique(d.shifts.map((s) => s.id), 'shifts', ctx));
export type ServerTech = z.output<typeof serverTech>;
export type Shift = ServerTech['shifts'][number];

// ───────────── 市場、台灣與大事（market.yaml） ─────────────
const MarketRow = { agency: z.string().max(50), year: z.number().int(), status: Status, definition: z.string().max(200), src: SrcKey };
export const serverMarket = z.strictObject({
  summary: z.string().min(60).max(360),
  /** 一年出貨多少：AI 伺服器、整機櫃、全部伺服器 */
  units: z.array(z.strictObject({ what: z.string().min(2).max(40), units: z.number().positive(), unit: z.string().max(8), ...MarketRow })).min(4),
  /** 年增率：很多機構只公布這個 */
  growth: z.array(z.strictObject({ what: z.string().min(2).max(40), pct: z.number(), ...MarketRow })).default([]),
  value: z.array(z.strictObject({ segment: z.string().max(40), value: z.number().positive(), unit: z.enum(['million', 'billion']), currency: Currency, ...MarketRow })).min(3),
  /** 誰占多少；不同機構或口徑各自一筆 */
  shares: z.array(z.strictObject({ what: z.string().min(4).max(50), agency: z.string().max(50), period: z.string().max(12), status: Status, rows: z.array(z.strictObject({ company: Slug.optional(), name: z.string().max(30), pct: z.number().positive().max(100) })).min(2).max(10), note: z.string().max(160).optional(), src: SrcKey })).default([]),
  events: z.array(z.strictObject({ date: PartialDate, title: z.string().min(6).max(50), text: z.string().min(12).max(170), src: SrcKey })).min(8),
  taiwan: z.strictObject({ summary: z.string().min(60).max(360), points: z.array(Fact).min(3).max(8) }),
  /** 月營收表要列出的台灣公司（名冊 id），依做什麼分組；數字由 src/content/financials/ 計算，不寫在這裡 */
  revenue: z.array(z.strictObject({ id: Slug, name: z.string().min(2).max(20), what: z.string().min(8).max(80), companies: z.array(Slug).min(2).max(14) })).min(4).max(9),
  watch: z.array(z.strictObject({ signal: z.string().min(6).max(60), why: z.string().min(12).max(180), src: SrcKey.optional() })).min(3).max(8),
  ...Meta,
});
export type ServerMarket = z.output<typeof serverMarket>;

// ───────────── 未來發展（future.yaml） ─────────────
/** 誰會先用到新一代機櫃 */
export const BUYER_IDS = ['hyperscale', 'neocloud', 'sovereign', 'enterprise', 'campus', 'edge'] as const;
export const serverFuture = futureSchema(BUYER_IDS, ['racks', 'servers', 'liquid', 'power', 'optics', 'packaging']);
