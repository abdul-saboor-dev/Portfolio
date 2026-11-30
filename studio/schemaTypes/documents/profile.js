import {
  APPROVED_HERO_INTRODUCTION,
  APPROVED_HERO_STATEMENTS,
  CONTENT_LIMITS,
  CV_ACTION_LABEL_MAX_LENGTH,
  HERO_INTRODUCTION_MAX_LENGTH,
  HERO_STATEMENT_COUNT,
  HERO_STATEMENT_MAX_LENGTH,
  IDENTITY_TAGLINE_COUNT,
  PROJECTS_ACTION_LABEL_MAX_LENGTH,
  validateIdentityTaglines,
} from '@portfolio/content-model';
import { defineArrayMember, defineField, defineType } from 'sanity';
import { editorialTextField } from '../fields.js';
import { validatePdf } from '../assetValidation.js';

export const profile = defineType({
  name: 'profile',
  title: 'Profile and hero',
  type: 'document',
  groups: [
    { name: 'hero', title: 'Home', default: true },
    { name: 'cv', title: 'CV' },
    { name: 'advanced', title: 'Advanced assets' },
  ],
  fields: [
    editorialTextField({
      name: 'fullName',
      title: 'Full name',
      maximum: CONTENT_LIMITS.fullName,
      description:
        'Used in accessible identity and metadata. The eleven animated letters remain fixed.',
      initialValue: 'Abdul Saboor',
    }),
    defineField({
      name: 'heroHeadline',
      title: 'Hero headline',
      type: 'string',
      description: 'Optional. Leave empty until final copy is approved.',
      validation: (rule) => rule.max(100),
    }),
    defineField({
      name: 'heroStatements',
      title: 'Hero editorial statements',
      type: 'array',
      description: `Exactly ${HERO_STATEMENT_COUNT} statements. Each statement must be ${HERO_STATEMENT_MAX_LENGTH} characters or fewer.`,
      initialValue: [...APPROVED_HERO_STATEMENTS],
      of: [
        defineArrayMember({
          type: 'string',
          validation: (rule) => rule.required().min(1).max(HERO_STATEMENT_MAX_LENGTH),
        }),
      ],
      validation: (rule) => rule.required().length(HERO_STATEMENT_COUNT),
    }),
    defineField({
      name: 'heroIntroduction',
      title: 'Hero introduction',
      type: 'text',
      rows: 4,
      description: `Required. Maximum ${HERO_INTRODUCTION_MAX_LENGTH} characters.`,
      initialValue: APPROVED_HERO_INTRODUCTION,
      validation: (rule) => rule.required().min(1).max(HERO_INTRODUCTION_MAX_LENGTH),
    }),
    defineField({
      name: 'projectsAction',
      title: 'Explore Projects action',
      type: 'object',
      description:
        'Configure a real internal section ID or a safe external HTTP(S) destination.',
      initialValue: {
        label: 'Explore Projects',
        destinationType: 'internal',
        destinationValue: 'projects',
      },
      fields: [
        defineField({
          name: 'label',
          title: 'Display label',
          type: 'string',
          description: `Maximum ${PROJECTS_ACTION_LABEL_MAX_LENGTH} characters.`,
          validation: (rule) =>
            rule.required().min(1).max(PROJECTS_ACTION_LABEL_MAX_LENGTH),
        }),
        defineField({
          name: 'destinationType',
          title: 'Destination type',
          type: 'string',
          options: {
            layout: 'radio',
            list: [
              { title: 'Internal section', value: 'internal' },
              { title: 'External URL', value: 'external' },
            ],
          },
          validation: (rule) => rule.required(),
        }),
        defineField({
          name: 'destinationValue',
          title: 'Destination value',
          type: 'string',
          description:
            'For internal destinations, enter a section ID such as projects. For external destinations, enter a complete HTTPS URL.',
          validation: (rule) =>
            rule.required().custom((value, context) => {
              const destinationType = context.parent?.destinationType;
              if (destinationType === 'internal') {
                return (
                  /^[a-z][a-z0-9-]*$/.test(value || '') ||
                  'Enter a valid section ID using lowercase letters, numbers, and hyphens.'
                );
              }
              if (destinationType === 'external') {
                try {
                  const url = new URL(value);
                  return (
                    ['http:', 'https:'].includes(url.protocol) ||
                    'External destinations must use HTTP or HTTPS.'
                  );
                } catch {
                  return 'Enter a complete, valid external URL.';
                }
              }
              return 'Choose a destination type.';
            }),
        }),
      ],
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'cvActionLabel',
      title: 'View CV action label',
      type: 'string',
      description: `Maximum ${CV_ACTION_LABEL_MAX_LENGTH} characters.`,
      initialValue: 'View CV',
      validation: (rule) => rule.required().min(1).max(CV_ACTION_LABEL_MAX_LENGTH),
    }),
    defineField({
      name: 'taglines',
      title: 'Professional identity taglines',
      type: 'array',
      description: `Exactly ${IDENTITY_TAGLINE_COUNT} unique taglines are required. Drag items to change their order.`,
      of: [defineArrayMember({ type: 'tagline' })],
      validation: (rule) =>
        rule
          .required()
          .length(IDENTITY_TAGLINE_COUNT)
          .custom((items) => {
            const result = validateIdentityTaglines(
              items?.map((item) => item?.text) ?? [],
            );
            return result.valid || result.errors[0];
          }),
    }),
    defineField({
      name: 'portrait',
      title: 'Primary portrait',
      type: 'image',
      options: { hotspot: true },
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
      name: 'cvTitle',
      title: 'CV document title',
      maximum: CONTENT_LIMITS.cvTitle,
      description: 'Accessible title in the CV viewer.',
      initialValue: 'Abdul Saboor | Curriculum Vitae',
    }),
    defineField({
      ...editorialTextField({
        name: 'cvDownloadFilename',
        title: 'CV download filename',
        maximum: 80,
        description: 'Use a filename ending in .pdf.',
        initialValue: 'Abdul-Saboor-CV.pdf',
      }),
      validation: (rule) =>
        rule
          .required()
          .custom(
            (value) =>
              (typeof value === 'string' &&
                value.length <= 80 &&
                /^[a-zA-Z0-9._-]+\.pdf$/i.test(value)) ||
              'Use a safe filename of 80 characters or fewer ending in .pdf.',
          ),
    }),
    defineField({
      name: 'cvFile',
      title: 'CV PDF',
      type: 'file',
      description: 'Optional. When published, this PDF replaces the local demo document.',
      options: { accept: 'application/pdf' },
      validation: (rule) => rule.custom(validatePdf),
    }),
    defineField({
      name: 'cvPreviewImage',
      title: 'CV preview image',
      type: 'image',
      description: 'Optional fallback preview for browsers without embedded PDF support.',
    }),
    defineField({
      name: 'cvVisible',
      title: 'Show View CV action',
      type: 'boolean',
      initialValue: true,
    }),
    defineField({
      name: 'cvDownloadAvailable',
      title: 'Allow CV download',
      type: 'boolean',
      initialValue: true,
    }),
    defineField({
      name: 'cvLastUpdated',
      title: 'CV last updated',
      type: 'date',
    }),
  ].map((field) => ({
    ...field,
    group: field.name.startsWith('cv')
      ? 'cv'
      : field.name === 'portrait'
        ? 'advanced'
        : 'hero',
  })),
  preview: {
    select: { title: 'fullName', media: 'portrait' },
    prepare: ({ title, media }) => ({ title: title || 'Profile and hero', media }),
  },
});
