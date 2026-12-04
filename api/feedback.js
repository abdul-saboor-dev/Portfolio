import { z } from 'zod';
import { insightsConfigured, saveFeedback } from '../scripts/insights-store.mjs';

const payload = z.strictObject({
  id: z.uuid(),
  rating: z.number().int().min(1).max(5),
  comment: z
    .string()
    .max(500)
    .refine((value) =>
      [...value].every((character) => {
        const code = character.charCodeAt(0);
        return code === 9 || code === 10 || code === 13 || (code >= 32 && code !== 127);
      }),
    ),
  theme: z.enum(['light', 'dark']),
});

function respond(res, status, message) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'private, no-store, max-age=0',
    'X-Content-Type-Options': 'nosniff',
  });
  res.end(JSON.stringify({ message }));
}

function deviceCategory(ua = '') {
  if (/mobile|iphone|android.*mobile/i.test(ua)) return 'mobile';
  if (/ipad|tablet|android/i.test(ua)) return 'tablet';
  return 'desktop';
}

export async function handleFeedback(req, res, options = {}) {
  const env = options.env || process.env;
  if (req.method !== 'POST') return respond(res, 405, 'Method not allowed');
  if (!insightsConfigured(env) || !env.INSIGHTS_RATE_SECRET)
    return respond(res, 503, 'Feedback is temporarily unavailable');
  const origin = env.PORTFOLIO_PREVIEW_ORIGIN;
  if (!origin || req.headers.origin !== origin)
    return respond(res, 403, 'Request origin is not allowed');
  if (!/^application\/json(?:\s*;|$)/i.test(req.headers['content-type'] || ''))
    return respond(res, 415, 'JSON is required');
  const raw = typeof req.body === 'string' ? req.body : JSON.stringify(req.body ?? '');
  if (Buffer.byteLength(raw) > 4096) return respond(res, 413, 'Request is too large');
  let body;
  try {
    body = JSON.parse(raw);
  } catch {
    return respond(res, 400, 'Invalid feedback');
  }
  const parsed = payload.safeParse(body);
  if (!parsed.success) return respond(res, 400, 'Invalid feedback');
  const data = parsed.data;
  const record = {
    id: data.id,
    rating: data.rating,
    comment: data.comment.trim(),
    theme: data.theme,
    device: deviceCategory(req.headers['user-agent']),
    status: 'new',
    createdAt: new Date().toISOString(),
  };
  try {
    const result = await saveFeedback(
      record,
      String(req.headers['x-forwarded-for'] || 'unknown')
        .split(',')[0]
        .trim(),
      { env, fetcher: options.fetcher },
    );
    if (result === 0) return respond(res, 429, 'Please wait before trying again');
    if (result !== 1 && result !== 2)
      throw new Error('Unexpected private storage result');
    return respond(res, 200, 'Feedback received');
  } catch {
    return respond(res, 503, 'Feedback is temporarily unavailable');
  }
}

export default handleFeedback;
