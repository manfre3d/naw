import {
  Component,
  ChangeDetectionStrategy,
  afterNextRender,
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

// Browser-only 3D portrait rendered into the hero photo frame. The static
// <img> sibling stays as the SSR / reduced-motion / load-failure fallback: the
// canvas is transparent until the model loads, then fades in over the photo.
// Still at rest: dragging turns the figure, releasing eases it back to its pose.
// Frames are rendered on demand only (drag, ease-back, resize, theme change).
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
  showFraction = input(0.58);

  // Emitted only when the 3D portrait cannot be shown (reduced motion, no
  // WebGL, or the model failed to load) so the hero can reveal the <img>
  // fallback. On success nothing is emitted and the photo is never rendered.
  readonly fallback = output<void>();

  private canvasRef = viewChild<ElementRef<HTMLCanvasElement>>('canvas');

  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));
  private readonly zone = inject(NgZone);

  private rafId = 0;

  private renderer: THREE.WebGLRenderer | null = null;
  private pmrem: THREE.PMREMGenerator | null = null;
  private envTex: THREE.Texture | null = null;
  private model: THREE.Object3D | null = null;

  private resizeObs?: ResizeObserver;
  private themeObs?: MutationObserver;
  private readonly listeners = new AbortController();

  constructor() {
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
    this.themeObs?.disconnect();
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
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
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

    const key = new THREE.DirectionalLight(0xffffff, 2.2);
    key.position.set(2, 2.5, 3);
    // Soft fill opposite the key — lifts the shadow side of the face/hair.
    const fill = new THREE.DirectionalLight(0xffffff, 0.55);
    fill.position.set(-2.5, 0.5, 2);
    // Teal accent rim — separates the figure and ties it to the Deep Teal palette.
    const rim = new THREE.DirectionalLight(0x2CC0DE, 1.0);
    rim.position.set(-3, 1.5, -2.5);
    const ambient = new THREE.AmbientLight(0xffffff, 0.32);
    scene.add(key, fill, rim, ambient);

    const group = new THREE.Group();
    scene.add(group);

    // ── Render on demand ─────────────────────────────────────────────────────
    // Resting 3/4 pose with a slight chin-up. Drag adds a yaw offset (at most
    // ~57° either way); on release it eases back to the pose.
    const BASE_YAW = 0.24;
    const BASE_PITCH = 0.05;
    const MAX_TURN = 1.0;
    group.rotation.set(BASE_PITCH, BASE_YAW, 0);

    let turnTarget = 0;
    let turn = 0;
    let dragging = false;
    let lastT = 0;
    const renderFrame = (now: number) => {
      const dt = lastT ? Math.min((now - lastT) / 1000, 0.05) : 1 / 60;
      lastT = now;
      // Exponential ease, frame-rate independent: snappy under the finger,
      // softer on the way back to rest.
      turn += (turnTarget - turn) * (1 - Math.exp(-dt * (dragging ? 18 : 6)));
      const settled = !dragging && Math.abs(turnTarget - turn) < 1e-4;
      if (settled) turn = turnTarget;
      group.rotation.y = BASE_YAW + turn;
      renderer.render(scene, camera);
      this.rafId = settled ? 0 : requestAnimationFrame(renderFrame);
      if (settled) lastT = 0;
    };
    const requestRender = () => {
      if (!this.rafId) this.rafId = requestAnimationFrame(renderFrame);
    };

    // Horizontal drag turns the figure; vertical swipes still scroll the page
    // (touch-action: pan-y in the stylesheet).
    const signal = this.listeners.signal;
    let startX = 0;
    canvasEl.addEventListener('pointerdown', (e) => {
      if (e.button !== 0) return;
      dragging = true;
      startX = e.clientX;
      canvasEl.setPointerCapture(e.pointerId);
      canvasEl.classList.add('is-dragging');
    }, { signal });
    canvasEl.addEventListener('pointermove', (e) => {
      if (!dragging) return;
      const dx = (e.clientX - startX) / (W || 1);
      turnTarget = Math.max(-MAX_TURN, Math.min(MAX_TURN, dx * Math.PI));
      requestRender();
    }, { signal });
    const release = () => {
      if (!dragging) return;
      dragging = false;
      turnTarget = 0;
      canvasEl.classList.remove('is-dragging');
      requestRender();
    };
    canvasEl.addEventListener('pointerup', release, { signal });
    canvasEl.addEventListener('pointercancel', release, { signal });
    canvasEl.addEventListener('lostpointercapture', release, { signal });

    this.resizeObs = new ResizeObserver(() => {
      W = frame.clientWidth || W;
      H = frame.clientHeight || H;
      renderer.setSize(W, H, false);
      camera.aspect = W / H;
      camera.updateProjectionMatrix();
      requestRender();
    });
    this.resizeObs.observe(frame);

    // Theme-aware exposure/key, read from the data-theme attribute.
    const applyTheme = () => {
      const dark = document.documentElement.dataset['theme'] === 'dark';
      renderer.toneMappingExposure = dark ? 1.0 : 1.15;
      key.intensity = dark ? 2.0 : 2.4;
      fill.intensity = dark ? 0.4 : 0.6;
      // Teal rim: strong in dark mode to separate the figure from the near-black
      // background and echo the accent; subtler in light mode.
      rim.intensity = dark ? 2.8 : 1.3;
      requestRender();
    };
    applyTheme();
    this.themeObs = new MutationObserver(applyTheme);
    this.themeObs.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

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
        obj.position.y = 1.25 - box.max.y * scale;

        group.add(obj);
        this.model = obj;
        canvasEl.classList.add('is-ready');
        requestRender();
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
