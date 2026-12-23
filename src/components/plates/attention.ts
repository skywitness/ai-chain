// Data, geometry and small drawings for the attention plate (art/attention.astro).
// All weights, probabilities, scores and vector values are illustrative (示意); they are the numbers of the former
// 3D scene, designed so that each head shows a pattern real models are known to learn.
import { ci, pa, person, r, times } from './draw';

/** Places a sprite (see `sprites`); `u` is the id prefix of the embed. */
export const use = (u: string, id: string, transform = '') => `<use href="#${u}-${id}"${transform ? ` transform="${transform}"` : ''}/>`;
const n1 = (v: number) => Math.round(v * 10) / 10;
export const pct = (v: number): string => `${Math.round(v * 100)}%`;

// ───────────── the cast: one sentence, six tokens ─────────────
export interface Tok {
  text: string;
  /** Made-up vocabulary number (示意). */
  id: number;
  /** Characters of paper the token takes up (step 切成 Token). */
  em: number;
}
export const TOKENS: readonly Tok[] = [
  { text: '台積電', id: 48213, em: 3 },
  { text: '為', id: 5410, em: 1.3 },
  { text: '輝達', id: 77102, em: 2 },
  { text: '生產', id: 9351, em: 2 },
  { text: 'AI', id: 15836, em: 1.5 },
  { text: '晶片', id: 30927, em: 2 },
];

/** Attention rows per head: weight of token i (row) on token j ≤ i. */
export const HEADS: readonly { name: string; note: string; hue: string; rows: readonly (readonly number[])[] }[] = [
  {
    name: '語意關聯',
    note: '多看「AI」和「生產」',
    hue: 'var(--hue-foundation-models)',
    rows: [[1], [0.6, 0.4], [0.45, 0.15, 0.4], [0.5, 0.05, 0.25, 0.2], [0.1, 0.03, 0.32, 0.25, 0.3], [0.15, 0.03, 0.12, 0.3, 0.32, 0.08]],
  },
  { name: '前一個 Token', note: '幾乎只看「AI」', hue: 'var(--hue-servers-systems)', rows: [[], [], [], [], [], [0.02, 0.02, 0.04, 0.06, 0.76, 0.1]] },
  { name: '主詞與對象', note: '看「台積電」和「輝達」', hue: 'var(--hue-physical-ai)', rows: [[], [], [], [], [], [0.44, 0.04, 0.34, 0.08, 0.05, 0.05]] },
  { name: '整句脈絡', note: '平均看整句', hue: 'var(--hue-energy-power)', rows: [[], [], [], [], [], [1.3, 0.6, 1.3, 1, 1.3, 1.3].map((v) => v / 6.8)] },
];
export const weights = (head: number, focus: number): readonly number[] => HEADS[head]!.rows[focus]!;

/** Deterministic pseudo-random value in [-1, 1]. */
const hashVal = (a: number, b: number, c: number) => {
  const s = Math.sin(a * 127.1 + b * 311.7 + c * 74.7 + 0.5) * 43758.5453;
  return (s - Math.floor(s)) * 2 - 1;
};
export const DIM = 8;
/** Embedding of token i: text of each number plus a colour level v0 (−) … v6 (+). */
export const vector = (i: number) =>
  Array.from({ length: DIM }, (_, k) => {
    const v = hashVal(i + 1, k + 1, 1);
    const t = Math.abs(v).toFixed(1);
    return { text: t === '0.0' ? '0.0' : (v < 0 ? '−' : '') + t, level: `v${Math.round((v + 1) * 3)}` };
  });

// ───────────── arcs: ribbons whose width is the weight ─────────────
export const COL = 100;
const mid = (i: number) => i * COL + COL / 2;
export interface Arc {
  j: number;
  d: string;
  line: string;
}
/**
 * Nested ribbons from every earlier token into token `focus`. They land side by side, nearest token first, so the
 * landing is a stacked bar that adds up to 100% (`full` units wide); the token's own share is the stub at the end.
 */
export function rainbow(focus: number, row: readonly number[], H: number, full = 66): Arc[] {
  const out: Arc[] = [];
  const w0 = (row[0] ?? 0) * full;
  const end = mid(focus) + full / 2;
  const own = (row[focus] ?? 0) * full;
  const far = (end - own - w0 / 2 - mid(0)) / 2;
  const k = (H - 5 - w0 / 2) / far ** 0.85;
  let x = mid(focus) - full / 2;
  let roof = 0;
  for (let j = focus - 1; j >= 0; j--) {
    const w = (row[j] ?? 0) * full;
    const s = mid(j);
    const rx = (x + w / 2 - s) / 2;
    const ry = Math.max(k * rx ** 0.85, w / 2 + 9, roof + 4 + w / 2);
    roof = ry + w / 2;
    out.push({
      j,
      d: `M${n1(s - w / 2)} ${H}A${n1(rx + w / 2)} ${n1(roof)} 0 0 1 ${n1(x + w)} ${H}H${n1(x)}A${n1(rx - w / 2)} ${n1(ry - w / 2)} 0 0 0 ${n1(s + w / 2)} ${H}Z`,
      line: `M${n1(s)} ${H}A${n1(rx)} ${n1(ry)} 0 0 1 ${n1(x + w / 2)} ${H}`,
    });
    x += w;
  }
  if (own > 0) out.push({ j: focus, d: `M${n1(x)} ${H}v-9a${n1(own / 2)} 5 0 0 1 ${n1(own)} 0v9z`, line: '' });
  return out;
}

// ───────────── the six characters (100 × 66, cut off by the desk in front) ─────────────
const eyes = (x = 0, y = 0, c = 'n') => `<g class="atn__eyes">${ci(45.4 + x, 28 + y, 1.7, c)}${ci(55 + x, 28 + y, 1.7, c)}</g>`;
const smile = (y = 34, c = 'atn__ink') => pa(`M46.500 ${y}q3.700 3 7.400 0`, c);
const head = (skin: 1 | 2 | 3) =>
  r(45, 36, 10, 12, `k${skin}`) + ci(37.6, 29, 2.8, `k${skin}`) + ci(62.4, 29, 2.8, `k${skin}`) + r(38, 14, 24, 27, `k${skin}`, 11);
const torso = (c: string) => pa('M23 66c0 -13 7 -20 18 -21h18c11 1 18 8 18 21z', c);

const CHARS: readonly string[] = [
  // 台積電: clean-room engineer holding a wafer
  torso('p') + pa('M46 47h8v19h-8z', 'a') + r(29, 54, 12, 3, 'b') +
    pa('M31 28a19 18 0 0 1 38 0v12c0 9 -38 9 -38 0z', 'p') + pa('M31 40c4 8 34 8 38 0v4c-4 8 -34 8 -38 0z', 'c') + r(31, 25, 38, 4, 'a') +
    r(37.5, 20.500, 25, 15, 'k1', 6) + r(37.5, 21.500, 25, 11.500, 'a', 5) + r(39.500, 23.500, 21, 7.500, 'c', 3.500) + eyes(0, -0.6) + pa('M38 33.500h24v2a8 7 0 0 1 -8 6h-8a8 7 0 0 1 -8 -6z', 'c') + pa('M43 37h14', 'atn__ink') +
    ci(80, 48, 13, 'd') + ci(80, 48, 11, 'b') + times(9, (i) => r(73.4 + (i % 3) * 4.6, 41.4 + Math.floor(i / 3) * 4.6, 3.8, 3.8, i === 4 ? 'g' : i % 2 ? 'a' : 'p', 0.5)) + ci(70, 57, 3.6, 'p'),
  // 為: a stagehand with an arrow sign (the word only points at the next one)
  torso('b') + head(2) + pa('M36 24c0 -9 6 -13 14 -13s14 4 14 13l5 1c1 2 -1 2.500 -3 2.500l-30 -1.500z', 'a') + eyes() + smile() +
    r(80, 24, 3, 42, 'n') + pa('M72 13h14v-5l12 10.500l-12 10.500v-5h-14z', 'p') + ci(81.5, 52, 3.8, 'k2'),
  // 輝達: engineer in a hoodie with a graphics card
  torso('a') + pa('M34 46c4 8 28 8 32 0l4 2c-4 12 -36 12 -40 0z', 'd') + head(1) +
    pa('M36 34v-9c0 -9 6 -13 14 -13s14 4 14 13v9l-3 -1v-6c-5 0 -9 -2 -11 -5c-2 3 -6 5 -11 5v6z', 'n') + eyes() + smile() +
    `<path d="M41 28a4.400 4.400 0 1 0 8.800 0a4.400 4.400 0 1 0 -8.800 0M50.600 28a4.400 4.400 0 1 0 8.800 0a4.400 4.400 0 1 0 -8.800 0" class="atn__ink"/>` +
    r(66, 42, 32, 19, 'n', 2) + r(68, 44, 28, 15, 'b', 1.5) + ci(75.5, 51.5, 5.6, 'd') + ci(88.5, 51.5, 5.6, 'd') + ci(75.5, 51.5, 2, 'p') + ci(88.5, 51.5, 2, 'p') + r(70, 61, 16, 3, 'g') + ci(68, 57, 3.6, 'k1'),
  // 生產: factory worker with a hard hat and a spanner
  torso('p') + pa('M28 49l9 -3v20h-13c0 -8 1 -13 4 -17zM72 49l-9 -3v20h13c0 -8 -1 -13 -4 -17z', 'a') + r(24, 57, 13, 3, 'g') + r(63, 57, 13, 3, 'g') +
    head(3) + pa('M34 23c0 -10 7 -15 16 -15s16 5 16 15l4 1.500v2.500h-40v-2.500z', 'a') + pa('M47 8h6v14h-6z', 'c') + eyes(0, 1.5) + smile(35.5) +
    pa('M83 64l-3 -22a7 7 0 0 1 -1 -11l2 6h5l1 -6.500a7 7 0 0 1 0 11.500l3 22z', 'm') + ci(84.5, 53, 3.8, 'k3'),
  // AI: a robot
  r(29, 46, 42, 24, 'p', 8) + r(39, 53, 22, 13, 'a', 2) + pa('M42 59.500h16', 'sp') + r(45, 40, 10, 8, 'm') +
    r(48.6, 5, 2.8, 8, 'm') + `<circle cx="50" cy="5" r="3.400" class="g pulse"/>` + r(29, 23, 5, 11, 'a', 2) + r(66, 23, 5, 11, 'a', 2) +
    r(32, 12, 36, 30, 'p', 9) + r(36.500, 18, 27, 17, 'night', 6) + `<g class="atn__eyes">${r(42.5, 23, 4, 7, 'g', 2)}${r(53.5, 23, 4, 7, 'g', 2)}</g>` +
    pa('M71 56l12 -4l3 -10', 'atn__limb') + ci(86, 40, 4, 'a'),
  // 晶片: a chip with pins
  times(4, (i) => r(24, 17 + i * 9.5, 8, 4, 'g', 1) + r(68, 17 + i * 9.5, 8, 4, 'g', 1)) + times(3, (i) => r(38.5 + i * 9.5, 5, 4, 8, 'g', 1)) +
    r(30, 11, 40, 48, 'd', 4) + r(34, 15, 32, 34, 'a', 2) + r(34, 52, 32, 3, 'b', 1) + r(39, 59, 6, 9, 'n') + r(55, 59, 6, 9, 'n') +
    ci(43.5, 29, 4.6, 'p') + ci(56.5, 29, 4.6, 'p') + `<g class="atn__eyes">${ci(43.5, 29, 2.2, 'n')}${ci(56.5, 29, 2.2, 'n')}</g>` + pa('M45.500 38.500q4.500 4 9 0', 'atn__ink') +
    pa('M30 45l-13 -6l1 -12', 'atn__limb') + ci(18, 25, 3.6, 'd'),
];

// ───────────── step 1: the paper cutter ─────────────
/** Left edge of every token on the paper strip (0–600), and the ribbons that carry it to its own column. */
const EM = TOKENS.reduce((s, t) => s + t.em, 0);
export const STRIP = TOKENS.map((t, i) => {
  const from = (TOKENS.slice(0, i).reduce((s, x) => s + x.em, 0) / EM) * 600;
  const w = (t.em / EM) * 600;
  return { ...t, from, w, fr: t.em };
});
export const FUNNELS = STRIP.map((s, i) => {
  const [a, b, c, d] = [s.from + 3, s.from + s.w - 3, i * COL + 8, i * COL + COL - 8];
  return `M${n1(a)} 0C${n1(a)} 55 ${c} 45 ${c} 100H${d}C${d} 45 ${n1(b)} 55 ${n1(b)} 0Z`;
});
const blade = (x: number) =>
  r(n1(x - 13), 0, 26, 20, 'd', 3) + r(n1(x - 3), 20, 6, 22, 'm') + pa(`M${n1(x - 15)} 42h30v20l-15 18l-15 -18z`, 'm') + pa(`M${n1(x - 15)} 60h30v2l-15 18l-15 -18z`, 'p') + pa(`M${n1(x - 9)} 50h18`, 'sn');
export const cutter = (u: string) =>
  r(0, 4, 600, 9, 'n') + r(0, 13, 600, 2.4, 'm') + STRIP.slice(1).map((s) => blade(s.from)).join('') +
  use(u, 'p0', 'translate(118 80) scale(1.7)') + use(u, 'p1', 'translate(262 80) scale(1.7)') + use(u, 'p2', 'translate(556 80) scale(-1.7 1.7)');

/** Step 注意力權重: the curtain in front of the tokens that come later (200 × 100, stretched). */
export const curtain =
  times(8, (i) => pa(`M${i * 25} 0h25v96q-12.500 8 -25 0z`, i % 2 ? 'd' : 'a')) + times(8, (i) => pa(`M${i * 25 + 5} 0h5v98l-5 1z`, i % 2 ? 'a' : 'b'));

// ───────────── Q / K / V: a question card, a name badge, a note sheet ─────────────
export const QKV = [
  { key: 'Q', name: '查詢', card: '問題卡', ask: '我在找什麼？', say: '誰在生產？替誰生產？' },
  { key: 'K', name: '鍵', card: '名牌', ask: '我能提供什麼？', say: '我是一個動作' },
  { key: 'V', name: '值', card: '筆記', ask: '要傳遞的內容', say: '『生產』這個詞的意思' },
] as const;
/** The weight matrix as a small machine: the vector drops in at the top, a card comes out below (120 × 50). */
export const press = (n: number) =>
  r(6, 0, 108, 50, 'n', 5) + r(12, 6, 96, 38, 'night', 3) +
  times(8, (i) => times(3, (j) => r(16 + i * 11.2, 10 + j * 10.6, 9.4, 8.8, (i * 5 + j * 3 + n * 4) % 7 < 2 ? 'g' : (i * 3 + j + n) % 3 ? 'a' : 'p', 1.2)));

// ───────────── variant layers: the stack of blocks as a building ─────────────
/** The model reads five tokens and predicts the sixth. */
export const PREFIX = TOKENS.slice(0, 5);
export const NEXT: readonly { text: string; p: number }[] = [
  { text: '晶片', p: 0.62 },
  { text: '伺服器', p: 0.14 },
  { text: '模型', p: 0.08 },
  { text: '產品', p: 0.05 },
];
/** Position of a riser inside its 100-unit column. */
export const RISER = 14;
/** Attention ribbons inside a hall (500 × 60): [from, to, weight]; shallow layers look nearby, deep layers far away. */
const hall = (arcs: readonly (readonly [number, number, number])[]) => {
  const taken = new Map<number, number>();
  return arcs.map(([j, i, w]) => {
    const t = w * 12;
    const x0 = j * 100 + RISER + 13;
    const used = taken.get(i) ?? 7;
    taken.set(i, used + t + 1);
    const x1 = i * 100 + RISER - used - t / 2;
    const rx = (x1 - x0) / 2;
    const ry = Math.min(46, 16 + rx * 0.17);
    return {
      j,
      d: `M${n1(x0 - t / 2)} 60A${n1(rx + t / 2)} ${n1(ry + t / 2)} 0 0 1 ${n1(x1 + t / 2)} 60H${n1(x1 - t / 2)}A${n1(rx - t / 2)} ${n1(ry - t / 2)} 0 0 0 ${n1(x0 + t / 2)} 60Z`,
    };
  });
};
export const HALLS = {
  shallow: hall([[0, 1, 0.8], [1, 2, 0.8], [2, 3, 0.75], [3, 4, 0.8]]),
  deep: hall([[0, 4, 0.85], [2, 4, 0.7], [3, 4, 0.4]]),
};
/** Two fully connected layers on a board, the same in every feed-forward room. */
const net = () => {
  const l = [[56, 14], [56, 27], [56, 40], [79, 9], [79, 21], [79, 33], [79, 45], [102, 14], [102, 27], [102, 40]] as const;
  const wires = l.slice(3, 7).flatMap((q) => [...l.slice(0, 3), ...l.slice(7)].map((p) => `M${p[0]} ${p[1]}L${q[0]} ${q[1]}`)).join('');
  return r(46, 2, 66, 50, 'n', 4) + pa(wires, 'sm atn__hair') + l.map(([x, y], n) => ci(x, y, 3.6, n > 2 && n < 7 ? 'a' : 'p')).join('');
};
/** A feed-forward room (120 × 56): one worker and a two-layer network, no door to the neighbours. */
export const ffnRoom = (u: string, i: number, f: number) => use(u, 'net') + use(u, `p${(i + f * 2) % 4}`, 'translate(27 56) scale(1.25)');

// ───────────── variant moe: a street of expert workshops ─────────────
export const EXPERTS = 8;
/** Router scores of 「晶片」 for the eight experts (softmax, 示意): top 2 are experts 6 and 3. */
export const SCORES = [0.05, 0.03, 0.28, 0.03, 0.03, 0.49, 0.06, 0.03] as const;
export const PICK = [5, 2] as const;
export const expertHue = (e: number) => `--k:var(--hue-${e === PICK[0] ? 'physical-ai' : e === PICK[1] ? 'foundation-models' : 'networking-optics'})`;
/** The two scores renormalised so that they add up to 100%. */
export const GATE = [0.64, 0.36] as const;
/** Work slots per expert for 64 tokens × 2 choices, without and with load balancing (示意, both add up to 128). */
export const LOAD_BEFORE = [6, 5, 46, 4, 9, 36, 14, 8] as const;
export const LOAD_AFTER = [15, 17, 18, 14, 16, 17, 15, 16] as const;

const awning = times(10, (i) => pa(`M${i * 20} 0h20v13a10 7 0 0 1 -20 0z`, i % 2 ? 'p' : 'a'));
const shut = r(0, 0, 200, 100, 'atn__shut') + pa(times(8, (i) => `M6 ${22 + i * 9}h188v1.6h-188z`) + 'M84 90h32v4h-32z', 'atn__slat') + awning;
const bench =
  r(0, 0, 200, 100, 'c') + pa('M100 14L60 92h80z', 'atn__lamp') + r(98.5, 14, 3, 12, 'n') + pa('M88 34a12 10 0 0 1 24 0z', 'g') +
  r(14, 30, 34, 26, 'p', 2) + pa('M20 50l6 -8l7 5l9 -11', 'sa') + r(154, 28, 36, 4, 'n') + times(3, (i) => r(157 + i * 11, 17 + (i % 2) * 3, 8, 11 - (i % 2) * 3, i === 1 ? 'g' : 'b', 1)) +
  r(88, 72, 94, 6, 'n', 1) + r(94, 78, 5, 22, 'n') + r(168, 78, 5, 22, 'n') +
  r(92, 52, 44, 20, 'd', 3) + r(97, 56, 20, 12, 'night', 1.5) + pa('M100 64l4 -4l4 3l6 -5', 'sg') + `<g class="spin fast" style="transform-origin:126px 62px">${times(4, (i) => `<rect x="124.5" y="54.5" width="3" height="15" class="g" transform="rotate(${i * 45} 126 62)"/>`)}</g>` + ci(126, 62, 4, 'n') +
  r(144, 58, 14, 14, 'b', 1) + r(160, 62, 10, 10, 'a', 1) + awning;
/** Workshop front (200 × 100): open with a worker at the bench, or closed behind its shutter. */
export const shop = (u: string, e: number, open: boolean) => (open ? use(u, 'open') + use(u, e === PICK[0] ? 'p3' : 'p2', 'translate(76 98) scale(1.5)') : use(u, 'shut'));

/** The router: scores as bars, the two best lit (200 × 100). */
export const router = (u: string) =>
  r(20, 12, 126, 80, 'n', 6) + r(27, 19, 112, 56, 'night', 3) + r(0, 92, 200, 8, 'n', 2) +
  SCORES.map((v, e) => r(33 + e * 13, n1(70 - v * 88), 9, n1(v * 88), e === PICK[0] || e === PICK[1] ? 'g' : 'm', 1)).join('') +
  times(3, (i) => ci(34 + i * 10, 83.5, 2.6, i ? 'a' : 'g')) + r(78, 81, 60, 5, 'd', 2) +
  use(u, 'p2', 'translate(172 92) scale(-1.7 1.7)');

// ───────────── sprites: every repeated drawing is written once per embed and placed with <use> ─────────────
// Selectors only match inside the shadow tree of <use>, so every sprite carries the classes "atn art" itself.
export const sprites = (u: string) =>
  [
    ...CHARS.map((d, i) => [`c${i}`, d]),
    ['p0', person(0, 0, { top: 'a', skin: 2, arm: 'up' })],
    ['p1', person(0, 0, { top: 'a', skin: 1, hair: 1, arm: 'up' })],
    ['p2', person(0, 0, { top: 'a', skin: 1, hair: 2, arm: 'out' })],
    ['p3', person(0, 0, { top: 'a', skin: 3, arm: 'type' })],
    ['net', net()],
    ['open', bench],
    ['shut', shut],
  ]
    .map(([id, d]) => `<g id="${u}-${id}" class="atn art">${d}</g>`)
    .join('');
