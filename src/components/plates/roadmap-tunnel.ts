// Data and geometry of the roadmap (art/roadmap-tunnel.astro). Runs at build time only.
//
// A building under construction, seen in section: four floors are the four kinds of trend, every block is one
// milestone. Left of the lift shaft (now) each column is a quarter and the blocks are solid; right of it each column
// is a year and the blocks are hollow (announced) or dashed (guesses). Flags name a few hand-picked milestones; their
// date and status always come from the data, and a flag that no longer matches a milestone is left out.
import { buildTrendsSceneData, type TrendSceneDatum, type TrendSceneStatus } from '../../lib/scene-data/trends';
import { DATA_DATE } from '../../lib/seo';
import { CATEGORY_META, getTrendViews, TREND_CATEGORIES, type TrendCategory } from '../trend/trend-meta';
import { ci, pa, r, times } from './draw';

export type Status = TrendSceneStatus;
const FROM = 2024;
const TO = 2031;
const f = (n: number) => String(Math.round(n * 10) / 10);
const sum = (ns: readonly number[]) => ns.reduce((a, b) => a + b, 0);

// ── the flags: [trend id, date, part of the label, short name, steps], most important first ──
type Pick = readonly [id: string, date: string, find: string, name: string, show?: string];
const TOPICS: Record<TrendCategory, string> = {
  hardware: '製程、封裝、記憶體、互連、機櫃、散熱與供電',
  software: '推理模型、Agent、開放權重與世界模型',
  market: '資本支出、融資、推論需求、營收化與電力',
  policy: '出口管制、各國法規、主權 AI 與在地影響',
};
const PICKS: Record<TrendCategory, readonly Pick[]> = {
  hardware: [
    ['gpu-roadmap-rubin-feynman', '2024-03', 'Blackwell', '輝達發表 Blackwell'],
    ['rack-scale-systems', '2026-08', 'Vera Rubin 全面量產', 'Vera Rubin 全面量產'],
    ['hbm4-custom-base-die', '2025-04', 'JEDEC', 'HBM4 標準發布'],
    ['process-roadmap-2nm-and-beyond', '2027', 'A16', '台積電 A16 量產', '0 3'],
    ['gpu-roadmap-rubin-feynman', '2028', 'Feynman 世代', '輝達 Feynman', '0 3'],
    ['process-roadmap-2nm-and-beyond', '2030', 'High-NA', 'High-NA EUV', '3'],
    ['space-data-centers', '2031', '百 kW', '百 kW 級運算衛星', '0 4'],
    ['cowos-capacity-panel-level', '2028', 'CoPoS', 'CoPoS 封裝量產', '4'],
    ['liquid-cooling-mainstream', '2030', '微流道', '晶片內微流道冷卻', '4'],
  ],
  software: [
    ['open-weights-race', '2025-01', 'DeepSeek-R1', 'DeepSeek-R1 釋出'],
    ['long-context-memory', '2024-02', '100 萬 Token', '百萬 Token 上下文'],
    ['agentic-ai-standards', '2026-03', 'A2A', 'A2A 協定 1.0 發布'],
    ['frontier-cyber-capabilities', '2027', '後量子密碼', 'AI 廠商換後量子密碼', '0 3'],
    ['ai-coding', '2028', '75%', '75% 工程師用 AI', '0 3'],
    ['long-context-memory', '2030', '無限', '無限長上下文', '0 4'],
    ['open-weights-race', '2027', '封閉旗艦', '開放模型追上 2026 旗艦', '4'],
    ['reasoning-test-time-compute', '2028', '一週', 'Agent 連做一週', '4'],
  ],
  market: [
    ['ai-ipo-wave', '2026-11', 'Anthropic', 'Anthropic 上市'],
    ['nuclear-smr-for-ai', '2024-09', '三哩島', '三哩島核電重啟簽約'],
    ['physical-ai-commercialization', '2025-06', 'Robotaxi', 'Robotaxi 上路'],
    ['physical-ai-commercialization', '2027', '東京', 'Waymo 前進東京', '0 3'],
    ['nuclear-smr-for-ai', '2028', 'Helion Orion', '核融合開始供電', '0 3'],
    ['nuclear-smr-for-ai', '2030', 'SMR', '首批 SMR 上線', '3'],
    ['power-bottleneck-onsite-generation', '2030', '離網', '1/3 機房離網', '0 4'],
    ['ai-ipo-wave', '2027', 'OpenAI', 'OpenAI 可能上市', '4'],
    ['nuclear-smr-for-ai', '2028', '核三', '核三廠恢復發電', '4'],
  ],
  policy: [
    ['ai-regulation-global', '2024-08-01', '歐盟 AI 法', '歐盟 AI 法生效'],
    ['taiwan-ai-policy', '2026-01-14', '基本法', '台灣 AI 基本法施行'],
    ['export-controls-us-china', '2025-04', 'H20', 'H20 出口受限'],
    ['ai-regulation-global', '2027-12-02', '附件三', '歐盟高風險規則', '0 3'],
    ['taiwan-ai-policy', '2028-01', '基本法', '台灣修法期限', '0 3'],
    ['export-controls-us-china', '2027', '遠端存取規則', '遠端存取規則定案', '4'],
    ['datacenter-local-impact', '2030', '台灣資料中心', '台灣機房 +1 GW', '0 4'],
    ['china-self-sufficiency', '2028', 'EUV', '中國 EUV 原型', '4'],
  ],
};

// ── counting: milestones → columns ──
export interface Mark { id: string; date: string; label: string; status: Status; href: string; lane: number; y: number; m: number }
type Cell = { marks: Mark[] };

/** Column of a milestone that has happened; a bare year closes with its last quarter. */
const quarterOf = (k: Mark, nowQ: number) => Math.min(nowQ, (k.y - FROM) * 4 + (k.m ? Math.ceil(k.m / 3) - 1 : 3));

/** 「2026 年 8 月」, 「預期 2027 年」, 「推測 2030 年」 */
const when = (k: Mark) => `${k.status === 'done' ? '' : k.status === 'expected' ? '預期 ' : '推測 '}${k.y} 年${k.m ? ` ${k.m} 月` : ''}`;

export async function roadmapData(input: unknown) {
  const trends = Array.isArray(input) ? (input as TrendSceneDatum[]) : (buildTrendsSceneData(await getTrendViews()) ?? []);
  const all: Mark[] = trends.flatMap((t) =>
    t.milestones.map((k) => ({
      id: t.id, date: k.date, label: k.label, status: k.status, href: t.href, lane: TREND_CATEGORIES.indexOf(t.category), y: Number(k.date.slice(0, 4)), m: Number(k.date.slice(5, 7)) || 0,
    })),
  );
  // Now: the data date, or the latest milestone that has happened when articles were updated after it.
  const last = all.filter((k) => k.status === 'done' && k.m).map((k) => k.date).concat(DATA_DATE).sort().at(-1)!;
  const now = { y: Number(last.slice(0, 4)), m: Number(last.slice(5, 7)) };
  const nowQ = (now.y - FROM) * 4 + Math.ceil(now.m / 3) - 1;
  const lanes = TREND_CATEGORIES.map((id, lane) => {
    const mine = all.filter((k) => k.lane === lane);
    const past: Cell[] = Array.from({ length: nowQ + 1 }, (_, q) => ({ marks: mine.filter((k) => k.status === 'done' && quarterOf(k, nowQ) === q) }));
    const open = mine.filter((k) => k.status !== 'done').sort((a, b) => (a.status === b.status ? 0 : a.status === 'expected' ? -1 : 1));
    // first future column: what is still due this year, then one column per year
    const future: Cell[] = Array.from({ length: TO - now.y + 1 }, (_, i) => ({ marks: open.filter((k) => Math.max(k.y, now.y) === now.y + i) }));
    const meta = CATEGORY_META[id];
    return { id, lane, label: meta.label, color: meta.color, topics: TOPICS[id], trends: trends.filter((t) => t.category === id).length, total: mine.length, past, future };
  });
  const count = (s: Status) => all.filter((k) => k.status === s).length;
  const picked = (id: TrendCategory) =>
    PICKS[id].flatMap(([tid, date, find, name, show]) => {
      const k = all.find((x) => x.id === tid && x.date === date && x.label.includes(find));
      return k ? [{ k, name, show: show ?? (k.status === 'done' ? '0 2' : '0') }] : [];
    });
  return { lanes, now, nowQ, picked, counts: { done: count('done'), expected: count('expected'), speculative: count('speculative') } };
}
export type RoadmapData = Awaited<ReturnType<typeof roadmapData>>;
type Lane = RoadmapData['lanes'][number];

// ── blocks ──
/** Column of block `i` in a pile of `n`, `per` in a row. A last row of guesses above announced ones (`e`) starts on the
 *  right, so that the left edge, where the poles of announced milestones stand, stays theirs. */
const column = (i: number, n: number, e: number, per: number) => {
  const row = Math.floor(i / per) * per;
  return e > 0 && e <= row && n - row < per ? per - 1 - (i % per) : i % per;
};
/** Column of the pole of a guess: the first guess in the top row. */
const guessAt = ({ n, e, per }: { n: number; e: number; per: number }) => {
  const row = Math.floor((n - 1) / per) * per;
  return e === 0 ? 0 : e > row ? e - row : per - (n - row);
};
/** Outlined blocks number `from` up to `to` of a pile, filled from the bottom left; one path. */
const blocks = (x: number, y: number, u: number, p: { per: number; n: number; e: number }, from: number, to: number, size: number, dir = -1) => {
  let d = '';
  const o = (u - size) / 2;
  for (let i = from; i < to; i++) {
    const row = Math.floor(i / p.per);
    d += `M${f(x + column(i, p.n, p.e, p.per) * u + o)} ${f(dir < 0 ? y - (row + 1) * u + o : y + row * u + o)}h${f(size)}v${f(size)}h-${f(size)}z`;
  }
  return d;
};
/** Solid blocks as dashed strokes, one per row (about a sixth of the markup). */
const solid = (x: number, y: number, u: number, per: number, n: number) =>
  times(Math.ceil(n / per), (i) => `M${f(x + 0.75)} ${f(y - (i + 0.5) * u)}h${f(Math.min(per, n - i * per) * u - 1.5)}`);

// ── wide drawing ──
export const W = 1200;
const TOP = 112;
const LH = 146;
const SLAB = 8;
export const H = TOP + 4 * LH + 32;
const X0 = 154;
const XE = 1180;
const SHAFT = 50;

/** Width of a label in user units (names are 15.5 bold). */
const width = (t: string, size: number) => [...t].reduce((a, ch) => a + (ch > '\u2e7f' ? 1 : ch === ' ' ? 0.27 : /[A-Z%]/.test(ch) ? 0.66 : /[0-9]/.test(ch) ? 0.58 : 0.54), 0) * size;

export interface Flag { x: number; y: number; w: number; top: number; left: boolean; name: string; when: string; href: string; status: Status; show: string }

export function wide(data: RoadmapData) {
  const { lanes, nowQ, now, picked } = data;
  const nq = nowQ + 1;
  const pw = Math.min(620, nq * 44);
  const q = pw / nq;
  const shaft = X0 + pw;
  const fx = shaft + SHAFT;
  const nf = TO - now.y;
  const yw = (XE - fx) / (nf + 0.6);
  const rest = yw * 0.6;
  const most = Math.max(1, ...lanes.flatMap((l) => l.past.map((c) => c.marks.length)));
  const u = Math.min(10.5, (q - 9) / 3, 84 / Math.ceil(most / 3));
  const pastX = (i: number) => X0 + i * q + (q - 3 * u) / 2;
  const futX = (i: number) => (i ? fx + rest + (i - 1) * yw + 8 : fx + 8);
  const per0 = Math.max(2, Math.floor((rest - 10) / u));
  const perF = Math.max(4, Math.ceil(Math.max(0, ...lanes.flatMap((l) => l.future.slice(1).map((c) => c.marks.length))) / 7)); // at most 7 rows

  const rows = lanes.map((l: Lane) => {
    const y0 = TOP + l.lane * LH;
    const floor = y0 + LH - SLAB;
    const towers = l.past.map((c, i) => {
      const n = c.marks.length;
      const h = Math.ceil(n / 3) * u;
      return { x: pastX(i), n, e: n, h, edge: h, w: 3 * u, per: 3 };
    });
    const piles = l.future.map((c, i) => {
      const per = i ? perF : per0;
      const n = c.marks.length;
      const e = c.marks.filter((k) => k.status === 'expected').length;
      return { x: futX(i), n, e, h: Math.ceil(n / per) * u, edge: Math.ceil(e / per) * u, w: per * u, per };
    });

    // Flags: try every arrangement (low or high, text to the right or left of the pole) and keep the one that shows the
    // most flags without covering blocks, poles or other names.
    type Box = { x0: number; x1: number; y0: number; y1: number };
    const hit = (a: Box, b: Box, gap = 0) => a.x0 < b.x1 + gap && b.x0 < a.x1 + gap && a.y0 < b.y1 && b.y0 < a.y1;
    const flags: Flag[] = [];
    for (const step of ['0', '3', '4']) {
      for (const past of [true, false]) {
        const cols = past ? towers : piles;
        const wanted = picked(l.id)
          .filter(({ k, show }) => show.split(' ').includes(step) && (k.status === 'done') === past)
          .map(({ k, name }) => ({ k, name, col: past ? towers[quarterOf(k, nowQ)]! : piles[k.y - now.y]!, w: width(name, 15.5) + 24, w2: width(when(k), 15) + 24 }));
        const spots = wanted.map(({ k, col, w, w2 }) => {
          const guess = k.status === 'speculative';
          const at = guess ? guessAt(col) : 0;
          const x = col.x + (at + 0.5) * u;
          const roof = LH - SLAB - (guess ? col.h : col.edge);
          return [43, 4].flatMap((dy) =>
            [false, true].flatMap((left) => {
              const line = (n: number, y: number, h: number) => ({ x0: left ? x - n : x - 2, x1: left ? x + 2 : x + n, y0: dy + y, y1: dy + y + h });
              const text = [line(w, 0, 18), line(w2, 18, 19)];
              const pole = { x0: x - 4, x1: x + 4, y0: dy, y1: roof };
              if (text.some((b) => b.x0 < (past ? X0 + 3 : fx + 3) || b.x1 > (past ? shaft - 2 : XE + 2)) || roof - (past ? 12 : 0) < dy + 36) return [];
              if (cols.some((c) => c.n && c !== col && text.some((b) => hit(b, { x0: c.x - 1, x1: c.x + c.w, y0: LH - SLAB - c.h - (past ? 14 : 2), y1: LH })))) return [];
              return [{ x, dy, roof, left, text, pole, cost: (dy === 4 ? 1 : 0) + (left ? 1.5 : 0) }];
            }),
          );
        });
        type Spot = (typeof spots)[number][number];
        let best: { cost: number; at: (Spot | undefined)[] } = { cost: Infinity, at: [] };
        const search = (i: number, at: (Spot | undefined)[], cost: number) => {
          if (cost >= best.cost) return;
          if (i === spots.length) return void (best = { cost, at });
          for (const s of spots[i]!)
            if (!at.some((p) => p && (s.text.some((a) => hit(a, p.pole) || p.text.some((b) => hit(a, b, 6))) || p.text.some((b) => hit(s.pole, b))))) search(i + 1, [...at, s], cost + s.cost);
          search(i + 1, [...at, undefined], cost + 20 - i);
        };
        search(0, [], 0);
        best.at.forEach((s, i) => {
          if (!s) return;
          const { k, name, w, w2 } = wanted[i]!;
          const shown = step === '0' && past ? '0 2' : step;
          const same = flags.find((o) => o.name === name && o.y === y0 + s.dy && o.left === s.left);
          if (same) same.show += ` ${shown}`;
          else flags.push({ x: s.x, y: y0 + s.dy, w: Math.max(w, w2), top: y0 + s.roof, left: s.left, name, when: when(k), href: k.href, status: k.status, show: shown });
        });
      }
    }
    return {
      ...l, y0, floor, flags,
      done: towers.map((t) => solid(t.x, floor, u, 3, t.n)).join(''),
      lit: flags.filter((k) => k.status === 'done').map((k) => solid(k.x - u / 2, k.top + u, u, 1, 1)).join(''),
      expected: piles.map((p) => blocks(p.x, floor, u, p, 0, p.e, u - 3)).join(''),
      guesses: piles.map((p) => blocks(p.x, floor, u, p, p.e, p.n, u - 3)).join(''),
      numbers: towers.filter((t) => t.n).map((t) => ({ x: f(t.x + t.w / 2 + (flags.some((k) => Math.abs(k.x - t.x) < u) ? 4 : 0)), y: f(floor - t.h - 4), n: t.n })),
    };
  });

  // year signs: past years stand on the roof, coming years hang in the air
  const total = (y: number, s?: Status) => sum(lanes.map((l) => [...l.past, ...l.future].flatMap((c) => c.marks).filter((k) => k.y === y && (!s || k.status === s)).length));
  const signs = Array.from({ length: now.y - FROM + 1 }, (_, i) => {
    const a = X0 + i * 4 * q;
    const b = Math.min(shaft, a + 4 * q);
    return { y: FROM + i, x: (a + b) / 2, n: total(FROM + i, 'done'), wide: b - a > 120, edge: a };
  });
  const ahead = Array.from({ length: nf }, (_, i) => {
    const y = now.y + 1 + i;
    return { y, x: fx + rest + (i + 0.5) * yw, edge: fx + rest + i * yw, n: total(y), e: total(y, 'expected'), s: total(y, 'speculative') };
  });
  return { rows, signs, ahead, shaft, fx, rest, u, pw, laneH: LH, slab: SLAB, top: TOP, bottom: TOP + 4 * LH };
}

// ── tall drawing (phones): one storey per year, four lanes side by side ──
export const TW = 144;
export function tall(data: RoadmapData) {
  const { lanes, now, nowQ, picked } = data;
  const lw = TW / 4;
  const per = 4;
  const u = (lw - 5) / per;
  const flags = TREND_CATEGORIES.flatMap((id) => picked(id).filter((p) => /0/.test(p.show)).map((p) => ({ ...p, color: CATEGORY_META[id].color, lane: CATEGORY_META[id].label })));
  const storey = (cells: Mark[][][]) => {
    // cells[row][lane] = marks; the rows are quarters (or one whole year), stacked downwards
    let y = 5;
    const out = lanes.map(() => ({ done: '', expected: '', guesses: '' }));
    for (const row of cells) {
      const h = Math.max(1, ...row.map((c) => Math.ceil(c.length / per))) * u;
      row.forEach((c, i) => {
        const x = i * lw + 2.5;
        const e = c.filter((k) => k.status === 'expected').length;
        const d = c.filter((k) => k.status === 'done').length;
        out[i]!.done += times(Math.ceil(d / per), (j) => `M${f(x + 0.5)} ${f(y + (j + 0.5) * u)}h${f(Math.min(per, d - j * per) * u - 1)}`);
        // time runs downwards here, so the rows fill from the top
        const p = { per, n: c.length, e };
        if (!d) {
          out[i]!.expected += blocks(x, y, u, p, 0, e, u - 2.2, 1);
          out[i]!.guesses += blocks(x, y, u, p, e, c.length, u - 2.2, 1);
        }
      });
      y += h + 5;
    }
    return { h: Math.ceil(y), paths: out };
  };
  const years = [];
  for (let y = FROM; y <= TO; y++) {
    const past = y <= now.y;
    if (past) {
      const qs = [0, 1, 2, 3].map((i) => (y - FROM) * 4 + i).filter((i) => i <= nowQ);
      years.push({ y, kind: 'past' as const, title: String(y), n: sum(lanes.map((l) => sum(qs.map((i) => l.past[i]!.marks.length)))), ...storey(qs.map((i) => lanes.map((l) => l.past[i]!.marks))), flags: flags.filter((p) => p.k.status === 'done' && p.k.y === y).sort((a, b) => a.k.date.localeCompare(b.k.date)) });
    }
    if (y >= now.y) {
      const row = lanes.map((l) => l.future[y - now.y]!.marks);
      const n = sum(row.map((c) => c.length));
      if (n) years.push({ y, kind: 'next' as const, title: past ? '年底前' : String(y), n, ...storey([row]), flags: flags.filter((p) => p.k.status !== 'done' && p.k.y === y) });
    }
  }
  return { years, lw, u };
}

// ── scenery ──
/** One emblem per lane, standing on (0, 0), about 100 wide and 80 high. */
export const EMBLEM: Record<TrendCategory, string> = {
  // a packaged accelerator: compute die between memory stacks, contacts left and right
  hardware:
    times(6, (i) => pa(`M-50 ${-64 + i * 10}h12M38 ${-64 + i * 10}h12`, 'sg')) + r(-40, -74, 80, 68, 'n', 5) + r(-34, -68, 68, 56, 'd', 2) +
    r(-17, -62, 34, 44, 'c', 2) + times(4, (i) => times(3, (j) => r(-14 + j * 10, -59 + i * 10, 8, 8, (i * 2 + j) % 4 === 1 ? 'g' : 'a', 1))) +
    times(2, (s) => times(3, (i) => r(s ? 21 : -31, -61 + i * 15, 10, 12, 'p', 1) + r(s ? 21 : -31, -56 + i * 15, 10, 2.5, 'b'))) + r(-46, -6, 92, 6, 'd', 2),
  // an agent robot with a terminal behind it
  software:
    r(-50, -78, 66, 50, 'n', 4) + pa('M-43 -68h20M-37 -59h26M-37 -50h14M-43 -41h22', 'sg') + pa('M-17 -68h22M-19 -50h20', 'sa') + r(-24, -28, 14, 14, 'm') + r(-40, -15, 46, 5, 'n', 2) + r(-46, -10, 58, 10, 'd', 2) +
    `<g transform="translate(26)">${r(-13, -5, 11, 5, 'n', 2)}${r(3, -5, 11, 5, 'n', 2)}${r(-9, -16, 6, 12, 'm')}${r(4, -16, 6, 12, 'm')}${r(-15, -40, 31, 27, 'a', 7)}${pa('M0 -62v-8', 'sm')}${ci(0.500, -71, 3, 'g')}${r(-16, -64, 33, 24, 'p', 8)}${r(-11, -58, 23, 12, 'night', 4)}${ci(-4, -52, 2.300, 'g')}${ci(5, -52, 2.300, 'g')}${r(-7, -32, 15, 8, 'c', 2)}</g>`,
  // stacks of coins below a rising line
  market:
    times(4, (s) => times([2, 4, 6, 9][s]!, (i) => {
      const x = -48 + s * 25;
      const y = -5 - i * 6.200;
      return pa(`M${x} ${f(y)}v3a10.500 3.500 0 0 0 21 0v-3z`, i % 2 ? 'd' : 'a') + `<ellipse cx="${x + 10.5}" cy="${f(y)}" rx="10.500" ry="3.500" class="${i === [2, 4, 6, 9][s]! - 1 ? 'g' : 'c'}"/>`;
    })) + '<path d="M-46 -30L-16 -48L8 -62L36 -80M36 -80l-11 1M36 -80l-3 10" class="sn" style="stroke:var(--c-fg);stroke-width:2.6"/>',
  // a government hall with a flag
  policy:
    pa('M-46 -46L0 -68L46 -46z', 'a') + pa('M-30 -48.500L0 -62.500L30 -48.500z', 'c') + ci(0, -53, 3.500, 'g') + r(-46, -46, 92, 5, 'd') +
    times(5, (i) => r(-39 + i * 17.500, -41, 8, 27, 'p') + r(-41 + i * 17.500, -41, 12, 3, 'b') + r(-41 + i * 17.500, -15, 12, 3, 'b')) + r(-6, -33, 12, 21, 'n', 1) + r(-48, -12, 96, 6, 'b') + r(-54, -6, 108, 6, 'd') +
    pa('M0 -68V-86', 'sn') + pa('M0 -86c7 -3 10 3 17 0v9c-7 3 -10 -3 -17 0z', 'g'),
};

/** Tower crane on top of the shaft; (x, y) is the foot of its mast, the jib reaches `reach` to the right. */
export const crane = (x: number, y: number, reach: number, load: number) => {
  const top = y - 74;
  const zig = (x0: number, n: number, s: number, h: number) => `M${x0} ${top + h}${times(n, () => `l${s / 2} -${h}l${s / 2} ${h}`)}`;
  return (
    pa(`M${x - 7} ${y}V${top}M${x + 7} ${y}V${top}`, 'rt-beam') + pa(`M${x - 7} ${y}${times(5, (i) => `L${x + (i % 2 ? -7 : 7)} ${y - (i + 1) * 12.4}`)}`, 'rt-web') +
    pa(`M${x - 88} ${top}H${x + reach}M${x} ${top + 10}H${x + reach - 6}`, 'rt-beam') + pa(zig(x + 12, Math.floor((reach - 24) / 16), 16, 10), 'rt-web') +
    pa(`M${x} ${top - 22}L${x - 84} ${top}M${x} ${top - 22}L${x + reach * 0.55} ${top}M${x - 7} ${top}L${x} ${top - 22}L${x + 7} ${top}`, 'rt-web') +
    r(x - 90, top - 2, 26, 22, 'rt-iron', 2) + r(x + 8, top + 10, 18, 20, 'rt-iron', 3) + r(x + 14, top + 13, 9, 9, 'p', 1.5) +
    `<g class="rt-load" style="transform-origin:${load}px ${top + 10}px">${r(load - 8, top + 7, 16, 6, 'rt-iron', 1.5)}${pa(`M${load} ${top + 13}v4l-17 7M${load} ${top + 17}l17 7`, 'rt-web')}${times(3, (i) => r(load - 21 + i * 15, top + 24, 12, 12, 'rt-new', 1))}</g>`
  );
};
export const cloud = (x: number, y: number, s = 1) => `<path transform="translate(${x} ${y}) scale(${s})" d="M0 0a9 9 0 0 1 4 -17a14 14 0 0 1 26 -5a11 11 0 0 1 17 8a8 8 0 0 1 1 14z" class="fog"/>`;
