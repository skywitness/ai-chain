// Drawings of the trends pages: one per kind of trend (240 wide) and the look-out of the title band (480 wide).
// Same vocabulary as plates/room-art.ts: floor line y = 120, a person is about 34 units tall, classes from plates.css.
import { r, ci, pa, times, person, rack, plant } from '../plates/draw';
import type { TrendCategory } from './trend-meta';

/** Stack of coins standing on y, n coins high. */
const coins = (x: number, y: number, n: number, w = 28, body = 'a', top = 'c') =>
  times(n, (i) => {
    const cy = y - 6 - i * 7;
    return pa(`M${x} ${cy}v4a${w / 2} 4 0 0 0 ${w} 0v-4z`, i % 2 ? 'd' : body) + `<ellipse cx="${x + w / 2}" cy="${cy}" rx="${w / 2}" ry="4" class="${i === n - 1 ? top : 'b'}"/>`;
  });

/** Chip in the middle, a memory stack on each side, a cold plate coming down on it. */
const hardware =
  r(28, 108, 142, 7, 'd', 2) + times(13, (i) => ci(36 + i * 10.6, 117, 2.4, 'g')) + r(36, 102, 126, 6, 'm', 1) +
  times(5, (i) => r(40, 95.5 - i * 7, 24, 5.6, i % 2 ? 'b' : 'a', 1) + r(134, 95.5 - i * 7, 24, 5.6, i % 2 ? 'b' : 'a', 1)) +
  r(70, 78, 58, 24, 'n', 1.5) + r(74, 82, 50, 16, 'c', 1) + times(6, (i) => times(2, (j) => r(76.500 + i * 7.900, 84 + j * 6.500, 6, 5, (i + j) % 3 ? 'a' : 'g', 0.6))) +
  pa('M64 100h6M64 93h6M128 100h6M128 93h6', 'sg') +
  r(68, 52, 62, 12, 'm', 2) + times(8, (i) => r(72 + i * 7.2, 64, 3.4, 6, 'm')) + pa('M99 20v32', 'sm') + r(86, 14, 26, 8, 'n', 2) +
  pa('M78 52V38c0 -6 4 -8 10 -8h88', 'cold') + pa('M120 52v-6c0 -5 3 -7 8 -7h48', 'hot') + pa('M99 70v5', 'sg') +
  rack(176, 120, 46, 98, 9) + person(16, 120, { top: 'a', skin: 2, hair: 0, arm: 'up' });

/** An agent robot working through a search tree: the bright path is the one it picks. */
const tree: Array<[number, number, number, number]> = [
  [108, 62, 136, 40], [108, 62, 136, 62], [108, 62, 136, 84], [136, 40, 164, 32], [136, 40, 164, 48], [136, 62, 164, 62], [136, 84, 164, 76], [136, 84, 164, 92],
];
const software =
  r(92, 14, 106, 92, 'n', 5) + r(96, 22, 98, 80, 'night', 2) + ci(98.500, 18, 1.500, 'a') + ci(103.500, 18, 1.500, 'g') +
  tree.map(([x1, y1, x2, y2]) => pa(`M${x1} ${y1}L${x2} ${y2}`, 'sa')).join('') +
  pa('M108 62L136 40L164 48L182 48', 'flow') +
  tree.map(([, , x, y]) => ci(x, y, 4.6, 'b')).join('') + ci(108, 62, 6, 'p') + ci(136, 40, 5.600, 'g') + ci(164, 48, 5.600, 'g') + r(176, 42, 12, 12, 'g', 2) + pa('M179 48l2.500 2.500l4.500 -5', 'sn') +
  r(138, 106, 14, 9, 'm') + r(122, 115, 46, 5, 'n', 1) +
  // robot
  `<g transform="translate(58 120)">${pa('M-10 -18h8v14h-8zM4 -18h8v14h-8z', 'm')}${r(-13, -5, 13, 5, 'n', 2)}${r(2, -5, 13, 5, 'n', 2)}${r(-17, -50, 36, 34, 'a', 8)}${r(-9, -42, 20, 12, 'night', 3)}${pa('M-5 -36h3l2 -3l3 6l2 -3h3', 'sg')}${pa('M1 -56v6', 'sm')}${r(-15, -82, 32, 26, 'p', 9)}${r(-10, -76, 22, 13, 'night', 5)}${ci(-4, -69.5, 2.400, 'g')}${ci(6, -69.5, 2.400, 'g')}${pa('M1 -82v-7', 'sm')}${ci(1, -91, 3, 'g')}${pa('M-15 -44l-9 12l4 12M17 -44l13 -6l8 -10', 'limb')}</g>` +
  person(218, 120, { top: 'p', skin: 3, hair: 1, arm: 'up', flip: true }) + r(14, 104, 14, 16, 'd', 2) + r(11, 101, 20, 4, 'n', 1);

/** Coin stacks growing towards a data centre under construction; the last stack is only planned. */
const market =
  pa('M10 98C60 94 104 80 134 46L166 12', 'sn') + pa('M166 12l-12 3M166 12l-2.500 12', 'sn') +
  coins(28, 120, 3) + coins(64, 120, 5) + coins(100, 120, 8) + coins(136, 120, 11) +
  times(4, (i) => ci([42, 78, 112, 146][i]!, [94, 82, 65, 33][i]!, 3.4, 'g')) +
  // crane and half-built hall
  r(180, 84, 50, 36, 'p', 2) + r(180, 84, 50, 8, 'b') + times(3, (i) => r(185 + i * 15, 98, 10, 14, 'c', 1) + r(185 + i * 15, 98, 10, 3, 'g')) + r(180, 68, 24, 16, 'c', 1) +
pa('M214 84V22h7V84M214 84l7 -12l-7 -12l7 -12l-7 -12l7 -12', 'sn') + pa('M186 24h50M218 10L190 24M218 10L234 24M218 10v14', 'sn') + r(226, 25, 9, 9, 'n', 1) + pa('M193 25v17', 'sm') + r(186, 42, 14, 9, 'a', 1) +
  person(14, 120, { top: 'a', skin: 1, hair: 2, arm: 'up' });

/** Government hall with a flag; a crate with a chip waits at the barrier. */
const policy =
  pa('M18 58L82 26L146 58z', 'a') + pa('M40 54L82 33L124 54z', 'c') + ci(82, 46, 6, 'g') + r(18, 58, 128, 7, 'd') +
  times(5, (i) => r(27 + i * 25, 65, 10, 37, 'p') + r(24.500 + i * 25, 65, 15, 4, 'b') + r(24.500 + i * 25, 98, 15, 4, 'b')) + r(72.500, 74, 19, 28, 'n', 1) +
  r(16, 102, 132, 6, 'b') + r(10, 108, 144, 6, 'c') + r(4, 114, 156, 6, 'b') + pa('M82 26V6', 'sn') + pa('M82 7c8 -4 12 4 21 0v11c-9 4 -13 -4 -21 0z', 'a') +
  // barrier and crate
  r(168, 90, 9, 30, 'n', 2) + r(166, 84, 13, 7, 'g', 2) + `<g transform="rotate(-24 172 96)">${times(5, (i) => r(172 + i * 13, 93, 13, 6, i % 2 ? 'p' : 'a'))}</g>` +
  r(192, 100, 34, 20, 'd', 2) + r(200, 103, 18, 14, 'n', 1.5) + r(203, 106, 12, 8, 'g', 1) + pa('M200 107h-4M200 113h-4M218 107h4M218 113h4', 'sm') +
  person(154, 120, { top: 'n', skin: 1, hair: 2, arm: 'out' });

export const TREND_ART: Record<TrendCategory, string> = { hardware, software, market, policy };
export const TREND_ART_W = 240;

/**
 * Title band of /trends/ (viewBox 0 -44 400 166): someone on a look-out follows the milestones ahead. Filled flags have
 * happened, white flags are announced, dashed ones are guesses; the city of the future lies behind the last hill.
 */
const flag = (x: number, y: number, kind: 'done' | 'plan' | 'guess', s = 1) =>
  `<g transform="translate(${x} ${y}) scale(${s})">${pa('M0 0V-38', 'sn')}${
    kind === 'guess' ? '<path d="M1 -38h22l-6 7l6 7h-22z" class="sn" stroke-dasharray="3 3"/>' : pa('M1 -38h22l-6 7l6 7h-22z', kind === 'done' ? 'a' : 'p')
  }${ci(0, 0, 2.6, kind === 'done' ? 'a' : 'p')}</g>`;
const block = (x: number, y: number, w: number, h: number, c: string) =>
  r(x, y - h, w, h, c, 1.5) + times(Math.floor((h - 6) / 7), (i) => times(Math.floor((w - 3) / 5.5), (j) => ((i * 3 + j * 5 + w) % 4 ? r(x + 3 + j * 5.500, y - h + 4 + i * 7, 3, 3.6, 'g', 0.5) : '')));
export const TREND_HERO_BOX = '0 -44 400 166';
export const TREND_HERO =
  ci(292, 12, 50, 'halo') + ci(292, 12, 33, 'g') +
  block(236, 66, 17, 48, 'd') + block(256, 62, 22, 30, 'a') + block(281, 58, 15, 62, 'd') + block(299, 56, 24, 40, 'a') + block(326, 54, 17, 72, 'd') + block(346, 50, 26, 34, 'a') + block(375, 50, 16, 54, 'd') +
  pa('M334 -18v-14', 'sn') + ci(334, -33, 2.4, 'g') +
  pa('M120 120C176 74 220 72 262 60C308 46 350 54 390 42C410 38 424 78 432 120z', 'b') + pa('M66 120C140 92 204 104 270 88C326 74 364 82 392 74C414 70 432 92 440 120z', 'c') +
  pa('M104 119C176 98 222 111 282 96C326 85 360 90 396 82', 'flow') +
  flag(142, 109, 'done', 1.05) + flag(186, 106, 'done', 0.98) + flag(228, 104.500, 'done', 0.9) + flag(268, 99, 'plan', 0.82) + flag(306, 91, 'plan', 0.74) + flag(342, 87.500, 'guess', 0.66) + flag(376, 86, 'guess', 0.58) +
  // look-out
  pa('M20 46L10 120M92 46L102 120M15 82L97 82M17 64L99 104M95 64L13 104', 'sn') + r(6, 42, 100, 7, 'n', 1.5) + pa('M9 42V20M56 42V20M103 42V20M9 21h94', 'sm') +
  person(30, 42, { top: 'a', skin: 1, hair: 1, arm: 'out' }) + pa('M66 42L60 10L54 42M60 42V10', 'sn') +
  `<g transform="rotate(-10 60 8)">${r(38, 3, 10, 7, 'm', 1.5)}${r(46, 1, 34, 11, 'd', 2)}${r(76, -2, 28, 17, 'a', 2)}${r(101, -4, 5, 21, 'n', 1.5)}</g>` +
  plant(120, 120);
