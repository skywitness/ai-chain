// Geometry of the company HQ world map (art/company-globe.astro). Runs at build time only.
import { geoNaturalEarth1, geoPath } from 'd3-geo';
import { feature } from 'topojson-client';
import landTopo from 'world-atlas/land-110m.json';
import type { LayerId } from '../../lib/collections';
import { formatNumber } from '../../lib/format';
import { getCompanyRows, hqClusters, type CompanyRow, type HqCluster } from '../../lib/scene-data/companies';

export const W = 1200;
export const H = 600;
export const r1 = (n: number) => Math.round(n * 10) / 10;

const topo = landTopo as unknown as Parameters<typeof feature>[0];
const land = feature(topo, topo.objects['land']!);
const frame = { type: 'MultiPoint' as const, coordinates: [[-134, 20], [172, 20], [10, 67], [20, -36]] };
const proj = geoNaturalEarth1().rotate([-12, 0]).fitExtent([[24, 20], [W - 24, H - 16]], frame);
export const landPath = geoPath(proj).digits(1)(land) ?? '';
export const at = (lon: number, lat: number) => proj([lon, lat]) ?? [0, 0];

// ── discs of dots, pushed apart where metros collide ──
export type Disc = { x0: number; y0: number; x: number; y: number; r: number };
/** Push overlapping discs apart (Dorling style), with a soft pull back to their true position. */
export function relax(nodes: Disc[], gap: number) {
  for (let it = 0; it < 260; it++) {
    for (let i = 0; i < nodes.length; i++)
      for (let j = i + 1; j < nodes.length; j++) {
        const a = nodes[i]!;
        const b = nodes[j]!;
        const dx = b.x - a.x || 0.01;
        const dy = b.y - a.y;
        const d = Math.hypot(dx, dy) || 0.01;
        const over = a.r + b.r + gap - d;
        if (over <= 0) continue;
        const wa = b.r / (a.r + b.r);
        a.x -= (dx / d) * over * wa;
        a.y -= (dy / d) * over * wa;
        b.x += (dx / d) * over * (1 - wa);
        b.y += (dy / d) * over * (1 - wa);
      }
    for (const n of nodes) {
      n.x = Math.min(W - n.r - 6, Math.max(n.r + 6, n.x + (n.x0 - n.x) * 0.03));
      n.y = Math.min(H - n.r - 6, Math.max(n.r + 6, n.y + (n.y0 - n.y) * 0.03));
    }
  }
}

export async function buildWorldMap() {
  const rows = await getCompanyRows();
  const clusters = hqClusters(rows);
  const DOT = 3.5;
  const PACK = 4.15;
  const GOLDEN = Math.PI * (3 - Math.sqrt(5));
  const discs = clusters.map((c) => {
    const [x, y] = at(c.lon, c.lat);
    return { c, x0: x, y0: y, x, y, r: PACK * Math.sqrt(c.count) + DOT * 0.7 };
  });
  relax(discs, 3);

  const LAYER_STEP: Partial<Record<LayerId, string>> = { silicon: '2', 'cloud-models': '4' };
  const bay = clusters.find((c) => c.name === '舊金山灣區');
  const taipei = clusters.find((c) => c.name === '北台灣');
  const dots = (c: HqCluster, x: number, y: number, layer: LayerId) =>
    c.members
      .map((m, i) => (m.layer === layer ? `M${r1(x + PACK * Math.sqrt(i + 0.4) * Math.cos(i * GOLDEN))} ${r1(y + PACK * Math.sqrt(i + 0.4) * Math.sin(i * GOLDEN))}h0` : ''))
      .join('');
  /** Which steps keep this cluster × layer bright (step 0 is always bright). */
  const onSteps = (c: HqCluster, l: LayerId) =>
    ['5x', c === taipei || c.count >= 20 ? '1' : '', LAYER_STEP[l] ?? '', c === bay ? '3' : ''].filter((s) => s && s !== '5x').join(' ') || 'none';

  // Label side per metro (East Asia is crowded, so every label has a hand-picked side; the rest stay in the list below)
  type Side = 'above' | 'below' | 'left' | 'right';
  const SIDES: Record<string, { side: Side; minor?: boolean }> = {
    舊金山灣區: { side: 'below' },
    北台灣: { side: 'below' },
    東京圈: { side: 'right', minor: true },
    北京: { side: 'left' },
    首爾都會區: { side: 'above', minor: true },
    深圳與香港: { side: 'left', minor: true },
    紐約都會區: { side: 'right', minor: true },
    波士頓一帶: { side: 'above', minor: true },
  };
  const labelled = discs.flatMap((d) => {
    const s = SIDES[d.c.name];
    if (!s) return [];
    const o = d.r + 8;
    // the Bay Area disc touches the frame, so its label starts at the edge
    if (d.c.name === '舊金山灣區') return [{ d, minor: false, x: 8, y: r1(d.y + o + 14), anchor: 'start' }];
    const pos = { above: [0, -o, 'middle'], below: [0, o + 14, 'middle'], left: [-o, 6, 'end'], right: [o, 6, 'start'] }[s.side] as [number, number, string];
    return [{ d, minor: !!s.minor, x: r1(d.x + pos[0]), y: r1(d.y + pos[1]), anchor: pos[2] }];
  });

  // ── revenue circles (step 5): the largest companies, area ∝ revenue ──
  const big = rows
    .filter((r) => r.revenueUsdM)
    .sort((a, b) => b.revenueUsdM! - a.revenueUsdM!)
    .slice(0, 60);
  const maxRev = big[0]?.revenueUsdM ?? 1;
  const rev = big.map((c) => {
    const [x, y] = at(c.lon, c.lat);
    return { c, x0: x, y0: y, x, y, r: 47 * Math.sqrt(c.revenueUsdM! / maxRev) };
  });
  relax(rev, 1.5);
  return { rows, discs, labelled, rev, dots, onSteps };
}

/** Short name for a circle label (「Alphabet（Google）」 → 「Alphabet」). */
export const short = (c: CompanyRow) => (c.nameZh || c.name).replace(/[（(].*$/, '').trim();

/** The name as one or two lines that fit inside a circle of radius r at 14 units, or [] when it does not fit. */
export const fitLabel = (c: CompanyRow, r: number): string[] => {
  const width = (t: string) => [...t].reduce((a, ch) => a + (ch > '\u2e7f' ? 14 : 8.2), 0);
  const name = short(c);
  if (width(name) <= 2 * r + 4) return [name];
  const parts = name.match(/^([A-Za-z]+)\s*([^A-Za-z].*)$/);
  return parts && parts.slice(1).every((t) => width(t) <= 2 * r - 2) ? parts.slice(1) : [];
};

/** Tooltip of a revenue circle: 「台積電：約 1,234 億美元」. */
export const revenueTitle = (c: CompanyRow) => `${short(c)}：約 ${formatNumber(Math.round((c.revenueUsdM ?? 0) / 100))} 億美元`;
