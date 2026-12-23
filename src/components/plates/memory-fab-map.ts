// Data and geometry of 全球記憶體產能地圖 (art/memory-fab-map.astro). Runs at build time only.
//   - one small building = one fab: colour = product, drawing = status (營運中, 擴產中, 興建中, 規劃中)
//   - close-ups (step 1 Korea, step 4 China): one storey = STOREY thousand 12-inch wafers a month
// Fabs come from the page (src/lib/scene-data/memory-fabs.ts); sites without a hand-made place fall back to their
// projected position, so new fabs show up on the map without touching this file.
import { geoAlbers, geoConicConformal, geoMercator, geoPath, type GeoProjection } from 'd3-geo';
import { feature } from 'topojson-client';
import countries from 'world-atlas/countries-50m.json';
import { buildMemoryFabsSceneData, type MemoryFabSceneData, type MemoryFabSceneDatum as Fab } from '../../lib/scene-data/memory-fabs';
import { FAB_PRODUCT_LABEL, FAB_STATUS_LABEL, fabFamilyOf, type FabFamily, type FabProduct, type FabStatus } from '../../lib/memory-data';

const n0 = Math.round;
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');

// ───────── data ─────────

const HUE: Record<FabFamily, string> = {
  dram: 'var(--hue-servers-systems)',
  hbm: 'var(--hue-memory-storage)',
  nand: 'var(--hue-cloud-neocloud)',
  other: 'var(--hue-energy-power)',
};
export const FAMILIES: [FabFamily, string][] = [
  ['dram', 'DRAM'],
  ['hbm', 'HBM 與 HBM 封裝'],
  ['nand', 'NAND Flash'],
  ['other', '硬碟與其他'],
];
/** The hue classes .mf-dram … .mf-other: put them next to `art` so the tints are derived again. */
export const HUE_CSS = FAMILIES.map(([k]) => `.mf-${k}{--k:${HUE[k]}}`).join('');
/** Roster companies with their headquarters in China: splits 自主 from foreign-owned fabs. */
const CHINESE = new Set(['cxmt', 'ymtc', 'gigadevice', 'longsys']);
const SHORT: Record<string, string> = {
  'sk-hynix': 'SK 海力士',
  'samsung-electronics': '三星',
  micron: '美光',
  kioxia: '鎧俠',
  cxmt: '長鑫存儲',
  ymtc: '長江存儲',
  'nanya-tech': '南亞科',
  winbond: '華邦電',
  seagate: 'Seagate',
  'western-digital': 'WD',
};
const co = (f: Fab) => SHORT[f.company] ?? f.companyName;
const families = (f: Fab): FabFamily[] => [...new Set(f.products.map((p) => fabFamilyOf(p as FabProduct)))];
const isWafer = (f: Fab) => /dram|nand/.test(f.products.join());
const growing = (f: Fab) => f.status !== 'operating';
const makes = (f: Fab, x: FabFamily) => families(f).includes(x);
const sum = (l: Fab[], k: 'capacityKwpm' | 'addKwpm') => l.reduce((a, f) => a + (f[k] ?? 0), 0);

export const fabData = (data: unknown): MemoryFabSceneData =>
  data && Array.isArray((data as MemoryFabSceneData).fabs) ? (data as MemoryFabSceneData) : (buildMemoryFabsSceneData() ?? { asOf: '', fabs: [] });

const tip = (f: Fab) => {
  const cap = f.capacityKwpm ? `，約 ${f.capacityKwpm} 千片/月` : '';
  const add = f.addKwpm ? `，新增 ${f.addKwpm} 千片/月` : '';
  return `<title>${esc(`${co(f)} ${f.name}：${f.products.map((p) => FAB_PRODUCT_LABEL[p as FabProduct]).join('、')}，${FAB_STATUS_LABEL[f.status as FabStatus]}${cap}${add}`)}</title>`;
};
/** Steps (meta.json) that keep a fab bright: 2 HBM 擴產, 3 NAND 版圖, 4 中國自主. */
const onSteps = (f: Fab) => [growing(f) && '2', makes(f, 'nand') && '3', f.country === 'CN' && '4'].filter(Boolean).join(' ') || 'x';
const union = (l: Fab[]) => [...new Set(l.flatMap((f) => onSteps(f).split(' ')))].sort().join(' ');

// ───────── outlines (Natural Earth 1:50m) ─────────

type Pt = [number, number];
/** Douglas–Peucker. */
function thin(pts: Pt[], tol: number): Pt[] {
  const keep = pts.map((_, i) => i === 0 || i === pts.length - 1);
  const stack: Pt[] = [[0, pts.length - 1]];
  while (stack.length) {
    const [a, b] = stack.pop()!;
    const [ax, ay] = pts[a]!;
    const [bx, by] = pts[b]!;
    const len = Math.hypot(bx - ax, by - ay);
    let far = tol;
    let k = -1;
    for (let i = a + 1; i < b; i++) {
      const [x, y] = pts[i]!;
      const d = len < 1e-6 ? Math.hypot(x - ax, y - ay) : Math.abs((bx - ax) * (ay - y) - (ax - x) * (by - ay)) / len;
      if (d > far) [far, k] = [d, i];
    }
    if (k > 0) {
      keep[k] = true;
      stack.push([a, k], [k, b]);
    }
  }
  return pts.filter((_, i) => keep[i]);
}
/** A projected path string → short relative path with whole units, without islands smaller than minArea. */
function compact(d: string, tol = 0.9, minArea = 7): string {
  return d
    .split('Z')
    .map((ring) => {
      const pts = [...ring.matchAll(/(-?[\d.]+),(-?[\d.]+)/g)].map((m): Pt => [Number(m[1]), Number(m[2])]);
      const area = pts.reduce((a, [x, y], i) => a + x * pts[(i + 1) % pts.length]![1] - pts[(i + 1) % pts.length]![0] * y, 0);
      if (pts.length < 3 || Math.abs(area) < 2 * minArea) return '';
      const line = thin([...pts, pts[0]!], tol);
      let [px, py] = [n0(line[0]![0]), n0(line[0]![1])];
      const head = `M${px} ${py}l`;
      const steps = line.slice(1, -1).flatMap(([x, y]) => {
        const [dx, dy] = [n0(x) - px, n0(y) - py];
        [px, py] = [px + dx, py + dy];
        return dx || dy ? [`${dx} ${dy}`] : [];
      });
      return steps.length > 1 ? `${head}${steps.join(' ').replace(/ -/g, '-')}z` : '';
    })
    .join('');
}
const topo = countries as unknown as Parameters<typeof feature>[0];
const shapes = (feature(topo, topo.objects['countries']!) as unknown as { features: { id?: string }[] }).features;
const outline = (proj: GeoProjection, ids: string[], tol?: number, minArea?: number) =>
  ids.map((id) => compact(geoPath(proj).digits(1)(shapes.find((s) => String(s.id) === id) as never) ?? '', tol, minArea)).join('');
const placer =
  (proj: GeoProjection) =>
  (f: { lon: number; lat: number }): Pt =>
    (proj([f.lon, f.lat]) as Pt | null) ?? [0, 0];
const points = (coordinates: Pt[]) => ({ type: 'MultiPoint' as const, coordinates });

// East Asia
export const W = 830;
export const H = 590;
const east = geoConicConformal()
  .parallels([24, 40])
  .rotate([-125.5, 0])
  .fitExtent([[40, 24], [730, H - 24]], points([[108.6, 34.2], [141.5, 39.3], [121, 22], [126, 42.4], [118, 22], [132, 42.5]]))
  .clipExtent([[-20, -320], [W + 20, H + 260]]);
export const EAST = {
  china: outline(east, ['156']),
  makers: outline(east, ['410', '392', '158']),
  others: outline(east, ['408', '643', '496', '344', '446', '704', '608']),
};
const eastAt = placer(east);

// Insets: the United States, and India to the Philippines
export const IW = 250;
export const IH = 222;
export const UH = 62;
const us = geoAlbers().fitExtent([[10, 44], [IW - 10, IH - 14]], points([[-124.5, 48], [-67, 47], [-81, 25.3], [-97, 26], [-117, 32.6]])).clipExtent([[-6, 28], [IW + 6, IH + 6]]);
const sea = geoMercator().fitExtent([[0, 0], [IW, IH]], points([[69, 30], [127, 30], [69, -9], [127, -9]])).clipExtent([[-6, -6], [IW + 6, IH + 6]]);
const uk = geoAlbers().rotate([4.4, 0]).center([0, 54.6]).parallels([50, 60]).scale(330).translate([206, UH / 2]).clipExtent([[-6, -6], [IW + 6, UH + 6]]);
export const UK_LAND = outline(uk, ['826', '372', '250', '056', '528'], 0.7, 10);
export const US_LAND = outline(us, ['840'], 0.8, 14);
export const SEA_LAND = outline(sea, ['356', '586', '050', '104', '764', '418', '116', '704', '458', '360', '608', '156', '144', '524', '064', '158', '096', '702'], 0.8, 8);

// ───────── small fabs of the maps: symbols (26 wide, standing on y = 0), one <use> per product half ─────────

/** `x`, `w`: the part of the building this product fills (whole or right half). */
const solid = (x: number, w: number, h: number) =>
  `<path d="M${x} ${-h}h${w}v${h}h${-w}z" class="a"/><path d="M${x} ${-h}h${w}v3h${-w}z" class="d"/><path d="M${x + 2.5} ${-h + 5.5}h${w - 5}v2.2h${5 - w}zM${x + 2.5} ${-h + 9.5}h${w - 5}v2.2h${5 - w}z" class="c"/>`;
const ghost = (x: number, w: number, y: number, h: number) => `<path d="M${x} ${y - h}h${w}v${h}h${-w}z" class="hill mf-ghost"/>`;
const GROW = ' transform="scale(1.15)"';
export const CRANE = '<path d="M7 0V-29M-9-26H12M7-31L-6-26M7-31L12-26" class="mf-crane"/><path d="M-5-26v6h-2v3h4v-3h-2" class="mf-crane mf-hook"/>';
export const DEFS = (
  [
    ['', -11, 22],
    ['h', 0, 11],
  ] as [string, number, number][]
)
  .map(
    ([k, x, w]) =>
      `<g id="mf-o${k}" class="art"${GROW}>${k ? '' : '<path d="M-8-21h4v4h-4zM-1-20h7v3h-7z" class="d"/>'}${solid(x, w, 17)}</g>` +
      `<g id="mf-e${k}" class="art"${GROW}>${ghost(x, w, -13, 8)}${solid(x, w, 13)}</g>` +
      `<g id="mf-c${k}" class="art"${GROW}>${ghost(x, w, 0, 15)}</g>`,
  )
  .join('')
  .concat(`<g id="mf-k" class="art"${GROW}>${CRANE}</g><g id="mf-y" class="art"><path class="g" d="M-15 3.5v-43h30v43z"/></g><g id="mf-z" class="art"><path class="g" d="M-15 3.5v-31h30v31z"/></g>`);

const SYM: Record<string, string> = { operating: 'o', expanding: 'e', construction: 'c', planned: 'c', delayed: 'c' };
/** One fab on a map; (x, y) is the middle of its base. */
export const miniFab = (f: Fab, x: number, y: number) => {
  const [first = 'other', second] = families(f);
  const s = SYM[f.status] ?? 'o';
  const use = (id: string, k: FabFamily) => `<use href="#mf-${id}" class="mf-${k}"/>`;
  const mark = f.country === 'CN' && !CHINESE.has(f.company) ? ' class="mf-foreign"' : growing(f) && makes(f, 'hbm') ? ' class="mf-hbm"' : '';
  return `<g transform="translate(${n0(x)} ${n0(y)})" data-on="${onSteps(f)}"${mark}>${mark.includes('hbm') ? `<use href="#mf-${f.status === 'construction' ? 'y' : 'z'}" data-show="2"/>` : ''}${tip(f)}${f.status === 'construction' ? '<use href="#mf-k"/>' : ''}${use(s, first)}${second ? use(`${s}h`, second) : ''}</g>`;
};

/** A small dot at the start of a line. */
const DOT = 'm-2.5 0a2.5 2.5 0 1 0 5 0a2.5 2.5 0 1 0-5 0m2.5 0';
const CELL = 30;
export type Site = { name: string; x: number; y: number; fabs: Fab[]; lead?: string | undefined; on: string; w: number };
/** Fabs side by side on one ground slab; (x, y) is the left end of the slab. */
const site = (name: string, fabs: Fab[], x: number, y: number, lead?: string): Site => ({ name, fabs, x: n0(x), y: n0(y), lead, on: union(fabs), w: fabs.length * CELL });
export const drawSite = (s: Site) =>
  `<path d="M${s.x - 1} ${s.y}h${s.w + 2}v3h${-s.w - 2}z" class="mf-slab" data-on="${s.on}"/>` + s.fabs.map((f, i) => miniFab(f, s.x + CELL * (i + 0.5), s.y)).join('');

/** Capacity above a site: step 3 the pure NAND fabs, step 4 every wafer fab in China. */
export const siteCaps = (s: Site): { on: string; text: string; y: number }[] => {
  const label = (step: '3' | '4') => {
    const l = s.fabs.filter((f) => (step === '3' ? f.products[0] === 'nand' : f.country === 'CN' && isWafer(f)));
    const [now, add] = [sum(l, 'capacityKwpm'), sum(l, 'addKwpm')];
    // ≥: another running fab of the site has no published figure
    const more = now && l.some((f) => !f.capacityKwpm && (f.status === 'operating' || f.status === 'expanding')) ? '≥' : '';
    // cranes stand taller than buildings
    const y = s.fabs.some((f) => f.status === 'construction' && onSteps(f).includes(step)) ? -41 : -30;
    return { on: step as string, text: !l.length ? '' : now || add ? [more, now || '', add ? `+${add}` : ''].join('') : '未公開', y };
  };
  const [a, b] = [label('3'), label('4')];
  return (a.text === b.text && a.y === b.y ? [{ ...a, on: '3 4' }] : [a, b]).filter((c) => c.text);
};
export const siteCo = (s: Site) => {
  const wafers = s.fabs.filter(isWafer);
  return [...new Set((wafers.length ? wafers : s.fabs).map(co))].join('、');
};

/** Hand-made places on the East Asia map: middle of the slab, and where the line back to the city starts. */
const PLACE: Record<string, [number, number, number?]> = {
  北京: [222, 98],
  大連: [378, 128, 347],
  西安: [46, 226],
  合肥: [197, 308],
  武漢: [108, 372, 139],
  無錫: [262, 244, 298],
  蘇州: [319, 244],
  上海: [378, 344, 347],
  東廣島: [553, 246],
  四日市: [672, 262, 656],
  北上: [778, 128, 732],
};
/** The rows beside Korea and Taiwan hang on a bracket that points at the country. */
export const BRACKETS = `M462 78h-6v114h6M444 172${DOT}L456 160M344 496h-6v57h6M306 506${DOT}L338 512`;
/** Campus rows beside Korea and Taiwan: north to south, west to east. */
const KR_ROWS = [['華城', '龍仁', '利川'], ['平澤'], ['牙山（溫陽）', '天安', '清州']];
const TW_ROWS = [['新北泰山', '桃園', '苗栗銅鑼'], ['台中', '台南', '高雄路竹']];
const CITY: Record<string, string> = { '牙山（溫陽）': '溫陽', 新北泰山: '泰山', 桃園: '林口', 苗栗銅鑼: '銅鑼', 高雄路竹: '高雄', 東廣島: '廣島' };
const cityName = (c: string) => CITY[c] ?? c.replace(/[（(].*$/, '');

const group = (fabs: Fab[], key: 'city' | 'country') => {
  const m = new Map<string, Fab[]>();
  for (const f of fabs) m.set(f[key], [...(m.get(f[key]) ?? []), f]);
  return m;
};
const byCity = (fabs: Fab[]) => group(fabs, 'city');
function rows(fabs: Fab[], plan: string[][], x: number, y: number, dy: number): Site[] {
  const m = byCity(fabs);
  const known = new Set(plan.flat());
  const all = [...plan.slice(0, -1), [...plan.at(-1)!, ...[...m.keys()].filter((c) => !known.has(c))]];
  return all.flatMap((cities, i) => {
    let at = x;
    return cities.flatMap((c) => {
      const l = m.get(c);
      if (!l) return [];
      const s = site(cityName(c), l, at, y + i * dy);
      at += s.w + 9;
      return [s];
    });
  });
}

// ───────── insets ─────────

type Place = Record<string, [number, number, string?]>;
const US_PLACE: Place = { 博伊西: [62, 78], '西拉法葉（West Lafayette）': [150, 96, '印第安納'], '克萊（Clay）': [212, 74, '紐約州'], 馬納薩斯: [214, 134] };
/** By country: the drive plants of Thailand stand together. */
const SEA_PLACE: Place = { IN: [34, 70, '印度'], TH: [140, 88, '泰國'], MY: [112, 152, '馬來西亞'], SG: [176, 158, '新加坡'], PH: [224, 96, '菲律賓'] };
const inset = (fabs: Fab[], key: 'city' | 'country', proj: GeoProjection, place: Place) =>
  [...group(fabs, key)].map(([c, l]) => {
    const [x, y, name] = place[c] ?? placer(proj)(l[0]!);
    return site(name ?? cityName(key === 'city' ? c : l[0]!.city), l, x - (l.length * CELL) / 2, y);
  });

// ───────── close-ups: buildings whose height is the monthly capacity ─────────

/** One storey = 20 thousand 12-inch wafers a month, FLOOR units high. */
export const STOREY = 20;
const FLOOR = 9;
const BW = 46;
export const BCELL = 58;
const tall = (kwpm: number) => (kwpm / STOREY) * FLOOR;
const lit = (x: number, w: number, y: number, h: number, c: string) => {
  const d = Array.from({ length: Math.floor(h / FLOOR + 0.05) }, (_, i) => `M${x + 4} ${r1(y - FLOOR * i - 4.7)}h${w - 7.4}`).join('');
  return d && `<path d="${d}" class="${c}"/>`;
};
const r1 = (n: number) => Math.round(n * 10) / 10;
type Big = { svg: string; top: number };
/** One fab of a close-up, standing on y = 0 around x = 0. */
function bigFab(f: Fab): Big {
  const fam = families(f).slice(0, 2);
  const w = BW / fam.length;
  const pack = f.products.every((p) => p === 'hbm-packaging');
  const now = growing(f) && f.status !== 'expanding' ? 0 : tall(f.capacityKwpm ?? 3 * STOREY);
  const more = f.addKwpm ? tall(f.addKwpm) : now ? (f.status === 'expanding' ? 10 : 0) : 3 * FLOOR;
  const top = now + more;
  const body = fam
    .map((k, i) => {
      const x = -BW / 2 + i * w;
      const known = !!f.capacityKwpm;
      return (
        `<g class="art mf-${k}">` +
        (more ? `<path d="M${x} ${r1(-top)}h${w}v${r1(more)}h${-w}z" class="hill mf-ghost"/>${f.addKwpm ? lit(x, w, -now, more, 'mf-win mf-win--dash') : ''}` : '') +
        (now ? `<path d="M${x} ${r1(-now)}h${w}v${r1(now)}h${-w}z" class="a"/><path d="M${x} ${r1(-now)}h${w}v2.6h${-w}z" class="d"/>${known ? lit(x, w, 0, now, 'mf-win') : ''}` : '') +
        '</g>'
      );
    })
    .join('');
  const roof = now && !more ? `<g class="art mf-${fam[0]}"><path d="M-13 ${r1(-now - 5)}h6v5h-6zM-3 ${r1(-now - 3.6)}h13v3.6h-13z" class="d"/></g>` : '';
  const stack = pack ? `<path d="M-11-6h22M-11-10.5h22M-11-15h22M-11-19.5h22" class="mf-stack"/>` : '';
  const crane = f.status === 'construction' ? `<g transform="translate(6 ${r1(-top + 9)}) scale(1.3)">${CRANE}</g>` : '';
  const figure = f.capacityKwpm && now ? `${f.capacityKwpm}${f.addKwpm ? `+${f.addKwpm}` : ''}` : f.addKwpm ? `+${f.addKwpm}` : pack ? '封裝' : '未公開';
  const high = top + (crane ? 30 : roof ? 6 : 1);
  const known = /\d/.test(figure);
  return {
    top: high + 17,
    svg: `${crane}${body}${roof}${stack}<text class="${known ? 'mf-val' : 'mf-none'}" y="${r1(-high - 5)}">${figure}</text>`,
  };
}
/** 「利川 M10」→ M10, 「華城園區」→ '' */
const shortName = (f: Fab) => (f.name.match(/[A-Z]&?[A-Z]?\d+[A-Z]?(?:／[A-Z]\d+)?/)?.[0] ?? '').replace('／M', '·');

export type Campus = { name: string; nameY: number; co: string; label: string; x: number; y: number; w: number; h: number; box: string; svg: string; lead: string; at: Pt; left: boolean; order: number };
/** Places of the campuses in step 1: left end and ground line. */
const KR_PLACE: Record<string, [number, number]> = {
  華城: [244, 150],
  平澤: [12, 300],
  天安: [244, 405],
  '牙山（溫陽）': [244, 516],
  利川: [738, 146],
  龍仁: [738, 394],
  清州: [738, 524],
};
/** Order on a phone: three rows that fill the width. */
const PHONE = ['平澤', '華城', '清州', '天安', '利川', '龍仁', '牙山（溫陽）'];
const krAt = (f: Fab): Pt => [n0(520 + (f.lon - 127.25) * 335.7), n0(288 - (f.lat - 36.95) * 420.6)];
/** Coast around Seoul (Natural Earth 1:10m, simplified; same projection as krAt, 12 units lower) and the Han river. */
export const KR_LAND = 'M282 600l9-22 5-4-4-4-19-7 5-5 14-4 4-4-2-6-16-1-10-9 0-3 5 0-5-9 12-6 8-9 20-8-20 0-11 14-6 1-4-4-5-20 11-14-1-2-6 3-7-5 0-8-5-15 18-4 4-9-13-10 8-8-3-7-8-1-1-7 2-5 7-2-7-11-12 10 0 36-2 9-4 4-19-9 3-31-3-2 1-11-4-4-6 1-6 17-7 0 9 16 2 7-4 4 6 10-8 4-8 8-2-12 5-10-10-16 3-8-3-12-6 4-8 11-15 5-7-2-3-6 2-6 14 1 3-3 0-6-4-7-15-8-2 16-6 8-1-3 0-21 9-14 3-9 7 15 9 0-6-11 8 2 5-1 2-5-14-3 0-5 5-9-8-6 2-6 4-5 9-3-1 14 15-1 3-37 8-2-1 15 6 20-7 11 2 12-9 7 3 9 9-6 13 6-10-24 4-4 10 9 2-6 11-3 0-3-10-3 0-2 9-2 4-8 2-10-6-7-9 0-8-6 1-6 5 4 2-7-2-3-12-2 6-5 13 4 0-7 12-1 6 2 3 6-8 12 3 6 7-4 2 0 4 9 0 4-4 4 0 26 6 5 11-44 11 9 4 9 7 3-5-14-25-28 1-4 4 0 11 13 10 0-2-6-11-4-7-7-4-16 6 0 6 2 31 23 3 6-5 9 4 9-1 11 6-5-1-14 7-13 5-2 6-1 20 6 12 11 2 8-6 19 10-11 4 0 2 3 3 18-3 15 4 5 2 13-1 4-5 2 0 3 6 5 8-21-3-10 14 3-15-20 28-10 16-10 3-5 3-10-5-6 16-6 1-5-21 5-3 5 1 12-3 4-7 2-11-1-13-8-12-12-5-11 21-2 0-3-5-3 3 0 10 3-1-8-9-15 4-11-5-2-2 4-4 21-4 1-3-3-12 3-16-5-1-21 3-7 5-7 11-5 18-2 3-3 0-8-3-2-11 9-8-2-1-9-15 9-14 15-9 1 0-9 6-7-13 1-1-6 1-4 13-6 4-6-13-2-8-15 5-3 3 2 9-2 15 5 5-2 0 9 5 5 3-1 4-13 6-8 9 3 8-1-6-7-9-1-1-4-13 1-17-5-15-11-1-5 11-14-1-3-17-2-9 11-8-7 8-15-14-10-1-14 3-6 12-4 2-3-5-2-1 4-6 0-3-4 1-18-14-24-6-33 40 0 0 5 9 9 14 5 8 1-6-7-18-13 720 0 0 610zM237 506l8 21-23-2-1-6 6-8-8 5-4-2 1-6 6-9-2-2-4 5-2-3-4 2 3-11-6-36 8-9 6-2 5 7-4 11 8 17-2 3 9 10-7 0 0 3 7 3zM290 62l6 10-6 5-19 6-22 19-7-1-2-5-6-1 0-3-4 2-6-2 1-4-5-6 1-3 5 1 16-11 18 0 6-4 2-10 5-1zM226-10l2 6-3 5-7 0-15-11zM278-10l0 14 5 9-5 2-4 9-3 3-5 0-6-5-4 2-18 1-6-3-7-9 13-4 2-5-7-14zM134 183l-3 1 0-2 4-16 18 15-8 9-7-1zM263 161l5 8-6 3-3 9-12-2 0-11 2-4 6-3zM307 171l0 10-18 14-7 1 3-7-1-5 5-5-3-12-4-7 7 1 5-3 1 7zM-4-8l6 3-1 5-6 4-2-11z';
export const HAN = 'M270-66L329-8 369 26 396 43 419 62 443 55 463 60 480 43 510 43 540 60 577 60 604 102 644 144 671 178 691 207 721 245 755 279 800 300 860 330';
export const KR_VIEW = { w: 1040, h: 590, cx: 520, cy: 288, r: 189 };

function campuses(fabs: Fab[]): Campus[] {
  return [...byCity(fabs)].flatMap(([city, l]) => {
    const place = KR_PLACE[city];
    if (!place) return [];
    const [x, y] = place;
    const big = l.map(bigFab);
    const top = Math.ceil(Math.max(...big.map((b) => b.top)));
    const w = l.length * BCELL;
    const [dx, dy] = krAt(l[0]!);
    const side = dx > x ? x + w + 2 : x - 2;
    const bend = dx > x ? side + 22 : side - 22;
    return {
      name: cityName(city),
      nameY: l.some(shortName) ? 37 : 21,
      co: co(l[0]!),
      label: `${l.length} 座`,
      x,
      y: y - top,
      w,
      h: top + 42,
      box: `0 ${-top} ${w} ${top + 42}`,
      svg:
        big.map((b, i) => `<g transform="translate(${BCELL * (i + 0.5)} 0)">${b.svg}${shortName(l[i]!) && `<text class="mf-id" y="18">${shortName(l[i]!)}</text>`}</g>`).join('') +
        `<path d="M1 0h${w - 2}v3.5h${2 - w}z" class="mf-slab"/>`,
      at: [dx, dy] as Pt,
      order: PHONE.indexOf(city),
      left: dx > x && city !== '天安',
      lead: `M${side} ${y + 2}H${bend}L${dx} ${dy}`,
    };
  });
}

/** Step 4: 自主 and 外資 capacity in China as two towers (TW × TH); every company × product is one block of storeys. */
export const TW = 250;
export const TH = 526;
function towers(cn: Fab[]) {
  const floor = 12.8;
  const bw = 104;
  const px = (kwpm: number) => (kwpm / STOREY) * floor;
  const make = (mine: boolean, x: number) => {
    const list = cn.filter((f) => CHINESE.has(f.company) === mine);
    const blocks = [...new Set(list.map((f) => f.company))].flatMap((c) =>
      (['dram', 'nand'] as FabFamily[]).flatMap((k) => {
        const l = list.filter((f) => f.company === c && families(f)[0] === k);
        const [now, add] = [sum(l, 'capacityKwpm'), sum(l, 'addKwpm')];
        return now + add ? [{ name: SHORT[c] ?? c, k, now, add }] : [];
      }),
    );
    let y = 0;
    const stack = (key: 'now' | 'add') =>
      blocks
        .filter((b) => b[key])
        .map((b) => {
          const h = px(b[key]);
          y -= h;
          const rowsOf = (c: string) => `<path d="${Array.from({ length: Math.floor(h / floor + 0.05) }, (_, i) => `M8 ${r1(y + h - floor * i - 6.4)}h${bw - 14}`).join('')}" class="${c}"/>`;
          const box = `M0 ${r1(y)}h${bw}v${r1(h)}h${-bw}z`;
          return `<g class="art mf-${b.k}">${
            key === 'now'
              ? `<path d="${box}" class="${mine ? 'a' : 'b'}"/><path d="M0 ${r1(y)}h${bw}v3h${-bw}z" class="d"/>${rowsOf(mine ? 'mf-win mf-win--l' : 'mf-win mf-win--l mf-win--p')}<path d="M12 ${r1(y + h / 2 - 18)}h${bw - 24}v36h${24 - bw}z" class="p"/><text class="mf-sign" x="${bw / 2}" y="${r1(y + h / 2 - 3)}">${b.name}</text><text class="mf-sign" x="${bw / 2}" y="${r1(y + h / 2 + 12)}">${FAB_PRODUCT_LABEL[b.k as FabProduct]} ${b.now}</text>`
              : `<path d="${box}" class="hill mf-ghost"/>${rowsOf('mf-win mf-win--l mf-win--dash')}`
          }</g>`;
        })
        .join('');
    const [now, add] = [sum(list, 'capacityKwpm'), sum(list, 'addKwpm')];
    const body = stack('now');
    const roof = y;
    const plan = stack('add');
    return {
      count: list.length,
      now,
      add,
      blocks,
      svg:
        `<g transform="translate(${x} ${TH - 40})">${body}${plan}<path d="M-6 0h${bw + 12}v4h${-bw - 12}z" class="mf-slab"/>` +
        (add ? `<g transform="translate(${bw - 26} ${r1(y + 10)}) scale(1.7)">${CRANE}</g>` : '') +
        `<text class="mf-camp" x="${bw / 2}" y="31">${mine ? '自主' : '外資'} <tspan class="mf-n">${now}</tspan></text>` +
        (add ? `<path d="M14 ${r1((roof + y) / 2 - 11)}h${bw - 28}v22h${28 - bw}z" class="p"/><text class="mf-sign" x="${bw / 2}" y="${r1((roof + y) / 2 + 5)}">新增 +${add}</text>` : '') +
        '</g>',
    };
  };
  return { own: make(true, 12), foreign: make(false, 134) };
}

export function buildFabMap(data: unknown) {
  const { fabs } = fabData(data);
  const of = (...c: string[]) => fabs.filter((f) => c.includes(f.country));
  const korea = rows(of('KR'), KR_ROWS, 468, 76, 57);
  const taiwan = rows(of('TW'), TW_ROWS, 350, 494, 57);
  const mainland = [...byCity(of('CN', 'JP'))].map(([c, l]) => {
    const at = eastAt(l[0]!);
    const [x, y, lead]: [number, number, number?] = PLACE[c] ?? at;
    return site(cityName(c), l, x - (l.length * CELL) / 2, y, lead ? `M${n0(at[0])} ${n0(at[1])}${DOT}L${lead} ${y + 2}` : undefined);
  });
  const usa = inset(of('US'), 'city', us, US_PLACE);
  const south = inset(of('SG', 'MY', 'TH', 'PH', 'IN', 'VN', 'ID'), 'country', sea, SEA_PLACE);
  const eastFabs = of('KR', 'CN', 'TW', 'JP');
  return {
    fabs,
    sites: [...mainland, ...korea, ...taiwan],
    usa,
    south,
    britain: inset(of('GB'), 'country', uk, { GB: [150, 42, '北愛爾蘭'] }).map((s) => ({ ...s, lead: `M${placer(uk)(s.fabs[0]!).map(n0).join(' ')}${DOT}L${s.x + s.w} ${s.y + 1}` })),
    campuses: campuses(of('KR')),
    makers: { samsung: of('KR').filter((f) => f.company === 'samsung-electronics').length, hynix: of('KR').filter((f) => f.company === 'sk-hynix').length },
    towers: towers(of('CN')),
    count: {
      all: fabs.length,
      east: eastFabs.length,
      growing: fabs.filter(growing).length,
      growingHbm: fabs.filter((f) => growing(f) && makes(f, 'hbm')).length,
      nand: fabs.filter((f) => makes(f, 'nand')).length,
      by: (c: string) => of(c).length,
      grow: (c: string) => of(c).filter(growing).length,
    },
  };
}
