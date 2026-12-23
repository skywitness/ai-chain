// Geometry and figures of the AI campus map (art/cloud-globe.astro). Runs at build time only.
//
// Every campus is a plot of small server halls seen from above: one cell = 100 MW of planned IT power, five cells
// per row (two rows = 1 GW), lit cells = already online. All numbers come from src/data/campuses.yaml.
import { geoAzimuthalEqualArea, geoConicEqualArea, geoPath, type GeoProjection } from 'd3-geo';
import { feature } from 'topojson-client';
import countries110 from 'world-atlas/countries-110m.json';
import countries50 from 'world-atlas/countries-50m.json';
import land110 from 'world-atlas/land-110m.json';
import { formatNumber } from '../../lib/format';
import { getCampusRows, type CampusRow } from '../../lib/scene-data/campuses';
import { bubble, pa, person, plant, pylon, r, steam, times, tower } from './draw';

// ───────── operators ─────────
export type OpType = 'hyper' | 'lab' | 'colo' | 'neo' | 'state';
export const TYPES: { id: OpType; label: string }[] = [
  { id: 'hyper', label: '超大規模雲' },
  { id: 'lab', label: 'AI 實驗室' },
  { id: 'colo', label: '託管與開發商' },
  { id: 'neo', label: '新雲' },
  { id: 'state', label: '主權 AI' },
];
/** Operator (roster id or plain name) → [type, short name]. Unknown operators count as 託管與開發商. */
const OPERATORS: Record<string, [OpType, string]> = {
  amazon: ['hyper', 'Amazon'],
  microsoft: ['hyper', '微軟'],
  meta: ['hyper', 'Meta'],
  alphabet: ['hyper', 'Google'],
  oracle: ['hyper', '甲骨文'],
  huawei: ['hyper', '華為'],
  alibaba: ['hyper', '阿里雲'],
  tencent: ['hyper', '騰訊雲'],
  baidu: ['hyper', '百度'],
  bytedance: ['hyper', '字節跳動'],
  coreweave: ['neo', 'CoreWeave'],
  nscale: ['neo', 'Nscale'],
  nebius: ['neo', 'Nebius'],
  crusoe: ['neo', 'Crusoe'],
  lambda: ['neo', 'Lambda'],
  iren: ['neo', 'IREN'],
  firmus: ['neo', 'Firmus'],
  fluidstack: ['neo', 'Fluidstack'],
  'together-ai': ['neo', 'Together AI'],
  spacex: ['lab', 'Colossus'],
  openai: ['lab', 'Stargate'],
  anthropic: ['lab', 'Anthropic'],
  g42: ['state', 'G42'],
  humain: ['state', 'Humain'],
  'softbank-corp': ['state', '軟銀'],
  'sk-telecom': ['state', 'SK 電訊'],
  'mistral-ai': ['state', 'Mistral AI'],
  'chunghwa-telecom': ['state', '中華電信'],
  'sakura-internet': ['state', '櫻花網路'],
  'Reliance Intelligence': ['state', 'Reliance'],
};
function operator(c: CampusRow): [OpType, string] {
  const o = OPERATORS[c.operatorId ?? c.operator] ?? ['colo', c.operator];
  // OpenAI's Stargate programme is lab-led whoever builds it, except with a sovereign partner (Stargate UAE)
  return o[0] !== 'state' && /stargate/i.test(c.name) ? ['lab', 'Stargate'] : o;
}

// ───────── figures ─────────
export const gw = (mw: number) => formatNumber(mw / 1000, { digits: 1 });
export const power = (mw: number | null) => (mw == null ? '容量未揭露' : mw >= 1000 ? `${gw(mw)} GW` : `${formatNumber(mw, { digits: 0 })} MW`);
export type Sum = { n: number; mw: number; now: number };
const sum = (l: { mw: number | null; mwNow: number | null }[]): Sum => ({
  n: l.length,
  mw: l.reduce((a, c) => a + (c.mw ?? 0), 0),
  now: l.reduce((a, c) => a + (c.mwNow ?? 0), 0),
});

// ───────── maps ─────────
export const US = { w: 620, h: 560 };
export const EU = { w: 420, h: 280 };
const r1 = (n: number) => Math.round(n * 10) / 10;
type Topo = Parameters<typeof feature>[0];
type Obj = Parameters<typeof feature>[1];
type Geo = { type: string; id?: string | number; geometry: { type: string; coordinates: number[][][] | number[][][][] } };
const feats = (t: unknown, o = 'countries') => (feature(t as Topo, (t as { objects: Record<string, Obj> }).objects[o]!) as unknown as { features: Geo[] }).features;

const usProj = geoConicEqualArea()
  .parallels([29.5, 45.5])
  .rotate([96, 0])
  .fitExtent([[9, 88], [US.w - 32, US.h - 78]], { type: 'MultiPoint', coordinates: [[-124.7, 48.4], [-124.4, 40.4], [-117.1, 32.5], [-97.4, 25.9], [-80.4, 25.2], [-67, 44.8], [-95.2, 49.3]] })
  .clipExtent([[-6, -6], [US.w + 6, US.h + 130]]);
const euProj = geoAzimuthalEqualArea()
  .rotate([-66, -36])
  .fitExtent([[22, 34], [EU.w - 36, EU.h - 18]], { type: 'MultiPoint', coordinates: [[-9.5, 38], [-10, 52], [17, 69], [141, 36], [104, 0], [70, 70]] })
  // taller than its frame: in step 4 the map moves to the large sheet and shows more sea and land
  .clipExtent([[-6, -95], [EU.w + 6, EU.h + 95]]);

/** Distance from p to the segment a–b, squared. */
function off2(p: number[], a: number[], b: number[]) {
  const dx = b[0]! - a[0]!;
  const dy = b[1]! - a[1]!;
  const len = dx * dx + dy * dy;
  const t = len ? Math.max(0, Math.min(1, ((p[0]! - a[0]!) * dx + (p[1]! - a[1]!) * dy) / len)) : 0;
  return (p[0]! - a[0]! - t * dx) ** 2 + (p[1]! - a[1]! - t * dy) ** 2;
}
/** Douglas–Peucker. */
function thin(p: number[][], tol: number): number[][] {
  let far = 0;
  let max = tol * tol;
  for (let i = 1; i < p.length - 1; i++) {
    const d = off2(p[i]!, p[0]!, p.at(-1)!);
    if (d > max) [far, max] = [i, d];
  }
  return far ? [...thin(p.slice(0, far + 1), tol).slice(0, -1), ...thin(p.slice(far), tol)] : [p[0]!, p.at(-1)!];
}
/**
 * A country as a short path: details finer than `tol` units and islands smaller than `min` square units are dropped,
 * the points are rounded to 1 / `q` units and written as relative moves.
 */
function shape(proj: GeoProjection, f: Geo, min: number, tol: number, q = 1): string {
  const rings = (geoPath(proj).digits(2)(f as unknown as Parameters<ReturnType<typeof geoPath>>[0]) ?? '').split('M').slice(1);
  return rings
    .map((ring) => {
      const p = ring.replace('Z', '').split('L').map((t) => t.split(',').map(Number));
      const area = Math.abs(p.reduce((a, c, i) => a + c[0]! * p[(i + 1) % p.length]![1]! - p[(i + 1) % p.length]![0]! * c[1]!, 0)) / 2;
      if (area < min) return '';
      const half = Math.floor(p.length / 2);
      const pts = [...thin(p.slice(0, half + 1), tol).slice(0, -1), ...thin([...p.slice(half), p[0]!], tol).slice(0, -1)].map((c) => c.map((v) => Math.round(v * q)));
      let [x, y] = pts[0]! as [number, number];
      let d = `M${x / q} ${y / q}l`;
      for (const [a, b] of pts.slice(1) as [number, number][]) {
        if (a === x && b === y) continue;
        const [dx, dy] = [(a - x) / q, (b - y) / q];
        d += `${dx < 0 || d.endsWith('l') ? '' : ' '}${dx}${dy < 0 ? '' : ' '}${dy}`;
        [x, y] = [a, b];
      }
      return `${d}z`;
    })
    .join('');
}
const byId = (list: Geo[], id: string) => list.find((f) => String(f.id) === id)!;
const c50 = feats(countries50);
const c110 = feats(countries110);
export const usLand = shape(usProj, byId(c50, '840'), 10, 0.85);
export const usNear = ['124', '484', '192', '044'].map((id) => shape(usProj, byId(c50, id), 30, 1)).join('');
export const euLand = feats(land110, 'land').map((f) => shape(euProj, f, 6, 0.6)).join('');
/** Countries with a sovereign AI project in the data, plus Taiwan (國網雲端算力中心). */
const SOVEREIGN: Record<string, string> = { AE: '784', IN: '356', JP: '392', KR: '410', SE: '752', TW: '158', SA: '682', FR: '250', DE: '276' };

// Great Lakes, simplified by hand (lon, lat)
const LAKES: number[][][] = [
  [[-92.1, 46.7], [-91, 46.95], [-90.4, 46.6], [-89, 46.95], [-87.9, 47.45], [-88.4, 46.9], [-87.4, 46.5], [-86.5, 46.5], [-85, 46.75], [-84.6, 46.5], [-84.8, 47.3], [-84.9, 47.95], [-86.2, 48.7], [-88, 48.8], [-89.2, 48.4], [-90.6, 47.7]],
  [[-87.5, 41.65], [-87.85, 42.4], [-87.85, 43.1], [-87.6, 44], [-87.2, 44.9], [-88, 44.5], [-87.6, 45.1], [-87, 45.75], [-86.2, 45.95], [-85.4, 46.05], [-84.8, 45.8], [-85.3, 45.3], [-86.1, 44.9], [-86.5, 44], [-86.2, 42.9], [-86.6, 42], [-87.1, 41.65]],
  [[-84.7, 45.85], [-83.5, 46.1], [-82, 46.15], [-80.8, 45.9], [-79.8, 45], [-80.1, 44.5], [-81, 44.75], [-81.5, 45.25], [-81.4, 44.5], [-81.75, 43.6], [-82.4, 43], [-82.6, 43.9], [-83, 44.05], [-83.9, 43.65], [-83.4, 44.2], [-83.4, 45.05], [-84.2, 45.6]],
  [[-83.4, 41.75], [-83.1, 42.05], [-81.9, 42.25], [-81.1, 42.65], [-80.2, 42.7], [-78.9, 42.85], [-79.4, 42.45], [-80.9, 41.9], [-81.8, 41.5], [-82.7, 41.45]],
  [[-79.8, 43.3], [-79.3, 43.65], [-78, 43.95], [-76.6, 44.15], [-76.2, 43.6], [-77.4, 43.28], [-79, 43.27]],
];
const line = (proj: GeoProjection, pts: number[][]) => pts.map((p) => proj(p as [number, number])!.map((v) => Math.round(v * 10) / 10).join(' ')).join('L');
export const lakes = LAKES.map((l) => `M${line(usProj, l)}z`).join('');

const peaks = (proj: GeoProjection, pts: number[][]) =>
  pts.map((p) => proj(p as [number, number])!).map(([x, y]) => `M${Math.round(x - 8)} ${Math.round(y + 5)}l7 -11l3 4.500l2.500 -3.500l5.500 10z`).join('');
export const usPeaks = peaks(usProj, [[-121.6, 47.6], [-114.4, 46.6], [-112.6, 47.6], [-110.4, 45.9], [-119.6, 37], [-118, 35.4], [-106.2, 37.6], [-107.8, 36.6], [-105.4, 36.2], [-112, 35.2], [-113.8, 36.4]]);
export const euPeaks = peaks(euProj, [[81, 30.5], [88, 30], [95, 31], [76, 35.5], [84, 36], [59, 58], [90, 50]]);

// ───────── plots ─────────
const P = 11; // pitch of the cells
const C = 9.2; // side of a cell
const COLS = 5;
const PAD = 3.5;
export type Plot = {
  c: CampusRow;
  type: OpType;
  op: string;
  short: string;
  /** wanted centre, then the centre after the overlaps are solved; `spot` is the true position */
  x0: number;
  y0: number;
  x: number;
  y: number;
  w: number;
  h: number;
  box: { x: number; y: number; w: number; h: number };
  on: string;
  off: string;
  lit: string;
  lead: string;
  spot: [number, number];
  title: string;
  steps: string;
};
/** Whole cells of a campus: its planned power in units of 100 MW, at least one. */
const halls = (mw: number) => Math.max(1, Math.round(mw / 100));
const size = (mw: number) => {
  const n = halls(mw);
  return { w: Math.min(n, COLS) * P - (P - C) + PAD * 2, h: Math.ceil(n / COLS) * P - (P - C) + PAD * 2 };
};
/**
 * The first `n` cells of a plot (units of 100 MW), filled left to right and bottom to top. Every row is one line; the
 * dash pattern in the stylesheet (9.2 on, 1.8 off) cuts it into cells, and a fraction simply ends the last cell early.
 */
const rows = (x: number, y: number, n: number) =>
  Array.from({ length: Math.ceil(n / COLS) }, (_, i) => {
    const k = Math.min(COLS, n - i * COLS);
    return `M${r1(x)} ${r1(y - i * P - C / 2)}h${r1(Math.floor(k) * P + (k % 1) * C)}`;
  }).join('');
/** One lamp per cell that is (nearly) online: zero-length dashes with round caps. */
const lamps = (x: number, y: number, n: number) =>
  Array.from({ length: Math.ceil(n / COLS) }, (_, i) => `M${r1(x + C / 2)} ${r1(y - i * P - C / 2)}h${(Math.min(COLS, n - i * COLS) - 1) * P + 0.1}`).join('');
function relax(nodes: { x0: number; y0: number; x: number; y: number; w: number; h: number }[], W: number, top: number, H: number, gap: number) {
  for (let it = 0; it < 500; it++) {
    for (let i = 0; i < nodes.length; i++)
      for (let j = i + 1; j < nodes.length; j++) {
        const a = nodes[i]!;
        const b = nodes[j]!;
        const ox = (a.w + b.w) / 2 + gap - Math.abs(a.x - b.x);
        const oy = (a.h + b.h) / 2 + gap - Math.abs(a.y - b.y);
        if (ox <= 0 || oy <= 0) continue;
        const wa = (b.w * b.h) / (a.w * a.h + b.w * b.h);
        if (ox < oy) {
          const s = a.x < b.x || (a.x === b.x && a.x0 <= b.x0) ? 1 : -1;
          a.x -= s * ox * wa;
          b.x += s * ox * (1 - wa);
        } else {
          const s = a.y < b.y || (a.y === b.y && a.y0 <= b.y0) ? 1 : -1;
          a.y -= s * oy * wa;
          b.y += s * oy * (1 - wa);
        }
      }
    const pull = it < 420 ? 0.04 : 0;
    for (const n of nodes) {
      n.x = Math.min(W - n.w / 2 - 6, Math.max(n.w / 2 + 6, n.x + (n.x0 - n.x) * pull));
      n.y = Math.min(H - n.h / 2 - 6, Math.max(top + n.h / 2, n.y + (n.y0 - n.y) * pull));
    }
  }
}
const TYPE_STEP: Partial<Record<OpType, string>> = { hyper: '2', neo: '3', state: '4' };
export const HUB = 'stargate-abilene'; // where the illustrative request of step 1 goes

/** Plots that make room for a neighbour's label (a line leads back to the true position). */
const NUDGE: Record<string, [number, number]> = { 'meta-prometheus': [16, 42], 'nebius-mantsala': [5, 11] };

function plots(list: CampusRow[], proj: GeoProjection, frame: { w: number; h: number }, top: number): Plot[] {
  const nodes = list.map((c) => {
    const [x, y] = proj([c.lon, c.lat]) ?? [0, 0];
    const [dx, dy] = NUDGE[c.id] ?? [0, 0];
    return { c, x0: x + dx, y0: y + dy, x: x + dx, y: y + dy, spot: [r1(x), r1(y)] as [number, number], ...size(c.mw ?? 100) };
  });
  relax(nodes, frame.w, top, frame.h, 5);
  return nodes.map((n) => {
    const { c } = n;
    const [type, op] = operator(c);
    const box = { x: Math.round(n.x - n.w / 2), y: Math.round(n.y - n.h / 2), w: r1(n.w), h: r1(n.h) };
    const x = box.x + PAD;
    const y = box.y + n.h - PAD;
    const plan = halls(c.mw ?? 0);
    const now = c.mw ? Math.min(1, (c.mwNow ?? 0) / c.mw) * plan : 0;
    const cx = box.x + n.w / 2;
    const cy = box.y + n.h / 2;
    const [vx, vy] = [n.spot[0] - cx, n.spot[1] - cy];
    const edge = Math.min(1, n.w / 2 / Math.max(0.01, Math.abs(vx)), n.h / 2 / Math.max(0.01, Math.abs(vy)));
    const far = Math.abs(n.spot[0] - cx) > n.w / 2 + 3 || Math.abs(n.spot[1] - cy) > n.h / 2 + 3;
    const bare = c.name.replace(/[（(][^）)]*[）)]/g, '').trim();
    const steps = [TYPE_STEP[type] ?? '', (c.mw ?? 0) >= 1000 ? '5' : '', '6', c.id === HUB ? '1' : ''].filter(Boolean).join(' ');
    return {
      ...n,
      type,
      op,
      short: bare.replace(/\s*(?:AI\s*)?(?:資料中心|園區)$/, '').trim() || bare,
      box,
      on: now ? rows(x, y, now) : '',
      off: c.mw == null ? '' : rows(x, y, plan),
      lit: lamps(x, y, Math.floor(now + 0.3)),
      lead: far ? `M${r1(cx + vx * edge)} ${r1(cy + vy * edge)}L${n.spot[0]} ${n.spot[1]}` : '',
      title: `${c.name}：規劃 ${power(c.mw)}${c.mwNow ? `，已上線 ${power(c.mwNow)}` : '，尚未上線'}`,
      steps,
    };
  });
}

// ───────── labels: greedy placement beside the plots, largest campus first ─────────
export type Label = { x: number; y: number; name: string; value: string; anchor: 'start' | 'middle' | 'end' };
type Box = { x: number; y: number; w: number; h: number };
const width = (t: string, fs: number) => [...t].reduce((a, ch) => a + (ch > '\u2e7f' ? fs : /[A-Z0-9]/.test(ch) ? fs * 0.63 : fs * 0.54), 0);
const hit = (a: Box, b: Box, g: number) => a.x < b.x + b.w + g && b.x < a.x + a.w + g && a.y < b.y + b.h + g && b.y < a.y + a.h + g;
function place(all: Plot[], pick: Plot[], frame: { w: number; h: number }, top: number, fs: number, taken: Box[], max = 99, dimOthers = false): Label[] {
  const used = [...taken];
  const out: Label[] = [];
  const lh = fs * 1.2;
  for (const p of [...pick].sort((a, b) => (b.c.mw ?? 0) - (a.c.mw ?? 0))) {
    if (out.length >= max) break;
    const value = power(p.c.mw);
    const w = Math.max(width(p.short, fs), width(value, fs));
    const h = lh * 2;
    const b = p.box;
    const mx = b.x + b.w / 2;
    const my = b.y + b.h / 2;
    // below, above, right, left; then the same sides with the label slid along the plot
    const spots: [number, number, Label['anchor']][] = [0, 0.15, -0.15, 0.3, -0.3, 0.45, -0.45, 0.6, -0.6, 0.75, -0.75].flatMap((k): [number, number, Label['anchor']][] => [
      [mx - w / 2 + (k * (w + b.w)) / 2, b.y + b.h + 2, 'middle'],
      [mx - w / 2 + (k * (w + b.w)) / 2, b.y - h - 2, 'middle'],
      [b.x + b.w + 5, my - h / 2 + (k * (h + b.h)) / 2, 'start'],
      [b.x - w - 5, my - h / 2 + (k * (h + b.h)) / 2, 'end'],
    ]);
    const free = (avoid: Plot[]) =>
      spots.find(([x, y]) => {
        const q = { x, y, w, h };
        return x > 4 && x + w < frame.w - 4 && y > top && y + h < frame.h - 4 && !used.some((u) => hit(q, u, 2)) && !avoid.some((o) => hit(q, o.box, o === p ? 0 : pick.includes(o) ? 7 : 4));
      });
    // second choice: over plots that are dimmed in this step anyway
    const ok = free(all) ?? (dimOthers ? free(pick) : undefined);
    if (!ok) continue;
    used.push({ x: ok[0], y: ok[1], w, h });
    out.push({ x: r1(ok[2] === 'middle' ? ok[0] + w / 2 : ok[2] === 'start' ? ok[0] : ok[0] + w), y: r1(ok[1] + fs * 0.98), name: p.short, value, anchor: ok[2] });
  }
  return out;
}

const STATE_FS = 9;
/** Where the country name and its big number sit: the empty west of the US, Siberia. */
const HEAD = { us: { x: 44, y: 168, w: 210, h: 100 }, eu: { x: 176, y: 6, w: 190, h: 72 } };

/** One cubic curve across both maps (EU units, the US sheet starts at x = EU.w), cut at the seam. */
function acrossSeam(a: number[], b: number[], c: number[], d: number[]) {
  const mix = (p: number[], q: number[], t: number) => [p[0]! + (q[0]! - p[0]!) * t, p[1]! + (q[1]! - p[1]!) * t];
  const cut = (t: number) => {
    const [ab, bc, cd] = [mix(a, b, t), mix(b, c, t), mix(c, d, t)];
    const [abc, bcd] = [mix(ab, bc, t), mix(bc, cd, t)];
    return { left: [a, ab, abc, mix(abc, bcd, t)], right: [mix(abc, bcd, t), bcd, cd, d] };
  };
  const t = Array.from({ length: 400 }, (_, i) => i / 400).find((v) => cut(v).left[3]![0]! >= EU.w) ?? 0.5;
  const text = (p: number[][], dx: number) => `M${p.map((q) => `${r1(q[0]! - dx)} ${r1(q[1]!)}`).join(' ').replace(/^(\S+ \S+) /, '$1C')}`;
  return { eu: text(cut(t).left, 0), us: text(cut(t).right, EU.w) };
}

export function buildCampusMap() {
  const { rows, asOf } = getCampusRows();
  const inUs = rows.filter((c) => c.country === 'US');
  const elsewhere = rows.filter((c) => c.country !== 'US');
  const us = plots(inUs, usProj, US, 40);
  const eu = plots(elsewhere, euProj, EU, 12);
  const all = [...us, ...eu];

  // step → which campuses get a name
  const SETS: [string, (p: Plot) => boolean][] = [
    ['0 6', (p) => (p.c.mw ?? 0) >= (p.c.country === 'US' ? 1000 : 400)],
    ['2', (p) => p.type === 'hyper'],
    ['3', (p) => p.type === 'neo'],
    ['4', (p) => p.type === 'state'],
    ['5', (p) => (p.c.mw ?? 0) >= 1000],
  ];
  const taipei = euProj([121.5, 25.05])!;
  const taiwan: Box = { x: taipei[0] - 6, y: taipei[1] - 8, w: 80, h: 40 };
  const labels = (list: Plot[], frame: { w: number; h: number }, head: Box, fs: number, max?: number) =>
    SETS.map(([steps, test]) => {
      // Eurasia is enlarged in step 4 (wide screens), so its labels are set smaller there
      const size = steps === '4' && frame === EU && fs === 13 ? STATE_FS : fs;
      return { steps, dy: r1(size * 1.2), items: place(list, list.filter(test), frame, 6, size, steps === '4' ? [head, taiwan] : [head], max, !steps.includes('0')) };
    }).filter((s) => s.items.length);

  const group = <K extends string>(list: Plot[], key: (p: Plot) => K) => {
    const m = new Map<K, Plot[]>();
    for (const p of list) m.set(key(p), [...(m.get(key(p)) ?? []), p]);
    return [...m].map(([k, l]) => ({ k, ...sum(l.map((p) => p.c)) })).sort((a, b) => b.mw - a.mw);
  };
  const byType = group(all, (p) => p.type);
  const byOp = (t: OpType) => group(all.filter((p) => p.type === t), (p) => p.op);
  const total = sum(rows);
  const maxOp = Math.max(...(['hyper', 'neo', 'state'] as OpType[]).flatMap((t) => byOp(t).map((o) => o.mw)));
  const status = (s: string) => sum(rows.filter((c) => c.status === s));
  const running = status('operating');

  const hub = us.find((p) => p.c.id === HUB) ?? us.find((p) => p.c.status === 'operating')!;
  const coast = usProj([-124.4, 43.1])!; // Oregon, where the illustrative cable comes ashore
  const route = acrossSeam([taipei[0], taipei[1]], [taipei[0] + 34, taipei[1] - 4], [EU.w + coast[0] - 34, coast[1] - 34], [EU.w + coast[0], coast[1]]);
  route.us += `C${r1(coast[0] + 60)} ${r1(coast[1] + 60)} ${r1(hub.box.x - 90)} ${r1(hub.box.y + hub.box.h / 2 + 6)} ${hub.box.x - 2} ${r1(hub.box.y + hub.box.h / 2)}`;

  // the big number on each map, per step
  const heads = (list: Plot[], all: Sum) => {
    const of = (t: OpType) => sum(list.filter((p) => p.type === t).map((p) => p.c));
    const typed = (step: string, t: OpType, label: string) => {
      const s = of(t);
      return { step, big: s.n ? `${gw(s.mw)} GW` : '0 座', small: s.n ? `${label} ${s.n} 座` : `圖中沒有${label}園區` };
    };
    return [
      { step: '0', big: `${gw(all.mw)} GW`, small: `${all.n} 座，佔規劃電力 ${Math.round((all.mw / total.mw) * 100)}%` },
      typed('2', 'hyper', '超大規模雲'),
      typed('3', 'neo', '新雲'),
      typed('4', 'state', '主權 AI '),
      { step: '5', big: `${list.filter((p) => (p.c.mw ?? 0) >= 1000).length} 座`, small: '規劃 1 GW 以上' },
      { step: '6', big: `${gw(all.now)} GW`, small: `已上線，規劃 ${gw(all.mw)} GW` },
    ];
  };
  const codes = [...new Set(all.filter((p) => p.type === 'state').map((p) => p.c.country)), 'TW'].flatMap((c) => (c && SOVEREIGN[c] ? [SOVEREIGN[c]!] : []));
  return {
    asOf,
    us,
    eu,
    usLabels: labels(us, US, HEAD.us, 13),
    euLabels: labels(eu, EU, HEAD.eu, 13),
    usLabelsM: labels(us, US, { ...HEAD.us, w: 300, h: 130 }, 21, 6),
    // between 44 and 60rem the two maps stay side by side but are too small for the 13-unit labels
    euLabelsT: labels(eu, EU, { x: 170, y: 4, w: 200, h: 78 }, 18, 4),
    euLabelsM: labels(eu, EU, { ...HEAD.eu, h: 82 }, 14.5, 5),
    total,
    usSum: sum(inUs),
    euSum: sum(elsewhere),
    usHeads: heads(us, sum(inUs)),
    euHeads: heads(eu, sum(elsewhere)),
    route,
    byType,
    byOp,
    maxOp,
    giant: rows.filter((c) => (c.mw ?? 0) >= 1000).length,
    stages: { now: total.now, expand: running.mw - running.now, build: status('construction').mw, plan: status('planned').mw },
    taipei: taipei.map(r1) as [number, number],
    hub,
    states: codes.map((id) => shape(euProj, byId(c110, id), 0.5, 0.3, 2)).join(''),
  };
}

// ───────── small drawings of the ledger (class letters: docs/ILLUSTRATIONS.md) ─────────
/** A cable: dark sheath, the question running one way and the answer the other. */
export const tubes = (d: string) =>
  `<path class="cg__tube" d="${d}"/><path class="cg__q" d="${d}" transform="translate(0 -1.900)"/><path class="cg__r" d="${d}" transform="translate(0 1.900)"/>`;
/** Rack cabinets side by side, with the server faces and the lamps each in one path (smaller than draw.ts → rack). */
const racks = (xs: number[], y: number, w: number, h: number, n: number, face: (i: number) => string) => {
  const g = (h - 8) / n;
  const row = (x: number, i: number, dx: number, dy: number) => `M${r1(x + dx)} ${r1(y - h + 4 + i * g + dy)}`;
  return xs
    .map((x, k) => {
      const each = (f: (i: number) => string) => times(n, f);
      return r(x, y - h, w, h, 'n', 2) + pa(each((i) => `${row(x, i, 3, 0)}h${w - 6}v${r1(g - 2)}h${6 - w}z`), face(k)) + pa(each((i) => `${row(x, i, 6, (g - 2) / 2)}h${2 + ((i * 5) % 7)}`), 'sg');
    })
    .join('');
};
const wall = (x: number, y: number, w: number, h: number) => r(x, y, w, h, 'p', 2) + r(x - 3, y - 5, w + 6, 6, 'n', 1);

/** Step 1: a question crosses the sea floor from Taipei to a data hall and the answer comes back. */
export const cableScene = (() => {
  const sea = 'M118 92h166v56h-166z';
  const bed = 'M0 86h118c6 18 20 40 44 46c26 6 60 4 84 -2c22 -6 34 -26 40 -44h114v62h-400z';
  return (
    pa(sea, 'cg-sea') +
    pa(bed, 'cg-soil') +
    // Taipei 101
    pa(times(3, (i) => `M21.5 ${70 - i * 16}l-3 -8h19l-3 8z`), 'a') + pa(times(3, (i) => `M21.5 ${62 - i * 16}l-3 -8h19l-3 8z`), 'b') +
    pa('M17 86l3 -16h16l3 16z', 'a') + pa('M23 22h10v-6h-10zM27 16v-12h2v12z', 'd') +
    // desk, person, laptop, question
    r(66, 66, 44, 3, 'n', 1) + r(70, 69, 3, 17, 'n') + r(104, 69, 3, 17, 'n') + r(84, 64, 18, 2, 'm', 1) + pa('M100 64l5 -13h2l-5 13z', 'n') +
    person(60, 86, { top: 'a', arm: 'type', hair: 1 }) +
    bubble(66, 14, 38, 24, 'g') + `<path d="M80 21a5 4.500 0 1 1 6.500 4.500c-1.500 .6 -1.500 1.500 -1.500 2.500M85 32.500h0" class="sn"/>` +
    // cable ship
    pa('M176 84h50l-7 12h-36z', 'n') + r(186, 74, 16, 10, 'p', 1) + r(189, 77, 3, 3, 'a') + r(195, 77, 3, 3, 'a') + r(206, 66, 5, 18, 'd', 1) +
    pa('M120 92q7 -4 14 0t14 0t14 0t14 0M226 92q7 -4 14 0t14 0t14 0t14 0', 'sp') +
    // the hall
    wall(294, 26, 98, 60) + racks([302, 331, 360], 86, 24, 52, 6, (i) => (i === 1 ? 'a' : 'b')) +
    r(306, 12, 18, 9, 'm', 1) + r(334, 12, 18, 9, 'm', 1) + r(362, 12, 18, 9, 'm', 1) +
    tubes('M88 86c0 22 14 24 32 32c30 18 100 20 138 2c16 -8 40 -8 40 -32')
  );
})();

/** Step 3: power lines, a rented hall full of GPU racks, a customer. */
export const rentScene = (() => {
  const py = (x: number) => `<g transform="translate(${x} 76) scale(.86) translate(0 -120)">${pylon(0, 78)}</g>`;
  return (
    r(0, 75, 400, 10, 'n') + py(26) + py(104) + pa('M39 27q26 12 52 0M117 27q16 14 32 20', 'wire') +
    wall(146, 18, 146, 57) + racks([149, 173, 197, 221, 245, 269], 75, 20, 50, 6, (i) => (i % 2 ? 'a' : 'b')) +
    bubble(299, 2, 96, 29, 'g') + `<text x="347" y="23.5" text-anchor="middle" class="cg-tag">出租 GPU</text>` +
    person(326, 75, { top: 'a', arm: 'out' }) + person(372, 75, { top: 'd', skin: 2, hair: 2, arm: 'out', flip: true })
  );
})();

/** Step 4: a public building with its own racks behind the columns. */
export const stateScene =
  r(0, 71, 400, 10, 'n') +
  pa('M110 26l74 -22l74 22z', 'a') + r(106, 26, 156, 6, 'd', 1) + r(116, 32, 136, 39, 'c') +
  racks([130, 160, 190, 220], 71, 18, 34, 4, () => 'a') +
  times(5, (i) => r(118 + i * 30.5, 32, 8, 39, 'p')) + r(104, 67, 160, 4, 'p') +
  r(40, 14, 2.4, 57, 'm') + pa('M42 15c10 -5 16 5 28 0v18c-12 5 -18 -5 -28 0z', 'a') +
  person(76, 71, { top: 'a', arm: 'up' }) + person(290, 71, { top: 'd', skin: 2, hair: 1 }) + plant(314, 71) +
  `<g transform="translate(350 40)">${pa('M0 -26c8 6 16 8 24 8c0 24 -8 38 -24 46c-16 -8 -24 -22 -24 -46c8 0 16 -2 24 -8z', 'd')}${pa('M0 -19c6 4 12 6 18 6.500c-.5 17 -7 28 -18 34z', 'a')}${pa('M-9 2l7 7l13 -14', 'cg-tick')}</g>`;

/** Step 5: one large reactor equals ten cells. */
export const reactorScene =
  `<g transform="translate(0 8)">${steam(52, 14)}${tower(66, 1.12)}</g>` +
  r(112, 92, 56, 36, 'b', 2) + pa('M112 92a28 28 0 0 1 56 0z', 'p') + r(112, 98, 56, 5, 'a') + r(170, 108, 26, 20, 'c', 1) + times(3, (i) => r(174 + i * 7, 114, 4, 5, 'g')) +
  r(0, 127, 400, 8, 'n') + r(222, 74, 22, 5, 'cg-eq', 1) + r(222, 86, 22, 5, 'cg-eq', 1) +
  r(262, 42, 124, 74, 'cg-pad', 6) + times(10, (i) => r(271 + (i % 5) * 22, 51 + Math.floor(i / 5) * 30, 18, 25, 'cg-hall', 1) + pa(`M${280 + (i % 5) * 22} ${63.5 + Math.floor(i / 5) * 30}h0`, 'cg-lamp'));

/** Step 6: a lit hall, one under a crane, one that only exists as a plan. */
export const buildScene = (() => {
  const hall = (x: number, lit: boolean) =>
    wall(x, 50, 104, 62) + times(8, (i) => r(x + 8 + (i % 4) * 23, 58 + Math.floor(i / 4) * 25, 18, 18, lit ? 'g' : 'c', 1)) + r(x + 14, 38, 20, 8, 'm', 1) + r(x + 44, 38, 20, 8, 'm', 1) + r(x + 74, 38, 20, 8, 'm', 1);
  return (
    r(0, 111, 400, 9, 'n') + hall(12, true) +
    // half-built hall with a tower crane
    r(150, 82, 104, 29, 'p') + times(4, (i) => r(158 + i * 23, 88, 18, 18, i < 2 ? 'b' : 'c', 1)) +
    pa('M150 82v-26M184 82v-26M219 82v-26M254 82v-26M150 58h104M150 70h104', 'cg-steel') +
    pa('M240 111v-103M247 111v-103M240 100l7 -10l-7 -10l7 -10l-7 -10l7 -10l-7 -10l7 -10l-7 -10M168 12h96M168 12l72 -10l24 10', 'cg-crane') + pa('M184 12v26', 'sn') + r(176, 38, 16, 9, 'a', 1) + r(254, 13, 11, 10, 'd', 1) +
    person(270, 111, { top: 'g', skin: 2, hair: 2, arm: 'up' }) +
    // blueprint
    r(294, 50, 98, 60, 'cg-plan', 2) + times(8, (i) => r(302 + (i % 4) * 22, 58 + Math.floor(i / 4) * 25, 17, 18, 'cg-plan', 1))
  );
})();
