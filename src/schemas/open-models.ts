// 開源模型專題（/models/open/、/models/open/hardware/）的資料格式。
//   src/data/open-models/families/<id>.yaml  一個模型系列一個檔：分支、每個分支的版本、社群衍生版
//   src/data/open-models/media.yaml          圖像、影片、語音的開源模型
//   src/data/open-models/machines.yaml       機器、售價、建議配置、實測速度、租用價格
//   src/data/open-models/hf.json             檔案大小、下載次數（scripts/harvest/open-models.ts 產生，不要手改）
// 由 scripts/check-open-models.ts 驗證；頁面經 src/lib/open-models.ts 讀取。
import { z } from 'astro/zod';
import { Editorial, IsoDate, PartialDate, Slug, Source } from './common';

const SrcKey = z.string().min(1); // key into the file's `sources` map
const Repo = z.string().regex(/^[\w.-]+\/[\w.-]+$/, 'Hugging Face repo "org/name"');
const Fact = z.strictObject({ text: z.string().min(10).max(200), src: SrcKey });
const Commercial = z.enum(['yes', 'conditions', 'no']); // 可商用｜有條件（營收門檻、須標示名稱、禁止特定用途…）｜不可商用
const Sources = z.record(z.string(), Source);

// ───────────── 模型系列 ─────────────
export const openVariant = z.strictObject({
  id: Slug,
  name: z.string().min(2).max(60),
  released: PartialDate,
  /** 這個版本在 src/content/models/<model>.mdx 的 versions[].id；有才填，用來帶出 AA 分數 */
  version: Slug.optional(),
  repo: Repo, // 官方權重
  gguf: Repo.optional(), // 有各種量化檔的 repo（llama.cpp、Ollama、LM Studio 可用），檔案大小由腳本讀取
  totalB: z.number().positive(), // 總參數（十億）
  activeB: z.number().positive().optional(), // MoE：每次實際動用的參數（十億）
  /** 4 位元檔裡可以留在 SSD 或一般記憶體、不必放進顯示卡的部分（GB），例如 Qwen4 的詞組查詢表；來源寫在 traits 或 limits */
  offloadGB: z.number().positive().optional(),
  contextK: z.number().int().positive(), // 上下文長度，千 Token（262144 → 256，1048576 → 1024）
  inputs: z.array(z.enum(['text', 'image', 'audio', 'video'])).min(1),
  license: z.string().min(2).max(60),
  commercial: Commercial,
  /** 和同系列其他分支比，它的特性或差別 */
  trait: z.string().min(12).max(110),
  /** 專門用途；一般聊天、問答用的模型不填 */
  task: z.enum(['code', 'docs', 'embed', 'translate', 'speech', 'computer', 'guard', 'medical', 'research']).optional(),
  status: z.enum(['current', 'older']), // older：官方已有更新的版本，但仍可下載
  src: SrcKey,
});
export const openFamily = z
  .strictObject({
    id: Slug,
    model: Slug.optional(), // src/data/models-index.yaml 的系列 id（有 /models/<id>/ 頁才填）
    name: z.string().min(2).max(30),
    maker: z.strictObject({ company: Slug.optional(), name: z.string().min(1).max(30) }), // company：名冊 id
    origin: z.enum(['US', 'CN', 'EU', 'TW', 'KR', 'CA', 'other']),
    order: z.number().int().positive(),
    tagline: z.string().min(8).max(36), // 一句話特色
    summary: z.string().min(60).max(260),
    traits: z.array(Fact).min(2).max(4), // 整個系列的特性
    limits: z.array(Fact).min(1).max(3), // 限制與要注意的事
    startWith: z.strictObject({ variant: Slug, why: z.string().min(10).max(90) }), // 想先試的話，從哪個開始
    branches: z
      .array(z.strictObject({ id: Slug, name: z.string().min(2).max(24), what: z.string().min(10).max(110), variants: z.array(openVariant).min(1).max(8) }))
      .min(1)
      .max(6),
    /** 別人以它為基礎做的版本：微調、量化、蒸餾、合併、給特定軟體用的轉檔 */
    community: z
      .array(z.strictObject({ name: z.string().min(2).max(60), by: z.string().min(1).max(40), kind: z.enum(['finetune', 'quant', 'distill', 'merge', 'prune', 'speculative']), what: z.string().min(12).max(140), license: z.string().max(60).optional(), repo: Repo, src: SrcKey }))
      .max(6)
      .default([]),
    sources: Sources,
    asOf: IsoDate,
    editorial: Editorial,
  })
  .superRefine((f, ctx) => {
    const all = f.branches.flatMap((b) => b.variants);
    const ids = all.map((v) => v.id);
    ids.forEach((x, i) => ids.indexOf(x) !== i && ctx.addIssue({ code: 'custom', path: ['branches'], message: `duplicate variant "${x}"` }));
    if (!ids.includes(f.startWith.variant)) ctx.addIssue({ code: 'custom', path: ['startWith'], message: 'variant must be one of branches[].variants[].id' });
    for (const v of all) {
      if (v.activeB && v.activeB > v.totalB) ctx.addIssue({ code: 'custom', path: ['branches'], message: `${v.id}: activeB > totalB` });
      if (v.version && !f.model) ctx.addIssue({ code: 'custom', path: ['branches'], message: `${v.id}: version needs the family's model id` });
    }
  });
export type OpenFamily = z.output<typeof openFamily>;
export type OpenVariant = z.output<typeof openVariant>;

// ───────────── 圖像、影片、語音 ─────────────
export const openMedia = z.strictObject({
  models: z
    .array(
      z.strictObject({
        id: Slug,
        name: z.string().min(2).max(60),
        kind: z.enum(['image', 'video', 'asr', 'tts', 'music']), // 生圖｜影片｜語音轉文字｜文字轉語音｜音樂
        maker: z.strictObject({ company: Slug.optional(), name: z.string().min(1).max(30) }),
        model: Slug.optional(), // /models/<id>/
        released: PartialDate,
        repo: Repo,
        paramsB: z.number().positive().optional(),
        /** 官方或軟體文件寫明的記憶體需求；查不到就不填 */
        memoryGB: z.number().positive().optional(),
        memoryNote: z.string().max(120).optional(),
        what: z.string().min(12).max(120),
        zh: z.enum(['yes', 'partial', 'no', 'unconfirmed']), // 中文（提示詞或語音）
        zhNote: z.string().max(100).optional(),
        license: z.string().min(2).max(60),
        commercial: Commercial,
        src: SrcKey,
        memorySrc: SrcKey.optional(),
      }),
    )
    .min(6)
    .max(24),
  sources: Sources,
  asOf: IsoDate,
  editorial: Editorial,
});
export type OpenMedia = z.output<typeof openMedia>['models'][number];

// ───────────── 影片模型（/models/open/video/） ─────────────
/** 生成影片｜人物與對嘴｜修改影片｜放大與修復｜可操控的世界 */
export const VIDEO_GROUPS = ['generate', 'people', 'edit', 'upscale', 'world'] as const;
export const openVideo = z
  .strictObject({
    models: z
      .array(
        z.strictObject({
          id: Slug,
          name: z.string().min(2).max(50),
          group: z.enum(VIDEO_GROUPS),
          maker: z.strictObject({ company: Slug.optional(), name: z.string().min(1).max(30) }),
          model: Slug.optional(), // /models/<id>/
          released: PartialDate, // 權重公開的日期
          repo: Repo,
          gguf: Repo.optional(), // 壓縮檔
          paramsB: z.number().positive().optional(),
          status: z.enum(['current', 'previous']).default('current'), // previous：較早的模型，但仍很多人用
          inputs: z.array(z.enum(['text', 'image', 'video', 'audio'])).min(1),
          sound: z.boolean(), // 會不會同時生成聲音
          maxRes: z.string().max(24).optional(), // 例如 "1080p"、"4K（放大後）"
          maxSec: z.number().positive().optional(), // 一次生成最長幾秒
          fps: z.number().positive().optional(),
          what: z.string().min(12).max(120), // 一句話：做什麼、跟別的差在哪
          traits: z.array(z.strictObject({ text: z.string().min(8).max(130), src: SrcKey })).min(1).max(4),
          limits: z.array(z.strictObject({ text: z.string().min(8).max(130), src: SrcKey })).max(3).default([]),
          /** 官方或軟體文件寫明的顯示記憶體需求，由小到大 */
          vram: z.array(z.strictObject({ gb: z.number().positive(), how: z.string().min(2).max(90), src: SrcKey })).max(4).default([]),
          /** 生成一段影片要多久；只收寫明顯示卡、長度與解析度的 */
          speed: z.array(z.strictObject({ gpu: z.string().max(40), clip: z.string().max(50), seconds: z.number().positive(), note: z.string().max(80).optional(), src: SrcKey })).max(4).default([]),
          /** 分支：其他尺寸、加速版、壓縮檔、控制用外掛 */
          variants: z.array(z.strictObject({ name: z.string().min(2).max(60), repo: Repo, kind: z.enum(['size', 'fast', 'quant', 'control', 'finetune', 'older']), what: z.string().min(8).max(110) })).max(8).default([]),
          zh: z.enum(['yes', 'partial', 'no', 'unconfirmed']), // 中文提示詞
          zhNote: z.string().max(100).optional(),
          license: z.string().min(2).max(60),
          commercial: Commercial,
          licenseNote: z.string().max(120).optional(),
          src: SrcKey,
        }),
      )
      .min(3)
      .max(40),
    /** 怎麼開始、買什麼顯示卡、法律提醒 */
    tips: z.array(z.strictObject({ title: z.string().min(4).max(30), text: z.string().min(20).max(220), src: SrcKey.optional() })).default([]),
    sources: Sources,
    asOf: IsoDate,
    editorial: Editorial,
  })
  .superRefine((d, ctx) => {
    const ids = d.models.map((m) => m.id);
    ids.forEach((x, i) => ids.indexOf(x) !== i && ctx.addIssue({ code: 'custom', path: ['models'], message: `duplicate "${x}"` }));
  });
export type OpenVideoData = z.output<typeof openVideo>;
export type OpenVideoModel = OpenVideoData['models'][number];

// ───────────── 機器 ─────────────
export const MACHINE_GROUPS = ['phone', 'laptop', 'gpu', 'mac', 'mini', 'workstation'] as const;
export const openMachines = z
  .strictObject({
    machines: z
      .array(
        z.strictObject({
          id: Slug,
          name: z.string().min(2).max(50),
          group: z.enum(MACHINE_GROUPS),
          order: z.number().int().positive(),
          memoryGB: z.number().positive(), // 顯示卡記憶體或統一記憶體
          usableGB: z.number().positive(), // 扣掉系統保留後，模型大約能用的量
          usableNote: z.string().max(120).optional(),
          bandwidthGBs: z.number().positive(),
          powerW: z.number().positive().optional(), // 整張卡或整機的最大功耗
          scope: z.enum(['card', 'system']), // 價格是只有顯示卡，還是整台電腦
          priceTWD: z.number().int().positive(),
          priceNote: z.string().max(140).optional(),
          good: z.string().min(8).max(110),
          bad: z.string().min(8).max(110),
          srcPrice: SrcKey,
          srcSpec: SrcKey,
        }),
      )
      .min(8),
    builds: z
      .array(
        z.strictObject({
          id: Slug,
          title: z.string().min(4).max(30),
          who: z.string().min(10).max(90), // 適合誰
          machine: Slug, // machines[].id，用來算跑得動哪些模型
          count: z.number().int().positive().default(1),
          parts: z.array(z.strictObject({ what: z.string().max(20), name: z.string().max(90), priceTWD: z.number().int().nonnegative(), src: SrcKey })).min(1),
          runs: z.array(z.strictObject({ variant: Slug, note: z.string().max(80) })).min(1).max(5), // 建議在這台上跑的模型
          caveat: z.string().min(10).max(150),
          pick: z.boolean().default(false), // 本站認為多數人從這裡開始最合適
        }),
      )
      .min(3)
      .max(8),
    speeds: z.array(
      z.strictObject({
        machine: Slug,
        variant: Slug.optional(), // openVariant id（有收錄才填）
        model: z.string().min(2).max(60),
        quant: z.string().min(2).max(30),
        genTps: z.number().positive(), // 產生文字的速度（Token／秒，單一使用者）
        promptTps: z.number().positive().optional(), // 讀題速度
        engine: z.string().max(40),
        date: PartialDate,
        note: z.string().max(140).optional(),
        src: SrcKey,
      }),
    ),
    rental: z.array(z.strictObject({ gpu: z.string().max(40), memoryGB: z.number().positive(), provider: z.string().max(30), usdPerHour: z.number().positive(), note: z.string().max(120).optional(), src: SrcKey })).default([]),
    /** 同一個模型用雲端 API 的價格，用來算「買機器多久回本」 */
    api: z.array(z.strictObject({ variant: Slug, provider: z.string().max(30), inputUsd: z.number().nonnegative(), outputUsd: z.number().nonnegative(), src: SrcKey })).default([]),
    /** 買之前要注意的事 */
    tips: z.array(z.strictObject({ title: z.string().min(4).max(30), text: z.string().min(20).max(220), src: SrcKey.optional() })).default([]),
    electricity: z.strictObject({ twdPerKwh: z.number().positive(), note: z.string().max(140), src: SrcKey }),
    usdTwd: z.strictObject({ rate: z.number().positive(), asOf: IsoDate, src: SrcKey }),
    sources: Sources,
    asOf: IsoDate,
    editorial: Editorial,
  })
  .superRefine((d, ctx) => {
    const ids = d.machines.map((m) => m.id);
    ids.forEach((x, i) => ids.indexOf(x) !== i && ctx.addIssue({ code: 'custom', path: ['machines'], message: `duplicate "${x}"` }));
    for (const m of d.machines) if (m.usableGB > m.memoryGB) ctx.addIssue({ code: 'custom', path: ['machines'], message: `${m.id}: usableGB > memoryGB` });
    for (const [k, list] of [['builds', d.builds.map((b) => b.machine)], ['speeds', d.speeds.map((s) => s.machine)]] as const)
      for (const x of list) if (!ids.includes(x)) ctx.addIssue({ code: 'custom', path: [k], message: `unknown machine "${x}"` });
  });
export type OpenMachines = z.output<typeof openMachines>;
export type OpenMachine = OpenMachines['machines'][number];

// ───────────── 資料中心機器（/models/open/servers/） ─────────────
export const openServers = z
  .strictObject({
    servers: z
      .array(
        z.strictObject({
          id: Slug,
          name: z.string().min(2).max(40),
          kind: z.enum(['station', 'server', 'rack']), // 桌邊工作站｜一台伺服器｜整個機櫃
          gpu: z.string().min(2).max(40),
          gpus: z.number().int().positive(),
          memGB: z.number().positive(), // 全部 GPU 記憶體（HBM／GDDR）
          slowGB: z.number().positive().optional(), // GPU 也能直接用、但慢很多的 CPU 記憶體
          bandwidthTBs: z.number().positive(), // 全部 GPU 的記憶體頻寬合計
          powerKW: z.string().max(24).optional(), // 例如 "14.5"、"132–142"
          price: z.strictObject({ lowUsd: z.number().positive(), highUsd: z.number().positive(), kind: z.enum(['listing', 'estimate']), note: z.string().min(6).max(140) }),
          twdNote: z.string().max(110).optional(), // 台灣的報價
          good: z.string().min(8).max(120),
          bad: z.string().min(8).max(120),
          rent: z.array(z.strictObject({ provider: z.string().max(24), usdPerGpuHour: z.number().positive(), note: z.string().max(70).optional(), src: SrcKey })).max(5).default([]),
          srcPrice: z.array(SrcKey).min(1).max(3),
          srcSpec: SrcKey,
          srcPower: SrcKey.optional(),
          srcTwd: SrcKey.optional(),
        }),
      )
      .min(3),
    /** 白話解釋型號差別 */
    terms: z.array(z.strictObject({ term: z.string().min(2).max(40), text: z.string().min(12).max(170), src: SrcKey })).min(2),
    speeds: z.array(z.strictObject({ server: Slug, variant: Slug.optional(), model: z.string().min(2).max(50), quant: z.string().max(40).optional(), users: z.enum(['one', 'full']), tps: z.number().positive(), note: z.string().max(120).optional(), src: SrcKey })).default([]),
    tips: z.array(z.strictObject({ title: z.string().min(4).max(30), text: z.string().min(20).max(220), src: SrcKey.optional() })).default([]),
    sources: Sources,
    asOf: IsoDate,
    editorial: Editorial,
  })
  .superRefine((d, ctx) => {
    const ids = d.servers.map((s) => s.id);
    ids.forEach((x, i) => ids.indexOf(x) !== i && ctx.addIssue({ code: 'custom', path: ['servers'], message: `duplicate "${x}"` }));
    for (const s of d.servers) if (s.price.lowUsd > s.price.highUsd) ctx.addIssue({ code: 'custom', path: ['servers'], message: `${s.id}: lowUsd > highUsd` });
    for (const s of d.speeds) if (!ids.includes(s.server)) ctx.addIssue({ code: 'custom', path: ['speeds'], message: `unknown server "${s.server}"` });
  });
export type OpenServers = z.output<typeof openServers>;
export type OpenServer = OpenServers['servers'][number];

// ───────────── hf.json ─────────────
/** quants：檔案大小（GB，十進位），key 是量化等級，例如 "Q4_K_M" */
export interface HfRepo { bytesGB?: number; paramsB?: number; downloads?: number; likes?: number; license?: string; gated?: boolean; created?: string; quants?: Record<string, number>; error?: string }
export interface HfData { asOf: string; repos: Record<string, HfRepo> }
