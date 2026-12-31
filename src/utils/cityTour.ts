interface Spot {
  lat: number;
  lng: number;
}

/** Good enough to compare places a few dozen km apart */
const apart = (a: Spot, b: Spot) => Math.hypot(a.lat - b.lat, (a.lng - b.lng) * 0.962);

/** A round trip through all the places where each one is next to a neighbour, so no step crosses the whole map */
export function tourOf<T extends Spot>(places: readonly T[]): T[] {
  const left = [...places];
  const tour = left.splice(0, 1);
  while (left.length) {
    const here = tour[tour.length - 1];
    const next = left.reduce((best, p, i) => (apart(here, p) < apart(here, left[best]) ? i : best), 0);
    tour.push(...left.splice(next, 1));
  }
  // Undo the crossings: turning a stretch around when that makes the trip shorter
  const n = tour.length;
  for (let better = true; better; ) {
    better = false;
    for (let i = 1; i < n - 1; i++) {
      for (let j = i + 1; j < n; j++) {
        const [a, b, c, d] = [tour[i - 1], tour[i], tour[j], tour[(j + 1) % n]];
        if (apart(a, c) + apart(b, d) < apart(a, b) + apart(c, d) - 1e-9) {
          tour.splice(i, j - i + 1, ...tour.slice(i, j + 1).reverse());
          better = true;
        }
      }
    }
  }
  return tour;
}

/**
 * Where an arrow leads: only to the places in `stops` (those with something on them), round and round.
 * From a place that is not one of them, to the closest; from afar, to the first or the last.
 */
export function stepFrom<T extends Spot>(stops: readonly T[], here: T | null, by: 1 | -1): T | null {
  if (!stops.length) return null;
  if (!here) return stops[by === 1 ? 0 : stops.length - 1];
  const at = stops.indexOf(here);
  return at < 0 ? nearestTo(stops, here) : stops[(at + by + stops.length) % stops.length];
}

export function nearestTo<T extends Spot>(places: readonly T[], spot: Spot): T {
  return places.reduce((best, p) => (apart(p, spot) < apart(best, spot) ? p : best));
}
