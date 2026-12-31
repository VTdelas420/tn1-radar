/**
 * The bubble of a glass panel (GlassGroup): the clear glass of the dock, sliding with a spring to the item
 * under the finger or the mouse. It stretches the way it goes, and swells a little while pressed.
 */
export interface GlassBubble {
  /** Slide to an item of the group; with none, it fades where it is */
  to: (item: HTMLElement | null) => void;
  /** Under the finger it swells a little */
  hold: (held: boolean) => void;
  /** The group changed size: stay on the same item */
  settle: () => void;
  dispose: () => void;
}

/** The same spring as the glass of the dock (dockLens.ts) */
const PULL = 260;
const DRAG = 23;
/** Items passed in a second at which it is stretched the most */
const FULL_SPEED = 9;

export function createGlassBubble(group: HTMLElement, bubble: HTMLElement): GlassBubble {
  const still = window.matchMedia('(prefers-reduced-motion: reduce)');
  const at = { x: 0, y: 0, w: 0, h: 0 };
  const goal = { ...at };
  const speed = { x: 0, y: 0 };
  let item: HTMLElement | null = null;
  let swell = 0;
  let held = false;
  let request = 0;
  let before = 0;

  const measure = () => {
    if (!item) return;
    const box = item.getBoundingClientRect();
    const frame = group.getBoundingClientRect();
    Object.assign(goal, { x: box.left - frame.left, y: box.top - frame.top, w: box.width, h: box.height });
  };
  const draw = () => {
    const across = Math.min(1, Math.abs(speed.x) / (FULL_SPEED * (at.w || 1)));
    const down = Math.min(1, Math.abs(speed.y) / (FULL_SPEED * (at.h || 1)));
    // In px, so that a wide row does not grow more than a small button
    const grow = (size: number, px: number) => 1 + px / (size || 1);
    const sx = grow(at.w, 14 * across - 12 * down + 5 * swell);
    const sy = grow(at.h, 18 * down - 5 * across + 5 * swell);
    bubble.style.width = `${at.w}px`;
    bubble.style.height = `${at.h}px`;
    bubble.style.transform = `translate(${at.x}px, ${at.y}px) scale(${sx}, ${sy})`;
    bubble.style.setProperty('--fast', Math.max(across, down).toFixed(3));
  };
  const land = () => {
    Object.assign(at, goal);
    speed.x = speed.y = 0;
  };
  const frame = (now: number) => {
    let left = Math.min((now - before) / 1000, 0.05);
    before = now;
    for (; left > 0; left -= 0.008) {
      const dt = Math.min(left, 0.008);
      for (const axis of ['x', 'y'] as const) {
        speed[axis] += ((goal[axis] - at[axis]) * PULL - speed[axis] * DRAG) * dt;
        at[axis] += speed[axis] * dt;
      }
      const follow = 1 - Math.exp(-18 * dt);
      at.w += (goal.w - at.w) * follow;
      at.h += (goal.h - at.h) * follow;
      swell += ((held ? 1 : 0) - swell) * (1 - Math.exp(-14 * dt));
    }
    const resting =
      Math.hypot(goal.x - at.x, goal.y - at.y) < 0.1 &&
      Math.hypot(speed.x, speed.y) < 1 &&
      Math.abs(goal.w - at.w) + Math.abs(goal.h - at.h) < 0.2 &&
      Math.abs((held ? 1 : 0) - swell) < 0.01;
    if (resting) {
      land();
      swell = held ? 1 : 0;
    }
    draw();
    request = resting ? 0 : requestAnimationFrame(frame);
  };
  const wake = () => {
    if (still.matches) {
      land();
      swell = 0;
      draw();
    } else if (!request) {
      before = performance.now();
      request = requestAnimationFrame(frame);
    }
  };

  return {
    to(next) {
      if (next === item) return;
      const hidden = !item;
      item = next;
      bubble.classList.toggle('is-shown', !!next);
      if (!next) return;
      measure();
      // Coming from nowhere, it is simply there
      if (hidden) land();
      wake();
    },
    hold(now) {
      if (now === held) return;
      held = now;
      wake();
    },
    settle() {
      if (!item) return;
      if (!group.contains(item)) {
        item = null;
        bubble.classList.remove('is-shown');
        return;
      }
      measure();
      land();
      draw();
    },
    dispose() {
      cancelAnimationFrame(request);
    },
  };
}
