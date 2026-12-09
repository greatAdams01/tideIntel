"""Rasterise public/data/waterways.geojson into the mask and labels the viewer reads.

  water_mask.png  8-bit channel coverage, north up, exact lon/lat bbox
  labels.json     town labels and the longest named rivers

Wider channels are drawn brighter, and the viewer treats brightness as depth:
it carves the bed and colours the water from this one image.

Usage: py -3 pipeline/rasterize_water.py
"""

import json
import math

from PIL import Image, ImageDraw, ImageFilter

from study_area import (GEOJSON_OUT, LABELS_OUT, LAT_MAX, LAT_MIN, LON_MAX,
                        LON_MIN, MASK_OUT, TOWNS, ensure_data_dir,
                        region_size_m)

MASK_WIDTH = 2000        # px across the study area (~28 m/px)
SUPERSAMPLE = 2          # draw at 2x, then downsample for clean edges
BLUR = 0.7
MIN_LABEL_KM = 9         # shorter named creeks just crowd the scene
MAX_LABELS = 12

# Brightness per class: the big channels read as the deepest water.
INTENSITY = {"river": 255, "water": 255, "canal": 215, "stream": 190,
             "drain": 170, "ditch": 150}
DEFAULT_INTENSITY = 170


def main():
    ensure_data_dir()
    with open(GEOJSON_OUT) as f:
        features = json.load(f)["features"]

    width_m, height_m = region_size_m()
    w = MASK_WIDTH
    h = round(w * height_m / width_m)
    metres_per_px = width_m / w
    size = (w * SUPERSAMPLE, h * SUPERSAMPLE)

    def to_px(lon, lat):
        return ((lon - LON_MIN) / (LON_MAX - LON_MIN) * size[0],
                (LAT_MAX - lat) / (LAT_MAX - LAT_MIN) * size[1])

    # Draw faint classes first so a river crossing a ditch keeps its brighter
    # value: a single image is enough because overlaps only ever widen.
    features.sort(key=lambda f: INTENSITY.get(f["properties"]["kind"], DEFAULT_INTENSITY))
    canvas = Image.new("L", size, 0)
    draw = ImageDraw.Draw(canvas)

    total = {}      # river name -> summed length in superpixel units
    midpoint = {}   # river name -> px of its longest mapped way

    for feature in features:
        props = feature["properties"]
        intensity = INTENSITY.get(props["kind"], DEFAULT_INTENSITY)
        line_width = max(1, round(props["width_m"] / metres_per_px * SUPERSAMPLE))
        geometry = feature["geometry"]

        if geometry["type"] == "Polygon":
            ring = [to_px(lon, lat) for lon, lat in geometry["coordinates"][0]]
            if len(ring) >= 3:
                draw.polygon(ring, fill=intensity)
                draw.line(ring, fill=intensity, width=line_width)
            continue

        points = [to_px(lon, lat) for lon, lat in geometry["coordinates"]]
        if len(points) < 2:
            continue
        length = sum(math.hypot(x1 - x0, y1 - y0)
                     for (x0, y0), (x1, y1) in zip(points, points[1:]))
        if length < 2:      # a speck, not a channel
            continue
        draw.line(points, fill=intensity, width=line_width, joint="curve")

        name = props.get("name", "").strip()
        if name:
            total[name] = total.get(name, 0.0) + length
            if length > midpoint.get(name, (0.0,))[0]:
                midpoint[name] = (length, points[len(points) // 2])

    mask = canvas.resize((w, h), Image.LANCZOS).filter(ImageFilter.GaussianBlur(BLUR))
    mask.save(MASK_OUT)
    water = sum(mask.histogram()[61:]) / (w * h)
    print(f"{MASK_OUT}: {w} x {h}, {water:.1%} water")

    rivers = []
    for name, length in sorted(total.items(), key=lambda item: -item[1]):
        km = length / SUPERSAMPLE * metres_per_px / 1000
        if km < MIN_LABEL_KM or len(rivers) >= MAX_LABELS:
            break
        px, py = midpoint[name][1]
        lon = min(max(LON_MIN + px / size[0] * (LON_MAX - LON_MIN), LON_MIN + 0.01), LON_MAX - 0.01)
        lat = min(max(LAT_MAX - py / size[1] * (LAT_MAX - LAT_MIN), LAT_MIN + 0.01), LAT_MAX - 0.01)
        rivers.append({"name": name, "lon": round(lon, 4), "lat": round(lat, 4), "km": round(km, 1)})

    labels = {"towns": [{"name": name, "lat": lat, "lon": lon} for name, lat, lon in TOWNS],
              "rivers": rivers}
    with open(LABELS_OUT, "w") as f:
        json.dump(labels, f, indent=1)
    print(f"{LABELS_OUT}: {len(TOWNS)} towns, {len(rivers)} rivers")


if __name__ == "__main__":
    main()
