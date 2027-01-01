// 自駕車專題（/driving/）的資料格式：src/data/driving/{services,cars,tech,safety,market,future}.yaml。
// 由 scripts/check-driving.ts 驗證；頁面經 src/lib/driving.ts 讀取。共用的部分在 topic-kit.ts。
import { z } from 'astro/zod';
import { Currency, PartialDate, Region, Slug } from './common';
import { Fact, Maker, Meta, Price, SrcKey, Status, Tip, futureSchema, unique } from './topic-kit';

// ───────────── Robotaxi、卡車、送貨車、巴士（services.yaml） ─────────────
export const SERVICE_KINDS = ['robotaxi', 'truck', 'delivery', 'bus', 'site'] as const; // site：礦區、港口等封閉場域
/** driverless 車上沒人、對外收費或載客｜attended 車上還有安全員｜testing 測試，一般人坐不到｜planned 已宣布｜stopped 已停止 */
export const SERVICE_STAGES = ['driverless', 'attended', 'testing', 'planned', 'stopped'] as const;
const Count = z.strictObject({ value: z.number().positive(), asOf: PartialDate, note: z.string().max(110).optional(), src: SrcKey });
export const drivingServices = z
  .strictObject({
    summary: z.string().min(60).max(360),
    operators: z
      .array(
        z.strictObject({
          id: Slug,
          name: z.string().min(2).max(40), // 服務名稱：Waymo、蘿蔔快跑
          kind: z.enum(SERVICE_KINDS),
          maker: Maker,
          vehicle: z.string().max(90).optional(), // 用什麼車
          sensing: z.enum(['fusion', 'vision']).optional(), // fusion 相機＋光達＋雷達｜vision 只用相機
          sensors: Fact.optional(), // 感測器數量
          fleet: Count.optional(), // 車輛數
          ridesPerWeek: Count.optional(),
          driverlessKm: Count.optional(), // 累計車上無人的里程（公里）
          what: z.string().min(12).max(120),
          traits: z.array(Fact).min(1).max(5),
          limits: z.array(Fact).max(3).default([]),
          url: z.url(),
          src: SrcKey,
        }),
      )
      .min(8),
    /** 一個營運者在一個城市（或一條卡車路線）一筆 */
    cities: z
      .array(
        z.strictObject({
          operator: Slug,
          city: z.string().min(2).max(40), // 中文地名
          country: z.string().min(2).max(20),
          region: Region,
          stage: z.enum(SERVICE_STAGES),
          since: PartialDate, // 進入這個階段的日期；planned 填預定日期
          how: z.string().max(90).optional(), // 怎麼叫車、範圍、時段
          fare: z.string().max(70).optional(), // 收費
          fleet: z.number().int().positive().optional(),
          src: SrcKey,
        }),
      )
      .min(25),
    /** 搭乘體驗與怎麼叫車 */
    ride: z.array(Tip).min(2).max(6),
    ...Meta,
  })
  .superRefine((d, ctx) => {
    const ids = d.operators.map((o) => o.id);
    unique(ids, 'operators', ctx);
    unique(d.cities.map((c) => `${c.operator}:${c.city}`), 'cities', ctx);
    for (const c of d.cities) if (!ids.includes(c.operator)) ctx.addIssue({ code: 'custom', path: ['cities'], message: `unknown operator "${c.operator}"` });
  });
export type DrivingServices = z.output<typeof drivingServices>;
export type DrivingOperator = DrivingServices['operators'][number];
export type DrivingCity = DrivingServices['cities'][number];

// ───────────── 買得到的車（cars.yaml） ─────────────
/** on 手要放在方向盤上｜off 可以放手、眼睛要看路｜eyes 特定條件下可以不看路（L3） */
export const HANDS = ['on', 'off', 'eyes'] as const;
export const drivingCars = z
  .strictObject({
    summary: z.string().min(60).max(360),
    /** SAE L0–L5，用生活化的說法 */
    levels: z.array(z.strictObject({ level: z.number().int().min(0).max(5), name: z.string().min(2).max(20), who: z.string().min(6).max(70), text: z.string().min(20).max(160), example: z.string().min(4).max(90), src: SrcKey })).length(6),
    systems: z
      .array(
        z.strictObject({
          id: Slug,
          name: z.string().min(2).max(50), // 系統名稱：FSD（監督版）
          maker: Maker,
          cars: z.string().min(2).max(110), // 用在哪些車
          level: z.enum(['L2', 'L2+', 'L3', 'L4']), // 以法規或原廠說法為準；L2+ 是業界俗稱
          hands: z.enum(HANDS),
          released: PartialDate, // 首次開放給車主
          version: z.string().max(40).optional(), // 目前版本
          roads: z.enum(['highway', 'highway-city', 'parking']), // 能用的道路
          roadsNote: z.string().max(90).optional(), // 速度上限、天候限制
          sensors: z.string().max(90).optional(),
          chip: z.string().max(70).optional(),
          regions: z.string().min(2).max(90), // 哪些國家可以用
          prices: z.array(Price).max(3).default([]),
          taiwan: z.enum(['yes', 'limited', 'no', 'unconfirmed']), // 台灣的車能不能用
          taiwanNote: z.string().max(130).optional(),
          what: z.string().min(12).max(120),
          traits: z.array(Fact).min(1).max(4),
          limits: z.array(Fact).max(3).default([]),
          url: z.url(),
          src: SrcKey,
        }),
      )
      .min(15),
    /** 在台灣買車時怎麼看輔助駕駛 */
    buying: z.array(Tip).min(4).max(9),
    ...Meta,
  })
  .superRefine((d, ctx) => unique(d.systems.map((s) => s.id), 'systems', ctx));
export type DrivingCars = z.output<typeof drivingCars>;
export type DrivingSystem = DrivingCars['systems'][number];

// ───────────── 感測器、晶片與模型（tech.yaml） ─────────────
export const DRIVE_PARTS = ['camera', 'lidar', 'radar', 'map', 'computer', 'software', 'chassis', 'remote'] as const;
export const drivingTech = z
  .strictObject({
    summary: z.string().min(60).max(360),
    parts: z
      .array(
        z.strictObject({
          id: z.enum(DRIVE_PARTS),
          name: z.string().min(2).max(20),
          nameEn: z.string().min(2).max(60),
          like: z.string().min(4).max(40), // 像人的什麼
          what: z.string().min(20).max(180),
          good: z.string().min(6).max(110),
          bad: z.string().min(6).max(110),
          count: Fact.optional(), // 一台車用幾個
          cost: Fact.optional(),
          suppliers: z.array(z.strictObject({ company: Slug.optional(), name: z.string().min(1).max(40), region: Region, what: z.string().min(4).max(90), src: SrcKey })).min(2).max(12),
          trends: z.array(Fact).max(3).default([]),
          glossary: z.array(Slug).default([]),
        }),
      )
      .length(DRIVE_PARTS.length),
    /** 技術路線的差別 */
    routes: z.array(z.strictObject({ name: z.string().min(2).max(30), what: z.string().min(20).max(200), who: z.string().min(2).max(90), good: z.string().min(6).max(110), bad: z.string().min(6).max(110), src: SrcKey })).min(3).max(6),
    chips: z
      .array(
        z.strictObject({
          id: Slug,
          name: z.string().min(2).max(50),
          maker: Maker,
          released: PartialDate, // 開始量產裝車，或發表日期（寫在 note）
          power: z.string().max(60), // 算力，連同精度
          process: z.string().max(40).optional(),
          watts: z.string().max(24).optional(),
          usedIn: z.array(z.string().max(40)).max(8).default([]),
          note: z.string().max(140).optional(),
          src: SrcKey,
        }),
      )
      .min(7),
    models: z
      .array(
        z.strictObject({
          id: Slug,
          name: z.string().min(2).max(50),
          maker: Maker,
          released: PartialDate,
          access: z.enum(['weights', 'api', 'partner', 'closed']),
          repo: z.string().regex(/^[\w.-]+\/[\w.-]+$/).optional(), // Hugging Face 或 GitHub
          license: z.string().max(60).optional(),
          what: z.string().min(12).max(130),
          facts: z.array(Fact).min(1).max(4),
          src: SrcKey,
        }),
      )
      .min(6),
    /** 一台車的自駕設備或整車成本：各家口徑不同 */
    costs: z.array(z.strictObject({ who: Maker, what: z.string().min(4).max(90), date: PartialDate, value: z.number().positive(), currency: Currency, kind: z.enum(['actual', 'target', 'estimate']), note: z.string().max(140).optional(), src: SrcKey })).min(3),
    taiwan: z
      .array(
        z.strictObject({
          company: Slug.optional(),
          name: z.string().min(2).max(30),
          ticker: z.string().max(12).optional(),
          part: z.enum([...DRIVE_PARTS, 'vehicle', 'service'] as const), // vehicle 整車或代工｜service 營運與系統整合
          what: z.string().min(8).max(110),
          stage: z.enum(['shipping', 'sampling', 'dev', 'announced']),
          date: PartialDate,
          src: SrcKey,
        }),
      )
      .min(8),
    ...Meta,
  })
  .superRefine((d, ctx) => {
    unique(d.parts.map((p) => p.id), 'parts', ctx);
    unique(d.chips.map((p) => p.id), 'chips', ctx);
    unique(d.models.map((p) => p.id), 'models', ctx);
    unique(d.taiwan.map((t) => `${t.name}:${t.part}`), 'taiwan', ctx);
  });
export type DrivingTech = z.output<typeof drivingTech>;
export type DrivingPart = DrivingTech['parts'][number];

// ───────────── 安全與法規（safety.yaml） ─────────────
export const drivingSafety = z
  .strictObject({
    summary: z.string().min(60).max(360),
    /** 安全統計：誰算的、跟什麼比，一定要寫清楚 */
    stats: z
      .array(
        z.strictObject({
          who: z.string().min(2).max(40), // 哪一家的車
          measure: z.string().min(4).max(70), // 造成受傷的事故、安全氣囊彈開…
          value: z.string().min(1).max(50), // 「少 82%」「每 750 萬英里 1 次」
          compared: z.string().min(4).max(110), // 跟誰比、怎麼算
          period: z.string().min(4).max(50),
          by: z.enum(['maker', 'third', 'government']), // 公司自己算｜第三方研究｜政府
          src: SrcKey,
        }),
      )
      .min(6),
    incidents: z
      .array(
        z.strictObject({
          id: Slug,
          date: PartialDate,
          who: Maker,
          place: z.string().min(2).max(40),
          driverless: z.boolean(), // 當時車上沒有安全員或駕駛不用負責
          what: z.string().min(20).max(220),
          result: z.string().min(8).max(180), // 調查結果、召回、罰款、停駛
          lesson: z.string().min(8).max(130),
          src: SrcKey,
        }),
      )
      .min(8),
    rules: z
      .array(
        z.strictObject({
          place: z.string().min(2).max(24), // 國家或州
          region: Region,
          name: z.string().min(4).max(70), // 法規名稱
          status: z.enum(['active', 'passed', 'draft']), // 已生效｜已通過、還沒生效｜草案
          date: PartialDate,
          text: z.string().min(16).max(200), // 允許什麼、不允許什麼
          liability: z.string().max(110).optional(), // 出事誰負責
          src: SrcKey,
        }),
      )
      .min(10),
    taiwan: z.array(Tip).min(3).max(7), // 台灣的法規與實驗
    cautions: z.array(Tip).min(3).max(6), // 怎麼看安全數字與新聞
    ...Meta,
  })
  .superRefine((d, ctx) => unique(d.incidents.map((i) => i.id), 'incidents', ctx));
export type DrivingSafety = z.output<typeof drivingSafety>;

// ───────────── 市場、台灣與大事（market.yaml） ─────────────
const MarketRow = { agency: z.string().max(50), year: z.number().int(), status: Status, definition: z.string().max(200), src: SrcKey };
export const drivingMarket = z.strictObject({
  summary: z.string().min(60).max(360),
  /** 數量與普及率：車隊、光達出貨、新車裝 L2 的比例… */
  numbers: z.array(z.strictObject({ id: Slug, label: z.string().min(4).max(50), value: z.number().positive(), unit: z.string().min(1).max(16), region: z.enum(['global', 'china', 'taiwan', 'us', 'japan', 'europe']).default('global'), ...MarketRow })).min(8),
  value: z.array(z.strictObject({ segment: z.string().max(40), value: z.number().positive(), unit: z.enum(['million', 'billion']), currency: Currency, ...MarketRow })).min(3),
  funding: z.array(z.strictObject({ date: PartialDate, maker: Maker, kind: z.enum(['round', 'ipo', 'acquisition', 'exit']), usdMillion: z.number().positive().optional(), valuationUsdBillion: z.number().positive().optional(), text: z.string().min(12).max(150), src: SrcKey })).min(6),
  events: z.array(z.strictObject({ date: PartialDate, title: z.string().min(6).max(50), text: z.string().min(12).max(170), src: SrcKey })).min(10),
  /** 一趟車賺不賺錢：車價、遠端支援、每天趟數 */
  economics: z.array(Fact).min(3).max(8),
  taiwan: z.strictObject({ summary: z.string().min(60).max(360), points: z.array(Fact).min(3).max(8) }),
  watch: z.array(z.strictObject({ signal: z.string().min(6).max(60), why: z.string().min(12).max(180), src: SrcKey.optional() })).min(3).max(8),
  ...Meta,
});
export type DrivingMarket = z.output<typeof drivingMarket>;

// ───────────── 未來發展（future.yaml） ─────────────
export const DRIVE_PLACES = ['robotaxi', 'private', 'truck', 'bus', 'delivery', 'site', 'parking', 'rural'] as const;
export const drivingFuture = futureSchema(DRIVE_PLACES, ['robotaxi', 'private', 'truck', 'all']);
export type DrivingFuture = z.output<typeof drivingFuture>;

