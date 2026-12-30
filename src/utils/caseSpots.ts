/** Where a case stands on the screen: its middle and its width, in pixels. */
export interface Spot {
  x: number;
  y: number;
  w: number;
}

/** A jewel case, in the units of its 3D geometry */
export const CASE = { w: 1.42, h: 1.25 };

/** The case in front, alone in the middle of its stage */
export const stageSpot = (width: number, height: number): Spot => ({
  x: width / 2,
  y: height / 2,
  w: Math.min((height * 0.76 * CASE.w) / CASE.h, width * 0.8),
});

/** A case in a row, inside its place */
export const cellSpot = (cell: DOMRect, from: { left: number; top: number }): Spot => ({
  x: cell.left + cell.width / 2 - from.left,
  y: cell.top + cell.height / 2 - from.top,
  w: Math.min(cell.width * 0.94, (cell.height * 0.9 * CASE.w) / CASE.h),
});
