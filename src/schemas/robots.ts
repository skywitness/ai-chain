// 機器人專題（/robots/）的資料格式：src/data/robots/{parts,brains,work,market,start,future}.yaml 與 src/data/robots/catalog/*.yaml。
// 由 scripts/check-robots.ts 驗證；頁面經 src/lib/robots.ts 讀取。
import { z } from 'astro/zod';
import { Currency, IsoDate, PartialDate, Region, Slug } from './common';
import { Fact, Maker, Meta, Price, SrcKey, Status, Tip, futureSchema, unique } from './topic-kit';

// ───────────── 機器人比較（catalog/*.yaml） ─────────────
/** humanoid 雙足人形｜wheeled 輪式雙臂（上半身像人）｜quadruped 四足｜arm 工業手臂｜cobot 協作手臂｜mobile 倉儲搬運｜home 家用與陪伴｜service 商用服務與巡檢｜medical 手術與復健｜wearable 外骨骼 */
export const ROBOT_KINDS = ['humanoid', 'wheeled', 'quadruped', 'home', 'cobot', 'arm', 'mobile', 'service', 'medical', 'wearable'] as const;
/** sale 公開販售｜preorder 接受預訂｜business 只賣或只租給企業｜pilot 在客戶現場試用｜dev 研發中｜retired 停產 */
export const ROBOT_STATUS = ['sale', 'preorder', 'business', 'pilot', 'dev', 'retired'] as const;

export const robotCatalog = z
  .strictObject({
    robots: z
      .array(
        z.strictObject({
          id: Slug,
          name: z.string().min(1).max(40), // 台灣常見寫法或原名
          kind: z.enum(ROBOT_KINDS),
          maker: Maker,
          released: PartialDate, // 首次公開這一代的日期
          status: z.enum(ROBOT_STATUS),
          statusNote: z.string().max(110).optional(), // 例如「2026-09 起對企業出貨」
          previous: z.boolean().default(false), // 同一家已有更新的一代
          what: z.string().min(12).max(110), // 一句話：它是什麼、跟別的差在哪
          // 規格：官方沒寫就不填
          heightCm: z.number().positive().optional(),
          weightKg: z.number().positive().optional(), // 含電池
          payloadKg: z.number().positive().optional(), // 能拿多重；雙手合計或單手寫在 payloadNote
          payloadNote: z.string().max(60).optional(),
          reachCm: z.number().positive().optional(), // 手臂臂展（工業與協作手臂）
          dof: z.number().int().positive().optional(), // 全身自由度（可動關節數）
          dofNote: z.string().max(60).optional(), // 例如「含雙手」
          speedMps: z.number().positive().optional(), // 最快速度（公尺／秒）
          runtimeH: z.number().positive().optional(), // 一次充電用多久
          runtimeNote: z.string().max(60).optional(),
          hands: z.string().max(60).optional(), // 例如「五指靈巧手，每手 22 個自由度」
          compute: z.string().max(80).optional(), // 內建電腦
          srcSpec: SrcKey.optional(), // 規格出處；有填任何規格時必填
          prices: z.array(Price).max(4).default([]),
          traits: z.array(Fact).min(1).max(4),
          limits: z.array(Fact).max(3).default([]),
          url: z.url(), // 官方產品頁
          src: SrcKey,
        }),
      )
      .min(3),
    ...Meta,
  })
  .superRefine((d, ctx) => {
    unique(d.robots.map((r) => r.id), 'robots', ctx);
    for (const r of d.robots) {
      const spec = r.heightCm ?? r.weightKg ?? r.payloadKg ?? r.reachCm ?? r.dof ?? r.speedMps ?? r.runtimeH ?? r.hands ?? r.compute;
      if (spec !== undefined && !r.srcSpec) ctx.addIssue({ code: 'custom', path: ['robots'], message: `${r.id}: srcSpec is required when a spec is given` });
    }
  });
export type RobotCatalog = z.output<typeof robotCatalog>;
export type Robot = RobotCatalog['robots'][number];

// ───────────── 零件與供應商（parts.yaml） ─────────────
/** 一台人形機器人拆開來的十個部分 */
export const PART_IDS = ['compute', 'vision', 'motor', 'reducer', 'screw', 'hand', 'touch', 'battery', 'frame', 'software'] as const;
export const robotParts = z
  .strictObject({
    summary: z.string().min(60).max(360),
    parts: z
      .array(
        z.strictObject({
          id: z.enum(PART_IDS),
          name: z.string().min(2).max(20),
          nameEn: z.string().min(2).max(60),
          like: z.string().min(4).max(40), // 像人的什麼：「像肌肉」
          what: z.string().min(20).max(180), // 白話說明做什麼
          count: Fact.optional(), // 一台要幾個
          hard: Fact, // 難在哪裡、為什麼貴
          types: z.array(z.strictObject({ name: z.string().min(2).max(40), what: z.string().min(8).max(110), src: SrcKey })).max(5).default([]),
          suppliers: z.array(z.strictObject({ company: Slug.optional(), name: z.string().min(1).max(40), region: Region, what: z.string().min(4).max(90), src: SrcKey })).min(2).max(12),
          trends: z.array(Fact).max(3).default([]),
          glossary: z.array(Slug).default([]),
        }),
      )
      .length(PART_IDS.length),
    /** 成本拆解：每家機構的估法不同，不可以合併 */
    costs: z
      .array(
        z.strictObject({
          agency: z.string().max(40),
          robot: z.string().max(60), // 估的是哪一台
          date: PartialDate,
          totalLow: z.number().positive().optional(),
          totalHigh: z.number().positive().optional(),
          currency: Currency.optional(),
          shares: z.array(z.strictObject({ label: z.string().max(40), part: z.enum(PART_IDS).optional(), pct: z.number().positive().max(100) })).default([]),
          note: z.string().max(200).optional(),
          src: SrcKey,
        }),
      )
      .min(1),
    /** 台灣廠商：stage 要分清楚已經出貨、送樣、開發中 */
    taiwan: z
      .array(
        z.strictObject({
          company: Slug.optional(),
          name: z.string().min(2).max(30),
          ticker: z.string().max(12).optional(),
          part: z.enum([...PART_IDS, 'whole', 'maker'] as const), // whole 整機或系統整合｜maker 組裝代工
          what: z.string().min(8).max(110),
          stage: z.enum(['shipping', 'sampling', 'dev', 'announced']), // 已出貨｜送樣或小量｜開發中｜只有宣布
          date: PartialDate, // 這個狀態的消息日期
          src: SrcKey,
        }),
      )
      .min(8),
    risks: z.array(Fact).min(2).max(6),
    ...Meta,
  })
  .superRefine((d, ctx) => {
    unique(d.parts.map((p) => p.id), 'parts', ctx);
    unique(d.taiwan.map((t) => `${t.name}:${t.part}`), 'taiwan', ctx);
  });
export type RobotParts = z.output<typeof robotParts>;
export type RobotPart = RobotParts['parts'][number];

// ───────────── 機器人的大腦（brains.yaml） ─────────────
/** vla 看畫面、聽指令、出動作｜body 全身平衡與走路｜planner 規劃步驟｜world 世界模型（預演與產生訓練影片） */
export const BRAIN_KINDS = ['vla', 'body', 'planner', 'world'] as const;
export const robotBrains = z
  .strictObject({
    summary: z.string().min(60).max(360),
    models: z
      .array(
        z.strictObject({
          id: Slug,
          name: z.string().min(2).max(50),
          kind: z.enum(BRAIN_KINDS),
          maker: Maker,
          model: Slug.optional(), // /models/<id>/
          released: PartialDate,
          previous: z.boolean().default(false),
          access: z.enum(['weights', 'api', 'partner', 'closed']), // 可下載｜可用 API｜只給合作夥伴｜只用在自家機器人
          repo: z.string().regex(/^[\w.-]+\/[\w.-]+$/).optional(), // Hugging Face
          license: z.string().max(60).optional(),
          commercial: z.enum(['yes', 'conditional', 'no', 'unconfirmed']).optional(),
          paramsB: z.number().positive().optional(),
          what: z.string().min(12).max(120),
          traits: z.array(Fact).min(1).max(4),
          limits: z.array(Fact).max(3).default([]),
          needs: Fact.optional(), // 要什麼電腦才跑得動
          usedOn: z.array(z.string().max(40)).max(8).default([]), // 用在哪些機器人上
          src: SrcKey,
        }),
      )
      .min(8),
    /** 裝在機器人身上的電腦 */
    computers: z
      .array(
        z.strictObject({
          id: Slug,
          name: z.string().min(2).max(50),
          maker: Maker,
          released: PartialDate,
          power: z.string().max(60), // 算力，連同計算方式：「2,070 TFLOPS（FP4）」
          memoryGB: z.number().positive().optional(),
          watts: z.string().max(24).optional(),
          prices: z.array(Price).max(3).default([]),
          usedIn: z.array(z.string().max(40)).max(8).default([]),
          note: z.string().max(140).optional(),
          src: SrcKey,
        }),
      )
      .min(4),
    /** 模擬器、訓練工具與公開資料集 */
    tools: z
      .array(z.strictObject({ name: z.string().min(2).max(50), kind: z.enum(['sim', 'train', 'data']), maker: z.string().max(40), what: z.string().min(12).max(140), size: z.string().max(60).optional(), license: z.string().max(60).optional(), url: z.url(), src: SrcKey }))
      .min(5),
    /** 機器人怎麼學會動作：幾種訓練方法 */
    learning: z.array(z.strictObject({ name: z.string().min(2).max(20), what: z.string().min(20).max(180), good: z.string().min(6).max(100), bad: z.string().min(6).max(100), src: SrcKey })).min(3).max(6),
    limits: z.array(Fact).min(2).max(6), // 現在還做不到什麼
    ...Meta,
  })
  .superRefine((d, ctx) => {
    unique(d.models.map((m) => m.id), 'models', ctx);
    unique(d.computers.map((m) => m.id), 'computers', ctx);
  });
export type RobotBrains = z.output<typeof robotBrains>;
export type RobotBrain = RobotBrains['models'][number];

// ───────────── 誰已經在上班（work.yaml） ─────────────
/** daily 每天正式作業｜pilot 試用｜demo 示範或展示｜planned 已宣布、還沒開始｜ended 已結束 */
export const WORK_STAGES = ['daily', 'pilot', 'planned', 'demo', 'ended'] as const;
export const robotWork = z
  .strictObject({
    summary: z.string().min(60).max(360),
    sites: z
      .array(
        z.strictObject({
          id: Slug,
          robot: Slug.optional(), // catalog 裡的 id
          robotName: z.string().min(2).max(40),
          maker: Maker,
          customer: z.strictObject({ company: Slug.optional(), name: z.string().min(2).max(40) }),
          place: z.string().min(2).max(40), // 國家與城市或廠區
          region: Region,
          since: PartialDate,
          stage: z.enum(WORK_STAGES),
          units: z.number().int().positive().optional(), // 現場台數；只填有公布的
          field: z.enum(['factory', 'warehouse', 'store', 'home', 'hospital', 'inspection', 'other']),
          task: z.string().min(6).max(80), // 做什麼工作
          result: Fact.optional(), // 公布的成績
          claimedBy: z.enum(['maker', 'customer', 'both', 'media']), // 誰說的
          src: SrcKey,
        }),
      )
      .min(12),
    /** 訂單與產能：公司公布的，不是已經交貨的數字 */
    orders: z.array(z.strictObject({ maker: Maker, text: z.string().min(12).max(150), date: PartialDate, kind: z.enum(['order', 'capacity', 'delivered', 'target']), units: z.number().int().positive().optional(), src: SrcKey })).default([]),
    /** 讀新聞時要小心的地方 */
    cautions: z.array(Tip).min(2).max(6),
    ...Meta,
  })
  .superRefine((d, ctx) => unique(d.sites.map((s) => s.id), 'sites', ctx));
export type RobotWork = z.output<typeof robotWork>;
export type RobotSite = RobotWork['sites'][number];

// ───────────── 市場、台灣、安全與大事（market.yaml） ─────────────
const MarketRow = { agency: z.string().max(50), year: z.number().int(), status: Status, definition: z.string().max(200), src: SrcKey };
export const robotMarket = z.strictObject({
  summary: z.string().min(60).max(360),
  /** 每種機器人一年賣多少；同一個 kind 可以有很多年 */
  units: z.array(z.strictObject({ kind: z.enum(['industrial', 'cobot', 'professional', 'humanoid', 'vacuum', 'medical', 'logistics', 'quadruped']), units: z.number().positive(), region: z.enum(['global', 'china', 'taiwan', 'us', 'japan', 'korea', 'europe']).default('global'), ...MarketRow })).min(8),
  /** 市場規模（金額）；不同機構不能畫成同一條線 */
  value: z.array(z.strictObject({ segment: z.string().max(40), value: z.number().positive(), unit: z.enum(['million', 'billion']), currency: Currency, ...MarketRow })).min(3),
  /** 每萬名製造業員工使用的工業機器人數 */
  density: z.array(z.strictObject({ place: z.string().max(20), year: z.number().int(), value: z.number().positive(), src: SrcKey })).default([]),
  funding: z.array(z.strictObject({ date: PartialDate, maker: Maker, kind: z.enum(['round', 'ipo', 'acquisition']), usdMillion: z.number().positive().optional(), valuationUsdBillion: z.number().positive().optional(), text: z.string().min(12).max(150), src: SrcKey })).min(5),
  events: z.array(z.strictObject({ date: PartialDate, title: z.string().min(6).max(50), text: z.string().min(12).max(170), src: SrcKey })).min(8),
  taiwan: z.strictObject({ summary: z.string().min(60).max(360), points: z.array(Fact).min(3).max(8) }),
  safety: z.array(Tip).min(3).max(7), // 安全標準、法規、資安與隱私
  watch: z.array(z.strictObject({ signal: z.string().min(6).max(60), why: z.string().min(12).max(180), src: SrcKey.optional() })).min(3).max(8),
  ...Meta,
});
export type RobotMarket = z.output<typeof robotMarket>;

// ───────────── 買一台或自己做（start.yaml） ─────────────
export const robotStart = z
  .strictObject({
    items: z
      .array(
        z.strictObject({
          id: Slug,
          robot: Slug.optional(), // catalog 裡的 id
          name: z.string().min(2).max(50),
          maker: Maker,
          group: z.enum(['kit', 'arm', 'desk', 'dog', 'humanoid', 'home', 'part']), // 教學套件｜桌上手臂｜桌上陪伴｜四足｜人形｜家用｜電腦與感測器
          what: z.string().min(12).max(120),
          can: z.array(z.string().min(4).max(60)).min(1).max(5), // 可以拿來做什麼
          needs: z.string().max(130).optional(), // 還需要什麼：電腦、顯示卡、3D 列印…
          skill: z.enum(['none', 'some', 'code', 'research']), // 不用寫程式｜會一點｜要會寫程式｜研究等級
          prices: z.array(Price).min(1).max(4), // 有台灣售價就放第一個
          taiwan: z.enum(['official', 'reseller', 'import', 'no', 'unconfirmed']), // 台灣官方販售｜經銷商｜要從國外買｜不賣到台灣｜未證實
          taiwanNote: z.string().max(110).optional(),
          limits: z.array(Fact).max(3).default([]),
          url: z.url(),
          src: SrcKey,
        }),
      )
      .min(10),
    /** 建議組合：總價自動加總 */
    plans: z
      .array(
        z.strictObject({
          id: Slug,
          title: z.string().min(4).max(30),
          who: z.string().min(10).max(90),
          parts: z.array(z.strictObject({ name: z.string().max(70), item: Slug.optional(), priceTWD: z.number().int().nonnegative(), estimated: z.boolean().default(false), src: SrcKey })).min(1).max(8), // estimated：由外幣換算或估計
          first: z.string().min(12).max(160), // 第一個專案做什麼
          caveat: z.string().min(10).max(150),
          pick: z.boolean().default(false),
        }),
      )
      .min(3)
      .max(6),
    steps: z.array(Tip).min(3).max(7), // 第一次動手的步驟
    learn: z.array(z.strictObject({ name: z.string().max(60), what: z.string().min(8).max(110), lang: z.enum(['zh', 'en', 'both']), free: z.boolean(), url: z.url(), src: SrcKey })).min(3).max(10),
    tips: z.array(Tip).min(3).max(8), // 買之前注意：關稅、保固、隱私、噪音、安全
    usdTwd: z.strictObject({ rate: z.number().positive(), asOf: IsoDate, src: SrcKey }),
    ...Meta,
  })
  .superRefine((d, ctx) => {
    const ids = d.items.map((x) => x.id);
    unique(ids, 'items', ctx);
    for (const p of d.plans) for (const x of p.parts) if (x.item && !ids.includes(x.item)) ctx.addIssue({ code: 'custom', path: ['plans'], message: `${p.id}: unknown item "${x.item}"` });
  });
export type RobotStart = z.output<typeof robotStart>;
export type RobotItem = RobotStart['items'][number];

// ───────────── 未來發展（future.yaml） ─────────────
export const PLACE_IDS = ['factory', 'warehouse', 'store', 'hospital', 'care', 'home', 'construction', 'farm', 'inspection'] as const;
export const robotFuture = futureSchema(PLACE_IDS, ['humanoid', 'industrial', 'service', 'all']);
export type RobotFuture = z.output<typeof robotFuture>;
