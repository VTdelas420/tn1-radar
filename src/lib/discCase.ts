import * as THREE from 'three';

/**
 * One jewel case, with its plastic, its light and its printed paper: the same object in the
 * shop, in the library and standing on the map. Loaded apart: three.js is heavy.
 */
export interface CaseDisc {
  /** None: an empty case, with the hub showing */
  cover?: string;
  back?: string;
  /** Used while the cover loads, or if it does not */
  tint: string;
  /** What is printed on the side */
  spine?: string;
}

/** A jewel case, in the same units as its geometry */
export const CASE = { w: 1.42, h: 1.25 };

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
  const lamp = (w: number, h: number, x: number, y: number, z: number, light: number, lean = 0) => {
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(w, h),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(light, light, light), side: THREE.DoubleSide })
    );
    m.position.set(x, y, z);
    m.lookAt(0, 0, 0);
    m.rotateZ(lean);
    room.add(m);
  };
  room.add(
    new THREE.Mesh(new THREE.SphereGeometry(20, 24, 16), new THREE.MeshBasicMaterial({ color: 0x0b0d14, side: THREE.BackSide }))
  );
  lamp(9, 3, 0, 9, 3, 9);
  lamp(1.6, 9, -10, 3, 3, 6);
  lamp(1.2, 7, 10, 2, 1, 5);
  lamp(1.6, 16, -4.6, 1, 10, 2.6, 0.45);
  lamp(0.4, 16, -2.4, 1, 10.5, 2.2, 0.45);
  lamp(14, 4, 0, -8, 7, 0.4);
  return room;
}

/** The printed strip on the side: the disc's art, darkened, under the names */
function spinePaper(text: string, art?: CanvasImageSource) {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 72;
  const pen = canvas.getContext('2d')!;
  pen.fillStyle = '#0d0f16';
  pen.fillRect(0, 0, 1024, 72);
  if (art) {
    pen.globalAlpha = 0.7;
    pen.drawImage(art, 0, 0, 1024, 72);
    pen.globalAlpha = 1;
  }
  pen.fillStyle = '#fff';
  pen.font = '700 44px Helvetica Neue, Helvetica, Arial, sans-serif';
  pen.textBaseline = 'middle';
  pen.fillText(text, 36, 38, 950);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

/** Lights the scene and builds cases for it. `onPicture` runs as each picture arrives, or fails (null). */
export function createCaseKit(renderer: THREE.WebGLRenderer, scene: THREE.Scene, onPicture?: (url: string, image: CanvasImageSource | null) => void) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  const room = lamps();
  scene.environment = pmrem.fromScene(room, 0.015).texture;
  pmrem.dispose();
  const sun = new THREE.DirectionalLight(0xffffff, 1.7);
  sun.position.set(-1.5, 3, 4);
  scene.add(sun);

  const geometry = {
    tray: plate(1.41, 1.24, 0.05, 0.02, 0.006),
    glass: plate(CASE.w, CASE.h, 0.032, 0.02, 0.009),
    cover: new THREE.PlaneGeometry(1.205, 1.205),
    back: new THREE.PlaneGeometry(1.37, 1.19),
    well: new THREE.CircleGeometry(0.61, 64),
    hub: new THREE.CylinderGeometry(0.07, 0.075, 0.012, 32).rotateX(Math.PI / 2),
    spine: new THREE.PlaneGeometry(1.2, 0.086).rotateZ(-Math.PI / 2).rotateY(-Math.PI / 2),
    rib: new THREE.BoxGeometry(0.008, 1.2, 0.012),
  };
  const material = {
    tray: new THREE.MeshStandardMaterial({ color: 0x1b1d22, roughness: 0.4 }),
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
  const mesh = (g: THREE.BufferGeometry, m: THREE.Material, x = 0, y = 0, z = 0) => {
    const o = new THREE.Mesh(g, m);
    o.position.set(x, y, z);
    return o;
  };
  const loader = new THREE.TextureLoader();
  const pictures = new Map<string, THREE.MeshStandardMaterial>();
  const spines = new Map<string, THREE.MeshStandardMaterial>();
  const printed = (url: string, tint: string, roughness: number, spine?: THREE.MeshStandardMaterial, text = '') => {
    let paper = pictures.get(url);
    if (!paper) {
      const made = (paper = new THREE.MeshStandardMaterial({ color: tint, roughness }));
      pictures.set(url, made);
      loader.load(url, (picture) => {
        picture.colorSpace = THREE.SRGBColorSpace;
        picture.anisotropy = 8;
        made.map = picture;
        made.color.set(0xffffff);
        made.needsUpdate = true;
        if (spine) {
          spine.map?.dispose();
          spine.map = spinePaper(text, picture.image);
        }
        onPicture?.(url, picture.image);
      }, undefined, () => onPicture?.(url, null));
    }
    return paper;
  };

  return {
    make({ cover, back, tint, spine }: CaseDisc) {
      const o = new THREE.Group();
      o.add(
        mesh(geometry.tray, material.tray, 0, 0, -0.022),
        mesh(geometry.well, material.well, 0.07, 0, 0.0035),
        mesh(geometry.hub, material.tray, 0.07, 0, 0.009),
        ...Array.from({ length: 5 }, (_, n) => mesh(geometry.rib, material.tray, -0.675 + n * 0.022, 0, 0.004)),
        mesh(geometry.glass, material.glass, 0, 0, 0.038),
        mesh(geometry.glass, material.glass, 0, 0, -0.052)
      );
      let side: THREE.MeshStandardMaterial | undefined;
      if (spine) {
        side = spines.get(spine) ?? new THREE.MeshStandardMaterial({ map: spinePaper(spine), roughness: 0.5 });
        spines.set(spine, side);
        o.add(mesh(geometry.spine, side, -0.712, 0, -0.007));
      }
      if (cover) o.add(mesh(geometry.cover, printed(cover, tint, 0.5, side, spine), 0.09, 0, 0.024));
      const behind = mesh(geometry.back, back ? printed(back, tint, 0.6) : material.tray, 0.01, 0, -0.049);
      behind.rotation.y = Math.PI;
      o.add(behind);
      return o;
    },
    dispose() {
      Object.values(geometry).forEach((g) => g.dispose());
      room.traverse((o) => {
        if (!(o instanceof THREE.Mesh)) return;
        o.geometry.dispose();
        o.material.dispose();
      });
      [...Object.values(material), ...pictures.values(), ...spines.values()].forEach((m) => {
        m.map?.dispose();
        m.dispose();
      });
      scene.environment?.dispose();
    },
  };
}
