import { expect, test } from '@playwright/test';

async function ready(page) {
  await page.goto('/', { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(
    () => document.querySelector('.kinetic-hero')?.dataset.scrollIdentity === 'ready',
  );
  return page.locator('.kinetic-hero').evaluate((root) => ({
    start: Number(root.dataset.scrollStart),
    identity: Number(root.dataset.scrollDistance),
    education: Number(root.dataset.educationScrollDistance),
    skills: Number(root.dataset.skillsScrollDistance),
    projects: Number(root.dataset.projectsScrollDistance),
    contact: Number(root.dataset.contactScrollDistance),
  }));
}

async function seekContact(page, metrics, fraction) {
  const y =
    metrics.start +
    metrics.identity +
    metrics.education +
    metrics.skills +
    metrics.projects +
    metrics.contact * fraction;
  await page.evaluate((target) => window.scrollTo(0, target), y);
  await page.waitForTimeout(160);
}

test('Contact handoff is scroll-driven and reversible', async ({ page }) => {
  const metrics = await ready(page);
  await seekContact(page, metrics, 0.4);
  await expect(
    page.locator('.hero-navigation__desktop a[href="#projects"]'),
  ).toHaveAttribute('aria-current', 'page');
  await seekContact(page, metrics, 0.5);
  if (page.viewportSize().width > 600) {
    await page.screenshot({ path: 'test-results/contact-handoff-desktop.png' });
  }
  await expect(page.locator('.contact')).toHaveAttribute('data-contact-progress', /0\.5/);
  const halfway = await page
    .locator('.projects__scene')
    .evaluate((el) => getComputedStyle(el).transform);
  expect(halfway).not.toBe('none');
  await seekContact(page, metrics, 0.8);
  await expect(
    page.locator('.hero-navigation__desktop a[href="#contact"]'),
  ).toHaveAttribute('aria-current', 'page');
  await seekContact(page, metrics, 0.9);
  await expect(page.locator('.contact')).toHaveAttribute('aria-hidden', 'false');
  await expect(
    page.getByRole('heading', { name: 'GOOD IDEAS NEED PEOPLE.' }),
  ).toBeVisible();
  await expect(
    page.getByRole('link', { name: /abdulsaboor9825211@gmail.com/ }),
  ).toHaveAttribute('href', 'mailto:abdulsaboor9825211@gmail.com');
  await seekContact(page, metrics, 0);
  await expect(page.locator('.contact')).toHaveAttribute('aria-hidden', 'true');
  await expect(page.locator('.projects')).toHaveAttribute('aria-hidden', 'false');
});

test('Contact canvas stays populated and pauses only while offscreen', async ({
  page,
}, testInfo) => {
  const metrics = await ready(page);
  await expect(page.locator('.contact__crowd')).toHaveAttribute(
    'data-crowd-state',
    'ready',
  );
  const canvas = page.locator('.contact__crowd canvas');
  const hasPaintedPixels = () =>
    canvas.evaluate((el) => {
      const pixels = el.getContext('2d').getImageData(0, 0, el.width, el.height).data;
      for (let i = 3; i < pixels.length; i += 4) if (pixels[i] > 0) return true;
      return false;
    });
  expect(await hasPaintedPixels()).toBe(true);
  await expect(page.locator('.contact__crowd')).toHaveAttribute(
    'data-crowd-playback',
    'paused',
  );
  await seekContact(page, metrics, 1);
  expect(await hasPaintedPixels()).toBe(true);
  await page.screenshot({
    path: `test-results/contact-hotfix-${testInfo.project.name}.png`,
  });
  await expect(page.locator('.contact__crowd')).toHaveAttribute(
    'data-crowd-playback',
    'playing',
  );
  await expect(page.getByRole('button', { name: /crowd animation/i })).toHaveCount(0);
  await seekContact(page, metrics, 0);
  await expect(page.locator('.contact__crowd')).toHaveAttribute(
    'data-crowd-playback',
    'paused',
  );
});

test('Creative Continue reaches Contact and copy email confirms success', async ({
  page,
  context,
}) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  const metrics = await ready(page);
  await seekContact(page, metrics, 0);
  await page.locator('.projects__chapter--design .projects__continue').click();
  await expect(page.locator('.contact')).toHaveAttribute('aria-hidden', 'false', {
    timeout: 10000,
  });
  await expect(page.locator('.contact')).toHaveAttribute(
    'data-contact-progress',
    '1.000',
    { timeout: 12000 },
  );
  await page.getByRole('button', { name: 'Copy email' }).click();
  await expect(page.getByRole('status')).toHaveText('Email address copied');
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(
    'abdulsaboor9825211@gmail.com',
  );
});

test('Contact navigation, social links, and back to top work', async ({ page }) => {
  await ready(page);
  if (page.viewportSize().width <= 600) {
    await page.getByRole('button', { name: 'Menu', exact: true }).click();
    await page
      .getByRole('navigation', { name: 'Mobile portfolio sections' })
      .getByRole('link', { name: /Contact/ })
      .click();
  } else {
    await page
      .getByRole('navigation', { name: 'Portfolio sections' })
      .getByRole('link', { name: /Contact/ })
      .click();
  }
  await expect(page.locator('.contact')).toHaveAttribute('aria-hidden', 'false', {
    timeout: 10000,
  });
  await expect(page.locator('.contact__socials a')).toHaveCount(3);
  await expect(page.locator('.contact')).toHaveAttribute(
    'data-contact-progress',
    '1.000',
    { timeout: 12000 },
  );
  for (const link of await page.locator('.contact__socials a').all()) {
    await expect(link).toHaveAttribute('target', '_blank');
    await expect(link).toHaveAttribute('rel', /noopener/);
  }
  await expect(page.locator('.contact__footer')).toHaveCount(0);
  await expect(page.locator('.contact__ground')).toContainText(
    `© ${new Date().getFullYear()} Abdul Saboor.`,
  );
  await page.getByRole('button', { name: 'Back to top' }).click();
  await expect(page.locator('.kinetic-hero')).toHaveAttribute(
    'data-identity-state',
    'hero',
    { timeout: 12000 },
  );
});

test('Contact remains readable with reduced motion and has no horizontal overflow', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await ready(page);
  await expect(page.locator('.contact')).toHaveAttribute('aria-hidden', 'false');
  await expect(page.locator('.contact__crowd canvas')).toBeVisible();
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1),
  ).toBe(true);
  expect(
    await page
      .locator('.contact__ground button span')
      .evaluate((arrow) => getComputedStyle(arrow).animationName),
  ).toBe('none');
});

test('crowd keeps walking at rest and while the mobile menu is open', async ({
  page,
}, testInfo) => {
  test.skip(testInfo.project.name !== 'desktop-chromium');
  await page.setViewportSize({ width: 390, height: 844 });
  const metrics = await ready(page);
  await seekContact(page, metrics, 1);
  const canvas = page.locator('.contact__crowd canvas');
  await expect(page.locator('.contact__crowd')).toHaveAttribute(
    'data-crowd-playback',
    'playing',
  );
  const changesAfter = async (milliseconds) => {
    const initial = await canvas.evaluate((element) => element.toDataURL());
    await page.waitForTimeout(milliseconds);
    expect(await canvas.evaluate((element) => element.toDataURL())).not.toBe(initial);
  };
  await changesAfter(1000);
  await page.getByRole('button', { name: 'Menu', exact: true }).click();
  await expect(page.locator('.hero-navigation__dialog')).toHaveAttribute(
    'data-menu-state',
    'open',
  );
  await changesAfter(1000);
  await page.keyboard.press('Escape');
});

test('Contact adapts to desktop, tablet, narrow mobile, and landscape', async ({
  page,
}, testInfo) => {
  test.skip(testInfo.project.name !== 'desktop-chromium');
  await ready(page);
  for (const [width, height] of [
    [1440, 900],
    [1365, 635],
    [1366, 768],
    [768, 1024],
    [430, 932],
    [390, 844],
    [375, 667],
    [320, 568],
    [844, 390],
  ]) {
    await page.setViewportSize({ width, height });
    await page.waitForTimeout(500);
    const metrics = await page.locator('.kinetic-hero').evaluate((root) => ({
      start: Number(root.dataset.scrollStart),
      identity: Number(root.dataset.scrollDistance),
      education: Number(root.dataset.educationScrollDistance),
      skills: Number(root.dataset.skillsScrollDistance),
      projects: Number(root.dataset.projectsScrollDistance),
      contact: Number(root.dataset.contactScrollDistance),
    }));
    await seekContact(page, metrics, 1);
    const geometry = await page.evaluate(() => {
      const rect = (selector) => document.querySelector(selector).getBoundingClientRect();
      return {
        stage: rect('.contact').toJSON(),
        headline: rect('.contact__editorial h2').toJSON(),
        indicator: rect('.contact__indicator').toJSON(),
        introduction: rect('.contact__intro').toJSON(),
        details: rect('.contact__details').toJSON(),
        crowd: rect('.contact__crowd').toJSON(),
        ground: rect('.contact__ground').toJSON(),
        groundBackground: getComputedStyle(document.querySelector('.contact__ground'))
          .backgroundColor,
        groundBorder: parseFloat(
          getComputedStyle(document.querySelector('.contact__ground')).borderTopWidth,
        ),
        arrowAnimation: getComputedStyle(
          document.querySelector('.contact__ground button span'),
        ).animationName,
        markLeft: rect('#glyph-a-01').left,
        markBottom: Math.max(rect('#glyph-a-01').bottom, rect('#glyph-s-01').bottom),
        markOpacity: getComputedStyle(document.querySelector('#glyph-a-01')).opacity,
        markTarget: Number(
          document.querySelector('#glyph-a-01').dataset.monogramTargetLeft,
        ),
        overflow: document.documentElement.scrollWidth - innerWidth,
      };
    });
    expect(
      geometry.overflow,
      `${width}x${height} horizontal overflow`,
    ).toBeLessThanOrEqual(1);
    expect(
      Math.abs(geometry.markLeft - geometry.markTarget),
      `${width}x${height} AS alignment`,
    ).toBeLessThan(2);
    expect(Number(geometry.markOpacity)).toBeGreaterThan(0.9);
    expect(geometry.headline.left).toBeGreaterThanOrEqual(-1);
    expect(geometry.headline.right).toBeLessThanOrEqual(width + 1);
    expect(
      geometry.indicator.top,
      `${width}x${height} header clearance`,
    ).toBeGreaterThanOrEqual(geometry.markBottom + 8);
    expect(
      geometry.crowd.top,
      `${width}x${height} content clearance`,
    ).toBeGreaterThanOrEqual(
      Math.max(geometry.details.bottom, geometry.introduction.bottom) - 1,
    );
    expect(geometry.groundBackground).toBe('rgb(245, 245, 242)');
    expect(geometry.groundBorder).toBeGreaterThanOrEqual(4);
    expect(geometry.arrowAnimation).toBe('contact-arrow-bounce');
    expect(Math.abs(geometry.stage.height - height)).toBeLessThanOrEqual(2);
    expect(Math.abs(geometry.crowd.bottom - height)).toBeLessThanOrEqual(2);
    expect(Math.abs(geometry.ground.bottom - height)).toBeLessThanOrEqual(2);
    if ([1440, 1365, 390, 320, 844].includes(width)) {
      await page.screenshot({ path: `test-results/contact-${width}x${height}.png` });
    }
    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
    await page.waitForTimeout(120);
    const groundBottom = await page
      .locator('.contact__ground')
      .evaluate((el) => el.getBoundingClientRect().bottom);
    expect(
      Math.abs(groundBottom - height),
      `${width}x${height} final edge`,
    ).toBeLessThanOrEqual(2);
    if (width === 320 || (width === 844 && height === 390)) {
      await page.screenshot({
        path: `test-results/contact-${width}x${height}-bottom.png`,
      });
    }
  }
});
