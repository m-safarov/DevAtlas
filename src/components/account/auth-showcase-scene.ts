import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { SHOWCASE_SLIDES } from '@/lib/auth-showcase-content';

const TAU = Math.PI * 2;

/** One local PBR studio scene. Geometry, textures and listeners are released on unmount. */
export function createShowcaseScene(host: HTMLDivElement, reducedMotion: boolean) {
  const canvas = document.createElement('canvas');
  const context = canvas.getContext('webgl2', {
    alpha: true,
    antialias: true,
    powerPreference: 'low-power',
  });
  if (!context) throw new Error('WebGL 2 unavailable');
  const renderer = new THREE.WebGLRenderer({ canvas, context, alpha: true, antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.95;
  const scene = new THREE.Scene();
  const room = new RoomEnvironment();
  const pmrem = new THREE.PMREMGenerator(renderer);
  const environment = pmrem.fromScene(room, 0.04);
  scene.environment = environment.texture;
  room.dispose();
  pmrem.dispose();
  const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 20);
  camera.position.z = 6.65;
  const key = new THREE.DirectionalLight(0xffead0, 3);
  key.position.set(-3, 5, 4);
  const rim = new THREE.DirectionalLight(0x87ebff, 3.8);
  rim.position.set(4, 1, -2);
  const fill = new THREE.DirectionalLight(0x8d81ff, 2.2);
  fill.position.set(2, -4, 3);
  scene.add(key, rim, fill);

  // The outer rings precess independently around an enamel compass dial.
  const compass = new THREE.Group();
  scene.add(compass);
  const gold = new THREE.MeshStandardMaterial({
    color: 0xf5be72,
    metalness: 0.88,
    roughness: 0.21,
  });
  const silver = new THREE.MeshStandardMaterial({
    color: 0xd3e8ff,
    metalness: 0.9,
    roughness: 0.17,
  });
  const ink = new THREE.MeshPhysicalMaterial({
    color: 0x142856,
    metalness: 0.64,
    roughness: 0.26,
    clearcoat: 1,
    clearcoatRoughness: 0.09,
  });
  const jewel = new THREE.MeshPhysicalMaterial({
    color: 0x5666d3,
    metalness: 0.42,
    roughness: 0.18,
    clearcoat: 0.5,
    iridescence: 0.41,
  });
  const luminous = new THREE.MeshStandardMaterial({
    color: 0xffedcf,
    emissive: 0xffc06d,
    emissiveIntensity: 1.2,
    roughness: 0.32,
    metalness: 0.68,
  });

  function ring(radius: number, wire: number, material: THREE.Material) {
    const mesh = new THREE.Mesh(new THREE.TorusGeometry(radius, wire, 10, 96), material);
    compass.add(mesh);
    return mesh;
  }
  const dial = new THREE.Mesh(new THREE.CylinderGeometry(1.01, 1.01, 0.18, 80), ink);
  dial.rotation.x = Math.PI / 2;
  compass.add(dial);
  ring(1.01, 0.055, gold).position.z = 0.08;
  ring(0.79, 0.016, silver).position.z = 0.1;
  ring(0.74, 0.012, luminous).position.z = 0.105;
  ring(1, 0.04, gold).position.z = -0.1;
  const crown = new THREE.Mesh(new THREE.SphereGeometry(0.73, 44, 24), jewel);
  crown.scale.z = 0.34;
  crown.position.z = 0.065;
  compass.add(crown);

  const ticks = new THREE.InstancedMesh(new THREE.BoxGeometry(), gold, 48);
  const tick = new THREE.Object3D();
  for (let i = 0; i < ticks.count; i++) {
    const angle = (i * TAU) / ticks.count;
    tick.rotation.z = angle;
    tick.position.set(-Math.sin(angle) * 0.88, Math.cos(angle) * 0.88, 0.115);
    tick.scale.set(i % 4 === 0 ? 0.038 : 0.019, i % 4 === 0 ? 0.123 : 0.061, 0.03);
    tick.updateMatrix();
    ticks.setMatrixAt(i, tick.matrix);
  }
  compass.add(ticks);

  // A pair of rounded gold chevrons floats just above the curved face.
  const rod = new RoundedBoxGeometry(0.423, 0.097, 0.091, 2, 0.033);
  for (const side of [-1, 1]) {
    for (const up of [-1, 1]) {
      const segment = new THREE.Mesh(rod, luminous);
      segment.position.set(side * 0.353, up * 0.143, 0.311);
      segment.rotation.z = -side * up * 0.82;
      compass.add(segment);
    }
  }
  const equator = ring(1.42, 0.034, gold);
  const meridian = ring(1.57, 0.022, silver);
  const glint = new THREE.Mesh(new THREE.OctahedronGeometry(0.129, 1), luminous);
  const satellite = new THREE.Mesh(new THREE.SphereGeometry(0.078, 20, 12), jewel);
  glint.position.set(1.42, 0, 0);
  satellite.position.set(0, 1.57, 0);
  equator.add(glint);
  meridian.add(satellite);
  const light = new THREE.PointLight(0xffdc99, 0.67, 1.9);
  glint.add(light);

  const accent = new THREE.Color();
  let elapsed = 0,
    lastFrame = 0,
    spinTime = 0;
  let frame = 0,
    visible = false,
    spinning = false,
    disposed = false;
  let yaw = 0,
    pitch = 0,
    targetYaw = 0,
    targetPitch = 0;
  const area = host.parentElement!;
  let press: { x: number; y: number } | null = null;

  function paint() {
    const turn = spinning ? TAU * (0.5 - 0.5 * Math.cos(Math.PI * spinTime)) : 0;
    compass.position.y = 0.11 * Math.sin(elapsed * 1.16);
    compass.rotation.set(
      0.14 + pitch + Math.sin(elapsed * 0.9) * 0.079,
      -0.32 + yaw + turn + Math.sin(elapsed * 0.65) * 0.16,
      -0.1,
    );
    equator.rotation.set(0.79 + 0.09 * Math.cos(elapsed), -0.23, -elapsed * 0.35);
    meridian.rotation.set(0.33, 0.97 + Math.sin(elapsed * 0.8) * 0.15, elapsed * 0.41);
    renderer.render(scene, camera);
  }
  function draw(now: number) {
    const dt = Math.min(0.05, (now - lastFrame) / 1000);
    lastFrame = now;
    elapsed += dt;
    if (spinning) {
      spinTime = Math.min(1, spinTime + dt / 1.32);
      if (spinTime >= 1) {
        spinning = false;
        host.dataset.spin = 'idle';
      }
    }
    yaw = THREE.MathUtils.damp(yaw, targetYaw, 6, dt);
    pitch = THREE.MathUtils.damp(pitch, targetPitch, 6, dt);
    jewel.color.lerp(accent, 1 - Math.exp(-5 * dt));
    paint();
    frame = requestAnimationFrame(draw);
  }
  function sync() {
    cancelAnimationFrame(frame);
    if (disposed || !visible || document.hidden || reducedMotion) return;
    lastFrame = performance.now();
    frame = requestAnimationFrame(draw);
  }
  function resize() {
    const w = host.clientWidth,
      h = host.clientHeight;
    if (!w || !h) return;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
    paint();
  }
  function setSlide(index: number) {
    accent.set(SHOWCASE_SLIDES[index].theme).lerp(new THREE.Color(0x112657), 0.84);
    if (reducedMotion || !elapsed) {
      jewel.color.copy(accent);
      paint();
    }
  }
  function spin() {
    if (spinning || reducedMotion || disposed) return;
    spinTime = 0;
    spinning = true;
    host.dataset.spin = 'running';
  }
  function pointer(event: PointerEvent) {
    const rect = host.getBoundingClientRect();
    const x = (event.clientX - rect.left) / rect.width - 0.5;
    const y = (event.clientY - rect.top) / rect.height - 0.5;
    const over = Math.hypot(x, y) < 0.42;
    targetYaw = over ? x * 1.3 : 0;
    targetPitch = over ? y * 1.1 : 0;
    area.dataset.sceneHover = String(over);
    return over;
  }
  function down(event: PointerEvent) {
    if (pointer(event) && event.button === 0) press = { x: event.clientX, y: event.clientY };
  }
  function up(event: PointerEvent) {
    if (press && pointer(event) && Math.hypot(event.clientX - press.x, event.clientY - press.y) < 8)
      spin();
    press = null;
  }
  function reset() {
    targetYaw = targetPitch = 0;
    press = null;
    delete area.dataset.sceneHover;
  }
  const observer = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    sync();
  });
  const resizeObserver = new ResizeObserver(resize);
  host.appendChild(canvas);
  resize();
  if (!reducedMotion) {
    observer.observe(host);
    document.addEventListener('visibilitychange', sync);
    area.addEventListener('pointermove', pointer);
    area.addEventListener('pointerdown', down);
    area.addEventListener('pointerup', up);
    area.addEventListener('pointercancel', reset);
    area.addEventListener('pointerleave', reset);
  }
  resizeObserver.observe(host);
  return {
    setSlide,
    spin,
    dispose() {
      disposed = true;
      cancelAnimationFrame(frame);
      observer.disconnect();
      resizeObserver.disconnect();
      document.removeEventListener('visibilitychange', sync);
      area.removeEventListener('pointermove', pointer);
      area.removeEventListener('pointerdown', down);
      area.removeEventListener('pointerup', up);
      area.removeEventListener('pointercancel', reset);
      area.removeEventListener('pointerleave', reset);
      reset();
      delete host.dataset.spin;
      const geometry = new Set<THREE.BufferGeometry>();
      compass.traverse((object) => {
        if (object instanceof THREE.Mesh) geometry.add(object.geometry);
      });
      geometry.forEach((item) => item.dispose());
      ticks.dispose();
      for (const material of [gold, silver, ink, jewel, luminous]) material.dispose();
      environment.dispose();
      renderer.dispose();
      canvas.remove();
    },
  };
}
