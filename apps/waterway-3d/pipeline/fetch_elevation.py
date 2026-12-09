"""Fetch the SRTM 30 m elevation grid for the study area.

Writes public/data/elevation_data.json: {lats, lons, elevations} on a 0.005
degree grid (~550 m), which the viewer samples bilinearly. Uses only the public
OpenTopoData API, so it runs first on a fresh checkout.

Usage: py -3 pipeline/fetch_elevation.py
"""

import json
import time
import urllib.request

from study_area import (ELEVATION_OUT, LAT_MAX, LAT_MIN, LON_MAX, LON_MIN,
                        ensure_data_dir)

STEP = 0.005
URL = "https://api.opentopodata.org/v1/srtm30m?locations="
BATCH = 100


def axis(start, end):
    n = int(round((end - start) / STEP))
    return [round(start + i * STEP, 4) for i in range(n + 1)]


def main():
    ensure_data_dir()
    lats, lons = axis(LAT_MIN, LAT_MAX), axis(LON_MIN, LON_MAX)
    points = [(lat, lon) for lat in lats for lon in lons]
    values = {}

    for start in range(0, len(points), BATCH):
        chunk = points[start:start + BATCH]
        url = URL + "|".join(f"{lat},{lon}" for lat, lon in chunk)
        req = urllib.request.Request(url, headers={"User-Agent": "niger-delta-3d/1.0"})
        for attempt in range(6):
            try:
                with urllib.request.urlopen(req, timeout=60) as response:
                    payload = json.load(response)
                break
            except Exception as exc:  # rate limit or transient network error
                print(f"  retry {attempt + 1}: {exc}", flush=True)
                time.sleep(3 * (attempt + 1))
        else:
            raise SystemExit(f"giving up on batch starting at index {start}")

        for result in payload["results"]:
            location = result["location"]
            key = (round(location["lat"], 4), round(location["lng"], 4))
            elevation = result.get("elevation")
            # SRTM leaves tidal swamp as nodata; treat it as sea level.
            values[key] = 0.0 if elevation is None else max(0.0, float(elevation))

        print(f"  batch {start // BATCH + 1}/{len(points) // BATCH + 1}", flush=True)
        time.sleep(1.1)  # the public API allows one request per second

    grid = [[values.get((lat, lon), 0.0) for lon in lons] for lat in lats]
    with open(ELEVATION_OUT, "w") as f:
        json.dump({"lats": lats, "lons": lons, "elevations": grid}, f)

    flat = [value for row in grid for value in row]
    print(f"{ELEVATION_OUT}: {len(lats)} x {len(lons)} grid, "
          f"{min(flat):.0f}-{max(flat):.0f} m")


if __name__ == "__main__":
    main()
