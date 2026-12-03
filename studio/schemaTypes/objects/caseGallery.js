import { CONTENT_LIMITS } from '@portfolio/content-model';
import { defineArrayMember, defineField, defineType } from 'sanity';
import { editorialTextField } from '../fields.js';

export const caseGallery = defineType({
  name: 'caseGallery',
  title: 'Supporting image gallery',
  type: 'object',
  options: { collapsible: true, collapsed: true },
  fields: [
    defineField({
      name: 'enabled',
      title: 'Show gallery',
      type: 'boolean',
      initialValue: false,
    }),
    editorialTextField({
      name: 'heading',
      title: 'Gallery heading',
      maximum: CONTENT_LIMITS.caseStudyHeadline,
      required: false,
      description: 'Optional when a case study chapter introduces the gallery.',
    }),
    editorialTextField({
      name: 'introduction',
      title: 'Introduction',
      maximum: CONTENT_LIMITS.caseStudyCopy,
      rows: 3,
      required: false,
    }),
    defineField({
      name: 'images',
      title: 'Ordered supporting images',
      type: 'array',
      description: `Up to ${CONTENT_LIMITS.caseStudyGalleryImages} original screenshots or artworks. The primary project cover is separate. Drag to reorder.`,
      of: [
        defineArrayMember({
          type: 'object',
          name: 'caseGalleryImage',
          title: 'Gallery image',
          fields: [
            defineField({
              name: 'image',
              title: 'Image',
              type: 'image',
              options: { hotspot: false },
              fields: [
                editorialTextField({
                  name: 'alt',
                  title: 'Alternative text',
                  maximum: 160,
                }),
              ],
              validation: (rule) => rule.required(),
            }),
            editorialTextField({
              name: 'caption',
              title: 'Caption',
              maximum: 160,
              required: false,
            }),
            defineField({
              name: 'featured',
              title: 'Prefer a larger display role',
              type: 'boolean',
              initialValue: false,
            }),
            defineField({
              name: 'visible',
              title: 'Show this image',
              type: 'boolean',
              initialValue: true,
            }),
          ],
          preview: {
            select: {
              title: 'caption',
              media: 'image',
              featured: 'featured',
              visible: 'visible',
            },
            prepare: ({ title, media, featured, visible }) => ({
              title: title || 'Supporting image',
              subtitle: `${visible === false ? 'Hidden · ' : ''}${featured ? 'Featured preference' : 'Gallery image'}`,
              media,
            }),
          },
        }),
      ],
      validation: (rule) =>
        rule
          .max(CONTENT_LIMITS.caseStudyGalleryImages)
          .custom((items, context) =>
            !context.parent?.enabled || items?.some((item) => item.visible !== false)
              ? true
              : 'Add at least one visible image before enabling the gallery.',
          ),
    }),
  ],
});
