// Drawings of the Taiwan page: title band, the five stations of the AI-server line and the four risks.
// Same vocabulary as plates/room-art.ts (floor line y = 120, a person is about 34 units tall, classes from plates.css).
import { r, ci, pa, times, person, rack, wafer, steam, pylon } from '../plates/draw';

const hue = (id: string, body: string) => `<g style="--k: var(--hue-${id})">${body}</g>`;
const bolt = (x: number, y: number, s = 1) => `<path d="M${x} ${y}l${-5 * s} ${8 * s}h${5 * s}l${-2 * s} ${7 * s}l${8 * s} ${-10 * s}h${-5 * s}l${4 * s} ${-5 * s}z" class="g"/>`;
const fan = (x: number, y: number, rad: number) =>
  ci(x, y, rad, 'n') + ci(x, y, rad - 2.4, 'c') + `<g class="spin fast" style="transform-origin:${x}px ${y}px">${times(5, (i) => `<path d="M${x} ${y}c${rad * 0.35} ${-rad * 0.25} ${rad * 0.4} ${-rad * 0.6} ${rad * 0.15} ${-rad * 0.78}c${-rad * 0.4} ${rad * 0.1} ${-rad * 0.45} ${rad * 0.5} ${-rad * 0.15} ${rad * 0.78}z" class="a" transform="rotate(${i * 72} ${x} ${y})"/>`)}</g>` + ci(x, y, rad * 0.2, 'n');
/** Accelerator package: substrate, HBM stacks on both sides, processor in the middle; stands on y. */
const chip = (x: number, y: number, s = 1) =>
  `<g transform="translate(${x} ${y}) scale(${s})">${r(-42, -6, 84, 6, 'd', 1.5)}${r(-36, -10, 72, 4, 'm', 1)}${times(4, (i) => r(-33, -15.5 - i * 5.4, 15, 4.4, i % 2 ? 'b' : 'a', 0.8) + r(18, -15.5 - i * 5.4, 15, 4.4, i % 2 ? 'b' : 'a', 0.8))}${r(-15, -27, 30, 17, 'n', 1.5)}${r(-12, -24, 24, 11, 'c', 1)}${times(4, (i) => times(2, (j) => r(-10.500 + i * 5.500, -22.500 + j * 4.500, 4, 3.4, (i + j) % 3 ? 'a' : 'g', 0.4)))}</g>`;

/** Title band (viewBox 0 -44 400 166): cleanroom fab, a wafer, the line that turns chips into servers, finished racks. */
export const TW_HERO_BOX = '0 -44 400 166';
export const TW_HERO =
  // fab with a look into the yellow-lit cleanroom
  `<g transform="translate(0 14.4) scale(0.88)">${steam(24, -12) + r(20, 2, 9, 26, 'm') + r(33, 8, 9, 20, 'm') + r(60, 14, 26, 14, 'd', 1.5) + r(92, 18, 18, 10, 'd', 1.5) + times(3, (i) => r(64 + i * 7, 18, 4, 6, 'm')) +
  r(4, 26, 134, 94, 'p', 2) + r(4, 26, 134, 11, 'a', 2) + r(4, 37, 134, 3, 'd') + times(9, (i) => r(10 + i * 14, 44, 9, 7, 'c', 1)) +
  r(10, 58, 122, 56, 'n', 2) + r(13, 61, 116, 50, 'g', 1) + r(13, 61, 116, 4, 'm') + times(3, (i) => r(24 + i * 38, 65, 12, 9, 'p', 1.5) + r(26 + i * 38, 68, 8, 3, 'a')) +
  r(18, 82, 30, 29, 'p', 2) + r(22, 86, 14, 10, 'night', 1) + ci(42, 91, 2, 'a') + r(18, 105, 30, 6, 'd') + r(92, 82, 32, 29, 'p', 2) + r(97, 86, 22, 10, 'night', 1) + pa('M99 93l5 -4l4 3l7 -5', 'sg') + r(92, 105, 32, 6, 'd') +
  person(66, 111, { top: 'p', skin: 1, hair: 2, arm: 'out' }) + r(76, 98, 11, 9, 'a', 1)}</g>` +
  // wafer
  pa('M138 120l9 -11h38l9 11z', 'd') + wafer(166, 61, 46) + pa('M159 106h14v3h-14z', 'm') +
  // line
  r(204, 104, 114, 5, 'm', 2.5) + times(7, (i) => ci(211 + i * 16.6, 114, 3.6, 'n')) + chip(236, 104, 0.72) +
  hue('servers-systems',
    r(276, 90, 40, 14, 'n', 2) + fan(284, 97, 5) + times(2, (i) => r(292 + i * 11, 93, 9, 8, i ? 'b' : 'a', 0.8)) + r(278, 88, 36, 2, 'm') +
    r(258, 96, 12, 8, 'd', 1) + pa('M264 97V74L282 60L296 72', 'sn') + ci(264, 74, 3.4, 'a') + ci(282, 60, 3.4, 'a') + r(290, 71, 12, 6, 'a', 1) + pa('M292 77v5M300 77v5', 'sn') +
    rack(340, 120, 28, 122, 11) + rack(371, 120, 28, 122, 11) + person(328, 120, { top: 'a', skin: 2, hair: 0, arm: 'up' }) + pa('M336 -7h64', 'cold') + pa('M336 -12h64', 'hot'));

// ───────────── the server line: five stations, 220 wide, belt at y = 104 ─────────────
const belt = (from = -6, to = 226) => r(from, 104, to - from, 6, 'm', 3) + times(Math.floor((to - from) / 19), (i) => ci(from + 10 + i * 19, 114, 4, 'n') + ci(from + 10 + i * 19, 114, 1.4, 'm'));
const chipStage =
  belt() + r(24, 98, 60, 6, 'd', 2) + wafer(54, 58, 40) +
  `<path d="M98 58C112 50 120 52 128 62" class="flow"/>` + chip(160, 104, 1.06) + pa('M160 22v16', 'sm') + r(138, 38, 44, 9, 'n', 2) + times(6, (i) => pa(`M${143 + i * 6.8} 47v8`, 'sg')) + r(152, 14, 16, 9, 'm', 2);
const boardStage =
  belt() +
  // circuit board with its traces
  r(12, 36, 82, 68, 'd', 3) + pa('M20 46h20v14h16M20 92h18V78h18M86 46H72v12M86 92H70V82', 'sg') + r(42, 56, 26, 26, 'n', 2) + r(47, 61, 16, 16, 'c', 1) + times(4, (i) => r(18, 58 + i * 6, 12, 3.6, 'b', 0.6)) + times(3, (i) => r(76, 58 + i * 7, 12, 4, 'c', 0.6)) + ci(17, 41, 2, 'p') + ci(89, 41, 2, 'p') + ci(17, 99, 2, 'p') + ci(89, 99, 2, 'p') +
  // heat sink with fan, power supply
  fan(128, 58, 19) + r(107, 78, 42, 5, 'm', 1) + times(8, (i) => r(108 + i * 5.300, 83, 3, 16, 'm')) + r(106, 98, 44, 6, 'b', 1) +
  r(160, 62, 48, 42, 'n', 3) + r(164, 66, 40, 34, 'c', 2) + bolt(185, 72, 1.5) + r(168, 70, 8, 4, 'a') + times(3, (i) => r(196, 70 + i * 6, 5, 3.4, 'a'));
const l6Stage =
  belt() +
  // placement machine over a flat board
  r(20, 18, 8, 86, 'n', 2) + r(192, 18, 8, 86, 'n', 2) + r(16, 14, 188, 12, 'd', 3) + r(40, 26, 140, 4, 'm') +
  `<g class="reach" style="transform-origin:110px -160px">${r(84, 26, 30, 14, 'a', 2)}${r(94, 40, 10, 22, 'm', 1)}${r(88, 62, 22, 9, 'n', 1.5)}${r(91, 64, 16, 5, 'g', 0.8)}</g>` +
  r(30, 96, 160, 8, 'd', 2) + times(2, (i) => r(40 + i * 104, 84, 38, 12, 'n', 2) + r(44 + i * 104, 87, 30, 6, i ? 'b' : 'a', 1)) + r(86, 90, 26, 6, 'c', 1) + times(4, (i) => r(118 + i * 5.500, 82, 3, 14, 'a', 0.6)) +
  r(142, 36, 38, 26, 'n', 2) + r(145, 39, 32, 20, 'night', 1) + pa('M150 50l4 4l8 -9', 'sg') + r(166, 44, 8, 3, 'a') + r(166, 50, 8, 3, 'b');
const l10Stage =
  belt() +
  // open server: fans, accelerators under pipes, power
  r(14, 66, 192, 38, 'n', 4) + r(19, 71, 182, 28, 'c', 2) + fan(33, 85, 11.500) + fan(58, 85, 11.500) +
  times(4, (i) => r(76 + i * 21, 74, 17, 22, 'a', 1.5) + r(79 + i * 21, 78, 11, 9, 'night', 1) + r(81 + i * 21, 80.500, 7, 3.500, 'g', 0.6)) + pa('M76 73h84M76 98h84', 'cold') + times(2, (i) => r(166, 74 + i * 12, 30, 9.500, 'd', 1) + r(169, 77 + i * 12, 10, 3, 'g')) +
  // lid held up, burn-in screen
  `<g transform="rotate(-13 14 60)">${r(14, 54, 150, 6, 'm', 2)}${times(9, (i) => r(24 + i * 14, 56, 8, 2, 'c'))}</g>` + r(172, 24, 40, 28, 'n', 2) + r(175, 27, 34, 22, 'night', 1) + pa('M179 41l5 -6l5 4l5 -8l4 5h6', 'sg') + pa('M192 52v14', 'sm');
const l11Stage =
  // finished rack on a pallet, two workers
  r(56, 114, 98, 6, 'd', 1) + r(66, 6, 78, 108, 'n', 4) + times(4, (i) => r(72, 12 + i * 9, 66, 7, i % 2 ? 'b' : 'a', 1) + r(75, 14.500 + i * 9, 10, 2, 'g')) + times(3, (i) => r(72, 50 + i * 7, 66, 5, 'c', 1) + times(8, (j) => r(75 + j * 7.700, 51.300 + i * 7, 4.500, 2.400, (i + j) % 3 ? 'd' : 'g', 0.4))) + times(3, (i) => r(72, 73 + i * 9, 66, 7, i % 2 ? 'a' : 'b', 1) + r(75, 75.500 + i * 9, 10, 2, 'g')) + r(72, 101, 66, 9, 'm', 1) + bolt(103, 101.500, 0.55) +
  pa('M152 8V104M152 14h-12M152 32h-12M152 78h-12', 'cold') + pa('M159 8V104M159 23h-19M159 86h-19', 'hot') + pa('M152 8h60M159 14h53', 'sm') +
  person(40, 120, { top: 'p', skin: 1, hair: 2, arm: 'up' }) + person(186, 120, { top: 'a', skin: 3, hair: 1, arm: 'type', flip: true }) + belt(-6, 26);
export const STAGE_ART: Record<string, string> = { chip: chipStage, board: boardStage, l6: l6Stage, l10: l10Stage, l11: l11Stage };

// ───────────── four risks, 200 wide ─────────────
// sea, wires and curve run past the box on both sides: the tile shows them up to its edges
const waves = (y: number) => `M-72 ${y}q9 -6 18 0${'t18 0'.repeat(18)}`;
export const RISK_ART: Record<string, { k: string; svg: string }> = {
  // container ship in front of a closed barrier
  trade: {
    k: 'physical-ai',
    svg:
      pa('M18 74h116l-12 24H30z', 'd') + r(26, 54, 18, 20, 'p', 1.5) + r(29, 58, 5, 4, 'night') + r(37, 58, 5, 4, 'night') + r(33, 44, 6, 10, 'a') +
      times(3, (i) => r(50 + i * 25, 62, 23, 12, ['a', 'b', 'm'][i]!, 1) + times(4, (j) => pa(`M${55 + i * 25 + j * 4.500} 64v8`, 'sp'))) + times(2, (i) => r(50 + i * 25, 49, 23, 12, ['b', 'g'][i]!, 1)) + r(81, 52, 11, 6, 'n', 1) +
      hue('datacenter-infra', pa(`${waves(90)}V120H-72z`, 'c') + pa(waves(100), 'sa')) +
      r(172, 44, 12, 76, 'n', 2) + r(169, 36, 18, 11, 'g', 2) + times(6, (i) => r(172 - (i + 1) * 13, 56, 13, 7, i % 2 ? 'p' : 'a')),
  },
  // one supply for a fab: pylon and water
  utility: {
    k: 'energy-power',
    svg:
      pylon(38, 92) + `<path d="M22 28Q58 60 96 56M55 28Q80 52 96 50M22 28Q-20 52 -72 34M22 48Q-20 70 -72 54" class="wire"/>` + r(92, 48, 72, 72, 'p', 2) + r(92, 48, 72, 9, 'a', 2) + times(5, (i) => r(98 + i * 13, 64, 8, 6, 'c', 1)) + r(98, 78, 60, 36, 'n', 2) + r(101, 81, 54, 30, 'g', 1) + r(106, 92, 16, 19, 'p', 1) + r(132, 92, 18, 19, 'p', 1) + r(135, 95, 12, 7, 'night') +
      hue('datacenter-infra', r(170, 82, 26, 38, 'b', 3) + r(170, 82, 26, 7, 'p', 3) + pa('M183 95c5 6 6 9 6 12a6 6 0 0 1 -12 0c0 -3 1 -6 6 -12z', 'p')) + pa('M170 108h-8', 'cold') + bolt(72, 78, 1.2),
  },
  // many lines hang on two suppliers
  concentration: {
    k: 'foundry-packaging',
    svg:
      times(5, (i) => pa(`M100 66C100 88 ${22 + i * 39} 78 ${22 + i * 39} 94`, i % 2 ? 'flow' : 'sa')) + times(5, (i) => rack(9 + i * 39, 120, 26, 30, 3, { face: i % 2 ? 'b' : 'c' })) +
      pa('M58 66l10 -8h64l10 8z', 'd') + wafer(100, 32, 28),
  },
  // boom and bust: a coaster over the demand curve
  cycle: {
    k: 'networking-optics',
    svg:
      pa('M-72 120V34C-40 34 -30 84 0 84S34 22 66 22S104 96 130 96S170 34 200 34S240 88 272 88V120z', 'c') + times(15, (i) => pa(`M${-56 + i * 22} ${[42, 66, 82, 83, 52, 25, 40, 84, 97, 88, 64, 40, 40, 62, 84][i]}V120`, 'sm')) + pa('M-72 34C-40 34 -30 84 0 84S34 22 66 22S104 96 130 96S170 34 200 34S240 88 272 88', 'sn') +
      `<g transform="translate(66 20) rotate(8)">${r(-24, -13, 22, 12, 'a', 3)}${r(1, -13, 22, 12, 'a', 3)}${ci(-18, 0, 3, 'n')}${ci(-7, 0, 3, 'n')}${ci(7, 0, 3, 'n')}${ci(18, 0, 3, 'n')}${r(-20, -21, 14, 8, 'g', 1)}${r(5, -21, 14, 8, 'g', 1)}</g>`,
  },
};
