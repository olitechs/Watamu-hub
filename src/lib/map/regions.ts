/**
 * Approximate map framing for the Watamu–Malindi coast, shared by the /map
 * view and the flyover tour. These are visual bounds, not administrative or
 * survey boundaries.
 */

export type LngLat = [longitude: number, latitude: number];

export interface BoundingBox {
  west: number;
  south: number;
  east: number;
  north: number;
}

export interface CameraPreset {
  center: LngLat;
  zoom: number;
  /** Degrees above the horizon (MapLibre max is 60 unless raised). */
  pitch: number;
  /** Compass bearing in degrees. */
  bearing: number;
}

/**
 * Approximate bounding box covering Watamu, Mida Creek, Arabuko-Sokoke
 * Forest, Marafa and Malindi, with a little ocean margin for the coastline.
 */
export const watamuCoastBounds: BoundingBox = {
  west: 39.78,
  south: -3.48,
  east: 40.22,
  north: -2.92,
};

/** Centre of the approximate coast bounds. */
export const watamuCoastCenter: LngLat = [40.0, -3.2];

/**
 * Sensible camera starting points. Tuned for a mobile-first view where the
 * coast reads top-to-bottom; final framing can be adjusted once the custom
 * map style is in place.
 */
export const cameraPresets: Record<
  "overview" | "droneOrbit" | "closeUp",
  CameraPreset
> = {
  overview: {
    center: watamuCoastCenter,
    zoom: 9.8,
    pitch: 30,
    bearing: 0,
  },
  droneOrbit: {
    // Watamu Beach / Marine Park / Mida Creek cluster.
    center: [40.0, -3.33],
    zoom: 12.1,
    pitch: 60,
    bearing: -18,
  },
  closeUp: {
    // Watamu Beach shoreline.
    center: [40.0165, -3.3579],
    zoom: 14.2,
    pitch: 55,
    bearing: -10,
  },
};
