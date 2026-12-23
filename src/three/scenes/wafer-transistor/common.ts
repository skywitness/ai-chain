/**
 * Shared helpers for the wafer-transistor scene (scene-private).
 *
 * Everything that is drawn as many axis-aligned boxes (die blocks, metal wires, transistor parts)
 * goes through `BoxSet`: one InstancedMesh of a unit box per material, with per-instance colours.
 * Boxes are described by their min/max corners (`Aabb`), which makes "morph" tweens a plain lerp.
 *
 * Colour language of the three variants (`hue`): dark silicon, pale oxide, violet gates, green
 * channels, yellow high-k, blue n-type and pink p-type epi, copper / gold metal, blue signals.
 * Camera poses are fitted at run time (`fitView`): each step names what must be visible, the view
 * direction and the pixels to keep free for labels, so the subject fills every stage shape.
 */
import {
  BoxGeometry,
  BufferGeometry,
  Color,
  DirectionalLight,
  DoubleSide,
  DynamicDrawUsage,
  Float32BufferAttribute,
  Group,
  InstancedMesh,
  LineBasicMaterial,
  LineSegments,
  Matrix4,
  Mesh,
  SphereGeometry,
  Vector3,
  type Material,
  type Object3D,
} from 'three';
import type {
  CameraPose,
  LabelHandle,
  LabelSpec,
  Palette,
  SceneContext,
  StageSize,
  Vec3Like,
} from '../../core/types';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

/** Global step indices (meta.json `steps`). */
export const STEP = {
  overview: 0,
  die: 1,
  metal: 2,
  planar: 3,
  finfet: 4,
  gaa: 5,
  cfet: 6,
  bspdn: 7,
} as const;

/** What a variant builder returns (index.ts forwards the SceneInstance hooks to it). */
export interface View {
  /** `i` is the global step index; steps that belong to another variant arrive as 0. */
  setStep(i: number): void;
  update?(dt: number, t: number): void;
  onPalette?(p: Palette): void;
  onMotion?(animate: boolean): void;
  onQuality?(scale: number): void;
  onResize?(size: StageSize): void;
  dispose?(): void;
}

/** Axis-aligned box as [x0, y0, z0, x1, y1, z1]. */
export type Aabb = [number, number, number, number, number, number];
export const ZERO: Aabb = [0, 0, 0, 0, 0, 0];

/** wide = 16:9 / 2:1 stages, compact = 4:3 (phones at the default height), portrait = taller than wide. */
export type StageShape = 'wide' | 'compact' | 'portrait';
export const shapeOf = (size: StageSize): StageShape =>
  size.portrait ? 'portrait' : size.aspect < 1.5 ? 'compact' : 'wide';

export const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
export const smooth = (a: number, b: number, x: number) => {
  const t = clamp01((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};
export const ease = (k: number) => (k < 0.5 ? 4 * k * k * k : 1 - (-2 * k + 2) ** 3 / 2);
export const lerp = (a: number, b: number, k: number) => a + (b - a) * k;

export function lerpBox(a: Aabb, b: Aabb, k: number, out: Aabb): Aabb {
  for (let i = 0; i < 6; i++) out[i] = lerp(a[i]!, b[i]!, k);
  return out;
}

/** Box from a centre and a size. */
export const cbox = (cx: number, cy: number, cz: number, sx: number, sy: number, sz: number): Aabb => [
  cx - sx / 2,
  cy - sy / 2,
  cz - sz / 2,
  cx + sx / 2,
  cy + sy / 2,
  cz + sz / 2,
];

const M4 = new Matrix4();
const EPS = 1e-5;
const FLAT = 2e-3;

/** Many axis-aligned boxes in one draw call (unit box geometry scaled per instance). */
export class BoxSet {
  readonly mesh: InstancedMesh;
  readonly boxes: Aabb[];
  private dirty = false;

  constructor(ctx: SceneContext, material: Material, capacity: number, geometry?: BufferGeometry) {
    const geo = geometry ?? ctx.track(new BoxGeometry(1, 1, 1));
    this.mesh = new InstancedMesh(geo, material, Math.max(1, capacity));
    this.mesh.instanceMatrix.setUsage(DynamicDrawUsage);
    this.mesh.setColorAt(0, new Color(1, 1, 1));
    for (let i = 1; i < capacity; i++) this.mesh.setColorAt(i, new Color(1, 1, 1));
    this.boxes = Array.from({ length: capacity }, () => [...ZERO] as Aabb);
    this.mesh.count = capacity;
    ctx.track({ dispose: () => this.mesh.dispose() });
    for (let i = 0; i < capacity; i++) this.set(i, ZERO);
    this.flush();
  }

  set(i: number, b: Aabb): void {
    const t = this.boxes[i];
    if (!t) return;
    for (let k = 0; k < 6; k++) t[k] = b[k]!;
    const sx = b[3] - b[0];
    const sy = b[4] - b[1];
    const sz = b[5] - b[2];
    // A (nearly) flat box is a placeholder for a part that does not exist in this pose: hide it
    // entirely, or its faces would z-fight with whatever surface it lies on.
    if (sx < FLAT || sy < FLAT || sz < FLAT)
      M4.makeScale(EPS, EPS, EPS).setPosition((b[0] + b[3]) / 2, (b[1] + b[4]) / 2, (b[2] + b[5]) / 2);
    else M4.makeScale(sx, sy, sz).setPosition((b[0] + b[3]) / 2, (b[1] + b[4]) / 2, (b[2] + b[5]) / 2);
    this.mesh.setMatrixAt(i, M4);
    this.dirty = true;
  }

  color(i: number, c: Color): void {
    this.mesh.setColorAt(i, c);
    if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true;
  }

  flush(): void {
    if (!this.dirty) return;
    this.mesh.instanceMatrix.needsUpdate = true;
    this.mesh.computeBoundingSphere();
    this.mesh.computeBoundingBox();
    this.dirty = false;
  }
}

/** Line segments whose endpoints are rewritten in place (callouts, outlines). */
export class Lines {
  readonly object: LineSegments;
  private readonly pos: Float32BufferAttribute;

  constructor(ctx: SceneContext, material: LineBasicMaterial, maxSegments: number) {
    const g = ctx.track(new BufferGeometry());
    this.pos = new Float32BufferAttribute(new Float32Array(maxSegments * 6), 3);
    this.pos.setUsage(DynamicDrawUsage);
    g.setAttribute('position', this.pos);
    g.setDrawRange(0, 0);
    this.object = new LineSegments(g, material);
    this.object.frustumCulled = false;
  }

  /** Flat list of [x,y,z] pairs (two per segment). */
  set(points: readonly (readonly [number, number, number])[]): void {
    const a = this.pos.array as Float32Array;
    const n = Math.min(points.length, a.length / 3);
    for (let i = 0; i < n; i++) {
      const p = points[i]!;
      a[i * 3] = p[0];
      a[i * 3 + 1] = p[1];
      a[i * 3 + 2] = p[2];
    }
    this.pos.needsUpdate = true;
    this.object.geometry.setDrawRange(0, n - (n % 2));
  }
}

/** A faded square grid on the studio floor, as in the other chip scenes. */
export function floorGrid(ctx: SceneContext, y: number, radius: number, cx = 0, cz = 0): { object: LineSegments; apply(p: Palette): void } {
  const step = 0.6;
  const pieces = 16;
  const n = Math.floor(radius / step);
  const pos: number[] = [];
  const fade: number[] = [];
  const point = (x: number, z: number) => {
    pos.push(cx + x, y, cz + z);
    fade.push(Math.max(0, 1 - (x * x + z * z) / (radius * radius)) ** 1.7);
  };
  for (let i = -n; i <= n; i++)
    for (let k = 0; k < pieces; k++)
      for (const flip of [false, true])
        for (const t of [k, k + 1]) {
          const a = -radius + (2 * radius * t) / pieces;
          if (flip) point(a, i * step);
          else point(i * step, a);
        }
  const g = ctx.track(new BufferGeometry());
  g.setAttribute('position', new Float32BufferAttribute(pos, 3));
  const col = new Float32BufferAttribute(new Float32Array(fade.length * 4), 4);
  g.setAttribute('color', col);
  const object = new LineSegments(g, ctx.track(new LineBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, toneMapped: false })));
  object.renderOrder = -2;
  return {
    object,
    apply(p) {
      fade.forEach((f, i) => col.setXYZW(i, p.grid.r, p.grid.g, p.grid.b, f * (p.theme === 'dark' ? 0.7 : 0.8)));
      col.needsUpdate = true;
    },
  };
}

/** Labels that belong to a set of steps; `show(step)` toggles them. */
export class LabelSet {
  private items: { h: LabelHandle; when: (step: number) => boolean }[] = [];
  constructor(private readonly ctx: SceneContext) {}

  add(spec: LabelSpec, when: (step: number) => boolean = () => true): LabelHandle {
    const h = this.ctx.labels.add({ ...spec, visible: false });
    this.items.push({ h, when });
    return h;
  }

  show(step: number): void {
    for (const it of this.items) it.h.set({ visible: it.when(step) });
  }

  hideAll(): void {
    for (const it of this.items) it.h.set({ visible: false });
  }

  dispose(): void {
    for (const it of this.items) it.h.remove();
    this.items = [];
  }
}

const HUD_V = new Vector3();

/** World point under stage pixel (px, py), `depth` units in front of the camera. */
export function screenPoint(ctx: SceneContext, px: number, py: number, depth: number, out: Vector3): Vector3 {
  const cam = ctx.camera;
  cam.updateMatrixWorld();
  const t = Math.tan((cam.fov * Math.PI) / 360);
  const w = Math.max(1, ctx.size.width);
  const h = Math.max(1, ctx.size.height);
  out.set(((2 * px) / w - 1) * t * cam.aspect * depth, (1 - (2 * py) / h) * t * depth, -depth);
  return out.applyMatrix4(cam.matrixWorld);
}

/**
 * Screen-anchored labels (titles, legends, a timeline row) built on the LabelLayer: each label is
 * re-placed at a fixed stage position whenever the camera moves. `update()` only touches a label
 * when its world point changed, so a still camera requests no frames (reduced motion stays idle).
 */
export class Hud {
  private items: { h: LabelHandle; fx: number; fy: number; dx: number; dy: number; last: Vector3 }[] = [];
  constructor(
    private readonly ctx: SceneContext,
    private readonly depth = 3,
  ) {}

  /** `fx`, `fy`: fraction of the stage (0…1); `dx`, `dy`: extra px. */
  add(spec: LabelSpec, fx: number, fy: number, dx = 0, dy = 0): LabelHandle {
    const h = this.ctx.labels.add({ ...spec, always: true });
    this.items.push({ h, fx, fy, dx, dy, last: new Vector3(Number.NaN, 0, 0) });
    return h;
  }

  move(h: LabelHandle, fx: number, fy: number, dx = 0, dy = 0): void {
    const it = this.items.find((x) => x.h === h);
    if (!it) return;
    Object.assign(it, { fx, fy, dx, dy });
    it.last.x = Number.NaN;
  }

  update(): void {
    const { width, height } = this.ctx.size;
    for (const it of this.items) {
      screenPoint(this.ctx, it.fx * width + it.dx, it.fy * height + it.dy, this.depth, HUD_V);
      if (!Number.isNaN(it.last.x) && HUD_V.distanceToSquared(it.last) < 1e-9) continue;
      it.last.copy(HUD_V);
      it.h.set({ position: [HUD_V.x, HUD_V.y, HUD_V.z] });
    }
  }

  dispose(): void {
    for (const it of this.items) it.h.remove();
    this.items = [];
  }
}

/** Colour helpers (all theme-aware: computed from the palette, never hex). */
export const mix = (a: Color, b: Color, k: number, out = new Color()) => out.copy(a).lerp(b, k);
const WHITE = new Color(1, 1, 1);
/** A lighter tint of a colour (for the details on top of a coloured block). */
export const tint = (c: Color, k: number, out = new Color()) => out.copy(c).lerp(WHITE, k);

/** Dark silicon for wafers, dies and substrates (the same recipe as the HBM scene). */
export const silicon = (p: Palette, out = new Color()) =>
  out
    .copy(p.fg)
    .lerp(p.bg, p.theme === 'dark' ? 0.66 : 0.16)
    .lerp(p.layer.silicon, p.theme === 'dark' ? 0.2 : 0.16);
/** Pale solid for oxide, the carrier wafer and the wafer chuck. */
export const pale = (p: Palette, out = new Color()) =>
  out.copy(p.fg).lerp(p.bg, p.theme === 'dark' ? 0.32 : 0.66);

/** One hue per material, shared by the wafer, transistor and bspdn variants. */
export const hue = {
  gate: (p: Palette) => p.seg['ai-accelerators'],
  channel: (p: Palette) => p.seg['cloud-neocloud'],
  highk: (p: Palette) => p.seg['apps-agents'],
  n: (p: Palette) => p.seg['servers-systems'],
  p: (p: Palette) => p.seg['memory-storage'],
  copper: (p: Palette) => p.seg['semi-equipment-materials'],
  gold: (p: Palette) => p.seg['energy-power'],
  signal: (p: Palette) => p.seg['servers-systems'],
  good: (p: Palette) => p.seg['foundation-models'],
  bad: (p: Palette) => p.seg['foundry-packaging'],
} as const;

/** Unit box with a one-segment chamfer: catches the studio highlights for ~100 triangles. */
export const chamferBox = (ctx: SceneContext, radius: number) =>
  ctx.track(new RoundedBoxGeometry(1, 1, 1, 1, radius));

/** A flat rectangular ring on the XZ plane, facing up (die outlines). */
export function ringGeometry(ctx: SceneContext, w: number, d: number, line: number): BufferGeometry {
  const o: [number, number][] = [
    [-w / 2, -d / 2],
    [w / 2, -d / 2],
    [w / 2, d / 2],
    [-w / 2, d / 2],
  ];
  const pos: number[] = [];
  const nor: number[] = [];
  const idx: number[] = [];
  for (const [x, z] of o) {
    pos.push(x, 0, z, x - Math.sign(x) * line, 0, z - Math.sign(z) * line);
    nor.push(0, 1, 0, 0, 1, 0);
  }
  for (let i = 0; i < 4; i++) {
    const a = i * 2;
    const b = ((i + 1) % 4) * 2;
    idx.push(a, a + 1, b, b, a + 1, b + 1);
  }
  const g = ctx.track(new BufferGeometry());
  g.setAttribute('position', new Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new Float32BufferAttribute(nor, 3));
  g.setIndex(idx);
  return g;
}

/** World-space corners of a local rectangle on an object's XZ plane (at height y). */
export function worldCorners(obj: Object3D, hx: number, hz: number, y: number): [number, number, number][] {
  obj.updateWorldMatrix(true, false);
  const e = obj.matrixWorld.elements;
  const corner = (x: number, z: number): [number, number, number] => [
    e[0]! * x + e[4]! * y + e[8]! * z + e[12]!,
    e[1]! * x + e[5]! * y + e[9]! * z + e[13]!,
    e[2]! * x + e[6]! * y + e[10]! * z + e[14]!,
  ];
  return [corner(-hx, -hz), corner(hx, -hz), corner(hx, hz), corner(-hx, hz)];
}

/**
 * A zoom callout: a pale translucent sheet between the edge of a small area on one part and the edge
 * of its magnified copy next door, with a line along both sides.
 */
export class Zoom {
  readonly group = new Group();
  private readonly pos: Float32BufferAttribute;
  private readonly edges: Lines;

  /** `over`: draw across whatever lies between the two edges (parts of the same flat surface). */
  constructor(ctx: SceneContext, over = false) {
    const g = ctx.track(new BufferGeometry());
    this.pos = new Float32BufferAttribute(new Float32Array(4 * 3), 3);
    this.pos.setUsage(DynamicDrawUsage);
    g.setAttribute('position', this.pos);
    g.setIndex([0, 1, 2, 0, 2, 3]);
    const mat = ctx.materials.basic(() => WHITE, {
      transparent: true,
      opacity: 0.4,
      depthWrite: false,
      depthTest: !over,
      side: DoubleSide,
    });
    const face = new Mesh(g, mat);
    face.onBeforeRender = () => {
      mat.opacity = ctx.theme === 'dark' ? 0.12 : 0.45;
    };
    face.frustumCulled = false;
    face.renderOrder = 2;
    face.raycast = () => {};
    this.edges = new Lines(ctx, ctx.materials.line('highlight', { transparent: true, opacity: 0.9, depthTest: !over }), 2);
    this.edges.object.renderOrder = 3;
    this.group.add(face, this.edges.object);
  }

  /** `a` and `b`: the two facing edges, each as [start, end] in the same direction. */
  set(a: readonly [number, number, number][], b: readonly [number, number, number][]): void {
    const [a0, a1, b0, b1] = [a[0]!, a[1]!, b[0]!, b[1]!];
    [a0, a1, b1, b0].forEach((v, i) => this.pos.setXYZ(i, v[0], v[1], v[2]));
    this.pos.needsUpdate = true;
    this.edges.set([a0, b0, a1, b1]);
  }
}

export interface LeaderLink {
  label: LabelHandle;
  /** The feature (gets a dot) … */
  from: readonly [number, number, number];
  /** … and the end of the line, at the label. */
  to: readonly [number, number, number];
}

/**
 * Thin leader lines from a feature to its label beside the subject. A line is drawn only while the
 * label layer has actually placed its label (narrow stages may cull one).
 */
export class Leaders {
  readonly group = new Group();
  private readonly lines: Lines;
  private readonly dots: InstancedMesh;
  private links: readonly LeaderLink[] = [];
  private readonly at: Matrix4 = new Matrix4();
  private mask = -1;
  private timer = 0;

  constructor(
    private readonly ctx: SceneContext,
    max: number,
    dot = 0.035,
  ) {
    const ink = (p: Palette) => p.fg.clone().lerp(p.bg, p.theme === 'dark' ? 0.1 : 0.2);
    this.lines = new Lines(ctx, ctx.materials.line(ink, { transparent: true, opacity: 0.9 }), max);
    this.lines.object.renderOrder = 6;
    this.dots = new InstancedMesh(ctx.track(new SphereGeometry(dot, 12, 8)), ctx.materials.basic(ink), max);
    this.dots.frustumCulled = false;
    this.dots.raycast = () => {};
    this.dots.count = 0;
    ctx.track({ dispose: () => this.dots.dispose() });
    ctx.track({ dispose: () => window.clearTimeout(this.timer) });
    this.group.add(this.lines.object, this.dots);
  }

  /** `matrix`: the space the points are given in (default: world). */
  set(links: readonly LeaderLink[], matrix?: Matrix4): void {
    this.links = links;
    if (matrix) this.at.copy(matrix);
    else this.at.identity();
    this.mask = -1;
    this.sync();
    // (labels are placed after a frame: with no frames coming, catch up once the burst has ended)
    window.clearTimeout(this.timer);
    this.timer = window.setTimeout(() => this.sync(), 180);
  }

  /** Call every frame. */
  sync(): void {
    let mask = 0;
    this.links.forEach((l, i) => (mask |= l.label.shown ? 1 << i : 0));
    if (mask === this.mask) return;
    this.mask = mask;
    const pts: [number, number, number][] = [];
    for (const l of this.links) {
      if (!l.label.shown) continue;
      for (const q of [l.from, l.to]) {
        const v = V_L.set(...q).applyMatrix4(this.at);
        pts.push([v.x, v.y, v.z]);
      }
    }
    this.lines.set(pts);
    this.dots.count = pts.length >> 1;
    for (let i = 0; i < this.dots.count; i++) this.dots.setMatrixAt(i, M4.makeTranslation(...pts[i * 2]!));
    this.dots.instanceMatrix.needsUpdate = true;
    this.ctx.invalidate();
  }
}
const V_L = new Vector3();

/**
 * ctx.setPose scales a pose's distance by |portrait| / |landscape| on portrait stages. Use this to
 * pass a pose that was authored for the portrait layout as-is (it pre-divides that factor).
 */
export function exactPose(ctx: SceneContext, pose: CameraPose): CameraPose {
  const cam = ctx.meta.camera;
  if (!ctx.size.portrait || !cam.portrait?.position) return pose;
  const v3 = (p: Vec3Like) => (p instanceof Vector3 ? p.clone() : new Vector3(p[0], p[1], p[2]));
  const main = v3(cam.position).distanceTo(v3(cam.target));
  const port = v3(cam.portrait.position).distanceTo(v3(cam.portrait.target ?? cam.target));
  const k = main > 0 ? port / main : 1;
  const t = v3(pose.target);
  const p = v3(pose.position).sub(t).divideScalar(k).add(t);
  return { ...pose, position: [p.x, p.y, p.z] };
}

/** The eight corners of a box. */
export const corners = (b: Aabb): Vector3[] =>
  [b[0], b[3]].flatMap((x) => [b[1], b[4]].flatMap((y) => [b[2], b[5]].map((z) => new Vector3(x, y, z))));

/** Stage pixels to keep free of the subject on each side (labels go there). */
export type Pads = readonly [left: number, right: number, top: number, bottom: number];

const V_F = new Vector3();
const V_R = new Vector3();
const V_U = new Vector3();
/**
 * The closest camera that still shows every point inside the stage minus `pads`, looking along the
 * given azimuth / elevation (degrees; azimuth 0 = from the front, positive = from the right).
 * The result goes straight into ctx.setPose on any stage shape.
 */
export function fitView(
  ctx: SceneContext,
  points: readonly Vector3[],
  azimuth: number,
  elevation: number,
  pads: Pads,
): CameraPose {
  const az = (azimuth * Math.PI) / 180;
  const el = (elevation * Math.PI) / 180;
  V_F.set(-Math.sin(az) * Math.cos(el), -Math.sin(el), -Math.cos(az) * Math.cos(el));
  V_R.set(Math.cos(az), 0, -Math.sin(az));
  V_U.crossVectors(V_R, V_F);
  const w = Math.max(1, ctx.size.width);
  const h = Math.max(1, ctx.size.height);
  const ty = Math.tan((ctx.camera.fov * Math.PI) / 360);
  const tx = (ty * w) / h;
  // free window as view-space slopes
  const [l, r, t, b] = pads;
  const x0 = (-1 + (2 * l) / w) * tx;
  const x1 = (1 - (2 * r) / w) * tx;
  const y0 = (-1 + (2 * b) / h) * ty;
  const y1 = (1 - (2 * t) / h) * ty;
  let left = Infinity;
  let right = -Infinity;
  let low = Infinity;
  let high = -Infinity;
  let depth = 0;
  for (const p of points) {
    const px = p.dot(V_R);
    const py = p.dot(V_U);
    const pz = p.dot(V_F);
    depth += pz / points.length;
    left = Math.min(left, px - x0 * pz);
    right = Math.max(right, px - x1 * pz);
    low = Math.min(low, py - y0 * pz);
    high = Math.max(high, py - y1 * pz);
  }
  const cf = Math.min((left - right) / (x1 - x0), (low - high) / (y1 - y0));
  const cr = (left + x0 * cf + right + x1 * cf) / 2;
  const cu = (low + y0 * cf + high + y1 * cf) / 2;
  const pos = new Vector3().addScaledVector(V_R, cr).addScaledVector(V_U, cu).addScaledVector(V_F, cf);
  const target = pos.clone().addScaledVector(V_F, depth - cf);
  return exactPose(ctx, { position: [pos.x, pos.y, pos.z], target: [target.x, target.y, target.z] });
}

/** Default direction of the studio's key light (from the upper left, see core/studio.ts). */
const KEY_DIR = [-0.8, 1.35, 0.3] as const;
/**
 * Point the studio's shadow camera at what the current step shows. The studio sizes it once for the
 * whole scene; a tighter frustum gives crisper contact shadows. `dir` may also turn the key light.
 */
export function aimShadows(
  ctx: SceneContext,
  centre: readonly [number, number, number],
  extent: number,
  dir: readonly [number, number, number] = KEY_DIR,
): void {
  const key = ctx.scene
    .getObjectByName('studio-lights')
    ?.children.find((o): o is DirectionalLight => o instanceof DirectionalLight && o.castShadow);
  if (!key) return;
  key.target.position.set(...centre);
  key.position.set(centre[0] + dir[0] * extent, centre[1] + dir[1] * extent, centre[2] + dir[2] * extent);
  key.shadow.radius = 3;
  const c = key.shadow.camera;
  c.left = c.bottom = -extent;
  c.right = c.top = extent;
  c.near = 0.1;
  c.far = extent * 4;
  c.updateProjectionMatrix();
}
