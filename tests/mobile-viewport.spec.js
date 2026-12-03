import { expect, test } from '@playwright/test';

test('temporary mobile toolbar height changes preserve scene geometry and progress', async ({
  page,
}, testInfo) => {
  test.skip(testInfo.project.name !== 'mobile-chromium', 'Requires a touch viewport');
  await page.setViewportSize({ width: 390, height: 844 });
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
        Number(root.dataset.skillsScrollDistance) * 0.92,
    );
  });
  await expect(page.locator('.skills-stage')).toHaveAttribute(
    'data-callouts-ready',
    'true',
  );
  const before = await page.locator('.kinetic-hero').evaluate((root) => ({
    height: window.__kineticViewport.readStable().height,
    revision: root.dataset.scrollGeometryRevision,
    progress: root.dataset.skillsProgress,
  }));
  await page.setViewportSize({ width: 390, height: 760 });
  const after = await page.locator('.kinetic-hero').evaluate((root) => ({
    height: window.__kineticViewport.readStable().height,
    revision: root.dataset.scrollGeometryRevision,
    progress: root.dataset.skillsProgress,
  }));
  expect(after).toEqual(before);
  await page.setViewportSize({ width: 844, height: 390 });
  await expect
    .poll(() =>
      page
        .locator('.kinetic-hero')
        .evaluate((root) => Number(root.dataset.scrollGeometryRevision)),
    )
    .toBeGreaterThan(Number(before.revision));
  await expect
    .poll(() =>
      page
        .locator('.kinetic-hero')
        .evaluate((root) => Number(root.dataset.skillsProgress)),
    )
    .toBeCloseTo(Number(before.progress), 1);
});
