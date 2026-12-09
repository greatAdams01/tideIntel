"""Fetch real OpenStreetMap waterway geometry and write waterways.geojson.

The OSM map API is capped at 50,000 nodes per request, so the study area is
walked in 0.1 degree tiles and any tile that trips the cap is split into
quarters. Writes public/data/waterways.geojson; each response is cached under
.cache/osm-tiles/ (a full run is ~30 requests, 135 MB), so a retry after a
network drop costs nothing; delete that folder to force a refetch.

Usage: py -3 pipeline/fetch_osm_tiles.py
"""

import json
import math
import os
import time
import urllib.error
import urllib.request
import xml.etree.ElementTree as ET

from study_area import (CACHE_DIR, GEOJSON_OUT, LAT_MAX, LAT_MIN, LON_MAX,
                        LON_MIN, ensure_data_dir)

TILE = 0.10
CACHE = str(CACHE_DIR / "osm-tiles")
URL = ("https://api.openstreetmap.org/api/0.6/map"
       "?bbox={lon0:.5f},{lat0:.5f},{lon1:.5f},{lat1:.5f}")
UA = "niger-delta-3d/1.0 (local educational terrain model)"

LINE_CLASSES = {"river", "stream", "canal", "drain", "ditch", "riverbank"}
WIDTH_M = {"river": 260.0, "canal": 90.0, "stream": 75.0, "drain": 45.0, "ditch": 30.0}
MAIN_NAMES = ("warri", "escravos", "forcados")

nodes, ways = {}, {}
downloads = 0


def fetch(url, split_depth=0):
    """Download one tile, splitting into quarters when the API says it is too big."""
    for attempt in range(4):
        request = urllib.request.Request(url, headers={"User-Agent": UA})
        try:
            with urllib.request.urlopen(request, timeout=180) as response:
                return response.read()
        except urllib.error.HTTPError as exc:
            if "too many nodes" in exc.read().decode("utf-8", "replace").lower():
                if split_depth >= 4:
                    print("  skip a tile still too large after 4 splits", flush=True)
                    return None
                fetch_quarters([float(v) for v in url.split("bbox=")[1].split(",")],
                               split_depth + 1)
                return None
            if exc.code not in (429, 509):
                raise
            time.sleep(8 * (attempt + 1))  # rate limited: back off and retry
    raise SystemExit(f"OSM kept refusing {url}")


def fetch_quarters(bbox, depth):
    lon0, lat0, lon1, lat1 = bbox
    mid_lon, mid_lat = (lon0 + lon1) / 2, (lat0 + lat1) / 2
    for quarter in ((lon0, lat0, mid_lon, mid_lat), (mid_lon, lat0, lon1, mid_lat),
                    (lon0, mid_lat, mid_lon, lat1), (mid_lon, mid_lat, lon1, lat1)):
        tile(*quarter, depth=depth)


def tile(lon0, lat0, lon1, lat1, depth=0):
    """Fetch (or reuse) one tile and harvest its nodes and ways."""
    global downloads
    path = os.path.join(CACHE, f"{lon0:.4f}_{lat0:.4f}_{lon1:.4f}_{lat1:.4f}.xml")
    if not os.path.exists(path):
        payload = fetch(URL.format(lon0=lon0, lat0=lat0, lon1=lon1, lat1=lat1), depth)
        if payload is None:
            return
        with open(path, "wb") as f:
            f.write(payload)
        downloads += 1
        print(f"  {path[:-4]} ({len(payload) // 1024} KB)", flush=True)
        time.sleep(1.1)
    parse(path)


def parse(path):
    try:
        root = ET.parse(path).getroot()
    except ET.ParseError:
        print(f"  unreadable tile {path}", flush=True)
        return
    for node in root.iter("node"):
        nodes.setdefault(int(node.get("id")), (float(node.get("lon")), float(node.get("lat"))))
    for way in root.iter("way"):
        tags = {t.get("k"): t.get("v") for t in way.findall("tag")}
        refs = [int(nd.get("ref")) for nd in way.findall("nd")]
        if len(refs) >= 2:
            ways.setdefault(int(way.get("id")), (tags, refs))


def in_box(lon, lat):
    return LON_MIN <= lon <= LON_MAX and LAT_MIN <= lat <= LAT_MAX


def simplify(points, tolerance=0.00022):
    """Douglas-Peucker at ~25 m, iterative so long ways cannot blow the stack."""
    if len(points) < 3:
        return points
    keep = [False] * len(points)
    keep[0] = keep[-1] = True
    stack = [(0, len(points) - 1)]
    while stack:
        start, end = stack.pop()
        if end <= start + 1:
            continue
        ax, ay = points[start]
        bx, by = points[end]
        dx, dy = bx - ax, by - ay
        norm = math.hypot(dx, dy) or 1e-12
        best, best_distance = None, tolerance
        for i in range(start + 1, end):
            px, py = points[i]
            distance = abs(dy * (px - ax) - dx * (py - ay)) / norm
            if distance > best_distance:
                best, best_distance = i, distance
        if best is not None:
            keep[best] = True
            stack += [(start, best), (best, end)]
    return [point for point, kept in zip(points, keep) if kept]


def build_features():
    features = []
    for tags, refs in ways.values():
        kind = tags.get("waterway")
        if kind not in LINE_CLASSES and tags.get("natural") != "water":
            continue
        coords = [(round(nodes[r][0], 6), round(nodes[r][1], 6)) for r in refs if r in nodes]
        if len(coords) < 2 or not any(in_box(lon, lat) for lon, lat in coords):
            continue

        # natural=water and riverbank arrive as rings and stay filled polygons.
        is_polygon = len(coords) >= 4 and (tags.get("natural") == "water" or kind == "riverbank")
        name = tags.get("name", "")
        width = WIDTH_M.get(kind, 55.0)
        if tags.get("width"):
            try:
                width = max(width, float(tags["width"].split()[0].rstrip("m")))
            except ValueError:
                pass
        if any(main in name.lower() for main in MAIN_NAMES):
            width = max(width, 330.0)

        coords = simplify(coords)
        if is_polygon and coords[0] != coords[-1]:
            coords.append(coords[0])
        features.append({
            "type": "Feature",
            "properties": {"kind": "water" if tags.get("natural") == "water" else kind,
                           "name": name, "width_m": round(width, 1)},
            "geometry": {"type": "Polygon" if is_polygon else "LineString",
                         "coordinates": [coords] if is_polygon else coords},
        })
    return features


def main():
    ensure_data_dir()
    os.makedirs(CACHE, exist_ok=True)
    lon = LON_MIN
    while lon < LON_MAX - 1e-9:
        lat = LAT_MIN
        while lat < LAT_MAX - 1e-9:
            tile(round(lon, 4), round(lat, 4),
                 round(min(lon + TILE, LON_MAX), 4), round(min(lat + TILE, LAT_MAX), 4))
            lat += TILE
        lon += TILE
    print(f"{downloads} tiles downloaded, {len(ways)} ways, {len(nodes)} nodes")

    features = build_features()
    with open(GEOJSON_OUT, "w") as f:
        json.dump({"type": "FeatureCollection", "features": features}, f)

    kinds = {}
    for feature in features:
        kind = feature["properties"]["kind"]
        kinds[kind] = kinds.get(kind, 0) + 1
    print(f"{GEOJSON_OUT}: {len(features)} features {kinds}")


if __name__ == "__main__":
    main()
