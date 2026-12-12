'use client';

import { useEffect, useRef } from 'react';

/** Shift only the luminous foreground. The sky and the content stay fixed. */
export function Atmosphere() {
  const layer = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const ribbon = layer.current;
    if (!ribbon || !window.matchMedia) return;
    const motion = window.matchMedia('(pointer: fine) and (prefers-reduced-motion: no-preference)');
    let frame = 0;
    function move(event: PointerEvent) {
      if (frame || !motion.matches || event.pointerType !== 'mouse') return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        const x = (event.clientX / innerWidth - 0.5) * 26;
        const y = (event.clientY / innerHeight - 0.5) * 18;
        if (ribbon) ribbon.style.transform = `translate3d(${x}px,${y}px,0)`;
      });
    }
    window.addEventListener('pointermove', move, { passive: true });
    return () => {
      window.removeEventListener('pointermove', move);
      cancelAnimationFrame(frame);
    };
  }, []);
  return (
    <div className="atlas-sky" aria-hidden="true">
      <div ref={layer} />
    </div>
  );
}
