// Drawings of the home page, in the vocabulary of docs/ILLUSTRATIONS.md (class letters, floor line y = 120).
// Each entry is { w, h?, svg }; <HomeArt id="…" hue="…" /> renders it.
import { bubble, ci, hbmStack, pa, person, plant, pylon, r, rack, solar, steam, times, tower, turbine, wafer } from '../plates/draw';

export interface Drawing {
  w: number;
  /** viewBox height; default 120.5 (floor line at 120) */
  h?: number;
  svg: string;
}
const at = (x: number, y: number, s: number, body: string) =>
  `<g transform="translate(${x} ${y}) scale(${s})">${body}</g>`;
const hue = (id: string, body: string) => `<g style="--k: var(--hue-${id})">${body}</g>`;

// ───────────── shared props ─────────────
/** Shelf row of books between x and x + w, standing on y. */
const books = (x: number, y: number, w: number, seed = 0) => {
  const cls = ['a', 'b', 'd', 'g', 'c', 'a', 'd', 'b'];
  let out = '';
  let cx = x;
  for (let i = seed; cx < x + w - 5; i++) {
    const bw = 4 + ((i * 3) % 4);
    const bh = 14 + ((i * 5) % 6);
    if (cx + bw > x + w) break;
    out += r(cx, y - bh, bw, bh, cls[i % cls.length]!, 0.6);
    cx += bw + (i % 5 === 4 ? 5 : 0.8);
  }
  return out;
};
const bookcase = (x: number, y: number, w: number, rows: number) =>
  r(x, y - rows * 24 - 4, w, rows * 24 + 4, 'n', 2) +
  times(rows, (i) => r(x + 3, y - rows * 24 + i * 24 - 1, w - 6, 21, 'p') + books(x + 5, y - rows * 24 + i * 24 + 20, w - 10, i * 3));
const lamp = (x: number, y: number, h: number) =>
  ci(x, y - h + 10, 26, 'halo') + r(x - 1, y - h, 2, h, 'n') + r(x - 8, y - 3, 16, 3, 'n', 1) + pa(`M${x - 7} ${y - h - 4}h14l5 14h-24z`, 'g');
const star = (x: number, y: number, s: number, c = 'g') => pa(`M${x} ${y - s}l${s * 0.27} ${s * 0.73}l${s * 0.73} ${s * 0.27}l-${s * 0.73} ${s * 0.27}l-${s * 0.27} ${s * 0.73}l-${s * 0.27} -${s * 0.73}l-${s * 0.73} -${s * 0.27}l${s * 0.73} -${s * 0.27}z`, c);
/** Person in an armchair, reading; (x, y) is the foot of the chair's middle. */
const reader = (x: number, y: number) =>
  `<g transform="translate(${x} ${y})">${r(-20, -46, 14, 40, 'd', 5)}${r(-20, -22, 40, 16, 'a', 4)}${r(12, -30, 9, 24, 'd', 4)}${r(-16, -6, 4, 6, 'n')}${r(13, -6, 4, 6, 'n')}
${pa('M-5 -26h17a3 3 0 0 1 3 3v23h-5.500v-17h-15z', 'n')}${pa('M-8 -42a4 4 0 0 1 4 -4h3a4 4 0 0 1 4 4v18h-11z', 'p')}<circle cx="-1.500" cy="-52" r="5" class="k1"/>${pa('M-7.300 -51a6 6 0 0 1 11.500 -3.500c-3 -.6 -6 .4 -7 3.500l-1.500 3.500z', 'n')}
${pa('M0 -39l7 5l5 -3', 'sk1')}${pa('M8 -44l7 2.500l7 -2.500v9l-7 2.500l-7 -2.500z', 'g')}${pa('M15 -41.500v9', 'sn')}</g>`;

// ───────────── the three levels (320 wide) ─────────────
const level1 =
  bookcase(14, 120, 66, 3) + plant(96, 120) + lamp(118, 120, 70) + reader(158, 120) +
  // a friendly chat window on the wall, and someone asking it a question
  r(200, 14, 104, 65, 'n', 5) + r(204, 18, 96, 57, 'night', 3) + bubble(210, 24, 42, 16, 'p') + r(215, 29, 30, 2.4, 'b') + r(215, 34, 20, 2.4, 'b') +
  bubble(232, 48, 62, 18, 'a', -1) + ci(247, 57, 2.8, 'p') + ci(258, 57, 2.8, 'p') + ci(269, 57, 2.8, 'p') + star(284, 57, 6) + person(222, 120, { top: 'g', skin: 2, arm: 'up' }) + person(288, 120, { top: 'a', skin: 1, hair: 1, arm: 'out', flip: true });

/** Slab in cabinet projection: front width w, depth d, thickness t. */
const slab = (x: number, y: number, w: number, d: number, t: number, top: string, side: string) =>
  pa(`M${x} ${y}l${d} -${d * 0.62}h${w}l-${d} ${d * 0.62}z`, top) + pa(`M${x} ${y}h${w}v${t}h-${w}z`, side) + pa(`M${x + w} ${y}l${d} -${d * 0.62}v${t}l-${d} ${d * 0.62}z`, 'd');
const onSlab = (x: number, y: number, u: number, v: number, w: number, d: number, cls: string) => pa(`M${x + u + v} ${y - v * 0.62}h${w}l${d} -${d * 0.62}h-${w}z`, cls);
const level2 =
  // an accelerator package taken apart: heat spreader, dies, interposer, substrate
  times(2, (i) => pa(`M${94 + i * 116} 104V30`, 'flow')) + times(2, (i) => pa(`M${118 + i * 116} 89V16`, 'flow')) +
  hue('foundation-models', slab(88, 104, 128, 28, 7, 'b', 'a')) + times(10, (i) => ci(95 + i * 12.6, 113.5, 2.4, 'm')) + r(80, 117, 164, 3, 'n', 1) +
  slab(94, 80, 116, 24, 4, 'c', 'b') + times(7, (i) => onSlab(94, 80, 6 + i * 15.6, 3, 9, 18, 'p')) +
  slab(129, 54, 46, 22, 8, 'a', 'd') + times(4, (i) => onSlab(129, 54, 4 + i * 10.4, 3, 7.4, 7, 'c') + onSlab(129, 54, 4 + i * 10.4, 12, 7.4, 7, i % 2 ? 'g' : 'c')) +
  hue('memory-storage', times(2, (i) => slab(95 + i * 97, 54, 18, 22, 11, 'b', 'a') + pa(`M${95 + i * 97} 57.5h18M${95 + i * 97} 61h18`, 'sp'))) +
  slab(94, 26, 116, 24, 5, 'p', 'm') + onSlab(94, 26, 12, 5, 84, 14, 'c') +
  at(-10, 0, 1, person(66, 120, { top: 'a', skin: 1, hair: 2, arm: 'out' }) + pa('M82 98l-8 9', 'sm') + ci(88, 92, 10, 'n') + ci(88, 92, 7.6, 'p') + r(84, 88, 3.4, 3.4, 'a') + r(88.6, 88, 3.4, 3.4, 'b') + r(84, 92.6, 3.4, 3.4, 'b') + r(88.6, 92.6, 3.4, 3.4, 'g')) +
  r(8, 40, 38, 50, 'n', 3) + r(11, 43, 32, 44, 'night', 1.5) + times(5, (i) => r(15, 48 + i * 8, 14 + ((i * 7) % 11), 2.4, ['a', 'p', 'g', 'b', 'p'][i]!, 1)) + r(25, 90, 4, 30, 'm') + r(14, 117, 26, 3, 'n') +
  person(262, 120, { top: 'g', skin: 3, hair: 1, arm: 'up', flip: true }) + r(282, 92, 26, 28, 'b', 2) + r(282, 92, 26, 5, 'd', 2) + r(286, 84, 18, 8, 'a', 1) + plant(312, 92);

const level3 =
  // scaling curves on the board, a wafer under inspection
  r(14, 10, 168, 70, 'n', 4) + r(18, 14, 160, 62, 'night', 2) + pa('M30 22v44h136', 'sm') + times(5, (i) => pa(`M${52 + i * 24} 66v3`, 'sm')) +
  pa('M36 26C52 47 84 56 160 59', 'sa') + pa('M36 22C58 37 96 43 160 45', 'sp') + pa('M36 36C48 56 76 62 160 63.5', 'sg') + times(4, (i) => ci(58 + i * 28, [42.5, 51.5, 55.5, 57.8][i]!, 2.6, 'a') + ci(58 + i * 28, [33.2, 39.8, 43, 44.4][i]!, 2.6, 'p')) +
  r(122, 20, 44, 3, 'b', 1) + r(122, 27, 30, 3, 'b', 1) + r(36, 80, 5, 40, 'm') + r(155, 80, 5, 40, 'm') + pa('M128 54L108 86', 'sm') +
  person(98, 120, { top: 'a', skin: 2, hair: 0, arm: 'up' }) + person(70, 120, { top: 'p', skin: 1, hair: 1, arm: 'down' }) +
  r(196, 96, 112, 5, 'p', 1) + r(202, 101, 5, 19, 'n') + r(297, 101, 5, 19, 'n') + r(214, 101, 34, 19, 'd', 1) + r(218, 105, 26, 3, 'b') + r(218, 112, 26, 3, 'b') +
  wafer(230, 68, 25) + pa('M222 96l3 -7h10l3 7z', 'd') +
  pa('M258 96v-6h32v6zM282 90v-30h7v30z', 'n') + r(256, 77, 28, 4, 'm', 1) + r(263, 74, 12, 3, 'g', 1) + `<g transform="rotate(32 276 58)">${r(270, 32, 12, 32, 'a', 2)}${r(272, 64, 8, 9, 'n', 1)}${r(268, 27, 16, 7, 'd', 2)}</g>` + ci(286, 60, 6, 'd') +
  person(308, 120, { top: 'g', skin: 3, hair: 2, arm: 'type', flip: true });

// ───────────── directory rooms (160 wide) ─────────────
const dirLearn = bookcase(12, 120, 58, 3) + lamp(86, 120, 66) + reader(122, 120);
const FLOORS: Array<[string, number]> = [['applications', 2], ['cloud-models', 3], ['systems', 3], ['silicon', 5], ['foundation', 1]];
const miniBuilding = (x: number, y: number, w: number, fh: number) =>
  r(x, y - fh * 5 - 4, w, fh * 5 + 4, 'n', 1.5) +
  FLOORS.map(([l, n], i) => {
    const y0 = y - fh * 5 - 1 + i * fh;
    const iw = (w - 16) / n;
    return hue(l, times(n, (j) => r(x + 3 + j * iw, y0, iw - 2, fh - 3, 'c') + r(x + 3 + j * iw + iw * 0.2, y0 + fh * 0.36, iw * 0.24, fh * 0.64 - 3, 'a') + r(x + 3 + j * iw + iw * 0.52, y0 + fh * 0.22, iw * 0.2, fh * 0.78 - 3, 'b')));
  }).join('') +
  pa(`M${x + w - 7} ${y - 3}V${y - fh * 5}`, 'flow');
const dirChain = miniBuilding(34, 120, 92, 18.5) + person(16, 120, { top: 'a', skin: 1, arm: 'up' }) + plant(142, 120);
const office = (x: number, w: number, h: number, body: string, cols: number, rows: number, lit: number) =>
  r(x, 120 - h, w, h, body, 1.5) + times(rows, (i) => times(cols, (j) => r(x + 5 + j * ((w - 10) / cols), 120 - h + 6 + i * 11, (w - 10) / cols - 2.5, 7, (i * 3 + j * 5 + lit) % 4 ? 'c' : 'g', 0.5)));
const dirCompanies =
  office(16, 36, 66, 'b', 3, 4, 0) + office(56, 42, 92, 'd', 3, 6, 1) + office(102, 40, 52, 'a', 3, 3, 2) + r(71, 106, 12, 14, 'n') + r(29, 108, 10, 12, 'n') + r(117, 106, 10, 14, 'n') +
  pa('M77 28V18h12l-3 3.500l3 3.500h-12', 'g') + person(150, 120, { top: 'a', skin: 2, arm: 'down', flip: true });
const NODES: Array<[number, number]> = [[44, 74], [58, 46], [60, 96], [82, 30], [82, 66], [86, 102], [108, 44], [112, 80], [126, 62]];
const LINKS = [[0, 1], [0, 2], [0, 4], [1, 3], [1, 4], [2, 4], [2, 5], [3, 4], [3, 6], [4, 5], [4, 6], [4, 7], [5, 7], [6, 7], [6, 8], [7, 8]];
const dirModels =
  ci(84, 66, 50, 'halo') + pa('M52 120l10 -9h46l10 9z', 'd') + LINKS.map(([p, q], i) => pa(`M${NODES[p!]!.join(' ')}L${NODES[q!]!.join(' ')}`, i % 4 ? 'sa' : 'flow')).join('') +
  NODES.map(([x, y], i) => ci(x, y, i === 4 ? 9 : 5 + (i % 3), i === 4 ? 'g' : i % 3 ? 'a' : 'p')).join('') + person(20, 120, { top: 'a', skin: 3, hair: 1, arm: 'up' }) + person(146, 120, { top: 'p', skin: 1, arm: 'out', flip: true });
const scope = (x: number, y: number, s = 1) =>
  at(x, y, s, pa('M0 -34L-13 0M0 -34L13 0M0 -34V0', 'sn') + `<g transform="rotate(-28 0 -36)">${r(-22, -42, 44, 11, 'a', 2)}${r(20, -44, 12, 15, 'd', 2)}${r(-30, -40, 9, 7, 'n', 1.5)}${r(-4, -42, 4, 11, 'p')}</g>` + ci(0, -35, 3.4, 'n'));
const dirTrends = r(20, 104, 96, 16, 'd', 1.5) + r(26, 108, 84, 4, 'b') + scope(74, 104, 1.25) + person(36, 104, { top: 'a', skin: 2, arm: 'out' }) + star(140, 34, 11) + star(120, 58, 5, 'a') + star(146, 74, 5, 'p') + pa('M104 62Q122 40 136 38', 'scan');
const dirGlossary =
  pa('M80 104C64 92 38 92 18 98V38c20 -6 46 -6 62 6c16 -12 42 -12 62 -6v60c-20 -6 -46 -6 -62 6z', 'n') + pa('M77 98C62 88 40 88 22 93V41c18 -5 40 -5 55 5z', 'p') + pa('M83 98c15 -10 37 -10 55 -5V41c-18 -5 -40 -5 -55 5z', 'p') +
  r(29, 50, 24, 8, 'a', 1.5) + times(3, (i) => pa(`M29 ${66 + i * 7}q20 -3 41 5`, 'sa')) + times(4, (i) => pa(`M90 ${57 + i * 8}q20 -8 41 -5`, i === 1 ? 'sg' : 'sa')) + r(66, 102, 28, 18, 'd', 1) + r(50, 116, 60, 4, 'n', 1) +
  pa('M112 34h13v34l-6.500 -6l-6.500 6z', 'g');

// ───────────── news stand (320 wide) ─────────────
const paper = (x: number, y: number, w: number, h: number) => r(x, y, w, h, 'p', 1) + r(x + 2.5, y + 3, w - 5, 3, 'd') + r(x + 2.5, y + 8, (w - 7) / 2, h - 11, 'b') + times(3, (i) => r(x + w / 2 + 1, y + 8 + i * 3.6, w / 2 - 4, 1.6, 'c'));
// 320 × 190: the drawing stands on y = 188 (moved down 68), so the billboard and the mast have room above it
const newsstand = at(0, 68, 1,
  // billboard on the roof
  r(44, 4, 4, 22, 'n') + r(138, 4, 4, 22, 'n') + r(30, -60, 126, 66, 'n', 3) + r(34, -56, 118, 58, 'night', 1.5) + r(40, -50, 38, 5, 'g', 1) + times(3, (i) => r(40, -40 + i * 8, 34 - ((i * 9) % 14), 3, 'b', 1)) + r(40, -13, 22, 9, 'a', 1.5) +
  pa('M86 -10V-50M86 -10h60', 'sm') + times(5, (i) => r(92 + i * 11, -14 - [8, 13, 11, 22, 31][i]!, 7, [8, 13, 11, 22, 31][i]!, i === 4 ? 'g' : 'a', 0.6)) +
  r(24, 46, 142, 74, 'n', 2) + r(30, 52, 130, 40, 'night') + times(4, (i) => (i === 2 ? '' : paper(36 + i * 30, 57, 24, 28))) + person(108, 104, { top: 'g', skin: 3, hair: 1, arm: 'type' }) + r(24, 90, 142, 8, 'm', 1) + r(24, 98, 142, 22, 'a') + times(5, (i) => paper(32 + i * 27, 101, 20, 17)) +
  times(9, (i) => pa(`M${18 + i * 17.2} 28h17.2v16a8.6 7 0 0 1 -17.2 0z`, i % 2 ? 'p' : 'a')) + r(16, 24, 159, 6, 'd', 1) +
  person(192, 120, { top: 'g', skin: 2, hair: 2, arm: 'out' }) + paper(202, 88, 22, 22) + person(246, 120, { top: 'a', skin: 1, hair: 1, arm: 'type', flip: true }) + r(229, 98, 9, 13, 'n', 1.5) + r(230.5, 100, 6, 9, 'b') +
  // radio mast
  pa('M274 120L287 -8h4L304 120M277.500 86L299 104M281 52L296 70M284 22L293.500 38M300.500 86L279 104M297 52L282 70M294 22L284.500 38M277 86h24M280.500 52h17', 'sn') + r(287, -22, 4, 16, 'n') + ci(289, -26, 4.5, 'g') +
  pa('M276 -35a16 16 0 0 0 0 18M302 -35a16 16 0 0 1 0 18M267 -42a28 28 0 0 0 0 32M311 -42a28 28 0 0 1 0 32', 'scan'));

// ───────────── building site: stands on the capex chart (520 wide, floor y = 150) ─────────────
const crane =
  r(300, 40, 9, 108, 'g') + times(7, (i) => pa(`M300 ${54 + i * 15}l9 -12M300 ${42 + i * 15}l9 12`, 'sn')) + r(288, 142, 33, 8, 'n', 1) + pa('M170 30h226v7h-226z', 'g') + times(15, (i) => pa(`M${174 + i * 15} 37l7 -7l7 7`, 'sn')) + pa('M304 8L190 30M304 8L388 30M300 40l4 -32l5 32', 'sn') +
  r(376, 37, 20, 13, 'n', 1) + r(309, 42, 16, 17, 'p', 2) + r(313, 45, 9, 8, 'night', 1) + pa('M204 37v18M204 55l-14 9M204 55l14 9', 'sn');
const site =
  // steel frame with the first racks already in
  times(5, (i) => r(24 + i * 38, 86, 5, 64, 'n')) + r(20, 82, 166, 6, 'n') + r(24, 116, 157, 4, 'n') + times(2, (i) => rack(32 + i * 38, 116, 27, 27, 3)) + times(4, (i) => rack(32 + i * 38, 150, 27, 29, 3, { face: i % 2 ? 'b' : 'c' })) + r(20, 146, 166, 4, 'd') +
  person(120, 116, { top: 'g', skin: 2, hair: 2, arm: 'up' }) + person(160, 116, { top: 'a', skin: 1, hair: 2, arm: 'out', flip: true }) +
  crane + rack(188, 104, 32, 42, 5) +
  person(252, 150, { top: 'g', skin: 3, hair: 2, arm: 'up', flip: true }) +
  // truck bringing more of them
  r(342, 96, 100, 40, 'p', 2) + r(342, 96, 100, 7, 'a', 2) + times(3, (i) => rack(350 + i * 30, 134, 25, 28, 3)) + pa('M446 106h22l14 16v16h-36z', 'a') + pa('M451 111h15l9 11h-24z', 'night') + r(338, 134, 146, 5, 'n', 1) + times(3, (i) => ci([362, 384, 464][i]!, 140, 9.6, 'n') + ci([362, 384, 464][i]!, 140, 4, 'm')) + r(480, 128, 5, 5, 'g', 1) +
  // a stack of coins as tall as the driver
  times(5, (i) => `<ellipse cx="505" cy="${146 - i * 7}" rx="12" ry="4" class="n"/><ellipse cx="505" cy="${143.5 - i * 7}" rx="12" ry="4" class="g"/>`);

// ───────────── lookout over the next years (360 × 330, floor y = 328) ─────────────
const chipStep = (x: number, w: number, h: number, n: number) =>
  r(x, 328 - h, w, h, 'n', 2) + r(x, 328 - h, w, 5, 'm', 2) +
  times(Math.floor((h - 12) / 26), (i) => {
    const y = 328 - h + 11 + i * 26;
    return r(x + 6, y, w - 12, 20, 'c', 1.5) + times(n, (j) => r(x + 9 + j * ((w - 18) / n), y + 3, (w - 18) / n - 3, 14, (i + j) % 3 ? 'a' : 'd', 1)) + r(x + 10, y + 9, (w - 18) / n - 5, 2, 'g');
  });
const lookout =
  ci(292, 58, 36, 'halo') + ci(292, 58, 21, 'g') + pa('M0 328v-54c60 -30 110 -20 170 -10s120 -30 190 -8v72z', 'hill') +
  chipStep(14, 62, 66, 2) + chipStep(80, 66, 118, 2) + chipStep(150, 72, 170, 3) + chipStep(226, 84, 222, 3) +
  person(40, 262, { top: 'p', skin: 1, hair: 1, arm: 'up' }) + person(112, 210, { top: 'g', skin: 2, arm: 'out' }) + person(172, 158, { top: 'a', skin: 3, hair: 2, arm: 'up' }) + r(182, 126, 2, 24, 'n') + pa('M184 126h18l-4 6l4 6h-18z', 'a') +
  person(238, 106, { top: 'p', skin: 1, hair: 0, arm: 'out' }) + scope(274, 106, 1.05) + plant(334, 328) + star(206, 40, 9, 'p') + star(132, 84, 6, 'a') + star(338, 18, 6, 'a') + star(62, 190, 5, 'p') + pa('M26 214C60 110 130 52 262 50', 'scan');

// ───────────── power landscape for the key-number band (1600 × 408, floor y = 406) ─────────────
const g = (x: number, s: number, body: string) => `<g transform="translate(${x} ${298 - 120 * s}) scale(${s})">${body}</g>`;
const dcRacks = (x: number, y: number, n: number, h: number, seed: number) =>
  times(n, (i) => rack(x + i * 31, y, 26, h, 6, { face: (i + seed) % 3 ? 'b' : 'c' }));
const dcFloor = (y: number, body: string, h = 100) =>
  r(1080, y, 404, h, 'c') + r(1080, y, 404, 5, 'm') + pa(`M1086 ${y + 14}h392`, 'cold') + pa(`M1086 ${y + 21}h392`, 'hot') + times(6, (i) => pa(`M${1110 + i * 62} ${y + 21}v13`, i % 2 ? 'cold' : 'hot')) + body;
const screen = (x: number, y: number) => r(x, y - 40, 50, 30, 'n', 2) + r(x + 3, y - 37, 44, 24, 'night', 1) + pa(`M${x + 7} ${y - 18}l8 -8l8 4l10 -11l8 5`, 'sg') + r(x + 22, y - 10, 5, 10, 'm');
// drawn on a 300-high strip, then moved down 108 so that the data centre can be three floors tall
const landscape = `<g transform="translate(0 108)">${
  pa('M0 298v-62c150 -40 250 -14 380 -4s260 -52 420 -26s230 22 360 6s280 -20 440 4v82z', 'hill') +
  g(-40, 1.5, steam(62, 40) + steam(128, 50) + tower(62) + tower(124, 0.8) + r(166, 88, 40, 32, 'b', 2) + pa('M166 88a20 20 0 0 1 40 0z', 'p') + r(166, 94, 40, 4, 'a') + r(210, 98, 36, 22, 'c', 1) + times(4, (i) => r(214 + i * 7.6, 103, 4.4, 5, 'g'))) +
  g(-40, 1.5, pylon(292, 74) + pylon(396, 80) + pylon(506, 80) + pylon(620, 84) + pa('M246 100Q268 82 278 66M306 66Q346 84 382 62M410 62Q458 84 492 62M520 62Q568 86 604 60M634 60Q664 82 698 82M306 50Q346 68 382 45M410 45Q458 70 492 45M520 45Q568 70 606 42M634 42Q676 66 708 82M718 82Q730 92 742 70', 'wire')) +
  g(-40, 1.5, solar(326) + solar(352) + turbine(436, 74, 0) + turbine(466, 58, 2.5) + turbine(560, 80, 4)) +
  // substation
  g(-40, 1.5, r(690, 96, 34, 24, 'm', 2) + times(3, (i) => r(695 + i * 10, 84, 5, 12, 'p', 2) + ci(697.5 + i * 10, 83, 2.6, 'g')) + pa('M704 101l-5 8h6l-3 7l9 -10h-6l4 -5z', 'g')) + at(0, 178, 1, person(958, 120, { top: 'a', skin: 2, arm: 'out' })) +
  // the data centre, cut open
  hue('datacenter-infra',
    r(1072, -48, 420, 346, 'n', 3) +
    dcFloor(-38, hue('networking-optics', dcRacks(1156, 62, 10, 66, 2)) + screen(1090, 62) + person(1146, 62, { top: 'a', skin: 2, arm: 'type', flip: true })) +
    dcFloor(70, dcRacks(1094, 170, 9, 66, 0) + person(1388, 170, { top: 'p', skin: 1, hair: 1, arm: 'out', flip: true }) + screen(1402, 170)) +
    dcFloor(178, hue('servers-systems', dcRacks(1094, 290, 6, 76, 1)) + hue('ai-accelerators', dcRacks(1298, 290, 6, 76, 0)), 112) +
    // chillers on the roof
    times(4, (i) => r(1090 + i * 58, -74, 48, 26, 'p', 2) + ci(1114 + i * 58, -61, 10, 'c') + `<g class="spin fast" style="transform-origin:${1114 + i * 58}px -61px">${times(4, (j) => `<path d="M${1114 + i * 58} -61c3 -2 4 -6 2 -9c-3 1 -4 5 -2 9z" class="a" transform="rotate(${j * 90} ${1114 + i * 58} -61)"/>`)}</g>`) + r(1330, -64, 70, 16, 'm', 1) + r(1420, -82, 4, 34, 'n') + ci(1422, -84, 4, 'g')) +
  at(1390, 178, 1, plant(122, 120) + person(146, 120, { top: 'a', skin: 3, arm: 'up' })) + g(1546, 1.5, solar(6))
}</g>`;

// ───────────── the memory shelf (160 wide each) ─────────────
const memHbm =
  r(14, 110, 132, 10, 'n', 2) + r(18, 106, 124, 5, 'm') + at(0, -3, 1, hbmStack(22, 34, 10)) + at(0, -3, 1, hbmStack(104, 34, 10)) + hue('ai-accelerators', r(62, 66, 36, 40, 'a', 1.5) + times(3, (i) => times(2, (j) => r(66 + j * 15, 70 + i * 11.500, 12, 8.500, (i + j) % 2 ? 'b' : 'd', 1)))) + pa('M56 96h6M98 96h6', 'sg');
const dimm = (x: number, y: number) =>
  r(x, y, 128, 40, 'd', 2) + times(8, (i) => r(x + 6 + i * 15, y + 7, 11, 20, i === 3 ? 'n' : 'a', 1) + r(x + 8 + i * 15, y + 10, 7, 2, i === 3 ? 'g' : 'c')) + times(28, (i) => (i === 14 ? '' : r(x + 5 + i * 4.300, y + 32, 3, 8, 'g')));
const memDram = at(14, 0, 1, dimm(8, 30)) + at(0, 0, 1, dimm(8, 76)) + r(4, 114, 152, 6, 'n', 1.5);
const memNand =
  r(18, 62, 124, 34, 'd', 2) + times(3, (i) => r(24 + i * 33, 68, 27, 22, 'n', 1.5) + r(28 + i * 33, 73, 14, 2.500, 'b') + r(28 + i * 33, 78, 9, 2.500, 'a')) + times(6, (i) => r(136, 65 + i * 5, 8, 3, 'g')) + ci(18, 79, 4, 'p') + r(10, 96, 140, 5, 'm', 1) + r(18, 101, 6, 19, 'n') + r(136, 101, 6, 19, 'n') +
  times(9, (i) => r(48, 52 - i * 4.4, 64, 3.4, i % 3 === 0 ? 'b' : 'a', 0.6)) + times(4, (i) => pa(`M${58 + i * 14.500} 56V18`, 'flow')) + r(44, 56, 72, 5, 'n', 1);
const memHdd =
  r(16, 28, 128, 92, 'n', 5) + r(21, 33, 118, 82, 'm', 3) + ci(72, 74, 37, 'p') + ci(72, 74, 33, 'c') + ci(72, 74, 25, 'b') + ci(72, 74, 17, 'c') + ci(72, 74, 9, 'n') + ci(72, 74, 3.500, 'm') +
  pa('M124 102L88 66', 'arm') + ci(124, 102, 9, 'n') + ci(124, 102, 3.500, 'g') + r(82, 60, 10, 7, 'n', 1) + ci(27, 39, 2, 'n') + ci(133, 39, 2, 'n') + ci(27, 109, 2, 'n');

// ───────────── AI 工具 and 資安: the robot of the learning covers at work, and the gate it has to pass ─────────────
const line = (d: string, c: string, w: number) => `<path d="${d}" class="${c}" style="stroke-width:${w}"/>`;
/** Whatever means harm is drawn in this hue (same as learn-art.ts). */
const BAD = 'foundry-packaging';
/** Robot helper, 53 units tall at s = 1; (x, y) is the point between the feet. */
const bot = (x: number, y: number, s = 1, arms = 'M-10 -24l-4 7v5M10 -23l8 3l6 -3', legs = true) =>
  at(x, y, s,
    (legs ? r(-6.5, -10, 4.5, 8, 'm') + r(2, -10, 4.5, 8, 'm') + r(-9, -4, 8, 4, 'n', 2) + r(1, -4, 8, 4, 'n', 2) : '') +
    r(-9.5, -28, 19, 19, 'a', 4.5) + r(-5.5, -24, 11, 7, 'p', 1.5) + ci(-2.4, -20.5, 1.3, 'g') + r(0, -21.5, 3.6, 2, 'm', 1) + r(-2, -31, 4, 4, 'm') +
    r(-13, -42, 3, 8, 'a', 1.5) + r(10, -42, 3, 8, 'a', 1.5) + r(-11, -47, 22, 17.5, 'p', 6) + r(-8, -43, 16, 9.5, 'night', 4.5) + ci(-3.3, -38.2, 1.7, 'g') + ci(3.3, -38.2, 1.7, 'g') + pa('M0 -47v-4', 'sn') + ci(0, -52, 2.1, 'g') + pa(arms, 'sm'));
const mail = (x: number, y: number, s: number, bad = false) =>
  at(x, y, s, r(0, 0, 30, 21, 'p', 2) + line('M2 2l13 10l13 -10', 'sn', 1.8) + (bad ? hue(BAD, r(5, 14, 20, 4, 'a', 1)) : ''));
const padlock = (x: number, y: number, s = 1, c = 'a') => at(x, y, s, line('M-5.500 1v-6a5.500 5.500 0 0 1 11 0v6', 'sm', 3) + r(-9, 0, 18, 14, c, 2.5) + ci(0, 5.5, 2.3, 'p') + r(-1, 5.5, 2, 5, 'p'));
const shield = (x: number, y: number, s: number) =>
  at(x, y, s, pa('M0 -24l19 7v14c0 14 -8 22 -19 27c-11 -5 -19 -13 -19 -27v-14z', 'd') + pa('M0 -18l14 5v10c0 11 -6 17 -14 21c-8 -4 -14 -10 -14 -21v-10z', 'a') + line('M-6 -1l4.500 5l8 -10', 'sp', 3.4));
/** Browser, calendar and list: what the helper works in. */
const browser = (x: number, y: number, w: number, h: number) =>
  r(x, y, w, h, 'n', 3) + r(x + 3, y + 9, w - 6, h - 12, 'p', 1) + ci(x + 6, y + 4.6, 1.5, 'g') + ci(x + 11, y + 4.6, 1.5, 'a') + r(x + 7, y + 14, w * 0.36, h * 0.42, 'b', 1) + times(3, (i) => r(x + w * 0.36 + 11, y + 15 + i * 6, [w * 0.4, w * 0.3, w * 0.36][i]!, 3, i ? 'c' : 'd', 1)) + r(x + 7, y + 17 + h * 0.42, w - 16, 3, 'c', 1);
const calendar = (x: number, y: number) =>
  r(x, y, 44, 42, 'p', 3) + r(x, y, 44, 11, 'd', 3) + times(3, (i) => times(4, (j) => r(x + 5 + j * 9, y + 15 + i * 8.5, 6.5, 6, i === 1 && j === 2 ? 'g' : (i + j) % 3 ? 'c' : 'b', 1)));

const dirTools =
  // pegboard, workbench, helper
  r(62, 12, 86, 50, 'n', 3) + r(65, 15, 80, 44, 'b', 1.5) + times(3, (i) => times(8, (j) => ci(71 + j * 10, 21 + i * 15, 0.9, 'd'))) +
  line('M78 24v22', 'sm', 4) + pa('M71 19a8 8 0 0 1 14 0l-4 7h-6z', 'm') + r(96, 20, 6, 14, 'd', 2) + line('M99 34v14', 'sm', 2.6) + line('M119 41l7 9', 'sn', 3.4) + ci(115, 34, 8.5, 'n') + ci(115, 34, 5.8, 'p') + r(131, 22, 9, 22, 'g', 1.5) + r(131, 27, 9, 2, 'n') +
  r(56, 86, 100, 5, 'n', 1) + r(62, 91, 5, 29, 'n') + r(145, 91, 5, 29, 'n') + r(80, 98, 54, 22, 'd', 2) + r(84, 102, 46, 6, 'b', 1) + r(84, 111, 46, 6, 'b', 1) +
  r(92, 64, 40, 21, 'n', 2) + r(95, 67, 34, 15, 'night', 1) + r(98, 70, 16, 2.4, 'p', 1) + r(98, 75, 22, 2.4, 'a', 1) + r(86, 84, 52, 2.6, 'm', 1) + mail(62, 70, 0.72) + bot(32, 120, 1.62);
const dirSecurity =
  // a letter with a red line in it stops at the gate
  shield(80, 40, 1.35) + r(56, 74, 48, 46, 'n', 2) + r(61, 79, 38, 41, 'c', 1) + padlock(80, 92, 1.1, 'a') + r(48, 68, 64, 7, 'd', 1.5) +
  bot(24, 120, 1.3, 'M-10 -24l-4 7v5M9 -22l7 1l5 -4') + mail(42, 74, 0.62, true) +
  person(130, 120, { top: 'a', skin: 2, arm: 'up', flip: true }) + ci(117, 84, 8, 'n') + ci(117, 84, 6.2, 'g') + r(114.2, 81, 2, 6, 'n') + r(117.8, 81, 2, 6, 'n') + plant(150, 120);

/** 320 × 140: the helper at its desk, with the four things it can reach. */
const helperAtWork = at(0, 20, 1,
  browser(12, -10, 74, 52) + calendar(98, -14) + r(228, -12, 78, 54, 'n', 3) + r(231, -9, 72, 48, 'night', 1.5) + line('M238 -1l6 5l-6 5', 'sg', 2) + times(4, (i) => r(249, 2 + i * 9, [38, 26, 44, 20][i]!, 3, ['p', 'b', 'a', 'g'][i]!, 1)) +
  bot(172, 92, 2.05, 'M-10 -23l-9 7l-8 -1M10 -23l9 7l8 -1', false) +
  r(84, 84, 176, 7, 'n', 1.5) + r(92, 91, 6, 29, 'n') + r(246, 91, 6, 29, 'n') + r(148, 91, 48, 29, 'd', 2) + r(153, 96, 38, 7, 'b', 1) + r(153, 107, 38, 7, 'b', 1) +
  mail(98, 62, 1.05) + r(212, 78, 34, 6, 'p', 1) + r(210, 72, 34, 6, 'c', 1) + r(214, 66, 32, 6, 'p', 1) + line('M222 58l4 4l8 -9', 'sa', 3) +
  at(44, 120, 1.55, person(0, 0, { top: 'g', skin: 1, hair: 1, arm: 'out' })) + bubble(20, 44, 50, 16, 'p') + r(26, 50, 28, 3, 'a', 1) +
  plant(290, 120));
/** 320 × 140: outside content on the left, the approval gate, what stays locked on the right. */
const helperAtGate = at(0, 20, 1,
  mail(10, -8, 1.25) + mail(30, 26, 1.25, true) + line('M22 74C30 92 44 92 58 88', 'scan', 2.4) +
  bot(92, 120, 1.9, 'M-10 -23l-8 5l-6 -4M10 -23l8 4l7 -3') + mail(44, 66, 0.95, true) +
  // gate
  r(150, -8, 10, 128, 'n', 1) + r(140, -18, 60, 12, 'n', 2) + shield(170, 12, 0.92) + r(154, 74, 60, 7, 'p', 2) + times(4, (i) => hue(BAD, pa(`M${160 + i * 14} 74h7l-4 7h-7z`, 'a'))) + r(146, 68, 18, 52, 'd', 2) + ci(155, 77.5, 3.4, 'g') +
  at(192, 120, 1.55, person(0, 0, { top: 'a', skin: 2, arm: 'up' })) + ci(212, 62, 12, 'n') + ci(212, 62, 9.4, 'g') + r(208, 57, 3, 10, 'n') + r(213, 57, 3, 10, 'n') +
  // cabinet: files open, accounts and cards locked
  r(236, -10, 74, 130, 'd', 4) + times(3, (i) => r(241, -5 + i * 41, 64, 37, 'night', 2)) +
  times(8, (i) => r(245 + i * 7, 32 - 26 + ((i * 5) % 9), 5.6, 26 - ((i * 5) % 9), ['a', 'p', 'b', 'g', 'a', 'c', 'p', 'b'][i]!, 0.8)) +
  times(2, (k) => times(7, (i) => r(246 + i * 9, 36 + k * 41, 2.4, 37, 'm')) + padlock(273, 48 + k * 41, 1.15, 'a')));

export const HOME_ART = {
  'level-1': { w: 320, svg: level1 },
  'level-2': { w: 320, svg: level2 },
  'level-3': { w: 320, svg: level3 },
  learn: { w: 160, svg: dirLearn },
  chain: { w: 160, svg: dirChain },
  companies: { w: 160, svg: dirCompanies },
  models: { w: 160, svg: dirModels },
  trends: { w: 160, svg: dirTrends },
  glossary: { w: 160, svg: dirGlossary },
  tools: { w: 160, svg: dirTools },
  security: { w: 160, svg: dirSecurity },
  helper: { w: 320, h: 140.5, svg: helperAtWork },
  gate: { w: 320, h: 140.5, svg: helperAtGate },
  newsstand: { w: 320, h: 188.5, svg: newsstand },
  site: { w: 520, h: 150.5, svg: site },
  lookout: { w: 360, h: 328.5, svg: lookout },
  landscape: { w: 1600, h: 406.5, svg: landscape },
  hbm: { w: 160, svg: memHbm },
  dram: { w: 160, svg: memDram },
  nand: { w: 160, svg: memNand },
  storage: { w: 160, svg: memHdd },
} satisfies Record<string, Drawing>;
export type HomeArtId = keyof typeof HOME_ART;
