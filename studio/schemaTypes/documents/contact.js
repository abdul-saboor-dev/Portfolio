import { CONTENT_LIMITS } from '@portfolio/content-model';
import { defineArrayMember, defineField, defineType } from 'sanity';
import { editorialTextField } from '../fields.js';
import { validateImage } from '../assetValidation.js';

export const contact = defineType({
  name: 'contact',
  title: 'Contact and social links',
  type: 'document',
  groups: [
    { name: 'content', title: 'Contact', default: true },
    { name: 'social', title: 'Social links' },
    { name: 'feedback', title: 'Visitor feedback' },
    { name: 'advanced', title: 'Advanced crowd asset' },
  ],
  fields: [
    editorialTextField({
      name: 'headline',
      title: 'Headline',
      maximum: CONTENT_LIMITS.contactHeadline,
      rows: 2,
      allowLineBreaks: true,
      maxLines: 2,
      initialValue: 'GOOD IDEAS\nNEED PEOPLE.',
      description: 'One intentional line break is supported.',
    }),
    editorialTextField({
      name: 'supportingCopy',
      title: 'Supporting copy',
      maximum: CONTENT_LIMITS.contactCopy,
      rows: 3,
      initialValue:
        'Open to internships, collaborations, and opportunities to build something meaningful.',
    }),
    defineField({
      name: 'email',
      title: 'Public email address',
      type: 'string',
      validation: (rule) => rule.required().email(),
    }),
    defineField({
      name: 'availability',
      title: 'Availability statement',
      type: 'string',
      description: 'Optional. Use only an accurate, current statement.',
      validation: (rule) => rule.max(160),
    }),
    defineField({
      name: 'socialLinks',
      title: 'Social links',
      type: 'array',
      of: [defineArrayMember({ type: 'socialLink' })],
      validation: (rule) =>
        rule.max(CONTENT_LIMITS.socialLinks).custom((links) => {
          const urls = (links || [])
            .map((link) => link.url?.trim().toLowerCase())
            .filter(Boolean);
          return (
            new Set(urls).size === urls.length ||
            'Each social destination should appear once.'
          );
        }),
    }),
    defineField({
      name: 'feedbackEnabled',
      title: 'Invite visitor feedback',
      type: 'boolean',
      initialValue: false,
      description:
        'Show the optional rating invitation after Contact settles. Requires private server storage to be configured.',
    }),
    editorialTextField({
      name: 'feedbackHeading',
      title: 'Feedback invitation heading',
      maximum: 80,
      initialValue: 'How was your experience?',
    }),
    editorialTextField({
      name: 'feedbackCopy',
      title: 'Feedback invitation supporting copy',
      maximum: 160,
      rows: 2,
      initialValue: "I'd love to know what you think of my portfolio.",
    }),
    defineField({
      name: 'crowdSprite',
      title: 'Advanced: crowd sprite sheet',
      type: 'image',
      description:
        'Optional replacement for the 15 × 7 Open Peeps atlas. Must be exactly 2048 × 1290 px with transparency. Do not change for ordinary copy edits.',
      validation: (rule) => rule.custom(validateImage('sprite')),
    }),
  ].map((field) => ({
    ...field,
    group:
      field.name === 'socialLinks'
        ? 'social'
        : field.name.startsWith('feedback')
          ? 'feedback'
          : field.name === 'crowdSprite'
            ? 'advanced'
            : 'content',
  })),
  preview: {
    prepare: () => ({ title: 'Contact and social links' }),
  },
});
