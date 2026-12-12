import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Shape, type Group, type Mesh, type ShaderMaterial } from 'three';

// The lens has no external textures. A view-dependent rim, two refracted
// bands and a reflected softbox share the same normal as the physical globe.
const lensVertex = `
  varying vec3 viewNormal;
  varying vec3 toCamera;
  varying vec3 local;
  void main() {
    viewNormal = normalMatrix * normal;
    local = normal;
    vec4 eye = modelViewMatrix * vec4(position, 1.);
    toCamera = -eye.xyz;
    gl_Position = projectionMatrix * eye;
  }
`;

const lensFragment = `
  uniform float time;
  varying vec3 viewNormal;
  varying vec3 toCamera;
  varying vec3 local;
  float beam(float d, float spread) {
    return exp(-abs(d) * spread);
  }
  float segment(vec2 p, vec2 a, vec2 b) {
    vec2 span = b - a;
    return length(p - a - span * clamp(dot(p - a, span) / dot(span, span), 0., 1.));
  }
  void main() {
    vec3 n = normalize(viewNormal);
    vec3 v = normalize(toCamera);
    float edge = 1. - clamp(dot(n, v), 0., 1.);
    vec3 light = reflect(-v, n);
    vec2 uv = local.xy;
    float bend = .06 * sin(time * .45 + uv.x * 3.) - .16 * edge;
    float wave = uv.y - .36 * sin(2.45 * uv.x + .27) + bend + .07;
    float arc = uv.y + .4 * cos(uv.x * 2.1 + 1.1) + bend - .18;
    vec3 cyan = vec3(.28,.84,1.);
    vec3 lilac = vec3(.58,.42,.98);
    vec3 rose = vec3(.97,.52,.71);
    vec3 glow = mix(cyan, rose, .5 + .5 * sin(n.x * 2.1 - n.y * 1.6));
    vec3 col = mix(vec3(.035,.047,.13), vec3(.12,.18,.38), .5 + n.y * .5);
    col += (beam(wave, 6.) * .34 + beam(wave, 134.) * .34) * glow;
    col += (beam(arc, 12.) * .19 + beam(arc, 106.) * .22) * lilac;
    col += glow * edge * .45;
    col += glow * (beam(edge - .575, 21.) * .35 + beam(edge - .705, 86.) * .65);
    col += pow(edge, 6.) * .75;
    vec2 p = uv * 1.33 + vec2(-.018,.066);
    float shade = min(
      segment(p, vec2(-.18, -.64), vec2(.18, .64)),
      segment(abs(p), vec2(.87, 0.), vec2(.4, .39))
    );
    col *= .55 + .45 * smoothstep(.0, .22, shade);
    vec3 reflected = normalize(vec3(-.48, .86, -.12));
    float spot = dot(light, reflected);
    col += vec3(.52,.81,1.) * (.25 * pow(max(0., spot), 9.) + .82 * pow(max(0., spot), 100.));
    float strip = beam(light.z + .19, 9.) * smoothstep(.66,.98, spot);
    col += strip * vec3(.87,.96,1.);

    col += vec3(1.,.8,.62) * pow(max(0., dot(light, normalize(vec3(.73, -.58, -.2)))), 55.);
    gl_FragColor = vec4(col, 1.);
  }
`;

// A continuous chamfer on each extruded glyph catches the moving key light.
function Glyph({ slash = false }: { slash?: boolean }) {
  const shape = useMemo(() => {
    const path = new Shape();
    const points = slash
      ? [
          [-0.22, -0.63],
          [-0.11, -0.66],
          [0.22, 0.63],
          [0.11, 0.66],
        ]
      : [
          [-0.45, 0.45],
          [-0.35, 0.34],
          [-0.76, 0],
          [-0.35, -0.34],
          [-0.45, -0.45],
          [-0.94, -0.04],
          [-0.94, 0.04],
        ];
    for (const [i, [x, y]] of points.entries()) {
      if (!i) path.moveTo(x, y);
      else path.lineTo(x, y);
    }
    path.closePath();
    return path;
  }, [slash]);
  return (
    <mesh>
      <extrudeGeometry
        args={[shape, { depth: 0.085, bevelThickness: 0.034, bevelSize: 0.028, bevelSegments: 5 }]}
      />
      <meshPhysicalMaterial
        color="#ffcf86"
        emissive="#db8842"
        emissiveIntensity={0.32}
        roughness={0.2}
        metalness={0.77}
        clearcoat={0.86}
        onBeforeCompile={(shader) => {
          // A rolled metal face reflects alternating warm and cool studio panels.
          shader.vertexShader =
            'varying float sweep;\n' +
            shader.vertexShader.replace(
              '#include <begin_vertex>',
              '#include <begin_vertex>\nsweep = position.y + .16 * position.x;',
            );
          shader.fragmentShader =
            'varying float sweep;\n' +
            shader.fragmentShader.replace(
              '#include <opaque_fragment>',
              `
              float streak = .5 + .5 * cos(10. * sweep + 4. * normal.x);
              outgoingLight = outgoingLight * (.67 + .43 * streak) + vec3(1.,.88,.58) * .68 * pow(streak, 8.);
              #include <opaque_fragment>
            `,
            );
        }}
      />
    </mesh>
  );
}

function Rail({
  gold,
  radius,
  tilt,
  roll,
  phase,
  speed,
}: {
  gold: boolean;
  radius: number;
  tilt: number;
  roll: number;
  phase: number;
  speed: number;
}) {
  const pivot = useRef<Group>(null);
  useFrame((_, delta) => {
    if (pivot.current) pivot.current.rotation.z += Math.min(delta, 0.05) * speed;
  });
  return (
    <group rotation={[tilt, 0, roll, 'ZXY']}>
      <mesh>
        <torusGeometry args={[radius, gold ? 0.013 : 0.009, 8, 192]} />
        <meshStandardMaterial
          color={gold ? '#ffd699' : '#acd7ff'}
          emissive={gold ? '#e49950' : '#8e9dff'}
          emissiveIntensity={0.37}
          roughness={0.16}
          metalness={0.88}
        />
      </mesh>
      <group ref={pivot} rotation-z={phase}>
        <mesh position-x={radius}>
          <sphereGeometry args={[gold ? 0.175 : 0.115, 32, 24]} />
          <meshPhysicalMaterial
            roughness={0.15}
            metalness={0.7}
            clearcoat={1}
            color={gold ? '#977cff' : '#f8cf99'}
          />
        </mesh>
        <mesh position-x={-radius}>
          <sphereGeometry args={[gold ? 0.09 : 0.145, 32, 24]} />
          <meshPhysicalMaterial
            color={gold ? '#ffe7b8' : '#a1eaff'}
            roughness={0.13}
            metalness={0.77}
            clearcoat={1}
          />
        </mesh>
      </group>
    </group>
  );
}

export function OrbitalEmblem() {
  const surface = useRef<ShaderMaterial>(null);
  const glint = useRef<Mesh>(null);
  const uniforms = useMemo(() => ({ time: { value: 0 } }), []);
  useFrame((_, delta) => {
    if (!surface.current || !glint.current) return;
    const time = surface.current.uniforms.time;
    time.value += Math.min(delta, 0.05);
    glint.current.scale.setScalar(
      0.45 + 0.55 * Math.pow(0.5 + 0.5 * Math.cos(time.value * 1.45), 4),
    );
  });
  return (
    <>
      <mesh>
        <sphereGeometry args={[1.37, 96, 64]} />
        <shaderMaterial
          ref={surface}
          vertexShader={lensVertex}
          fragmentShader={lensFragment}
          uniforms={uniforms}
        />
      </mesh>
      <group position-z={1.39} rotation-z={0.055} scale={0.92}>
        <Glyph />
        <group rotation-z={Math.PI}>
          <Glyph />
        </group>
        <Glyph slash />
      </group>
      <Rail gold radius={2.45} tilt={-1.02} roll={0.45} phase={0.32} speed={0.19} />
      <Rail gold={false} radius={2.21} tilt={-0.88} roll={-0.62} phase={0.18} speed={-0.13} />
      <mesh ref={glint} position={[-0.82, 1.08, 0.38]}>
        <planeGeometry args={[1.3, 1.3]} />
        <shaderMaterial
          transparent
          depthWrite={false}
          vertexShader={`
            varying vec2 vUv;
            void main() {
              vUv = uv - .5;
              vec4 center = modelViewMatrix * vec4(0., 0., 0., 1.);
              center.xy += position.xy * length(modelViewMatrix[0].xyz);
              gl_Position = projectionMatrix * center;
            }
          `}
          fragmentShader={`
            varying vec2 vUv;
            void main() {
              vec2 d = abs(vUv);
              float halo = .75 * exp(-length(d) * 13.);
              float rays = exp(-d.x * 10. - d.y * 280.) + exp(-d.y * 17. - d.x * 190.);
              gl_FragColor = vec4(.88, .97, 1., min(1., halo + rays));
            }
          `}
        />
      </mesh>
    </>
  );
}
