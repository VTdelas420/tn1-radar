/**
 * The glass of the bars (GlassBar): a clear lens that bends the icons or words it passes over, pulled by a spring.
 * The lens shows its own copy of the icons through a displacement filter, and the real ones are
 * cut out under it: this way the light bends in every browser, iPhones included.
 */
export interface DockLens {
  /** Slide to a place, in areas: 0 is the first one. `arrived` runs once it is there, unless it is sent elsewhere */
  to: (position: number, arrived?: () => void) => void;
  /** Under the finger it swells a little */
  hold: (held: boolean) => void;
  show: (visible: boolean) => void;
  dispose: () => void;
}

interface DockLensParts {
  lens: HTMLElement;
  /** The layer the filter bends, and the copy of the icons in it */
  bend: HTMLElement;
  copy: HTMLElement;
  icons: HTMLElement;
}

/** In px: one item, how many there are, the space between them, the padding at the sides, the heights of the bar and of the lens */
export interface LensSize {
  area: number;
  count: number;
  gap: number;
  side: number;
  bar: number;
  lens: number;
  /** How much larger things look through it */
  magnify: number;
}
/** The stretch and the swell were tuned on an item this wide; wider ones grow by as many px, not more */
const TUNED = 64;
/** How far in from the edge the glass bends, and by how much at rest and at full speed */
const RIM = 15;
const BEND = { rest: 12, moving: 34 };
/** Red, green and blue part by this much of the bend */
const FRINGE = { rest: 0.02, moving: 0.08 };
const FULL_SPEED = 8;
/** What waits for the glass never waits longer than this */
const PATIENCE_MS = 400;
const SVG = 'http://www.w3.org/2000/svg';

/** Red shifts sideways and green up and down; grey leaves the picture where it is */
function bendMap({ area: AREA, lens: LENS_H }: LensSize) {
  const canvas = document.createElement('canvas');
  canvas.width = AREA;
  canvas.height = LENS_H;
  const pen = canvas.getContext('2d')!;
  const image = pen.createImageData(AREA, LENS_H);
  const r = LENS_H / 2;
  for (let y = 0; y < LENS_H; y++) {
    for (let x = 0; x < AREA; x++) {
      // A capsule: the way out from its spine, and the distance to the edge
      const dx = x + 0.5 - Math.min(AREA - r, Math.max(r, x + 0.5));
      const dy = y + 0.5 - r;
      const out = Math.hypot(dx, dy) || 1;
      const t = Math.min(1, Math.max(0, 1 - (r - out) / RIM));
      const pull = (t * t * (3 - 2 * t)) ** 1.4;
      image.data.set([128 - (dx / out) * pull * 127, 128 - (dy / out) * pull * 127, 128, 255], (y * AREA + x) * 4);
    }
  }
  pen.putImageData(image, 0, 0);
  return canvas.toDataURL();
}

function lensFilter(id: string, size: LensSize) {
  const svg = document.createElementNS(SVG, 'svg');
  svg.setAttribute('aria-hidden', 'true');
  svg.style.cssText = 'position:absolute;width:0;height:0;pointer-events:none';
  const add = (parent: Element, tag: string, set: Record<string, string | number>) => {
    const node = document.createElementNS(SVG, tag);
    for (const [name, value] of Object.entries(set)) node.setAttribute(name, String(value));
    parent.append(node);
    return node;
  };
  const box = { x: 0, y: 0, width: size.area, height: size.lens };
  const filter = add(svg, 'filter', { id, ...box, filterUnits: 'userSpaceOnUse', 'color-interpolation-filters': 'sRGB' });
  add(filter, 'feImage', { href: bendMap(size), ...box, preserveAspectRatio: 'none', result: 'map' });
  const bends = [0, 1, 2].map((channel) => {
    const bend = add(filter, 'feDisplacementMap', {
      in: 'SourceGraphic', in2: 'map', xChannelSelector: 'R', yChannelSelector: 'G', scale: BEND.rest, result: `bent${channel}`,
    });
    const keep = [0, 1, 2].map((row) => [0, 1, 2, 3, 4].map((col) => (row === channel && col === channel ? 1 : 0)).join(' '));
    // Each colour brings a third of the cover, so the three add up to the picture again
    add(filter, 'feColorMatrix', { in: `bent${channel}`, values: `${keep.join(' ')} 0 0 0 1 0`, result: `c${channel}` });
    return bend;
  });
  add(filter, 'feBlend', { in: 'c0', in2: 'c1', mode: 'screen', result: 'c01' });
  add(filter, 'feBlend', { in: 'c01', in2: 'c2', mode: 'screen', result: 'light' });
  add(filter, 'feGaussianBlur', { in: 'light', stdDeviation: 0.3 });
  document.body.append(svg);
  return { svg, bends };
}

export function createDockLens({ lens, bend, copy, icons }: DockLensParts, size: LensSize, start: number): DockLens {
  const { area: AREA, gap: GAP, side: SIDE, bar: DOCK_H, lens: LENS_H, magnify: MAGNIFY } = size;
  const wide = TUNED / AREA;
  const still = window.matchMedia('(prefers-reduced-motion: reduce)');
  const id = `dock-lens-${Math.random().toString(36).slice(2, 8)}`;
  const { svg, bends } = lensFilter(id, size);
  bend.style.filter = `url(#${id})`;
  let at = start;
  let goal = start;
  let speed = 0;
  let swell = 0;
  let held = false;
  let visible = true;
  let request = 0;
  let before = 0;
  let waiting: (() => void) | undefined;
  let patience = 0;
  const arrive = () => {
    if (!waiting) return;
    clearTimeout(patience);
    // After this frame is on the screen
    patience = window.setTimeout(waiting);
    waiting = undefined;
  };

  const draw = () => {
    const fast = Math.min(1, Math.abs(speed) / FULL_SPEED);
    const sx = 1 + (0.24 * fast + 0.1 * swell) * wide;
    const sy = 1 - 0.08 * fast + 0.16 * swell;
    const left = SIDE + at * (AREA + GAP);
    lens.style.transform = `translateX(${at * (AREA + GAP)}px) scale(${sx}, ${sy})`;
    lens.style.setProperty('--fast', fast.toFixed(3));
    // Its own copy of the icons stays put while the glass moves, a little larger
    copy.style.transform = `translate(${AREA / 2 - (left + AREA / 2) * MAGNIFY}px, ${LENS_H / 2 - (DOCK_H / 2) * MAGNIFY}px) scale(${MAGNIFY})`;
    const amount = BEND.rest + (BEND.moving - BEND.rest) * fast;
    const fringe = FRINGE.rest + (FRINGE.moving - FRINGE.rest) * fast;
    bends.forEach((node, i) => node.setAttribute('scale', (amount * (1 + (1 - i) * fringe)).toFixed(2)));
    if (!visible) {
      icons.style.clipPath = 'none';
      return;
    }
    const w = AREA * sx;
    const h = LENS_H * sy;
    const r = Math.min(w, h) / 2;
    const x = left + (AREA - w) / 2;
    const y = (DOCK_H - h) / 2;
    icons.style.clipPath =
      `path(evenodd, "M-40 -40H${size.count * (AREA + GAP) + 80}V120H-40Z M${x + r} ${y}H${x + w - r}A${r} ${r} 0 0 1 ${x + w - r} ${y + h}H${x + r}A${r} ${r} 0 0 1 ${x + r} ${y}Z")`;
  };

  const frame = (now: number) => {
    // After a hitch it is where it would have been, instead of going on in slow motion
    let left = Math.min((now - before) / 1000, 0.3);
    before = now;
    const [pull, drag] = held ? [900, 48] : [640, 45];
    for (; left > 0; left -= 0.008) {
      const dt = Math.min(left, 0.008);
      speed += ((goal - at) * pull - speed * drag) * dt;
      at += speed * dt;
      swell += ((held ? 1 : 0) - swell) * (1 - Math.exp(-14 * dt));
    }
    const resting = Math.abs(goal - at) < 0.001 && Math.abs(speed) < 0.01 && Math.abs((held ? 1 : 0) - swell) < 0.005;
    if (resting) {
      at = goal;
      speed = 0;
      swell = held ? 1 : 0;
    }
    draw();
    if (Math.abs(goal - at) < 0.015) arrive();
    request = resting ? 0 : requestAnimationFrame(frame);
  };
  const wake = () => {
    if (still.matches) {
      at = goal;
      speed = swell = 0;
      draw();
      arrive();
    } else if (!request) {
      before = performance.now();
      request = requestAnimationFrame(frame);
    }
  };
  draw();

  return {
    to(position, arrived) {
      goal = position;
      clearTimeout(patience);
      waiting = arrived;
      if (arrived) patience = window.setTimeout(arrive, PATIENCE_MS);
      // Coming back from outside the dock, it is simply there
      if (!visible) {
        at = position;
        speed = 0;
      }
      wake();
    },
    hold(now) {
      held = now;
      wake();
    },
    show(now) {
      visible = now;
      lens.style.opacity = now ? '1' : '0';
      draw();
    },
    dispose() {
      cancelAnimationFrame(request);
      clearTimeout(patience);
      svg.remove();
      icons.style.clipPath = '';
    },
  };
}
