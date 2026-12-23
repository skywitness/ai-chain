/**
 * gpu-scale · variant `chip` — 從晶片到叢集, one continuous world at true relative scale (metres).
 *
 * Two back-to-back rows of cabinets (CDU · 4 × NVL72 · network rack) share a hot aisle. The hero
 * NVL72 rack is rolled out of the front row into the cold aisle, and one compute tray is pulled out
 * at table height with its lid off (tray.ts): two superchip boards (1 CPU + 2 GPUs each) under cold
 * plates and coolant hoses. Steps zoom package → board → tray → rack → pod; on the package step the
 * hero GPU's cold plate opens like a lid over 2 compute dies and 8 HBM stacks; on the board step the
 * plates of that board are off, so the chips and the C2C traces show; on the rack step the tray goes
 * back in and the tray bodies turn into tinted glass, so the rear NVLink spine, busbar and manifolds
 * read through them; on the pod step the rack rolls back into its row. Each level has its own
 * PathFlow (HBM traffic, NVLink-C2C, coolant, rack NVLink, scale-out optics).
 * Reduced motion: static dotted flows, cuts between poses.
 */
import { Color, Group, Mesh, MeshStandardMaterial, Object3D, PlaneGeometry, type Vector3 } from 'three';
import { addStudioLights } from '../../core/lights';
import { scaleCount } from '../../core/quality';
import type { CameraPose, LabelHandle, Palette, SceneInstance, Tween } from '../../core/types';
import { PathFlow, type FlowPath } from '../../kit/PathFlow';
import {
  Highlighter,
  Painted,
  Parts,
  T,
  WHITE,
  bx,
  crossHotspots,
  cyl,
  dk,
  floor,
  focusShadow,
  frontAtlas,
  frontBox,
  hotspot,
  mat,
  orbit,
  pickBox,
  pipe,
  placeLabels,
  shade,
  stepCamera,
  v3,
  zoomPose,
  type Align,
  type Ctx,
  type PlacedLabel,
  type PortraitPlace,
  type Tone,
} from './kit';
import { DEPTH, FRONT_Z, RACK, REAR, SLOTS, TRAY_W, U, addBodies, addCdu, addEdges, addFrame, addFronts, addHandles, addSpine, slotY } from './rack.model';
import { BOARD, BOARD_X, CPU_Z, GPU_DX, GPU_Z, HBM_AT, HERO_GPU, PCB_Y, PK, PLATE_Y, TRAY, buildTray, coolantPath } from './tray';

/* ───────────────────────── layout ───────────────────────── */

const COLS = [-1.55, -0.93, -0.31, 0.31, 0.93, 1.55];
const COL_KIND = ['cdu', 'nvl', 'nvl', 'nvl', 'nvl', 'net'] as const;
const ROW_Z = 1.1;
const HERO_COL = 2;
const HERO_SLOT = 25;
const PULL = 0.88; // full-extension rails: the whole tray is out of the rack
const ROLL = 1.35; // the hero rack rolled out of its row into the cold aisle
const LADDER_Y = 2.3; // overhead cable trays
const PIPE_Y = 2.42; // overhead coolant pipes

const HX = COLS[HERO_COL]!;
const TY = slotY(HERO_SLOT) - U / 2 + 0.002;
const TZ = FRONT_Z - TRAY.d / 2;
/** World position of a rack-local / tray-local point while the rack is rolled out and the tray pulled. */
const rackW = (x: number, y: number, z: number): [number, number, number] => [HX + x, y, ROW_Z + ROLL + z];
const trayW = (x: number, y: number, z: number, pull = 1) => rackW(x, TY + y, TZ + PULL * pull + z);
/** On the board step the tray slides further out, so no rack front shows under the board. */
const FAR = 1.5;
const DIE_TOP = PCB_Y + PK.sub + PK.int + PK.die;
const HBM_TOP = PCB_Y + PK.sub + PK.int + PK.hbm;

const LEVEL: Record<string, number> = { overview: 0, package: 1, superchip: 2, tray: 3, rack: 4, pod: 5 };

const POSES: readonly CameraPose[] = [
  orbit([0.42, 1.24, 1.95], 29, 23, 6.7),
  orbit(trayW(HERO_GPU.x + 0.001, HBM_TOP, HERO_GPU.z - 0.0085), 12, 52, 0.158),
  orbit(trayW(BOARD_X[0] + 0.012, 0.004, (BOARD.z0 + BOARD.z1) / 2 + 0.004, FAR), -86, 60, 0.6),
  orbit(trayW(0.03, 0.0, 0.03), 34, 40, 1.72),
  orbit(rackW(0.0, 1.03, -0.05), 47, 10, 4.7),
  orbit([0.1, 0.8, 0.25], 30, 27, 8.3),
];
/** Portrait (4:5) framings. */
const PORTRAIT: readonly (CameraPose | null)[] = [
  null,
  zoomPose(POSES[1]!, 1.5),
  orbit(trayW(BOARD_X[0], 0.004, (BOARD.z0 + BOARD.z1) / 2, FAR), -8, 56, 1.05),
  zoomPose(POSES[3]!, 1.32),
  zoomPose(POSES[4]!, 1.0),
  zoomPose(POSES[5]!, 1.22),
];

export const CHIP_CAMERA = {
  ...POSES[0]!,
  fov: 30,
  near: 0.01,
  far: 60,
  minDistance: 0.09,
  maxDistance: 14,
  minPolar: 0.12,
  maxPolar: 1.5,
  portrait: { ...orbit([-0.42, 1.0, 1.9], 28, 22, 6.4), fov: 34 },
};
/** What each step's shadow map covers: centre and half-width. */
const SHADOW: readonly (readonly [[number, number, number], number])[] = [
  [[0, 0.9, 0.9], 3.6],
  [trayW(HERO_GPU.x, 0, HERO_GPU.z), 0.16],
  [trayW(0, 0, -0.1, FAR), 0.42],
  [trayW(0, 0, 0), 0.8],
  [rackW(0, 1, 0), 1.9],
  [[0, 0.9, 0], 3.4],
];

/* ───────────────────────── build ───────────────────────── */

export function buildChip(ctx: Ctx): SceneInstance {
  const { scene, labels } = ctx;
  const root = new Group();
  root.name = 'gpu-scale-chip';
  scene.add(root);
  const lights = addStudioLights(scene, ctx.palette);
  const hl = new Highlighter(ctx, { 'nvl72-rack': ['hero'] });
  const fl = floor(ctx, 7, 0.6, 0.001);
  root.add(fl.object);
  const rig = new Group(); // the hero rack, rack-local coordinates (rolls in and out)
  rig.name = 'hero-rig';
  root.add(rig);
  const put = (part: Painted, parent: Object3D = root) => {
    hl.add(part);
    parent.add(part.mesh);
    return part;
  };

  const atlas = frontAtlas(ctx);
  const solidMat = () => ctx.track(new MeshStandardMaterial({ vertexColors: true, roughness: 0.5, metalness: 0.12 }));
  const frontMat = () => ctx.track(new MeshStandardMaterial({ vertexColors: true, map: atlas.tex, roughness: 0.55, metalness: 0.05 }));
  // Context (everything but the hero rack) has its own materials, so a step can fade it.
  const ctxMats = [solidMat(), frontMat()] as const;
  const heroMats = [solidMat(), frontMat()] as const;

  /* ───────── rows of cabinets ───────── */
  const place = (kind: (typeof COL_KIND)[number]) =>
    [1, -1].flatMap((row) => COLS.flatMap((x, i) => (COL_KIND[i] === kind && !(row === 1 && i === HERO_COL) ? [mat(x, 0, row * ROW_Z, 1, 1, 1, row === 1 ? 0 : Math.PI)] : [])));
  const spine = { bus: [slotY(33), slotY(1)], cart: [slotY(30), slotY(4)], man: [0.3, 1.86] } as const;
  {
    const solid = new Parts();
    addFrame(solid, 'nvl72-rack', true);
    addBodies(solid, SLOTS);
    addSpine(solid, { ...spine, taps: [] });
    put(new Painted(ctx, solid, { at: place('nvl'), share: ctxMats[0] }));
    const fronts = new Parts();
    addFronts(fronts, SLOTS);
    put(new Painted(ctx, fronts, { at: place('nvl'), share: ctxMats[1] }));

    const net = new Parts();
    addFrame(net, 'ai-pod', true);
    const netFronts = new Parts();
    for (let s = 2; s <= 38; s += 3) {
      net.add(shade(T.ink, 0.12), 'ai-pod', bx(TRAY_W - 0.02, 2 * U - 0.006, 0.6, 0, slotY(s, 2), FRONT_Z - 0.3));
      netFronts.add(T.white, 'ai-pod', frontBox('net', TRAY_W, 2 * U - 0.006, 0.014).translate(0, slotY(s, 2), FRONT_Z));
    }
    put(new Painted(ctx, net, { at: place('net'), share: ctxMats[0] }));
    put(new Painted(ctx, netFronts, { at: place('net'), share: ctxMats[1] }));

    const cdu = new Parts();
    addCdu(cdu, RACK.w - 0.02, RACK.h - 0.02, RACK.d - 0.04);
    put(new Painted(ctx, cdu, { at: place('cdu'), share: ctxMats[0] }));
  }

  /* ───────── overhead: fibre in cable trays, coolant pipes with drops to every rack ───────── */
  const over = new Parts();
  const FIBRE = [-0.075, -0.045, -0.015, 0.015, 0.045, 0.075];
  const netX = COLS[5]!;
  for (const row of [1, -1]) {
    const z = row * (ROW_Z + 0.2);
    const [x0, x1] = [COLS[1]! - 0.28, netX + 0.2];
    for (const dz of [-0.13, 0.13]) over.add(T.steel, 'ai-pod', bx(x1 - x0, 0.03, 0.012, (x0 + x1) / 2, LADDER_Y, z + dz));
    for (let x = x0 + 0.06; x < x1; x += 0.16) over.add(T.steel, 'ai-pod', bx(0.02, 0.008, 0.26, x, LADDER_Y - 0.01, z));
    for (const x of COLS.slice(1)) for (const dz of [-0.12, 0.12]) over.add(T.ink, 'ai-pod', bx(0.014, LADDER_Y - RACK.h, 0.014, x - 0.2, (LADDER_Y + RACK.h) / 2, z + dz));
    // One yellow fibre bundle per rack, running to the network rack.
    COLS.slice(1, 5).forEach((x, i) => {
      const dz = FIBRE[i + 1]!;
      over.add(shade(T.data, i % 2 ? 0 : -0.12), 'ai-pod', pipe([v3(x + 0.1, RACK.h - 0.01, z + dz), v3(x + 0.1, LADDER_Y + 0.014, z + dz), v3(netX - 0.1 + i * 0.05, LADDER_Y + 0.014, z + dz), v3(netX - 0.1 + i * 0.05, RACK.h - 0.01, z + dz)], 0.0125, 0.07, 7, 4));
    });
    // Coolant: supply and return along the back of the row, a drop to each manifold.
    ([
      [T.cold, 0, -1],
      [T.hot, 0.085, 1],
    ] as const).forEach(([tone, dz, side]) => {
      const zp = row * (ROW_Z - RACK.d / 2 + 0.12 + dz);
      const cx = COLS[0]! + side * 0.12;
      over.add(tone, 'liquid-cooling', pipe([v3(cx, RACK.h - 0.05, zp), v3(cx, PIPE_Y, zp), v3(COLS[4]! + 0.3, PIPE_Y, zp)], 0.03, 0.09, 12, 5));
      over.add(T.metal, 'liquid-cooling', cyl(0.036, 0.03, COLS[4]! + 0.3, PIPE_Y, zp, 'x', 12));
      for (const x of COLS.slice(1, 5)) {
        const mx = x + side * 0.24;
        over.add(tone, 'liquid-cooling', cyl(0.017, PIPE_Y - RACK.h + 0.03, mx, (PIPE_Y + RACK.h - 0.03) / 2, zp, 'y', 10));
        over.add(T.metal, 'liquid-cooling', cyl(0.026, 0.03, mx, RACK.h + 0.015, zp, 'y', 10));
      }
    });
  }
  // The bridge that joins the two rows at the network racks.
  const bridge = ROW_Z + 0.2;
  for (const dx of [-0.13, 0.13]) over.add(T.steel, 'ai-pod', bx(0.012, 0.03, bridge * 2, netX + dx, LADDER_Y, 0));
  for (let z = -bridge + 0.1; z < bridge; z += 0.16) over.add(T.steel, 'ai-pod', bx(0.26, 0.008, 0.02, netX, LADDER_Y - 0.01, z));
  for (const dx of FIBRE.slice(1, 5)) over.add(shade(T.data, dx > 0 ? 0 : -0.12), 'ai-pod', cyl(0.0125, bridge * 2 - 0.1, netX + dx, LADDER_Y + 0.036, 0, 'z', 7));
  put(new Painted(ctx, over, { share: ctxMats[0] }));

  /* ───────── hero rack ───────── */
  const others = SLOTS.filter((s) => s.slot !== HERO_SLOT);
  const own25 = SLOTS.filter((s) => s.slot === HERO_SLOT);
  const taps = SLOTS.filter((s) => s.kind === 'compute' || s.kind === 'switch').map((s) => slotY(s.slot));
  const frame = new Parts();
  addFrame(frame, 'hero', false);
  addSpine(frame, { ...spine, taps });
  addHandles(frame, others);
  put(new Painted(ctx, frame, { share: heroMats[0] }), rig);
  const fronts = new Parts();
  addFronts(fronts, others);
  put(new Painted(ctx, fronts, { share: heroMats[1] }), rig);
  const bodies = new Parts();
  addBodies(bodies, others);
  const bodyMesh = put(new Painted(ctx, bodies, { share: heroMats[0] }), rig).mesh;
  const glassParts = new Parts();
  addBodies(glassParts, SLOTS, true);
  const xrayMat = ctx.track(new MeshStandardMaterial({ vertexColors: true, transparent: true, opacity: 0, depthWrite: false, roughness: 0.3 }));
  const xray = put(new Painted(ctx, glassParts, { share: xrayMat }), rig).mesh;
  xray.renderOrder = 5;
  const edgeParts = new Parts();
  addEdges(edgeParts, SLOTS);
  const edges = put(new Painted(ctx, edgeParts, { share: heroMats[0] }), rig).mesh;
  // Outer slide rails of the pulled tray stay with the rack.
  const outer = new Parts();
  for (const sx of [-1, 1]) outer.add(T.metal, 'rack-integration', bx(0.008, 0.026, 0.92, sx * (TRAY_W / 2 + 0.004), TY + 0.02, 0.04));
  const outerRails = put(new Painted(ctx, outer, { share: heroMats[0] }), rig).mesh;
  // The hero slot while its tray is pushed in.
  const closedFront = new Parts();
  addFronts(closedFront, own25);
  const closed = put(new Painted(ctx, closedFront, { share: heroMats[1] }), rig).mesh;
  // Side glass.
  const paneGeo = ctx.track(new PlaneGeometry(RACK.d - 0.08, RACK.h - 0.17));
  const paneMat = ctx.materials.glass('bg', 0.12, { roughness: 0.08 });
  for (const sx of [-1, 1]) {
    const pane = new Mesh(paneGeo, paneMat);
    pane.rotation.y = Math.PI / 2;
    pane.position.set(sx * (RACK.w / 2 - 0.006), 0.11 + (RACK.h - 0.17) / 2, 0);
    pane.renderOrder = 6;
    rig.add(pane);
  }

  /* ───────── hero tray ───────── */
  const tray = buildTray(ctx, hl, heroMats[1]);
  const trayG = tray.group;
  rig.add(trayG);
  const railParts = new Parts();
  for (const sx of [-1, 1])
    railParts.add(T.metal, 'rack-integration', bx(0.005, 0.02, 0.8, sx * (TRAY.w / 2 + 0.0035), 0.02, -0.03)).add(shade(T.steel, -0.2), 'rack-integration', bx(0.004, 0.012, 0.76, sx * (TRAY.w / 2 + 0.007), 0.02, -0.42));
  put(new Painted(ctx, railParts, { roughness: 0.28, metalness: 0.45 }), trayG);

  /* ───────── flows ───────── */
  const flows: PathFlow[] = [];
  const MAXES = [110, 66, 84, 420, 150];
  const SIZES = [0.0015, 0.0042, 0.0062, 0.02, 0.032];
  const mkFlow = (paths: FlowPath[], i: number, speed: number, smooth: boolean, parent: Object3D) => {
    const f = ctx.track(new PathFlow({ paths, count: scaleCount(MAXES[i]!, ctx.tier, 20), size: SIZES[i]!, sizeVariance: 0.15, speed, speedVariance: 0.15, smooth, samples: 96, fadeEnds: 0.05, theme: ctx.theme, seed: 3 + i * 2 }));
    f.object.renderOrder = 8;
    parent.add(f.object);
    flows.push(f);
    return f;
  };
  // 0 package: HBM → die, and across the die-to-die seam.
  const pkgPaths: FlowPath[] = [];
  const hp = (x: number, y: number, z: number) => v3(HERO_GPU.x + x, y + 0.0009, HERO_GPU.z + z);
  for (const [x, z] of HBM_AT) {
    const s = Math.sign(z);
    for (const dx of [-0.0032, 0, 0.0032]) pkgPaths.push({ points: [hp(x + dx, HBM_TOP, z), hp(x + dx, HBM_TOP, s * 0.0144), hp(x + dx, DIE_TOP, s * 0.0132), hp(x + dx, DIE_TOP, s * 0.003)] });
  }
  for (const dz of [-0.009, -0.0045, 0, 0.0045, 0.009]) {
    const pts = [hp(-0.007, DIE_TOP, dz), hp(0.007, DIE_TOP, dz)];
    pkgPaths.push({ points: dz * 1000 % 2 ? pts : pts.reverse(), speed: 1.3 });
  }
  const pkgFlow = mkFlow(pkgPaths, 0, 0.012, false, trayG);
  // 1 board: NVLink-C2C along the traces, then GPU → rear NVLink connectors.
  const brdPaths: FlowPath[] = [];
  const by = PCB_Y + 0.0025;
  for (const b of BOARD_X.slice(0, 1))
    for (const s of [-1, 1])
      for (const i of [0.5, 2.5, 4.5]) {
        const o = i * 0.0032;
        const c2c = [v3(b + s * (0.004 + o), by, CPU_Z - 0.032), v3(b + s * (0.004 + o), by, -0.066), v3(b + s * (GPU_DX - 0.022 + o), by, -0.114), v3(b + s * (GPU_DX - 0.022 + o), by, GPU_Z + PK.d / 2 + 0.002)];
        brdPaths.push({ points: i === 2.5 ? c2c.reverse() : c2c });
      }
  const brdFlow = mkFlow(brdPaths, 1, 0.055, false, trayG);
  // 2 tray: coolant along the hoses.
  const trayFlow = mkFlow(
    BOARD_X.map((b) => ({ points: coolantPath(b) })),
    2,
    0.09,
    false,
    trayG,
  );
  // 3 rack: NVLink — every compute tray → cable cartridge → switch trays (sampled).
  const rackPaths: FlowPath[] = [];
  const switches = SLOTS.filter((s) => s.kind === 'switch');
  SLOTS.filter((s) => s.kind === 'compute').forEach((c, i) => {
    for (let j = 0; j < 3; j++) {
      const s = switches[(i * 2 + j * 3) % switches.length]!;
      const cx = REAR.cartridges.xs[(i + j) % 4]!;
      const cz = REAR.cartridges.z + 0.045;
      const pts = [v3(cx * 0.8, slotY(c.slot), FRONT_Z - DEPTH.compute + 0.01), v3(cx, slotY(c.slot), cz), v3(cx, slotY(s.slot), cz), v3(cx * 0.6, slotY(s.slot), FRONT_Z - DEPTH.switch + 0.01)];
      rackPaths.push({ points: j % 2 ? pts.reverse() : pts });
    }
  });
  const rackFlow = mkFlow(rackPaths, 3, 0.55, false, rig);
  // 4 pod: scale-out optics along the fibre bundles and the bridge.
  const podPaths: FlowPath[] = [];
  for (const row of [1, -1])
    COLS.slice(1, 5).forEach((x, i) => {
      const z = row * (ROW_Z + 0.2) + FIBRE[i + 1]!;
      const y = LADDER_Y + 0.036;
      const pts = [v3(x + 0.1, RACK.h + 0.02, z), v3(x + 0.1, y, z), v3(netX - 0.1 + i * 0.05, y, z), v3(netX - 0.1 + i * 0.05, RACK.h + 0.02, z)];
      podPaths.push({ points: i % 2 ? pts.reverse() : pts });
    });
  for (const dx of FIBRE.slice(1, 5)) podPaths.push({ points: dx > 0 ? [v3(netX + dx, LADDER_Y + 0.055, bridge), v3(netX + dx, LADDER_Y + 0.055, -bridge)] : [v3(netX + dx, LADDER_Y + 0.055, -bridge), v3(netX + dx, LADDER_Y + 0.055, bridge)] });
  const podFlow = mkFlow(podPaths, 4, 0.7, false, root);
  const FLOW_LEVELS: readonly (readonly number[])[] = [[1], [2], [3], [4], [5]];

  /* ───────── labels ───────── */
  interface Lab extends PlacedLabel {
    levels: readonly number[];
  }
  const labs: Lab[] = [];
  const swatches: [LabelHandle, Tone][] = [];
  type LabOpts = { align?: Align; kind?: 'default' | 'strong' | 'muted'; priority?: number; hotspot?: string; swatch?: Tone; port?: PortraitPlace };
  const lab = (parent: Object3D | null, levels: readonly number[], text: string, pos: Vector3, o: LabOpts = {}) => {
    const align = o.align ?? 'above';
    const h = labels.add({ text, position: pos, ...(parent ? { object: parent } : {}), align, kind: o.kind ?? 'default', priority: o.priority ?? 12, ...(o.hotspot ? { hotspot: o.hotspot } : {}) });
    labs.push({ h, levels, land: { pos, align, text }, port: o.port });
    if (o.swatch) swatches.push([h, o.swatch]);
  };
  const gy = (from: number, to: number) => (slotY(from) + slotY(to)) / 2;
  const pk = (x: number, y: number, z: number) => v3(HERO_GPU.x + x, PCB_Y + y, HERO_GPU.z + z);
  const bL = BOARD_X[0];
  const hw = RACK.w / 2;
  // overview
  lab(rig, [0], 'NVL72 機櫃', v3(0, RACK.h + 0.02, 0.3), { kind: 'strong', priority: 30, hotspot: 'nvl72-rack' });
  lab(trayG, [0], '運算托盤：GPU ×4、CPU ×2', v3(0, 0, TRAY.d / 2), { align: 'below', priority: 26, hotspot: 'compute-tray', swatch: T.compute });
  lab(null, [0], '叢集', v3(COLS[4]! + 0.1, 0, ROW_Z + RACK.d / 2 + 0.3), { align: 'below', priority: 22, hotspot: 'ai-pod', swatch: T.data });
  lab(null, [0, 5], 'CDU', v3(COLS[0]!, PIPE_Y + 0.02, ROW_Z), { priority: 16, hotspot: 'liquid-cooling', swatch: T.cold });
  // package
  lab(trayG, [1], '運算晶粒 ×2', pk(-0.025, PK.sub + PK.int + PK.die, 0), { align: 'left', priority: 30, hotspot: 'gpu-package', swatch: T.gpu });
  lab(trayG, [1], 'HBM 堆疊 ×8', pk(0.026, PK.sub + PK.int + PK.hbm, -0.0192), { align: 'right', priority: 28, hotspot: 'hbm', swatch: T.hbm });
  lab(trayG, [1], '中介層', pk(0.0295, PK.sub + PK.int, 0.012), { align: 'right', priority: 22, hotspot: 'gpu-package', swatch: T.silicon });
  lab(trayG, [1], '封裝載板', pk(0, 0, PK.d / 2), { align: 'below', priority: 20, hotspot: 'gpu-package', swatch: T.substrate });
  lab(tray.lid, [1], '冷板（掀開）', v3(0.043, 0, 0.022), { align: 'right', priority: 18, hotspot: 'liquid-cooling', swatch: T.copper });
  // board
  lab(trayG, [2], 'GPU', v3(bL - GPU_DX - 0.036, PCB_Y, GPU_Z), { align: 'below', priority: 26, hotspot: 'gpu-package', swatch: T.gpu, port: { pos: v3(bL - GPU_DX, PCB_Y, GPU_Z - 0.036), align: 'above' } });
  lab(trayG, [2], 'GPU', v3(bL + GPU_DX + 0.034, PCB_Y, GPU_Z), { priority: 26, hotspot: 'gpu-package', swatch: T.gpu, port: { pos: v3(bL + GPU_DX, PCB_Y, GPU_Z - 0.036), align: 'above' } });
  lab(trayG, [2], 'CPU', v3(bL, PCB_Y, CPU_Z + 0.032), { align: 'right', priority: 26, hotspot: 'superchip', swatch: T.cpu });
  lab(trayG, [2], 'NVLink-C2C', v3(bL, PCB_Y + 0.002, -0.092), { align: 'center', priority: 24, hotspot: 'superchip', swatch: T.power });
  lab(trayG, [2], 'LPDDR5X 記憶體', v3(bL - 0.066, PCB_Y + 0.003, CPU_Z), { align: 'below', priority: 22, hotspot: 'superchip', swatch: T.hbm });
  lab(trayG, [2], '另一片主機板（已裝冷板）', v3(BOARD_X[1], 0.045, -0.12), { priority: 14, hotspot: 'liquid-cooling', swatch: T.metal });
  // tray
  lab(trayG, [3], 'GPU ×4', v3(0.215, 0.036, GPU_Z), { align: 'right', priority: 26, hotspot: 'gpu-package', swatch: T.gpu });
  lab(trayG, [3], 'CPU ×2', v3(0.215, 0.036, CPU_Z), { align: 'right', priority: 26, hotspot: 'superchip', swatch: T.cpu });
  lab(trayG, [3], '冷板與液冷管', v3(-0.2, PLATE_Y + 0.01, -0.13), { align: 'left', priority: 22, hotspot: 'liquid-cooling', swatch: T.cold });
  lab(trayG, [3], '網路卡', v3(0.22, 0.02, 0.33), { align: 'right', priority: 22, hotspot: 'compute-tray', swatch: T.nvlink });
  lab(trayG, [3], '風扇', v3(-0.22, 0.035, 0.148), { align: 'left', priority: 12, hotspot: 'compute-tray', swatch: T.ink });
  lab(trayG, [3], 'NVLink、電源與冷卻液接頭', v3(0, 0.04, -TRAY.d / 2), { align: 'above', priority: 20, hotspot: 'cable-spine', swatch: T.nvlink });
  lab(trayG, [3], '滑軌', v3(-TRAY.w / 2 - 0.006, 0.02, -0.37), { align: 'left', priority: 14, hotspot: 'rack-integration', swatch: T.metal });
  // rack
  const L = v3(-hw - 0.01, 0, FRONT_Z);
  const onLeft = (y: number) => v3(L.x, y, L.z);
  // On phones shorter names sit on the glass side, next to the fronts.
  const onGlass = (y: number, text: string): PortraitPlace => ({ pos: v3(hw + 0.01, y, FRONT_Z), align: 'right', text });
  const group = (k: string, short: string, y: number, id: string, tone: Tone) => lab(rig, [4], k, onLeft(y), { align: 'left', priority: 26, hotspot: id, swatch: tone, port: onGlass(y, short) });
  group('電源架', '電源架', gy(1, 3), 'power', T.power);
  group('運算托盤 ×10', '運算 ×10', gy(4, 13), 'compute-tray', T.compute);
  group('NVLink 交換托盤 ×9', '交換 ×9', gy(14, 22), 'nvlink-switch', T.nvlink);
  group('運算托盤 ×8', '運算 ×8', gy(23, 30), 'compute-tray', T.compute);
  group('電源架', '電源架', gy(31, 33), 'power', T.power);
  lab(rig, [4], 'NVLink 線纜匣', v3(hw, gy(9, 11), REAR.cartridges.z), { align: 'right', priority: 24, hotspot: 'cable-spine', swatch: T.nvlink });
  lab(rig, [4], '匯流排', v3(hw, gy(17, 18), REAR.busbar.z), { align: 'right', priority: 20, hotspot: 'power', swatch: T.power });
  lab(rig, [4], '液冷分歧管', v3(hw, gy(26, 28), REAR.manifolds.z), { align: 'right', priority: 20, hotspot: 'liquid-cooling', swatch: T.hot });
  // pod
  lab(null, [5], 'NVL72 機櫃 ×8（示意）', v3((COLS[1]! + COLS[4]!) / 2, 0, ROW_Z + RACK.d / 2 + 0.2), { align: 'below', kind: 'strong', priority: 30, hotspot: 'nvl72-rack', swatch: T.compute });
  lab(null, [5], '網路機櫃', v3(netX, 0, ROW_Z + RACK.d / 2 + 0.05), { align: 'below', priority: 20, hotspot: 'ai-pod', swatch: T.nvlink });
  lab(null, [5], '光纖', v3(netX + 0.16, LADDER_Y + 0.02, 0.1), { align: 'right', priority: 18, hotspot: 'ai-pod', swatch: T.data });
  labels.setMax(ctx.quality === 'low' ? 12 : 22);
  placeLabels(labs, ctx.size.portrait);

  /* ───────── hotspots ───────── */
  const own = ['gpu-package', 'hbm', 'superchip', 'compute-tray', 'nvlink-switch', 'nvl72-rack', 'ai-pod', 'power', 'liquid-cooling', 'cable-spine', 'rack-integration'];
  /** An anchor that follows the hero rack or its tray. */
  const at = (parent: Object3D, x: number, y: number, z: number) => {
    const o = new Object3D();
    o.position.set(x, y, z);
    parent.add(o);
    return o;
  };
  const pick = (parent: Object3D, id: string, size: [number, number, number], pos: [number, number, number]) => pickBox(ctx, parent, id, size, pos);
  for (const [x, z] of HBM_AT) pick(trayG, 'hbm', [0.0116, 0.0066, 0.0102], [HERO_GPU.x + x, HBM_TOP - 0.0032, HERO_GPU.z + z]);
  pick(trayG, 'gpu-package', [PK.w, 0.009, PK.d], [HERO_GPU.x, PCB_Y + 0.0045, HERO_GPU.z]);
  pick(trayG, 'superchip', [BOARD.w * 2, 0.012, BOARD.z1 - BOARD.z0], [0, PCB_Y - 0.002, (BOARD.z0 + BOARD.z1) / 2]);
  pick(trayG, 'liquid-cooling', [BOARD.w, 0.02, BOARD.z1 - BOARD.z0 - 0.02], [BOARD_X[1], 0.03, (BOARD.z0 + BOARD.z1) / 2]);
  pick(trayG, 'compute-tray', [TRAY_W, U, 0.31], [0, U / 2, 0.285]);
  pick(trayG, 'cable-spine', [TRAY.w, 0.036, 0.05], [0, 0.018, -TRAY.d / 2 + 0.02]);
  const span = (from: number, to: number, id: string) => pick(rig, id, [TRAY_W, (to - from + 1) * U, 0.9], [0, gy(from, to), FRONT_Z - 0.43]);
  span(1, 3, 'power');
  span(4, 13, 'compute-tray');
  span(14, 22, 'nvlink-switch');
  span(23, 30, 'compute-tray');
  span(31, 33, 'power');
  pick(rig, 'cable-spine', [0.4, 1.2, 0.05], [0, gy(4, 30), REAR.cartridges.z - 0.02]);
  pick(rig, 'nvl72-rack', [RACK.w, 0.1, RACK.d], [0, RACK.h - 0.05, 0]);
  for (const row of [1, -1]) {
    pick(root, 'nvl72-rack', [2.44, RACK.h, RACK.d], [0, RACK.h / 2, row * ROW_Z]);
    pick(root, 'ai-pod', [0.6, RACK.h + 0.3, RACK.d], [netX, RACK.h / 2 + 0.15, row * ROW_Z]);
    pick(root, 'ai-pod', [3, 0.06, 0.3], [0.2, LADDER_Y, row * (ROW_Z + 0.2)]);
    pick(root, 'liquid-cooling', [0.6, RACK.h, RACK.d], [COLS[0]!, RACK.h / 2, row * ROW_Z]);
  }
  hotspot(ctx, hl, 'gpu-package', { anchor: at(trayG, HERO_GPU.x, DIE_TOP, HERO_GPU.z), pose: POSES[1]!, pickable: false });
  hotspot(ctx, hl, 'hbm', { anchor: at(trayG, HERO_GPU.x + 0.02, HBM_TOP, HERO_GPU.z - 0.019), pose: POSES[1]!, pickable: false });
  hotspot(ctx, hl, 'superchip', { anchor: at(trayG, bL, 0.02, CPU_Z), pose: POSES[2]!, pickable: false });
  hotspot(ctx, hl, 'compute-tray', { anchor: at(trayG, 0, U, 0.2), pose: POSES[3]!, pickable: false });
  hotspot(ctx, hl, 'liquid-cooling', { anchor: at(trayG, -0.15, 0.04, -0.1), pose: POSES[3]!, pickable: false });
  hotspot(ctx, hl, 'rack-integration', { anchor: at(trayG, TRAY.w / 2, 0.02, -0.5), pose: POSES[3]!, pickable: false });
  hotspot(ctx, hl, 'nvl72-rack', { anchor: at(rig, 0, RACK.h * 0.6, 0.55), pose: POSES[4]!, pickable: false });
  hotspot(ctx, hl, 'nvlink-switch', { anchor: at(rig, 0, gy(14, 22), FRONT_Z), pose: POSES[4]!, pickable: false });
  hotspot(ctx, hl, 'power', { anchor: at(rig, 0, gy(1, 3), FRONT_Z), pose: POSES[4]!, pickable: false });
  hotspot(ctx, hl, 'cable-spine', { anchor: at(rig, 0.15, gy(14, 18), REAR.cartridges.z), pose: POSES[4]!, pickable: false });
  hotspot(ctx, hl, 'ai-pod', { anchor: v3(netX, LADDER_Y, 0.6), pose: POSES[5]!, pickable: false });
  crossHotspots(ctx, own, at(trayG, HERO_GPU.x, PLATE_Y, HERO_GPU.z)); // die-level parts live inside the GPU

  /* ───────── state per step ───────── */
  const s = { lift: 0, lid: 0, bare: 0, roll: 1, pull: 1, xray: 0, dim: 0 };
  type State = typeof s;
  const STATES: readonly State[] = [
    { lift: 0, lid: 0, bare: 0, roll: 1, pull: 1, xray: 0, dim: 0 },
    { lift: 1, lid: 1, bare: 0, roll: 1, pull: 1, xray: 0, dim: 0 },
    { lift: 1, lid: 1, bare: 1, roll: 1, pull: FAR, xray: 0, dim: 0 },
    { lift: 0, lid: 0, bare: 0, roll: 1, pull: 1, xray: 0, dim: 0.35 },
    { lift: 0, lid: 0, bare: 0, roll: 1, pull: 0, xray: 1, dim: 0.72 },
    { lift: 0, lid: 0, bare: 0, roll: 0, pull: 0, xray: 0, dim: 0 },
  ];
  const heroRest = tray.lid.position.clone();
  const cBg = new Color();
  const apply = () => {
    const p = ctx.palette;
    rig.position.set(HX, 0, ROW_Z + ROLL * s.roll);
    trayG.position.set(0, TY, TZ + PULL * s.pull);
    trayG.visible = s.pull > 0.02;
    outerRails.visible = trayG.visible;
    closed.visible = !trayG.visible;
    bodyMesh.visible = s.xray < 0.02;
    xray.visible = edges.visible = !bodyMesh.visible;
    xrayMat.opacity = dk(p) ? 0.24 : 0.2;
    // The lid opens around its rear edge; on the board step it leaves with the other plates.
    tray.lid.position.set(heroRest.x, heroRest.y + 0.004 * s.lid + 0.2 * s.bare, heroRest.z - 0.004 * s.lid);
    tray.lid.rotation.x = -1.95 * s.lid;
    tray.plates.position.y = 0.2 * s.bare;
    tray.lid.visible = tray.plates.visible = s.bare < 0.95;
    tray.hoses.position.y = 0.2 * s.lift;
    tray.hoses.visible = s.lift < 0.95;
    // Fade the context toward the stage colour instead of turning it grey.
    cBg.copy(p.bg).multiplyScalar(0.9 * s.dim);
    for (const m of ctxMats) {
      m.color.setScalar(1 - (dk(p) ? 1.05 : 0.85) * s.dim);
      m.emissive.copy(cBg);
    }
    ctx.invalidate();
  };
  let anim: Tween | null = null;
  const showLevel = (lv: number) => {
    flows.forEach((f, i) => (f.object.visible = FLOW_LEVELS[i]!.includes(lv)));
    for (const l of labs) l.h.set({ visible: l.levels.includes(lv) });
    anim?.cancel();
    const from = { ...s };
    const to = STATES[lv]!;
    focusShadow(ctx, SHADOW[lv]![0], SHADOW[lv]![1]);
    anim = ctx.tween.run(
      (k) => {
        for (const key of Object.keys(to) as (keyof State)[]) s[key] = from[key] + (to[key] - from[key]) * k;
        apply();
      },
      { duration: 1000, ease: 'cubicInOut', delay: to.lid > from.lid || to.roll < from.roll ? 250 : 0 },
    );
  };

  /* ───────── palette ───────── */
  const applyPalette = (p: Palette) => {
    lights.apply(p);
    fl.apply(p);
    atlas.paint(p);
    tray.paint(p);
    pkgFlow.recolor(() => WHITE.clone());
    brdFlow.recolor(() => WHITE.clone());
    trayFlow.recolor(() => WHITE.clone());
    rackFlow.recolor(() => T.data(p));
    podFlow.recolor(() => WHITE.clone());
    flows.forEach((f, i) => {
      f.setTheme(p.theme);
      f.setSize(SIZES[i]! * (dk(p) ? 1 : 0.85));
      f.setOpacity(1);
    });
    for (const [h, tone] of swatches) h.set({ swatch: `#${tone(p).getHexString()}` });
    hl.apply();
    apply();
  };
  applyPalette(ctx.palette);
  for (const f of flows) f.setReduced(!ctx.animate);
  const cam = stepCamera(ctx, POSES, PORTRAIT);

  return {
    update(_dt, t) {
      for (const f of flows) if (f.object.visible) f.update(t);
    },
    setStep(_i, step) {
      const lv = LEVEL[step?.id ?? 'overview'] ?? 0;
      showLevel(lv);
      cam.go(lv);
    },
    onPalette(p) {
      applyPalette(p);
    },
    onQuality(_q, tier) {
      flows.forEach((f, i) => f.setCount(scaleCount(MAXES[i]!, tier, 20)));
      labels.setMax(tier.maxLabels < 20 ? 12 : 22);
    },
    onResize(size) {
      placeLabels(labs, size.portrait);
      cam.resize(size);
    },
    onMotion(animate) {
      for (const f of flows) f.setReduced(!animate);
    },
    dispose() {
      anim?.cancel();
      root.removeFromParent();
    },
  };
}
