// Customizer 3D view: orbit/zoom, tap a bead to select it. Renders only on change.
import { Raycaster, Vector2, type InstancedMesh } from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import type { Design } from '../design/types';
import { Bracelet } from './bracelet';
import { createViewer } from './viewer';
import type { Quality } from './quality';

export interface EditorHandle {
  update(d: Design, selected: number | null, cordLengthMm: number): void;
  resetView(): void;
  dispose(): void;
}

export async function mountEditor(
  canvas: HTMLCanvasElement,
  quality: Quality,
  onPick: (index: number | null) => void,
  onLost: () => void,
): Promise<EditorHandle> {
  const viewer = createViewer(canvas, quality);
  const bracelet = new Bracelet(viewer);
  const cam = viewer.camera;
  cam.up.set(0, 0, 1); // orbit around the bracelet's own axis
  const controls = new OrbitControls(cam, canvas);
  controls.enableDamping = true;
  controls.dampingFactor = 0.25; // lower values visibly trail a finger on slower phones
  controls.enablePan = false;
  controls.rotateSpeed = 0.8;
  controls.addEventListener('change', () => viewer.invalidate());
  viewer.onContextLost(onLost);

  let radius = 28;
  let framed = false;
  function frame() {
    const d = (radius * 1.45) / Math.tan((cam.fov * Math.PI) / 360);
    cam.position.set(0, -d * 0.62, d * 0.78);
    controls.target.set(0, 0, 0);
    controls.minDistance = d * 0.35;
    controls.maxDistance = d * 1.6;
    controls.update();
  }

  // damping keeps the loop alive only while the view is still moving
  let moving = false;
  controls.addEventListener('start', () => {
    moving = true;
    viewer.setTicker(() => controls.update() || moving);
  });
  controls.addEventListener('end', () => {
    moving = false;
    // let damping settle for a few frames
    let n = 30;
    viewer.setTicker(() => controls.update() || --n > 0);
  });

  // ---- tap to select (not after a drag or a pinch) ----
  const ray = new Raycaster();
  const ndc = new Vector2();
  let down: { x: number; y: number; t: number } | null = null;
  let pointers = 0;
  let multiTouch = false;
  canvas.addEventListener('pointerdown', (e) => {
    pointers++;
    if (pointers > 1) multiTouch = true;
    down = { x: e.clientX, y: e.clientY, t: performance.now() };
  });
  const release = (e: PointerEvent) => {
    pointers = Math.max(0, pointers - 1);
    const d = down;
    if (pointers === 0) {
      const wasMulti = multiTouch;
      multiTouch = false;
      down = null;
      if (!d || wasMulti) return;
      const slop = e.pointerType === 'touch' ? 10 : 6;
      if (Math.hypot(e.clientX - d.x, e.clientY - d.y) > slop || performance.now() - d.t > 450) return;
      pick(e.clientX, e.clientY);
    }
  };
  canvas.addEventListener('pointerup', release);
  canvas.addEventListener('pointercancel', () => {
    pointers = 0;
    down = null;
    multiTouch = false;
  });

  function pick(x: number, y: number) {
    const r = canvas.getBoundingClientRect();
    ndc.set(((x - r.left) / r.width) * 2 - 1, -((y - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, cam);
    const meshes = [...bracelet.lookup.keys()] as InstancedMesh[];
    const hit = ray.intersectObjects(meshes, false)[0];
    if (hit && hit.instanceId !== undefined) {
      const idx = bracelet.lookup.get(hit.object as InstancedMesh)?.[hit.instanceId];
      onPick(idx ?? null);
    } else onPick(null);
  }

  return {
    update(d, sel, cord) {
      const layout = bracelet.setDesign(d, { cordLength: cord, selected: sel === null ? undefined : new Set([sel]) });
      const r = layout.radius;
      if (!framed || Math.abs(r - radius) / radius > 0.12) {
        radius = r;
        frame();
        framed = true;
      }
      void bracelet.warmUp(); // there are no beads to compile for until the first design arrives
    },
    resetView() {
      frame();
      viewer.invalidate();
    },
    dispose() {
      controls.dispose();
      bracelet.dispose();
      viewer.dispose();
    },
  };
}

