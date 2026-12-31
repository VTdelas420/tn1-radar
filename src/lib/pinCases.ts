import * as THREE from 'three';
import { createCaseKit, type CaseDisc } from './discCase';

/**
 * The cases of the discs, standing on the map. One hidden renderer draws every case in turn
 * and copies it to the canvas of its pin, so many pins cost one 3D context.
 */
export interface PinCases {
  add: (pin: HTMLElement, disc: CaseDisc) => void;
  remove: (pin: HTMLElement) => void;
  dispose: () => void;
}

interface Pin {
  canvas: HTMLCanvasElement;
  model: THREE.Group;
  phase: number;
  /** Where it was on screen at the last frame: moving the map makes the case swing */
  x: number | null;
  open: boolean;
  /** Springs: the turn away from its rest, and the height above it */
  turn: number;
  turning: number;
  lift: number;
  lifting: number;
}

/** What the canvas shows across, against a case 1.42 wide: room to turn and to bounce (`.loc__case` in index.css) */
const VIEW = 3.2;
const EYE = 3.4;
/** The most cases drawn in one frame; past that they take turns */
const AT_ONCE = 10;
const MAX_PX = 768;
/** Sizes go up in steps: a new canvas for every frame of a flight would make it stutter */
const STEP_PX = 96;

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

/** Throws when the device has no WebGL. */
export function createPinCases(): PinCases {
  const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setClearColor(0x000000, 0);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.setPixelRatio(1);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera((Math.atan(VIEW / 2 / EYE) * 360) / Math.PI, 1, 0.1, 40);
  camera.position.z = EYE;
  const kit = createCaseKit(renderer, scene);
  // A faint reflection crosses the acrylic as the case sways; any stronger and it hides the cover
  scene.environmentRotation.y = 0.95;
  scene.environmentIntensity = 0.4;
  const pins = new Map<HTMLElement, Pin>();
  const side = MAX_PX;
  renderer.setSize(side, side, false);
  let next = 0;

  const draw = (pin: Pin, px: number, now: number) => {
    renderer.setViewport(0, 0, px, px);
    const t = still ? 0 : now / 1000 + pin.phase;
    const { model } = pin;
    // At rest it turns more to the side with the names than away from it
    model.rotation.set(0.12 + Math.sin(t * 1.1) * 0.035, 0.3 + Math.sin(t * 0.85) * 0.36 + pin.turn, Math.sin(t * 0.7) * 0.02 - pin.turn * 0.1);
    model.position.y = (still ? 0 : 0.06 + Math.sin(t * 2.2) * 0.13) + pin.lift;
    model.visible = true;
    renderer.render(scene, camera);
    model.visible = false;
    if (pin.canvas.width !== px) pin.canvas.width = pin.canvas.height = px;
    const pen = pin.canvas.getContext('2d')!;
    pen.clearRect(0, 0, px, px);
    pen.drawImage(renderer.domElement, 0, side - px, px, px, 0, 0, px, px);
    pin.canvas.parentElement?.classList.add('has-case');
  };

  let request = 0;
  let before = performance.now();
  const frame = (now: number) => {
    request = requestAnimationFrame(frame);
    const dt = Math.min((now - before) / 1000, 0.04);
    before = now;
    // Drawn at twice the size it is shown: from afar a cover is some 45 px wide, and blurs otherwise
    const ratio = 2 * Math.min(2, window.devicePixelRatio || 1);
    const seen: [Pin, number][] = [];
    for (const [el, pin] of pins) {
      const box = pin.canvas.getBoundingClientRect();
      if (!box.width || box.right < 0 || box.bottom < 0 || box.left > window.innerWidth || box.top > window.innerHeight) {
        pin.x = null;
        continue;
      }
      seen.push([pin, clamp(Math.ceil((box.width * ratio) / STEP_PX) * STEP_PX, STEP_PX, MAX_PX)]);
      const x = box.left + box.width / 2;
      const open = el.classList.contains('is-open');
      if (!still) {
        // It drags behind the map and settles back; a tap makes it hop
        if (pin.x !== null) pin.turning = clamp(pin.turning + clamp(x - pin.x, -40, 40) * 0.09, -7, 7);
        if (open && !pin.open) {
          pin.lifting += 5;
          pin.turning -= 3;
        }
        pin.turning += (-70 * pin.turn - 6.5 * pin.turning) * dt;
        pin.turn = clamp(pin.turn + pin.turning * dt, -3, 1.1);
        pin.lifting += (-130 * pin.lift - 4.5 * pin.lifting) * dt;
        pin.lift = clamp(pin.lift + pin.lifting * dt, -0.22, 0.45);
      }
      pin.x = x;
      pin.open = open;
    }
    const count = Math.min(AT_ONCE, seen.length);
    for (let i = 0; i < count; i++) draw(...seen[(next + i) % seen.length], now);
    next = seen.length > AT_ONCE ? (next + count) % seen.length : 0;
  };
  request = requestAnimationFrame(frame);

  return {
    add(el, disc) {
      const canvas = el.querySelector<HTMLCanvasElement>('.loc__case');
      if (!canvas || pins.has(el)) return;
      const model = kit.make(disc);
      model.visible = false;
      scene.add(model);
      // It arrives turning, as in the list
      pins.set(el, { canvas, model, phase: pins.size * 1.9, x: null, open: el.classList.contains('is-open'), turn: still ? 0 : -2.2, turning: 0, lift: 0, lifting: 0 });
    },
    remove(el) {
      const pin = pins.get(el);
      if (!pin) return;
      scene.remove(pin.model);
      pins.delete(el);
    },
    dispose() {
      cancelAnimationFrame(request);
      kit.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };
}
