// Drawings of the AI 工具 pages (docs/ILLUSTRATIONS.md): one scene per kind of tool, the workshop of the hub and nine
// small icons for what a tool can reach. Scenes stand on y = 120; class letters are those of plates.css.
import type { ToolKind, ToolReach } from '../../lib/tools-data';
import { ci, pa, person, plant, r, rack, times } from '../plates/draw';

const G = (x: number, y: number, s: number, inner: string) => `<g transform="translate(${x} ${y}) scale(${s})">${inner}</g>`;
const K = (hue: string, inner: string) => `<g style="--k: var(--hue-${hue})">${inner}</g>`;
const P = (d: string, c: string, w: number) => `<path d="${d}" class="${c}" style="stroke-width:${w}"/>`;
const tick = (x: number, y: number, s = 1, c = 'sp') => P(`M${x} ${y}l${3.5 * s} ${4 * s}l${7 * s} ${-9 * s}`, c, 2.6 * s);
const lines = (x: number, y: number, ws: number[], c = 'b', gap = 8, h = 3.4) => ws.map((w, i) => r(x, y + i * gap, w, h, c, 1.5)).join('');

/** The helper: a small robot, about 52 units tall at s = 1; (x, y) is the point between its feet. */
const bot = (x: number, y: number, { s = 1, top = 'a', arm = 'down', flip = false, legs = true }: { s?: number; top?: string; arm?: 'down' | 'up' | 'out' | 'hold'; flip?: boolean; legs?: boolean } = {}) => {
  const arms = { down: 'M-10 -24l-4 7v5M10 -24l4 7v5', up: 'M-10 -24l-4 7v5M10 -24l7 -6l1.500 -8', out: 'M-10 -24l-4 7v5M10 -23l8 3l6 -3', hold: 'M-9 -20l5 6h6M9 -20l4 6h-6' }[arm];
  return `<g transform="translate(${x} ${y}) scale(${flip ? -s : s} ${s})">${
    legs ? r(-6.5, -10, 4.5, 8, 'm') + r(2, -10, 4.5, 8, 'm') + r(-9, -4, 8, 4, 'n', 2) + r(1, -4, 8, 4, 'n', 2) : ''
  }${r(-9.5, -28, 19, 19, top, 4.5)}${r(-5.5, -24, 11, 7, 'p', 1.5)}${ci(-2.4, -20.5, 1.3, 'g')}${r(0, -21.5, 3.6, 2, 'm', 1)}${r(-2, -31, 4, 4, 'm')}${r(-11, -47, 22, 17.5, 'p', 6)}${r(-8, -43, 16, 9.5, 'night', 4.5)}${ci(-3.3, -38.2, 1.7, 'g')}${ci(3.3, -38.2, 1.7, 'g')}${pa('M0 -47v-4', 'sn')}${ci(0, -52, 2.1, 'g')}${pa(arms, 'sm')}</g>`;
};
const botHead = (x: number, y: number, s = 1) => G(x, y, s, r(-8, -13, 16, 13, 'p', 4.5) + r(-6, -10, 12, 7, 'night', 3) + ci(-2.6, -6.5, 1.3, 'g') + ci(2.6, -6.5, 1.3, 'g'));

/* things the tools work with; (x, y) is the top left corner */
const envelope = (x: number, y: number, s = 1) => G(x, y, s, r(0, 0, 46, 31, 'p', 3) + pa('M2 1h42l-21 17z', 'b') + ci(44, 1, 5.5, 'a'));
const calendar = (x: number, y: number, s = 1) =>
  G(x, y, s, r(0, 0, 40, 38, 'p', 4) + pa('M0 4a4 4 0 0 1 4 -4h32a4 4 0 0 1 4 4v7h-40z', 'a') + r(9, -4, 3.5, 8, 'n', 1.5) + r(27, -4, 3.5, 8, 'n', 1.5) + times(8, (i) => r(5 + (i % 4) * 8, 16 + Math.floor(i / 4) * 10, 6, 7, i === 5 ? 'g' : 'c', 1)));
const paper = (x: number, y: number, s = 1) => G(x, y, s, r(0, 0, 32, 40, 'p', 3) + r(5, 6, 14, 4, 'a', 1) + lines(5, 15, [22, 17, 21], 'c', 7));
const code = (x: number, y: number, w: number, h: number) => r(x, y, w, h, 'n', 4) + r(x + 3, y + 8, w - 6, h - 11, 'night', 2) + ci(x + 6, y + 4.2, 1.6, 'g') + ci(x + 11, y + 4.2, 1.6, 'a');
const picture = (x: number, y: number, w: number, h: number) =>
  r(x, y, w, h, 'c', 2) + ci(x + w * 0.76, y + h * 0.28, h * 0.12, 'g') + pa(`M${x} ${y + h}V${y + h * 0.72}L${x + w * 0.3} ${y + h * 0.36}L${x + w * 0.56} ${y + h * 0.76}L${x + w * 0.72} ${y + h * 0.56}L${x + w} ${y + h * 0.84}V${y + h}z`, 'a');
const padlock = (x: number, y: number, s = 1) => G(x, y, s, P('M-5.500 1v-6a5.500 5.500 0 0 1 11 0v6', 'sm', 3.2) + r(-9.5, 0, 19, 15, 'g', 2.5) + ci(0, 6, 2.5, 'n') + r(-1.1, 6, 2.2, 5.5, 'n'));
const shield = (x: number, y: number, s = 1) => G(x, y, s, pa('M0 -18L15 -12v11c0 10 -7 16 -15 20c-8 -4 -15 -10 -15 -20v-11z', 'leaf') + tick(-5.5, 0, 1.05));
const desk = (x: number, w: number, y = 84) => r(x, y, w, 7, 'd', 2) + r(x + 10, y + 7, 7, 113 - y, 'd') + r(x + w - 17, y + 7, 7, 113 - y, 'd');

/* ───────────── one scene per kind, 320 × 192 ───────────── */
const personal =
  G(52, 120, 2.05, person(0, 0, { top: 'a', skin: 1, hair: 1, arm: 'out' })) +
  r(62, -62, 74, 52, 'p', 8) + pa('M74 -11v11l12 -11z', 'p') + times(3, (i) => r(71, -53 + i * 13, 8, 8, i < 2 ? 'a' : 'c', 2) + r(84, -51 + i * 13, [42, 32, 38][i]!, 4, 'b', 2)) +
  pa('M182 -8C186 16 204 14 216 22M232 -14V6M284 -8C280 16 262 14 250 22', 'flow') +
  envelope(156, -50, 1.05) + calendar(213, -62, 1.05) + paper(270, -56, 1.05) +
  bot(233, 104, { s: 1.75, legs: false, arm: 'hold' }) + desk(158, 154) + r(172, 78, 34, 6, 'p', 1) + r(175, 72, 34, 6, 'c', 1) + r(171, 66, 34, 6, 'p', 1) + r(272, 62, 14, 22, 'n', 2.5) + r(274, 65, 10, 15, 'a', 1);
const codeRow = (y: number, x: number, parts: Array<[number, string]>) => {
  let at = x;
  return parts.map(([w, c]) => { const out = r(at, y, w, 5, c, 2); at += w + 5; return out; }).join('');
};
const coding =
  r(98, -64, 206, 134, 'n', 7) + r(104, -58, 194, 122, 'night', 3) +
  codeRow(-48, 114, [[26, 'b'], [44, 'p'], [16, 'g']]) + codeRow(-36, 126, [[38, 'a'], [22, 'p']]) + codeRow(-24, 126, [[18, 'b'], [54, 'p'], [24, 'a']]) +
  r(104, -15, 194, 14, 'leaf', 0, 'opacity=".34"') + codeRow(-10.5, 138, [[30, 'g'], [46, 'p']]) + codeRow(4, 126, [[24, 'a'], [32, 'p'], [18, 'b']]) + codeRow(16, 114, [[14, 'b']]) +
  r(104, 30, 194, 34, 'n', 0, 'opacity=".6"') + P('M114 40l7 6.500l-7 6.500', 'sg', 3) + r(127, 43.5, 62, 6, 'p', 2) + r(194, 41, 7, 11, 'g') +
  ci(286, -46, 15, 'leaf') + tick(279, -46, 1.25) +
  r(190, 70, 22, 12, 'm') + r(168, 80, 66, 5, 'm', 2) + desk(88, 224, 85) + r(226, 79, 52, 6, 'p', 2) +
  bot(50, 120, { s: 1.95, arm: 'up' });
const selfHosted =
  r(262, -40, 17, 40, 'd') + pa('M96 22L206 -62L316 22z', 'd') + r(114, 20, 184, 100, 'c') + r(114, 20, 184, 7, 'b') + shield(206, -10, 0.95) +
  r(128, 38, 36, 28, 'p', 2) + r(145, 38, 2.4, 28, 'd') + r(128, 51, 36, 2.4, 'd') +
  rack(232, 120, 52, 78, 6) + bot(190, 120, { s: 1.5, arm: 'out' }) +
  G(46, 120, 2.05, person(0, 0, { top: 'a', skin: 3, hair: 0, arm: 'up' })) + r(66, 24, 14, 24, 'n', 3) + r(68, 27, 10, 17, 'a', 1) +
  r(30, -40, 60, 36, 'p', 8) + pa('M58 -5v11l11 -11z', 'p') + lines(39, -30, [40, 28], 'b', 10, 5) + pa('M82 34C98 30 100 58 116 58', 'flow');
const node = (x: number, y: number, inner: string, c = 'p') => r(x, y, 50, 36, c, 5) + ci(x, y + 18, 3.6, 'g') + ci(x + 50, y + 18, 3.6, 'g') + inner;
const workflow =
  r(96, 76, 8, 44, 'm') + r(274, 76, 8, 44, 'm') + r(84, 116, 32, 4, 'n', 2) + r(262, 116, 32, 4, 'n', 2) +
  r(66, -66, 248, 144, 'n', 7) + r(72, -60, 236, 132, 'night', 3) +
  pa('M136 -6C150 -6 146 -28 162 -28M136 -6C150 -6 146 36 162 36M212 -28C230 -28 224 -6 242 -6M212 36C230 36 224 -6 242 -6', 'flow') +
  node(86, -24, envelope(94, -17, 0.72)) + node(162, -46, botHead(187, -14, 1.75), 'a') + node(162, 18, pa('M175 28v15a12 4 0 0 0 24 0v-15z', 'a') + '<ellipse cx="187" cy="28" rx="12" ry="4" class="b"/>') + node(242, -24, ci(267, -6, 11, 'leaf') + tick(262, -6, 0.9)) +
  G(38, 120, 2.05, person(0, 0, { top: 'a', skin: 2, hair: 1, arm: 'up' })) + plant(306, 120);
const fan = (x: number, y: number, rad: number) => ci(x, y, rad, 'd') + ci(x, y, rad - 3, 'c') + `<g class="spin" style="transform-origin:${x}px ${y}px">${times(4, (i) => `<path d="M${x} ${y}c${rad * 0.3} ${-rad * 0.25} ${rad * 0.35} ${-rad * 0.6} 0 ${-rad * 0.78}c${-rad * 0.3} ${rad * 0.3} ${-rad * 0.2} ${rad * 0.6} 0 ${rad * 0.78}z" class="a" transform="rotate(${i * 90} ${x} ${y})"/>`)}</g>` + ci(x, y, 3, 'g');
const local =
  r(96, -56, 142, 102, 'n', 6) + r(102, -50, 130, 90, 'p', 2) + picture(108, -44, 74, 78) + r(188, -44, 38, 20, 'c', 5) + lines(194, -38, [26, 17], 'a', 7, 3.4) + r(188, -18, 38, 26, 'a', 5) + lines(194, -11, [26, 20], 'p', 8, 3.4) + r(188, 14, 38, 20, 'c', 5) + ci(200, 24, 2.4, 'a') + ci(207, 24, 2.4, 'a') + ci(214, 24, 2.4, 'a') +
  r(156, 46, 22, 26, 'm') + r(136, 70, 62, 6, 'm', 2) + desk(84, 156, 76) + r(108, 70, 24, 6, 'p', 2) +
  r(248, 14, 64, 106, 'n', 6) + fan(280, 44, 20) + fan(280, 88, 20) + r(256, 112, 48, 3, 'g', 1) + padlock(280, -12, 1.15) +
  G(44, 120, 2.05, person(0, 0, { top: 'a', skin: 1, hair: 2, arm: 'out' }));

export const KIND_ART: Record<ToolKind, string> = { personal, coding, 'self-hosted': selfHosted, workflow, local };
export const KIND_BOX = '0 -70 320 192';

/* ───────────── the workshop: a wall of tools, a person and the helper ───────────── */
const peg = times(3, (j) => times(11, (i) => ci(170 + i * 29, -58 + j * 48, 1.8, 'b')));
const plug = (x: number, y: number) => P(`M${x} ${y - 24}V${y - 6}`, 'sn', 3) + r(x - 11, y - 8, 22, 22, 'a', 5) + r(x - 7, y + 14, 4, 11, 'm', 1) + r(x + 3, y + 14, 4, 11, 'm', 1);
const manual = (x: number, y: number) => r(x, y, 30, 42, 'd', 3) + r(x + 3, y + 3, 26, 36, 'a', 2) + r(x + 8, y + 9, 16, 5, 'p', 1) + r(x + 8, y + 18, 11, 4, 'p', 1) + r(x + 20, y + 36, 5, 12, 'g');
export const HUB_BOX = '0 -84 480 206';
export const HUB_ART =
  r(152, -78, 324, 146, 'c', 7) + peg +
  K('apps-agents', envelope(170, -62, 1.12) + calendar(178, 8, 1.1)) +
  K('devtools-data-mlops', code(238, -64, 76, 56) + P('M246 -46l7 6l-7 6', 'sg', 3) + r(259, -43, 34, 5, 'p', 2) + r(259, -33, 22, 5, 'a', 2)) +
  K('servers-systems', plug(252, 20)) +
  K('foundation-models', manual(288, 6)) +
  K('ai-accelerators', r(332, -64, 62, 50, 'p', 3) + picture(337, -59, 52, 40)) +
  K('networking-optics', pa('M362 16h20M390 26v14h-20', 'flow') + r(340, 6, 24, 20, 'a', 4) + r(380, 6, 24, 20, 'b', 4) + r(346, 34, 24, 20, 'p', 4)) +
  shield(434, -36, 1.35) + padlock(434, 20, 1.5) +
  r(142, 74, 338, 9, 'd', 2) + r(152, 83, 324, 37, 'b', 2) + times(4, (i) => r(158 + i * 79, 88, 72, 27, 'p', 3) + r(184 + i * 79, 98, 20, 4.5, 'a', 2)) +
  G(38, 120, 2.05, person(0, 0, { top: 'a', skin: 1, hair: 1, arm: 'out' })) + bot(112, 120, { s: 1.9, arm: 'up', top: 'a' });

/* ───────────── what a tool can reach, 40 × 40 ───────────── */
export const REACH_ART: Record<ToolReach, { hue: string; svg: string }> = {
  'mail-calendar': { hue: 'apps-agents', svg: G(1, 9, 0.68, r(0, 0, 46, 31, 'd', 3) + r(2, 2, 42, 27, 'p', 2) + pa('M2 2h42l-21 17z', 'b')) + G(21, 17, 0.45, r(-2, -2, 44, 42, 'd', 5) + r(0, 0, 40, 38, 'p', 4) + r(0, 0, 40, 12, 'a', 3) + times(6, (i) => r(6 + (i % 3) * 10, 17 + Math.floor(i / 3) * 10, 7, 7, i === 4 ? 'g' : 'b', 1))) },
  files: { hue: 'energy-power', svg: pa('M3 9a3 3 0 0 1 3 -3h9l4 5h15a3 3 0 0 1 3 3v4h-34z', 'd') + r(8, 9, 22, 14, 'p', 1) + r(3, 16, 34, 19, 'a', 3) + r(8, 28, 12, 3, 'p', 1) },
  browser: { hue: 'servers-systems', svg: r(2, 5, 36, 30, 'd', 4) + r(4, 13, 32, 20, 'p', 2) + ci(7.5, 9, 1.5, 'g') + r(12, 7.5, 22, 3.4, 'b', 1.7) + r(7, 16, 12, 9, 'a', 1) + r(22, 16, 11, 3, 'c', 1) + r(22, 21, 8, 3, 'c', 1) + r(7, 28, 25, 2.6, 'c', 1) },
  computer: { hue: 'datacenter-infra', svg: r(2, 4, 36, 25, 'n', 3) + r(4.5, 6.5, 31, 20, 'c', 1) + r(17, 29, 6, 5, 'm') + r(11, 33, 18, 3, 'm', 1) + pa('M17 9v14l3.800 -3.200l2.600 5l2.800 -1.500l-2.600 -4.800l5 -.8z', 'a') },
  code: { hue: 'devtools-data-mlops', svg: r(3, 4, 34, 32, 'd', 4) + r(5.5, 6.5, 29, 27, 'p', 2) + P('M14.500 14l-5 6l5 6M25.500 14l5 6l-5 6', 'sa', 3) + P('M21.800 12.500l-3.600 15', 'sn', 2.4) },
  terminal: { hue: 'ai-accelerators', svg: r(2, 5, 36, 30, 'd', 4) + r(4.5, 11.5, 31, 21, 'night', 2) + ci(6.5, 8.3, 1.3, 'g') + ci(10.5, 8.3, 1.3, 'a') + P('M9 17l5 4.500l-5 4.500', 'sg', 2.6) + r(17, 24.5, 11, 3, 'p', 1) },
  messages: { hue: 'cloud-neocloud', svg: r(2, 5, 27, 18, 'd', 5) + pa('M7 22v7l8 -7z', 'd') + r(12, 14, 26, 17, 'a', 5) + pa('M33 30v6l-8 -6z', 'a') + ci(19.5, 22.5, 1.9, 'p') + ci(25, 22.5, 1.9, 'p') + ci(30.5, 22.5, 1.9, 'p') },
  payments: { hue: 'physical-ai', svg: r(2, 8, 36, 24, 'a', 4) + r(2, 13, 36, 5.5, 'n') + r(6, 23, 11, 5, 'g', 1) + r(26, 24, 8, 3, 'p', 1) },
  memory: { hue: 'eda-ip-design', svg: r(7, 3, 27, 34, 'd', 3) + r(11, 5, 21, 30, 'p', 2) + r(15, 10, 13, 3, 'b', 1) + r(15, 16, 13, 3, 'c', 1) + r(15, 22, 9, 3, 'c', 1) + pa('M25 5h5v15l-2.500 -2.500l-2.500 2.500z', 'a') + times(4, (i) => r(4, 8 + i * 7, 6, 2.6, 'm', 1)) },
};
