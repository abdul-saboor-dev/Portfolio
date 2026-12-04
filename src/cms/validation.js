import {
  ABOUT_NARRATIVE_MAX_LENGTH,
  APPROVED_ABOUT_NARRATIVE,
  APPROVED_EDUCATION_RECORDS,
  APPROVED_HERO_INTRODUCTION,
  APPROVED_HERO_STATEMENTS,
  APPROVED_IDENTITY_TAGLINES,
  APPROVED_SKILLS,
  APPROVED_SKILLS_DESCRIPTION,
  APPROVED_SKILLS_HEADING,
  ABOUT_PARAGRAPHS,
  CONTENT_LIMITS,
  CV_ACTION_LABEL_MAX_LENGTH,
  EDUCATION_ACADEMIC_YEAR_MAX_LENGTH,
  EDUCATION_DESCRIPTION_MAX_LENGTH,
  EDUCATION_INSTITUTION_MAX_LENGTH,
  EDUCATION_QUALIFICATION_MAX_LENGTH,
  EDUCATION_STAGE_MAX_LENGTH,
  EDUCATION_STATUSES,
  EDUCATION_YEAR_MAX,
  EDUCATION_YEAR_MIN,
  HERO_INTRODUCTION_MAX_LENGTH,
  HERO_STATEMENT_COUNT,
  HERO_STATEMENT_MAX_LENGTH,
  IDENTITY_TAGLINE_COUNT,
  IDENTITY_TAGLINE_MAX_LENGTH,
  IDENTITY_TAGLINE_MIN_LENGTH,
  isCleanEditorialText,
  PROJECTS_ACTION_LABEL_MAX_LENGTH,
  SKILL_STATUSES,
  SKILLS_DESCRIPTION_MAX_LENGTH,
  SKILLS_HEADING_MAX_LENGTH,
} from '@portfolio/content-model';
import { z } from 'zod';
import { CREATIVE_DEMOS, PROJECTS_COPY, PROJECTS_FALLBACK } from '../projects/content.js';

const nullableText = (maximum) => z.string().trim().max(maximum).nullable().optional();
const editorialText = (maximum, multiline = false) =>
  z
    .string()
    .trim()
    .min(1)
    .max(maximum)
    .refine((value) => isCleanEditorialText(value, { multiline }), {
      message: 'Text contains unsupported markup or control characters.',
    });
const portableTextSchema = z
  .array(z.unknown())
  .nullish()
  .transform((value) => value ?? []);
const imageSchema = z.record(z.string(), z.unknown()).nullable().optional();
const safeAssetUrlSchema = z
  .string()
  .trim()
  .min(1)
  .refine(
    (value) =>
      (value.startsWith('/') && !value.startsWith('//')) ||
      /^https:\/\/[^/]+\//i.test(value),
    { message: 'Asset URLs must use a local path or HTTPS.' },
  );
const cvSchema = z
  .object({
    url: z.url().refine((value) => /^https?:\/\//i.test(value), {
      message: 'CV URL must use HTTP or HTTPS.',
    }),
    title: z.string().trim().min(1).max(CONTENT_LIMITS.cvTitle),
    filename: z
      .string()
      .trim()
      .max(80)
      .regex(/^[a-zA-Z0-9._-]+\.pdf$/i)
      .nullable()
      .optional(),
    previewImageUrl: safeAssetUrlSchema.nullable().optional(),
    downloadAvailable: z.boolean().default(true),
    lastUpdated: z.iso.date().nullable().optional(),
  })
  .nullable()
  .optional();

const taglineSchema = z.object({
  text: z
    .string()
    .trim()
    .min(IDENTITY_TAGLINE_MIN_LENGTH)
    .max(IDENTITY_TAGLINE_MAX_LENGTH)
    .regex(/^[^\r\n]+$/),
});

const heroStatementSchema = z.string().trim().min(1).max(HERO_STATEMENT_MAX_LENGTH);
const safeExternalUrlSchema = z.url().refine((value) => /^https?:\/\//i.test(value), {
  message: 'External destinations must use HTTP or HTTPS.',
});
const internalDestinationSchema = z
  .string()
  .trim()
  .regex(/^[a-z][a-z0-9-]*$/, 'Internal destinations must be valid section IDs.');
const projectsActionSchema = z.discriminatedUnion('destinationType', [
  z.object({
    label: z.string().trim().min(1).max(PROJECTS_ACTION_LABEL_MAX_LENGTH),
    destinationType: z.literal('internal'),
    destinationValue: internalDestinationSchema,
  }),
  z.object({
    label: z.string().trim().min(1).max(PROJECTS_ACTION_LABEL_MAX_LENGTH),
    destinationType: z.literal('external'),
    destinationValue: safeExternalUrlSchema,
  }),
]);

const DEFAULT_PROJECTS_ACTION = Object.freeze({
  label: 'Explore Projects',
  destinationType: 'internal',
  destinationValue: 'projects',
});

const profileSchema = z.object({
  fullName: z.string().trim().min(1).max(CONTENT_LIMITS.fullName),
  heroHeadline: nullableText(100),
  heroStatements: z
    .array(heroStatementSchema)
    .length(HERO_STATEMENT_COUNT)
    .nullish()
    .transform((value) => value ?? [...APPROVED_HERO_STATEMENTS]),
  heroIntroduction: z
    .string()
    .trim()
    .min(1)
    .max(HERO_INTRODUCTION_MAX_LENGTH)
    .nullish()
    .transform((value) => value ?? APPROVED_HERO_INTRODUCTION),
  projectsAction: projectsActionSchema
    .nullish()
    .transform((value) => value ?? { ...DEFAULT_PROJECTS_ACTION }),
  cvActionLabel: z
    .string()
    .trim()
    .min(1)
    .max(CV_ACTION_LABEL_MAX_LENGTH)
    .nullish()
    .transform((value) => value ?? 'View CV'),
  cvVisible: z
    .boolean()
    .nullish()
    .transform((value) => value ?? true),
  taglines: z
    .array(taglineSchema)
    .length(IDENTITY_TAGLINE_COUNT)
    .refine(
      (items) =>
        new Set(items.map((item) => item.text.toUpperCase())).size === items.length,
      'Taglines must be unique.',
    ),
  portrait: imageSchema,
  cv: cvSchema,
});

const aboutSchema = z
  .object({
    heading: z
      .string()
      .trim()
      .min(1)
      .max(CONTENT_LIMITS.aboutHeading)
      .nullish()
      .transform((value) => value ?? 'About'),
    paragraphs: z.array(editorialText(CONTENT_LIMITS.aboutParagraph)).length(3).nullish(),
    narrative: z.string().trim().min(1).max(ABOUT_NARRATIVE_MAX_LENGTH).nullish(),
  })
  .refine((value) => value.paragraphs || value.narrative, 'About copy is required.')
  .transform((value) => ({
    heading: value.heading,
    paragraphs: value.paragraphs ?? [],
    narrative: value.paragraphs?.join(' ') ?? value.narrative,
  }));

const educationSchema = z
  .object({
    _id: z.string(),
    institution: z.string().trim().min(1).max(EDUCATION_INSTITUTION_MAX_LENGTH),
    qualification: z.string().trim().min(1).max(EDUCATION_QUALIFICATION_MAX_LENGTH),
    startYear: z.number().int().min(EDUCATION_YEAR_MIN).max(EDUCATION_YEAR_MAX),
    endYear: z.number().int().min(EDUCATION_YEAR_MIN).max(EDUCATION_YEAR_MAX),
    educationStage: nullableText(EDUCATION_STAGE_MAX_LENGTH),
    status: z.enum(EDUCATION_STATUSES),
    academicYearLabel: nullableText(EDUCATION_ACADEMIC_YEAR_MAX_LENGTH),
    description: z.string().trim().min(1).max(EDUCATION_DESCRIPTION_MAX_LENGTH),
    institutionLogoUrl: safeAssetUrlSchema.nullable().optional(),
    order: z.number().int().min(0).default(0),
  })
  .refine(({ startYear, endYear }) => endYear >= startYear, {
    message: 'End year must not be before the start year.',
    path: ['endYear'],
  });

const skillSchema = z.object({
  _id: z.string(),
  name: z.string().trim().min(1).max(CONTENT_LIMITS.skillName),
  slug: z.string().trim().min(1).max(80),
  aliases: z.array(z.string().trim().min(1).max(60)).default([]),
  category: z.string().trim().min(1).max(CONTENT_LIMITS.skillCategory),
  logoUrl: safeAssetUrlSchema,
  alternateLogoUrl: safeAssetUrlSchema.nullable().optional(),
  logoAlt: nullableText(120),
  status: z.enum(SKILL_STATUSES),
  visible: z.boolean().default(true),
  order: z.number().int().min(0).default(0),
});

const skillsPresentationSchema = z.object({
  heading: z.string().trim().min(1).max(SKILLS_HEADING_MAX_LENGTH),
  description: z.string().trim().min(1).max(SKILLS_DESCRIPTION_MAX_LENGTH),
});

const skillCategorySchema = z.object({
  _id: z.string(),
  title: z.string().trim().min(1).max(60),
  description: nullableText(200),
  order: z.number().int().min(0).default(0),
  // The category query intentionally projects summaries, not full skill records.
  skills: z
    .array(
      z.object({
        _id: z.string(),
        name: z.string().trim().min(1).max(CONTENT_LIMITS.skillName),
        description: nullableText(200),
        order: z.number().int().min(0).default(0),
      }),
    )
    .default([]),
});

const technologyReferenceSchema = z.object({
  _id: z.string().trim().min(1),
  name: editorialText(CONTENT_LIMITS.skillName),
  logoUrl: safeAssetUrlSchema.nullable().optional(),
  logoAlt: nullableText(120),
  category: nullableText(CONTENT_LIMITS.skillCategory),
});
const technologyReferencesSchema = z
  .array(technologyReferenceSchema.nullable())
  .max(CONTENT_LIMITS.projectTechnologies)
  .transform((items) => items.filter(Boolean))
  .refine((items) => new Set(items.map((item) => item._id)).size === items.length, {
    message: 'Technology references must be unique.',
  })
  .nullish()
  .transform((items) => items ?? []);

const optionalCaseText = (maximum) =>
  editorialText(maximum)
    .nullish()
    .transform((value) => value ?? null);
const caseText = editorialText(CONTENT_LIMITS.caseStudyCopy);
const caseHeadline = editorialText(CONTENT_LIMITS.caseStudyHeadline);
const caseList = z
  .array(editorialText(CONTENT_LIMITS.caseStudyListItem))
  .max(20)
  .nullish()
  .transform((items) => items ?? []);
const blockBase = {
  _key: z.string().optional(),
  visible: z
    .boolean()
    .nullish()
    .transform((value) => value ?? true),
  chapterLabel: optionalCaseText(CONTENT_LIMITS.caseStudyLabel),
};
const caseBlockSchema = z.discriminatedUnion('_type', [
  z.object({
    ...blockBase,
    _type: z.literal('caseStatement'),
    headline: caseHeadline,
    supporting: optionalCaseText(CONTENT_LIMITS.caseStudyCopy),
  }),
  z.object({
    ...blockBase,
    _type: z.literal('caseTextMedia'),
    heading: caseHeadline,
    paragraphs: z.array(caseText).min(1).max(4),
    imageUrl: safeAssetUrlSchema.nullable().optional(),
    imageAlt: nullableText(160),
    imageWidth: z.number().positive().nullable().optional(),
    imageHeight: z.number().positive().nullable().optional(),
    caption: optionalCaseText(160),
    alignment: z.enum(['left', 'right']).default('right'),
  }),
  z.object({
    ...blockBase,
    _type: z.literal('caseContribution'),
    heading: caseHeadline,
    introduction: optionalCaseText(CONTENT_LIMITS.caseStudyCopy),
    responsibilities: z
      .array(
        z.object({
          title: editorialText(CONTENT_LIMITS.caseStudyListItem),
          description: optionalCaseText(CONTENT_LIMITS.caseStudyCopy),
        }),
      )
      .max(20)
      .nullish()
      .transform((items) => items ?? []),
  }),
  z.object({
    ...blockBase,
    _type: z.literal('caseFeature'),
    title: caseHeadline,
    explanation: caseText,
    galleryImageKey: optionalCaseText(80),
    annotation: optionalCaseText(160),
  }),
  z.object({
    ...blockBase,
    _type: z.literal('caseEngineering'),
    requirement: caseHeadline,
    decision: caseText,
    reasoning: caseText,
    tradeoff: optionalCaseText(CONTENT_LIMITS.caseStudyCopy),
  }),
  z.object({
    ...blockBase,
    _type: z.literal('caseArchitecture'),
    heading: caseHeadline,
    explanation: optionalCaseText(CONTENT_LIMITS.caseStudyCopy),
    layers: z
      .array(z.object({ name: editorialText(80), description: caseText }))
      .min(2)
      .max(8),
    technologyRefs: technologyReferencesSchema,
  }),
  z.object({
    ...blockBase,
    _type: z.literal('caseTechnology'),
    heading: caseHeadline,
    technologyRefs: technologyReferencesSchema,
  }),
  z.object({
    ...blockBase,
    _type: z.literal('caseGalleryChapter'),
    heading: caseHeadline,
    introduction: optionalCaseText(CONTENT_LIMITS.caseStudyCopy),
  }),
  z.object({
    ...blockBase,
    _type: z.literal('caseOutcome'),
    heading: caseHeadline,
    currentOutcome: caseText,
    implemented: caseList,
    planned: caseList,
    evidence: optionalCaseText(CONTENT_LIMITS.caseStudyCopy),
  }),
  z.object({
    ...blockBase,
    _type: z.literal('caseClosing'),
    headline: caseHeadline,
    supporting: optionalCaseText(CONTENT_LIMITS.caseStudyCopy),
  }),
]);
const caseStudySchema = z
  .object({
    introduction: optionalCaseText(CONTENT_LIMITS.caseStudyCopy),
    blocks: z
      .array(z.unknown())
      .nullish()
      .transform((items) =>
        (items ?? []).flatMap((item) => {
          const parsed = caseBlockSchema.safeParse(item);
          return parsed.success && parsed.data.visible ? [parsed.data] : [];
        }),
      ),
    overview: z.array(z.unknown()).nullable().optional(),
    challenge: z.array(z.unknown()).nullable().optional(),
    approach: z.array(z.unknown()).nullable().optional(),
    outcome: z.array(z.unknown()).nullable().optional(),
  })
  .nullable()
  .optional();

const galleryImageSchema = z.object({
  _key: z.string().min(1),
  url: safeAssetUrlSchema,
  alt: editorialText(160),
  width: z.number().positive(),
  height: z.number().positive(),
  caption: optionalCaseText(160),
  featured: z
    .boolean()
    .nullish()
    .transform((value) => value ?? false),
  visible: z
    .boolean()
    .nullish()
    .transform((value) => value ?? true),
});
const caseGallerySchema = z
  .object({
    enabled: z
      .boolean()
      .nullish()
      .transform((value) => value ?? false),
    heading: optionalCaseText(CONTENT_LIMITS.caseStudyHeadline),
    introduction: optionalCaseText(CONTENT_LIMITS.caseStudyCopy),
    images: z
      .array(z.unknown())
      .max(CONTENT_LIMITS.caseStudyGalleryImages)
      .catch([])
      .transform((items) =>
        items.flatMap((item) => {
          const parsed = galleryImageSchema.safeParse(item);
          return parsed.success && parsed.data.visible ? [parsed.data] : [];
        }),
      ),
  })
  .nullable()
  .optional();

const projectSchema = z
  .object({
    _id: z.string(),
    title: z.string().trim().min(1).max(CONTENT_LIMITS.projectTitle),
    slug: z.string().trim().min(1).max(96),
    order: z.number().int().min(0).default(0),
    featured: z
      .boolean()
      .nullish()
      .transform((value) => value ?? false),
    coverImage: z.record(z.string(), z.unknown()).nullable().optional(),
    shortDescription: z.string().trim().min(1).max(CONTENT_LIMITS.projectDescription),
    description: portableTextSchema,
    technologies: z
      .array(editorialText(60))
      .max(CONTENT_LIMITS.projectTechnologies)
      .refine(
        (items) => new Set(items.map((item) => item.toLowerCase())).size === items.length,
        'Technologies must be unique.',
      )
      .nullish()
      .transform((items) => items ?? []),
    technologyRefs: technologyReferencesSchema,
    githubUrl: safeExternalUrlSchema.nullable().optional(),
    liveUrl: safeExternalUrlSchema.nullable().optional(),
    media: z
      .array(z.unknown())
      .nullish()
      .transform((value) => value ?? []),
    gallery: caseGallerySchema,
    caseStudy: caseStudySchema,
    seo: z.record(z.string(), z.unknown()).nullable().optional(),
    category: z.string().trim().min(1).max(90).default('Project'),
    extendedDescription: nullableText(2000),
    projectRole: nullableText(120),
    status: nullableText(80),
    desktopPreviewUrl: safeAssetUrlSchema,
    desktopPreviewWidth: z.number().positive().nullable().optional(),
    desktopPreviewHeight: z.number().positive().nullable().optional(),
    imageAlt: z.string().trim().min(1).max(160),
    showGithub: z
      .boolean()
      .nullish()
      .transform((value) => value ?? true),
    showLive: z
      .boolean()
      .nullish()
      .transform((value) => value ?? true),
    showDetails: z
      .boolean()
      .nullish()
      .transform((value) => value ?? false),
    showCaseStudy: z
      .boolean()
      .nullish()
      .transform((value) => value ?? false),
    visible: z
      .boolean()
      .nullish()
      .transform((value) => value ?? false),
  })
  .refine((project) => project.technologies.length || project.technologyRefs.length, {
    message: 'At least one valid technology is required.',
    path: ['technologyRefs'],
  })
  .transform((project) => ({
    ...project,
    legacyTechnologies: project.technologies,
    technologies: project.technologyRefs.length
      ? project.technologyRefs.map((technology) => technology.name)
      : project.technologies,
  }));

const creativeWorkSchema = z
  .object({
    _id: z.string(),
    title: z.string().trim().min(1).max(CONTENT_LIMITS.creativeTitle),
    slug: nullableText(100),
    category: z.string().trim().min(1).max(80),
    description: z.string().trim().min(1).max(CONTENT_LIMITS.creativeDescription),
    extendedDescription: nullableText(2000),
    artworkUrl: safeAssetUrlSchema,
    artworkRatio: z.number().min(0.4).max(1.8).nullable().optional(),
    fullSizeUrl: safeAssetUrlSchema.nullable().optional(),
    fullSizeRatio: z.number().positive().nullable().optional(),
    additionalArtworks: z.array(z.unknown()).nullable().optional(),
    gallery: caseGallerySchema,
    video: z.unknown().nullable().optional(),
    tools: z.array(z.string().trim().min(1).max(80)).nullable().optional(),
    toolRefs: technologyReferencesSchema,
    series: nullableText(120),
    featured: z.boolean().nullable().optional(),
    alt: z.string().trim().min(1).max(160),
    externalUrl: safeExternalUrlSchema.nullable().optional(),
    liveUrl: safeExternalUrlSchema.nullable().optional(),
    githubUrl: safeExternalUrlSchema.nullable().optional(),
    showLive: z.boolean().nullish(),
    showGithub: z
      .boolean()
      .nullish()
      .transform((value) => value ?? false),
    showDetails: z
      .boolean()
      .nullish()
      .transform((value) => value ?? false),
    showCaseStudy: z
      .boolean()
      .nullish()
      .transform((value) => value ?? false),
    caseStudy: caseStudySchema,
    visible: z.boolean().default(true),
    order: z.number().int().min(0).default(0),
  })
  .transform((work) => ({
    ...work,
    showLive: work.showLive ?? Boolean(work.liveUrl || work.externalUrl),
    legacyTools: work.tools ?? [],
    tools: work.toolRefs.length
      ? work.toolRefs.map((technology) => technology.name)
      : (work.tools ?? []),
  }));

const projectsCopySchema = z.object({
  developmentLabel: z
    .string()
    .trim()
    .min(1)
    .max(30)
    .nullish()
    .transform((value) => value ?? PROJECTS_COPY.developmentLabel),
  creativeLabel: z
    .string()
    .trim()
    .min(1)
    .max(30)
    .nullish()
    .transform((value) => value ?? PROJECTS_COPY.creativeLabel),
  buildDescription: z.string().trim().min(1).max(180),
  designDescription: z.string().trim().min(1).max(180),
  creativeIntroduction: z.string().trim().min(1).max(180),
  closingTitle: z.string().trim().min(1).max(80),
  closingDescription: z.string().trim().min(1).max(180),
  creativeClosingTitle: z
    .string()
    .trim()
    .min(1)
    .max(80)
    .nullish()
    .transform((value) => value ?? PROJECTS_COPY.creativeClosingTitle),
  creativeClosingDescription: z
    .string()
    .trim()
    .min(1)
    .max(180)
    .nullish()
    .transform((value) => value ?? PROJECTS_COPY.creativeClosingDescription),
});

const contactSchema = z.object({
  headline: z
    .string()
    .trim()
    .min(1)
    .max(CONTENT_LIMITS.contactHeadline)
    .nullish()
    .transform((value) => value ?? 'GOOD IDEAS\nNEED PEOPLE.'),
  supportingCopy: z
    .string()
    .trim()
    .min(1)
    .max(CONTENT_LIMITS.contactCopy)
    .nullish()
    .transform(
      (value) =>
        value ??
        'Open to internships, collaborations, and opportunities to build something meaningful.',
    ),
  email: z.email(),
  availability: nullableText(160),
  feedbackEnabled: z
    .boolean()
    .nullish()
    .transform((value) => value ?? false),
  feedbackHeading: z
    .string()
    .trim()
    .min(1)
    .max(80)
    .nullish()
    .transform((value) => value ?? 'How was your experience?'),
  feedbackCopy: z
    .string()
    .trim()
    .min(1)
    .max(160)
    .nullish()
    .transform((value) => value ?? "I'd love to know what you think of my portfolio."),
  crowdSpriteUrl: safeAssetUrlSchema.nullable().optional(),
  socialLinks: z
    .array(
      z.object({
        label: z.string().trim().min(1).max(CONTENT_LIMITS.socialLabel),
        url: safeExternalUrlSchema,
        order: z.number().int().min(0).default(0),
        visible: z
          .boolean()
          .nullish()
          .transform((value) => value ?? true),
      }),
    )
    .max(CONTENT_LIMITS.socialLinks)
    .refine(
      (items) =>
        new Set(items.map((item) => item.url.toLowerCase())).size === items.length,
      'Social destinations must be unique.',
    )
    .nullish()
    .transform((links) =>
      (links ?? []).filter((link) => link.visible).sort((a, b) => a.order - b.order),
    ),
});

const siteSettingsSchema = z.object({
  analyticsEnabled: z
    .boolean()
    .nullish()
    .transform((value) => value ?? true),
  siteTitle: z.string().trim().min(1).max(CONTENT_LIMITS.seoTitle),
  siteUrl: z.url().nullable().optional(),
  copyrightYear: z.number().int().min(2000).max(2100).nullable().optional(),
  useManualCopyrightYear: z.boolean().nullable().optional(),
  navigationLabels: z
    .record(z.string(), z.string().trim().min(1).max(CONTENT_LIMITS.navigationLabel))
    .nullable()
    .optional(),
  sectionIndicators: z
    .record(z.string(), z.string().trim().min(1).max(CONTENT_LIMITS.sectionIndicator))
    .nullable()
    .optional(),
  uiLabels: z.record(z.string(), z.string().trim().min(1).max(30)).nullable().optional(),
  faviconUrl: safeAssetUrlSchema.nullable().optional(),
  seo: z.object({
    metaTitle: z.string().trim().min(1).max(CONTENT_LIMITS.seoTitle),
    metaDescription: z.string().trim().min(1).max(CONTENT_LIMITS.seoDescription),
    canonicalUrl: z.url().nullable().optional(),
    noIndex: z.boolean().nullable().optional(),
    openGraphImageUrl: z.url().nullable().optional(),
  }),
});

export const FALLBACK_CONTENT = Object.freeze({
  profile: Object.freeze({
    fullName: 'ABDUL SABOOR',
    heroHeadline: null,
    heroStatements: APPROVED_HERO_STATEMENTS,
    heroIntroduction: APPROVED_HERO_INTRODUCTION,
    projectsAction: DEFAULT_PROJECTS_ACTION,
    cvActionLabel: 'View CV',
    cvVisible: true,
    portrait: null,
    cv: null,
    taglines: Object.freeze(
      APPROVED_IDENTITY_TAGLINES.map((text) => Object.freeze({ text })),
    ),
  }),
  about: Object.freeze({
    heading: 'About',
    paragraphs: ABOUT_PARAGRAPHS,
    narrative: APPROVED_ABOUT_NARRATIVE,
  }),
  education: APPROVED_EDUCATION_RECORDS,
  skillsPresentation: Object.freeze({
    heading: APPROVED_SKILLS_HEADING,
    description: APPROVED_SKILLS_DESCRIPTION,
  }),
  skills: APPROVED_SKILLS,
  skillCategories: Object.freeze([]),
  projects: PROJECTS_FALLBACK,
  creativeWork: CREATIVE_DEMOS,
  projectsCopy: PROJECTS_COPY,
  contact: Object.freeze({
    headline: 'GOOD IDEAS\nNEED PEOPLE.',
    supportingCopy:
      'Open to internships, collaborations, and opportunities to build something meaningful.',
    email: 'abdulsaboor9825211@gmail.com',
    availability: null,
    feedbackEnabled: false,
    feedbackHeading: 'How was your experience?',
    feedbackCopy: "I'd love to know what you think of my portfolio.",
    socialLinks: Object.freeze([
      Object.freeze({
        label: 'GitHub',
        url: 'https://github.com/abdul-saboor-dev',
        order: 0,
        visible: true,
      }),
      Object.freeze({
        label: 'LinkedIn',
        url: 'https://www.linkedin.com/in/abdul-saboor-dev/',
        order: 1,
        visible: true,
      }),
      Object.freeze({
        label: 'Instagram',
        url: 'https://www.instagram.com/abdulsaboor.exe/',
        order: 2,
        visible: true,
      }),
    ]),
  }),
  siteSettings: null,
});

function parseSection(schema, value, fallback, path, issues) {
  if (value === null || value === undefined) return fallback;

  const result = schema.safeParse(value);
  if (result.success) return result.data;

  issues.push({
    path,
    message: result.error.issues
      .map((issue) => `${issue.path.join('.') || path}: ${issue.message}`)
      .join('; '),
  });
  return fallback;
}

function parseVisibleCollection(schema, value, fallback, path, issues) {
  if (value === null || value === undefined) return fallback;
  if (!Array.isArray(value)) {
    issues.push({ path, message: `${path} must be a list.` });
    return fallback;
  }
  return value
    .flatMap((item, index) => {
      const result = schema.safeParse(item);
      if (result.success) return [result.data];
      issues.push({
        path: `${path}.${index}`,
        message: result.error.issues.map((issue) => issue.message).join('; '),
      });
      return [];
    })
    .filter((item) => item.visible)
    .sort((a, b) => a.order - b.order || a._id.localeCompare(b._id));
}

export function validatePortfolioContent(rawValue) {
  const raw = rawValue && typeof rawValue === 'object' ? rawValue : {};
  const issues = [];

  const content = {
    profile: parseSection(
      profileSchema,
      raw.profile,
      FALLBACK_CONTENT.profile,
      'profile',
      issues,
    ),
    about: parseSection(aboutSchema, raw.about, FALLBACK_CONTENT.about, 'about', issues),
    education: parseSection(
      z
        .array(educationSchema)
        .transform((records) =>
          [...records].sort(
            (left, right) =>
              left.order - right.order ||
              right.startYear - left.startYear ||
              left._id.localeCompare(right._id),
          ),
        ),
      raw.education,
      FALLBACK_CONTENT.education,
      'education',
      issues,
    ),
    skills: parseSection(
      z
        .array(skillSchema)
        .transform((skills) =>
          skills
            .filter((skill) => skill.visible)
            .sort(
              (left, right) =>
                left.order - right.order || left._id.localeCompare(right._id),
            ),
        ),
      raw.skills,
      FALLBACK_CONTENT.skills,
      'skills',
      issues,
    ),
    skillsPresentation: parseSection(
      skillsPresentationSchema,
      raw.skillsPresentation,
      FALLBACK_CONTENT.skillsPresentation,
      'skillsPresentation',
      issues,
    ),
    skillCategories: parseSection(
      z.array(skillCategorySchema),
      raw.skillCategories,
      [],
      'skillCategories',
      issues,
    ),
    projects: parseVisibleCollection(
      projectSchema,
      raw.projects,
      FALLBACK_CONTENT.projects,
      'projects',
      issues,
    ),
    creativeWork: parseVisibleCollection(
      creativeWorkSchema,
      raw.creativeWork,
      FALLBACK_CONTENT.creativeWork,
      'creativeWork',
      issues,
    ),
    projectsCopy: parseSection(
      projectsCopySchema,
      raw.projectsCopy,
      FALLBACK_CONTENT.projectsCopy,
      'projectsCopy',
      issues,
    ),
    contact: parseSection(
      contactSchema,
      raw.contact,
      FALLBACK_CONTENT.contact,
      'contact',
      issues,
    ),
    siteSettings: parseSection(
      siteSettingsSchema,
      raw.siteSettings,
      null,
      'siteSettings',
      issues,
    ),
  };

  return { content, issues };
}
