"""Real-world OpenStreetMap, Overpass API, and OSRM geospatial helpers for GoldenGrid.

Maps NH-48 KM 35-58 chainage (Nelamangala West to Dobbaspet / Hirehalli, Karnataka)
onto verified OpenStreetMap road geometry while caching Overpass and OSRM queries.
"""

from __future__ import annotations

import math
import os
import time
from typing import Any, Optional
import httpx

# Configurable open-source endpoints (no paid APIs)
TILE_URL = os.environ.get("GOLDENGRID_TILE_URL", "https://tile.openstreetmap.org/{z}/{x}/{y}.png")
TILE_ATTRIBUTION = os.environ.get(
    "GOLDENGRID_TILE_ATTRIBUTION",
    '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
)
OSRM_BASE_URL = os.environ.get("GOLDENGRID_OSRM_URL", "https://router.project-osrm.org").rstrip("/")
OVERPASS_URL = os.environ.get("GOLDENGRID_OVERPASS_URL", "https://overpass-api.de/api/interpreter")
USER_AGENT = "GoldenGridPrototype/1.0 (Emergency Corridor Simulation)"

KM_START = 35.0
KM_END = 58.0

# Verified real-world NH-48 geometry points from OSRM (KM 35 -> KM 58) in [lat, lng]
NH48_CORRIDOR_LATLNG: list[tuple[float, float]] = [
    (13.11660, 77.37269),
    (13.12134, 77.36817),
    (13.12742, 77.36231),
    (13.13125, 77.35869),
    (13.13334, 77.35674),
    (13.13621, 77.35441),
    (13.13899, 77.35118),
    (13.14197, 77.34726),
    (13.14531, 77.34277),
    (13.14775, 77.33982),
    (13.15240, 77.33455),
    (13.15596, 77.32864),
    (13.15868, 77.32479),
    (13.16190, 77.32025),
    (13.16816, 77.31150),
    (13.17103, 77.30737),
    (13.17377, 77.30267),
    (13.17598, 77.29837),
    (13.17756, 77.29509),
    (13.18029, 77.29082),
    (13.18268, 77.28713),
    (13.18531, 77.28440),
    (13.18774, 77.28198),
    (13.19276, 77.27695),
    (13.19725, 77.27233),
    (13.20437, 77.26527),
    (13.21113, 77.25851),
    (13.21580, 77.25387),
    (13.21808, 77.25146),
    (13.22221, 77.24654),
    (13.23089, 77.24058),
    (13.23763, 77.23816),
    (13.24208, 77.23203),
    (13.24713, 77.22559),
    (13.24920, 77.22217),
    (13.25117, 77.22021),
    (13.25571, 77.21430),
    (13.25665, 77.21250),
]

CORRIDOR_BBOX = (13.08, 77.14, 13.30, 77.42)  # south, west, north, east


def _haversine_km(lat1: float, lng1: float, lat2: float, lng2: float) -> float:
    r = 6371.0
    p1, p2 = math.radians(lat1), math.radians(lat2)
    dp = math.radians(lat2 - lat1)
    dl = math.radians(lng2 - lng1)
    a = math.sin(dp / 2) ** 2 + math.cos(p1) * math.cos(p2) * math.sin(dl / 2) ** 2
    return 2 * r * math.atan2(math.sqrt(a), math.sqrt(max(0.0, 1 - a)))


def _cumulative_distances() -> list[float]:
    dists = [0.0]
    for i in range(1, len(NH48_CORRIDOR_LATLNG)):
        lat1, lng1 = NH48_CORRIDOR_LATLNG[i - 1]
        lat2, lng2 = NH48_CORRIDOR_LATLNG[i]
        dists.append(dists[-1] + _haversine_km(lat1, lng1, lat2, lng2))
    return dists


_CUM_DISTS = _cumulative_distances()
_TOTAL_POLY_KM = _CUM_DISTS[-1] or 1.0


def km_to_nh48_latlng(km_marker: float, lateral_offset: float = 0.0) -> tuple[float, float]:
    """Interpolate a highway KM marker (35..58) onto the real NH-48 corridor geometry."""
    t = max(0.0, min(1.0, (km_marker - KM_START) / (KM_END - KM_START)))
    target_d = t * _TOTAL_POLY_KM

    lat, lng = NH48_CORRIDOR_LATLNG[-1]
    for i in range(1, len(_CUM_DISTS)):
        if _CUM_DISTS[i] >= target_d:
            seg_len = max(1e-9, _CUM_DISTS[i] - _CUM_DISTS[i - 1])
            frac = (target_d - _CUM_DISTS[i - 1]) / seg_len
            lat1, lng1 = NH48_CORRIDOR_LATLNG[i - 1]
            lat2, lng2 = NH48_CORRIDOR_LATLNG[i]
            lat = lat1 + frac * (lat2 - lat1)
            lng = lng1 + frac * (lng2 - lng1)
            break

    # Apply small perpendicular offset (~400m per unit) for off-highway facilities
    lat += lateral_offset * 0.0035
    lng += lateral_offset * 0.0030
    return round(lat, 5), round(lng, 5)


def build_corridor_geojson() -> dict[str, Any]:
    coords = [[lng, lat] for lat, lng in NH48_CORRIDOR_LATLNG]
    lats = [p[0] for p in NH48_CORRIDOR_LATLNG]
    lngs = [p[1] for p in NH48_CORRIDOR_LATLNG]
    return {
        "type": "FeatureCollection",
        "features": [
            {
                "type": "Feature",
                "properties": {
                    "name": "NH-48 Monitored Corridor",
                    "highway": "NH-48",
                    "km_start": KM_START,
                    "km_end": KM_END,
                    "source": "OpenStreetMap / OSRM Geometry",
                },
                "geometry": {
                    "type": "LineString",
                    "coordinates": coords,
                },
            }
        ],
        "bounds": [[min(lats), min(lngs)], [max(lats), max(lngs)]],
    }


class GeoCacheService:
    """TTL-cached client for Overpass API and OSRM road routing."""

    def __init__(self) -> None:
        self._hospitals_cache: Optional[tuple[float, dict[str, Any]]] = None
        self._infra_cache: Optional[tuple[float, dict[str, Any]]] = None
        self._route_cache: dict[str, tuple[float, dict[str, Any]]] = {}

    def get_config(self) -> dict[str, Any]:
        return {
            "tile_url": TILE_URL,
            "tile_attribution": TILE_ATTRIBUTION,
            "osrm_url": OSRM_BASE_URL,
            "overpass_url": OVERPASS_URL,
            "corridor": {
                "highway": "NH-48",
                "km_start": KM_START,
                "km_end": KM_END,
                "length_km": round(_TOTAL_POLY_KM, 1),
            },
            "corridor_geojson": build_corridor_geojson(),
        }

    async def get_overpass_hospitals(self) -> dict[str, Any]:
        now = time.time()
        if self._hospitals_cache and (now - self._hospitals_cache[0]) < 900:
            return {**self._hospitals_cache[1], "cached": True}

        s, w, n, e = CORRIDOR_BBOX
        query = (
            f'[out:json][timeout:12];'
            f'(node["amenity"="hospital"]({s},{w},{n},{e});'
            f'way["amenity"="hospital"]({s},{w},{n},{e}););'
            f'out center 30;'
        )

        try:
            async with httpx.AsyncClient(timeout=14.0) as client:
                resp = await client.post(
                    OVERPASS_URL,
                    data={"data": query},
                    headers={"User-Agent": USER_AGENT},
                )
            if resp.status_code != 200 or not resp.text.strip().startswith("{"):
                raise RuntimeError(f"Overpass returned HTTP {resp.status_code}")

            elements = resp.json().get("elements", [])
            hospitals: list[dict[str, Any]] = []
            seen_names: set[str] = set()
            for el in elements:
                tags = el.get("tags", {})
                name = tags.get("name") or tags.get("official_name")
                if not name or name in seen_names:
                    continue
                lat = el.get("lat") or el.get("center", {}).get("lat")
                lng = el.get("lon") or el.get("center", {}).get("lon")
                if lat is None or lng is None:
                    continue
                seen_names.add(name)
                # Never infer clinical readiness, beds, trauma, or acceptance from OSM
                hospitals.append(
                    {
                        "osm_id": f"OSM-{el.get('type', 'node')}-{el.get('id')}",
                        "name": name,
                        "lat": round(float(lat), 5),
                        "lng": round(float(lng), 5),
                        "address": tags.get("addr:full") or tags.get("addr:street") or tags.get("addr:city") or "",
                        "emergency_readiness": "UNKNOWN",
                        "verification_status": "UNVERIFIED",
                        "patient_acceptance": "UNKNOWN",
                        "capabilities": [],
                        "source": "OpenStreetMap (Overpass API)",
                    }
                )

            payload = {
                "status": "ok",
                "source": "Overpass API",
                "cached": False,
                "fetched_at": int(now),
                "hospitals": hospitals,
            }
            self._hospitals_cache = (now, payload)
            return payload
        except Exception as exc:
            if self._hospitals_cache:
                return {
                    **self._hospitals_cache[1],
                    "cached": True,
                    "stale": True,
                    "warning": f"Overpass refresh failed ({exc}); serving cached OSM directory.",
                }
            return {
                "status": "unavailable",
                "source": "Overpass API",
                "cached": False,
                "hospitals": [],
                "error": f"Overpass hospital directory unavailable ({exc}). Displaying backend-monitored facilities only.",
            }

    async def get_overpass_infrastructure(self) -> dict[str, Any]:
        now = time.time()
        if self._infra_cache and (now - self._infra_cache[0]) < 1800:
            return {**self._infra_cache[1], "cached": True}

        s, w, n, e = CORRIDOR_BBOX
        query = (
            f'[out:json][timeout:12];'
            f'(way["highway"~"^(primary|secondary)$"]({s},{w},{n},{e}););'
            f'out geom 25;'
        )
        try:
            async with httpx.AsyncClient(timeout=14.0) as client:
                resp = await client.post(
                    OVERPASS_URL,
                    data={"data": query},
                    headers={"User-Agent": USER_AGENT},
                )
            if resp.status_code != 200 or not resp.text.strip().startswith("{"):
                raise RuntimeError(f"Overpass returned HTTP {resp.status_code}")

            features: list[dict[str, Any]] = []
            for el in resp.json().get("elements", []):
                geom = el.get("geometry") or []
                if len(geom) < 2:
                    continue
                tags = el.get("tags", {})
                features.append(
                    {
                        "type": "Feature",
                        "properties": {
                            "osm_id": el.get("id"),
                            "name": tags.get("name") or tags.get("ref") or "Feeder Road",
                            "highway": tags.get("highway"),
                        },
                        "geometry": {
                            "type": "LineString",
                            "coordinates": [[pt["lon"], pt["lat"]] for pt in geom],
                        },
                    }
                )
            payload = {
                "status": "ok",
                "source": "Overpass API",
                "cached": False,
                "geojson": {"type": "FeatureCollection", "features": features},
            }
            self._infra_cache = (now, payload)
            return payload
        except Exception as exc:
            if self._infra_cache:
                return {**self._infra_cache[1], "cached": True, "stale": True}
            return {
                "status": "unavailable",
                "source": "Overpass API",
                "cached": False,
                "geojson": {"type": "FeatureCollection", "features": []},
                "error": str(exc),
            }

    async def get_osrm_route(
        self,
        origin_lat: float,
        origin_lng: float,
        dest_lat: float,
        dest_lng: float,
        alternatives: bool = True,
    ) -> dict[str, Any]:
        key = f"{origin_lat:.3f},{origin_lng:.3f}->{dest_lat:.3f},{dest_lng:.3f}:alt={int(alternatives)}"
        now = time.time()
        cached = self._route_cache.get(key)
        if cached and (now - cached[0]) < 120:
            return {**cached[1], "cached": True}

        alt_flag = "true" if alternatives else "false"
        url = (
            f"{OSRM_BASE_URL}/route/v1/driving/"
            f"{origin_lng},{origin_lat};{dest_lng},{dest_lat}"
            f"?overview=full&geometries=geojson&alternatives={alt_flag}"
        )
        try:
            async with httpx.AsyncClient(timeout=10.0) as client:
                resp = await client.get(url, headers={"User-Agent": USER_AGENT})
            if resp.status_code != 200:
                raise RuntimeError(f"OSRM HTTP {resp.status_code}")

            data = resp.json()
            if data.get("code") != "Ok" or not data.get("routes"):
                raise RuntimeError(data.get("message") or "No OSRM route found")

            routes: list[dict[str, Any]] = []
            for idx, rt in enumerate(data["routes"]):
                routes.append(
                    {
                        "index": idx,
                        "is_alternative": idx > 0,
                        "distance_km": round(rt["distance"] / 1000.0, 2),
                        "duration_min": round(rt["duration"] / 60.0, 1),
                        "geometry": rt["geometry"],
                    }
                )

            payload = {
                "status": "ok",
                "source": "OSRM Road Routing",
                "is_live_traffic": False,
                "duration_note": "OSRM free-flow baseline estimate (not live traffic-adjusted)",
                "origin": {"lat": origin_lat, "lng": origin_lng},
                "destination": {"lat": dest_lat, "lng": dest_lng},
                "routes": routes,
                "cached": False,
            }
            self._route_cache[key] = (now, payload)
            return payload
        except Exception as exc:
            if cached:
                return {**cached[1], "cached": True, "stale": True}
            return {
                "status": "unavailable",
                "source": "OSRM Road Routing",
                "is_live_traffic": False,
                "routes": [],
                "error": f"OSRM routing unavailable ({exc})",
            }


geo_service = GeoCacheService()
