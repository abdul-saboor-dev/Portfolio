const IMAGE_RULES = Object.freeze({
  skillLogo: {
    minWidth: 64,
    minHeight: 64,
    maxBytes: 2_000_000,
    minRatio: 0.6,
    maxRatio: 1.7,
    alpha: true,
  },
  favicon: {
    minWidth: 32,
    minHeight: 32,
    maxBytes: 500_000,
    minRatio: 0.95,
    maxRatio: 1.05,
  },
  project: {
    minWidth: 640,
    minHeight: 360,
    maxBytes: 8_000_000,
    minRatio: 1.2,
    maxRatio: 2.5,
  },
  artwork: {
    minWidth: 600,
    minHeight: 600,
    maxBytes: 10_000_000,
    minRatio: 0.4,
    maxRatio: 1.8,
  },
  sharing: {
    minWidth: 1200,
    minHeight: 630,
    maxBytes: 5_000_000,
    minRatio: 1.7,
    maxRatio: 2.1,
  },
  sprite: {
    minWidth: 2048,
    minHeight: 1290,
    maxBytes: 10_000_000,
    exactWidth: 2048,
    exactHeight: 1290,
    alpha: true,
  },
});

export function checkImageMetadata(metadata, role) {
  const rule = IMAGE_RULES[role];
  if (!rule) throw new Error(`Unknown image role: ${role}`);
  if (!metadata || !Number.isFinite(metadata.width) || !Number.isFinite(metadata.height))
    return 'Image dimensions could not be verified.';
  if (!['image/png', 'image/webp', 'image/jpeg'].includes(metadata.mimeType))
    return 'Upload a PNG, WebP, or JPEG image.';
  if (role === 'skillLogo' && metadata.mimeType === 'image/jpeg')
    return 'Skill logos need transparency; upload PNG or WebP.';
  if (metadata.size > rule.maxBytes)
    return `Image must be smaller than ${Math.round(rule.maxBytes / 1_000_000)} MB.`;
  if (
    rule.exactWidth &&
    (metadata.width !== rule.exactWidth || metadata.height !== rule.exactHeight)
  )
    return `Sprite sheet must be exactly ${rule.exactWidth} × ${rule.exactHeight}px with 15 columns and 7 rows.`;
  if (metadata.width < rule.minWidth || metadata.height < rule.minHeight)
    return `Image must be at least ${rule.minWidth} × ${rule.minHeight}px.`;
  const ratio = metadata.width / metadata.height;
  if (
    (rule.minRatio && ratio < rule.minRatio) ||
    (rule.maxRatio && ratio > rule.maxRatio)
  )
    return 'Image aspect ratio does not fit this placement.';
  if (rule.alpha && (metadata.hasAlpha !== true || metadata.isOpaque !== false))
    return 'A transparent image is required for this placement.';
  return true;
}

export function validateImage(role) {
  return async (value, context) => {
    const ref = value?.asset?._ref;
    if (!ref) return true;
    const client = context.getClient({ apiVersion: '2026-11-16' });
    const asset = await client.fetch(
      '*[_id == $ref][0]{mimeType,size,"width":metadata.dimensions.width,"height":metadata.dimensions.height,"hasAlpha":metadata.hasAlpha,"isOpaque":metadata.isOpaque}',
      { ref },
    );
    return checkImageMetadata(asset, role);
  };
}

export async function validatePdf(value, context) {
  const ref = value?.asset?._ref;
  if (!ref) return true;
  const client = context.getClient({ apiVersion: '2026-11-16' });
  const asset = await client.fetch('*[_id == $ref][0]{mimeType,size}', { ref });
  if (asset?.mimeType !== 'application/pdf') return 'Upload a PDF document.';
  if (asset.size > 10_000_000) return 'CV PDF must be smaller than 10 MB.';
  return true;
}
