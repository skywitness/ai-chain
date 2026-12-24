// 2D plates (src/components/plates/art/<id>.astro): every drawing is on its page, readable, and its steps work.
//   ROUTES_FROM=dist npx playwright test tests/e2e/plates.spec.ts
// Per plate, on desktop and mobile: no 3D element for that id · every step switches the current button, the caption
// and data-step · in every step the stage shows a drawing, no text is tiny, clipped or on top of other text.
import { readdirSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test, type Locator } from '@playwright/test';
import { ROOT, urlFor } from '../helpers/env';

/** One page that embeds each plate (add a line together with a new drawing). */
const PAGES: Record<string, string> = {
  'agent-harness': '/tools/',
  'agent-loop': '/chain/apps-agents/',
  'agent-security': '/security/',
  attention: '/learn/transformer-and-attention/',
  'chain-panorama': '/chain/',
  'chip-floorplan': '/chain/eda-ip-design/',
  'cloud-globe': '/chain/cloud-neocloud/',
  'company-globe': '/companies/',
  'embedding-space': '/learn/tokens-and-embeddings/',
  energy: '/chain/energy-power/',
  'euv-litho': '/chain/semi-equipment-materials/',
  'learn-mountain': '/learn/',
  'memory-fab-map': '/memory/',
  'model-galaxy': '/models/',
  network: '/chain/networking-optics/',
  'neural-net': '/learn/neural-networks-101/',
  'physical-ai': '/chain/physical-ai/',
  'roadmap-tunnel': '/trends/',
  'scaling-surface': '/learn/scaling-laws/',
  'taiwan-map': '/taiwan/',
  'train-infer': '/chain/devtools-data-mlops/',
};
const plates = readdirSync(join(ROOT, 'src/components/plates/art')).map((f) => f.replace(/\.astro$/, ''));

/** Texts of the current step that are too small, outside the stage, or overlapping another text. */
const textProblems = (stage: Locator, min: number) =>
  stage.evaluate((root, minPx) => {
    const S = root.getBoundingClientRect();
    const out = new Set<string>();
    const seen: Array<[DOMRect, string]> = [];
    for (const el of root.querySelectorAll<HTMLElement | SVGElement>('*')) {
      const own = [...el.childNodes].filter((n) => n.nodeType === 3 && n.textContent?.trim());
      if (!own.length || el.closest('title,style,.sr-only') || !el.getClientRects().length || !el.checkVisibility()) continue; // Chromium calls SVG text in a hidden <g> visible, but it has no boxes
      const cs = getComputedStyle(el);
      if (cs.visibility === 'hidden' || Number(cs.opacity) === 0) continue;
      const range = document.createRange();
      range.setStartBefore(own[0]!);
      range.setEndAfter(own.at(-1)!);
      const r = range.getBoundingClientRect();
      if (r.width < 1) continue;
      const m = el instanceof SVGGraphicsElement ? el.getScreenCTM() : null;
      const px = parseFloat(cs.fontSize) * (m ? Math.hypot(m.a, m.b) : 1);
      const text = own.map((n) => n.textContent?.trim()).join(' ').slice(0, 24);
      if (px < minPx - 0.5) out.add(`${px.toFixed(1)}px: ${text}`);
      if (r.left < S.left - 2 || r.right > S.right + 2 || r.top < S.top - 2 || r.bottom > S.bottom + 2) out.add(`clipped: ${text}`);
      let alpha = 1;
      for (let x: Element | null = el; x && x !== root; x = x.parentElement) alpha *= Number(getComputedStyle(x).opacity);
      if (alpha < 0.4) continue;
      for (const [q, t] of seen)
        if (Math.min(q.right, r.right) - Math.max(q.left, r.left) > 3 && Math.min(q.bottom, r.bottom) - Math.max(q.top, r.top) > 5) out.add(`overlap: ${text} × ${t}`);
      seen.push([r, text]);
    }
    return [...out];
  }, min);

test('every drawing has a page in this spec', () => {
  expect(plates.filter((id) => !PAGES[id])).toEqual([]);
});

for (const id of plates.filter((p) => PAGES[p])) {
  test(`plate ${id}`, { tag: '@plate' }, async ({ page }, testInfo) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto(urlFor(PAGES[id]!), { waitUntil: 'load' });
    const figure = page.locator(`figure.plate[data-scene="${id}"]`).first();
    await figure.scrollIntoViewIfNeeded();
    await expect(page.locator(`ai-scene[data-id="${id}"]`)).toHaveCount(0);
    const el = figure.locator('ai-plate');
    const stage = figure.locator('.plate__stage');
    const box = await stage.boundingBox();
    expect(box?.height ?? 0, 'the stage has a drawing').toBeGreaterThan(120);

    const min = testInfo.project.use.isMobile ? 11 : 12;
    const buttons = figure.locator('.plate__step');
    const n = await buttons.count();
    if (!n) expect.soft(await textProblems(stage, min)).toEqual([]);
    const captions = new Set<string>();
    for (let i = 0; i < n; i++) {
      await buttons.nth(i).click();
      await expect(el).toHaveAttribute('data-step', String(i));
      await expect(buttons.nth(i)).toHaveAttribute('aria-current', 'step');
      captions.add((await figure.locator('.plate__caption').innerText()).trim());
      await page.waitForTimeout(400); // opacity transition of the dimmed parts
      expect.soft(await textProblems(stage, min), `step ${i}`).toEqual([]);
    }
    expect(captions.size, 'every step has its own caption').toBe(n);
  });
}
