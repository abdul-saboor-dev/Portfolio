import { expect, test } from '@playwright/test';
import { FALLBACK_CONTENT } from '../src/cms/validation.js';

test('anonymous insights require an explicit visitor choice', async ({
  page,
}, testInfo) => {
  await page.route('**/data/query/production*', (route) =>
    route.fulfill({
      contentType: 'application/json',
      body: JSON.stringify({
        result: {
          ...FALLBACK_CONTENT,
          siteSettings: {
            siteTitle: 'Abdul Saboor | Portfolio',
            seo: { metaTitle: 'Portfolio', metaDescription: 'Developer portfolio' },
            analyticsEnabled: true,
          },
        },
      }),
    }),
  );
  await page.goto('/');
  await page.waitForFunction(
    () => document.querySelector('.kinetic-hero')?.dataset.scrollIdentity === 'ready',
  );
  await page.evaluate(() => {
    const root = document.querySelector('.kinetic-hero');
    window.scrollTo(
      0,
      Number(root.dataset.scrollStart) +
        Number(root.dataset.scrollDistance) +
        Number(root.dataset.educationScrollDistance) +
        Number(root.dataset.skillsScrollDistance) +
        Number(root.dataset.projectsScrollDistance) +
        Number(root.dataset.contactScrollDistance),
    );
  });
  const allow = page.getByRole('button', { name: 'Allow anonymous insights' });
  await expect(allow).toBeVisible();
  if (process.env.CAPTURE_VISUAL)
    await page.screenshot({
      path: `test-results/insights-consent-${testInfo.project.name}.png`,
    });
  expect(
    await page.evaluate(() => localStorage.getItem('portfolio-anonymous-insights-v1')),
  ).toBeNull();
  await allow.click();
  await expect(
    page.getByRole('button', { name: 'Turn anonymous insights off' }),
  ).toBeVisible();
  expect(
    await page.evaluate(() => localStorage.getItem('portfolio-anonymous-insights-v1')),
  ).toBe('allow');
  await page.getByRole('button', { name: 'Turn anonymous insights off' }).click();
  expect(
    await page.evaluate(() => localStorage.getItem('portfolio-anonymous-insights-v1')),
  ).toBe('deny');
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1),
  ).toBe(true);
});
