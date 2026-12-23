/**
 * AI 網路與光通訊 (plate network): geometry and drawings for the three variants.
 *
 * One colour code runs through the plate: a wire has the colour of the switch it ends at (six NVLink switch chips in the
 * rack, four leaf switches in the fabric). Yellow = the data being followed, red = congestion. In the cpo variant orange
 * is an electrical signal, blue is light and lilac is the unmodulated laser light.
 * Quantities of trays, chips and servers are illustrative (示意).
 */
import { ci, pa, r, times } from './draw';

export const n1 = (v: number) => Math.round(v * 10) / 10;
export const pct = (v: number, of: number) => `${n1((v / of) * 100)}%`;
/** Hue groups by class (nk0 … nk6, rules in network.astro): far shorter than a style attribute on every group. */
export const HUES = ['memory-storage', 'semi-equipment-materials', 'devtools-data-mlops', 'cloud-neocloud', 'servers-systems', 'eda-ip-design', 'ai-accelerators', 'networking-optics'] as const;
type Hue = (typeof HUES)[number];
const hue = (id: Hue, body: string) => `<g class="nk${HUES.indexOf(id)}">${body}</g>`;
/** Line in the current hue (class nw-l) or another line class; width in user units. */
const ln = (d: string, w: number, c = 'nw-l') => `<path d="${d}" class="${c}" stroke-width="${w}"/>`;

/** Many equal rectangles as one path per class (keeps the markup small). */
const cells = (w: number, h: number, list: readonly (readonly [x: number, y: number, c: string])[]) => {
  const by = new Map<string, string>();
  for (const [x, y, c] of list) by.set(c, `${by.get(c) ?? ''}M${n1(x)} ${n1(y)}h${w}v${h}h-${w}z`);
  return [...by].map(([c, d]) => pa(d, c)).join('');
};
const row = <T,>(k: number, f: (i: number) => T): T[] => Array.from({ length: k }, (_, i) => f(i));
const sym = (id: string, body: string) => `<symbol id="${id}" class="art" overflow="visible">${body}</symbol>`;
const use = (id: string, x: number, y: number) => `<use href="#${id}" x="${n1(x)}" y="${n1(y)}"/>`;

type Pt = readonly [number, number];
/** Orthogonal polyline with rounded corners. */
export function route(pts: readonly Pt[], rad = 6): string {
  let d = `M${n1(pts[0]![0])} ${n1(pts[0]![1])}`;
  for (let i = 1; i < pts.length; i++) {
    const [x, y] = pts[i]!;
    const next = pts[i + 1];
    if (!next) return `${d}L${n1(x)} ${n1(y)}`;
    const [px, py] = pts[i - 1]!;
    const a = Math.hypot(x - px, y - py);
    const b = Math.hypot(next[0] - x, next[1] - y);
    const q = Math.min(rad, a / 2, b / 2);
    d += `L${n1(x - ((x - px) / a) * q)} ${n1(y - ((y - py) / a) * q)}Q${n1(x)} ${n1(y)} ${n1(x + ((next[0] - x) / b) * q)} ${n1(y + ((next[1] - y) / b) * q)}`;
  }
  return d;
}

/* ═════════ scale-up: one rack, every GPU wired to every NVLink switch chip ═════════ */
export const LANES = HUES.slice(0, 6);
export const RACK = { w: 650, h: 456 };
const X0 = 20, X1 = 560, HALF = 238, CX = 290;
const ROWS: { kind: 'c' | 's'; y: number; h: number }[] = [];
for (let y = 30, i = 0; i < 7; i++) {
  const kind = i > 1 && i < 5 ? 's' : 'c';
  const h = kind === 'c' ? 62 : 44;
  ROWS.push({ kind, y, h });
  y += h + 4;
}
const GPU_AT = [10, 122];
const pin = (gx: number, i: number) => gx + 50 + (i - 2.5) * 7;
const rib = (i: number) => 44.5 + i * 2.8;
const lane = (i: number) => CX + (i - 2.5) * 8;
const compute = ROWS.filter((q) => q.kind === 'c');
const switches = ROWS.filter((q) => q.kind === 's');

/** GPU package, 100 × 36: die in the middle, two HBM stacks on each side. */
const gpu =
  r(0, 0, 100, 36, 'd', 3) + r(2.5, 2.5, 95, 31, 'c', 2) + r(23, 5, 54, 26, 'a', 1.5) +
  cells(8.2, 9.4, row(10, (i) => [26 + (i >> 1) * 9.8, 7.5 + (i % 2) * 11, ((i >> 1) + i) % 2 ? 'b' : 'd'] as const)) +
  hue('memory-storage', cells(13, 12.3, [[6, 5, 'a'], [6, 18.7, 'a'], [81, 5, 'a'], [81, 18.7, 'a']]) + pa(row(4, (i) => `M${i > 1 ? 83 : 8} ${n1(9 + (i % 2) * 13.7)}h9m-9 4h9`).join(''), 'sp'));

/** Left half of a compute tray: board and two GPUs; the ribbon cable is a separate symbol so it can be dimmed. */
const half = (u: string) => r(0, 0, HALF, 62, 'c', 3) + r(0, 58, HALF, 4, 'b', 2) + hue('ai-accelerators', GPU_AT.map((x) => `<use href="#${u}-gpu" x="${x}" y="4"/>`).join(''));
const ribbon =
  LANES.map((id, i) => hue(id, ln(`M${pin(GPU_AT[0]!, i)} 40V${n1(rib(i))}H232M${pin(GPU_AT[1]!, i)} 40V${n1(rib(i))}`, 2.1))).join('') + r(230, 41.5, 9, 20, 'm', 1.5);
/** Left half of a switch tray: one chip, its colour comes from the group around it. */
const chip =
  r(12, 8, 18, 28, 'd', 2) + cells(10, 4, row(3, (i) => [16, 12 + i * 8, 'g'] as const)) +
  ln(row(4, (i) => `M150 ${11.5 + i * 7}H232`).join(''), 3.4) + r(230, 6, 9, 32, 'm', 1.5) +
  r(44, 4, 110, 36, 'n', 3) + r(49, 8, 100, 28, 'a', 2) + r(52, 11, 14, 22, 'b', 1) + r(132, 11, 14, 22, 'b', 1);

export const rackSprites = (u: string) =>
  sym(`${u}-gpu`, gpu) + sym(`${u}-half`, half(u)) + sym(`${u}-rib`, ribbon) + sym(`${u}-chip`, chip) + sym(`${u}-cab`, cabinet()) +
  sym(`${u}-boards`, boards(u)) + sym(`${u}-ribs`, ribbons(u)) + sym(`${u}-chips`, chips(u)) +
  sym(`${u}-rack`, ['cab', 'boards', 'ribs', 'chips'].map((k) => `<use href="#${u}-${k}"/>`).join(''));

const mirror = (y: number) => `translate(${X1} ${y}) scale(-1 1)`;
const both = (href: string, y: number) => `<use href="${href}" x="${X0}" y="${y}"/><use href="${href}" transform="${mirror(y)}"/>`;
const cabinet = () => r(30, 442, 46, 10, 'n', 2) + r(504, 442, 46, 10, 'n', 2) + r(8, 20, 564, 424, 'n', 8) + r(16, 28, 548, 408, 'night', 4);
const boards = (u: string) => compute.map((q) => both(`#${u}-half`, q.y)).join('');
const ribbons = (u: string) =>
  r(261, 28, 58, 408, 'night') + LANES.map((id, i) => hue(id, ln(`M${lane(i)} 34V430`, 5))).join('') + ln(LANES.map((_, i) => `M${lane(i)} 34V430`).join(''), 1.6, 'nw-pp nw-slow') + compute.map((q) => both(`#${u}-rib`, q.y)).join('') +
  cells(52, 6, row(6, (i) => [264, ROWS[i]!.y + ROWS[i]!.h - 1, 'm'] as const));
const trays = () => switches.map((q) => r(X0, q.y, HALF, 44, 'c', 3) + r(X1 - HALF, q.y, HALF, 44, 'c', 3)).join('');
const chips = (u: string) =>
  trays() + switches.map((q, s) => hue(LANES[s * 2]!, `<use href="#${u}-chip" x="${X0}" y="${q.y}"/>`) + hue(LANES[s * 2 + 1]!, `<use href="#${u}-chip" transform="${mirror(q.y)}"/>`)).join('');
/** Centres of the switch chips, for the text on them. */
export const chipText = switches.flatMap((q) => [{ x: X0 + 99, y: q.y + 26.5 }, { x: X1 - 99, y: q.y + 26.5 }]);

/** Network cards on the right post and their fibres: up over the ceiling (wide) or down through the floor (narrow). */
export const nics = () => compute.map((q) => r(568, q.y + 14, 14, 34, 'm', 2) + cells(6, 5, row(4, (i) => [572, q.y + 17 + i * 7.4, 'nw-light'] as const))).join('');
export const nicFibre = (way: 'up' | 'down') =>
  compute
    .map((q, j) => {
      const x = 590 + 5 * (way === 'up' ? j : 3 - j);
      const y = q.y + 31;
      return ln(way === 'up' ? route([[582, y], [x, y], [x, 3.5 + 5 * (3 - j)], [RACK.w, 3.5 + 5 * (3 - j)]], 5) : route([[582, y], [x, y], [x, RACK.h]], 5), 2.6, 'nw-l');
    })
    .join('');

/** Step 全互連: one GPU's six wires, and one route GPU → switch chip → GPU. */
const HOP = 3; // the switch chip on the route
const goal = compute[3]!;
export const fan = () => {
  const y0 = compute[0]!.y;
  return LANES.map((id, i) => {
    const q = switches[i >> 1]!;
    const x = X0 + pin(GPU_AT[0]!, i);
    const y = q.y + 22 - (i === HOP ? 7 : 0);
    return hue(id, ln(route([[x, y0 + 40], [x, y0 + rib(i)], [lane(i), y0 + rib(i)], [lane(i), y], [i % 2 ? X1 - 154 : X0 + 154, y]], 3), i === HOP ? 5 : 3.2));
  }).join('');
};
export const hop = () => {
  const q = switches[HOP >> 1]!;
  const y0 = compute[0]!.y;
  const inX = X0 + pin(GPU_AT[0]!, HOP);
  const outX = X1 - pin(GPU_AT[0]!, HOP);
  const edge = X1 - 154;
  const go = route([[inX, y0 + 40], [inX, y0 + rib(HOP)], [lane(HOP), y0 + rib(HOP)], [lane(HOP), q.y + 15], [edge, q.y + 15]], 4);
  const on = route([[edge, q.y + 29], [lane(HOP), q.y + 29], [lane(HOP), goal.y + rib(HOP)], [outX, goal.y + rib(HOP)], [outX, goal.y + 40]], 4);
  const frame = (x: number, y: number) => `<rect x="${x - 3}" y="${y - 3}" width="106" height="42" rx="5" class="nw-pick"/>`;
  return ln(go + on, 8, 'nw-case') + ln(go + on, 4.4, 'nw-y') + frame(X0 + GPU_AT[0]!, y0 + 4) + frame(X1 - GPU_AT[0]! - 100, goal.y + 4);
};
/** Badge positions of the route, in percent of the rack drawing. */
export const hopMarks = [
  [X0 + 8, compute[0]!.y + 4],
  [X1 - 44, switches[HOP >> 1]!.y + 5],
  [X1 - 8, goal.y + 4],
].map(([x, y]) => `left:${pct(x!, RACK.w)};top:${pct(y!, RACK.h)}`);
export const rowMarks = [
  { top: ROWS[0]!.y, end: ROWS[1]!.y + 62, name: '運算托盤', note: '每盤 4 顆 GPU' },
  { top: ROWS[2]!.y, end: ROWS[4]!.y + 44, name: '交換托盤', note: '每盤 2 顆 NVLink 晶片' },
  { top: ROWS[5]!.y, end: ROWS[6]!.y + 62, name: '運算托盤', note: '每盤 4 顆 GPU' },
].map((m) => ({ ...m, style: `top:${pct(m.top, RACK.h)};height:${pct(m.end - m.top, RACK.h)}` }));

/** Data-centre switch, w × h, with its name plate; ports take the current hue. */
export const box = (x: number, y: number, w: number, h: number, name: string, plate: number, fs: number, light = 'a', pitch = 11) => {
  const cols = Math.floor((w - plate - 14) / pitch);
  const x0 = x + plate + 9 + (name ? 0 : (w - plate - 15 - cols * pitch) / 2);
  const [pw, ph] = [n1(pitch * 0.73), n1(pitch * 0.64)];
  return (
    r(x, y, w, h, 'n', 5) + (name ? r(x + 5, y + 5, plate, h - 10, 'b', 3) + txt(x + 5 + plate / 2, y + h / 2 + fs * 0.36, name, fs, 'nw-dark') : '') +
    cells(pw, ph, row(cols * 2, (n) => {
      const [i, k] = [n >> 1, n % 2];
      return [x0 + i * pitch, y + h / 2 + (k - 0.82) * pitch, (i * 3 + k * 5) % 7 === 2 ? 'g' : k ? 'c' : light] as const;
    }))
  );
};
const txt = (x: number, y: number, s: string, fs: number, c = 'nw-t') => `<text x="${n1(x)}" y="${n1(y)}" font-size="${fs}" class="${c}">${s}</text>`;
/** Label on a coloured tag, centred on (x, y); `room` = the largest font size a narrow stage may switch to. */
const tag = (x: number, y: number, s: string, fs: number, c = 'p', room = fs) => {
  const w = [...s].reduce((a, ch) => a + (ch.charCodeAt(0) < 256 ? 0.56 : 1), 0) * room + fs * 0.9;
  return r(n1(x - w / 2), n1(y - room * 0.8), n1(w), n1(room * 1.6), c, 4) + txt(x, y + fs * 0.36, s, fs, 'nw-dark');
};

/* ═════════ scale-out: leaf and spine switches above eight servers ═════════ */
export const RAILS = ['memory-storage', 'cloud-neocloud', 'servers-systems', 'devtools-data-mlops'] as const;
export interface FabricSpec {
  w: number; h: number;
  sw: { w: number; h: number; plate: number; fs: number; lw: number };
  spine: number; leaf: number; rail: number; gap: number; server: number;
  sv: { w: number; h: number; tile: number; tall: number; pad: number; fs: number; label: boolean };
  /** line widths: fibre, followed path, casing */
  line: [number, number, number];
}
export const WIDE: FabricSpec = {
  w: 880, h: 424, sw: { w: 150, h: 40, plate: 46, fs: 16, lw: 206 }, spine: 8, leaf: 170, rail: 236, gap: 19, server: 330,
  sv: { w: 102, h: 90, tile: 20, tall: 34, pad: 7, fs: 15.5, label: true }, line: [2.6, 6, 10],
};
export const NARROW: FabricSpec = {
  w: 440, h: 540, sw: { w: 98, h: 48, plate: 40, fs: 16.5, lw: 104 }, spine: 6, leaf: 236, rail: 322, gap: 25, server: 446,
  sv: { w: 51, h: 86, tile: 10, tall: 34, pad: 3.2, fs: 16, label: false }, line: [2.4, 5.5, 9.5],
};
export function fabric(u: string, f: FabricSpec) {
  const cx = (i: number) => (f.w * (i + 0.5)) / 4;
  const up = (l: number, s: number): [Pt, Pt] => [
    [cx(l) + ((s - 1.5) * f.sw.w) / 4.6, f.leaf + 1],
    [cx(s) + ((l - 1.5) * f.sw.w) / 5.4, f.spine + f.sw.h - 1],
  ];
  const link = (l: number, s: number) => {
    const [a, b] = up(l, s);
    return `M${n1(a[0])} ${a[1]}L${n1(b[0])} ${b[1]}`;
  };
  const pitch = f.w / 8;
  const step = f.sv.tile + (f.sv.w - 2 * f.sv.pad - 4 * f.sv.tile) / 3;
  const svX = (s: number) => pitch * (s + 0.5) - f.sv.w / 2;
  const gx = (s: number, g: number) => n1(svX(s) + f.sv.pad + step * g + f.sv.tile / 2);
  const ry = (g: number) => f.rail + f.gap * (g + 0.5);
  const top = f.server + 6; // GPU tiles
  const bottom = f.leaf + f.sw.h - 1;
  const [thin, path, casing] = f.line;
  const n = (k: number) => Array.from({ length: k }, (_, i) => i);

  // Boxes, server bodies and GPU rows are symbols; the colour comes from the group around each use.
  const [spineId, leafId, serverId, sameId, railId] = ['sp', 'lf', 'sv', 't1', 't4'].map((k) => `${u}-${f.sv.label ? 'w' : 's'}-${k}`) as [string, string, string, string, string];
  const base = f.sv.tall + 6;
  const tile = (gs: number[]) => cells(f.sv.tile, f.sv.tall, gs.map((g) => [f.sv.pad + step * g, 0, 'a'] as const)) + cells(n1(f.sv.tile * 0.72), f.sv.tall - 14, gs.map((g) => [f.sv.pad + step * g + f.sv.tile * 0.14, 7, 'b'] as const));
  const defs =
    sym(spineId, box(0, 0, f.sw.w, f.sw.h, ' ', f.sw.plate, 1, 'nw-light')) + sym(leafId, box(0, 0, f.sw.lw, f.sw.h, ' ', f.sw.plate, 1)) +
    sym(serverId, r(0, 0, f.sv.w, f.sv.h, 'n', 5) + cells(9, 4, row(f.sv.label ? 6 : 3, (i) => [f.sv.w * 0.14 + i * 13, base + (f.sv.label ? 30 : 32), i ? 'm' : 'g'] as const))) +
    sym(sameId, tile([0, 1, 2, 3])) + sym(railId, RAILS.map((id, g) => hue(id, tile([g]))).join(''));
  const name = (x: number, y: number, t: string) => txt(x + 5 + f.sw.plate / 2, y + f.sw.h / 2 + f.sw.fs * 0.36, t, f.sw.fs, 'nw-dark');
  const spines = n(4).map((s) => use(spineId, cx(s) - f.sw.w / 2, f.spine) + name(cx(s) - f.sw.w / 2, f.spine, `脊 ${s + 1}`)).join('');
  const leaves = RAILS.map((id, l) => hue(id, use(leafId, cx(l) - f.sw.lw / 2, f.leaf)) + name(cx(l) - f.sw.lw / 2, f.leaf, `葉 ${l + 1}`)).join('');
  // Step 葉脊架構 keeps leaf 1 and leaf 4 bright and thicker (class nw-eq): their eight uplinks are the four equal paths.
  const mesh = RAILS.map((id, l) => hue(id, `<path d="${n(4).map((k) => link(l, k)).join('')}" class="nw-l${l % 3 ? '' : ' nw-eq'}" stroke-width="${thin}" data-on="${l % 3 ? '' : 3}"/>`)).join('');
  const comb = RAILS.map((id, l) => hue(id, ln([2 * l, 2 * l + 1].flatMap((s) => n(4).map((g) => `M${gx(s, g)} ${top}V${bottom}`)).join(''), thin))).join('');
  const rails = RAILS.map((id, g) => hue(id, ln(n(8).map((s) => `M${gx(s, g)} ${top}V${n1(ry(g))}`).join(''), thin) + ln(`M${n1(cx(g))} ${n1(ry(g))}V${bottom}`, thin * 2.6))).join('') +
    RAILS.map((id, g) => hue(id, ln(`M6 ${n1(ry(g))}H${f.w - 6}`, thin * 3.2) + ln(`M10 ${n1(ry(g))}H${f.w - 10}`, thin * 0.7, 'nw-lit nw-pp'))).join('');
  const body = n(8).map((s) => use(serverId, svX(s), f.server) + txt(svX(s) + f.sv.w / 2, f.server + base + (f.sv.label ? 19 : 22), f.sv.label ? `伺服器 ${s + 1}` : `${s + 1}`, f.sv.fs)).join('');
  const tor = RAILS.map((id, l) => hue(id, use(sameId, svX(2 * l), top) + use(sameId, svX(2 * l + 1), top))).join('');
  const byRail = n(8).map((s) => use(railId, svX(s), top) + (f.sv.label ? `<text x="${n(4).map((g) => gx(s, g)).join(' ')}" y="${top + f.sv.tall / 2 + 5.4}" font-size="15.5" class="nw-dark">1234</text>` : '')).join('');

  /** Followed path with a dark casing, so yellow also reads on a light ground. */
  const cased = (d: string, c = 'nw-y', w = path) => ln(d, n1(w * (casing / path)), 'nw-case') + ln(d, w, c);
  // step 葉脊架構: server 2 → leaf 1 → spine 2 → leaf 4 → server 7; every spine is an equal path
  const three = cased(`M${gx(1, 2)} ${top}V${bottom}${link(0, 1)}${link(3, 1)}M${gx(6, 1)} ${top}V${bottom}`);
  const pick = (s: number, g: number) => `<rect x="${n1(gx(s, g) - f.sv.tile / 2 - 2)}" y="${top - 2}" width="${f.sv.tile + 4}" height="${f.sv.tall + 4}" rx="3.5" class="nw-pick"/>`;

  // step 壅塞熱點: two flows start on rail 1 and hash onto leaf 1 → spine 2
  const o = path * 0.55;
  const flowIn = [[1, -1], [3, 1]].map(([s, k]) => route([[gx(s!, 0), top], [gx(s!, 0), ry(0) + k! * o], [cx(0) + k! * o, ry(0) + k! * o], [cx(0) + k! * o, bottom]], 5)).join('');
  const out = (l: number, s: number) => `${link(l, 1)}${route([[cx(l), bottom], [cx(l), ry(l)], [gx(s, l), ry(l)], [gx(s, l), top]], 5)}`;
  const mid = (l: number, k: number, t: number): Pt => up(l, k)[0].map((v, i) => v + (up(l, k)[1][i]! - v) * t) as unknown as Pt;
  // the queue: square packets, alternately yellow and white
  const q = n1(path * 2.1);
  const pack = (c: string, shift: number) => `<path d="${link(0, 1)}" class="${c} nw-q" stroke-width="${q}" stroke-dasharray="${q} ${n1(q * 1.7)}" stroke-dashoffset="${n1(-q * shift)}"/>`;
  const queue = pack('nw-y', 0.4) + pack('nw-pp', 1.75);
  const jam = cased(flowIn) + ln(out(2, 5) + out(3, 7), 1.6, 'sn') + ln(out(2, 5) + out(3, 7), n1(path * 0.72), 'nw-y nw-slow') + ln(link(0, 1), path * 4.6, 'nw-hot nw-halo') + ln(link(0, 1), path * 3, 'nw-hot') + queue;
  const free = link(0, 3) + link(3, 3);
  const detour = cased(free, 'nw-ok', path * 0.85) + ln(free, 1.4, 'nw-pp nw-lit');
  const hot = mid(0, 1, 0.5);
  const idle = mid(0, 3, f.sv.label ? 0.3 : 0.6);
  const tags = f.sv.label
    ? tag(hot[0] - 84, hot[1] - 22, '壅塞熱點', 16, 'nw-hotfill', 18.5) + tag(idle[0], idle[1], '改走空閒路徑', 16, 'nw-okfill', 18.5)
    : tag(hot[0] - 52, hot[1] - 34, '壅塞熱點', 16, 'nw-hotfill') + tag(idle[0], idle[1], '改走空閒路徑', 16, 'nw-okfill');
  const badge = (x: number, y: number, k: number) => ci(n1(x), n1(y), 13.5, 'g') + txt(x, y + 5.8, String(k), 16, 'nw-dark');
  const badges = badge(cx(0) - f.sw.lw / 2 + 14, f.leaf - 5, 1) + badge(cx(1) - f.sw.w / 2 - 2, f.spine + f.sw.h / 2, 2) + badge(cx(3) - f.sw.lw / 2 + 14, f.leaf - 5, 3);

  return {
    mesh, spines, leaves, comb, rails, body, three, jam, detour, tags, badges,
    tor, byRail, defs,
    picks: pick(1, 2) + pick(6, 1),
    ends: pick(1, 0) + pick(3, 0) + pick(5, 2) + pick(7, 3),
    railTop: RAILS.map((_, g) => pct(ry(g), f.h)),
  };
}

/** Small pictures of the three tiers (120 × 58). */
export const tierIcon = [
  box(0, 9, 120, 40, '脊', 30, 19, 'nw-light'),
  hue(RAILS[0], box(0, 9, 120, 40, '葉', 30, 19)),
  r(8, 2, 104, 54, 'n', 5) + RAILS.map((id, g) => hue(id, r(15 + g * 23.4, 8, 20, 32, 'a', 2) + r(18 + g * 23.4, 14, 14, 20, 'b', 1))).join('') + cells(9, 4, row(6, (i) => [18 + i * 14, 46, i ? 'm' : 'g'] as const)),
];

/** Ring all-reduce on rail 1: eight GPUs on a loop. */
export const ring = () =>
  hue(RAILS[0], `<rect x="12" y="14" width="376" height="52" rx="26" class="nw-l" stroke-width="9"/><rect x="12" y="14" width="376" height="52" rx="26" class="nw-lit nw-pp" stroke-width="2"/>` +
    cells(44, 28, row(8, (i) => [52 + (i % 4) * 84, (i >> 2) * 52, 'n'] as const)) + cells(38, 22, row(8, (i) => [55 + (i % 4) * 84, 3 + (i >> 2) * 52, 'b'] as const)) +
    row(8, (i) => txt(74 + (i % 4) * 84, 19.5 + (i >> 2) * 52, `${i > 3 ? 12 - i : i + 1}`, 15.5, 'nw-dark')).join('') +
    pa(row(3, (i) => `M${113 + i * 84} 7l8 7l-8 7M${119 + i * 84} 59l-8 7l8 7`).join(''), 'nw-chev'));

/** Four parallel uplinks seen from above: everything in one lane, or spread out. */
export const lanes = (spread: boolean) =>
  cells(300, 16, row(4, (i) => [0, 2 + i * 20, 'night'] as const)) +
  (spread
    ? cells(13, 10, row(16, (i) => [14 + (((i >> 2) * 72 + (i % 4) * 26) % 280), 5 + (i % 4) * 20, i % 2 ? 'p' : 'g'] as const))
    : r(0, 22, 300, 16, 'nw-hotfill') + cells(13, 10, row(16, (i) => [8 + i * 18.2, 25, i % 2 ? 'p' : 'g'] as const)));

/** Data-centre room next door: ceiling tray, Scale-out switch, another rack of the same kind. */
export const outside = (u: string, person: string) => {
  const fib = times(4, (j) => ln(route([[0, 3.5 + 5 * (3 - j)], [72 + j * 18, 3.5 + 5 * (3 - j)], [72 + j * 18, 92]], 6), 2.6, 'nw-l'));
  const on = times(4, (j) => ln(route([[214, 104 + j * 9], [294 - j * 9, 104 + j * 9], [294 - j * 9, 262]], 8), 2.6, 'nw-l'));
  return (
    r(0, 24, 240, 6, 'm', 1) + cells(4, 58, row(4, (i) => [14 + i * 62, -30, 'm'] as const)) + pa('M34 30v64M196 30v64', 'sm') + `<g class="nw-fibre">${fib}${on}</g>` +
    hue('networking-optics', box(14, 88, 204, 62, '', -4, 0, 'nw-light', 15)) + `<use href="#${u}-rack" transform="translate(58 250) scale(.446)"/>` + `<g transform="translate(36 452) scale(3.4)">${person}</g>`
  );
};
export const outsideLow = (u: string, person: string) => {
  const x = (j: number) => 590 + 5 * (3 - j);
  const fib = times(4, (j) => ln(`M${n1((x(j) / RACK.w) * 440)} 0V46`, 2.6, 'nw-l'));
  const on = times(4, (j) => ln(route([[300, 52 + j * 7], [214 + j * 8, 52 + j * 7], [214 + j * 8, 70]], 6), 2.6, 'nw-l'));
  return `<g class="nw-fibre">${fib}${on}</g>` + hue('networking-optics', box(292, 40, 140, 46, '', -4, 0, 'nw-light')) + `<use href="#${u}-rack" transform="translate(10 60) scale(.46)"/><g transform="translate(330 268) scale(3)">${person}</g>`;
};

/** GPU, switch chip and wires as small legend pictures. */
export const icon = {
  tray: (u: string) => hue('servers-systems', r(0, 4, 120, 50, 'c', 3) + r(0, 50, 120, 4, 'b', 2)) + hue('ai-accelerators', `<use href="#${u}-gpu" x="10" y="10"/>`),
  chip: () => r(0, 4, 120, 50, 'c', 3) + r(10, 10, 48, 38, 'n', 3) + r(62, 10, 48, 38, 'n', 3) + hue(HUES[0], r(14, 14, 40, 30, 'a', 2) + r(24, 22, 20, 14, 'b', 1)) + hue(HUES[4], r(66, 14, 40, 30, 'a', 2) + r(76, 22, 20, 14, 'b', 1)),
  cable: () => r(0, 4, 120, 50, 'night', 3) + LANES.map((id, i) => hue(id, ln(`M4 ${11.5 + i * 7}H116`, 5))).join('') + r(14, 6, 9, 46, 'm', 2) + r(97, 6, 9, 46, 'm', 2),
  fibre: () => r(0, 14, 34, 30, 'm', 3) + cells(4.4, 8, row(4, (i) => [6 + i * 6.4, 25, 'nw-light'] as const)) + `<g class="nw-fibre">${times(4, (i) => ln(`M34 ${22 + i * 4.6}C70 ${22 + i * 4.6} 76 ${10 + i * 12} 120 ${10 + i * 12}`, 2.6))}</g>`,
};

/* ═════════ cpo: where the signal turns into light ═════════ */
export const BAY = { w: 440, h: 128, exit: 83 };
/** Side section of a switch box: fan, board, switch chip with heat sink, front panel. Shared by the three bays. */
export const bayDefs = (u: string) =>
  sym(
    `${u}-bay`,
    r(0, 6, 424, 116, 'n', 5) + r(7, 13, 404, 102, 'night', 3) + r(411, 6, 13, 116, 'd', 3) + ci(43, 62, 30, 'c') +
      `<g class="spin" style="transform-origin:43px 62px">${times(5, (i) => `<path d="M43 62c7 -5 10 -16 5 -25c-9 3 -12 14 -5 25z" class="a" transform="rotate(${i * 72} 43 62)"/>`)}</g>` + ci(43, 62, 5, 'n') +
      r(84, 100, 322, 7, 'leaf', 1) + cells(6, 8, row(5, (i) => [96 + i * 72, 107, 'm'] as const)) + r(100, 90, 150, 10, 'd', 1.5) + r(118, 73, 114, 17, 'a', 1.5) +
      cells(14, 9, row(6, (i) => [123 + i * 18, 77, i % 2 ? 'b' : 'd'] as const)) + r(114, 66, 122, 7, 'm', 1) + cells(4.4, 35, row(13, (i) => [115 + i * 9, 32, 'm'] as const)),
  ) + sym(`${u}-far`, far());
export const bay = (u: string, kind: 'dac' | 'pluggable' | 'cpo') => {
  const elec = (d: string, w = 6) => ln(d, w, 'nw-elec') + ln(d, n1(w * 0.26), 'nw-pp nw-lit');
  const light = (d: string, w = 5) => ln(d, w, 'nw-opt') + ln(d, w * 0.3, 'nw-pp nw-lit');
  const base = `<use href="#${u}-bay"/>` + (kind === 'cpo' ? r(240, 90, 36, 10, 'd', 1.5) : '');
  const say = (x: number, y: number, t: string) => `<text x="${x}" y="${y}" class="nw-sm">${t}</text>`;
  if (kind === 'dac') return base + say(243, 60, '交換晶片') + elec('M250 97H318Q330 97 330 90T342 83H440', 7) + r(346, 68, 65, 31, 'm', 3) + r(388, 72, 44, 23, 'nw-elecfill', 3) + r(352, 73, 30, 21, 'n', 2) + cells(3.4, 13, row(4, (i) => [356 + i * 6, 77, 'g'] as const)) + r(424, 74, 14, 19, 'n', 2);
  if (kind === 'pluggable')
    return (
      base + elec('M250 97H296Q304 97 304 90T312 83H330', 7) + r(314, 60, 116, 45, 'm', 4) + r(319, 65, 102, 35, 'p', 2) +
      hue('memory-storage', r(325, 70, 42, 26, 'd', 2) + `<g class="nw-mid"><text x="346" y="88" class="nw-sm">DSP</text></g>`) + cells(5, 3.5, row(8, (i) => [328 + (i >> 1) * 10, i % 2 ? 96 : 66.5, 'm'] as const)) + elec('M368 83H379', 5) +
      r(380, 72, 24, 22, 'n', 2) + pa('M386 76l12 7l-12 7z', 'g') + light('M404 83H440') + r(422, 72, 14, 22, 'n', 2)
    );
  return (
    base + ln('M352 45H284Q258 45 258 62V72', 3.4, 'beam') + r(244, 72, 28, 18, 'nw-optfill', 2) + r(249, 77, 18, 8, 'p', 1) + elec('M232 83H244', 7) + light('M272 83H440') +
    `<g data-hotspot="laser-source">${r(350, 32, 82, 27, 'm', 3) + r(355, 36, 56, 19, 'p', 2) + pa('M397 39l-14 6.5l14 6.5z', 'g') + r(424, 36, 14, 19, 'n', 2)}</g>` + r(404, 74, 28, 18, 'n', 2) + `<g class="nw-end">${say(343, 38, '外部雷射')}</g>` + say(281, 72, '光引擎')
  );
};
/** What the wire ends at: the rack next door, or a hall at the other end of the site. */
export const near = () => {
  const cable = 'M0 83C20 83 24 112 52 112S84 60 104 60';
  const units = (x: number) => r(x, 12, 40, 110, 'n', 3) + cells(32, 10, row(8, (k) => [x + 4, 17 + k * 12.6, k === 3 ? 'a' : 'b'] as const)) + cells(7, 2, row(8, (k) => [x + 7, 21 + k * 12.6, 'g'] as const));
  return ln(cable, 7, 'nw-elec') + ln(cable, 1.8, 'nw-pp nw-lit') + units(104) + units(150);
};
const far = () =>
  r(8, 40, 126, 82, 'p', 2) + r(4, 34, 134, 8, 'd', 1) + cells(26, 12, [[20, 22, 'm'], [54, 22, 'm']]) + pa('M100 34v-18', 'sm') + ci(100, 13, 3, 'g') + cells(30, 60, row(3, (i) => [18 + i * 38, 52, 'n'] as const)) +
  cells(24, 8, row(15, (n) => [21 + (n % 3) * 38, 56 + Math.floor(n / 3) * 11, n > 5 && n < 9 ? 'a' : 'b'] as const)) + cells(6, 2, row(15, (n) => [23 + (n % 3) * 38, 59 + Math.floor(n / 3) * 11, 'g'] as const)) +
  r(8, 116, 126, 6, 'c') + ln('M0 83H20', 5, 'nw-opt');

/** CPO package from above: eight optical engines round the switch chip, laser source and fibre ports on the panel. */
export const PKG = { w: 470, h: 290 };
export const pack = () => {
  const cx = 165, cy = 145, off = 33;
  const S = [-1, 1];
  const at = S.flatMap((k) => S.map((m) => [k * off, m * 89] as const));
  const engines = (d: number, c: string) =>
    cells(48 - d, 30 - d, at.map(([x, y]) => [cx + x - 24 + d / 2, cy + y - 15 + d / 2, c] as const)) + cells(30 - d, 48 - d, at.map(([x, y]) => [cx + y - 15 + d / 2, cy + x - 24 + d / 2, c] as const));
  const traces = S.flatMap((k) => [-14, 0, 14].map((d) => `M${cx + k * off + d} ${cy - 74}v20M${cx + k * off + d} ${cy + 54}v20M${cx - 74} ${cy + k * off + d}h20M${cx + 54} ${cy + k * off + d}h20`)).join('');
  // Eight fibres run to eight panel ports without crossing: top pair and left-top over the package, the rest mirrored below.
  const half = (m: 1 | -1) => {
    const y = (v: number) => (m > 0 ? v : 2 * cy - v);
    return [
      route([[cx - 104, y(cy - off)], [36, y(cy - off)], [36, y(8)], [418, y(8)]], 12),
      route([[cx - off, y(cy - 104)], [cx - off, y(20)], [418, y(20)]], 10),
      route([[cx + off, y(cy - 104)], [cx + off, y(32)], [418, y(32)]], 8),
      route([[cx + 104, y(cy - off)], [340, y(cy - off)], [340, y(44)], [418, y(44)]], 10),
    ];
  };
  const fibres = [...half(1), ...half(-1)];
  return (
    ln(fibres.join(''), 4.4, 'nw-opt') + ln(fibres.join(''), 1.3, 'nw-pp nw-lit') +
    r(cx - 116, cy - 116, 232, 232, 'leaf', 8) + r(cx - 110, cy - 110, 220, 220, 'd', 5) +
    `<rect x="${cx - 89}" y="${cy - 89}" width="178" height="178" rx="16" class="beam"/>` + ln(`M424 ${cy}H${cx + 89}`, 4, 'beam') + ln(traces, 5, 'nw-elec') + engines(0, 'nw-optfill') + engines(12, 'p') +
    r(cx - 56, cy - 56, 112, 112, 'n', 4) + r(cx - 51, cy - 51, 102, 102, 'a', 3) + cells(21, 21, row(16, (i) => [cx - 46 + (i % 4) * 23.6, cy - 46 + (i >> 2) * 23.6, ((i % 4) + (i >> 2)) % 2 ? 'b' : 'd'] as const)) +
    tag(cx, cy, '交換晶片', 18) + r(418, 0, 16, 290, 'd', 3) + cells(34, 9, row(8, (i) => [414, i % 2 ? 278 - (i >> 1) * 12 : 3 + (i >> 1) * 12, 'n'] as const)) +
    r(372, cy - 26, 76, 52, 'm', 4) + r(378, cy - 20, 52, 40, 'p', 2) + pa(`M412 ${cy - 11}l-22 11l22 11z`, 'g') + r(448, cy - 15, 16, 30, 'n', 3)
  );
};

/** The four stations inside a pluggable transceiver (200 × 64 each, x from −50). */
export const parts = [
  { name: 'DSP', note: '整理電訊號，也很耗電', svg: hue('memory-storage', cells(6, 52, row(5, (i) => [24 + i * 11.4, 6, 'm'] as const)) + r(18, 12, 64, 40, 'd', 4) + r(24, 18, 52, 28, 'a', 2) + pa('M30 36q5 -14 10 0t10 0', 'nw-wave') + pa('M56 38v-12h7v12h7', 'nw-wave')) + ln('M-50 32H18M82 32H150', 6, 'nw-elec') },
  { name: '雷射與調變器', note: '把電訊號轉成光', svg: r(20, 10, 58, 44, 'n', 4) + pa('M32 18l28 14l-28 14z', 'g') + r(62, 18, 5, 28, 'p', 1) + ln('M-50 32H20', 6, 'nw-elec') + ln('M78 32H150', 5, 'nw-opt') },
  { name: '光纖', note: '傳數百公尺以上', svg: ln('M-50 32H28M72 32H150', 5, 'nw-opt') + `<circle cx="50" cy="32" r="24" class="nw-opt" stroke-width="5"/><circle cx="50" cy="32" r="16" class="nw-opt" stroke-width="3.500"/>` + ln('M26 32A24 24 0 0 1 50 8', 1.4, 'nw-pp nw-lit') },
  { name: '光偵測器', note: '在對面轉回電訊號', svg: r(22, 10, 56, 44, 'n', 4) + pa('M36 16a16 16 0 0 1 0 32z', 'nw-optfill') + r(58, 18, 12, 28, 'm', 2) + ln('M-50 32H34', 5, 'nw-opt') + ln('M78 32H150', 6, 'nw-elec') },
];
