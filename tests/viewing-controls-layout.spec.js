import { expect, test } from '@playwright/test';

test('independent viewing controls clear Hero content across responsive sizes', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await page.waitForFunction(
    () => document.querySelector('.kinetic-hero')?.dataset.scrollIdentity === 'ready',
  );
  const invitation = page.getByLabel('Fullscreen experience');
  if (await invitation.isVisible())
    await invitation
      .getByRole('button', { name: 'Dismiss fullscreen invitation' })
      .click();
  await expect(page.getByRole('button', { name: 'Switch to dark theme' })).toBeVisible();
  for (const [width, height] of [
    [320, 568],
    [360, 640],
    [390, 844],
    [430, 932],
    [667, 375],
    [844, 390],
    [1024, 500],
    [1280, 500],
    [768, 1024],
    [1024, 768],
    [1280, 720],
    [1366, 768],
    [1440, 900],
    [1920, 1080],
    [2560, 1440],
  ]) {
    await page.setViewportSize({ width, height });
    if (process.env.CAPTURE_VISUAL && [320, 667, 844, 1024, 1280].includes(width))
      await page.screenshot({ path: `test-results/controls-${width}.png` });
    const geometry = await page.evaluate(() => {
      const control = document
        .querySelector('.global-viewing-controls')
        ?.getBoundingClientRect();
      const targets = [
        '.kinetic-wordmark',
        '.kinetic-hero__statements',
        '.kinetic-hero__introduction',
        '.kinetic-hero__actions',
        '.hero-navigation__desktop .hero-navigation__item',
        '.hero-navigation__trigger',
      ];
      const overlaps = targets.flatMap((selector) =>
        [...document.querySelectorAll(selector)].flatMap((element) => {
          if (!control || !element.checkVisibility()) return [];
          const rect = element.getBoundingClientRect();
          return control.left < rect.right &&
            control.right > rect.left &&
            control.top < rect.bottom &&
            control.bottom > rect.top
            ? [selector]
            : [];
        }),
      );
      return {
        control: control?.toJSON(),
        overlaps,
        overflow: document.documentElement.scrollWidth > innerWidth + 1,
      };
    });
    expect(geometry.control, `${width}x${height} controls`).toBeTruthy();
    expect(geometry.overlaps, `${width}x${height} overlap`).toEqual([]);
    expect(geometry.overflow, `${width}x${height} overflow`).toBe(false);
    expect(geometry.control.right).toBeLessThanOrEqual(width);
  }
});

test('reduced-motion Projects do not widen the mobile viewport', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await page.waitForFunction(
    () => document.querySelector('.kinetic-hero')?.dataset.scrollIdentity === 'ready',
  );
  const width = await page.evaluate(() => ({
    viewport: document.documentElement.clientWidth,
    document: document.documentElement.scrollWidth,
  }));
  expect(width.document).toBe(width.viewport);
  const invitation = page.getByLabel('Fullscreen experience');
  if (await invitation.isVisible()) {
    await invitation
      .getByRole('button', { name: 'Dismiss fullscreen invitation' })
      .click();
    await expect(
      page.getByRole('button', { name: 'Switch to dark theme' }),
    ).toBeVisible();
  }
});
