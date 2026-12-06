import { expect, test } from '@playwright/test';

const ready = (page) =>
  page.waitForFunction(
    () => document.querySelector('.kinetic-hero')?.dataset.scrollIdentity === 'ready',
  );

test('fullscreen invitation appears after Hero, activates by click, and returns on a fresh reload', async ({
  page,
}, testInfo) => {
  await page.setViewportSize(
    testInfo.project.name === 'mobile-chromium'
      ? { width: 390, height: 844 }
      : { width: 1280, height: 800 },
  );
  await page.goto('/');
  await ready(page);
  const invitation = page.getByLabel('Fullscreen experience');
  const supported = await page.evaluate(
    () =>
      typeof document.documentElement.requestFullscreen === 'function' &&
      document.fullscreenEnabled !== false,
  );
  if (!supported) {
    await expect(invitation).toHaveCount(0);
    return;
  }
  await expect(invitation).toBeVisible();
  const panelBox = await invitation.boundingBox();
  for (const selector of [
    '.kinetic-wordmark',
    '.kinetic-hero__actions',
    '.kinetic-hero__scroll-cue',
  ]) {
    const box = await page.locator(selector).boundingBox();
    const overlaps =
      panelBox.x < box.x + box.width &&
      panelBox.x + panelBox.width > box.x &&
      panelBox.y < box.y + box.height &&
      panelBox.y + panelBox.height > box.y;
    expect(overlaps, `Fullscreen invitation overlaps ${selector}`).toBe(false);
  }
  if (process.env.CAPTURE_VISUAL)
    await page.screenshot({
      path: `test-results/fullscreen-invitation-${testInfo.project.name}.png`,
    });
  const before = await page.locator('.kinetic-hero').evaluate((root) => ({
    scroll: window.scrollY,
    progress: root.dataset.masterScrollProgress,
  }));
  await invitation.getByRole('button', { name: /Enter fullscreen/ }).click();
  await expect
    .poll(() => page.evaluate(() => Boolean(document.fullscreenElement)))
    .toBe(true);
  await expect(invitation).toBeHidden();
  await expect(page.getByRole('button', { name: 'Exit fullscreen' })).toBeVisible();
  const after = await page.locator('.kinetic-hero').evaluate((root) => ({
    scroll: window.scrollY,
    progress: root.dataset.masterScrollProgress,
  }));
  expect(after.progress).toBe(before.progress);
  await page.getByRole('button', { name: 'Exit fullscreen' }).click();
  await expect
    .poll(() => page.evaluate(() => Boolean(document.fullscreenElement)))
    .toBe(false);
  await page.reload();
  await ready(page);
  await expect(invitation).toBeVisible();
});

test('denied fullscreen requests leave normal browsing usable', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.addInitScript(() => {
    Element.prototype.requestFullscreen = () => Promise.reject(new Error('denied'));
  });
  await page.goto('/');
  await ready(page);
  const invitation = page.getByLabel('Fullscreen experience');
  await expect(invitation).toBeVisible();
  await invitation.getByRole('button', { name: /Enter fullscreen/ }).click();
  await expect(invitation.getByRole('status')).toContainText('unavailable');
  await invitation.getByRole('button', { name: 'Dismiss fullscreen invitation' }).click();
  await expect(invitation).toBeHidden();
  await expect(page.locator('.kinetic-hero')).toHaveAttribute(
    'data-entrance',
    'complete',
  );
});

test('unsupported fullscreen does not prompt', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(Element.prototype, 'requestFullscreen', {
      configurable: true,
      value: undefined,
    });
  });
  await page.goto('/');
  await ready(page);
  expect(
    await page.evaluate(() => typeof document.documentElement.requestFullscreen),
  ).toBe('undefined');
  await expect(page.getByLabel('Fullscreen experience')).toBeHidden();
});

test('detectable browser fullscreen suppresses the invitation without requesting document fullscreen', async ({
  page,
}) => {
  await page.addInitScript(() => {
    const original = window.matchMedia.bind(window);
    window.matchMedia = (query) =>
      query === '(display-mode: fullscreen)' ? { matches: true } : original(query);
  });
  await page.goto('/');
  await ready(page);
  await expect(page.getByLabel('Fullscreen experience')).toBeHidden();
  const control = page.getByRole('button', {
    name: 'Browser fullscreen active; use F11 to exit',
  });
  await expect(control).toHaveAttribute('aria-pressed', 'true');
  await control.click();
  await expect(page.getByRole('status')).toContainText('Use F11');
  expect(await page.evaluate(() => document.fullscreenElement)).toBeNull();
});

test('authenticated preview does not prompt for fullscreen', async ({ page }) => {
  await page.addInitScript(() => {
    window.__PORTFOLIO_PREVIEW__ = true;
  });
  await page.goto('/');
  await ready(page);
  await expect(page.getByLabel('Fullscreen experience')).toBeHidden();
});

test('dismissal leaves an independent fullscreen control and overlays take priority', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/');
  await ready(page);
  const invitation = page.getByLabel('Fullscreen experience');
  await expect(invitation).toBeVisible();
  await invitation.getByRole('button', { name: 'Dismiss fullscreen invitation' }).click();
  await expect(invitation).toBeHidden();
  const control = page.getByRole('button', { name: 'Enter fullscreen' });
  await expect(control).toBeVisible();
  await page.getByRole('button', { name: /View CV/i }).click();
  await expect(page.getByRole('dialog', { name: /CV/i })).toBeVisible();
  await expect(control).toHaveCount(0);
});
