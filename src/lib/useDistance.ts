import { useEffect, useState } from 'react';
import { metersBetween } from '../types/artistDrops';

export type Distance = { state: 'off' | 'looking' | 'denied' | 'failed' } | { state: 'found'; meters: number; /** How far off the phone may be, in meters */ accuracy: number };

/** How far the person is from a place while `active`. The position stays on this screen: it is never kept or sent. */
export function useDistance(place: { lat: number; lng: number }, active: boolean): Distance {
  const [distance, setDistance] = useState<Distance>({ state: 'off' });
  useEffect(() => {
    if (!active) return setDistance({ state: 'off' });
    if (!navigator.geolocation) return setDistance({ state: 'failed' });
    setDistance({ state: 'looking' });
    const watch = navigator.geolocation.watchPosition(
      ({ coords }) => setDistance({ state: 'found', meters: metersBetween({ lat: coords.latitude, lng: coords.longitude }, place), accuracy: coords.accuracy }),
      // A signal lost on the way keeps the last distance on the screen
      (err) => setDistance((d) => (d.state === 'found' ? d : { state: err.code === err.PERMISSION_DENIED ? 'denied' : 'failed' })),
      { enableHighAccuracy: true, maximumAge: 5000, timeout: 30_000 }
    );
    return () => navigator.geolocation.clearWatch(watch);
  }, [active, place.lat, place.lng]);
  return distance;
}
