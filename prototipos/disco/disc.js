/** The disc lying in front of its case, drawn as one surface: the sound lifts it, and its groove is the whole album. */
export const SPIN = 16; // turns of the groove, from the first second of the disc to the last
export const INNER = 0.37;
export const OUTER = 0.955;
const RISE = Math.sin(0.76);
const FLAT = Math.cos(0.76);
const DEEP = 0.17; // how much what is far shrinks
const COLS = 64;
const ROWS = 48;

const VERTEX = `#version 300 es
precision highp float;
in vec2 at; // angle 0..1, radius
uniform vec2 size, middle;
uniform float radius, high, tide;
uniform vec4 finger; // place on the disc, how pressed, how long ago it rippled
uniform sampler2D sound;
uniform vec3 tones[5];
out vec2 flatAt;
out float lift, slope, lean;
out vec3 tone;
const float TAU = 6.2831853;
float height(float a, float r) {
  float side = 0.5 - 0.5 * sin(a * TAU); // 0 in front, 1 at the back, round at both
  float hold = smoothstep(${INNER - 0.12}, 0.5, r) * (1.0 - smoothstep(0.76, 0.965, r));
  float level = texture(sound, vec2(0.02 + side * 0.96, clamp((r - 0.3) / 0.7, 0.0, 1.0))).r;
  float swell = 1.0 + 0.16 * sin(a * TAU * 2.0 - tide + r * 6.0);
  vec2 p = vec2(cos(a * TAU), sin(a * TAU)) * r;
  float d = distance(p, finger.xy);
  float press = -0.13 * finger.z * exp(-d * d * 26.0) + 0.05 * finger.w * sin(d * 24.0 - finger.w * 9.0) * exp(-d * 3.0);
  return hold * (level * swell * high + press);
}
void main() {
  float a = at.x, r = at.y;
  float h = height(a, r);
  slope = (height(a, r + 0.02) - h) / 0.02;
  lean = (height(a + 0.006, r) - h) / (0.006 * TAU * r);
  lift = h;
  flatAt = vec2(cos(a * TAU), sin(a * TAU)) * r;
  float near = 1.0 / (1.0 - flatAt.y * ${DEEP});
  vec2 px = middle + radius * near * vec2(flatAt.x, flatAt.y * ${RISE.toFixed(4)} - h * ${FLAT.toFixed(4)});
  float strip = clamp(flatAt.x * 0.5 + 0.5, 0.0, 1.0) * 4.0;
  int i = int(min(3.0, floor(strip)));
  tone = mix(tones[i], tones[i + 1], smoothstep(0.0, 1.0, strip - float(i)));
  gl_Position = vec4(px.x / size.x * 2.0 - 1.0, 1.0 - px.y / size.y * 2.0, -(flatAt.y * 0.4 + h * 0.35), 1.0);
}`;

const FRAGMENT = `#version 300 es
precision highp float;
in vec2 flatAt;
in float lift, slope, lean;
in vec3 tone;
uniform vec2 size;
uniform float sharp, lit, born, sheen, beat, total, head;
uniform vec4 box; // the case above: left, bottom, width, height
uniform float cuts[16];
uniform sampler2D loud, cover;
out vec4 colour;
const float TAU = 6.2831853;
const vec3 REST = vec3(0.36, 0.42, 0.62);
vec4 over(vec4 under, vec3 c, float a) { return vec4(c * a, a) + under * (1.0 - a); }
void main() {
  float r = length(flatAt);
  float turn = fract(atan(flatAt.y, flatAt.x) / TAU);
  float px = max(fwidth(r), 0.0001);
  float body = smoothstep(${INNER - 0.045}, ${INNER - 0.045} + px, r) * (1.0 - smoothstep(0.985 - px, 0.985, r));
  float plastic = smoothstep(0.125, 0.125 + px, r) * (1.0 - body) * step(r, 0.9);

  // Black glass, clear around the hole
  colour = vec4(vec3(0.012, 0.016, 0.034), 1.0) * body * 0.94;
  colour = over(colour, vec3(0.20, 0.25, 0.42), plastic * 0.16);

  // The case is mirrored on it, and the waves bend the picture
  vec2 at = vec2(gl_FragCoord.x, size.y * sharp - gl_FragCoord.y) / sharp;
  vec2 seen = vec2((at.x - box.x) / box.z + slope * 0.05, (at.y - box.y) / (box.w * 0.62) - slope * 0.06 + 0.04);
  float inside = smoothstep(0.0, 0.06, seen.x) * smoothstep(1.0, 0.94, seen.x) * smoothstep(-0.05, 0.03, seen.y) * smoothstep(0.95, 0.0, seen.y);
  vec3 mirror = textureLod(cover, vec2(seen.x, 1.0 - seen.y), 1.0 + 3.0 * clamp(seen.y, 0.0, 1.0)).rgb;
  colour.rgb += mirror * inside * body * (0.42 + 0.14 * lit);

  // The raised surface is silk: the light lies on the side that faces it
  vec3 up = normalize(vec3(-(flatAt / max(r, 0.01)) * slope - vec2(-flatAt.y, flatAt.x) / max(r, 0.01) * lean, 1.0));
  float silk = max(0.0, dot(up, normalize(vec3(-0.55, -0.75, 0.35))) - 0.33);
  colour.rgb += tone * body * lit * (silk * 0.42 + clamp(lift, 0.0, 0.3) * 0.35);

  // Light opened by the grooves in two fans, as on a real disc: each colour a little to the side of the other
  vec3 fan = vec3(0.0);
  for (int c = 0; c < 3; c++) {
    float open = (float(c) - 1.0) * (0.05 + 0.13 * r);
    float s = sin(turn * TAU - sheen - open + slope * 0.35);
    fan[c] = exp(-s * s * 26.0) + 0.30 * exp(-s * s * 5.0);
  }
  fan = mix(vec3(dot(fan, vec3(0.333))), fan, 0.62);
  float grain = 0.86 + 0.14 * sin(r * 520.0);
  colour.rgb += fan * mix(vec3(0.62, 0.70, 1.0), tone, 0.35 + 0.4 * lit) * body * grain * (0.09 + 0.10 * lit + 0.10 * beat) * smoothstep(0.30, 0.42, r);

  // The groove: one spiral, from the first second of the disc, near the middle, to the last, at the edge
  float way = (r - ${INNER}) / ${(OUTER - INNER).toFixed(4)} * ${SPIN.toFixed(1)};
  float lap = floor(way - turn + 0.5);
  float off = abs(way - turn - lap);
  float wide = max(px / ${(OUTER - INNER).toFixed(4)} * ${SPIN.toFixed(1)}, 0.0001);
  float when = (lap + turn) / ${SPIN.toFixed(1)}; // 0..1 of the album
  float there = step(0.0, when) * step(when, 1.0) * step(when, born * 1.02);
  float strong = texture(loud, vec2(when, 0.5)).r;
  float half_ = 0.38 + 0.62 * strong;
  float line = (1.0 - smoothstep(half_ - 0.35, half_ + 0.65, off / wide)) * there * smoothstep(1.3, 0.5, wide);
  float cut = 1.0;
  float current = 0.0;
  for (int i = 0; i < 15; i++) {
    if (cuts[i + 1] <= 0.0) break;
    if (i > 0) cut *= smoothstep(0.0, 1.6, abs(when - cuts[i]) * total);
    if (head >= cuts[i] && head < cuts[i + 1] && when >= cuts[i] && when < cuts[i + 1]) current = 1.0;
  }
  line *= mix(0.12, 1.0, cut);
  float gone = 1.0 - smoothstep(-0.0008, 0.0008, when - head);
  vec3 ink = mix(REST, tone, gone * lit);
  float power = mix(0.10 + 0.20 * strong, mix(0.42, 0.95, current) * (0.55 + 0.45 * strong), gone * lit);
  power += clamp(lift * 2.4, 0.0, 0.5) * lit;
  // The light that reads it leaves a tail behind
  float tail = (head - when) * ${SPIN.toFixed(1)};
  float comet = tail > 0.0 && tail < 0.5 ? pow(1.0 - tail / 0.5, 2.0) * lit : 0.0;
  ink = mix(ink, vec3(1.0), comet * 0.75);
  colour = over(colour, ink, clamp(line * (power + comet), 0.0, 1.0));

  float hr = ${INNER} + head * ${(OUTER - INNER).toFixed(4)};
  float ha = fract(head * ${SPIN.toFixed(1)}) * TAU;
  float far = distance(flatAt, vec2(cos(ha), sin(ha)) * hr);
  vec3 glow = mix(tone, vec3(1.0), exp(-far * far * 5000.0));
  colour.rgb += glow * (exp(-far * far * 4200.0) * 1.1 + exp(-far * far * 130.0) * 0.30) * lit * body;

  // Rims
  float rim = 1.0 - smoothstep(0.4, 1.5, abs(r - 0.98) / px);
  float eye = (1.0 - smoothstep(0.4, 1.4, abs(r - ${INNER - 0.045}) / px)) * 0.4 + (1.0 - smoothstep(0.4, 1.4, abs(r - 0.13) / px)) * 0.55;
  float side = 0.35 + 0.65 * pow(abs(cos(turn * TAU - sheen)), 6.0);
  colour = over(colour, mix(vec3(0.60, 0.70, 1.0), tone, 0.6 * lit), (rim * 0.85 + eye) * side);
}`;

const GLOW = `#version 300 es
precision highp float;
uniform vec2 size, middle;
uniform float radius, sharp, lit, beat;
uniform vec3 tones[5];
out vec4 colour;
void main() {
  vec2 at = vec2(gl_FragCoord.x, size.y * sharp - gl_FragCoord.y) / sharp;
  float q = (at.y - middle.y) / (radius * ${RISE.toFixed(4)});
  float z = q / (1.0 + ${DEEP} * q);
  vec2 p = vec2((at.x - middle.x) / radius * (1.0 - ${DEEP} * z), z);
  float r = length(p);
  vec3 tone = mix(mix(tones[0], tones[2], smoothstep(-1.0, 0.0, p.x)), tones[4], smoothstep(0.0, 1.0, p.x));
  float a = exp(-max(0.0, r - 0.95) * 3.6) * (0.012 + lit * (0.075 + 0.16 * beat)) * smoothstep(2.4, 1.4, r) * mix(0.25, 1.0, smoothstep(0.9, 1.0, r));
  float dither = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) / 255.0;
  colour = vec4(tone * a + dither * step(0.002, a), 0.0);
}`;

export function createDisc(canvas) {
  const gl = canvas.getContext('webgl2', { antialias: true, premultipliedAlpha: true, alpha: true });
  const link = (vertex, fragment) => {
    const p = gl.createProgram();
    for (const [kind, src] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]]) {
      const s = gl.createShader(kind);
      gl.shaderSource(s, src);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
      gl.attachShader(p, s);
    }
    gl.bindAttribLocation(p, 0, 'at');
    gl.linkProgram(p);
    const names = {};
    for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) {
      const { name } = gl.getActiveUniform(p, i);
      names[name.replace('[0]', '')] = gl.getUniformLocation(p, name);
    }
    return { p, u: names };
  };
  const disc = link(VERTEX, FRAGMENT);
  const glow = link('#version 300 es\nin vec2 at; void main() { gl_Position = vec4(at * 2.0 - 1.0, 0.9, 1.0); }', GLOW);

  const around = 200;
  const across = 64;
  const points = [];
  for (let j = 0; j <= across; j++) for (let i = 0; i <= around; i++) points.push(i / around, 0.12 + (0.87 * j) / across);
  const order = [];
  for (let j = 0; j < across; j++)
    for (let i = 0; i < around; i++) {
      const a = j * (around + 1) + i;
      order.push(a, a + 1, a + around + 1, a + 1, a + around + 2, a + around + 1);
    }
  const mesh = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, mesh);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(points), gl.STATIC_DRAW);
  const quad = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, quad);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(order), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);

  const texture = (unit) => {
    const t = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, t);
    for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]])
      gl.texParameteri(gl.TEXTURE_2D, k, v);
  };
  texture(0);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, COLS, ROWS, 0, gl.RED, gl.UNSIGNED_BYTE, null);
  texture(1);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, 1, 1, 0, gl.RED, gl.UNSIGNED_BYTE, new Uint8Array([90]));
  texture(2);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  gl.generateMipmap(gl.TEXTURE_2D);

  const sound = new Uint8Array(COLS * ROWS);
  let size = [1, 1];
  let sharp = 1;
  let place = { x: 0, y: 0, r: 1 };
  let box = [0, 0, 1, 1];
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  gl.depthFunc(gl.LEQUAL);

  return {
    /** `ripples` is what the sound was, from the middle (now) to the edge, COLS numbers a row */
    draw({ ripples, tones, cuts, total, finger, ...n }) {
      for (let i = 0; i < sound.length; i++) sound[i] = ripples[i] * 255;
      gl.activeTexture(gl.TEXTURE0);
      gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, COLS, ROWS, gl.RED, gl.UNSIGNED_BYTE, sound);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      for (const { p, u } of [glow, disc]) {
        gl.useProgram(p);
        gl.uniform2fv(u.size, size);
        gl.uniform2f(u.middle, place.x, place.y);
        gl.uniform1f(u.radius, place.r);
        gl.uniform1f(u.sharp, sharp);
        gl.uniform3fv(u.tones, tones);
        for (const k of ['lit', 'beat', 'born', 'sheen', 'head', 'high', 'tide']) if (u[k]) gl.uniform1f(u[k], n[k]);
        if (p === glow.p) {
          gl.disable(gl.DEPTH_TEST);
          gl.disable(gl.BLEND);
          gl.bindBuffer(gl.ARRAY_BUFFER, quad);
          gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
          gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
          continue;
        }
        gl.uniform1i(u.sound, 0);
        gl.uniform1i(u.loud, 1);
        gl.uniform1i(u.cover, 2);
        gl.uniform1fv(u.cuts, cuts);
        gl.uniform1f(u.total, total);
        gl.uniform4fv(u.finger, finger);
        gl.uniform4fv(u.box, box);
        gl.enable(gl.DEPTH_TEST);
        gl.enable(gl.BLEND);
        gl.bindBuffer(gl.ARRAY_BUFFER, mesh);
        gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
        gl.drawElements(gl.TRIANGLES, order.length, gl.UNSIGNED_SHORT, 0);
      }
    },
    size(w, h, at, caseBox) {
      sharp = Math.min(2, devicePixelRatio || 1);
      size = [w, h];
      canvas.width = Math.round(w * sharp);
      canvas.height = Math.round(h * sharp);
      gl.viewport(0, 0, canvas.width, canvas.height);
      place = at;
      box = caseBox;
    },
    /** How loud each moment of the album is, 0 to 255 */
    loud(bytes) {
      gl.activeTexture(gl.TEXTURE1);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, bytes.length, 1, 0, gl.RED, gl.UNSIGNED_BYTE, bytes);
    },
    cover(picture) {
      gl.activeTexture(gl.TEXTURE2);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, picture);
      gl.generateMipmap(gl.TEXTURE_2D);
    },
    /** Where a point of the screen falls on the disc */
    under(x, y) {
      const q = (y - place.y) / (place.r * RISE);
      const z = q / (1 + DEEP * q);
      return [((x - place.x) / place.r) * (1 - DEEP * z), z];
    },
    reach: { back: RISE / (1 + DEEP), front: RISE / (1 - DEEP) },
  };
}
export { COLS, ROWS };
