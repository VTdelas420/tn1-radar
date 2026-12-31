import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { CASE } from '../utils/caseSpots';
import { filmOf } from './seal';

/** The tape around the plastic, as on a new CD: where its middle is, and how wide it is, in the case's units */
const TAPE = { y: CASE.h * 0.2, h: 0.07 };
/** Let go after this much, the tape goes on by itself */
const ENOUGH = 0.6;
/** Seconds the tape takes by itself, and the plastic to leave */
const PULL = 0.9;
const LEAVE = 1.3;
/** The loose end of the tape: how tightly it curls, and in how many steps it is drawn */
const CURL = 0.045;
const STEPS = 28;

const clamp = (v: number) => Math.min(1, Math.max(0, v));
const smooth = (v: number) => v * v * (3 - 2 * v);

/** A band of the plastic, on the front and on the back of the case; its film has the two sides, one beside the other */
function band(low: number, high: number) {
  const side = (from: number) => {
    const plane = new THREE.PlaneGeometry(CASE.w, high - low).translate(0, (low + high) / 2, 0.054);
    const at = plane.attributes.uv;
    for (let i = 0; i < at.count; i++) at.setXY(i, from + at.getX(i) / 2, (low + at.getY(i) * (high - low)) / CASE.h + 0.5);
    return plane;
  };
  return mergeGeometries([side(0), side(0.5).rotateY(Math.PI)])!;
}

/**
 * The plastic of a CD that has just become the person's: the hand pulls the blue tape from one side to the other,
 * the plastic opens in two, and its halves leave, one up and one down.
 */
export function unwrapping(cd: string) {
  const film = new THREE.MeshBasicMaterial({ map: filmOf(cd), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
  const ink = new THREE.MeshBasicMaterial({ color: 0x3e6ae6, transparent: true, depthWrite: false, toneMapped: false });
  const curl = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, toneMapped: false, side: THREE.DoubleSide });
  const upper = new THREE.Mesh(band(TAPE.y + TAPE.h / 2, CASE.h / 2), film);
  const lower = new THREE.Mesh(band(-CASE.h / 2, TAPE.y - TAPE.h / 2), film);
  // It shortens towards the right side, where it still holds
  const strip = () => new THREE.PlaneGeometry(CASE.w, TAPE.h).translate(0, 0, 0.055);
  const tape = new THREE.Mesh(mergeGeometries([strip(), strip().rotateY(Math.PI)])!.translate(-CASE.w / 2, TAPE.y, 0), ink);
  tape.position.x = CASE.w / 2;
  const loose = new THREE.PlaneGeometry(1, 1, STEPS, 1);
  loose.setAttribute('color', new THREE.BufferAttribute(new Float32Array(loose.attributes.position.count * 3), 3));
  const end = new THREE.Mesh(loose, curl);
  end.frustumCulled = false;
  const parts = [upper, lower, tape, end];

  let pulled = 0;
  let goes = false;
  let gone = 0;

  /** The end already pulled turns over itself and goes with the hand, towards the person */
  const bend = (tear: number, long: number, rise: number) => {
    const { position, color } = loose.attributes;
    const round = Math.PI * CURL;
    for (let i = 0; i <= STEPS; i++) {
      const s = (i / STEPS) * long;
      const turn = Math.min(s, round) / CURL;
      const rest = Math.max(0, s - round);
      const x = tear - Math.sin(turn) * CURL + rest * Math.cos(rise);
      const z = 0.057 + (1 - Math.cos(turn)) * CURL + rest * Math.sin(rise);
      // Lit where it faces the light, darker as it turns
      const light = 0.62 + 0.5 * Math.abs(Math.cos(turn)) - 0.12 * (rest > 0 ? 0 : Math.sin(turn));
      for (const row of [0, 1]) {
        const at = i + row * (STEPS + 1);
        position.setXYZ(at, x, TAPE.y + (row ? -1 : 1) * (TAPE.h / 2), z);
        color.setXYZ(at, 0.06 * light, 0.17 * light, 0.86 * light);
      }
    }
    position.needsUpdate = color.needsUpdate = true;
  };

  return {
    parts,
    /** The hand moved this much of the case's width; torn plastic does not close again */
    pull: (by: number) => {
      if (!goes) pulled = clamp(pulled + Math.max(0, by));
      if (pulled === 1) goes = true;
    },
    letGo: () => {
      if (pulled > ENOUGH) goes = true;
    },
    /** By itself, for who does not pull */
    open: () => {
      goes = true;
    },
    isMoving: () => goes,
    /** One moment more; answers how far the plastic is gone, 0 to 1 */
    move: (dt: number, now: number): number => {
      if (goes && pulled < 1) pulled = clamp(pulled + dt / PULL);
      else if (goes) gone = clamp(gone + dt / LEAVE);
      const away = smooth(gone);
      tape.scale.x = Math.max(0.0001, 1 - pulled);
      tape.visible = pulled < 1;
      // At rest the end breathes a little: it is what the hand takes
      const rise = 0.5 + 0.16 * Math.sin(now / 700) * (1 - pulled) + pulled * 0.35;
      bend((pulled - 0.5) * CASE.w, 0.26 + pulled * 0.3, rise);
      end.position.set(away * 0.9, 0, away * 0.3);
      curl.opacity = clamp(1 - gone * 2);
      upper.position.set(0, away * 0.62, away * 0.22);
      upper.rotation.x = -away * 0.22;
      lower.position.set(0, -away * 0.5, away * 0.22);
      lower.rotation.x = away * 0.16;
      film.opacity = 1 - away;
      return gone;
    },
    dispose: () => {
      parts.forEach((part) => part.geometry.dispose());
      film.map?.dispose();
      [film, ink, curl].forEach((m) => m.dispose());
    },
  };
}
