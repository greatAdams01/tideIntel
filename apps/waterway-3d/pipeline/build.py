"""Rebuild the web app's data files, in dependency order.

    py -3 pipeline/build.py                  # every step
    py -3 pipeline/build.py osm raster       # only the steps whose script name matches

The elevation step only touches OpenTopoData, the OSM step caches its downloads
under .cache/osm-tiles/, and the raster step runs offline from waterways.geojson.
Outputs land in public/data/, which Vite serves to the app.

Needs Pillow: py -3 -m pip install -r pipeline/requirements.txt
"""

import subprocess
import sys
from pathlib import Path

from study_area import DATA_DIR, ensure_data_dir

HERE = Path(__file__).resolve().parent

STEPS = [
    ("fetch_elevation.py", "elevation_data.json"),
    ("fetch_osm_tiles.py", "waterways.geojson"),
    ("rasterize_water.py", "water_mask.png + labels.json"),
]


def main():
    wanted = sys.argv[1:]
    ensure_data_dir()
    for script, output in STEPS:
        if wanted and not any(word in script for word in wanted):
            continue
        print(f"\n== {script} -> {output}", flush=True)
        subprocess.run([sys.executable, str(HERE / script)], check=True, cwd=HERE)

    print(f"\nDone. {DATA_DIR} is up to date; run the app with: npm run dev")


if __name__ == "__main__":
    main()
