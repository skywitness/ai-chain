// Build-time loader for the 資安 topic (/security/): src/data/security/*.yaml, schemas src/schemas/security.ts.
// A file that is missing or invalid gives undefined and a console warning; check with npx tsx scripts/check-topics.ts
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { parse } from 'yaml';
import type { z } from 'astro/zod';
import type { SourceT } from '../schemas/common';
import { securityCategories, securityDeals, securityIncidents, securityMarket, type SECURITY_CATEGORIES } from '../schemas/security';
import { getRosterCompany } from './collections';
import { formatDate, formatMoney, zhConcat } from './format';

export type SecurityCategoryId = (typeof SECURITY_CATEGORIES)[number];
export type SecurityCategories = z.output<typeof securityCategories>;
export type SecurityMarket = z.output<typeof securityMarket>;
export type SecurityDeals = z.output<typeof securityDeals>;
export type SecurityIncidents = z.output<typeof securityIncidents>;
export type SecurityIncident = SecurityIncidents['incidents'][number];

export const INCIDENT_KIND_LABEL: Record<SecurityIncident['kind'], string> = { 'prompt-injection': '提示注入', 'supply-chain': '供應鏈', 'data-leak': '資料外洩', credential: '帳密與權杖', vulnerability: '漏洞', misuse: '濫用' };
export const EVIDENCE_LABEL: Record<SecurityIncident['evidence'], string> = { real: '真實事件', research: '研究示範', exposure: '曝險' };
export const DEAL_STATUS_LABEL: Record<SecurityDeals['deals'][number]['status'], string> = { completed: '已完成', pending: '進行中', cancelled: '已取消' };

function load<S extends z.ZodType>(name: string, schema: S): z.output<S> | undefined {
  const file = join(process.cwd(), 'src/data/security', `${name}.yaml`);
  if (!existsSync(file)) return undefined;
  const r = schema.safeParse(parse(readFileSync(file, 'utf8')));
  if (r.success) return r.data;
  console.warn(`[security] ${name}.yaml skipped: ${r.error.issues[0]?.path.join('.')} ${r.error.issues[0]?.message}`);
  return undefined;
}
export const getSecurity = () => ({
  categories: load('categories', securityCategories),
  market: load('market', securityMarket),
  deals: load('deals', securityDeals),
  incidents: load('incidents', securityIncidents),
});

// ───────────── page view (/security/) ─────────────
// The four files share one numbered source list. Files that cite the same page use the same key; if a key ever points at
// two different URLs, the later file's key gets the file name as a suffix, and its `src` fields follow.
type FileId = 'incidents' | 'categories' | 'market' | 'deals';

function rekey<T>(v: T, map: Record<string, string>): T {
  if (Array.isArray(v)) return v.map((x) => rekey(x, map)) as T;
  if (v && typeof v === 'object')
    return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, k === 'src' && typeof x === 'string' ? (map[x] ?? x) : k === 'sources' ? x : rekey(x, map)])) as T;
  return v;
}

export interface SecurityTopic {
  incidents: SecurityIncidents | undefined;
  categories: SecurityCategories | undefined;
  market: SecurityMarket | undefined;
  deals: SecurityDeals | undefined;
  /** merged list in page order; `first` (the intro's sources) comes before the data files */
  sources: SourceT[];
  /** newest asOf of the files that exist */
  asOf: string;
}

/** Everything the page needs. `first`: sources of the intro prose (src/content/pages/security.mdx). */
export function getSecurityTopic(first: readonly SourceT[] = []): SecurityTopic {
  const raw = getSecurity();
  const sources: SourceT[] = [...first];
  const urlOf = new Map(first.flatMap((s) => (s.key ? [[s.key, s.url] as const] : [])));
  const merge = <T extends { sources: Record<string, SourceT> }>(file: FileId, d: T | undefined): T | undefined => {
    if (!d) return undefined;
    const map: Record<string, string> = {};
    for (const [k, s] of Object.entries(d.sources)) {
      const known = urlOf.get(k);
      const key = known !== undefined && known !== s.url ? `${k}-${file}` : k;
      if (key !== k) map[k] = key;
      if (!urlOf.has(key)) {
        urlOf.set(key, s.url);
        sources.push({ ...s, key });
      }
    }
    return Object.keys(map).length ? rekey(d, map) : d;
  };
  const incidents = merge('incidents', raw.incidents);
  const categories = merge('categories', raw.categories);
  const market = merge('market', raw.market);
  const deals = merge('deals', raw.deals);
  const asOf = [incidents, categories, market, deals].flatMap((d) => (d ? [d.asOf] : [])).sort().at(-1) ?? '2026-12-24';
  return { incidents, categories, market, deals, sources, asOf };
}

export type SecurityCategory = SecurityCategories['categories'][number];
export type SecurityCompany = SecurityCategories['companies'][number];
export type MarketRow = SecurityMarket['marketSize'][number];
export type GrowthRow = SecurityMarket['growth'][number];

/** Where a company is listed, or who owns it: 「NASDAQ PANW」「未上市」「Google 旗下」. From the roster. */
export function listingOf(id: string): string {
  const r = getRosterCompany(id);
  if (!r) return '';
  if (r.listings.length) return [...new Set(r.listings.map((l) => l.exchange))].map((ex) => `${ex} ${r.listings.filter((l) => l.exchange === ex).map((l) => l.ticker).join('／')}`).join('、');
  const parent = r.parent ? getRosterCompany(r.parent)?.nameZh : undefined;
  if (parent) return r.status === 'acquired' ? `已併入${/^[A-Za-z]/.test(parent) ? ' ' : ''}${parent}` : zhConcat(parent, '旗下');
  return r.ownership === 'private' ? '未上市' : '';
}

/** Market-size rows of one region, one group per agency (their definitions differ: never one line through several). */
export function marketByAgency(m: SecurityMarket, region: MarketRow['region']): Array<{ agency: string; rows: MarketRow[]; growth: GrowthRow[] }> {
  const rows = m.marketSize.filter((r) => r.region === region);
  return [...new Set(rows.map((r) => r.agency))].map((agency) => ({
    agency,
    rows: rows.filter((r) => r.agency === agency),
    // 「台灣資安產業產值（工研院）」 belongs to 工研院產科國際所
    growth: m.growth.filter((g) => {
      const who = g.label.match(/（([^（）]+)）$/)?.[1];
      return !!who && agency.startsWith(who);
    }),
  }));
}
/** A market value in 億: 「2,475 億美元」「新台幣 912.4 億元」. */
export const marketMoney = (r: Pick<MarketRow, 'value' | 'unit' | 'currency'>, digits?: number): string =>
  formatMoney(r.unit === 'billion' ? r.value * 1000 : r.value, r.currency, { unit: '億', ...(digits === undefined ? {} : { digits }) });
export const STATUS_WORD = { actual: '實際', estimate: '估計', forecast: '預測' } as const;
/** A metric's period; a bare ISO date is written out: 「2026 年 10 月 31 日」. */
export const periodText = (p: string): string => (/^\d{4}(-\d{2}){1,2}$/.test(p) ? formatDate(p) : p);
