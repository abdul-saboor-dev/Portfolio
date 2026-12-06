import assert from 'node:assert/strict';
import test from 'node:test';
import { handleInsights } from '../../api/insights.js';

const env = {
  PORTFOLIO_PREVIEW_ORIGIN: 'https://portfolio.example',
  SANITY_STUDIO_URL: 'https://portfolio.sanity.studio',
  SANITY_PROJECT_ID: 'example',
  INSIGHTS_ADMIN_EMAIL: 'owner@example.com',
  KV_REST_API_URL: 'https://private-redis.example',
  KV_REST_API_TOKEN: 'server-only-token',
};
const item = {
  id: '16c8e31e-bf75-407b-b67d-eae1d7fd97ee',
  rating: 5,
  comment: '=1+1',
  status: 'new',
  theme: 'dark',
  device: 'mobile',
  createdAt: new Date().toISOString(),
};

async function request({
  method = 'GET',
  path = '?view=feedback',
  origin = env.SANITY_STUDIO_URL,
  token = 'valid',
  body,
  email = env.INSIGHTS_ADMIN_EMAIL,
} = {}) {
  let status;
  let data = '';
  let responseHeaders;
  await handleInsights(
    {
      method,
      url: `/api/insights${path}`,
      headers: { origin, authorization: token ? `Bearer ${token}` : '' },
      body,
    },
    {
      writeHead(code, headers) {
        status = code;
        responseHeaders = headers;
      },
      end(value = '') {
        data = value;
      },
    },
    {
      env,
      fetcher: async (url, options) => {
        if (url.includes('/users/me'))
          return { ok: true, json: async () => ({ id: 'user-id', email }) };
        if (url.endsWith('/pipeline'))
          return {
            ok: true,
            json: async () => [{ result: ['page_opens', '2', 'visits', '1'] }],
          };
        const command = JSON.parse(options.body);
        if (command[0] === 'ZREVRANGE')
          return { ok: true, json: async () => ({ result: [item.id] }) };
        if (command[0] === 'MGET')
          return { ok: true, json: async () => ({ result: [JSON.stringify(item)] }) };
        return { ok: true, json: async () => ({ result: 1 }) };
      },
    },
  );
  return { status, data, headers: responseHeaders };
}

test('private feedback requires Studio origin and the configured Sanity owner', async () => {
  assert.equal((await request({ origin: 'https://attacker.example' })).status, 403);
  assert.equal((await request({ token: '' })).status, 401);
  assert.equal((await request({ email: 'other@example.com' })).status, 401);
  const result = await request();
  assert.equal(result.status, 200);
  assert.equal(JSON.parse(result.data).items[0].comment, '=1+1');
  assert.equal(result.headers['Cache-Control'], 'private, no-store, max-age=0');
});

test('feedback CSV neutralizes spreadsheet formulas', async () => {
  const result = await request({ path: '?view=export-feedback&range=today' });
  assert.equal(result.status, 200);
  assert.match(result.data, /"'=1\+1"/);
});

test('moderation rejects invalid statuses and unauthorized writes', async () => {
  assert.equal(
    (
      await request({
        method: 'PATCH',
        token: '',
        body: { id: item.id, status: 'archived' },
      })
    ).status,
    401,
  );
  assert.equal(
    (await request({ method: 'PATCH', body: { id: item.id, status: 'public' } })).status,
    400,
  );
  assert.equal(
    (await request({ method: 'PATCH', body: { id: item.id, status: 'reviewed' } }))
      .status,
    200,
  );
});
