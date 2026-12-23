/**
 * hbm / variant "hierarchy" — the memory hierarchy as a tiered display stand. The GPU stands on the top
 * landing; every step below holds one kind of memory: registers, SRAM caches, HBM, DDR/LPDDR, SSD, HDD.
 * Each step is one row of a chart, all on log scales and order-of-magnitude only (示意, no product figures):
 *   - platform width (middle) = capacity;
 *   - rod (left)              = access latency, a signal dot runs out and back: longer = slower;
 *   - lane (right)            = bandwidth, length and dot density grow with bandwidth.
 * Names and values sit on the step's front face, so the hardware on the treads stays uncovered.
 * Step 「記憶體牆」 dims everything except HBM and DDR (same latency class, very different bandwidth) and
 * shows weights + KV cache streaming from HBM into the GPU for every token.
 * Three layouts: landscape, a compact one for phones at 4:3 and a tall one for portrait stages.
 */
import {
  BoxGeometry,
  BufferGeometry,
  Color,
  CylinderGeometry,
  Euler,
  Float32BufferAttribute,
  Group,
  InstancedMesh,
  LineBasicMaterial,
  LineSegments,
  Matrix4,
  Mesh,
  MeshStandardMaterial,
} from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { addStudioLights } from '../../core/lights';
import { scaleCount } from '../../core/quality';
import type { CameraPose, CardContent, LabelHandle, Palette, SceneCameraSpec, SceneContext, SceneInstance } from '../../core/types';
import { PathFlow, type FlowPath } from '../../kit/PathFlow';
import { Looks, buildFloor, dampRim, exact, orbit, partColors, plate, setMatrix, type PartColors } from '../cowos/common';
import { paintGpu, skin } from '../cowos/textures';
import { crossLink, HOTSPOT_TEXT, LINKS, resumeFocus, STACK_PART_STEP } from './links';

/* ───────────────────────── tiers (log10 values: 數量級示意) ───────────────────────── */

interface Tier {
  id: string;
  name: string;
  /** Shorter name for narrow stages. */
  short?: string;
  where: string;
  /** log10 bytes */
  cap: number;
  /** log10 bytes per second */
  bw: number;
  /** log10 seconds */
  lat: number;
  capText: string;
  bwText: string;
  latText: string;
}
const TIERS: readonly Tier[] = [
  { id: 'registers', name: '暫存器', where: 'GPU 晶片內', cap: 7.4, bw: 14.6, lat: -9.4, capText: '數十 MB', bwText: '數百 TB/s', latText: '< 1 ns' },
  { id: 'sram', name: 'SRAM 快取', short: 'SRAM', where: 'GPU 晶片內（L1／L2）', cap: 8.0, bw: 13.5, lat: -7.6, capText: '約百 MB', bwText: '數十 TB/s', latText: '數十 ns 級' },
  { id: 'hbm-stack', name: 'HBM', where: '封裝內，緊鄰 GPU', cap: 11.4, bw: 12.75, lat: -6.8, capText: '數百 GB', bwText: '數 TB/s 以上', latText: '約百 ns 級' },
  { id: 'ddr', name: 'DDR／LPDDR', short: 'DDR', where: 'CPU 端主記憶體', cap: 11.9, bw: 11.6, lat: -6.8, capText: '數百 GB～TB', bwText: '數百 GB/s', latText: '約百 ns 級' },
  { id: 'ssd', name: 'SSD', where: '伺服器內的快閃儲存', cap: 13.5, bw: 10.4, lat: -4.3, capText: '數十 TB', bwText: '數十 GB/s', latText: '數十 µs' },
  { id: 'hdd', name: 'HDD', where: '儲存伺服器', cap: 15.3, bw: 8.4, lat: -2.3, capText: 'PB 級', bwText: '數百 MB/s', latText: '數 ms' },
];
const SRAM_I = 1;
const HBM_I = 2;
const DDR_I = 3;
const LAT = { min: -10, max: -2 }; // 0.1 ns … 10 ms
const BW = { min: 8, max: 15 }; // 100 MB/s … 1 PB/s
const CAP = { min: 7, max: 16 };
const LAT_TICKS: readonly [number, string][] = [
  [-9, '1 ns'],
  [-6, '1 µs'],
  [-3, '1 ms'],
];
const BW_TICKS: readonly [number, string][] = [
  [9, '1 GB/s'],
  [12, '1 TB/s'],
  [15, '1 PB/s'],
];
const norm = (v: number, r: { min: number; max: number }) => Math.min(1, Math.max(0, (v - r.min) / (r.max - r.min)));

/* ───────────────────────── layouts ───────────────────────── */

interface Lay {
  /** Step height and depth. */
  rise: number;
  tread: number;
  /** Half the width of the stand. */
  half: number;
  /** Where the rods (left) and lanes (right) start, and their longest length. */
  xb: number;
  barMax: number;
  /** Platform widths at the ends of the capacity scale. */
  wMin: number;
  wMax: number;
}
type Mode = 'land' | 'comp' | 'port';
const LAYOUTS: Record<Mode, Lay> = {
  land: { rise: 0.76, tread: 0.74, half: 5.8, xb: 2.5, barMax: 3.1, wMin: 0.9, wMax: 4.5 },
  comp: { rise: 0.8, tread: 0.68, half: 4.2, xb: 1.85, barMax: 2.2, wMin: 0.8, wMax: 3.3 },
  port: { rise: 0.96, tread: 0.86, half: 3.3, xb: 1.45, barMax: 1.72, wMin: 0.7, wMax: 2.55 },
};
const LANDING = 1.3; // depth of the top landing
const modeFor = (s: { width: number; aspect: number }): Mode => (s.aspect < 0.95 ? 'port' : s.width < 560 ? 'comp' : 'land');

export const HIER_CAMERA: SceneCameraSpec = {
  ...orbit([0, 2.38, 0], 4, 22, 21, 24),
  minDistance: 6,
  maxDistance: 30,
  minPolar: 0.5,
  maxPolar: 1.5,
  minAzimuth: -0.95,
  maxAzimuth: 0.95,
  portrait: orbit([0, 3.3, 0], 6, 22, 21.4, 28),
};
const POSES: Record<Mode, readonly [home: CameraPose | null, wall: CameraPose]> = {
  land: [null, orbit([0.05, 3.6, -0.4], 5, 21, 15.6, 24)],
  comp: [orbit([0, 2.75, 0], 4, 20, 15.2, 24), orbit([0, 2.75, 0], 4, 20, 15.2, 24)],
  port: [null, orbit([0, 3.3, 0], 6, 22, 21.4, 28)],
};

/* ───────────────────────── colours ───────────────────────── */

const WHITE = new Color(1, 1, 1);
const mix = (a: Color, b: Color, k: number) => a.clone().lerp(b, k);

/** One hue per tier; the same parts wear the same hue in the chip scenes (cache blue, HBM pink). */
const tierColor = (i: number, p: Palette): Color => {
  switch (i) {
    case 0:
      return p.seg['ai-accelerators'].clone();
    case 1:
      return p.seg['servers-systems'].clone();
    case 2:
      return p.seg['memory-storage'].clone();
    case 3:
      return mix(p.seg['memory-storage'], WHITE, 0.4);
    case 4:
      return p.seg['datacenter-infra'].clone();
    default:
      return mix(p.seg['networking-optics'], p.muted, 0.45);
  }
};

/* ───────────────────────── merged models ───────────────────────── */

type Ink = (p: Palette, c: PartColors) => Color;

/** Collects simple solids, each with a colour rule, into one mesh whose vertex colours follow the theme. */
class Model {
  private parts: BufferGeometry[] = [];
  private inks: [count: number, ink: Ink][] = [];
  private frame = new Matrix4();

  /** Everything added by `fn` is placed in this frame. */
  at(x: number, y: number, z: number, tilt: number, fn: () => void): void {
    this.frame.makeRotationFromEuler(new Euler(tilt, 0, 0)).setPosition(x, y, z);
    fn();
    this.frame.identity();
  }
  add(g: BufferGeometry, ink: Ink): void {
    const n = g.index ? g.toNonIndexed() : g;
    if (n !== g) g.dispose();
    n.applyMatrix4(this.frame);
    this.parts.push(n);
    this.inks.push([n.getAttribute('position').count, ink]);
  }
  /** A box standing on y; `r` rounds its edges. */
  box(w: number, h: number, d: number, x: number, y: number, z: number, ink: Ink, r = 0): void {
    this.add((r ? new RoundedBoxGeometry(w, h, d, 1, r) : new BoxGeometry(w, h, d)).translate(x, y + h / 2, z), ink);
  }
  disc(r: number, h: number, x: number, y: number, z: number, ink: Ink, seg = 32): void {
    this.add(new CylinderGeometry(r, r, h, seg).translate(x, y + h / 2, z), ink);
  }
  build(): { geo: BufferGeometry; paint(p: Palette): void } {
    const geo = mergeGeometries(this.parts) ?? new BufferGeometry();
    this.parts.forEach((g) => g.dispose());
    const total = this.inks.reduce((n, [c]) => n + c, 0);
    const col = new Float32BufferAttribute(new Float32Array(total * 3), 3);
    geo.setAttribute('color', col);
    const { inks } = this;
    return {
      geo,
      paint(p) {
        const c = partColors(p);
        let k = 0;
        for (const [n, ink] of inks) {
          const { r, g, b } = ink(p, c);
          for (const end = k + n; k < end; k++) col.setXYZ(k, r, g, b);
        }
        col.needsUpdate = true;
      },
    };
  }
}

const SLAB_H = 0.1;
/** The platform (its width is the capacity) and the hardware on it. Origin: middle of the tread. */
function tierModel(i: number, w: number, d: number): Model {
  const m = new Model();
  const main: Ink = (p) => tierColor(i, p);
  const deep: Ink = (p, c) => mix(tierColor(i, p), c.silicon, 0.3);
  const light: Ink = (p) => mix(tierColor(i, p), WHITE, 0.45);
  const ink: Ink = (_p, c) => c.silicon;
  const gold: Ink = (_p, c) => c.gold;
  const steel: Ink = (_p, c) => mix(c.solder, WHITE, 0.35);
  m.box(w, SLAB_H, d, 0, 0, 0, deep, 0.03);
  const y = SLAB_H;
  /** `n` things side by side, evenly spread over the platform. */
  const spread = (n: number, fn: (x: number, cell: number) => void) => {
    const cell = (w - 0.12) / n;
    for (let k = 0; k < n; k++) fn(-w / 2 + 0.06 + (k + 0.5) * cell, cell);
  };
  switch (i) {
    case 0: // registers: a few tiny cells
      spread(6, (x, cell) => {
        for (const z of [-0.14, 0.14]) m.box(cell * 0.66, 0.11, cell * 0.66, x, y, z * (d / 0.62), light, 0.012);
      });
      break;
    case 1: // SRAM: cache blocks with bit lines
      spread(4, (x, cell) => {
        for (const z of [-0.145, 0.145]) {
          m.box(cell * 0.84, 0.13, d * 0.38, x, y, z * (d / 0.62), main, 0.015);
          for (const k of [-0.25, 0, 0.25]) m.box(0.018, 0.006, d * 0.3, x + k * cell * 0.8, y + 0.13, z * (d / 0.62), light);
        }
      });
      break;
    case 2: // HBM: layered stacks on a dark base die
      spread(4, (x, cell) => {
        const s = Math.min(cell * 0.84, d * 0.86);
        m.box(s, 0.04, s, x, y, 0, ink);
        for (let k = 0; k < 7; k++) {
          m.box(s * 0.96, 0.012, s * 0.96, x, y + 0.04 + k * 0.038, 0, (_p, c) => mix(c.hbm, c.silicon, 0.7));
          m.box(s, 0.026, s, x, y + 0.052 + k * 0.038, 0, k === 6 ? light : main);
        }
        m.box(s * 0.92, 0.004, s * 0.1, x, y + 0.306, 0, ink);
      });
      break;
    case 3: // DDR: upright memory modules
      for (const z of [-0.17, 0.14])
        spread(3, (x, cell) => {
          const mw = cell * 0.88;
          m.box(mw + 0.05, 0.07, 0.12, x, y, z, ink);
          m.box(mw, 0.3, 0.035, x, y + 0.02, z, (_p, c) => c.abf);
          m.box(mw * 0.94, 0.03, 0.04, x, y + 0.075, z, gold);
          for (let k = 0; k < 6; k++) m.box(mw * 0.115, 0.14, 0.03, x + ((k - 2.5) * mw) / 6.4, y + 0.14, z + 0.025, ink);
        });
      break;
    case 4: // SSD: flash drives leaning back
      spread(4, (x, cell) => {
        const mw = cell * 0.86;
        m.box(mw * 0.7, 0.16, 0.12, x, y, -0.12, ink);
        m.at(x, y + 0.02, 0.24, 0.62, () => {
          m.box(mw, 0.06, 0.5, 0, 0, -0.25, main, 0.02);
          m.box(mw * 0.84, 0.012, 0.2, 0, 0.056, -0.33, (_p) => WHITE.clone());
          m.box(mw * 0.5, 0.004, 0.035, -mw * 0.12, 0.068, -0.37, ink);
          m.box(mw * 0.32, 0.004, 0.035, -mw * 0.21, 0.068, -0.3, ink);
          for (const k of [-0.27, 0, 0.27]) m.box(mw * 0.2, 0.02, 0.13, k * mw, 0.056, -0.12, ink);
          m.box(mw * 0.6, 0.03, 0.03, 0, 0.015, 0.012, gold);
        });
      });
      break;
    default: // HDD: open drives with platter, spindle and arm
      spread(4, (x, cell) => {
        const mw = cell * 0.86;
        const R = Math.min(mw * 0.4, 0.23);
        m.box(mw * 0.7, 0.18, 0.12, x, y, -0.14, ink);
        m.at(x, y + 0.02, 0.26, 0.62, () => {
          m.box(mw, 0.08, 0.56, 0, 0, -0.28, deep, 0.025);
          m.box(mw * 0.92, 0.006, 0.51, 0, 0.078, -0.28, ink);
          m.disc(R, 0.03, 0, 0.084, -0.32, steel, 40);
          m.disc(R * 0.3, 0.02, 0, 0.114, -0.32, main, 24);
          m.disc(R * 0.12, 0.03, 0, 0.114, -0.32, ink, 16);
          m.disc(0.04, 0.05, mw * 0.36, 0.084, -0.07, gold, 16);
          m.add(new BoxGeometry(0.035, 0.012, R * 1.25).translate(0, 0, -R * 0.62).rotateY(0.72).translate(mw * 0.36, 0.128, -0.07), gold);
        });
      });
  }
  return m;
}

export function createHierarchyScene(ctx: SceneContext): SceneInstance {
  const { scene, labels, hotspots } = ctx;
  const root = new Group();
  root.name = 'hbm-hierarchy';
  scene.add(root);
  const lights = addStudioLights(scene, ctx.palette);
  const looks = new Looks(ctx);
  const floor = buildFloor(ctx, 12, 0.75);
  root.add(floor.group);
  let mode: Mode = modeFor(ctx.size);
  let L = LAYOUTS[mode];
  let step = 0;
  let wallK = 0; // step 「記憶體牆」 extras (0..1)
  const dimOf = (i: number) => (i === HBM_I || i === DDR_I ? 0 : wallK);

  const N = TIERS.length;
  /** Row 0 is the landing, row i + 1 holds tier i. Tops, front edges and tread middles. */
  const top = (row: number) => (N + 1 - row) * L.rise;
  const front = (row: number) => LANDING + row * L.tread - (LANDING + N * L.tread) / 2;
  const mid = (row: number) => (row ? front(row) - L.tread / 2 : front(0) - LANDING / 2);
  const wOf = (t: Tier) => L.wMin + norm(t.cap, CAP) * (L.wMax - L.wMin);
  const latLen = (t: Tier) => Math.max(0.1, norm(t.lat, LAT) * L.barMax);
  const bwLen = (t: Tier) => Math.max(0.1, norm(t.bw, BW) * L.barMax);
  const laneD = (t: Tier) => 0.14 + 0.36 * norm(t.bw, BW);

  /* ───────── meshes (made once; layouts only swap their geometry) ───────── */
  const lit = (group: string, hot: string, roughness: number, metalness: number) =>
    looks.add(new MeshStandardMaterial({ vertexColors: true, roughness, metalness }), group, hot, () => new Color(1, 1, 1));
  const solid = (mat: MeshStandardMaterial) => {
    const m = new Mesh<BufferGeometry, MeshStandardMaterial>(new BufferGeometry(), mat);
    root.add(m);
    return m;
  };
  const painters: ((p: Palette) => void)[] = [];
  const stand = solid(lit('stand', '', 0.62, 0.02));
  const rows = TIERS.map((t, i) => solid(lit(`t${i}`, t.id, 0.45, 0.12)));

  const unit = ctx.track(new BoxGeometry(1, 1, 1));
  const strips = () => {
    const mat = ctx.track(new MeshStandardMaterial({ roughness: 0.45, metalness: 0.08 }));
    const m = new InstancedMesh(unit, mat, N);
    m.setColorAt(0, new Color());
    root.add(m);
    ctx.track({ dispose: () => m.dispose() });
    return m;
  };
  const rods = strips();
  const lanes = strips();

  // The GPU: a package leaning on a stand, so its floorplan faces the reader.
  const gpu = new Group();
  root.add(gpu);
  const gpuBody = new Mesh<BufferGeometry, MeshStandardMaterial>(new BufferGeometry(), lit('gpu', 'gpu', 0.5, 0.08));
  const gpuSkin = skin(ctx, 1024, 776, paintGpu);
  const dieMat = looks.add(new MeshStandardMaterial({ map: gpuSkin.tex, roughness: 0.4, metalness: 0.2 }), 'gpu', 'gpu', () => new Color(1, 1, 1));
  const TILT = 0.62;
  const die = new Mesh(ctx.track(plate(1.25, 0.95, 0.09, 0.03, 0.012)), dieMat);
  const lean = new Group();
  lean.rotation.x = TILT;
  lean.position.set(0, 0.06, 0.48);
  die.position.set(0, 0.1, -0.62);
  lean.add(die);
  gpu.add(gpuBody, lean);
  {
    const m = new Model();
    const ink: Ink = (_p, c) => c.silicon;
    m.box(2.1, 0.07, 1.1, 0, 0, 0, ink, 0.025);
    m.box(1.2, 0.5, 0.12, 0, 0.05, -0.32, ink);
    m.at(0, 0.06, 0.48, TILT, () => {
      m.box(1.9, 0.1, 1.24, 0, 0, -0.62, (_p, c) => c.abf, 0.02);
      for (let k = 0; k < 9; k++) for (const s of [-1, 1]) m.box(0.09, 0.04, 0.06, -0.72 + k * 0.18, 0.1, -0.62 + s * 0.54, (_p, c) => c.gold);
      for (let k = 0; k < 5; k++) for (const s of [-1, 1]) m.box(0.06, 0.04, 0.09, s * 0.8, 0.1, -0.98 + k * 0.18, (_p, c) => c.gold);
    });
    const b = m.build();
    gpuBody.geometry = ctx.track(b.geo);
    painters.push(b.paint);
  }

  // Scale lines run down the stand like the rules of a chart.
  const ruleGeo = ctx.track(new BufferGeometry());
  const ruleMat = ctx.track(new LineBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, toneMapped: false }));
  root.add(new LineSegments(ruleGeo, ruleMat));
  let ruleAlpha: number[] = [];

  /* ───────── flows ───────── */
  interface FlowSet {
    flow: PathFlow;
    max: number;
  }
  let laneFlow: FlowSet | null = null;
  let pingFlow: FlowSet | null = null;
  let wallFlow: FlowSet | null = null;
  const laneTier: number[] = [];
  const allFlows = () => [laneFlow, pingFlow, wallFlow].filter((f): f is FlowSet => !!f);
  const makeFlow = (paths: FlowPath[], max: number, opts: Partial<ConstructorParameters<typeof PathFlow>[0]>): FlowSet => {
    // Solid dots on both themes: they run over lit parts, where a glow bleaches to white.
    const flow = new PathFlow({ paths, count: max, theme: 'light', smooth: false, ...opts });
    flow.setCount(scaleCount(max, ctx.tier, Math.min(max, 12)));
    flow.setReduced(!ctx.animate);
    root.add(flow.object);
    return { flow, max };
  };

  /* ───────── labels ───────── */
  const nameLabels: LabelHandle[] = TIERS.map((t) => labels.add({ text: t.name, align: 'center', priority: 32, hotspot: t.id }));
  const latLabels = TIERS.map((t) => labels.add({ text: t.latText, align: 'left', kind: 'muted', priority: 22, hotspot: t.id }));
  const bwLabels = TIERS.map((t) => labels.add({ text: t.bwText, align: 'right', kind: 'muted', priority: 22, hotspot: t.id }));
  const hLat = labels.add({ text: '', align: 'center', kind: 'strong', priority: 36 });
  const hBw = labels.add({ text: '', align: 'center', kind: 'strong', priority: 36 });
  const hCap = labels.add({ text: '', align: 'below', kind: 'muted', priority: 30 });
  const gpuLabel = labels.add({ text: 'GPU 運算核心', align: 'center', kind: 'strong', priority: 34, hotspot: 'gpu' });
  const tickLabels = [...LAT_TICKS, ...BW_TICKS].map(([, text]) => labels.add({ text, align: 'below', kind: 'tag', priority: 8 }));
  const wallLat = labels.add({ text: '', align: 'center', kind: 'strong', priority: 38 });
  const wallBw = labels.add({ text: 'HBM 頻寬高出一截', align: 'center', kind: 'strong', priority: 38 });
  const wallNote = labels.add({ text: '', align: 'right', priority: 39 });

  /* ───────── layout ───────── */
  let layoutPaint: ((p: Palette) => void)[] = [];
  const build = () => {
    L = LAYOUTS[mode];
    const land = mode === 'land';
    layoutPaint = [];
    const put = (mesh: Mesh<BufferGeometry, MeshStandardMaterial>, m: Model) => {
      mesh.geometry.dispose();
      const b = m.build();
      mesh.geometry = b.geo;
      layoutPaint.push(b.paint);
    };

    /* The stand: solid steps in the tier's tint, a bright nosing on every edge, dark side panels. */
    const paper = (p: Palette) => (p.theme === 'dark' ? mix(p.bg, WHITE, 0.07) : WHITE.clone());
    const s = new Model();
    for (let r = 0; r <= N; r++) {
      const hue = (p: Palette) => tierColor(Math.max(0, r - 1), p);
      const depth = r ? L.tread : LANDING;
      const z = mid(r);
      s.box(2 * L.half, top(r) - 0.05, depth, 0, 0, z, (p) => mix(paper(p), hue(p), p.theme === 'dark' ? 0.2 : 0.4));
      s.box(2 * L.half, 0.05, depth, 0, top(r) - 0.05, z, (p) => mix(paper(p), hue(p), p.theme === 'dark' ? 0.34 : 0.17));
      s.box(2 * L.half, 0.055, 0.05, 0, top(r) - 0.055, front(r) + 0.02, (p) => hue(p));
      for (const side of [-1, 1]) s.box(0.13, top(r) + 0.07, depth + 0.05, side * (L.half + 0.065), 0, z + 0.025, (_p, c) => c.silicon);
    }
    put(stand, s);

    TIERS.forEach((t, i) => {
      const r = i + 1;
      const y = top(r);
      put(rows[i]!, tierModel(i, wOf(t), L.tread * 0.8));
      rows[i]!.position.set(0, y, mid(r) + 0.05);
      rows[i]!.scale.y = 0.86; // keeps the hardware clear of the name on the step behind
      const ll = latLen(t);
      setMatrix(rods, i, -L.xb - ll / 2, y + 0.07, mid(r) + 0.05, ll, 0.14, 0.14);
      const bl = bwLen(t);
      setMatrix(lanes, i, L.xb + bl / 2, y + 0.04, mid(r) + 0.05, bl, 0.08, laneD(t) * (L.tread / 0.8));
      const ly = y - L.rise * 0.44;
      const zf = front(r) + 0.02;
      nameLabels[i]!.set({ text: `${land ? t.name : (t.short ?? t.name)}・${t.capText}`, position: [0, ly, zf] });
      // Narrow stages: shorter values at the outer edges, clear of the names.
      const brief = (s: string) => (land ? s : s.replace(/ ?(級|以上)$/, ''));
      latLabels[i]!.set({ text: brief(t.latText), ...(land ? { position: [-L.xb, ly, zf], align: 'left', offset: [10, 0] } : { position: [-L.half, ly, zf], align: 'right', offset: [-9, 0] }) });
      bwLabels[i]!.set({ text: brief(t.bwText), ...(land ? { position: [L.xb, ly, zf], align: 'right', offset: [-10, 0] } : { position: [L.half, ly, zf], align: 'left', offset: [9, 0] }) });
    });
    for (const m of [rods, lanes]) {
      m.instanceMatrix.needsUpdate = true;
      m.boundingSphere = null;
    }
    gpu.position.set(0, top(0), mid(0) + 0.05);
    gpu.scale.setScalar(land ? 1 : 0.9);

    /* Headings, notes, axis ticks. */
    const yh = top(0) + (land ? 0.42 : 0.3);
    const xc = L.xb + L.barMax / 2;
    hLat.set({ text: land ? '← 存取延遲（越短越快）' : '← 延遲', kind: land ? 'strong' : 'default', position: [-xc, yh, mid(0)] });
    hBw.set({ text: land ? '頻寬（越長越多）→' : '頻寬 →', kind: land ? 'strong' : 'default', position: [xc, yh, mid(0)] });
    gpuLabel.set({ text: 'GPU 運算核心', kind: land ? 'strong' : 'default' });
    hCap.set({ text: land ? '平台寬度＝容量・皆為對數刻度、數量級示意' : '平台寬度＝容量・對數刻度示意', position: [0, 0, front(N) + 0.1] });
    const xs = [...LAT_TICKS.map(([v]) => -L.xb - norm(v, LAT) * L.barMax), ...BW_TICKS.map(([v]) => L.xb + norm(v, BW) * L.barMax)];
    xs.forEach((x, k) => tickLabels[k]!.set({ position: [x, 0, front(N) + 0.1], visible: land }));

    /* 「記憶體牆」 callouts use the front faces of the two dimmed steps above HBM. */
    const onStep = (row: number): number => top(row) - L.rise * 0.44;
    wallLat.set({ text: land ? 'HBM 與 DDR 延遲相近' : '延遲相近', kind: land ? 'strong' : 'default', position: [-xc, onStep(SRAM_I + 1), front(SRAM_I + 1)] });
    wallBw.set({ text: land ? 'HBM 頻寬高出一截' : '頻寬較高', kind: land ? 'strong' : 'default', position: [xc, onStep(SRAM_I + 1), front(SRAM_I + 1)] });
    wallNote.set({ text: land ? '權重＋KV Cache：每個 Token 都要讀一遍' : '權重＋KV Cache', position: [land ? 0.75 : 0.45, onStep(1), front(1) + 0.3], visible: false });

    /* Scale lines down the steps. */
    const pos: number[] = [];
    ruleAlpha = [];
    const rule = (x: number, a: number) => {
      const seg = (...v: number[]) => {
        pos.push(...v);
        ruleAlpha.push(a, a);
      };
      const e = 0.006;
      for (let r = 1; r <= N; r++) {
        seg(x, top(r) + e, front(r) - L.tread, x, top(r) + e, front(r) - 0.01);
        seg(x, top(r) - 0.06, front(r) + e, x, r < N ? top(r + 1) : 0, front(r) + e);
      }
    };
    for (let v = LAT.min; v <= LAT.max; v++) rule(-L.xb - norm(v, LAT) * L.barMax, v === LAT.min ? 0.75 : LAT_TICKS.some(([k]) => k === v) ? 0.42 : 0.16);
    for (let v = BW.min; v <= BW.max; v++) rule(L.xb + norm(v, BW) * L.barMax, v === BW.min ? 0.75 : BW_TICKS.some(([k]) => k === v) ? 0.42 : 0.16);
    ruleGeo.setAttribute('position', new Float32BufferAttribute(pos, 3));
    ruleGeo.setAttribute('color', new Float32BufferAttribute(new Float32Array(ruleAlpha.length * 4), 4));
    ruleGeo.computeBoundingSphere();

    /* Flows (rebuilt with the layout). */
    for (const f of allFlows()) f.flow.dispose();
    const lanePaths: FlowPath[] = [];
    laneTier.length = 0;
    TIERS.forEach((t, i) => {
      const y = top(i + 1) + 0.12;
      const k = norm(t.bw, BW);
      const spread = laneD(t) * (L.tread / 0.8) * 0.3;
      for (const dz of k > 0.6 ? [-1, 0, 1] : k > 0.3 ? [-0.6, 0.6] : [0]) {
        const z = mid(i + 1) + 0.05 + dz * spread;
        lanePaths.push({ points: [[L.xb + bwLen(t) - 0.05, y, z], [L.xb + 0.05, y, z]], weight: 0.25 + 1.5 * k * k, speed: 0.25 + 1.6 * k });
        laneTier.push(i);
      }
    });
    laneFlow = makeFlow(lanePaths, land ? 210 : 130, { size: land ? 0.075 : 0.09, sizeVariance: 0.15, speed: 0.75, speedVariance: 0.1, fadeEnds: 0.08, seed: 21 });
    pingFlow = makeFlow(
      TIERS.map((t, i) => {
        const y = top(i + 1) + 0.16;
        const z = mid(i + 1) + 0.14;
        const a: [number, number, number] = [-L.xb - 0.05, y, z];
        return { points: [a, [-L.xb - latLen(t) + 0.05, y, z], a] };
      }),
      N,
      { size: land ? 0.15 : 0.17, sizeVariance: 0, speed: 1.1, speedVariance: 0, fadeEnds: 0.02, byLength: false, seed: 4 },
    );
    pingFlow.flow.setCount(N);
    const y0 = top(HBM_I + 1) + SLAB_H + 0.36;
    const z0 = mid(HBM_I + 1) + 0.05;
    const y1 = top(0) + 0.5;
    const z1 = mid(0) + 0.45;
    const span = (wOf(TIERS[HBM_I]!) - 0.12) / 4;
    wallFlow = makeFlow(
      [-1.5, -0.5, 0.5, 1.5].map((k) => ({
        points: [
          [k * span, y0, z0],
          [k * span * 0.96, y0 + (y1 - y0) * 0.42, z0 + 0.3],
          [k * span * 0.7, y0 + (y1 - y0) * 0.85, z1 + 0.35],
          [k * span * 0.42, y1, z1],
        ],
      })),
      120,
      { size: land ? 0.09 : 0.11, sizeVariance: 0.1, speed: 0.9, speedVariance: 0, fadeEnds: 0.06, seed: 8, smooth: true },
    );
  };

  /* ───────── colours ───────── */
  const applyLook = () => {
    const p = ctx.palette;
    const c = partColors(p);
    const dark = p.theme === 'dark';
    TIERS.forEach((_, i) => {
      const hue = tierColor(i, p);
      const d = dimOf(i);
      looks.dim(`t${i}`, d * 0.62);
      const fade = mix(p.bg, hue, dark ? 0.24 : 0.3);
      rods.setColorAt(i, mix(mix(hue, c.silicon, 0.12), fade, d));
      lanes.setColorAt(i, mix(mix(hue, c.silicon, 0.12), fade, d));
      // Dimmed tiers drop their names and values: their steps carry the 「記憶體牆」 callouts.
      const on = d < 0.5;
      nameLabels[i]!.set({ swatch: hue.getStyle(), visible: on });
      latLabels[i]!.set({ visible: on });
      bwLabels[i]!.set({ visible: on });
    });
    for (const m of [rods, lanes]) if (m.instanceColor) m.instanceColor.needsUpdate = true;
    looks.paint();

    laneFlow?.flow.recolor((k) => mix(WHITE, mix(p.bg, tierColor(laneTier[k] ?? 0, p), 0.3), dimOf(laneTier[k] ?? 0)));
    pingFlow?.flow.recolor((i) => mix(c.power, mix(p.bg, c.power, 0.25), dimOf(i)));
    wallFlow?.flow.recolor(() => mix(c.hbm, dark ? WHITE : c.silicon, dark ? 0.3 : 0.08));
    if (wallFlow) {
      wallFlow.flow.setOpacity(wallK);
      wallFlow.flow.object.visible = wallK > 0.01;
    }
    const attr = ruleGeo.getAttribute('color') as Float32BufferAttribute;
    ruleAlpha.forEach((a, k) => attr.setXYZW(k, p.fg.r, p.fg.g, p.fg.b, a * (dark ? 0.6 : 0.55)));
    attr.needsUpdate = true;
    const wall = wallK > 0.5;
    wallLat.set({ visible: wall });
    wallBw.set({ visible: wall });
    // (Compact steps leave no room for it beside the arcs; the caption says the same.)
    wallNote.set({ visible: wall && mode !== 'comp' });
    // The arcs into the GPU run over its name: it steps aside.
    gpuLabel.set({
      swatch: p.css['seg-ai-accelerators'] ?? '',
      position: [wall ? (mode === 'land' ? 0.75 : 0.45) : 0, top(0) - L.rise * 0.46, front(0) + 0.02],
      align: wall ? 'right' : 'center',
    });
    ctx.invalidate();
  };

  const applyPalette = (p: Palette) => {
    lights.apply(p);
    dampRim(lights);
    floor.apply(p);
    gpuSkin.paint(p);
    for (const f of [...painters, ...layoutPaint]) f(p);
    applyLook();
  };

  /* ───────── hotspots ───────── */
  const cardFor = (i: number): CardContent => {
    const t = TIERS[i]!;
    const txt = HOTSPOT_TEXT.get(t.id);
    const c: CardContent = {
      title: t.id === 'hbm-stack' ? 'HBM（高頻寬記憶體）' : (txt?.label ?? t.name),
      subtitle: t.where,
      swatch: tierColor(i, ctx.palette).getStyle(),
      items: [
        { label: '存取延遲', meta: `${t.latText}（示意）` },
        { label: '頻寬', meta: `${t.bwText}（示意）` },
        { label: '容量', meta: `${t.capText}（示意）` },
      ],
    };
    const body =
      t.id === 'hbm-stack'
        ? '和 DDR 同樣是 DRAM，延遲相近；勝在緊貼 GPU、介面極寬，頻寬高出一截，是 AI 晶片最主要的工作記憶體。'
        : txt?.detail;
    if (body) c.body = body;
    const link = LINKS[t.id];
    if (link) {
      c.href = link[0];
      c.linkLabel = link[1];
    }
    return c;
  };
  TIERS.forEach((t, i) => {
    hotspots.register(t.id, {
      object: rows[i]!,
      anchor: rows[i]!,
      pose: exact(ctx, orbit([0, top(i + 1), mid(i + 1)], 5, 24, mode === 'land' ? 13 : 12, 24)),
      card: () => cardFor(i),
      onHighlight: (on) => looks.heat(t.id, on),
    });
  });
  const tierOf = ({ instanceId }: { instanceId?: number }) => (instanceId !== undefined ? (TIERS[instanceId]?.id ?? null) : null);
  ctx.picker.add(rods, { id: tierOf });
  ctx.picker.add(lanes, { id: tierOf });
  hotspots.register('gpu', {
    object: gpu,
    anchor: gpu,
    onHighlight: (on) => looks.heat('gpu', on),
    card: () => {
      const txt = HOTSPOT_TEXT.get('gpu');
      const c: CardContent = { title: txt?.label ?? 'GPU', swatch: ctx.palette.css['seg-ai-accelerators'] ?? '' };
      c.body = '運算核心從晶片內的暫存器與 SRAM 取資料最快；資料一旦要從 HBM 以下的層級搬上來，就得等待更久、能搬的量也更少。';
      const link = LINKS['gpu'];
      if (link) {
        c.href = link[0];
        c.linkLabel = link[1];
      }
      return c;
    },
  });
  for (const [id, s] of Object.entries(STACK_PART_STEP)) if (id !== 'gpu') crossLink(ctx, id, Math.max(1, s === 0 ? 4 : s));

  /* ───────── steps ───────── */
  let dimTween: { cancel(): void } | null = null;
  let camTween: { cancel(): void } | null = null;
  const poseFor = (): CameraPose => {
    const pose = POSES[mode][step === 6 ? 1 : 0];
    return pose ? exact(ctx, pose) : exact(ctx, ctx.homePose);
  };
  const move = (opts?: { duration: number }) => {
    camTween?.cancel();
    camTween = ctx.setPose(poseFor(), opts);
  };
  const goStep = (i: number) => {
    step = i;
    dimTween?.cancel();
    const from = wallK;
    const to = step === 6 ? 1 : 0;
    dimTween = ctx.tween.run(
      (k) => {
        wallK = from + (to - from) * k;
        applyLook();
      },
      { duration: 700, fade: true },
    );
    move(first ? { duration: 0 } : undefined);
    first = false;
  };
  let first = true; // the first step is applied as a cut (no fly-in on load)

  build();
  applyPalette(ctx.palette);
  labels.setMax(ctx.quality === 'low' ? 20 : 34);
  resumeFocus(ctx);

  return {
    update(_dt, t) {
      for (const f of allFlows()) f.flow.update(t);
    },
    setStep(i) {
      goStep(i);
    },
    onMotion(animate) {
      for (const f of allFlows()) f.flow.setReduced(!animate);
    },
    onQuality(_q, tier) {
      for (const f of [laneFlow, wallFlow]) f?.flow.setCount(scaleCount(f.max, tier, 12));
      labels.setMax(tier.maxLabels <= 12 ? 20 : 34);
    },
    onPalette(p) {
      applyPalette(p);
    },
    onResize(size) {
      const next = modeFor(size);
      if (next === mode) return;
      mode = next;
      build();
      applyPalette(ctx.palette);
      move({ duration: 0 });
    },
    dispose() {
      dimTween?.cancel();
      camTween?.cancel();
      looks.dispose();
      for (const f of allFlows()) f.flow.dispose();
      for (const m of [stand, ...rows]) m.geometry.dispose();
      root.removeFromParent();
      lights.group.removeFromParent();
    },
  };
}

