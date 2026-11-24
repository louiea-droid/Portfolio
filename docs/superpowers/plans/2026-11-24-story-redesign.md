# Story Redesign ("One object, four crafts") Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the design-tool-canvas portfolio with a seven-chapter scroll story where one pinned Three.js "LA" monogram changes form per chapter (intro, graphic, photo + video editing, 3D, web dev, UI/UX, about+contact).

**Architecture:** Chapters are plain HTML `<section>`s with real content, so the page works without WebGL. A fixed `<canvas>` behind them is driven by a pure scroll→state function (`stateAt(chapterProgress(...))`) evaluated in one rAF loop; Three.js is lazy-loaded after first paint. Chapter UI (grade sliders) talks to the scene through one shared mutable object, not React state.

**Tech Stack:** React 19, Vite 8, plain CSS, `three` + `@react-three/fiber` (owner-installed), Node `assert` scripts for tests, Playwright plugin for browser checks.

**Spec:** `docs/superpowers/specs/2026-11-24-story-redesign-design.md`

## Global Constraints

- `three` and `@react-three/fiber` are the allowed new runtime dependencies (owner installed both). No drei, GSAP, Lenis or other animation/3D libs. `three/examples/jsm` addons are allowed.
- The 3D scene (three + R3F) is loaded with `React.lazy` + dynamic `import()` after first paint; chapter text must render without it.
- Scrolling stays native. No scroll hijacking, no smooth-scroll library, no `preventDefault` on wheel/touch.
- Respect `prefers-reduced-motion` (object still, one pose per chapter, no cursor tracking), keyboard use and screen readers.
- Without WebGL (or if the `three` chunk fails) every chapter shows a static CSS visual; the page stays fully usable.
- Keep: `#work/<id>` deep links open the case-study dialog; contact form with honeypot + fallback note; Vercel analytics script in `index.html`.
- Removed: dot grid, spotlight, selection boxes, inspector, draggable headline, filter chips, bottom toolbar, intro loading screen, light/dark toggle (and the theme script in `index.html`).
- At most 3 font families (Google Fonts).
- DPR cap: 2 desktop, 1.5 on narrow/coarse-pointer devices. Render loop stops when the tab is hidden and when the state hasn't changed and no pointer/drag input is active.
- No new content: copy stays in `src/content.js`; any copy edits go through the `humanizer` skill.
- Use `frontend-design` and `scroll-experience` skills for visual work; verify in a real browser at ~1366px and 390px; delete `.playwright-mcp/` afterwards.

## Review Focus

1. **Page loaded with `#work/portfolio`:** dialog opens immediately; closing it leaves a correct scene for the current scroll position. → check in Task 2.
2. **No WebGL / `three` import rejects:** static CSS visuals show, no uncaught error, chapter text readable. → check in Task 4.
3. **Resize / phone rotation:** chapter offsets and canvas size are re-measured; the state doesn't jump to the wrong chapter. → test in Task 1 (`chapterProgress` uses fresh tops) + check in Task 4.
4. **Chapter-nav jump from 01 to 05:** the object lands on the contact state; no stuck intermediate state. → test in Task 1 + check in Task 5.
5. **Tab hidden for minutes then shown:** no giant time-step snap or spin; loop resumes. → check in Task 4 (clamp `dt` to ≤ 0.05s).

---

## File Structure

| File | Responsibility |
|------|----------------|
| `src/scene/progress.js` | Pure math: scroll position → `{ index, t }`, and chapter state blending. No DOM, no three. |
| `src/scene/controls.js` | Shared mutable `grade` object written by chapter-2 sliders, read by the scene each frame. |
| `src/scene/Stage.jsx` | React component: lazy-loads `Scene.jsx` with `React.lazy` after first idle, error boundary falls back to CSS visuals, adds `html.webgl` on success. |
| `src/scene/Scene.jsx` | R3F: `<Canvas>`, lights/env, `Monogram` mesh, per-chapter materials/effects; reads scroll and pointer inside `useFrame`. |
| `src/App.jsx` | Shell: chapter sections, chapter index nav, case-study dialog, contact form. |
| `src/content.js` | Add `chapters` (titles/kickers/lede copy per chapter). Existing data unchanged. |
| `src/index.css` | Full rewrite: base, nav, per-chapter art direction, static fallback visuals. |
| `index.html` | Remove theme script, update fonts. |
| `scripts/check-progress.mjs` | Assert tests for `progress.js`. |
| `package.json` | Add `three`; `npm test` runs both check scripts. |
| `CLAUDE.md` | Rewrite Architecture section for the new design. |

---

### Task 1: Scroll → state math

**Files:**
- Create: `src/scene/progress.js`
- Create: `scripts/check-progress.mjs`
- Modify: `package.json` (`"test": "node scripts/check-contact.mjs && node scripts/check-progress.mjs"`)

**Interfaces:**
- Produces:
  - `CHAPTERS = ['intro','graphic','image','model','web','ui','contact']` (section ids, in order)
  - `chapterProgress(tops: number[], scrollY: number, vh: number) -> { index: number, t: number }` — `p = scrollY + vh/2`; `index` = largest `i` with `tops[i] <= p` (0 if none); `t = clamp((p - tops[i]) / (tops[i+1] - tops[i]), 0, 1)`, and `t = 0` for the last chapter.
  - `STATES: State[]` — one per chapter. `State` = plain object of numbers: `{ gloss, halftone, layers, viewport, wire, device, x, y, scale, rotY }` (effect weights 0..1; `x,y` in world units; `scale`; `rotY` radians). Intro: `gloss 1`, others 0. Graphic: `halftone 1`. Image: `layers 1`. Model: `viewport 1`. Web: `wire 1`. UI: `device 1`. Contact: `gloss 1`. Builder picks `x/y/scale/rotY` per chapter (object on the side opposite the text).
  - `mixState(a: State, b: State, t: number) -> State` — lerp every key.
  - `stateAt(index: number, t: number, states = STATES) -> State` — holds `states[index]` until `t = 0.6`, then blends to `states[index+1]` with `smoothstep(0.6, 1, t)`; last chapter returns `states[last]`.

- [ ] **Step 1: Write the failing test** `scripts/check-progress.mjs`

```js
import assert from 'node:assert/strict'
import { chapterProgress, mixState, stateAt, STATES, CHAPTERS } from '../src/scene/progress.js'

const tops = [0, 1000, 2000, 3000, 4000, 5000, 6000], vh = 800
assert.equal(CHAPTERS.length, STATES.length)
assert.deepEqual(chapterProgress(tops, 0, vh), { index: 0, t: 0.4 })
assert.deepEqual(chapterProgress(tops, 1100, vh), { index: 1, t: 0.5 })
assert.deepEqual(chapterProgress(tops, 9000, vh), { index: 6, t: 0 })        // past the end
assert.deepEqual(chapterProgress([0, 600, 1200, 1800, 2400, 3000, 3600], 4600, vh), { index: 6, t: 0 }) // after resize (fresh tops), jump to end
assert.equal(mixState({ a: 0 }, { a: 2 }, 0.5).a, 1)
assert.deepEqual(stateAt(2, 0.5), STATES[2])                                 // hold
assert.deepEqual(stateAt(2, 1), STATES[3])                                   // fully blended
assert.deepEqual(stateAt(6, 0.9), STATES[6])                                 // last chapter
assert.ok(stateAt(1, 0.8).halftone < 1 && stateAt(1, 0.8).layers > 0)       // mid-blend
console.log('scene progress: ok')
```

- [ ] **Step 2: Run it** — `node scripts/check-progress.mjs` → FAIL (module not found).
- [ ] **Step 3: Implement `src/scene/progress.js`** with the signatures above.
- [ ] **Step 4: Run** `npm test` → prints `contact validation: ok` and `scene progress: ok`.
- [ ] **Step 5: Commit** — `git add src/scene/progress.js scripts/check-progress.mjs package.json && git commit -m "Add scroll-to-scene state math"`

---

### Task 2: Page skeleton, content and chapter nav

Replaces the old UI with the seven chapters as HTML. No 3D yet; each chapter has an empty `.visual` slot that Task 3 styles.

**Files:**
- Modify: `src/App.jsx` (rewrite), `src/content.js` (add `chapters`), `index.html` (drop theme script; fonts), `src/index.css` (rewrite base + layout + nav)

**Interfaces:**
- Consumes: `CHAPTERS` from `src/scene/progress.js`.
- Produces:
  - Sections `<section id={CHAPTERS[i]} className="chapter chapter-<id>" data-chapter={i}>`, each with `.chapter-text` and `.visual` children. Stage (Task 4) measures `document.getElementById(id).offsetTop` for each id.
  - `content.js` export `chapters: { id, number, kicker, title, lede }[]` in `CHAPTERS` order (copy written with `humanizer`, from the spec's "Content" section; no new claims, no numbers).
  - `content.js` changes per the spec's "Content" section: delete `promax`, `launchflow`, `pulse`, `nexa` and the "12 brands"/"8M" facts; add project `portfolio` ("This portfolio", React + Three.js + Vercel, `chapter: 'ui'`); add `photos` placeholder project (`chapter: 'image'`); every project gets `chapter: <CHAPTERS id>`; add `stack: string[]` and `experience: { title, org, years }[]`; update `profile.role/headline/intro/focus`; `profile.location = 'Zamboanga City, Philippines'`. Email unchanged. No phone or street address.
  - Chapter → work mapping: each chapter shows the projects whose `chapter` matches it, as cards. `web` also shows `stack` and `process` steps; `contact` shows `about` text, `experience` timeline, facts and the existing contact form.
  - `CaseDialog({ project, list, onChange, onClose })` — the existing dialog markup and behaviour (prev/next, Escape, backdrop click), kept as a component. App owns `open` state, the `#work/<id>` sync with `history.replaceState`, and the `hashchange` listener (logic moved from old `Work`). Any project card in any chapter opens it.
  - `ChapterNav({ active })` — fixed index `01 Graphic … 06 Contact` (intro has no number), anchor links, `aria-current` on active. Active chapter comes from one IntersectionObserver in App (keep the existing `rootMargin: '-45% 0px -50% 0px'` pattern).
  - Keep the `.reveal` / `.in` IntersectionObserver.
- Delete: `Intro`, `Backdrop`, `Hero` drag/inspector code, `Work` filter chips, `Sketch`, `Process`, `Toolbar`, `transition()` helper, theme state, and their CSS.

- [ ] **Step 1: Rewrite `src/content.js`, `src/App.jsx`, `index.html`, base CSS** per the interfaces.
- [ ] **Step 2: Run** `npm run lint && npm test && npm run build` → all pass.
- [ ] **Step 3: Browser check** (`npm run dev`, Playwright, 1366px and 390px): all seven chapters render in order; chapter nav jumps and highlights; clicking a UI/UX card opens the dialog and sets `#work/<id>`; ←/→ cycle; Escape closes and the hash goes back to the chapter.
- [ ] **Step 4: Review Focus #1** — load `/#work/portfolio` fresh: dialog is open on first render. Close it: no console errors.
- [ ] **Step 5: Commit** — `git commit -am "Rebuild page as seven story chapters"` (add new files explicitly).

---

### Task 3: Chapter art direction and static visuals

Each chapter gets its own look (from the spec's table) plus a static CSS visual of the object state in `.visual`. That visual is the no-WebGL fallback and what the reduced-motion/loading state shows.

**Files:**
- Create: `src/scene/controls.js`
- Modify: `src/App.jsx`, `src/index.css`

**Interfaces:**
- Produces:
  - `controls.js`: `export const grade = { hue: 0, contrast: 1, exposure: 1, blend: 0 }` (hue degrees −180..180, contrast 0.5..1.5, exposure 0.5..1.5, blend 0..1 = layer separation) and `export const timeline = { frame: null }` (`null` = idle turntable, else 0..1 scrub position). Both mutated in place; never reassigned.
  - Chapter `image` also has a video-editor clip strip with a draggable playhead (`<input type="range">` styled as a timeline); it's visual only.
  - Chapter `model` has a keyframe timeline (`<input type="range">`, diamonds at keys 0, 0.33, 0.66, 1) that writes `timeline.frame` on input and resets it to `null` on blur/after 3s idle; the static visual's rotation follows `--frame`.
  - Chapter `image` has a labelled control panel: four `<input type="range">` bound to `grade` keys. On input: write `grade[key]` and set the same value as a CSS custom property (`--hue`, `--contrast`, `--exposure`, `--blend`) on the chapter section so the static visual reacts too.
  - Chapter `web`: the "code that builds the object" panel types itself out once when the chapter enters view (CSS `steps()` animation triggered by `.in`; full text visible immediately under reduced motion). Text is real, readable code (the monogram setup), in a `<pre>`, not an image.
  - Chapter `graphic`: hovering the poster visual shifts the misregistration via CSS vars (pointer handler writes at most one style per frame).
  - `html.webgl` class (added by Stage in Task 4) hides the static `.visual` content but keeps the box for layout.
- Art direction per chapter is the spec's table; exact palette and type are the builder's call within it (use `frontend-design`).

- [ ] **Step 1: Implement** controls, chapter UIs, per-chapter CSS and static visuals.
- [ ] **Step 2: Run** `npm run lint && npm test && npm run build` → pass.
- [ ] **Step 3: Browser check** at 1366 and 390: each chapter's art direction is distinct; sliders change the static visual live and are keyboard-operable with visible labels; with emulated `prefers-reduced-motion: reduce` the code panel shows full text, nothing animates.
- [ ] **Step 4: Commit** — `git commit -m "Art-direct each chapter with static visuals"`

---

### Task 4: Three.js stage and intro monogram

**Files:**
- Create: `src/scene/Stage.jsx`, `src/scene/Scene.jsx`
- Modify: `src/App.jsx` (render `<Stage />` once, before `<main>`), `src/index.css`, `package.json` (`npm i three`)

**Interfaces:**
- Consumes: `CHAPTERS`, `chapterProgress`, `stateAt` (Task 1); `grade` (Task 3).
- Produces:
  - `Scene.jsx`: default export `Scene({ narrow: boolean, reduced: boolean })` rendering an R3F `<Canvas dpr={[1, narrow ? 1.5 : 2]} frameloop="always">`. Inside, a `Monogram` component uses `useFrame((_, dt) => ...)` to compute `stateAt(...chapterProgress(tops, scrollY, innerHeight))`, ease toward it (dt clamped to ≤ 0.05) and apply it. Chapter `tops` live in a ref refreshed by a `ResizeObserver` on `document.body`. Use `onCreated` to add `html.webgl`.
  - `Stage.jsx`: default export `Stage()`. After mount and `requestIdleCallback` (fallback `setTimeout`), renders `React.lazy(() => import("./Scene.jsx"))` inside `<Suspense fallback={null}>` and an error boundary (class component) that renders nothing on error, so CSS visuals stay. Skips the Canvas entirely when `document.createElement("canvas").getContext("webgl2")` is null. Pointer = normalised viewport coords from a window `pointermove` listener stored in a ref (canvas is `pointer-events: none`; touch keeps scrolling). R3F already pauses rAF when the tab is hidden.
  - Canvas: `position: fixed; inset: 0; pointer-events: none; z-index` behind content (drag-spin areas in intro/contact are `.visual` elements that forward pointer events).
- Monogram: extruded "LA" with bevel (`TextGeometry` + a bundled typeface JSON from `three/examples/fonts`, or `ExtrudeGeometry` from a path; builder's call), `MeshPhysicalMaterial` with clearcoat/iridescence, `RoomEnvironment` + PMREM for reflections. Intro: object turns toward the pointer, a key light follows it; drag rotates it.

- [ ] **Step 1: Implement** `Scene.jsx` (intro + contact states only: `gloss`, `x/y/scale/rotY`) and `Stage.jsx`. `three` and `@react-three/fiber` are already installed.
- [ ] **Step 2: Run** `npm run lint && npm test && npm run build` → pass; build output shows `three` in a separate chunk, not in the entry chunk.
- [ ] **Step 3: Browser check:** chapter text visible before the canvas appears; monogram follows cursor; scrolling moves it between intro and contact poses; 60fps-ish in the Performance panel at 1366px.
- [ ] **Step 4: Review Focus #2** — in Playwright, `browser_run_code_unsafe` to stub `HTMLCanvasElement.prototype.getContext = () => null` before load: static visuals show, no uncaught errors in console, `html.webgl` absent.
- [ ] **Step 5: Review Focus #3** — resize 1366→390→1366 and scroll to the UI chapter: object is in its pose (Task 5 states can be stubs at this point; check `x/y`), canvas fills the viewport.
- [ ] **Step 6: Review Focus #5** — `document.dispatchEvent(new Event('visibilitychange'))` with `document.hidden` stubbed true then false after a 3s wait: no snap/spin on return.
- [ ] **Step 7: Commit** — `git commit -m "Add lazy Three.js stage with intro monogram"`

---

### Task 5: Per-chapter forms of the object

All effects are weighted by the `State` keys so blends between neighbours are smooth.

**Files:**
- Modify: `src/scene/Scene.jsx`

**Interfaces:**
- Consumes: `State` keys from Task 1, `grade` from Task 3.
- Behaviour by key (weights 0..1):
  - `halftone`: object flattens toward camera; screen-space halftone dots + 2–3 misregistered print-colour copies (shader on the material via `onBeforeCompile` or a dedicated `ShaderMaterial`; builder's call). Pointer offsets the misregistration.
  - `layers`: 4 copies (2 on `narrow`) spread in Z by `layers * (0.3 + grade.blend)`, semi-transparent, each tinted; `grade.hue/contrast/exposure` applied in the fragment shader.
  - `viewport`: floor grid (`GridHelper`) and axis gizmo fade in, the material crossfades to matcap/solid shading, slow turntable; when `timeline.frame !== null`, rotation/scale come from 4 keyframes interpolated at `frame` instead.
  - `wire`: `EdgesGeometry` `LineSegments` fade in as the solid fades out; small glyph sprites (`0 1 { } < >`, canvas-texture) drift along edges (skip glyphs on `narrow`).
  - `device`: object shrinks onto a rounded slab (phone on `narrow`, dashboard slab on wide); slab screen is a `CanvasTexture` drawn from the four UI projects' names/titles/hues.
  - `gloss`: the intro material.
- `reduced`: no pointer tracking, no idle motion; the state still changes with scroll (still poses, eased).

- [ ] **Step 1: Implement** each key in `Scene.jsx`, one at a time, checking it in the browser before the next.
- [ ] **Step 2: Run** `npm run lint && npm test && npm run build` → pass.
- [ ] **Step 3: Browser check** at 1366 and 390: scroll through all chapters; each form matches the spec's table; blends at chapter edges are smooth (no pops); sliders in chapter 2 change the 3D layers live.
- [ ] **Step 4: Review Focus #4** — click nav `06 Contact` from the top: object ends in the contact pose within ~1s, no stuck halftone/viewport/wire remnants.
- [ ] **Step 5: Commit** — `git commit -m "Morph the monogram through each craft chapter"`

---

### Task 6: Polish, mobile tier and docs

**Files:**
- Modify: `src/scene/Scene.jsx`, `src/index.css`, `CLAUDE.md`

- [ ] **Step 1: Mobile tier** — on `narrow` (≤ 720px or `pointer: coarse`): DPR ≤ 1.5, no post effects, object above text. Check at 390px that scroll stays smooth (Playwright trace, no long tasks > 50ms during scroll).
- [ ] **Step 2: Copy pass** — run all new chapter copy through `humanizer`.
- [ ] **Step 3: Design critique** — run the `ui-ux-designer` agent on the result (screens at 1366/390); fix what it flags as real issues.
- [ ] **Step 4: Update `CLAUDE.md`** — replace the design-concept/behaviours sections with the new architecture (chapters, Stage/world/progress, `grade` bus, fallbacks, Three.js as the one allowed dependency); keep the commands, contact API and open-content sections.
- [ ] **Step 5: Final verification** — `npm run lint && npm test && npm run build`; full browser pass at 1366 and 390, normal + reduced motion; delete `.playwright-mcp/`.
- [ ] **Step 6: Commit** — `git commit -m "Mobile tier, copy pass and docs for story redesign"`
