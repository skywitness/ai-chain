/**
 * cowos — CoWoS 先進封裝拆解 (variants: cowos, soic).
 *
 * `cowos` (package.ts): a generic AI-accelerator package on a studio floor. Bottom → top: ABF substrate with
 * BGA balls, stiffener ring and capacitors → C4 bumps → interposer (CoWoS-S dark silicon with TSVs | CoWoS-L
 * amber RDL with blue LSI bridges) → micro-bumps → 2 reticle-sized GPU dies (violet) + 8 HBM stacks (pink).
 * An in-stage panel drives the explode (0–100%) and the S/L toggle. The interposer steps take the right-hand
 * dies away, so the wiring and the vias on the cut faces lie bare; the HBM step fans one stack out in place.
 * `soic` (soic.ts): micro-bump joint and SoIC hybrid bonding side by side, pitch P vs P/4. The top dies swing
 * open like lids (panel slider) and close for the last step.
 *
 * Shared: common.ts (part colours, plates, dimming, call-outs, poses), textures.ts (canvas skins), ui.ts (panel),
 * content.ts (hotspot cards).
 *
 * Steps (由淺入深): 總覽 → 逐層拆解 → 中介層 → HBM 堆疊 → 光罩極限 → CoWoS-L (cowos) → 混合鍵合 →
 * 接合之後 (soic). Step 0 names no variant, so a page embedding `variant="soic"` keeps it.
 * Variants share little geometry, so the module omits setVariant and the host remounts.
 * Reduced motion: flows become static dotted streams, step transitions are cuts, nothing explodes
 * on its own (the slider drives the view).
 */
import json from './meta.json';
import { defineScene } from '../../core/types';
import { orbit } from './common';
import { buildPackage } from './package';
import { buildSoic } from './soic';

export default defineScene({
  json,
  meta: {
    camera: {
      ...orbit([0.4, 0.22, 0.1], 27, 33, 14.3),
      fov: 34,
      minDistance: 4.5,
      maxDistance: 24,
      minPolar: 0.12,
      maxPolar: 1.45,
      // Portrait: seen from the +x side, so the package's long side runs up the screen.
      portrait: orbit([0.1, 0.1, 0], 62, 38, 18, 38),
    },
    controls: 'orbit',
    studio: { floorY: 0, extent: 8.4 },
    loop: 'continuous',
    budget: { calls: 90, tris: 200_000 },
    variants: {
      soic: {
        studio: { floorY: 0, extent: 6.4 },
        // Straight from the front: the two joints are compared side by side.
        camera: {
          ...orbit([0, 1.35, 0.1], 0, 25, 9.6),
          fov: 34,
          minDistance: 3.5,
          maxDistance: 18,
          minPolar: 0.15,
          maxPolar: 1.5,
          // Portrait: the two demonstrators sit front (SoIC) and back (micro-bumps).
          portrait: orbit([0, 0.7, 0.35], 12, 46, 18, 38),
        },
      },
    },
  },

  create(ctx) {
    return ctx.variant === 'soic' ? buildSoic(ctx) : buildPackage(ctx);
  },
});
