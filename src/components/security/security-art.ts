// Drawings and colours of the /security/ topic (docs/ILLUSTRATIONS.md): flat SVG strings made from draw.ts pieces.
// Everything stands on the floor line y = 120; a person is about 34 units tall at scale 1. Colour code, the same as in the
// agent-security plate: red = attack or planted instruction, green shield = defence, yellow robot = the AI assistant.
// The red strips and bugs are symbols; no drawing contains a usable instruction.
import type { SegmentId } from '../../lib/collections';
import type { SecurityCategoryId, SecurityIncident } from '../../lib/security-data';
import { bubble, ci, pa, person, r, rack, times } from '../plates/draw';

const G = (x: number, y: number, s: number, inner: string) => `<g transform="translate(${x} ${y}) scale(${s})">${inner}</g>`;
const K = (hue: SegmentId, inner: string) => `<g style="--k:var(--hue-${hue})">${inner}</g>`;
/** Stroke with an explicit width. */
const P = (d: string, c: string, w: number) => `<path d="${d}" class="${c}" style="stroke-width:${w}"/>`;
const BAD: SegmentId = 'foundry-packaging';
const SAFE: SegmentId = 'cloud-neocloud';
const BOT: SegmentId = 'apps-agents';

const tick = (x: number, y: number, s = 1, c = 'sp') => P(`M${x - 4 * s} ${y}l${3 * s} ${3.5 * s}l${6 * s} ${-7.5 * s}`, c, 2.4 * s);
const cross = (x: number, y: number, s = 1, c = 'sp') => P(`M${x - 3.5 * s} ${y - 3.5 * s}l${7 * s} ${7 * s}M${x + 3.5 * s} ${y - 3.5 * s}l${-7 * s} ${7 * s}`, c, 2.4 * s);
const man = (x: number, s: number, look: Parameters<typeof person>[2], y = 120) => G(x, y, s, person(0, 0, look));

/** The robot of the learning covers, 53 units tall at s = 1; (x, y) is the point between the feet. */
const bot = (x: number, y: number, s = 1, { arm = 'down', legs = true, flip = false, eyes = 'g' }: { arm?: 'down' | 'up' | 'out' | 'both'; legs?: boolean; flip?: boolean; eyes?: string } = {}) => {
  const arms = { down: 'M-10 -24l-4 7v5M10 -24l4 7v5', up: 'M-10 -24l-4 7v5M10 -24l7 -6l1.500 -8', out: 'M-10 -24l-4 7v5M10 -23l8 3l6 -3', both: 'M-10 -23l-8 3l-6 -3M10 -23l5 6l1 5' }[arm];
  return `<g transform="translate(${x} ${y}) scale(${flip ? -s : s} ${s})">${legs ? r(-6.5, -10, 4.5, 8, 'm') + r(2, -10, 4.5, 8, 'm') + r(-9, -4, 8, 4, 'n', 2) + r(1, -4, 8, 4, 'n', 2) : ''}${P(arms, 'sm', 3)}${r(-9.5, -28, 19, 19, 'a', 4.5)}${r(-5.5, -24, 11, 7, 'p', 1.5)}${ci(-2.4, -20.5, 1.3, 'g')}${r(0, -21.5, 3.6, 2, 'm', 1)}${r(-2, -31, 4, 4, 'm')}${r(-11, -47, 22, 17.5, 'p', 6)}${r(-8, -43, 16, 9.5, 'night', 4.5)}${ci(-3.3, -38.2, 1.7, eyes)}${ci(3.3, -38.2, 1.7, eyes)}${pa('M0 -47v-4', 'sn')}${ci(0, -52, 2.1, 'g')}</g>`;
};
const robot = (x: number, y: number, s: number, o?: Parameters<typeof bot>[3]) => K(BOT, bot(x, y, s, o));

/** Shield, 40 × 48 at s = 1, (x, y) its middle. */
const shield = (x: number, y: number, s = 1, mark = tick(0, 0, 1.7)) =>
  K(SAFE, G(x, y, s, pa('M0 -25C8 -20 14 -18 21 -18V-2C21 12 12 20 0 26C-12 20 -21 12 -21 -2V-18C-14 -18 -8 -20 0 -25z', 'd') + pa('M0 -20C7 -16 12 -14.500 17 -14V-2C17 9.500 10 16.500 0 21.500C-10 16.500 -17 9.500 -17 -2V-14C-12 -14.500 -7 -16 0 -20z', 'a') + mark));
/** Letter; `bad` adds the red strip of a planted instruction. (x, y) top left, 44 × 32 at s = 1. */
const letter = (x: number, y: number, s: number, bad: boolean, hue: SegmentId = 'servers-systems') =>
  G(x, y, s, K(hue, r(5, -13, 34, 30, 'p', 2) + r(10, -8, 16, 3, 'n', 1) + (bad ? '' : r(10, -2, 23, 3, 'b', 1)) + r(0, 2, 44, 30, 'a', 2.5) + pa('M0 3l22 16l22 -16v-1a2 2 0 0 0 -2 -2h-40a2 2 0 0 0 -2 2z', 'b')) + (bad ? K(BAD, r(9, -3, 26, 6, 'a', 1) + r(12, -0.8, 20, 1.6, 'n')) : ''));
const bug = (x: number, y: number, s: number) =>
  G(x, y, s, K(BAD, P('M-6 -3l-6 -4M-7 1h-7M-6 5l-6 5M6 -3l6 -4M7 1h7M6 5l6 5M-2.500 -9l-3 -5M2.500 -9l3 -5', 'sa', 2) + '<ellipse cx="0" cy="2" rx="7" ry="9" class="a"/>' + ci(0, -8, 4, 'a') + P('M0 -5v15', 'sn', 1.6)));
/** Parcel from someone else; `bad` lets the bug look out of it. */
const parcel = (x: number, y: number, s: number, bad = false, hue: SegmentId = 'eda-ip-design') =>
  G(x, y, s, (bad ? bug(20, -6, 1.05) : '') + K(hue, r(0, 0, 40, 32, 'a', 2.5) + r(16, 0, 8, 32, 'b') + r(0, 9, 40, 4, 'b')));
const padlock = (x: number, y: number, s = 1, c = 'g', open = false) => G(x, y, s, P(open ? 'M-5.500 1v-6a5.500 5.500 0 0 1 10 -3' : 'M-5.500 1v-6a5.500 5.500 0 0 1 11 0v6', 'sm', 3.2) + r(-9.5, 0, 19, 15, c, 2.5) + ci(0, 6, 2.5, 'n') + r(-1.1, 6, 2.2, 5.5, 'n'));
const key = (x: number, y: number, s = 1, rot = 0, c = 'sg') => `<g transform="translate(${x} ${y}) rotate(${rot}) scale(${s})"><circle r="4.800" class="${c}" style="stroke-width:3.4"/>${P('M0 5V19M0 18h5M0 13h4', c, 3.2)}</g>`;
/** The hatted helper who tests the house: a white hat. */
const hat = (x: number, y: number, s: number) => G(x, y, s, r(-8.5, -31.6, 17, 2.4, 'p', 1.2) + pa('M-5.500 -31c0 -5 1 -7 5.500 -7s5.500 2 5.500 7z', 'p') + r(-5.4, -33.4, 10.8, 1.8, 'n'));
const ladder = (x1: number, y1: number, x2: number, y2: number, n: number) => {
  const at = (t: number, dx: number) => `${(x1 + (x2 - x1) * t + dx).toFixed(1)} ${(y1 + (y2 - y1) * t).toFixed(1)}`;
  return P(`M${at(0, 0)}L${at(1, 0)}M${at(0, 15)}L${at(1, 15)}` + times(n, (i) => `M${at((i + 0.6) / n, 0)}L${at((i + 0.6) / n, 15)}`), 'sm', 3);
};
const vault = (x: number, y: number, rad: number) =>
  ci(x, y, rad, 'n') + ci(x, y, rad - 5, 'm') + P(`M${x} ${y - rad * 0.58}V${y + rad * 0.58}M${x - rad * 0.58} ${y}H${x + rad * 0.58}M${x - rad * 0.42} ${y - rad * 0.42}L${x + rad * 0.42} ${y + rad * 0.42}M${x + rad * 0.42} ${y - rad * 0.42}L${x - rad * 0.42} ${y + rad * 0.42}`, 'sn', 3.4) + ci(x, y, rad * 0.24, 'g');
const folders = (x: number, y: number, n: number, seed = 0) => times(n, (i) => { const h = 22 - ((i * 7 + seed * 5) % 7); return r(x + i * 7, y - h, 6, h, ['a', 'b', 'p', 'd', 'b', 'a', 'g'][(i + seed) % 7]!, 0.8) + r(x + 1.5 + i * 7, y - h + 4, 3, 1.6, 'n'); });

/* ═════════ nine jobs, nine places in one company building (200 × 122 each) ═════════ */
export const CATEGORY_HUE: Record<SecurityCategoryId, SegmentId> = {
  identity: 'networking-optics',
  endpoint: 'servers-systems',
  network: 'datacenter-infra',
  cloud: 'cloud-neocloud',
  data: 'memory-storage',
  secops: 'energy-power',
  offensive: 'foundry-packaging',
  'ai-security': 'ai-accelerators',
  services: 'foundation-models',
};

const identity =
  r(62, 8, 76, 48, 'n', 4) + r(66, 12, 68, 40, 'c', 2) + r(72, 18, 24, 28, 'p', 2) + ci(84, 28, 6, 'k2') + pa('M78.500 27.500a5.600 5.600 0 0 1 11 0c-2 -1.500 -9 -1.500 -11 0z', 'n') + pa('M75 46a9 9 0 0 1 18 0z', 'a') + r(102, 20, 24, 4, 'a', 1) + r(102, 28, 17, 4, 'b', 1) + ci(121, 42, 6.5, 'leaf') + tick(120.5, 42, 0.9) +
  r(150, 44, 42, 76, 'd', 2) + r(155, 50, 32, 70, 'p', 1.5) + r(155, 50, 32, 70, 'b', 1.5) + ci(161, 86, 2.4, 'g') +
  robot(26, 120, 1.15, { arm: 'down' }) + r(20, 100, 12, 9, 'p', 1) + ci(24, 104.5, 2, 'a') + r(27, 103, 4, 1.6, 'n') +
  man(68, 1.5, { top: 'a', skin: 1, hair: 1, arm: 'out' }) + r(86, 88, 12, 9, 'p', 1) + ci(90, 92.500, 2, 'a') + r(93, 91, 4, 1.6, 'n') +
  r(100, 84, 9, 36, 'n', 2) + r(138, 84, 9, 36, 'n', 2) + r(101.5, 87, 6, 5, 'leaf', 1) + r(139.5, 87, 6, 5, 'leaf', 1) + r(109, 97, 12, 6, 'g', 2) + r(126, 97, 12, 6, 'g', 2);

const endpoint =
  man(108, 1.55, { top: 'd', skin: 2, hair: 0, arm: 'type', flip: true }) +
  r(12, 40, 58, 40, 'n', 3) + r(16, 44, 50, 32, 'c', 1.5) + G(41, 60, 0.56, shield(0, 0)) + r(37, 80, 8, 8, 'm') + r(28, 86, 26, 3, 'm', 1) +
  r(6, 88, 116, 7, 'p', 2) + r(12, 95, 6, 25, 'n') + r(110, 95, 6, 25, 'n') + r(74, 64, 15, 24, 'n', 2.5) + r(76, 67, 11, 17, 'a', 1) + tick(81.5, 75.500, 0.8) +
  r(142, 96, 48, 24, 'd', 2) + r(148, 102, 36, 4, 'b', 1) + r(148, 110, 36, 4, 'b', 1) +
  K(BAD, r(149, 66, 34, 23, 'n', 2) + r(152, 69, 28, 17, 'c', 1) + bug(166, 78, 0.68) + r(145, 89, 42, 4, 'm', 1.5)) +
  '<rect x="137" y="54" width="58" height="42" rx="5" class="scan"/>' + ci(166, 54, 8.5, 'n') + G(166, 50, 0.48, padlock(0, 0));

const network =
  K('servers-systems', ci(24, 34, 19, 'a') + P('M5 34H43M8.500 23H39.500M8.500 45H39.500M24 15V53M24 15C10 26 10 42 24 53M24 15C38 26 38 42 24 53', 'sp', 1.4)) +
  P('M44 40C58 46 62 58 62 74', 'flow', 2.4) +
  r(86, 8, 40, 112, 'd', 2) + times(9, (i) => times(3, (j) => (i > 5 ? '' : r(88 + j * 13 - (i % 2 ? 5 : 0) + (i % 2 && j === 0 ? 5 : 0), 11 + i * 9, i % 2 && j === 0 ? 6 : 11, 7.4, (i + j) % 4 ? 'b' : 'a', 0.8)))) +
  r(90, 68, 32, 34, 'night', 3) + pa('M94 72h24v30h-24z', 'halo') + P('M106 71V101', 'sg', 2.6) +
  r(0, 102, 200, 10, 'n', 5) + times(10, (i) => ci(10 + i * 20, 107, 3, 'm')) + r(14, 112, 8, 8, 'm') + r(178, 112, 8, 8, 'm') +
  letter(6, 76, 0.8, false) + letter(47, 76, 0.8, true) + letter(132, 76, 0.8, false) + r(168, 76, 26, 26, 'a', 2) + r(177, 76, 7, 26, 'b') +
  ci(78, 58, 10, 'n') + K(BAD, ci(78, 58, 8.2, 'a')) + cross(78, 58, 1) +
  r(134, 20, 60, 34, 'n', 4) + r(138, 24, 52, 26, 'night', 2) + times(3, (i) => ci(144, 30 + i * 7, 2, i === 1 ? 'g' : 'leaf') + r(149, 28.500 + i * 7, [32, 24, 36][i]!, 3, 'm', 1)) + P('M126 37h8', 'sm', 4);

const cloud =
  pa('M64 118V92M136 118V92', 'sn') + P('M64 120V90M136 120V90', 'flow', 2.4) +
  G(0, 0, 1, ci(50, 62, 25, 'p') + ci(84, 40, 32, 'p') + ci(124, 44, 27, 'p') + ci(154, 64, 23, 'p') + r(48, 58, 108, 29, 'p', 10)) +
  rack(62, 82, 23, 44, 5) + rack(92, 82, 23, 44, 5) + K(BAD, rack(122, 82, 23, 44, 5, { face: 'c' })) +
  G(73.5, 62, 0.72, padlock(0, 0)) + G(103.5, 62, 0.72, padlock(0, 0)) + ci(133.5, 66, 12, 'n') + G(133, 62, 0.72, padlock(0, 0, 1, 'g', true)) +
  r(46, 104, 36, 16, 'd', 2) + times(3, (i) => r(50 + i * 10, 108, 7, 6, 'g', 1)) +
  ladder(158, 120, 146, 76, 5) + man(168, 1.25, { top: 'd', skin: 3, hair: 2, arm: 'up', flip: true }, 112);

const data =
  r(8, 14, 98, 106, 'd', 5) + r(14, 20, 86, 94, 'b', 3) + vault(57, 66, 35) + r(14, 108, 86, 6, 'a') + r(98, 50, 6, 12, 'm', 1) + r(98, 74, 6, 12, 'm', 1) +
  r(142, 22, 52, 98, 'd', 3) + times(3, (i) => r(146, 27 + i * 30, 44, 26, 'n', 1.5) + folders(148, 53 + i * 30, 6, i)) +
  man(122, 1.5, { top: 'p', skin: 1, hair: 1, arm: 'type' }) + r(130, 86, 13, 17, 'n', 1.5) + r(132, 88, 9, 13, 'p', 0.8) + times(3, (i) => r(133.5, 90 + i * 3.6, 6, 1.4, 'a'));

const secops =
  r(6, 2, 188, 64, 'n', 5) + G(0, -4, 1, r(12, 12, 56, 52, 'night', 2) + P('M16 54l10 -10l8 5l10 -20l8 10l12 -16', 'sg', 2.6) + times(3, (i) => r(16, 20 + i * 8, [20, 14, 24][i]!, 2, 'm')) +
  r(72, 12, 56, 52, 'c', 2) + K('servers-systems', ci(100, 38, 18, 'a') + P('M82 38H118M100 20V56M100 20C88 30 88 46 100 56M100 20C112 30 112 46 100 56', 'sp', 1.3)) + K(BAD, `<circle cx="108" cy="32" r="5" class="a pulse"/>`) +
  r(132, 12, 56, 52, 'night', 2) + times(4, (i) => (i === 1 ? K(BAD, r(135, 17 + i * 12, 50, 9, 'a', 1.5)) : '') + ci(140, 21.500 + i * 12, 2.6, i === 1 ? 'p' : 'leaf') + r(146, 20 + i * 12, [32, 34, 26, 36][i]!, 3, i === 1 ? 'p' : 'm', 1))) +
  man(66, 1.45, { top: 'd', skin: 2, hair: 1, arm: 'type' }) + robot(134, 120, 1.05, { arm: 'out', flip: true }) +
  r(24, 94, 152, 7, 'p', 2) + r(30, 101, 140, 19, 'd', 2) + r(82, 82, 26, 12, 'n', 1.5) + r(84.5, 84, 21, 8, 'c', 1) + times(4, (i) => r(40 + i * 32, 106, 22, 8, 'b', 1.5));

const offensive =
  r(96, 10, 98, 110, 'b', 2) + r(92, 6, 106, 8, 'd', 1.5) +
  times(4, (i) => r(108 + (i % 2) * 44, 26 + (i > 1 ? 44 : 0), 30, 28, 'n', 1.5) + r(111 + (i % 2) * 44, 29 + (i > 1 ? 44 : 0), 24, 22, i === 0 ? 'c' : i === 3 ? 'g' : 'a', 1) + P(`M${123 + (i % 2) * 44} ${29 + (i > 1 ? 44 : 0)}v22`, 'sn', 2)) +
  P('M124 30l-5 7l6 3l-5 9', 'sn', 1.8) + r(130, 46, 15, 14, 'g', 1) + r(136.4, 48.500, 2.4, 5.4, 'n', 1) + ci(137.6, 56.600, 1.5, 'n') +
  ladder(62, 120, 88, 38, 7) + man(76, 1.4, { top: 'd', skin: 1, hair: 0, arm: 'out' }, 88) + G(76, 88, 1.4, hat(0, 0, 1)) + `<circle cx="103" cy="50" r="9" class="sn" style="stroke-width:3"/>` + ci(103, 50, 7.5, 'fog') + P('M97 57l-6 6', 'sn', 3.6) +
  man(26, 1.5, { top: 'd', skin: 3, hair: 1, arm: 'type' }) + G(26, 120, 1.5, hat(0, 0, 1)) + r(34, 84, 14, 19, 'n', 1.5) + r(36, 86, 10, 15, 'p', 1) + tick(41, 91, 0.55, 'sa') + tick(41, 97, 0.55, 'sa');

const aiSecurity =
  ci(116, 78, 46, 'halo') + robot(116, 120, 1.72, { arm: 'out' }) +
  r(58, 14, 16, 106, 'd', 3) + r(61, 20, 10, 92, 'night', 2) + P('M66 22V110', 'scan', 3) +
  letter(6, 42, 0.95, true) + letter(6, 90, 0.8, false) + P('M44 100H56', 'flow', 2.4) + P('M78 100H90', 'flow', 2.4) + ci(66, 52, 11, 'n') + K(BAD, ci(66, 52, 9, 'a')) + cross(66, 52, 1.1) + ci(66, 100, 9, 'n') + ci(66, 100, 7.4, 'leaf') + tick(65.5, 100, 0.9) +
  r(158, 22, 38, 74, 'n', 3) + r(161, 25, 32, 68, 'p', 1.5) + times(3, (i) => r(180, 32 + i * 21, 9, 9, i === 2 ? 'm' : 'leaf', 2) + (i === 2 ? cross(184.5, 36.500 + i * 21, 0.7) : tick(184, 36.500 + i * 21, 0.65))) + G(170, 33, 0.52, key(0, 0, 1, 0, 'sa')) + G(170, 54, 0.52, key(0, 0, 1, 0, 'sa')) + G(170, 75, 0.52, key(0, 0, 1, 0, 'sm')) + r(174, 96, 6, 24, 'n');

const services =
  G(44, 26, 1, P('M22 22V8M8 0C10 12 20 18 34 16', 'sm', 3.4) + pa('M5 -3C6 13 22 23 38 18z', 'p') + P('M20 8L30 -4', 'sn', 2) + ci(31, -5, 2.6, 'g') + P('M37 -10a10 10 0 0 1 4 9M43 -15a17 17 0 0 1 6 16', 'sg', 2.2)) +
  pa('M34 48h70v-1h16c5 0 8 1 11 5l13 18c8 1 12 4 12 11v27h-122z', 'a') + r(34, 96, 122, 12, 'd', 2) + pa('M112 54h8c4 0 6 1 8 4l9 13h-25z', 'night') + r(104, 50, 3, 52, 'd') + r(149, 84, 8, 6, 'g', 1.5) + G(68, 73, 0.72, shield(0, 0)) + r(84, 68, 14, 4, 'p', 1) + r(84, 76, 10, 4, 'p', 1) +
  times(2, (i) => ci(58 + i * 70, 108, 12, 'n') + ci(58 + i * 70, 108, 5.4, 'm')) +
  man(16, 1.5, { top: 'd', skin: 2, hair: 0, arm: 'up' }) + r(24, 104, 18, 16, 'n', 2) + r(29, 100, 8, 5, 'n', 1.5) + r(24, 109, 18, 3, 'g') +
  man(180, 1.5, { top: 'd', skin: 1, hair: 1, arm: 'type', flip: true }) + P('M173 76a7.500 7.500 0 0 1 14 0', 'sm', 2.6) + r(170, 75, 5, 7, 'n', 2);

export const ROOMS: Record<SecurityCategoryId, string> = { identity, endpoint, network, cloud, data, secops, offensive, 'ai-security': aiSecurity, services };

/* ═════════ two jobs that share one word (420 × 172, y −50…122): the same robot, once as the guard, once as the guarded ═════════ */
const trail = (d: string) => K(BAD, P(d, 'fib f1', 2.6));
export const DUO_VIEWBOX = '0 -50 420 172';
export const DUO = {
  /** AI protects the systems: the robot holds the shield in front of the racks */
  withAi:
    times(4, (i) => rack(268 + i * 37, 120, 32, 118, 11, { led: 'g' })) + r(262, -8, 154, 8, 'd', 2) +
    robot(206, 120, 2.1, { arm: 'both' }) + shield(146, 66, 1.7) +
    trail('M4 -26C40 -30 84 -4 112 28') + trail('M2 40H100') + trail('M6 108C40 112 82 104 110 92') + bug(36, -24, 1.5) + bug(58, 40, 1.8) + bug(28, 106, 1.35),
  /** people protect the AI: the same robot, now behind the shield, with its keys kept elsewhere */
  forAi:
    robot(264, 120, 2.1, { arm: 'up' }) + man(188, 2.1, { top: 'd', skin: 2, hair: 1, arm: 'out', flip: true }) + shield(146, 66, 1.7) +
    trail('M88 -6C108 0 116 12 122 26') + trail('M82 90H112') + letter(20, -24, 1.5, true) + parcel(24, 66, 1.35, true) +
    K('memory-storage', r(330, 6, 84, 114, 'd', 5) + r(337, 13, 70, 100, 'b', 3) + folders(343, 50, 8) + r(337, 50, 70, 5, 'd')) + G(372, 74, 1.7, padlock(0, 0)),
};

/* ═════════ title band (480 × 232, y −110…122): what comes in passes the gate first ═════════ */
export const HERO_VIEWBOX = '0 -112 480 234';
/** a lit wall like the site's rooms: pale in the light theme, deep in the dark one */
const wall = (x: number, w: number, y: number, h: number) =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" style="fill:color-mix(in oklab,var(--k) calc(var(--room-tint) + 6%),var(--room-base))"/>`;
export const HERO =
  // outside: the belt, the scanner, things other people sent
  K('datacenter-infra', G(6, -96, 1, `<g class="puff">${ci(18, 16, 13, 'p')}${ci(36, 8, 17, 'p')}${ci(56, 15, 13, 'p')}${r(8, 14, 58, 15, 'p', 7)}</g>`)) +
  letter(6, 71, 0.86, false) + parcel(50, 72, 0.8, false) +
  K(SAFE, r(98, 14, 50, 80, 'd', 4) + r(103, 20, 40, 74, 'night', 2) + P('M106 60H140', 'scan', 3) + r(98, 6, 50, 12, 'a', 3) + times(3, (i) => ci(107 + i * 8, 12, 2.4, i ? 'p' : 'g'))) + letter(107, 71, 0.72, true) +
  r(0, 97, 160, 11, 'n', 5.5) + times(8, (i) => ci(10 + i * 20, 102.500, 3.2, 'm')) + r(14, 108, 9, 12, 'm') + r(80, 108, 9, 12, 'm') +
  bubble(62, -36, 40, 30, 'n', 1) + K(BAD, ci(82, -21, 10, 'a')) + cross(82, -21, 1.25) +
  // the building
  K('energy-power', wall(166, 302, -96, 102)) + K('servers-systems', wall(166, 148, 14, 106)) + K('memory-storage', wall(320, 148, 14, 106)) +
  r(156, -106, 322, 10, 'n') + r(160, -96, 7, 216, 'n') + r(467, -96, 7, 216, 'n') + r(160, 5, 314, 10, 'n') + r(313, 14, 7, 106, 'n') +
  // upstairs: the control room
  K('energy-power', r(180, -90, 180, 48, 'n', 4) + r(185, -85, 54, 38, 'night', 2) + P('M189 -53l10 -8l8 4l10 -16l8 8l10 -13', 'sg', 2.6) + r(243, -85, 54, 38, 'p', 2) + K('servers-systems', ci(270, -66, 15, 'a') + P('M255 -66H285M270 -81V-51M270 -81C259 -72 259 -60 270 -51M270 -81C281 -72 281 -60 270 -51', 'sp', 1.3)) + r(301, -85, 54, 38, 'night', 2) + times(3, (i) => (i === 1 ? K(BAD, r(304, -82 + i * 11.500, 48, 9.500, 'a', 1.5)) : '') + ci(310, -77 + i * 11.500, 2.4, i === 1 ? 'p' : 'leaf') + r(316, -78.500 + i * 11.500, [30, 32, 24][i]!, 3, i === 1 ? 'p' : 'm', 1)) +
    man(228, 1.2, { top: 'd', skin: 1, hair: 1, arm: 'type' }, 5) + man(312, 1.2, { top: 'a', skin: 3, hair: 0, arm: 'type', flip: true }, 5) + r(200, -12, 140, 5, 'p', 2) + r(206, -7, 128, 12, 'd', 2)) +
  G(414, 5, 1, K(SAFE, r(-30, -86, 66, 86, 'b', 3)) + shield(3, -46, 1.35)) +
  // downstairs: the assistant with its badge, a person who approves, the vault
  robot(212, 120, 1.55, { arm: 'out' }) + r(203, 85, 18, 13, 'p', 1.5) + K(SAFE, ci(208, 91.500, 2.8, 'a') + r(213, 89, 6, 2, 'n') + r(213, 93, 4, 2, 'm')) + K('servers-systems', man(278, 1.6, { top: 'a', skin: 2, hair: 2, arm: 'up', flip: true })) + bubble(228, 26, 40, 24, 'p', -1) + tick(247, 38, 1.5, 'sa') +
  K('memory-storage', r(330, 28, 84, 92, 'd', 4) + r(335, 33, 74, 82, 'b', 3) + vault(372, 74, 31)) + K('servers-systems', rack(424, 120, 36, 88, 8));

/* ═════════ what kind of incident (60 × 60) ═════════ */
export const KIND_HUE: Record<SecurityIncident['kind'], SegmentId> = {
  'prompt-injection': 'ai-accelerators',
  'supply-chain': 'eda-ip-design',
  'data-leak': 'memory-storage',
  credential: 'networking-optics',
  vulnerability: 'energy-power',
  misuse: 'foundry-packaging',
};
export const KIND_ART: Record<SecurityIncident['kind'], string> = {
  'prompt-injection': letter(8, 22, 1, true, 'ai-accelerators'),
  'supply-chain': parcel(10, 25, 1, true),
  'data-leak': pa('M8 18h17l5 6h22v28h-44z', 'd') + r(13, 14, 30, 24, 'p', 2) + r(18, 19, 18, 3, 'n', 1) + r(18, 25, 13, 3, 'b', 1) + pa('M5 28h46l-3 25h-40z', 'a') + ci(47, 17, 10.5, 'n') + P('M42.500 21.500l8 -8M44.500 13h6.500v6.500', 'sg', 2.8),
  credential: ci(22, 22, 13, 'd') + ci(22, 22, 5, 'c') + P('M31 31L50 50M43 43l5 -5M48.500 48.500l5 -5', 'sg', 6) + `<circle cx="22" cy="22" r="10.500" class="sg" style="stroke-width:6"/>`,
  vulnerability: r(6, 10, 48, 44, 'd', 2) + times(4, (i) => times(3, (j) => r(8 + j * 15.4 - (i % 2 ? 4 : 0) + (i % 2 && !j ? 4 : 0), 12.500 + i * 10.4, i % 2 && !j ? 9.500 : 13.400, 8.4, (i + j) % 3 ? 'b' : 'a', 0.8))) + pa('M33 8l-7 14l7 5l-8 13l5 4l-6 12l16 -14l-5 -4l8 -13l-7 -4l6 -13z', 'night'),
  misuse: K(BOT, G(30, 58, 1.02, r(-11, -12, 22, 13, 'a', 4.5) + r(-2.500, -17, 5, 6, 'm') + r(-17, -44, 34, 28, 'p', 9) + r(-13, -38, 26, 15, 'night', 7) + P('M0 -44v-6', 'sn', 2) + ci(0, -52, 2.8, 'g'))) + K(BAD, ci(24.500, 27, 3, 'a') + ci(35.500, 27, 3, 'a') + P('M20 21.500l7 3.500M40 21.500l-7 3.500', 'sa', 2.4)),
};

/* ═════════ what to watch: someone on the roof with a telescope (300 × 172, y −50…122) ═════════ */
export const WATCH_VIEWBOX = '0 -50 300 172';
export const WATCH =
  ci(238, -8, 25, 'g') + K('servers-systems', `<g class="puff">${ci(176, 8, 14, 'p')}${ci(196, -2, 18, 'p')}${ci(216, 7, 14, 'p')}${r(166, 6, 62, 15, 'p', 7)}</g>`) +
  times(5, (i) => r(150 + i * 30, 120 - [34, 58, 42, 72, 50][i]!, 27, [34, 58, 42, 72, 50][i]!, i % 2 ? 'b' : 'c', 1.5) + times(3, (j) => r(155 + i * 30 + (j % 2) * 10, 126 - [34, 58, 42, 72, 50][i]! + j * 9, 6, 5, (i + j) % 3 ? 'p' : 'g', 0.8))) +
  r(8, 74, 118, 46, 'd', 2) + r(2, 68, 130, 8, 'n', 2) + times(4, (i) => r(18 + i * 26, 86, 16, 18, i === 2 ? 'g' : 'a', 1.5)) +
  P('M84 24L74 68M84 24L98 68M85 26V68', 'sm', 3.4) + `<g transform="rotate(-20 84 20)">${r(58, 12, 40, 14, 'a', 3)}${r(96, 9, 26, 20, 'd', 3)}${r(120, 7, 5, 24, 'n', 1.5)}${r(48, 15, 12, 8, 'n', 2)}</g>` +
  man(40, 1.6, { top: 'a', skin: 1, hair: 1, arm: 'up' }, 68);
