import React, { useState, useMemo, useEffect, useRef, useCallback } from 'react';
import { MusicProject } from '../types/music';
import { eventSchedule, isEventHappening, isEventVisible, type CityEvent } from '../types/events';
import { songCount, type PlaceMusic } from '../types/artistDrops';
import { artistInfo } from '../data/artists';
import { ArtistFace } from './ArtistFace';
import { CalendarDays, ChevronRight, Disc3, LocateFixed, MapPin, Minus, Plus, Search, User as UserIcon, X } from 'lucide-react';
import L from 'leaflet';
import { DF_ADMINISTRATIVE_REGIONS, spreadOverlappingProjects } from '../utils/releaseValidation';
import { isOnMap } from '../utils/activeReleases';
import { searchMap, type SearchPlace, type SearchResult } from '../utils/mapSearch';
import { GROUND_BOX, GROUND_PANE, pinGroundMarkup, pinMarkup } from '../utils/pin';
import { createTacticalVectorLayer } from '../utils/tacticalVectorLayer';
import {
  REGION_BOUNDS,
  REGION_CAMERA_BOUNDS,
  REGION_MIN_ZOOM,
  REGION_CENTER,
  REGION_LOCATIONS,
  findRegionLocation,
  isInRegion,
  isRegionPlace,
} from '../config/region';

/** Cached per feature: is this polygon (city/RA) inside the launch region? */
function featureInRegion(feature: GeoJSON.Feature | undefined): boolean {
  if (!feature) return false;
  const props = (feature.properties ??= {}) as { __inRegion?: boolean };
  if (props.__inRegion !== undefined) return props.__inRegion;
  let minLat = 90, maxLat = -90, minLng = 180, maxLng = -180;
  const walk = (c: unknown): void => {
    if (Array.isArray(c) && typeof c[0] === 'number') {
      const [lng, lat] = c as number[];
      if (lat < minLat) minLat = lat;
      if (lat > maxLat) maxLat = lat;
      if (lng < minLng) minLng = lng;
      if (lng > maxLng) maxLng = lng;
    } else if (Array.isArray(c)) c.forEach(walk);
  };
  walk((feature.geometry as GeoJSON.Polygon | GeoJSON.MultiPolygon | null)?.coordinates);
  props.__inRegion = minLat <= maxLat && isInRegion((minLat + maxLat) / 2, (minLng + maxLng) / 2);
  return props.__inRegion;
}

// Outside the launch region everything is drawn dark: "em breve".
const DIM_POLY_STYLE = {
  color: '#1e293b',
  weight: 0.4,
  opacity: 0.45,
  fillColor: '#000000',
  fillOpacity: 0.5,
};


interface RegionalMapSearchProps {
  projects: MusicProject[];
  events: CityEvent[];
  onSelectProject: (project: MusicProject) => void;
  onOpenEvent: (event: CityEvent) => void;
  /** Music that artists left in places, for this person: only from artists they have a disc by */
  music: PlaceMusic[];
  onOpenMusic: (music: PlaceMusic) => void;
  /** Pin to open as soon as the map shows (just published) */
  focusedProjectId: string | null;
  onClearFocusedProject: () => void;
  focusedEventId: string | null;
  onClearFocusedEvent: () => void;
}


const BRAZIL_STATES_METADATA: {
  sigla: string;
  name: string;
  capital: string;
  lat: number;
  lng: number;
  capLat: number;
  capLng: number;
}[] = [
  { sigla: 'AC', name: 'Acre', capital: 'Rio Branco', lat: -9.15, lng: -70.5, capLat: -9.974, capLng: -67.81 },
  { sigla: 'AL', name: 'Alagoas', capital: 'Maceió', lat: -9.65, lng: -36.45, capLat: -9.665, capLng: -35.735 },
  { sigla: 'AP', name: 'Amapá', capital: 'Macapá', lat: 1.45, lng: -51.9, capLat: 0.034, capLng: -51.066 },
  { sigla: 'AM', name: 'Amazonas', capital: 'Manaus', lat: -4.25, lng: -64.6, capLat: -3.119, capLng: -60.021 },
  { sigla: 'BA', name: 'Bahia', capital: 'Salvador', lat: -12.6, lng: -41.85, capLat: -12.977, capLng: -38.501 },
  { sigla: 'CE', name: 'Ceará', capital: 'Fortaleza', lat: -5.2, lng: -39.5, capLat: -3.731, capLng: -38.526 },
  { sigla: 'DF', name: 'Distrito Federal', capital: 'Brasília', lat: -15.75, lng: -47.75, capLat: -15.797, capLng: -47.891 },
  { sigla: 'ES', name: 'Espírito Santo', capital: 'Vitória', lat: -19.55, lng: -40.35, capLat: -20.315, capLng: -40.312 },
  { sigla: 'GO', name: 'Goiás', capital: 'Goiânia', lat: -16.15, lng: -50.45, capLat: -16.686, capLng: -49.264 },
  { sigla: 'MA', name: 'Maranhão', capital: 'São Luís', lat: -5.2, lng: -45.3, capLat: -2.53, capLng: -44.302 },
  { sigla: 'MT', name: 'Mato Grosso', capital: 'Cuiabá', lat: -12.8, lng: -55.8, capLat: -15.601, capLng: -56.097 },
  { sigla: 'MS', name: 'Mato Grosso do Sul', capital: 'Campo Grande', lat: -20.6, lng: -54.8, capLat: -20.469, capLng: -54.62 },
  { sigla: 'MG', name: 'Minas Gerais', capital: 'Belo Horizonte', lat: -18.35, lng: -44.8, capLat: -19.916, capLng: -43.934 },
  { sigla: 'PA', name: 'Pará', capital: 'Belém', lat: -4.4, lng: -52.9, capLat: -1.455, capLng: -48.49 },
  { sigla: 'PB', name: 'Paraíba', capital: 'João Pessoa', lat: -7.15, lng: -36.8, capLat: -7.119, capLng: -34.845 },
  { sigla: 'PR', name: 'Paraná', capital: 'Curitiba', lat: -24.75, lng: -51.6, capLat: -25.428, capLng: -49.273 },
  { sigla: 'PE', name: 'Pernambuco', capital: 'Recife', lat: -8.38, lng: -38.1, capLat: -8.047, capLng: -34.877 },
  { sigla: 'PI', name: 'Piauí', capital: 'Teresina', lat: -7.6, lng: -42.7, capLat: -5.091, capLng: -42.803 },
  { sigla: 'RJ', name: 'Rio de Janeiro', capital: 'Rio de Janeiro', lat: -22.2, lng: -42.4, capLat: -22.906, capLng: -43.172 },
  { sigla: 'RN', name: 'Rio Grande do Norte', capital: 'Natal', lat: -5.65, lng: -36.65, capLat: -5.794, capLng: -35.211 },
  { sigla: 'RS', name: 'Rio Grande do Sul', capital: 'Porto Alegre', lat: -29.7, lng: -53.3, capLat: -30.034, capLng: -51.217 },
  { sigla: 'RO', name: 'Rondônia', capital: 'Porto Velho', lat: -10.9, lng: -63.1, capLat: -8.761, capLng: -63.903 },
  { sigla: 'RR', name: 'Roraima', capital: 'Boa Vista', lat: 2.1, lng: -61.35, capLat: 2.823, capLng: -60.675 },
  { sigla: 'SC', name: 'Santa Catarina', capital: 'Florianópolis', lat: -27.2, lng: -50.4, capLat: -27.595, capLng: -48.548 },
  { sigla: 'SP', name: 'São Paulo', capital: 'São Paulo', lat: -22.0, lng: -48.9, capLat: -23.55, capLng: -46.633 },
  { sigla: 'SE', name: 'Sergipe', capital: 'Aracaju', lat: -10.6, lng: -37.4, capLat: -10.947, capLng: -37.073 },
  { sigla: 'TO', name: 'Tocantins', capital: 'Palmas', lat: -10.2, lng: -48.3, capLat: -10.184, capLng: -48.333 },
];

const ALL_BRAZIL_UFS = new Set(BRAZIL_STATES_METADATA.map((s) => s.sigla));

const MAJOR_INTERIOR_CITIES = [
  { name: 'Campinas', uf: 'SP', lat: -22.9099, lng: -47.0626 },
  { name: 'Santos', uf: 'SP', lat: -23.9618, lng: -46.3322 },
  { name: 'Ribeirão Preto', uf: 'SP', lat: -21.1704, lng: -47.8103 },
  { name: 'Uberlândia', uf: 'MG', lat: -18.9186, lng: -48.2772 },
  { name: 'Juiz de Fora', uf: 'MG', lat: -21.7642, lng: -43.3503 },
  { name: 'Ouro Preto', uf: 'MG', lat: -20.3856, lng: -43.5035 },
  { name: 'Niterói', uf: 'RJ', lat: -22.8832, lng: -43.1034 },
  { name: 'Londrina', uf: 'PR', lat: -23.3045, lng: -51.1696 },
  { name: 'Foz do Iguaçu', uf: 'PR', lat: -25.5163, lng: -54.5854 },
  { name: 'Joinville', uf: 'SC', lat: -26.3044, lng: -48.8464 },
  { name: 'Caxias do Sul', uf: 'RS', lat: -29.1678, lng: -51.1794 },
  { name: 'Pelotas', uf: 'RS', lat: -31.7654, lng: -52.3376 },
  { name: 'Feira de Santana', uf: 'BA', lat: -12.2664, lng: -38.9663 },
  { name: 'Ilhéus', uf: 'BA', lat: -14.7935, lng: -39.0464 },
  { name: 'Caruaru', uf: 'PE', lat: -8.2845, lng: -35.9699 },
  { name: 'Petrolina', uf: 'PE', lat: -9.3891, lng: -40.5027 },
  { name: 'Campina Grande', uf: 'PB', lat: -7.2247, lng: -35.8771 },
  { name: 'Juazeiro do Norte', uf: 'CE', lat: -7.2131, lng: -39.3151 },
  { name: 'Santarém', uf: 'PA', lat: -2.4431, lng: -54.7083 },
  { name: 'Marabá', uf: 'PA', lat: -5.3686, lng: -49.1178 },
];

const BRAZIL_CENTER: [number, number] = REGION_CENTER;

// A place with this many releases folds into one density ring while zoomed out
const DENSITY_THRESHOLD = 8;
const DENSITY_MAX_ZOOM = 11.5;
const DENSITY_DIVE_ZOOM = 13;
const DEFAULT_ZOOM = 9;

export const RegionalMapSearch: React.FC<RegionalMapSearchProps> = ({
  projects,
  events,
  onSelectProject,
  onOpenEvent,
  music,
  onOpenMusic,
  focusedProjectId,
  onClearFocusedProject,
  focusedEventId,
  onClearFocusedEvent,
}) => {
  // Search results list under the search box (artists, releases, events, places)
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchIndex, setSearchIndex] = useState(0);
  const [activePinEvent, setActivePinEvent] = useState<CityEvent | null>(null);
  const [activePinExtra, setActivePinExtra] = useState<PlaceMusic | null>(null);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [currentZoom, setCurrentZoom] = useState<number>(DEFAULT_ZOOM);
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const citiesLayerRef = useRef<L.GeoJSON | null>(null);
  const neighborhoodsLayerRef = useRef<L.GeoJSON | null>(null);
  const neighborhoodNodesRef = useRef<
    { b: string; c: string; u: string; lat: number; lng: number; t: number }[]
  >([]);
  const statesLayerRef = useRef<L.GeoJSON | null>(null);
  const labelsLayerGroupRef = useRef<L.LayerGroup | null>(null);
  const markersLayerGroupRef = useRef<L.LayerGroup | null>(null);

  // Launch phase: only releases from DF + Entorno appear on the map
  // Only each artist's active release is on the map (older ones live on the artist page)
  const filteredProjects = useMemo(() => {
    return projects.filter(
      (p) =>
        isOnMap(p) &&
        (isInRegion(p.coordinates.lat, p.coordinates.lng, 15) || isRegionPlace(p.city, p.state))
    );
  }, [projects]);

  const [activePinProject, setActivePinProject] = useState<MusicProject | null>(null);
  const filteredEvents = useMemo(() => {
    const now = Date.now();
    return events.filter((ev) => isEventVisible(ev, now) && isInRegion(ev.coordinates.lat, ev.coordinates.lng, 15));
  }, [events]);

  const extraPins = useMemo(() => music.filter((m) => isInRegion(m.coordinates.lat, m.coordinates.lng, 15)), [music]);
  // Opening a disc or an event closes the extra point, and so does losing sight of it
  useEffect(() => {
    if (activePinProject || activePinEvent) setActivePinExtra(null);
  }, [activePinProject, activePinEvent]);
  useEffect(() => {
    setActivePinExtra((open) => (open && extraPins.some((p) => p.id === open.id) ? open : null));
  }, [extraPins]);

  // Places the search can take you to: RAs, Entorno cities and neighbourhoods
  const searchResults = useMemo<SearchResult[]>(() => {
    if (searchQuery.trim().length < 2) return [];
    const places: SearchPlace[] = [
      ...REGION_LOCATIONS.map((c) => ({
        name: c.n,
        sub: c.uf === 'DF' ? 'RA do DF' : 'Cidade do Entorno',
        lat: c.lat,
        lng: c.lng,
        zoom: 12.5,
      })),
      ...neighborhoodNodesRef.current.map((nb) => ({ name: nb.b, sub: `Bairro de ${nb.c}`, lat: nb.lat, lng: nb.lng, zoom: 15 })),
    ];
    const now = Date.now();
    return searchMap(searchQuery, {
      projects: projects.filter((pr) => isInRegion(pr.coordinates.lat, pr.coordinates.lng, 15) || isRegionPlace(pr.city, pr.state)),
      events: events.filter((ev) => isEventVisible(ev, now)),
      places,
    });
  }, [searchQuery, projects, events]);

  useEffect(() => setSearchIndex(0), [searchQuery]);

  const pickSearchResult = (r: SearchResult) => {
    setSearchOpen(false);
    setSearchQuery('');
    if (r.kind === 'place') {
      setActivePinProject(null);
      setActivePinEvent(null);
      setActivePinExtra(null);
      mapInstanceRef.current?.flyTo([r.lat, r.lng], r.zoom, { duration: 0.9 });
      return;
    }
    if (r.kind === 'event') flyToEventPin(r.event, 13);
    else flyToProjectPin(r.release, 13);
  };

  // Fly precisely to a project's spread coordinates at the target zoom level (prevents post-zoom pin jump)
  const flyToProjectPin = useCallback(
    (proj: MusicProject, targetZoom = 7.5) => {
      const map = mapInstanceRef.current;
      setActivePinProject(proj);
      setActivePinEvent(null);
      if (!map) return;

      const finalZoom = Math.max(map.getZoom(), targetZoom);
      const spreadAtTarget = spreadOverlappingProjects([...filteredProjects, ...filteredEvents, ...extraPins], finalZoom);
      const pos = spreadAtTarget.get(proj.id);
      const destLat = pos ? pos.lat : proj.coordinates.lat;
      const destLng = pos ? pos.lng : proj.coordinates.lng;

      map.flyTo([destLat, destLng], finalZoom, {
        duration: 0.85,
        easeLinearity: 0.2,
      });
    },
    [filteredProjects, filteredEvents, extraPins]
  );

  const flyToEventPin = useCallback(
    (ev: CityEvent, targetZoom = 7.5) => {
      const map = mapInstanceRef.current;
      setActivePinEvent(ev);
      setActivePinProject(null);
      if (!map) return;
      const finalZoom = Math.max(map.getZoom(), targetZoom);
      const pos = spreadOverlappingProjects([...filteredProjects, ...filteredEvents, ...extraPins], finalZoom).get(ev.id);
      map.flyTo([pos ? pos.lat : ev.coordinates.lat, pos ? pos.lng : ev.coordinates.lng], finalZoom, {
        duration: 0.85,
        easeLinearity: 0.2,
      });
    },
    [filteredProjects, filteredEvents, extraPins]
  );

  // Reset to the launch region overview (DF + Entorno)
  const handleResetView = useCallback(() => {
    const map = mapInstanceRef.current;
    map?.flyToBounds(REGION_BOUNDS, { padding: [24, 24], duration: 0.9 });
    setActivePinProject(null);
    setActivePinEvent(null);
    setActivePinExtra(null);
  }, []);

  // Focus & fly to newly published project
  useEffect(() => {
    if (!focusedProjectId) return;
    const targetProject = projects.find((p) => p.id === focusedProjectId);
    if (targetProject) {
      setSearchQuery('');
      setActivePinProject(targetProject);

      const timer = setTimeout(() => {
        if (mapInstanceRef.current) {
          const targetZoom = 7.5;
          const spreadAtTarget = spreadOverlappingProjects(projects, targetZoom);
          const pos = spreadAtTarget.get(targetProject.id);
          mapInstanceRef.current.flyTo(
            [pos ? pos.lat : targetProject.coordinates.lat, pos ? pos.lng : targetProject.coordinates.lng],
            targetZoom,
            { duration: 1.0 }
          );
        }
        onClearFocusedProject?.();
      }, 250);

      return () => clearTimeout(timer);
    }
  }, [focusedProjectId, projects, onClearFocusedProject]);

  // Focus & fly to a newly published event
  useEffect(() => {
    if (!focusedEventId) return;
    const target = events.find((e) => e.id === focusedEventId);
    if (!target) return;
    setSearchQuery('');
    setActivePinEvent(target);
    setActivePinProject(null);
    const timer = setTimeout(() => {
      mapInstanceRef.current?.flyTo([target.coordinates.lat, target.coordinates.lng], 13, { duration: 1.0 });
      onClearFocusedEvent?.();
    }, 250);
    return () => clearTimeout(timer);
  }, [focusedEventId, events, onClearFocusedEvent]);

  // Esc closes the open card
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      setActivePinProject(null);
      setActivePinEvent(null);
      setActivePinExtra(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  // Initialize Pure Black Vector Map of Brazil ONLY (Watch Dogs ctOS / GTA Tactical Architecture)
  useEffect(() => {
    if (!mapContainerRef.current || mapInstanceRef.current) return;

    let isDisposed = false;
    const abortController = new AbortController();

    // Guard Leaflet Canvas prototype methods against unmounted canvas context race conditions
    const CanvasProto = (L.Canvas as unknown as { prototype: Record<string, unknown> })?.prototype;
    if (CanvasProto && !CanvasProto.__substreamSafePatched) {
      const origClear = CanvasProto._clear as ((...args: unknown[]) => unknown) | undefined;
      const origRedraw = CanvasProto._redraw as ((...args: unknown[]) => unknown) | undefined;
      const origUpdate = CanvasProto._update as ((...args: unknown[]) => unknown) | undefined;

      if (typeof origClear === 'function') {
        CanvasProto._clear = function (this: { _ctx?: CanvasRenderingContext2D; _map?: L.Map }, ...args: unknown[]) {
          if (!this._ctx || !this._map) return;
          return origClear.apply(this, args);
        };
      }
      if (typeof origRedraw === 'function') {
        CanvasProto._redraw = function (this: { _ctx?: CanvasRenderingContext2D; _map?: L.Map }, ...args: unknown[]) {
          if (!this._ctx || !this._map) return;
          return origRedraw.apply(this, args);
        };
      }
      if (typeof origUpdate === 'function') {
        CanvasProto._update = function (this: { _ctx?: CanvasRenderingContext2D; _map?: L.Map }, ...args: unknown[]) {
          if (!this._ctx || !this._map) return;
          return origUpdate.apply(this, args);
        };
      }
      CanvasProto.__substreamSafePatched = true;
    }

    const canvasRenderer = L.canvas({ padding: 0.5 });

    const map = L.map(mapContainerRef.current, {
      center: BRAZIL_CENTER,
      zoom: DEFAULT_ZOOM,
      minZoom: REGION_MIN_ZOOM,
      maxZoom: 18,
      zoomSnap: 0.25,
      zoomDelta: 0.75,
      wheelPxPerZoomLevel: 90,
      zoomControl: false,
      attributionControl: true,
      renderer: canvasRenderer,
      maxBounds: REGION_CAMERA_BOUNDS,
      maxBoundsViscosity: 1.0,
    });

    mapInstanceRef.current = map;
    map.attributionControl
      .setPrefix(false)
      .addAttribution('© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap</a> · IBGE');

    // 0A. Custom Tactical Urban Canvas Layer (Highways, Arterial Avenues, Streets, Quadras & 2.5D Wireframe Buildings on Pure Black)
    const tacticalUrbanCanvas = createTacticalVectorLayer();
    tacticalUrbanCanvas.addTo(map);

    // 0B. Tactical Lat/Lng Graticule Grid (Watch Dogs ctOS / GTA Radar Grid on Pure Black Canvas)
    const graticuleGroup = L.layerGroup().addTo(map);
    for (let lat = -35; lat <= 5; lat += 5) {
      L.polyline(
        [
          [lat, -78],
          [lat, -30],
        ],
        {
          color: '#1e3a8a',
          weight: 0.6,
          opacity: 0.22,
          dashArray: '4, 8',
          interactive: false,
        }
      ).addTo(graticuleGroup);
    }
    for (let lng = -75; lng <= -30; lng += 5) {
      L.polyline(
        [
          [-36, lng],
          [6, lng],
        ],
        {
          color: '#1e3a8a',
          weight: 0.6,
          opacity: 0.22,
          dashArray: '4, 8',
          interactive: false,
        }
      ).addTo(graticuleGroup);
    }

    const labelsGroup = L.layerGroup().addTo(map);
    labelsLayerGroupRef.current = labelsGroup;

    // What pins cast on the map sits under every pin and label
    const groundPane = map.createPane(GROUND_PANE);
    groundPane.style.zIndex = '450';
    groundPane.style.pointerEvents = 'none';

    const markerGroup = L.layerGroup().addTo(map);
    markersLayerGroupRef.current = markerGroup;

    // Helper to synchronize layer stacking & visual weights according to active zoom LOD
    const syncLayersByZoom = (z: number) => {
      if (isDisposed || mapInstanceRef.current !== map) return;

      if (citiesLayerRef.current && map.hasLayer(citiesLayerRef.current)) {
        citiesLayerRef.current.setStyle((feature) =>
          featureInRegion(feature)
            ? // Outlines hidden (cleaner map); the polygon still lights up on hover
              { color: '#38bdf8', weight: 1.1, opacity: 0, fillColor: '#020617', fillOpacity: 0 }
            : { ...DIM_POLY_STYLE, fillOpacity: z >= 7.5 ? 0.7 : DIM_POLY_STYLE.fillOpacity }
        );
      }

      if (neighborhoodsLayerRef.current) {
        if (z >= 9.0) {
          if (!map.hasLayer(neighborhoodsLayerRef.current)) {
            neighborhoodsLayerRef.current.addTo(map);
          }
          // Neighbourhood outlines hidden (cleaner map); they light up on hover
          neighborhoodsLayerRef.current.setStyle({
            color: '#22d3ee',
            weight: z >= 13 ? 1.4 : 1.0,
            opacity: 0,
            dashArray: '5, 5',
            fillColor: '#06b6d4',
            fillOpacity: 0.0,
          });
        } else if (map.hasLayer(neighborhoodsLayerRef.current)) {
          map.removeLayer(neighborhoodsLayerRef.current);
        }
      }

      if (statesLayerRef.current && map.hasLayer(statesLayerRef.current)) {
        statesLayerRef.current.setStyle((feature) =>
          (feature?.properties?.sigla || '').toUpperCase() === 'DF'
            ? { color: '#38bdf8', weight: 1.7, opacity: 0, fillColor: '#0284c7', fillOpacity: 0 }
            : { ...DIM_POLY_STYLE, weight: 1, opacity: 0.6, fillOpacity: z >= 7.5 ? 0.0 : 0.45 }
        );
      }

      // Critical Z-order hierarchy:
      // z < 5.5: States on top
      // 5.5 <= z < 9.5: Municipalities & 35 DF RAs on top
      // z >= 9.5: Neighborhood Divisions (Divisões de Bairros) on top
      if (z >= 9.5 && neighborhoodsLayerRef.current && map.hasLayer(neighborhoodsLayerRef.current)) {
        citiesLayerRef.current?.bringToFront();
        neighborhoodsLayerRef.current.bringToFront();
      } else if (z >= 5.5) {
        citiesLayerRef.current?.bringToFront();
      } else {
        statesLayerRef.current?.bringToFront();
      }
    };

    // 1. Load All 27 Brazilian States (UF) with Click-to-Fly Sector Navigation
    fetch('/data/brazil-states.json', { signal: abortController.signal })
      .then((res) => res.json())
      .then((statesGeoJson) => {
        if (isDisposed || mapInstanceRef.current !== map) return;

        const statesLayer = L.geoJSON(statesGeoJson, {
          style: (feature) =>
            (feature?.properties?.sigla || '').toUpperCase() === 'DF'
              ? { color: '#38bdf8', weight: 1.7, opacity: 0, fillColor: '#0284c7', fillOpacity: 0 }
              : { ...DIM_POLY_STYLE, weight: 1, opacity: 0.6, fillOpacity: 0.45 },
          onEachFeature: (feature, layer) => {
            const sigla = (feature.properties?.sigla || '').toUpperCase();
            const stateName = feature.properties?.name || sigla;
            if (sigla) {
            }

            if (sigla !== 'DF') {
              // Outside the launch region: not interactive
              (layer as L.Path).options.interactive = false;
              return;
            }

            layer.on({
              click: (e) => {
                if (isDisposed) return;
                L.DomEvent.stopPropagation(e);
                setActivePinProject(null);
                const polyBounds = (layer as L.Polygon).getBounds?.();
                if (polyBounds && polyBounds.isValid()) {
                  map.flyToBounds(polyBounds, {
                    padding: [36, 36],
                    maxZoom: sigla === 'DF' ? 9.5 : 6.75,
                    duration: 0.85,
                  });
                }
              },
            });
          },
        });

        if (isDisposed || mapInstanceRef.current !== map) return;
        statesLayer.addTo(map);
        statesLayerRef.current = statesLayer;

        map.fitBounds(REGION_BOUNDS, { padding: [24, 24], animate: false });
        syncLayersByZoom(map.getZoom());
      })
      .catch((err) => {
        if (err?.name !== 'AbortError') {
          console.error('Failed to load Brazil states GeoJSON:', err);
        }
      });

    // 2. Load All 5,487 Brazilian Municipalities & 35 DF Administrative Regions Mesh
    Promise.all([
      fetch('/data/brazil-cities.json', { signal: abortController.signal }).then((res) => res.json()),
      // Valparaíso de Goiás is missing from the national dataset (IBGE polygon)
      fetch('/data/region-extra-cities.json', { signal: abortController.signal })
        .then((res) => res.json())
        .catch(() => ({ features: [] })),
    ])
      .then(([citiesGeoJson, extraCities]) => {
        citiesGeoJson.features = [...(citiesGeoJson.features || []), ...(extraCities.features || [])];
        if (isDisposed || mapInstanceRef.current !== map) return;

        const citiesLayer = L.geoJSON(citiesGeoJson, {
          style: (feature) =>
            featureInRegion(feature)
              ? { color: '#38bdf8', weight: 1.1, opacity: 0, fillColor: '#020617', fillOpacity: 0 }
              : DIM_POLY_STYLE,
          onEachFeature: (feature, layer) => {
            const cityName = feature.properties?.n;
            if (!featureInRegion(feature)) {
              // Outside the launch region: dark, no tooltip, clicks fall through
              (layer as L.Path).options.interactive = false;
              return;
            }
            // DF RA = name in the RA list and polygon centre inside the DF rectangle
            // (tells the Planaltina RA apart from Planaltina de Goiás).
            const centre = (layer as L.Polygon).getBounds?.().getCenter();
            const insideDfBox =
              !!centre && centre.lat <= -15.49 && centre.lat >= -16.06 && centre.lng >= -48.29 && centre.lng <= -47.3;
            const isDfRa = insideDfBox && !!cityName && findRegionLocation(cityName, 'DF') !== undefined;
            const uf = isDfRa ? 'DF' : 'GO';
            layer.on({
              click: (e) => {
                if (isDisposed) return;
                L.DomEvent.stopPropagation(e);
                setActivePinProject(null);
                const polyBounds = (layer as L.Polygon).getBounds?.();
                if (polyBounds && polyBounds.isValid()) {
                  const nextZoom = map.getZoom() >= 8 ? Math.min(15.25, map.getZoom() + 2.5) : isDfRa ? 11.5 : 8.5;
                  map.flyTo(polyBounds.getCenter(), nextZoom, {
                    duration: 0.75,
                  });
                }
              },
            });
          },
        });

        if (isDisposed || mapInstanceRef.current !== map) return;
        citiesLayerRef.current = citiesLayer;
        citiesLayer.addTo(map);
        syncLayersByZoom(map.getZoom());
      })
      .catch((err) => {
        if (err?.name !== 'AbortError') {
          console.error('Failed to load Brazil cities mesh:', err);
        }
      });

    // 3. Load City Neighborhood Divisions (Divisões de Bairros & Setores Urbanos)
    // Bairros of DF + Entorno from OpenStreetMap (built by scripts/build-region-geodata.mjs)
    fetch('/data/region-neighborhoods.json', { signal: abortController.signal })
      .then((res) => res.json())
      .then((nbGeoJson) => {
        if (isDisposed || mapInstanceRef.current !== map) return;

        // Launch phase: only neighborhoods of DF + Entorno
        nbGeoJson.features = (nbGeoJson.features || []).filter(
          (f: GeoJSON.Feature) =>
            typeof f.properties?.lat === 'number' && isInRegion(f.properties.lat, f.properties.lng, 15)
        );
        const nodes: { b: string; c: string; u: string; lat: number; lng: number; t: number }[] = [];
        for (const feat of nbGeoJson.features || []) {
          if (feat.properties?.b && typeof feat.properties?.lat === 'number') {
            nodes.push({
              b: feat.properties.b,
              c: feat.properties.c || '',
              u: feat.properties.u || '',
              lat: feat.properties.lat,
              lng: feat.properties.lng,
              t: feat.properties.t ?? 1,
            });
          }
        }
        neighborhoodNodesRef.current = nodes;

        const nbLayer = L.geoJSON(nbGeoJson, {
          style: () => ({
            color: '#22d3ee',
            weight: 1.1,
            opacity: 0,
            dashArray: '5, 5',
            fillColor: '#06b6d4',
            fillOpacity: 0.0,
          }),
          onEachFeature: (feature, layer) => {
            const bairroName = feature.properties?.b;
            const cityName = feature.properties?.c;
            const uf = feature.properties?.u;
            layer.on({
              click: (e) => {
                if (isDisposed) return;
                L.DomEvent.stopPropagation(e);
                setActivePinProject(null);
                const polyBounds = (layer as L.Polygon).getBounds?.();
                if (polyBounds && polyBounds.isValid()) {
                  map.flyTo(polyBounds.getCenter(), Math.max(map.getZoom(), 16), {
                    duration: 0.8,
                  });
                }
              },
            });
          },
        });

        if (isDisposed || mapInstanceRef.current !== map) return;
        neighborhoodsLayerRef.current = nbLayer;
        syncLayersByZoom(map.getZoom());
      })
      .catch((err) => {
        if (err?.name !== 'AbortError') {
          console.error('Failed to load Brazil neighborhoods mesh:', err);
        }
      });

    map.on('click', () => {
      if (isDisposed) return;
      setActivePinProject(null);
      setActivePinEvent(null);
      setActivePinExtra(null);
    });

    map.on('zoomend', () => {
      if (isDisposed || mapInstanceRef.current !== map) return;
      const z = map.getZoom();
      setCurrentZoom(z);
      syncLayersByZoom(z);
    });

    const timer = setTimeout(() => {
      if (!isDisposed && mapInstanceRef.current === map) {
        map.invalidateSize();
      }
    }, 200);

    return () => {
      isDisposed = true;
      abortController.abort();
      clearTimeout(timer);
      citiesLayerRef.current = null;
      neighborhoodsLayerRef.current = null;
      statesLayerRef.current = null;
      labelsLayerGroupRef.current = null;
      markersLayerGroupRef.current = null;
      try {
        // Leaflet's zoom timer would still run on the removed map and throw
        (map as unknown as { _animatingZoom: boolean })._animatingZoom = false;
        map.stop();
        map.remove();
      } catch {
        // Ignore teardown errors
      }
      if (mapInstanceRef.current === map) {
        mapInstanceRef.current = null;
      }
    };
  }, []);

  // Render State Labels, Capitals, DF Administrative Regions & City Nodes based on Zoom Level
  useEffect(() => {
    const map = mapInstanceRef.current;
    const labelsGroup = labelsLayerGroupRef.current;
    if (!map || !labelsGroup) return;

    labelsGroup.clearLayers();

    const citiesWithPins = new Set(
      filteredProjects.map((p) => p.city.trim().toLowerCase())
    );

    const CRAMPED_COASTAL_SIGLAS = new Set(['SE', 'AL', 'PB', 'RN', 'ES', 'RJ', 'DF']);

    // Hide macro state labels once zoomed deep into street/building level (zoom >= 11.5)
    if (currentZoom < 11.5) {
      BRAZIL_STATES_METADATA.forEach((st) => {
        if (currentZoom < 4.5 && CRAMPED_COASTAL_SIGLAS.has(st.sigla)) {
          return;
        }
        // When zoomed into DF (zoom >= 7.5), hide the macro state label so the 35 RAs shine clearly
        if (st.sigla === 'DF' && currentZoom >= 7.5) {
          return;
        }

        const stateLabelHtml = `
          <div class="pointer-events-none select-none flex flex-col items-center justify-center text-center">
            <span class="text-[10px] font-bold drop-shadow-[0_1px_4px_rgba(0,0,0,0.95)] ${
              currentZoom >= 6 ? 'text-athos-300/90 text-xs' : 'text-athos-400/75'
            }">
              ${currentZoom >= 6 ? st.name.toUpperCase() : st.sigla}
            </span>
          </div>
        `;

        const stateMarker = L.marker([st.lat, st.lng], {
          icon: L.divIcon({
            html: stateLabelHtml,
            className: 'custom-state-label',
            iconSize: [100, 22],
            iconAnchor: [50, 11],
          }),
          interactive: false,
        });
        stateMarker.addTo(labelsGroup);

        // Only show static capital label if zoom >= 5.25 AND there isn't already a project pin label in that capital
        if (currentZoom >= 5.25 && !citiesWithPins.has(st.capital.toLowerCase())) {
          const capHtml = `
            <div class="pointer-events-none select-none flex items-center gap-1 whitespace-nowrap">
              <div class="w-1.5 h-1.5 rounded-full bg-athos-400"></div>
              <span class="text-[10px] text-athos-200/85">${st.capital}</span>
            </div>
          `;
          const capMarker = L.marker([st.capLat, st.capLng], {
            icon: L.divIcon({
              html: capHtml,
              className: 'custom-city-dot',
              iconSize: [90, 16],
              iconAnchor: [4, 8],
            }),
            interactive: false,
          });
          capMarker.addTo(labelsGroup);
        }
      });
    }

    if (currentZoom >= 6 && currentZoom < 13) {
      MAJOR_INTERIOR_CITIES.forEach((city) => {
        if (citiesWithPins.has(city.name.toLowerCase())) return;
        const cityHtml = `
          <div class="pointer-events-none select-none flex items-center gap-1 whitespace-nowrap">
            <div class="w-1 h-1 rounded-full bg-athos-400/80"></div>
            <span class="text-[9px] text-athos-300/75">${city.name}</span>
          </div>
        `;
        const cityMarker = L.marker([city.lat, city.lng], {
          icon: L.divIcon({
            html: cityHtml,
            className: 'custom-city-dot',
            iconSize: [90, 14],
            iconAnchor: [3, 7],
          }),
          interactive: false,
        });
        cityMarker.addTo(labelsGroup);
      });
    }

    // Unified pixel-space collision avoidance across Pins, DF Administrative Regions, and City Neighborhoods (Bairros)
    if (currentZoom >= 7.5) {
      const placedLabelPoints: { x: number; y: number }[] = [];
      filteredProjects.forEach((p) => {
        const pt = map.latLngToContainerPoint([p.coordinates.lat, p.coordinates.lng]);
        placedLabelPoints.push({ x: pt.x, y: pt.y });
      });

      const minPixelDistX = currentZoom >= 13 ? 72 : 102;
      const minPixelDistY = currentZoom >= 13 ? 18 : 24;

      // 1. Brasília's 35 Regiões Administrativas (RAs)
      DF_ADMINISTRATIVE_REGIONS.forEach((ra) => {
        if (citiesWithPins.has(ra.n.toLowerCase())) return;

        const pt = map.latLngToContainerPoint([ra.lat, ra.lng]);
        const collides = placedLabelPoints.some(
          (p) => Math.abs(p.x - pt.x) < minPixelDistX && Math.abs(p.y - pt.y) < minPixelDistY
        );
        if (collides) return;
        placedLabelPoints.push({ x: pt.x, y: pt.y });

        const raHtml = `
          <div class="pointer-events-none select-none flex items-center gap-1 whitespace-nowrap">
            <div class="w-1.5 h-1.5 rounded-full bg-athos-400/90"></div>
            <span class="text-[9px] text-athos-200/90 drop-shadow-[0_1px_3px_rgba(0,0,0,0.95)]">${ra.n}</span>
          </div>
        `;
        const raMarker = L.marker([ra.lat, ra.lng], {
          icon: L.divIcon({
            html: raHtml,
            className: 'custom-city-dot',
            iconSize: [110, 14],
            iconAnchor: [4, 7],
          }),
          interactive: false,
        });
        raMarker.addTo(labelsGroup);
      });

      // 2. City Neighborhood Labels (Divisões de Bairros) at zoom >= 9.5
      // Tier 1 (bairros/setores) from z11; tier 2 (small units, e.g. each superquadra) from z14
      if (currentZoom >= 11 && neighborhoodNodesRef.current.length > 0) {
        neighborhoodNodesRef.current.forEach((nb) => {
          if (nb.t === 2 && currentZoom < 14) return;
          const b = map.getBounds().pad(0.1);
          if (!b.contains([nb.lat, nb.lng])) return;
          const pt = map.latLngToContainerPoint([nb.lat, nb.lng]);
          const collides = placedLabelPoints.some(
            (p) => Math.abs(p.x - pt.x) < minPixelDistX && Math.abs(p.y - pt.y) < minPixelDistY
          );
          if (collides) return;
          placedLabelPoints.push({ x: pt.x, y: pt.y });

          const nbHtml = `
            <div class="pointer-events-none select-none flex items-center gap-1 whitespace-nowrap">
              <span class="text-[8px] text-athos-400">◇</span>
              <span class="text-[9px] font-medium text-athos-300/95 bg-black/85 px-1.5 py-0.5 rounded border border-athos-500/40">${nb.b}</span>
            </div>
          `;
          const nbMarker = L.marker([nb.lat, nb.lng], {
            icon: L.divIcon({
              html: nbHtml,
              className: 'custom-city-dot',
              iconSize: [120, 16],
              iconAnchor: [6, 8],
            }),
            interactive: false,
          });
          nbMarker.addTo(labelsGroup);
        });
      }
    }
  }, [currentZoom, filteredProjects]);

  // Density rings: when zoomed out, a place with many releases shows ONE orbital
  // ring (no count, no artist highlighted). Clicking it dives to neighbourhood level.
  const densityGroups = useMemo(() => {
    if (currentZoom >= DENSITY_MAX_ZOOM) return [];
    const byPlace = new Map<string, MusicProject[]>();
    for (const p of filteredProjects) {
      const key = `${(p.state || '').toUpperCase()}|${p.city.trim().toLowerCase()}`;
      const list = byPlace.get(key) ?? [];
      list.push(p);
      byPlace.set(key, list);
    }
    return [...byPlace.entries()]
      .filter(([, list]) => list.length >= DENSITY_THRESHOLD)
      .map(([key, list]) => ({
        key,
        name: list[0].city,
        lat: list.reduce((a, p) => a + p.coordinates.lat, 0) / list.length,
        lng: list.reduce((a, p) => a + p.coordinates.lng, 0) / list.length,
        ids: new Set(list.map((p) => p.id)),
      }));
  }, [filteredProjects, currentZoom]);

  // Releases drawn as individual pins (everything not folded into a density ring)
  const pinProjects = useMemo(() => {
    if (densityGroups.length === 0) return filteredProjects;
    const folded = new Set(densityGroups.flatMap((g) => [...g.ids]));
    return filteredProjects.filter((p) => !folded.has(p.id));
  }, [filteredProjects, densityGroups]);

  // Compute current spread positions & multi-point area peers
  const currentSpreadMap = useMemo(
    () => spreadOverlappingProjects([...pinProjects, ...filteredEvents, ...extraPins], currentZoom),
    [pinProjects, filteredEvents, extraPins, currentZoom]
  );


  // Render Interactive Audio Release Pins on the Map (Equal Visual Weight + Multi-Ring De-stacking)
  useEffect(() => {
    const map = mapInstanceRef.current;
    const group = markersLayerGroupRef.current;
    if (!map || !group) return;

    group.clearLayers();

    // Orbital density rings (same size for every place)
    densityGroups.forEach((g) => {
      // Many releases here: three pins together (same for every place)
      const tiles = `<div style="display:flex">${pinMarkup(`${g.key}-a`, 'idle', 22, 26)}${pinMarkup(`${g.key}-b`, 'idle', 22, 26)}</div><div style="display:flex;justify-content:center;margin-top:-4px">${pinMarkup(`${g.key}-c`, 'idle', 22, 26)}</div>`;
      const ringHtml = `
        <div class="relative cursor-pointer" style="width: 64px; height: 64px; display: flex; align-items: center; justify-content: center;">
          <div>${tiles}</div>
          <div class="absolute left-1/2 -translate-x-1/2 -bottom-6 px-1.5 py-0.5 bg-black/85 text-[12px] font-bold whitespace-nowrap text-azulejo pointer-events-none">
            ${g.name}
          </div>
        </div>`;
      const ring = L.marker([g.lat, g.lng], {
        icon: L.divIcon({ html: ringHtml, className: 'custom-substream-pin', iconSize: [64, 64], iconAnchor: [32, 32] }),
        zIndexOffset: 400,
        keyboard: true,
        title: `Explorar lançamentos em ${g.name}`,
      });
      ring.on('click', (e) => {
        L.DomEvent.stopPropagation(e);
        setActivePinProject(null);
        map.flyTo([g.lat, g.lng], DENSITY_DIVE_ZOOM, { duration: 0.9 });
      });
      ring.addTo(group);
    });

    pinProjects.forEach((proj) => {
      const pos = currentSpreadMap.get(proj.id) || {
        id: proj.id,
        lat: proj.coordinates.lat,
        lng: proj.coordinates.lng,
        originLat: proj.coordinates.lat,
        originLng: proj.coordinates.lng,
        isDisplaced: false,
        clusterSize: 1,
        clusterIndex: 0,
      };

      const isSelected = activePinProject?.id === proj.id;

      // Every pin shows only its place name (same weight for everyone)
      const labelText = proj.city;

      const labelAnchorClass =
        currentZoom < 5.5 && !pos.isDisplaced
          ? 'left-11 top-1/2 -translate-y-1/2'
          : 'left-1/2 -translate-x-1/2 -bottom-6';

      const tileState = isSelected ? 'selected' : 'idle';
      // Far out, place names would pile up: show them for everyone only from zoom 10.5
      const showLabel = isSelected || currentZoom >= 10.5;
      const html = `
        <div class="relative" style="width: 44px; height: 44px;">
          ${pinMarkup(proj.id, tileState, 30, 44)}
          ${
            showLabel
              ? `<div class="absolute ${labelAnchorClass} px-1.5 py-0.5 bg-black/85 text-[12px] whitespace-nowrap pointer-events-none ${
                  isSelected ? 'font-bold text-white' : 'text-azulejo/90'
                }">${labelText}</div>`
              : ''
          }
        </div>
      `;

      const customIcon = L.divIcon({
        html,
        className: 'custom-substream-pin',
        iconSize: [44, 44],
        iconAnchor: [22, 22],
      });

      const marker = L.marker([pos.lat, pos.lng], {
        icon: customIcon,
        zIndexOffset: isSelected ? 1000 : 500,
        title: `${proj.artistName}, ${proj.city}`,
        keyboard: true,
      });

      marker.on('click', (e) => {
        L.DomEvent.stopPropagation(e);
        // If multiple pins share this area and user is at macro zoom, zoom closer so the spiral spreads smoothly
        const targetZ = pos.clusterSize > 1 && currentZoom < 8.5 ? 8.5 : 7.5;
        flyToProjectPin(proj, targetZ);
      });

      marker.addTo(group);

      // Light and shadow the pin casts on the map
      L.marker([pos.lat, pos.lng], {
        pane: GROUND_PANE,
        interactive: false,
        keyboard: false,
        icon: L.divIcon({
          html: pinGroundMarkup(proj.id, tileState, 30),
          className: 'custom-substream-pin',
          iconSize: [GROUND_BOX, GROUND_BOX],
          iconAnchor: [GROUND_BOX / 2, GROUND_BOX / 2],
        }),
      }).addTo(group);
    });

    // Events: inverted-triangle pins, same size and motion for every event
    filteredEvents.forEach((ev) => {
      const pos = currentSpreadMap.get(ev.id);
      const lat = pos ? pos.lat : ev.coordinates.lat;
      const lng = pos ? pos.lng : ev.coordinates.lng;
      const isSelected = activePinEvent?.id === ev.id;
      const state = isSelected ? 'selected' : 'idle';
      const showLabel = isSelected || currentZoom >= 10.5;
      const label = ev.venueName.replace(/</g, '&lt;');
      const html = `
        <div class="relative" style="width: 44px; height: 44px;">
          ${pinMarkup(ev.id, state, 30, 44, 'event')}
          ${
            showLabel
              ? `<div class="absolute left-1/2 -translate-x-1/2 -bottom-6 px-1.5 py-0.5 bg-black/85 text-[12px] whitespace-nowrap pointer-events-none ${
                  isSelected ? 'font-bold text-white' : 'text-azulejo/90'
                }">${label}</div>`
              : ''
          }
        </div>`;
      const marker = L.marker([lat, lng], {
        icon: L.divIcon({ html, className: 'custom-substream-pin', iconSize: [44, 44], iconAnchor: [22, 22] }),
        zIndexOffset: isSelected ? 1000 : 450,
        title: `Evento: ${ev.title}`,
        keyboard: true,
      });
      marker.on('click', (e) => {
        L.DomEvent.stopPropagation(e);
        flyToEventPin(ev, 7.5);
      });
      marker.addTo(group);
      L.marker([lat, lng], {
        pane: GROUND_PANE,
        interactive: false,
        keyboard: false,
        icon: L.divIcon({
          html: pinGroundMarkup(ev.id, state, 30, 'event'),
          className: 'custom-substream-pin',
          iconSize: [GROUND_BOX, GROUND_BOX],
          iconAnchor: [GROUND_BOX / 2, GROUND_BOX / 2],
        }),
      }).addTo(group);
    });

    // Music an artist left in a place: their face in a circle, for it is theirs, not the disc's
    const esc = (t: string) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
    extraPins.forEach((pin) => {
      const pos = currentSpreadMap.get(pin.id);
      const isSelected = activePinExtra?.id === pin.id;
      const photo = artistInfo(pin.artistName)?.photo;
      const body = `<div class="w-11 h-11 rounded-full overflow-hidden border-2 bg-athos-600 text-white text-lg font-bold flex items-center justify-center ${
        isSelected ? 'border-white' : 'border-athos-300'
      }" style="box-shadow: 0 0 ${isSelected ? 28 : 16}px rgba(107,141,245,0.8)">${
        photo ? `<img src="${esc(photo)}" alt="" class="w-full h-full object-cover" />` : esc(pin.artistName.trim().charAt(0).toUpperCase())
      }</div>`;
      const html = `
        <div class="relative" style="width: 44px; height: 44px;">
          ${body}
          ${
            isSelected || currentZoom >= 10.5
              ? `<div class="absolute left-1/2 -translate-x-1/2 -bottom-6 px-1.5 py-0.5 bg-black/85 text-[12px] whitespace-nowrap pointer-events-none ${
                  isSelected ? 'font-bold text-white' : 'text-azulejo/90'
                }">Música</div>`
              : ''
          }
        </div>`;
      const point: L.LatLngTuple = [pos ? pos.lat : pin.coordinates.lat, pos ? pos.lng : pin.coordinates.lng];
      const marker = L.marker(point, {
        icon: L.divIcon({ html, className: 'custom-substream-pin', iconSize: [44, 44], iconAnchor: [22, 22] }),
        zIndexOffset: isSelected ? 1000 : 475,
        title: `Música de ${pin.artistName}`,
        keyboard: true,
      });
      marker.on('click', (e) => {
        L.DomEvent.stopPropagation(e);
        setActivePinProject(null);
        setActivePinEvent(null);
        setActivePinExtra(pin);
        map.panTo(point);
      });
      marker.addTo(group);
    });
  }, [pinProjects, densityGroups, currentSpreadMap, activePinProject, currentZoom, flyToProjectPin, filteredEvents, activePinEvent, flyToEventPin, extraPins, activePinExtra]);

  const moved = Math.abs(currentZoom - DEFAULT_ZOOM) > 1;
  const control = 'w-11 h-11 flex items-center justify-center rounded-2xl bg-panel hover:bg-control-hover text-ink';
  const card: {
    image?: string;
    face?: React.ReactNode;
    title: string;
    line: string;
    place: string;
    open: () => void;
    close: () => void;
  } | null = activePinProject
    ? {
        image: activePinProject.coverArt,
        title: activePinProject.title,
        line: activePinProject.artistName,
        place: `${activePinProject.city}, ${activePinProject.state}`,
        open: () => onSelectProject(activePinProject),
        close: () => setActivePinProject(null),
      }
    : activePinEvent
      ? {
          image: undefined,
          title: activePinEvent.title,
          line: isEventHappening(activePinEvent) ? 'Acontecendo agora' : eventSchedule(activePinEvent),
          place: `${activePinEvent.venueName}, ${activePinEvent.city}`,
          open: () => onOpenEvent(activePinEvent),
          close: () => setActivePinEvent(null),
        }
      : activePinExtra
        ? {
            face: <ArtistFace name={activePinExtra.artistName} className="w-16 h-16 text-2xl" />,
            title: activePinExtra.title,
            line: `${songCount(activePinExtra.songs.length)} de ${activePinExtra.artistName}`,
            place: `${activePinExtra.city}, ${activePinExtra.state}`,
            open: () => onOpenMusic(activePinExtra),
            close: () => setActivePinExtra(null),
          }
        : null;

  return (
    <div className="fixed inset-0 overflow-hidden bg-black">
      <h1 className="sr-only">Mapa</h1>
      <div ref={mapContainerRef} className="w-full h-full z-0" />

      {/* Search: picking a result flies there and opens its card */}
      <div className="absolute z-30 top-[72px] left-3 right-3 sm:left-6 sm:right-auto sm:w-96">
        <div className="relative">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-muted pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setSearchOpen(true);
            }}
            onFocus={() => setSearchOpen(true)}
            onBlur={() => setTimeout(() => setSearchOpen(false), 150)}
            onKeyDown={(e) => {
              if (e.key === 'Escape') {
                e.stopPropagation();
                setSearchQuery('');
              }
              if (!searchOpen || searchResults.length === 0) return;
              if (e.key === 'ArrowDown') {
                e.preventDefault();
                setSearchIndex((i) => (i + 1) % searchResults.length);
              } else if (e.key === 'ArrowUp') {
                e.preventDefault();
                setSearchIndex((i) => (i - 1 + searchResults.length) % searchResults.length);
              } else if (e.key === 'Enter') {
                e.preventDefault();
                pickSearchResult(searchResults[searchIndex]);
              }
            }}
            role="combobox"
            aria-expanded={searchOpen && searchResults.length > 0}
            aria-controls="map-search-results"
            aria-activedescendant={searchOpen && searchResults[searchIndex] ? `sr-${searchIndex}` : undefined}
            aria-autocomplete="list"
            aria-label="Buscar artista, disco, evento ou bairro"
            placeholder="Buscar"
            className="w-full h-[52px] pl-12 pr-12 rounded-2xl bg-panel text-ink placeholder-muted"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              aria-label="Limpar busca"
              className="absolute right-1 top-1 w-11 h-11 flex items-center justify-center text-muted hover:text-ink"
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>
        {searchOpen && searchQuery.trim().length >= 2 && (
          <div
            className="mt-2 max-h-[50dvh] overflow-y-auto overscroll-contain rounded-2xl bg-panel py-2"
            onMouseDown={(e) => e.preventDefault()}
          >
            {searchResults.length === 0 ? (
              <p className="px-4 py-3 text-muted">Nada encontrado.</p>
            ) : (
              <ul id="map-search-results" role="listbox" aria-label="Resultados da busca">
                {searchResults.map((r, i) => {
                  const Icon = { place: MapPin, artist: UserIcon, release: Disc3, event: CalendarDays }[r.kind];
                  return (
                    <li
                      key={r.id}
                      id={`sr-${i}`}
                      role="option"
                      aria-selected={i === searchIndex}
                      onMouseEnter={() => setSearchIndex(i)}
                      onClick={() => pickSearchResult(r)}
                      className={`min-h-[56px] px-4 py-2 flex items-center gap-4 cursor-pointer ${i === searchIndex ? 'bg-control' : ''}`}
                    >
                      <Icon className="w-5 h-5 text-muted shrink-0" aria-hidden="true" />
                      <span className="flex-1 min-w-0">
                        <span className="block font-bold text-ink truncate">{r.label}</span>
                        <span className="block text-sm text-muted truncate">{r.sub}</span>
                      </span>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        )}
      </div>

      <div className="absolute z-20 right-3 sm:right-6 top-[136px] sm:top-[72px] flex flex-col gap-2">
        <button onClick={() => mapInstanceRef.current?.zoomIn()} aria-label="Aproximar" className={control}>
          <Plus className="w-5 h-5" />
        </button>
        <button onClick={() => mapInstanceRef.current?.zoomOut()} aria-label="Afastar" className={control}>
          <Minus className="w-5 h-5" />
        </button>
        {moved && (
          <button onClick={handleResetView} aria-label="Ver o DF e o Entorno inteiros" className={control}>
            <LocateFixed className="w-5 h-5" />
          </button>
        )}
      </div>

      {/* The open pin: a disc, an event or music an artist left in a place */}
      {card && (
        <div className="absolute z-30 bottom-6 left-3 right-3 sm:left-6 sm:right-auto sm:w-96 flex items-center rounded-3xl bg-panel">
          <button onClick={card.open} className="flex-1 min-w-0 p-3 flex items-center gap-4 text-left">
            {card.face}
            {card.image && <img src={card.image} alt="" className="w-20 h-20 rounded-2xl object-cover bg-control shrink-0" />}
            <span className="flex-1 min-w-0">
              <span className="flex items-center gap-1 text-lg leading-tight font-bold text-ink">
                <span className="truncate">{card.title}</span>
                <ChevronRight className="w-5 h-5 shrink-0" aria-hidden="true" />
              </span>
              <span className="block mt-0.5 text-[15px] text-ink truncate">{card.line}</span>
              <span className="block text-[15px] text-muted truncate">{card.place}</span>
            </span>
          </button>
          <button
            onClick={card.close}
            aria-label="Fechar"
            className="w-11 h-11 mr-1 self-start mt-1 flex items-center justify-center text-muted hover:text-ink shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      )}
    </div>
  );
};
