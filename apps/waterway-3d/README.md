# Waterway 3D — the creeks around Warri

An interactive 3D model of the western Niger Delta in the browser: creeks,
tidal rivers and mangrove flats carved from real hydrography and elevation
data, rendered with [three.js](https://threejs.org).

**Study area:** 5.30–5.70° N, 5.50–6.00° E — roughly 55 × 45 km around Warri,
Effurun and Ughelli. Channels are traced from OpenStreetMap waterway centrelines
and cut into terrain sampled from SRTM 30 m elevations.

## Run it

From the repository root, after `npm ci`:

```bash
npm run dev --workspace @tideintel/waterway-3d        # http://127.0.0.1:4175
npm run build --workspace @tideintel/waterway-3d      # static site in dist/
npm run preview --workspace @tideintel/waterway-3d    # http://127.0.0.1:4176
```

Everything runs in the browser: no backend, no API keys. Drag to orbit, scroll
to zoom, right-drag to pan, and **Reset view** returns to the opening shot.

To publish the app, see [DEPLOY.md](DEPLOY.md).

## Rebuilding the data

The generated files in `public/data/` are committed, so the app runs on a fresh
clone without any network access. To regenerate them, use the Python pipeline
(Python 3.10+) from this folder:

```bash
py -3 -m pip install -r pipeline/requirements.txt   # Pillow
py -3 pipeline/build.py                            # all three steps
py -3 pipeline/build.py osm raster                 # only the steps you name
```

| Step | Script | Output | Source |
| --- | --- | --- | --- |
| Elevation | `pipeline/fetch_elevation.py` | `elevation_data.json` | OpenTopoData SRTM 30 m, 0.005° grid |
| Hydrography | `pipeline/fetch_osm_tiles.py` | `waterways.geojson` | OSM map API, 0.1° tiles |
| Raster | `pipeline/rasterize_water.py` | `water_mask.png`, `labels.json` | offline, from the GeoJSON |

The OSM step downloads about 30 tiles (~135 MB) and caches them in
`.cache/osm-tiles/`, so a retry after a network drop costs nothing; delete that
folder to force a refetch. The elevation step makes ~82 requests to a public
API at one per second, so it takes a couple of minutes.

Only the elevation, mask and label files are fetched at runtime;
`waterways.geojson` is the intermediate the raster step reads.

## How the model is made

1. **One mask does the hydrography.** `rasterize_water.py` draws every OSM
   waterway into a single north-up grayscale image, brighter for wider channels
   (rivers 255, streams 190, canals 215). It is a 2000 px wide PNG at about
   28 m/px.
2. **The terrain is carved from it.** The viewer builds a 620 × 500 plane and
   pulls each vertex down where the mask is bright, down to a −7 m bed, while
   the rest keeps its SRTM relief. Elevation is exaggerated 50× so 30 m of
   relief is visible across a 55 km model.
3. **The same mask draws the water.** Brightness becomes depth: a transparent
   plane at 1.2 m carries a colour and alpha ramp built from the mask, so wide
   rivers read darker than narrow creeks.
4. **Labels come from the pipeline.** `labels.json` holds the towns and the
   longest named rivers (≥ 9 km, at most 12), positioned at the midpoint of
   their longest mapped way.

## Changing the study area

Bounds live in two places, and they must agree:

- `pipeline/study_area.py` — `LAT_MIN/MAX`, `LON_MIN/MAX`, and the `TOWNS` list
- `src/main.js` — the same four numbers in the geography block

Change them, run `py -3 pipeline/build.py` to fetch and rasterise the new area,
then start the dev server.

## Layout

```
index.html              page shell: title, legend, scale bar, loading state
src/main.js             the three.js scene — terrain, water, labels, controls
src/style.css           panel and overlay styling
vite.config.js          relative base path, own loopback ports
public/data/            generated data the app fetches at runtime
pipeline/               Python data pipeline
DEPLOY.md               how to publish the built site
```

## Data and attribution

- **Waterways:** © [OpenStreetMap](https://www.openstreetmap.org/copyright)
  contributors, available under the
  [Open Database License](https://opendatacommons.org/licenses/odbl/1-0/).
  `waterways.geojson` and `water_mask.png` are derived from it and carry the
  same licence. The app credits OSM in its title panel — keep that credit if
  you publish a derivative.
- **Elevation:** SRTM 30 m, public domain, fetched through the
  [OpenTopoData](https://www.opentopodata.org) API.

## Limitations

This is a visualisation, not a survey:

- Channel widths are estimated per OSM class (river 260 m, stream 75 m, …),
  not measured; a `width` tag or a name like Warri/Escravos/Forcados raises it.
- There is no bathymetry: SRTM carries no water depth, so the bed is a fixed
  carve depth and the delta's real channels are far deeper.
- SRTM leaves tidal swamp as nodata; the pipeline treats those cells as sea
  level, which flattens the lowest ground.
- Coverage is limited to what OSM has mapped — mapping density varies across
  the delta.
- Vertical scale is exaggerated 50× and the plinth depth is illustrative.
