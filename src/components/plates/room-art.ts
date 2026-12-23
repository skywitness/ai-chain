// The 14 segment illustrations: one flat cut-away room per segment (docs/ILLUSTRATIONS.md).
// Used by the cut-away building (chain-panorama plate) and, through <RoomArt>, wherever a segment needs a picture.
//
// Every drawing stands on the floor line y = 120 and shares one scale (a person is about 34 units tall), so rooms of
// different widths sit side by side. Colours come only from CSS classes (plates.css): the segment colour --k in four
// strengths (a strong, b mid, c soft, d deep), p paper, n ink, g glow (energy and data), m metal.
import type { SegmentId } from '../../lib/collections';
import { r, ci, pa, times, person, rack, plant, wafer, hbmStack, tower, steam, pylon, turbine, solar, cyl, bubble } from './draw';

// ───────────── 1 能源與電力 (1000 wide: power plants, grid, renewables) ─────────────
const energy =
  pa('M0 120V98c70 -16 140 -10 220 -2s150 -22 250 -12s150 12 240 2s190 -14 290 0v34z', 'hill') +
  steam(66, 34) + steam(128, 44) + tower(62) + tower(120, 0.82) +
  r(160, 88, 40, 32, 'b', 2) + pa('M160 88a20 20 0 0 1 40 0z', 'p') + r(160, 94, 40, 4, 'a') + r(204, 100, 34, 20, 'c', 1) + times(4, (i) => r(208 + i * 7, 105, 4, 5, 'g')) +
  r(262, 84, 60, 36, 'b', 2) + r(270, 40, 9, 46, 'p') + r(270, 50, 9, 5, 'a') + r(286, 32, 9, 54, 'p') + r(286, 42, 9, 5, 'a') + r(266, 92, 52, 5, 'd') + times(6, (i) => r(268 + i * 8.500, 103, 5, 6, 'g')) + r(302, 70, 16, 14, 'm', 2) + ci(310, 77, 4, 'n') +
  pylon(362) + pylon(480, 84) + pylon(600) +
  pa('M318 74Q340 78 348 64Q420 92 466 60Q540 90 586 64Q640 84 668 92', 'wire') + pa('M348 50Q420 78 466 44Q540 76 586 50Q650 74 700 96', 'wire') +
  r(396, 98, 40, 22, 'm', 2) + times(3, (i) => r(402 + i * 12, 86, 6, 12, 'p', 2) + ci(405 + i * 12, 85, 3, 'g')) + pa('M412 104l-5 8h6l-3 7l9 -10h-6l4 -5z', 'g') +
  person(446, 120, { top: 'a', skin: 2, arm: 'out', flip: true }) +
  r(516, 100, 50, 20, 'c', 2) + times(4, (i) => r(521 + i * 11, 105, 8, 10, 'd', 1)) +
  turbine(666, 84, 0) + turbine(712, 70, 2.5) + turbine(752, 90, 4) +
  solar(778) + solar(814) + solar(850) +
  times(3, (i) => r(896 + i * 30, 94, 26, 26, 'p', 2) + r(899 + i * 30, 98, 20, 4, 'b') + r(899 + i * 30, 106, 5, 9, 'a') + r(906 + i * 30, 106, 5, 9, 'a') + ci(917 + i * 30, 111, 1.8, 'g'));

// ───────────── 2 晶片與半導體 (200 wide) ─────────────
const equipment =
  r(18, 34, 164, 78, 'p', 5) + r(18, 34, 34, 78, 'c', 5) + r(148, 34, 34, 78, 'c', 5) + r(18, 104, 164, 8, 'd') + r(26, 112, 12, 8, 'n') + r(162, 112, 12, 8, 'n') +
  r(56, 42, 88, 58, 'night', 3) +
  ci(35, 78, 11, 'd') + ci(35, 78, 6, 'a') + `<circle cx="35" cy="78" r="3" class="g pulse"/>` +
  pa('M35 78L70 86L86 54L106 86L122 54L130 90', 'beam') +
  r(62, 86, 16, 3, 'b', 0, 'transform="rotate(-14 70 87)"') + r(78, 50, 16, 3, 'b', 0, 'transform="rotate(8 86 51)"') + r(98, 87, 16, 3, 'b', 0, 'transform="rotate(-6 106 88)"') + r(114, 50, 16, 3, 'b', 0, 'transform="rotate(12 122 51)"') +
  pa('M116 94a14 3.200 0 1 0 28 0a14 3.200 0 1 0 -28 0z', 'a') +
  r(154, 44, 22, 16, 'n', 1.5) + pa('M157 55l4 -5l4 3l5 -6', 'sg') + r(156, 66, 18, 3, 'a') + r(156, 73, 12, 3, 'a') + r(26, 42, 18, 4, 'a') + r(26, 50, 12, 3, 'b') +
  pa('M60 34v-8h80v8', 'sm') +
  person(190, 120, { top: 'p', skin: 1, arm: 'out', flip: true });
const foundry =
  r(0, 28, 200, 3, 'm') + times(3, (i) => r(26 + i * 62, 31, 20, 13, 'p', 2) + r(29 + i * 62, 35, 14, 5, 'a', 1)) +
  pa('M56 120l8 -10h48l8 10z', 'd') + r(84, 106, 8, 6, 'm') + wafer(88, 78, 31) +
  r(8, 108, 28, 12, 'd', 2) + pa('M22 108L18 82L44 66', 'arm') + ci(22, 108, 5, 'p') + ci(18, 82, 4, 'p') + pa('M42 62l10 -4M43 70l11 -1', 'sm') +
  r(136, 110, 58, 10, 'n', 2) + r(140, 101, 50, 7, 'c', 1) + times(7, (i) => ci(145 + i * 6.7, 109, 1.6, 'g')) + r(145, 89, 40, 5, 'p', 1) + times(5, (i) => pa(`M${149 + i * 8} 94v7`, 'sg')) +
  r(148, 70, 9, 12, 'b', 1) + r(160, 68, 11, 14, 'a', 1) + r(174, 70, 9, 12, 'b', 1) + times(4, (i) => pa(`M${152 + i * 9} 82v7`, 'sg'));
const memory =
  r(12, 109, 122, 11, 'n', 2) + r(16, 109, 114, 3, 'm') + hbmStack(20, 40, 9) + hbmStack(84, 40, 9) + r(66, 92, 14, 17, 'p', 1) + pa('M66 100h-6M80 100h4', 'sg') +
  r(144, 40, 50, 80, 'n', 2) + times(4, (i) => r(148, 45 + i * 18, 42, 14, 'c', 1) + times(4, (j) => r(151 + j * 9.6, 48 + i * 18, 7, 8, (i + j) % 3 ? 'a' : 'p', 1)) + r(151, 57 + i * 18 - 0.5, 10, 1.2, 'g'));
const eda =
  r(14, 30, 120, 64, 'n', 3) + r(18, 34, 112, 56, 'night', 1.5) +
  r(23, 38, 30, 22, 'a', 1) + r(23, 63, 30, 22, 'b', 1) + r(57, 38, 14, 47, 'c', 1) + r(75, 38, 32, 14, 'b', 1) + r(75, 55, 14, 30, 'a', 1) + r(92, 55, 15, 13, 'p', 1) + r(92, 71, 15, 14, 'b', 1) + r(111, 38, 14, 47, 'd', 1) +
  pa('M53 49h4M53 74h4M71 45h4M71 70h4M107 45h4M107 78h4M99 68v3', 'sg') + times(6, (i) => r(113, 41 + i * 7.4, 10, 4, 'a', 0.6)) +
  r(66, 94, 16, 8, 'm') + r(10, 102, 128, 5, 'p', 1) + r(16, 107, 5, 13, 'n') + r(127, 107, 5, 13, 'n') + r(44, 98, 34, 4, 'b', 1) +
  person(158, 120, { top: 'a', skin: 1, hair: 1, arm: 'up', flip: true }) + person(182, 120, { top: 'p', skin: 3, hair: 0, arm: 'out', flip: true });
const accelerators =
  pa('M40 120l10 -12h100l10 12z', 'd') + r(62, 104, 76, 5, 'm', 1) +
  times(6, (i) => pa(`M44 ${48 + i * 9}h-${14 + ((i * 7) % 12)}`, 'flow') + pa(`M156 ${48 + i * 9}h${14 + ((i * 5) % 12)}`, 'flow') + ci(29 - ((i * 7) % 12), 48 + i * 9, 1.8, 'g') + ci(171 + ((i * 5) % 12), 48 + i * 9, 1.8, 'g')) +
  r(44, 40, 112, 64, 'n', 4) + r(49, 45, 102, 54, 'c', 2) + r(70, 50, 28, 44, 'a', 1.5) + r(102, 50, 28, 44, 'a', 1.5) +
  times(3, (i) => r(53, 50 + i * 15.4, 13, 13, 'd', 1) + r(134, 50 + i * 15.4, 13, 13, 'd', 1) + r(55, 54 + i * 15.4, 9, 1.5, 'g') + r(136, 54 + i * 15.4, 9, 1.5, 'g')) +
  times(4, (i) => times(3, (j) => r(73 + j * 7.8, 53 + i * 10, 6, 7.6, (i + j) % 2 ? 'b' : 'd', 0.8) + r(105 + j * 7.8, 53 + i * 10, 6, 7.6, (i + j) % 2 ? 'd' : 'b', 0.8))) + `<rect x="98" y="50" width="4" height="44" class="g pulse"/>`;

// ───────────── 3 系統與基礎設施 (320 wide) ─────────────
const network =
  rack(14, 120, 40, 84, 8) + rack(266, 120, 40, 84, 8) +
  times(5, (i) => `<path d="M54 ${46 + i * 13}C100 ${40 + i * 10} 106 ${88 + i * 3} 128 ${88 + i * 5}" class="fib f${i % 3}"/><path d="M266 ${46 + i * 13}C220 ${40 + i * 10} 214 ${88 + i * 3} 192 ${88 + i * 5}" class="fib f${(i + 1) % 3}"/>`) +
  times(3, (i) => `<path d="M54 ${42 + i * 5}C110 ${22 + i * 9} 210 ${22 + i * 9} 266 ${42 + i * 5}" class="fib f${i}"/>`) +
  r(124, 80, 72, 40, 'n', 3) + times(3, (i) => r(129, 85 + i * 11, 62, 8, 'c', 1) + times(8, (j) => r(131.500 + j * 7.4, 87 + i * 11, 5, 4, (i * 3 + j) % 4 ? 'a' : 'g', 0.6))) +
  person(222, 120, { top: 'p', skin: 2, arm: 'up' }) + r(76, 108, 22, 12, 'm', 2) + r(80, 104, 14, 4, 'b', 1);
const servers =
  rack(20, 120, 46, 88, 9) + r(66, 74, 44, 9, 'm', 1) + r(69, 71, 38, 5, 'c', 1) + times(4, (i) => r(72 + i * 9, 67, 6.500, 5, i % 2 ? 'a' : 'g', 0.8)) + pa('M108 83v37M72 83v37', 'sm') +
  person(128, 120, { top: 'a', skin: 1, hair: 0, arm: 'up', flip: true }) +
  r(150, 98, 50, 4, 'm', 1) + ci(158, 115, 5, 'n') + ci(192, 115, 5, 'n') + pa('M154 102v9M196 102v9M200 98l8 -20', 'sm') + r(154, 88, 40, 9, 'b', 1) + r(154, 78, 40, 9, 'a', 1) + times(4, (i) => r(158 + i * 9, 81, 5, 3, 'g')) +
  rack(224, 120, 40, 88, 9) + rack(268, 120, 40, 88, 9) + pa('M216 36v78M212 36h100', 'cold') + pa('M220 40v78M220 32h92', 'hot');
const datacenter =
  r(0, 28, 320, 4, 'm') + pa('M8 24h256M8 36h256', 'cold') + pa('M8 40h256', 'hot') +
  times(6, (i) => pa(`M${34 + i * 38} 40v8`, i % 2 ? 'cold' : 'hot') + rack(16 + i * 38, 116, 34, 68, 7, { face: i % 2 ? 'b' : 'c' })) + r(0, 116, 262, 4, 'floorcold') +
  r(262, 40, 52, 80, 'p', 2) + ci(288, 66, 19, 'c') + `<g class="spin fast" style="transform-origin:288px 66px">${times(4, (i) => `<path d="M288 66c5 -4 7 -11 4 -16c-6 2 -8 9 -4 16z" class="a" transform="rotate(${i * 90} 288 66)"/>`)}</g>` + ci(288, 66, 3, 'n') + r(268, 92, 40, 3, 'b') + r(268, 98, 40, 3, 'b') + r(268, 104, 40, 3, 'b') + r(270, 112, 36, 4, 'd');

// ───────────── 4 雲端與模型 (320 wide) ─────────────
const cloudShape = 'M96 100a22 22 0 0 1 -3 -43.800a30 30 0 0 1 52 -20a36 36 0 0 1 64 14a26 26 0 0 1 8 49.800z';
const cloud =
  pa(cloudShape, 'p') + pa('M96 100a22 22 0 0 1 -21 -17c20 8 110 10 163 -2a26 26 0 0 1 -21 19z', 'c') +
  rack(112, 96, 24, 42, 5, { body: 'd' }) + rack(142, 96, 24, 50, 6, { body: 'd' }) + rack(172, 96, 24, 42, 5, { body: 'd' }) +
  `<path d="M100 100C92 112 74 108 58 104M212 100C222 112 240 108 262 104" class="flow"/>` +
  r(24, 104, 36, 3, 'm') + r(28, 107, 3, 13, 'n') + r(53, 107, 3, 13, 'n') + pa('M34 104l2 -13h16l-2 13z', 'n') + person(14, 120, { top: 'a', skin: 1, hair: 1, arm: 'type' }) +
  r(262, 104, 36, 3, 'm') + r(266, 107, 3, 13, 'n') + r(291, 107, 3, 13, 'n') + pa('M272 104l-2 -13h16l2 13z', 'n') + person(309, 120, { top: 'b', skin: 3, arm: 'type', flip: true }) +
  r(118, 104, 72, 16, 'n', 2) + r(122, 107, 34, 10, 'night', 1) + times(4, (i) => r(125 + i * 7.6, 109, 5, 6, 'g', 0.6)) + r(162, 109, 22, 2, 'b') + r(162, 113, 14, 2, 'b');
const nodes: Array<[number, number]> = [[116, 78], [128, 52], [130, 92], [152, 36], [154, 66], [158, 98], [180, 48], [184, 80], [206, 60], [200, 94], [174, 28]];
const links: Array<[number, number]> = [[0, 1], [0, 2], [0, 4], [1, 3], [1, 4], [2, 4], [2, 5], [3, 4], [3, 6], [3, 10], [4, 5], [4, 6], [4, 7], [5, 7], [5, 9], [6, 7], [6, 8], [6, 10], [7, 8], [7, 9], [8, 9], [8, 10]];
const models =
  r(14, 40, 66, 44, 'n', 2) + r(17, 43, 60, 38, 'night', 1) + pa('M23 48v27h48', 'sm') + pa('M26 50c6 17 16 21 42 22', 'sg') + r(44, 84, 4, 36, 'm') + r(34, 117, 24, 3, 'n') +
  pa('M118 120l12 -10h64l12 10z', 'd') + ci(161, 66, 52, 'halo') +
  links.map(([p, q], i) => `<path d="M${nodes[p]![0]} ${nodes[p]![1]}L${nodes[q]![0]} ${nodes[q]![1]}" class="${i % 4 === 0 ? 'flow' : 'sa'}"/>`).join('') + nodes.map(([x, y], i) => ci(x, y, i === 4 ? 8 : 4.6 + (i % 3), i === 4 ? 'g' : i % 3 ? 'a' : 'p')).join('') +
  person(96, 120, { top: 'p', skin: 3, hair: 0, arm: 'up' }) + person(236, 120, { top: 'a', skin: 1, hair: 1, arm: 'out', flip: true }) +
  r(258, 100, 50, 4, 'm') + r(262, 104, 4, 16, 'n') + r(300, 104, 4, 16, 'n') + r(272, 78, 28, 20, 'n', 1.5) + r(275, 81, 22, 14, 'night') + times(3, (i) => r(277, 83 + i * 4, 8 + ((i * 7) % 9), 1.8, i === 1 ? 'g' : 'a')) + r(284, 98, 4, 2, 'n');
const devtools =
  cyl(18, 100, 'd') + cyl(18, 82, 'a') + cyl(18, 64, 'b') +
  r(58, 100, 92, 6, 'm', 3) + ci(66, 111, 5, 'n') + ci(104, 111, 5, 'n') + ci(142, 111, 5, 'n') + times(4, (i) => r(62 + i * 23, 86, 14, 14, ['a', 'p', 'b', 'g'][i]!, 2)) + r(94, 54, 26, 26, 'd', 3) + ci(107, 67, 7, 'p') + ci(107, 67, 3, 'a') + pa('M107 80v6', 'sm') +
  r(166, 34, 92, 58, 'n', 3) + r(170, 38, 84, 50, 'night', 1) + times(6, (i) => r(176 + [0, 8, 16, 16, 8, 0][i]!, 43 + i * 7.2, [30, 44, 26, 38, 20, 34][i]!, 3, ['a', 'p', 'g', 'b', 'p', 'a'][i]!, 1)) + r(208, 92, 8, 8, 'm') + r(162, 100, 100, 4, 'p') + r(168, 104, 4, 16, 'n') + r(252, 104, 4, 16, 'n') +
  person(280, 120, { top: 'a', skin: 2, hair: 0, arm: 'type', flip: true }) + plant(306, 120);

// ───────────── 5 應用 (480 wide) ─────────────
const apps =
  r(28, 34, 46, 84, 'n', 7) + r(32, 40, 38, 72, 'night', 3) + bubble(35, 45, 24, 11, 'b') + bubble(43, 62, 24, 11, 'a', -1) + bubble(35, 79, 28, 11, 'p') + r(36, 99, 30, 7, 'c', 3) + ci(62, 102.500, 2.400, 'g') +
  person(94, 120, { top: 'a', skin: 1, hair: 1, arm: 'out', flip: true }) + plant(120, 120) +
  r(150, 96, 130, 5, 'p', 2) + r(160, 101, 5, 19, 'n') + r(265, 101, 5, 19, 'n') + times(3, (i) => pa(`M${172 + i * 38} 96l2 -11h15l2 11z`, 'n')) +
  person(142, 120, { top: 'b', skin: 2, arm: 'type' }) + `<g transform="translate(0 -9)">${person(212, 105, { top: 'a', skin: 3, hair: 0, arm: 'up' })}</g>` + r(150, 96, 130, 5, 'p', 2) + pa('M210 96l2 -11h15l2 11z', 'n') + person(290, 120, { top: 'p', skin: 1, hair: 2, arm: 'type', flip: true }) +
  bubble(146, 50, 44, 18, 'p') + r(152, 55, 30, 2.500, 'b') + r(152, 60.500, 20, 2.500, 'b') + bubble(236, 44, 48, 20, 'a', -1) + ci(250, 54, 2.600, 'p') + ci(260, 54, 2.600, 'p') + ci(270, 54, 2.600, 'p') +
  r(322, 32, 140, 72, 'n', 4) + r(326, 40, 132, 60, 'p', 2) + ci(330, 36, 1.4, 'a') + ci(335, 36, 1.4, 'g') + r(331, 45, 28, 50, 'c', 1.5) + times(4, (i) => r(335, 50 + i * 10, 20, 4, i === 1 ? 'a' : 'b', 1)) + r(364, 45, 42, 22, 'c', 1.5) + pa('M368 62l8 -7l8 4l9 -10l9 4', 'sa') + r(411, 45, 42, 22, 'c', 1.5) + times(5, (i) => r(415 + i * 7.4, 62 - [6, 10, 7, 13, 11][i]!, 5, [6, 10, 7, 13, 11][i]!, 'a')) + r(364, 72, 89, 23, 'c', 1.5) + r(369, 77, 50, 3, 'b') + r(369, 83, 64, 3, 'b') + r(369, 89, 34, 3, 'b') +
  pa('M428 78l0 20l5 -4.500l4 8l4 -2l-4 -7.500l7 -1z', 'g') + r(388, 104, 8, 12, 'm') + r(374, 116, 36, 4, 'n', 1);
const physical =
  r(20, 96, 150, 6, 'm', 3) + times(4, (i) => ci(30 + i * 43, 108, 5, 'n')) + r(24, 84, 16, 12, 'b', 1) + r(58, 80, 18, 16, 'a', 1) + r(136, 82, 18, 14, 'b', 1) +
  r(94, 110, 34, 10, 'd', 2) + `<g class="reach" style="transform-origin:111px 108px">${pa('M111 108L98 70L128 44L146 64', 'arm')}${ci(111, 108, 6, 'p')}${ci(98, 70, 5, 'p')}${ci(128, 44, 4.500, 'p')}${pa('M141 63l-2 10M150 62l4 9', 'sn')}</g>` +
  `<g transform="translate(222 120)">${pa('M-9 -30h7l-1 26h-7zM3 -30h7l1 26h-7z', 'm')}${r(-12, -5, 11, 5, 'n', 1.5)}${r(3, -5, 11, 5, 'n', 1.5)}${r(-14, -62, 29, 33, 'p', 6)}${r(-7, -56, 15, 9, 'night', 2)}${ci(0.5, -51.5, 2.2, 'g')}${r(-9, -82, 19, 17, 'p', 6)}${r(-6, -77, 13, 6, 'night', 3)}${ci(-2, -74, 1.4, 'g')}${ci(4, -74, 1.4, 'g')}${pa('M-13 -56l-9 14l14 8M15 -56l9 14l-10 8', 'limb')}${r(-11, -44, 25, 17, 'a', 1.5)}${pa('M1.500 -44v17', 'sp')}</g>` +
  person(268, 120, { top: 'a', skin: 2, hair: 0, arm: 'up', flip: true }) +
  `<path d="M388 34a64 64 0 0 0 -52 26M388 44a52 52 0 0 0 -40 18M388 54a40 40 0 0 0 -28 11" class="scan"/>` +
  pa('M318 108v-14c0 -6 5 -9 12 -10l20 -3l18 -17c3 -3 7 -4 12 -4h32c6 0 10 2 13 6l12 16l16 4c5 1 7 4 7 9v13z', 'a') + pa('M366 82l12 -13c2 -2 4 -3 7 -3h10v16zM400 66h11c4 0 6 1 8 4l8 12h-27z', 'night') + r(382, 55, 22, 5, 'n', 2) + ci(393, 53, 4, 'g') + r(318, 96, 10, 5, 'g', 2) + r(450, 95, 10, 5, 'p', 1) + r(314, 106, 150, 5, 'd', 2) + ci(348, 109, 11, 'n') + ci(348, 109, 5, 'm') + ci(432, 109, 11, 'n') + ci(432, 109, 5, 'm');

export interface RoomDrawing {
  w: number;
  svg: string;
}
export const ROOM_ART: Record<SegmentId, RoomDrawing> = {
  'energy-power': { w: 1000, svg: energy },
  'semi-equipment-materials': { w: 200, svg: equipment },
  'foundry-packaging': { w: 200, svg: foundry },
  'memory-storage': { w: 200, svg: memory },
  'eda-ip-design': { w: 200, svg: eda },
  'ai-accelerators': { w: 200, svg: accelerators },
  'networking-optics': { w: 320, svg: network },
  'servers-systems': { w: 320, svg: servers },
  'datacenter-infra': { w: 320, svg: datacenter },
  'cloud-neocloud': { w: 320, svg: cloud },
  'foundation-models': { w: 320, svg: models },
  'devtools-data-mlops': { w: 320, svg: devtools },
  'apps-agents': { w: 480, svg: apps },
  'physical-ai': { w: 480, svg: physical },
};
