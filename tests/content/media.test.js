import assert from 'node:assert/strict';
import test from 'node:test';
import { displayImageUrl } from '../../src/projects/media.js';

test('project media uses bounded Sanity variants without changing local assets', () => {
  const source = 'https://cdn.sanity.io/images/6878z4nx/production/example-2400x1600.png';
  const variant = new URL(displayImageUrl(source, 1200));
  assert.equal(variant.searchParams.get('w'), '1200');
  assert.equal(variant.searchParams.get('fit'), 'max');
  assert.equal(variant.searchParams.get('auto'), 'format');
  assert.equal(
    displayImageUrl('/projects/dae2uni-desktop.png', 1200),
    '/projects/dae2uni-desktop.png',
  );
});
