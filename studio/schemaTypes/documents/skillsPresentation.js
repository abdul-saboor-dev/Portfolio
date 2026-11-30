import {
  APPROVED_SKILLS_DESCRIPTION,
  APPROVED_SKILLS_HEADING,
  SKILLS_DESCRIPTION_MAX_LENGTH,
  SKILLS_HEADING_MAX_LENGTH,
} from '@portfolio/content-model';
import { defineType } from 'sanity';
import { editorialTextField } from '../fields.js';

export const skillsPresentation = defineType({
  name: 'skillsPresentation',
  title: 'Skills presentation',
  type: 'document',
  fields: [
    editorialTextField({
      name: 'heading',
      title: 'Heading',
      maximum: SKILLS_HEADING_MAX_LENGTH,
      initialValue: APPROVED_SKILLS_HEADING,
      description: 'Editorial Skills heading.',
    }),
    editorialTextField({
      name: 'description',
      title: 'Description',
      maximum: SKILLS_DESCRIPTION_MAX_LENGTH,
      rows: 4,
      initialValue: APPROVED_SKILLS_DESCRIPTION,
      description: 'Short Skills introduction.',
    }),
  ],
  preview: {
    select: { description: 'description', heading: 'heading' },
    prepare: ({ description, heading }) => ({
      title: heading || 'Skills presentation',
      subtitle: description || '',
    }),
  },
});
