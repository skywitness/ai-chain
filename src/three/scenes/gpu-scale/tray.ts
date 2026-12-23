/**
 * gpu-scale — the open 1U compute tray (true footprint, heights exaggerated for legibility 示意):
 * two superchip boards (1 CPU + 2 GPUs each), cold plates with coloured carriers, the coolant loop,
 * fans, network cards and the rear blind-mate connectors. Shared by `chip` (hero tray) and `rack`
 * (the tray pulled out of the exploded stack). Tray-local origin: centre of the floor pan, front +z.
 */
import { BufferGeometry, Float32BufferAttribute, Group, Mesh, MeshStandardMaterial, PlaneGeometry, type Vector3 } from 'three';
import type { Palette } from '../../core/types';
import { canvasTexture } from '../../kit/canvasTex';
import { Painted, Parts, T, bx, cyl, frontBox, mix, pipe, rb, rounded, shade, v3, type Ctx, type Highlighter, type Tone } from './kit';
import { BEZEL, TRAY_W, U } from './rack.model';

export const TRAY = { w: 0.44, d: 0.86 } as const;
export const BOARD_X = [-0.107, 0.107] as const;
export const BOARD = { w: 0.206, z0: -0.345, z1: 0.105 } as const;
export const GPU_DX = 0.0505;
export const GPU_Z = -0.246;
export const CPU_Z = 0.024;
export const PCB_Y = 0.0065;
/** Package heights: substrate, interposer, dies, HBM stacks (exaggerated, 示意). */
export const PK = { sub: 0.0032, int: 0.0014, die: 0.0042, hbm: 0.0058, layers: 9, w: 0.072, d: 0.068 } as const;
/** HBM stack centres and the two die centres inside a package. */
export const HBM_AT: readonly (readonly [number, number])[] = [-1, 1].flatMap((sx) => [0.0068, 0.0196].flatMap((x) => [-1, 1].map((sz) => [sx * x, sz * 0.0192] as const)));
export const DIE_DX = 0.0126;
export const PLATE_Y = PCB_Y + PK.sub + PK.int + PK.hbm + 0.0005;
const PLATE_H = 0.0095;
/** Height of the hoses' centre line above the plates (inlets) and of the return hose that crosses them. */
const HOSE_Y = PLATE_Y + PLATE_H + 0.0062;
const HOSE_R = 0.0044;

/* ───────────────────────── package & chip artwork ───────────────────────── */

const ART = 1024;
type Region = readonly [x: number, y: number, w: number, h: number];
const DIE_ART: Region = [0, 0, 452, 512];
const HBM_ART: Region = [512, 0, 512, 436];
const CPU_ART: Region = [0, 560, 440, 440];

/** Top-view patterns of the GPU die, an HBM stack and the CPU (dark silicon, vivid blocks). */
function chipArt(ctx: Ctx) {
  const tex = ctx.track(canvasTexture(ART, ART, () => {}));
  tex.anisotropy = 8;
  return {
    tex,
    paint(p: Palette) {
      const g = (tex.image as HTMLCanvasElement).getContext('2d');
      if (!g) return;
      const css = (tone: Tone) => tone(p).getStyle();
      const box = (x: number, y: number, w: number, h: number, c: string) => {
        g.fillStyle = c;
        g.fillRect(x, y, w, h);
      };
      // GPU die (left die; the right one is mirrored): NVLink edge left, die-to-die edge right.
      let [x, y, w, h] = DIE_ART;
      box(x, y, w, h, css(T.die));
      for (const yy of [8, h - 36]) for (const xx of [44, 236]) box(x + xx, y + yy, 172, 28, css(T.power));
      for (let i = 0; i < 9; i++) box(x + 8, y + 48 + i * 47, 26, 38, css(shade(T.nvlink, 0.25)));
      for (let i = 0; i < 16; i++) box(x + w - 24, y + 44 + i * 27, 18, 18, css(T.data));
      box(x + 44, y + h / 2 - 25, 366, 50, css(T.cache));
      for (let i = 1; i < 12; i++) box(x + 44 + i * 30.5 - 1, y + h / 2 - 25, 2, 50, css(T.die));
      for (const y0 of [46, 292])
        for (let c = 0; c < 8; c++)
          for (let r = 0; r < 6; r++) {
            const xx = x + 44 + c * 46 + (c > 3 ? 2 : 0) + (c % 2 ? -2 : 2);
            const yy = y + y0 + r * 29;
            box(xx, yy, 40, 24, css(T.gpu));
            box(xx + 5, yy + 5, 13, 14, css(shade(T.gpu, 0.5)));
            box(xx + 22, yy + 5, 13, 14, css(shade(T.gpu, 0.5)));
          }
      // HBM stack lid: DRAM banks on both sides of the through-silicon-via stripe.
      [x, y, w, h] = HBM_ART;
      box(x, y, w, h, css(shade(T.hbm, -0.3)));
      box(x + 10, y + h / 2 - 20, w - 20, 40, css(shade(T.hbm, 0.62)));
      for (let i = 0; i < 24; i++) for (const dy of [-8, 8]) box(x + 24 + i * 20, y + h / 2 + dy - 4, 8, 8, css(T.power));
      for (const y0 of [14, h / 2 + 32])
        for (let c = 0; c < 4; c++)
          for (let r = 0; r < 2; r++) {
            box(x + 14 + c * 123, y + y0 + r * 88, 114, 78, css(shade(T.hbm, 0.08)));
            for (let k = 1; k < 4; k++) box(x + 14 + c * 123 + k * 28.5 - 1.5, y + y0 + r * 88 + 6, 3, 66, css(shade(T.hbm, 0.4)));
          }
      // CPU: a grid of cores around a cache mesh.
      [x, y, w, h] = CPU_ART;
      box(x, y, w, h, css(shade(T.cpu, -0.45)));
      for (let r = 0; r < 7; r++)
        for (let c = 0; c < 8; c++) {
          box(x + 18 + c * 51, y + 18 + r * 58, 43, 48, css(T.cpu));
          box(x + 25 + c * 51, y + 25 + r * 58, 29, 15, css(shade(T.cpu, 0.55)));
        }
      tex.needsUpdate = true;
    },
  };
}

/** A flat quad (facing up) that shows one region of the chip artwork. */
function artQuad(r: Region, w: number, d: number, x: number, y: number, z: number, flip = false): BufferGeometry {
  const g = new PlaneGeometry(w, d);
  const uv = g.getAttribute('uv') as Float32BufferAttribute;
  for (let i = 0; i < uv.count; i++) {
    let u = uv.getX(i);
    const v = uv.getY(i);
    if (flip) u = 1 - u;
    uv.setXY(i, (r[0] + u * r[2]) / ART, 1 - (r[1] + (1 - v) * r[3]) / ART);
  }
  return g.rotateX(-Math.PI / 2).translate(x, y, z);
}

/** One GPU package: green substrate with gold capacitors, pale interposer, 2 dies, 8 HBM stacks. */
function addPackage(solid: Parts, art: Parts, x: number, z: number): void {
  const y0 = PCB_Y;
  const yi = y0 + PK.sub;
  const yd = yi + PK.int;
  const at = (g: BufferGeometry) => g.translate(x, 0, z);
  const id = 'gpu-package';
  solid.add(T.substrate, id, at(rb(PK.w, PK.sub, PK.d, 0.0009, 0, y0 + PK.sub / 2, 0)));
  for (const s of [-1, 1]) {
    for (let i = 0; i < 15; i++) solid.add(T.power, id, at(bx(0.0021, 0.0012, 0.0013, -0.0294 + i * 0.0042, yi + 0.0006, s * 0.0304)));
    for (let i = 0; i < 12; i++) solid.add(T.power, id, at(bx(0.0013, 0.0012, 0.0021, s * 0.0328, yi + 0.0006, -0.0231 + i * 0.0042)));
  }
  solid.add(T.silicon, id, at(bx(0.0585, PK.int, 0.0525, 0, yi + PK.int / 2, 0)));
  for (const s of [-1, 1]) {
    solid.add(shade(T.gpu, -0.42), id, at(bx(0.0238, PK.die, 0.0265, s * DIE_DX, yd + PK.die / 2, 0)));
    art.add(T.white, id, at(artQuad(DIE_ART, 0.0238, 0.0265, s * DIE_DX, yd + PK.die + 0.00005, 0, s > 0)));
  }
  const pitch = PK.hbm / PK.layers;
  for (const [hx, hz] of HBM_AT) {
    solid.add(shade(T.hbm, -0.5), 'hbm', at(bx(0.0108, PK.hbm * 0.98, 0.0092, hx, yd + PK.hbm * 0.49, hz)));
    for (let l = 0; l < PK.layers; l++)
      solid.add(l ? shade(T.hbm, l % 2 ? 0.05 : 0.22) : shade(T.hbm, -0.62), 'hbm', at(bx(0.0112, pitch * 0.74, 0.0096, hx, yd + pitch * (l + 0.5), hz)));
    art.add(T.white, 'hbm', at(artQuad(HBM_ART, 0.0112, 0.0096, hx, yd + PK.hbm + 0.00005 - pitch * 0.13, hz)));
  }
}

/* ───────────────────────── board, cooling, tray ───────────────────────── */

/** Flat copper traces on the board: a run of thin strips along a polyline (xz plane). */
function trace(list: Parts, tone: Tone, id: string, pts: readonly (readonly [number, number])[], w: number, y: number): void {
  for (let i = 1; i < pts.length; i++) {
    const [ax, az] = pts[i - 1]!;
    const [cx, cz] = pts[i]!;
    const len = Math.hypot(cx - ax, cz - az);
    list.add(tone, id, bx(w, 0.0005, len + w * 0.5).rotateY(Math.atan2(cx - ax, cz - az)).translate((ax + cx) / 2, y, (az + cz) / 2));
  }
}

function addBoard(solid: Parts, art: Parts, b: number, detailed: boolean): void {
  const id = 'superchip';
  solid.add(T.pcb, id, rb(BOARD.w, 0.0022, BOARD.z1 - BOARD.z0, 0.001, b, PCB_Y - 0.0011, (BOARD.z0 + BOARD.z1) / 2));
  for (const sx of [-1, 1]) for (const z of [BOARD.z0 + 0.01, -0.12, BOARD.z1 - 0.01]) solid.add(T.metal, id, cyl(0.0032, 0.0018, b + sx * 0.0965, PCB_Y + 0.0008, z, 'y', 10));
  // GPUs: the board under the camera gets complete packages, the other one just their carriers.
  for (const dx of [-GPU_DX, GPU_DX]) {
    if (detailed) addPackage(solid, art, b + dx, GPU_Z);
    else solid.add(T.substrate, 'gpu-package', rb(PK.w, PK.sub, PK.d, 0.0009, b + dx, PCB_Y + PK.sub / 2, GPU_Z));
  }
  // CPU with its memory on both sides.
  solid.add(T.substrate, id, rb(0.062, 0.0028, 0.062, 0.001, b, PCB_Y + 0.0014, CPU_Z));
  solid.add(shade(T.cpu, -0.3), id, rb(0.044, 0.0056, 0.044, 0.0008, b, PCB_Y + 0.0028 + 0.0028, CPU_Z));
  art.add(T.white, id, artQuad(CPU_ART, 0.041, 0.041, b, PCB_Y + 0.00845, CPU_Z));
  for (const sx of [-1, 1])
    for (const col of [0.0445, 0.0635])
      for (let r = 0; r < 4; r++) {
        const z = CPU_Z - 0.0285 + r * 0.019;
        solid.add(shade(T.hbm, -0.28), id, bx(0.0145, 0.0034, 0.0155, b + sx * col, PCB_Y + 0.0017, z));
        solid.add(shade(T.hbm, 0.35), id, bx(0.0085, 0.0003, 0.002, b + sx * col, PCB_Y + 0.0035, z - 0.004));
      }
  // NVLink-C2C traces CPU ↔ GPUs, and GPU → rear NVLink connectors.
  for (const s of [-1, 1])
    for (let i = 0; i < 6; i++) {
      const o = i * 0.0032;
      const x0 = b + s * (0.004 + o);
      const x1 = b + s * (GPU_DX - 0.022 + o);
      const zc = -0.093 + i * 0.0014;
      trace(solid, T.power, id, [[x0, CPU_Z - 0.031], [x0, zc + 0.024], [x1, zc - 0.024 + 0.0], [x1, GPU_Z + PK.d / 2]], 0.0012, PCB_Y + 0.0003);
      const xr = b + s * (GPU_DX - 0.02 + i * 0.008);
      trace(solid, T.power, id, [[xr, GPU_Z - PK.d / 2], [xr, BOARD.z0 + 0.012]], 0.0012, PCB_Y + 0.0003);
    }
  // Voltage regulators: ink inductors with gold capacitors along both board edges.
  for (const s of [-1, 1])
    for (let r = 0; r < 7; r++) {
      const z = -0.192 + r * 0.0185;
      solid.add(T.ink, id, rb(0.0125, 0.0075, 0.0125, 0.0012, b + s * 0.0885, PCB_Y + 0.00375, z));
      solid.add(shade(T.ink, 0.22), id, bx(0.0065, 0.0003, 0.0065, b + s * 0.0885, PCB_Y + 0.0077, z));
      solid.add(T.power, id, cyl(0.0032, 0.0062, b + s * 0.0762, PCB_Y + 0.0031, z, 'y', 10));
    }
  // Decoupling capacitors between and behind the GPUs, controllers in front of the CPU.
  for (const dx of [-0.0055, 0.0055]) for (let r = 0; r < 6; r++) solid.add(T.power, id, bx(0.0042, 0.0022, 0.0024, b + dx, PCB_Y + 0.0011, GPU_Z - 0.026 + r * 0.0104));
  for (const dx of [-0.088, 0.088]) solid.add(T.ink, id, rb(0.014, 0.003, 0.014, 0.0008, b + dx, PCB_Y + 0.0015, -0.318), bx(0.0142, 0.003, 0.0142, b + dx, PCB_Y + 0.0015, 0.068));
  for (const s of [-1, 1]) for (let r = 0; r < 5; r++) solid.add(shade(T.silicon, 0), id, bx(0.0042, 0.0018, 0.0022, b + s * 0.0125 + (r - 2) * 0.0008, PCB_Y + 0.0009, CPU_Z + 0.042 + r * 0.0046));
  // Board-edge connectors toward the network cards.
  for (const dx of [-0.066, -0.022, 0.022, 0.066]) solid.add(shade(T.ink, 0.12), id, rb(0.034, 0.008, 0.012, 0.0012, b + dx, PCB_Y + 0.004, BOARD.z1 - 0.012));
}

/** A cold plate: coloured carrier (violet = GPU, cyan = CPU), silver block, badge, screws, fittings. */
export function addPlate(list: Parts, tone: Tone, w: number, d: number, x: number, y: number, z: number, fit: number): void {
  const id = 'liquid-cooling';
  list.add(tone, id, rb(w, 0.0032, d, 0.0012, x, y + 0.0016, z));
  list.add(T.metal, id, rb(w - 0.012, PLATE_H - 0.003, d - 0.012, 0.0018, x, y + 0.003 + (PLATE_H - 0.003) / 2, z));
  list.add(tone, id, rb(w * 0.5, 0.0012, d * 0.2, 0.0005, x, y + PLATE_H + 0.0004, z + d * 0.19));
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) list.add(T.ink, id, cyl(0.0027, 0.0034, x + sx * (w / 2 - 0.0034), y + 0.0046, z + sz * (d / 2 - 0.0034), 'y', 8));
  // Inlet left, outlet right (as seen from the front).
  for (const s of [-1, 1]) list.add(T.metal, id, cyl(0.0062, 0.0035, x + s * fit, y + PLATE_H + 0.0014, z - d * 0.2, 'y', 12));
}
export const GPU_PLATE = { w: 0.086, d: 0.08, fit: 0.021 } as const;
const CPU_PLATE = { w: 0.07, d: 0.07, fit: 0.017 } as const;

/** Coolant loop of one board: rear inlet → GPU → GPU → CPU → rear outlet (corner points). */
function loop(b: number): { pts: Vector3[]; tone: Tone }[] {
  const zi = GPU_Z - GPU_PLATE.d * 0.2;
  const zc = CPU_Z - CPU_PLATE.d * 0.2;
  const top = PLATE_Y + PLATE_H + 0.002;
  const back = -TRAY.d / 2 + 0.03;
  const [g0, g1] = [b - GPU_DX, b + GPU_DX];
  const f = GPU_PLATE.fit;
  const hi = HOSE_Y + 0.0066;
  return [
    { tone: T.cold, pts: [v3(b - 0.022, 0.018, back), v3(b - 0.022, 0.018, back + 0.03), v3(b - 0.022, HOSE_Y, back + 0.03), v3(g0 - f, HOSE_Y, back + 0.03), v3(g0 - f, HOSE_Y, zi), v3(g0 - f, top, zi)] },
    { tone: T.warm, pts: [v3(g0 + f, top, zi), v3(g0 + f, HOSE_Y, zi), v3(g1 - f, HOSE_Y, zi), v3(g1 - f, top, zi)] },
    {
      tone: (p) => mix(T.warm(p), T.hot(p), 0.5),
      pts: [v3(g1 + f, top, zi), v3(g1 + f, HOSE_Y, zi), v3(g1 + f, HOSE_Y, -0.13), v3(b + CPU_PLATE.fit, HOSE_Y, -0.09), v3(b + CPU_PLATE.fit, HOSE_Y, zc), v3(b + CPU_PLATE.fit, top, zc)],
    },
    {
      tone: T.hot,
      pts: [v3(b - CPU_PLATE.fit, top, zc), v3(b - CPU_PLATE.fit, hi, zc), v3(b - CPU_PLATE.fit, hi, -0.12), v3(b, hi, -0.16), v3(b, hi, back + 0.05), v3(b + 0.022, hi, back + 0.03), v3(b + 0.022, 0.018, back + 0.03), v3(b + 0.022, 0.018, back)],
    },
  ];
}
/** One continuous path per board through its loop, lifted onto the hose surface (for flow dots). */
export const coolantPath = (b: number): Vector3[] => loop(b).flatMap(({ pts }) => rounded(pts, 0.012, 4)).map((q) => q.setY(q.y + HOSE_R * 0.95));

export interface Tray {
  group: Group;
  /** Hoses and plates of board 0 that move away on the package / board steps. */
  hoses: Mesh;
  plates: Mesh;
  /** The cold plate of the hero GPU, origin at its rear bottom edge (it opens like a lid). */
  lid: Mesh;
  paint(p: Palette): void;
}

/** Position of the hero GPU (tray-local): inner GPU of the left board. */
export const HERO_GPU = { x: BOARD_X[0] + GPU_DX, z: GPU_Z } as const;

export function buildTray(ctx: Ctx, hl: Highlighter, front: MeshStandardMaterial): Tray {
  const group = new Group();
  const solid = new Parts();
  const art = new Parts();
  const metal = new Parts();
  const { w, d } = TRAY;
  const id = 'compute-tray';

  // Chassis: floor pan with folded side walls and a rear wall.
  solid.add(T.steel, id, bx(w, 0.003, d, 0, 0.0015, 0));
  for (const s of [-1, 1]) solid.add(shade(T.steel, 0.2), id, bx(0.004, 0.036, d, s * (w / 2 - 0.002), 0.019, 0), bx(0.012, 0.003, d, s * (w / 2 - 0.006), 0.0365, 0));
  solid.add(shade(T.steel, 0.2), id, bx(w - 0.008, 0.03, 0.004, 0, 0.018, -d / 2 + 0.002), bx(w - 0.008, 0.02, 0.003, 0, 0.012, 0.118));
  const bezel = new Painted(ctx, new Parts().add(T.white, id, frontBox('compute', TRAY_W, U - 0.0045, BEZEL).translate(0, (U - 0.0045) / 2, d / 2)), { share: front });
  group.add(bezel.mesh);

  BOARD_X.forEach((b, i) => addBoard(solid, art, b, i === 0));

  // Fan row: ink housings with a light ring and hub.
  for (let i = 0; i < 8; i++) {
    const x = -0.189 + i * 0.054;
    solid.add(T.ink, id, rb(0.05, 0.034, 0.03, 0.003, x, 0.0205, 0.148));
    solid.add(shade(T.ink, 0.3), id, cyl(0.0148, 0.001, x, 0.0205, 0.1635, 'z', 16));
    solid.add(T.ink, id, cyl(0.0052, 0.0018, x, 0.0205, 0.164, 'z', 10));
    solid.add(shade(T.ink, 0.16), id, bx(0.034, 0.0006, 0.016, x, 0.0378, 0.148));
  }
  // Network cards (four) and two storage / DPU bays, each with a finned heatsink and front cages.
  [-0.184, -0.1105, -0.037, 0.037, 0.1105, 0.184].forEach((x, i) => {
    const nic = i > 0 && i < 5;
    solid.add(nic ? T.pcb : T.ink, id, rb(0.066, 0.003, 0.215, 0.001, x, 0.0085, 0.3));
    if (nic) {
      metal.add(T.metal, id, bx(0.052, 0.004, 0.072, x, 0.012, 0.268));
      for (let f = 0; f < 9; f++) metal.add(T.metal, id, bx(0.0028, 0.014, 0.072, x - 0.0232 + f * 0.0058, 0.021, 0.268));
      metal.add(shade(T.metal, -0.12), id, rb(0.05, 0.02, 0.066, 0.002, x, 0.02, 0.378));
      solid.add(T.nvlink, id, bx(0.03, 0.0008, 0.03, x, 0.0304, 0.378));
      for (const s of [-1, 1]) solid.add(T.power, id, bx(0.005, 0.004, 0.005, x + s * 0.027, 0.012, 0.322));
    } else {
      for (let k = 0; k < 4; k++) {
        solid.add(shade(T.compute, k % 2 ? 0.45 : 0.28), id, rb(0.0125, 0.024, 0.13, 0.0015, x - 0.0235 + k * 0.0157, 0.022, 0.33));
        solid.add(T.ink, id, bx(0.006, 0.0006, 0.06, x - 0.0235 + k * 0.0157, 0.0342, 0.33));
      }
    }
  });
  // Rear blind-mate connectors: NVLink blocks, the busbar clip, coolant couplings.
  const zr = -d / 2 + 0.012;
  for (const x of [-0.182, -0.045, 0.045, 0.182]) {
    solid.add(T.nvlink, 'cable-spine', rb(0.05, 0.027, 0.034, 0.002, x, 0.0185, zr));
    for (let r = 0; r < 3; r++) solid.add(shade(T.nvlink, 0.55), 'cable-spine', bx(0.04, 0.0006, 0.004, x, 0.0323, zr - 0.009 + r * 0.009));
  }
  solid.add(T.power, 'power', rb(0.024, 0.024, 0.036, 0.002, 0, 0.017, zr));
  for (const b of BOARD_X)
    for (const s of [-1, 1]) {
      metal.add(T.metal, 'liquid-cooling', cyl(0.0095, 0.012, b + s * 0.022, 0.018, zr + 0.012, 'z', 14));
      solid.add(s < 0 ? T.cold : T.hot, 'liquid-cooling', cyl(0.0078, 0.03, b + s * 0.022, 0.018, zr - 0.006, 'z', 14));
    }

  const texture = chipArt(ctx);
  const artMat = ctx.track(new MeshStandardMaterial({ map: texture.tex, vertexColors: true, roughness: 0.42, metalness: 0.05 }));
  for (const m of [hl.add(new Painted(ctx, solid)), hl.add(new Painted(ctx, metal, { roughness: 0.3, metalness: 0.4 })), hl.add(new Painted(ctx, art, { share: artMat })), hl.add(bezel)]) group.add(m.mesh);

  // Cooling: board 0 in separate meshes (its parts move away), board 1 merged.
  const cool = { roughness: 0.3, metalness: 0.25 };
  const [b0, b1] = BOARD_X;
  const G = GPU_PLATE;
  const C = CPU_PLATE;
  const hoseGeo = (list: Parts, b: number) => loop(b).forEach(({ pts, tone }) => list.add(tone, 'liquid-cooling', pipe(pts, HOSE_R, 0.012, 8, 4)));
  const cpuY = PLATE_Y - 0.0012;
  const right = new Parts();
  for (const dx of [-GPU_DX, GPU_DX]) addPlate(right, T.gpu, G.w, G.d, b1 + dx, PLATE_Y, GPU_Z, G.fit);
  addPlate(right, T.cpu, C.w, C.d, b1, cpuY, CPU_Z, C.fit);
  hoseGeo(right, b1);
  const left = new Parts();
  addPlate(left, T.gpu, G.w, G.d, b0 - GPU_DX, PLATE_Y, GPU_Z, G.fit);
  addPlate(left, T.cpu, C.w, C.d, b0, cpuY, CPU_Z, C.fit);
  const hoses0 = new Parts();
  hoseGeo(hoses0, b0);
  const lid = new Parts();
  addPlate(lid, T.gpu, G.w, G.d, 0, 0, G.d / 2, G.fit);
  // Underside of the open lid: the copper contact block that sits on the dies.
  lid.add(T.copper, 'liquid-cooling', rb(0.056, 0.0026, 0.052, 0.0008, 0, -0.0011, G.d / 2));
  for (let i = 0; i < 9; i++) lid.add(shade(T.copper, 0.3), 'liquid-cooling', bx(0.0016, 0.0006, 0.044, -0.0208 + i * 0.0052, -0.0026, G.d / 2));
  const mk = (list: Parts) => {
    const m = hl.add(new Painted(ctx, list, cool)).mesh;
    group.add(m);
    return m;
  };
  mk(right);
  const lidMesh = mk(lid);
  lidMesh.position.set(HERO_GPU.x, PLATE_Y, GPU_Z - G.d / 2);
  return { group, hoses: mk(hoses0), plates: mk(left), lid: lidMesh, paint: (p) => texture.paint(p) };
}
