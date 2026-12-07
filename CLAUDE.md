# Portfolio — Agent Instructions

## Repo structure

This repo serves two versions of the portfolio from a single remote (`origin`):

| Version | URL | Root path |
|---------|-----|-----------|
| V1 | `martuuflis.github.io/design-portfolio/` | `/` (repo root) |
| V2 | `martuuflis.github.io/design-portfolio/v2/` | `/v2/` |

**V1** — original Framer hero with photo tilt on hover. No curtain animation.  
**V2** — editorial hero with curtain intro ("Hello, meet Marta"), 3D photo tilt, about-section parallax, full experience.

## Rule: always clarify which version

Before making any change, **confirm whether it applies to V1, V2, or both**. If the conversation does not make this explicit, ask — do not assume.

- Changes to root `index.html` or root `assets/` affect V1 only.
- Changes to `v2/index.html` or `v2/assets/` affect V2 only.
- Changes to `design-for-teachers.html`, `mundimoto-website.html`, or other case study pages at root affect both (they are shared).

## Asset versioning

After editing any `assets/*.css` or `assets/*.js` file, run:

```bash
python3 tools/version_assets.py
```

This updates cache-busting hashes in `index.html`. For V2 assets, do the same but target `v2/index.html` — update `version_assets.py` if it doesn't handle both yet.

## Deployment

Push to `origin main`. GitHub Pages serves the repo root automatically. No build step, no CI.
