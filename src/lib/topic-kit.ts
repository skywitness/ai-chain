// Shared by the 機器人 (/robots/) and 自駕車 (/driving/) topics: reading the YAML files, one numbered source list per page,
// prices, and the labels of the outlook pages. Schemas: src/schemas/topic-kit.ts.
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { parse } from 'yaml';
import type { z } from 'astro/zod';
import fx from '../data/fx/usd-rates.json';
import type { SourceT } from '../schemas/common';
import { Fact, Maker, PRICE_KINDS, Price, Tip, futureSchema } from '../schemas/topic-kit';
import { REGION_LABELS } from './collections';
import { formatMoney } from './format';

export type FactT = z.output<typeof Fact>;
export type TipT = z.output<typeof Tip>;
export type MakerT = z.output<typeof Maker>;
export type PriceT = z.output<typeof Price>;
export type FutureT = z.output<ReturnType<typeof futureSchema<string, string>>>;
type Sources = Record<string, SourceT>;

/** One file of src/data/<topic>/; undefined (and a warning) when it is missing or does not match its schema */
export function loadFile<S extends z.ZodType>(topic: string, name: string, schema: S): z.output<S> | undefined {
  const file = join(process.cwd(), 'src/data', topic, `${name}.yaml`);
  if (!existsSync(file)) return undefined;
  const r = schema.safeParse(parse(readFileSync(file, 'utf8')));
  if (r.success) return prefixKeys(r.data, name.replace('/', '-')) as z.output<S>;
  console.warn(`[${topic}] ${name}.yaml skipped: ${r.error.issues[0]?.path.join('.')} ${r.error.issues[0]?.message}`);
  return undefined;
}
export const filesIn = (topic: string, sub: string): string[] => {
  const dir = join(process.cwd(), 'src/data', topic, sub);
  return existsSync(dir) ? readdirSync(dir).filter((f) => f.endsWith('.yaml')).sort().map((f) => `${sub}/${f.slice(0, -5)}`) : [];
};

// ───────────── sources ─────────────
const KEY_FIELDS = new Set(['src', 'srcSpec', 'srcOutcome', 'srcs']);
/** Source keys are local to a file: give each the file's name, so that a page can use several files */
function prefixKeys<T>(v: T, prefix: string, field = ''): T {
  if (typeof v === 'string') return (KEY_FIELDS.has(field) ? `${prefix}-${v}` : v) as T;
  if (Array.isArray(v)) return v.map((x) => prefixKeys(x, prefix, field)) as T;
  if (v && typeof v === 'object')
    return Object.fromEntries(Object.entries(v).map(([k, x]) => (k === 'sources' && !field ? [k, Object.fromEntries(Object.entries(x as Sources).map(([s, y]) => [`${prefix}-${s}`, y]))] : [k, prefixKeys(x, prefix, k)]))) as T;
  return v;
}
/**
 * The numbered source list of one page: only what `shown` cites, in the order it is cited. The same address in two files
 * keeps both keys (each marker needs its own anchor) but is listed once, so the second key is rewritten in `shown`.
 */
export function pageSourcesOf<T>(files: ReadonlyArray<{ sources: Sources } | undefined>, shown: T): { shown: T; sources: SourceT[] } {
  const all = new Map(files.flatMap((f) => (f ? Object.entries(f.sources) : [])));
  const byUrl = new Map<string, string>();
  const sources: SourceT[] = [];
  const keyFor = (k: string): string => {
    const s = all.get(k);
    if (!s) return k;
    const first = byUrl.get(s.url);
    if (first) return first;
    byUrl.set(s.url, k);
    sources.push({ ...s, key: k });
    return k;
  };
  const walk = <V,>(v: V, field = ''): V => {
    if (typeof v === 'string') return (KEY_FIELDS.has(field) ? keyFor(v) : v) as V;
    if (Array.isArray(v)) return v.map((x) => walk(x, field)) as V;
    if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, k === 'sources' ? x : walk(x, k)])) as V;
    return v;
  };
  return { shown: walk(shown), sources };
}
export const latest = (...files: ReadonlyArray<{ asOf: string } | undefined>): string => files.flatMap((f) => (f ? [f.asOf] : [])).sort().at(-1) ?? '2027-01-01';

// ───────────── prices ─────────────
export const PRICE_LABEL: Record<(typeof PRICE_KINDS)[number], string> = { list: '官方定價', from: '官方起價', rent: '月租', street: '通路售價', target: '公司的目標價', estimate: '外界估計' };
const rates = fx.currencies as Record<string, { monthly: Record<string, number> }>;
const MONTH = Object.keys(rates.TWD!.monthly).sort().at(-1)!;
/** NT$ at the average rate of the last month in src/data/fx/usd-rates.json */
export function toTwd(amount: number, currency: string): number | undefined {
  const twd = rates.TWD!.monthly[MONTH]!;
  const own = currency === 'USD' ? 1 : rates[currency]?.monthly[MONTH];
  return own ? (amount / own) * twd : undefined;
}
export const FX_MONTH = MONTH;
export const money = (amount: number, currency: string): string => formatMoney(amount / 1e6, currency, { unit: amount >= 1e8 ? '億' : amount >= 1e4 ? '萬' : '', digits: amount >= 1e6 ? 0 : amount >= 1e4 ? 2 : amount < 100 ? 2 : 0 });
/** 「約新台幣 51 萬元」, two significant digits; empty for prices already in NT$ */
export function twdText(p: Pick<PriceT, 'amount' | 'currency'>): string {
  if (p.currency === 'TWD') return '';
  const v = toTwd(p.amount, p.currency);
  if (!v) return '';
  const d = 10 ** Math.max(0, Math.floor(Math.log10(v)) - 1);
  return `約${money(Math.round(v / d) * d, 'TWD')}`;
}
/** No longer sold: the note says so */
const ended = (p: PriceT): boolean => /停售|停供/.test(p.note ?? '');
/** The price a table shows first: one you can pay, before targets and estimates, and never one that has ended if there is another */
export const mainPrice = (list: readonly PriceT[]): PriceT | undefined => [...list].sort((a, b) => Number(ended(a)) - Number(ended(b)) || ORDER.indexOf(a.kind) - ORDER.indexOf(b.kind))[0];
/** What kind of price it is, in a few words: a whole car and a discontinued option must not read like the price of the function */
export const priceLabel = (p: PriceT): string => (ended(p) ? '已停售' : /整車/.test(p.note ?? '') ? `整車${p.kind === 'from' ? '起價' : '定價'}` : PRICE_LABEL[p.kind]);
const ORDER: ReadonlyArray<PriceT['kind']> = ['list', 'from', 'street', 'rent', 'target', 'estimate'];

// ───────────── labels ─────────────
export const regionOf = (m: Pick<MakerT, 'region'>): string => REGION_LABELS[m.region] ?? '';
export const ROADMAP_KIND: Record<string, string> = { product: '新機型', capacity: '產能', deploy: '部署', tech: '技術', policy: '政策法規', standard: '標準' };
export const CERTAINTY: Record<string, string> = { scheduled: '已排定', target: '公司或政府的目標', forecast: '第三方預測' };
export const HORIZON: Record<string, string> = { now: '已經在用', soon: '1 到 3 年', mid: '3 到 5 年', late: '5 年以上' };
export const MISSED: Record<string, string> = { met: '做到了', partly: '做到一部分', late: '延後', dropped: '取消' };
export const STAGE_LABEL: Record<string, string> = { shipping: '已出貨', sampling: '送樣或小量', dev: '開發中', announced: '只有宣布' };
export const ACCESS_LABEL: Record<string, string> = { weights: '可以下載', api: '可用 API', partner: '只給合作夥伴', closed: '只用在自家產品' };
export const num = (v: number, digits = 1): string => v.toLocaleString('en-US', { maximumFractionDigits: digits });
/** 「25 萬」「1.4 億」「10 億」 */
export const countText = (v: number): string => (v >= 1e8 ? `${num(v / 1e8)} 億` : v >= 1e5 ? `${num(v / 1e4, v >= 1e6 ? 0 : 1)} 萬` : num(v, v < 100 ? 2 : 0));
/** 92.5 萬趟, 7,000 輛: no space once the number ends in 萬 or 億 */
export const countUnit = (v: number, unit: string): string => `${countText(v)}${v >= 1e5 ? '' : ' '}${unit}`;

type When = Pick<FutureT['roadmap'][number], 'when' | 'whenNote'>;
const HINT = /^(?:約|預計|最快|接近)?\s*(年初|第一季|春季|上半年|年?中|第二季|第三季|下半年|第四季|年底|全年|年內|\d+ 月)/;
const HINT_MONTH: Record<string, string> = { 年初: '02', 第一季: '03', 春季: '05', 上半年: '06', 年中: '06', 第二季: '06', 第三季: '09', 下半年: '10', 第四季: '11', 年底: '12' };
/** Sort key of a date: a year with 「第一季」 in its note comes before 「年底」; a bare year comes last in that year */
export const whenKey = ({ when, whenNote }: When): string => (when.length > 4 ? when : `${when}-${HINT_MONTH[HINT.exec(whenNote ?? '')?.[1] ?? ''] ?? '99'}`);
/** 2027 年第一季, 2027 年 1 月 5 日, 2028 年 */
export function whenText({ when, whenNote }: When): string {
  const hint = HINT.exec(whenNote ?? '')?.[1];
  if (hint) return `${when.slice(0, 4)} 年${/^\d/.test(hint) ? ' ' : ''}${hint}`;
  const [y, m, d] = when.split('-');
  return `${y} 年${m ? ` ${Number(m)} 月` : ''}${d ? ` ${Number(d)} 日` : ''}`;
}

/** The same data with its sections in the order of the page, so that the source numbers rise as you read */
export function futureOrder(d: FutureT): FutureT {
  const { summary, places, hurdles, roadmap, forecasts, missed, scenarios, ...rest } = d;
  return { summary, places, hurdles, roadmap, forecasts, missed, scenarios, ...rest };
}
