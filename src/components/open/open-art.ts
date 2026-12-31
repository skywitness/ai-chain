// Drawings of the 開源模型 pages (docs/ILLUSTRATIONS.md): the machines a model can run on, and the two page heroes.
// Everything stands on y = 120 in the heroes and on y = 70 in the machine pictures; class letters are those of plates.css.
import type { OpenMachine } from '../../lib/open-models';
import { exhibit, network } from '../model/family-art';
import { ci, pa, person, plant, r, rack, times } from '../plates/draw';

const G = (x: number, y: number, inner: string, s = 1) => `<g transform="translate(${x} ${y})${s === 1 ? '' : ` scale(${s})`}">${inner}</g>`;
const K = (hue: string, inner: string) => `<g style="--k: var(--hue-${hue})">${inner}</g>`;

/* ───────────── machines; origin: the floor point under the middle ───────────── */
const net = (cx: number, cy: number, R: number, n: number, seed: string) => network(cx, cy, R, n, seed);
const phone = r(-13, -50, 26, 50, 'n', 5) + r(-10.5, -46, 21, 41, 'night', 2.5) + net(0, -27, 8, 7, 'phone') + r(-3.5, -48.6, 7, 1.4, 'm', 0.7);
const laptop = r(-31, -46, 62, 41, 'n', 3.5) + r(-28, -43, 56, 35, 'night', 1.5) + net(0, -25.5, 13, 11, 'laptop') + pa('M-38 -5h76l-3 5h-70z', 'm') + r(-8, -5, 16, 2, 'd', 1);
const fan = (x: number, y: number, rad: number) => ci(x, y, rad, 'night') + times(6, (i) => `<path d="M${x} ${y}q${rad * 0.55} ${-rad * 0.2} ${rad * 0.42} ${-rad * 0.82}" class="sm" transform="rotate(${i * 60} ${x} ${y})"/>`) + ci(x, y, rad * 0.24, 'g');
const gpuCard = r(-40, -38, 78, 30, 'a', 4) + r(-40, -38, 78, 5, 'd', 2) + fan(-20, -21, 11) + fan(8, -21, 11) + r(24, -31, 10, 3, 'p', 1) + r(24, -25, 10, 3, 'b', 1) + r(-46, -42, 5, 40, 'm', 1) + r(-22, -8, 44, 5, 'g', 1) + times(6, (i) => r(-19 + i * 7, -8, 1.4, 5, 'n')) + r(-46, -3, 84, 3, 'n', 1);
const macScreen = r(-34, -64, 68, 40, 'n', 3) + r(-31.500, -61.500, 63, 35, 'night', 1.500) + net(0, -44, 13, 12, 'mac') + r(-4, -24, 8, 4, 'm');
const mac = macScreen + r(-22, -20, 44, 19, 'm', 4.5) + r(-22, -20, 44, 4, 'p', 3) + r(-17, -7, 4, 2, 'n', 1) + r(-11, -7, 4, 2, 'n', 1) + r(4, -7.4, 12, 2.6, 'n', 1.3) + ci(18, -6, 0.9, 'g') + r(-18, -1.500, 36, 1.500, 'n');
const mini = r(-27, -24, 54, 22, 'd', 2.500) + r(-27, -24, 54, 3, 'g', 1.500) + times(9, (i) => times(3, (j) => ci(-21.500 + i * 5.400, -17 + j * 5, 1.700, 'night'))) + r(-23, -2, 46, 2, 'n') + pa('M27 -12h10v12', 'sn') + G(0, -24, net(0, -20, 14, 13, 'mini'));
const tower =
  r(-24, -64, 48, 64, 'n', 4) + r(-19, -59, 38, 54, 'night', 2) + G(0, -14, r(-15, -13, 30, 12, 'a', 2) + ci(-7, -7, 4, 'n') + ci(5, -7, 4, 'n') + ci(-7, -7, 1.200, 'g') + ci(5, -7, 1.200, 'g')) + net(0, -43, 11, 10, 'tower') + r(-20, -1.500, 40, 1.500, 'm');
const workstation = r(-30, -68, 46, 68, 'n', 3) + r(-26, -64, 38, 60, 'night', 2) + times(4, (i) => r(-23, -60 + i * 14, 32, 10, i % 2 ? 'b' : 'a', 1.500) + ci(5, -55 + i * 14, 1.300, 'g')) + pa('M16 -50h10M16 -30h10M16 -12h10', 'sg') + r(26, -58, 8, 58, 'm', 1);
export const MACHINE_ART: Record<OpenMachine['group'], string> = { phone, laptop, gpu: gpuCard, mac, mini, workstation };
export const MACHINE_BOX = '0 0 96 72';
export const machineArt = (g: OpenMachine['group']): string => G(48, 70, MACHINE_ART[g]);
export const pcArt = G(48, 70, tower);

/* ───────────── page heroes (480 × 122) ───────────── */
const crate = (x: number, id: string, capability: number, hue: string, s = 1) => K(hue, G(x, 120, exhibit({ id, kind: 'llm', openness: 'open', capability }).svg, s));
/** /models/open/: crates of three sizes on the left, the machines they fit into on the right. */
export const openHero =
  crate(34, 'small', 2, 'ai-accelerators', 0.72) + crate(88, 'medium', 20, 'servers-systems', 0.94) + crate(160, 'large', 52, 'semi-equipment-materials', 1.12) +
  person(214, 120, { top: 'p', skin: 2, hair: 1, arm: 'out' }) + K('ai-accelerators', G(232, 99, r(-7, -11, 14, 11, 'b', 1) + pa('M-7 -7.500h14M-7 -4h14', 'plank') + ci(0, -14, 5, 'a') + ci(0, -14, 1.800, 'g'))) +
  pa('M247 92C262 78 272 78 284 88', 'flow') +
  r(270, 92, 88, 5, 'd', 1.500) + r(276, 97, 5, 23, 'd') + r(347, 97, 5, 23, 'd') + K('ai-accelerators', G(287, 92, phone, 0.6)) + K('ai-accelerators', G(325, 92, laptop, 0.72)) +
  K('servers-systems', G(388, 120, tower, 0.98)) + K('semi-equipment-materials', rack(424, 120, 44, 104, 9));
/** /models/open/servers/: a desk-side station, two 8-GPU servers on a trolley and three racks, with a technician. */
const server8 = (x: number, y: number) => G(x, y, r(-34, -26, 68, 26, 'n', 2) + r(-31, -23, 62, 20, 'night', 1.5) + times(8, (i) => r(-29 + i * 7.4, -21, 5.6, 16, i % 2 ? 'b' : 'a', 1) + ci(-26.2 + i * 7.4, -8, 0.9, 'g')));
export const serverHero =
  K('ai-accelerators', G(40, 120, workstation, 0.96)) + person(92, 120, { top: 'a', skin: 2, hair: 1, arm: 'out' }) +
  r(120, 106, 92, 5, 'd', 1.5) + ci(132, 115.500, 4.500, 'n') + ci(200, 115.500, 4.500, 'n') + K('servers-systems', server8(166, 106) + server8(166, 78)) + K('ai-accelerators', server8(166, 50)) +
  pa('M222 70C240 56 252 56 268 66', 'flow') +
  K('servers-systems', rack(282, 120, 50, 110, 9)) + K('ai-accelerators', rack(340, 120, 50, 110, 9)) + K('memory-storage', rack(398, 120, 50, 110, 9)) + person(464, 120, { top: 'p', skin: 3, hair: 0, arm: 'up' });
/** /models/open/video/: a clapperboard, a strip of film whose frames move on, a screen and a person at a camera. */
const frame = (x: number, i: number) => G(x, 0, r(-22, -34, 44, 34, 'night', 1.5) + ci(-10 + i * 6, -22 - (i % 2) * 2, 4, 'g') + pa(`M-22 -6q11 ${-8 - i}  22 -2t22 -3v11h-44z`, i % 2 ? 'a' : 'b'));
export const videoHero =
  plant(20, 120) + person(56, 120, { top: 'p', skin: 1, hair: 1, arm: 'out' }) + K('networking-optics', G(92, 120, pa('M0 -44L-13 0M0 -44L13 0M0 -44V0', 'sn') + r(-16, -66, 30, 22, 'n', 3) + ci(20, -55, 7, 'd') + ci(20, -55, 3.500, 'night') + ci(-8, -72, 6, 'm') + ci(6, -72, 6, 'm'))) +
  r(130, 30, 196, 62, 'n', 3) + times(14, (i) => r(135 + i * 13.600, 34, 7, 5, 'p', 1) + r(135 + i * 13.600, 83, 7, 5, 'p', 1)) + K('energy', G(0, 78, times(4, (i) => frame(156 + i * 48, i)))) +
  pa('M330 62C342 54 350 54 360 60', 'flow') +
  K('ai-accelerators', G(410, 120, macScreen, 1.3)) + pa('M400 48l20 12l-20 12z', 'g') + r(368, 116, 84, 4, 'd', 1.500);
/** /models/open/hardware/: a shop counter with five machines, each with a price tag, and two people comparing. */
const tag = (x: number, y: number) => pa(`M${x} ${y}v5`, 'sn') + r(x - 8, y + 5, 16, 8, 'g', 1.500) + pa(`M${x - 4.500} ${y + 9}h9`, 'cl');
export const shopHero =
  plant(20, 120) + person(52, 120, { top: 'a', skin: 1, hair: 0, arm: 'up' }) + person(80, 120, { top: 'p', skin: 3, hair: 1, arm: 'out' }) +
  r(104, 84, 368, 6, 'd', 2) + r(112, 90, 352, 30, 'c') + times(5, (i) => r(140 + i * 70, 90, 2, 30, 'b')) +
  K('ai-accelerators', G(136, 84, laptop, 0.72)) + K('servers-systems', G(208, 84, gpuCard, 0.82)) + K('foundry-packaging', G(278, 84, tower, 0.92)) + K('memory-storage', G(348, 84, mac, 0.86)) + K('networking-optics', G(424, 84, mini, 0.92)) +
  tag(136, 91) + tag(208, 91) + tag(278, 91) + tag(348, 91) + tag(424, 91);
