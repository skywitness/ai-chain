/**
 * cowos — procedural surface textures (patterns only, no text): GPU floorplan, DRAM and base die, the
 * interposer's wiring (CoWoS-S and CoWoS-L), the LSI bridge and the substrate's traces. Same hues and
 * block language as the hbm scene, so both scenes show the same parts the same way.
 *
 * Every painter fills the border first: side faces sample that texel (see `topUV`).
 */
import { SRGBColorSpace, CanvasTexture, Color } from 'three';
import type { Palette, SceneContext } from '../../core/types';
import { partColors } from './common';

type Paint = (g: CanvasRenderingContext2D, w: number, h: number, p: Palette) => void;

export interface Skin {
  tex: CanvasTexture;
  paint(p: Palette): void;
}

export function skin(ctx: SceneContext, w: number, h: number, draw: Paint): Skin {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const tex = ctx.track(new CanvasTexture(c));
  tex.colorSpace = SRGBColorSpace;
  tex.anisotropy = 8;
  return {
    tex,
    paint(p) {
      const g = c.getContext('2d');
      if (!g) return;
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.clearRect(0, 0, w, h);
      draw(g, w, h, p);
      tex.needsUpdate = true;
    },
  };
}

const css = (c: Color) => c.getStyle();
const WHITE = new Color(1, 1, 1);
const mix = (a: Color, b: Color, k: number) => a.clone().lerp(b, k);

/**
 * GPU die, top view: compute tiles above and below a cache band, HBM PHY strips on the two long edges
 * (one per stack) and the die-to-die strip on the right edge.
 */
export const paintGpu: Paint = (g, w, h, p) => {
  const c = partColors(p);
  const base = mix(c.silicon, c.logic, 0.42);
  const tile = mix(c.silicon, c.logic, 0.94);
  const core = mix(c.logic, WHITE, 0.42);
  const fill = (col: Color, x: number, y: number, bw: number, bh: number) => {
    g.fillStyle = css(col);
    g.fillRect(x, y, bw, bh);
  };
  fill(base, 0, 0, w, h);
  const m = 26;
  const ph = 34;
  for (const y of [m, h - m - ph])
    for (let s = 0; s < 2; s++) {
      const sw = (w - 2 * m - 60) / 2;
      fill(p.seg['energy-power'], m + s * (sw + 24), y, sw, ph);
    }
  const dw = 26;
  fill(p.seg['datacenter-infra'], w - m - dw, m + ph + 22, dw, h - 2 * (m + ph + 22));
  const x0 = m;
  const x1 = w - m - dw - 20;
  const y0 = m + ph + 18;
  const y1 = h - y0;
  const band = 62;
  const mid = h / 2;
  fill(p.seg['servers-systems'], x0, mid - band / 2, x1 - x0, band);
  const cols = 8;
  const rows = 3;
  const gap = 12;
  const tw = (x1 - x0 - gap * (cols - 1)) / cols;
  for (const [a, b] of [
    [y0, mid - band / 2 - 14],
    [mid + band / 2 + 14, y1],
  ] as const) {
    const th = (b - a - gap * (rows - 1)) / rows;
    for (let r = 0; r < rows; r++)
      for (let k = 0; k < cols; k++) {
        const x = x0 + k * (tw + gap);
        const y = a + r * (th + gap);
        fill(tile, x, y, tw, th);
        fill(core, x + tw * 0.14, y + th * 0.18, tw * 0.31, th * 0.64);
        fill(core, x + tw * 0.55, y + th * 0.18, tw * 0.31, th * 0.64);
      }
  }
};

/** DRAM die, top view: bank blocks on both sides of the central TSV stripe. Bright edges mark each layer. */
export const paintDram: Paint = (g, w, h, p) => {
  const c = partColors(p);
  const fill = (col: Color, x: number, y: number, bw: number, bh: number) => {
    g.fillStyle = css(col);
    g.fillRect(x, y, bw, bh);
  };
  fill(c.hbm, 0, 0, w, h);
  const m = 14;
  fill(mix(c.silicon, c.hbm, 0.62), m, m, w - 2 * m, h - 2 * m);
  const s0 = h * 0.44;
  const s1 = h * 0.56;
  fill(c.silicon, m, s0, w - 2 * m, s1 - s0);
  g.fillStyle = css(p.seg['energy-power']);
  for (let k = 0; k < 22; k++)
    for (const v of [0.477, 0.523]) {
      g.beginPath();
      g.arc(m + 18 + (k * (w - 2 * m - 36)) / 21, v * h, 5, 0, Math.PI * 2);
      g.fill();
    }
  const cols = 4;
  const gap = 12;
  const bank = mix(c.hbm, WHITE, 0.16);
  const line = mix(c.hbm, WHITE, 0.45);
  for (const [a, b] of [
    [m + 12, s0 - 12],
    [s1 + 12, h - m - 12],
  ] as const) {
    const bh = (b - a - gap) / 2;
    const bw = (w - 2 * m - 24 - gap * (cols - 1)) / cols;
    for (let r = 0; r < 2; r++)
      for (let k = 0; k < cols; k++) {
        const x = m + 12 + k * (bw + gap);
        const y = a + r * (bh + gap);
        fill(bank, x, y, bw, bh);
        fill(line, x + bw / 2 - 1.5, y + 6, 3, bh - 12);
        fill(line, x + 6, y + bh / 2 - 1.5, bw - 12, 3);
      }
  }
};

/** HBM base (logic) die, top view: PHY strip toward the GPU (canvas top), TSV stripe, logic blocks. */
export const paintBase: Paint = (g, w, h, p) => {
  const c = partColors(p);
  const fill = (col: Color, x: number, y: number, bw: number, bh: number) => {
    g.fillStyle = css(col);
    g.fillRect(x, y, bw, bh);
  };
  fill(mix(c.silicon, c.logic, 0.18), 0, 0, w, h);
  fill(p.seg['energy-power'], 20, 16, w - 40, h * 0.13);
  const blue = p.seg['servers-systems'];
  for (const [x, y, bw, bh] of [
    [0.05, 0.24, 0.42, 0.16],
    [0.52, 0.24, 0.43, 0.16],
    [0.05, 0.62, 0.26, 0.3],
    [0.36, 0.62, 0.3, 0.3],
    [0.71, 0.62, 0.24, 0.3],
  ] as const)
    fill(blue, x * w, y * h, bw * w, bh * h);
  g.fillStyle = css(p.seg['energy-power']);
  for (let k = 0; k < 22; k++)
    for (const v of [0.477, 0.523]) {
      g.beginPath();
      g.arc(32 + (k * (w - 64)) / 21, v * h, 5, 0, Math.PI * 2);
      g.fill();
    }
};

export interface Wiring {
  w: number;
  d: number;
  /** Footprints [cx, cz, w, d] of the parts that sit on the interposer. */
  feet: readonly (readonly [number, number, number, number])[];
  /** Wire bundles: centre, size, and the axis the wires run along. */
  bundles: readonly { x: number; z: number; w: number; d: number; axis: 'x' | 'z' }[];
}

/** Interposer top face. `L` = organic RDL: warm base and a few wide lines; the bridges are separate parts. */
export const paintInterposer =
  (o: Wiring, mode: 'S' | 'L'): Paint =>
  (g, w, h, p) => {
    const c = partColors(p);
    const k = w / o.w;
    const X = (x: number) => (x + o.w / 2) * k;
    const Z = (z: number) => (z + o.d / 2) * k;
    const base = mode === 'S' ? c.silicon : c.organic;
    g.fillStyle = css(base);
    g.fillRect(0, 0, w, h);
    // Footprints: a slightly lighter field with a crisp outline.
    const line = mode === 'S' ? mix(c.silicon, p.seg['networking-optics'], 0.75) : mix(c.organic, c.copper, 0.75);
    const field = mode === 'S' ? mix(c.silicon, p.seg['networking-optics'], 0.16) : mix(c.organic, WHITE, 0.3);
    for (const [x, z, fw, fd] of o.feet) {
      g.fillStyle = css(field);
      g.fillRect(X(x - fw / 2), Z(z - fd / 2), fw * k, fd * k);
      g.strokeStyle = css(line);
      g.lineWidth = 4;
      g.strokeRect(X(x - fw / 2), Z(z - fd / 2), fw * k, fd * k);
    }
    const wire = (n: number, lw: number, col: Color, b: Wiring['bundles'][number]) => {
      g.strokeStyle = css(col);
      g.lineWidth = lw;
      g.beginPath();
      for (let i = 0; i < n; i++) {
        const t = n === 1 ? 0.5 : i / (n - 1);
        if (b.axis === 'z') {
          const x = X(b.x - b.w / 2 + t * b.w);
          g.moveTo(x, Z(b.z - b.d / 2));
          g.lineTo(x, Z(b.z + b.d / 2));
        } else {
          const z = Z(b.z - b.d / 2 + t * b.d);
          g.moveTo(X(b.x - b.w / 2), z);
          g.lineTo(X(b.x + b.w / 2), z);
        }
      }
      g.stroke();
    };
    for (const b of o.bundles) {
      const span = b.axis === 'z' ? b.w : b.d;
      if (mode === 'S') wire(Math.round(span / 0.057), 0.02 * k, c.wire, b);
      else wire(Math.max(3, Math.round(span / 0.16)), 0.05 * k, mix(c.copper, p.theme === 'dark' ? p.bg : p.fg, 0.12), b);
    }
  };

/** LSI bridge: dark silicon with the densest wires, running along the canvas height. */
export const paintBridge: Paint = (g, w, h, p) => {
  const c = partColors(p);
  g.fillStyle = css(c.silicon);
  g.fillRect(0, 0, w, h);
  g.strokeStyle = css(mix(p.seg['datacenter-infra'], WHITE, 0.2));
  g.lineWidth = 3;
  g.beginPath();
  for (let i = 0; i < 26; i++) {
    const x = 16 + (i * (w - 32)) / 25;
    g.moveTo(x, 14);
    g.lineTo(x, h - 14);
  }
  g.stroke();
};

/** Substrate top: solder mask with fan-out traces from the interposer to the rim. */
export const paintBoard =
  (o: { w: number; d: number; iw: number; id: number }): Paint =>
  (g, w, h, p) => {
    const c = partColors(p);
    const k = w / o.w;
    g.fillStyle = css(c.board);
    g.fillRect(0, 0, w, h);
    g.strokeStyle = css(mix(c.board, p.seg['cloud-neocloud'], 0.42));
    g.lineWidth = 0.024 * k;
    g.lineJoin = 'round';
    g.beginPath();
    const cx = w / 2;
    const cy = h / 2;
    const ix = (o.iw / 2) * k;
    const iy = (o.id / 2) * k;
    const ox = w / 2 - 0.36 * k;
    const oy = h / 2 - 0.36 * k;
    // Horizontal rims: groups of traces that step sideways once on their way out.
    for (const s of [-1, 1]) {
      for (let i = -24; i <= 24; i++) {
        if (i % 7 === 0) continue;
        const x = (i / 24) * (ix - 0.2 * k);
        const jog = Math.sign(i) * (0.06 + 0.14 * Math.abs(i / 24)) * k;
        g.moveTo(cx + x, cy + s * (iy - 0.2 * k));
        g.lineTo(cx + x, cy + s * (iy + 0.16 * k));
        g.lineTo(cx + x + jog, cy + s * (iy + 0.16 * k + Math.abs(jog)));
        g.lineTo(cx + x + jog, cy + s * oy);
      }
      for (let i = -17; i <= 17; i++) {
        if (i % 6 === 0) continue;
        const y = (i / 17) * (iy - 0.2 * k);
        const jog = Math.sign(i) * (0.06 + 0.14 * Math.abs(i / 17)) * k;
        g.moveTo(cx + s * (ix - 0.2 * k), cy + y);
        g.lineTo(cx + s * (ix + 0.16 * k), cy + y);
        g.lineTo(cx + s * (ix + 0.16 * k + Math.abs(jog)), cy + y + jog);
        g.lineTo(cx + s * ox, cy + y + jog);
      }
    }
    g.stroke();
  };

/**
 * Front face of a stacked die in section: bulk silicon, the transistor line, and copper levels that branch
 * from one wide bar per joint down to fine lines, linked by vias. `count` = joints across the width `span`.
 */
export const paintSection =
  (bulk: (p: Palette) => Color, accent: (p: Palette) => Color, o: { count: number; span: number; width: number; flip: boolean }): Paint =>
  (g, w, h, p) => {
    const c = partColors(p);
    if (o.flip) {
      g.translate(0, h);
      g.scale(1, -1);
    }
    g.fillStyle = css(bulk(p));
    g.fillRect(0, 0, w, h);
    const metal = h * 0.46;
    g.fillStyle = css(mix(bulk(p), p.theme === 'dark' ? p.bg : p.fg, 0.45));
    g.fillRect(0, 0, w, metal);
    const pitch = ((o.span / o.count) * w) / o.width;
    const x0 = w / 2 - (pitch * o.count) / 2;
    // [bars per joint, bar length as a share of its cell, top, thickness, via width]
    const levels = [
      [1, 0.62, 0.0, 0.085, 0.09],
      [2, 0.66, 0.15, 0.06, 0.05],
      [4, 0.66, 0.275, 0.042, 0.03],
    ] as const;
    levels.forEach(([n, len, y, t, via], k) => {
      const next = levels[k + 1]?.[2] ?? 0.4;
      const cell = pitch / n;
      for (let i = 0; i < o.count * n; i++) {
        const cx = x0 + (i + 0.5) * cell;
        g.fillStyle = css(mix(c.copper, WHITE, 0.08 * k));
        g.fillRect(cx - (cell * len) / 2, y * h, cell * len, t * h);
        // Two vias per bar, each landing on a bar of the next level.
        for (const s of [-1, 1]) g.fillRect(cx + (s * cell) / 4 - (via * pitch) / 2, (y + t) * h - 1, via * pitch, (next - y - t) * h + 2);
      }
    });
    g.fillStyle = css(accent(p));
    g.fillRect(0, h * 0.4, w, h * 0.06);
  };
