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
  setTicker(fn: ((dtMs: number, nowMs: number) => boolean) | null): void;
  /** Compile the scene's shaders in the background, holding back frames until they are ready. */
  warmUp(): Promise<void>;
  dispose(): void;
  onContextLost(fn: () => void): void;
}

// Slow devices give up some sharpness to keep motion smooth.
const SLOW_FRAME_MS = 22; // under ~45 fps
const MIN_DPR = 1;

export function createViewer(canvas: HTMLCanvasElement, quality: Quality): Viewer {
  const renderer = new WebGLRenderer({
    canvas,
    antialias: quality.tier !== 'low',
    alpha: true,
    powerPreference: 'high-performance',
  });
  let dpr = Math.min(window.devicePixelRatio || 1, quality.maxDpr);
  renderer.setPixelRatio(dpr);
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
  let lastTick = 0;
  let compiling = 0;
  let intervals: number[] = [];

  /** Every 20 animated frames, lower the resolution a step if the typical frame was slow. */
  function adapt(ms: number) {
    if (dpr <= MIN_DPR || ms > 250) return; // a long gap is a pause, not a slow frame
    intervals.push(ms);
    if (intervals.length < 20) return;
    const median = intervals.sort((a, b) => a - b)[10]!;
    intervals = [];
    if (median <= SLOW_FRAME_MS) return;
    dpr = Math.max(MIN_DPR, dpr * 0.8);
    renderer.setPixelRatio(dpr);
  }

  function frame(now: number) {
    frameReq = 0;
    // drawing with an unfinished shader freezes the page until it is built
    if (compiling) {
      lastTick = 0;
      return;
    }
    let keepGoing = false;
    if (ticker) {
      if (lastTick) adapt(now - lastTick);
      const dt = lastTick ? Math.min(now - lastTick, 100) : 16;
      lastTick = now;
      keepGoing = ticker(dt, now);
    }
    renderer.render(scene, camera);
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
    setTicker(fn) {
      ticker = fn;
      lastTick = 0;
      invalidate();
    },
    async warmUp() {
      compiling++;
      try {
        await renderer.compileAsync(scene, camera);
      } finally {
        compiling--;
        invalidate();
      }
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
