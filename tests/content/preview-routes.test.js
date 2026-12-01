import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createPreviewSecurity } from '../../scripts/preview-security.mjs';
import { handlePreviewRoute } from '../../scripts/preview-routes.mjs';

const origin = 'https://portfolio.example.test';
const studioUrl = 'https://portfolio-studio.sanity.studio';
const security = createPreviewSecurity({ secret: 's'.repeat(48), origin });

async function request(path, { cookie, originHeader = origin, sanity = null } = {}) {
  const req = {
    method: 'GET',
    url: path,
    headers: {
      origin: originHeader,
      'sec-fetch-site': 'same-origin',
      ...(cookie ? { cookie } : {}),
    },
  };
  const response = {
    status: 0,
    headers: {},
    body: '',
    writeHead(status, headers) {
      this.status = status;
      this.headers = headers;
    },
    end(body) {
      this.body = body;
    },
  };
  const handled = await handlePreviewRoute(req, response, {
    origin,
    studioUrl,
    security,
    sanity,
    secret: 's'.repeat(48),
    redirectRoot: '/preview',
  });
  assert.equal(handled, true);
  assert.match(response.headers['Cache-Control'], /no-store/);
  return response;
}

test('draft content requires a signed session and same-origin request', async () => {
  assert.equal((await request('/api/draft-mode/content')).status, 401);
  assert.equal(
    (await request('/api/draft-mode/content', { cookie: 'portfolio_preview=invalid' }))
      .status,
    401,
  );
  const cookie = `portfolio_preview=${security.issueSession()}`;
  assert.equal(
    (
      await request('/api/draft-mode/content', {
        cookie,
        originHeader: 'https://evil.test',
      })
    ).status,
    401,
  );
});

test('authenticated draft responses stay private and use restricted queries', async () => {
  let selectedPerspective;
  let selectedQuery;
  const sanity = {
    withConfig(config) {
      selectedPerspective = config.perspective;
      return {
        async fetch(query) {
          selectedQuery = query;
          return { profile: { fullName: 'Preview' } };
        },
      };
    },
  };
  const cookie = `portfolio_preview=${security.issueSession('drafts')}`;
  const response = await request('/api/draft-mode/content', { cookie, sanity });
  assert.equal(response.status, 200);
  assert.equal(selectedPerspective, 'drafts');
  assert.match(selectedQuery, /profile/);
  assert.deepEqual(JSON.parse(response.body), { profile: { fullName: 'Preview' } });
  assert.equal(response.headers.Vary, 'Cookie');
});

test('status reveals no draft content and perspective accepts only known values', async () => {
  assert.deepEqual(JSON.parse((await request('/api/draft-mode/status')).body), {
    enabled: false,
  });
  const cookie = `portfolio_preview=${security.issueSession()}`;
  assert.deepEqual(
    JSON.parse((await request('/api/draft-mode/status', { cookie })).body),
    { enabled: true, studioUrl },
  );
  assert.equal(
    (await request('/api/draft-mode/perspective?perspective=raw', { cookie })).status,
    400,
  );
  const disabled = await request('/api/draft-mode/disable', { cookie });
  assert.equal(disabled.status, 307);
  assert.match(disabled.headers['Set-Cookie'], /Max-Age=0/);
});
