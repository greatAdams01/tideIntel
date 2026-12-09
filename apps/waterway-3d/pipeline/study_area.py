"""The single place the study area, its towns and its output files are defined.

Every pipeline script imports its bounds from here, and src/main.js repeats the
same four numbers in its geography block. Change them in both places to move the
model elsewhere.

Outputs are written into the web app's public/data/, which Vite serves at
/data/ during development and copies into dist/ when it builds.
"""

import math
from pathlib import Path

LAT_MIN, LAT_MAX = 5.30, 5.70      # 5.30-5.70 N
LON_MIN, LON_MAX = 5.50, 6.00      # 5.50-6.00 E

M_PER_DEG_LAT = 111320.0

TOWNS = [
    ("Warri", 5.517, 5.750),
    ("Effurun", 5.556, 5.783),
    ("Ughelli", 5.500, 5.975),
]

ROOT = Path(__file__).resolve().parent.parent
DATA_DIR = ROOT / "public" / "data"
CACHE_DIR = ROOT / ".cache"

ELEVATION_OUT = DATA_DIR / "elevation_data.json"
GEOJSON_OUT = DATA_DIR / "waterways.geojson"
MASK_OUT = DATA_DIR / "water_mask.png"
LABELS_OUT = DATA_DIR / "labels.json"


def ensure_data_dir():
    DATA_DIR.mkdir(parents=True, exist_ok=True)


def m_per_deg_lon():
    return M_PER_DEG_LAT * math.cos(math.radians((LAT_MIN + LAT_MAX) / 2))


def region_size_m():
    """Region size in metres: (east-west width, north-south height)."""
    return (LON_MAX - LON_MIN) * m_per_deg_lon(), (LAT_MAX - LAT_MIN) * M_PER_DEG_LAT
