import { expect, test } from '@playwright/test';
import { PROJECTS_FALLBACK } from '../src/projects/content.js';

async function mockDetailProject(page, projectPatch = {}) {
  await page.addInitScript(() => {
    window.__PORTFOLIO_PREVIEW__ = true;
    window.__PORTFOLIO_STUDIO_URL__ = 'http://localhost:3333';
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
            ...projectPatch,
          },
        ],
      }),
    }),
  );
}

async function mockCreativeDetails(page) {
  await page.addInitScript(() => {
    window.__PORTFOLIO_PREVIEW__ = true;
    window.__PORTFOLIO_STUDIO_URL__ = 'http://localhost:3333';
  });
  await page.route('**/api/draft-mode/content', (route) =>
    route.fulfill({
      contentType: 'application/json',
      body: JSON.stringify({
        creativeWork: [
          {
            _id: 'creative-details-fixture',
            slug: 'creative-details-fixture',
            title: 'Editorial exploration',
            category: 'Visual study',
            description: 'An editorial study with a deliberately different composition.',
            extendedDescription:
              'A longer description of the artwork and the choices behind it. '.repeat(9),
            artworkUrl: '/projects/portrait-desktop.png',
            artworkRatio: 16 / 9,
            alt: 'Editorial exploration artwork',
            showDetails: true,
            showCaseStudy: false,
            showLive: false,
            showGithub: false,
            visible: true,
            order: 0,
            gallery: {
              enabled: true,
              images: [
                {
                  _key: 'supporting',
                  url: '/projects/legacy-desktop.png',
                  width: 1440,
                  height: 810,
                  alt: 'Supporting visual study',
                  caption: 'Supporting visual study',
                },
              ],
            },
          },
        ],
      }),
    }),
  );
}

test('case study chapters retain editorial order and natural reading progress', async ({
  page,
}, testInfo) => {
  await mockDetailProject(page, {
    showDetails: false,
    showCaseStudy: true,
    caseStudy: {
      introduction: 'Context for the project.',
      blocks: [
        {
          _key: 'a',
          _type: 'caseStatement',
          headline: 'THE PROBLEM.',
          supporting: 'A clear explanation.',
          visible: true,
        },
        { _key: 'hidden', _type: 'caseStatement', headline: 'HIDDEN.', visible: false },
        {
          _key: 'b',
          _type: 'caseTechnology',
          heading: 'THE STACK.',
          technologyRefs: [
            {
              _id: 'skill-zod',
              name: 'Zod',
              logoUrl: '/skills/png/zod.png',
              logoAlt: 'Zod logo',
              category: 'Tools',
            },
          ],
          visible: true,
        },
        { _key: 'c', _type: 'caseClosing', headline: 'WHAT COMES NEXT.', visible: true },
      ],
    },
  });
  await page.goto('/projects/dae2uni-pathway', { waitUntil: 'domcontentloaded' });
  const dialog = page.getByRole('dialog', { name: 'DAE2UNI Pathway case study' });
  await expect(dialog).toBeVisible();
  await expect(dialog.locator('[data-case-block]')).toHaveCount(3);
  await expect(dialog.locator('[data-case-block]').nth(1)).toHaveAttribute(
    'data-case-number',
    '2',
  );
  await expect(dialog.getByText('Zod', { exact: true })).toBeVisible();
  await expect(
    dialog.locator('.project-window__header, .project-window__progress'),
  ).toHaveCount(0);
  const back = dialog.getByRole('button', { name: 'Go Back' });
  const backAtStart = await back.boundingBox();
  if (process.env.CAPTURE_VISUAL)
    await page.screenshot({
      path: `test-results/project-window-start-${testInfo.project.name}.png`,
    });
  await page.keyboard.press('Tab');
  await expect(back).toBeFocused();
  await expect(dialog.getByRole('heading', { name: 'DAE2UNI Pathway' })).toHaveAttribute(
    'data-sanity',
    /project/,
  );
  await expect(dialog.locator('.case-study__introduction')).toHaveAttribute(
    'data-sanity',
    /caseStudy/,
  );
  await expect(dialog.getByRole('heading', { name: 'THE PROBLEM.' })).toHaveAttribute(
    'data-sanity',
    /caseStudy/,
  );
  const statement = dialog.locator('[data-case-block="caseStatement"]');
  const headingBounds = await statement.locator('.case-block__heading').boundingBox();
  const supportingBounds = await statement
    .locator('.case-block__supporting')
    .boundingBox();
  if (testInfo.project.name === 'desktop-chromium') {
    expect(supportingBounds.x).toBeGreaterThan(headingBounds.x + headingBounds.width);
    expect(supportingBounds.y).toBeGreaterThan(headingBounds.y);
    expect(supportingBounds.y).toBeLessThan(headingBounds.y + headingBounds.height);
  } else {
    expect(supportingBounds.y).toBeGreaterThanOrEqual(
      headingBounds.y + headingBounds.height,
    );
  }
  await dialog.locator('.project-window__scroll').evaluate((element) => {
    element.scrollTop = element.scrollHeight / 2;
  });
  await expect(back).toBeVisible();
  const backAtMiddle = await back.boundingBox();
  expect(Math.abs(backAtMiddle.x - backAtStart.x)).toBeLessThan(1);
  expect(Math.abs(backAtMiddle.y - backAtStart.y)).toBeLessThan(1);
  if (process.env.CAPTURE_VISUAL)
    await page.screenshot({
      path: `test-results/project-window-middle-${testInfo.project.name}.png`,
    });
  await dialog.locator('.project-window__scroll').evaluate((element) => {
    element.scrollTop = element.scrollHeight;
  });
  await expect(back).toBeVisible();
  const backAtEnd = await back.boundingBox();
  expect(Math.abs(backAtEnd.y - backAtStart.y)).toBeLessThan(1);
  const returnAction = await dialog
    .getByRole('button', { name: 'Return to portfolio' })
    .boundingBox();
  if (testInfo.project.name === 'desktop-chromium') {
    expect(backAtEnd.y + backAtEnd.height).toBeLessThan(returnAction.y);
    expect(backAtEnd.y).toBeLessThan(80);
  } else {
    expect(returnAction.y + returnAction.height).toBeLessThan(backAtEnd.y);
  }
  if (process.env.CAPTURE_VISUAL)
    await page.screenshot({
      path: `test-results/project-window-end-${testInfo.project.name}.png`,
    });
  await dialog.getByRole('button', { name: 'Return to portfolio' }).click();
  await expect(dialog).toHaveCount(0);
});

test('long editorial statement balances its heading and supporting copy', async ({
  page,
}, testInfo) => {
  await mockDetailProject(page, {
    showDetails: false,
    showCaseStudy: true,
    caseStudy: {
      introduction: 'Context for the project.',
      blocks: [
        {
          _key: 'solution',
          _type: 'caseStatement',
          chapterLabel: 'THE SOLUTION',
          headline: 'ONE PLATFORM. CLEARER PATHWAYS.',
          supporting:
            'DAE2UNI connects institutional records and undergraduate computing programs in a catalogue built around diploma students. Public university and program pages provide official-source attribution alongside the information needed to begin exploring.',
          visible: true,
        },
      ],
    },
  });
  await page.setViewportSize(
    testInfo.project.name === 'mobile-chromium'
      ? { width: 390, height: 844 }
      : { width: 1366, height: 768 },
  );
  await page.goto('/projects/dae2uni-pathway');
  const statement = page.locator('[data-case-block="caseStatement"]');
  await statement.scrollIntoViewIfNeeded();
  const heading = await statement.locator('.case-block__heading').boundingBox();
  const copy = await statement.locator('.case-block__supporting').boundingBox();
  if (testInfo.project.name === 'mobile-chromium') {
    expect(copy.y).toBeGreaterThan(heading.y + heading.height);
    expect(copy.y - (heading.y + heading.height)).toBeLessThan(40);
  } else {
    expect(copy.x).toBeGreaterThan(heading.x + heading.width);
    const midpoint = heading.y + heading.height / 2;
    expect(Math.abs(copy.y - midpoint)).toBeLessThan(heading.height * 0.18);
  }
  if (process.env.CAPTURE_VISUAL)
    await page.screenshot({
      path: `test-results/statement-${testInfo.project.name}.png`,
    });
});

test('visible text-only chapters alternate editorial sides and stack on mobile', async ({
  page,
}, testInfo) => {
  await mockDetailProject(page, {
    showDetails: false,
    showCaseStudy: true,
    caseStudy: {
      blocks: [
        {
          _key: 'first',
          _type: 'caseStatement',
          headline: 'THE PROBLEM.',
          supporting: 'The first explanation.',
        },
        {
          _key: 'hidden',
          _type: 'caseStatement',
          headline: 'HIDDEN.',
          supporting: 'This should not affect the rhythm.',
          visible: false,
        },
        {
          _key: 'second',
          _type: 'caseTextMedia',
          heading: 'THE SOLUTION.',
          paragraphs: ['The second explanation.', 'A further reason.'],
        },
        {
          _key: 'third',
          _type: 'caseStatement',
          headline: 'THE OUTCOME.',
          supporting: 'The third explanation.',
        },
      ],
    },
  });
  await page.goto('/projects/dae2uni-pathway');
  const chapters = page.locator('.case-block--editorial');
  await expect(chapters).toHaveCount(3);
  for (const [index, side] of ['left', 'right', 'left'].entries()) {
    const chapter = chapters.nth(index);
    await expect(chapter).toHaveAttribute('data-heading-side', side);
    const heading = await chapter.locator('.case-block__heading').boundingBox();
    const copy = await chapter.locator('.case-block__editorial-copy').boundingBox();
    if (testInfo.project.name === 'desktop-chromium') {
      expect(side === 'left' ? heading.x < copy.x : heading.x > copy.x).toBe(true);
      expect(copy.y).toBeGreaterThan(heading.y);
    } else {
      expect(copy.y).toBeGreaterThan(heading.y + heading.height);
    }
  }
});

test('gallery inspection navigates and returns the displayed image to its tile', async ({
  page,
}, testInfo) => {
  await mockDetailProject(page, {
    showDetails: false,
    showCaseStudy: true,
    caseStudy: {
      blocks: [
        {
          _key: 'gallery',
          _type: 'caseGalleryChapter',
          heading: 'A CLOSER LOOK.',
          visible: true,
        },
        {
          _key: 'ending',
          _type: 'caseClosing',
          headline: 'THE NEXT STEP.',
          visible: true,
        },
      ],
    },
    gallery: {
      enabled: true,
      images: [
        {
          _key: 'first',
          url: '/projects/dae2uni-desktop.png',
          alt: 'DAE2UNI landing page',
          width: 1672,
          height: 940,
          caption: 'Landing page',
        },
        {
          _key: 'second',
          url: '/projects/portrait-desktop.png',
          alt: 'Interactive portrait',
          width: 1600,
          height: 900,
          caption: 'Portrait',
        },
      ],
    },
  });
  await page.goto('/projects/dae2uni-pathway', { waitUntil: 'domcontentloaded' });
  const project = page.getByRole('dialog', { name: 'DAE2UNI Pathway case study' });
  const first = project.getByRole('button', { name: 'View image: DAE2UNI landing page' });
  await first.scrollIntoViewIfNeeded();
  await first.click();
  const viewer = page.getByRole('dialog', { name: /Gallery image/ });
  await expect(viewer).toBeVisible();
  await viewer.getByRole('button', { name: 'Next image' }).click();
  await expect(viewer).toHaveAttribute('aria-label', 'Gallery image 2 of 2');
  await expect(viewer.getByText('Portrait', { exact: true })).toBeVisible();
  await expect(viewer.locator('.gallery-inspector__body')).toHaveCSS('opacity', '1');
  await expect(viewer.locator('.gallery-inspector__body img')).toHaveCSS('opacity', '1');
  if (process.env.CAPTURE_VISUAL)
    await page.screenshot({
      path: `test-results/gallery-inspector-${testInfo.project.name}.png`,
    });
  await page.keyboard.press('Escape');
  await expect(viewer).toHaveCount(0);
  await expect(project).toBeVisible();
  await expect(
    project.getByRole('button', { name: 'View image: Interactive portrait' }),
  ).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(project).toHaveCount(0);
});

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

test('minimal Details omit empty optional regions', async ({ page }) => {
  await mockDetailProject(page, {
    status: null,
    projectRole: null,
    showLive: false,
    showGithub: false,
    gallery: { enabled: false, images: [] },
  });
  await page.goto('/projects/dae2uni-pathway');
  const dialog = page.getByRole('dialog', { name: 'DAE2UNI Pathway details' });
  await expect(dialog).toBeVisible();
  await expect(dialog.locator('.project-window__actions, .bento-gallery')).toHaveCount(0);
  await expect(dialog.locator('.project-window__body')).toBeVisible();
});

test('dark project Details retain readable controls and original image colors', async ({
  page,
}, testInfo) => {
  await page.addInitScript(() => localStorage.setItem('portfolio-theme', 'dark'));
  await mockDetailProject(page);
  await page.goto('/projects/dae2uni-pathway');
  const dialog = page.getByRole('dialog', { name: 'DAE2UNI Pathway details' });
  await expect(dialog).toBeVisible();
  await expect(dialog.locator('.project-window__scroll')).toHaveCSS(
    'background-color',
    'rgb(16, 16, 16)',
  );
  await expect(dialog.locator('.project-window__cover img')).toBeVisible();
  await expect(dialog.getByRole('button', { name: 'Go back' })).toBeVisible();
  if (process.env.CAPTURE_VISUAL)
    await page.screenshot({
      path: `test-results/theme-dark-details-${testInfo.project.name}.png`,
    });
});

test('Creative Details balance long copy and supporting media', async ({
  page,
}, testInfo) => {
  await mockCreativeDetails(page);
  await page.setViewportSize(
    testInfo.project.name === 'mobile-chromium'
      ? { width: 390, height: 844 }
      : { width: 1366, height: 768 },
  );
  await page.goto('/projects/creative-details-fixture');
  const dialog = page.getByRole('dialog', { name: 'Editorial exploration details' });
  await expect(dialog).toBeVisible();
  await expect(dialog.locator('.project-window__actions')).toHaveCount(0);
  await expect(dialog.locator('.bento-gallery__tile')).toHaveCount(1);
  await expect(
    dialog.getByText('Supporting visual study', { exact: true }),
  ).toBeVisible();
  const cover = await dialog.locator('.project-window__cover').boundingBox();
  const overview = await dialog.locator('.project-window__overview').boundingBox();
  if (testInfo.project.name === 'mobile-chromium')
    expect(overview.y).toBeGreaterThan(cover.y + cover.height);
  else expect(overview.x).toBeGreaterThan(cover.x + cover.width);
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
  await expect(page.locator('[data-project-card="0"] img')).toHaveAttribute(
    'data-image-state',
    'ready',
  );
  const before = await page.evaluate(() => window.scrollY);
  await trigger.click();
  await expect(page).toHaveURL('/projects/dae2uni-pathway');
  const dialog = page.getByRole('dialog', { name: 'DAE2UNI Pathway details' });
  await expect(dialog).toBeVisible();
  const opening = dialog.locator('[data-shared-project-stage="opening"]');
  await expect(opening).toBeAttached();
  await expect(opening.locator('[data-shared-project-card]')).toBeAttached();
  await expect(opening.locator('[data-shared-project-title]')).toBeAttached();
  if (process.env.CAPTURE_VISUAL) {
    await page.screenshot({ path: 'test-results/project-shared-open-start.png' });
    await page.waitForTimeout(250);
    await page.screenshot({ path: 'test-results/project-shared-open-middle.png' });
  }
  await expect(dialog.locator('.project-window__cover img')).toBeVisible();
  await page.keyboard.press('Escape');
  if (process.env.CAPTURE_VISUAL) {
    await page.screenshot({ path: 'test-results/project-shared-close-start.png' });
    await page.waitForTimeout(250);
    await page.screenshot({ path: 'test-results/project-shared-close-middle.png' });
  }
  await expect(dialog).toHaveCount(0);
  await expect(page).toHaveURL('/');
  await expect(trigger).toBeFocused();
  expect(Math.abs((await page.evaluate(() => window.scrollY)) - before)).toBeLessThan(3);
});

test('Creative artwork uses the same reversible shared transition', async ({ page }) => {
  await mockCreativeDetails(page);
  await page.goto('/', { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(
    () => document.querySelector('.kinetic-hero')?.dataset.scrollIdentity === 'ready',
  );
  const target = await page.locator('.kinetic-hero').evaluate((root) => {
    const projects = root.querySelector('.projects');
    return (
      Number(root.dataset.scrollStart) +
      Number(root.dataset.scrollDistance) +
      Number(root.dataset.educationScrollDistance) +
      Number(root.dataset.skillsScrollDistance) +
      (Number(root.dataset.projectsScrollDistance) * 5.2) /
        Number(projects.dataset.timelineUnits)
    );
  });
  await page.evaluate((y) => window.scrollTo(0, y), target);
  const trigger = page.locator('[data-art-detail="0"] button', {
    hasText: 'Details',
  });
  await expect(trigger).toBeVisible();
  await expect(page.locator('[data-artwork="0"] img')).toHaveAttribute(
    'data-image-state',
    'ready',
  );
  await trigger.click();
  const dialog = page.getByRole('dialog', { name: 'Editorial exploration details' });
  await expect(dialog.locator('[data-shared-project-stage="opening"]')).toBeAttached();
  await page.keyboard.press('Escape');
  await expect(dialog).toHaveCount(0);
  await expect(trigger).toBeFocused();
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
