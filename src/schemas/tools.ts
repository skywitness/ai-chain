// AI 工具專題（/tools/）的資料格式。一個工具一個檔：src/data/tools/<id>.yaml。
// 由 scripts/check-topics.ts 驗證（schema、來源 key、名冊／模型／文章／工具 id）；頁面經 src/lib/tools-data.ts 讀取。
import { z } from 'astro/zod';
import { Editorial, IsoDate, PartialDate, Slug, Source } from './common';

const SrcKey = z.string().min(1); // key into the file's `sources` map
/** 一句有來源的事實 */
const Fact = z.strictObject({ text: z.string().min(6).max(220), src: SrcKey });

export const TOOL_KINDS = ['personal', 'coding', 'self-hosted', 'workflow', 'local'] as const; // 個人助理｜寫程式｜自行架設的助理｜搭建流程｜在自己電腦跑模型
/** 這兩類不是 Agent 產品：reach、approvals、harness、models 可以少填或不填 */
const BUILDING_BLOCKS: readonly string[] = ['workflow', 'local'];
export const TOOL_SURFACES = ['web', 'ios', 'android', 'macos', 'windows', 'linux', 'terminal', 'ide', 'messaging'] as const;
/** 工具能碰到的東西（比較表的欄） */
export const TOOL_REACH = ['mail-calendar', 'files', 'browser', 'computer', 'code', 'terminal', 'messages', 'payments', 'memory'] as const;
/** harness 的零件（和 learn/agent-harness 文章用同一套） */
export const HARNESS_PARTS = ['tools', 'mcp', 'skills', 'memory', 'subagents', 'sandbox', 'schedule', 'hooks', 'project-rules'] as const;
const Support = z.enum(['yes', 'partial', 'no', 'unconfirmed']);

export const aiTool = z
  .strictObject({
    id: Slug,
    name: z.string().min(2),
    order: z.number().int().positive(),
    kind: z.enum(TOOL_KINDS),
    maker: z.strictObject({ company: Slug.optional(), name: z.string().min(1) }), // company：名冊 id（有才填）
    tagline: z.string().min(6).max(44), // 一句話：它是什麼
    description: z.string().min(40).max(160), // SEO
    summary: z.string().min(80).max(500),
    analogy: z.string().min(30).max(220), // 生活化比喻
    status: z.enum(['preview', 'beta', 'ga', 'maintenance', 'retired']),
    statusNote: z.string().max(200).optional(),
    released: PartialDate, // 首次公開
    website: z.url(),
    /** 只有真正開放原始碼（或公開原始碼但授權有限制）的工具才填；星數是熱門程度，不是品質或安全的保證 */
    openSource: z.strictObject({ license: z.string().max(60), osiApproved: z.boolean(), repo: z.url(), stars: z.number().int().positive(), starsAsOf: IsoDate, note: z.string().max(160).optional(), src: SrcKey }).optional(),
    models: z.array(z.strictObject({ name: z.string(), family: Slug.optional(), note: z.string().max(120).optional(), src: SrcKey })).default([]),
    surfaces: z.array(z.enum(TOOL_SURFACES)).min(1),
    /** usdPerMonth：每人每月美元定價；null = 沒有固定月費（另在 note 說明） */
    plans: z.array(z.strictObject({ name: z.string(), usdPerMonth: z.number().min(0).nullable(), note: z.string().max(160).optional(), src: SrcKey })).min(1),
    taiwan: z.strictObject({ access: Support, zhHant: Support, note: z.string().max(200), src: SrcKey.optional() }),
    capabilities: z.array(Fact).min(3).max(8),
    reach: z.array(z.strictObject({ what: z.enum(TOOL_REACH), access: Support, note: z.string().max(160), src: SrcKey.optional() })).default([]),
    /** 哪些動作會先問你 */
    approvals: z.array(z.strictObject({ action: z.string().max(60), behavior: z.enum(['asks', 'blocked', 'automatic', 'configurable']), note: z.string().max(180).optional(), src: SrcKey })).default([]),
    harness: z.array(z.strictObject({ part: z.enum(HARNESS_PARTS), access: Support, note: z.string().max(160), src: SrcKey.optional() })).default([]),
    limits: z.array(Fact).min(2).max(8),
    dataPolicy: z.array(Fact).max(6).default([]), // 資料保存、是否用於訓練
    incidents: z.array(z.strictObject({ date: PartialDate, title: z.string().max(80), detail: z.string().max(300), response: z.string().max(200).optional(), src: SrcKey })).default([]),
    timeline: z.array(z.strictObject({ date: PartialDate, label: z.string().max(120), src: SrcKey })).min(1),
    bestFor: z.array(z.string().max(80)).min(2).max(5),
    notFor: z.array(z.string().max(80)).min(1).max(5),
    /** 例如「官網拒絕自動讀取，本頁部分內容引用媒體報導」 */
    sourceNote: z.string().max(240).optional(),
    alternatives: z.array(Slug).max(5).default([]),
    relatedLearn: z.array(Slug).default([]),
    sources: z.record(z.string(), Source),
    asOf: IsoDate,
    lastVerified: IsoDate,
    editorial: Editorial,
  })
  .superRefine((t, ctx) => {
    // 查不到就寫 unconfirmed；寫成 yes／partial／no 的都要有來源
    const need = (path: (string | number)[], access: string, src?: string) => {
      if (access !== 'unconfirmed' && !src) ctx.addIssue({ code: 'custom', path, message: `"${access}" needs a src (use "unconfirmed" when not verified)` });
    };
    if (!BUILDING_BLOCKS.includes(t.kind))
      for (const [key, min] of [['models', 1], ['reach', 4], ['approvals', 2], ['harness', 5]] as const)
        if (t[key].length < min) ctx.addIssue({ code: 'custom', path: [key], message: `an agent needs at least ${min} rows` });
    if (t.kind !== 'personal' && t.kind !== 'coding' && !t.openSource) ctx.addIssue({ code: 'custom', path: ['openSource'], message: 'required for self-hosted, workflow and local tools' });
    t.reach.forEach((r, i) => need(['reach', i], r.access, r.src));
    t.harness.forEach((h, i) => need(['harness', i], h.access, h.src));
    need(['taiwan'], t.taiwan.access, t.taiwan.src);
    for (const [key, list] of [['reach', t.reach.map((r) => r.what)], ['harness', t.harness.map((h) => h.part)]] as const)
      if (new Set(list).size !== list.length) ctx.addIssue({ code: 'custom', path: [key], message: 'duplicate row' });
  });
export type AiTool = z.output<typeof aiTool>;

/** src/data/open-source-projects.yaml：/tools/ 頁尾「更多開源專案」表格，每個一行，不另開頁面 */
export const openSourceProjects = z.strictObject({
  projects: z
    .array(z.strictObject({ name: z.string().min(2), role: z.string().min(6).max(70), audience: z.enum(['everyone', 'developer']), license: z.string().max(60), osiApproved: z.boolean(), repo: z.url(), stars: z.number().int().positive(), src: SrcKey }))
    .min(6)
    .max(14),
  starsAsOf: IsoDate,
  sources: z.record(z.string(), Source),
  asOf: IsoDate,
  lastVerified: IsoDate,
  editorial: Editorial,
});
