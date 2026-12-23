/**
 * cowos — variant `soic`: micro-bump joint vs SoIC hybrid bonding, side by side.
 *
 * Each demonstrator is a pair of stacked dies cut flat at the front, so the joint shows in section. The top
 * die swings open like a book cover (slider 掀開, 0 = bonded), which puts both bonding faces in view.
 * Left: copper pads below, copper pillars with solder caps above; bonded, a gap remains and is filled with
 * underfill. Right: both faces are a dielectric layer with flush copper pads at a quarter of the pitch (16×
 * the pads in the same area, 示意); bonded, the faces touch, with no bumps and no gap.
 * Portrait stages place the two demonstrators front/back instead of left/right.
 */
import {
  BoxGeometry,
  CapsuleGeometry,
  Color,
  CylinderGeometry,
  Group,
  InstancedMesh,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PlaneGeometry,
  type BufferGeometry,
  type Material,
  type Texture,
} from 'three';
import { addStudioLights } from '../../core/lights';
import type { CameraPose, CardContent, Palette, SceneContext, SceneInstance } from '../../core/types';
import { PathFlow } from '../../kit/PathFlow';
import { Callouts, Looks, buildFloor, dampRim, exact, isCompact, orbit, pan, partColors, pickProxy, plate, setMatrix, smooth, type CalloutSpec } from './common';
import { CARDS, switchVariant, takePending } from './content';
import { paintGpu, paintSection, skin } from './textures';
import { createPanel } from './ui';

const BOT = { w: 3.5, h: 0.72, d: 2.6 };
const TOP = { w: 3.04, h: 0.6, d: 2.3 };
/** The common cut plane at the front. */
const ZF = BOT.d / 2;
const P = 0.36; // micro-bump pitch (示意)
const NX = 8;
const NZ = 6;
const SUB = 4; // hybrid-bond pitch = P / SUB
const PAD = { r: 0.105, h: 0.035 };
const PILLAR = { r: 0.092, h: 0.17 };
const CAP = { r: 0.102, h: 0.13 };
const DIEL = 0.08;
const PADB = (P / SUB) * 0.58;
const SEP = 2.0; // demonstrator offset from the centre (x in landscape)
const SEP_Z = 3.05; // … and in portrait (z)
const OPEN_DEG = 112;
const DEFAULT_E = 0.92;
/** Step 接合之後: seen low from the front, so the stand-off gap (or its absence) reads. */
const POSE_BONDED = orbit([0, 0.78, 0.4], 0, 11, 8.2);
const POSE_BONDED_PORTRAIT = orbit([0, 0.3, 0.5], 12, 32, 14.8, 38);

const GAP_A = PAD.h + PILLAR.h + CAP.h - 0.03; // bonded micro-bump stand-off
const GAP_B = DIEL * 2; // one bonding layer on each face

export function buildSoic(ctx: SceneContext): SceneInstance {
  const { scene, materials, hotspots } = ctx;
  const root = new Group();
  root.name = 'cowos-soic';
  scene.add(root);
  const lights = addStudioLights(scene, ctx.palette);
  const looks = new Looks(ctx);
  const floor = buildFloor(ctx, 8.5, 0.5);
  root.add(floor.group);

  const track = <T extends { dispose(): void }>(m: T) => ctx.track(m);
  const lit = (hot: string, color: (p: Palette) => Color, roughness: number, metalness: number, map?: Texture) => {
    const m = new MeshStandardMaterial({ roughness, metalness });
    if (map) m.map = map;
    return looks.add(m, 'all', hot, color);
  };
  const inst = (geo: BufferGeometry, mat: Material, n: number, parent: Group) => {
    const m = new InstancedMesh(geo, mat, n);
    track({ dispose: () => m.dispose() });
    parent.add(m);
    return m;
  };
  const white = () => new Color(1, 1, 1);
  const unitBox = track(new BoxGeometry(1, 1, 1));

  /* ───── dies (shared by both demonstrators) ───── */
  const botBulk = (p: Palette) => partColors(p).silicon.lerp(p.seg['servers-systems'], 0.22);
  const topBulk = (p: Palette) => partColors(p).silicon.lerp(p.seg['ai-accelerators'], 0.5);
  const lidSkin = skin(ctx, 1024, 776, paintGpu);
  const botSection = skin(ctx, 1400, 280, paintSection(botBulk, (p) => p.seg['servers-systems'], { count: NX, span: NX * P, width: BOT.w - 0.03, flip: false }));
  const topSection = skin(ctx, 1216, 240, paintSection(topBulk, (p) => p.seg['ai-accelerators'].clone().lerp(white(), 0.3), { count: NX, span: NX * P, width: TOP.w - 0.03, flip: true }));
  const botMat = lit('none', botBulk, 0.4, 0.2);
  const botFrontMat = lit('none', white, 0.5, 0.1, botSection.tex);
  const topFrontMat = lit('none', white, 0.5, 0.1, topSection.tex);
  const lidMat = lit('none', white, 0.4, 0.2, lidSkin.tex);
  const botGeo = track(plate(BOT.w, BOT.d, BOT.h, 0.04, 0.012));
  const topGeo = track(plate(TOP.w, TOP.d, TOP.h, 0.04, 0.012));
  const botFrontGeo = track(new PlaneGeometry(BOT.w - 0.03, BOT.h - 0.03));
  const topFrontGeo = track(new PlaneGeometry(TOP.w - 0.03, TOP.h - 0.03));

  // Joint grid: the front row sits at the cut plane on both sides.
  const cells: [number, number][] = [];
  for (let i = 0; i < NX; i++) for (let j = 0; j < NZ; j++) cells.push([(i - (NX - 1) / 2) * P, ZF - P / 2 - j * P]);
  const shift = P / 2 - ((SUB - 1) / 2) * (P / SUB) - PADB / 2 + 0.004;
  const fine: [number, number][] = [];
  for (const [cx, cz] of cells)
    for (let k = 0; k < SUB; k++) for (let l = 0; l < SUB; l++) fine.push([cx + (k - (SUB - 1) / 2) * (P / SUB), cz + (l - (SUB - 1) / 2) * (P / SUB) + shift]);

  interface Demo {
    g: Group;
    lid: Group;
    /** Height of the lid's bonding face when closed. */
    y: number;
    gap: number;
  }
  /** Bottom die, and a top die hanging from a hinge along its back edge. */
  const demo = (name: string, gap: number): Demo => {
    const g = new Group();
    g.name = name;
    const front = new Mesh(botFrontGeo, botFrontMat);
    front.position.set(0, BOT.h / 2, ZF + 0.003);
    g.add(new Mesh(botGeo, botMat), front);
    const lid = new Group();
    lid.position.z = ZF - TOP.d;
    const die = new Group();
    die.position.z = TOP.d / 2; // lid space: the hinge is the origin, the die reaches toward the camera
    const lidFront = new Mesh(topFrontGeo, topFrontMat);
    lidFront.position.set(0, TOP.h / 2, TOP.d / 2 + 0.003);
    die.add(new Mesh(topGeo, lidMat), lidFront);
    lid.add(die);
    g.add(lid);
    root.add(g);
    return { g, lid, y: BOT.h + gap, gap };
  };
  /** z in lid space of a joint at world z. */
  const lidZ = (z: number) => z - (ZF - TOP.d);

  /* ───── A: micro-bumps ───── */
  const A = demo('micro-bump-joint', GAP_A);
  const faceA = (p: Palette) => partColors(p).silicon.lerp(p.seg['networking-optics'], 0.55);
  const faceAMat = lit('micro-bumps', faceA, 0.45, 0.15);
  const copperA = lit('micro-bumps', (p) => partColors(p).copper, 0.3, 0.4);
  const solderA = lit('micro-bumps', (p) => partColors(p).solder, 0.26, 0.6);
  const face = (mat: Material, h: number, y: number, parent: Group, z: number) => {
    const m = new Mesh(unitBox, mat);
    m.scale.set(TOP.w - 0.04, h, TOP.d - 0.02);
    m.position.set(0, y, z);
    parent.add(m);
    return m;
  };
  const zMid = ZF - TOP.d / 2;
  face(faceAMat, 0.02, BOT.h + 0.004, A.g, zMid);
  face(faceAMat, 0.02, -0.004, A.lid, TOP.d / 2);
  const padsA = inst(track(new CylinderGeometry(PAD.r, PAD.r, PAD.h, 20)), copperA, cells.length, A.g);
  const pillars = inst(track(new CylinderGeometry(PILLAR.r, PILLAR.r, PILLAR.h, 20, 1, true)), copperA, cells.length, A.lid);
  const caps = inst(track(new CapsuleGeometry(CAP.r, 0.02, 5, 18)), solderA, cells.length, A.lid);
  cells.forEach(([x, z], i) => {
    setMatrix(padsA, i, x, BOT.h + 0.012 + PAD.h / 2, z, 1, 1, 1);
    setMatrix(pillars, i, x, -0.012 - PILLAR.h / 2, lidZ(z), 1, 1, 1);
    setMatrix(caps, i, x, -0.012 - PILLAR.h - CAP.h / 2 + 0.012, lidZ(z), 1, (CAP.h + 0.02) / (2 * CAP.r + 0.02), 1);
  });
  // Underfill: cut through the middle of the first row, so those joints stand out in front of it.
  const fillMat = lit('micro-bumps', (p) => partColors(p).underfill, 0.55, 0);
  const fill = new Mesh(unitBox, fillMat);
  const fillD = TOP.d - P / 2;
  fill.scale.set(TOP.w - 0.02, GAP_A - 0.026, fillD);
  fill.position.set(0, BOT.h + GAP_A / 2, ZF - TOP.d + fillD / 2);
  A.g.add(fill);

  /* ───── B: hybrid bonding ───── */
  const B = demo('hybrid-bond', GAP_B);
  const dielMat = lit('hybrid-bonding', (p) => partColors(p).dielectric, 0.4, 0);
  const copperB = lit('hybrid-bonding', (p) => partColors(p).copper, 0.3, 0.35);
  face(dielMat, DIEL, BOT.h + DIEL / 2, B.g, zMid);
  face(dielMat, DIEL, -DIEL / 2, B.lid, TOP.d / 2);
  const padsBot = inst(unitBox, copperB, fine.length, B.g);
  const padsTop = inst(unitBox, copperB, fine.length, B.lid);
  // Flush with the dielectric, a hair proud on the visible faces only.
  fine.forEach(([x, z], i) => {
    setMatrix(padsBot, i, x, BOT.h + DIEL / 2 + 0.003, z - 0.006, PADB, DIEL + 0.002, PADB);
    setMatrix(padsTop, i, x, -DIEL / 2 - 0.003, lidZ(z) - 0.006, PADB, DIEL + 0.002, PADB);
  });

  /* ───── pitch marks: extension lines and a bar on the cut face, like an engineering drawing ───── */
  const dimMat = materials.basic((p) => partColors(p).solder.lerp(white(), 0.6));
  const dims = [A, B].map((d, n) => {
    const m = inst(unitBox, dimMat, 3, d.g);
    const half = n === 0 ? P / 2 : P / SUB / 2;
    const t = 0.02;
    const y0 = BOT.h * 0.38;
    const y1 = BOT.h - 0.012;
    setMatrix(m, 0, 0, y0, ZF + 0.016, half * 2, t, t);
    setMatrix(m, 1, -half, (y0 + y1) / 2 - 0.02, ZF + 0.016, t, y1 - y0 + 0.04, t);
    setMatrix(m, 2, half, (y0 + y1) / 2 - 0.02, ZF + 0.016, t, y1 - y0 + 0.04, t);
    return m;
  });
  void dims;

  /* ───── signals crossing the bonded joint, along the cut face ───── */
  const mkFlow = (xs: number[], y0: number, y1: number, seed: number, g: Group) => {
    const f = track(
      new PathFlow({
        paths: xs.map((x, i) => {
          const a = [x, y0, ZF + 0.04] as const;
          const b = [x, y1, ZF + 0.04] as const;
          return { points: i % 2 ? [a, b] : [b, a] };
        }),
        count: xs.length * 8,
        size: 0.062,
        sizeVariance: 0.1,
        speed: 0.3,
        speedVariance: 0.12,
        smooth: false,
        fadeEnds: 0.2,
        theme: ctx.theme,
        seed,
      }),
    );
    g.add(f.object);
    return f;
  };
  const rowX = cells.filter((_, i) => i % (NZ * 2) === 0).map(([x]) => x);
  const flowA = mkFlow(rowX, BOT.h - 0.3, BOT.h + GAP_A + 0.26, 21, A.g);
  const flowB = mkFlow(rowX.map((x) => x + P / SUB / 2), BOT.h - 0.3, BOT.h + GAP_B + 0.26, 22, B.g);

  /* ───── pick proxies ───── */
  const proxyMat = track(new MeshBasicMaterial());
  const mkProxy = (g: Group) => {
    const m = pickProxy(new Mesh(unitBox, proxyMat));
    m.scale.set(BOT.w, 1.6, BOT.d);
    m.position.y = 0.8;
    g.add(m);
    return m;
  };
  const proxyA = mkProxy(A.g);
  const proxyB = mkProxy(B.g);

  /* ───── call-outs ───── */
  const tags = new Callouts(ctx, 10);
  root.add(tags.lines);
  const add = (id: string, g: Group, text: string, hotspot: string, strong: boolean, priority: number) =>
    tags.add(id, g, { text, hotspot, ...(strong ? { kind: 'strong' as const } : {}), from: [0, 0, 0], to: [0, 0, 0] }, priority);
  add('titleA', A.g, '微凸塊接合', 'micro-bumps', true, 40);
  add('titleB', B.g, 'SoIC 混合鍵合', 'hybrid-bonding', true, 40);
  add('pitchA', A.g, '間距 P', 'micro-bumps', false, 32);
  add('pitchB', B.g, '間距 P/4，接點 ×16（示意）', 'hybrid-bonding', false, 32);
  add('bump', A.g, '銅柱＋焊錫', 'micro-bumps', false, 24);
  add('pads', B.g, '銅接點＋介電層', 'hybrid-bonding', false, 24);
  add('fill', A.g, '間隙灌底部填充膠', 'micro-bumps', false, 24);
  add('flush', B.g, '直接貼合，沒有間隙', 'hybrid-bonding', false, 24);
  ctx.labels.setMax(14);

  /* ───── state / layout ───── */
  let explode = DEFAULT_E;
  let portrait = ctx.size.portrait;
  let compact = isCompact(ctx);
  let bondedStep = false;
  let shown = '';

  const set = (id: string, from: CalloutSpec['from'], to: CalloutSpec['to'], align: NonNullable<CalloutSpec['align']>, offset: readonly [number, number]) =>
    tags.set(id, { from, to, align, offset });
  const layout = () => {
    if (portrait) {
      A.g.position.set(-0.25, 0, -SEP_Z);
      B.g.position.set(0.25, 0, SEP_Z);
    } else {
      A.g.position.set(-SEP, 0, 0);
      B.g.position.set(SEP, 0, 0);
    }
    root.updateMatrixWorld(true);
  };

  const apply = () => {
    const a = (explode * OPEN_DEG * Math.PI) / 180;
    for (const d of [A, B]) {
      // Past 90° the lid's back edge would dip into the bottom die: rest it on that die instead.
      const rest = Math.max(0, -Math.cos(a) * TOP.h - d.gap + 0.012);
      d.lid.position.y = d.y + rest;
      d.lid.rotation.x = -a;
    }
    const bonded = 1 - smooth(0.01, 0.1, explode);
    fill.visible = bonded > 0.5;
    for (const f of [flowA, flowB]) {
      f.setOpacity(bonded);
      f.object.visible = bonded > 0.01;
    }
    // Labels stand clear of the lids: above them when open, above the closed stack when bonded.
    const lidTop = (d: Demo): readonly [number, number, number] => {
      const s = Math.sin(a) * TOP.d;
      return [0, d.lid.position.y + Math.max(s, TOP.h) + 0.02, d.lid.position.z + Math.cos(a) * TOP.d];
    };
    for (const [id, d] of [['titleA', A], ['titleB', B]] as const) {
      const t = explode > 0.3 ? lidTop(d) : ([0, d.y + TOP.h, ZF - TOP.d] as const);
      set(id, t, t, 'above', [0, portrait ? -4 : 0]);
    }
    // Portrait: the front pair would put its title over the back one, so it goes under its own front edge.
    if (portrait) set('titleB', [0, BOT.h * 0.38, ZF + 0.02], [0, -0.1, ZF + 0.35], 'below', [0, -7]);
    const mode = `${bonded > 0.5 ? 'bonded' : 'open'}${portrait}`;
    if (mode !== shown) {
      shown = mode;
      const yBar = BOT.h * 0.38;
      for (const id of ['pitchA', 'pitchB']) set(id, [0, yBar, ZF + 0.02], [0, -0.12, ZF + 0.3], 'below', [0, -7]);
      const yj = (d: Demo) => BOT.h + d.gap / 2;
      if (bonded > 0.5) {
        set('fill', [-TOP.w / 2, yj(A), ZF - 0.1], [-BOT.w / 2 - 0.05, BOT.h + 1.3, ZF - 0.6], 'above', [34, 7]);
        set('flush', [TOP.w / 2, yj(B), ZF - 0.1], [BOT.w / 2 + 0.05, BOT.h + 1.3, ZF - 0.6], 'above', [-44, 7]);
      } else {
        // Beside the open lids, half-way up.
        const y = BOT.h + 1.35;
        const z = ZF - TOP.d - 0.2;
        set('bump', [-TOP.w / 2, y, z], [-TOP.w / 2 - 0.3, y, z], 'left', [6, 0]);
        set('pads', [TOP.w / 2, y, z], [TOP.w / 2 + 0.3, y, z], 'right', [-6, 0]);
      }
      tags.set('titleA', { text: portrait ? '微凸塊接合，間距 P' : '微凸塊接合' });
      tags.set('titleB', { text: portrait ? 'SoIC 混合鍵合，間距 P/4' : 'SoIC 混合鍵合' });
      const extra = bonded > 0.5 ? ['fill', 'flush'] : ['bump', 'pads'];
      tags.show(['titleA', 'titleB', ...(portrait ? [] : ['pitchA', 'pitchB', ...extra])]);
    }
    panel.setValue(explode);
    root.updateMatrixWorld(true);
    ctx.invalidate();
  };

  // Camera tweens do not cancel each other: keep ours so a newer move (or a resize) replaces it.
  let camTween: { cancel(): void } | null = null;
  const moveCamera = (opts?: { duration: number }) => {
    const base: CameraPose = !bondedStep ? ctx.homePose : portrait ? POSE_BONDED_PORTRAIT : POSE_BONDED;
    const pose = compact ? pan(base, 0, bondedStep ? 0.05 : 0.04) : exact(ctx, base);
    camTween?.cancel();
    camTween = ctx.setPose(pose, opts);
  };
  let tw: { cancel(): void } | null = null;
  const animateTo = (to: number) => {
    tw?.cancel();
    const from = explode;
    tw = ctx.tween.run(
      (k) => {
        explode = from + (to - from) * k;
        apply();
      },
      { duration: 1000, ease: 'cubicInOut' },
    );
  };

  const panel = createPanel({
    stage: ctx.stage,
    signal: ctx.signal,
    label: '掀開',
    aria: '上層晶粒掀開程度（0 為完成接合）',
    groupLabel: '晶粒接合控制',
    valueText: (x) => (x < 0.03 ? '已接合' : `掀開 ${Math.round(x * 100)}%`),
    value: explode,
    onInput: (x) => {
      tw?.cancel();
      explode = x;
      apply();
    },
  });

  /* ───── palette ───── */
  const applyPalette = (p: Palette) => {
    const c = partColors(p);
    lights.apply(p);
    dampRim(lights);
    floor.apply(p);
    for (const s of [lidSkin, botSection, topSection]) s.paint(p);
    for (const f of [flowA, flowB]) {
      f.recolor(() => c.data);
      f.setTheme('light'); // solid dots on both themes: they run over lit parts, where a glow bleaches to white
    }
    looks.paint();
    apply();
  };

  /* ───── hotspots ───── */
  const cardFor = (id: string): CardContent | null => {
    const c = CARDS[id];
    if (!c) return null;
    const out: CardContent = { title: c.title, body: c.body };
    if (c.subtitle) out.subtitle = c.subtitle;
    if (c.items) out.items = c.items;
    if (c.href) out.href = c.href;
    if (c.linkLabel) out.linkLabel = c.linkLabel;
    if (c.swatch) out.swatch = ctx.palette.css[c.swatch] ?? '';
    return out;
  };
  for (const [id, object, anchor] of [['micro-bumps', proxyA, A.g], ['hybrid-bonding', proxyB, B.g]] as const)
    hotspots.register(id, { object, anchor, card: () => cardFor(id), onHighlight: (on) => looks.heat(id, on) });
  // Package parts live in the `cowos` variant: picking them from the list switches over and focuses.
  for (const id of ['logic-die', 'hbm-stack', 'interposer', 'tsv', 'lsi-bridge', 'c4-bumps', 'substrate', 'reticle-limit'])
    hotspots.register(id, {
      card: () => cardFor(id),
      onSelect: () => {
        switchVariant(ctx, 'cowos', id);
        return true;
      },
    });

  layout();
  applyPalette(ctx.palette);
  flowA.setReduced(!ctx.animate);
  flowB.setReduced(!ctx.animate);
  const pending = takePending();
  let pendingTimer = 0;

  return {
    update(_dt, t) {
      flowA.update(t);
      flowB.update(t);
      return tags.update();
    },
    setStep(_i, step) {
      bondedStep = step?.id === 'bonded';
      animateTo(bondedStep ? 0 : DEFAULT_E);
      moveCamera();
      if (pending && !pendingTimer)
        pendingTimer = window.setTimeout(() => {
          hotspots.focus(pending, 'command');
          hotspots.select(pending, 'command');
        }, 0);
    },
    onMotion(animate) {
      flowA.setReduced(!animate);
      flowB.setReduced(!animate);
    },
    onPalette(p) {
      applyPalette(p);
    },
    onResize(size) {
      if (size.portrait === portrait && isCompact(ctx) === compact) return;
      portrait = size.portrait;
      compact = isCompact(ctx);
      layout();
      apply();
      moveCamera({ duration: 0 });
    },
    dispose() {
      clearTimeout(pendingTimer);
      tw?.cancel();
      camTween?.cancel();
      looks.dispose();
      panel.remove();
      root.removeFromParent();
    },
  };
}
