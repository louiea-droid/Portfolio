# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

Personal portfolio of Louie Apolinario, a computer engineer (BS CpE, 2025) who works as a web/full-stack developer, 3D modeller and animator (Blender, Fusion 360), graphic designer, and photo/video editor. Single-page React 19 + Vite site, plain CSS, no router. The 3D is Three.js through React Three Fiber. Deployed on Vercel.

## Working preferences (from the owner)

- **Use the available skills, plugins and agents** for every non-trivial task:
  - design work → `frontend-design` (plus `ui-design-system`, `react-best-practices`, `senior-frontend` in `.claude/skills/`)
  - scroll/motion work → `scroll-experience`; speed and jank → `web-performance-optimization`
  - writing or editing site copy → `humanizer`
  - design/UX critique → the `ui-ux-designer` agent in `.claude/agents/`
  - check changes visually in a real browser with the Playwright plugin (desktop ~1366px and mobile 390px)
- Dependencies: `three` and `@react-three/fiber` are the only runtime libraries (owner installed them). No drei, GSAP, Lenis or other animation/UI libs; `three/examples/jsm` addons are fine. Prefer CSS and native APIs for everything else.
- **Never invent content.** Projects, results, numbers and experience must come from the owner (their resume is the source). Don't publish their phone number or street address; city-level location is fine.
- Delete the `.playwright-mcp/` screenshot folder after browser checks.

## Commands

```bash
npm run dev      # Vite dev server
npm run build    # production build to dist/
npm run lint     # ESLint (flat config, react-hooks v7 rules)
npm run preview  # serve the built dist/
npm test         # assert checks: contact validation + scroll/scene math (scripts/check-*.mjs)
npx vercel dev   # run the site plus the /api function locally (needs Vercel CLI login)
node scripts/convert-step.mjs "<folder of .step parts>" public/models/flosr.glb   # rebuild the 3D model from Fusion 360 STEP files
```

There's no UI test suite. Verify with `npm run lint`, `npm test`, `npm run build`, and a browser check. `npm run dev` has no `/api`, so the contact form shows its fallback error there; that's expected.

## Architecture

The page is a seven-chapter scroll story. One 3D "LA" monogram, on a fixed canvas behind the content, changes form per chapter: glossy intro → risograph print (graphic design) → graded translucent layers (photo and video) → Blender-style viewport with a keyframe scrubber (3D) → wireframe next to the code that builds it (web) → device screen (UI/UX) → glossy again (about + contact). Each chapter borrows the look of the tool it's about.

- `src/content.js`: **all site copy and data** (profile, `chapters`, projects, `model3d`, process, stack, experience, `quotes`, about). Content edits go here, not in JSX. Each project's `chapter` field places it in the story. Optional project fields: `image`/`alt`/`video`/`gallery` (media), `compare: { before, after, alt }` (before/after slider; the first one in the photo chapter also shows inline), `links: [{ label, url }]` (buttons in the case study). `quotes` stays hidden while empty.
- **The 3D chapter model** (`model3d`): FLOSR, the owner's Fusion 360 device. `scripts/convert-step.mjs` (dev-only: occt-import-js + glTF-Transform) turns one-STEP-file-per-part into a quantized `public/models/flosr.glb` with one node per part, centred, 1 mm = 0.01 units. `model3d.parts[].node` must match the STEP file names. `Device` in Scene.jsx shows it Fusion-style (shaded + edges); the browser panel hover/eye buttons write `assembly` in controls.js; the timeline explodes the parts. The clay LA is the stand-in until it loads.
- `src/App.jsx`: page shell: chapter sections, `ChapterNav`, project cards, `CaseDialog`, `Contact`.
- `src/visuals.jsx`: each chapter's visual. `.static` parts are the CSS fallback art (shown without WebGL or before the 3D loads, hidden by `html.webgl`); controls (grade sliders, clip strip, keyframe timeline, code panel) always show. `Mark` draws the LA from the same outlines the 3D uses.
- `src/scene/progress.js`: pure math, no DOM. `CHAPTERS` (section ids in order), `STATES` (one pose per chapter: effect weights `gloss halftone layers viewport wire device` + `x y scale rotY`), `chapterProgress()` and `stateAt()`. Tested by `scripts/check-progress.mjs`.
- `src/scene/Stage.jsx`: lazy-loads `Scene.jsx` after first idle, skips it without WebGL2, and an error boundary keeps the CSS fallback if the chunk fails. Tracks pointer and drag-to-spin in a ref.
- `src/scene/Scene.jsx`: the R3F `<Canvas>` (`frameloop="demand"`) and `Monogram`. Every chapter form is weighted by its State key, so neighbouring chapters blend.
- `src/scene/monogram.js`: the L and A outlines. `src/scene/controls.js`: `grade` and `timeline`, shared mutable state that chapter controls write (via `setGrade`/`setFrame`) and the scene reads each frame.
- `src/index.css`: all styles. Brand tokens on `:root`: `--ink` #141924 (graphite navy), `--paper` #eceef3, `--brand` #8b9cff (periwinkle, matches the monogram), `--brand-strong` #4b5bd6, `--warm` #f2b880. Intro and About use `--ink` with two soft static radial glows. Each `.chapter-<id>` sets its own palette tokens (`--bg --fg --muted --accent --line --surface`). The owner found the old saturated ultramarine tiring: keep large backgrounds muted.
- `public/me.jpg`: owner portrait (About chapter), 900px JPEG made from their PNG with its alpha ignored (the PNG is a cut-out whose transparent pixels still hold the real background).
- `index.html` loads fonts (Bricolage Grotesque, Geist, Geist Mono) and Vercel Web Analytics (`/_vercel/insights/script.js`, not on localhost).
- `api/contact.js`: Vercel serverless function. It validates input with `api/_validate.js` (files starting with `_` aren't routes), drops honeypot submissions (`company` field), and emails the message through the Resend REST API. It needs the `RESEND_API_KEY` env var on Vercel (optional: `CONTACT_TO`); without the key it returns 503 and the form tells visitors to email directly.
- `public/og.png` (1200×630 link preview), `public/favicon.svg` (the "LA" mark), and `public/robots.txt`. Once the domain is final, `og:image` in `index.html` should become an absolute URL.

### Behaviours that span files

- **Stacking:** the canvas is `position: fixed; z-index: 1; pointer-events: none`. Section backgrounds paint below it and `.chapter-text`, `.panel`, `.keys` and `.viewport-bar` sit above it (`z-index: 2`). Sections must not create stacking contexts (no transform/opacity/filter on `.chapter`), or the 3D disappears behind them.
- **Scroll → scene:** the scene reads `scrollY` and each chapter's `offsetTop` (re-measured by a ResizeObserver on `body`). A pose holds until 60% through a chapter, then blends into the next. When the window is centred on a section the object sits in that chapter's art slot; `STATES` x/y/scale are tuned to the layout, so retune them after layout changes.
- **Render on demand:** the canvas renders only after scroll/pointer/input/resize events and while a pose is still easing or something idles (float, turntable, glyphs). New moving parts must keep calling `invalidate()`.
- **Narrow screens** (≤720px or coarse pointer): object centred above the text, DPR ≤ 1.5, no antialias, 2 photo layers, no glyphs. Chapter text gets an opaque background so it reads over the object.
- **Deep links:** `#work/<project id>` opens that case study. `App` keeps the hash in sync with `history.replaceState` and listens to `hashchange`.
- **Chapter tracking:** one IntersectionObserver in `App` sets the active chapter for `ChapterNav` and `html[data-chapter]` (which themes the nav). On phones the nav is a button that opens the full chapter list in a `<dialog>`.
- **Anchors:** a chapter can mark its art slot with `[data-anchor]`; the scene then measures x and y from it (the 3D chapter does, for the viewport art).
- **Scroll reveal:** add class `reveal`; the observer in `App` adds `.in`. The code panel's typing effect (`.type`) runs off the same class.
- **Reduced motion:** CSS shortens all animations; the scene drops cursor tracking, float, turntable and glyph drift but still changes pose with scroll.
- Scrolling stays native: no scroll hijacking or smooth-scroll library.

### Lint gotcha

`eslint-plugin-react-hooks` v7 flags synchronous `setState` inside effects, reading refs during render, and **mutating module-level or hook-returned objects** (including inside `useFrame` and event handlers). Use setters in the owning module (`controls.js`), `<primitive attach>` for scene properties, and mutate three objects through refs.

## Open content gaps

- FLOSR copy (what it does, "redesigned after testing") was inferred from the Fusion component names and folder name; the owner should confirm it.
- The web chapter has CourtWave, Mr. Brew and Q-Pass (screenshots in `public/work/`, live links). Other projects have no images yet. Real work (posters, photos, renders) via `image`/`alt`/`gallery` in `content.js` is the top priority; the 3D and graphics projects are placeholders until then.
- The newest experience entry is labelled "Independent"; the owner should confirm the label.
- `profile.links` is empty (LinkedIn, résumé PDF in `/public`).
- Redesign concepts B (explorable 3D studio desk) and C (editorial layout with 3D accents) are saved for later in `docs/superpowers/specs/2026-11-24-story-redesign-design.md`.
