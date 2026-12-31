// 開源模型專題：從 Hugging Face 公開 API 讀取檔案大小、參數量、下載次數與授權 → src/data/open-models/hf.json
//   npx tsx scripts/harvest/open-models.ts --as-of 2026-12-31 [--dir src/data/open-models] [--only repo1,repo2] [--missing]
// 只讀公開資料，不需要帳號。--missing 只補還沒有的 repo。
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { parseArgs } from 'node:util';
import { parse } from 'yaml';
import type { HfData, HfRepo } from '../../src/schemas/open-models';

const { values: a } = parseArgs({ options: { 'as-of': { type: 'string' }, dir: { type: 'string', default: 'src/data/open-models' }, only: { type: 'string' }, missing: { type: 'boolean', default: false } } });
if (!a['as-of']) throw new Error('--as-of YYYY-MM-DD is required');
const UA = { 'User-Agent': 'Mozilla/5.0 (compatible; research-reader)' };
const OUT = join(a.dir!, 'hf.json');
const prev: HfData = existsSync(OUT) ? JSON.parse(readFileSync(OUT, 'utf8')) : { asOf: '', repos: {} };

const main = new Set<string>();
const gguf = new Set<string>();
const famDir = join(a.dir!, 'families');
for (const f of existsSync(famDir) ? readdirSync(famDir).filter((x) => x.endsWith('.yaml')) : []) {
  const d = parse(readFileSync(join(famDir, f), 'utf8'));
  for (const b of d.branches ?? []) for (const v of b.variants ?? []) { main.add(v.repo); if (v.gguf) gguf.add(v.gguf); }
  for (const c of d.community ?? []) main.add(c.repo);
}
if (existsSync(join(a.dir!, 'media.yaml'))) for (const m of parse(readFileSync(join(a.dir!, 'media.yaml'), 'utf8')).models ?? []) main.add(m.repo);
if (existsSync(join(a.dir!, 'video.yaml'))) for (const m of parse(readFileSync(join(a.dir!, 'video.yaml'), 'utf8')).models ?? []) for (const r of [m.repo, m.gguf, ...(m.variants ?? []).map((v: { repo: string }) => v.repo)]) if (r) main.add(r);
const only = a.only ? new Set(a.only.split(',')) : undefined;
const todo = [...new Set([...main, ...gguf])].filter((r) => (!only || only.has(r)) && (!a.missing || !prev.repos[r] || prev.repos[r]!.error));

/** Set when Hugging Face answers 429: the rest stays as it was; run again with --missing after this many seconds. */
let limited = 0;
async function get(url: string): Promise<any> {
  for (let i = 0; ; i++) {
    if (limited) throw new Error('rate limit');
    const r = await fetch(url, { headers: UA, signal: AbortSignal.timeout(40_000) });
    if (r.ok) return r.json();
    if (r.status === 429) limited = Number(/t=(\d+)/.exec(r.headers.get('ratelimit') ?? '')?.[1] ?? r.headers.get('retry-after') ?? 300);
    else if (i >= 2 || r.status < 500) throw new Error(`HTTP ${r.status}`);
    else await new Promise((s) => setTimeout(s, 2000 * (i + 1)));
  }
}
const gb = (n: number) => Math.round(n / 1e7) / 100;
const QUANT = /(?:^|[-._/])((?:UD-)?(?:IQ\d(?:_[A-Z0-9]+)*|Q\d(?:_[A-Z0-9]+)*|MXFP4(?:_MOE)?|TQ\d_\d))(?=[-._/]|$)/i;

async function read(repo: string): Promise<HfRepo> {
  try {
    // one request per repo: blobs=true adds the size of every file
    const m = await get(`https://huggingface.co/api/models/${repo}?blobs=true`);
    const list = (m.siblings as Array<{ rfilename: string; size?: number }>).map((f) => ({ path: f.rfilename, size: f.size ?? 0 }));
    const out: HfRepo = { downloads: m.downloads, likes: m.likes, created: String(m.createdAt ?? '').slice(0, 10), gated: !!m.gated };
    const license = (m.tags as string[] | undefined)?.find((t) => t.startsWith('license:'))?.slice(8);
    if (license) out.license = license;
    if (gguf.has(repo)) {
      // a repo may hold two files with the same label (another folder, another variant): count the shards of one file only
      const sets = new Map<string, Map<string, number>>();
      for (const f of list) {
        if (!/\.gguf$/i.test(f.path) || /mmproj|imatrix|(^|[-_/])(mtp|draft|dspark|dflash|dfly|eagle)/i.test(f.path)) continue;
        const label = f.path.split('/').at(-1)!.match(QUANT)?.[1]?.toUpperCase() ?? f.path.match(QUANT)?.[1]?.toUpperCase();
        if (!label) continue;
        const name = f.path.replace(/-\d{5}-of-\d{5}(?=\.gguf$)/i, '');
        const files = sets.get(label) ?? new Map<string, number>();
        sets.set(label, files.set(name, (files.get(name) ?? 0) + f.size));
      }
      const quants: Record<string, number> = {};
      for (const [label, files] of sets) quants[label] = [...files].sort((x, y) => x[0].length - y[0].length || x[0].localeCompare(y[0]))[0]![1];
      out.quants = Object.fromEntries(Object.entries(quants).map(([k, v]) => [k, gb(v)] as const).sort((x, y) => x[1] - y[1]));
    }
    if (main.has(repo)) {
      const top = list.filter((f) => /\.safetensors$/i.test(f.path) && !/^(original|consolidated)/.test(f.path));
      const root = top.filter((f) => !f.path.includes('/'));
      const use = root.length ? root : top;
      if (use.length) out.bytesGB = gb(use.reduce((s, f) => s + f.size, 0));
      if (m.safetensors?.total) out.paramsB = Math.round(m.safetensors.total / 1e7) / 100;
    }
    return out;
  } catch (e) {
    return { ...prev.repos[repo], error: (e as Error).message };
  }
}

const repos: Record<string, HfRepo> = only || a.missing ? { ...prev.repos } : {};
const queue = [...todo];
await Promise.all(Array.from({ length: 5 }, async () => { for (let r = queue.shift(); r; r = queue.shift()) repos[r] = await read(r); }));
const sorted = Object.fromEntries(Object.entries(repos).filter(([r]) => main.has(r) || gguf.has(r)).sort(([x], [y]) => (x < y ? -1 : 1)));
writeFileSync(OUT, JSON.stringify({ asOf: a['as-of'], repos: sorted } satisfies HfData, null, 1) + '\n');
const bad = Object.entries(sorted).filter(([, v]) => v.error);
console.log(`${todo.length} read · ${Object.keys(sorted).length} repos in ${OUT} · ${bad.length} errors`);
for (const [r, v] of bad) console.log(`✗ ${r}: ${v.error}`);
for (const r of gguf) if (sorted[r] && !sorted[r]!.error && !Object.keys(sorted[r]!.quants ?? {}).length) console.log(`⚠ ${r}: no quantised files recognised`);
if (limited) console.log(`Hugging Face rate limit: run again with --missing in ${limited} s`);
if (bad.length) process.exitCode = 1;
