import * as THREE from 'three';
import { smoothstep } from '../utils/caseRow';
import { COVER_LIGHTS } from '../utils/coverLight';

/**
 * The still black water the case in front stands over, as in the mirror pools of Brasília. It draws nothing new: it mirrors
 * what the scene has just drawn (two copies inside the graphics card and one plane), so it costs little.
 * Each case is mirrored from its own foot, wherever it is as it turns, so nothing cuts it: the water has no edge.
 * It goes on behind the cases too: through the clear side of the one in front, the case behind it is
 * mirrored from its own foot, and over that only the shine of the plastic.
 * The sound leaves the foot of the case in soft rings, the finger makes its own, and the mirror
 * lights up as far as the song has gone.
 */

/** Where a finger touched the water, in pixels of the screen, and when (performance.now) */
export interface Drop {
  x: number;
  y: number;
  at: number;
  force: number;
}

/** What the player tells the water, in every frame */
export interface WaterState {
  /** How strong the music's lows are now, 0 to 1, for the light behind the case */
  bass: number;
  /** The place on the page that takes the finger: the song goes from its left side to its right one */
  pad: HTMLElement | null;
  /** The sound that leaves the foot of the case now, 0 to 1 */
  level: number;
  /** How far the song is, 0 to 1 */
  played: number;
  /** How lit the mirror is: 1 while it plays, 0 at rest */
  lamp: number;
  /** The light at the song's place, which stays while it is paused */
  mark: number;
  /** The colours of the cover, from left to right (coverLight.ts) */
  cover: Float32Array | null;
  drops: Drop[];
}
export const stillWater = (): WaterState => ({ bass: 0, pad: null, level: 0, played: 0, lamp: 0, mark: 0, cover: null, drops: [] });

/** Seen from low the mirror is shorter than the case, so all of the cover fits in it */
const SHORT = 1.4;
/** The last pixels of the water are only seen while the disc is alone on the screen (useQuiet.ts); --water in index.css counts on them */
const HIDDEN = 94;
/** The cases beside the one in front are only a hint in the water */
const HINT = 0.38;
/** What a column of a case is made of */
const [PAPER, CLEAR, CLEAR_FRONT] = [0, 1, 2];
/** What the water takes of it: `taken`, in the shader */
const [ALL, ONLY_PLASTIC, NO_PLASTIC] = [0, 1, 2];
const DROPS = 6;
/** A ring of the finger is gone after this many seconds */
const DROP_LIFE = 2.6;
/** The rings of the sound: how far they go, in pixels, how fast, and in how many steps their way is kept */
const REACH = 420;
const SPEED = 105;
const STEPS = 64;

export const touchWater = (water: WaterState, x: number, y: number, force: number) => {
  water.drops = [...water.drops.slice(1 - DROPS), { x, y, at: performance.now(), force }];
};
export const isRippling = (water: WaterState, now: number) => water.lamp > 0.002 || water.drops.some((d) => now - d.at < DROP_LIFE * 1000);

const vertexShader = 'varying vec2 at;\nvoid main() { at = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
const fragmentShader = `
varying vec2 at;
uniform sampler2D seen;    // all that was drawn
uniform sampler2D bare;    // the same without the plastic of the case in front
// For each column, the case nearest to the eye and, in the second row, the one seen through it: how far from the top it touches
// the water, how tall it is, how much of its light the water gives back and what is mirrored of it (taken). Nothing, where there is none
uniform sampler2D feet;
uniform sampler2D sound;
uniform vec2 size;      // the whole drawing, in pixels of the page
uniform float top;      // where this plane begins
uniform float surface;  // where the case in front stands when it faces the person
uniform float floor_;   // how deep the mirror goes now
uniform float middle;   // the middle of the case in front
uniform float wide;     // and half its width
uniform vec2 column;    // where the song begins and ends
uniform float slip, clock, played, lamp, mark, level;
uniform vec3 cover[${COVER_LIGHTS}];
uniform vec4 drops[${DROPS}]; // x, how deep, age, force

// Not pow() nor smoothstep() with its ends turned over: some phones answer those with nothing, and the water goes black
float square(float v) { return v * v; }
float falling(float from, float to, float v) { return 1.0 - smoothstep(from, to, v); }
vec3 tone(float along) {
  float s = clamp(along, 0.0, 1.0) * ${(COVER_LIGHTS - 1).toFixed(1)};
  vec3 c = vec3(0.0);
  for (int i = 0; i < ${COVER_LIGHTS}; i++) c += cover[i] * max(0.0, 1.0 - abs(s - float(i)));
  return c;
}
// 0: all that was drawn; 1: only the plastic of the case in front; 2: all but that plastic
vec3 taken(vec2 p, float what) {
  if (what > 1.5) return texture2D(bare, p).rgb;
  vec3 all = texture2D(seen, p).rgb;
  return what > 0.5 ? max(all - texture2D(bare, p).rgb, 0.0) : all;
}
// What stands on a column, turned over around its foot
vec3 mirrored(vec4 stood, float under, float x, float lift, float blur, float grain) {
  // Where nothing stands there is nothing to mirror, not even the light in the air: it would draw a horizon
  if (stood.y <= 0.0 || under < 0.0) return vec3(0.0);
  vec3 mirror = vec3(0.0);
  float sum = 0.0;
  for (int k = -4; k <= 4; k++) {
    float step = float(k) + grain;
    float weight = exp(-step * step * 0.13);
    float up = abs(under * ${SHORT.toFixed(1)} + lift + step * blur * 0.75);
    mirror += weight * taken(vec2((x + step * blur * 0.16) / size.x, 1.0 - (stood.x - up) / size.y), stood.w);
    sum += weight;
  }
  mirror /= sum;
  // What is bright shines more in water than what is dark
  mirror += mirror * mirror * 0.3;
  // The far end of the mirror melts into the black: no border there either
  float end = 1.0 - smoothstep(0.35, 0.98, under * ${SHORT.toFixed(1)} / max(stood.y, 1.0));
  // Right under the case there is hardly any light
  return mirror * stood.z * end * mix(0.45, 1.0, smoothstep(0.0, 10.0, under));
}
void main() {
  float x = at.x * size.x;
  float y = top + (1.0 - at.y) * (size.y - top);
  vec2 here = texture2D(feet, vec2(at.x, 0.25)).rg;
  float under = y - (here.y > 0.0 ? here.x : surface);
  vec2 past = texture2D(feet, vec2(at.x, 0.75)).rg;
  if (under < 0.0 && (past.y <= 0.0 || y < past.x)) discard;
  float deep = max(0.0, y - surface);
  float t = min(1.0, deep / floor_);
  float off = x - middle;
  // Seen from low, the ripples are flatter and closer together the farther they are
  float z = 1.0 / (t + 0.3);
  float X = off * z * 0.02;

  // The water is never quite still
  float swell = 0.42 * sin(X * 1.1 + z * 5.1 + clock * 0.9) + 0.3 * sin(X * -2.3 + z * 7.3 + 2.0 - clock * 0.6) + 0.16 * sin(X * 4.1 + z * 10.0 + 4.0 + clock * 1.1);
  float lift = swell * (0.3 + 6.0 * t);
  float push = sin(X * 0.9 + z * 6.0 + 1.0 - clock * 0.7) * (0.15 + 2.4 * t);

  // The sound: each moment of it goes away from the foot of the case
  float far = length(vec2(off * 0.6, deep * 2.0));
  float heard = texture2D(sound, vec2((far / ${REACH.toFixed(1)}) - slip + ${(0.5 / STEPS).toFixed(5)}, 0.5)).r;
  float ring = sin(far * 0.1 - clock * ${(SPEED * 0.1).toFixed(2)}) * heard * exp(-far / 260.0) * smoothstep(0.0, 50.0, far);
  float shine = ring;
  lift += ring * 9.0;
  push += ring * 2.0;

  // The finger
  for (int i = 0; i < ${DROPS}; i++) {
    vec4 d = drops[i];
    if (d.w <= 0.0) continue;
    vec2 way = vec2(x - d.x, (deep - d.y) * 2.0);
    float r = length(way);
    float edge = (r - d.z * 120.0) / (16.0 + d.z * 16.0);
    float drop = cos(edge * 3.4) * exp(-edge * edge) * exp(-d.z * 1.5) * d.w * falling(${(DROP_LIFE * 0.6).toFixed(2)}, ${DROP_LIFE.toFixed(1)}, d.z);
    lift += drop * 10.0;
    push += drop * way.x / (r + 8.0) * 7.0;
    shine += drop * 0.9;
  }

  // The mirror, softer the deeper it is
  float blur = 0.35 + 6.5 * t;
  float grain = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) - 0.5;
  float to = x + push;
  vec4 behind = texture2D(feet, vec2(to / size.x, 0.75));
  vec3 mirror = mirrored(texture2D(feet, vec2(to / size.x, 0.25)), under, to, lift, blur, grain) + mirrored(behind, y - behind.x, to, lift, blur, grain);

  float along = (x - column.x) / (column.y - column.x);
  float place = column.x + played * (column.y - column.x);
  // Paused, what was already heard is still a little lighter
  float lit = falling(place - wide * 0.36, place + wide * 0.36, x) * max(lamp, mark * 0.22);
  // The light that travels with the song, and breathes with it
  float head = exp(-square((x - place) / (wide * 0.3))) * lamp * (0.16 + 0.3 * level);
  float light = 0.3 + 0.86 * lit + head;
  // The colours arrive with the music: what was not played yet is almost without them
  mirror = mix(vec3(dot(mirror, vec3(0.3, 0.55, 0.15))), mirror, 0.4 + 0.6 * min(1.0, lit + head));
  float fade = (1.0 - t) * (1.0 - 0.35 * t);
  vec3 colour = tone(along);
  vec3 water = mirror * light * fade;
  // The rings catch the colours of the cover
  water += colour * max(0.0, shine - 0.12) * 0.2 * (0.35 + 0.65 * lit) * fade * falling(40.0, size.x * 0.5, abs(off)) * smoothstep(0.0, 36.0, deep);

  // And a little of their light lies on the water in front of the case
  water += colour * lamp * (0.02 + 0.05 * level) * exp(-deep / 70.0 - square(off / wide) * 1.6) * smoothstep(0.0, 30.0, deep) * (1.0 - t);
  water = clamp(water + grain / 255.0, 0.0, 1.0);
  gl_FragColor = vec4(water, max(water.r, max(water.g, water.b)));
}`;

export interface Standing {
  /** The four corners a case stands on: x, y and the y of the corner over it, in turn */
  corners: number[];
  /** From where to where its paper hides what is behind; the rest of it is clear */
  paper: [from: number, to: number];
  /** The one in front, whose plastic is drawn apart */
  isFront: boolean;
}

export interface Water {
  /** In pixels of the page, from the top of the drawing: its size and where the case in front stands; and how sharp it is drawn */
  size: (width: number, height: number, surface: number, sharp: number) => void;
  /** Between the scene and the plastic of the case in front, which is drawn on top of it */
  before: () => void;
  /** After all of it, on the same drawing. `box` is where the drawing is on the screen, `spot` the case in front, in it; `cases` what stands on the water */
  draw: (now: number, dt: number, box: DOMRect, spot: { x: number; w: number }, cases: Standing[]) => void;
  dispose: () => void;
}

export function createWater(renderer: THREE.WebGLRenderer, state: () => WaterState, still: boolean): Water {
  const way = new Uint8Array(STEPS);
  const sound = new THREE.DataTexture(way, STEPS, 1, THREE.RedFormat);
  sound.minFilter = sound.magFilter = THREE.LinearFilter;
  let seen: THREE.FramebufferTexture | null = null;
  let bare: THREE.FramebufferTexture | null = null;
  const uniforms = {
    seen: { value: null as THREE.Texture | null },
    bare: { value: null as THREE.Texture | null },
    sound: { value: sound },
    feet: { value: null as THREE.Texture | null },
    size: { value: new THREE.Vector2(1, 1) },
    top: { value: 0 },
    surface: { value: 0 },
    floor_: { value: 1 },
    middle: { value: 0 },
    wide: { value: 1 },
    column: { value: new THREE.Vector2(0, 1) },
    slip: { value: 0 },
    clock: { value: 0 },
    played: { value: 0 },
    lamp: { value: 0 },
    mark: { value: 0 },
    level: { value: 0 },
    cover: { value: Array.from({ length: COVER_LIGHTS }, () => new THREE.Vector3(0.8, 0.8, 0.8)) },
    drops: { value: Array.from({ length: DROPS }, () => new THREE.Vector4()) },
  };
  const material = new THREE.ShaderMaterial({
    uniforms,
    vertexShader,
    fragmentShader,
    // Under what is already drawn: a case is never covered by the water
    blending: THREE.CustomBlending,
    blendSrc: THREE.OneMinusDstAlphaFactor,
    blendDst: THREE.OneFactor,
    depthTest: false,
    depthWrite: false,
  });
  const plane = new THREE.PlaneGeometry(2, 2);
  const mesh = new THREE.Mesh(plane, material);
  mesh.frustumCulled = false;
  const scene = new THREE.Scene();
  scene.add(mesh);
  const eye = new THREE.Camera();
  const old = new THREE.Vector4();
  let width = 1;
  let height = 1;
  let surface = 1;
  let feet: THREE.DataTexture | null = null;
  /** For each column, the case nearest to the eye and then, all over again, the one behind it: where it stands, how tall it is, its light, and what is mirrored of it */
  let foot = new Float32Array(8);
  let nearest = foot.subarray(0, 4);
  let behind = foot.subarray(4);
  /** The case being placed */
  let one = new Float32Array(2);
  /** 1 when the disc is alone on the screen and the water goes to its end */
  let open = 0;
  /** And how fast it is going there: it starts and ends slowly */
  let opening = 0;
  /** Steps of the sound not yet kept */
  let owed = 0;

  return {
    size: (w, h, stands, sharp) => {
      width = w;
      height = h;
      surface = stands;
      seen?.dispose();
      bare?.dispose();
      [seen, bare] = [0, 1].map(() => {
        const copy = new THREE.FramebufferTexture(Math.max(1, Math.floor(w * sharp)), Math.max(1, Math.floor(h * sharp)));
        copy.minFilter = copy.magFilter = THREE.LinearFilter;
        return copy;
      });
      uniforms.seen.value = seen;
      uniforms.bare.value = bare;
      feet?.dispose();
      const columns = Math.max(1, Math.round(w));
      foot = new Float32Array(8 * columns);
      nearest = foot.subarray(0, 4 * columns);
      behind = foot.subarray(4 * columns);
      one = new Float32Array(2 * columns);
      feet = new THREE.DataTexture(foot, columns, 2, THREE.RGBAFormat, THREE.FloatType);
      uniforms.feet.value = feet;
      uniforms.size.value.set(w, h);
      uniforms.surface.value = stands;
    },
    before: () => bare && renderer.copyFramebufferToTexture(bare),
    draw: (now, dt, box, spot, cases) => {
      if (!seen || !feet) return;
      // The water begins at the highest foot there is now: as the view leans, the cases behind go up and down
      const top = Math.max(0, Math.floor(cases.reduce((least, { corners: c }) => Math.min(least, c[1], c[4], c[7], c[10]), surface)) - 1);
      uniforms.top.value = top;
      const columns = foot.length / 8;
      foot.fill(0);
      for (const { corners: c, paper, isFront } of cases) {
        const least = Math.max(0, Math.floor(Math.min(c[0], c[3], c[6], c[9])));
        const most = Math.min(columns - 1, Math.ceil(Math.max(c[0], c[3], c[6], c[9])));
        if (least > most) continue;
        one.fill(0, 2 * least, 2 * most + 2);
        for (let i = 0; i < 12; i += 3) {
          const j = (i + 3) % 12;
          const ax = c[i];
          const ay = c[i + 1];
          const aTop = c[i + 2];
          const bx = c[j];
          const by = c[j + 1];
          const bTop = c[j + 2];
          const from = Math.max(0, Math.floor(Math.min(ax, bx)));
          const to = Math.min(columns - 1, Math.ceil(Math.max(ax, bx)));
          // The nearest side, which is the lowest one on the screen, is the one that is seen
          for (let x = from; x <= to; x++) {
            const part = bx === ax ? 0 : Math.min(1, Math.max(0, (x + 0.5 - ax) / (bx - ax)));
            const y = ay + (by - ay) * part;
            if (y <= one[2 * x]) continue;
            one[2 * x] = y;
            one[2 * x + 1] = y - (aTop + (bTop - aTop) * part);
          }
        }
        const beside = Math.abs((c[0] + c[3] + c[6] + c[9]) / 4 - spot.x) / spot.w;
        const light = 1 - (1 - HINT) * smoothstep(0.2, 0.7, beside);
        // And the same goes for the cases: the lowest one is the nearest
        for (let x = least; x <= most; x++) {
          const y = one[2 * x];
          const at = 4 * x;
          let to = behind;
          if (y > nearest[at]) {
            for (let k = 0; k < 4; k++) behind[at + k] = nearest[at + k];
            to = nearest;
          } else if (y <= behind[at]) continue;
          to[at] = y;
          to[at + 1] = one[2 * x + 1];
          to[at + 2] = light;
          to[at + 3] = x + 0.5 > paper[0] && x + 0.5 < paper[1] ? PAPER : isFront ? CLEAR_FRONT : CLEAR;
        }
      }
      // The water is drawn under what is already there, so it goes up to the foot of the case behind and the plastic stays over it
      for (let at = 0; at < nearest.length; at += 4) {
        const made = nearest[at + 3];
        nearest[at + 3] = made === CLEAR_FRONT ? ONLY_PLASTIC : ALL;
        behind[at + 3] = made === CLEAR_FRONT ? NO_PLASTIC : ALL;
        if (made === PAPER) behind[at + 1] = 0;
        // The plastic of the others was not drawn apart: it comes with what is behind it
        else if (made === CLEAR && behind[at + 1] > 0) nearest[at + 1] = 0;
      }
      feet.needsUpdate = true;
      const water = state();
      const grown = box.width / width || 1;
      const inX = (x: number) => (x - box.left) / grown;
      if (!still) uniforms.clock.value = (uniforms.clock.value + dt) % 3600;
      owed += (dt * SPEED * STEPS) / REACH;
      while (owed >= 1) {
        way.copyWithin(1, 0);
        owed--;
      }
      way[0] = still ? 0 : Math.round(water.level * 255);
      sound.needsUpdate = true;
      uniforms.slip.value = owed / STEPS;
      const alone = 'quiet' in document.documentElement.dataset;
      const strength = alone ? 2.1 : 12;
      const off = open - (alone ? 1 : 0);
      const pull = opening + strength * off;
      const left = Math.exp(-strength * dt);
      open += (off + pull * dt) * left - off;
      opening = (opening - strength * pull * dt) * left;
      uniforms.floor_.value = Math.max(1, height - surface - HIDDEN * (1 - open));
      const pad = water.pad?.getBoundingClientRect();
      if (pad?.width) uniforms.column.value.set(inX(pad.left), inX(pad.right));
      uniforms.middle.value = spot.x;
      uniforms.wide.value = spot.w / 2;
      uniforms.played.value = water.played;
      uniforms.lamp.value = water.lamp;
      uniforms.mark.value = water.mark;
      uniforms.level.value = water.level;
      const { cover } = water;
      if (cover) uniforms.cover.value.forEach((c, i) => c.fromArray(cover, i * 3));
      uniforms.drops.value.forEach((to, i) => {
        const drop = water.drops[i];
        const age = drop ? (now - drop.at) / 1000 : DROP_LIFE;
        to.set(drop ? inX(drop.x) : 0, drop ? (drop.y - box.top) / grown - surface : 0, Math.max(0, age), still || age >= DROP_LIFE ? 0 : drop.force);
      });

      renderer.copyFramebufferToTexture(seen);
      renderer.getViewport(old);
      renderer.setViewport(0, 0, width, height - top);
      renderer.autoClear = false;
      renderer.render(scene, eye);
      renderer.autoClear = true;
      renderer.setViewport(old);
    },
    dispose: () => {
      seen?.dispose();
      bare?.dispose();
      feet?.dispose();
      sound.dispose();
      plane.dispose();
      material.dispose();
    },
  };
}
