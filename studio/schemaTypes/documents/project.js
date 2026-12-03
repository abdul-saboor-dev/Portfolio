import { CONTENT_LIMITS } from '@portfolio/content-model';
import { defineArrayMember, defineField, defineType } from 'sanity';
import { editorialTextField, orderField, technologyReferencesField } from '../fields.js';
import { validateImage } from '../assetValidation.js';

export const project = defineType({
  name: 'project',
  title: 'Project',
  type: 'document',
  groups: [
    { name: 'content', title: 'Content', default: true },
    { name: 'media', title: 'Screenshots and media' },
    { name: 'links', title: 'Links' },
    { name: 'advanced', title: 'Advanced details' },
  ],
  fields: [
    editorialTextField({
      name: 'title',
      title: 'Title',
      maximum: CONTENT_LIMITS.projectTitle,
    }),
    defineField({
      name: 'slug',
      title: 'Slug',
      type: 'slug',
      options: { source: 'title', maxLength: 96 },
      validation: (rule) => rule.required(),
    }),
    orderField,
    defineField({
      name: 'visible',
      title: 'Show on portfolio',
      type: 'boolean',
      initialValue: false,
    }),
    defineField({
      name: 'category',
      title: 'Category',
      type: 'string',
      validation: (rule) => rule.required().max(90),
    }),
    defineField({
      name: 'projectRole',
      title: 'Project role',
      type: 'string',
      validation: (rule) => rule.max(120),
    }),
    defineField({
      name: 'status',
      title: 'Status',
      type: 'string',
      validation: (rule) => rule.max(80),
    }),
    defineField({
      name: 'desktopPreview',
      title: 'Desktop preview',
      type: 'image',
      description:
        'Required gallery screenshot. PNG, WebP, or JPEG; at least 640 × 360px and up to 8 MB.',
      options: { hotspot: false },
      fields: [
        defineField({
          name: 'alt',
          title: 'Alternative text',
          type: 'string',
          validation: (rule) => rule.required().max(160),
        }),
      ],
      validation: (rule) => rule.required().custom(validateImage('project')),
    }),
    defineField({ name: 'projectVideo', title: 'Optional video', type: 'file' }),
    defineField({
      name: 'additionalScreenshots',
      title: 'Additional screenshots',
      type: 'array',
      of: [defineArrayMember({ type: 'image' })],
    }),
    defineField({
      name: 'showGithub',
      title: 'Show GitHub link',
      type: 'boolean',
      initialValue: true,
      validation: (rule) =>
        rule.custom((value, context) =>
          !value || context.document?.githubUrl
            ? true
            : 'Add a GitHub URL before enabling its link.',
        ),
    }),
    defineField({
      name: 'showLive',
      title: 'Show live link',
      type: 'boolean',
      initialValue: true,
      validation: (rule) =>
        rule.custom((value, context) =>
          !value || context.document?.liveUrl
            ? true
            : 'Add a live URL before enabling its link.',
        ),
    }),
    defineField({
      name: 'showDetails',
      title: 'Enable project details',
      type: 'boolean',
      initialValue: false,
      description:
        'Opens the editorial project window when an extended description exists.',
      validation: (rule) =>
        rule.custom((value, context) =>
          !value || context.document?.extendedDescription?.trim()
            ? true
            : 'Add an extended description before enabling Details.',
        ),
    }),
    defineField({
      name: 'showCaseStudy',
      title: 'Enable case study',
      type: 'boolean',
      initialValue: false,
      description:
        'Takes priority over Details when the case study contains published content.',
      validation: (rule) =>
        rule.custom((value, context) =>
          !value ||
          context.document?.caseStudy?.blocks?.some((block) => block.visible !== false)
            ? true
            : 'Add at least one visible case study block before enabling the case study.',
        ),
    }),
    defineField({
      name: 'extendedDescription',
      title: 'Extended description',
      type: 'text',
      rows: 7,
      hidden: ({ document }) => !document?.showDetails && !document?.showCaseStudy,
      validation: (rule) => rule.max(2000),
    }),
    defineField({
      name: 'featured',
      title: 'Featured project',
      type: 'boolean',
      initialValue: false,
    }),
    defineField({
      name: 'coverImage',
      title: 'Cover image',
      type: 'image',
      description:
        'Optional image for extended project content. The gallery uses Desktop preview.',
      options: { hotspot: true },
      validation: (rule) => rule.custom(validateImage('project')),
      fields: [
        defineField({
          name: 'alt',
          title: 'Alternative text',
          type: 'string',
          validation: (rule) => rule.required().max(160),
        }),
      ],
    }),
    editorialTextField({
      name: 'shortDescription',
      title: 'Short description',
      maximum: CONTENT_LIMITS.projectDescription,
      rows: 3,
      description: 'Shown beside the selected gallery screenshot.',
    }),
    defineField({
      name: 'description',
      title: 'Full description',
      type: 'blockContent',
    }),
    defineField({
      name: 'technologies',
      title: 'Legacy technology labels',
      type: 'array',
      of: [defineArrayMember({ type: 'string' })],
      options: { layout: 'tags' },
      description:
        'Existing labels remain as a fallback. Use the Skills Library selections for newly edited projects.',
      validation: (rule) => rule.max(CONTENT_LIMITS.projectTechnologies).unique(),
    }),
    technologyReferencesField({ name: 'technologyRefs', title: 'Technologies' }),
    defineField({
      name: 'githubUrl',
      title: 'GitHub URL',
      type: 'url',
      validation: (rule) => rule.uri({ scheme: ['http', 'https'] }),
    }),
    defineField({
      name: 'liveUrl',
      title: 'Live project URL',
      type: 'url',
      validation: (rule) => rule.uri({ scheme: ['http', 'https'] }),
    }),
    defineField({
      name: 'media',
      title: 'Project media',
      type: 'array',
      of: [defineArrayMember({ type: 'projectMedia' })],
      validation: (rule) => rule.max(20),
    }),
    defineField({
      name: 'gallery',
      title: 'Supporting image gallery',
      type: 'caseGallery',
      description:
        'Optional for Details and Case Study. Images retain their natural aspect ratios.',
    }),
    defineField({
      name: 'caseStudy',
      title: 'Detailed case study',
      type: 'caseStudy',
      hidden: ({ document }) => !document?.showCaseStudy,
    }),
    defineField({
      name: 'seo',
      title: 'Project SEO',
      type: 'seo',
    }),
  ].map((field) => ({
    ...field,
    group: [
      'desktopPreview',
      'coverImage',
      'additionalScreenshots',
      'projectVideo',
      'media',
      'gallery',
    ].includes(field.name)
      ? 'media'
      : [
            'githubUrl',
            'liveUrl',
            'showGithub',
            'showLive',
            'showDetails',
            'showCaseStudy',
          ].includes(field.name)
        ? 'links'
        : ['extendedDescription', 'description', 'caseStudy', 'seo'].includes(field.name)
          ? 'advanced'
          : 'content',
  })),
  validation: (rule) =>
    rule.custom((value) =>
      value?.technologyRefs?.length || value?.technologies?.length
        ? true
        : 'Select at least one Skills Library technology or keep a legacy label.',
    ),
  orderings: [
    {
      title: 'Portfolio order',
      name: 'portfolioOrder',
      by: [
        { field: 'order', direction: 'asc' },
        { field: '_createdAt', direction: 'asc' },
      ],
    },
  ],
  preview: {
    select: {
      title: 'title',
      media: 'coverImage',
      featured: 'featured',
      order: 'order',
    },
    prepare: ({ title, media, featured, order }) => ({
      title: title || 'Untitled project',
      subtitle: `${featured ? 'Featured · ' : ''}Order ${order ?? 0}`,
      media,
    }),
  },
});
