import * as THREE from 'three';
import type { VoicePhase } from '@/components/agent/use-voice-assistant';

type Signal = { phase?: VoicePhase; audioLevel: number };
type Animate = (time: number, dt: number, signal: Signal) => void;

function glassStack(scene: THREE.Scene): Animate {
  const stack = new THREE.Group();
  scene.add(stack);
  const shape = new THREE.Shape();
  shape.moveTo(-0.6, -0.76);
  shape.lineTo(0.6, -0.76);
  shape.quadraticCurveTo(0.76, -0.76, 0.76, -0.6);
  shape.lineTo(0.76, 0.6);
  shape.quadraticCurveTo(0.76, 0.76, 0.6, 0.76);
  shape.lineTo(-0.6, 0.76);
  shape.quadraticCurveTo(-0.76, 0.76, -0.76, 0.6);
  shape.lineTo(-0.76, -0.6);
  shape.quadraticCurveTo(-0.76, -0.76, -0.6, -0.76);
  const slab = new THREE.ExtrudeGeometry(shape, {
    depth: 0.055,
    bevelSegments: 4,
    bevelSize: 0.037,
    bevelThickness: 0.037,
    curveSegments: 6,
  });
  const plates = [0x47c7ed, 0x8362fc, 0xaa99fc].map((color) => {
    const plate = new THREE.Mesh(
      slab,
      new THREE.MeshStandardMaterial({
        color,
        metalness: 0.3,
        roughness: 0.2,
        transparent: true,
        opacity: 0.8,
      }),
    );
    stack.add(plate);
    return plate;
  });
  const metal = new THREE.MeshStandardMaterial({
    color: 0xffca71,
    emissive: 0x915924,
    metalness: 0.52,
    roughness: 0.25,
  });
  for (const side of [-1, 1]) {
    const points = [
      [0.18, 0.32],
      [0.48, 0],
      [0.18, -0.32],
    ].map(([x, y]) =>
      new THREE.Vector3(side * x, y, 0.135).applyAxisAngle(
        new THREE.Vector3(0, 0, 1),
        -Math.PI / 4,
      ),
    );
    plates[2].add(
      new THREE.Mesh(
        new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points), 16, 0.06, 8, false),
        metal,
      ),
    );
  }
  return (time) => {
    stack.position.y = Math.sin(time * 1.95) * 0.08;
    stack.rotation.set(
      -1 + Math.sin(time * 1.32) * 0.075,
      Math.cos(time * 0.95) * 0.18,
      Math.PI / 4 + Math.sin(time * 1.37) * 0.16,
    );
    plates.forEach((plate, i) => {
      plate.position.z = (i - 1) * 0.46 + 0.085 * Math.sin(time * 2.5 - i * 0.98);
    });
  };
}

const colors = {
  idle: new THREE.Color(0xffbd68),
  listening: new THREE.Color(0x66e7ff),
  speaking: new THREE.Color(0x6affc3),
  thinking: new THREE.Color(0xca9aff),
};

function voiceCrystal(scene: THREE.Scene): Animate {
  const crystal = new THREE.Group();
  scene.add(crystal);
  const core = new THREE.Mesh(
    new THREE.SphereGeometry(0.77, 48, 32),
    new THREE.ShaderMaterial({
      uniforms: { tint: { value: colors.idle.clone() }, clock: { value: 0 }, volume: { value: 0 } },
      vertexShader: `
      varying vec3 normalView;
      varying vec3 point;
      void main() {
        point = position;
        normalView = normalMatrix * normal;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.);
      }
    `,
      fragmentShader: `
      varying vec3 normalView;
      varying vec3 point;
      uniform vec3 tint;
      uniform float clock, volume;
      void main() {
        vec3 n = normalize(normalView);
        float rim = pow(1. - max(0., n.z), 1.9);
        float reflection = pow(max(0., dot(n,normalize(vec3(-.48,.72,.5)))), 22.);
        float band = point.y + (.22 + .13 * volume) * sin(4. * point.x + clock + point.z * 1.6);
        float refraction = abs(band + .12 * cos(point.x * 3. - clock));
        float glow = .045 / (.045 + refraction);
        vec3 base = mix(vec3(.012,.008,.05), vec3(.18,.064,.43), .46 + .44 * sin(4. * band + clock * .3));
        vec3 color = base + tint * (glow * (.72 + volume) + .24 * max(0., n.y));
        color += mix(tint, vec3(.65,.78,1.), .5 + .5 * n.x) * rim * 1.75 + reflection * .94;
        gl_FragColor = vec4(color, 1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
    }),
  );
  crystal.add(core);
  // A twisted strip passes in front of the crystal and disappears behind it.
  const ribbons = [0xffc67c, 0xb49aff, 0xffedc0].map((color, index) => {
    const geometry = new THREE.PlaneGeometry(1, 1, 96, 6);
    const position = geometry.attributes.position;
    for (let i = 0; i < position.count; i++) {
      const angle = (position.getX(i) + 0.5) * Math.PI * 2;
      const across = position.getY(i);
      const twist = angle * 3 + index * 2;
      const radius = 1 + across * 0.19 * Math.cos(twist) + 0.07 * Math.sin(twist * 2);
      position.setXYZ(
        i,
        Math.cos(angle) * radius,
        Math.sin(angle) * radius,
        0.28 * Math.sin(twist) + 0.2 * across * Math.sin(twist),
      );
    }
    geometry.computeVertexNormals();
    const sheet = new THREE.Mesh(
      geometry,
      new THREE.MeshStandardMaterial({
        color,
        side: THREE.DoubleSide,
        metalness: 0.44,
        roughness: 0.22,
        transparent: true,
        emissive: color,
        emissiveIntensity: 0.2,
        opacity: 0.8,
        depthWrite: false,
      }),
    );
    crystal.add(sheet);
    return sheet;
  });
  const stars = new THREE.BufferGeometry();
  const coords = new Float32Array(60 * 3);
  for (let i = 0; i < 60; i++) {
    const angle = i * 2.4;
    const radius = 1.04 + 0.25 * Math.cos(i * 6.01);
    coords.set(
      [Math.cos(angle) * radius, Math.sin(angle) * radius, 0.46 * Math.sin(i * 1.5)],
      i * 3,
    );
  }
  stars.setAttribute('position', new THREE.BufferAttribute(coords, 3));
  const dust = new THREE.Points(stars, new THREE.PointsMaterial({ color: 0xffe6b1, size: 0.025 }));
  crystal.add(dust);
  let energy = 0;
  return (time, dt, { phase = 'idle', audioLevel }) => {
    const input = Math.min(1, Math.max(0, audioLevel));
    energy = THREE.MathUtils.damp(energy, input, input > energy ? 16 : 5, dt);
    const uniforms = core.material.uniforms;
    uniforms.tint.value.lerp(colors[phase], 1 - Math.exp(-dt * 6));
    uniforms.clock.value = time * 1.3;
    uniforms.volume.value = energy;
    crystal.position.y = 0.076 * Math.sin(time * 1.7);
    crystal.rotation.y = 0.22 * Math.sin(time * 0.72);
    core.scale.setScalar(1 + energy * 0.16);
    dust.rotation.z = time * -0.15;
    ribbons.forEach((sheet, i) => {
      sheet.rotation.set(
        0.97 + i * 0.29,
        Math.cos(time * 0.43 + i) * 0.32,
        0.62 * i + time * (0.19 + i * 0.06),
        'ZXY',
      );
      sheet.scale.setScalar(1 + 0.03 * Math.sin(time * 2.6 + i) + energy * 0.115);
      sheet.material.emissiveIntensity = 0.16 + energy * 0.48;
    });
  };
}

export function createMarkScene(size: number, mentor: boolean) {
  const renderer = new THREE.WebGLRenderer({
    antialias: true,
    alpha: true,
    powerPreference: 'low-power',
  });
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 12);
  camera.position.z = 5;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(size, size);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  const warm = new THREE.DirectionalLight(0xffebcb, 3.6);
  warm.position.set(-3, 5, 4);
  const edge = new THREE.DirectionalLight(0x80dfff, 5);
  edge.position.set(2, 1, -3);
  scene.add(new THREE.HemisphereLight(0xece6ff, 0x786edc, 1.6), warm, edge);
  const update = mentor ? voiceCrystal(scene) : glassStack(scene);
  return {
    canvas: renderer.domElement,
    draw(time: number, dt: number, signal: Signal) {
      update(time, dt, signal);
      renderer.render(scene, camera);
    },
    dispose() {
      const resources = new Set<THREE.Material | THREE.BufferGeometry>();
      scene.traverse((object) => {
        if (object instanceof THREE.Mesh || object instanceof THREE.Points) {
          resources.add(object.geometry);
          resources.add(object.material);
        }
      });
      resources.forEach((resource) => resource.dispose());
      renderer.dispose();
      renderer.domElement.remove();
    },
  };
}

export type MarkScene = ReturnType<typeof createMarkScene>;
