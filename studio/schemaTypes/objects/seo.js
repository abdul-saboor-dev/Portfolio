import { defineField, defineType } from 'sanity';
import { validateImage } from '../assetValidation.js';
import { editorialTextField } from '../fields.js';

export const seo = defineType({
  name: 'seo',
  title: 'SEO',
  type: 'object',
  options: { collapsible: true, collapsed: true },
  fields: [
    editorialTextField({ name: 'metaTitle', title: 'Meta title', maximum: 60 }),
    editorialTextField({
      name: 'metaDescription',
      title: 'Meta description',
      maximum: 160,
      rows: 3,
    }),
    defineField({
      name: 'canonicalUrl',
      title: 'Canonical URL',
      type: 'url',
      validation: (rule) => rule.uri({ scheme: ['http', 'https'] }),
    }),
    defineField({
      name: 'openGraphImage',
      title: 'Social sharing image',
      type: 'image',
      options: { hotspot: true },
      validation: (rule) => rule.custom(validateImage('sharing')),
      fields: [
        defineField({
          name: 'alt',
          title: 'Alternative text',
          type: 'string',
          validation: (rule) => rule.required().max(160),
        }),
      ],
    }),
    defineField({
      name: 'noIndex',
      title: 'Prevent indexing',
      type: 'boolean',
      initialValue: false,
    }),
  ],
});
