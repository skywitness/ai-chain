// Drawings of the AI 伺服器 topic and the calendar (docs/ILLUSTRATIONS.md): racks, the parts on a bench, and the rack taken
// apart on /servers/parts/. Heroes stand on y = 120 of 480 × 122.
import { ci, pa, person, plant, r, times } from '../plates/draw';

const H = 120;
const K = (hue: string, inner: string) => `<g style="--k: var(--hue-${hue})">${inner}</g>`;
const G = (x: number, y: number, inner: string, s = 1) => `<g transform="translate(${x} ${y})${s === 1 ? '' : ` scale(${s})`}">${inner}</g>`;
const who = (x: number, s: number, look: Parameters<typeof person>[2], y = H) => G(x, y, person(0, 0, look), s);
const pipe = (d: string, c = 'sa', w = 4) => `<path d="${d}" class="${c}" style="stroke-width:${w};stroke-linecap:round;stroke-linejoin:round"/>`;

/** A liquid-cooled rack: power on top and below, trays between, coolant on the left, cables on the right */
const cabinet = (x: number, w: number, h: number, trays: number) => {
  const t = (h - 26) / trays;
  return (
    r(x, H - h, w, h, 'n', 2.5) +
    r(x + 7, H - h + 4, w - 14, 6, 'g', 1) +
    times(trays, (i) => r(x + 7, H - h + 13 + i * t, w - 14, t - 2, Math.abs(i - (trays - 1) / 2) < trays / 8 ? 'p' : 'a', 1) + r(x + 10, H - h + 13 + i * t + t / 2 - 1.6, 4 + ((i * 5) % 9), 1.4, 'g')) +
    r(x + 7, H - 10, w - 14, 6, 'g', 1) +
    r(x + 2.5, H - h + 5, 2, h - 10, 'b', 1) +
    r(x + w - 4.5, H - h + 5, 2, h - 10, 'm', 1)
  );
};
const cdu = (x: number) => r(x, 52, 34, 68, 'd', 3) + r(x + 5, 58, 24, 14, 'night', 1.5) + r(x + 8, 62, 12, 2, 'g') + r(x + 8, 66, 8, 2, 'b') + ci(x + 11, 88, 5, 'b') + ci(x + 23, 88, 5, 'p') + r(x + 5, 102, 24, 3, 'b', 1) + r(x + 5, 108, 24, 3, 'b', 1);
const tray = (x: number, y: number, w = 86) =>
  r(x, y, w, 16, 'm', 2) + r(x + 3, y + 3, w - 6, 10, 'c', 1) + times(4, (i) => r(x + 8 + i * ((w - 18) / 4), y + 4.5, 11, 7, 'a', 1) + r(x + 11 + i * ((w - 18) / 4), y + 6.5, 5, 3, 'g', 0.5));
const tile = (x: number, inner: string) => r(x, 26, 70, 76, 'c', 8) + G(x + 35, 64, inner);
const bolt = pa('M4 -24L-13 4h11l-4 20L14 -5H3z', 'g');
const drop = pa('M0 -24c11 14 17 22 17 31a17 17 0 0 1 -34 0c0 -9 6 -17 17 -31z', 'a') + pa('M-9 8a9 9 0 0 0 9 10v-4a5.500 5.500 0 0 1 -5 -6z', 'p');

/** One more generation on each step: a server, then racks that grow */
const sizes = [[34, 30, 3], [40, 62, 6], [44, 82, 9], [52, 96, 12], [68, 108, 14]] as const;

export const SERVER_HEROES = {
  // an aisle: racks under the coolant pipes, the pump unit, two people with a tray on a cart
  servers:
    pipe('M28 16H404', 'sa', 5) + pipe('M28 24H404', 'sm', 4) +
    times(5, (i) => K(i === 2 ? 'ai-accelerators' : 'servers-systems', pipe(`M${60 + i * 52} 16v18`, 'sa', 3) + pipe(`M${68 + i * 52} 24v10`, 'sm', 3) + cabinet(42 + i * 52, 44, 88, 11))) +
    K('datacenter-infra', pipe('M404 16v38', 'sa', 5) + pipe('M396 24v30', 'sm', 4) + cdu(384)) +
    r(302, 98, 74, 4, 'n', 1) + ci(312, 116, 4, 'n') + ci(366, 116, 4, 'n') + r(310, 102, 3, 12, 'n') + r(364, 102, 3, 12, 'n') + tray(306, 82, 66) +
    who(440, 1.9, { top: 'p', skin: 2, hair: 1, arm: 'type', flip: true }) + plant(466, H),
  serversRacks:
    times(5, (i) => { const [w, h, n] = sizes[i]!; return K(['cloud-neocloud', 'servers-systems', 'servers-systems', 'ai-accelerators', 'ai-accelerators'][i]!, i === 0 ? r(64, 84, 40, 4, 'n') + r(68, 88, 4, 32, 'n') + r(96, 88, 4, 32, 'n') + tray(62, 66, 44) : cabinet([0, 132, 196, 264, 344][i]!, w, h, n)); }) +
    who(34, 2, { top: 'p', skin: 1, hair: 0, arm: 'up' }) + who(440, 2, { top: 'g', skin: 3, hair: 2, arm: 'down', flip: true }),
  // a bench with the parts of one tray, the rack beside it
  serversParts:
    cabinet(20, 54, 104, 12) + pipe('M76 60C96 60 96 74 116 74', 'sm', 2.4) +
    r(108, 92, 348, 6, 'n', 2) + r(118, 98, 6, 22, 'n') + r(440, 98, 6, 22, 'n') +
    tray(118, 74, 92) +
    K('ai-accelerators', r(224, 80, 46, 12, 'd', 2) + r(232, 70, 30, 10, 'a', 1.5) + r(240, 64, 14, 6, 'g', 1)) +
    K('memory-storage', times(6, (i) => r(282, 86 - i * 6, 24, 4.6, i % 2 ? 'b' : 'a', 1))) +
    K('datacenter-infra', r(320, 82, 40, 10, 'm', 2) + times(6, (i) => r(324 + i * 6, 72, 3, 10, 'a', 1)) + pipe('M322 86C312 86 314 62 330 60', 'sa', 3)) +
    K('energy-power', r(374, 66, 34, 26, 'd', 3) + G(391, 79, bolt, 0.42)) +
    K('networking-optics', r(420, 78, 30, 14, 'n', 2) + times(3, (i) => r(424 + i * 9, 82, 6, 6, 'a', 1)) + pipe('M436 78C436 56 452 58 454 46', 'sa', 2.4)) +
    who(470, 1.5, { top: 'p', skin: 2, hair: 1, arm: 'down' }),
  serversTech:
    K('datacenter-infra', tile(12, drop)) + K('energy-power', tile(89, bolt)) +
    K('networking-optics', tile(166, pipe('M-26 10C-12 -26 10 24 26 -12', 'sa', 5) + ci(-26, 10, 5, 'n') + ci(26, -12, 5, 'n') + ci(0, 0, 4, 'g'))) +
    K('ai-accelerators', tile(243, pipe('M-20 -16L20 -16L20 16L-20 16ZM-20 -16L20 16M20 -16L-20 16', 'sm', 2.4) + [[-20, -16], [20, -16], [-20, 16], [20, 16]].map(([x, y]) => r(x! - 8, y! - 8, 16, 16, 'a', 3)).join('') + r(-5, -5, 10, 10, 'n', 2))) +
    K('foundry-packaging', tile(320, r(-28, 14, 56, 7, 'd', 1.5) + r(-24, 6, 48, 6, 'm', 1) + r(-9, -16, 18, 20, 'a', 1.5) + times(3, (i) => r(-23, -2 - i * 6, 11, 4.600, i % 2 ? 'b' : 'a', 1) + r(12, -2 - i * 6, 11, 4.600, i % 2 ? 'b' : 'a', 1)))) +
    K('semi-equipment-materials', tile(397, r(-26, -24, 52, 48, 'a', 3) + r(-10, -9, 20, 18, 'n', 2) + r(-5, -4, 10, 8, 'g', 1) + pipe('M-20 -18h10v6M20 -18h-8v6M-20 18h10v-6M20 18h-8v-6', 'sp', 2))) +
    r(6, 110, 468, 4, 'n', 2),
  serversFuture:
    times(4, (i) => r(18 + i * 112, 110 - i * 15, 114, 10 + i * 15, i % 2 ? 'b' : 'c')) +
    G(0, -10, K('servers-systems', cabinet(52, 30, 46, 6))) + G(0, -25, K('servers-systems', cabinet(150, 36, 58, 8))) +
    G(0, -40, K('ai-accelerators', cabinet(256, 30, 62, 8) + cabinet(292, 30, 62, 8))) +
    G(0, -55, K('energy-power', r(366, 76, 28, 44, 'd', 2) + G(380, 98, bolt, 0.5)) + K('ai-accelerators', cabinet(400, 46, 62, 9))) +
    who(102, 1.2, { top: 'p', skin: 3, hair: 1, arm: 'up' }, 110),
  // a wall calendar, a clock, a person putting up a note
  calendar:
    K('physical-ai', r(150, 8, 180, 100, 'p', 6) + r(150, 8, 180, 22, 'a', 6) + r(150, 22, 180, 8, 'a') + times(5, (i) => r(172 + i * 32, 2, 4, 14, 'n', 2)) + times(3, (j) => times(7, (i) => r(160 + i * 23.500, 37 + j * 23, 19, 18, (i * 3 + j * 5) % 8 === 0 ? 'g' : (i + j * 2) % 5 === 0 ? 'b' : 'c', 2)))) +
    K('cloud-neocloud', r(36, 76, 92, 5, 'n', 2) + r(44, 81, 5, 39, 'n') + r(116, 81, 5, 39, 'n') + r(56, 46, 46, 28, 'n', 3) + r(59, 49, 40, 22, 'night', 1.500) + r(63, 54, 16, 2.500, 'g') + r(63, 59, 26, 2.500, 'b') + r(72, 74, 14, 2.500, 'm')) +
    who(352, 2.2, { top: 'a', skin: 2, hair: 1, arm: 'up', flip: true }) + ci(420, 40, 24, 'n') + ci(420, 40, 20, 'p') + pipe('M420 40V27M420 40l9 6', 'sn', 3) + plant(452, H),
} as const;

/* ───────────── the rack taken apart (/servers/parts/) ───────────── */
export const RACK_BOX = '0 0 400 430';
/** Where the number of each part stands; the order is that of SERVER_PART_IDS */
export const RACK_MARKS: Record<string, readonly [number, number]> = {
  gpu: [262, 166], hbm: [378, 166], cpu: [297, 108], substrate: [235, 246], pcb: [376, 92], memory: [226, 108],
  switch: [96, 207], cable: [190, 250], power: [96, 51], battery: [96, 364], cooling: [18, 250], chassis: [18, 24], management: [96, 28],
};
const gpuAt = (x: number, y: number) =>
  r(x, y, 62, 46, 'd', 3) + K('ai-accelerators', r(x + 19, y + 7, 24, 32, 'a', 2)) + K('memory-storage', times(3, (i) => r(x + 4, y + 6 + i * 12, 12, 9, 'a', 1) + r(x + 46, y + 6 + i * 12, 12, 9, 'a', 1)));
export const RACK_ART =
  r(8, 8, 196, 414, 'n', 6) + r(28, 18, 150, 394, 'c', 2) +
  K('cloud-neocloud', r(32, 21, 142, 14, 'd', 1.5) + times(8, (i) => r(112 + i * 7, 26, 4, 4, 'g', 0.5))) +
  K('energy-power', r(32, 39, 142, 24, 'a', 2) + times(5, (i) => r(36 + i * 27.500, 43, 24, 16, 'p', 1))) +
  times(5, (i) => r(32, 68 + i * 22, 142, 19, 'a', 1.5) + r(37, 74 + i * 22, 30, 7, 'night', 1) + r(40, 76.500 + i * 22, 9, 2, 'g') + times(6, (j) => r(108 + j * 10, 74 + i * 22, 6, 7, 'b', 1))) +
  K('networking-optics', times(3, (i) => r(32, 180 + i * 19, 142, 16, 'a', 1.5) + r(37, 185 + i * 19, 40, 6, 'p', 1) + r(118, 185 + i * 19, 48, 6, 'p', 1))) +
  times(5, (i) => r(32, 240 + i * 21, 142, 18, 'a', 1.5) + r(37, 245 + i * 21, 30, 7, 'night', 1) + r(40, 247.500 + i * 21, 9, 2, 'g') + times(6, (j) => r(108 + j * 10, 245 + i * 21, 6, 7, 'b', 1))) +
  K('energy-power', r(32, 350, 142, 27, 'd', 2) + times(6, (i) => r(37 + i * 23, 355, 18, 17, i === 2 || i === 3 ? 'd' : 'g', 2))) +
  K('datacenter-infra', r(32, 382, 142, 27, 'a', 2) + times(4, (i) => ci(52 + i * 34, 395.500, 8, 'p') + ci(52 + i * 34, 395.500, 3, 'd')) + r(14, 60, 8, 346, 'a', 3) + times(10, (i) => r(22, 76 + i * 30, 10, 3, 'a', 1))) +
  r(182, 66, 16, 282, 'm', 2) + times(14, (i) => r(184, 72 + i * 20, 12, 2.400, 'g', 1)) +
  // one tray, pulled out
  pa('M174 90L212 64V276L174 109z', 'b') + r(212, 64, 180, 212, 'm', 6) + r(218, 70, 168, 200, 'c', 4) +
  K('semi-equipment-materials', r(222, 74, 160, 192, 'b', 3)) +
  times(4, (i) => K('memory-storage', r(228 + i * 9, 82, 5, 52, 'd', 1))) + times(2, (i) => K('cloud-neocloud', r(272 + i * 44, 84, 38, 46, 'd', 2) + r(278 + i * 44, 92, 26, 30, 'a', 2))) +
  gpuAt(230, 142) + gpuAt(312, 142) + gpuAt(230, 200) + gpuAt(312, 200) +
  K('datacenter-infra', pipe('M392 150h-6M392 240h-6', 'sa', 5) + pipe('M222 258H382', 'sa', 5));
