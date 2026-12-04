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
    ],
    options,
  );
  return Number(result);
}
