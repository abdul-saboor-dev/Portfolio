# Abdul Saboor portfolio

Production development environment for a cinematic React portfolio built around a kinetic typographic identity.

The portfolio includes the approved Hero, About, Education, Skills, Projects, and Contact chapters. Phase 07 adds constrained Sanity editing and a separate authenticated preview service while preserving the existing visual and motion systems.

Production content is published from the connected Sanity project; local fallbacks keep development usable without a live connection.

## Requirements

- Node.js 24 or a current Node.js release supported by the installed Vite version
- npm

## Commands

```bash
npm install
npm run dev
npm run lint
npm run format:check
npm run build
npm run browser:install
npm run test:content
npm run test:identity
npm run test:e2e
npm run visual:hero
npm run visual:kinetic
npm run visual:education
npm run visual:skills
npm run visual:type
npm run verify
```

`npm run browser:install` installs Playwright's managed Chromium build inside the project dependency tree. `npm run test:e2e` starts Vite automatically and runs desktop and mobile Chromium checks. While a local preview is running, `npm run visual:hero` captures the settled responsive and reduced-motion Hero frames under `test-results/hero-visuals`; `npm run visual:kinetic` records normal and slow-resource desktop/mobile WebM videos plus seven timestamped stages under `test-results/kinetic-preview-01c`; `npm run visual:type` captures the native typeface comparison used for the Phase 01B.4 decision.

Sanity Studio commands:

```bash
npm run studio:dev
npm run studio:build
npm run studio:schema
npm run preview:cms
npm run cms:seed
npm run skills:import -- --catalog <path-to-ICON_CATALOG.json>
```

Copy `.env.example` to `.env.local` and `studio/.env.example` to `studio/.env.local` after creating a Sanity project. See [CMS setup and visual editing](docs/CMS.md) for the security boundary, seed dry run, preview service, and live verification checklist.

For the exact hosted Studio workflow, see [Editing projects, case studies, and artwork](docs/PROJECT-CONTENT-GUIDE.md).

The Skills import command is a read-only dry run unless `--commit` is supplied. A committed import additionally requires `SANITY_STUDIO_PROJECT_ID` and `SANITY_AUTH_TOKEN`; never put that token in a `VITE_*` variable. Only the approved public marks are bundled locally. Any later symbol must be uploaded through Sanity and behaves like an ordinary selected skill. Devicon assets retain their MIT notice at `public/skills/DEVICON_LICENSE.txt`; motion principles were studied from the supplied Skiper UI reference and reimplemented in GSAP without copying its component or layout.

## Contact animation credits

The Contact crowd adapts the free [Skiper UI Canvas Crowd](https://skiper-ui.com/v1/skiper39), inspired by [Zadvorsky's CodePen](https://codepen.io/zadvorsky/pen/xxwbBQV). Character illustrations are by [Open Peeps](https://www.openpeeps.com/). Skiper UI requires attribution for free use; the implementation also retains these source credits.

The navigation's center-out text roll is inspired by [Skiper UI Text Roll](https://skiper-ui.com/v1/skiper58). It is implemented with the portfolio's existing React and CSS architecture; Skiper UI's free-use attribution is retained here and in the component source.

## Viewing controls

The fullscreen invitation appears after the Hero entrance on each eligible page load. The global fullscreen and animated bulb controls remain separate from the scroll scenes. Light is the default theme; a saved dark preference is applied before the page paints. Browsers with View Transitions reveal or retract the palette from the bulb, while reduced-motion and unsupported browsers switch directly. The bulb animation adapts the supplied [Skiper UI ThemeToggleButton4](https://skiper-ui.com/v1/skiper4) reference using the existing CSS and browser APIs. Case Study and Details reading layouts adapt to their content and screen width; project imagery and CV documents retain their original colors.

## Project guidance

- `AGENTS.md` contains durable engineering and design rules.
- `DESIGN.md` is the approved visual and interaction specification.
- `.agents/skills/kinetic-type-motion/SKILL.md` contains the repository-specific typography and motion workflow.
- `docs/KINETIC_IDENTITY.md` documents glyph IDs, font loading, the entrance lifecycle, and future motion ownership.

## Project-local design skills

| Skill                 | Source                                                      | Role                                                        |
| --------------------- | ----------------------------------------------------------- | ----------------------------------------------------------- |
| Frontend Design       | `anthropics/skills` → `skills/frontend-design`              | Distinctive art direction and implementation discipline     |
| Anti-Slop Design      | `wwewtech/anti-slop-design` → `skills/anti-slop-design`     | Critique for generic generated-interface patterns           |
| Web Design Guidelines | `vercel-labs/agent-skills` → `skills/web-design-guidelines` | Accessibility and interface-quality audit                   |
| Kinetic Type Motion   | This repository                                             | Glyph continuity, native-scroll motion, and monogram review |

UI/UX Pro Max was evaluated but not installed because its broad design database and Python tooling overlap the selected skills. The selected set is smaller and separates creation, motion, critique, and audit responsibilities.
