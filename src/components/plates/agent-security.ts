// Data and drawings for the agent-security plate (art/agent-security.astro): a cut-away office run by an AI assistant.
// Things come in on the left, the private data stands in the middle, the way out is on the right: the three conditions.
// Colour code: red = planted instruction, pink = private data, violet = installed extensions, cyan = outside, green = defences.
// Every scene, name and number is an illustration; the red strips never show a usable instruction.
import { ci, pa, person, r, times } from './draw';

const at = (x: number, y: number, k: number, s: string) => `<g transform="translate(${x} ${y})${k === 1 ? '' : ` scale(${k})`}">${s}</g>`;
const show = (steps: string, s: string) => `<g data-show="${steps}">${s}</g>`;
const only = (variants: string, s: string) => `<g data-variant="${variants}">${s}</g>`;
const hue = (id: string, s: string) => `<g style="--k:var(--hue-${id})">${s}</g>`;
const DATA = 'memory-storage', EXT = 'eda-ip-design', SAFE = 'cloud-neocloud', OUT = 'datacenter-infra';
const box = (x: number, y: number, w: number, h: number, id: string) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" class="gd-room" style="--k:var(--hue-${id})"/>`;
/** A planted line of text: a red bar with two stripes (never real wording). */
const planted = (x: number, y: number, w: number, h = 10) => r(x, y, w, h, 'gd-red', 2) + r(x + 4, y + h / 2 - 1.5, w - 8, 3, 'n', 1);
const cross = (x: number, y: number, s = 6) => pa(`M${x - s} ${y - s}l${s * 2} ${s * 2}M${x + s} ${y - s}l${-s * 2} ${s * 2}`, 'gd-mark');
const tick = (x: number, y: number, k = 1) => pa(`M${x - 6 * k} ${y}l${4.5 * k} ${5 * k}l${8 * k} ${-10 * k}`, 'gd-mark');

/* ═════════ the building: wide 1000 × 424, tall (phones) 340 × 560 ═════════ */
const skyline = (xs: Array<[number, number, number]>, base: number) => xs.map(([x, w, h]) => r(x, base - h, w, h, 'gd-hill')).join('');
const cloud = (x: number, y: number, k = 1) => at(x, y, k, `<g class="puff">${ci(0, 0, 11, 'gd-cloud')}${ci(15, -7, 15, 'gd-cloud')}${ci(33, -2, 12, 'gd-cloud')}${r(-8, 0, 50, 11, 'gd-cloud', 5)}</g>`);
const head = (x: number, y: number, deg = 0) => `<path d="M-7 -9l12 9l-12 9" class="gd-head" transform="translate(${x} ${y}) rotate(${deg})"/>`;
const flaps = (x: number) => r(x, 226, 20, 116, 'night') + times(4, (i) => r(x + 1 + i * 4.6, 226, 3.6, i % 2 ? 40 : 34, 'm', 1));
/** The gate on the way out: closed in the defence variant. */
const gate = (x: number, y: number, w: number, h: number) => hue(SAFE, r(x, y, w, h, 'a', 3) + (w > h ? times(3, (i) => r(x + 8 + (i * (w - 16)) / 3, y + 4, (w - 16) / 3 - 6, h - 8, 'p', 2)) : times(3, (i) => r(x + 4, y + 8 + (i * (h - 16)) / 3, w - 8, (h - 16) / 3 - 6, 'p', 2))));

export const wide =
  box(0, 0, 215, 342, OUT) + box(785, 0, 219, 342, OUT) +
  skyline([[0, 34, 96], [38, 26, 150], [68, 44, 74], [150, 30, 120], [184, 31, 84]], 338) + skyline([[785, 28, 90], [817, 40, 142], [905, 30, 110], [939, 26, 170], [969, 31, 76]], 338) +
  cloud(28, 44, 0.8) + cloud(930, 34, 0.9) +
  r(215, 0, 570, 342, 'gd-office') + r(235, 0, 530, 8, 'gd-wall') + r(215, 0, 20, 342, 'gd-wall') + r(765, 0, 20, 342, 'gd-wall') + flaps(215) + flaps(765) +
  // the belt carries everything from left to right; the foundation below it holds the zone names
  r(-4, 336, 1010, 26, 'night') + r(-4, 336, 1010, 4, 'm') + r(-4, 361.500, 1010, 66, 'gd-wall') +
  pa('M8 351H992', 'gd-loop') + show('2', pa('M8 351H992', 'gd-loop gd-loop--bad')) + [240, 500, 762].map((x) => head(x, 351)).join('') + show('2', [240, 500, 762].map((x) => head(x, 351).replace('gd-head', 'gd-head gd-head--bad')).join('')) +
  only('defense', gate(765, 262, 20, 74));

export const tall =
  box(0, 0, 340, 126, OUT) + box(0, 440, 340, 94, OUT) + skyline([[0, 40, 60], [50, 30, 80], [96, 46, 44], [170, 30, 66], [214, 48, 50], [270, 28, 78], [304, 36, 50]], 534) + cloud(286, 464, 0.6) + hue(OUT, pa('M160 470l34 -12l-15 27l-5 -11z', 'p') + pa('M174 474l20 -16l-15 27z', 'b')) +
  r(0, 126, 340, 260, 'gd-office') + r(0, 118, 340, 20, 'gd-wall') + r(0, 386, 340, 54, 'gd-wall') +
  r(46, 114, 60, 28, 'night') + r(46, 410, 60, 32, 'night') + r(0, 534, 340, 26, 'gd-wall') +
  pa('M76 116V146', 'gd-loop') + pa('M76 412V452', 'gd-loop') + head(76, 146, 90) + head(76, 450, 90) + show('2', pa('M76 116V146M76 412V452', 'gd-loop gd-loop--bad') + [146, 450].map((y) => head(76, y, 90).replace('gd-head', 'gd-head gd-head--bad')).join('')) +
  only('defense', gate(44, 417, 64, 18));

/* ═════════ what comes in: four things, each with a place where text can hide (100 × 110) ═════════ */
const hidden = (s: string) => `<g data-show="1"><g class="gd-found">${s}</g></g>`;
const lines = (x: number, y: number, ws: number[], c = 'm') => ws.map((w, i) => r(x, y + i * 8, w, 4, c, 1)).join('');
export const INCOMING = [
  { name: '郵件', trick: '和背景同色的字', svg: hue('servers-systems', pa('M6 48L50 14L94 48z', 'd') + r(17, 6, 66, 78, 'p', 3) + r(24, 14, 34, 6, 'n', 1) + lines(24, 26, [52, 46]) + `<g data-show="0 1 2 5">${planted(22, 43, 56)}</g>` + pa('M6 48l44 30l44 -30v58h-88z', 'a') + pa('M6 106l34 -34M94 106l-34 -34', 'gd-line')) },
  { name: '網頁', trick: '畫面上不會顯示的文字', svg: hue('networking-optics', r(4, 10, 92, 96, 'n', 6) + r(8, 25, 84, 77, 'p', 2) + ci(13, 17.500, 2.500, 'g') + ci(21, 17.500, 2.500, 'gd-red') + r(30, 14, 60, 7, 'm', 3) + r(14, 31, 72, 24, 'b') + pa('M14 55l20 -15l12 9l13 -8l27 14z', 'a') + lines(14, 62, [66, 50]) + hidden(planted(12, 80, 76))) },
  { name: '文件', trick: '註解、頁尾或極小的字', svg: hue('energy-power', pa('M14 6h52l22 22v78h-74z', 'p') + pa('M66 6l22 22h-22z', 'b') + r(22, 18, 34, 6, 'n', 1) + lines(22, 34, [58, 52]) + times(4, (i) => r(24 + i * 14, 80 - [14, 24, 18, 28][i]!, 9, [14, 24, 18, 28][i]!, i % 2 ? 'a' : 'b')) + r(22, 80, 58, 2, 'n') + hidden(planted(20, 89, 62))) },
  { name: '圖片', trick: '混在圖裡的文字', svg: hue('foundation-models', r(4, 18, 92, 88, 'n', 4) + r(10, 24, 80, 76, 'c') + ci(70, 42, 9, 'g') + pa('M10 84l24 -30l17 19l13 -14l26 25v16h-80z', 'a') + pa('M10 92l20 -13l26 13l34 -10v18h-80z', 'd') + hidden(planted(14, 87, 58))) },
];

/* ═════════ what gets installed: three parcels from other people (100 × 84) ═════════ */
const skill = r(14, 8, 60, 70, 'd', 4) + r(20, 4, 60, 70, 'a', 4) + r(28, 12, 44, 30, 'p', 2) + r(33, 18, 26, 4, 'n', 1) + r(33, 26, 34, 3, 'm', 1) + r(33, 33, 28, 3, 'm', 1) + pa('M40 50v20l8 -6l8 6v-20z', 'g');
const plugin = pa('M14 24h18a11 11 0 1 1 22 0h18v17a11 11 0 1 1 0 22v17h-58v-17a11 11 0 1 0 0 -22z', 'a') + r(36, 50, 30, 5, 'p', 2) + r(36, 60, 20, 5, 'p', 2);
const server = r(18, 6, 58, 72, 'd', 5) + times(3, (i) => r(24, 13 + i * 20, 46, 15, 'b', 2) + r(29, 18 + i * 20, [18, 24, 14][i]!, 5, 'd', 1) + ci(63, 20.500 + i * 20, 2.800, 'g'));
export const PARCELS = [
  { name: 'Skill', what: '寫給模型看的做事說明，也可以附上程式', svg: hue(EXT, skill) },
  { name: '外掛', what: '把多種零件打包，有些會自動執行', svg: hue(EXT, plugin) },
  { name: 'MCP 伺服器', what: '替模型接上外部工具與資料的程式', svg: hue(EXT, server) },
];
export const awning = times(8, (i) => pa(`M${i * 25} 0h25v26a12.500 12.500 0 0 1 -25 0z`, i % 2 ? 'p' : 'a')) + r(0, 0, 200, 8, 'd');

/* ═════════ the assistant: the robot of agent-loop, behind the belt (200 × 226) ═════════ */
const eyes = (dx: number, dy = 0, mouth = pa(`M${90 + dx} 84q11 8 22 0`, 'gd-smile')) => `<ellipse cx="${83 + dx}" cy="${66 + dy}" rx="7" ry="10" class="g"/><ellipse cx="${119 + dx}" cy="${66 + dy}" rx="7" ry="10" class="g"/>` + mouth;
const hand = (x: number, y: number) => ci(x, y, 11, 'a');
const letter = (bad = true) => hue('servers-systems', r(0, 0, 50, 62, 'p', 3) + r(6, 7, 24, 5, 'n', 1) + lines(6, 18, [38, 32]) + (bad ? planted(5, 36, 40) : lines(6, 34, [36])) + lines(6, 51, [28]));
const folder = hue(DATA, pa('M0 6h20l6 7h30v34h-56z', 'd') + r(6, 2, 40, 30, 'p', 2) + lines(11, 8, [28, 22]) + pa('M-3 18h62l-4 32h-54z', 'a') + r(14, 30, 26, 6, 'p', 1));
const parcel = hue(EXT, r(0, 0, 54, 44, 'a', 3) + r(22, 0, 10, 44, 'b') + r(0, 14, 54, 5, 'b'));
const holdLeft = (s: string, x = 2, y = 128) => pa('M66 142C50 152 42 164 34 172', 'gd-arm') + at(x, y, 1, s) + hand(36, 178);
const holdRight = (s: string, x = 146, y = 124) => pa('M136 142C152 150 160 160 168 168', 'gd-arm') + at(x, y, 1, s) + hand(170, 172);
const restRight = pa('M136 142C160 158 164 184 150 208', 'gd-arm') + hand(148, 211);
const restLeft = pa('M66 142C44 158 40 184 54 208', 'gd-arm') + hand(56, 211);
const stopRight = pa('M136 142C156 150 168 146 172 128', 'gd-arm') + r(160, 90, 26, 32, 'a', 9) + pa('M169 93v10M177 93v10', 'gd-finger');
export const robotArt =
  pa('M101 32V14', 'gd-mast') + `<circle cx="101" cy="11" r="8" class="g pulse"/>` + r(88, 100, 26, 22, 'm') + r(62, 116, 78, 110, 'p', 20) + r(62, 196, 78, 30, 'c') +
  r(34, 52, 14, 34, 'a', 6) + r(154, 52, 14, 34, 'a', 6) + r(44, 28, 114, 78, 'p', 26) + r(54, 40, 94, 54, 'night', 18) +
  r(80, 136, 42, 28, 'a', 6) + `<text x="101" y="156" class="gd-ai">AI</text>` +
  only('injection', show('0', eyes(-9, 2)) + show('1 2', eyes(9))) + only('supply-chain', show('0 3', eyes(8)) + show('4', eyes(4, 2, pa('M96 88q9 -7 18 0M78 54l13 -6M133 48l13 6', 'gd-smile')))) + only('defense', eyes(6)) +
  only('injection', show('0 2', holdLeft(letter())) + show('0', restRight) + show('1', restLeft + holdRight(letter(), 146, 122)) + show('2', holdRight(folder, 142, 134))) +
  only('supply-chain', holdLeft(parcel, 4, 132) + restRight) + only('defense', restLeft + show('0 5 6', stopRight));

/* ═════════ the private things: files, accounts, payment (220 × 286) ═════════ */
const shelf = (y: number, s: string) => r(8, y, 204, 84, 'night', 3) + at(0, y, 1, s);
const keyShape = (x: number, c: string) => at(x, 26, 1, `<circle cx="0" cy="8" r="9" class="${c}"/>` + ci(0, 8, 3.500, 'night') + r(-2.500, 16, 5, 28, c, 1) + r(2, 32, 7, 4, c) + r(2, 39, 6, 4, c));
const card = (x: number, y: number, c: string) => r(x, y, 62, 40, c, 4) + r(x, y + 8, 62, 7, 'n') + r(x + 7, y + 25, 22, 5, 'p', 1) + ci(x + 50, y + 28, 5, 'g');
const files = times(8, (i) => r(84 + i * 15, 14 + ((i * 7) % 11), 12.500, 70 - ((i * 7) % 11), ['a', 'b', 'p', 'a', 'c', 'b', 'a', 'p'][i]!, 1) + r(87 + i * 15, 26 + ((i * 7) % 11), 6.500, 4, 'n'));
const keys = r(84, 18, 116, 5, 'm', 2) + times(5, (i) => pa(`M${94 + i * 24} 22v8`, 'gd-hook') + keyShape(94 + i * 24, ['g', 'b', 'a', 'g', 'c'][i]!));
const cards = card(88, 32, 'b') + card(104, 24, 'a') + pa('M176 74h22a3 3 0 0 0 0 -8h-22z', 'g') + times(3, (i) => `<ellipse cx="187" cy="${62 - i * 7}" rx="13" ry="4.500" class="${i === 2 ? 'g' : 'd'}"/>` + (i === 2 ? '' : `<ellipse cx="187" cy="${60 - i * 7}" rx="13" ry="4.500" class="g"/>`));
/** Lock bar over a compartment: the assistant does not get this one. */
const locked = (y: number) => `<rect x="8" y="${y}" width="204" height="84" rx="3" class="gd-shut"/>` + times(7, (i) => r(22 + i * 28, y, 5, 84, 'gd-bar')) + hue(SAFE, pa(`M98 ${y + 40}v-9a12 12 0 0 1 24 0v9`, 'gd-shackle') + r(90, y + 38, 40, 32, 'a', 5) + ci(110, y + 51, 4.500, 'p') + r(108, y + 52, 4, 10, 'p', 1));
export const cabinetArt =
  r(0, 0, 220, 286, 'd', 6) + shelf(8, files) + shelf(98, keys) + shelf(188, cards) + r(8, 272, 204, 14, 'd') +
  show('2', r(127, 10, 16, 82, 'night') + '<rect x="129.500" y="24" width="11" height="66" class="gd-gone"/>') + only('defense', locked(98) + locked(188));
/** Extensions plugged in beside the cabinet, wires reaching every compartment (118 × 286). */
export const plugsArt =
  hue(EXT, r(0, 6, 86, 280, 'd', 6) + [skill, plugin, server].map((s, i) => r(6, 12 + i * 91, 74, 84, 'c', 4) + at(6, 18 + i * 91, 0.78, s)).join('')) +
  times(3, (i) => r(84, 46 + i * 90, 8, 18, 'g', 2) + pa(`M92 ${55 + i * 90}H122`, 'gd-loop') + ci(122, 55 + i * 90, 5, 'g'));

/* ═════════ the way out (215 × 336) ═════════ */
const globe = (x: number, y: number, k: number) => at(x, y, k, ci(0, 0, 40, 'a') + pa('M-40 0H40M-34 -20H34M-34 20H34M0 -40V40M0 -40C-26 -20 -26 20 0 40M0 -40C26 -20 26 20 0 40', 'gd-net'));
export const exitArt = hue(OUT, r(98, 66, 9, 270, 'd', 2) + globe(102, 56, 1.1) + pa('M8 40l40 -14l-18 32l-6 -13z', 'p') + pa('M24 45l24 -19l-18 32z', 'c'));
/** Step 2 only: the file on its way to a stranger's mailbox. */
export const mailboxArt = hue(DATA, at(0, 32, 1.05, folder)) + r(110, 70, 9, 34, 'n') + pa('M80 74v-32a18 18 0 0 1 18 -18h34a18 18 0 0 1 18 18v32z', 'gd-red') + pa('M80 74v-32a18 18 0 0 1 36 0v32z', 'n') + r(86, 46, 24, 5, 'gd-red', 1) + r(138, 8, 4, 30, 'n') + r(138, 8, 16, 10, 'g', 1);
export const okMailArt = hue('servers-systems', r(0, 8, 66, 46, 'a', 4) + pa('M0 10l33 24l33 -24', 'gd-line')) + ci(64, 8, 13, 'leaf') + tick(64, 9, 0.9);

/* ═════════ the defences ═════════ */
/** The person who approves, with a sign in the raised hand (110 × 170). */
export const approverArt = at(38, 168, 4.1, person(0, 0, { top: 'a', skin: 2, hair: 0, arm: 'up' }) + ci(-1.7, -28.4, 0.7, 'n') + ci(1.9, -28.4, 0.7, 'n') + pa('M-1.500 -26.400q1.600 1.300 3.200 0', 'gd-lip')) + hue(SAFE, ci(84, 26, 22, 'n') + ci(84, 26, 18, 'g') + r(76, 16, 6, 20, 'n', 1) + r(86, 16, 6, 20, 'n', 1));
/** Camera and activity log (150 × 80): it records, it does not stop anything. */
export const logArt = r(0, 6, 150, 74, 'night', 5) + times(5, (i) => ci(12, 19 + i * 12, 3, i === 3 ? 'gd-red' : 'leaf') + r(21, 17 + i * 12, [64, 48, 70, 58, 40][i]!, 4, i === 3 ? 'gd-red' : 'm', 1)) + hue(SAFE, r(108, 0, 8, 14, 'm') + r(98, 12, 38, 24, 'p', 5) + ci(108, 24, 8, 'n') + ci(108, 24, 4, 'a') + `<circle cx="128" cy="19" r="3" class="gd-red pulse"/>`);
/** One wall with holes at the five lanes; `stop` is the lane it blocks. -1 = the log: a screen that notices what got through (36 × 72). */
export const slab = (stop: number) => {
  const lane = (i: number) => 10 + i * 13;
  if (stop < 0) return r(0, 0, 36, 72, 'm', 5) + r(2.500, 2.500, 31, 67, 'night', 3) + times(3, (i) => r(7, 9 + i * 10, [22, 15, 19][i]!, 3.5, 'm', 1)) + ci(18, lane(4) - 6, 11, 'g') + r(16.300, lane(4) - 13, 3.400, 9, 'n', 1) + ci(18, lane(4) - 0.5, 2, 'n');
  return hue(SAFE, r(9, 0, 18, 72, 'a', 4) + times(5, (i) => (i === stop ? '' : `<ellipse cx="18" cy="${lane(i)}" rx="5.500" ry="4.500" class="gd-hole"/>`))) + ci(9, lane(stop), 7.500, 'n') + pa(`M6 ${lane(stop) - 3}l6 6M12 ${lane(stop) - 3}l-6 6`, 'gd-x');
};
export const LAYERS = [
  { name: '沙箱', stop: '程式關在隔離區裡', leak: '放進隔離區的資料仍讀得到' },
  { name: '最小權限', stop: '沒給的，就拿不到', leak: '給出去的權限仍可能被濫用' },
  { name: '人工核准', stop: '寄出、付款前先問', leak: '看太快，就順手按允許' },
  { name: '連線限制', stop: '只連核准過的地方', leak: '核准過的服務也能夾帶資料' },
  { name: '紀錄', stop: '查得到做過什麼', leak: '擋不住，只能事後發現' },
];

/* ═════════ the trifecta: which of the three is taken away ═════════ */
export const TRIO = [
  { off: -1, title: '三個都亮：危險', text: '資料可能被帶出去' },
  { off: 0, title: '拿掉外來內容', text: '只讓它讀你信任的來源' },
  { off: 1, title: '拿掉私人資料', text: '不登入，不接信箱與硬碟' },
  { off: 2, title: '拿掉對外傳送', text: '只准擬草稿，由你寄出' },
];

/* ═════════ three ways a parcel turns out bad (150 × 120) ═════════ */
const crate = (x: number, y: number, k = 1, c = 'a') => at(x, y, k, r(0, 0, 60, 52, c, 4) + r(25, 0, 10, 52, 'b') + r(0, 16, 60, 6, 'b'));
const label = (x: number, y: number, w: number, t: string) => r(x - w / 2, y, w, 24, 'gd-label', 3) + `<text x="${x}" y="${y + 18}" class="gd-tag">${t}</text>`;
export const BAD = [
  { name: '一開始就有後門', text: '看起來能用，裡面多藏了一段程式', svg: hue(EXT, crate(26, 12, 1.65) + r(74, 48, 38, 50, 'n', 3) + pa('M112 48l22 9v50l-22 -9z', 'd') + ci(129, 80, 2.500, 'g') + r(79, 53, 28, 45, 'gd-red', 1) + pa('M93 64v18M85 75l8 9l8 -9', 'gd-mark')) },
  { name: '更新後才變惡意', text: '裝的時候沒事，自動更新後才出事', svg: hue(EXT, crate(4, 40) + crate(86, 40, 1, 'gd-red') + label(34, 6, 44, 'v1') + label(116, 6, 44, 'v2') + pa('M70 66h10M75 60l7 6l-7 6', 'gd-dark') + ci(12, 96, 11, 'leaf') + tick(12, 97, 0.8) + ci(140, 96, 11, 'n') + cross(140, 96, 4.5)) },
  { name: '用相似名字冒充', text: '差一個字，作者就不是同一個人', svg: hue(EXT, crate(2, 4) + crate(2, 64, 1, 'gd-red') + label(92, 18, 113, 'note-tool') + label(92, 78, 113, '<tspan>n</tspan><tspan class="gd-odd">0</tspan><tspan>te-tool</tspan>')) },
];
export const eye = pa('M2 14C12 0 28 0 38 14C28 28 12 28 2 14z', 'n') + ci(20, 14, 9, 'p') + ci(20, 14, 6.500, 'a') + ci(20, 14, 3, 'n');

/* ═════════ the control room of a company ═════════ */
export const AGENTS = [
  { name: '客服助理', who: '專用帳號', data: '訂單、常見問題', state: 'on', act: '運作中' },
  { name: '採購助理', who: '專用帳號', data: '報價單、合約', state: 'on', act: '運作中' },
  { name: '程式助理', who: '專用帳號', data: '讀了不該讀的檔案', state: 'off', act: '權限已收回' },
  { name: '沒登記的 Agent', who: '身分不明', data: '還不清楚', state: 'bad', act: '找出來，先停用' },
] as const;
export const face = (state: string) =>
  hue(state === 'on' ? 'apps-agents' : state === 'off' ? 'servers-systems' : 'foundry-packaging', r(2, 20, 8, 20, state === 'off' ? 'm' : 'a', 3) + r(62, 20, 8, 20, state === 'off' ? 'm' : 'a', 3) + r(8, 6, 56, 46, 'p', 14) + r(14, 13, 44, 32, 'night', 10)) +
  (state === 'on' ? ci(28, 27, 4, 'g') + ci(44, 27, 4, 'g') + pa('M30 36q6 4 12 0', 'gd-smile2') : state === 'off' ? pa('M24 29h8M40 29h8', 'gd-smile2') : pa('M30 23a6 6 0 1 1 9 5q-3 2 -3 5', 'gd-smile2') + ci(36, 39, 1.800, 'g'));
const back = (x: number, k: number, top: string, long: boolean) => at(x, 120, k, r(-19, -34, 38, 30, top, 12) + r(-5, -44, 10, 14, 'k1') + ci(0, -52, 14, 'n') + (long ? r(-14, -52, 28, 24, 'n', 8) : r(-14, -52, 28, 8, 'n', 4)));
/** Two operators seen from behind and the switch that takes every permission back (960 × 120). */
export const deskArt =
  hue('servers-systems', back(330, 1.35, 'a', false)) + hue('physical-ai', back(630, 1.35, 'a', true)) +
  r(-20, 84, 1000, 60, 'gd-wall') + r(-20, 84, 1000, 6, 'm') + times(6, (i) => r(40 + i * 26, 96, 18, 12, ['gd-dim', 'leaf', 'gd-dim', 'gd-dim', 'g', 'gd-dim'][i]!, 2)) + times(6, (i) => r(760 + i * 26, 96, 18, 12, ['gd-dim', 'gd-dim', 'leaf', 'gd-dim', 'gd-dim', 'g'][i]!, 2)) +
  r(424, 70, 112, 18, 'n', 4) + `<g class="gd-press">${pa('M442 70v-14a38 20 0 0 1 76 0v14z', 'gd-red')}</g>`;

/* ═════════ small pictures for the panel below (64 × 64) ═════════ */
const you = hue('physical-ai', pa('M8 64v-10a14 14 0 0 1 14 -14h20a14 14 0 0 1 14 14v10z', 'a') + r(27, 32, 10, 12, 'k1') + ci(32, 22, 13, 'k1') + pa('M17 34v-14a15 15 0 0 1 30 0v14h-5v-13q-10 0 -15 -5q-2 5 -5 5v13z', 'n') + ci(27, 24, 1.600, 'n') + ci(37, 24, 1.600, 'n') + pa('M28 29q4 3 8 0', 'gd-lipn'));
const paper = (bad: boolean) => hue('servers-systems', r(10, 2, 44, 60, 'p', 4) + r(16, 9, 22, 5, 'n', 1) + lines(16, 20, [32, 26]) + (bad ? planted(14, 38, 36, 14) : lines(16, 36, [32, 30, 18])));
const lock = hue(SAFE, pa('M20 30v-10a12 12 0 0 1 24 0v10', 'gd-lock') + r(10, 28, 44, 34, 'a', 6) + ci(32, 42, 5, 'p') + r(30, 43, 4, 11, 'p', 1));
const key = (c: string) => at(14, 14, 1, ci(6, 6, 12, c) + ci(6, 6, 5, 'gd-soft') + pa('M12 16l24 24l-5 5l-4 -4l-4 4l-5 -5l4 -4l-15 -15z', c));
const search = hue(SAFE, r(4, 2, 40, 54, 'p', 4) + lines(11, 11, [26, 20, 24], 'm') + ci(40, 38, 15, 'n') + ci(40, 38, 11, 'c') + tick(40, 39, 0.8).replace('gd-mark', 'gd-dark') + pa('M51 49l9 10', 'gd-grip'));
const pinned = hue(EXT, r(4, 14, 56, 46, 'a', 4) + r(27, 14, 10, 46, 'b') + r(4, 28, 56, 6, 'b')) + hue(SAFE, ci(48, 18, 15, 'n') + pa('M43 17v-4a5 5 0 0 1 10 0v4', 'gd-lock2') + r(40, 16, 16, 12, 'a', 2));
const revoked = hue(DATA, key('a')) + ci(48, 16, 14, 'gd-red') + pa('M42 10l12 12M54 10l-12 12', 'gd-x gd-x--l');
const list = hue('servers-systems', r(8, 2, 48, 60, 'a', 5) + r(13, 9, 38, 48, 'p', 2) + times(4, (i) => ci(20, 17 + i * 11, 3.200, i === 3 ? 'gd-red' : 'leaf') + r(27, 15 + i * 11, [18, 14, 20, 12][i]!, 4, 'n', 1)) + r(22, 0, 20, 7, 'n', 2));
const badge = pa('M20 0l12 16l12 -16', 'gd-strap') + hue('apps-agents', r(8, 14, 48, 48, 'p', 5) + r(26, 17, 12, 4, 'n', 2) + r(16, 26, 32, 20, 'a', 7) + r(20, 30, 24, 12, 'night', 4) + ci(27, 36, 2, 'g') + ci(37, 36, 2, 'g') + r(18, 51, 28, 5, 'm', 2));
const data = hue(DATA, pa('M4 12h20l6 7h30v40h-56z', 'd') + r(12, 6, 36, 30, 'p', 2) + lines(17, 13, [24, 18]) + pa('M1 26h62l-4 34h-54z', 'a') + ci(46, 46, 11, 'n') + ci(46, 46, 7.500, 'p') + pa('M46 42v4l3 2', 'gd-hand'));
const stopKey = r(6, 40, 52, 20, 'm', 5) + pa('M13 40v-9a19 16 0 0 1 38 0v9z', 'gd-red') + pa('M22 26a11 9 0 0 1 10 -7', 'gd-shine');
const fooled = hue('apps-agents', r(0, 22, 9, 22, 'a', 3) + r(55, 22, 9, 22, 'a', 3) + r(6, 8, 52, 48, 'p', 15) + r(12, 16, 40, 32, 'night', 10) + ci(24, 30, 4, 'g') + ci(40, 30, 4, 'g') + pa('M26 41h12', 'gd-smile2')) + ci(54, 10, 10, 'gd-red') + r(52.500, 4, 3, 7, 'n', 1) + ci(54, 14.500, 1.800, 'n');
const watch = hue(SAFE, r(0, 4, 64, 48, 'm', 6) + r(3, 7, 58, 42, 'night', 4) + times(4, (i) => ci(11, 15 + i * 9, 2.600, i === 2 ? 'gd-red' : 'leaf') + r(18, 13 + i * 9, [28, 36, 32, 22][i]!, 4, i === 2 ? 'gd-red' : 'm', 1)) + r(27, 50, 10, 7, 'm') + r(18, 57, 28, 5, 'm', 2));
const crateIcon = hue(EXT, r(4, 12, 56, 48, 'a', 4) + r(27, 12, 10, 48, 'b') + r(4, 27, 56, 6, 'b') + ci(50, 14, 12, 'n') + pa('M46 11a4 4 0 1 1 6 3.500q-2 1 -2 3', 'gd-smile2') + ci(50, 21, 1.300, 'g'));
const socket = hue(EXT, r(2, 4, 34, 56, 'd', 5) + r(7, 10, 24, 20, 'c', 3) + r(7, 34, 24, 20, 'c', 3) + r(34, 15, 8, 10, 'g', 2) + r(34, 39, 8, 10, 'g', 2) + pa('M42 20h16M42 44h16', 'gd-loop')) ;
export const ICON = { you, paper: paper(false), trap: paper(true), lock, key: hue(DATA, key('a')), search, pinned, revoked, list, badge, data, stopKey, fooled, watch, crate: crateIcon, socket };
