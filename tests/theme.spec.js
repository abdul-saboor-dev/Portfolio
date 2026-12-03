import { expect, test } from '@playwright/test';

test('saved dark theme is applied before the portfolio entrance and survives reload', async ({
  page,
}) => {
  await page.addInitScript(() => localStorage.setItem('portfolio-theme', 'dark'));
  await page.goto('/', { waitUntil: 'domcontentloaded' });
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  const initial = await page.evaluate(() => ({
    canvas: getComputedStyle(document.documentElement)
      .getPropertyValue('--canvas')
      .trim(),
    background: getComputedStyle(document.querySelector('.kinetic-hero')).backgroundColor,
    meta: document.querySelector('meta[name="theme-color"]').content,
  }));
  expect(initial).toEqual({
    canvas: '#101010',
    background: 'rgb(16, 16, 16)',
    meta: '#101010',
  });
  await page.reload({ waitUntil: 'domcontentloaded' });
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
});

test('theme changes preserve About reading progress and scroll position', async ({
  page,
}) => {
  await page.goto('/');
  await page.waitForFunction(
    () => document.querySelector('.kinetic-hero')?.dataset.scrollIdentity === 'ready',
  );
  const hero = page.locator('.kinetic-hero');
  const start = Number(await hero.getAttribute('data-scroll-start'));
  const distance = Number(await hero.getAttribute('data-scroll-distance'));
  await page.evaluate((target) => window.scrollTo(0, target), start + distance * 0.66);
  await expect(hero).toHaveAttribute('data-identity-state', 'reading');
  const before = await page.evaluate(() => ({
    scroll: scrollY,
    progress: document.querySelector('.kinetic-hero').dataset.readingProgress,
    first: getComputedStyle(document.querySelector('[data-about-word]')).color,
  }));
  await page.evaluate(async () => {
    const { setTheme } = await import('/src/theme/theme.js');
    setTheme('dark');
  });
  const after = await page.evaluate(() => ({
    scroll: scrollY,
    progress: document.querySelector('.kinetic-hero').dataset.readingProgress,
    first: getComputedStyle(document.querySelector('[data-about-word]')).color,
  }));
  expect(after.scroll).toBe(before.scroll);
  expect(after.progress).toBe(before.progress);
  expect(after.first).not.toBe(before.first);
});
