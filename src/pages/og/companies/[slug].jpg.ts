// /og/companies/<id>.jpg: the share image of one company page (src/lib/og-card.ts), prerendered at build time.
import type { APIRoute, GetStaticPaths } from 'astro';
import { OWNERSHIP_LABELS, STATUS_LABELS } from '../../../components/company/labels';
import { SEGMENTS, getRoster, getRosterCompany, segmentMeta } from '../../../lib/collections';
import { renderOgCard } from '../../../lib/og-card';
import { SITE_NAME, SITE_NAME_EN } from '../../../lib/seo';

export const prerender = true;

export const getStaticPaths = (() =>
  [...new Set(getRoster().map((r) => r.id))].map((slug) => ({ params: { slug } }))) satisfies GetStaticPaths;

const SEGMENT_ORDER = SEGMENTS.map((s) => s.id);
const sameName = (a: string, b: string) =>
  a.normalize('NFKC').toLowerCase().replace(/\s+/g, '') === b.normalize('NFKC').toLowerCase().replace(/\s+/g, '');

function card(slug: string): Promise<Buffer> {
  const c = getRosterCompany(slug);
  const seg = c && segmentMeta(c.segment);
  if (!c || !seg) throw new Error(`[og] unknown company "${slug}"`);
  const listings = c.listings.slice(0, 2).map((l) => `${l.exchange} ${l.ticker}`);
  return renderOgCard({
    title: c.nameZh,
    subtitle: sameName(c.nameZh, c.name) ? undefined : c.name,
    text: c.role,
    segmentTitle: seg.title,
    segmentId: seg.id,
    layerId: seg.layer,
    tags: [
      ...(c.status === 'active' ? [] : [STATUS_LABELS[c.status] ?? c.status]),
      ...(listings.length ? listings : [OWNERSHIP_LABELS[c.ownership] ?? c.ownership]),
      c.hq.cityZh,
    ].filter(Boolean),
    segmentIds: SEGMENT_ORDER,
    siteName: SITE_NAME,
    siteNameEn: SITE_NAME_EN,
  });
}

// A build asks for the cards one after another; rendering a few ahead lets sharp use every core.
const AHEAD = 12;
const ids = [...new Set(getRoster().map((r) => r.id))];
const pending = new Map<string, Promise<Buffer>>();
function start(slug: string): Promise<Buffer> {
  let p = pending.get(slug);
  if (!p) {
    p = card(slug);
    p.catch(() => undefined); // reported by the request that awaits it
    pending.set(slug, p);
  }
  return p;
}

export const GET: APIRoute = async ({ params }) => {
  const slug = String(params['slug'] ?? '');
  if (import.meta.env.PROD) for (const id of ids.slice(ids.indexOf(slug), ids.indexOf(slug) + AHEAD)) start(id);
  const jpg = await start(slug);
  pending.delete(slug);
  return new Response(new Uint8Array(jpg), { headers: { 'Content-Type': 'image/jpeg' } });
};
