type Spot = { lat: number; lng: number };

/** Cities too close to be told apart from afar go together: each one joins the first group whose middle is within `reach` degrees. */
export function nearPlaces<T extends Spot>(places: T[], reach: number): T[][] {
  const groups: T[][] = [];
  const middle = (list: T[], side: keyof Spot) => list.reduce((sum, p) => sum + p[side], 0) / list.length;
  for (const p of places) {
    const group = groups.find((g) => Math.hypot(middle(g, 'lat') - p.lat, middle(g, 'lng') - p.lng) <= reach);
    if (group) group.push(p);
    else groups.push([p]);
  }
  return groups;
}
