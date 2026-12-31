import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

/**
 * A jewel case, the same on the shelf (caseScene.ts) and on the map (discCase.ts). All measures are
 * in millimetres from its middle: 142 × 125 × 10, as a real one, and the rest taken from a photo
 * of an empty case, with those 142 mm as the ruler. One unit of the scene is 100 mm.
 */
const MM = 0.01;
const [W, H, D] = [142, 125, 10];
/** Where the disc sits: the hinge pushes it a little to the right */
const DISC_X = 3.2;
/** Heights in the thickness of the case, from the back to the front */
const Z = { inlay: -3.8, tray: 0.6, hub: 1, tabs: 2.6, booklet: 3.5 };

/** A flat box with round corners and a bevelled edge, between two heights of the thickness */
function plate(w: number, h: number, from: number, to: number, radius: number, bevel: number) {
  const x = w / 2 - bevel;
  const y = h / 2 - bevel;
  const r = Math.max(0.1, radius - bevel);
  const shape = new THREE.Shape()
    .moveTo(-x + r, -y)
    .lineTo(x - r, -y)
    .quadraticCurveTo(x, -y, x, -y + r)
    .lineTo(x, y - r)
    .quadraticCurveTo(x, y, x - r, y)
    .lineTo(-x + r, y)
    .quadraticCurveTo(-x, y, -x, y - r)
    .lineTo(-x, -y + r)
    .quadraticCurveTo(-x, -y, -x + r, -y);
  return new THREE.ExtrudeGeometry(shape, {
    depth: to - from - 2 * bevel,
    bevelSize: bevel,
    bevelThickness: bevel,
    bevelSegments: 3,
    curveSegments: 6,
  }).translate(0, 0, from + bevel);
}

type Point = [x: number, y: number];

/** Straight from one corner to the next, with a step at each: the corners stay where they were measured */
class Corners extends THREE.Curve<THREE.Vector3> {
  constructor(
    private at: THREE.Vector3[],
    private closed: boolean
  ) {
    super();
  }
  private step = (t: number) => Math.round(t * (this.at.length - 1));
  getPointAt(t: number) {
    return this.at[this.step(t)].clone();
  }
  getTangentAt(t: number) {
    const last = this.at.length - 1;
    const i = this.step(t);
    const before = this.at[i > 0 ? i - 1 : this.closed ? last - 1 : 0];
    const after = this.at[i < last ? i + 1 : this.closed ? 1 : last];
    return after.clone().sub(before).normalize();
  }
}

/** An edge of the plastic. Clear plastic is seen by its edges: each one is a thin round thread, which always has a side to the light */
function edge(points: Point[], z: number, thick = 0.45, closed = false) {
  const at = (closed ? [...points, points[0]] : points).map(([x, y]) => new THREE.Vector3(x, y, z));
  return new THREE.TubeGeometry(new Corners(at, closed), at.length - 1, thick, 6);
}

/** Points along a circle around the disc's place (or `cx`, `cy`), angles in degrees */
const arc = (r: number, from: number, to: number, cx = DISC_X, cy = 0): Point[] => {
  const steps = Math.max(6, Math.ceil(Math.abs(to - from) / (r > 20 ? 4 : 12)));
  return Array.from({ length: steps + 1 }, (_, i) => {
    const a = ((from + ((to - from) * i) / steps) * Math.PI) / 180;
    return [cx + Math.cos(a) * r, cy + Math.sin(a) * r];
  });
};

/** The hub that holds the disc by its 15 mm hole: twelve open slots, and between them the fingers with round tips */
function fingers() {
  const half = 0.68;
  const outline: Point[] = [];
  for (let n = 0; n < 12; n++) {
    const a = (n / 12) * Math.PI * 2;
    const [c, s] = [Math.cos(a), Math.sin(a)];
    const put = (along: number, across: number) => outline.push([DISC_X + c * along - s * across, s * along + c * across]);
    put(4.6, -half);
    put(10.2, -half);
    put(10.7, -half * 0.6);
    put(10.9, 0);
    put(10.7, half * 0.6);
    put(10.2, half);
    put(4.6, half);
    // The tip of the finger, before the next slot
    const tip = a + Math.PI / 12;
    outline.push([DISC_X + Math.cos(tip) * 4.2, Math.sin(tip) * 4.2]);
  }
  return edge(outline, Z.hub, 0.3, true);
}

/** All the plastic, in one piece drawn at once */
function plastic() {
  const both = (make: (y: 1 | -1) => THREE.BufferGeometry[]) => [...make(1), ...make(-1)];
  const parts = [
    // The lid, the shell behind and, inside them, the tray
    plate(W, H, 0, D / 2, 1.6, 0.8),
    plate(W, H, -D / 2, -2, 1.6, 0.8),
    plate(W - 2.2, H - 2.2, -4.4, 0.4, 1.4, 0.5),
    // The hinge: the wall of the tray and the lines beside it
    edge([[-59.6, -60], [-59.6, 60]], Z.tray),
    edge([[-58.4, -60], [-58.4, 60]], Z.tray + 1.5, 0.6),
    edge([[-57.4, -60], [-57.4, 60]], Z.tray),
    // The wall of the other side and its two latches
    edge([[68, -60], [68, 60]], Z.tray, 0.6),
    ...both((y) => [
      edge([[-69.4, y * 57], [-59.6, y * 57]], Z.tray, 0.35),
      edge([[-49.5, y * 49], [-49.5, y * 58]], Z.tray, 0.35),
      edge([[54, y * 49.5], [54, y * 58]], Z.tray, 0.35),
      edge([[57.2, y * 59.6], [57.2, y * 55.4], [63.8, y * 55.4], [63.8, y * 59.6]], Z.tray, 0.35),
      edge([[67.4, y * 22.5], [65.4, y * 22.5], [65.4, y * 42.5], [67.4, y * 42.5]], Z.tray),
      // The well of the disc stops short of the top and the bottom, where the finger goes in
      edge([[DISC_X - 24.4, y * 60.4], [DISC_X - 24.4, y * 57], [DISC_X + 24.4, y * 57], [DISC_X + 24.4, y * 60.4]], Z.tray, 0.4),
      // The half-moon tabs of the lid. They hold the booklet from behind: only an empty case shows them
      ...[DISC_X - 41.2, DISC_X + 41.8].flatMap((x) =>
        [5.9, 4.5].map((r) => edge([[x - r, y * 60.6], ...arc(r, 180, 0, x).map(([px, py]): Point => [px, y * (56.4 - py)]), [x + r, y * 60.6]], Z.tabs, 0.35))
      ),
    ]),
    // The well: the edge above, and the floor where the 120 mm disc lies
    ...[0, 180].flatMap((side) => [edge(arc(61.7, side - 67.5, side + 67.5), Z.tray, 0.5), edge(arc(59.8, side - 68, side + 68), -1, 0.35)]),
    new THREE.TorusGeometry(15, 0.45, 6, 48).translate(DISC_X, 0, Z.tray),
    new THREE.TorusGeometry(12.5, 0.45, 6, 48).translate(DISC_X, 0, Z.hub),
    new THREE.TorusGeometry(7.3, 0.35, 6, 36).translate(DISC_X, 0, Z.hub - 0.6),
    fingers(),
  ];
  const whole = mergeGeometries(parts.map((p) => (p.index ? p.toNonIndexed() : p)))!;
  parts.forEach((p) => p.dispose());
  return whole;
}

/** The parts of a case, each already in its place */
export function caseGeometry() {
  const parts = {
    plastic: plastic(),
    /** The booklet: 120 × 120, between the hinge and the wall of the other side */
    cover: new THREE.PlaneGeometry(120, 120).translate(4.8, 0, Z.booklet),
    /** The other side of the booklet, seen through the back of a case with no back cover */
    blank: new THREE.PlaneGeometry(120, 120).rotateY(Math.PI).translate(4.8, 0, Z.booklet - 0.1),
    /** The back cover: 138 × 118 between its two folds, */
    back: new THREE.PlaneGeometry(138, 118).rotateY(Math.PI).translate(0, 0, Z.inlay),
    /** and the fold on the side, 6.5 mm, where the names go */
    spine: new THREE.PlaneGeometry(118, 6.5).rotateZ(-Math.PI / 2).rotateY(-Math.PI / 2).translate(-69.2, 0, Z.inlay + 3.25),
  };
  Object.values(parts).forEach((p) => p.scale(MM, MM, MM));
  return parts;
}

/** Clear is not invisible: a breath of light in the body, and much more where the plastic turns away from the eye */
const BODY = 0.011;
const EDGE = 0.3;

/** Clear plastic: a black surface added over what is behind leaves only its reflections. It covers nothing, not even the page or the map. */
export function clearPlastic(): THREE.MeshStandardMaterial {
  const plastic = new THREE.MeshStandardMaterial({
    color: 0,
    roughness: 0.06,
    envMapIntensity: 0.55,
    transparent: true,
    blending: THREE.CustomBlending,
    blendSrc: THREE.OneFactor,
    blendDst: THREE.OneFactor,
    depthWrite: false,
  });
  plastic.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
        float turned = 1.0 - abs(dot(normal, normalize(vViewPosition)));
        totalEmissiveRadiance += vec3(0.78, 0.85, 1.0) * (${BODY.toFixed(3)} + ${EDGE.toFixed(3)} * turned * turned * turned);`
      )
      .replace(
        '#include <premultiplied_alpha_fragment>',
        'gl_FragColor.a = max(gl_FragColor.r, max(gl_FragColor.g, gl_FragColor.b));'
      );
  };
  return plastic;
}
