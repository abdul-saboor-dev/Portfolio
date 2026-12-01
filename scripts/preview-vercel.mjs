import { createClient } from '@sanity/client';
import { createPreviewSecurity } from './preview-security.mjs';
import { handlePreviewRoute } from './preview-routes.mjs';

let configured;

function getConfig() {
  if (configured) return configured;
  const origin = process.env.PORTFOLIO_PREVIEW_ORIGIN;
  const studioUrl = process.env.SANITY_STUDIO_URL;
  const secret = process.env.SANITY_PREVIEW_SESSION_SECRET;
  const token = process.env.SANITY_API_READ_TOKEN;
  const projectId = process.env.SANITY_PROJECT_ID || process.env.VITE_SANITY_PROJECT_ID;
  const dataset = process.env.SANITY_DATASET || process.env.VITE_SANITY_DATASET;
  const apiVersion =
    process.env.SANITY_API_VERSION || process.env.VITE_SANITY_API_VERSION;
  if (!origin || !studioUrl || !secret || secret.length < 32 || !token || !projectId)
    return null;
  const sanity = createClient({
    projectId,
    dataset: dataset || 'production',
    apiVersion: apiVersion || '2026-11-16',
    token,
    useCdn: false,
    perspective: 'drafts',
    stega: { enabled: true, studioUrl },
  });
  configured = {
    origin,
    studioUrl,
    secret,
    sanity,
    security: createPreviewSecurity({ secret, origin }),
    redirectRoot: '/preview',
  };
  return configured;
}

export function createHostedPreviewHandler(action) {
  return async (req, res) => {
    const config = getConfig();
    if (!config) {
      res.writeHead(503, {
        'Cache-Control': 'private, no-store, max-age=0',
        'X-Content-Type-Options': 'nosniff',
      });
      res.end('Draft preview is not configured.');
      return;
    }
    req.url = `/api/draft-mode/${action}${req.url?.includes('?') ? req.url.slice(req.url.indexOf('?')) : ''}`;
    await handlePreviewRoute(req, res, config);
  };
}
