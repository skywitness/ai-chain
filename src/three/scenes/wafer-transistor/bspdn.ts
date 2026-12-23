/**
 * Variant `bspdn`: front-side vs backside power delivery, side by side (示意 cross-sections).
 *
 *  Left  「傳統：正面供電」: thick silicon, a row of transistors, six front metal layers in which
 *        power (gold) and signal (blue) wires share the routing tracks; power enters through the
 *        top bumps and falls through via stacks to the M0 power rails (long path → IR drop, drawn
 *        as particles that dim on the way down).
 *  Right 「背面供電（BSPDN）」: the same front stack carries signals only; the wafer is bonded
 *        face-down to a carrier wafer, the original silicon is thinned, and a coarse backside
 *        power network with its own bumps feeds the transistors through backside contacts
 *        (nano-TSV / direct contacts). Power particles take the short route from below.
 *
 * On entry the right block starts identical to the left one and its power wires slide through the
 * transistor layer to the back (a cut under reduced motion). Same `BoxSet` approach as the
 * transistor variant: every wire is an Aabb with an A (front) and a B (back) pose. Wide stages
 * place the blocks side by side; portrait stages stack them (each block follows an offset, and the
 * labels and flows hang off one anchor group per block).
 */
import {
  type Color,
  CylinderGeometry,
  Group,
  InstancedMesh,
  Matrix4,
  MeshStandardMaterial,
  Object3D,
  Quaternion,
  SphereGeometry,
  Vector3,
} from 'three';
import type { LabelHandle, LabelSpec, Palette, SceneContext } from '../../core/types';
import { PathFlow, type FlowPath } from '../../kit/PathFlow';
import { scaleCount } from '../../core/quality';
import {
  BoxSet,
  Hud,
  LabelSet,
  Lines,
  STEP,
  aimShadows,
  corners,
  ease,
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

const XOFF = 1.68; // landscape: block centres at x = ±XOFF
const PORTRAIT_Y = 4.6; // portrait: the front-side block stands this much above the BSPDN block
const HW = 1.4; // block half-width (x)
const HD = 0.7; // block half-depth (z)
const TR_TOP = 0.17;
const FY = [0.26, 0.5, 0.74, 1.0, 1.3, 1.66];
const FT = [0.07, 0.08, 0.09, 0.11, 0.17, 0.22];
const FDIR: ('x' | 'z')[] = ['x', 'z', 'x', 'z', 'x', 'z'];
const FRONT_TOP = (FY[5] ?? 0) + (FT[5] ?? 0);
const SIG_W = [0.1, 0.1, 0.12, 0.15, 0.2, 0.24];
const POW_W = [0.12, 0.14, 0.15, 0.19, 0.24, 0.34];
const PZ = 0.56; // power track z (x-layers)
const PXS = [-0.9, 0.9]; // power columns x (z-layers)
const THIN = -0.14; // thinned silicon bottom
const BM: { y0: number; y1: number; dir: 'x' | 'z'; at: number[]; w: number }[] = [
  { y0: -0.34, y1: -0.22, dir: 'x', at: [-PZ, PZ], w: 0.2 },
  { y0: -0.64, y1: -0.46, dir: 'z', at: [-0.9, 0, 0.9], w: 0.32 },
  { y0: -1.02, y1: -0.78, dir: 'x', at: [-0.42, 0.42], w: 0.44 },
];
const BUMP_R = 0.17;
const BUMP_H = 0.24;
/** Both blocks stand on the floor: the left one on its silicon, the right one on its bumps. */
const FLOOR_Y = (BM[2]?.y0 ?? 0) - 0.03 - BUMP_H;
export const BSPDN_FLOOR = FLOOR_Y;
const CARRIER_T = 0.36;
const TSV_X = [-1.05, -0.35, 0.35, 1.05];
const TR_X = Array.from({ length: 8 }, (_, i) => -1.225 + i * 0.35);
const FIN_Z = [-0.44, -0.15, 0.15, 0.44];
const BUMP_X = [-0.9, 0, 0.9];
const BUMP_Z = [-0.38, 0.38];
const BACK_BUMP_Z = [-0.5, 0.5];

type Kind = 'sig' | 'pow' | 'via' | 'tsv';
interface Part {
  kind: Kind;
  a: Aabb | null; // front-side (conventional) pose
  b: Aabb | null; // backside pose
}

const xWire = (y0: number, t: number, z: number, w: number, x0 = -HW + 0.03, x1 = HW - 0.03): Aabb => [
  x0,
  y0,
  z - w / 2,
  x1,
  y0 + t,
  z + w / 2,
];
const zWire = (y0: number, t: number, x: number, w: number): Aabb => [
  x - w / 2,
  y0,
  -HD + 0.03,
  x + w / 2,
  y0 + t,
  HD - 0.03,
];
const pillar = (x: number, z: number, y0: number, y1: number, w = 0.07): Aabb => [
  x - w / 2,
  y0,
  z - w / 2,
  x + w / 2,
  y1,
  z + w / 2,
];
const collapse = (b: Aabb, y: number): Aabb => {
  const cx = (b[0] + b[3]) / 2;
  const cz = (b[2] + b[5]) / 2;
  return [cx, y, cz, cx, y, cz];
};

/** Wires of one block. Power parts carry both poses; signal parts stay on the front. */
function blockParts(): Part[] {
  const parts: Part[] = [];
  const front: Aabb[][] = [];
  const sigTracks = [
    [-0.28, 0, 0.28],
    [-1.15, -0.6, -0.3, 0.3, 0.6, 1.15],
    [-0.28, 0, 0.28],
    [-0.45, 0.45, 1.15],
    [0],
    [-0.45, 0.45],
  ];
  FY.forEach((y, l) => {
    const t = FT[l]!;
    const dir = FDIR[l]!;
    for (const c of sigTracks[l]!)
      parts.push({
        kind: 'sig',
        a: dir === 'x' ? xWire(y, t, c, SIG_W[l]!) : zWire(y, t, c, SIG_W[l]!),
        b: null,
      });
    const pc = dir === 'x' ? [-PZ, PZ] : l === 5 ? [-0.9, 0, 0.9] : PXS;
    front.push(pc.map((c) => (dir === 'x' ? xWire(y, t, c, POW_W[l]!) : zWire(y, t, c, POW_W[l]!))));
  });
  // signal vias: every signal layer hangs together with the one below it
  const sigVias: [number, number, number][] = [
    [0, -0.6, -0.28],
    [0, 0.3, 0],
    [0, 1.15, 0.28],
    [1, -0.6, 0],
    [1, 0.6, 0.28],
    [1, 1.15, -0.28],
    [2, -0.45, 0.28],
    [2, 0.45, 0],
    [2, 1.15, -0.28],
    [3, -0.45, 0],
    [3, 0.45, 0],
    [4, -0.45, 0],
    [4, 0.45, 0],
  ];
  for (const [l, x, z] of sigVias)
    parts.push({ kind: 'sig', a: pillar(x, z, FY[l]! + FT[l]! - 0.005, FY[l + 1]! + 0.005, 0.09), b: null });
  for (const p of parts) p.b = p.a;
  // power via stacks at (±0.9, ±PZ), plus M0 → transistor contacts
  const vias: Aabb[] = [];
  for (const x of PXS)
    for (const z of [-PZ, PZ])
      for (let l = 0; l < FY.length - 1; l++) vias.push(pillar(x, z, FY[l]! + FT[l]! - 0.005, FY[l + 1]! + 0.005, 0.11));
  const contacts = TSV_X.flatMap((x) => [-PZ, PZ].map((z) => pillar(x, z, TR_TOP - 0.05, FY[0]! + 0.005, 0.1)));
  // backside network (B poses)
  const back: Aabb[][] = BM.map((m) =>
    m.at.map((c) => (m.dir === 'x' ? xWire(m.y0, m.y1 - m.y0, c, m.w) : zWire(m.y0, m.y1 - m.y0, c, m.w))),
  );
  const backVias: Aabb[] = [];
  for (const x of [-0.9, 0.9])
    for (const z of [-PZ, PZ]) backVias.push(pillar(x, z, BM[1]!.y1 - 0.005, BM[0]!.y0 + 0.005, 0.18));
  for (const x of [-0.9, 0, 0.9])
    for (const z of [-0.42, 0.42]) backVias.push(pillar(x, z, BM[2]!.y1 - 0.005, BM[1]!.y0 + 0.005, 0.24));
  // (the front row reaches the cut face of the thinned silicon, so the contacts are visible in section)
  const tsvs = TSV_X.flatMap((x) =>
    [-PZ, PZ].map((z): Aabb => [x - 0.06, BM[0]!.y1, z - 0.06, x + 0.06, TR_TOP - 0.05, z > 0 ? HD + 0.004 : z + 0.06]),
  );
  // The power network flips to the back: M0 rails → BM0, thick top grid → BM1 / BM2 (the coarse
  // backside layers next to the bumps); intermediate straps are no longer needed and sink away.
  const pair = (fl: Aabb[] | undefined, bl: Aabb[] | undefined) => {
    const f = fl ?? [];
    const b = bl ?? [];
    for (let i = 0; i < Math.max(f.length, b.length); i++)
      parts.push({ kind: 'pow', a: f[i] ?? null, b: b[i] ?? null });
  };
  pair(front[0], back[0]);
  pair(front[5], back[1]);
  pair(front[4], back[2]);
  for (const l of [1, 2, 3]) pair(front[l], []);
  const m = Math.max(vias.length, backVias.length);
  for (let i = 0; i < m; i++) parts.push({ kind: 'via', a: vias[i] ?? null, b: backVias[i] ?? null });
  contacts.forEach((c, i) => parts.push({ kind: 'tsv', a: c, b: tsvs[i] ?? null }));
  return parts;
}

export function buildBspdn(ctx: SceneContext, root: Group): View {
  const world = new Group();
  world.name = 'bspdn-variant';
  root.add(world);
  const labels = new LabelSet(ctx);
  const hud = new Hud(ctx);

  // Block offsets: [0] = conventional (front-side power), [1] = backside power.
  let shape: StageShape = shapeOf(ctx.size);
  const offs = [new Vector3(), new Vector3()] as const;
  const blocks = [new Group(), new Group()] as const;
  world.add(blocks[0], blocks[1]);
  const placeBlocks = () => {
    const stacked = shape === 'portrait';
    offs[0].set(stacked ? 0 : -XOFF, stacked ? PORTRAIT_Y : 0, 0);
    offs[1].set(stacked ? 0 : XOFF, 0, 0);
    blocks.forEach((g, i) => {
      g.position.copy(offs[i]!);
      g.updateMatrixWorld(true);
    });
  };
  placeBlocks();
  const anchorAt = (side: 0 | 1, x: number, y: number, z: number) => {
    const o = new Object3D();
    o.position.set(x, y, z);
    blocks[side].add(o);
    return o;
  };

  const parts = blockParts();
  const metalMat = ctx.track(new MeshStandardMaterial({ roughness: 0.36, metalness: 0.2 }));
  const metal = new BoxSet(ctx, metalMat, parts.length * 2);
  const siMat = ctx.track(new MeshStandardMaterial({ roughness: 0.45, metalness: 0.15 }));
  const si = new BoxSet(ctx, siMat, 3);
  const trMat = ctx.track(new MeshStandardMaterial({ roughness: 0.42, metalness: 0.08 }));
  const TR_N = 1 + FIN_Z.length + TR_X.length;
  const tr = new BoxSet(ctx, trMat, TR_N * 2);
  world.add(metal.mesh, si.mesh, tr.mesh);
  // The insulator around the wires is only hinted at: a faint fill and its outline.
  const dielMat = ctx.materials.basic((p) => pale(p), { transparent: true, opacity: 0.1, depthWrite: false });
  const diel = new BoxSet(ctx, dielMat, 3);
  diel.mesh.renderOrder = 3;
  const edgeMat = ctx.materials.line((p) => p.muted, { transparent: true, opacity: 0.75 });
  const edges = new Lines(ctx, edgeMat, 36);
  edges.object.renderOrder = 4;
  world.add(diel.mesh, edges.object);
  const bumpMat = ctx.materials.standard((p) => tint(pale(p), 0.35), { roughness: 0.22, metalness: 0.55 });
  // a barrel with rounded shoulders: solder squeezed between two pads
  const bumpGeo = ctx.track(new SphereGeometry(BUMP_R, 24, 12));
  const padGeo = ctx.track(new CylinderGeometry(BUMP_R * 0.95, BUMP_R * 0.95, 0.04, 24));
  const padMat = ctx.materials.standard((p) => hue.gold(p), { roughness: 0.36, metalness: 0.2 });
  const BN = BUMP_X.length * BUMP_Z.length;
  const bumps = new InstancedMesh(bumpGeo, bumpMat, BN * 3);
  const pads = new InstancedMesh(padGeo, padMat, BN * 3);
  world.add(bumps, pads);
  ctx.track({ dispose: () => bumps.dispose() });
  ctx.track({ dispose: () => pads.dispose() });

  let arrived = true;
  let k = 1; // right block morph: 0 = front-side, 1 = backside
  const shift = (b: Aabb, side: 0 | 1, out: Aabb): Aabb => {
    const o = offs[side];
    out[0] = b[0] + o.x;
    out[1] = b[1] + o.y;
    out[2] = b[2] + o.z;
    out[3] = b[3] + o.x;
    out[4] = b[4] + o.y;
    out[5] = b[5] + o.z;
    return out;
  };
  const tmpS: Aabb = [0, 0, 0, 0, 0, 0];
  /** Box in block-local coordinates → world (through the block offset). */
  const at = (side: 0 | 1, b: Aabb): Aabb => shift(b, side, tmpS);
  const tmpA: Aabb = [0, 0, 0, 0, 0, 0];
  const tmpB: Aabb = [0, 0, 0, 0, 0, 0];
  const tmpO: Aabb = [0, 0, 0, 0, 0, 0];
  const Z: Aabb = [0, 0, 0, 0, 0, 0];
  const m4 = new Matrix4();
  const q = new Quaternion();
  const vS = new Vector3();
  const vP = new Vector3();
  const layout = () => {
    const n = parts.length;
    parts.forEach((p, i) => {
      // left block: front-side pose only
      metal.set(i, p.a ? shift(p.a, 0, tmpO) : Z);
      // right block: staggered morph (top layers first), collapsed ends
      const a = p.a ?? (p.b ? collapse(p.b, p.kind === 'tsv' ? TR_TOP : THIN) : null);
      const b = p.b ?? (p.a ? collapse(p.a, THIN) : null);
      if (!a || !b) {
        metal.set(n + i, Z);
        return;
      }
      const delay = p.kind === 'sig' ? 0 : Math.min(0.45, Math.max(0, (a[4] - 0.2) / 4));
      const e = ease(Math.min(1, Math.max(0, (k - 0.45 + delay) / 0.55)));
      lerpBox(shift(a, 1, tmpA), shift(b, 1, tmpB), p.kind === 'sig' ? 1 : e, tmpO);
      metal.set(n + i, tmpO);
    });
    metal.flush();
    // silicon: left substrate, right substrate thinning, carrier wafer arriving from above
    const kk = ease(Math.min(1, k / 0.5));
    si.set(0, at(0, [-HW, FLOOR_Y, -HD, HW, 0, HD]));
    si.set(1, at(1, [-HW, lerp(FLOOR_Y, THIN, kk), -HD, HW, 0, HD]));
    // the carrier wafer arrives from above and bonds onto the front-side stack (after the front
    // bumps are gone: the finished BSPDN chip connects to the package from the back)
    const kc = ease(Math.min(1, Math.max(0, (k - 0.15) / 0.5)));
    const cy0 = FRONT_TOP + 0.02 + (1 - kc) * 0.55;
    si.set(2, kc > 0.01 ? at(1, [-HW, cy0, -HD, HW, cy0 + CARRIER_T * kc, HD]) : Z);
    si.flush();
    const kb = ease(Math.min(1, Math.max(0, (k - 0.5) / 0.5)));
    const e = 0.004; // (the outline sits a hair outside the wires' ends)
    const boxes: (Aabb | null)[] = [
      [...at(0, [-HW + e, TR_TOP, -HD + e, HW - e, FRONT_TOP + 0.02, HD - e])] as Aabb,
      [...at(1, [-HW + e, TR_TOP, -HD + e, HW - e, FRONT_TOP + 0.02, HD - e])] as Aabb,
      kb > 0.01 ? ([...at(1, [-HW + e, lerp(THIN, FLOOR_Y + BUMP_H, kb), -HD + e, HW - e, THIN, HD - e])] as Aabb) : null,
    ];
    const pts: [number, number, number][] = [];
    boxes.forEach((b, i) => {
      diel.set(i, b ?? Z);
      if (!b) return;
      const c = corners(b).map((v) => [v.x, v.y, v.z] as [number, number, number]);
      for (const [i0, i1] of [
        [0, 1], [2, 3], [4, 5], [6, 7],
        [0, 2], [1, 3], [4, 6], [5, 7],
        [0, 4], [1, 5], [2, 6], [3, 7],
      ] as const)
        pts.push(c[i0]!, c[i1]!);
    });
    diel.flush();
    edges.set(pts);
    // bumps: front (left block, and right block until its carrier wafer lands) and back (right block)
    const fs = 1 - ease(Math.min(1, Math.max(0, (k - 0.05) / 0.35)));
    let i = 0;
    const sy = BUMP_H / 2 / BUMP_R;
    const put = (side: 0 | 1, x: number, y: number, z: number, padY: number, s: number) => {
      const sc = Math.max(1e-3, s);
      bumps.setMatrixAt(i, m4.compose(vP.set(x, y, z).add(offs[side]), q, vS.set(sc, sc * sy, sc)));
      pads.setMatrixAt(i, m4.compose(vP.set(x, padY, z).add(offs[side]), q, vS.setScalar(sc)));
      i++;
    };
    for (const x of BUMP_X)
      for (const [zi, z] of BUMP_Z.entries()) {
        const y = FRONT_TOP + 0.02 + BUMP_H / 2;
        put(0, x, y + 0.02, z, FRONT_TOP + 0.01, 1);
        put(1, x, y + 0.02, z, FRONT_TOP + 0.01, fs);
        put(1, x, FLOOR_Y + BUMP_H / 2, BACK_BUMP_Z[zi]!, FLOOR_Y + BUMP_H + 0.01, kb);
      }
    for (const m of [bumps, pads]) {
      m.instanceMatrix.needsUpdate = true;
      m.computeBoundingSphere();
    }
    rightPow.object.visible = rightSig.object.visible = k > 0.99;
    // (the names of the backside parts wait until the parts are there)
    if (k > 0.85 !== arrived) {
      arrived = !arrived;
      showSideLabels();
    }
  };

  // transistor rows (both blocks): pale isolation, green fins, violet gates
  const layoutTransistors = () => {
    for (const s of [0, 1] as const) {
      const base = s * TR_N;
      tr.set(base, at(s, [-HW + 0.003, 0, -HD + 0.003, HW - 0.003, 0.05, HD - 0.003]));
      FIN_Z.forEach((z, i) => tr.set(base + 1 + i, at(s, [-HW + 0.03, 0.01, z - 0.05, HW - 0.03, 0.11, z + 0.05])));
      TR_X.forEach((x, i) =>
        tr.set(base + 1 + FIN_Z.length + i, at(s, [x - 0.055, 0.01, -HD + 0.02, x + 0.055, TR_TOP, HD + 0.003])),
      );
    }
    tr.flush();
  };
  layoutTransistors();

  /* ───────── flows ───────── */
  const powLeft: FlowPath[] = [];
  const powRight: FlowPath[] = [];
  // (only the front row carries particles: the back row would show through and blur the route)
  for (const x of PXS)
    for (const z of [PZ]) {
      const bz = z < 0 ? BUMP_Z[0]! : BUMP_Z[1]!;
      const contact = TSV_X.reduce((best, t) => (Math.abs(t - x) < Math.abs(best - x) ? t : best), TSV_X[0]!);
      const yTop = FY[5]! + FT[5]! / 2;
      powLeft.push({
        points: [
          [x, FRONT_TOP + 0.2, bz],
          [x, yTop, bz],
          [x, yTop, z],
          [x, FY[0]! + 0.03, z],
          [contact, FY[0]! + 0.03, z],
          [contact, 0.1, z],
        ],
      });
      powRight.push({
        points: [
          [x, FLOOR_Y + 0.04, BACK_BUMP_Z[1]!],
          [x, -0.9, BACK_BUMP_Z[1]!],
          [x, -0.55, BACK_BUMP_Z[1]!],
          [x, -0.55, z],
          [x, -0.28, z],
          [contact, -0.28, z],
          [contact, 0.1, z],
        ],
      });
    }
  const sigPaths = (): FlowPath[] =>
    [
      [-0.525, 0.6, 0.28],
      [-1.225, 1.15, 0.28],
    ].map(([x0, x1, z]) => {
      const y = FY[2]! + FT[2]! / 2;
      return {
        points: [
          [x0!, 0.14, z!],
          [x0!, y, z!],
          [x1!, y, z!],
          [x1!, 0.14, z!],
        ] as [number, number, number][],
      };
    });
  const PMAX = 60;
  const SMAX = 44;
  const mk = (paths: FlowPath[], max: number, seed: number) =>
    ctx.track(
      new PathFlow({
        paths,
        count: scaleCount(max, ctx.tier, 16),
        size: 0.08,
        sizeVariance: 0.15,
        speed: 0.7,
        speedVariance: 0.1,
        smooth: false,
        fadeEnds: 0.05,
        theme: ctx.theme,
        seed,
      }),
    );
  const leftPow = mk(powLeft, PMAX, 21);
  const rightPow = mk(powRight, Math.round(PMAX * 0.6), 22);
  const leftSig = mk(sigPaths(), SMAX, 23);
  const rightSig = mk(sigPaths(), SMAX, 24);
  const allFlows = [leftPow, rightPow, leftSig, rightSig];
  allFlows.forEach((f, i) => {
    f.object.material.depthTest = false;
    f.object.renderOrder = 5;
    f.setReduced(!ctx.animate);
    blocks[i % 2 === 0 ? 0 : 1].add(f.object);
  });

  /* ───────── labels ───────── */
  const [bL, bR] = blocks;
  const titleL = labels.add({
    text: '傳統：正面供電',
    object: bL,
    position: [0, FRONT_TOP + CARRIER_T, 0],
    align: 'above',
    kind: 'strong',
    priority: 40,
    always: true,
  });
  const titleR = labels.add({
    text: '背面供電（BSPDN）',
    object: bR,
    position: [0, FRONT_TOP + CARRIER_T, 0],
    align: 'above',
    kind: 'strong',
    priority: 40,
    always: true,
  });
  const EL = -HW - 0.04;
  const ER = HW + 0.04;
  /** Side labels: dropped on phones, where the titles and summaries carry the point. */
  const sideLabels: LabelHandle[] = [];
  const lateLabels = new Set<LabelHandle>();
  const showSideLabels = () => {
    const small = ctx.size.width < 600;
    for (const h of sideLabels) h.set({ visible: !small && (arrived || !lateLabels.has(h)) });
  };
  const side = (spec: LabelSpec) => sideLabels.push(labels.add(spec));
  const left = (text: string, y: number, priority: number, extra: Partial<LabelSpec> = {}) =>
    side({ text, object: bL, position: [EL, y, HD], align: 'left', priority, ...extra });
  const right = (text: string, y: number, priority: number, extra: Partial<LabelSpec> = {}) =>
    side({ text, object: bR, position: [ER, y, HD], align: 'right', priority, ...extra });
  const late = (...a: Parameters<typeof right>) => {
    right(...a);
    lateLabels.add(sideLabels[sideLabels.length - 1]!);
  };
  left('電源由上方進入', FRONT_TOP + 0.14, 22, { hotspot: 'power-network' });
  left('電源與訊號同一疊', 1.02, 24, { hotspot: 'signal-wires' });
  left('電晶體層', 0.08, 20);
  left('矽基板', -0.62, 12, { kind: 'tag' });
  late('載體晶圓', FRONT_TOP + 0.24, 20, { hotspot: 'carrier-wafer' });
  late('正面只走訊號', 1.02, 24, { hotspot: 'signal-wires' });
  right('電晶體層', 0.12, 20, { offset: [0, -8] });
  late('背面接點', -0.1, 21, { offset: [0, 12], hotspot: 'backside-contact' });
  late('背面電源網路', -0.7, 23, { hotspot: 'power-network' });
  late('電源由背面進入', FLOOR_Y + 0.06, 18, { hotspot: 'power-network' });
  const sumL = labels.add({
    text: '路徑長，壓降大',
    object: bL,
    position: [0, FLOOR_Y, HD],
    align: 'below',
    kind: 'muted',
    priority: 26,
    hotspot: 'power-network',
  });
  const sumR = labels.add({
    text: '路徑短，壓降小',
    object: bR,
    position: [0, FLOOR_Y, HD],
    align: 'below',
    kind: 'muted',
    priority: 26,
    hotspot: 'power-network',
  });
  const legendP = hud.add({ text: '電源', align: 'right', kind: 'tag', priority: 30 }, 0, 1, 4, -22);
  const legendS = hud.add({ text: '訊號', align: 'right', kind: 'tag', priority: 30 }, 0, 1, 64, -22);
  /** Phones: short titles, no side labels; the legend moves between the two summaries. */
  const placeLabels = () => {
    const small = ctx.size.width < 600;
    titleL.set({ text: small ? '正面供電' : '傳統：正面供電' });
    titleR.set({ text: small ? '背面供電' : '背面供電（BSPDN）' });
    showSideLabels();
    if (small) {
      hud.move(legendP, 0.5, 1, -62, -14);
      hud.move(legendS, 0.5, 1, 0, -14);
    } else {
      hud.move(legendP, 0, 1, 4, -22);
      hud.move(legendS, 0, 1, 64, -22);
    }
    sumL.set({ offset: [0, 0] });
    sumR.set({ offset: [0, 0] });
  };

  /* ───────── framing ───────── */
  const poseNow = () => {
    const b = (i: 0 | 1) =>
      corners([
        offs[i].x - HW,
        offs[i].y + FLOOR_Y,
        -HD,
        offs[i].x + HW,
        offs[i].y + FRONT_TOP + CARRIER_T,
        HD,
      ]);
    const pts = [...b(0), ...b(1)];
    if (shape === 'wide') return fitView(ctx, pts, 0, 17, [130, 130, 46, 34]);
    if (shape === 'compact') return fitView(ctx, pts, 0, 17, [8, 8, 40, 66]);
    return fitView(ctx, pts, 18, 14, [20, 20, 48, 70]);
  };

  /* ───────── palette ───────── */
  /** Hotspot under the pointer (or selected): its parts keep their colour, the other wires pale. */
  let hot: string | null = null;
  const paintParts = (p: Palette) => {
    const n = parts.length;
    const lit = (id: string, c: Color) => (!hot || hot === id ? c : mix(c, pale(p), 0.62));
    const cSig = lit('signal-wires', hue.signal(p));
    const cPow = lit('power-network', hue.gold(p));
    const cVia = lit('power-network', hue.gold(p).clone().multiplyScalar(0.84));
    const cTsv = lit('backside-contact', hue.gold(p).clone().multiplyScalar(0.84));
    parts.forEach((pt, i) => {
      const c = pt.kind === 'sig' ? cSig : pt.kind === 'pow' ? cPow : cVia;
      metal.color(i, c);
      metal.color(n + i, pt.kind === 'tsv' ? cTsv : c);
    });
    si.color(0, silicon(p));
    si.color(1, silicon(p));
    si.color(2, mix(pale(p), silicon(p), hot === 'carrier-wafer' ? 0.7 : 0.42));
    ctx.invalidate();
  };
  const highlight = (id: string) => (on: boolean) => {
    hot = on ? id : hot === id ? null : hot;
    paintParts(ctx.palette);
  };

  const applyPalette = (p: Palette) => {
    const dark = p.theme === 'dark';
    paintParts(p);
    for (const s of [0, 1]) {
      const base = s * TR_N;
      tr.color(base, pale(p));
      FIN_Z.forEach((_, i) => tr.color(base + 1 + i, hue.channel(p)));
      TR_X.forEach((_, i) => tr.color(base + 1 + FIN_Z.length + i, hue.gate(p)));
    }
    // IR drop: the left (front-side) power particles lose their brightness toward the transistors
    const lit = dark ? p.highlight : tint(hue.highk(p), 0.55);
    const drop = mix(p.heat, silicon(p), dark ? 0.35 : 0.15);
    leftPow.recolor(() => [lit, lit, lit, mix(lit, drop, 0.6), drop, drop]);
    rightPow.recolor(() => lit);
    const sig = dark ? p.flow : tint(hue.signal(p), 0.75);
    leftSig.recolor(() => sig);
    rightSig.recolor(() => sig);
    for (const f of allFlows) {
      f.setTheme(p.theme);
      f.setSize(dark ? 0.1 : 0.075);
    }
    legendP.set({ swatch: p.css['seg-energy-power'] ?? '' });
    legendS.set({ swatch: p.css['seg-servers-systems'] ?? '' });
  };

  /* ───────── hotspots ───────── */
  ctx.hotspots.register('signal-wires', {
    object: metal.mesh,
    anchor: anchorAt(1, 0, 1.0, HD),
    card: () => cardFor('signal-wires'),
    onHighlight: highlight('signal-wires'),
    pickable: false,
  });
  ctx.hotspots.register('power-network', {
    object: bumps,
    anchor: anchorAt(1, 0, -0.6, HD),
    card: () => cardFor('power-network'),
    onHighlight: highlight('power-network'),
  });
  ctx.hotspots.register('backside-contact', {
    anchor: anchorAt(1, 0, -0.1, HD),
    card: () => cardFor('backside-contact'),
    onHighlight: highlight('backside-contact'),
  });
  ctx.hotspots.register('carrier-wafer', {
    object: si.mesh,
    pickable: false,
    anchor: anchorAt(1, 0, FRONT_TOP + 0.24, 0),
    card: () => cardFor('carrier-wafer'),
    onHighlight: highlight('carrier-wafer'),
  });
  ctx.picker.add(si.mesh, { id: ({ instanceId }) => (instanceId === 2 ? 'carrier-wafer' : null) });
  const n = parts.length;
  ctx.picker.add(metal.mesh, {
    id: ({ instanceId }) => {
      if (instanceId === undefined) return null;
      const p = parts[instanceId % n]!;
      if (p.kind === 'sig') return 'signal-wires';
      if (p.kind === 'tsv' && instanceId >= n) return 'backside-contact';
      return 'power-network';
    },
  });

  /* ───────── steps ───────── */
  let tw: { cancel(): void } | null = null;
  const go = (i: number) => {
    labels.show(i);
    placeLabels();
    tw?.cancel();
    if (i === STEP.bspdn) {
      k = 0;
      layout();
      tw = ctx.tween.run(
        (e) => {
          k = e;
          layout();
        },
        { duration: 2600, delay: 500, ease: 'linear' },
      );
    } else {
      k = 1;
      layout();
    }
    aimShadows(ctx, shape === 'portrait' ? [0, PORTRAIT_Y / 2, 0] : [0, 0.3, 0], shape === 'portrait' ? 5.4 : 4.4);
    ctx.setPose(poseNow());
  };

  applyPalette(ctx.palette);
  layout();

  return {
    setStep(i) {
      go(i === STEP.bspdn ? i : STEP.overview);
    },
    update(_dt, t) {
      hud.update();
      for (const f of allFlows) f.update(t);
    },
    onResize(size) {
      const next = shapeOf(size);
      const changed = next !== shape;
      const flipped = (next === 'portrait') !== (shape === 'portrait');
      shape = next;
      placeLabels();
      if (flipped) {
        placeBlocks();
        layoutTransistors();
        layout();
      }
      if (changed) ctx.setPose(poseNow());
    },
    onPalette: applyPalette,
    onMotion(animate) {
      for (const f of allFlows) f.setReduced(!animate);
    },
    onQuality(scale) {
      leftPow.setCount(Math.max(16, Math.round(PMAX * scale)));
      rightPow.setCount(Math.max(16, Math.round(PMAX * 0.6 * scale)));
      leftSig.setCount(Math.max(16, Math.round(SMAX * scale)));
      rightSig.setCount(Math.max(16, Math.round(SMAX * scale)));
    },
    dispose() {
      tw?.cancel();
      labels.dispose();
      hud.dispose();
      world.removeFromParent();
    },
  };
}
