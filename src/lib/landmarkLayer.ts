import maplibregl from 'maplibre-gl';
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { LANDMARKS, landmarkScale, landmarkStrength, type LandmarkId } from '../utils/landmarks';

/**
 * Replicas of the sights of the DF, drawn by three.js inside the map itself, so the buildings hide
 * them and they hide the buildings. Modelled in metres after photos, in the night blue of the map.
 * In each model x is its right, y is up and z comes to the front. Loaded apart: three.js is heavy.
 */

const concrete = new THREE.MeshLambertMaterial({ color: '#d3ddf7', side: THREE.DoubleSide });
const shade = new THREE.MeshLambertMaterial({ color: '#8ea3dc', side: THREE.DoubleSide });
const lid = new THREE.MeshLambertMaterial({ color: '#5870bd', side: THREE.DoubleSide });
const steel = new THREE.MeshLambertMaterial({ color: '#b9c9f5' });
const glass = new THREE.MeshLambertMaterial({ color: '#1c3f9e', emissive: '#10276e', side: THREE.DoubleSide });
/** Lit from the inside */
const lit = new THREE.MeshLambertMaterial({ color: '#dfe8ff', emissive: '#8fa8ee' });
const neon = new THREE.MeshLambertMaterial({ color: '#2a55ff', emissive: '#1c3cff' });
const asphalt = new THREE.MeshLambertMaterial({ color: '#16318f', emissive: '#0a1a55', side: THREE.DoubleSide });
const dark = new THREE.MeshLambertMaterial({ color: '#0b1430' });

const MATERIALS = [concrete, shade, lid, steel, glass, lit, neon, asphalt, dark];
// Ready to fade; the single pass keeps three.js from recompiling them on every frame
for (const material of MATERIALS) Object.assign(material, { transparent: true, forceSinglePass: true });

type P2 = [number, number];
type P3 = [number, number, number];

/** Pieces by material; each material becomes a single mesh */
class Model {
  private pieces = new Map<THREE.Material, THREE.BufferGeometry[]>();
  add(material: THREE.Material, geometry: THREE.BufferGeometry, at: P3 = [0, 0, 0], turn = 0) {
    const g = geometry.index ? geometry.toNonIndexed() : geometry;
    g.deleteAttribute('uv');
    g.translate(...at);
    if (turn) g.rotateY(turn);
    this.pieces.set(material, [...(this.pieces.get(material) ?? []), g]);
  }
  box(material: THREE.Material, size: P3, at: P3, turn = 0) {
    this.add(material, new THREE.BoxGeometry(...size), at, turn);
  }
  /** A round bar from one point to another */
  bar(material: THREE.Material, a: THREE.Vector3, b: THREE.Vector3, radius: number, end = radius, sides = 6) {
    const g = new THREE.CylinderGeometry(end, radius, a.distanceTo(b), sides);
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize()));
    const middle = a.clone().add(b).multiplyScalar(0.5);
    this.add(material, g, [middle.x, middle.y, middle.z]);
  }
  build() {
    const group = new THREE.Group();
    for (const [material, list] of this.pieces) {
      const mesh = new THREE.Mesh(mergeGeometries(list), material);
      mesh.castShadow = mesh.receiveShadow = true;
      group.add(mesh);
      list.forEach((g) => g.dispose());
    }
    return group;
  }
}

const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const curve = (points: P2[]) => new THREE.SplineCurve(points.map(([x, y]) => new THREE.Vector2(x, y)));
const lathe = (points: P2[], sides = 72) => new THREE.LatheGeometry(points.map(([x, y]) => new THREE.Vector2(x, y)), sides);
const smooth = (points: P2[], n = 40): P2[] => curve(points).getPoints(n).map((p): P2 => [p.x, p.y]);

/** A beam through four-cornered slices. Each side on its own, so that the edges stay sharp and the bend smooth */
function sweep(corners: THREE.Vector3[][]) {
  const sides = [0, 1, 2, 3].map((k) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(corners.flatMap((c) => [...c[k].toArray(), ...c[(k + 1) % 4].toArray()]), 3));
    const index: number[] = [];
    for (let i = 0; i < corners.length - 1; i++) index.push(2 * i, 2 * i + 1, 2 * i + 2, 2 * i + 1, 2 * i + 3, 2 * i + 2);
    g.setIndex(index);
    g.computeVertexNormals();
    return g.toNonIndexed();
  });
  const cap = (c: THREE.Vector3[]) => {
    const g = new THREE.BufferGeometry().setFromPoints([c[0], c[1], c[2], c[0], c[2], c[3]]);
    g.computeVertexNormals();
    return g;
  };
  return mergeGeometries([...sides, cap(corners[0]), cap(corners[corners.length - 1])]);
}

/** A beam bent along a line of the x-y plane: `wide` across it, `thick` within it, from 0 to 1 along the way */
function bent(points: P2[], wide: (t: number) => number, thick: (t: number) => number, steps = 48) {
  const line = curve(points);
  const corners: THREE.Vector3[][] = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const p = line.getPoint(t);
    const along = line.getTangent(t);
    const [nx, ny] = [(-along.y * thick(t)) / 2, (along.x * thick(t)) / 2];
    const w = wide(t) / 2;
    corners.push([v(p.x + nx, p.y + ny, -w), v(p.x + nx, p.y + ny, w), v(p.x - nx, p.y - ny, w), v(p.x - nx, p.y - ny, -w)]);
  }
  return sweep(corners);
}

/** 27 m: a fluted column and a wide shallow funnel, whose ribs run on from the column and hook over the rim */
function waterTower() {
  const m = new Model();
  m.add(shade, new THREE.CylinderGeometry(1.6, 1.6, 15, 40), [0, 7.5, 0]);
  m.add(shade, lathe(smooth([[1.6, 14.4], [2.1, 15], [6, 17.9], [10, 20.8], [11.7, 22.3], [11.7, 22.9], [11, 23.2]])));
  m.add(lid, lathe(smooth([[11, 23.2], [7, 23.8], [0, 24.1]], 12)));
  const rib: P2[] = [[1.7, 0], [1.7, 7], [1.7, 13.8], [2.3, 15], [6.1, 17.7], [10.2, 20.6], [12, 22.2], [12, 23], [11, 23.5], [9.6, 23.7]];
  for (let i = 0; i < 20; i++) m.add(concrete, bent(rib, () => 0.36, () => 0.5, 60), [0, 0, 0], (i * Math.PI) / 10);
  for (const [x, z, h] of [[-1.6, 0.4, 5.4], [1.2, -1, 4], [2.8, 1.4, 2.6]]) {
    m.bar(steel, v(x, 23.8, z), v(x, 23.8 + h, z), 0.13, 0.05);
    m.add(steel, new THREE.SphereGeometry(0.45, 12, 8, 0, Math.PI), [x, 23.8 + h * 0.6, z + 0.2]);
  }
  return m.build();
}

/** 16 m: a concrete shaft with a strip of blue glass, and a lit clock on each side of its head */
function clock() {
  const m = new Model();
  const corner = 0.32;
  const shaft = new THREE.Shape([[-1 + corner, -1], [1 - corner, -1], [1, -1 + corner], [1, 1 - corner], [1 - corner, 1], [-1 + corner, 1], [-1, 1 - corner], [-1, -1 + corner]].map(([x, y]) => new THREE.Vector2(x, y)));
  m.add(concrete, new THREE.ExtrudeGeometry(shaft, { depth: 11.6, bevelEnabled: false }).rotateX(-Math.PI / 2));
  for (let side = 0; side < 4; side++) {
    const turn = (side * Math.PI) / 2;
    // Marks of the wooden moulds in the concrete
    for (const x of side ? [-0.45, -0.15, 0.15, 0.45] : [-0.58, 0.58]) m.box(shade, [0.035, 11.6, 0.03], [x, 5.8, 1.01], turn);
    // The frame around the dial
    for (const x of [-1.72, 1.72]) m.box(concrete, [0.36, 3.7, 0.36], [x, 13.85, 1.72], turn);
    for (const y of [12.18, 15.52]) m.box(concrete, [3.8, 0.36, 0.36], [0, y, 1.72], turn);
    for (let hour = 0; hour < 12; hour++) {
      const long = hour % 3 ? 0.26 : 0.42;
      const tick = new THREE.BoxGeometry(0.11, long, 0.05).translate(0, 1.36 - long / 2, 0).rotateZ((-hour * Math.PI) / 6);
      m.add(dark, tick, [0, 13.85, 1.63], turn);
    }
    m.add(dark, new THREE.BoxGeometry(0.17, 0.95, 0.06).translate(0, 0.38, 0).rotateZ((-10 * Math.PI) / 6), [0, 13.85, 1.68], turn);
    m.add(dark, new THREE.BoxGeometry(0.11, 1.35, 0.06).translate(0, 0.55, 0).rotateZ((-2 * Math.PI) / 6), [0, 13.85, 1.7], turn);
  }
  m.box(neon, [0.6, 11, 0.06], [0, 5.9, 1.01]);
  for (let y = 1.2; y < 11.4; y += 1.05) m.box(dark, [0.6, 0.05, 0.05], [0, y, 1.04]);
  m.box(lit, [3.2, 3.2, 3.2], [0, 13.85, 0]);
  // The slope under the head, and the small cap on it
  m.add(concrete, new THREE.CylinderGeometry(1.9 * Math.SQRT2, 1.05 * Math.SQRT2, 0.8, 4).rotateY(Math.PI / 4).toNonIndexed(), [0, 11.7, 0]);
  m.box(concrete, [3.8, 0.12, 3.8], [0, 15.7, 0]);
  m.add(concrete, new THREE.CylinderGeometry(0.75 * Math.SQRT2, 0.95 * Math.SQRT2, 1.1, 4).rotateY(Math.PI / 4), [0, 16.3, 0]);
  m.box(neon, [0.7, 0.6, 0.1], [0, 16.3, 0.84]);
  return m.build();
}

/** 28 m: JK waves to the Congress with his right hand, on a slender pillar, beside the concrete sickle */
function jk() {
  const m = new Model();
  m.add(concrete, new THREE.CylinderGeometry(0.62 * Math.SQRT2, 0.8 * Math.SQRT2, 17, 4).rotateY(Math.PI / 4), [0, 8.5, 0]);
  m.add(
    concrete,
    bent(
      [[1.3, 17.2], [-1.5, 17.1], [-4.8, 17.6], [-7.6, 19.4], [-8.4, 21.8], [-7, 24.2], [-4, 26.3], [-0.6, 28]],
      (t) => 1.9 + 2.1 * t,
      (t) => 0.75 - 0.4 * t,
      64
    )
  );
  // 4.5 m of bronze, in a long coat
  const y = 17.55;
  for (const x of [-0.27, 0.27]) {
    m.add(steel, new THREE.CapsuleGeometry(0.2, 1.7, 4, 12), [x, y + 1.05, 0]);
    m.add(steel, new THREE.SphereGeometry(0.22, 12, 8).scale(1, 0.6, 1.7), [x, y + 0.12, 0.14]);
  }
  m.add(steel, lathe(smooth([[0.62, 1.55], [0.56, 2.2], [0.6, 2.9], [0.66, 3.3], [0.5, 3.62], [0.17, 3.74]], 20), 24).scale(1, 1, 0.66), [0, y, 0]);
  m.add(steel, new THREE.CylinderGeometry(0.15, 0.17, 0.3, 12), [0, y + 3.82, 0]);
  m.add(steel, new THREE.SphereGeometry(0.31, 20, 16).scale(0.9, 1.15, 1), [0, y + 4.2, 0.03]);
  const [shoulder, elbow, hand] = [v(-0.52, y + 3.4, 0), v(-1.1, y + 3.75, 0.1), v(-1.22, y + 4.75, 0.15)];
  m.bar(steel, shoulder, elbow, 0.19, 0.15, 12);
  m.bar(steel, elbow, hand, 0.15, 0.1, 12);
  m.add(steel, new THREE.SphereGeometry(0.15, 12, 8).scale(0.9, 1.5, 0.6), [hand.x, hand.y + 0.14, hand.z]);
  m.add(steel, new THREE.SphereGeometry(0.16, 12, 8), [elbow.x, elbow.y, elbow.z]);
  m.bar(steel, v(0.56, y + 3.35, 0), v(0.8, y + 2.5, 0.05), 0.19, 0.15, 12);
  m.bar(steel, v(0.8, y + 2.5, 0.05), v(0.72, y + 1.75, 0.2), 0.15, 0.12, 12);
  return m.build();
}

/** 224 m: a steel lattice with three legs, on a raised concrete hall, with the lookout at 75 m */
function tvTower() {
  const m = new Model();
  const spot = (leg: number, r: number, y: number) => {
    const at = (leg * 2 * Math.PI) / 3 + Math.PI / 2;
    return v(Math.cos(at) * r, y, Math.sin(at) * r);
  };
  const prism = (r: number, h: number, y: number, material: THREE.Material) => {
    const shape = new THREE.Shape([0, 1, 2].flatMap((leg) => {
      // Corners cut short
      const [a, b] = [spot(leg - 0.12, r, 0), spot(leg + 0.12, r, 0)];
      return [new THREE.Vector2(a.x, -a.z), new THREE.Vector2(b.x, -b.z)];
    }));
    m.add(material, new THREE.ExtrudeGeometry(shape, { depth: h, bevelEnabled: false }).rotateX(-Math.PI / 2), [0, y, 0]);
  };
  // The hall, between two slabs, on slanted pillars
  prism(25, 1.6, 12, concrete);
  prism(22.5, 5, 13.6, glass);
  prism(25, 1.8, 18.6, concrete);
  for (let leg = 0; leg < 3; leg++) {
    m.bar(concrete, spot(leg - 0.1, 24, 0), spot(leg + 0.02, 15, 13), 1.3, 2.4, 8);
    m.bar(concrete, spot(leg + 0.1, 24, 0), spot(leg - 0.02, 15, 13), 1.3, 2.4, 8);
  }
  m.add(concrete, new THREE.CylinderGeometry(4, 4, 20, 24), [0, 10, 0]);
  const reach = (y: number) => (y < 75 ? 10.5 - ((y - 20) / 55) * 3.7 : y < 165 ? 6.8 - ((y - 75) / 90) * 4.2 : 2.6 - ((y - 165) / 30) * 1.1);
  for (let y = 20; y < 195; ) {
    const top = Math.min(195, y + Math.max(4.4, reach(y) * 1.25));
    const thin = 0.2 + 0.022 * reach(y);
    for (let leg = 0; leg < 3; leg++) {
      const [a, b] = [spot(leg, reach(y), y), spot(leg + 1, reach(y), y)];
      const [up, across] = [spot(leg, reach(top), top), spot(leg + 1, reach(top), top)];
      m.bar(steel, a, up, thin * 1.9);
      m.bar(steel, a, b, thin);
      m.bar(steel, a, across, thin);
      m.bar(steel, b, up, thin);
    }
    y = top;
  }
  prism(15, 1, 73, concrete);
  prism(13.4, 3, 74, glass);
  prism(15, 0.9, 77, concrete);
  m.bar(steel, v(0, 194, 0), v(0, 210, 0), 1.1, 0.8, 12);
  m.bar(steel, v(0, 210, 0), v(0, 224, 0), 0.5, 0.2, 12);
  return m.build();
}

/** 40 m: sixteen curved columns that lean together, open like a crown, and hold the glass between them */
function cathedral() {
  const m = new Model();
  const column: P2[] = [[29.5, 0], [21.5, 7.5], [14.6, 16], [10.8, 24], [10.6, 30], [12.8, 35.5], [16.8, 40.5]];
  const thick = (t: number) => 0.7 + 2 * Math.sin(Math.PI * Math.min(1, t * 1.05)) ** 1.3;
  for (let i = 0; i < 16; i++) {
    m.add(concrete, bent(column, () => 1.15, thick), [0, 0, 0], (i * Math.PI) / 8);
    // The thin frames of the stained glass
    for (const k of [0.25, 0.5, 0.75]) m.add(shade, bent([[28.1, 0.4], [20.4, 7.6], [13.6, 16.2], [10, 24.4]], () => 0.16, () => 0.2, 24), [0, 0, 0], ((i + k) * Math.PI) / 8);
  }
  m.add(glass, lathe(smooth([[28, 0.4], [20.3, 7.5], [13.5, 16], [9.9, 24.4]], 30)));
  for (const [r, y] of [[23.6, 4.3], [18, 10.3], [13.4, 16.4], [11, 21]]) m.add(shade, new THREE.TorusGeometry(r, 0.12, 6, 72).rotateX(Math.PI / 2), [0, y, 0]);
  m.add(concrete, new THREE.CylinderGeometry(10.4, 10.2, 0.8, 48), [0, 24.8, 0]);
  // The cross, and the ring of water around it all
  m.box(concrete, [0.45, 13, 0.45], [0, 31.5, 0]);
  m.box(concrete, [4.4, 0.45, 0.45], [0, 35.3, 0]);
  m.add(glass, new THREE.RingGeometry(30.2, 34, 72).rotateX(-Math.PI / 2), [0, 0.25, 0]);
  return m.build();
}

/** The long terrace with the dome of the Senate and the bowl of the Chamber, and the twin towers behind */
function congress() {
  const m = new Model();
  // Right is towards the Praça dos Três Poderes; the front is the side of the Chamber
  m.box(concrete, [80, 1.6, 168], [0, 10.2, 0]);
  m.box(glass, [70, 9, 158], [0, 4.7, 0]);
  for (let z = -76; z <= 76; z += 9.5) for (const x of [-37.5, 37.5]) m.box(concrete, [2, 9.4, 0.7], [x, 4.7, z]);
  // The ramp
  m.add(concrete, new THREE.BoxGeometry(38, 0.8, 12).rotateZ(0.27), [-57.5, 5, -6]);
  const senate = v(-7.4, 11, -56.7);
  const r = (19 ** 2 + 9.5 ** 2) / (2 * 9.5);
  m.add(concrete, new THREE.SphereGeometry(r, 72, 24, 0, 2 * Math.PI, 0, Math.asin(19 / r)), [senate.x, 11 + 9.5 - r, senate.z]);
  const bowl: P2[] = [...smooth([[17, 0], [21, 1.1], [25.6, 4], [29.2, 7.4], [31, 10.6]], 30), [30.2, 10.6], [29, 9.6], [0, 9.2]];
  m.add(concrete, lathe(bowl), [-8.4, 11, 44.4]);
  for (const z of [-30.8, -11.2]) {
    // Blind marble at the ends, glass along the floors
    m.box(glass, [42, 98, 9.6], [78, 49, z]);
    for (const x of [56.5, 99.5]) m.box(concrete, [1.6, 101, 10.8], [x, 50.5, z]);
    m.box(concrete, [44, 2, 10.8], [78, 100, z]);
    for (let floor = 1; floor < 28; floor++) m.box(shade, [42, 0.7, 10.3], [78, floor * 3.55, z]);
  }
  for (const y of [42, 46, 50]) m.box(concrete, [12, 1, 9], [78, y, -21]);
  m.box(glass, [11, 8, 8.6], [78, 46, -21]);
  return m.build();
}

/** The middle of the road over the lake, from the city to the Lago Sul (OpenStreetMap) */
const BRIDGE_LINE: P2[] = [
  [-15.81934, -47.832607], [-15.819896, -47.832137], [-15.82037, -47.831764], [-15.821258, -47.831108], [-15.822, -47.830605], [-15.822529, -47.830248],
  [-15.823178, -47.829858], [-15.823626, -47.829595], [-15.82443, -47.829134], [-15.825107, -47.828768], [-15.825815, -47.828413], [-15.826424, -47.828115],
  [-15.827016, -47.827865], [-15.827688, -47.827595], [-15.828759, -47.827229],
];

/** 1200 m: the deck hangs from three arches, a little taller and thicker than life, that skip from one side of it to the other, like a stone on the water */
function bridge() {
  const m = new Model();
  const { lat, lng } = LANDMARKS.find((l) => l.id === 'bridge')!;
  const metres = (111320 * Math.cos((lat * Math.PI) / 180));
  const line = new THREE.CatmullRomCurve3(BRIDGE_LINE.map(([y, x]) => v((x - lng) * metres, 0, (lat - y) * 111320)), false, 'centripetal');
  line.arcLengthDivisions = 600;
  const long = line.getLength();
  /** A spot at so many metres from the middle of the bridge, and so many to the right of who leaves the city */
  const spot = (along: number, aside: number, up = 0) => {
    const u = Math.min(1, Math.max(0, along / long + 0.5));
    const way = line.getTangentAt(u);
    return line.getPointAt(u).add(v(-way.z * aside, up, way.x * aside));
  };
  // Level over the three spans, coming down to the shores
  const deck = (along: number) => 18 * THREE.MathUtils.smoothstep(long / 2 - Math.abs(along), 0, long / 2 - 350);
  const strip = (material: THREE.Material, from: number, to: number, top: number, thick: number) => {
    const slices: THREE.Vector3[][] = [];
    for (let i = 0; i <= 160; i++) {
      const along = (i / 160 - 0.5) * long;
      const y = deck(along) + top;
      slices.push([spot(along, from, y), spot(along, to, y), spot(along, to, y - thick), spot(along, from, y - thick)]);
    }
    m.add(material, sweep(slices));
  };
  strip(shade, -12, 12, 0, 2.6);
  for (const side of [-1, 1]) {
    strip(asphalt, side * 6 - 4.6, side * 6 + 4.6, 0.15, 0.3);
    strip(concrete, side * 11.7 - 0.4, side * 11.7 + 0.4, 1.2, 1.6);
  }
  strip(concrete, -0.5, 0.5, 0.8, 0.9);
  for (let along = -long / 2 + 20; along < long / 2; along += 40) m.bar(steel, spot(along, 0, deck(along)), spot(along, 0, deck(along) + 9), 0.22, 0.14, 5);
  // The low pillars of the approaches, and the four big ones
  for (const end of [-1, 1]) for (let k = 1; k < 5; k++) {
    const along = end * (360 + k * 45);
    if (deck(along) > 4) for (const x of [-6, 6]) m.bar(concrete, spot(along, x), spot(along, x, deck(along) - 1), 1.6, 1.6, 12);
  }
  for (const along of [-360, -120, 120, 360]) m.add(concrete, sweep([-1, 1].map((k) => [spot(along + k * 3, -9), spot(along + k * 3, 9), spot(along + k * 3, 11, 16), spot(along + k * 3, -11, 16)])));
  for (let k = 0; k < 3; k++) {
    // The first leaves from the right, the next from where this one lands
    const side = k % 2 ? -1 : 1;
    const [a, b] = [spot(k * 240 - 360 + 4, side * 25), spot(k * 240 - 120 - 4, -side * 25)];
    const middle = a.clone().add(b).multiplyScalar(0.5);
    const half = a.distanceTo(b) / 2;
    const height = (t: number) => 74 * (1 - (2 * t - 1) ** 2);
    const points = Array.from({ length: 25 }, (_, i): P2 => [half * (i / 12 - 1), height(i / 24)]);
    m.add(concrete, bent(points, (t) => 7 + 3.5 * Math.abs(2 * t - 1), (t) => 5.5 + 4 * Math.abs(2 * t - 1), 72).rotateY(-Math.atan2(b.z - a.z, b.x - a.x)), [middle.x, 0, middle.z]);
    // Cables to one edge of the deck and the other, in turns
    for (let i = 0; i < 16; i++) {
      const t = 0.17 + (0.66 * i) / 15;
      const along = k * 240 - 360 + 240 * t;
      m.bar(steel, spot(along, i % 2 ? 11.7 : -11.7, deck(along)), a.clone().lerp(b, t).setY(height(t) - 2), 0.32, 0.32, 5);
    }
  }
  return m.build();
}

/** 309 m across: a white roof like a wheel, open over the pitch, on a forest of thin columns around the stands */
function stadium() {
  const m = new Model();
  const radius = 154.5;
  // Three rows of 96 columns
  const row = (r: number, foot: number, turn: number) => {
    for (let i = 0; i < 96; i++) {
      const at = ((i + turn) * Math.PI) / 48;
      m.bar(concrete, v(Math.cos(at) * foot, 0, Math.sin(at) * foot), v(Math.cos(at) * r, 45, Math.sin(at) * r), 0.95, 0.8, 8);
    }
  };
  row(149, 146, 0);
  row(140, 138, 0.5);
  row(131, 130, 0);
  // The roof: a concrete ring, a dark groove, and the taut skin that dips to the opening
  m.add(concrete, lathe([[126, 45], [radius, 45], [radius, 50], [127, 50], [126, 45]], 128));
  m.add(dark, lathe([[124.6, 49.4], [127, 49.4]], 128));
  m.add(concrete, lathe([[125, 49.8], [98, 48.6], [72, 47.6], [71, 45.6], [124, 46]], 128));
  m.add(shade, lathe([[71.4, 47.7], [62, 47.1], [62, 45.4], [71, 45.6]], 128));
  for (let i = 0; i < 48; i++) {
    const at = (i * Math.PI) / 24;
    const [x, z] = [Math.cos(at), Math.sin(at)];
    m.bar(shade, v(x * 124, 49.9, z * 124), v(x * 72, 47.8, z * 72), 0.3, 0.3, 4);
  }
  // Landings around the stands, the stands, and the pitch down in the middle
  for (const y of [9, 20, 31]) m.add(shade, lathe([[112, y], [127, y], [127, y + 1.4], [112, y + 1.4]], 96));
  m.add(glass, lathe([[118, 0], [118, 42]], 96));
  m.add(shade, lathe([[64, 1], [82, 9], [83, 14], [100, 25], [101, 30], [117, 43]], 96));
  m.add(dark, new THREE.CircleGeometry(66, 72).rotateX(-Math.PI / 2), [0, 0.6, 0]);
  m.add(neon, new THREE.PlaneGeometry(68, 105).rotateX(-Math.PI / 2), [0, 0.9, 0]);
  return m.build();
}

/** A block whose four walls lean: its corners at the foot and at the top, as x and z, in the same order */
const leaning = (foot: P2[], top: P2[], height: number) => sweep([foot.map(([x, z]) => v(x, 0, z)), top.map(([x, z]) => v(x, height, z))]);

/** 5 m: the long low white block of the Memorial, behind JK, with the round skylight on its roof. The origin is JK himself */
function memorial() {
  const m = new Model();
  m.add(concrete, leaning([[-22, -10], [48, -10], [48, -86], [-22, -86]], [[-14, -19], [40, -19], [40, -77], [-14, -77]], 5.2));
  // The ways in, low, on both sides
  for (const [from, to] of [[-50, -14], [40, 66]]) m.box(shade, [to - from, 2.4, 26], [(from + to) / 2, 1.2, -32]);
  m.box(concrete, [50, 0.5, 54], [13, 5.4, -48]);
  m.add(concrete, lathe(smooth([[7.5, 0], [9.5, 1], [10.5, 2.2], [9, 3.2], [0, 3.8]], 24), 48), [13, 5.4, -40]);
  m.add(neon, new THREE.CylinderGeometry(7.6, 7.6, 0.5, 48), [13, 5.8, -40]);
  // The water in front of it, where JK stands; it also covers the plain block of the map
  m.box(shade, [74, 2.9, 24], [13, 1.45, 0]);
  m.box(neon, [70, 0.2, 18], [13, 2.95, 1]);
  return m.build();
}

const MODELS: Record<LandmarkId, () => THREE.Group> = { clock, waterTower, jk, memorial, tvTower, cathedral, congress, bridge, stadium };

export function createLandmarkLayer(): maplibregl.CustomLayerInterface {
  let map: maplibregl.Map;
  let renderer: THREE.WebGLRenderer;
  const camera = new THREE.Camera();
  let sights: { sight: (typeof LANDMARKS)[number]; scene: THREE.Scene; matrix: THREE.Matrix4; reach: THREE.Sphere }[] = [];

  return {
    id: 'landmarks',
    type: 'custom',
    renderingMode: '3d',
    onAdd(on, gl) {
      map = on;
      renderer = new THREE.WebGLRenderer({ canvas: map.getCanvas(), context: gl as WebGL2RenderingContext });
      renderer.autoClear = false;
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      sights = LANDMARKS.map((sight) => {
        const { id, lat, lng, tall = 1, right } = sight;
        const scene = new THREE.Scene();
        const model = MODELS[id]();
        model.scale.y = tall;
        model.rotation.y = ((90 - right) * Math.PI) / 180;
        scene.add(model);
        const { center, radius } = new THREE.Box3().setFromObject(model).getBoundingSphere(new THREE.Sphere());
        // Moonlight over the left shoulder of who looks at the street view
        const moon = new THREE.DirectionalLight('#f2f6ff', 2.7);
        moon.position.copy(center).addScaledVector(v(-0.45, 0.75, 0.75).normalize(), radius * 2);
        moon.target.position.copy(center);
        moon.castShadow = true;
        moon.shadow.mapSize.setScalar(radius > 300 ? 2048 : 1024);
        moon.shadow.normalBias = radius * 0.004;
        moon.shadow.bias = -0.0008;
        Object.assign(moon.shadow.camera, { left: -radius, right: radius, top: radius, bottom: -radius, near: radius * 0.5, far: radius * 3.5 });
        // Nothing here moves: one drawing of the shadows is enough
        moon.shadow.autoUpdate = false;
        moon.shadow.needsUpdate = true;
        scene.add(moon, moon.target, new THREE.HemisphereLight('#7f9dff', '#3f62e6', 1.5));
        const spot = maplibregl.MercatorCoordinate.fromLngLat([lng, lat]);
        const metre = spot.meterInMercatorCoordinateUnits();
        const matrix = new THREE.Matrix4()
          .makeTranslation(spot.x, spot.y, 0)
          .scale(v(metre, -metre, metre))
          .multiply(new THREE.Matrix4().makeRotationX(Math.PI / 2));
        return { sight, scene, matrix, reach: new THREE.Sphere(center, radius) };
      });
    },
    render(_gl, { defaultProjectionData }) {
      const strength = landmarkStrength(map.getZoom());
      for (const material of MATERIALS) material.opacity = strength;
      const world = new THREE.Matrix4().fromArray(defaultProjectionData.mainMatrix as unknown as number[]);
      // Seen as if the map leaned at least this much
      const turn = THREE.MathUtils.degToRad(map.getBearing());
      const lean = new THREE.Matrix4().makeRotationAxis(v(Math.cos(turn), 0, Math.sin(turn)), -THREE.MathUtils.degToRad(Math.max(0, 50 - map.getPitch())));
      const canvas = map.getCanvas();
      renderer.resetState();
      renderer.setViewport(0, 0, canvas.width, canvas.height);
      const frustum = new THREE.Frustum();
      for (const { sight, scene, matrix, reach } of sights) {
        camera.projectionMatrix.multiplyMatrices(world, matrix);
        if (sight.upright) camera.projectionMatrix.multiply(lean);
        const scale = landmarkScale(sight.size, map.getZoom());
        camera.projectionMatrix.scale(v(scale, scale, scale));
        // Only those in sight
        if (!frustum.setFromProjectionMatrix(camera.projectionMatrix).intersectsSphere(reach)) continue;
        camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
        if (strength < 1) {
          // Depth first, so that a faded replica does not show its own insides
          for (const material of MATERIALS) material.colorWrite = false;
          renderer.render(scene, camera);
          for (const material of MATERIALS) material.colorWrite = true;
        }
        renderer.render(scene, camera);
      }
      renderer.resetState();
    },
    onRemove() {
      for (const { scene } of sights) scene.traverse((o) => (o instanceof THREE.Mesh ? o.geometry.dispose() : o instanceof THREE.DirectionalLight && o.dispose()));
      sights = [];
      renderer.dispose();
    },
  };
}
