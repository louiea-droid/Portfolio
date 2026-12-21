# Portfolio to-do

Saved 2026-12-21. Most of these can now be done from the admin (/admin/) once it's set up on Vercel.

## Recommended, in order

1. **Real work images:** graphic posters, photos for the reel, renders and Blender animations. This is still the biggest gap, and they can be uploaded from the admin.
2. **LinkedIn and résumé PDF links:** both can be added under Profile in the admin.
3. **Your own domain, verified in Resend.** Until then, contact emails only reach the Resend account's own email. The inbox works either way.
4. **Confirm the FLOSR description and the "Independent" label**, which were written from guesses.
5. **One or two real quotes** from the church or clients.

## Nice to have

- A short case study per web project: the problem, what was built, and a result.
- Social preview images per project, so shared `#work/` links look good.
- An email when a new message arrives in the inbox (once Resend has the domain).

## Admin setup (needed before the admin works online)

- In Vercel Storage, create a Blob store and an Upstash Redis store and connect them to the project.
- Create a fine-grained GitHub token for this repo only, with Contents set to read and write.
- In Vercel, add the environment variables `ADMIN_PASSWORD`, `ADMIN_SECRET`, `GITHUB_TOKEN`, `GITHUB_REPO` and `GITHUB_BRANCH` (the branch Vercel publishes the live site from). Details are in CLAUDE.md, "The admin".
