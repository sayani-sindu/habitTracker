import { expect, type Page } from '@playwright/test';

/** Nothing runs off the screen, tap targets are big enough and inputs do not trigger iOS zoom. */
export async function checkLayout(page: Page) {
  const bad = await page.evaluate(() => {
    const out: string[] = [];
    if (document.documentElement.scrollWidth > innerWidth) out.push('page scrolls sideways');
    for (const el of document.querySelectorAll<HTMLElement>('button, input, select, textarea, a')) {
      const r = el.getBoundingClientRect();
      if (!r.width) continue;
      const name = el.getAttribute('aria-label') || el.textContent || el.tagName;
      if (r.height < 43.9) out.push(`${name}: ${r.height}px tall`);
      if (r.width < 39.9) out.push(`${name}: ${r.width}px wide`);
      if (r.left < 0 || r.right > innerWidth) out.push(`${name}: off screen`);
      if (el.matches('input, select, textarea') && parseFloat(getComputedStyle(el).fontSize) < 16) out.push(`${name}: small text`);
    }
    return out;
  });
  expect(bad).toEqual([]);
}
