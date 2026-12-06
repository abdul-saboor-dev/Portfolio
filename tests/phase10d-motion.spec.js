import { expect, test } from '@playwright/test';

for (const theme of ['light', 'dark']) {
  test(`Skills opens a continuous passage into Development and reverses in ${theme} mode`, async ({
    page,
  }, testInfo) => {
    if (theme === 'dark')
      await page.addInitScript(() => localStorage.setItem('portfolio-theme', 'dark'));
    await page.setViewportSize(
      testInfo.project.name === 'mobile-chromium'
        ? { width: 390, height: 844 }
        : { width: 1366, height: 768 },
    );
    await page.goto('/');
    await page.waitForFunction(
      () => document.querySelector('.kinetic-hero')?.dataset.scrollIdentity === 'ready',
    );
    const metrics = await page.locator('.kinetic-hero').evaluate((root) => ({
      start: Number(root.dataset.scrollStart),
      identity: Number(root.dataset.scrollDistance),
      education: Number(root.dataset.educationScrollDistance),
      skills: Number(root.dataset.skillsScrollDistance),
      projects: Number(root.dataset.projectsScrollDistance),
      contact: Number(root.dataset.contactScrollDistance),
      units: Number(root.querySelector('.projects')?.dataset.timelineUnits),
    }));
    const boundary =
      metrics.start + metrics.identity + metrics.education + metrics.skills;
    const seek = async (unit) => {
      const target = boundary + (metrics.projects * unit) / metrics.units;
      await page.evaluate((y) => window.scrollTo(0, y), target);
      const expected =
        (target - metrics.start) /
        (metrics.identity +
          metrics.education +
          metrics.skills +
          metrics.projects +
          metrics.contact);
      await page.waitForFunction(
        (progress) =>
          Math.abs(
            Number(
              document.querySelector('.kinetic-hero')?.dataset.masterScrollProgress,
            ) - progress,
          ) < 0.002,
        expected,
      );
      await expect(page.locator('.projects')).toHaveAttribute(
        'data-projects-state',
        /^(build-entrance|development)$/,
      );
      if (process.env.CAPTURE_VISUAL)
        await page.screenshot({
          path: `test-results/phase10d-handoff-${theme}-${unit}-${testInfo.project.name}.png`,
        });
      return page.evaluate(() => ({
        skills: Number(getComputedStyle(document.querySelector('.skills-stage')).opacity),
        build: Number(
          getComputedStyle(document.querySelector('.projects__chapter--build')).opacity,
        ),
        field: Number(
          getComputedStyle(document.querySelector('.projects__field--build')).opacity,
        ),
      }));
    };
    const start = await seek(0.1);
    const middle = await seek(0.58);
    const settled = await seek(0.85);
    expect(start.skills).toBeGreaterThan(0.9);
    expect(middle.skills + middle.build * middle.field).toBeGreaterThan(0.1);
    expect(settled.build * settled.field).toBeGreaterThan(0.9);
    const reversed = await seek(0.58);
    expect(reversed.skills).toBeCloseTo(middle.skills, 2);
    expect(reversed.build).toBeCloseTo(middle.build, 2);
  });
}
