import { expect, test } from '@playwright/test';
import { FALLBACK_CONTENT } from '../src/cms/validation.js';

test('draft preview updates content and exposes click-to-edit targets', async ({
  page,
}) => {
  let introduction = 'Preview introduction.';
  await page.addInitScript(() => {
    window.__PORTFOLIO_PREVIEW__ = true;
    window.__PORTFOLIO_STUDIO_URL__ = 'http://localhost:3333';
  });
  await page.route('**/api/draft-mode/content', async (route) => {
    await route.fulfill({
      contentType: 'application/json',
      body: JSON.stringify({
        ...FALLBACK_CONTENT,
        profile: { ...FALLBACK_CONTENT.profile, heroIntroduction: introduction },
        siteSettings: {
          siteTitle: 'Preview Portfolio',
          faviconUrl: '/apple-touch-icon.png',
          seo: {
            metaTitle: 'Preview Portfolio',
            metaDescription: 'Preview description.',
          },
        },
      }),
    });
  });
  await page.goto('/');
  await expect(page).toHaveTitle('Preview Portfolio');
  await expect(page.locator('link[rel="icon"]')).toHaveCount(3);
  for (const icon of await page.locator('link[rel="icon"]').all())
    await expect(icon).toHaveAttribute('href', /apple-touch-icon\.png$/);
  await expect(page.locator('.kinetic-hero__introduction')).toHaveText(
    'Preview introduction.',
  );
  await expect(page.locator('.kinetic-hero__introduction')).toHaveAttribute(
    'data-sanity',
    /profile/,
  );
  introduction = 'Updated without a page reload.';
  await page.evaluate(() => window.dispatchEvent(new Event('portfolio:preview-refresh')));
  await expect(page.locator('.kinetic-hero__introduction')).toHaveText(introduction);
  await expect(page.locator('.kinetic-hero__introduction')).toHaveAttribute(
    'data-sanity',
    /profile/,
  );
});

test('copyright year defaults to the calendar year and allows an explicit override', async ({
  page,
}) => {
  await page.clock.setFixedTime(new Date('2027-01-02T12:00:00Z'));
  let useManualCopyrightYear = false;
  await page.addInitScript(() => {
    window.__PORTFOLIO_PREVIEW__ = true;
  });
  await page.route('**/api/draft-mode/content', (route) =>
    route.fulfill({
      contentType: 'application/json',
      body: JSON.stringify({
        ...FALLBACK_CONTENT,
        siteSettings: {
          siteTitle: 'Preview Portfolio',
          copyrightYear: 2026,
          useManualCopyrightYear,
          seo: {
            metaTitle: 'Preview Portfolio',
            metaDescription: 'Preview description.',
          },
        },
      }),
    }),
  );
  await page.goto('/');
  await expect(page.locator('.kinetic-hero')).toHaveAttribute(
    'data-content-status',
    /ready|partial/,
  );
  await expect(page.locator('.contact__ground')).toContainText('© 2027 Abdul Saboor.');
  useManualCopyrightYear = true;
  await page.evaluate(() => window.dispatchEvent(new Event('portfolio:preview-refresh')));
  await expect(page.locator('.contact__ground')).toContainText('© 2026 Abdul Saboor.');
});

test.describe('automatic copyright year rollover', () => {
  test.use({ timezoneId: 'UTC' });

  test('updates an open page at the new year without a CMS refresh', async ({ page }) => {
    await page.clock.install({ time: new Date('2026-12-31T23:00:00Z') });
    await page.addInitScript(() => {
      window.__PORTFOLIO_PREVIEW__ = true;
    });
    await page.route('**/api/draft-mode/content', (route) =>
      route.fulfill({
        contentType: 'application/json',
        body: JSON.stringify({
          ...FALLBACK_CONTENT,
          siteSettings: {
            siteTitle: 'Preview Portfolio',
            copyrightYear: 2026,
            useManualCopyrightYear: false,
            seo: {
              metaTitle: 'Preview Portfolio',
              metaDescription: 'Preview description.',
            },
          },
        }),
      }),
    );
    await page.goto('/');
    await expect(page.locator('.contact__ground')).toContainText('© 2026 Abdul Saboor.');
    await page.clock.fastForward(60 * 60 * 1000 + 1000);
    await expect(page.locator('.contact__ground')).toContainText('© 2027 Abdul Saboor.');
  });
});

test('hosted preview boot requires a valid session before loading draft content', async ({
  page,
}) => {
  await page.route('**/api/draft-mode/status', (route) =>
    route.fulfill({
      contentType: 'application/json',
      body: JSON.stringify({
        enabled: true,
        studioUrl: 'https://portfolio-studio.sanity.studio',
      }),
    }),
  );
  await page.route('**/api/draft-mode/content', (route) =>
    route.fulfill({
      contentType: 'application/json',
      body: JSON.stringify(FALLBACK_CONTENT),
    }),
  );
  await page.goto('/preview');
  await expect(page.locator('.kinetic-hero')).toHaveAttribute(
    'data-content-status',
    /ready|partial/,
  );
  expect(new URL(page.url()).pathname).toBe('/preview');
  expect(await page.evaluate(() => window.__PORTFOLIO_STUDIO_URL__)).toBe(
    'https://portfolio-studio.sanity.studio',
  );
});

test('hosted preview route returns to public site without a session', async ({
  page,
}) => {
  await page.route('**/api/draft-mode/status', (route) =>
    route.fulfill({
      contentType: 'application/json',
      body: JSON.stringify({ enabled: false }),
    }),
  );
  await page.goto('/preview');
  await expect(page).toHaveURL('/');
  await expect(page.locator('.kinetic-hero')).toHaveAttribute(
    'data-content-status',
    /loading|unconfigured|ready|partial/,
  );
});

test('editor location opens the selected development card', async ({ page }) => {
  await page.addInitScript(() => {
    window.__PORTFOLIO_PREVIEW__ = true;
    window.__PORTFOLIO_STUDIO_URL__ = 'http://localhost:3333';
  });
  await page.route('**/api/draft-mode/content', (route) =>
    route.fulfill({
      contentType: 'application/json',
      body: JSON.stringify(FALLBACK_CONTENT),
    }),
  );
  await page.goto('/?cmsType=project&cmsId=interactive-portrait-showcase#projects');
  await page.waitForFunction(
    () => document.querySelector('.kinetic-hero')?.dataset.scrollIdentity === 'ready',
  );
  await expect
    .poll(
      () =>
        page
          .locator('.projects')
          .evaluate((scene) => Number(scene.dataset.buildProgress)),
      { timeout: 15000 },
    )
    .toBeGreaterThan(0.9);
  await expect
    .poll(() =>
      page.locator('.projects').evaluate((scene) => Number(scene.dataset.buildProgress)),
    )
    .toBeLessThan(1.1);
});

for (const location of [
  {
    type: 'education',
    id: 'education-matriculation',
    selector: '.education-stage',
    field: 'currentRecord',
    expected: 1,
  },
  {
    type: 'creativeWork',
    id: 'a-03',
    selector: '.projects',
    field: 'artProgress',
    expected: 1,
  },
]) {
  test(`editor location opens the selected ${location.type} record`, async ({ page }) => {
    const reactWarnings = [];
    page.on('console', (message) => {
      if (message.type() === 'error' && /Maximum update depth/.test(message.text()))
        reactWarnings.push(message.text());
    });
    await page.addInitScript(() => {
      window.__PORTFOLIO_PREVIEW__ = true;
      window.__PORTFOLIO_STUDIO_URL__ = 'http://localhost:3333';
    });
    await page.route('**/api/draft-mode/content', (route) =>
      route.fulfill({
        contentType: 'application/json',
        body: JSON.stringify({ ...FALLBACK_CONTENT, creativeWork: null }),
      }),
    );
    await page.goto(
      `/?cmsType=${location.type}&cmsId=${location.id}#${location.type === 'education' ? 'education' : 'projects'}`,
    );
    await page.waitForFunction(
      () => document.querySelector('.kinetic-hero')?.dataset.scrollIdentity === 'ready',
    );
    await expect
      .poll(
        () =>
          page
            .locator(location.selector)
            .evaluate((scene, field) => Number(scene.dataset[field]), location.field),
        { timeout: 15000 },
      )
      .toBeGreaterThan(location.expected - 0.1);
    expect(reactWarnings).toEqual([]);
  });
}
