// Geometry and drawings of the chip-floorplan plate: one illustrative AI accelerator die seen from above, one SM,
// a handful of standard cells, and the same patch of logic as cells, clock tree, wires and masks. Every function
// returns an SVG string for a <svg class="art">; shared shapes are symbols (defs) so each step only places them.
import { pa, person, plant, r } from './draw';

const n1 = (x: number) => Math.round(x * 10) / 10;
const use = (id: string, x = 0, y = 0, extra = '') => `<use href="#cf-${id}"${x ? ` x="${n1(x)}"` : ''}${y ? ` y="${n1(y)}"` : ''}${extra ? ' ' + extra : ''}/>`;
const hue = (id: string) => `style="--k:var(--hue-${id})"`;
const g = (h: string, body: string) => `<g ${hue(h)}>${body}</g>`;
/** Many rectangles as one path. */
const box = (x: number, y: number, w: number, h: number) => `M${n1(x)} ${n1(y)}h${n1(w)}v${n1(h)}h-${n1(w)}z`;
const range = (n: number) => Array.from({ length: n }, (_, i) => i);
const seeded = (seed: number) => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

export const HUE = {
  compute: 'ai-accelerators',
  l2: 'servers-systems',
  hbm: 'memory-storage',
  serdes: 'cloud-neocloud',
  pcie: 'semi-equipment-materials',
  cpu: 'devtools-data-mlops',
  clock: 'datacenter-infra',
  tool: 'eda-ip-design',
  ff: 'cloud-neocloud',
  buf: 'energy-power',
  m2: 'memory-storage',
  m3: 'datacenter-infra',
} as const;

/* ───────── the die, 760 × 500 ───────── */
export const DIE = { w: 760, h: 500, edge: 62 };
const PHY_X = [14, 262, 510];
const CL_X = [84, 206, 448, 570];
const CL_Y = [90, 174, 258, 342];
const ST_X = [73, 198, 323, 437, 562, 687];
const ST_Y = [80, 166, 250, 334, 420];
const IO = [14, 698];

/** Octagonal inductor coil, the visible signature of a high-speed analog block. */
const coil = (x: number, y: number, rad: number) =>
  'M' + range(15).map((i) => { const a = ((i * 45 + 22.5) * Math.PI) / 180, q = rad * (1 - i * 0.045); return `${n1(x + q * Math.cos(a))} ${n1(y + q * Math.sin(a))}`; }).join('L');

const sm = r(0, 0, 32.6, 32, 'd', 2) +
  pa(range(4).map((q) => box(2.4 + (q % 2) * 14.6, 2.4 + (q >> 1) * 11.6, 8.6, 10)).join(''), 'a') +
  pa(range(4).map((q) => box(12 + (q % 2) * 14.6, 6.2 + (q >> 1) * 11.6, 3.4, 6.2)).join(''), 'c') +
  pa(range(4).map((q) => box(12 + (q % 2) * 14.6, 2.4 + (q >> 1) * 11.6, 3.4, 2.6)).join(''), 'g') +
  `<path d="${box(2.4, 25.8, 27.8, 4)}" class="a" ${hue(HUE.l2)}/>`;

const macro = r(0, 0, 44, 20, 'd', 1.5) + pa(range(8).map((i) => box(i % 2 ? 23.4 : 2, 2.2 + (i >> 1) * 4.1, 18.6, 3.1)).join(''), 'a') + r(21.3, 2, 1.4, 16, 'c');
const serdes = r(0, 0, 48, 53, 'd', 2.5) + pa(coil(13, 14, 9.4) + coil(13, 39, 9.4), 'sp') +
  pa(range(6).map((i) => box(27, 5.4 + i * 7.4, 17, 4.6)).join(''), 'a') + pa(range(3).map((i) => box(38, 5.4 + i * 14.8, 6, 4.6)).join(''), 'c');
const phy = r(0, 0, 236, 36, 'd', 2.5) + pa(range(15).map((i) => box(5 + i * 15.3, 15, 11.6, 17)).join(''), 'a') +
  pa(range(30).map((i) => box(6 + (i % 15) * 15.3 + (i > 14 ? 5.6 : 0), 4.5, 3.8, 6.6)).join(''), 'c');
const ctl = r(0, 0, 236, 16, 'b', 2) + pa(range(9).map((i) => box(5 + i * 25.3, 4, 20, 8)).join(''), 'a');
const pcie = r(0, 0, 48, 74, 'd', 2.5) + r(4, 4, 18, 66, 'a', 1) + pa(range(5).map((i) => box(7, 9 + i * 12.2, 12, 6)).join(''), 'd') + pa(range(4).map((i) => box(26, 4 + i * 17, 18, 15)).join(''), 'b') + pa(range(4).map((i) => box(37, 7 + i * 17, 4.5, 9)).join(''), 'p');
const cpu = r(0, 0, 48, 56, 'd', 2.5) + pa(range(4).map((i) => box(4 + (i % 2) * 21, 4 + (i >> 1) * 18, 19, 16)).join(''), 'a') + pa(range(4).map((i) => box(8 + (i % 2) * 21, 8 + (i >> 1) * 18, 11, 8)).join(''), 'c') + pa(range(6).map((i) => box(4 + i * 6.8, 41, 6, 11)).join(''), 'b');
const clock = r(0, 0, 48, 30, 'd', 2.5) + pa(coil(14, 15, 10.5), 'sp') + pa('M28 20v-9h4v9h4v-9h4v9h4', 'sg');

const mesh = [...ST_X.map((x) => `M${x} 80V420`), ...[80, 250, 420].map((y) => `M73 ${y}H687`), ...[166, 334].map((y) => `M73 ${y}H323M437 ${y}H687`)].join('');
const xbar = r(334, 236, 92, 28, 'n', 2) + pa([0, 1, 2, 3].map((i) => `M337 ${241 + i * 6}L423 ${241 + ((i * 3 + 1) % 4) * 6}M337 ${241 + i * 6}L423 ${241 + ((i + 2) % 4) * 6}`).join(''), 'sg');

const PLATE = r(0, 0, 760, 500, 'm', 7) + r(3.5, 3.5, 753, 493, 'night', 4);
const cluster = range(6).map((i) => use('sm', (i % 3) * 36.7, i > 2 ? 36 : 0)).join('');
const die = PLATE +
  `<g class="cf-noc"><path d="${mesh}" class="sg cf-lane"/><path d="${mesh}" class="flow cf-fl"/><path d="${ST_X.flatMap((x) => ST_Y.map((y) => box(x - 4, y - 4, 8, 8))).join('')}" class="g"/>${xbar}</g>` +
  `<g class="cf-compute">${CL_X.flatMap((x) => CL_Y.map((y) => use('cl', x, y))).join('')}</g>` +
  `<g class="cf-l2">${range(24).map((i) => use('mc', 334 + (i % 2) * 48, (i < 12 ? 90 : 270) + ((i % 12) >> 1) * 23.4)).join('')}</g>` +
  `<g class="cf-hbm">${PHY_X.map((x) => use('phy', x, 14) + use('ctl', x, 54) + `<g transform="matrix(1 0 0 -1 0 500)">${use('phy', x, 14) + use('ctl', x, 54)}</g>`).join('')}</g>` +
  `<g class="cf-serdes">${range(6).map((i) => use('sd', IO[0]!, 80 + i * 57)).join('')}<g transform="matrix(-1 0 0 1 760 0)">${range(3).map((i) => use('sd', 14, 80 + i * 57)).join('')}</g></g>` +
  `<g class="cf-pcie" transform="translate(698 251)">${g(HUE.pcie, pcie)}</g><g class="cf-cpu" transform="translate(698 329)">${g(HUE.cpu, cpu)}</g>` +
  `<g class="cf-clock"><g transform="translate(698 389)">${g(HUE.clock, clock)}</g>${g(HUE.clock, pa([198, 562].flatMap((x) => [166, 334].map((y) => `M${x + 8} ${y - 7}l6 7l-6 7l-6 -7z`)).join(''), 'b'))}</g>`;

/** HBM stacks on both long edges (cropped by the frame) and the interposer traces that reach the PHYs. */
const stack = r(0, 0, 236, 90, 'a', 4) + pa(range(12).map((i) => box(7 + (i % 6) * 37.5, i < 6 ? 6 : 58, 34, 26)).join(''), 'b') + r(7, 37, 222, 16, 'd', 2) + pa(range(26).map((i) => box(12 + i * 8.2, 40 + (i % 2) * 6, 4, 4)).join(''), 'c');
export const stacks = () => {
  const wires = PHY_X.map((x) => range(15).map((i) => `M${n1(x + 11 + i * 15.3)} -18V0M${n1(x + 11 + i * 15.3)} 500v18`).join('')).join('');
  return `<path d="${wires}" class="flow cf-tr"/><g class="cf-stack" ${hue(HUE.hbm)}>${PHY_X.map((x) => use('stack', x, -106) + use('stack', x, 516)).join('')}</g>`;
};

/** The HBM footprints while the die is still a plan. */
export const ghosts = () => PHY_X.map((x) => r(x, -106, 236, 90, 'cf-ghost', 4) + r(x, 516, 236, 90, 'cf-ghost', 4)).join('');

/* ───────── step 1: the same plan as a parts list, seen from above ───────── */
/** A licensed block is a parcel (tape and label), an in-house block a drawing with a pencil on it. */
const parcel = (x: number, y: number, w: number, h: number) => {
  const wide = w > h, t = Math.min(w, h) * 0.24;
  return r(x, y, w, h, 'a', 4) + (wide ? r(x, n1(y + h / 2 - t / 2), w, n1(t), 'c') : r(n1(x + w / 2 - t / 2), y, n1(t), h, 'c')) + pa(`M${x + 1} ${y + h - 2}h${w - 2}`, 'cf-edge');
};
const pencil = (x: number, y: number, rot: number) =>
  `<g transform="translate(${x} ${y}) rotate(${rot})">${r(0, -9, 128, 18, 'g', 2)}${r(0, -3, 128, 6, 'p')}${r(-16, -9, 17, 18, 'm', 3)}${pa('M128 -9l26 9l-26 9z', 'k1')}${pa('M146 -2.8l8 2.8l-8 2.8z', 'n')}</g>`;
const ruler = (x: number, y: number, rot: number) =>
  `<g transform="translate(${x} ${y}) rotate(${rot})">${r(0, 0, 176, 30, 'p', 3)}${pa(range(16).map((i) => `M${10 + i * 10.4} 0v${i % 4 ? 8 : 14}`).join(''), 'sn cf-tick')}</g>`;
export const plan = () =>
  r(0, 0, 760, 500, 'm', 7) + r(3.5, 3.5, 753, 493, 'p', 4) + r(3.5, 3.5, 753, 493, 'cf-grid', 4) +
  `<path d="${mesh}" class="cf-street"/><path d="${mesh}" class="cf-street cf-street--b"/>` +
  g(HUE.compute, CL_X.flatMap((x) => CL_Y.map((y) => use('draft', x, y))).join('')) +
  `<rect x="334" y="90" width="92" height="320" rx="5" fill="url(#cf-mix)"/>` +
  g(HUE.pcie, PHY_X.map((x) => use('pk-w', x, 14) + use('pk-w', x, 430)).join('') + range(9).map((i) => use('pk-s', IO[i > 5 ? 1 : 0]!, 80 + (i % 6) * 57)).join('') + parcel(698, 251, 48, 74) + parcel(698, 329, 48, 56) + parcel(698, 389, 48, 30)) +
  ruler(486, 352, -8) + pencil(500, 322, 24);

/* ───────── step 2: one SM ───────── */
/** A sub-partition: Tensor Core (6 × 6 multiply-add units drawn), scheduler, register file. */
const sub = r(0, 0, 118, 88, 'c', 3) + r(5, 5, 72, 78, 'd', 2) + pa(range(36).map((i) => box(8.5 + (i % 6) * 11.2, 8.5 + Math.floor(i / 6) * 12.2, 9.4, 10)).join(''), 'a') +
  r(82, 5, 31, 18, 'g', 1.5) + pa(range(6).map((i) => box(82, 28 + i * 9.3, 31, 7)).join(''), 'b');
/** One streaming multiprocessor, 260 × 250: four sub-partitions over a shared L1. */
export const bigSm = () => {
  return r(0, 0, 260, 250, 'n', 6) + r(4, 4, 252, 242, 'd', 4) + use('sub', 9, 9) + use('sub', 133, 9) + use('sub', 9, 103) + use('sub', 133, 103) +
    g(HUE.l2, r(9, 197, 242, 44, 'd', 3) + pa(range(20).map((i) => box(13 + (i % 10) * 23.6, 201 + Math.floor(i / 10) * 18.6, 21.6, 16.6)).join(''), 'a'));
};
/** Waveform of the code: 0 + 2×3 = 6, 6 + 4×5 = 26, 26 + 5×6 = 56. */
export const wave = () => {
  const T = 88, x0 = 62;
  const bus = (y: number, vals: string[], shift: number, c: string) => vals.map((v, i) => { const x = x0 + i * T + shift, w = i === vals.length - 1 ? 420 - x : T; return `<path d="M${x} ${y}l5 -10h${w - 10}l5 10l-5 10h-${w - 10}z" class="${c}"/><text x="${x + w / 2}" y="${y + 5}" class="cf-w">${v}</text>`; }).join('');
  const clk = 'M62 34' + range(4).map((i) => `V14h${T / 2}V34${i < 3 ? `h${T / 2}` : 'h50'}`).join('');
  return pa(range(4).map((i) => `M${x0 + i * T} 8V146`).join(''), 'cf-dash') + `<path d="${clk}" class="sg cf-clk"/>` +
    g(HUE.l2, bus(60, ['2', '4', '5', '…'], 0, 'a')) + g(HUE.ff, bus(94, ['3', '5', '6', '…'], 0, 'a')) + g(HUE.compute, bus(128, ['0', '6', '26', '56'], 0, 'a')) +
    ['clk', 'a', 'b', 'acc'].map((t, i) => `<text x="50" y="${[29, 65, 99, 133][i]}" class="cf-w cf-w--l">${t}</text>`).join('');
};
/** The team under the wall screen: people behind a desk with laptops. */
export const desk = () => {
  const who = (x: number, look: Parameters<typeof person>[2]) => `<g transform="translate(${x} 113) scale(3)">${person(0, 0, look)}</g>`;
  const laptop = (x: number) => pa(`M${x} 48h58l4 30h-66z`, 'n') + r(x + 25, 60, 8, 6, 'b', 1);
  return who(78, { top: 'a', skin: 1, hair: 1, arm: 'out' }) + who(236, { top: 'p', skin: 3, hair: 0, arm: 'up' }) + who(388, { top: 'd', skin: 2, hair: 2, arm: 'out', flip: true }) +
    laptop(98) + laptop(300) + g(HUE.ff, r(196, 62, 13, 16, 'a', 2)) + `<g transform="translate(24 78) scale(1.7)">${plant(0, 0)}</g>` +
    r(0, 78, 460, 10, 'p', 2) + r(10, 88, 440, 32, 'b') + r(10, 88, 440, 5, 'd');
};

/* ───────── steps 3 and 4: standard cells ───────── */
type Kind = 'inv' | 'nand' | 'nor' | 'aoi' | 'dff' | 'buf' | 'fill';
const SITE = 14, RH = 48, X0 = 10, SITES = 44, ROWS = 9;
export const PATCH = { w: 636, h: 440 };
const WIDE: Record<Kind, number> = { inv: 2, nand: 3, nor: 3, aoi: 5, dff: 8, buf: 3, fill: 1 };
const D_GATE = (x: number, y: number) => `M${x} ${y - 8}h7a8 8 0 0 1 0 16h-7z`;
const OR_GATE = (x: number, y: number) => `M${x} ${y - 8}q5 8 0 16q13 0 18 -8q-5 -8 -18 -8z`;
const DOT = (x: number, y: number) => `M${x} ${y}a2.5 2.5 0 1 0 5 0a2.5 2.5 0 1 0 -5 0z`;
const GLYPH: Record<Exclude<Kind, 'fill'>, string> = {
  inv: `M7 12l11 8l-11 8z${DOT(19, 20)}`,
  buf: 'M13 12l15 8l-15 8zM8 19h5v2h-5zM28 19h6v2h-6z',
  nand: `${D_GATE(10, 20)}${DOT(26, 20)}M5 15h5v2h-5zM5 23h5v2h-5z`,
  nor: `${OR_GATE(9, 20)}${DOT(28, 20)}`,
  aoi: `${D_GATE(9, 13)}${D_GATE(9, 28)}${OR_GATE(36, 20)}${DOT(55, 20)}M24 12h8v7h5v2h-7v-7h-6z`,
  dff: 'M30 7h52v26h-52zM33 10v8l7 4l-7 4v4h46v-20zM18 12h12v2h-12zM82 12h12v2h-12z',
};
const HUE_OF = (k: Kind) => (k === 'dff' ? HUE.ff : k === 'buf' ? HUE.buf : HUE.compute);
const tile = (k: Exclude<Kind, 'fill'>) => g(HUE_OF(k), r(1, 0, WIDE[k] * SITE - 2, 40, 'a', 2.5) + use('g-' + k));

interface Cell { k: Kind; row: number; s: number; w: number }
const buildPatch = () => {
  const rnd = seeded(11), cells: Cell[] = [];
  const pool: Kind[] = ['inv', 'nand', 'nand', 'nor', 'aoi', 'inv', 'nor', 'nand', 'fill'];
  for (let row = 0; row < ROWS; row++) {
    const fixed: Cell[] = row % 2 ? [1, 12, 24, 35].map((s) => ({ k: 'dff', row, s, w: 8 })) : row === 4 ? [{ k: 'buf', row, s: 20, w: 4 }] : row === 2 || row === 6 ? [9, 32].map((s) => ({ k: 'buf', row, s, w: 3 })) : [];
    let s = 0;
    for (const f of [...fixed, { k: 'fill', row, s: SITES, w: 0 } as Cell]) {
      while (s < f.s) {
        const room = f.s - s, fit = pool.filter((k) => WIDE[k] <= room), k = fit[Math.floor(rnd() * fit.length)]!;
        cells.push({ k, row, s, w: WIDE[k] });
        s += WIDE[k];
      }
      if (f.w) cells.push(f);
      s = f.s + f.w;
    }
  }
  /* nets: one horizontal piece on M2, one vertical piece on M3, a via at every change of layer */
  const live = cells.filter((c) => c.k !== 'fill' && c.k !== 'buf'), m2: string[] = [], m3: string[] = [], vias: string[] = [];
  const busyH = new Map<number, [number, number][]>(), busyV = new Map<number, [number, number][]>();
  const free = (m: Map<number, [number, number][]>, key: number, a: number, b: number) => { const l = m.get(key) ?? []; if (l.some(([p, q]) => a < q + 8 && b > p - 8)) return false; m.set(key, [...l, [a, b]]); return true; };
  const via = (x: number, y: number) => vias.push(box(x - 3.5, y - 3.5, 7, 7));
  for (let t = 0; t < 420 && m2.length < 62; t++) {
    const a = live[Math.floor(rnd() * live.length)]!, b = live[Math.floor(rnd() * live.length)]!;
    const xa = X0 + (a.s + a.w) * SITE - 7, xb = X0 + b.s * SITE + 7, dr = Math.abs(a.row - b.row);
    if (Math.abs(xa - xb) < 40 || Math.abs(xa - xb) > 230 || dr > 4) continue;
    const ya = 4 + a.row * RH + 14 + Math.floor(rnd() * 3) * 10, yb = 4 + b.row * RH + 14 + Math.floor(rnd() * 3) * 10;
    if (!free(busyH, ya, Math.min(xa, xb), Math.max(xa, xb))) continue;
    if (dr && !free(busyV, xb, Math.min(ya, yb), Math.max(ya, yb))) continue;
    m2.push(`M${xa} ${ya}H${xb}`);
    via(xa, ya);
    via(xb, ya);
    if (dr) { m3.push(`M${xb} ${ya}V${yb}`); via(xb, yb); }
  }
  return { cells, m2: m2.join(''), m3: m3.join(''), vias: vias.join('') };
};
const patch = buildPatch();
const cellY = (row: number) => 4 + row * RH + 4;
const body = (want: (k: Kind) => boolean) => patch.cells.filter((c) => want(c.k)).map((c) => box(X0 + c.s * SITE + 1, cellY(c.row), c.w * SITE - 2, 40)).join('');
/** H-tree: every branch is the same length, so the clock reaches all 16 flip-flops together. */
const LEAF_X = [80, 234, 402, 556], LEAF_Y = [76, 172, 268, 364];
const tree = `M157 220H479M157 124V316M479 124V316${[124, 316].map((y) => `M80 ${y}H234M402 ${y}H556`).join('')}${LEAF_X.map((x) => `M${x} 76V172M${x} 268V364`).join('')}`;
const treeDots = pa(LEAF_X.flatMap((x) => LEAF_Y.map((y) => `M${x - 7} ${y}a7 7 0 1 0 14 0a7 7 0 1 0 -14 0z`)).join(''), 'g');
const rails = `<g ${hue('foundry-packaging')}>${pa(range(ROWS + 1).filter((i) => i % 2 === 0).map((i) => box(2, 2 + i * RH, 632, 4)).join(''), 'a')}</g>` + pa(range(ROWS + 1).filter((i) => i % 2).map((i) => box(2, 2 + i * RH, 632, 4)).join(''), 'm');
const bodies = { l: body((k) => k !== 'dff' && k !== 'buf' && k !== 'fill'), f: body((k) => k === 'dff'), b: body((k) => k === 'buf') };
const cells = g(HUE.compute, use('b-l', 0, 0, 'class="a"')) + g(HUE.ff, use('b-f', 0, 0, 'class="a"')) + g(HUE.buf, use('b-b', 0, 0, 'class="a"')) +
  patch.cells.filter((c) => c.k !== 'fill' && !(c.k === 'buf' && c.w === 4)).map((c) => use('g-' + c.k, X0 + c.s * SITE, cellY(c.row))).join('') + use('g-buf', X0 + 20 * SITE + 7, cellY(4));
const fillers = pa(body((k) => k === 'fill'), 'm');

/** Placed cells; fade > 0 pushes them back so that the layer on top reads. */
export const placed = () => r(0, 0, 636, 440, 'night', 4) + use('rails') + use('cells');
export const clocked = () => r(0, 0, 636, 440, 'night', 4) + use('rails') + `<g opacity=".34">${use('cells')}</g>` + g(HUE.ff, use('b-f', 0, 0, 'class="a"')) + use('tree');
export const routed = () => r(0, 0, 636, 440, 'night', 4) + `<g opacity=".3">${use('fill')}</g>` + use('rails') + `<g opacity=".5">${use('cells')}</g>` + use('m2', 0, 0, 'class="cf-m cf-m2"') + use('m3', 0, 0, 'class="cf-m cf-m3"') + use('tree') + use('via', 0, 0, 'class="p"');

/** The floorplan as a thumbnail (76 × 50) with a yellow frame on the part that the step looks at. */
export const mini = (mark?: [number, number, number, number]) =>
  r(0, 0, 76, 50, 'm', 2) + r(1, 1, 74, 48, 'night', 1.5) +
  g(HUE.compute, pa([8.4, 20.6, 44.8, 57].flatMap((x) => [9, 17.4, 25.8, 34.2].map((y) => box(x, y, 10.6, 6.8))).join(''), 'a')) +
  g(HUE.l2, r(33.4, 9, 9.2, 32, 'a')) + g(HUE.hbm, pa([1.8, 26.4, 51].map((x) => box(x, 2.2, 23, 5) + box(x, 42.8, 23, 5)).join(''), 'a')) +
  g(HUE.serdes, r(1.8, 9, 4.8, 32, 'a') + r(69.4, 9, 4.8, 15.5, 'a')) + g(HUE.pcie, r(69.4, 25.5, 4.8, 7, 'a')) + g(HUE.cpu, r(69.4, 33.5, 4.8, 7.5, 'a')) +
  (mark ? `<rect x="${mark[0]}" y="${mark[1]}" width="${mark[2]}" height="${mark[3]}" rx="1" class="cf-mark"/>` : '');

/* ───────── step 3: the netlist, cells without a place ───────── */
export const netlist = () => {
  const rnd = seeded(5), cols: [number, Exclude<Kind, 'fill'>[]][] = [
    [70, ['dff', 'dff', 'dff', 'dff']],
    [186, ['nand', 'inv', 'aoi', 'nor', 'nand']],
    [282, ['nor', 'nand', 'buf', 'inv']],
    [374, ['aoi', 'nand', 'nor', 'aoi', 'nand']],
    [470, ['inv', 'nor', 'nand', 'buf']],
    [580, ['dff', 'dff', 'dff', 'dff']],
  ];
  const at = cols.map(([x, ks], c) => ks.map((k, i) => ({ k, x: x + (rnd() - 0.5) * (c % 5 ? 30 : 16), y: 40 + ((i + 0.5) * 446) / ks.length + (rnd() - 0.5) * 26, a: (rnd() - 0.5) * (c % 5 ? 44 : 22), w: WIDE[k] * SITE })));
  let wires = '', hot = '';
  at.slice(0, -1).forEach((col, c) => col.forEach((p, i) => {
    const next = at[c + 1]!;
    for (const j of new Set([Math.round((i / Math.max(1, col.length - 1)) * (next.length - 1)), Math.floor(rnd() * next.length)])) {
      const q = next[j]!, d = `M${n1(p.x + p.w * 0.4)} ${n1(p.y)}C${n1(p.x + p.w / 2 + 40)} ${n1(p.y)} ${n1(q.x - q.w / 2 - 40)} ${n1(q.y)} ${n1(q.x - q.w * 0.4)} ${n1(q.y)}`;
      if ((i + c + j) % 3 === 1) hot += d; else wires += d;
    }
  }));
  return `<path d="${wires}" class="sa cf-net"/><path d="${hot}" class="fib f1"/>` + at.flat().map((p) => `<use href="#cf-t-${p.k}" transform="translate(${n1(p.x)} ${n1(p.y)}) rotate(${Math.round(p.a)}) translate(${-p.w / 2} -20)"/>`).join('');
};
/** One shelf slot of the cell library. */
export const LIBRARY: { k: Exclude<Kind, 'fill'>; name: string; note: string }[] = [
  { k: 'inv', name: '反相器', note: '0 變 1，1 變 0' },
  { k: 'nand', name: 'NAND', note: '都是 1 才輸出 0' },
  { k: 'nor', name: 'NOR', note: '有 1 就輸出 0' },
  { k: 'buf', name: '緩衝器', note: '把訊號推得更遠' },
  { k: 'dff', name: '正反器', note: '跟著時脈記住 1 位元' },
];
export const cellTile = (k: Exclude<Kind, 'fill'>) => use('t-' + k);
export const cellWidth = (k: Kind) => WIDE[k] * SITE;

/* ───────── step 5: power grid and IR drop over the die ───────── */
export const signoff = () => {
  const heat = (x: number, y: number) => { const b = (cx: number, cy: number, q: number) => Math.exp(-((x - cx) ** 2 + (y - cy) ** 2) / (q * q)); return 0.98 * b(200, 208, 104) + 0.72 * b(560, 330, 84) + 0.4 * b(600, 120, 60); };
  const lv: string[] = ['', '', ''];
  for (let i = 0; i < 20; i++) for (let j = 0; j < 13; j++) {
    const v = heat(i * 38 + 19, j * 38.4 + 19.5);
    if (v > 0.16) lv[v > 0.7 ? 2 : v > 0.4 ? 1 : 0] += box(i * 38 + 1.5, j * 38.4 + 1.5, 35, 35.4);
  }
  const xs = range(11).map((i) => 38 + i * 68.4), ys = range(7).map((i) => 38 + i * 70.7);
  const grid = (odd: number) => xs.filter((_, i) => i % 2 === odd).map((x) => `M${n1(x)} 6V494`).join('') + ys.filter((_, i) => i % 2 === odd).map((y) => `M6 ${n1(y)}H754`).join('');
  const bumps = (odd: number) => xs.flatMap((x, i) => (i % 2 === odd ? ys.filter((_, j) => j % 2 === odd).map((y) => `M${n1(x - 8)} ${n1(y)}a8 8 0 1 0 16 0a8 8 0 1 0 -16 0z`) : [])).join('');
  return `${PLATE}<g opacity=".5">${use('die')}</g>` + lv.map((d, i) => `<path d="${d}" class="cf-heat cf-heat${i}"/>`).join('') +
    `<path d="${grid(1)}" class="sm cf-strap"/><path d="${grid(0)}" class="sg cf-strap"/>${pa(bumps(1), 'm')}${pa(bumps(0), 'g')}` +
    `<path d="M292 302L372 384" class="cf-lens cf-lens--o"/><path d="M286 296L372 384" class="cf-lens cf-lens--h"/><circle cx="200" cy="208" r="122" class="cf-lens cf-lens--o"/><circle cx="200" cy="208" r="122" class="cf-lens"/><circle cx="200" cy="208" r="122" class="cf-lens cf-lens--in"/>`;
};
/** The three check cards: a path that beats the clock, a voltage scale, a spacing gauge next to a layout-equals-circuit pair. */
export const CHECKS = [
  { name: '時序', ok: true, note: '綠條是訊號走完的時間，要比一個時脈短', svg: () => {
    const at = (k: string, x: number) => `<use href="#cf-t-${k}" transform="translate(${x} 2) scale(.68)"/>`;
    return pa('M70 16H240', 'sn') + at('dff', 0) + at('nand', 96) + at('inv', 150) + at('nor', 188) + at('dff', 224) +
      r(38, 44, 224, 14, 'cf-rest', 3) + g(HUE.ff, r(38, 44, 178, 14, 'a', 3)) + pa('M262 38v26M38 38v26', 'sn');
  } },
  { name: 'IR drop（壓降）', ok: false, note: '越紅掉越多，太紅的地方要補強供電', svg: () => range(3).map((i) => `<rect x="${i * 101}" y="12" width="98" height="26" rx="2" class="cf-heat${i}"/>`).join('') + pa('M251 42l9 14h-18z', 'n') },
  { name: 'DRC／LVS', ok: true, note: '線距符合製程規則，佈局也和電路一致', svg: () => g(HUE.m2, r(0, 4, 128, 19, 'a', 2) + r(0, 45, 128, 19, 'a', 2)) + pa('M64 26v16M59 31l5 -5l5 5M59 37l5 5l5 -5', 'sn') +
    `<use href="#cf-t-nand" transform="translate(166 14)"/><use href="#cf-t-nand" transform="translate(256 14)"/>` + pa('M222 30h20M222 38h20', 'sn') },
];

/* ───────── step 6: one mask per layer ───────── */
export const LAYERS = [
  { name: '完整佈局', note: 'GDSII／OASIS 檔', hue: HUE.tool, art: 'all' },
  { name: '供電網', note: '最上層的厚金屬', hue: 'energy-power', art: 'pdn' },
  { name: '直走金屬層', note: '上下方向的線', hue: HUE.m3, art: 'm3' },
  { name: '橫走金屬層', note: '左右方向的線', hue: HUE.m2, art: 'm2' },
  { name: '通孔層', note: '連通上下兩層', hue: 'semi-equipment-materials', art: 'via' },
  { name: '電晶體層', note: '最底下的元件', hue: HUE.compute, art: 'fets' },
] as const;
export const SHEETS = { w: 700, h: 590, top: 30, gap: 85 };
const fets = Object.keys(bodies).map((k) => use('b-' + k, 0, 0, 'fill="url(#cf-fin)"')).join('');
/** The finished layout on top, its layers as glass plates below, in a flat axonometric view. */
export const masks = () => LAYERS.map((l, i) => {
  const art = l.art === 'all' ? routed() : l.art === 'fets' || l.art === 'pdn' ? use(l.art) : use(l.art, 0, 0, `class="cf-solo${l.art === 'via' ? ' a' : ''}"`);
  const frame = l.art === 'all' ? r(-8, -8, 652, 456, 'm') + '<path d="M-8 448h652v26h-652z" class="n"/>' : r(-26, -26, 688, 492, 'n') + '<path d="M-26 466h688v26h-688z" class="d"/>' + r(-4, -4, 644, 448, 'cf-glass');
  return `<g transform="matrix(.72 0 -.42 .3 206 ${SHEETS.top + i * SHEETS.gap})" ${hue(l.hue)}>${frame}${art}</g>`;
}).reverse().join('');
/** Exposure: lamp, mask, lens, wafer (300 × 520). */
export const expose = () => {
  const dies = range(7).flatMap((i) => range(5).map((j) => [(i - 3) * 32, (j - 2) * 17.5] as const)).filter(([x, y]) => (x / 118) ** 2 + (y / 48) ** 2 < 0.86);
  const tone = ([x, y]: readonly [number, number]) => (y < -20 || (y < -10 && x < 0) ? 'a' : y < -10 && x === 0 ? 'g' : 'c');
  return r(96, 0, 108, 40, 'n', 6) + r(108, 10, 84, 20, 'g', 4) + pa('M112 40h76l54 112h-184z', 'cf-ray') +
    `<g transform="matrix(.36 0 -.12 .1 62 124)" ${hue(HUE.m2)}>${r(-26, -26, 688, 492, 'n')}<path d="M-26 466h688v60h-688z" class="d"/>${r(-4, -4, 644, 448, 'cf-glass')}${use('m2', 0, 0, 'class="cf-solo cf-solo--b"')}</g>` +
    pa('M66 178h168l-28 62h-112z', 'cf-ray') + r(66, 236, 168, 56, 'm', 8) + '<ellipse cx="150" cy="240" rx="66" ry="12" class="p"/><ellipse cx="150" cy="240" rx="50" ry="8" class="b"/>' + r(66, 262, 168, 8, 'n') + r(102, 292, 96, 14, 'n', 3) +
    `<g ${hue('foundry-packaging')}><ellipse cx="150" cy="436" rx="134" ry="56" class="d"/><ellipse cx="150" cy="428" rx="134" ry="56" class="b"/>${['a', 'g', 'c'].map((c) => pa(dies.filter((d) => tone(d) === c).map(([x, y]) => box(136 + x, 420 + y, 28, 14.5)).join(''), c)).join('')}</g>` +
    pa('M122 306h56l-14 97h-28z', 'cf-ray cf-ray--b') + r(40, 488, 220, 12, 'm', 3) + r(130, 480, 40, 12, 'n');
};

/* ───────── defs ───────── */
// class="art" on every symbol: selectors do not cross the shadow boundary of <use>.
const sym = (id: string, inner: string, h = '') => `<g id="cf-${id}" class="art"${h ? ' ' + hue(h) : ''}>${inner}</g>`;
export const defs = () =>
  sym('sm', sm, HUE.compute) + sym('cl', cluster) + sym('draft', r(0, 0, 106, 68, 'a', 5) + r(7, 7, 92, 54, 'sp cf-draft', 2)) + sym('mc', macro, HUE.l2) + sym('sd', serdes, HUE.serdes) + sym('phy', phy, HUE.hbm) + sym('ctl', ctl, HUE.hbm) + sym('die', die) +
  (Object.keys(GLYPH) as (keyof typeof GLYPH)[]).map((k) => sym('g-' + k, `<path d="${GLYPH[k]}" class="p" fill-rule="evenodd"/>`) + sym('t-' + k, tile(k))).join('') +
  sym('stack', stack) + sym('pk-w', parcel(0, 0, 236, 56)) + sym('pk-s', parcel(0, 0, 48, 53)) + sym('sub', sub) +
  Object.entries(bodies).map(([k, d]) => `<path id="cf-b-${k}" d="${d}"/>`).join('') + sym('rails', rails) + sym('cells', cells) + sym('fill', fillers) +
  `<path id="cf-m2" d="${patch.m2}"/><path id="cf-m3" d="${patch.m3}"/><path id="cf-via" d="${patch.vias}"/>` +
  sym('tree', `<path d="${tree}" class="cf-tree"/>${treeDots}`) + sym('fets', fets) +
  sym('pdn', `<path d="${range(7).map((i) => `M${48 + i * 90} 10V430`).join('')}${range(5).map((i) => `M10 ${40 + i * 90}H626`).join('')}" class="cf-pdn"/>`) +
  `<pattern id="cf-fin" width="14" height="24" patternUnits="userSpaceOnUse"><path d="M0 2h14v7h-14zM0 14h14v7h-14z" class="cf-fin"/><path d="M8 0v24" class="cf-gate"/></pattern>` +
  `<pattern id="cf-gr" width="20" height="20" patternUnits="userSpaceOnUse"><path d="M20 0H0V20" class="cf-hair"/></pattern>` +
  `<pattern id="cf-mix" width="22" height="22" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><path d="M0 0h11v22h-11z" fill="var(--hue-${HUE.compute})"/><path d="M11 0h11v22h-11z" fill="var(--hue-${HUE.pcie})"/></pattern>`;
