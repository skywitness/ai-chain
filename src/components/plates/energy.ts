// Drawing parts and layout of the 電力與能源 plate (art/energy.astro). Every part is drawn once in its own coordinates
// (ground at y = 0, up is negative) and placed by CSS: side by side in the panorama, on three stacked terraces on phones.
// l = power plants, m = lines and substation, r = AI campus; o1, o2, cs = meter, generators and transformer inside the fence.
import { r, ci, pa, times, person } from './draw';

const n1 = (v: number) => Math.round(v * 10) / 10;
type Box = [x: number, y: number, w: number, h: number];
/** Many rectangles of one colour as a single path (racks, windows, panels). */
const boxes = (list: Box[], c: string) => pa(list.map(([x, y, w, h]) => `M${n1(x)} ${n1(y)}h${n1(w)}v${n1(h)}h${n1(-w)}z`).join(''), c);
const row = <T>(n: number, f: (i: number) => T) => Array.from({ length: n }, (_, i) => f(i));
const g = (x: number, y: number, s: number, body: string) => `<g transform="translate(${x} ${y})${s === 1 ? '' : ` scale(${s})`}">${body}</g>`;
const hue = (id: string, body: string) => `<g style="--k:var(--hue-${id})">${body}</g>`;
const NUC = 'networking-optics', GAS = 'semi-equipment-materials', SUN = 'servers-systems', BAT = 'foundation-models', FUEL = 'cloud-neocloud', DC = 'datacenter-infra', GRID = 'energy-power';

// ───────────── scenery ─────────────
const fir = (x: number, y: number, s: number) => g(x, y, s, pa('M-2 0h4v-8h-4z', 'trunk') + pa('M0 -44L13 -6H-13z', 'leaf') + pa('M0 -44L13 -6H0z', 'leaf2'));
const bush = (x: number, y: number, s: number) => g(x, y, s, pa('M-16 0a9 9 0 0 1 5 -15a11 11 0 0 1 20 -2a9 9 0 0 1 7 17z', 'leaf') + pa('M2 0c6 -4 8 -11 7 -17a9 9 0 0 1 7 17z', 'leaf2'));
const cloud = (x: number, y: number, s: number) => g(x, y, s, pa('M-34 0a13 13 0 0 1 4 -25a20 20 0 0 1 37 -6a14 14 0 0 1 24 9a11.500 11.500 0 0 1 3 22z', 'cloud'));
const sun = (x: number, y: number, rad: number) => ci(x, y, rad * 1.32, 'halo') + ci(x, y, rad, 'g');

// ───────────── power plants ─────────────
const coolingTower =
  r(-86, -22, 172, 22, 'd') + pa(`M-84 -20${times(8, (i) => `L${-73.5 + i * 21} -2L${-63 + i * 21} -20`)}`, 'leg') + r(-94, -4, 188, 6, 'pool', 2) +
  pa('M-84 -20C-62 -96 -47 -140 -47 -178C-47 -206 -49 -226 -52 -246H52C49 -226 47 -206 47 -178C47 -140 62 -96 84 -20z', 'p') +
  pa(`M26 -20C20 -96 16 -140 16 -178C16 -206 17 -226 18 -246H52C49 -226 47 -206 47 -178C47 -140 62 -96 84 -20z`, 'c') +
  pa('M58 -20C43 -96 34 -140 34 -178C34 -206 35 -226 37 -246H52C49 -226 47 -206 47 -178C47 -140 62 -96 84 -20z', 'b') +
  pa('M-51.500 -240C-50.500 -234 -50 -229 -49.500 -224H49.500C50 -229 50.500 -234 51.500 -240z', 'a') +
  `<ellipse cx="0" cy="-246" rx="52" ry="7.500" class="b"/><ellipse cx="0" cy="-246" rx="45" ry="5" class="d"/>`;
const steam = `<g class="puff">${ci(-14, -262, 20, 'st')}${ci(12, -274, 26, 'st')}${ci(42, -292, 25, 'st')}${ci(74, -312, 31, 'st')}${ci(114, -326, 27, 'st')}${ci(150, -344, 32, 'st')}${ci(190, -350, 20, 'st')}${ci(216, -360, 12, 'st')}</g>`;

/** Radiation trefoil on a yellow disc. */
const trefoil = (x: number, y: number, rad: number) => {
  const p = (a: number, q: number) => `${n1(x + Math.cos((a * Math.PI) / 180) * q)} ${n1(y + Math.sin((a * Math.PI) / 180) * q)}`;
  const q = rad * 0.78, i = rad * 0.27;
  return ci(x, y, rad, 'g') + pa(row(3, (k) => { const a = k * 120 - 120; return `M${p(a, i)}L${p(a, q)}A${n1(q)} ${n1(q)} 0 0 1 ${p(a + 60, q)}L${p(a + 60, i)}z`; }).join(''), 'n') + ci(x, y, rad * 0.16, 'n');
};
const reactor =
  r(33, -122, 12, 7, 'b', 1) + pa('M0 0V-78a39 39 0 0 1 78 0V0z', 'p') + pa('M52 0V-114.800A39 39 0 0 1 78 -78V0z', 'c') + r(0, -82, 78, 7, 'a') + r(52, -82, 26, 7, 'd') +
  trefoil(27, -50, 15) + r(16, -24, 22, 24, 'd', 2) + r(0, -5, 78, 5, 'b');
/** Turbine hall, cut open: steam turbine stages on the shaft, generator in yellow. */
const turbineHall =
  pa('M-5 -58L7 -73H89L101 -58z', 'd') + r(0, -59, 96, 59, 'p') + r(8, -50, 80, 38, 'night', 3) + pa('M12 -29H86', 'sm') +
  boxes(row(5, (i): Box => [15 + i * 7, -34 - i * 3, 5, 10 + i * 6]).filter((_, i) => i % 2 === 0), 'a') + boxes(row(5, (i): Box => [15 + i * 7, -34 - i * 3, 5, 10 + i * 6]).filter((_, i) => i % 2 === 1), 'b') +
  r(56, -41, 26, 24, 'g', 3) + pa('M62 -41v24M69 -41v24M76 -41v24', 'sn') + r(0, -7, 96, 7, 'c');
const nuclear = hue(NUC, g(86, 0, 0.94, coolingTower) + r(158, -34, 16, 7, 'm') + r(244, -40, 14, 7, 'm') + g(170, 0, 1, reactor) + g(254, 0, 0.84, turbineHall));

const smr = hue(NUC, times(3, (i) => pa(`M${7 + i * 27} -28a12 12 0 0 1 24 0z`, 'p') + pa(`M${22 + i * 27} -39.600a12 12 0 0 1 9 11.600h-9z`, 'c') + r(7 + i * 27, -30, 24, 5, 'a')) + r(0, -26, 92, 26, 'p', 1) + r(0, -26, 92, 5, 'b') + pa('M31.500 -21v21M60 -21v21', 'sb') + boxes(row(6, (i): Box => [6 + i * 14.4, -15, 8, 6]), 'g'));

const stack = (x: number, h: number, w: number) => r(x, -h, w, h, 'p') + r(x + w * 0.62, -h, w * 0.38, h, 'c') + r(x, -h + 5, w, 11, 'a') + r(x, -h + 26, w, 11, 'a') + r(x - 2, -h - 1, w + 4, 4, 'd', 1);
const gasPipe = pa('M-7 4V-14H4', 'gaspipe') + `<circle cx="-7" cy="-14" r="5" class="valve"/>` + r(-8.500, -25, 3, 7, 'd') + r(-12, -27, 10, 3, 'd', 1);
/** Combined cycle: intake, gas turbine (cut open), heat recovery boiler, stacks. */
const gasPlant = hue(GAS,
  gasPipe + stack(80, 150, 12) + stack(99, 176, 15) + pa('M4 -40V0M26 -40V0', 'sm') +
  r(0, -70, 32, 32, 'p', 2) + pa('M4 -63h24M4 -57h24M4 -51h24M4 -45h24', 'sb') + pa('M32 -62L46 -46V-34H32z', 'b') +
  r(0, -38, 58, 38, 'b', 2) + r(5, -33, 48, 25, 'night', 2) + pa('M8 -20.500H50', 'sm') + pa('M10 -30L25 -25V-16L10 -11z', 'm') + pa('M34 -25L48 -31V-10L34 -16z', 'a') + `<path d="M29.500 -28c5 5 5 10 0 15c-5 -5 -5 -10 0 -15z" class="g pulse"/>` +
  pa('M52 -30L64 -88V0H52z', 'd') + r(62, -90, 38, 90, 'c', 2) + r(62, -90, 38, 6, 'a', 1) + pa('M69 -78v62M75 -78v62M81 -78v62M87 -78v62M93 -78v62', 'sbt') + r(62, -8, 38, 8, 'b') +
  r(114, -30, 6, 30, 'm'));

/** Rows of panels standing on the hill, smaller towards the crest. */
const solarField = (rows: { x: number; y: number; n: number; w: number; h: number }[]) =>
  hue(SUN, rows.map(({ x, y, n, w, h }) => {
    const k = h * 0.42, at = (i: number) => x + i * (w + 4);
    return pa(row(n, (i) => `M${n1(at(i) + w / 2)} ${n1(y + h * 0.4)}v${n1(-h * 0.6)}`).join(''), 'post') + pa(row(n, (i) => `M${n1(at(i))} ${y}l${n1(k)} ${-h}h${w}l${n1(-k)} ${h}z`).join(''), 'a') +
      pa(row(n, (i) => `M${n1(at(i))} ${y}l${n1(k)} ${-h}h${n1(w / 3)}l${n1(-k)} ${h}z`).join(''), 'd') +
      pa(row(n, (i) => `M${n1(at(i) + k / 2)} ${n1(y - h / 2)}h${w}${[1, 2].map((j) => `M${n1(at(i) + (w / 3) * j)} ${y}l${n1(k)} ${-h}`).join('')}`).join(''), 'grid');
  }).join(''));

const cell = (x: number, y: number) =>
  g(x, y, 1, r(0, -32, 54, 32, 'p', 2) + r(0, -32, 54, 7, 'a', 1) + r(5, -21, 27, 14, 'night', 2) + r(32, -17, 2.500, 6, 'night') + boxes(row(3, (i): Box => [7.5 + i * 7.6, -18.5, 6, 9]), 'g') + boxes(row(3, (i): Box => [39, -20 + i * 5, 11, 2.5]), 'b') + r(2, -2, 50, 2, 'd'));
const battery = hue(BAT, cell(12, -26) + cell(0, 0));

/** Power transformer with radiators, oil conservator and three bushings. */
const transformer = hue(GRID,
  boxes(row(3, (i): Box => [-6 + i * 5, -33, 3.4, 27]), 'b') + boxes(row(3, (i): Box => [51 + i * 5, -33, 3.4, 27]), 'b') + pa('M41 -36V-46', 'sm') + r(30, -53, 26, 9, 'b', 4) +
  times(3, (i) => r(11.500 + i * 10, -58, 3, 22, 'p') + r(9 + i * 10, -53, 8, 3, 'p', 1) + r(9 + i * 10, -47.500, 8, 3, 'p', 1) + r(9 + i * 10, -42, 8, 3, 'p', 1) + ci(13 + i * 10, -60, 3, 'g')) +
  r(6, -37, 46, 33, 'a', 3) + r(6, -37, 46, 5, 'd', 2) + pa('M31 -29l-9 12h7l-3 10l11 -14h-7l4 -8z', 'p') + r(-6, -5, 72, 5, 'dk', 1));

// ───────────── lines ─────────────
const ARMS = (h: number) => [[h * 0.92, 40], [h * 0.79, 54], [h * 0.66, 45]] as const;
const pylon = (x: number, h: number) => {
  const hw = (y: number) => (y < h * 0.56 ? 25 - (17 * y) / (h * 0.56) : 8 - (3.5 * (y - h * 0.56)) / (h * 0.44));
  const ys = [0, 0.15, 0.285, 0.4, 0.49, 0.56, 0.61, 0.66, 0.725, 0.79, 0.855, 0.92].map((k) => k * h);
  const arm = ARMS(h).map(([y, l]) => `M${-l} ${n1(-y)}L${n1(-hw(y + 11))} ${n1(-y - 11)}M${l} ${n1(-y)}L${n1(hw(y + 11))} ${n1(-y - 11)}M${-l} ${n1(-y)}H${l}M${n1(-l * 0.55)} ${n1(-y)}V${n1(-y - 5.4)}M${n1(l * 0.55)} ${n1(-y)}V${n1(-y - 5.4)}`).join('');
  return g(x, 0, 1,
    pa(ys.slice(0, -1).map((y, i) => `M${n1(-hw(y))} ${n1(-y)}L${n1(hw(ys[i + 1]!))} ${n1(-ys[i + 1]!)}M${n1(hw(y))} ${n1(-y)}L${n1(-hw(ys[i + 1]!))} ${n1(-ys[i + 1]!)}`).join(''), 'lat2') +
    pa(`M-25 0L-8 ${n1(-h * 0.56)}L-4.500 ${n1(-h * 0.96)}L0 ${-h}L4.500 ${n1(-h * 0.96)}L8 ${n1(-h * 0.56)}L25 0${arm}`, 'lat') +
    pa(ARMS(h).map(([y, l]) => `M${-l} ${n1(-y)}v13M${l} ${n1(-y)}v13`).join(''), 'ins') + r(-31, -5, 12, 5, 'm', 1) + r(19, -5, 12, 5, 'm', 1));
};
type P = [number, number];
const span = (a: P, b: P, sag: number) => `M${n1(a[0])} ${n1(a[1])}Q${n1((a[0] + b[0]) / 2)} ${n1((a[1] + b[1]) / 2 + sag * 2)} ${n1(b[0])} ${n1(b[1])}`;
const ends = (x: number, h: number, side: 1 | -1): P[] => ARMS(h).map(([y, l]) => [x + side * l, -y + 13]);
/** One circuit = three conductors: dark cable with the yellow current on top. */
const circuit = (points: P[][], sag: number[]) => {
  const d = points.slice(0, -1).map((a, i) => a.map((p, j) => span(p, points[i + 1]![j]!, sag[i]!)).join('')).join('');
  return pa(d, 'cable') + pa(d, 'live');
};
const gantry = (x: number, w: number, h: number) =>
  pa(`M${x} 0V${-h}M${x + w} 0V${-h}M${x - 6} ${-h}H${x + w + 6}M${x - 6} ${-h + 9}H${x + w + 6}${times(Math.round((w + 12) / 9), (i) => `M${x - 6 + i * 9} ${i % 2 ? -h : -h + 9}l9 ${i % 2 ? 9 : -9}`)}`, 'lat3') +
  pa(row(3, (i) => `M${x + 14 + i * ((w - 28) / 2)} ${-h + 9}v13`).join(''), 'ins');

const LINE = { up: 562, p1: 668, p2: 794, sub: 832 };
/** The second circuit runs on to other customers, behind the campus. */
const farLines = (h: number) => pa(ends(LINE.p1, h, 1).map((p, j) => span(p, ends(LINE.p2, h, 1)[j]!, 9)).join('') + ends(LINE.p2, h, 1).map((p) => span(p, [1240, p[1] - 6], 16)).join(''), 'cable');
const linesArt = (h: number) => {
  const tips: P[] = row(3, (i) => [LINE.up + 13 + i * 10, -60]);
  const drop: P[] = row(3, (i) => [LINE.sub + 14 + i * 20, -96]);
  return pylon(LINE.p1, h) + pylon(LINE.p2, h) + circuit([tips, ends(LINE.p1, h, -1), ends(LINE.p2, h, -1), drop], [10, 12, 14]);
};
const substation = hue(GRID, gantry(LINE.sub, 68, 118) + pa(row(3, (i) => `M${LINE.sub + 14 + i * 20} -96L${LINE.sub + 21.6 + i * 10.6} -62`).join(''), 'cable') + pa(row(3, (i) => `M${LINE.sub + 14 + i * 20} -96L${LINE.sub + 21.6 + i * 10.6} -62`).join(''), 'live')) + g(LINE.sub + 8, 0, 1.06, transformer);

// ───────────── AI campus ─────────────
const fan = (x: number, y: number, rad: number) =>
  ci(x, y, rad, 'c') + `<g class="spin fast" style="transform-origin:${x}px ${y}px">${pa(row(4, (i) => { const a = (i * Math.PI) / 2, q = rad * 0.86; return `M${x} ${y}L${n1(x + Math.cos(a) * q)} ${n1(y + Math.sin(a) * q)}A${n1(q)} ${n1(q)} 0 0 1 ${n1(x + Math.cos(a + 0.75) * q)} ${n1(y + Math.sin(a + 0.75) * q)}z`; }).join(''), 'a')}</g>` + ci(x, y, 1.6, 'n');
const racks = (x: number, y: number, n: number, w: number, h: number, step: number, rows: number, cls = '') => {
  const gap = (h - 7) / rows, u = (i: number) => x + i * step;
  return `<g class="${cls}">` + boxes(row(n, (i): Box => [u(i), y - h, w, h]), 'n') +
    [0, 1].map((k) => boxes(row(n, (i) => i).filter((i) => i % 2 === k).flatMap((i) => row(rows, (j): Box => [u(i) + 2.6, y - h + 3.5 + j * gap, w - 5.2, gap - 1.9])), k ? 'c' : 'b')).join('') +
    boxes(row(n, (i) => i).flatMap((i) => row(rows, (j): Box => [u(i) + 4.6, y - h + 3.5 + j * gap + (gap - 1.9) / 2 - 0.8, 3 + ((i * 3 + j * 5) % 8), 1.7])), 'led') + '</g>';
};
const floor = (y: number, n: number, w: number, h: number, step: number, x0: number, cls = '') =>
  pa(`M8 ${y - h - 17}H260`, 'cold') + pa(`M8 ${y - h - 12}H260`, 'hot') + pa(`M8 ${y - h - 6}H260${row(n, (i) => `M${n1(x0 + w / 2 + i * step)} ${y - h - 6}v6`).join('')}`, 'bus') + pa(`M8 ${y - h - 6}H260`, 'live') + racks(x0, y, n, w, h, step, 8, cls);
const campusMain = '<g class="campus">' + hue(DC,
  times(4, (i) => r(12 + i * 63, -222, 50, 26, 'p', 2) + r(12 + i * 63, -222, 50, 4, 'b', 1) + fan(26 + i * 63, -207, 9) + fan(48 + i * 63, -207, 9)) +
  r(-5, -199, 278, 10, 'wall', 2) + r(0, -192, 268, 192, 'wall') + r(7, -190, 254, 88, 'room') + r(7, -95, 254, 91, 'room') +
  floor(-102, 8, 25, 60, 31.2, 12, 'flex') + floor(-4, 6, 29, 64, 37, 16) +
  '<g data-show="0 1 2 3 4">' + g(248, -4, 0.92, person(0, 0, { top: 'a', skin: 1, hair: 1, arm: 'out', flip: true })) + '</g>') + '</g>';
const campusBack = hue(DC,
  r(96, -268, 176, 80, 'bk1') + boxes(row(9, (i): Box => [106 + i * 18, -250, 11, 14]), 'bk2') + boxes(row(5, (i): Box => [104 + i * 34, -278, 24, 10]), 'bk2') +
  r(18, -238, 70, 50, 'bk2') + boxes(row(4, (i): Box => [26 + i * 15, -228, 9, 12]), 'bk1') + boxes(row(2, (i): Box => [26 + i * 32, -246, 22, 8]), 'bk1'));

// ───────────── generators inside the fence ─────────────
/** Packaged gas turbine: filter house, cut-open turbine, generator, stack. */
const turbineUnit = hue(GAS,
  stack(70, 176, 20) + pa('M64 -70L70 -84H90L96 -70z', 'b') +
  r(0, -108, 50, 44, 'p', 2) + pa(row(5, (i) => `M5 ${-100 + i * 7}h40`).join(''), 'sb') + r(0, -108, 50, 5, 'a', 1) + pa('M12 -64H38L46 -54H4z', 'b') +
  r(0, -56, 104, 56, 'b', 3) + r(6, -50, 92, 36, 'night', 3) + pa('M8 -32H96', 'sm') + pa('M12 -46L38 -38V-26L12 -18z', 'm') + pa('M20 -44v24M28 -41v18', 'sn') + `<path d="M46 -42c7 6 7 14 0 20c-7 -6 -7 -14 0 -20z" class="g pulse"/>` + pa('M55 -39L80 -47V-17L55 -25z', 'a') + pa('M63 -42v20M71 -45v26', 'sn') +
  r(104, -42, 30, 42, 'c', 2) + r(110, -36, 18, 18, 'g', 2) + pa('M114 -36v18M119 -36v18M124 -36v18', 'sn') + r(0, -5, 134, 5, 'dk', 1));
const engine = (x: number, y: number) =>
  g(x, y, 1, r(12, -54, 5, 16, 'm', 1) + r(22, -54, 5, 16, 'm', 1) + r(0, -40, 66, 40, 'c', 2) + r(0, -40, 66, 6, 'a', 1) + r(5, -30, 34, 22, 'night', 2) + boxes(row(4, (i): Box => [8 + i * 7.4, -27, 5.4, 8]), 'b') + boxes(row(4, (i): Box => [8 + i * 7.4, -17, 5.4, 5]), 'g') + ci(52, -19, 9.500, 'p') + `<g class="spin fast" style="transform-origin:52px -19px">${pa('M52 -19L59 -23A8 8 0 0 1 59.600 -16zM52 -19L45 -15A8 8 0 0 1 44.400 -22zM52 -19L48 -26A8 8 0 0 1 55 -26.500zM52 -19L56 -12A8 8 0 0 1 49 -11.500z', 'a')}</g>` + r(0, -3, 66, 3, 'dk'));
const engines = hue(GAS, engine(16, -30) + engine(86, -30) + engine(0, 0) + engine(70, 0));
const fuelCells = hue(FUEL,
  [[14, -20], [0, 0]].map(([dx, dy]) => boxes(row(5, (i): Box => [dx! + i * 21, dy! - 58, 18, 58]), 'p') + boxes(row(5, (i): Box => [dx! + 13 + i * 21, dy! - 58, 5, 58]), 'c') + boxes(row(5, (i): Box => [dx! + i * 21, dy! - 58, 18, 6]), 'a') +
    boxes(row(5, (i) => i).flatMap((i) => row(4, (j): Box => [dx! + 3 + i * 21, dy! - 46 + j * 5, 8, 2.4])), 'b') + boxes(row(5, (i): Box => [dx! + 3 + i * 21, dy! - 20, 8, 5]), 'g')).join('') + r(-4, -4, 110, 4, 'dk', 1));
const meter = hue(GRID, r(-4, -44, 8, 44, 'm') + r(-14, -3, 28, 3, 'dk') + r(-27, -110, 54, 70, 'a', 6) + ci(0, -82, 21, 'p') + r(-13, -91, 26, 9, 'night', 1.5) + boxes(row(4, (i): Box => [-10.6 + i * 5.6, -89, 3.6, 5]), 'g') + pa('M-11 -74H11', 'sn') + `<path d="M0 -74m-6 0a6 2 0 1 0 12 0a6 2 0 1 0 -12 0" class="b"/>` + r(-15, -54, 30, 6, 'p', 1));
const fence = (x0: number, x1: number) => pa(`M${x0} -34H${x1}M${x0} -20H${x1}${row(Math.floor((x1 - x0) / 26) + 1, (i) => `M${x0 + i * 26} 0V-40`).join('')}`, 'fence');

// ───────────── queue at the substation gate (step 5) ─────────────
const SIGNS = [
  [SUN, ci(0, 0, 5, 'g') + pa(row(8, (i) => `M${n1(Math.cos(i * 0.785) * 7)} ${n1(Math.sin(i * 0.785) * 7)}L${n1(Math.cos(i * 0.785) * 9.6)} ${n1(Math.sin(i * 0.785) * 9.6)}`).join(''), 'sg')],
  [BAT, r(-9, -5, 16, 10, 'night', 2) + r(7, -2, 2.500, 4, 'night') + boxes([[-7, -3, 3.6, 6], [-2.6, -3, 3.6, 6]], 'g')],
  [GAS, pa('M0 -10c1 5 7 6 7 12a7 7 0 0 1 -14 0c0 -3 2 -4 3 -6c1 2 2 2 2 0c0 -2 1 -4 2 -6z', 'a') + ci(0, 4, 2.6, 'g')],
  [NUC, trefoil(0, 0, 9)],
  [SUN, pa('M-1 0l.4 11h1.200l.4 -11z', 'n') + pa('M0 -1c2 -3 2 -7 0 -10c-2 3 -2 7 0 10zM0 -1c3.600 -.2 7 1.800 8.600 5c-3.600 .2 -7 -1.800 -8.600 -5zM0 -1c-3.600 -.2 -7 1.800 -8.600 5c3.600 .2 7 -1.800 8.600 -5z', 'a')],
] as const;
const queue = (x0: number, gap: number, n: number) =>
  row(n, (i) => {
    const [h, icon] = SIGNS[i % SIGNS.length]!, tops = ['a', 'p', 'd', 'a', 'b'] as const;
    return hue(h, g(x0 + i * gap, 0, 1.12, pa('M10 -26V-52', 'pole') + g(10, -62, 1, r(-15, -14, 30, 28, 'p', 4) + icon) + person(0, 0, { top: tops[i % 5]!, skin: ((i % 3) + 1) as 1 | 2 | 3, hair: ((i * 2) % 3) as 0 | 1 | 2, arm: 'up' })));
  }).join('');
const barrier = (x: number, w: number) => r(x, -40, 9, 40, 'dk', 2) + ci(x + 4.500, -34, 5, 'g') + g(x + 4, -34, 1, r(-w, -4, w, 8, 'p', 3) + boxes(row(Math.floor(w / 16), (i): Box => [-w + 5 + i * 16, -4, 8, 8]), 'stop'));

// ───────────── the balance (step 1) ─────────────
/** 1 GW against 1 GW: a level beam on a post, ropes down to the two pans. */
const balance = (c: number, half: number, top: number, pans: [P, P], drop = 0) => {
  const l = c - half, rr = c + half;
  return pa(`M${l} ${-top}L${pans[0][0]} ${-drop}M${l} ${-top}L${pans[0][1]} ${-drop}M${rr} ${-top}L${pans[1][0]} ${-drop}M${rr} ${-top}L${pans[1][1]} ${-drop}`, 'rope') +
    pa(`M${c - 5} 0L${c - 3.5} ${-top}h7L${c + 5} 0zM${c + 40} 0h-80l14 -12h52z`, 'beamc') +
    pa(`M${l} ${-top - 3.5}L${c} ${-top - 11}L${rr} ${-top - 3.5}V${-top + 3.5}L${c} ${-top + 9}L${l} ${-top + 3.5}z`, 'beamc') + ci(l, -top, 6, 'g') + ci(rr, -top, 6, 'g') + ci(c, -top, 12, 'g') + ci(c, -top, 4.5, 'beamc');
};
const pansOf = (pans: [P, P], y: number, lip: number) => pans.map(([a, b]) => pa(`M${a - 5} ${y}H${b + 5}L${b - lip} ${y + lip}H${a + lip}z`, 'g')).join('');

// ───────────── layout ─────────────
const on = (steps: string, body: string) => `<g data-on="${steps}">${body}</g>`;
const show = (steps: string, body: string) => `<g data-show="${steps}">${body}</g>`;
const vary = (v: string, body: string) => `<g data-variant="${v}">${body}</g>`;

const hillL = pa('M-640 2V-60C-440 -110 -240 -40 -40 -50C50 -66 130 -56 190 -78C216 -90 230 -92 252 -92H346C384 -110 410 -184 466 -190C550 -194 610 -96 700 -44C770 -20 830 -30 900 -24V2z', 'hill1');
const hillO = pa('M-640 2V-60C-440 -110 -240 -20 -40 -30C80 -60 180 -20 280 -50C400 -90 470 -196 610 -210C740 -216 800 -96 900 -50V2z', 'hill1');
const fieldL = solarField([{ x: 372, y: -150, n: 5, w: 26, h: 12 }, { x: 360, y: -126, n: 6, w: 30, h: 14 }, { x: 352, y: -98, n: 6, w: 34, h: 17 }]);
const fieldO = solarField([{ x: 536, y: -172, n: 5, w: 26, h: 12 }, { x: 516, y: -148, n: 6, w: 30, h: 14 }, { x: 496, y: -120, n: 7, w: 34, h: 17 }]);

const plants = on('1 2', g(86, 0, 0.94, steam) + nuclear);
const others = on('2', fieldL + g(250, -92, 1, smr) + g(350, 0, 1.14, gasPlant) + g(494, 0, 0.94, battery));
const stepUp = g(LINE.up, 0, 1, transformer);
const UTIL = 18, GATE = 112;
const o1 =
  on('9', pylon(UTIL, 236) + pa(ends(UTIL, 236, 1).map((p, j) => span([-60, p[1] - 6], [UTIL - [40, 54, 45][j]!, p[1]], 6) + span(p, [GATE - 27, -96 + j * 8], 8)).join(''), 'cable')) + on('4', g(GATE, 0, 1, meter)) +
  on('4', g(152, 0, 1.16, turbineUnit) + g(320, 0, 1.04, turbineUnit));
const o2 = on('9', fieldO) + on('4', g(474, 0, 0.96, engines) + g(634, 0, 0.98, fuelCells) + g(754, 0, 1, battery));

const G = 450; // ground line of the panorama
/** Ground lines of the three terraces in the phone layout (360 units wide); its height; units of the wide viewBox per phone unit. */
const T1 = 208, T2 = 462, T3 = 714, TH = 740, K = 1200 / 360;
export const wide = { w: 1200, h: 570 };
export const tall = { w: 360, h: TH };
/**
 * One svg for both layouts. A placed group sits at (x, G) in the panorama; for narrow containers CSS moves and scales it
 * onto its terrace (the svg box is then taller than the viewBox, overflow is visible). `scenery` is drawn per layout.
 */
const PLACES = {
  l: { x: 0, tall: [1, T1, 0.57] },
  m: { x: 0, tall: [-412, T2, 0.78] },
  r: { x: 926, tall: [46, T3, 1] },
  o1: { x: 0, tall: [0, T1, 0.68] },
  o2: { x: 0, tall: [-416, T2, 0.89] },
  cs: { x: 840, tall: [6, T3, 0.62] },
} as const;
const place = (id: keyof typeof PLACES, body: string) => `<g class="at-${id}" transform="translate(${PLACES[id].x} ${G})">${body}</g>`;
export const tallCss = Object.entries(PLACES).map(([id, { tall: [x, y, k] }]) => `.en .at-${id}{transform:translate(${n1(x * K)}px,${n1(y * K)}px) scale(${n1(k * K * 100) / 100})}`).join('');
const only = (layout: 'wide' | 'tall', body: string) => (layout === 'wide' ? `<g class="w">${body}</g>` : `<g class="t" transform="scale(${Math.round(K * 1e4) / 1e4})">${body}</g>`);

/** The dark strip under the panorama: the height of the yellow line is the voltage (grid) or the power bus (onsite). */
const VOLT = [['1 2 3 5', 'M-10 552H570'], ['3 5', 'M570 552L588 502H834'], ['1 3', 'M834 502L850 529H906L920 552H1210']] as const;
const bus = (d: string) => pa(d, 'volt') + pa(d, 'live hv');
const FAR = 'M0 450V310L70 250L150 310L260 210L350 290L470 190L560 280L680 180L800 290L900 210L1010 300L1110 230L1200 300V450z';

export const scene =
  only('wide',
    pa(FAR, 'far1') + pa('M0 450V370L90 330L200 380L340 300L520 380L700 290L860 370L1000 310L1200 380V450z', 'far2') +
    vary('grid', show('0 2 3 4 5', sun(424, 92, 33) + cloud(560, 78, 1.1))) + vary('onsite', sun(610, 92, 34) + cloud(400, 74, 1.2) + cloud(760, 128, 0.9)) + show('0 2 3 4 5', cloud(1010, 62, 1.2)) + cloud(1150, 116, 0.8)) +
  only('tall',
    pa(`M-340 ${T1}V90L-240 60L-120 130L-50 90L0 120L60 80L110 120L170 60L240 118L318 70V${T1}zM-340 ${T2}V300L-240 350L-120 290L-50 330L0 350L70 300L140 350L210 290L318 360V${T2}zM-340 ${T3}V560L-240 620L-120 540L-50 600L0 600L70 550L160 610L240 540L318 590V${T3}z`, 'far1') +
    vary('grid', sun(248, 36, 16) + cloud(172, 44, 0.45)) + vary('onsite', sun(284, 34, 16) + cloud(150, 30, 0.7) + pa('M-340 209V150C-220 120 -100 180 0 167C41 126 122 106 204 133C272 153 299 167 326 160V209z', 'hill1'))) +
  // panorama order: hills, balance, lines, plants, campus, ground
  vary('grid', place('l', hillL) + only('wide', g(0, G, 1, show('1', balance(622, 452, 388, [[4, 344], [922, 1194]])))) + place('m', `<g class="lines">${on('3', farLines(290))}</g>`)) +
  vary('onsite', place('o2', hillO + fence(466, 908))) +
  only('wide', on('1 4', g(926, G, 1, campusBack))) +
  vary('grid',
    place('m', `<g class="lines">${on('3', linesArt(290) + stepUp)}${on('3 5', substation)}</g>` + show('0 2 3', fir(722, 0, 1.1) + fir(738, 0, 0.8) + bush(630, 0, 0.8)) + show('5', queue(578, 43, 5) + barrier(824, 44))) +
    place('l', plants + others) +
    only('tall', show('1', g(0, T2, 1, balance(159, 88, 176, [[26, 116], [202, 292]], 66) + pansOf([[26, 116], [202, 292]], -66, 9))) + fir(24, T3, 0.9) + fir(14, T3, 0.6))) +
  vary('onsite', place('o1', fence(128, 466) + o1 + fir(66, 0, 0.9)) + place('o2', o2) + place('cs', on('4', transformer))) +
  place('r', on('1 4 5', campusMain)) +
  only('wide',
    r(-10, G, 1220, 34, 'soil') + r(-10, G, 1220, 3, 'turf') +
    vary('grid', g(0, G, 1, show('1', pansOf([[4, 344], [922, 1194]], 0, 11)) + on('3', pa('M312 -1V8H590V0M392 0V8M520 0V8M866 0V8H950V0', 'buried') + pa('M312 -1V8H590V0M866 0V8H950V0', 'live')))) +
    vary('onsite', g(0, G, 1, on('4', pa('M150 34V9H740M196 9V0M364 9V0M500 9V0M574 9V0M690 9V0', 'gasline')))) +
    r(0, 482, 1200, 88, 'night') +
    vary('grid', on('3', pa(`${VOLT.map(([, d], i) => (i ? d.slice(d.search(/[LH]/)) : d)).join('')}V600H-10z`, 'under')) + VOLT.map(([at, d]) => on(at, bus(d))).join('') + show('5', ci(834, 502, 11, 'stop') + r(827, 499.5, 14, 5, 'p', 1))) +
    vary('onsite', on('4', pa('M230 541V488M398 541V488M548 541V488M686 541V488M782 541V488', 'volt tap') + pa('M230 488V541M398 488V541M548 488V541M686 488V541M782 488V541', 'live') + bus(`M${GATE} 541H1210`)) + on('9', pa(`M-10 541H${GATE}`, 'backup')) + ci(GATE, 541, 9, 'g'))) +
  only('tall',
    [T1, T2, T3].map((y) => r(-340, y, 670, 26, 'soil') + r(-340, y, 670, 3, 'turf')).join('') +
    r(318, 0, 382, TH, 'night') + pa(`M339 -10V${T2 + 22}`, 'riser') + `<g class="campus">${pa(`M339 ${T2 + 22}V${TH + 10}`, 'riser')}</g>`);

// ───────────── labels (HTML, so the type keeps its size) ─────────────
export interface Tag {
  t: string;
  /** centre in the wide and tall drawing; omit one to hide the label there */
  w?: P;
  v?: P;
  on?: string;
  show?: string;
  variant?: 'grid' | 'onsite';
  /** pill: yellow capsule; band: light text on the dark strip; tag: white capsule in the picture; big: headline */
  kind?: 'pill' | 'band' | 'tag' | 'big';
  hot?: string;
}
const NAME = G + 19;
const gridTags: Tag[] = [
  { t: '核能電廠', w: [170, NAME], v: [97, T1 + 14], on: '1 2', hot: 'nuclear' },
  { t: '燃氣電廠', w: [418, NAME], v: [246, T1 + 14], on: '2', hot: 'gas-plant' },
  { t: 'SMR', w: [296, G - 146], v: [170, T1 - 87], on: '2', hot: 'smr' },
  { t: '太陽能', w: [392, G - 177], v: [222, T1 - 103], on: '2', hot: 'solar' },
  { t: '儲能', w: [524, NAME], v: [300, T1 + 14], on: '2', hot: 'battery-storage' },
  { t: '升壓變壓器', w: [606, NAME], v: [54, T2 + 14], on: '3', hot: 'transmission' },
  { t: '高壓輸電線', w: [730, NAME], v: [170, T2 + 14], on: '3', hot: 'transmission' },
  { t: '變電站', w: [866, NAME], v: [264, T2 + 14], on: '3 5', hot: 'substation' },
  { t: '發電', w: [250, 552], show: '0 1 2 3 5', kind: 'pill' },
  { t: '高壓輸電', w: [711, 502], show: '0 3 5', kind: 'pill' },
  { t: '機房用電', w: [1060, 552], show: '0 1 3', kind: 'pill' },
  { t: '升壓', w: [548, 520], show: '0 3', kind: 'band' },
  { t: '降壓', w: [872, 508], show: '0 3', kind: 'band' },
  { t: '線越高，電壓越高', w: [92, 506], show: '0 3', kind: 'band' },
  { t: '數百 kV（示意）', w: [711, 534], show: '3', kind: 'band' },
  { t: '併網、線路和設備都要等', w: [958, 502], show: '5', kind: 'band' },
  { t: '再降到中壓', w: [962, 520], show: '3', kind: 'band' },
  { t: '發電', v: [339, 110], on: '1 2 3', kind: 'pill' },
  { t: '升壓', v: [339, 236], on: '3', kind: 'pill' },
  { t: '輸電', v: [339, 350], on: '3', kind: 'pill' },
  { t: '降壓', v: [339, T2 + 14], on: '3 5', kind: 'pill' },
  { t: '用電', v: [339, 612], on: '1 3', kind: 'pill' },
];
const onsiteTags: Tag[] = [
  { t: '電網（備援）', w: [64, NAME], v: [46, T1 + 14], on: '9', hot: 'meter' },
  { t: '電表', w: [GATE + 4, G - 124], v: [80, T1 - 86], on: '4', hot: 'meter' },
  { t: '燃氣渦輪', w: [306, NAME], v: [210, T1 + 14], on: '4', hot: 'onsite-turbines' },
  { t: '往復式發電機組', w: [547, NAME], v: [70, T2 + 14], on: '4', hot: 'recip-engines' },
  { t: '燃料電池', w: [686, NAME], v: [197, T2 + 14], on: '4', hot: 'fuel-cells' },
  { t: '電池緩衝', w: [782, NAME], v: [284, T2 + 14], on: '4', hot: 'battery-buffer' },
  { t: '太陽能', w: [608, G - 200], v: [125, T2 - 178], on: '9', hot: 'solar' },
  { t: '園區變電站', w: [882, NAME], on: '4', hot: 'substation' },
  { t: '電網', w: [54, 541], kind: 'pill', on: '9' },
  { t: '表後供電：電表內側，自己發電', w: [470, 541], kind: 'pill', on: '4' },
  { t: '機房用電', w: [1060, 541], kind: 'pill', on: '4' },
  { t: '橘色管線是天然氣', w: [314, 508], on: '4', kind: 'band' },
  { t: '自建', v: [339, 110], on: '4', kind: 'pill' },
  { t: '自建', v: [339, 350], on: '4', kind: 'pill' },
  { t: '用電', v: [339, 612], on: '4', kind: 'pill' },
];
export const tags: Tag[] = [
  ...gridTags.map((t): Tag => ({ ...t, variant: 'grid' })),
  ...onsiteTags.map((t): Tag => ({ ...t, variant: 'onsite' })),
  { t: 'AI 園區（GW 級）', w: [1060, NAME], v: [180, T3 + 14], on: '1 4 5', hot: 'ai-campus' },
  { t: '大型核能機組 ≈ 1 GW', w: [170, 32], show: '1', kind: 'big', variant: 'grid' },
  { t: 'AI 園區 ≈ 1 GW', w: [1060, 32], show: '1', kind: 'big', variant: 'grid' },
  { t: '核能機組', v: [71, T2 - 34], show: '1', variant: 'grid' },
  { t: 'AI 園區', v: [247, T2 - 34], show: '1', variant: 'grid' },
  { t: '1 GW', v: [71, T2 - 88], show: '1', kind: 'big', variant: 'grid' },
  { t: '1 GW', v: [247, T2 - 88], show: '1', kind: 'big', variant: 'grid' },
  { t: '排隊等併網審查', w: [690, G - 112], v: [140, T2 - 90], show: '5', kind: 'tag', variant: 'grid', hot: 'interconnection-queue' },
  { t: '機房蓋好了，等電中', w: [1060, G - 146], v: [180, T3 - 146], show: '5', kind: 'tag', variant: 'grid', hot: 'ai-campus' },
  { t: '彈性負載：可暫緩的運算', w: [1060, G - 132], v: [180, T3 - 132], show: '4', kind: 'tag', variant: 'onsite', hot: 'flexible-load' },
];

// ───────────── charts ─────────────
/** Output over one day as a share of capacity (illustrative, same averages as the scene had: 92%, 55%, 24%). viewBox 0 0 240 40. */
const top = (share: number) => n1(38 - 34 * share);
const GAS_DAY: [until: number, share: number][] = [[6, 0.35], [10, 0.6], [16, 0.42], [22, 0.85], [24, 0.5]];
export const DAY = [
  { id: NUC, name: '核能', note: '全天候穩定運轉', d: `M0 ${top(0.92)}H240`, cap: true, hot: 'nuclear' },
  { id: GAS, name: '燃氣', note: '依需求升降載', d: `M0 ${top(0.35)}${GAS_DAY.map(([t, v]) => `V${top(v)}H${t * 10}`).join('')}`, cap: true, hot: 'gas-plant' },
  { id: SUN, name: '太陽能', note: '只在白天發電', d: `M60 38${row(25, (i) => `L${60 + i * 5} ${top(0.75 * Math.sin((i / 24) * Math.PI))}`).join('')}`, cap: true, hot: 'solar' },
  { id: BAT, name: '儲能', note: '白天存，晚上放', d: 'M170 20C176 6 186 4 196 4S214 8 222 20', store: 'M94 20C100 34 110 36 121 36S142 34 148 20', cap: false, hot: 'battery-storage' },
];
/** Lead times in years, from IEA, Energy and AI, 2025 (halls: demand chapter; lines: executive summary, also in energy-power) and the glossary:
 * power-transformer, interconnection-queue (NLR, LBNL). */
export const LEAD: { name: string; min: number; max: number; text: string; id: string }[] = [
  { name: '蓋一棟機房', min: 2, max: 3, text: '2–3 年', id: DC },
  { name: '大型變壓器', min: 2.5, max: 5, text: '2.5–5 年', id: GRID },
  { name: '新電廠併網', min: 5.1, max: 5.1, text: '中位數約 5 年', id: GAS },
  { name: '新建輸電線', min: 4, max: 8, text: '4–8 年', id: NUC },
];
/** AI training load that swings (viewBox 0 0 480 100), generators flat at MID, battery fills the gaps. */
const MID = 48;
const LOAD: P[] = [[0, 18], [58, 18], [62, 84], [92, 84], [96, 14], [168, 14], [172, 90], [206, 90], [210, 20], [286, 20], [290, 80], [318, 80], [322, 16], [394, 16], [398, 86], [430, 86], [434, 18], [480, 18]];
const clamp = (f: (y: number) => number) =>
  `M0 ${MID}` + LOAD.map(([x, y], i) => { const [px, py] = LOAD[i - 1] ?? [x, y], cross = (py - MID) * (y - MID) < 0 ? `L${n1(px + ((x - px) * (MID - py)) / (y - py))} ${MID}` : ''; return `${cross}L${x} ${f(y)}`; }).join('') + `V${MID}z`;
export const SWING = { mid: MID, line: `M${LOAD.map((p) => p.join(' ')).join('L')}`, out: clamp((y) => Math.min(y, MID)), in: clamp((y) => Math.max(y, MID)) };
