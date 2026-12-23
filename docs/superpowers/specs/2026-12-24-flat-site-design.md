# 2D site with a 2D/3D switch

## Intent

The owner wants a regular website layout (nav bar, scrolling sections) as the default, with a switch to the current folder site ("3D") and back. Recruiters and clients get a familiar, fast page first; the immersive folder stays one click away.

## Goals

- 2D is the default: sticky nav bar (Work, 3D, Graphic, Photo, About, Contact), sections on one scrolling page, current section highlighted, hamburger menu on phones.
- Sections: hero (name, roles, photo, CTAs), web projects (filter by kind, screenshots, stack, links), 3D (FLOSR info + "View in 3D" opening the room in the 3D version), graphic, photo & video (placeholders as now), about (bio, skills, experience), contact (existing form), footer.
- A "2D | 3D" switch in the 2D nav and on the 3D site. Choice remembered in localStorage; `?v=3d` / `?v=2d` in a URL wins. `#work/<id>` works in both.
- The 3D version (Book, three.js) is lazy-loaded: the 2D page never downloads it.

## Non-goals / anti-goals

- No new content: everything comes from `src/content.js` / `content.json`, so admin edits reach both versions.
- No router, no new dependencies. No changes to the folder site beyond adding the switch.
- Failure: a heavy or slow 2D page, or one that looks like a generic template; large saturated backgrounds (keep the muted palette).

## Approaches

1. **New flat components beside Book, App picks one (chosen).** Shared content, independent layouts, 3D lazy-loaded.
2. Restyle the folder sheets flat: rejected, the sheets are tied to Book's transitions and full-screen sheet model.
3. Separate `/classic` entry: rejected, makes the switch a page navigation and splits links.

## Left to the builder

Exact styling within the brand tokens, section order details, and how the hero uses Louie's sprite (one wave at most).
