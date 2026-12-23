// Drawings of the memory topic (docs/ILLUSTRATIONS.md): the five members of the memory family, each about 110 wide and
// standing on y = 120, and the hero scene built from them. Colours are the class letters of plates.css; every part sets
// its own hue through --k, so the same drawing works in the hero, the family ladder, the dashboard and the chapter bands.
import { ci, hbmStack, pa, person, r, times } from '../plates/draw';

export type MemoryPart = 'sram' | 'hbm' | 'dram' | 'nand' | 'storage';
/** Fill hue of each part; matches the text colours of CATEGORY_META (magenta, blue, green, amber). */
export const PART_HUE: Record<MemoryPart, string> = {
  sram: 'var(--hue-ai-accelerators)',
  hbm: 'var(--hue-memory-storage)',
  dram: 'var(--hue-servers-systems)',
  nand: 'var(--hue-cloud-neocloud)',
  storage: 'var(--hue-energy-power)',
};

/** Logic chip with its on-die memory blocks. */
const chip = (x: number, y: number, s: number) =>
  times(5, (i) => pa(`M${x + s * (0.18 + i * 0.16)} ${y - 5}v${s + 10}M${x - 5} ${y + s * (0.18 + i * 0.16)}h${s + 10}`, 'sm')) +
  r(x, y, s, s, 'n', 3) + r(x + 4, y + 4, s - 8, s - 8, 'c', 1.5) +
  times(3, (i) => times(3, (j) => r(x + 7 + i * ((s - 13) / 3), y + 7 + j * ((s - 13) / 3), (s - 13) / 3 - 2, (s - 13) / 3 - 2, i === 1 && j === 1 ? 'g' : (i + j) % 2 ? 'b' : 'a', 1)));

/** Two HBM stacks beside the processor, on one interposer. */
const hbm =
  r(2, 110, 112, 10, 'n', 2) + r(6, 107, 104, 4, 'm', 1) +
  hbmStack(12, 30, 11) + hbmStack(74, 30, 11) +
  `<g style="--k: var(--hue-ai-accelerators)">${r(47, 82, 22, 26, 'n', 2)}${r(49.5, 85, 17, 20, 'a', 1)}${times(3, (i) => r(51.5, 87 + i * 6, 13, 3.6, i === 1 ? 'c' : 'b', 0.8))}</g>` +
  times(3, (i) => pa(`M42 ${88 + i * 6}h5M69 ${88 + i * 6}h5`, 'sg'));

/** One memory module: board, eight chips, gold contacts. */
const dimm = (x: number, y: number, chips: string) =>
  r(x, y, 104, 32, 'd', 2.5) + times(8, (i) => r(x + 5 + i * 12, y + 5, 10, 17, chips, 1) + r(x + 6.5 + i * 12, y + 7.5, 5, 1.4, 'p')) +
  r(x + 5, y + 26, 42, 6, 'g') + r(x + 51, y + 26, 48, 6, 'g') + times(15, (i) => r(x + 7.4 + i * 6.3, y + 26, 1.1, 6, 'd'));
const dram = dimm(12, 22, 'c') + dimm(8, 51, 'b') + dimm(4, 80, 'a') + r(0, 110, 112, 10, 'n', 2) + r(0, 101, 5, 12, 'm', 1.5) + r(107, 101, 5, 12, 'm', 1.5);

/** 3D NAND: the stepped stack of layers with its vertical channels, and the drive it goes into. */
const LAYERS = 13;
const nand =
  times(LAYERS, (i) => r(2, 104 - i * 5.6, 60 - Math.max(0, i - 2) * 2.7, 4.6, i % 2 ? 'b' : 'a', 0.8)) +
  times(4, (i) => r(6 + i * 6.4, 34, 2.4, 75, 'p', 1.2)) + r(0, 109, 64, 11, 'n', 2) + r(4, 109, 56, 2.6, 'm') +
  r(70, 46, 42, 74, 'n', 4) + r(74, 50, 34, 38, 'c', 2) + times(4, (i) => r(77 + (i % 2) * 15, 53 + Math.floor(i / 2) * 17, 13, 14, i === 2 ? 'g' : 'a', 1.5)) +
  r(74, 92, 22, 3, 'b', 1) + r(74, 98, 14, 3, 'b', 1) + r(78, 112, 26, 5, 'g', 1);

/** Hard disk with the cover off: platter, hub, actuator arm. */
const hdd =
  r(8, 12, 96, 108, 'n', 7) + r(13, 17, 86, 98, 'm', 4) +
  ci(56, 57, 38, 'd') + ci(56, 57, 36, 'c') + `<g class="spin" style="transform-origin:56px 57px">${pa('M56 57L38 27a35 35 0 0 1 18 -5zM56 57L74 87a35 35 0 0 1 -18 5z', 'p')}</g>` +
  ci(56, 57, 13, 'b') + ci(56, 57, 7, 'n') + ci(56, 57, 2.6, 'g') +
  pa('M84 106L62 70l5 -3L94 98z', 'd') + pa('M60 71l5 -5 4 6 -5 3z', 'g') + ci(88, 102, 9, 'a') + ci(88, 102, 3.4, 'n') +
  r(18, 104, 34, 6, 'a', 1.5) + ci(18.5, 22.5, 2, 'n') + ci(93.5, 22.5, 2, 'n') + ci(18.5, 97, 2, 'n');

export const PART_ART: Record<MemoryPart, string> = { sram: chip(28, 56, 58) + r(22, 114, 70, 6, 'n', 1), hbm, dram, nand, storage: hdd };

/** Hero: a cut-away with one room per market, fast memory upstairs and bulk storage below; data climbs from the disk to the processor. */
const W = 146;
const H = 100;
const room = (part: MemoryPart, x: number, floor: number, extra = '') =>
  `<g transform="translate(${x} ${floor - 120})" style="--k: ${PART_HUE[part]}"><path d="M0 120V${120 - H}H${W}V120z" style="fill:color-mix(in oklab, var(--k) calc(var(--room-tint) * 2), var(--room-base))"/><g transform="translate(9 28.800) scale(.76)">${PART_ART[part]}</g>${extra}</g>`;
export const MEMORY_HERO = {
  viewBox: '0 -106 302 226',
  svg:
    room('hbm', 4, 14, person(118, 120, { top: 'p', skin: 1, hair: 1, arm: 'up', flip: true })) +
    room('dram', 152, 14, person(120, 120, { top: 'a', skin: 2, hair: 0, arm: 'out', flip: true })) +
    room('nand', 4, 120, person(118, 120, { top: 'a', skin: 3, hair: 2, arm: 'down' })) +
    room('storage', 152, 120, person(120, 120, { top: 'p', skin: 1, hair: 0, arm: 'up', flip: true })) +
    // walls, roof and the slab between the floors
    r(0, -92, 4, 212, 'n') + r(298, -92, 4, 212, 'n') + r(150, -86, 2.5, 206, 'n') + r(-4, -92, 310, 6, 'n') + r(0, 14, 302, 6, 'n') +
    // loading data: disk → flash, DRAM → HBM
    '<path d="M196 40C184 22 122 22 108 50M190 -62C170 -84 118 -84 86 -58" class="flow"/>',
};
