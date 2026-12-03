import { CONTENT_LIMITS } from '@portfolio/content-model';
import { defineField, defineType } from 'sanity';
import { editorialTextField, orderField, technologyReferencesField } from '../fields.js';
import { validateImage } from '../assetValidation.js';

export const creativeWork = defineType({
  name: 'creativeWork',
  title: 'Creative work',
  type: 'document',
  groups: [
    { name: 'content', title: 'Content', default: true },
    { name: 'artwork', title: 'Artwork' },
    { name: 'advanced', title: 'Additional details' },
  ],
  fields: [
    editorialTextField({
      name: 'title',
      title: 'Title',
      maximum: CONTENT_LIMITS.creativeTitle,
      description: 'Appears beside the selected artwork in I DESIGN.',
    }),
    defineField({
      name: 'slug',
      type: 'slug',
      options: { source: 'title' },
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'category',
      type: 'string',
      description: 'A short editorial category shown above the title.',
      validation: (rule) => rule.required().max(80),
    }),
    editorialTextField({
      name: 'description',
      title: 'Description',
      maximum: CONTENT_LIMITS.creativeDescription,
      rows: 3,
      description: 'Keep this readable beside the artwork on small screens.',
    }),
    defineField({
      name: 'extendedDescription',
      type: 'text',
      rows: 6,
      hidden: ({ document }) => !document?.showDetails && !document?.showCaseStudy,
    }),
    defineField({
      name: 'artwork',
      type: 'image',
      description:
        'Required gallery artwork. PNG, WebP, or JPEG; 600px minimum in each direction, up to 10 MB.',
      validation: (rule) => rule.required().custom(validateImage('artwork')),
    }),
    defineField({
      name: 'fullSize',
      title: 'Full-size artwork',
      type: 'image',
      description:
        'Optional larger image for View artwork. The gallery image is used when omitted.',
      validation: (rule) => rule.custom(validateImage('artwork')),
    }),
    defineField({ name: 'additionalArtworks', type: 'array', of: [{ type: 'image' }] }),
    defineField({
      name: 'gallery',
      title: 'Supporting image gallery',
      type: 'caseGallery',
    }),
    defineField({ name: 'video', type: 'file' }),
    defineField({
      name: 'tools',
      title: 'Legacy tool labels',
      type: 'array',
      of: [{ type: 'string' }],
      options: { layout: 'tags' },
    }),
    technologyReferencesField({ name: 'toolRefs', title: 'Tools and technologies' }),
    defineField({ name: 'series', type: 'string' }),
    defineField({ name: 'featured', type: 'boolean', initialValue: false }),
    defineField({
      name: 'alt',
      title: 'Alternative text',
      type: 'string',
      validation: (rule) => rule.required().max(160),
    }),
    defineField({
      name: 'externalUrl',
      title: 'External link',
      type: 'url',
      validation: (rule) => rule.uri({ scheme: ['http', 'https'] }),
    }),
    defineField({
      name: 'liveUrl',
      title: 'Live URL',
      type: 'url',
      description: 'Optional. The existing External link remains a fallback.',
      validation: (rule) => rule.uri({ scheme: ['http', 'https'] }),
    }),
    defineField({
      name: 'githubUrl',
      title: 'GitHub URL',
      type: 'url',
      validation: (rule) => rule.uri({ scheme: ['http', 'https'] }),
    }),
    defineField({
      name: 'showLive',
      title: 'Show live link',
      type: 'boolean',
      description: 'When unset, follows the existing External link.',
      validation: (rule) =>
        rule.custom((value, context) =>
          !value || context.document?.liveUrl || context.document?.externalUrl
            ? true
            : 'Add a live URL before enabling its link.',
        ),
    }),
    defineField({
      name: 'showGithub',
      title: 'Show GitHub link',
      type: 'boolean',
      initialValue: false,
      validation: (rule) =>
        rule.custom((value, context) =>
          !value || context.document?.githubUrl
            ? true
            : 'Add a GitHub URL before enabling its link.',
        ),
    }),
    defineField({
      name: 'showDetails',
      title: 'Enable project details',
      type: 'boolean',
      initialValue: false,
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
      validation: (rule) =>
        rule.custom((value, context) =>
          !value ||
          context.document?.caseStudy?.blocks?.some((block) => block.visible !== false)
            ? true
            : 'Add at least one visible case study block before enabling the case study.',
        ),
    }),
    defineField({
      name: 'caseStudy',
      title: 'Editorial case study',
      type: 'caseStudy',
      hidden: ({ document }) => !document?.showCaseStudy,
    }),
    defineField({
      name: 'visible',
      title: 'Show on portfolio',
      type: 'boolean',
      initialValue: false,
      description:
        'Publish this record and turn this on to include it in I DESIGN. Hidden records stay editable.',
    }),
    orderField,
  ].map((field) => ({
    ...field,
    group: [
      'artwork',
      'fullSize',
      'additionalArtworks',
      'gallery',
      'video',
      'alt',
    ].includes(field.name)
      ? 'artwork'
      : [
            'extendedDescription',
            'tools',
            'toolRefs',
            'series',
            'featured',
            'externalUrl',
            'liveUrl',
            'githubUrl',
            'showLive',
            'showGithub',
            'showDetails',
            'showCaseStudy',
            'caseStudy',
          ].includes(field.name)
        ? 'advanced'
        : 'content',
  })),
  orderings: [
    {
      title: 'Portfolio order',
      name: 'portfolioOrder',
      by: [{ field: 'order', direction: 'asc' }],
    },
  ],
  preview: {
    select: {
      title: 'title',
      category: 'category',
      media: 'artwork',
      order: 'order',
      visible: 'visible',
    },
    prepare: ({ title, category, media, order, visible }) => ({
      title: title || 'Untitled artwork',
      subtitle: `${visible ? '' : 'Hidden · '}${category || 'Creative work'} · Order ${order ?? 0}`,
      media,
    }),
  },
});
