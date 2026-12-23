// One compact picture per segment, about 240 × 122, for page heads, tables and neighbour cards (<SegmentArt>).
// Same rules and vocabulary as components/plates/room-art.ts: everything stands on y = 120, a person is about 34 tall,
// colours come from the classes in plates.css. The chip rooms are already this narrow and are reused as they are;
// the wide rooms (energy, systems, cloud, applications) are recomposed here so the subject fills the picture.
import type { SegmentId } from '../../lib/collections';
import { ROOM_ART, type RoomDrawing } from '../plates/room-art';
import { r, ci, pa, times, person, rack, wafer, tower, steam, pylon, turbine, solar, cyl, bubble } from '../plates/draw';

const laptop = (x: number, y: number, flip = false) => pa(flip ? `M${x} ${y}l-2 -13h16l2 13z` : `M${x} ${y}l2 -13h16l-2 13z`, 'n');
const desk = (x: number, w: number) => r(x, 104, w, 3, 'm') + r(x + 4, 107, 3, 13, 'n') + r(x + w - 7, 107, 3, 13, 'n');

const energy =
  pa('M-4 120c34 -24 92 -30 140 -24s84 -8 126 24z', 'hill') +
  steam(18, 36) + steam(76, 58) + tower(36) + tower(88, 0.72) +
  turbine(172, 84, 0) + turbine(208, 100, 2.500) +
  r(108, 98, 24, 22, 'm', 2) + times(3, (i) => r(110.500 + i * 7.500, 88, 4, 10, 'p', 1.5) + ci(112.500 + i * 7.500, 87, 2.2, 'g')) + pa('M121 102l-4 7h5l-2 6l7 -8h-5l3 -5z', 'g') +
  pylon(150, 92) + pylon(238, 70) +
  pa('M120 87Q132 74 136 37Q190 84 224 57M127 87Q132 80 133 54Q186 104 221 70', 'wire') + pa('M164 37Q206 74 252 57', 'wire') +
  solar(168) + solar(196);

const network =
  rack(4, 120, 42, 94, 9) + rack(196, 120, 42, 94, 9) +
  times(6, (i) => `<path d="M46 ${44 + i * 12}C70 ${40 + i * 9} 66 ${80 + i * 4} 82 ${80 + i * 6}" class="fib f${i % 3}"/><path d="M196 ${44 + i * 12}C172 ${40 + i * 9} 176 ${80 + i * 4} 160 ${80 + i * 6}" class="fib f${(i + 1) % 3}"/>`) +
  times(4, (i) => `<path d="M46 ${34 + i * 5}C92 ${8 + i * 9} 150 ${8 + i * 9} 196 ${34 + i * 5}" class="fib f${i % 3}"/>`) +
  r(80, 68, 82, 52, 'n', 3) + times(4, (i) => r(85, 73 + i * 11, 72, 8.500, 'c', 1) + times(9, (j) => r(88 + j * 7.500, 75.200 + i * 11, 5, 4.200, (i * 3 + j) % 4 ? 'a' : 'g', 0.6)));

const servers =
  rack(6, 120, 52, 100, 10) + person(76, 120, { top: 'p', skin: 3, hair: 2, arm: 'up', flip: true }) +
  r(94, 100, 60, 4, 'm', 1) + pa('M98 104v8M150 104v8M154 100l9 -22', 'sm') + ci(102, 115, 5, 'n') + ci(146, 115, 5, 'n') +
  r(97, 74, 54, 25, 'd', 2) + r(100, 77, 48, 19, 'c', 1) + times(4, (i) => r(103 + i * 11, 79.500, 9, 14, 'a', 1) + r(105 + i * 11, 82, 5, 5, 'n', 0.6) + r(105 + i * 11, 89, 5, 2, 'g')) +
  pa('M172 120V22h62', 'cold') + pa('M178 120V28h56', 'hot') + rack(184, 120, 50, 88, 9);

const datacenter =
  r(0, 14, 244, 4, 'm') + pa('M4 23h176', 'cold') + pa('M4 29h176', 'hot') +
  times(4, (i) => pa(`M${26 + i * 42} ${i % 2 ? 23 : 29}V40`, i % 2 ? 'cold' : 'hot') + rack(8 + i * 42, 116, 37, 78, 8, { face: i % 2 ? 'b' : 'c' })) + r(0, 116, 180, 4, 'floorcold') +
  r(182, 34, 60, 86, 'p', 2) + ci(212, 63, 23, 'c') + `<g class="spin fast" style="transform-origin:212px 63px">${times(4, (i) => `<path d="M212 63c6 -5 8 -13 5 -19c-7 2 -10 11 -5 19z" class="a" transform="rotate(${i * 90} 212 63)"/>`)}</g>` + ci(212, 63, 3.500, 'n') +
  times(3, (i) => r(190, 93 + i * 6, 44, 3, 'b')) + r(190, 112, 44, 4, 'd');

const cloudShape = 'M60 98a24 24 0 0 1 -3 -47a34 34 0 0 1 58 -22a40 40 0 0 1 70 16a28 28 0 0 1 9 53z';
const cloud =
  pa(cloudShape, 'p') + pa('M60 98a24 24 0 0 1 -21 -14c26 8 120 8 172 -3a28 28 0 0 1 -17 17z', 'c') +
  rack(82, 94, 27, 46, 5, { body: 'd' }) + rack(115, 94, 27, 56, 6, { body: 'd' }) + rack(148, 94, 27, 46, 5, { body: 'd' }) +
  pa('M92 112H62M164 112H194', 'flow') +
  desk(26, 34) + laptop(34, 104) + person(15, 120, { top: 'a', skin: 1, hair: 1, arm: 'type' }) +
  desk(196, 34) + laptop(206, 104, true) + person(241, 120, { top: 'b', skin: 3, arm: 'type', flip: true }) +
  r(92, 103, 72, 17, 'n', 2) + r(96, 106, 34, 11, 'night', 1) + times(4, (i) => r(99 + i * 7.6, 108.500, 5, 6, 'g', 0.6)) + r(136, 108, 22, 2, 'b') + r(136, 113, 14, 2, 'b');

const nodes: Array<[number, number]> = [[24, 74], [38, 44], [40, 94], [66, 24], [68, 60], [72, 98], [100, 40], [104, 78], [130, 52], [124, 94], [94, 14]];
const links: Array<[number, number]> = [[0, 1], [0, 2], [0, 4], [1, 3], [1, 4], [2, 4], [2, 5], [3, 4], [3, 6], [3, 10], [4, 5], [4, 6], [4, 7], [5, 7], [5, 9], [6, 7], [6, 8], [6, 10], [7, 8], [7, 9], [8, 9], [8, 10]];
const netLinks = links.map(([p, q], i) => `<path d="M${nodes[p]![0]} ${nodes[p]![1]}L${nodes[q]![0]} ${nodes[q]![1]}" class="${i % 4 === 0 ? 'flow' : 'sa'}"/>`).join('');
const netNodes = nodes.map(([x, y], i) => ci(x, y, i === 4 ? 10 : 5.400 + (i % 3), i === 4 ? 'g' : i % 3 ? 'a' : 'p')).join('');
const models =
  pa('M30 120l12 -10h72l12 10z', 'd') + ci(77, 58, 56, 'halo') +
  netLinks +
  netNodes +
  person(148, 120, { top: 'a', skin: 1, hair: 1, arm: 'up' }) +
  r(162, 30, 76, 54, 'n', 2) + r(165, 33, 70, 48, 'night', 1) + pa('M172 38v36h57', 'sm') + pa('M175 40c7 21 20 27 51 29', 'sg') + r(197, 84, 5, 34, 'm') + r(185, 117, 29, 3, 'n');

const devtools =
  cyl(4, 100, 'd') + cyl(4, 82, 'a') + cyl(4, 64, 'b') +
  r(42, 100, 78, 6, 'm', 3) + times(3, (i) => ci(50 + i * 31, 111, 5, 'n')) + times(3, (i) => r(46 + i * 25, 84, 16, 16, ['a', 'p', 'g'][i]!, 2)) +
  r(66, 40, 32, 30, 'd', 3) + ci(82, 55, 8.500, 'p') + ci(82, 55, 3.600, 'a') + pa('M82 70v11', 'sm') +
  r(128, 20, 110, 68, 'n', 3) + r(132, 24, 102, 60, 'night', 1) + times(7, (i) => r(139 + [0, 9, 18, 18, 9, 9, 0][i]!, 30 + i * 7.2, [34, 50, 30, 44, 24, 40, 20][i]!, 3.400, ['a', 'p', 'g', 'b', 'p', 'a', 'p'][i]!, 1)) +
  r(179, 88, 9, 12, 'm') + r(128, 100, 110, 4, 'p') + r(134, 104, 4, 16, 'n') + r(228, 104, 4, 16, 'n');

const apps =
  r(4, 24, 52, 95, 'n', 8) + r(8.500, 31, 43, 81, 'night', 3) + bubble(12, 36, 27, 12, 'b') + bubble(20, 55, 28, 12, 'a', -1) + bubble(12, 74, 31, 12, 'p') + r(13, 97, 34, 8, 'c', 4) + ci(42, 101, 2.600, 'g') +
  person(73, 120, { top: 'a', skin: 2, hair: 1, arm: 'up', flip: true }) +
  r(90, 20, 148, 80, 'n', 4) + r(94, 28, 140, 68, 'p', 2) + ci(99, 24, 1.6, 'a') + ci(105, 24, 1.6, 'g') +
  r(99, 33, 30, 58, 'c', 1.5) + times(5, (i) => r(103, 38 + i * 10, 22, 4.500, i === 1 ? 'a' : 'b', 1)) +
  r(134, 33, 45, 26, 'c', 1.5) + pa('M139 54l9 -8l8 4l9 -11l9 4', 'sa') + r(184, 33, 45, 26, 'c', 1.5) + times(5, (i) => r(189 + i * 7.600, 55 - [7, 12, 8, 16, 13][i]!, 5, [7, 12, 8, 16, 13][i]!, 'a')) +
  r(134, 64, 95, 27, 'c', 1.5) + r(140, 70, 52, 3.500, 'b') + r(140, 77, 66, 3.500, 'b') + r(140, 84, 36, 3.500, 'b') + pa('M200 68l0 22l5.500 -5l4.300 8.800l4.400 -2.200l-4.400 -8.200l7.700 -1.100z', 'g') +
  r(160, 100, 9, 16, 'm') + r(145, 116, 39, 4, 'n', 1);

const physical =
  `<g transform="translate(30 120) scale(1.22)">${pa('M-9 -30h7l-1 26h-7zM3 -30h7l1 26h-7z', 'm')}${r(-12, -5, 11, 5, 'n', 1.5)}${r(3, -5, 11, 5, 'n', 1.5)}${r(-14, -62, 29, 33, 'p', 6)}${r(-7, -56, 15, 9, 'night', 2)}${ci(0.5, -51.500, 2.2, 'g')}${r(-9, -82, 19, 17, 'p', 6)}${r(-6, -77, 13, 6, 'night', 3)}${ci(-2, -74, 1.4, 'g')}${ci(4, -74, 1.4, 'g')}${pa('M-13 -56l-9 14l14 8M15 -56l9 14l-10 8', 'limb')}${r(-11, -44, 25, 17, 'a', 1.5)}${pa('M1.500 -44v17', 'sp')}</g>` +
  person(72, 120, { top: 'a', skin: 2, hair: 0, arm: 'up', flip: true }) +
  `<g transform="translate(-224 0)"><path d="M388 34a64 64 0 0 0 -52 26M388 44a52 52 0 0 0 -40 18M388 54a40 40 0 0 0 -28 11" class="scan"/>` +
  pa('M318 108v-14c0 -6 5 -9 12 -10l20 -3l18 -17c3 -3 7 -4 12 -4h32c6 0 10 2 13 6l12 16l16 4c5 1 7 4 7 9v13z', 'a') + pa('M366 82l12 -13c2 -2 4 -3 7 -3h10v16zM400 66h11c4 0 6 1 8 4l8 12h-27z', 'night') + r(382, 55, 22, 5, 'n', 2) + ci(393, 53, 4, 'g') + r(318, 96, 10, 5, 'g', 2) + r(450, 95, 10, 5, 'p', 1) + r(314, 106, 150, 5, 'd', 2) + ci(348, 109, 11, 'n') + ci(348, 109, 5, 'm') + ci(432, 109, 11, 'n') + ci(432, 109, 5, 'm') + '</g>';

export const VIGNETTES: Record<SegmentId, RoomDrawing> = {
  ...ROOM_ART,
  'energy-power': { w: 256, svg: energy },
  'networking-optics': { w: 242, svg: network },
  'servers-systems': { w: 240, svg: servers },
  'datacenter-infra': { w: 244, svg: datacenter },
  'cloud-neocloud': { w: 254, svg: cloud },
  'foundation-models': { w: 240, svg: models },
  'devtools-data-mlops': { w: 240, svg: devtools },
  'apps-agents': { w: 240, svg: apps },
  'physical-ai': { w: 242, svg: physical },
};

/** Head of /chain/: the whole chain in one line, from a power line to the person who gets the answer. */
const on = (hue: string, svg: string) => `<g style="--k: var(--hue-${hue})">${svg}</g>`;
const globe = (x: number, y: number, k: number) =>
  `<g transform="translate(${x} ${y}) scale(${k})">${ci(77, 58, 56, 'halo')}${netLinks}${netNodes}</g>`;
export const CHAIN_LINE: RoomDrawing = {
  w: 306,
  svg:
    on('energy-power', turbine(24, 98, 0) + pylon(50, 86) + pa('M64 43Q80 58 92 56M67 58Q76 70 88 70', 'wire')) +
    on('foundry-packaging', pa('M78 120l9 -11h42l9 11z', 'd') + r(104, 104, 8, 7, 'm') + wafer(108, 72, 33)) +
    on('servers-systems', rack(150, 120, 42, 104, 10)) +
    pa('M142 72h7M193 72h8', 'flow') +
    on('foundation-models', pa('M210 120l9 -13h28l9 13z', 'd') + globe(180, 28, 0.68)) +
    on('apps-agents', bubble(262, 34, 42, 26, 'p', -1) + r(268.500, 41.500, 29, 3.400, 'b') + r(268.500, 49, 18, 3.400, 'b') + person(288, 120, { top: 'a', skin: 1, hair: 1, arm: 'type', flip: true }) + r(267, 91, 9.500, 15, 'n', 1.5) + r(268.900, 93.200, 5.700, 10, 'g', 0.5)),
};
