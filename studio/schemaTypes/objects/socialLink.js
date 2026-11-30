import { CONTENT_LIMITS } from '@portfolio/content-model';
import { defineField, defineType } from 'sanity';
import { orderField } from '../fields.js';
import { editorialTextField } from '../fields.js';

export const socialLink = defineType({
  name: 'socialLink',
  title: 'Social link',
  type: 'object',
  fields: [
    editorialTextField({
      name: 'label',
      title: 'Label',
      maximum: CONTENT_LIMITS.socialLabel,
    }),
    defineField({
      name: 'url',
      title: 'URL',
      type: 'url',
      validation: (rule) => rule.required().uri({ scheme: ['http', 'https'] }),
    }),
    defineField({
      name: 'visible',
      title: 'Show on portfolio',
      type: 'boolean',
      initialValue: true,
    }),
    orderField,
  ],
  preview: {
    select: { title: 'label', subtitle: 'url' },
  },
});
