/**
 * 縮放定律地圖 (plate scaling-surface): the loss formula, the map and section geometry, and the drawings.
 *
 * Loss uses the functional form fitted in the Chinchilla paper (Hoffmann et al., 2022), L = E + A/N^α + B/D^β, with
 * α = β and B = A·20^α, so every budget C ≈ 6ND has its minimum at exactly 20 tokens per parameter. The constants are
 * illustrative (示意). Axes are log10: N = 10^8 … 10^12 parameters, D = 10^9 … 10^13 training tokens.
 *
 * Map: 440 × 440 units, 110 per decade, so a budget line is a 45° diagonal and ten times the budget moves it by
 * (55, −55). Section: 360 × 400 units with the irreducible loss E as the floor.
 */
import { ci, pa, r } from './draw';

const LG_N = [8, 12] as const;
const LG_D = [9, 13] as const;
const LG_RATIO = Math.log10(20);
const LG6 = Math.log10(6);
const ALPHA = 0.34;
const A = 406.4;
const B = A * 20 ** ALPHA;
const E = 1.69;
const K = ALPHA * Math.LN10;

type Point = readonly [lgN: number, lgD: number];
export const loss = ([n, d]: Point): number => E + A * 10 ** (-ALPHA * n) + B * 10 ** (-ALPHA * d);
const lgCompute = ([n, d]: Point) => LG6 + n + d;

export const n1 = (v: number) => Math.round(v * 10) / 10;
export const pct = (v: number, of: number) => `${n1((v / of) * 100)}%`;
export const fmt = (p: Point) => loss(p).toFixed(2);

/* ───────── zh-TW numbers ───────── */
/** 2 significant digits: 9.1e9 → 「91 億」. */
export function zh(lg: number): string {
  const v = 10 ** lg;
  const [div, unit] = v >= 1e12 ? [1e12, '兆'] : [1e8, '億'];
  const x = v / div;
  const p = 10 ** (Math.floor(Math.log10(x) + 1e-9) - 1);
  return `${(Math.round(x / p) * p).toLocaleString('en-US', { maximumFractionDigits: 1 })} ${unit}`;
}
const sup = (e: number) => [...String(e)].map((c) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[Number(c)]).join('');

/* ───────── map ───────── */
export const S = 440;
const DEC = S / 4;
const mx = (n: number) => (n - LG_N[0]) * DEC;
const my = (d: number) => (LG_D[1] - d) * DEC;
export const at = ([n, d]: Point) => ({ x: n1(mx(n)), y: n1(my(d)) });
export const spot = (p: Point) => `left:${pct(mx(p[0]), S)};top:${pct(my(p[1]), S)}`;

/** Colour strength (percent of the hue) of a loss value. */
const tint = (L: number) => Math.round(6 + ((Math.min(3.45, L) - 1.7) / 1.75) * 94);

/**
 * Curve of equal loss, exact Hermite segments: with p = the parameter term's share of L − E,
 * lgN = lg(A/(pR))/α and lgD = lg(B/((1−p)R))/α.
 */
function isoLoss(L: number, segments: number, from?: number, to?: number) {
  const R = L - E;
  const n = (p: number) => Math.log10(A / (p * R)) / ALPHA;
  const d = (p: number) => Math.log10(B / ((1 - p) * R)) / ALPHA;
  const share = (lg: number, k: number) => (k * 10 ** (-ALPHA * lg)) / R;
  const p0 = from === undefined ? Math.min(share(LG_N[0], A), 1 - share(LG_D[1], B)) : share(from, A);
  const p1 = to === undefined ? Math.max(share(LG_N[1], A), 1 - share(LG_D[0], B)) : share(to, A);
  const logit = (p: number) => Math.log(p / (1 - p));
  const t0 = logit(p0);
  const h = (logit(p1) - t0) / segments;
  const pts = Array.from({ length: segments + 1 }, (_, i) => {
    const p = 1 / (1 + Math.exp(-(t0 + h * i)));
    return { x: mx(n(p)), y: my(d(p)), dx: (-(1 - p) / K) * DEC, dy: (-p / K) * DEC };
  });
  const path = pts
    .map((q, i) => {
      const o = pts[i - 1];
      return o ? `C${[o.x + (o.dx * h) / 3, o.y + (o.dy * h) / 3, q.x - (q.dx * h) / 3, q.y - (q.dy * h) / 3, q.x, q.y].map(n1).join(' ')}` : `M${n1(q.x)} ${n1(q.y)}`;
    })
    .join('');
  return { path, x0: n1(pts[0]!.x) };
}

const LEVELS = Array.from({ length: 17 }, (_, i) => Math.round((3.4 - i * 0.1) * 10) / 10);
/** One region per 0.1 of loss, painted from the high corner to the low corner. */
export const bands = LEVELS.map((L) => {
  const { path, x0 } = isoLoss(L, L > 3 ? 3 : 5);
  return { L, t: tint(L - 0.05), d: `${path}H${S}V0H${x0}Z`, main: Math.abs(L * 2 - Math.round(L * 2)) < 0.01 };
});
/** Contour labels, at the share p of the parameter term. */
export const contourTags = (
  [
    [3, 0.44, '0 1 2 4'],
    [2.5, 0.35, '0 2 4'],
    [2.2, 0.3, '0 3 4'],
    [2, 0.36, '0 1 3'],
    [1.9, 0.68, '0 1 4'],
    [1.8, 0.35, '0 1 3 4'],
  ] as const
).map(([L, p, show]) => {
  const R = L - E;
  const q: Point = [Math.log10(A / (p * R)) / ALPHA, Math.log10(B / ((1 - p) * R)) / ALPHA];
  return { L: L.toFixed(1), t: tint(L), show, style: spot(q), minor: L === 2 || L === 1.9 };
});

/** Tooltip of a configuration. */
export const describe = (p: Point) => `${zh(p[0])}參數 × ${zh(p[1])} Token，損失 ${fmt(p)}（示意）`;
export const ridge = `M0 ${n1(my(LG_N[0] + LG_RATIO))}L${n1(mx(LG_D[1] - LG_RATIO))} 0`;
export const nTicks = ['1 億', '10 億', '100 億', '1,000 億', '1 兆'];
export const dTicks = ['10 億', '100 億', '1,000 億', '1 兆', '10 兆'];

/* The five configurations of steps 0–2: 10 or 1,000 億 parameters × 200 億 or 2 兆 tokens, and the middle one. */
const onRidge = (n: number): Point => [n, n + LG_RATIO];
export const SMALL = onRidge(9);
export const MID = onRidge(10);
export const LARGE = onRidge(11);
export const DATA_ONLY: Point = [9, 11 + LG_RATIO];
export const PARAMS_ONLY: Point = [11, 9 + LG_RATIO];

/* ───────── budgets (steps 2 and 3): 1.2×10²⁰ … 1.2×10²⁴, each a tenfold step ───────── */
export const budgets = [-2, -1, 0, 1, 2].map((b) => {
  const best = onRidge(10 + b / 2);
  const e = Math.floor(lgCompute(best));
  const alloc = (k: number): Point => [best[0] + k, best[1] - k];
  const k = 33.1 + b * DEC;
  return {
    b,
    text: `1.2×10${sup(e)}`,
    spoken: `1.2 乘以 10 的 ${e} 次方`,
    /** Every U curve is the same curve, scaled toward the floor E. */
    scale: Math.round(10 ** ((-ALPHA * b) / 2) * 1000) / 1000,
    best,
    picks: [alloc(-1), best, alloc(1)],
    line: `M${n1(Math.max(0, k))} ${n1(Math.max(0, -k))}L${n1(Math.min(S, S + k))} ${n1(Math.min(S, S - k))}`,
    end: { x: Math.min(S, S + k), y: Math.min(S, S - k) },
  };
});

/* ───────── step 4: B is small and over-trained, A is the compute-optimal model with the same loss ───────── */
export const PT_B: Point = [9.7, 12.7];
const L_AB = loss(PT_B);
export const PT_A = onRidge(Math.log10((2 * A) / (L_AB - E)) / ALPHA);
export const sameLoss = isoLoss(L_AB, 5).path;
export const walk = isoLoss(L_AB, 2, PT_A[0] - 0.08, PT_B[0] + 0.1).path;
/** Arrow head at the end of `walk`: the curve's direction there. */
export const walkEnd = (() => {
  const n = PT_B[0] + 0.1;
  const d = -Math.log10((L_AB - E - A * 10 ** (-ALPHA * n)) / B) / ALPHA;
  const p = (A * 10 ** (-ALPHA * n)) / (L_AB - E);
  return `translate(${n1(mx(n))} ${n1(my(d))}) rotate(${Math.round((Math.atan2(-p, -(1 - p)) * 180) / Math.PI)})`;
})();
/** The point where the line of equal loss is named. */
export const PT_SAME: Point = [11.4, -Math.log10((L_AB - E - A * 10 ** (-ALPHA * 11.4)) / B) / ALPHA];
export const trainRatio = 10 ** (lgCompute(PT_B) - lgCompute(PT_A));
export const inferRatio = 10 ** (PT_B[0] - PT_A[0]);

/* ───────── section ───────── */
export const W = 360;
export const H = 400;
/** Units per 1.0 of loss: the whole hill (step 0) and the close-up (steps 1–3). */
const FAR = 253;
const NEAR = 460;
const up = (L: number, scale: number) => H - (L - E) * scale;
export const lossTicks = (scale: 'far' | 'near') => (scale === 'far' ? [3, 2.5, 2] : [2.4, 2.2, 2, 1.8]).map((L) => ({ L: L.toFixed(1), style: `top:${pct(up(L, scale === 'far' ? FAR : NEAR), H)}` }));
export const strata = (scale: 'far' | 'near') => {
  const u = scale === 'far' ? FAR : NEAR;
  return Array.from({ length: 18 }, (_, i) => 1.69 + (i ? 0.01 + i * 0.1 : 0))
    .map((L, i) => ({ y: n1(Math.max(0, up(1.8 + i * 0.1, u))), y2: n1(up(L, u)), t: tint(1.75 + i * 0.1) }))
    .filter((s) => s.y2 > 0)
    .map((s) => ({ y: s.y, h: n1(s.y2 - s.y), t: s.t }));
};

/** Smooth curve through y = f(x) with exact slopes (numeric derivative). */
function curve(f: (x: number) => number, x0: number, x1: number, segments: number): string {
  const h = (x1 - x0) / segments;
  const g = (x: number) => (f(x + 0.01) - f(x - 0.01)) / 0.02;
  let d = `M${n1(x0)} ${n1(f(x0))}`;
  for (let i = 0; i < segments; i++) {
    const a = x0 + i * h;
    const b = a + h;
    d += `C${[a + h / 3, f(a) + (g(a) * h) / 3, b - h / 3, f(b) - (g(b) * h) / 3, b, f(b)].map(n1).join(' ')}`;
  }
  return d;
}
const sky = (d: string) => `${d}V-900H0Z`;

// Step 0: along the ridge from 1 億 parameters to the edge of the map.
const N_END = LG_D[1] - LG_RATIO;
const hx = (n: number) => ((n - LG_N[0]) / (N_END - LG_N[0])) * W;
const hy = (x: number) => up(loss(onRidge(LG_N[0] + (x / W) * (N_END - LG_N[0]))), FAR);
const hillPath = curve(hy, 0, W, 7);
export const hill = { line: hillPath, sky: sky(hillPath), at: hx, y: hy };

// Step 1: from 10 億 × 200 億, scaled up by ×1 … ×100 on both sides or on one side.
const GX0 = 46;
const GDEC = 118;
export const gx = (lg: number) => GX0 + lg * GDEC;
const both = (x: number) => up(loss(onRidge(9 + (x - GX0) / GDEC)), NEAR);
const single = (x: number) => up(loss([9 + (x - GX0) / GDEC, SMALL[1]]), NEAR);
const singlePath = curve(single, 0, W, 6);
const bothPath = curve(both, 0, W, 6);
export const grow = { both: bothPath, single: singlePath, skyBoth: sky(bothPath), skySingle: sky(singlePath), bothY: (lg: number) => both(gx(lg)), singleY: (lg: number) => single(gx(lg)) };

// Steps 2 and 3: along a budget line. x = parameters relative to the optimum, 120 units per decade.
const UDEC = 120;
export const ux = (k: number) => W / 2 + k * UDEC;
const uAt = (x: number) => up(E + (loss(MID) - E) * Math.cosh((K * (x - W / 2)) / UDEC), NEAR);
const uPath = curve(uAt, 0, W, 6);
/** The U curve and the area above it, used once per budget. */
export const uSprites = (u: string) => `<path id="${u}-sky" class="sl__sky" d="${sky(uPath)}"/><path id="${u}-u" class="sl__line" d="${uPath}"/>`;
export const uHeight = (k: number) => H - uAt(ux(k));
const uy = (x: number) => H - uAt(x);
export const ratioTicks = ['2,000', '200', '20', '2', '0.2'].map((text, i) => ({ text, style: `left:${pct(ux((i - 2) / 2), W)}` }));

/* ───────── drawings ───────── */
/** Reading robot, feet at (0, 0), 76 tall. */
const bot = () =>
  pa('M0 -60v-9', 'sn') + ci(0, -71, 4, 'g') +
  r(-10, -12, 7, 11, 'n', 1) + r(3, -12, 7, 11, 'n', 1) + r(-13, -4, 11, 4, 'd', 2) + r(2, -4, 11, 4, 'd', 2) +
  pa('M-11 -32h22l5 21h-32z', 'd') +
  r(-26, -50, 6, 13, 'd', 2) + r(20, -50, 6, 13, 'd', 2) + r(-22, -61, 44, 32, 'a', 12) + r(-16, -54, 32, 18, 'night', 8) +
  ci(-7, -45.500, 3.2, 'g') + ci(7, -45.500, 3.2, 'g') +
  `<g style="--k:var(--hue-semi-equipment-materials)">${pa('M-20 -27l20 4l20 -4v17l-20 4l-20 -4z', 'd')}</g>` +
  pa('M-18 -29.500l18 4.500l18 -4.500v16.500l-18 4.500l-18 -4.500z', 'p') + pa('M0 -25v16.500M-14 -23l9 2.200M-14 -18.500l9 2.200M14 -23l-9 2.200M14 -18.500l-9 2.200', 'sl__print') +
  ci(-20, -17, 3.6, 'd') + ci(20, -17, 3.6, 'd');
const HUES = ['semi-equipment-materials', 'servers-systems', 'energy-power', 'physical-ai'];
/** One book lying flat, 40 × 8, bottom left at (0, 0). */
const book = r(0, -8, 40, 8, 'a', 2) + r(6, -6.2, 34, 4.4, 'p');
const JOG = [0, 4, -2, 3, -1, 5, 1, -3];
export const pile = (u: string, count: number) =>
  Array.from({ length: count }, (_, i) => `<use href="#${u}-b${(i * 3 + (i >> 2)) % 4}" x="${JOG[i % 8]! - 20}" y="${-i * 8}"/>`).join('');
/** Selectors only match inside the shadow tree of <use>, so every sprite carries the class "art" itself. */
export const sprites = (u: string) =>
  HUES.map((h, i) => `<g id="${u}-b${i}" class="art" style="--k:var(--hue-${h})">${book}</g>`).join('') +
  [['bot', bot()], ['lots', pile(u, 11)], ['some', pile(u, 5)]].map(([id, d]) => `<g id="${u}-${id}" class="art">${d}</g>`).join('');

/** A model and its reading: robot size = parameters, pile height = tokens. The feet stand on y = 0, x from 0 to `w`. */
export const casts = {
  small: { w: 62, h: 50, bot: 0.62, pile: '', px: 0 },
  crammed: { w: 78, h: 92, bot: 0.62, pile: 'lots', px: 56 },
  medium: { w: 96, h: 74, bot: 0.92, pile: 'some', px: 74 },
  hungry: { w: 74, h: 104, bot: 1.34, pile: '', px: 0 },
  scholar: { w: 116, h: 100, bot: 1.34, pile: 'lots', px: 94 },
} as const;
export type Cast = keyof typeof casts;
export const cast = (u: string, id: Cast) => {
  const c = casts[id];
  const books = c.pile ? `<use href="#${u}-${c.pile}" transform="translate(${c.px} 0)"/>` : '';
  return `${books}<use href="#${u}-bot" transform="translate(${n1(26 * c.bot + 1)} 0) scale(${c.bot})"/>`;
};

type Piece = { id: 'bot' | 'lots' | 'some'; x: number; size: number };
export const place = (u: string, { id, x, size }: Piece, y: number) => `<use href="#${u}-${id}" transform="translate(${n1(x)} ${n1(y)})${size === 1 ? '' : ` scale(${size})`}"/>`;
/** On the slope of step 0: three sizes, each with its reading. */
export const hikers: Piece[] = [
  { id: 'bot', x: hill.at(9), size: 0.62 },
  { id: 'bot', x: hill.at(10) - 20, size: 0.92 },
  { id: 'some', x: hill.at(10) + 22, size: 1 },
  { id: 'bot', x: hill.at(11) - 10, size: 1.34 },
  { id: 'lots', x: hill.at(11) + 45, size: 1 },
];
/** On the U curve of step 2; `h` is the height at the base budget. */
export const sitters = (
  [
    { id: 'bot', x: 31, size: 0.62 },
    { id: 'lots', x: 88, size: 1 },
    { id: 'bot', x: 157, size: 0.92 },
    { id: 'some', x: 212, size: 1 },
    { id: 'bot', x: 326, size: 1.2 },
  ] as Piece[]
).map((q) => {
  const half = q.id === 'bot' ? 13 * q.size : 16;
  return { ...q, h: n1((uy(q.x) + Math.max(uy(q.x - half), uy(q.x + half))) / 2) };
});

/* ───────── inference-time scaling sketch (step 4): an S curve, no data ───────── */
const acc = (t: number) => 0.1 + 0.78 / (1 + Math.exp(-(t - 0.42) * 6.5));
export const SK = { w: 360, h: 206 };
const sx = (t: number) => 30 + t * 300;
const sy = (x: number) => 202 - acc((x - 30) / 300) * 100;
/** Thought cloud above a robot: `n` lines of thinking. */
const cloud = (x: number, y: number, n: number) => {
  const w = 34 + n * 8;
  const h = 12 + n * 8;
  return (
    ci(x - 5, y + 5, 2.4, 'c') + ci(x - 1, y - 1, 3.8, 'c') + r(x - w / 2, y - 6 - h, w, h, 'c', 10) +
    Array.from({ length: n }, (_, i) => `<path d="M${x - w / 2 + 10} ${n1(y - 6 - h + 10 + i * 8)}h${i === n - 1 ? w - 32 : w - 20}" class="sl__print"/>`).join('')
  );
};
const stops = [0.08, 0.5, 0.92].map((t, i) => ({ x: n1(sx(t)), y: n1(sy(sx(t))), clouds: [0, 2, 5][i]! }));
export const think = {
  line: curve(sy, 14, 350, 5),
  stops,
  art: (u: string) => stops.map((d) => `<use href="#${u}-bot" transform="translate(${d.x} ${n1(d.y - 6)}) scale(.75)"/>${d.clouds ? cloud(d.x + 6, d.y - 70, d.clouds) : ''}`).join(''),
};

let count = 0;
export const uid = () => `sl${++count % 1_000_000}`;
