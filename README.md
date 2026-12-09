# Design Portfolio

Marta Gracia's product design portfolio. Static HTML, no build step, hosted on GitHub Pages.

| Version | URL | Root |
|---------|-----|------|
| V1 | https://martuuflis.github.io/design-portfolio/ | `/` |
| V2 | https://martuuflis.github.io/design-portfolio/v2/ | `/v2/` |

- **V1**: original Framer hero with photo tilt on hover.
- **V2**: editorial hero with curtain intro ("Hello, meet Marta"), 3D photo tilt, about-section parallax, animated skills and footer.

The site was migrated from Framer as static HTML. Framer effects that broke in the export are rebuilt as small vanilla scripts in `assets/*.js` (V1) and `v2/assets/*.js` (V2).

## Structure

```
index.html                  V1 home page
v2/index.html               V2 home page
assets/                     V1 CSS, JS, images, fonts (also used by shared pages)
v2/assets/                  V2 CSS and JS
design-for-teachers.html    Case study (shared by V1 and V2)
mundimoto-website.html      Case study (shared by V1 and V2)
30-circles.html             Case study (shared by V1 and V2)
trials.html                 Trials page
admin.html                  Local admin helper
tools/                      Dev scripts
```

Changes to root `index.html` or `assets/` affect V1 only. Changes to `v2/` affect V2 only. Case study pages at the root affect both.

## Local preview

```bash
python3 tools/serve.py . 8765
```

Serves `/page` as `page.html`, like GitHub Pages. Open http://localhost:8765/ for V1 and http://localhost:8765/v2/ for V2.

## Tools

- `tools/serve.py`: local preview server.
- `tools/version_assets.py`: updates cache-busting hashes for `assets/*.css` and `assets/*.js` in `index.html`. Run it after editing any of those files:

  ```bash
  python3 tools/version_assets.py
  ```

- `tools/migrate.py`: the script used once to convert the Framer export.

## Deployment

Push to `origin main`. GitHub Pages serves the repo root automatically.
