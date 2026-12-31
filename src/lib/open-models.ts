// Build-time loader for 開源模型 (/models/open/, /models/open/<id>/, /models/open/hardware/): src/data/open-models/, schema
// src/schemas/open-models.ts. File sizes come from hf.json (scripts/harvest/open-models.ts), never from hand-typed numbers.
// Check the data with npx tsx scripts/check-open-models.ts
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { parse } from 'yaml';
import { openFamily, openMachines, openMedia, openServers, openVideo, type HfData, type OpenFamily, type OpenMachine, type OpenMachines, type OpenMedia, type OpenServers, type OpenVariant, type OpenVideoData, type OpenVideoModel } from '../schemas/open-models';

export type { OpenFamily, OpenMachine, OpenMachines, OpenMedia, OpenServer, OpenServers, OpenVariant, OpenVideoData, OpenVideoModel } from '../schemas/open-models';

const DIR = join(process.cwd(), 'src/data/open-models');
const yaml = (f: string): unknown => parse(readFileSync(f, 'utf8'));
let families: OpenFamily[] | undefined;
let hf: HfData | undefined;

/** Every valid family file, sorted by `order`. Files that fail validation are skipped with a warning. */
export function getOpenFamilies(): OpenFamily[] {
  if (families && import.meta.env?.PROD) return families;
  const out: OpenFamily[] = [];
  const dir = join(DIR, 'families');
  for (const f of existsSync(dir) ? readdirSync(dir).filter((n) => n.endsWith('.yaml')) : []) {
    const r = openFamily.safeParse(yaml(join(dir, f)));
    if (r.success) out.push(r.data);
    else console.warn(`[open-models] ${f} skipped: ${r.error.issues[0]?.path.join('.')} ${r.error.issues[0]?.message}`);
  }
  return (families = out.sort((a, b) => a.order - b.order));
}
export const getOpenFamily = (id: string): OpenFamily | undefined => getOpenFamilies().find((f) => f.id === id);
/** The open-models page of a family in src/data/models-index.yaml */
export const openFamilyOfModel = (modelId: string): OpenFamily | undefined => getOpenFamilies().find((f) => f.model === modelId);

export function getOpenMedia() {
  const f = join(DIR, 'media.yaml');
  if (!existsSync(f)) return undefined;
  const r = openMedia.safeParse(yaml(f));
  if (r.success) return r.data;
  console.warn(`[open-models] media.yaml skipped: ${r.error.issues[0]?.path.join('.')} ${r.error.issues[0]?.message}`);
  return undefined;
}
export function getOpenMachines(): OpenMachines | undefined {
  const f = join(DIR, 'machines.yaml');
  if (!existsSync(f)) return undefined;
  const r = openMachines.safeParse(yaml(f));
  if (r.success) return { ...r.data, machines: [...r.data.machines].sort((a, b) => a.order - b.order) };
  console.warn(`[open-models] machines.yaml skipped: ${r.error.issues[0]?.path.join('.')} ${r.error.issues[0]?.message}`);
  return undefined;
}
/** 資料中心機器：B300、GB300… (/models/open/servers/) */
export function getOpenServers(): OpenServers | undefined {
  const f = join(DIR, 'servers.yaml');
  if (!existsSync(f)) return undefined;
  const r = openServers.safeParse(yaml(f));
  if (r.success) return r.data;
  console.warn(`[open-models] servers.yaml skipped: ${r.error.issues[0]?.path.join('.')} ${r.error.issues[0]?.message}`);
  return undefined;
}
/** 影片模型 (/models/open/video/) */
export function getOpenVideo(): OpenVideoData | undefined {
  const f = join(DIR, 'video.yaml');
  if (!existsSync(f)) return undefined;
  const r = openVideo.safeParse(yaml(f));
  if (r.success) return r.data;
  console.warn(`[open-models] video.yaml skipped: ${r.error.issues[0]?.path.join('.')} ${r.error.issues[0]?.message}`);
  return undefined;
}
export function getHf(): HfData {
  if (hf && import.meta.env?.PROD) return hf;
  const f = join(DIR, 'hf.json');
  return (hf = existsSync(f) ? (JSON.parse(readFileSync(f, 'utf8')) as HfData) : { asOf: '', repos: {} });
}

// ───────────── file size and memory ─────────────
/** 4-bit files in order of preference; the first one a repo offers is used */
const Q4 = ['Q4_K_M', 'UD-Q4_K_M', 'UD-Q4_K_XL', 'Q4_K_XL', 'MXFP4', 'MXFP4_MOE', 'Q4_K_S', 'UD-Q4_K_S', 'UD-IQ4_NL_XL', 'IQ4_NL', 'IQ4_XS', 'UD-IQ4_XS', 'IQ4_K_M', 'IQ4_K_S', 'Q4_0', 'Q4_1', 'Q4'];
/** the smallest files still worth using, about 2 to 3 bits */
const LOW = ['UD-Q2_K_XL', 'UD-IQ3_K_M', 'UD-IQ3_XXS', 'UD-Q3_K_XL', 'Q3_K_M', 'UD-IQ2_M', 'IQ3_M', 'IQ3_XXS', 'Q3_K_S', 'UD-IQ2_XXS', 'Q2_K', 'IQ2_M'];

export interface Size {
  /** the file */
  gb: number;
  /** the part of it that has to be in fast memory */
  mem: number;
  /** quant label, or 官方檔案 */
  label: string;
  /** computed from the parameter count because no 4-bit file was found */
  estimated: boolean;
}
type Sized = Pick<OpenVariant, 'repo' | 'gguf' | 'totalB' | 'offloadGB'>;
const size = (v: Sized, gb: number, label: string, estimated = false): Size => ({ gb, mem: Math.max(gb * 0.3, gb - (v.offloadGB ?? 0)), label, estimated });
export function sizeOf(v: Sized): Size {
  const { repos } = getHf();
  const quants = v.gguf ? repos[v.gguf]?.quants : undefined;
  const official = repos[v.repo]?.bytesGB;
  // an official file far below 4 bits was trained at that size (Nemotron 3.5 Bolt 74B), so it is the one to run
  if (quants) for (const q of Q4) if (quants[q] && !(official && official < quants[q] * 0.6)) return size(v, quants[q], q);
  if (official && official <= v.totalB * 0.72) return size(v, official, '官方檔案');
  // 4.6 bits per parameter: what Q4_K_M files of current models average
  return size(v, Math.round(v.totalB * 0.58 * 10) / 10, '約 4 位元', true);
}
export function lowSizeOf(v: Sized): Size | undefined {
  const quants = v.gguf ? getHf().repos[v.gguf]?.quants : undefined;
  const q = quants && LOW.find((x) => quants[x]);
  return q ? size(v, quants[q]!, q) : undefined;
}
/** Memory to set aside: the file, plus 12 % (1.5 to 8 GB) for the conversation and the program. This site's rule of thumb. */
export const needGB = (gb: number): number => gb + Math.min(8, Math.max(1.5, gb * 0.12));
/** The largest file that fits: the inverse of needGB */
export const largestFile = (usableGB: number): number => (usableGB >= 74.6 ? usableGB - 8 : usableGB >= 14 ? usableGB / 1.12 : usableGB - 1.5);

export interface Tier {
  id: string;
  /** memory printed on the box */
  label: string;
  /** GB a model can really use on such a machine */
  usable: number;
  machines: string;
}
// `usable` is in billions of bytes, like file sizes. A card sold as 16 GB holds 17.2 billion bytes; the system keeps about
// one, so the number on the box is what a model gets. Unified memory loses more. Macs of 64 GB and more need one command to give the model more than three quarters.
export const TIERS: readonly Tier[] = [
  { id: 't4', label: '手機', usable: 4.7, machines: '新款手機、平板與 8 GB 記憶體的舊筆電' },
  { id: 't8', label: '8 GB', usable: 7.8, machines: '8 GB 顯示卡、16 GB 記憶體的筆電與 Mac' },
  { id: 't12', label: '12 GB', usable: 12, machines: 'RTX 3060 12GB 這類顯示卡' },
  { id: 't16', label: '16 GB', usable: 16, machines: '16 GB 顯示卡、24 GB 的 Mac' },
  { id: 't24', label: '24 GB', usable: 24, machines: '24 GB 顯示卡、32 GB 的 Mac' },
  { id: 't32', label: '32 GB', usable: 32, machines: '32 GB 顯示卡、48 GB 的 Mac' },
  { id: 't64', label: '64 GB', usable: 60, machines: '64 GB 的 Mac 或 AI 小主機' },
  { id: 't128', label: '128 GB', usable: 120, machines: '128 GB 的 Mac 或 DGX Spark 同級主機' },
  { id: 't256', label: '256 GB', usable: 245, machines: '256 GB 的 Mac Studio、DGX Station GB300' },
  { id: 't512', label: '512 GB', usable: 500, machines: '512 GB 的 Mac Studio' },
  { id: 'server', label: '伺服器', usable: Infinity, machines: '8 張 GPU 的伺服器，例如 HGX B200、B300' },
];
export const tierOf = (gb: number): Tier => TIERS.find((t) => needGB(gb) <= t.usable)!;
export const tierIndex = (gb: number): number => TIERS.findIndex((t) => needGB(gb) <= t.usable);

export interface VariantView {
  v: OpenVariant;
  family: OpenFamily;
  branch: string;
  size: Size;
  low?: Size | undefined;
  tier: Tier;
  /** tier of the low-bit file, when it is a smaller machine */
  lowTier?: Tier | undefined;
  downloads?: number | undefined;
}
export function viewOf(v: OpenVariant, family: OpenFamily, branch: string): VariantView {
  const size = sizeOf(v);
  const tier = tierOf(size.mem);
  const low = lowSizeOf(v);
  const lowTier = low && tierIndex(low.mem) < tierIndex(size.mem) ? tierOf(low.mem) : undefined;
  return { v, family, branch, size, low: lowTier ? low : undefined, tier, lowTier, downloads: getHf().repos[v.repo]?.downloads };
}
export const variantsOf = (f: OpenFamily): VariantView[] => f.branches.flatMap((b) => b.variants.map((v) => viewOf(v, f, b.name)));
export const allVariants = (): VariantView[] => getOpenFamilies().flatMap(variantsOf);

/** Does a file fit on a machine? yes = whole file in fast memory, tight = less than 10 % to spare, no */
export function fits(gb: number, usableGB: number): 'yes' | 'tight' | 'no' {
  const need = needGB(gb);
  return need > usableGB ? 'no' : need > usableGB * 0.92 ? 'tight' : 'yes';
}
/** Share of the GPU memory a server program takes for the model: the default of vLLM (gpu_memory_utilization) */
export const SERVER_SHARE = 0.92;
/** How a data-centre machine runs a model: the official file, the 4-bit file, the 4-bit file partly in slow memory, or not at all */
export function serverFit(x: VariantView, memGB: number, slowGB = 0): 'official' | 'q4' | 'slow' | 'no' {
  const usable = memGB * SERVER_SHARE;
  const official = getHf().repos[x.v.repo]?.bytesGB;
  if (official && needGB(official - (x.v.offloadGB ?? 0)) <= usable) return 'official';
  if (needGB(x.size.mem) <= usable) return 'q4';
  return slowGB > 0 && needGB(x.size.mem) <= usable + slowGB * SERVER_SHARE ? 'slow' : 'no';
}
/** GB read from memory for every token: the whole file for a dense model, the active share for MoE. */
export const activeGB = (v: OpenVariant, s = sizeOf(v)): number => (v.activeB ? s.gb * (v.activeB / v.totalB) : s.mem);

// ───────────── labels ─────────────
export const COMMERCIAL_LABEL = { yes: '可商用', conditions: '有條件', no: '不可商用' } as const;
export const INPUT_LABEL = { text: '文字', image: '圖片', audio: '聲音', video: '影片' } as const;
export const ORIGIN_LABEL = { US: '美國', CN: '中國', EU: '歐洲', TW: '台灣', KR: '韓國', CA: '加拿大', other: '其他' } as const;
export const TASK_LABEL = { code: '寫程式', docs: '文件辨識', embed: '搜尋與知識庫', translate: '翻譯', speech: '語音', computer: '操作電腦', guard: '審查與分類', medical: '醫療', research: '研究與微調' } as const;
export const COMMUNITY_LABEL = { finetune: '微調', quant: '壓縮檔', distill: '蒸餾', merge: '合併', prune: '剪枝', speculative: '加速用' } as const;
export const MEDIA_LABEL: Record<OpenMedia['kind'], string> = { image: '生圖', video: '影片', asr: '語音轉文字', tts: '文字轉語音', music: '音樂' };
export const VIDEO_GROUP_LABEL: Record<OpenVideoModel['group'], string> = { generate: '生成影片', people: '人物與對嘴', edit: '修改影片', upscale: '放大與修復', world: '可操控的世界' };
export const GROUP_LABEL: Record<OpenMachine['group'], string> = { gpu: '顯示卡', mac: 'Mac', mini: 'AI 小主機', laptop: '筆電', phone: '手機', workstation: '工作站顯示卡' };

/** 0.8 → 「8 億」 · 27 → 「270 億」 · 2400 → 「2.4 兆」 */
export function paramsZh(b: number): string {
  if (b >= 1000) return `${trim(b / 1000)} 兆`;
  if (b < 0.1) return `${trim(b * 1000)} 百萬`;
  return `${trim(b * 10)} 億`;
}
export const trim = (n: number, d = n < 10 ? 1 : 0): string => n.toLocaleString('en-US', { maximumFractionDigits: d });
/** 12.11 → 「12 GB」 · 1.3 → 「1.3 GB」 */
export const gbText = (n: number): string => `${trim(n)} GB`;
/** 256 → 「26 萬」 · 1024 → 「105 萬」 tokens */
export const contextZh = (k: number): string => { const n = k * 1024; return n >= 1e4 ? `${trim(n / 1e4, n < 1e5 ? 1 : 0)} 萬` : n.toLocaleString('en-US'); };
/** 4589266 → 「459 萬」 */
export const countZh = (n: number): string => (n >= 1e4 ? `${trim(n / 1e4, n < 1e5 ? 1 : 0)} 萬` : n.toLocaleString('en-US'));
/** 163050 → 「16.3 萬」 · 4000000 → 「400 萬」 美元 */
export const usdWan = (n: number): string => `${trim(n / 1e4, n < 1e6 ? 1 : 0)} 萬`;
/** US$ → NT$: 496189 → 「1,639 萬」 · 5000000 → 「1.7 億」 */
export const usdToTwd = (usd: number, rate: number): string => { const n = usd * rate; return n >= 1e8 ? `${trim(n / 1e8, 1)} 億` : `${trim(n / 1e4)} 萬`; };
export const twd = (n: number): string => `NT$${n.toLocaleString('en-US')}`;
/** 225900 → 「22.6 萬」 */
export const twdWan = (n: number): string => `${Math.round(n / 1000) / 10} 萬`;
/** Newest asOf of the family files (YYYY-MM-DD) */
export const openAsOf = (): string => getOpenFamilies().map((f) => f.asOf).sort().at(-1) ?? '';

/** The other files worth knowing about, smallest first: 2 to 3 bits, 8 bits, and the official weights. */
export function otherSizes(v: Sized): Array<{ what: string; gb: number }> {
  const main = sizeOf(v);
  const repo = getHf().repos;
  const q = v.gguf ? repo[v.gguf]?.quants : undefined;
  const out: Array<{ what: string; gb: number }> = [];
  const low = lowSizeOf(v);
  if (low && low.gb < main.gb) out.push({ what: '2 到 3 位元', gb: low.gb });
  const q8 = q?.['Q8_0'] ?? q?.['UD-Q8_K_XL'];
  if (q8 && q8 > main.gb) out.push({ what: '8 位元', gb: q8 });
  const official = repo[v.repo]?.bytesGB;
  if (official && Math.abs(official - main.gb) > 0.05 * main.gb) out.push({ what: '官方原始檔', gb: official });
  return out.sort((a, b) => a.gb - b.gb);
}
