// Data and drawings for the agent-loop plate (art/agent-loop.astro): a cut-away workshop with a closed duct around it.
// Colour code: cyan = tool call, violet = tool result, yellow = MCP connectors and the running loop, green = guardrail.
// The example task, tool names, thoughts and slot counts are those of the original scene (src/three/scenes/agent-loop/script.ts, layout.ts).
import { ci, pa, person, plant, r, times } from './draw';

const at = (x: number, y: number, k: number, s: string) => `<g transform="translate(${x} ${y})${k === 1 ? '' : ` scale(${k})`}">${s}</g>`;
const show = (steps: string, s: string) => `<g data-show="${steps}">${s}</g>`;
const RESULT = 'style="--k:var(--hue-eda-ip-design)"';
const CALL = 'style="--k:var(--hue-datacenter-infra)"';

/* ═════════ the building: wide 1000 × 440, tall (phones) 340 × 644 ═════════ */
const room = (x: number, y: number, w: number, h: number, hue: string) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" class="ag-room" style="--k:var(--${hue})"/>`;
/** Arrow head on the duct, pointing along `deg` (0 = right). */
const head = (x: number, y: number, deg: number) => `<path d="M-6 -9l12 9l-12 9" class="ag-head" transform="translate(${x} ${y}) rotate(${deg})"/>`;

export const wide =
  room(0, 0, 150, 298, 'hue-physical-ai') + room(0, 308, 150, 132, 'hue-memory-storage') + r(0, 298, 150, 10, 'ag-wall') +
  r(150, 0, 850, 440, 'night') + room(192, 52, 384, 336, 'office') + room(640, 52, 318, 336, 'hue-servers-systems') +
  r(192, 380, 384, 8, 'ag-floor') + r(640, 380, 318, 8, 'ag-floor') +
  pa('M600 26H949a30 30 0 0 1 30 30V384a30 30 0 0 1 -30 30H201a30 30 0 0 1 -30 -30V56a30 30 0 0 1 30 -30z', 'ag-loop') +
  // the tube that carries a finished ticket from the desk up to the duct
  r(549, 46, 24, 126, 'm', 2) + r(553, 40, 16, 130, 'night') + pa('M561 168V34', 'ag-loop') + r(545, 168, 32, 8, 'ag-lipm', 2) +
  head(979, 150, 90) + head(979, 300, 90) + head(171, 300, -90) + head(171, 150, -90) + head(430, 26, 0) + head(676, 414, 180) + head(400, 414, 180);
export const tall =
  room(0, 0, 204, 112, 'hue-physical-ai') + room(210, 0, 130, 112, 'hue-memory-storage') + r(204, 0, 6, 112, 'ag-wall') + r(0, 112, 340, 6, 'ag-wall') +
  r(0, 118, 340, 526, 'night') + room(24, 150, 292, 236, 'office') + room(24, 460, 292, 158, 'hue-servers-systems') +
  r(24, 380, 292, 6, 'ag-floor') + r(24, 612, 292, 6, 'ag-floor') +
  pa('M160 134H308a20 20 0 0 1 20 20V611a20 20 0 0 1 -20 20H32a20 20 0 0 1 -20 -20V154a20 20 0 0 1 20 -20z', 'ag-loop') +
  head(328, 270, 90) + head(328, 540, 90) + head(12, 540, -90) + head(12, 270, -90) + head(150, 134, 0) + head(170, 631, 180);

/* ═════════ people and things ═════════ */
/** Finished report, 46 × 58. */
const report = r(0, 0, 46, 58, 'p', 3) + r(6, 7, 26, 5, 'n', 1) + r(6, 16, 34, 3, 'm', 1) + times(3, (i) => r(8 + i * 11, 48 - [12, 22, 16][i]!, 8, [12, 22, 16][i]!, i === 1 ? 'a' : 'b', 1)) + ci(41, 4, 10, 'leaf') + pa('M36.500 4l3 3.500l6 -7', 'ag-tick');
/** The user, 150 × 160, feet on y = 156. The arm changes with the step: waits, takes the report, approves. */
const user = (arm: 'down' | 'out' | 'up') => at(50, 158, 4, person(0, 0, { top: 'a', skin: 1, hair: 1, arm }) + ci(-1.7, -28.4, 0.7, 'n') + ci(1.9, -28.4, 0.7, 'n') + pa('M-1.500 -26.400q1.600 1.300 3.200 0', 'ag-lip'));
export const userArt = show('0', user('out') + at(98, 48, 1, report)) + show('1 2 3 4 6', user('down')) + show('5', user('up') + at(98, 2, 1, ci(12, 18, 17, 'leaf') + pa('M4 18l6 7l11 -13', 'ag-tick ag-tick--l'))) + at(128, 156, 1.5, plant(0, 0));

/** Shelves of long-term notes, 150 × 96. */
export const archiveArt =
  r(6, 0, 138, 96, 'd', 5) + times(2, (k) => r(12, 6 + k * 44, 126, 38, 'night', 2)) +
  times(9, (i) => (i === 6 ? '' : r(16 + i * 13.4, 12 + ((i * 5) % 7), 10.600, 32 - ((i * 5) % 7), ['a', 'c', 'b', 'a', 'p', 'b'][i % 6]!, 1) + r(18.500 + i * 13.4, 20 + ((i * 5) % 7), 5.600, 3, 'n'))) +
  times(9, (i) => (i > 6 ? '' : r(16 + i * 13.4, 54 + ((i * 3) % 6), 10.600, 34 - ((i * 3) % 6), ['b', 'a', 'p', 'c', 'a', 'b'][i % 6]!, 1) + r(18.500 + i * 13.4, 64, 5.600, 3, 'n'))) +
  show('4', r(94, 4, 16, 42, 'g', 2) + r(98, 12, 8, 3, 'n') + r(98, 18, 8, 3, 'n'));

/** The agent at its desk, 200 × 262. LLM = the robot, 主程式 = the desk with the tube up to the duct. */
const eyes = (dx: number, extra = '') => `<ellipse cx="${83 + dx}" cy="68" rx="7" ry="10" class="g"/><ellipse cx="${119 + dx}" cy="68" rx="7" ry="10" class="g"/>` + (extra || pa(`M${90 + dx} 84q11 8 22 0`, 'ag-smile'));
const ARM = {
  ticket: pa('M138 142C160 156 172 146 170 122', 'ag-arm') + `<g ${CALL}>${r(158, 72, 44, 32, 'a', 3)}${r(164, 80, 30, 4, 'n', 1)}${r(164, 89, 20, 4, 'p', 1)}</g>` + ci(172, 112, 11, 'a') + r(174, 97, 9, 14, 'a', 4),
  chin: pa('M138 146C166 160 158 130 134 118', 'ag-arm') + ci(130, 112, 11, 'a'),
  desk: pa('M138 142C166 160 168 182 150 196', 'ag-arm') + ci(146, 199, 11, 'a'),
  stop: pa('M138 142C158 152 170 146 172 126', 'ag-arm') + r(160, 90, 26, 30, 'a', 9) + pa('M169 93v10M177 93v10', 'ag-finger'),
};
export const robotArt =
  // chair, body, head
  r(56, 118, 90, 90, 'd', 16) + pa('M66 142C48 148 38 156 22 146', 'ag-arm') + ci(17, 142, 11, 'a') +
  r(88, 100, 26, 22, 'm') + r(62, 116, 78, 100, 'p', 20) + r(62, 186, 78, 26, 'c') +
  r(34, 52, 14, 34, 'a', 6) + r(154, 52, 14, 34, 'a', 6) + pa('M101 30V14', 'ag-mast') + `<circle cx="101" cy="11" r="8" class="g pulse"/>` +
  r(44, 28, 114, 78, 'p', 26) + r(54, 40, 94, 54, 'night', 18) +
  show('0 5', eyes(0)) + show('1 3 4', eyes(-8)) + show('2', eyes(8)) + show('6', eyes(6, pa('M92 85h20M80 52l14 4M126 56l14 -4', 'ag-smile'))) +
  `<rect x="76" y="134" width="50" height="28" rx="6" class="a"/><text x="101" y="154" class="ag-llm">LLM</text>` +
  // desk
  r(0, 206, 200, 11, 'd', 3) + r(8, 217, 184, 45, 'b') + r(8, 217, 184, 6, 'd') +
  `<g ${CALL}>${r(20, 198, 38, 8, 'b', 1)}${r(23, 191, 38, 7, 'a', 1)}</g>` + show('1', `<g ${RESULT}>${r(70, 194, 44, 12, 'a', 2)}</g>`) +
  show('0 2', ARM.ticket) + show('1', ARM.chin) + show('3 4', ARM.desk) + show('5 6', ARM.stop);

/* ═════════ five MCP servers, 58 × 302: the same plug, rack and outlet; only the window differs ═════════ */
const page = (x: number, y: number, w: number, h: number, c = 'p') => r(x, y, w, h, c, 2);
const WINDOW: string[] = [
  // search: a page under a magnifier
  page(12, 30, 28, 40) + times(4, (i) => r(16, 36 + i * 7, [18, 20, 14, 18][i]!, 3, i === 1 ? 'g' : 'b')) + pa('M37 76l9 13', 'ag-grip') + ci(29, 64, 15, 'n') + ci(29, 64, 11, 'c') + pa('M22 62a8 8 0 0 1 7 -6', 'ag-shine'),
  // browser: a page with picture, text and pointer
  r(9, 34, 40, 52, 'n', 3) + r(11, 42, 36, 42, 'p', 1) + ci(14, 38, 1.5, 'g') + ci(19, 38, 1.5, 'a') + r(24, 36.500, 20, 3, 'm', 1) + r(14, 45, 30, 14, 'b') + pa('M14 59l9 -8l7 5l6 -4l8 7z', 'a') + r(14, 63, 26, 3, 'm') + r(14, 69, 20, 3, 'm') + pa('M33 66v24l6 -5l4 9l5 -2l-4 -9h8z', 'g ag-edge'),
  // code: terminal
  r(9, 30, 40, 62, 'night', 3) + times(6, (i) => r(14 + [0, 5, 10, 10, 5, 0][i]!, 37 + i * 7, [18, 22, 16, 20, 14, 24][i]!, 3.5, ['a', 'p', 'g', 'b', 'p', 'a'][i]!, 1)) + pa('M15 82l4 3.500l-4 3.500M23 89h8', 'ag-code'),
  // database
  times(3, (i) => pa(`M11 ${76 - i * 18}v12a18 5 0 0 0 36 0v-12z`, ['d', 'a', 'b'][i]!) + `<ellipse cx="29" cy="${76 - i * 18}" rx="18" ry="5" class="${['a', 'b', 'p'][i]}"/>` + ci(41, 84 - i * 18, 1.6, 'g')),
  // files: a report in a folder
  pa('M10 48h15l4 5h19v36h-38z', 'd') + r(15, 34, 27, 40, 'p', 1) + r(19, 39, 14, 3, 'n') + r(19, 46, 19, 3, 'b') + r(19, 53, 19, 3, 'b') + pa('M8 60h42l-3 30h-36z', 'a') + r(20, 70, 18, 4, 'p', 1),
];
export const TOOLS = [
  { name: '搜尋', fn: 'web_search', on: '2 5', risky: false },
  { name: '瀏覽器', fn: 'browser_open', on: '2 3 5 6', risky: false },
  { name: '程式', fn: 'run_code', on: '2 5', risky: true },
  { name: '資料庫', fn: 'sql_query', on: '2 5', risky: false },
  { name: '檔案', fn: 'write_file', on: '2 5', risky: true },
].map((t, i) => ({
  ...t,
  svg:
    r(22, 0, 14, 11, 'g', 2) + r(25, 11, 3, 6, 'm') + r(31, 11, 3, 6, 'm') + r(1, 15, 56, 287, 'd', 5) + r(16, 15, 26, 5, 'n', 1) +
    r(6, 23, 46, 76, 'c', 3) + WINDOW[i]! +
    times(5, (k) => r(6, 128 + k * 23, 46, 18, 'b', 2) + r(10, 135 + k * 23, 10 + ((k * 11 + i * 7) % 16), 4, 'd', 1) + ci(45, 137 + k * 23, 2.4, 'g')) +
    show('5', t.risky ? ci(46, 26, 11, 'n') + ci(46, 26, 8.500, 'g') + r(42, 21.500, 3, 9, 'n') + r(47.500, 21.500, 3, 9, 'n') : ci(46, 26, 11, 'n') + ci(46, 26, 8.500, 'leaf') + pa('M41.500 26l3.500 4l5.500 -7.500', 'ag-tick')) +
    r(12, 250, 34, 52, 'night', 3) + pa('M29 256v26M22 276l7 8l7 -8', 'ag-out'),
}));

/** Web page with one planted line, 128 × 84. */
export const trap = r(0, 0, 128, 84, 'n', 5) + r(4, 14, 120, 66, 'p', 2) + ci(9, 7, 2.500, 'g') + ci(17, 7, 2.500, 'a') + r(26, 4, 94, 6, 'm', 2) + r(11, 21, 60, 6, 'n', 1) + times(2, (i) => r(11, 32 + i * 8, [106, 92][i]!, 4, 'm', 1)) + r(7, 48, 114, 14, 'ag-red', 2) + r(12, 53, 100, 4, 'n', 1) + times(2, (i) => r(11, 66 + i * 7, [98, 70][i]!, 4, 'm', 1));

export const shield = pa('M30 0l28 10v22c0 20 -12 32 -28 40c-16 -8 -28 -20 -28 -40v-22z', 'p') + pa('M30 8l21 7.500v17c0 14 -8 23 -21 30c-13 -7 -21 -16 -21 -30v-17z', 'a') + show('0 1 2 3 4', pa('M19 34l8 9l15 -18', 'ag-ok')) + show('5', pa('M22 23v24M38 23v24', 'ag-ok')) + show('6', pa('M19 25l22 22M41 25l-22 22', 'ag-ok'));

/* ═════════ the context window, 12 rows; w = rows a block takes ═════════ */
export interface Row { k: 'sys' | 'task' | 'call' | 'res' | 'sum' | 'free'; tag: string; text?: string; w: number; on: string; hot?: string }
const more = (k: 'call' | 'res', text: string): Row => ({ k, tag: k === 'call' ? '呼叫' : '結果', text, w: k === 'call' ? 1 : 1.5, on: '4' });
const BLOCKS: Row[] = [
  { k: 'sys', tag: '系統提示', w: 1, on: '0 1 2 3 4 5 6' },
  { k: 'task', tag: '任務', text: '比較三款筆電', w: 1, on: '0 1 2 3 4 5 6' },
  { k: 'sum', tag: '摘要', text: '前幾輪的重點', w: 2, on: '5 6' },
  { k: 'call', tag: '呼叫', text: 'web_search', w: 1, on: '0 1 2 3 4' },
  { k: 'res', tag: '結果', text: '搜尋結果清單', w: 2, on: '0 1 2 3' },
  { ...more('res', '搜尋結果清單') },
  { k: 'call', tag: '呼叫', text: 'browser_open', w: 1, on: '0 2 3 4 6', hot: '2' },
  { k: 'res', tag: '結果', text: '網頁內容', w: 3, on: '3', hot: '3' },
  { k: 'res', tag: '結果', text: '網頁內容', w: 2, on: '6' },
  more('res', '網頁內容'), more('call', 'run_code'), more('res', '計算結果'), more('call', 'sql_query'), more('res', '查詢結果'),
  { k: 'call', tag: '呼叫', text: 'write_file', w: 1, on: '5', hot: '5' },
];

/** The blocks plus the space still free in each step. */
export const ROWS: Row[] = [
  ...BLOCKS,
  ...[0, 1, 2, 3, 5, 6].map((s): Row => ({ k: 'free', tag: '剩餘空間', w: 12 - BLOCKS.filter((b) => b.on.split(' ').includes(String(s))).reduce((n, b) => n + b.w, 0), on: String(s) })),
];

/** 18 slots before compaction (13 blocks) and after it (script.ts: SLOTS, applyOp). */
export const BEFORE: Array<[Row['k'], number]> = [['sys', 1], ['task', 1], ...Array.from({ length: 5 }, (_, i): Array<[Row['k'], number]> => (i === 4 ? [['sum', 1], ['call', 1], ['res', 2]] : [['call', 1], ['res', 2]])).flat()];
export const AFTER: Array<[Row['k'], number]> = [['sys', 1], ['task', 1], ['sum', 2]];
