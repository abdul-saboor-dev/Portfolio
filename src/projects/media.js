export function displayImageUrl(source, width) {
  if (!source) return source;
  try {
    const url = new URL(source);
    if (url.hostname !== 'cdn.sanity.io' || !url.pathname.startsWith('/images/'))
      return source;
    url.searchParams.set('w', String(width));
    url.searchParams.set('fit', 'max');
    url.searchParams.set('auto', 'format');
    url.searchParams.set('q', '85');
    return url.href;
  } catch {
    return source;
  }
}
