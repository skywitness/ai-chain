/**
 * cowos — variant `cowos`: a generic (unbranded) CoWoS package.
 *
 * Bottom → top (ExplodedStack layers): ABF substrate + BGA balls + stiffener ring + capacitors → C4 bumps →
 * interposer (CoWoS-S: dark silicon with fine wiring and TSVs | CoWoS-L: organic RDL with embedded LSI
 * bridges and copper vias) → micro-bumps → two reticle-sized logic dies and 8 HBM stacks (base die +
 * 12 DRAM dies). Lateral scale ≈ 1 unit : 10 mm; thicknesses are exaggerated (示意).
 *
 * Steps change one state vector: `explode` separates the layers, `open` lifts the right-hand dies off so the
 * interposer lies bare, `hbm` fans out one stack, `reticle` draws the exposure fields; the `d…` values dim
 * the parts that are only context. Dimmed parts stay opaque, so they keep their shape and shadows.
 */
import {
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  Color,
  CylinderGeometry,
  DoubleSide,
  Euler,
  Float32BufferAttribute,
  Group,
  InstancedMesh,
  LineSegments,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PlaneGeometry,
  Quaternion,
  SphereGeometry,
  Vector3,
  type Material,
  type Texture,
} from 'three';
import { addStudioLights } from '../../core/lights';
import { scaleCount } from '../../core/quality';
import type { CameraPose, CardContent, Palette, SceneContext, SceneInstance } from '../../core/types';
import { ExplodedStack } from '../../kit/ExplodedStack';
import { PathFlow, type FlowPath } from '../../kit/PathFlow';
import {
  Callouts,
  Looks,
  buildFloor,
  dampRim,
  exact,
  isCompact,
  joinGrids,
  lerp,
  orbit,
  orderedGrid,
  pan,
  partColors,
  pickProxy,
  placeGrid,
  plate,
  setMatrix,
  smooth,
  tierCount,
  tint,
  topUV,
  type CalloutSpec,
  type PartColors,
} from './common';
import { CARDS, switchVariant, takePending } from './content';
import { paintBase, paintBoard, paintBridge, paintDram, paintGpu, paintInterposer, skin, type Wiring } from './textures';
import { createPanel } from './ui';

/* ───────────────────────── layout (1 unit ≈ 10 mm; heights exaggerated) ───────────────────────── */

const DIE = { w: 3.3, d: 2.5, h: 0.56, x: 1.71 }; // ≈ one 26 × 33 mm reticle field each
const HBM = { w: 1.14, d: 0.95, dx: 0.83, z: 1.93, base: 0.075, layers: 12 };
const INT = { w: 7.2, d: 5.2, h: 0.3 };
const SUB = { w: 9.6, d: 7.4, h: 0.44, top: 0.052 };
const BGA = { r: 0.15, pitch: 0.44, h: 0.23 };
const C4 = { r: 0.095, pitch: 0.32, h: 0.15 };
const UB = { r: 0.036, pitch: 0.13, h: 0.085 };
const GAP = 0.86;
const FAN = 0.1; // extra spacing between the fanned-out DRAM dies
const OFF = 7; // how far `open` lifts the right-hand dies (out of the frame)

const Y_SUB = BGA.h;
const Y_C4 = Y_SUB + SUB.h;
const Y_INT = Y_C4 + C4.h;
const Y_UB = Y_INT + INT.h;
const Y_DIE = Y_UB + UB.h;

/** HBM stack centres: two per die edge, back row then front row. Index 7 = front right (the focus stack). */
const HBM_XZ: [number, number][] = [];
for (const sz of [-1, 1]) for (const sx of [-1, 1]) for (const dx of [-HBM.dx, HBM.dx]) HBM_XZ.push([sx * DIE.x + dx, sz * HBM.z]);
const FOCUS = HBM_XZ.length - 1;
const [FX, FZ] = HBM_XZ[FOCUS]!;
const DRAM_H = (DIE.h - HBM.base) / HBM.layers;

/** Wire bundles on the interposer: GPU ⇄ HBM under every stack edge, and between the two GPUs. */
const BUNDLES: Wiring['bundles'] = [
  ...HBM_XZ.map(([x, z]) => ({ x, z: Math.sign(z) * 1.36, w: 0.86, d: 0.86, axis: 'z' as const })),
  { x: 0, z: 0, w: 1.05, d: 1.96, axis: 'x' as const },
];
const inBundle = (x: number, z: number) => BUNDLES.some((b) => Math.abs(x - b.x) < b.w / 2 + 0.05 && Math.abs(z - b.z) < b.d / 2 + 0.03);

type Mode = 'S' | 'L';

/** Everything a step can animate (0..1 each). */
interface State {
  explode: number;
  hbm: number;
  open: number;
  reticle: number;
  /** Data dots on the interposer, power dots on its cut faces. */
  data: number;
  edge: number;
  dGpu: number;
  dHbm: number;
  dInt: number;
  dSub: number;
}
const REST: State = { explode: 0, hbm: 0, open: 0, reticle: 0, data: 1, edge: 0, dGpu: 0, dHbm: 0, dInt: 0, dSub: 0 };

interface Step extends Partial<State> {
  pose: CameraPose | null;
  portrait?: CameraPose;
  /** Phone stages: slide the subject left by this share of the distance, to leave room for the labels. */
  phoneX?: number;
  /** … and step back by this factor. */
  phoneBack?: number;
  mode?: Mode;
  tags: readonly string[];
}

const BARE_POSE = orbit([1.75, 0.95, 0.35], 24, 37, 10.2);
const BARE_PORTRAIT = orbit([1.1, 0.1, 0.2], 44, 42, 13.6, 38);
/** Per-step state, keyed by the meta.json step id (the tour order lives in meta.json). */
const STEPS: Record<string, Step> = {
  overview: { phoneX: 0.035, pose: null, tags: ['gpu', 'hbm', 'inter', 'sub'] },
  layers: { explode: 1, phoneX: 0.05, pose: orbit([0.95, 2.0, 0], 27, 19, 15), portrait: orbit([0.3, 1.9, -1.2], 98, 20, 21.5, 38), tags: ['l0', 'l1', 'l2', 'l3', 'l4'] },
  interposer: { phoneX: 0.07, open: 1, edge: 1, dGpu: 0.45, dHbm: 0.45, dSub: 0.35, mode: 'S', pose: BARE_POSE, portrait: BARE_PORTRAIT, tags: ['wires', 'tsv', 'slab'] },
  hbm: { phoneX: 0.04, hbm: 1, dGpu: 0.55, dHbm: 0.55, dInt: 0.4, dSub: 0.55, pose: orbit([FX - 0.1, 1.86, FZ], 24, 12, 5.8), portrait: orbit([FX, 1.76, FZ], 24, 13, 7.6, 38), tags: ['dram', 'base', 'fan'] },
  'reticle-limit': { phoneX: 0.045, phoneBack: 1.14, reticle: 1, dSub: 0.3, pose: orbit([1.75, 0.6, 0.05], 0, 74, 13.4), portrait: orbit([1.2, 0.6, 0], 90, 70, 18.8, 38), tags: ['field', 'tiles'] },
  'cowos-l': { phoneX: 0.07, open: 1, edge: 1, dGpu: 0.45, dHbm: 0.45, dSub: 0.35, mode: 'L', pose: BARE_POSE, portrait: BARE_PORTRAIT, tags: ['lsi', 'tiv', 'rdl'] },
};
const OVERVIEW = STEPS['overview']!;

/* ───────────────────────── builder ───────────────────────── */

export function buildPackage(ctx: SceneContext): SceneInstance {
  const { scene, materials, hotspots } = ctx;
  const root = new Group();
  root.name = 'cowos';
  scene.add(root);
  const lights = addStudioLights(scene, ctx.palette);
  const looks = new Looks(ctx);
  const floor = buildFloor(ctx, 11, 0.6);
  root.add(floor.group);

  const track = <T extends { dispose(): void }>(m: T) => ctx.track(m);
  const C = (k: keyof PartColors) => (p: Palette) => partColors(p)[k];
  const white = () => new Color(1, 1, 1);
  /** A lit part: material registered with its dimming group and hotspot. */
  const lit = (group: string, hot: string, color: keyof PartColors | null, roughness: number, metalness: number, map?: Texture) => {
    const m = new MeshStandardMaterial({ roughness, metalness });
    if (map) m.map = map;
    looks.add(m, group, hot, color ? C(color) : white);
    return m;
  };
  const inst = (geo: BufferGeometry, mat: Material, n: number, parent: Group) => {
    const m = new InstancedMesh(geo, mat, Math.max(1, n));
    track({ dispose: () => m.dispose() });
    parent.add(m);
    return m;
  };
  const group = (name: string, y: number) => {
    const g = new Group();
    g.name = name;
    g.position.y = y;
    return g;
  };
  const unitBox = track(new BoxGeometry(1, 1, 1));
  const faceBox = track(topUV(new BoxGeometry(1, 1, 1), 1, 1));

  /* ───── layer 0: substrate (ABF build-up stack), BGA balls, stiffener ring, capacitors ───── */
  const subG = group('substrate', Y_SUB);
  const boardSkin = skin(ctx, 1200, 925, paintBoard({ w: SUB.w, d: SUB.d, iw: INT.w, id: INT.d }));
  // Bottom → top: solder mask, ABF, Cu, ABF, glass-fibre core, ABF, Cu, ABF (the top mask is its own plate).
  const FILMS: ['board' | 'abf' | 'abf2' | 'copper' | 'core', number][] = [
    ['board', 0.03], ['abf', 0.05], ['copper', 0.014], ['abf2', 0.05], ['core', 0.13], ['abf2', 0.05], ['copper', 0.014], ['abf', 0.05],
  ];
  const filmMat = lit('sub', 'substrate', null, 0.6, 0.05);
  const films = inst(track(plate(SUB.w, SUB.d, 1, 0.16)), filmMat, FILMS.length, subG);
  {
    let y = 0;
    FILMS.forEach(([, h], i) => {
      setMatrix(films, i, 0, y, 0, 1, h, 1);
      y += h;
    });
  }
  const board = new Mesh(track(plate(SUB.w, SUB.d, SUB.top, 0.16, 0.014)), lit('sub', 'substrate', null, 0.55, 0.05, boardSkin.tex));
  board.position.y = SUB.h - SUB.top;
  subG.add(board);

  // Only the outer rows of balls can ever be seen under the substrate.
  const rim = (x: number, z: number) => Math.abs(x) > SUB.w / 2 - 0.3 - 2.5 * BGA.pitch || Math.abs(z) > SUB.d / 2 - 0.3 - 2.5 * BGA.pitch;
  const bgaGrid = orderedGrid(-SUB.w / 2 + 0.28, SUB.w / 2 - 0.28, -SUB.d / 2 + 0.28, SUB.d / 2 - 0.28, BGA.pitch, rim);
  const bga = inst(track(new SphereGeometry(BGA.r, 12, 7)), lit('sub', 'substrate', 'solder', 0.3, 0.55), bgaGrid.pts.length, subG);
  bgaGrid.pts.forEach(([x, z], i) => setMatrix(bga, i, x, -BGA.h / 2 + 0.015, z, 1, (BGA.h + 0.03) / (2 * BGA.r), 1));

  const ringW = 0.34;
  const ring = new Mesh(
    track(plate(SUB.w - 0.12, SUB.d - 0.12, 0.13, 0.14, 0.022, { w: SUB.w - 0.12 - 2 * ringW, d: SUB.d - 0.12 - 2 * ringW, r: 0.12 })),
    lit('sub', 'substrate', 'steel', 0.36, 0.5),
  );
  ring.position.y = SUB.h;
  subG.add(ring);

  const caps: [number, number, boolean][] = [];
  for (let i = 0; i < 9; i++) for (const s of [-1, 1]) caps.push([s * 4.0, -2.24 + i * 0.56, false]);
  for (let i = 0; i < 13; i++) for (const s of [-1, 1]) caps.push([-3.36 + i * 0.56, s * 2.95, true]);
  const capBody = inst(unitBox, lit('sub', 'substrate', 'gold', 0.45, 0.1), caps.length, subG);
  const capEnds = inst(unitBox, lit('sub', 'substrate', 'solder', 0.3, 0.6), caps.length * 2, subG);
  caps.forEach(([x, z, alongX], i) => {
    const [bx, bz] = alongX ? [0.2, 0.15] : [0.15, 0.2];
    setMatrix(capBody, i, x, SUB.h + 0.066, z, bx, 0.132, bz);
    for (const s of [-1, 1])
      setMatrix(capEnds, i * 2 + (s > 0 ? 1 : 0), x + (alongX ? s * 0.125 : 0), SUB.h + 0.072, z + (alongX ? 0 : s * 0.125), alongX ? 0.06 : 0.17, 0.144, alongX ? 0.17 : 0.06);
  });

  /* ───── layer 1: C4 bumps ───── */
  const c4G = group('c4', Y_C4);
  const c4Grid = orderedGrid(-INT.w / 2 + 0.13, INT.w / 2 - 0.13, -INT.d / 2 + 0.13, INT.d / 2 - 0.13, C4.pitch);
  const c4 = inst(track(new SphereGeometry(C4.r, 9, 6)), lit('int', 'c4-bumps', 'solder', 0.3, 0.55), c4Grid.pts.length, c4G);
  c4Grid.pts.forEach(([x, z], i) => setMatrix(c4, i, x, C4.h / 2, z, 1, C4.h / (2 * C4.r), 1));
  const c4Proxy = pickProxy(new Mesh(unitBox, track(new MeshBasicMaterial())));
  c4Proxy.scale.set(INT.w, C4.h, INT.d);
  c4Proxy.position.y = C4.h / 2;
  c4G.add(c4Proxy);

  /* ───── layer 2: interposer ───── */
  const intG = group('interposer', Y_INT);
  const feet: Wiring['feet'] = [[-DIE.x, 0, DIE.w, DIE.d], [DIE.x, 0, DIE.w, DIE.d], ...HBM_XZ.map(([x, z]) => [x, z, HBM.w, HBM.d] as const)];
  const wiring: Wiring = { w: INT.w, d: INT.d, feet, bundles: BUNDLES };
  // CoWoS-L: the dense links live in the bridges; the organic layer itself only carries a few wide lines.
  const wide: Wiring = { ...wiring, bundles: [-1, 1].map((s) => ({ x: s * DIE.x, z: 0, w: 2.5, d: 1.7, axis: 'x' as const })) };
  const siSkin = skin(ctx, 1536, Math.round((1536 * INT.d) / INT.w), paintInterposer(wiring, 'S'));
  const orgSkin = skin(ctx, 1024, Math.round((1024 * INT.d) / INT.w), paintInterposer(wide, 'L'));
  const siMat = lit('int', 'interposer', null, 0.42, 0.15, siSkin.tex);
  const orgMat = lit('int', 'interposer', null, 0.6, 0.02, orgSkin.tex);
  const slab = new Mesh<BufferGeometry, MeshStandardMaterial>(track(plate(INT.w, INT.d, INT.h, 0.07, 0.014)), siMat);
  intG.add(slab);
  // The wiring layer shows as one bright line around the slab.
  let mode: Mode = 'S';
  const seamMat = new MeshStandardMaterial({ roughness: 0.4, metalness: 0.2 });
  looks.add(seamMat, 'int', 'interposer', (p) => (mode === 'S' ? p.seg['networking-optics'].clone() : partColors(p).copper));
  const seam = new Mesh(track(plate(INT.w + 0.012, INT.d + 0.012, 0.034, 0.076)), seamMat);
  seam.position.y = INT.h - 0.075;
  intG.add(seam);

  // TSVs (S) / through-interposer copper posts (L), drawn on the slab's cut faces above every C4 bump.
  const viaMat = new MeshStandardMaterial({ roughness: 0.34, metalness: 0.35 });
  looks.add(viaMat, 'int', 'tsv', (p) => {
    const c = partColors(p);
    return mode === 'S' ? c.copper : c.copper.lerp(p.seg['foundry-packaging'], 0.35).multiplyScalar(0.72);
  });
  const xs = [...new Set(c4Grid.pts.map(([x]) => Math.round(x * 1000) / 1000))].sort((a, b) => a - b);
  const zs = [...new Set(c4Grid.pts.map(([, z]) => Math.round(z * 1000) / 1000))].sort((a, b) => a - b);
  const viaXZ: [number, number][] = [];
  for (const x of xs) viaXZ.push([x, INT.d / 2 - 0.012], [x, -INT.d / 2 + 0.012]);
  for (const z of zs) viaXZ.push([INT.w / 2 - 0.012, z], [-INT.w / 2 + 0.012, z]);
  const viaH = INT.h - 0.085;
  const vias = inst(track(new CylinderGeometry(0.036, 0.036, viaH, 10, 1, true)), viaMat, viaXZ.length, intG);

  // LSI bridges (CoWoS-L), let into the organic layer under the die seam and every die–HBM edge.
  const bridgeSkin = skin(ctx, 256, 256, paintBridge);
  const lsiMat = lit('int', 'lsi-bridge', null, 0.4, 0.15, bridgeSkin.tex);
  const lsi = inst(faceBox, lsiMat, HBM_XZ.length + 2, intG);
  {
    const m = new Matrix4();
    const q = new Quaternion();
    const put = (i: number, x: number, z: number, w: number, d: number, ry: number) =>
      lsi.setMatrixAt(i, m.compose(new Vector3(x, INT.h - 0.06, z), q.setFromEuler(new Euler(0, ry, 0)), new Vector3(w, 0.136, d)));
    HBM_XZ.forEach(([x, z], i) => put(i, x, Math.sign(z) * 1.36, 0.92, 0.72, 0));
    put(HBM_XZ.length, 0, -0.56, 0.9, 0.86, Math.PI / 2);
    put(HBM_XZ.length + 1, 0, 0.56, 0.9, 0.86, Math.PI / 2);
  }

  /* ───── layer 3: micro-bumps (copper pillar + solder cap) ───── */
  const ubG = group('micro-bumps', Y_UB);
  const clear = (x: number, z: number) => !inBundle(x, z);
  const field = (cx: number, cz: number, w: number, d: number) => orderedGrid(cx - w / 2 + 0.09, cx + w / 2 - 0.09, cz - d / 2 + 0.09, cz + d / 2 - 0.09, UB.pitch, clear);
  const ubGrid = joinGrids([field(-DIE.x, 0, DIE.w, DIE.d), field(DIE.x, 0, DIE.w, DIE.d), ...HBM_XZ.map(([x, z]) => field(x, z, HBM.w, HBM.d))]);
  const ubGeo = track(new CylinderGeometry(UB.r * 0.86, UB.r, UB.h, 7, 1));
  const ubMat = lit('int', 'micro-bumps', null, 0.34, 0.3);
  ubMat.vertexColors = true;
  const ub = inst(ubGeo, ubMat, ubGrid.pts.length, ubG);
  placeGrid(ub, ubGrid, UB.h / 2);
  const ubProxy = pickProxy(new Mesh(unitBox, track(new MeshBasicMaterial())));
  ubProxy.scale.set(INT.w - 0.3, UB.h * 2, INT.d - 0.5);
  ubProxy.position.y = UB.h / 2;
  ubG.add(ubProxy);

  /* ───── layer 4: logic dies + HBM stacks ───── */
  const dieG = group('dies', Y_DIE);
  const gpuSkin = skin(ctx, 1024, 776, paintGpu);
  const gpuMat = lit('gpu', 'logic-die', null, 0.4, 0.2, gpuSkin.tex);
  const gpuGeo = track(plate(DIE.w, DIE.d, DIE.h, 0.05, 0.018));
  const logic = group('logic-dies', 0);
  const gpus = [-1, 1].map((s) => {
    const m = new Mesh(gpuGeo, gpuMat);
    m.position.x = s * DIE.x;
    if (s > 0) m.rotation.y = Math.PI; // the die-to-die strip faces the seam on both dies
    logic.add(m);
    return m;
  });
  dieG.add(logic);

  const dramSkin = skin(ctx, 480, 400, paintDram);
  const baseSkin = skin(ctx, 480, 400, paintBase);
  const hbmG = group('hbm', 0);
  dieG.add(hbmG);
  /** Stacks that share one look: DRAM dies, the darker gap filler between them and the base die. */
  const stacks = (dim: string, n: number) => ({
    dram: inst(faceBox, lit(dim, 'hbm-stack', null, 0.45, 0.12, dramSkin.tex), n * HBM.layers, hbmG),
    core: inst(unitBox, looksGap(dim), n, hbmG),
    base: inst(faceBox, lit(dim, 'hbm-stack', null, 0.45, 0.15, baseSkin.tex), n, hbmG),
  });
  const looksGap = (dim: string) =>
    looks.add(new MeshStandardMaterial({ roughness: 0.6, metalness: 0.05 }), dim, 'hbm-stack', (p) => {
      const c = partColors(p);
      return c.hbm.lerp(c.silicon, 0.72);
    });
  const rest = stacks('hbm', FOCUS);
  const fan = stacks('fan', 1);
  // Between the fanned-out dies: gold TSV pillars along the central stripe carry the stack, and short
  // solder bumps hang under every die (at full gap height they would read as scaffolding).
  const pins: [number, number, boolean][] = [];
  for (const z of [-0.4, -0.27, 0.27, 0.4]) for (let i = 0; i < 9; i++) pins.push([-0.48 + i * 0.12, z, false]);
  for (const z of [-0.09, 0.09]) for (let i = 0; i < 9; i++) pins.push([-0.48 + i * 0.12, z, true]);
  const BUMP_H = 0.034;
  const pinMat = lit('fan', 'tsv', null, 0.35, 0.35);
  const pinMesh = inst(track(new CylinderGeometry(0.02, 0.02, 1, 8, 1, true)), pinMat, pins.length * HBM.layers, hbmG);

  /* ───── reticle overlay (step 光罩極限) ───── */
  const retG = group('reticle', DIE.h + 0.012);
  const over = { transparent: true, opacity: 0, depthTest: false, depthWrite: false, side: DoubleSide };
  const goldRef = (p: Palette) => partColors(p).power;
  const retFillMat = materials.basic(goldRef, over);
  const retFill = new Mesh(track(new PlaneGeometry(DIE.w, DIE.d)), retFillMat);
  retFill.rotation.x = -Math.PI / 2;
  retFill.position.x = DIE.x;
  const retEdgeMat = materials.basic(goldRef, over);
  const frameGeo = (cx: number, w: number, d: number, t: number) => {
    const o = [[-w / 2 - t, -d / 2 - t], [w / 2 + t, -d / 2 - t], [w / 2 + t, d / 2 + t], [-w / 2 - t, d / 2 + t]] as const;
    const n = [[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]] as const;
    const g = track(new BufferGeometry());
    g.setAttribute('position', new Float32BufferAttribute([...o, ...n].flatMap(([x, z]) => [cx + x, 0, z]), 3));
    g.setIndex([0, 1, 2, 3].flatMap((k) => [k, (k + 1) % 4, 4 + ((k + 1) % 4), k, 4 + ((k + 1) % 4), 4 + k]));
    return g;
  };
  const retEdge = new Mesh(frameGeo(DIE.x, DIE.w - 0.04, DIE.d - 0.04, 0.07), retEdgeMat);
  // Stitched exposure fields: two by two cover the interposer. Dashed ribbons, drawn over the dies.
  const tileMat = materials.basic(white, over);
  const tileGeo = track(new BufferGeometry());
  {
    const fw = INT.w / 2 - 0.05;
    const fd = INT.d / 2 - 0.05;
    const t = 0.02;
    const quads: number[] = [];
    // The outline lies on the interposer, the inner cross on top of the dies.
    const low = -(DIE.h + UB.h) - 0.004;
    const quad = (x: number, z: number, hx: number, hz: number, y: number) =>
      quads.push(x - hx, y, z - hz, x + hx, y, z + hz, x + hx, y, z - hz, x - hx, y, z - hz, x - hx, y, z + hz, x + hx, y, z + hz);
    const dashes = (len: number, put: (c: number, half: number) => void) => {
      const n = Math.round(len / 0.27);
      for (let i = 0; i < n; i++) put(-len / 2 + ((i + 0.5) * len) / n, 0.085);
    };
    for (const x of [-fw, 0, fw]) dashes(2 * fd, (c, half) => quad(x, c, t, half, x ? low : 0));
    for (const z of [-fd, 0, fd]) dashes(2 * fw, (c, half) => quad(c, z, half, t, z ? low : 0));
    tileGeo.setAttribute('position', new Float32BufferAttribute(quads, 3));
  }
  const tiles = new Mesh(tileGeo, tileMat);
  tiles.renderOrder = 19;
  retFill.renderOrder = 18;
  retEdge.renderOrder = 20;
  retG.add(retFill, tiles, retEdge);
  dieG.add(retG);

  /* ───── stack ───── */
  const layers = [subG, c4G, intG, ubG, dieG];
  const stack = ctx.track(new ExplodedStack({ layers: layers.map((object) => ({ object })), gap: GAP, axis: 'y' }));
  root.add(stack.group);

  // Corner guides: thin verticals that show how the separated layers line up.
  const guidePos = new Float32Array(8 * 6);
  const guideGeo = track(new BufferGeometry());
  guideGeo.setAttribute('position', new BufferAttribute(guidePos, 3));
  const guideMat = materials.line('fg', { transparent: true, opacity: 0 });
  const guides = new LineSegments(guideGeo, guideMat);
  guides.frustumCulled = false;
  root.add(guides);

  /* ───── flows: data on the interposer, power up its cut faces and through the separated layers ───── */
  const dataPaths: FlowPath[] = [];
  const yFlow = INT.h + 0.045;
  for (const [hx, hz] of HBM_XZ) {
    const s = Math.sign(hz);
    [-0.32, -0.16, 0, 0.16, 0.32].forEach((lane, i) => {
      const a = [hx + lane, yFlow, s * 0.95] as const;
      const b = [hx + lane, yFlow, s * 1.77] as const;
      dataPaths.push({ points: i % 2 ? [a, b] : [b, a] });
    });
  }
  [-0.8, -0.48, -0.16, 0.16, 0.48, 0.8].forEach((z, i) => {
    const a = [-0.5, yFlow, z] as const;
    const b = [0.5, yFlow, z] as const;
    dataPaths.push({ points: i % 2 ? [a, b] : [b, a] });
  });
  const flow = (paths: FlowPath[], count: number, size: number, speed: number, seed: number) =>
    ctx.track(new PathFlow({ paths, count, size, sizeVariance: 0.15, speed, speedVariance: 0.15, smooth: false, fadeEnds: 0.12, theme: ctx.theme, seed }));
  const DATA_MAX = 260;
  const data = flow(dataPaths, DATA_MAX, 0.085, 0.4, 3);
  intG.add(data.object);

  const EDGE_MAX = 90;
  const zCut = INT.d / 2 + 0.036;
  const edgePaths: FlowPath[] = xs.filter((_, i) => i % 2 === 1).map((x) => ({ points: [[x, -C4.h, zCut], [x, INT.h, zCut]] }));
  for (const z of zs.filter((_, i) => i % 2 === 1)) edgePaths.push({ points: [[INT.w / 2 + 0.036, -C4.h, z], [INT.w / 2 + 0.036, INT.h, z]] });
  const edge = flow(edgePaths, EDGE_MAX, 0.07, 0.3, 9);
  intG.add(edge.object);

  const quarter = c4Grid.pts.slice(0, c4Grid.quarter);
  const nearest = (x: number, z: number) => quarter.reduce((b, p) => (Math.hypot(p[0] - x, p[1] - z) < Math.hypot(b[0] - x, b[1] - z) ? p : b), quarter[0]!);
  const powerPaths: FlowPath[] = [];
  for (const x of [-2.75, -1.7, -0.65, 0.65, 1.7, 2.75]) for (const z of [-0.8, 0.8]) {
    const [px, pz] = nearest(x, z);
    powerPaths.push({ points: [[px, 0, pz], [px, 1, pz]] });
  }
  const POWER_MAX = 200;
  const power = flow(powerPaths, POWER_MAX, 0.1, 0.45, 5);
  const powerG = new Group();
  powerG.add(power.object);
  root.add(powerG);

  /* ───── call-outs ───── */
  const tags = new Callouts(ctx, 24);
  root.add(tags.lines);
  const LAYER_MID = [SUB.h / 2, C4.h / 2, INT.h / 2, UB.h / 2, DIE.h / 2];
  const LAYER_HOT = ['substrate', 'c4-bumps', 'interposer', 'micro-bumps', 'logic-die'];
  const layerText = (i: number) => ['ABF 載板＋錫球', 'C4 凸塊', mode === 'S' ? '矽中介層' : 'RDL 中介層', '微凸塊', 'GPU＋HBM'][i]!;
  const EDGE_X = [SUB.w / 2, INT.w / 2 - 0.1, INT.w / 2, DIE.x + DIE.w / 2 - 0.08, DIE.x + DIE.w / 2];
  const EDGE_Z = [SUB.d / 2, INT.d / 2 - 0.1, INT.d / 2, HBM.z + HBM.d / 2 - 0.1, HBM.z + HBM.d / 2];
  type Tag = Omit<CalloutSpec, 'from' | 'to'> & { g: Group; wide: Pick<CalloutSpec, 'from' | 'to' | 'align' | 'offset'>; tall?: Partial<CalloutSpec>; phone?: Partial<CalloutSpec>; short?: string };
  const top = DIE.h;
  const side = { align: 'right', offset: [-6, 0] } as const;
  const TAGS: Record<string, Tag> = {
    gpu: { g: dieG, text: 'GPU 晶粒 ×2', kind: 'strong', hotspot: 'logic-die', wide: { from: [-DIE.x, top, -0.6], to: [-DIE.x, top + 1.7, -0.6], align: 'above', offset: [0, 7] }, phone: { from: [-DIE.x - 0.7, top, -0.6], to: [-DIE.x - 0.7, top + 1.05, -0.6] } },
    hbm: { g: dieG, text: 'HBM ×8', kind: 'strong', hotspot: 'hbm-stack', wide: { from: [HBM_XZ[3]![0], top, -HBM.z], to: [HBM_XZ[3]![0], top + 1.1, -HBM.z], align: 'above', offset: [0, 7] }, tall: { from: [HBM_XZ[4]![0], top, HBM.z], to: [HBM_XZ[4]![0], top + 1.0, HBM.z] } },
    inter: { g: intG, text: '中介層', hotspot: 'interposer', wide: { from: [INT.w / 2, INT.h / 2, 0.4], to: [SUB.w / 2 + 0.75, INT.h / 2, 0.4], ...side } },
    sub: { g: subG, text: 'ABF 載板', hotspot: 'substrate', wide: { from: [SUB.w / 2, SUB.h / 2, 2.2], to: [SUB.w / 2 + 0.6, SUB.h / 2, 2.2], ...side } },
    wires: { g: intG, text: '細線路：傳資料', short: '細線路', kind: 'strong', hotspot: 'interposer', wide: { from: [HBM_XZ[3]![0], INT.h, -1.36], to: [HBM_XZ[3]![0], INT.h + 1.5, -1.36], align: 'above', offset: [0, 7] } },
    tsv: { g: intG, text: '矽穿孔：送電力', short: '矽穿孔', kind: 'strong', hotspot: 'tsv', wide: { from: [INT.w / 2, 0.1, 1.75], to: [SUB.w / 2 + 0.5, 0.1, 1.75], ...side }, tall: { from: [2.6, 0.1, INT.d / 2], to: [2.6, 0.1, SUB.d / 2 + 0.45], align: 'below', offset: [0, -7] } },
    slab: { g: intG, text: '整片矽中介層', short: '矽中介層', hotspot: 'interposer', wide: { from: [INT.w / 2, INT.h / 2, -0.9], to: [SUB.w / 2 + 0.5, INT.h / 2, -0.9], ...side }, tall: { from: [INT.w / 2, INT.h / 2, 1.6], to: [SUB.w / 2 + 0.25, INT.h / 2, 1.9], align: 'below', offset: [16, -7] } },
    lsi: { g: intG, text: 'LSI 局部矽橋', kind: 'strong', hotspot: 'lsi-bridge', wide: { from: [HBM_XZ[3]![0], INT.h, -1.36], to: [HBM_XZ[3]![0], INT.h + 1.5, -1.36], align: 'above', offset: [0, 7] } },
    tiv: { g: intG, text: '銅柱：送電力', short: 'TIV 銅柱', kind: 'strong', hotspot: 'tsv', wide: { from: [INT.w / 2, 0.1, 1.75], to: [SUB.w / 2 + 0.5, 0.1, 1.75], ...side }, tall: { from: [2.6, 0.1, INT.d / 2], to: [2.6, 0.1, SUB.d / 2 + 0.45], align: 'below', offset: [0, -7] } },
    rdl: { g: intG, text: '有機 RDL 中介層', short: 'RDL 層', hotspot: 'interposer', wide: { from: [INT.w / 2, INT.h / 2, -0.9], to: [SUB.w / 2 + 0.5, INT.h / 2, -0.9], ...side }, tall: { from: [INT.w / 2, INT.h / 2, 1.6], to: [SUB.w / 2 + 0.25, INT.h / 2, 1.9], align: 'below', offset: [16, -7] } },
    dram: { g: dieG, text: 'DRAM 晶粒 ×12', short: 'DRAM ×12', kind: 'strong', hotspot: 'hbm-stack', wide: { from: [FX + HBM.w / 2, 1.5, FZ], to: [FX + HBM.w / 2 + 0.45, 1.5, FZ], ...side }, tall: { from: [FX, 1.76, FZ], to: [FX, 2.05, FZ], align: 'above', offset: [0, 7] } },
    base: { g: dieG, text: '基底晶粒', hotspot: 'hbm-stack', wide: { from: [FX + HBM.w / 2, HBM.base / 2, FZ], to: [FX + HBM.w / 2 + 0.45, HBM.base / 2, FZ], ...side } },
    fan: { g: dieG, text: 'TSV 與微凸塊', hotspot: 'tsv', wide: { from: [FX - HBM.w / 2, 1.5, FZ], to: [FX - HBM.w / 2 - 0.45, 1.5, FZ], align: 'left', offset: [6, 0] }, tall: { from: [FX - HBM.w / 2, 1.2, FZ], to: [FX - HBM.w / 2 - 0.2, 1.2, FZ] } },
    field: { g: dieG, text: '1 個曝光場：26 × 33 毫米', short: '26 × 33 毫米', kind: 'strong', hotspot: 'reticle-limit', wide: { from: [DIE.x + DIE.w / 2 + 0.05, top, -0.5], to: [SUB.w / 2 + 0.35, top, -0.5], ...side }, tall: { from: [DIE.x + DIE.w / 2, top, 0], to: [SUB.w / 2 + 0.35, top, 0], align: 'below', offset: [0, -7] } },
    tiles: { g: dieG, text: '中介層約 4 個曝光場', short: '約 4 個曝光場', hotspot: 'reticle-limit', wide: { from: [INT.w / 2 - 0.05, top, 1.5], to: [SUB.w / 2 + 0.35, top, 1.5], ...side }, tall: { from: [-INT.w / 2 + 0.05, 0, 0], to: [-SUB.w / 2 - 0.35, 0, 0], align: 'above', offset: [0, 7] } },
  };
  layers.forEach((g, i) => {
    TAGS[`l${i}`] = {
      g,
      text: layerText(i),
      ...(i === 0 ? { short: 'ABF 載板' } : {}),
      hotspot: LAYER_HOT[i]!,
      wide: { from: [EDGE_X[i]! + 0.03, LAYER_MID[i]!, 0], to: [SUB.w / 2 + 0.75, LAYER_MID[i]!, 0], ...side },
      tall: { from: [0, LAYER_MID[i]!, -EDGE_Z[i]! - 0.03], to: [0, LAYER_MID[i]!, i === 4 ? -EDGE_Z[4]! - 0.7 : -SUB.d / 2 - 0.3], align: 'right', offset: [-6, (2 - i) * 4] },
      // Small stages: spread the column a little, so neighbouring names never collide.
      phone: { offset: [-6, (2 - i) * 5] },
    };
  });
  Object.entries(TAGS).forEach(([id, t], i) => tags.add(id, t.g, { text: t.text, ...(t.kind ? { kind: t.kind } : {}), ...(t.hotspot ? { hotspot: t.hotspot } : {}), ...t.wide }, 40 - i * 0.1));
  ctx.labels.setMax(18);
  let portrait = ctx.size.portrait;
  let compact = isCompact(ctx);
  const placeTags = () => {
    for (const [id, t] of Object.entries(TAGS))
      tags.set(id, { ...t.wide, ...(portrait ? t.tall : compact ? t.phone : {}), text: (compact || portrait) && t.short ? t.short : t.text });
  };

  /* ───── state ───── */
  const now: State = { ...REST };
  let stepId = 'overview';
  const shadowless = [bga, ub, pinMesh, vias];

  const placeVias = () => {
    const k = mode === 'S' ? 1 : 1.45;
    viaXZ.forEach(([x, z], i) => setMatrix(vias, i, x, viaH / 2, z, k, 1, k));
    vias.instanceMatrix.needsUpdate = true;
  };

  const placeStacks = () => {
    const lift = now.open * OFF;
    const gone = now.open > 0.98;
    HBM_XZ.forEach(([x, z], s) => {
      const focus = s === FOCUS;
      const set = focus ? fan : rest;
      const row = focus ? 0 : s;
      const right = x > 0;
      const k = right && gone ? 0 : 1;
      const y0 = right ? lift : 0;
      const g = focus ? now.hbm * FAN : 0;
      const core = g > 0.002 ? 0 : k; // the gap filler cannot stretch with the fanned-out dies
      setMatrix(set.base, row, x, y0 + HBM.base / 2, z, HBM.w * k, HBM.base * k, HBM.d * k);
      setMatrix(set.core, row, x, y0 + (HBM.base + DIE.h) / 2, z, (HBM.w - 0.05) * core, (DIE.h - HBM.base - 0.012) * core, (HBM.d - 0.05) * core);
      for (let i = 0; i < HBM.layers; i++) {
        const y = y0 + HBM.base + i * DRAM_H + (i + 1) * g;
        const h = DRAM_H * (i === HBM.layers - 1 ? 1 : lerp(0.66, 1, focus ? now.hbm : 0));
        setMatrix(set.dram, row * HBM.layers + i, x, y + DRAM_H - h / 2, z, (HBM.w - 0.02) * k, h * k, (HBM.d - 0.02) * k);
      }
    });
    const gap = now.hbm * FAN;
    pinMesh.visible = now.hbm > 0.02;
    pins.forEach(([x, z, tsv], n) => {
      for (let i = 0; i < HBM.layers; i++) {
        const bottom = HBM.base + i * DRAM_H + i * now.hbm * FAN;
        const h = tsv ? gap : Math.min(gap, BUMP_H);
        setMatrix(pinMesh, n * HBM.layers + i, FX + x, bottom + gap - h / 2, FZ + z, tsv ? 1.35 : 1.3, h, tsv ? 1.35 : 1.3);
      }
    });
    for (const m of [rest.base, rest.core, rest.dram, fan.base, fan.core, fan.dram, pinMesh]) {
      m.instanceMatrix.needsUpdate = true;
      m.computeBoundingSphere();
    }
    gpus[1]!.position.y = lift;
    gpus[1]!.visible = !gone;
  };

  const tierCounts = () => {
    bga.count = tierCount(bgaGrid, ctx.tier);
    c4.count = tierCount(c4Grid, ctx.tier);
    ub.count = tierCount(ubGrid, ctx.tier);
    data.setCount(scaleCount(DATA_MAX, ctx.tier, 80));
    edge.setCount(scaleCount(EDGE_MAX, ctx.tier, 30));
    power.setCount(scaleCount(POWER_MAX, ctx.tier, 24));
  };

  const applyExplode = () => {
    stack.set(now.explode);
    const y = (g: Group) => g.position.y;
    // Power columns span the substrate top → the die bottoms.
    const y0 = y(subG) + SUB.h;
    const y1 = y(dieG);
    powerG.position.y = y0;
    powerG.scale.y = Math.max(0.01, y1 - y0);
    const apart = smooth(0.2, 0.6, now.explode) * (1 - now.open);
    power.object.visible = apart > 0.01;
    power.setOpacity(apart);
    const cx = INT.w / 2 - 0.02;
    const cz = INT.d / 2 - 0.02;
    const ex = DIE.x + HBM.dx + HBM.w / 2 - 0.02;
    const ez = HBM.z + HBM.d / 2 - 0.02;
    let k = 0;
    for (const sx of [-1, 1])
      for (const sz of [-1, 1]) {
        guidePos.set([sx * cx, y0, sz * cz, sx * cx, y(intG), sz * cz], k);
        guidePos.set([sx * ex, y(intG) + INT.h, sz * ez, sx * ex, y1, sz * ez], k + 6);
        k += 12;
      }
    guideGeo.getAttribute('position').needsUpdate = true;
    guideMat.opacity = apart * 0.45;
    guides.visible = apart > 0.01;
    panel.setValue(now.explode);
    root.updateMatrixWorld(true);
  };

  /** Write the whole state vector to the scene. */
  const apply = () => {
    applyExplode();
    placeStacks();
    data.setOpacity(now.data);
    edge.setOpacity(now.edge);
    edge.object.visible = now.edge > 0.01;
    retG.visible = now.reticle > 0.01;
    retFillMat.opacity = now.reticle * 0.08;
    retEdgeMat.opacity = now.reticle;
    tileMat.opacity = now.reticle;
    looks.dim('gpu', now.dGpu);
    looks.dim('hbm', now.dHbm);
    looks.dim('fan', now.hbm > 0 ? now.dHbm * (1 - now.hbm) : now.dHbm);
    looks.dim('int', now.dInt);
    looks.dim('sub', now.dSub);
    looks.paint();
  };

  const applyMode = () => {
    slab.material = mode === 'S' ? siMat : orgMat;
    lsi.visible = mode === 'L';
    placeVias();
    TAGS['l2']!.text = layerText(2);
    tags.set('l2', { text: layerText(2) });
    panel.setToggle(mode);
    looks.paint();
  };

  let tw: { cancel(): void } | null = null;
  const target: State = { ...REST };
  const go = (to: Partial<State>, duration = 900) => {
    tw?.cancel();
    Object.assign(target, REST, to);
    const from = { ...now };
    tw = ctx.tween.run(
      (k) => {
        for (const f of Object.keys(REST) as (keyof State)[]) now[f] = lerp(from[f], target[f], k);
        apply();
      },
      { duration, ease: 'cubicInOut' },
    );
  };

  const setMode = (m: Mode) => {
    if (m === mode) return;
    mode = m;
    applyMode();
    const s = STEPS[stepId];
    if (s?.open) tags.show((m === 'S' ? STEPS['interposer'] : STEPS['cowos-l'])!.tags);
    ctx.announce(m === 'S' ? '已切換為 CoWoS-S：整片矽中介層' : '已切換為 CoWoS-L：RDL 中介層加局部矽橋');
  };

  /** `turned`: the reader has moved the camera since the last step. `stepped`: the camera stands back for the exploded view. */
  let turned = false;
  let stepped = false;
  const onTurn = () => {
    turned = true;
  };
  ctx.controls?.addEventListener('start', onTurn);

  /* ───── panel ───── */
  const panel = createPanel({
    stage: ctx.stage,
    signal: ctx.signal,
    label: '拆解',
    aria: '封裝拆解程度',
    valueText: (x) => (x < 0.05 ? '組合' : x > 0.95 ? '完全拆解' : `拆解 ${Math.round(x * 100)}%`),
    value: 0,
    onInput: (x) => {
      tw?.cancel();
      // Pulling the layers apart also puts the step's own staging (fan-out, frame, dimming) away again.
      const k = 1 - smooth(0, 0.3, x);
      Object.assign(now, target, { explode: x });
      for (const f of ['hbm', 'reticle', 'dGpu', 'dHbm', 'dInt', 'dSub'] as const) now[f] = target[f] * k;
      apply();
      // Past halfway the layers are far enough apart to be named one by one.
      const step = stepId === 'layers' ? OVERVIEW : STEPS[stepId] ?? OVERVIEW;
      const own = now.open ? STEPS[mode === 'S' ? 'interposer' : 'cowos-l']!.tags : step.tags;
      const names = STEPS['layers']!.tags;
      tags.show(x > 0.45 ? (now.open ? names.slice(0, 4) : names) : now.open || x <= 0.02 ? own : ['gpu', 'hbm']);
      // Step back so the raised layers stay in the frame, unless the reader has turned the view.
      if (!turned && (stepped ? x < 0.2 : x > 0.3)) {
        stepped = !stepped;
        moveCamera(poseFor(stepped ? STEPS['layers']! : step));
      }
    },
    toggle: {
      aria: '中介層類型',
      options: [
        { id: 'S', label: 'CoWoS-S' },
        { id: 'L', label: 'CoWoS-L' },
      ],
      value: mode,
      onChange: (id) => setMode(id === 'L' ? 'L' : 'S'),
    },
  });

  /* ───── palette ───── */
  const applyPalette = (p: Palette) => {
    const c = partColors(p);
    lights.apply(p);
    dampRim(lights);
    floor.apply(p);
    for (const s of [boardSkin, siSkin, orgSkin, bridgeSkin, gpuSkin, dramSkin, baseSkin]) s.paint(p);
    FILMS.forEach(([k], i) => films.setColorAt(i, c[k]));
    pins.forEach(([, , tsv], n) => {
      for (let i = 0; i < HBM.layers; i++) pinMesh.setColorAt(n * HBM.layers + i, tsv ? c.gold : c.solder);
    });
    tint(ubGeo, (_y, up) => (up > 0.5 ? c.solder : c.copper));
    for (const m of [films, pinMesh]) if (m.instanceColor) m.instanceColor.needsUpdate = true;
    for (const [f, col] of [[data, c.data], [edge, c.power], [power, c.power]] as const) {
      f.recolor(() => col);
      f.setTheme('light'); // solid dots on both themes: they run over lit parts, where a glow bleaches to white
    }
    tags.swatch('gpu', p.css['seg-ai-accelerators'] ?? '');
    tags.swatch('hbm', p.css['seg-memory-storage'] ?? '');
    apply();
  };

  /* ───── hotspots ───── */
  const cardFor = (id: string): CardContent | null => {
    const c = CARDS[id];
    if (!c) return null;
    const body = id === 'interposer' ? (mode === 'S' ? c.bodyS ?? c.body : c.bodyL ?? c.body) : c.body;
    const out: CardContent = { title: c.title, body };
    if (c.subtitle) out.subtitle = c.subtitle;
    if (c.items) out.items = c.items;
    if (c.href) out.href = c.href;
    if (c.linkLabel) out.linkLabel = c.linkLabel;
    if (c.swatch) out.swatch = ctx.palette.css[c.swatch] ?? '';
    return out;
  };
  const reg = (id: string, spec: Parameters<typeof hotspots.register>[1]) =>
    hotspots.register(id, { card: () => cardFor(id), onHighlight: (on) => looks.heat(id, on), ...spec });
  /** Lift the right-hand dies off when a covered part (interposer, vias, bridges) is picked from the list. */
  const bare = (m?: Mode) => (source: string) => {
    if (m) setMode(m);
    if (source === 'pointer' || source === 'touch' || now.open > 0.5) return;
    const s = STEPS[mode === 'S' ? 'interposer' : 'cowos-l']!;
    const { pose: _pose, portrait: _portrait, phoneX: _x, phoneBack: _b, mode: _mode, tags: ids, ...st } = s;
    go(st);
    tags.show(ids);
  };
  reg('logic-die', { object: logic });
  reg('hbm-stack', { object: hbmG, anchor: new Vector3(FX, Y_DIE + DIE.h, FZ) });
  reg('micro-bumps', { object: ubProxy });
  reg('interposer', { object: slab, onSelect: bare(), pose: BARE_POSE });
  reg('tsv', { object: vias, onSelect: bare(), pose: BARE_POSE, anchor: new Vector3(xs[17]!, Y_INT, INT.d / 2) });
  reg('lsi-bridge', { object: lsi, onSelect: bare('L'), pose: BARE_POSE });
  reg('c4-bumps', { object: c4Proxy });
  reg('substrate', { object: board, anchor: new Vector3(SUB.w / 2 - 1, Y_SUB + SUB.h, SUB.d / 2 - 0.6) });
  ctx.picker.add(films, { id: 'substrate' });
  reg('reticle-limit', {
    anchor: new Vector3(DIE.x, Y_DIE + DIE.h, 0),
    onHighlight: (on) => {
      if (stepId === 'reticle-limit') return;
      now.reticle = target.reticle = on ? 1 : 0;
      apply();
    },
  });
  reg('hybrid-bonding', {
    onSelect: () => {
      switchVariant(ctx, 'soic', 'hybrid-bonding');
      return true;
    },
  });

  /* ───── steps ───── */
  // Camera tweens do not cancel each other: keep ours so a newer move (or a resize) replaces it.
  let camTween: { cancel(): void } | null = null;
  const moveCamera = (pose: CameraPose, opts?: { duration: number }) => {
    camTween?.cancel();
    camTween = ctx.setPose(pose, opts);
  };
  const poseFor = (s: Step): CameraPose => {
    if (portrait) return s.pose && !s.portrait ? s.pose : exact(ctx, s.portrait ?? ctx.homePose);
    const p = s.pose ?? ctx.homePose;
    return compact ? pan(p, s.phoneX ?? 0, 0.09, s.phoneBack) : p;
  };
  const showStep = (id: string) => {
    stepId = id;
    turned = false;
    stepped = id === 'layers';
    const s = STEPS[id] ?? OVERVIEW;
    const { pose: _pose, portrait: _portrait, phoneX: _x, phoneBack: _b, mode: m, tags: ids, ...st } = s;
    if (m) mode = m;
    applyMode();
    go(st);
    tags.show(ids);
    moveCamera(poseFor(s));
  };

  /* ───── initial state ───── */
  placeTags();
  tierCounts();
  applyMode();
  applyPalette(ctx.palette);
  for (const f of [data, edge, power]) f.setReduced(!ctx.animate);

  const pending = takePending();
  let pendingTimer = 0;

  return {
    update(_dt, t) {
      for (const f of [data, edge, power]) f.update(t);
      return tags.update();
    },
    setStep(_i, step) {
      // The studio turns shadows on for every opaque part; the tiniest ones only cost triangles.
      for (const m of shadowless) m.castShadow = false;
      showStep(step?.id ?? 'overview');
      if (pending && !pendingTimer)
        pendingTimer = window.setTimeout(() => {
          hotspots.focus(pending, 'command');
          hotspots.select(pending, 'command');
        }, 0);
    },
    onMotion(animate) {
      for (const f of [data, edge, power]) f.setReduced(!animate);
    },
    onQuality() {
      tierCounts();
      ctx.invalidate();
    },
    onPalette(p) {
      applyPalette(p);
    },
    onResize(size) {
      if (size.portrait === portrait && isCompact(ctx) === compact) return;
      portrait = size.portrait;
      compact = isCompact(ctx);
      placeTags();
      // Re-frame the current step for the new orientation (this also stops a camera move still
      // heading for the old orientation's pose, which would otherwise override the host's reset).
      moveCamera(poseFor((stepped ? STEPS['layers'] : STEPS[stepId]) ?? OVERVIEW), { duration: 0 });
    },
    dispose() {
      clearTimeout(pendingTimer);
      tw?.cancel();
      camTween?.cancel();
      ctx.controls?.removeEventListener('start', onTurn);
      looks.dispose();
      panel.remove();
      root.removeFromParent();
    },
  };
}
