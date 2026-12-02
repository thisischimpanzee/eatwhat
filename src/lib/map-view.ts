import type { Coordinates } from './restaurants';

export function panMapCenter(center: Coordinates, zoom: number, dx: number, dy: number, displayedWidth: number): Coordinates {
  const world = 256 * 2 ** zoom;
  const lat = Math.max(-85.05112878, Math.min(85.05112878, center.lat)) * Math.PI / 180;
  const x = (center.lng + 180) / 360 * world;
  const y = (1 - Math.log(Math.tan(lat) + 1 / Math.cos(lat)) / Math.PI) / 2 * world;
  // AMap's 640px static image covers 640 map pixels even with retina scale=2.
  const ratio = 640 / Math.max(1, displayedWidth);
  const nextX = x - dx * ratio, nextY = Math.max(0, Math.min(world, y - dy * ratio));
  return { lng: ((nextX / world * 360) % 360 + 360) % 360 - 180,
    lat: Math.atan(Math.sinh(Math.PI * (1 - 2 * nextY / world))) * 180 / Math.PI };
}
