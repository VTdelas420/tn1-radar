import * as THREE from 'three';
import { agePaper } from './agedPaper';
import { drawingPace } from '../utils/drawingPace';
import { FARTHEST, rowPlace, stepsTo } from '../utils/caseRow';
import { CASE, cellSpot, stageSpot, type Spot } from '../utils/caseSpots';
import { caseGeometry, clearPlastic } from './clearCase';
import { discPicture, sendPicture } from './discPictures';
import { createLogoLight } from './logoLight';
import { markPicture, noMarks } from './markPicture';
import { cloudAfter, type Wear } from '../utils/caseMarks';
import { readSticker, sealer } from './seal';
import { unwrapping } from './unwrap';
import { createWater, isRippling, type WaterState } from './water';

/**
 * The discs in 3D: the CDs in their acrylic cases, on black, with one soft light
 * behind the case in front. The view follows the phone's tilt (or the mouse) as if the screen
 * were a window. Loaded only when that screen opens: three.js is heavy.
 */
export interface CaseDisc {
  cover: string;
  back?: string;
  /** Used while the cover loads, or if it does not */
  tint: string;
  /** The person's own case, marked by use; the others are new */
  wear?: Wear;
  /** Still in its plastic, as it is sold */
  sealed?: boolean;
  /** It has just become the person's: the plastic is there for them to take off */
  wrapped?: boolean;
  /** The shop's sticker on it: title, artist and price */
  sticker?: string[];
}

export interface CaseSceneOptions {
  start: number;
  /** Turn the case once as it arrives */
  intro: boolean;
  /** The discs stand in rows, each in its element, instead of passing by */
  cells?: HTMLElement[];
  /** The list: each place has a disc, or the ones that take turns in it, and the places go around with no end (caseRow.ts). Without it, each disc has its own, from the first to the last */
  places?: number[][];
  /** The case in front stands over water that hears the music; without it there is only the black */
  water?: () => WaterState;
  /** Another disc came to the front */
  onFront: (index: number) => void;
  /** True while the discs are between one and the next */
  onAway: (away: boolean) => void;
  /** The first case can be seen, with its cover on */
  onReady: () => void;
  /** The person turned the case in front */
  onTurn?: (index: number) => void;
  /** Touching the case in front does this, instead of turning it */
  onOpen?: (index: number) => void;
  /** The plastic of the wrapped one came off */
  onUnwrapped?: () => void;
}

export interface CaseScene {
  goTo: (index: number) => void;
  /** Another price on the sticker */
  relabel: (index: number, sticker: string[]) => void;
  /** The plastic comes off by itself */
  unwrap: () => void;
  /** The first case could already be seen */
  ready: () => boolean;
  /** Where the scene was on the screen in the last frame, before the page began to change */
  box: () => DOMRect;
  /** Where a case stands, in pixels from the corner of the scene */
  spot: (index: number) => Spot;
  /** Its screen closed: only this case stays, showing its cover, and the hand no longer moves it */
  leave: (index: number) => void;
  /** It will be shown this many times larger: draw it with as many more pixels */
  sharpen: (grown: number) => void;
  /** Puts out the light from the logo */
  dim: () => void;
  dispose: () => void;
}

/** Distance from the eye to the window, and how far behind the window the case stands */
const EYE = 2.5;
const DEPTH = -0.35;
/** How much smaller things look that far behind the window */
const AWAY = EYE / (EYE - DEPTH);
/** How much of the light the paper takes: with all of it, white art burns and its letters are lost */
const PAPER = 0.45;
/** The corners a case stands on, a hair under it, so its lower border is mirrored too */
const FEET = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, z]) => new THREE.Vector3((x * CASE.w) / 2, -CASE.h / 2 - 0.004, z * 0.05));
/** The two sides of its paper (clearCase.ts): the booklet, seen from the front, and the back cover, seen from behind */
const BOOKLET = [-0.552, 0.648].map((x) => new THREE.Vector3(x, 0, 0.035));
const INLAY = [-0.69, 0.69].map((x) => new THREE.Vector3(x, 0, -0.038));
/** How the person was holding the phone: the next scene goes on from here */
let held = { aimX: 0, aimY: 0, tiltX: 0, tiltY: 0, sensor: false, level: null as [x: number, y: number] | null };

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const smooth = (v: number) => {
  const t = clamp(v, 0, 1);
  return t * t * (3 - 2 * t);
};

/** The lamps the plastic reflects; never seen directly */
function lamps() {
  const room = new THREE.Scene();
  const lamp = (w: number, h: number, x: number, y: number, z: number, light: number) => {
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(w, h),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(light, light, light), side: THREE.DoubleSide })
    );
    m.position.set(x, y, z);
    m.lookAt(0, 0, 0);
    room.add(m);
  };
  room.add(
    new THREE.Mesh(new THREE.SphereGeometry(20, 24, 16), new THREE.MeshBasicMaterial({ color: 0x0b0d14, side: THREE.BackSide }))
  );
  lamp(9, 3, 0, 9, 3, 2.7);
  lamp(1.6, 9, -10, 3, 3, 1.8);
  lamp(1.2, 7, 10, 2, 1, 1.5);
  lamp(14, 4, 0, -8, 7, 0.4);
  return room;
}

/** The cover's own colour, made bright enough to be a light; null when the picture cannot be read */
function lightOf(image: CanvasImageSource): THREE.Color | null {
  try {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 8;
    const pen = canvas.getContext('2d', { willReadFrequently: true })!;
    pen.drawImage(image, 0, 0, 8, 8);
    const { data } = pen.getImageData(0, 0, 8, 8);
    const sum = [0, 0, 0];
    data.forEach((v, i) => i % 4 < 3 && (sum[i % 4] += v));
    const [r, g, b] = sum.map((v) => v / 64 / 255);
    const colour = new THREE.Color().setRGB(r, g, b, THREE.SRGBColorSpace);
    const { h, s } = colour.getHSL({ h: 0, s: 0, l: 0 }, THREE.SRGBColorSpace);
    // A greyish cover still gives a light with some colour in it
    return colour.setHSL(h, s > 0.03 ? Math.max(s, 0.35) : s, 0.6, THREE.SRGBColorSpace);
  } catch {
    return null;
  }
}

/** Throws when the device has no WebGL. */
export function createCaseScene(stage: HTMLElement, discs: CaseDisc[], options: CaseSceneOptions): CaseScene {
  const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setClearColor(0x000000, 0);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  stage.append(renderer.domElement);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 40);
  const pmrem = new THREE.PMREMGenerator(renderer);
  const room = lamps();
  scene.environment = pmrem.fromScene(room, 0.015).texture;
  pmrem.dispose();
  const sun = new THREE.DirectionalLight(0xffffff, 0.55);
  sun.position.set(-1.5, 3, 4);
  sun.layers.enableAll();
  scene.add(sun);

  /* ---- The cases ---- */
  /** In rows each case has its own element, and nothing passes */
  const places = options.cells ? [] : (options.places ?? discs.map((_, i) => [i]));
  /** Two would be on both sides of each other */
  const endless = options.places !== undefined && places.length > 2;
  const geometry = {
    ...caseGeometry(),
    halo: new THREE.PlaneGeometry(1, 1),
    /** Hides a case little by little: black, a hair larger than it */
    veil: new THREE.BoxGeometry(CASE.w + 0.02, CASE.h + 0.02, 0.125),
  };
  const material = {
    /** The other side of the cover, for a disc with no back cover */
    blank: new THREE.MeshStandardMaterial({ color: 0x1b1d22, roughness: 0.9 }),
  };
  const logoLight = createLogoLight(stage, scene, CASE, options.cells !== undefined, () => below);
  const mesh = (g: THREE.BufferGeometry, m: THREE.Material, x = 0, y = 0, z = 0) => {
    const o = new THREE.Mesh(g, m);
    o.position.set(x, y, z);
    return o;
  };
  /** The marks are only a picture on the acrylic: every case is drawn by the same program */
  const noMark = noMarks();
  const glasses = new Map<THREE.Texture, THREE.Material>();
  const acrylic = (wear?: Wear) => {
    const marks = (wear && markPicture(wear)) || noMark;
    let glass = glasses.get(marks);
    if (!glass) {
      const made = (glass = clearPlastic());
      logoLight.dress(made, marks, wear ? cloudAfter(wear.hours) : 0);
      glasses.set(marks, made);
    }
    return glass;
  };
  const lights = discs.map((d) => new THREE.Color(d.tint));
  const pictures = new Map<string, THREE.MeshStandardMaterial>();
  const printed = (url: string, tint: string, wear?: Wear, isBooklet = false) => {
    let paper = pictures.get(url);
    if (!paper) {
      const made = (paper = new THREE.MeshStandardMaterial({ color: tint, roughness: 0.92 }));
      if (wear) agePaper(made, wear, isBooklet);
      pictures.set(url, made);
      const seenNow = () => {
        if (url !== discs[options.start]?.cover) return;
        arrived = true;
        options.onReady();
      };
      discPicture(url).then((picture) => {
        if (gone) return picture.dispose();
        sendPicture(renderer, picture);
        made.map = picture;
        made.color.setScalar(PAPER);
        made.needsUpdate = true;
        const light = lightOf(picture.image);
        if (light) discs.forEach((d, i) => d.cover === url && lights[i].copy(light));
        if (seal) {
          readSticker(url, picture.image);
          discs.forEach((d, i) => d.cover === url && stickers[i]?.write());
        }
        seenNow();
      }, seenNow);
    }
    return paper;
  };
  /** The screen closed: covers still coming have nowhere to go */
  let gone = false;
  /** The first case can be seen: its arrival waits for this */
  let arrived = false;
  const cases: (THREE.Group | undefined)[] = [];
  const veils: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>[] = [];
  const stickers: (ReturnType<ReturnType<typeof sealer>['label']> | undefined)[] = [];
  const seal = discs.some((d) => d.sealed) ? sealer() : undefined;
  /** While one is wrapped it is alone, and the hand pulls its tape instead of passing the discs */
  const wrapped = still ? -1 : discs.findIndex((d) => d.wrapped);
  let plastic = wrapped < 0 ? undefined : unwrapping(discs[wrapped].cover);
  let isTold = false;
  /** How much the others are seen again */
  let company = plastic ? 0 : 1;
  const tellUnwrapped = () => {
    if (isTold) return;
    isTold = true;
    options.onUnwrapped?.();
  };
  const endPlastic = () => {
    if (!plastic) return;
    cases[wrapped]?.remove(...plastic.parts);
    plastic.dispose();
    plastic = undefined;
    company = 1;
    tellUnwrapped();
  };
  /** Built when it first comes near, so a large collection does not load every cover at once */
  const caseAt = (i: number) => {
    if (cases[i]) return cases[i];
    const { cover, back, tint, wear, sealed: isSealed, sticker } = discs[i];
    const o = new THREE.Group();
    o.add(
      mesh(geometry.cover, printed(cover, tint, wear, true)),
      back ? mesh(geometry.back, printed(back, tint, wear)) : mesh(geometry.blank, material.blank),
      mesh(geometry.plastic, acrylic(wear))
    );
    if (seal && isSealed) o.add(seal.wrap(cover));
    if (seal && isSealed && sticker) o.add((stickers[i] = seal.label(cover, sticker)));
    if (plastic && i === wrapped) o.add(...plastic.parts);
    if (!options.cells) {
      veils[i] = new THREE.Mesh(geometry.veil, new THREE.MeshBasicMaterial({ color: 0, transparent: true, depthWrite: false }));
      o.add(veils[i]);
    }
    scene.add(o);
    return (cases[i] = o);
  };

  /* ---- One soft light behind the case: all that the music moves here ---- */
  const glow = document.createElement('canvas');
  glow.width = glow.height = 256;
  const pen = glow.getContext('2d')!;
  const fade = pen.createRadialGradient(128, 128, 0, 128, 128, 128);
  for (let i = 0; i <= 12; i++) fade.addColorStop(i / 12, `rgba(255,255,255,${(Math.cos(((i / 12) * Math.PI) / 2) ** 2.4).toFixed(3)})`);
  pen.fillStyle = fade;
  pen.fillRect(0, 0, 256, 256);
  const haloMaterial = new THREE.MeshBasicMaterial({
    map: new THREE.CanvasTexture(glow),
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const halo = mesh(geometry.halo, haloMaterial, 0, 0, -1.1);
  halo.visible = !options.cells;
  scene.add(halo);

  /** With water, the plastic of the case in front (and all that goes over its paper) is drawn after the rest: the water mirrors what is seen through it apart */
  const APART = 1;
  let lead: THREE.Object3D | undefined;
  const layerOf = (o: THREE.Object3D | undefined, layer: number) =>
    o?.children.slice(2).forEach((part) => part.traverse((p) => p.layers.set(layer)));

  /* ---- The window ---- */
  const water = options.water && createWater(renderer, options.water, still);
  const corner = new THREE.Vector3();
  /** How far the drawing goes on under the window, for the water */
  let below = 0;
  const grid = options.cells;
  let width = 1;
  /** Half the window, in the scene's units, and one unit in pixels */
  let half = 1;
  let tall = 1;
  let unit = 1;
  let size = 1;
  let sharper = 1;
  /** Less than 1 on a graphics card that cannot keep up */
  let sharp = 1;
  /** In rows: each case's place, on the screen and in the scene */
  let spots: Spot[] = [];
  const inScene = (w: number) => w / unit / AWAY;
  const measure = () => {
    if (!stage.clientWidth || !stage.clientHeight) return;
    width = stage.clientWidth;
    if (water && alone === null) below = Math.max(0, stage.clientHeight - (stage.parentElement?.clientHeight ?? 0));
    const height = stage.clientHeight - below;
    // In rows, the eye stands far enough to see the last ones almost from the front
    unit = (grid ? Math.max(width, height) : height) / 2;
    half = width / 2 / unit;
    tall = height / 2 / unit;
    renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1) * sharper * sharp);
    renderer.setSize(width, stage.clientHeight, false);
    if (grid && alone === null) {
      const corner = stage.getBoundingClientRect();
      spots = grid.map((cell) => cellSpot(cell.getBoundingClientRect(), corner));
    }
    const { y, w } = spots[0] ?? stageSpot(width, height);
    size = inScene(w) / CASE.w;
    const high = (w * CASE.h) / CASE.w;
    if (below) water?.size(width, below + height, y + high / 2, renderer.getPixelRatio());
  };
  /** The frame stays glued to the edges while the eye moves: a window, not a picture. It goes on down to the end of the water, or the light behind the case would be cut there */
  const look = (x: number, y: number) => {
    const near = 0.1;
    const k = near / EYE;
    camera.position.set(x, y, EYE);
    camera.projectionMatrix.makePerspective((-half - x) * k, (half - x) * k, (tall - y) * k, (-tall - below / unit - y) * k, near, 40);
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
    camera.updateMatrixWorld();
  };

  /* ---- The hand: pull sideways to pass the discs, touch to turn the case ---- */
  const listening = new AbortController();
  /** Goes on after the screen closed, while the case slides to the next one */
  const feeling = new AbortController();
  const pad = stage.parentElement ?? stage;
  const on = <T extends Event>(target: EventTarget, name: string, act: (e: T) => void, passive = true) => {
    if (grid && target === pad && name !== 'click') return;
    target.addEventListener(name, act as EventListener, { signal: (target === window ? feeling : listening).signal, passive });
  };
  let front = clamp(options.start, 0, discs.length - 1);
  /** The disc each place shows, and one of theirs on its way to the front: `back` is how far into the dark it is */
  const shown = places.map((group) => (group.includes(front) ? front : group[0]));
  let swap: { place: number; to?: number; back: number } | null = null;
  const around = (n: number) => ((n % shown.length) + shown.length) % shown.length;
  const last = places.length - 1;
  let position = Math.max(0, places.findIndex((group) => group.includes(front)));
  let speed = 0;
  let goal = position;
  let turn = options.intro && !still ? -2.6 : 0;
  /** The only case left, when its screen closed */
  let alone: number | null = null;
  let turnTo = 0;
  let away = false;
  let grab: { x: number; from: number; last: number; time: number; rate: number; moved: boolean } | null = null;
  const pass = (to: number) => {
    if (plastic) return;
    goal = endless ? to : clamp(to, 0, last);
  };
  const goTo = (index: number) => {
    const place = places.findIndex((group) => group.includes(index));
    if (place < 0 || swap) return;
    if (index !== wrapped) endPlastic();
    if (shown[place] !== index) {
      if (still || place !== around(goal)) shown[place] = index;
      else {
        swap = { place, to: index, back: 0 };
        caseAt(index).visible = false;
      }
    }
    pass(endless ? goal + Math.round(stepsTo(place, goal, places.length)) : place);
  };
  const touch = () => {
    if (plastic) plastic.open();
    else if (options.onOpen) {
      // A touch that only stops the cases does not open one
      if (!away) options.onOpen(front);
    } else {
      turnTo += Math.PI;
      options.onTurn?.(front);
    }
  };

  on<PointerEvent>(pad, 'pointerdown', (e) => {
    if (e.button) return;
    grab = { x: e.clientX, from: position, last: e.clientX, time: e.timeStamp, rate: 0, moved: false };
    pad.setPointerCapture(e.pointerId);
  });
  on<PointerEvent>(pad, 'pointermove', (e) => {
    if (!grab) return;
    if (plastic) {
      // A little less than the whole case is enough: the thumb does not reach both sides
      plastic.pull(((e.clientX - grab.last) / (CASE.w * size * unit * AWAY)) * 1.25);
      grab.last = e.clientX;
      return;
    }
    const by = e.clientX - grab.x;
    const step = Math.min(width * 0.62, 420);
    if (Math.abs(by) > 8) grab.moved = true;
    if (!grab.moved) return;
    let to = grab.from - by / step;
    // Past either end it gives only a little, like an elastic; the list has no ends
    if (!endless) to = to < 0 ? to * 0.3 : to > last ? last + (to - last) * 0.3 : to;
    const dt = (e.timeStamp - grab.time) / 1000;
    if (dt > 0) grab.rate = grab.rate * 0.5 - ((e.clientX - grab.last) / step / dt) * 0.5;
    position = to;
    speed = clamp(grab.rate, -14, 14);
    grab.last = e.clientX;
    grab.time = e.timeStamp;
  });
  const letGo = (e: PointerEvent) => {
    if (!grab) return;
    const { moved, time } = grab;
    grab = null;
    if (plastic) return plastic.letGo();
    if (moved) {
      if (e.timeStamp - time > 90) speed = 0;
      pass(Math.round(position + speed * 0.2));
      return;
    }
    if (e.type !== 'pointerup') return;
    const box = stage.getBoundingClientRect();
    const x = (((e.clientX - box.left) / width) * 2 - 1) * half;
    const edge = ((CASE.w / 2) * size * EYE) / (EYE - DEPTH);
    if (Math.abs(x) > edge) pass(goal + Math.sign(x));
    else touch();
  };
  on(pad, 'pointerup', letGo);
  on(pad, 'pointercancel', letGo);
  let pushed = 0;
  let pushedAt = 0;
  on<WheelEvent>(
    pad,
    'wheel',
    (e) => {
      if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
      e.preventDefault();
      if (e.timeStamp - pushedAt > 200) pushed = 0;
      pushedAt = e.timeStamp;
      pushed += e.deltaX;
      if (Math.abs(pushed) < 60) return;
      pass(goal + Math.sign(pushed));
      pushed = 0;
    },
    false
  );
  on<KeyboardEvent>(
    pad,
    'keydown',
    (e) => {
      const by = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
      if (by) pass(goal + by);
      else if (e.key === 'Enter' || e.key === ' ') touch();
      else return;
      e.preventDefault();
    },
    false
  );

  /* ---- The movement: the mouse, or the phone's tilt ---- */
  let { aimX, aimY, tiltX, tiltY, sensor, level } = held;
  on<PointerEvent>(window, 'pointermove', (e) => {
    if (e.pointerType !== 'mouse' || sensor) return;
    aimX = (e.clientX / window.innerWidth) * 2 - 1;
    aimY = (e.clientY / window.innerHeight) * 2 - 1;
  });
  on<DeviceOrientationEvent>(window, 'deviceorientation', (e) => {
    if (e.gamma === null || e.beta === null || still) return;
    const angle = window.screen.orientation?.angle ?? 0;
    const [x, y] = angle === 90 ? [e.beta, -e.gamma] : angle === 270 ? [-e.beta, e.gamma] : [e.gamma, e.beta];
    sensor = true;
    // However the phone is held becomes "level" after a few seconds
    if (!level || Math.abs(x - level[0]) > 60 || Math.abs(y - level[1]) > 60) level = [x, y];
    level = [level[0] + (x - level[0]) * 0.006, level[1] + (y - level[1]) * 0.006];
    aimX = clamp((x - level[0]) / 20, -1, 1);
    aimY = clamp((y - level[1]) / 20, -1, 1);
  });
  // iPhones only tell their tilt after asking, and only right after a tap
  const tilt = window.DeviceOrientationEvent as unknown as { requestPermission?: () => Promise<string> } | undefined;
  if (tilt?.requestPermission && !still) {
    let asked = false;
    on(pad, 'click', () => {
      if (asked) return;
      asked = true;
      tilt.requestPermission?.().catch(() => {});
    });
  }

  /* ---- Every frame ---- */
  let request = 0;
  let before = performance.now();
  let seen = true;
  let bass = 0;
  let lit = true;
  let box = stage.getBoundingClientRect();
  // Never fewer pixels than the page has, whenever the screen has them to spare: under that the covers are a blur
  const pace = drawingPace(clamp(1 / Math.min(2, window.devicePixelRatio || 1), 0.64, 0.8));
  let framed = before;
  /** The arrival, with its light, is never saved on */
  const settled = before + 2000;
  /** Nothing moves but the slow drift: no hand, no turn, no music, no scrolling */
  const calm = (now: number, scrolled: boolean) =>
    now > settled && arrived && alone === null && !grab && !swap && !plastic?.isMoving() && !scrolled && bass < 0.01 && !(options.water && isRippling(options.water(), now)) &&
    Math.abs(goal - position) + Math.abs(speed) < 0.002 &&
    Math.abs(turnTo - turn) < 0.002 &&
    Math.abs(aimX - tiltX) + Math.abs(aimY - tiltY) < 0.004;
  /** Several cases turning together move less than one alone */
  let sway = grid ? 0.6 : 1;
  const frame = (now: number) => {
    cancelAnimationFrame(request);
    request = requestAnimationFrame(frame);
    const { top } = box;
    box = stage.getBoundingClientRect();
    const gap = now - framed;
    framed = now;
    if (!seen) return;
    if (now > settled && alone === null) {
      const next = pace(gap);
      if (next !== undefined) {
        sharp = next;
        measure();
      }
    }
    // Half the frames are enough for the drift, and leave the graphics card free
    if (now - before < 30 && calm(now, box.top !== top)) return;
    const dt = Math.min((now - before) / 1000, 0.05);
    before = now;
    if (alone !== null) sway += (1 - sway) * Math.min(1, dt * 7);
    if (!grab?.moved) {
      speed += ((goal - position) * 95 - speed * 16) * dt;
      position += speed * dt;
      if (still) {
        position = goal;
        speed = 0;
      }
    }
    if (swap) {
      const { place, to } = swap;
      swap.back = clamp(swap.back + dt / (to === undefined ? -0.6 : 0.4), 0, 1);
      if (to !== undefined && swap.back === 1) {
        cases[shown[place]]!.visible = false;
        shown[place] = to;
        swap.to = undefined;
      } else if (to === undefined && swap.back === 0) swap = null;
    }
    if (plastic) {
      const left = plastic.move(dt, now);
      company = smooth((left - 0.45) / 0.55);
      if (left > 0.3) tellUnwrapped();
      if (left === 1) endPlastic();
    }
    const near = endless ? Math.round(position) : clamp(Math.round(position), 0, last);
    if (!grid && alone === null && shown[around(near)] !== front) {
      front = shown[around(near)];
      turnTo = 0;
      options.onFront(front);
    }
    if (!grid && alone === null && (Math.abs(position - near) > 0.22 || swap?.to !== undefined) !== away) options.onAway((away = !away));
    turn = still ? turnTo : turn + (turnTo - turn) * (1 - Math.exp(-5 * dt));
    tiltX += (aimX - tiltX) * Math.min(1, dt * 7);
    tiltY += (aimY - tiltY) * Math.min(1, dt * 7);
    held = { aimX, aimY, tiltX, tiltY, sensor, level };
    const drift = still || sensor ? 0 : 1;
    const way = sensor ? -1 : 1;
    look(
      (clamp(tiltX * way, -1, 1) * 0.37 + Math.sin(now / 2600) * 0.045 * drift) * sway,
      (-tiltY * way * 0.34 + Math.cos(now / 3300) * 0.04 * drift) * sway
    );
    if (grid) discs.forEach((_, i) => {
      if (alone !== null && i !== alone) {
        if (cases[i]) cases[i].visible = false;
        return;
      }
      const o = caseAt(i);
      const { x, y } = spots[i];
      o.visible = true;
      o.position.set(inScene(x - width / 2), inScene(tall * unit - y), DEPTH);
      o.rotation.set(camera.position.y * 0.55, turn - camera.position.x * 0.75, 0);
      o.scale.setScalar(size);
    });
    places.forEach((group, i) => {
      const steps = endless ? stepsTo(i, position, places.length) : i - position;
      const place = rowPlace(steps, endless ? places.length : undefined);
      const back = swap?.place === i ? smooth(swap.back) : 0;
      const light = place.light * (1 - back) * (shown[i] === wrapped ? 1 : company);
      const hidden = light < 0.01 || Math.abs(steps) >= FARTHEST || (alone !== null && alone !== shown[i]);
      group.forEach((disc) => {
        if (cases[disc] && (hidden || disc !== shown[i])) cases[disc].visible = false;
      });
      if (hidden) {
        // The others wait with their covers on
        if (plastic && place.light > 0.01) caseAt(shown[i]).visible = false;
        return;
      }
      const o = caseAt(shown[i]);
      o.visible = true;
      o.position.set(place.x * size, 0, DEPTH - (place.back + back * 1.1) * size - place.beyond);
      o.rotation.set(camera.position.y * 0.55, place.turn - camera.position.x * 0.75 + (i === around(near) ? turn : 0), 0);
      o.scale.setScalar(size);
      // From the farthest to the nearest, each with its plastic, its sticker and then what darkens it
      const order = 1000 - Math.round(Math.abs(steps) * 20) * 6;
      o.children.forEach((part, n) => (part.renderOrder = order + n));
      const veil = veils[shown[i]];
      veil.visible = light < 0.995;
      veil.material.opacity = 1 - light;
    });
    if (lit && arrived) logoLight.update(camera.position.y * 0.55, -camera.position.x * 0.75, grid && alone !== null ? spots[alone] : undefined);
    bass += ((options.water?.().bass ?? 0) - bass) * Math.min(1, dt * 14);
    haloMaterial.color.lerp(lights[front], still ? 1 : Math.min(1, dt * 5));
    haloMaterial.opacity = 0.1 + bass * bass * 0.5;
    halo.scale.set(size * 2.9, size * 2.7, 1).multiplyScalar(1 + bass * 0.12);
    const wet = water && below && alone === null ? water : undefined;
    const next = wet && cases[front];
    if (next !== lead) {
      layerOf(lead, 0);
      layerOf((lead = next), APART);
    }
    renderer.render(scene, camera);
    if (wet) {
      wet.before();
      camera.layers.set(APART);
      renderer.autoClear = false;
      renderer.render(scene, camera);
      renderer.autoClear = true;
      camera.layers.set(0);
      const high = 2 * tall * unit + below;
      const standing = cases.flatMap((o) => {
        if (!o?.visible) return [];
        const seenAt = (p: THREE.Vector3) => corner.copy(p).applyMatrix4(o.matrixWorld).project(camera);
        const across = (sheet: THREE.Vector3[]) => sheet.map((p) => ((seenAt(p).x + 1) / 2) * width);
        const [left, right] = across(BOOKLET);
        const [from, to] = left < right ? [left, right] : across(INLAY).reverse();
        return {
          corners: FEET.flatMap((f) => {
            const { x, y } = seenAt(f);
            const over = corner.set(f.x, -f.y, f.z).applyMatrix4(o.matrixWorld).project(camera).y;
            return [((x + 1) / 2) * width, ((1 - y) / 2) * high, ((1 - over) / 2) * high];
          }),
          paper: [from, to] as [number, number],
          isFront: o === lead,
        };
      });
      wet.draw(now, dt, box, { x: width / 2, w: size * CASE.w * unit * AWAY }, standing);
    }
  };
  const resize = new ResizeObserver(measure);
  resize.observe(stage);
  const view = new IntersectionObserver(([entry]) => (seen = entry.isIntersecting));
  view.observe(stage);
  measure();
  haloMaterial.color.copy(lights[front]);
  request = requestAnimationFrame(frame);

  return {
    goTo,
    relabel: (index, sticker) => {
      discs[index].sticker = sticker;
      stickers[index]?.write(sticker);
    },
    unwrap: () => plastic?.open(),
    ready: () => arrived,
    box: () => box,
    spot: (index) => spots[index] ?? stageSpot(width, stage.clientHeight - below),
    leave: (index) => {
      listening.abort();
      grab = null;
      alone = index;
      if (!grid) goTo(index);
      turnTo = Math.round(turn / (2 * Math.PI)) * 2 * Math.PI;
      frame(performance.now());
    },
    sharpen: (grown) => {
      if (grown <= 1.05) return;
      sharper = Math.min(grown, 2600 / (width * renderer.getPixelRatio()));
      measure();
    },
    dim: () => {
      lit = false;
      logoLight.dispose(true);
    },
    dispose: () => {
      gone = true;
      cancelAnimationFrame(request);
      listening.abort();
      feeling.abort();
      if (lit) logoLight.dispose();
      resize.disconnect();
      water?.dispose();
      view.disconnect();
      Object.values(geometry).forEach((g) => g.dispose());
      veils.forEach((v) => v.material.dispose());
      seal?.dispose();
      plastic?.dispose();
      room.traverse((o) => {
        if (!(o instanceof THREE.Mesh)) return;
        o.geometry.dispose();
        o.material.dispose();
      });
      glasses.forEach((glass, marks) => {
        glass.dispose();
        marks.dispose();
      });
      [...Object.values(material), ...pictures.values(), haloMaterial].forEach((m) => {
        m.map?.dispose();
        m.dispose();
      });
      scene.environment?.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      renderer.domElement.remove();
    },
  };
}
