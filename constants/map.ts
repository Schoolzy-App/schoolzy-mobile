import type { StyleSpecification } from "@maplibre/maplibre-react-native";

/**
 * Map tiles — the single place to change where map imagery comes from.
 *
 * Today: OpenStreetMap's public raster tiles (free, no API key). Their usage
 * policy allows light use with visible attribution but forbids heavy/bulk
 * traffic, so move to our self-hosted tile server before bus tracking goes
 * wide: set `EXPO_PUBLIC_MAP_TILE_URL` (and the attribution if it changes) or
 * edit the defaults below. No Google / paid tile services.
 */
export const MAP_TILE_URL =
  process.env.EXPO_PUBLIC_MAP_TILE_URL ||
  "https://tile.openstreetmap.org/{z}/{x}/{y}.png";

/** Shown on every map, always visible. Required by the OSM tile policy. */
export const MAP_ATTRIBUTION =
  process.env.EXPO_PUBLIC_MAP_ATTRIBUTION || "© OpenStreetMap contributors";

/** Opened when the attribution is tapped. */
export const MAP_ATTRIBUTION_URL = "https://www.openstreetmap.org/copyright";

/** Highest zoom the tile server serves (OSM: 19). */
export const MAP_TILE_MAX_ZOOM = 19;

/** Zoom used when centring on one pin (street level). */
export const MAP_PIN_ZOOM = 16;

/** Raster-only MapLibre style built from the constants above. */
export const MAP_STYLE: StyleSpecification = {
  version: 8,
  sources: {
    base: {
      type: "raster",
      tiles: [MAP_TILE_URL],
      tileSize: 256,
      maxzoom: MAP_TILE_MAX_ZOOM,
      attribution: MAP_ATTRIBUTION,
    },
  },
  layers: [{ id: "base", type: "raster", source: "base" }],
};
