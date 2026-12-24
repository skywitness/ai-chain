// Cover drawings of the learning articles: one vignette per slug, usually the article's own analogy (docs/ILLUSTRATIONS.md).
// Shown by <LearnArt>: article title band, the /learn/ cards, 「下一步」 cards.
//
// Canvas 320 × 192: x 0…320, y −70…122, everything stands on the floor line y = 120 (same convention and scale as
// room-art.ts, with more headroom). Colours come only from the class letters of plates.css. Class `t` marks small
// lettering that is hidden when the drawing is shown as a thumbnail.
import type { SegmentId } from '../../lib/collections';
import { r, ci, pa, times, person, rack, plant, wafer, tower, steam, pylon, bubble } from '../plates/draw';
import { ROOM_ART } from '../plates/room-art';

// ───────────── helpers ─────────────
const G = (x: number, y: number, s: number, inner: string) => `<g transform="translate(${x} ${y}) scale(${s})">${inner}</g>`;
/** Switch the hue inside a drawing. */
const K = (hue: SegmentId, inner: string) => `<g style="--k: var(--hue-${hue})">${inner}</g>`;
const T = (x: number, y: number, size: number, s: string, c = 'n', small = true) =>
  `<text x="${x}" y="${y}" font-size="${size}" font-weight="700" text-anchor="middle" class="${c}${small ? ' t' : ''}">${s}</text>`;
/** Stroke with an explicit width. */
const P = (d: string, c: string, w: number) => `<path d="${d}" class="${c}" style="stroke-width:${w}"/>`;
const tick = (x: number, y: number, s = 1, c = 'sg') => P(`M${x} ${y}l${3.5 * s} ${4 * s}l${7 * s} ${-9 * s}`, c, 2.6 * s);
const cross = (x: number, y: number, s = 1, c = 'sa') => P(`M${x} ${y}l${8 * s} ${8 * s}M${x + 8 * s} ${y}l${-8 * s} ${8 * s}`, c, 2.6 * s);
/** A letter block. */
const tile = (x: number, y: number, ch: string, c = 'p', s = 24, ink = 'n') => r(x, y, s, s, c, 3) + T(x + s / 2, y + s * 0.73, s * 0.62, ch, ink, false);
/** Sheet of paper with n text lines. */
const sheet = (x: number, y: number, w: number, h: number, n: number, c = 'b') =>
  r(x, y, w, h, 'p', 2) + times(n, (i) => r(x + 4, y + 5 + (i * (h - 8)) / n, (w - 8) * [1, 0.8, 0.92, 0.6][i % 4]!, 2.2, c, 1));
/** Books standing on y, n spines. */
const books = (x: number, y: number, n: number, seed = 0, top = 26) =>
  times(n, (i) => {
    const h = top - ((i * 7 + seed * 5) % 9);
    return r(x + i * 7, y - h, 6, h, ['a', 'b', 'd', 'p', 'a', 'g', 'b'][(i + seed) % 7]!, 0.8) + ((i + seed) % 3 ? '' : r(x + 1.4 + i * 7, y - h + 4, 3.2, 1.6, 'p'));
  });
/** Pile of lying books. */
const pile = (x: number, y: number, n: number, w = 34) =>
  times(n, (i) => r(x + ((i * 5) % 7) - 3, y - (i + 1) * 6, w - ((i * 3) % 6), 5.2, ['a', 'p', 'd', 'b', 'g'][i % 5]!, 1));

type Bot = { s?: number; top?: string; arm?: 'down' | 'up' | 'out' | 'hold'; flip?: boolean; legs?: boolean };
/** Small robot, 53 units tall at s = 1; (x, y) is the point between the feet. */
const bot = (x: number, y: number, { s = 1, top = 'a', arm = 'down', flip = false, legs = true }: Bot = {}) => {
  const arms = {
    down: 'M-10 -24l-4 7v5M10 -24l4 7v5',
    up: 'M-10 -24l-4 7v5M10 -24l7 -6l1.500 -8',
    out: 'M-10 -24l-4 7v5M10 -23l8 3l6 -3',
    hold: 'M-9 -20l5 6h6M9 -20l4 6h-6',
  }[arm];
  return `<g transform="translate(${x} ${y}) scale(${flip ? -s : s} ${s})">${
    legs ? r(-6.5, -10, 4.5, 8, 'm') + r(2, -10, 4.5, 8, 'm') + r(-9, -4, 8, 4, 'n', 2) + r(1, -4, 8, 4, 'n', 2) : ''
  }${r(-9.5, -28, 19, 19, top, 4.5)}${r(-5.5, -24, 11, 7, 'p', 1.5)}${ci(-2.4, -20.5, 1.3, 'g')}${r(0, -21.5, 3.6, 2, 'm', 1)}${r(-2, -31, 4, 4, 'm')}${r(
    -11, -47, 22, 17.5, 'p', 6)}${r(-8, -43, 16, 9.5, 'night', 4.5)}${ci(-3.3, -38.200, 1.7, 'g')}${ci(3.3, -38.200, 1.7, 'g')}${pa('M0 -47v-4', 'sn')}${ci(0, -52, 2.1, 'g')}${pa(arms, 'sm')}</g>`;
};
/** Heads seen through a window; (x, y) is the chin. */
const botHead = (x: number, y: number, s = 1) => G(x, y, s, r(-8, -13, 16, 13, 'p', 4.5) + r(-6, -10, 12, 7, 'night', 3) + ci(-2.6, -6.5, 1.3, 'g') + ci(2.6, -6.5, 1.3, 'g'));
const manHead = (x: number, y: number, s = 1) => G(x, y, s, ci(0, -6, 5.6, 'k1') + pa('M-6.200 -6.500a6.200 6.200 0 0 1 12.400 0c-2 -1.600 -10 -1.600 -12.400 0z', 'g') + r(0, -7.8, 9, 2, 'g', 1));
/** Car seen from the side, 150 wide, wheels on y = 120 (the car of the physical-ai room). */
const car = (x: number, s = 1, driver = '') =>
  G(x, 120, s,
    pa('M4 -12v-14c0 -6 5 -9 12 -10l20 -3l18 -17c3 -3 7 -4 12 -4h32c6 0 10 2 13 6l12 16l16 4c5 1 7 4 7 9v13z', 'a') +
      pa('M52 -38l12 -13c2 -2 4 -3 7 -3h10v16zM86 -54h11c4 0 6 1 8 4l8 12h-27z', 'night') + driver +
      r(4, -24, 10, 5, 'g', 2) + r(136, -25, 10, 5, 'p', 1) + r(0, -14, 150, 5, 'd', 2) +
      ci(34, -11, 11, 'n') + ci(34, -11, 5, 'm') + ci(118, -11, 11, 'n') + ci(118, -11, 5, 'm'));
/** Posts and striped awning of a stall, 74 wide. */
const awning = (x: number, y = 120) =>
  r(x + 3, y - 62, 3, 62, 'n') + r(x + 68, y - 62, 3, 62, 'n') + times(6, (i) => pa(`M${x - 2 + i * 13} ${y - 74}h13v12a6.500 6.500 0 0 1 -13 0z`, i % 2 ? 'p' : 'a')) + r(x - 2, y - 77, 78, 5, 'd', 1.5);
const stars = (x: number, y: number, n: number, s = 1) =>
  times(n, (i) => G(x + i * 12 * s, y, s, pa('M0 -5.500l1.700 3.600l3.900 .5l-2.900 2.700l.8 3.900l-3.500 -2l-3.500 2l.8 -3.900l-2.900 -2.700l3.900 -.5z', 'g')));
/** A crowd as two paths (bodies, heads): many people for the weight of two elements. */
const crowd = (x: number, y: number, n: number, gap: number, body: string, skin: 1 | 2 | 3) => {
  const at = Array.from({ length: n }, (_, i) => x + i * gap);
  return pa(at.map((v) => `M${v - 4.6} ${y}v-6a4.600 4.600 0 0 1 9.200 0v6z`).join(''), body) + pa(at.map((v) => `M${v - 3} ${y - 13.5}a3 3 0 1 0 6 0a3 3 0 1 0 -6 0z`).join(''), `k${skin}`);
};
const room = (id: SegmentId, s = 1.55) => G(160 - (ROOM_ART[id].w * s) / 2, 120 - 120 * s, s, ROOM_ART[id].svg);

// ───────────── 入門 ─────────────
const doll = (x: number, s: number, hue: SegmentId, label: string, fs: number) =>
  K(hue, G(x, 120, s,
    pa('M-24 0h48c8 -8 11 -20 8 -32c-2 -8 -6 -14 -12 -18c6 -5 9 -12 9 -21c0 -18 -13 -31 -29 -31s-29 13 -29 31c0 9 3 16 9 21c-6 4 -10 10 -12 18c-3 12 0 24 8 32z', 'a') +
      pa('M-31 -36c1.500 -6 5 -11 11 -14h40c6 3 9.500 8 11 14z', 'b') +
      r(-20, -89, 40, 25, 'night', 11) + ci(-8.5, -77.5, 3.4, 'g') + ci(8.5, -77.5, 3.4, 'g') + pa('M-4 -70.500q4 3 8 0', 'sg') +
      r(-27, -31, 54, 24, 'p', 11) + T(0, -31 + 12 + fs * 0.36, fs, label, 'n') + pa('M0 -102v-7', 'sn') + ci(0, -111, 3, 'g')));
const whatIsAi = doll(74, 1.58, 'ai-accelerators', 'AI', 18) + doll(182, 1.16, 'foundation-models', '機器學習', 11.5) + doll(272, 0.86, 'apps-agents', '深度學習', 11.5);

const floor = (i: number, hue: SegmentId, inner: string) => K(hue, r(72, 84 - i * 36, 164, 32, 'c') + G(72, 116 - i * 36, 1, inner));
const supplyMap =
  r(66, -66, 212, 186, 'n', 4) + r(242, -60, 28, 180, 'night') + P('M256 118V-56', 'flow', 5) +
  floor(0, 'energy-power', G(26, -36, 0.3, tower(0) + tower(70, 0.8)) + G(60, -42, 0.35, pylon(0) + pylon(120) + pa('M4 60Q60 84 116 60', 'wire')) + r(114, -16, 14, 16, 'd', 1) + times(3, (i) => pa(`M${134 + i * 9} -4l6 -9l5 0l-6 9z`, 'a')) ) +
  floor(1, 'ai-accelerators', r(8, -8, 60, 8, 'd', 1) + r(14, -26, 48, 18, 'n', 2) + r(18, -23, 17, 12, 'a', 1) + r(41, -23, 17, 12, 'a', 1) + r(36.5, -23, 3, 12, 'g') + G(100, -14, 0.42, wafer(0, 0, 30)) + G(142, 0, 0.62, person(0, 0, { top: 'p', arm: 'up', flip: true }))) +
  floor(2, 'servers-systems', times(6, (i) => rack(8 + i * 21, 0, 17, 27, 4)) + G(148, 0, 0.62, person(0, 0, { top: 'a', skin: 2, arm: 'out', flip: true }))) +
  floor(3, 'foundation-models', P('M30 -16L50 -25L72 -14L96 -24L118 -12M30 -16L52 -6L72 -14L94 -5L118 -12M50 -25L52 -6M96 -24L94 -5', 'sa', 1.6) + [[30, -16], [50, -25], [52, -6], [72, -14], [96, -24], [94, -5], [118, -12]].map(([x, y], i) => ci(x!, y!, i === 3 ? 5.5 : 3.6, i === 3 ? 'g' : i % 2 ? 'p' : 'a')).join('') + G(146, 0, 0.5, bot(0, 0))) +
  floor(4, 'physical-ai', G(30, 0, 0.62, person(0, 0, { top: 'a', skin: 1, hair: 1, arm: 'up' })) + bubble(44, -28, 30, 13, 'p') + r(49, -23, 18, 2.4, 'b', 1) + G(92, 0, 0.5, bot(0, 0, { arm: 'up', flip: true })) + G(114, 0, 0.32, car(0).replace('translate(0 120)', 'translate(0 0)'))) +
  person(36, 120, { top: 'a', skin: 2, arm: 'up' }) + plant(300, 120);

const howLearn =
  times(11, (i) => r(12 + ((i * 7) % 5), 114 - i * 6.4, 50, 5.4, i % 3 === 1 ? 'b' : i % 4 === 0 ? 'a' : 'p', 1)) + G(38, 49, 0.8, plant(0, 0)) +
  bot(140, 108, { s: 2, arm: 'hold', legs: false }) + r(78, 88, 126, 6, 'd', 2) + r(86, 94, 6, 26, 'n') + r(190, 94, 6, 26, 'n') +
  sheet(112, 80, 46, 8, 1) + pa('M170 88l12 -26l5 2.400l-12 26z', 'g') + pa('M170 88l-1 5l4 -3.200z', 'n') +
  pa('M222 120l14 -160M306 120l-14 -160', 'sn') + r(214, -52, 100, 132, 'n', 4) + r(219, -47, 90, 122, 'p', 2) +
  times(4, (i) => tile(225, -40 + i * 28, ['甲', '乙', '丙', '丁'][i]!, i === 2 ? 'b' : 'c', 20) + r(251, -36 + i * 28, 30, 3.4, 'b', 1) + r(251, -29 + i * 28, 22, 3.4, 'b', 1) + (i === 2 ? cross(291, -36 + i * 28, 1.2, 'sn') : tick(289, -31 + i * 28, 1.2, 'sa')));

const NET: number[][] = [[4, 44], [5, 38], [5, 38], [2, 62]];
const netPts = NET.map(([n, gap], c) => Array.from({ length: n! }, (_, i) => [84 + c * 60, 22 + (i - (n! - 1) / 2) * gap!] as const));
const neural =
  r(66, 108, 216, 12, 'd', 2) + netPts.map((_, c) => r(80 + c * 60, 60, 8, 50, 'm')).join('') +
  P(netPts.slice(0, -1).map((col, c) => col.map(([x, y]) => netPts[c + 1]!.map(([u, v]) => `M${x} ${y}L${u} ${v}`).join('')).join('')).join(''), 'sm', 0.9) +
  P(`M${netPts[0]![1]!.join(' ')}L${netPts[1]![1]!.join(' ')}L${netPts[2]![3]!.join(' ')}L${netPts[3]![0]!.join(' ')}M${netPts[0]![2]!.join(' ')}L${netPts[1]![1]!.join(' ')}M${netPts[0]![2]!.join(' ')}L${netPts[1]![3]!.join(' ')}L${netPts[2]![3]!.join(' ')}`, 'flow', 3) +
  netPts.map((col, c) => col.map(([x, y], i) => ci(x, y, c === 3 ? 15 : 12, 'n') + ci(x, y, c === 3 ? 12 : 9.4, (c === 3 && i === 0) || (c === 0 && (i === 1 || i === 2)) || (c === 1 && (i === 1 || i === 3)) || (c === 2 && i === 3) ? 'g' : c === 3 ? 'p' : c % 2 ? 'b' : 'a')).join('')).join('') +
  T(264, -4, 13, '貓', 'n', false) + T(264, 58, 13, '狗', 'n', false) +
  r(8, -16, 52, 52, 'n', 3) + r(12, -12, 44, 44, 'c', 1) + pa('M20 28c-3 -8 -4 -18 -2 -34l9 7c5 -2 9 -2 14 0l9 -7c2 8 2 18 -2 26c-3 6 -8 8 -14 8s-11 -1 -14 -0z', 'a') + ci(28, 10, 2.2, 'n') + ci(40, 10, 2.2, 'n') + pa('M31 17q3 3 6 0', 'sn') +
  person(34, 120, { top: 'a', skin: 1, hair: 1, arm: 'up', flip: true }) + person(302, 120, { top: 'p', skin: 3, arm: 'up', flip: true });

const llm =
  r(6, -62, 150, 74, 'n', 4) + r(10, -58, 142, 66, 'night', 2) +
  times(3, (i) => T(26, -40 + i * 20, 14, ['玉', '雪', '阿'][i]!, i ? 'b' : 'g', false) + r(40, -49 + i * 20, [100, 13, 7][i]!, 10, i ? 'b' : 'g', 2)) +
  r(72, 12, 10, 82, 'm') +
  times(7, (i) => tile(10 + i * 29, 66, '台灣最高的山是'[i]!, i % 2 ? 'c' : 'p', 26)) +
  r(4, 94, 250, 9, 'm', 4) + times(6, (i) => ci(18 + i * 44, 110, 8, 'n') + ci(18 + i * 44, 110, 3, 'm')) +
  pa('M262 120l8 -14h40l8 14z', 'd') + `<g class="reach" style="transform-origin:290px 104px">${P('M290 104L304 34L236 6', 'arm', 11)}${ci(290, 104, 9, 'p')}${ci(304, 34, 8, 'p')}${ci(236, 6, 7, 'p')}${pa('M236 6v14M224 24v-4h24v4', 'sn')}${tile(223, 24, '玉', 'g', 27)}</g>`;

const gpus =
  G(42, 119, 2.7, person(0, 0, { top: 'd', skin: 1, hair: 2, arm: 'type' })) + r(4, 78, 94, 7, 'n', 2) + r(10, 85, 82, 35, 'd', 2) + sheet(56, 58, 24, 20, 3) + tick(74, 70, 1.1, 'sa') +
  times(5, (i) => r(116 + i * 13, 96 - i * 30, 204 - i * 13, 30, i % 2 ? 'b' : 'c')) +
  times(5, (i) => crowd(129 + i * 13, 98 - i * 30, 15 - i, 13.1, ['a', 'd', 'a', 'd', 'a'][i]!, ((i % 3) + 1) as 1 | 2 | 3) + pa(times(15 - i, (j) => `M${124.7 + i * 13 + j * 13.1} ${98 - i * 30}h8.600v-5h-8.600z`), 'p')) +
  r(116, 96, 204, 24, 'd') + times(9, (i) => r(124 + i * 22, 103, 14, 10, i % 3 ? 'g' : 'p', 1));

const city = (x: number, bs: Array<[number, number, string]>) => {
  let cx = x;
  return bs.map(([w, h, c], i) => {
    const s = r(cx, 84 - h, w, h, c, 1) + (w > 7 ? times(Math.floor(h / 8), (k) => r(cx + 2, 84 - h + 3 + k * 8, w - 4, 2.4, (i + k) % 3 ? 'p' : 'g')) : '');
    cx += w + 1.5;
    return s;
  }).join('');
};
const chipsMade =
  r(104, -70, 112, 18, 'n', 4) + r(132, -52, 56, 10, 'm', 2) + pa('M112 -28h96l-34 90h-28z', 'halo') + P('M124 -30L148 60M160 -30V60M196 -30L172 60', 'sg', 1.4) + r(92, -38, 136, 10, 'n', 2) + times(6, (i) => r(100 + i * 21, -35, i % 2 ? 8 : 13, 4, 'g', 1)) +
  `<ellipse cx="160" cy="96" rx="146" ry="24" class="d"/><ellipse cx="160" cy="89" rx="146" ry="24" class="b"/><ellipse cx="160" cy="87" rx="134" ry="20" class="c"/>` +
  city(92, [[11, 18, 'a'], [9, 27, 'd'], [13, 22, 'a'], [10, 38, 'd'], [12, 48, 'a'], [14, 34, 'd'], [10, 44, 'a'], [12, 28, 'd'], [9, 33, 'a'], [12, 20, 'd'], [9, 14, 'a']]) +
  pa('M42 90h26l6 -7h-26zM244 90h28l-6 -7h-28z', 'a') + pa('M122 98h26l3 -6h-24zM176 98h26l-3 -6h-24z', 'b') +
  G(46, 86, 0.9, person(0, 0, { top: 'p', skin: 2, arm: 'up' })) + G(284, 88, 0.9, person(0, 0, { top: 'a', skin: 1, hair: 1, arm: 'out', flip: true }));

const dc101 =
  pylon(26, 118) + P('M26 34Q50 50 74 30M10 22Q30 40 74 22', 'wire', 2.2) +
  pa('M72 18l34 -26v26l34 -26v26l34 -26v26l34 -26v26h2v102h-138z', 'd') + r(78, 26, 126, 94, 'c', 2) +
  times(4, (i) => rack(84 + i * 29.5, 116, 26, 80, 8, { face: i % 2 ? 'b' : 'p' })) + r(72, 116, 138, 4, 'n') +
  steam(182, -34) + r(186, -24, 14, 24, 'n', 1) +
  r(204, 92, 112, 7, 'm', 3) + times(3, (i) => ci(222 + i * 40, 108, 9, 'n') + ci(222 + i * 40, 108, 3.4, 'm')) +
  times(4, (i) => tile(214 + i * 26, 69, '你好世界'[i]!, i === 0 ? 'g' : 'p', 22)) + bubble(234, 14, 70, 34, 'p') + r(243, 23, 50, 4, 'b', 2) + r(243, 32, 34, 4, 'b', 2);

const cloudShape = 'M96 100a22 22 0 0 1 -3 -43.800a30 30 0 0 1 52 -20a36 36 0 0 1 64 14a26 26 0 0 1 8 49.800z';
const cloudBiz =
  G(-40, -100, 1.28, pa(cloudShape, 'p')) + times(4, (i) => rack(100 + i * 31, 20, 26, [48, 62, 56, 42][i]!, [5, 6, 6, 4][i]!, { body: 'd' })) +
  P('M118 28C110 44 60 30 50 46M160 28V46M206 28C214 44 262 30 272 46', 'flow', 2.6) +
  K('energy-power', awning(12)) + K('cloud-neocloud', awning(124)) + K('foundation-models', awning(236)) +
  G(49, 104, 1.15, person(0, 0, { top: 'p', skin: 1, hair: 2 })) + G(161, 104, 1.15, person(0, 0, { top: 'p', skin: 3 })) + G(273, 104, 1.15, person(0, 0, { top: 'p', skin: 2, hair: 1 })) +
  K('energy-power', r(12, 94, 74, 26, 'a', 2) + r(10, 91, 78, 5, 'p', 1.5)) + K('cloud-neocloud', r(124, 94, 74, 26, 'a', 2) + r(122, 91, 78, 5, 'p', 1.5)) + K('foundation-models', r(236, 94, 74, 26, 'a', 2) + r(234, 91, 78, 5, 'p', 1.5)) +
  ci(49, 107, 9, 'p') + pa('M49 102v5.500l4 2.500', 'sn') + times(3, (i) => ci(150 + i * 11, 107, 6, 'g') + r(149 + i * 11, 104, 2, 6, 'n')) + r(256, 100, 34, 14, 'p', 2) + stars(262, 107, 3, 0.9);

const helpers =
  K('apps-agents', G(36, 118, 2, person(0, 0, { top: 'd', skin: 1, hair: 1, arm: 'up' })) + r(6, 82, 60, 38, 'a', 3) + r(2, 76, 68, 6, 'p', 2) + ci(36, 100, 12, 'p') + T(36, 105.5, 15, '?', 'n', false) + bubble(34, -48, 124, 58, 'p') + r(48, -36, 92, 6, 'b', 3) + r(48, -23, 78, 6, 'b', 3) + r(48, -10, 50, 6, 'g', 3)) +
  K('foundation-models', bot(112, 120, { s: 1.75, arm: 'out' }) + r(138, 84, 30, 26, 'd', 3) + pa('M147 84v-6h12v6', 'sn') + r(150, 84, 5, 26, 'g')) +
  K('physical-ai', car(172, 0.96, botHead(72, -38, 1)) + '<path d="M262 40a58 58 0 0 0 -50 26M262 50a46 46 0 0 0 -38 18" class="scan" style="stroke-width:3"/>') +
  r(254, 60, 18, 6, 'n', 2) + ci(263, 56, 4.5, 'g');

// ───────────── 進階 ─────────────
const tokens =
  tile(14, 88, '語', 'a', 32, 'p') + tile(50, 88, '言', 'b', 32) + tile(86, 88, '模', 'a', 32, 'p') + tile(32, 52, '型', 'p', 32) + tile(68, 52, '看', 'g', 32) + tile(50, 16, '字', 'b', 32) +
  bot(66, 16, { s: 0.95, arm: 'up' }) +
  r(134, -58, 182, 150, 'n', 5) + r(139, -53, 172, 140, 'night', 3) + r(218, 92, 14, 18, 'm') + r(188, 110, 74, 10, 'd', 3) +
  P('M152 74V-42M152 74H298', 'sm', 1.6) + P('M100 32C124 20 130 -20 176 -22', 'flow', 2.8) +
  K('foundation-models', [[176, -22, 9], [194, -34, 5.5], [200, -14, 6.5], [184, -4, 5], [212, -28, 5]].map(([x, y, q]) => ci(x!, y!, q!, 'a')).join('')) +
  K('apps-agents', [[258, -30, 6], [276, -20, 7.5], [262, -10, 5], [290, -34, 5], [282, -2, 5.5]].map(([x, y, q]) => ci(x!, y!, q!, 'a')).join('')) +
  K('memory-storage', [[220, 40, 7.5], [238, 52, 6], [206, 56, 5], [246, 34, 5.5], [226, 62, 5], [260, 50, 4.5]].map(([x, y, q]) => ci(x!, y!, q!, 'a')).join('')) + ci(176, -22, 4, 'g');

const ATT = [32, 96, 160, 224, 288];
const attention =
  P('M224 40C224 -86 32 -86 32 40', 'sg', 8) + P('M224 40C224 -30 160 -30 160 40', 'sg', 6) + P('M224 40C224 -52 96 -52 96 40', 'sa', 1.8) + P('M224 40C224 0 288 0 288 40', 'sg', 3.2) +
  ATT.map((x, i) => G(x, 104, 1.5, person(0, 0, { top: i === 3 ? 'g' : (['a', 'p', 'd', 'g', 'b'][i] ?? 'a'), skin: ([1, 3, 2, 1, 3] as const)[i]!, hair: ([0, 1, 2, 1, 0] as const)[i]!, arm: i === 3 ? 'up' : 'down' }))).join('') +
  r(0, 88, 320, 32, 'd', 3) + r(0, 84, 320, 6, 'p', 2) +
  ATT.map((x, i) => r(x - 27, 94, 54, 20, i === 3 ? 'g' : 'p', 3) + T(x, 108.5, i === 0 ? 14 : 15, ['台積電', '為', '輝達', '生產', '晶片'][i]!, 'n', false)).join('');

const shelf = (x: number, y: number, w: number, rows: number, h = 36) =>
  r(x, y - rows * h - 5, w, rows * h + 5, 'd', 2) + times(rows, (i) => r(x + 4, y - (i + 1) * h, w - 8, h - 5, 'n') + books(x + 6, y - i * h - 5, Math.floor((w - 12) / 7), i + 1, h - 9));
const chat =
  shelf(6, 120, 92, 5) +
  bot(176, 116, { s: 2.05, arm: 'up' }) + r(128, 84, 96, 36, 'a', 3) + r(122, 79, 108, 7, 'p', 2) + ci(176, 101, 10, 'p') + pa('M171 101q5 6 10 0', 'sn') +
  bubble(196, -62, 84, 36, 'p') + r(206, -52, 60, 4.500, 'b', 2) + r(206, -43, 44, 4.5, 'b', 2) +
  G(286, 120, 1.5, person(0, 0, { top: 'd', skin: 2, hair: 1, arm: 'out', flip: true })) + r(236, 18, 60, 30, 'n', 4) + r(239, 21, 54, 24, 'night', 2) + stars(251, 33, 3, 1.35) + r(264, 48, 4, 38, 'n');

const reasoning =
  pa('M118 8a30 30 0 0 1 -2 -58a34 34 0 0 1 56 -12a40 40 0 0 1 72 0a34 34 0 0 1 58 14a29 29 0 0 1 -4 56z', 'p') + ci(108, 26, 8, 'p') + ci(94, 40, 5, 'p') +
  P('M166 -22C184 -22 180 -42 200 -42', 'sa', 3) + P('M136 -22H166C184 -22 180 -4 200 -4H262', 'sg', 4.5) +
  ci(136, -22, 8, 'n') + ci(168, -22, 7, 'a') + ci(204, -42, 7, 'b') + cross(217, -46.5, 1.1, 'sn') + ci(204, -4, 7, 'a') + ci(236, -4, 7, 'a') + ci(272, -4, 13, 'g') + tick(265.5, -3, 1.25, 'sn') +
  bot(66, 108, { s: 2.1, arm: 'hold', legs: false }) + r(8, 86, 196, 7, 'd', 2) + r(18, 93, 6, 27, 'n') + r(188, 93, 6, 27, 'n') + sheet(46, 80, 44, 6, 1) + pa('M96 86l14 -30l5.500 2.600l-14 30z', 'g') +
  times(7, (i) => r(134 + ((i * 5) % 6), 80 - i * 5.4, 48, 4.6, i % 3 === 1 ? 'b' : 'p', 1)) + pa('M218 120l-7 -26h34l-7 26z', 'm') + ci(228, 90, 9, 'p') + ci(238, 87, 8, 'c') + ci(220, 86, 6.5, 'c') + ci(262, 114, 6, 'p') + G(292, 120, 1.05, plant(0, 0));

const multimodal =
  P('M74 -34H100C116 -34 116 20 132 20M74 26H132M74 90H100C116 90 116 34 132 34', 'flow', 3) + P('M188 20C206 20 204 -22 224 -22M188 34C206 34 204 82 224 82', 'flow', 3) +
  bot(160, 120, { s: 2.6 }) +
  r(8, -64, 66, 52, 'n', 4) + r(12, -60, 58, 44, 'c', 2) + ci(56, -46, 6, 'g') + pa('M12 -16v-10l16 -18l14 14l10 -8l18 16v6z', 'a') +
  r(8, -2, 66, 52, 'n', 4) + r(12, 2, 58, 44, 'night', 2) + times(8, (i) => r(17 + i * 6.4, 24 - [5, 11, 16, 9, 14, 18, 8, 4][i]!, 3.6, [10, 22, 32, 18, 28, 36, 16, 8][i]!, i % 3 ? 'a' : 'g', 1.8)) +
  r(8, 60, 66, 52, 'n', 4) + times(5, (i) => r(13 + i * 12.4, 63.5, 7, 4.500, 'p', 1) + r(13 + i * 12.4, 104, 7, 4.5, 'p', 1)) + r(12, 71, 58, 30, 'c', 1) + pa('M34 77v18l16 -9z', 'a') +
  pa('M234 120l20 -122M300 120l-20 -122', 'sn') + r(228, -60, 80, 70, 'n', 3) + r(232, -56, 72, 62, 'p', 1) + pa('M236 2c10 -26 20 -30 28 -14s16 8 36 -20v34z', 'b') + ci(284, -40, 8, 'g') +
  bubble(228, 58, 84, 34, 'p') + r(238, 68, 62, 4.5, 'a', 2) + r(238, 77, 42, 4.5, 'b', 2);

const rag =
  shelf(4, 120, 134, 5) + r(8, 12, 126, 31, 'n') + books(10, 43, 7, 2, 27) + books(80, 43, 7, 4, 27) + r(61, 14, 16, 29, 'g', 1) + r(64, 19, 10, 2.4, 'n') + r(64, 24, 10, 2.4, 'n') +
  P('M118 120L142 -44M136 120L160 -44M121 100h18M124.500 76h18M128 52h18M131.500 28h18M135 4h18M138.500 -20h18', 'sm', 3.4) +
  bot(132, 28, { s: 1.35, arm: 'up', flip: true }) +
  P('M80 26C150 -40 190 -40 222 12', 'flow', 2.8) +
  pa('M184 22c18 -8 38 -8 54 2c16 -10 36 -10 54 -2v64c-18 -8 -38 -8 -54 2c-16 -10 -36 -10 -54 -2z', 'n') + pa('M188 20c16 -6 34 -6 48 3v58c-14 -8 -32 -8 -48 -3zM240 23c14 -9 32 -9 48 -3v58c-16 -5 -34 -5 -48 3z', 'p') +
  r(194, 30, 34, 4, 'b', 1) + r(194, 40, 36, 7, 'g', 1) + r(194, 53, 30, 4, 'b', 1) + r(194, 63, 34, 4, 'b', 1) + r(247, 30, 34, 4, 'b', 1) + r(247, 40, 28, 4, 'b', 1) + r(247, 50, 34, 4, 'b', 1) + r(262, 60, 22, 14, 'a', 2) + T(273, 71, 11, '[1]', 'p', false) +
  r(233, 88, 10, 24, 'm') + r(206, 112, 64, 8, 'd', 3) + G(300, 120, 1.1, person(0, 0, { top: 'a', skin: 1, hair: 1, arm: 'up', flip: true }));

const mcp =
  P('M100 -8A62 62 0 1 0 104 88', 'sg', 6) + pa('M94 -24l18 14l-21 9z', 'g') + bot(76, 112, { s: 2, arm: 'out' }) +
  P('M124 66H150', 'sn', 6) + r(148, 54, 18, 24, 'n', 3) + r(166, 59, 9, 4, 'm') + r(166, 69, 9, 4, 'm') +
  r(178, -60, 22, 180, 'd', 4) + times(3, (i) => r(182, -46 + i * 60, 14, 22, 'night', 2) + r(186, -40 + i * 60, 6, 3, 'g') + r(186, -33 + i * 60, 6, 3, 'g') + P(`M206 ${-35 + i * 60}H236`, 'sn', 5) + r(200, -43 + i * 60, 14, 16, 'n', 2)) +
  r(236, -62, 76, 52, 'p', 4) + r(236, -62, 76, 13, 'a', 4) + times(8, (i) => r(243 + (i % 4) * 16.6, -42 + Math.floor(i / 4) * 14, 12, 9, i === 5 ? 'g' : 'c', 1)) +
  r(236, -2, 76, 52, 'p', 4) + pa('M240 4l34 24l34 -24', 'sa') + pa('M240 2h68l-34 23z', 'b') +
  pa('M244 70v34a30 9 0 0 0 60 0v-34z', 'a') + pa('M244 88a30 9 0 0 0 60 0v4a30 9 0 0 1 -60 0z', 'd') + '<ellipse cx="274" cy="70" rx="30" ry="9" class="p"/>';

const openClosed =
  r(16, -20, 118, 128, 'n', 6) + r(24, -12, 102, 112, 'd', 4) + r(32, -4, 86, 96, 'b', 3) + ci(75, 44, 26, 'n') + ci(75, 44, 20, 'm') + P('M75 26V62M57 44H93', 'sn', 4) + ci(75, 44, 6, 'g') + r(16, 6, 8, 20, 'm', 2) + r(16, 62, 8, 20, 'm', 2) + r(26, 108, 20, 12, 'n') + r(104, 108, 20, 12, 'n') + pa('M50 -20v-14a25 25 0 0 1 50 0v14h-9v-14a16 16 0 0 0 -32 0v14z', 'm') +
  K('apps-agents', pa('M178 60l-24 -26l20 -12l26 28zM296 60l22 -26l-20 -12l-24 28z', 'b') + r(178, 60, 118, 60, 'a', 3) + r(178, 60, 118, 12, 'd', 2) + r(222, 82, 30, 18, 'p', 2) + r(228, 88, 18, 2.4, 'b') + r(228, 93, 12, 2.4, 'b')) +
  sheet(190, 8, 34, 42, 4) + `<g transform="rotate(12 262 -10)">${sheet(244, -34, 34, 42, 4)}</g>` + `<g transform="rotate(-10 214 -40)">${sheet(200, -62, 30, 36, 3, 'a')}</g>` + tile(236, 22, '1', 'g', 22) + tile(262, 28, '0', 'p', 22) +
  G(154, 120, 1.1, person(0, 0, { top: 'a', skin: 2, arm: 'up' }));

const scale =
  r(154, -40, 12, 146, 'n', 2) + pa('M118 120l16 -16h52l16 16z', 'd') + ci(160, -42, 9, 'g') + P('M44 -22L160 -42L276 -62', 'sn', 6) +
  P('M44 -22L14 42M44 -22L74 42M276 -62L246 -6M276 -62L306 -6', 'sm', 2.4) + pa('M4 42h80a40 14 0 0 1 -80 0z', 'a') + pa('M236 -6h80a40 14 0 0 1 -80 0z', 'b') +
  rack(12, 42, 28, 56, 6) + rack(46, 42, 28, 44, 5) + times(3, (i) => times(3 - i, (j) => tile(240 + j * 24 + i * 12, -28 - i * 23, '你好嗎再見！'[i * 3 + j - (i === 2 ? 1 : 0)] ?? '字', i === 1 ? 'g' : 'p', 21))) +
  G(214, 120, 1.25, person(0, 0, { top: 'a', skin: 3, arm: 'up' })) + G(250, 120, 1.25, person(0, 0, { top: 'p', skin: 1, hair: 1, arm: 'type', flip: true })) + r(268, 96, 40, 24, 'd', 2) + times(4, (i) => ci(276 + i * 8, 90, 4.5, 'g')) + times(3, (i) => ci(280 + i * 8, 82, 4.5, 'g')) + G(96, 120, 1, plant(0, 0));

const houses = (x: number, w: number, n: number, hs: number[], c: string[]) => {
  let body = '', white = '', lit = '';
  const cw = w / n;
  for (let i = 0; i < n; i++) {
    const h = hs[i % hs.length]!, X = +(x + i * cw).toFixed(1);
    body += r(X + 0.8, 104 - h, +(cw - 1.6).toFixed(1), h, c[i % c.length]!, 0.8) + (h < 20 ? pa(`M${X - 0.5} ${104 - h}l${cw / 2 + 0.5} -9l${cw / 2 + 0.5} 9z`, 'd') : '');
    for (let k = 0; k < Math.floor((h - 4) / 9); k++)
      for (const f of [0.2, 0.56]) {
        const d = `M${(X + cw * f).toFixed(1)} ${109 - h + k * 9}h${(cw * 0.24).toFixed(1)}v4h-${(cw * 0.24).toFixed(1)}z`;
        if ((i * 2 + k + (f > 0.5 ? 1 : 0)) % 4) white += d;
        else lit += d;
      }
  }
  return body + pa(white, 'p') + pa(lit, 'g');
};
const nodes =
  houses(6, 72, 4, [15, 18, 14, 17], ['b', 'c', 'b', 'a']) + houses(88, 68, 5, [44, 58, 50, 66, 40], ['a', 'b', 'd']) + houses(166, 146, 13, [92, 128, 110, 150, 118, 164, 134, 156, 108, 142, 122, 98, 80], ['a', 'd', 'b']) +
  r(0, 104, 320, 16, 'n', 2) + P('M4 112H316', 'wire', 2) + times(3, (i) => r([20, 98, 212][i]!, 98, 48, 20, 'p', 4) + T([44, 122, 236][i]!, 112.5, 13, ['7 奈米', '3 奈米', '2 奈米'][i]!, 'n')) + ci(40, -36, 15, 'g') + K('devtools-data-mlops', G(10, 104, 0.8, plant(0, 0)) + G(82, 104, 0.8, plant(0, 0)) + G(160, 104, 0.8, plant(0, 0)));

const ware = (x: number, w: number, n: number, y = 92) => K('memory-storage', r(x - 3, y - n * 13 - 8, w + 6, 7, 'd', 1.5) + times(n, (i) => r(x, y - (i + 1) * 13, w, 11.5, i % 2 ? 'b' : 'a', 1) + times(Math.floor((w - 6) / 9), (j) => r(x + 4 + j * 9, y - (i + 1) * 13 + 3, 6, 5.5, (i + j) % 4 ? 'p' : 'g', 0.8))));
const packaging =
  pa('M4 120l8 -10h296l8 10z', 'd') + r(12, 102, 296, 9, 'm', 2) + r(20, 92, 280, 10, 'n', 2) + P('M28 97H292', 'flow', 3) +
  ware(24, 62, 7) + ware(234, 62, 7) +
  pa('M98 26l31 -26v26l31 -26v26l31 -26v26h31v66h-124z', 'a') + r(98, 26, 124, 66, 'a', 1) + r(198, -42, 14, 68, 'd', 1) + r(196, -46, 18, 6, 'n', 1) + steam(204, -56).replace('puff', 'puff') +
  times(4, (i) => r(106 + i * 28, 36, 20, 18, 'night', 2) + r(109 + i * 28, 40, 14, 3, 'g') + r(109 + i * 28, 46, 9, 3, 'b')) + r(140, 62, 40, 30, 'n', 2) + times(3, (i) => r(143, 66 + i * 8, 34, 5, i === 1 ? 'g' : 'b', 1)) +
  G(112, 92, 0.75, person(0, 0, { top: 'p', skin: 2, arm: 'up' })) + G(206, 92, 0.75, person(0, 0, { top: 'p', skin: 1, hair: 1, arm: 'out', flip: true }));

const memWall =
  K('memory-storage', r(6, 60, 52, 44, 'c', 2) + pa('M2 60l30 -18l30 18z', 'd') + times(3, (i) => r(12 + i * 15, 70, 11, 11, 'b', 1) + r(12 + i * 15, 85, 11, 11, i === 1 ? 'g' : 'a', 1))) +
  r(0, 104, 118, 16, 'n') + P('M4 112H116', 'wire', 1.8) + r(74, 90, 22, 13, 'b', 1.5) + r(96, 94, 10, 9, 'p', 1.5) + ci(81, 105, 4, 'm') + ci(99, 105, 4, 'm') +
  K('memory-storage', r(122, -62, 72, 8, 'd', 2) + r(124, -54, 68, 174, 'a', 1) + times(8, (i) => r(128, -50 + i * 19.4, 22, 16, 'c', 1) + r(166, -50 + i * 19.4, 22, 16, 'c', 1) + times(2, (j) => r(130 + j * 10, -45 + i * 19.4, 8, 11, (i + j) % 3 ? 'b' : 'g', 1) + r(168 + j * 10, -45 + i * 19.4, 8, 11, (i * 2 + j) % 3 ? 'b' : 'p', 1))) + r(152, -52, 12, 158, 'night') + P('M158 102V-48', 'flow', 3) + r(124, 106, 68, 14, 'd')) +
  r(194, 20, 126, 100, 'n', 3) + r(194, 26, 120, 94, 'c') + r(194, 14, 126, 8, 'd', 2) + times(3, (i) => r(192, 30 + i * 7, 118, 4, 'g', 1)) +
  G(222, 104, 1.3, person(0, 0, { top: 'p', skin: 1, hair: 2, arm: 'type' })) + G(258, 104, 1.3, person(0, 0, { top: 'p', skin: 3, hair: 2, arm: 'up' })) + G(292, 104, 1.3, person(0, 0, { top: 'p', skin: 2, hair: 2, arm: 'type', flip: true })) + r(196, 90, 120, 7, 'p', 1.5) + r(200, 97, 114, 23, 'a') + times(5, (i) => ci(213 + i * 22, 108, 5, i % 2 ? 'g' : 'p'));

const netAi =
  times(3, (g) => K((['networking-optics', 'servers-systems', 'cloud-neocloud'] as const)[g]!, r(4 + g * 108, 112, 98, 8, 'd', 2) + times(3, (i) => rack(9 + g * 108 + i * 31, 112, 26, 74, 7)) + P(`M22 ${30}C${22} ${20} 53 20 53 30`.replace(/(\d+) (\d+)/g, (_, a: string, b: string) => `${Number(a) + g * 108} ${b}`), 'sg', 2.6) + P(`M53 30C53 20 84 20 84 30`.replace(/(\d+) (\d+)/g, (_, a: string, b: string) => `${Number(a) + g * 108} ${b}`), 'sg', 2.6))) +
  '<path d="M53 24C53 -30 120 -20 132 -30M53 24C60 -10 126 0 140 -22" class="fib f1" style="stroke-width:3"/><path d="M161 20V-20M168 20V-20" class="fib f0" style="stroke-width:3"/><path d="M269 24C269 -30 202 -20 190 -30M269 24C262 -10 196 0 182 -22" class="fib f2" style="stroke-width:3"/>' +
  r(104, -66, 114, 46, 'n', 5) + times(3, (i) => r(110, -60 + i * 12.5, 102, 9, 'c', 1.5) + times(12, (j) => r(113 + j * 8.2, -57.5 + i * 12.5, 5.6, 4, (i * 3 + j) % 4 ? 'a' : 'g', 0.8)));

// ───────────── 深入 ─────────────
const scaling =
  bot(28, 120, { s: 0.75 }) + pile(46, 120, 2, 22) + bot(86, 120, { s: 1.15 }) + pile(108, 120, 5, 28) + bot(164, 120, { s: 1.75, top: 'a' }) + pile(192, 120, 11, 34) + bot(264, 120, { s: 2.75, top: 'a', arm: 'up' }) +
  P('M10 44C70 34 150 -2 196 -52', 'sg', 5) + pa('M186 -56l18 -8l0 20z', 'g') + ci(28, 41, 6, 'n') + ci(86, 24, 6, 'n') + ci(150, -10, 6, 'n');

const postTrain =
  r(0, 112, 320, 8, 'n') + P('M6 116H314', 'wire', 1.8) + G(20, -6, 1, car(6, 1.42, botHead(71, -38, 1) + manHead(98, -38, 1))) +
  r(114, 8, 64, 24, 'g', 3) + T(146, 25.500, 15, '學習中', 'n', false) + r(142, 32, 8, 4, 'n') +
  times(2, (i) => pa(`M${262 + i * 28} 112l9 -30h4l9 30z`, 'a') + r(267.500 + i * 28, 94, 11, 5, 'p')) +
  r(252, -56, 60, 84, 'n', 4) + r(256, -52, 52, 76, 'p', 2) + stars(270, -38, 3, 1) + tick(264, -16, 1.1, 'sa') + r(281, -20, 20, 4, 'b', 1) + tick(264, 2, 1.1, 'sa') + r(281, -2, 20, 4, 'b', 1) + r(280, 28, 4, 60, 'm');

const moe =
  r(6, -62, 308, 118, 'n', 4) + times(8, (i) => {
    const x = 12 + (i % 4) * 75.5, y = -56 + Math.floor(i / 4) * 56, on = i === 1 || i === 6;
    return r(x, y, 70, 50, on ? 'g' : 'night', 2) + (on ? r(x + 3, y + 3, 64, 44, 'p', 1) : '') + G(x + 34, y + 50, on ? 1.12 : 0.95, on ? person(0, 0, { top: 'a', skin: i === 1 ? 1 : 3, hair: i === 1 ? 1 : 0, arm: 'up' }) : `<g opacity="0.45">${person(0, 0, { top: 'd', skin: ((i % 3) + 1) as 1 | 2 | 3, hair: (i % 3) as 0 | 1 | 2 })}</g>`) + r(x + 4, y + 40, 24, 10, on ? 'a' : 'd', 1);
  }) +
  P('M150 78C150 58 124 70 124 2', 'sg', 4) + P('M170 78C170 66 200 72 200 58', 'sg', 4) + pa('M117 6l7 -12l7 12zM193 62l7 -12l7 12z', 'g') +
  bot(160, 112, { s: 1.1, arm: 'up' }) + r(118, 94, 84, 26, 'a', 3) + r(112, 89, 96, 6, 'p', 2) + times(4, (i) => r(128 + i * 17, 102, 12, 10, i === 1 || i === 2 ? 'g' : 'b', 1.5)) +
  G(66, 120, 1.15, person(0, 0, { top: 'b', skin: 2, arm: 'out' })) + G(36, 120, 1.15, person(0, 0, { top: 'p', skin: 1, hair: 1 })) + G(254, 120, 1.1, plant(0, 0)) + r(272, 96, 40, 6, 'p', 2) + r(276, 102, 4, 18, 'n') + r(304, 102, 4, 18, 'n');

const inference =
  r(6, -62, 196, 6, 'm', 2) + times(6, (i) => pa(`M${16 + i * 32} -56v6`, 'sn') + r(9 + i * 32, -50, 26, 34, i === 1 ? 'g' : 'p', 2) + times(3, (j) => r(13 + i * 32, -44 + j * 8, 18 - ((i + j) % 3) * 4, 3, i === 1 ? 'n' : 'b', 1))) +
  G(48, 106, 1.9, person(0, 0, { top: 'p', skin: 1, hair: 2, arm: 'type' })) + G(140, 106, 1.9, person(0, 0, { top: 'a', skin: 3, hair: 2, arm: 'type', flip: true })) +
  r(4, 82, 206, 7, 'p', 2) + r(8, 89, 198, 31, 'a', 2) + times(6, (i) => tile(16 + i * 32, 94, '一字一字出來'[i]!, i % 2 ? 'c' : 'p', 21)) + times(3, (i) => pa(`M${72 + i * 18} 82a8 6 0 0 1 16 0z`, i === 1 ? 'g' : 'b')) +
  ci(264, 40, 52, 'n') + ci(264, 40, 44, 'p') + r(257, -26, 14, 14, 'n', 2) + r(250, -32, 28, 8, 'n', 3) + P('M264 40m-32 0a32 32 0 0 1 54 -23', 'sg', 8) + times(12, (i) => `<path d="M264 1v6" class="sn" transform="rotate(${i * 30} 264 40)"/>`) + P('M264 40L284 20', 'sa', 5) + ci(264, 40, 6, 'n') + r(232, 104, 64, 16, 'd', 3) + r(256, 90, 16, 16, 'n');

const evaluation =
  r(112, 34, 96, 86, 'a', 2) + r(16, 62, 96, 58, 'b', 2) + r(208, 78, 96, 42, 'b', 2) + T(160, 84, 34, '1', 'p', false) + T(64, 100, 26, '2', 'd', false) + T(256, 108, 22, '3', 'd', false) +
  bot(160, 34, { s: 1.7, arm: 'up' }) + K('servers-systems', bot(64, 62, { s: 1.45 })) + K('physical-ai', bot(256, 78, { s: 1.45, flip: true })) +
  pa('M184 -52h22v10a11 11 0 0 1 -22 0zM192 -32h6v8h-6zM187 -24h16v5h-16z', 'g') +
  r(6, -62, 92, 38, 'n', 3) + times(3, (i) => r(12, -56 + i * 10.500, [78, 60, 44][i]!, 6, i ? 'b' : 'g', 1.5)) + sheet(262, -66, 50, 56, 4) + tick(290, -44, 1.2, 'sa') + tick(290, -28, 1.2, 'sa');

const fet = (x: number, label: string, inner: string) => r(x, 66, 68, 38, 'm', 2) + inner + T(x + 34, 88.5, 12, label, 'n');
const transistors =
  r(0, 104, 320, 16, 'n', 2) +
  fet(6, '平面', r(6, 56, 68, 10, 'a') + r(24, 50, 32, 6, 'p') + r(24, 26, 32, 24, 'd', 2)) +
  fet(86, 'FinFET', r(86, 60, 68, 6, 'p') + pa('M94 66v-46h52v46z', 'd') + times(2, (i) => r(103 + i * 21, 26, 13, 40, 'p', 2) + r(105 + i * 21, 28, 9, 38, 'a', 1))) +
  fet(166, 'GAA', r(174, -10, 52, 76, 'd', 2) + times(4, (i) => r(180, -4 + i * 17, 40, 12, 'p', 3) + r(183, -1.5 + i * 17, 34, 7, 'a', 2))) +
  fet(246, 'CFET', r(254, -58, 52, 124, 'd', 2) + times(3, (i) => r(260, -52 + i * 17, 40, 12, 'p', 3) + K('apps-agents', r(263, -49.500 + i * 17, 34, 7, 'a', 2)) + r(260, 11 + i * 17, 40, 12, 'p', 3) + r(263, 13.5 + i * 17, 34, 7, 'a', 2))) +
  G(40, 26, 1.1, person(0, 0, { top: 'p', skin: 2, arm: 'up' })) + G(120, 20, 1.1, person(0, 0, { top: 'a', skin: 1, hair: 1, arm: 'up' }));

const bonding =
  r(10, -66, 300, 10, 'n', 2) + r(22, -56, 8, 176, 'n') + r(290, -56, 8, 176, 'n') + r(130, -58, 60, 12, 'g', 2) + pa('M144 -46V-28M176 -46V-28', 'sn') +
  r(82, -28, 156, 34, 'a', 3) + times(7, (i) => r(90 + i * 21, -22, 14, 14, i % 2 ? 'b' : 'd', 1.5)) + times(14, (i) => r(87 + i * 10.700, 2, 6, 7, 'g', 1)) +
  P('M100 16V34M130 16V34M160 16V34M190 16V34M220 16V34', 'flow', 2.2) +
  times(14, (i) => r(87 + i * 10.7, 40, 6, 7, 'g', 1)) + r(82, 45, 156, 34, 'b', 3) + times(5, (i) => r(90 + i * 29.5, 53, 22, 18, i % 2 ? 'c' : 'd', 1.5)) +
  r(62, 79, 196, 12, 'm', 2) + times(12, (i) => ci(72 + i * 16, 95, 4.5, 'g')) + r(40, 99, 240, 21, 'd', 3) + times(9, (i) => r(50 + i * 26, 106, 14, 7, i % 2 ? 'a' : 'b', 1)) +
  G(56, 99, 1, person(0, 0, { top: 'p', skin: 1, arm: 'up' })) + G(264, 99, 1, person(0, 0, { top: 'a', skin: 3, arm: 'up', flip: true }));

const hbmTower =
  r(10, 104, 300, 16, 'n', 2) + P('M20 112H300', 'flow', 3) +
  r(34, -58, 132, 10, 'd', 2) + times(9, (i) => r(38, -46 + i * 14, 124, 12, i % 2 ? 'b' : 'a', 1.5) + times(4, (j) => r(42 + j * 31.4, -43.5 + i * 14, 16, 7, (i + j) % 3 ? 'c' : 'p', 1))) + r(34, 80, 132, 24, 'd', 2) +
  times(3, (j) => r(61.5 + j * 31.4, -47, 8.500, 150, 'night', 1) + P(`M${65.700 + j * 31.4} 100V-44`, 'flow', 3)) + G(52, 104, 0.6, person(0, 0, { top: 'p', skin: 1, arm: 'out' })) + G(148, 104, 0.6, person(0, 0, { top: 'p', skin: 2, arm: 'up', flip: true })) +
  K('ai-accelerators', r(186, -10, 118, 114, 'n', 3) + r(191, -5, 108, 104, 'c', 2) + times(4, (i) => times(4, (j) => r(196 + j * 25.500, 0 + i * 24.500, 21, 20, (i + j) % 2 ? 'a' : 'd', 1.5))) + r(191, 45.500, 108, 4, 'g')) +
  P('M10 -64H312', 'sg', 2.6) + `<g class="spin" style="transform-origin:246px -36px">${times(4, (i) => `<path d="M246 -36c7 -6 10 -16 6 -23c-9 3 -12 12 -6 23z" class="b" transform="rotate(${i * 90} 246 -36)"/>`)}</g>` + ci(246, -36, 4, 'n') + pa('M246 -32v22', 'sm');

const train =
  r(0, 62, 320, 10, 'n', 1) + P('M4 67H316', 'flow', 3) + times(6, (i) => pa(`M${20 + i * 56} 72h16l-4 48h-8z`, 'm')) + r(0, 116, 320, 4, 'd') +
  pa('M14 60v-52a8 8 0 0 1 8 -8h186c34 0 64 24 84 52a6 6 0 0 1 -5 8z', 'p') + pa('M14 60v-14h268l5 6a5 5 0 0 1 -4 8z', 'a') + pa('M226 6c20 6 36 18 48 32h-52a6 6 0 0 1 -6 -6v-22a4 4 0 0 1 10 -4z', 'night') +
  times(5, (i) => r(28 + i * 37, 12, 27, 20, 'night', 4) + r(32 + i * 37, 17, 11, 4, 'g', 1)) + pa('M116 0v60', 'sm') + r(286, 40, 12, 7, 'g', 3) + pa('M298 40l20 -5v18l-20 -5z', 'halo') +
  r(8, -66, 92, 40, 'n', 4) + times(8, (i) => P(`M100 ${-62 + i * 4.600}C130 ${-62 + i * 4.6} 130 -45 160 -45`, i % 2 ? 'sa' : 'sm', 1.8)) + r(160, -52, 56, 14, 'g', 3) + pa('M216 -56l16 11l-16 11z', 'g') + times(4, (i) => r(15 + i * 21, -59, 16, 26, i % 2 ? 'a' : 'b', 2)) + pa('M52 -26v26', 'sm');

const powerCool =
  pylon(26, 172) + P('M34 -4Q66 22 96 4M22 -14Q60 10 96 -4', 'wire', 2.4) + r(84, 4, 46, 116, 'm', 3) + times(3, (i) => r(90 + i * 13, -10, 8, 14, 'p', 2) + ci(94 + i * 13, -11, 4, 'g')) + pa('M108 34l-12 20h10l-5 20l18 -26h-10l7 -14z', 'g') + r(90, 86, 34, 4, 'd') + r(90, 94, 34, 4, 'd') + r(90, 102, 34, 4, 'd') +
  P('M130 20H152', 'wire', 3) + times(3, (i) => rack(150 + i * 32, 116, 28, 92, 9, { face: i % 2 ? 'c' : 'b' })) + r(146, 116, 100, 4, 'n') +
  P('M148 -2H262V28', 'hot', 5) + P('M148 10H250V40', 'cold', 5) + times(3, (i) => P(`M${158 + i * 32} 10V24`, 'cold', 3.4) + P(`M${168 + i * 32} -2V24`, 'hot', 3.4)) +
  r(246, 26, 70, 94, 'p', 4) + ci(281, 62, 28, 'c') + `<g class="spin fast" style="transform-origin:281px 62px">${times(4, (i) => `<path d="M281 62c8 -6 11 -17 6 -25c-9 3 -13 13 -6 25z" class="a" transform="rotate(${i * 90} 281 62)"/>`)}</g>` + ci(281, 62, 4.5, 'n') + times(3, (i) => r(254, 98 + i * 6, 54, 3.4, 'b', 1)) + G(276, 18, 1.1, steam(0, 0));

const capex =
  r(60, 28, 160, 92, 'n', 2) + times(2, (j) => times(4, (i) => r(66 + i * 38, 34 + j * 43, 34, 37, j ? 'c' : i < 2 ? 'c' : 'hill', 1))) + times(4, (i) => rack(71 + i * 38, 112, 24, 32, 4)) + times(2, (i) => rack(71 + i * 38, 70, 24, 32, 4)) +
  P('M36 120V-48', 'sm', 6) + P('M14 -48H268', 'sm', 6) + P('M36 -68L14 -48M36 -68L160 -48M36 -68V-48', 'sn', 1.6) + r(24, -40, 24, 20, 'g', 2) + r(10, -46, 16, 14, 'n', 1) + pa('M184 -45V0', 'sn') + rack(171, 38, 26, 34, 4, { body: 'a' }) + pa('M171 4l13 -10l13 10', 'sn') + r(22, 112, 28, 8, 'n', 1) +
  times(9, (i) => `<ellipse cx="258" cy="${114 - i * 8}" rx="20" ry="6" class="n"/><ellipse cx="258" cy="${112 - i * 8}" rx="20" ry="6" class="g"/>`) + times(5, (i) => `<ellipse cx="298" cy="${114 - i * 8}" rx="18" ry="6" class="n"/><ellipse cx="298" cy="${112 - i * 8}" rx="18" ry="6" class="g"/>`) +
  G(298, 76, 1, person(0, 0, { top: 'a', skin: 2, arm: 'up', flip: true })) + G(112, 28, 1, person(0, 0, { top: 'g', skin: 1, hair: 2, arm: 'up' }));

const safety =
  pa('M160 -66c26 18 54 24 82 24c4 66 -20 122 -82 162c-62 -40 -86 -96 -82 -162c28 0 56 -6 82 -24z', 'd') + pa('M160 -52c22 14 46 20 70 21c2 54 -20 100 -70 134c-50 -34 -72 -80 -70 -134c24 -1 48 -7 70 -21z', 'b') +
  bot(160, 90, { s: 2.2, arm: 'down' }) + r(178, 44, 26, 26, 'g', 13) + tick(184.500, 57, 1.25, 'sn') +
  G(40, 120, 1.7, person(0, 0, { top: 'a', skin: 1, hair: 2, arm: 'out' })) + r(54, 60, 30, 38, 'n', 2) + r(57, 63, 24, 32, 'p', 1) + tick(61, 71, 0.8, 'sa') + tick(61, 84, 0.8, 'sa') + r(71, 69, 8, 2.4, 'b') + r(71, 82, 8, 2.4, 'b') +
  r(276, 30, 6, 80, 'n', 1) + ci(279, 28, 5, 'g') + P('M250 38H308', 'sn', 4) + P('M250 38L238 70M250 38L262 70M308 38L296 70M308 38L320 70', 'sm', 1.8) + pa('M234 70h32a16 9 0 0 1 -32 0zM292 70h28a14 9 0 0 1 -28 0z', 'a') + r(254, 110, 50, 10, 'd', 3);

const bike =
  r(0, 114, 320, 6, 'd', 2) + ci(108, 78, 36, 'n') + ci(108, 78, 31, 'c') + ci(212, 78, 36, 'n') + ci(212, 78, 31, 'c') +
  P(times(6, (i) => { const t = (i * Math.PI) / 6, c = Math.cos(t) * 30, s = Math.sin(t) * 30; return `M${(108 - c).toFixed(1)} ${(78 - s).toFixed(1)}L${(108 + c).toFixed(1)} ${(78 + s).toFixed(1)}M${(212 - c).toFixed(1)} ${(78 - s).toFixed(1)}L${(212 + c).toFixed(1)} ${(78 + s).toFixed(1)}`; }), 'sm', 1) +
  P('M108 78L134 32H192L160 78ZM134 32L160 78M212 78L192 32L186 16', 'arm', 6.5) + r(122, 22, 28, 7, 'n', 3) + P('M176 14H196l8 8', 'sn', 5) + ci(160, 78, 8, 'n') +
  bot(140, 60, { s: 1.85, arm: 'out', legs: false }) + P('M136 42L166 56L158 84M146 42L172 62L168 88', 'limb', 6) + r(150, 82, 18, 6, 'n', 2) + r(160, 87, 18, 6, 'n', 2) +
  G(40, 114, 1.75, person(0, 0, { top: 'g', skin: 1, hair: 2, arm: 'out' })) + P('M58 80L118 36', 'sk1', 5) +
  pa('M286 114l10 -34h5l10 34z', 'g') + r(291.500, 93, 14, 6, 'p') + bubble(212, -62, 84, 40, 'p', -1) + pa('M224 -34c12 -16 22 -16 34 -6s16 -4 24 -10', 'sa') + ci(282, -50, 4, 'g');

// ───────────── AI 工具與資安 (whatever means harm is red: the hue BAD) ─────────────
const BAD = 'foundry-packaging';
const padlock = (x: number, y: number, s = 1, c = 'g') => G(x, y, s, P('M-5.500 1v-6a5.500 5.500 0 0 1 11 0v6', 'sm', 3.2) + r(-9.5, 0, 19, 15, c, 2.5) + ci(0, 6, 2.5, 'n') + r(-1.1, 6, 2.2, 5.5, 'n'));
/** Key: (x, y) is the middle of its ring, the shaft points down before `rot`. */
const key = (x: number, y: number, s = 1, rot = 0, c = 'sg') => `<g transform="translate(${x} ${y}) rotate(${rot}) scale(${s})"><circle r="4.800" class="${c}" style="stroke-width:3.4"/>${P('M0 5V19M0 18h5M0 13h4', c, 3.2)}</g>`;

// 111: the new home help. One key at a time, the rest stays with the owner, the front door has two locks, the one outside only wears the mask
const newHelp =
  pa('M90 -8L204 -68L318 -8z', 'd') + r(98, -8, 212, 128, 'n', 1) + r(98, -8, 58, 128, 'b') + r(162, -4, 142, 124, 'c') +
  r(107, 34, 40, 86, 'd', 2) + r(112, 40, 30, 26, 'a', 1.5) + r(112, 96, 30, 20, 'a', 1.5) + padlock(127, 76, 0.95) + r(110, 8, 34, 16, 'n', 2) + times(4, (i) => ci(116.5 + i * 7, 16, 2.1, i === 3 ? 'p' : 'g')) +
  r(172, 32, 122, 5, 'n', 1) + r(178, 2, 34, 30, 'a', 2) + r(178, 2, 6, 30, 'd', 1) + padlock(200, 13, 0.72) + r(250, -2, 38, 34, 'n', 3) + r(254, 2, 30, 26, 'b', 2) + ci(269, 15, 8, 'n') + P('M269 9.500v11M263.500 15h11', 'sm', 2) +
  bot(188, 120, { s: 1.5, arm: 'out' }) + G(264, 120, 1.9, person(0, 0, { top: 'g', skin: 1, hair: 1, arm: 'out', flip: true })) + key(230, 64, 1.05, 10) +
  '<circle cx="284" cy="85" r="7.500" class="sm" style="stroke-width:2.600"/>' + key(278, 95, 0.66, 22) + key(285, 97, 0.66) + key(292, 94, 0.66, -22) + P('M273 82l9 -4', 'sk1', 5.6) +
  K(BAD, '<path d="M58 30a13 13 0 0 1 17 0M53 23a21 21 0 0 1 27 0" class="sa" style="stroke-width:3"/>') +
  G(36, 120, 1.85, person(0, 0, { top: 'a', skin: 2, arm: 'out' }) + pa('M-5.400 -29.500a5.400 5.400 0 0 1 10.800 0z', 'n') + r(-1.5, -29.6, 6, 2.6, 'n', 1)) + P('M62 86V72', 'sn', 3.4) + botHead(68, 78, 2.05);

// 215: the same cook in a kitchen: what is in the fridge, which tools hang there, the house rules, the boss who nods first
const kitchen =
  r(4, -46, 66, 166, 'm', 6) + r(10, -40, 54, 104, 'night', 3) + times(3, (i) => r(10, -8 + i * 28, 54, 3, 'm')) + K('foundation-models', r(15, -30, 16, 22, 'a', 2) + r(34, -24, 11, 16, 'b', 2)) + ci(54, -14, 6, 'g') +
  r(15, 4, 20, 16, 'p', 2) + r(18, 9, 14, 3, 'a', 1) + K(BAD, ci(45, 13, 6.5, 'a') + ci(56, 14, 5, 'a')) + K('networking-optics', r(15, 33, 13, 15, 'a', 2) + r(31, 28, 13, 20, 'b', 2)) + pa('M48 48c-2 -10 0 -16 6 -20c4 6 6 12 4 20z', 'leaf') + r(10, 70, 54, 44, 'p', 3) + r(26, 76, 22, 4, 'n', 2) +
  P('M80 -52H128', 'sm', 4) + P('M90 -52v18M106 -52v10M121 -52v16', 'sn', 2.6) + ci(90, -24, 12, 'n') + ci(90, -24, 8, 'd') + pa('M102 -42h8v26c-6 -3 -8 -9 -8 -15z', 'p') + pa('M116 -36h10v7a5 6 0 0 1 -10 0z', 'm') +
  bot(150, 104, { s: 2.05, arm: 'out', legs: false }) + ci(136, -9, 11, 'p') + ci(164, -9, 11, 'p') + ci(150, -16, 14, 'p') + r(132, -6, 36, 18, 'p', 2) + r(132, 5, 36, 6, 'a', 1.5) +
  r(186, -56, 50, 62, 'n', 3) + r(190, -52, 42, 54, 'p', 1.5) + times(3, (i) => tick(195, -39 + i * 17, 0.95, 'sa') + r(210, -43 + i * 17, 17, 4, 'b', 1)) +
  r(76, 84, 180, 8, 'p', 2) + r(80, 92, 172, 28, 'a', 2) + times(3, (i) => r(86 + i * 56, 98, 48, 16, 'd', 2) + r(101 + i * 56, 103, 18, 3.6, 'p', 1.5)) +
  r(86, 79, 38, 5, 'b', 1.5) + times(4, (i) => ci(93 + i * 7, 76, 3.6, i % 2 ? 'g' : 'leaf')) + r(194, 78, 56, 6, 'n', 2) + times(3, (i) => pa(`M${206 + i * 13} 78c-3 -5 0 -9 3 -13c1 4 5 6 3 13z`, 'g')) + r(202, 50, 44, 12, 'n', 4) + P('M204 55L196 55', 'sn', 5) + K('foundation-models', ci(216, 38, 5, 'a')) + ci(230, 30, 5, 'g') + K(BAD, ci(236, 43, 4, 'a')) +
  G(290, 120, 1.9, person(0, 0, { top: 'd', skin: 3, hair: 1, arm: 'up', flip: true })) + bubble(252, -8, 62, 40, 'p', -1) + tick(271, 12, 2.1, 'sa');

// 216: office manuals. Titles on the spine, one binder taken out and opened, its steps followed
const binder = (x: number, c: string, label: string) =>
  r(x, -30, 22.5, 92, c, 2.5) + r(x + 3, -23, 16.5, 40, 'p', 2) + T(x + 11.3, -7.5, 13, label[0]!) + T(x + 11.3, 9.5, 13, label[1]!) + ci(x + 11.3, 41, 5.4, 'n') + ci(x + 11.3, 41, 2.4, 'p');
const manuals =
  r(2, 62, 172, 8, 'p', 2) + r(6, 70, 164, 50, 'd', 2) + times(2, (i) => r(12 + i * 78, 76, 74, 38, 'a', 2) + r(i ? 96 : 73, 91, 6, 9, 'p', 2)) +
  binder(6, 'a', '會議') + binder(30, 'b', '報價') + binder(54, 'd', '客服') + '<rect x="79.500" y="-28.500" width="19.500" height="89" rx="2.500" class="scan"/>' + binder(102, 'a', '出差') + binder(126, 'b', '盤點') + `<g transform="rotate(7 160 62)">${binder(148, 'd', '採購')}</g>` +
  P('M89 -38C98 -76 190 -84 206 28', 'flow', 3.2) + pa('M199 24h14l-7 13z', 'g') +
  bot(252, 108, { s: 2.15, legs: false }) + P('M231 60L214 70M273 60L290 70', 'limb', 6) +
  pa('M196 44c18 -7 40 -6 56 3c16 -9 38 -10 56 -3v48h-112z', 'g') + pa('M201 47c16 -5 34 -4 49 4v38c-15 -7 -33 -8 -49 -4zM254 51c15 -8 33 -9 49 -4v38c-16 -4 -34 -3 -49 4z', 'p') +
  times(3, (i) => ci(210, 56.5 + i * 10, 4.2, 'a') + r(218, 54.5 + i * 10, [25, 20, 23][i]!, 4, 'b', 1)) + r(261, 53, 35, 22, 'c', 1.5) + pa('M265 72v-7h5v7zM273 72v-13h5v13zM281 72v-10h5v10z', 'a') + r(261, 79, 28, 3.6, 'b', 1) +
  r(180, 90, 140, 8, 'p', 2) + r(186, 98, 7, 22, 'n') + r(307, 98, 7, 22, 'n') + r(208, 104, 84, 16, 'c', 2) + r(238, 109, 24, 4, 'd', 2);

// 217: the secretary that cannot tell the owner's word from a line hidden in a letter
const hiddenLine =
  pa('M8 52L70 12L132 52z', 'd') + r(8, 52, 124, 68, 'd', 3) +
  r(20, -64, 100, 150, 'p', 3) + r(30, -53, 46, 7, 'a', 2) + times(2, (i) => r(30, -38 + i * 11, [78, 64][i]!, 5, 'b', 1.5)) + times(2, (i) => r(30, 28 + i * 11, [78, 52][i]!, 5, 'b', 1.5)) +
  pa('M8 54L70 92L132 54V117a3 3 0 0 1 -3 3H11a3 3 0 0 1 -3 -3z', 'a') + pa('M10 119L58 84.500L70 92L82 84.500L130 119z', 'b') +
  P('M92 22L114 46', 'sn', 8) + ci(74, 3, 28, 'n') + ci(74, 3, 23, 'c') + K(BAD, r(56, -6, 36, 7, 'a', 2) + r(56, 5, 26, 7, 'a', 2) + P('M100 -8C130 -34 160 -34 186 -6', 'sa', 4.5) + pa('M182 -14l14 17l-20 -4z', 'a')) +
  bot(212, 120, { s: 2.1 }) + P('M286 -22C268 -40 250 -36 240 -10', 'sg', 4.5) + pa('M247 -12l-13 14l-1 -20z', 'g') +
  r(186, 66, 52, 34, 'g', 3) + r(186, 61, 22, 10, 'g', 2) + r(192, 72, 40, 22, 'p', 1.5) + padlock(212, 77, 0.8, 'a') + ci(184, 93, 4.8, 'm') + ci(240, 93, 4.8, 'm') +
  G(292, 120, 1.9, person(0, 0, { top: 'd', skin: 1, hair: 2, arm: 'up', flip: true })) + bubble(264, -28, 52, 34, 'p') + r(272, -20, 34, 5, 'g', 1.5) + r(272, -11, 22, 5, 'g', 1.5);

// 218: parcels written by strangers go through a scanner before the robot may use them
const parcel = (x: number, y: number, w: number, h: number, c: string, inner: string) => r(x, y - h, w, h, c, 2) + r(x + w / 2 - 3, y - h, 6, h, 'c') + r(x + w / 2 - 12, y - h * 0.5 - 11, 24, 22, 'p', 2) + G(x + w / 2, y - h * 0.5, 1, inner);
const PLUG = P('M-4 -7v4M4 -7v4', 'sn', 2.4) + r(-6.5, -3, 13, 6, 'n', 1.5) + P('M0 3v5', 'sn', 2.4);
const BOOK = pa('M-8 -6c3 -1.500 6 -1 8 1c2 -2 5 -2.500 8 -1v11c-3 -1.500 -6 -1 -8 1c-2 -2 -5 -2.500 -8 -1z', 'n') + P('M0 -5v11', 'sp', 1.2);
const PIECE = pa('M-7 -4h4.500a2.800 2.800 0 1 1 5 0h4.500v4a2.800 2.800 0 1 1 0 5v3h-14z', 'n');
const bug = (x: number, y: number, s: number) =>
  G(x, y, s, P('M-6 -3l-6 -4M-7 1h-7M-6 5l-6 5M6 -3l6 -4M7 1h7M6 5l6 5M-2.500 -9l-3 -5M2.500 -9l3 -5', 'sa', 2) + '<ellipse cx="0" cy="2" rx="7" ry="9" class="a"/>' + ci(0, -8, 4, 'a') + P('M0 -5v15', 'sn', 1.6));
const scanner =
  bot(290, 118, { s: 1.85, arm: 'down' }) +
  times(4, (i) => r(18 + i * 77, 98, 9, 22, 'm')) + r(0, 88, 320, 14, 'n', 7) + times(16, (i) => ci(10 + i * 20, 95, 3.4, 'm')) +
  r(150, -2, 20, 14, 'm') + r(106, 8, 108, 80, 'a', 5) + r(106, 8, 108, 15, 'd', 4) + times(3, (i) => ci(116 + i * 9, 15.5, 2.8, ['g', 'p', 'p'][i]!)) + r(122, 32, 76, 56, 'night', 3) +
  parcel(136, 88, 48, 40, 'b', PLUG) + times(6, (i) => r(124 + i * 12.2, 32, 10, 13, i % 2 ? 'm' : 'c', 1)) +
  r(74, -70, 172, 70, 'n', 5) + r(79, -65, 162, 60, 'night', 2) + '<rect x="129" y="-59" width="62" height="48" rx="4" class="sm" style="stroke-width:2.400"/>' + K(BAD, bug(160, -36, 1.4)) + P('M85 -35H121M199 -35H235', 'scan', 2.6) +
  parcel(4, 88, 42, 38, 'a', PIECE) + parcel(54, 88, 44, 48, 'd', BOOK) + parcel(220, 88, 40, 38, 'a', PIECE) + ci(240, 38, 10.5, 'g') + tick(234, 39, 1.15, 'sn');

// 315: a hundred temps on one day: a register, a badge each, a guarded vault, a camera
const badge = (x: number, y: number, s: number, hue: SegmentId) => K(hue, G(x, y, s, P('M-5 -9L0 0L5 -9', 'sa', 2) + r(-7, 0, 14, 17, 'p', 2) + r(-7, 0, 14, 5, 'a', 2) + ci(0, 9, 2.6, 'n') + r(-4, 13, 8, 1.8, 'm')));
const staffing =
  r(4, -64, 126, 66, 'n', 4) + times(8, (i) => {
    const x = 9 + (i % 4) * 29.6, y = -59 + Math.floor(i / 4) * 29;
    return i === 6 ? `<rect x="${x + 1}" y="${y + 1}" width="25" height="24" rx="2" class="scan"/>` : r(x, y, 27, 26, 'c', 2) + botHead(x + 13.5, y + 18, 1) + r(x + 5, y + 21, 17, 2.4, 'a', 1);
  }) +
  G(40, 118, 1.85, person(0, 0, { top: 'd', skin: 1, hair: 1, arm: 'out' })) + r(4, 84, 84, 7, 'p', 2) + r(8, 91, 76, 29, 'a', 2) + sheet(14, 78, 30, 6, 1) + badge(74, 62, 1.05, 'apps-agents') +
  pa('M186 -40L98 58H206z', 'halo') + K('apps-agents', bot(110, 120, { s: 1.4 })) + K('cloud-neocloud', bot(150, 120, { s: 1.4 })) + K('ai-accelerators', bot(190, 120, { s: 1.4 })) + badge(150, 88, 0.95, 'cloud-neocloud') + badge(190, 88, 0.95, 'ai-accelerators') +
  r(218, -20, 98, 140, 'd', 3) + r(224, -14, 86, 134, 'b', 2) + ci(267, 52, 36, 'n') + ci(267, 52, 30, 'm') + P('M267 32V72M247 52H287M253 38L281 66M281 38L253 66', 'sn', 4) + ci(267, 52, 8, 'g') + padlock(243, 98, 0.8) + padlock(291, 98, 0.8) +
  P('M212 -58L240 -58M240 -64V-20', 'sn', 5) + `<g transform="rotate(-42 200 -52)">${r(186, -61, 34, 17, 'n', 3)}${r(179, -58, 9, 11, 'm', 1)}${ci(212, -52.500, 2.6, 'g')}</g>`;

// ───────────── /learn/ title band: three levels of giant books, each resting on the one below ─────────────
const tome = (x: number, y: number, w: number, hue: SegmentId, label = '') =>
  K(hue, r(x, y, w, 28, 'a', 4) + r(x + 9, y, 5, 28, 'd') + r(x + w - 24, y, 5, 28, 'd') + r(x + w - 12, y + 4, 12, 20, 'p', 1) + r(x + w - 12, y + 9, 12, 1.4, 'b') + r(x + w - 12, y + 14, 12, 1.4, 'b') + r(x + w - 12, y + 19, 12, 1.4, 'b') +
    (label ? T(x + 26, y + 19.5, 16, label, 'p', false).replace('middle', 'start') : r(x + 24, y + 12, Math.max(8, w - 70), 4, 'b', 2)));
const G1 = 'cloud-neocloud', G2 = 'servers-systems', G3 = 'ai-accelerators';
export const STUDY =
  G(8, -128, 0.62, pa(cloudShape, 'p')) + G(-34, -66, 0.34, pa(cloudShape, 'p')) +
  tome(12, 91, 150, G1) + tome(166, 91, 166, G1) + tome(20, 61, 112, G1, '入門') + tome(136, 61, 92, G1) + tome(232, 61, 96, G1) +
  tome(126, 31, 108, G2) + tome(238, 31, 92, G2) + tome(118, 1, 106, G2, '進階') + tome(228, 1, 100, G2) +
  tome(226, -29, 104, G3) + tome(218, -59, 110, G3, '深入') +
  G(64, 61, 1.65, person(0, 0, { top: 'g', skin: 1, hair: 1, arm: 'up' })) + K(G1, books(24, 61, 3, 2, 30)) +
  K(G2, bot(166, 1, { s: 1.3, arm: 'up' }) + pile(188, 1, 4, 24)) +
  G(256, -59, 1.3, person(0, 0, { top: 'p', skin: 3, arm: 'out' })) + r(306, -110, 3, 51, 'n', 1) + pa('M309 -109l24 8l-24 8z', 'g');
export const STUDY_VIEWBOX = '0 -114 340 236';

/** Head of the 「生活化比喻」 callout: someone explains, a robot gets it. */
export const TALK_VIEWBOX = '4 52 124 68';
export const TALK =
  G(22, 120, 1.35, person(0, 0, { top: 'a', skin: 1, hair: 1, arm: 'out' })) + bubble(38, 54, 42, 30, 'c') +
  ci(59, 65, 7, 'g') + r(56, 71, 6, 5, 'g', 1) + r(56, 77, 6, 2.4, 'n', 1) + bot(106, 120, { s: 1.05, arm: 'up' });

// ───────────── registry ─────────────
export interface LearnDrawing {
  /** Hue of the title band and the card */
  hue: SegmentId;
  svg: string;
}
export const LEARN_ART: Record<string, LearnDrawing> = {
  'what-is-ai': { hue: 'ai-accelerators', svg: whatIsAi },
  'ai-supply-chain-map': { hue: 'energy-power', svg: supplyMap },
  'how-machines-learn': { hue: 'foundation-models', svg: howLearn },
  'neural-networks-101': { hue: 'networking-optics', svg: neural },
  'what-is-llm': { hue: 'cloud-neocloud', svg: llm },
  'why-gpus': { hue: 'ai-accelerators', svg: gpus },
  'how-chips-are-made': { hue: 'foundry-packaging', svg: chipsMade },
  'data-centers-101': { hue: 'datacenter-infra', svg: dc101 },
  'cloud-and-ai-business': { hue: 'servers-systems', svg: cloudBiz },
  'ai-apps-and-agents-101': { hue: 'apps-agents', svg: helpers },
  'ai-tools-safety-101': { hue: 'cloud-neocloud', svg: newHelp },
  'tokens-and-embeddings': { hue: 'networking-optics', svg: tokens },
  'transformer-and-attention': { hue: 'foundation-models', svg: attention },
  'pretraining-to-chat': { hue: 'cloud-neocloud', svg: chat },
  'reasoning-models': { hue: 'eda-ip-design', svg: reasoning },
  'multimodal-models': { hue: 'physical-ai', svg: multimodal },
  'rag-and-vector-search': { hue: 'devtools-data-mlops', svg: rag },
  'agents-and-mcp': { hue: 'apps-agents', svg: mcp },
  'open-vs-closed-models': { hue: 'servers-systems', svg: openClosed },
  'gpu-architecture': { hue: 'ai-accelerators', svg: room('ai-accelerators', 1.9) },
  'training-vs-inference-economics': { hue: 'datacenter-infra', svg: scale },
  'semiconductor-process-nodes': { hue: 'foundry-packaging', svg: nodes },
  'advanced-packaging-intro': { hue: 'semi-equipment-materials', svg: packaging },
  'memory-and-hbm': { hue: 'memory-storage', svg: memWall },
  'networking-for-ai': { hue: 'networking-optics', svg: netAi },
  'agent-harness': { hue: 'semi-equipment-materials', svg: kitchen },
  'agent-skills': { hue: 'foundation-models', svg: manuals },
  'prompt-injection': { hue: 'eda-ip-design', svg: hiddenLine },
  'agent-supply-chain': { hue: 'datacenter-infra', svg: scanner },
  'scaling-laws': { hue: 'foundation-models', svg: scaling },
  'post-training-deep': { hue: 'cloud-neocloud', svg: postTrain },
  'mixture-of-experts': { hue: 'eda-ip-design', svg: moe },
  'inference-optimization': { hue: 'apps-agents', svg: inference },
  'model-evaluation': { hue: 'devtools-data-mlops', svg: evaluation },
  'transistor-evolution': { hue: 'ai-accelerators', svg: transistors },
  'lithography-euv-high-na': { hue: 'semi-equipment-materials', svg: room('semi-equipment-materials', 1.74) },
  'advanced-packaging-deep': { hue: 'foundry-packaging', svg: bonding },
  'hbm-deep': { hue: 'memory-storage', svg: hbmTower },
  'interconnect-deep': { hue: 'networking-optics', svg: train },
  'datacenter-power-cooling': { hue: 'datacenter-infra', svg: powerCool },
  'ai-capex-economics': { hue: 'servers-systems', svg: capex },
  'ai-safety-and-regulation': { hue: 'physical-ai', svg: safety },
  'physical-ai-deep': { hue: 'physical-ai', svg: bike },
  'enterprise-agent-security': { hue: 'servers-systems', svg: staffing },
};
export const LEARN_VIEWBOX = '0 -70 320 192';
