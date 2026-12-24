// Data and drawings for the agent-harness plate (art/agent-harness.astro). Two rooms of the same story:
//   anatomy  a cut-away house: the model is a green capsule in the middle, the yellow house around it is the harness
//   skills   a library: one manual is taken off the shelf, opened, and only the attachment in use is unfolded
// Colour code: green = model, yellow = harness, pink = what the model gets to see, blue = what acts for it, teal = guard.
// Running example (illustrative): "整理會議紀錄，寄給全組".
import { ci, pa, person, plant, r, times } from './draw';

const at = (x: number, y: number, k: number, s: string) => `<g transform="translate(${x} ${y})${k === 1 ? '' : ` scale(${k})`}">${s}</g>`;
const show = (steps: string, s: string) => `<g data-show="${steps}">${s}</g>`;
const hue = (h: string, s: string) => `<g style="--k:var(--hue-${h})">${s}</g>`;
const turn = (deg: number, x: number, y: number, s: string) => `<g transform="rotate(${deg} ${x} ${y})">${s}</g>`;
const oval = (x: number, y: number, rx: number, ry: number, c: string) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" class="${c}"/>`;
const lines = (x: number, y: number, ws: number[], gap: number, h: number, cs: string[]) => ws.map((w, i) => r(x, y + i * gap, w, h, cs[i % cs.length]!, 1)).join('');

/* ═════════ the model: a removable capsule, 240 × 220. The same drawing sits in every harness. ═════════ */
const eyes = (dx: number, dy = 0) => oval(83 + dx, 68 + dy, 7, 10, 'g') + oval(119 + dx, 68 + dy, 7, 10, 'g') + pa(`M${90 + dx} ${84 + dy}q11 8 22 0`, 'ah-smile');
const sheet = (c: string) => r(0, 0, 44, 54, c, 3) + lines(7, 9, [30, 24, 30, 18], 10, 4, ['n']);
const robot =
  r(88, 98, 26, 22, 'm') + r(50, 114, 102, 78, 'p', 22) + r(76, 128, 50, 26, 'a', 6) + r(84, 135, 34, 4, 'n', 1) + r(84, 143, 22, 4, 'n', 1) +
  r(34, 52, 14, 34, 'a', 6) + r(154, 52, 14, 34, 'a', 6) + pa('M101 30V16', 'ah-mast') + ci(101, 13, 8, 'g') +
  r(44, 28, 114, 78, 'p', 26) + r(54, 40, 94, 54, 'night', 18) + eyes(-5, 3) +
  // reads with one hand, writes with the other
  pa('M60 140C36 150 22 146 14 128', 'ah-arm') + at(-22, 74, 1, turn(-8, 22, 27, sheet('p'))) + ci(10, 126, 11, 'a') +
  pa('M142 140C166 152 182 150 190 138', 'ah-arm') + turn(20, 194, 134, r(190, 88, 9, 60, 'g', 1) + r(190, 82, 9, 8, 'a', 1) + pa('M190 148h9l-4.500 11z', 'n')) + ci(193, 135, 11, 'a');
export const capsule =
  r(0, 8, 240, 212, 'd', 20) + r(5, 13, 230, 202, 'a', 16) + r(18, 48, 204, 156, 'c', 9) +
  r(-6, 102, 26, 48, 'night', 5) + r(220, 102, 26, 48, 'night', 5) + at(43, 47, 0.76, robot) +
  r(18, 176, 204, 28, 'b') + r(18, 170, 204, 7, 'd') + pa('M164 170l6 -5h34l6 5z', 'p');

/* ═════════ parts of the harness, 100 × 76, standing on y = 76 ═════════ */
const mini = (x: number, y: number, k = 1) =>
  at(x, y, k, pa('M0 -46v-7', 'ah-mast ah-mast--s') + ci(0, -54, 3, 'g') + r(-12, -22, 24, 22, 'a', 6) + r(-4, -27, 8, 6, 'm') + r(-16, -47, 32, 22, 'p', 8) + r(-12, -43, 24, 14, 'night', 5) + ci(-5, -36, 2.2, 'g') + ci(5, -36, 2.2, 'g'));
const mail = r(0, 0, 60, 40, 'p', 4) + pa('M3 3l27 21l27 -21', 'ah-fold') + pa('M3 37l19 -17M57 37l-19 -17', 'ah-fold');

const rules =
  r(20, 10, 52, 66, 'd', 5) + r(25, 18, 42, 53, 'p', 2) + r(35, 4, 22, 12, 'm', 3) +
  times(4, (i) => pa(`M29 ${27 + i * 12}l3 3.500l5 -6.500`, 'ah-tick') + r(41, 26 + i * 12, [21, 16, 21, 13][i]!, 4, 'n', 1)) + turn(16, 84, 50, r(80, 28, 9, 36, 'g', 1) + pa('M80 64h9l-4.500 10z', 'n') + r(80, 23, 9, 7, 'a', 1));
const memory =
  times(6, (i) => r(19 + i * 10.500, 6 + (i % 3) * 4, 9, 24, ['p', 'g', 'b', 'p', 'c', 'p'][i]!, 1)) + r(12, 40, 76, 36, 'd', 4) + r(17, 48, 66, 23, 'b', 2) + r(41, 57, 18, 5, 'n', 2) + r(8, 22, 84, 22, 'a', 4) + r(41, 30, 18, 5, 'n', 2);
const BOOKS: Array<[number, number, string]> = [[12, 48, 'a'], [14, 56, 'b'], [10, 44, 'p'], [14, 52, 'd'], [12, 58, 'a'], [11, 46, 'b']];
const skills = (() => {
  let x = 10, out = r(4, 69, 92, 7, 'd', 1);
  for (const [i, [w, h, c]] of BOOKS.entries()) { const y = 69 - h - (i === 2 ? 12 : 0); out += r(x, y, w - 1, h, i === 2 ? 'g' : c, 1) + r(x + 2.500, y + 8, w - 6, 3, i === 2 ? 'n' : 'p') + r(x + 2.500, y + 13, w - 6, 3, i === 2 ? 'n' : 'p'); x += w; }
  return out;
})();
const tools =
  r(6, 8, 62, 44, 'n', 4) + r(9, 17, 56, 32, 'night', 1) + ci(12, 12.500, 1.800, 'g') + ci(18, 12.500, 1.800, 'a') + pa('M14 23l5 4l-5 4', 'ah-code') + lines(23, 25, [22, 30, 16], 8, 4, ['p', 'b', 'g']) +
  pa('M42 44h16l5 5h30v27h-51z', 'd') + pa('M38 53h60l-4 23h-52z', 'a') + ci(22, 56, 14, 'n') + ci(22, 56, 10, 'c') + pa('M32 66l9 10', 'ah-grip');
const mcp =
  r(6, 50, 88, 26, 'd', 5) + times(3, (i) => r(14 + i * 26, 50, 20, 7, 'night') + ci(24 + i * 26, 67, 2.600, 'g')) +
  pa('M24 26C24 6 8 8 4 2', 'ah-cord') + pa('M50 26C50 10 54 6 54 0', 'ah-cord') + pa('M76 12C76 2 88 6 95 0', 'ah-cord') +
  [[24, 26], [50, 26], [76, 12]].map(([x, y]) => r(x! - 6, y! + 18, 3.500, 10, 'm') + r(x! + 2.500, y! + 18, 3.500, 10, 'm') + r(x! - 10, y!, 20, 20, 'g', 4)).join('');
const subagent = mini(22, 62, 0.94) + mini(78, 62, 0.94) + mini(50, 66, 1.14) + r(2, 62, 96, 6, 'd', 2) + r(8, 68, 84, 8, 'b') + r(14, 56, 16, 6, 'p', 1) + r(70, 56, 16, 6, 'p', 1);
const hook =
  r(2, 58, 96, 14, 'n', 7) + times(5, (i) => ci(12 + i * 19, 65, 4, 'm')) + r(8, 32, 22, 26, 'p', 2) + lines(12, 38, [14, 10, 14], 6, 3, ['n']) + r(74, 32, 22, 26, 'p', 2) + lines(78, 38, [14, 10], 6, 3, ['n']) + ci(94, 32, 9, 'leaf') + pa('M89.500 32l3.500 4l5.500 -7', 'ah-tick ah-tick--w') +
  pa('M34 58V20a8 8 0 0 1 8 -8h20a8 8 0 0 1 8 8v38h-9V22h-18v36z', 'a') + pa('M43 30h18M43 40h18M43 50h18', 'scan') + r(47, 3, 10, 9, 'g', 3);
const clock = ci(38, 38, 36, 'n') + ci(38, 38, 30, 'p') + times(4, (i) => turn(i * 90, 38, 38, r(36.500, 11, 3, 7, 'n'))) + pa('M38 38V20M38 38l13 8', 'ah-hand') + ci(38, 38, 4, 'g');
/** Sandbox and gate are the two big stations of the lower floor, 150 × 100. */
const sandbox =
  r(14, 4, 122, 82, 'ah-glass', 6) + r(44, 14, 66, 46, 'n', 4) + r(48, 22, 58, 34, 'night', 1) + ci(50, 18, 1.800, 'g') + ci(56, 18, 1.800, 'p') +
  show('0 1 2 4 5 6 7', pa('M54 29l5 4l-5 4', 'ah-code') + lines(64, 30, [28, 34, 20], 8, 4, ['p', 'a', 'g'])) +
  pa('M16 74C34 58 46 68 66 66S104 60 134 70V86H16z', 'g') + r(8, 80, 134, 20, 'd', 3) + r(8, 88, 134, 2.500, 'b') + times(4, (i) => r(34 + i * 27, 80, 2, 20, 'b')) +
  at(30, 60, 1, pa('M-9 0h18l-3 17h-12z', 'a') + pa('M-9 0a9 9 0 0 1 18 0', 'ah-rim')) +
  show('3', pa('M77 14l7 15l15 -8l-3 16l16 4l-14 9l8 14l-16 -3l-6 15l-9 -13l-14 7l3 -16l-16 -5l15 -7l-8 -14l16 3z', 'ah-red') + r(75, 33, 6, 14, 'p', 2) + ci(78, 53, 3.300, 'p'));
const shield = pa('M30 0l28 10v22c0 20 -12 32 -28 40c-16 -8 -28 -20 -28 -40v-22z', 'p') + pa('M30 7l22 8v17c0 15 -9 25 -22 32c-13 -7 -22 -17 -22 -32v-17z', 'a');
const arm = r(-74, -6, 74, 12, 'p', 3) + times(4, (i) => pa(`M${-69 + i * 18} -6h9l-6 12h-9z`, 'ah-red'));
const gate =
  r(0, 92, 150, 8, 'd', 2) + at(2, 22, 0.920, shield) + show('0 1 2 4 5 6 7', pa('M18 53l9 10l17 -21', 'ah-ok')) + show('3', pa('M22 42v22M37 42v22', 'ah-ok')) +
  show('0 1 2 4 5 6 7', at(130, 60, 1, turn(38, 0, 0, arm))) + show('3', at(62, 44, 0.950, mail) + at(130, 74, 1, arm)) +
  r(121, 34, 18, 60, 'n', 3) + r(115, 4, 30, 32, 'n', 8) + show('0 1 2 4 5 6 7', ci(130, 20, 10, 'ah-green')) + show('3', ci(130, 20, 10, 'g pulse'));

/* ═════════ the world outside, 100 × 76 ═════════ */
const files = r(14, 8, 72, 50, 'n', 5) + r(19, 13, 62, 40, 'c', 1) + pa('M32 22h13l4 4h20v20h-37z', 'd') + pa('M29 29h42l-4 18h-34z', 'a') + pa('M4 60h92l-6 12h-80z', 'm') + r(40, 60, 20, 4, 'n', 1);
const inbox = at(10, 10, 1.330, mail) + ci(89, 13, 10, 'a');
const pay = turn(-7, 48, 42, r(8, 16, 80, 50, 'a', 6) + r(8, 26, 80, 10, 'n') + r(16, 45, 16, 12, 'g', 2) + lines(38, 48, [38, 24], 7, 4, ['p'])) + ci(82, 60, 14, 'n') + ci(82, 60, 11, 'g') + r(80, 53, 4, 14, 'n', 1);
const web = r(8, 8, 84, 62, 'n', 5) + r(12, 20, 76, 46, 'p', 1) + ci(15, 14, 2.200, 'g') + ci(22, 14, 2.200, 'a') + r(30, 11.500, 56, 5, 'm', 2) + r(18, 26, 30, 34, 'b', 2) + pa('M18 60V50l9 -9l8 7l6 -5l7 7v10z', 'a') + lines(54, 27, [28, 22, 28, 16], 9, 4, ['n', 'm']);

/* ═════════ you, 150 × 236, feet on y = 232 ═════════ */
const you = (pose: 'out' | 'up') => at(60, 232, 6, person(0, 0, { top: 'a', skin: 2, hair: 1, arm: pose }) + ci(-1.700, -28.400, 0.700, 'n') + ci(1.900, -28.400, 0.700, 'n') + pa('M-1.500 -26.400q1.600 1.300 3.200 0', 'ah-lip'));
export const youArt = show('0 1 2 5 6 7', you('out')) + show('3', you('up') + ci(118, 30, 18, 'leaf') + pa('M109 30l7 8l12 -15', 'ah-ok ah-ok--s')) + at(128, 232, 1.900, plant(0, 0));

/* ═════════ where things stand. wide = 1000 × 460, tall (phones) = 340 × 660: [x, y, width] ═════════ */
export type Pos = [number, number, number];
export const pos = (w: Pos, t: Pos) => `--x:${w[0]};--y:${w[1]};--w:${w[2]};--tx:${t[0]};--ty:${t[1]};--tw:${t[2]}`;
export interface Part { id: string; name: string; note?: string; svg: string; box: string; hue: string; on: string; css: string; kind: 'col' | 'big' | 'out' }
const col = (id: string, name: string, note: string, svg: string, h: string, on: string, right: boolean, i: number): Part => ({
  id, name, note, svg, box: '0 0 100 76', hue: h, on, kind: 'col', css: pos([right ? 660 : 168, 95 + i * 70, 176], [right ? 243 : 13, 171 + i * 67, 84]),
});
export const PARTS: Part[] = [
  col('rules', '專案規則檔', '每次都先讀', rules, 'memory-storage', '2', false, 0),
  col('memory', '記憶', '偏好與紀錄', memory, 'memory-storage', '2', false, 1),
  col('skill', 'Skill', '做事的手冊', skills, 'memory-storage', '2', false, 2),
  col('tools', '內建工具', '讀檔、搜尋', tools, 'servers-systems', '1', true, 0),
  col('mcp', 'MCP', '接外部服務', mcp, 'servers-systems', '1', true, 1),
  col('subagent', '子 Agent', '分頭幫忙', subagent, 'servers-systems', '1', true, 2),
  { id: 'hook', name: 'Hook', note: '固定時點\n自動檢查', svg: hook, box: '0 0 100 76', hue: 'cloud-neocloud', on: '3', kind: 'big', css: pos([172, 350, 176], [12, 410, 92]) },
  { id: 'sandbox', name: '沙箱', note: '程式只能\n在裡面跑', svg: sandbox, box: '0 0 150 100', hue: 'cloud-neocloud', on: '3', kind: 'big', css: pos([360, 345, 218], [112, 406, 106]) },
  { id: 'gate', name: '權限', note: '重要動作\n先問你', svg: gate, box: '0 0 150 100', hue: 'cloud-neocloud', on: '3', kind: 'big', css: pos([596, 345, 236], [224, 406, 106]) },
  ...([['files', '你的檔案', files, 'servers-systems'], ['mail', '信箱', inbox, 'physical-ai'], ['pay', '付款', pay, 'ai-accelerators'], ['web', '網站', web, 'energy-power']] as const).map(([id, name, svg, h], i): Part => ({
    id, name, svg, box: '0 0 100 76', hue: h, on: '3', kind: 'out', css: pos([896, 48 + i * 101, 92], [10 + i * 82, 573, 74]),
  })),
];
export const clockArt = clock;

/* ═════════ the house ═════════ */
const room = (x: number, y: number, w: number, h: number, k: string) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" class="ah-room" style="--k:var(--hue-${k})"/>`;
const head = (x: number, y: number, deg: number, c = 'ah-head') => `<path d="M-6 -8l11 8l-11 8" class="${c}" transform="translate(${x} ${y}) rotate(${deg})"/>`;
const ring = (d: string, heads: string) => `<g data-show="0 1 5 6 7">${pa(d, 'ah-loop')}${heads}</g>`;
export const wide =
  r(-20, 446, 1040, 40, 'ah-wall') + pa('M150 446V24a14 14 0 0 1 14 -14H836a14 14 0 0 1 14 14V446z', 'ah-h') +
  room(164, 62, 184, 244, 'memory-storage') + r(348, 62, 304, 244, 'night') + room(652, 62, 184, 244, 'servers-systems') + room(164, 316, 672, 122, 'cloud-neocloud') +
  r(850, 0, 26, 446, 'ah-road') + r(836, 372, 20, 66, 'ah-road') + pa('M838 405H863V70', 'ah-way') + times(4, (i) => pa(`M863 ${86 + i * 101}h26`, 'ah-way')) +
  // your sentence goes in on the left
  r(148, 150, 18, 34, 'night') + show('0 1 2 5 6 7', pa('M134 167h24', 'ah-way') + head(157, 167, 0)) +
  ring('M396 78H604a24 24 0 0 1 24 24V266a24 24 0 0 1 -24 24H396a24 24 0 0 1 -24 -24V102a24 24 0 0 1 24 -24z', head(628, 236, 90) + head(560, 290, 180) + head(372, 236, -90) + head(440, 78, 0)) +
  show('2', times(3, (i) => pa(`M346 ${130 + i * 70}C376 ${130 + i * 70} 362 188 392 188`, 'ah-feed')) + head(394, 188, 0));
export const tall =
  r(0, 112, 340, 420, 'ah-h', 10) + room(8, 146, 92, 228, 'memory-storage') + r(100, 146, 140, 228, 'night') + room(240, 146, 92, 228, 'servers-systems') + room(8, 382, 324, 142, 'cloud-neocloud') +
  r(0, 536, 340, 20, 'ah-road') + r(262, 522, 28, 20, 'ah-road') + pa('M276 522V546M20 546H320', 'ah-way') + times(4, (i) => pa(`M${47 + i * 82} 546v24`, 'ah-way')) +
  r(236, 108, 28, 16, 'night') + show('0 1 2 5 6 7', pa('M250 84V114', 'ah-way') + head(250, 114, 90)) +
  ring('M122 166H218a14 14 0 0 1 14 14V340a14 14 0 0 1 -14 14H122a14 14 0 0 1 -14 -14V180a14 14 0 0 1 14 -14z', head(232, 290, 90) + head(150, 354, 180) + head(108, 290, -90) + head(200, 166, 0)) +
  show('2', times(3, (i) => pa(`M92 ${198 + i * 67}C106 ${198 + i * 67} 100 238 114 238`, 'ah-feed')) + head(114, 238, 0));

/* ═════════ step 4: the same capsule in two houses ═════════ */
const SMALL: Record<string, [string, string]> = { rules: [rules, '規則檔'], memory: [memory, '記憶'], skill: [skills, 'Skill'], tools: [tools, '工具'], mcp: [mcp, 'MCP'], subagent: [subagent, '子 Agent'] };
export const HOUSES = [
  { id: 'a', name: 'Harness A：精簡', left: ['rules'], right: ['tools'], check: false, checkText: '沒有檢查這一站', out: ['會議摘要'], coins: 2, use: '用量少' },
  { id: 'b', name: 'Harness B：零件多', left: ['rules', 'memory', 'skill'], right: ['tools', 'mcp', 'subagent'], check: true, checkText: '收工前先檢查', out: ['會議紀錄', '待辦清單'], coins: 5, use: '用量多' },
].map((h) => ({ ...h, left: [0, 1, 2].map((i) => SMALL[h.left[i] ?? '']), right: [0, 1, 2].map((i) => SMALL[h.right[i] ?? '']) }));
export const hookArt = hook;
export const coins = (n: number) => times(n, (i) => oval(24, 66 - i * 9, 20, 7, 'n') + oval(24, 63 - i * 9, 18, 6, 'g'));

/* ═════════ skills: the shelf, the reader, the opened folder ═════════ */
export const SHELF: Array<Array<{ name: string; blurb: string; k: string; h: number; out?: boolean }>> = [
  [
    { name: '每週報告', blurb: '彙整各組進度', k: 'servers-systems', h: 92 },
    { name: '出差報帳', blurb: '核對收據欄位', k: 'energy-power', h: 98 },
    { name: '會議紀錄', blurb: '逐字稿變紀錄', k: 'apps-agents', h: 98, out: true },
    { name: '翻譯校對', blurb: '統一專有名詞', k: 'cloud-neocloud', h: 90 },
    { name: '品牌簡報', blurb: '套用公司版型', k: 'memory-storage', h: 97 },
    { name: '客訴回覆', blurb: '分類再擬回覆', k: 'networking-optics', h: 93 },
  ],
  [
    { name: '合約檢查', blurb: '標出缺漏條款', k: 'foundry-packaging', h: 96 },
    { name: '問卷分析', blurb: '統計並畫圖表', k: 'datacenter-infra', h: 91 },
    { name: '活動企劃', blurb: '列時程與預算', k: 'devtools-data-mlops', h: 98 },
    { name: '網站檢查', blurb: '找出失效連結', k: 'ai-accelerators', h: 93 },
    { name: '新人到職', blurb: '逐項完成清單', k: 'physical-ai', h: 97 },
    { name: '庫存盤點', blurb: '比對數量差異', k: 'foundation-models', h: 90 },
  ],
];
const book = pa('M0 8C16 -2 40 -2 54 8V62C40 52 16 52 0 62z', 'p') + pa('M108 8C92 -2 68 -2 54 8V62C68 52 92 52 108 62z', 'p') + pa('M54 8V62', 'ah-spine') + times(4, (i) => pa(`M8 ${16 + i * 10}C20 ${11 + i * 10} 34 ${11 + i * 10} 46 ${16 + i * 10}M62 ${16 + i * 10}C74 ${11 + i * 10} 88 ${11 + i * 10} 100 ${16 + i * 10}`, 'ah-line'));
/** The agent with the manual open on its desk, 220 × 270. */
export const reader =
  r(58, 118, 104, 100, 'd', 18) + r(98, 100, 26, 22, 'm') + r(60, 116, 102, 110, 'p', 22) + r(86, 126, 50, 26, 'a', 6) + r(94, 133, 34, 4, 'n', 1) + r(94, 141, 22, 4, 'n', 1) +
  r(44, 52, 14, 34, 'a', 6) + r(164, 52, 14, 34, 'a', 6) + pa('M111 30V16', 'ah-mast') + ci(111, 13, 8, 'g') + r(54, 28, 114, 78, 'p', 26) + r(64, 40, 94, 54, 'night', 18) + at(10, 0, 1, eyes(0, 6)) +
  pa('M70 144C44 158 34 178 44 196', 'ah-arm') + pa('M152 144C178 158 188 178 178 196', 'ah-arm') +
  r(6, 222, 208, 12, 'd', 3) + r(16, 234, 188, 36, 'b') + r(16, 234, 188, 6, 'd') +
  hue('apps-agents', at(43, 168, 1.260, r(-4, 4, 116, 60, 'd', 4) + book)) + ci(46, 208, 11, 'a') + ci(176, 208, 11, 'a');
export const template = r(18, 4, 52, 66, 'p', 3) + r(25, 11, 26, 6, 'a', 1) + times(3, (i) => r(25, 24 + i * 14, 38, 9, 'c', 1) + r(27, 27 + i * 14, [14, 20, 10][i]!, 3, 'n')) + r(48, 40, 42, 32, 'd', 3) + r(51, 43, 36, 26, 'p', 1) + ci(79, 50, 3.500, 'g') + pa('M51 69V62l10 -10l9 8l6 -5l11 10v4z', 'a');
export const reference = r(12, 48, 76, 22, 'd', 3) + r(16, 52, 70, 14, 'p', 1) + r(18, 28, 70, 20, 'a', 3) + r(22, 32, 64, 12, 'p', 1) + r(10, 8, 74, 20, 'b', 3) + r(14, 12, 68, 12, 'p', 1) + pa('M66 8v26l-5 -5l-5 5V8z', 'g');
export const script = r(8, 6, 84, 62, 'n', 5) + r(12, 18, 76, 46, 'night', 1) + ci(15, 12, 2.200, 'g') + ci(22, 12, 2.200, 'a') + pa('M20 28l7 5.500l-7 5.500', 'ah-code') + lines(34, 31, [36, 28], 10, 5, ['p', 'a']) + lines(20, 51, [44], 10, 5, ['g']);

/* ═════════ step 7: one suitcase, three things in it. 260 × 200 each ═════════ */
const cloud = pa('M20 60a22 22 0 0 1 4 -43a30 30 0 0 1 57 -4a24 24 0 0 1 11 47z', 'p');
export const cases = {
  mcp:
    r(0, 184, 260, 16, 'd') + at(18, 70, 1, r(0, 24, 84, 90, 'n', 6) + times(3, (i) => r(7, 33 + i * 26, 70, 20, 'b', 3) + r(13, 40 + i * 26, 30, 5, 'd', 1) + ci(67, 43 + i * 26, 3.400, 'g')) + pa('M42 24V4', 'ah-cord') + r(28, -10, 28, 22, 'g', 5)) +
    pa('M60 58C60 18 98 20 112 46S134 78 164 62', 'ah-cord ah-cord--l') + at(144, 22, 1, cloud) + at(172, 44, 0.600, r(0, 0, 44, 54, 'c', 3) + lines(7, 9, [30, 24, 30, 18], 10, 4, ['d'])) +
    at(140, 104, 1, pa('M0 14v54a48 14 0 0 0 96 0v-54z', 'a') + oval(48, 14, 48, 14, 'b') + pa('M0 34a48 14 0 0 0 96 0M0 54a48 14 0 0 0 96 0', 'ah-band')) + pa('M102 128h38', 'ah-cord'),
  skill:
    r(0, 184, 260, 16, 'd') + at(19, 26, 2.060, r(-4, 4, 116, 64, 'd', 4) + book) + at(148, 62, 1, pa('M0 0l5 7l11 -14M0 21l5 7l11 -14M0 42l5 7l11 -14', 'ah-tick ah-tick--l')) + pa('M200 12h20v52l-10 -10l-10 10z', 'ah-red'),
  subagent:
    r(0, 184, 260, 16, 'd') + mini(48, 160, 1.700) + mini(212, 160, 1.700) + mini(130, 172, 2.300) + r(6, 158, 248, 10, 'd', 3) + r(16, 168, 228, 18, 'b') +
    times(3, (i) => at([20, 112, 206][i]!, 128, 1, turn([-7, 0, 6][i]!, 18, 15, r(0, 0, 36, 32, 'p', 2) + lines(6, 7, [24, 16, 22], 8, 4, ['n'])))),
};
