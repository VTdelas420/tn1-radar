/** Below this many ms between frames the movement looks smooth enough */
const SMOOTH = 24;
/** The frames looked at together; what is said below in "looks" is this many frames, some 3/4 of a second */
const FRAMES = 45;
const STEP = 0.8;
/** Looks in a row that must be slow before the drawing loses pixels: a song starting or a cover arriving is not a weak card */
const SLOW_LOOKS = 2;
/** Smooth looks before trying one step sharper; twice as many each time that proves too much */
const TRY_AFTER = 4;
const TRY_AT_MOST = 256;
/** When fewer pixels did not help: looks at full sharpness before judging again, also twice as many each time */
const REST = 80;

/**
 * Watches the time between frames and says how sharp to draw (1 is full, `least` the worst allowed): a weak graphics
 * card gets fewer pixels until the movement is smooth. The sharpness always comes back: little by little once the
 * movement is smooth again, or at once when fewer pixels do not help (a phone saving battery draws 30 a second
 * whatever we do). Returns a number only when it changes.
 */
export function drawingPace(least = 0.64): (gap: number) => number | undefined {
  let level = 0;
  let gaps: number[] = [];
  let slow = 0;
  let smooth = 0;
  /** How slow it was when it last lost pixels, until it is smooth */
  let slowest = 0;
  let tryAfter = TRY_AFTER;
  /** One step sharper than what was known to be smooth */
  let trying = false;
  let rest = 0;
  let restNext = REST;
  const at = (l: number) => Math.max(least, STEP ** l);
  const to = (next: number) => {
    slow = smooth = 0;
    const changed = at(next) !== at(level);
    level = next;
    return changed ? at(level) : undefined;
  };
  return (gap) => {
    // A long gap is a hidden tab or a page still loading, not a slow card
    if (gap > 250) return undefined;
    gaps.push(gap);
    if (gaps.length < FRAMES) return undefined;
    // The one in the middle: a few long frames among short ones do not count
    const pace = gaps.sort((a, b) => a - b)[FRAMES >> 1];
    gaps = [];
    if (rest > 0) {
      rest--;
      return undefined;
    }
    if (pace < SMOOTH) {
      slow = slowest = 0;
      smooth++;
      if (trying && smooth >= TRY_AFTER) trying = false;
      if (level === 0 || smooth < tryAfter) return undefined;
      trying = true;
      return to(level - 1);
    }
    smooth = 0;
    if (trying) {
      trying = false;
      tryAfter = Math.min(TRY_AT_MOST, tryAfter * 2);
      return to(level + 1);
    }
    if (++slow < SLOW_LOOKS) return undefined;
    if (slowest && pace > slowest * 0.92) {
      slowest = 0;
      rest = restNext;
      restNext *= 2;
      return to(0);
    }
    if (at(level) === least) return undefined;
    slowest = pace;
    return to(level + 1);
  };
}
