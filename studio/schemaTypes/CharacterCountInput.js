import { createElement } from 'react';
import { Stack, Text } from '@sanity/ui';

export default function CharacterCountInput(props) {
  const maximum = props.schemaType.options?.characterLimit;
  const length = typeof props.value === 'string' ? props.value.length : 0;
  return createElement(
    Stack,
    { space: 2 },
    props.renderDefault(props),
    createElement(Text, { size: 1, muted: true }, `${length} / ${maximum} characters`),
  );
}
