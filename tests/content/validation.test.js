import assert from 'node:assert/strict';
import test from 'node:test';
import {
  APPROVED_ABOUT_NARRATIVE,
  APPROVED_EDUCATION_RECORDS,
  APPROVED_HERO_STATEMENTS,
  APPROVED_IDENTITY_TAGLINES,
  APPROVED_SKILLS,
  APPROVED_SKILLS_DESCRIPTION,
  APPROVED_SKILLS_HEADING,
} from '@portfolio/content-model';
import { FALLBACK_CONTENT, validatePortfolioContent } from '../../src/cms/validation.js';
import { PROJECTS_FALLBACK } from '../../src/projects/content.js';

test('invalid profile content falls back without discarding valid independent sections', () => {
  const result = validatePortfolioContent({
    profile: {
      fullName: 'Abdul Saboor',
      taglines: [{ text: 'ONLY ONE' }],
    },
    education: [
      {
        _id: 'education-1',
        institution: 'Verified institution',
        qualification: 'Verified qualification',
        startYear: 2020,
        endYear: 2024,
        educationStage: null,
        status: 'Completed',
        academicYearLabel: null,
        description: 'A verified education description.',
        order: 0,
      },
    ],
  });

  assert.equal(result.content.profile, FALLBACK_CONTENT.profile);
  assert.equal(result.content.education.length, 1);
  assert.equal(result.issues[0].path, 'profile');
});

test('missing CMS content returns approved identity and supplied project fallbacks', () => {
  const result = validatePortfolioContent(null);

  assert.equal(result.content.profile.fullName, 'ABDUL SABOOR');
  assert.equal(result.content.profile.cv, null);
  assert.equal(
    result.content.profile.heroIntroduction,
    'Building digital experiences through code, creativity, and thoughtful design.',
  );
  assert.deepEqual(
    result.content.profile.taglines.map(({ text }) => text),
    APPROVED_IDENTITY_TAGLINES,
  );
  assert.deepEqual(result.content.projects, PROJECTS_FALLBACK);
  assert.equal(result.content.about.narrative, APPROVED_ABOUT_NARRATIVE);
  assert.deepEqual(result.content.education, APPROVED_EDUCATION_RECORDS);
  assert.deepEqual(result.content.skills, APPROVED_SKILLS);
  assert.deepEqual(result.content.skillsPresentation, {
    heading: APPROVED_SKILLS_HEADING,
    description: APPROVED_SKILLS_DESCRIPTION,
  });
  assert.equal(result.content.contact.headline, 'GOOD IDEAS\nNEED PEOPLE.');
  assert.equal(result.content.contact.email, 'abdulsaboor9825211@gmail.com');
});

test('Contact copy and ordered enabled links validate without unsafe destinations', () => {
  const result = validatePortfolioContent({
    contact: {
      headline: 'HELLO\nTHERE.',
      supportingCopy: 'Reach out.',
      email: 'hello@example.com',
      availability: null,
      socialLinks: [
        { label: 'Later', url: 'https://example.com/later', order: 2, visible: true },
        { label: 'Hidden', url: 'https://example.com/hidden', order: 0, visible: false },
        { label: 'First', url: 'https://example.com/first', order: 1, visible: true },
      ],
    },
  });
  assert.equal(result.content.contact.headline, 'HELLO\nTHERE.');
  assert.deepEqual(
    result.content.contact.socialLinks.map(({ label }) => label),
    ['First', 'Later'],
  );
  const unsafe = validatePortfolioContent({
    contact: {
      email: 'hello@example.com',
      availability: null,
      socialLinks: [{ label: 'Unsafe', url: 'javascript:alert(1)', order: 0 }],
    },
  });
  assert.equal(unsafe.content.contact, FALLBACK_CONTENT.contact);
  assert.equal(unsafe.issues.at(-1).path, 'contact');
  const legacy = validatePortfolioContent({
    contact: {
      email: 'legacy@example.com',
      availability: null,
      headline: null,
      supportingCopy: null,
      socialLinks: [
        { label: 'Legacy', url: 'https://example.com', order: 0, visible: null },
      ],
    },
  });
  assert.equal(legacy.content.contact.email, 'legacy@example.com');
  assert.equal(legacy.content.contact.headline, 'GOOD IDEAS\nNEED PEOPLE.');
  assert.equal(legacy.content.contact.socialLinks.length, 1);
});

test('Skills presentation copy validates independently and falls back safely', () => {
  const valid = validatePortfolioContent({
    skillsPresentation: {
      heading: 'Tools in motion.',
      description: 'A concise, editor-controlled introduction.',
    },
  });
  assert.deepEqual(valid.content.skillsPresentation, {
    heading: 'Tools in motion.',
    description: 'A concise, editor-controlled introduction.',
  });

  const invalid = validatePortfolioContent({
    skillsPresentation: { heading: '', description: 'x'.repeat(181) },
  });
  assert.equal(invalid.issues.at(-1).path, 'skillsPresentation');
  assert.equal(invalid.content.skillsPresentation, FALLBACK_CONTENT.skillsPresentation);
});

test('Skills records are visible-only and sorted by editor order', () => {
  const createSkill = (id, order, visible = true) => ({
    _id: id,
    aliases: [],
    alternateLogoUrl: null,
    category: 'Frontend',
    logoAlt: `${id} logo`,
    logoUrl: `/skills/svg/${id}.svg`,
    name: id,
    order,
    slug: id,
    status: 'Working With',
    visible,
  });
  const result = validatePortfolioContent({
    skills: [
      createSkill('third', 3),
      createSkill('hidden', 0, false),
      createSkill('first', 1),
    ],
  });
  assert.deepEqual(
    result.content.skills.map(({ _id }) => _id),
    ['first', 'third'],
  );
  assert.equal(result.issues.length, 0);
});

test('project technology references resolve hidden library records and preserve legacy labels', () => {
  const reference = {
    _id: 'skill-zod',
    name: 'Zod',
    logoUrl: '/skills/png/zod.png',
    logoAlt: 'Zod logo',
    category: 'Tools',
  };
  const project = {
    ...PROJECTS_FALLBACK[0],
    technologies: ['React'],
    technologyRefs: [reference],
  };
  const resolved = validatePortfolioContent({ projects: [project] });
  assert.deepEqual(resolved.content.projects[0].technologies, ['Zod']);
  assert.deepEqual(resolved.content.projects[0].legacyTechnologies, ['React']);
  assert.equal(resolved.content.projects[0].technologyRefs[0].logoUrl, reference.logoUrl);
  assert.equal(resolved.issues.length, 0);

  const unavailable = validatePortfolioContent({
    projects: [{ ...project, technologyRefs: [null] }],
  });
  assert.deepEqual(unavailable.content.projects[0].technologies, ['React']);
  assert.equal(unavailable.issues.length, 0);

  const duplicate = validatePortfolioContent({
    projects: [{ ...project, technologyRefs: [reference, reference] }],
  });
  assert.equal(duplicate.content.projects.length, 0);
  assert.equal(duplicate.issues[0].path, 'projects.0');
});

test('ordered case study blocks validate and hidden chapters leave no numbering gap', () => {
  const project = {
    ...PROJECTS_FALLBACK[0],
    showCaseStudy: true,
    caseStudy: {
      introduction: 'Verified additional context.',
      blocks: [
        {
          _key: 'one',
          _type: 'caseStatement',
          headline: 'THE PROBLEM.',
          supporting: 'A clear explanation.',
          visible: true,
        },
        { _key: 'two', _type: 'caseStatement', headline: 'HIDDEN.', visible: false },
        {
          _key: 'three',
          _type: 'caseClosing',
          headline: 'THE NEXT STEP.',
          visible: true,
        },
        {
          _key: 'invalid',
          _type: 'caseFeature',
          title: 'Incomplete feature',
          visible: true,
        },
      ],
    },
  };
  const result = validatePortfolioContent({ projects: [project] });
  assert.equal(result.issues.length, 0);
  assert.deepEqual(
    result.content.projects[0].caseStudy.blocks.map((block) => block._key),
    ['one', 'three'],
  );
});

test('supporting galleries keep valid visible images and reject more than ten', () => {
  const image = (index) => ({
    _key: `image-${index}`,
    url: `/projects/image-${index}.png`,
    alt: `Screen ${index}`,
    width: 400 + index,
    height: 600,
    visible: index !== 1,
  });
  const project = {
    ...PROJECTS_FALLBACK[0],
    gallery: {
      enabled: true,
      heading: 'A closer look.',
      images: [image(0), image(1), image(2)],
    },
  };
  const valid = validatePortfolioContent({ projects: [project] });
  assert.deepEqual(
    valid.content.projects[0].gallery.images.map((item) => item._key),
    ['image-0', 'image-2'],
  );
  const excessive = validatePortfolioContent({
    projects: [
      {
        ...project,
        gallery: {
          ...project.gallery,
          images: Array.from({ length: 11 }, (_, index) => image(index)),
        },
      },
    ],
  });
  assert.equal(excessive.content.projects[0].gallery.images.length, 0);
});

test('published CV metadata is validated without requiring a privileged token', () => {
  const result = validatePortfolioContent({
    profile: {
      fullName: 'Abdul Saboor',
      heroIntroduction: null,
      taglines: APPROVED_IDENTITY_TAGLINES.map((text) => ({ text })),
      cv: {
        url: 'https://cdn.sanity.io/files/project/dataset/abdul-saboor-cv.pdf',
        title: 'Abdul Saboor | Curriculum Vitae',
        filename: 'abdul-saboor-cv.pdf',
        previewImageUrl: 'https://cdn.sanity.io/images/project/dataset/cv.png',
        downloadAvailable: false,
        lastUpdated: '2026-11-25',
      },
    },
  });

  assert.equal(result.issues.length, 0);
  assert.equal(result.content.profile.cv.filename, 'abdul-saboor-cv.pdf');
  assert.equal(result.content.profile.cv.downloadAvailable, false);
  assert.equal(result.content.profile.cv.lastUpdated, '2026-11-25');
  assert.deepEqual(result.content.profile.heroStatements, APPROVED_HERO_STATEMENTS);
});

test('Education records validate, sort by editor order, and reject invalid years', () => {
  const record = (id, order, startYear) => ({
    _id: id,
    institution: `Institution ${id}`,
    qualification: `Qualification ${id}`,
    startYear,
    endYear: startYear + 1,
    educationStage: null,
    status: 'Completed',
    academicYearLabel: null,
    description: `Description for ${id}.`,
    order,
  });
  const ordered = validatePortfolioContent({
    education: [
      record('third', 2, 2018),
      record('first', 0, 2024),
      record('second', 1, 2022),
    ],
  });

  assert.deepEqual(
    ordered.content.education.map(({ _id }) => _id),
    ['first', 'second', 'third'],
  );

  const invalid = validatePortfolioContent({
    education: [{ ...record('invalid', 0, 2025), endYear: 2024 }],
  });
  assert.equal(invalid.issues.at(-1).path, 'education');
  assert.deepEqual(invalid.content.education, APPROVED_EDUCATION_RECORDS);
});

test('unsafe action destinations and overlong About copy fall back independently', () => {
  const result = validatePortfolioContent({
    profile: {
      fullName: 'Abdul Saboor',
      heroIntroduction: 'A valid introduction.',
      taglines: APPROVED_IDENTITY_TAGLINES.map((text) => ({ text })),
      projectsAction: {
        label: 'Explore Projects',
        destinationType: 'external',
        destinationValue: 'javascript:alert(1)',
      },
    },
    about: { narrative: 'x'.repeat(651) },
  });

  assert.deepEqual(result.content.profile, FALLBACK_CONTENT.profile);
  assert.deepEqual(result.content.about, FALLBACK_CONTENT.about);
  assert.deepEqual(
    result.issues.map(({ path }) => path),
    ['profile', 'about'],
  );
});
