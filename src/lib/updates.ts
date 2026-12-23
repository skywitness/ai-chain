// Data behind /updates/, /rss.xml and the home page's 「最近更新」: the site's own change log
// (src/data/updates.yaml) and recent industry events, collected from every company page's 大事記.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { parse } from 'yaml';
import { getRosterCompany, isSegmentId, safeCollection, type SegmentId } from './collections';
import { UpdatesFile, type SiteUpdateT } from '../schemas/updates';

export const UPDATE_KIND_LABELS: Record<SiteUpdateT['kind'], string> = { data: '資料更新', feature: '新功能' };
export const RSS_PATH = '/rss.xml';

let updates: SiteUpdateT[] | undefined;
/** Newest first. Throws on an invalid file, so a mistake stops the build. */
export function getSiteUpdates(): SiteUpdateT[] {
  if (!updates || import.meta.env.DEV)
    updates = UpdatesFile.parse(parse(readFileSync(join(process.cwd(), 'src/data/updates.yaml'), 'utf8'))).updates;
  return updates;
}
/** The day of the latest site update. */
export const latestUpdateDate = (): string => getSiteUpdates()[0]!.date;

export interface IndustryEvent {
  company: string;
  nameZh: string;
  tier: number;
  segment: SegmentId | undefined;
  date: string; // YYYY-MM-DD
  title: string;
  detail?: string | undefined;
  kind: string;
  source: { title: string; url: string; publisher: string };
}

/** `days` before an ISO date. */
export function isoDaysBefore(iso: string, days: number): string {
  return new Date(Date.parse(`${iso}T00:00:00Z`) - days * 86_400_000).toISOString().slice(0, 10);
}

interface CompanyLike {
  nameZh: string;
  tier: number;
  primarySegment: { id: string };
  lastVerified: string;
  timeline: Array<Pick<IndustryEvent, 'date' | 'title' | 'detail' | 'kind'> & Partial<Pick<IndustryEvent, 'source'>>>;
}

let events: Promise<IndustryEvent[]> | undefined;
/**
 * Every dated and sourced company event, newest first. Only full dates count, and only events that had
 * already happened when the page was last checked (a 大事記 may also list planned dates).
 */
export function getIndustryEvents(): Promise<IndustryEvent[]> {
  if (!events || import.meta.env.DEV)
    events = safeCollection('companies').then((entries) => {
      const out: IndustryEvent[] = [];
      for (const e of entries) {
        const d = e.data as unknown as CompanyLike;
        const segment = d.primarySegment.id;
        for (const t of d.timeline) {
          if (!t.source || t.date.length !== 10 || t.date > d.lastVerified) continue;
          out.push({
            company: e.id,
            nameZh: d.nameZh,
            tier: getRosterCompany(e.id)?.tier ?? d.tier,
            segment: isSegmentId(segment) ? segment : undefined,
            date: t.date,
            title: t.title,
            detail: t.detail,
            kind: t.kind,
            source: { title: t.source.title, url: t.source.url, publisher: t.source.publisher },
          });
        }
      }
      return out.sort((a, b) => b.date.localeCompare(a.date) || a.tier - b.tier || a.company.localeCompare(b.company));
    });
  return events;
}

/**
 * Events of the last `days` days, counted back from the newest event (not from the build date).
 * With a `limit`, whole days are kept: a day that does not fit completely is left out.
 */
export async function getRecentEvents(days: number, limit = Infinity): Promise<IndustryEvent[]> {
  const all = await getIndustryEvents();
  const newest = all[0]?.date;
  if (!newest) return [];
  const from = isoDaysBefore(newest, days);
  const recent = all.filter((e) => e.date >= from);
  if (recent.length <= limit) return recent;
  const cut = recent[limit]!.date;
  return recent.slice(0, limit).filter((e) => e.date > cut);
}

export interface VerifiedCompany {
  id: string;
  date: string;
}
/** Companies checked most recently (newest first), `days` back from the latest check. */
export async function getRecentlyVerified(days: number): Promise<VerifiedCompany[]> {
  const all = (await safeCollection('companies'))
    .map((e) => ({ id: e.id, date: (e.data as unknown as CompanyLike).lastVerified }))
    .sort((a, b) => b.date.localeCompare(a.date) || a.id.localeCompare(b.id));
  const newest = all[0]?.date;
  return newest ? all.filter((c) => c.date >= isoDaysBefore(newest, days)) : [];
}
