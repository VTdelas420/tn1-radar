import { createGlassBend, type Box } from './glassBend';

/**
 * The bubble of a glass panel (GlassGroup): the clear glass of the dock, sliding with a spring to the item
 * that is pressed. It stretches the way it goes, swells a little while pressed, and bends what
 * it passes over (glassBend.ts). In the tiles of the team (TeamTools) and in what they open it does not slide:
 * it grows on the item, and its light and colours open with it.
 */
export interface GlassBubble {
  /** Go to an item of the group; with none, it fades where it is */
  to: (item: HTMLElement | null) => void;
  /** Under the finger it swells a little */
  hold: (held: boolean) => void;
  /** The item moves once to say that it is the one, and the glass on it goes along */
  hop: (item: HTMLElement) => void;
  /** The group changed size: stay on the same item */
  settle: () => void;
  dispose: () => void;
}

/** The same spring as the glass of the dock (dockLens.ts) */
const PULL = 260;
const DRAG = 23;
/** Items passed in a second at which it is stretched the most */
const FULL_SPEED = 9;

/** Up, down past its place, and still */
const HOP: Keyframe[] = [
  { transform: 'none', easing: 'cubic-bezier(0.23, 1, 0.32, 1)' },
  { transform: 'translateY(-9px) scale(1.05)', offset: 0.3, easing: 'cubic-bezier(0.45, 0, 0.55, 1)' },
  { transform: 'translateY(2px) scale(0.985)', offset: 0.62, easing: 'cubic-bezier(0.45, 0, 0.55, 1)' },
  { transform: 'translateY(-1.5px) scale(1.006)', offset: 0.82, easing: 'ease-in-out' },
  { transform: 'none' },
];
const HOP_MS = 520;
/** A row of a list only grows and comes back */
const POP: Keyframe[] = [
  { transform: 'none', easing: 'cubic-bezier(0.23, 1, 0.32, 1)' },
  { transform: 'scale(1.03)', offset: 0.35, easing: 'cubic-bezier(0.45, 0, 0.55, 1)' },
  { transform: 'scale(0.993)', offset: 0.7, easing: 'ease-in-out' },
  { transform: 'none' },
];
const POP_MS = 420;
/** The spring the glass grows with: it goes a little past its size */
const GROW_PULL = 300;
const GROW_DRAG = 17;
/** How much smaller it starts, in px */
const GROW_FROM = 22;
/** How much of its light and colours stays when it is still */
const GLOW = 0.3;

/** The items of this panel, and not the ones of a panel inside it */
export const itemsOf = (group: HTMLElement) =>
  [...group.querySelectorAll<HTMLElement>('[data-glass]')].filter((item) => item.closest('.glass-group') === group);

/** In the tiles of the team and in what they open, the bubble grows on the item instead of sliding to it */
export const growsIn = (group: HTMLElement) => !!group.closest('.glass-group--bare');

export function createGlassBubble(group: HTMLElement, bubble: HTMLElement): GlassBubble {
  const still = window.matchMedia('(prefers-reduced-motion: reduce)');
  /** The person asked the phone for less transparency: no light to bend */
  const opaque = window.matchMedia('(prefers-reduced-transparency: reduce)');
  const at = { x: 0, y: 0, w: 0, h: 0 };
  const goal = { ...at };
  const speed = { x: 0, y: 0 };
  let item: HTMLElement | null = null;
  /** In the tiles of the team and in what they open */
  const grows = growsIn(group);
  let size = 1;
  let growth = 0;
  let flash = 0;
  /** A photo bends only while the glass gets there: still, it is as sharp as it came */
  let hasPhoto = false;
  let swell = 0;
  let held = false;
  let request = 0;
  let before = 0;
  let radius = 0;
  let spots: { target: HTMLElement; box: Box }[] = [];
  const bend = createGlassBend();
  const hops = new WeakMap<HTMLElement, Animation>();
  const isHopping = () => !!item && hops.get(item)?.playState === 'running';

  const measure = () => {
    if (!item) return;
    // Where it is laid out, wherever a jump has it now
    const place = (el: HTMLElement): Box => {
      const box = { x: 0, y: 0, w: el.offsetWidth, h: el.offsetHeight };
      for (let at: HTMLElement | null = el; at && at !== group; at = at.offsetParent as HTMLElement | null) {
        box.x += at.offsetLeft;
        box.y += at.offsetTop;
      }
      return box;
    };
    Object.assign(goal, place(item));
    hasPhoto = !!item.querySelector('img');
    radius = Math.min(parseFloat(getComputedStyle(item).borderTopLeftRadius) || 0, goal.w / 2, goal.h / 2);
    bubble.style.borderRadius = `${radius}px`;
    // An item with a glass of its own says which part of it bends
    spots = (grows ? [item] : itemsOf(group)).map((el) => {
      const target = el.querySelector<HTMLElement>('[data-bend]') ?? el;
      return { target, box: place(target) };
    });
  };
  const draw = () => {
    const across = Math.min(1, Math.abs(speed.x) / (FULL_SPEED * (at.w || 1)));
    const down = Math.min(1, Math.abs(speed.y) / (FULL_SPEED * (at.h || 1)));
    // In px, so that a wide row does not grow more than a small button
    const grow = (size: number, px: number) => 1 + px / (size || 1);
    const jump = isHopping() ? new DOMMatrix(getComputedStyle(item!).transform) : null;
    const lift = jump?.f ?? 0;
    const less = GROW_FROM * (1 - size);
    const sx = grow(at.w, 14 * across - 12 * down + 5 * swell - less) * (jump?.a ?? 1);
    const sy = grow(at.h, 18 * down - 5 * across + 5 * swell - less) * (jump?.d ?? 1);
    bubble.style.width = `${at.w}px`;
    bubble.style.height = `${at.h}px`;
    bubble.style.transform = `translate(${at.x}px, ${at.y + lift}px) scale(${sx}, ${sy})`;
    const fast = grows ? GLOW + (1 - GLOW) * flash : Math.max(across, down);
    bubble.style.setProperty('--fast', fast.toFixed(3));
    if (!item || opaque.matches) return;
    const [w, h] = [at.w * sx, at.h * sy];
    bend.draw({ x: at.x - (w - at.w) / 2, y: at.y - (h - at.h) / 2, w, h }, goal, radius, fast, spots, hasPhoto ? (grows ? flash : fast) : 1);
  };
  const land = () => {
    Object.assign(at, goal);
    speed.x = speed.y = 0;
  };
  const frame = (now: number) => {
    let left = Math.min((now - before) / 1000, 0.3);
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
      if (grows) {
        growth += ((1 - size) * GROW_PULL - growth * GROW_DRAG) * dt;
        size += growth * dt;
        flash *= Math.exp(-5 * dt);
      }
      swell += ((held ? 1 : 0) - swell) * (1 - Math.exp(-14 * dt));
    }
    const resting =
      !isHopping() &&
      flash < 0.01 &&
      Math.abs(1 - size) < 0.005 &&
      Math.hypot(goal.x - at.x, goal.y - at.y) < 0.1 &&
      Math.hypot(speed.x, speed.y) < 1 &&
      Math.abs(goal.w - at.w) + Math.abs(goal.h - at.h) < 0.2 &&
      Math.abs((held ? 1 : 0) - swell) < 0.01;
    if (resting) {
      land();
      size = 1;
      growth = flash = 0;
      swell = held ? 1 : 0;
    }
    draw();
    request = resting ? 0 : requestAnimationFrame(frame);
  };
  const wake = () => {
    if (still.matches) {
      land();
      swell = flash = growth = 0;
      size = 1;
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
      // What is under the glass is lit (index.css)
      item?.removeAttribute('data-lit');
      next?.setAttribute('data-lit', '');
      item = next;
      bubble.classList.toggle('is-shown', !!next);
      if (!next) return bend.clear();
      measure();
      // Coming from nowhere, it is simply there
      if (hidden || grows) land();
      if (grows) {
        size = growth = 0;
        flash = 1;
      }
      wake();
    },
    hold(now) {
      if (now === held) return;
      held = now;
      wake();
    },
    hop(next) {
      // A row of a table would push what scrolls around it
      if (still.matches || !grows || next.tagName === 'TR') return;
      hops.get(next)?.cancel();
      const isTile = group.classList.contains('glass-group--bare');
      hops.set(next, isTile ? next.animate(HOP, HOP_MS) : next.animate(POP, POP_MS));
      wake();
    },
    settle() {
      if (!item) return;
      if (!group.contains(item)) {
        item.removeAttribute('data-lit');
        item = null;
        bend.clear();
        bubble.classList.remove('is-shown');
        return;
      }
      measure();
      land();
      draw();
    },
    dispose() {
      cancelAnimationFrame(request);
      bend.dispose();
    },
  };
}
