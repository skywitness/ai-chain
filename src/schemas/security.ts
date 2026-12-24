// 資安專題（/security/）的資料格式：src/data/security/{categories,market,deals,incidents}.yaml。
// 由 scripts/check-topics.ts 驗證；頁面經 src/lib/security-data.ts 讀取。
import { z } from 'astro/zod';
import { Editorial, IsoDate, PartialDate, Slug, Source } from './common';

const Status = z.enum(['actual', 'estimate', 'forecast']);
const SrcKey = z.string().min(1);
const Fact = z.strictObject({ text: z.string().min(6).max(240), src: SrcKey });
const Meta = { sources: z.record(z.string(), Source), asOf: IsoDate, lastVerified: IsoDate, editorial: Editorial };

/** 資安產業的九種分工 */
export const SECURITY_CATEGORIES = ['identity', 'endpoint', 'network', 'cloud', 'data', 'secops', 'offensive', 'ai-security', 'services'] as const;

export const securityCategories = z.strictObject({
  categories: z
    .array(
      z.strictObject({
        id: z.enum(SECURITY_CATEGORIES),
        name: z.string(), // 「身分與存取」
        nameEn: z.string(),
        question: z.string().max(40), // 它回答的問題：「你是誰？能進哪裡？」
        summary: z.string().min(40).max(240),
        products: z.array(z.string().max(60)).min(2).max(6), // 常見產品類型（EDR、SIEM…）
        aiShift: z.array(Fact).min(1).max(3), // AI 帶來的改變
        glossary: z.array(Slug).default([]),
      }),
    )
    .length(SECURITY_CATEGORIES.length),
  /** 專題收錄的公司；資料細節在公司頁，這裡只放「在資安產業裡做什麼」 */
  companies: z
    .array(
      z.strictObject({
        company: Slug, // roster id
        categories: z.array(z.enum(SECURITY_CATEGORIES)).min(1).max(5), // 第一個是主力
        focus: z.string().min(10).max(90),
        metric: z.strictObject({ label: z.string().max(40), value: z.string().max(40), period: z.string(), status: Status.default('actual'), src: SrcKey }).optional(),
        src: SrcKey,
      }),
    )
    .min(20),
  ...Meta,
});

export const securityMarket = z.strictObject({
  summary: z.string().min(80).max(500),
  keyPoints: z.array(Fact).min(4).max(8),
  /** 每家機構的口徑不同：definition 要寫明，頁面不會把不同機構畫成同一條線 */
  marketSize: z.array(z.strictObject({ agency: z.string(), region: z.enum(['global', 'taiwan']), year: z.number().int(), value: z.number().positive(), unit: z.enum(['million', 'billion']), currency: z.enum(['USD', 'TWD']), status: Status, definition: z.string(), src: SrcKey })).min(4),
  growth: z.array(z.strictObject({ label: z.string().max(60), period: z.string(), value: z.number(), unit: z.string(), status: Status, note: z.string().max(160).optional(), src: SrcKey })).default([]),
  taiwan: z.strictObject({ summary: z.string().min(80).max(500), points: z.array(Fact).min(3).max(8) }),
  watch: z.array(z.strictObject({ signal: z.string().max(80), why: z.string().max(200), src: SrcKey.optional() })).min(3).max(8),
  ...Meta,
});

const Party = z.strictObject({ company: Slug.optional(), name: z.string().min(1) });
export const securityDeals = z.strictObject({
  deals: z
    .array(z.strictObject({ announced: PartialDate, status: z.enum(['completed', 'pending', 'cancelled']), closed: PartialDate.optional(), buyer: Party, target: Party, usdBillion: z.number().positive().optional(), category: z.enum(SECURITY_CATEGORIES), why: z.string().min(10).max(200), src: SrcKey }))
    .min(6),
  ...Meta,
});

export const securityIncidents = z.strictObject({
  incidents: z
    .array(
      z.strictObject({
        id: Slug,
        date: PartialDate,
        title: z.string().max(80),
        kind: z.enum(['prompt-injection', 'supply-chain', 'data-leak', 'credential', 'vulnerability', 'misuse']),
        /** real：真實受害；research：研究人員示範；exposure：設定或漏洞曝險，未證實有人利用 */
        evidence: z.enum(['real', 'research', 'exposure']),
        what: z.string().min(30).max(300),
        impact: z.string().max(200),
        lesson: z.string().max(160), // 一般使用者或企業能學到什麼
        tools: z.array(Slug).default([]), // src/data/tools ids
        src: SrcKey,
      }),
    )
    .min(8),
  ...Meta,
});
