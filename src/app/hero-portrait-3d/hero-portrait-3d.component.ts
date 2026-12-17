import {
  Component,
  ChangeDetectionStrategy,
  afterNextRender,
  effect,
  viewChild,
  ElementRef,
  OnDestroy,
  PLATFORM_ID,
  inject,
  input,
  output,
  NgZone,
} from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import type * as THREE from 'three';
import { PortraitTurn } from './portrait-turn';

// Browser-only 3D portrait rendered into the hero photo frame. The static
// <img> sibling stays as the SSR / reduced-motion / load-failure fallback: the
// canvas is transparent until the model loads, then fades in over the photo.
// Still at rest: the host sets the pose (yaw), dragging turns the figure on top
// of it, letting go swings it back to the pose (PortraitTurn). Frames are
// rendered on demand only (pose change, drag, swing, resize).
@Component({
  selector: 'app-hero-portrait-3d',
  standalone: true,
  templateUrl: './hero-portrait-3d.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: './hero-portrait-3d.component.scss',
})
export class HeroPortrait3dComponent implements OnDestroy {
  modelPath = input.required<string>();

  // Portrait framing: fraction of the figure's height shown in the frame
  // (head → crossed arms). Larger = zoom out (more of the body); smaller = zoom
  // in on the face. The rest of the body falls out the bottom of the frame.
  showFraction = input(0.5);

  // Turn of the resting pose, in radians from the default 3/4 view (negative
  // turns the body toward the left of the screen). A change eases over ~0.6s.
  yaw = input(0);

  // Emitted only when the 3D portrait cannot be shown (reduced motion, no
  // WebGL, or the model failed to load), so the hero keeps the <img> fallback.
  readonly fallback = output<void>();

  // Emitted once the model is on screen and can be dragged; the hero then
  // fades its placeholder photo out under the canvas.
  readonly ready = output<void>();

  private canvasRef = viewChild<ElementRef<HTMLCanvasElement>>('canvas');

  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));
  private readonly zone = inject(NgZone);

  private rafId = 0;
  private poseYaw = 0;
  private requestRender: (() => void) | null = null;

  private renderer: THREE.WebGLRenderer | null = null;
  private pmrem: THREE.PMREMGenerator | null = null;
  private envTex: THREE.Texture | null = null;
  private model: THREE.Object3D | null = null;

  private resizeObs?: ResizeObserver;
  private readonly listeners = new AbortController();

  constructor() {
    effect(() => {
      this.poseYaw = this.yaw();
      this.requestRender?.();
    });

    afterNextRender(() => {
      if (!this.isBrowser) return;
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        this.fallback.emit();
        return;
      }
      this.zone.runOutsideAngular(() => this.init());
    });
  }

  ngOnDestroy(): void {
    if (!this.isBrowser) return;
    cancelAnimationFrame(this.rafId);
    this.listeners.abort();
    this.resizeObs?.disconnect();
    this.disposeModel();
    this.envTex?.dispose();
    this.pmrem?.dispose();
    this.renderer?.dispose();
  }

  private async init(): Promise<void> {
    const canvasEl = this.canvasRef()?.nativeElement;
    if (!canvasEl) return;
    const frame = canvasEl.parentElement;
    if (!frame) return;

    const THREE = await import('three');
    const { GLTFLoader } = await import('three/examples/jsm/loaders/GLTFLoader.js');
    const { MeshoptDecoder } = await import('three/examples/jsm/libs/meshopt_decoder.module.js');
    const { RoomEnvironment } = await import('three/examples/jsm/environments/RoomEnvironment.js');

    let W = frame.clientWidth || 290;
    let H = frame.clientHeight || 380;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ canvas: canvasEl, alpha: true, antialias: true });
    } catch {
      // No WebGL — reveal the photo fallback.
      this.zone.run(() => this.fallback.emit());
      return;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
    renderer.setSize(W, H, false);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer = renderer;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(35, W / H, 0.1, 100);
    camera.position.set(0, 0, 5);

    // Image-based lighting — no HDR asset, generated from RoomEnvironment.
    const pmrem = new THREE.PMREMGenerator(renderer);
    this.pmrem = pmrem;
    const roomEnv = new RoomEnvironment();
    this.envTex = pmrem.fromScene(roomEnv, 0.04).texture;
    scene.environment = this.envTex;
    (roomEnv as unknown as { dispose?: () => void }).dispose?.();

    // One lighting setup: the portrait always sits on the petrol band, which
    // is the same in both themes.
    renderer.toneMappingExposure = 1.15;
    const key = new THREE.DirectionalLight(0xffffff, 2.4);
    key.position.set(2, 2.5, 3);
    // Soft fill opposite the key — lifts the shadow side of the face/hair.
    const fill = new THREE.DirectionalLight(0xffffff, 0.6);
    fill.position.set(-2.5, 0.5, 2);
    // Teal accent rim — separates the figure and ties it to the Deep Teal palette.
    const rim = new THREE.DirectionalLight(0x2CC0DE, 1.3);
    rim.position.set(-3, 1.5, -2.5);
    const ambient = new THREE.AmbientLight(0xffffff, 0.32);
    scene.add(key, fill, rim, ambient);

    const group = new THREE.Group();
    scene.add(group);

    // ── Render on demand ─────────────────────────────────────────────────────
    // Resting 3/4 pose with a slight chin-up, turned by the yaw input and the drag.
    const BASE_YAW = 0.24;
    const BASE_PITCH = 0.05;
    // Fixed radians per CSS pixel, so the same hand movement turns the figure
    // the same amount at every frame size (its ~57° limit after ~190px).
    const TURN_PER_PX = Math.PI / 600;
    // Speed of the one small swing that greets on load (~12°).
    const GREETING_SPEED = -2.5;
    const turn = new PortraitTurn(this.poseYaw);
    group.rotation.set(BASE_PITCH, BASE_YAW + turn.angle, 0);

    let dragging = false;
    let lastT = 0;
    const renderFrame = (now: number) => {
      const dt = lastT ? Math.min(Math.max(now - lastT, 1) / 1000, 0.05) : 1 / 60;
      lastT = now;
      turn.setPose(this.poseYaw);
      const settled = turn.step(dt);
      group.rotation.y = BASE_YAW + turn.angle;
      renderer.render(scene, camera);
      this.rafId = settled ? 0 : requestAnimationFrame(renderFrame);
      if (settled) lastT = 0;
    };
    const requestRender = () => {
      if (!this.rafId) this.rafId = requestAnimationFrame(renderFrame);
    };
    // The yaw effect runs inside Angular; keep its frames out of change detection.
    this.requestRender = () => this.zone.runOutsideAngular(requestRender);

    // Horizontal drag turns the figure; vertical swipes still scroll the page
    // (touch-action: pan-y in the stylesheet).
    const signal = this.listeners.signal;
    let startX = 0;
    canvasEl.addEventListener('pointerdown', (e) => {
      if (e.button !== 0) return;
      dragging = true;
      turn.grab();
      startX = e.clientX;
      canvasEl.setPointerCapture(e.pointerId);
      canvasEl.classList.add('is-dragging');
    }, { signal });
    canvasEl.addEventListener('pointermove', (e) => {
      if (!dragging) return;
      turn.drag((e.clientX - startX) * TURN_PER_PX);
      requestRender();
    }, { signal });
    const release = () => {
      if (!dragging) return;
      dragging = false;
      turn.release();
      canvasEl.classList.remove('is-dragging');
      requestRender();
    };
    canvasEl.addEventListener('pointerup', release, { signal });
    canvasEl.addEventListener('pointercancel', release, { signal });
    canvasEl.addEventListener('lostpointercapture', release, { signal });

    // Waits for the cross-fade to end: the photo under it is a still of the
    // resting pose, so turning earlier would show two figures.
    canvasEl.addEventListener('transitionend', () => {
      if (this.poseYaw !== 0) return;
      turn.nudge(GREETING_SPEED);
      requestRender();
    }, { signal, once: true });

    this.resizeObs = new ResizeObserver(() => {
      W = frame.clientWidth || W;
      H = frame.clientHeight || H;
      renderer.setSize(W, H, false);
      camera.aspect = W / H;
      camera.updateProjectionMatrix();
      requestRender();
    });
    this.resizeObs.observe(frame);

    // ── Load the model ───────────────────────────────────────────────────────
    const loader = new GLTFLoader();
    loader.setMeshoptDecoder(MeshoptDecoder);
    loader.load(
      this.modelPath(),
      (gltf) => {
        const obj = gltf.scene;
        const box = new THREE.Box3().setFromObject(obj);
        const size = box.getSize(new THREE.Vector3());
        const center = box.getCenter(new THREE.Vector3());

        // Frame the top `showFraction` of the figure into the visible height,
        // anchoring the head just inside the top edge (legs fall out the bottom).
        const VISIBLE_H = 2.7; // < the camera's ~3.15 visible units, for margin
        const height = size.y || 1;
        const scale = VISIBLE_H / (this.showFraction() * height);
        obj.scale.setScalar(scale);
        obj.position.x = -center.x * scale;
        obj.position.z = -center.z * scale;
        obj.position.y = 1.38 - box.max.y * scale;

        group.add(obj);
        this.model = obj;
        canvasEl.classList.add('is-ready');
        requestRender();
        this.zone.run(() => this.ready.emit());
      },
      undefined,
      (err) => {
        console.warn('[hero-portrait-3d] model load failed', err);
        this.zone.run(() => this.fallback.emit());
      },
    );
  }

  private disposeModel(): void {
    this.model?.traverse((o) => {
      const mesh = o as THREE.Mesh;
      if (!mesh.isMesh) return;
      mesh.geometry?.dispose();
      const mat = mesh.material;
      if (Array.isArray(mat)) mat.forEach((m) => this.disposeMaterial(m));
      else if (mat) this.disposeMaterial(mat);
    });
  }

  private disposeMaterial(m: THREE.Material): void {
    const rec = m as unknown as Record<string, unknown>;
    for (const key in rec) {
      const val = rec[key];
      if (val && typeof val === 'object' && (val as THREE.Texture).isTexture) {
        (val as THREE.Texture).dispose();
      }
    }
    m.dispose();
  }
}
