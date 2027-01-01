// Route discovery shared by the e2e/a11y specs and the capture scripts.
//
//   ROUTES_FROM=quick       one page per template + the pages changed since origin/main (everyday updates)
//   ROUTES_FROM=dist        every dist/**/index.html (minus /dev/, /_astro/, /pagefind/); only for big redesigns
//   ROUTES="/ /chain/ …"    explicit list (comma, space or newline separated); "@file.txt" reads a file
//   ROUTES_FILTER=<regex>   keep only matching routes (e.g. "^/chain/")
//   ROUTES_LIMIT=<n>        keep the first n routes (after sorting)
// With neither ROUTES_FROM nor ROUTES, the route list is just "/".
import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { globSync } from 'tinyglobby';
import { DIST, ROOT, envList } from './env';

export type RouteSource = 'dist' | 'quick' | 'env' | 'default';
export interface RouteList {
  routes: string[];
  source: RouteSource;
  /** Set when discovery could not run (e.g. ROUTES_FROM=dist without a dist/ folder). */
  error?: string;
}

/** Directories inside dist/ that never hold site pages. */
const NON_PAGE_DIRS = ['_astro', 'pagefind', 'dev', 'data'];

/** Normalise a route to "/a/b/" form (query and hash kept). */
export function normalizeRoute(route: string): string {
  if (/^[A-Za-z]:[\\/]|^(Files|Program)\b/.test(route.trim()))
    throw new Error(
      `route "${route}" looks like a Windows path — Git Bash converted "/…" arguments. ` +
        'Write routes without the leading slash ("chain/,learn/what-is-ai/") or set MSYS_NO_PATHCONV=1.',
    );
  const m = route.trim().match(/^([^?#]*)(.*)$/);
  let path = (m?.[1] ?? '').replace(/\\/g, '/').replace(/\/{2,}/g, '/');
  const rest = m?.[2] ?? '';
  if (!path.startsWith('/')) path = `/${path}`;
  if (!path.endsWith('/') && !/\.[a-z0-9]+$/i.test(path)) path = `${path}/`;
  return path + rest;
}

/** Every page route in a build output folder, sorted (home first). */
export function routesFromDist(dist: string = DIST): string[] {
  if (!existsSync(dist)) return [];
  const files = globSync('**/index.html', {
    cwd: dist,
    ignore: NON_PAGE_DIRS.map((d) => `${d}/**`),
    expandDirectories: false,
  });
  return sortRoutes(files.map((f) => normalizeRoute(f.replace(/\\/g, '/').replace(/index\.html$/, ''))));
}

/** Routes from an env var value ("/a/ /b/", "a,b", or "@path/to/list.txt"). */
export function routesFromEnv(name = 'ROUTES'): string[] {
  const out: string[] = [];
  for (const item of envList(name)) {
    if (item.startsWith('@')) {
      const file = resolve(ROOT, item.slice(1));
      if (!existsSync(file)) throw new Error(`${name}: route list file not found: ${file}`);
      out.push(...readFileSync(file, 'utf8').split(/\r?\n/).map((l) => l.replace(/#.*$/, '').trim()).filter(Boolean));
    } else out.push(item);
  }
  return [...new Set(out.map(normalizeRoute))];
}

export function sortRoutes(routes: string[]): string[] {
  return [...new Set(routes)].sort((a, b) => (a === '/' ? -1 : b === '/' ? 1 : a.localeCompare(b)));
}

function applyFilters(routes: string[]): string[] {
  let out = routes;
  const filter = process.env['ROUTES_FILTER'];
  if (filter) {
    const re = new RegExp(filter);
    out = out.filter((r) => re.test(r));
  }
  const limit = Number(process.env['ROUTES_LIMIT'] ?? '');
  if (Number.isInteger(limit) && limit > 0) out = out.slice(0, limit);
  return out;
}

/** Pages whose own content or data file differs from origin/main (committed or not). */
function changedRoutes(): string[] {
  const git = (...args: string[]) => execFileSync('git', args, { cwd: ROOT, encoding: 'utf8' }).split(/\r?\n/).filter(Boolean);
  const prefix: Record<string, string> = { companies: 'companies', financials: 'companies', models: 'models', learn: 'learn', trends: 'trends', segments: 'chain' };
  try {
    return [...git('diff', '--name-only', 'origin/main'), ...git('ls-files', '--others', '--exclude-standard', 'src')].flatMap((f) => {
      const c = f.match(/^src\/content\/([a-z]+)\/([a-z0-9-]+)\.(?:mdx|yaml|json)$/);
      if (c?.[1] && prefix[c[1]]) return [`/${prefix[c[1]]}/${c[2]}/`];
      const t = f.match(/^src\/data\/tools\/([a-z0-9-]+)\.yaml$/);
      return t ? [`/tools/${t[1]}/`] : [];
    });
  } catch {
    return [];
  }
}

/** Resolve the route list from the environment (see the header comment). */
export function discoverRoutes(): RouteList {
  const from = (process.env['ROUTES_FROM'] ?? '').toLowerCase();
  if (from === 'dist' || from === 'quick') {
    if (!existsSync(resolve(DIST, 'index.html')))
      return { routes: [], source: from, error: `ROUTES_FROM=${from} but ${resolve(DIST, 'index.html')} does not exist — build first (npm run build)` };
    if (from === 'dist') return { routes: applyFilters(routesFromDist()), source: from };
    const built = new Set(routesFromDist());
    const picks = resolveTemplates().flatMap((t) => (t.resolved && !t.expectStatus ? [t.resolved] : []));
    return { routes: applyFilters(sortRoutes([...picks, ...changedRoutes(), ...routesFromEnv('ROUTES')]).filter((r) => built.has(r))), source: from };
  }
  const fromEnv = routesFromEnv('ROUTES');
  if (fromEnv.length) return { routes: applyFilters(fromEnv), source: 'env' };
  return { routes: applyFilters(['/']), source: 'default' };
}

/**
 * File-name–safe slug of a route: "/" → "home", "/chain/foundry-packaging/" → "chain_foundry-packaging".
 * Query strings are folded in ("/models/compare/?m=a,b" → "models_compare_m-a-b").
 */
export function routeSlug(route: string): string {
  const s = route
    .replace(/^\/+|\/+$/g, '')
    .replace(/[?#=&,]+/g, '-')
    .replace(/\//g, '_')
    .replace(/[^A-Za-z0-9_-]+/g, '-')
    .replace(/-{2,}/g, '-')
    .replace(/_-|-_/g, '_')
    .replace(/^[-_]+|[-_]+$/g, '');
  return s || 'home';
}

// ───────────────────────── templates (one URL per template) ─────────────────────────

export interface TemplateDef {
  /** Stable id used in test titles and reports. */
  id: string;
  /** zh-TW label for reports. */
  label: string;
  /** Fixed route for singleton templates. */
  route?: string;
  /** Detail templates: route prefix + content collection the slug comes from. */
  prefix?: string;
  collection?: string;
  /** Preferred representative entity (used if its file exists). */
  prefer?: string[];
  /** HTTP status the template is expected to answer with (404 page). */
  expectStatus?: number;
  /** Only test the template when this repo file exists (e.g. src/pages/404.astro). */
  requiresFile?: string;
}

export interface ResolvedTemplate extends TemplateDef {
  /** Route to test, or null when no representative exists yet. */
  resolved: string | null;
  reason?: string;
}

/** Page templates, per architecture §4.1. */
export const TEMPLATES: TemplateDef[] = [
  { id: 'home', label: '首頁', route: '/' },
  { id: 'learn-index', label: '學習路徑', route: '/learn/' },
  { id: 'learn-article', label: '學習文章', prefix: '/learn/', collection: 'learn', prefer: ['what-is-llm', 'what-is-ai'] },
  { id: 'chain-index', label: '產業鏈總覽', route: '/chain/' },
  { id: 'chain-segment', label: '環節頁', prefix: '/chain/', collection: 'segments', prefer: ['foundry-packaging'] },
  { id: 'companies-index', label: '公司資料庫', route: '/companies/' },
  { id: 'company-profile', label: '公司檔案', prefix: '/companies/', collection: 'companies', prefer: ['tsmc', 'nvidia'] },
  { id: 'models-index', label: '大模型總覽', route: '/models/' },
  { id: 'model-family', label: '模型系列', prefix: '/models/', collection: 'models', prefer: ['anthropic-claude'] },
  { id: 'models-compare', label: '模型比較', route: '/models/compare/' },
  { id: 'open-models', label: '開源模型', route: '/models/open/' },
  { id: 'open-family', label: '開源模型系列', route: '/models/open/openai-gpt-oss/' },
  { id: 'open-compare', label: '開源模型比較表', route: '/models/open/compare/' },
  { id: 'open-hardware', label: '跑開源模型的機器', route: '/models/open/hardware/' },
  { id: 'open-servers', label: 'AI 伺服器', route: '/models/open/servers/' },
  { id: 'open-video', label: '開源影片模型', route: '/models/open/video/' },
  { id: 'servers', label: 'AI 伺服器供應鏈', route: '/servers/' },
  { id: 'servers-racks', label: '每一代機櫃', route: '/servers/racks/' },
  { id: 'servers-parts', label: '伺服器零件', route: '/servers/parts/' },
  { id: 'servers-tech', label: '正在換的六件事', route: '/servers/tech/' },
  { id: 'servers-future', label: 'AI 伺服器的未來', route: '/servers/future/' },
  { id: 'calendar', label: '行事曆', route: '/calendar/' },
  { id: 'robots', label: '機器人專題', route: '/robots/' },
  { id: 'robots-compare', label: '機器人比較', route: '/robots/compare/' },
  { id: 'robots-parts', label: '機器人零件', route: '/robots/parts/' },
  { id: 'robots-brains', label: '機器人的大腦', route: '/robots/brains/' },
  { id: 'robots-start', label: '買一台機器人', route: '/robots/start/' },
  { id: 'robots-future', label: '機器人的未來', route: '/robots/future/' },
  { id: 'driving', label: '自駕車專題', route: '/driving/' },
  { id: 'driving-robotaxi', label: '無人計程車與卡車', route: '/driving/robotaxi/' },
  { id: 'driving-cars', label: '輔助駕駛比較', route: '/driving/cars/' },
  { id: 'driving-tech', label: '自駕車技術', route: '/driving/tech/' },
  { id: 'driving-safety', label: '自駕車安全與法規', route: '/driving/safety/' },
  { id: 'driving-future', label: '自駕車的未來', route: '/driving/future/' },
  { id: 'tools-index', label: 'AI 工具', route: '/tools/' },
  { id: 'tool-agent', label: '工具頁（會動手的 Agent）', route: '/tools/claude-duet/' },
  { id: 'tool-local', label: '工具頁（流程與本機工具，段落較少）', route: '/tools/ollama/' },
  { id: 'security', label: '資安專題', route: '/security/' },
  { id: 'trends-index', label: '未來趨勢', route: '/trends/' },
  { id: 'trend-article', label: '趨勢文章', prefix: '/trends/', collection: 'trends' },
  { id: 'taiwan', label: '台灣供應鏈', route: '/taiwan/' },
  { id: 'glossary', label: '名詞解釋', route: '/glossary/' },
  { id: 'sources', label: '資料來源', route: '/sources/' },
  { id: 'about', label: '關於本站', route: '/about/' },
  { id: 'updates', label: '最近更新', route: '/updates/' },
  { id: 'not-found', label: '找不到頁面', route: '/qa-missing-page-404/', expectStatus: 404, requiresFile: 'src/pages/404.astro' },
];

function collectionIds(collection: string): string[] {
  const dir = resolve(ROOT, 'src/content', collection);
  if (!existsSync(dir)) return [];
  return readdirSync(dir)
    .filter((f) => /\.(mdx|md|json|ya?ml)$/.test(f) && !f.startsWith('_'))
    .map((f) => f.replace(/\.(mdx|md|json|ya?ml)$/, ''))
    .sort();
}

/**
 * Pick one URL per template.
 *   A11Y_ROUTES="id=/route/ …" or "/route/ …" overrides (ids are matched by prefix/route otherwise).
 *   With ROUTES_FROM=dist the representative must exist in dist/.
 */
export function resolveTemplates(defs: TemplateDef[] = TEMPLATES): ResolvedTemplate[] {
  const overrides = new Map<string, string>();
  const extra: string[] = [];
  for (const item of envList('A11Y_ROUTES')) {
    const m = item.match(/^([a-z0-9-]+)=(.+)$/);
    if (m?.[1] && m[2]) overrides.set(m[1], normalizeRoute(m[2]));
    else extra.push(normalizeRoute(item));
  }
  const distRoutes = ['dist', 'quick'].includes((process.env['ROUTES_FROM'] ?? '').toLowerCase()) ? new Set(routesFromDist()) : null;

  const out: ResolvedTemplate[] = defs.map((t) => {
    const ov = overrides.get(t.id);
    if (ov) return { ...t, resolved: ov };
    if (t.requiresFile && !existsSync(resolve(ROOT, t.requiresFile)))
      return { ...t, resolved: null, reason: `${t.requiresFile} 尚不存在` };
    if (t.route) {
      if (distRoutes && !t.expectStatus && !distRoutes.has(t.route)) return { ...t, resolved: null, reason: `dist/ 中沒有 ${t.route}` };
      return { ...t, resolved: t.route };
    }
    if (t.prefix && t.collection) {
      let ids = collectionIds(t.collection);
      if (distRoutes) ids = ids.filter((id) => distRoutes.has(`${t.prefix}${id}/`));
      const pick = (t.prefer ?? []).find((p) => ids.includes(p)) ?? ids[0];
      return pick
        ? { ...t, resolved: `${t.prefix}${pick}/` }
        : { ...t, resolved: null, reason: `src/content/${t.collection}/ 還沒有內容` };
    }
    return { ...t, resolved: null, reason: 'template has neither route nor collection' };
  });
  extra.forEach((r, i) => out.push({ id: `extra-${i + 1}`, label: r, route: r, resolved: r }));
  return out;
}
