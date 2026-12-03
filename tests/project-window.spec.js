import { expect, test } from '@playwright/test';
import { PROJECTS_FALLBACK } from '../src/projects/content.js';

async function mockDetailProject(page) {
  await page.addInitScript(() => {
    window.__PORTFOLIO_PREVIEW__ = true;
  });
  await page.route('**/api/draft-mode/content', (route) =>
    route.fulfill({
      contentType: 'application/json',
      body: JSON.stringify({
        projects: [
          {
            ...PROJECTS_FALLBACK[0],
            showDetails: true,
            extendedDescription: 'A longer verified project overview.',
          },
        ],
      }),
    }),
  );
}

test('published project details load directly, scroll naturally, and return', async ({
  page,
}, testInfo) => {
  await mockDetailProject(page);
  await page.goto('/projects/dae2uni-pathway', { waitUntil: 'domcontentloaded' });
  const dialog = page.getByRole('dialog', { name: 'DAE2UNI Pathway details' });
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole('heading', { name: 'DAE2UNI Pathway' })).toBeVisible();
  await expect(dialog.getByText('A longer verified project overview.')).toBeVisible();
  await expect(dialog.locator('.project-window__cover img')).toHaveAttribute(
    'src',
    '/projects/dae2uni-desktop.png',
  );
  if (process.env.CAPTURE_VISUAL)
    await page.screenshot({
      path: `test-results/project-window-${testInfo.project.name}.png`,
    });
  await page.getByRole('button', { name: 'Go back' }).click();
  await expect(page).toHaveURL('/');
  await expect(dialog).toHaveCount(0);
});

test('gallery opens a shared-cover window and restores scroll, selection, and focus', async ({
  page,
}) => {
  await mockDetailProject(page);
  await page.goto('/', { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(
    () => document.querySelector('.kinetic-hero')?.dataset.scrollIdentity === 'ready',
  );
  await expect(page.locator('.kinetic-hero')).toHaveAttribute(
    'data-content-status',
    'ready',
  );
  const target = await page
    .locator('.kinetic-hero')
    .evaluate(
      (root) =>
        Number(root.dataset.scrollStart) +
        Number(root.dataset.scrollDistance) +
        Number(root.dataset.educationScrollDistance) +
        Number(root.dataset.skillsScrollDistance) +
        (Number(root.dataset.projectsScrollDistance) * 0.9) /
          Number(root.querySelector('.projects').dataset.timelineUnits),
    );
  await page.evaluate((y) => window.scrollTo(0, y), target);
  const trigger = page.locator('[data-project-detail="0"] button', {
    hasText: 'Details',
  });
  await expect(trigger).toBeVisible();
  const before = await page.evaluate(() => window.scrollY);
  await trigger.click();
  await expect(page).toHaveURL('/projects/dae2uni-pathway');
  const dialog = page.getByRole('dialog', { name: 'DAE2UNI Pathway details' });
  await expect(dialog).toBeVisible();
  await expect(dialog.locator('.project-window__cover img')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(dialog).toHaveCount(0);
  await expect(page).toHaveURL('/');
  await expect(trigger).toBeFocused();
  expect(Math.abs((await page.evaluate(() => window.scrollY)) - before)).toBeLessThan(3);
});

test('direct unknown project URL offers a readable return to the portfolio', async ({
  page,
}) => {
  await page.goto('/projects/not-a-published-project', { waitUntil: 'domcontentloaded' });
  await expect(page.getByRole('dialog', { name: 'Project unavailable' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Project unavailable.' })).toBeVisible();
  await page.getByRole('button', { name: 'Go back' }).click();
  await expect(page).toHaveURL('/');
  await expect(page.getByRole('dialog', { name: 'Project unavailable' })).toHaveCount(0);
});
