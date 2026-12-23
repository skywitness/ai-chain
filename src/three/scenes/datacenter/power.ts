/**
 * power-chain — from the grid to the GPU, on one plate.
 *
 *  Left column (shared): transmission tower → substation transformer (HV→MV) → MV switchgear (+ backup generator).
 *  Back lane, AC (today's mainstream): dry-type transformer (MV→LV) → UPS (AC→DC→AC) + batteries → busway → rack power
 *  shelf (AC→DC).
 *  Front lane, 800 V DC: solid-state transformer (MV AC→800 V DC) → DC busway with batteries tied to it → rack DC-DC
 *  shelf. It has visibly fewer machines.
 *  Right (shared): an enlarged server board: VRM (DC→DC) → GPU.
 *  Dashes run along every cable in the direction of power; the conversion loss rises as orange dots (illustrative).
 *  Portrait stages turn the layout −90° so the chain runs from the top (grid) to the bottom (GPU).
 */
import type { CameraPose, LabelHandle, LabelSpec } from '../../core/types';
import type { FlowDef, Kit, V3, View } from './kit';
import { battery, dryTransformer, generator, oilTransformer, person, pylon, rack, sst, switchgear, upsCabinet } from './parts';

const ZA = -2.15; // AC lane
const ZD = 2.05; // DC lane
const XT = -2.85; // transformers
const XR = 2.35; // racks
const XG = -6.0; // grid column
const BX = 5.65; // server board
const HB = 2.72; // busway height

export function powerChain(k: Kit, portrait: boolean) {
  const G = 'grid', AC = 'ac', DC = 'dc', B = 'board', S = 'plate';

  /* ───────── plate ───────── */
  k.box(S, 'base', [15.6, 0.24, 8.5], [-0.05, -0.18, 0], { r: 0.07 });
  k.box(G, 'grass', [3.8, 0.08, 8.3], [-5.85, -0.04, 0], { r: 0.03 });
  k.box(AC, 'roomPower', [7.2, 0.08, 4.1], [-0.3, -0.04, -2.1], { r: 0.03 });
  k.box(DC, 'roomDc', [7.2, 0.08, 4.1], [-0.3, -0.04, 2.1], { r: 0.03 });
  k.box(B, 'roomIt', [4.25, 0.08, 8.3], [5.52, -0.04, 0], { r: 0.03 });

  /* ───────── grid connection ───────── */
  k.block(G, 'pave', [2.7, 0.02, 3.9], [XG, 0, -2.0]);
  k.at([XG - 0.1, 0, -3.15], { ry: Math.PI / 2 }, () => pylon(k, G, 3.3, { hs: 'substation:grid' }));
  k.at([XG, 0, -1.15], { ry: Math.PI / 2, s: 1.12 }, () => oilTransformer(k, G, { hs: 'substation' }));
  const line: number[] = [];
  for (const s of [-1, 0, 1]) {
    const a: V3 = [XG - 0.1 + s * 0.74, 2.72, -3.15];
    const b: V3 = [XG + s * 0.3, 1.85, -1.54];
    const q = (t: number): V3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - Math.sin(Math.PI * t) * 0.18, a[2] + (b[2] - a[2]) * t];
    for (let j = 0; j < 8; j++) line.push(...q(j / 8), ...q((j + 1) / 8));
  }
  k.lines(G, 'lineP', line);
  k.at([XG, 0, 1.2], {}, () => switchgear(k, G, 4, { w: 0.68, h: 1.8, hs: 'switchgear' }));
  k.at([XG, 0, 3.15], { s: 1.05 }, () => generator(k, G, { hs: 'generator' }));
  k.pipe(G, 'cable', [[XG, 0.06, -0.3], [XG, 0.06, 0.8]], 0.075);
  k.pipe(G, 'cable', [[XG + 0.7, 0.06, 2.65], [XG + 0.7, 0.06, 1.6]], 0.055);
  person(k, B, [3.6, 0, 3.85], 0.6, 'glow', true);

  /* ───────── AC lane ───────── */
  k.pipe(AC, 'cable', [[XG + 1.36, 0.06, 1.0], [-4.3, 0.06, 1.0], [-4.3, 0.06, ZA], [XT - 0.85, 0.06, ZA]], 0.075);
  k.at([XT, 0, ZA], { s: 1.25 }, () => dryTransformer(k, AC, { hs: 'transformer' }));
  k.pipe(AC, 'cable', [[XT + 0.85, 0.06, ZA], [-1.45, 0.06, ZA]], 0.075);
  for (const x of [-1.05, -0.25]) k.at([x, 0, ZA], {}, () => upsCabinet(k, AC, { w: 0.8, h: 1.85, hs: 'ups' }));
  for (const x of [0.5, 1.12]) k.at([x, 0, ZA], {}, () => battery(k, AC, { w: 0.62, h: 1.6, rows: 6, hs: 'ups' }));
  k.duct(AC, 'cable', [-0.25, 1.8, ZA], [-0.25, HB, ZA], 0.16, 0.16, 'busway');
  k.duct(AC, 'cable', [-0.33, HB, ZA], [XR + 0.08, HB, ZA], 0.2, 0.17, 'busway');
  k.duct(AC, 'cable', [XR, HB, ZA], [XR, 2.24, ZA], 0.16, 0.16, 'busway');
  for (const x of [1.45]) k.block(AC, 'steel', [0.06, HB, 0.06], [x, 0, ZA - 0.5]);
  k.box(AC, 'steel', [0.06, 0.06, 0.5], [1.45, HB - 0.11, ZA - 0.25]);
  k.at([XR, 0, ZA], {}, () => rack(k, AC, { w: 1.1, d: 1.15, h: 2.25, rows: 10, sides: true, shelves: [0, 8, 9], hs: 'racks:ac' }));
  for (const y of [0.27, 1.97]) k.box(AC, 'powerL', [0.92, y > 1 ? 0.36 : 0.17, 0.02], [XR, y, ZA + 0.578], { hs: 'psu' });

  /* ───────── DC lane ───────── */
  k.pipe(DC, 'cable', [[XG + 1.36, 0.06, 1.4], [-4.3, 0.06, 1.4], [-4.3, 0.06, ZD], [XT - 0.85, 0.06, ZD]], 0.075);
  k.at([XT, 0, ZD], { s: 1.1 }, () => sst(k, DC, { hs: 'sst' }));
  const xo = XT + 0.68;
  k.duct(DC, 'cable', [xo, 1.6, ZD], [xo, HB, ZD], 0.16, 0.16, 'dc800');
  k.duct(DC, 'cable', [xo - 0.08, HB, ZD], [XR + 0.08, HB, ZD], 0.2, 0.17, 'dc800');
  k.duct(DC, 'cable', [XR, HB, ZD], [XR, 2.24, ZD], 0.16, 0.16, 'dc800');
  for (const x of [-0.55, 0.07]) k.at([x, 0, ZD], {}, () => battery(k, DC, { w: 0.62, h: 1.6, rows: 6, hs: 'bess' }));
  k.duct(DC, 'cable', [-0.24, HB, ZD], [-0.24, 1.55, ZD], 0.14, 0.14, 'bess');
  k.block(DC, 'steel', [0.06, HB, 0.06], [1.05, 0, ZD - 0.5]);
  k.box(DC, 'steel', [0.06, 0.06, 0.5], [1.05, HB - 0.11, ZD - 0.25]);
  k.at([XR, 0, ZD], {}, () => rack(k, DC, { w: 1.1, d: 1.15, h: 2.25, rows: 10, sides: true, shelves: [9], hs: 'racks:dc' }));
  k.box(DC, 'powerL', [0.92, 0.17, 0.02], [XR, 2.06, ZD + 0.578], { hs: 'dc800:shelf' });

  /* ───────── rack → board ───────── */
  const TOP = 0.42; // board surface
  k.pipe(AC, 'cable', [[XR + 0.5, 0.3, ZA], [3.2, 0.3, ZA], [3.2, 0.3, -0.42], [3.62, 0.3, -0.42], [3.62, TOP + 0.12, -0.42], [4.1, TOP + 0.12, -0.42]], 0.075);
  k.pipe(DC, 'cable', [[XR + 0.5, 0.3, ZD], [3.2, 0.3, ZD], [3.2, 0.3, 0.42], [3.62, 0.3, 0.42], [3.62, TOP + 0.12, 0.42], [4.1, TOP + 0.12, 0.42]], 0.075);

  /* ───────── server board (enlarged): VRM + GPU ───────── */
  k.block(B, 'steel', [3.6, 0.34, 6.3], [BX, 0, 0], { r: 0.05 });
  k.box(B, 'pcb', [3.4, 0.08, 6.1], [BX, TOP - 0.04, 0], { r: 0.02 });
  for (const s of [-1, 1]) k.block(B, 'power', [0.34, 0.24, 0.5], [4.2, TOP, s * 0.42], { r: 0.03, hs: 'vrm' });
  const gx = BX + 0.55;
  for (let r = 0; r < 7; r++) {
    const z = -1.2 + r * 0.4;
    k.duct(B, 'cable', [4.3, TOP + 0.012, z * 0.55], [gx - 0.6, TOP + 0.012, z * 0.8], 0.1, 0.02);
    for (let c = 0; c < 2; c++) k.block(B, 'steel', [0.27, 0.22, 0.27], [4.68 + c * 0.32, TOP, z], { r: 0.03, hs: 'vrm' });
    k.cyl(B, 'glow', 0.085, 0.2, [5.29, TOP + 0.1, z], { seg: 14, hs: 'vrm' });
  }
  k.block(B, 'navy', [1.62, 0.07, 1.9], [gx, TOP, 0], { r: 0.02, hs: 'chip' });
  k.block(B, 'panel', [1.44, 0.03, 1.7], [gx, TOP + 0.07, 0]);
  k.block(B, 'chip', [0.74, 0.1, 1.5], [gx, TOP + 0.1, 0], { r: 0.012, hs: 'chip' });
  for (let i = 0; i < 3; i++) for (let j = 0; j < 6; j++) k.box(B, 'chipL', [0.17, 0.012, 0.17], [gx - 0.22 + i * 0.22, TOP + 0.204, -0.58 + j * 0.232]);
  for (const s of [-1, 1]) for (let j = 0; j < 4; j++) k.block(B, 'hbm', [0.26, 0.12, 0.33], [gx + s * 0.54, TOP + 0.1, -0.57 + j * 0.38], { r: 0.01, hs: 'chip' });
  for (const s of [-1, 1]) {
    for (let i = 0; i < 6; i++) k.block(B, i % 2 ? 'navy' : 'pcbD', [1.85, 0.26, 0.08], [BX + 0.6, TOP, s * (1.75 + i * 0.17)]);
  }

  for (let i = 0; i < 4; i++) k.cyl(B, 'panel', 0.1, 0.24, [4.2, TOP + 0.12, -2.75 + i * 0.32], { seg: 14 });

  k.floor(0, 0, 11.5, -0.295);
  k.build();

  /* ───────── conversion losses: heat rising from every converter ───────── */
  const puff = (x: number, y: number, z: number, n: number, spread = 0.2): FlowDef[] =>
    Array.from({ length: n }, (_, i) => {
      const a = (i / n) * Math.PI * 2 + 0.4;
      const dx = Math.cos(a) * spread, dz = Math.sin(a) * spread;
      return { pts: [[x + dx, y, z + dz], [x + dx * 1.3, y + 0.4, z + dz * 1.3], [x + dx * 1.7, y + 0.85, z + dz * 1.7]] as V3[], tone: 'hot' as const, offset: i / n };
    });
  const loss = { size: [0.12, 0.13] as const, speed: 0.32, fade: 0.25, op: 0.9, sv: 0.3 };
  k.flow('lossGrid', puff(XG - 0.05, 1.5, -0.95, 3), { ...loss, count: 18, min: 9, zone: G, seed: 45 });
  k.flow('lossAc', [...puff(XT, 1.95, ZA, 4, 0.45), ...puff(-1.05, 1.95, ZA, 4, 0.24), ...puff(XR - 0.3, 2.35, ZA + 0.2, 3)], { ...loss, count: 66, min: 30, zone: AC, seed: 46 });
  k.flow('lossDc', [...puff(XT - 0.35, 2.0, ZD, 4, 0.35), ...puff(XR - 0.3, 2.35, ZD + 0.2, 3)], { ...loss, count: 42, min: 20, zone: DC, seed: 47 });
  k.flow('lossB', puff(4.85, 0.75, 0, 4, 0.35), { ...loss, count: 24, min: 12, zone: B, seed: 48 });

  /* ───────── labels ───────── */
  // Portrait stages turn the layout −90°: the lanes run top → bottom, the AC lane is on the right and the DC lane on
  // the left. There the labels move beside their lane (`port`).
  type Spec = Partial<LabelSpec>;
  const orient: { h: LabelHandle; land: Spec; port: Spec }[] = [];
  const L = (t: string, p: V3, o: NonNullable<Parameters<Kit['label']>[2]>, port?: Spec) => {
    const h = k.label(t, p, o);
    if (port) orient.push({ h, land: { position: p, align: o.align ?? 'center', offset: o.offset ?? [0, 0] }, port: { offset: [0, 0], ...port } });
    return h;
  };
  const F = 4.25; // front edge of the plate
  const right = (x: number, y = 0.6): Spec => ({ position: [x, y, ZA - 1.0], align: 'right' });
  const left = (x: number, y = 0.6): Spec => ({ position: [x, y, ZD + 1.0], align: 'left' });
  // lanes and grid
  L('交流供電（現行）', [-0.2, HB + 1.75, ZA], { align: 'above', kind: 'strong', priority: 34, zone: AC, swatch: 'glow', groups: ['all', 'ac'], short: '交流供電' }, right(-4.0, 0));
  L('800 V 直流（新一代）', [0.7, -0.1, F], { align: 'below', kind: 'strong', priority: 34, zone: DC, swatch: 'cold', groups: ['all', 'dc'], short: '800 V 直流' }, { position: [XR + 0.9, 0, F - 0.2], align: 'left' });
  L('電網', [XG - 0.1, 3.3, -3.15], { align: 'above', priority: 24, hotspot: 'substation', zone: G });
  L('變電站', [XG - 0.75, 1.0, -1.15], { align: 'left', priority: 22, hotspot: 'substation', zone: G }, { position: [XG + 0.5, 1.6, -1.8], align: 'right' });
  L('中壓開關設備', [XG - 1.45, 0.9, 1.4], { align: 'left', priority: 21, hotspot: 'switchgear', zone: G, short: '中壓開關' }, { position: [XG - 0.4, 1.9, 1.2], align: 'above' });
  L('備用發電機', [XG - 0.4, -0.1, F], { align: 'below', priority: 14, hotspot: 'generator', zone: G, short: '發電機' }, { position: [XG - 1.1, 1.2, 3.3], align: 'above' });
  // AC lane
  L('變壓器', [XT, 2.05, ZA], { align: 'above', offset: [-20, 0], priority: 22, hotspot: 'transformer', zone: AC, groups: ['all', 'ac'] }, right(XT));
  L('UPS 與電池', [-0.75, 2.0, ZA], { align: 'above', offset: [-6, -4], priority: 22, hotspot: 'ups', zone: AC, short: 'UPS', groups: ['all', 'ac'] }, right(-0.2));
  L('匯流排槽', [0.9, HB + 0.1, ZA], { align: 'above', offset: [0, -16], priority: 18, hotspot: 'busway', zone: AC, groups: ['all', 'ac'] }, right(1.2, HB));
  L('機櫃電源架', [XR + 0.3, 2.3, ZA], { align: 'above', offset: [22, -4], priority: 22, hotspot: 'psu', zone: AC, short: '電源架', groups: ['all', 'ac'] }, right(XR + 0.1, 1.8));
  // DC lane
  L('固態變壓器（SST）', [XT - 0.1, 0.05, ZD + 0.75], { align: 'below', priority: 23, hotspot: 'sst', zone: DC, short: 'SST', groups: ['all', 'dc'] }, left(XT));
  L('800 V 直流匯流排', [-0.95, HB + 0.1, ZD], { align: 'above', priority: 19, hotspot: 'dc800', zone: DC, short: '800 V 匯流排', groups: ['dc'] }, left(-1.4, HB));
  L('直流側儲能', [-0.24, 0.05, ZD + 0.5], { align: 'below', priority: 20, hotspot: 'bess', zone: DC, short: '儲能', groups: ['all', 'dc'] }, left(-0.1));
  L('機櫃 DC-DC', [XR, 2.3, ZD], { align: 'above', offset: [10, -4], priority: 20, hotspot: 'dc800', zone: DC, groups: ['all', 'dc'] }, left(XR, 1.8));
  // server board
  L('電壓調節器 VRM', [4.72, TOP, 1.45], { align: 'below', offset: [0, 4], priority: 22, hotspot: 'vrm', zone: B, short: 'VRM' }, { position: [4.9, TOP, 3.0], align: 'left' });
  L('GPU', [gx + 1.0, TOP + 0.2, 0], { align: 'right', priority: 25, hotspot: 'chip', zone: B, swatch: 'chip' }, { position: [gx + 1.1, TOP + 0.2, 0], align: 'below' });
  L('伺服器板（放大）', [BX, -0.1, F], { align: 'below', kind: 'tag', priority: 9, zone: B, groups: ['all'] }, { position: [BX + 1.95, 0, 0.6], align: 'below' });
  // the kind of current on each cable, and what every converter does (guided steps)
  const tag = (t: string, p: V3, g: string[], z: string, sw: 'glow' | 'hot', o: Partial<LabelSpec> = {}, port?: Spec) =>
    L(t, p, { kind: 'tag', priority: sw === 'hot' ? 11 : 10, groups: g, zone: z, swatch: sw, ...o } as NonNullable<Parameters<Kit['label']>[2]>, port);
  tag('中壓交流', [-4.3, 0.1, -0.6], ['ac'], AC, 'glow', { align: 'right' }, left(-4.3, 0.1));
  tag('中壓交流', [-4.3, 0.1, ZD + 0.25], ['dc'], DC, 'glow', { align: 'below' }, { position: [-4.3, 0.1, -0.2], align: 'right' });
  tag('降壓', [XT, 0.05, ZA + 0.75], ['ac'], AC, 'hot', { align: 'below' }, { position: [XT, 0.7, ZA + 0.8], align: 'left' });
  tag('AC→DC→AC', [0.1, 0.1, ZA + 0.75], ['ac'], AC, 'hot', { align: 'below' }, { position: [-0.2, 0.7, ZA + 0.7], align: 'left' });
  tag('AC→DC', [XR, 0.05, ZA + 0.75], ['ac'], AC, 'hot', { align: 'below' }, { position: [XR, 0.7, ZA + 0.7], align: 'left' });
  tag('AC→DC', [XT - 0.1, 0.05, ZD + 0.75], ['dc'], DC, 'hot', { align: 'below', offset: [0, 34] }, { position: [XT, 0.7, ZD - 0.8], align: 'right' });
  tag('DC→DC', [XR, 0.05, ZD + 0.75], ['dc'], DC, 'hot', { align: 'below' }, { position: [XR, 0.7, ZD - 0.8], align: 'right' });
  tag('1 V 以下', [gx + 1.0, TOP + 0.2, 0], ['ac', 'dc'], B, 'glow', { align: 'right', offset: [2, 32] }, { position: [gx + 1.1, TOP + 0.2, 0], align: 'below', offset: [0, 33] });

  /* ───────── layout & steps ───────── */
  const POSE: Record<number, CameraPose> = {
    6: { position: [5.05, 14.3, 18.71], target: [-0.35, 0.24, -1.44] },
    7: { position: [5.16, 14.68, 21.18], target: [-0.46, 0.56, 0.18] },
  };
  const POSE_P: Record<number, CameraPose> = {
    6: { position: [-6.73, 28.08, 22.6], target: [1.49, -0.55, 0.02] },
    7: { position: [-10.51, 30.31, 23.3], target: [0.02, -0.57, -0.37] },
  };
  const pose = (i: number) => (portrait ? k.exact(POSE_P[i]!) : POSE[i]!);
  const layout = (port: boolean) => {
    portrait = port;
    k.root.rotation.y = port ? -Math.PI / 2 : 0;
    k.root.updateMatrixWorld(true);
    for (const o of orient) o.h.set(port ? o.port : o.land);
    return true;
  };
  layout(portrait);
  return {
    layout,
    view(step: number): View {
      if (step === 6) return { pose: pose(6), dim: { [DC]: 0.85 }, flows: ['lossGrid', 'lossAc', 'lossB'], labels: ['ac'] };
      if (step === 7) return { pose: pose(7), dim: { [AC]: 0.85 }, flows: ['lossGrid', 'lossDc', 'lossB'], labels: ['dc'] };
      return { pose: null, labels: ['all'] };
    },
  };
}
