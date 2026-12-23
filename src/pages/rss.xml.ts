// /rss.xml: RSS 2.0 feed of the site's change log and recent industry events (src/lib/updates.ts).
import type { APIRoute } from 'astro';
import { createHash } from 'node:crypto';
import { TIMELINE_KIND } from '../components/company/labels';
import { absoluteUrl, companyHref } from '../lib/paths';
import { DISCLAIMER, LANG, SITE_DESCRIPTION, SITE_NAME } from '../lib/seo';
import { getRecentEvents, getSiteUpdates, RSS_PATH, UPDATE_KIND_LABELS } from '../lib/updates';

export const prerender = true;

const EVENT_DAYS = 45;
const EVENT_LIMIT = 80;

const esc = (s: string) =>
  s
    // characters XML 1.0 does not allow
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
/** Noon in Taiwan on the given day, as an RFC 822 date. */
const rfc822 = (iso: string) => new Date(`${iso}T12:00:00+08:00`).toUTCString();

interface Item {
  title: string;
  link: string;
  guid: string;
  date: string;
  category: string;
  description: string;
}

export const GET: APIRoute = async ({ site }) => {
  const items: Item[] = getSiteUpdates().map((u) => ({
    title: `本站更新：${u.title}`,
    link: absoluteUrl(`/updates/#${u.id}`, site),
    guid: `ai-chain-atlas:update:${u.id}`,
    date: u.date,
    category: UPDATE_KIND_LABELS[u.kind],
    description: u.summary,
  }));
  for (const e of await getRecentEvents(EVENT_DAYS, EVENT_LIMIT)) {
    const hash = createHash('sha1').update(e.title).digest('hex').slice(0, 10);
    items.push({
      title: `${e.nameZh}｜${e.title}`,
      link: absoluteUrl(`${companyHref(e.company)}#timeline`, site),
      guid: `ai-chain-atlas:event:${e.company}:${e.date}:${hash}`,
      date: e.date,
      category: TIMELINE_KIND[e.kind] ?? e.kind,
      description: [e.detail, `來源：${e.source.publisher}〈${e.source.title}〉${e.source.url}`].filter(Boolean).join('\n'),
    });
  }
  items.sort((a, b) => b.date.localeCompare(a.date));

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
<channel>
<title>${esc(SITE_NAME)}</title>
<link>${esc(absoluteUrl('/', site))}</link>
<atom:link href="${esc(absoluteUrl(RSS_PATH, site))}" rel="self" type="application/rss+xml"/>
<description>${esc(`${SITE_DESCRIPTION}${DISCLAIMER}。`)}</description>
<language>${LANG}</language>
<lastBuildDate>${rfc822(items[0]!.date)}</lastBuildDate>
${items
  .map(
    (i) => `<item>
<title>${esc(i.title)}</title>
<link>${esc(i.link)}</link>
<guid isPermaLink="false">${esc(i.guid)}</guid>
<pubDate>${rfc822(i.date)}</pubDate>
<category>${esc(i.category)}</category>
<description>${esc(i.description)}</description>
</item>`,
  )
  .join('\n')}
</channel>
</rss>
`;
  return new Response(xml, { headers: { 'Content-Type': 'application/rss+xml; charset=utf-8' } });
};
