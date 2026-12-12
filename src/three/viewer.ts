import {
  DirectionalLight,
  Group,
  NeutralToneMapping,
  PerspectiveCamera,
  PMREMGenerator,
  Scene,
  SRGBColorSpace,
  WebGLRenderer,
} from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import type { Quality } from './quality';

export interface Viewer {
  renderer: WebGLRenderer;
  scene: Scene;
  camera: PerspectiveCamera;
  root: Group;
  quality: Quality;
  /** Request one frame. Cheap to call many times. */
  invalidate(): void;
  /** Per-frame callback; return true to keep animating. */
  setTicker(fn: ((dtMs: number, nowMs: number) => boolean) | null, fps?: number): void;
  dispose(): void;
  onContextLost(fn: () => void): void;
}

export function createViewer(canvas: HTMLCanvasElement, quality: Quality): Viewer {
  const renderer = new WebGLRenderer({
    canvas,
    antialias: quality.tier !== 'low',
    alpha: true,
    powerPreference: 'high-performance',
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, quality.maxDpr));
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.toneMapping = NeutralToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.setClearColor(0x000000, 0);

  const scene = new Scene();
  const pmrem = new PMREMGenerator(renderer);
  const envScene = new RoomEnvironment();
  scene.environment = pmrem.fromScene(envScene, 0.035).texture;
  scene.environmentIntensity = 0.95;
  envScene.traverse((o) => (o as { geometry?: { dispose(): void } }).geometry?.dispose());
  pmrem.dispose();

  // soft key light from upper left, like a window
  const key = new DirectionalLight(0xfff2e2, 1.15);
  key.position.set(-40, 60, 90);
  scene.add(key);

  const camera = new PerspectiveCamera(28, 1, 1, 2000);
  camera.position.set(0, -60, 170);
  camera.lookAt(0, 0, 0);

  const root = new Group();
  scene.add(root);

  let frameReq = 0;
  let ticker: ((dt: number, now: number) => boolean) | null = null;
  let minFrameMs = 0;
  let lastTick = 0;
  let lastRender = 0;

  function frame(now: number) {
    frameReq = 0;
    let keepGoing = false;
    if (ticker) {
      if (minFrameMs && now - lastRender < minFrameMs - 1) {
        frameReq = requestAnimationFrame(frame);
        return;
      }
      const dt = lastTick ? Math.min(now - lastTick, 100) : 16;
      lastTick = now;
      keepGoing = ticker(dt, now);
    }
    renderer.render(scene, camera);
    lastRender = now;
    if (keepGoing) frameReq = requestAnimationFrame(frame);
    else lastTick = 0;
  }

  function invalidate() {
    if (!frameReq) frameReq = requestAnimationFrame(frame);
  }

  function resize() {
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    invalidate();
  }
  const ro = new ResizeObserver(resize);
  ro.observe(canvas);
  resize();

  const lostHandlers: (() => void)[] = [];
  canvas.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
    cancelAnimationFrame(frameReq);
    frameReq = 0;
    lostHandlers.forEach((fn) => fn());
  });

  return {
    renderer,
    scene,
    camera,
    root,
    quality,
    invalidate,
    setTicker(fn, fps = 0) {
      ticker = fn;
      minFrameMs = fps ? 1000 / fps : 0;
      lastTick = 0;
      invalidate();
    },
    onContextLost(fn) {
      lostHandlers.push(fn);
    },
    dispose() {
      cancelAnimationFrame(frameReq);
      ro.disconnect();
      scene.environment?.dispose();
      renderer.dispose();
    },
  };
}
