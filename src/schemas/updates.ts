// src/data/updates.yaml — the site's own change log, shown on /updates/ and in /rss.xml (newest first).
import { z } from 'astro/zod';
import { IsoDate, Slug } from './common';

export const UPDATE_KINDS = ['data', 'feature'] as const;

export const SiteUpdate = z.strictObject({
  /** stable id: the RSS guid and the #anchor on /updates/; never change it after publishing */
  id: Slug,
  /** the day it went live */
  date: IsoDate,
  kind: z.enum(UPDATE_KINDS),
  title: z.string().min(4).max(60),
  summary: z.string().min(10).max(400),
  /** site-relative paths of the pages concerned */
  links: z.array(z.strictObject({ label: z.string().min(2), path: z.string().regex(/^\/[^\s]*$/) })).default([]),
});
export const UpdatesFile = z.strictObject({ updates: z.array(SiteUpdate).min(1) }).superRefine((f, ctx) => {
  const seen = new Set<string>();
  f.updates.forEach((u, i) => {
    if (seen.has(u.id)) ctx.addIssue({ code: 'custom', path: ['updates', i, 'id'], message: `duplicate id "${u.id}"` });
    seen.add(u.id);
    const prev = f.updates[i - 1];
    if (prev && prev.date < u.date) ctx.addIssue({ code: 'custom', path: ['updates', i, 'date'], message: 'newest first' });
  });
});
export type SiteUpdateT = z.infer<typeof SiteUpdate>;
