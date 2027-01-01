// Shared checker of the topics built on topic-kit (機器人, 自駕車, AI 伺服器, 行事曆): schema, source keys, roster / glossary / model ids, robots named across files.
//   --dir <folder>   check a staging copy instead of src/data/<topic>
//   --only a,b       check some files only (catalogue files are catalog/<name>)
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import type { z } from 'astro/zod';
import { parse } from 'yaml';
import { loadRoster } from './registry';

export function checkTopic(topic: string, schemas: Record<string, z.ZodType>, catalog?: z.ZodType): never {
  const arg = (name: string) => { const i = process.argv.indexOf(name); return i > 0 ? process.argv[i + 1] : undefined; };
  const live = `src/data/${topic}`;
  const dir = arg('--dir') ?? live;
  const only = arg('--only')?.split(',');
  const read = (f: string) => parse(readFileSync(f, 'utf8'));
  const yamlIn = (d: string) => (existsSync(d) ? readdirSync(d).filter((f) => f.endsWith('.yaml')).map((f) => f.slice(0, -5)) : []);
  const roster = loadRoster();
  const models = new Set<string>((read('src/data/models-index.yaml').families as { id: string }[]).map((m) => m.id));
  const terms = new Set<string>(yamlIn('src/data/glossary-index').flatMap((f) => (read(`src/data/glossary-index/${f}.yaml`).terms as { id: string }[]).map((t) => t.id)));
  const learn = new Set<string>((read('src/data/curriculum.yaml').articles as { slug: string }[]).map((a) => a.slug));
  const errorsOf = new Map<string, string[]>();
  const fail = (f: string, m: string) => errorsOf.set(f, [...(errorsOf.get(f) ?? []), m]);

  const all = [...yamlIn(join(dir, 'catalog')).map((f) => `catalog/${f}`), ...Object.keys(schemas).filter((f) => existsSync(join(dir, `${f}.yaml`)))];
  // robots may be named by the other files: read every catalogue, also the live one when a staging folder is checked
  const robots = new Map<string, string>();
  for (const d of new Set([dir, live]))
    for (const f of yamlIn(join(d, 'catalog'))) {
      let list: { id?: string }[] = [];
      try { list = read(join(d, 'catalog', `${f}.yaml`))?.robots ?? []; } catch { /* reported below */ }
      for (const r of list) if (r.id) { if (robots.has(r.id) && robots.get(r.id) !== f) fail(`catalog/${f}`, `robot "${r.id}" is also in catalog/${robots.get(r.id)}`); else robots.set(r.id, f); }
    }

  const today = new Date().toISOString().slice(0, 10);
  let warnings = 0;
  const warn = (m: string) => { warnings++; console.log(`⚠ ${m}`); };
  const files = all.filter((f) => !only || only.includes(f));
  for (const f of files) {
    const path = join(dir, `${f}.yaml`);
    let raw: unknown;
    try { raw = read(path); } catch (e) { fail(f, `YAML: ${(e as Error).message}`); continue; }
    const r = (f.startsWith('catalog/') ? catalog! : schemas[f]!).safeParse(raw);
    if (!r.success) { for (const i of r.error.issues) fail(f, `${i.path.join('.')}: ${i.message}`); continue; }
    const d = r.data as { sources: Record<string, { url: string; accessed: string }> };
    const used = new Set<string>();
    const walk = (v: unknown, key: string, at: string): void => {
      if (Array.isArray(v)) return v.forEach((x, i) => walk(x, key, `${at}[${(x as { id?: string })?.id ?? i}]`));
      if (v && typeof v === 'object') { for (const [k, x] of Object.entries(v)) if (k !== 'sources') walk(x, k, at ? `${at}.${k}` : k); return; }
      if (typeof v !== 'string') return;
      if (['src', 'srcSpec', 'srcs', 'srcOutcome'].includes(key)) used.add(v);
      else if ((key === 'company' || key === 'companies') && !roster.has(v)) fail(f, `${at}: company "${v}" is not in the roster`);
      else if (key === 'learn' && !learn.has(v)) fail(f, `${at}: learn "${v}" is not in the curriculum`);
      else if (key === 'glossary' && !terms.has(v)) fail(f, `${at}: glossary "${v}" is not in the index`);
      else if (key === 'model' && !models.has(v)) fail(f, `${at}: model "${v}" is not in the index`);
      else if (key === 'robot' && !at.startsWith('costs') && !robots.has(v)) fail(f, `${at}: robot "${v}" is not in the catalogue`);
      else if (['released', 'date', 'saidOn', 'published'].includes(key) && !at.startsWith('rules') && topic !== 'calendar' && v > today) warn(`${f} ${at}: ${v} is in the future`);
    };
    walk(d, '', '');
    for (const k of used) if (!(k in d.sources)) fail(f, `unknown src key "${k}"`);
    for (const [k, s] of Object.entries(d.sources)) {
      if (!used.has(k)) warn(`${f}: source "${k}" is never used`);
      if (s.accessed > today) fail(f, `source "${k}": accessed is in the future`);
    }
    if (/(TODO|TBD|待查|待補|XXX)/.test(readFileSync(path, 'utf8'))) fail(f, 'placeholder text found');
  }
  let errors = 0;
  for (const f of files) {
    const list = errorsOf.get(f) ?? [];
    errors += list.length;
    console.log(list.length ? list.map((m) => `✗ ${f}: ${m}`).join('\n') : `✓ ${f}`);
  }
  console.log(`\n${files.length} files${robots.size ? ` · ${robots.size} robots` : ''} · ${errors} errors · ${warnings} warnings`);
  process.exit(errors ? 1 : 0);
}
