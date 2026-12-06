# OpenCode

The website of **OpenCode**, the open-source tech club of the National Institute of Technology, Rourkela.

**Live site:** https://opencode-pi-ten.vercel.app/

The site is a circuit board and the club is the chip on it. A scroll-driven 3D hero opens up a chip with four cores, one for each of the club's domains:

| Domain | Signal colour |
| --- | --- |
| AI/ML | `#6fdcf2` |
| Cybersecurity | `#ff6a5c` |
| Web development | `#f27ad8` |
| Open source | `#e9bc52` |

## What is on the site

- **Overview:** the 3D chip hero (lift the lid, fly to each core), a datasheet-style About section and a block diagram of the four domains.
- **Domains:** a 3D model, toolchain, modules and a timing-diagram roadmap for each domain. Deep-link with `/domains?d=aiml|cyber|web|oss`.
- **Events:** the events OpenCode has run (HackInnovision, HackNITR 7.0, OpenChase), each with an interactive piece drawn from its poster.
- **Team:** the 2026–27 core team, set in the style of the club's announcement posters.
- **GitHub:** the club's contribution graph and 3D skyline.
- **Loading screen:** the logo is split into 18 parts that are assembled on a board in 3D, then the camera dives through the gold O onto the page. Esc, Enter, Space or a click skips it.
- **Extras:** a command palette (`Ctrl K`), a hidden terminal (Konami code), and reduced-motion and no-WebGL fallbacks.

## Tech stack

React 19, Vite 8, TypeScript, Tailwind CSS v4, three.js with `@react-three/fiber` and `@react-three/drei`, framer-motion, GSAP, Lenis (smooth scroll) and Supabase (optional backend).

## Getting started

Requires Node 22 and pnpm (versions are pinned in `.mise.toml`).

```bash
pnpm install
pnpm dev        # development server
pnpm build      # production build into dist/
pnpm preview    # serve the production build
```

The app works without any configuration. To use a live Supabase database for applications and projects, copy `.env.example` to `.env` and fill in:

```
VITE_SUPABASE_URL=...
VITE_SUPABASE_ANON_KEY=...
```

Without these, the forms fall back to browser `localStorage`. The schema is in `supabase_schema.sql`; see [BACKEND_README.md](BACKEND_README.md) for details.

## Project structure

```
src/
  App.tsx             routes, loading screen, global overlays
  index.css           theme tokens (black solder mask, gold, silkscreen) and global CSS
  pages/              Home, Domains, Events, Team, GitHub
  data/               domains.ts, events.ts, team.ts: the content, in one place each
  components/
    three/            the hero chip, the four cores, and the Domains viewer
    loader/           the 3D loading sequence
    logo/             the logo as 18 shared parts
    events/           the three event pieces
    team/             the team page
    board/            circuit-board UI pieces (seven-segment display, datasheet)
  lib/                Supabase client and helpers
```

Content lives in `src/data`. To add an event or change the team, edit `events.ts` or `team.ts`; the pages read from them.

## Design

- **Palette:** matte black (the solder mask), gold (the pad plating, also the O in the logo), cream (silkscreen text) and coral (the status LED). The Team page is the one exception and uses indigo and violet from the club's announcement posters.
- **Chip:** the lid reads `OC-4C 2627`: OpenCode, four cores, and the 2026–27 term as a date code.
- **Motion:** every animation has a reduced-motion version, and the 3D scenes fall back to flat SVG when WebGL is unavailable.

## Deployment

Pushing to `main` deploys to Vercel (`vercel.json` sets the pnpm install, build and single-page-app rewrites).
