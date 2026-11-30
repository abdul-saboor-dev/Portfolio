import {
  ABOUT_PARAGRAPHS,
  ABOUT_NARRATIVE_MAX_LENGTH,
  APPROVED_ABOUT_NARRATIVE,
  CONTENT_LIMITS,
} from '@portfolio/content-model';
import { defineArrayMember, defineField, defineType } from 'sanity';
import { editorialTextField } from '../fields.js';

export const about = defineType({
  name: 'about',
  title: 'About',
  type: 'document',
  fields: [
    editorialTextField({
      name: 'heading',
      title: 'Section heading',
      maximum: CONTENT_LIMITS.aboutHeading,
      initialValue: 'About',
    }),
    defineField({
      name: 'paragraphs',
      title: 'Three narrative segments',
      type: 'array',
      description:
        'The three segments are read in order as one continuous cinematic paragraph.',
      initialValue: ABOUT_PARAGRAPHS.map((text, index) => ({
        _type: 'object',
        _key: `about-${index + 1}`,
        text,
      })),
      of: [
        defineArrayMember({
          type: 'object',
          fields: [
            editorialTextField({
              name: 'text',
              title: 'Paragraph text',
              maximum: CONTENT_LIMITS.aboutParagraph,
              rows: 4,
            }),
          ],
        }),
      ],
      validation: (rule) => rule.required().length(3),
    }),
    defineField({
      name: 'narrative',
      title: 'Legacy narrative (migration source)',
      type: 'text',
      rows: 12,
      hidden: true,
      description: `Legacy single paragraph. Maximum ${ABOUT_NARRATIVE_MAX_LENGTH} characters.`,
      initialValue: APPROVED_ABOUT_NARRATIVE,
      validation: (rule) => rule.max(ABOUT_NARRATIVE_MAX_LENGTH),
    }),
  ],
  preview: {
    select: { narrative: 'narrative' },
    prepare: ({ narrative }) => ({
      title: 'About',
      subtitle: narrative
        ? `${narrative.slice(0, 80)}${narrative.length > 80 ? '…' : ''}`
        : '',
    }),
  },
});
