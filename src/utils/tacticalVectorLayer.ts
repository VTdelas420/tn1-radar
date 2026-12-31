import type { StyleSpecification, LayerSpecification, ExpressionSpecification } from 'maplibre-gl';

/**
 * Vector basemap for the TN1 Radar: OpenFreeMap tiles (OpenStreetMap data,
 * OpenMapTiles schema, free, no key) drawn by MapLibre in our black + electric
 * blue look. Sharp at every zoom and on high-density screens.
 *
 * Zoom levels below are one more than MapLibre's own (512 px tiles), so every
 * value goes through `gl()`.
 */
export const gl = (zoom: number) => zoom - 1;

const OPENFREEMAP = 'https://tiles.openfreemap.org/planet';

const C = {
  bg: '#000000',
  water: '#041427',
  waterEdge: '#0ea5e9',
  creek: '#0c4a6e',
  highway: '#38bdf8',
  arterial: '#2b8fd6',
  street: '#1d4ed8',
  curbInner: '#01060f',
  building: '#03172a',
  buildingEdge: '#22d3ee',
};

/** Line width that grows with zoom: [zoom, px] pairs. */
export const width = (...stops: [number, number][]): ExpressionSpecification =>
  ['interpolate', ['exponential', 1.6], ['zoom'], ...stops.flatMap(([z, w]) => [gl(z), w])] as ExpressionSpecification;

// Roads only as lines: area features (squares, parking) in the same layer would be painted as solid blocks
const roadClass = (...classes: string[]): ExpressionSpecification =>
  ['all', ['==', ['geometry-type'], 'LineString'], ['match', ['get', 'class'], classes, true, false]] as unknown as ExpressionSpecification;


export function buildStyle(): StyleSpecification {
  const layers: LayerSpecification[] = [
    { id: 'bg', type: 'background', paint: { 'background-color': C.bg } },

    // Water: lakes (Paranoá) from z9, creeks from z11 (they look like cracks further out)
    {
      id: 'water',
      type: 'fill',
      source: 'omt',
      'source-layer': 'water',
      minzoom: gl(9),
      paint: { 'fill-color': C.water, 'fill-outline-color': C.waterEdge },
    },
    {
      id: 'waterway',
      type: 'line',
      source: 'omt',
      'source-layer': 'waterway',
      minzoom: gl(11),
      paint: { 'line-color': C.creek, 'line-width': width([11, 0.6], [16, 2]) },
    },

    // Buildings from z14: flat dark footprint with cyan edge (no 3D)
    {
      id: 'building',
      type: 'fill',
      source: 'omt',
      'source-layer': 'building',
      minzoom: gl(14),
      paint: {
        'fill-color': C.building,
        'fill-outline-color': C.buildingEdge,
        'fill-opacity': ['interpolate', ['linear'], ['zoom'], gl(14), 0.4, gl(16), 0.9],
      },
    },

    // Local streets from z12
    {
      id: 'street',
      type: 'line',
      source: 'omt',
      'source-layer': 'transportation',
      minzoom: gl(12),
      filter: roadClass('minor', 'service', 'tertiary'),
      layout: { 'line-cap': 'round', 'line-join': 'round' },
      paint: {
        'line-color': C.street,
        'line-width': width([12, 0.5], [15, 3], [18, 14]),
        'line-opacity': ['interpolate', ['linear'], ['zoom'], gl(12), 0.5, gl(14), 0.9],
      },
    },
    // Arterial avenues from z10
    {
      id: 'arterial',
      type: 'line',
      source: 'omt',
      'source-layer': 'transportation',
      minzoom: gl(10),
      filter: roadClass('primary', 'secondary'),
      layout: { 'line-cap': 'round', 'line-join': 'round' },
      paint: { 'line-color': C.arterial, 'line-width': width([10, 0.7], [14, 4], [18, 20]) },
    },
    // Highways (BR-040, EPTG, Eixão…) at every zoom
    {
      id: 'highway',
      type: 'line',
      source: 'omt',
      'source-layer': 'transportation',
      filter: roadClass('motorway', 'trunk'),
      layout: { 'line-cap': 'round', 'line-join': 'round' },
      paint: { 'line-color': C.highway, 'line-width': width([8, 0.8], [12, 3], [18, 26]) },
    },
    // "Meio-fio duplo": from z14 the road centre goes dark, leaving two lit curbs
    {
      id: 'road-inner',
      type: 'line',
      source: 'omt',
      'source-layer': 'transportation',
      minzoom: gl(14),
      filter: roadClass('motorway', 'trunk', 'primary', 'secondary', 'tertiary', 'minor'),
      layout: { 'line-cap': 'round', 'line-join': 'round' },
      paint: { 'line-color': C.curbInner, 'line-width': width([14, 1.2], [18, 16]) },
    },

  ];

  return {
    version: 8,
    sources: { omt: { type: 'vector', url: OPENFREEMAP } },
    layers,
  };
}
