import assert from 'node:assert/strict';
import test from 'node:test';
import { handleAnalytics } from '../../api/analytics.js';

const env = {
  PORTFOLIO_PREVIEW_ORIGIN: 'https://portfolio.example',
  KV_REST_API_URL: 'https://private-redis.example',
  KV_REST_API_TOKEN: 'server-only-token',
  INSIGHTS_RATE_SECRET: 'a-secret-with-at-least-thirty-two-characters',
};
const body = {
  sessionId: '16c8e31e-bf75-407b-b67d-eae1d7fd97ee',
  events: [
    { id: '46a2fbf7-1e28-4429-bd11-4e9b194c30f3', type: 'page_open' },
    {
      id: '9ce3b6f4-ae5f-4e58-a7e6-009a7a89da70',
      type: 'section_reach',
      section: 'skills',
    },
  ],
};

async function request(input = body, overrides = {}) {
  let status;
  let command;
  await handleAnalytics(
    {
      method: overrides.method || 'POST',
      body: input,
      headers: {
        origin: overrides.origin || env.PORTFOLIO_PREVIEW_ORIGIN,
        'content-type': overrides.contentType || 'application/json',
        'user-agent': overrides.userAgent || 'Mozilla/5.0',
        'x-forwarded-for': '192.0.2.1',
      },
    },
    {
      writeHead(code) {
        status = code;
      },
      end() {},
    },
    {
      env,
      fetcher: async (_url, options) => {
        command = JSON.parse(options.body);
        return { ok: true, json: async () => ({ result: overrides.result ?? 1 }) };
      },
    },
  );
  return { status, command };
}

test('analytics maps a limited event vocabulary to private aggregate fields', async () => {
  const { status, command } = await request();
  assert.equal(status, 202);
  assert.equal(command[0], 'EVAL');
  assert.ok(command.includes('page_opens'));
  assert.ok(command.includes('section:skills'));
  assert.ok(!JSON.stringify(command).includes('192.0.2.1'));
});

test('analytics rejects untrusted origins, arbitrary payloads and oversized batches', async () => {
  assert.equal((await request(body, { origin: 'https://other.example' })).status, 403);
  assert.equal(
    (
      await request({
        ...body,
        events: [{ id: body.events[0].id, type: 'private_data' }],
      })
    ).status,
    400,
  );
  assert.equal((await request({ ...body, extra: true })).status, 400);
  assert.equal(
    (await request({ ...body, events: Array(21).fill(body.events[0]) })).status,
    400,
  );
  assert.equal((await request(body, { method: 'GET' })).status, 405);
  assert.equal((await request(body, { userAgent: 'SomeCrawlerBot' })).status, 204);
  assert.equal((await request(body, { result: 0 })).status, 429);
});
