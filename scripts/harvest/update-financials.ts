// Append newly reported quarters, fiscal years and Taiwan months to existing src/content/financials/<id>.json files from the
// raw data of fin.ts (research/fin, research/fin-tw). Existing points are never changed. A series is only extended when the
// quarters it shares with the raw data agree with the verified values in the file; everything else is reported for manual work.
// New quarters are cross-checked against official bulk data in research/fin-open/ when present:
//   Taiwan  TWSE / TPEx OpenAPI (cumulative income statement t187ap06, monthly revenue t187ap05)
//   US      SEC XBRL frames (sec_<concept>_<CYyyyyQn>.json from data.sec.gov/api/xbrl/frames/us-gaap/<concept>/USD/<CY…>.json)
//   China   Eastmoney cumulative income statements (em_cn_is.json)
//
// Usage: npx tsx scripts/harvest/update-financials.ts --as-of 2026-12-25 [--only id1,id2] [--write] [--out dir]
//        without --write it only prints the report. Output goes to --out (default research/staging/content/financials).
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { parse } from 'yaml';

const argv = process.argv.slice(2);
const opt = (k: string, d = '') => (argv.includes(`--${k}`) ? argv[argv.indexOf(`--${k}`) + 1]! : d);
const AS_OF = opt('as-of');
if (!/^\d{4}-\d{2}-\d{2}$/.test(AS_OF)) throw new Error('--as-of YYYY-MM-DD is required');
const only = opt('only') ? new Set(opt('only').split(',')) : null;
const OUT = opt('out', 'research/staging/content/financials');
const write = argv.includes('--write');
const OPEN = 'research/fin-open';
const MAX_Q = 16;

type Point = { period: string; start: string; end: string; value: number; status: string; src: string; note?: string; estimateBasis?: string };
type Series = { metric: string; periodType: string; unit: string; currency?: string; basis: string; label?: string; points: Point[] };
type Src = { title: string; publisher: string; url: string; type: string; lang: string; published?: string; accessed: string; note?: string };
type Fin = { company: string; reportingCurrency: string; series: Series[]; sources: Record<string, Src>; lastVerified: string; editorial: { status: string; notes?: string } & Record<string, unknown> };
type Row = { end: string; fy: string | null; fq: string | null; revenue: number | null; gp: number | null; opinc: number | null; netinc: number | null };
type Raw = { currency: string | null; fetched: string; urlQuarterly: string; urlAnnual: string; quarterly: Row[]; annual: Row[] };
type Company = { id: string; name: string; region: string; tier: number; listings?: { exchange: string; ticker: string }[]; twMonthly?: string | null };

const json = <T>(p: string): T => JSON.parse(readFileSync(p, 'utf8')) as T;
const DAY = 86400000;
const days = (a: string, b: string) => Math.round((Date.parse(b) - Date.parse(a)) / DAY);
const addDays = (d: string, n: number) => new Date(Date.parse(d) + n * DAY).toISOString().slice(0, 10);
const near = (a: string, b: string, tol = 6) => Math.abs(days(a, b)) <= tol;
const round = (v: number, d: number) => Math.round(v * 10 ** d) / 10 ** d;
const UNIT: Record<string, number> = { thousand: 1e3, million: 1e6, billion: 1e9 };
const nextQ = (p: string) => { const m = p.match(/^FY(\d{4})-Q([1-4])$/)!; return m[2] === '4' ? `FY${+m[1]! + 1}-Q1` : `FY${m[1]}-Q${+m[2]! + 1}`; };
const decimals = (pts: Point[]) => Math.min(2, Math.max(1, ...pts.slice(-4).map((p) => (String(p.value).split('.')[1] ?? '').length)));

const roster = new Map<string, Company>();
for (const f of readdirSync('src/data/roster').filter((x) => x.endsWith('.yaml')))
  for (const c of (parse(readFileSync(`src/data/roster/${f}`, 'utf8')) as { companies: Company[] }).companies) roster.set(c.id, c);

/* ── official bulk data ── */
const tw = new Map<string, { year: number; season: number; revenue: number; gp: number; op: number; api: string }>();
const twRev = new Map<string, { month: string; cur: number; prev: number; api: string }>();
const num = (s?: string) => (s == null || s === '' ? NaN : Number(s));
for (const [file, api] of [['L_ci', 'https://openapi.twse.com.tw/v1/opendata/t187ap06_L_ci'], ['O_ci', 'https://www.tpex.org.tw/openapi/v1/mopsfin_t187ap06_O_ci']] as const) {
  if (!existsSync(`${OPEN}/${file}.json`)) continue;
  for (const r of json<Record<string, string>[]>(`${OPEN}/${file}.json`))
    tw.set(r['公司代號'] ?? r.SecuritiesCompanyCode!, { year: 1911 + Number(r['年度'] ?? r.Year), season: Number(r['季別'] ?? r.Season), revenue: num(r['營業收入']) * 1000, gp: num(r['營業毛利（毛損）淨額'] || r['營業毛利（毛損）']) * 1000, op: num(r['營業利益（損失）']) * 1000, api });
}
for (const [file, api] of [['L_rev', 'https://openapi.twse.com.tw/v1/opendata/t187ap05_L'], ['O_rev', 'https://www.tpex.org.tw/openapi/v1/mopsfin_t187ap05_O']] as const) {
  if (!existsSync(`${OPEN}/${file}.json`)) continue;
  for (const r of json<Record<string, string>[]>(`${OPEN}/${file}.json`)) {
    const ym = r['資料年月']!;
    twRev.set(r['公司代號']!, { month: `${1911 + Number(ym.slice(0, 3))}-${ym.slice(3)}`, cur: num(r['營業收入-當月營收']) * 1000, prev: num(r['營業收入-上月營收']) * 1000, api });
  }
}
/** Chinese A-shares: cumulative income statements from Eastmoney (em_cn_is.json), a second aggregator next to Stock Analysis. */
const cn = new Map<string, Map<string, { revenue: number; gp: number | null; op: number | null }>>();
if (existsSync(`${OPEN}/em_cn_is.json`))
  for (const x of json<{ SECURITY_CODE: string; REPORT_DATE: string; TOTAL_OPERATE_INCOME: number; OPERATE_COST: number | null; OPERATE_PROFIT: number | null }[]>(`${OPEN}/em_cn_is.json`)) {
    if (!cn.has(x.SECURITY_CODE)) cn.set(x.SECURITY_CODE, new Map());
    cn.get(x.SECURITY_CODE)!.set(x.REPORT_DATE.slice(0, 10), { revenue: x.TOTAL_OPERATE_INCOME, gp: x.OPERATE_COST == null ? null : x.TOTAL_OPERATE_INCOME - x.OPERATE_COST, op: x.OPERATE_PROFIT });
  }
/**
 * SEC XBRL frames: sec_<concept>_<CYyyyyQn>.json for the last quarter in the files and the new one. A company is identified by
 * a shared word in its name AND an equal revenue (the verified value of the old quarter, or Stock Analysis' new quarter). Value
 * alone is not enough: with thousands of filers, unrelated companies do share a quarterly revenue to within 0.05%.
 */
type Frame = { cik: number; name: string; end: string; val: number; concept: string; frame: string };
const frames: Frame[] = [];
for (const f of existsSync(OPEN) ? readdirSync(OPEN).filter((x) => /^sec_.*_CY\d{4}Q\d\.json$/.test(x)) : []) {
  const d = json<{ tag: string; ccp: string; data: { cik: number; entityName: string; end: string; val: number }[] }>(`${OPEN}/${f}`);
  for (const r of d.data) frames.push({ cik: r.cik, name: r.entityName, end: r.end, val: r.val, concept: d.tag, frame: d.ccp });
}
const REV = /^Revenue/;
const GENERIC = new Set('inc corp corporation company co holdings holding technology technologies group ltd limited plc systems platforms international the and of energy semiconductor semiconductors solutions networks electric devices software global industries de nv sa ag america american data power digital materials'.split(' '));
const words = (n: string) => n.toLowerCase().replace(/[.,'’&()/-]+/g, ' ').split(/\s+/).filter((w) => w.length > 1);
const sameName = (a: string, b: string) => { const x = words(a), y = words(b); return x[0] === y[0] || x.some((w) => !GENERIC.has(w) && y.includes(w)) || x.slice(0, 2).join('') === y[0] || y.slice(0, 2).join('') === x[0]; };

const flags: string[] = [];
const done: string[] = [];
if (write) mkdirSync(OUT, { recursive: true });
for (const f of readdirSync('src/content/financials').sort()) {
  const id = f.replace('.json', '');
  if (only && !only.has(id)) continue;
  const c = roster.get(id);
  if (!c || !existsSync(`research/fin/${id}.json`)) continue;
  const raw = json<Raw>(`research/fin/${id}.json`);
  if (raw.fetched < addDays(AS_OF, -7)) continue; // not re-harvested in this run
  const text = readFileSync(`src/content/financials/${f}`, 'utf8');
  const fin = JSON.parse(text) as Fin;
  const flag = (m: string) => flags.push(`${id} (t${c.tier} ${c.region}): ${m}`);
  const added: string[] = [];
  const checks = new Set<string>();
  const q = [...raw.quarterly].filter((r) => r.revenue != null).sort((a, b) => (a.end < b.end ? -1 : 1));
  const useSrc = (key: string, mk: () => Src) => { fin.sources[key] = fin.sources[key] ? { ...fin.sources[key]!, accessed: AS_OF } : mk(); return key; };
  const saQ = () => useSrc('sa-q', () => ({ title: `${c.name} quarterly income statement`, publisher: 'Stock Analysis', url: raw.urlQuarterly, type: 'dataset', lang: 'en', accessed: AS_OF, note: '彙整自公司財報' }));
  const saA = () => useSrc('sa-a', () => ({ title: `${c.name} annual income statement`, publisher: 'Stock Analysis', url: raw.urlAnnual, type: 'dataset', lang: 'en', accessed: AS_OF, note: '彙整自公司財報' }));
  const code = c.listings?.find((l) => ['TWSE', 'TPEx'].includes(l.exchange))?.ticker;

  /* quarters */
  const revS = fin.series.find((s) => s.metric === 'revenue' && s.periodType === 'quarter');
  const ofRow = (s: Series, r: Row): number | null => {
    if (s.metric === 'revenue') return r.revenue! / UNIT[s.unit]!;
    const v = s.metric === 'gross-margin' ? r.gp : r.opinc;
    return v == null || !r.revenue ? null : (v / r.revenue) * 100;
  };
  if (revS && revS.points.length) {
    const cur = revS.currency ?? fin.reportingCurrency;
    const unit = UNIT[revS.unit]!;
    const last = revS.points.at(-1)!;
    const saOk = !raw.currency || raw.currency === cur;
    const fresh = saOk ? q.filter((r) => days(last.end, r.end) > 20) : [];
    const named = cur === 'USD' ? frames.filter((x) => REV.test(x.concept) && sameName(c.name, x.name)) : [];
    const secOld = named.filter((x) => near(x.end, last.end) && Math.abs(x.val / (last.value * unit) - 1) < 0.0006);
    const secCur = fresh.length === 1 ? named.filter((x) => near(x.end, fresh[0]!.end) && Math.abs(x.val / fresh[0]!.revenue! - 1) < 0.0006) : [];
    const ids = new Set([...secOld, ...secCur].map((x) => x.cik));
    const cikId = ids.size === 1 ? [...ids][0]! : null;
    const secName = [...secOld, ...secCur][0]?.name; // combined filings can list the same registrant under a subsidiary's CIK
    const mine = (x: Frame) => x.cik === cikId || (cikId != null && x.name === secName);
    const secNew = (concept: string) => frames.find((x) => mine(x) && x.concept === concept && days(last.end, x.end) >= 84 && days(last.end, x.end) <= 98);
    const secAt = (concept: string) => frames.find((x) => mine(x) && x.concept === concept && near(x.end, last.end));
    const cnRows = c.listings?.map((l) => ({ code: l.ticker, m: cn.get(l.ticker) })).find((x) => x.m);
    const calQ3 = near(last.end, `${AS_OF.slice(0, 4)}-06-30`);
    const [d1, d2, d3] = ['03-31', '06-30', '09-30'].map((d) => `${AS_OF.slice(0, 4)}-${d}`) as [string, string, string];
    const o = code ? tw.get(code) : undefined;
    const secSrc = (x: Frame, what: string) => { const k = `sec-${what}`; fin.sources[k] = { title: `XBRL frames ${x.frame}: ${x.concept}`, publisher: 'U.S. SEC (EDGAR)', url: `https://data.sec.gov/api/xbrl/frames/us-gaap/${x.concept}/USD/${x.frame}.json`, type: 'filing', lang: 'en', accessed: AS_OF, note: `CIK ${x.cik}（${x.name}）；公司名稱與單季營收都相符` }; return k; };
    const cnSrc = () => { fin.sources['em-is'] = { title: `${c.name} 累計利潤表（${cnRows!.code}）`, publisher: '東方財富', url: `https://datacenter-web.eastmoney.com/api/data/v1/get?reportName=RPT_DMSK_FN_INCOME&columns=ALL&filter=(SECURITY_CODE%3D%22${cnRows!.code}%22)`, type: 'dataset', lang: 'zh-CN', accessed: AS_OF, note: '彙整自公司季報；單季數字由前三季累計減去上半年累計' }; return 'em-is'; };
    const twSrc = () => { fin.sources['tw-open-is'] = { title: '上市／上櫃公司綜合損益表彙總（一般業，累計數）', publisher: o!.api.includes('twse') ? '臺灣證券交易所 OpenAPI' : '櫃買中心 OpenAPI', url: o!.api, type: 'filing', lang: 'zh-TW', accessed: AS_OF, note: `代號 ${code}；${o!.year} 年第 1–${o!.season} 季累計營收 ${(o!.revenue / 1000).toLocaleString('en-US')} 仟元，單季數字由累計數減去前幾季` }; return 'tw-open-is'; };

    /* 1. revenue: Stock Analysis when it agrees with the verified quarters, else the SEC concept that does */
    const shared = revS.points.slice(-4).flatMap((p) => { const r = q.find((x) => near(x.end, p.end)); return r && saOk ? [{ p, v: ofRow(revS, r)! }] : []; });
    const bad = shared.filter(({ p, v }) => Math.abs(v / p.value - 1) > 0.01);
    /* the last quarter must agree; when Stock Analysis lacks it, at least two other quarters must be identical */
    const agrees = (sh: { p: Point }[], bd: { p: Point }[], z: Point) => (sh.some(({ p }) => p === z) ? sh.length >= 2 && !bd.some(({ p }) => p === z) && bd.length <= 1 : sh.length >= 2 && sh.every((x) => Math.abs((x as { v?: number }).v! - x.p.value) <= Math.max(0.06, Math.abs(x.p.value) * 1e-4)));
    const saRev = fresh.length > 0 && agrees(shared, bad, last);
    const secRev = [...secOld.map((x) => secNew(x.concept)), ...secCur].find((x) => x && mine(x));
    const news: { end: string; value: number; src: string; row?: Row }[] = [];
    if (saRev) {
      const ok = fresh.every((r, i) => { const d = days(i ? fresh[i - 1]!.end : last.end, r.end); return d >= 84 && d <= 98; });
      if (ok) for (const r of fresh) news.push({ end: r.end, value: r.revenue!, src: saQ(), row: r });
      else flag(`new quarters not contiguous after ${last.end}: ${fresh.map((r) => r.end).join(', ')}`);
    } else if (secRev) news.push({ end: secRev.end, value: secRev.val, src: secSrc(secRev, 'rev') });
    else if (fresh.length) flag(`revenue differs from raw: ${bad.map(({ p, v }) => `${p.period} file ${p.value} raw ${round(v, 2)}`).join('; ') || 'no overlap for the last quarter'}`);

    let prev = last;
    for (const n of news) {
      const pt: Point = { period: nextQ(prev.period), start: addDays(prev.end, 1), end: n.end, value: round(n.value / unit, 2), status: 'reported', src: n.src };
      revS.points.push(pt); prev = pt; added.push(pt.period);
    }
    if (news.length) {
      const n = revS.points.at(-1)!;
      const val = n.value * unit;
      if (secRev && near(secRev.end, n.end)) {
        if (Math.abs(secRev.val / val - 1) > 0.005) flag(`revenue ${n.period} ${n.value} vs SEC ${round(secRev.val / 1e6, 1)} (${secRev.concept})`);
        else { checks.add('sec'); n.src = secSrc(secRev, 'rev'); }
      }
      const cnNew = cnRows?.m!.get(d3), cnOld = cnRows?.m!.get(d2);
      if (cur === 'CNY' && cnNew && cnOld && calQ3 && near(n.end, d3)) {
        if (Math.abs((cnNew.revenue - cnOld.revenue) / val - 1) > 0.01) flag(`revenue ${n.period} ${n.value} vs Eastmoney ${round((cnNew.revenue - cnOld.revenue) / 1e6, 1)}`);
        else checks.add('cn');
      }
      if (o && n.end === `${o.year}-${['03-31', '06-30', '09-30', '12-31'][o.season - 1]}`) {
        const sum = revS.points.slice(-o.season).reduce((a, p) => a + p.value, 0) * unit;
        if (Math.abs(sum / o.revenue - 1) > 0.005) flag(`revenue YTD ${round(sum / 1e6, 1)} vs official ${round(o.revenue / 1e6, 1)} (TWSE/TPEx)`);
        else { checks.add('tw'); n.src = twSrc(); }
      }

      /* 2. margins: official figures with the same definition as the verified last quarter, else Stock Analysis when it agrees */
      for (const s of fin.series.filter((x) => x.periodType === 'quarter' && ['gross-margin', 'operating-margin'].includes(x.metric))) {
        const sl = s.points.at(-1)!;
        if (sl.end !== last.end) { flag(`${s.metric} ends ${sl.end}, revenue ends ${last.end}`); continue; }
        const gm = s.metric === 'gross-margin';
        const dec = decimals(s.points);
        const push = (end: string, v: number, src: string) => { const b = s.points.at(-1)!; s.points.push({ period: nextQ(b.period), start: addDays(b.end, 1), end, value: round(v, dec), status: 'reported', src }); };
        let off: { v: number; src: () => string } | null = null;
        if (news.length === 1) {
          const con = gm ? 'GrossProfit' : 'OperatingIncomeLoss';
          const a = secAt(con), b = secNew(con);
          if (cikId && a && b && Math.abs((a.val / (last.value * unit)) * 100 - sl.value) <= 0.3) off = { v: (b.val / val) * 100, src: () => secSrc(b, gm ? 'gp' : 'oi') };
          const [m1, m2, m3] = [d1, d2, d3].map((d) => cnRows?.m!.get(d));
          const k = gm ? 'gp' : 'op';
          if (!off && cur === 'CNY' && calQ3 && m1?.[k] != null && m2?.[k] != null && m3?.[k] != null) {
            const old = ((m2[k]! - m1[k]!) / (m2.revenue - m1.revenue)) * 100;
            if (Math.abs(old - sl.value) <= 0.3) off = { v: ((m3[k]! - m2[k]!) / (m3.revenue - m2.revenue)) * 100, src: cnSrc };
          }
        }
        const sh = s.points.slice(-4).flatMap((p) => { const r = q.find((x) => near(x.end, p.end)); const v = r && saOk ? ofRow(s, r) : null; return v == null ? [] : [{ p, v }]; });
        const bd = sh.filter(({ p, v }) => Math.abs(v - p.value) > 0.6);
        const saM = news.every((x) => x.row && ofRow(s, x.row) != null) && agrees(sh, bd, sl);
        const ytd = o && checks.has('tw') && news.length === 1 ? revS.points.slice(-o.season) : null;
        const twV = ytd && Number.isFinite(gm ? o!.gp : o!.op) ? (((gm ? o!.gp : o!.op) - s.points.slice(-(o!.season - 1)).reduce((x, p, i) => x + (p.value / 100) * ytd[i]!.value * unit, 0)) / val) * 100 : null;
        if (off) {
          if (saM && Math.abs(ofRow(s, news[0]!.row!)! - off.v) > 1) flag(`note ${s.metric}: official ${round(off.v, 2)} used, Stock Analysis ${round(ofRow(s, news[0]!.row!)!, 2)}`);
          push(news[0]!.end, off.v, off.src());
        } else if (saM && (twV == null || Math.abs(twV - ofRow(s, news[0]!.row!)!) <= 0.5)) for (const x of news) push(x.end, ofRow(s, x.row!)!, twV == null ? saQ() : twSrc());
        else if (twV != null) { flag(`note ${s.metric}: derived from official cumulative ${round(twV, 2)}${saM ? `, Stock Analysis ${round(ofRow(s, news[0]!.row!)!, 2)}` : ''}`); push(news[0]!.end, twV, twSrc()); }
        else flag(`${s.metric} not extended: ${bd.map(({ p, v }) => `${p.period} file ${p.value} raw ${round(v, 2)}`).join('; ') || 'no usable source'}`);
        if (s.points.length > MAX_Q) s.points.splice(0, s.points.length - MAX_Q);
      }
      if (revS.points.length > MAX_Q) revS.points.splice(0, revS.points.length - MAX_Q);
    }
  }

  /* fiscal year */
  const yS = fin.series.find((s) => s.metric === 'revenue' && s.periodType === 'year');
  if (yS && raw.currency === (yS.currency ?? fin.reportingCurrency)) {
    const last = yS.points.at(-1)!;
    const a = raw.annual.filter((r) => r.revenue != null && days(last.end, r.end) > 300).sort((x, y) => (x.end < y.end ? -1 : 1));
    if (a.length === 1 && days(last.end, a[0]!.end) < 380) {
      const v = a[0]!.revenue! / UNIT[yS.unit]!;
      const old = raw.annual.find((r) => near(r.end, last.end));
      const four = revS && near(revS.points.at(-1)!.end, a[0]!.end) ? revS.points.slice(-4).reduce((x, p) => x + p.value * UNIT[revS.unit]!, 0) / UNIT[yS.unit]! : null;
      if (!old?.revenue || Math.abs(old.revenue / UNIT[yS.unit]! / last.value - 1) > 0.01) flag(`annual ${last.period} differs from raw`);
      else if (four != null && Math.abs(four / v - 1) > 0.01) flag(`annual ${a[0]!.end} ${round(v, 1)} ≠ four quarters ${round(four, 1)}`);
      else {
        yS.points.push({ period: `FY${Number(last.period.slice(2)) + 1}`, start: addDays(last.end, 1), end: a[0]!.end, value: round(v, 2), status: 'reported', src: saA() });
        added.push(yS.points.at(-1)!.period);
      }
    } else if (a.length) flag(`annual rows after ${last.end}: ${a.map((r) => r.end).join(', ')}`);
  }

  /* Taiwan months */
  const mS = fin.series.find((s) => s.metric === 'revenue' && s.periodType === 'month' );
  if (mS && code && existsSync(`research/fin-tw/${id}.json`)) {
    const t = json<{ fetched: string; url: string; months: { month: string; revenueK: number | null }[] }>(`research/fin-tw/${id}.json`);
    const by = new Map(t.months.filter((m) => m.revenueK != null).map((m) => [m.month, m.revenueK! * 1000]));
    const last = mS.points.at(-1)!;
    const lv = by.get(last.period);
    if (t.fetched < addDays(AS_OF, -7) || lv == null || Math.abs(lv / (last.value * UNIT[mS.unit]!) - 1) > 0.005) flag(`monthly ${last.period}: file ${last.value}, raw ${lv == null ? 'missing' : round(lv / UNIT[mS.unit]!, 2)}`);
    else {
      let [y, m] = last.period.split('-').map(Number) as [number, number];
      const off = twRev.get(code);
      for (;;) {
        m++; if (m > 12) { m = 1; y++; }
        const p = `${y}-${String(m).padStart(2, '0')}`;
        const v = by.get(p);
        if (v == null) break;
        const o = off ? (off.month === p ? off.cur : addMonth(p) === off.month ? off.prev : null) : null;
        if (o != null && Math.abs(v / o - 1) > 0.005) { flag(`monthly ${p}: raw ${v / 1e6} vs official ${o / 1e6}`); break; }
        const end = new Date(Date.UTC(y, m, 0)).toISOString().slice(0, 10);
        const src = o != null
          ? useSrc('tw-open-rev', () => ({ title: '上市／上櫃公司每月營業收入彙總表', publisher: off!.api.includes('twse') ? '臺灣證券交易所 OpenAPI' : '櫃買中心 OpenAPI', url: off!.api, type: 'monthly-revenue', lang: 'zh-TW', accessed: AS_OF, note: `代號 ${code}；月營收為自結合併數字，未經會計師查核` }))
          : useSrc('tw-monthly', () => ({ title: `${c.name} 每月營收（${c.twMonthly}）`, publisher: 'Yahoo 股市（資料源：公開資訊觀測站）', url: t.url, type: 'monthly-revenue', lang: 'zh-TW', accessed: AS_OF, note: '月營收為自結合併數字，未經會計師查核' }));
        mS.points.push({ period: p, start: `${p}-01`, end, value: round(v / UNIT[mS.unit]!, 2), status: 'reported', src });
        added.push(p);
      }
      if (mS.points.length > 24) mS.points.splice(0, mS.points.length - 24);
    }
  }

  if (!added.length) { if (!revS) continue; if (revS.points.at(-1)!.end < addDays(AS_OF, -150)) flag(`nothing new (last quarter ${revS.points.at(-1)!.end}, raw ${q.at(-1)?.end ?? 'none'})`); continue; }
  const how = [checks.has('tw') && '第三季累計營收與證交所／櫃買中心開放資料一致', checks.has('sec') && '單季營收與 SEC XBRL 一致', checks.has('cn') && '單季營收與東方財富彙整的季報一致', !checks.size && revS && added.some((p) => /-Q/.test(p)) && '新季度只有 Stock Analysis 一個來源，未與公司公告核對'].filter(Boolean).join('；');
  const note = `${AS_OF} 以程式新增 ${added.join('、')}${how ? `（${how}）` : ''}，舊數字未重新查核。`;
  fin.editorial.notes = fin.editorial.notes ? `${note}先前：${fin.editorial.notes}` : note;
  fin.lastVerified = AS_OF;
  /* sources that no point uses any more (dropped oldest quarters) are kept: other fields may cite them */
  done.push(`${id} t${c.tier} ${c.region} [${[...checks].join('+') || '-'}] ${added.join(' ')}`);
  if (write) writeFileSync(`${OUT}/${f}`, JSON.stringify(fin, null, 2) + (text.endsWith('\n') ? '\n' : ''));
}
function addMonth(p: string) { const [y, m] = p.split('-').map(Number) as [number, number]; return m === 12 ? `${y + 1}-01` : `${y}-${String(m + 1).padStart(2, '0')}`; }
console.log(done.join('\n'));
console.log(`\n── needs attention (${flags.length})\n${flags.join('\n')}`);
console.log(`\n${done.length} updated${write ? ` → ${OUT}` : ' (dry run)'} · ${flags.length} flags`);
