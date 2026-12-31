import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { CalendarDays, ChevronRight, Disc3, LocateFixed, MapPin, Minus, Plus, Search, User as UserIcon, X } from 'lucide-react';
import maplibregl from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import { artistInfo, shownName } from '../data/artists';
import { useArtistProfiles } from '../lib/artistProfiles';
import { songCount, type PlaceMusic } from '../types/artistDrops';
import type { MusicProject } from '../types/music';
import { eventSchedule, isEventHappening, isEventVisible, type CityEvent } from '../types/events';
import { isOnMap } from '../utils/activeReleases';
import { cityMapStyle, neighbourhoodPoints, placesFilter, type Neighbourhood } from '../utils/cityMapStyle';
import { searchMap, type SearchPlace, type SearchResult } from '../utils/mapSearch';
import { nearestTo, stepFrom, tourOf } from '../utils/cityTour';
import type { PinCases } from '../lib/pinCases';
import { groundMarkup, pin3dMarkup } from '../utils/pin3d';
import { spreadOverlappingProjects } from '../utils/releaseValidation';
import { REGION_CAMERA_BOUNDS, REGION_LOCATIONS, findRegionLocation, isInRegion, isRegionPlace } from '../config/region';
import { ArtistFace } from './ArtistFace';
import { CityStepper } from './CityStepper';
import { GlassBar, type GlassItem } from './GlassBar';

/** What the map shows: one or the other, never mixed */
export type MapSection = 'artists' | 'events';
const SECTIONS: GlassItem<MapSection>[] = [
  { id: 'artists', label: 'Artistas', drawn: 'Artistas' },
  { id: 'events', label: 'Eventos', drawn: 'Eventos' },
];
const SECTIONS_SIZE = { side: 4, bar: 52, lens: 44, magnify: 1.06 };

interface RegionalMapSearchProps {
  section: MapSection;
  onSection: (section: MapSection) => void;
  projects: MusicProject[];
  events: CityEvent[];
  /** Tapping the open card of a pin goes to its artist's page */
  onOpenArtist: (project: MusicProject) => void;
  onOpenEvent: (event: CityEvent) => void;
  /** Music that artists left in places, for this person: only from artists they have a disc by */
  music: PlaceMusic[];
  onOpenMusic: (music: PlaceMusic) => void;
  /** Pin to open as soon as the map shows (just published, or coming back from its page) */
  focusedProjectId: string | null;
  onClearFocusedProject: () => void;
  focusedEventId: string | null;
  onClearFocusedEvent: () => void;
}

// Zooms are MapLibre's (one less than the Leaflet zooms of the small maps)
/** How far the map goes for a place of the Entorno: west, south, east, north */
const ENTORNO: [number, number, number, number] = [
  REGION_CAMERA_BOUNDS[0][1],
  REGION_CAMERA_BOUNDS[0][0],
  REGION_CAMERA_BOUNDS[1][1],
  REGION_CAMERA_BOUNDS[1][0],
];
type Edges = [west: number, south: number, east: number, north: number];
/** How much map there is past the cities at the ends, in degrees */
const MARGIN = 0.2;
/** How far the map can be dragged, a square around the square of the DF: it and the cities around it, with Luziânia, Formosa, Águas Lindas and Alexânia inside */
const REGION: Edges = [-48.79, -16.55, -46.91, -15.1];
/** What the screen shows from afar: Águas Lindas, Luziânia, Formosa and Planaltina de Goiás, the cities at the four ends... */
const FRAME: Edges = [-48.2817, -16.2525, -47.3342, -15.4528];
/** ...each with this much room around it, in px, and clear of the bars at the top and at the bottom */
const ROOM = { side: 110, top: 100, bottom: 175 };
/** A phone opens on where most people live, from Samambaia to Brasília; the rest is a pull away */
const PHONE_LNG = -48.06;
/** ...or a little further, when there are artists or events in the cities past that */
const edgesFor = (spots: { lat: number; lng: number }[]): Edges =>
  spots.reduce<Edges>(
    ([w, s, e, n], { lat, lng }) =>
      within(REGION, lat, lng, MARGIN)
        ? [w, s, e, n]
        : [Math.min(w, lng - 0.27), Math.min(s, lat - 0.27), Math.max(e, lng + 0.27), Math.max(n, lat + 0.27)],
    REGION
  );
const within = ([west, south, east, north]: Edges, lat: number, lng: number, inner = 0) =>
  lng > west + inner && lng < east - inner && lat > south + inner && lat < north - inner;
/** Among the buildings: where a pin takes you */
const STREET = { zoom: 14.9, bearing: -24 };
const STREET_PITCH = 62;
const MAX_ZOOM = 17;
/** Up to this many pins, each one always shows its name */
const ALWAYS_NAMED = 10;
/** The cities one by one, and from where on the map counts as being in one */
const CENTRE = REGION_LOCATIONS.find((c) => c.n === 'Brasília (Plano Piloto)')!;
/** The two wings of the Plano Piloto lie too far apart to be seen at once, so each is a stop of its own */
const WINGS = [
  { ...CENTRE, n: 'Asa Sul', lat: -15.81695, lng: -47.90005 },
  { ...CENTRE, n: 'Asa Norte', lat: -15.7628, lng: -47.88395 },
];
const CITIES = tourOf([...REGION_LOCATIONS, ...WINGS]);
const cityOf = (p: { city: string; state: string; coordinates: { lat: number; lng: number } }) => {
  const city = findRegionLocation(p.city, p.state);
  return city === CENTRE ? nearestTo([CENTRE, ...WINGS], p.coordinates) : city;
};
/** Where the arrows stop: about as far as the city can be seen with its buildings standing, and 10% closer (the user's pick) */
const CITY_ZOOM = 13.9 + Math.log2(1.1);
const IN_CITY_ZOOM = 11.2;
/** The closest it frames all the artists, or all the events, at once: still seen from above */
const ALL_ZOOM = 12.4;
/** From afar the map is seen from above, north up; it leans in as the buildings rise */
const LEAN = [10.5, 14] as const;

/** From here on every pin shows its place name; further out they would pile up */
const NAMES_ZOOM = 9.5;
// From afar, a place with this many folds into one pin that takes you there: a crowd would be a mess.
// The CDs are what the map is for, so they hold out longer. The arrows always land closer than this
const CROWD = { artists: 8, events: 2 };
const FOLD_ZOOM = 12.6;

const overview = (el: HTMLElement, edges: Edges) => {
  const phone = el.clientWidth < 640;
  // Artists further away than the region widen the view up to them
  const [west, south, east, north] = FRAME.map((side, i) => (edges[i] === REGION[i] ? side : edges[i] + (i < 2 ? MARGIN : -MARGIN))) as Edges;
  const lat = (south + north) / 2;
  const squash = Math.cos((lat * Math.PI) / 180);
  const across = Math.max(200, el.clientWidth - 2 * ROOM.side) / (east - west);
  const down = (Math.max(200, el.clientHeight - ROOM.top - ROOM.bottom) * squash) / (north - south);
  // Pixels in a degree of longitude. A phone is too narrow for the whole frame: from top to bottom it fits, the sides are a pull away
  const degree = phone ? down : Math.min(across, down);
  return {
    center: [phone ? PHONE_LNG : (west + east) / 2, lat - (((ROOM.bottom - ROOM.top) / 2) * squash) / degree] as [number, number],
    zoom: Math.log2((360 / 512) * degree),
    bearing: 0,
  };
};

/** How far the camera goes: the square, or what the screen shows from afar when that is more */
const limits = (el: HTMLElement, edges: Edges): Edges => {
  const { center, zoom } = overview(el, edges);
  const degree = (512 * 2 ** zoom) / 360;
  const x = el.clientWidth / degree / 2 + 0.001;
  const y = (el.clientHeight * Math.cos((center[1] * Math.PI) / 180)) / degree / 2 + 0.004;
  return [Math.min(edges[0], center[0] - x), Math.min(edges[1], center[1] - y), Math.max(edges[2], center[0] + x), Math.max(edges[3], center[1] + y)];
};

const inLaunchRegion = (p: MusicProject) =>
  isInRegion(p.coordinates.lat, p.coordinates.lng, 15) || isRegionPlace(p.city, p.state);

type OpenPin = { kind: 'artist'; project: MusicProject } | { kind: 'event'; event: CityEvent } | { kind: 'music'; music: PlaceMusic };

interface MapPinItem {
  id: string;
  shape: 'music' | 'event' | 'place';
  /** Music left in a place: the artist's photo, or the initial of their name */
  face?: { photo?: string; initial: string };
  /** The CD on the pin */
  cover?: string;
  /** The disc in the case; a crowd of artists has none */
  disc?: MusicProject;
  /** Shown under the pin */
  name: string;
  /** Read by screen readers */
  title: string;
  lat: number;
  lng: number;
  onPick: () => void;
}

export const RegionalMapSearch: React.FC<RegionalMapSearchProps> = ({
  section,
  onSection,
  projects,
  events,
  onOpenArtist,
  onOpenEvent,
  music,
  onOpenMusic,
  focusedProjectId,
  onClearFocusedProject,
  focusedEventId,
  onClearFocusedEvent,
}) => {
  /** The field is on screen; `searchOpen` is its list of results */
  const [searching, setSearching] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const searchRef = useRef<HTMLInputElement>(null);
  const searchButtonRef = useRef<HTMLButtonElement>(null);
  const [searchIndex, setSearchIndex] = useState(0);
  const [searchQuery, setSearchQuery] = useState('');
  const [open, setOpen] = useState<OpenPin | null>(null);
  const [neighbourhoods, setNeighbourhoods] = useState<Neighbourhood[]>([]);
  const [zoom, setZoom] = useState(8);
  const [moved, setMoved] = useState(false);
  const [city, setCity] = useState<(typeof CITIES)[number] | null>(null);
  // Old devices without WebGL get the same content as a list
  const [failed, setFailed] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  /** The 3D cases on the pins, loaded with the first of them */
  const casesRef = useRef<Promise<PinCases> | null>(null);
  /** The city the arrows went to: at the edge of the map the camera may stop closer to its neighbour */
  const steppedRef = useRef<(typeof CITIES)[number] | null>(null);
  /** The map is framing all the artists, or all the events: it is in no city in particular */
  const framedRef = useRef(false);
  /** The person went to a place past the edges of the map */
  const beyondRef = useRef(false);
  const markersRef = useRef(new Map<string, { pin: maplibregl.Marker; ground: maplibregl.Marker }>());

  // Only each artist's active release is on the map (older ones live on the artist page)
  const artists = useMemo(() => projects.filter((p) => isOnMap(p) && inLaunchRegion(p)), [projects]);
  const cityEvents = useMemo(() => {
    const now = Date.now();
    return events.filter((ev) => isEventVisible(ev, now) && isInRegion(ev.coordinates.lat, ev.coordinates.lng, 15));
  }, [events]);

  const profiles = useArtistProfiles();
  const placeMusic = useMemo(() => music.filter((m) => isInRegion(m.coordinates.lat, m.coordinates.lng, 15)), [music]);
  // An open music that is no longer for this person closes
  useEffect(() => {
    setOpen((now) => (now?.kind === 'music' && !placeMusic.some((m) => m.id === now.music.id) ? null : now));
  }, [placeMusic]);

  const edges = useMemo(() => edgesFor([...artists, ...cityEvents, ...placeMusic].map((p) => p.coordinates)), [artists, cityEvents, placeMusic]);
  const edgesRef = useRef(edges);
  edgesRef.current = edges;
  useEffect(() => {
    const map = mapRef.current;
    if (!map || beyondRef.current) return;
    const far = map.getZoom() < IN_CITY_ZOOM;
    if (!containerRef.current) return;
    map.setMinZoom(overview(containerRef.current, edges).zoom);
    map.setMaxBounds(limits(containerRef.current, edges));
    // Seen from afar, someone new past the edges comes into sight
    if (far) map.jumpTo(overview(containerRef.current, edges));
  }, [edges]);

  /** Only a place of the Entorno opens the map past its edges */
  const reach = (map: maplibregl.Map, lat: number, lng: number) => {
    steppedRef.current = null;
    framedRef.current = false;
    beyondRef.current = !within(edgesRef.current, lat, lng, 0.05);
    if (beyondRef.current) map.setMaxBounds(ENTORNO);
  };

  const goTo = useCallback((lat: number, lng: number, street = true, zoomTo = STREET.zoom) => {
    const map = mapRef.current;
    if (!map) return;
    reach(map, lat, lng);
    map.flyTo({
      center: [lng, lat],
      zoom: street ? Math.max(map.getZoom(), zoomTo) : zoomTo,
      bearing: STREET.bearing,
      duration: 2200,
      // Between the search on top and the card at the bottom
      offset: [0, 30],
    });
  }, []);

  const openArtistPin = useCallback(
    (project: MusicProject) => {
      setOpen({ kind: 'artist', project });
      const at = spreadOverlappingProjects<MusicProject | PlaceMusic>([...artists, ...placeMusic], STREET.zoom + 1).get(project.id) ?? project.coordinates;
      goTo(at.lat, at.lng);
    },
    [artists, placeMusic, goTo]
  );
  const openMusicPin = useCallback(
    (left: PlaceMusic) => {
      setOpen({ kind: 'music', music: left });
      const at = spreadOverlappingProjects<MusicProject | PlaceMusic>([...artists, ...placeMusic], STREET.zoom + 1).get(left.id) ?? left.coordinates;
      goTo(at.lat, at.lng);
    },
    [artists, placeMusic, goTo]
  );
  const openEventPin = useCallback(
    (event: CityEvent) => {
      setOpen({ kind: 'event', event });
      const at = spreadOverlappingProjects(cityEvents, STREET.zoom + 1).get(event.id) ?? event.coordinates;
      goTo(at.lat, at.lng);
    },
    [cityEvents, goTo]
  );

  const showAll = useCallback(() => {
    setOpen(null);
    beyondRef.current = false;
    steppedRef.current = null;
    framedRef.current = false;
    if (mapRef.current && containerRef.current) mapRef.current.flyTo({ ...overview(containerRef.current, edgesRef.current), duration: 1600 });
  }, []);

  const people = section === 'events' ? cityEvents : artists;
  const peopleIn = (c: (typeof CITIES)[number]) => people.filter((p) => cityOf(p) === c);
  const inCity = (c: (typeof CITIES)[number]) => peopleIn(c).length;
  // The arrows skip the cities with nothing on them
  const stops = CITIES.filter((c) => inCity(c) > 0);
  const kind = section === 'events' ? 'evento' : 'artista';
  const cityLine = (c: (typeof CITIES)[number]) => `${inCity(c)} ${kind}${inCity(c) === 1 ? '' : 's'}`;
  const goCity = (next: (typeof CITIES)[number]) => {
    const map = mapRef.current;
    if (!map) return;
    // Down among the buildings, where the artists of the city stand
    const spread: Map<string, { lat: number; lng: number }> =
      section === 'events' ? spreadOverlappingProjects(cityEvents, STREET.zoom + 1) : spreadOverlappingProjects(artists, STREET.zoom + 1);
    const box = new maplibregl.LngLatBounds();
    for (const p of peopleIn(next)) {
      const at = spread.get(p.id) ?? p.coordinates;
      box.extend([at.lng, at.lat]);
    }
    const { lat, lng } = box.getCenter();
    // With a card open, the card of the next city takes its place, and the arrows stay under the finger
    const [person, another] = peopleIn(next);
    if (!open || another) setOpen(null);
    else setOpen(section === 'events' ? { kind: 'event', event: person as CityEvent } : { kind: 'artist', project: person as MusicProject });
    reach(map, lat, lng);
    // Several of them far apart: a little further away, to have them all on screen
    const whole = map.cameraForBounds(box, { padding: 70, maxZoom: CITY_ZOOM, bearing: STREET.bearing })?.zoom ?? CITY_ZOOM;
    map.flyTo({ center: [lng, lat], zoom: Math.max(12.8, whole), bearing: STREET.bearing, duration: 2200, offset: [0, 30] });
    // After the flight starts: stopping the one before tells where the map was
    steppedRef.current = next;
    setCity(next);
  };
  const goCityRef = useRef(goCity);
  goCityRef.current = goCity;
  const stepCity = (by: 1 | -1) => {
    const next = stepFrom(stops, city, by);
    if (next) goCity(next);
  };

  /** Closer, towards the pin nearest to the middle of the screen when there is one in sight */
  const zoomIn = () => {
    const map = mapRef.current;
    if (!map) return;
    framedRef.current = false;
    const middle = map.project(map.getCenter());
    const around = [...markersRef.current.values()]
      .map((m) => m.pin.getLngLat())
      .filter((spot) => map.getBounds().contains(spot))
      .sort((a, b) => map.project(a).dist(middle) - map.project(b).dist(middle))[0];
    map.easeTo({ zoom: Math.round(map.getZoom()) + 1, around });
  };

  const startSearch = () => {
    flushSync(() => setSearching(true));
    searchRef.current?.focus();
  };
  const closeSearch = () => {
    setSearchQuery('');
    flushSync(() => setSearching(false));
    searchButtonRef.current?.focus();
  };

  /** As close as it gets with all of them on screen: the whole region only when they are all over it */
  const frame = (list: { coordinates: { lat: number; lng: number } }[]) => {
    const map = mapRef.current;
    const el = containerRef.current;
    if (!map || !el || !list.length) return;
    const box = new maplibregl.LngLatBounds();
    for (const { coordinates } of list) box.extend([coordinates.lng, coordinates.lat]);
    // Clear of the bars, with room above for what stands on each spot
    const padding = el.clientWidth < 640 ? { top: 205, bottom: 175, left: 50, right: 70 } : { top: 230, bottom: 190, left: 130, right: 130 };
    const fit = map.cameraForBounds(box, { padding, maxZoom: ALL_ZOOM, bearing: 0 });
    const { lat, lng } = box.getCenter();
    reach(map, lat, lng);
    if (!fit) return;
    map.flyTo({ center: fit.center, zoom: fit.zoom, bearing: 0, duration: 1600 });
    framedRef.current = true;
  };
  const pickSection = (id: MapSection) => {
    if (id === section) return;
    onSection(id);
    setOpen(null);
    frame(id === 'events' ? cityEvents : artists);
  };

  // Places the search can take you to: RAs, Entorno cities and neighbourhoods
  const searchResults = useMemo<SearchResult[]>(() => {
    if (searchQuery.trim().length < 2) return [];
    const places: SearchPlace[] = [
      ...REGION_LOCATIONS.map((c) => ({
        name: c.n,
        sub: c.uf === 'DF' ? 'RA do DF' : 'Cidade do Entorno',
        lat: c.lat,
        lng: c.lng,
        zoom: 14.3,
      })),
      ...neighbourhoods.map((n) => ({ name: n.name, sub: `Bairro de ${n.city}`, lat: n.lat, lng: n.lng, zoom: STREET.zoom })),
    ];
    const now = Date.now();
    return searchMap(searchQuery, {
      projects: projects.filter(inLaunchRegion),
      events: events.filter((ev) => isEventVisible(ev, now)),
      places,
    });
  }, [searchQuery, projects, events, neighbourhoods, profiles]);

  useEffect(() => setSearchIndex(0), [searchQuery]);

  const pickSearchResult = (r: SearchResult) => {
    setSearchOpen(false);
    setSearchQuery('');
    setSearching(false);
    if (r.kind === 'place') {
      setOpen(null);
      goTo(r.lat, r.lng, false, r.zoom);
    } else if (r.kind === 'event') {
      onSection('events');
      openEventPin(r.event);
    } else {
      onSection('artists');
      openArtistPin(r.release);
    }
  };

  // The map itself
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    let map: maplibregl.Map;
    try {
      map = new maplibregl.Map({
        container,
        style: cityMapStyle(),
        ...overview(container, edgesRef.current),
        // No further than the first view
        minZoom: overview(container, edgesRef.current).zoom,
        maxZoom: MAX_ZOOM,
        maxPitch: 70,
        // The lean belongs to the zoom, not to the fingers, so the map never ends up crooked
        touchPitch: false,
        pitchWithRotate: false,
        transformCameraUpdate: ({ zoom: z, bearing }) => {
          const near = Math.min(1, Math.max(0, (z - LEAN[0]) / (LEAN[1] - LEAN[0])));
          const turn = 180 * near;
          return {
            pitch: STREET_PITCH * near * (2 - near),
            bearing: Math.min(turn, Math.max(-turn, bearing)),
          };
        },
        maxBounds: limits(container, edgesRef.current),
        pixelRatio: Math.min(window.devicePixelRatio, 2),
        attributionControl: {
          compact: true,
          // The tiles bring their own credits (OpenFreeMap, OpenMapTiles, OpenStreetMap)
          customAttribution: 'IBGE',
        },
        locale: { 'Map.Title': 'Mapa do DF e Entorno' },
      });
    } catch (err) {
      console.error('O mapa não abriu neste aparelho:', err);
      setFailed(true);
      return;
    }
    mapRef.current = map;
    const markers = markersRef.current;

    const aborter = new AbortController();
    const load = (name: string) => fetch(`/data/${name}.json`, { signal: aborter.signal }).then((res) => res.json());
    const ready = new Promise<void>((done) => map.once('style.load', () => done()));
    const fill = (id: string, data: GeoJSON.GeoJSON) => map.getSource<maplibregl.GeoJSONSource>(id)?.setData(data);
    const report = (err: Error) => {
      if (err.name !== 'AbortError') console.error('Falha ao carregar os dados do mapa:', err);
    };
    Promise.all([load('region-neighborhoods') as Promise<GeoJSON.FeatureCollection>, ready])
      .then(([{ features }]) => {
        if (aborter.signal.aborted) return;
        const list = features.flatMap(({ properties: p }): Neighbourhood[] =>
          p?.b && typeof p.lat === 'number' && isInRegion(p.lat, p.lng, 15)
            ? [{ name: p.b, city: p.c || '', lat: p.lat, lng: p.lng, tier: p.t ?? 1 }]
            : []
        );
        setNeighbourhoods(list);
        fill('neighbourhoods', neighbourhoodPoints(list));
      })
      .catch(report);

    const settle = (e?: { originalEvent?: unknown }) => {
      if (e?.originalEvent) {
        steppedRef.current = null;
        framedRef.current = false;
      }
      const { lat, lng } = map.getCenter();
      if (!beyondRef.current && within(edgesRef.current, lat, lng) && String(map.getMaxBounds()?.toArray().flat()) !== String(limits(container, edgesRef.current))) map.setMaxBounds(limits(container, edgesRef.current));
      const home = overview(container, edgesRef.current);
      setZoom(map.getZoom());
      setCity(map.getZoom() < IN_CITY_ZOOM || framedRef.current ? null : (steppedRef.current ?? nearestTo(CITIES, { lat, lng })));
      setMoved(
        Math.abs(map.getZoom() - home.zoom) > 0.4 ||
          Math.abs(map.getBearing()) > 4 ||
          Math.hypot(map.getCenter().lng - home.center[0], map.getCenter().lat - home.center[1]) > 0.25
      );
    };
    settle();
    // From afar the CDs and their hubs on the ground are small; both grow all the way to the closest view
    const sizePins = () => {
      const near = Math.min(1, Math.max(0, (map.getZoom() - LEAN[0]) / (LEAN[1] - LEAN[0])));
      const close = Math.min(1, Math.max(0, (map.getZoom() - 11.5) / (STREET.zoom - 11.5)));
      const far = Math.min(1, Math.max(0, 9 - map.getZoom()));
      const closest = Math.min(1, Math.max(0, (map.getZoom() - STREET.zoom) / (MAX_ZOOM - STREET.zoom)));
      container.style.setProperty('--cd', String(1.2 - 0.12 * far + 0.6 * close + 1.6 * closest));
      container.style.setProperty('--name', String(1 - 0.2 * far));
      container.style.setProperty('--hub', String(0.36 + 0.64 * near + 0.9 * closest));
    };
    sizePins();
    map.on('zoom', sizePins);

    // The credits start folded behind their button, clear of the dock
    const credits = container.querySelector('.maplibregl-ctrl-attrib');
    map.once('idle', () => {
      credits?.classList.remove('maplibregl-compact-show');
      credits?.removeAttribute('open');
    });
    map.on('moveend', settle);
    map.on('resize', () => {
      map.setMinZoom(overview(container, edgesRef.current).zoom);
      if (!beyondRef.current) map.setMaxBounds(limits(container, edgesRef.current));
    });
    // A place name takes you there; anywhere else closes the open card
    map.on('click', (e) => {
      setOpen(null);
      const place = map.getLayer('places') && map.queryRenderedFeatures(e.point, { layers: ['places'] })[0];
      if (place && place.geometry.type === 'Point') {
        const [lng, lat] = place.geometry.coordinates;
        map.flyTo({ center: [lng, lat], zoom: Math.max(map.getZoom(), 14.3), bearing: STREET.bearing, duration: 2000 });
      }
    });

    return () => {
      aborter.abort();
      markers.clear();
      mapRef.current = null;
      casesRef.current?.then((cases) => cases.dispose()).catch(() => {});
      casesRef.current = null;
      map.remove();
    };
  }, []);

  // Open a pin from outside: just published, or back from its page
  useEffect(() => {
    if (!focusedProjectId) return;
    const target = projects.find((p) => p.id === focusedProjectId);
    if (!target) return;
    onSection('artists');
    openArtistPin(target);
    onClearFocusedProject();
  }, [focusedProjectId, projects, onSection, openArtistPin, onClearFocusedProject]);
  useEffect(() => {
    if (!focusedEventId) return;
    const target = events.find((e) => e.id === focusedEventId);
    if (!target) return;
    onSection('events');
    openEventPin(target);
    onClearFocusedEvent();
  }, [focusedEventId, events, onSection, openEventPin, onClearFocusedEvent]);

  // Esc closes the open card
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  // Where names do not all fit, the cities with a CD standing on them come first, just below its hub
  const cityNames = [...new Set(artists.map((p) => p.city))].sort().join('|');
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    const sort = () => {
      const busy = section === 'artists' ? cityNames.split('|') : [];
      const hasCd = ['in', ['get', 'name'], ['literal', busy]];
      map.setFilter('places', placesFilter(busy));
      map.setLayoutProperty('places', 'symbol-sort-key', ['case', hasCd, -1, ['get', 'order']]);
      // Below the name of the artist
      map.setLayoutProperty('places', 'text-offset', ['case', hasCd, ['literal', [0, 2.3]], ['literal', [0, 0.5]]]);
      map.setPaintProperty('places', 'text-color', ['case', hasCd, '#dfe6ff', '#8fa0d0']);
    };
    if (map.getLayer('places')) sort();
    else map.once('style.load', sort);
    return () => void map.off('style.load', sort);
  }, [cityNames, section]);

  const folded = zoom < FOLD_ZOOM;
  const step = Math.round(zoom * 2) / 2;
  // From very far the pins stay on their cities, even if they touch
  const spreadZoom = Math.max(step + 1, 10);
  const pins = useMemo<MapPinItem[]>(() => {
    /** Those of the crowded places as one pin each, and the ones left on their own */
    const fold = <T extends MusicProject | CityEvent>(list: T[], many: number, kind: string) => {
      const places = new Map<(typeof CITIES)[number], T[]>();
      for (const p of folded ? list : []) {
        const place = cityOf(p);
        if (place) places.set(place, [...(places.get(place) ?? []), p]);
      }
      const crowds = [...places].filter(([, some]) => some.length >= many);
      const inCrowd = new Set(crowds.flatMap(([, some]) => some));
      const ones = crowds.map(([place, some]): MapPinItem => ({
        id: `${kind}|${place.n}|${some.length}`,
        shape: section === 'events' ? 'event' : 'music',
        name: `${place.n.replace(/ \(.*/, '')} (${some.length})`,
        title: `Ver ${some.length} ${kind} em ${place.n}`,
        lat: some.reduce((sum, p) => sum + p.coordinates.lat, 0) / some.length,
        lng: some.reduce((sum, p) => sum + p.coordinates.lng, 0) / some.length,
        onPick: () => goCityRef.current(place),
      }));
      return { crowds: ones, single: list.filter((p) => !inCrowd.has(p)) };
    };
    if (section === 'events') {
      const { crowds, single } = fold(cityEvents, CROWD.events, 'eventos');
      const spread = spreadOverlappingProjects(single, spreadZoom);
      return [
        ...crowds,
        ...single.map((ev): MapPinItem => ({
          id: ev.id,
          shape: 'event',
          name: ev.venueName,
          title: `Evento: ${ev.title}`,
          ...at(spread.get(ev.id) ?? ev.coordinates),
          onPick: () => openEventPin(ev),
        })),
      ];
    }
    const { crowds, single } = fold(artists, CROWD.artists, 'artistas');
    // Together with the discs, so that no music hides under a case
    const spread = spreadOverlappingProjects<MusicProject | PlaceMusic>([...single, ...placeMusic], spreadZoom);
    return [
      ...crowds,
      ...placeMusic.map((m): MapPinItem => {
        const name = shownName(m.artistName);
        return {
          id: m.id,
          shape: 'place',
          face: { photo: artistInfo(m.artistName)?.photo, initial: name.charAt(0).toUpperCase() },
          name: 'Música',
          title: `Música de ${name}`,
          ...at(spread.get(m.id) ?? m.coordinates),
          onPick: () => openMusicPin(m),
        };
      }),
      ...single.map((p): MapPinItem => ({
        id: p.id,
        shape: 'music',
        cover: p.coverArt,
        disc: p,
        name: shownName(p.artistName),
        title: `${shownName(p.artistName)}, ${p.city}`,
        ...at(spread.get(p.id) ?? p.coordinates),
        onPick: () => openArtistPin(p),
      })),
    ];
  }, [section, artists, cityEvents, placeMusic, profiles, spreadZoom, folded, openArtistPin, openEventPin, openMusicPin]);

  // Pins on the map: the solid stands up facing the person, its light lies on the ground.
  // Pins that stay are moved, not redrawn, so their motion never jumps.
  const picks = useRef(new Map<string, () => void>());
  picks.current = new Map(pins.map((p) => [p.id, p.onPick]));
  const openId = open?.kind === 'artist' ? open.project.id : open?.kind === 'event' ? open.event.id : open?.music.id;
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    const markers = markersRef.current;
    const ids = new Set(pins.map((p) => p.id));
    for (const [id, m] of markers) {
      if (ids.has(id)) continue;
      const el = m.pin.getElement();
      casesRef.current?.then((cases) => cases.remove(el)).catch(() => {});
      m.pin.remove();
      m.ground.remove();
      markers.delete(id);
    }
    for (const p of pins) {
      let m = markers.get(p.id);
      if (!m) {
        const ground = document.createElement('div');
        ground.className = `loc-ground loc-ground--${p.shape}`;
        ground.setAttribute('aria-hidden', 'true');
        ground.innerHTML = groundMarkup(p.shape);
        const pin = document.createElement('button');
        pin.type = 'button';
        pin.className = `loc loc--${p.shape}`;
        pin.title = p.title;
        pin.setAttribute('aria-label', p.title);
        pin.innerHTML = pin3dMarkup(p.id, p.shape, p.name, p.face?.photo ?? p.cover, p.face?.initial);
        pin.addEventListener('click', (e) => {
          e.stopPropagation();
          picks.current.get(p.id)?.();
        });
        m = {
          ground: new maplibregl.Marker({ element: ground, pitchAlignment: 'map', rotationAlignment: 'map' }).setLngLat([p.lng, p.lat]).addTo(map),
          pin: new maplibregl.Marker({ element: pin, anchor: 'bottom' }).setLngLat([p.lng, p.lat]).addTo(map),
        };
        markers.set(p.id, m);
        if (p.shape === 'music') {
          const mine = m;
          casesRef.current ??= import('../lib/pinCases').then(({ createPinCases }) => createPinCases());
          casesRef.current
            .then((cases) => {
              if (markers.get(p.id) !== mine) return;
              cases.add(pin, { cover: p.cover, back: p.disc?.artwork?.backCover, tint: p.disc?.accentColor ?? '#1b1d22', spine: p.disc && `${shownName(p.disc.artistName)}   ${p.disc.title}` });
            })
            // Without it, the flat covers stay
            .catch(() => {});
        }
      }
      m.ground.setLngLat([p.lng, p.lat]);
      m.pin.setLngLat([p.lng, p.lat]);
      const el = m.pin.getElement();
      const isOpen = p.id === openId;
      el.classList.toggle('is-open', isOpen);
      el.classList.toggle('is-named', isOpen || pins.length <= ALWAYS_NAMED || zoom >= NAMES_ZOOM);
      m.ground.getElement().classList.toggle('is-open', isOpen);
      // The ones further south stand in front
      el.style.zIndex = String(isOpen ? 9000 : 1000 + Math.round((90 - p.lat) * 10));
    }
  }, [pins, openId, zoom]);

  const card: { image?: string; face?: string; title: string; line: string; place: string; open: () => void; close: () => void } | null =
    open?.kind === 'artist'
      ? {
          image: open.project.coverArt,
          title: shownName(open.project.artistName),
          line: open.project.title,
          place: `${open.project.city}, ${open.project.state}`,
          open: () => onOpenArtist(open.project),
          close: () => setOpen(null),
        }
      : open?.kind === 'event'
        ? {
            title: open.event.title,
            line: isEventHappening(open.event) ? 'Acontecendo agora' : eventSchedule(open.event),
            place: `${open.event.venueName}, ${open.event.city}`,
            open: () => onOpenEvent(open.event),
            close: () => setOpen(null),
          }
        : open
          ? {
              face: open.music.artistName,
              title: open.music.title,
              line: `${songCount(open.music.songs.length)} de ${shownName(open.music.artistName)}`,
              place: `${open.music.city}, ${open.music.state}`,
              open: () => onOpenMusic(open.music),
              close: () => setOpen(null),
            }
          : null;

  return (
    <div className="fixed inset-0 overflow-hidden bg-black">
      <h1 className="sr-only">Mapa</h1>
      <div ref={containerRef} className="city-map w-full h-full z-0" />

      {/* One row: what the map shows, and the search, which takes its place while open.
          Picking a result flies there and opens its card */}
      <div className="absolute z-30 top-[72px] left-3 right-3 sm:left-6 sm:right-auto sm:w-96">
        {/* The whole bar turns into the glass of the search at once (`.map-bar` in index.css) */}
        <div className={`map-bar ${searching ? 'is-searching' : ''}`}>
          <span className="dock-glass" />
          <GlassBar
            items={SECTIONS}
            current={section}
            onPick={pickSection}
            className="map-sections"
            label="O que o mapa mostra"
            size={SECTIONS_SIZE}
          />
          <span aria-hidden="true" className="map-glass" />
          <div className="map-field">
          <Search className="map-field-icon" aria-hidden="true" />
          <input
            ref={searchRef}
            type="text"
            name="busca"
            autoComplete="off"
            enterKeyHint="search"
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setSearchOpen(true);
            }}
            onFocus={() => setSearchOpen(true)}
            onBlur={() => {
              setSearchOpen(false);
              if (!searchQuery) setSearching(false);
            }}
            onKeyDown={(e) => {
              if (e.key === 'Escape') {
                e.stopPropagation();
                closeSearch();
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
            placeholder="Artista, disco ou bairro…"
            className="w-full h-[52px] pl-[52px] pr-[52px] rounded-[26px] bg-transparent text-ink placeholder-muted"
          />
          <button
            onMouseDown={(e) => e.preventDefault()}
            onClick={closeSearch}
            aria-label="Fechar busca"
            className="absolute right-1 top-1 w-11 h-11 flex items-center justify-center text-muted hover:text-ink"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
          </div>
          <button
            ref={searchButtonRef}
            onClick={startSearch}
            aria-label="Buscar no mapa"
            aria-hidden={searching}
            tabIndex={searching ? -1 : undefined}
            className="map-search"
          >
            <Search className="w-5 h-5" aria-hidden="true" />
          </button>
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

      {!failed && (
        <div className={`map-controls ${card ? 'is-raised' : ''}`}>
          {moved && (
            <button onClick={showAll} aria-label="Voltar à vista de longe">
              <LocateFixed className="w-5 h-5" aria-hidden="true" />
            </button>
          )}
          <div role="group" aria-label="Zoom">
            <button onClick={() => zoomIn()} aria-label="Aproximar">
              <Plus className="w-5 h-5" aria-hidden="true" />
            </button>
            <button onClick={() => mapRef.current?.zoomOut()} aria-label="Afastar">
              <Minus className="w-5 h-5" aria-hidden="true" />
            </button>
          </div>
        </div>
      )}

      {!failed && !searching && stops.length > 0 && (
        <CityStepper
          city={city && stops.includes(city) ? { name: city.n.replace(/^.*\((.*)\)$/, '$1'), line: cityLine(city) } : null}
          idle={`${stops.length} com ${kind}`}
          onStep={stepCity}
          raised={!!card}
        />
      )}

      {failed && (
        <ul className="absolute inset-x-6 top-[208px] bottom-24 overflow-y-auto">
          {pins.map((p) => (
            <li key={p.id}>
              <button onClick={p.onPick} className="w-full min-h-[56px] text-left text-lg font-bold text-ink">
                {p.name}
              </button>
            </li>
          ))}
        </ul>
      )}

      {pins.length === 0 && (
        <p role="status" className="absolute z-20 top-36 left-1/2 -translate-x-1/2 w-max max-w-[calc(100%-2rem)] px-5 py-3 rounded-2xl bg-panel text-[15px] text-ink">
          {section === 'events' ? 'Nenhum evento marcado por enquanto.' : 'Nenhum artista no mapa por enquanto.'}
        </p>
      )}

      {/* The open pin: an artist (with the current disc), an event or music left in a place */}
      {card && (
        <div className="absolute z-30 bottom-[calc(env(safe-area-inset-bottom,0px)+6rem)] left-3 right-3 sm:left-6 sm:right-auto sm:w-96 flex items-center rounded-3xl bg-panel">
          <button onClick={card.open} className="flex-1 min-w-0 p-3 flex items-center gap-4 text-left">
            {card.face && <ArtistFace name={card.face} className="w-16 h-16 text-2xl" />}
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

function at({ lat, lng }: { lat: number; lng: number }) {
  return { lat, lng };
}
