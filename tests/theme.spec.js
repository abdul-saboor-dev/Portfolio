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

test('bulb reflects the saved theme and toggles the real page colors', async ({
  page,
}) => {
  await page.goto('/');
  await page.waitForFunction(
    () => document.querySelector('.kinetic-hero')?.dataset.scrollIdentity === 'ready',
  );
  const invitation = page.getByLabel('Fullscreen experience');
  if (await invitation.isVisible()) {
    await invitation
      .getByRole('button', { name: 'Dismiss fullscreen invitation' })
      .click();
  }
  const darkAction = page.getByRole('button', { name: 'Switch to dark theme' });
  await expect(darkAction).toBeVisible();
  await expect(darkAction.locator('.theme-bulb')).toHaveAttribute('data-lit', 'true');
  await darkAction.click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  const lightAction = page.getByRole('button', { name: 'Switch to light theme' });
  await expect(lightAction.locator('.theme-bulb')).toHaveAttribute('data-lit', 'false');
  await page.reload();
  await page.waitForFunction(
    () => document.querySelector('.kinetic-hero')?.dataset.scrollIdentity === 'ready',
  );
  if (await invitation.isVisible()) {
    await invitation
      .getByRole('button', { name: 'Dismiss fullscreen invitation' })
      .click();
  }
  await expect(lightAction).toBeVisible();
  await lightAction.click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
});

test('bulb theme switch uses a radial snapshot and remains reversible', async ({
  page,
}, testInfo) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/');
  await page.waitForFunction(
    () => document.querySelector('.kinetic-hero')?.dataset.scrollIdentity === 'ready',
  );
  const invitation = page.getByLabel('Fullscreen experience');
  if (await invitation.isVisible()) {
    await invitation
      .getByRole('button', { name: 'Dismiss fullscreen invitation' })
      .click();
  }
  await expect(page.getByRole('button', { name: 'Switch to dark theme' })).toBeVisible();
  for (const [label, direction, target] of [
    ['Switch to dark theme', 'expanding', 'dark'],
    ['Switch to light theme', 'retracting', 'light'],
  ]) {
    const observed = await page.evaluate(async (buttonLabel) => {
      document.querySelector(`[aria-label="${buttonLabel}"]`).click();
      await new Promise((resolve) => setTimeout(resolve, 110));
      return {
        direction: document.documentElement.dataset.themeTransition,
        theme: document.documentElement.dataset.theme,
        animation: document.documentElement
          .getAnimations({ subtree: true })
          .some((item) => item.effect?.pseudoElement?.includes('view-transition')),
      };
    }, label);
    expect(observed).toMatchObject({ direction, theme: target, animation: true });
    if (process.env.CAPTURE_VISUAL)
      await page.screenshot({
        path: `test-results/theme-${direction}-${testInfo.project.name}.png`,
      });
    await expect(page.locator('html')).not.toHaveAttribute('data-theme-transition', /./);
  }
});

test('theme remains functional when View Transitions are unavailable', async ({
  page,
}) => {
  await page.addInitScript(() => {
    document.startViewTransition = undefined;
  });
  await page.goto('/');
  await page.waitForFunction(
    () => document.querySelector('.kinetic-hero')?.dataset.scrollIdentity === 'ready',
  );
  const invitation = page.getByLabel('Fullscreen experience');
  if (await invitation.isVisible())
    await invitation
      .getByRole('button', { name: 'Dismiss fullscreen invitation' })
      .click();
  await page.getByRole('button', { name: 'Switch to dark theme' }).click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await expect(page.locator('html')).not.toHaveAttribute('data-theme-transition', /./);
});

test('reduced motion changes theme without a radial transition', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await page.waitForFunction(
    () => document.querySelector('.kinetic-hero')?.dataset.scrollIdentity === 'ready',
  );
  const invitation = page.getByLabel('Fullscreen experience');
  if (await invitation.isVisible())
    await invitation
      .getByRole('button', { name: 'Dismiss fullscreen invitation' })
      .click();
  await page.getByRole('button', { name: 'Switch to dark theme' }).click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await expect(page.locator('html')).not.toHaveAttribute('data-theme-transition', /./);
});

test('rapid theme clicks cannot leave an incomplete snapshot', async ({ page }) => {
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
  const toggles = await page.evaluate(() => {
    const button = document.querySelector('.global-viewing-controls__theme');
    button.click();
    button.click();
    return document.documentElement.dataset.themeTransition;
  });
  expect(toggles).toBe('expanding');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await expect(page.locator('html')).not.toHaveAttribute('data-theme-transition', /./);
  await expect(page.getByRole('button', { name: 'Switch to light theme' })).toBeVisible();
});
