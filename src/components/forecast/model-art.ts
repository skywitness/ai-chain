// Drawings of the financial-model pages (docs/ILLUSTRATIONS.md): one prop per company (what its revenue is made of),
// about 120 wide and standing on y = 120, and the scene of the page titles — the prop, an analyst, and a chart board
// that shows the company's real quarterly revenue with the model's base forecast and its bear–bull range.
import { bubble, ci, hbmStack, pa, person, plant, r, times, wafer } from '../plates/draw';
import type { FcCompany } from '../../lib/forecast-config';

/** Shelving with boxes of flash bought in earlier quarters, and the drive they become. */
const phison =
  times(2, (i) => r(4 + i * 70, 14, 4, 106, 'n', 1)) + times(3, (i) => r(2, 46 + i * 34, 78, 4, 'm', 1)) +
  times(3, (row) => times(3, (i) => (row === 0 && i === 2 ? '' : r(11 + i * 21, 24 + row * 34, 18, 22, ['c', 'b', 'a'][row]!, 1.5) + r(14 + i * 21, 28 + row * 34, 12, 3, 'p') + r(14 + i * 21, 38 + row * 34, 7, 4, 'g', 0.8)))) +
  r(88, 32, 32, 82, 'd', 3) + r(92, 38, 24, 17, 'g', 1.5) + r(95, 41, 18, 11, 'n', 1) + r(92, 60, 24, 20, 'n', 1.5) + r(95, 63, 12, 2, 'b') + r(92, 84, 24, 20, 'n', 1.5) + r(95, 87, 12, 2, 'b') + times(6, (i) => r(91 + i * 4.6, 108, 3, 8, 'g')) + r(84, 114, 40, 6, 'n', 1.5);
/** Wafer and the stacked memory cut from it. */
const micron =
  pa('M10 120l8 -10h40l8 10z', 'd') + wafer(38, 74, 36) + r(76, 109, 44, 11, 'n', 2) + r(79, 107, 38, 4, 'm', 1) + hbmStack(83, 30, 12);
/** Wafer with a handling arm and a stack of finished packages. */
const tsmc =
  pa('M46 120l8 -10h48l8 10z', 'd') + wafer(78, 71, 39) + r(4, 108, 30, 12, 'd', 2) + pa('M19 108L12 70L40 50', 'arm') + ci(19, 108, 5.5, 'p') + ci(12, 70, 4.5, 'p') + pa('M38 46l10 -4M40 55l11 -1', 'sm');
/** Accelerator with its memory stacks on a rack-sized stand. */
const nvidia =
  pa('M22 120l8 -12h64l8 12z', 'd') + r(4, 30, 116, 78, 'n', 4) + r(10, 36, 104, 66, 'c', 2) +
  times(2, (d) => r(33 + d * 30, 42, 27, 54, 'a', 1.5) + times(4, (i) => times(3, (j) => r(36 + d * 30 + j * 7.4, 45 + i * 12.6, 5.6, 9.6, (i + j + d) % 2 ? 'b' : 'd', 0.8)))) +
  r(60, 42, 3, 54, 'g') + `<g style="--k: var(--hue-memory-storage)">${times(3, (i) => r(14, 42 + i * 18.6, 15, 16.6, 'a', 1) + r(95, 42 + i * 18.6, 15, 16.6, 'a', 1) + r(16, 46 + i * 18.6, 11, 1.8, 'p') + r(97, 46 + i * 18.6, 11, 1.8, 'p'))}</g>` +
  times(5, (i) => pa(`M${22 + i * 20} 30v-12`, 'flow'));
/** Phone with its chip, and the data-centre ASIC that joins it. */
const mediatek =
  r(6, 10, 54, 110, 'n', 8) + r(10, 17, 46, 95, 'night', 4) + times(3, (i) => pa(`M${23 + i * 10} 44v44`, 'sg')) + r(18, 50, 30, 30, 'a', 2.5) + r(23, 55, 20, 20, 'c', 1.5) + r(28, 60, 10, 10, 'd', 1) +
  pa('M22 31a16 16 0 0 1 22 0M27 36a9 9 0 0 1 12 0', 'sa') + ci(33, 116, 1.6, 'm') +
  pa('M74 120l6 -9h30l6 9z', 'd') + times(4, (i) => pa(`M${80 + i * 10} 52v62`, 'sm') + pa(`M66 ${66 + i * 10}h58`, 'sm')) + r(71, 58, 48, 48, 'n', 3) + r(76, 63, 38, 38, 'b', 1.5) + times(2, (i) => times(2, (j) => r(80 + i * 16, 67 + j * 16, 14, 14, (i + j) % 2 ? 'a' : 'p', 1)));
/** Rocket on its pad, ground dish, and a satellite overhead. */
const spacex =
  pa('M14 120l5 -8h46l5 8z', 'n') + pa('M31 84L14 104v10h17zM53 84l17 20v10H53z', 'a') + r(34, 106, 16, 7, 'n', 1) +
  pa('M30 108V40C30 18 36 2 42 -6c6 8 12 24 12 46v68z', 'p') + pa('M31 22c2 -12 7 -22 11 -28c4 6 9 16 11 28z', 'a') + r(30, 78, 24, 5, 'b') + ci(42, 42, 6.5, 'n') + ci(42, 42, 4, 'b') +
  r(94, 88, 4, 32, 'm') + pa('M82 120l5 -6h18l5 6z', 'n') + pa('M76 66a24 24 0 0 0 38 26z', 'a') + pa('M95 79L107 62', 'sn') + ci(108, 61, 3.4, 'g') + pa('M101 48a16 16 0 0 1 20 14M103 38a26 26 0 0 1 28 19', 'scan') +
  r(82, 4, 11, 13, 'n', 2) + r(60, 6, 20, 9, 'b', 1) + r(95, 6, 20, 9, 'b', 1) + pa('M66 6v9M73 6v9M101 6v9M108 6v9', 'sp');
/** Car at the charger, battery packs beside it. */
const tesla =
  `<g transform="translate(-306 5.600) scale(.95)">${pa('M334 108v-14c0 -6 5 -9 12 -10l20 -3l18 -17c3 -3 7 -4 12 -4h20c6 0 10 2 13 6l12 16l12 4c5 1 7 4 7 9v13z', 'a')}${pa('M378 82l11 -12c2 -2 4 -3 7 -3h8v15zM408 67h6c4 0 6 1 8 4l7 11h-21z', 'night')}${r(334, 96, 9, 5, 'g', 2)}${r(451, 95, 9, 5, 'p', 1)}${r(330, 106, 134, 5, 'd', 2)}${ci(360, 109, 11, 'n')}${ci(360, 109, 5, 'm')}${ci(434, 109, 11, 'n')}${ci(434, 109, 5, 'm')}</g>` +
  r(2, 34, 20, 86, 'n', 3) + r(5, 38, 14, 20, 'c', 1.5) + pa('M13 40l-6 9h5l-2 8l7 -11h-5l2 -6z', 'g') + r(5, 64, 14, 4, 'a') + pa('M20 74C34 84 20 98 34 95', 'sg');
/** Neural network on a plinth, answering in a speech bubble. */
const NODES: Array<[number, number]> = [[22, 74], [40, 46], [42, 92], [66, 30], [66, 66], [70, 98], [92, 46], [96, 82], [112, 64]];
const LINKS: Array<[number, number]> = [[0, 1], [0, 2], [0, 4], [1, 3], [1, 4], [2, 4], [2, 5], [3, 4], [3, 6], [4, 5], [4, 6], [4, 7], [5, 7], [6, 7], [6, 8], [7, 8]];
const anthropic =
  pa('M22 120l12 -9h64l12 9z', 'd') + ci(67, 65, 52, 'halo') +
  LINKS.map(([p, q], i) => pa(`M${NODES[p]![0]} ${NODES[p]![1]}L${NODES[q]![0]} ${NODES[q]![1]}`, i % 4 === 0 ? 'flow' : 'sa')).join('') +
  NODES.map(([x, y], i) => ci(x, y, i === 4 ? 9 : 5 + (i % 3), i === 4 ? 'g' : i % 3 ? 'a' : 'p')).join('') +
  bubble(82, -8, 46, 24, 'p') + r(88, -2, 32, 3, 'b') + r(88, 4, 22, 3, 'b');

export const MODEL_PROP: Record<FcCompany, string> = { phison, micron, tsmc, nvidia, mediatek, spacex, tesla, anthropic };

export interface BoardData {
  /** reported revenue, oldest first */
  hist: number[];
  /** forecast quarters: base with its lowest and highest scenario */
  fc: Array<{ base: number; lo: number; hi: number }>;
}
/** Path with extra attributes (dash, width, opacity). */
const line = (d: string, c: string, extra: string) => `<path d="${d}" class="${c}" ${extra}/>`;
const f1 = (v: number) => Math.round(v * 10) / 10;
/** Bars of a board area: segment colour = reported, yellow = base forecast, whisker = bear–bull range. */
export const boardBars = ({ hist, fc }: BoardData, x: number, y: number, w: number, h: number) => {
  const max = Math.max(...hist, ...fc.map((q) => q.hi), 1);
  const step = w / Math.max(1, hist.length + fc.length);
  const bw = f1(step * 0.62);
  const top = (v: number) => f1((v / max) * h);
  return (
    hist.map((v, i) => r(f1(x + i * step), f1(y + h - top(v)), bw, top(v), 'a', 0.8)).join('') +
    fc
      .map((q, i) => {
        const bx = f1(x + (hist.length + i) * step);
        const mid = f1(bx + bw / 2);
        return r(bx, f1(y + h - top(q.base)), bw, top(q.base), 'g', 0.8) + (q.hi - q.lo > max * 0.01 ? pa(`M${mid} ${f1(y + h - top(q.lo))}V${f1(y + h - top(q.hi))}M${f1(mid - 2)} ${f1(y + h - top(q.hi))}h4M${f1(mid - 2)} ${f1(y + h - top(q.lo))}h4`, 'sp') : '');
      })
      .join('')
  );
};
/** Chart board on wheels, its top half filling the upper right of the scene. */
const BX = 122;
const BW = 180;
const board = (inner: string) =>
  r(BX + 24, 44, 5, 72, 'm') + r(BX + BW - 29, 44, 5, 72, 'm') + r(BX + 24, 84, BW - 48, 4, 'm', 1) + r(BX + 13, 115, 27, 5, 'n', 2) + r(BX + BW - 40, 115, 27, 5, 'n', 2) +
  r(BX, -74, BW, 122, 'n', 5) + r(BX + 5, -69, BW - 10, 112, 'night', 2) + inner;
/** The people of these scenes are drawn larger than in the plates: one analyst is the second focal point. */
const big = (x: number, s: number, look: Parameters<typeof person>[2]) => `<g transform="translate(${x} 120) scale(${s})">${person(0, 0, look)}</g>`;
const VIEW = '0 -76 304 196';

/** Title scene of one company page. */
export const companyScene = (company: FcCompany, data: BoardData) => ({
  viewBox: VIEW,
  svg:
    board(pa(`M${BX + 12} 32h${BW - 24}`, 'sm') + boardBars(data, BX + 14, -58, BW - 26, 89)) +
    MODEL_PROP[company] + big(178, 1.85, { top: 'p', skin: 2, hair: 0, arm: 'up' }) + `<g transform="translate(262 120) scale(1.5)">${plant(0, 0)}</g>`,
});

/** Title scene of the hub: driver console → board with a history line that opens into three scenarios. */
export const hubScene = {
  viewBox: VIEW,
  svg:
    board(
      times(3, (i) => line(`M${BX + 12} ${-46 + i * 26}h${BW - 24}`, 'sm', 'opacity=".28"')) + pa(`M${BX + 12} 32h${BW - 24}`, 'sm') +
      pa('M218 -8L286 -54V14z', 'halo') + line('M136 22l16 -5 16 3 17 -13 16 2 17 -17', 'sa', 'style="stroke-width:3.500"') +
      line('M218 -8L286 -54', 'sg', 'stroke-dasharray="5 4"') + line('M218 -8L286 -22', 'sg', 'style="stroke-width:3.500"') + line('M218 -8L286 14', 'sg', 'stroke-dasharray="5 4"') +
      ci(218, -8, 5, 'p') + times(3, (i) => ci(286, [-54, -22, 14][i]!, i === 1 ? 5 : 3.8, i === 1 ? 'g' : 'p')),
    ) +
    // console: four drivers as sliders, buttons, cabinet
    r(6, 0, 100, 66, 'n', 4) + r(11, 5, 90, 56, 'night', 2) + times(4, (i) => pa(`M${23 + i * 22} 12v42`, 'sm') + r(16 + i * 22, [36, 16, 28, 43][i]!, 14, 7, ['a', 'g', 'a', 'b'][i]!, 2)) + r(46, 66, 20, 6, 'n') +
    pa('M8 72h96l9 16H-1z', 'm') + times(6, (i) => ci(14 + i * 17, 80, 3.6, i % 3 === 1 ? 'g' : 'a')) + r(-1, 88, 114, 5, 'n', 1) + r(6, 93, 100, 27, 'd', 2) + times(3, (i) => r(12 + i * 31, 98, 26, 17, 'b', 2) + r(16 + i * 31, 105, 11 + ((i * 5) % 7), 3, 'p', 1)) +
    '<path d="M106 32H122" class="flow"/>' +
    big(186, 1.85, { top: 'p', skin: 1, hair: 1, arm: 'up' }) + `<g transform="translate(264 120) scale(1.5)">${plant(0, 0)}</g>`,
};
