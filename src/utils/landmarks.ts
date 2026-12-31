/**
 * The sights of the DF on the big map. The replicas are in `src/lib/landmarkLayer.ts`, loaded apart.
 * Spots and turns from OpenStreetMap. `size` is how much larger than life each one is, among the
 * streets and seen from above: at most five times more from above, and only as much as its base
 * fits in its own ground, short of the streets. `tall` stretches those with no room around; the
 * `upright` ones lean back when seen from above, so that they still show their front.
 */
export type LandmarkId = 'clock' | 'waterTower' | 'jk' | 'tvTower' | 'cathedral' | 'congress' | 'bridge' | 'stadium' | 'memorial';

export const LANDMARKS: { id: LandmarkId; lat: number; lng: number; size: [number, number]; tall?: number; upright?: boolean; /** Compass heading of the replica's right side */ right: number }[] = [
  { id: 'clock', lat: -15.8330932, lng: -48.0567191, size: [8, 22], upright: true, right: 70 },
  { id: 'waterTower', lat: -15.81709, lng: -48.10525, size: [2.6, 9], upright: true, right: 90 },
  { id: 'jk', lat: -15.7843544, lng: -47.9130986, size: [5, 14], upright: true, right: 18 },
  { id: 'memorial', lat: -15.7843544, lng: -47.9130986, size: [1.15, 1.4], tall: 2.2, right: 18 },
  { id: 'tvTower', lat: -15.790738, lng: -47.892979, size: [1.5, 1.8], upright: true, right: 90 },
  { id: 'cathedral', lat: -15.798344, lng: -47.875546, size: [2, 3.1], tall: 1.25, upright: true, right: 90 },
  { id: 'congress', lat: -15.799698, lng: -47.864147, size: [1, 1], tall: 1.3, right: 108 },
  { id: 'bridge', lat: -15.8239, lng: -47.82944, size: [1, 1], right: 90 },
  { id: 'stadium', lat: -15.78351, lng: -47.899369, size: [1, 1], tall: 1.25, right: 90 },
];

/** The plain blocks the map already had where a replica stands (ids of the tiles) */
export const REPLACED_BUILDINGS = [
  204498910, 14995015122,
  416483422,
  209679920, 8265743680,
  2793279050, 8254999202, 8254999222, 8254999212, 1283609532, 1283609542, 4299134662, 2308444900,
  37495550, 37495553,
];

/** The replicas come up as the map reaches a city: a mere hint before, solid from here on */
export const LANDMARK_SOLID = 12;
const HINT = 0.05;
export const landmarkStrength = (zoom: number) => Math.min(1, Math.max(HINT, 1 - (LANDMARK_SOLID - zoom)));

const [ABOVE, STREETS] = [13, 14.8];
export const landmarkScale = ([near, above]: [number, number], zoom: number) => above * (near / above) ** Math.min(1, Math.max(0, (zoom - ABOVE) / (STREETS - ABOVE)));

/** Low buildings at the feet of these two make room for them (metres) */
export const CLEARINGS = (['clock', 'waterTower'] as const).map((id) => {
  const { lng, lat } = LANDMARKS.find((l) => l.id === id)!;
  return { spot: { type: 'Point', coordinates: [lng, lat] } satisfies GeoJSON.Point, radius: id === 'clock' ? 30 : 38 };
});

/** Around the Ponte JK: its flat road gives way to the replica */
export const BRIDGE_AREA: GeoJSON.Polygon = {
  type: 'Polygon',
  coordinates: [[[-47.8345, -15.8185], [-47.8315, -15.8175], [-47.826, -15.8285], [-47.8285, -15.8296], [-47.8345, -15.8185]]],
};
