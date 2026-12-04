import assert from 'node:assert/strict';
import test from 'node:test';
import { handleFeedback } from '../../api/feedback.js';

const env = {
  PORTFOLIO_PREVIEW_ORIGIN: 'https://portfolio.example',
  KV_REST_API_URL: 'https://private-redis.example',
  KV_REST_API_TOKEN: 'server-only-token',
  INSIGHTS_RATE_SECRET: 'a-secret-with-at-least-thirty-two-characters',
};
const valid = {
  id: '16c8e31e-bf75-407b-b67d-eae1d7fd97ee',
  rating: 4,
  comment: 'Thoughtful portfolio.',
  theme: 'dark',
};

async function request(body = valid, overrides = {}) {
  let status;
  let responseBody;
  let command;
  await handleFeedback(
    {
      method: overrides.method || 'POST',
      body,
      headers: {
        origin: overrides.origin || env.PORTFOLIO_PREVIEW_ORIGIN,
        'content-type': overrides.contentType || 'application/json',
        'x-forwarded-for': '192.0.2.1',
        'user-agent': 'Mozilla/5.0 (iPhone)',
      },
    },
    {
      writeHead(code) {
        status = code;
      },
      end(value) {
        responseBody = JSON.parse(value);
      },
    },
    {
      env: overrides.env || env,
      fetcher: async (_url, options) => {
        command = JSON.parse(options.body);
        return { ok: true, json: async () => ({ result: overrides.result ?? 1 }) };
      },
    },
  );
  return { status, responseBody, command };
}

test('feedback accepts a valid rating and keeps the private record server-side', async () => {
  const result = await request();
  assert.equal(result.status, 200);
  assert.equal(result.command[0], 'EVAL');
  const record = JSON.parse(result.command.at(-4));
  assert.equal(record.comment, valid.comment);
  assert.equal(record.device, 'mobile');
  assert.equal(record.status, 'new');
  assert.equal(record.ip, undefined);
  assert.equal(record.userAgent, undefined);
  assert.ok(!JSON.stringify(result.responseBody).includes(valid.comment));
});

test('feedback rejects cross-origin, malformed, oversized, and unknown fields', async () => {
  assert.equal((await request(valid, { origin: 'https://other.example' })).status, 403);
  assert.equal((await request({ ...valid, rating: 0 })).status, 400);
  assert.equal((await request({ ...valid, extra: 'unexpected' })).status, 400);
  assert.equal((await request({ ...valid, comment: 'x'.repeat(5000) })).status, 413);
  assert.equal((await request('not-json')).status, 400);
  assert.equal((await request(valid, { method: 'GET' })).status, 405);
});

test('feedback rate limits, accepts idempotent retries, and fails closed without storage', async () => {
  assert.equal((await request(valid, { result: 0 })).status, 429);
  assert.equal((await request(valid, { result: 2 })).status, 200);
  assert.equal(
    (await request(valid, { env: { ...env, KV_REST_API_TOKEN: '' } })).status,
    503,
  );
  assert.equal(
    (await request(valid, { env: { ...env, INSIGHTS_RATE_SECRET: '' } })).status,
    503,
  );
});
