# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

Personal portfolio of Louie Apolinario, a computer engineer (BS CpE, 2025) who works as a web/full-stack developer, 3D modeller and animator (Blender, Fusion 360), graphic designer, and photo/video editor. Single-page React 19 + Vite site, plain CSS, no router. The 3D room uses Three.js directly. Deployed on Vercel.

## Working preferences (from the owner)

- **Use the available skills, plugins and agents** for every non-trivial task:
  - design work → `frontend-design` (plus `ui-design-system`, `react-best-practices`, `senior-frontend` in `.claude/skills/`)
  - scroll/motion work → `scroll-experience`; speed and jank → `web-performance-optimization`
  - writing or editing site copy → `humanizer`
  - design/UX critique → the `ui-ux-designer` agent in `.claude/agents/`
  - check changes visually in a real browser with the Playwright plugin (desktop ~1366px and mobile 390px)
- Dependencies: `three` is the only runtime library visitors load besides React (React Three Fiber was removed unused). `@vercel/blob` is used only by the admin page and `api/admin.js`, never by the public site. No drei, GSAP, Lenis or other animation/UI libs; `three/examples/jsm` addons are fine. Prefer CSS and native APIs for everything else.
- **Never invent content.** Projects, results, numbers and experience must come from the owner (their resume is the source). Don't publish their phone number or street address in site copy; city-level location is fine. Exception: the owner chose to publish `public/resume.pdf` as-is, phone and address included (2026-12-24); it downloads as "Louie resume.pdf".
- Delete the `.playwright-mcp/` and `.playwright-cli/` folders after browser checks.

## Commands

```bash
npm run dev      # Vite dev server
npm run build    # production build to dist/
npm run lint     # ESLint (flat config, react-hooks v7 rules)
npm run preview  # serve the built dist/
npm test         # assert checks: contact function + validation, admin (content rules, login, inbox), folder navigation, sprite, content, studio, reel (scripts/check-*.mjs)
npx vercel dev   # run the site plus the /api function locally (needs Vercel CLI login)
node scripts/convert-step.mjs "<folder of .step parts>" public/models/flosr.glb   # rebuild the 3D model from Fusion 360 STEP files
node scripts/compress-glb.mjs public/models/<file>.glb [node names to drop]   # shrink a Blender .glb for the web (meshopt; Room sets the decoder)
node scripts/sprite-from-sheet.mjs   # rebuild src/guide/sprite.js from docs/sprite/moves.png
```

There's no UI test suite. Verify with `npm run lint`, `npm test`, `npm run build`, and a browser check. `npm run dev` has no `/api`, so the contact form shows its fallback error there; that's expected.

## Architecture

**Two versions** (spec: `docs/superpowers/specs/2026-12-24-flat-site-design.md`). `App.jsx` asks `src/mode.js` which to show: the **Classic** one-page site (default) or the interactive **Folder** below. `?v=classic|folder` wins (old `2d|3d` still map), then the visitor's last choice (localStorage `view`). `switchTo(mode)` saves it and swaps versions in place, keeping the hash. The classic site is `src/flat/Flat.jsx` + `flat.css` (sticky nav, scrolling sections, same content as the folder); its section ids are the folder's page ids, so `#web` and `#work/<id>` work in both. Book is `lazy()`, so classic visitors never download the folder or three.js. `ModeSwitch` (in Flat.jsx) is one button naming the other version ("Play the game" in the classic nav and footer, "Classic site" in the game). Visitors see the folder version called the **game** version; the code still calls it `folder`, and `?v=game` (written by `switchTo`) and `?v=folder` both open it; clicking the hero photo does the same. It goes through `src/portal.js` `leave(mode)`. Switching needs no reload: `switchTo` updates the URL and sends `mode:set`, which App swaps on. Classic to folder: pixel Louie leaps onto the photo (`pixel:jump`) and merges with it (the photo steps through `guide/pixelate.js` pixel art back to sharp), then in one morph the panel fills the screen (clip-path) while the photo drifts, the folder mounts underneath (its chunk loads meanwhile) and the photo carries on to the title screen, turning into the framed "Player 1" portrait. Folder to classic first closes an open file (`book:close` with `quick`: no walk to the corner, no salute; Book ignores opening while `data-portal` is set), then plays the reverse from the portrait, ending with the photo turning to pixels and Louie leaping back out. `portal-hide` / `portal-in` classes (flat.css) hide and hold the hero meanwhile. Reduced motion: a fade. `Logo.jsx` is the LA monogram + "Louie" in Kaushan Script (loaded subset to those letters); `Pixel.jsx` is pixel Louie on the hero (lazy-loads `guide/player.js`). `Field.jsx` is the 3D band's cursor-reactive dot grid (canvas, draws only while moving). Each craft has a muted colour (`--c-*`/`--t-*`/`--d-*` in flat.css: web periwinkle, web apps sage, apps and graphic rose, 3D apricot). The contact card's border is an animated LED strip (registered `--strip` angle, conic gradient, blurred glow under a white ::before). Project stack and features open in a native `<dialog>` pop-up. Motion: one hero entrance, scroll-driven settle/progress (`animation-timeline`, inside `@supports`), a tools ticker (pauses on hover; no button, by the owner's choice); all off under reduced motion. The tab icon (`public/favicon.svg`, `apple-touch-icon.png`) is the same LA monogram. The nav's Résumé button downloads `public/resume.pdf`.

The 3D site is a folder you open (design: `docs/superpowers/specs/2026-12-18-folder-portfolio-design.md`). The cover is the title screen of Louie's game (pixel title, his photo as "Player 1", a Press start / Classic site menu, pixel hills); Press start plays a portal intro, then five full-screen pages ("sheets") show one at a time. A pixel-art Louie stands in the bottom-left corner; his RPG-style dialog box (Back / Next / Title screen) is the on-screen navigation. Each page borrows the look of the tool it's about.

- `src/content.json`: the data the admin edits (profile, About text, projects, models3d, reel, experience, quotes, tools). `api/_content.js` is its schema; `npm test` runs it on the committed file. `src/content.js` re-exports it and keeps the hand-written copy (chapters, places, guide, process, about.facts), so components import from content.js as before. Hand edits to content.json must pass `npm test`.
- `src/content.js`: **all site copy and data** (data via content.json): `profile`, `chapters` (page ids, titles, ledes), `guide` (Louie's line per page), `places` (map landmarks), `reel` (photos/videos for the photo page), `projects` (`chapter` places each on a page; web projects also have `kind`, `stack` as `[label, value]` pairs, `features`, `links`), `models3d` (the 3D page's projects: `kind` parts (Fusion assembly + parts tour), model (spin a .glb) or video; tabs show once there are two), `process`, `tools` (tool chips for the graphic, photo, 3D and web pages), `experience`, `quotes` (hidden while empty), `about`. Content edits go here, not in JSX.
- `src/book/book.js`: pure navigation, no DOM: `PAGES`, `ROOM`, `go`/`jump`, `arrival` (which transition opens each page), `turnOrder`, hashes, wheel gate, swipe, room tour steps, where Louie stands (`besideArt`, `runTo`). Tested by `scripts/check-book.mjs`.
- `src/book/Book.jsx`: the controller. Phases closed → opening → open → closing. Owns every input (dialog choices, keys, wheel, swipe, history), the page changes and Louie's walks.
- **Page transitions:** each page has its own way in (`arrival` in book.js), used from either direction. `coverTurn` in Book covers the screen, swaps the sheets under the cover (`data-instant` on `.inside` turns the sheet transitions off for that moment), then uncovers. Graphic: brush strokes; web: code scanline; About: a dialog box grows out of Louie like a game menu, then breaks into pixel blocks (all in `src/book/transitions.js`). Photo: Louie's camera flash (`camIntro`); 3D room: he sinks into a floor portal while the screen irises shut, and rises in the room (`portalTurn`). Reduced motion always crossfades (the old folder page flip).
- `src/book/opening.js`: the cover opening/closing animation. `Cover.jsx` + `Land.jsx`: the title screen and its backdrop (decoration only). Opening: Louie steps out of the portrait, a portal opens on the ground, he jumps in and the screen dives in after him (`.book` scales about the ring). The version button (`.mode-folder`) hides on the title screen, whose menu has Classic site. `ring.js`: the pixel portal ring (also the floor portal).
- `src/book/Pages.jsx`: the five sheets and what's on each. Graphic → `Studio.jsx` (a working graphics editor; maths and undo history in `studio.js`). Photo → `Camera.jsx` (camera back + editing timeline; helpers in `reel.js`). 3D → `src/room/Room.jsx` (FLOSR in plain Three.js, Fusion-style, orbit + guided tour, lazy-loaded). Web → `WebPage.jsx` (filter by kind, pick a project; a browser window shows its screenshots and a devtools panel its stack and features; deep-linkable via `#work/<id>`). The web page's code-scanline transition prints the real `book.js` (`?raw` import). About → a game character sheet: panels framed like Louie's dialog box (character, skills linking to each page, a "quest log" of `experience`) beside the `Contact` form (`src/work.jsx`).
- `src/book/Hud.jsx` + `hud.js`: the game HUD (top left: level = page number, page name, an EXP bar that fills as pages are visited) and achievement pop-ups, each unlocked once per device (localStorage `achievements`) by a real action: opening the map, a project (`guide:present`), a FLOSR part (`room:part`), visiting every page. The HUD's `.crumb` carries `data-phase` for portal.js. hud.js also keeps the last page reached (localStorage `lastPage`: the title screen then offers Continue and New game; Continue sets the hash and opens) The sound lives in `src/sound.js` (no deps, so the classic contact form can use it): effects and a chiptune that loops through the whole game (Cover keeps it going; tab hidden suspends audio), both off by default (localStorage `sound`, `music`), all synthesized with Web Audio (no files). Effects: page blip, start, achievement jingle, Louie's talking blips (Guide), menu and dialog-choice ticks, map rustle and chime, camera shutter, portal (opening and the 3D room), typing (code transition), coin (message sent). Sound and Music toggles are on the title screen and in the HUD (HUD ones hidden on phones). The About sheet lists the achievements.
- `src/book/Ending.jsx`: the ending. On the last page Louie's Next becomes "The end" (and Next/arrow/wheel past the last page do the same): a native `<dialog>` rolls credits over the night sky (name, pages, achievements, tools: real content only) and offers Get in touch / Play again / Classic site. Unlocks the "finish" achievement.
- `src/book/Map.jsx`: the map, the site's jump-to-any-page menu. A native `<dialog>` (Book and Studio ignore keys while one is open) with a pixel overworld in SVG, one landmark per page (`places` in content.js), Louie's sprite on the current page. The Map button (top right) or the M key opens it; picking a place calls `location.assign('#<id>')`, so the page plays its own transition.
- `src/guide/`: `Guide.jsx` (Louie, his dialog box and right-click actions menu), `player.js` (sprite animation; decodes the run-length frames), `sprite.js` (generated, don't edit), `camera.js` (the pixel camera), `pixelate.js` (the cover photo turning into pixels).
- **The McLaren** (`public/models/mclaren.glb`, kind model) is the owner's Blender export with the base model's helper box, plane and 40 m stage floor stripped out (they hid the car).
- **The 3D model:** `scripts/convert-step.mjs` (dev-only: occt-import-js + glTF-Transform) turns one STEP file per part into a quantized `public/models/flosr.glb`, one node per part. `models3d[].parts[].node` must match the STEP file names.
- `src/index.css`: all styles. Brand tokens on `:root`: `--ink` #141924, `--paper` #eceef3, `--brand` #8b9cff, `--brand-strong` #4b5bd6, `--warm` #f2b880. Each `.sheet-<id>` sets its own palette (`--bg --fg --muted --accent --line --surface`). The owner found saturated ultramarine tiring: keep large backgrounds muted.
- `index.html`: fonts (Bricolage Grotesque, Geist, Geist Mono, Pixelify Sans) and Vercel Web Analytics (not on localhost).
- `api/contact.js`: Vercel function. Validates with `api/_validate.js` (files starting with `_` aren't routes), drops honeypot submissions (`company` field), emails through the Resend REST API. Needs `RESEND_API_KEY` (optional `CONTACT_TO`); without it, 503 and the form says to email directly. It sends from Resend's test sender, which only delivers to the Resend account's own email.

### The admin (/admin/)

Design: `docs/superpowers/specs/2026-12-21-admin-design.md`. A separate Vite entry (`admin/index.html`, `src/admin/`), not linked from the site, noindex. One password; edits content.json in forms (`fields.js` lists them), uploads media straight from the browser to Vercel Blob, and Publish commits content.json to GitHub so Vercel rebuilds (about a minute). An inbox lists contact messages.
- `api/admin.js`: one function, `?op=login|logout|me|content|upload|messages` (Hobby allows 12 functions). Login: `_session.js` (HMAC-signed 7-day cookie, Path=/api/admin, SameSite=Strict); 5 wrong passwords lock an IP out for 15 min (Redis). Publish validates with `_content.js` and sends the file's GitHub sha (409 if it changed meanwhile). Uploads: Blob client tokens with per-type size caps (images 5 MB, .glb 30 MB, video 25 MB, PDF 5 MB).
- `api/contact.js` saves each message to Redis (`_redis.js`, Upstash REST, no SDK) before emailing; saved but not emailed still answers 200.
- Env vars on Vercel: `ADMIN_PASSWORD`, `ADMIN_SECRET` (random, 32+ chars; changing it logs everyone out), `GITHUB_TOKEN` (fine-grained, this repo only, Contents read/write), `GITHUB_REPO` (louiea-droid/Portfolio), `GITHUB_BRANCH` (the branch Vercel deploys to production), `BLOB_READ_WRITE_TOKEN` (connect a Blob store), `KV_REST_API_URL`/`KV_REST_API_TOKEN` (Upstash Redis from the Vercel Marketplace). Missing ones make the admin say which to set.
- Test it with `npx vercel dev` (`npm run dev` has no /api). Free Blob transfer is about 10 GB a month: keep videos short, link long ones.

### Behaviours that span files

- **Deep links:** `#<page id>` opens onto that page after the intro; `#work/<project id>` skips the intro onto the project's page. Back/Forward pressed during a page change is caught up once it ends (`resync` in Book).
- **Keys:** arrows / Enter / Space / Esc turn pages unless a field, slider or button owns the key (`ownsKey`). The Studio and the guide's menu stop the keys they use.
- **Wheel:** one turn per gesture (`createWheelGate`), and only once a sheet that scrolls is at its end (`atEdge`).
- **Louie:** after a page change `settle` puts him at the right edge on the graphic and web pages; on other pages he stays in his corner. In the 3D tour, Room sends `room:part` (the part's box on screen, once the camera settles) and he walks to it the same way; while the visitor drags the model it sends `null` and he goes back to his corner. After a drag the camera stays put for 3 s, but picking a new step flies to it at once. Picking an artwork or a web project sends `guide:present`; on the graphic page he walks beside it (`goBeside`), points and talks; on the web page he waits at the right edge (desktop; his corner on phones) and only points (the panel already says it all; his box would cover the list), and Book sends `guide:tuck` so Guide tucks the current box away (clicking him brings it back). Book moves him with the CSS `translate` property so it composes with the hop and opening transforms. New moves go through `walkGuide`.
- **Reduced motion:** CSS shortens animations; pages crossfade; Louie shows each move's last frame.
- **Narrow screens** (≤720px): Studio editing is off (view only), Louie stays in his corner.

### Lint gotcha

`eslint-plugin-react-hooks` v7 flags synchronous `setState` inside effects, reading refs during render, and **mutating module-level or hook-returned objects** (including in event handlers). Keep DOM and Three.js objects in refs and change them there; Book drives animations imperatively through refs for this reason.

### Loading
- The cover should stay light (~200 kB). Pages renders every sheet at once, so heavy pages must wait: the 3D room (three.js chunk + .glb) mounts only once the visitor reaches the page before it (`warm` in Pages). Don't warm it from the opening.
- Photos in `public/` are sized for how big they show (the cover photo and cut-out are 480 px wide WebP). Full-size originals are in `docs/photo/`.

## Open content gaps

- FLOSR is a client project for dental use (owner confirmed). "Redesigned after testing" and "Revision 2" were inferred from the Fusion folder names and still need confirming.
- Cup holder (3D, part-by-part like FLOSR): waiting on a STEP export per part from Fusion 360. The `.f3d` is kept in `docs/models/` (browsers can't read it; never put it in public/).
- Web projects without screenshots or a live link: Interview Admin Panel. Graphic, photo and 3D projects still have no real images; real work via `image`/`alt`/`gallery` in `content.js` is the top priority.
- `reel` (photos and videos) is empty; the photo page shows placeholders.
- `profile.links` is empty (LinkedIn). The résumé PDF is `public/resume.pdf`, linked from the classic nav and footer.
