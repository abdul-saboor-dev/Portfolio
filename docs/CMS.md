# Portfolio CMS and visual editing

## Architecture

- The public React/Vite app reads **published** Sanity content with only a public project ID, dataset, and pinned API version.
- `studio/` contains the authenticated Sanity Studio, document editing, validation, and Presentation Tool.
- `packages/content-model/` owns shared composition limits. The eleven animated Hero glyphs remain fixed; the editable full name controls accessible identity and metadata.
- `npm run preview:cms` starts a separate Node/Vite preview origin. It validates Sanity's signed Presentation URL, stores a signed HttpOnly session cookie, and fetches drafts with a **server-only** read token. The public build never contains that token.

The approved portfolio is the visual baseline. Fallback content works without Sanity. The live project is `6878z4nx` with a public `production` dataset. Local Presentation and click-to-edit have been verified against that dataset. Production deployment details and remaining live checks are in [DEPLOYMENT.md](DEPLOYMENT.md).

## Configure locally

1. Create or select a Sanity project and public `production` dataset in [Sanity Manage](https://www.sanity.io/manage). Set member roles there; Studio form controls are not authorization boundaries.
2. Copy `.env.example` to `.env.local` and set `VITE_SANITY_PROJECT_ID`, `VITE_SANITY_DATASET`, and `VITE_SANITY_API_VERSION`.
3. Copy `studio/.env.example` to `studio/.env.local` and set `SANITY_STUDIO_PROJECT_ID`, `SANITY_STUDIO_DATASET`, and `SANITY_STUDIO_PREVIEW_URL=http://localhost:4174`.
4. Put `SANITY_API_READ_TOKEN` and a random `SANITY_PREVIEW_SESSION_SECRET` of at least 32 characters in the **preview server's environment**. Set `SANITY_STUDIO_URL` to the exact Studio origin. Never put tokens in `VITE_*` or commit `.env.local`.
5. Allow the public origin in Sanity CORS for published browser reads. Allow the exact preview and Studio origins required by the chosen deployment; do not use credentialed wildcards.
6. Run `npm run studio:dev` and `npm run preview:cms`. Open Presentation inside Studio. The default preview server is `http://localhost:4174`; the normal Vite development server remains independent.

Without the server token or signing secret, draft activation fails closed. The preview content endpoint requires a signed, unexpired cookie and same-origin access. Locally, `npm run preview:cms:production` serves the built app behind HTTPS when placed behind a suitable proxy. In production, the existing route logic runs in Vercel Node.js Functions on the **same origin** as the static Vite app. Set `PORTFOLIO_PREVIEW_ORIGIN` to that exact HTTPS origin. The `/preview` route serves the static app with a session check; `/api/draft-mode/*` handles authenticated preview requests.

## Editorial workflow

1. Edit the appropriate singleton or ordered collection in Studio. Drag items within array fields; for document collections, use **Display order** (lower numbers first). Hidden records remain editable.
2. Stay within the character counters and asset guidance. Studio validation blocks publishing when required values, dimensions, file formats, or ratios fail. The frontend validates again and uses approved fallbacks for invalid sections.
3. Use Presentation to open the section location. Education, Development, and Creative records also carry stable record IDs so their location opens the matching scene or card. Click an annotated text field or image to open its document. Draft changes trigger a preview content refresh without a page reload; published visitors continue to see published content only.
4. Publish when ready and inspect the public site at desktop and mobile sizes. Large collection changes should be checked through a complete scroll sequence.

To add a Development project, open **Projects**, create a record, enter its title, category, short description, and technologies, upload a **Desktop preview** with alternative text, then add optional Live/GitHub links. Set **Display order**, turn on **Show on portfolio**, inspect the record in Presentation, and publish. **Cover image** is optional and does not replace the gallery screenshot. To add a Creative work, use **Creative work** instead: enter the title, category, and description, upload **Artwork** and alternative text, set order and visibility, inspect the artwork and viewer in Presentation, then publish. Replacing either gallery image requires no frontend code change. Hiding or removing the final record leaves that discipline's closing card in place.

An intentionally empty or fully hidden published Creative collection stays empty in the public gallery. The CSS demo posters appear only when the CMS is not configured or the content request fails. There is no fixed project-count limit in either collection; the normal-motion gallery mounts only nearby cards, while reduced motion presents the complete list.

Three About segments are edited separately but joined into the approved continuous reading composition. The fixed Hero glyphs are independent of editable profile text. Creative poster demo fallbacks are local CSS studies; upload real approved artwork before treating those as CMS media.

Hidden records remain in Studio but are omitted from the rendered composition. To inspect a hidden item in the visual preview, enable its draft visibility and keep that change unpublished until the review is complete. The Studio form remains available without changing visibility.

## Media rules

The Studio validates image asset metadata before publishing. Skill and institution logos require a transparent PNG/WebP at least 64 × 64 px. Project previews require at least 640 × 360 px and a landscape ratio. Creative artwork accepts a wider portrait-to-landscape range. Favicon images must be square. Social sharing images require at least 1200 × 630 px. The optional advanced crowd sprite requires the existing 2048 × 1290 px, 15-column × 7-row atlas; ordinary editors should leave it unchanged. SVG files are not accepted by the Studio image pipeline here; existing local SVG skill fallbacks remain in place. Uploaded SVG is never injected into the DOM as markup.

The Profile CV accepts a PDF below 10 MB. Its title, filename, visibility, download availability, and optional preview image are editable. A published PDF replaces the local fallback in both the viewer and download action.

## Seed and backup

`npm run cms:seed` is a dry run. It checks local project screenshots and reports which singleton, education, and Development documents could be created. It does not touch Sanity. With `SANITY_STUDIO_PROJECT_ID` and a server-only `SANITY_AUTH_TOKEN`, `npm run cms:seed -- --apply` saves a backup of existing target documents in the operating system temporary directory, creates only missing records, and fills only missing singleton fields. It does not delete or overwrite edited records. Review the backup path printed by the command.

The existing `npm run skills:import -- --catalog <path>` workflow prepares the skill library; add `--commit` and credentials only after reviewing the dry run. The three CSS demo poster fallbacks have no approved source image to upload and are intentionally excluded from seeding. Inspect the real dataset before applying any migration.

## Verification and remaining live checks

`npm run verify` checks lint, formatting, content contracts, identity, Studio and frontend builds, and browser behavior. Local automated tests cover asset limits, preview-session tampering, fallback behavior, and a mocked draft content refresh. They cannot prove that a real Sanity project has working permissions, upload, Presentation handshake, release perspectives, or production cookie behavior.

The public deployment has retrieved published Sanity data, and the hosted Studio Presentation iframe has loaded the production preview with editable field highlights. The production API rejects unsigned activation and unauthenticated draft reads and marks draft responses private and uncached. Before treating the production editorial workflow as fully verified, complete a reversible click-to-edit and draft edit from the hosted Studio, then confirm a public visitor cannot see the draft. Upload and invalid-asset checks were covered locally, not repeated against production.

## Dependency advisory status

On December 1, 2026, a fresh `npm audit` reported 15 moderate and two high advisories. Scoped overrides update the Sanity CLI's transitive `js-yaml` to 3.15.2 and `smol-toml` to 1.9.1 without downgrading Sanity. After this change, `npm audit` reports 14 moderate and zero high advisories.

The remaining findings trace to `minimatch@10.2.6` through `@oclif/core@4.14.0`, then propagate through Sanity CLI packages and `@sanity/vision`. The patched minimatch release is 11.0.1; Oclif 4 requires minimatch 10, so forcing that major dependency change has not been attempted. The vulnerable glob parsing is in developer/Studio tooling, not the public Vite frontend or preview server request path. Exploitation would require an attacker-controlled glob passed to the CLI; the normal portfolio deployment uses fixed local commands and trusted configuration. Keep build inputs trusted and review a compatible upstream Oclif/Sanity update. `npm audit` counts dependent packages separately, so the 14 findings do not represent 14 independent vulnerable code paths.
