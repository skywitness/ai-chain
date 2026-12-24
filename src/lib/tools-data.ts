// Build-time loader for the AI 工具 topic (/tools/, /tools/<id>/): src/data/tools/*.yaml, schema src/schemas/tools.ts.
// Files that fail validation are skipped with a console warning; check them with npx tsx scripts/check-topics.ts
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { parse } from 'yaml';
import { aiTool, openSourceProjects, type AiTool, type HARNESS_PARTS, type TOOL_KINDS, type TOOL_REACH, type TOOL_SURFACES } from '../schemas/tools';

export type { AiTool } from '../schemas/tools';
export type ToolKind = (typeof TOOL_KINDS)[number];
export type ToolReach = (typeof TOOL_REACH)[number];
export type ToolSurface = (typeof TOOL_SURFACES)[number];
export type HarnessPart = (typeof HARNESS_PARTS)[number];
export type Support = AiTool['reach'][number]['access'];

export const KIND_META: Record<ToolKind, { label: string; blurb: string; hue: string }> = {
  personal: { label: '個人助理', blurb: '在雲端常駐，幫你處理郵件、行程、查資料與跑腿。', hue: 'apps-agents' },
  coding: { label: '寫程式', blurb: '讀懂整個專案、改程式、跑測試，做完再請你檢查。', hue: 'devtools-data-mlops' },
  'self-hosted': { label: '自行架設的助理', blurb: '開源，裝在自己的電腦或主機上，自由度最高，防護也要自己負責。', hue: 'servers-systems' },
  workflow: { label: '搭建流程', blurb: '把模型、資料與各種服務串成自動流程，或讓 AI 操作瀏覽器。', hue: 'networking-optics' },
  local: { label: '在自己電腦跑模型', blurb: '下載開放權重模型，在自己的電腦上聊天或生圖，資料不必送上雲端。', hue: 'ai-accelerators' },
};
export const SURFACE_LABEL: Record<ToolSurface, string> = { web: '網頁', ios: 'iPhone／iPad', android: 'Android', macos: 'Mac', windows: 'Windows', linux: 'Linux', terminal: '終端機', ide: '程式編輯器', messaging: '通訊軟體' };
export const REACH_LABEL: Record<ToolReach, string> = { 'mail-calendar': '郵件與行事曆', files: '檔案', browser: '瀏覽器', computer: '操作你的電腦', code: '程式碼', terminal: '終端機指令', messages: '代發訊息', payments: '付款', memory: '長期記憶' };
export const HARNESS_LABEL: Record<HarnessPart, string> = { tools: '內建工具', mcp: 'MCP', skills: 'Skill', memory: '記憶', subagents: '子 Agent', sandbox: '沙箱', schedule: '排程', hooks: 'Hook', 'project-rules': '專案規則檔' };
export const SUPPORT_LABEL: Record<Support, string> = { yes: '可以', partial: '部分', no: '不行', unconfirmed: '未證實' };
export const STATUS_LABEL: Record<AiTool['status'], string> = { preview: '預覽', beta: '測試版', ga: '正式版', maintenance: '維護模式', retired: '已停止' };
export const BEHAVIOR_LABEL: Record<AiTool['approvals'][number]['behavior'], string> = { asks: '先問你', blocked: '不會做', automatic: '自動執行', configurable: '可自行設定' };

const DIR = join(process.cwd(), 'src/data/tools');
let cache: AiTool[] | undefined;

/** Every valid tool file, sorted by `order`. Re-read on every call in dev, cached in a build. */
export function getTools(): AiTool[] {
  if (cache && import.meta.env.PROD) return cache;
  const out: AiTool[] = [];
  for (const f of existsSync(DIR) ? readdirSync(DIR).filter((n) => n.endsWith('.yaml')) : []) {
    const r = aiTool.safeParse(parse(readFileSync(join(DIR, f), 'utf8')));
    if (r.success) out.push(r.data);
    else console.warn(`[tools] ${f} skipped: ${r.error.issues[0]?.path.join('.')} ${r.error.issues[0]?.message}`);
  }
  return (cache = out.sort((a, b) => a.order - b.order));
}
export const getTool = (id: string): AiTool | undefined => getTools().find((t) => t.id === id);
/** Lowest monthly price above zero, or null (free / usage-based only). */
export const entryPrice = (t: AiTool): number | null => {
  const paid = t.plans.map((p) => p.usdPerMonth).filter((x): x is number => x !== null && x > 0);
  return paid.length ? Math.min(...paid) : null;
};
/** Tools with public source code, most starred first. Stars show attention, not quality or safety: say so next to them. */
export const openSourceTools = (): AiTool[] => getTools().filter((t) => t.openSource).sort((a, b) => (b.openSource?.stars ?? 0) - (a.openSource?.stars ?? 0));
/** 更多開源專案 (one row each, no page of their own); undefined when the file is missing or invalid. */
export function moreOpenSource() {
  const file = join(process.cwd(), 'src/data/open-source-projects.yaml');
  if (!existsSync(file)) return undefined;
  const r = openSourceProjects.safeParse(parse(readFileSync(file, 'utf8')));
  if (r.success) return r.data;
  console.warn(`[tools] open-source-projects.yaml skipped: ${r.error.issues[0]?.path.join('.')} ${r.error.issues[0]?.message}`);
  return undefined;
}
/** Newest asOf of all tools (YYYY-MM-DD). */
export const toolsAsOf = (): string => getTools().map((t) => t.asOf).sort().at(-1) ?? '';
