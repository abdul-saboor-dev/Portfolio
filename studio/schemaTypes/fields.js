import { defineArrayMember, defineField } from 'sanity';
import { CONTENT_LIMITS, isCleanEditorialText } from '@portfolio/content-model';
import CharacterCountInput from './CharacterCountInput.js';

export function editorialTextField({
  name,
  title,
  maximum,
  rows,
  description,
  initialValue,
  required = true,
  allowLineBreaks = false,
  maxLines,
}) {
  return defineField({
    name,
    title,
    type: rows ? 'text' : 'string',
    ...(rows ? { rows } : {}),
    description: `${description ? `${description} ` : ''}${maximum} characters maximum.`,
    ...(initialValue === undefined ? {} : { initialValue }),
    options: { characterLimit: maximum },
    components: { input: CharacterCountInput },
    validation: (rule) =>
      rule.custom((value) => {
        if (!value && !required) return true;
        if (typeof value !== 'string' || !value.trim())
          return 'Enter text before publishing.';
        if (value !== value.trim()) return 'Remove leading or trailing spaces.';
        if (value.length > maximum) return `Use ${maximum} characters or fewer.`;
        if (!isCleanEditorialText(value, { multiline: allowLineBreaks }))
          return 'Markup, unsupported line breaks, and control characters are not supported.';
        if (maxLines && value.split('\n').length > maxLines)
          return `Use no more than ${maxLines} lines.`;
        return true;
      }),
  });
}

export const orderField = defineField({
  name: 'order',
  title: 'Display order',
  type: 'number',
  description: 'Lower numbers appear first.',
  initialValue: 0,
  validation: (rule) => rule.required().integer().min(0),
});

export function requiredUrlField({ name, title, description }) {
  return defineField({
    name,
    title,
    type: 'url',
    description,
    validation: (rule) => rule.required().uri({ scheme: ['http', 'https'] }),
  });
}

export function technologyReferencesField({ name, title }) {
  return defineField({
    name,
    title,
    type: 'array',
    description:
      'Choose and reorder records from the Skills Library. Hidden portfolio skills remain available here.',
    of: [
      defineArrayMember({
        type: 'reference',
        to: [{ type: 'skill' }],
        options: { filter: '!(_id in path("drafts.**"))' },
      }),
    ],
    validation: (rule) =>
      rule.max(CONTENT_LIMITS.projectTechnologies).custom((items) => {
        if (!items) return true;
        const references = items.map((item) => item?._ref);
        return references.every(Boolean) && new Set(references).size === references.length
          ? true
          : 'Choose each published technology only once.';
      }),
  });
}
