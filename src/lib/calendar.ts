// 行事曆 (/calendar/, home page): what comes next, from four places so that no date is written twice — src/data/calendar/*.yaml,
// the roadmaps of the AI 伺服器, 機器人 and 自駕車 topics, and the expected milestones of the trend articles.
import { EVENT_KINDS, calendarFile, type CalendarFile } from '../schemas/calendar';
import { getTrendViews } from '../components/trend/trend-meta';
import { safeCollection } from './collections';
import { getFuture as drivingFuture } from './driving';
import { ROUTES, trendHref, withBase } from './paths';
import { getFuture as robotsFuture } from './robots';
import { getFuture as serversFuture } from './servers';
import { loadFile, type FutureT } from './topic-kit';
import type { SourceT } from '../schemas/common';

export type CalKind = (typeof EVENT_KINDS)[number] | 'build';
export const CAL_KINDS: Record<CalKind, string> = { earnings: '財報', data: '定期數據', show: '展覽與發表會', product: '產品與技術', build: '產能與部署', policy: '法規與判決', market: '上市與併購' };

export interface CalItem {
  id: string;
  /** YYYY, YYYY-MM or YYYY-MM-DD */
  date: string;
  end?: string | undefined;
  note?: string | undefined;
  kind: CalKind;
  title: string;
  /** what to look at on that day */
  look?: string | undefined;
  companies: string[];
  /** the date is published, not inferred */
  confirmed: boolean;
  href?: string | undefined;
  source?: Pick<SourceT, 'url' | 'title' | 'publisher'> | undefined;
  /** the page that tracks it: 機器人, 趨勢… */
  from?: string | undefined;
}
/** The day the site is built, in Taiwan; the page itself hides what has passed since */
export const TODAY = new Date(Date.now() + 8 * 3_600_000).toISOString().slice(0, 10);
const pad = (d: string, fill: string) => d + fill.slice(d.length);
/** Last day an item is still ahead: the day itself, or the end of its month or year */
export const lastDay = (i: Pick<CalItem, 'date' | 'end'>): string => i.end ?? pad(i.date, '9999-12-31');

const files = (['money', 'industry'] as const).flatMap((f) => loadFile('calendar', f, calendarFile) ?? []);
export const calendarAsOf = (): string => files.map((f) => f.asOf).sort().at(-1) ?? TODAY;
const own = (f: CalendarFile): CalItem[] =>
  f.events.map((e) => ({ id: e.id, date: e.date, end: e.end, note: e.dateNote, kind: e.kind, title: e.title, look: e.look, companies: e.companies, confirmed: e.certainty === 'confirmed', href: e.path && withBase(e.path), source: f.sources[e.src] }));
/** What comes every month, by day of the month */
export const monthlyItems = () =>
  files.flatMap((f) => f.monthly.map((m) => ({ ...m, href: m.path && withBase(m.path), source: f.sources[m.src] }))).sort((a, b) => a.day - b.day);

const KIND_OF: Record<FutureT['roadmap'][number]['kind'], CalKind> = { product: 'product', tech: 'product', capacity: 'build', deploy: 'build', policy: 'policy', standard: 'policy' };
const fromTopic = (from: string, path: string, d: FutureT | undefined): CalItem[] =>
  (d?.roadmap ?? []).map((x, i) => ({
    id: `${path.replace(/\W+/g, '')}-${i}`, date: x.when, note: x.whenNote, kind: KIND_OF[x.kind], title: `${x.who.name}：${x.what}`, companies: x.who.company ? [x.who.company] : [],
    confirmed: x.certainty === 'scheduled', href: `${withBase(path)}#roadmap`, source: d!.sources[x.src], from,
  }));

async function fromTrends(): Promise<CalItem[]> {
  const sources = new Map((await safeCollection('trends')).map((e) => [e.id, (e.data as { sources: SourceT[] }).sources]));
  return (await getTrendViews()).flatMap((t) =>
    t.milestones.filter((m) => m.status === 'expected').map((m, i) => ({
      id: `${t.id}-${i}`, date: m.date, kind: t.category === 'policy' ? ('policy' as const) : t.category === 'market' ? ('market' as const) : ('product' as const), title: m.label, companies: [],
      confirmed: false, href: `${trendHref(t.id)}#trend-milestones`, source: sources.get(t.id)?.find((s) => s.key === m.src), from: '趨勢',
    })),
  );
}

let all: Promise<CalItem[]> | undefined;
/** Everything still ahead, soonest first; a month without a day comes after the days of that month. */
export function getCalendar(): Promise<CalItem[]> {
  all ??= (async () => {
    const list = [
      ...files.flatMap(own), ...fromTopic('AI 伺服器', ROUTES.serversFuture, serversFuture()), ...fromTopic('機器人', ROUTES.robotsFuture, robotsFuture()), ...fromTopic('自駕車', ROUTES.drivingFuture, drivingFuture()), ...(await fromTrends()),
    ];
    return list.filter((i) => lastDay(i) >= TODAY).sort((a, b) => pad(a.date, '9999-99-99').localeCompare(pad(b.date, '9999-99-99')) || Number(b.confirmed) - Number(a.confirmed));
  })();
  return all;
}
/** The next dated items for the home page: exact days from the calendar files only */
export const getUpcoming = async (n: number): Promise<CalItem[]> => (await getCalendar()).filter((i) => i.date.length === 10 && !i.from).slice(0, n);

const WEEK = '日一二三四五六';
/** 「1 月 5 日（二）」, 「3 月 15 日到 19 日」, 「2 月」, 「2027 年」 */
export function dayText({ date, end }: Pick<CalItem, 'date' | 'end'>): string {
  const [y, m, d] = date.split('-').map(Number);
  if (!m) return `${y} 年`;
  if (!d) return `${m} 月`;
  if (end && end !== date) return `${m} 月 ${d} 日到 ${end.slice(5, 7) === date.slice(5, 7) ? '' : `${Number(end.slice(5, 7))} 月 `}${Number(end.slice(8))} 日`;
  return `${m} 月 ${d} 日（${WEEK[new Date(`${date}T00:00:00Z`).getUTCDay()]}）`;
}
