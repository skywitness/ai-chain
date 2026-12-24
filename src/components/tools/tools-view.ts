// View helpers of the AI 工具 pages (/tools/, /tools/<id>/): short labels, price lines and the merged source list of the hub.
// Facts come from src/lib/tools-data.ts; nothing here adds one.
import type { SourceT } from '../../schemas/common';
import { KIND_META, entryPrice, getTools, moreOpenSource, openSourceTools, type AiTool, type HarnessPart, type Support, type ToolKind, type ToolReach } from '../../lib/tools-data';

export const KINDS = Object.keys(KIND_META) as ToolKind[];
/** The kinds that act on their own: only these are compared on reach, approvals and harness parts. */
export const AGENT_KINDS = ['personal', 'coding', 'self-hosted'] as const satisfies readonly ToolKind[];
export const agentTools = (): AiTool[] => AGENT_KINDS.flatMap((k) => getTools().filter((t) => t.kind === k));

/** Column heads of the comparison tables: two to four characters */
export const REACH_SHORT: Record<ToolReach, string> = { 'mail-calendar': '郵件行程', files: '檔案', browser: '瀏覽器', computer: '你的電腦', code: '程式碼', terminal: '終端機', messages: '代發訊息', payments: '付款', memory: '長期記憶' };
/** One line under each harness part on a tool page */
export const PART_HINT: Record<HarnessPart, string> = {
  tools: '讀寫檔案、搜尋、開瀏覽器等，隨產品附上的能力',
  mcp: '接上外部服務的共通標準',
  skills: '需要時才讀的做事手冊',
  memory: '跨對話記住的內容',
  subagents: '把工作分給另一個 AI 去做',
  sandbox: '限制程式碰得到的範圍',
  schedule: '時間到了自己開始做',
  hooks: '在固定時點自動檢查或執行',
  'project-rules': '每次開工都先讀的規則',
};
export const HAS_LABEL: Record<Support, string> = { yes: '有', partial: '部分', no: '沒有', unconfirmed: '未證實' };
export const TAIWAN_LABEL: Record<Support, string> = { yes: '台灣可用', partial: '台灣部分可用', no: '台灣不可用', unconfirmed: '台灣能否使用未證實' };
export const ZH_LABEL: Record<Support, string> = { yes: '有繁體中文', partial: '部分繁體中文', no: '沒有繁體中文', unconfirmed: '繁體中文未證實' };

export type Behavior = AiTool['approvals'][number]['behavior'];
export const BEHAVIORS: ReadonlyArray<{ id: Behavior; label: string; hint: string }> = [
  { id: 'asks', label: '會先問你', hint: '停下來，等你同意才做' },
  { id: 'configurable', label: '看你的設定', hint: '預設值與可調整的範圍各家不同' },
  { id: 'automatic', label: '直接做', hint: '不會停下來問' },
  { id: 'blocked', label: '不會做', hint: '產品設計上擋下來' },
];

/** 「Cline Bot Inc.（2026-12-16 由 Replit 收購）」 → 「Cline Bot Inc.」 */
export const plain = (s: string): string => s.replace(/（[^）]*）\s*$/, '');
export const usd = (n: number): string => `${n.toLocaleString('en-US')} 美元`;
/** 396722 → 39.7 萬 */
export const wan = (n: number): string => `${(n / 10000).toFixed(1)} 萬`;

export interface PriceLine {
  main: string;
  sub?: string;
  /** source keys (of the tool's own file) behind the line */
  srcs: string[];
}
/** What it costs to start. Reads the plans only: a free first plan named 免費／Free is a free tier, any other is free software. */
export function priceLine(t: AiTool): PriceLine {
  const free = t.plans.find((p) => p.usdPerMonth === 0);
  const min = entryPrice(t);
  const paid = min === null ? undefined : t.plans.find((p) => p.usdPerMonth === min);
  const srcs = [...new Set([free?.src, paid?.src].filter((s): s is string => !!s))];
  if (!free) return min === null ? { main: '依用量計費', srcs: t.plans.slice(0, 1).map((p) => p.src) } : { main: `每月 ${usd(min)}起`, sub: '沒有免費版', srcs };
  if (/^(免費|free)/i.test(free.name)) return min === null ? { main: '有免費版', srcs } : { main: '有免費版', sub: `付費每月 ${usd(min)}起`, srcs };
  if (min !== null) return { main: '軟體免費', sub: `選用方案每月 ${usd(min)}起`, srcs };
  return { main: '軟體免費', sub: '模型與主機費用另計', srcs };
}

/** The tool's sources as a list whose keys work with <Cite>. */
export const sourcesOf = (t: AiTool): SourceT[] => Object.entries(t.sources).map(([key, s]) => ({ ...s, key }));

/**
 * Sources of the hub: the intro's own, then those behind the values shown in the lists there (price, Taiwan, licence and
 * stars, the examples about open source). The cells of the comparison tables are sourced on each tool page, which the
 * tables link to: listing all of them here would add several hundred lines. One URL is listed once.
 */
export function hubSources(intro: readonly SourceT[], extra: ReadonlyArray<[tool: string, src: string]> = []) {
  const list: SourceT[] = [...intro];
  const byUrl = new Map(intro.filter((s) => s.key).map((s) => [s.url, s.key!]));
  const keyOf = new Map<string, string>();
  const add = (owner: string, local: string, s: SourceT | undefined) => {
    if (!s) return;
    const key = byUrl.get(s.url) ?? `${owner}-${local}`;
    keyOf.set(`${owner}:${local}`, key);
    if (byUrl.has(s.url)) return;
    byUrl.set(s.url, key);
    list.push({ ...s, key });
  };
  const wanted = new Map<string, Set<string>>();
  const want = (id: string, src: string | undefined) => src && wanted.set(id, (wanted.get(id) ?? new Set()).add(src));
  for (const t of getTools()) for (const s of [...priceLine(t).srcs, t.taiwan.src, t.openSource?.src]) want(t.id, s);
  for (const [id, s] of extra) want(id, s);
  for (const t of getTools()) for (const s of wanted.get(t.id) ?? []) add(t.id, s, t.sources[s]);
  const more = moreOpenSource();
  for (const p of more?.projects ?? []) add('oss', p.src, more!.sources[p.src]);
  return {
    list,
    /** Merged keys of some local ones, without repeats: cite(t.id, ['pricing', 'help']) */
    cite: (owner: string, locals: readonly (string | undefined)[]): string[] => [...new Set(locals.flatMap((l) => (l ? (keyOf.get(`${owner}:${l}`) ?? []) : [])))],
  };
}
export type HubSources = ReturnType<typeof hubSources>;

export { getTools, openSourceTools };
