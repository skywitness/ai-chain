// Drawings for the physical-ai plate (art/physical-ai.astro).
// robot: a humanoid at a workbench, cut open. Its parts carry the colours of the loop: teal senses, violet computes, pink moves.
// autonomy: a street in plan-oblique projection (x stays true, depth and height are shortened), so cars, boxes, the lidar
// rings and the planned path are computed from one ground plan. Sizes and distances are schematic.
import { ci, pa as path, person as figure, r as rect, times } from './draw';

type P = readonly [number, number];
export const n1 = (x: number) => String(Math.round(x * 10) / 10);
const pt = (p: P) => `${n1(p[0])} ${n1(p[1])}`;
const poly = (ps: readonly P[]) => `M${ps.map(pt).join('L')}z`;
/** Many dots of one size, or many rectangles, as a single path (much smaller than one element each). */
const dots = (ps: readonly P[], w: number, c: string) => `<path d="${tight(ps.map((p) => `M${pt(p)}h0`).join(''))}" class="${c}" style="stroke-width:${w}"/>`;
const rects = (rs: ReadonlyArray<readonly [number, number, number, number]>, c: string) => pa(rs.map(([x, y, w, h]) => `M${n1(x)} ${n1(y)}h${n1(w)}v${n1(h)}h-${n1(w)}z`).join(''), c);
/** The same path in fewer characters: straight-line paths become relative (tenths of a unit), other paths only lose spare zeros and spaces. */
const zeros = (d: string) => d.replace(/(\.\d*?[1-9])0+(?!\d)/g, '$1').replace(/\.0+(?!\d)/g, '');
const tight = (d: string) => {
  if (/[^MLHVhvz\d\s.-]/.test(d)) return zeros(d).replaceAll(' -', '-');
  let x = 0, y = 0, sx = 0, sy = 0, out = '';
  const t = (v: number) => String(v / 10), two = (c: string, p: number, q: number) => (c + t(p) + ' ' + t(q)).replace(' -', '-');
  for (const [, c, rest] of d.matchAll(/([MLHVhvz])([^MLHVhvz]*)/g)) {
    const v = (rest!.match(/-?[\d.]+/g) ?? []).map((q) => Math.round(+q * 10));
    if (c === 'z') { out += 'z'; x = sx; y = sy; continue; }
    const nx = c === 'V' || c === 'v' ? x : c === 'h' ? x + v[0]! : v[0]!, ny = c === 'V' ? v[0]! : c === 'v' ? y + v[0]! : c === 'H' || c === 'h' ? y : v[1]!;
    const dx = nx - x, dy = ny - y;
    if (c === 'M') { const rel = two('m', dx, dy), abs = two('M', nx, ny); out += out && rel.length < abs.length ? rel : abs; sx = nx; sy = ny; }
    else out += dy === 0 ? 'h' + t(dx) : dx === 0 ? 'v' + t(dy) : two('l', dx, dy);
    x = nx; y = ny;
  }
  return out;
};
const pa = (d: string, c: string) => path(tight(d), c);
const r = (...v: Parameters<typeof rect>) => rect(...v).replace(/\.\d{3,}/g, (q) => String(Math.round(+q * 10) / 10).slice(1));
const person = (...v: Parameters<typeof figure>) => zeros(figure(...v)).replaceAll('\n', '');
const range = (k: number) => Array.from({ length: k }, (_, i) => i);
/** Parts drawn once per embed and reused with <use>; ids start with `id` (one per embed). */
const use = (id: string, x: number, y: number, k = 1) => `<use href="#${id}" transform="translate(${n1(x)} ${n1(y)})${k === 1 ? '' : ` scale(${+k.toFixed(3)})`}"/>`;
const g = (inner: string, c: string, extra = '') => `<g class="${c}"${extra ? ' ' + extra : ''}>${inner}</g>`;

/** Main pictures: both variants share one canvas; the floor is its lower edge. */
export const W = 680;
export const H = 560;
/** Position over the main picture, in per cent. */
export const at = (x: number, y: number) => `left:${n1((x / W) * 100)}%;top:${n1((y / H) * 100)}%`;

/* ═════════════════════════ robot ═════════════════════════ */

/** Tapered capsule from one joint to the next, with a shaded edge. */
const limb = (x1: number, y1: number, r1: number, x2: number, y2: number, r2: number) => {
  const l = Math.hypot(x2 - x1, y2 - y1), nx = -(y2 - y1) / l, ny = (x2 - x1) / l;
  const a = (k: number): P => [x1 + nx * r1 * k, y1 + ny * r1 * k], b = (k: number): P => [x2 + nx * r2 * k, y2 + ny * r2 * k];
  return pa(`M${pt(a(1))}A${r1} ${r1} 0 0 1 ${pt(a(-1))}L${pt(b(-1))}A${r2} ${r2} 0 0 1 ${pt(b(1))}z`, 'p') + pa(poly([a(-0.4), a(-1), b(-1), b(-0.4)]), 'pa-sh');
};
/** Rotary joint seen on its axis (radius 20): housing, geared ring, hub. */
const JOINT = ci(0, 0, 20, 'n') + ci(0, 0, 17, 'a') + '<circle r="12" class="pa-gear"/>' + ci(0, 0, 8.4, 'n') + ci(0, 0, 4, 'p');
const HINGES = [[206, 332, 18], [270, 332, 18], [200, 438, 15], [278, 438, 15], [200, 532, 9], [278, 532, 9], [160, 152, 21], [127, 246, 15], [136, 326, 11], [316, 152, 22], [378, 238, 17], [474, 200, 14]] as const;

const TORSO = 'M190 118h96a24 24 0 0 1 24 26l-14 118a16 16 0 0 1 -16 14h-84a16 16 0 0 1 -16 -14l-14 -118a24 24 0 0 1 24 -26z';
const WINDOW = 'M196 138h84a10 10 0 0 1 10 11l-10 94a10 10 0 0 1 -10 9h-64a10 10 0 0 1 -10 -9l-10 -94a10 10 0 0 1 10 -11z';

const shells =
  // legs and feet
  limb(204, 340, 22, 198, 430, 17) + limb(198, 446, 18, 199, 528, 12) + limb(272, 340, 22, 279, 430, 17) + limb(279, 446, 18, 279, 528, 12) +
  pa('M178 560v-9a15 15 0 0 1 15 -15h16c16 0 28 9 30 20v4zM256 560v-9a15 15 0 0 1 15 -15h16c16 0 28 9 30 20v4z', 'p') + pa('M178 552h60l1 8h-61zM256 552h60l1 8h-61z', 'n') +
  // pelvis, waist, torso, neck
  r(212, 272, 52, 18, 'n', 3) + pa('M214 278h48M214 284h48', 'pa-rib') +
  pa('M196 288h84a11 11 0 0 1 11 11v10a17 17 0 0 1 -17 17h-18l-9 9h-18l-9 -9h-18a17 17 0 0 1 -17 -17v-10a11 11 0 0 1 11 -11z', 'p') +
  r(224, 98, 28, 24, 'n', 4) + pa('M225 106h26M225 112h26', 'pa-rib') +
  pa(TORSO, 'p') + pa('M286 118a24 24 0 0 1 24 26l-14 118a16 16 0 0 1 -16 14h-10a16 16 0 0 0 16 -14l14 -118a24 24 0 0 0 -24 -26z', 'pa-sh') + pa('M214 118h48l-5 9h-38z', 'a') +
  // arms
  limb(152, 164, 18, 127, 240, 15) + limb(126, 252, 15, 136, 320, 11.5) + limb(326, 164, 19, 370, 228, 16) + limb(388, 233, 16, 466, 203, 12) +
  // head
  pa('M196 64a34 34 0 0 1 34 -34h20a34 34 0 0 1 34 34v18a22 22 0 0 1 -22 22h-44a22 22 0 0 1 -22 -22z', 'p') + pa('M196 78c8 12 24 16 88 8a22 22 0 0 1 -22 18h-44a22 22 0 0 1 -22 -22z', 'pa-sh') +
  pa('M226 30h28l4 9h-36z', 'a') + ci(205, 68, 12, 'a') + ci(205, 68, 6, 'p') + r(203, 34, 4, 24, 'n', 2) + ci(205, 33, 4, 'a') + pa('M240 93h22M243 98h16', 'pa-rib2');

const eyes = r(222, 50, 66, 31, 'night', 14) + times(2, (i) => ci(243 + i * 27, 65.5, 9, 'd') + ci(243 + i * 27, 65.5, 6, 'a') + ci(245 + i * 27, 63.5, 2.2, 'p'));

const compute =
  r(200, 146, 76, 50, 'd', 4) + times(2, (i) => r(204, 151 + i * 21, 12, 17, 'b', 1.5) + r(260, 151 + i * 21, 12, 17, 'b', 1.5)) + pa('M221 158h-5M221 171h-5M221 184h-5M255 158h5M255 171h5M255 184h5', 'sp') +
  r(221, 154, 34, 34, 'n', 3) + r(224, 157, 28, 28, 'a', 2) + times(9, (i) => r(227 + (i % 3) * 8, 160 + Math.floor(i / 3) * 8, 6, 6, i === 4 ? 'g pulse' : 'c', 1));
const battery =
  r(204, 207, 66, 38, 'm', 5) + r(270, 219, 5, 14, 'm', 2) + times(4, (i) => r(209 + i * 14.5, 212, 12, 28, 'leaf', 2.5)) + pa('M239 208l-9 19h7l-3 17l12 -21h-8l5 -15z', 'p');
const cables = pa('M238 104v42M276 162c16 0 18 -8 34 -10M200 162c-14 0 -18 -8 -34 -10M238 196v12M238 245v48M344 190l24 34M394 232l66 -26M146 184l-14 48M129 262l5 50', 'flow');
/** Thigh cut open: planetary roller screw that bends the knee. */
const linear =
  pa('M262 352a9 9 0 0 1 18 0l4 62a7 7 0 0 1 -14 0z', 'night') + pa('M271 352l3.500 34', 'pa-cyl') + pa('M275 386l2 24', 'pa-screw');
const joints = (id: string) => HINGES.map(([x, y, R]) => use(`${id}-j`, x, y, R / 20)).join('');

const idleHand = r(121, 336, 32, 13, 'n', 4) + pa('M121 346l-3 18l5 20h7l-3 -20l3 -16zM153 346l3 18l-5 20h-7l3 -20l-3 -16z', 'n');
/** Gripper with the cube centred on (0, 0); fingers point down. */
const gripper = r(-32, -55, 64, 17, 'n', 5) + r(-26, -51, 52, 5, 'a', 2) + pa('M-31 -42h11v34l3 3v21h-9l-5 -8zM31 -42h-11v34l-3 3v21h9l5 -8z', 'n');
const CUBE: P = [474, 282];
export const cube = (x: number, y: number, s: number) => r(x - s / 2, y - s / 2, s, s, 'pa-cube', 3) + r(x - s / 2, y - s / 2, s, s * 0.24, 'pa-cubet', 3);
const hand = (id: string) => use(`${id}-g`, CUBE[0], CUBE[1]);
/** Shared parts, for <defs>. */
export const defs = (id: string) => `<g id="${id}-j" class="art">${JOINT}</g><g id="${id}-g" class="art">${gripper}</g>`;
/** Force/torque ring, wrist camera, fingertip pads. */
const wristSensors = r(459, 213, 30, 9, 'a', 3) + pa('M506 226h13l6 7v13h-19z', 'd') + pa('M508 246h15l3 7h-21z', 'a') + r(455, 272, 4.500, 24, 'a', 2) + r(489.500, 272, 4.500, 24, 'a', 2);
const imu = r(228, 299, 20, 18, 'd', 3) + pa('M238 313v-9M238 308h6M238 308l-5 4', 'sp');

const bench =
  // tray (blue) and its first cube
  g(r(566, 318, 84, 20, 'd', 2) + `<g class="pa-hc">${cube(630, 322, 28)}</g>` + pa('M556 320h104l-6 24h-92z', 'a') + pa('M556 320h104l-1.500 6h-101z', 'b'), 'pa-hb') +
  r(406, 344, 280, 12, 'p', 3) + r(410, 354, 270, 5, 'c') +
  r(420, 359, 9, 201, 'n') + r(660, 359, 9, 201, 'n') + r(429, 366, 231, 44, 'b', 2) + times(3, (i) => r(434 + i * 75.500, 371, 71, 34, 'c', 2) + r(459 + i * 75.500, 384, 21, 5, 'n', 2)) +
  r(429, 486, 231, 8, 'm') + times(2, (i) => r(440 + i * 112, 448, 98, 38, i ? 'a' : 'd', 3) + r(440 + i * 112, 448, 98, 8, i ? 'b' : 'a', 3)) + times(4, (i) => r(448 + i * 22 , 436 - (i % 2) * 4, 18, 13, ['g', 'p', 'b', 'g'][i]!, 2)) + times(3, (i) => r(562 + i * 28, 434 + (i % 2) * 3, 22, 14, ['p', 'g', 'c'][i]!, 2)) +
  r(450, 516, 74, 44, 'c', 2) + pa('M450 530h74M487 516v14', 'pa-tape') + r(534, 526, 58, 34, 'b', 2) + pa('M534 537h58', 'pa-tape');

/** The machine itself, reused as a blueprint in the simulation step. */
export const robot = { shells, eyes, compute, battery, cables, linear, joints, idleHand, hand, wristSensors, imu, window: pa(WINDOW, 'pa-win'), bench, cube: `<g class="pa-hc">${cube(CUBE[0], CUBE[1], 30)}</g>` };

/** Wall and floor furniture behind the robot. */
export const workshop =
  // above y = 0: only seen when the panel is taller than the picture
  pa('M404 -900V-40', 'pa-cord') + pa('M390 -46h28l26 34h-80z', 'a') + pa('M392 -12h24a12 9 0 0 1 -24 0z', 'g') +
  r(22, 420, 74, 140, 'p', 6) + r(22, 420, 74, 26, 'a', 6) + r(32, 456, 54, 34, 'night', 3) + pa('M61 459l-11 16h8l-3 12l12 -17h-8l5 -11z', 'g') + r(32, 500, 54, 5, 'c') + r(32, 510, 54, 5, 'c') + r(32, 520, 34, 5, 'c') + pa('M96 474c26 0 30 26 22 48s6 38 22 38', 'pa-cord') +
  r(548, 206, 132, 7, 'b') + r(560, 180, 30, 26, 'c', 2) + r(594, 168, 22, 38, 'b', 2) + pa('M640 190h22l-3 16h-16z', 'p') + pa('M651 190c-13 -4 -14 -17 -11 -23c8 4 11 11 11 23zM651 190c12 -5 13 -14 11 -21c-8 4 -11 11 -11 21z', 'leaf');

/** What the head cameras see. */
export const cone = pa('M276 66L682 206V344H398z', 'pa-cone');
export const wristCone = pa('M513 253L560 344H448z', 'pa-cone');

/** Action chunk: the next gripper positions, from the cube to the tray. */
const arc = (t: number): P => [(1 - t) ** 2 * 474 + 2 * t * (1 - t) * 536 + t * t * 594, (1 - t) ** 2 * 282 + 2 * t * (1 - t) * 168 + t * t * 296];
export const chunk =
  pa('M474 282Q536 168 594 296', 'pa-way') + g(`<g transform="translate(594 296)">${gripper}${cube(0, 0, 30)}</g>`, 'pa-ghost') +
  times(8, (i) => ci(...(arc((i + 1) / 8).map((v) => +n1(v)) as [number, number]), 5.5, 'a'));

/** Turning arrows around the joints. */
const turn = (x: number, y: number, R: number, from: number, to: number) => {
  const p = (d: number, k = 0): P => [x + Math.cos((d * Math.PI) / 180) * (R + k), y + Math.sin((d * Math.PI) / 180) * (R + k)];
  const s = Math.sign(to - from), e = to - s * 22;
  return pa(`M${pt(p(from))}A${R} ${R} 0 ${Math.abs(to - from) > 180 ? 1 : 0} ${s > 0 ? 1 : 0} ${pt(p(to))}M${pt(p(e, 7))}L${pt(p(to))}L${pt(p(e, -7))}`, 'pa-turn');
};
export const turns = turn(316, 152, 31, -150, 20) + turn(378, 238, 27, 150, 20) + turn(474, 200, 23, -160, -10) + turn(270, 332, 28, -60, 70) + turn(278, 438, 25, -70, 70) + turn(160, 152, 31, -40, -200) + turn(127, 246, 25, 60, 210);

/** Simulation half of the picture: the same robot as a blueprint on a grid. */
const grid = (w: number, h: number, d: number) => pa(times(Math.floor(w / d), (i) => `M${(i + 1) * d} 0v${h}`) + times(Math.floor(h / d), (i) => `M0 ${(i + 1) * d}h${w}`), 'pa-grid');
export const blueprint = (id: string) =>
  `<svg y="-442" width="238" height="${H + 442}" viewBox="0 -442 238 ${H + 442}">${r(0, -442, 238, H + 442, 'night')}<g transform="translate(0 -442)">${grid(238, H + 442, 34)}</g><use href="#${id}" class="pa-blue"/></svg>` + pa(`M238 ${H}V-442`, 'pa-cut');
/** One simulated world: the same scene with other colours, light or friction. */
export const world = (id: string, extra: 'light' | 'dark' | 'slip' | 'grip' | '' = '') =>
  r(96, 0, 600, 400, extra === 'dark' ? 'b' : 'c') + `<g transform="translate(96)">${grid(600, 400, 59)}</g>` + (extra === 'light' ? pa('M400 0h190L710 344H300z', 'pa-lamp') : '') + `<use href="#${id}-b"/><use href="#${id}"/>` +
  (extra === 'dark' ? r(96, 0, 600, 400, 'pa-shade') : extra === 'slip' ? r(406, 340, 290, 9, 'pa-ice') + pa('M424 332h60M440 316h36M500 332h26', 'pa-slip') : extra === 'grip' ? pa(times(9, (i) => `M${412 + i * 16} 342l8 -13l8 13`), 'pa-slip') : '');

/* ───────── robot panels ───────── */

const put = (inner: string, x: number, y: number, k = 1) => `<g transform="translate(${x} ${y}) scale(${k})">${inner}</g>`;
/** Icons of the loop, centred on (0, 0). */
const lens = ci(0, 0, 32, 'n') + ci(0, 0, 25, 'd') + ci(0, 0, 17, 'a') + ci(0, 0, 8, 'night') + ci(8, -9, 5, 'p');
const wheel = '<circle r="27" class="pa-wheel"/>' + pa('M-26 -4h52M0 0v26', 'pa-wheel') + ci(0, 0, 9, 'd');
const spinner = pa('M-34 20a34 11 0 0 0 68 0', 'pa-ringd') + pa('M-24 14a24 8 0 0 0 48 0', 'pa-ringd') + r(-16, -22, 32, 26, 'n', 5) + r(-16, -15, 32, 10, 'a') + r(-10, 4, 20, 8, 'm', 2) + ci(5, -10, 3, 'p');
const fork = r(-34, -30, 68, 60, 'n', 8) + pa('M-34 0h68', 'pa-lane') + pa('M-26 15h14c14 0 14 -30 28 -30h8m-7 -7l8 7l-8 7', 'pa-ahead') + r(6, 8, 22, 13, 'p', 3);
export const icons = (id: string) => ({ robot: [lens, use(`${id}-c`, -238, -171), use(`${id}-j`, 0, 0, 1.6)], autonomy: [spinner, fork, wheel] });

/** What the eyes see: near things shift more between the two images than far ones. */
const eyeView = (id: string, dx: number) => { const x = 86 + dx * 0.4; return (
  r(-2, -2, 156, 110, 'c') + pa('M-2 108V46H154V108z', 'p') + r(-2, 46, 156, 4, 'pa-sh') +
  g(pa(`M${x + 7} 54h42l9 25h-60z`, 'b') + pa(`M${x + 11} 57h34l6 17h-46z`, 'd') + pa(`M${x - 2} 79h60l-3 10h-54z`, 'a'), 'pa-hb') +
  use(`${id}-g`, 46 + dx, 66, 1.05) + g(cube(46 + dx, 66, 33), 'pa-hc')); };
export const stereo = (id: string) => [eyeView(id, 9), eyeView(id, -9)];
export const wristView = r(-2, -2, 156, 110, 'p') + g(pa('M118 0h40v44h-46z', 'a') + pa('M124 0h40v38h-44z', 'd'), 'pa-hb') + g(r(48, 24, 54, 54, 'pa-cube', 4) + r(54, 30, 42, 42, 'pa-cubet', 3), 'pa-hc') + r(22, 30, 22, 42, 'n', 4) + r(106, 30, 22, 42, 'n', 4) + g(r(41, 34, 7, 34, 'a', 2) + r(102, 34, 7, 34, 'a', 2), 'pa-t') + pa('M8 22V10h12M130 94h12V82', 'pa-frame');
const PRESS = range(40).map((i) => { const k = i % 4, w = Math.floor(i / 4) % 5, x = i < 20 ? 23 : 91; return { p: [x + k * 12, 24 + w * 14] as P, q: Math.exp(-((k - 1.5) ** 2 + (w - 2.2) ** 2) / 2.8) }; });
const press = (lo: number, hi: number) => PRESS.filter(({ q }) => q >= lo && q < hi).map(({ p }) => p);
export const touch = dots(press(0, 0.12), 4, 'sa') + dots(press(0.12, 0.45), 7, 'sa') + dots(press(0.45, 9), 11, 'sg');
const ring3 = (a: number) => `<g transform="rotate(${a} 75 56)">${pa("M75 44V10m-6 8l6 -8l6 8", "pa-axis")}${pa("M62 27a14 5 0 0 0 26 0m-1 7l1 -7l-6 2", "pa-twist")}</g>`;
export const wrench = ring3(0) + ring3(120) + ring3(240) + ci(75, 56, 15, 'a') + ci(75, 56, 7, 'night');
export const dial = pa('M25 74a50 50 0 0 1 100 0', 'pa-dial') + pa(times(9, (i) => { const a = Math.PI * (1 + (i + 1) / 10); return `M${n1(75 + Math.cos(a) * 40)} ${n1(74 + Math.sin(a) * 40)}L${n1(75 + Math.cos(a) * 34)} ${n1(74 + Math.sin(a) * 34)}`; }), 'sp') + pa('M75 74L103 42', 'pa-hand') + ci(75, 74, 7, 'p') + r(33, 86, 84, 11, 'n', 5.5) + `<ellipse cx="82" cy="91.500" rx="9" ry="4" class="a"/>`;

/** VLA flow (320 × 424): inputs, tokens, Transformer, action chunk. */
const COLS = [0, 110, 220];
const frame = (id: string, i: number, cx: number, cy: number) => { const x = i * 82; return r(x, 336, 74, 66, 'night', 5) + r(x, 390, 74, 12, 'p') + g(pa(`M${x + 40} 379h30l-3 11h-24z`, 'a'), 'pa-hb') + g(use(`${id}-g`, x + cx, 336 + cy, 0.36), 'pa-lit') + g(cube(x + cx, 336 + cy, 11), 'pa-hc'); };
const ROW = [192, 214, 236, 260];
const ATT = [0, 1, 2].map((k) => times(12, (i) => [(i * 5 + k * 3 + 2) % 12, (i * 7 + k) % 12].slice(i % 3 ? 0 : 1).map((j) => `M${n1(20 + i * 25.4)} ${ROW[k]}L${n1(20 + j * 25.4)} ${ROW[k + 1]}`).join(''))).join('');
export const vla = (id: string) =>
  `<svg x="0" y="0" width="100" height="70" viewBox="0 0 150 104" preserveAspectRatio="xMidYMid slice">${eyeView(id, 0)}</svg>` +
  r(110, 0, 100, 70, 'night', 5) + r(151, 12, 18, 28, 'p', 9) + pa('M144 28a16 16 0 0 0 32 0M160 44v8M150 53h20', 'sp') + r(220, 0, 100, 70, 'night', 5) + put(pa('M25 74a50 50 0 0 1 100 0', 'pa-dial') + pa('M75 74L103 42', 'pa-hand') + ci(75, 74, 7, 'p'), 211, 2, 0.78) +
  COLS.map((x, k) => { const n = [5, 4, 3][k]!; return pa(`M${x + 50} 94v12m-5 -5l5 5l5 -5`, 'pa-down') + g(rects(range(n).map((i) => [x + 51 - n * 9 + i * 18, 113, 16, 16] as const), 'a'), ['pa-t', 'pa-y', ''][k]!); }).join('') +
  pa('M160 135v9m-5 -5l5 5l5 -5', 'pa-down') + r(0, 150, 320, 128, 'night', 8) + pa(ATT, 'pa-att') + g(dots(range(36).map((i) => [20 + (i % 12) * 25.4, ROW[Math.floor(i / 12)]!]), 9, 'pa-sb') + dots(range(12).map((i) => [20 + i * 25.4, ROW[3]!]), 12, 'sa'), 'pa-v') +
  pa('M160 283v12m-5 -5l5 5l5 -5', 'pa-down') + frame(id, 0, 19, 48) + frame(id, 1, 19, 31) + frame(id, 2, 44, 28) + frame(id, 3, 55, 42);

/** One joint pulled apart along its axis (320 × 132). */
const drum = (x0: number, x1: number, R: number, c: string) => pa(`M${x0} ${66 - R}H${x1}A${n1(R * 0.4)} ${R} 0 0 1 ${x1} ${66 + R}H${x0}A${n1(R * 0.4)} ${R} 0 0 1 ${x0} ${66 - R}z`, c);
const face = (x: number, inner: string) => `<g transform="translate(${x} 66) scale(.4 1)">${inner}</g>`;
const ringOf = (R: number, w: number, dash: string, c: string) => `<circle r="${R}" style="stroke-width:${w};stroke-dasharray:${dash}" class="${c}"/>`;
export const exploded =
  pa('M4 66H316', 'pa-axle') +
  drum(26, 32, 38, 'm') + face(32, ci(0, 0, 38, 'p') + ringOf(28, 11, '5 4', 'pa-s-n') + ci(0, 0, 9, 'n')) +
  drum(84, 132, 52, 'n') + pa('M94 14v0M92 24h40M92 40h42M92 92h42M92 108h40', 'pa-rib') + face(132, ci(0, 0, 52, 'm') + ringOf(35, 19, '18 9.500', 'pa-s-c') + ci(0, 0, 20, 'n') + ci(0, 0, 9, 'p')) +
  drum(186, 208, 48, 'd') + face(208, ci(0, 0, 48, 'a') + ci(0, 0, 38, 'n') + ringOf(35, 7, '3.500 3.380', 'pa-s-a') + '<ellipse rx="34" ry="27" class="c" transform="rotate(50)"/><ellipse rx="22" ry="15" class="m" transform="rotate(50)"/>' + ci(0, 0, 7, 'n')) +
  r(272, 50, 48, 32, 'p') + r(272, 72, 48, 10, 'pa-sh') + drum(262, 270, 40, 'm') + face(270, ci(0, 0, 40, 'b') + times(6, (i) => ci(+n1(Math.cos(i * 1.047) * 27), +n1(Math.sin(i * 1.047) * 27), 5, 'n')) + ci(0, 0, 13, 'p'));

/** Targets from the model against the joint that follows them (320 × 118). */
const goal = (x: number) => 92 - 66 / (1 + Math.exp(-(x - 150) / 34));
const real = (x: number) => goal(x - 9) + Math.sin(x / 7) * 3.2 * Math.exp(-(((x - 150) / 130) ** 2));
export const track = r(0, 0, 320, 118, 'night', 8) + pa('M16 100h288M16 16v84', 'pa-axisl') + pa('M' + Array.from({ length: 58 }, (_, i) => `${18 + i * 5} ${n1(real(18 + i * 5))}`).join('L'), 'pa-real') + pa('M18 97h288', 'pa-tick') + g(dots(range(8).map((i) => [30 + i * 37, goal(30 + i * 37)]), 12, 'sa'), 'pa-v');

/* ═════════════════════════ street ═════════════════════════ */

const S = 0.78, C = 0.62, CURB = 470; // depth and height factors, screen y of the near kerb
type V3 = readonly [number, number, number]; // x along the road, height, depth from the near kerb
const pr = ([x, h, z]: V3): P => [x, CURB - z * S - h * C];
const quad = (c: string, ...ps: V3[]) => pa(poly(ps.map(pr)), c);
const gy = (z: number) => +n1(CURB - z * S);
const LANE = [43, 130, 217, 304], FAR = 348, WALL = 398;

interface Box { id: string; x: number; l: number; z: number; w: number; h: number; name?: string }
const EGO: Box = { id: 'ego', x: 78, l: 118, z: LANE[0]!, w: 50, h: 58 };
const AGENTS: Box[] = [
  { id: 'bike', x: 262, l: 46, z: 312, w: 18, h: 72, name: '自行車' },
  { id: 'oncoming', x: 416, l: 118, z: LANE[2]!, w: 50, h: 58, name: '車輛' },
  { id: 'follow', x: 4, l: 118, z: LANE[1]!, w: 50, h: 58, name: '車輛' },
  { id: 'truck', x: 356, l: 152, z: 35, w: 56, h: 74, name: '貨車' },
  { id: 'walker', x: 590, l: 22, z: -20, w: 16, h: 74, name: '行人' },
  { id: 'far', x: 92, l: 22, z: 372, w: 16, h: 74, name: '行人' },
];

const awning = (x: number, w: number) => [0, 1].map((o) => pa(range(Math.round(w / 13)).filter((i) => i % 2 === o).map((i) => `M${x + i * 13} 88h13v14a6.500 6.500 0 0 1 -13 0z`).join(''), o ? 'p' : 'a')).join('');
const shop = (x: number, w: number, wall: string, k: string) =>
  g(r(x, 0, w, 160, wall) + rects(range(Math.floor((w - 12) / 38)).map((i) => [x + 12 + i * 38, 14, 24, 34] as const), 'pa-glass') + rects(range(Math.floor((w - 12) / 38)).map((i) => [x + 10 + i * 38, 48, 28, 3] as const), 'p') + r(x, 66, w, 5, 'b') + r(x + 6, 106, w - 48, 44, 'pa-glass', 2) + pa(`M${x + 14} 144l24 -34M${x + 30} 144l24 -34`, 'sp') + r(x + w - 34, 104, 24, 56, 'd', 2) + ci(x + w - 15, 134, 1.8, 'g') + awning(x + 3, w - 6), k);
const tree = (x: number, y: number, k = 1) => put(r(-3, -30, 6, 30, 'pa-trunk') + ci(0, -46, 20, 'leaf') + ci(-13, -36, 13, 'leaf') + ci(13, -36, 13, 'leaf') + ci(-6, -52, 7, 'pa-leaf2'), x, y, k);
export const town =
  r(0, 0, W, 170, 'pa-sky') + pa('M500 -34a17 17 0 0 1 4 -33a26 26 0 0 1 49 -5a20 20 0 0 1 9 38z', 'p') + rects([[-6, -9, 164, 10], [160, -9, 162, 10], [322, -9, 171, 10], [600, -9, 90, 10]], 'pa-walk') + r(190, -40, 34, 31, 'm', 4) + r(394, -28, 52, 19, 'm', 2) + ci(420, -18, 7, 'p') + shop(-20, 176, 'c', '') + shop(164, 154, 'p', 'pa-hb') + shop(326, 163, 'c', 'pa-t') + r(488, 134, 114, 40, 'pa-leaf2', 14) + r(500, 126, 60, 40, 'pa-leaf2', 14) + tree(526, 164, 1.25) + tree(572, 166, 0.95) + shop(604, 120, 'c', 'pa-y') +
  r(0, gy(WALL), W, WALL - FAR, 'pa-walk') + r(0, gy(FAR) - 4, W, 5, 'p') + tree(160, 176) + tree(322, 176) +
  r(0, gy(FAR), W, +n1(FAR * S), 'pa-road') + pa(`M0 ${gy(173)}H552M650 ${gy(173)}H${W}`, 'pa-mid') + pa(`M0 ${gy(86)}H548M0 ${gy(260)}H548M652 ${gy(86)}H${W}M652 ${gy(260)}H${W}`, 'pa-dash') +
  rects([...range(9).map((i) => [566, gy(FAR - 12 - i * 38), 68, 16] as const), [546, gy(172), 7, 171 * S], [646, gy(346), 7, 171 * S]], 'pa-zebra') +
  r(0, CURB - 1, W, 6, 'p') + r(0, CURB + 5, W, H - CURB, 'pa-walk') + pa(times(9, (i) => `M${20 + i * 84} ${CURB + 6}l-20 84`), 'pa-joint') + r(0, 530, W, 30, 'leaf') + dots(range(12).filter((i) => i % 3).map((i) => [16 + i * 60, 531 - ((i * 5) % 4)]), 32, 'pa-sl') + dots(range(4).map((i) => [16 + i * 180, 531]), 30, 'pa-sl2');

/** A car as its side profile swept across its width: lit tops, body side, windows, wheels. dir -1 drives to the left. */
const car = (b: Box, dir: 1 | -1, side: string, top: string, sill: string) => {
  const X = (x: number) => (dir > 0 ? b.x + x : b.x + b.l - x), z0 = b.z - b.w / 2, z1 = b.z + b.w / 2;
  const prof: Array<[number, number, string]> = [[2, 30, side], [7, 38, top], [22, 40, 'night'], [36, 58, top], [74, 58, 'night'], [92, 39, top], [112, 34, side], [117, 25, '']];
  const tops = prof.slice(0, -1).map(([x, h, c], i) => {
    const [x2, h2] = prof[i + 1]!, glass = c === 'night';
    const q = (k: number, m: number, cls: string) => { const xa = x + (x2 - x) * k, ha = h + (h2 - h) * k, xb = x2 - (x2 - x) * k, hb = h2 - (h2 - h) * k; return quad(cls, [X(xa), ha, z0 + m], [X(xb), hb, z0 + m], [X(xb), hb, z1 - m], [X(xa), ha, z1 - m]); };
    return glass ? q(0, 0, side) + q(0.14, 5, 'night') : q(0, 0, c);
  }).join('');
  const f = (ps: Array<[number, number]>, c: string) => quad(c, ...ps.map(([x, h]): V3 => [X(x), h, z0]));
  const w = (x: number) => { const [px, py] = pr([X(x), 11, z0]); return `<ellipse cx="${n1(px)}" cy="${n1(py)}" rx="12.5" ry="10.5" class="n"/><ellipse cx="${n1(px)}" cy="${n1(py)}" rx="5.5" ry="4.6" class="m"/>`; };
  return quad('pa-shadow', [X(-3), 0, z0 - 7], [X(121), 0, z0 - 7], [X(121), 0, z1], [X(-3), 0, z1]) + tops +
    f([[0, 10], [2, 30], [7, 38], [22, 40], [36, 58], [74, 58], [92, 39], [112, 34], [117, 25], [118, 10]], side) + f([[0, 10], [0.5, 16], [118, 16], [118, 10]], sill) +
    f([[28, 41], [39, 54], [54, 54], [54, 41]], 'night') + f([[58, 41], [58, 54], [72, 54], [85, 41]], 'night') + f([[108, 33], [112, 33], [117, 25], [109, 25]], 'g') + f([[2, 32], [6, 36], [9, 31], [2, 26]], 'hotf') + w(25) + w(93);
};
const truck = (b: Box) => {
  const z0 = b.z - b.w / 2, z1 = b.z + b.w / 2, x = b.x, e = x + 108;
  const f = (ps: Array<[number, number]>, c: string) => quad(c, ...ps.map(([px, h]): V3 => [px, h, z0]));
  const w = (px: number) => { const [a, y] = pr([px, 11, z0]); return `<ellipse cx="${a}" cy="${n1(y)}" rx="13" ry="11" class="n"/><ellipse cx="${a}" cy="${n1(y)}" rx="5.5" ry="4.6" class="m"/>`; };
  return quad('pa-shadow', [x - 3, 0, z0 - 7], [x + 156, 0, z0 - 7], [x + 156, 0, z1], [x - 3, 0, z1]) +
    g(quad('b', [e + 4, 56, z0], [e + 26, 56, z0], [e + 26, 56, z1], [e + 4, 56, z1]) + quad('night', [e + 26, 56, z0], [e + 40, 34, z0], [e + 40, 34, z1], [e + 26, 56, z1]) + f([[e + 2, 10], [e + 2, 56], [e + 26, 56], [e + 40, 34], [e + 44, 30], [e + 44, 10]], 'a') + f([[e + 10, 36], [e + 10, 50], [e + 25, 50], [e + 34, 36]], 'night') + f([[e + 40, 28], [e + 44, 28], [e + 44, 20], [e + 38, 20]], 'g'), 'pa-hb') +
    f([[x, 10], [x, 18], [e + 6, 18], [e + 6, 10]], 'n') + quad('p', [x, 74, z0], [e, 74, z0], [e, 74, z1], [x, 74, z1]) + f([[x, 16], [x, 74], [e, 74], [e, 16]], 'pa-sh') + g(f([[x, 36], [x, 50], [e, 50], [e, 36]], 'a'), 'pa-hb') + f([[x + 34, 16], [x + 34, 74], [x + 36, 74], [x + 36, 16]], 'p') + f([[x + 71, 16], [x + 71, 74], [x + 73, 74], [x + 73, 16]], 'p') + w(x + 26) + w(e + 24);
};
const cyclist = (b: Box) => { const [x, y] = pr([b.x, 0, b.z]); return put(ci(9, -9, 8, 'pa-tyre') + ci(37, -9, 8, 'pa-tyre') + pa('M9 -9l9 -13h14l5 13M18 -22l6 13l8 -13M32 -22l-2 -6h-4', 'sp') + pa('M23 -27l7 -13l-12 7', 'pa-body') + pa('M28 -26l-5 8l3 9', 'pa-legs') + ci(24, -46, 5, 'k2') + pa('M18.500 -47a5.600 5.600 0 0 1 11 -1z', 'a'), +n1(x), +n1(y)); };
const walker = (b: Box, top: string, skin: 1 | 2 | 3, hair: 0 | 1 | 2, flip = false) => { const [x, y] = pr([b.x + b.l / 2, 0, b.z]); return put(person(0, 0, { top, skin, hair, flip }), +n1(x), +n1(y), 1.3); };
const [bike, oncoming, follow, van, ped, pedFar] = AGENTS as [Box, Box, Box, Box, Box, Box];
const taxi = (() => { const [x, y] = pr([follow.x + 55, 58, follow.z]); return r(+n1(x - 10), +n1(y - 8), 20, 9, 'p', 2) + r(+n1(x - 6), +n1(y - 5), 12, 3, 'n'); })();
export const others = walker(pedFar, 'b', 3, 1) + g(cyclist(bike), 'pa-y') + car(oncoming, -1, 'pa-car', 'p', 'm') + g(car(follow, 1, 'a', 'g', 'n'), 'pa-y') + taxi;
export const vanArt = truck(van);
export const pedestrian = g(walker(ped, 'a', 2, 2), 'pa-y');
const LIDAR: V3 = [132, 70, LANE[0]!];
export const ego = (() => { const [x, y] = pr([LIDAR[0], 58, LIDAR[2]]); return car(EGO, 1, 'a', 'b', 'd') + r(+n1(x - 14), +n1(y - 3), 28, 5, 'n', 2) + g(r(+n1(x - 8), +n1(y - 14), 16, 12, 'n', 3) + r(+n1(x - 8), +n1(y - 11), 16, 5, 'a'), 'pa-t'); })();

/** Lidar returns: every beam runs along the ground until its range or the first box it meets. */
export const cloud = (() => {
  const solid = [...AGENTS, { id: 'wall', x: -400, l: 1500, z: 498, w: 200, h: 400 }];
  const out: P[] = [];
  for (const R of [62, 88, 120, 160, 212, 280, 372]) for (let i = 0, n = Math.round(64 + R / 5); i < n; i++) {
    const a = ((i + (R % 7) / 7) / n) * Math.PI * 2, dx = Math.cos(a), dz = Math.sin(a);
    let d = R, hit: Box | undefined;
    for (const b of solid) {
      const tx = [(b.x - LIDAR[0]) / dx, (b.x + b.l - LIDAR[0]) / dx].sort((p, q) => p - q), tz = [(b.z - b.w / 2 - LIDAR[2]) / dz, (b.z + b.w / 2 - LIDAR[2]) / dz].sort((p, q) => p - q);
      const t0 = Math.max(tx[0]!, tz[0]!), t1 = Math.min(tx[1]!, tz[1]!);
      if (t0 > 0 && t0 < t1 && t0 < d) { d = t0; hit = b; }
    }
    const p: V3 = [LIDAR[0] + dx * d, LIDAR[1] * (1 - d / R), LIDAR[2] + dz * d], [x, y] = pr(p);
    if (x < 3 || x > W - 3 || y > 526 || y < 4 || (hit && hit.id !== 'wall' && dz < -0.02 && p[2] > hit.z)) continue;
    const front = [EGO, ...AGENTS].some((b) => b !== hit && b.z < p[2] && x > b.x - 2 && x < b.x + b.l + 2 && y > pr([0, b.h, b.z + b.w / 2])[1] && y < pr([0, 0, b.z - b.w / 2])[1]);
    if (!front) out.push([Math.round(x), Math.round(y)]);
  }
  let px = 0, py = 0;
  return pa(out.map(([x, y]) => { const s = `m${x - px} ${y - py}h0`; px = x; py = y; return s; }).join('').replaceAll(' -', '-'), 'pa-pts');
})();

/** 3D boxes around the detected road users, and where their labels go. */
export const boxes = AGENTS.map((b) => {
  const x0 = b.x - 5, x1 = b.x + b.l + 5, z0 = b.z - b.w / 2 - 4, z1 = b.z + b.w / 2 + 4, h = b.h + 6, q = (...v: V3[]) => `M${v.map((k) => pt(pr(k))).join("L")}`;
  return pa(q([x0, 0, z1], [x1, 0, z1], [x1, 0, z0]) + q([x0, 0, z0], [x0, 0, z1], [x0, h, z1]) + q([x1, 0, z1], [x1, h, z1]), 'pa-box2') + pa(q([x0, h, z0], [x1, h, z0], [x1, h, z1], [x0, h, z1]) + 'z' + q([x0, h, z0], [x0, 0, z0], [x1, 0, z0], [x1, h, z0]), 'pa-box');
}).join('');
export const boxTags = AGENTS.map((b) => { const [x, y] = pr([Math.max(b.x + b.l / 2, 34), b.h + 6, b.z + b.w / 2 + 4]); return { name: b.name!, x, y: y - 13 }; });

/** Planned path: hold the lane, change lanes past the parked truck, brake to the stop line. */
const planZ = (x: number) => { const t = Math.min(1, Math.max(0, (x - 226) / 122)); return LANE[0]! + (LANE[1]! + 5 - LANE[0]!) * (t * t * (3 - 2 * t)); };
export const plan = (() => {
  const xs = Array.from({ length: 24 }, (_, i) => 204 + i * 14.6), up = xs.map((x): P => pr([x, 0, planZ(x) + 17])), dn = xs.map((x): P => pr([x, 0, planZ(x) - 17]));
  const steps: number[] = []; let x = 214, v = 35;
  while (x < 532) { steps.push(x); v = x > 345 ? Math.max(8.5, v * 0.84) : v; x += v; }
  return pa(poly([...up, ...dn.reverse()]), 'pa-plan') + pa(steps.map((s) => { const a = pr([s, 0, planZ(s) + 10]), b = pr([s + 9, 0, planZ(s + 9)]), c = pr([s, 0, planZ(s) - 10]); return `M${pt(a)}L${pt(b)}L${pt(c)}`; }).join(''), 'pa-chev');
})();
/** Predicted motion of the others. */
const go = (...v: Array<[number, number]>) => { const ps = v.map(([x, z]) => pr([x, 0, z])), e = ps.at(-1)!, q = ps.at(-2)!, a = Math.atan2(e[1] - q[1], e[0] - q[0]), w = (k: number) => `L${n1(e[0] - Math.cos(a + k) * 11)} ${n1(e[1] - Math.sin(a + k) * 11)}`; return pa(`M${ps.map(pt).join("L")}`, 'pa-ahead') + pa(`M${pt(e)}${w(0.5)}M${pt(e)}${w(-0.5)}`, 'pa-ahead pa-solid'); };
export const forecast = go([410, LANE[2]!], [226, LANE[2]!]) + go([254, 312], [168, 312]) + go([130, LANE[1]!], [206, LANE[1]!]) + go([600, 4], [600, 236]) + go([120, 368], [176, 368]);
/** Fields of view on the ground: cameras all around the car, one long narrow radar beam ahead. */
const sector = (x: number, z: number, dir: number, half: number, R: number) => { const p = (d: number): P => pr([x + Math.cos((d * Math.PI) / 180) * R, 0, z + Math.sin((d * Math.PI) / 180) * R]); return pa(`M${pt(pr([x, 0, z]))}L${pt(p(dir + half))}A${R} ${n1(R * S)} 0 0 1 ${pt(p(dir - half))}z`, 'pa-cone'); };
export const views = sector(196, 43, 0, 34, 116) + sector(150, 64, 75, 38, 112) + sector(150, 22, -75, 38, 80) + sector(80, 43, 180, 32, 76) + g(sector(196, 43, 0, 9, 157), 'pa-y');

/* ───────── autonomy panels ───────── */
const side = pa('M8 72v-14c0 -7 6 -10 14 -11l20 -3l17 -17c3 -3 7 -4 12 -4h31c6 0 10 2 13 6l12 16l16 4c5 1 7 4 7 9v14z', 'pa-car') + pa('M46 44l13 -13c3 -3 5 -3 8 -3h12v16zM85 28h17c4 0 6 1 8 4l8 12h-33z', 'night') + ci(38, 72, 11, 'n') + ci(38, 72, 5, 'm') + ci(120, 72, 11, 'n') + ci(120, 72, 5, 'm');
export const streetDefs = (id: string) => `<g id="${id}-s" class="art">${side}</g>`;
export const seen = (id: string) => ({
  lidar: g(pa(times(3, (k) => `M${-10 - k * 24} 96a${85 + k * 24} ${22 + k * 9} 0 0 1 ${170 + k * 48} 0`), 'pa-sweep') + pa(times(9, (k) => { const y = 24 + k * 6; return times(26, (i) => { const x = 14 + i * 5 + (k % 2) * 2, x0 = y < 48 ? 60 - (y - 24) * 0.75 : 24, x1 = y < 48 ? 98 + (y - 24) * 0.8 : 130, glass = y > 27 && y < 46 && x > x0 + 6 && x < x1 - 6 && Math.abs(x - 80) > 3, wheel = Math.min(Math.hypot(x - 48, y - 76), Math.hypot(x - 108, y - 76)) < 11; return x > x0 && x < x1 && !glass && !wheel ? `M${x} ${y}h0` : ''; }); }) + times(14, (i) => { const c = i < 7 ? 48 : 108, t = (i % 7) * 0.9; return `M${n1(c + Math.cos(t) * 8)} ${n1(76 + Math.sin(t) * 8)}h0`; }), 'pa-pts pa-pts--l'), 'pa-t'),
  camera: r(0, 0, 150, 46, 'pa-glass') + pa('M0 46h150v50H0z', 'pa-road') + pa('M75 46L30 96M75 46L120 96', 'sp') + pa('M75 56v8M75 72v14', 'pa-mid') + r(112, 6, 14, 34, 'n', 4) + ci(119, 13, 4, 'hotf') + ci(119, 23, 4, 'pa-off') + ci(119, 33, 4, 'pa-off') + r(118, 40, 3, 12, 'm') + r(14, 14, 24, 17, 'p', 2) + r(18, 19, 16, 2.500, 'a') + r(18, 24, 10, 2.500, 'a') + r(25, 31, 2.500, 18, 'm') + use(`${id}-s`, 46, 32, 0.38),
  radar: g(pa('M10 48L140 4V92z', 'pa-cone') + times(4, (i) => pa(`M${34 + i * 24} ${n1(48 - 8 - i * 8.2)}q5 ${n1(8 + i * 8.2)} 0 ${n1(16 + i * 16.4)}`, 'pa-wave')), 'pa-y') + use(`${id}-s`, 82, 30, 0.4) + pa('M126 26h-32m7 -6l-7 6l7 6', 'pa-fast') + r(4, 40, 9, 16, 'g', 2),
});
/** Speed along the planned path (320 × 120), arrows at equal time steps. */
export const speed = (() => {
  const v = (x: number) => (x < 150 ? 62 : x > 292 ? 0 : 62 * (0.5 + 0.5 * Math.cos(((x - 150) / 142) * Math.PI)));
  const xs = Array.from({ length: 30 }, (_, i) => 12 + i * 10), steps: number[] = []; let x = 20;
  while (x < 288 && steps.length < 22) { steps.push(x); x += 5 + v(x) * 0.42; }
  return r(0, 0, 320, 122, 'night', 8) + pa(`M12 88${xs.map((q) => `L${q} ${n1(88 - v(q))}`).join("")}L302 88z`, 'pa-area') + pa(`M${xs.map((q) => `${q} ${n1(88 - v(q))}`).join("L")}`, 'pa-real') + r(300, 18, 6, 92, 'p', 1) + pa(steps.map((q) => `M${n1(q)} 97l6 6l-6 6`).join(''), 'pa-chev');
})();
export const mini = (id: string) => ({ truck: r(0, 0, 150, 96, 'pa-road') + pa('M0 14h150', 'pa-dash') + use(`${id}-t`, 11 - van.x * 0.83, -297, 0.83), walker: r(0, 0, 150, 96, 'pa-road') + rects(range(5).map((i) => [12 + i * 28, 0, 15, 96] as const), 'pa-zebra') + g(put(person(0, 0, { top: 'a', skin: 2, hair: 2 }), 74, 86, 2.1), 'pa-y') });

/** Modular stack against one network (320 × 372). */
const mod = (y: number, k: string) => g(r(0, y, 146, 52, 'b', 8), k);
const NET = [3, 4, 4, 3, 1].map((n, k) => Array.from({ length: n }, (_, i): P => [247 + (i - (n - 1) / 2) * 30, 92 + k * 44]));
export const stacks =
  mod(62, 'pa-t') + mod(140, 'pa-v') + mod(218, 'pa-v') + mod(296, 'pa-o') +
  times(4, (i) => pa(`M73 ${43 + i * 78}v14m-5 -5l5 5l5 -5`, 'pa-down') + times(i, (j) => ci(92 + j * 13, 50 + i * 78, 5, 'hotf'))) +
  g(r(174, 62, 146, 222, 'd', 8) + pa(NET.slice(0, -1).map((row, k) => row.map((p) => NET[k + 1]!.map((q) => `M${pt(p)}L${pt(q)}`).join('')).join('')).join(''), 'pa-net') + dots(NET.flat().slice(0, 14), 15, 'pa-sc') + dots(NET.flat().slice(14), 15, 'sg'), 'pa-v') +
  pa('M247 43v14m-5 -5l5 5l5 -5M247 289v14m-5 -5l5 5l5 -5', 'pa-down') + g(r(174, 308, 146, 40, 'b', 8), 'pa-o') + r(0, 0, 320, 38, 'night', 8);
