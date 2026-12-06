import { CONTENT_LIMITS, PORTFOLIO_SECTIONS } from '@portfolio/content-model';
import { defineField, defineType } from 'sanity';
import { editorialTextField } from '../fields.js';
import { validateImage } from '../assetValidation.js';

const sectionFields = PORTFOLIO_SECTIONS.map((section) =>
  editorialTextField({
    name: section.toLowerCase(),
    title: section,
    maximum: CONTENT_LIMITS.navigationLabel,
    initialValue: section,
    description: 'Navigation label. Section order and behavior stay fixed.',
  }),
);

export const siteSettings = defineType({
  name: 'siteSettings',
  title: 'Site settings and SEO',
  type: 'document',
  groups: [
    { name: 'identity', title: 'Identity', default: true },
    { name: 'labels', title: 'Navigation and labels' },
    { name: 'seo', title: 'Search and sharing' },
    { name: 'insights', title: 'Visitor insights' },
  ],
  fields: [
    editorialTextField({
      name: 'siteTitle',
      title: 'Browser title',
      maximum: CONTENT_LIMITS.seoTitle,
      initialValue: 'Abdul Saboor | Portfolio',
    }),
    defineField({
      name: 'navigationLabels',
      title: 'Navigation labels',
      type: 'object',
      fields: sectionFields,
    }),
    defineField({
      name: 'sectionIndicators',
      title: 'Section indicators',
      type: 'object',
      fields: PORTFOLIO_SECTIONS.slice(2).map((section) =>
        editorialTextField({
          name: section.toLowerCase(),
          title: section,
          maximum: CONTENT_LIMITS.sectionIndicator,
          initialValue: section,
        }),
      ),
    }),
    defineField({
      name: 'uiLabels',
      title: 'Interface labels',
      type: 'object',
      fields: [
        ['continue', 'Continue'],
        ['viewArtwork', 'View artwork'],
        ['copyEmail', 'Copy email'],
        ['backToTop', 'Back to top'],
        ['live', 'Live'],
        ['github', 'GitHub'],
      ].map(([name, initialValue]) =>
        editorialTextField({ name, title: initialValue, maximum: 30, initialValue }),
      ),
    }),
    defineField({
      name: 'favicon',
      title: 'Browser favicon',
      type: 'image',
      description: 'Square PNG or WebP. The existing AS favicon remains the fallback.',
      validation: (rule) => rule.custom(validateImage('favicon')),
    }),
    defineField({
      name: 'useManualCopyrightYear',
      title: 'Use a manual copyright year',
      type: 'boolean',
      description:
        'Off by default. The footer otherwise shows the current calendar year.',
      initialValue: false,
    }),
    defineField({
      name: 'copyrightYear',
      title: 'Manual copyright year',
      type: 'number',
      hidden: ({ parent }) => !parent?.useManualCopyrightYear,
      validation: (rule) =>
        rule
          .integer()
          .min(2000)
          .max(2100)
          .custom((value, context) =>
            context.document?.useManualCopyrightYear && !value
              ? 'Enter a year when the manual override is enabled.'
              : true,
          ),
    }),
    defineField({
      name: 'analyticsEnabled',
      title: 'Offer anonymous visitor insights',
      type: 'boolean',
      description:
        'Visitors can opt in to anonymous usage counts. No analytics are collected without their choice. Historical insights remain available when switched off.',
      initialValue: true,
    }),
    defineField({
      name: 'siteUrl',
      title: 'Production site URL',
      type: 'url',
      validation: (rule) => rule.uri({ scheme: ['http', 'https'] }),
    }),
    defineField({
      name: 'seo',
      title: 'Default SEO',
      type: 'seo',
      validation: (rule) => rule.required(),
    }),
  ].map((field) => ({
    ...field,
    group: ['navigationLabels', 'sectionIndicators', 'uiLabels'].includes(field.name)
      ? 'labels'
      : ['seo', 'siteUrl'].includes(field.name)
        ? 'seo'
        : field.name === 'analyticsEnabled'
          ? 'insights'
          : 'identity',
  })),
  preview: {
    prepare: () => ({ title: 'Site settings and SEO' }),
  },
});
