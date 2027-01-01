// Drawings of the 機器人 and 自駕車 topics (docs/ILLUSTRATIONS.md): one figure per kind of robot, cars and a truck, and the
// page heroes. Every figure stands on its own origin (0, 0 = floor point under its middle); heroes stand on y = 120 of 480 × 122.
import type { ROBOT_KINDS } from '../../schemas/robots';
import { ci, pa, person, plant, r, rack, times } from '../plates/draw';
import { SERVER_HEROES } from './server-art';

type Kind = (typeof ROBOT_KINDS)[number];
const G = (x: number, y: number, inner: string, s = 1, flip = false) => `<g transform="translate(${x} ${y})${s === 1 && !flip ? '' : ` scale(${flip ? -s : s} ${s})`}">${inner}</g>`;
const K = (hue: string, inner: string) => `<g style="--k: var(--hue-${hue})">${inner}</g>`;
const ln = (d: string, c: string, w: number) => `<path d="${d}" class="${c}" style="stroke-width:${w};stroke-linecap:round;stroke-linejoin:round"/>`;
/** A person in proportion to robots and cars (draw.ts people are 34 units tall) */
const who = (x: number, y: number, s: number, look: Parameters<typeof person>[2]) => G(x, y, person(0, 0, look), s);
const both = (f: (s: 1 | -1) => string) => f(-1) + f(1);

/* ───────────── robots ───────────── */
const head = r(-6.5, -72, 13, 13, 'p', 5) + r(-5, -68.500, 10, 5, 'night', 2.500) + ci(-2.200, -66, 1, 'g') + ci(2.200, -66, 1, 'g') + r(-2, -60, 4, 4, 'm');
const chest = pa('M-10 -56h20a2 2 0 0 1 2 2l-2.500 18a2 2 0 0 1 -2 2h-15a2 2 0 0 1 -2 -2l-2.500 -18a2 2 0 0 1 2 -2z', 'a') + r(-5.500, -52, 11, 8, 'p', 1.500) + r(-3.500, -49, 7, 2, 'g', 1);
const armDown = (s: 1 | -1) => ln(`M${s * 13.500} -52v13`, 'sp', 5) + ln(`M${s * 13.500} -39l${s * 0.500} 13`, 'sp', 4) + ci(s * 13.500, -53, 3.400, 'n') + ci(s * 13.500, -39, 2.500, 'n') + r(s * 14 - 2, -26, 4, 5.500, 'n', 1.500);
const armOut = ln('M13.500 -52l3 12', 'sp', 5) + ln('M16.500 -40l13 -4', 'sp', 4) + ci(13.500, -53, 3.400, 'n') + ci(16.500, -40, 2.500, 'n') + r(29, -47, 5, 5, 'n', 1.500);
const leg = (s: 1 | -1) => ln(`M${s * 5} -29v14`, 'sp', 6.400) + ln(`M${s * 5} -15v11`, 'sp', 5) + ci(s * 5, -15, 3, 'a') + r(s * 5 - 4 + 1.500, -3.400, 9, 3.400, 'n', 1.500);
const hips = r(-8, -34.500, 16, 6, 'n', 2.500);
const box = (x: number, y: number, w = 16, h = 12) => r(x, y, w, h, 'g', 1) + r(x + w / 2 - 1.500, y, 3, h, 'n', 0, 'style="opacity:.25"');
export const humanoid = (arm: 'down' | 'carry' = 'down') => both(leg) + hips + chest + head + (arm === 'down' ? both(armDown) : armDown(-1) + armOut + box(30, -56, 15, 12));
const wheeled = r(-3.500, -36, 7, 26, 'm', 1) + r(-14, -11, 28, 8, 'd', 3) + ci(-8, -3.200, 3.200, 'n') + ci(8, -3.200, 3.200, 'n') + chest + head + armDown(-1) + armOut;
const dogLeg = (x: number, back: boolean) => ln(`M${x} -22l${back ? -5 : -4} 11l${back ? 6 : 5} 9.500`, 'sn', 3.600) + ci(x, -22, 3.600, 'a');
const quadruped = dogLeg(-15, true) + dogLeg(17, false) + r(-21, -33, 42, 12, 'a', 4.500) + r(-16, -33, 30, 3.500, 'p', 1.500) + r(19, -37, 13, 10, 'p', 3.500) + r(26, -34.500, 5, 4.500, 'night', 1.500) + ci(29.400, -32.300, 1, 'g') + dogLeg(-10, true) + dogLeg(22, false);
const joint = (x: number, y: number, rad: number) => ci(x, y, rad, 'n') + ci(x, y, rad * 0.45, 'p');
const cobot = r(-11, -5, 22, 5, 'n', 2) + ln('M0 -6v-10', 'sp', 8) + ln('M0 -18L-12 -44', 'sp', 7) + ln('M-12 -44L16 -56', 'sp', 6) + ln('M16 -56v10', 'sp', 4.500) + joint(0, -18, 5.500) + joint(-12, -44, 5) + joint(16, -56, 4) + pa('M11 -45h10v3h-2v6h-2.500v-5h-1v5h-2.500v-6h-2z', 'n');
const industrial = r(-17, -7, 34, 7, 'n', 2) + pa('M-11 -7h22l-3 -14h-16z', 'a') + ln('M0 -24L-10 -58', 'sa', 11) + ln('M-10 -58L28 -66', 'sa', 8) + ln('M28 -66l6 12', 'sm', 5) + joint(0, -24, 8) + joint(-10, -58, 7) + joint(28, -66, 4.500) + pa('M29 -54h12l-2 5h-8z', 'n') + ln('M31 -49v5M38 -49v5', 'sn', 2.400);
const shelf = r(-19, -58, 3, 46, 'n') + r(16, -58, 3, 46, 'n') + times(3, (i) => r(-19, -58 + i * 16, 38, 2.500, 'm') + box(-15 + (i % 2) * 2, -52 + i * 16 - 2, 12, 12) + r(2, -50 + i * 16 - 1, 11, 9, i % 2 ? 'b' : 'c', 1)) + r(-20, -13, 40, 3, 'n', 1);
const mobile = shelf + r(-18, -10, 36, 7, 'a', 3) + ci(-10, -3, 3, 'n') + ci(10, -3, 3, 'n') + r(13, -8, 4, 2, 'g', 1);
const home = r(-20, -8, 40, 7, 'n', 3.500) + r(-20, -8, 40, 2.500, 'a', 1.500) + r(-6, -11.500, 12, 4, 'd', 2) + ln('M9 -9L15 -24L27 -20', 'sp', 3.600) + joint(9, -9, 2.600) + joint(15, -24, 2.600) + pa('M26 -22l6 -1v2l-4 1l4 2v2l-7 -2z', 'n') + r(-16, -2, 5, 2, 'm', 1) + r(11, -2, 5, 2, 'm', 1);
const service = r(-12, -6, 24, 5, 'd', 2.500) + r(-11, -50, 3.500, 45, 'n') + r(7.500, -50, 3.500, 45, 'n') + times(3, (i) => r(-13, -40 + i * 12, 26, 2.800, 'p', 1.400)) + ci(-4, -43, 3, 'g') + r(1, -45, 7, 5, 'b', 1) + r(-7, -31, 12, 3, 'b', 1) + r(-11, -66, 22, 16, 'a', 4) + r(-8, -63, 16, 9.500, 'night', 2) + ci(-3, -58.500, 1.200, 'g') + ci(3, -58.500, 1.200, 'g');
const medical = r(-30, -20, 42, 5, 'p', 2) + r(-28, -15, 4, 15, 'm') + r(4, -15, 4, 15, 'm') + ci(-23, -23, 4, 'k2') + r(-18, -26, 28, 6, 'b', 3) + r(20, -60, 9, 56, 'd', 2) + r(13, -4, 23, 4, 'n', 2) + times(3, (i) => ln(`M22 ${-56 + i * 4}L${-4 - i * 7} ${-60 + i * 5}L${-2 - i * 6} -29`, i % 2 ? 'sa' : 'sp', 3.400) + joint(-4 - i * 7, -60 + i * 5, 2.800));
const wearable = G(0, 0, person(0, 0, { top: 'c', skin: 2 }), 2) + ln('M-8 -46v14h17v-14', 'sa', 3) + ln('M8 -32l1 15l-1 15', 'sa', 3) + joint(8, -32, 3.600) + joint(9, -17, 3) + r(-13, -47, 7, 15, 'd', 2);
export const ROBOT_ART: Record<Kind, string> = { humanoid: humanoid(), wheeled, quadruped, home, cobot, arm: industrial, mobile, service, medical, wearable };
export const ROBOT_BOX = '0 0 96 78';
/** `sprite`: the page prints each drawing once (components/robots/ArtSprite.astro) and this one only points to it. */
export const robotArt = (k: Kind, sprite = false): string => G(k === 'quadruped' ? 44 : k === 'arm' ? 40 : 48, 76, sprite ? `<use href="#art-${k}"/>` : ROBOT_ART[k]);

/* ───────────── vehicles; facing right ───────────── */
const wheel = (x: number, rad = 7.500) => ci(x, -rad, rad, 'n') + ci(x, -rad, rad * 0.420, 'm');
const lidar = (x: number, y: number) => r(x - 7, y - 3, 14, 3, 'n', 1.500) + r(x - 4, y - 8, 8, 5.500, 'd', 2) + r(x - 4, y - 6.500, 8, 1.600, 'g');
const carBody = pa('M-45 -10c0 -7 3 -10 9 -11l9 -2c7 -8 15 -12 25 -12h9c11 0 17 5 24 12l9 2c4 1 6 4 6 9v3c0 1 -1 2 -2 2h-86c-2 0 -3 -1 -3 -3z', 'a') + pa('M-20 -23c5 -6 11 -8.500 18 -8.500h3v8.500z', 'night') + pa('M4 -23v-8.500h4c7 0 12 3.500 17 8.500z', 'night') + r(40, -18, 6, 3.400, 'g', 1.500) + r(-45, -18, 4, 4, 'd', 1) + wheel(-27) + wheel(27);
export const car = (roof = true) => (roof ? lidar(3, -35) : '') + carBody + (roof ? r(-46, -23, 4, 4, 'n', 1) + r(42, -25, 4, 4, 'n', 1) : '');
const truck = r(-74, -58, 96, 46, 'p', 2) + times(5, (i) => r(-66 + i * 18, -54, 2, 38, 'c')) + r(-74, -14, 128, 4, 'n') + pa('M27 -50h16c3 0 4 1 5 3l7 15c1 2 1 3 1 5v13h-29z', 'a') + pa('M33 -46h9l6 14h-15z', 'night') + r(28, -56, 14, 5, 'n', 2) + r(28, -54.500, 14, 1.600, 'g') + wheel(-58, 7) + wheel(-42, 7) + wheel(36, 7) + r(51, -20, 5, 3.500, 'g', 1);
const bus = r(-52, -46, 104, 38, 'a', 6) + times(5, (i) => r(-47 + i * 18, -41, 15, 15, 'night', 2)) + r(43, -41, 8, 22, 'night', 2) + r(-52, -18, 104, 3, 'p') + lidar(36, -46) + wheel(-34) + wheel(34);
export const VEHICLE_ART = { car: car(), plain: car(false), truck, bus } as const;
export const VEHICLE_BOX = '0 0 150 72';
export const vehicleArt = (k: keyof typeof VEHICLE_ART): string => G(k === 'truck' ? 84 : 75, 70, VEHICLE_ART[k]);

const rays = (x: number, y: number, n = 3) => times(n, (i) => `<path d="M${x + 10 + i * 9} ${y - 8 - i * 5}a${16 + i * 9} ${16 + i * 9} 0 0 1 0 ${16 + i * 10}" class="flow"/>`);
const light = (x: number) => r(x - 1.200, 62, 2.400, 58, 'n') + r(x - 5, 40, 10, 24, 'n', 3) + ci(x, 45, 2.600, 'd') + ci(x, 52, 2.600, 'd') + ci(x, 59, 2.600, 'g');
const house = (x: number, w: number, h: number, c: string) => r(x, 120 - h, w, h, c) + times(Math.floor((h - 14) / 14), (j) => times(Math.floor((w - 6) / 10), (i) => r(x + 5 + i * 10, 120 - h + 7 + j * 14, 6, 7, (i * 3 + j * 5) % 7 === 0 ? 'g' : 'p', 0.6)));
const zebra = (x: number) => times(5, (i) => r(x + i * 7, 117, 4.500, 3, 'p'));
const sign = (x: number, h: number, c: string) => r(x - 1, 120 - h, 2, h, 'n') + pa(`M${x - 13} ${120 - h - 12}h22l5 6l-5 6h-22z`, c);
const chip = r(-12, -12, 24, 24, 'n', 3) + r(-8, -8, 16, 16, 'a', 2) + r(-3.500, -3.500, 7, 7, 'g', 1) + times(3, (i) => ln(`M${-7 + i * 7} -12v-5M${-7 + i * 7} 12v5M-12 ${-7 + i * 7}h-5M12 ${-7 + i * 7}h5`, 'sm', 2));

/* ───────────── page heroes ───────────── */
const H = 120;
export const HEROES = {
  ...SERVER_HEROES,
  // a workshop: an arm, a humanoid with a box, a person, a dog, shelves on a mobile robot, a serving robot
  robots: K('energy-power', G(46, H, industrial, 1.15)) + r(78, 104, 34, 16, 'c', 1) + box(86, 92, 16, 12) + G(140, H, humanoid('carry'), 1.3) + who(222, H, 2.5, { top: 'p', skin: 2, hair: 1, arm: 'out' }) + K('servers-systems', G(290, H, quadruped, 1.02)) + K('cloud-neocloud', G(358, H, mobile, 1.3)) + K('ai-accelerators', G(416, H, service, 1.25)) + plant(456, H),
  // a line-up against a ruler
  robotsCompare: r(8, 18, 2, 102, 'n') + times(6, (i) => r(8, 20 + i * 19.600, i % 2 ? 6 : 12, 1.800, 'n')) + who(44, H, 2.35, { top: 'p', skin: 1, hair: 0, arm: 'down' }) + times(5, (i) => K(['physical-ai', 'servers-systems', 'cloud-neocloud', 'energy-power', 'ai-accelerators'][i]!, G(96 + i * 54, H, i % 2 ? wheeled : humanoid(), 0.86 + i * 0.13))) + K('networking-optics', G(386, H, quadruped, 1)) + K('foundation-models', G(446, H, home, 1.05)),
  // taken apart on a wall: head, chest, arm, joint, leg, hand
  robotsParts: r(14, 14, 452, 84, 'c', 4) + r(14, 98, 452, 5, 'n') + r(26, 103, 6, 17, 'n') + r(448, 103, 6, 17, 'n') + G(64, 162, head, 1.5) + G(126, 148, chest, 1.5) + K('servers-systems', G(190, 54, chip, 1.3)) + times(2, (i) => K(i ? 'energy-power' : 'physical-ai', ci(246 + i * 46, 56, 17, 'n') + ci(246 + i * 46, 56, 13.500, 'a') + times(8, (j) => `<rect x="${245 + i * 46}" y="42" width="2" height="5" class="p" transform="rotate(${j * 45} ${246 + i * 46} 56)"/>`) + ci(246 + i * 46, 56, 5.500, 'p'))) + ln('M328 30v52', 'sm', 6) + times(7, (i) => ln(`M324 ${34 + i * 7}l8 4`, 'sn', 1.600)) + r(321, 24, 14, 9, 'n', 2) + G(374, 0, ln('M-4 82V62', 'sp', 15) + times(4, (i) => ln(`M${-10 + i * 5.400} 56V${34 + Math.abs(i - 1.500) * 4}`, 'sp', 4)) + ln('M-12 66l-7 -9', 'sp', 4.400) + times(4, (i) => ci(-10 + i * 5.400, 47, 1.500, 'n'))) + K('cloud-neocloud', r(408, 32, 40, 48, 'n', 4) + times(6, (i) => r(412 + (i % 2) * 17, 37 + Math.floor(i / 2) * 13, 15, 10, i === 4 ? 'g' : 'a', 2))),
  // what it sees, what it thinks, what it does
  robotsBrains: r(14, 34, 104, 66, 'n', 4) + r(18, 38, 96, 58, 'night', 2) + box(40, 70, 18, 14) + r(74, 76, 22, 8, 'a', 1.500) + `<rect x="36" y="66" width="26" height="22" class="flow" style="fill:none"/>` + r(56, 100, 20, 16, 'm') + r(44, 115, 44, 5, 'n', 1.500) + pa('M124 66h26', 'flow') + K('ai-accelerators', times(3, (i) => times(3, (j) => times(3, (k) => (i < 2 ? ln(`M${172 + i * 30} ${40 + j * 26}L${202 + i * 30} ${40 + k * 26}`, 'sm', 0.900) : '')) + ci(172 + i * 30, 40 + j * 26, 7, (i + j) % 3 ? 'a' : 'g')))) + pa('M244 66h26', 'flow') + G(318, H, humanoid('carry'), 1.36) + K('servers-systems', G(424, 82, chip, 1.5) + r(392, 108, 64, 12, 'd', 2)),
  // a desk with a small arm, a dog on the floor
  robotsStart: plant(22, H) + G(66, H, person(0, 0, { top: 'a', skin: 1, hair: 1, arm: 'type' }), 1.9) + r(84, 82, 210, 6, 'n', 2) + r(92, 88, 6, 32, 'n') + r(280, 88, 6, 32, 'n') + r(112, 48, 52, 32, 'n', 3) + r(115, 51, 46, 26, 'night', 1.500) + r(120, 57, 20, 3, 'g', 1) + r(120, 63, 30, 3, 'b', 1) + r(120, 69, 24, 3, 'a', 1) + r(106, 79, 64, 3, 'm', 1) + K('energy-power', G(214, 82, cobot, 0.88)) + box(236, 72, 12, 10) + r(258, 72, 22, 10, 'p', 1) + K('servers-systems', G(348, H, quadruped, 1.2)) + K('physical-ai', G(430, H, humanoid(), 0.98)),
  // stairs with more robots on each step
  robotsFuture: times(5, (i) => r(20 + i * 90, 120 - 10 - i * 14, 92, 10 + i * 14, i % 2 ? 'b' : 'c')) + who(54, 110, 1.3, { top: 'p', skin: 3, hair: 0, arm: 'up' }) + G(134, 96, humanoid(), 0.62) + times(2, (i) => G(210 + i * 34, 82, humanoid(), 0.6)) + times(3, (i) => K(['physical-ai', 'servers-systems', 'cloud-neocloud'][i]!, G(296 + i * 28, 68, humanoid(), 0.56))) + times(4, (i) => K(['physical-ai', 'servers-systems', 'cloud-neocloud', 'energy-power'][i]!, G(386 + i * 23, 54, humanoid(), 0.52))),
  // a street: the car with its sensors, a crossing, a truck behind
  driving: house(8, 52, 76, 'c') + house(64, 40, 98, 'b') + house(428, 46, 84, 'c') + K('servers-systems', G(94, H, truck, 0.96)) + G(236, H, car(), 1.45) + rays(304, 96) + light(352) + zebra(362) + who(380, H, 1.7, { top: 'g', skin: 2, hair: 1, arm: 'down' }) + who(408, H, 1.7, { top: 'p', skin: 1, hair: 0, arm: 'down', flip: true }),
  drivingRobotaxi: house(8, 46, 70, 'c') + house(58, 60, 92, 'b') + house(122, 40, 58, 'c') + who(72, H, 1.7, { top: 'g', skin: 1, hair: 1, arm: 'up' }) + r(85, 59, 9, 15, 'n', 1.500) + r(86.500, 61, 6, 10.500, 'a', 1) + pa('M100 62C122 46 158 50 178 68', 'flow') + G(210, H, car(), 1.4) + K('servers-systems', G(384, H, truck, 1.3)),
  drivingCars: times(3, (i) => K(['servers-systems', 'datacenter-infra', 'physical-ai'][i]!, G(84 + i * 156, 112, car(i === 2), 1.3))) + r(0, 112, 480, 8, 'c') + times(3, (i) => r(38 + i * 156, 40, 12 * (i + 1) + 16, 9, 'g', 4.500)) + times(3, (i) => r(38 + i * 156, 40, 60, 9, 'sn', 4.500, 'style="fill:none"')),
  // the car and what is fitted to it
  drivingTech: G(170, H, car(), 2.3) + rays(286, 74, 4) + K('ai-accelerators', G(176, 84, chip, 0.9)) + K('networking-optics', r(366, 26, 40, 30, 'n', 4) + ci(386, 41, 10, 'a') + ci(386, 41, 5, 'night') + ci(389, 38, 1.800, 'p')) + K('physical-ai', r(414, 26, 50, 30, 'n', 4) + r(418, 34, 42, 8, 'a', 2) + r(418, 46, 42, 3, 'g', 1)) + K('energy-power', r(366, 66, 98, 42, 'd', 4) + times(6, (i) => r(372 + (i % 3) * 30, 72 + Math.floor(i / 3) * 16, 26, 13, i === 4 ? 'g' : 'a', 2))),
  drivingSafety: house(8, 48, 66, 'c') + G(150, H, car(), 1.5) + rays(222, 96, 2) + zebra(262) + who(280, H, 1.7, { top: 'g', skin: 1, hair: 1, arm: 'down' }) + light(320) + G(400, 72, pa('M0 -46l38 13v28c0 27 -16 43 -38 52c-22 -9 -38 -25 -38 -52v-28z', 'd') + pa('M0 -36l29 10v21c0 21 -12 33 -29 41c-17 -8 -29 -20 -29 -41v-21z', 'a') + ln('M-13 0l9 10l17 -19', 'sp', 6)),
  drivingFuture: pa('M150 120C190 92 250 74 330 62l14 0C290 78 262 96 262 120z', 'n') + pa('M206 118C232 94 270 78 332 64', 'sg') + times(3, (i) => sign([96, 292, 396][i]!, [44, 66, 92][i]!, ['a', 'g', 'b'][i]!)) + G(196, 120, car(), 0.9) + house(420, 48, 100, 'c') + house(372, 30, 50, 'b') + plant(26, H) + who(58, H, 1.6, { top: 'p', skin: 2, hair: 1, arm: 'up' }),
} as const;
export type HeroId = keyof typeof HEROES;
/** A shelf of servers, used where data centres train the models */
export const trainRack = (x: number) => rack(x, H, 44, 96, 8);
