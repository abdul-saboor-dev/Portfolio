import { CONTENT_LIMITS } from '@portfolio/content-model';
import { defineField, defineType } from 'sanity';
import { editorialTextField, orderField } from '../fields.js';
import { validateImage } from '../assetValidation.js';

export const creativeWork = defineType({
  name: 'creativeWork',
  title: 'Creative work',
  type: 'document',
  fields: [
    editorialTextField({
      name: 'title',
      title: 'Title',
      maximum: CONTENT_LIMITS.creativeTitle,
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
      validation: (rule) => rule.required().max(80),
    }),
    editorialTextField({
      name: 'description',
      title: 'Description',
      maximum: CONTENT_LIMITS.creativeDescription,
      rows: 3,
    }),
    defineField({ name: 'extendedDescription', type: 'text', rows: 6 }),
    defineField({
      name: 'artwork',
      type: 'image',
      validation: (rule) => rule.required().custom(validateImage('artwork')),
    }),
    defineField({ name: 'fullSize', title: 'Full-size artwork', type: 'image' }),
    defineField({ name: 'additionalArtworks', type: 'array', of: [{ type: 'image' }] }),
    defineField({ name: 'video', type: 'file' }),
    defineField({
      name: 'tools',
      type: 'array',
      of: [{ type: 'string' }],
      options: { layout: 'tags' },
    }),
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
      name: 'visible',
      title: 'Show on portfolio',
      type: 'boolean',
      initialValue: false,
    }),
    orderField,
  ],
  orderings: [
    {
      title: 'Portfolio order',
      name: 'portfolioOrder',
      by: [{ field: 'order', direction: 'asc' }],
    },
  ],
  preview: { select: { title: 'title', subtitle: 'category', media: 'artwork' } },
});
