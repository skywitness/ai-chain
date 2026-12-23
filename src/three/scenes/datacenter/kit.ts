/**
 * datacenter/kit.ts — scene-private "diorama" helpers:
 *
 *  - Static parts are accumulated per (zone, material family) and merged into ONE mesh each; every part keeps its own
 *    colour as a vertex colour. A whole facility costs ~50 draw calls including the shadow pass.
 *  - Colours come from the illustration tokens (--art-*, --hue-*), so the models match the 2D plates in both themes.
 *  - Zones dim as a unit (guided-step focus) by washing their materials toward the background.
 *  - Pipes and power cables carry dashes that travel along them (an emissive texture that scrolls), so the direction
 *    of flow also reads in a still picture.
 *  - Hotspots: invisible proxy boxes per part group + a highlight frame (wire box + soft fill).
 *  - `at()` places a reusable part (parts.ts) anywhere: position, turn and scale.
 */
import {
  Box3,
  BoxGeometry,
  BufferGeometry,
  CanvasTexture,
  Color,
  CylinderGeometry,
  DoubleSide,
  Euler,
  Float32BufferAttribute,
  Group,
  IcosahedronGeometry,
  InstancedMesh,
  LatheGeometry,
  LineBasicMaterial,
  LineSegments,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  Quaternion,
  RepeatWrapping,
  Vector2,
  Vector3,
  type Material,
} from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { scaleCount } from '../../core/quality';
import type {
  CameraPose,
  CardContent,
  LabelHandle,
  LabelSpec,
  Palette,
  QualityTier,
  SceneContext,
  SceneHotspotJson,
} from '../../core/types';
import { canvasTexture } from '../../kit/canvasTex';
import { PathFlow } from '../../kit/PathFlow';

export type V3 = [number, number, number];

const mix = (a: Color, b: Color, t: number) => a.clone().lerp(b, t);

/* ───────────────────────── colours ───────────────────────── */

/** The illustration colours the parts are painted with (resolved per theme). */
export interface Art {
  dark: boolean;
  bg: Color;
  fg: Color;
  grid: Color;
  paper: Color;
  metal: Color;
  glow: Color;
  cold: Color;
  hot: Color;
  leaf: Color;
  /** Cabinet body: the plates' ink, lifted off the background on the dark theme. */
  navy: Color;
  infra: Color;
  power: Color;
  chip: Color;
  hbm: Color;
  board: Color;
  sys: Color;
}

function readArt(el: HTMLElement, p: Palette): Art {
  const cs = getComputedStyle(el);
  const token = (name: string, fallback: Color): Color => {
    const v = cs.getPropertyValue(name).trim();
    return /^#[0-9a-f]{6}$/i.test(v) ? new Color(v) : fallback.clone();
  };
  const dark = p.theme === 'dark';
  const metal = token('--art-metal', p.muted);
  const ink = token('--art-ink', p.fg);
  return {
    dark,
    bg: p.bg,
    fg: p.fg,
    grid: p.grid,
    paper: token('--art-paper', dark ? p.fg : new Color(1, 1, 1)),
    metal,
    glow: token('--art-glow', p.power),
    cold: token('--art-cold', p.coolant),
    hot: token('--art-hot', p.heat),
    leaf: token('--art-leaf', p.pos),
    navy: dark ? mix(p.bg, p.seg['servers-systems'], 0.16).lerp(metal, 0.12) : ink,
    infra: p.seg['datacenter-infra'],
    power: p.seg['energy-power'],
    chip: p.seg['ai-accelerators'],
    hbm: p.seg['memory-storage'],
    board: p.seg['cloud-neocloud'],
    sys: p.seg['servers-systems'],
  };
}

/** Pale surface in a hue: a tint of the paper on light, a deep tone on dark. */
const tint = (a: Art, hue: Color, light: number, dark: number) => (a.dark ? mix(mix(a.bg, a.paper, 0.05), hue, dark) : mix(a.paper, hue, light));
const paper = (a: Art) => (a.dark ? mix(a.paper, a.bg, 0.22) : a.paper.clone());

/** solid / gloss = lit hardware · lit = unlit lamps and screens · tint = translucent panes · line · flow = pipes with moving dashes. */
type Family = 'solid' | 'gloss' | 'lit' | 'tint' | 'line' | 'flow';
interface MatSpec {
  f: Family;
  tone: (a: Art) => Color;
  /** [light, dark] alpha for tint and line. */
  op?: readonly [number, number];
  /** flow: the colour of the travelling dashes. */
  dash?: (a: Art) => Color;
}

/** The material catalogue. */
const MATS = {
  // ground and rooms
  base: { f: 'solid', tone: (a) => (a.dark ? mix(a.navy, a.metal, 0.16) : a.navy) },
  wall: { f: 'solid', tone: (a) => (a.dark ? mix(a.navy, a.metal, 0.38) : mix(a.navy, a.paper, 0.04)) },
  grass: { f: 'solid', tone: (a) => tint(a, a.leaf, 0.62, 0.19) },
  pave: { f: 'solid', tone: (a) => tint(a, a.metal, 0.6, 0.24) },
  roomIt: { f: 'solid', tone: (a) => tint(a, a.infra, 0.2, 0.12) },
  roomPower: { f: 'solid', tone: (a) => tint(a, a.glow, 0.5, 0.15) },
  roomDc: { f: 'solid', tone: (a) => tint(a, a.cold, 0.3, 0.16) },
  roomWater: { f: 'solid', tone: (a) => tint(a, a.cold, 0.36, 0.17) },
  laneAir: { f: 'solid', tone: (a) => tint(a, a.sys, 0.34, 0.17) },
  laneChip: { f: 'solid', tone: (a) => tint(a, a.infra, 0.4, 0.17) },
  laneTank: { f: 'solid', tone: (a) => tint(a, a.board, 0.36, 0.17) },
  roomChip: { f: 'solid', tone: (a) => tint(a, a.chip, 0.15, 0.17) },
  tileCold: { f: 'solid', tone: (a) => tint(a, a.cold, 0.5, 0.4) },
  tileHot: { f: 'solid', tone: (a) => tint(a, a.hot, 0.45, 0.38) },
  // cabinets and machines
  navy: { f: 'solid', tone: (a) => a.navy.clone() },
  navy2: { f: 'solid', tone: (a) => mix(a.navy, a.metal, a.dark ? 0.42 : 0.3) },
  white: { f: 'solid', tone: paper },
  panel: { f: 'solid', tone: (a) => mix(paper(a), a.metal, a.dark ? 0.55 : 0.42) },
  steel: { f: 'gloss', tone: (a) => mix(a.metal, a.navy, a.dark ? 0 : 0.18) },
  face: { f: 'solid', tone: (a) => mix(paper(a), a.infra, 0.36) },
  face2: { f: 'solid', tone: (a) => mix(paper(a), a.infra, 0.8) },
  infra: { f: 'solid', tone: (a) => a.infra.clone() },
  infraD: { f: 'solid', tone: (a) => mix(a.infra, a.navy, 0.5) },
  power: { f: 'solid', tone: (a) => a.power.clone() },
  powerD: { f: 'solid', tone: (a) => mix(a.power, a.navy, 0.42) },
  powerL: { f: 'solid', tone: (a) => mix(paper(a), a.power, 0.55) },
  glow: { f: 'solid', tone: (a) => a.glow.clone() },
  cold: { f: 'gloss', tone: (a) => a.cold.clone() },
  coldD: { f: 'solid', tone: (a) => mix(a.cold, a.navy, 0.5) },
  hot: { f: 'gloss', tone: (a) => a.hot.clone() },
  hotD: { f: 'solid', tone: (a) => mix(a.hot, a.navy, 0.5) },
  copper: { f: 'gloss', tone: (a) => mix(a.power, a.hot, 0.45) },
  battery: { f: 'solid', tone: (a) => mix(a.leaf, paper(a), 0.18) },
  chip: { f: 'gloss', tone: (a) => a.chip.clone() },
  chipL: { f: 'solid', tone: (a) => mix(a.chip, paper(a), 0.5) },
  hbm: { f: 'solid', tone: (a) => a.hbm.clone() },
  pcb: { f: 'solid', tone: (a) => mix(a.board, a.navy, a.dark ? 0.35 : 0.3) },
  pcbD: { f: 'solid', tone: (a) => mix(a.board, a.navy, 0.66) },
  // people and plants
  leaf: { f: 'solid', tone: (a) => a.leaf.clone() },
  leafD: { f: 'solid', tone: (a) => mix(a.leaf, a.navy, 0.28) },
  trunk: { f: 'solid', tone: (a) => mix(a.power, a.navy, 0.62) },
  skin: { f: 'solid', tone: (a) => mix(mix(a.paper, a.hot, 0.32), a.glow, 0.18) },
  // lamps, panes, lines
  led: { f: 'lit', tone: (a) => a.glow.clone() },
  ledOk: { f: 'lit', tone: (a) => mix(a.leaf, a.paper, 0.35) },
  screen: { f: 'lit', tone: (a) => mix(a.infra, a.paper, 0.45) },
  arrowC: { f: 'lit', tone: (a) => a.cold.clone() },
  arrowH: { f: 'lit', tone: (a) => a.hot.clone() },
  glassH: { f: 'tint', tone: (a) => a.hot.clone(), op: [0.24, 0.24] },
  glassC: { f: 'tint', tone: (a) => a.cold.clone(), op: [0.34, 0.32] },
  glass: { f: 'tint', tone: (a) => mix(a.paper, a.cold, 0.35), op: [0.34, 0.12] },
  edge: { f: 'line', tone: (a) => mix(a.metal, a.navy, a.dark ? 0 : 0.35), op: [0.9, 0.8] },
  mark: { f: 'solid', tone: (a) => (a.dark ? a.paper.clone() : a.navy.clone()) },
  ink: { f: 'line', tone: (a) => (a.dark ? a.paper.clone() : a.navy.clone()), op: [1, 1] },
  lineH: { f: 'line', tone: (a) => a.hot.clone(), op: [1, 1] },
  lineC: { f: 'line', tone: (a) => a.cold.clone(), op: [1, 1] },
  lineP: { f: 'line', tone: (a) => (a.dark ? a.glow.clone() : a.power.clone()), op: [1, 1] },
  // pipes and cables
  pipeC: { f: 'flow', tone: (a) => a.cold.clone(), dash: (a) => mix(a.cold, a.paper, 0.4) },
  pipeH: { f: 'flow', tone: (a) => a.hot.clone(), dash: (a) => mix(a.hot, a.paper, 0.4) },
  cable: { f: 'flow', tone: (a) => (a.dark ? mix(a.navy, a.metal, 0.12) : a.navy.clone()), dash: (a) => a.glow.clone() },
} satisfies Record<string, MatSpec>;
export type MatKey = keyof typeof MATS;
const spec = (k: MatKey): MatSpec => MATS[k];

/** Colours a particle stream may use. */
export type FlowTone = 'cold' | 'hot' | 'glow' | 'paper' | 'metal';

/* ───────────────────────── internals ───────────────────────── */

interface Part {
  k: MatKey;
  g: BufferGeometry;
}
/** Vertex range of one material key inside a merged mesh (repainted when the theme changes). */
interface Run {
  k: MatKey;
  start: number;
  count: number;
}
interface Painted {
  attr: Float32BufferAttribute;
  runs: Run[];
}
interface ZoneMat {
  f: Family;
  k: MatKey;
  mat: Material;
}
interface Zone {
  group: Group;
  dim: number;
  mats: Map<string, ZoneMat>;
}
interface Fan {
  p: Vector3;
  q: Quaternion;
  s: number;
  spin: number;
}
interface Puff {
  p: Vector3;
  s: number;
  phase: number;
}

/** Label with the step groups it belongs to. */
interface KLabel {
  h: LabelHandle;
  text: string;
  /** Shorter text for compact (narrow) stages. */
  short: string | null;
  groups: readonly string[] | null;
  zone: string | null;
  kind: NonNullable<LabelSpec['kind']>;
  prio: number;
  swatch: Swatch | null;
}

export interface FlowDef {
  pts: readonly (V3 | Vector3)[];
  /** One tone, or one per control point. */
  tone: FlowTone | readonly FlowTone[];
  w?: number;
  speed?: number;
  offset?: number;
}
interface KFlow {
  pf: PathFlow;
  defs: readonly FlowDef[];
  max: number;
  min: number;
  size: readonly [number, number];
  op: number;
  on: boolean;
  zone: string | null;
}

/** What a guided step shows. */
export interface View {
  /** World-space camera pose for the current layout (null = ctx.homePose). Scaled by the host on portrait stages. */
  pose: CameraPose | null;
  dim?: Readonly<Record<string, number>>;
  /** Zones that are not drawn at all in this step. */
  hide?: readonly string[];
  /** Visible flows (default: all). */
  flows?: readonly string[];
  /** Visible label groups (labels without groups always show). */
  labels?: readonly string[];
}

const tmpV = new Vector3();
const tmpS = new Vector3();
const tmpQ = new Quaternion();
const tmpM = new Matrix4();
const UP = new Vector3(0, 1, 0);
/** World length of one dash + gap on pipes and cables. */
const DASH = 0.6;

export class Kit {
  readonly root = new Group();
  readonly ctx: SceneContext;
  art: Art;
  private zones = new Map<string, Zone>();
  private parts = new Map<string, Part[]>();
  private lineParts = new Map<string, { k: MatKey; pos: number[] }[]>();
  private painted: Painted[] = [];
  private bounds = new Map<string, Box3>();
  /** Zone of each part group, so parts of hidden zones cannot be picked. */
  private hsZone = new Map<string, string>();
  /** Steps that show a hotspot whose zone is hidden elsewhere (picked from the HTML list). */
  stepFor: Readonly<Record<string, number>> = {};
  private hidden: readonly string[] = [];
  private labelsList: KLabel[] = [];
  private flowsMap = new Map<string, KFlow>();
  private hsIds: string[] = [];
  private hsText = new Map<string, SceneHotspotJson>();
  private hl: { lines: LineSegments; fill: InstancedMesh; lineMat: LineBasicMaterial; fillMat: MeshBasicMaterial };
  private fanSets = new Map<string, { fans: Fan[]; mesh: InstancedMesh | null }>();
  private puffSets = new Map<string, { puffs: Puff[]; mesh: InstancedMesh | null }>();
  private fanAngle = 0;
  private dashes: { ring: CanvasTexture; line: CanvasTexture };
  private grid: { geo: BufferGeometry; fade: number[] } | null = null;
  private dimTween: { cancel(): void } | null = null;
  private xf: Matrix4 | null = null;
  /**
   * Narrow stage (phones): DOM labels keep their pixel size while the diorama shrinks, so a guided
   * step shows only the labels of its active zones (labels of dimmed zones are hidden instead of
   * muted) and long names switch to their `short` text. Set by index.ts before `apply`.
   */
  compact = false;

  constructor(ctx: SceneContext) {
    this.ctx = ctx;
    this.art = readArt(ctx.root, ctx.palette);
    this.root.name = 'datacenter';
    ctx.scene.add(this.root);
    for (const h of (ctx.json.hotspots ?? []) as SceneHotspotJson[]) this.hsText.set(h.id, h);

    // Rings around a pipe; a dashed line along a cable.
    const dash = (y: number, h: number) =>
      ctx.track(
        canvasTexture(128, 32, (g, W, H) => {
          g.fillStyle = 'black';
          g.fillRect(0, 0, W, H);
          g.fillStyle = 'white';
          g.beginPath();
          g.roundRect(W * 0.2, H * y, W * (h < 1 ? 0.6 : 0.42), H * h, h < 1 ? (H * h) / 2 : 0);
          g.fill();
        }),
      );
    this.dashes = { ring: dash(0, 1), line: dash(0.32, 0.36) };
    for (const t of [this.dashes.ring, this.dashes.line]) t.wrapS = t.wrapT = RepeatWrapping;

    // Hotspot highlight frame: up to 24 boxes (wire edges + soft fill).
    const lineGeo = ctx.track(new BufferGeometry());
    lineGeo.setAttribute('position', new Float32BufferAttribute(new Float32Array(24 * 24 * 3), 3));
    lineGeo.setDrawRange(0, 0);
    const lineMat = ctx.track(new LineBasicMaterial({ transparent: true, toneMapped: false, depthTest: false }));
    const lines = new LineSegments(lineGeo, lineMat);
    lines.renderOrder = 20;
    lines.frustumCulled = false;
    const fillMat = ctx.track(new MeshBasicMaterial({ transparent: true, depthWrite: false, toneMapped: false, side: DoubleSide, forceSinglePass: true }));
    const fill = new InstancedMesh(ctx.track(new BoxGeometry(1, 1, 1)), fillMat, 24);
    fill.count = 0;
    fill.renderOrder = 19;
    fill.frustumCulled = false;
    ctx.track({ dispose: () => fill.dispose() });
    this.root.add(lines, fill);
    this.hl = { lines, fill, lineMat, fillMat };
  }

  /* ───────────────────────── zones & materials ───────────────────────── */

  private zone(name: string): Zone {
    let z = this.zones.get(name);
    if (!z) {
      z = { group: new Group(), dim: 0, mats: new Map() };
      z.group.name = name;
      this.root.add(z.group);
      this.zones.set(name, z);
    }
    return z;
  }

  /** One material per zone and family (flow: per zone and key, its colour is the material's). */
  private mat(zoneName: string, k: MatKey, own = false): ZoneMat {
    const z = this.zone(zoneName);
    const { f } = spec(k);
    const id = f === 'flow' || own ? `${f}:${k}` : f;
    let m = z.mats.get(id);
    if (!m) {
      let mat: Material;
      if (f === 'line') mat = new LineBasicMaterial({ vertexColors: true, transparent: true, toneMapped: false });
      else if (f === 'lit') mat = new MeshBasicMaterial({ vertexColors: true, transparent: true, toneMapped: false });
      else if (f === 'tint') mat = new MeshBasicMaterial({ vertexColors: true, transparent: true, toneMapped: false, depthWrite: false, side: DoubleSide, forceSinglePass: true });
      else if (f === 'flow') mat = new MeshStandardMaterial({ roughness: 0.42, metalness: 0, emissiveMap: k === 'cable' ? this.dashes.line : this.dashes.ring });
      else mat = new MeshStandardMaterial({ vertexColors: !own, roughness: f === 'gloss' ? 0.3 : 0.62, metalness: f === 'gloss' ? 0.12 : 0 });
      this.ctx.track(mat);
      m = { f, k, mat };
      z.mats.set(id, m);
      this.shade(m, z.dim, own);
    }
    return m;
  }

  /** Apply a zone's dim (0 = in focus, 1 = nearly background) to one of its materials. */
  private shade(m: ZoneMat, dim: number, own = m.mat instanceof MeshStandardMaterial && !m.mat.vertexColors): void {
    const a = this.art;
    if (m.mat instanceof MeshStandardMaterial) {
      const c = m.mat.color;
      if (own) c.copy(spec(m.k).tone(a));
      else c.setRGB(1, 1, 1);
      c.multiplyScalar(1 - (a.dark ? 0.86 : 0.74) * dim);
      if (m.f === 'flow') {
        // The dashes stay readable; the wash comes from the colour itself.
        c.lerp(a.bg, 0.6 * dim);
        m.mat.emissive.copy(spec(m.k).dash!(a)).multiplyScalar((m.k === 'cable' ? 0.95 : 0.42) * (1 - 0.85 * dim));
      } else m.mat.emissive.copy(a.bg).multiplyScalar((a.dark ? 0.6 : 0.72) * dim);
    } else m.mat.opacity = 1 - (m.f === 'lit' ? 0.85 : 0.75) * dim;
  }

  private paint(b: Painted): void {
    const { attr, runs } = b;
    const alpha = attr.itemSize === 4;
    for (const r of runs) {
      const s = spec(r.k);
      const c = s.tone(this.art);
      const o = s.op?.[this.art.dark ? 1 : 0] ?? 1;
      for (let i = r.start; i < r.start + r.count; i++) {
        if (alpha) attr.setXYZW(i, c.r, c.g, c.b, o);
        else attr.setXYZ(i, c.r, c.g, c.b);
      }
    }
    attr.needsUpdate = true;
  }

  /* ───────────────────────── geometry ───────────────────────── */

  /** Run `fn` with everything it adds moved, turned (about y, tilted about x) and scaled (calls may nest). */
  at(p: V3, o: { ry?: number; rx?: number; s?: number }, fn: () => void): void {
    const prev = this.xf;
    const m = new Matrix4().compose(new Vector3(...p), new Quaternion().setFromEuler(new Euler(o.rx ?? 0, o.ry ?? 0, 0)), new Vector3().setScalar(o.s ?? 1));
    this.xf = prev ? prev.clone().multiply(m) : m;
    fn();
    this.xf = prev;
  }

  /** Add a positioned geometry to (zone, material); `hs` = hotspot id[:sub] whose bounds it extends. */
  add(zone: string, k: MatKey, g: BufferGeometry, hs?: string): void {
    if (this.xf) g.applyMatrix4(this.xf);
    const { f } = spec(k);
    const id = `${zone}|${f === 'flow' ? `flow:${k}` : f}`;
    const list = this.parts.get(id) ?? [];
    list.push({ k, g });
    this.parts.set(id, list);
    if (hs) {
      g.computeBoundingBox();
      const b = this.bounds.get(hs);
      if (b) b.union(g.boundingBox!);
      else this.bounds.set(hs, g.boundingBox!.clone());
      if (!this.hsZone.has(hs)) this.hsZone.set(hs, zone);
    }
  }

  /** Box of size [w, h, d] centred at p (y = centre). r > 0 → chamfered edges. */
  box(zone: string, k: MatKey, s: V3, p: V3, o: { r?: number; ry?: number; rz?: number; hs?: string | undefined } = {}): void {
    const r = Math.min(o.r ?? 0, s[0] / 2.01, s[1] / 2.01, s[2] / 2.01);
    const g = r > 0.004 ? new RoundedBoxGeometry(s[0], s[1], s[2], 1, r) : new BoxGeometry(s[0], s[1], s[2]);
    if (o.rz) g.rotateZ(o.rz);
    if (o.ry) g.rotateY(o.ry);
    g.translate(p[0], p[1], p[2]);
    this.add(zone, k, g, o.hs);
  }

  /** Box resting on y = base (p[1] is the floor height). */
  block(zone: string, k: MatKey, s: V3, p: V3, o: { r?: number; ry?: number; hs?: string | undefined } = {}): void {
    this.box(zone, k, s, [p[0], p[1] + s[1] / 2, p[2]], o);
  }

  /** Cylinder (radius r, length h) centred at p along `axis`. */
  cyl(zone: string, k: MatKey, r: number, h: number, p: V3, o: { axis?: 'x' | 'y' | 'z'; seg?: number; r2?: number; hs?: string | undefined } = {}): void {
    const g = new CylinderGeometry(r, o.r2 ?? r, h, o.seg ?? 18, 1);
    turn(g, o.axis);
    g.translate(p[0], p[1], p[2]);
    this.add(zone, k, g, o.hs);
  }

  /** Solid of revolution from a [radius, height] profile, standing at p (or along `axis`). */
  lathe(zone: string, k: MatKey, profile: readonly (readonly [number, number])[], p: V3, o: { axis?: 'x' | 'y' | 'z'; seg?: number; hs?: string | undefined } = {}): void {
    const g = new LatheGeometry(profile.map(([r, y]) => new Vector2(r, y)), o.seg ?? 24);
    turn(g, o.axis);
    g.translate(p[0], p[1], p[2]);
    this.add(zone, k, g, o.hs);
  }

  /** Low-poly ball. */
  ball(zone: string, k: MatKey, r: number, p: V3, detail = 1): void {
    const g = new IcosahedronGeometry(r, detail);
    // (smooth shading: the normals of a sphere are its positions)
    const pos = g.getAttribute('position');
    g.setAttribute('normal', new Float32BufferAttribute(Float32Array.from(pos.array as Float32Array, (v) => v / r), 3));
    g.translate(p[0], p[1], p[2]);
    this.add(zone, k, g);
  }

  /** Thin strut (r = half-width) from a to b — lattice towers, braces. */
  rod(zone: string, k: MatKey, a: V3, b: V3, r: number, seg = 4): void {
    const va = new Vector3(...a);
    const d = new Vector3(...b).sub(va);
    const g = new CylinderGeometry(r, r, d.length(), seg, 1);
    g.applyQuaternion(tmpQ.setFromUnitVectors(UP, d.clone().normalize()));
    g.translate(va.x + d.x / 2, va.y + d.y / 2, va.z + d.z / 2);
    this.add(zone, k, g);
  }

  /** Pipe along a filleted polyline; the dashes of flow materials travel from the first to the last point. */
  pipe(zone: string, k: MatKey, pts: readonly V3[], r: number, o: { hs?: string | undefined; fillet?: number; radial?: number } = {}): void {
    this.add(zone, k, tube(fillet(pts, o.fillet ?? Math.max(0.12, r * 3)), r, o.radial ?? 10), o.hs);
  }

  /** Rectangular bus duct [width, height] from a to b (axis-aligned); dashes travel from a to b on every side. */
  duct(zone: string, k: MatKey, a: V3, b: V3, w: number, h: number, hs?: string): void {
    const d = new Vector3(...b).sub(new Vector3(...a));
    const len = d.length();
    const g = new BoxGeometry(len, h, w);
    const pos = g.getAttribute('position');
    const nor = g.getAttribute('normal');
    const uv = g.getAttribute('uv');
    for (let i = 0; i < pos.count; i++) uv.setXY(i, Math.abs(nor.getX(i)) > 0.5 ? 0 : (pos.getX(i) + len / 2) / DASH, uv.getY(i));
    g.applyQuaternion(tmpQ.setFromUnitVectors(new Vector3(1, 0, 0), d.normalize()));
    g.translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2);
    this.add(zone, k, g, hs);
  }

  /** Flat arrow on the floor (or on a roof) pointing from a toward b. */
  arrow(zone: string, k: MatKey, p: V3, dir: number, s = 0.3): void {
    const g = new BufferGeometry();
    const t = 0.16;
    // chevron: two bars meeting at the tip (+x)
    const v = [
      [0.5, 0], [0.5 - t * 2, 0], [-0.1, 0.5], [0.5, 0], [-0.1, 0.5], [-0.1 + t * 2, 0.5],
      [0.5, 0], [-0.1 + t * 2, -0.5], [-0.1, -0.5], [0.5, 0], [-0.1, -0.5], [0.5 - t * 2, 0],
    ] as const;
    g.setAttribute('position', new Float32BufferAttribute(v.flatMap(([x, z]) => [x * s, 0, z * s]), 3));
    g.setAttribute('normal', new Float32BufferAttribute(v.flatMap(() => [0, 1, 0]), 3));
    g.rotateY(dir);
    g.translate(p[0], p[1], p[2]);
    this.add(zone, k, g);
  }

  /** Line segments [ax, ay, az, bx, by, bz, …]. */
  lines(zone: string, k: MatKey, seg: readonly number[]): void {
    const id = `${zone}|line`;
    const list = this.lineParts.get(id) ?? [];
    const pos = [...seg];
    if (this.xf)
      for (let i = 0; i < pos.length; i += 3) {
        tmpV.set(pos[i]!, pos[i + 1]!, pos[i + 2]!).applyMatrix4(this.xf);
        pos[i] = tmpV.x;
        pos[i + 1] = tmpV.y;
        pos[i + 2] = tmpV.z;
      }
    list.push({ k, pos });
    this.lineParts.set(id, list);
  }

  /** Outline of a box's top/bottom rectangles and vertical edges. */
  frame(zone: string, k: MatKey, s: V3, p: V3, verticals = true): void {
    const [w, h, d] = s;
    const x0 = p[0] - w / 2, x1 = p[0] + w / 2, z0 = p[2] - d / 2, z1 = p[2] + d / 2;
    const y0 = p[1], y1 = p[1] + h;
    const seg: number[] = [];
    for (const y of h > 0.01 ? [y0, y1] : [y0]) seg.push(x0, y, z0, x1, y, z0, x1, y, z0, x1, y, z1, x1, y, z1, x0, y, z1, x0, y, z1, x0, y, z0);
    if (verticals) for (const [x, z] of [[x0, z0], [x1, z0], [x1, z1], [x0, z1]] as const) seg.push(x, y0, z, x, y1, z);
    this.lines(zone, k, seg);
  }

  /** Ambient fan (5 pitched blades, diameter d) at p; axis = rotation axis. */
  fan(zone: string, p: V3, d: number, axis: 'x' | 'y' | 'z' = 'y', spin = 1): void {
    const q = new Quaternion();
    if (axis === 'x') q.setFromAxisAngle(new Vector3(0, 0, 1), -Math.PI / 2);
    else if (axis === 'z') q.setFromAxisAngle(new Vector3(1, 0, 0), Math.PI / 2);
    const pos = new Vector3(...p);
    let s = d;
    if (this.xf) {
      const xq = new Quaternion();
      this.xf.decompose(new Vector3(), xq, tmpS);
      s *= tmpS.x;
      pos.applyMatrix4(this.xf);
      q.premultiply(xq);
    }
    const set = this.fanSets.get(zone) ?? { fans: [], mesh: null };
    set.fans.push({ p: pos, q, s, spin });
    this.fanSets.set(zone, set);
  }

  /** A little column of steam above p (soft balls that rise, grow and fade out by shrinking). */
  steam(zone: string, p: V3, s = 1): void {
    const pos = new Vector3(...p);
    if (this.xf) pos.applyMatrix4(this.xf);
    const set = this.puffSets.get(zone) ?? { puffs: [], mesh: null };
    for (let i = 0; i < 5; i++) set.puffs.push({ p: pos, s, phase: i / 5 });
    this.puffSets.set(zone, set);
  }

  /** Merge everything added so far into meshes; build hotspot proxies. Call once. */
  build(): void {
    for (const [id, list] of this.parts) {
      const zoneName = id.split('|')[0]!;
      const { f } = spec(list[0]!.k);
      const m = this.mat(zoneName, list[0]!.k);
      const mesh = new Mesh(this.ctx.track(this.merge(list, f)), m.mat);
      if (f === 'tint') mesh.renderOrder = 6;
      mesh.matrixAutoUpdate = false;
      this.zone(zoneName).group.add(mesh);
    }
    this.parts.clear();
    for (const [id, list] of this.lineParts) {
      const zoneName = id.split('|')[0]!;
      const pos = list.flatMap((l) => l.pos);
      const g = this.ctx.track(new BufferGeometry());
      g.setAttribute('position', new Float32BufferAttribute(pos, 3));
      const attr = new Float32BufferAttribute(new Float32Array((pos.length / 3) * 4), 4);
      g.setAttribute('color', attr);
      let start = 0;
      const runs = list.map((l) => {
        const r = { k: l.k, start, count: l.pos.length / 3 };
        start += r.count;
        return r;
      });
      const b = { attr, runs };
      this.painted.push(b);
      this.paint(b);
      const ls = new LineSegments(g, this.mat(zoneName, list[0]!.k).mat);
      ls.renderOrder = 7;
      ls.matrixAutoUpdate = false;
      this.zone(zoneName).group.add(ls);
    }
    this.lineParts.clear();
    if (this.fanSets.size) {
      const g = this.ctx.track(fanGeometry());
      for (const [zone, set] of this.fanSets) {
        const mesh = new InstancedMesh(g, this.mat(zone, 'infra', true).mat, set.fans.length);
        this.ctx.track({ dispose: () => mesh.dispose() });
        this.zone(zone).group.add(mesh);
        set.mesh = mesh;
      }
      this.spinFans(0);
    }
    if (this.puffSets.size) {
      const g = this.ctx.track(new IcosahedronGeometry(1, 2));
      g.setAttribute('normal', new Float32BufferAttribute((g.getAttribute('position').array as Float32Array).slice(), 3));
      for (const [zone, set] of this.puffSets) {
        const m = this.mat(zone, 'white', true).mat as MeshStandardMaterial;
        // Transparent on purpose: steam must not cast a hard shadow (core/studio.ts skips transparent materials).
        m.transparent = true;
        const mesh = new InstancedMesh(g, m, set.puffs.length);
        mesh.renderOrder = 5;
        this.ctx.track({ dispose: () => mesh.dispose() });
        this.zone(zone).group.add(mesh);
        set.mesh = mesh;
      }
      this.rise(0);
    }
    // Hotspot proxies (invisible boxes: pickable, no draw call).
    const proxyMat = this.ctx.track(new MeshBasicMaterial({ visible: false }));
    const unit = this.ctx.track(new BoxGeometry(1, 1, 1));
    const ids = new Set<string>();
    for (const [hs, b] of this.bounds) {
      const id = hs.split(':')[0]!;
      ids.add(id);
      const m = new Mesh(unit, proxyMat);
      b.getCenter(m.position);
      b.getSize(m.scale).addScalar(0.08);
      m.name = `hs:${hs}`;
      m.userData['zone'] = this.hsZone.get(hs);
      this.proxyGroup(id).add(m);
    }
    this.hsIds = [...ids];
  }

  /** Merge parts into one non-indexed geometry (disposes them): vertex colours, or uv for the flow family. */
  private merge(list: Part[], f: Family): BufferGeometry {
    const flat = list.map(({ k, g }) => {
      const n = g.index ? g.toNonIndexed() : g;
      if (n !== g) g.dispose();
      return { k, g: n };
    });
    const n = flat.reduce((s, { g }) => s + g.getAttribute('position').count, 0);
    const pos = new Float32Array(n * 3);
    const nor = new Float32Array(n * 3);
    const uv = f === 'flow' ? new Float32Array(n * 2) : null;
    const runs: Run[] = [];
    let o = 0;
    for (const { k, g } of flat) {
      const count = g.getAttribute('position').count;
      pos.set(g.getAttribute('position').array as Float32Array, o * 3);
      nor.set(g.getAttribute('normal').array as Float32Array, o * 3);
      uv?.set(g.getAttribute('uv').array as Float32Array, o * 2);
      runs.push({ k, start: o, count });
      o += count;
      g.dispose();
    }
    const out = new BufferGeometry();
    out.setAttribute('position', new Float32BufferAttribute(pos, 3));
    out.setAttribute('normal', new Float32BufferAttribute(nor, 3));
    if (uv) out.setAttribute('uv', new Float32BufferAttribute(uv, 2));
    else {
      const size = f === 'tint' ? 4 : 3;
      const attr = new Float32BufferAttribute(new Float32Array(n * size), size);
      out.setAttribute('color', attr);
      const b = { attr, runs };
      this.painted.push(b);
      this.paint(b);
    }
    out.computeBoundingSphere();
    return out;
  }

  private proxies = new Map<string, Group>();
  private proxyGroup(id: string): Group {
    let g = this.proxies.get(id);
    if (!g) {
      g = new Group();
      g.name = `proxy:${id}`;
      this.root.add(g);
      this.proxies.set(id, g);
    }
    return g;
  }

  private spinFans(a: number): void {
    for (const { fans, mesh } of this.fanSets.values()) {
      if (!mesh) continue;
      fans.forEach((f, i) => {
        tmpQ.setFromAxisAngle(UP, a * f.spin + i * 0.7).premultiply(f.q);
        mesh.setMatrixAt(i, tmpM.compose(f.p, tmpQ, tmpV.setScalar(f.s / 2)));
      });
      mesh.instanceMatrix.needsUpdate = true;
    }
  }

  private rise(t: number): void {
    for (const { puffs, mesh } of this.puffSets.values()) {
      if (!mesh) continue;
      puffs.forEach((f, i) => {
        const u = (f.phase + 0.12 + t * 0.09) % 1;
        const r = f.s * (0.12 + 0.24 * u) * Math.min(1, (1 - u) * 4) * Math.min(1, u * 5);
        tmpV.set(f.p.x + f.s * (0.1 * Math.sin(i * 2.4) + 0.5 * u * u), f.p.y + f.s * (0.2 + 1.2 * u), f.p.z + f.s * 0.1 * Math.cos(i * 2.4));
        mesh.setMatrixAt(i, tmpM.compose(tmpV, tmpQ.identity(), tmpS.setScalar(Math.max(1e-4, r))));
      });
      mesh.instanceMatrix.needsUpdate = true;
    }
  }

  /* ───────────────────────── floor ───────────────────────── */

  /** Faded floor grid centred at (cx, cz). */
  floor(cx: number, cz: number, radius: number, y = -0.25): void {
    const pos: number[] = [];
    const fade: number[] = [];
    const n = Math.floor(radius);
    const add = (ax: number, az: number, bx: number, bz: number) => {
      for (let i = 0; i < 16; i++)
        for (const t of [i / 16, (i + 1) / 16]) {
          const x = ax + (bx - ax) * t;
          const z = az + (bz - az) * t;
          pos.push(cx + x, y, cz + z);
          const r = Math.hypot(x, z) / radius;
          fade.push(Math.max(0, 1 - r * r) ** 1.6);
        }
    };
    for (let i = -n; i <= n; i++) {
      add(i, -radius, i, radius);
      add(-radius, i, radius, i);
    }
    const geo = this.ctx.track(new BufferGeometry());
    geo.setAttribute('position', new Float32BufferAttribute(pos, 3));
    geo.setAttribute('color', new Float32BufferAttribute(new Float32Array((pos.length / 3) * 4), 4));
    const mat = this.ctx.track(new LineBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, toneMapped: false }));
    const ls = new LineSegments(geo, mat);
    ls.renderOrder = -2;
    this.root.add(ls);
    this.grid = { geo, fade };
  }

  /* ───────────────────────── labels ───────────────────────── */

  label(
    text: string,
    pos: V3,
    o: Omit<LabelSpec, 'text' | 'position' | 'object' | 'swatch'> & { groups?: readonly string[]; zone?: string; swatch?: Swatch; short?: string } = {},
  ): LabelHandle {
    const { groups, zone, swatch, short, ...spec } = o;
    const h = this.ctx.labels.add({ ...spec, text: this.compact && short ? short : text, position: pos, object: this.root });
    const kl: KLabel = { h, text, short: short ?? null, groups: groups ?? null, zone: zone ?? null, kind: spec.kind ?? 'default', prio: spec.priority ?? 0, swatch: swatch ?? null };
    this.labelsList.push(kl);
    if (swatch) h.set({ swatch: `var(--${SWATCH[swatch]})` });
    return h;
  }

  /* ───────────────────────── flows ───────────────────────── */

  flow(
    name: string,
    defs: readonly FlowDef[],
    o: { count: number; min?: number; size?: readonly [number, number]; speed?: number; op?: number; zone?: string; seed?: number; fade?: number; sv?: number },
  ): PathFlow {
    const pf = this.ctx.track(
      new PathFlow({
        paths: defs.map((d) => ({ points: d.pts, color: tones(d.tone, this.art), weight: d.w ?? 1, speed: d.speed ?? 1, offset: d.offset ?? 0 })),
        count: o.count,
        size: (o.size ?? [0.07, 0.085])[this.art.dark ? 1 : 0],
        sizeVariance: 0.3,
        speed: o.speed ?? 0.8,
        speedVariance: o.sv ?? 0.18,
        fadeEnds: o.fade ?? 0.04,
        theme: this.ctx.theme,
        seed: o.seed ?? 5,
      }),
    );
    const f: KFlow = { pf, defs, max: o.count, min: o.min ?? 40, size: o.size ?? [0.07, 0.085], op: o.op ?? 1, on: true, zone: o.zone ?? null };
    pf.setCount(scaleCount(o.count, this.ctx.tier, f.min));
    pf.setReduced(!this.ctx.animate);
    pf.setOpacity(f.op);
    this.root.add(pf.object);
    this.flowsMap.set(name, f);
    return pf;
  }

  /* ───────────────────────── hotspots ───────────────────────── */

  card(id: string): CardContent {
    const h = this.hsText.get(id);
    const c: CardContent = { title: h?.label ?? id };
    if (h?.detail) c.body = h.detail;
    if (h?.glossary) {
      c.href = `/glossary/#${h.glossary}`;
      c.linkLabel = '名詞解釋 →';
    } else if (h?.href) {
      c.href = h.href;
      c.linkLabel = h.href.startsWith('/learn/') ? '延伸閱讀 →' : h.href.startsWith('/chain/') ? '產業鏈環節 →' : '了解更多 →';
    }
    return c;
  }

  /** World-space centre of a hotspot's parts (after root transforms). */
  center(id: string): Vector3 {
    const b = new Box3();
    for (const [hs, bb] of this.bounds) if (hs === id || hs.startsWith(`${id}:`)) b.union(bb);
    this.root.updateMatrixWorld(true);
    return this.root.localToWorld(b.getCenter(new Vector3()));
  }

  /**
   * Register every hotspot that has parts. `poseFor(id, centre, size)` gives the focus pose for the
   * current orientation (the host scales its distance on portrait stages). Call again after a
   * layout change: registering replaces the previous entry.
   */
  registerHotspots(poseFor: (id: string, c: Vector3, size: number) => CameraPose): void {
    for (const id of this.hsIds) {
      const b = new Box3();
      const boxes: Box3[] = [];
      for (const [hs, bb] of this.bounds)
        if (hs === id || hs.startsWith(`${id}:`)) {
          b.union(bb);
          boxes.push(bb);
        }
      const c = this.center(id);
      const pose = poseFor(id, c, b.getSize(tmpV).length());
      this.ctx.hotspots.register(id, {
        object: this.proxyGroup(id),
        anchor: c,
        card: () => this.card(id),
        onHighlight: (on) => {
          for (const z of this.zonesOf(id)) if (this.hidden.includes(z)) this.zone(z).group.visible = on;
          this.highlight(on ? boxes : null);
        },
        // Clicking a part opens its card (with the glossary / chapter link inside) instead of
        // leaving the page: several links point at the chapter that hosts this very scene.
        onSelect: () => {
          const step = this.stepFor[id];
          if (step !== undefined && this.zonesOf(id).every((z) => this.hidden.includes(z))) {
            this.ctx.root.dispatchEvent(new CustomEvent('scene:command', { detail: { type: 'step', index: step } }));
            return true;
          }
          const card = this.card(id);
          this.ctx.card.show(card, c, { interactive: true });
          this.ctx.announce(`已選取：${card.title}${card.body ? `。${card.body}` : ''}`);
          this.ctx.invalidate();
          return true;
        },
        pose,
      });
    }
    // Hotspots without parts in this variant (the list is shared by all variants): register the
    // card only, so a list click shows the same text and glossary / chapter link as elsewhere.
    for (const id of this.hsText.keys()) if (!this.hsIds.includes(id)) this.ctx.hotspots.register(id, { card: () => this.card(id), pickable: false });
  }

  private zonesOf(id: string): string[] {
    return [...this.hsZone].filter(([hs]) => hs === id || hs.startsWith(`${id}:`)).map(([, z]) => z);
  }

  private highlight(boxes: Box3[] | null): void {
    const { lines, fill } = this.hl;
    const arr = (lines.geometry.getAttribute('position') as Float32BufferAttribute).array as Float32Array;
    let n = 0;
    let i = 0;
    for (const b of (boxes ?? []).slice(0, 24)) {
      const lo = b.min.clone().subScalar(0.05);
      const hi = b.max.clone().addScalar(0.05);
      const c = [lo, hi];
      for (const [a, bb] of EDGES) {
        for (const v of [a, bb]) {
          arr[i++] = c[v & 1]!.x;
          arr[i++] = c[(v >> 1) & 1]!.y;
          arr[i++] = c[(v >> 2) & 1]!.z;
        }
      }
      fill.setMatrixAt(n++, tmpM.compose(lo.clone().add(hi).multiplyScalar(0.5), tmpQ.identity(), hi.clone().sub(lo)));
    }
    lines.geometry.getAttribute('position').needsUpdate = true;
    lines.geometry.setDrawRange(0, n * 24);
    fill.count = n;
    fill.instanceMatrix.needsUpdate = true;
    this.ctx.invalidate();
  }

  /* ───────────────────────── steps ───────────────────────── */

  apply(v: View, poseNow = true): void {
    // Zones: tween dims.
    this.dimTween?.cancel();
    const zs = [...this.zones.entries()];
    const from = zs.map(([, z]) => z.dim);
    const to = zs.map(([n]) => v.dim?.[n] ?? 0);
    this.dimTween = this.ctx.tween.run(
      (e) => {
        zs.forEach(([, z], i) => {
          z.dim = from[i]! + (to[i]! - from[i]!) * e;
          for (const m of z.mats.values()) this.shade(m, z.dim);
        });
        for (const f of this.flowsMap.values()) this.flowOpacity(f);
      },
      { duration: 650, fade: true },
    );
    this.hidden = v.hide ?? [];
    for (const [name, z] of this.zones) z.group.visible = !this.hidden.includes(name);
    for (const g of this.proxies.values()) for (const m of g.children) m.visible = !this.hidden.includes(m.userData['zone'] as string);
    // Flows: show / hide.
    for (const [name, f] of this.flowsMap) {
      f.on = (!v.flows || v.flows.includes(name)) && !(f.zone && v.hide?.includes(f.zone));
      f.pf.object.visible = f.on;
      this.flowOpacity(f);
    }
    // Labels: groups + zone emphasis (compact stages drop the labels of dimmed zones).
    for (const l of this.labelsList) {
      const dimmed = !!l.zone && (v.dim?.[l.zone] ?? 0) > 0.4;
      const vis = (!l.groups || !v.labels || l.groups.some((g) => v.labels!.includes(g))) && !(this.compact && dimmed);
      l.h.set({
        visible: vis,
        text: this.compact && l.short ? l.short : l.text,
        kind: dimmed && l.kind !== 'strong' ? 'muted' : l.kind,
        priority: l.prio - (dimmed ? 20 : 0),
      });
    }
    if (poseNow) this.ctx.setPose(v.pose ?? this.home());
  }

  /** ctx.homePose, landing exactly where the variant's camera meta puts it (see `exact`). */
  home(): CameraPose {
    return this.exact(this.ctx.homePose);
  }

  /**
   * A pose that lands exactly as authored: `ctx.setPose` scales every pose by |portrait| / |main|
   * on portrait stages, so a pose authored for the portrait stage (or the portrait home pose) is
   * pre-divided by that factor here.
   */
  exact(pose: CameraPose): CameraPose {
    const cam = this.ctx.meta.camera;
    if (!this.ctx.size.portrait || !cam.portrait?.position) return pose;
    const main = v3(cam.position).distanceTo(v3(cam.target));
    const port = v3(cam.portrait.position).distanceTo(v3(cam.portrait.target ?? cam.target));
    if (!(main > 0 && port > 0)) return pose;
    const t = v3(pose.target);
    const p = v3(pose.position).sub(t).multiplyScalar(main / port).add(t);
    return { ...pose, position: [p.x, p.y, p.z] };
  }

  private flowOpacity(f: KFlow): void {
    const z = f.zone ? this.zones.get(f.zone) : undefined;
    f.pf.setOpacity(f.op * (1 - 0.8 * (z?.dim ?? 0)));
  }

  /* ───────────────────────── lifecycle ───────────────────────── */

  palette(p: Palette): void {
    this.art = readArt(this.ctx.root, p);
    const a = this.art;
    for (const b of this.painted) this.paint(b);
    for (const z of this.zones.values()) for (const m of z.mats.values()) this.shade(m, z.dim);
    for (const f of this.flowsMap.values()) {
      f.pf.recolor((i) => tones(f.defs[i]!.tone, a));
      f.pf.setTheme(p.theme);
      f.pf.setSize(f.size[a.dark ? 1 : 0]);
    }
    if (this.grid) {
      const attr = this.grid.geo.getAttribute('color') as Float32BufferAttribute;
      const alpha = a.dark ? 0.42 : 0.5;
      this.grid.fade.forEach((f, i) => attr.setXYZW(i, a.grid.r, a.grid.g, a.grid.b, f * alpha));
      attr.needsUpdate = true;
    }
    this.hl.lineMat.color.copy(p.highlight);
    this.hl.lineMat.opacity = 0.95;
    this.hl.fillMat.color.copy(p.highlight);
    this.hl.fillMat.opacity = a.dark ? 0.1 : 0.12;
  }

  update(dt: number, t: number): void {
    for (const f of this.flowsMap.values()) f.pf.update(t);
    if (dt <= 0) return;
    this.dashes.ring.offset.x = this.dashes.line.offset.x = -((t * 1.1) % 1);
    this.fanAngle += dt * 2.2;
    this.spinFans(this.fanAngle);
    this.rise(t);
  }

  motion(animate: boolean): void {
    for (const f of this.flowsMap.values()) f.pf.setReduced(!animate);
  }

  quality(tier: QualityTier): void {
    for (const f of this.flowsMap.values()) f.pf.setCount(scaleCount(f.max, tier, f.min));
  }

  dispose(): void {
    this.dimTween?.cancel();
    this.root.removeFromParent();
  }
}

/* ───────────────────────── helpers ───────────────────────── */

/** 12 box edges as pairs of corner indices (bit0 = x, bit1 = y, bit2 = z). */
const EDGES: readonly (readonly [number, number])[] = [
  [0, 1], [2, 3], [4, 5], [6, 7],
  [0, 2], [1, 3], [4, 6], [5, 7],
  [0, 4], [1, 5], [2, 6], [3, 7],
];

/** Label swatches → the CSS token of the part's colour (follows the theme by itself). */
const SWATCH = {
  cold: 'art-cold', hot: 'art-hot', glow: 'art-glow', leaf: 'art-leaf',
  infra: 'hue-datacenter-infra', power: 'hue-energy-power', chip: 'hue-ai-accelerators',
} as const;
export type Swatch = keyof typeof SWATCH;

function tones(t: FlowTone | readonly FlowTone[], a: Art): Color | Color[] {
  return typeof t === 'string' ? a[t as FlowTone].clone() : (t as readonly FlowTone[]).map((k) => a[k].clone());
}

function turn(g: BufferGeometry, axis?: 'x' | 'y' | 'z'): void {
  if (axis === 'x') g.rotateZ(-Math.PI / 2);
  else if (axis === 'z') g.rotateX(Math.PI / 2);
}

/** A Vec3Like (tuple or Vector3) as a fresh Vector3. */
export const v3 = (p: CameraPose['position']): Vector3 => (p instanceof Vector3 ? p.clone() : new Vector3(p[0], p[1], p[2]));

/** Polyline with rounded corners (quadratic fillets sampled densely). */
function fillet(pts: readonly V3[], r: number): Vector3[] {
  const v = pts.map((p) => new Vector3(...p));
  if (v.length < 3) return v;
  const out: Vector3[] = [v[0]!];
  for (let i = 1; i < v.length - 1; i++) {
    const a = v[i - 1]!, b = v[i]!, c = v[i + 1]!;
    const k = Math.min(r, a.distanceTo(b) * 0.45, c.distanceTo(b) * 0.45);
    const p0 = b.clone().add(a.clone().sub(b).setLength(k));
    const p1 = b.clone().add(c.clone().sub(b).setLength(k));
    for (let s = 0; s <= 6; s++) {
      const t = s / 6;
      out.push(p0.clone().multiplyScalar((1 - t) * (1 - t)).add(b.clone().multiplyScalar(2 * (1 - t) * t)).add(p1.clone().multiplyScalar(t * t)));
    }
  }
  out.push(v[v.length - 1]!);
  return out;
}

/** Tube along a polyline (one ring per point, so straight runs cost almost nothing); uv.x counts dashes. */
function tube(line: readonly Vector3[], r: number, radial: number): BufferGeometry {
  const n = line.length;
  const pos: number[] = [], nor: number[] = [], uv: number[] = [], idx: number[] = [];
  const tan = (i: number) => line[Math.min(n - 1, i + 1)]!.clone().sub(line[Math.max(0, i - 1)]!).normalize();
  let t0 = tan(0);
  const u = new Vector3(Math.abs(t0.y) > 0.9 ? 1 : 0, Math.abs(t0.y) > 0.9 ? 0 : 1, 0).cross(t0).normalize();
  let len = 0;
  for (let i = 0; i < n; i++) {
    const t = tan(i);
    u.applyQuaternion(tmpQ.setFromUnitVectors(t0, t)).normalize();
    t0 = t;
    const w = t.clone().cross(u);
    if (i) len += line[i]!.distanceTo(line[i - 1]!);
    for (let j = 0; j <= radial; j++) {
      const a = (j / radial) * Math.PI * 2;
      const d = u.clone().multiplyScalar(Math.cos(a)).addScaledVector(w, Math.sin(a));
      nor.push(d.x, d.y, d.z);
      pos.push(line[i]!.x + d.x * r, line[i]!.y + d.y * r, line[i]!.z + d.z * r);
      uv.push(len / DASH, (j / radial) * 3 - 0.25); // (three lines around a cable, one of them on top)
      if (i && j) {
        const c = i * (radial + 1) + j;
        const b = c - radial - 1;
        idx.push(b - 1, b, c, b - 1, c, c - 1);
      }
    }
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  return g;
}

/** Five pitched blades around a hub, radius 1, spinning about y. */
function fanGeometry(): BufferGeometry {
  const list: BufferGeometry[] = [];
  for (let i = 0; i < 5; i++) {
    const b = new BoxGeometry(0.78, 0.07, 0.46);
    const pos = b.getAttribute('position');
    for (let v = 0; v < pos.count; v++) if (pos.getX(v) < 0) pos.setZ(v, pos.getZ(v) * 0.45);
    b.rotateX(-0.42);
    b.translate(0.56, 0, 0);
    b.rotateY((i / 5) * Math.PI * 2);
    b.computeVertexNormals();
    list.push(b.toNonIndexed());
    b.dispose();
  }
  const hub = new CylinderGeometry(0.2, 0.2, 0.24, 14).toNonIndexed();
  list.push(hub);
  const out = new BufferGeometry();
  for (const name of ['position', 'normal'] as const) {
    const all = list.flatMap((g) => [...(g.getAttribute(name).array as Float32Array)]);
    out.setAttribute(name, new Float32BufferAttribute(all, 3));
  }
  list.forEach((g) => g.dispose());
  return out;
}
