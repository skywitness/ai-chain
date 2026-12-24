// Title-band pictures of the reference pages (glossary, updates, sources, about, 404), drawn with the shared
// vocabulary of docs/ILLUSTRATIONS.md. Every picture stands on y = 120; the viewBox starts above 0 because these
// scenes are taller than the segment rooms. Rendered by Vignette.astro.
import type { SegmentId } from '../../lib/collections';
import { ROOM_ART } from '../plates/room-art';
import { r, ci, pa, times, person, plant, bubble, type Look } from '../plates/draw';

export interface VignetteDrawing {
  viewBox: string;
  /** default hue of the drawing (class a/b/c/d) */
  hue: string;
  svg: string;
}

const hue = (id: string, s: string) => `<g style="--k:var(--hue-${id})">${s}</g>`;
const txt = (x: number, y: number, size: number, s: string, c = 'n') =>
  `<text x="${x}" y="${y}" font-size="${size}" font-weight="700" text-anchor="middle" class="${c}">${s}</text>`;
/** Path with its own stroke width. */
const pw = (d: string, c: string, w: number) => `<path d="${d}" class="${c}" style="stroke-width:${w}"/>`;
/** Person at 1.4 times the usual size, for the ones close to the reader. */
const big = (x: number, y: number, look: Look) => `<g transform="translate(${x} ${y}) scale(1.4)">${person(0, 0, look)}</g>`;
const at = (x: number, y: number, s: string) => `<g transform="translate(${x} ${y})">${s}</g>`;
/** Leaning ladder from the floor (x0, 120) up to (x1, top). */
const ladder = (x0: number, x1: number, top: number, w = 15) => {
  const n = Math.round((120 - top) / 12);
  const rungs = times(n - 1, (i) => {
    const t = (i + 1) / n;
    const x = x0 + (x1 - x0) * t;
    return `M${x.toFixed(1)} ${(120 - (120 - top) * t).toFixed(1)}h${w}`;
  });
  return pa(rungs, 'sm') + pa(`M${x0} 120L${x1} ${top}M${x0 + w} 120L${x1 + w} ${top}`, 'sm');
};

// ───────────── 名詞解釋: a card cabinet with one drawer per category ─────────────
/** Category → hue, in page order; the group bands on /glossary/ use the same colours. */
export const CATEGORY_HUES: Record<string, string> = {
  'ai-basics': 'foundation-models',
  llm: 'apps-agents',
  training: 'devtools-data-mlops',
  inference: 'servers-systems',
  hardware: 'ai-accelerators',
  semiconductor: 'semi-equipment-materials',
  packaging: 'foundry-packaging',
  memory: 'memory-storage',
  networking: 'networking-optics',
  datacenter: 'datacenter-infra',
  energy: 'energy-power',
  'cloud-business': 'cloud-neocloud',
  policy: 'eda-ip-design',
  security: 'datacenter-infra',
  robotics: 'physical-ai',
  other: 'servers-systems',
};
const HUES = Object.values(CATEGORY_HUES).slice(0, 15);
const drawer = (x: number, y: number, h: string) =>
  hue(h, r(x, y, 46, 47, 'b', 2) + r(x, y + 41, 46, 6, 'a', 2) + r(x + 11, y + 8, 24, 14, 'p', 1.5) + r(x + 15, y + 12, 16, 1.8, 'a') + r(x + 15, y + 16, 10, 1.8, 'm') + r(x + 15, y + 29, 16, 4, 'n', 2));
const CX = 122, CY = -58;
const slot = (i: number): [number, number] => [CX + 7 + (i % 5) * 49, CY + 9 + Math.floor(i / 5) * 53];
const OPEN = 5; // the drawer that is pulled out
const [ox, oy] = slot(OPEN);
const cabinet =
  r(CX - 5, CY - 6, 262, 9, 'd', 2) + r(CX, CY, 252, 172, 'n', 2) + r(CX + 6, 114, 14, 6, 'n') + r(CX + 232, 114, 14, 6, 'n') +
  HUES.map((h, i) => (i === OPEN ? '' : drawer(...slot(i), h))).join('') +
  // on top: a plant and the books that did not fit
  plant(CX + 210, CY - 6) + hue('foundry-packaging', r(CX + 160, CY - 12, 34, 6, 'a', 1)) + hue('cloud-neocloud', r(CX + 163, CY - 18, 30, 6, 'a', 1)) + hue('apps-agents', r(CX + 161, CY - 24, 27, 6, 'a', 1)) +
  // the open drawer: dark slot, index cards, then the front panel hanging lower and wider
  r(ox, oy, 46, 47, 'night', 2) +
  hue(HUES[OPEN]!, times(5, (i) => r(ox + 3 + (4 - i) * 0.8, oy + 3 + i * 5, 40 - (4 - i) * 1.6, 28, i % 2 ? 'c' : 'p', 1) + r(ox + 6 + i * 6.500, oy - 1 + i * 5, 10, 5, ['a', 'g', 'a', 'g', 'a'][i]!, 1)) +
    r(ox - 4, oy + 24, 54, 42, 'a', 2.5) + r(ox + 9, oy + 31, 28, 15, 'p', 1.5) + r(ox + 14, oy + 35, 18, 2, 'a') + r(ox + 14, oy + 39.5, 11, 2, 'm') + r(ox + 14, oy + 52, 18, 4.500, 'n', 2)) +
  ladder(92, 112, -58) + at(110, 14, person(0, 0, { top: 'p', skin: 2, hair: 1, arm: 'up' })) +
  // the question, and the reader who asks it
  big(34, 120, { top: 'a', skin: 1, hair: 0, arm: 'up' }) + bubble(4, 24, 66, 32, 'p') + txt(37, 46, 16, 'HBM？') +
  r(56, 104, 28, 4, 'm', 1) + r(60, 108, 3, 12, 'n') + r(77, 108, 3, 12, 'n') + hue('foundry-packaging', r(59, 99, 22, 5, 'a', 1)) + hue('datacenter-infra', r(62, 94, 18, 5, 'b', 1));

// ───────────── 最近更新: a newspaper stand ─────────────
const paper = (x: number, y: number, w: number, h: number, k: string) =>
  hue(k, r(x, y, w, h, 'p', 1) + r(x + w * 0.1, y + h * 0.1, w * 0.8, h * 0.13, 'n') + r(x + w * 0.1, y + h * 0.32, w * 0.42, h * 0.32, 'a') + times(3, (i) => r(x + w * 0.6, y + h * (0.33 + i * 0.11), w * 0.3, h * 0.05, 'm')) + times(2, (i) => r(x + w * 0.1, y + h * (0.74 + i * 0.11), w * 0.8, h * 0.05, 'm')));
const bundle = (x: number, y: number, n: number, w = 34) => times(n, (i) => r(x + ((i * 5) % 3), y - 5 - i * 5, w, 4.4, i % 2 ? 'c' : 'p', 0.8)) + r(x + w / 2, y - n * 5, 2.4, n * 5, 'a');
const KX = 122;
const kiosk =
  // antenna: the RSS feed
  pa(`M${KX + 196} -56v-14`, 'sn') + ci(KX + 196, -70, 3, 'g') + pa(`M${KX + 203} -76a9 9 0 0 1 0 12M${KX + 209} -80a15 15 0 0 1 0 20M${KX + 189} -76a9 9 0 0 0 0 12M${KX + 183} -80a15 15 0 0 0 0 20`, 'scan') +
  // hut
  r(KX, -44, 220, 164, 'n', 3) + r(KX + 8, -20, 204, 84, 'night') + r(KX + 60, -58, 100, 20, 'd', 3) + txt(KX + 110, -43.500, 12, '最新消息', 'p') +
  pa(`M${KX + 110} -20v8`, 'sm') + `<path d="M${KX + 99} 0a11 11 0 0 1 22 0z" class="g"/>` +
  // magazines on a line
  pa(`M${KX + 12} 2h70M${KX + 138} 2h70`, 'sm') +
  paper(KX + 15, 3, 19, 27, 'servers-systems') + paper(KX + 38, 3, 19, 27, 'foundry-packaging') + paper(KX + 61, 3, 19, 27, 'cloud-neocloud') + paper(KX + 141, 3, 19, 27, 'apps-agents') + paper(KX + 164, 3, 19, 27, 'ai-accelerators') + paper(KX + 187, 3, 19, 27, 'memory-storage') +
  big(KX + 110, 80, { top: 'a', skin: 2, hair: 2, arm: 'out' }) +
  // awning
  times(11, (i) => pa(`M${KX - 6 + i * 21.1} -36h21.100l${(i - 5) * 0.6} 20a10.500 8 0 0 1 -21.100 0z`, i % 2 ? 'p' : 'a')) + r(KX - 8, -40, 236, 5, 'd', 2) +
  // counter with stacks, and the rack below
  r(KX - 6, 62, 232, 7, 'p', 2) + bundle(KX + 20, 62, 4) + bundle(KX + 156, 62, 6) + bundle(KX + 58, 62, 2) +
  r(KX, 69, 220, 51, 'd') + times(6, (i) => paper(KX + 9 + i * 34.500, 74, 29, 38, ['networking-optics', 'energy-power', 'physical-ai', 'datacenter-infra', 'semi-equipment-materials', 'foundation-models'][i]!)) + r(KX + 4, 102, 212, 4, 'n', 1) + r(KX + 4, 114, 212, 6, 'n') +
  // reader behind a wide-open paper, a bundle that just arrived
  big(44, 120, { top: 'a', skin: 3, hair: 1, arm: 'down' }) +
  pa('M8 58l36 5l36 -5v36l-36 5l-36 -5z', 'p') + pa('M44 63v36', 'sm') + pa('M13 64l26 3.600v4l-26 -3.600z', 'n') + pa('M13 73l13 1.800v11l-13 -1.800z', 'a') + times(3, (i) => pw(`M29 ${76 + i * 5}l10 1.400M49 ${71 + i * 5.500}l26 -3.600`, 'sm', 1.2)) + pa('M49 88l26 -3.600v5l-26 3.600z', 'b') +
  ci(9, 78, 3.4, 'k3') + ci(79, 78, 3.4, 'k3') +
  bundle(84, 120, 5, 28) + plant(362, 120);

// ───────────── 資料來源: library shelves ─────────────
const BOOK_HUES = ['servers-systems', 'cloud-neocloud', 'apps-agents', 'foundry-packaging', 'networking-optics', 'foundation-models', 'energy-power', 'datacenter-infra', 'memory-storage', 'ai-accelerators', 'devtools-data-mlops', 'semi-equipment-materials'];
/** A run of books standing on y, from x to x + w. */
const books = (x: number, y: number, w: number, seed: number, maxH = 34) => {
  let out = '';
  let cx = x;
  for (let i = 0; cx < x + w - 5; i++) {
    const n = (seed * 7 + i * 13) % 17;
    const bw = Math.min(5 + (n % 5), x + w - cx);
    const bh = maxH - ((n * 5) % 12);
    const c = ['a', 'b', 'd', 'a', 'c'][n % 5]!;
    out += `<g style="--k:var(--hue-${BOOK_HUES[(seed * 5 + i * 7) % BOOK_HUES.length]})">${r(cx, y - bh, bw - 0.8, bh, c, 0.8)}${r(cx, y - bh + 5, bw - 0.8, 2, c === 'p' || c === 'c' ? 'a' : 'p')}</g>`;
    cx += bw;
  }
  return out;
};
const SX = 124;
const library =
  r(SX - 5, -76, 254, 8, 'd', 2) + r(SX, -70, 244, 190, 'n', 2) +
  times(4, (i) => r(SX + 6, -64 + i * 45, 113, 40, 'night') + r(SX + 125, -64 + i * 45, 113, 40, 'night') + r(SX + 4, -24 + i * 45, 236, 4.500, 'd')) +
  books(SX + 8, -24, 109, 1) + books(SX + 127, -24, 66, 2) + books(SX + 8, 21, 62, 3) + books(SX + 127, 21, 109, 4) + books(SX + 48, 66, 69, 5) + books(SX + 127, 66, 48, 6) + books(SX + 8, 111, 109, 7) + books(SX + 166, 111, 70, 8) +
  // things between the books: globe, archive boxes, a plant
  ci(SX + 214, -42, 13, 'c') + pa(`M${SX + 206} -50q8 -4 12 2t8 6q-4 8 -10 6t-10 -14z`, 'leaf') + pa(`M${SX + 214} -29v4M${SX + 207} -24.500h14`, 'sg') +
  hue('energy-power', times(2, (i) => r(SX + 74 + i * 21, -8, 19, 29, 'b', 1) + r(SX + 78 + i * 21, -2, 11, 8, 'p', 1) + ci(SX + 83.500 + i * 21, 13, 2.4, 'n'))) +
  plant(SX + 26, 66) +
  hue('servers-systems', times(2, (i) => r(SX + 180 + i * 28, 43, 26, 23, 'a', 1) + r(SX + 186 + i * 28, 48, 14, 7, 'p', 1))) +
  books(SX + 128, 111, 32, 9, 26) +
  // librarian on the ladder
  ladder(92, 116, -72) + at(112, 22, person(0, 0, { top: 'a', skin: 3, hair: 1, arm: 'up' })) + hue('foundry-packaging', r(121, -20, 6, 15, 'a', 1)) +
  // checking a figure against its source: lamp, document, magnifier
  r(2, 90, 60, 5, 'p', 1) + r(7, 95, 5, 25, 'n') + r(50, 95, 5, 25, 'n') + pa('M10 90v-30l13 -9', 'sm') + pa('M17 53l9 -9l11 13z', 'g') +
  r(20, 86.500, 32, 3.500, 'c') + r(23, 83, 27, 3.500, 'p') +
  big(74, 120, { top: 'p', skin: 1, hair: 0, arm: 'out', flip: true }) + pw('M54 88l-6 -5', 'sn', 3) + `<circle cx="43" cy="77" r="7.500" class="p" opacity="0.7"/><circle cx="43" cy="77" r="7.500" class="sa" style="stroke-width:3"/>` +
  bubble(4, 6, 46, 26, 'p') + pw('M17 19l7 7l14 -14', 'sa', 3.6);

// ───────────── 關於本站: drawing the five-storey atlas ─────────────
const BX = 110;
/** One mini room per kind of floor, 23 high, drawn from (x, y) with width w. */
const ROOMS: Array<[string, number, (x: number, y: number, w: number) => string]> = [
  ['applications', 2, (x, y, w) => r(x + w * 0.18, y + 5, 10, 18, 'd', 2) + r(x + w * 0.18 + 2, y + 8, 6, 11, 'p') + bubble(x + w * 0.42, y + 4, 22, 9, 'a')],
  ['cloud-models', 3, (x, y, w) => pa(`M${x + w / 2 - 12} ${y + 19}a5 5 0 0 1 1 -10a8 8 0 0 1 14 -2a6 6 0 0 1 9 5a4 4 0 0 1 0 7z`, 'a') + r(x + w / 2 - 6, y + 11.500, 14, 1.8, 'p') + r(x + w / 2 - 6, y + 15, 9, 1.8, 'p')],
  ['systems', 3, (x, y, w) => times(3, (i) => r(x + w * 0.18 + i * w * 0.24, y + 4, w * 0.17, 19, 'd', 1) + times(4, (j) => r(x + w * 0.18 + i * w * 0.24 + 1.4, y + 6 + j * 4.2, w * 0.17 - 2.8, 2.4, 'b')))],
  ['silicon', 5, (x, y, w) => r(x + w / 2 - 7, y + 6, 14, 14, 'd', 1) + r(x + w / 2 - 4, y + 9, 8, 8, 'a') + pw(`M${x + w / 2 - 9.500} ${y + 9}h2M${x + w / 2 - 9.500} ${y + 13}h2M${x + w / 2 - 9.500} ${y + 17}h2M${x + w / 2 + 7.500} ${y + 9}h2M${x + w / 2 + 7.500} ${y + 13}h2M${x + w / 2 + 7.500} ${y + 17}h2`, 'sa', 1.4)],
  ['foundation', 1, (x, y) => pa(`M${x + 10} ${y + 23}c3 -6 4 -12 3 -18h12c-1 6 0 12 3 18z`, 'a') + times(3, (i) => pw(`M${x + 46 + i * 22} ${y + 23}l4 -19l4 19M${x + 43 + i * 22} ${y + 9}h14`, 'sn', 1.3)) + pw(`M${x + 50} ${y + 9}q11 6 22 0t22 0t18 4`, 'wire', 1.2) + r(x + 114, y + 14, 10, 9, 'd', 1)],
];
const atlas =
  // easel and board
  pw(`M${BX + 34} 92L${BX + 20} 120M${BX + 176} 92L${BX + 190} 120`, 'sm', 4) +
  r(BX - 8, -74, 226, 172, 'n', 4) + r(BX, -66, 210, 156, 'night', 2) +
  // the building of the chain page, one hue per layer; the last room is still being drawn
  ROOMS.map(([k, rooms, room], i) => {
    const y = -56 + i * 27;
    const w = 160 / rooms;
    return `<g style="--k:var(--hue-${k})">${times(rooms, (j) => {
      const x = BX + 32 + j * w;
      return i === 0 && j === 1
        ? `<rect x="${x + 1}" y="${y + 1}" width="${w - 4}" height="22" class="scan"/>`
        : r(x, y, w - 2, 24, 'c', 1) + room(x, y + 1, w - 2);
    })}${txt(BX + 18, y + 17, 13, String(5 - i), 'b')}</g>`;
  }).join('') +
  r(BX + 28, 80, 166, 3, 'm') +
  // the one who draws the last room
  ladder(346, 322, -46) + at(331, 8, person(0, 0, { top: 'a', skin: 3, hair: 0, arm: 'up', flip: true })) + pw('M319 -26l-13 -11', 'sg', 3.6) + pw('M306 -37l-3 -2.600', 'sp', 3) +
  // the one who checks, and the table with rolled drawings
  big(80, 120, { top: 'a', skin: 1, hair: 1, arm: 'out', flip: true }) + `<g transform="rotate(6 58 84)">${r(46, 68, 24, 30, 'p', 2)}${r(53, 65, 10, 5, 'm', 1)}${pw('M50 78l2.500 2.500l4.500 -5M50 87l2.500 2.500l4.500 -5', 'sa', 1.8)}${r(60, 77, 7, 2, 'm')}${r(60, 86, 7, 2, 'm')}</g>` +
  r(2, 100, 36, 4, 'p', 1) + r(6, 104, 4, 16, 'n') + r(30, 104, 4, 16, 'n') + r(4, 94, 32, 6, 'c', 3) + r(8, 88, 27, 6, 'b', 3) + ci(35, 97, 2, 'd') + ci(34, 91, 2, 'd') + hue('apps-agents', r(10, 78, 10, 10, 'a', 1) + pw('M13 78l-2 -10M16 78l3 -12', 'sn', 1.6)) +
  plant(371, 120);

// ───────────── 找不到頁面: a robot that lost its way ─────────────
const sign = (y: number, w: number, dir: 1 | -1, k: string, label: string) => {
  const x = 318;
  const d = dir > 0 ? `M${x - 12} ${y}h${w}l10 9l-10 9h-${w}z` : `M${x + 12} ${y}h-${w}l-10 9l10 9h${w}z`;
  return hue(k, pa(d, 'a')) + txt(x + (dir > 0 ? w / 2 - 10 : 10 - w / 2), y + 13, 11, label, 'n');
};
const robot =
  pa('M-24 120c44 -20 124 -26 194 -18s120 -14 176 -4s44 14 62 22z', 'hill') +
  // the broken line: power arrives from the left and ends in a loose plug
  pa('M0 112C30 104 40 118 66 114S96 100 104 108', 'flow') + r(103, 103, 12, 10, 'n', 2) + pa('M115 106h5M115 110h5', 'sm') +
  pa('M380 113C366 118 352 112 344 114', 'sm') + r(330, 108, 14, 12, 'n', 2) + pa('M333 112v4M338 112v4', 'sg') +
  // signpost
  r(315, -46, 6, 166, 'm', 1) + ci(318, -48, 5, 'g') + sign(-36, 56, 1, 'apps-agents', '404') + sign(-12, 62, -1, 'cloud-neocloud', '?') + sign(12, 52, 1, 'physical-ai', '?') +
  // robot
  at(200, 120,
    pa('M-24 -46h17l-2 40h-17zM8 -46h17l2 40h-17z', 'm') + r(-32, -11, 27, 11, 'n', 4) + r(6, -11, 27, 11, 'n', 4) +
    pw('M-34 -92l-22 26l24 14', 'limb', 11) + pw('M36 -92l20 -22l-14 -26', 'limb', 11) +
    r(-37, -106, 74, 64, 'p', 14) + r(-23, -94, 46, 30, 'night', 5) + pa('M-16 -78h7l4 -8l6 15l5 -10l3 3h8', 'sg') + r(-23, -58, 46, 8, 'c', 3) + ci(-15, -54, 2, 'a') + ci(-7, -54, 2, 'g') + ci(1, -54, 2, 'a') +
    r(-8, -114, 16, 10, 'm') + `<g transform="rotate(-7 0 -112)">${r(-34, -166, 68, 54, 'p', 16)}${r(-25, -154, 50, 30, 'night', 10)}${ci(-11, -139, 5, 'g')}${ci(11, -139, 5, 'g')}${pa('M-6 -129q6 -4 12 0', 'sg')}${pa('M0 -166v-12', 'sm')}${ci(0, -181, 5, 'a')}${r(-39, -147, 6, 16, 'a', 3)}${r(33, -147, 6, 16, 'a', 3)}</g>` + ci(42, -142, 6, 'm')) +
  // its map, upside down
  `<g transform="rotate(-8 168 72)">${pa('M126 54l18 5l18 -5l18 5v36l-18 -5l-18 5l-18 -5z', 'p')}${pw('M144 59v36M162 54v36', 'sm', 1.2)}${pa('M131 84c8 -14 14 -2 20 -10s12 2 22 -8', 'flow')}${pw('M169 62l6 6M175 62l-6 6', 'sa', 3)}</g>` + ci(166, 80, 5.500, 'm') +
  bubble(96, -58, 40, 34, 'a') + txt(116, -34, 24, '?', 'p') +
  hue('cloud-neocloud', pa('M40 120v-52a9 9 0 0 1 18 0v52zM40 96h-10a6 6 0 0 1 -6 -6v-14a5 5 0 0 1 10 0v9h6zM58 88h8v-14a5 5 0 0 1 10 0v18a6 6 0 0 1 -6 6h-12z', 'a') + pa('M46 66v48M52 66v48', 'sp'));

export const VIGNETTES = {
  cabinet: { viewBox: '0 -90 380 212', hue: 'var(--hue-networking-optics)', svg: cabinet },
  kiosk: { viewBox: '0 -84 380 206', hue: 'var(--hue-physical-ai)', svg: kiosk },
  library: { viewBox: '0 -80 380 202', hue: 'var(--hue-servers-systems)', svg: library },
  atlas: { viewBox: '0 -80 380 202', hue: 'var(--hue-cloud-neocloud)', svg: atlas },
  robot: { viewBox: '0 -84 380 206', hue: 'var(--hue-ai-accelerators)', svg: robot },
} satisfies Record<string, VignetteDrawing>;
export type VignetteId = keyof typeof VIGNETTES;

// ───────────── the picture in each category band on /glossary/ ─────────────
const policy =
  // parliament
  pa('M34 58L104 30L174 58z', 'a') + ci(104, 47, 5, 'p') + r(34, 58, 140, 6, 'd') + r(38, 64, 132, 42, 'b') + r(94, 76, 20, 30, 'd', 1) + times(6, (i) => r(43 + i * 23, 64, 9, 42, 'p') + r(41 + i * 23, 64, 13, 3, 'c') + r(41 + i * 23, 103, 13, 3, 'c')) + r(30, 106, 148, 7, 'c') + r(22, 113, 164, 7, 'b') +
  pa('M104 30V12', 'sn') + pa('M105 12h20l-5 5l5 5h-20z', 'g') +
  // customs: a container waiting at the barrier
  hue('foundry-packaging', r(226, 78, 74, 34, 'a', 1) + times(8, (i) => r(231 + i * 8.400, 82, 3, 26, 'd'))) + r(222, 112, 82, 4, 'n') + ci(236, 117, 4, 'n') + ci(290, 117, 4, 'n') +
  r(206, 74, 7, 46, 'n', 1) + times(6, (i) => r(207 + i * 14, 70, 14, 6, i % 2 ? 'p' : 'a')) + ci(209.500, 73, 5, 'g') +
  person(195, 120, { top: 'p', skin: 2, hair: 2, arm: 'out' }) + r(249, 85, 28, 20, 'p', 1.5) + r(253, 90, 14, 2, 'm') + r(253, 95, 10, 2, 'm') + ci(270, 97, 4, 'g');
// 資訊安全: what comes from outside, a wall with one guarded gate, and the people who watch the screens. Red means harm.
const WX = 100;
const security =
  // two attempts that end at the wall, and a letter on a fishing hook
  hue('foundry-packaging',
    pw('M8 57H84M24 76H84', 'sa', 4) + times(2, (i) => pa(`M82 ${49 + i * 19}l14 8l-14 8z`, 'a')) +
    pw('M46 6v8M46 36v5a6 6 0 0 1 -12 0v-4', 'sn', 2.2) + r(28, 14, 36, 23, 'a', 2) + pw('M29 16l17 12l17 -12', 'sp', 1.8)) +
  // the wall: running bond with merlons
  r(WX, 22, 44, 98, 'n') + times(3, (i) => r(WX - 2 + i * 17, 10, 14, 13, 'd', 1)) + r(WX - 3, 20, 50, 5, 'p', 1) +
  times(9, (i) => (i % 2 ? r(WX + 1, 26 + i * 10.4, 10, 9, 'b', 1) + r(WX + 12.500, 26 + i * 10.4, 19, 9, 'a', 1) + r(WX + 33, 26 + i * 10.4, 10, 9, 'd', 1) : r(WX + 1, 26 + i * 10.4, 20, 9, 'a', 1) + r(WX + 22.500, 26 + i * 10.4, 20.500, 9, 'b', 1))) +
  // the gate: whoever shows a badge walks through
  pa(`M${WX + 6} 120V88a16 16 0 0 1 32 0v32z`, 'n') + pa(`M${WX + 10} 120V89a12 12 0 0 1 24 0v31z`, 'night') + ci(WX + 22, 66, 5, 'g') +
  person(62, 120, { top: 'g', skin: 2, hair: 1, arm: 'out' }) + r(76, 94, 8, 10, 'p', 1) + r(76, 94, 8, 3.4, 'a', 1) + pw('M88 112H158', 'flow', 2.6) +
  // the watch room: a shield, a radar and an alert on the wall screen
  r(158, 12, 104, 60, 'n', 3) + r(162, 16, 96, 52, 'night', 1.5) +
  ci(180, 42, 13.5, 'd') + ci(180, 42, 8, 'a') + pa('M180 42V28.500a13.500 13.500 0 0 1 11.700 6.750z', 'g') + ci(180, 42, 2, 'p') + ci(173, 48, 1.8, 'g') +
  pa('M214 22c6 4 11 5 16 5c1 15 -4 26 -16 34c-12 -8 -17 -19 -16 -34c5 0 10 -1 16 -5z', 'b') + pw('M206.500 42l5.500 6.500l10.500 -12.500', 'sn', 3.4) +
  times(4, (i) => r(237, 24 + i * 10, [16, 11, 16, 8][i]!, 4.500, i === 2 ? 'g' : 'b', 1)) +
  person(184, 116, { top: 'a', skin: 1, hair: 1, arm: 'type' }) + person(232, 116, { top: 'p', skin: 3, hair: 0, arm: 'type', flip: true }) +
  r(154, 98, 112, 5, 'p', 1) + r(158, 103, 104, 17, 'd', 1) + r(196, 88, 24, 10, 'n', 1) + times(3, (i) => r(166 + i * 32, 108, 24, 7, 'b', 1)) +
  // what is protected: servers behind a lock
  r(272, 34, 36, 86, 'n', 2) + times(7, (i) => r(275, 38 + i * 11, 30, 8.500, i % 2 ? 'b' : 'c', 1) + r(278, 41.500 + i * 11, 4 + ((i * 5) % 8), 1.8, 'a')) +
  pw('M284 78v-6a6 6 0 0 1 12 0v6', 'sm', 3.4) + r(279.500, 77, 21, 17, 'g', 2.5) + ci(290, 84, 2.6, 'n') + r(288.8, 84, 2.4, 6, 'n');
const room = (id: SegmentId, viewBox = `0 14 ${ROOM_ART[id].w} 108`): VignetteDrawing => ({ viewBox, hue: `var(--hue-${id})`, svg: ROOM_ART[id].svg });
export const CATEGORY_ART: Record<string, VignetteDrawing> = {
  'ai-basics': room('foundation-models'),
  llm: room('apps-agents', '16 14 290 108'),
  training: room('devtools-data-mlops'),
  inference: room('servers-systems'),
  hardware: room('ai-accelerators'),
  semiconductor: room('semi-equipment-materials'),
  packaging: room('foundry-packaging'),
  memory: room('memory-storage'),
  networking: room('networking-optics'),
  datacenter: room('datacenter-infra'),
  energy: room('energy-power', '342 14 336 108'),
  'cloud-business': room('cloud-neocloud'),
  policy: { viewBox: '10 6 306 116', hue: 'var(--hue-eda-ip-design)', svg: policy },
  security: { viewBox: '4 0 306 120', hue: 'var(--hue-datacenter-infra)', svg: security },
  robotics: room('physical-ai', '200 14 276 108'),
};
