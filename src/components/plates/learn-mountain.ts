// Geometry of the learning mountain (art/learn-mountain.astro). Runs at build time only.
//
// One trail, two drawings: `wide` (three terraces, the trail runs back and forth across them) and `tall` (phones: the
// trail zigzags straight up, titles left and right of it). The article links exist once, as HTML; both drawings give
// each link a position in per cent and a container query picks one.
import { shortTitle } from '../learn/learn-data';
import { curriculumSceneData, type CurriculumSceneNode } from '../../lib/scene-data/curriculum';
import { LEVELS, TRACK_LABELS, type Level, type TrackId } from '../../lib/collections';
import { ci, pa, r } from './draw';

export type Article = CurriculumSceneNode;
type Pt = [number, number];
const f = (n: number) => String(Math.round(n * 10) / 10);
const pt = (p: Pt) => `${f(p[0])} ${f(p[1])}`;
/** Straight-sided shape on whole units (scenery needs no decimals). */
const poly = (ps: readonly Pt[], close = true) => `M${ps.map((p) => `${Math.round(p[0])} ${Math.round(p[1])}`).join('L')}${close ? 'z' : ''}`;

export const TRACK_HUE: Record<TrackId, string> = {
  foundations: 'foundation',
  models: 'cloud-models',
  hardware: 'silicon',
  'infra-business': 'systems',
  society: 'applications',
};
export const TRACKS = (Object.keys(TRACK_LABELS) as TrackId[]).map((id) => ({ id, label: TRACK_LABELS[id], hue: TRACK_HUE[id] }));

/** Repeatable pseudo-random numbers, so that rocks and trees look irregular but never move between builds. */
const random = (seed: number) => () => {
  seed = (seed * 1103515245 + 12345) % 2147483648;
  return seed / 2147483648;
};

// ── text ──
const SEG = new Intl.Segmenter('zh-Hant', { granularity: 'word' });
/** Short title cut into words, so that a label only wraps between words. */
export function words(title: string): string[] {
  const out: string[] = [];
  let glue = false;
  for (const { segment: s } of SEG.segment(shortTitle(title))) {
    const single = /^\p{Script=Han}$/u.test(s) && !/[與的是到從]/u.test(s);
    const stick = /^[？！）」、\s]/u.test(s) || /[（「]$/u.test(out.at(-1) ?? '');
    if (out.length && (stick || (single && glue))) out[out.length - 1] += s;
    else out.push(s);
    glue = single;
  }
  return out;
}
/** Width of a piece of a label in em (estimate): Han characters are square, Latin letters about 0.6, capitals 0.72. */
const ems = (s: string) => [...s].reduce((n, c) => n + (c === ' ' ? 0.28 : c.charCodeAt(0) > 0x2e7f ? 1 : /[A-Z]/.test(c) ? 0.72 : 0.6), 0);
/** Lines a label needs in a box of `max` em (greedy, like the browser), and the narrowest box that holds it in two. */
const lineCount = (ws: readonly string[], max: number) =>
  ws.reduce(({ n, w }, s) => (w && w + ems(s) > max ? { n: n + 1, w: ems(s) } : { n, w: w + ems(s) }), { n: 1, w: 0 }).n;
const twoLines = (ws: readonly string[]) => Math.min(...ws.map((_, i) => Math.max(ems(ws.slice(0, i + 1).join('')), ems(ws.slice(i + 1).join('')))));

// ── drawing pieces ──
/** Pines as two paths (sunny side, shaded side); every tree stands on its (x, y). */
const pines = (list: ReadonlyArray<[x: number, y: number, h: number]>, snow = false) => {
  let lit = '';
  let dark = '';
  let cap = '';
  let trunk = '';
  for (const [x, y, h] of list) {
    const w = h * 0.27;
    const t = y - h;
    trunk += `M${f(x)} ${f(y)}v-${f(h * 0.2)}`;
    const half = (s: number) =>
      `M${f(x)} ${f(t)}l${f(s * w * 0.62)} ${f(h * 0.36)}h${f(-s * w * 0.24)}l${f(s * w * 0.42)} ${f(h * 0.26)}h${f(-s * w * 0.28)}l${f(s * w * 0.48)} ${f(h * 0.24)}H${f(x)}z`;
    lit += half(-1);
    dark += half(1);
    if (snow) cap += `M${f(x)} ${f(t)}l${f(w * 0.36)} ${f(h * 0.21)}l${f(-w * 0.2)} ${f(-h * 0.03)}l${f(-w * 0.16)} ${f(h * 0.07)}l${f(-w * 0.18)} ${f(-h * 0.06)}l${f(-w * 0.18)} ${f(h * 0.02)}z`;
  }
  return pa(trunk, 'trunk') + pa(lit, 'leaf') + pa(dark, 'leaf2') + (cap && pa(cap, 'p'));
};

/** Folded rock face of a cliff from x0 to x1 (top y0, foot y1): slanted planes in three tones. */
const facets = (x0: number, x1: number, y0: number, y1: number, seed: number) => {
  const rnd = random(seed);
  const tone = ['', '', ''];
  let i = 0;
  let [xt, xb] = [x0, x0 - 14];
  while (xt < x1) {
    const nt = xt + 18 + rnd() * 44;
    const nb = Math.max(xb + 8, nt - 16 + rnd() * 30);
    const mid = y0 + (y1 - y0) * (0.35 + rnd() * 0.3);
    const [lit, shade] = i % 3 === 1 ? [0, 1] : i % 3 ? [1, 2] : [0, 2];
    // every plane is split once by a diagonal crease, so neighbouring faces catch the light differently
    tone[lit] += poly([[xt, y0], [nt, y0], [(nt + nb) / 2, mid], [xb, y1]]);
    tone[shade] += poly([[(nt + nb) / 2, mid], [nb, y1], [xb, y1]]);
    [xt, xb] = [nt, nb];
    i++;
  }
  return pa(tone[0]!, 'rock1') + pa(tone[2]!, 'rock3');
};

/** A ragged horizontal edge between two x values. */
const ragged = (x0: number, x1: number, y: number, amp: number, step: number, seed: number): Pt[] => {
  const rnd = random(seed);
  const n = Math.max(2, Math.round(Math.abs(x1 - x0) / step));
  return Array.from({ length: n + 1 }, (_, i): Pt => [x0 + ((x1 - x0) * i) / n + (i && i < n ? (rnd() - 0.5) * step * 0.6 : 0), y + (rnd() - 0.5) * 2 * amp]);
};

const boulder = (x: number, y: number, s: number) =>
  pa(`M${f(x - 10 * s)} ${f(y)}l${f(3 * s)} ${f(-9 * s)}l${f(8 * s)} ${f(-4 * s)}l${f(8 * s)} ${f(6 * s)}l${f(3 * s)} ${f(7 * s)}z`, 'rock1') +
  pa(`M${f(x + 1 * s)} ${f(y - 13 * s)}l${f(8 * s)} ${f(6 * s)}l${f(3 * s)} ${f(7 * s)}h${f(-9 * s)}z`, 'rock2');

/** Walker with a rucksack and a pole; (0, 0) is the ground under the feet, about 36 units tall. `up` raises both arms. */
export const hiker = (up = false) =>
  pa(up ? 'M-2.4 -13L-3.4 -1M2.2 -13L3.2 -1' : 'M-1 -13L-6 -6.500L-7.600 -1M1 -13L5 -7.500L5.400 -1', 'leg') +
  r(-11.5, -26.5, 8, 13, 'pack', 2.5) + r(-10.5, -29, 6, 3.4, 'g', 1.6) +
  pa('M-5 -22.500a3 3 0 0 1 3 -3h4a3 3 0 0 1 3 3v10h-10z', 'a') +
  r(-1.4, -27.4, 2.8, 3, 'k1') + ci(0, -30.6, 4.2, 'k1') +
  pa('M-7 -32.200h14c-.6 -1.200 -2 -1.600 -3 -1.600c-.4 -2.600 -2 -3.800 -4 -3.800s-3.600 1.200 -4 3.800c-1 0 -2.400 .4 -3 1.600z', 'd') +
  (up ? pa('M-3.500 -23l-5 -6l-1 -6M3.500 -23l5 -6l1 -6', 'sk1') : pa('M11.500 -22.500L14 0', 'pole') + pa('M3 -22.500l4.500 4.500l4.500 -2.500', 'sk1'));

const flag = (x: number, y: number, s: number) =>
  `<g transform="translate(${f(x)} ${f(y)}) scale(${s})">${pa('M0 0V-44', 'mast')}<path class="g wave" d="M1 -44c9 -4 14 4 25 0l-4 8.500l4 8.500c-11 4 -16 -4 -25 0z"/>${ci(0, -45, 2.2, 'g')}</g>`;

const cabin = (x: number, y: number, s: number) =>
  `<g transform="translate(${f(x)} ${f(y)}) scale(${s})" style="--k:var(--hue-energy-power)">` +
  r(10, -45, 6, 14, 'd') + `<g class="puff">${ci(14, -50, 3.6, 'fog')}${ci(19, -55, 5, 'fog')}</g>` +
  r(-20, -22, 40, 22, 'b') + pa('M-20 -15h40M-20 -8h40', 'plank') + pa('M-26 -20L0 -42L26 -20z', 'd') + pa('M-26 -20L0 -42L6 -37L-15 -20z', 'p') +
  r(-14, -16, 10, 9, 'g') + pa('M-9 -16v9', 'plank') + r(4, -15, 9, 15, 'd') + '</g>';

const tent = (x: number, y: number, s: number) =>
  `<g transform="translate(${f(x)} ${f(y)}) scale(${s})" style="--k:var(--hue-semi-equipment-materials)">${pa('M-20 0L-4 -26L22 0z', 'b')}${pa('M-20 0L-4 -26L6 0z', 'a')}${pa('M-10 0L-4 -18L0 0z', 'night')}${pa('M-4 -26v-5', 'mast')}</g>`;

/** Trail signpost: a pole and an arrow plank with a word on it. */
const sign = (x: number, y: number, h: number, text: string, size: number) => {
  const w = text.length * size + 14;
  const ph = size * 1.5;
  return (
    pa(`M${f(x)} ${f(y)}v${f(3 - h)}`, 'post') +
    pa(`M${f(x - w * 0.42)} ${f(y - h)}h${f(w)}l${f(ph * 0.42)} ${f(ph / 2)}l${f(-ph * 0.42)} ${f(ph / 2)}h${f(-w)}z`, 'plate') +
    `<text class="lmt__sign" x="${f(x + w * 0.08)}" y="${f(y - h + ph * 0.72)}" font-size="${size}">${text}</text>`
  );
};

const cloud = (x: number, y: number, s: number) => `<g class="puff">${pa(`M${f(x)} ${f(y)}a${f(11 * s)} ${f(11 * s)} 0 0 1 ${f(9 * s)} ${f(-18 * s)}a${f(17 * s)} ${f(17 * s)} 0 0 1 ${f(32 * s)} ${f(-5 * s)}a${f(13 * s)} ${f(13 * s)} 0 0 1 ${f(20 * s)} ${f(7 * s)}a${f(8.6 * s)} ${f(8.6 * s)} 0 0 1 ${f(2 * s)} ${f(16 * s)}z`, 'cloud')}</g>`;

/** A rock pyramid with a snow cap; (x, y) is the top, w half the width, h the height. */
const peak = (x: number, y: number, w: number, h: number) => {
  const q = (...ps: number[][]) => poly(ps.map(([u, v]): Pt => [x + w * u!, y + h * v!]));
  const right = [[0.43, 0.41], [0.62, 0.64], [0.8, 0.72], [1, 1]];
  const capRight = [[0.2, 0.22], [0.34, 0.3], [0.43, 0.41], [0.3, 0.38], [0.24, 0.5], [0.12, 0.36]];
  return (
    pa(q([0, 0.2], ...right, [-1, 1], [-0.74, 0.7], [-0.56, 0.62], [-0.42, 0.42]), 'rock2') +
    pa(q([0.08, 0.24], ...right, [0.2, 1], [0.3, 0.7], [0.06, 0.5], [0.12, 0.3]), 'rock3') +
    pa(q([-0.62, 1], [-0.44, 0.66], [-0.3, 0.8], [-0.2, 1]), 'rock1') +
    pa(q([0, 0], ...capRight, [0.02, 0.56], [-0.1, 0.38], [-0.22, 0.52], [-0.27, 0.38], [-0.42, 0.42], [-0.3, 0.26], [-0.16, 0.2]), 'snow') +
    pa(q([0, 0], ...capRight, [0.09, 0.2]), 'snow2')
  );
};

// ── trail ──
type Cubic = [Pt, Pt, Pt, Pt];
/** Level stretches between stops (the tangent at every stop is horizontal). */
const level = (a: Pt, b: Pt): Cubic => [a, [(a[0] + b[0]) / 2, a[1]], [(a[0] + b[0]) / 2, b[1]], b];
/** Hairpin: leaves a and enters b on the same side, `bulge` units further out. */
const hairpin = (a: Pt, b: Pt, bulge: number): Cubic => [a, [a[0] + bulge, a[1]], [b[0] + bulge, b[1]], b];
const path = (cs: readonly Cubic[]) => cs.map((c, i) => `${i ? '' : `M${pt(c[0])}`}C${pt(c[1])} ${pt(c[2])} ${pt(c[3])}`).join('');
/** One line drawn several times with different strokes (casing, surface, dashes). */
const strokes = (id: string, d: string, classes: string[]) => `<defs><path id="${id}" d="${d}"/></defs>${classes.map((c) => `<use href="#${id}" class="${c}"/>`).join('')}`;
/** One stretch of trail; it dims with its terrace. */
const road = (cs: readonly Cubic[], on: string, id: string, extra = '') =>
  `<g data-on="${on}">${strokes(id, path(cs), [`trail0${extra}`, `trail${extra}`])}</g>`;
const at = ([a, b, c, d]: Cubic, t: number): Pt => {
  const u = 1 - t;
  const k = (i: 0 | 1) => u * u * u * a[i] + 3 * u * u * t * b[i] + 3 * u * t * t * c[i] + t * t * t * d[i];
  return [k(0), k(1)];
};
/** The part of a curve that crosses a cliff (between two heights), drawn as steps cut into the rock. */
const steps = (c: Cubic, y0: number, y1: number) => {
  const ps = Array.from({ length: 33 }, (_, i) => at(c, i / 32)).filter((p) => p[1] > y0 && p[1] < y1);
  return ps.length > 1 ? pa(`M${ps.map(pt).join('L')}`, 'stairs') : '';
};

// ── the guided last step: the article at the top with the most reading before it ──
function route(articles: readonly Article[]) {
  const by = new Map(articles.map((a) => [a.slug, a]));
  const closure = (a: Article, seen = new Set<string>()): Set<string> => {
    for (const p of a.prereqs) {
      const q = by.get(p);
      if (q && !seen.has(p)) {
        seen.add(p);
        closure(q, seen);
      }
    }
    return seen;
  };
  let goal = articles.at(-1);
  let on = new Set<string>();
  for (const a of articles) {
    if (a.level !== 3) continue;
    const s = closure(a);
    if (s.size >= on.size) [goal, on] = [a, s];
  }
  if (goal) on.add(goal.slug);
  return { goal: goal?.slug, on, index: goal ? articles.indexOf(goal) : articles.length - 1 };
}

export interface Stop {
  a: Article;
  words: string[];
  /** the full title says more than the label */
  more: boolean;
  /** data-on steps */
  on: string;
  wide: Pt;
  /** wide drawing: width of the title in drawing units */
  box: number;
  tall: Pt;
  /** tall drawing: the title sits right of the marker */
  right: boolean;
}

export function buildLearnMountain(data: unknown) {
  const articles = Array.isArray(data) && data.length ? (data as Article[]) : curriculumSceneData();
  const way = route(articles);
  const byLevel = LEVELS.map((l) => ({ ...l, list: articles.filter((a) => a.level === l.level) }));
  const wide = wideDrawing(byLevel.map((l) => l.list), way);
  const tall = tallDrawing(byLevel.map((l) => l.list), way);
  const levels = byLevel.map((l) => ({
    level: l.level as Level,
    label: l.label,
    color: l.color,
    n: l.list.length,
    wide: wide.names[l.level - 1]!,
    tall: tall.names[l.level - 1]!,
    stops: l.list.map((a): Stop => {
      const p = tall.pos.get(a.slug)!;
      return { a, words: words(a.title), more: shortTitle(a.title) !== a.title.trim(), on: `${a.level}${way.on.has(a.slug) ? ' 4' : ''}`, wide: wide.pos.get(a.slug)!, box: wide.box.get(a.slug)!, tall: p, right: p[0] > tall.w / 2 };
    }),
  }));
  return { levels, wide, tall, total: articles.length, before: way.on.size - 1 };
}

/** Step 4: the trail from the start to the goal lights up (curve i ends at stop i). */
const lit = (curves: readonly Cubic[], way: ReturnType<typeof route>, id: string) =>
  `<g data-show="4">${strokes(id, path(curves.slice(0, way.index + 1)), ['trail0', 'trail lit', 'flow lit2'])}</g>`;

/** Desktop: 1200 units wide. T1 is one row, T2 and T3 are two rows each, walked in alternating directions. */
function wideDrawing(levels: readonly (readonly Article[])[], way: ReturnType<typeof route>) {
  const w = 1200;
  const h = 736;
  const R = 1088; // right end of every row
  const wave = [-4, -11, -2, -12, -3, -10, 0, -11, -3, -12, -1, -9];
  const pos = new Map<string, Pt>();
  const box = new Map<string, number>();
  const em = 15; // one em of a title in drawing units (1.25cqi of 1200)
  /** One row of stops; `dir` -1 walks from right to left. Counted from the right end, where all rows line up, stops above each other rise and fall together. */
  const row = (list: readonly Article[], x0: number, y: number, dir: 1 | -1 = 1): Pt[] => {
    const pitch = (R - x0) / Math.max(1, list.length - 1);
    return list.map((a, i) => {
      const col = dir > 0 ? i : list.length - 1 - i;
      const p: Pt = [x0 + pitch * col, y + wave[(list.length - 1 - col) % wave.length]!];
      pos.set(a.slug, p);
      // a title keeps to its own column; one that would run into the row below gets the width that fits it in two lines
      const own = Math.min(113, pitch - 5);
      const ws = words(a.title);
      box.set(a.slug, lineCount(ws, own / em) > 2 ? Math.max(own, Math.min(150, twoLines(ws) * em + 4)) : own);
      return p;
    });
  };
  const halves = (l: readonly Article[]) => [l.slice(0, Math.ceil(l.length / 2)), l.slice(Math.ceil(l.length / 2))] as const;
  const [a1, a2, a3] = [levels[0]!, halves(levels[1]!), halves(levels[2]!)];
  const t1 = row(a1, 216, 655);
  const t2 = [...row(a2[0], 276, 521, -1), ...row(a2[1], 276, 437)];
  const t3 = [...row(a3[0], 336, 305, -1), ...row(a3[1], 336, 217)];

  const walk = (ps: Pt[], turnAt = -1): Cubic[] => ps.slice(1).map((p, i) => (i + 1 === turnAt ? hairpin(ps[i]!, p, -78) : level(ps[i]!, p)));
  const up1 = hairpin(t1.at(-1)!, t2[0]!, 92);
  const up2 = hairpin(t2.at(-1)!, t3[0]!, 92);
  const top: Pt = [934, 70];
  const last = t3.at(-1)!;
  const climb: Cubic[] = [
    [last, [last[0] + 84, last[1]], [last[0] + 70, last[1] - 46], [last[0] - 14, last[1] - 47]],
    [[last[0] - 14, last[1] - 47], [1000, 164], [922, 172], [934, 146]],
    [[934, 146], [942, 128], [986, 136], [976, 116]],
    [[976, 116], [968, 100], [938, 104], [top[0] + 3, top[1] + 8]],
  ];
  const c1: Cubic[] = [[[130, 728], [130, 696], [160, 655], t1[0]!], ...walk(t1), up1];
  const c2: Cubic[] = [...walk(t2, a2[0].length), up2];
  const c3 = walk(t3, a3[0].length);

  const ground = pa(poly([[0, 592], [60, 598], [130, 604], [240, 600], [w, 600], [w, h], [0, h]]), 'soil') + pa(`M0 ${h}v-24c80 -10 150 6 260 2s220 -14 380 -4s240 12 340 4s160 -8 220 -4v26z`, 'soil2');
  const tier = (o: { edge: Pt[]; body: Pt[]; yb: number; cliff: number; seed: number; k: string }) => {
    const x0 = o.edge.at(-1)![0];
    const foot = ragged(x0 - 34, w + 6, o.yb + o.cliff, 5, 58, o.seed);
    return (
      `<g class="${o.k}">` +
      pa(poly([...o.body, ...foot]), 'rock2') +
      facets(x0 - 8, w, o.yb - 4, o.yb + o.cliff - 5, o.seed + 3) +
      pa(poly([...o.edge, ...ragged(x0, w + 6, o.yb, 3, 46, o.seed + 7), [w + 6, o.edge[0]![1]]]), 'soil')
    );
  };
  const T2 =
    tier({ edge: [[w + 6, 384], [260, 396], [196, 398], [160, 414], [146, 462], [144, 520], [122, 582]], body: [[w + 6, 384], [260, 396], [186, 396], [142, 412], [126, 464], [122, 520], [96, 588]], yb: 582, cliff: 36, seed: 11, k: 'mid' }) +
    pa('M146 492c90 -10 170 -4 300 -8s300 -6 420 -2s240 0 340 -4v92h-1080z', 'soil2') +
    '</g>';
  const T3 =
    tier({ edge: [[w + 6, 172], [1130, 176], [1040, 164], [940, 172], [820, 166], [700, 176], [560, 166], [430, 178], [330, 172], [270, 190], [240, 226], [234, 292], [206, 365]], body: [[w + 6, 172], [820, 166], [430, 176], [320, 168], [252, 184], [220, 224], [212, 290], [178, 372]], yb: 365, cliff: 38, seed: 29, k: 'high' }) +
    pa('M236 276c80 -12 190 -4 300 -8s320 -8 440 -2s150 2 230 -4v96h-995z', 'soil2') +
    '</g>';

  const far = `<g class="far">${pa('M0 402L84 322L146 362L262 214L340 282L452 158L540 226L640 176L760 200V730H0z', 'far1')}${pa('M0 566L64 482L120 522L226 408L300 470L420 380V730H0z', 'far2')}</g>`;
  const sky = `${ci(112, 152, 52, 'halo')}${ci(112, 152, 38, 'sun')}${cloud(150, 186, 1.05)}${cloud(500, 138, 1.1)}${cloud(1106, 66, 0.9)}`;
  const forest: Array<[number, number, number]> = [
    [206, 626, 42], [288, 624, 38], [310, 630, 52], [330, 635, 34], [452, 624, 44], [474, 631, 32], [640, 626, 50], [662, 633, 36], [826, 624, 36], [850, 632, 54], [872, 636, 34], [1024, 626, 44],
    [1158, 730, 58], [1184, 736, 44],
  ];
  const svg =
    far + sky +
    // opaque silhouette, so that the ranges behind never show through a dimmed terrace
    pa(`M0 592L96 588L122 520L126 464L142 412L186 396L212 290L220 224L252 184L560 172L700 150L742 116L820 160L${top[0]} ${top[1]}L1090 104L${w} 172V${h}H0z`, 'back') +
    `<g class="low ter" data-on="1">${ground}</g>` +
    `<g class="ter" data-on="2">${T2}</g>` +
    `<g class="ter" data-on="3 4"><g class="high">${peak(742, 116, 118, 70)}${peak(1090, 104, 134, 84)}${peak(top[0], top[1], 204, 116)}</g>${T3}${flag(top[0], top[1] + 2, 1.25)}</g>` +
    road(climb, '3', 'lmw4', ' thin') +
    road(c1, '1', 'lmw1') + road(c2, '2', 'lmw2') + road(c3, '3', 'lmw3') +
    steps(up1, 580, 618) + steps(up2, 362, 402) +
    `<g class="ter" data-on="1">${pines(forest)}${tent(58, 606, 1.15)}${sign(156, 656, 44, '登山口', 15)}</g>` +
    `<g class="ter" data-on="2">${cabin(177, 472, 0.95)}${pines([[160, 568, 40], [182, 574, 28]])}</g>` +
    `<g class="ter high" data-on="3">${pines([[246, 346, 36], [266, 352, 26]], true)}${boulder(266, 226, 0.9)}</g>` +
    lit([...c1, ...c2, ...c3], way, 'lmw5');
  const goal = way.goal ? pos.get(way.goal)! : top;
  const names: Pt[] = [[40, 630], [40, 452], [40, 262]];
  const walker: Pt[] = [[134, 706], [260, 648], [1160, 553], [908, 90], [goal[0] + 80, goal[1] + 2]];
  return { w, h, svg, pos, box, names, goal, hiker: { at: walker, scale: 1.4 } };
}

/** Phones: 360 units wide. Stops alternate left and right of the trail; every terrace runs across the full width. */
function tallDrawing(levels: readonly (readonly Article[])[], way: ReturnType<typeof route>) {
  const w = 360;
  const pitch = 23.5;
  const [xl, xr] = [146, 214];
  const pos = new Map<string, Pt>();
  const headTop = 48; // room for the terrace name above the last stop
  const foot = 30;
  const cliff = 30;
  // from the summit down: where each terrace starts and ends
  let y = 128;
  const bands = [3, 2, 1].map((lv) => {
    const list = levels[lv - 1]!;
    const top = y;
    const first = top + headTop + (list.length - 1) * pitch;
    const bottom = first + (lv === 1 ? 88 : foot);
    y = bottom + (lv === 1 ? 0 : cliff);
    return { lv, list, top, first, bottom };
  });
  const h = Math.round(y);
  const at3: Record<number, Pt[]> = {};
  for (const b of bands) {
    // the last stop of a terrace sits on the right, so that its name fits top left
    at3[b.lv] = b.list.map((a, i) => {
      const p: Pt = [(b.list.length - i) % 2 ? xr : xl, b.first - i * pitch];
      pos.set(a.slug, p);
      return p;
    });
  }
  const [B3, B2, B1] = [bands[0]!, bands[1]!, bands[2]!];
  const [p1, p2, p3] = [at3[1]!, at3[2]!, at3[3]!];
  // vertical tangents would make loops: swing wide around every stop instead
  const zig = (ps: Pt[]): Cubic[] =>
    ps.slice(1).map((p, i) => {
      const a = ps[i]!;
      const s = a[0] < p[0] ? 1 : -1;
      return [a, [a[0] - s * 13, a[1] - pitch * 0.62], [p[0] + s * 13, p[1] + pitch * 0.62], p];
    });
  const E = 420; // terraces reach past the edges on tablets
  const band = (b: (typeof bands)[number], k: string, seed: number, skyline: Pt[]) => {
    const edge = ragged(-E, w + E, b.bottom, 2.5, 34, seed);
    return (
      `<g class="${k}">` +
      (b.lv > 1 ? pa(poly([[-E, b.bottom - 6], [w + E, b.bottom - 6], ...ragged(w + E, -E, b.bottom + cliff, 4, 36, seed + 5)]), 'rock2') + facets(-90, w + 90, b.bottom - 4, b.bottom + cliff - 2, seed + 3) : '') +
      pa(poly([...skyline, ...(b.lv > 1 ? [...edge].reverse() : ([[w + E, h], [-E, h]] as Pt[]))]), 'soil') +
      '</g>'
    );
  };
  const top: Pt = [204, 50];
  const s3 = p3.at(-1)!;
  const climb: Cubic[] = [
    [s3, [s3[0] + 16, s3[1] - 18], [s3[0] + 26, s3[1] - 30], [206, s3[1] - 42]],
    [[206, s3[1] - 42], [184, s3[1] - 54], [222, 92], [top[0] + 3, top[1] + 8]],
  ];
  const s1 = p1[0]!;
  const up1 = zig([p1.at(-1)!, p2[0]!])[0]!;
  const up2 = zig([p2.at(-1)!, p3[0]!])[0]!;
  const c1: Cubic[] = [[[196, h + 4], [196, h - 26], [s1[0] - 16, s1[1] + 34], s1], ...zig(p1), up1];
  const c2: Cubic[] = [...zig(p2), up2];
  const c3 = zig(p3);
  const svg =
    ci(70, 62, 34, 'halo') + ci(70, 62, 21, 'sun') + cloud(286, 60, 0.7) +
    `<g class="far">${pa(`M-${E} 150L-120 70L-40 118L30 92L96 128L150 100V200H-${E}zM230 110L300 88L380 120L520 60L${w + E} 150V200H230z`, 'far1')}</g>` +
    pa(`M-${E} 152L-60 136L130 138L${top[0]} ${top[1]}L330 138L${w + E} 152V${h}H-${E}z`, 'back') +
    `<g class="ter" data-on="1">${band(B1, 'low', 5, [[-E, B1.top - 14], [w + E, B1.top - 14]])}</g>` +
    `<g class="ter" data-on="2">${band(B2, 'mid', 17, [[-E, B2.top - 14], [w + E, B2.top - 14]])}</g>` +
    `<g class="ter" data-on="3 4"><g class="high">${peak(top[0], top[1], 128, 92)}</g>${band(B3, 'high', 23, [[-E, 150], [-60, 134], [40, 128], [130, 136], [250, 130], [330, 136], [w + E, 150]])}${flag(top[0], top[1] + 2, 0.86)}</g>` +
    road(climb, '3', 'lmt4', ' thin') +
    road(c1, '1', 'lmt1') + road(c2, '2', 'lmt2') + road(c3, '3', 'lmt3') +
    steps(up1, B2.bottom - 2, B2.bottom + cliff + 2) + steps(up2, B3.bottom - 2, B3.bottom + cliff + 2) +
    `<g class="ter" data-on="1">${pines([[298, B1.top + 8, 30], [318, B1.top + 12, 42], [338, B1.top + 15, 30], [-36, B1.top + 14, 40], [396, B1.top + 14, 40]])}${tent(54, h - 22, 0.95)}${sign(262, h - 14, 34, '登山口', 13)}</g>` +
    `<g class="ter" data-on="2">${cabin(318, B2.top + 12, 0.74)}</g>` +
    lit([...c1, ...c2, ...c3], way, 'lmt5');
  const goal = way.goal ? pos.get(way.goal)! : top;
  const names: Pt[] = [[12, B1.top + 12], [12, B2.top + 6], [12, B3.top + 12]];
  // the last stop has free ground above it: its note goes there, clear of a title of two lines
  return { w, h, svg, pos, names, goal, goalLast: way.index === B3.list.length + B2.list.length + B1.list.length - 1, hiker: { at: [[196, h - 8], [180, p1[4]![1] - 6], [180, p2[6]![1] - 6], [186, 62], [180, goal[1] - pitch / 2 + 6]] as Pt[], scale: 0.95 } };
}
