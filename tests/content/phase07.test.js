import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createPreviewSecurity } from '../../scripts/preview-security.mjs';
import { checkImageMetadata } from '../../studio/schemaTypes/assetValidation.js';
import { validatePortfolioContent, FALLBACK_CONTENT } from '../../src/cms/validation.js';

test('editorial limits reject content that would break the approved layouts', () => {
  const profile = { ...FALLBACK_CONTENT.profile, fullName: 'x'.repeat(31) };
  const contact = { ...FALLBACK_CONTENT.contact, headline: 'x'.repeat(41) };
  const result = validatePortfolioContent({ profile, contact });
  assert.equal(result.content.profile, FALLBACK_CONTENT.profile);
  assert.equal(result.content.contact, FALLBACK_CONTENT.contact);
  assert.deepEqual(
    result.issues.map(({ path }) => path),
    ['profile', 'contact'],
  );
});

test('frontend rejects duplicate editorial entries and unsafe asset URLs', () => {
  const duplicateTaglines = {
    ...FALLBACK_CONTENT.profile,
    taglines: [
      ...FALLBACK_CONTENT.profile.taglines.slice(0, 5),
      FALLBACK_CONTENT.profile.taglines[0],
    ],
  };
  const duplicateSocials = {
    ...FALLBACK_CONTENT.contact,
    socialLinks: [
      ...FALLBACK_CONTENT.contact.socialLinks,
      { ...FALLBACK_CONTENT.contact.socialLinks[0], order: 3 },
    ],
  };
  const result = validatePortfolioContent({
    profile: duplicateTaglines,
    contact: duplicateSocials,
    skills: [{ ...FALLBACK_CONTENT.skills[0], logoUrl: 'javascript:alert(1)' }],
  });
  assert.deepEqual(
    result.issues.map((issue) => issue.path),
    ['profile', 'skills', 'contact'],
  );
});

test('asset rules reject wrong dimensions, formats, and missing transparency', () => {
  assert.equal(
    checkImageMetadata(
      {
        mimeType: 'image/png',
        size: 100_000,
        width: 128,
        height: 128,
        hasAlpha: true,
        isOpaque: false,
      },
      'skillLogo',
    ),
    true,
  );
  assert.match(
    checkImageMetadata(
      { mimeType: 'image/jpeg', size: 100_000, width: 128, height: 128 },
      'skillLogo',
    ),
    /transparency/,
  );
  assert.match(
    checkImageMetadata(
      { mimeType: 'image/png', size: 100_000, width: 48, height: 48 },
      'skillLogo',
    ),
    /at least/,
  );
  assert.match(
    checkImageMetadata(
      { mimeType: 'image/png', size: 100_000, width: 2048, height: 1280, hasAlpha: true },
      'sprite',
    ),
    /exactly/,
  );
});

test('preview sessions reject tampering and cross-origin content requests', () => {
  const security = createPreviewSecurity({
    secret: 'test-secret-longer-than-32-characters',
    origin: 'https://preview.example.com',
  });
  const issued = security.issueSession();
  assert.equal(
    security.hasSession({ headers: { cookie: `portfolio_preview=${issued}` } }),
    true,
  );
  assert.equal(
    security.hasSession({ headers: { cookie: `portfolio_preview=${issued}x` } }),
    false,
  );
  assert.equal(security.hasSession({ headers: {} }), false);
  assert.equal(
    security.sameOrigin({ headers: { origin: 'https://evil.example.com' } }),
    false,
  );
  assert.equal(
    security.sameOrigin({
      headers: { origin: 'https://preview.example.com', 'sec-fetch-site': 'same-origin' },
    }),
    true,
  );
  assert.match(security.cookie(issued), /HttpOnly; Secure; SameSite=None/);
});
