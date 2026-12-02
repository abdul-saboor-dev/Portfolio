// Keep only the cards that can enter the perspective field at this position.
// The closing card is the final logical position, independent of CMS records.
export function galleryWindow(recordCount, position, radius = 3) {
  const last = recordCount;
  const center = Math.max(0, Math.min(last, Math.floor(position)));
  const start = Math.max(0, center - radius);
  const end = Math.min(last, center + radius + 1);
  return Array.from({ length: end - start + 1 }, (_, offset) => start + offset);
}
