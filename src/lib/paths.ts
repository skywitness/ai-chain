// URL helpers. Every internal URL in .astro/.ts goes through withBase() so the site works under a
// sub-path (GitHub Pages: BASE_PATH=/<repo>/). Routes use trailing slashes (trailingSlash: 'always').
// Owner: design-system agent.

/** Anything with an id: a plain id string or a content reference `{ collection, id }`. */
export type IdLike = string | { id: string };

const rawBase: string = import.meta.env.BASE_URL ?? '/';
/** The configured base path, always with leading and trailing slash ('/' or '/repo/'). */
export const BASE: string = `/${rawBase.replace(/^\/+|\/+$/g, '')}/`.replace(/\/{2,}/g, '/');

const EXTERNAL = /^(?:[a-z][a-z\d+.-]*:|\/\/)/i;

/** Normalise an IdLike to its id string. */
export function idOf(x: IdLike): string {
  return typeof x === 'string' ? x : x.id;
}

/**
 * Prefix a site-relative path with the base path.
 * - External URLs (https:, mailto:, //host) and pure fragments (#id) are returned unchanged.
 * - Paths already starting with the base are not prefixed twice.
 *   withBase('/learn/') → '/learn/' (base '/') or '/repo/learn/' (base '/repo/')
 */
export function withBase(path = '/'): string {
  if (EXTERNAL.test(path) || path.startsWith('#') || path.startsWith('?')) return path;
  if (BASE !== '/' && (path === BASE.slice(0, -1) || path.startsWith(BASE))) return path;
  return BASE + path.replace(/^\.?\/+/, '');
}

/** Remove the base path from a pathname, returning a path with a leading slash ('/repo/learn/' → '/learn/'). */
export function stripBase(pathname: string): string {
  if (BASE !== '/' && pathname.startsWith(BASE)) return `/${pathname.slice(BASE.length)}`;
  if (BASE !== '/' && pathname === BASE.slice(0, -1)) return '/';
  return pathname.startsWith('/') ? pathname : `/${pathname}`;
}

/** Ensure a trailing slash on a path without query or hash ('/learn' → '/learn/'). */
export function withTrailingSlash(path: string): string {
  const m = path.match(/^([^?#]*)(.*)$/);
  const p = m?.[1] ?? path;
  const rest = m?.[2] ?? '';
  if (p === '' || p.endsWith('/') || /\.[a-z\d]+$/i.test(p)) return path;
  return `${p}/${rest}`;
}

/** Absolute URL for canonical / OG tags. `site` comes from Astro.site (astro.config `site`). */
export function absoluteUrl(path: string, site: URL | string | undefined): string {
  if (EXTERNAL.test(path)) return path;
  const based = withBase(path);
  if (!site) return based;
  return new URL(based, site).href;
}

// ───────────── Section routes ─────────────
export const ROUTES = {
  home: '/',
  learn: '/learn/',
  chain: '/chain/',
  companies: '/companies/',
  models: '/models/',
  modelsCompare: '/models/compare/',
  /** 開源模型: hub (src/pages/models/open/), one page per family (/models/open/<id>/), all versions, and which machine to buy */
  openModels: '/models/open/',
  openCompare: '/models/open/compare/',
  openHardware: '/models/open/hardware/',
  openServers: '/models/open/servers/',
  openVideo: '/models/open/video/',
  trends: '/trends/',
  taiwan: '/taiwan/',
  memory: '/memory/',
  /** sub-pages of the memory topic: financial models (src/pages/memory/[company].astro) */
  memoryPhison: '/memory/phison/',
  memoryMicron: '/memory/micron/',
  /** 財報模型: hub of every company model (src/pages/forecast/index.astro); pages /forecast/<id>/ and the two above */
  forecast: '/forecast/',
  /** AI 工具: comparison hub (src/pages/tools/index.astro) and one page per tool (/tools/<id>/) */
  tools: '/tools/',
  /** 資安專題 (src/pages/security/index.astro) */
  security: '/security/',
  /** AI 伺服器供應鏈專題 (src/pages/servers/): hub, rack generations and chip roadmap, parts and suppliers, six shifts, outlook */
  servers: '/servers/',
  serversRacks: '/servers/racks/',
  serversParts: '/servers/parts/',
  serversTech: '/servers/tech/',
  serversFuture: '/servers/future/',
  /** 行事曆 (src/pages/calendar/index.astro): what comes next, collected from the topics, the trends and src/data/calendar/ */
  calendar: '/calendar/',
  /** 機器人專題 (src/pages/robots/): hub, all robots side by side, parts and suppliers, models and computers, what to buy, outlook */
  robots: '/robots/',
  robotsCompare: '/robots/compare/',
  robotsParts: '/robots/parts/',
  robotsBrains: '/robots/brains/',
  robotsStart: '/robots/start/',
  robotsFuture: '/robots/future/',
  /** 自駕車專題 (src/pages/driving/): hub, robotaxi and trucks by city, driver assistance on sale, technology, safety and rules, outlook */
  driving: '/driving/',
  drivingRobotaxi: '/driving/robotaxi/',
  drivingCars: '/driving/cars/',
  drivingTech: '/driving/tech/',
  drivingSafety: '/driving/safety/',
  drivingFuture: '/driving/future/',
  glossary: '/glossary/',
  sources: '/sources/',
  about: '/about/',
  /** 最近更新: change log and recent industry events (also /rss.xml) */
  updates: '/updates/',
} as const;
export type RouteKey = keyof typeof ROUTES;

/** Based href of a top-level section: sectionHref('companies') → '/companies/'. */
export function sectionHref(key: RouteKey): string {
  return withBase(ROUTES[key]);
}

// ───────────── Entity routes ─────────────
export const learnHref = (slug: IdLike): string => withBase(`/learn/${idOf(slug)}/`);
export const companyHref = (id: IdLike): string => withBase(`/companies/${idOf(id)}/`);
export const modelHref = (id: IdLike): string => withBase(`/models/${idOf(id)}/`);
export const openModelHref = (id: IdLike): string => withBase(`/models/open/${idOf(id)}/`);
export const segmentHref = (id: IdLike): string => withBase(`/chain/${idOf(id)}/`);
export const toolHref = (id: IdLike): string => withBase(`/tools/${idOf(id)}/`);
export const trendHref = (slug: IdLike): string => withBase(`/trends/${idOf(slug)}/`);
/** '/glossary/' or '/glossary/#hbm' */
export const glossaryHref = (termId?: IdLike): string =>
  withBase(termId ? `/glossary/#${encodeURIComponent(idOf(termId))}` : '/glossary/');
/** '/models/compare/?m=a,b' */
export const modelsCompareHref = (versionIds: readonly string[] = []): string =>
  withBase(versionIds.length ? `/models/compare/?m=${versionIds.map(encodeURIComponent).join(',')}` : '/models/compare/');

// ───────────── Primary navigation ─────────────
export interface NavItem {
  key: RouteKey;
  label: string;
  path: string;
  /** listed under the 「專題」 menu of the desktop header; phones and the footer list every section */
  topic?: boolean;
}
export const NAV_ITEMS: readonly NavItem[] = [
  { key: 'learn', label: '學習', path: ROUTES.learn },
  { key: 'chain', label: '產業鏈', path: ROUTES.chain },
  { key: 'companies', label: '公司', path: ROUTES.companies },
  { key: 'models', label: '大模型', path: ROUTES.models },
  { key: 'tools', label: 'AI 工具', path: ROUTES.tools },
  { key: 'trends', label: '趨勢', path: ROUTES.trends },
  { key: 'taiwan', label: '台灣', path: ROUTES.taiwan },
  { key: 'servers', label: 'AI 伺服器', path: ROUTES.servers, topic: true },
  { key: 'robots', label: '機器人', path: ROUTES.robots, topic: true },
  { key: 'driving', label: '自駕車', path: ROUTES.driving, topic: true },
  { key: 'security', label: '資安', path: ROUTES.security, topic: true },
  { key: 'memory', label: '記憶體', path: ROUTES.memory, topic: true },
  { key: 'forecast', label: '財報模型', path: ROUTES.forecast, topic: true },
  { key: 'calendar', label: '行事曆', path: ROUTES.calendar, topic: true },
  { key: 'glossary', label: '名詞', path: ROUTES.glossary },
];

/** Which primary section a pathname belongs to ('/repo/companies/tsmc/' → 'companies'). */
export function sectionOf(pathname: string): RouteKey | null {
  const p = stripBase(pathname);
  if (p === '/' || p === '') return 'home';
  for (const item of NAV_ITEMS) if (p === item.path || p.startsWith(item.path)) return item.key;
  if (p.startsWith(ROUTES.sources)) return 'sources';
  if (p.startsWith(ROUTES.about)) return 'about';
  if (p.startsWith(ROUTES.updates)) return 'updates';
  return null;
}
