// Data and geometry of the Taiwan supply-chain map (art/taiwan-map.astro). Runs at build time only.
// One dot = one company of the roster, packed into a disc at its park or city; plants are small buildings; the west-coast
// corridor is a road. Coordinates are real (src/data/taiwan/sites.yaml, src/data/geo/taiwan.json); discs that collide are
// pushed apart and keep a thin line to their true place. The peaks are placed by hand at well-known summits.
import geo from '../../data/geo/taiwan.json';
import { getRoster, getRosterCompany, segmentMeta, type LayerId, type RosterCompany } from '../../lib/collections';
import { buildTaiwanSceneData, distanceKm, type TaiwanSceneData } from '../../lib/scene-data/taiwan';
import { projectTw } from '../../three/kit/projectTw';
import { ci, pa, person, r, rack, times } from './draw';
export { pa, r };

export const W = 760;
export const H = 696;
const S = 164; // units per 100 km
const X0 = 398;
const Y0 = 350;
export const r1 = (n: number) => Math.round(n * 10) / 10;
const px = (x: number, y: number): [number, number] => [X0 + x * S, Y0 - y * S];
export const at = (lon: number, lat: number): [number, number] => px(...projectTw(lon, lat));

// ───────────── land ─────────────
type P = [number, number];
/** Douglas–Peucker on screen units. */
function thin(pts: P[], tol: number): P[] {
  if (pts.length < 3) return pts;
  const a = pts[0]!;
  const b = pts[pts.length - 1]!;
  const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
  let far = 0;
  let k = 0;
  for (let i = 1; i < pts.length - 1; i++) {
    const p = pts[i]!;
    const d = len < 1e-6 ? Math.hypot(p[0] - a[0], p[1] - a[1]) : Math.abs((b[0] - a[0]) * (a[1] - p[1]) - (a[0] - p[0]) * (b[1] - a[1])) / len;
    if (d > far) {
      far = d;
      k = i;
    }
  }
  return far <= tol ? [a, b] : [...thin(pts.slice(0, k + 1), tol), ...thin(pts.slice(k), tol).slice(1)];
}
const unflat = (flat: readonly number[]): P[] => Array.from({ length: flat.length / 2 }, (_, i) => px(flat[i * 2]!, flat[i * 2 + 1]!));
/** Relative path data: short, one decimal. */
function line(pts: P[], close: boolean): string {
  let [cx, cy] = [r1(pts[0]![0]), r1(pts[0]![1])];
  let out = `M${cx} ${cy}l`;
  for (const p of pts.slice(1)) {
    const [dx, dy] = [r1(r1(p[0]) - cx), r1(r1(p[1]) - cy)];
    out += `${dx < 0 ? '' : ' '}${dx}${dy < 0 ? '' : ' '}${dy}`;
    [cx, cy] = [r1(p[0]), r1(p[1])];
  }
  return out.replace('l ', 'l') + (close ? 'z' : '');
}
const span = (pts: P[]) => Math.max(...pts.map((p) => p[0])) - Math.min(...pts.map((p) => p[0])) + Math.max(...pts.map((p) => p[1])) - Math.min(...pts.map((p) => p[1]));
const rings = (list: readonly number[][], tol: number, min = 0) =>
  list
    .map((f) => unflat(f))
    .filter((p) => span(p) >= min)
    .map((p) => line(thin(p, tol), true))
    .join('');
const G = geo.groups as Record<string, number[][]>;
export const island = rings(G.main!, 0.55);
export const islets = rings(G.penghu!, 0.6, 5) + rings(G.islets!, 0.6, 3);
export const borders = (geo.borders as number[][]).map((b) => line(thin(unflat(b), 1.5), false)).join('');
/** Kinmen and Matsu lie outside the frame, so each group is fitted into a box of its own around (cx, cy). */
const moved = (key: string, cx: number, cy: number, size: number, keep: (p: P[]) => boolean) => {
  const pts = G[key]!.map((f) => unflat(f)).filter((p) => span(p) > 1.6 && keep(p));
  const ext = ([0, 1] as const).map((k) => pts.flat().map((p) => p[k])).map((v) => [Math.min(...v), Math.max(...v)] as const);
  const [ex, ey] = [ext[0]!, ext[1]!];
  const f = size / Math.max(ex[1] - ex[0], ey[1] - ey[0]);
  return pts.map((p) => line(thin(p.map((q): P => [cx + (q[0] - (ex[0] + ex[1]) / 2) * f, cy + (q[1] - (ey[0] + ey[1]) / 2) * f]), 0.35), true)).join('');
};
export const farIslands = moved('kinmen', 64, 616, 62, (p) => p[0]![1] < Y0 - 0.65 * S && p[0]![1] > Y0 - 1.1 * S) + moved('matsu', 152, 616, 62, () => true);

const PEAKS: [lon: number, lat: number, size: number][] = [
  [121.4, 24.7, 14], [121.55, 24.55, 15], [121.28, 24.52, 18], [121.44, 24.34, 23], [121.2, 24.33, 20], [121.33, 24.12, 24], [121.1, 24.08, 18], [121.4, 23.92, 15], [121.2, 23.86, 22],
  [121.0, 23.78, 16], [121.12, 23.6, 22], [120.92, 23.47, 28], [121.12, 23.35, 17], [120.92, 23.18, 21], [120.75, 23.2, 13], [121.04, 23.05, 14], [120.84, 22.92, 18], [120.78, 22.68, 21], [120.86, 22.47, 14], [120.8, 22.3, 11],
];
/** Mountain glyphs, back to front: a rounded peak with a light western slope. */
export const peaks = [...PEAKS]
  .sort((a, b) => b[1] - a[1])
  .map(([lon, lat, s]) => {
    const [x, y] = at(lon, lat);
    const [w, t, base, q] = [s * 1.15, y - s * 0.8, r1(y + s * 0.5), s * 0.2];
    const slope = `M${r1(x - w)} ${base}L${r1(x - q)} ${r1(t + q * 1.1)}Q${r1(x)} ${r1(t)}`;
    return pa(`${slope} ${r1(x + q)} ${r1(t + q * 1.1)}L${r1(x + w)} ${base}z`, 'tmap__hill') + pa(`${slope} ${r1(x + q * 0.4)} ${r1(t + q * 0.6)}l${r1(-s * 0.2)} ${r1(s * 0.5)}l${r1(s * 0.12)} ${r1(s * 0.14)}l${r1(-s * 0.2)} ${r1(y + s * 0.5 - (t + q * 0.6 + s * 0.64))}z`, 'tmap__face');
  })
  .join('');

// ───────────── the corridor ─────────────
const CORRIDOR: [number, number][] = [
  [121.6, 25.055], [121.46, 25.015], [121.215, 25.0], [121.04, 24.808], [120.83, 24.59], [120.65, 24.25], [120.575, 23.9], [120.43, 23.72], [120.32, 23.45], [120.275, 23.12], [120.27, 22.87], [120.315, 22.69], [120.31, 22.6],
];
const curve: P[] = (() => {
  const p = CORRIDOR.map(([lon, lat]) => at(lon, lat));
  const out: P[] = [];
  for (let i = 0; i < p.length - 1; i++) {
    const [a, b, c, d] = [p[i - 1] ?? p[i]!, p[i]!, p[i + 1]!, p[i + 2] ?? p[i + 1]!];
    for (let k = 0; k < 6; k++) {
      const t = k / 6;
      const f = (j: 0 | 1) => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t ** 3);
      out.push([f(0), f(1)]);
    }
  }
  return [...out, p[p.length - 1]!];
})();
const open = (pts: P[]) => pts.map((p, i) => `${i ? 'L' : 'M'}${r1(p[0])} ${r1(p[1])}`).join('');
/** Starts at Taoyuan: north of it the discs cover the ground. */
export const road = open(curve.slice(12));
/** A shaft and its arrow head: the shaft carries moving dashes, the head stays solid. */
export type Arrow = [shaft: string, head: string];
/** A stretch of the road between two CORRIDOR indexes (fractions allowed), in travel order. */
export function leg(from: number, to: number): Arrow {
  const part = curve.slice(Math.round(Math.min(from, to) * 6), Math.round(Math.max(from, to) * 6) + 1);
  if (from > to) part.reverse();
  return [open(part), head(part)];
}
/** Arrow head at the end of a point list. */
function head(pts: P[], size = 11): string {
  const e = pts[pts.length - 1]!;
  const b = pts[Math.max(0, pts.length - 3)]!;
  const a = Math.atan2(e[1] - b[1], e[0] - b[0]);
  const q = (t: number) => `${r1(e[0] - size * Math.cos(a + t))} ${r1(e[1] - size * Math.sin(a + t))}`;
  return `M${q(0.65)}L${r1(e[0])} ${r1(e[1])}L${q(-0.65)}`;
}
/** Curved arrow from a to b (bulge: sideways offset of the middle). */
export function arrow(a: P, b: P, bulge: number): Arrow {
  const m: P = [(a[0] + b[0]) / 2 - ((b[1] - a[1]) / Math.hypot(b[0] - a[0], b[1] - a[1])) * bulge, (a[1] + b[1]) / 2 + ((b[0] - a[0]) / Math.hypot(b[0] - a[0], b[1] - a[1])) * bulge];
  const near: P = [b[0] + (m[0] - b[0]) * 0.1, b[1] + (m[1] - b[1]) * 0.1];
  return [`M${r1(a[0])} ${r1(a[1])}Q${r1(m[0])} ${r1(m[1])} ${r1(b[0])} ${r1(b[1])}`, head([near, near, b], 14)];
}

// ───────────── companies ─────────────
const input = (c: RosterCompany) => ({ id: c.id, nameZh: c.nameZh, segment: c.segment, lat: c.hq.lat, lon: c.hq.lon, city: c.hq.cityZh, cityEn: c.hq.city });
const isData = (d: unknown): d is TaiwanSceneData => !!d && Array.isArray((d as TaiwanSceneData).sites) && Array.isArray((d as TaiwanSceneData).companies);
const PLANTS = new Set(['fab', 'packaging', 'port', 'research']);
/** Steps that keep a segment's dots bright: 1 design, 2 wafers, 3 packaging, 4 servers. */
const STEP_SEGMENTS: Record<string, string> = {
  'eda-ip-design': '1', 'ai-accelerators': '1', 'foundry-packaging': '2 3', 'memory-storage': '2', 'semi-equipment-materials': '2',
  'servers-systems': '4', 'networking-optics': '4', 'energy-power': '4', 'datacenter-infra': '4',
};
const GOLDEN = Math.PI * (3 - Math.sqrt(5));
const PACK = 4.9;
export interface TwDisc {
  id: string;
  name: string;
  x0: number;
  y0: number;
  x: number;
  y: number;
  r: number;
  n: number;
  dots: { layer: LayerId; on: string; d: string }[];
}

export function buildTaiwanMap(data: unknown) {
  const tw = getRoster().filter((c) => c.region === 'TW' && (c.status ?? 'active') === 'active');
  const d = isData(data) ? data : buildTaiwanSceneData(tw.map(input), undefined, (id) => (getRosterCompany(id) ? input(getRosterCompany(id)!) : undefined));
  const seg = new Map((d?.companies ?? []).map((c) => [c.id, c.segment]));
  // A dot is a head office, so every Taiwanese company gets exactly one: sites.yaml also lists a company at each of its
  // plants (TSMC in Taichung and Tainan) and foreign owners (Micron, Google), and those would inflate the discs.
  const ours = new Set(tw.map((c) => c.id));
  const heads = (d?.companies ?? []).filter((c) => ours.has(c.id));
  const areas = (d?.sites ?? []).filter((s) => !PLANTS.has(s.kind)).map((s) => ({ ...s, companies: heads.filter((c) => c.site === s.id).map((c) => c.id) })).filter((s) => s.companies.length > 0);
  // a company whose own site is a single plant (a packaging house at its factory) joins the nearest disc
  for (const c of heads) {
    const home = d!.sites.find((s) => s.id === c.site);
    if (!home || !PLANTS.has(home.kind)) continue;
    const near = areas.reduce((a, b) => (distanceKm(home.lat, home.lon, a.lat, a.lon) <= distanceKm(home.lat, home.lon, b.lat, b.lon) ? a : b));
    near.companies.push(c.id);
  }
  const discs: TwDisc[] = areas.map((s) => {
    const [x, y] = at(s.lon, s.lat);
    return { id: s.id, name: s.name, x0: x, y0: y, x, y, r: PACK * Math.sqrt(s.companies.length) + 3.4, n: s.companies.length, dots: [] };
  });
  // Dorling-style separation with a soft pull back to the true place
  for (let it = 0; it < 300; it++) {
    for (const n of discs) {
      n.x += (n.x0 - n.x) * 0.03;
      n.y += (n.y0 - n.y) * 0.03;
    }
    for (let i = 0; i < discs.length; i++)
      for (let j = i + 1; j < discs.length; j++) {
        const a = discs[i]!;
        const b = discs[j]!;
        const dx = b.x - a.x || 0.01;
        const dy = b.y - a.y;
        const dist = Math.hypot(dx, dy) || 0.01;
        const over = a.r + b.r + 2 - dist;
        if (over <= 0) continue;
        const wa = b.r / (a.r + b.r);
        a.x -= (dx / dist) * over * wa;
        a.y -= (dy / dist) * over * wa;
        b.x += (dx / dist) * over * (1 - wa);
        b.y += (dy / dist) * over * (1 - wa);
      }
  }
  const order = (id: string) => segmentMeta(seg.get(id) ?? '')?.order ?? 99;
  for (const disc of discs) {
    const members = [...(areas.find((s) => s.id === disc.id)?.companies ?? [])].sort((a, b) => order(a) - order(b));
    const groups = new Map<string, { layer: LayerId; on: string; d: string }>();
    members.forEach((id, i) => {
      const meta = segmentMeta(seg.get(id) ?? '');
      if (!meta) return;
      const on = STEP_SEGMENTS[meta.id] ?? 'none';
      const key = `${meta.layer}|${on}`;
      const g = groups.get(key) ?? { layer: meta.layer, on, d: '' };
      const rad = members.length === 1 ? 0 : PACK * Math.sqrt(i + 0.45);
      g.d += `M${r1(disc.x + rad * Math.cos(i * GOLDEN))} ${r1(disc.y + rad * Math.sin(i * GOLDEN))}h0`;
      groups.set(key, g);
    });
    disc.dots = [...groups.values()];
  }
  // headline: how many roster companies have their head office in Hsinchu or further north (Zhunan, just south of it, is at 24.69°N)
  const home = tw.filter((c) => c.hq.lon > 119.2 && c.hq.lon < 122.2 && c.hq.lat > 21.7 && c.hq.lat < 25.5);
  return { discs, total: home.length, north: home.filter((c) => c.hq.lat >= 24.72).length };
}

// ───────────── drawings ─────────────
const hue = (id: string, body: string) => `<g style="--k:var(--hue-${id})">${body}</g>`;
/** Wafer fab: white hall with a coloured roof band, exhaust stacks and a wafer on the front. Origin = middle of the ground line. */
const FAB =
  `<g id="tmap-fab" class="art">${r(-15, -27, 3.4, 11, 'm')}${r(-10, -24, 3.4, 8, 'm')}${r(1, -22, 13, 6, 'd', 1)}${r(-19, -18, 38, 18, 'p', 1.5)}${r(-19, -18, 38, 5, 'a', 1.5)}${r(-16.500, -9.500, 6, 4, 'b', 0.6)}${r(10.500, -9.500, 6, 4, 'b', 0.6)}${ci(0, -7, 6.2, 'n')}${ci(0, -7, 4.8, 'g')}${pa('M-4.500 -7h9M0 -11.500v9', 'sn')}</g>`;
/** Packaging and test plant: saw-tooth roof and a packaged chip on the front. */
const PACKER =
  `<g id="tmap-pack" class="art">${pa('M-19 -13v-8l12.600 6v-6l12.600 6v-6l12.800 8z', 'a')}${r(-19, -14, 38, 14, 'p', 1.5)}${times(4, (i) => r(-6.200 + i * 3.500, -12.500, 1.900, 11, 'g'))}${r(-7.500, -10.500, 15, 7, 'n', 1)}${r(-4, -8.800, 8, 3.600, 'b', 0.5)}${r(-16.500, -9, 5, 4, 'b', 0.6)}${r(11.500, -9, 5, 4, 'b', 0.6)}</g>`;
/** <use> only sees classes inside its own group, hence class="art" on both. */
export const plantDefs = `<defs>${FAB}${PACKER}</defs>`;
export const plants = (kind: 'fab' | 'pack', at: readonly (readonly [number, number])[]) => at.map(([x, y]) => `<use href="#tmap-${kind}" x="${x}" y="${y}"/>`).join('');
/** Cargo plane heading right. */
export const plane = (x: number, y: number, s: number, rot = 0) =>
  `<g transform="translate(${x} ${y}) rotate(${rot}) scale(${s})">${pa('M-28 -4c0 -4 4 -5 8 -5h38c6 0 10 4 12 8c-2 2 -6 3 -10 3h-44zM-28 -3l-5 -12h7l8 9z', 'p')}${pa('M-4 -1L-16 12h8L12 -1z', 'a')}${times(5, (i) => ci(-12 + i * 6, -4.500, 1.200, 'n'))}${pa('M20 -7.500c4 0 6 2 8 4.500h-9z', 'n')}</g>`;
/** Container ship heading left, waterline at y. */
export const ship = (x: number, y: number, s: number) =>
  `<g class="tmap__ship" transform="translate(${x} ${y}) scale(${s})">${r(22, -28, 14, 18, 'p', 1)}${r(24, -25, 10, 3, 'n')}${r(26, -34, 5, 6, 'a')}${times(3, (i) => times(i === 0 ? 2 : 3, (j) => hue(['servers-systems', 'silicon', 'energy-power'][(i + j) % 3]!, r(-28 + i * 16, -16.500 - j * 6.200, 15, 5.600, 'a', 0.6))))}${pa('M-44 -11h84l-5 13h-70c-4 0 -7 -6 -9 -13z', 'n')}${pa('M-39 -1h74l-1.500 3h-68c-2 0 -3.500 -1.500 -4.500 -3z', 'a')}</g>`;

/** Design workstation: chip layout on a big screen, one engineer. Box 0 0 150 100. */
export const designDesk = hue('eda-ip-design',
  r(0, 4, 112, 70, 'n', 4) + r(4, 8, 104, 58, 'night', 2) + r(10, 13, 28, 22, 'a', 1) + r(10, 39, 28, 21, 'b', 1) + r(42, 13, 13, 47, 'c', 1) + r(59, 13, 30, 15, 'b', 1) + r(59, 32, 13, 28, 'a', 1) + r(76, 32, 13, 12, 'p', 1) + r(76, 48, 13, 12, 'b', 1) + r(93, 13, 11, 47, 'd', 1) +
  pa('M38 24h4M38 50h4M55 20h4M55 46h4M89 20h4M89 53h4', 'sg') + r(48, 74, 16, 9, 'm') + r(-4, 83, 122, 5, 'p', 1) + r(2, 88, 5, 12, 'n') + r(107, 88, 5, 12, 'n') + person(134, 100, { top: 'a', skin: 2, hair: 1, arm: 'up', flip: true }));
/** Two engineers in front of a chip plan on a pinboard. Box 0 0 150 100. */
export const designTeam = hue('eda-ip-design',
  r(24, 0, 100, 74, 'd', 3) + r(29, 5, 90, 64, 'p', 1.5) + r(37, 12, 48, 50, 'c', 1.5) + r(41, 16, 18, 19, 'a', 1) + r(62, 16, 19, 10, 'b', 1) + r(62, 29, 19, 13, 'a', 1) + r(41, 38, 18, 20, 'b', 1) + r(62, 45, 19, 13, 'n', 1) + times(5, (i) => pa(`M85 ${18 + i * 9.500}h6`, 'sg')) + r(95, 16, 18, 3, 'b') + r(95, 23, 13, 3, 'c') + r(95, 30, 18, 3, 'b') + r(95, 37, 10, 3, 'c') + pa('M95 54l5 5l9 -10', 'sa') +
  pa('M44 74l-8 26M104 74l8 26', 'sn') + person(14, 100, { top: 'a', skin: 1, hair: 2, arm: 'out' }) + person(136, 100, { top: 'c', skin: 3, hair: 1, arm: 'up', flip: true }));
/** EUV scanner cut open: light source, mirrors, wafer. Box 0 0 170 92. */
export const euv = hue('semi-equipment-materials',
  r(0, 6, 164, 78, 'p', 5) + r(0, 6, 32, 78, 'c', 5) + r(132, 6, 32, 78, 'c', 5) + r(0, 77, 164, 7, 'd') + r(8, 84, 14, 8, 'n') + r(142, 84, 14, 8, 'n') + r(37, 14, 90, 57, 'night', 3) +
  ci(16, 50, 11, 'd') + ci(16, 50, 6, 'a') + ci(16, 50, 3, 'g') + pa('M16 50L52 58L68 26L88 58L104 26L112 62', 'beam') +
  r(44, 58, 16, 3.4, 'b', 0, 'transform="rotate(-14 52 59)"') + r(60, 22, 16, 3.4, 'b', 0, 'transform="rotate(8 68 23)"') + r(80, 59, 16, 3.4, 'b', 0, 'transform="rotate(-6 88 60)"') + r(96, 22, 16, 3.4, 'b', 0, 'transform="rotate(12 104 23)"') +
  pa('M98 65a14 3.200 0 1 0 28 0a14 3.200 0 1 0 -28 0z', 'a') + r(137, 16, 22, 16, 'n', 1.5) + pa('M140 27l4 -5l4 3l5 -6', 'sg') + r(139, 38, 18, 3, 'a') + r(139, 45, 12, 3, 'a') + r(8, 14, 16, 4, 'a') + r(8, 22, 11, 3, 'b') + pa('M42 6v-6h80v6', 'sm'));
/** Photoresist bottle and an open wafer box. Box 0 0 140 90. */
export const materials = hue('semi-equipment-materials',
  r(8, 0, 18, 9, 'n', 2) + r(11, 8, 12, 9, 'm') + pa('M11 16h12c1 7 11 8 11 18v50a6 6 0 0 1 -6 6h-22a6 6 0 0 1 -6 -6v-50c0 -10 10 -11 11 -18z', 'd') + r(0, 44, 34, 28, 'p') + pa('M17 48c6 7 8 10 8 14a8 8 0 0 1 -16 0c0 -4 2 -7 8 -14z', 'a') +
  r(48, 20, 92, 70, 'n', 5) + r(53, 25, 82, 58, 'c', 2) + times(6, (i) => pa(`M58 ${31 + i * 9}h72`, 'sn') + `<ellipse cx="94" cy="${30 + i * 9}" rx="32" ry="3" class="${i % 2 ? 'b' : 'a'}"/>`) + r(82, 13, 24, 8, 'm', 2));
/** HBM stack: DRAM layers with vertical vias on a base die. Box 0 0 100 90. */
export const hbm = hue('memory-storage',
  r(0, 78, 100, 9, 'd', 2) + r(10, 68, 80, 8, 'n', 1) + times(7, (i) => r(14, 58 - i * 8.8, 72, 7, i % 2 ? 'b' : 'a', 1)) + times(6, (i) => pa(`M${22 + i * 11.200} 68V6`, 'flow')) + times(8, (i) => ci(9 + i * 11.700, 77, 1.8, 'g')));
/** CoWoS package seen from the front corner: substrate, interposer, processor between HBM stacks. Box 0 0 150 84. */
export const cowos =
  hue('foundation-models', pa('M0 62l22 -14h106l22 14v8l-22 0h-106z', 'd') + r(0, 62, 150, 10, 'd', 2)) + times(12, (i) => ci(9 + i * 12, 75, 3.4, 'm')) +
  hue('silicon', r(14, 54, 122, 7, 'm', 1) + r(50, 22, 50, 31, 'n', 2) + r(54, 26, 42, 23, 'c', 1) + times(4, (i) => times(2, (j) => r(56.500 + i * 9.700, 28.500 + j * 9.700, 8, 8, (i + j) % 2 ? 'b' : 'a', 0.8)))) +
  hue('memory-storage', times(2, (k) => times(5, (i) => r(20 + k * 84, 46.500 - i * 6.600, 26, 5.600, i % 2 ? 'b' : 'a', 0.8)))) + times(9, (i) => pa(`M${22 + i * 13.200} 53v3`, 'sg'));
/** Two finished racks under coolant pipes, one engineer. Box 0 0 140 128. */
export const racks = hue('servers-systems', rack(30, 128, 46, 112, 11) + rack(80, 128, 46, 112, 11) + pa('M24 8h104', 'cold') + pa('M24 2h104', 'hot') + pa('M46 8v8M96 8v8', 'cold') + pa('M58 2v14M108 2v14', 'hot') + person(12, 128, { top: 'a', skin: 1, hair: 0, arm: 'up' }));
