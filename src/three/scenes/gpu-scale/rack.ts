/**
 * gpu-scale · variant `rack` — 機櫃拆解: one NVL72-style rack exploded by function.
 *
 * The tray stack is pulled apart into its five groups (power + management, 10 compute trays,
 * 9 NVLink switch trays, 8 compute trays, power) with the top compute tray drawn out and open; the
 * cabinet with its slide rails stands on the left; the rear spine (4 NVLink cable cartridges, the
 * busbar, supply / return manifolds) moves back, and an in-row CDU feeds the manifolds through pipes.
 * Flows: NVLink, DC power (gold), coolant (blue out, red back). The power / cooling step looks from
 * behind, without the cabinet; the last step names illustrative supplier roles (示意).
 * The explode animates on entry; under reduced motion it starts exploded.
 */
import { Group, Mesh, MeshStandardMaterial, PlaneGeometry, type Object3D, type Vector3 } from 'three';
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
  hotspot,
  orbit,
  pickBox,
  pipe,
  placeLabels,
  rounded,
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
import { DEPTH, FRONT_Z, RACK, REAR, SLOTS, TRAY_W, U, addBacks, addBodies, addCdu, addFrame, addFronts, addHandles, addSpine, slotY, type Kind, type Slot } from './rack.model';
import { TRAY, buildTray } from './tray';

/* ───────────────────────── layout ───────────────────────── */

/** Exploded height offset per functional group (metres). */
const GROUP_DY = [0.36, 0.2, 0.05, -0.1, -0.25];
const FRAME_X = -2.05;
const REAR_DZ = -0.62;
const PULL_SLOT = 4;
const PULL = 0.6;
const CDU = { x: 1.12, z: -0.62, w: 0.52, h: 1.4, d: 0.72, rot: -0.12 };

const LEVEL: Record<string, number> = { overview: 0, 'rack-explode': 1, 'power-cooling': 2, 'supply-chain': 3 };
const POSES: readonly CameraPose[] = [
  orbit([-0.36, 1.1, -0.15], 27, 15, 5.6),
  orbit([-0.36, 1.12, -0.1], 32, 19, 5.5),
  orbit([0.42, 1.12, -0.6], 219, 13, 5.3),
  orbit([-0.36, 1.12, -0.15], 22, 12, 5.7),
];
/** Portrait framings (4:5): the tray stack and the spine fill the stage, cabinet and CDU run off the edges. */
const PORTRAIT: readonly (CameraPose | null)[] = [null, orbit([-0.08, 1.12, -0.1], 32, 19, 6.0), zoomPose(POSES[2]!, 1.2), orbit([-0.08, 1.14, -0.1], 22, 12, 6.2)];

export const RACK_CAMERA = {
  ...POSES[0]!,
  fov: 30,
  near: 0.05,
  far: 60,
  minDistance: 1.0,
  maxDistance: 11,
  minPolar: 0.15,
  maxPolar: 1.52,
  portrait: { ...orbit([-0.08, 1.1, -0.1], 27, 15, 6.0), fov: 30 },
};

const ALIASES = { 'nvl72-rack': ['compute-tray', 'nvlink-switch', 'power', 'rack-integration', 'cable-spine'] } as const;

/* ───────────────────────── build ───────────────────────── */

export function buildRack(ctx: Ctx): SceneInstance {
  const { scene, labels } = ctx;
  const root = new Group();
  root.name = 'gpu-scale-rack';
  scene.add(root);
  const lights = addStudioLights(scene, ctx.palette);
  const hl = new Highlighter(ctx, ALIASES);
  const fl = floor(ctx, 5.5, 0.5, 0.001);
  root.add(fl.object);
  const put = (part: Painted, parent: Object3D = root) => {
    hl.add(part);
    parent.add(part.mesh);
    return part;
  };
  const atlas = frontAtlas(ctx);
  const solid = ctx.track(new MeshStandardMaterial({ vertexColors: true, roughness: 0.48, metalness: 0.12 }));
  const panel = ctx.track(new MeshStandardMaterial({ vertexColors: true, map: atlas.tex, roughness: 0.55, metalness: 0.05 }));

  let explode = ctx.animate ? 0 : 1;
  /** Fully exploded tray height (used by labels, flows and the spine). */
  const yS = (s: Slot) => slotY(s.slot) + (GROUP_DY[s.group] ?? 0);
  const edge = (slot: number, e: 1 | -1) => yS(SLOTS[slot]!) + (e * U) / 2;
  const mid = (a: number, b: number) => (edge(a, 1) + edge(b, -1)) / 2;

  /* ───────── tray groups ───────── */
  const groups = GROUP_DY.map((_, g) => {
    const slots = SLOTS.filter((s) => s.group === g && s.slot !== PULL_SLOT);
    const grp = new Group();
    const body = new Parts();
    addBodies(body, slots);
    addHandles(body, slots);
    // The top tray of each group shows its lid: a coloured band and a vent field.
    const top = slots[0]!;
    const y = slotY(top.slot) + U / 2 - 0.0022;
    const dep = DEPTH[top.kind];
    const zc = FRONT_Z - dep / 2;
    const hue: Tone = top.kind === 'mgmt' ? T.steel : top.kind === 'compute' ? T.compute : top.kind === 'switch' ? T.nvlink : T.power;
    body.add(shade(T.steel, 0.35), null, bx(TRAY_W - 0.05, 0.0016, dep - 0.06, 0, y + 0.0008, zc));
    body.add(hue, null, bx(TRAY_W - 0.05, 0.0024, 0.05, 0, y + 0.0012, FRONT_Z - 0.06));
    for (let r = 0; r < 6; r++) for (let c = 0; c < 14; c++) body.add(shade(T.ink, 0.3), null, bx(0.016, 0.0008, 0.0075, -0.182 + c * 0.028, y + 0.002, zc - dep * 0.22 + r * 0.019));
    put(new Painted(ctx, body, { share: solid }), grp);
    const faces = new Parts();
    addFronts(faces, slots);
    addBacks(faces, slots);
    put(new Painted(ctx, faces, { share: panel }), grp);
    root.add(grp);
    return grp;
  });

  /* ───────── the open tray on its slide rails ───────── */
  const tray = buildTray(ctx, hl, panel);
  root.add(tray.group);
  const railY = slotY(PULL_SLOT) - U / 2;
  const rails = new Parts();
  for (const sx of [-1, 1]) {
    rails.add(T.metal, 'rack-integration', bx(0.006, 0.022, 0.82, sx * (TRAY.w / 2 + 0.004), 0.02, 0));
    rails.add(shade(T.metal, -0.18), 'rack-integration', bx(0.007, 0.026, 0.8, sx * (TRAY.w / 2 + 0.0105), 0.02, -0.4));
  }
  put(new Painted(ctx, rails, { roughness: 0.28, metalness: 0.4 }), tray.group);

  /* ───────── cabinet with slide rails ───────── */
  const frame = new Group();
  root.add(frame);
  const cab = new Parts();
  addFrame(cab, 'rack-integration', false);
  for (const s of SLOTS) {
    if (s.kind === 'blank') continue;
    for (const sx of [-1, 1]) cab.add(T.metal, 'rack-integration', bx(0.012, 0.011, 0.96, sx * (TRAY_W / 2 + 0.012), slotY(s.slot) - U / 2 + 0.007, 0.03));
  }
  put(new Painted(ctx, cab, { share: solid }), frame);
  const blanks = new Parts();
  addFronts(
    blanks,
    SLOTS.filter((s) => s.kind === 'blank'),
  );
  put(new Painted(ctx, blanks, { share: panel }), frame);
  const paneGeo = ctx.track(new PlaneGeometry(RACK.d - 0.08, RACK.h - 0.17));
  const paneMat = ctx.materials.glass('bg', 0.1, { roughness: 0.08 });
  for (const sx of [-1, 1]) {
    const pane = new Mesh(paneGeo, paneMat);
    pane.rotation.y = Math.PI / 2;
    pane.position.set(sx * (RACK.w / 2 - 0.006), 0.11 + (RACK.h - 0.17) / 2, 0);
    pane.renderOrder = 6;
    frame.add(pane);
  }

  /* ───────── rear spine (built for the exploded heights) ───────── */
  const spine = new Group();
  root.add(spine);
  const fed = SLOTS.filter((s) => s.kind === 'compute' || s.kind === 'switch');
  const bus: [number, number] = [edge(33, -1), edge(1, 1)];
  const man: [number, number] = [edge(30, -1) - 0.1, edge(4, 1) + 0.12];
  const rear = new Parts();
  addSpine(rear, { bus, cart: [edge(30, -1), edge(4, 1)], man, taps: fed.map(yS) });
  put(new Painted(ctx, rear, { share: solid }), spine);

  /* ───────── CDU, pipes to the manifolds, facility water ───────── */
  const cduG = new Group();
  cduG.position.set(CDU.x, 0, CDU.z);
  cduG.rotation.y = CDU.rot;
  root.add(cduG);
  const cduParts = new Parts();
  addCdu(cduParts, CDU.w, CDU.h, CDU.d);
  // Facility-water pipes leave through the roof toward the plant (cooling towers / chillers).
  const FW = { y: 1.78, z: -0.16, back: -1.0 };
  ([shade(T.cold, 0.5), shade(T.hot, 0.45)] as const).forEach((tone, i) => {
    const x = i ? 0.13 : -0.02;
    cduParts.add(tone, 'liquid-cooling', pipe([v3(x, CDU.h - 0.02, FW.z), v3(x, FW.y, FW.z), v3(x, FW.y, FW.back)], 0.03, 0.1, 12, 5));
    cduParts.add(T.metal, 'liquid-cooling', cyl(0.042, 0.035, x, CDU.h + 0.012, FW.z, 'y', 14), cyl(0.038, 0.03, x, FW.y, FW.back, 'z', 14));
  });
  const cduMesh = put(new Painted(ctx, cduParts, { share: solid }), cduG).mesh;
  cduG.updateMatrixWorld(true);
  const manZ = REAR.manifolds.z + REAR_DZ;
  /** CDU side port → along the floor → up into the manifold (0 = supply, 1 = return). */
  const run = (i: number): Vector3[] => {
    const mx = REAR.manifolds.xs[i]!;
    const p = cduG.localToWorld(v3(-CDU.w / 2 + 0.01, 0.42 - i * 0.18, -0.14 + i * 0.12));
    const zf = manZ - (i ? 0 : 0.11);
    const pts = [p, p.clone().add(v3(-0.13 - i * 0.02, 0, 0))];
    const x1 = pts[1]!.x;
    pts.push(v3(x1, 0.05, pts[1]!.z), v3(x1, 0.05, zf), v3(mx, 0.05, zf));
    if (!i) pts.push(v3(mx, 0.05, manZ));
    pts.push(v3(mx, man[0] + 0.01, manZ));
    return pts;
  };
  const hoses = new Parts();
  [T.cold, T.hot].forEach((tone, i) => {
    hoses.add(tone, 'liquid-cooling', pipe(run(i), 0.021, 0.06, 10, 5));
    const p = run(i)[0]!;
    hoses.add(T.metal, 'liquid-cooling', cyl(0.03, 0.03, p.x - 0.012, p.y, p.z, 'x', 12));
  });
  const hoseMesh = put(new Painted(ctx, hoses, { share: solid })).mesh;

  /* ───────── explode & per-step state ───────── */
  let away = 0; // the cabinet slides out of the way for the view from behind
  const rest = { a: 0, b: 0 };
  {
    // Map the exploded spine onto the closed rack: y' = a·y + b.
    const c0 = slotY(33) - U / 2;
    const c1 = slotY(1) + U / 2;
    rest.a = (c1 - c0) / (bus[1] - bus[0]);
    rest.b = c0 - rest.a * bus[0];
  }
  const place = () => {
    const e = explode;
    groups.forEach((g, i) => (g.position.y = GROUP_DY[i]! * e));
    tray.group.position.set(0, railY + GROUP_DY[1]! * e + 0.001, FRONT_Z - TRAY.d / 2 + PULL * e);
    frame.position.set(FRAME_X * e - 2.4 * away, 0, 0);
    frame.visible = away < 0.98;
    spine.position.set(0, rest.b * (1 - e), REAR_DZ * e);
    spine.scale.y = rest.a + (1 - rest.a) * e;
    hoseMesh.visible = e > 0.98;
    ctx.invalidate();
  };
  place();

  /* ───────── flows (built for the exploded layout) ───────── */
  const flows: PathFlow[] = [];
  const MAXES = [420, 260, 260];
  const SIZES = [0.02, 0.021, 0.026];
  const mkFlow = (paths: FlowPath[], speed: number, seed: number) => {
    const i = flows.length;
    const f = ctx.track(new PathFlow({ paths, count: scaleCount(MAXES[i]!, ctx.tier, 20), size: SIZES[i]!, sizeVariance: 0.15, speed, speedVariance: 0.15, smooth: false, samples: 128, fadeEnds: 0.05, theme: ctx.theme, seed }));
    f.object.renderOrder = 8;
    root.add(f.object);
    flows.push(f);
    return f;
  };
  const rearZ = (k: Kind) => FRONT_Z - DEPTH[k] - 0.006;
  const switches = SLOTS.filter((s) => s.kind === 'switch');
  const compute = SLOTS.filter((s) => s.kind === 'compute' && s.slot !== PULL_SLOT);
  // NVLink: compute tray → cable cartridge → switch tray.
  const cz = REAR.cartridges.z + REAR_DZ + 0.03;
  const nvPaths: FlowPath[] = [];
  compute.forEach((c, i) => {
    for (let j = 0; j < 2; j++) {
      const s = switches[(i * 2 + j * 4) % switches.length]!;
      const cx = REAR.cartridges.xs[(i + j * 2) % 4]!;
      const pts = [v3(cx, yS(c), rearZ('compute')), v3(cx, yS(c), cz), v3(cx, yS(s), cz), v3(cx, yS(s), rearZ('switch'))];
      nvPaths.push({ points: j % 2 ? pts.reverse() : pts });
    }
  });
  const nvFlow = mkFlow(nvPaths, 0.55, 21);
  // DC power: power shelves → busbar → every tray.
  const bz = REAR.busbar.z + REAR_DZ - 0.02;
  const shelves = SLOTS.filter((s) => s.kind === 'power');
  const pwFlow = mkFlow(
    fed
      .filter((t) => t.slot !== PULL_SLOT)
      .map((t, i) => {
        const sh = shelves[t.group <= 1 || (t.group === 2 && i % 2) ? i % 3 : 3 + (i % 3)]!;
        return { points: [v3(0, yS(sh), rearZ('power')), v3(0, yS(sh), bz), v3(0, yS(t), bz), v3(0, yS(t), rearZ(t.kind))] };
      }),
    0.5,
    23,
  );
  // Coolant: CDU → supply manifold → tray couplings, and back.
  const tapZ = manZ + 0.05;
  const dy = v3(0, 0, -0.024);
  const clPaths: FlowPath[] = [];
  const outRun = rounded(run(0), 0.06, 4).map((q) => q.add(dy));
  const backRun = rounded(run(1), 0.06, 4).map((q) => q.add(dy));
  compute.forEach((c, i) => {
    const y = yS(c);
    const [sx, rx] = REAR.manifolds.xs;
    const out = [...(i % 3 ? [] : outRun), v3(sx, i % 3 ? man[0] + 0.05 : y, manZ - 0.024), v3(sx, y, manZ - 0.024), v3(sx + 0.045, y, manZ), v3(sx + 0.045, y, tapZ), v3(-0.036, y, rearZ('compute'))];
    const back = [v3(0.036, y, rearZ('compute')), v3(rx - 0.045, y, tapZ), v3(rx - 0.045, y, manZ), v3(rx, y, manZ - 0.024), v3(rx, i % 3 ? man[0] + 0.05 : y, manZ - 0.024), ...(i % 3 ? [] : [...backRun].reverse())];
    clPaths.push({ points: out }, { points: back });
  });
  const clFlow = mkFlow(clPaths, 0.4, 25);
  const FLOW_LEVELS: readonly (readonly number[])[] = [[1], [2], [2]];

  /* ───────── labels ───────── */
  interface Lab extends PlacedLabel {
    levels: readonly number[];
  }
  const labs: Lab[] = [];
  const swatches: [LabelHandle, Tone][] = [];
  const lab = (levels: readonly number[], text: string, pos: Vector3, o: { align?: Align; kind?: 'default' | 'strong' | 'muted'; priority?: number; hotspot?: string; swatch?: Tone; port?: PortraitPlace } = {}) => {
    const align = o.align ?? 'left';
    const h = labels.add({ text, position: pos, align, kind: o.kind ?? 'default', priority: o.priority ?? 14, ...(o.hotspot ? { hotspot: o.hotspot } : {}) });
    labs.push({ h, levels, land: { pos, align, text }, port: o.port });
    if (o.swatch) swatches.push([h, o.swatch]);
  };
  const L = (y: number) => v3(-TRAY_W / 2 - 0.02, y, FRONT_Z);
  const cart = REAR.cartridges.z + REAR_DZ;
  const pullY = yS(SLOTS[PULL_SLOT]!);
  const zPull = FRONT_Z + PULL;
  lab([0, 1], '電源架', L(mid(1, 3)), { priority: 26, hotspot: 'power', swatch: T.power });
  lab([0, 1], '運算托盤 ×10', L(mid(7, 13)), { priority: 28, hotspot: 'compute-tray', swatch: T.compute });
  lab([0, 1], '交換托盤 ×9', L(mid(14, 22)), { priority: 28, hotspot: 'nvlink-switch', swatch: T.nvlink });
  lab([0, 1], '運算托盤 ×8', L(mid(23, 30)), { priority: 28, hotspot: 'compute-tray', swatch: T.compute });
  lab([0, 1], '電源架', L(mid(31, 33)), { priority: 26, hotspot: 'power', swatch: T.power });
  lab([0, 1], '機櫃框架與滑軌', v3(FRAME_X, RACK.h + 0.02, 0.3), { align: 'above', priority: 24, hotspot: 'rack-integration', swatch: T.ink });
  lab([1], '抽出的托盤', v3(0, pullY - 0.02, zPull), { align: 'below', priority: 18, hotspot: 'compute-tray' });
  lab([0, 1], 'NVLink 線纜匣', v3(REAR.cartridges.xs[3], edge(4, 1), cart), { align: 'above', priority: 22, hotspot: 'cable-spine', swatch: T.nvlink });
  lab([0, 1], 'CDU', v3(CDU.x, CDU.h, CDU.z + 0.3), { align: 'above', priority: 22, hotspot: 'liquid-cooling', swatch: T.cold });
  // back view
  lab([2], '電源架：交流 → 直流', v3(-TRAY_W / 2, mid(1, 3), FRONT_Z), { align: 'right', priority: 26, hotspot: 'power', swatch: T.power });
  lab([2], '匯流排（直流）', v3(0, bus[1], REAR.busbar.z + REAR_DZ), { align: 'above', priority: 26, hotspot: 'power', swatch: T.power });
  lab([2], '供水分歧管', v3(REAR.manifolds.xs[0], 0.15, manZ), { align: 'right', priority: 24, hotspot: 'liquid-cooling', swatch: T.cold });
  lab([2], '回水分歧管', v3(REAR.manifolds.xs[1], man[1] - 0.03, manZ), { align: 'left', priority: 24, hotspot: 'liquid-cooling', swatch: T.hot });
  lab([2], 'CDU', v3(CDU.x + CDU.w / 2 + 0.06, CDU.h * 0.6, CDU.z - 0.2), { align: 'left', priority: 24, hotspot: 'liquid-cooling', swatch: T.cold });
  // supplier roles (示意, see the caption)
  lab([3], '整櫃組裝與測試：ODM', v3(FRAME_X, RACK.h + 0.02, 0.3), { align: 'above', priority: 30, hotspot: 'rack-integration', swatch: T.ink, port: { pos: v3(-0.1, edge(0, 1) + 0.1, 0.2), align: 'above' } });
  lab([3], '電源', L(mid(1, 3)), { priority: 26, hotspot: 'power', swatch: T.power });
  lab([3], '滑軌', v3(-TRAY.w / 2 - 0.02, pullY - 0.01, zPull - 0.35), { priority: 24, hotspot: 'rack-integration', swatch: T.metal });
  lab([3], '主機板與 GPU 模組', L(mid(8, 13)), { priority: 24, hotspot: 'compute-tray', swatch: T.compute });
  lab([3], '交換晶片與網通', L(mid(14, 22)), { priority: 24, hotspot: 'nvlink-switch', swatch: T.nvlink });
  lab([3], '線纜與連接器', v3(REAR.cartridges.xs[3], edge(4, 1), cart), { align: 'above', priority: 24, hotspot: 'cable-spine', swatch: T.nvlink });
  lab([3], '散熱：分歧管與 CDU', v3(CDU.x, CDU.h, CDU.z + 0.3), { align: 'above', priority: 26, hotspot: 'liquid-cooling', swatch: T.cold });
  labels.setMax(ctx.quality === 'low' ? 12 : 22);
  placeLabels(labs, ctx.size.portrait);

  /* ───────── hotspots ───────── */
  const own = ['compute-tray', 'nvlink-switch', 'power', 'liquid-cooling', 'cable-spine', 'rack-integration', 'nvl72-rack'];
  const box = (parent: Object3D, id: string, size: [number, number, number], at: [number, number, number]) => pickBox(ctx, parent, id, size, at);
  const span = (g: number, from: number, to: number, id: string) => box(groups[g]!, id, [TRAY_W, (to - from + 1) * U, 0.88], [0, (slotY(from) + slotY(to)) / 2, FRONT_Z - 0.43]);
  span(0, 1, 3, 'power');
  span(1, 5, 13, 'compute-tray');
  span(2, 14, 22, 'nvlink-switch');
  span(3, 23, 30, 'compute-tray');
  span(4, 31, 33, 'power');
  box(tray.group, 'compute-tray', [TRAY_W, U, TRAY.d], [0, U / 2, 0]);
  box(spine, 'power', [0.06, bus[1] - bus[0], 0.03], [0, (bus[0] + bus[1]) / 2, REAR.busbar.z - 0.02]);
  for (const sx of [-1, 1]) box(spine, 'cable-spine', [0.15, 1.45, 0.06], [sx * 0.125, mid(4, 30), REAR.cartridges.z]);
  REAR.manifolds.xs.forEach((x) => box(spine, 'liquid-cooling', [0.05, man[1] - man[0], 0.06], [x, (man[0] + man[1]) / 2, REAR.manifolds.z]));
  box(frame, 'rack-integration', [RACK.w, RACK.h, RACK.d], [0, RACK.h / 2, 0]);
  ctx.picker.add(cduMesh, { id: 'liquid-cooling' });
  ctx.picker.add(hoseMesh, { id: 'liquid-cooling' });
  hotspot(ctx, hl, 'compute-tray', { anchor: v3(0, mid(4, 13), FRONT_Z), pose: POSES[1]!, pickable: false });
  hotspot(ctx, hl, 'nvlink-switch', { anchor: v3(0, mid(14, 22), FRONT_Z), pose: POSES[1]!, pickable: false });
  hotspot(ctx, hl, 'power', { anchor: v3(0, mid(1, 3), 0), pose: POSES[2]!, pickable: false });
  hotspot(ctx, hl, 'cable-spine', { anchor: v3(0.125, mid(14, 22), cart), pose: POSES[1]!, pickable: false });
  hotspot(ctx, hl, 'liquid-cooling', { anchor: v3(CDU.x, CDU.h, CDU.z), pose: POSES[2]!, pickable: false });
  hotspot(ctx, hl, 'rack-integration', { anchor: v3(FRAME_X, RACK.h * 0.6, 0.4), pose: POSES[3]!, pickable: false });
  hotspot(ctx, hl, 'nvl72-rack', { anchor: v3(0, edge(0, 1) + 0.05, 0.2), pose: POSES[0]!, pickable: false });
  crossHotspots(ctx, own, v3(0, pullY, zPull - 0.2)); // package / die parts live in the compute trays

  /* ───────── palette ───────── */
  const applyPalette = (p: Palette) => {
    lights.apply(p);
    fl.apply(p);
    atlas.paint(p);
    tray.paint(p);
    // Dots are white where they ride on a coloured part and take the medium's hue between parts.
    const w = WHITE;
    nvFlow.recolor(() => [T.nvlink(p), T.data(p), T.data(p), T.nvlink(p)]);
    pwFlow.recolor(() => [T.power(p), w, w, T.power(p)]);
    clFlow.recolor((i) => {
      const n = clPaths[i]!.points.length;
      const tone = i % 2 ? T.hot(p) : T.cold(p);
      return Array.from({ length: n }, (_, k) => ((i % 2 ? k < 2 : k > n - 3) ? tone : w));
    });
    flows.forEach((f, i) => {
      f.setTheme(p.theme);
      f.setSize(SIZES[i]! * (dk(p) ? 1 : 0.85));
      f.setOpacity(1);
    });
    for (const [h, tone] of swatches) h.set({ swatch: `#${tone(p).getHexString()}` });
    hl.apply();
  };
  applyPalette(ctx.palette);

  /* ───────── steps ───────── */
  let level = 0;
  let anim: Tween | null = null;
  const show = () => {
    const open = explode > 0.98;
    flows.forEach((f, i) => (f.object.visible = open && FLOW_LEVELS[i]!.includes(level)));
    for (const l of labs) l.h.set({ visible: open && l.levels.includes(level) });
    ctx.invalidate();
  };
  const go = (lv: number) => {
    level = lv;
    anim?.cancel();
    focusShadow(ctx, [0, 1, -0.3], 2.6);
    const [e0, a0] = [explode, away];
    const a1 = lv === 2 ? 1 : 0;
    show();
    anim = ctx.tween.run(
      (k) => {
        explode = e0 + (1 - e0) * k;
        away = a0 + (a1 - a0) * k;
        place();
        if (k >= 1) show();
      },
      { duration: e0 < 1 ? 1500 : 900, delay: e0 < 1 ? 350 : 0, ease: 'cubicInOut' },
    );
  };
  for (const f of flows) f.setReduced(!ctx.animate);
  const cam = stepCamera(ctx, POSES, PORTRAIT);

  return {
    update(_dt, t) {
      for (const f of flows) if (f.object.visible) f.update(t);
    },
    setStep(_i, step) {
      const lv = LEVEL[step?.id ?? 'overview'] ?? 0;
      go(lv);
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
      if (!animate && explode < 1) {
        anim?.cancel();
        explode = 1;
        place();
        show();
      }
    },
    dispose() {
      anim?.cancel();
      root.removeFromParent();
    },
  };
}
