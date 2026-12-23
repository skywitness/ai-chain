/**
 * Variant `transistor`: one transistor that morphs planar → FinFET → GAA nanosheet → CFET.
 *
 * Axes: the channel runs along x (source at −x, drain at +x), the gate runs along z, y is up.
 * Every part is an axis-aligned box in a small pool (channel slices / sheets, high-k sleeves,
 * gate pieces that tile the gate around the channel "holes", source/drain epi, oxide, contact
 * plugs), and each architecture is a list of target boxes for the pool, so a morph is a plain lerp:
 * the planar channel rises into a fin, the fin splits into nanosheets, the sheets double into an
 * n-over-p stack. The whole device is sliced at the gate centre (x = 0) like a solid model and the
 * drain half slides away to the right of the view, so both halves stay opaque and the cut face shows
 * how the gate wraps the channel: 1 side → 3 sides → 4 sides. Dashed guides join the cut faces.
 *
 * Particles are electrons (n) / holes (p) that leave the cut channel, cross the gap and enter the
 * drain half. Step 3 toggles the gate voltage (switch on / off); step 6 alternates the shared CFET
 * gate between high (top nFET conducts) and low (bottom pFET conducts). The overview tours the four
 * architectures from planar on. Reduced motion: no tour (GAA), gate held on, static flows.
 *
 * Framing comes from `fitView` for every stage shape; phones show fewer, shorter labels and a
 * one-row heading. A leader line is drawn only while the label layer has actually placed its label.
 */
import {
  Color,
  ExtrudeGeometry,
  Group,
  LineDashedMaterial,
  MeshStandardMaterial,
  Shape,
  Vector3,
} from 'three';
import type { BufferGeometry } from 'three';
import type { CardContent, Palette, SceneContext } from '../../core/types';
import { PathFlow } from '../../kit/PathFlow';
import { scaleCount } from '../../core/quality';
import {
  BoxSet,
  Hud,
  LabelSet,
  Leaders,
  Lines,
  STEP,
  ZERO,
  aimShadows,
  chamferBox,
  corners,
  fitView,
  hue,
  lerp,
  lerpBox,
  mix,
  pale,
  shapeOf,
  silicon,
  tint,
  type Aabb,
  type StageShape,
  type View,
} from './common';
import { cardFor } from './text';

/* ───────────────────────── geometry ───────────────────────── */

const GX = 0.3; // gate half-length (x)
const GZ = 0.92; // gate half-width (z)
const M = 0.045; // high-k thickness
const SDX = 0.55; // inner edge of source / drain
const SDX1 = 1.72; // outer edge
const BX = 1.9; // substrate half-length (x)
const BZ = 1.1; // substrate half-width (z)
const STI = 0.3;
const SUB_T = 0.38;
/** Bottom of the substrate = the studio floor. */
export const TRANSISTOR_FLOOR = -SUB_T;
// How far the drain half slides away once the device is sliced open: along +x and back (−z), i.e.
// to the right as seen from the default view, just far enough to clear the whole cut face.
const SLIDE_X = 1.24;
const SLIDE_Z = -1.42;
const VIEW_AZ = 52;
const CUT_EPS = 0.006; // the channel's cut face sits just proud of the high-k sleeve (no z-fighting)
const T = 0.14; // nanosheet thickness
const SW = 0.5; // nanosheet half-width
const FW = 0.14; // fin half-width
const EPI = 0.2; // chamfer of the epi facets (fraction of the box)
const PLUG_H = 0.24; // contact plugs

type Kind = 'planar' | 'finfet' | 'gaa' | 'cfet';
const KINDS: readonly Kind[] = ['planar', 'finfet', 'gaa', 'cfet'];
const NAME: Record<Kind, string> = { planar: '平面式', finfet: 'FinFET', gaa: 'GAA 奈米片', cfet: 'CFET' };
const TITLE: Record<Kind, string> = {
  planar: '平面式電晶體',
  finfet: 'FinFET（鰭式）',
  gaa: 'GAA 奈米片（環繞式閘極）',
  cfet: 'CFET（互補式堆疊）',
};
const WRAP: Record<Kind, string> = {
  planar: '閘極包覆通道 1 面：只有上方',
  finfet: '閘極包覆通道 3 面：左、右、上',
  gaa: '閘極包覆通道 4 面：全環繞',
  cfet: 'nFET 疊在 pFET 上，共用閘極',
};
/** One-row heading for phones, which have no room for two. */
const HEADING: Record<Kind, string> = {
  planar: '平面式：閘極包覆 1 面',
  finfet: 'FinFET：閘極包覆 3 面',
  gaa: 'GAA 奈米片：閘極包覆 4 面',
  cfet: 'CFET：nFET 疊在 pFET 上',
};
const STEP_KIND: Record<number, Kind> = {
  [STEP.planar]: 'planar',
  [STEP.finfet]: 'finfet',
  [STEP.gaa]: 'gaa',
  [STEP.cfet]: 'cfet',
};

interface Flow {
  y: number;
  z: number;
  type: 'n' | 'p';
}
interface Arch {
  ch: Aabb[]; // 0–3 sheets / fin slices, 4 = sub-fin
  hk: Aabb[]; // high-k sleeves (gate region only)
  gate: Aabb[]; // wallL, wallR, gap0 … gap4 (gap k = below sheet k; gap4 = above the top)
  sd: Aabb[]; // src-bottom, drn-bottom, src-top, drn-top
  sdType: ('n' | 'p')[];
  ox: Aabb[]; // STI slab (planar: front trench), middle dielectric src / back trench, middle dielectric drn
  plug: Aabb[]; // source ×2, drain ×2, gate
  flows: Flow[];
  top: number; // gate top (labels)
}

const sym = (b: Aabb): Aabb => [-b[3], b[1], b[2], -b[0], b[4], b[5]];
const flat = (x0: number, x1: number, y: number, z0: number, z1: number): Aabb => [x0, y, z0, x1, y, z1];
/** Contact plugs on the source / drain tops (two each) and one on the gate. */
const plugs = (sdTop: number, gateTop: number, z: number): Aabb[] => {
  const src = [-z, z].map((c): Aabb => [-1.24, sdTop - 0.02, c - 0.11, -1.02, sdTop + PLUG_H, c + 0.11]);
  return [...src, ...src.map(sym), [-0.12, gateTop - 0.02, 0.5, 0.12, gateTop + PLUG_H, 0.74]];
};

function sheetsArch(kind: 'gaa' | 'cfet'): Arch {
  const yc = kind === 'gaa' ? [0.56, 0.84, 1.12] : [0.52, 0.8, 1.32, 1.6];
  const ch: Aabb[] = [];
  const hk: Aabb[] = [];
  for (let i = 0; i < 4; i++) {
    const y = yc[i];
    if (y === undefined) {
      const yt = (yc[yc.length - 1] ?? 1) + T / 2;
      ch.push(flat(-1.45, 1.45, yt, -SW, SW));
      hk.push(flat(-GX, GX, yt + M, -SW - M, SW + M));
    } else {
      ch.push([-1.45, y - T / 2, -SW, 1.45, y + T / 2, SW]);
      hk.push([-GX, y - T / 2 - M, -SW - M, GX, y + T / 2 + M, SW + M]);
    }
  }
  ch.push([-SDX1, 0, -SW, SDX1, STI + 0.004, SW]); // (its top shows between gate and epi)
  hk.push(flat(-GX, GX, STI, -SW, SW));
  const top = (yc[yc.length - 1] ?? 1) + T / 2 + M + 0.2;
  const zi = SW + M;
  const gate: Aabb[] = [
    [-GX, STI, -GZ, GX, top, -zi],
    [-GX, STI, zi, GX, top, GZ],
  ];
  let prev = STI;
  for (let k = 0; k < 4; k++) {
    const y = yc[k];
    if (y === undefined) {
      gate.push(flat(-GX, GX, prev, -zi, zi));
      continue;
    }
    gate.push([-GX, prev, -zi, GX, y - T / 2 - M, zi]);
    prev = y + T / 2 + M;
  }
  gate.push([-GX, prev, -zi, GX, top, zi]);
  const flows: Flow[] = yc.map((y, i) => ({ y, z: 0, type: kind === 'cfet' && i < 2 ? 'p' : 'n' }));
  if (kind === 'gaa') {
    const sd: Aabb = [-SDX1, STI, -0.62, -SDX, 1.32, 0.62];
    return {
      ch,
      hk,
      gate,
      sd: [sd, sym(sd), flat(-SDX1, -SDX, 1.32, -0.62, 0.62), flat(SDX, SDX1, 1.32, -0.62, 0.62)],
      sdType: ['n', 'n', 'n', 'n'],
      ox: [
        [-BX, 0, -BZ, BX, STI, BZ],
        flat(-SDX1, -SDX, 1.32, -0.62, 0.62),
        flat(SDX, SDX1, 1.32, -0.62, 0.62),
      ],
      flows,
      top,
      plug: plugs(1.32, top, 0.24),
    };
  }
  const bot: Aabb = [-SDX1, STI, -0.62, -SDX, 0.98, 0.62];
  const topSd: Aabb = [-SDX1, 1.14, -0.62, -SDX, 1.84, 0.62];
  const mdi: Aabb = [-SDX1 + 0.05, 0.96, -0.44, -SDX - 0.05, 1.16, 0.44];
  return {
    ch,
    hk,
    gate,
    sd: [bot, sym(bot), topSd, sym(topSd)],
    sdType: ['p', 'p', 'n', 'n'],
    ox: [[-BX, 0, -BZ, BX, STI, BZ], mdi, sym(mdi)],
    plug: plugs(1.84, top, 0.24),
    flows,
    top,
  };
}

function finArch(): Arch {
  const ys = [STI, STI + 0.7 / 3, STI + 1.4 / 3, 1.0];
  const ch: Aabb[] = [];
  const hk: Aabb[] = [];
  for (let i = 0; i < 3; i++) {
    ch.push([-1.45, ys[i]!, -FW, 1.45, ys[i + 1]!, FW]);
    hk.push([-GX, ys[i]!, -FW - M, GX, ys[i + 1]! + (i === 2 ? M : 0), FW + M]);
  }
  ch.push(flat(-1.45, 1.45, 1.0, -FW, FW));
  hk.push(flat(-GX, GX, 1.0 + M, -FW - M, FW + M));
  ch.push([-SDX1, 0, -FW, SDX1, STI + 0.004, FW]);
  hk.push(flat(-GX, GX, STI, -FW, FW));
  const top = 1.0 + M + 0.26;
  const zi = FW + M;
  const gate: Aabb[] = [
    [-GX, STI, -GZ, GX, top, -zi],
    [-GX, STI, zi, GX, top, GZ],
    flat(-GX, GX, STI, -zi, zi),
    flat(-GX, GX, ys[1]!, -zi, zi),
    flat(-GX, GX, ys[2]!, -zi, zi),
    flat(-GX, GX, 1.0 + M, -zi, zi),
    [-GX, 1.0 + M, -zi, GX, top, zi],
  ];
  const sd: Aabb = [-SDX1, STI, -0.46, -SDX, 1.16, 0.46];
  return {
    ch,
    hk,
    gate,
    sd: [sd, sym(sd), flat(-SDX1, -SDX, 1.16, -0.46, 0.46), flat(SDX, SDX1, 1.16, -0.46, 0.46)],
    sdType: ['n', 'n', 'n', 'n'],
    ox: [
      [-BX, 0, -BZ, BX, STI, BZ],
      flat(-SDX1, -SDX, 1.16, -0.46, 0.46),
      flat(SDX, SDX1, 1.16, -0.46, 0.46),
    ],
    flows: [
      { y: 0.48, z: 0, type: 'n' },
      { y: 0.82, z: 0, type: 'n' },
    ],
    plug: plugs(1.16, top, 0.14),
    top,
  };
}

function planarArch(): Arch {
  const y0 = -0.11;
  const y1 = 0.014;
  const ys = [y0, y0 + (y1 - y0) / 3, y0 + (2 * (y1 - y0)) / 3, y1];
  const ch: Aabb[] = [];
  const hk: Aabb[] = [];
  const CZ = 0.62;
  for (let i = 0; i < 3; i++) {
    ch.push([-SDX, ys[i]!, -CZ, SDX, ys[i + 1]!, CZ]);
    hk.push(i === 2 ? [-GX, y1, -GZ, GX, y1 + M, GZ] : flat(-GX, GX, y1, -CZ, CZ));
  }
  ch.push(flat(-SDX, SDX, y1, -CZ, CZ));
  hk.push(flat(-GX, GX, y1 + M, -CZ, CZ));
  ch.push(flat(-SDX, SDX, y0, -FW, FW));
  hk.push(flat(-GX, GX, y1, -FW, FW));
  const g0 = y1 + M;
  const top = 0.5;
  const gate: Aabb[] = [
    [-GX, g0, -GZ, GX, top, -CZ],
    [-GX, g0, CZ, GX, top, GZ],
    flat(-GX, GX, g0, -CZ, CZ),
    flat(-GX, GX, g0, -CZ, CZ),
    flat(-GX, GX, g0, -CZ, CZ),
    flat(-GX, GX, g0, -CZ, CZ),
    [-GX, g0, -CZ, GX, top, CZ],
  ];
  // (the epi geometry's top facet is 1 − 2·EPI of the box width: widen the wells to match the channel)
  const WZ = CZ / (1 - 2 * EPI);
  const sd: Aabb = [-SDX1, -0.34, -WZ, -SDX, y1, WZ];
  return {
    ch,
    hk,
    gate,
    sd: [sd, sym(sd), flat(-SDX1, -SDX, y1, -CZ, CZ), flat(SDX, SDX1, y1, -CZ, CZ)],
    sdType: ['n', 'n', 'n', 'n'],
    ox: [
      [-BX - 0.004, -0.3, CZ + 0.02, BX + 0.004, 0.01, BZ + 0.004],
      [-BX - 0.004, -0.3, -BZ - 0.004, BX + 0.004, 0.01, -CZ - 0.02],
      flat(SDX, SDX1, y1, -CZ, CZ),
    ],
    plug: plugs(y1, top, 0.3),
    flows: [
      { y: -0.05, z: -0.3, type: 'n' },
      { y: -0.05, z: 0.3, type: 'n' },
    ],
    top,
  };
}

const ARCH: Record<Kind, Arch> = {
  planar: planarArch(),
  finfet: finArch(),
  gaa: sheetsArch('gaa'),
  cfet: sheetsArch('cfet'),
};
const SUB: Aabb = [-BX, -SUB_T, -BZ, BX, 0, BZ];

/** Unit block with chamfered long edges (an octagon in y–z extruded along x): grown epi facets. */
function epiGeometry(ctx: SceneContext): BufferGeometry {
  const s = new Shape();
  const c = EPI;
  const pts: [number, number][] = [
    [-0.5 + c, -0.5],
    [0.5 - c, -0.5],
    [0.5, -0.5 + c],
    [0.5, 0.5 - c],
    [0.5 - c, 0.5],
    [-0.5 + c, 0.5],
    [-0.5, 0.5 - c],
    [-0.5, -0.5 + c],
  ];
  pts.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y)));
  s.closePath();
  const g = ctx.track(new ExtrudeGeometry(s, { depth: 1, bevelEnabled: false }));
  g.translate(0, 0, -0.5);
  g.rotateY(Math.PI / 2); // extrusion axis z → x
  return g;
}

/* ───────────────────────── builder ───────────────────────── */

export function buildTransistor(ctx: SceneContext, root: Group): View {
  const { materials } = ctx;
  const world = new Group();
  world.name = 'transistor-variant';
  root.add(world);
  const labels = new LabelSet(ctx);
  let shape: StageShape = shapeOf(ctx.size);

  /** One material family of the device: instances 0…n−1 = source half, n…2n−1 = drain half. */
  interface Part {
    set: BoxSet;
    mat: MeshStandardMaterial;
    n: number;
  }
  const device = new Group();
  world.add(device);
  const part = (n: number, opts: { roughness: number; metalness: number }, geo?: BufferGeometry): Part => {
    const mat = ctx.track(new MeshStandardMaterial(opts));
    mat.emissiveIntensity = 0;
    const set = new BoxSet(ctx, mat, n * 2, geo);
    device.add(set.mesh);
    return { set, mat, n };
  };
  const sub = part(1, { roughness: 0.42, metalness: 0.2 });
  const ch = part(5, { roughness: 0.36, metalness: 0.05 });
  const hk = part(5, { roughness: 0.4, metalness: 0.05 });
  const gate = part(7, { roughness: 0.34, metalness: 0.18 });
  const sd = part(4, { roughness: 0.38, metalness: 0.08 }, epiGeometry(ctx));
  const ox = part(3, { roughness: 0.5, metalness: 0 });
  const plug = part(5, { roughness: 0.3, metalness: 0.45 }, chamferBox(ctx, 0.08));
  const parts = [sub, ch, hk, gate, sd, ox, plug];
  const colorPart = (h: Part, i: number, c: Color) => {
    h.set.color(i, c);
    h.set.color(h.n + i, c);
  };

  // Exploded-view guides: dashed lines from the corners of the gate's cut face to the same corners
  // on the drain half (technical-drawing convention: "this piece was cut from here").
  const guideMat = ctx.track(
    new LineDashedMaterial({ dashSize: 0.07, gapSize: 0.05, transparent: true, opacity: 0.8, toneMapped: false }),
  );
  materials.bind(guideMat, 'color', 'muted');
  const guides = new Lines(ctx, guideMat, 4);
  world.add(guides.object);
  // Leader lines from the cut face to the 通道 / high-k labels.
  const leaders = new Leaders(ctx, 4, 0.028);
  world.add(leaders.group);

  /* ───────── state ───────── */
  const cur: Arch = structuredClone(ARCH.gaa);
  let kind: Kind = 'gaa';
  let cut = 0;
  const half: Aabb = [...ZERO];
  const put = (h: Part, i: number, b: Aabb, eps = 0) => {
    // source half: x ≤ 0; drain half: x ≥ 0, shifted by the cut
    const dx = SLIDE_X * cut;
    const dz = SLIDE_Z * cut;
    half[1] = b[1];
    half[2] = b[2];
    half[4] = b[4];
    half[5] = b[5];
    if (b[0] < 0) {
      half[0] = b[0];
      half[3] = Math.min(0, b[3]) + (b[3] > 0 ? eps : 0);
      h.set.set(i, half);
    } else h.set.set(i, ZERO);
    if (b[3] > 0) {
      half[0] = Math.max(0, b[0]) + dx - (b[0] < 0 ? eps : 0);
      half[3] = b[3] + dx;
      half[2] = b[2] + dz;
      half[5] = b[5] + dz;
      h.set.set(h.n + i, half);
    } else h.set.set(h.n + i, ZERO);
  };
  const layoutGuides = () => {
    guides.object.visible = cut > 0.02;
    if (!guides.object.visible) return;
    let y0 = Infinity;
    for (const g of cur.gate) if (g[4] - g[1] > 1e-3) y0 = Math.min(y0, g[1]);
    const dx = SLIDE_X * cut;
    const dz = SLIDE_Z * cut;
    guides.set(
      (
        [
          [cur.top, -GZ],
          [cur.top, GZ],
          [y0, GZ],
        ] as const
      ).flatMap(([y, z]) => [
        [0.004, y, z] as [number, number, number],
        [dx - 0.004, y, z + dz] as [number, number, number],
      ]),
    );
    guides.object.computeLineDistances();
  };
  const layoutDevice = () => {
    put(sub, 0, SUB);
    cur.ch.forEach((b, i) => put(ch, i, b, CUT_EPS));
    cur.hk.forEach((b, i) => put(hk, i, b));
    cur.gate.forEach((b, i) => put(gate, i, b));
    cur.sd.forEach((b, i) => put(sd, i, b));
    cur.ox.forEach((b, i) => put(ox, i, b, CUT_EPS / 2));
    cur.plug.forEach((b, i) => put(plug, i, b));
    for (const h of parts) h.set.flush();
    layoutGuides();
    placeLabels();
  };

  /* ───────── carriers (one PathFlow per architecture and carrier type) ───────── */
  interface FlowSet {
    kind: Kind;
    type: 'n' | 'p';
    flow: PathFlow;
    level: number;
  }
  const flows: FlowSet[] = [];
  const FMAX = 14; // carriers per channel path (discrete dots, not a beam)
  const flowCount = (k: Kind, type: 'n' | 'p') => ARCH[k].flows.filter((f) => f.type === type).length;
  for (const k of KINDS)
    for (const type of ['n', 'p'] as const) {
      const fl = ARCH[k].flows.filter((f) => f.type === type);
      if (!fl.length) continue;
      // from just inside the source half, across the gap, into the drain half (depth-tested, so the
      // dots come out of one cut channel and disappear into the other)
      const flow = ctx.track(
        new PathFlow({
          paths: fl.map((f) => ({
            points: [
              [-0.1, f.y, f.z],
              [0.02, f.y, f.z],
              [SLIDE_X, f.y, f.z + SLIDE_Z],
              [SLIDE_X + 0.1, f.y, f.z + SLIDE_Z],
            ],
          })),
          count: scaleCount(FMAX * fl.length, ctx.tier, 12),
          size: 0.09,
          sizeVariance: 0.15,
          speed: 0.6,
          speedVariance: 0.06,
          smooth: false,
          fadeEnds: 0.03,
          theme: ctx.theme,
          seed: 9,
        }),
      );
      flow.object.renderOrder = 6;
      flow.setReduced(!ctx.animate);
      flow.object.visible = false;
      world.add(flow.object);
      flows.push({ kind: k, type, flow, level: 0 });
    }
  /** Conducting channels light up; a channel that is switched off falls back to dull silicon. */
  let lastN = 0;
  let lastP = 0;
  const cCh = new Color();
  const tintChannels = (n: number, p: number) => {
    lastN = n;
    lastP = p;
    const base = silicon(ctx.palette);
    const on = hue.channel(ctx.palette);
    for (let i = 0; i < 4; i++) {
      const level = kind === 'cfet' && i < 2 ? p : n;
      colorPart(ch, i, mix(base, on, 0.35 + 0.65 * level, cCh));
    }
    colorPart(ch, 4, base);
  };
  const setFlowLevels = (n: number, p: number) => {
    for (const f of flows) {
      f.level = f.kind === kind && cut > 0.98 ? (f.type === 'n' ? n : p) : 0;
      f.flow.object.visible = f.level > 0.02;
      f.flow.setOpacity(f.level);
    }
    tintChannels(n, p);
  };

  /* ───────── labels ───────── */
  const hud = new Hud(ctx);
  const at0: [number, number, number] = [0, 0, 0];
  const L = {
    title: hud.add({ text: '', align: 'right', kind: 'strong', priority: 40 }, 0, 0, 4, 28),
    wrap: hud.add({ text: '', align: 'right', kind: 'muted', priority: 38 }, 0, 0, 4, 58),
    gate: labels.add({ text: '閘極（gate）', position: at0, align: 'above', priority: 30, hotspot: 'gate' }),
    src: labels.add({ text: '源極（S）', position: at0, align: 'above', priority: 28, hotspot: 'source-drain' }),
    drn: labels.add({ text: '汲極（D）', position: at0, align: 'above', priority: 28, hotspot: 'source-drain' }),
    ch: labels.add({ text: '通道', position: at0, align: 'right', offset: [-4, 0], priority: 29, hotspot: 'channel' }),
    hk: labels.add({
      text: '閘極介電層（high-k）',
      position: at0,
      align: 'right',
      offset: [-4, 0],
      kind: 'tag',
      priority: 18,
      hotspot: 'gate-dielectric',
    }),
    sti: labels.add({ text: '隔離氧化層（STI）', position: at0, align: 'right', kind: 'tag', priority: 8 }),
    subs: labels.add({ text: '矽基板', position: at0, align: 'left', kind: 'tag', priority: 7 }),
    state: hud.add({ text: '', align: 'right', kind: 'default', priority: 36 }, 0, 1, 4, -26),
    nfet: labels.add({ text: 'nFET', position: at0, align: 'right', priority: 24, hotspot: 'source-drain' }),
    pfet: labels.add({ text: 'pFET', position: at0, align: 'right', priority: 24, hotspot: 'source-drain' }),
  };
  // The evolution as a row of names along the bottom of the overview (screen-anchored).
  const timeline = KINDS.map((k, i) =>
    hud.add({ text: `${i + 1} ${NAME[k]}`, align: 'center', kind: 'muted', priority: 20 - i }, 0.5, 1, 0, -26),
  );
  const layoutTimeline = () => {
    const w = ctx.size.width;
    hud.move(L.title, 0, 0, 4, shape === 'compact' ? 22 : 28);
    const span = Math.min(w - 24, 600);
    timeline.forEach((h, i) => {
      h.set({ text: `${i + 1} ${w < 520 && KINDS[i] === 'gaa' ? 'GAA' : NAME[KINDS[i]!]}` });
      hud.move(h, 0.5, 1, (i - 1.5) * (span / 4), -26);
    });
  };
  layoutTimeline();
  labels.show(0);
  let gateOn = 1;
  let cfetHigh = true;
  const placeLabels = () => {
    const dx = SLIDE_X * cut;
    const dz = SLIDE_Z * cut;
    const small = ctx.size.width < 600;
    const xm = (SDX + SDX1) / 2;
    const top = cur.top;
    const plugTop = Math.max(cur.plug[0]![4], cur.plug[1]![4]);
    L.src.set({ position: [-xm, plugTop, -0.1], offset: small ? [0, 0] : [16, 0], text: small ? '源極' : '源極（S）' });
    L.drn.set({ position: [xm + dx, plugTop, dz - 0.2], offset: small ? [12, 0] : [0, 0], text: small ? '汲極' : '汲極（D）' });
    L.gate.set({ position: [GX * 0.4 + dx, cur.plug[4]![4], 0.62 + dz], text: small ? '閘極' : '閘極（gate）' });
    // Leader lines on the cut face (x = 0). Wide: from the top channel and the lowest high-k sleeve up
    // to the free space between the halves. Phones: from the lowest nFET channel down to the floor.
    const X = 0.012;
    const c = cur.ch[kind === 'cfet' ? (small ? 2 : 3) : small && kind === 'gaa' ? 0 : 2]!;
    const h = cur.hk[kind === 'planar' ? 2 : kind === 'finfet' ? 1 : 0]!;
    const chAt: [number, number, number] = [X, (c[1] + c[4]) / 2, c[2] + (c[5] - c[2]) * (small ? 0.6 : 0.12)];
    const chEnd: [number, number, number] = small ? [X, -SUB_T - 0.32, 0.42] : [X, top + 0.93, -1.2];
    const hkAt: [number, number, number] = [X, (h[1] + h[4]) / 2, h[2] + M / 2];
    const hkEnd: [number, number, number] = [X, top + 0.53, -1.2];
    const open = cut > 0.5;
    leaders.group.visible = open;
    L.ch.set({ position: chEnd, align: small ? 'below' : 'right', offset: small ? [0, -6] : [-4, 0], visible: open });
    L.hk.set({ position: hkEnd, visible: open && !small });
    leaders.set([
      { label: L.ch, from: chAt, to: chEnd },
      { label: L.hk, from: hkAt, to: hkEnd },
    ]);
    L.sti.set({ position: [BX + dx, STI * 0.5, -BZ * 0.8 + dz], visible: kind !== 'planar' && !small });
    L.subs.set({ position: [-BX, -SUB_T * 0.55, BZ], visible: !small });
    const t = cur.sd[2]!;
    const b = cur.sd[0]!;
    const cf = kind === 'cfet';
    L.nfet.set({ position: [SDX1 + dx, (t[1] + t[4]) / 2, t[2] * 0.6 + dz], visible: cf });
    L.pfet.set({ position: [SDX1 + dx, (b[1] + b[4]) / 2, b[2] * 0.6 + dz], visible: cf });
  };
  const applyText = () => {
    const small = ctx.size.width < 600;
    L.title.set({ text: small ? HEADING[kind] : TITLE[kind] });
    L.wrap.set({ text: WRAP[kind], visible: !small });
    const tour = !STEP_KIND[ctx.step];
    timeline.forEach((h, i) => h.set({ kind: KINDS[i] === kind ? 'strong' : 'muted', visible: tour }));
  };

  /* ───────── colours ───────── */
  const applyPalette = (p: Palette) => {
    colorPart(sub, 0, silicon(p));
    for (let i = 0; i < 5; i++) colorPart(hk, i, hue.highk(p));
    for (let i = 0; i < 7; i++) colorPart(gate, i, hue.gate(p));
    for (let i = 0; i < 3; i++) colorPart(ox, i, pale(p));
    for (let i = 0; i < 5; i++) colorPart(plug, i, hue.gold(p));
    cur.sdType.forEach((t, i) => colorPart(sd, i, t === 'n' ? hue.n(p) : hue.p(p)));
    for (const f of flows) {
      const c =
        p.theme === 'dark'
          ? f.type === 'n'
            ? p.flow
            : tint(hue.p(p), 0.4)
          : mix(f.type === 'n' ? hue.n(p) : hue.p(p), p.fg, 0.25);
      f.flow.recolor(() => c);
      f.flow.setTheme(p.theme);
      f.flow.setSize(p.theme === 'dark' ? 0.12 : 0.095);
    }
    tintChannels(lastN, lastP);
    L.nfet.set({ swatch: p.css['seg-servers-systems'] ?? '' });
    L.pfet.set({ swatch: p.css['seg-memory-storage'] ?? '' });
    applyGate();
  };
  const applyGate = () => {
    const glow = kind === 'planar' ? gateOn : kind === 'cfet' ? (cfetHigh ? 1 : 0.2) : 0.5;
    gate.mat.emissive.copy(hue.gate(ctx.palette));
    gate.mat.emissiveIntensity = (ctx.theme === 'dark' ? 0.2 : 0.12) * glow + hot.gate;
  };

  /* ───────── morph ───────── */
  let morphTw: { cancel(): void } | null = null;
  const morphTo = (k: Kind, instant = false) => {
    morphTw?.cancel();
    const from: Arch = structuredClone(cur);
    const to = ARCH[k];
    const prevKind = kind;
    kind = k;
    cur.sdType = to.sdType.slice();
    applyPalette(ctx.palette);
    applyText();
    setFlowLevels(0, 0);
    const step = (e: number) => {
      for (const key of ['ch', 'hk', 'gate', 'sd', 'ox', 'plug'] as const)
        from[key].forEach((b, i) => lerpBox(b, to[key][i]!, e, cur[key][i]!));
      cur.top = lerp(from.top, to.top, e);
      layoutDevice();
    };
    if (instant || prevKind === k) {
      step(1);
      refreshState();
      return;
    }
    morphTw = ctx.tween.run(step, { duration: 1100, onComplete: refreshState });
  };
  /** Flows / gate state for the current step and time. */
  const refreshState = () => {
    if (kind === 'planar') setFlowLevels(gateOn, 0);
    else if (kind === 'cfet') setFlowLevels(cfetHigh ? 1 : 0, cfetHigh ? 0 : 1);
    else setFlowLevels(1, 0);
    applyGate();
    if (kind === 'planar' && ctx.step === STEP.planar)
      L.state.set({ text: gateOn > 0.5 ? '閘極通電 → 導通（1）' : '閘極斷電 → 截止（0）', visible: true });
    else if (kind === 'cfet' && ctx.step === STEP.cfet)
      L.state.set({
        text: cfetHigh ? '閘極高電位 → 上層 nFET 導通' : '閘極低電位 → 下層 pFET 導通',
        visible: true,
      });
    else L.state.set({ visible: false });
  };

  /* ───────── hotspots ───────── */
  const hot = { gate: 0 };
  const glowOn = (h: Part, on: boolean) => {
    h.mat.emissive.copy(ctx.palette.highlight);
    ctx.tween.to(
      h.mat,
      { emissiveIntensity: on ? (ctx.theme === 'dark' ? 0.35 : 0.2) : 0 },
      { duration: 200, fade: true },
    );
  };
  const partCard = (id: string): CardContent => {
    const c = cardFor(id);
    const k = cardFor(kind);
    return {
      ...c,
      subtitle: `目前：${NAME[kind]}・${WRAP[kind]}`,
      ...(k.href ? { href: k.href, linkLabel: `名詞解釋：${NAME[kind]} →` } : {}),
    };
  };
  ctx.hotspots.register('gate', {
    object: gate.set.mesh,
    anchor: new Vector3(0, 1.2, 0),
    card: () => partCard('gate'),
    onHighlight: (on) =>
      ctx.tween.run(
        (e) => {
          hot.gate = (on ? e : 1 - e) * (ctx.theme === 'dark' ? 0.4 : 0.3);
          applyGate();
        },
        { duration: 200, fade: true },
      ),
  });
  ctx.hotspots.register('channel', {
    object: ch.set.mesh,
    anchor: new Vector3(0, 0.6, 0.5),
    card: () => partCard('channel'),
    onHighlight: (on) => glowOn(ch, on),
  });
  ctx.hotspots.register('source-drain', {
    object: sd.set.mesh,
    anchor: new Vector3(-1.15, 0.8, 0.6),
    card: () => partCard('source-drain'),
    onHighlight: (on) => glowOn(sd, on),
  });
  ctx.hotspots.register('gate-dielectric', {
    object: hk.set.mesh,
    anchor: new Vector3(0, 0.7, 0.55),
    card: () => partCard('gate-dielectric'),
    onHighlight: (on) => glowOn(hk, on),
  });

  /* ───────── framing ───────── */
  const poseFor = (k: Kind) => {
    const a = ARCH[k];
    const pts = [
      ...corners([-BX, -SUB_T, -BZ, 0, 0, BZ]),
      ...corners([SLIDE_X, -SUB_T, -BZ + SLIDE_Z, BX + SLIDE_X, 0, BZ + SLIDE_Z]),
      ...corners([-SDX1, 0, -0.5, 0, a.top + PLUG_H, 0.6]),
      ...corners([SLIDE_X, 0, -0.5 + SLIDE_Z, SDX1 + SLIDE_X, a.top + PLUG_H, 0.6 + SLIDE_Z]),
      ...(ctx.size.width < 600 ? [] : [new Vector3(0, a.top + 0.93, -1.2)]),
    ];
    const small = ctx.size.width < 600;
    // (bottom left: the state chip; the overview has the row of four architectures along the bottom)
    const tour = !STEP_KIND[ctx.step];
    const side = k === 'cfet' ? 56 : 12; // room for the nFET / pFET names beside the drain
    if (shape === 'wide') return fitView(ctx, pts, VIEW_AZ, 24, [70, 60, k === 'planar' ? 60 : 28, tour ? 50 : 36]);
    if (shape === 'compact') return fitView(ctx, pts, VIEW_AZ, 26, [12, side, small && !tour ? 68 : 46, tour ? 46 : small && k === 'cfet' ? 42 : 16]);
    return fitView(ctx, pts, VIEW_AZ, 36, [14, side + 4, 76, 60]);
  };

  /* ───────── steps & ambient ───────── */
  let cycleT = 0;
  let phaseT = 0;
  const CYCLE = 4.2;
  // The animated overview frames each architecture as it appears (the camera eases along with the
  // morph) until the reader takes the camera.
  let follow = true;
  const stopFollow = () => {
    follow = false;
  };
  ctx.controls?.addEventListener('start', stopFollow);
  let cutTw: { cancel(): void } | null = null;
  const go = (i: number) => {
    const k = STEP_KIND[i];
    if (!cutTw) {
      // Slice the device open once (a cut under reduced motion).
      cut = 0;
      cutTw = ctx.tween.run(
        (e) => {
          cut = e;
          layoutDevice();
        },
        { duration: 900, delay: 350, onComplete: () => refreshState() },
      );
    }
    follow = true;
    cycleT = 0;
    phaseT = 0;
    gateOn = 1;
    cfetHigh = true;
    if (k) morphTo(k);
    else if (!ctx.animate) morphTo('gaa');
    else morphTo(kind);
    refreshState();
    // The overview tours all four, framed for whichever is showing; a static overview (reduced
    // motion) shows GAA and is framed for it.
    // (the key light comes from the drain side here, so the cut face, the point of the picture, is lit)
    aimShadows(ctx, [SLIDE_X / 2, 0.4, SLIDE_Z / 2], 3.9, [0.72, 1.3, 0.12]);
    ctx.setPose(poseFor(k ?? kind));
  };

  // The animated overview tours the architectures in historical order, starting from planar; a
  // static one (reduced motion) shows today's GAA. (Built open, so the studio lights cover both halves.)
  cut = 1;
  morphTo('cfet', true);
  morphTo(ctx.animate && !STEP_KIND[ctx.step] ? 'planar' : 'gaa', true);

  return {
    setStep(i) {
      go(STEP_KIND[i] ? i : STEP.overview);
    },
    update(dt, t) {
      hud.update();
      leaders.sync();
      for (const f of flows) if (f.level > 0) f.flow.update(t);
      if (!ctx.animate) return;
      const step = ctx.step;
      if (step === STEP.overview || !STEP_KIND[step]) {
        cycleT += dt;
        if (cycleT > CYCLE) {
          cycleT = 0;
          const next = KINDS[(KINDS.indexOf(kind) + 1) % KINDS.length]!;
          morphTo(next);
          if (follow) ctx.setPose(poseFor(next), { duration: 1100 });
        }
      } else if (kind === 'planar' && step === STEP.planar) {
        phaseT = (phaseT + dt) % 4.4;
        const target = phaseT < 2.6 ? 1 : 0;
        gateOn += (target - gateOn) * Math.min(1, dt * 6);
        refreshState();
      } else if (kind === 'cfet' && step === STEP.cfet) {
        phaseT = (phaseT + dt) % 5.2;
        const high = phaseT < 2.6;
        if (high !== cfetHigh) {
          cfetHigh = high;
          refreshState();
        }
      }
    },
    onPalette: applyPalette,
    onResize(size) {
      const next = shapeOf(size);
      const changed = next !== shape;
      shape = next;
      layoutTimeline();
      applyText();
      placeLabels();
      if (changed) ctx.setPose(poseFor(STEP_KIND[ctx.step] ?? kind));
    },
    onMotion(animate) {
      for (const f of flows) f.flow.setReduced(!animate);
      if (!animate) {
        gateOn = 1;
        cfetHigh = true;
        refreshState();
      }
    },
    onQuality(scale) {
      for (const f of flows)
        f.flow.setCount(Math.max(12, Math.round(FMAX * flowCount(f.kind, f.type) * scale)));
    },
    dispose() {
      ctx.controls?.removeEventListener('start', stopFollow);
      morphTw?.cancel();
      cutTw?.cancel();
      labels.dispose();
      hud.dispose();
      world.removeFromParent();
    },
  };
}
