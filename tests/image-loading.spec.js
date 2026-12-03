import { expect, test } from '@playwright/test';

const firstProjectImage = (page) =>
  page.locator('[data-project-card] img[src*="dae2uni-desktop"]').first();

test('project card reserves geometry until its decoded image is ready', async ({
  page,
}) => {
  let release;
  const gate = new Promise((resolve) => {
    release = resolve;
  });
  await page.route('**/projects/dae2uni-desktop.png*', async (route) => {
    await gate;
    await route.continue();
  });
  await page.goto('/', { waitUntil: 'domcontentloaded' });
  const image = firstProjectImage(page);
  await expect(image).toHaveAttribute('data-image-state', 'loading');
  const before = await image.evaluate((element) => {
    const card = element.closest('[data-project-card]').getBoundingClientRect();
    return {
      width: card.width,
      height: card.height,
      opacity: getComputedStyle(element).opacity,
    };
  });
  expect(before.width).toBeGreaterThan(0);
  expect(before.height).toBeGreaterThan(0);
  expect(Number(before.opacity)).toBe(0);
  release();
  await expect(image).toHaveAttribute('data-image-state', 'ready');
  const after = await image.evaluate((element) => {
    const card = element.closest('[data-project-card]').getBoundingClientRect();
    return { width: card.width, height: card.height };
  });
  expect(after).toEqual({ width: before.width, height: before.height });
});

test('failed project image offers retry without breaking its card', async ({
  page,
}, testInfo) => {
  let fail = true;
  await page.route('**/projects/dae2uni-desktop.png*', (route) =>
    fail ? route.abort() : route.continue(),
  );
  await page.goto('/');
  const image = firstProjectImage(page);
  await expect(image).toHaveAttribute('data-image-state', 'error');
  await page.waitForFunction(
    () => document.querySelector('.kinetic-hero')?.dataset.scrollIdentity === 'ready',
  );
  if (testInfo.project.name === 'mobile-chromium') {
    await page.getByRole('button', { name: /Menu/i }).click();
    await page
      .locator('.hero-navigation__dialog')
      .getByRole('link', { name: /Projects/ })
      .click();
  } else
    await page
      .locator('.hero-navigation__desktop')
      .getByRole('link', { name: /Projects/ })
      .click();
  await expect(page.locator('.projects__chapter--build')).toHaveAttribute(
    'aria-hidden',
    'false',
  );
  if (process.env.CAPTURE_VISUAL)
    await page.screenshot({
      path: `test-results/image-error-${testInfo.project.name}.png`,
    });
  fail = false;
  await image
    .locator('..')
    .getByRole('button', { name: /Retry image/ })
    .click();
  await expect(image).toHaveAttribute('data-image-state', 'ready');
});
