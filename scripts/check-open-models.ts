// 檢查開源模型專題的資料（src/data/open-models/，或 --dir 指定的暫存區）。
//   npx tsx scripts/check-open-models.ts [--dir research/staging/open-models] [--only alibaba-qwen,media]
// 檢查：格式、來源 key、名冊公司、模型系列與版本 id、機器與模型的互相引用，並用 hf.json 核對參數量、授權與檔案大小。
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { basename, join } from 'node:path';
import { parseArgs } from 'node:util';
import { parse } from 'yaml';
import { openFamily, openMachines, openServers, openMedia, openVideo, type HfData } from '../src/schemas/open-models';
import { loadRoster } from './lib/registry';

const { values: a } = parseArgs({ options: { dir: { type: 'string', default: 'src/data/open-models' }, only: { type: 'string' } } });
const dir = a.dir!;
const only = a.only?.split(',');
const read = (f: string) => parse(readFileSync(f, 'utf8'));
const roster = loadRoster();
const models = new Set<string>((read('src/data/models-index.yaml').families as { id: string }[]).map((m) => m.id));
const versionsOf = (id: string): Set<string> => {
  const f = `src/content/models/${id}.mdx`;
  const fm = existsSync(f) ? readFileSync(f, 'utf8').match(/^---\r?\n([\s\S]*?)\r?\n---/)?.[1] : undefined;
  return new Set(fm ? (parse(fm).versions as { id: string }[]).map((v) => v.id) : []);
};
const hfFile = [join(dir, 'hf.json'), 'src/data/open-models/hf.json'].find(existsSync);
const hf: HfData = hfFile ? JSON.parse(readFileSync(hfFile, 'utf8')) : { asOf: '', repos: {} };
let errors = 0;
let warnings = 0;
const variantIds = new Set<string>();

const files = [...(existsSync(join(dir, 'families')) ? readdirSync(join(dir, 'families')).filter((f) => f.endsWith('.yaml')).map((f) => join(dir, 'families', f)) : []), ...['media.yaml', 'video.yaml', 'machines.yaml', 'servers.yaml'].map((f) => join(dir, f)).filter(existsSync)];
for (const f of files) {
  const name = basename(f, '.yaml');
  const skip = only && !only.includes(name);
  const bad: string[] = [];
  const warn: string[] = [];
  let raw: any;
  try { raw = read(f); } catch (e) { console.log(`✗ ${f}: YAML parse error: ${(e as Error).message}`); errors++; continue; }
  const r = (name === 'media' ? openMedia : name.startsWith('video') ? openVideo : name === 'machines' ? openMachines : name === 'servers' ? openServers : openFamily).safeParse(raw);
  if (!r.success) bad.push(...r.error.issues.map((i) => `schema: ${i.path.join('.')}: ${i.message}`));
  else {
    const d: any = r.data;
    const used = new Set<string>();
    const walk = (v: unknown, key = ''): void => {
      if (Array.isArray(v)) v.forEach((x) => walk(x, key));
      else if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) { if (k === 'sources') continue; if (/^(src|srcPrice|srcSpec|srcPower|srcTwd|memorySrc)$/.test(k)) for (const y of [x].flat()) if (typeof y === 'string') used.add(y); walk(x, k); }
      else if (key === 'company' && typeof v === 'string' && !roster.has(v)) bad.push(`company "${v}" is not in the roster`);
    };
    walk(d);
    for (const k of used) if (!(k in d.sources)) bad.push(`unknown src key "${k}"`);
    for (const k of Object.keys(d.sources)) if (!used.has(k)) warn.push(`source "${k}" is never used`);
    if (name === 'media') for (const m of d.models) { if (m.model && !models.has(m.model)) bad.push(`${m.id}: model "${m.model}" is not in the index`); if (m.memoryGB && !m.memorySrc) bad.push(`${m.id}: memoryGB needs memorySrc`); }
    else if (name.startsWith('video')) for (const m of d.models) {
      if (m.model && !models.has(m.model)) bad.push(`${m.id}: model "${m.model}" is not in the index`);
      for (const r of [m.repo, m.gguf, ...m.variants.map((v: any) => v.repo)]) if (r) { const h = hf.repos[r]; if (!h) warn.push(`${m.id}: ${r} is not in hf.json (run scripts/harvest/open-models.ts)`); else if (h.error) bad.push(`${m.id}: ${r} could not be read (${h.error})`); }
    }
    else if (name === 'servers') { for (const s of d.speeds) if (s.variant && !variantIds.has(s.variant)) bad.push(`speeds: unknown variant "${s.variant}"`); }
    else if (name === 'machines') {
      for (const b of d.builds) for (const x of b.runs) if (!variantIds.has(x.variant)) bad.push(`build ${b.id}: unknown variant "${x.variant}"`);
      for (const s of d.speeds) if (s.variant && !variantIds.has(s.variant)) bad.push(`speeds: unknown variant "${s.variant}"`);
    } else {
      if (d.id !== name) bad.push(`id "${d.id}" must match the file name`);
      if (d.model && !models.has(d.model)) bad.push(`model "${d.model}" is not in the index`);
      const known = d.model ? versionsOf(d.model) : new Set<string>();
      for (const b of d.branches) for (const v of b.variants) {
        if (variantIds.has(v.id)) bad.push(`variant id "${v.id}" is used by another family`);
        variantIds.add(v.id);
        if (v.version && !known.has(v.version)) bad.push(`${v.id}: version "${v.version}" is not in src/content/models/${d.model}.mdx`);
        const h = hf.repos[v.repo];
        if (!h) { warn.push(`${v.id}: ${v.repo} is not in hf.json (run scripts/harvest/open-models.ts)`); continue; }
        if (h.error) bad.push(`${v.id}: ${v.repo} could not be read (${h.error})`);
        if (h.paramsB && Math.abs(h.paramsB / v.totalB - 1) > 0.12) warn.push(`${v.id}: totalB ${v.totalB} but the files hold ${h.paramsB} B`);
        if (h.created && String(v.released).slice(0, 7) < h.created.slice(0, 7)) warn.push(`${v.id}: released ${v.released} but the repo was created ${h.created}`);
        const open = ['apache-2.0', 'mit'].includes(h.license ?? '');
        if (open && v.commercial !== 'yes') warn.push(`${v.id}: licence tag ${h.license} but commercial is "${v.commercial}"`);
        if (/apache|^mit$/i.test(v.license) && !open) warn.push(`${v.id}: licence "${v.license}" but the tag says ${h.license}`);
        if (v.gguf && !Object.keys(hf.repos[v.gguf]?.quants ?? {}).length) warn.push(`${v.id}: no quantised sizes for ${v.gguf}`);
      }
      for (const c of d.community) if (hf.repos[c.repo]?.error) bad.push(`community ${c.name}: ${c.repo} could not be read (${hf.repos[c.repo]!.error})`);
    }
  }
  if (/(TODO|TBD|待查|待補|XXX)/.test(readFileSync(f, 'utf8'))) bad.push('placeholder text found');
  if (skip) continue;
  errors += bad.length;
  warnings += warn.length;
  console.log([...bad.map((m) => `✗ ${name}: ${m}`), ...warn.map((m) => `⚠ ${name}: ${m}`)].join('\n') || `✓ ${name}`);
}
console.log(`\n${files.length} files · ${variantIds.size} variants · ${errors} errors · ${warnings} warnings`);
process.exit(errors ? 1 : 0);
