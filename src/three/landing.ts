// Landing hero: a bracelet floating in the air. Loaded lazily after the page is ready.
// Drag rotates it; a tap (little movement) follows the surrounding link to Customize.
import { Group } from 'three';
import { presets, type PresetId } from '../data/presets';
import { Bracelet } from './bracelet';
import { createViewer } from './viewer';
import type { Quality } from './quality';

export interface HeroHandle {
  setPreset(id: PresetId): void;
  dispose(): void;
}

const BOB_PERIOD = 4200; // ms, same as the CSS poster animation

export async function mountHero(opts: {
  canvas: HTMLCanvasElement;
  link: HTMLAnchorElement;
  shadow: HTMLElement | null;
  quality: Quality;
  preset: PresetId;
  reducedMotion: boolean;
  onFirstFrame: () => void;
}): Promise<HeroHandle> {
  const { canvas, link, shadow, quality, reducedMotion } = opts;
  const viewer = createViewer(canvas, quality);
  const pivot = new Group();
  viewer.root.add(pivot);
  const bracelet = new Bracelet(viewer);
  pivot.add(bracelet.group);

  let radius = 28;
  function show(id: PresetId) {
    const layout = bracelet.setDesign(presets[id]);
    radius = layout.radius;
    const d = (radius * 1.62) / Math.tan((viewer.camera.fov * Math.PI) / 360);
    viewer.camera.position.set(0, 0, d);
    viewer.camera.lookAt(0, 0, 0);
    viewer.invalidate();
  }
  show(opts.preset);
  await bracelet.warmUp();

  // ---- pose ----
  const baseTilt = -0.98; // lying almost flat, seen from above-front
  let spin = 0.6;
  let dragVel = 0;
  let t0 = performance.now();

  function pose(now: number) {
    const t = (now - t0) / BOB_PERIOD;
    const bob = reducedMotion ? 0 : Math.sin(t * Math.PI * 2);
    pivot.position.y = bob * radius * 0.07;
    pivot.rotation.x = baseTilt + (reducedMotion ? 0 : Math.sin(t * Math.PI * 1.3) * 0.05);
    pivot.rotation.z = reducedMotion ? 0 : Math.sin(t * Math.PI * 0.9) * 0.05;
    bracelet.group.rotation.z = spin;
    if (shadow) {
      // the shadow on the card shrinks and fades as the bracelet rises
      shadow.style.transform = `scaleX(${(1 - bob * 0.1).toFixed(3)})`;
      shadow.style.opacity = (0.82 - bob * 0.18).toFixed(3);
    }
  }

  let visible = true;
  let pageVisible = !document.hidden;
  let dragging = false;

  function tick(dt: number, now: number) {
    if (!dragging) {
      if (Math.abs(dragVel) > 0.0001) {
        spin += dragVel * dt;
        dragVel *= Math.pow(0.92, dt / 16);
      } else if (!reducedMotion) {
        spin += dt * 0.00022; // slow turn
      }
    }
    pose(now);
    return shouldRun();
  }
  function shouldRun() {
    return visible && pageVisible && (!reducedMotion || dragging || Math.abs(dragVel) > 0.0001);
  }
  function run() {
    if (shouldRun()) viewer.setTicker(tick);
    else {
      pose(performance.now());
      viewer.invalidate();
    }
  }

  const io = new IntersectionObserver((entries) => {
    visible = entries[0]?.isIntersecting ?? true;
    run();
  });
  io.observe(canvas);
  const onVis = () => {
    pageVisible = !document.hidden;
    if (pageVisible) t0 = performance.now() - ((performance.now() - t0) % BOB_PERIOD);
    run();
  };
  document.addEventListener('visibilitychange', onVis);

  // ---- drag vs tap ----
  let downX = 0;
  let downY = 0;
  let lastX = 0;
  let lastT = 0;
  let moved = false;
  let suppressClick = false;

  canvas.addEventListener('pointerdown', (e) => {
    downX = lastX = e.clientX;
    downY = e.clientY;
    lastT = performance.now();
    moved = false;
    dragging = true;
    dragVel = 0;
    run();
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!dragging) return;
    const slop = e.pointerType === 'touch' ? 10 : 6;
    if (!moved && Math.hypot(e.clientX - downX, e.clientY - downY) > slop) {
      moved = true;
      // vertical-dominant moves on touch are page scrolls: let the browser have them
      if (e.pointerType === 'touch' && Math.abs(e.clientY - downY) > Math.abs(e.clientX - downX)) {
        dragging = false;
        return;
      }
      canvas.setPointerCapture(e.pointerId);
    }
    if (moved) {
      const now = performance.now();
      const dx = e.clientX - lastX;
      spin += dx * 0.012;
      dragVel = (dx * 0.012) / Math.max(8, now - lastT);
      lastX = e.clientX;
      lastT = now;
    }
  });
  const end = () => {
    if (moved) suppressClick = true;
    dragging = false;
    run();
  };
  canvas.addEventListener('pointerup', end);
  canvas.addEventListener('pointercancel', () => {
    dragging = false;
    moved = true;
    run();
  });
  // the canvas sits inside the link: a drag must not navigate, a tap must
  link.addEventListener('click', (e) => {
    if (suppressClick) {
      e.preventDefault();
      suppressClick = false;
    }
  });

  pose(performance.now());
  viewer.invalidate();
  requestAnimationFrame(() => requestAnimationFrame(() => opts.onFirstFrame()));
  run();

  return {
    setPreset(id) {
      show(id);
      void bracelet.warmUp();
      run();
    },
    dispose() {
      io.disconnect();
      document.removeEventListener('visibilitychange', onVis);
      bracelet.dispose();
      viewer.dispose();
    },
  };
}
