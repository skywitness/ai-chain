// Drawings and data for the train-infer plate (art/train-infer.astro): one factory, three halls.
// Colour code shared by the halls: yellow = data on the move, green = the model (weights), violet = GPU, magenta = HBM.
// Classes ti-h0…7 (eight shards / eight people), ti-hw (weights), ti-hg (GPU), ti-hm (HBM), ti-h2 (data) set the hue --k.
// Drawings that are reused through <use> carry class "art" themselves: CSS does not look past <use>.
import { ci, pa, person, plant, r, times, type Look } from './draw';

const g = (cls: string, s: string, at = '') => `<g class="${cls}"${at ? ` transform="${at}"` : ''}>${s}</g>`;
const at = (x: number, y: number, k: number, s: string) => `<g transform="translate(${x} ${y}) scale(${k})">${s}</g>`;
/** Same drawing, fewer bytes: 1.500 → 1.5, 0.5 → .5, plain rectangles as paths, neighbours of one class in one path.
 * Overlapping neighbours must be drawn clockwise, or the overlap turns into a hole. */
export const slim = (svg: string) => {
  let s = svg
    .replace(/(\.\d*?)0+(?!\d)/g, '$1')
    .replace(/\.(?!\d)(?=[^\w])/g, '')
    .replace(/(?<![\d.])0(?=\.\d)/g, '')
    .replace(/>\n+</g, '><')
    .replace(/ d="[^"]+"/g, (d) => d.replace(/ (?=-)/g, ''))
    .replace(/<rect x="([^"]+)" y="([^"]+)" width="([^"]+)" height="([^"]+)" class="([^"]+)"\/>/g, '<path d="M$1 $2h$3v$4h-$3z" class="$5"/>');
  for (let last = ''; last !== s; ) {
    last = s;
    s = s.replace(/<path d="([^"]+)" class="([^"]+)"\/><path d="([^"]+)" class="\2"\/>/g, '<path d="$1$3" class="$2"/>');
  }
  return s;
};
type XY = [number, number];
const r1 = (v: number) => Math.round(v * 10) / 10;
/** Many equal rectangles as one path: short thick lines (classes ti-ra…rd, ti-rg), a third of the bytes of filled boxes. */
const rects = (list: XY[], w: number, h: number, c: string) => `<path d="${list.map(([x, y]) => `M${r1(x)} ${r1(y + h / 2)}h${w}`).join('')}" class="ti-r${c}" stroke-width="${h}"/>`;
const grid = (n: number, cols: number, x: number, y: number, dx: number, dy: number, from = 0) => Array.from({ length: n }, (_, k): XY => [x + ((k + from) % cols) * dx, y + Math.floor((k + from) / cols) * dy]);
/** Many equal dots as one path (class ti-dot: round caps, the stroke width is the diameter). */
const dots = (list: XY[], d: number, c: string) => `<path d="${list.map(([x, y]) => `M${x} ${y}h0`).join('')}" class="ti-dot ${c}" stroke-width="${d}"/>`;
/** Style sheet without the white space that only helps its authors. */
export const tight = (css: string) => css.replace(/\s+/g, ' ').replace(/ ?([{};,]) ?/g, '$1').replace(/: /g, ':').replace(/;}/g, '}').trim();
/** Dark lines that cut a surface into equal cells. */
const cuts = (x: number, y: number, w: number, h: number, cols: number, rows: number) =>
  `<path d="${times(cols - 1, (i) => `M${r1(x + (w / cols) * (i + 1))} ${y}v${h}`)}${times(rows - 1, (j) => `M${x} ${r1(y + (h / rows) * (j + 1))}h${w}`)}" class="ti-cut"/>`;
export const ROW = 8;

/* ═════════ hall 1: training. Three cells of one picture, 150 + 640 + 210 wide, 420 high, floor at 404 ═════════ */
export const TH = 420;
const FLOOR = 404;
const sx = (i: number) => 40 + i * 80;
const STAFF: Look[] = [{ skin: 2, arm: 'up' }, { skin: 1, hair: 1, arm: 'up' }, { skin: 3, hair: 2, arm: 'out' }, { skin: 1, hair: 1, arm: 'out' }];

/** Person at (0, 0) whose legs and torso come from the shared part `man`. */
const figure = (u: string, look: Look) => `<use href="#${u}-man"/>` + person(0, 0, look).match(/<(?:path|circle)[^>]*>/g)!.slice(2).join('');
/** Shared parts (ids carry the variant because several plates can sit on one page). */
export const sprites = (u: string) =>
  // a page of training data, 32 × 38, hanging from (0, 0)
  `<g class="art" id="${u}-doc">${pa('M-16 0h23l9 9v29h-32z', 'a')}${pa('M7 0l9 9h-9z', 'd')}${r(-10, 9, 12, 3, 'p')}${r(-10, 16, 20, 3, 'p')}${r(-10, 23, 20, 3, 'p')}${r(-10, 30, 13, 3, 'p')}</g>` +
  // staff: arm up (two looks) and arm out (two looks)
  `<g class="art" id="${u}-man">${person(0, 0).match(/<path[^>]*>/g)!.slice(0, 2).join('')}</g>` +
  STAFF.map((x, i) => `<g class="art" id="${u}-w${i}">${figure(u, x)}</g>`).join('') +
  // one GPU station: model replica (four layers) above a cabinet with the GPU on its front
  `<g class="art" id="${u}-rep">${g('ti-hw', pa(links(3, 4, 22, 25, 107), 'ti-link') + times(4, (l) => r(-31, 100 + l * 25, 62, 14, 'a', 4)) + dots(grid(12, 3, -22, 107, 22, 25), 7, 'ti-p'))}</g>` +
  `<g class="art" id="${u}-pkt">${r(-13, -13, 26, 14, 'n', 3)}${r(-10, -10.5, 20, 9, 'a')}</g>` +
  `<g class="art" id="${u}-gpu">${r(-33, 198, 66, 124, 'n', 4)}${g('ti-hg', r(-28, 203, 56, 62, 'c', 3) + r(-13, 207, 26, 54, 'a', 2) + rects([[-10, 210.5], [1, 223], [-10, 235.5], [1, 248]], 9, 10, 'd') + rects([[1, 210.5], [-10, 223], [1, 235.5], [-10, 248]], 9, 10, 'b'))}${g('ti-hm', rects(grid(6, 2, -25, 208, 41, 18.5), 9, 14, 'a'))}${times(2, (i) => r(-27, 271 + i * 9, 54, 6, 'm', 1) + r(-24, 273 + i * 9, 8 + i * 9, 2, 'g'))}</g>`;

/** Links between `rows` rows of `n` dots (dx apart, dy between rows, first row at y): straight down, then zigzags that skip 0 or 1 dot. */
function links(n: number, rows: number, dx: number, dy: number, y: number) {
  const x = (i: number) => (i - (n - 1) / 2) * dx;
  let d = times(n, (i) => `M${x(i)} ${y}v${(rows - 1) * dy}`);
  for (let l = 0; l < rows - 1; l++)
    for (const [step, first] of [[1, 0], [2, 0], [2, 1]] as const)
      for (const down of [1, -1]) {
        const turns = Math.floor((n - 1 - first) / step);
        if (turns > 0) d += `M${x(first)} ${y + (down > 0 ? l : l + 1) * dy}l` + Array.from({ length: turns }, (_, k) => `${step * dx} ${(k % 2 ? -down : down) * dy}`).join(' ');
      }
  return d;
}
const use = (u: string, id: string, x: number, y = 0, cls = '', k = 1, flip = false) =>
  `<use href="#${u}-${id}"${cls && ` class="${cls}"`} ${flip || k !== 1 ? `transform="translate(${x} ${y})scale(${flip ? `${-k} ${k}` : k})"` : `x="${x}"${y ? ` y="${y}"` : ''}`}/>`;
/** Shared staff figure `w`, feet on the floor at (x, y). */
const staff = (u: string, w: number, x: number, y: number, k: number, flip = false, cls = '') => use(u, `w${w}`, x, y, cls, k, flip);

/** Tank of mixed training data, cut open; its lift feeds the overhead rail. */
export const silo = (u: string) =>
  `<g class="ti-wide">${pa('M75 92V42H152', 'ti-tube') + pa('M75 92V42H152', 'flow')}</g>` +
  g('ti-h2', pa('M44 330l-8 74h-12l10 -74zM116 330l10 74h-12l-8 -74z', 'd') + r(28, 366, 94, 5, 'd') + pa('M16 118a59 34 0 0 1 118 0z', 'b') + r(16, 118, 118, 212, 'a', 4) + r(16, 118, 14, 212, 'b', 4) + r(12, 112, 126, 10, 'd', 3) + r(12, 324, 126, 10, 'd', 3)) +
  r(32, 134, 88, 154, 'night', 5) +
  times(12, (i) => use(u, 'doc', 47 + (i % 3) * 29, 152 + Math.floor(i / 3) * 33 + (i % 3 === 1 ? 5 : 0), `ti-h${(i * 5 + (i > 5 ? 1 : 0)) % 8}`, 0.78)) +
  staff(u, 0, 75, FLOOR, 1.75);

/** Row of eight stations between the overhead rail and the ring conveyor. */
export const rail = (u: string) =>
  pa('M133 0V36', 'ti-tube ti-tall') + r(0, 36, 640, 12, 'm') + r(0, 45, 640, 3, 'n') +
  times(ROW, (i) => r(sx(i) - 8, 32, 16, 10, 'n', 2) + pa(`M${sx(i)} 42v12`, 'sn') + use(u, 'doc', sx(i), 52, `ti-h${i}`));
export const replicas = (u: string) => times(ROW, (i) => use(u, 'rep', sx(i)));
export const cabinets = (u: string) => times(ROW, (i) => use(u, 'gpu', sx(i)) + `<text x="${sx(i)}" y="311" class="ti-n"><tspan class="ti-w0">GPU </tspan>${i + 1}</text>`);
/** Gradient of GPU i in eight parts; part i is the one it finishes first. */
export const towers = () => {
  const all = Array.from({ length: ROW }, (_, i) => i);
  return (
    `<path d="${all.map((i) => `M${sx(i) - 28} 101h56v88h-56z`).join('')}" class="ti-frame"/>` +
    times(ROW, (i) => `<path d="M${sx(i) - 27} 102h54v86h-54z" class="a ti-h${i}"/>`) +
    rects(all.map((i) => [sx(i) - 27, 102]), 54, 86, 'g ti-rest') +
    rects(all.map((i) => [sx(i) - 27, 102 + i * 10.75]), 54, 10.7, 'g ti-own') +
    `<path d="${times(ROW - 1, (j) => `M13 ${r1(112.75 + j * 10.75)}h614`)}" class="ti-cut" stroke-dasharray="54 26"/>`
  );
};
const LOOP = 'M46 336H594a30 30 0 0 1 0 60H46a30 30 0 0 1 0 -60z';
export const ring = (u: string) =>
  pa(times(ROW, (i) => `M${sx(i) - 5} 322h10v12h-10z`), 'n') + r(38, 344, 564, 44, 'night') +
  `<path d="M96 356h92l-9 -7M452 356h92l-9 -7M188 377H96l9 7M544 377h-92l9 7" class="ti-way"/>` +
  [46, 594].map((x) => ci(x, 366, 27, 'm') + `<path d="M${x} 342v48M${x - 21} 354l42 24M${x - 21} 378l42 -24" class="ti-spoke spin" style="transform-origin:${x}px 366px"/>` + ci(x, 366, 7, 'g')).join('') +
  `<path d="${LOOP}" class="ti-belt"/><path d="${LOOP}" class="ti-tread"/>` +
  times(ROW, (i) => `<use href="#${u}-pkt" class="ti-ride ti-h${i}" style="--i:${i}"/>`);

/** Board with the falling loss and an engineer. */
const CURVE = 'M34 72C44 128 58 154 78 168L86 164L96 176L108 173L120 183L134 181L148 189L162 187L178 192';
export const lossBoard = (u: string) =>
  r(98, 226, 8, 178, 'm') + r(70, 398, 64, 6, 'n', 2) + r(8, 44, 194, 186, 'n', 6) + r(15, 51, 180, 172, 'night', 3) +
  pa('M34 96h146M34 128h146M34 160h146', 'ti-grid') + pa('M34 62V200H184', 'ti-axis') + `<path d="${CURVE}" class="ti-loss"/>` + `<circle cx="178" cy="192" r="7" class="g pulse"/>` +
  g('ti-hw ti-wide', staff(u, 1, 40, FLOOR, 2.5) + at(172, FLOOR, 2.100, plant(0, 0)));

/** One station enlarged, 640 × 420: batch in at the top, four layers, prediction out at the bottom. */
export const machine = (u: string) =>
  pa('M133 0V36', 'ti-tube ti-tall') + r(0, 36, 640, 12, 'm') + r(0, 45, 640, 3, 'n') + times(4, (i) => (i === 1 ? '' : r([46, 0, 512, 594][i]! - 8, 32, 16, 10, 'n', 2) + pa(`M${[46, 0, 512, 594][i]} 42v12`, 'sn') + use(u, 'doc', [46, 0, 512, 594][i]!, 52, `ti-h${[2, 0, 6, 7][i]}`, 0.7))) +
  r(308, 32, 24, 12, 'n', 2) + pa('M320 42v12', 'sn') + pa('M262 88h116l-26 26h-64z', 'm') + use(u, 'doc', 320, 50, 'ti-h0', 1.35) + pa('M262 88h116l-10 10h-96z', 'm') +
  r(186, 110, 268, 222, 'n', 10) + r(196, 120, 248, 202, 'night', 5) +
  g('ti-hw', pa(links(6, 4, 38, 50, 146), 'ti-link'), 'translate(320 0)') +
  g('ti-hw', times(4, (l) => r(206, 132 + l * 50, 228, 28, 'a', 7) + '') + [0, 1].map((on) => dots(grid(24, 6, 225, 146, 38, 50).filter((_, k) => Number(((k % 6) * 3 + Math.floor(k / 6) * 2) % 5 < 2) === on), 14, on ? 'ti-g' : 'ti-p')).join('')) +
  // forward: down on the left; backward: up on the right in the colour of this GPU's batch
  pa('M138 122h28v158h14l-28 32l-28 -32h14z', 'g') + g('ti-h0', pa('M474 312h28v-158h14l-28 -32l-28 32h14z', 'a')) +
  pa('M204 332h232l14 14h-260z', 'm');

/** 8 GPUs (columns) × 8 parts of the gradient (rows): before, after the first 7 steps, after 14 steps. */
export const matrix = (state: 0 | 1 | 2) =>
  r(0, 0, 100, 76, 'n', 4) +
  (state === 2 ? r(4, 4, 92, 68, 'g') : times(ROW, (i) => r(4 + i * 11.5, 4, 11.5, 68, `${state ? 'c' : 'a'} ti-h${i}`)) + (state ? rects(Array.from({ length: ROW }, (_, i): XY => [4 + i * 11.5, 4 + i * 8.5]), 11.5, 8.5, 'g') : '')) +
  cuts(4, 4, 92, 68, ROW, ROW);
/* ═════════ hall 2: inference. Cells 250 + 500 + 250 wide, 420 high ═════════ */
/** The four people being served; the same colour follows them through queue, batch, KV cache and answer. */
export const PEOPLE = [5, 1, 7, 4];
const NEXT = 0; // hue of the person who takes over the freed place
const phone = r(10, -27, 7, 12, 'n', 1.5) + r(11.200, -25.500, 4.600, 8.500, 'p', 0.5);
const LOOKS: Look[] = [{ skin: 1, hair: 1 }, { skin: 2, hair: 0 }, { skin: 3, hair: 2 }, { skin: 1, hair: 0 }];

const DIE = { x: 187, y: 108, dx: 25.6, dy: 25.6, s: 21.6 };
/** All 40 cells of the die in one colour, separated by the die's own violet. */
const cells = (u: string, c: string) => r(DIE.x, DIE.y, 124, 200.8, c) + `<use href="#${u}-mesh"/>`;
const mesh = (u: string) => `<path id="${u}-mesh" d="${times(4, (i) => `M${r1(DIE.x + 23.6 + i * DIE.dx)} ${DIE.y}v201`)}${times(7, (j) => `M${DIE.x} ${r1(DIE.y + 23.6 + j * DIE.dy)}h124`)}" class="ti-mesh"/>`;
const lit = (cells: number[], c = 'g') => rects(cells.map((k) => [DIE.x + (k % 5) * DIE.dx, Math.round((DIE.y + Math.floor(k / 5) * DIE.dy) * 10) / 10]), DIE.s, DIE.s, c);
export const serveSprites = (u: string) =>
  LOOKS.map((l, i) => `<g class="art" id="${u}-p${i}">${figure(u, { ...l, arm: 'type' })}<use href="#${u}-phone"/></g>`).join('') +
  `<g class="art" id="${u}-phone">${phone}</g>` + mesh(u) +
  // the opened GPU: weights (green) and KV cache in HBM on both sides of the compute die
  `<g class="art" id="${u}-big">${r(30, 56, 440, 288, 'n', 16)}${g('ti-hg', r(42, 68, 416, 264, 'c', 10) + r(180, 76, 140, 248, 'a', 8) + cells(u, 'd'))}` +
  g('ti-hm', r(54, 76, 110, 248, 'd', 6) + r(336, 76, 110, 248, 'd', 6) + times(4, (i) => r(342, 106 + i * 54, 98, 49, 'night', 3))) +
  g('ti-hw', r(60, 106, 98, 209, 'a') + `<path d="${times(4, (k) => `M60 ${r1(118.3 + k * 53.2)}h32M108 ${r1(144.9 + k * 53.2)}h50`)}" class="ti-rb" stroke-width="24.6"/><path d="${times(7, (k) => `M60 ${r1(130.6 + k * 26.6)}h98`)}" class="ti-seam"/><path d="M92 106v209M130 106v209M108 132.6v182" class="ti-seam" stroke-dasharray="24.6 28.6"/>`) +
  rects(grid(12, 2, 164, 116, 156, 33), 16, 7, 'g') + '</g>';

/** KV cells in the four compartments; compartment 3 can be handed over to the next person. */
const kv = (row: number, n: number, c = 'a') => rects(grid(n, 5, 347, 111 + row * 54, 18, 21), 15.5, 18, c);
/** state both: three rows that never change; busy / swap: what is in the third row. */
export const cache = (state: 'both' | 'busy' | 'swap') =>
  state === 'busy' ? g(`ti-h${PEOPLE[2]}`, kv(2, 8)) : state === 'swap' ? g(`ti-h${NEXT}`, kv(2, 3) + '<rect x="344.5" y="216.5" width="93" height="44" rx="2" class="ti-dash"/>') : [9, 6, 0, 5].map((k, i) => (k ? g(`ti-h${PEOPLE[i]}`, kv(i, k)) : '')).join('');
/** Wide yellow connectors: everything on that side is being read. */
export const read = (both = false) => rects(grid(both ? 12 : 6, both ? 2 : 1, 158, 111, 156, 33), 28, 17, 'g');
export const glow = () => lit([1, 5, 8, 12, 14, 18, 21, 25, 27, 33, 36, 39]);
export const plinth = () => pa('M96 344h308l26 60h-360z', 'n') + r(150, 358, 200, 30, 'night', 5) + times(6, (i) => r(164 + i * 30, 367, 20, 12, i % 2 ? 'm' : 'g', 2)) + `<g class="ti-wide">${pa('M470 88h30', 'ti-tube') + pa('M470 88h30', 'flow') + r(0, 372, 84, 12, 'm') + r(0, 382, 84, 3, 'n') + pa('M0 378H84', 'ti-move')}</g>`;

const bubble = (x: number, y: number, h: number) => g(`ti-h${h}`, r(x, y, 62, 42, 'a', 9) + pa(`M${x + 22} ${y + 40}l8 14l10 -14z`, 'a') + r(x + 10, y + 11, 42, 5, 'p', 2) + r(x + 10, y + 23, 28, 5, 'p', 2));
const slot = (i: number, h: number) => g(`ti-h${h}`, r(38, 72 + i * 28, 174, 22, 'a', 4) + r(48, 80 + i * 28, 60 + ((i * 37) % 50), 6, 'p', 2) + ci(200, 83 + i * 28, 5, 'g'));
/** Waiting line, scheduler board and the tray that carries one batch. */
export const queue = (u: string) =>
  r(60, 0, 8, 30, 'm') + r(182, 0, 8, 30, 'm') + r(22, 28, 206, 166, 'n', 8) + r(30, 36, 190, 150, 'night', 4) +
  PEOPLE.map((h, i) => (i === 2 ? `<g data-show="0">${slot(i, h)}</g><g data-show="3">${slot(i, NEXT)}</g>` : slot(i, h))).join('') +
  bubble(10, 250, NEXT) + bubble(76, 236, 6) +
  use(u, 'p1', 30, FLOOR, `ti-h${NEXT}`, 2.6) + use(u, 'p2', 89, FLOOR, 'ti-h6', 2.6) +
  r(138, 372, 112, 12, 'm') + r(138, 382, 112, 3, 'n') + pa('M138 378H250', 'ti-move') + r(152, 384, 6, 20, 'n') + r(226, 384, 6, 20, 'n') + r(142, 362, 104, 10, 'n', 3) + `<path d="M194 300V224M182 236l12 -13l12 13" class="ti-up"/>`;
/** The four pages of this batch; the third one changes hands in step 3. */
export const tray = (u: string) => {
  const page = (i: number, h: number) => use(u, 'doc', 164 + i * 20, 316, `ti-h${h}`, 1.2);
  return PEOPLE.map((h, i) => (i === 2 ? `<g data-show="0">${page(i, h)}</g><g data-show="3">${page(i, NEXT)}</g>` : page(i, h))).join('');
};

const DROPS = [6, 3, 7, 4];
export const answers = (u: string) =>
  `<path d="M0 88H201" class="ti-tube ti-wide"/><path d="M0 88H201" class="flow ti-wide"/><path d="M30 88H201M116 0V88" class="ti-tube ti-tall"/>` +
  PEOPLE.map((h, i) => {
    const x = 30 + i * 57;
    const drops = rects(grid(DROPS[i]!, 1, x - 17, 112, 0, 28), 34, 21, 'a');
    return g(`ti-h${h} ti-drop`, i === 2 ? `<g data-show="0">${drops}</g><g data-show="3">${ci(x, 266, 25, 'leaf')}<path d="M${x - 11} 267l8 8l15 -17" class="ti-tick"/></g>` : drops) + r(x - 13, 78, 26, 26, 'n', 3) + use(u, `p${i}`, x - 4, FLOOR, `ti-h${h}`, 2.500);
  }).join('');

/* step 4: the same GPU twice, 500 × 322 */
const small = (u: string, over: string) => `<g transform="translate(84 26) scale(.72)"><use href="#${u}-big"/>${over}${['權重', '核心', 'KV'].map((t, i) => `<text x="${[109, 250, 391][i]}" y="99" class="ti-n">${t}</text>`).join('')}</g>` + use(u, 'p0', 40, 318, 'ti-h5', 2.700);
const word = (x: number, y: number, w: number, t: string, c = 'a') => r(x, y, w, 30, c, 5) + `<text x="${x + w / 2}" y="${y + 21}" class="ti-w">${t}</text>`;
const PROMPT: Array<[string, number]> = [['請', 40], ['幫', 40], ['我', 40], ['寫', 40], ['請假', 58], ['信', 40]];
export const prefill = (u: string) => {
  let x = 115;
  const tokens = PROMPT.map(([t, w]) => { const s = { t, w, x }; x += w + 8; return s; });
  return (
    tokens.map((k, i) => `<path d="M${k.x + k.w / 2} 38V50L${221 + i * 17.200} 72V84" class="ti-in"/>`).join('') +
    small(u, g('ti-hg', cells(u, 'g')) + g('ti-h5', kv(0, 6))) + g('ti-h5', tokens.map((k) => word(k.x, 8, k.w, k.t)).join('') + word(236, 288, 56, '主管')) + pa('M264 268v18', 'ti-in')
  );
};
export const decode = (u: string) =>
  pa('M264 38V84', 'ti-in') +
  small(u, [0, 1, 2, 3].map((i) => g(`ti-h${PEOPLE[i]}`, kv(i, [8, 7, 9, 6][i]!))).join('') + `<g class="pulse">${lit([2, 13, 26, 37])}</g>` + read(true)) +
  g('ti-h5', word(236, 8, 56, '主管') + word(236, 288, 56, '您好')) + pa('M264 268v18', 'ti-in') + pa('M298 303H458V23H302', 'ti-back') + pa('M311 13l-12 10l12 10', 'ti-back2');

/* step 5: the HBM as a warehouse; wall 226 × 344, shelves 734 × 344 */
export const wall = () =>
  g('ti-hw', r(0, 0, 226, 344, 'a') + `<path d="${times(5, (k) => `M0 ${r1(19.1 + k * 76.4)}h36M189 ${r1(19.1 + k * 76.4)}h37`)}${times(4, (k) => `M73 ${r1(57.3 + k * 76.4)}h79`)}" class="ti-rb" stroke-width="38.2"/><path d="${times(8, (k) => `M0 ${r1(38.2 * (k + 1))}h226`)}" class="ti-seam ti-seam--l"/><path d="M36 0v344M113 0v344M189 0v344M73 38.2v306M152 38.2v306" class="ti-seam ti-seam--l" stroke-dasharray="38.2"/>`);
const SHELF = [[7, 4], [9, 6], [0, 0], [4, 8]] as const;
export const shelves = (u: string) =>
  SHELF.map(([p, o], i) => {
    const y = i * 88;
    const cell = (k: number, from: number, c: string) => rects(grid(k, 16, 98, y + 13, 39.500, 0, from), 34, 54, c);
    const free = (k: number, from: number) => pa(grid(k, 16, 99, y + 14, 39.500, 0, from).map(([bx, by]) => `M${bx} ${by}h32v52h-32z`).join(''), 'ti-free');
    return (
      r(0, y, 734, 80, 'night', 5) +
      g(`ti-h${PEOPLE[i]}`, r(0, y, 86, 80, 'c', 5) + (p ? use(u, `p${i}`, 36, y + 80, '', 2.050) + cell(p, 0, 'c') + cell(o, p, 'a') + free(16 - p - o, p + o) + `<rect x="${98 + (p + o - 1) * 39.500 - 3}" y="${y + 10}" width="40" height="60" rx="3" class="ti-new pulse"/>` : pa(`M22 ${y + 80}v-54h40v54z`, 'd') + ci(56, y + 54, 2.500, 'g') + free(16, 0)))
    );
  }).join('');

/* ═════════ hall 3: the production line. Rooms 164 high, belt at 136, floor at 160 ═════════ */
export const RH = 164;
const BELT = 136;
const belt = (w: number, back = false) =>
  r(0, BELT, w, 11, 'm') + r(0, 145, w, 3, 'n') + `<path d="${back ? `M${w} 141H0` : `M0 141H${w}`}" class="ti-move"/>` + times(Math.round(w / 76), (i) => r(34 + i * 76, 148, 6, 12, 'n'));
const NET: Array<[number, number]> = [[-38, 10], [-24, -22], [-22, 26], [2, -40], [0, 0], [6, 34], [28, -28], [30, 14], [42, -6]];
const NETL = [[0, 1], [0, 2], [0, 4], [1, 3], [1, 4], [2, 4], [2, 5], [3, 4], [3, 6], [4, 5], [4, 6], [4, 7], [5, 7], [6, 7], [6, 8], [7, 8]] as const;
export const lineSprites = (u: string) =>
  `<g class="art" id="${u}-rack">${r(0, 34, 34, 126, 'n', 3) + rects(grid(9, 1, 4, 40, 0, 12), 26, 9, 'b') + rects(grid(3, 1, 4, 52, 0, 36), 26, 9, 'a') + pa(times(9, (i) => `M7 ${44.500 + i * 12}h${4 + ((i * 5) % 9)}`), 'sg')}</g>` +
  `<g class="art" id="${u}-bad">${pa('M-16 0h23l9 9v29h-32z', 'm')}${pa('M-7 11l14 15M7 11l-14 15', 'ti-x')}</g>` +
  `<g class="art" id="${u}-net">${g('ti-hw', ci(0, 0, 50, 'c') + pa(NETL.map(([a, b]) => `M${NET[a]![0]} ${NET[a]![1]}L${NET[b]![0]} ${NET[b]![1]}`).join(''), 'ti-net') + NET.map(([x, y], i) => ci(x, y, i === 4 ? 9 : 5.500, i === 4 ? 'g' : i % 3 === 1 ? 'p' : 'a')).join(''))}</g>` +
  // the model after post-training: a small robot, feet at (0, 0), 64 high
  `<g class="art" id="${u}-bot">${g('ti-hw', pa('M0 -60v-7', 'sn') + ci(0, -68, 3, 'g') + r(-20, -53, 5, 11, 'd', 2) + r(15, -53, 5, 11, 'd', 2) + r(-17, -61, 34, 27, 'p', 9) + r(-13, -55, 26, 15, 'night', 6) + ci(-5.500, -47.500, 2.800, 'g') + ci(5.500, -47.500, 2.800, 'g') + r(-10, -10, 7, 10, 'd', 2) + r(3, -10, 7, 10, 'd', 2) + r(-14, -33, 28, 24, 'a', 7) + r(-7, -27, 14, 9, 'c', 2) + pa('M-14 -28q-8 4 -7 13M14 -28q8 4 7 13', 'ti-limb'))}</g>`;

const bin = (x: number) => pa(`M${x} 124h44l-5 36h-34z`, 'd') + r(x - 3, 119, 50, 7, 'n', 2) + pa(`M${x + 13} 132l2 21M${x + 22} 132v21M${x + 31} 132l-2 21`, 'ti-rib');
const doc = (u: string, x: number, h: number, y = BELT - 38) => use(u, 'doc', x, y, `ti-h${h}`);
const bad = (u: string, x: number, y = BELT - 38, turn = 0) => `<use href="#${u}-bad" transform="translate(${x} ${y})${turn ? ` rotate(${turn})` : ''}"/>`;
const token = (x: number, y: number) => r(x, y, 17, 17, 'g', 3);
const funnel = (x: number) => pa(`M${x - 24} 64h48l-14 18h-20z`, 'm') + r(x - 10, 80, 20, 8, 'n', 1);
const tick = (x: number, y: number, k = 1) => `<path d="M${x - 5 * k} ${y}l${4 * k} ${4 * k}l${7 * k} ${-8 * k}" class="ti-ok"/>`;

export interface Room { id: string; name: string; note: string; hue: string; w: number; draw: (u: string) => string }
export const DATA_ROOMS: Room[] = [
  { id: 'collect', name: '資料收集', note: '網頁、書籍、程式碼', hue: 'devtools-data-mlops', w: 227, draw: (u) =>
    r(20, 12, 48, 42, 'p', 4) + r(20, 12, 48, 10, 'a', 4) + r(26, 28, 20, 20, 'b', 2) + r(50, 28, 13, 4, 'b', 1) + r(50, 36, 13, 4, 'b', 1) + r(50, 44, 13, 4, 'b', 1) +
    g('ti-h1', pa('M113 22c-7 -6 -18 -7 -28 -5v36c10 -2 21 -1 28 4c7 -5 18 -6 28 -4v-36c-10 -2 -21 -1 -28 5z', 'a')) + pa('M113 20c-6 -5 -15 -6 -24 -4.500v32c9 -1.500 18 -.5 24 4c6 -4.500 15 -5.500 24 -4v-32c-9 -1.500 -18 -.5 -24 4.500z', 'p') + pa('M113 20v31M95 24q7 -1 12 2M95 32q7 -1 12 2M95 40q7 -1 12 2M131 24q-7 -1 -12 2M131 32q-7 -1 -12 2M131 40q-7 -1 -12 2', 'sm ti-thin') +
    r(158, 12, 50, 42, 'night', 4) + pa('M172 25l-7 8l7 8M194 25l7 8l-7 8M187 22l-8 22', 'ti-code') +
    [44, 113, 183].map(funnel).join('') + staff(u, 2, 76, 160, 1.9) + belt(227) +
    doc(u, 26, 0) + bad(u, 118) + doc(u, 160, 5) + doc(u, 200, 5) },
  { id: 'filter', name: '品質過濾', note: '剔除低品質、有害內容', hue: 'datacenter-infra', w: 227, draw: (u) =>
    staff(u, 3, 30, 160, 1.9) + belt(227) + bad(u, 66) + 
    pa('M96 136l-10 -44h72l-10 44z', 'halo') + r(80, 28, 84, 66, 'a', 8) + r(88, 36, 68, 34, 'night', 4) + pa('M112 44l18 18M130 44l-18 18', 'ti-x ti-x--hot') + r(92, 78, 60, 8, 'd', 3) + times(5, (i) => ci(100 + i * 11, 82, 2.200, 'g')) + pa('M96 94v8M122 94v8M148 94v8', 'sg') + pa('M122 0v28', 'ti-tube') +
    doc(u, 122, 0) + pa('M150 112q24 -34 44 -6', 'ti-hop') + bad(u, 196, 84, 24) + bin(176) },
  { id: 'dedup', name: '去除重複', note: '一樣的只留一份', hue: 'servers-systems', w: 227, draw: (u) =>
    belt(227) + pa('M84 0v18M112 0v18', 'sm') + r(56, 18, 84, 44, 'n', 6) + r(62, 24, 72, 32, 'night', 3) + use(u, 'doc', 78, 27, 'ti-h5', 0.66) + use(u, 'doc', 118, 27, 'ti-h5', 0.66) + pa('M93 36h11M93 43h11', 'ti-eq') + pa('M78 66v20M118 66v20', 'ti-hop') +
    doc(u, 24, 0) + doc(u, 78, 5) + g('ti-h5', '<rect x="100" y="96" width="37" height="42" rx="3" class="ti-ghost"/>') +
    r(158, 0, 60, 9, 'm') + pa('M188 8V30L166 46', 'arm') + ci(188, 30, 5, 'p') + pa('M156 54v-8h20v8', 'ti-grip') + doc(u, 166, 5, 52) + pa('M166 96v18', 'ti-hop') + bin(144) + staff(u, 0, 208, 160, 1.9, true) },
  { id: 'token', name: '分詞', note: '切成一個個 Token', hue: 'semi-equipment-materials', w: 227, draw: (u) =>
    staff(u, 3, 24, 160, 1.9) + belt(227) +
    r(52, 116, 76, 20, 'p') + g('ti-h5', r(52, 116, 76, 5, 'a')) + pa('M58 126h12M76 126h12M94 126h12M112 126h12', 'sm') +
    r(66, 10, 98, 38, 'a', 6) + r(76, 18, 78, 20, 'night', 3) + times(4, (i) => r(81 + i * 18, 22, 13, 12, 'g', 2)) + r(72, 48, 8, 88, 'd') + r(150, 48, 8, 88, 'd') + `<g class="ti-press">${r(84, 48, 62, 10, 'm')}${times(4, (i) => pa(`M${86 + i * 16} 58h12v40l-6 12l-6 -12z`, 'n'))}</g>` +
    token(132, 119) + token(166, 119) + token(188, 119) + token(210, 119) },
];
export const MODEL_ROOMS: Room[] = [
  { id: 'pretrain', name: '預訓練', note: '練習猜下一個字，最耗算力', hue: 'ai-accelerators', w: 288, draw: (u) =>
    [14, 54, 200, 240].map((x) => use(u, 'rack', x, 0, 'ti-hg')).join('') +
    pa('M88 56C104 50 100 66 112 70M88 92C100 96 96 92 104 92M200 56C184 50 188 66 176 70M200 92C188 96 192 92 184 92', 'flow') + belt(288, true) +
    r(112, 128, 64, 8, 'd', 3) + use(u, 'net', 144, 76, '', 1.040) + token(268, 119) + token(246, 119) + staff(u, 0, 98, 160, 1.9, false, 'ti-hp') },
  { id: 'post', name: '後訓練', note: 'SFT、RLHF：學當助理', hue: 'physical-ai', w: 230, draw: (u) =>
    r(14, 10, 140, 74, 'd', 5) + r(20, 16, 128, 62, 'night', 2) + g('ti-h5', r(28, 22, 62, 14, 'a', 5)) +
    r(28, 44, 50, 26, 'p', 4) + r(34, 50, 30, 4, 'm', 1) + r(34, 58, 38, 4, 'm', 1) + ci(78, 44, 9, 'leaf') + tick(77, 45, 0.9) + r(92, 44, 48, 26, 'm', 4) + r(98, 50, 34, 4, 'p', 1) + r(98, 58, 20, 4, 'p', 1) + g('ti-h0', ci(140, 44, 9, 'a')) + pa('M136 40l8 8M144 40l-8 8', 'ti-ok') +
    staff(u, 1, 176, 160, 2.1, true) + staff(u, 0, 212, 160, 1.9, true, 'ti-hp') + belt(230, true) + use(u, 'bot', 84, BELT, '', 0.780) },
  { id: 'eval', name: '評測', note: '考過能力與安全才放行', hue: 'networking-optics', w: 200, draw: (u) =>
    staff(u, 2, 166, 160, 1.9, true) + belt(200, true) +
    pa('M40 136V46a34 34 0 0 1 34 -34h20a34 34 0 0 1 34 34v90h-13V50a24 24 0 0 0 -24 -24h-14a24 24 0 0 0 -24 24v86z', 'a') + times(5, (i) => ci(46.500, 60 + i * 15, 2.400, 'g') + ci(121.500, 60 + i * 15, 2.400, 'g')) + pa('M58 70h52M58 92h52', 'scan') + use(u, 'bot', 84, BELT, '', 1.200) +
    r(142, 14, 48, 66, 'p', 4) + r(156, 9, 20, 9, 'd', 2) + times(3, (i) => ci(153, 30 + i * 17, 6, 'leaf') + tick(152.500, 30.500 + i * 17, 0.6) + r(163, 28 + i * 17, 21, 4, 'b', 1)) },
  { id: 'deploy', name: '部署上線', note: '上線服務，持續監控', hue: 'cloud-neocloud', w: 190, draw: (u) =>
    r(18, 12, 76, 142, 'n', 10) + r(24, 20, 64, 126, 'c', 5) + r(30, 26, 40, 14, 'p', 5) + g('ti-h5', r(44, 45, 38, 14, 'a', 5)) + use(u, 'bot', 56, 138, '', 1.060) +
    r(106, 12, 74, 48, 'n', 4) + r(111, 17, 64, 38, 'night', 2) + pa('M116 46l10 -9l9 4l11 -14l10 6l14 -9', 'ti-code') +
    use(u, 'p0', 114, 160, 'ti-h5', 2) + staff(u, 0, 168, 160, 2, true, 'ti-h1') },
];
/** The product after each stage, 96 × 48. */
export const goods = (u: string): string[] => [
  use(u, 'doc', 18, 6, 'ti-h0') + bad(u, 38, 8) + use(u, 'doc', 58, 5, 'ti-h5') + use(u, 'doc', 78, 8, 'ti-h5'),
  use(u, 'doc', 26, 6, 'ti-h0') + use(u, 'doc', 64, 6, 'ti-h5'),
  times(8, (i) => token(9 + (i % 4) * 21, 6 + Math.floor(i / 4) * 21)),
  use(u, 'net', 48, 24, '', 0.460),
  use(u, 'bot', 48, 47, '', 0.660),
];
/** One small batch on its way through rooms 1 to 3 (hue, or -1 for a page that gets thrown out), 200 × 40. */
export const BATCH = [[0, -1, 5, 5, 2], [0, 5, 5, 2], [0, 5, 2]];
export const pages = (u: string, list: number[]) => list.map((h, i) => (h < 0 ? bad(u, 18 + i * 40, 1) : use(u, 'doc', 18 + i * 40, 1, `ti-h${h}`))).join('');
