/**
 * Variant `wafer`: a "powers of ten" zoom laid out like three exhibits on one table.
 *
 *  Level 0 (step 0, 總覽): a 300 mm wafer (1 unit = 50 mm) with a notch, resting on a vacuum chuck: a
 *    grid of identical dies (one shared floorplan texture), partial edge dies, random defects (示意)
 *    and an ambient wafer-sort sweep that frames good dies in green and stamps bad ones red (yield).
 *  Level 1 (step 1, 晶粒): one die slides out of the wafer and grows ×8 into a 3D floorplan next to it:
 *    compute cores, SRAM banks, HBM PHY and SerDes I/O (示意 layout).
 *  Level 2 (step 2, 金屬層): one core grows into an exploded interconnect stack: silicon + transistors
 *    (FEOL), eight copper layers with alternating routing directions that get thicker and sparser
 *    upwards, vias and bumps (BEOL). Power particles fall from the bumps through via stacks; signal
 *    particles run along the lower layers.
 *
 * Stage shapes: wide and compact (4:3 phone) stages put the die and the stack to the right of the
 * wafer, portrait stages put them behind it (upwards on screen). Every step is framed by `fitView`.
 *
 * Reduced motion: no sweep (every die is shown already sorted), reveals and the explode are cuts,
 * flows are static dotted streams.
 */
import {
  BufferGeometry,
  Color,
  CylinderGeometry,
  DynamicDrawUsage,
  ExtrudeGeometry,
  Float32BufferAttribute,
  Group,
  InstancedMesh,
  LatheGeometry,
  Matrix4,
  Mesh,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  PlaneGeometry,
  Quaternion,
  Shape,
  SphereGeometry,
  Vector2,
  Vector3,
  type CanvasTexture,
} from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import type { CardContent, LabelHandle, LabelSpec, Palette, SceneContext } from '../../core/types';
import { canvasTexture } from '../../kit/canvasTex';
import { PathFlow, type FlowPath } from '../../kit/PathFlow';
import { scaleCount } from '../../core/quality';
import {
  BoxSet,
  Hud,
  LabelSet,
  Leaders,
  STEP,
  Zoom,
  aimShadows,
  chamferBox,
  corners,
  ease,
  fitView,
  hue,
  lerp,
  mix,
  pale,
  ringGeometry,
  shapeOf,
  silicon,
  tint,
  worldCorners,
  type Aabb,
  type LeaderLink,
  type Pads,
  type StageShape,
  type View,
} from './common';
import { cardFor } from './text';

/* ───────────────────────── geometry constants ───────────────────────── */

const R = 3; // wafer radius (1 unit = 50 mm → 300 mm diameter)
const WAFER_T = 0.07;
const CHUCK_R = 3.5; // foot of the vacuum chuck
/** Table height: the chuck, the big die and the metal stack all stand on it. */
export const WAFER_FLOOR = -0.42;
const DIE_W = 0.52; // die size on the wafer (示意)
const DIE_D = 0.42;
const SCRIBE = 0.035;
const PX = DIE_W + SCRIBE;
const PZ = DIE_D + SCRIBE;
const EDGE = 0.1; // edge exclusion
const BIG = 8; // die magnification for level 1
const BW = DIE_W * BIG;
const BD = DIE_D * BIG;
const BASE_T = 0.3;
const STACK = 2.4; // stack footprint (level 2, local units)
const STACK_SCALE = 1.25;
const SUB_T = 0.44; // silicon under the transistors

const Q0 = new Quaternion();

const LAYOUT = {
  row: { die: new Vector3(5.95, WAFER_FLOOR + BASE_T / 2, 0.3), stack: new Vector3(10.5, WAFER_FLOOR + SUB_T * STACK_SCALE, 0) },
  column: { die: new Vector3(0, WAFER_FLOOR + BASE_T / 2, -5.7), stack: new Vector3(0, WAFER_FLOOR + SUB_T * STACK_SCALE, -9.7) },
};

/* ───────────────────────── die floorplan (示意) ───────────────────────── */

type Cat = 'core' | 'sram' | 'phy' | 'io';
interface Block {
  cat: Cat;
  /** 0 = the block's own colour, higher = lighter detail on top of it. */
  tone: number;
  h: number;
  u0: number;
  v0: number;
  u1: number;
  v1: number;
}

const COLS_N = 8;
const ROWS_N = 3;
/** Compute cores as [u0, v0, u1, v1] cells, above and below the central SRAM band. */
const CORES: readonly (readonly [number, number, number, number])[] = (
  [
    [0.1, 0.432],
    [0.568, 0.9],
  ] as const
).flatMap(([va, vb]) =>
  Array.from({ length: ROWS_N * COLS_N }, (_, i) => {
    const c = i % COLS_N;
    const r = Math.floor(i / COLS_N);
    const du = 0.768 / COLS_N;
    const dv = (vb - va) / ROWS_N;
    return [0.116 + c * du + 0.005, va + r * dv + 0.007, 0.116 + (c + 1) * du - 0.005, va + (r + 1) * dv - 0.007] as const;
  }),
);

function floorplan(): Block[] {
  const b: Block[] = [];
  const box = (cat: Cat, tone: number, h: number, u0: number, v0: number, u1: number, v1: number) =>
    b.push({ cat, tone, h, u0, v0, u1, v1 });
  // HBM PHY strips on both long sides, SerDes ports on the short sides, all segmented
  for (const u of [0.028, 0.918])
    for (let i = 0; i < 6; i++) {
      const v = 0.105 + i * 0.133;
      box('phy', 0, 0.1, u, v, u + 0.054, v + 0.123);
      box('phy', 0.5, 0.13, u + 0.016, v + 0.022, u + 0.038, v + 0.101);
    }
  for (const v of [0.03, 0.932])
    for (let i = 0; i < 10; i++) {
      const u = 0.116 + i * 0.0768;
      box('io', i % 2 ? 0.35 : 0, 0.09, u + 0.004, v, u + 0.0728, v + 0.038);
    }
  // SRAM: two rows of bank tiles
  for (let r = 0; r < 2; r++)
    for (let i = 0; i < 12; i++) {
      const u = 0.116 + i * 0.064;
      box('sram', (i + r) % 2 ? 0.22 : 0, 0.11, u + 0.003, 0.445 + r * 0.056, u + 0.061, 0.445 + r * 0.056 + 0.051);
    }
  // cores: a matrix unit (most of the area) and two small helper blocks each
  for (const [u0, v0, u1, v1] of CORES) {
    const w = u1 - u0;
    const d = v1 - v0;
    box('core', 0, 0.08, u0, v0, u1, v1);
    box('core', 0.4, 0.15, u0 + 0.1 * w, v0 + 0.13 * d, u0 + 0.64 * w, v1 - 0.13 * d);
    box('core', 0.24, 0.12, u0 + 0.71 * w, v0 + 0.13 * d, u1 - 0.09 * w, v0 + 0.46 * d);
    box('core', 0.24, 0.12, u0 + 0.71 * w, v0 + 0.54 * d, u1 - 0.09 * w, v1 - 0.13 * d);
  }
  return b;
}
const catHue = (p: Palette, cat: Cat): Color =>
  cat === 'core'
    ? p.seg['ai-accelerators']
    : cat === 'sram'
      ? p.seg['servers-systems'] // (cache is blue in every chip scene; pink stays HBM's)
      : cat === 'phy'
        ? p.seg['energy-power']
        : p.seg['datacenter-infra'];

/* ───────────────────────── metal stack (示意) ───────────────────────── */

interface Layer {
  dir: 'x' | 'z';
  pitch: number;
  w: number;
  t: number;
  breaks: boolean;
}
// Pitches all divide 0.8, so power via stacks at x, z ∈ {−0.8, 0, 0.8} land on a wire in every layer.
const LAYERS: readonly Layer[] = [
  { dir: 'x', pitch: 0.16, w: 0.07, t: 0.05, breaks: true },
  { dir: 'z', pitch: 0.16, w: 0.07, t: 0.05, breaks: true },
  { dir: 'x', pitch: 0.2, w: 0.09, t: 0.065, breaks: true },
  { dir: 'z', pitch: 0.2, w: 0.09, t: 0.07, breaks: false },
  { dir: 'x', pitch: 0.4, w: 0.16, t: 0.1, breaks: false },
  { dir: 'z', pitch: 0.4, w: 0.17, t: 0.11, breaks: false },
  { dir: 'x', pitch: 0.8, w: 0.36, t: 0.17, breaks: false },
  { dir: 'z', pitch: 0.8, w: 0.4, t: 0.2, breaks: false },
];
const FEOL_TOP = 0.2;
const COMPACT_GAP = 0.04;
const EXPLODE_GAP = 0.15;
const COLS = [-0.8, 0, 0.8];

function layerBase(l: number, e: number): number {
  let y = FEOL_TOP + COMPACT_GAP + EXPLODE_GAP * e;
  for (let i = 0; i < l; i++) y += (LAYERS[i]?.t ?? 0) + COMPACT_GAP + EXPLODE_GAP * e;
  return y;
}
const stackTop = (e: number) => layerBase(LAYERS.length - 1, e) + (LAYERS[LAYERS.length - 1]?.t ?? 0);
const PILLAR_H = 0.1;
const BUMP_R = 0.2;

interface Wire {
  l: number;
  a: number; // along-axis start
  b: number; // along-axis end
  c: number; // cross-axis centre
}
interface Via {
  l: number; // connects layer l (or FEOL when l = -1) to layer l + 1
  x: number;
  z: number;
  power: boolean;
}

/* ───────────────────────── builder ───────────────────────── */

export function buildWafer(ctx: SceneContext, root: Group): View {
  const { materials, rng } = ctx;
  const p0 = ctx.palette;
  let shape: StageShape = shapeOf(ctx.size);
  const layout = () => (shape === 'portrait' ? LAYOUT.column : LAYOUT.row);

  const world = new Group();
  world.name = 'wafer-variant';
  root.add(world);
  const labels = new LabelSet(ctx);
  const hud = new Hud(ctx);

  /* ───────── wafer disc on its chuck ───────── */
  const NOTCH_A = 0.045;
  const outline = new Shape();
  const seg = 180;
  for (let i = 0; i <= seg; i++) {
    // start just right of the notch (front, +z) and go around
    const a = Math.PI / 2 + NOTCH_A + (i / seg) * (Math.PI * 2 - 2 * NOTCH_A);
    if (i === 0) outline.moveTo(Math.cos(a) * R, Math.sin(a) * R);
    else outline.lineTo(Math.cos(a) * R, Math.sin(a) * R);
  }
  outline.lineTo(0, R - 0.14);
  outline.closePath();
  const waferGeo = ctx.track(
    new ExtrudeGeometry(outline, {
      depth: WAFER_T - 0.024,
      bevelEnabled: true,
      bevelThickness: 0.012,
      bevelSize: 0.014,
      bevelSegments: 2,
      curveSegments: 4,
    }),
  );
  waferGeo.rotateX(Math.PI / 2); // shape y → +z, extrusion goes down
  waferGeo.translate(0, -0.012, 0);
  const waferMat =
    ctx.quality === 'high'
      ? ctx.track(
          new MeshPhysicalMaterial({
            metalness: 0.6,
            roughness: 0.22,
            iridescence: 0.7,
            iridescenceIOR: 1.6,
            iridescenceThicknessRange: [220, 560],
          }),
        )
      : ctx.track(new MeshStandardMaterial({ metalness: 0.5, roughness: 0.26 }));
  materials.bind(waferMat, 'color', (p) => silicon(p));
  const wafer = new Mesh(waferGeo, waferMat);
  wafer.name = 'wafer';
  world.add(wafer);

  const yT = -WAFER_T - 0.002;
  const chuckGeo = ctx.track(
    new LatheGeometry(
      [
        [CHUCK_R, WAFER_FLOOR],
        [CHUCK_R, -0.34],
        [CHUCK_R - 0.015, -0.315],
        [3.44, -0.3],
        [3.225, -0.285],
        [3.215, -0.27],
        [3.215, yT - 0.05],
        [3.2, yT - 0.012],
        [3.17, yT],
        [0, yT],
      ].map(([r, y]) => new Vector2(r, y)),
      120,
    ),
  );
  const chuckMat = materials.standard((p) => mix(pale(p), silicon(p), p.theme === 'dark' ? 0.74 : 0.72), { roughness: 0.42, metalness: 0.25 });
  world.add(new Mesh(chuckGeo, chuckMat));
  // alignment pin in the notch
  const pin = new Mesh(
    ctx.track(new CylinderGeometry(0.045, 0.045, 0.2, 18)),
    materials.standard((p) => hue.gold(p), { roughness: 0.35, metalness: 0.3 }),
  );
  pin.position.set(0, -0.02, R - 0.005);
  world.add(pin);

  /* ───────── die textures: a bold one for the wafer, a detailed one for the big die ───────── */
  const blocks = floorplan();
  const texSize = (w: number): [number, number] => [w, Math.round((w * DIE_D) / DIE_W)];
  const [SW_, SH_] = texSize(256);
  const [TW, TH] = texSize(1024);
  type Draw = (g: CanvasRenderingContext2D, w: number, h: number, p: Palette) => void;
  const css = (c: Color) => c.getStyle();
  const drawSmall: Draw = (g, w, h, p) => {
    const core = p.seg['ai-accelerators'];
    g.fillStyle = css(mix(silicon(p), core, 0.5));
    g.fillRect(0, 0, w, h);
    const rect = (c: Color, u0: number, v0: number, u1: number, v1: number) => {
      g.fillStyle = css(c);
      g.fillRect(u0 * w, v0 * h, (u1 - u0) * w, (v1 - v0) * h);
    };
    for (const v of [0.13, 0.31, 0.6, 0.78])
      for (let i = 0; i < 4; i++) rect(core, 0.16 + i * 0.176, v, 0.16 + i * 0.176 + 0.14, v + 0.13);
    rect(p.seg['servers-systems'], 0.16, 0.47, 0.83, 0.57);
    for (const u of [0.035, 0.885]) rect(p.seg['energy-power'], u, 0.13, u + 0.08, 0.91);
    for (const v of [0.03, 0.93]) rect(p.seg['datacenter-infra'], 0.16, v, 0.83, v + 0.045);
  };
  const drawBig: Draw = (g, w, h, p) => {
    const core = p.seg['ai-accelerators'];
    g.fillStyle = css(mix(silicon(p), core, 0.12));
    g.fillRect(0, 0, w, h);
    // the on-chip network: a faint mesh between the cores
    g.strokeStyle = css(mix(silicon(p), core, 0.5));
    g.lineWidth = 4;
    g.beginPath();
    for (let c = 0; c <= COLS_N; c++) {
      const x = (0.116 + (c * 0.768) / COLS_N) * w;
      g.moveTo(x, 0.09 * h);
      g.lineTo(x, 0.91 * h);
    }
    g.stroke();
    // seal ring
    g.strokeStyle = css(hue.gold(p));
    g.lineWidth = 5;
    g.strokeRect(11, 11, w - 22, h - 22);
  };
  const smallTex: CanvasTexture = ctx.track(canvasTexture(SW_, SH_, (g, w, h) => drawSmall(g, w, h, p0)));
  const bigTex: CanvasTexture = ctx.track(canvasTexture(TW, TH, (g, w, h) => drawBig(g, w, h, p0)));
  const badTex: CanvasTexture = ctx.track(canvasTexture(SW_, SH_, () => {}));
  const drawBad: Draw = (g, w, h, p) => {
    g.fillStyle = css(hue.bad(p));
    g.fillRect(0, 0, w, h);
    g.strokeStyle = css(tint(hue.bad(p), 0.86));
    g.lineWidth = h * 0.13;
    g.lineCap = 'round';
    const k = h * 0.2;
    g.beginPath();
    for (const s of [-1, 1]) {
      g.moveTo(w / 2 - k, h / 2 - s * k);
      g.lineTo(w / 2 + k, h / 2 + s * k);
    }
    g.stroke();
  };
  const redrawTextures = (p: Palette) => {
    for (const [tex, draw] of [
      [smallTex, drawSmall],
      [bigTex, drawBig],
      [badTex, drawBad],
    ] as const) {
      const c = tex.image as HTMLCanvasElement;
      const g = c.getContext('2d');
      if (g) draw(g, c.width, c.height, p);
      tex.needsUpdate = true;
    }
  };

  /* ───────── dies on the wafer ───────── */
  interface DieCell {
    x: number;
    z: number;
    r: number;
    bad: boolean;
  }
  const full: DieCell[] = [];
  const partialPos: number[] = [];
  const partialUv: number[] = [];
  const partialAt: [number, number][] = [];
  const nx = Math.ceil(R / PX) + 1;
  const nz = Math.ceil(R / PZ) + 1;
  const inside = (x: number, z: number, rr: number) => x * x + z * z <= rr * rr;
  const circle: [number, number][] = Array.from({ length: 96 }, (_, i) => {
    const a = (i / 96) * Math.PI * 2;
    return [Math.cos(a) * (R - 0.045), Math.sin(a) * (R - 0.045)];
  });
  for (let iz = -nz; iz <= nz; iz++)
    for (let ix = -nx; ix <= nx; ix++) {
      const x = ix * PX; // one die is centred at the origin
      const z = iz * PZ;
      const x0 = x - DIE_W / 2;
      const x1 = x + DIE_W / 2;
      const z0 = z - DIE_D / 2;
      const z1 = z + DIE_D / 2;
      const quadPts: [number, number][] = [
        [x0, z0],
        [x1, z0],
        [x1, z1],
        [x0, z1],
      ];
      const allIn = quadPts.every(([cx, cz]) => inside(cx, cz, R - EDGE));
      const anyIn = quadPts.some(([cx, cz]) => inside(cx, cz, R - 0.03)) || inside(x, z, R);
      if (allIn) full.push({ x, z, r: Math.hypot(x, z), bad: false });
      else if (anyIn && !(Math.abs(x) < 0.3 && z > R - 0.4)) {
        // partial die: the die rectangle clipped by the wafer circle (Sutherland–Hodgman on a 96-gon)
        let poly = quadPts;
        for (let i = 0; i < circle.length && poly.length; i++) {
          const a = circle[i]!;
          const b = circle[(i + 1) % circle.length]!;
          const side = (q: [number, number]) => (b[0] - a[0]) * (q[1] - a[1]) - (b[1] - a[1]) * (q[0] - a[0]);
          const out: [number, number][] = [];
          for (let k = 0; k < poly.length; k++) {
            const cur = poly[k]!;
            const prev = poly[(k + poly.length - 1) % poly.length]!;
            const sc = side(cur);
            const sp = side(prev);
            if (sc >= 0) {
              if (sp < 0) out.push(cut(prev, cur, sp, sc));
              out.push(cur);
            } else if (sp >= 0) out.push(cut(prev, cur, sp, sc));
          }
          poly = out;
        }
        if (poly.length >= 3) {
          partialAt.push([x, z]);
          for (let k = 1; k < poly.length - 1; k++)
            for (const q of [poly[0]!, poly[k + 1]!, poly[k]!]) {
              partialPos.push(q[0], 0.004, q[1]);
              partialUv.push((q[0] - x0) / DIE_W, 1 - (q[1] - z0) / DIE_D);
            }
        }
      }
    }
  function cut(a: [number, number], b: [number, number], sa: number, sb: number): [number, number] {
    const t = sa / (sa - sb);
    return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  }

  // Defects (示意): seeded random points; a die that contains one fails wafer sort.
  const defects: [number, number][] = [];
  for (let i = 0; i < 11; i++) {
    const a = rng() * Math.PI * 2;
    const r = Math.sqrt(rng()) * (R - 0.25);
    defects.push([Math.cos(a) * r, Math.sin(a) * r]);
  }
  for (const d of full)
    d.bad = defects.some(([x, z]) => Math.abs(x - d.x) <= DIE_W / 2 && Math.abs(z - d.z) <= DIE_D / 2);

  // Serpentine probe order (row by row, alternating direction) = wafer-sort order.
  const order = full
    .map((d, i) => ({ d, i }))
    .sort((a, b) =>
      Math.abs(a.d.z - b.d.z) > 1e-3
        ? a.d.z - b.d.z
        : (Math.round(a.d.z / PZ) % 2 ? -1 : 1) * (a.d.x - b.d.x),
    )
    .map((o) => o.i);
  const rank = new Array<number>(full.length);
  order.forEach((di, k) => (rank[di] = k));

  /** The good (or bad) die closest to a point. */
  const dieNear = (x: number, z: number, bad = false): DieCell =>
    full
      .filter((d) => d.bad === bad)
      .reduce((best, d) => (Math.hypot(d.x - x, d.z - z) < Math.hypot(best.x - x, best.z - z) ? d : best));
  // The die we zoom into: a good one on the side of the wafer that faces the big copy.
  let picked = dieNear(0, 0);
  const pick = () => (picked = shape === 'portrait' ? dieNear(0, -1.5) : dieNear(1.85, 0.3));

  const quad = ctx.track(new PlaneGeometry(1, 1));
  quad.rotateX(-Math.PI / 2);
  const dieMat = ctx.track(new MeshStandardMaterial({ map: smallTex, roughness: 0.55, metalness: 0 }));
  const dies = new InstancedMesh(quad, dieMat, full.length);
  const m4 = new Matrix4();
  full.forEach((d, i) => dies.setMatrixAt(i, m4.makeScale(DIE_W, 1, DIE_D).setPosition(d.x, 0.004, d.z)));
  dies.setColorAt(0, new Color());
  dies.instanceColor?.setUsage(DynamicDrawUsage);
  dies.computeBoundingSphere();
  dies.name = 'dies';
  world.add(dies);
  ctx.track({ dispose: () => dies.dispose() });

  // Wafer-sort marks: a green frame around every good die, a red ✕ tile on every bad one.
  const markSet = (geo: BufferGeometry, mat: MeshStandardMaterial, bad: boolean, y: number, sx: number, sz: number) => {
    const idx = full.flatMap((d, i) => (d.bad === bad ? [i] : []));
    const mesh = new InstancedMesh(geo, mat, idx.length);
    mesh.instanceMatrix.setUsage(DynamicDrawUsage);
    const set = (k: number, on: boolean) => {
      const d = full[idx[k]!]!;
      mesh.setMatrixAt(k, on ? m4.makeScale(sx, 1, sz).setPosition(d.x, y, d.z) : m4.makeScale(0, 0, 0));
    };
    idx.forEach((_, k) => set(k, true));
    mesh.computeBoundingSphere();
    idx.forEach((_, k) => set(k, false));
    world.add(mesh);
    ctx.track({ dispose: () => mesh.dispose() });
    return { mesh, idx, set, shown: idx.map(() => false) };
  };
  const goodMat = materials.standard((p) => hue.good(p).clone().multiplyScalar(0.72), { roughness: 0.6, metalness: 0 });
  const badMat = ctx.track(new MeshStandardMaterial({ map: badTex, roughness: 0.5, metalness: 0 }));
  const goodMarks = markSet(ringGeometry(ctx, DIE_W + 0.016, DIE_D + 0.016, 0.026), goodMat, false, 0.009, 1, 1);
  const badMarks = markSet(quad, badMat, true, 0.009, DIE_W, DIE_D);

  const partialGeo = ctx.track(new BufferGeometry());
  partialGeo.setAttribute('position', new Float32BufferAttribute(partialPos, 3));
  partialGeo.setAttribute('uv', new Float32BufferAttribute(partialUv, 2));
  partialGeo.computeVertexNormals();
  // (the same die art at a fraction of its brightness: printed, but not usable)
  const partialMat = ctx.track(new MeshStandardMaterial({ map: smallTex, roughness: 0.5, metalness: 0.1 }));
  materials.bind(partialMat, 'color', (p) => silicon(p).lerp(p.muted, 0.35));
  world.add(new Mesh(partialGeo, partialMat));

  // Defects: small dark specks.
  const defectMat = materials.standard((p) => silicon(p).multiplyScalar(0.35), { roughness: 0.6, metalness: 0 });
  const defectMesh = new InstancedMesh(ctx.track(new SphereGeometry(0.036, 12, 8)), defectMat, defects.length);
  defects.forEach(([x, z], i) => defectMesh.setMatrixAt(i, m4.makeTranslation(x, 0.012, z)));
  defectMesh.computeBoundingSphere();
  world.add(defectMesh);
  ctx.track({ dispose: () => defectMesh.dispose() });

  // The probe (a bright frame hopping from die to die) and the frame around the die we zoom into.
  const markMat = materials.standard((p) => hue.highk(p), { roughness: 0.5, metalness: 0 });
  materials.bind(markMat, 'emissive', (p) => hue.highk(p), (c) => c.multiplyScalar(0.35));
  const probeFrame = new Mesh(ringGeometry(ctx, DIE_W + 0.07, DIE_D + 0.07, 0.055), markMat);
  const pickFrame = new Mesh(probeFrame.geometry, markMat);
  probeFrame.raycast = pickFrame.raycast = () => {};
  world.add(probeFrame, pickFrame);

  // Leader lines from the wafer to the overview labels beside it.
  const leaders = new Leaders(ctx, 6);
  world.add(leaders.group);

  /* ───────── level 1: the big die ───────── */
  const dieGroup = new Group();
  dieGroup.name = 'die-level';
  world.add(dieGroup);
  const baseMat = materials.standard((p) => silicon(p), { roughness: 0.4, metalness: 0.25 });
  dieGroup.add(new Mesh(ctx.track(new RoundedBoxGeometry(BW, BASE_T, BD, 2, 0.035)), baseMat));
  const topMat = ctx.track(new MeshStandardMaterial({ map: bigTex, roughness: 0.6, metalness: 0 }));
  const top = new Mesh(quad, topMat);
  top.scale.set(BW - 0.05, 1, BD - 0.05);
  top.position.y = BASE_T / 2 + 0.004;
  dieGroup.add(top);
  const blockMat = ctx.track(new MeshStandardMaterial({ roughness: 0.5, metalness: 0 }));
  const blockSet = new BoxSet(ctx, blockMat, blocks.length, chamferBox(ctx, 0.1));
  const blockAabb = (b: Block): Aabb => [
    (b.u0 - 0.5) * BW,
    BASE_T / 2,
    (b.v0 - 0.5) * BD,
    (b.u1 - 0.5) * BW,
    BASE_T / 2 + b.h,
    (b.v1 - 0.5) * BD,
  ];
  blocks.forEach((b, i) => blockSet.set(i, blockAabb(b)));
  blockSet.flush();
  dieGroup.add(blockSet.mesh);
  // The core that level 2 magnifies: on the side of the die that faces the stack.
  const markW = (CORES[0]![2] - CORES[0]![0]) * BW;
  const markD = (CORES[0]![3] - CORES[0]![1]) * BD;
  const markAnchor = new Group();
  dieGroup.add(markAnchor);
  const markFrame = new Mesh(ringGeometry(ctx, markW + 0.12, markD + 0.12, 0.055), markMat);
  markFrame.raycast = () => {};
  markAnchor.add(markFrame);
  const placeMark = () => {
    const [u, v] = shape === 'portrait' ? [0.45, 0.16] : [0.83, 0.62];
    const c = CORES.reduce((best, q) => {
      const d = (k: typeof q) => Math.hypot((k[0] + k[2]) / 2 - u, (k[1] + k[3]) / 2 - v);
      return d(q) < d(best) ? q : best;
    });
    markAnchor.position.set(((c[0] + c[2]) / 2 - 0.5) * BW, BASE_T / 2 + 0.165, ((c[1] + c[3]) / 2 - 0.5) * BD);
  };

  /* ───────── level 2: the interconnect stack ───────── */
  const stackGroup = new Group();
  stackGroup.name = 'stack-level';
  world.add(stackGroup);
  const S = STACK / 2;
  const subMat = materials.standard((p) => silicon(p), { roughness: 0.45, metalness: 0.2 });
  const substrate = new Mesh(ctx.track(new RoundedBoxGeometry(STACK, SUB_T, STACK, 2, 0.02)), subMat);
  substrate.position.y = -SUB_T / 2;
  stackGroup.add(substrate);
  // FEOL: pale isolation oxide, green fins along x, violet gates along z (a tiny transistor array)
  const feolMat = ctx.track(new MeshStandardMaterial({ roughness: 0.42, metalness: 0.08 }));
  const fins = Array.from({ length: 6 }, (_, i) => -1.0 + i * 0.4);
  const gates = Array.from({ length: 8 }, (_, j) => -1.05 + j * 0.3);
  const feol = new BoxSet(ctx, feolMat, 1 + fins.length + gates.length);
  feol.set(0, [-S + 0.01, 0, -S + 0.01, S - 0.01, 0.06, S - 0.01]);
  fins.forEach((z, i) => feol.set(1 + i, [-S + 0.004, 0.01, z - 0.045, S - 0.004, 0.13, z + 0.045]));
  gates.forEach((x, j) => feol.set(1 + fins.length + j, [x - 0.055, 0.02, -S + 0.02, x + 0.055, FEOL_TOP, S - 0.004]));
  feol.flush();
  stackGroup.add(feol.mesh);

  // BEOL wires
  const wires: Wire[] = [];
  LAYERS.forEach((L, l) => {
    const n = Math.floor((S - L.w / 2 - 0.02) / L.pitch);
    for (let k = -n; k <= n; k++) {
      const c = k * L.pitch;
      if (!L.breaks) {
        wires.push({ l, a: -S + 0.03, b: S - 0.03, c });
        continue;
      }
      // local wires: 1–3 segments with gaps that never fall on a power column
      let a = -S + 0.03;
      while (a < S - 0.2) {
        let b = Math.min(S - 0.03, a + 0.7 + rng() * 1.5);
        if (COLS.some((cc) => Math.abs(b - cc) < 0.2)) b = Math.min(S - 0.03, b + 0.3);
        if (S - b < 0.24) b = S - 0.03;
        wires.push({ l, a, b, c });
        a = b + 0.09 + rng() * 0.08;
        if (COLS.some((cc) => a - 0.2 < cc && cc < a + 0.05)) a += 0.25;
      }
    }
  });
  const vias: Via[] = [];
  for (const x of COLS)
    for (const z of COLS)
      if (Math.abs(x * z) > 0) for (let l = -1; l < LAYERS.length - 1; l++) vias.push({ l, x, z, power: true });
  for (let l = 0; l < LAYERS.length - 1; l++) {
    const A = LAYERS[l]!;
    const B = LAYERS[l + 1]!;
    const count = Math.max(3, 14 - 2 * l);
    for (let k = 0; k < count; k++) {
      const ca = Math.round(((rng() * 2 - 1) * (S - 0.2)) / A.pitch) * A.pitch;
      const cb = Math.round(((rng() * 2 - 1) * (S - 0.2)) / B.pitch) * B.pitch;
      const [x, z] = A.dir === 'x' ? [cb, ca] : [ca, cb];
      if (Math.max(Math.abs(x), Math.abs(z)) < S - 0.06) vias.push({ l, x, z, power: false });
    }
  }
  for (let k = 0; k < 10; k++)
    vias.push({ l: -1, x: gates[(k * 3) % gates.length]!, z: Math.round((rng() * 2 - 1) * 6) * 0.16, power: false });

  const wireMat = ctx.track(new MeshStandardMaterial({ roughness: 0.34, metalness: 0.35 }));
  const wireSet = new BoxSet(ctx, wireMat, wires.length);
  stackGroup.add(wireSet.mesh);
  const viaMat = ctx.track(new MeshStandardMaterial({ roughness: 0.34, metalness: 0.35 }));
  const viaMesh = new InstancedMesh(ctx.track(new CylinderGeometry(0.5, 0.5, 1, 12)), viaMat, vias.length);
  viaMesh.instanceMatrix.setUsage(DynamicDrawUsage);
  viaMesh.setColorAt(0, new Color());
  stackGroup.add(viaMesh);
  ctx.track({ dispose: () => viaMesh.dispose() });
  // bumps: a short copper pillar with a solder cap
  const bumpPos = COLS.flatMap((x) => COLS.map((z) => [x, z] as const));
  const bumpMat = materials.standard((p) => tint(pale(p), 0.35), { roughness: 0.22, metalness: 0.55 });
  const pillarMat = materials.standard((p) => hue.copper(p), { roughness: 0.34, metalness: 0.35 });
  const capGeo = ctx.track(new SphereGeometry(BUMP_R, 24, 10, 0, Math.PI * 2, 0, Math.PI / 2));
  const bumps = new InstancedMesh(capGeo, bumpMat, bumpPos.length);
  const pillars = new InstancedMesh(
    ctx.track(new CylinderGeometry(BUMP_R, BUMP_R, PILLAR_H, 24)),
    pillarMat,
    bumpPos.length,
  );
  stackGroup.add(bumps, pillars);
  ctx.track({ dispose: () => bumps.dispose() });
  ctx.track({ dispose: () => pillars.dispose() });

  let explode = 0;
  const vScale = new Vector3();
  const vPos = new Vector3();
  const layoutStack = (e: number) => {
    wires.forEach((w, i) => {
      const L = LAYERS[w.l]!;
      const y0 = layerBase(w.l, e);
      const box: Aabb =
        L.dir === 'x'
          ? [w.a, y0, w.c - L.w / 2, w.b, y0 + L.t, w.c + L.w / 2]
          : [w.c - L.w / 2, y0, w.a, w.c + L.w / 2, y0 + L.t, w.b];
      wireSet.set(i, box);
    });
    wireSet.flush();
    vias.forEach((v, i) => {
      const y0 = v.l < 0 ? FEOL_TOP - 0.02 : layerBase(v.l, e) + LAYERS[v.l]!.t - 0.01;
      const y1 = layerBase(v.l + 1, e) + 0.01;
      const r = v.l < 0 ? 0.05 : Math.min(LAYERS[v.l]!.w, LAYERS[v.l + 1]!.w) * 0.72;
      viaMesh.setMatrixAt(
        i,
        m4.compose(vPos.set(v.x, (y0 + y1) / 2, v.z), Q0, vScale.set(r, Math.max(1e-4, y1 - y0), r)),
      );
    });
    viaMesh.instanceMatrix.needsUpdate = true;
    viaMesh.computeBoundingSphere();
    const yTop = stackTop(e);
    bumpPos.forEach(([x, z], i) => {
      pillars.setMatrixAt(i, m4.makeTranslation(x, yTop + PILLAR_H / 2, z));
      bumps.setMatrixAt(i, m4.makeScale(1, 0.8, 1).setPosition(x, yTop + PILLAR_H, z));
    });
    for (const b of [pillars, bumps]) {
      b.instanceMatrix.needsUpdate = true;
      b.computeBoundingSphere();
    }
  };

  // Flows on the exploded stack: power falls from the bumps through via stacks; signals run along M1/M2.
  const top1 = stackTop(1);
  const powerPaths: FlowPath[] = bumpPos
    .filter(([x, z]) => Math.abs(x * z) > 0)
    .map(([x, z]) => ({
      points: [
        [x, top1 + 0.12, z],
        [x, layerBase(4, 1), z],
        [x, FEOL_TOP + 0.02, z],
      ],
    }));
  const sigPaths: FlowPath[] = [
    [0.16, -0.48, 0.96, 1],
    [-0.32, 0.64, -0.96, 1],
    [0.48, 0.32, -0.48, 2],
  ].map(([x0, z0, x1, l]) => {
    const yL = layerBase(l!, 1) + LAYERS[l!]!.t + 0.03;
    const y1 = layerBase(1, 1) + LAYERS[1]!.t + 0.03;
    return {
      points: [
        [x0!, FEOL_TOP, z0!],
        [x0!, y1, z0!],
        [x0!, yL, z0!],
        [x1!, yL, z0!],
        [x1!, FEOL_TOP, z0!],
      ] as [number, number, number][],
    };
  });
  const PMAX = 90;
  const SMAX = 70;
  const mkFlow = (paths: FlowPath[], max: number, min: number, seed: number) => {
    const f = ctx.track(
      new PathFlow({
        paths,
        count: scaleCount(max, ctx.tier, min),
        size: 0.09,
        speed: 0.8,
        smooth: false,
        theme: ctx.theme,
        seed,
      }),
    );
    f.object.material.depthTest = false;
    f.object.renderOrder = 5;
    f.setReduced(!ctx.animate);
    f.object.visible = false;
    stackGroup.add(f.object);
    return f;
  };
  const powerFlow = mkFlow(powerPaths, PMAX, 24, 3);
  const sigFlow = mkFlow(sigPaths, SMAX, 18, 5);

  /* ───────── callouts ───────── */
  const zoom1 = new Zoom(ctx, true);
  const zoom2 = new Zoom(ctx);
  world.add(zoom1.group, zoom2.group);

  /* ───────── reveal state ───────── */
  let r1 = 0;
  let r2 = 0;
  let hotDie = false;
  const srcDie = new Vector3();
  const tmpV = new Vector3();
  const applyReveal = () => {
    const L = layout();
    const k1 = ease(r1);
    dieGroup.visible = r1 > 0.002;
    dieGroup.position.lerpVectors(srcDie.set(picked.x, 0.004, picked.z), L.die, k1);
    dieGroup.position.y += Math.sin(Math.PI * k1) * 0.9; // lifts off the wafer and lands on the table
    dieGroup.scale.setScalar(lerp(1 / BIG, 1, k1));
    dieGroup.updateMatrixWorld(true);
    pickFrame.position.set(picked.x, 0.014, picked.z);
    pickFrame.visible = r1 > 0.02 || hotDie;
    zoom1.group.visible = r1 > 0.02;
    if (zoom1.group.visible) {
      const x = picked.x + (DIE_W / 2) * (shape === 'portrait' ? -1 : 1);
      const z = picked.z - DIE_D / 2;
      const c = worldCorners(dieGroup, BW / 2, BD / 2, BASE_T / 2);
      if (shape === 'portrait') zoom1.set([[x, 0.014, z], [x + DIE_W, 0.014, z]], [c[3]!, c[2]!]);
      else zoom1.set([[x, 0.014, z], [x, 0.014, z + DIE_D]], [c[0]!, c[3]!]);
    }
    const k2 = ease(r2);
    stackGroup.visible = r2 > 0.002;
    markFrame.visible = r2 > 0.02;
    zoom2.group.visible = r2 > 0.02;
    const src = markAnchor.getWorldPosition(tmpV);
    const s0 = (markW / STACK) * dieGroup.scale.x;
    stackGroup.position.lerpVectors(src, L.stack, k2);
    stackGroup.scale.setScalar(lerp(s0, STACK_SCALE, k2));
    stackGroup.updateMatrixWorld(true);
    if (zoom2.group.visible) {
      const a = worldCorners(markAnchor, markW / 2, markD / 2, 0);
      const b = worldCorners(stackGroup, S, S, -SUB_T * 0.5);
      if (shape === 'portrait') zoom2.set([a[0]!, a[1]!], [b[3]!, b[2]!]);
      else zoom2.set([a[1]!, a[2]!], [b[0]!, b[3]!]);
    }
    powerFlow.object.visible = sigFlow.object.visible = r2 > 0.98 && explode > 0.98;
  };

  /* ───────── wafer sort ───────── */
  let probe = ctx.animate ? 0 : full.length + 1;
  const RATE = 13; // dies per second
  const HOLD = 5;
  const paintDies = () => {
    const pr = Math.floor(probe);
    for (const m of [goodMarks, badMarks]) {
      let moved = false;
      m.idx.forEach((i, k) => {
        const tested = rank[i]! < pr;
        if (tested === m.shown[k]) return;
        m.shown[k] = tested;
        m.set(k, tested);
        moved = true;
      });
      if (moved) m.mesh.instanceMatrix.needsUpdate = true;
    }
    probeFrame.visible = probe < full.length && ctx.animate;
    const d = full[order[Math.min(order.length - 1, Math.max(0, pr))]!]!;
    probeFrame.position.set(d.x, 0.02, d.z);
  };

  /* ───────── palette ───────── */
  const applyPalette = (p: Palette) => {
    const c = new Color();
    redrawTextures(p);
    // a gentle sheen across the wafer (diagonal, like light on a real one)
    full.forEach((d, i) => {
      const k = 0.5 + 0.5 * Math.cos((d.x * 0.8 + d.z * 0.6) * 1.05 + 0.6);
      dies.setColorAt(i, c.setScalar(0.76 + 0.2 * k));
    });
    if (dies.instanceColor) dies.instanceColor.needsUpdate = true;
    blocks.forEach((b, i) => blockSet.color(i, tint(catHue(p, b.cat), b.tone, c).multiplyScalar(0.86)));
    // three metal tiers: fine local copper → global gold, x and z layers a shade apart
    const tier = (l: number) => (l < 3 ? 0 : l < 6 ? 0.5 : 1);
    const metal = (l: number) => mix(hue.copper(p), hue.gold(p), tier(l), c).multiplyScalar(LAYERS[l]!.dir === 'z' ? 0.92 : 0.8);
    wires.forEach((w, i) => wireSet.color(i, metal(w.l)));
    vias.forEach((v, i) => viaMesh.setColorAt(i, v.power ? hue.gold(p) : metal(Math.max(0, v.l))));
    if (viaMesh.instanceColor) viaMesh.instanceColor.needsUpdate = true;
    feol.color(0, pale(p));
    fins.forEach((_, i) => feol.color(1 + i, hue.channel(p)));
    gates.forEach((_, j) => feol.color(1 + fins.length + j, hue.gate(p)));
    powerFlow.recolor(() => (p.theme === 'dark' ? p.highlight : hue.highk(p)));
    sigFlow.recolor(() => (p.theme === 'dark' ? p.flow : hue.signal(p)));
    for (const f of [powerFlow, sigFlow]) {
      f.setTheme(p.theme);
      f.setSize(p.theme === 'dark' ? 0.11 : 0.085);
    }
    swatches();
    paintDies();
  };

  /* ───────── labels ───────── */
  const isOverview = (s: number) => s === STEP.overview;
  const atDie = (s: number) => s === STEP.die;
  const atStack = (s: number) => s === STEP.metal;
  /** Screen-anchored labels (title, legend) per step. */
  const hudItems: { h: LabelHandle; when: (s: number) => boolean }[] = [];
  const pinned = (spec: LabelSpec, when: (s: number) => boolean, fx: number, fy: number, dx: number, dy: number) => {
    const h = hud.add({ ...spec, visible: false }, fx, fy, dx, dy);
    hudItems.push({ h, when });
    return h;
  };
  pinned({ text: '晶圓・直徑 300 mm', kind: 'strong', align: 'right', priority: 40, hotspot: 'wafer' }, isOverview, 0, 0, 4, 28);
  pinned({ text: '一顆晶粒', kind: 'strong', align: 'left', priority: 40, hotspot: 'floorplan' }, atDie, 1, 0, -4, 28);
  pinned({ text: '金屬導線層（BEOL）', kind: 'strong', align: 'right', priority: 40, hotspot: 'beol' }, atStack, 0, 0, 4, 28);
  const goodTag = pinned({ text: '良品', kind: 'tag', align: 'right', priority: 34, hotspot: 'yield' }, isOverview, 0, 1, 4, -22);
  const badTag = pinned({ text: '不良品', kind: 'tag', align: 'right', priority: 34, hotspot: 'yield' }, isOverview, 0, 1, 70, -22);
  const powTag = pinned({ text: '電源', kind: 'tag', align: 'right', priority: 34, hotspot: 'beol' }, atStack, 0, 1, 4, -22);
  const sigTag = pinned({ text: '訊號', kind: 'tag', align: 'right', priority: 34, hotspot: 'beol' }, atStack, 0, 1, 70, -22);
  const swatches = () => {
    const c = ctx.palette.css;
    goodTag.set({ swatch: c['seg-foundation-models'] ?? '' });
    badTag.set({ swatch: c['seg-foundry-packaging'] ?? '' });
    powTag.set({ swatch: ctx.theme === 'dark' ? (c['scene-highlight'] ?? '') : (c['seg-apps-agents'] ?? '') });
    sigTag.set({ swatch: ctx.theme === 'dark' ? (c['scene-flow'] ?? '') : (c['seg-servers-systems'] ?? '') });
  };

  // overview: features of the wafer, with leader lines to the free space beside it
  const dieLabel = labels.add({ text: '晶粒（die）', align: 'left', priority: 22, hotspot: 'die' }, isOverview);
  const badLabel = labels.add({ text: '落在缺陷上：不良', align: 'right', priority: 20, hotspot: 'yield' }, isOverview);
  const edgeLabel = labels.add({ text: '邊緣不完整', align: 'right', kind: 'tag', priority: 14 }, isOverview);
  const notchLabel = labels.add(
    { text: '缺口（notch）', position: [0, WAFER_FLOOR, CHUCK_R], align: 'below', kind: 'tag', priority: 12 },
    isOverview,
  );
  const layoutOverview = () => {
    const wide = shape === 'wide';
    const good = wide ? dieNear(-R, 0.3) : dieNear(1.3, 1.5);
    const bad = dieNear(1.9, -1.2, true);
    const edge = partialAt.reduce((best, q) =>
      Math.hypot(q[0] - 2.65, q[1] - 1.1) < Math.hypot(best[0] - 2.65, best[1] - 1.1) ? q : best,
    );
    const y = 0.03;
    if (wide) {
      const X = CHUCK_R + 0.12;
      dieLabel.set({ position: [-X, y, good.z], align: 'left', offset: [6, 0] });
      badLabel.set({ position: [X, y, bad.z], align: 'right', offset: [-6, 0] });
      edgeLabel.set({ position: [X, y, edge[1]], align: 'right', offset: [-6, 0] });
      leaders.set([
        { label: dieLabel, from: [good.x, y, good.z], to: [-X, y, good.z] },
        { label: badLabel, from: [bad.x, y, bad.z], to: [X, y, bad.z] },
        { label: edgeLabel, from: [Math.min(edge[0], 2.7), y, edge[1]], to: [X, y, edge[1]] },
      ]);
    } else {
      // phones: one label in the free corner above right, one below right (title and legend are left)
      const Z = CHUCK_R + 0.1;
      const end: [number, number, number] = [good.x + 1.25, y, Z - 0.55];
      dieLabel.set({ position: end, align: 'below', offset: [6, -4] });
      badLabel.set({ position: [bad.x + 0.25, y, -Z], align: 'above', offset: [4, 2] });
      leaders.set([
        { label: dieLabel, from: [good.x, y, good.z], to: end },
        { label: badLabel, from: [bad.x, y, bad.z], to: [bad.x + 0.25, y, -Z] },
      ]);
    }
    leadersFor = 'overview';
  };
  let leadersFor = '';

  // level 1: names around the die, each tied to its block
  const dieLabelAt = (text: string, priority: number) =>
    labels.add({ text, object: dieGroup, priority, hotspot: 'floorplan' }, atDie);
  const coreL = dieLabelAt('運算核心', 24);
  const sramL = dieLabelAt('SRAM 快取', 22);
  const phyL = dieLabelAt('HBM 介面', 20);
  const ioL = dieLabelAt('高速 I/O（SerDes）', 18);
  const layoutDie = (): LeaderLink[] => {
    const y = BASE_T / 2 + 0.17;
    const X = BW / 2 + 0.28;
    const Z = BD / 2 + 0.24;
    type P = [number, number, number];
    const at = (u: number, v: number, dy = 0): P => [(u - 0.5) * BW, y + dy, (v - 0.5) * BD];
    const io = at(0.4, 0.95, -0.05);
    const ioEnd: P = [io[0], io[1], Z];
    ioL.set({ position: ioEnd, align: 'below', offset: [0, -5] });
    const links: LeaderLink[] = [{ label: ioL, from: io, to: ioEnd }];
    if (shape === 'wide') {
      const core = at(0.36, 0.14);
      const sram = at(0.86, 0.5);
      const phy = at(0.945, 0.76);
      const ends: [P, P, P] = [[core[0], y, -Z], [X, y, sram[2]], [X, y, phy[2]]];
      coreL.set({ position: ends[0], align: 'above', offset: [0, 5] });
      sramL.set({ position: ends[1], align: 'right', offset: [-6, 0] });
      phyL.set({ position: ends[2], align: 'right', offset: [-6, 0] });
      links.push(
        { label: coreL, from: core, to: ends[0] },
        { label: sramL, from: sram, to: ends[1] },
        { label: phyL, from: phy, to: ends[2] },
      );
    } else {
      // no room at the sides: cores and cache above the die, I/O and the HBM interface below it
      const core = at(0.15, 0.17);
      const sram = at(0.84, 0.46);
      const phy = at(0.945, 0.9);
      const ends: [P, P, P] = [[core[0] - 0.3, y, -Z], [sram[0], y, -Z], [phy[0] - 0.12, y - 0.05, Z + 0.06]];
      coreL.set({ position: ends[0], align: 'above', offset: [0, 5] });
      sramL.set({ position: ends[1], align: 'above', offset: [0, 9] });
      phyL.set({ position: ends[2], align: 'below', offset: [-10, -5] });
      links.push(
        { label: coreL, from: core, to: ends[0] },
        { label: sramL, from: sram, to: ends[1] },
        { label: phyL, from: phy, to: ends[2] },
      );
    }
    return links;
  };

  // level 2: the metal tiers on the right, bumps / vias / silicon on the left
  const sideX = S + 0.06;
  const lyr = (l: number) => layerBase(l, 1) + (LAYERS[l]?.t ?? 0) / 2;
  const tierLabel = (text: string, l: number, priority: number) =>
    labels.add(
      { text, object: stackGroup, position: [sideX, lyr(l), -S], align: 'right', priority, hotspot: 'beol' },
      atStack,
    );
  const globalL = tierLabel('全域導線：最粗', 6, 20);
  const midL = tierLabel('中間層導線', 4, 16);
  const localL = tierLabel('局部導線：最細最密', 1, 18);
  const feolL = labels.add(
    { text: '電晶體層（FEOL）', object: stackGroup, position: [sideX, 0.05, -S], align: 'right', priority: 22, hotspot: 'feol' },
    atStack,
  );
  const BUMP_LABEL_Y = stackTop(1) - 0.1; // (below the title of a small stage)
  const VIA_LABEL_Y = layerBase(6, 1) - 0.08;
  const bumpL = labels.add(
    {
      text: '凸塊（bump）',
      object: stackGroup,
      position: [-S - 0.55, BUMP_LABEL_Y, 0.8],
      align: 'left',
      offset: [6, 0],
      priority: 21,
      hotspot: 'bump',
    },
    atStack,
  );
  const viaL = labels.add(
    {
      text: '通孔（via）',
      object: stackGroup,
      position: [-S - 0.55, VIA_LABEL_Y, 0.8],
      align: 'left',
      offset: [6, 0],
      kind: 'tag',
      priority: 12,
      hotspot: 'beol',
    },
    atStack,
  );
  const subL = labels.add(
    { text: '矽基板', object: stackGroup, position: [sideX, -SUB_T * 0.55, S * 0.3], align: 'right', kind: 'tag', priority: 10, hotspot: 'feol' },
    atStack,
  );
  const layoutStackLabels = () => {
    const wide = shape === 'wide';
    globalL.set({ text: wide ? '全域導線：最粗' : '全域導線' });
    midL.set({ text: wide ? '中間層導線' : '中間層' });
    localL.set({ text: wide ? '局部導線：最細最密' : '局部導線' });
    feolL.set({ text: wide ? '電晶體層（FEOL）' : '電晶體層' });
    bumpL.set({ text: wide ? '凸塊（bump）' : '凸塊' });
    viaL.set({ text: wide ? '通孔（via）' : '通孔' });
    subL.set({ offset: [0, 0] });
  };

  const layoutLabels = (step: number) => {
    layoutStackLabels();
    if (isOverview(step)) layoutOverview();
    localLinks = layoutDie();
    if (atDie(step)) leadersFor = 'die';
    if (atStack(step)) {
      leadersFor = 'stack';
      localLinks = [
        { label: bumpL, from: [-0.8 - BUMP_R, stackTop(1) + 0.24, 0.8], to: [-S - 0.55, BUMP_LABEL_Y, 0.8] },
        { label: viaL, from: [-0.9, VIA_LABEL_Y, 0.9], to: [-S - 0.55, VIA_LABEL_Y, 0.8] },
      ];
    }
    labels.show(step);
    for (const it of hudItems) it.h.set({ visible: it.when(step) });
    if (isOverview(step) && shape !== 'wide') {
      edgeLabel.set({ visible: false });
      notchLabel.set({ visible: false });
    }
    leaders.group.visible = isOverview(step);
  };
  let localLinks: LeaderLink[] = [];
  /** Leader lines of the die and the stack live in their own space: show them once those have landed. */
  const syncLeaders = () => {
    if (leadersFor === 'overview') return;
    const die = leadersFor === 'die';
    leaders.group.visible = die ? r1 > 0.98 && r2 < 0.02 : r2 > 0.98 && explode > 0.98;
    if (!leaders.group.visible) return;
    leaders.set(localLinks, (die ? dieGroup : stackGroup).matrixWorld);
  };

  /* ───────── hotspots ───────── */
  const glowOn = (mats: MeshStandardMaterial[], on: boolean) => {
    for (const m of mats) {
      const target = on ? (ctx.theme === 'dark' ? 0.32 : 0.2) : 0;
      m.emissive.copy(ctx.palette.highlight);
      ctx.tween.to(m, { emissiveIntensity: target }, { duration: 200, fade: true });
    }
  };
  for (const m of [waferMat, blockMat, wireMat, viaMat, feolMat, subMat, bumpMat, badMat]) m.emissiveIntensity = 0;
  const dieCard = (i: number): CardContent => {
    const d = full[i]!;
    const tested = rank[i]! < Math.floor(probe);
    return {
      ...cardFor('die'),
      subtitle: tested ? (d.bad ? '晶圓測試：不良（落在缺陷上）' : '晶圓測試：良品') : '尚未測試',
    };
  };
  const reg = (id: string, spec: Parameters<typeof ctx.hotspots.register>[1]) =>
    ctx.hotspots.register(id, spec);
  reg('wafer', {
    object: wafer,
    anchor: [-R * 0.7, 0, R * 0.7],
    card: () => cardFor('wafer'),
    onHighlight: (on) => glowOn([waferMat], on),
  });
  reg('die', {
    object: dies,
    anchor: [1.2, 0.02, 0.3],
    card: (hit) => (hit?.instanceId !== undefined ? dieCard(hit.instanceId) : cardFor('die')),
    onHighlight: (on) => {
      hotDie = on;
      applyReveal();
    },
  });
  reg('yield', {
    object: badMarks.mesh,
    anchor: defectMesh,
    card: () => cardFor('yield'),
    onHighlight: (on) => glowOn([badMat], on),
  });
  ctx.picker.add(defectMesh, { id: 'yield' });
  const catCard = (cat: Cat): CardContent => cardFor(`block-${cat}`);
  reg('floorplan', {
    object: blockSet.mesh,
    anchor: dieGroup,
    card: (hit) =>
      hit?.instanceId !== undefined ? catCard(blocks[hit.instanceId]!.cat) : cardFor('floorplan'),
    onHighlight: (on) => glowOn([blockMat], on),
    onSelect: (src) => goTo(STEP.die, src),
  });
  reg('feol', {
    object: feol.mesh,
    anchor: stackGroup,
    card: () => cardFor('feol'),
    onHighlight: (on) => glowOn([feolMat, subMat], on),
    onSelect: (src) => goTo(STEP.metal, src),
  });
  reg('beol', {
    object: wireSet.mesh,
    anchor: stackGroup,
    card: () => cardFor('beol'),
    onHighlight: (on) => glowOn([wireMat, viaMat], on),
    onSelect: (src) => goTo(STEP.metal, src),
  });
  reg('bump', {
    object: bumps,
    anchor: stackGroup,
    card: () => cardFor('bump'),
    onHighlight: (on) => glowOn([bumpMat], on),
    onSelect: (src) => goTo(STEP.metal, src),
  });
  ctx.picker.add(viaMesh, { id: 'beol' });
  ctx.picker.add(substrate, { id: 'feol' });
  function goTo(step: number, src: string): boolean {
    if (src === 'pointer' || src === 'touch') return false;
    if (ctx.step !== step && !(step === STEP.die && ctx.step === STEP.metal))
      ctx.root.dispatchEvent(new CustomEvent('scene:command', { detail: { type: 'step', index: step } }));
    return false;
  }

  /* ───────── framing ───────── */
  const discPts = Array.from({ length: 40 }, (_, i) => {
    const a = (i / 40) * Math.PI * 2;
    return new Vector3(Math.cos(a) * CHUCK_R, WAFER_FLOOR, Math.sin(a) * CHUCK_R);
  });
  const boxAt = (c: Vector3, hx: number, hz: number, y0: number, y1: number) =>
    corners([c.x - hx, y0, c.z - hz, c.x + hx, y1, c.z + hz]);
  const poseFor = (step: number) => {
    const L = layout();
    const small = ctx.size.width < 600;
    if (step === STEP.overview) {
      const pads: Pads = shape === 'wide' ? [60, 60, 24, 34] : shape === 'compact' ? [8, 8, 47, 30] : [10, 10, 76, 70];
      return fitView(ctx, discPts, 0, 50, pads);
    }
    const dieBox = boxAt(L.die, BW / 2, BD / 2, WAFER_FLOOR, WAFER_FLOOR + BASE_T + 0.16);
    if (step === STEP.die) {
      const near = boxAt(new Vector3(picked.x, 0, picked.z), DIE_W * 0.8, DIE_D * 0.8, 0, 0);
      if (shape === 'portrait') return fitView(ctx, [...dieBox, ...near], 0, 46, [14, 14, 84, 20]);
      return shape === 'wide'
        ? fitView(ctx, [...dieBox, ...near], 9, 50, [20, 112, 46, 44])
        : fitView(ctx, [...dieBox, ...near], 9, 47, [6, 10, 56, 36]);
    }
    const stackBox = boxAt(L.stack, S * STACK_SCALE, S * STACK_SCALE, WAFER_FLOOR, L.stack.y + (stackTop(1) + 0.28) * STACK_SCALE);
    if (shape === 'portrait') return fitView(ctx, stackBox, 28, 24, [small ? 22 : 90, small ? 78 : 150, 56, 90]);
    return shape === 'wide'
      ? fitView(ctx, [...stackBox, ...boxAt(new Vector3(L.die.x + BW * 0.2, 0, L.die.z), 0, BD / 2, WAFER_FLOOR, WAFER_FLOOR)], 24, 24, [70, 130, 26, 26])
      : fitView(ctx, stackBox, 28, 25, [48, 74, 40, 14]);
  };

  /* ───────── steps ───────── */
  let tw: { cancel(): void } | null = null;
  let twE: { cancel(): void } | null = null;
  let started = false;
  const go = (step: number) => {
    const t1 = step >= STEP.die ? 1 : 0;
    const t2 = step >= STEP.metal ? 1 : 0;
    if (!started) {
      started = true;
      r1 = r2 = 0;
    }
    const a1 = r1;
    const a2 = r2;
    tw?.cancel();
    twE?.cancel();
    if (t2 === 0 || a2 === 0) {
      explode = 0;
      layoutStack(0);
    }
    layoutLabels(step);
    tw = ctx.tween.run(
      (k) => {
        r1 = lerp(a1, t1, k);
        r2 = lerp(a2, t2, k);
        applyReveal();
        syncLeaders();
      },
      {
        duration: 1000,
        ease: 'linear',
        onComplete: () => {
          if (t2 === 1 && explode < 1) {
            const e0 = explode;
            twE = ctx.tween.run(
              (k) => {
                explode = lerp(e0, 1, k);
                layoutStack(explode);
                applyReveal();
                syncLeaders();
              },
              { duration: 900 },
            );
          }
        },
      },
    );
    if (step === STEP.overview) aimShadows(ctx, [0, 0, 0], 4.8);
    else if (shape === 'portrait') aimShadows(ctx, step === STEP.die ? [0, 0, -3] : [0, 1, -8], 6.4);
    else aimShadows(ctx, step === STEP.die ? [3.4, 0, 0] : [8.6, 1, 0], step === STEP.die ? 6.4 : 5.8);
    ctx.setPose(poseFor(step));
  };

  pick();
  placeMark();
  applyPalette(ctx.palette);
  // Build everything in its final place once, so the studio's shadow camera covers all three levels.
  r1 = r2 = explode = 1;
  layoutStack(1);
  applyReveal();

  return {
    setStep(i) {
      go(i <= STEP.metal ? i : STEP.overview);
    },
    update(dt, t) {
      hud.update();
      leaders.sync();
      if (!ctx.animate) return;
      // wafer sort sweep: test → hold → restart
      probe += probe < full.length ? dt * RATE : dt;
      if (probe > full.length + HOLD) probe = 0;
      paintDies();
      powerFlow.update(t);
      sigFlow.update(t);
    },
    onPalette(p) {
      applyPalette(p);
      applyReveal();
    },
    onMotion(animate) {
      powerFlow.setReduced(!animate);
      sigFlow.setReduced(!animate);
      if (!animate) probe = full.length + 1;
      paintDies();
    },
    onQuality(scale) {
      powerFlow.setCount(Math.max(24, Math.round(PMAX * scale)));
      sigFlow.setCount(Math.max(18, Math.round(SMAX * scale)));
      if (scale < 1 && waferMat instanceof MeshPhysicalMaterial) waferMat.iridescence = 0;
    },
    onResize(size) {
      const next = shapeOf(size);
      if (next === shape) return;
      shape = next;
      pick();
      placeMark();
      go(ctx.step <= STEP.metal ? ctx.step : STEP.overview);
    },
    dispose() {
      tw?.cancel();
      twE?.cancel();
      labels.dispose();
      hud.dispose();
      world.removeFromParent();
    },
  };
}
