/**
 * datacenter — AI 資料中心剖面 (variants: overview, liquid, power-chain).
 *
 *  - overview: a cutaway AI data hall (rack rows, cold aisles, contained hot aisles, fan wall,
 *    row-end CDUs, overhead busways) with the electrical room, cooling plant and outdoor yard.
 *  - liquid: three lanes side by side — air (raised floor + CRAH + chiller), direct-to-chip
 *    (cold plates → manifold → CDU → facility water) and immersion — each ending at a cooling
 *    tower; illustrative PUE bars in front (PUE step only).
 *  - power-chain: grid → substation → MV switchgear → transformer → UPS → busway → rack PSU →
 *    VRM → GPU (AC lane) and the 800 V DC lane; dashes run along every cable and conversion losses
 *    rise as heat. On portrait stages the lanes are turned to run top → bottom.
 *
 * Steps (由淺入深): 總覽 → 冷熱通道 → 電力與冷卻 → 三種散熱 → 液冷迴路 → PUE → 供電鏈 → 800V 直流.
 * Each variant is a separate build (the host remounts on variant change). Static parts are merged
 * per zone and material (kit.ts); guided steps dim zones, toggle flows and label groups.
 * Reduced motion: flows become static dotted streams, fans stop, camera moves are cuts.
 */
import { Vector3 } from 'three';
import json from './meta.json';
import { addStudioLights } from '../../core/lights';
import { defineScene, type CameraPose, type SceneContext } from '../../core/types';
import { Kit, type View } from './kit';
import { overview } from './overview';
import { liquid } from './liquid';
import { powerChain } from './power';

export interface VariantBuild {
  view(step: number, portrait: boolean): View;
  /** Orientation change (power-chain turns its layout); return true if hotspots must re-register. */
  layout?(portrait: boolean): boolean;
  update?(dt: number, t: number): void;
}

const CAM = {
  overview: {
    position: [7.97, 17.47, 23.39],
    target: [-0.31, 0.51, 0.63],
    fov: 24,
    portrait: { position: [27.93, 36.31, 14.08], target: [1.8, 1.05, 0.19], fov: 26 },
  },
  liquid: {
    position: [5.5, 12.05, 17.23],
    target: [-0.69, -0.3, -0.75],
    fov: 24,
    portrait: { position: [-12.48, 23.38, 20.9], target: [0.41, -0.11, 0.27], fov: 26 },
  },
  'power-chain': {
    position: [4.92, 15.55, 21.22],
    target: [-0.63, -0.51, -1.04],
    fov: 24,
    portrait: { position: [-9.69, 32.18, 25.51], target: [0.68, -0.81, -0.16], fov: 26 },
  },
} satisfies Record<string, CameraPose & { portrait: CameraPose }>;

const limits = { minDistance: 4, maxDistance: 52, minPolar: 0.25, maxPolar: 1.38 };
/** Phones (and other narrow stages): fewer, shorter labels per step (see Kit.compact). */
const isCompact = (size: { width: number }) => size.width > 0 && size.width < 640;

export default defineScene({
  json,
  meta: {
    camera: { ...CAM.overview, ...limits },
    controls: 'orbit',
    loop: 'continuous',
    studio: { floorY: -0.36 },
    budget: { calls: 110, tris: 190_000 },
    variants: {
      liquid: { camera: { ...CAM.liquid, ...limits }, studio: { floorY: -0.3 } },
      'power-chain': { camera: { ...CAM['power-chain'], ...limits }, studio: { floorY: -0.3 } },
    },
  },

  create(ctx: SceneContext) {
    const lights = addStudioLights(ctx.scene, ctx.palette);
    const kit = new Kit(ctx);
    kit.compact = isCompact(ctx.size);
    const v: VariantBuild = ctx.variant === 'liquid' ? liquid(kit, ctx.size.portrait) : ctx.variant === 'power-chain' ? powerChain(kit, ctx.size.portrait) : overview(kit);
    kit.palette(ctx.palette);

    let portrait = ctx.size.portrait;
    const register = () =>
      kit.registerHotspots((_id, c, size) => {
        const h = ctx.homePose;
        const dir = new Vector3(...(h.position as [number, number, number])).sub(new Vector3(...(h.target as [number, number, number]))).normalize();
        const dist = Math.min(11, Math.max(4.2, size * 1.45 + 2.6));
        const p = c.clone().addScaledVector(dir, dist);
        return { position: [p.x, p.y, p.z], target: [c.x, c.y, c.z] };
      });
    register();

    const show = (step: number, pose = true) => kit.apply(v.view(step, portrait), pose);

    return {
      update(dt, t) {
        kit.update(dt, t);
        v.update?.(dt, t);
      },
      setStep(i) {
        show(i);
      },
      onPalette(p) {
        lights.apply(p);
        kit.palette(p);
      },
      onMotion(animate) {
        kit.motion(animate);
      },
      onQuality(_q, tier) {
        kit.quality(tier);
      },
      onResize(size) {
        const compact = isCompact(size);
        if (size.portrait === portrait && compact === kit.compact) return;
        kit.compact = compact;
        // An orientation flip turns the liquid / power-chain layouts and the host has just reset
        // the camera to the home pose: re-frame the current step for the new stage shape.
        const flip = size.portrait !== portrait;
        if (flip) {
          portrait = size.portrait;
          if (v.layout?.(portrait)) register();
        }
        show(ctx.step, flip);
      },
      dispose() {
        kit.dispose();
        lights.group.removeFromParent();
      },
    };
  },
});
