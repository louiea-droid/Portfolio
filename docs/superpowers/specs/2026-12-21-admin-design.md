# Admin for the folder portfolio

## Why

Louie edits the site's projects and media by changing `src/content.js` and redeploying. Most open content gaps are missing media (photo reel, graphic artwork, more 3D models and Blender animations), and he wants to add them himself, from a browser, without touching code. Contact messages also live only in email today: the form sends through Resend's test sender, and a failed send loses the message.

## Goals

- A password-protected admin where Louie adds, edits, reorders and removes: web/graphic/photo/3D projects (`projects`), 3D page entries (`models3d`), the photo reel (`reel`), experience (`experience`), quotes (`quotes`), tool chips (`tools`), and the About text (`about.text`) plus `profile` fields (role, pitch, availability, location, links).
- Upload images, videos and `.glb` models from the admin.
- Publish: the change goes live after Vercel rebuilds (about a minute).
- An inbox of contact messages, saved even when the email fails.

## Non-goals

- Instant publishing or live preview of unpublished changes (the rebuild is the preview).
- Converting Fusion STEP files in the browser. `scripts/convert-step.mjs` stays a local step; the admin takes the resulting `.glb`.
- Editing site structure: page order (`chapters`), Louie's lines (`guide`), map places, process steps. These stay in `content.js`.
- Multiple users, roles, or a sign-up flow. One password, one person.
- Deleting uploaded files from Blob storage (v1 only removes them from content; orphans are cheap).

## Anti-goals (a failure even if it works)

- Visitors pay for it: the cover must stay ~200 kB, nothing on the public site waits on a database or an API at load.
- The login can be brute-forced or the GitHub token leaks.
- Bad data reaches the live site and breaks a page (a missing field, a `javascript:` link).
- It invents content: the admin starts from exactly what is in the repo.
- A bandwidth bill: video files large enough to blow through the free Blob transfer.

## Constraints

- Hosting is Vercel Hobby (free, personal use). Must fit free tiers: Vercel functions, Vercel Blob (~1 GB stored, ~10 GB transfer a month), Upstash Redis free tier.
- The repo is `louiea-droid/Portfolio`; Vercel deploys from a branch (today `folder-portfolio`, later probably `main`). The branch is configuration, not code.
- Runtime dependency rule (CLAUDE.md): only React and `three` ship to visitors. Server-only packages for `/api` and packages used only in the admin bundle are allowed; CLAUDE.md gets updated to say so. Prefer plain `fetch` to REST APIs over SDKs where it's a few lines.
- `npm test` (scripts/check-book.mjs) imports `src/content.js` in Node 24 and must keep working.

## Approaches (decided: A)

- **A. Git-backed (picked).** The admin reads and writes a content file in the GitHub repo through the GitHub API; each publish is a commit and Vercel rebuilds. Media in Vercel Blob, messages in Upstash Redis. Site stays static and fast, every edit has history and can be reverted; cost is a ~1 minute delay and a GitHub token stored in Vercel.
- B. Database-backed: content in Vercel Postgres, loaded at runtime. Instant edits, but every visit waits on the database, the site breaks when it is down, and most components would change to load data. Rejected.
- C. Ready-made CMS (Decap, Sanity): least code, but the editor doesn't look like the folder and adds outside accounts. Rejected.

Louie picked A: he adds work a few times a month, so a one-minute publish is fine and the folder stays fast.

## Design

### Content split

- New `src/content.json` holds the editable data: `profile` (minus derived bits), `projects`, `models3d`, `reel`, `experience`, `quotes`, `tools`, `about.text`.
- `src/content.js` imports the JSON (`import data from './content.json' with { type: 'json' }`, works in Vite and Node 24), re-exports the same named exports as today, and keeps the hand-written parts: `chapters`, `places`, `guide`, `process`, `about.facts` (built from `profile`). No component import changes.
- The field-shape comments in `content.js` move into the admin's form hints and a short comment block in `content.js` pointing at `api/_content.js`.

### Validation (shared)

- `api/_content.js` exports `validateContent(data)`, returning `{ error }` (with the field path, e.g. `projects[3].links[0].url`) or `{ value }`. It checks: required fields per project and per `models3d` kind (same rules check-book.mjs already enforces for `models3d`), unique ids, `chapter` one of the page ids, `kind` values, text length caps, and every URL is either a site path starting with `/` or `https://` (links: `https://` or `mailto:` only). Unknown keys are rejected.
- Used by the publish function and by `npm test` (check-book.mjs runs it on the committed `content.json`), so the repo can't hold data the admin would refuse.

### Admin app

- A separate Vite entry, `admin/index.html` → served at `/admin/`. Its own small React bundle; the public `index.html` and Book's hash navigation are untouched. Not linked from the site; `noindex`.
- Looks like the folder: the dialog-box panel frame and Pixelify titles from the About page, brand tokens from `index.css` (import the `:root` tokens; don't import the whole site stylesheet).
- Screens: Login → editor with a sidebar of sections (Projects, 3D page, Photo reel, Experience, Quotes, Tools, Profile and About, Inbox). Each section is a list (add, remove, move up/down) and a form for the selected item. One "Publish" button with a count of unsaved changes; leaving with unsaved changes warns.
- 3D page entries: kind `model` or `video` take an upload. Kind `parts`: upload the `.glb` from the convert script; the admin loads it with three's GLTFLoader (admin bundle only) and lists the node names so each part gets a label and text; the tour lines are text fields.
- Uploads: images (jpg/png/webp, ≤ 5 MB), `.glb` (≤ 30 MB), video (mp4/webm, ≤ 40 MB, with a note to keep clips short and use a link for long ones). Limits enforced in the upload token, not only in the form.

### Functions (`/api`)

All admin functions check the session cookie first and return 401 without it.

- `POST /api/admin/login` `{ password }` → compares with `ADMIN_PASSWORD` in constant time; on success sets an `HttpOnly; Secure; SameSite=Strict; Path=/api/admin` cookie holding an expiry (7 days) signed with HMAC-SHA256 using `ADMIN_SECRET` (Node `crypto`, no dependency). Failed attempts are counted per IP in Redis: 5 failures lock that IP out for 15 minutes. `POST /api/admin/logout` clears it.
- `GET /api/admin/content` → reads `src/content.json` and its blob `sha` from GitHub (the branch, not the deployed copy, so a publish still building shows up).
- `PUT /api/admin/content` `{ data, sha }` → `validateContent`, then GitHub Contents API PUT with that `sha` and a commit message like `Admin: update projects, models3d`. A stale `sha` returns 409 ("Changed since you opened it; reload"). Returns the new sha.
- `POST /api/admin/upload` → Vercel Blob client-upload handshake (`handleUpload` from `@vercel/blob`): checks the session, sets allowed content types and max size per type, `addRandomSuffix`. The browser uploads straight to Blob (functions cap bodies at 4.5 MB, videos are bigger). Stored URL is the Blob `https://` URL.
- `GET /api/admin/messages`, `PATCH /api/admin/messages/:id` (read/unread), `DELETE /api/admin/messages/:id`.
- `POST /api/contact` (existing): after validation, saves `{ id, name, email, message, at, read: false }` to Redis (`LPUSH` + `LTRIM` to the newest 500), then emails as today. If the save worked the visitor gets 200 even when the email fails; if both fail, 502 as today. Honeypot and validation unchanged.

### Secrets and setup (Vercel env vars)

`ADMIN_PASSWORD`, `ADMIN_SECRET` (random 32+ bytes), `GITHUB_TOKEN` (fine-grained, this repo only, Contents read/write), `GITHUB_REPO`, `GITHUB_BRANCH`, `BLOB_READ_WRITE_TOKEN` (added by connecting a Blob store), `KV_REST_API_URL` / `KV_REST_API_TOKEN` (added by the Upstash Redis integration). Redis is called with `fetch` against Upstash's REST API, no SDK. A short setup section goes in CLAUDE.md.

### Local development

`npx vercel dev` runs the site, the admin and the functions. With env vars missing, each function answers 503 naming the missing variable, the same way contact does today.

### Testing

- `npm test` gains: `validateContent` against the committed JSON (must pass) and against broken samples (missing field, duplicate id, `javascript:` link, unknown key → each rejected); the cookie sign/verify round trip, expiry and tampering.
- Browser check of the admin at desktop and 390 px; one real publish on a preview branch before pointing it at the live branch.

## Left to the builder

- Exact admin layout and component split, and how forms map to nested fields (`stack` pairs, `links`, `gallery`).
- Whether reorder is drag or up/down buttons (up/down is fine).
- Commit message wording, cookie name, Redis key names.
- Whether `profile.email` is editable (it's public on the site either way).
