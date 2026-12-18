# Folder portfolio: design

Date: 2026-12-18. Status: approved by the owner on 2026-12-18.
Prototype, the approved visual reference: `docs/superpowers/specs/folder-prototype/`. It contains `index.html` (v7), `sprite.js` (the approved hand-drawn sprite) and `make-sprite.mjs` (its generator).
- It expects the photos and `flosr.glb` to be served at `/files/`.
- It shows every behaviour below except the phone layout.
- Port its art (sprite, portal ring, page turns, cover) rather than redrawing it.

## Intent

The site stops being a long scrolling page. It becomes a file folder that you open. The cover shows Louie's photo and name. Opening it turns the photo into a pixel-art version of him, the camera dives into the folder through a portal, and you come out on full-screen pages that turn in 3D. The pixel Louie stays on screen as a guide, like a character in a 2D game, and talks you through each page. The 3D page is its own dark room where the real FLOSR model is taken apart step by step.

Why: the owner wants the portfolio to feel like opening his file and being shown around by him, with a game feel and smooth 3D transitions. The current scroll story with the morphing "LA" logo is replaced entirely (owner: "replace everything with this new").

## Goals

- Cover, then an opening sequence, then six full-screen pages, then closing back to the cover.
- Pixel guide with typed, game-style dialog on every page. Its dialog choices are the main on-screen navigation.
- 3D page turns between pages. Jumping several pages riffles through them.
- 3D room for FLOSR: a big model, drag to orbit, and a step-by-step tutorial that explodes the model and highlights one part per step.
- Every existing piece of real content stays reachable: project cards and case studies, the before/after slider, the stack and process, about, experience, quotes, the contact form and email.

## Non-goals

- No new runtime libraries. `three` and `@react-three/fiber` stay the only ones. `three/examples/jsm` addons are allowed (OrbitControls, RoomEnvironment).
- No separate "plain view" mode (approach C was not picked).
- No prerendering or server-side rendering. Google renders JavaScript, and a `<noscript>` block covers the rest (see below).
- No CMS and no new content.

## Anti-goals (a failure even if it works)

- Invented content. Part descriptions, guide lines and project facts come from the owner. A missing description shows only the part name and never a visible placeholder.
- Trapping people. Every page and every project must be reachable by keyboard and screen reader.
- Loud, saturated backgrounds. Keep the muted palette from `index.css` and put colour in accents.
- A slow first screen. The cover must be interactive without loading three.js.

## Constraints

- React 19, Vite, plain CSS. All copy and data stay in `src/content.js`.
- Never publish a phone number or street address.
- `eslint-plugin-react-hooks` v7 rules: no mutating module or hook-returned objects. Keep mutable state behind setters or refs (see CLAUDE.md "Lint gotcha").
- Vercel deploy and `api/contact.js` stay unchanged.

## Approaches considered

- **A. Replace the scroll page with the folder (picked by the owner).** The whole site becomes cover, portal and pages, reusing the existing content components. The scrolling logo scene and its scroll math are deleted.
- **B. Keep the scroll page and add the folder as an intro.** Smaller and safer, but it loses the page turns and the 3D room, which are the point.
- **C. A plus a "plain view" switch.** Not picked: extra work for a small audience.

## The experience

### Cover

A manila folder with a file tab. Louie's photo is taped to it as a print (`profile.photo.src`), with his full name below it in large type, `profile.pitch`, and an "Open the file" button. There is no "LA" monogram anywhere. The whole cover is a real `<button>`. A short hint under the folder explains the controls.

### Opening sequence (about 2.5 s; Esc or a click skips to the end)

The owner wants it short, with the player entering a portal inside the file and arriving in a new world. The earlier full-screen vortex was "too much".

1. The photo pixelates in three quick steps, using the cut-out (`profile.photo.cutout`), then snaps to the hand-drawn sprite standing where the photo was.
2. The cover swings open. Inside the folder, on the first sheet, a small portal opens: a pixel-styled swirling ring in the brand colours.
3. The pixel Louie walks to the portal and jumps in. He shrinks and spins into it.
4. The camera follows him in, a quick dive into the portal of about 0.6 s.
5. A short flash, and the first page opens out of the centre with a growing `clip-path` circle, like a new world.
6. The guide drops in from the top of the screen and lands in the bottom-left corner. He waves and speaks.

Everything uses CSS 3D and the Web Animations API. The portal ring is a small canvas or CSS element, not a full-screen effect.

### Pages (in order)

1. **Graphic design.** Chapter lede, project cards, and the halftone print art (`PosterVisual`).
2. **Photo and video.** Lede, cards and the before/after `Compare`.
   - The grading sliders (`EditorVisual`) now grade a real photo with CSS filters, since there is no 3D logo left to grade. The photo is the first `image` chapter project with an `image`, or else a `compare.after`.
   - While no project has a photo, the sliders are hidden and the lede leaves out "Try the sliders" (decided while writing this doc). The lede text in `content.js` gets a version without that sentence.
3. **3D room** (below).
4. **Web.** Lede, cards (CourtWave, Mr. Brew, Q-Pass), stack, process, and the code panel (`CodeVisual`), now showing the real page-turn code from this site. The claim "the code is what builds it" stays true.
5. **UI and UX.** Lede, cards and the `DeviceVisual` phone.
6. **About.** Portrait, about text, facts, quotes (hidden while empty), experience timeline and the contact form. The guide's last choice there is "Close file".

The layout is two columns on desktop (text, then art). Pages are scroll containers, so long pages like About scroll inside themselves.

### Page turns

- The current page rotates −180° around its left edge, with a fold shadow.
- The next page rises from `translateZ(-160px)` and 72% brightness.
- Duration is about 1.25 s with `cubic-bezier(.65,0,.35,1)`.
- Jumping several pages flips each one in turn, 110 ms apart.
- While pages turn, the guide hops and walks in the air, then lands, waves and speaks the new page's line.
- Turned and waiting pages are `inert`. Focus moves to the new page's heading.

### Navigation (no visible nav buttons or side tabs; the owner removed them)

- **Dialog choices:** "Back" and "Next" ("Close file" on the last page). They are rendered once and shown when typing finishes. Next gets focus. The first Enter finishes the typing and the second one advances.
- **Keys:** → / Enter / Space go next, ← goes back, Esc closes the file. Focused buttons keep their own Enter and Space.
- **Wheel:** one page per gesture. A gesture ends after 200 ms of quiet, which stops trackpad inertia from skipping pages. Horizontal wheel movement and wheel input while busy are ignored.
  - *Builder's call:* a page that scrolls inside itself turns only once it is already at its end (bottom for next, top for back). Otherwise the wheel scrolls the page.
- **Swipe:** horizontal swipes over 50 px, when they are more than twice as long as they are tall. Swipes are ignored over the 3D canvas and the parts list.
- **Breadcrumb**, top left: `C:\ Louie Apolinario \ <page title>`, plus "page n of 6".
- **URLs:** each page's hash is its existing `chapters` id from `content.js`: `#graphic`, `#image`, `#model`, `#web`, `#ui`, `#contact`. Nothing is renamed, and the `intro` chapter becomes the cover. `#work/<project id>` still opens a case study on its page.
  - A deep link skips the cover and the portal and opens straight on its page.
  - `hashchange` and the browser's back button work through `replaceState` and `pushState`. *Builder's call:* use `pushState` for page turns, so Back steps back through pages.

### The pixel guide

- **Sprite:** a 32 × 65 hand-drawn sprite with frames idle, wave, stepL and stepR. The data goes in `src/guide/sprite.js`, generated by `scripts/make-sprite.mjs` (move the prototype's generator into the repo so the owner can tweak it).
  - Drawn once per frame on a small canvas, scaled up with `image-rendering: pixelated`.
- **Animation:** an idle bob (two steps), a wave when arriving, and a walk while moving.
- **Dialog:** an RPG-style box in Pixelify Sans (added to the Google Fonts link in `index.html`) with a name tag and typed text. It has `role="status"` and `aria-live="polite"`. The full text sits in a visually hidden span so screen readers hear each line once.
- **Lines:** in `content.js` as `guide: { [chapterId]: "..." }`. The first line also explains the controls.
  - Ship Claude's draft lines (the prototype's, built only from facts already on the site). The owner edits them later.
  - Lines that would need facts not on the site (part descriptions) are left out, not invented.
- **Sprite element:** `role="img"` with the label "Louie, pixel guide".

### The 3D room (page 3)

- A dark workshop background (muted graphite radial gradient) and a faint grid floor.
- **Model:** FLOSR, big in frame, shaded with edges. Reuse `Device` from `Scene.jsx` in a new `src/room/Room.jsx` with its own R3F `<Canvas frameloop="demand">`. Load it lazily: start fetching the chunk and `flosr.glb` once the file is opened.
- **Interaction:** drag to orbit (OrbitControls, with zoom and pan off). Auto-rotate until the first drag, never under reduced motion. Leave the camera alone for 3 s after a drag.
- **Tutorial:** steps in `content.js` as `model3d.steps`:
  1. The assembly.
  2. Exploded.
  3. One step per part, which ghosts the other parts to 25% and pops the focused part further out while the camera dollies to it.
  4. Back together.
- The guide's dialog carries each step's text, and Next and Back walk the steps first, then the pages.
- **Part descriptions:** `model3d.parts[].text`, written by the owner. Until then a step shows only the part's name.
- **Parts list:** a Fusion-style list of `model3d.parts` that jumps to a part's step. It uses `aria-current="step"`, 44 px rows and an "All parts" row.
- **Step bar:** segments along the bottom.
- **Without WebGL2:** the room shows the existing CSS viewport art (`ViewportVisual`) with the part list.

### Closing

Esc or "Close file" runs the opening in reverse: the page fades, the camera pulls back, the cover closes, and the guide hops back into the photo.

### Reduced motion

The site stays in folder mode.
- The cover opens instantly, and pages crossfade instead of turning.
- No portal, bob, blink, auto-rotate or typing; the text appears whole.
- The camera and the explode snap to their targets.

### No JavaScript (decided while writing this doc)

A `<noscript>` block in `index.html` with Louie's name, `profile.pitch`, the email link, and one line saying the portfolio needs JavaScript. There is no prerender, because it would need a new build step for little gain: Google renders JavaScript, and the title, description and og tags already exist.

### Phones (≤720px or a coarse pointer). *Builder's calls within these lines:*

- The cover is `--W: 78vw`.
- Pages are one column: text, then art. Padding at the bottom leaves room for the dialog.
- The guide is 96 px tall. The dialog is docked full width at the bottom, next to the sprite.
- Choices are at least 44 px tall.
- The 3D room's parts list becomes a horizontal strip of chips at the bottom.
- The pixel ratio is capped at 1.5 with no antialias, as today.

## Code changes (shape, not a plan)

- **Remove:**
  - The scroll-story shell in `App.jsx` (ChapterNav, IntersectionObserver chapter tracking, the scroll cue).
  - `src/scene/Stage.jsx`, everything in `Scene.jsx` except `Device`, `src/scene/progress.js` and its test `scripts/check-progress.mjs`, and `controls.js` if nothing uses it any more.
  - `GlossVisual` and the `Mark`/`monogram.js` "LA" pieces, unless the favicon needs them (the favicon is a static SVG, so it doesn't).
- **Add:**
  - `src/book/` holding the cover, the opening sequence, the portal, pages and navigation. Navigation state is a small pure module (`book.js`: page, step and which turns to run), tested by `scripts/check-book.mjs`, which `npm test` runs alongside the contact checks.
  - `src/guide/` for the sprite, frame player and dialog.
  - `src/room/` for the 3D room.
- **Keep and reuse:** `ProjectCards`, `CaseDialog`, `Compare`, `Contact`, `PosterVisual`, `EditorVisual` (retargeted), `CodeVisual` (new snippet), `ViewportVisual` (fallback), `DeviceVisual`, and `api/`.
- **CSS:** `index.css` keeps the tokens. Remove the scroll-story and chapter-palette rules that are no longer used. Add folder, page, guide, dialog and room styles.
- **Docs:** rewrite CLAUDE.md's Architecture section. Replace "Scrolling stays native: no scroll hijacking" with the navigation rules above, and update the "Open content gaps" list.

## Verification

- `npm run lint`, `npm test` (book navigation and contact) and `npm run build`.
- In a real browser with Playwright, at 1366 px and 390 px:
  - Cover, opening, every page turn, the tutorial, close.
  - A deep link.
  - Reduced motion (emulated).
  - The no-JS `<noscript>` message.
  - Keyboard-only run-through.
- Delete `.playwright-mcp/` afterwards.

## Content the owner must supply (to show at handover)

- What each FLOSR part does (`model3d.parts[].text`), and confirmation of "a device I designed in Fusion 360" and the existing FLOSR copy.
- Approval of every guide line.
- Real images for the graphic, photo, 3D and UI projects (still the top content gap).

## Left to the builder

File and component names inside `src/book`, `src/guide` and `src/room`; exact timings and easings within the ranges above; portal drawing details; how tests are split.
