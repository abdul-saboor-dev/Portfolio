import { z } from 'zod';
import { insightsConfigured, saveAnalytics } from '../scripts/insights-store.mjs';

const projectId = z
  .string()
  .min(1)
  .max(80)
  .regex(/^[A-Za-z0-9_-]+$/);
const section = z.enum([
  'home',
  'about',
  'education',
  'skills',
  'development',
  'creative',
  'contact',
]);
const action = z.enum([
  'view',
  'case_open',
  'details_open',
  'image_inspected',
  'live_click',
  'github_click',
  'milestone_25',
  'milestone_50',
  'milestone_75',
  'end_reached',
  'reading_seconds',
]);
const event = z.discriminatedUnion('type', [
  z.strictObject({ id: z.uuid(), type: z.literal('page_open') }),
  z.strictObject({ id: z.uuid(), type: z.literal('session_start') }),
  z.strictObject({ id: z.uuid(), type: z.literal('engaged') }),
  z.strictObject({
    id: z.uuid(),
    type: z.literal('active_seconds'),
    value: z.number().int().min(1).max(30),
  }),
  z.strictObject({ id: z.uuid(), type: z.literal('section_reach'), section }),
  z.strictObject({
    id: z.uuid(),
    type: z.literal('project'),
    discipline: z.enum(['development', 'creative']),
    projectId,
    action,
    value: z.number().int().min(1).max(30).optional(),
  }),
  z.strictObject({
    id: z.uuid(),
    type: z.literal('interaction'),
    action: z.enum([
      'cv_open',
      'cv_download',
      'email_click',
      'copy_email',
      'github_click',
      'linkedin_click',
      'instagram_click',
      'fullscreen',
      'theme_light',
      'theme_dark',
      'feedback_shown',
      'feedback_submitted',
    ]),
  }),
  z.strictObject({
    id: z.uuid(),
    type: z.literal('device'),
    category: z.enum(['desktop', 'tablet', 'mobile']),
  }),
]);
const payload = z.strictObject({
  sessionId: z.uuid(),
  events: z.array(event).min(1).max(20),
});

function reply(res, status) {
  res.writeHead(status, {
    'Cache-Control': 'private, no-store, max-age=0',
    'Content-Type': 'application/json; charset=utf-8',
    'X-Content-Type-Options': 'nosniff',
  });
  res.end(JSON.stringify({ accepted: status === 202 }));
}

function metric(item) {
  switch (item.type) {
    case 'page_open':
      return 'page_opens';
    case 'session_start':
      return 'session_starts';
    case 'engaged':
      return 'engaged_visits';
    case 'active_seconds':
      return 'active_seconds';
    case 'section_reach':
      return `section:${item.section}`;
    case 'project':
      return `project:${item.discipline}:${item.projectId}:${item.action}`;
    case 'interaction':
      return `interaction:${item.action}`;
    case 'device':
      return `device:${item.category}`;
    default:
      return null;
  }
}

export async function handleAnalytics(req, res, options = {}) {
  const env = options.env || process.env;
  if (req.method !== 'POST') return reply(res, 405);
  if (!insightsConfigured(env) || !env.INSIGHTS_RATE_SECRET) return reply(res, 503);
  if (req.headers.origin !== env.PORTFOLIO_PREVIEW_ORIGIN) return reply(res, 403);
  if (!/^application\/json(?:\s*;|$)/i.test(req.headers['content-type'] || ''))
    return reply(res, 415);
  if (/bot|crawler|spider|headless|playwright/i.test(req.headers['user-agent'] || '')) {
    res.writeHead(204, { 'Cache-Control': 'private, no-store, max-age=0' });
    return res.end();
  }
  const raw = typeof req.body === 'string' ? req.body : JSON.stringify(req.body ?? '');
  if (Buffer.byteLength(raw) > 8192) return reply(res, 413);
  let body;
  try {
    body = JSON.parse(raw);
  } catch {
    return reply(res, 400);
  }
  const parsed = payload.safeParse(body);
  if (!parsed.success) return reply(res, 400);
  try {
    const result = await saveAnalytics(
      parsed.data.sessionId,
      parsed.data.events.map((item) => ({
        id: item.id,
        field: metric(item),
        value: item.value || 1,
      })),
      String(req.headers['x-forwarded-for'] || 'unknown')
        .split(',')[0]
        .trim(),
      { env, fetcher: options.fetcher },
    );
    return reply(res, result === 1 ? 202 : 429);
  } catch {
    return reply(res, 503);
  }
}

export default handleAnalytics;
