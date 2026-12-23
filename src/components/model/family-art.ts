// One drawing per model family, in the style of the segment rooms (docs/ILLUSTRATIONS.md): every model is an exhibit.
//   network size  = 綜合能力 (language models only; other kinds show their product at one size)
//   glass case    = 封閉 (you can look, not take) · open crate = 開放權重 (take it home) · blueprint = 完全開源
//   coins         = API price on the cost index (0–100, logarithmic)
// Dependency-free, so src/client/compare.ts can draw the same exhibits in the browser. Local origin: the floor point
// under the middle of the exhibit, y grows downwards, so everything stands on y = 0.
import { ci, pa, person, plant, r, times } from '../plates/draw';

export interface Exhibit {
  /** seeds the shape of the network, so every family keeps its own figure */
  id: string;
  kind: string;
  openness: string;
  /** 0–60+ on the AA index scale; undefined = no comparable score, drawn at a middle size */
  capability?: number | undefined;
  /** 0–100; undefined = no official API price, no coins */
  costIndex?: number | undefined;
}

/** Hues in an order that keeps neighbours in the registry apart; they only tell families apart. */
const HUES = [
  'cloud-neocloud', 'ai-accelerators', 'semi-equipment-materials', 'servers-systems', 'memory-storage', 'networking-optics', 'foundation-models',
  'foundry-packaging', 'datacenter-infra', 'eda-ip-design', 'apps-agents', 'physical-ai', 'devtools-data-mlops', 'energy-power',
];
export const hueAt = (index: number): string => `var(--hue-${HUES[index % HUES.length]})`;

const f1 = (n: number) => String(Math.round(n * 10) / 10);
function random(seed: string): () => number {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) h = Math.imul(h ^ seed.charCodeAt(i), 16777619);
  return () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507) + 0x9e3779b9;
    return ((h ^ (h >>> 13)) >>> 0) / 4294967296;
  };
}

const times2 = <T,>(n: number, f: (i: number) => T): T[] => Array.from({ length: n }, (_, i) => f(i));
/** Round network around (cx, cy): one bright node in the middle and two rings of nodes, each tied to its nearest neighbours. */
export function network(cx: number, cy: number, R: number, n: number, seed: string, live = false): string {
  const rnd = random(seed);
  const turn = rnd() * 6.28;
  const outer = Math.round((n - 1) * 0.62);
  const inner = n - 1 - outer;
  const ring = (count: number, radius: number, phase: number) =>
    times2(count, (i) => {
      const a = turn + phase + (i / count) * 6.283 + (rnd() - 0.5) * (1.5 / count);
      const d = radius * (0.92 + rnd() * 0.14);
      return [cx + d * Math.cos(a), cy + d * Math.sin(a)] as const;
    });
  const pts = [[cx, cy] as const, ...ring(inner, R * 0.5, 0.4), ...ring(outer, R * 0.94, 0)];
  const lines: string[] = [];
  const glow: string[] = [];
  const seen = new Set<string>();
  pts.forEach(([x, y], i) => {
    const near = pts
      .map(([a, b], j) => [Math.hypot(a - x, b - y), j] as const)
      .filter(([, j]) => j !== i)
      .sort((a, b) => a[0] - b[0])
      .slice(0, i === 0 ? 5 : 3);
    for (const [, j] of near) {
      const key = i < j ? `${i}-${j}` : `${j}-${i}`;
      if (seen.has(key)) continue;
      seen.add(key);
      (seen.size % 4 === 0 ? glow : lines).push(`M${f1(x)} ${f1(y)}L${f1(pts[j]![0])} ${f1(pts[j]![1])}`);
    }
  });
  const size = 1.7 + R * 0.075;
  return (
    pa(lines.join(''), 'sa') +
    pa(glow.join(''), live ? 'flow' : 'sg') +
    pts
      .map(([x, y], i) => `<circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(i === 0 ? size * 1.75 : size * (0.85 + ((i * 7) % 4) * 0.13))}" class="${i === 0 ? 'g' : i % 3 ? 'a' : 'p'}"/>`)
      .join('')
  );
}

// ───────────── what the other kinds of model make (about 46 wide, standing on y = 0) ─────────────
const picture =
  pa('M-11 -30L-17 0M11 -30L17 0M0 -44V-50', 'sn') + r(-24, -46, 48, 36, 'n', 1.5) + r(-21, -43, 42, 30, 'c') + ci(9, -34, 5, 'g') +
  pa('M-21 -13v-7l12 -11l13 12l6 -5l11 8v3z', 'b') + pa('M-21 -13v-3l10 -5l14 6l18 -3v5z', 'a') + r(-26, -10, 52, 3, 'd', 1);
const camera =
  pa('M-3 -16L-14 0M0 -16V0M3 -16L14 0', 'sn') + ci(-9, -45, 8.5, 'a') + ci(8, -46, 9.5, 'a') + ci(-9, -45, 3, 'c') + ci(8, -46, 3.4, 'c') +
  r(-17, -37, 32, 21, 'n', 3) + pa('M15 -31l10 -5v19l-10 -5z', 'd') + r(-13, -33, 14, 9, 'c', 1) + ci(9, -21.5, 1.8, 'g') + pa('M-10 -26l3.500 -4l3 2.500l3 -4', 'sa');
const microphone =
  r(-12, -3, 24, 3, 'n', 1.5) + pa('M0 -3V-15M-12 -30v3a12 12 0 0 0 24 0v-3', 'sn') + r(-8, -51, 16, 32, 'a', 8) + pa('M-8 -41h7M-8 -35h7M-8 -29h7M8 -41h-4M8 -35h-4M8 -29h-4', 'sp') +
  pa('M18 -45a13 13 0 0 1 0 18M23.500 -50a21 21 0 0 1 0 28M-18 -45a13 13 0 0 0 0 18M-23.500 -50a21 21 0 0 0 0 28', 'sg');
const tree = (x: number, y: number, s: number) => r(x - 0.8, y - 4 * s, 1.6, 4 * s, 'd') + pa(`M${x} ${y - 15 * s}l${5 * s} ${12 * s}h${-10 * s}z`, 'leaf');
const island =
  pa('M-26 -22c2 9 10 12 16 18c4 3 7 3 11 0c7 -5 20 -8 25 -18z', 'd') + pa('M-26 -22c-1 -6 12 -9 26 -9s28 3 26 9c-3 5 -16 6 -26 6s-24 -1 -26 -6z', 'b') +
  pa('M-3 -17c5 -4 -4 -6 3 -10c4 -2 10 -1 15 -1c-7 3 -3 5 -8 10z', 'cool') + tree(-17, -21, 0.95) + tree(-9, -24, 1.25) + tree(17, -22, 0.8) +
  r(4, -36, 9, 9, 'p') + pa('M2.500 -36l6 -6l6 6z', 'a') + r(7, -32, 3, 5, 'n') + ci(-2, -46, 4.5, 'g');
const humanoid = `<g transform="scale(.64)">${pa('M-9 -30h7l-1 26h-7zM3 -30h7l1 26h-7z', 'm')}${r(-12, -5, 11, 5, 'n', 1.5)}${r(3, -5, 11, 5, 'n', 1.5)}${r(-14, -62, 29, 33, 'p', 6)}${r(-7, -56, 15, 9, 'night', 2)}${ci(0.5, -51.5, 2.2, 'g')}${r(-9, -82, 19, 17, 'p', 6)}${r(-6, -77, 13, 6, 'night', 3)}${ci(-2, -74, 1.4, 'g')}${ci(4, -74, 1.4, 'g')}${pa('M-13 -56l-9 14l14 8M15 -56l12 -8l4 -13', 'limb')}${r(-11, -44, 25, 17, 'a', 1.5)}${pa('M1.500 -44v17', 'sp')}</g>`;
const robotArm =
  r(-20, -7, 20, 7, 'd', 2) + pa('M-10 -8L-18 -31L6 -46L18 -32', 'arm') + ci(-10, -8, 4.5, 'p') + ci(-18, -31, 4, 'p') + ci(6, -46, 3.6, 'p') + pa('M14 -31l-2 8M21 -30l2 8', 'sn') +
  r(9, -8, 18, 8, 'c', 1) + r(11, -14, 14, 6, 'a', 1) + pa('M11 -11h14', 'sp');
const things: Record<string, string> = { image: picture, video: camera, audio: microphone, world: island, robotics: humanoid };
const thingOf = (e: Exhibit) => (e.id === 'physical-intelligence-pi' ? robotArm : (things[e.kind] ?? picture));

const lock = (x: number, y: number) => pa(`M${x - 2} ${y - 5}v-1.600a2 2 0 0 1 4 0v1.600`, 'sg') + r(x - 3.4, y - 5.4, 6.8, 5.4, 'g', 1);
const coin = (x: number, y: number) => r(x - 7, y - 3.4, 14, 3.4, 'g', 1.6) + `<path d="M${x - 4} ${f1(y - 1.7)}h8" class="cl"/>`;

export const radiusOf = (capability: number | undefined) => 14 + Math.min(1, Math.max(0, (capability ?? 24) / 60)) * 15;
const nodesOf = (R: number) => 8 + Math.round((R - 14) * 0.6);
export const coinsOf = (costIndex: number | undefined) => (costIndex === undefined ? 0 : Math.max(0, Math.min(8, Math.ceil(costIndex / 11) - 1)));

export interface Drawn {
  svg: string;
  /** half width left and right of the middle, and height */
  left: number;
  right: number;
  h: number;
}
/** The exhibit, standing on y = 0. `live` animates the data flow (use it for one large drawing, not for lists). */
export function exhibit(e: Exhibit, { live = false, coins = true }: { live?: boolean; coins?: boolean } = {}): Drawn {
  const llm = e.kind === 'llm';
  const R = radiusOf(e.capability);
  const closed = e.openness === 'closed' || e.openness === 'unknown';
  const inner = llm ? R * 2 : 50;
  const n = nodesOf(R);
  let svg = '';
  let w: number;
  let h: number;
  let right: number;
  if (closed) {
    w = llm ? inner + 14 : 60;
    h = 14 + inner + (llm ? 13 : 9);
    const g = w / 2;
    const pane = `M${f1(-g)} -14V${f1(-h + 9)}a9 9 0 0 1 9 -9h${f1(w - 18)}a9 9 0 0 1 9 9V-14z`;
    svg += pa(pane, 'gls');
    svg += llm ? network(0, -14 - 6 - R, R, n, e.id, live) : `<g transform="translate(0 -14)">${thingOf(e)}</g>`;
    svg += pa(pane, 'rim') + pa(`M${f1(-g + 5)} ${f1(-h + 24)}V${f1(-h + 11)}a6 6 0 0 1 5 -6`, 'shine');
    svg += r(-g - 3, -14, w + 6, 3.4, 'm', 1) + r(-g, -10.6, w, 10.6, 'd', 1) + lock(0, -2.6);
    right = g + 4;
  } else {
    w = llm ? Math.max(32, R * 1.5 + 8) : 54;
    const g = w / 2;
    h = 18 + (llm ? inner - 3 : 50);
    svg += pa(`M${f1(-g)} -18l-9 -6h5l9 6zM${f1(g)} -18l9 -6h-5l-9 6z`, 'd');
    svg += llm ? network(0, -18 - R + 3, R, n, e.id, live) : `<g transform="translate(0 -17)">${thingOf(e)}</g>`;
    svg += r(-g, -18, w, 18, 'b', 1) + pa(`M${f1(-g)} -12h${f1(w)}M${f1(-g)} -6h${f1(w)}`, 'plank') + r(-g - 1, -19, 4, 19, 'd', 0.6) + r(g - 3, -19, 4, 19, 'd', 0.6);
    svg += pa('M-1.700 -15.500h3.400v5h3.800l-5.500 6.500l-5.500 -6.500h3.800z', 'p');
    if (e.openness === 'restricted') svg += pa(`M${f1(g - 5)} -17l2 5`, 'sn') + r(g - 8.5, -12.5, 9, 10.5, 'g', 1) + pa(`M${f1(g - 6.5)} -8.800h5M${f1(g - 6.5)} -5.600h3`, 'cl');
    right = Math.max(g + 9, llm ? R + 4 : 0);
    if (e.openness === 'source') {
      svg += r(g + 5, -30, 23, 30, 'a', 1) + pa(`M${f1(g + 9)} -22l7 -4l8 5l-3 8l-9 1zM${f1(g + 9)} -7h15M${f1(g + 9)} -3.600h9`, 'sp');
      right = g + 30;
    }
  }
  const stack = coins ? coinsOf(e.costIndex) : 0;
  if (stack) {
    svg += times(stack, (i) => coin(right + 10 + (i % 3 === 1 ? 0.7 : i % 3 === 2 ? -0.6 : 0), -i * 4));
    right += 19;
  }
  return { svg, left: Math.max(w / 2 + (closed ? 3 : 9), llm ? R + 4 : 28), right, h };
}

/** Several exhibits side by side on one floor line (viewBox w × 90), spread over the width. */
export function shelf(list: ReadonlyArray<{ exhibit: Exhibit; hue: string }>, w: number, floor = 88): string {
  const drawn = list.map((x) => ({ ...exhibit(x.exhibit, { coins: false }), hue: x.hue }));
  const gap = (w - drawn.reduce((a, d) => a + d.left + d.right, 0)) / (drawn.length + 1);
  let x = 0;
  return drawn
    .map((d) => {
      x += gap + d.left;
      const g = `<g transform="translate(${f1(x)} ${floor})" style="--k: ${d.hue}">${d.svg}</g>`;
      x += d.right;
      return g;
    })
    .join('');
}

/** Card picture: the exhibit centred on a floor line, in a fixed frame so sizes stay comparable between cards. */
export const CARD_BOX = { w: 128, h: 90 } as const;
export function cardArt(e: Exhibit, visitor = false): string {
  const d = exhibit(e);
  const left = d.left + (visitor ? 22 : 0);
  return `<g transform="translate(${f1(CARD_BOX.w / 2 + (left - d.right) / 2)} ${CARD_BOX.h})">${visitor ? person(f1n(-d.left - 13), 0, { top: 'p', skin: 2, hair: 1, arm: 'up' }) : ''}${d.svg}</g>`;
}

// ───────────── page heroes (480 × 122, standing on y = 120) ─────────────
const at = (x: number | string, svg: string, hue?: string, scale = 1) =>
  `<g transform="translate(${x} 120)${scale === 1 ? '' : ` scale(${scale})`}"${hue ? ` style="--k: var(--hue-${hue})"` : ''}>${svg}</g>`;
const board =
  r(8, 34, 74, 50, 'n', 2) + r(11.5, 37.5, 67, 43, 'night', 1) + pa('M19 44v30h52', 'sm') + pa('M22 46c7 19 18 23 47 24', 'sg') + r(42, 84, 4, 34, 'm') + r(31, 117, 26, 3, 'n');

/** /models/: researchers around a large network, with the other kinds of model on show next to it. */
export const labHero =
  board + person(99, 120, { top: 'p', skin: 3, arm: 'up' }) + ci(178, 58, 57, 'halo') + pa('M140 120l13 -11h50l13 11z', 'd') + r(148, 107, 60, 3.4, 'm', 1) +
  network(178, 58, 46, 23, 'models-hall', true) + person(243, 120, { top: 'a', skin: 1, hair: 1, arm: 'out', flip: true }) +
  at(299, exhibit({ id: 'image', kind: 'image', openness: 'closed' }).svg, 'physical-ai') + at(371, exhibit({ id: 'open', kind: 'llm', openness: 'open', capability: 20 }).svg, 'ai-accelerators') +
  at(431, humanoid, 'servers-systems', 1.22) + person(466, 120, { top: 'a', skin: 2, arm: 'up', flip: true });

/** /models/compare/: two models on a balance. */
export const compareHero =
  plant(38, 120) + person(68, 120, { top: 'a', skin: 1, hair: 1, arm: 'up' }) +
  r(226, 22, 5, 90, 'n', 1) + pa('M200 120l10 -10h37l10 10z', 'n') + ci(228.5, 22, 6, 'g') + `<g transform="rotate(-4 228.500 24)">${r(118, 22, 221, 5, 'n', 2.5)}</g>` +
  pa('M121 33L92 84M121 33L150 84M336 17L307 68M336 17L365 68', 'sm') + pa('M84 84h74a37 12 0 0 1 -74 0zM299 68h74a37 12 0 0 1 -74 0z', 'm') +
  `<g style="--k: var(--hue-semi-equipment-materials)">${network(121, 59, 24, 14, 'left-pan', true)}</g><g style="--k: var(--hue-servers-systems)">${network(336, 48, 19, 11, 'right-pan', true)}</g>` +
  r(398, 40, 66, 48, 'n', 2) + r(401.5, 43.5, 59, 41, 'night', 1) +
  times(3, (i) => `<g style="--k: var(--hue-semi-equipment-materials)">${r(408 + i * 17, 79 - [26, 17, 30][i]!, 5.5, [26, 17, 30][i]!, 'a')}</g><g style="--k: var(--hue-servers-systems)">${r(414.5 + i * 17, 79 - [21, 24, 22][i]!, 5.5, [21, 24, 22][i]!, 'a')}</g>`) +
  r(429, 88, 4, 30, 'm') + r(418, 117, 26, 3, 'n') + person(388, 120, { top: 'p', skin: 3, arm: 'up' });

/**
 * Family page: the current flagship large, earlier generations smaller behind it, a researcher beside it. The band is
 * tall there (it holds the summary), so this frame is narrower and higher than the other heroes; the floor stays at y = 120.
 */
export const FAMILY_BOX = '0 -38 300 160';
export function familyHero(e: Exhibit, generations: number): string {
  const main = exhibit(e, { live: true });
  const scale = Math.min(1.75, 146 / main.h);
  const x = 300 - 40 - main.right * scale;
  let edge = x - main.left * scale - 10;
  const past: string[] = [];
  for (let i = 0; i < Math.min(3, generations - 1); i++) {
    const k = [0.62, 0.42, 0.24][i]!;
    const small = exhibit({ ...e, capability: e.kind === 'llm' ? (e.capability ?? 24) * k : undefined }, { coins: false });
    const s = e.kind === 'llm' ? [1.02, 0.86, 0.7][i]! : [0.94, 0.72, 0.54][i]!;
    const width = (small.left + small.right) * s;
    if (edge - width < 0) break;
    past.push(at(f1(edge - small.right * s), small.svg, undefined, s));
    edge -= width + 8;
  }
  return past.join('') + at(f1(x), main.svg, undefined, f2(scale)) + `<g transform="translate(281 120) scale(1.35)">${person(0, 0, { top: 'p', skin: 2, arm: 'up', flip: true })}</g>` + (edge > 40 ? plant(18, 120) : '');
}
const f1n = (n: number) => Math.round(n * 10) / 10;
const f2 = (n: number) => Math.round(n * 100) / 100;

// ───────────── how to read the pictures (three keys, 200 × 74, standing on y = 72) ─────────────
const row = (list: Array<[number, Exhibit]>) => list.map(([x, e]) => `<g transform="translate(${x} 72)">${exhibit(e, { coins: false }).svg}</g>`).join('');
const pile = (x: number, n: number) => times(n, (i) => coin(x + (i % 3 === 1 ? 0.7 : i % 3 === 2 ? -0.6 : 0), 72 - i * 4));
const ball = (x: number, c: number) => network(x, 72 - radiusOf(c), radiusOf(c), nodesOf(radiusOf(c)), `key-${c}`);
export const KEYS = {
  capability: ball(24, 4) + ball(80, 30) + ball(152, 60),
  cost: pile(40, 1) + pile(80, 3) + pile(120, 5) + pile(160, 8),
  openness: row([
    [27, { id: 'k1', kind: 'llm', openness: 'closed', capability: 10 }],
    [88, { id: 'k2', kind: 'llm', openness: 'open', capability: 10 }],
    [146, { id: 'k3', kind: 'llm', openness: 'source', capability: 10 }],
  ]),
};
