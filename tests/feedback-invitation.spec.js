import { expect, test } from '@playwright/test';
import { FALLBACK_CONTENT } from '../src/cms/validation.js';

test('feedback appears only after settled Contact and stays dismissed for the session', async ({
  page,
}) => {
  await page.route('**/data/query/production*', (route) =>
    route.fulfill({
      contentType: 'application/json',
      body: JSON.stringify({
        result: {
          ...FALLBACK_CONTENT,
          contact: { ...FALLBACK_CONTENT.contact, feedbackEnabled: true },
        },
      }),
    }),
  );
  await page.goto('/');
  await page.waitForFunction(
    () => document.querySelector('.kinetic-hero')?.dataset.scrollIdentity === 'ready',
  );
  const invitation = page.getByRole('complementary', { name: 'Portfolio feedback' });
  await expect(invitation).toBeHidden();
  await page.evaluate(() => {
    document.documentElement.dataset.fullscreenInvitation = 'resolved';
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
  await expect(invitation).toBeVisible({ timeout: 7000 });
  await invitation.getByRole('button', { name: 'Dismiss feedback invitation' }).click();
  await expect(invitation).toBeHidden();
  await page.reload();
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
  await expect(invitation).toBeHidden();
});
