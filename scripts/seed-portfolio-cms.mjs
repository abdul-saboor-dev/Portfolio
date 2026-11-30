import { createClient } from '@sanity/client';
import { mkdtemp, readFile, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { basename, join, resolve } from 'node:path';
import {
  APPROVED_ABOUT_NARRATIVE,
  ABOUT_PARAGRAPHS,
  APPROVED_EDUCATION_RECORDS,
  APPROVED_HERO_INTRODUCTION,
  APPROVED_HERO_STATEMENTS,
  APPROVED_IDENTITY_TAGLINES,
  APPROVED_SKILLS_DESCRIPTION,
  APPROVED_SKILLS_HEADING,
} from '@portfolio/content-model';
import {
  CREATIVE_DEMOS,
  PROJECTS_COPY,
  PROJECTS_FALLBACK,
} from '../src/projects/content.js';
import { FALLBACK_CONTENT, validatePortfolioContent } from '../src/cms/validation.js';
import { checkImageMetadata } from '../studio/schemaTypes/assetValidation.js';

const apply = process.argv.includes('--apply');
const projectId = process.env.SANITY_PROJECT_ID || process.env.SANITY_STUDIO_PROJECT_ID;
const dataset =
  process.env.SANITY_DATASET || process.env.SANITY_STUDIO_DATASET || 'production';
const token = process.env.SANITY_AUTH_TOKEN;

const singletons = [
  {
    _id: 'profile',
    _type: 'profile',
    fullName: 'Abdul Saboor',
    heroStatements: [...APPROVED_HERO_STATEMENTS],
    heroIntroduction: APPROVED_HERO_INTRODUCTION,
    projectsAction: {
      label: 'Explore Projects',
      destinationType: 'internal',
      destinationValue: 'projects',
    },
    cvActionLabel: 'View CV',
    cvTitle: 'Abdul Saboor | Curriculum Vitae',
    cvDownloadFilename: 'Abdul-Saboor-CV.pdf',
    cvVisible: true,
    cvDownloadAvailable: true,
    taglines: APPROVED_IDENTITY_TAGLINES.map((text, index) => ({
      _type: 'tagline',
      _key: `tagline-${index}`,
      text,
    })),
  },
  {
    _id: 'about',
    _type: 'about',
    heading: 'About',
    narrative: APPROVED_ABOUT_NARRATIVE,
    paragraphs: ABOUT_PARAGRAPHS.map((text, index) => ({
      _type: 'object',
      _key: `about-${index + 1}`,
      text,
    })),
  },
  {
    _id: 'skillsPresentation',
    _type: 'skillsPresentation',
    heading: APPROVED_SKILLS_HEADING,
    description: APPROVED_SKILLS_DESCRIPTION,
  },
  { _id: 'projectsSettings', _type: 'projectsSettings', ...PROJECTS_COPY },
  {
    _id: 'contact',
    _type: 'contact',
    headline: FALLBACK_CONTENT.contact.headline,
    supportingCopy: FALLBACK_CONTENT.contact.supportingCopy,
    email: FALLBACK_CONTENT.contact.email,
    socialLinks: FALLBACK_CONTENT.contact.socialLinks.map((link, index) => ({
      ...link,
      _key: `social-${index}`,
      _type: 'socialLink',
    })),
  },
  {
    _id: 'siteSettings',
    _type: 'siteSettings',
    siteTitle: 'Abdul Saboor | Portfolio',
    copyrightYear: new Date().getFullYear(),
    navigationLabels: Object.fromEntries(
      ['home', 'about', 'education', 'skills', 'projects', 'contact'].map((key) => [
        key,
        key[0].toUpperCase() + key.slice(1),
      ]),
    ),
    sectionIndicators: Object.fromEntries(
      ['education', 'skills', 'projects', 'contact'].map((key) => [
        key,
        key[0].toUpperCase() + key.slice(1),
      ]),
    ),
    uiLabels: {
      continue: 'Continue',
      viewArtwork: 'View artwork',
      copyEmail: 'Copy email',
      backToTop: 'Back to top',
      live: 'Live',
      github: 'GitHub',
    },
    seo: {
      _type: 'seo',
      metaTitle: 'Abdul Saboor | Portfolio',
      metaDescription: APPROVED_HERO_INTRODUCTION,
    },
  },
];

const education = APPROVED_EDUCATION_RECORDS.map((record) => ({
  ...record,
  _type: 'education',
  visible: true,
}));
const preflight = validatePortfolioContent({
  ...FALLBACK_CONTENT,
  profile: { ...FALLBACK_CONTENT.profile, ...singletons[0] },
  about: { heading: 'About', paragraphs: ABOUT_PARAGRAPHS },
  education,
  projects: PROJECTS_FALLBACK,
  creativeWork: null,
  siteSettings: singletons.find((doc) => doc._type === 'siteSettings'),
});
if (preflight.issues.length)
  throw new Error(`Seed content failed validation: ${JSON.stringify(preflight.issues)}`);
const projectImages = PROJECTS_FALLBACK.map((project) =>
  resolve('public', project.desktopPreviewUrl.slice(1)),
);
for (const path of projectImages) {
  const image = await readFile(path);
  if (image.subarray(0, 8).toString('hex') !== '89504e470d0a1a0a')
    throw new Error(`${path} is not a PNG.`);
  const result = checkImageMetadata(
    {
      mimeType: 'image/png',
      size: image.length,
      width: image.readUInt32BE(16),
      height: image.readUInt32BE(20),
    },
    'project',
  );
  if (result !== true) throw new Error(`${path}: ${result}`);
}

if (!apply) {
  console.log(
    `Dry run: ${singletons.length} singletons, ${education.length} education entries, ${PROJECTS_FALLBACK.length} development projects.`,
  );
  console.log(
    `${CREATIVE_DEMOS.length} demo poster fallbacks have no approved artwork files and will not be uploaded. Use the Studio to supply real artwork.`,
  );
  console.log(
    'Skills use the existing skills:import workflow. No remote documents or assets were changed.',
  );
  console.log(
    'Run with --apply and SANITY_STUDIO_PROJECT_ID + SANITY_AUTH_TOKEN to create missing content.',
  );
  process.exit(0);
}

if (!projectId || !token)
  throw new Error(
    'SANITY_STUDIO_PROJECT_ID and SANITY_AUTH_TOKEN are required for --apply.',
  );
const client = createClient({
  projectId,
  dataset,
  apiVersion: '2026-11-16',
  token,
  useCdn: false,
  perspective: 'raw',
});
const existing = await client.fetch(
  '*[_type in ["profile","about","skillsPresentation","projectsSettings","contact","siteSettings","education","project"]]{...}',
);
const backup = await mkdtemp(join(tmpdir(), 'portfolio-cms-backup-'));
await writeFile(join(backup, 'before.json'), JSON.stringify(existing, null, 2));
const ids = new Set(existing.map((doc) => doc._id.replace(/^drafts\./, '')));
const existingSlugs = new Set(
  existing.filter((doc) => doc._type === 'project').map((doc) => doc.slug?.current),
);
let created = 0;
for (const doc of [...singletons, ...education]) {
  if (ids.has(doc._id)) continue;
  await client.createIfNotExists(doc);
  created += 1;
}
for (const project of PROJECTS_FALLBACK) {
  if (ids.has(project._id) || existingSlugs.has(project.slug)) continue;
  const path = resolve('public', project.desktopPreviewUrl.slice(1));
  const asset = await client.assets.upload('image', await readFile(path), {
    filename: basename(path),
  });
  const image = {
    _type: 'image',
    asset: { _type: 'reference', _ref: asset._id },
    alt: project.imageAlt,
  };
  await client.createIfNotExists({
    ...project,
    _type: 'project',
    slug: { _type: 'slug', current: project.slug },
    desktopPreview: image,
    coverImage: image,
  });
  created += 1;
}
for (const entry of existing.filter((doc) =>
  ['profile', 'about', 'projectsSettings', 'siteSettings'].includes(doc._type),
)) {
  const base = singletons.find((doc) => doc._type === entry._type);
  const missing = Object.fromEntries(
    Object.entries(base).filter(
      ([key]) => !key.startsWith('_') && entry[key] === undefined,
    ),
  );
  if (entry._type === 'about' && entry.narrative && !entry.paragraphs) {
    const words = entry.narrative.trim().split(/\s+/);
    if (words.join(' ') !== entry.narrative.trim())
      throw new Error(
        'About narrative has nonstandard spacing; split it manually before migration.',
      );
    const groups = [[], [], []];
    let index = 0;
    for (const word of words) {
      if (index < 2 && groups[index].join(' ').length >= entry.narrative.length / 3)
        index += 1;
      groups[index].push(word);
    }
    const paragraphs = groups.map((group, groupIndex) => ({
      _type: 'object',
      _key: `about-${groupIndex + 1}`,
      text: group.join(' '),
    }));
    if (paragraphs.some((item) => !item.text || item.text.length > 350))
      throw new Error(
        'About narrative cannot fit three segments within the current editor limit.',
      );
    missing.paragraphs = paragraphs;
  }
  if (Object.keys(missing).length)
    await client.patch(entry._id).setIfMissing(missing).commit();
}
console.log(
  `Created ${created} missing documents; preserved ${existing.length} existing documents. Backup: ${backup}`,
);
