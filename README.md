# Abdul Saboor - Portfolio

A cinematic developer portfolio built with React, Vite, GSAP, and Sanity. Eleven persistent glyphs form the opening identity and the AS monogram; native scrolling carries the visitor through About, Education, Skills, Projects, and Contact.

**Live:** [portfolio-abdul-saboor.vercel.app](https://portfolio-abdul-saboor.vercel.app/) · **Studio:** [abdul-saboor-portfolio.sanity.studio](https://abdul-saboor-portfolio.sanity.studio/)

## Experience

- Reversible ScrollTrigger scenes and a reduced-motion document layout.
- A bounded perspective gallery for Development projects and an independently selectable Creative artwork deck.
- Responsive Case Study and Details windows, image inspection, and a CV viewer.
- An optional fullscreen invitation and a light/dark radial theme transition.
- A continuously walking Canvas crowd in Contact, using the supplied Open Peeps sprite sheet.
- Published Sanity content with local fallbacks; authenticated draft preview and click-to-edit in Studio.

## Stack and structure

| Area        | Implementation                                                                    |
| ----------- | --------------------------------------------------------------------------------- |
| Public site | React 19, Vite 8, JavaScript, CSS, GSAP/ScrollTrigger                             |
| Content     | Sanity Content Lake, GROQ, shared Zod validation                                  |
| Editing     | Sanity Studio in `studio/`, Presentation and Visual Editing                       |
| Preview     | Local Node service and same-origin Vercel Functions, with server-only credentials |
| Checks      | ESLint, Prettier, Node tests, Playwright desktop/mobile browser tests             |

`src/` holds the frontend, scene animation, media, and content mapping. `studio/` owns schemas and editorial tooling. `packages/content-model/` holds shared limits. `api/` and `scripts/preview-server.mjs` serve authenticated preview routes. `public/` contains approved local media and font fallbacks. `tests/` contains content and browser regression coverage.

## Run locally

Use Node.js **24.x** and npm. No live Sanity connection is required to view the local fallback portfolio.

```bash
npm ci
npm run dev
```

To connect the existing public dataset, copy `.env.example` to `.env.local` and set the three public `VITE_SANITY_*` identifiers. To work in Studio, copy `studio/.env.example` to `studio/.env.local`, then run:

```bash
npm run studio:dev
npm run preview:cms
```

Draft preview additionally needs a server-only Sanity read token and signing secret, described in [CMS setup](docs/CMS.md). Never place tokens in `VITE_*` variables or commit local environment files. The public app reads published content only.

## Edit content

The [project editing guide](docs/PROJECT-CONTENT-GUIDE.md) explains Development and Creative records, optional actions, case-study chapters, bento media, Skills references, preview, and publication. The Studio validates constrained text and assets before publishing; the frontend validates incoming content again and retains local fallbacks. The fixed eleven-glyph motion identity remains independent of editable profile text.

## Verify

```bash
npm run verify
```

This runs lint, formatting, content and identity tests, a Studio build check, the Vite build, and Playwright browser tests. For focused work, use `npm run test:content`, `npm run test:identity`, or `npm run test:e2e`. `npm run browser:install` installs Playwright Chromium when needed. The visual capture utilities under `scripts/capture-*.mjs` support manual scene inspection.

The normal-motion gallery mounts only nearby cards; project windows load on demand. Sanity gallery images use bounded display variants, and the Contact canvas caches sprite surfaces, caps pixel density, and suspends offscreen rendering while keeping time-based walking positions. [Performance notes](docs/PERFORMANCE.md) record measured improvements and the remaining throttled-device limit. Reduced-motion users receive a readable scene and a static populated crowd. Fullscreen is opt-in; browser zoom and native free scrolling remain available.

## Deploy and maintain

The public site deploys from `main` to Vercel. Studio uses Sanity hosting. [Deployment notes](docs/DEPLOYMENT.md) cover production origins, preview security, and the pending `abdulsaboor.is-a.dev` DNS registration; the custom domain is **not yet active**. [DESIGN.md](DESIGN.md) records the approved visual and motion contract. [AGENTS.md](AGENTS.md) contains repository work rules.

## Credits

- **League Gothic** and **Archivo** are self-hosted under their SIL Open Font licenses. Devicon marks retain the notice in [`public/skills/DEVICON_LICENSE.txt`](public/skills/DEVICON_LICENSE.txt).
- The Contact Canvas crowd adapts [Skiper UI Canvas Crowd](https://skiper-ui.com/v1/skiper39), inspired by [Zadvorsky's CodePen](https://codepen.io/zadvorsky/pen/xxwbBQV). Illustrations are by [Open Peeps](https://www.openpeeps.com/). Skiper UI's free-use attribution is retained here and in the component source.
- The navigation text roll is inspired by [Skiper UI Text Roll](https://skiper-ui.com/v1/skiper58); the code uses the existing React/CSS architecture and keeps source attribution in the component.
- The theme bulb adapts the supplied [Skiper UI ThemeToggleButton4](https://skiper-ui.com/v1/skiper4) motion reference.
