/**
 * What the bubble of a glass panel (glassBubble.ts) does to the light, as the lens of the dock does (dockLens.ts):
 * near its edge what is under it bends, and red, green and blue part, more so while it moves. The filter goes on
 * the things themselves, not on what is behind the glass, so it works in every browser, iPhones included.
 */
export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}
export interface GlassBend {
  /** `rest`: the bubble when it is still; its picture of the glass stretches along with it. `spots`: where each thing the bubble may pass over is, in the same measure as the bubble. `strength`: 0 leaves everything as it is */
  draw: (bubble: Box, rest: { w: number; h: number }, radius: number, fast: number, spots: { target: HTMLElement; box: Box }[], strength?: number) => void;
  clear: () => void;
  dispose: () => void;
}

const RIM = 17;
const BEND = { rest: 11, moving: 24 };
const FRINGE = { rest: 0.03, moving: 0.1 };
/** Room around each thing for what the glass pushes out of it */
const MARGIN = 20;
/** The picture of the glass is this many times smaller than it: soft as it is, nobody sees it, and a phone makes it in no time */
const SMALL = 3;
const SVG = 'http://www.w3.org/2000/svg';

const maps = new Map<string, string>();
/** Red shifts sideways and green up and down; grey leaves the picture where it is */
function bendMap(w: number, h: number, r: number): string {
  const key = `${w}|${h}|${r}`;
  const known = maps.get(key);
  if (known) return known;
  const canvas = document.createElement('canvas');
  const [cols, rows] = [Math.ceil(w / SMALL), Math.ceil(h / SMALL)];
  canvas.width = cols;
  canvas.height = rows;
  const pen = canvas.getContext('2d')!;
  const image = pen.createImageData(cols, rows);
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      // A rounded rectangle: how far in from its edge, and the way out
      const cx = ((x + 0.5) / cols - 0.5) * w;
      const cy = ((y + 0.5) / rows - 0.5) * h;
      const qx = Math.abs(cx) - (w / 2 - r);
      const qy = Math.abs(cy) - (h / 2 - r);
      const corner = qx > 0 && qy > 0;
      const out = corner ? Math.hypot(qx, qy) : Math.max(qx, qy);
      const t = Math.min(1, Math.max(0, 1 - (r - out) / RIM));
      // Past the round corners it is not glass any more
      const pull = out > r ? 0 : (t * t * (3 - 2 * t)) ** 1.4 * 127;
      const dx = corner ? qx / out : qx > qy ? 1 : 0;
      const dy = corner ? qy / out : qx > qy ? 0 : 1;
      image.data.set([128 - Math.sign(cx) * dx * pull, 128 - Math.sign(cy) * dy * pull, 128, 255], (y * cols + x) * 4);
    }
  }
  pen.putImageData(image, 0, 0);
  const url = canvas.toDataURL();
  if (maps.size > 40) maps.clear();
  maps.set(key, url);
  return url;
}

function makeFilter(svg: SVGElement) {
  const id = `glass-${Math.random().toString(36).slice(2, 9)}`;
  const add = (parent: Element, tag: string, set: Record<string, string | number>) => {
    const node = document.createElementNS(SVG, tag);
    for (const [name, value] of Object.entries(set)) node.setAttribute(name, String(value));
    parent.append(node);
    return node;
  };
  const filter = add(svg, 'filter', { id, filterUnits: 'userSpaceOnUse', 'color-interpolation-filters': 'sRGB' });
  // Away from the bubble nothing moves
  add(filter, 'feFlood', { 'flood-color': 'rgb(128,128,128)', result: 'flat' });
  const lens = add(filter, 'feImage', { preserveAspectRatio: 'none', result: 'lens' });
  const merge = add(filter, 'feMerge', { result: 'map' });
  add(merge, 'feMergeNode', { in: 'flat' });
  add(merge, 'feMergeNode', { in: 'lens' });
  const bends = [0, 1, 2].map((channel) => {
    const bend = add(filter, 'feDisplacementMap', { in: 'SourceGraphic', in2: 'map', xChannelSelector: 'R', yChannelSelector: 'G', scale: 0, result: `bent${channel}` });
    const keep = [0, 1, 2].map((row) => [0, 1, 2, 3, 4].map((col) => (row === channel && col === channel ? 1 : 0)).join(' '));
    add(filter, 'feColorMatrix', { in: `bent${channel}`, values: `${keep.join(' ')} 0 0 0 1 0`, result: `c${channel}` });
    return bend;
  });
  add(filter, 'feBlend', { in: 'c0', in2: 'c1', mode: 'screen', result: 'c01' });
  add(filter, 'feBlend', { in: 'c01', in2: 'c2', mode: 'screen' });
  return { id, filter, lens, bends };
}

export function createGlassBend(): GlassBend {
  const svg = document.createElementNS(SVG, 'svg');
  svg.setAttribute('aria-hidden', 'true');
  svg.style.cssText = 'position:absolute;width:0;height:0;pointer-events:none';
  document.body.append(svg);
  const used = new Map<HTMLElement, ReturnType<typeof makeFilter>>();
  const free: ReturnType<typeof makeFilter>[] = [];
  const release = (target: HTMLElement) => {
    target.style.filter = '';
    free.push(used.get(target)!);
    used.delete(target);
  };
  const clear = () => [...used.keys()].forEach(release);

  return {
    draw(bubble, rest, radius, fast, spots, strength = 1) {
      if (strength < 0.02) return clear();
      const under = spots.filter(
        ({ box }) => bubble.x < box.x + box.w && bubble.x + bubble.w > box.x && bubble.y < box.y + box.h && bubble.y + bubble.h > box.y
      );
      for (const target of [...used.keys()]) if (!under.some((s) => s.target === target)) release(target);
      if (bubble.w < 2 || bubble.h < 2) return;
      const map = bendMap(Math.round(rest.w), Math.round(rest.h), radius);
      const amount = (BEND.rest + (BEND.moving - BEND.rest) * fast) * strength;
      const fringe = FRINGE.rest + (FRINGE.moving - FRINGE.rest) * fast;
      for (const { target, box } of under) {
        let made = used.get(target);
        if (!made) {
          made = free.pop() ?? makeFilter(svg);
          used.set(target, made);
          target.style.filter = `url(#${made.id})`;
        }
        const set = (node: Element, x: number, y: number, w: number, h: number) =>
          Object.entries({ x, y, width: w, height: h }).forEach(([name, value]) => node.setAttribute(name, value.toFixed(1)));
        set(made.filter, -MARGIN, -MARGIN, box.w + 2 * MARGIN, box.h + 2 * MARGIN);
        set(made.lens, bubble.x - box.x, bubble.y - box.y, bubble.w, bubble.h);
        if (made.lens.getAttribute('href') !== map) made.lens.setAttribute('href', map);
        made.bends.forEach((node, i) => node.setAttribute('scale', (amount * (1 + (1 - i) * fringe)).toFixed(2)));
      }
    },
    clear,
    dispose() {
      clear();
      svg.remove();
    },
  };
}
