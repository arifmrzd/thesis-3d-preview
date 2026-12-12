import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import type { BookConfig, ViewPresetId, ViewState } from '../types';
import { BOOK_HEIGHT, POSE_TILT, ThesisBook } from './ThesisBook';

export const VIEW_PRESETS: Record<ViewPresetId, { label: string; azimuth: number; elevation: number }> = {
  default: { label: 'Default View', azimuth: -32, elevation: 12 },
  front: { label: 'Front View', azimuth: 0, elevation: 0 },
  back: { label: 'Back View', azimuth: 180, elevation: 0 },
  spine: { label: 'Spine View', azimuth: -90, elevation: 0 },
  top: { label: 'Top View', azimuth: 0, elevation: 89.9 },
  bottom: { label: 'Bottom View', azimuth: 0, elevation: -89.9 },
  isometric: { label: 'Isometric View', azimuth: -45, elevation: 35.26 },
};

const FOV = 35;
const MIN_DISTANCE = 1.2; // close enough to read the title lines
const MAX_DISTANCE = 11;
const TWEEN_MS = 900;
const POSE_MS = 700;
const ZOOM_SMOOTHING = 14; // per second; higher settles faster
const WHEEL_ZOOM = 0.001; // distance change per wheel pixel, ~10% per notch
const PRESET_TOLERANCE = THREE.MathUtils.degToRad(3);
const TAU = Math.PI * 2;
const ORIGIN = new THREE.Vector3();
const MAX_TARGET_RADIUS = BOOK_HEIGHT * 0.55; // panning and cursor zoom stay on the book

const toSpherical = (azimuth: number, elevation: number, radius = 1) =>
  new THREE.Spherical(radius, THREE.MathUtils.degToRad(90 - elevation), THREE.MathUtils.degToRad(azimuth));

const easeInOutCubic = (t: number) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);

interface Tween {
  from: THREE.Spherical;
  to: THREE.Spherical;
  targetFrom: THREE.Vector3;
  start: number;
}

/** Renderer, studio lighting, camera and controls around one ThesisBook. Call dispose() when done. */
export class ThesisScene {
  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene = new THREE.Scene();
  private readonly camera = new THREE.PerspectiveCamera(FOV, 1, 0.05, 60);
  private readonly controls: OrbitControls;
  private readonly book: ThesisBook;
  private readonly keyLight: THREE.DirectionalLight;
  private readonly floor: THREE.Mesh<THREE.PlaneGeometry, THREE.ShadowMaterial>;
  private readonly environment: THREE.Texture;
  private readonly resizeObserver: ResizeObserver;
  private readonly host: HTMLElement;
  private readonly onView: (view: ViewState) => void;
  private frame = 0;
  private lastTime = performance.now();
  private dirty = true;
  private pendingConfig: BookConfig | null = null;
  private tween: Tween | null = null;
  private zoomTarget: number | null = null; // distance the camera is gliding to
  private zoomAnchor: THREE.Vector3 | null = null; // point under the cursor that a wheel zoom-in closes in on
  private readonly raycaster = new THREE.Raycaster();
  private lastReport = '';
  private tilt: number;
  private tiltTween: { from: number; to: number; start: number } | null = null;

  constructor(host: HTMLElement, logo: HTMLImageElement | null, config: BookConfig, onView: (view: ViewState) => void) {
    this.host = host;
    this.onView = onView;
    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.NeutralToneMapping;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.VSMShadowMap; // blurred, like a studio softbox
    this.renderer.shadowMap.autoUpdate = false; // the book only moves when its config changes
    host.appendChild(this.renderer.domElement);

    const pmrem = new THREE.PMREMGenerator(this.renderer);
    const room = new RoomEnvironment();
    this.environment = pmrem.fromScene(room, 0.04).texture;
    room.dispose();
    pmrem.dispose();
    this.scene.environment = this.environment;
    this.scene.environmentIntensity = 0.3;

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.08;
    this.controls.maxTargetRadius = MAX_TARGET_RADIUS;
    this.controls.minDistance = MIN_DISTANCE;
    this.controls.maxDistance = MAX_DISTANCE;
    this.controls.rotateSpeed = 0.8;
    this.controls.autoRotateSpeed = 1.6;
    this.controls.addEventListener('start', this.cancelMotion);
    this.controls.addEventListener('change', this.markDirty); // pinch zoom moves the camera inside its event handler
    // capture on the host so OrbitControls' own instant wheel zoom never runs
    host.addEventListener('wheel', this.onWheel, { capture: true, passive: false });

    this.scene.add(new THREE.HemisphereLight(0xffffff, 0xd5dbe6, 0.55));
    this.keyLight = new THREE.DirectionalLight(0xffffff, 1.6);
    this.keyLight.position.set(-2, 8, 3.5);
    this.keyLight.castShadow = true;
    this.keyLight.shadow.mapSize.set(2048, 2048);
    this.keyLight.shadow.radius = 14;
    this.keyLight.shadow.blurSamples = 20;
    this.keyLight.shadow.bias = -0.0006;
    this.keyLight.shadow.normalBias = 0.02;
    Object.assign(this.keyLight.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4, near: 1, far: 20 });
    this.keyLight.shadow.camera.updateProjectionMatrix();
    const fillLight = new THREE.DirectionalLight(0xe6eeff, 0.6);
    fillLight.position.set(4, 2.5, -4.5);
    const underLight = new THREE.DirectionalLight(0xffffff, 0.7); // keeps the bottom edge readable in Bottom View
    underLight.position.set(1, -6, 2);
    this.scene.add(this.keyLight, fillLight, underLight);

    this.floor = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.ShadowMaterial({ color: 0x0a1530, opacity: 0.26 }));
    this.floor.rotation.x = -Math.PI / 2;
    this.floor.receiveShadow = true;
    this.scene.add(this.floor);

    this.book = new ThesisBook(logo);
    this.book.update(config);
    this.tilt = POSE_TILT[config.pose];
    this.applyTilt();
    this.scene.add(this.book.group);

    this.resizeObserver = new ResizeObserver(this.resize);
    this.resizeObserver.observe(host);
    this.resize();
    this.camera.position.setFromSpherical(this.presetSpherical('default', this.fitDistance()));
    this.controls.update();
    this.frame = requestAnimationFrame(this.loop);
  }

  setConfig(config: BookConfig): void {
    this.pendingConfig = config; // applied once per frame, so dragging a slider stays smooth
  }

  setAutoRotate(on: boolean): void {
    if (on) this.tween = null;
    this.controls.autoRotate = on;
  }

  /** Smoothly moves to a preset angle, keeping the current zoom. */
  goTo(id: ViewPresetId): void {
    this.animateTo(this.presetSpherical(id, this.zoomTarget ?? this.distance()));
  }

  /** Back to the starting angle, zoom and pivot. */
  resetCamera(): void {
    this.animateTo(this.presetSpherical('default', this.fitDistance()));
  }

  /** 0 = farthest, 100 = closest. */
  setZoom(percent: number): void {
    this.tween = null;
    this.zoomAnchor = null;
    this.zoomTarget = MAX_DISTANCE - (THREE.MathUtils.clamp(percent, 0, 100) / 100) * (MAX_DISTANCE - MIN_DISTANCE);
  }

  dispose(): void {
    cancelAnimationFrame(this.frame);
    this.resizeObserver.disconnect();
    this.controls.removeEventListener('start', this.cancelMotion);
    this.controls.removeEventListener('change', this.markDirty);
    this.host.removeEventListener('wheel', this.onWheel, { capture: true });
    this.controls.dispose();
    this.book.dispose();
    this.keyLight.dispose();
    this.floor.geometry.dispose();
    this.floor.material.dispose();
    this.environment.dispose();
    this.renderer.dispose();
    this.renderer.forceContextLoss();
    this.renderer.domElement.remove();
  }

  private readonly cancelMotion = () => {
    this.tween = null;
    this.zoomTarget = null;
    this.zoomAnchor = null;
  };

  private readonly markDirty = () => {
    this.dirty = true;
  };

  private readonly onWheel = (event: WheelEvent) => {
    event.preventDefault();
    event.stopPropagation();
    const pixels = event.deltaY * (event.deltaMode === 1 ? 33 : event.deltaMode === 2 ? 800 : 1);
    const from = this.zoomTarget ?? this.distance();
    this.tween = null;
    if (pixels < 0) this.zoomAnchor = this.pointUnder(event);
    this.zoomTarget = THREE.MathUtils.clamp(from * Math.exp(pixels * WHEEL_ZOOM), MIN_DISTANCE, MAX_DISTANCE);
  };

  private readonly resize = () => {
    const { clientWidth: w, clientHeight: h } = this.host;
    if (!w || !h) return;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.dirty = true;
  };

  private readonly loop = (now: number) => {
    this.frame = requestAnimationFrame(this.loop);
    const dt = Math.min((now - this.lastTime) / 1000, 0.1);
    this.lastTime = now;

    if (this.pendingConfig) {
      this.book.update(this.pendingConfig);
      const to = POSE_TILT[this.pendingConfig.pose];
      if (to !== (this.tiltTween?.to ?? this.tilt)) this.tiltTween = { from: this.tilt, to, start: now };
      this.applyTilt();
      this.pendingConfig = null;
      this.dirty = true;
    }
    if (this.tiltTween) {
      const t = THREE.MathUtils.clamp((now - this.tiltTween.start) / POSE_MS, 0, 1);
      this.tilt = THREE.MathUtils.lerp(this.tiltTween.from, this.tiltTween.to, easeInOutCubic(t));
      if (t === 1) this.tiltTween = null;
      this.applyTilt();
      this.dirty = true;
    }
    const zooming = this.zoomTarget !== null;
    if (zooming) this.stepZoom(dt);
    let moved = this.controls.update(dt) || zooming;
    if (this.tween) {
      this.stepTween(now);
      moved = true;
    }
    if (!moved && !this.dirty) return; // idle: skip the GPU work
    this.dirty = false;
    this.renderer.render(this.scene, this.camera);
    this.report();
  };

  /** Eases the camera distance toward zoomTarget, frame-rate independent. */
  private stepZoom(dt: number): void {
    const target = this.zoomTarget!;
    const current = this.distance();
    let next = current + (target - current) * (1 - Math.exp(-ZOOM_SMOOTHING * dt));
    if (Math.abs(target - next) < 1e-3) {
      next = target;
      this.zoomTarget = null;
    }
    const pivot = this.controls.target;
    const offset = this.camera.position.clone().sub(pivot);
    if (next < current && this.zoomAnchor) {
      // scale the whole view about the anchor, so the point under the cursor stays put
      pivot.sub(this.zoomAnchor).multiplyScalar(next / current).add(this.zoomAnchor);
    } else if (next > current) {
      // zooming out drifts back to the middle of the book, reaching it at the farthest distance
      pivot.lerp(ORIGIN, (next - current) / (MAX_DISTANCE - current));
    }
    this.camera.position.copy(pivot).add(offset.setLength(next));
    if (this.zoomTarget === null) this.zoomAnchor = null;
  }

  /** The point on the book under the pointer, or on the plane through the pivot when it misses the book. */
  private pointUnder(event: MouseEvent): THREE.Vector3 {
    const rect = this.renderer.domElement.getBoundingClientRect();
    const ndc = new THREE.Vector2(((event.clientX - rect.left) / rect.width) * 2 - 1, 1 - ((event.clientY - rect.top) / rect.height) * 2);
    this.raycaster.setFromCamera(ndc, this.camera);
    const hit = this.raycaster.intersectObject(this.book.group, true)[0];
    if (hit) return hit.point.clone();
    const facing = new THREE.Plane().setFromNormalAndCoplanarPoint(this.camera.getWorldDirection(new THREE.Vector3()), this.controls.target);
    return this.raycaster.ray.intersectPlane(facing, new THREE.Vector3()) ?? this.controls.target.clone();
  }

  private applyTilt(): void {
    this.book.setTilt(this.tilt);
    this.floor.position.y = this.book.bottom - 0.001;
    this.renderer.shadowMap.needsUpdate = true;
  }

  private distance(): number {
    return this.camera.position.distanceTo(this.controls.target);
  }

  /** Distance that fits the whole book in the current aspect ratio. */
  private fitDistance(): number {
    const tanHalf = Math.tan(THREE.MathUtils.degToRad(FOV / 2));
    const byHeight = (BOOK_HEIGHT * 0.68) / tanHalf;
    const byWidth = 1.45 / (tanHalf * this.camera.aspect);
    return THREE.MathUtils.clamp(Math.max(byHeight, byWidth), MIN_DISTANCE, MAX_DISTANCE);
  }

  private presetSpherical(id: ViewPresetId, radius: number): THREE.Spherical {
    const { azimuth, elevation } = VIEW_PRESETS[id];
    return toSpherical(azimuth, elevation, radius);
  }

  private animateTo(to: THREE.Spherical): void {
    const from = new THREE.Spherical().setFromVector3(this.camera.position.clone().sub(this.controls.target));
    // go the short way round
    to.theta = from.theta + ((((to.theta - from.theta) % TAU) + TAU + Math.PI) % TAU) - Math.PI;
    this.zoomTarget = null;
    this.zoomAnchor = null;
    this.tween = { from, to, targetFrom: this.controls.target.clone(), start: performance.now() };
  }

  private stepTween(now: number): void {
    const tw = this.tween!;
    const t = THREE.MathUtils.clamp((now - tw.start) / TWEEN_MS, 0, 1);
    const e = easeInOutCubic(t);
    const lerp = THREE.MathUtils.lerp;
    const s = new THREE.Spherical(lerp(tw.from.radius, tw.to.radius, e), lerp(tw.from.phi, tw.to.phi, e), lerp(tw.from.theta, tw.to.theta, e));
    this.controls.target.lerpVectors(tw.targetFrom, ORIGIN, e);
    this.camera.position.setFromSpherical(s).add(this.controls.target);
    this.camera.lookAt(this.controls.target);
    if (t === 1) this.tween = null;
  }

  private report(): void {
    const offset = this.camera.position.clone().sub(this.controls.target);
    const s = new THREE.Spherical().setFromVector3(offset);
    const azimuth = Math.round(THREE.MathUtils.radToDeg(s.theta)) || 0;
    const elevation = Math.round(90 - THREE.MathUtils.radToDeg(s.phi)) || 0;
    const radius = this.zoomTarget ?? s.radius; // the slider shows where a glide ends, so dragging it never fights back
    const zoom = Math.round(((MAX_DISTANCE - radius) / (MAX_DISTANCE - MIN_DISTANCE)) * 100);
    offset.normalize();
    const preset =
      (Object.keys(VIEW_PRESETS) as ViewPresetId[]).find((id) => {
        const p = VIEW_PRESETS[id];
        return offset.angleTo(new THREE.Vector3().setFromSpherical(toSpherical(p.azimuth, p.elevation))) < PRESET_TOLERANCE;
      }) ?? null;
    const key = `${azimuth}|${elevation}|${zoom}|${preset}`;
    if (key === this.lastReport) return;
    this.lastReport = key;
    this.onView({ preset, azimuth, elevation, zoom });
  }
}
