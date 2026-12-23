/**
 * Studio look for hardware scenes (opt in with `studio` in the scene's runtime meta): an image-based light made from
 * a few softboxes, real soft shadows from the key light, and a shadow-catching floor. Solid objects get readable
 * edges and highlights without any texture download.
 *
 * The host calls applyStudio() after create(), so scenes keep using addStudioLights() and plain standard materials.
 */
import {
  BackSide,
  Box3,
  BoxGeometry,
  Color,
  DirectionalLight,
  HemisphereLight,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PCFShadowMap,
  PlaneGeometry,
  PMREMGenerator,
  Scene,
  ShadowMaterial,
  Vector3,
  type Material,
  type Object3D,
  type WebGLRenderer,
} from 'three';
import type { Palette, Quality } from './types';

export interface StudioOptions {
  /** Height of the shadow-catching floor. Omit it when the scene draws its own ground. */
  floorY?: number;
  /** Half-width of the area that casts shadows, in scene units (default: from the bounds). */
  extent?: number;
}
export interface Studio {
  apply(p: Palette): void;
  dispose(): void;
}

/** [position, size, brightness] of the softboxes around the subject. */
const SOFTBOXES: ReadonlyArray<readonly [readonly [number, number, number], readonly [number, number, number], number]> = [
  [[0, 9.5, 0], [9, 0.1, 6], 7],
  [[-9.5, 4, 2], [0.1, 5, 7], 3.2],
  [[9.5, 3, -3], [0.1, 4, 6], 2.2],
  [[0, 4, 9.5], [8, 3, 0.1], 1.6],
];

function buildRoom(p: Palette): { room: Scene; dispose(): void } {
  const room = new Scene();
  const box = new BoxGeometry(1, 1, 1);
  const mats: Material[] = [];
  const add = (color: Color, scale: readonly [number, number, number], pos: readonly [number, number, number], back = false) => {
    const m = new MeshBasicMaterial({ color, side: back ? BackSide : 0 });
    mats.push(m);
    const mesh = new Mesh(box, m);
    mesh.scale.set(...scale);
    mesh.position.set(...pos);
    room.add(mesh);
  };
  const dark = p.theme === 'dark';
  add(p.bg.clone().lerp(new Color(1, 1, 1), dark ? 0.1 : 0.35).multiplyScalar(dark ? 0.9 : 0.75), [20, 20, 20], [0, 0, 0], true);
  for (const [pos, size, k] of SOFTBOXES) add(new Color(1, 1, 1).multiplyScalar(k * (dark ? 0.8 : 1)), size, pos);
  return {
    room,
    dispose() {
      box.dispose();
      mats.forEach((m) => m.dispose());
    },
  };
}

export function applyStudio(renderer: WebGLRenderer, scene: Scene, palette: Palette, quality: Quality, opts: StudioOptions = {}): Studio {
  const shadows = quality !== 'low';
  renderer.shadowMap.enabled = shadows;
  renderer.shadowMap.type = PCFShadowMap;

  const lit = (o: Object3D): o is Mesh => o instanceof Mesh && o.material instanceof MeshStandardMaterial;
  const bounds = new Box3();
  scene.updateMatrixWorld(true);
  scene.traverse((o) => {
    if (!lit(o)) return;
    const solid = !(o.material as MeshStandardMaterial).transparent;
    o.castShadow = shadows && solid;
    o.receiveShadow = shadows && solid;
    if (solid && o.visible) bounds.expandByObject(o);
  });
  const centre = bounds.isEmpty() ? new Vector3() : bounds.getCenter(new Vector3());
  const extent = opts.extent ?? (bounds.isEmpty() ? 6 : bounds.getSize(new Vector3()).length() * 0.62);

  const lights = scene.getObjectByName('studio-lights');
  const key = lights?.children.find((c): c is DirectionalLight => c instanceof DirectionalLight);
  const hemi = lights?.children.find((c): c is HemisphereLight => c instanceof HemisphereLight);
  if (key && shadows) {
    // From the upper left, so shadows fall to the right where the default cameras can see them.
    key.position.set(centre.x - extent * 0.8, centre.y + extent * 1.35, centre.z + extent * 0.3);
    key.target.position.copy(centre);
    scene.add(key.target);
    key.castShadow = true;
    const size = quality === 'high' ? 2048 : 1024;
    key.shadow.mapSize.set(size, size);
    key.shadow.radius = 5;
    key.shadow.normalBias = 0.02;
    key.shadow.bias = -0.0004;
    const c = key.shadow.camera;
    c.left = c.bottom = -extent;
    c.right = c.top = extent;
    c.near = 0.1;
    c.far = extent * 4;
    c.updateProjectionMatrix();
  }

  let floor: Mesh<PlaneGeometry, ShadowMaterial> | null = null;
  if (opts.floorY !== undefined && shadows) {
    floor = new Mesh(new PlaneGeometry(extent * 8, extent * 8), new ShadowMaterial({ transparent: true, depthWrite: false }));
    floor.name = 'studio-floor';
    floor.rotation.x = -Math.PI / 2;
    floor.position.set(centre.x, opts.floorY, centre.z);
    floor.receiveShadow = true;
    floor.raycast = () => {};
    scene.add(floor);
  }

  let target: ReturnType<PMREMGenerator['fromScene']> | null = null;
  const apply = (p: Palette) => {
    const dark = p.theme === 'dark';
    const pmrem = new PMREMGenerator(renderer);
    const { room, dispose } = buildRoom(p);
    const next = pmrem.fromScene(room, 0.035);
    dispose();
    pmrem.dispose();
    target?.dispose();
    target = next;
    scene.environment = next.texture;
    scene.environmentIntensity = dark ? 0.85 : 0.8;
    // The environment replaces most of the flat fill light; the key keeps the shadows readable.
    if (hemi) hemi.intensity = dark ? 0.25 : 0.3;
    if (key) key.intensity = dark ? 2 : 2.2;
    if (floor) {
      floor.material.color.copy(dark ? new Color(0, 0, 0) : p.fg);
      floor.material.opacity = dark ? 0.55 : 0.24;
    }
  };
  apply(palette);

  return {
    apply,
    dispose() {
      scene.environment = null;
      target?.dispose();
      key?.shadow.map?.dispose();
      floor?.geometry.dispose();
      floor?.material.dispose();
    },
  };
}
