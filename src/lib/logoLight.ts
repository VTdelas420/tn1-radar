import * as THREE from 'three';
import type { Spot } from '../utils/caseSpots';

/**
 * The light on the cases comes out of the TN1 logo, in the top corner of the screen, or of the
 * artist's name on their page: whatever has `data-logo-light`. Three parts: a real lamp there, which lights the paper and the edges and fades with distance;
 * its sheen on the acrylic, which slides as the case tilts; and a faint haze in the air.
 */

/** The haze: a soft cone, uneven as light through the letters. Place (-1 to 1 across the case), width, strength */
const HAZE = [
  [0, 0.62, 0.5],
  [-0.46, 0.13, 0.16],
  [-0.12, 0.2, 0.26],
  [0.3, 0.24, 0.3],
  [0.7, 0.16, 0.12],
] as const;
const HAZE_LIGHT = 0.14;
/** The lamp's strength at the case, and how far in front of the screen it stands */
const LAMP = { light: 2.9, front: 1.35 };
/** Soft: a stronger band of light washes the letters away */
const SHEEN = 0.03;
const RIM = 0.085;
/** How far the case's turn slides the sheen, sideways and up or down */
const SLIDE = [2.4, -1.7] as const;
/** The haze hardly moves: the lamp stands still, it is the case that turns */
const DRIFT = 0.12;

const hazeAt = (s: number) => {
  const edge = Math.max(0, 1 - (Math.abs(s) / 1.5) ** 4);
  return edge * HAZE.reduce((sum, [at, wide, bright]) => sum + bright * Math.exp(-(((s - at) / wide) ** 2)), 0);
};

/** The marks of use on the acrylic, seen only where the sheen passes over them */
const MARKS = 0.5;

export interface LogoLight {
  /** Makes a case's acrylic mirror the lamp, with its own marks of use (markPicture.ts) */
  dress: (plastic: THREE.MeshStandardMaterial, marks: THREE.Texture, cloud: number) => void;
  /** Every frame, with the front case's tilt; `only` is the case it falls on, when not on the whole scene */
  update: (tiltX: number, tiltY: number, only?: Spot) => void;
  dispose: (slowly?: boolean) => void;
}

export function createLogoLight(
  stage: HTMLElement,
  scene: THREE.Scene,
  CASE: { w: number; h: number },
  /** The cases stand in rows */
  rows: boolean,
  /** How many pixels of the stage, at its foot, are water and not the window the cases are in */
  below: () => number,
  /** Without the haze in the air, only the cases are lit */
  hazy = true
): LogoLight {
  const lamp = new THREE.PointLight(0xf1f5ff, 0, 0, 2);
  scene.add(lamp);

  const uniforms = {
    /** Where the rays cross, behind the logo, in canvas pixels from the bottom left; and the way to the front case */
    lightFrom: { value: new THREE.Vector2() },
    lightAim: { value: new THREE.Vector2(0, -1) },
    lightReach: { value: 1 },
    /** Half the angle the front case fills, seen from there */
    lightSpread: { value: 0.5 },
  };
  const dress: LogoLight['dress'] = (plastic, marks, cloud) => {
    const clear = plastic.onBeforeCompile;
    plastic.onBeforeCompile = (shader, renderer) => {
      clear.call(plastic, shader, renderer);
      Object.assign(shader.uniforms, uniforms, { marks: { value: marks }, cloud: { value: cloud } });
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nvarying float vFace;\nvarying vec3 vAt;')
        .replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\nvFace = abs(objectNormal.z);\nvAt = position;');
      shader.fragmentShader = shader.fragmentShader
        .replace(
          '#include <common>',
          `#include <common>
          varying float vFace;
          varying vec3 vAt;
          uniform sampler2D marks;
        uniform float cloud;
        float grain(vec2 p) {
          vec2 i = floor(p);
          vec2 f = p - i;
          f *= f * (3.0 - 2.0 * f);
          vec4 n = fract(sin(vec4(0.0, 1.0, 57.0, 58.0) + dot(i, vec2(1.0, 57.0))) * 43758.5453);
          return mix(mix(n.x, n.y, f.x), mix(n.z, n.w, f.x), f.y);
        }
          uniform vec2 lightFrom;
          uniform vec2 lightAim;
          uniform float lightReach;
          uniform float lightSpread;
          // A band of sheen: one clean side, as acrylic gives, and one that melts away
          float sheen(float s, float clean, float melt) {
            return smoothstep(-clean, clean, s) * exp(-max(s, 0.0) / melt);
          }`
        )
        .replace(
          '#include <emissivemap_fragment>',
          `#include <emissivemap_fragment>
          vec2 way = gl_FragCoord.xy - lightFrom;
          float far = length(way) / lightReach;
          float s = atan(lightAim.x * way.y - lightAim.y * way.x, dot(lightAim, way)) / lightSpread
            + normal.x * ${SLIDE[0].toFixed(2)} + normal.y * (${SLIDE[1].toFixed(2)});
          // Pressed plastic is never quite flat
          s += 0.035 * sin(far * 5.0 + s * 2.0);
          // The farther from the lamp, the softer and the weaker
          float clean = 0.02 + 0.07 * far * far;
          float light = sheen(s + 0.42, clean, 0.34) + 0.35 * sheen(0.62 - s, clean * 1.6, 0.16);
          light *= smoothstep(1.75, 0.45, far) / (0.85 + 0.75 * far * far);
          // Where the case is close to the lamp the paper is bright enough already
          light *= smoothstep(0.2, 0.95, far);
          // Plastic mirrors more the more it is seen from the side
          float slant = 1.0 - clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0);
          light *= (0.8 + 1.6 * slant) * smoothstep(0.05, 0.7, normal.z);
          totalEmissiveRadiance += vec3(0.9, 0.94, 1.0) * ${SHEEN.toFixed(3)} * light;
          // Only the outer face of each side is marked, not the plastic inside
          vec3 worn = texture2D(marks, vAt.xy / vec2(${CASE.w.toFixed(3)}, ${CASE.h.toFixed(3)}) + 0.5).rgb;
        float outer = step(0.0495, abs(vAt.z));
          totalEmissiveRadiance += vec3(0.9, 0.94, 1.0) * ${MARKS.toFixed(3)} * (light + 0.12 * cloud) * outer * (vAt.z > 0.0 ? worn.r : worn.g);
        // A crack catches light wherever it is; clouded acrylic is milky in patches, more at the borders the hand holds
        totalEmissiveRadiance += vec3(0.8, 0.87, 1.0) * outer * worn.b * (0.08 + 0.42 * light);
        if (cloud > 0.0) {
          vec2 held = abs(vAt.xy) / vec2(0.71, 0.625);
          float milk = (0.35 + 0.65 * smoothstep(0.55, 1.0, max(held.x, held.y))) * (0.5 + 0.7 * grain(vAt.xy * 5.0) + 0.35 * grain(vAt.xy * 23.0));
          totalEmissiveRadiance += vec3(0.95, 0.93, 0.86) * outer * cloud * milk * (0.016 + 0.08 * light);
        }
          // Acrylic carries light inside and gives it back at its borders: a soft rim with thickness,
          // stronger on the side of the lamp, instead of a bright line alone on the black
          float border = min(${(CASE.w / 2).toFixed(3)} - abs(vAt.x), ${(CASE.h / 2).toFixed(3)} - abs(vAt.y));
          float side = 1.0 - smoothstep(0.2, 0.9, vFace);
          float toLamp = 0.5 - 0.5 * dot(normalize(normal.xy + 1e-4), lightAim);
          float rim = max(smoothstep(0.034, 0.0, border) * 0.5, side * (0.35 + 0.9 * toLamp));
          totalEmissiveRadiance += vec3(0.62, 0.72, 0.9) * ${RIM.toFixed(3)} * rim / (0.35 + far * far);`
        )
        .replace(
          '#include <lights_fragment_end>',
          `#include <lights_fragment_end>
          // The lamp is a point: mirrored on the flat of the case it would be a burnt ball. Only the edges glint
          reflectedLight.directSpecular = min(reflectedLight.directSpecular, vec3(0.16)) * (1.0 - smoothstep(0.8, 0.97, vFace));`
        );
    };
  };

  // The haze is drawn once around the logo and then only turned, which costs the phone nothing
  const air = document.createElement('div');
  air.className = 'tn1-light';
  const rays = air.appendChild(document.createElement('div'));
  let drawnAim = 0;
  let drawnFor = '';
  let drawnReach = 1;
  /** Where the light leaves from. When the page changes under the case, it goes from the old place to the new one */
  let sign: HTMLElement | null | undefined;
  let source = { x: 0, y: 0, wide: 0 };
  let before = { ...source, since: -Infinity };
  const draw = (aim: number, reach: number, spread: number, back: number) => {
    drawnAim = aim;
    drawnReach = reach;
    const steps = 80;
    const step = (3 * spread) / steps;
    const stops = Array.from(
      { length: steps + 1 },
      (_, i) => `rgba(222,232,255,${(HAZE_LIGHT * hazeAt(1.5 - (3 * i) / steps)).toFixed(4)}) ${(i * step).toFixed(4)}rad`
    );
    const size = reach * 1.35;
    rays.style.width = rays.style.height = `${2 * size}px`;
    rays.style.margin = `${-size}px`;
    rays.style.backgroundImage = `conic-gradient(from ${aim - 1.5 * spread}rad, ${stops.join(', ')}, transparent 0)`;
    // Born along the letters, then thinner and thinner with distance
    const fade = Array.from({ length: 13 }, (_, i) => {
      const t = i / 12;
      const strength = (1 - t) ** 1.5 / (1 + 0.7 * t);
      return `rgba(0,0,0,${strength.toFixed(3)}) ${(back + 10 + (size - back - 10) * t).toFixed(1)}px`;
    });
    rays.style.maskImage = `radial-gradient(circle, transparent ${(back * 0.8).toFixed(1)}px, ${fade.join(', ')})`;
  };

  return {
    dress,
    update: (tiltX, tiltY, only) => {
      const box = stage.getBoundingClientRect();
      const now = document.querySelector<HTMLElement>('[data-logo-light]');
      if (now !== sign) {
        if (sign !== undefined) before = { ...source, since: performance.now() };
        sign = now;
      }
      // The logo itself stands still: tried moving with the tilt, it drew too much attention
      sign?.classList.add('is-lit');
      const logo = sign?.getBoundingClientRect();
      if (hazy && !air.isConnected && logo) document.body.append(air);
      // The disc's own page has no logo: the light still comes from its corner
      const past = Math.min(1, (performance.now() - before.since) / 520);
      const go = past * past * (3 - 2 * past);
      const from = (old: number, next: number) => old + (next - old) * go;
      source = {
        x: from(before.x, logo ? logo.left + logo.width / 2 : Math.max(112, window.innerWidth / 2 - 464)),
        y: from(before.y, logo ? logo.top + logo.height / 2 : 36),
        wide: from(before.wide, logo?.width ?? 84),
      };
      const { x, y, wide } = source;
      if (!box.width) return;
      const grown = box.width / stage.clientWidth;
      const tall = box.height - below() * grown;
      const toX = box.left + (only ? only.x * grown : box.width / 2) - x;
      const toY = box.top + (only ? only.y * grown : tall / 2) - y;
      const length = Math.hypot(toX, toY);
      if (length < 1) return;
      const half = only ? only.w * grown * 0.48 : Math.max(tall * 0.42, rows ? box.width * 0.2 : 0);

      // How many pixels one unit of the scene takes (caseScene.ts)
      const unit = (rows ? Math.max(box.width, tall) : tall) / 2;
      const away = length / unit;
      // A case near the logo gets the lamp from farther in front, so that no corner burns
      const front = LAMP.front + Math.max(0, 1.75 - away);
      lamp.position.set((x - box.left - box.width / 2) / unit, (box.top + tall / 2 - y) / unit, front);
      lamp.intensity = LAMP.light * (away ** 2 + (front + 0.35) ** 2);

      // The rays cross a little behind the logo, so that they leave from all of it and not from a point
      const back = (wide * 0.32) / (half / length);
      const fromX = x - (toX / length) * back;
      const fromY = y - (toY / length) * back;
      const reach = length + back;
      const spread = Math.atan(half / reach);
      const canvas = stage.querySelector('canvas');
      const pixel = canvas ? canvas.width / box.width : 1;
      uniforms.lightFrom.value.set((fromX - box.left) * pixel, (box.bottom - fromY) * pixel);
      uniforms.lightAim.value.set(toX / length, -toY / length);
      uniforms.lightReach.value = reach * pixel;
      uniforms.lightSpread.value = spread;

      const aim = Math.atan2(toX, -toY);
      // Scrolling only turns the haze; another screen size draws it again
      const size = `${window.innerWidth} ${window.innerHeight}`;
      if (size !== drawnFor) {
        drawnFor = size;
        draw(aim, reach, spread, back);
      }
      const slide = Math.sin(tiltY) * SLIDE[0] - Math.sin(tiltX) * SLIDE[1];
      air.style.transform = `translate(${fromX}px, ${fromY}px)`;
      rays.style.transform = `rotate(${aim - drawnAim + slide * spread * DRIFT}rad) scale(${reach / drawnReach})`;
    },
    dispose: (slowly) => {
      if (slowly) {
        air.style.opacity = '0';
        setTimeout(() => air.remove(), 260);
      } else air.remove();
      document.querySelector('[data-logo-light]')?.classList.remove('is-lit');
    },
  };
}
