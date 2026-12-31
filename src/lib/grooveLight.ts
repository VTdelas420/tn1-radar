/**
 * Draws the grooves of light of RadioLine with the graphics chip, all at once: drawn one by one on a flat canvas
 * they took a third of the frames of a weak computer.
 */

/** The bar under them (VIEWS_SIZE in DiscCases), and the room the drawing takes around it, in px */
const BAR = 52;
const ROOM = 6;
const SKY = 24;
export const GROOVES = 7;
/**
 * The roof of the bar is the stage, and its light tells how far the song is. It is all lines, this many steps from the bar to its
 * end, like a cloth held by its edges, which never move: the sound pushes it up in the middle, and the lines around follow, less and
 * less, so it never opens. Each groove is a pair of lines, at the same distance from the middle one.
 */
const LINES = 2 * GROOVES;
/** Pieces of the roof, from the front to the back */
const STEPS = 4;
/** How high the waves go, and how far up the end of the roof lies, in px */
const HEIGHT = 50;
const DEPTH = 34;
/** Room at each side of the stage where the lines never rise, in px; how much the stage narrows towards its end, and how far it leans */
const WINGS = 58;
const NARROW = 0.14;
const LEAN = 42;
const ROUND = BAR / 2;
/** Mark the points of the roof, and those of the cloth that rises from it, which are not at any distance from a thread */
const ROOF = 99;
const VEIL = 50;
const SIZE = 5;
/** Strips to draw: the roof, its lines, and the cloth between them */
const PARTS = STEPS + 2 * LINES + 1;

const VERTEX = `
  attribute vec2 place;
  /** Distance from the middle of the thread, how far back its groove is, and where that groove lies at rest */
  attribute vec3 kind;
  uniform vec2 size;
  varying vec2 spot;
  varying vec3 what;
  void main() {
    spot = place;
    what = kind;
    gl_Position = vec4(place.x / size.x * 2.0 - 1.0, 1.0 - place.y / size.y * 2.0, 0.0, 1.0);
  }`;
/** The shader only takes a number written with its decimal point */
const real = (n: number) => n.toFixed(3);
const FRAGMENT = `
  precision highp float;
  uniform vec2 size;
  /** Top of the bar; where the song is, in px; how lit the waves are, and the stage; how far the stage leans at its end */
  uniform float ground, front, shine, lamp, slant;
  varying vec2 spot;
  varying vec3 what;
  /** --color-action, --color-athos-400 and --color-athos-100 */
  const vec3 DEEP = vec3(0.110, 0.110, 0.941);
  const vec3 MIDDLE = vec3(0.420, 0.553, 0.961);
  const vec3 LIGHT = vec3(0.863, 0.902, 1.0);
  float ramp(float a, float b, float t) { return clamp((t - a) / max(b - a, 0.001), 0.0, 1.0); }
  float soft(float t) { return t * t * (3.0 - 2.0 * t); }
  vec4 over(vec4 under, vec3 colour, float alpha) { return vec4(colour * alpha, alpha) + under * (1.0 - alpha); }
  void main() {
    float back = what.y;
    // The same place at the edge of the bar: the stage narrows and leans towards its end
    float x = (spot.x - back * (size.x * ${real(NARROW / 2)} - slant)) / (1.0 - ${real(NARROW)} * back);
    float ahead = soft(ramp(front - 16.0, front + 24.0, x));
    // A soft glow where the song is, with no edge: it opens towards the back
    float ray = (x - front) / mix(13.0, 20.0, back);
    float hot = exp(-ray * ray);
    vec3 glow = mix(vec3(0.53, 0.63, 1.0), vec3(0.88, 0.92, 1.0), hot);

    vec4 colour;
    if (what.x > ${real(VEIL - 1)}) {
      // The roof: dark by the bar, a band of light half way, gone into the black at the back
      vec3 band = vec3(0.149, 0.212, 0.486);
      vec3 far = vec3(0.020, 0.027, 0.063);
      vec3 roof = back < 0.5 ? mix(vec3(0.039, 0.055, 0.133), band, soft(back * 2.0)) : mix(band, far, soft(back * 2.0 - 1.0));
      // Lit up to where the song is, dark ahead
      vec3 lit = roof * 0.62 + mix(DEEP, MIDDLE, ramp(0.0, front, x)) * 0.10 * soft(1.0 - abs(back * 2.0 - 1.0));
      colour = vec4(mix(roof, mix(lit, roof * 0.30, ahead), lamp), 1.0);
      colour = over(colour, glow, hot * 0.13 * lamp * (1.0 - 0.6 * back));
      if (what.x < ${real(ROOF - 1)}) {
        // Where the cloth rises it catches some light, and the end of the stage is still seen through it
        float high = ramp(0.0, ${real(HEIGHT)}, what.z - spot.y);
        colour.rgb += vec3(0.10, 0.15, 0.42) * high;
        colour *= 0.62 * soft(min(1.0, high * 3.0));
      }
    } else if (back > 0.0 && back < 1.0) {
      // A line tells the song's place while it lies on the stage, and lights up as it rises
      float high = soft(ramp(0.0, ${real(HEIGHT * 0.6)}, what.z - spot.y));
      float half_ = 0.75 - 0.25 * back;
      vec3 still = mix(MIDDLE, mix(mix(DEEP, MIDDLE, ramp(0.0, front * 0.7, x)), MIDDLE, ahead) + 0.12, lamp);
      still = mix(still, glow, hot * 0.6 * lamp);
      colour = vec4(mix(still, LIGHT, high * shine), 1.0) * mix(mix(0.3, mix(0.85, 0.2, ahead), lamp) * (1.0 - 0.5 * back), 1.0 - 0.6 * back, high * shine);
      colour *= 1.0 - smoothstep(half_ - 0.4, half_ + 0.6, abs(what.x));
    } else {
      float half_ = (back == 1.0 ? 1.2 : 1.6) * 0.5;
      float thread = 1.0 - smoothstep(half_ - 0.4, half_ + 0.6, abs(what.x));
      // The rims of the roof catch some light even in silence
      colour = over(vec4(0.0), vec3(0.588, 0.686, 1.0), back == 0.0 ? 0.34 : 0.3 + 0.2 * lamp);
      // Deep blue where the song began, almost white where it is, faint ahead
      vec3 way = mix(mix(DEEP, MIDDLE, ramp(0.0, front * 0.6, x)), LIGHT, ramp(front * 0.6, front, x));
      colour = over(colour, way, (1.0 - ahead) * lamp * (1.0 - 0.55 * back));
      colour = over(colour, glow, hot * lamp * (0.7 - 0.35 * back));
      // The end of the stage fades at its corners
      if (back > 0.0) colour *= soft(ramp(0.02, 0.14, 0.5 - abs(spot.x / size.x - 0.5)));
      colour *= thread;
    }
    bool stage = what.x > ${real(ROOF - 1)} || back == 1.0;
    // The lines fade at the corners
    if (!stage && back > 0.0) colour *= soft(ramp(0.02, 0.14, 0.5 - abs(spot.x / size.x - 0.5)));
    if (stage || back > 0.0) {
      // Both sides fall into the shade, and the bar with its buttons stays clear
      float along = spot.x / size.x;
      float shade = along < 0.32 ? 0.5 * (1.0 - along / 0.32) : 0.5 * ramp(0.68, 1.0, along);
      if (stage) colour.rgb *= 1.0 - shade;
      vec2 middle = vec2(clamp(spot.x, ${real(ROOM + ROUND)}, size.x - ${real(ROOM + ROUND)}), ground + ${real(ROUND)});
      colour *= smoothstep(-0.5, 0.5, distance(spot, middle) - ${real(ROUND)});
    }
    // The hands of light die out under the bar
    gl_FragColor = colour * (1.0 - ramp(ground + ${real(ROUND * 0.6)}, ground + ${real(BAR)}, spot.y));
  }`;

export interface GrooveState {
  /** How high a groove rises at a place along the stage (0 to 1), from 0 to about 1 */
  rise: (groove: number, along: number) => number;
  /** How far the song is, 0 to 1 */
  played: number;
  /** How lit the waves are, and the stage, 0 to 1 */
  shine: number;
  lamp: number;
  lean: { x: number; y: number };
}

const soft = (t: number) => t * t * (3 - 2 * t);

function create() {
  const canvas = document.createElement('canvas');
  const gl = canvas.getContext('webgl', { antialias: true, premultipliedAlpha: true });
  if (!gl) throw new Error('no-webgl');
  Object.assign(canvas.style, { position: 'absolute', left: `${-ROOM}px`, top: `${-SKY}px`, pointerEvents: 'none' });
  const program = gl.createProgram()!;
  for (const [kind, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]] as const) {
    const shader = gl.createShader(kind)!;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error('no-program');
  gl.useProgram(program);
  const [size, ground, front, shining, lit, slant] = ['size', 'ground', 'front', 'shine', 'lamp', 'slant'].map((name) => gl.getUniformLocation(program, name));
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
  const [place, kind] = ['place', 'kind'].map((name) => gl.getAttribLocation(program, name));
  gl.enableVertexAttribArray(place);
  gl.enableVertexAttribArray(kind);
  gl.vertexAttribPointer(place, 2, gl.FLOAT, false, SIZE * 4, 0);
  gl.vertexAttribPointer(kind, 3, gl.FLOAT, false, SIZE * 4, 8);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

  let width = 0;
  let floor = 0;
  /** The edge of the bar, from under its left end, over the top, to under the right one; `free` is how much a groove may leave it */
  let edge: { x: number; y: number; free: number }[] = [];
  let points = new Float32Array();
  let faces = 0;
  let line = new Float32Array();
  /** Where each point of the line lies when it does not rise */
  let lying = new Float32Array();
  /** The same, for the line behind it */
  let farther = new Float32Array();
  let fartherLying = new Float32Array();

  return {
    canvas,
    size(inner: number, above: number) {
      width = inner + 2 * ROOM;
      floor = SKY + above;
      const height = floor + BAR + ROOM;
      const sharp = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = Math.round(width * sharp);
      canvas.height = Math.round(height * sharp);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform2f(size, width, height);
      gl.uniform1f(ground, floor);

      const turn = 24;
      const left = Array.from({ length: turn }, (_, i) => {
        const angle = Math.PI * (0.5 + i / turn);
        return { x: ROOM + ROUND + Math.cos(angle) * ROUND, y: floor + ROUND + Math.sin(angle) * ROUND };
      });
      const steps = Math.ceil((inner - BAR) / 5);
      const top = Array.from({ length: steps + 1 }, (_, i) => ({ x: ROOM + ROUND + ((inner - BAR) * i) / steps, y: floor }));
      // It lets go little by little, from the side of the bar to a little after the corner
      edge = [...left, ...top, ...left.map(({ x, y }) => ({ x: width - x, y })).reverse()].map(({ x, y }) => ({
        x,
        y,
        free: y < floor + ROUND ? soft(Math.min(1, (Math.min(x, width - x) - ROOM) / (ROUND * 1.8))) : 0,
      }));

      const n = edge.length;
      points = new Float32Array(PARTS * n * 2 * SIZE);
      line = new Float32Array(n * 2);
      lying = new Float32Array(n);
      farther = new Float32Array(n * 2);
      fartherLying = new Float32Array(n);
      const order: number[] = [];
      for (let part = 0; part < PARTS; part++)
        for (let i = 0; i < n - 1; i++) {
          const a = (part * n + i) * 2;
          order.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
        }
      faces = order.length;
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(order), gl.STATIC_DRAW);
    },
    draw({ rise, played, shine, lamp, lean }: GrooveState) {
      if (!width) return;
      const n = edge.length;
      const inner = width - 2 * ROOM;
      let at = 0;
      const put = (x: number, y: number, far: number, back: number, base: number) => {
        points[at++] = x;
        points[at++] = y;
        points[at++] = far;
        points[at++] = back;
        points[at++] = base;
      };
      const place = (x: number, back: number) => x + back * ((width / 2 - x) * NARROW - lean.x * LEAN);
      const trace = (back: number, g = 0, share = 0) => {
        const up = back * DEPTH * (1 + lean.y * 0.9);
        edge.forEach(({ x, y, free }, i) => {
          line[i * 2] = place(x, free * back);
          lying[i] = y - free * up;
          // It only rises between the wings of the stage
          const along = (x - ROOM - WINGS) / (inner - 2 * WINGS);
          line[i * 2 + 1] = lying[i] - (!share || along <= 0 || along >= 1 ? 0 : share * rise(g, along) * HEIGHT);
        });
      };
      /** The cloth between two lines, seen only where it rises */
      const cloth = (l: number) => {
        for (let i = 0; i < n; i++) {
          put(farther[i * 2], farther[i * 2 + 1], VEIL, (l + 1) / LINES, fartherLying[i]);
          put(line[i * 2], line[i * 2 + 1], VEIL, l / LINES, lying[i]);
        }
      };
      const thread = (back: number) => {
        for (let i = 0; i < n; i++) {
          const [a, b] = [Math.max(0, i - 1) * 2, Math.min(n - 1, i + 1) * 2];
          const [dx, dy] = [line[b] - line[a], line[b + 1] - line[a + 1]];
          const far = 2 / Math.max(0.001, Math.hypot(dx, dy));
          const [x, y] = [line[i * 2], line[i * 2 + 1]];
          put(x - dy * far, y + dx * far, 2, back, lying[i]);
          put(x + dy * far, y - dx * far, -2, back, lying[i]);
        }
      };
      // From the back to the front: the roof, then the cloth and its lines
      for (let step = STEPS; step > 0; step--) {
        trace((step - 1) / STEPS);
        const nearer = line.slice();
        trace(step / STEPS);
        for (let i = 0; i < n; i++) {
          put(line[i * 2], line[i * 2 + 1], ROOF, step / STEPS, 0);
          put(nearer[i * 2], nearer[i * 2 + 1], ROOF, (step - 1) / STEPS, 0);
        }
      }
      for (let l = LINES; l >= 0; l--) {
        const g = Math.abs(l - GROOVES);
        const near = 1 - g / GROOVES;
        trace(l / LINES, g, 0.5 * near + 0.5 * Math.sin((near * Math.PI) / 2));
        if (l < LINES) cloth(l);
        thread(l / LINES);
        farther.set(line);
        fartherLying.set(lying);
      }
      gl.uniform1f(front, ROOM + played * inner);
      gl.uniform1f(shining, shine);
      gl.uniform1f(lit, lamp);
      gl.uniform1f(slant, lean.x * LEAN);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.bufferData(gl.ARRAY_BUFFER, points, gl.DYNAMIC_DRAW);
      gl.drawElements(gl.TRIANGLES, faces, gl.UNSIGNED_SHORT, 0);
    },
    /** The phone took it away */
    gone: () => gl.isContextLost(),
    dispose: () => gl.getExtension('WEBGL_lose_context')?.loseContext(),
  };
}

export type GrooveLight = ReturnType<typeof create>;

/** Passing the discs closes one player and opens another: they share the same drawing, kept for a while after the last one */
let kept: GrooveLight | null = null;
let leaving = 0;

/**
 * Puts the grooves over this bar; `release` takes them away. Null when the device has no 3D.
 * The phone may take the drawing away while the app is asleep: `onLost` is the moment to ask for another.
 */
export function grooveLight(host: HTMLElement, onLost: () => void): { light: GrooveLight; release: () => void } | null {
  clearTimeout(leaving);
  if (kept?.gone()) kept = null;
  try {
    kept ??= create();
  } catch {
    return null;
  }
  const light = kept;
  host.prepend(light.canvas);
  const lost = () => {
    if (kept === light) kept = null;
    onLost();
  };
  light.canvas.addEventListener('webglcontextlost', lost, { once: true });
  return {
    light,
    release: () => {
      light.canvas.removeEventListener('webglcontextlost', lost);
      if (light.canvas.parentElement !== host) return;
      light.canvas.remove();
      if (kept !== light) return;
      leaving = window.setTimeout(() => {
        kept = null;
        light.dispose();
      }, 6000);
    },
  };
}
