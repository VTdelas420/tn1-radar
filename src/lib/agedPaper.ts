import * as THREE from 'three';
import { fadeAfter, pastOf, type Wear } from '../utils/caseMarks';
import { PAPERS, paperTears } from '../utils/paperTears';

/** What black turns to, for each way of fading: warm, cold, rosy, greenish */
const LIFT = [[0.38, 0.325, 0.22], [0.2, 0.32, 0.4], [0.44, 0.26, 0.27], [0.25, 0.36, 0.24]];

/** Even in ruins the art keeps most of its colour */
const PALEST = 0.5;

/** The tears as a picture: the holes in red, the bare fibres around them in green */
function tearPicture(wear: Wear, side: keyof typeof PAPERS): THREE.Texture {
  const tears = paperTears(wear, side);
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = tears.length ? 768 : 1;
  const pen = canvas.getContext('2d')!;
  pen.fillStyle = '#000';
  pen.fillRect(0, 0, 768, 768);
  pen.globalCompositeOperation = 'lighter';
  pen.setTransform(768 / PAPERS[side].w, 0, 0, -768 / PAPERS[side].h, 384, 384);
  for (const [kind, ink] of [['bare', '#0f0'], ['hole', '#f00']] as const) {
    pen.fillStyle = ink;
    for (const tear of tears) {
      pen.beginPath();
      tear[kind].forEach(([x, y]) => pen.lineTo(x, y));
      pen.fill();
    }
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.anisotropy = 4;
  return texture;
}

/**
 * Printed paper that aged with its case: the colours die, the black turns to a warm grey, the white
 * yellows, the borders lose their ink and the paper tears a little, showing the disc behind it. How, depends
 * on the life of that case (pastOf).
 */
export function agePaper(paper: THREE.MeshStandardMaterial, wear: Wear, isBooklet: boolean): void {
  const fade = PALEST * fadeAfter(wear.hours);
  if (fade === 0) return;
  const past = pastOf(wear.seed);
  const lift = [0, 1, 2].map((c) => LIFT.reduce((sum, tone, i) => sum + tone[c] * past.tone[i], 0));
  const turn = (wear.seed % 628) / 100;
  const side = isBooklet ? 'cover' : 'back';
  const tears = tearPicture(wear, side);
  paper.addEventListener('dispose', () => tears.dispose());
  const uniforms = {
    fade: { value: fade },
    sunSide: { value: new THREE.Vector2(Math.cos(turn), Math.sin(turn)) },
    chance: { value: (wear.seed % 97) + 3 },
    lift: { value: new THREE.Vector3(...lift) },
    /** Sun, worn borders and the fold */
    traits: { value: new THREE.Vector3(past.sun, past.border, isBooklet ? past.fold.much : 0) },
    /** The disc presses its round on the booklet; it does not get lighter with PALEST as the colours do */
    ring: { value: isBooklet ? past.ring * fadeAfter(wear.hours) : 0 },
    fold: { value: new THREE.Vector3(past.fold.x, past.fold.y, past.fold.size) },
    tears: { value: tears },
    paperSize: { value: new THREE.Vector2(PAPERS[side].w, PAPERS[side].h) },
    /** From the middle of this paper to the middle of the disc; and the back cover looks the other way */
    disc: { value: new THREE.Vector2(isBooklet ? -1.6 : -3.2, isBooklet ? 1 : -1) },
  };
  paper.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vSpot;\nvarying vec3 vFromEye;\nuniform vec2 paperSize;\nuniform vec2 disc;')
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        // In mm, on the paper; and where the eye is, for what lies deeper than the paper
        vSpot = (uv - 0.5) * paperSize;
        vFromEye = position - (inverse(modelViewMatrix) * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
        vFromEye.xz *= disc.y;`
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        varying vec2 vSpot;
        varying vec3 vFromEye;
        uniform float fade;
        uniform vec2 sunSide;
        uniform float chance;
        uniform vec3 lift;
        uniform vec3 traits;
        uniform vec3 fold;
        uniform float ring;
        uniform sampler2D tears;
        uniform vec2 paperSize;
        uniform vec2 disc;
        vec3 discShine = vec3(0.0);
        float grain(vec2 p) {
          p += chance;
          vec2 i = floor(p);
          vec2 f = p - i;
          f *= f * (3.0 - 2.0 * f);
          vec4 n = fract(sin(vec4(0.0, 1.0, 57.0, 58.0) + dot(i, vec2(1.0, 57.0))) * 43758.5453);
          return mix(mix(n.x, n.y, f.x), mix(n.z, n.w, f.x), f.y);
        }
        vec3 rainbow(float nm) {
          vec3 d = (vec3(610.0, 545.0, 460.0) - nm) / vec3(48.0, 42.0, 34.0);
          return exp(-d * d);
        }
        /** The silver disc: its grooves open the light in colours, in rays that turn with the eye */
        vec3 silver(vec2 spot, vec3 toEye) {
          float r = length(spot);
          vec2 out2 = spot / max(r, 0.01);
          vec3 seen = vec3(0.0);
          for (int i = 0; i < 2; i++) {
            vec3 lamp = i == 0 ? vec3(-0.42, 0.62, 0.66) : vec3(0.7, 0.25, 0.67);
            vec3 middle = toEye + lamp;
            float off = dot(vec2(-out2.y, out2.x), middle.xy);
            float ray = exp(-off * off * 26.0);
            float apart = abs(dot(out2, middle.xy)) * 1600.0;
            vec3 colours = rainbow(apart) + rainbow(apart * 0.5) + 0.6 * rainbow(apart / 3.0);
            seen += exp(-off * off * 2.5) * 0.22 * colours + ray * (0.55 + 0.9 * colours);
          }
          float data = smoothstep(22.2, 22.6, r) * (1.0 - smoothstep(58.2, 58.6, r));
          float clear = smoothstep(7.4, 7.7, r) * (1.0 - smoothstep(59.6, 60.0, r));
          // Never all dark: some light comes from everywhere, and goes round with the angle
          float round = 0.5 + 0.5 * dot(out2, normalize(vec3(toEye.xy * 2.0 + vec2(-0.5, 0.8), 0.3)).xy);
          vec3 plain = vec3(0.17, 0.18, 0.196) * (0.65 + 0.7 * round * round) + 0.05 * smoothstep(0.35, 0.0, abs(r - 20.5));
          return clear * mix(vec3(0.07, 0.074, 0.083), plain + 0.34 * seen, data);
        }`
      )
      .replace(
        '#include <map_fragment>',
        `#include <map_fragment>
        #ifdef USE_MAP
          vec2 at = vMapUv - 0.5;
          // As the eye sees it, and without the scene's own dimming
          vec3 ink = sqrt(clamp(diffuseColor.rgb / diffuse, 0.0, 1.0));
          float cloudy = 0.6 * grain(vMapUv * 3.0) + 0.4 * grain(vMapUv * 9.0);
          float lit = smoothstep(-0.55, 0.6, dot(at, sunSide));
          float gone = clamp(fade * traits.x * (0.7 + 0.5 * lit) * (0.85 + 0.3 * cloudy), 0.0, 1.0);
          ink = mix(ink, vec3(dot(ink, vec3(0.3, 0.59, 0.11))), 0.6 * gone);
          ink = mix(ink, (ink * (0.94 - lift) + lift) * (1.0 + 0.8 * (lift - dot(lift, vec3(0.333)))), gone);
          // A corner folded once and put back: the ink broke along the line
          if (traits.z > 0.0) {
            float line = (1.0 - fold.z) - dot(at, fold.xy);
            float bent = traits.z * smoothstep(0.0, 0.3, fade);
            ink = mix(ink, vec3(0.82, 0.78, 0.7), 0.75 * bent * exp(-pow(line / 0.0035, 2.0)) * (0.4 + 0.6 * grain(vMapUv * 45.0)));
            ink *= 1.0 - 0.12 * bent * smoothstep(0.0, -0.01, line);
          }
          // The ring of the disc, rubbed here and there
          float round = length(vSpot - vec2(disc.x, 0.0));
          float pressed = exp(-pow((round - 57.5) / 1.1, 2.0)) + 0.6 * exp(-pow((round - 17.0) / 0.9, 2.0));
          ink += ring * 0.13 * pressed * smoothstep(0.3, 0.75, grain(vMapUv * 7.0 + 11.0));
          // Bare paper at the borders, more at the corners
          vec2 near = 0.5 - abs(at);
          float rough = grain(vMapUv * 60.0) * 0.6 + grain(vMapUv * 17.0) * 0.8;
          float worn = 1.0 - smoothstep(0.0, traits.y * (0.022 * fade * rough + 0.03 * fade * exp(-(near.x + near.y) * 14.0)), min(near.x, near.y));
          ink = mix(ink, vec3(0.8, 0.765, 0.68), worn * min(1.0, fade * 1.4));
          {
            vec2 on = vSpot / paperSize + 0.5;
            vec2 torn = texture2D(tears, on).rg;
            // Fibres, and the lip that lifts: it takes the light on one side and loses it on the other
            float fibre = 0.72 + 0.2 * grain(vSpot * 1.3) + 0.12 * grain(vSpot * vec2(5.0, 3.0));
            ink = mix(ink, vec3(0.9, 0.87, 0.8) * fibre, torn.g);
            float lifted = texture2D(tears, on + vec2(-0.012, 0.012), 2.5).g - texture2D(tears, on + vec2(0.012, -0.012), 2.5).g;
            ink *= 1.0 + 0.28 * lifted;
            diffuseColor.rgb = ink * ink * diffuse;
            // Read out here: inside the branch some phones would pick the wrong size of the picture
            float open = texture2D(tears, on + vec2(-0.016, 0.02), 2.6).r;
            if (torn.r > 0.0) {
              // The disc lies 3.7 mm behind either paper
              vec3 toEye = -normalize(vFromEye);
              vec2 spot = vSpot - vec2(disc.x, 0.0) - toEye.xy / max(toEye.z, 0.15) * 3.7;
              discShine = torn.r * silver(spot, toEye) * mix(0.3, 1.0, smoothstep(0.1, 0.85, open));
              diffuseColor.rgb *= 1.0 - torn.r;
            }
          }
        #endif`
      )
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += discShine;');
  };
}
