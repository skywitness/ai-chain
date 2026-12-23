// Geometry of the Taiwan drawing on the home page (TaiwanCallout.astro): the coastline of src/data/geo/taiwan.json,
// simplified, plus the drawing that stands on it. Build time only.
import geo from '../../data/geo/taiwan.json';
import { projectTw } from '../../three/kit/projectTw';
import { ci, pa, r, rack, times } from '../plates/draw';

export const TW_W = 560;
export const TW_H = 620;
const S = 150;
const px = (x: number) => 226 + (x + 0.941) * S;
const py = (y: number) => 22 + (1.781 - y) * S;
const f = (n: number) => Math.round(n * 10) / 10;
/** lon / lat → drawing coordinates */
export const twAt = (lon: number, lat: number): [number, number] => {
  const [x, y] = projectTw(lon, lat);
  return [f(px(x)), f(py(y))];
};

/** Douglas–Peucker on a flat [x, y, x, y …] ring. */
function simplify(ring: readonly number[], tol: number): Array<[number, number]> {
  const pts = times2(ring);
  const keep = new Set<number>([0, pts.length - 1]);
  const walk = (a: number, b: number) => {
    const [ax, ay] = pts[a]!;
    const [bx, by] = pts[b]!;
    const len = Math.hypot(bx - ax, by - ay) || 1e-9;
    let far = -1;
    let max = tol;
    for (let i = a + 1; i < b; i++) {
      const [x, y] = pts[i]!;
      const d = len < 1e-6 ? Math.hypot(x - ax, y - ay) : Math.abs((by - ay) * x - (bx - ax) * y + bx * ay - by * ax) / len;
      if (d > max) [max, far] = [d, i];
    }
    if (far < 0) return;
    keep.add(far);
    walk(a, far);
    walk(far, b);
  };
  const mid = Math.floor(pts.length / 2);
  keep.add(mid);
  walk(0, mid);
  walk(mid, pts.length - 1);
  return [...keep].sort((a, b) => a - b).map((i) => pts[i]!);
}
function times2(ring: readonly number[]): Array<[number, number]> {
  const out: Array<[number, number]> = [];
  for (let i = 0; i + 1 < ring.length; i += 2) out.push([ring[i]!, ring[i + 1]!]);
  return out;
}
const path = (ring: readonly number[], tol: number) => 'M' + simplify(ring, tol).map(([x, y]) => `${f(px(x))} ${f(py(y))}`).join('L') + 'z';

const groups = geo.groups as Record<string, number[][]>;
const island = path(groups['main']![0]!, 0.012);
const penghu = groups['penghu']!.filter((g) => g.length > 400).map((g) => path(g, 0.03)).join('');
/** Penghu is all bays and spits: a thick outline in the fill colour keeps it one piece of land. */
const isles = (cls: string) => `<path d="${penghu}" class="${cls}" style="stroke: var(--k${cls}); stroke-width: 7; stroke-linejoin: round"/>`;

const h = (id: string, body: string) => `<g style="--k: var(--hue-${id})">${body}</g>`;
const mountain = (x: number, y: number, s: number) =>
  pa(`M${x - 26 * s} ${y}L${x} ${y - 46 * s}L${x + 26 * s} ${y}z`, 'a') + pa(`M${x} ${y - 46 * s}L${x + 26 * s} ${y}h-${20 * s}z`, 'd') + pa(`M${x} ${y - 46 * s}l${7.5 * s} ${13.5 * s}l-${5 * s} -${2 * s}l-${4 * s} ${4 * s}l-${5.5 * s} -${3 * s}z`, 'p');
/** Fab: clean-room hall with a wafer on the wall; (x, y) is the bottom left corner. */
const fab = (x: number, y: number, w = 58) =>
  r(x, y - 24, w - 18, 24, 'b', 1.5) + r(x, y - 9, w - 18, 3, 'a') + times(4, (i) => r(x + 4 + i * 9, y - 19, 6, 6, i % 3 ? 'c' : 'g', 0.5)) + r(x + w - 20, y - 36, 20, 36, 'd', 1.5) + ci(x + w - 10, y - 25, 6.5, 'c') + r(x + w - 13, y - 28, 6, 6, 'a', 0.8) + r(x - 3, y, w + 6, 3, 'n', 1);
const pin = (x: number, y: number) => ci(x, y, 5, 'n') + ci(x, y, 2.4, 'g');

export interface TwLabel {
  x: number;
  y: number;
  name: string;
  /** what is there; every item is a site of src/data/taiwan/sites.yaml */
  sub: string;
  to: [number, number];
}
export const TW_LABELS: TwLabel[] = [
  { x: 214, y: 52, name: '台北、桃園', sub: '伺服器大廠總部與廠區', to: twAt(121.38, 25.04) },
  { x: 196, y: 134, name: '新竹', sub: '竹科：晶圓代工、晶片設計', to: twAt(121.0, 24.78) },
  { x: 176, y: 226, name: '台中', sub: '中科：晶圓廠、DRAM 廠', to: twAt(120.62, 24.21) },
  { x: 158, y: 398, name: '台南', sub: '南科：台積電 Fab 18', to: twAt(120.272, 23.107) },
  { x: 158, y: 478, name: '高雄', sub: '台積電 Fab 22、日月光', to: twAt(120.31, 22.72) },
];

const [tpX, tpY] = twAt(121.38, 25.04);
const [hcX, hcY] = twAt(121.0, 24.78);
const [tcX, tcY] = twAt(120.62, 24.21);
const [tnX, tnY] = twAt(120.272, 23.107);
const [khX, khY] = twAt(120.31, 22.72);

export const TW_ART =
  // the sea floor edge first, then the island on top of it: a slab, like every other cut-away on the site
  h('foundation-models', `<g transform="translate(0 9)">${pa(island, 'd') + isles('d')}</g>` + pa(island, 'c') + isles('c')) +
  h('foundation-models', mountain(446, 184, 0.9) + mountain(408, 234, 1.05) + mountain(438, 268, 0.95) + mountain(396, 308, 1.2) + mountain(428, 346, 0.9) + mountain(382, 386, 1.1) + mountain(404, 424, 0.85) + mountain(366, 456, 0.85) + mountain(354, 520, 0.6)) +
  h('servers-systems', times(3, (i) => rack(tpX + 14 + i * 19, tpY + 22, 17, 36, 4)) + r(tpX + 11, tpY + 22, 61, 3, 'n', 1)) +
  h('foundry-packaging', fab(hcX + 12, hcY + 24)) +
  h('memory-storage', fab(tcX + 12, tcY + 16, 54)) +
  h('foundry-packaging', fab(tnX + 14, tnY + 10, 62) + fab(khX + 14, khY + 16, 54)) +
  [[tpX, tpY], [hcX, hcY], [tcX, tcY], [tnX, tnY], [khX, khY]].map(([x, y]) => pin(x!, y!)).join('') +
  // a container ship leaving Kaohsiung and a cargo plane leaving Taoyuan
  h('servers-systems',
    pa('M60 566h112l-13 20h-86z', 'd') + r(146, 544, 16, 22, 'p', 1) + r(149, 548, 10, 4, 'n') + times(4, (i) => r(68 + i * 19, 554, 17, 11, i % 2 ? 'a' : 'b', 0.8)) + times(3, (i) => r(68 + i * 19, 542, 17, 11, ['g', 'a', 'b'][i]!, 0.8)) +
    pa('M38 594q9 -7 18 0t18 0t18 0t18 0t18 0t18 0t18 0t18 0', 'sa') + `<path d="M196 566Q250 552 ${khX - 8} ${khY + 22}" class="scan"/>`) +
  `<path d="M${tpX - 40} ${tpY - 22}Q${tpX - 14} ${tpY - 26} ${tpX - 6} ${tpY - 8}" class="scan"/>` +
  `<g transform="translate(${tpX - 78} ${tpY - 34}) rotate(8)">${pa('M0 6c0 -4 4 -6 9 -6h28c4 0 7 3 7 6s-3 6 -7 6h-28c-5 0 -9 -2 -9 -6z', 'p')}${pa('M36 2l7 -12h5l-3 14zM16 7h14l8 15h-7z', 'm')}${r(5, 3, 5, 3, 'night', 1)}</g>`;

/** The island as a small icon (160 × 122, floor line y = 120), for the site directory. */
export const TW_ICON =
  `<g transform="translate(18 2) scale(0.198)"><g transform="translate(0 26)">${pa(island, 'd')}</g>${pa(island, 'a')}${mountain(430, 230, 1.6)}${mountain(400, 350, 1.9)}</g>` +
  h('foundry-packaging', r(18, 92, 34, 28, 'b', 1.5) + r(38, 78, 18, 42, 'd', 1.5) + ci(47, 90, 5.5, 'c') + times(2, (i) => r(22 + i * 8, 98, 5, 5, i ? 'c' : 'g', 0.5))) +
  h('servers-systems', times(2, (i) => rack(118 + i * 17, 120, 15, 38, 4)));
