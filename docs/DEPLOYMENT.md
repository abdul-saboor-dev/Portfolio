# Production deployment

## Live services

| Service                     | URL                                                       | Status                                                                 |
| --------------------------- | --------------------------------------------------------- | ---------------------------------------------------------------------- |
| Public portfolio            | https://portfolio-three-tau-rfdwc3okjp.vercel.app         | Live over HTTPS; Git-connected to `abdul-saboor-dev/Portfolio` `main`  |
| Authenticated draft preview | https://portfolio-three-tau-rfdwc3okjp.vercel.app/preview | Live on the same origin; requires a signed Studio activation session   |
| Sanity Studio               | https://abdul-saboor-portfolio.sanity.studio              | Live; Sanity account access required                                   |
| Content Lake                | Project `6878z4nx`, public dataset `production`           | Published content and assets imported                                  |
| Custom domain               | `abdulsaboor.is-a.dev`                                    | Attached to Vercel, pending is-a.dev registration and DNS verification |

Vercel project `portfolio` is linked to GitHub `abdul-saboor-dev/Portfolio` and deploys `main` automatically. The project root is the repository root, the framework is Vite, the build is `npm run build`, the output is `dist`, and Node.js is 24.x. `vercel.json` rewrites only `/preview` to the static app; API Functions and assets retain their own routes. Do not redirect to or publish a canonical URL on the custom domain until DNS and HTTPS are verified.

## Configuration and security

The Vercel Production environment contains these public identifiers: `VITE_SANITY_PROJECT_ID`, `VITE_SANITY_DATASET`, and `VITE_SANITY_API_VERSION`. The frontend uses only these identifiers and reads published content. The server-only environment contains `SANITY_PROJECT_ID`, `SANITY_DATASET`, `SANITY_API_VERSION`, `SANITY_STUDIO_URL`, `PORTFOLIO_PREVIEW_ORIGIN`, `SANITY_API_READ_TOKEN`, and `SANITY_PREVIEW_SESSION_SECRET`. The last two are secrets and must never use a `VITE_` prefix, be logged, or be committed. Keep local values in ignored `.env.local` files.

The Studio build uses `SANITY_STUDIO_PREVIEW_URL=https://portfolio-three-tau-rfdwc3okjp.vercel.app/preview`. The Studio's public project/dataset values remain in `studio/.env.local` for local work. Sanity CORS permits the exact production portfolio origin without credentials; localhost development origins remain separate. The `/preview` frame policy allows the hosted Studio and its `www.sanity.io` dashboard parent. No wildcard or unregistered domain is included.

`/api/draft-mode/enable` validates Sanity's signed URL, then issues a signed, expiring HttpOnly session cookie. The draft content endpoint uses a server-only read token, accepts only the signed session and same-origin requests, and sends `private, no-store` responses. `/preview` is also `noindex` and uncached. Unauthenticated content requests and unsigned activation return 401. Production Presentation loads the preview and shows field highlights. A hosted click-to-edit and live draft update still need a completed interactive check before claiming the full production editorial workflow is verified.

## Pending `is-a.dev` registration

The domain is attached to the Vercel project but is **not active**. Vercel assigned this CNAME and ownership challenge. The is-a.dev owner must register both records in the is-a.dev repository; do not buy a domain or add a `www` redirect.

Ready-to-copy files are [abdulsaboor.json](is-a-dev/domains/abdulsaboor.json) and [_vercel.abdulsaboor.json](is-a-dev/domains/_vercel.abdulsaboor.json). Copy them into the is-a.dev repository's `domains/` directory when you are ready to register. They are not submitted automatically.

`domains/abdulsaboor.json`:

```json
{
  "owner": { "username": "abdul-saboor-dev" },
  "records": { "CNAME": "d4721a420aa24495.vercel-dns-017.com" }
}
```

`domains/_vercel.abdulsaboor.json`:

```json
{
  "owner": { "username": "abdul-saboor-dev" },
  "records": {
    "TXT": "vc-domain-verify=abdulsaboor.is-a.dev,0242fd8352aac2fd3a74"
  }
}
```

The TXT host is `_vercel.abdulsaboor.is-a.dev`; the CNAME host is `abdulsaboor.is-a.dev`. The assigned CNAME's fully qualified DNS target has a trailing dot; is-a.dev JSON stores the hostname without that dot. These values were read from the attached Vercel project. Check them again if Vercel rotates the challenge before registration.

After is-a.dev merges and DNS propagates: verify Vercel reports the domain as verified, confirm its HTTPS certificate and public content, then decide whether to make it the canonical production origin. If so, update the public site URL/SEO metadata, `PORTFOLIO_PREVIEW_ORIGIN`, `SANITY_STUDIO_URL` only if the Studio hostname changes, the Studio preview URL, precise Sanity CORS, preview `frame-ancestors` if required, and redeploy. Keep the `vercel.app` URL operational until the new origin is fully tested.

## Production checks

Inspect both deployed URLs after each release. Confirm published Sanity content and images, desktop/mobile sections, native scrolling, Contact actions and crowd, CV view/download, and the current year. Test unsigned preview activation and unauthenticated draft reads. In hosted Studio, verify Presentation, click-to-edit, a reversible draft edit, and that the public site does not show the draft. Restore the original value before leaving the editorial test. `npm run verify` remains the repository regression gate before pushing code changes.
