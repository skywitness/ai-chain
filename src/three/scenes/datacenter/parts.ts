/**
 * datacenter/parts.ts — the equipment catalogue shared by the three variants. Every builder draws one machine at the
 * origin, standing on y = 0 with its front toward +z; place it with `k.at(position, { ry, s }, () => part(k, zone))`.
 * Colours: navy cabinets with cyan server faces, white machines, blue = cold, orange = hot, navy cable with yellow
 * dashes = electricity (docs/ILLUSTRATIONS.md).
 */
import type { Kit, MatKey, V3 } from './kit';

interface PartOpts {
  hs?: string | undefined;
}

/* ───────────────────────── server racks ───────────────────────── */

export interface RackOpts extends PartOpts {
  w?: number;
  d?: number;
  h?: number;
  rows?: number;
  /** Liquid-cooled: blue and orange manifold pipes on the back. */
  liquid?: boolean;
  /** Free-standing rack: panels on its sides. */
  sides?: boolean;
  /** Rows drawn as power shelves (yellow lamps). */
  shelves?: readonly number[];
}
export function rack(k: Kit, z: string, o: RackOpts = {}): void {
  const { w = 0.56, d = 1, h = 1.9, rows = 8, hs } = o;
  k.block(z, 'navy', [w - 0.025, h, d], [0, 0, 0], { r: 0.025, hs });
  k.box(z, 'navy2', [w * 0.62, 0.012, d * 0.62], [0, h + 0.004, 0]);
  if (o.sides) for (const s of [-1, 1]) for (const [y, q] of [[0.29, 0.4], [0.73, 0.38]] as const) k.box(z, 'navy2', [0.01, h * q, d * 0.8], [(s * (w - 0.02)) / 2, h * y, 0]);
  const f = d / 2;
  const y0 = 0.16;
  const step = (h - 0.26) / rows;
  const fw = w * 0.8;
  for (let i = 0; i < rows; i++) {
    const y = y0 + step * (i + 0.5);
    const shelf = o.shelves?.includes(i);
    k.box(z, shelf ? 'powerL' : i % 3 === 1 ? 'face2' : 'face', [fw, step * 0.74, 0.03], [0, y, f + 0.006]);
    k.box(z, shelf ? 'led' : 'navy', [fw * 0.46, step * 0.16, 0.01], [-fw * 0.16, y, f + 0.024]);
    if (!shelf) k.box(z, i % 4 === 2 ? 'ledOk' : 'led', [fw * 0.12, step * 0.2, 0.01], [fw * 0.34, y, f + 0.024]);
  }
  if (o.liquid) {
    k.box(z, 'panel', [w * 0.84, h * 0.88, 0.02], [0, h * 0.5, -f + 0.004]);
    k.cyl(z, 'cold', 0.032, h * 0.84, [-w * 0.24, h * 0.5, -f - 0.02], { seg: 8 });
    k.cyl(z, 'hot', 0.032, h * 0.84, [w * 0.24, h * 0.5, -f - 0.02], { seg: 8 });
    for (let i = 0; i < 4; i++) k.box(z, 'navy2', [w * 0.62, 0.05, 0.02], [0, h * (0.2 + i * 0.2), -f - 0.004]);
  }
}

/* ───────────────────────── cooling ───────────────────────── */

/** Room air handler: cooling coil above, fans below (`downflow`: the fans blow into the raised floor instead). */
export function crah(k: Kit, z: string, o: PartOpts & { w?: number; h?: number; d?: number; downflow?: boolean } = {}): void {
  const { w = 1.4, h = 1.7, d = 0.6, hs } = o;
  const f = d / 2;
  k.block(z, 'white', [w - 0.03, h, d], [0, 0, 0], { r: 0.04, hs });
  k.block(z, 'navy', [w - 0.03, 0.08, d + 0.01], [0, 0, 0]);
  k.box(z, 'coldD', [w * 0.84, h * 0.32, 0.02], [0, h * 0.76, f + 0.004]);
  for (let i = 0; i < 6; i++) k.box(z, 'cold', [w * 0.8, h * 0.026, 0.035], [0, h * (0.635 + i * 0.05), f + 0.012]);
  if (o.downflow) {
    k.box(z, 'panel', [w * 0.84, h * 0.46, 0.02], [0, h * 0.31, f + 0.004]);
    k.box(z, 'navy', [w * 0.3, h * 0.13, 0.02], [-w * 0.2, h * 0.42, f + 0.016]);
    k.box(z, 'screen', [w * 0.24, h * 0.085, 0.01], [-w * 0.2, h * 0.42, f + 0.028]);
    for (let i = 0; i < 4; i++) k.box(z, 'white', [w * 0.72, 0.03, 0.02], [0, h * (0.14 + i * 0.045), f + 0.014]);
    k.box(z, 'navy', [w * 0.86, 0.03, d * 0.7], [0, h + 0.004, 0]);
    for (let i = 0; i < 5; i++) k.box(z, 'hot', [w * 0.8, 0.03, 0.05], [0, h + 0.025, d * (-0.26 + i * 0.13)]);
  } else
    for (const s of [-1, 1]) {
      const R = Math.min(w * 0.21, h * 0.2);
      k.cyl(z, 'navy', R + 0.045, 0.05, [s * w * 0.24, h * 0.33, f + 0.005], { axis: 'z', seg: 28 });
      k.cyl(z, 'face', R, 0.06, [s * w * 0.24, h * 0.33, f + 0.008], { axis: 'z', seg: 28 });
      k.fan(z, [s * w * 0.24, h * 0.33, f + 0.07], R * 1.85, 'z', s * 1.4);
    }
}

/** Coolant distribution unit: pumps, a plate heat exchanger behind the window, a screen. */
export function cdu(k: Kit, z: string, o: PartOpts & { w?: number; h?: number; d?: number } = {}): void {
  const { w = 1, h = 1.75, d = 0.75, hs } = o;
  const f = d / 2;
  k.block(z, 'white', [w, h, d], [0, 0, 0], { r: 0.04, hs });
  k.block(z, 'navy', [w + 0.01, 0.08, d + 0.01], [0, 0, 0]);
  k.box(z, 'infra', [w + 0.012, h * 0.1, d + 0.012], [0, h * 0.9, 0]);
  // window with the plate heat exchanger (cold and hot plates alternate)
  k.box(z, 'navy', [w * 0.78, h * 0.38, 0.02], [0, h * 0.33, f + 0.004]);
  const n = 8;
  for (let i = 0; i < n; i++) k.box(z, i % 2 ? 'hot' : 'cold', [w * 0.055, h * 0.31, 0.03], [w * (-0.29 + (i * 0.58) / (n - 1)), h * 0.33, f + 0.012]);
  k.box(z, 'navy', [w * 0.42, h * 0.16, 0.02], [-w * 0.17, h * 0.69, f + 0.004]);
  k.box(z, 'screen', [w * 0.34, h * 0.105, 0.01], [-w * 0.17, h * 0.69, f + 0.018]);
  k.box(z, 'ledOk', [w * 0.08, w * 0.08, 0.01], [w * 0.24, h * 0.69, f + 0.006]);
}

/** Cooling tower with a unit footprint: basin, louvred body, fan stack and steam. */
export function coolingTower(k: Kit, z: string, o: PartOpts & { steam?: boolean } = {}): void {
  const { hs } = o;
  k.block(z, 'coldD', [1.06, 0.14, 1.06], [0, 0, 0], { r: 0.02, hs });
  k.box(z, 'cold', [0.98, 0.02, 0.98], [0, 0.14, 0]);
  for (const x of [-1, 1]) for (const d of [-1, 1]) k.block(z, 'navy', [0.07, 0.86, 0.07], [x * 0.465, 0.12, d * 0.465], { hs });
  k.block(z, 'white', [0.9, 0.7, 0.9], [0, 0.24, 0], { hs });
  for (let i = 0; i < 6; i++) {
    const y = 0.3 + i * 0.105;
    for (const s of [-1, 1]) {
      k.box(z, 'infraD', [0.8, 0.035, 0.03], [0, y, s * 0.455]);
      k.box(z, 'infraD', [0.03, 0.035, 0.8], [s * 0.455, y, 0]);
    }
  }
  k.box(z, 'navy', [1.02, 0.07, 1.02], [0, 0.97, 0], { r: 0.015, hs });
  k.lathe(z, 'white', [[0.43, 0], [0.4, 0.12], [0.43, 0.26], [0.375, 0.26], [0.35, 0.12], [0.375, 0]], [0, 1.0, 0], { seg: 28, hs });
  k.cyl(z, 'navy', 0.355, 0.02, [0, 1.02, 0], { seg: 28 });
  k.fan(z, [0, 1.14, 0], 0.68, 'y', 1.3);
  if (o.steam !== false) k.steam(z, [0, 1.2, 0], 1);
}

/** Water-cooled chiller, long side along x: cold evaporator barrel in front, hot condenser barrel behind. */
export function chiller(k: Kit, z: string, len = 2.7, o: PartOpts = {}): void {
  const { hs } = o;
  k.block(z, 'navy', [len, 0.12, 1.2], [0, 0, 0], { r: 0.02, hs });
  const barrel = (y: number, d: number, m: MatKey, cap: MatKey) => {
    k.cyl(z, m, 0.28, len * 0.84, [0, y, d], { axis: 'x', seg: 26, hs });
    for (const s of [-1, 1]) {
      k.cyl(z, 'white', 0.325, 0.07, [s * len * 0.42, y, d], { axis: 'x', seg: 26 });
      k.at([s * (len * 0.42 + 0.035), y, d], { ry: s > 0 ? 0 : Math.PI }, () => k.lathe(z, cap, [[0.3, 0], [0.27, 0.07], [0.17, 0.125], [0.001, 0.145]], [0, 0, 0], { axis: 'x', seg: 22 }));
      k.block(z, 'navy2', [0.12, y - 0.2, 0.42], [s * len * 0.28, 0.1, d]);
    }
  };
  barrel(0.46, 0.31, 'cold', 'coldD');
  barrel(0.46, -0.31, 'hot', 'hotD');
  // compressor and its suction / discharge bends
  k.cyl(z, 'white', 0.2, 0.95, [-0.1, 0.98, 0], { axis: 'x', seg: 22, hs });
  k.cyl(z, 'navy', 0.225, 0.16, [-0.1, 0.98, 0], { axis: 'x', seg: 22 });
  k.cyl(z, 'steel', 0.09, 0.4, [-0.42, 0.78, 0.17], { seg: 12 });
  k.cyl(z, 'steel', 0.09, 0.4, [0.22, 0.78, -0.17], { seg: 12 });
  k.block(z, 'white', [0.4, 0.62, 0.22], [len * 0.33, 0.74, 0.12], { r: 0.025, hs });
  k.box(z, 'screen', [0.24, 0.16, 0.01], [len * 0.33, 1.2, 0.236]);
}

/** Pump with its motor, along x. */
export function pump(k: Kit, z: string): void {
  k.block(z, 'navy', [0.78, 0.1, 0.34], [0, 0, 0]);
  k.cyl(z, 'infra', 0.15, 0.36, [0.16, 0.28, 0], { axis: 'x', seg: 16 });
  for (let i = 0; i < 4; i++) k.cyl(z, 'infraD', 0.165, 0.025, [0.04 + i * 0.08, 0.28, 0], { axis: 'x', seg: 16 });
  k.cyl(z, 'cold', 0.19, 0.16, [-0.2, 0.28, 0], { axis: 'x', seg: 18 });
  k.cyl(z, 'cold', 0.07, 0.3, [-0.2, 0.5, 0], { seg: 12 });
}

/* ───────────────────────── electrical room ───────────────────────── */

/** Medium-voltage switchgear: `n` cubicles side by side along x. */
export function switchgear(k: Kit, z: string, n: number, o: PartOpts & { w?: number; h?: number } = {}): void {
  const { w = 0.6, h = 1.75, hs } = o;
  for (let i = 0; i < n; i++) {
    const x = (i - (n - 1) / 2) * w;
    k.block(z, 'white', [w - 0.02, h, 0.8], [x, 0, 0], { r: 0.025, hs });
    k.box(z, 'powerL', [w * 0.8, h * 0.4, 0.02], [x, h * 0.32, 0.402]);
    k.box(z, 'navy', [w * 0.8, h * 0.3, 0.02], [x, h * 0.72, 0.402]);
    k.box(z, 'led', [w * 0.5, 0.05, 0.01], [x, h * 0.79, 0.416]);
    k.box(z, 'ledOk', [w * 0.1, 0.045, 0.01], [x - w * 0.2, h * 0.68, 0.416]);
    k.box(z, 'navy', [0.035, h * 0.16, 0.05], [x + w * 0.3, h * 0.34, 0.42]);
  }
  k.block(z, 'navy', [n * w, 0.09, 0.82], [0, 0, 0]);
  k.block(z, 'navy', [n * w, 0.1, 0.5], [0, h, -0.08], { r: 0.015 });
}

/** Dry-type transformer: three copper coils between two core yokes. */
export function dryTransformer(k: Kit, z: string, o: PartOpts = {}): void {
  const { hs } = o;
  k.block(z, 'navy', [1.42, 0.2, 0.5], [0, 0.02, 0], { r: 0.02, hs });
  k.block(z, 'navy', [1.42, 0.2, 0.42], [0, 1.18, 0], { r: 0.02, hs });
  for (const x of [-0.47, 0, 0.47]) {
    k.cyl(z, 'copper', 0.2, 0.94, [x, 0.7, 0], { seg: 22, hs });
    for (let i = 0; i < 6; i++) k.cyl(z, 'powerD', 0.212, 0.03, [x, 0.33 + i * 0.148, 0], { seg: 22 });
    k.cyl(z, 'glow', 0.035, 0.16, [x, 1.44, 0], { seg: 8 });
  }
  k.block(z, 'navy2', [1.5, 0.04, 0.7], [0, 0, 0]);
}

/** UPS power cabinet. */
export function upsCabinet(k: Kit, z: string, o: PartOpts & { w?: number; h?: number } = {}): void {
  const { w = 0.7, h = 1.6, hs } = o;
  k.block(z, 'white', [w - 0.02, h, 0.72], [0, 0, 0], { r: 0.03, hs });
  k.block(z, 'navy', [w, 0.08, 0.74], [0, 0, 0]);
  k.box(z, 'navy', [w * 0.6, h * 0.17, 0.02], [0, h * 0.78, 0.362]);
  k.box(z, 'screen', [w * 0.5, h * 0.11, 0.01], [0, h * 0.78, 0.376]);
  for (let i = 0; i < 5; i++) k.box(z, 'panel', [w * 0.72, h * 0.03, 0.02], [0, h * (0.2 + i * 0.08), 0.364]);
}

/** Battery cabinet: green cells behind an open door. */
export function battery(k: Kit, z: string, o: PartOpts & { w?: number; h?: number; rows?: number } = {}): void {
  const { w = 0.6, h = 1.35, rows = 5, hs } = o;
  k.block(z, 'navy', [w - 0.02, h, 0.66], [0, 0, 0], { r: 0.025, hs });
  const step = (h - 0.2) / rows;
  for (let i = 0; i < rows; i++) {
    const y = 0.1 + step * (i + 0.5);
    for (const s of [-1, 1]) k.box(z, 'battery', [w * 0.36, step * 0.68, 0.03], [s * w * 0.2, y, 0.334]);
    k.box(z, 'ledOk', [0.03, step * 0.3, 0.01], [0, y, 0.336]);
  }
}

/** Backup generator in a sound-proof container, long side along x. */
export function generator(k: Kit, z: string, o: PartOpts = {}): void {
  const { hs } = o;
  k.block(z, 'navy', [2.2, 0.14, 1.0], [0, 0, 0], { hs });
  k.block(z, 'powerL', [2.1, 0.96, 0.92], [0, 0.14, 0], { r: 0.035, hs });
  k.box(z, 'power', [2.115, 0.1, 0.935], [0, 0.98, 0]);
  for (const s of [-1, 1]) {
    for (let i = 0; i < 5; i++) k.box(z, 'powerD', [0.5, 0.05, 0.02], [-0.66, 0.34 + i * 0.12, s * 0.463]);
    for (const x of [0.12, 0.62]) k.box(z, 'power', [0.42, 0.62, 0.02], [x, 0.54, s * 0.463]);
  }
  k.cyl(z, 'steel', 0.075, 0.46, [0.72, 1.3, 0], { seg: 12 });
  k.cyl(z, 'navy', 0.09, 0.06, [0.72, 1.54, 0], { seg: 12 });
  k.box(z, 'navy', [0.62, 0.05, 0.6], [-0.56, 1.12, 0]);
}

/* ───────────────────────── outdoor grid connection ───────────────────────── */

/** Ribbed bushing standing on y = 0, `h` tall. */
export function bushing(k: Kit, z: string, p: V3, h = 0.5, hs?: string): void {
  k.at(p, {}, () => {
    k.cyl(z, 'copper', 0.035, h, [0, h / 2, 0], { seg: 8, hs });
    const n = Math.round(h / 0.085);
    for (let i = 0; i < n; i++) k.cyl(z, 'copper', 0.05, 0.03, [0, 0.05 + i * ((h - 0.08) / n), 0], { seg: 12, r2: 0.085 });
    k.cyl(z, 'glow', 0.04, 0.07, [0, h + 0.02, 0], { seg: 10 });
  });
}

/** Solid-state transformer: power modules in a cabinet with heat sinks on top. */
export function sst(k: Kit, z: string, o: PartOpts = {}): void {
  const { hs } = o;
  k.block(z, 'white', [1.7, 1.55, 1.0], [0, 0, 0], { r: 0.04, hs });
  k.block(z, 'navy', [1.71, 0.09, 1.01], [0, 0, 0]);
  k.box(z, 'navy', [1.18, 1.2, 0.02], [-0.18, 0.84, 0.504]);
  for (let i = 0; i < 3; i++)
    for (let j = 0; j < 4; j++) {
      k.box(z, 'power', [0.32, 0.22, 0.04], [-0.18 + (i - 1) * 0.37, 0.4 + j * 0.29, 0.52], { r: 0.012 });
      k.box(z, 'led', [0.16, 0.035, 0.01], [-0.18 + (i - 1) * 0.37, 0.46 + j * 0.29, 0.545]);
      k.box(z, 'navy', [0.2, 0.05, 0.01], [-0.18 + (i - 1) * 0.37, 0.36 + j * 0.29, 0.543]);
    }
  k.box(z, 'navy', [0.26, 0.24, 0.02], [0.62, 1.2, 0.504]);
  k.box(z, 'screen', [0.2, 0.16, 0.01], [0.62, 1.2, 0.518]);
  for (let i = 0; i < 9; i++) k.block(z, 'steel', [0.045, 0.2, 0.8], [-0.62 + i * 0.13, 1.55, 0], { hs });
}

/** Oil-filled power transformer with radiators, conservator and three bushings (terminals at x = 0.35, y = 1.62). */
export function oilTransformer(k: Kit, z: string, o: PartOpts = {}): void {
  const { hs } = o;
  k.block(z, 'pave', [2.1, 0.06, 1.7], [0, 0, 0]);
  k.block(z, 'steel', [1.3, 0.95, 0.76], [0, 0.1, 0], { r: 0.04, hs });
  k.block(z, 'navy', [1.4, 0.07, 0.86], [0, 1.03, 0], { hs });
  k.block(z, 'navy', [1.36, 0.08, 0.7], [0, 0.05, 0]);
  for (const s of [-1, 1]) for (let i = 0; i < 9; i++) k.box(z, 'white', [0.055, 0.7, 0.24], [-0.52 + i * 0.13, 0.56, s * 0.52], { hs });
  k.cyl(z, 'white', 0.14, 0.9, [-0.34, 1.42, 0], { axis: 'z', seg: 20, hs });
  for (const s of [-1, 1]) k.block(z, 'navy', [0.07, 0.22, 0.07], [-0.34, 1.08, s * 0.28]);
  for (const s of [-1, 0, 1]) bushing(k, z, [0.35, 1.1, s * 0.27], 0.5, hs);
}

/** Lattice transmission tower, `h` tall; returns the points where the conductors hang. */
export function pylon(k: Kit, z: string, h: number, o: PartOpts = {}): V3[] {
  const wb = h * 0.13, wt = h * 0.032;
  const ys = [0, 0.26, 0.47, 0.64, 0.79, 0.9, 1].map((f) => f * h);
  const hw = (y: number) => wb + ((wt - wb) * y) / h;
  const C = [[-1, -1], [1, -1], [1, 1], [-1, 1]] as const;
  const at = (c: (typeof C)[number], y: number): V3 => [c[0] * hw(y), y, c[1] * hw(y)];
  for (const c of C) {
    k.rod(z, 'navy2', at(c, 0), at(c, h), 0.034, 5);
    k.block(z, 'pave', [0.2, 0.06, 0.2], [c[0] * wb, 0, c[1] * wb]);
  }
  for (let i = 0; i < ys.length; i++)
    for (let j = 0; j < 4; j++) {
      const a = C[j]!, b = C[(j + 1) % 4]!;
      if (i > 0) k.rod(z, 'navy2', at(a, ys[i]!), at(b, ys[i]!), 0.02);
      if (i < ys.length - 1) {
        k.rod(z, 'navy2', at(a, ys[i]!), at(b, ys[i + 1]!), 0.015);
        k.rod(z, 'navy2', at(b, ys[i]!), at(a, ys[i + 1]!), 0.015);
      }
    }
  const tips: V3[] = [];
  for (const [f, w] of [[0.9, 0.5], [0.72, 0.62]] as const) {
    const y = f * h, L = (w * h) / 2;
    k.box(z, 'navy2', [0.07, 0.07, L * 2], [0, y, 0], { hs: o.hs });
    for (const s of [-1, 1]) {
      k.rod(z, 'navy2', [0, y + h * 0.07, 0], [0, y, s * L], 0.015);
      k.cyl(z, 'copper', 0.035, 0.2, [0, y - 0.13, s * L * 0.94], { seg: 8 });
      tips.push([0, y - 0.24, s * L * 0.94]);
    }
  }
  return tips;
}

/* ───────────────────────── scale and life ───────────────────────── */

/** A person, 1.45 units tall next to a 1.9 unit rack. */
export function person(k: Kit, z: string, p: V3, ry = 0, top: MatKey = 'infra', helmet = false): void {
  k.at(p, { ry }, () => {
    for (const s of [-1, 1]) k.block(z, 'navy', [0.11, 0.58, 0.13], [s * 0.075, 0, 0], { r: 0.03 });
    k.block(z, top, [0.32, 0.5, 0.2], [0, 0.54, 0], { r: 0.075 });
    for (const s of [-1, 1]) k.box(z, top, [0.09, 0.42, 0.12], [s * 0.2, 0.8, 0.02], { r: 0.04 });
    k.ball(z, 'skin', 0.13, [0, 1.2, 0.01], 2);
    k.ball(z, helmet ? 'glow' : 'navy', 0.135, [0, 1.235, -0.018], 2);
  });
}

/** A small tree. */
export function tree(k: Kit, z: string, p: V3, s = 1): void {
  k.at(p, { s, ry: p[0] * 3 + p[2] }, () => {
    k.cyl(z, 'trunk', 0.06, 0.5, [0, 0.25, 0], { seg: 8 });
    k.ball(z, 'leaf', 0.42, [0, 0.82, 0], 2);
    k.ball(z, 'leafD', 0.3, [0.24, 0.6, 0.14], 2);
    k.ball(z, 'leaf', 0.28, [-0.22, 0.64, -0.1], 2);
  });
}
