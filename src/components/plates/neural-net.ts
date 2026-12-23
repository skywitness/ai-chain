// Data and drawings for the neural-net plate (art/neural-net.astro).
// The numbers are real: the small 4-6-6-3 network of the old scene (mlp.ts), run and trained at build time on its
// synthetic animals. Weights are rounded to one decimal so that readers can redo the sums shown in the drawing.
import { createRng } from '../../three/core/rng';
import { FEATURES, makeSample, MLP, type Grads, type Pass } from '../../three/scenes/neural-net/mlp';
import { ci, pa, r } from './draw';

export const ROUNDS = 12;
export const BATCH = 6;
/** The cat in the picture: 耳朵尖, 體型大, 有羽毛, 叫聲高 */
const CAT = [0.9, 0.3, 0, 0.7];
const LENS = 2; // the circled neuron of hidden layer 1
const r1 = (v: number) => Math.round(v * 10) / 10 + 0;
const roundNet = (m: MLP) => {
  m.w = m.w.map((W) => W.map((row) => row.map(r1)));
  m.b = m.b.map((row) => row.map(r1));
};
/** Whole percentages that add up to 100. */
const percents = (p: readonly number[]) => {
  const out = p.map((v) => Math.floor(v * 100));
  const order = p.map((v, i) => ({ i, rest: v * 100 - Math.floor(v * 100) })).sort((a, b) => b.rest - a.rest);
  for (let k = 0, left = 100 - out.reduce((s, v) => s + v, 0); k < left; k++) out[order[k]!.i]! += 1;
  return out;
};

export interface NetState {
  w: number[][][];
  b: number[][];
  pass: Pass;
  pct: number[];
}
const snapshot = (m: MLP): NetState => {
  const pass = m.forward(CAT, 0);
  return { w: m.w.map((W) => W.map((row) => [...row])), b: m.b.map((row) => [...row]), pass, pct: percents(pass.probs) };
};

const rng = createRng(918);
const net = new MLP([4, 6, 6, 3], rng);
net.b = net.b.map((row) => row.map(() => 0.1));
roundNet(net);
export const before = snapshot(net);
const grads = net.backward(before.pass, 0);
/** Error on the cat after 0, 1, 2 … rounds of practice. */
export const curve = [before.pass.loss];
for (let n = 0; n < ROUNDS; n++) {
  const batch: Grads[] = Array.from({ length: BATCH }, (_, k) => {
    const s = makeSample(rng, k % 3);
    return net.backward(net.forward(s.x, s.y), s.y);
  });
  net.step(batch, 0.5);
  curve.push(net.forward(CAT, 0).loss);
}
roundNet(net);
export const after = snapshot(net);

export const features = FEATURES.map((name, i) => ({ name, value: CAT[i]!.toFixed(1) }));
/** What the circled neuron computes: input × weight for every feature, the bias and the result. */
export const lens = (s: NetState) => ({
  terms: features.map((f, i) => ({ ...f, w: s.w[0]![LENS]![i]! })),
  bias: s.b[0]![LENS]!.toFixed(1),
  out: s.pass.acts[1]![LENS]!.toFixed(1),
});

/* ───────── geometry (viewBox 0 0 400 380) ───────── */
export const NW = 400;
export const NH = 380;
export const LX = [26, 142, 258, 374];
const COUNT = [4, 6, 6, 3];
const GAP = [80, 56, 56, 104];
const RAD = [18, 18, 18, 20];
export const ny = (l: number, i: number) => 214 + (i - (COUNT[l]! - 1) / 2) * GAP[l]!;

/** Line width of a weight. */
export const thick = (w: number) => Math.round((0.7 + 7.6 * Math.min(1, Math.abs(w) / 1.7) ** 1.35) * 2) / 2 || 0.5;
type Edge = { l: number; i: number; j: number };
const all: Edge[] = [0, 1, 2].flatMap((l) => Array.from({ length: COUNT[l]! * COUNT[l + 1]! }, (_, k) => ({ l, i: k % COUNT[l]!, j: Math.floor(k / COUNT[l]!) })));
const line = ({ l, i, j }: Edge, back = false) => {
  const a = `${LX[l]} ${ny(l, i)}`, b = `${LX[l + 1]} ${ny(l + 1, j)}`;
  return back ? `M${b}L${a}` : `M${a}L${b}`;
};
/** One path per class and width, thinnest first, so 78 lines stay small in the page. */
const bundle = (items: { e: Edge; c: string; w: number }[], back = false) => {
  const groups = new Map<string, { c: string; w: number; d: string }>();
  for (const { e, c, w } of items) {
    const g = groups.get(c + w) ?? { c, w, d: '' };
    g.d += line(e, back);
    groups.set(c + w, g);
  }
  return [...groups.values()].sort((a, b) => a.w - b.w).map((g) => `<path class="${g.c}" stroke-width="${g.w}" d="${g.d}"/>`).join('');
};
export const weights = (s: NetState) =>
  bundle(all.map((e) => {
    const v = s.w[e.l]![e.j]![e.i]!, w = thick(v);
    return { e, w, c: (v < 0 ? 'neg' : 'pos') + (w < 2 ? ' weak' : w < 4 ? ' mid' : '') };
  }));
/** Signal in step 1: as wide as weight × what the neuron sends, one group per layer gap. */
export const signals = (s: NetState) =>
  [0, 1, 2].map((l) => bundle(all.filter((e) => e.l === l).map((e) => ({ e, c: 'sig', w: Math.min(7, Math.round(2 * (1 + 3 * Math.abs(s.w[l]![e.j]![e.i]! * s.pass.acts[l]![e.i]!))) / 2) })).filter((x) => x.w >= 2)));
/** Share of the blame per weight in step 3 (|gradient|), drawn from right to left. */
const gMax = Math.max(...all.map((e) => Math.abs(grads.w[e.l]![e.j]![e.i]!)));
export const blame = [0, 1, 2].map((l) => {
  const items = all.filter((e) => e.l === l).map((e) => ({ e, g: Math.abs(grads.w[l]![e.j]![e.i]!) / gMax })).filter((x) => x.g > 0.08);
  return bundle(items.map(({ e, g }) => ({ e, c: g < 0.3 ? 'err run mid' : 'err run', w: Math.round((1.5 + 7.5 * g) * 2) / 2 })), true);
});
/** Weights that visibly changed after practice. */
const change = all.map((e) => ({ e, w0: thick(before.w[e.l]![e.j]![e.i]!), w1: thick(after.w[e.l]![e.j]![e.i]!) }));
export const thicker = change.filter((c) => c.w1 - c.w0 >= 1.5);
export const thinner = change.filter((c) => c.w0 - c.w1 >= 1);
export const changed = bundle([...thicker.map((c) => ({ e: c.e, c: 'grown', w: c.w1 + 5 })), ...thinner.map((c) => ({ e: c.e, c: 'shrunk', w: c.w0 + 5 }))]);

/** Dark lamps; the yellow light inside grows with the neuron's output. */
export const lamps = COUNT.map((n, l) => Array.from({ length: n }, (_, i) => ci(LX[l]!, ny(l, i), RAD[l]!, 'lamp')).join('')).join('');
export const lights = (s: NetState) =>
  s.pass.acts.map((acts, l) => acts.map((a, i) => {
    const v = Math.min(1, a / (l === 1 || l === 2 ? 2 : 1));
    return v < 0.02 ? '' : ci(LX[l]!, ny(l, i), Math.round((3 + (RAD[l]! - 7) * Math.sqrt(v)) * 10) / 10, 'g');
  }).join(''));
export const lensRing = `<circle class="ring" cx="${LX[1]}" cy="${ny(1, LENS)}" r="24"/>`;

/* ───────── charts ───────── */
type Pt = [number, number];
const poly = (pts: Pt[]) => 'M' + pts.map((p) => p.join(' ')).join('L');
/** Step 2 covers the network with the curve error = -ln(probability of the right answer); same viewBox as the network. */
const px = (p: number) => Math.round((58 + p * 296) * 10) / 10;
const py = (loss: number) => Math.round((318 - loss * 82) * 10) / 10;
export const lossChart = {
  line: poly(Array.from({ length: 29 }, (_, k) => 0.05 + (0.95 * k) / 28).map((p): Pt => [px(p), py(-Math.log(p))])),
  /** along the curve, a little above it, from the cat to the goal */
  way: poly(Array.from({ length: 10 }, (_, k) => 0.42 + (0.4 * k) / 9).map((p): Pt => [px(p) + 6, py(-Math.log(p)) - 22])),
  head: `M${px(0.82) - 9} ${py(-Math.log(0.82)) - 35}l15 13l-19 5`,
  x: px(before.pass.probs[0]!), y: py(before.pass.loss), x0: px(0), y0: py(0), x1: px(1),
};
/** Error after each round, viewBox 0 0 220 78. */
const points = curve.map((v, k): Pt => [Math.round((8 + (k / ROUNDS) * 204) * 10) / 10, Math.round((70 - (v / 1.6) * 62) * 10) / 10]);
export const trainChart = { points, line: poly(points) };

/* ───────── animals ───────── */
const CAT_K = 'style="--k: var(--hue-energy-power)"';
/** Cat's head, 92 × 84, centred on 0 0. */
const catHead =
  pa('M-42 -4L-41 -46Q-40 -50 -36 -47L-12 -29ZM42 -4L41 -46Q40 -50 36 -47L12 -29Z', 'a') +
  `<g style="--k: var(--hue-physical-ai)">${pa('M-36 -14L-36 -38L-20 -26ZM36 -14L36 -38L20 -26Z', 'b')}</g>` +
  '<ellipse rx="45" ry="37" class="a"/>' +
  pa('M-3 -37h6l-1 17h-4zM-17 -34.500l6 -1.500l2 13h-4zM17 -34.500l-6 -1.500l-2 13h4zM-45 -3l15 2.500l-14 3.500zM-42 13l14 -2.500l-10 8zM45 -3l-15 2.500l14 3.500zM42 13l-14 -2.500l10 8z', 'd') +
  '<ellipse cx="0" cy="16" rx="20" ry="14" class="c"/>' +
  '<ellipse cx="-19" cy="-3" rx="8" ry="9.500" class="eye"/><ellipse cx="19" cy="-3" rx="8" ry="9.500" class="eye"/>' +
  ci(-16, -7, 2.8, 'p') + ci(22, -7, 2.8, 'p') +
  `<g style="--k: var(--hue-physical-ai)">${pa('M-5 9h10l-5 5.500z', 'a')}</g>` +
  '<path class="ink" d="M0 14v3M0 17q-5 6 -10 2M0 17q5 6 10 2M-24 13l-24 -3M-24 18l-23 4M24 13l24 -3M24 18l23 4"/>';

/** Symbol ids carry the variant: two embeds on one page must not share ids. CSS cannot look past <use>, hence .art inside. */
export const face = (i: number, variant: string) => `<use href="#nn-${CAST[i]}-${variant}" x="-52" y="-52" width="104" height="104"/>`;
const CAST = ['cat', 'dog', 'bird'];
/** The cat on its cat tree, viewBox 0 0 150 380. */
export const catScene = (variant: string) =>
  faces.map((f, i) => `<symbol id="nn-${CAST[i]}-${variant}" viewBox="-52 -52 104 104" overflow="visible"><g class="art nn-f">${f}</g></symbol>`).join('') +
  `<g class="p">${r(16, 26, 84, 40, 'p', 20)}${pa('M60 62l14 18l4 -20z', 'p')}</g><text x="58" y="53" class="meow">喵～</text>` +
  `<g ${CAT_K}>` +
  '<path d="M112 300c34 6 34 34 20 44" class="tail"/>' +
  r(26, 366, 98, 14, 'd', 4) + r(61, 332, 28, 36, 'c') + pa('M61 338h28v3h-28zM61 346h28v3h-28zM61 354h28v3h-28zM61 362h28v3h-28z', 'b') +
  pa('M75 196c-34 0 -52 52 -50 122h100c2 -70 -16 -122 -50 -122z', 'a') +
  pa('M25.500 268l15 3l-15.500 7zM25 288l15 1l-15 9zM124.500 268l-15 3l15.500 7zM125 288l-15 1l15 9z', 'd') +
  pa('M75 196c-17 0 -25 12 -25 27c0 20 13 29 25 35c12 -6 25 -15 25 -35c0 -15 -8 -27 -25 -27z', 'c') +
  '<path d="M75 262v46M50 270q-5 20 -4 38M100 270q5 20 4 38" class="seam"/>' +
  r(43, 304, 30, 15, 'c', 7.5) + r(77, 304, 30, 15, 'c', 7.5) +
  `<g transform="translate(75 162)">${face(0, variant)}</g>` +
  r(8, 318, 134, 14, 'd', 5) +
  '</g>' +
  `<path d="M22 332v16" class="ink"/><g style="--k: var(--hue-physical-ai)">${ci(22, 354, 7.5, 'a')}${pa('M15 351q7 5 14 2', 'sp')}</g>`;

/** Answer icons, viewBox -52 -52 104 104. */
const faces = [
  `<g ${CAT_K} transform="translate(0 6)">${catHead}</g>`,
  '<g style="--k: var(--hue-semi-equipment-materials)">' +
    '<path d="M-34 -30q34 -22 68 0q9 34 -8 58q-26 22 -52 0q-17 -24 -8 -58z" class="k2"/>' +
    pa('M-30 -34c-22 -4 -24 26 -18 44c4 11 13 8 16 -4c4 -16 8 -28 2 -40zM30 -34c22 -4 24 26 18 44c-4 11 -13 8 -16 -4c-4 -16 -8 -28 -2 -40z', 'k3') +
    pa('M-8 -40h16l-4 30h-8z', 'p') + '<ellipse cx="0" cy="17" rx="23" ry="18" class="p"/>' +
    '<ellipse cx="-17" cy="-8" rx="6" ry="7" class="eye"/><ellipse cx="17" cy="-8" rx="6" ry="7" class="eye"/>' + ci(-15, -11, 2.2, 'p') + ci(19, -11, 2.2, 'p') +
    `<g style="--k: var(--hue-physical-ai)">${pa('M-7 24h14v9a7 7 0 0 1 -14 0z', 'a')}</g>` +
    '<ellipse cx="0" cy="7" rx="9" ry="6.500" class="eye"/><path class="ink" d="M0 13v7M0 20q-8 8 -14 2M0 20q8 8 14 2"/></g>',
  '<g style="--k: var(--hue-servers-systems)">' +
    pa('M-4 -36c-6 -8 -2 -14 4 -12c0 -6 10 -6 9 2l-3 12zM36 14l16 -10l-2 16l-12 8z', 'd') +
    '<circle cx="0" cy="4" r="40" class="a"/>' + pa('M-32 20a40 40 0 0 0 58 14c-6 -20 -40 -30 -58 -14z', 'c') +
    pa('M14 2c18 -4 26 8 24 22c-14 4 -28 -4 -24 -22z', 'd') +
    '<circle cx="-14" cy="-8" r="11" class="p"/><circle cx="-16" cy="-8" r="6.500" class="eye"/>' + ci(-18, -11, 2.2, 'p') +
    pa('M-34 -6l-18 10l17 7q5 -8 1 -17z', 'g') + '</g>',
];
/** Small pictograms of the four features, viewBox 0 0 24 24. */
export const featureIcons = [
  pa('M2 21L3 4.500Q3.200 2.500 5 3.500L10 9h4l5 -5.500Q20.800 2.500 21 4.500L22 21Z', 'b') + pa('M2.700 12L3 4.500Q3.200 2.500 5 3.500L10 9ZM21.300 12L21 4.500Q20.800 2.500 19 3.500L14 9Z', 'a'),
  pa('M3 3h7v3h-4v4h-3zM21 21h-7v-3h4v-4h3z', 'a') + pa('M7 7h10v10h-10z', 'b'),
  pa('M4 21c-1 -10 5 -17 17 -18c0 11 -5 16 -13 15z', 'a') + '<path d="M3.500 22L14 9.500" class="sp"/>',
  pa('M3 9h4l6 -5v16l-6 -5h-4z', 'a') + '<path d="M16 8.500q3 3.500 0 7M19 5.500q5 6.500 0 13" class="sa"/>',
];
