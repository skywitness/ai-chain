/**
 * cowos — shared helpers: part colours derived from the palette (no hex), fade-to-background looks,
 * rounded plates with top-view UVs, grids whose instance order lets a quality tier draw a regular
 * subset, the faded floor grid, call-out lines and small maths utilities.
 */
import {
  BufferAttribute,
  BufferGeometry,
  Color,
  DirectionalLight,
  ExtrudeGeometry,
  Float32BufferAttribute,
  Group,
  LineBasicMaterial,
  LineSegments,
  Matrix4,
  Path,
  Quaternion,
  Shape,
  Vector3,
  type InstancedMesh,
  type Material,
  type Mesh,
  type MeshStandardMaterial,
  type Object3D,
} from 'three';
import type { StudioLights } from '../../core/lights';
import type { CameraPose, LabelHandle, LabelSpec, Palette, QualityTier, SceneContext, Vec3Like } from '../../core/types';

export type V3 = readonly [number, number, number];

/* ───────────────────────── colours ───────────────────────── */

const mix = (a: Color, b: Color, k: number) => a.clone().lerp(b, k);
const WHITE = new Color(1, 1, 1);

/** Material colours for package parts, all derived from palette tokens. Mixing is linear-light. */
export interface PartColors {
  /** Dark polished silicon (interposer, dies). */
  silicon: Color;
  /** Bright wiring on silicon. */
  wire: Color;
  copper: Color;
  /** Tin-silver solder and nickel parts. */
  solder: Color;
  /** Stiffener ring: a step darker than solder, so the package keeps its outline on a light page. */
  steel: Color;
  /** Substrate greens: solder mask (dark) and two ABF build-up films. */
  board: Color;
  abf: Color;
  abf2: Color;
  /** Glass-fibre core. */
  core: Color;
  /** Capacitors. */
  gold: Color;
  /** CoWoS-L organic interposer. */
  organic: Color;
  logic: Color;
  hbm: Color;
  /** Data dots, bright on dark silicon in both themes. */
  data: Color;
  power: Color;
  dielectric: Color;
  underfill: Color;
}

export function partColors(p: Palette): PartColors {
  const dark = p.theme === 'dark';
  const ink = dark ? p.bg : p.fg;
  const paper = dark ? p.fg : p.bg;
  const gold = p.seg['energy-power'];
  const copper = mix(p.seg['semi-equipment-materials'], gold, 0.35);
  const silicon = mix(ink, paper, dark ? 0.1 : 0.035).lerp(p.seg['networking-optics'], dark ? 0.16 : 0.12);
  return {
    silicon,
    wire: mix(gold, WHITE, 0.12),
    copper,
    solder: mix(ink, WHITE, dark ? 0.62 : 0.72),
    steel: mix(ink, WHITE, 0.4).lerp(p.seg['servers-systems'], 0.06),
    board: mix(p.seg['cloud-neocloud'], ink, dark ? 0.66 : 0.62),
    abf: mix(p.seg['cloud-neocloud'], ink, 0.25),
    abf2: mix(p.seg['cloud-neocloud'], WHITE, 0.3),
    core: mix(gold, WHITE, 0.72),
    gold: gold.clone(),
    organic: mix(gold, copper, 0.1),
    logic: p.seg['ai-accelerators'].clone(),
    hbm: p.seg['memory-storage'].clone(),
    data: mix(p.seg['datacenter-infra'], WHITE, 0.2),
    power: mix(p.seg['apps-agents'], WHITE, 0.25),
    dielectric: mix(p.seg['datacenter-infra'], WHITE, 0.35),
    underfill: mix(p.seg['cloud-neocloud'], ink, 0.45),
  };
}

/* ───────────────────────── looks: dimming and highlight ───────────────────────── */

interface Look {
  mat: MeshStandardMaterial;
  base: (p: Palette) => Color;
  group: string;
  hot: string;
  rough: number;
}

/**
 * Colours of every lit part. A part can be dimmed (faded toward the background while staying opaque, so
 * context keeps its shape and casts shadows) and heated (hotspot highlight). `paint()` writes both.
 */
export class Looks {
  private items: Look[] = [];
  private dims = new Map<string, number>();
  private heats = new Map<string, { v: number; tween: { cancel(): void } | null }>();
  constructor(private readonly ctx: SceneContext) {}

  add(mat: MeshStandardMaterial, group: string, hot: string, base: (p: Palette) => Color): MeshStandardMaterial {
    this.items.push({ mat, base, group, hot, rough: mat.roughness });
    return this.ctx.track(mat);
  }

  dim(group: string, a: number): void {
    this.dims.set(group, a);
  }

  heat(id: string, on: boolean): void {
    const e = this.heats.get(id) ?? { v: 0, tween: null };
    this.heats.set(id, e);
    e.tween?.cancel();
    const from = e.v;
    const to = on ? 1 : 0;
    e.tween = this.ctx.tween.run(
      (k) => {
        e.v = from + (to - from) * k;
        this.paint();
      },
      { duration: 200, ease: 'cubicOut', fade: true },
    );
  }

  paint(): void {
    const p = this.ctx.palette;
    const dark = p.theme === 'dark';
    for (const it of this.items) {
      // Dark pages need a stronger step: a dimmed part still glows against near-black.
      const a = Math.min(1, (this.dims.get(it.group) ?? 0) * (dark ? 1.55 : 1));
      const v = this.heats.get(it.hot)?.v ?? 0;
      it.mat.color.copy(it.base(p)).multiplyScalar(1 - (dark ? 0.86 : 0.74) * a);
      it.mat.emissive.copy(p.bg).multiplyScalar((dark ? 0.6 : 0.8) * a);
      if (v > 0) it.mat.emissive.add(new Color().copy(p.seg['energy-power']).multiplyScalar(v * (dark ? 0.3 : 0.24)));
      it.mat.roughness = it.rough + (1 - it.rough) * a;
    }
    this.ctx.invalidate();
  }

  dispose(): void {
    for (const e of this.heats.values()) e.tween?.cancel();
  }
}

/* ───────────────────────── geometry ───────────────────────── */

function roundedRect<T extends Path>(out: T, w: number, d: number, r: number): T {
  const x = w / 2;
  const z = d / 2;
  out.moveTo(-x + r, -z);
  out.lineTo(x - r, -z);
  out.absarc(x - r, -z + r, r, -Math.PI / 2, 0, false);
  out.lineTo(x, z - r);
  out.absarc(x - r, z - r, r, 0, Math.PI / 2, false);
  out.lineTo(-x + r, z);
  out.absarc(-x + r, z - r, r, Math.PI / 2, Math.PI, false);
  out.lineTo(-x, -z + r);
  out.absarc(-x + r, -z + r, r, Math.PI, Math.PI * 1.5, false);
  return out;
}

/**
 * Planar UVs in the plate's own frame for faces that look up or down (canvas top = back edge, canvas
 * left = −x). Side faces sample the border texel, which keeps them one clean colour.
 */
export function topUV<G extends BufferGeometry>(g: G, w: number, d: number): G {
  const pos = g.getAttribute('position');
  const nor = g.getAttribute('normal');
  const uv = g.getAttribute('uv');
  for (let i = 0; i < pos.count; i++) {
    if (Math.abs(nor.getY(i)) > 0.8) uv.setXY(i, (pos.getX(i) + w / 2) / w, 1 - (pos.getZ(i) + d / 2) / d);
    else uv.setXY(i, 0.002, 0.002);
  }
  uv.needsUpdate = true;
  return g;
}

/** A plate lying on y = 0 … h with rounded corners (plan view) and a small bevel. `hole` makes a frame. */
export function plate(w: number, d: number, h: number, r: number, bevel = 0, hole?: { w: number; d: number; r: number }): BufferGeometry {
  const s = roundedRect(new Shape(), w - 2 * bevel, d - 2 * bevel, Math.max(0.002, r - bevel));
  if (hole) s.holes.push(roundedRect(new Path(), hole.w + 2 * bevel, hole.d + 2 * bevel, hole.r + bevel));
  const g = new ExtrudeGeometry(s, {
    depth: h - 2 * bevel,
    bevelEnabled: bevel > 0,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 2,
    curveSegments: 5,
  });
  g.rotateX(-Math.PI / 2);
  g.translate(0, bevel, 0);
  return topUV(g, w, d);
}

/** Paint a two-tone part through a vertex colour attribute; `up` is the normal's y. */
export function tint(g: BufferGeometry, pick: (y: number, up: number) => Color): BufferGeometry {
  const pos = g.getAttribute('position');
  const nor = g.getAttribute('normal');
  const col = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) pick(pos.getY(i), nor.getY(i)).toArray(col, i * 3);
  g.setAttribute('color', new Float32BufferAttribute(col, 3));
  return g;
}

/* ───────────────────────── grids ───────────────────────── */

/**
 * Points of a regular grid, ordered so that prefixes are regular subsets:
 * [even/even] (double pitch) → [odd/odd] (with the first: a checkerboard) → the rest.
 */
export interface OrderedGrid {
  pts: [number, number][];
  quarter: number;
  half: number;
}

export function orderedGrid(x0: number, x1: number, z0: number, z1: number, pitch: number, keep?: (x: number, z: number) => boolean): OrderedGrid {
  const nx = Math.max(1, Math.floor((x1 - x0) / pitch + 1e-6) + 1);
  const nz = Math.max(1, Math.floor((z1 - z0) / pitch + 1e-6) + 1);
  const ox = (x0 + x1) / 2 - ((nx - 1) * pitch) / 2;
  const oz = (z0 + z1) / 2 - ((nz - 1) * pitch) / 2;
  const cls: [number, number][][] = [[], [], [], []];
  for (let i = 0; i < nx; i++)
    for (let j = 0; j < nz; j++) {
      const x = ox + i * pitch;
      const z = oz + j * pitch;
      if (keep && !keep(x, z)) continue;
      const c = i % 2 === 0 && j % 2 === 0 ? 0 : i % 2 === 1 && j % 2 === 1 ? 1 : 2 + (i % 2);
      cls[c]!.push([x, z]);
    }
  return { pts: cls.flat(), quarter: cls[0]!.length, half: cls[0]!.length + cls[1]!.length };
}

/** Concatenate grids keeping the tier-subset property (all quarters, then the halves, then the rest). */
export function joinGrids(grids: OrderedGrid[]): OrderedGrid {
  const a: [number, number][] = [];
  const b: [number, number][] = [];
  const c: [number, number][] = [];
  for (const g of grids) {
    a.push(...g.pts.slice(0, g.quarter));
    b.push(...g.pts.slice(g.quarter, g.half));
    c.push(...g.pts.slice(g.half));
  }
  return { pts: [...a, ...b, ...c], quarter: a.length, half: a.length + b.length };
}

/** How many grid instances a tier draws: high = all, medium = checkerboard, low = double pitch. */
export function tierCount(g: OrderedGrid, tier: QualityTier): number {
  if (tier.particles >= 0.99) return g.pts.length;
  if (tier.particles >= 0.4) return g.half;
  return g.quarter;
}

const m4 = new Matrix4();
const q0 = new Quaternion();
const vp = new Vector3();
const vs = new Vector3();

/** Write translation matrices for a grid at height y. */
export function placeGrid(mesh: InstancedMesh, g: OrderedGrid, y: number): void {
  g.pts.forEach(([x, z], i) => setMatrix(mesh, i, x, y, z, 1, 1, 1));
  mesh.instanceMatrix.needsUpdate = true;
  mesh.computeBoundingSphere();
}

export function setMatrix(mesh: InstancedMesh, i: number, x: number, y: number, z: number, sx: number, sy: number, sz: number): void {
  mesh.setMatrixAt(i, m4.compose(vp.set(x, y, z), q0, vs.set(sx, sy, sz)));
}

/* ───────────────────────── floor ───────────────────────── */

export interface Floor {
  group: Group;
  apply(p: Palette): void;
}

/** A faded square grid; the studio floor adds the real contact shadow. */
export function buildFloor(ctx: SceneContext, radius: number, step: number): Floor {
  const pos: number[] = [];
  const fade: number[] = [];
  const pieces = 14;
  const n = Math.floor(radius / step);
  const add = (ax: number, az: number, bx: number, bz: number) => {
    for (let i = 0; i < pieces; i++)
      for (const t of [i / pieces, (i + 1) / pieces]) {
        const x = ax + (bx - ax) * t;
        const z = az + (bz - az) * t;
        pos.push(x, 0, z);
        const r = Math.hypot(x, z) / radius;
        fade.push(Math.max(0, 1 - r * r) ** 1.7);
      }
  };
  for (let i = -n; i <= n; i++) {
    add(i * step, -radius, i * step, radius);
    add(-radius, i * step, radius, i * step);
  }
  const geo = ctx.track(new BufferGeometry());
  geo.setAttribute('position', new Float32BufferAttribute(pos, 3));
  const col = new Float32BufferAttribute(new Float32Array((pos.length / 3) * 4), 4);
  geo.setAttribute('color', col);
  const mat = ctx.track(new LineBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, toneMapped: false }));
  const lines = new LineSegments(geo, mat);
  lines.renderOrder = -2;
  const group = new Group();
  group.add(lines);
  return {
    group,
    apply(p) {
      const dark = p.theme === 'dark';
      const a = dark ? 0.7 : 0.8;
      for (let i = 0; i < fade.length; i++) col.setXYZW(i, p.grid.r, p.grid.g, p.grid.b, (fade[i] ?? 0) * a);
      col.needsUpdate = true;
    },
  };
}

/* ───────────────────────── call-outs ───────────────────────── */

export interface CalloutSpec extends Pick<LabelSpec, 'text' | 'kind' | 'align' | 'offset' | 'hotspot'> {
  /** The part (local to `object`) the line starts from, and the free spot next to the subject where the label sits. */
  from: V3;
  to: V3;
}
interface Callout {
  spec: CalloutSpec;
  object: Object3D;
  label: LabelHandle;
  on: boolean;
}

/**
 * Labels that stand beside the subject, tied to their part with one thin line. The line follows the label:
 * when the label layer drops a label (narrow stage, turned view), its line goes too.
 */
export class Callouts {
  readonly lines: LineSegments;
  private readonly pos: Float32Array;
  private readonly items = new Map<string, Callout>();
  private readonly mat: LineBasicMaterial;
  private readonly a = new Vector3();
  private settle = 0;

  constructor(
    private readonly ctx: SceneContext,
    max: number,
  ) {
    this.pos = new Float32Array(max * 6);
    const g = ctx.track(new BufferGeometry());
    g.setAttribute('position', new BufferAttribute(this.pos, 3));
    this.mat = ctx.materials.line('fg', { transparent: true, opacity: 0.6, depthTest: false });
    this.lines = new LineSegments(g, this.mat);
    this.lines.frustumCulled = false;
    this.lines.renderOrder = 15;
  }

  add(id: string, object: Object3D, spec: CalloutSpec, priority: number): void {
    const label = this.ctx.labels.add({ ...spec, object, position: spec.to, priority, visible: false });
    this.items.set(id, { spec: { ...spec }, object, label, on: false });
  }

  set(id: string, patch: Partial<CalloutSpec>): void {
    const c = this.items.get(id);
    if (!c) return;
    Object.assign(c.spec, patch);
    const { from: _from, to, ...rest } = c.spec;
    c.label.set({ ...rest, position: to });
  }

  swatch(id: string, css: string): void {
    this.items.get(id)?.label.set({ swatch: css });
  }

  /** Show exactly these call-outs. */
  show(ids: readonly string[]): void {
    for (const [id, c] of this.items) {
      c.on = ids.includes(id);
      c.label.set({ visible: c.on });
    }
    this.settle = 3;
  }

  /** Call from the scene's update(); true = one more frame, so lines settle after a layout change. */
  update(): boolean {
    let i = 0;
    for (const c of this.items.values()) {
      const f = i * 6;
      if (c.on && c.label.shown) {
        this.a.set(...c.spec.from).applyMatrix4(c.object.matrixWorld).toArray(this.pos, f);
        this.a.set(...c.spec.to).applyMatrix4(c.object.matrixWorld).toArray(this.pos, f + 3);
      } else this.pos.fill(0, f, f + 6);
      i++;
    }
    this.lines.geometry.getAttribute('position').needsUpdate = true;
    if (this.settle <= 0) return false;
    this.settle--;
    return true;
  }
}

/* ───────────────────────── camera ───────────────────────── */

const vec = (a: Vec3Like) => (a instanceof Vector3 ? a.clone() : new Vector3(a[0], a[1], a[2]));

/** Camera pose from a target, azimuth (0 = front, 90 = from +x), elevation and distance. */
export function orbit(target: V3, azimuth: number, elevation: number, dist: number, fov = 34): CameraPose {
  const a = (azimuth * Math.PI) / 180;
  const e = (elevation * Math.PI) / 180;
  const round = (x: number) => Math.round(x * 1000) / 1000;
  return {
    position: [round(target[0] + dist * Math.sin(a) * Math.cos(e)), round(target[1] + dist * Math.sin(e)), round(target[2] + dist * Math.cos(a) * Math.cos(e))],
    target,
    fov,
  };
}

/** Slide a pose sideways / down in shares of its distance (the subject moves left / up); `back` moves it away first. */
export function pan(p: CameraPose, right: number, down: number, back = 1): CameraPose {
  const t = vec(p.target);
  const q = vec(p.position).sub(t).multiplyScalar(back).add(t);
  const look = t.clone().sub(q);
  const d = look.length();
  const r = look.clone().cross(new Vector3(0, 1, 0)).normalize();
  const u = r.clone().cross(look).normalize();
  const o = r.multiplyScalar(right * d).addScaledVector(u, -down * d);
  return { ...p, position: q.add(o), target: t.add(o) };
}

/**
 * ctx.setPose scales a pose's distance by |portrait home| / |home| on portrait stages; undo that, so an
 * explicit portrait pose ends up exactly where it is written.
 */
export function exact(ctx: SceneContext, p: CameraPose): CameraPose {
  const cam = ctx.meta.camera;
  if (!ctx.size.portrait || !cam.portrait?.position) return p;
  const k = vec(cam.position).distanceTo(vec(cam.target)) / vec(cam.portrait.position).distanceTo(vec(cam.portrait.target ?? cam.target));
  const t = vec(p.target);
  return { ...p, position: vec(p.position).sub(t).multiplyScalar(k).add(t) };
}

/** Phone-sized landscape stages (4:3): short labels, and the subject sits above the control panel. */
export const isCompact = (ctx: SceneContext): boolean => !ctx.size.portrait && ctx.size.width < 520;

/* ───────────────────────── misc ───────────────────────── */

export const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
export const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
export const smooth = (a: number, b: number, x: number) => {
  const t = clamp01((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};

/** Make a mesh pick-only (invisible but raycastable, per the picker contract). */
export function pickProxy(mesh: Mesh): Mesh {
  (mesh.material as Material).visible = false;
  return mesh;
}

/** The rim light mirrors off large flat die tops; keep it as an edge accent only. Call after `lights.apply`. */
export function dampRim(lights: StudioLights, k = 0.4): void {
  const rim = lights.group.children[2];
  if (rim instanceof DirectionalLight) rim.intensity *= k;
}
