// Data and geometry of the model positioning chart (art/model-galaxy.astro). Runs at build time only.
//
// Families are placed by the editors' `positioning` (capability, cost index, openness). Steps 2–4 also read the family's
// other versions: only those with an independent AA v5 score (the scale of the capability axis) and an official API price,
// so every number in the picture can be found on the model pages. Everything (labels, stairs, arrows, coins) is computed:
// updating the model files updates the drawing.
import { safeEntry } from '../../lib/collections';
import { withBase } from '../../lib/paths';
import { CAPABILITY_BENCHMARK, costIndexOf, getModelGalaxyData, indexRelease, type ModelGalaxyDatum } from '../../lib/scene-data/models';

export const n1 = (n: number) => Math.round(n * 10) / 10;
let count = 0;
export const uid = () => `mg${++count % 1_000_000}`;

// ───────────── names and codes ─────────────

export type Region = 'us' | 'cn' | 'tw' | 'other';
const REGION: Record<string, Region> = { US: 'us', CN: 'cn', TW: 'tw' };
const ORIGIN: Record<string, string> = { US: '美國', CN: '中國', TW: '台灣', EU: '歐洲', KR: '韓國', JP: '日本', CA: '加拿大', IL: '以色列', ME: '中東' };
/** closed = 只能用 API 或 App, limited = open weights with licence limits, open = permissive or fully open source */
export type Access = 'closed' | 'limited' | 'open';
const accessOf = (o: number): Access => (o < 0.2 ? 'closed' : o < 0.65 ? 'limited' : 'open');
export const ACCESSES: readonly Access[] = ['closed', 'limited', 'open'];
export const ACCESS: Record<Access, string> = { closed: '封閉，只能用 API 或 App', limited: '開放權重，授權有限制', open: '開放權重，授權寬鬆' };

const SHORT: Record<string, string> = {
  'openai-gpt': 'GPT', 'openai-gpt-oss': 'gpt-oss', 'anthropic-claude': 'Claude', 'google-gemini': 'Gemini', 'google-gemma': 'Gemma', 'meta-muse-llama': 'Muse',
  'xai-grok': 'Grok', 'microsoft-mai': 'MAI', 'amazon-nova': 'Nova', 'nvidia-nemotron': 'Nemotron', 'ibm-granite': 'Granite', 'ai2-olmo': 'OLMo',
  'apple-foundation-models': 'Apple AFM', 'thinking-machines-inkling': 'Inkling', 'reflection-beam': 'Beam', mistral: 'Mistral', 'cohere-command': 'Command',
  deepseek: 'DeepSeek', 'alibaba-qwen': 'Qwen', 'moonshot-kimi': 'Kimi', 'zhipu-glm': 'GLM', minimax: 'MiniMax', 'bytedance-seed': '豆包 Seed',
  'tencent-hunyuan': '混元', 'baidu-ernie': '文心', 'stepfun-step': 'Step', 'xiaomi-mimo': 'MiMo', 'meituan-longcat': 'LongCat', 'lg-exaone': 'EXAONE',
  taide: 'TAIDE', 'mediatek-breeze': 'Breeze', 'foxconn-foxbrain': 'FoxBrain',
};
const plain = (s: string) => s.replace(/\s*[（(][^）)]*[）)]/g, '').trim();
const shortName = (d: ModelGalaxyDatum) => SHORT[d.id] ?? (plain(d.title).replace(/\s*系列$/, '') || d.title);

// ───────────── data ─────────────

interface Family {
  id: string;
  name: string;
  href: string;
  tip: string;
  region: Region;
  access: Access;
  cap: number;
  ci: number;
  /** blended US$ per 1M tokens; undefined = no official price (the position is an editorial estimate) */
  price?: number | undefined;
}
interface Version {
  family: string;
  href: string;
  name: string;
  region: Region;
  access: Access;
  released: string;
  cap: number;
  price: number;
  ci: number;
  current: boolean;
  flagship: boolean;
}
interface RawVersion {
  id: string;
  name: string;
  released: string;
  status?: string;
  weights?: string;
  license?: string;
  pricing?: ReadonlyArray<{ asOf: string; inputPerMTok: number; outputPerMTok: number }>;
  benchmarks?: ReadonlyArray<{ benchmark: string; score: number; reportedBy: string; date: string; setting?: string }>;
}
const day = (d: unknown) => String(d ?? '').slice(0, 10);
/** Price as people say it (「0.26」「2.15」「16」). */
export const usd = (p: number) => String(p < 0.1 ? Number(p.toPrecision(2)) : Math.round(p * 100 + 1e-6) / 100);

const indexRows = (v: RawVersion) => (v.benchmarks ?? []).filter((b) => b.benchmark === CAPABILITY_BENCHMARK && b.reportedBy !== 'lab');
/** Open or closed is a property of the version: a closed flagship can have open siblings (Qwen) and the reverse (Kimi). */
const versionAccess = (v: RawVersion, family: Access): Access => {
  if (!v.weights) return family;
  if (v.weights === 'closed') return 'closed';
  if (/apache|\bmit\b|openmdw/i.test(v.license ?? '')) return 'open';
  return family === 'closed' ? 'limited' : family;
};

interface Unmeasured {
  released: string;
  price: number;
  /** rough score on the current release */
  cap: number;
}
/** v5.0.x → v5.1.x, the editors' estimate (CONTENT-GUIDE §4.5) */
const OLDER_RELEASE_FACTOR = 0.93;

/** Reads rows of one index release only: v5.0.x and v5.1.x scores are not comparable (CONTENT-GUIDE §4.5). */
function readVersion(v: RawVersion, release: string): { cap: number; price: number } | undefined {
  const rows = indexRows(v).filter((b) => indexRelease(b) === release);
  const latest = rows.map((b) => day(b.date)).sort().at(-1);
  const cap = Math.max(...rows.filter((b) => day(b.date) === latest).map((b) => b.score));
  const p = [...(v.pricing ?? [])].sort((a, b) => day(b.asOf).localeCompare(day(a.asOf)))[0];
  const price = p ? (3 * p.inputPerMTok + p.outputPerMTok) / 4 : 0;
  return rows.length && price > 0 ? { cap, price } : undefined;
}

const isData = (d: unknown): d is ModelGalaxyDatum[] => Array.isArray(d) && d.length > 0 && d.every((m) => typeof m?.id === 'string' && Number.isFinite(m.capability) && Number.isFinite(m.costIndex));

async function load(data: unknown) {
  const rows = (isData(data) ? data : await getModelGalaxyData()).filter((d) => d.kind === 'llm');
  const families: Family[] = [];
  const versions: Version[] = [];
  /** versions measured only with an older index release: never drawn or compared, they only veto a 「最低價」 they might have undercut */
  const unmeasured: Unmeasured[] = [];
  const history = new Map<string, NonNullable<ModelGalaxyDatum['history']>>();
  const entries = new Map<string, { flagshipVersion: string; versions: RawVersion[] } | undefined>();
  for (const d of rows) entries.set(d.id, (await safeEntry('models', d.id))?.data as unknown as { flagshipVersion: string; versions: RawVersion[] } | undefined);
  // the current index release is the one of the newest row on the site
  const newest = [...entries.values()].flatMap((e) => (e?.versions ?? []).flatMap(indexRows)).sort((a, b) => day(b.date).localeCompare(day(a.date)))[0];
  const release = newest ? indexRelease(newest) : '';
  for (const d of rows) {
    const raw = entries.get(d.id);
    const region = REGION[d.origin] ?? 'other';
    const access = accessOf(d.openness);
    let price: number | undefined;
    for (const v of raw?.versions ?? []) {
      const flagship = v.id === raw!.flagshipVersion;
      const s = readVersion(v, release);
      if (!s) {
        const old = [...new Set(indexRows(v).map(indexRelease))].map((r) => readVersion(v, r)).find(Boolean);
        if (old) unmeasured.push({ released: day(v.released), price: old.price, cap: old.cap * OLDER_RELEASE_FACTOR });
        continue;
      }
      const ci = costIndexOf({ inputPerMTok: s.price, outputPerMTok: s.price });
      if (flagship && Math.abs(ci - d.costIndex) < 1.5) price = s.price;
      versions.push({ family: d.id, href: withBase(d.href), name: plain(v.name), region, access: versionAccess(v, access), released: day(v.released), ...s, ci, current: !/retired|deprecated/.test(v.status ?? ''), flagship });
    }
    if (d.history?.length) history.set(d.id, d.history);
    const ci = price ? costIndexOf({ inputPerMTok: price, outputPerMTok: price }) : d.costIndex;
    const tip = `${d.title}（${ORIGIN[d.origin] ?? d.origin}）：能力 ${d.capability} 分，${price ? `每百萬 Token 約 ${usd(price)} 美元` : `成本指數 ${d.costIndex}`}，${ACCESS[access]}`;
    families.push({ id: d.id, name: shortName(d), href: withBase(d.href), tip, region, access, cap: d.capability, ci, price });
  }
  const other = [...new Set(rows.filter((d) => !REGION[d.origin]).map((d) => ORIGIN[d.origin] ?? d.origin))];
  return { families, versions, unmeasured, history, other };
}

// ───────────── the stories ─────────────

export interface Stair {
  cap: number;
  ci: number;
  price?: number | undefined;
  name: string;
  /** undefined when two families share the step */
  href?: string | undefined;
  region: Region;
  access: Access;
}
/** Efficient frontier: from cheap to expensive, keep whatever beats everything cheaper. Equal score and price share one step. */
function stairs(families: Family[], versions: Version[]): Stair[] {
  const scored = new Set(versions.filter((v) => v.flagship).map((v) => v.family));
  const all: Stair[] = [...versions.filter((v) => v.current), ...families.filter((f) => !scored.has(f.id))].map(({ cap, ci, price, name, href, region, access }) => ({ cap, ci, price, name, href, region, access }));
  all.sort((a, b) => a.ci - b.ci || b.cap - a.cap);
  const out: Stair[] = [];
  for (const s of all) {
    const top = out.at(-1);
    if (!top || s.cap > top.cap) out.push({ ...s });
    else if (s.cap === top.cap && s.ci - top.ci < 0.3) Object.assign(top, { name: `${top.name}、${s.name}`, href: undefined });
  }
  return out;
}

export interface Move {
  from: { cap: number; ci: number };
  to: { cap: number; ci: number };
  name: string;
  href: string;
  gain: number;
  /** price of the new version relative to the old one */
  ratio: number;
  region: Region;
  access: Access;
}
/** Successions on one scale: versions of the same product line (「Claude Opus 5.5」→「Claude Opus 5.6」); a flagship without one follows the family's previous best (`history`). */
function moves(versions: Version[], history: Map<string, ReadonlyArray<{ released: string; capability: number; costIndex: number }>>): Move[] {
  const out: Move[] = [];
  const add = (from: { cap: number; ci: number }, to: Version) =>
    out.push({ from: { cap: from.cap, ci: from.ci }, to: { cap: to.cap, ci: to.ci }, name: to.name, href: to.href, gain: Math.round(to.cap - from.cap), ratio: 2000 ** ((to.ci - from.ci) / 100), region: to.region, access: to.access });
  const line = (v: Version) => `${v.family}|${v.name.replace(/[\d.]+/g, '').replace(/\s+/g, ' ')}`;
  const lines = new Map<string, Version[]>();
  for (const v of versions) lines.set(line(v), [...(lines.get(line(v)) ?? []), v]);
  for (const f of versions.filter((v) => v.flagship)) {
    if (lines.get(line(f))!.some((v) => v !== f && v.released < f.released)) continue;
    const h = history.get(f.family)?.at(-1);
    const old = h && versions.find((v) => v.family === f.family && v.released === h.released && v.cap === h.capability);
    if (h) add(old ?? { cap: h.capability, ci: h.costIndex }, f);
  }
  for (const vs of lines.values()) {
    const s = vs.sort((a, b) => a.released.localeCompare(b.released));
    if (s.length > 1) add(s.at(-2)!, s.at(-1)!);
  }
  return out;
}

/**
 * The capability bar whose cheapest price fell the most: each time a stronger model set a record, how cheaply was its score matched later?
 * A bar is skipped when a version without a current score may have reached it for less, because 「最低價」 would then be wrong.
 */
function priceFall(versions: Version[], unmeasured: Unmeasured[]) {
  const byDate = [...versions].sort((a, b) => a.released.localeCompare(b.released) || b.cap - a.cap);
  let record = -1;
  let best: { bar: number; hops: Version[] } | undefined;
  const drop = (h: Version[]) => h[0]!.price / h.at(-1)!.price;
  for (const v of byDate) {
    if (v.cap <= record) continue;
    record = v.cap;
    const hops: Version[] = [];
    for (const w of byDate) if (w.cap >= v.cap && w.price < (hops.at(-1)?.price ?? Infinity) * 0.97) hops.push(w);
    const undercut = hops.some((h) => unmeasured.some((u) => u.released <= h.released && u.price < h.price && u.cap >= v.cap - 1));
    if (hops.length > 2 && !undercut && (!best || drop(hops) > drop(best.hops))) best = { bar: v.cap, hops };
  }
  return best;
}

// ───────────── label placement ─────────────

type Box = [number, number, number, number];
export interface Label {
  x: number;
  y: number;
  anchor: 'start' | 'middle' | 'end';
  /** leader line from the mark to a label that had to move away */
  lead?: string | undefined;
}
interface Spot {
  x: number;
  y: number;
  r: number;
  w: number;
  h: number;
  /** lowest goes first when there is no room; Infinity never goes, below 0 has no label at all */
  weight: number;
}
const hit = (a: Box, b: Box) => Math.max(0, Math.min(a[2], b[2]) - Math.max(a[0], b[0])) * Math.max(0, Math.min(a[3], b[3]) - Math.max(a[1], b[1]));
const gapTo = (a: Box, b: Box) => Math.hypot(Math.max(0, a[0] - b[2], b[0] - a[2]), Math.max(0, a[1] - b[3], b[1] - a[3]));
/** Text width in em-units of the given size (bold labels). */
export const textWidth = (t: string, size: number) => [...t].reduce((a, ch) => a + (ch > '\u2e7f' ? 1 : /[MWmw]/.test(ch) ? 0.88 : /[\sIil.\-]/.test(ch) ? 0.33 : /[A-Z]/.test(ch) ? 0.66 : 0.57), 0) * size;

/** Give every mark a label next to it: coordinate descent from several seeded starts, then drop the least important that still collide. */
function placeLabels(spots: Spot[], blocks: Box[], bounds: Box, reach: number[]): (Label & { box: Box } | undefined)[] {
  type Cand = { box: Box; label: Label; cost: number; way: Box[] };
  const marks = spots.map<Box>((s) => [s.x - s.r, s.y - s.r, s.x + s.r, s.y + s.r]);
  const cands = spots.map((s, i) => {
    const out: Cand[] = [];
    if (s.weight < 0) return out;
    for (const d of reach)
      for (let k = 0; k < 24; k++) {
        const a = (k / 24) * 2 * Math.PI;
        const cos = Math.cos(a);
        const sin = Math.sin(a);
        const anchor = cos > 0.3 ? 'start' : cos < -0.3 ? 'end' : 'middle';
        const px = s.x + cos * (s.r + d);
        const py = s.y + sin * (s.r + d + s.h / 2);
        const x0 = anchor === 'start' ? px : anchor === 'end' ? px - s.w : px - s.w / 2;
        const box: Box = [x0, py - s.h / 2, x0 + s.w, py + s.h / 2];
        if (box[0] < bounds[0] || box[2] > bounds[2] || box[1] < bounds[1] || box[3] > bounds[3]) continue;
        const far = d > reach[0]! + 5;
        // side preference: right, left, above, below, then the diagonals
        let cost = d * 0.9 + (k === 0 ? 0 : k === 12 ? 1.5 : k === 18 ? 2 : k === 6 ? 3 : 4.5);
        marks.forEach((m, j) => (cost += j === i ? 0 : hit(box, [m[0] - 2, m[1] - 1, m[2] + 2, m[3] + 1]) * 0.9));
        for (const b of blocks) cost += hit(box, b) * 0.9;
        // a label must sit closer to its own mark than to any other
        const own = gapTo(box, marks[i]!);
        marks.forEach((m, j) => {
          const other = gapTo(box, m);
          if (j !== i) cost += Math.max(0, own + 5 - other) * 1.3 + (other < own + 1 && !far ? 14 : 0);
        });
        let lead: string | undefined;
        const way: Box[] = [];
        if (far) {
          const ex = Math.min(Math.max(s.x, box[0] + 4), box[2] - 4);
          const ey = Math.min(Math.max(s.y, box[1] + 3), box[3] - 3);
          const len = Math.hypot(ex - s.x, ey - s.y) || 1;
          const sx = s.x + ((ex - s.x) / len) * (s.r + 1);
          const sy = s.y + ((ey - s.y) / len) * (s.r + 1);
          lead = `M${n1(sx)} ${n1(sy)}L${n1(ex)} ${n1(ey)}`;
          for (let t = 0; t <= 1; t += 0.1) {
            const q: Box = [sx + (ex - sx) * t - 1, sy + (ey - sy) * t - 1, sx + (ex - sx) * t + 1, sy + (ey - sy) * t + 1];
            way.push(q);
            marks.forEach((m, j) => (cost += j !== i && hit(q, m) ? 14 : 0));
          }
        }
        out.push({ box, cost, way, label: { x: n1(anchor === 'start' ? box[0] : anchor === 'end' ? box[2] : px), y: n1(box[1]), anchor, lead } });
      }
    return out;
  });
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
  const wide = (b: Box): Box => [b[0] - 9, b[1] - 1, b[2] + 9, b[3] + 1];
  const cut = (a: Cand, b: Cand) => a.way.reduce((n, q) => n + (hit(q, b.box) ? 12 : 0), 0);
  const clash = (a: Cand, b: Cand) => hit(wide(a.box), b.box) * 1.5 + cut(a, b) + cut(b, a);
  let best: number[] = [];
  let bestCost = Infinity;
  for (let run = 0; run < 24; run++) {
    const pick = cands.map((c) => (run ? Math.floor(rnd() * Math.min(c.length, 20)) : 0));
    let total = Infinity;
    for (let sweep = 0; sweep < 30; sweep++) {
      let sum = 0;
      for (let i = 0; i < cands.length; i++) {
        let low = Infinity;
        cands[i]!.forEach((c, k) => {
          let cost = c.cost;
          for (let j = 0; j < cands.length && cost < low; j++) if (j !== i && cands[j]!.length) cost += clash(c, cands[j]![pick[j]!]!);
          if (cost < low) {
            low = cost;
            pick[i] = k;
          }
        });
        sum += cands[i]!.length ? low : 0;
      }
      if (sum >= total - 1e-6) break;
      total = sum;
    }
    if (total < bestCost) {
      bestCost = total;
      best = pick;
    }
  }
  const on = spots.map((_, i) => cands[i]!.length > 0);
  const at = (i: number) => cands[i]![best[i]!]!;
  for (;;) {
    const bad = spots
      .map((_, i) => i)
      .filter((i) => on[i] && spots[i]!.weight < Infinity)
      .filter((i) => marks.some((m, j) => j !== i && hit(at(i).box, m) > 6) || blocks.some((b) => hit(at(i).box, b) > 6) || spots.some((_, j) => j !== i && on[j] && hit(at(i).box, at(j).box) > 3));
    if (!bad.length) break;
    on[bad.sort((a, b) => spots[a]!.weight - spots[b]!.weight)[0]!] = false;
  }
  return spots.map((_, i) => (on[i] ? { ...at(i).label, box: at(i).box } : undefined));
}

/** Nudge marks that would cover each other (only a few units; the legend says so). */
function spread(marks: { x: number; y: number; r: number }[], gap: number, floor: number) {
  for (let it = 0; it < 80; it++)
    for (let i = 0; i < marks.length; i++)
      for (let j = i + 1; j < marks.length; j++) {
        const a = marks[i]!;
        const b = marks[j]!;
        const dx = b.x - a.x || 0.5;
        const dy = b.y - a.y || 0.1;
        const d = Math.hypot(dx, dy);
        const over = (a.r + b.r + gap - d) / 2;
        if (over <= 0) continue;
        a.x -= (dx / d) * over;
        b.x += (dx / d) * over;
        a.y = Math.min(floor - a.r - 1, a.y - (dy / d) * over);
        b.y = Math.min(floor - b.r - 1, b.y + (dy / d) * over);
      }
}

/** The last part of a curve (quadratic Bézier) that keeps `pad` away from every mark and label; new data can move a mark onto it. */
export function clearCurve([a, b, c]: { x: number; y: number }[], dots: { x: number; y: number; r: number; label?: { box: Box } | undefined }[], pad: number) {
  const mix = (p: { x: number; y: number }, q: { x: number; y: number }, t: number) => ({ x: p.x + (q.x - p.x) * t, y: p.y + (q.y - p.y) * t });
  let from = 0;
  for (let t = 0; t <= 0.6; t += 0.01) {
    const p = mix(mix(a!, b!, t), mix(b!, c!, t), t);
    const box: Box = [p.x - pad, p.y - pad, p.x + pad, p.y + pad];
    if (dots.some((d) => Math.hypot(d.x - p.x, d.y - p.y) < d.r + pad || (d.label && hit(box, d.label.box) > 0))) from = t + 0.01;
  }
  return [mix(mix(a!, b!, from), mix(b!, c!, from), from), mix(b!, c!, from), c!];
}

/** Triangle with its tip at (x, y), pointing along (dx, dy). */
export const arrowHead = (x: number, y: number, dx: number, dy: number, len: number, half: number) => {
  const l = Math.hypot(dx, dy) || 1;
  const [ux, uy] = [dx / l, dy / l];
  return `M${n1(x)} ${n1(y)}L${n1(x - ux * len - uy * half)} ${n1(y - uy * len + ux * half)}L${n1(x - ux * len + uy * half)} ${n1(y - uy * len - ux * half)}Z`;
};

// ───────────── one drawing per screen shape ─────────────

export interface Shape {
  kind: 'wide' | 'tall';
  W: number;
  H: number;
  left: number;
  right: number;
  top: number;
  floor: number;
  /** label size, mark radius */
  font: number;
  r: number;
}
export const WIDE: Shape = { kind: 'wide', W: 960, H: 524, left: 40, right: 952, top: 34, floor: 448, font: 17, r: 9 };
export const TALL: Shape = { kind: 'tall', W: 360, H: 452, left: 24, right: 356, top: 28, floor: 372, font: 12, r: 5.8 };
const ZONES = [
  { from: -Infinity, to: 0.1, name: '不到 0.1', stacks: [1] },
  { from: 0.1, to: 1, name: '0.1–1', stacks: [2, 3] },
  { from: 1, to: 10, name: '1–10', stacks: [4, 6, 5] },
  { from: 10, to: Infinity, name: '10 以上', stacks: [6, 7, 7, 5] },
];

type Model = Awaited<ReturnType<typeof story>>;
async function story(data: unknown) {
  const { families, versions, unmeasured, history, other } = await load(data);
  // the best single version, not the best flagship: a family's top model can stand above its recommended one (Claude Fable over Opus)
  const scored = new Set(versions.filter((v) => v.flagship).map((v) => v.family));
  const best = [...versions.filter((v) => v.current), ...families.filter((f) => !scored.has(f.id)).map((f) => ({ ...f, flagship: true }))].sort((x, y) => y.cap - x.cap);
  const top = (a: Access[]) => best.find((v) => a.includes(v.access));
  const median = (a: Access[]) => {
    const v = families.filter((f) => a.includes(f.access) && f.ci > 0).map((f) => f.price ?? 0.05 * 2000 ** (f.ci / 100)).sort((x, y) => x - y);
    return v.length ? (v[Math.floor((v.length - 1) / 2)]! + v[Math.ceil((v.length - 1) / 2)]!) / 2 : 0;
  };
  const shelves = [
    { id: 'closed' as const, name: '封閉模型', best: top(['closed']), median: median(['closed']) },
    { id: 'open' as const, name: '開放權重模型', best: top(['limited', 'open']), median: median(['limited', 'open']) },
  ].filter((s) => s.best);
  return { families, versions, other, shelves, stairs: stairs(families, versions), moves: moves(versions, history), fall: priceFall(versions, unmeasured) };
}

function draw(m: Model, s: Shape) {
  const wide = s.kind === 'wide';
  const maxCi = Math.max(...m.families.map((f) => f.ci), ...m.versions.map((v) => v.ci));
  const maxCap = Math.max(...[...m.versions, ...m.families].map((f) => f.cap + 10)); // headroom for the exhibit on the top shelf
  const ci0 = -3.5;
  const ci1 = maxCi + 8;
  const X = (ci: number) => s.left + ((ci - ci0) / (ci1 - ci0)) * (s.right - s.left);
  const Y = (cap: number) => s.floor - (cap / maxCap) * (s.floor - s.top);
  const F = s.font;
  const ciOf = (usdPrice: number) => (100 * Math.log10(usdPrice / 0.05)) / Math.log10(2000);

  const zones = ZONES.map((z) => {
    const x = z.from > 0 ? X(ciOf(z.from)) : s.left;
    const x1 = Number.isFinite(z.to) ? X(ciOf(z.to)) : s.right;
    return { ...z, x: n1(x), w: n1(x1 - x), cx: n1((x + x1) / 2) };
  });
  const ticks = Array.from({ length: Math.floor(maxCap / 10) + 1 }, (_, i) => ({ cap: i * 10, y: n1(Y(i * 10)) }));

  // families
  const marks = m.families.map((f) => ({ f, x: X(f.ci), y: Y(f.cap), r: s.r }));
  spread(marks, wide ? 1.6 : 0.4, s.floor);
  const bounds: Box = [s.left + 3, s.top - 6, s.right - 3, s.floor - 2];
  const labelH = F * 1.16;
  // a phone has room for the stronger half and the Taiwanese families; every mark keeps its link
  const weight = (f: Family) => (f.region === 'tw' ? 60 : !wide && f.cap < maxCap * 0.17 ? -1 : f.cap);
  // keep the corner drawing free (step 0) and the key in the lower right (wide only)
  const corner: Box = wide ? [s.left, s.top - 10, X(41), Y(39)] : [s.left, s.top - 10, X(46), Y(43)];
  const keyBox: Box = [X(61), Y(38), s.right, s.floor];
  const spots = marks.map(({ f, x, y, r }) => ({ x, y, r, w: textWidth(f.name, F), h: labelH, weight: weight(f) }));
  const keyInside = wide && !m.families.some((f) => X(f.ci) > keyBox[0] - s.r && Y(f.cap) > keyBox[1]) && !m.versions.some((v) => X(v.ci) > keyBox[0] - s.r && Y(v.cap) > keyBox[1]);
  const labels = placeLabels(spots, wide && keyInside ? [corner, keyBox] : [corner], bounds, wide ? [3, 9, 17, 27, 39] : [2.5, 7, 13, 21]);
  const dots = marks.map((k, i) => ({ ...k, x: n1(k.x), y: n1(k.y), label: labels[i] })).sort((a, b) => a.f.cap - b.f.cap);

  // step 1: two shelves at the height of the best closed and the best open model
  const shelves = m.shelves.map((h) => ({ ...h, y: n1(Y(h.best!.cap)), x: n1(X(h.best!.ci)) }));

  // step 2: the stairs, and every other scored version as a small dot
  const sx = m.stairs.map((p) => ({ ...p, x: X(p.ci), y: Y(p.cap) }));
  const line = sx.map((p, i) => (i ? `H${n1(p.x)}V${n1(p.y)}` : `M${s.left} ${n1(p.y)}H${n1(p.x)}`)).join('') + `H${s.right}`;
  const under = `${line}V${s.floor}H${s.left}Z`;
  const named = sx.filter((p) => p.price);
  const fs = wide ? 16.3 : 11.5;
  const stepLines = (p: { name: string; cap: number; price?: number | undefined }) => {
    const names = p.name.split('、');
    return wide || names.length === 1 ? [names.slice(0, 2).join('、'), `${p.cap} 分，${usd(p.price!)} 美元`] : [names[0]!, `${p.cap} 分，${usd(p.price!)} 美元`];
  };
  const stairBlocks: Box[] = sx.flatMap((p, i) => {
    const next = sx[i + 1];
    const x1 = next?.x ?? s.right;
    return [[p.x, p.y - 2, x1, p.y + 2] as Box, ...(next ? [[next.x - 2, next.y, next.x + 2, p.y] as Box] : [])];
  });
  const onStairs = new Set(m.stairs.flatMap((p) => p.name.split('、')));
  const siblings = m.versions.filter((v) => v.current && !v.flagship && !onStairs.has(v.name)).map((v) => ({ ...v, x: n1(X(v.ci)), y: n1(Y(v.cap)) }));
  // the longest flat step carries the walker
  const flats = sx.map((p, i) => ({ y: n1(p.y), x: n1(p.x + ((sx[i + 1]?.x ?? s.right) - p.x) * (wide ? 0.56 : 0.66)), w: (sx[i + 1]?.x ?? s.right) - p.x })).slice(1);
  const walker = flats.sort((a, b) => b.w - a.w)[0];
  const stairLabels = placeLabels(
    named.map((p) => ({ x: p.x, y: p.y, r: s.r + 1, w: Math.max(...stepLines(p).map((t, i) => textWidth(t, i ? fs : F))), h: labelH * 2, weight: wide ? Infinity : p.cap })),
    [...stairBlocks, ...[...siblings, ...siblings].map<Box>((v) => [v.x - 6, v.y - 6, v.x + 6, v.y + 6]), ...(walker ? [[walker.x - 12, walker.y - 62, walker.x + 20, walker.y] as Box] : [])],
    bounds,
    wide ? [4, 10, 20, 34] : [3, 7, 14, 24, 34],
  );
  const steps = named.map((p, i) => ({ ...p, x: n1(p.x), y: n1(p.y), lines: stepLines(p), label: stairLabels[i] }));
  // step 3: old → new. Vertical arrows at the same price sit side by side.
  const arrows = m.moves.map((v) => ({ v, x0: X(v.from.ci), y0: Y(v.from.cap), x1: X(v.to.ci), y1: Y(v.to.cap) }));
  const upright = arrows.filter((a) => Math.abs(a.x1 - a.x0) < 8);
  for (const a of upright) {
    const lane = upright.filter((b) => Math.abs(b.x1 - a.x1) < 6);
    const shift = (lane.indexOf(a) - (lane.length - 1) / 2) * s.r * 2.6;
    a.x0 += shift;
    a.x1 += shift;
  }
  const moveLines = (v: Move) => {
    const pct = Math.round(Math.abs(1 - v.ratio) * 100);
    const price = v.ratio < 0.975 ? `便宜 ${pct}%` : v.ratio > 1.5 ? `價格 ${Math.round(v.ratio * 10) / 10} 倍` : v.ratio > 1.025 ? `貴 ${pct}%` : '同價';
    return [v.name, `${v.gain < 0 ? '−' : '+'}${Math.abs(v.gain)} 分，${price}`];
  };
  const shafts: Box[] = arrows.flatMap((a) => Array.from({ length: 12 }, (_, i) => [a.x0 + ((a.x1 - a.x0) * i) / 11 - 5, a.y0 + ((a.y1 - a.y0) * i) / 11 - 5, a.x0 + ((a.x1 - a.x0) * i) / 11 + 5, a.y0 + ((a.y1 - a.y0) * i) / 11 + 5] as Box));
  const moveLabels = placeLabels(
    arrows.map(({ v, x1, y1 }) => ({ x: x1, y: y1, r: s.r + 1, w: Math.max(...moveLines(v).map((t, i) => textWidth(t, i ? fs : F))), h: labelH * 2, weight: wide ? Infinity : v.gain + (1 / v.ratio) * 4 })),
    [...shafts, ...shafts, ...stairBlocks, ...arrows.map<Box>((a) => [a.x0 - 14, a.y0 - 10, a.x0 + 14, a.y0 + 10])],
    bounds,
    wide ? [4, 10, 20, 34, 48, 64, 82] : [3, 8, 16, 26],
  );
  const trails = arrows.map((a, i) => {
    const len = Math.hypot(a.x1 - a.x0, a.y1 - a.y0) || 1;
    const ux = (a.x1 - a.x0) / len;
    const uy = (a.y1 - a.y0) / len;
    const k = wide ? 1 : 0.72;
    const ex = a.x1 - ux * (s.r + 3);
    const ey = a.y1 - uy * (s.r + 3);
    const bx = ex - ux * 11 * k;
    const by = ey - uy * 11 * k;
    return {
      ...a.v,
      x0: n1(a.x0), y0: n1(a.y0), x1: n1(a.x1), y1: n1(a.y1),
      shaft: `M${n1(a.x0 + ux * 5)} ${n1(a.y0 + uy * 5)}L${n1(bx + ux * 2)} ${n1(by + uy * 2)}`,
      head: arrowHead(ex, ey, ux, uy, 11 * k, 7 * k),
      lines: moveLines(a.v),
      label: moveLabels[i],
    };
  });

  // step 4: one bar of capability, and the cheapest way over it at each moment
  const fall = m.fall && (() => {
    const { bar, hops } = m.fall;
    const last = hops.at(-1)!;
    const unit = Math.max(last.price, hops[0]!.price / 24);
    const pts = hops.map((h) => ({ ...h, x: X(h.ci), y: Y(h.cap) }));
    const month = (v: Version) => `${Number(v.released.slice(5, 7))} 月`;
    const lines = (h: Version) => [h.name, `${month(h)}，${usd(h.price)} 美元`];
    const path: Box[] = pts.slice(1).flatMap((p, i) => Array.from({ length: 24 }, (_, j) => [pts[i]!.x + ((p.x - pts[i]!.x) * j) / 23 - 4, pts[i]!.y + ((p.y - pts[i]!.y) * j) / 23 - 3, pts[i]!.x + ((p.x - pts[i]!.x) * j) / 23 + 4, pts[i]!.y + ((p.y - pts[i]!.y) * j) / 23 + 3] as Box));
    const labels = placeLabels(
      pts.map((p, i) => ({ x: p.x, y: p.y, r: s.r + 1, w: Math.max(...lines(p).map((t, j) => textWidth(t, j ? fs : F))), h: labelH * 2, weight: i === 0 || i === pts.length - 1 ? Infinity : i })),
      [...path, [s.left, Y(bar) - 1, pts[0]!.x + 40, Y(bar) + 1], [s.left, s.top, X(wide || hops.length > 3 ? 45 : 28), Y(37.5)], [s.left, Y(42.5) - 3, X(45), Y(42.5) + 3], ...(keyInside ? [keyBox] : [])],
      bounds,
      wide ? [4, 12, 24, 40, 58, 78] : [3, 8, 18, 30],
    );
    // the last hop ends in an arrow head
    const [p, q] = [pts.at(-2)!, pts.at(-1)!];
    const len = Math.hypot(q.x - p.x, q.y - p.y) || 1;
    const [ux, uy] = [(q.x - p.x) / len, (q.y - p.y) / len];
    const head = arrowHead(q.x - ux * (s.r + 3), q.y - uy * (s.r + 3), ux, uy, wide ? 14 : 9, wide ? 9 : 6);
    return {
      bar,
      y: n1(Y(bar)),
      unit: usd(unit),
      first: hops[0]!,
      last,
      /** 「不到 1/20」, 「約 1/3」 */
      left: (() => {
        const t = hops[0]!.price / last.price;
        return t >= 10 ? `不到 1/${Math.floor(t / 5) * 5}` : `約 1/${Math.round(t)}`;
      })(),
      months: Math.max(1, Math.round((Date.parse(last.released) - Date.parse(hops[0]!.released)) / 2_629_800_000)),
      /** height of one coin that keeps the tallest pile under the title */
      coin: Math.min(wide ? 1.12 : 0.66, (Y(42.5) - 2 - s.top - F * (wide ? 4.05 : 3.9)) / (Math.round(hops[0]!.price / unit) * 3.8)),
      piles: hops.map((h) => ({ price: usd(h.price), coins: Math.max(1, Math.round(h.price / unit)), month: month(h) })),
      head,
      pts: pts.map((p, i) => ({ ...p, x: n1(p.x), y: n1(p.y), lines: lines(p), label: labels[i] })),
    };
  })();

  return { s, X, Y, F, fs, labelH, zones, ticks, dots, shelves, line, under, steps, siblings, walker, trails, fall, keyInside, maxCap };
}
export type Drawing = ReturnType<typeof draw>;

const cache = new Map<string, Promise<{ model: Model; drawings: Drawing[] }>>();
/** Both drawings (computer and phone). The same data is only laid out once per build. */
export function modelMap(data: unknown) {
  const key = isData(data) ? JSON.stringify(data) : '';
  const known = cache.get(key);
  if (known && import.meta.env.PROD) return known;
  const made = story(data).then((model) => ({ model, drawings: [draw(model, WIDE), draw(model, TALL)] }));
  cache.set(key, made);
  return made;
}
