import { expect, test } from '@playwright/test';

test('dark theme remains readable through every settled chapter', async ({
  page,
}, testInfo) => {
  await page.setViewportSize(
    testInfo.project.name === 'mobile-chromium'
      ? { width: 390, height: 844 }
      : { width: 1366, height: 768 },
  );
  await page.addInitScript(() => localStorage.setItem('portfolio-theme', 'dark'));
  await page.goto('/');
  await page.waitForFunction(
    () => document.querySelector('.kinetic-hero')?.dataset.scrollIdentity === 'ready',
  );
  const dimensions = await page.locator('.kinetic-hero').evaluate((root) => ({
    start: Number(root.dataset.scrollStart),
    identity: Number(root.dataset.scrollDistance),
    education: Number(root.dataset.educationScrollDistance),
    skills: Number(root.dataset.skillsScrollDistance),
    projects: Number(root.dataset.projectsScrollDistance),
    contact: Number(root.dataset.contactScrollDistance),
    units: Number(root.querySelector('.projects')?.dataset.timelineUnits),
  }));
  const seek = async (name, offset) => {
    await page.evaluate((y) => window.scrollTo(0, y), dimensions.start + offset);
    await page.waitForTimeout(170);
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1),
      `${name} horizontal overflow`,
    ).toBe(true);
    if (process.env.CAPTURE_VISUAL)
      await page.screenshot({
        path: `test-results/theme-dark-${name}-${testInfo.project.name}.png`,
      });
  };
  await seek('hero', 0);
  await seek('about', dimensions.identity * 0.73);
  await seek('education', dimensions.identity + dimensions.education * 0.5);
  await seek(
    'skills',
    dimensions.identity + dimensions.education + dimensions.skills * 0.88,
  );
  const projectsStart = dimensions.identity + dimensions.education + dimensions.skills;
  await seek(
    'development',
    projectsStart + (dimensions.projects * 0.9) / dimensions.units,
  );
  await seek('creative', projectsStart + (dimensions.projects * 5.2) / dimensions.units);
  await seek('contact', projectsStart + dimensions.projects + dimensions.contact);
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await expect(page.locator('.contact__crowd')).toHaveCSS(
    'background-color',
    'rgba(0, 0, 0, 0)',
  );
  await expect(page.locator('.contact__crowd canvas')).toHaveCSS('filter', 'none');
  await expect(page.locator('.contact')).toHaveCSS(
    'background-color',
    'color(srgb 0.133333 0.133333 0.133333)',
  );
  await expect(page.locator('.contact__crowd-scene')).toHaveCSS(
    'background-color',
    'rgba(0, 0, 0, 0)',
  );
  await expect(page.locator('.contact__ground')).toHaveCSS(
    'background-color',
    'rgb(34, 34, 34)',
  );
});

test('dark CV viewer themes its shell while retaining the original document', async ({
  page,
}, testInfo) => {
  await page.addInitScript(() => localStorage.setItem('portfolio-theme', 'dark'));
  await page.goto('/');
  await page.waitForFunction(
    () => document.querySelector('.kinetic-hero')?.dataset.scrollIdentity === 'ready',
  );
  await page.getByRole('button', { name: 'View CV' }).click();
  const viewer = page.getByRole('dialog', { name: /CV/i });
  await expect(viewer).toBeVisible();
  await expect(viewer.locator('.cv-viewer__document')).toHaveCSS(
    'background-color',
    'rgb(34, 34, 34)',
  );
  if (process.env.CAPTURE_VISUAL)
    await page.screenshot({
      path: `test-results/theme-dark-cv-${testInfo.project.name}.png`,
    });
});
