import { CONTENT_LIMITS } from '@portfolio/content-model';
import { defineArrayMember, defineField, defineType } from 'sanity';
import { editorialTextField, technologyReferencesField } from '../fields.js';

const {
  caseStudyLabel: labelMax,
  caseStudyHeadline: headingMax,
  caseStudyCopy: copyMax,
  caseStudyListItem: itemMax,
} = CONTENT_LIMITS;
const visibility = defineField({
  name: 'visible',
  title: 'Show this chapter',
  type: 'boolean',
  initialValue: true,
});
const label = () =>
  editorialTextField({
    name: 'chapterLabel',
    title: 'Chapter label',
    maximum: labelMax,
    required: false,
  });
const heading = (name = 'heading', title = 'Heading') =>
  editorialTextField({ name, title, maximum: headingMax });
const copy = (name, title, required = false) =>
  editorialTextField({ name, title, maximum: copyMax, rows: 4, required });
const list = (name, title) =>
  defineField({
    name,
    title,
    type: 'array',
    of: [
      defineArrayMember({
        type: 'string',
        validation: (rule) => rule.required().min(1).max(itemMax),
      }),
    ],
    validation: (rule) => rule.unique(),
  });
const preview = (field) => ({
  select: { title: field, visible: 'visible' },
  prepare: ({ title, visible }) => ({
    title: title || 'Untitled chapter',
    subtitle: visible === false ? 'Hidden' : 'Visible',
  }),
});
const block = (name, title, fields, titleField = 'heading') =>
  defineType({
    name,
    title,
    type: 'object',
    fields: [...fields, visibility],
    preview: preview(titleField),
  });

export const editorialBlocks = [
  block(
    'caseStatement',
    'Editorial statement',
    [
      label(),
      heading('headline', 'Large statement'),
      copy('supporting', 'Supporting paragraph'),
    ],
    'headline',
  ),
  block('caseTextMedia', 'Text and media', [
    label(),
    heading(),
    defineField({
      name: 'paragraphs',
      title: 'Paragraphs',
      type: 'array',
      of: [
        defineArrayMember({
          type: 'text',
          rows: 4,
          validation: (rule) => rule.required().max(copyMax),
        }),
      ],
      validation: (rule) => rule.required().min(1).max(4),
    }),
    defineField({
      name: 'image',
      title: 'Optional supporting image',
      type: 'image',
      options: { hotspot: false },
      fields: [
        defineField({
          name: 'alt',
          title: 'Alternative text',
          type: 'string',
          validation: (rule) => rule.required().min(1).max(160),
        }),
      ],
    }),
    editorialTextField({
      name: 'caption',
      title: 'Caption',
      maximum: 160,
      required: false,
    }),
    defineField({
      name: 'alignment',
      title: 'Image placement',
      type: 'string',
      initialValue: 'right',
      options: {
        list: [
          { title: 'Right', value: 'right' },
          { title: 'Left', value: 'left' },
        ],
      },
    }),
  ]),
  block('caseContribution', 'Individual contribution', [
    heading(),
    copy('introduction', 'Introduction'),
    defineField({
      name: 'responsibilities',
      title: 'Verified responsibilities',
      type: 'array',
      description:
        'Only list work confirmed as the portfolio owner’s individual contribution.',
      of: [
        defineArrayMember({
          type: 'object',
          fields: [
            editorialTextField({
              name: 'title',
              title: 'Responsibility',
              maximum: itemMax,
            }),
            copy('description', 'Supporting detail'),
          ],
          preview: preview('title'),
        }),
      ],
    }),
  ]),
  block(
    'caseFeature',
    'Feature exploration',
    [
      heading('title', 'Feature title'),
      copy('explanation', 'Explanation', true),
      editorialTextField({
        name: 'galleryImageKey',
        title: 'Gallery image key',
        maximum: 80,
        required: false,
        description:
          'Optional existing gallery image key. The image is referenced, not uploaded again.',
      }),
      editorialTextField({
        name: 'annotation',
        title: 'Short annotation',
        maximum: 160,
        required: false,
      }),
    ],
    'title',
  ),
  block(
    'caseEngineering',
    'Engineering decision',
    [
      heading('requirement', 'Requirement'),
      copy('decision', 'Implemented decision', true),
      copy('reasoning', 'Why it matters', true),
      copy('tradeoff', 'Trade-off or limitation'),
    ],
    'requirement',
  ),
  block('caseArchitecture', 'System architecture', [
    heading(),
    copy('explanation', 'Supporting explanation'),
    defineField({
      name: 'layers',
      title: 'Ordered system layers',
      type: 'array',
      of: [
        defineArrayMember({
          type: 'object',
          fields: [
            editorialTextField({ name: 'name', title: 'Layer', maximum: 80 }),
            copy('description', 'Responsibility', true),
          ],
          preview: preview('name'),
        }),
      ],
      validation: (rule) => rule.required().min(2).max(8),
    }),
    technologyReferencesField({ name: 'technologyRefs', title: 'Related technologies' }),
  ]),
  block('caseTechnology', 'Technology stack', [
    heading(),
    technologyReferencesField({ name: 'technologyRefs', title: 'Technologies' }),
  ]),
  block('caseGalleryChapter', 'Supporting image gallery chapter', [
    label(),
    heading(),
    copy('introduction', 'Gallery introduction'),
  ]),
  block('caseOutcome', 'Current outcome and roadmap', [
    heading(),
    copy('currentOutcome', 'Current outcome', true),
    list('implemented', 'Implemented functionality'),
    list('planned', 'Planned functionality'),
    copy('evidence', 'Optional verified evidence'),
  ]),
  block(
    'caseClosing',
    'Closing statement',
    [heading('headline', 'Closing headline'), copy('supporting', 'Supporting statement')],
    'headline',
  ),
];
