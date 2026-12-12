'use client';

import { useEffect, useMemo, useRef, type MutableRefObject } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Environment, Lightformer } from '@react-three/drei';
import { Vector3, type Camera, type Group, type DirectionalLight } from 'three';
import { quadToCssMatrix } from '@/lib/webgl-support';
import { OrbitalEmblem } from './orbital-emblem';
import { laptopPose, stageScale, stageDamping } from './stage-motion';
import { LaptopHardware } from './laptop-hardware';

export type ComputerVariant = 'hero' | 'story';
export type ScenePointer = { x: number; y: number };

type SceneProps = {
  variant: ComputerVariant;
  /**
   * The 1000×625 px app window. It is ordinary React DOM laid over the canvas; every frame
   * its CSS matrix3d is set so it sits exactly on the monitor glass (no portal into the canvas).
   */
  placeScreen: (transform: string, opacity: number) => void;
  /** 0 → 1: real scroll progress for both hero scroll parallax and laptop story. */
  progress: MutableRefObject<number>;
  /** Mouse or device tilt, −1 → 1 on both axes. */
  pointer: MutableRefObject<ScenePointer>;
  visible: boolean;
  compact: boolean;
  onReady: () => void;
  onFail: () => void;
};

// The screen glass is 3.96 × 2.475 units: the same 1.6 ratio as the 1000×625 px window.
const SCREEN_W = 3.96;
const SCREEN_H = 2.475;
const SCREEN_Y = 0.07;
const SCREEN_Z = 0.09;
const SCREEN_PX = { width: 1000, height: 625 };
// Top-left, top-right, bottom-right, bottom-left corners of the glass in monitor space.
const CORNERS = [
  [-SCREEN_W / 2, SCREEN_Y + SCREEN_H / 2],
  [SCREEN_W / 2, SCREEN_Y + SCREEN_H / 2],
  [SCREEN_W / 2, SCREEN_Y - SCREEN_H / 2],
  [-SCREEN_W / 2, SCREEN_Y - SCREEN_H / 2],
] as const;

function projectGlass(
  screen: Group,
  camera: Camera,
  { width, height }: { width: number; height: number },
  corner: Vector3,
) {
  camera.updateMatrixWorld();
  screen.updateWorldMatrix(true, false);
  const quad = CORNERS.map(([x, y]) => {
    corner.set(x, y, SCREEN_Z).applyMatrix4(screen.matrixWorld).project(camera);
    return [((corner.x + 1) / 2) * width, ((1 - corner.y) / 2) * height] as [number, number];
  });
  return quadToCssMatrix(quad, SCREEN_PX.width, SCREEN_PX.height);
}

function FloatingObject({ variant, placeScreen, progress, pointer }: SceneProps) {
  const rig = useRef<Group>(null);
  const lid = useRef<Group>(null);
  const hinge = useRef<Group>(null);
  const key = useRef<DirectionalLight>(null);
  const corner = useMemo(() => new Vector3(), []);
  const pose = useRef({ time: 0, x: 0, y: 0, scroll: 0 });
  const story = variant === 'story';

  useFrame(({ camera, size }, delta) => {
    const model = rig.current;
    if (!model || !key.current) return;

    // Framerate-independent exponential damping: balanced on both fast and slow scroll.
    const state = pose.current;
    const damp = stageDamping(delta);
    state.time += Math.min(delta, 0.05);
    state.x += (pointer.current.x - state.x) * damp;
    state.y += (pointer.current.y - state.y) * damp;
    state.scroll += (progress.current - state.scroll) * damp;
    const { time, x, y, scroll } = state;
    const scale = stageScale(story, size.width / size.height);
    model.scale.setScalar(scale);
    // Move the light independently of the object so the bevels catch a travelling glint.
    key.current.position.x = -2 + 3 * Math.sin(time * 0.44);

    if (!story) {
      model.position.set(
        0.037 * Math.sin(time * 0.58),
        0.12 + 0.073 * Math.sin(time * 0.91) + 0.24 * scroll,
        -0.63 * scroll,
      );
      model.rotation.set(
        -0.02 + 0.06 * y + 0.044 * Math.sin(time * 0.54),
        -0.065 + 0.12 * x + 0.06 * Math.cos(time * 0.66) + 0.33 * scroll,
        0.025 * Math.sin(time * 0.46) + 0.26 * scroll,
      );
      return;
    }

    if (!lid.current || !hinge.current) return;
    const { hinge: angle, pitch, yaw, roll } = laptopPose(scroll);
    hinge.current.rotation.x = angle;
    model.rotation.set(pitch + 0.019 * y, yaw + 0.052 * x + 0.027 * Math.sin(time * 0.65), roll);
    model.position.set(
      0,
      scale * (0.38 + 0.4 * angle + 0.044 * Math.sin(time * 1.12)),
      -0.28 - 0.48 * angle,
    );
    placeScreen(projectGlass(lid.current, camera, size, corner), 1);
  });

  return (
    <>
      <directionalLight ref={key} color="#ffe8bc" position={[-2, 4.8, 5.4]} intensity={2.3} />
      <group ref={rig}>
        {story ? <LaptopHardware screenRef={lid} hingeRef={hinge} /> : <OrbitalEmblem />}
      </group>
    </>
  );
}

function SceneReady({ onReady }: { onReady: () => void }) {
  const frame = useRef<number | null>(null);

  useFrame(() => {
    // Keep the flat scene visible until the canvas has submitted its first frame.
    if (frame.current === null) frame.current = requestAnimationFrame(onReady);
  });
  useEffect(() => {
    return () => {
      if (frame.current !== null) cancelAnimationFrame(frame.current);
      frame.current = null;
    };
  }, []);
  return null;
}

export default function ComputerScene(props: SceneProps) {
  const { visible, compact, onReady, onFail } = props;

  // Procedural studio Lightformers cast crisp specular reflections onto aluminum & glass with zero network fetches.
  const studio = useMemo(
    () => (
      <Environment resolution={64} frames={1}>
        <Lightformer
          form="rect"
          intensity={5.2}
          color="#fff0cd"
          position={[0, 4.5, 3]}
          scale={[9, 2, 1]}
        />
        <Lightformer
          form="rect"
          intensity={2.7}
          color="#a196ff"
          position={[-5, 1, 1]}
          scale={[2.6, 6, 1]}
        />
        <Lightformer
          form="rect"
          intensity={3}
          color="#82e6ff"
          position={[5, 1, 1]}
          scale={[2.6, 6, 1]}
        />
        <Lightformer
          form="ring"
          intensity={2.2}
          color="#fff3e0"
          position={[0, -1.5, 5]}
          scale={[6, 3, 1]}
        />
      </Environment>
    ),
    [],
  );

  return (
    <Canvas
      camera={{ position: [0, 0, 10], fov: 30.8, near: 0.1, far: 40 }}
      dpr={compact ? [1, 1.25] : [1, 1.6]}
      frameloop={visible ? 'always' : 'never'}
      gl={{ alpha: true, antialias: true, powerPreference: 'default' }}
      style={{ pointerEvents: 'none' }}
      onCreated={({ gl }) => {
        gl.domElement.addEventListener(
          'webglcontextlost',
          (event) => {
            event.preventDefault();
            onFail();
          },
          { once: true },
        );
      }}
    >
      {/* Balanced 3-point studio lighting: Warm key + Cobalt fill + Sky-Cyan rim */}
      <hemisphereLight args={['#fff8e9', '#9e8ccf', 1.65]} />
      <directionalLight position={[4.6, 1.4, 4.8]} intensity={1.5} color="#acb5ff" />
      <directionalLight position={[-4, 2, -4]} intensity={2.8} color="#8cedff" />
      {studio}
      <FloatingObject {...props} />
      <SceneReady onReady={onReady} />
    </Canvas>
  );
}
