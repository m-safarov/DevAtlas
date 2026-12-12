'use client';

import { useEffect, useRef, type ReactNode } from 'react';
import { canUse3D } from '@/lib/webgl-support';
import type { VoicePhase } from '@/components/agent/use-voice-assistant';
import type { MarkScene } from './mark-scene';

type Props = {
  size: number;
  className?: string;
  phase?: VoicePhase;
  audioLevel?: number;
  children: ReactNode;
};

/** Keep the vector poster in place until the GPU has drawn a complete frame. */
export function SpatialMark({ size, className, phase, audioLevel = 0, children }: Props) {
  const host = useRef<HTMLSpanElement>(null);
  const voice = useRef({ phase, audioLevel });
  const mentor = phase !== undefined;
  useEffect(() => {
    voice.current = { phase, audioLevel };
  }, [phase, audioLevel]);

  useEffect(() => {
    const node = host.current;
    if (!node || !window.matchMedia) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (!reduced) return;
    let scene: MarkScene | undefined;
    let pending = 0;
    let frame = 0;
    let visible = true;
    let time = 0;
    let previous = 0;

    function release() {
      pending++;
      cancelAnimationFrame(frame);
      scene?.canvas.removeEventListener('webglcontextlost', release);
      scene?.dispose();
      scene = undefined;
      node?.removeAttribute('data-rendered');
    }

    function draw(now: number) {
      if (!scene || !visible || document.hidden) return;
      const elapsed = previous ? Math.min((now - previous) / 1000, 0.05) : 0;
      previous = now;
      time += elapsed;
      scene.draw(time, elapsed, voice.current);
      frame = requestAnimationFrame(draw);
    }
    function resume() {
      cancelAnimationFrame(frame);
      previous = 0;
      if (scene && visible && !document.hidden) frame = requestAnimationFrame(draw);
    }
    async function mount() {
      release();
      if (!node || reduced.matches || !canUse3D()) return;
      const version = pending;
      try {
        const { createMarkScene } = await import('./mark-scene');
        if (version !== pending || reduced.matches) return;
        scene = createMarkScene(size, mentor);
        scene.canvas.addEventListener('webglcontextlost', release);
        scene.draw(0, 0, voice.current);
        node.appendChild(scene.canvas);
        node.dataset.rendered = 'true';
        resume();
      } catch {
        if (version === pending) release();
      }
    }
    const observer =
      typeof IntersectionObserver === 'undefined'
        ? null
        : new IntersectionObserver(([entry]) => {
            visible = entry.isIntersecting;
            resume();
          });
    observer?.observe(node);
    document.addEventListener('visibilitychange', resume);
    reduced.addEventListener('change', mount);
    void mount();
    return () => {
      observer?.disconnect();
      document.removeEventListener('visibilitychange', resume);
      reduced.removeEventListener('change', mount);
      release();
    };
  }, [size, mentor]);

  return (
    <span
      ref={host}
      className={`spatial-mark ${className ?? ''}`}
      style={{ width: size, height: size }}
      aria-hidden="true"
      data-phase={phase}
    >
      {children}
    </span>
  );
}
