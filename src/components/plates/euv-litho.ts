// Drawings for the euv-litho plate (art/euv-litho.astro): a cut-away EUV scanner on the fab floor, the drive laser below it.
// The light path is computed, not drawn by eye: the collector is a real ellipse (plasma in one focus, intermediate focus in
// the other) and every other mirror stands on the bisector of the incoming and the outgoing beam. Proportions are schematic.
import { ci, pa, person, r, times } from './draw';

export type EuvVariant = 'euv' | 'high-na';
type V = readonly [number, number];
const add = (a: V, b: V, k = 1): V => [a[0] + b[0] * k, a[1] + b[1] * k];
const sub = (a: V, b: V): V => [a[0] - b[0], a[1] - b[1]];
const len = (a: V) => Math.hypot(a[0], a[1]);
const unit = (a: V): V => [a[0] / len(a), a[1] / len(a)];
const n1 = (x: number) => String(Math.round(x * 10) / 10);
const pt = (p: V) => `${n1(p[0])} ${n1(p[1])}`;
const poly = (ps: V[]) => `M${ps.map(pt).join('L')}z`;
const line = (ps: V[]) => `M${ps.map(pt).join('L')}`;
const range = (k: number) => Array.from({ length: k }, (_, i) => i);
/** Rows of equal cells as one dashed path (small markup): rows are [x, centre y, length], cells w × h with a gap. */
const cells = (rows: (readonly [number, number, number])[], w: number, h: number, gap: number, cls: string) =>
  rows.length ? `<path d="${rows.map(([x, y, l]) => `M${n1(x)} ${n1(y)}h${n1(l)}`).join('')}" class="eu-s ${cls}" stroke-width="${n1(h)}" stroke-dasharray="${n1(w)} ${n1(gap)}"/>` : '';
const use = (u: string, id: string, x: number, y: number, more = '') => `<use href="#${u}-${id}" x="${n1(x)}" y="${n1(y)}"${more}/>`;
const group = (inner: string, extra: string) => `<g ${extra}>${inner}</g>`;

/** Machine picture: cleanroom above, sub-fab below. */
export const W = 720;
export const H = 628;

/* ═════════ source: collector ellipse and plasma ═════════ */
const COL: V = [130, 362];
const IF: V = [246, 196];
const U = unit(sub(IF, COL)); // axis, towards the intermediate focus
const N: V = [-U[1], U[0]]; // flight direction of the droplets
const FOC = len(sub(IF, COL));
const Z1 = 52; // vertex → plasma
const EA = Z1 + (FOC - Z1) / 2;
const EB = Math.sqrt(EA ** 2 - ((FOC - Z1) / 2) ** 2);
const RIM = 68;
const depth = (rho: number) => EA - EA * Math.sqrt(1 - (rho / EB) ** 2);
/** Point at height z along the axis and rho across it. */
const src = (z: number, rho: number): V => add(add(COL, U, z), N, rho);
const PLASMA = src(Z1, 0);
const TURN = src(-62, 0);
const NDEG = n1((Math.atan2(N[1], N[0]) * 180) / Math.PI);
const inSource = (s: string) => group(s, `transform="matrix(${[N[0], N[1], -U[0], -U[1]].map((x) => x.toFixed(4)).join(' ')} ${pt(COL)})"`);

/* ═════════ optical train after the intermediate focus ═════════ */
interface Spec { id: string; p: V; r: number; rIn?: number; h?: number; sag?: number; hole?: number }
interface El extends Spec { n: V; t: V }
const RET: V = [470, 86];
const WAF: V = [592, 409];
const tilt = (dy: number): V => [Math.round(dy * 0.164 * 10) / 10, dy]; // about 9 degrees at the reticle
const at = (dy: number, side: 1 | -1): V => add(RET, [tilt(dy)[0] * side, dy]);
const tanNA = (na: number) => na / Math.sqrt(1 - na * na);

const ILLUM: Spec[] = [
  { id: 'src', p: COL, r: RIM },
  { id: 'if', p: IF, r: 0 },
  { id: 'ffm', p: add(IF, U, 112), r: 44, sag: 3 },
  { id: 'pfm', p: [374, 312], r: 30, sag: 3 },
  { id: 'fold', p: at(152, -1), r: 21, sag: 0 },
  { id: 'ret', p: RET, r: 9 },
];
const POB: Record<EuvVariant, Spec[]> = {
  euv: [
    { id: 'm1', p: at(92, 1), r: 13 },
    { id: 'm2', p: [648, 136], r: 21 },
    { id: 'm3', p: [634, 212], r: 15 },
    { id: 'm4', p: [496, 236], r: 18 },
    { id: 'm5', p: [488, 368], r: 11 },
    { id: 'm6', p: [WAF[0], 288], r: (WAF[1] - 288) * tanNA(0.33), sag: 7 },
    { id: 'wafer', p: WAF, r: 0 },
  ],
  'high-na': [
    { id: 'm1', p: at(86, 1), r: 18 },
    { id: 'm2', p: [648, 128], r: 27, sag: 5 },
    { id: 'm3', p: [650, 226], r: 23 },
    { id: 'm4', p: [WAF[0], 200], r: 23 },
    { id: 'image', p: [WAF[0], 290], r: 0 },
    { id: 'm5', p: [WAF[0], 384], r: 62, rIn: 26, h: 70, hole: 22, sag: 7 },
    { id: 'm6', p: [WAF[0], 292], r: (WAF[1] - 292) * tanNA(0.55), rIn: 26, h: 84, hole: 13, sag: 11 },
    { id: 'wafer', p: WAF, r: 0 },
  ],
};

const train = (v: EuvVariant): El[] => {
  const s = [...ILLUM, ...POB[v]];
  const els: El[] = s.map((e, i) => {
    const a = s[i - 1], b = s[i + 1];
    const n = a && b && e.r ? unit(sub(unit(sub(b.p, e.p)), unit(sub(e.p, a.p)))) : ([0, -1] as V);
    return { ...e, n, t: [-n[1], n[0]] as V };
  });
  els[0]!.t = N;
  // Keep the two edge rays from crossing between two mirrors, and let them cross in a focus.
  for (let i = 1; i < els.length; i++) {
    const e = els[i]!, p = els[i - 1]!;
    if (!e.r) continue;
    const from = p.r ? p : els[i - 2]!;
    const far = (k: number) => [1, -1].reduce((sum, s) => sum + len(sub(add(from.p, from.t, from.r * s), add(e.p, e.t, e.r * k * s))), 0);
    if (p.r ? far(-1) < far(1) : far(-1) > far(1)) e.t = [-e.t[0], -e.t[1]];
  }
  return els;
};
const half = (e: Spec) => e.h ?? e.r * 1.14 + 4;
const sag = (e: Spec) => e.sag ?? 3;
const hit = (e: El, off: number): V => (e.r ? add(add(e.p, e.t, off), e.n, sag(e) * (off / half(e)) ** 2) : e.p);

/** One leg of the beam: a flat wedge, its two edges and the direction of travel. */
const leg = (a: El, b: El) => {
  const wedge = (s: 1 | -1) => [hit(a, (a.rIn ?? 0) * s), hit(a, a.r * s), hit(b, b.r * s), hit(b, (b.rIn ?? 0) * s)];
  const hollow = a.rIn !== undefined || b.rIn !== undefined;
  const fill = hollow ? poly(wedge(1)) + poly(wedge(-1)) : poly([hit(a, a.r), hit(b, b.r), hit(b, -b.r), hit(a, -a.r)]);
  const mid = hollow ? [1, -1].map((s) => line([hit(a, ((a.rIn ?? 0) + a.r) * 0.5 * s), hit(b, ((b.rIn ?? 0) + b.r) * 0.5 * s)])).join('') : line([a.p, b.p]);
  return pa(fill, 'eu-b') + pa(line([hit(a, a.r), hit(b, b.r)]) + line([hit(a, -a.r), hit(b, -b.r)]), 'eu-e') + pa(mid, 'eu-f');
};

/** Mirror in section, reflecting side up: polished face, metal body, two actuators. */
const mirror = (h: number, s: number, d: number, { hole = 0, facets = 0, legs = true } = {}) => {
  const y = (x: number) => -s * (x / h) ** 2;
  const body = () => {
    const f = `M${n1(-h)} ${n1(-s)}Q0 ${n1(s)} ${n1(h)} ${n1(-s)}`;
    return pa(`${f}V${n1(d - 3)}l-3 3H${n1(3 - h)}l-3 -3z`, 'eu-m') + pa(`M${n1(h)} ${n1(d - 5)}v2l-3 3H${n1(3 - h)}l-3 -3v-2z`, 'eu-md') + (facets ? '' : pa(f, 'eu-face'));
  };
  const side = (k: 1 | -1) => {
    const x0 = hole * k, x1 = h * k, xm = (x0 + x1) / 2, ym = 2 * (-s * (xm / h) ** 2) - (y(x0) + y(x1)) / 2;
    const face = `M${n1(x0)} ${n1(y(x0))}Q${n1(xm)} ${n1(ym)} ${n1(x1)} ${n1(y(x1))}`;
    return pa(`${face}V${n1(d - 3)}l${-3 * k} 3H${n1(x0)}z`, 'eu-m') + pa(`M${n1(x1)} ${n1(d - 5)}v2l${-3 * k} 3H${n1(x0)}v-5z`, 'eu-md') + pa(face, 'eu-face');
  };
  const w = (h * 2) / (facets || 1);
  return (
    (legs ? pa(`M${n1(-h * 0.5)} ${d}v6M${n1(h * 0.5)} ${d}v6`, 'eu-leg') + r(+n1(-h * 0.72), d + 5, +n1(h * 1.44), 3, 'eu-md', 1) : '') +
    (hole ? side(1) + side(-1) : body()) +
    (facets ? `<path d="${range(facets).map((i) => { const x = -h + i * w, k = i % 2 ? 1.5 : -1.5; return `M${n1(x + 1)} ${n1(y(x + w / 2) - 1 - k)}l${n1(w - 2)} ${n1(k * 2)}`; }).join('')}" class="eu-face eu-facet"/>` : '')
  );
};
const place = (e: El, s: string) => `<g transform="translate(${pt(e.p)}) rotate(${n1((Math.atan2(e.n[1], e.n[0]) * 180) / Math.PI + 90)})">${s}</g>`;

/* ═════════ the building and the shell of the machine ═════════ */
const SLAB = 454;
export const building = () =>
  // overhead transport with a wafer pod, filter ceiling
  r(9, 9, 702, 10, 'm') + cells([[16, 13.5, 688]], 50, 5, 8, 'eus-p') +
  r(9, 34, 236, 5, 'eu-md') + r(78, 28, 44, 17, 'n', 3) + r(84, 33, 10, 4, 'g', 1) + pa('M86 45v18M114 45v18', 'sm') +
  r(66, 62, 68, 8, 'd', 3) + r(70, 68, 60, 56, 'a', 4) + r(76, 75, 48, 43, 'night', 2) + pa(range(7).map((i) => `M80 ${n1(80 + i * 5.4)}h40`).join(''), 'eu-pod') + r(92, 56, 16, 7, 'm', 2);
export const frame = () =>
  // walls, raised floor
  `<path d="M0 0h720v628h-720zM9 9v${SLAB - 9}h702v-${SLAB - 9}zM9 ${SLAB + 14}v${H - SLAB - 23}h702v-${H - SLAB - 23}z" fill-rule="evenodd" class="eu-wall"/>` +
  cells([[24, SLAB + 6.5, 678]], 22, 3, 19, 'eus-md');

const MAIN = 'M250 40h430a18 18 0 0 1 18 18v388h-466v-388a18 18 0 0 1 18 -18z';
const SRC = 'M40 166h200v280h-216v-264a16 16 0 0 1 16 -16z';
export const shell = () =>
  r(40, 444, 30, 10, 'n') + r(196, 444, 30, 10, 'n') + r(262, 444, 34, 10, 'n') + r(640, 444, 34, 10, 'n') +
  pa(SRC, 'p') + pa('M24 206v-24a16 16 0 0 1 16 -16h192v10h-186a12 12 0 0 0 -12 12v18z', 'a') + pa(MAIN, 'p') + pa('M232 74v-16a18 18 0 0 1 18 -18h430a18 18 0 0 1 18 18v16h-10v-12a10 10 0 0 0 -10 -10h-426a10 10 0 0 0 -10 10v12z', 'a') +
  // status light
  r(652, 21, 10, 7, 'g', 2) + r(652, 28, 10, 6, 'leaf') + r(652, 34, 10, 6, 'm') +
  r(36, 178, 206, 258, 'night', 6) + r(244, 52, 442, 384, 'night', 8);

/* ═════════ station interiors ═════════ */
/** Lighter compartments inside the vacuum; `lit` is the same shape in the light of the active step. */
export const vessel = (cls: string) => pa(poly([src(-22, -84), src(-22, 84), src(34, 80), src(128, 40), src(172, 14), src(182, -20), src(34, -80)]), cls);
export const zones = {
  source: (cls: string) => pa(poly([src(-17, -79), src(-17, 79), src(32, 75), src(126, 35), src(180, 8), src(186, -13), src(32, -75)]), cls),
  illum: (cls: string) => r(250, 58, 204, 304, cls, 6),
  reticle: (cls: string) => r(376, 56, 300, 42, cls, 5),
  proj: (cls: string) => r(459, 104, 221, 292, cls, 6),
  wafer: (cls: string) => r(262, 400, 418, 32, cls, 4),
};

export const collector = () =>
  inSource(
    [1, -1].map((k) => {
      const x0 = 9 * k, x1 = RIM * k, f = `M${x0} ${n1(-depth(x0))}A${n1(EB)} ${n1(EA)} 0 0 ${k > 0 ? 0 : 1} ${x1} ${n1(-depth(x1))}`;
      return pa(`${f}l${4 * k} 12C${n1(RIM * 0.72 * k)} ${n1(4)} ${n1(RIM * 0.4 * k)} 13 ${x0} 14z`, 'eu-m') + pa(`M${x1 + 1.6 * k} ${n1(-depth(x1) + 5)}l${2.4 * k} 7C${n1(RIM * 0.72 * k)} 4 ${n1(RIM * 0.4 * k)} 13 ${x0} 14v-5C${n1(RIM * 0.4 * k)} 8 ${n1(RIM * 0.74 * k)} 0 ${x1 + 1.6 * k} ${n1(-depth(x1) + 5)}z`, 'eu-md') + pa(f, 'eu-face eu-face--big');
    }).join(''),
  );

/** Light leaving the plasma, caught by the collector and sent to the intermediate focus. */
export const collected = () => {
  const rho = [64, 50, 36, 22];
  return (
    pa(poly([...[-66, -44, -22, 0, 22, 44, 66].map((x) => src(depth(x), x)), IF]), 'eu-b') +
    pa(rho.flatMap((x) => [x, -x]).map((x) => line([PLASMA, src(depth(x), x), IF])).join(''), 'eu-r') +
    pa([66, -66].map((x) => line([src(depth(x), x), IF])).join(''), 'eu-e') + pa(line([src(74, 0), IF]), 'eu-f')
  );
};

/** Droplet generator, tin catcher (drawn along the flight direction). */
export const droplets = () =>
  `<g transform="translate(${pt(PLASMA)}) rotate(${NDEG})">` +
  r(-126, -14, 44, 28, 'a', 4) + r(-126, -14, 12, 28, 'd', 4) + r(-108, -8, 20, 4, 'p', 1) + r(-108, -1, 20, 4, 'p', 1) + pa('M-82 -9h8l9 6v6l-9 6h-8z', 'm') +
  times(4, (i) => `<circle cx="${-55 + i * 13}" cy="0" r="3" class="p eu-drop"/>`) +
  pa('M60 -8h26v16h-26l6 -4v-8z', 'm') + r(84, -10, 7, 20, 'd', 2) + times(2, (i) => ci(70 + i * 7, 0, 2, 'p')) + '</g>';
export const plasma = () =>
  `<g transform="translate(${pt(PLASMA)})"><circle r="19" class="g eu-glow"/><g class="spin">${pa(star(10, 13, 6), 'g')}</g><circle r="4.500" class="p"/></g>`;
const star = (k: number, R: number, q: number) => `M${range(k * 2).map((i) => { const a = (i * Math.PI) / k, d = i % 2 ? q : R; return `${n1(Math.cos(a) * d)} ${n1(Math.sin(a) * d)}`; }).join('L')}z`;

/** CO2 beam from the turning mirror to the plasma, and the mirror itself. */
export const laserUp = () =>
  pa(poly([add(TURN, N, -4.5), add(TURN, N, 4.5), add(PLASMA, N, 1.5), add(PLASMA, N, -1.5)]), 'eu-l') +
  pa(`M${n1(TURN[0] - 4.5)} 548V${n1(TURN[1])}h9V548z`, 'eu-l') +
  `<g transform="translate(${pt(TURN)}) rotate(${n1((Math.atan2(U[1] + 1, U[0]) * 180) / Math.PI + 90)})">${mirror(13, 0, 7, { legs: false })}</g>`;

/** Parts that are drawn more than once; ids carry the variant because several plates can sit on one page. */
export const sprites = (u: string) => {
  const g = (id: string, inner: string) => `<g id="${u}-${id}" class="art">${inner}</g>`;
  return (
    g('chip', chip()) +
    g('amp', r(-3, -22, 40, 44, 'eu-m', 3) + r(2, -15, 30, 28, 'eu-tubein', 2) + r(-3, 17, 40, 5, 'eu-md', 2) + r(2, -19, 8, 2, 'g')) +
    g('pump', r(0, 0, 88, 84, 'p', 5) + r(0, 0, 88, 10, 'b', 5) + r(6, 84, 18, 8, 'n') + r(64, 84, 18, 8, 'n') + ci(34, 46, 25, 'd') + ci(34, 46, 21, 'c') + `<g class="spin" style="transform-origin:34px 46px">${times(5, (i) => `<path d="M34 46c3 -6 9 -14 6 -19c-6 -1 -9 9 -6 19z" class="a" transform="rotate(${i * 72} 34 46)"/>`)}</g>` + ci(34, 46, 4, 'n') + r(66, 22, 15, 10, 'night', 1.5) + r(69, 26, 7, 2, 'g') + times(3, (i) => r(66, 38 + i * 8, 15, 4, 'c', 1))) +
    g('mask', r(-42, 8, 84, 14, 'a', 2) + r(-36, 22, 72, 8, 'eu-gl', 1) + r(-36, 30, 72, 4, 'eu-ml') + cells([[-33, 35.5, 66]], 5, 3, 3.5, 'eus-n')) +
    g('wafer', r(-42, 108, 84, 13, 'a', 2) + '<ellipse cy="105" rx="38" ry="7" class="eu-waf"/><ellipse cy="104" rx="30" ry="4.200" class="eu-die"/>')
  );
};

/** Drive laser in the sub-fab: five amplifier stages, the beam grows from right to left. */
export const laser = (u: string) =>
  r(116, 492, 318, 112, 'p', 6) + r(116, 492, 318, 12, 'a', 6) + r(116, 498, 318, 6, 'a') + r(124, 604, 26, 8, 'n') + r(400, 604, 26, 8, 'n') +
  r(126, 516, 298, 58, 'night', 4) + times(5, (i) => use(u, 'amp', 142 + i * 52, 545)) +
  pa('M414 545L394 545.600L342 546L290 547L238 548.300L186 549.800L134 552H92.500V543H134L186 541.500L238 542.300L290 543.200L342 544.200L394 544.500z', 'eu-l') +
  pa(range(5).map((i) => `M${148 + i * 52} 555l10 -22h6l-10 22z`).join(''), 'eu-shine') +
  r(404, 533, 16, 24, 'b', 2) + ci(412, 545, 4, 'g') +
  cells([[142, 589, 60]], 7, 10, 5, 'eus-md') + r(330, 583, 84, 12, 'c', 2) + times(4, (i) => ci(340 + i * 14, 589, 2.6, i ? 'b' : 'g')) +
  // beam tube to the scanner
  pa(`M76 ${SLAB + 14}v104l12 12h28v-20M109 ${SLAB + 14}v62h7`, 'eu-tube') +
  `<g transform="translate(92.500 548) rotate(45)">${mirror(13, 0, 7, { legs: false })}</g>`;
/** Vacuum pumps with their pipes, engineer. */
export const subfab = (u: string) =>
  pa(`M560 ${SLAB + 14}v52M656 ${SLAB + 14}v52`, 'eu-pipe') + r(549, 484, 22, 8, 'd', 1) + r(645, 484, 22, 8, 'd', 1) + use(u, 'pump', 516, 520) + use(u, 'pump', 612, 520) +
  `<g transform="translate(474 612) scale(2.550)">${person(0, 0, { top: 'a', skin: 2, hair: 2, arm: 'out', flip: true })}</g>`;

/* ───────── optics ───────── */
const D: Record<string, number> = { ffm: 15, pfm: 14, fold: 9, m1: 10, m2: 13, m3: 11, m4: 12, m5: 9, m6: 20 };
const EUV = train('euv'), HNA = train('high-na');
const trainOf = (v: EuvVariant) => (v === 'euv' ? EUV : HNA);
const legsOf = (t: El[], from: string, to: string) => {
  const a = t.findIndex((e) => e.id === from), b = t.findIndex((e) => e.id === to);
  return range(b - a).map((i) => leg(t[a + i]!, t[a + i + 1]!)).join('');
};
const optic = (e: El, high = false) => place(e, mirror(half(e), sag(e), (D[e.id] ?? 10) + (high && e.r > 40 ? 3 : 0), { hole: e.hole ?? 0, facets: e.id === 'ffm' ? 9 : e.id === 'pfm' ? 7 : 0, legs: !(high && e.id === 'm5') }));

export const illumBeam = () => legsOf(EUV, 'if', 'fold');
export const illumMirrors = (ids: string[]) => EUV.filter((e) => ids.includes(e.id)).map((e) => optic(e)).join('');
export const maskBeam = (v: EuvVariant) => legsOf(trainOf(v), 'fold', 'm1');
export const projBeam = (v: EuvVariant) => legsOf(trainOf(v), 'm1', 'wafer');
export const projMirrors = (v: EuvVariant) => trainOf(v).filter((e) => /^m\d$/.test(e.id)).map((e) => optic(e, v === 'high-na')).join('');
/** Wall between illuminator and projection optics, with the opening for the beam. */
export const aperture = () => pa(`M240 53v131M240 208v230`, 'eu-bulk') + pa(`M234 184h12M234 208h12`, 'sg');

/** Reticle stage: magnet track, carriage, electrostatic chuck and the mask with its pattern facing down. */
export const reticleStage = () =>
  r(382, 58, 288, 7, 'eu-md', 2) + cells([[386, 61, 280]], 9, 3, 22.6, 'eus-p') + cells([[401.800, 61, 264]], 9, 3, 22.6, 'eus-a') +
  `<g class="eu-scan">${r(414, 64, 112, 11, 'a', 3)}${r(420, 67, 22, 4, 'p', 1)}${ci(516, 69.500, 2.200, 'g')}${r(426, 75, 88, 4, 'p', 1)}${r(431, 79, 78, 5, 'c', 1)}${r(431, 83.500, 78, 2.500, 'eu-ml')}${cells([[434, 87, 74]], 4, 2, 3, 'eus-n')}</g>`;

/** Wafer stage: stator, carriage, chuck and a 300 mm wafer seen at a low angle. */
export const waferStage = () =>
  r(268, 426, 408, 7, 'eu-md', 2) + cells([[273, 429.5, 400]], 10, 3, 22, 'eus-p') + cells([[289, 429.5, 384]], 10, 3, 22, 'eus-a') +
  `<g class="eu-step">${pa('M506 426l6 -13h160l6 13z', 'a')}${r(506, 422, 172, 4, 'd')}${flatWafer(WAF[0], 410, 78, 10)}</g><ellipse cx="${WAF[0]}" cy="410" rx="9" ry="2.400" class="p"/>`;
/** Flat wafer in perspective: five rows of fields, always an even number so that the columns line up. */
const flatWafer = (x: number, y: number, rx: number, ry: number) => `<ellipse cx="${x}" cy="${y + ry * 0.25}" rx="${rx}" ry="${ry}" class="n"/><ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" class="eu-waf"/>` + waferFields(x, y, rx, ry);
const waferFields = (x: number, y: number, rx: number, ry: number) => {
  const h = ry * 0.24, step = ry * 0.33, w = rx / 6;
  return cells(
    range(5).map((j) => {
      const yy = (j - 2) * step, k = 2 * Math.floor((rx * Math.sqrt(1 - ((Math.abs(yy) + h / 2) / ry) ** 2) - 1) / w);
      return [x - (k * w) / 2 + w * 0.05, y + yy, k * w - w * 0.1] as const;
    }),
    w * 0.9, h, w * 0.1, 'eus-die',
  );
};

/* ═════════ side panel: the station of the step, enlarged ═════════ */
/** Round icons for the list of stations, 64 × 64. */
const star8 = (x: number, y: number, R: number) => `<path d="${star(9, R, R * 0.5)}" transform="translate(${n1(x)} ${n1(y)})" class="g"/>${ci(x, y, +n1(R * 0.32), 'p')}`;
const face = (x: number, y: number, h: number, deg: number, s = 2, d = 7) => `<g transform="translate(${x} ${y}) rotate(${deg})">${mirror(h, s, d, { legs: false })}</g>`;
export const ICONS = [
  star8(32, 30, 15) + times(8, (i) => `<path d="M32 9v-6" class="eu-e" transform="rotate(${i * 45 + 22} 32 30)"/>`),
  pa('M14 34L52 12L36 54z', 'eu-b') + pa('M14 34L52 12L36 54M52 12L22 48', 'eu-e') + pa('M13 30C10 44 22 58 38 56l1 6C18 66 4 48 7 30z', 'eu-m') + pa('M13 30C10 44 22 58 38 56', 'eu-face') + ci(30, 36, 4, 'g'),
  pa('M4 44L18 14L34 50L56 20', 'eu-e eu-e2') + face(18, 13, 13, 176) + face(35, 51, 13, 4) + face(54, 20, 8, 120, 0, 5),
  r(6, 10, 52, 9, 'a', 2) + r(12, 21, 40, 6, 'c', 1) + r(12, 28, 40, 3, 'eu-ml') + times(5, (i) => r(14 + i * 8, 31, 4 + (i % 2) * 2, 4, 'n')) + pa('M24 60L32 32L40 60', 'eu-e eu-e2'),
  pa('M12 24L52 24L32 58z', 'eu-b') + pa('M12 24L32 58L52 24', 'eu-e') + face(32, 20, 24, 180, 5, 10),
  flat(32, 32, 24),
];
function flat(x: number, y: number, rad: number) {
  const s = (rad * 2) / 6;
  return ci(x, y, rad, 'eu-waf') + cells(range(6).map((j) => { const k = [2, 4, 4, 4, 4, 2][j]!; return [x - (k * s) / 2 + 0.8, y - rad + (j + 0.5) * s, k * s - 1.6] as const; }), s - 1.6, s - 1.6, 1.6, 'eus-die');
}
/** What High-NA changes, 64 × 64. */
export const ICONS_HNA = [
  pa('M32 56L22 14h20z', 'eu-b') + pa('M32 56L6 14M32 56L58 14', 'eu-e eu-e2') + pa('M32 56L22 14M32 56L42 14', 'eu-e') + r(8, 56, 48, 4, 'eu-die', 1),
  `<g transform="translate(32 40) rotate(180)">${mirror(28, 6, 15, { hole: 6, legs: false })}</g>`,
  r(6, 8, 26, 48, 'b', 2) + `<ellipse cx="19" cy="32" rx="7" ry="13" class="g"/>` + pa('M36 32h8M41 28l4 4l-4 4', 'sp') + r(48, 26, 12, 12, 'b', 1) + ci(54, 32, 3, 'g'),
  r(14, 6, 36, 25, 'b', 2) + `<rect x="14.800" y="33.800" width="34.400" height="23.400" rx="2" class="eu-next"/>`,
  cells([[5, 18, 54]], 9, 20, 6, 'eus-b') + cells([[5, 46, 54]], 5, 20, 3.17, 'eus-a'),
];

/** Film strip of the source: droplet, pancake, plasma (300 × 126, laser from below as in the machine). */
const drops = (xs: number[]) => xs.map((x) => pa(`M${x - 31} 53h12M${x - 27} 60h8`, 'eu-speed') + ci(x, 56, 10, 'p') + ci(x + 1.500, 57.500, 8, 'eu-tin')).join('');
const TX = 226;
export const FILM = [
  r(0, 36, 40, 40, 'a', 3) + r(0, 36, 10, 40, 'd') + r(16, 46, 16, 4, 'p', 1) + r(16, 55, 16, 4, 'p', 1) + pa('M40 43h8l12 9v8l-12 9h-8z', 'm') + drops([94, 138, 182]) + pa(`M${TX} 28v56M${TX - 28} 56h56`, 'eu-aim') + `<circle cx="${TX}" cy="56" r="17" class="eu-aim"/>`,
  drops([50, 94]) + r(TX - 4, 64, 8, 62, 'eu-l') + `<circle cx="${TX}" cy="56" r="10" class="eu-aim"/>` + pa(`M${TX - 38} 59c0 -5 18 -6 38 -6s38 1 38 6s-18 5 -38 5s-38 0 -38 -5z`, 'p') + pa(`M${TX - 35} 60c4 3 20 4 35 4s31 -1 35 -4c0 4 -16 5 -35 5s-35 -1 -35 -5z`, 'eu-tin'),
  drops([50, 94]) + pa(`M${TX - 13} 126V64h26v62z`, 'eu-l') + `<circle cx="${TX}" cy="56" r="33" class="g eu-glow"/>` + `<g class="eu-e eu-e2">${times(13, (i) => `<path d="M${TX} 18.500q4 -3.500 0 -7t0 -7" transform="rotate(${(i - 6) * 24} ${TX} 56)"/>`)}</g>` + star8(TX, 56, 25),
];

/** Multilayer mirror: every interface returns a little light (300 × 244). */
export const multilayer = () => {
  const top = 74, d = 14, k = Math.tan((24 * Math.PI) / 180), x0 = 86;
  const xs = range(6).map((i) => ({ x: x0 + i * 2 * d * k, y: top + i * 2 * d }));
  const up = (a: V, w: number) => { const e: V = [a[0] + (a[1] - 14) * k, 14]; return `<path d="${line([a, e])}" class="eu-ray" stroke-width="${w}"/>` + head(e, [k, -1]); };
  return (
    times(11, (i) => r(0, top + i * d, 300, d, i % 2 ? 'eu-si' : 'eu-m')) + r(0, top + 11 * d, 300, 16, 'eu-md') +
    pa(line([[x0 - top * k, 0], [x0, top]]), 'eu-in') +
    xs.slice(1).map((p, i) => `<path d="${line([[xs[i]!.x, xs[i]!.y], [p.x, p.y]])}" class="eu-ray" stroke-width="${5 - i * 0.8}"/>`).join('') +
    xs.map((p) => up([p.x, p.y], 3)).join('') + xs.map((p) => ci(+n1(p.x), p.y, 3.6, 'g')).join('')
  );
};
/** Small arrow head at p, pointing along d. */
const head = (p: V, d: V, c = 'eu-tip') => {
  const u = unit(d), q: V = [-u[1], u[0]];
  return pa(poly([add(p, u, 9), add(p, q, 6), add(p, q, -6)]), c);
};

/** Mask in section, hanging on its chuck, with a beam that is returned and one that is absorbed (300 × 262). */
export const maskSection = () => {
  const k = Math.tan((6 * Math.PI) / 180), y = 112, x = 132, z = 232;
  const s = (262 - y) * k;
  return (
    r(0, 0, 300, 30, 'eu-m') + times(10, (i) => r(12 + i * 30, 22, 18, 5, 'eu-md', 1)) + r(12, 30, 276, 50, 'eu-gl') +
    times(4, (i) => r(12, 80 + i * 7, 276, 3.500, 'eu-m') + r(12, 83.500 + i * 7, 276, 3.500, 'eu-ml')) +
    [[12, 36], [70, 34], [158, 28], [214, 36], [264, 24]].map(([a, w]) => r(a!, 108, w!, 12, 'a')).join('') +
    pa(line([[x - s, 262], [x, y - 2], [x + s * 0.9, 262 - s]]), 'eu-in') + pa(`M${x} ${y + 2}V262`, 'eu-norm') +
    head([x - s * 0.5, (262 + y) / 2 - 4], [k, -1]) + head([x + s * 0.55, (262 + y) / 2 + 4], [k, 1]) +
    pa(line([[z - s * 0.95, 262], [z, 124]]), 'eu-in') + head([z - s * 0.5, (262 + y) / 2 - 4], [k, -1]) + pa(`M${z - 9} 118l18 8M${z + 9} 118l-18 8`, 'eu-stop')
  );
};
/** Stage travel in the same time: the mask goes `k` cells, the wafer one (300 × 156). */
export const travel = (u: string, k: number) => {
  const x0 = 70, L = 184, w = L / k;
  const track = (y: number, m: number) => cells([[x0 + 1, y, w * m - 2]], w - 2, 11, 2, 'eus-g') + (m < k ? cells([[x0 + 1 + w * m, y, w * (k - m) - 2]], w - 2, 11, 2, 'eus-cell') : '');
  return track(55, k) + track(133, 1) + `<g opacity=".3">${use(u, 'mask', x0, 0)}${use(u, 'wafer', x0, 0)}</g>` + use(u, 'mask', x0 + L, 0) + use(u, 'wafer', x0 + w, 0) + pa(`M${x0} 2v150`, 'eu-start');
};

/** One chip as it should look on the wafer; 156 × 99 = a half field (26 × 16.5 mm) at four times its size. */
const chip = () =>
  r(0, 0, 156, 99, 'd', 3) + [[9, 9], [103, 9], [9, 53], [103, 53]].map(([x, y]) => r(x!, y!, 44, 37, 'b', 2) + times(3, (i) => r(x! + 6, y! + 7 + i * 9, 32, 5, 'c'))).join('') + ci(78, 49.5, 20, 'g') + ci(78, 49.5, 9, 'd') + pa('M78 9v14M78 76v14', 'sg');
const useChip = (u: string, x: number, y: number, sx: number, sy = sx) => `<use href="#${u}-chip" transform="translate(${x} ${y}) scale(${sx} ${sy})"/>`;
/** Mask pattern and its reduced image (300 × 190). */
export const shrink = (u: string, v: EuvVariant) => {
  const [w, h] = v === 'euv' ? [172, 109] : [136, 172], y = 95 - h / 2, k = v === 'euv' ? 172 / 156 : 136 / 156, iw = w / 4, ih = v === 'euv' ? h / 4 : h / 8, x = 292 - iw;
  return pa(`M${8 + w} ${y}L${n1(x)} ${n1(95 - ih / 2)}V${n1(95 + ih / 2)}L${8 + w} ${y + h}z`, 'eu-b') + pa(`M${8 + w} ${y}L${n1(x)} ${n1(95 - ih / 2)}M${8 + w} ${y + h}L${n1(x)} ${n1(95 + ih / 2)}`, 'eu-e') + useChip(u, 8, y, +k.toFixed(3), +(v === 'euv' ? k : k * 2).toFixed(3)) + useChip(u, +n1(x), +n1(95 - ih / 2), +(k / 4).toFixed(3));
};
/** Wafer from above: exposed fields, the field under the slit, the way ahead (220 × 208). */
export const stepScan = (v: EuvVariant) => {
  const R = 103, cx = 110, cy = 104, fw = 17.8, fh = v === 'euv' ? 22.6 : 11.3, rows = v === 'euv' ? 9 : 18, cur = v === 'euv' ? 4 : 8, gap = 1.6;
  const done: [number, number, number][] = [], wait: typeof done = [];
  const nx = cx + fw / 2, ny = cy + (cur - rows / 2) * fh;
  for (let j = 0; j < rows; j++) {
    const y = (j + 0.5 - rows / 2) * fh, k = Math.floor(((Math.sqrt(Math.max(0, (R - 2) ** 2 - (Math.abs(y) + fh / 2) ** 2)) - fw / 2) / fw)) * 2 + 1;
    if (k < 1) continue;
    const x0 = cx - (k * fw) / 2 + gap / 2, len = k * fw - gap;
    if (j === cur) {
      done.push([x0, cy + y, nx - x0 - gap / 2]);
      wait.push([nx + fw + gap / 2, cy + y, x0 + len - nx - fw - gap / 2]);
    } else (j < cur ? done : wait).push([x0, cy + y, len]);
  }
  return (
    ci(cx, cy, R, 'eu-waf') + cells(done, fw - gap, fh - gap, gap, 'eus-a') + cells(wait, fw - gap, fh - gap, gap, 'eus-die') +
    r(+n1(nx - 1.5), +n1(ny - 1.5), +n1(fw + 3), +n1(fh + 3), 'p', 1.5) + pa(`M${n1(nx + 1.5)} ${n1(ny + fh * 0.64)}q${n1(fw / 2 - 1.5)} -5 ${n1(fw - 3)} 0`, 'eu-slit')
  );
};

/* ═════════ side by side: NA 0.33 and 0.55 ═════════ */
/** Last mirror, light cone with its half angle and the wafer (500 × 290). */
export const cone = (v: EuvVariant) => {
  const na = v === 'euv' ? 0.33 : 0.55, a = Math.asin(na), y0 = 64, y1 = 256, R = (y1 - y0) * Math.tan(a), hole = v === 'euv' ? 0 : 16, sg = v === 'euv' ? 9 : 17, h = R + 14;
  const top = (x: number): V => [250 + x, y0 + sg * (x / h) ** 2];
  const F: V = [250, y1];
  const arc = 84, ex = 250 + Math.sin(a) * arc, ey = y1 - Math.cos(a) * arc;
  return (
    flatWafer(250, 262, 226, 26) +
    (hole ? pa(poly([top(hole + 4), top(R), F]) + poly([top(-hole - 4), top(-R), F]), 'eu-b') : pa(poly([top(-R), top(R), F]), 'eu-b')) +
    pa(line([top(R), F, top(-R)]), 'eu-e eu-e2') + pa(line([top(R * 0.55), F, top(-R * 0.55)]), 'eu-f') +
    pa(`M250 ${y0 + 4}V${y1}`, 'eu-norm') + pa(`M250 ${y1 - arc}A${arc} ${arc} 0 0 1 ${n1(ex)} ${n1(ey)}`, 'eu-ang') +
    `<g transform="translate(250 ${y0}) rotate(180)">${mirror(+n1(h), sg, v === 'euv' ? 24 : 34, { hole })}</g>` + `<ellipse cx="250" cy="${y1}" rx="16" ry="4" class="p"/>`
  );
};
/** Printed resist lines at one scale: 3.2 units per nanometre (500 × 104). */
export const printed = (nm: number) => {
  const w = nm * 3.2, k = Math.floor((500 - 16) / (w * 2)), x0 = 250 - (k * 2 - 1) * w * 0.5;
  return r(0, 86, 500, 18, 'eu-md') + r(0, 80, 500, 6, 'eu-m') + cells([[x0, 53, (k * 2 - 1) * w]], w, 54, w, 'eus-a') + cells([[x0, 30, (k * 2 - 1) * w]], w, 8, w, 'eus-b') + pa(`M${n1(x0)} 18v-8h${n1(w)}v8`, 'eu-dim');
};
/** Mask and wafer to scale, 2 units per millimetre (500 × 350). */
export const field = (u: string, v: EuvVariant) => {
  const euv = v === 'euv', K = 2, fw = 26 * K, fh = (euv ? 33 : 16.5) * K, full = 33 * K, cy = 157, fx = 416, fy = cy - full / 2, X = 672, R = 150 * K, rows = euv ? 9 : 18;
  const c = (fw * 4) / 156, px = 157 - fw * 2, py = cy - full * 2;
  // fields to the right of the active one, row by row; the active full field stays free
  const rest: [number, number, number][] = [];
  for (let j = 0; j < rows; j++) {
    const y = cy + (j + 0.5 - rows / 2) * fh, far = Math.abs(y - cy) + fh / 2, edge = X - Math.sqrt(Math.max(0, (R - 4) ** 2 - far ** 2));
    const first = Math.max(-1, Math.ceil((edge - fx) / fw)), i0 = Math.abs(y - cy) < full / 2 && first < 1 ? 1 : first, x = fx + i0 * fw + 1.2;
    if (far < R - 4 && x < 500 && y - fh / 2 < 350 && y + fh / 2 > 0) rest.push([x, y, 500 - x]);
  }
  const q = Math.sqrt(R ** 2 - (X - 500) ** 2), n = +(c / 4).toFixed(4), C = +c.toFixed(4);
  return (
    `<path d="M500 ${n1(cy - q)}A${R} ${R} 0 0 0 500 ${n1(cy + q)}z" class="eu-waf"/>` + cells(rest, fw - 2.4, fh - 2.4, 2.4, 'eus-die') +
    r(5, 5, 304, 304, 'eu-m', 5) + r(12, 12, 290, 290, 'eu-gl', 3) + r(+n1(px - 5), +n1(py - 5), +n1(fw * 4 + 10), +n1(full * 4 + 10), 'n', 2) +
    pa(`M${n1(px + fw * 4)} ${n1(py)}L${fx} ${n1(fy)}v${n1(fh)}L${n1(px + fw * 4)} ${n1(py + full * 4)}z`, 'eu-b') +
    (euv
      ? useChip(u, +n1(px), +n1(py), C) + useChip(u, +n1(px), cy, C) + useChip(u, fx, +n1(fy), n) + useChip(u, fx, cy, n)
      : useChip(u, +n1(px), +n1(py), C, C * 2) + useChip(u, fx, +n1(fy), n) + `<rect x="${fx + 1}" y="${cy + 1}" width="${n1(fw - 2)}" height="${n1(fh - 2)}" rx="2" class="eu-next"/>`) +
    pa(`M${n1(px + fw * 4)} ${n1(py)}L${fx} ${n1(fy)}M${n1(px + fw * 4)} ${n1(py + full * 4)}L${fx} ${n1(fy + fh)}`, 'eu-e eu-e2') +
    pa(`M${n1(px)} 322v18M${n1(px + fw * 4)} 322v18M${n1(px)} 331h${n1(fw * 4)}`, 'eu-dim') +
    pa(`M${fx} ${n1(fy + full + 6)}v12M${n1(fx + fw)} ${n1(fy + full + 6)}v12M${fx} ${n1(fy + full + 12)}h${n1(fw)}`, 'eu-dim')
  );
};
/** Two half fields joined into one large die (300 × 86). */
export const stitch = (u: string) =>
  useChip(u, 4, 23, 0.41) + pa('M80 43h16M88 35v16', 'eu-plus') + useChip(u, 108, 23, 0.41) + pa('M186 43h24m-7 -7l7 7l-7 7', 'eu-plus') + useChip(u, 226, 2.500, 0.41) + useChip(u, 226, 43, 0.41) + pa('M218 43h80', 'eu-seam');

/** Tag position over the machine picture, in per cent. */
export const pos = (x: number, y: number) => `left:${n1((x / W) * 100)}%;top:${n1((y / H) * 100)}%`;
/** Beside mirror `id`: behind its back, or at the end of the two large High-NA mirrors. */
export const beside = (v: EuvVariant, id: string) => {
  const e = trainOf(v).find((m) => m.id === id)!;
  if (v === 'euv' && id === 'm1') return pos(461, 186);
  if (v === 'euv' && id === 'm4') return pos(470, 232);
  const p = v === 'high-na' && /5|6/.test(id) ? add(e.p, [-1, 0], half(e) + 16) : add(e.p, e.n, -((D[id] ?? 10) + 17));
  return pos(p[0], p[1]);
};
