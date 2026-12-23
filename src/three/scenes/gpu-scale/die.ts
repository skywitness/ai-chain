/**
 * gpu-scale · variant `die` — 晶粒內部: a GPU package opened up (schematic units, 示意).
 *
 * Two identical compute dies sit side by side on the interposer (the second one mirrored), each with
 * four HBM stacks on its long edges, on a green substrate with solder balls. The floorplan: 8 GPCs ×
 * 10 SMs, each SM with 4 Tensor Cores and an L1 strip; the L2 cache in two partitions across the
 * middle with a crossbar; HBM PHYs under the stacks; NVLink SerDes on the outer edge; the die-to-die
 * interface on the inner edge. Step `sm` lifts a magnified SM above its tile (4 processing blocks:
 * warp scheduler, register file, CUDA cores, Tensor Core as a 4 × 4 matrix; shared L1) while the die
 * below steps back. Step `hbm-io` explodes one HBM stack into a base die + 8 DRAM dies on gold TSVs.
 * Reduced motion: flows become static dotted streams; the lifted / exploded parts cut to place.
 */
import { BoxGeometry, BufferGeometry, Color, CylinderGeometry, DoubleSide, Float32BufferAttribute, Group, LineSegments, Matrix4, Mesh, MeshBasicMaterial, MeshStandardMaterial, SphereGeometry, type Vector3 } from 'three';
import { addStudioLights } from '../../core/lights';
import { scaleCount } from '../../core/quality';
import type { CameraPose, LabelHandle, Palette, SceneInstance, Tween } from '../../core/types';
import { PathFlow, type FlowPath } from '../../kit/PathFlow';
import { canvasTexture } from '../../kit/canvasTex';
import {
  Highlighter,
  Inst,
  Painted,
  Parts,
  T,
  WHITE,
  bx,
  crossHotspots,
  dk,
  floor,
  focusShadow,
  hotspot,
  mat,
  orbit,
  placeLabels,
  rb,
  shade,
  stepCamera,
  v3,
  type Align,
  type Ctx,
  type InstItem,
  type PlacedLabel,
  type PortraitPlace,
  type Tone,
} from './kit';

/* ───────────────────────── layout (die units) ───────────────────────── */

const DIE = { w: 3.8, d: 3.0, y0: 0.12, h: 0.18 };
const TOP = DIE.y0 + DIE.h; // die surface
const SIB = 4.0; // sibling die centre x (mirrored: x' = SIB - x)
const SUB = { w: 10.2, d: 7.6, h: 0.3, top: -0.004 };
const BALL = 0.085;
/** Where the solder balls stand on the ground. */
export const DIE_FLOOR = SUB.top - SUB.h - BALL * 1.7;
const GPC_X = [-1.17, -0.39, 0.39, 1.17];
const GPC_Z = [-0.8, 0.8];
const SM = { w: 0.33, d: 0.17, h: 0.03 };
const SM_Y = TOP + 0.012;
const HBM = { xs: [-0.95, 0.95], z: 2.32, w: 1.5, d: 1.12, slice: 0.04, gap: 0.008, layers: 9 };
const HERO_SM = { x: -0.39 - 0.18, z: 0.8 + 0.4 }; // the SM that is magnified
const MAG = { x: -0.45, y: 1.62, z: 0.62, w: 2.06, d: 1.2 }; // magnified SM, floating above its tile
const HERO_HBM = { x: -0.95, z: -HBM.z }; // the stack that explodes
const EXPLODE_GAP = 0.15;

const LEVEL: Record<string, number> = { overview: 0, die: 1, sm: 2, 'hbm-io': 3 };
const POSES: readonly CameraPose[] = [
  orbit([2.05, -0.1, 0.42], 13, 51, 15.5),
  orbit([0.0, 0.2, 0.05], 7, 60, 7.6),
  orbit([-0.4, 1.24, 0.72], 10, 47, 4.0),
  orbit([-0.85, 0.62, -1.05], -30, 33, 7.4),
];
/** Portrait (4:5): seen from the NVLink edge, so the two dies stack vertically. */
const PORTRAIT: readonly (CameraPose | null)[] = [null, orbit([0.12, 0.2, 0.0], -90, 62, 9.0), orbit([-0.42, 1.3, 0.72], 8, 47, 5.2), orbit([-0.65, 0.45, -1.15], -30, 33, 7.6)];

export const DIE_CAMERA = {
  ...POSES[0]!,
  fov: 30,
  near: 0.05,
  far: 90,
  minDistance: 2,
  maxDistance: 26,
  minPolar: 0.08,
  maxPolar: 1.4,
  portrait: { ...orbit([1.55, 0.0, 0.1], -80, 53, 18.4), fov: 34 },
};
/** What each step's shadow map covers. */
const SHADOW: readonly (readonly [[number, number, number], number])[] = [
  [[2, 0, 0], 6.6],
  [[0.1, 0.2, 0], 3.6],
  [[-0.4, 0.8, 0.8], 2.4],
  [[-0.4, 0.5, -1], 3.4],
];

/* ───────────────────────── DRAM bank artwork ───────────────────────── */

/** Greyscale artwork multiplied by the pink of the slice: 4 × 4 bank groups around a TSV channel. */
function bankTexture(ctx: Ctx) {
  return ctx.track(
    canvasTexture(512, 384, (g) => {
      g.fillStyle = '#fff';
      g.fillRect(0, 0, 512, 384);
      for (let i = 0; i < 4; i++)
        for (let j = 0; j < 4; j++) {
          const x = 22 + i * 119;
          const y = 20 + j * 80 + (j > 1 ? 30 : 0);
          g.fillStyle = 'rgb(214 206 212)';
          g.fillRect(x, y, 110, 70);
          g.fillStyle = 'rgb(240 236 239)';
          for (let k = 0; k < 6; k++) g.fillRect(x + 7 + k * 17, y + 7, 10, 24);
          for (let k = 0; k < 6; k++) g.fillRect(x + 7 + k * 17, y + 39, 10, 24);
        }
      g.fillStyle = 'rgb(255 255 255)';
      g.fillRect(22, 180, 467, 24);
    }),
  );
}

/** A unit box whose top shows the whole texture and whose sides stay plain. */
function topMapped(): BufferGeometry {
  const g = new BoxGeometry(1, 1, 1);
  const uv = g.getAttribute('uv') as Float32BufferAttribute;
  for (let i = 0; i < uv.count; i++) if (i < 8 || i > 11) uv.setXY(i, 0.01, 0.01);
  return g;
}

/* ───────────────────────── build ───────────────────────── */

export function buildDie(ctx: Ctx): SceneInstance {
  const { scene, materials, labels } = ctx;
  const root = new Group();
  root.name = 'gpu-scale-die';
  scene.add(root);
  const lights = addStudioLights(scene, ctx.palette);
  const hl = new Highlighter(ctx);
  const fl = floor(ctx, 13, 1, DIE_FLOOR + 0.002, 2, 0);
  root.add(fl.object);

  const unit = ctx.track(new BoxGeometry(1, 1, 1));
  const chipMat = ctx.track(new MeshStandardMaterial({ roughness: 0.42, metalness: 0.1 }));
  const goldMat = ctx.track(new MeshStandardMaterial({ roughness: 0.32, metalness: 0.35 }));
  const add = <P extends Inst | Painted>(part: P, parent: Group = root): P => {
    hl.add(part);
    parent.add(part.mesh);
    return part;
  };

  /** How far each region steps back toward the stage colour (0 = full colour). */
  const fade = { die: 0, hbm: 0, hero: 0, sib: 0, base: 0 };
  const back =
    (t: Tone, ...ks: (keyof typeof fade)[]): Tone =>
    (p) => {
      // Mixing happens in linear light: on the dark stage a part only looks faded with a larger share of it.
      const k = Math.max(...ks.map((key) => fade[key]));
      return t(p).lerp(p.bg, dk(p) ? 1 - (1 - k) ** 2.1 : k);
    };

  /* ───────── substrate, solder balls, interposer, dies ───────── */
  const body = new Parts();
  const cx = SIB / 2;
  body.add(back(T.substrate, 'base'), 'gpu-package', rb(SUB.w, SUB.h, SUB.d, 0.09, cx, SUB.top - SUB.h / 2, 0, 3));
  body.add(back(T.silicon, 'base'), 'gpu-package', rb(9.0, DIE.y0, 6.4, 0.03, cx, DIE.y0 / 2, 0, 2));
  body.add(back(T.die, 'die'), 'sm-array', rb(DIE.w, DIE.h, DIE.d, 0.025, 0, DIE.y0 + DIE.h / 2, 0, 2));
  body.add(back(T.die, 'die', 'sib'), 'sm-array', rb(DIE.w, DIE.h, DIE.d, 0.025, SIB, DIE.y0 + DIE.h / 2, 0, 2));
  // Pin-1 corner mark.
  body.add(back(T.data, 'base'), 'gpu-package', bx(0.2, 0.012, 0.2, cx - SUB.w / 2 + 0.24, SUB.top + 0.004, SUB.d / 2 - 0.24));
  const bodyMesh = add(new Painted(ctx, body, { roughness: 0.46, metalness: 0.06 })).mesh;

  const balls: InstItem[] = [];
  const ball = (x: number, z: number) => balls.push({ m: mat(x, SUB.top - SUB.h - BALL * 0.8, z, BALL, BALL, BALL), tone: T.power, id: 'gpu-package' });
  for (let i = 0; i < 34; i++) for (const z of [-1, 1]) ball(cx - SUB.w / 2 + 0.16 + i * 0.2994, z * (SUB.d / 2 - 0.16));
  for (let i = 1; i < 24; i++) for (const x of [-1, 1]) ball(cx + x * (SUB.w / 2 - 0.16), -SUB.d / 2 + 0.16 + i * 0.3033);
  add(new Inst(ctx, ctx.track(new SphereGeometry(1, 12, 8)), goldMat, balls));

  // Gold on the package: capacitors around the rim, NVLink escape traces, the fine wiring between
  // HBM and the PHYs and across the die-to-die seam.
  const gold: InstItem[] = [];
  const capY = SUB.top + 0.04;
  const cap = (x: number, z: number, turn: boolean) => {
    const [w, d] = turn ? [0.12, 0.2] : [0.2, 0.12];
    gold.push({ m: mat(x, capY, z, w, 0.09, d), tone: back(T.power, 'base'), id: 'gpu-package' });
  };
  for (let i = 0; i < 26; i++) for (const s of [-1, 1]) if (!(s > 0 && i < 1)) cap(cx - 4.5 + i * 0.36, s * 3.5, false);
  for (let i = 0; i < 18; i++) {
    const z = -3.06 + i * 0.36;
    cap(cx + 4.8, z, true);
    if (Math.abs(z) > 1.5) cap(cx - 4.8, z, true);
  }
  const NV_Z = Array.from({ length: 9 }, (_, i) => -1.2 + i * 0.3);
  for (const z of NV_Z)
    for (const dz of [-0.05, 0.05]) {
      gold.push({ m: mat(-2.8, SUB.top + 0.004, z + dz, 0.56, 0.012, 0.026), tone: back(T.power, 'base'), id: 'nvlink-io' });
      gold.push({ m: mat(-2.2, DIE.y0 + 0.003, z + dz, 0.58, 0.01, 0.022), tone: back(T.power, 'base'), id: 'nvlink-io' });
    }
  for (const c of [0, SIB])
    for (const hx of HBM.xs)
      for (const s of [-1, 1]) for (let i = 0; i < 15; i++) gold.push({ m: mat(c + hx - 0.56 + i * 0.08, DIE.y0 + 0.003, s * 1.63, 0.022, 0.01, 0.25), tone: back(T.power, 'base'), id: 'hbm' });
  for (let i = 0; i < 28; i++) gold.push({ m: mat(SIB / 2, DIE.y0 + 0.003, -1.35 + i * 0.1, 0.2, 0.01, 0.026), tone: back(T.power, 'base'), id: 'nvlink-io' });
  add(new Inst(ctx, unit, goldMat, gold));

  /* ───────── floorplan blocks (hero + mirrored sibling) ───────── */
  const blocks: InstItem[] = [];
  const both = (x: number, y: number, z: number, sx: number, sy: number, sz: number, tone: Tone, id: string | null, keep = false) => {
    blocks.push({ m: mat(x, y, z, sx, sy, sz), tone: keep ? tone : back(tone, 'die'), id });
    blocks.push({ m: mat(SIB - x, y, z, sx, sy, sz), tone: back(tone, 'die', 'sib'), id });
  };
  const smTone = shade(T.gpu, -0.12);
  const tcTone = shade(T.gpu, 0.52);
  const l1Tone = shade(T.cache, 0.15);
  const phyTone = T.power;
  const nvTone = shade(T.nvlink, 0.3);
  const d2dTone = T.cpu;
  const smCentres: Vector3[] = [];
  for (const gx of GPC_X)
    for (const gz of GPC_Z) {
      both(gx, TOP + 0.006, gz, 0.735, 0.012, 1.03, shade(T.gpu, -0.62), 'sm-array'); // GPC plate
      for (const dx of [-0.18, 0.18])
        for (const dz of [-0.4, -0.2, 0, 0.2, 0.4]) {
          const x = gx + dx;
          const z = gz + dz;
          const hero = Math.abs(x - HERO_SM.x) < 0.01 && Math.abs(z - HERO_SM.z) < 0.01;
          smCentres.push(v3(x, SM_Y + SM.h, z));
          both(x, SM_Y + SM.h / 2, z, SM.w, SM.h, SM.d, smTone, 'sm-array', hero);
          for (const tx of [-0.12, -0.04, 0.04, 0.12]) both(x + tx, SM_Y + SM.h + 0.014, z + 0.025, 0.062, 0.028, 0.078, tcTone, 'tensor-core', hero);
          both(x, SM_Y + SM.h + 0.008, z - 0.058, 0.3, 0.016, 0.032, l1Tone, 'sm-array', hero);
        }
    }
  // L2 partitions: SRAM banks + crossbar.
  for (const side of [-1, 1])
    for (let i = 0; i < 8; i++)
      for (const bz of [-0.105, 0.105]) {
        const x = side * (0.15 + i * 0.18 + 0.08);
        both(x, TOP + 0.03, bz, 0.155, 0.06, 0.18, T.cache, 'l2-cache');
        for (const lx of [-0.036, 0.036]) both(x + lx, TOP + 0.063, bz, 0.045, 0.006, 0.13, shade(T.cache, 0.38), 'l2-cache');
      }
  both(0, TOP + 0.03, 0, 0.17, 0.06, 0.4, shade(T.cache, 0.6), 'l2-cache');
  // HBM PHYs on the long edges, NVLink SerDes on the outer edge, die-to-die interface on the inner one.
  for (const hx of HBM.xs) for (const sz of [-1, 1]) for (let i = 0; i < 8; i++) both(hx - 0.525 + i * 0.15, TOP + 0.02, sz * 1.41, 0.13, 0.04, 0.11, phyTone, 'hbm');
  for (const z of NV_Z) {
    both(-1.73, TOP + 0.025, z, 0.24, 0.05, 0.23, nvTone, 'nvlink-io');
    for (const dz of [-0.06, 0, 0.06]) both(-1.73, TOP + 0.053, z + dz, 0.18, 0.006, 0.026, shade(T.nvlink, 0.75), 'nvlink-io');
  }
  for (let i = 0; i < 14; i++) both(1.76, TOP + 0.02, -1.3 + i * 0.2, 0.18, 0.04, 0.15, d2dTone, 'nvlink-io');
  const floorplan = add(new Inst(ctx, unit, chipMat, blocks));

  /* ───────── HBM stacks (base die + 8 DRAM dies, 示意) ───────── */
  const stacks: { x: number; z: number; hero: boolean }[] = [];
  for (const c of [0, SIB]) for (const hx of HBM.xs) for (const sz of [-1, 1]) stacks.push({ x: c + (c ? -hx : hx), z: sz * HBM.z, hero: c === 0 });
  const heroStack = stacks.find((s) => s.hero && s.x === HERO_HBM.x && s.z === HERO_HBM.z)!;
  const slices: InstItem[] = [];
  const sliceRef: { stack: (typeof stacks)[number]; l: number }[] = [];
  const baseTone = shade(T.nvlink, 0.2);
  for (const s of stacks)
    for (let l = 0; l < HBM.layers; l++) {
      const tone: Tone = l === 0 ? baseTone : shade(T.hbm, l % 2 ? -0.1 : 0.16);
      slices.push({ m: new Matrix4(), tone: s === heroStack ? back(tone, 'hero') : s.hero ? back(tone, 'hbm') : back(tone, 'hbm', 'sib'), id: 'hbm' });
      sliceRef.push({ stack: s, l });
    }
  const hbmMat = ctx.track(new MeshStandardMaterial({ map: bankTexture(ctx), roughness: 0.42, metalness: 0.05 }));
  const hbm = add(new Inst(ctx, ctx.track(topMapped()), hbmMat, slices));
  // Gold TSV columns through the exploded hero stack.
  const tsvCols: [number, number][] = [];
  for (const ix of [-0.6, -0.36, -0.12, 0.12, 0.36, 0.6]) for (const iz of [-0.42, 0, 0.42]) tsvCols.push([heroStack.x + ix, heroStack.z + iz]);
  const tsv = add(
    new Inst(
      ctx,
      ctx.track(new CylinderGeometry(0.02, 0.02, 1, 8, 1)),
      goldMat,
      tsvCols.map(() => ({ m: new Matrix4(), tone: T.power, id: 'hbm' })),
    ),
  );
  let hbmK = 0;
  const sliceY = (l: number, k: number) => DIE.y0 + 0.004 + l * (HBM.slice + HBM.gap + EXPLODE_GAP * k) + HBM.slice / 2;
  const placeHbm = () => {
    slices.forEach((it, i) => {
      const { stack, l } = sliceRef[i]!;
      const k = stack === heroStack ? hbmK : 0;
      const m = l === 0 ? 0 : 0.06;
      it.m = mat(stack.x, sliceY(l, k), stack.z, HBM.w - m, HBM.slice, HBM.d - m);
    });
    hbm.setMatrices();
    const top = sliceY(HBM.layers - 1, hbmK);
    tsv.items.forEach((it, i) => (it.m = mat(tsvCols[i]![0], (DIE.y0 + top) / 2, tsvCols[i]![1], 1, top - DIE.y0, 1)));
    tsv.setMatrices();
    tsv.mesh.visible = hbmK > 0.02;
    ctx.invalidate();
  };
  placeHbm();

  /* ───────── magnified SM ───────── */
  const mag = new Group();
  root.add(mag);
  const BX = [-0.735, -0.245, 0.245, 0.735];
  const pTone = { sched: shade(T.steel, 0.4), reg: T.cpu, core: shade(T.gpu, 0.42) } satisfies Record<string, Tone>;
  const sm = new Parts();
  sm.add(T.die, 'sm-array', rb(MAG.w, 0.09, MAG.d, 0.04, 0, 0, 0, 3));
  const tcPos: Vector3[] = [];
  for (const b of BX) {
    sm.add(shade(T.gpu, -0.5), 'sm-array', rb(0.455, 0.04, 0.88, 0.014, b, 0.062, -0.1, 2));
    sm.add(pTone.sched, 'sm-array', rb(0.4, 0.06, 0.08, 0.012, b, 0.11, -0.47, 2));
    for (let i = 0; i < 5; i++) sm.add(pTone.reg, 'sm-array', rb(0.066, 0.1, 0.13, 0.008, b - 0.167 + i * 0.0835, 0.13, -0.34));
    for (let i = 0; i < 6; i++) for (let j = 0; j < 2; j++) sm.add(pTone.core, 'sm-array', rb(0.054, 0.07, 0.066, 0.01, b - 0.17 + i * 0.068, 0.115, -0.215 + j * 0.086));
    sm.add(T.gpu, 'tensor-core', rb(0.41, 0.075, 0.37, 0.018, b, 0.115, 0.115, 2));
    tcPos.push(v3(b, 0.153, 0.115));
  }
  for (let i = 0; i < 12; i++) sm.add(shade(T.cache, i % 2 ? 0.12 : 0), 'sm-array', rb(0.156, 0.075, 0.16, 0.01, -0.891 + i * 0.162, 0.082, 0.47));
  const magMesh = add(new Painted(ctx, sm, { roughness: 0.42, metalness: 0.08 }), mag).mesh;
  // Each Tensor Core is a 4 × 4 matrix of multiply-add cells; a wave runs through it.
  const cellAt: { r: number; c: number; b: number }[] = [];
  const cells = new Inst(
    ctx,
    ctx.track(rb(0.078, 0.034, 0.068, 0.008)),
    ctx.track(new MeshStandardMaterial({ roughness: 0.4 })),
    tcPos.flatMap((q, b) =>
      Array.from({ length: 16 }, (_, i) => {
        const [r, c] = [Math.floor(i / 4), i % 4];
        cellAt.push({ r, c, b });
        return { m: mat(q.x - 0.138 + c * 0.092, q.y + 0.012, q.z - 0.123 + r * 0.082), tone: tcTone, id: 'tensor-core' };
      }),
    ),
  );
  mag.add(cells.mesh);
  const cA = new Color();
  const cB = new Color();
  const cc = new Color();
  const paintCells = (p: Palette, t: number) => {
    cA.copy(shade(T.gpu, 0.62)(p));
    cB.copy(T.data(p));
    cellAt.forEach(({ r, c, b }, i) => {
      // A diagonal wavefront, the way operands move through a matrix unit.
      const ph = (((t * 2.6 - (r + c) * 0.55 - b * 0.4) % 4.4) + 4.4) % 4.4;
      cells.mesh.setColorAt(i, cc.copy(cA).lerp(cB, Math.max(0, 1 - Math.abs(ph - 1) / 1.1)));
    });
    cells.mesh.instanceColor!.needsUpdate = true;
  };
  // Projection from the real SM tile to the magnified one.
  const leadGeo = ctx.track(new BufferGeometry());
  const lead = new LineSegments(leadGeo, materials.line('muted', { transparent: true, opacity: 0.9 }));
  const beamGeo = ctx.track(new BufferGeometry());
  const beamMat = ctx.track(new MeshBasicMaterial({ transparent: true, opacity: 0.16, depthWrite: false, side: DoubleSide }));
  const beam = new Mesh(beamGeo, beamMat);
  beam.renderOrder = 4;
  root.add(lead, beam);
  let magK = 0;
  const placeMag = () => {
    mag.scale.setScalar(0.12 + 0.88 * magK);
    mag.position.set(HERO_SM.x + (MAG.x - HERO_SM.x) * magK, TOP + SM.h + (MAG.y - TOP - SM.h) * magK, HERO_SM.z + (MAG.z - HERO_SM.z) * magK);
    mag.visible = magK > 0.01;
    lead.visible = beam.visible = magK > 0.5;
    mag.updateMatrixWorld(true);
    const lo: Vector3[] = [];
    const hi: Vector3[] = [];
    for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]] as const) {
      lo.push(v3(HERO_SM.x + (sx * SM.w) / 2, SM_Y + SM.h, HERO_SM.z + (sz * SM.d) / 2));
      hi.push(v3((sx * (MAG.w - 0.05)) / 2, -0.045, (sz * (MAG.d - 0.05)) / 2).applyMatrix4(mag.matrixWorld));
    }
    const line: number[] = [];
    const quad: number[] = [];
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4;
      line.push(...lo[i]!.toArray(), ...hi[i]!.toArray());
      quad.push(...lo[i]!.toArray(), ...lo[j]!.toArray(), ...hi[j]!.toArray(), ...lo[i]!.toArray(), ...hi[j]!.toArray(), ...hi[i]!.toArray());
    }
    leadGeo.setAttribute('position', new Float32BufferAttribute(line, 3));
    beamGeo.setAttribute('position', new Float32BufferAttribute(quad, 3));
    leadGeo.computeBoundingSphere();
    beamGeo.computeBoundingSphere();
    ctx.invalidate();
  };
  placeMag();

  /* ───────── flows ───────── */
  const flows: PathFlow[] = [];
  const MAXES = [300, 170, 170, 56];
  const SIZES = [0.05, 0.056, 0.05, 0.03];
  const mk = (paths: FlowPath[], i: number, speed: number, smooth: boolean, seed: number, parent = root) => {
    const f = ctx.track(new PathFlow({ paths, count: scaleCount(MAXES[i]!, ctx.tier, 16), size: SIZES[i]!, sizeVariance: 0.15, speed, speedVariance: 0.2, smooth, fadeEnds: 0.07, theme: ctx.theme, seed }));
    f.object.renderOrder = 8;
    parent.add(f.object);
    flows.push(f);
    return f;
  };
  const FY = TOP + 0.1;
  // 0: HBM → PHY → L2 → SMs.
  const dataPaths: FlowPath[] = [];
  const topRest = sliceY(HBM.layers - 1, 0) + HBM.slice / 2 + 0.03;
  for (const hx of HBM.xs)
    for (const sz of [-1, 1])
      for (const dx of [-0.36, 0, 0.36])
        dataPaths.push({ points: [v3(hx + dx, topRest, sz * HBM.z), v3(hx + dx, topRest, sz * 1.76), v3(hx + dx, FY, sz * 1.5), v3(hx + dx, FY, sz * 1.0), v3((hx + dx) * 0.8, FY, sz * 0.12)] });
  smCentres.forEach((c, i) => {
    if (i % 3) return;
    const sz = Math.sign(c.z);
    dataPaths.push({ points: [v3(c.x * 0.85, FY, sz * 0.15), v3(c.x, FY, sz * 0.32), v3(c.x, FY, c.z)], weight: 0.6 });
  });
  const dataFlow = mk(dataPaths, 0, 0.8, false, 31);
  // 1: I/O — NVLink off the outer edge along the escape traces, die-to-die across the seam.
  const ioPaths: FlowPath[] = [];
  NV_Z.forEach((z, i) => {
    const pts = [v3(-1.62, FY - 0.02, z), v3(-1.93, FY - 0.02, z), v3(-1.98, DIE.y0 + 0.03, z), v3(-2.48, DIE.y0 + 0.03, z), v3(-2.54, SUB.top + 0.035, z), v3(-3.06, SUB.top + 0.035, z)];
    ioPaths.push({ points: i % 2 ? pts.reverse() : pts });
  });
  for (let i = 0; i < 7; i++) {
    const z = -1.2 + i * 0.4;
    const pts = [v3(1.62, FY - 0.03, z), v3(SIB - 1.62, FY - 0.03, z)];
    ioPaths.push({ points: i % 2 ? pts.reverse() : pts });
  }
  const ioFlow = mk(ioPaths, 1, 0.7, false, 33);
  // 2: down the TSVs of the exploded hero stack, then through the PHY into the L2 cache.
  const topY = sliceY(HBM.layers - 1, 1) + HBM.slice / 2 + 0.03;
  const tsvPaths: FlowPath[] = tsvCols
    .filter(([, z]) => z > heroStack.z)
    .map(([x, z]) => ({ points: [v3(x, topY, z + 0.03), v3(x, DIE.y0 + 0.07, z + 0.03), v3(x, DIE.y0 + 0.07, -1.72), v3(x, DIE.y0 + 0.04, -1.55), v3(x, FY, -1.46), v3(x, FY, -0.9), v3(heroStack.x + (x - heroStack.x) * 0.7, FY, -0.15)] }));
  const tsvFlow = mk(tsvPaths, 2, 0.75, false, 35);
  // 3: inside the magnified SM — L1 → Tensor Cores and registers → Tensor Cores (mag-local units).
  const smPaths: FlowPath[] = [];
  for (const b of BX)
    for (const dx of [-0.1, 0.1]) {
      smPaths.push({ points: [v3(b + dx, 0.14, 0.45), v3(b + dx, 0.17, 0.34), v3(b + dx, 0.2, 0.22)] });
      smPaths.push({ points: [v3(b + dx, 0.2, -0.34), v3(b + dx, 0.19, -0.1), v3(b + dx, 0.2, 0.02)] });
    }
  const smFlow = mk(smPaths, 3, 0.22, false, 37, mag);
  /** Flows shown per level: 0 HBM → L2 → SMs, 1 NVLink + die-to-die, 2 TSVs, 3 inside the SM. */
  const FLOW_LEVELS: readonly (readonly number[])[] = [[0, 1], [0, 1], [3], [1, 2]];

  /* ───────── labels ───────── */
  interface Lab extends PlacedLabel {
    levels: readonly number[];
  }
  const labs: Lab[] = [];
  const swatches: [LabelHandle, Tone][] = [];
  const lab = (levels: readonly number[], text: string, pos: Vector3, o: { align?: Align; kind?: 'default' | 'strong' | 'muted'; priority?: number; hotspot?: string; swatch?: Tone; port?: PortraitPlace } = {}) => {
    const align = o.align ?? 'above';
    const h = labels.add({ text, position: pos, align, kind: o.kind ?? 'default', priority: o.priority ?? 14, ...(o.hotspot ? { hotspot: o.hotspot } : {}) });
    labs.push({ h, levels, land: { pos, align, text }, port: o.port });
    if (o.swatch) swatches.push([h, o.swatch]);
  };
  const [subL, subR] = [cx - SUB.w / 2, cx + SUB.w / 2];
  const zF = SUB.d / 2;
  // overview
  lab([0], 'GPU 運算晶粒 ×2', v3(cx, TOP + 0.05, -zF), { align: 'above', kind: 'strong', priority: 30, hotspot: 'sm-array', swatch: T.gpu, port: { pos: v3(cx + SUB.w / 2, 0.1, -0.2), align: 'above' } });
  lab([0], 'HBM 堆疊', v3(SIB + 1.5, 0.5, -zF + 0.7), { align: 'above', priority: 24, hotspot: 'hbm', swatch: T.hbm, port: { pos: v3(SIB, 0.5, HBM.z), align: 'center' } });
  lab([0], 'NVLink I/O', v3(subL, 0, 0), { align: 'left', priority: 24, hotspot: 'nvlink-io', swatch: nvTone, port: { pos: v3(subL, 0, 0), align: 'below' } });
    lab([0], '中介層', v3(cx + 4.35, DIE.y0, -1.5), { align: 'right', priority: 16, hotspot: 'gpu-package', swatch: T.silicon, port: { pos: v3(-2.1, DIE.y0, 2.35), align: 'center' } });
  lab([0], '封裝載板', v3(subR, 0, 1.4), { align: 'right', priority: 16, hotspot: 'gpu-package', swatch: T.substrate });
  // floorplan
  lab([1], 'GPC（SM 群組）', v3(-1.95, TOP, -1.5), { align: 'left', priority: 28, hotspot: 'sm-array', swatch: T.gpu, port: { pos: v3(GPC_X[0]!, TOP + 0.05, -0.8), align: 'center' } });
  lab([1], 'NVLink SerDes', v3(-1.95, TOP, 1.46), { align: 'left', priority: 26, hotspot: 'nvlink-io', swatch: nvTone });
  lab([1], 'HBM 實體層', v3(1.98, TOP, 1.42), { align: 'right', priority: 24, hotspot: 'hbm', swatch: phyTone, port: { pos: v3(0, TOP, 1.46), align: 'right' } });
  lab([1], '晶粒互連（D2D）', v3(1.98, TOP, -0.95), { align: 'right', priority: 24, hotspot: 'nvlink-io', swatch: d2dTone, port: { pos: v3(2.0, TOP, -0.75), align: 'center' } });
  lab([1], 'L2 快取', v3(1.98, TOP, 0), { align: 'right', priority: 26, hotspot: 'l2-cache', swatch: T.cache, port: { pos: v3(0.7, TOP + 0.06, 0), align: 'center' } });
  lab([1], 'Tensor Core（每 SM 4 個）', v3(1.98, TOP, 0.8), { align: 'right', priority: 24, hotspot: 'tensor-core', swatch: tcTone, port: { pos: v3(GPC_X[1]!, TOP + 0.1, 0.8), align: 'center' } });
  // SM
  const ML = (x: number, y: number, z: number) => v3(MAG.x + x, MAG.y + y, MAG.z + z);
  const [mL, mR] = [-MAG.w / 2 - 0.02, MAG.w / 2 + 0.02];
  lab([2], '1 個 SM（放大）', ML(0, 0.1, -MAG.d / 2), { align: 'above', kind: 'strong', priority: 30, hotspot: 'sm-array', swatch: T.gpu });
  lab([2], 'Tensor Core ×4', ML(mR, 0.1, 0.12), { align: 'right', priority: 28, hotspot: 'tensor-core', swatch: T.gpu, port: { pos: ML(0.735, 0.2, 0.13), align: 'center' } });
  lab([2], 'CUDA 核心', ML(mL, 0.1, -0.16), { align: 'left', priority: 22, hotspot: 'sm-array', swatch: pTone.core, port: { pos: ML(-0.735, 0.16, -0.17), align: 'center' } });
  lab([2], '暫存器檔案', ML(mR, 0.12, -0.36), { align: 'right', priority: 20, hotspot: 'sm-array', swatch: pTone.reg, port: { pos: ML(0.245, 0.18, -0.34), align: 'center' } });
  lab([2], 'Warp 排程器', ML(mL, 0.1, -0.49), { align: 'left', priority: 18, hotspot: 'sm-array', swatch: pTone.sched });
  lab([2], 'L1 快取／共享記憶體', ML(mL, 0.05, 0.47), { align: 'left', priority: 22, hotspot: 'sm-array', swatch: l1Tone, port: { pos: ML(-0.3, 0.0, 0.62), align: 'below' } });
  lab([2], '晶粒上的原位置', v3(HERO_SM.x + 0.2, TOP + 0.05, HERO_SM.z + 0.05), { align: 'right', kind: 'muted', priority: 12 });
  // HBM + I/O
  const hs = heroStack;
  lab([3], 'DRAM 晶粒 ×8（示意）', v3(hs.x, topY, hs.z - 0.3), { align: 'above', priority: 28, hotspot: 'hbm', swatch: T.hbm });
  lab([3], '基底晶粒（邏輯）', v3(hs.x - HBM.w / 2, sliceY(0, 1), hs.z), { align: 'left', priority: 24, hotspot: 'hbm', swatch: baseTone, port: { pos: v3(hs.x - HBM.w / 2 + 0.1, sliceY(0, 1), hs.z + HBM.d / 2), align: 'below' } });
  lab([3], 'TSV 矽穿孔', v3(hs.x + HBM.w / 2, sliceY(4, 1), hs.z + 0.1), { align: 'right', priority: 26, hotspot: 'hbm', swatch: T.power });
  lab([3], 'NVLink → 交換晶片', v3(subL, 0, -1.35), { align: 'left', priority: 24, hotspot: 'nvlink-io', swatch: nvTone });
  lab([3], '晶粒互連（D2D）', v3(SIB / 2, TOP + 0.05, 0.2), { align: 'below', priority: 20, hotspot: 'nvlink-io', swatch: d2dTone });
  lab([3], 'L2 快取', v3(0.7, TOP + 0.08, 0), { align: 'center', priority: 18, hotspot: 'l2-cache', swatch: T.cache });
  labels.setMax(ctx.quality === 'low' ? 12 : 22);
  placeLabels(labs, ctx.size.portrait);

  /* ───────── hotspots ───────── */
  const own = ['sm-array', 'tensor-core', 'l2-cache', 'hbm', 'nvlink-io', 'gpu-package'];
  for (const inst of [floorplan, hbm, tsv, cells]) ctx.picker.add(inst.mesh, { id: inst.idAt });
  ctx.picker.add(magMesh, { id: 'sm-array' });
  ctx.picker.add(bodyMesh, { id: 'gpu-package' });
  hotspot(ctx, hl, 'sm-array', { anchor: v3(GPC_X[1]!, TOP, -0.8), pose: POSES[1]!, pickable: false });
  hotspot(ctx, hl, 'tensor-core', { anchor: ML(0, 0.2, 0.12), pose: POSES[2]!, pickable: false });
  hotspot(ctx, hl, 'l2-cache', { anchor: v3(0.6, TOP, 0), pose: POSES[1]!, pickable: false });
  hotspot(ctx, hl, 'hbm', { anchor: v3(hs.x, 0.5, hs.z), pose: POSES[3]!, pickable: false });
  hotspot(ctx, hl, 'nvlink-io', { anchor: v3(-1.75, TOP, 0), pose: POSES[3]!, pickable: false });
  hotspot(ctx, hl, 'gpu-package', { anchor: v3(-2.4, DIE.y0, 2.6), pose: POSES[0]!, pickable: false });
  crossHotspots(ctx, own, v3(-1.75, TOP, 0)); // tray / rack parts are reached through NVLink

  /* ───────── palette ───────── */
  const applyPalette = (p: Palette) => {
    lights.apply(p);
    fl.apply(p);
    beamMat.color.copy(T.data(p));
    const dot = T.data(p).lerp(WHITE, 0.45);
    for (const f of [dataFlow, tsvFlow]) f.recolor(() => dot);
    ioFlow.recolor(() => WHITE.clone());
    smFlow.recolor(() => WHITE.clone());
    flows.forEach((f, i) => {
      f.setTheme(p.theme);
      f.setSize(SIZES[i]! * (dk(p) ? 1 : 0.85));
      f.setOpacity(1);
    });
    for (const [h, tone] of swatches) h.set({ swatch: `#${tone(p).getHexString()}` });
    hl.apply();
    paintCells(p, 0);
  };
  applyPalette(ctx.palette);

  /* ───────── steps ───────── */
  const FADE: readonly (typeof fade)[] = [
    { die: 0, hbm: 0, hero: 0, sib: 0, base: 0 },
    { die: 0, hbm: 0.15, hero: 0.15, sib: 0.45, base: 0 },
    { die: 0.6, hbm: 0.6, hero: 0.6, sib: 0.7, base: 0.5 },
    { die: 0, hbm: 0.4, hero: 0, sib: 0.4, base: 0 },
  ];
  let level = 0;
  let tw: Tween | null = null;
  const showLevel = (lv: number) => {
    level = lv;
    flows.forEach((f, i) => (f.object.visible = FLOW_LEVELS[lv]!.includes(i) && (i !== 2 || hbmK > 0.98) && (i !== 3 || magK > 0.98)));
    for (const l of labs) l.h.set({ visible: l.levels.includes(lv) });
    ctx.invalidate();
  };
  const animateParts = (lv: number) => {
    tw?.cancel();
    focusShadow(ctx, SHADOW[lv]![0], SHADOW[lv]![1]);
    const [m0, h0, f0] = [magK, hbmK, { ...fade }];
    const m1 = lv === 2 ? 1 : 0;
    const h1 = lv === 3 ? 1 : 0;
    const f1 = FADE[lv]!;
    tw = ctx.tween.run(
      (k) => {
        magK = m0 + (m1 - m0) * k;
        hbmK = h0 + (h1 - h0) * k;
        for (const key of Object.keys(fade) as (keyof typeof fade)[]) fade[key] = f0[key] + (f1[key] - f0[key]) * k;
        placeMag();
        placeHbm();
        hl.apply();
        if (k >= 1) showLevel(level);
      },
      { duration: 1000, ease: 'cubicInOut', delay: 150 },
    );
  };
  for (const f of flows) f.setReduced(!ctx.animate);
  const cam = stepCamera(ctx, POSES, PORTRAIT);

  return {
    update(_dt, t) {
      for (const f of flows) if (f.object.visible) f.update(t);
      if (ctx.animate && level === 2) paintCells(ctx.palette, t);
    },
    setStep(_i, step) {
      const lv = LEVEL[step?.id ?? 'overview'] ?? 0;
      showLevel(lv);
      animateParts(lv);
      cam.go(lv);
    },
    onPalette(p) {
      applyPalette(p);
    },
    onQuality(_q, tier) {
      flows.forEach((f, i) => f.setCount(scaleCount(MAXES[i]!, tier, 16)));
      labels.setMax(tier.maxLabels < 20 ? 12 : 22);
    },
    onResize(size) {
      placeLabels(labs, size.portrait);
      cam.resize(size);
    },
    onMotion(animate) {
      for (const f of flows) f.setReduced(!animate);
      paintCells(ctx.palette, 0);
    },
    dispose() {
      tw?.cancel();
      root.removeFromParent();
    },
  };
}
