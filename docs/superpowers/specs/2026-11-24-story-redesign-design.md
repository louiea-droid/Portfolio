# Portfolio redesign: "One object, four crafts"

## Intent

The current site (a design-tool canvas: dot grid, selection boxes, inspector, floating toolbar) is tidy but reads as generic modern SaaS. The owner wants visitors to be amazed when they land, and then to be walked through a story where the site itself shows what he can do as a **graphic designer, image editor, web developer and UI/UX designer**. The design has to prove the skills, not list them. It's for clients and recruiters judging his range.

## Goals

- A strong first five seconds: a real-time 3D piece the visitor can interact with right away.
- A scroll story with one continuous 3D object that changes with each chapter, showing a craft.
- The real work (projects, case studies) sits inside the story, where it belongs.
- Feels crafted and expressive: each chapter has its own art direction.

## Non-goals

- No new content. Copy and project data stay in `src/content.js` (light edits only, run through `humanizer`).
- No change to the contact API (`api/`).
- No CMS, no router, no backend changes.

## Anti-goals (failure even if it "works")

- Scroll hijacking, or scrolling that feels sluggish. Scrolling stays native.
- A blank or broken page while Three.js loads, or on devices without WebGL.
- Effects that hide the content: a recruiter must still find projects and contact in under 30 seconds.
- Janky phones. Mobile gets lighter versions, not the desktop scene squeezed down.
- Looking like a template or a Three.js demo (floating random blobs, default lighting).

## Constraints

- React 19 + Vite, plain CSS, deployed on Vercel. Single page.
- **Three.js is the one allowed new runtime dependency** (owner request, overriding the old "dependency-free" rule). No other 3D/animation libs (no R3F, GSAP, Lenis). `three/examples/jsm` addons are fine (it's the same package).
- Three.js loads with a dynamic `import()` after first paint, so the page text renders immediately.
- Respect `prefers-reduced-motion`, keyboard use and screen readers.
- Keep existing behaviours that still make sense: `#work/<id>` deep links open a case study; the contact form with honeypot and fallback; Vercel analytics.

## Approaches considered

- **A. One object, four crafts (chosen).** One pinned 3D object that changes per scroll chapter. It's the only option that tells a single story, and each chapter gives real work a natural home. Most effort; needs per-chapter shaders and a mobile tier.
- **B. Studio desk (saved for later).** An explorable 3D room; objects (poster, monitor, phone) are projects and clicking zooms in. Very impressive, but slow to navigate for recruiters, hard on mobile, needs modelled assets.
- **C. Editorial with 3D accents (saved for later).** Bold magazine layout with expressive type, a 3D hero and 3D project tiles. Safer and faster to build, but a collection of sections, not a story.

The owner picked A and asked to keep B and C for later use.

## The design

### The object

An extruded **"LA" monogram** (the brand mark from `public/favicon.svg`), built in code: the letters come from a font or a hand-drawn shape path, extruded with bevels. Using his own mark ties the 3D to his identity, and it needs no external assets. *(Builder's call how the shape is made: `TextGeometry` with a bundled typeface JSON, or `SVGLoader` from a path.)*

### Rendering setup

- One `<canvas>` fixed behind the content (`position: fixed; inset: 0`), one renderer, one scene, one camera.
- Scroll progress per chapter is read from native scroll (IntersectionObserver / `getBoundingClientRect` in one rAF loop) and drives the morph. The 3D follows the scroll; it never controls it.
- The render loop pauses when the tab is hidden and when nothing is changing.
- DPR capped (around 2 desktop, 1.5 mobile).

### Chapters (top to bottom)

Each chapter is a normal full-height `<section>` with real HTML text on one side; the object sits on the other side, or behind it.

| # | Chapter | Object state | Interaction | Art direction | Work shown |
|---|---------|--------------|-------------|---------------|------------|
| 0 | **Intro** | Glossy, physically lit LA sculpture (iridescent/clearcoat material, environment lighting) | Turns toward the cursor; light follows the pointer; drag to spin | Dark, cinematic, big display type with his name and one-line pitch | none |
| 1 | **Graphic design** | Flattens toward the camera into a printed poster look: halftone dots, limited print palette, misregistered colour layers | Hover shifts the misregistration; poster-style type composition around it | Warm paper background, bold grid layout, Swiss/print type | `graphics` project |
| 2 | **Image editing** | Splits into stacked transparent layers pulled apart in depth (like a layers panel in 3D) | A real control panel (HTML range inputs): hue, contrast, exposure, blend — changes the object live | Darkroom/editor UI feel, neutral greys, layer list | `models` project (renders) |
| 3 | **Web development** | Turns into wireframe edges; vertices/code glyphs stream across | Code that "builds" the object types itself out alongside; hover reveals the mesh | Terminal/IDE: mono type, syntax colours on near-black | Process steps ("how a project runs") |
| 4 | **UI/UX** | Folds into a device (phone/dashboard slab); the screen shows the product case studies | Case-study cards; clicking opens the case-study dialog (existing behaviour) | Clean product UI, the most "polished" chapter, on purpose | `promax`, `launchflow`, `pulse`, `nexa` |
| 5 | **About + Contact** | Reassembles into the glossy mark, settles | Free spin by drag | Returns to the intro's palette: closes the loop | About text, facts, contact form |

Transitions between states blend over the scroll distance between chapters (morph uniforms and material/geometry lerps), not hard cuts.

### Navigation

- A small fixed chapter index (01 Graphic … 05 Contact) that shows progress and jumps to chapters. It replaces the bottom toolbar.
- All project cards are real links/buttons in the HTML, so the work is reachable without the 3D.

### Fallbacks and tiers

- **No WebGL / Three.js fails to load:** each chapter shows a static styled CSS visual of its object state. The page is fully usable.
- **Reduced motion:** the object stays still (one clean pose per chapter, crossfades only); no cursor tracking.
- **Mobile / low-power:** one material per state, no post-processing, fewer layers in chapter 2, object sits above the text instead of beside it.

### What goes away

The design-tool canvas concept: dot grid, spotlight backdrop, selection boxes, inspector panel, draggable headline, frame filter chips, and the bottom toolbar. The intro loading screen is replaced by the 3D intro chapter. **Light/dark toggle is dropped** (my call): each chapter has its own designed palette, so a global theme switch no longer fits. CLAUDE.md gets updated to describe the new architecture.

## Left to the builder

- File structure: splitting `App.jsx` into a few files (e.g. `scene/` for Three.js code) is fine and expected.
- Exact shaders, easing curves, colours and type pairings within the art direction above (load the `frontend-design` and `scroll-experience` skills).
- How the morph is implemented (shader uniforms vs. swapping materials vs. multiple meshes crossfading).
- Font choices (Google Fonts, at most 3 families).
- The monogram's letterform (the favicon is system Arial Narrow text with no fixed typeface).
- Chapter 4's device screen draws the case-study visuals onto a canvas texture until real screenshots exist.
- Performance budget details; target: text visible under 1s, Three chunk lazy, steady 60fps on a mid laptop.

## Open content (owner, later)

- Real graphic design pieces, renders and screenshots replace the placeholders; the chapters show `image`/`gallery` fields from `content.js` when present.
- If he exports his own `.glb` models, chapter 2 can show one in place of the monogram layers.
