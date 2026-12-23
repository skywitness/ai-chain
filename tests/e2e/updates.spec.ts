// /updates/, /rss.xml and the company share images (src/lib/updates.ts, src/lib/og-card.ts).
//   npx playwright test tests/e2e/updates.spec.ts --project=desktop
import { expect, test } from '@playwright/test';
import { urlFor } from '../helpers/env';

test('updates page: filtering by kind keeps only that kind, every event has a source', async ({ page }) => {
  await page.goto(urlFor('/updates/'), { waitUntil: 'load' });
  const items = page.locator('.evl__item');
  const total = await items.count();
  expect(total).toBeGreaterThan(20);
  expect(await page.locator('.evl__item .evl__src').count()).toBe(total);

  await page.locator('#ev-acquisition').check();
  const shown = page.locator('.evl__item:visible');
  const n = await shown.count();
  expect(n).toBeGreaterThan(0);
  expect(n).toBeLessThan(total);
  expect(await page.locator('.evl__item[data-kind="acquisition"]:visible').count()).toBe(n);
  // no day heading is left without events
  for (const day of await page.locator('.evl__day:visible').all()) expect(await day.locator('.evl__item:visible').count()).toBeGreaterThan(0);

  await page.locator('#ev-all').check();
  expect(await shown.count()).toBe(total);
});

test('rss.xml is well-formed, with unique ids and absolute links', async ({ page, request }) => {
  await page.goto(urlFor('/updates/'));
  const href = await page.locator('link[rel="alternate"][type="application/rss+xml"]').getAttribute('href');
  const res = await request.get(new URL(href ?? '', page.url()).href);
  expect(res.status()).toBe(200);
  const feed = await page.evaluate((xml) => {
    const doc = new DOMParser().parseFromString(xml, 'application/xml');
    const items = [...doc.querySelectorAll('item')];
    const text = (el: Element, tag: string) => el.querySelector(tag)?.textContent ?? '';
    return {
      error: doc.querySelector('parsererror')?.textContent ?? null,
      guids: items.map((i) => text(i, 'guid')),
      links: items.map((i) => text(i, 'link')),
      dates: items.map((i) => Date.parse(text(i, 'pubDate'))),
      empty: items.filter((i) => !text(i, 'title') || !text(i, 'description')).length,
    };
  }, await res.text());
  expect(feed.error).toBeNull();
  expect(feed.guids.length).toBeGreaterThan(20);
  expect(new Set(feed.guids).size).toBe(feed.guids.length);
  expect(feed.links.every((l) => /^https:\/\//.test(l))).toBe(true);
  expect(feed.dates.every((d, i) => Number.isFinite(d) && (i === 0 || d <= (feed.dates[i - 1] ?? 0)))).toBe(true);
  expect(feed.empty).toBe(0);
});

test('a company page has its own 1200×630 share image', async ({ page }) => {
  await page.goto(urlFor('/companies/tsmc/'));
  const og = await page.locator('meta[property="og:image"]').getAttribute('content');
  expect(og).toMatch(/\/og\/companies\/tsmc\.jpg$/);
  const size = await page.evaluate(async (src) => {
    const img = new Image();
    img.src = src;
    await img.decode();
    return [img.naturalWidth, img.naturalHeight];
  }, urlFor('/og/companies/tsmc.jpg'));
  expect(size).toEqual([1200, 630]);
});
