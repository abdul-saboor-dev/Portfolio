const ratio = (image) => image.width / image.height;

function costFor(items, width, height, available, target, minimum) {
  const heightCost = ((height - target) / target) ** 2;
  const smallCost = items.reduce((sum, item) => {
    const useful = Math.min(minimum, item.image.width);
    return sum + (item.width < useful ? 12 * ((useful - item.width) / useful) ** 2 : 0);
  }, 0);
  const upscaleCost = items.reduce(
    (sum, item) =>
      sum +
      (item.width > item.image.width * 1.6
        ? (item.width / (item.image.width * 1.6) - 1) ** 2
        : 0),
    0,
  );
  return (
    heightCost +
    smallCost +
    upscaleCost +
    0.16 * ((available - width) / available) ** 2 +
    0.08
  );
}

function rowCandidate(images, start, count, available, gap, target, maximum, minimum) {
  const group = images.slice(start, start + count);
  const naturalHeight =
    (available - gap * (count - 1)) / group.reduce((sum, item) => sum + ratio(item), 0);
  const height = Math.min(
    maximum,
    naturalHeight,
    ...group.map((image) => image.height * 1.6),
  );
  const items = group.map((image, offset) => ({
    index: start + offset,
    image,
    width: height * ratio(image),
    height,
  }));
  const width = items.reduce((sum, item) => sum + item.width, gap * (count - 1));
  const featuredPenalty = count > 1 && group.some((item) => item.featured) ? 0.15 : 0;
  return {
    type: 'row',
    items,
    height,
    width,
    cost: costFor(items, width, height, available, target, minimum) + featuredPenalty,
  };
}

function stackCandidate(images, start, available, gap, target, maximum, minimum) {
  const group = images.slice(start, start + 3);
  if (group.length !== 3) return null;
  const portraitOffset = ratio(group[0]) < 0.7 ? 0 : ratio(group[2]) < 0.7 ? 2 : -1;
  if (portraitOffset < 0) return null;
  const landscapeOffsets = [0, 1, 2].filter((index) => index !== portraitOffset);
  if (landscapeOffsets.some((index) => ratio(group[index]) < 1)) return null;
  const portrait = group[portraitOffset];
  const [upper, lower] = landscapeOffsets.map((index) => group[index]);
  const reciprocal = 1 / ratio(upper) + 1 / ratio(lower);
  const rightWidth =
    (available - gap - ratio(portrait) * gap) / (1 + ratio(portrait) * reciprocal);
  const naturalHeight = rightWidth * reciprocal + gap;
  const height = Math.min(
    naturalHeight,
    maximum,
    portrait.height * 1.6,
    Math.min(upper.width, lower.width) * 1.6 * reciprocal + gap,
  );
  const stackWidth = (height - gap) / reciprocal;
  const portraitWidth = height * ratio(portrait);
  const width = portraitWidth + gap + stackWidth;
  const items = group.map((image, offset) => ({
    index: start + offset,
    image,
    width: offset === portraitOffset ? portraitWidth : stackWidth,
    height: offset === portraitOffset ? height : stackWidth / ratio(image),
  }));
  return {
    type: 'stack',
    portraitOffset,
    items,
    width,
    height,
    cost: costFor(items, width, height, available, target * 1.55, minimum) + 0.08,
  };
}

export function calculateBentoLayout(images, availableWidth, gap = 16) {
  if (!images.length || availableWidth <= 0) return [];
  const mobile = availableWidth < 600;
  const target = mobile
    ? Math.min(260, availableWidth * 0.62)
    : availableWidth < 900
      ? 280
      : 340;
  const maximum = mobile ? 450 : availableWidth < 900 ? 560 : 700;
  const minimum = mobile ? 112 : 190;
  const maxPerRow = mobile ? 2 : 3;
  const best = Array(images.length + 1).fill(null);
  best[images.length] = { cost: 0, rows: [] };
  for (let index = images.length - 1; index >= 0; index -= 1) {
    const choices = [];
    for (let count = 1; count <= Math.min(maxPerRow, images.length - index); count += 1)
      choices.push(
        rowCandidate(images, index, count, availableWidth, gap, target, maximum, minimum),
      );
    if (!mobile) {
      const stacked = stackCandidate(
        images,
        index,
        availableWidth,
        gap,
        target,
        maximum,
        minimum,
      );
      if (stacked) choices.push(stacked);
    }
    for (const choice of choices) {
      const next = best[index + choice.items.length];
      const cost = choice.cost + next.cost;
      if (!best[index] || cost < best[index].cost)
        best[index] = { cost, rows: [choice, ...next.rows] };
    }
  }
  return best[0].rows;
}
