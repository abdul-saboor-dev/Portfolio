import { z } from 'zod';
import {
  dailyKey,
  feedbackIndexKey,
  feedbackItemKey,
  insightsConfigured,
  redis,
  redisPipeline,
} from '../scripts/insights-store.mjs';

const statusSchema = z.enum(['new', 'reviewed', 'archived']);
const idSchema = z.uuid();

function headers(origin, env, type = 'application/json; charset=utf-8') {
  return {
    'Content-Type': type,
    'Cache-Control': 'private, no-store, max-age=0',
    'X-Content-Type-Options': 'nosniff',
    Vary: 'Origin',
    ...(origin === env.SANITY_STUDIO_URL
      ? { 'Access-Control-Allow-Origin': origin }
      : {}),
  };
}

function send(res, status, data, origin, env) {
  res.writeHead(status, headers(origin, env));
  res.end(JSON.stringify(data));
}

async function authorize(req, env, fetcher) {
  const token = /^Bearer ([^\s]+)$/.exec(req.headers.authorization || '')?.[1];
  if (
    !token ||
    token.length > 2048 ||
    !env.SANITY_PROJECT_ID ||
    !env.INSIGHTS_ADMIN_EMAIL
  )
    return false;
  const response = await fetcher(
    `https://${env.SANITY_PROJECT_ID}.api.sanity.io/v2021-06-07/users/me`,
    {
      headers: { Authorization: `Bearer ${token}` },
      cache: 'no-store',
      signal: AbortSignal.timeout(5000),
    },
  );
  if (!response.ok) return false;
  const user = await response.json();
  return Boolean(
    user?.id &&
    typeof user.email === 'string' &&
    user.email.toLowerCase() === env.INSIGHTS_ADMIN_EMAIL.toLowerCase(),
  );
}

function daysFor(range) {
  const count =
    range === 'today'
      ? 1
      : range === '7'
        ? 7
        : range === '30'
          ? 30
          : range === '90'
            ? 90
            : range === 'all'
              ? 400
              : 0;
  if (!count) return null;
  const today = new Date();
  const days = [];
  for (let i = count - 1; i >= 0; i -= 1) {
    const date = new Date(
      Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate() - i),
    );
    days.push(date.toISOString().slice(0, 10));
  }
  return days;
}

function hashToObject(value) {
  const result = {};
  if (value && !Array.isArray(value) && typeof value === 'object') {
    for (const [key, entry] of Object.entries(value)) result[key] = Number(entry) || 0;
    return result;
  }
  for (let i = 0; i < (value?.length || 0); i += 2)
    result[value[i]] = Number(value[i + 1]) || 0;
  return result;
}

async function dailyReport(days, options) {
  const result = [];
  for (let start = 0; start < days.length; start += 90) {
    const group = days.slice(start, start + 90);
    const values = await redisPipeline(
      group.map((day) => ['HGETALL', dailyKey(day)]),
      options,
    );
    result.push(...group.map((day, index) => ({ day, ...hashToObject(values[index]) })));
  }
  const totals = {};
  for (const row of result) {
    for (const [key, value] of Object.entries(row)) {
      if (key !== 'day') totals[key] = (totals[key] || 0) + value;
    }
  }
  return { timezone: 'UTC', daily: result, totals };
}

async function feedbackList(options, limit = 250, firstDay = '') {
  const ids = await redis(['ZREVRANGE', feedbackIndexKey(), 0, limit - 1], options);
  if (!ids?.length) return [];
  const values = await redis(['MGET', ...ids.map(feedbackItemKey)], options);
  return (values || []).flatMap((raw) => {
    try {
      const item = raw ? JSON.parse(raw) : null;
      return item && item.createdAt?.slice(0, 10) >= firstDay ? [item] : [];
    } catch {
      return [];
    }
  });
}

const UPDATE_STATUS = `
local raw = redis.call('GET', KEYS[1])
if not raw then return 0 end
local item = cjson.decode(raw)
item.status = ARGV[1]
local ttl = redis.call('TTL', KEYS[1])
if ttl < 1 then return 0 end
redis.call('SET', KEYS[1], cjson.encode(item), 'EX', ttl)
return 1
`;

const DELETE_FEEDBACK = `
local raw = redis.call('GET', KEYS[1])
if not raw then return 0 end
local item = cjson.decode(raw)
local day = string.sub(item.createdAt, 1, 10)
local daily = ARGV[2] .. day
redis.call('HINCRBY', daily, 'feedback', -1)
redis.call('HINCRBY', daily, 'rating_' .. item.rating, -1)
redis.call('ZREM', KEYS[2], ARGV[1])
redis.call('DEL', KEYS[1])
return 1
`;

function csvCell(value) {
  const text = String(value ?? '');
  const safe = /^[\s]*[=+@-]/.test(text) ? `'${text}` : text;
  return `"${safe.replaceAll('"', '""')}"`;
}

function asCsv(rows, columns) {
  return [
    columns.join(','),
    ...rows.map((row) => columns.map((column) => csvCell(row[column])).join(',')),
  ].join('\r\n');
}

export async function handleInsights(req, res, options = {}) {
  const env = options.env || process.env;
  const fetcher = options.fetcher || fetch;
  const origin = req.headers.origin;
  if (!origin || origin !== env.SANITY_STUDIO_URL)
    return send(res, 403, { error: 'Forbidden' }, origin, env);
  if (req.method === 'OPTIONS') {
    res.writeHead(204, {
      ...headers(origin, env),
      'Access-Control-Allow-Methods': 'GET, PATCH, DELETE, OPTIONS',
      'Access-Control-Allow-Headers': 'Authorization, Content-Type',
    });
    return res.end();
  }
  if (!insightsConfigured(env))
    return send(res, 503, { error: 'Insights unavailable' }, origin, env);
  let allowed = false;
  try {
    allowed = await authorize(req, env, fetcher);
  } catch {
    /* Fail closed. */
  }
  if (!allowed) return send(res, 401, { error: 'Unauthorized' }, origin, env);
  const url = new URL(req.url || '/api/insights', env.PORTFOLIO_PREVIEW_ORIGIN);
  const store = { env, fetcher };
  try {
    if (req.method === 'GET') {
      const days = daysFor(url.searchParams.get('range') || '7');
      if (!days) return send(res, 400, { error: 'Invalid range' }, origin, env);
      const view = url.searchParams.get('view') || 'overview';
      if (view === 'feedback' || view === 'export-feedback') {
        const items = await feedbackList(
          store,
          view === 'export-feedback' ? 1000 : 250,
          days[0],
        );
        if (view === 'feedback') return send(res, 200, { items }, origin, env);
        const csv = asCsv(items, [
          'id',
          'createdAt',
          'rating',
          'comment',
          'device',
          'theme',
          'status',
        ]);
        res.writeHead(200, {
          ...headers(origin, env, 'text/csv; charset=utf-8'),
          'Content-Disposition': 'attachment; filename="portfolio-feedback.csv"',
          'Access-Control-Expose-Headers': 'Content-Disposition',
        });
        return res.end(csv);
      }
      if (view !== 'overview' && view !== 'export-analytics')
        return send(res, 400, { error: 'Invalid view' }, origin, env);
      const report = await dailyReport(days, store);
      if (view === 'overview') return send(res, 200, report, origin, env);
      const keys = [...new Set(report.daily.flatMap((row) => Object.keys(row)))]
        .filter((key) => key !== 'day')
        .sort();
      const csv = asCsv(report.daily, ['day', ...keys]);
      res.writeHead(200, {
        ...headers(origin, env, 'text/csv; charset=utf-8'),
        'Content-Disposition': 'attachment; filename="portfolio-insights.csv"',
        'Access-Control-Expose-Headers': 'Content-Disposition',
      });
      return res.end(csv);
    }
    if (req.method === 'PATCH' || req.method === 'DELETE') {
      const raw =
        typeof req.body === 'string' ? req.body : JSON.stringify(req.body ?? '');
      if (Buffer.byteLength(raw) > 1024)
        return send(res, 413, { error: 'Request too large' }, origin, env);
      let body;
      try {
        body = JSON.parse(raw);
      } catch {
        return send(res, 400, { error: 'Invalid request' }, origin, env);
      }
      const id = idSchema.safeParse(body?.id);
      if (!id.success) return send(res, 400, { error: 'Invalid request' }, origin, env);
      if (req.method === 'PATCH') {
        const status = statusSchema.safeParse(body?.status);
        if (!status.success)
          return send(res, 400, { error: 'Invalid status' }, origin, env);
        const result = await redis(
          ['EVAL', UPDATE_STATUS, 1, feedbackItemKey(id.data), status.data],
          store,
        );
        return send(res, result ? 200 : 404, { updated: Boolean(result) }, origin, env);
      }
      const result = await redis(
        [
          'EVAL',
          DELETE_FEEDBACK,
          2,
          feedbackItemKey(id.data),
          feedbackIndexKey(),
          id.data,
          'portfolio:insights:v1:daily:',
        ],
        store,
      );
      return send(res, result ? 200 : 404, { deleted: Boolean(result) }, origin, env);
    }
    return send(res, 405, { error: 'Method not allowed' }, origin, env);
  } catch {
    return send(res, 503, { error: 'Insights temporarily unavailable' }, origin, env);
  }
}

export default handleInsights;
