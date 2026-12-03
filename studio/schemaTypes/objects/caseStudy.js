import { defineArrayMember, defineField, defineType } from 'sanity';
import { CONTENT_LIMITS } from '@portfolio/content-model';
import { editorialTextField } from '../fields.js';

const blockTypes = [
  'caseStatement',
  'caseTextMedia',
  'caseContribution',
  'caseFeature',
  'caseEngineering',
  'caseArchitecture',
  'caseTechnology',
  'caseOutcome',
  'caseClosing',
  'caseGalleryChapter',
];

export const caseStudy = defineType({
  name: 'caseStudy',
  title: 'Detailed case study',
  type: 'object',
  options: { collapsible: true, collapsed: true },
  fields: [
    editorialTextField({
      name: 'introduction',
      title: 'Extended introduction',
      maximum: CONTENT_LIMITS.caseStudyCopy,
      rows: 4,
      required: false,
      description: 'Optional context beyond the project’s existing short description.',
    }),
    defineField({
      name: 'blocks',
      title: 'Ordered editorial chapters',
      type: 'array',
      description:
        'Drag to reorder. Hide a chapter without deleting its content. The portfolio assigns visible chapter numbers automatically.',
      of: blockTypes.map((type) => defineArrayMember({ type })),
      validation: (rule) =>
        rule.custom((value) =>
          !value || value.some((item) => item.visible !== false)
            ? true
            : 'Keep at least one visible chapter when using a case study.',
        ),
    }),
    defineField({
      name: 'overview',
      title: 'Legacy overview',
      type: 'blockContent',
      hidden: true,
    }),
    defineField({
      name: 'challenge',
      title: 'Legacy challenge',
      type: 'blockContent',
      hidden: true,
    }),
    defineField({
      name: 'approach',
      title: 'Legacy approach',
      type: 'blockContent',
      hidden: true,
    }),
    defineField({
      name: 'outcome',
      title: 'Legacy outcome',
      type: 'blockContent',
      hidden: true,
      description:
        'Use only verified outcomes. Do not add unsupported claims or metrics.',
    }),
  ],
});
