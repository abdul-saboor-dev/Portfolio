import { expect, test } from '@playwright/test';

test('CV header leads the body reveal and leaves after the body retracts', async ({
  page,
}) => {
  await page.goto('/');
  await page.waitForFunction(
    () => document.querySelector('.kinetic-hero')?.dataset.scrollIdentity === 'ready',
  );
  await page.evaluate(() => {
    window.__cvMotionFrames = [];
    const sample = () => {
      const dialog = document.querySelector('.cv-viewer');
      if (dialog?.open) {
        const clip = getComputedStyle(dialog).clipPath;
        const bottomInset = Number(clip.match(/^inset\(0px 0px ([\d.]+)px/)?.[1] || 0);
        window.__cvMotionFrames.push({
          top: dialog.querySelector('.cv-viewer__header').getBoundingClientRect().top,
          visibleHeight: dialog.offsetHeight - bottomInset,
          headerHeight: dialog.querySelector('.cv-viewer__header').offsetHeight,
        });
      }
      if (window.__cvMotionFrames.length < 180) requestAnimationFrame(sample);
    };
    requestAnimationFrame(sample);
  });

  const trigger = page.getByRole('button', { name: 'View CV' });
  await trigger.click();
  const dialog = page.getByRole('dialog', { name: 'CV' });
  await expect(dialog).toBeVisible();
  await expect
    .poll(() => dialog.evaluate((element) => getComputedStyle(element).clipPath))
    .toContain('inset(0px round 16px)');
  const opening = await page.evaluate(() => window.__cvMotionFrames);
  expect(
    opening.some(
      (frame) => frame.top < 0 && frame.visibleHeight <= frame.headerHeight + 2,
    ),
  ).toBe(true);
  expect(
    opening.some(
      (frame) => frame.top >= 0 && frame.visibleHeight <= frame.headerHeight + 2,
    ),
  ).toBe(true);

  await page.evaluate(() => {
    window.__cvMotionFrames = [];
  });
  await dialog.getByRole('button', { name: 'Close CV viewer' }).click();
  await expect(dialog).not.toBeVisible();
  const closing = await page.evaluate(() => window.__cvMotionFrames);
  expect(
    closing.some(
      (frame) => frame.top >= 0 && frame.visibleHeight <= frame.headerHeight + 2,
    ),
  ).toBe(true);
  expect(
    closing.some(
      (frame) => frame.top < 0 && frame.visibleHeight <= frame.headerHeight + 2,
    ),
  ).toBe(true);
  await expect(trigger).toBeFocused();
});

test('CV shell opens before a delayed document preview loads', async ({ page }) => {
  let releaseImage;
  const blockedImage = new Promise((resolve) => {
    releaseImage = resolve;
  });
  await page.route('**/demo-cv-preview.png', async (route) => {
    await blockedImage;
    await route.continue();
  });
  await page.goto('/');
  await page.waitForFunction(
    () => document.querySelector('.kinetic-hero')?.dataset.scrollIdentity === 'ready',
  );
  const trigger = page.getByRole('button', { name: 'View CV' });
  await trigger.click();
  const dialog = page.getByRole('dialog', { name: 'CV' });
  await expect(dialog).toBeVisible();
  await expect(dialog.locator('.cv-viewer__document')).toHaveAttribute(
    'data-document-state',
    'loading',
  );
  await expect(dialog.getByText('Opening document…')).toBeVisible();
  releaseImage();
  await expect(dialog.locator('.cv-viewer__document')).toHaveAttribute(
    'data-document-state',
    'ready',
  );
  await page.keyboard.press('Escape');
  await expect(dialog).not.toBeVisible();
  await expect(trigger).toBeFocused();
});

test('CV preview retries after a failed load and the viewer reopens', async ({
  page,
}) => {
  let requests = 0;
  await page.route('**/demo-cv-preview.png', async (route) => {
    requests += 1;
    if (requests === 1) {
      await route.fulfill({ status: 404, body: 'Not found' });
      return;
    }
    await route.continue();
  });
  await page.goto('/');
  await page.waitForFunction(
    () => document.querySelector('.kinetic-hero')?.dataset.scrollIdentity === 'ready',
  );
  const trigger = page.getByRole('button', { name: 'View CV' });
  const dialog = page.getByRole('dialog', { name: 'CV' });
  await trigger.click();
  await expect(dialog.locator('.cv-viewer__document')).toHaveAttribute(
    'data-document-state',
    'error',
  );
  await dialog.getByRole('button', { name: 'Close CV viewer' }).click();
  await expect(dialog).not.toBeVisible();
  await trigger.click();
  await expect(dialog.locator('.cv-viewer__document')).toHaveAttribute(
    'data-document-state',
    'ready',
  );
  expect(requests).toBe(2);
});

test('local demo CV opens, downloads, and restores focus and scroll', async ({
  page,
}) => {
  await page.goto('/');
  await page.waitForFunction(
    () => document.querySelector('.kinetic-hero')?.dataset.scrollIdentity === 'ready',
  );
  const response = await page.request.get('/demo-cv.pdf');
  expect(response.ok()).toBe(true);
  expect(response.headers()['content-type']).toContain('application/pdf');
  const pdf = await response.body();
  expect(pdf.subarray(0, 5).toString()).toBe('%PDF-');
  const trigger = page.getByRole('button', { name: 'View CV' });
  const before = await page.evaluate(() => ({
    scrollY: window.scrollY,
    identity: document.querySelector('.kinetic-hero').dataset.scrollIdentity,
  }));
  await trigger.click();
  const dialog = page.getByRole('dialog', { name: 'CV' });
  await expect(dialog).toBeVisible();
  await expect(dialog).toHaveCSS('border-radius', '16px');
  await expect(dialog.getByText('Curriculum vitae')).toBeVisible();
  await expect(dialog.getByRole('img', { name: 'CV document preview' })).toHaveAttribute(
    'src',
    '/demo-cv-preview.png',
  );
  await dialog.getByRole('button', { name: 'Zoom in' }).click();
  await expect(dialog.locator('.cv-viewer__zoom output')).toHaveText('125%');
  const documentScroll = dialog.locator('.cv-viewer__document');
  await dialog.getByRole('button', { name: 'Zoom in' }).click();
  await expect(documentScroll).toHaveCSS('scrollbar-width', 'thin');
  await documentScroll.hover();
  await page.mouse.wheel(0, 250);
  await expect
    .poll(() => documentScroll.evaluate((element) => element.scrollTop))
    .toBeGreaterThan(0);
  const download = page.waitForEvent('download');
  await dialog.getByRole('link', { name: 'Download PDF' }).click();
  expect((await download).suggestedFilename()).toBe('abdul-saboor-cv.pdf');
  await page.keyboard.press('Escape');
  await expect(dialog).toBeVisible();
  await expect(dialog).not.toBeVisible();
  await expect(trigger).toBeFocused();
  expect(await page.evaluate(() => document.documentElement.style.overflow)).toBe('');
  expect(await page.evaluate(() => window.scrollY)).toBe(before.scrollY);
  await expect(page.locator('.kinetic-hero')).toHaveAttribute(
    'data-scroll-identity',
    before.identity,
  );
});

test('artwork viewer uses shared close control and restores page state', async ({
  page,
}) => {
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
    total: Number(root.querySelector('.projects').dataset.timelineUnits),
  }));
  const target =
    metrics.start +
    metrics.identity +
    metrics.education +
    metrics.skills +
    (metrics.projects * 5.25) / metrics.total;
  await page.evaluate((value) => window.scrollTo(0, value), target);
  await expect(page.locator('.projects')).toHaveAttribute(
    'data-projects-state',
    'design',
  );
  const before = await page.evaluate(() => window.scrollY);
  const trigger = page.getByRole('button', { name: 'View artwork' });
  await trigger.click();
  const dialog = page.getByRole('dialog', { name: 'Natural Forms' });
  await expect(dialog).toBeVisible();
  const close = dialog.getByRole('button', { name: 'Close artwork viewer' });
  await expect(close).toBeFocused();
  await close.click();
  await expect(dialog).not.toBeVisible();
  await expect(trigger).toBeFocused();
  expect(Math.abs((await page.evaluate(() => window.scrollY)) - before)).toBeLessThan(2);
  expect(await page.evaluate(() => document.documentElement.style.overflow)).toBe('');
});
