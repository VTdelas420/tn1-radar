/** Below this many ms between frames the movement looks smooth enough */
const SMOOTH = 24;
const FRAMES = 45;
const STEP = 0.8;
const LEAST = 0.5;

/**
 * Watches the time between frames and says how sharp to draw (1 is full): a weak graphics card gets
 * fewer pixels until the movement is smooth. When fewer pixels do not help (a phone saving battery
 * draws 30 a second whatever we do), the sharpness comes back. Returns a number only when it changes.
 */
export function drawingPace(): (gap: number) => number | undefined {
  let sharp = 1;
  let previous = 1;
  let slowest = 0;
  let sum = 0;
  let count = 0;
  let settled = false;
  return (gap) => {
    // A long gap is a hidden tab or a page still loading, not a slow card
    if (settled || gap > 250) return undefined;
    sum += gap;
    if (++count < FRAMES) return undefined;
    const pace = sum / count;
    sum = count = 0;
    if (pace < SMOOTH) {
      slowest = 0;
      return undefined;
    }
    const before = sharp;
    if (slowest && pace > slowest * 0.92) {
      sharp = previous;
      settled = true;
    } else {
      previous = sharp;
      slowest = pace;
      sharp = Math.max(LEAST, sharp * STEP);
    }
    return sharp === before ? undefined : sharp;
  };
}
