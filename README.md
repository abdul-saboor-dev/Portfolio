# Abdul Saboor | Portfolio

A cinematic, motion-driven developer portfolio built with React, Vite, GSAP, and Sanity.

The experience combines kinetic typography, editorial compositions, interactive project showcases, and a content-managed architecture. Eleven persistent glyphs establish the opening identity and form the AS monogram, while native scrolling carries visitors through the portfolio.

**[Live Portfolio](https://abdulsaboor.is-a.dev/)** · **[Technical Handbook](docs/Portfolio_Universal_Technical_Handbook.pdf)**

---

## Overview

This portfolio is an independently developed digital experience focused on expressive visual identity, meaningful interaction, responsive design, and maintainable frontend architecture.

The project combines a cinematic presentation layer with a structured content management system, allowing portfolio content to evolve independently of its core visual and motion identity.

### Core Principles

- Distinctive kinetic typography and editorial composition.
- Continuous, reversible, native scroll-driven interaction.
- Responsive experiences across desktop, tablet, and mobile.
- Accessible alternatives for reduced-motion users.
- Performance-conscious animation and media rendering.
- Independently managed content through Sanity.
- Secure separation of public content and authenticated editorial operations.

## Experience

| Section | Description |
| --- | --- |
| Introduction | Eleven-glyph kinetic identity and AS monogram |
| About | Scroll-driven personal narrative |
| Education | Academic background and learning journey |
| Skills | Structured technology and capability presentation |
| Development | Interactive perspective-based project gallery |
| Creative | Independently selectable artwork deck |
| Contact | Contact information and animated Canvas crowd |

### Interactive Features

- Reversible GSAP ScrollTrigger sequences.
- Responsive Case Study and Details windows.
- Interactive image inspection and gallery viewing.
- Integrated CV viewer.
- Optional fullscreen experience.
- Radial light and dark theme transitions.
- Continuously animated Contact crowd using Open Peeps illustrations.
- Reduced-motion document layouts.
- Published CMS content with local fallbacks.
- Authenticated draft preview and visual editing.

## Technology Stack

| Layer | Technologies |
| --- | --- |
| Frontend | React 19, JavaScript, HTML, CSS |
| Development tooling | Vite 8, Node.js 24.x, npm |
| Motion | GSAP, ScrollTrigger |
| Graphics | Canvas API |
| Content management | Sanity Studio, Sanity Content Lake |
| Content queries | GROQ |
| Validation | Zod |
| Backend functions | Node.js, Vercel Functions |
| Code quality | ESLint, Prettier |
| Testing | Node.js tests, Playwright |
| Hosting | Vercel, Sanity Hosting |
| Version control | Git, GitHub |

## Project Architecture

```text
Portfolio/
├── api/
├── docs/
│   ├── CMS.md
│   ├── DEPLOYMENT.md
│   ├── KINETIC_IDENTITY.md
│   ├── PERFORMANCE.md
│   ├── PROJECT-CONTENT-GUIDE.md
│   └── Portfolio_Universal_Technical_Handbook.pdf
├── packages/
│   └── content-model/
├── public/
├── scripts/
├── src/
│   ├── animation/
│   ├── cms/
│   ├── components/
│   ├── identity/
│   ├── projects/
│   ├── skills/
│   ├── styles/
│   └── theme/
├── studio/
├── tests/
├── AGENTS.md
├── DESIGN.md
├── README.md
├── package.json
├── vercel.json
└── vite.config.js
```

### Architecture Responsibilities

| Directory | Responsibility |
| --- | --- |
| `src/` | Public frontend and application logic |
| `src/animation/` | Motion sequences and scroll orchestration |
| `src/components/` | Portfolio sections and interactive components |
| `src/cms/` | CMS configuration, queries, validation and content retrieval |
| `src/identity/` | Kinetic typography and visual identity models |
| `src/projects/` | Project presentation, media and gallery logic |
| `src/skills/` | Skills presentation and layout |
| `src/styles/` | Global and component-level styling |
| `src/theme/` | Theme state and visual transitions |
| `studio/` | Content schemas, editorial tools and Sanity configuration |
| `packages/content-model/` | Shared content contracts and validation limits |
| `api/` | Server-side functionality and authenticated preview routes |
| `public/` | Approved static assets, fonts and local media |
| `scripts/` | Development, verification and maintenance utilities |
| `tests/` | Automated content, identity and browser regression tests |
| `docs/` | Architecture, development and maintenance documentation |

## Getting Started

### Prerequisites

- Node.js 24.x
- npm
- Git

A live Sanity connection is not required to run the portfolio using its local fallback content.

### Installation

```bash
git clone https://github.com/abdul-saboor-dev/Portfolio.git
cd Portfolio
npm ci
```

### Start the Development Server

```bash
npm run dev
```

### Production Build

```bash
npm run build
```

## Content Management

The portfolio uses Sanity as its content management system.

Portfolio content is maintained separately from the core frontend architecture, allowing editorial updates without rebuilding the motion identity or manually editing presentation components.

### Managed Content

- Personal profile and portfolio information.
- About and Education content.
- Skills and technology categories.
- Development projects.
- Creative artwork.
- Project media and case studies.
- Contact information and social links.
- Site configuration and SEO metadata.

Sanity validates content and assets before publication. The frontend independently validates retrieved content using shared Zod contracts and retains local fallbacks when necessary.

The fixed eleven-glyph visual identity remains independent of editable profile text.

### Connecting Sanity

Copy the root `.env.example` file to `.env.local` and configure the three public `VITE_SANITY_*` identifiers.

For local Sanity Studio development, copy `studio/.env.example` to `studio/.env.local` and configure the corresponding Studio environment.

```bash
npm run studio:dev
```

Start the local CMS preview service:

```bash
npm run preview:cms
```

Authenticated draft preview requires a server-only Sanity read token and signing secret.

**Never expose privileged credentials through `VITE_*` variables or commit local environment files.**

The public application reads published content only. Authenticated editorial operations are separated from the public-facing portfolio.

See [CMS Documentation](docs/CMS.md) and the [Project Content Guide](docs/PROJECT-CONTENT-GUIDE.md) for configuration and editorial workflows.

## Motion and Visual Identity

Motion is a fundamental part of the portfolio architecture rather than an isolated decorative layer.

The visual experience uses GSAP and ScrollTrigger to coordinate typography, scene transitions, spatial movement, and interactive project presentations.

The eleven-glyph identity and AS monogram establish a recognizable personal visual language that remains consistent throughout the experience.

The implementation prioritizes:

- Continuous and reversible scroll movement.
- Native scrolling and browser zoom.
- Readable compositions throughout transitions.
- Responsive scene geometry.
- Consistent visual identity.
- Reduced-motion alternatives.
- Controlled rendering and animation costs.

Fullscreen remains optional and is never required to access the portfolio.

For the approved visual contract and identity architecture, see:

- [Design Documentation](DESIGN.md)
- [Kinetic Identity Documentation](docs/KINETIC_IDENTITY.md)

## Performance and Accessibility

The portfolio incorporates performance-conscious rendering strategies throughout its interactive experience.

### Performance

- Nearby-card mounting in the normal-motion project gallery.
- On-demand project window loading.
- Bounded Sanity image display variants.
- Cached Canvas sprite surfaces.
- Controlled Canvas pixel density.
- Suspension of offscreen Canvas rendering.
- Time-based crowd movement positions.
- Local content and media fallbacks.

### Accessibility

- Reduced-motion document layout.
- Static populated crowd for reduced-motion users.
- Native browser scrolling and zoom.
- Optional fullscreen participation.
- Responsive project and media viewers.

Performance measurements, optimization decisions, and remaining throttled-device limitations are documented in [PERFORMANCE.md](docs/PERFORMANCE.md).

## Testing and Verification

Run the complete verification workflow before considering an implementation ready for release.

```bash
npm run verify
```

The verification workflow includes:

- ESLint checks.
- Prettier formatting checks.
- Content validation tests.
- Identity model tests.
- Sanity Studio build verification.
- Vite production build.
- Playwright desktop and mobile browser tests.

### Focused Testing

```bash
npm run test:content
npm run test:identity
npm run test:e2e
```

Install Playwright Chromium when required:

```bash
npm run browser:install
```

Visual capture utilities are available under `scripts/capture-*.mjs` for manual scene inspection.

Passing automated tests does not replace visual inspection, motion assessment, security review, or production verification.

## Development Workflow

The repository maintains separate production and development branches.

| Branch | Purpose |
| --- | --- |
| `main` | Stable production source |
| `development` | Ongoing development and unfinished implementations |

### Development Branch

To continue feature development:

```bash
git fetch origin
git switch development
```

If the repository uses multiple Git worktrees, open the existing development worktree instead of switching a branch that is already checked out elsewhere.

### Development Process

1. Inspect the current repository state.
2. Review existing documentation and implementation.
3. Identify constraints and affected subsystems.
4. Implement focused changes.
5. Run relevant automated tests.
6. Inspect visual and interactive behavior.
7. Review security and performance implications.
8. Commit verified changes to the development branch.
9. Update the relevant project documentation.
10. Promote changes to production only after deliberate release verification.

Unfinished development must not be merged into production simply because it has been committed or backed up.

### Work in Progress

The development branch contains additional work involving:

- Optional visitor feedback and ratings.
- Private feedback storage.
- Consent-based engagement analytics.
- Project and case study interaction tracking.
- Reading-duration and scroll-progress tracking.
- Private analytics aggregation.
- Sanity Studio Insights reporting.
- Additional fullscreen and motion refinements.

These features require further implementation review, security validation, integration testing, and release approval.

Their presence in the development branch does not indicate production availability.

## Deployment

The public portfolio is hosted on Vercel, with Sanity providing the content management infrastructure.

| Service | Platform |
| --- | --- |
| Public portfolio | [abdulsaboor.is-a.dev](https://abdulsaboor.is-a.dev/) |
| Frontend hosting | Vercel |
| Server-side functions | Vercel Functions |
| Content management | Sanity |
| Source control | GitHub |

The `main` branch serves as the production source, while `development` contains ongoing implementations.

The administrative content management interface is intended exclusively for authorized editorial users and is not part of the public portfolio experience.

### Release Principles

- Keep unfinished features isolated from production.
- Verify the production build before deployment.
- Review environment configuration and server-side credentials.
- Verify published content retrieval.
- Test authenticated preview security.
- Inspect responsive behavior and animation performance.
- Confirm domain availability and deployment health.
- Maintain a recoverable release history.

See [Deployment Documentation](docs/DEPLOYMENT.md) for deployment configuration, production origins, and authenticated preview security.

## Security and Privacy

The portfolio maintains a separation between public-facing functionality, authenticated editorial operations, and private server-side services.

- Public content and authenticated editorial operations remain separated.
- Privileged credentials must remain server-side.
- Environment files containing secrets must never be committed.
- Draft content must not be exposed through the public frontend.
- Administrative operations must require appropriate authentication and authorization.
- Private analytics and visitor feedback require server-side authorization.
- Anonymous analytics must respect explicit visitor consent.
- Development and preview deployments must not expose production credentials unnecessarily.
- Security-sensitive functionality must be verified before release.

Administrative interfaces are protected through access controls rather than reliance on the secrecy of their URLs.

## Project Documentation

The repository maintains dedicated documentation for implementation, design, editorial management, and long-term development continuity.

| Document | Purpose |
| --- | --- |
| [Universal Technical Handbook](docs/Portfolio_Universal_Technical_Handbook.pdf) | Comprehensive project continuity and technical handover |
| [AGENTS.md](AGENTS.md) | Repository rules for developers and AI agents |
| [DESIGN.md](DESIGN.md) | Approved visual and motion requirements |
| [CMS.md](docs/CMS.md) | CMS architecture, configuration and preview |
| [DEPLOYMENT.md](docs/DEPLOYMENT.md) | Deployment and hosting configuration |
| [KINETIC_IDENTITY.md](docs/KINETIC_IDENTITY.md) | Typography and motion identity architecture |
| [PERFORMANCE.md](docs/PERFORMANCE.md) | Optimization strategies and performance limitations |
| [PROJECT-CONTENT-GUIDE.md](docs/PROJECT-CONTENT-GUIDE.md) | Project editing and publishing workflows |

### Universal Technical Handbook

The **[Portfolio Universal Technical Handbook](docs/Portfolio_Universal_Technical_Handbook.pdf)** is the comprehensive project continuity manual.

It is designed for any future human developer or AI development agent, independently of their platform, model, editor, or operating system.

The handbook covers:

- Project background and development history.
- Technical architecture.
- Visual identity and design evolution.
- Typography and motion systems.
- Frontend components and interaction patterns.
- CMS architecture and content management.
- Git branches and worktree management.
- Unfinished implementations.
- Analytics and feedback architecture.
- Security and privacy requirements.
- Testing and verification.
- Performance optimization.
- Deployment and recovery procedures.
- Future development guidance.

It represents a documented project snapshot and must be interpreted alongside the current repository state.

### Continuing Development with an AI Agent

Before beginning implementation, any AI agent should:

1. Read this README.
2. Read `AGENTS.md` and `DESIGN.md`.
3. Review the Universal Technical Handbook.
4. Inspect the current branch, working tree, and commit history.
5. Review the actual implementation of affected components.
6. Distinguish historical documentation from current source code.
7. Identify existing constraints and dependencies.
8. Preserve existing functionality and production stability.
9. Verify changes before claiming completion.
10. Document significant architectural or implementation decisions.

Repository source code, current Git state, and reproducible test results take precedence over outdated historical documentation.

No specific AI platform, coding assistant, editor, or operating system is required to maintain this project.

## Credits and Attribution

### Typography

- **League Gothic** and **Archivo** are self-hosted under their SIL Open Font licenses.

### Technology Icons

- Devicon technology marks retain the notice in [`public/skills/DEVICON_LICENSE.txt`](public/skills/DEVICON_LICENSE.txt).

### Canvas Crowd

The Contact Canvas crowd adapts [Skiper UI Canvas Crowd](https://skiper-ui.com/v1/skiper39), inspired by [Zadvorsky's CodePen](https://codepen.io/zadvorsky/pen/xxwbBQV).

Character illustrations are provided by [Open Peeps](https://www.openpeeps.com/).

Skiper UI's free-use attribution is retained in this documentation and the component source.

### Interaction References

- Navigation text roll inspired by [Skiper UI Text Roll](https://skiper-ui.com/v1/skiper58).
- Theme bulb adapted from the [Skiper UI ThemeToggleButton4](https://skiper-ui.com/v1/skiper4) motion reference.

Original source attributions are retained within the relevant implementations.

---

Designed and developed by **Abdul Saboor**.

[Portfolio](https://abdulsaboor.is-a.dev/) · [GitHub](https://github.com/abdul-saboor-dev)
