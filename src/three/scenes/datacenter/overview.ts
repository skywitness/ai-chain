/**
 * overview — a cutaway AI data centre on one plate, read from left to right: power comes in (yard on the left), is
 * used in the hall (front) and leaves as heat (cooling towers on the right).
 *
 *  Hall: 4 rack rows (rows run toward the camera), cold aisles open to the room, hot aisles contained (glass roof +
 *  end doors); an air-handler wall (CRAH) along the back supplies cold air and takes the hot return from above;
 *  row-end CDUs for liquid cooling; overhead busways feed every rack.
 *  Behind the hall: electrical room (MV switchgear, transformers, UPS, batteries) and cooling plant (chillers, pumps).
 *  Pipes and cables carry travelling dashes in the direction of flow; the air stream shows in the aisle step.
 */
import type { CameraPose } from '../../core/types';
import type { FlowDef, Kit, V3, View } from './kit';
import { battery, cdu, chiller, coolingTower, crah, dryTransformer, generator, oilTransformer, person, pump, pylon, rack, switchgear, tree, upsCabinet } from './parts';

const RW = 0.56; // rack width (along z)
const RD = 1.0; // rack depth (along x)
const RH = 1.9;
const N = 7;
const Z0 = 0.4;
const Z1 = Z0 + N * RW;
const ZM = (Z0 + Z1) / 2;
/** Rows: centre x, front direction (±x), cold aisle centre, hot aisle centre. */
const ROWS = [
  { x: -3.05, f: -1, c: -4.05, h: -2.1 },
  { x: -1.15, f: 1, c: -0.1, h: -2.1 },
  { x: 1.15, f: -1, c: 0.1, h: 2.1 },
  { x: 3.05, f: 1, c: 4.05, h: 2.1 },
] as const;
const CZ = -0.18; // row-end CDUs
const FZ = -1.22; // air-handler wall
const FH = 1.7;
const BY = 2.16; // busway height over the rows
const WX = 4.78; // building half-width
const ZB = -5.05; // back wall
const ZP = -1.62; // wall between the hall and the support rooms
const ZF = 4.72; // front wall
const TOWERS = [-3.65, -0.75, 2.15] as const;
const TX = 6.45;

export function overview(k: Kit) {
  const H = 'hall', C = 'crah', E = 'elec', P = 'plant', Y = 'yard', S = 'shell';

  /* ───────── plate, rooms, cutaway walls ───────── */
  k.box(S, 'base', [15.7, 0.24, 10.5], [0.1, -0.24, -0.16], { r: 0.07 });
  k.box(S, 'grass', [15.5, 0.1, 10.3], [0.1, -0.09, -0.16], { r: 0.04 });
  k.box(S, 'roomIt', [WX * 2, 0.06, ZF - ZP], [0, -0.03, (ZF + ZP) / 2]);
  k.box(S, 'roomPower', [WX, 0.06, ZP - ZB], [-WX / 2, -0.03, (ZP + ZB) / 2]);
  k.box(S, 'roomWater', [WX, 0.06, ZP - ZB], [WX / 2, -0.03, (ZP + ZB) / 2]);
  const wall = (a: readonly [number, number], b: readonly [number, number], h = 0.42) => {
    const alongX = a[1] === b[1];
    const len = Math.abs(alongX ? b[0] - a[0] : b[1] - a[1]) + 0.14;
    k.block(S, 'wall', alongX ? [len, h, 0.14] : [0.14, h, len], [(a[0] + b[0]) / 2, 0, (a[1] + b[1]) / 2]);
  };
  wall([-WX, ZB], [WX, ZB], 0.62);
  wall([-WX, ZB], [-WX, ZF]);
  wall([WX, ZB], [WX, ZF]);
  wall([-WX, ZF], [-0.75, ZF], 0.24);
  wall([0.75, ZF], [WX, ZF], 0.24);
  wall([-WX, ZP], [WX, ZP], 0.62);
  wall([0, ZB], [0, ZP], 0.62);
  k.block(S, 'pave', [1.36, 0.02, 0.36], [0, -0.02, 4.88]);

  /* ───────── hall: rack rows ───────── */
  ROWS.forEach((r, ri) => {
    const hs = `racks:${ri}`;
    for (let i = 0; i < N; i++)
      k.at([r.x, 0, Z0 + RW * (i + 0.5)], { ry: (r.f * Math.PI) / 2 }, () => rack(k, H, { w: RW, d: RD, h: RH, rows: 8, liquid: true, shelves: [7], hs }));
    // end-of-row panel toward the camera
    k.block(H, 'infra', [RD - 0.02, RH, 0.05], [r.x, 0, Z1 + 0.03], { r: 0.015, hs });
    k.box(H, 'face', [RD * 0.62, 0.1, 0.02], [r.x, RH - 0.26, Z1 + 0.06]);
    for (let j = 0; j < 3; j++) k.box(H, 'infraD', [RD * 0.62, 0.035, 0.02], [r.x, 0.5 - j * 0.11, Z1 + 0.06]);
    // overhead busway with a tap-off per rack
    k.duct(H, 'cable', [r.x, BY, CZ - 0.12], [r.x, BY, Z1 - 0.06], 0.15, 0.11, `busway:${ri}`);
    for (let i = 0; i < N; i++) k.block(H, 'glow', [0.1, 0.2, 0.12], [r.x, RH, Z0 + RW * (i + 0.5)]);
    k.duct(H, 'cable', [r.x, 2.62, CZ - 0.02], [r.x, BY, CZ - 0.02], 0.1, 0.1, `busway:${ri}`);
    // row-end CDU and the row's own coolant pipes on the rack tops
    k.at([r.x, 0, CZ], {}, () => cdu(k, H, { w: RD, h: 1.72, d: 0.62, hs: `cdu:${ri}` }));
    k.pipe(H, 'pipeC', [[r.x - r.f * 0.24, 1.7, CZ], [r.x - r.f * 0.24, RH + 0.09, CZ], [r.x - r.f * 0.24, RH + 0.09, Z1 - 0.1]], 0.042, { fillet: 0.08 });
    k.pipe(H, 'pipeH', [[r.x - r.f * 0.38, RH + 0.09, Z1 - 0.1], [r.x - r.f * 0.38, RH + 0.09, CZ], [r.x - r.f * 0.38, 1.7, CZ]], 0.042, { fillet: 0.08 });
  });
  // cold aisles: perforated tiles with arrows; hot aisles: warm floor, glass containment
  for (const c of [-4.05, 0, 4.05]) {
    const w = c === 0 ? 1.2 : 0.92;
    for (let i = 0; i < N; i++) k.block(H, 'tileCold', [w, 0.012, RW - 0.05], [c, 0, Z0 + RW * (i + 0.5)], { hs: `cold-aisle:${c}` });
    for (const z of [0.95, 2.35]) k.arrow(H, 'arrowC', [c, 0.03, z], -Math.PI / 2, 0.52);
  }
  for (const h of [-2.1, 2.1]) {
    k.block(H, 'tileHot', [0.86, 0.012, N * RW], [h, 0, ZM]);
    k.box(H, 'glassH', [0.9, 0.03, N * RW + 0.55], [h, RH + 0.02, ZM - 0.27], { hs: `hot-aisle:${h}` });
    k.box(H, 'glassH', [0.86, RH, 0.03], [h, RH / 2, Z1 + 0.02], { hs: `hot-aisle:${h}` });
    k.frame(H, 'lineH', [0.9, 0, N * RW + 0.55], [h, RH + 0.04, ZM - 0.27], false);
    k.frame(H, 'lineH', [0.86, RH, 0], [h, 0, Z1 + 0.04]);
    for (const z of [1.2, 2.6]) k.arrow(H, 'arrowH', [h, RH + 0.05, z], Math.PI / 2, 0.42);
  }
  for (let u = 0; u < 6; u++) k.at([-3.6 + u * 1.44, 0, FZ], {}, () => crah(k, C, { w: 1.42, h: FH, d: 0.6, hs: `crah:${u}` }));
  // busway trunk from the electrical room over the wall
  k.duct(H, 'cable', [-0.75, 2.62, -2.35], [-0.75, 2.62, CZ - 0.02], 0.12, 0.12, 'busway:t');
  k.duct(H, 'cable', [-0.75, 2.62, CZ - 0.02], [-3.05, 2.62, CZ - 0.02], 0.12, 0.12, 'busway:t');
  k.duct(H, 'cable', [-0.75, 2.62, CZ - 0.02], [3.05, 2.62, CZ - 0.02], 0.12, 0.12, 'busway:t');
  person(k, H, [0.12, 0, 4.2], -2.7, 'glow');
  person(k, H, [4.28, 0, 3.3], -1.9, 'infra');

  /* ───────── electrical room ───────── */
  k.at([-2.95, 0, -4.5], {}, () => switchgear(k, E, 5, { w: 0.62, hs: 'switchgear' }));
  k.at([-3.75, 0, -3.25], {}, () => dryTransformer(k, E, { hs: 'transformer' }));
  k.at([-2.05, 0, -3.25], {}, () => dryTransformer(k, E, { hs: 'transformer' }));
  for (let i = 0; i < 4; i++) k.at([-4.3 + i * 0.56, 0, -2.15], {}, () => battery(k, E, { w: 0.56, h: 1.25, hs: 'ups' }));
  for (let i = 0; i < 2; i++) k.at([-1.92 + i * 0.68, 0, -2.18], {}, () => upsCabinet(k, E, { w: 0.68, h: 1.5, hs: 'ups' }));
  k.duct(E, 'cable', [-0.75, 1.4, -2.35], [-0.75, 2.68, -2.35], 0.12, 0.12, 'busway:t');
  k.duct(E, 'cable', [-0.95, 1.4, -2.35], [-0.69, 1.4, -2.35], 0.12, 0.12);
  person(k, E, [-0.62, 0, -4.1], 2.4, 'glow', true);
  // cables on the floor: switchgear → transformers → UPS
  for (const x of [-3.75, -2.05]) {
    k.pipe(E, 'cable', [[x, 0.05, -4.1], [x, 0.05, -3.45]], 0.055);
    k.pipe(E, 'cable', [[x, 0.05, -3.05], [x, 0.05, -2.75], [-1.58, 0.05, -2.75], [-1.58, 0.05, -2.45]], 0.055);
  }

  /* ───────── cooling plant ───────── */
  const CX = 2.75;
  for (const [i, z] of [-2.45, -4.15].entries()) k.at([CX, 0, z], {}, () => chiller(k, P, 2.7, { hs: `chiller:${i}` }));
  for (let i = 0; i < 3; i++) k.at([0.72, 0, -2.2 - i * 0.62], { ry: Math.PI }, () => pump(k, P));
  // chilled water: evaporators → pumps → hall header, and back
  k.pipe(P, 'pipeC', [[CX - 1.2, 0.46, -2.14], [1.24, 0.46, -2.14], [1.24, 0.46, -2.95], [0.92, 0.66, -2.95]], 0.065);
  k.pipe(P, 'pipeC', [[0.92, 0.64, -2.2], [0.92, 1.96, -2.2], [0.92, 1.96, -1.12]], 0.065);
  k.pipe(P, 'pipeH', [[1.16, 1.96, -1.38], [1.16, 1.96, -1.86], [1.42, 1.96, -1.86], [1.42, 0.6, -1.86], [1.6, 0.6, -2.14]], 0.065);
  k.pipe(H, 'pipeC', [[0.92, 1.96, -1.12], [-4.3, 1.96, -1.12]], 0.065);
  k.pipe(H, 'pipeC', [[0.92, 1.96, -1.12], [4.3, 1.96, -1.12]], 0.065);
  k.pipe(H, 'pipeH', [[-4.3, 1.96, -1.38], [1.16, 1.96, -1.38]], 0.065);
  k.pipe(H, 'pipeH', [[4.3, 1.96, -1.38], [1.16, 1.96, -1.38]], 0.065);
  for (const r of ROWS) {
    k.pipe(H, 'pipeC', [[r.x - 0.16, 1.96, -1.12], [r.x - 0.16, 1.96, CZ - 0.12], [r.x - 0.16, 1.7, CZ - 0.12]], 0.045, { fillet: 0.1 });
    k.pipe(H, 'pipeH', [[r.x + 0.16, 1.7, CZ - 0.12], [r.x + 0.16, 1.96, CZ - 0.12], [r.x + 0.16, 1.96, -1.38]], 0.045, { fillet: 0.1 });
  }
  // condenser water: condensers → cooling towers, and back
  const h1 = 5.08, h2 = 5.32;
  k.pipe(P, 'pipeH', [[CX + 1.2, 0.46, -2.76], [4.3, 0.46, -2.76], [4.3, 0.86, -2.76], [h1, 0.86, -2.76]], 0.07);
  k.pipe(P, 'pipeC', [[h2, 0.62, -4.46], [4.3, 0.62, -4.46], [CX + 1.2, 0.46, -4.46]], 0.07);
  k.pipe(Y, 'pipeH', [[h1, 0.86, -2.76], [h1, 0.86, TOWERS[0]], [TX - 0.8, 0.86, TOWERS[0]]], 0.07);
  k.pipe(Y, 'pipeH', [[h1, 0.86, -2.76], [h1, 0.86, TOWERS[2]], [TX - 0.8, 0.86, TOWERS[2]]], 0.07);
  k.pipe(Y, 'pipeH', [[h1, 0.86, TOWERS[1]], [TX - 0.8, 0.86, TOWERS[1]]], 0.07);
  k.pipe(Y, 'pipeC', [[TX - 0.8, 0.2, TOWERS[2] + 0.4], [h2, 0.2, TOWERS[2] + 0.4], [h2, 0.2, -4.46], [h2, 0.62, -4.46]], 0.07);
  for (const z of [TOWERS[0], TOWERS[1]]) k.pipe(Y, 'pipeC', [[TX - 0.8, 0.2, z + 0.4], [h2, 0.2, z + 0.4]], 0.07);

  /* ───────── yard: grid connection, generators, cooling towers ───────── */
  const px = -6.35;
  k.block(Y, 'pave', [2.2, 0.03, 4.0], [px, -0.04, -3.2]);
  const tips = [] as V3[];
  k.at([px - 0.35, 0, -4.35], { ry: Math.PI / 2 }, () => tips.push(...pylon(k, Y, 2.9, { hs: 'substation' })));
  k.at([px, 0, -2.45], { ry: Math.PI / 2 }, () => oilTransformer(k, Y, { hs: 'substation' }));
  // conductors: from the tower down to the bushings (world x of a turned part = local z, world z = −local x)
  const line: number[] = [];
  for (const [i, s] of [-1, 0, 1].entries()) {
    const a: V3 = [px - 0.35 + s * 0.65, 2.37, -4.35];
    const b: V3 = [px + s * 0.27, 1.64, -2.8];
    for (let j = 0; j < 8; j++) {
      const q = (t: number): V3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - Math.sin(Math.PI * t) * (0.2 + i * 0.02), a[2] + (b[2] - a[2]) * t];
      line.push(...q(j / 8), ...q((j + 1) / 8));
    }
  }
  k.lines(Y, 'lineP', line);
  k.pipe(Y, 'cable', [[px + 0.55, 0.05, -2.2], [px + 1.2, 0.05, -2.2], [px + 1.2, 0.05, -4.5], [-4.5, 0.05, -4.5]], 0.06);
  for (const [i, z] of [0.55, 2.55].entries()) k.at([px, 0, z], { ry: Math.PI / 2 }, () => generator(k, Y, { hs: `generator:${i}` }));
  k.block(Y, 'pave', [1.6, 0.03, 4.5], [px, -0.04, 1.55]);
  k.pipe(Y, 'cable', [[px + 0.45, 0.05, 1.9], [px + 1.1, 0.05, 1.9], [px + 1.1, 0.05, -1.6]], 0.045);
  TOWERS.forEach((z, i) => k.at([TX, 0, z], { s: 1.62 }, () => coolingTower(k, Y, { hs: `cooling-tower:${i}` })));
  k.block(Y, 'pave', [2.3, 0.03, 8.3], [TX, -0.04, -0.75]);
  tree(k, Y, [7.25, -0.02, 4.45], 1.05);
  tree(k, Y, [5.75, -0.02, 4.5], 0.8);
  tree(k, Y, [-7.3, -0.02, 4.45], 0.95);
  tree(k, Y, [-6.2, -0.02, 4.6], 0.75);
  tree(k, Y, [-7.35, -0.02, -0.75], 0.75);

  k.floor(0, -0.2, 12, -0.355);
  k.stepFor = { crah: 1 };
  k.build();

  /* ───────── air ───────── */
  const air: FlowDef[] = [];
  ROWS.forEach((r, ri) => {
    const fx = r.x + (r.f * RD) / 2;
    const bx = r.x - (r.f * RD) / 2;
    for (let i = 0; i < N; i++) {
      const z = Z0 + RW * (i + 0.5);
      const y = 0.55 + 0.2 * ((i + ri) % 4);
      air.push({
        pts: [
          [r.c, 0.5, FZ + 0.45],
          [r.c, 0.5, z - 0.4],
          [fx + r.f * 0.18, y, z],
          [bx - r.f * 0.12, y + 0.08, z],
          [r.h + r.f * 0.1, y + 0.5, z],
          [r.h, RH + 0.18, z - 0.3],
          [r.h, RH + 0.3, z - 0.8],
          [r.h, RH + 0.32, -0.2],
          [r.h, 1.4, FZ + 0.34],
        ],
        tone: ['cold', 'cold', 'cold', 'hot', 'hot', 'hot', 'hot', 'hot', 'hot'],
        offset: (i * 0.37 + ri * 0.21) % 1,
      });
    }
  });
  k.flow('air', air, { count: 1300, min: 240, size: [0.095, 0.1], speed: 0.75, zone: H, seed: 3 });

  /* ───────── labels ───────── */
  const L = (t: string, p: V3, o: Parameters<Kit['label']>[2]) => k.label(t, p, o);
  L('資料大廳', [-2.4, 0, 4.9], { align: 'below', kind: 'strong', priority: 32, zone: H, swatch: 'infra', groups: ['ov'] });
  L('電氣室', [-2.6, 1.9, ZB], { align: 'above', kind: 'strong', priority: 31, zone: E, swatch: 'glow', groups: ['ov', 'support'] });
  L('冷卻設備區', [2.6, 1.3, ZB], { align: 'above', kind: 'strong', priority: 31, zone: P, swatch: 'cold', groups: ['ov', 'support'] });
  L('AI 機櫃列', [-3.05, 0, 4.85], { align: 'below', priority: 24, hotspot: 'racks', zone: H, groups: ['aisle'] });
  L('冷通道', [0, 0.05, 4.75], { align: 'below', priority: 26, hotspot: 'cold-aisle', zone: H, swatch: 'cold', groups: ['aisle'] });
  L('熱通道封閉', [2.1, 0, 4.85], { align: 'below', priority: 25, hotspot: 'hot-aisle', zone: H, swatch: 'hot', groups: ['ov', 'aisle'], short: '熱通道' });
  L('空調牆（CRAH）', [-4.3, FH + 0.1, FZ], { align: 'above', priority: 20, hotspot: 'crah', zone: H, groups: ['aisle'], short: '空調牆' });
  L('CDU', [-0.6, 1.5, CZ + 0.2], { align: 'right', priority: 16, hotspot: 'cdu', zone: H, groups: ['aisle'] });
  L('匯流排槽', [-1.15, 2.7, CZ], { align: 'above', priority: 14, hotspot: 'busway', zone: H, swatch: 'glow', groups: ['aisle'] });
  L('中壓開關設備', [-1.4, 1.5, -4.5], { align: 'right', priority: 18, hotspot: 'switchgear', zone: E, groups: ['support'], short: '中壓開關' });
  const trafo = L('變壓器', [-4.6, 1.2, -3.25], { align: 'left', priority: 17, hotspot: 'transformer', zone: E, groups: ['support'] });
  L('UPS 與電池', [-2.9, 0.5, -1.55], { align: 'below', priority: 19, hotspot: 'ups', zone: E, groups: ['support'] });
  L('冰水主機', [CX, 0.4, -1.55], { align: 'below', priority: 18, hotspot: 'chiller', zone: P, groups: ['support'] });
  L('冷卻水塔', [TX, 2.4, TOWERS[0]], { align: 'above', offset: [18, -14], priority: 18, hotspot: 'cooling-tower', zone: Y, groups: ['ov', 'support'] });
  L('變電站', [px - 0.35, 2.9, -4.35], { align: 'above', priority: 17, hotspot: 'substation', zone: Y, groups: ['ov', 'support'] });
  L('備用發電機', [px, 1.5, 1.55], { align: 'left', priority: 15, hotspot: 'generator', zone: Y, groups: ['support'], short: '發電機' });

  /* ───────── steps ───────── */
  const POSES: Record<number, CameraPose> = {
    1: { position: [6.24, 11.27, 17.92], target: [-0.12, 0.65, 2.16] },
    2: { position: [3.22, 16.62, 12.34], target: [-0.06, 0.27, -3.1] },
  };
  const POSES_P: Record<number, CameraPose> = {
    1: { position: [19.5, 24.11, 13.44], target: [0.52, 0.93, 1.58] },
    2: { position: [19.84, 27.53, 5.31], target: [0.41, 0.31, -3.34] },
  };
  const pose = (step: number, portrait: boolean) => (portrait ? k.exact(POSES_P[step]!) : POSES[step]!);
  return {
    view(step: number, portrait: boolean): View {
      // seen from the side (portrait), the label's usual place is in front of the substation
      trafo.set(portrait ? { position: [-1.75, 0.2, -3.1], align: 'below' } : { position: [-4.6, 1.2, -3.25], align: 'left' });
      if (step === 1) return { pose: pose(1, portrait), dim: { [E]: 0.85, [P]: 0.85, [Y]: 0.85 }, flows: ['air'], labels: ['aisle'] };
      if (step === 2) return { pose: pose(2, portrait), dim: { [H]: 0.8 }, hide: [C], flows: [], labels: ['support'] };
      return { pose: null, flows: [], labels: ['ov'] };
    },
  };
}
