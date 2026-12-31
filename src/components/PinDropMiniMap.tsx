import React, { useEffect, useRef, useState } from 'react';
import maplibregl from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import { cityMapStyle, neighbourhoodPoints, type Neighbourhood } from '../utils/cityMapStyle';
import { groundMarkup, pin3dMarkup } from '../utils/pin3d';
import { REGION_CAMERA_BOUNDS, isInRegion } from '../config/region';

interface PinDropMiniMapProps {
  lat: number;
  lng: number;
  /** Called when the person taps the map or drags the pin (only inside the region). */
  onChange: (lat: number, lng: number) => void;
  /** Changes when the chosen RA/city changes, so the map recentres there. */
  focusKey: string;
  /** The pin that will stand on the big map: the triangle of an event, or music left in a place */
  shape: 'event' | 'place';
  /** Help line under the map */
  hint: string;
}

/** Among the buildings, leaning as the big map does there */
const VIEW = { zoom: 14.2, pitch: 50 };
const [[SOUTH, WEST], [NORTH, EAST]] = REGION_CAMERA_BOUNDS;

/** The big map in a form, with one pin: tap or drag to say the exact spot. */
export const PinDropMiniMap: React.FC<PinDropMiniMapProps> = ({ lat, lng, onChange, focusKey, shape, hint }) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const moveRef = useRef<(spot: maplibregl.LngLatLike) => void>(() => {});
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    let map: maplibregl.Map;
    try {
      map = new maplibregl.Map({
        container,
        style: cityMapStyle(),
        center: [lng, lat],
        ...VIEW,
        minZoom: 9,
        maxZoom: 17,
        maxBounds: [WEST, SOUTH, EAST, NORTH],
        dragRotate: false,
        touchPitch: false,
        pitchWithRotate: false,
        pixelRatio: Math.min(window.devicePixelRatio, 2),
        attributionControl: { compact: true, customAttribution: 'IBGE' },
        locale: {
          'Map.Title': 'Mapa: toque ou arraste o pino até o ponto exato',
          'NavigationControl.ZoomIn': 'Aproximar',
          'NavigationControl.ZoomOut': 'Afastar',
        },
      });
    } catch (err) {
      console.error('O mapa não abriu neste aparelho:', err);
      setFailed(true);
      return;
    }
    mapRef.current = map;
    map.touchZoomRotate.disableRotation();
    map.addControl(new maplibregl.NavigationControl({ showCompass: false }), 'top-right');

    const aborter = new AbortController();
    const ready = new Promise<void>((done) => map.once('style.load', () => done()));
    const report = (err: Error) => {
      if (err.name !== 'AbortError') console.error('Falha ao carregar os dados do mapa:', err);
    };
    // The names of the neighbourhoods, to find the way, and the sights in 3D
    Promise.all([fetch('/data/region-neighborhoods.json', { signal: aborter.signal }).then((res) => res.json() as Promise<GeoJSON.FeatureCollection>), ready])
      .then(([{ features }]) => {
        if (aborter.signal.aborted) return;
        const list = features.flatMap(({ properties: p }): Neighbourhood[] =>
          p?.b && typeof p.lat === 'number' && isInRegion(p.lat, p.lng, 15) ? [{ name: p.b, city: p.c || '', lat: p.lat, lng: p.lng, tier: p.t ?? 1 }] : []
        );
        map.getSource<maplibregl.GeoJSONSource>('neighbourhoods')?.setData(neighbourhoodPoints(list));
      })
      .catch(report);
    Promise.all([import('../lib/landmarkLayer'), ready])
      .then(([{ createLandmarkLayer }]) => {
        if (!aborter.signal.aborted) map.addLayer(createLandmarkLayer(), 'neighbourhoods');
      })
      .catch(report);

    const ground = document.createElement('div');
    ground.className = `loc-ground loc-ground--${shape} is-open`;
    ground.innerHTML = groundMarkup(shape);
    const pin = document.createElement('div');
    pin.className = `loc loc--${shape} loc--drag is-open`;
    pin.innerHTML = pin3dMarkup('novo', shape, '', undefined, '♪');
    const light = new maplibregl.Marker({ element: ground, subpixelPositioning: true, pitchAlignment: 'map', rotationAlignment: 'map' }).setLngLat([lng, lat]).addTo(map);
    const marker = new maplibregl.Marker({ element: pin, subpixelPositioning: true, anchor: 'bottom', draggable: true }).setLngLat([lng, lat]).addTo(map);

    // Last spot inside the region, where the pin goes back to when dropped outside
    let last: maplibregl.LngLatLike = [lng, lat];
    const move = (spot: maplibregl.LngLatLike) => {
      last = spot;
      light.setLngLat(spot);
      marker.setLngLat(spot);
    };
    moveRef.current = move;
    const choose = (spot: maplibregl.LngLat) => {
      if (!isInRegion(spot.lat, spot.lng)) return move(last);
      move(spot);
      onChangeRef.current(Number(spot.lat.toFixed(5)), Number(spot.lng.toFixed(5)));
    };
    map.on('click', (e) => choose(e.lngLat));
    marker.on('drag', () => light.setLngLat(marker.getLngLat()));
    marker.on('dragend', () => choose(marker.getLngLat()));

    // The credits start folded behind their button
    map.once('idle', () => {
      const credits = container.querySelector('.maplibregl-ctrl-attrib');
      credits?.classList.remove('maplibregl-compact-show');
      credits?.removeAttribute('open');
    });

    return () => {
      aborter.abort();
      mapRef.current = null;
      map.remove();
    };
    // Created once; position updates are handled below
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Keep the pin in sync with a spot chosen elsewhere (the city)
  useEffect(() => moveRef.current([lng, lat]), [lat, lng]);

  // New city chosen: recentre the view there
  const shownKey = useRef(focusKey);
  useEffect(() => {
    if (shownKey.current === focusKey) return;
    shownKey.current = focusKey;
    mapRef.current?.flyTo({ center: [lng, lat], ...VIEW, duration: 1600 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focusKey]);

  if (failed) return <p className="p-5 rounded-3xl bg-control text-ink">O mapa não abriu neste aparelho. Fica valendo o centro da cidade escolhida.</p>;
  return (
    <div>
      <div ref={containerRef} className="city-map city-map--small w-full h-56 lg:h-72 rounded-3xl overflow-hidden" />
      <p className="mt-2 text-[15px] text-muted">{hint}</p>
    </div>
  );
};
