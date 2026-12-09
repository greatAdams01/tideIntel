# Deploy the waterway 3D app

The app is a static site. The build writes plain HTML, JS and the data files to
`dist/`. Any host that can serve files can serve it: there is no backend, no
database and no API key.

## What the host must do

1. Install dependencies from the repository root. `npm ci` installs every
   workspace, including this one.
2. Build this workspace. Output goes to `apps/waterway-3d/dist/`.
3. Publish that folder.

| Setting | Value |
| --- | --- |
| Root directory | repository root |
| Install command | `npm ci` |
| Build command | `npm run build --workspace @tideintel/waterway-3d` |
| Output directory | `apps/waterway-3d/dist` |
| Node version | 22 or later (`.nvmrc`, `engines` in `package.json`) |

Do not set the root directory to `apps/waterway-3d`. The workspace needs the
root `package-lock.json` to install.

`vite.config.js` sets `base: './'`, so the build works at a domain root or under
a subpath such as `/waterway-3d/` without a second build.

The four files in `public/data/` (about 720 KB) are committed and are copied
into `dist/data/` at build time. The pipeline runs on your machine only; the
host does not need Python.

## Build locally first

```bash
npm ci
npm run build --workspace @tideintel/waterway-3d
npx vite preview --config apps/waterway-3d/vite.config.js
```

Or, from `apps/waterway-3d`:

```bash
npm run build
npm run preview     # http://127.0.0.1:4176
```

Check that the scene draws and that the browser console shows no 404 for
`data/elevation_data.json`. Then publish `apps/waterway-3d/dist/` as it is.

## Option A: GitHub Pages

The repository has no pages workflow yet, so add one. Put this file at
`.github/workflows/pages.yml`:

```yaml
name: Pages
on:
  push:
    branches: [master]
    paths:
      - 'apps/waterway-3d/**'
      - 'package-lock.json'
  workflow_dispatch:

permissions:
  contents: read
  pages: write
  id-token: write

jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 24
          cache: npm
      - run: npm ci
      - run: npm run build --workspace @tideintel/waterway-3d
      - uses: actions/configure-pages@v5
      - uses: actions/upload-pages-artifact@v3
        with:
          path: apps/waterway-3d/dist
  deploy:
    needs: build
    runs-on: ubuntu-latest
    environment:
      name: github-pages
      url: ${{ steps.deployment.outputs.page_url }}
    steps:
      - id: deployment
        uses: actions/deploy-pages@v4
```

Then set **Settings → Pages → Source** to **GitHub Actions**. The site appears
at `https://<owner>.github.io/tideIntel/`. The relative base path makes the
subpath work without a change.

The `checks.yml` workflow also builds this app on every push, so a broken build
shows up before the pages job runs.

## Option B: Cloudflare Pages, Netlify or Vercel

Use the settings table above. Example for Netlify (`netlify.toml` at the repo
root):

```toml
[build]
  command = "npm run build --workspace @tideintel/waterway-3d"
  publish = "apps/waterway-3d/dist"
```

On Cloudflare Pages, choose the "Vite" preset, then replace the build command
and the output directory with the values in the table.

On Vercel, import the repository and set the same three values. Keep the
framework preset on "Vite" so no server function is added.

## Option C: any static host or file server

Run the build, then copy `dist/` to the host:

```bash
npm ci
npm run build --workspace @tideintel/waterway-3d
scp -r apps/waterway-3d/dist/* user@server:/var/www/waterway-3d/
```

`dist/` is self-contained. You can also open it from a local web server
(`npx serve apps/waterway-3d/dist`); opening `index.html` from the file system
does not work, because the browser blocks the data fetch.

## After you deploy

- Keep the OpenStreetMap credit in the title panel. The water data is ODbL. See
  "Data and attribution" in `README.md`.
- The page needs WebGL. Most desktop and recent mobile browsers have it.
- The app fetches three data files at runtime: `elevation_data.json` (47 KB),
  `water_mask.png` (440 KB) and `labels.json` (1 KB).
- `waterways.geojson` (231 KB) is the input of the raster step and is never
  fetched at runtime. You can delete it from the upload to save space.
