// View helpers of the 開源模型 pages: scores joined from the model pages, machine fit lists, and the picks per memory size.
// Facts come from src/lib/open-models.ts; nothing here adds one.
import type { SourceT } from '../../schemas/common';
import { CAPABILITY_BENCHMARK, indexRelease } from '../../lib/scene-data/models';
import { TIERS, allVariants, fits, getOpenMachines, needGB, tierIndex, type OpenFamily, type OpenMachine, type VariantView } from '../../lib/open-models';
import { getFamilies, pickBenchmark } from '../model/model-data';

export interface Score {
  score: number;
  /** '5.0' | '5.1': AA revised the index in 2026-12, about 3 points lower */
  release: string;
  date: string;
  url: string;
}
/** AA Intelligence Index v5 of the variants that name a version of the model page. Key: `${family}:${variant}`. */
export async function getScores(): Promise<Map<string, Score>> {
  const models = new Map((await getFamilies()).map((f) => [f.id, f]));
  const out = new Map<string, Score>();
  for (const x of allVariants()) {
    const version = x.family.model && x.v.version ? models.get(x.family.model)?.versions.find((v) => v.id === x.v.version) : undefined;
    const b = pickBenchmark(version, CAPABILITY_BENCHMARK);
    if (b) out.set(keyOf(x), { score: b.score, release: indexRelease(b), date: b.date, url: b.source.url });
  }
  return out;
}
export const keyOf = (x: Pick<VariantView, 'family' | 'v'>): string => `${x.family.id}:${x.v.id}`;

/** AA index from which a model counts as strong; below it the index says little about small models, so downloads decide */
export const STRONG = 10;
const general = (x: VariantView): boolean => x.v.status === 'current' && (!x.v.task || x.v.task === 'code');
/** The general and coding models that need this much memory (and no less): strong ones by index, then the most downloaded; at most `perFamily` of one family. */
export function picksFor(tier: string, scores: ReadonlyMap<string, Score>, perFamily = 2): VariantView[] {
  const strong = (x: VariantView): number => { const s = scores.get(keyOf(x))?.score ?? 0; return s >= STRONG ? s : 0; };
  const list = allVariants()
    .filter((x) => x.tier.id === tier && general(x))
    .sort((a, b) => strong(b) - strong(a) || (b.downloads ?? 0) - (a.downloads ?? 0));
  const n = new Map<string, number>();
  return list.filter((x) => {
    const k = (n.get(x.family.id) ?? 0) + 1;
    n.set(x.family.id, k);
    return k <= perFamily;
  });
}

/** For a size that few models fill exactly: the best ones of the next smaller sizes */
export function smallerPicks(tier: string, scores: ReadonlyMap<string, Score>, want: number): VariantView[] {
  const out: VariantView[] = [];
  for (let i = TIERS.findIndex((t) => t.id === tier) - 1; i >= 0 && out.length < want; i--)
    out.push(...picksFor(TIERS[i]!.id, scores, 1));
  return out.slice(0, want);
}

/** The model with the highest index that fits in this much memory, if it is a strong one */
export function strongestFor(usableGB: number, scores: ReadonlyMap<string, Score>): { x: VariantView; s: Score } | undefined {
  return allVariants()
    .flatMap((x) => { const s = scores.get(keyOf(x)); return s && s.score >= STRONG && general(x) && fits(x.size.mem, usableGB) !== 'no' ? [{ x, s }] : []; })
    .sort((a, b) => b.s.score - a.s.score || a.x.size.mem - b.x.size.mem)[0];
}

/** Number of variants per memory tier, for the strip of one family */
export const tierCounts = (views: readonly VariantView[]): number[] => TIERS.map((t) => views.filter((x) => x.tier.id === t.id).length);

export interface Fit {
  machine: OpenMachine;
  fit: 'yes' | 'tight';
}
/** The smallest machine of each group that holds the file, cheapest first. */
export function machinesFor(gb: number): Fit[] {
  const best = new Map<string, Fit>();
  for (const m of [...(getOpenMachines()?.machines ?? [])].sort((a, b) => a.usableGB - b.usableGB || a.priceTWD - b.priceTWD)) {
    const fit = fits(gb, m.usableGB);
    if (fit !== 'no' && (!best.has(m.group) || (best.get(m.group)!.fit === 'tight' && fit === 'yes' && m.usableGB <= best.get(m.group)!.machine.usableGB))) best.set(m.group, { machine: m, fit });
  }
  return [...best.values()].sort((a, b) => a.machine.priceTWD - b.machine.priceTWD);
}
export const needText = (gb: number): string => `約 ${Math.ceil(needGB(gb))} GB`;
export { tierIndex };

/** Sources of one family as a list whose keys work with <Cite>. */
export const sourcesOf = (f: Pick<OpenFamily, 'sources'>): SourceT[] => Object.entries(f.sources).map(([key, s]) => ({ ...s, key }));
export const inputsText = (list: readonly string[]): string => ['image', 'audio', 'video'].filter((k) => list.includes(k)).map((k) => ({ image: '圖片', audio: '聲音', video: '影片' })[k]).join('、');
