import { defineType } from 'sanity';
import { editorialTextField } from '../fields.js';

export const projectsSettings = defineType({
  name: 'projectsSettings',
  title: 'Projects presentation',
  type: 'document',
  fields: [
    ...[
      ['developmentLabel', 'Development label', 30],
      ['creativeLabel', 'Creative label', 30],
      ['buildDescription', 'Build description', 180],
      ['designDescription', 'Design description', 180],
      ['creativeIntroduction', 'Creative introduction', 180],
      ['closingTitle', 'Closing title', 80],
      ['closingDescription', 'Closing description', 180],
      ['creativeClosingTitle', 'Creative closing title', 80],
      ['creativeClosingDescription', 'Creative closing description', 180],
    ].map(([name, title, max]) => editorialTextField({ name, title, maximum: max })),
  ],
  preview: { prepare: () => ({ title: 'Projects presentation' }) },
});
