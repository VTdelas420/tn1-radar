/**
 * The marks a person's own CD case gathers with use, as real acrylic does. They come out of a
 * number born with the case: the same case always has the same marks, and new ones only join them.
 * What wears a case is listening: hairlines from the first hours, deep scratches and fading paper
 * (agedPaper.ts) from some tens, cracks and clouded acrylic from about a hundred, and at a thousand it is in ruins.
 * Our discs last some 16 minutes: hearing one every day makes about a hundred hours a year.
 * Measures are in millimetres from the middle of a side of the case, which is 142 × 125.
 */
export interface Wear {
  seed: number;
  /** Listened to, and a little for each time it was turned over */
  hours: number;
}

export interface CaseMark {
  /** A crack goes through the case and is seen from both sides */
  side: 'front' | 'back' | 'through';
  /** Each bent a little by its middle point; a scuff is many very short ones */
  lines: [x1: number, y1: number, midX: number, midY: number, x2: number, y2: number][];
  /** In mm */
  width: number;
  /** 0 to 1 */
  depth: number;
}

const HALF = { w: 70, h: 61.5 };
/** In ruins */
export const RUIN_HOURS = 1000;
/** 0 for a new case, 1 in ruins. The first hours show soon, and each stage takes much longer than the one before */
const age = (hours: number) => Math.min(1, Math.log10(1 + Math.max(0, hours)) / Math.log10(1 + RUIN_HOURS));
const MOST = 260;
export const marksAfter = (hours: number) => Math.floor(MOST * age(hours) ** 1.9);
/** The first scratches are only hairlines */
const SHALLOW = 34;
/** The hours at which each crack opens; it goes on growing after that */
const CRACKS = [90, 200, 340, 520, 720, 900];
/** How much the printed paper faded, 0 to 1 */
export const fadeAfter = (hours: number) => Math.max(0, (age(hours) - 0.44) / 0.56) ** 1.15;
/** How clouded the acrylic is, 0 to 1 */
export const cloudAfter = (hours: number) => Math.max(0, (age(hours) - 0.62) / 0.38) ** 1.3;

/** Always the same numbers, from 0 to 1, out of the same seed */
export function numbers(seed: number) {
  let a = seed | 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

type Line = CaseMark['lines'][number];
const straight = (x1: number, y1: number, x2: number, y2: number): Line => [x1, y1, (x1 + x2) / 2, (y1 + y2) / 2, x2, y2];

/** A crack comes in from the border, turning a little at each step and opening branches; `grown` is how much of it is there */
function crack(next: () => number, grown: number): CaseMark[] {
  const between = (a: number, b: number) => a + next() * (b - a);
  // It starts where a case is weak: near a corner, and more often on the side of the hinge
  const upright = next() < 0.4;
  const [sideX, sideY] = [next() < 0.65 ? -1 : 1, next() < 0.5 ? -1 : 1];
  let x = sideX * HALF.w * (upright ? between(0.45, 0.95) : 1);
  let y = sideY * HALF.h * (upright ? 1 : between(0.35, 0.95));
  let way = Math.atan2(between(-0.6, 0.6) * HALF.h - y, between(-0.6, 0.6) * HALF.w - x);
  const steps = 6 + Math.floor(next() * 5);
  const marks: CaseMark[] = [];
  for (let i = 0; i < steps; i++) {
    // Acrylic breaks in straight runs, with a sharp turn now and then
    way += next() < 0.25 ? between(-0.9, 0.9) : between(-0.12, 0.12);
    const long = between(7, 21);
    const [toX, toY] = [x + Math.cos(way) * long, y + Math.sin(way) * long];
    const width = 0.34 - (0.2 * i) / steps;
    const lines = [straight(x, y, toX, toY)];
    const depth = between(0.35, 1);
    // The other face of the break, a hair away
    const [ox, oy] = [-Math.sin(way) * 0.55, Math.cos(way) * 0.55];
    marks.push({ side: 'through', lines: [straight(x + ox, y + oy, toX + ox, toY + oy)], width: 0.16, depth: depth * 0.45 });
    // Few branches: many of them, meeting at one point, look drawn
    if (next() < 0.14) {
      let [bx, by, turn] = [toX, toY, way + (next() < 0.5 ? -1 : 1) * between(0.35, 0.8)];
      for (let n = 0; n < 2; n++) {
        const [ex, ey] = [bx + Math.cos(turn) * between(4, 15), by + Math.sin(turn) * between(4, 15)];
        lines.push(straight(bx, by, ex, ey));
        [bx, by, turn] = [ex, ey, turn + between(-0.15, 0.15)];
      }
    }
    marks.push({ side: 'through', lines, width, depth });
    [x, y] = [toX, toY];
  }
  return marks.slice(0, 2 * Math.ceil(steps * grown));
}

/**
 * The life each case had, drawn once and for all with its number: a window with sun, a backpack, a
 * careless hand, a careful shelf. Never one of them alone: every case mixes them in its own doses.
 */
export interface Past {
  /** How much the paper fades, and to which colour: warm, cold, rosy or greenish */
  sun: number;
  tone: [warm: number, cold: number, rosy: number, green: number];
  /** A corner that was once folded: which one, and how large */
  fold: { much: number; x: 1 | -1; y: 1 | -1; size: number };
  /** Worn borders, and how clear the disc's own ring is on the booklet that lies over it */
  border: number;
  ring: number;
  /** How many times the booklet and the back cover tear (paperTears.ts) */
  tears: number;
  backTears: number;
  /** Many or few scratches; and of which kind: the curves of who wipes it, or short knocks */
  scratches: number;
  circles: number;
  knocks: number;
  /** Below 1 it cracks and tears earlier */
  strong: number;
}

export function pastOf(seed: number): Past {
  const next = numbers(seed ^ 0x6a09e667);
  const between = (a: number, b: number) => a + next() * (b - a);
  /** Mostly little, and now and then a lot */
  const dose = (chance: number) => (next() < chance ? between(0.55, 1) : 0);
  const side = () => (next() < 0.5 ? -1 : 1);
  // One way of fading leads and the others only tint it; the warm one is the most common
  const lead = next();
  const leader = lead < 0.46 ? 0 : lead < 0.7 ? 1 : lead < 0.86 ? 2 : 3;
  const tone = [0, 1, 2, 3].map((i) => (i === leader ? 1 : next() * 0.25));
  const all = tone.reduce((a, b) => a + b);
  return {
    sun: between(0.55, 1.45),
    tone: tone.map((t) => t / all) as Past['tone'],
    fold: { much: dose(0.45), x: side(), y: side(), size: between(0.1, 0.3) },
    border: between(0.3, 1.7),
    ring: between(0.55, 1.2),
    tears: 1 + Math.floor(next() * 3),
    backTears: 1 + Math.floor(next() * 2),
    scratches: between(0.45, 1.25),
    circles: next() < 0.35 ? between(0.3, 0.75) : 0.04,
    knocks: next() < 0.35 ? between(0.25, 0.6) : 0.08,
    strong: between(0.7, 1.7),
  };
}

export function caseMarks({ seed, hours }: Wear): CaseMark[] {
  const past = pastOf(seed);
  /** The way this person's hand goes over the case: most marks lean to it */
  const lean = (numbers(seed)() - 0.5) * 2.4;
  const scratches = Array.from({ length: Math.ceil(marksAfter(hours) * past.scratches) }, (_, i): CaseMark => {
    const next = numbers(seed ^ Math.imul(i + 1, 0x9e3779b1));
    const between = (a: number, b: number) => a + next() * (b - a);
    const side = next() < 0.6 ? 'front' : 'back';
    const kind = next();
    if (kind < 0.16) {
      // The corner that touches the table
      const [cx, cy] = [Math.sign(between(-1, 1)) * HALF.w, Math.sign(between(-1, 1)) * HALF.h];
      const lines = Array.from({ length: 9 }, (): CaseMark['lines'][number] => {
        const x = cx - Math.sign(cx) * next() ** 2 * 9;
        const y = cy - Math.sign(cy) * next() ** 2 * 9;
        const [dx, dy] = [between(-1.4, 1.4), between(-1.4, 1.4)];
        return [x, y, x + dx / 2, y + dy / 2, x + dx, y + dy];
      });
      return { side, lines, width: 0.32, depth: between(0.35, 0.7) };
    }
    const style = next();
    if (style < past.circles) {
      // Wiped with a cloth: short curves, each about its own middle
      const r = between(12, 66);
      const from = next() * Math.PI * 2;
      const wide = between(0.15, 0.5);
      const [cx, cy] = [between(-45, 45), between(-40, 40)];
      const on = (way: number, out: number) => [cx + Math.cos(way) * out, cy + Math.sin(way) * out] as const;
      const lines: Line[] = [[...on(from, r), ...on(from + wide / 2, r / Math.cos(wide / 2)), ...on(from + wide, r)]];
      return { side, lines, width: between(0.12, 0.24), depth: between(0.25, 0.8) };
    }
    if (style > 1 - past.knocks) {
      const [x, y, way] = [between(-0.95, 0.95) * HALF.w, between(-0.95, 0.95) * HALF.h, next() * Math.PI];
      const long = between(0.8, 4.5);
      return { side, lines: [straight(x, y, x + Math.cos(way) * long, y + Math.sin(way) * long)], width: between(0.3, 0.8), depth: between(0.5, 1) };
    }
    const angle = lean + (next() + next() - 1) * 0.9;
    const long = 6 + next() ** 2 * 46;
    const [x, y] = [between(-0.92, 0.92) * HALF.w, between(-0.92, 0.92) * HALF.h];
    const [dx, dy] = [Math.cos(angle) * long, Math.sin(angle) * long];
    const bend = between(-0.09, 0.09);
    // Some come in twos and threes, from the case beside it on the shelf
    const together = kind > 0.8 ? 2 + Math.floor(next() * 2) : 1;
    const lines = Array.from({ length: together }, (_, n): CaseMark['lines'][number] => {
      const [ox, oy] = [x - Math.sin(angle) * n * 1.1, y + Math.cos(angle) * n * 1.1];
      const cut = n === 0 ? 1 : between(0.4, 0.9);
      return [ox, oy, ox + (dx * cut) / 2 - dy * bend, oy + (dy * cut) / 2 + dx * bend, ox + dx * cut, oy + dy * cut];
    });
    const deep = i > SHALLOW && next() < 0.3;
    return deep
      ? { side, lines, width: between(0.35, 0.7), depth: 1 }
      : { side, lines, width: between(0.13, 0.26), depth: between(0.25, 0.9) };
  });
  const cracks = CRACKS.map((from) => from * past.strong).flatMap((from, i) =>
    hours < from ? [] : crack(numbers(seed ^ Math.imul(i + 1, 0x51ed270b)), Math.min(1, 0.35 + Math.log(hours / from) / 1.4))
  );
  return [...scratches, ...cracks];
}
