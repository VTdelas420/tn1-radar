/**
 * The cases side by side: one in front, whole, and its neighbours turned away at its sides. The list goes around with
 * no first and no last: whoever leaves by one side comes back by the other, in the dark, where nobody sees it change.
 */

/** Farther than this many steps from the front, a case is not drawn */
export const FARTHEST = 4.5;

export const smoothstep = (from: number, to: number, v: number) => {
  const t = Math.min(1, Math.max(0, (v - from) / (to - from)));
  return t * t * (3 - 2 * t);
};

/** Steps from `position` to place `index` of `count`, by the shortest way around: negative to the left */
export const stepsTo = (index: number, position: number, count: number) => {
  const way = (index - position) / count;
  return (way - Math.round(way)) * count;
};

export interface RowPlace {
  /** To the side, and behind the one in front, in times the size of a case */
  x: number;
  back: number;
  /** And a little more for each step, whatever their size */
  beyond: number;
  /** How much it turns away */
  turn: number;
  /** From 0, in the dark, to 1 */
  light: number;
}

/** `around`: how many go around with no end; none when the row has two ends */
export function rowPlace(steps: number, around?: number): RowPlace {
  const far = Math.abs(steps);
  const way = Math.sign(steps);
  const side = smoothstep(0, 1, far);
  const past = Math.max(0, far - 1);
  return {
    x: way * (side * 1.14 + past * 0.42),
    back: side * 0.75,
    beyond: past * 0.12,
    turn: -way * side * 1.05,
    light: around ? smoothstep(around / 2, around / 2 - 0.5, far) : 1,
  };
}
