'use client';

import dynamic from 'next/dynamic';
import {
  Component,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type MutableRefObject,
  type ReactNode,
} from 'react';
import { OrbitalPoster } from './orbital-poster';
import { useVisible } from '@/lib/use-visible';
import { canUse3D } from '@/lib/webgl-support';
import type { ComputerVariant, ScenePointer } from './computer-scene';

// three.js loads only when the stage comes near the screen, after the first paint.
const ComputerScene = dynamic(() => import('./computer-scene'), {
  ssr: false,
  loading: () => null,
});

type Mode = 'pending' | '3d' | 'flat';

// A failed renderer (including context creation) must leave the page usable.
class StageBoundary extends Component<
  { children: ReactNode; onFail: () => void },
  { failed: boolean }
> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch() {
    this.props.onFail();
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

/**
 * The flat computer: the same app window in a brushed studio monitor. Used before the 3D scene
 * is ready, without WebGL, on weak devices and when WebGL is lost.
 */
function LaptopPoster({ screen }: { screen: ReactNode }) {
  const frame = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0);

  useLayoutEffect(() => {
    const element = frame.current;
    if (!element) return;
    const update = () => setScale(element.clientWidth / 1000);
    update();
    const observer = new ResizeObserver(update);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  return (
    <div className="laptop-poster">
      <div className="laptop-lid">
        <div ref={frame} className="relative aspect-[1000/625] overflow-hidden rounded-[3%]">
          <div
            className="absolute top-0 left-0 origin-top-left"
            style={{ transform: `scale(${scale || 0.56})` }}
          >
            {screen}
          </div>
        </div>
      </div>
      <div className="laptop-deck" />
    </div>
  );
}

/**
 * Hero and scroll story stage for the 3D computer. Rendering stops off screen
 * (IntersectionObserver → frameloop "never"), reduced motion gets a still frame,
 * and weak or WebGL-less devices keep the flat computer.
 */
export function ComputerStage({
  variant,
  screen,
  progress,
  className,
}: {
  variant: ComputerVariant;
  screen?: ReactNode;
  progress?: MutableRefObject<number>;
  className: string;
}) {
  const [stageRef, visible, ever] = useVisible<HTMLDivElement>('0px');
  const [mode, setMode] = useState<Mode>('pending');
  const [ready, setReady] = useState(false);
  const [motion, setMotion] = useState(false);
  const [compact, setCompact] = useState(false);
  const fixed = useRef(0);
  const pointer = useRef<ScenePointer>({ x: 0, y: 0 });
  const overlay = useRef<HTMLDivElement>(null);
  const placeScreen = useCallback((transform: string, opacity: number) => {
    const element = overlay.current;
    if (!element) return;
    if (element.style.transform !== transform) element.style.transform = transform;
    const opacityValue = String(opacity);
    if (element.style.opacity !== opacityValue) element.style.opacity = opacityValue;
  }, []);

  useEffect(() => {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
    const small = window.matchMedia('(max-width: 767px)');
    const update = () => {
      setMotion(!reduce.matches);
      setCompact(small.matches);
    };
    update();
    reduce.addEventListener('change', update);
    small.addEventListener('change', update);
    return () => {
      reduce.removeEventListener('change', update);
      small.removeEventListener('change', update);
    };
  }, []);

  useEffect(() => {
    if (!ever || !motion || mode !== 'pending') return;
    // Defer the capability probe until the visitor can see this stage.
    queueMicrotask(() => setMode(canUse3D() ? '3d' : 'flat'));
  }, [ever, mode, motion]);

  // Parallax from the mouse, or from tilting a phone. Values stay in a ref: no re-render.
  useEffect(() => {
    if (!motion || mode !== '3d' || !visible) return;
    const current = pointer.current;
    const onMove = (event: PointerEvent) => {
      if (event.pointerType === 'touch') return;
      current.x = (event.clientX / window.innerWidth) * 2 - 1;
      current.y = (event.clientY / window.innerHeight) * 2 - 1;
    };
    const onTilt = (event: DeviceOrientationEvent) => {
      if (event.gamma === null || event.beta === null) return;
      current.x = Math.max(-1, Math.min(1, event.gamma / 30));
      current.y = Math.max(-1, Math.min(1, (event.beta - 45) / 30));
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('deviceorientation', onTilt, { passive: true });
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('deviceorientation', onTilt);
      current.x = 0;
      current.y = 0;
    };
  }, [motion, mode, visible]);

  const show3d = mode === '3d' && motion;
  const onFail = () => {
    setReady(false);
    setMode('flat');
  };
  return (
    <div
      ref={stageRef}
      className={`relative isolate overflow-hidden ${className}`}
      aria-hidden="true"
    >
      {(!ready || !show3d) && (
        <div className="absolute inset-0">
          {variant === 'hero' ? <OrbitalPoster /> : <LaptopPoster screen={screen} />}
        </div>
      )}
      {show3d && (
        <div className={`absolute inset-0 ${ready ? 'opacity-100' : 'opacity-0'}`}>
          <StageBoundary onFail={onFail}>
            <ComputerScene
              variant={variant}
              placeScreen={placeScreen}
              progress={progress ?? fixed}
              pointer={pointer}
              visible={visible}
              compact={compact}
              onReady={() => setReady(true)}
              onFail={onFail}
            />
          </StageBoundary>
          {/* The real app window, glued onto the monitor glass by the scene every frame. */}
          {screen && (
            <div
              ref={overlay}
              className="pointer-events-none absolute top-0 left-0 origin-top-left"
              style={{ transform: 'scale(0)', opacity: 0 }}
            >
              {screen}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
