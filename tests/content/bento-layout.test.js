import assert from 'node:assert/strict';
import test from 'node:test';
import { calculateBentoLayout } from '../../src/projects/bentoLayout.js';

const samples = [
  { width: 1353, height: 599 },
  { width: 1353, height: 599 },
  { width: 830, height: 623 },
  { width: 797, height: 600 },
  { width: 203, height: 599 },
  { width: 640, height: 640 },
  { width: 400, height: 950 },
  { width: 1600, height: 900 },
  { width: 380, height: 820 },
  { width: 800, height: 450 },
].map((image, index) => ({ ...image, _key: `image-${index}` }));

for (const width of [320, 375, 600, 768, 1200, 1600]) {
  test(`bento arrangement preserves every image ratio and order at ${width}px`, () => {
    for (let count = 0; count <= 10; count += 1) {
      const rows = calculateBentoLayout(samples.slice(0, count), width);
      const items = rows.flatMap((row) => row.items);
      assert.deepEqual(
        items.map((item) => item.index),
        Array.from({ length: count }, (_, index) => index),
      );
      for (const row of rows) {
        assert.ok(row.width <= width + 1);
        for (const item of row.items) {
          assert.ok(
            Math.abs(item.width / item.height - item.image.width / item.image.height) <
              0.001,
          );
          assert.ok(item.width <= item.image.width * 1.601);
        }
      }
    }
  });
}

test('a narrow screenshot can form a balanced stack without losing its aspect ratio', () => {
  const rows = calculateBentoLayout([samples[2], samples[3], samples[4]], 1200);
  assert.equal(rows.length, 1);
  assert.equal(rows[0].type, 'stack');
  assert.equal(rows[0].portraitOffset, 2);
});
