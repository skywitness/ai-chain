/**
 * gpu-scale — scene-private helpers: palette tones, geometry builders, merged vertex-coloured parts
 * (one draw call for many tones), an instanced-part group with per-instance hotspots, a highlighter,
 * the rack-front texture atlas, hotspot cards, the floor grid and per-step shadow focus.
 */
import {
  BoxGeometry,
  BufferGeometry,
  Color,
  Curve,
  CylinderGeometry,
  DirectionalLight,
  Float32BufferAttribute,
  InstancedMesh,
  LineBasicMaterial,
  LineSegments,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  Quaternion,
  TubeGeometry,
  Vector3,
  type CanvasTexture,
  type Material,
  type MeshStandardMaterialParameters,
  type Object3D,
} from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { CameraPose, CardContent, CardItem, LabelHandle, Palette, SceneContext, Vec3Like } from '../../core/types';
import { toVec3 } from '../../core/tween';
import { canvasTexture } from '../../kit/canvasTex';
import json from './meta.json';

export type Ctx = SceneContext;
export type Tone = (p: Palette) => Color;

/* ───────────────────────── palette tones ───────────────────────── */

export const WHITE = new Color(1, 1, 1);
export const mix = (a: Color, b: Color, t: number) => a.clone().lerp(b, t);
export const dk = (p: Palette) => p.theme === 'dark';
/** The colour a hue sinks into to get darker without going grey: ink on light, the stage on dark. */
const deep = (p: Palette) => (dk(p) ? p.bg : p.fg);

/**
 * Tones of the diorama. Structure is navy ink and light steel; every function keeps one vivid hue
 * on every scale level: GPU violet, HBM pink, CPU cyan, compute trays blue, NVLink indigo, power and
 * data gold, coolant blue → red, boards green.
 */
export const T = {
  /** Cabinets, chip housings: navy ink (a lighter slate-navy on the dark stage). */
  ink: (p: Palette) => (dk(p) ? mix(p.bg, p.seg['networking-optics'], 0.24).lerp(p.fg, 0.08) : mix(p.fg, p.seg['networking-optics'], 0.09)),
  /** Sheet metal of tray bodies. */
  steel: (p: Palette) => (dk(p) ? mix(p.bg, p.fg, 0.56) : mix(WHITE, p.muted, 0.44)),
  /** Bright metal: cold plates, rails, lids. */
  metal: (p: Palette) => (dk(p) ? mix(p.bg, p.fg, 0.7) : mix(WHITE, p.muted, 0.34)),
  /** Printed circuit board. */
  pcb: (p: Palette) => mix(p.seg['cloud-neocloud'], deep(p), dk(p) ? 0.64 : 0.66),
  /** Package substrate: a brighter green than the board under it. */
  substrate: (p: Palette) => mix(p.seg['cloud-neocloud'], deep(p), dk(p) ? 0.4 : 0.34),
  /** Interposer: polished navy silicon, the same as in the cowos and hbm scenes. */
  silicon: (p: Palette) => mix(dk(p) ? mix(p.bg, p.fg, 0.03) : p.fg, p.seg['networking-optics'], dk(p) ? 0.13 : 0.08),
  /** Bare die silicon: dark, so the vivid patterns on it read. */
  die: (p: Palette) => (dk(p) ? mix(p.fg, p.bg, 0.9) : mix(p.fg, p.bg, 0.12)).lerp(p.seg['ai-accelerators'], 0.24),
  gpu: (p: Palette) => p.seg['ai-accelerators'].clone(),
  hbm: (p: Palette) => p.seg['memory-storage'].clone(),
  cpu: (p: Palette) => p.seg['datacenter-infra'].clone(),
  compute: (p: Palette) => p.seg['servers-systems'].clone(),
  nvlink: (p: Palette) => p.seg['networking-optics'].clone(),
  power: (p: Palette) => p.seg['energy-power'].clone(),
  cache: (p: Palette) => p.seg['servers-systems'].clone(),
  cold: (p: Palette) => mix(p.seg['servers-systems'], WHITE, 0.08),
  warm: (p: Palette) => p.seg['energy-power'].clone(),
  hot: (p: Palette) => mix(p.seg['semi-equipment-materials'], p.seg['foundry-packaging'], 0.55),
  copper: (p: Palette) => mix(p.seg['semi-equipment-materials'], p.seg['energy-power'], 0.35).lerp(WHITE, 0.12),
  /** Data in motion and optical fibre: the site-wide warm yellow. */
  data: (p: Palette) => mix(p.seg['apps-agents'], p.seg['energy-power'], 0.3).lerp(WHITE, 0.2),
  white: () => WHITE.clone(),
};

/** `hue` lightened toward white (k > 0) or deepened toward ink / the stage (k < 0). */
export const shade = (hue: Tone, k: number): Tone => (p) => hue(p).lerp(k > 0 ? WHITE : deep(p), Math.abs(k));

/* ───────────────────────── geometry ───────────────────────── */

export function bx(w: number, h: number, d: number, x = 0, y = 0, z = 0): BufferGeometry {
  return new BoxGeometry(w, h, d).translate(x, y, z);
}

export function rb(w: number, h: number, d: number, r: number, x = 0, y = 0, z = 0, seg = 1): BufferGeometry {
  return new RoundedBoxGeometry(w, h, d, seg, Math.min(r, w / 2, h / 2, d / 2) * 0.999).translate(x, y, z);
}

export function cyl(r: number, h: number, x = 0, y = 0, z = 0, axis: 'x' | 'y' | 'z' = 'y', seg = 12, r2 = r): BufferGeometry {
  const g = new CylinderGeometry(r2, r, h, seg, 1);
  if (axis === 'x') g.rotateZ(Math.PI / 2);
  if (axis === 'z') g.rotateX(Math.PI / 2);
  return g.translate(x, y, z);
}

/** Round the corners of a polyline: straight runs keep only their ends, corners get `n` steps. */
export function rounded(pts: readonly Vector3[], r: number, n = 5): Vector3[] {
  const out = [pts[0]!.clone()];
  for (let i = 1; i < pts.length - 1; i++) {
    const c = pts[i]!;
    const a = pts[i - 1]!.clone().sub(c);
    const b = pts[i + 1]!.clone().sub(c);
    const k = Math.min(r, a.length() * 0.49, b.length() * 0.49);
    const p0 = c.clone().add(a.setLength(k));
    const p1 = c.clone().add(b.setLength(k));
    for (let s = 0; s <= n; s++) {
      const t = s / n;
      out.push(
        p0
          .clone()
          .multiplyScalar((1 - t) * (1 - t))
          .addScaledVector(c, 2 * t * (1 - t))
          .addScaledVector(p1, t * t),
      );
    }
  }
  out.push(pts[pts.length - 1]!.clone());
  return out;
}

/** A curve through given points, one tube ring per point (long straight pipes stay cheap). */
class Poly extends Curve<Vector3> {
  constructor(readonly p: readonly Vector3[]) {
    super();
  }
  override getPoint(t: number, out = new Vector3()): Vector3 {
    return out.copy(this.p[Math.round(t * (this.p.length - 1))]!);
  }
  override getPointAt(u: number, out?: Vector3): Vector3 {
    return this.getPoint(u, out);
  }
  override getTangentAt(u: number, out = new Vector3()): Vector3 {
    const i = Math.round(u * (this.p.length - 1));
    const a = this.p[Math.max(0, i - 1)]!;
    const c = this.p[i]!;
    const b = this.p[Math.min(this.p.length - 1, i + 1)]!;
    const d0 = c.clone().sub(a).normalize();
    return out.copy(b).sub(c).normalize().add(d0).normalize();
  }
}

/** A pipe along a polyline with rounded corners. */
export function pipe(pts: readonly Vector3[], radius: number, corner = radius * 3, radial = 8, n = 5): BufferGeometry {
  const p = rounded(pts, corner, n);
  return new TubeGeometry(new Poly(p), p.length - 1, radius, radial, false);
}

const _q = new Quaternion();
const _s = new Vector3();
const _p = new Vector3();
const _up = new Vector3(0, 1, 0);
/** Compose a matrix from position, scale and a Y rotation. */
export function mat(x: number, y: number, z: number, sx = 1, sy = 1, sz = 1, rotY = 0): Matrix4 {
  _q.setFromAxisAngle(_up, rotY);
  return new Matrix4().compose(_p.set(x, y, z), _q, _s.set(sx, sy, sz));
}

const _hl = new Color();
/**
 * Hover highlight that stays clean on every hue: dark and saturated parts get lighter, pale parts turn
 * warm yellow (mixing the highlight straight into navy or blue would make brown).
 */
function lightUp(c: Color, p: Palette, amount: number): Color {
  const luma = 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b;
  return c.lerp(_hl.copy(p.seg['servers-systems']).lerp(WHITE, 0.6).lerp(T.data(p), Math.min(1, luma * 2)), amount);
}

/* ───────────────────────── merged, vertex-coloured parts ───────────────────────── */

export interface Paintable {
  paint(p: Palette, hot: ReadonlySet<string> | null, amount?: number): void;
}

/** Collects geometry with a tone and a hotspot id per piece. */
export class Parts {
  readonly list: { g: BufferGeometry; tone: Tone; id: string | null }[] = [];
  add(tone: Tone, id: string | null, ...geos: BufferGeometry[]): this {
    for (const g of geos) this.list.push({ g, tone, id });
    return this;
  }
}

/**
 * Many pieces with different tones as ONE mesh: colours live in a vertex attribute and are repainted
 * for a theme change or a highlight. With `at`, the whole assembly is instanced.
 */
export class Painted implements Paintable {
  readonly mesh: Mesh<BufferGeometry, MeshStandardMaterial>;
  readonly mat: MeshStandardMaterial;
  private readonly ranges: { from: number; to: number; tone: Tone; id: string | null }[] = [];
  private readonly c = new Color();

  constructor(ctx: Ctx, parts: Parts, params: MeshStandardMaterialParameters & { at?: readonly Matrix4[]; share?: MeshStandardMaterial } = {}) {
    const { at, share, ...mp } = params;
    const textured = !!(mp.map ?? share?.map);
    let n = 0;
    const flat = parts.list.map(({ g, tone, id }) => {
      const f = g.index ? g.toNonIndexed() : g;
      if (f !== g) g.dispose();
      if (!textured) f.deleteAttribute('uv');
      const count = f.getAttribute('position').count;
      this.ranges.push({ from: n, to: n + count, tone, id });
      n += count;
      return f;
    });
    const geo = ctx.track(mergeGeometries(flat, false) ?? new BufferGeometry());
    for (const f of flat) f.dispose();
    geo.setAttribute('color', new Float32BufferAttribute(new Float32Array(n * 3), 3));
    this.mat = share ?? ctx.track(new MeshStandardMaterial({ roughness: 0.5, metalness: 0.12, vertexColors: true, ...mp }));
    if (at) {
      const im = new InstancedMesh(geo, this.mat, at.length);
      at.forEach((m, i) => im.setMatrixAt(i, m));
      ctx.track({ dispose: () => im.dispose() });
      this.mesh = im;
    } else this.mesh = new Mesh(geo, this.mat);
  }

  paint(p: Palette, hot: ReadonlySet<string> | null, amount = 0.45): void {
    const col = this.mesh.geometry.getAttribute('color') as Float32BufferAttribute;
    for (const r of this.ranges) {
      this.c.copy(r.tone(p));
      if (hot && r.id && hot.has(r.id)) lightUp(this.c, p, amount);
      for (let i = r.from; i < r.to; i++) col.setXYZ(i, this.c.r, this.c.g, this.c.b);
    }
    col.needsUpdate = true;
  }
}

/* ───────────────────────── instanced parts with hotspots ───────────────────────── */

export interface InstItem {
  m: Matrix4;
  tone: Tone;
  id?: string | null;
}

/** An InstancedMesh whose instances carry a palette tone and an optional hotspot id. */
export class Inst implements Paintable {
  readonly mesh: InstancedMesh;
  items: InstItem[];
  private readonly c = new Color();

  constructor(ctx: Ctx, geo: BufferGeometry, material: Material, items: InstItem[]) {
    this.mesh = new InstancedMesh(geo, material, Math.max(1, items.length));
    this.items = items;
    this.mesh.count = items.length;
    items.forEach((it, i) => this.mesh.setMatrixAt(i, it.m));
    this.mesh.setColorAt(0, this.c);
    ctx.track({ dispose: () => this.mesh.dispose() });
  }

  setMatrices(): void {
    this.items.forEach((it, i) => this.mesh.setMatrixAt(i, it.m));
    this.mesh.instanceMatrix.needsUpdate = true;
    this.mesh.computeBoundingSphere();
  }

  paint(p: Palette, hot: ReadonlySet<string> | null, amount = 0.45): void {
    this.items.forEach((it, i) => {
      this.c.copy(it.tone(p));
      if (hot && it.id && hot.has(it.id)) lightUp(this.c, p, amount);
      this.mesh.setColorAt(i, this.c);
    });
    if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true;
  }

  idAt = (h: { instanceId?: number }): string | null => (h.instanceId !== undefined ? (this.items[h.instanceId]?.id ?? null) : null);
}

/* ───────────────────────── highlight ───────────────────────── */

/** Repaints every part of a variant for the current theme and the hovered hotspot. */
export class Highlighter {
  private hot: string | null = null;
  private readonly parts: Paintable[] = [];

  /** `aliases[id]` = other hotspot ids that light up together with `id` (e.g. the whole rack). */
  constructor(
    private readonly ctx: Ctx,
    private readonly aliases: Record<string, readonly string[]> = {},
  ) {}

  add<P extends Paintable>(part: P): P {
    this.parts.push(part);
    return part;
  }

  set(id: string, on: boolean): void {
    if (on) this.hot = id;
    else if (this.hot === id) this.hot = null;
    this.apply();
  }

  apply(): void {
    const set = this.hot ? new Set([this.hot, ...(this.aliases[this.hot] ?? [])]) : null;
    for (const i of this.parts) i.paint(this.ctx.palette, set);
    this.ctx.invalidate();
  }
}

/** An invisible box that makes a region of a merged mesh pickable for one hotspot. */
export function pickBox(ctx: Ctx, parent: Object3D, id: string, size: readonly [number, number, number], at: readonly [number, number, number]): Mesh {
  const m = new Mesh(ctx.track(new BoxGeometry(...size)), ctx.track(new MeshBasicMaterial({ visible: false })));
  m.position.set(...at);
  parent.add(m);
  ctx.picker.add(m, { id });
  return m;
}

/* ───────────────────────── hotspots & cards ───────────────────────── */

const TEXT = new Map((json.hotspots ?? []).map((h) => [h.id, h]));

/** Glossary / chain links and typical participants (示意) shown inside the cards. */
const LINKS: Record<string, { href: string; label: string; items?: CardItem[]; note?: string }> = {
  'gpu-package': {
    href: '/learn/advanced-packaging-intro/',
    label: '延伸閱讀：先進封裝入門 →',
    items: [
      { label: 'CoWoS', meta: '名詞解釋', href: '/glossary/#cowos' },
      { label: '台積電', meta: '晶圓製造與 CoWoS 封裝', href: '/companies/tsmc/' },
    ],
  },
  superchip: {
    href: '/chain/ai-accelerators/',
    label: '前往 AI 晶片環節 →',
    items: [
      { label: '輝達（NVIDIA）', href: '/companies/nvidia/' },
      { label: '為什麼 AI 需要 GPU？', meta: '學習', href: '/learn/why-gpus/' },
    ],
  },
  'compute-tray': {
    href: '/chain/servers-systems/',
    label: '前往伺服器與系統環節 →',
    items: [{ label: 'AI 伺服器', meta: '名詞解釋', href: '/glossary/#ai-server' }],
  },
  'nvlink-switch': {
    href: '/glossary/#nvlink',
    label: '名詞解釋：NVLink →',
    items: [{ label: 'scale-up', meta: '名詞解釋', href: '/glossary/#scale-up' }],
  },
  'nvl72-rack': {
    href: '/glossary/#nvl72',
    label: '名詞解釋：NVL72 →',
    items: [{ label: 'AI 叢集網路：Scale-up 與 Scale-out', meta: '學習', href: '/learn/networking-for-ai/' }],
  },
  'ai-pod': {
    href: '/learn/networking-for-ai/',
    label: '延伸閱讀：Scale-up 與 Scale-out →',
    items: [{ label: 'scale-out', meta: '名詞解釋', href: '/glossary/#scale-out' }],
  },
  'sm-array': {
    href: '/learn/gpu-architecture/',
    label: '延伸閱讀：GPU 與 AI 加速器架構 →',
    items: [{ label: 'CUDA', meta: '名詞解釋', href: '/glossary/#cuda' }],
  },
  'tensor-core': {
    href: '/glossary/#tensor-core',
    label: '名詞解釋：Tensor Core →',
    items: [{ label: 'GPU 與 AI 加速器架構', meta: '學習', href: '/learn/gpu-architecture/' }],
  },
  'l2-cache': { href: '/glossary/#sram', label: '名詞解釋：SRAM →' },
  hbm: {
    href: '/learn/memory-and-hbm/',
    label: '延伸閱讀：記憶體牆與 HBM →',
    note: 'HBM 供應商',
    items: [
      { label: 'SK 海力士', href: '/companies/sk-hynix/' },
      { label: '美光', href: '/companies/micron/' },
      { label: '三星電子', href: '/companies/samsung-electronics/' },
      { label: 'TSV 矽穿孔', meta: '名詞解釋', href: '/glossary/#tsv' },
    ],
  },
  'nvlink-io': {
    href: '/glossary/#serdes',
    label: '名詞解釋：SerDes →',
    items: [{ label: '光罩尺寸上限', meta: '名詞解釋', href: '/glossary/#reticle-limit' }],
  },
  power: {
    href: '/glossary/#psu',
    label: '名詞解釋：電源供應器 →',
    note: '常見參與者（示意，非完整名單）',
    items: [
      { label: '台達電', href: '/companies/delta-electronics/' },
      { label: '光寶科', href: '/companies/lite-on/' },
      { label: '800V 直流供電', meta: '名詞解釋', href: '/glossary/#800v-dc' },
    ],
  },
  'liquid-cooling': {
    href: '/learn/datacenter-power-cooling/',
    label: '延伸閱讀：資料中心電力與散熱 →',
    note: '常見參與者（示意，非完整名單）',
    items: [
      { label: '奇鋐', meta: '冷板・液冷模組', href: '/companies/avc/' },
      { label: '雙鴻', meta: '冷板・分歧管', href: '/companies/auras/' },
      { label: '台達電', meta: 'CDU', href: '/companies/delta-electronics/' },
      { label: 'CDU', meta: '名詞解釋', href: '/glossary/#cdu' },
    ],
  },
  'cable-spine': {
    href: '/glossary/#nvlink',
    label: '名詞解釋：NVLink →',
    note: '常見參與者（示意，非完整名單）',
    items: [
      { label: '安費諾', meta: '高速線纜・連接器', href: '/companies/amphenol/' },
      { label: '貿聯-KY', meta: '線材', href: '/companies/bizlink/' },
    ],
  },
  'rack-integration': {
    href: '/chain/servers-systems/',
    label: '前往伺服器與系統環節 →',
    note: '常見參與者（示意，非完整名單）',
    items: [
      { label: '鴻海', meta: '整櫃組裝', href: '/companies/foxconn/' },
      { label: '廣達', meta: '整櫃組裝', href: '/companies/quanta/' },
      { label: '緯創・緯穎', meta: '整櫃組裝', href: '/companies/wiwynn/' },
      { label: '川湖', meta: '滑軌', href: '/companies/king-slide/' },
      { label: 'L10／L11', meta: '名詞解釋', href: '/glossary/#l10-l11' },
    ],
  },
};

export function cardFor(id: string): CardContent {
  const t = TEXT.get(id);
  const l = LINKS[id];
  const c: CardContent = { title: t?.label ?? id };
  if (t?.detail) c.body = t.detail;
  if (l) {
    c.href = l.href;
    c.linkLabel = l.label;
    if (l.items) c.items = l.items;
    if (l.note) c.subtitle = l.note;
  }
  return c;
}

/** Step index (in meta.json) that shows each hotspot best. */
export function stepOf(id: string): number {
  const where: Record<string, string> = {
    'gpu-package': 'package',
    superchip: 'superchip',
    'compute-tray': 'tray',
    'nvlink-switch': 'rack',
    'nvl72-rack': 'rack',
    'ai-pod': 'pod',
    'sm-array': 'die',
    'tensor-core': 'sm',
    'l2-cache': 'die',
    hbm: 'hbm-io',
    'nvlink-io': 'hbm-io',
    power: 'power-cooling',
    'liquid-cooling': 'power-cooling',
    'cable-spine': 'rack-explode',
    'rack-integration': 'supply-chain',
  };
  return Math.max(0, json.steps.findIndex((s) => s.id === where[id]));
}

export interface HotspotOpts {
  object?: Object3D;
  anchor?: Vec3Like | Object3D;
  pose?: CameraPose;
  pickable?: boolean;
}

/** Register a hotspot that lives in this variant (card + emissive highlight). */
export function hotspot(ctx: Ctx, hl: Highlighter, id: string, o: HotspotOpts): void {
  ctx.hotspots.register(id, {
    ...o,
    card: () => cardFor(id),
    onHighlight: (on) => hl.set(id, on),
  });
}

/**
 * Hotspots from the other variants: hovering them in the list shows their card at `anchor` (a
 * related part of this view) with a pointer to the step that shows them; selecting jumps there.
 */
export function crossHotspots(ctx: Ctx, own: readonly string[], anchor: Vec3Like | Object3D): void {
  for (const h of json.hotspots ?? []) {
    if (own.includes(h.id)) continue;
    const step = json.steps[stepOf(h.id)];
    ctx.hotspots.register(h.id, {
      anchor,
      pickable: false,
      card: () => {
        const c = cardFor(h.id);
        if (step) c.body = `${c.body ?? ''}（在「${step.title}」步驟中顯示，點選即可切換。）`;
        return c;
      },
      onSelect: () => {
        const index = stepOf(h.id);
        ctx.root.dispatchEvent(new CustomEvent('scene:command', { detail: { type: 'step', index } }));
        return true;
      },
    });
  }
}

/* ───────────────────────── floor & shadows ───────────────────────── */

/** A square grid of short segments fading out radially (the studio floor catches the shadows). */
export function floor(ctx: Ctx, radius: number, step: number, y = 0, cx = 0, cz = 0): { object: Object3D; apply(p: Palette): void } {
  const pos: number[] = [];
  const fade: number[] = [];
  const pieces = 14;
  const n = Math.floor(radius / step);
  const add = (ax: number, az: number, bx2: number, bz: number) => {
    for (let i = 0; i < pieces; i++)
      for (const t of [i / pieces, (i + 1) / pieces]) {
        const x = ax + (bx2 - ax) * t;
        const z = az + (bz - az) * t;
        pos.push(cx + x, y, cz + z);
        const r = Math.hypot(x, z) / radius;
        fade.push(Math.max(0, 1 - r * r) ** 1.6);
      }
  };
  for (let i = -n; i <= n; i++) {
    add(i * step, -radius, i * step, radius);
    add(-radius, i * step, radius, i * step);
  }
  const g = ctx.track(new BufferGeometry());
  g.setAttribute('position', new Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new Float32BufferAttribute(new Float32Array((pos.length / 3) * 4), 4));
  const lm = ctx.track(new LineBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, toneMapped: false }));
  const lines = new LineSegments(g, lm);
  lines.renderOrder = -2;
  lines.matrixAutoUpdate = false;
  return {
    object: lines,
    apply(p) {
      const c = p.grid;
      const attr = g.getAttribute('color') as Float32BufferAttribute;
      for (let i = 0; i < fade.length; i++) attr.setXYZW(i, c.r, c.g, c.b, (fade[i] ?? 0) * (dk(p) ? 0.75 : 0.6));
      attr.needsUpdate = true;
    },
  };
}

/**
 * Tighten the studio key light's shadow map around the part a step shows, so contact shadows stay
 * crisp from a 6 m row of cabinets down to a 7 cm package. No-op without shadows (low quality).
 */
export function focusShadow(ctx: Ctx, centre: Vec3Like, extent: number): void {
  const key = ctx.scene.getObjectByName('studio-lights')?.children.find((c): c is DirectionalLight => c instanceof DirectionalLight);
  if (!key?.castShadow) return;
  const c = toVec3(centre, _p);
  key.position.set(c.x - extent * 0.8, c.y + extent * 1.35, c.z + extent * 0.45);
  key.target.position.copy(c);
  key.shadow.normalBias = extent * 0.004;
  const cam = key.shadow.camera;
  cam.left = cam.bottom = -extent;
  cam.right = cam.top = extent;
  cam.near = extent * 0.02;
  cam.far = extent * 5;
  cam.updateProjectionMatrix();
}

/* ───────────────────────── rack-front texture atlas ───────────────────────── */

export const ATLAS_ROWS = ['compute', 'switch', 'power', 'mgmt', 'blank', 'net', 'rear', 'rear-power'] as const;
export type FrontKind = (typeof ATLAS_ROWS)[number];
const ROW_H = 128;
const ATLAS = 1024;

/** Front panels of every tray type in full colour (repainted for each theme), one row per type. */
export function frontAtlas(ctx: Ctx): { tex: CanvasTexture; paint(p: Palette): void } {
  const tex = ctx.track(canvasTexture(ATLAS, ATLAS, () => {}));
  tex.anisotropy = 8;
  return {
    tex,
    paint(p) {
      const g = (tex.image as HTMLCanvasElement).getContext('2d');
      if (!g) return;
      const css = (c: Color) => c.getStyle();
      const ink = css(mix(T.ink(p), p.bg, dk(p) ? 0.55 : 0));
      const paper = css(dk(p) ? mix(p.fg, p.bg, 0.08) : WHITE);
      const gold = css(T.data(p));
      const box = (x: number, y: number, w: number, h: number, c: string, r = 0) => {
        g.fillStyle = c;
        g.beginPath();
        g.roundRect(x, y, w, h, r);
        g.fill();
      };
      const dot = (x: number, y: number, r: number, c: string) => {
        g.fillStyle = c;
        g.beginPath();
        g.arc(x, y, r, 0, Math.PI * 2);
        g.fill();
      };
      const row = (k: FrontKind, face: Color) => {
        const y = ATLAS_ROWS.indexOf(k) * ROW_H;
        box(0, y, ATLAS, ROW_H, css(face));
        box(0, y, ATLAS, 9, css(mix(face, WHITE, 0.32)));
        box(0, y + ROW_H - 12, ATLAS, 12, css(mix(face, deep(p), 0.35)));
        return y;
      };
      const vents = (x0: number, x1: number, y: number, c: string) => {
        for (let r = 0; r < 5; r++) for (let x = x0 + (r % 2) * 8; x < x1; x += 16) dot(x, y + 28 + r * 17, 5.2, c);
      };
      const handles = (y: number) => {
        for (const x of [12, ATLAS - 40]) {
          box(x, y + 22, 28, 80, paper, 6);
          box(x + 9, y + 34, 10, 56, ink, 4);
        }
      };
      // Compute tray: four network cages, vents, eight SSD carriers.
      const blue = T.compute(p);
      let y = row('compute', blue);
      handles(y);
      for (let i = 0; i < 4; i++) {
        box(58 + i * 104, y + 24, 92, 74, ink, 5);
        box(66 + i * 104, y + 34, 76, 26, css(mix(blue, WHITE, 0.55)), 3);
        box(66 + i * 104, y + 70, 14, 14, gold, 2);
      }
      vents(494, 704, y, css(mix(blue, deep(p), 0.55)));
      for (let i = 0; i < 8; i++) {
        box(722 + i * 31, y + 24, 24, 74, css(mix(blue, WHITE, 0.62)), 4);
        box(728 + i * 31, y + 32, 12, 36, ink, 2);
        box(728 + i * 31, y + 78, 12, 10, i % 3 ? css(T.substrate(p)) : gold, 2);
      }
      // NVLink switch tray: wide vents around a management block.
      const indigo = T.nvlink(p);
      y = row('switch', indigo);
      handles(y);
      vents(62, 400, y, css(mix(indigo, deep(p), 0.55)));
      vents(632, 972, y, css(mix(indigo, deep(p), 0.55)));
      box(416, y + 24, 192, 74, ink, 6);
      for (let i = 0; i < 6; i++) box(428 + i * 29, y + 36, 22, 22, css(mix(indigo, WHITE, 0.5)), 3);
      for (let i = 0; i < 6; i++) box(428 + i * 29, y + 72, 22, 12, i % 2 ? gold : css(mix(indigo, WHITE, 0.25)), 2);
      // Power shelf: six supplies with a fan each.
      const amber = T.power(p);
      y = row('power', amber);
      for (let i = 0; i < 6; i++) {
        const x = 8 + i * 169;
        box(x, y + 14, 160, 98, css(mix(amber, WHITE, 0.4)), 8);
        dot(x + 48, y + 63, 38, ink);
        g.strokeStyle = css(mix(amber, WHITE, 0.55));
        g.lineWidth = 5;
        for (let b = 0; b < 6; b++) {
          const a = (b * Math.PI) / 3;
          g.beginPath();
          g.moveTo(x + 48 + Math.cos(a) * 10, y + 63 + Math.sin(a) * 10);
          g.lineTo(x + 48 + Math.cos(a + 0.5) * 32, y + 63 + Math.sin(a + 0.5) * 32);
          g.stroke();
        }
        dot(x + 48, y + 63, 9, paper);
        box(x + 98, y + 28, 50, 38, ink, 5);
        box(x + 98, y + 78, 14, 14, css(T.substrate(p)), 3);
        box(x + 120, y + 78, 28, 14, css(mix(amber, deep(p), 0.45)), 3);
      }
      // Management switch: two rows of small ports on steel.
      const steel = T.steel(p);
      y = row('mgmt', steel);
      for (let r = 0; r < 2; r++) for (let i = 0; i < 24; i++) box(40 + i * 32 + (i >= 12 ? 14 : 0), y + 24 + r * 42, 24, 32, r === 1 && i % 5 === 0 ? gold : ink, 3);
      vents(850, 1000, y, css(mix(steel, deep(p), 0.4)));
      // Blank panel: perforated ink.
      const inkC = T.ink(p);
      y = row('blank', mix(inkC, WHITE, 0.08));
      for (let r = 0; r < 7; r++) for (let x = 22 + (r % 2) * 14; x < 1004; x += 28) dot(x, y + 22 + r * 14, 3.4, css(mix(inkC, WHITE, 0.3)));
      // Scale-out switch: two dense rows of optical cages with link lights.
      y = row('net', inkC);
      for (let r = 0; r < 2; r++)
        for (let i = 0; i < 16; i++) {
          box(20 + i * 62, y + 16 + r * 50, 52, 30, css(mix(indigo, WHITE, 0.35)), 4);
          box(20 + i * 62 + 8, y + 24 + r * 50, 36, 8, ink, 2);
          box(20 + i * 62, y + 48 + r * 50, 12, 7, (i + r) % 3 ? gold : css(T.substrate(p)), 1);
        }
      // Tray rear: four blind-mate NVLink connectors, the busbar clip, two coolant couplings.
      y = row('rear', steel);
      for (const x of [34, 176, 700, 842]) {
        box(x, y + 20, 128, 84, css(indigo), 8);
        for (let r = 0; r < 4; r++) for (let c = 0; c < 9; c++) box(x + 9 + c * 12.6, y + 30 + r * 17, 7, 10, css(mix(indigo, WHITE, 0.6)), 1);
      }
      box(462, y + 14, 100, 98, css(amber), 8);
      box(494, y + 24, 36, 78, ink, 4);
      for (const [x, c] of [
        [376, T.cold(p)],
        [648, T.hot(p)],
      ] as const) {
        dot(x, y + 63, 36, ink);
        dot(x, y + 63, 26, css(c));
        dot(x, y + 63, 10, paper);
      }
      // Power-shelf rear: mains inlets, busbar clip, exhaust.
      y = row('rear-power', mix(amber, WHITE, 0.25));
      for (let i = 0; i < 6; i++) {
        box(24 + i * 68, y + 30, 54, 62, ink, 8);
        box(38 + i * 68, y + 44, 8, 22, paper, 1);
        box(56 + i * 68, y + 44, 8, 22, paper, 1);
      }
      box(462, y + 14, 100, 98, css(amber), 8);
      box(494, y + 24, 36, 78, ink, 4);
      vents(590, 1000, y, css(mix(amber, deep(p), 0.5)));
      tex.needsUpdate = true;
    },
  };
}

/** A front bezel (outward = +z, back face at z = 0) whose front shows one atlas row and whose sides take its edge colour. */
export function frontBox(kind: FrontKind, w: number, h: number, t: number): BufferGeometry {
  const g = new BoxGeometry(w, h, t).translate(0, 0, t / 2);
  const row = ATLAS_ROWS.indexOf(kind);
  const v1 = 1 - (row * ROW_H) / ATLAS - 0.003;
  const v0 = 1 - ((row + 1) * ROW_H) / ATLAS + 0.003;
  const uv = g.getAttribute('uv') as Float32BufferAttribute;
  const nor = g.getAttribute('normal');
  for (let i = 0; i < uv.count; i++) {
    if (nor.getZ(i) > 0.5) uv.setY(i, uv.getY(i) > 0.5 ? v1 : v0);
    else uv.setXY(i, 0.004, (v0 + v1) / 2);
  }
  return g;
}

/* ───────────────────────── camera poses ───────────────────────── */

const _pa = new Vector3();
const _pb = new Vector3();

/** Camera `dist` away from `target`, `az`° to the right of the front (+z) and `el`° up. */
export function orbit(target: readonly [number, number, number], az: number, el: number, dist: number): CameraPose {
  const a = (az * Math.PI) / 180;
  const e = (el * Math.PI) / 180;
  return { target: [...target], position: [target[0] + dist * Math.cos(e) * Math.sin(a), target[1] + dist * Math.sin(e), target[2] + dist * Math.cos(e) * Math.cos(a)] };
}

/** The same view direction and target with the camera distance multiplied by `f`. */
export function zoomPose(p: CameraPose, f: number): CameraPose {
  const t = toVec3(p.target, new Vector3());
  const pos = toVec3(p.position, new Vector3()).sub(t).multiplyScalar(f).add(t);
  return { ...p, position: [pos.x, pos.y, pos.z] };
}

/**
 * The pose for the current stage shape. The host scales every pose by |portrait| / |main| on
 * portrait stages (to keep a landscape framing in view); a scene-specific portrait pose is
 * pre-divided by that ratio so the camera lands exactly on it.
 */
export function stagePose(ctx: Ctx, land: CameraPose, port?: CameraPose | null): CameraPose {
  if (!ctx.size.portrait || !port) return land;
  const cam = ctx.meta.camera;
  if (!cam.portrait?.position) return port;
  const main = toVec3(cam.position, _pa).distanceTo(toVec3(cam.target, _pb));
  const prt = toVec3(cam.portrait.position, _pa).distanceTo(toVec3(cam.portrait.target ?? cam.target, _pb));
  return main > 0 && prt > 0 ? zoomPose(port, main / prt) : port;
}

/**
 * Camera moves for the guided tour. Level 0 returns to the home pose (pre-divided like any other
 * portrait pose, because ctx.setPose scales distances on portrait stages); the first call on mount
 * at level 0 leaves the host's home pose alone, so a stage resize right after mount (portrait
 * phones, full screen) is not overridden by a tween. An orientation flip re-frames a deep step.
 */
export function stepCamera(ctx: Ctx, land: readonly CameraPose[], port: readonly (CameraPose | null)[]) {
  let posed = false;
  let lv = 0;
  let portrait = ctx.size.portrait;
  const pose = () => (lv === 0 ? stagePose(ctx, ctx.homePose, ctx.homePose) : stagePose(ctx, land[lv]!, port[lv]));
  return {
    go(level: number): void {
      lv = level;
      if (posed || lv !== 0) ctx.setPose(pose(), { duration: 1100 });
      posed = true;
    },
    resize(size: { portrait: boolean }): void {
      if (size.portrait === portrait) return;
      portrait = size.portrait;
      if (lv !== 0) ctx.setPose(pose(), { duration: 600 });
    },
  };
}

/* ───────────────────────── portrait label placement ───────────────────────── */

export type Align = 'above' | 'below' | 'left' | 'right' | 'center';

/** Where a label goes on portrait stages (phones) when its landscape spot would leave the stage. */
export interface PortraitPlace {
  pos?: Vector3;
  align?: Align;
  /** A shorter text (the hotspot list and cards carry the full wording). */
  text?: string;
}

export interface PlacedLabel {
  h: LabelHandle;
  land: { pos: Vector3; align: Align; text: string };
  port?: PortraitPlace | undefined;
}

/** Apply the landscape or portrait placement of every label that has a portrait override. */
export function placeLabels(labs: readonly PlacedLabel[], portrait: boolean): void {
  for (const l of labs) {
    if (!l.port) continue;
    const p = portrait ? l.port : null;
    l.h.set({ position: p?.pos ?? l.land.pos, align: p?.align ?? l.land.align, text: p?.text ?? l.land.text });
  }
}

/* ───────────────────────── small utils ───────────────────────── */

export function v3(x: number, y: number, z: number): Vector3 {
  return new Vector3(x, y, z);
}
