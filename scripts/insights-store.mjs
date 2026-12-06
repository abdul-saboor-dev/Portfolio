import { createHmac } from 'node:crypto';

const PREFIX = 'portfolio:insights:v1';

export function insightsConfigured(env = process.env) {
  return Boolean(env.KV_REST_API_URL && env.KV_REST_API_TOKEN);
}

export async function redis(command, { env = process.env, fetcher = fetch } = {}) {
  if (!insightsConfigured(env)) throw new Error('Private storage is unavailable');
  const response = await fetcher(env.KV_REST_API_URL, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${env.KV_REST_API_TOKEN}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(command),
    signal: AbortSignal.timeout(5000),
  });
  if (!response.ok) throw new Error('Private storage request failed');
  const result = await response.json();
  if ('error' in result) throw new Error('Private storage command failed');
  return result.result;
}

export async function redisPipeline(
  commands,
  { env = process.env, fetcher = fetch } = {},
) {
  if (!insightsConfigured(env)) throw new Error('Private storage is unavailable');
  if (!commands.length) return [];
  const response = await fetcher(`${env.KV_REST_API_URL}/pipeline`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${env.KV_REST_API_TOKEN}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(commands),
    signal: AbortSignal.timeout(10000),
  });
  if (!response.ok) throw new Error('Private storage request failed');
  const results = await response.json();
  if (!Array.isArray(results) || results.some((item) => 'error' in item))
    throw new Error('Private storage command failed');
  return results.map((item) => item.result);
}

export function dailyKey(day) {
  return `${PREFIX}:daily:${day}`;
}

export function feedbackItemKey(id) {
  return `${PREFIX}:feedback:item:${id}`;
}

export function feedbackIndexKey() {
  return `${PREFIX}:feedback:index`;
}

export function rateKey(ip, secret) {
  const digest = createHmac('sha256', secret)
    .update(`portfolio-feedback-v1:${ip}`)
    .digest('hex');
  return `${PREFIX}:feedback:rate:${digest}`;
}

export function feedbackKeys({ id, day, ip, secret }) {
  return [
    rateKey(ip, secret),
    `${PREFIX}:feedback:item:${id}`,
    `${PREFIX}:feedback:index`,
    `${PREFIX}:daily:${day}`,
  ];
}

export const FEEDBACK_SCRIPT = `
if redis.call('EXISTS', KEYS[2]) == 1 then return 2 end
local count = redis.call('INCR', KEYS[1])
if count == 1 then redis.call('EXPIRE', KEYS[1], 600) end
if count > 3 then return 0 end
redis.call('SET', KEYS[2], ARGV[1], 'EX', 31536000)
redis.call('ZADD', KEYS[3], ARGV[2], ARGV[3])
redis.call('ZREMRANGEBYSCORE', KEYS[3], '-inf', ARGV[5])
redis.call('HINCRBY', KEYS[4], 'feedback', 1)
redis.call('HINCRBY', KEYS[4], 'rating_' .. ARGV[4], 1)
redis.call('EXPIRE', KEYS[4], 34560000)
return 1
`;

export async function saveFeedback(record, ip, options = {}) {
  const env = options.env || process.env;
  const secret = env.INSIGHTS_RATE_SECRET;
  if (!secret || secret.length < 32)
    throw new Error('Feedback rate limit is unavailable');
  const day = record.createdAt.slice(0, 10);
  const keys = feedbackKeys({ id: record.id, day, ip, secret });
  const result = await redis(
    [
      'EVAL',
      FEEDBACK_SCRIPT,
      4,
      ...keys,
      JSON.stringify(record),
      String(Date.parse(record.createdAt)),
      record.id,
      String(record.rating),
      String(Date.now() - 31536000000),
    ],
    options,
  );
  return Number(result);
}

export const ANALYTICS_SCRIPT = `
local rate = redis.call('INCRBY', KEYS[2], #ARGV / 2)
if rate == #ARGV / 2 then redis.call('EXPIRE', KEYS[2], 600) end
if rate > 120 then return 0 end
for i = 1, #ARGV, 2 do
  local eventKey = KEYS[4 + (i + 1) / 2]
  if redis.call('SET', eventKey, '1', 'NX', 'EX', 172800) then
    local field = ARGV[i]
    local value = tonumber(ARGV[i + 1])
    if field == 'page_opens' or field == 'session_starts' then
      if redis.call('SET', KEYS[3], KEYS[1], 'NX', 'EX', 1800) then
        redis.call('HINCRBY', KEYS[1], 'visits', 1)
      end
      if field == 'page_opens' then redis.call('HINCRBY', KEYS[1], 'page_opens', 1) end
    elseif field == 'engaged_visits' then
      if redis.call('SET', KEYS[4], '1', 'NX', 'EX', 1800) then
        local homeDay = redis.call('GET', KEYS[3]) or KEYS[1]
        redis.call('HINCRBY', homeDay, 'engaged_visits', 1)
        redis.call('EXPIRE', homeDay, 34560000)
      end
    else
      redis.call('HINCRBY', KEYS[1], field, value)
    end
  end
end
redis.call('EXPIRE', KEYS[1], 34560000)
redis.call('EXPIRE', KEYS[3], 1800)
redis.call('EXPIRE', KEYS[4], 1800)
return 1
`;

export async function saveAnalytics(sessionId, events, ip, options = {}) {
  const env = options.env || process.env;
  const secret = env.INSIGHTS_RATE_SECRET;
  if (!secret || secret.length < 32)
    throw new Error('Analytics rate limit is unavailable');
  const day = new Date().toISOString().slice(0, 10);
  const base = `${PREFIX}:daily:${day}`;
  const digest = createHmac('sha256', secret).update(`analytics:${ip}`).digest('hex');
  const keys = [
    base,
    `${PREFIX}:analytics:rate:${digest}`,
    `${PREFIX}:session:${sessionId}`,
    `${PREFIX}:engaged:${sessionId}`,
    ...events.map((event) =>
      event.field.startsWith('section:') || event.field.startsWith('device:')
        ? `${PREFIX}:session:${sessionId}:${event.field}`
        : `${PREFIX}:event:${event.id}`,
    ),
  ];
  return Number(
    await redis(
      [
        'EVAL',
        ANALYTICS_SCRIPT,
        keys.length,
        ...keys,
        ...events.flatMap((event) => [event.field, String(event.value)]),
      ],
      options,
    ),
  );
}
