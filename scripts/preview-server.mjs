import { createReadStream } from 'node:fs';
import { readFile, stat } from 'node:fs/promises';
import { createServer as createHttpServer } from 'node:http';
import { extname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createClient } from '@sanity/client';
import { loadEnv, createServer as createViteServer } from 'vite';
import { createPreviewSecurity } from './preview-security.mjs';
import { handlePreviewRoute } from './preview-routes.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const production = process.argv.includes('--production');
const env = {
  ...loadEnv(production ? 'production' : 'development', root, ''),
  ...process.env,
};
const port = Number(env.PORTFOLIO_PREVIEW_PORT || 4174);
const host = env.PORTFOLIO_PREVIEW_HOST || 'localhost';
const origin = env.PORTFOLIO_PREVIEW_ORIGIN || `http://${host}:${port}`;
const secret = env.SANITY_PREVIEW_SESSION_SECRET;
if (secret && secret.length < 32)
  throw new Error('SANITY_PREVIEW_SESSION_SECRET must be at least 32 characters.');
const token = env.SANITY_API_READ_TOKEN;
const projectId = env.SANITY_PROJECT_ID || env.VITE_SANITY_PROJECT_ID;
const dataset = env.SANITY_DATASET || env.VITE_SANITY_DATASET || 'production';
const apiVersion = env.SANITY_API_VERSION || env.VITE_SANITY_API_VERSION || '2026-11-16';
const studioUrl = env.SANITY_STUDIO_URL || 'http://localhost:3333';
const security = createPreviewSecurity({ secret, origin });
const mime = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.pdf': 'application/pdf',
};
const sanity =
  projectId && token
    ? createClient({
        projectId,
        dataset,
        apiVersion,
        token,
        useCdn: false,
        perspective: 'drafts',
        stega: { enabled: true, studioUrl },
      })
    : null;
const vite = production
  ? null
  : await createViteServer({ root, server: { middlewareMode: true }, appType: 'custom' });

function send(res, status, body = '', headers = {}) {
  res.writeHead(status, {
    'Cache-Control': 'private, no-store, max-age=0',
    'X-Content-Type-Options': 'nosniff',
    ...headers,
  });
  res.end(body);
}

async function serveIndex(req, res, preview) {
  let html = await readFile(
    resolve(root, production ? 'dist/index.html' : 'index.html'),
    'utf8',
  );
  if (vite) html = await vite.transformIndexHtml(req.url, html);
  if (preview)
    html = html.replace(
      '</head>',
      `<script>window.__PORTFOLIO_PREVIEW__=true;window.__PORTFOLIO_STUDIO_URL__=${JSON.stringify(studioUrl).replaceAll('<', '\\u003c')}</script></head>`,
    );
  send(res, 200, html, {
    'Content-Type': mime['.html'],
    'Content-Security-Policy': "frame-ancestors 'self' " + new URL(studioUrl).origin,
  });
}

async function serveStatic(req, res, pathname) {
  const target = resolve(root, 'dist', `.${pathname}`);
  const base = resolve(root, 'dist') + sep;
  if (!target.startsWith(base)) return send(res, 404);
  try {
    const info = await stat(target);
    if (!info.isFile()) return send(res, 404);
    res.writeHead(200, {
      'Content-Type': mime[extname(target)] || 'application/octet-stream',
      'X-Content-Type-Options': 'nosniff',
    });
    createReadStream(target).pipe(res);
  } catch {
    send(res, 404);
  }
}

const server = createHttpServer(async (req, res) => {
  try {
    const url = new URL(req.url, origin);
    if (url.origin !== origin || !['GET', 'HEAD'].includes(req.method))
      return send(res, 405);
    if (
      await handlePreviewRoute(req, res, {
        origin,
        studioUrl,
        security,
        sanity,
        secret,
      })
    )
      return;
    if (url.pathname === '/') return await serveIndex(req, res, security.hasSession(req));
    if (vite) return vite.middlewares(req, res, () => send(res, 404));
    return await serveStatic(req, res, url.pathname);
  } catch (error) {
    console.error('Preview request failed:', error);
    return send(res, 500, 'Preview request failed.');
  }
});

server.listen(port, host, () => console.log(`Portfolio preview listening on ${origin}`));
