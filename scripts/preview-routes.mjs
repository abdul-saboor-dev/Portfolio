import { validatePreviewUrl } from '@sanity/preview-url-secret';
import { PORTFOLIO_CONTENT_QUERY } from '../src/cms/queries.js';

const routePrefix = '/api/draft-mode/';

export async function handlePreviewRoute(
  req,
  res,
  { origin, studioUrl, security, sanity, secret, redirectRoot = '/' },
) {
  const url = new URL(req.url, origin);
  if (!url.pathname.startsWith(routePrefix)) return false;

  const send = (status, body = '', headers = {}) => {
    res.writeHead(status, {
      'Cache-Control': 'private, no-store, max-age=0',
      Vary: 'Cookie',
      'X-Content-Type-Options': 'nosniff',
      'X-Robots-Tag': 'noindex',
      ...headers,
    });
    res.end(req.method === 'HEAD' ? '' : body);
  };
  const respond = (status, body, headers) => {
    send(status, body, headers);
    return true;
  };

  if (url.origin !== origin || !['GET', 'HEAD'].includes(req.method)) {
    send(405);
    return true;
  }

  try {
    if (url.pathname === `${routePrefix}enable`) {
      if (!sanity || !secret) return respond(503, 'Draft preview is not configured.');
      const result = await validatePreviewUrl(sanity, url.href);
      if (
        !result.isValid ||
        (result.studioOrigin && result.studioOrigin !== new URL(studioUrl).origin)
      )
        return respond(401, 'Invalid preview URL.');
      return respond(307, '', {
        'Set-Cookie': security.cookie(
          security.issueSession(
            result.studioPreviewPerspective === 'published' ? 'published' : 'drafts',
          ),
        ),
        Location: redirectRoot,
      });
    }
    if (url.pathname === `${routePrefix}disable`) {
      return respond(307, '', {
        'Set-Cookie': security.cookie('', true),
        Location: '/',
      });
    }
    if (url.pathname === `${routePrefix}status`) {
      if (!security.sameOrigin(req)) return respond(403);
      const enabled = security.hasSession(req);
      return respond(
        200,
        JSON.stringify({ enabled, ...(enabled ? { studioUrl } : {}) }),
        {
          'Content-Type': 'application/json',
        },
      );
    }
    if (url.pathname === `${routePrefix}perspective`) {
      if (!security.sameOrigin(req)) return respond(403);
      const current = security.readSession(req);
      if (!current) return respond(401);
      const perspective = url.searchParams.get('perspective');
      if (!['drafts', 'published'].includes(perspective)) return respond(400);
      if (current.perspective === perspective) return respond(204);
      return respond(200, '', {
        'Set-Cookie': security.cookie(security.issueSession(perspective)),
      });
    }
    if (url.pathname === `${routePrefix}content`) {
      if (!security.sameOrigin(req) || !security.hasSession(req)) return respond(401);
      if (!sanity) return respond(503);
      const perspective = security.readSession(req).perspective;
      const content = await sanity
        .withConfig({ perspective, stega: { enabled: perspective === 'drafts' } })
        .fetch(PORTFOLIO_CONTENT_QUERY, {}, { cache: 'no-store' });
      return respond(200, JSON.stringify(content), {
        'Content-Type': 'application/json',
      });
    }
    return respond(404);
  } catch {
    return respond(500, 'Preview request failed.');
  }
}
