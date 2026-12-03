import { expect, test } from '@playwright/test';

test('CV window travels upward as one complete surface on open and close', async ({
  page,
}) => {
  await page.goto('/');
  await page.waitForFunction(
    () => document.querySelector('.kinetic-hero')?.dataset.scrollIdentity === 'ready',
  );
  const startCapture = () =>
    page.evaluate(() => {
      window.__cvMotionFrames = [];
      const captureId = (window.__cvCaptureId || 0) + 1;
      window.__cvCaptureId = captureId;
      const record = () => {
        const dialog = document.querySelector('.cv-viewer');
        if (dialog?.open) {
          const bounds = dialog.getBoundingClientRect();
          const panel = dialog.querySelector('.cv-viewer__panel').getBoundingClientRect();
          window.__cvMotionFrames.push({
            top: bounds.top,
            bottom: bounds.bottom,
            height: bounds.height,
            panelTop: panel.top,
            panelHeight: panel.height,
            clip: getComputedStyle(dialog).clipPath,
          });
        }
      };
      const dialog = document.querySelector('.cv-viewer');
      const observer = new MutationObserver(() => record());
      observer.observe(dialog, { attributes: true, attributeFilter: ['open'] });
      const sample = () => {
        if (window.__cvCaptureId !== captureId) {
          observer.disconnect();
          return;
        }
        record();
        requestAnimationFrame(sample);
      };
      requestAnimationFrame(sample);
    });

  const trigger = page.getByRole('button', { name: 'View CV' });
  await startCapture();
  await trigger.click();
  const dialog = page.getByRole('dialog', { name: 'CV' });
  await expect(dialog).toHaveAttribute('data-motion-phase', 'open');
  const opening = await page.evaluate(() => {
    window.__cvCaptureId += 1;
    return window.__cvMotionFrames;
  });
  expect(opening.some((frame) => frame.top >= page.viewportSize().height)).toBe(true);
  expect(opening.some((frame) => frame.bottom <= page.viewportSize().height)).toBe(true);
  expect(opening.every((frame) => Math.abs(frame.height - opening[0].height) < 1)).toBe(
    true,
  );
  expect(opening.every((frame) => Math.abs(frame.panelTop - frame.top) < 2)).toBe(true);
  expect(opening.every((frame) => frame.clip === 'none')).toBe(true);

  await startCapture();
  await dialog.getByRole('button', { name: 'Close CV viewer' }).click();
  await expect(dialog).not.toBeVisible();
  const closing = await page.evaluate(() => {
    window.__cvCaptureId += 1;
    return window.__cvMotionFrames;
  });
  expect(closing.some((frame) => frame.top < 0)).toBe(true);
  expect(closing.every((frame) => Math.abs(frame.height - closing[0].height) < 1)).toBe(
    true,
  );
  expect(closing.every((frame) => Math.abs(frame.panelTop - frame.top) < 2)).toBe(true);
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

test('CV transition can close during entrance and remains contained after resize', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await page.waitForFunction(
    () => document.querySelector('.kinetic-hero')?.dataset.scrollIdentity === 'ready',
  );
  const trigger = page.getByRole('button', { name: 'View CV' });
  const dialog = page.getByRole('dialog', { name: 'CV' });
  await trigger.click();
  await page.keyboard.press('Escape');
  await expect(dialog).not.toBeVisible();
  await expect(trigger).toBeFocused();
  await trigger.click();
  await page.setViewportSize({ width: 844, height: 390 });
  await expect(dialog).toHaveAttribute('data-motion-phase', 'open');
  await expect
    .poll(() => dialog.evaluate((element) => element.getBoundingClientRect().height))
    .toBeLessThan(390);
  const bounds = await dialog.boundingBox();
  expect(bounds.x).toBeGreaterThanOrEqual(0);
  expect(bounds.y).toBeGreaterThanOrEqual(0);
  expect(bounds.x + bounds.width).toBeLessThanOrEqual(844);
  expect(bounds.y + bounds.height).toBeLessThanOrEqual(390);
  await expect(dialog.getByRole('button', { name: 'Close CV viewer' })).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(dialog).not.toBeVisible();
  await expect(trigger).toBeFocused();
});

test('reduced motion opens the complete CV window without viewport travel', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  const trigger = page.getByRole('button', { name: 'View CV' });
  await trigger.click();
  const dialog = page.getByRole('dialog', { name: 'CV' });
  await expect(dialog).toHaveAttribute('data-motion-phase', 'open');
  await expect(dialog).toHaveCSS('transform', 'matrix(1, 0, 0, 1, 0, 0)');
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
