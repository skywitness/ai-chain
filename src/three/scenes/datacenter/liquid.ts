/**
 * liquid — three cooling approaches side by side, each a lane from the servers (front) to the cooling tower (back).
 *
 *  air:       raised-floor plenum → perforated tile → rack (front→back) → hot return → CRAH coil → chilled water →
 *             chiller (evaporator | condenser) → condenser water → cooling tower. The only lane with a chiller.
 *  direct:    open rack with one tray pulled out: cold plates on the GPUs, hoses to the rear manifolds → CDU (plate
 *             heat exchanger) → facility water → cooling tower.
 *  immersion: servers standing in a tank of dielectric fluid; warm fluid rises and returns through the CDU's heat
 *             exchanger → facility water → cooling tower.
 *
 *  The PUE step brings in a board of stacked bars (illustrative heights) in front of the dimmed lanes.
 */
import type { CameraPose, LabelHandle, LabelSpec } from '../../core/types';
import type { FlowDef, Kit, MatKey, V3, View } from './kit';
import { cdu, chiller, coolingTower, crah, person, rack } from './parts';

const LX = [-3.95, 0, 3.95] as const;
const ZONES = ['air', 'dlc', 'imm'] as const;
const W = 3.6; // lane width
const Z0 = 3.2; // front edge of the lanes
const Z1 = -3.45; // back edge
const TZ = -2.45; // cooling towers
const TX = [-0.6, -0.1, -0.1] as const; // … and their offset in the lane
const TS = 1.55; // tower size
const RF = 0.42; // raised floor height (air lane)

export function liquid(k: Kit, portrait: boolean) {
  const [A, D, I] = ZONES;
  const U = 'pue';

  /* ───────── shared per lane: plinth and cooling tower ───────── */
  const FLOORS: readonly MatKey[] = ['laneAir', 'laneChip', 'laneTank'];
  ZONES.forEach((z, i) => {
    const x = LX[i]!;
    k.box(z, 'base', [W, 0.24, Z0 - Z1], [x, -0.18, (Z0 + Z1) / 2], { r: 0.06 });
    k.box(z, FLOORS[i]!, [W - 0.16, 0.08, Z0 - Z1 - 0.16], [x, -0.04, (Z0 + Z1) / 2], { r: 0.03 });
    k.at([x + TX[i]!, 0, TZ], { s: TS }, () => coolingTower(k, z, { hs: `cooling-tower:${i}` }));
  });

  /* ───────── air lane ───────── */
  const xa = LX[0];
  const rackX = xa - 0.45;
  // raised floor: tiles on pedestals; the right column is left open to show the cold plenum
  k.block(A, 'tileCold', [W - 0.3, 0.012, 3.95], [xa, 0, 1.12]);
  for (let ix = 0; ix < 4; ix++)
    for (let iz = 0; iz < 5; iz++) {
      const x = xa - 1.24 + ix * 0.82;
      const z = -0.46 + iz * 0.79;
      const cold = iz === 4 && ix < 2;
      if (ix < 3) {
        k.box(A, cold ? 'cold' : 'white', [0.8, 0.05, 0.77], [x, RF - 0.025, z], { hs: cold ? 'cold-aisle' : undefined });
        if (cold) for (let j = 0; j < 5; j++) k.box(A, 'coldD', [0.6, 0.01, 0.05], [x, RF + 0.002, z - 0.24 + j * 0.12]);
      }
      for (const s of ix === 3 ? [] : ix === 2 ? [-1, 1] : [-1]) k.block(A, 'steel', [0.06, RF - 0.05, 0.06], [x + s * 0.36, 0, z + 0.33]);
    }
  for (const z of [0.35, 1.35, 2.35]) k.arrow(A, 'arrowC', [xa + 1.24, 0.03, z], -Math.PI / 2, 0.55);
  k.at([rackX, RF, 1.4], {}, () => rack(k, A, { w: 1.1, d: 1.2, h: 2.15, rows: 9, sides: true, hs: 'racks:a' }));
  k.at([xa - 0.4, RF, -0.36], {}, () => crah(k, A, { w: 2.0, h: 2.05, d: 0.85, downflow: true, hs: 'crah' }));
  // the chiller stands lengthwise beside the tower: cold barrel to the right, hot barrel to the left
  const chx = xa + 1.0;
  k.at([chx, 0, -1.98], { ry: Math.PI / 2 }, () => chiller(k, A, 2.25, { hs: 'chiller' }));
  // chilled water (evaporator ↔ coil) and condenser water (condenser ↔ tower)
  k.pipe(A, 'pipeC', [[chx + 0.31, 0.46, -0.98], [chx + 0.31, 0.46, -0.3], [chx + 0.31, 1.75, -0.3], [xa + 0.56, 1.75, -0.3]], 0.075);
  k.pipe(A, 'pipeH', [[xa + 0.56, 2.15, -0.5], [chx + 0.02, 2.15, -0.5], [chx + 0.02, 1.5, -0.5], [chx + 0.02, 1.5, -1.35], [chx + 0.3, 1.5, -1.35], [chx + 0.3, 0.7, -1.35]], 0.075);
  k.pipe(A, 'pipeH', [[chx - 0.31, 0.46, -2.98], [chx - 0.31, 0.46, -3.2], [chx - 0.31, 1.05, -3.2], [chx - 0.31, 1.05, -2.6], [xa + 0.15, 1.05, -2.6]], 0.07, { fillet: 0.12 });
  k.pipe(A, 'pipeC', [[xa + 0.2, 0.2, -1.95], [chx - 0.31, 0.2, -1.95], [chx - 0.31, 0.3, -1.6]], 0.07);

  /* ───────── direct-to-chip lane ───────── */
  const xd = LX[1];
  const rx = xd - 0.55;
  const rz = 1.36;
  const RH = 2.4;
  for (const [px, pz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]] as const) k.block(D, 'navy', [0.08, RH, 0.08], [rx + px * 0.51, 0, rz + pz * 0.54], { hs: 'racks:d' });
  for (const y of [0.06, RH - 0.04]) k.box(D, 'navy', [1.1, 0.1, 1.16], [rx, y, rz], { hs: 'racks:d' });
  k.box(D, 'infra', [1.1, 0.06, 0.02], [rx, RH - 0.04, rz + 0.585]);
  const OUT = 4; // the tray that is pulled out
  for (let j = 0; j < 9; j++) {
    const y = 0.26 + j * 0.235;
    if (j === OUT || j === OUT + 1 || j === OUT - 1) continue;
    k.box(D, 'navy2', [0.92, 0.15, 1.08], [rx, y, rz]);
    k.box(D, j % 3 === 1 ? 'face2' : 'face', [0.92, 0.17, 0.03], [rx, y, rz + 0.555]);
    k.box(D, 'navy', [0.44, 0.045, 0.01], [rx - 0.12, y, rz + 0.574]);
    k.box(D, j === 7 ? 'ledOk' : 'led', [0.1, 0.05, 0.01], [rx + 0.34, y, rz + 0.574]);
  }
  const ty = 0.26 + OUT * 0.235;
  k.at([rx, ty, rz + 1.14], {}, () => computeTray(k, D));
  for (const s of [-1, 1]) k.box(D, 'steel', [0.03, 0.05, 1.5], [rx + s * 0.475, ty - 0.03, rz + 0.4]);
  // rear manifolds, and the loop to the CDU
  const mz = rz - 0.68;
  const cx = xd + 0.72;
  const cz = -0.45;
  k.at([cx, 0, cz], {}, () => cdu(k, D, { w: 1.2, h: 1.95, d: 0.9, hs: 'cdu:d' }));
  k.pipe(D, 'pipeC', [[cx - 0.3, 0.3, cz + 0.45], [cx - 0.3, 0.3, 0.42], [rx - 0.38, 0.3, 0.42], [rx - 0.38, 0.3, mz], [rx - 0.38, RH - 0.15, mz]], 0.065, { hs: 'cold-plate' });
  k.pipe(D, 'pipeH', [[rx + 0.38, RH - 0.15, mz], [rx + 0.38, 0.14, mz], [cx + 0.3, 0.14, mz], [cx + 0.3, 0.14, cz + 0.45]], 0.065, { hs: 'cold-plate' });
  k.pipe(D, 'pipeC', [[rx - 0.38, ty + 0.1, mz], [rx - 0.4, ty + 0.1, mz + 0.2], [rx - 0.4, ty + 0.1, rz + 0.62]], 0.03, { fillet: 0.08 });
  k.pipe(D, 'pipeH', [[rx + 0.4, ty + 0.1, rz + 0.62], [rx + 0.4, ty + 0.1, mz + 0.2], [rx + 0.38, ty + 0.1, mz]], 0.03, { fillet: 0.08 });
  // facility water (CDU ↔ tower), drawn for both liquid lanes
  const facility = (z: string, x: number, c: number) => {
    k.pipe(z, 'pipeH', [[c + 0.55, 1.0, cz], [x + 1.62, 1.0, cz], [x + 1.62, 1.0, TZ], [x + 0.6, 1.0, TZ]], 0.075);
    k.pipe(z, 'pipeC', [[x + 0.65, 0.2, TZ + 0.3], [x + 1.2, 0.2, TZ + 0.3], [x + 1.2, 0.2, cz - 0.42]], 0.075);
  };
  facility(D, xd, cx);
  person(k, D, [xd + 1.15, 0, 2.3], -1.2, 'glow');

  /* ───────── immersion lane ───────── */
  const xi = LX[2];
  const tz = 1.55;
  const TW = 2.7, TD = 1.55, TH = 1.3;
  k.block(I, 'navy', [TW + 0.1, 0.2, TD + 0.1], [xi, 0, tz], { r: 0.03, hs: 'immersion' });
  for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]] as const) k.block(I, 'navy', [0.08, TH - 0.1, 0.08], [xi + (sx * TW) / 2, 0.12, tz + (sz * TD) / 2], { hs: 'immersion' });
  for (const s of [-1, 1]) {
    k.box(I, 'white', [TW + 0.14, 0.09, 0.13], [xi, TH, tz + (s * TD) / 2], { r: 0.02, hs: 'immersion' });
    k.box(I, 'white', [0.13, 0.09, TD - 0.12], [xi + (s * TW) / 2, TH, tz], { r: 0.02 });
    k.box(I, 'glass', [TW - 0.08, TH - 0.24, 0.02], [xi, 0.74, tz + (s * TD) / 2]);
    k.box(I, 'glass', [0.02, TH - 0.24, TD - 0.08], [xi + (s * TW) / 2, 0.74, tz]);
  }
  k.block(I, 'glassC', [TW - 0.06, 0.86, TD - 0.06], [xi, 0.2, tz], { hs: 'immersion' });
  k.frame(I, 'lineC', [TW - 0.06, 0, TD - 0.06], [xi, 1.07, tz], false);
  for (let j = 0; j < 10; j++) {
    const x = xi - 1.08 + j * 0.24;
    k.block(I, 'pcb', [0.045, 0.88, 1.2], [x, 0.24, tz]);
    for (const dz of [-0.32, 0.08, 0.42]) k.box(I, 'chip', [0.05, 0.2, 0.2], [x + 0.045, 0.72, tz + dz]);
    k.box(I, 'face2', [0.13, 0.1, 1.24], [x, 1.16, tz], { r: 0.02 });
    k.box(I, 'navy', [0.05, 0.05, 0.42], [x, 1.235, tz], { r: 0.015 });
    k.box(I, j % 3 ? 'led' : 'ledOk', [0.05, 0.05, 0.01], [x, 1.16, tz + 0.625]);
  }
  // lid, folded open at the back
  k.at([xi - 0.52, TH + 0.05, tz - TD / 2 - 0.05], { rx: -0.32 }, () => {
    k.block(I, 'white', [1.75, 0.95, 0.07], [0, 0, 0], { r: 0.025 });
    k.box(I, 'infra', [1.45, 0.6, 0.02], [0, 0.5, 0.036]);
  });
  const ci = xi + 0.72;
  k.at([ci, 0, cz], {}, () => cdu(k, I, { w: 1.2, h: 1.95, d: 0.9, hs: 'cdu:i' }));
  k.pipe(I, 'pipeC', [[ci - 0.35, 0.36, cz + 0.45], [ci - 0.35, 0.36, 0.42], [xi - 0.8, 0.36, 0.42], [xi - 0.8, 0.36, tz - TD / 2]], 0.075);
  k.pipe(I, 'pipeH', [[xi + 1.05, 0.92, tz - TD / 2], [xi + 1.05, 0.92, cz + 0.45]], 0.075);
  facility(I, xi, ci);
  person(k, I, [xi - 1.15, 0, -0.35], 0.5, 'glow');

  /* ───────── PUE board (illustrative): a stacked bar per lane ───────── */
  // Bar = total facility power: IT (height IT = "1"), then cooling and distribution / other stacked above the dashed
  // "PUE = 1" line, so everything above the line is overhead (PUE − 1). Heights are 示意 (ordering only).
  const COOL = [0.42, 0.14, 0.06];
  const OTHER = [0.14, 0.1, 0.08];
  const IT = 2.2; // height of "1"
  const PZ = 4.75;
  const BW = 1.7;
  const BY = 0.0;
  const top = (i: number) => BY + IT * (1 + COOL[i]! + OTHER[i]!);
  k.box(U, 'base', [LX[2] * 2 + W, 0.24, 2.5], [0, -0.18, PZ], { r: 0.06 });
  k.box(U, 'roomChip', [LX[2] * 2 + W - 0.16, 0.08, 2.34], [0, -0.04, PZ], { r: 0.03 });
  for (let i = 0; i < 3; i++) {
    const x = LX[i]!;
    let y = BY;
    for (const [m, h] of [['chip', IT], ['cold', COOL[i]! * IT], ['glow', OTHER[i]! * IT]] as const) {
      k.block(U, m, [BW, h - 0.015, BW], [x, y, PZ], { r: 0.025, hs: `pue:${i}` });
      y += h;
    }
  }
  const yl = BY + IT;
  const zl = PZ + BW / 2 + 0.05;
  for (let x = -LX[2] - W / 2 + 0.1; x < LX[2] + W / 2 - 0.1; x += 0.3) k.box(U, 'mark', [0.18, 0.035, 0.02], [x + 0.09, yl, zl]);

  k.floor(0, 0, 10, -0.295);
  k.stepFor = { pue: 5 };
  k.build();

  /* ───────── flows in air and in the tank ───────── */
  const air: FlowDef[] = [];
  for (let j = 0; j < 6; j++) {
    const x = rackX - 0.32 + (j % 3) * 0.32;
    const dy = j * 0.27;
    air.push({
      pts: [[x + 0.1, RF + 0.3, -0.36], [x, 0.2, 0], [x, 0.2, 2.3], [x, RF + 0.2, 2.7], [x, RF + 0.4 + dy, 2.5], [x, RF + 0.35 + dy, 2.05], [x, RF + 0.4 + dy, 0.72], [x, RF + 1.3 + dy * 0.5, 0.45], [x, RF + 2.45, 0.25], [x, RF + 2.5, -0.15], [x, RF + 2.1, -0.36]],
      tone: ['cold', 'cold', 'cold', 'cold', 'cold', 'cold', 'hot', 'hot', 'hot', 'hot', 'hot'],
      offset: j / 6,
    });
  }
  k.flow('air', air, { count: 300, min: 70, size: [0.095, 0.1], speed: 0.6, zone: A, seed: 21 });
  const imm: FlowDef[] = [];
  for (let j = 0; j < 9; j++) {
    const gx = xi - 0.96 + j * 0.24;
    imm.push({
      pts: [[xi - 0.8, 0.36, tz - 0.7], [gx, 0.3, tz - 0.3], [gx, 0.32, tz + 0.45], [gx, 0.7, tz + 0.66], [gx, 0.98, tz + 0.4], [gx, 0.98, tz - 0.3], [xi + 1.0, 0.92, tz - 0.7]],
      tone: ['cold', 'cold', 'cold', 'hot', 'hot', 'hot', 'hot'],
      offset: j / 9,
    });
  }
  k.flow('imm', imm, { count: 260, min: 70, size: [0.075, 0.085], speed: 0.35, zone: I, seed: 25 });

  /* ───────── labels ───────── */
  const L = (t: string, p: V3, o: Parameters<Kit['label']>[2]) => k.label(t, p, o);
  // Portrait stages turn the layout −90°: servers on the left, towers on the right, lanes stacked top → bottom.
  type Spec = Partial<LabelSpec>;
  const orient: { h: LabelHandle; land: Spec; port: Spec }[] = [];
  const O = (t: string, p: V3, o: NonNullable<Parameters<Kit['label']>[2]>, port: Spec) =>
    orient.push({ h: L(t, p, o), land: { position: p, align: o.align ?? 'center', offset: o.offset ?? [0, 0] }, port: { offset: [0, 0], ...port } });
  (['氣冷', '直接液冷', '浸沒式冷卻'] as const).forEach((t, i) => {
    const o = { align: 'below', kind: 'strong', priority: 34, ...(i === 2 ? { short: '浸沒式' } : {}) } as const;
    O(t, [LX[i]!, -0.1, Z0], { ...o, groups: ['lanes'] }, { position: [LX[i]! + W / 2 - 0.5, -0.1, Z0], align: 'below' });
    L(t, [LX[i]!, -0.1, PZ + 1.25], { ...o, zone: U, groups: ['pue'] });
  });
  L('高架地板', [xa - W / 2, RF, 1.9], { align: 'left', kind: 'tag', priority: 8, zone: A, swatch: 'cold', groups: ['lanes'] });
  L('空調箱（CRAH）', [xa - 1.4, RF + 1.95, -0.3], { align: 'left', priority: 18, hotspot: 'crah', zone: A, groups: ['lanes'], short: '空調箱' });
  L('冰水主機', [chx + 0.2, 1.35, -2.4], { align: 'above', offset: [16, -4], priority: 18, hotspot: 'chiller', zone: A, groups: ['lanes'] });
  L('冷卻水塔', [xa + TX[0] + 0.4, 3.0, TZ], { align: 'right', priority: 17, hotspot: 'cooling-tower', zone: A, groups: ['lanes'] });
  L('水冷板', [rx - 0.47, ty, rz + 1.6], { align: 'left', priority: 22, hotspot: 'cold-plate', zone: D, swatch: 'cold', groups: ['lanes'] });
  L('CDU', [cx, 1.95, cz], { align: 'center', priority: 20, hotspot: 'cdu', zone: D, groups: ['lanes'] });
  L('浸沒槽', [xi + TW / 2, 0.9, tz + 0.5], { align: 'right', priority: 20, hotspot: 'immersion', zone: I, swatch: 'cold', groups: ['lanes'] });
  O('① 晶片→水冷板', [rx - 0.47, ty, rz + 1.6], { align: 'left', priority: 30, hotspot: 'cold-plate', zone: D, swatch: 'hot', groups: ['loop'], short: '① 水冷板' }, { position: [rx - 0.2, 0, rz + 1.5], align: 'below' });
  L('② 分歧管', [rx - 0.42, RH - 0.5, mz], { align: 'left', priority: 28, hotspot: 'cold-plate', zone: D, swatch: 'cold', groups: ['loop'] });
  L('③ CDU 熱交換', [cx + 0.62, 0.62, cz + 0.45], { align: 'right', offset: [18, 0], priority: 28, hotspot: 'cdu', zone: D, groups: ['loop'], short: '③ CDU' });
  L('④ 設施冷卻水', [xd + 1.66, 1.0, -1.7], { align: 'right', priority: 26, zone: D, swatch: 'cold', groups: ['loop'], short: '④ 冷卻水' });
  L('⑤ 冷卻水塔', [xd - 0.95, 1.2, TZ], { align: 'left', priority: 26, hotspot: 'cooling-tower', zone: D, groups: ['loop'] });
  L('PUE＝設施總用電 ÷ IT 用電', [0, top(0) + 0.5, PZ], { align: 'above', kind: 'strong', priority: 32, hotspot: 'pue', zone: U, groups: ['pue'], short: 'PUE＝總用電 ÷ IT 用電' });
  ['PUE 較高', 'PUE 較低', '更接近 1'].forEach((t, i) => L(t, [LX[i]!, top(i), PZ], { align: 'above', priority: 24 - i, zone: U, groups: ['pue'] }));
  L('PUE＝1', [LX[2] + W / 2 - 0.35, yl, zl], { align: 'above', kind: 'tag', priority: 22, zone: U, groups: ['pue'] });
  (['chip', 'cold', 'glow'] as const).forEach((sw, i) => {
    const y = [IT * 0.5, IT * (1 + COOL[0]! / 2), IT * (1 + COOL[0]! + OTHER[0]! / 2)][i]!;
    const p: V3 = [LX[0] - BW / 2, y, PZ + BW / 2];
    // portrait: no room beside the bars, so the key stands below the board
    const port: Spec = { position: [LX[1], -0.1, PZ + 1.25], align: 'below', offset: [0, 40 + i * 31] };
    O(['IT 設備用電（＝1）', '冷卻用電', '配電損耗等'][i]!, p, { align: 'left', kind: 'tag', priority: 25, zone: U, swatch: sw, groups: ['pue'], ...(i === 0 ? { short: 'IT 用電（＝1）' } : {}) }, port);
  });

  /* ───────── steps ───────── */
  const LOOP: CameraPose = { position: [5.21, 8.94, 12.3], target: [-0.61, 0.33, -0.18] };
  const PUE: CameraPose = { position: [2.45, 6.54, 22.86], target: [-0.44, 1.59, 4.62] };
  const PUE_P: CameraPose = { position: [-34.49, 15.66, 4], target: [-4.24, 2.06, -0.25] };
  const LOOP_P: CameraPose = { position: [-16.14, 11.85, 4.37], target: [0.39, 0.31, -0.06] };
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
      if (step === 4) return { pose: portrait ? k.exact(LOOP_P) : LOOP, dim: { [A]: 0.88, [I]: 0.88 }, hide: [U], flows: ['air', 'imm'], labels: ['loop'] };
      if (step === 5) return { pose: portrait ? k.exact(PUE_P) : PUE, dim: { [A]: 0.85, [D]: 0.85, [I]: 0.85 }, flows: [], labels: ['pue'] };
      return { pose: null, hide: [U], labels: ['lanes'] };
    },
  };
}

/** A pulled-out compute tray: four GPUs under cold plates, hoses, memory and network cages. */
function computeTray(k: Kit, z: string): void {
  const hs = 'cold-plate';
  k.box(z, 'steel', [0.94, 0.05, 1.16], [0, -0.02, 0], { hs });
  k.box(z, 'pcb', [0.88, 0.02, 1.1], [0, 0.012, 0], { hs });
  k.box(z, 'face', [0.94, 0.14, 0.03], [0, 0.03, 0.59]);
  k.box(z, 'led', [0.1, 0.04, 0.01], [0.34, 0.04, 0.609]);
  for (const gz of [-0.3, 0.12]) {
    for (const s of [-1, 1]) {
      k.box(z, 'chip', [0.33, 0.03, 0.33], [s * 0.19, 0.035, gz]);
      k.box(z, 'cold', [0.28, 0.07, 0.28], [s * 0.19, 0.085, gz], { r: 0.02, hs });
      for (const n of [-1, 1]) k.cyl(z, 'white', 0.028, 0.05, [s * 0.19 + n * 0.08, 0.14, gz], { seg: 10 });
    }
    k.pipe(z, 'pipeC', [[-0.4, 0.1, -0.56], [-0.4, 0.1, gz], [-0.4, 0.17, gz], [-0.27, 0.17, gz]], 0.026, { fillet: 0.05, radial: 8 });
    k.pipe(z, 'pipeH', [[-0.11, 0.17, gz], [0.11, 0.17, gz]], 0.026, { radial: 8 });
    k.pipe(z, 'pipeH', [[0.27, 0.17, gz], [0.4, 0.17, gz], [0.4, 0.1, gz], [0.4, 0.1, -0.56]], 0.026, { fillet: 0.05, radial: 8 });
  }
  for (let i = 0; i < 6; i++) k.box(z, i % 2 ? 'navy' : 'chipL', [0.05, 0.09, 0.2], [-0.32 + i * 0.128, 0.065, 0.43]);
}
