/**
 * gpu-scale — the NVL72-style rack model shared by the `chip` (pod of racks) and `rack` (exploded)
 * variants. Units are metres; rack-local origin = floor centre, front faces +z.
 *
 * Slot plan (top → bottom, 1U = 44.5 mm; power-shelf count is illustrative 示意):
 *   0 management switch · 1–3 power shelves · 4–13 compute trays (10) · 14–22 NVLink switch trays (9)
 *   · 23–30 compute trays (8) · 31–33 power shelves · 34–39 blank (6U).
 */
import type { BufferGeometry } from 'three';
import { Parts, T, bx, cyl, frontBox, pipe, rb, shade, v3, type FrontKind, type Tone } from './kit';

export const U = 0.0445;
export const RACK = { w: 0.6, d: 1.2, h: 2.06, top: 1.93 } as const;
export const TRAY_W = 0.46;
export const FRONT_Z = 0.52;
/** Thickness of the front bezel that sits before FRONT_Z. */
export const BEZEL = 0.014;

export type Kind = 'mgmt' | 'power' | 'compute' | 'switch' | 'blank';
export interface Slot {
  /** First slot index (top = 0). */
  slot: number;
  units: number;
  kind: Kind;
  /** Functional group 0–5 (explode groups). */
  group: number;
}

export const SLOTS: readonly Slot[] = (() => {
  const s: Slot[] = [{ slot: 0, units: 1, kind: 'mgmt', group: 0 }];
  for (let i = 1; i <= 3; i++) s.push({ slot: i, units: 1, kind: 'power', group: 0 });
  for (let i = 4; i <= 13; i++) s.push({ slot: i, units: 1, kind: 'compute', group: 1 });
  for (let i = 14; i <= 22; i++) s.push({ slot: i, units: 1, kind: 'switch', group: 2 });
  for (let i = 23; i <= 30; i++) s.push({ slot: i, units: 1, kind: 'compute', group: 3 });
  for (let i = 31; i <= 33; i++) s.push({ slot: i, units: 1, kind: 'power', group: 4 });
  for (let i = 34; i <= 39; i++) s.push({ slot: i, units: 1, kind: 'blank', group: 5 });
  return s;
})();

/** Vertical centre of a slot run (rack-local y). */
export const slotY = (slot: number, units = 1) => RACK.top - (slot + units / 2) * U;

export const DEPTH: Record<Kind, number> = { mgmt: 0.42, power: 0.72, compute: 0.86, switch: 0.8, blank: 0.02 };
export const KIND_TONE: Record<Kind, Tone> = { compute: T.compute, switch: T.nvlink, power: T.power, mgmt: T.steel, blank: T.ink };
export const KIND_HOTSPOT: Record<Kind, string | null> = {
  compute: 'compute-tray',
  switch: 'nvlink-switch',
  power: 'power',
  mgmt: null,
  blank: null,
};

const GAP = 0.0045;

/** Cabinet: posts, roof with a lit edge, plinth on feet, mounting rails. `sides` adds solid side panels. */
export function addFrame(list: Parts, id: string | null, sides: boolean): void {
  const { w, d, h, top } = RACK;
  const p = 0.04;
  const ink: BufferGeometry[] = [];
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) ink.push(rb(p, h - 0.14, p, 0.008, sx * (w / 2 - p / 2), 0.09 + (h - 0.14) / 2, sz * (d / 2 - p / 2)));
  ink.push(rb(w, 0.07, d, 0.014, 0, h - 0.035, 0), rb(w, 0.09, d, 0.012, 0, 0.065, 0));
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) ink.push(cyl(0.022, 0.022, sx * (w / 2 - 0.07), 0.011, sz * (d / 2 - 0.09), 'y', 10));
  if (sides)
    for (const sx of [-1, 1]) {
      ink.push(bx(0.012, h - 0.16, d - 0.05, sx * (w / 2 - 0.012), 0.1 + (h - 0.16) / 2, 0));
      // Two raised door leaves per side, so a row end is not one flat slab.
      for (const sz of [-1, 1]) list.add(shade(T.ink, 0.06), id, rb(0.012, h - 0.34, d / 2 - 0.09, 0.005, sx * (w / 2 - 0.004), h / 2, sz * (d / 4 - 0.012)));
    }
  list.add(T.ink, id, ...ink);
  // Mounting rails, front and rear.
  for (const sx of [-1, 1])
    for (const z of [FRONT_Z - 0.012, -0.46]) list.add(T.steel, id, bx(0.02, top - 0.13, 0.024, sx * (TRAY_W / 2 + 0.018), 0.13 + (top - 0.13) / 2, z));
  // A light strip under the roof: cabinets read as front-facing from afar.
  list.add(T.data, id, bx(0.16, 0.012, 0.006, 0, h - 0.035, d / 2 + 0.002));
}

/** Tray bodies of `slots` (rack-local). `tint` colours the sheet metal by function (X-ray view). */
export function addBodies(list: Parts, slots: readonly Slot[], tint = false): void {
  for (const s of slots) {
    if (s.kind === 'blank') continue;
    const dep = DEPTH[s.kind];
    list.add(tint ? KIND_TONE[s.kind] : T.steel, KIND_HOTSPOT[s.kind], bx(TRAY_W - 0.02, s.units * U - GAP, dep, 0, slotY(s.slot, s.units), FRONT_Z - dep / 2));
  }
}

/** A bright edge along both sides of every tray: keeps the stack countable when the bodies are glass. */
export function addEdges(list: Parts, slots: readonly Slot[]): void {
  for (const s of slots) {
    if (s.kind === 'blank') continue;
    const dep = DEPTH[s.kind];
    for (const sx of [-1, 1]) list.add(shade(KIND_TONE[s.kind], 0.12), KIND_HOTSPOT[s.kind], bx(0.006, 0.0055, dep, sx * (TRAY_W / 2 - 0.013), slotY(s.slot, s.units) - U / 2 + 0.006, FRONT_Z - dep / 2));
    list.add(shade(KIND_TONE[s.kind], 0.12), KIND_HOTSPOT[s.kind], bx(TRAY_W - 0.026, 0.0055, 0.006, 0, slotY(s.slot, s.units) - U / 2 + 0.006, FRONT_Z - dep + 0.003));
  }
}

/** Front bezels of `slots`, textured with the front atlas. */
export function addFronts(list: Parts, slots: readonly Slot[]): void {
  for (const s of slots) list.add(T.white, KIND_HOTSPOT[s.kind], frontBox(s.kind as FrontKind, TRAY_W, s.units * U - GAP, BEZEL).translate(0, slotY(s.slot, s.units), FRONT_Z));
}

/** Rear panels of `slots` (facing −z), textured with the front atlas. */
export function addBacks(list: Parts, slots: readonly Slot[]): void {
  for (const s of slots) {
    if (s.kind !== 'compute' && s.kind !== 'switch' && s.kind !== 'power') continue;
    const g = frontBox(s.kind === 'power' ? 'rear-power' : 'rear', TRAY_W - 0.024, s.units * U - GAP, 0.006);
    list.add(T.white, KIND_HOTSPOT[s.kind], g.rotateY(Math.PI).translate(0, slotY(s.slot, s.units), FRONT_Z - DEPTH[s.kind]));
  }
}

/** Two pull handles per tray, standing proud of the bezel. */
export function addHandles(list: Parts, slots: readonly Slot[]): void {
  for (const s of slots) {
    if (s.kind !== 'compute' && s.kind !== 'switch') continue;
    const y = slotY(s.slot, s.units);
    const z = FRONT_Z + BEZEL;
    for (const sx of [-1, 1]) {
      const x = sx * (TRAY_W / 2 - 0.0117);
      list.add(T.metal, KIND_HOTSPOT[s.kind], bx(0.007, 0.03, 0.005, x, y, z + 0.0155), bx(0.007, 0.005, 0.014, x, y + 0.0125, z + 0.007), bx(0.007, 0.005, 0.014, x, y - 0.0125, z + 0.007));
    }
  }
}

/** Rear spine in rack-local coordinates: busbar, 4 NVLink cable cartridges, 2 coolant manifolds. */
export const REAR = {
  busbar: { x: 0, z: -0.5, w: 0.044, d: 0.016 },
  cartridges: { xs: [-0.165, -0.085, 0.085, 0.165], z: -0.465, w: 0.066, d: 0.06 },
  manifolds: { xs: [-0.24, 0.24], z: -0.53, r: 0.021 },
} as const;

/**
 * The rear spine between the given heights: a gold busbar with clamps, cartridges packed with
 * NVLink cables between indigo end blocks, and the two coolant manifolds with a coupling per tray.
 */
export function addSpine(list: Parts, o: { bus: readonly [number, number]; cart: readonly [number, number]; man: readonly [number, number]; taps: readonly number[]; dz?: number }): void {
  const dz = o.dz ?? 0;
  const run = ([a, b]: readonly [number, number]) => ({ mid: (a + b) / 2, len: Math.abs(b - a) });
  const bb = run(o.bus);
  const B = REAR.busbar;
  list.add(T.power, 'power', rb(B.w, bb.len, B.d, 0.003, B.x, bb.mid, B.z + dz));
  for (let y = Math.min(...o.bus) + 0.08; y < Math.max(...o.bus) - 0.04; y += 0.2) list.add(T.ink, 'power', bx(B.w + 0.016, 0.022, B.d + 0.012, B.x, y, B.z + dz));
  const cc = run(o.cart);
  const C = REAR.cartridges;
  for (const x of C.xs) {
    list.add(T.ink, 'cable-spine', bx(C.w - 0.004, cc.len, 0.016, x, cc.mid, C.z + dz + 0.004));
    // Cable bundles on both faces: parallel round cables, bound every few units.
    for (const sz of [-1, 1]) for (let i = 0; i < 6; i++) list.add(shade(T.nvlink, i % 2 ? 0.45 : 0.18), 'cable-spine', cyl(0.0068, cc.len - 0.06, x - C.w / 2 + 0.0085 + i * 0.0098, cc.mid, C.z + dz + 0.004 + sz * 0.0105, 'y', 6));
    for (const sy of [-1, 1]) list.add(T.nvlink, 'cable-spine', rb(C.w + 0.004, 0.05, 0.052, 0.006, x, cc.mid + (sy * (cc.len - 0.05)) / 2, C.z + dz + 0.004));
    for (let y = Math.min(...o.cart) + 0.13; y < Math.max(...o.cart) - 0.08; y += 0.16) list.add(T.ink, 'cable-spine', bx(C.w + 0.003, 0.014, 0.04, x, y, C.z + dz + 0.004));
  }
  const mm = run(o.man);
  const M = REAR.manifolds;
  M.xs.forEach((x, i) => {
    const tone = i ? T.hot : T.cold;
    list.add(tone, 'liquid-cooling', cyl(M.r, mm.len, x, mm.mid, M.z + dz, 'y', 14));
    for (const sy of [-1, 1]) list.add(T.metal, 'liquid-cooling', cyl(M.r * 1.35, 0.02, x, mm.mid + (sy * (mm.len - 0.02)) / 2, M.z + dz, 'y', 14));
    for (const y of o.taps) {
      const sx = i ? -1 : 1;
      list.add(T.metal, 'liquid-cooling', cyl(0.0105, 0.012, x + sx * 0.026, y, M.z + dz, 'x', 8));
      list.add(tone, 'liquid-cooling', pipe([v3(x + sx * 0.018, y, M.z + dz), v3(x + sx * 0.045, y, M.z + dz), v3(x + sx * 0.045, y, M.z + dz + 0.05)], 0.0062, 0.018, 6, 3));
    }
  });
}

/**
 * A coolant distribution unit (front +z, origin on the floor): pale cabinet, blue doors with louvres,
 * a dark control panel with gauges, and the supply / return stubs on the roof.
 */
export function addCdu(list: Parts, w: number, h: number, d: number): void {
  const id = 'liquid-cooling';
  const z = d / 2;
  list.add(shade(T.steel, 0.45), id, rb(w, h - 0.07, d, 0.02, 0, 0.07 + (h - 0.07) / 2, 0));
  list.add(T.ink, id, rb(w - 0.03, 0.08, d - 0.03, 0.006, 0, 0.04, 0));
  const doorH = h * 0.6;
  for (const s of [-1, 1]) {
    const x = s * (w / 4 - 0.006);
    list.add(T.cold, id, rb(w / 2 - 0.028, doorH, 0.016, 0.006, x, 0.11 + doorH / 2, z + 0.004));
    for (let i = 0; i < 8; i++) list.add(shade(T.cold, -0.4), id, bx(w / 2 - 0.09, 0.011, 0.004, x, 0.17 + i * 0.034, z + 0.0125));
    list.add(T.metal, id, rb(0.012, 0.16, 0.014, 0.004, s * 0.026, 0.11 + doorH * 0.68, z + 0.02));
  }
  // Back panel: a louvred service door.
  list.add(shade(T.steel, 0.1), id, rb(w - 0.07, h * 0.72, 0.012, 0.006, 0, 0.12 + h * 0.36, -z - 0.002));
  for (let i = 0; i < 9; i++) list.add(shade(T.ink, 0.25), id, bx(w - 0.17, 0.013, 0.004, 0, h * 0.5 + i * 0.034, -z - 0.0095));
  list.add(T.cold, id, rb(w - 0.07, 0.045, 0.012, 0.006, 0, h * 0.9, -z - 0.002));
  list.add(T.metal, id, rb(0.014, 0.14, 0.014, 0.004, w / 2 - 0.075, h * 0.34, -z - 0.013));
  const py = 0.11 + doorH + (h - doorH - 0.11) / 2;
  const pw = w - 0.12;
  const ph = (h - doorH - 0.11) * 0.62;
  list.add(T.ink, id, rb(pw, ph, 0.014, 0.006, 0, py, z + 0.004));
  [T.cold, T.data, T.hot].forEach((t, i) => {
    const x = -pw / 2 + 0.06 + i * 0.05;
    const k = [0.62, 0.38, 0.8][i]!;
    list.add(t, id, bx(0.026, ph * 0.66 * k, 0.004, x, py - ph * 0.33 + (ph * 0.66 * k) / 2, z + 0.0125));
  });
  for (let i = 0; i < 3; i++) list.add(shade(T.steel, 0.5), id, bx(pw * (0.3 - i * 0.06), ph * 0.09, 0.004, pw * 0.24 - pw * i * 0.03, py + ph * (0.22 - i * 0.2), z + 0.0125));
}
