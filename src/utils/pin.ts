/**
 * TN1 Radar map pin: light rising from a point, drawn as a low-resolution
 * gradient so its edges show square pixel steps (as in the TN1 artwork), with a
 * thin outline inside it that the light passes through. Two shapes:
 *   - 'music' (releases): round light, circle outline
 *   - 'event' (events in the city): inverted-triangle light and outline
 * Every pin of a kind has the same size and motion (equal weight).
 * Selected: whiter light. Playing: same blue, bigger, with a strong pulse.
 * Motion lives in index.css (.tn1-pin).
 */

export type PinState = 'idle' | 'selected' | 'playing';
export type PinShape = 'music' | 'event';

const FLOAT_S = 3.4;
const WAVE_S = { idle: 2.8, selected: 1.8, playing: 1 } as const;

// [centre colour, body colour] of the light per state (RGB)
const LIGHT: Record<PinState, [number[], number[]]> = {
  idle: [[190, 208, 255], [52, 98, 228]],
  selected: [[255, 255, 255], [140, 170, 255]],
  // Playing keeps the same blue: it stands out by size and a stronger pulse
  playing: [[190, 208, 255], [52, 98, 228]],
};

// The light is this many times wider than the pin
export const LIGHT_SCALE = 2.2;
const GRID = 28; // pixels across the light texture (small steps still show at the edges)
const STEPS = 12; // brightness steps, so the falloff still bands slightly like the artwork

const textureCache = new Map<string, string>();

/**
 * How far a texture point is from the centre, 0 at the centre and 1 at the light's rim:
 * a circle for music, an inverted triangle (point down) for events.
 */
function reach(dx: number, dy: number, shape: PinShape) {
  if (shape === 'music') return Math.hypot(dx, dy) * 2;
  // Distance to the farthest edge of an inverted equilateral triangle (top edge flat).
  // Its corners touch the texture's border at reach 1.
  const d = Math.max(-dy, 0.866 * dx + 0.5 * dy, -0.866 * dx + 0.5 * dy);
  return d * 4;
}

/** Pixel-stepped light as a tiny PNG (cached per shape and state). */
function lightTexture(state: PinState, shape: PinShape = 'music'): string {
  const key = `${shape}:${state}`;
  const cached = textureCache.get(key);
  if (cached) return cached;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = GRID;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';
  const img = ctx.createImageData(GRID, GRID);
  const [hi, body] = LIGHT[state];
  const pinEdge = 1 / LIGHT_SCALE; // radius where the pin itself ends (0..1)
  for (let y = 0; y < GRID; y++) {
    for (let x = 0; x < GRID; x++) {
      const dx = (x + 0.5) / GRID - 0.5;
      const dy = (y + 0.5) / GRID - 0.5;
      const r = Math.min(1, reach(dx, dy, shape));
      // Colour: centre tone fading to the body tone across the pin
      const t = Math.min(1, r / pinEdge);
      // Soft inside the pin (the round glint and ring carry the centre), strongest at the pin edge, then falling off
      let a = r <= pinEdge ? 0.35 + 0.35 * t : 0.7 * Math.pow(1 - (r - pinEdge) / (1 - pinEdge), 1.6);
      a = Math.round(a * STEPS) / STEPS;
      const i = (y * GRID + x) * 4;
      img.data[i] = Math.round(hi[0] + (body[0] - hi[0]) * t);
      img.data[i + 1] = Math.round(hi[1] + (body[1] - hi[1]) * t);
      img.data[i + 2] = Math.round(hi[2] + (body[2] - hi[2]) * t);
      img.data[i + 3] = Math.round(a * 255);
    }
  }
  ctx.putImageData(img, 0, 0);
  const url = canvas.toDataURL('image/png');
  textureCache.set(key, url);
  return url;
}

function hash(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/**
 * Negative animation delay that keeps a pin's motion continuous: markers are
 * redrawn on every zoom, so the phase comes from the clock, not from when the
 * element was created. Each pin is offset by its id so they don't move in sync.
 */
function phase(seed: string, period: number): string {
  const offset = (hash(seed) % 1000) / 1000;
  const t = performance.now() / 1000 / period + offset;
  return `-${((t % 1) * period).toFixed(2)}s`;
}

// Event outline: inverted triangle (top edge flat), corners on a circle of radius 46
const TRIANGLE = '<svg class="tn1-pin__tri" viewBox="0 0 100 100" aria-hidden="true"><path d="M10.16 27H89.84L50 96Z"/></svg>';

/**
 * Two pin styles, to compare on the map:
 *   - 'luz': the TN1 light (round light for music, inverted triangle for events)
 *   - 'ponto': inspired by DF no Ponto and the Brasília metro map, in TN1 colours.
 *     Music is a bus stop (rounded square with a disc inside); an event is a
 *     metro station (round, with a thick ipê ring).
 * The choice is kept in this browser.
 */
export type PinStyle = 'luz' | 'ponto';
const STYLE_KEY = 'tn1.pinStyle';
let pinStyle: PinStyle = (() => {
  try {
    return localStorage.getItem(STYLE_KEY) === 'luz' ? 'luz' : 'ponto';
  } catch {
    return 'ponto';
  }
})();

export function getPinStyle(): PinStyle {
  return pinStyle;
}

export function setPinStyle(style: PinStyle) {
  pinStyle = style;
  try {
    localStorage.setItem(STYLE_KEY, style);
  } catch {
    /* storage unavailable: the choice lasts until the page closes */
  }
}

// A CD seen from above, white on the stop's blue
const DISC = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8.5" fill="none" stroke="#f2f5fa" stroke-width="2.2"/><circle cx="12" cy="12" r="2.4" fill="#f2f5fa"/></svg>';

/** 'ponto' style: bus stop (music) or metro station (event). */
function pontoMarkup(state: PinState, size: number, box: number, shape: PinShape): string {
  const stateClass = (state === 'idle' ? '' : ` is-${state}`) + (shape === 'event' ? ' tn1-ponto--event' : '');
  const body =
    shape === 'event'
      ? '<div class="tn1-ponto__station"></div>'
      : `<div class="tn1-ponto__tip"></div><div class="tn1-ponto__stop">${DISC}</div>`;
  return `<div class="tn1-ponto${stateClass}" style="width:${box}px;height:${box}px;--pin:${size}px">
    <div class="tn1-ponto__wave"></div>
    <div class="tn1-ponto__lift">${body}</div>
  </div>`;
}

/** Animated pin, `size` px across, centred in a `box` px square (the tap area). */
export function pinMarkup(seed: string, state: PinState = 'idle', size = 30, box = 44, shape: PinShape = 'music'): string {
  if (pinStyle === 'ponto') return pontoMarkup(state, size, box, shape);
  const stateClass = (state === 'idle' ? '' : ` is-${state}`) + (shape === 'event' ? ' tn1-pin--event' : '');
  const floatDelay = phase(seed, FLOAT_S);
  const waveDelay = phase(`${seed}~wave`, WAVE_S[state]);
  return `<div class="tn1-pin${stateClass}" style="width:${box}px;height:${box}px;--pin:${size}px;--light:url(${lightTexture(state, shape)})">
    <div class="tn1-pin__wave" style="animation-delay:${waveDelay}"></div>
    <div class="tn1-pin__float" style="animation-delay:${floatDelay}">
      <div class="tn1-pin__lift">
        <div class="tn1-pin__light" style="animation-delay:${floatDelay}"></div>
        ${shape === 'event' ? TRIANGLE : '<div class="tn1-pin__ring"></div>'}
        <div class="tn1-pin__glint"></div>
      </div>
    </div>
  </div>`;
}

/** Leaflet pane for what pins cast on the map: below every pin, so no glow covers another pin. */
export const GROUND_PANE = 'tn1Ground';
export const GROUND_BOX = 120;

/**
 * What a pin casts on the map: a soft darkening around it (so the light stands
 * out from the streets) and a flattened, pixel-stepped pool of its light on the
 * ground, which shrinks while the pin floats up.
 */
export function pinGroundMarkup(seed: string, state: PinState = 'idle', size = 30, shape: PinShape = 'music'): string {
  // 'ponto' pins only cast a small shadow
  if (pinStyle === 'ponto') return `<div class="tn1-ponto-ground" style="width:${GROUND_BOX}px;height:${GROUND_BOX}px;--pin:${size}px"></div>`;
  const stateClass = state === 'idle' ? '' : ` is-${state}`;
  const floatDelay = phase(seed, FLOAT_S);
  return `<div class="tn1-ground${stateClass}" style="width:${GROUND_BOX}px;height:${GROUND_BOX}px;--pin:${size}px;--light:url(${lightTexture(state, shape)})">
    <div class="tn1-ground__dim"></div>
    <div class="tn1-ground__pool" style="animation-delay:${floatDelay}"></div>
  </div>`;
}
