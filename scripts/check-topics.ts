// Validate the AI 工具 and 資安 topic data (src/data/tools/*.yaml, src/data/security/*.yaml, or given paths such as staging copies).
//   npx tsx scripts/check-topics.ts [files…]
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { basename } from 'node:path';
import { parse } from 'yaml';
import { aiTool, openSourceProjects } from '../src/schemas/tools';
import { securityCategories, securityDeals, securityIncidents, securityMarket } from '../src/schemas/security';
import { loadRoster } from './lib/registry';

const SHARED = { 'open-source-projects': openSourceProjects, categories: securityCategories, market: securityMarket, deals: securityDeals, incidents: securityIncidents } as const; // every file that is not one tool
const roster = loadRoster();
const yamlIn = (dir: string) => (existsSync(dir) ? readdirSync(dir).filter((f) => f.endsWith('.yaml')) : []);
const read = (f: string) => parse(readFileSync(f, 'utf8'));
const toolIds = new Set(yamlIn('src/data/tools').map((f) => basename(f, '.yaml')));
const learn = new Set<string>((read('src/data/curriculum.yaml').articles as { slug: string }[]).map((a) => a.slug));
const families = new Set<string>((read('src/data/models-index.yaml').families as { id: string }[]).map((m) => m.id));
const terms = new Set<string>(yamlIn('src/data/glossary-index').flatMap((f) => (read(`src/data/glossary-index/${f}`).terms as { id: string }[]).map((t) => t.id)));

const files = process.argv.length > 2 ? process.argv.slice(2) : [...yamlIn('src/data/tools').map((f) => `src/data/tools/${f}`), ...yamlIn('src/data/security').map((f) => `src/data/security/${f}`), ...(existsSync('src/data/open-source-projects.yaml') ? ['src/data/open-source-projects.yaml'] : [])];
for (const f of files) if (!(basename(f, '.yaml') in SHARED)) toolIds.add(basename(f, '.yaml')); // staging copies may point at each other
let errors = 0;
let warnings = 0;

for (const f of files) {
  const name = basename(f, '.yaml');
  const found: string[] = [];
  const isShared = name in SHARED;
  let data: any;
  try { data = read(f); } catch (e) { console.log(`✗ ${f}: YAML parse error: ${(e as Error).message}`); errors++; continue; }
  const r = (isShared ? SHARED[name as keyof typeof SHARED] : aiTool).safeParse(data);
  if (!r.success) found.push(...r.error.issues.map((i) => `schema: ${i.path.join('.')}: ${i.message}`));
  else {
    const d: any = r.data;
    const used = new Set<string>();
    const walk = (v: unknown, key = ''): void => {
      if (Array.isArray(v)) v.forEach((x) => walk(x, key));
      else if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) { if (k !== 'sources') { if (k === 'src' && typeof x === 'string') used.add(x); walk(x, k); } }
      else if (key === 'company' && typeof v === 'string' && !roster.has(v)) found.push(`company "${v}" is not in the roster`);
      else if (key === 'glossary' && typeof v === 'string' && !terms.has(v)) found.push(`glossary "${v}" is not in the index`);
      else if (key === 'relatedLearn' && typeof v === 'string' && !learn.has(v)) found.push(`article "${v}" is not in the curriculum`);
      else if (key === 'family' && typeof v === 'string' && !families.has(v)) found.push(`model family "${v}" is not in the index`);
      else if ((key === 'alternatives' || key === 'tools') && typeof v === 'string' && !toolIds.has(v)) found.push(`tool "${v}" does not exist`);
    };
    walk(d);
    for (const k of used) if (!(k in d.sources)) found.push(`unknown src key "${k}"`);
    for (const k of Object.keys(d.sources)) if (!used.has(k)) { warnings++; console.log(`⚠ ${f}: source "${k}" is never used`); }
    if (!isShared && d.id !== name) found.push(`id "${d.id}" must match the file name`);
    const dup = (list: string[], what: string) => list.forEach((x, i) => list.indexOf(x) !== i && found.push(`duplicate ${what} "${x}"`));
    if (name === 'categories') { dup(d.categories.map((c: any) => c.id), 'category'); dup(d.companies.map((c: any) => c.company), 'company'); }
    if (name === 'incidents') dup(d.incidents.map((i: any) => i.id), 'incident');
  }
  if (/(TODO|TBD|待查|待補|XXX)/.test(readFileSync(f, 'utf8'))) found.push('placeholder text found');
  errors += found.length;
  console.log(found.length ? found.map((m) => `✗ ${f}: ${m}`).join('\n') : `✓ ${f}`);
}
console.log(`\n${files.length} files · ${errors} errors · ${warnings} warnings`);
process.exit(errors ? 1 : 0);
