/**
 * hbm scene — helpers of the stack variant: maths, die geometry with top-view UVs, procedural die
 * textures and the in-stage toggle panel. Part colours come from the cowos scene, so the same parts
 * look the same in both.
 */
import { BoxGeometry, Color } from 'three';
import type { Palette, SceneContext } from '../../core/types';
import { partColors } from '../cowos/common';

/* ───────────────────────── maths ───────────────────────── */

export const clamp01 = (x: number): number => Math.min(1, Math.max(0, x));
export const lerp = (a: number, b: number, k: number): number => a + (b - a) * k;
export const smoothstep = (a: number, b: number, x: number): number => {
  const t = clamp01((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};
export const easeOut = (k: number): number => 1 - (1 - clamp01(k)) ** 3;

/* ───────────────────────── colours ───────────────────────── */

/**
 * Fade a lit material toward the background: colour × (1 − a) plus an emissive wash of the
 * background colour. Works on both themes (a multiplicative tint alone cannot brighten on light).
 */
export function fadeToBg(
  m: { color: Color; emissive: Color },
  base: Color,
  p: Palette,
  a: number,
  extraEmissive?: Color,
): void {
  const dark = p.theme === 'dark';
  // Dark theme: the background wash adds almost nothing, so the colour itself must drop further.
  if (dark) a = Math.min(1, a * 1.4);
  m.color.copy(base).multiplyScalar(1 - (dark ? 0.88 : 0.72) * a);
  m.emissive.copy(p.bg).multiplyScalar((dark ? 0.55 : 0.85) * a);
  if (extraEmissive) m.emissive.add(extraEmissive);
}

/* ───────────────────────── geometry ───────────────────────── */

export type DiePart = 'full' | 'back' | 'front';

/**
 * Box for a die of footprint w × d (x, z) and height h, or one half of it split at z = 0 ("back"
 * = z ≤ 0, "front" = z ≥ 0). Top/bottom faces get planar UVs in the FULL die frame (canvas top =
 * back edge, canvas left = −x), so a die texture lines up across both halves; side faces sample
 * the border texel and the cut face (z = 0) its own corner texel, so both stay one clean colour.
 */
export function dieGeometry(w: number, h: number, d: number, part: DiePart = 'full'): BoxGeometry {
  const depth = part === 'full' ? d : d / 2;
  const g = new BoxGeometry(w, h, depth);
  if (part !== 'full') g.translate(0, 0, part === 'back' ? -d / 4 : d / 4);
  const pos = g.getAttribute('position');
  const nor = g.getAttribute('normal');
  const uv = g.getAttribute('uv');
  for (let i = 0; i < pos.count; i++) {
    if (Math.abs(nor.getY(i)) > 0.5) uv.setXY(i, (pos.getX(i) + w / 2) / w, 1 - (pos.getZ(i) + d / 2) / d);
    else if (part !== 'full' && nor.getZ(i) * (part === 'back' ? 1 : -1) > 0.5) uv.setXY(i, 0.997, 0.003);
    else uv.setXY(i, 0.003, 0.003);
  }
  uv.needsUpdate = true;
  return g;
}

/* ───────────────────────── die textures (no text: patterns only) ───────────────────────── */

/** Representative TSVs in a die of width 1.6 (a real die has thousands: 示意); clear of the base die's PHY. */
export const TSV_X: readonly number[] = Array.from({ length: 12 }, (_, i) => +(-0.45 + i * 0.1).toFixed(2));

const DIE_W = 1.6;
type Ctx2D = CanvasRenderingContext2D;
const WHITE = new Color(1, 1, 1);
const mix = (a: Color, b: Color, k: number) => a.clone().lerp(b, k);
const fill = (g: Ctx2D, c: Color, x: number, y: number, w: number, h: number) => {
  g.fillStyle = c.getStyle();
  g.fillRect(x, y, w, h);
};
/** TSV landing pads, two rows on the die's centre line. */
const pads = (g: Ctx2D, w: number, h: number, p: Palette) => {
  g.fillStyle = p.seg['energy-power'].getStyle();
  for (const x of TSV_X)
    for (const v of [0.481, 0.519]) {
      g.beginPath();
      g.arc((x / DIE_W + 0.5) * w, v * h, w * 0.009, 0, Math.PI * 2);
      g.fill();
    }
};
/** Colour of the cut face, in the corner texel that dieGeometry() samples. */
const cutTexel = (g: Ctx2D, w: number, h: number, c: Color) => fill(g, c, w - 5, h - 5, 5, 5);

/** DRAM core die, top view: bank arrays above and below a central TSV stripe. */
export const paintDram = (g: Ctx2D, w: number, h: number, p: Palette): void => {
  const c = partColors(p);
  // The border texel also colours the side faces, so every DRAM layer reads as one bright line.
  fill(g, c.hbm, 0, 0, w, h);
  const m = 14;
  fill(g, mix(c.silicon, c.hbm, 0.62), m, m, w - 2 * m, h - 2 * m);
  const s0 = h * 0.445;
  const s1 = h * 0.555;
  fill(g, c.silicon, m, s0, w - 2 * m, s1 - s0);
  pads(g, w, h, p);
  const bank = mix(c.hbm, WHITE, 0.16);
  const line = mix(c.hbm, WHITE, 0.45);
  const cols = 4;
  const gap = 12;
  const bw = (w - 2 * m - 24 - gap * (cols - 1)) / cols;
  for (const [a, b] of [
    [m + 12, s0 - 12],
    [s1 + 12, h - m - 12],
  ] as const) {
    const bh = (b - a - gap) / 2;
    for (let r = 0; r < 2; r++)
      for (let k = 0; k < cols; k++) {
        const x = m + 12 + k * (bw + gap);
        const y = a + r * (bh + gap);
        fill(g, bank, x, y, bw, bh);
        fill(g, line, x + bw / 2 - 1.5, y + 6, 3, bh - 12);
        fill(g, line, x + 6, y + bh / 2 - 1.5, bw - 12, 3);
      }
  }
  cutTexel(g, w, h, mix(c.hbm, c.silicon, 0.42));
};

/** HBM base (logic) die, top view: PHY bump field along the −x edge, TSV stripe, logic blocks. */
export const paintBase = (g: Ctx2D, w: number, h: number, p: Palette): void => {
  const c = partColors(p);
  const blue = p.seg['servers-systems'];
  fill(g, mix(c.silicon, blue, 0.22), 0, 0, w, h);
  const pw = w * 0.15;
  fill(g, p.seg['energy-power'], 16, 22, pw, h - 44);
  const bump = mix(p.seg['energy-power'], WHITE, 0.55);
  for (let y = 34; y < h - 36; y += 16) for (let x = 24; x < pw + 8; x += 14) fill(g, bump, x, y, 6, 6);
  pads(g, w, h, p);
  for (const [x, y, bw, bh] of [
    [0.24, 0.06, 0.34, 0.33],
    [0.62, 0.06, 0.32, 0.15],
    [0.62, 0.25, 0.32, 0.14],
    [0.24, 0.6, 0.2, 0.34],
    [0.48, 0.6, 0.46, 0.15],
    [0.48, 0.79, 0.21, 0.15],
    [0.73, 0.79, 0.21, 0.15],
  ] as const)
    fill(g, blue, x * w, y * h, bw * w, bh * h);
  cutTexel(g, w, h, mix(c.silicon, blue, 0.5));
};

/** GPU die, top view: compute tiles around a central cache band, one HBM PHY strip per stack on both long edges. */
export const paintGpu = (g: Ctx2D, w: number, h: number, p: Palette): void => {
  const c = partColors(p);
  fill(g, mix(c.silicon, c.logic, 0.42), 0, 0, w, h);
  const m = 18;
  const pw = w * 0.055;
  const segH = (h - 2 * m - 20) / 2;
  for (const x of [m, w - m - pw]) for (let s = 0; s < 2; s++) fill(g, p.seg['energy-power'], x, m + s * (segH + 20), pw, segH);
  const x0 = m + pw + 16;
  const x1 = w - x0;
  const band = h * 0.075;
  const mid = h / 2;
  fill(g, p.seg['servers-systems'], x0, mid - band / 2, x1 - x0, band);
  const tile = mix(c.silicon, c.logic, 0.94);
  const core = mix(c.logic, WHITE, 0.42);
  const cols = 6;
  const rows = 4;
  const gap = 10;
  const tw = (x1 - x0 - gap * (cols - 1)) / cols;
  for (const [a, b] of [
    [m, mid - band / 2 - 12],
    [mid + band / 2 + 12, h - m],
  ] as const) {
    const th = (b - a - gap * (rows - 1)) / rows;
    for (let r = 0; r < rows; r++)
      for (let k = 0; k < cols; k++) {
        const x = x0 + k * (tw + gap);
        const y = a + r * (th + gap);
        fill(g, tile, x, y, tw, th);
        fill(g, core, x + tw * 0.14, y + th * 0.18, tw * 0.31, th * 0.64);
        fill(g, core, x + tw * 0.55, y + th * 0.18, tw * 0.31, th * 0.64);
      }
  }
};

/* ───────────────────────── in-stage toggle panel ───────────────────────── */

export interface ToggleOption {
  id: string;
  text: string;
  /** Accessible description (title + aria-label). */
  aria?: string;
}
export interface ToggleGroup {
  label: string;
  options: readonly ToggleOption[];
  value: string;
  onChange(id: string): void;
}
export interface TogglePanel {
  set(group: number, value: string): void;
  dispose(): void;
}

const PANEL_CSS = `
.hbm-ctl{position:absolute;top:10px;left:10px;z-index:4;display:flex;flex-wrap:wrap;gap:6px;max-width:calc(100% - 20px);font-family:var(--font-sans);font-size:12px;line-height:1.2;pointer-events:none}
.hbm-ctl-seg{display:inline-flex;align-items:center;gap:2px;padding:2px;border-radius:999px;pointer-events:auto;background:color-mix(in srgb,var(--scene-bg) 82%,transparent);border:1px solid color-mix(in srgb,var(--scene-fg) 18%,transparent);-webkit-backdrop-filter:blur(3px);backdrop-filter:blur(3px)}
.hbm-ctl-cap{padding:0 4px 0 8px;color:var(--c-fg-muted);font-size:11px;white-space:nowrap}
.hbm-ctl button{all:unset;box-sizing:border-box;cursor:pointer;padding:4px 10px;border-radius:999px;color:var(--scene-fg);white-space:nowrap;font:inherit}
.hbm-ctl button:hover:not([aria-pressed="true"]){background:color-mix(in srgb,var(--scene-fg) 10%,transparent)}
.hbm-ctl button[aria-pressed="true"]{background:var(--scene-fg);color:var(--scene-bg);font-weight:600}
.hbm-ctl button:focus-visible{outline:2px solid var(--scene-highlight);outline-offset:1px}
@media (pointer:coarse){.hbm-ctl button{padding:7px 12px}}
@container scene (max-width: 30rem){.hbm-ctl{font-size:11px}.hbm-ctl-cap{display:none}}
`;

/* ───────────────────────── in-stage legend ───────────────────────── */

export interface LegendItem {
  /** CSS colour (a var(--token) so it follows the theme), or '' for a text-only note. */
  color: string;
  text: string;
  /** Shorter text for narrow stages (≤ 30rem), so the legend stays on one line there. */
  short?: string;
}
export interface Legend {
  /** Show the coloured items or only the note, and set the note's text (long and short form). */
  set(items: boolean, note: string, short: string): void;
  /** Dot colour of item i (repainted on theme changes). */
  color(i: number, css: string): void;
  dispose(): void;
}

const LEGEND_CSS = `
.hbm-legend{position:absolute;left:10px;bottom:10px;z-index:4;display:flex;flex-wrap:wrap;align-items:center;gap:4px 12px;max-width:calc(100% - 20px);padding:5px 10px;border-radius:10px;font-family:var(--font-sans);font-size:12px;line-height:1.3;color:var(--scene-fg);pointer-events:none;background:color-mix(in srgb,var(--scene-bg) 80%,transparent);border:1px solid color-mix(in srgb,var(--scene-fg) 14%,transparent)}
.hbm-legend>span{display:inline-flex;align-items:center;gap:6px;white-space:nowrap}
.hbm-legend i{display:inline-block;width:8px;height:8px;border-radius:50%}
.hbm-legend .hbm-note{color:var(--c-fg-muted)}
.hbm-legend .hbm-s{display:none}
@container scene (max-width: 30rem){.hbm-legend{font-size:11px;gap:2px 10px;padding:3px 8px}.hbm-legend .hbm-l{display:none}.hbm-legend .hbm-s{display:inline}}
@container scene (max-width: 20rem){.hbm-legend .hbm-note{display:none}}
`;

/** A small, decorative legend in the stage's bottom-left corner (the description carries the text). */
export function createLegend(ctx: SceneContext, items: readonly LegendItem[]): Legend {
  const style = document.createElement('style');
  style.textContent = LEGEND_CSS;
  const box = document.createElement('div');
  box.className = 'hbm-legend';
  box.setAttribute('aria-hidden', 'true');
  for (const it of items) {
    const s = document.createElement('span');
    if (it.color) {
      const dot = document.createElement('i');
      dot.style.background = it.color;
      s.appendChild(dot);
    } else s.className = 'hbm-note';
    if (it.short) {
      const long = document.createElement('span');
      long.className = 'hbm-l';
      long.textContent = it.text;
      const short = document.createElement('span');
      short.className = 'hbm-s';
      short.textContent = it.short;
      s.append(long, short);
    } else s.append(it.text);
    box.appendChild(s);
  }
  ctx.stage.append(style, box);
  return {
    set(on, note, short) {
      for (const s of box.children) {
        if (!s.classList.contains('hbm-note')) (s as HTMLElement).style.display = on ? '' : 'none';
        else [note, short].forEach((t, i) => (s.children[i]!.textContent = t));
      }
    },
    color(i, css) {
      const dot = box.children[i]?.querySelector('i');
      if (dot) dot.style.background = css;
    },
    dispose() {
      box.remove();
      style.remove();
    },
  };
}

/** Small segmented controls in the stage's top-left corner (real buttons, aria-pressed). */
export function createTogglePanel(ctx: SceneContext, groups: readonly ToggleGroup[]): TogglePanel {
  const style = document.createElement('style');
  style.textContent = PANEL_CSS;
  const box = document.createElement('div');
  box.className = 'hbm-ctl';
  box.setAttribute('role', 'group');
  box.setAttribute('aria-label', 'HBM 規格切換');
  const buttons: HTMLButtonElement[][] = [];
  groups.forEach((grp) => {
    const seg = document.createElement('div');
    seg.className = 'hbm-ctl-seg';
    seg.setAttribute('role', 'group');
    seg.setAttribute('aria-label', grp.label);
    const cap = document.createElement('span');
    cap.className = 'hbm-ctl-cap';
    cap.setAttribute('aria-hidden', 'true');
    cap.textContent = grp.label;
    seg.appendChild(cap);
    const row: HTMLButtonElement[] = [];
    for (const o of grp.options) {
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = o.text;
      if (o.aria) {
        b.title = o.aria;
        b.setAttribute('aria-label', o.aria);
      }
      b.setAttribute('aria-pressed', String(o.id === grp.value));
      b.addEventListener('click', () => grp.onChange(o.id), { signal: ctx.signal });
      seg.appendChild(b);
      row.push(b);
    }
    buttons.push(row);
    box.appendChild(seg);
  });
  ctx.stage.append(style, box);
  return {
    set(gi, value) {
      const grp = groups[gi];
      buttons[gi]?.forEach((b, i) => b.setAttribute('aria-pressed', String(grp?.options[i]?.id === value)));
    },
    dispose() {
      box.remove();
      style.remove();
    },
  };
}
