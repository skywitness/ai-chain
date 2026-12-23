// Data, drawings and geometry for the 嵌入向量空間 plate (art/embedding-space.astro).
//
// semantic: an atlas of meaning. Every topic is an island, every word a town; steps move and enlarge islands (PLACE).
// rag:      the same kind of map as a vector database, holding 48 slips cut from six documents.
//
// All vectors and similarities are illustrative (示意). They were computed once from the 16-dimensional demo vectors of
// the former 3D scene (cosine similarity on centred vectors) and are kept here as plain numbers.
import { ci, pa, person, r, times } from './draw';

type Pt = readonly [number, number];
type Box = readonly [x: number, y: number, w: number, h: number];
const f1 = (n: number) => Math.round(n * 10) / 10;

// ───────────── island outlines ─────────────

/** Closed smooth curve through points (Catmull-Rom as cubic Béziers, integer coordinates). */
const smoothClosed = (p: Pt[]) => {
  const at = (i: number) => p[(i + p.length) % p.length]!;
  const seg = p.map((_, i) => {
    const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    return `C${[b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6, c[0] - (d[0] - b[0]) / 6, c[1] - (d[1] - b[1]) / 6, c[0], c[1]].map(Math.round).join(' ')}`;
  });
  return `M${Math.round(p[0]![0])} ${Math.round(p[0]![1])}${seg.join('')}z`;
};

/** An island hugging its contents: how far each ray from the centre must reach to clear every padded box, smoothed. */
export function coast(boxes: Box[], pad: number, seed = 0): string {
  const x0 = Math.min(...boxes.map((b) => b[0]));
  const x1 = Math.max(...boxes.map((b) => b[0] + b[2]));
  const y0 = Math.min(...boxes.map((b) => b[1]));
  const y1 = Math.max(...boxes.map((b) => b[1] + b[3]));
  const c: Pt = [(x0 + x1) / 2, (y0 + y1) / 2];
  const N = 72;
  const reach = Array.from({ length: N }, (_, i) => {
    const t = (i / N) * Math.PI * 2;
    const d: Pt = [Math.cos(t), Math.sin(t)];
    let far = Math.min(x1 - x0, y1 - y0) * 0.36;
    for (const [bx, by, bw, bh] of boxes) {
      let lo = -Infinity;
      let hi = Infinity;
      for (const [o, v, a, b] of [[c[0], d[0], bx - pad, bx + bw + pad], [c[1], d[1], by - pad, by + bh + pad]] as const) {
        const s = Math.abs(v) < 1e-6 ? 1e-6 : v;
        lo = Math.max(lo, Math.min((a - o) / s, (b - o) / s));
        hi = Math.min(hi, Math.max((a - o) / s, (b - o) / s));
      }
      if (hi >= lo && hi > far) far = hi;
    }
    return far;
  });
  const around = (i: number, k: number) => reach[(i + k + N) % N]!;
  const soft = reach.map((v, i) => {
    let s = 0;
    let w = 0;
    for (let k = -5; k <= 5; k++) {
      const g = Math.exp(-(k * k) / 12);
      s += g * around(i, k);
      w += g;
    }
    return Math.max(s / w, v * 0.93);
  });
  const pts: Pt[] = [];
  for (let i = 0; i < N; i += 4) {
    const t = (i / N) * Math.PI * 2;
    const k = soft[i]! * (1 + 0.022 * Math.sin(i * 1.7 + seed));
    pts.push([c[0] + Math.cos(t) * k, c[1] + Math.sin(t) * k]);
  }
  return smoothClosed(pts);
}

// ───────────── drawings (origin = where the thing stands) ─────────────

const at = (x: number, y: number, s: number, g: string, k = '') => `<g transform="translate(${x} ${y}) scale(${s})"${k ? ` style="--k:var(--hue-${k})"` : ''}>${g}</g>`;

/** Sitting cat or tiger: one drawing, two coats, because their vectors are nearly the same too. About 60 × 84. */
const feline = (tiger = false) => {
  const coat = tiger ? 'a' : 'p';
  return (
    `<path d="M15 -7c16 3 22 -9 15 -23" class="${tiger ? 'sa' : 'sp'}" style="stroke-width:8"/>` +
    (tiger ? pa('M25 -9l5 5M29 -17l7 0', 'sn') : `<path d="M31 -24q1 -3 -1 -6" class="sk2" style="stroke-width:8"/>`) +
    pa('M-20 0c-5 -24 4 -44 20 -44s25 20 20 44z', coat) +
    (tiger ? pa('M-9 0c-2 -14 2 -24 9 -24s11 10 9 24z', 'p') + pa('M-19 -22l8 2M-20 -13l7 1M19 -22l-8 2M20 -13l-7 1', 'sn') : pa('M8 -42c9 5 14 18 13 32c-8 -4 -12 -18 -13 -32z', 'k2')) +
    pa('M0 0v-11', 'sm') +
    (tiger
      ? ci(-15, -76, 6.5, coat) + ci(15, -76, 6.5, coat) + ci(-15, -76, 3, 'n') + ci(15, -76, 3, 'n')
      : pa('M-20 -62l-1 -23l16 10z', 'k2') + pa('M20 -62l1 -23l-16 10z', coat) + pa('M-16.5 -72l-.5 -7l5 3.5zM16.5 -72l.5 -7l-5 3.5z', 'k1')) +
    pa('M-22 -59c0 -13 9 -19 22 -19s22 6 22 19s-9 18 -22 18s-22 -5 -22 -18z', coat) +
    (tiger
      ? pa('M0 -78v8M-7 -77l1.5 6M7 -77l-1.5 6M-21.5 -62l7 1.5M-21 -54l6 0M21.5 -62l-7 1.5M21 -54l-6 0', 'sn') + `<ellipse cx="0" cy="-49" rx="10" ry="7" class="p"/>`
      : pa('M-22 -59c0 -12 8 -18 18 -19c1 8 -3 18 -10 21c-3 1 -6 0 -8 -2z', 'k2')) +
    ci(-9, -60, 2.7, 'n') + ci(9, -60, 2.7, 'n') + pa('M-3 -53.5h6l-3 3.6z', 'n') +
    `<path d="M0 -50v2c-1 3 -5 3 -6 .5M0 -48c1 3 5 3 6 .5M-15 -51l-11 -2M-15 -48l-10 2M15 -51l11 -2M15 -48l10 2" class="sn" style="stroke-width:1.3"/>`
  );
};
const happy = () =>
  ci(0, -29, 29, 'g') + `<path d="M-16 -34q5 -7 10 0M6 -34q5 -7 10 0" class="sn" style="stroke-width:3.2"/>` + pa('M-15 -24h30a15 14 0 0 1 -30 0z', 'n') + pa('M-8 -13.5a10 6 0 0 1 16 0a15 14 0 0 1 -16 0z', 'a');
const sad = () =>
  ci(0, -29, 29, 'b') + ci(-10, -32, 3.2, 'n') + ci(10, -32, 3.2, 'n') + `<path d="M-17 -41l9 -4M17 -41l-9 -4M-9 -12q9 -9 18 0" class="sn" style="stroke-width:3.2"/>` + `<path d="M13 -26c5 6 6 9 6 12a6 6 0 0 1 -12 0c0 -3 2 -7 6 -12z" style="fill:var(--art-cold)"/>`;
const noodles = () =>
  pa('M14 -44L52 -88M22 -42L62 -80', 'sm') +
  pa('M-52 -40h104c0 24 -16 40 -36 40h-32c-20 0 -36 -16 -36 -40z', 'a') + r(-19, -3, 38, 6, 'd', 2) + pa('M-50 -30h100l-2.5 8h-95z', 'p') +
  `<ellipse cx="0" cy="-40" rx="52" ry="12" class="d"/><ellipse cx="0" cy="-40" rx="46" ry="9" class="k3"/>` +
  `<path d="M-40 -40q8 -8 16 0t16 0t16 0M-32 -36q8 -6 16 0t16 0t16 0M-22 -44q8 -5 14 0" class="sg" style="stroke-width:3.4"/>` +
  r(14, -49, 17, 9, 'd', 3) + r(24, -43, 15, 8, 'd', 3) + ci(-12, -46, 2.6, 'leaf') + ci(-3, -41, 2.6, 'leaf') + ci(-28, -43, 2.6, 'leaf') + ci(8, -36, 2.6, 'leaf') +
  `<path class="puff sp" d="M-26 -58q-7 -8 0 -16t0 -16M-6 -60q-7 -8 0 -16t0 -16" style="stroke-width:4"/>`;
const milkTea = () =>
  `<path d="M3 -52l8 -34" class="sa" style="stroke-width:6"/>` + pa('M-20 -60h40l-6 60h-28z', 'p') + pa('M-18 -46h36l-4.6 46h-26.8z', 'k2') +
  times(7, (i) => ci([-9, -1, 7, -5, 3, 9, -10][i]!, [-5, -5, -5, -12, -12, -13, -13][i]!, 3.4, 'n')) + pa('M-23 -64h46v6h-46z', 'a') + r(-12, -36, 24, 13, 'p', 3);
const whale = () =>
  pa('M-44 -16c0 -22 22 -30 42 -26c20 4 24 16 38 12l2 -14l8 8l12 -2c-1 14 -10 22 -22 24c-8 14 -24 18 -44 16c-22 -2 -36 -6 -36 -18z', 'a') + pa('M-42 -8c14 8 34 8 52 6c-8 6 -20 7 -30 6c-12 -1 -20 -5 -22 -12z', 'p') + ci(-26, -20, 2.6, 'n') +
  `<path d="M-14 -44v-8M-14 -54q-10 -8 -14 2M-14 -54q10 -8 14 2" class="cold"/>`;
const crown = pa('M-6.5 -31.5l-1.5 -8.5l4.4 3.4l3.6 -5.6l3.6 5.6l4.4 -3.4l-1.5 8.5z', 'g');
const skirt = (c: string) => pa('M-5 -14h10l5 12h-20z', c);
const man = person(0, 0, { top: 'b', skin: 1 });
const woman = person(0, 0, { top: 'b', skin: 1, hair: 1 }) + skirt('b');
const king = pa('M-6 -23h12l6 23h-24z', 'd') + person(0, 0, { top: 'a', skin: 1 }) + crown;
const queen = pa('M-6 -23h12l6 23h-24z', 'd') + person(0, 0, { top: 'a', skin: 1, hair: 1 }) + skirt('a') + crown;
const taipei101 = () =>
  pa('M-17 0l4 -20h26l4 20z', 'a') + times(8, (i) => pa(`M-8 ${-20 - i * 7.6}h16l3 -6.6h-22z`, i % 2 ? 'a' : 'b')) + r(-7, -87, 14, 7, 'a') + r(-4, -92, 8, 5, 'b') + pa('M0 -92v-15', 'sa') + r(-5, -8, 10, 8, 'p');
const tokyoTower = () =>
  pa('M-22 0c10 -18 15 -40 18 -70h8c3 30 8 52 18 70h-9c-4 -13 -8 -18 -13 -18s-9 5 -13 18z', 'a') + pa('M0 -70v-26', 'sa') + r(-11, -36, 22, 6, 'p', 1) + r(-6, -66, 12, 4.5, 'p', 1) + pa('M-8 -42l13 -14M8 -42l-13 -14M-13 -18l19 -11M13 -18l-19 -11', 'sp');
const gpu = () =>
  pa('M-34 -70v-8M-20 -70v-8M-6 -70v-8M8 -70v-8M22 -70v-8M36 -70v-8M-34 0v8M-20 0v8M-6 0v8M8 0v8M22 0v8M36 0v8M-46 -58h-8M-46 -46h-8M-46 -34h-8M-46 -22h-8M-46 -10h-8M46 -58h8M46 -46h8M46 -34h8M46 -22h8M46 -10h8', 'sm') +
  r(-46, -70, 92, 70, 'n', 5) + r(-40, -64, 80, 58, 'c', 2) + times(3, (i) => r(-37, -61 + i * 18.4, 14, 15, 'd', 1) + r(23, -61 + i * 18.4, 14, 15, 'd', 1)) + r(-20, -61, 40, 52, 'a', 2) +
  times(4, (i) => times(3, (j) => r(-17 + j * 12, -58 + i * 12, 10, 9.5, (i + j) % 2 ? 'b' : 'p', 1))) + r(-5, -40, 10, 9.5, 'g', 1);
const dimm = () =>
  pa('M-68 -46h136v18a5 5 0 0 0 0 10v18h-62v-5h-10v5h-64v-18a5 5 0 0 0 0 -10z', 'a') + times(6, (i) => r(-61 + i * 21, -40, 16, 22, 'n', 1.5) + r(-58 + i * 21, -36, 10, 2, 'b')) + times(15, (i) => (i === 7 ? '' : r(-64 + i * 8.7, -9, 5, 9, 'g')));

// Outlines of Taiwan and Japan: Natural Earth 1:10m (world-atlas), Mercator, simplified.
const TAIWAN = 'M51 9l-2 5 2 5-7 13-5 25-11 17-3 16-3-1-2-9-8-8-3-12-2 0 3-19 20-34 10-3 0-3 3-1 3 4 5 1 1 2 2 1z';
const JAPAN = 'M27 78l-6 1-1 3-2-1-4 0 0-3 2 0 9-8 12-1 0 2 2 0 6-8 0-4 3-1-2 3 2 2 7-4 6-10 2-7-2-2 3-9 2 3 2 0 1-2-2 0 0-2 3 0 0 6 2 3 1 5-2 8-3 1 0 7-3 6 2 4-3 4-3 1 1-5-1 3-3 0-2 4 0-3-3 3-7 0 2-1-2 0-1-2-1 2 2 3-3 1-3 5-4-3 2-6-5 0zM18 91l-2 7-4 2 1-4-1 3-3-2 3-8-2-3 1 3-4 1 0-3 2 1-3-3 8-4 1 2 3 0-1 3 3 2zM93 16l-10 4-3 7-8-5-4 2-3-2-1 2 5 4-3-1-2 4-3-7 2-3 2-5 4 2 1-1 2-10-1-5 2-2 9 11 6 1 3-3 0 8zM34 82l-3 4-2-2-3 1-1 4-2 0-1-4-3 0 5-5 4 1 2-3 4 1z';

// ───────────── the islands ─────────────

/** [text, x, y, label side, 1 = also shown on phones, 2 = the words a step is about] */
type Word = readonly [string, number, number, 'r' | 'l' | 'b', (0 | 1 | 2)?];
interface IsleSpec {
  id: string;
  name: string;
  hotspot: string;
  hue: string;
  size: Pt;
  title: Pt;
  words: Word[];
  /** Drawings and the boxes the coastline has to clear. */
  art: string;
  boxes: Box[];
  /** Drawn on the water, beside the island. */
  sea?: string;
}

const SPECS: IsleSpec[] = [
  {
    id: 'chips', name: '晶片', hotspot: 'cluster-chips', hue: 'ai-accelerators', size: [290, 268], title: [172, 48],
    art: at(98, 94, 0.92, gpu()),
    boxes: [[46, 22, 104, 80], [30, 106, 142, 156]],
    words: [
      ['GPU', 102, 184, 'r', 2], ['加速器', 126, 148, 'r', 2], ['NPU', 58, 164, 'l', 2], ['CPU', 74, 222, 'l', 2], ['處理器', 128, 222, 'r', 2],
      ['電晶體', 168, 84, 'r', 1], ['EUV', 222, 112, 'r'], ['晶圓', 212, 146, 'r', 1], ['製程', 230, 182, 'r'], ['封裝', 218, 218, 'r', 1],
    ],
  },
  {
    id: 'memory', name: '記憶體', hotspot: 'cluster-memory', hue: 'memory-storage', size: [230, 250], title: [30, 50],
    art: at(112, 172, 0.98, dimm()),
    boxes: [[44, 126, 136, 46]],
    words: [
      ['HBM', 132, 46, 'r', 2], ['DRAM', 144, 80, 'r', 1], ['SRAM', 40, 86, 'r'], ['快取', 60, 110, 'r'],
      ['頻寬', 38, 198, 'r', 1], ['NAND', 138, 196, 'r'], ['固態硬碟', 92, 226, 'r', 1],
    ],
  },
  {
    id: 'food', name: '食物', hotspot: 'cluster-food', hue: 'energy-power', size: [280, 220], title: [38, 50],
    art: at(104, 152, 0.98, noodles()) + at(196, 152, 0.98, milkTea()),
    boxes: [[52, 56, 116, 98], [174, 66, 46, 88]],
    words: [
      ['牛肉麵', 82, 172, 'r', 2], ['珍珠奶茶', 176, 172, 'r', 1], ['小籠包', 34, 200, 'r', 1], ['滷肉飯', 124, 200, 'r'], ['拉麵', 116, 34, 'r'], ['壽司', 178, 44, 'r'], ['咖啡', 226, 124, 'r'],
    ],
  },
  {
    id: 'animals', name: '動物', hotspot: 'cluster-animals', hue: 'foundation-models', size: [310, 262], title: [40, 52],
    art: at(82, 160, 1.12, `<g id="es-tiger" class="art">${feline(true)}</g>`, 'energy-power') + at(160, 160, 0.92, `<g id="es-cat" class="art">${feline()}</g>`),
    boxes: [[50, 66, 72, 96], [136, 82, 52, 80]],
    words: [
      ['老虎', 82, 168, 'b', 2], ['貓', 160, 168, 'b', 2], ['狗', 206, 150, 'r', 1], ['獅子', 34, 212, 'r'], ['熊', 126, 42, 'r'], ['狼', 202, 108, 'r'], ['鳥', 184, 60, 'r', 1],
      ['大象', 246, 80, 'r', 1], ['兔子', 118, 218, 'r', 1], ['馬', 252, 122, 'r'], ['鯨魚', 214, 192, 'r'],
    ],
    sea: at(262, 256, 0.82, whale(), 'servers-systems'),
  },
  {
    id: 'geo', name: '國家與城市', hotspot: 'cluster-geo', hue: 'servers-systems', size: [238, 318], title: [62, 187],
    art:
      at(70, 108, 0.9, taipei101(), 'cloud-neocloud') + at(172, 108, 0.88, tokyoTower(), 'foundry-packaging') +
      `<path d="${TAIWAN}" class="b" transform="translate(12 218) scale(.72)"/><path d="${JAPAN}" class="b" transform="translate(148 196) scale(.8)"/>`,
    boxes: [[50, 12, 40, 96], [150, 20, 44, 88], [16, 216, 38, 66], [152, 196, 70, 76]],
    words: [
      ['台北', 70, 114, 'r', 2], ['東京', 172, 114, 'r', 2], ['台灣', 54, 270, 'r', 2], ['日本', 164, 262, 'b', 2],
      ['首爾', 118, 70, 'b'], ['新竹', 30, 144, 'r'], ['大阪', 186, 142, 'r'], ['韓國', 110, 226, 'b'], ['高雄', 92, 150, 'r'],
    ],
  },
  {
    id: 'people', name: '人物', hotspot: 'cluster-people', hue: 'eda-ip-design', size: [216, 318], title: [88, 172],
    art: at(52, 98, 1.75, king) + at(168, 84, 1.75, queen) + at(44, 240, 1.75, man) + at(152, 234, 1.75, woman),
    boxes: [[32, 24, 40, 74], [148, 10, 40, 74], [28, 180, 32, 60], [134, 174, 36, 60]],
    words: [
      ['國王', 52, 104, 'b', 2], ['女王', 168, 90, 'r', 2], ['男人', 44, 246, 'b', 2], ['女人', 152, 240, 'b', 2],
      ['王子', 24, 150, 'r'], ['公主', 132, 144, 'r'], ['男孩', 22, 292, 'r'], ['女孩', 130, 286, 'r'],
    ],
  },
  {
    id: 'emotions', name: '情緒', hotspot: 'cluster-emotions', hue: 'physical-ai', size: [200, 262], title: [112, 48],
    art: at(62, 90, 0.98, `<g id="es-happy" class="art">${happy()}</g>`) + at(130, 218, 0.9, sad(), 'servers-systems'),
    boxes: [[32, 32, 60, 60], [102, 164, 56, 56]],
    words: [
      ['快樂', 62, 98, 'b', 2], ['開心', 104, 90, 'r', 1], ['興奮', 126, 68, 'r'], ['平靜', 32, 142, 'r'], ['憤怒', 116, 134, 'r', 1], ['焦慮', 40, 174, 'r'], ['失望', 44, 206, 'r'], ['悲傷', 130, 226, 'b', 1],
    ],
  },
];

const em = (t: string) => [...t].reduce((s, c) => s + (c.charCodeAt(0) > 0x2e7f ? 1 : 0.62), 0);
const labelBox = ([t, x, y, side]: Word, fs: number): Box => {
  const w = em(t) * fs;
  return side === 'r' ? [x - 4, y - fs / 2, w + 13, fs] : side === 'l' ? [x - w - 9, y - fs / 2, w + 13, fs] : [x - w / 2, y - 4, w, fs + 12];
};

export interface Isle extends IsleSpec {
  shape: string;
  /** One round-capped dot path per word group. */
  dots: { rest: string; minor: string; hi: string };
}
export const ISLES: Isle[] = SPECS.map((s, i) => ({
  ...s,
  shape: coast([...s.boxes, [s.title[0], s.title[1] - 20, em(s.name) * 21, 22], ...s.words.map((w) => labelBox(w, w[4] === 2 ? 17 : 15))], 14, i * 1.3),
  dots: {
    rest: s.words.filter((w) => w[4] === 1).map((w) => `M${w[1]} ${w[2]}h0`).join(''),
    minor: s.words.filter((w) => !w[4]).map((w) => `M${w[1]} ${w[2]}h0`).join(''),
    hi: s.words.filter((w) => w[4] === 2).map((w) => `M${w[1]} ${w[2]}h0`).join(''),
  },
}));
/** Text attributes for a word label. */
export const label = ([, x, y, side]: Word) =>
  side === 'r' ? { x: x + 8, y } : side === 'l' ? { x: x - 8, y, 'text-anchor': 'end' } : { x, y: y + 5, dy: '.6em', 'text-anchor': 'middle' };

// ───────────── where the islands lie, per step ─────────────

export const STAGE: Record<'wide' | 'phone', Pt> = { wide: [900, 560], phone: [350, 656] };
/** island → [x, y, width, word size in px at the reference width] in stage units; an island missing from a step is under water. */
type Place = Record<string, readonly [number, number, number, number]>;
const PLACE: Record<'wide' | 'phone', Record<number, Place>> = {
  wide: {
    0: {
      chips: [2, 6, 290, 15.2], memory: [14, 302, 230, 15.2], food: [302, 2, 276, 15.2], animals: [584, 2, 308, 15.2],
      geo: [252, 238, 236, 15.2], people: [497, 246, 204, 15.2], emotions: [702, 292, 192, 15.2],
    },
    1: { animals: [2, 0, 330, 15.2], emotions: [50, 292, 206, 15.2] },
    2: { chips: [8, 10, 580, 17] },
    3: { people: [62, 12, 312, 19], geo: [512, 12, 312, 19] },
  },
  phone: {
    0: {
      chips: [0, 4, 180, 11.5], food: [184, 0, 164, 11.5], animals: [174, 134, 174, 11.5], memory: [4, 184, 164, 11.5],
      geo: [2, 376, 178, 11.5], people: [192, 288, 140, 11.5], emotions: [206, 494, 122, 11.5],
    },
    1: { animals: [0, 0, 206, 12], emotions: [208, 6, 138, 12] },
    2: { chips: [6, 0, 338, 13] },
    3: { people: [2, 10, 198, 13], geo: [2, 334, 198, 13] },
  },
};

const pct = (n: number, of: number) => `${f1((n / of) * 1000) / 10}%`;
const placeCss = (mode: 'wide' | 'phone') => {
  const [w, h] = STAGE[mode];
  return Object.entries(PLACE[mode])
    .map(([step, isles]) =>
      ISLES.map((s) => {
        const p = isles[s.id];
        const sel = `ai-plate[data-step='${step}'] .es__isle--${s.id}`;
        if (!p) return `${sel}{opacity:0;visibility:hidden}`;
        const k = p[2] / s.size[0]; // stage units per drawing unit
        return `${sel}{left:${pct(p[0], w)};top:${pct(p[1], h)};width:${pct(p[2], w)};--f:${f1(p[3] / k)}px}`;
      }).join(''),
    )
    .join('');
};
export const PLACE_CSS = `@layer components{${placeCss('wide')}@container plate (max-width: 44rem){${placeCss('phone')}}}`;

// ───────────── step 1: a word is a list of numbers ─────────────

const CAT = [3.18, -1.26, 0.9, -0.19, -1.01, -0.85, -0.7, 0.83, -0.52, 0.64, -0.08, -0.32, -0.64, 0.43, -0.87, -0.47];
const TIGER = [3.02, -1.05, 0.7, -0.51, -0.79, -1.64, -0.67, 0.9, -0.63, 0.38, -0.64, -0.35, -0.8, 0.24, -0.8, -0.54];
const HAPPY = [2.58, 1.43, -0.51, -0.66, -1.11, -0.53, -0.97, -0.53, 1.23, -0.14, -1.37, -0.12, 0.62, 0.36, -0.27, -0.56];
export const QUERY = [-0.08, 0.95, 0.88, -0.33, -1.15, -0.71, 0.16, -0.18, 0, -0.89, -0.37, -0.49, -0.4, -0.4, -0.39, 0.03];
/** Bars up and down from the zero line, on a square-root scale so that small values stay readable. Pitch 20, bar 13. */
const bar = (v: number, h: number) => f1(-Math.sign(v) * Math.sqrt(Math.abs(v) / 3.2) * h);
export const bars = (v: number[], h: number, pitch = 20, w = 13) => v.map((n, i) => `M${f1(i * pitch + (pitch - w) / 2)} 0h${w}v${bar(n, h)}h-${w}z`).join('');
export const ticks = (v: number[], h: number, pitch = 20, w = 13) => v.map((n, i) => `M${i * pitch + 1} ${bar(n, h)}h${w + 5}`).join('');
/** `art` points at the drawing on the map; its own class "art" keeps the colour classes working inside <use>. */
export const VECTORS = [
  { word: '貓', art: '#es-cat', k: 'foundation-models', v: CAT },
  { word: '老虎', art: '#es-tiger', k: 'energy-power', v: TIGER, sim: 0.96 },
  { word: '快樂', art: '#es-happy', k: 'physical-ai', v: HAPPY, sim: 0.44 },
];
export { CAT };

// ───────────── step 2: nearest neighbours of GPU ─────────────

export const NEAR = [
  { word: '加速器', sim: 0.98 },
  { word: '處理器', sim: 0.98 },
  { word: 'NPU', sim: 0.97 },
  { word: 'CPU', sim: 0.95 },
  { word: 'HBM', sim: 0.61, far: true },
  { word: '牛肉麵', sim: 0.13, far: true },
];

// ───────────── step 3: arrows ─────────────

/** Arrow from a to b, stopping `gap` short of b; the shaft is a line, the head a filled path. */
export const arrow = (a: Pt, b: Pt, gap = 7, head = 11) => {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const [ux, uy] = [(b[0] - a[0]) / l, (b[1] - a[1]) / l];
  const tip: Pt = [b[0] - ux * gap, b[1] - uy * gap];
  const base: Pt = [tip[0] - ux * head, tip[1] - uy * head];
  const start: Pt = [a[0] + ux * gap, a[1] + uy * gap];
  const n = head * 0.62;
  return {
    shaft: `M${f1(start[0])} ${f1(start[1])}L${f1(base[0])} ${f1(base[1])}`,
    head: `M${f1(tip[0])} ${f1(tip[1])}L${f1(base[0] - uy * n)} ${f1(base[1] + ux * n)}L${f1(base[0] + uy * n)} ${f1(base[1] - ux * n)}z`,
  };
};
export const SUMS = [
  { isle: 'people', from: '男人', to: '女人', a: '國王', minus: '男人', plus: '女人', eq: '女王', sim: 0.97, notes: [[98, 234, 'middle'], [107, 92, 'middle']] as const, v: [[44, 246], [152, 240]] as Pt[], w: [[52, 104], [160, 98]] as Pt[] },
  { isle: 'geo', from: '日本', to: '東京', a: '東京', minus: '日本', plus: '台灣', eq: '台北', sim: 0.94, notes: [[160, 206, 'end'], [68, 186, 'start']] as const, v: [[164, 262], [172, 114]] as Pt[], w: [[54, 270], [62, 122]] as Pt[] },
];

// ───────────── rag: documents, slips, the database map ─────────────

export const QUESTION = 'HBM 和 GPU 怎麼封裝在一起？';
/** Slip centres: 8 per document; the slips that will be retrieved come first (rank 1–4). */
interface DocSpec {
  id: string;
  tag: string;
  hue: string;
  name: Pt;
  slips: Pt[];
}
export const DOCS: DocSpec[] = [
  { id: 'hbm', tag: 'HBM', hue: 'memory-storage', name: [206, 48], slips: [[176, 184], [226, 178], [176, 78], [214, 76], [252, 90], [166, 112], [206, 114], [246, 126]] },
  { id: 'packaging', tag: '先進封裝', hue: 'foundry-packaging', name: [208, 462], slips: [[182, 306], [232, 300], [158, 358], [254, 344], [206, 364], [172, 398], [244, 386], [210, 420]] },
  { id: 'cooling', tag: '散熱', hue: 'datacenter-infra', name: [66, 66], slips: [[36, 96], [76, 92], [112, 104], [26, 130], [66, 128], [104, 142], [46, 164], [84, 176]] },
  { id: 'euv', tag: 'EUV 微影', hue: 'semi-equipment-materials', name: [338, 96], slips: [[310, 126], [350, 122], [382, 148], [308, 162], [346, 158], [326, 196], [364, 188], [350, 222]] },
  { id: 'network', tag: '網路', hue: 'networking-optics', name: [70, 316], slips: [[42, 346], [82, 342], [28, 382], [68, 378], [108, 368], [44, 418], [82, 416], [120, 404]] },
  { id: 'training', tag: '模型訓練', hue: 'devtools-data-mlops', name: [338, 288], slips: [[312, 318], [352, 314], [380, 342], [310, 354], [348, 350], [324, 388], [364, 382], [344, 420]] },
];
const SW = 30;
const SH = 21;
export const slipPath = (p: Pt[], w = SW, h = SH) => p.map(([x, y]) => `M${x - w / 2} ${y - h / 2}h${w}v${h}h-${w}z`).join('');
export const slipLines = (p: Pt[]) => p.map(([x, y]) => `M${x - 10} ${y - 5}h20M${x - 10} ${y}h15M${x - 10} ${y + 5}h18`).join('');
export const docCoast = (d: DocSpec, i: number) => coast([...d.slips.map(([x, y]) => [x - 15, y - 10, 30, 21] as Box), [d.name[0] - em(d.tag) * 9, d.name[1] - 15, em(d.tag) * 18, 20]], 11, i);
export const Q: Pt = [202, 243];
/** Retrieved slips in rank order: text from the documents, similarity to the question. */
export const TOP = [
  { doc: 1, at: DOCS[1]!.slips[0]!, text: 'CoWoS 把 GPU 與 HBM 並排放在矽中介層上', short: 'CoWoS 並排', sim: 0.89 },
  { doc: 0, at: DOCS[0]!.slips[0]!, text: 'HBM 緊鄰 GPU 擺放，縮短訊號傳輸距離', short: 'HBM 緊鄰 GPU', sim: 0.86 },
  { doc: 1, at: DOCS[1]!.slips[1]!, text: '矽中介層內的細密線路連接 GPU 與 HBM', short: '中介層線路', sim: 0.82 },
  { doc: 0, at: DOCS[0]!.slips[1]!, text: 'HBM 由多層 DRAM 晶粒垂直堆疊而成', short: 'DRAM 堆疊', sim: 0.8 },
];

/** Six bound documents on a shelf, 170 × 78. */
export const shelf = () =>
  DOCS.map((d, i) => `<g style="--k:var(--hue-${d.hue})">${r(8 + i * 26, 12 + ((i * 7) % 11), 22, 56 - ((i * 7) % 11), 'a', 2)}${r(12 + i * 26, 22 + ((i * 7) % 11), 14, 10, 'p', 1)}${r(8 + i * 26, 58, 22, 3, 'd')}</g>`).join('') + r(0, 68, 172, 7, 'n', 2);
/** The embedding model: text goes in at top and bottom, a list of 16 numbers comes out on the right. 232 × 134. */
export const machine = () =>
  pa('M76 0h52l-10 14h-32zM76 134h52l-10 -14h-32z', 'm') + r(4, 12, 212, 110, 'n', 10) + r(14, 22, 76, 68, 'night', 4) +
  pa('M26 38L52 34L78 46M26 38L52 56L78 46M26 56L52 34M26 56L52 56M26 74L52 56M26 74L52 78L78 66M52 56L78 66M52 34L78 66', 'sa') + ci(26, 38, 4.5, 'b') + ci(26, 56, 4.5, 'b') + ci(26, 74, 4.5, 'b') + ci(52, 34, 4.5, 'p') + ci(52, 56, 4.5, 'p') + ci(52, 78, 4.5, 'p') + ci(78, 46, 5, 'g') + ci(78, 66, 5, 'g') +
  r(98, 22, 108, 68, 'night', 4) + `<path d="${bars(QUERY, 38, 6.2, 4.4)}" transform="translate(102.5 56)" class="g"/>` + r(216, 57, 14, 20, 'm', 2);
export const robot = () =>
  pa('M0 -44v-8', 'sm') + `<circle cx="0" cy="-54" r="3.5" class="g pulse"/>` + r(-24, -44, 48, 36, 'p', 12) + r(-18, -37, 36, 18, 'night', 8) + ci(-8, -28, 3.4, 'g') + ci(8, -28, 3.4, 'g') + pa('M-5 -14h10', 'sm') + r(-29, -33, 5, 14, 'a', 2) + r(24, -33, 5, 14, 'a', 2) + pa('M-16 -5h32l5 13h-42z', 'a') + r(-7, -8, 14, 4, 'm');
export const asker = () => person(0, 0, { top: 'a', skin: 1, hair: 1, arm: 'up' });
