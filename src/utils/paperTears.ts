import { numbers, pastOf, type Wear } from './caseMarks';

type Point = [x: number, y: number];

/** A hole in the paper, and the bare fibres around it, where the ink came off with the paper. In mm from its middle */
export interface Tear {
  hole: Point[];
  bare: Point[];
}

/** The hours at which each tear opens; it goes on growing after that */
const TEARS = [140, 360, 720];

/** The uneven way paper gives: long waves with smaller and smaller ones on them */
function roughness(next: () => number) {
  const waves = [[0.13, 1.5], [0.34, 0.8], [0.8, 0.45], [1.9, 0.26], [4.3, 0.14]].map(([often, high]) => ({
    often: often * (0.75 + next() * 0.5),
    high,
    from: next() * Math.PI * 2,
  }));
  return (s: number) => waves.reduce((sum, w) => sum + Math.sin(s * w.often + w.from) * w.high, 0);
}

/** Both sides of a cut that follows a slightly bent way; `wide` says how open it is from 0 to 1 of its length */
function cut(next: () => number, x: number, y: number, way: number, long: number, wide: (t: number) => number): Tear {
  const bend = (next() - 0.5) * 1.1;
  const sides = [1, -1].map((side) => ({ side, rough: roughness(next), fibre: roughness(next), rim: 0.35 + next() ** 2 * 1.5, hole: [] as Point[], bare: [] as Point[] }));
  const steps = 90;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const open = wide(t);
    const angle = way + bend * t;
    for (const { side, rough, fibre, rim, hole, bare } of sides) {
      // The two lips were one: they wander together, and only a little apart
      const together = sides[0].fibre(t * long * 0.6) * 0.9;
      const out = Math.max(0, open + rough(t * long) * Math.min(0.7, open * 0.3));
      const more = out + (0.25 + rim * (0.55 + 0.25 * fibre(t * long + 40))) * Math.min(1, 0.15 + open / 2);
      const put = (r: number): Point => [x - Math.sin(angle) * (side * r + together), y + Math.cos(angle) * (side * r + together)];
      hole.push(put(out));
      bare.push(put(Math.max(out, more)));
    }
    x += (Math.cos(angle) * long) / steps;
    y += (Math.sin(angle) * long) / steps;
  }
  const around = (kind: 'hole' | 'bare') => [...sides[0][kind], ...sides[1][kind].reverse()];
  return { hole: around('hole'), bare: around('bare') };
}

/** The two papers of a case, in mm */
export const PAPERS = { cover: { w: 120, h: 120 }, back: { w: 138, h: 118 } };

/** The tears of one of the papers of a case: few and small. Always the same ones for the same case; with the hours they open more. */
export function paperTears({ seed, hours }: Wear, paper: keyof typeof PAPERS): Tear[] {
  const past = pastOf(seed);
  const own = paper === 'cover' ? seed : seed ^ 0x7f4a7c15;
  const place = numbers(own ^ 0x1b873593);
  const { w, h } = PAPERS[paper];
  /** Each on its own side of the paper, so they do not pile up */
  const first = Math.floor(place() * 4);
  const way = place() < 0.5 ? 1 : 3;
  return TEARS.slice(0, paper === 'cover' ? past.tears : past.backTears).flatMap((opens, i) => {
    const from = opens * past.strong;
    if (hours < from) return [];
    const grown = Math.min(1, 0.45 + Math.log(hours / from) / 2.2);
    const next = numbers(own ^ Math.imul(i + 1, 0x3c6ef372));
    const between = (a: number, b: number) => a + next() * (b - a);
    // The back cover has the names of the songs: it only tears from the top and the bottom, and less
    const side = paper === 'back' ? 1 + 2 * ((first + i) % 2) : (first + i * way) % 4;
    const out = (side * Math.PI) / 2;
    if (paper === 'back' || next() < 0.7) {
      // From the border inwards, closing to a point
      const [reach, across] = side % 2 ? [h / 2, w / 2] : [w / 2, h / 2];
      const along = between(-0.45, 0.45) * across;
      const [x, y] = [Math.cos(out) * (reach + 2) - Math.sin(out) * along, Math.sin(out) * (reach + 2) + Math.cos(out) * along];
      const mouth = between(2, 4.5) * (0.5 + 0.5 * grown);
      const shut = between(0.6, 1.2);
      const long = (paper === 'back' ? between(12, 22) : between(16, 30)) * grown;
      return [cut(next, x, y, out + Math.PI + between(-0.6, 0.6), long, (t) => mouth * (1 - t) ** shut)];
    }
    // In the middle of the paper, as when something caught it
    const [x, y, lean] = [Math.cos(out) * between(26, 40), Math.sin(out) * between(26, 40), next() * Math.PI * 2];
    const [long, mouth] = [between(13, 24) * grown, between(1.4, 3) * (0.5 + 0.5 * grown)];
    return [cut(next, x - (Math.cos(lean) * long) / 2, y - (Math.sin(lean) * long) / 2, lean, long, (t) => mouth * Math.sin(Math.PI * t) ** 0.9)];
  });
}
