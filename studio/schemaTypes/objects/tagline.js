import {
  IDENTITY_TAGLINE_MAX_LENGTH,
  IDENTITY_TAGLINE_MIN_LENGTH,
  isCleanEditorialText,
} from '@portfolio/content-model';
import { defineField, defineType } from 'sanity';
import { editorialTextField } from '../fields.js';

export const tagline = defineType({
  name: 'tagline',
  title: 'Professional identity tagline',
  type: 'object',
  fields: [
    defineField({
      ...editorialTextField({
        name: 'text',
        title: 'Text',
        maximum: IDENTITY_TAGLINE_MAX_LENGTH,
        description: `Keep this on one line (at least ${IDENTITY_TAGLINE_MIN_LENGTH} characters).`,
      }),
      validation: (rule) =>
        rule
          .required()
          .custom(
            (value) =>
              (isCleanEditorialText(value) &&
                value.length >= IDENTITY_TAGLINE_MIN_LENGTH &&
                value.length <= IDENTITY_TAGLINE_MAX_LENGTH) ||
              `Use ${IDENTITY_TAGLINE_MIN_LENGTH}–${IDENTITY_TAGLINE_MAX_LENGTH} clean characters on one line.`,
          ),
    }),
  ],
  preview: {
    select: { title: 'text' },
  },
});
