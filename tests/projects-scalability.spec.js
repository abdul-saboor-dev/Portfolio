import { expect, test } from '@playwright/test';
import { FALLBACK_CONTENT } from '../src/cms/validation.js';
import { CREATIVE_DEMOS, PROJECTS_FALLBACK } from '../src/projects/content.js';

function fixture(count, reverse = false, artCount = count, titleSuffix = '') {
  const order = (index, total) => (reverse ? total - index : index);
  return {
    ...FALLBACK_CONTENT,
    projects: Array.from({ length: count }, (_, index) => ({
      ...PROJECTS_FALLBACK[0],
      _id: `project-${index}`,
      order: order(index, count),
      title: `Development ${index}`,
    })),
    creativeWork: Array.from({ length: artCount }, (_, index) => ({
      ...CREATIVE_DEMOS[0],
      _id: `artwork-${index}`,
      order: order(index, artCount),
      title: `Artwork ${index}${titleSuffix}`,
      artworkUrl: '/projects/dae2uni-desktop.png',
      artworkRatio: 16 / 9,
      alt: `Artwork ${index}`,
    })),
  };
}

async function seekUnit(page, unit) {
  await page.evaluate((targetUnit) => {
    const root = document.querySelector('.kinetic-hero');
    const scene = root.querySelector('.projects');
    const start = Number(root.dataset.scrollStart);
    const before =
      Number(root.dataset.scrollDistance) +
      Number(root.dataset.educationScrollDistance) +
      Number(root.dataset.skillsScrollDistance);
    const distance = Number(root.dataset.projectsScrollDistance);
    window.scrollTo(
      0,
      start + before + (distance * targetUnit) / Number(scene.dataset.timelineUnits),
    );
  }, unit);
}

test('CMS galleries support independent empty through 20-record collections with bounded animated cards', async ({
  page,
}, testInfo) => {
  let count = 0;
  let artCount = 0;
  await page.addInitScript(() => {
    window.__PORTFOLIO_PREVIEW__ = true;
  });
  await page.route('**/api/draft-mode/content', (route) =>
    route.fulfill({
      contentType: 'application/json',
      body: JSON.stringify(fixture(count, false, artCount)),
    }),
  );
  await page.goto('/');
  await page.waitForFunction(
    () => document.querySelector('.kinetic-hero')?.dataset.scrollIdentity === 'ready',
  );
  for (const [nextCount, nextArtCount] of [
    [0, 0],
    [1, 1],
    [3, 3],
    [10, 10],
    [20, 20],
    [20, 0],
    [0, 20],
  ]) {
    const changed = count !== nextCount || artCount !== nextArtCount;
    count = nextCount;
    artCount = nextArtCount;
    if (changed)
      await page.evaluate(() =>
        window.dispatchEvent(new Event('portfolio:preview-refresh')),
      );
    const scene = page.locator('.projects');
    await expect(scene).toHaveAttribute('data-project-count', String(count));
    await expect(scene).toHaveAttribute('data-art-count', String(artCount));
    await expect(scene).toHaveAttribute(
      'data-timeline-units',
      String(3 + count + artCount),
    );
    if (count === 20 && artCount === 20) {
      await seekUnit(page, 10.85);
      await expect
        .poll(() => scene.getAttribute('data-build-selected-id'))
        .toBe('project-10');
      await expect
        .poll(() => scene.evaluate((element) => Number(element.dataset.buildProgress)))
        .toBeGreaterThan(9.9);
      await testInfo.attach('development-20-records', {
        body: await page.screenshot({
          path: `test-results/phase10a-${testInfo.project.name}-build.png`,
        }),
        contentType: 'image/png',
      });
      await seekUnit(page, 32.2);
      await expect
        .poll(() => scene.getAttribute('data-art-selected-id'))
        .toBe('artwork-10');
      await expect
        .poll(() => scene.evaluate((element) => Number(element.dataset.artProgress)))
        .toBeGreaterThan(9.9);
      await testInfo.attach('creative-20-records', {
        body: await page.screenshot({
          path: `test-results/phase10a-${testInfo.project.name}-creative.png`,
        }),
        contentType: 'image/png',
      });
    }
    await seekUnit(page, 0.85 + count);
    await expect
      .poll(() => scene.evaluate((element) => Number(element.dataset.buildProgress)))
      .toBeGreaterThan(count - 0.08);
    await expect(page.locator(`[data-project-card="${count}"]`)).toHaveCount(1);
    expect(await page.locator('[data-project-card]').count()).toBeLessThanOrEqual(8);
    await seekUnit(page, 2.2 + count + artCount);
    await expect
      .poll(() => scene.evaluate((element) => Number(element.dataset.artProgress)))
      .toBeGreaterThan(artCount - 0.08);
    await expect(page.locator(`[data-artwork="${artCount}"]`)).toHaveCount(1);
    expect(await page.locator('[data-artwork]').count()).toBeLessThanOrEqual(8);
    await expect(page.locator('.projects__reduced')).toHaveCount(0);
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1),
    ).toBe(true);
  }
});

test('record identity survives reordering in a live preview and selects unmounted records', async ({
  page,
}) => {
  let reverse = false;
  let titleSuffix = '';
  await page.addInitScript(() => {
    window.__PORTFOLIO_PREVIEW__ = true;
  });
  await page.route('**/api/draft-mode/content', (route) =>
    route.fulfill({
      contentType: 'application/json',
      body: JSON.stringify(fixture(20, reverse, 20, titleSuffix)),
    }),
  );
  await page.goto('/');
  await page.waitForFunction(
    () => document.querySelector('.kinetic-hero')?.dataset.scrollIdentity === 'ready',
  );
  await page.evaluate(() =>
    window.dispatchEvent(
      new CustomEvent('kinetic:preview-navigate', {
        detail: { type: 'project', id: 'project-17' },
      }),
    ),
  );
  await expect
    .poll(() => page.locator('.projects').getAttribute('data-build-selected-id'))
    .toBe('project-17');
  expect(await page.locator('[data-project-card]').count()).toBeLessThanOrEqual(8);
  reverse = true;
  await page.evaluate(() => window.dispatchEvent(new Event('portfolio:preview-refresh')));
  await expect
    .poll(() => page.locator('.projects').getAttribute('data-build-selected-id'))
    .toBe('project-17');
  await expect
    .poll(() =>
      page.locator('.projects').evaluate((scene) => Number(scene.dataset.buildProgress)),
    )
    .toBeLessThan(3);
  await page.evaluate(() =>
    window.dispatchEvent(
      new CustomEvent('kinetic:preview-navigate', {
        detail: { type: 'creativeWork', id: 'artwork-17' },
      }),
    ),
  );
  await expect
    .poll(() => page.locator('.projects').getAttribute('data-art-selected-id'))
    .toBe('artwork-17');
  const trigger = page.locator(
    '[data-art-detail] [data-cms-edit="creativeWork|artwork-17|title"]',
  );
  await expect(trigger).toHaveText('Artwork 17');
  titleSuffix = ' revised';
  await page.evaluate(() => window.dispatchEvent(new Event('portfolio:preview-refresh')));
  await expect(trigger).toHaveText('Artwork 17 revised');
  await expect
    .poll(() => page.locator('.projects').getAttribute('data-art-selected-id'))
    .toBe('artwork-17');
});

test('maximum valid CMS copy stays legible in compact project chapters', async ({
  page,
}, testInfo) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.addInitScript(() => {
    window.__PORTFOLIO_PREVIEW__ = true;
  });
  const content = fixture(1);
  const description =
    'A detailed creative project developed with thoughtful interaction, careful visual hierarchy, and responsive behavior. '
      .repeat(3)
      .slice(0, 250);
  content.projects[0].title = 'Thoughtful Development Project Portfolio';
  content.projects[0].shortDescription = description;
  content.projects[0].technologies = Array.from(
    { length: 10 },
    (_, index) => `Tool ${index + 1}`,
  );
  content.creativeWork[0].title = 'A Thoughtful Creative Editorial Project';
  content.creativeWork[0].description = description;
  await page.route('**/api/draft-mode/content', (route) =>
    route.fulfill({ contentType: 'application/json', body: JSON.stringify(content) }),
  );
  await page.goto('/');
  await page.waitForFunction(
    () => document.querySelector('.kinetic-hero')?.dataset.scrollIdentity === 'ready',
  );
  let previousViewport = { width: 390, height: 844 };
  for (const viewport of [
    { width: 390, height: 844 },
    { width: 320, height: 568 },
    { width: 844, height: 390 },
  ]) {
    const revision = await page
      .locator('.kinetic-hero')
      .getAttribute('data-scroll-geometry-revision');
    await page.setViewportSize(viewport);
    if (
      viewport.width !== previousViewport.width ||
      viewport.height !== previousViewport.height
    )
      await page.waitForFunction(
        (before) =>
          Number(
            document.querySelector('.kinetic-hero')?.dataset.scrollGeometryRevision,
          ) >=
          before + 2,
        Number(revision),
      );
    previousViewport = viewport;
    for (const [unit, chapter] of [
      [0.9, 'build'],
      [3.25, 'design'],
    ]) {
      await seekUnit(page, unit);
      await expect(page.locator('.projects')).toHaveAttribute(
        'data-projects-state',
        chapter === 'build' ? 'development' : 'design',
      );
      const bounds = await page
        .locator(`.projects__chapter--${chapter}`)
        .evaluate((root) => {
          const rect = (selector) =>
            root.querySelector(selector)?.getBoundingClientRect();
          return {
            field: rect('.projects__field')?.toJSON(),
            media: rect(
              root.classList.contains('projects__chapter--build')
                ? '[data-project-card="0"]'
                : '[data-artwork="0"]',
            )?.toJSON(),
            detail: rect('.projects__detail[aria-hidden="false"]')?.toJSON(),
            controls: rect('.projects__controls')?.toJSON(),
            continue: rect('.projects__continue')?.toJSON(),
          };
        });
      if (viewport.width < viewport.height) {
        expect(bounds.detail.top).toBeGreaterThan(bounds.field.bottom);
        expect(bounds.continue.top).toBeGreaterThan(bounds.controls.bottom);
      } else {
        expect(
          chapter === 'build'
            ? bounds.detail.right < bounds.field.left
            : bounds.field.right < bounds.detail.left,
        ).toBe(true);
        const overlapWidth = Math.max(
          0,
          Math.min(bounds.media.right, bounds.continue.right) -
            Math.max(bounds.media.left, bounds.continue.left),
        );
        const overlapHeight = Math.max(
          0,
          Math.min(bounds.media.bottom, bounds.continue.bottom) -
            Math.max(bounds.media.top, bounds.continue.top),
        );
        expect(overlapWidth * overlapHeight).toBe(0);
      }
      expect(bounds.controls.top).toBeGreaterThan(bounds.detail.bottom);
      expect(bounds.continue.bottom).toBeLessThanOrEqual(viewport.height);
      if (viewport.width === 320 || viewport.width === 844)
        await testInfo.attach(`${viewport.width}-${chapter}-long-copy`, {
          body: await page.screenshot({
            path: `test-results/phase10a-${viewport.width}-${chapter}-long-copy.png`,
          }),
          contentType: 'image/png',
        });
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1),
      ).toBe(true);
    }
  }
});
