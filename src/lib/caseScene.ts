import * as THREE from 'three';
import { drawingPace } from '../utils/drawingPace';
import { CASE, cellSpot, stageSpot, type Spot } from '../utils/caseSpots';
import { createLogoLight } from './logoLight';

/**
 * "Meus discos" in 3D: the person's CDs in their acrylic cases, on black, with one soft light
 * behind the case in front. The view follows the phone's tilt (or the mouse) as if the screen
 * were a window. Loaded only when that screen opens: three.js is heavy.
 */
export interface CaseDisc {
  cover: string;
  back?: string;
  /** Used while the cover loads, or if it does not */
  tint: string;
}

export interface CaseSceneOptions {
  start: number;
  /** Turn the case once as it arrives */
  intro: boolean;
  /** The discs stand in rows, each in its element, instead of passing by */
  cells?: HTMLElement[];
  /** How strong the music's lows are now, 0 to 1 */
  bass: () => number;
  /** Another disc came to the front */
  onFront: (index: number) => void;
  /** True while the discs are between one and the next */
  onAway: (away: boolean) => void;
  /** The first case can be seen, with its cover on */
  onReady: () => void;
  /** Touching the case in front does this, instead of turning it */
  onOpen?: (index: number) => void;
}

export interface CaseScene {
  goTo: (index: number) => void;
  /** Turns the case in front once, back to its cover */
  spin: () => void;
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
/** How the person was holding the phone: the next scene goes on from here */
let held = { aimX: 0, aimY: 0, tiltX: 0, tiltY: 0, sensor: false, level: null as [x: number, y: number] | null };

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const smooth = (v: number) => {
  const t = clamp(v, 0, 1);
  return t * t * (3 - 2 * t);
};

/** A flat box with round corners and a bevelled edge, centred on its thickness */
function plate(w: number, h: number, depth: number, radius: number, bevel: number) {
  const x = w / 2 - bevel;
  const y = h / 2 - bevel;
  const r = Math.max(0.001, radius - bevel);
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
    depth: depth - 2 * bevel,
    bevelSize: bevel,
    bevelThickness: bevel,
    bevelSegments: 3,
    curveSegments: 6,
  }).translate(0, 0, bevel - depth / 2);
}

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
  scene.add(sun);

  /* ---- The cases ---- */
  const geometry = {
    tray: plate(1.41, 1.24, 0.05, 0.02, 0.006),
    glass: plate(CASE.w, CASE.h, 0.032, 0.02, 0.009),
    // The lid reaches the tray: with a gap between them its edge would float on the black
    lid: plate(CASE.w, CASE.h, 0.054, 0.02, 0.009),
    cover: new THREE.PlaneGeometry(1.205, 1.205),
    back: new THREE.PlaneGeometry(1.37, 1.19),
    well: new THREE.CircleGeometry(0.61, 64),
    hub: new THREE.CylinderGeometry(0.07, 0.075, 0.012, 32).rotateX(Math.PI / 2),
    rib: new THREE.BoxGeometry(0.011, 1.2, 0.012),
    halo: new THREE.PlaneGeometry(1, 1),
  };
  const material = {
    tray: new THREE.MeshStandardMaterial({ color: 0x1b1d22, roughness: 0.75 }),
    well: new THREE.MeshStandardMaterial({ color: 0x0d0e10, roughness: 0.3 }),
    // Clear plastic: a black surface added over the picture leaves only its reflections
    glass: new THREE.MeshStandardMaterial({
      color: 0,
      roughness: 0.06,
      envMapIntensity: 0.55,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  };
  const logoLight = createLogoLight(stage, scene, material.glass, CASE, options.cells !== undefined);
  const mesh = (g: THREE.BufferGeometry, m: THREE.Material, x = 0, y = 0, z = 0) => {
    const o = new THREE.Mesh(g, m);
    o.position.set(x, y, z);
    return o;
  };
  const lights = discs.map((d) => new THREE.Color(d.tint));
  const loader = new THREE.TextureLoader();
  const pictures = new Map<string, THREE.MeshStandardMaterial>();
  const printed = (url: string, tint: string) => {
    let paper = pictures.get(url);
    if (!paper) {
      const made = (paper = new THREE.MeshStandardMaterial({ color: tint, roughness: 0.92 }));
      pictures.set(url, made);
      const seenNow = () => {
        if (url !== discs[options.start]?.cover) return;
        arrived = true;
        options.onReady();
      };
      loader.load(url, (picture) => {
        picture.colorSpace = THREE.SRGBColorSpace;
        picture.anisotropy = 8;
        made.map = picture;
        made.color.set(0xffffff);
        made.needsUpdate = true;
        const light = lightOf(picture.image);
        if (light) discs.forEach((d, i) => d.cover === url && lights[i].copy(light));
        seenNow();
      }, undefined, seenNow);
    }
    return paper;
  };
  /** The first case can be seen: its arrival waits for this */
  let arrived = false;
  const cases: (THREE.Group | undefined)[] = [];
  /** Built when it first comes near, so a large collection does not load every cover at once */
  const caseAt = (i: number) => {
    if (cases[i]) return cases[i];
    const { cover, back, tint } = discs[i];
    const o = new THREE.Group();
    o.add(
      mesh(geometry.tray, material.tray, 0, 0, -0.022),
      mesh(geometry.well, material.well, 0.07, 0, 0.0035),
      mesh(geometry.hub, material.tray, 0.07, 0, 0.009),
      ...Array.from({ length: 5 }, (_, n) => mesh(geometry.rib, material.tray, -0.675 + n * 0.022, 0, 0.004)),
      mesh(geometry.cover, printed(cover, tint), 0.09, 0, 0.024),
      mesh(geometry.lid, material.glass, 0, 0, 0.027),
      mesh(geometry.glass, material.glass, 0, 0, -0.052)
    );
    const behind = mesh(geometry.back, back ? printed(back, tint) : material.tray, 0.01, 0, -0.049);
    behind.rotation.y = Math.PI;
    o.add(behind);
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

  /* ---- The window ---- */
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
    const height = stage.clientHeight;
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
    size = inScene((spots[0] ?? stageSpot(width, height)).w) / CASE.w;
  };
  /** The frame stays glued to the edges while the eye moves: a window, not a picture */
  const look = (x: number, y: number) => {
    const near = 0.1;
    const k = near / EYE;
    camera.position.set(x, y, EYE);
    camera.projectionMatrix.makePerspective((-half - x) * k, (half - x) * k, (tall - y) * k, (-tall - y) * k, near, 40);
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
    camera.updateMatrixWorld();
  };

  /* ---- The hand: pull sideways to pass the discs, touch to turn the case ---- */
  const last = discs.length - 1;
  const listening = new AbortController();
  /** Goes on after the screen closed, while the case slides to the next one */
  const feeling = new AbortController();
  const pad = stage.parentElement ?? stage;
  const on = <T extends Event>(target: EventTarget, name: string, act: (e: T) => void, passive = true) => {
    if (grid && target === pad && name !== 'click') return;
    target.addEventListener(name, act as EventListener, { signal: (target === window ? feeling : listening).signal, passive });
  };
  let front = clamp(options.start, 0, last);
  let position = front;
  let speed = 0;
  let goal = front;
  let turn = options.intro && !still ? -2.6 : 0;
  /** The only case left, when its screen closed */
  let alone: number | null = null;
  let turnTo = 0;
  let away = false;
  let grab: { x: number; from: number; last: number; time: number; rate: number; moved: boolean } | null = null;
  const goTo = (index: number) => {
    goal = clamp(index, 0, last);
  };
  const touch = () => {
    if (options.onOpen) options.onOpen(front);
    else turnTo += Math.PI;
  };

  on<PointerEvent>(pad, 'pointerdown', (e) => {
    if (e.button) return;
    grab = { x: e.clientX, from: position, last: e.clientX, time: e.timeStamp, rate: 0, moved: false };
    pad.setPointerCapture(e.pointerId);
  });
  on<PointerEvent>(pad, 'pointermove', (e) => {
    if (!grab) return;
    const by = e.clientX - grab.x;
    const step = Math.min(width * 0.62, 420);
    if (Math.abs(by) > 8) grab.moved = true;
    if (!grab.moved) return;
    let to = grab.from - by / step;
    // Past either end it gives only a little, like an elastic
    if (to < 0) to *= 0.3;
    if (to > last) to = last + (to - last) * 0.3;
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
    if (moved) {
      if (e.timeStamp - time > 90) speed = 0;
      goTo(Math.round(position + speed * 0.2));
      return;
    }
    if (e.type !== 'pointerup') return;
    const box = stage.getBoundingClientRect();
    const x = (((e.clientX - box.left) / width) * 2 - 1) * half;
    const edge = ((CASE.w / 2) * size * EYE) / (EYE - DEPTH);
    if (Math.abs(x) > edge) goTo(goal + Math.sign(x));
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
      goTo(goal + Math.sign(pushed));
      pushed = 0;
    },
    false
  );
  on<KeyboardEvent>(
    pad,
    'keydown',
    (e) => {
      const by = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
      if (by) goTo(goal + by);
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
  const pace = drawingPace();
  let framed = before;
  /** The arrival, with its light, is never saved on */
  const settled = before + 2000;
  /** Nothing moves but the slow drift: no hand, no turn, no music, no scrolling */
  const calm = (now: number, scrolled: boolean) =>
    now > settled && arrived && alone === null && !grab && !scrolled && bass < 0.01 && options.bass() < 0.01 &&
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
    const near = clamp(Math.round(position), 0, last);
    if (near !== front && !grid) {
      front = near;
      turnTo = 0;
      options.onFront(near);
    }
    if (!grid && alone === null && Math.abs(position - near) > 0.22 !== away) options.onAway((away = !away));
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
    discs.forEach((_, i) => {
      if (alone !== null && i !== alone) {
        if (cases[i]) cases[i].visible = false;
        return;
      }
      if (grid) {
        const o = caseAt(i);
        const { x, y } = spots[i];
        o.visible = true;
        o.position.set(inScene(x - width / 2), inScene(tall * unit - y), DEPTH);
        o.rotation.set(camera.position.y * 0.55, turn - camera.position.x * 0.75, 0);
        o.scale.setScalar(size);
        return;
      }
      const offset = i - position;
      const far = Math.abs(offset);
      if (far >= 4.5) {
        if (cases[i]) cases[i].visible = false;
        return;
      }
      const o = caseAt(i);
      const side = smooth(far);
      const past = Math.max(0, far - 1);
      const way = Math.sign(offset);
      o.visible = true;
      o.position.set(way * (side * 1.14 + past * 0.42) * size, 0, DEPTH - side * 0.75 * size - past * 0.12);
      o.rotation.set(camera.position.y * 0.55, -way * side * 1.05 - camera.position.x * 0.75 + (i === near ? turn : 0), 0);
      o.scale.setScalar(size);
    });
    if (lit && arrived) logoLight.update(camera.position.y * 0.55, -camera.position.x * 0.75, grid && alone !== null ? spots[alone] : undefined);
    bass += (options.bass() - bass) * Math.min(1, dt * 14);
    haloMaterial.color.lerp(lights[near], still ? 1 : Math.min(1, dt * 5));
    haloMaterial.opacity = 0.1 + bass * bass * 0.5;
    halo.scale.set(size * 2.9, size * 2.7, 1).multiplyScalar(1 + bass * 0.12);
    renderer.render(scene, camera);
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
    spin: () => {
      if (!still) turn = -2.6;
      turnTo = 0;
    },
    ready: () => arrived,
    box: () => box,
    spot: (index) => spots[index] ?? stageSpot(width, stage.clientHeight),
    leave: (index) => {
      listening.abort();
      grab = null;
      alone = index;
      if (!grid) goal = index;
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
      cancelAnimationFrame(request);
      listening.abort();
      feeling.abort();
      if (lit) logoLight.dispose();
      resize.disconnect();
      view.disconnect();
      Object.values(geometry).forEach((g) => g.dispose());
      room.traverse((o) => {
        if (!(o instanceof THREE.Mesh)) return;
        o.geometry.dispose();
        o.material.dispose();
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
