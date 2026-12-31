import type { ExpressionSpecification, LayerSpecification, StyleSpecification } from 'maplibre-gl';
import { DF_ADMINISTRATIVE_REGIONS } from './releaseValidation';
import { ENTORNO_CITIES } from '../config/region';
import { BRIDGE_AREA, CLEARINGS, LANDMARK_SOLID, REPLACED_BUILDINGS } from './landmarks';
import { buildStyle } from './tacticalVectorLayer';

/**
 * The big map, in 3D: the flat map of `tacticalVectorLayer.ts` with solid
 * buildings, the state borders dashed and its cities lit, and the names of the places. Zooms
 * here are MapLibre's own.
 */

/** Where buildings start to rise, and where they reach their full height */
const RISE = [12.6, 13.6] as const;

export interface Neighbourhood {
  name: string;
  city: string;
  lat: number;
  lng: number;
  /** 1 = neighbourhood, 2 = small unit, such as one superquadra */
  tier: number;
}

const EMPTY: GeoJSON.FeatureCollection = { type: 'FeatureCollection', features: [] };

export function neighbourhoodPoints(list: Neighbourhood[]): GeoJSON.FeatureCollection {
  return {
    type: 'FeatureCollection',
    features: list.map((n) => ({
      type: 'Feature',
      properties: { name: n.name, tier: n.tier },
      geometry: { type: 'Point', coordinates: [n.lng, n.lat] },
    })),
  };
}

/** The names that hold the map from afar; the others wait for the zoom */
const MAIN = ['Brasília', 'Ceilândia', 'Sobradinho', 'Planaltina', 'Gama', 'São Sebastião', 'Brazlândia', 'Luziânia', 'Formosa', 'Águas Lindas', 'Alexânia', 'Santo Antônio'];

const places: GeoJSON.FeatureCollection = {
  type: 'FeatureCollection',
  features: [...DF_ADMINISTRATIVE_REGIONS, ...ENTORNO_CITIES].map((c, order) => ({
    type: 'Feature',
    properties: {
      // "Brasília (Plano Piloto)" is just Brasília here
      name: c.n.replace(/ \(.*/, ''),
      order,
      main: MAIN.some((m) => c.n.startsWith(m)), entorno: order >= DF_ADMINISTRATIVE_REGIONS.length,
    },
    geometry: { type: 'Point', coordinates: [c.lng, c.lat] },
  })),
};

const GROUND = { far: '#071538', near: '#02050f', urban: '#2a55cf' };


/** One opacity seen from afar and another among the buildings */
const far = (from: number, to: number): ExpressionSpecification => ['interpolate', ['linear'], ['zoom'], 10.5, from, 13.5, to];

const label = (size: ExpressionSpecification | number) => ({
  'text-field': ['get', 'name'] as ExpressionSpecification,
  // Without `glyphs` in the style, MapLibre draws the text with the fonts of the device
  'text-font': ['Helvetica Neue, Helvetica, Arial, sans-serif'],
  'text-size': size,
  'text-max-width': 8,
  'text-padding': 10,
});

/** Which cities show their name: the main ones, those with something on them and, closer, all */
export const placesFilter = (busy: string[]) =>
  ['any', ['get', 'main'], ['in', ['get', 'name'], ['literal', busy]], ['>=', ['zoom'], 9.7]] as unknown as ExpressionSpecification;

/** The flat road of the Ponte JK leaves as its replica rises */
function besideBridge(l: LayerSpecification): LayerSpecification {
  if (!('source-layer' in l) || l['source-layer'] !== 'transportation') return l;
  const clear = ['any', ['<', ['zoom'], LANDMARK_SOLID], ['!=', ['get', 'brunnel'], 'bridge'], ['!', ['within', BRIDGE_AREA]]];
  return { ...l, filter: (l.filter ? ['all', l.filter, clear] : clear) } as LayerSpecification;
}

export function cityMapStyle(): StyleSpecification {
  const flat = buildStyle();
  const layers: LayerSpecification[] = [
    { id: 'bg', type: 'background', paint: { 'background-color': ['interpolate', ['linear'], ['zoom'], 10.5, GROUND.far, 13.5, GROUND.near] } },
    // Where people live, lit in the real shape of each built-up area
    {
      id: 'urban',
      type: 'fill',
      source: 'omt',
      'source-layer': 'landuse',
      filter: ['match', ['get', 'class'], ['suburb', 'residential', 'quarter', 'neighbourhood', 'industrial', 'commercial', 'university'], true, false],
      paint: { 'fill-color': GROUND.urban, 'fill-opacity': far(0.75, 0.12), 'fill-antialias': false },
    },
    ...flat.layers.map(besideBridge).flatMap((l): LayerSpecification[] => {
      if (l.id === 'building' || l.id === 'bg') return [];
      if (l.id === 'water') return [{ ...l, minzoom: 0, paint: { 'fill-color': '#06193a', 'fill-outline-color': '#0c2f66' } } as LayerSpecification];
      // Avenues show from further out than on the flat map, quiet so the highways lead
      if (l.id === 'arterial' || l.id === 'highway') {
        return [{ ...l, minzoom: l.id === 'arterial' ? 7 : 0, paint: { ...l.paint, 'line-opacity': l.id === 'arterial' ? ['interpolate', ['linear'], ['zoom'], 8.5, 0.28, 11, 0.7, 13.5, 1] : far(0.85, 1) } } as LayerSpecification];
      }
      return [l];
    }),
    // State borders, dashed as on any road map: the DF is the square in the middle of Goiás
    {
      id: 'state-border',
      type: 'line',
      source: 'omt',
      'source-layer': 'boundary',
      filter: ['all', ['==', ['get', 'admin_level'], 4], ['!=', ['get', 'maritime'], 1]],
      layout: { 'line-join': 'round' },
      paint: {
        'line-color': '#5b7be0',
        'line-width': 1.1,
        'line-dasharray': [4, 3],
        // Quiet from afar, and gone among the streets
        'line-opacity': ['interpolate', ['linear'], ['zoom'], 9.5, 0.6, 12.5, 0],
      },
    },
    {
      id: 'building',
      type: 'fill-extrusion',
      source: 'omt',
      'source-layer': 'building',
      minzoom: RISE[0],
      // The replicas of the sights stand in the place of these blocks
      filter: ['all', ['!=', ['get', 'hide_3d'], true], ['!', ['in', ['id'], ['literal', REPLACED_BUILDINGS]]], ...CLEARINGS.map(({ spot, radius }) => ['>', ['distance', spot], radius])] as unknown as ExpressionSpecification,
      paint: {
        // Low houses stay in the dark; the taller the building, the closer to the logo's blue
        'fill-extrusion-color': [
          'interpolate', ['linear'], ['coalesce', ['get', 'render_height'], 5],
          4, '#081533', 20, '#0e2664', 50, '#17389a', 100, '#3459cf',
        ],
        'fill-extrusion-height': [
          'interpolate', ['linear'], ['zoom'],
          RISE[0], 0, RISE[1], ['coalesce', ['get', 'render_height'], 5],
        ],
        'fill-extrusion-base': [
          'interpolate', ['linear'], ['zoom'],
          RISE[0], 0, RISE[1], ['coalesce', ['get', 'render_min_height'], 0],
        ],
        'fill-extrusion-opacity': 0.92,
        'fill-extrusion-vertical-gradient': true,
      },
    },
    {
      id: 'neighbourhoods',
      type: 'symbol',
      source: 'neighbourhoods',
      minzoom: 10.8,
      filter: ['any', ['==', ['get', 'tier'], 1], ['>=', ['zoom'], 13.6]] as unknown as ExpressionSpecification,
      layout: label(12),
      paint: { 'text-color': '#9db4f5', 'text-halo-color': '#000000', 'text-halo-width': 1.6 },
    },
    {
      id: 'places',
      type: 'symbol',
      source: 'places',
      maxzoom: 13.5,
      filter: placesFilter([]),
      layout: {
        ...label(['interpolate', ['linear'], ['zoom'], 8, 12, 11, 14]),
        // Short, or from afar it finds no room beside Ceilândia
        'text-field': ['case', ['==', ['get', 'name'], 'Águas Lindas de Goiás'], 'Águas Lindas', ['get', 'name']],
        'symbol-sort-key': ['get', 'order'],
        // Just under the spot, where a CD may be standing; Ceilândia and Águas Lindas to the left, or they fight for room
        'text-anchor': ['case', ['==', ['get', 'name'], 'Ceilândia'], 'bottom-right', ['==', ['get', 'name'], 'Águas Lindas de Goiás'], 'top-right', 'top'],
        'text-offset': [0, 0.5],
        'text-padding': 3,
      },
      paint: {
        'text-color': ['case', ['get', 'entorno'], '#b4c4f5', '#8fa0d0'],
        'text-halo-color': '#000000',
        'text-halo-width': 1.6,
      },
    },
  ];
  return {
    ...flat,
    sources: {
      ...flat.sources,
      neighbourhoods: { type: 'geojson', data: EMPTY },
      places: { type: 'geojson', data: places },
    },
    layers,
    light: { anchor: 'viewport', position: [1.3, 210, 35], color: '#cdd9ff', intensity: 0.55 },
    sky: {
      'sky-color': '#000000',
      'horizon-color': '#0d2266',
      'fog-color': '#000000',
      'sky-horizon-blend': 0.6,
      'horizon-fog-blend': 0.7,
      'fog-ground-blend': 0.55,
      'atmosphere-blend': 0,
    },
  };
}
