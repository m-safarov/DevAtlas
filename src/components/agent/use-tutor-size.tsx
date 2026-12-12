import { useEffect, useRef, useState } from 'react';
import { GripVertical } from 'lucide-react';
const DEFAULT_WIDTH = 440;
const MIN_WIDTH = 360;
const MAX_WIDTH = 920;
const MOBILE_WIDTH = 640;
const WIDTH_KEY = 'devatlas:tutor-panel-width';

function storedWidth() {
  if (typeof window === 'undefined') return DEFAULT_WIDTH;
  try {
    const width = Number(window.localStorage.getItem(WIDTH_KEY));
    if (Number.isFinite(width) && width >= MIN_WIDTH && width <= MAX_WIDTH) return width;
  } catch {
    return DEFAULT_WIDTH;
  }
  return DEFAULT_WIDTH;
}

function rememberWidth(width: number) {
  try {
    window.localStorage.setItem(WIDTH_KEY, String(width));
  } catch {
    return;
  }
}

export function useTutorSize(open: boolean, label: string) {
  const [preferredWidth, setPreferredWidth] = useState(storedWidth);
  const [viewportWidth, setViewportWidth] = useState(() =>
    typeof window === 'undefined' ? 0 : window.innerWidth,
  );
  const drag = useRef<{
    pointer: number;
    startX: number;
    startWidth: number;
    width: number;
  } | null>(null);
  const canResize = viewportWidth > MOBILE_WIDTH;
  const maxWidth = Math.min(MAX_WIDTH, Math.max(MIN_WIDTH, viewportWidth - 48));
  const panelWidth = Math.min(preferredWidth, maxWidth);
  useEffect(() => {
    if (!open) return;
    const update = () => {
      if (window.innerWidth <= MOBILE_WIDTH) drag.current = null;
      setViewportWidth(window.innerWidth);
    };
    update();
    window.addEventListener('resize', update);
    return () => {
      drag.current = null;
      window.removeEventListener('resize', update);
    };
  }, [open]);
  function clampWidth(width: number) {
    return Math.min(maxWidth, Math.max(MIN_WIDTH, Math.round(width)));
  }

  function finishDrag(pointer: number) {
    const current = drag.current;
    if (!current || current.pointer !== pointer) return;
    drag.current = null;
    if (current.width !== current.startWidth) rememberWidth(current.width);
  }

  const handle = canResize && (
    <div
      className="tutor-resize"
      role="separator"
      tabIndex={0}
      aria-label={label}
      aria-controls="tutor-panel"
      aria-orientation="vertical"
      aria-valuemin={MIN_WIDTH}
      aria-valuemax={maxWidth}
      aria-valuenow={panelWidth}
      onPointerDown={(event) => {
        if (event.button !== 0 || drag.current) return;
        event.preventDefault();
        const handle = event.currentTarget;
        handle.focus({ preventScroll: true });
        handle.setPointerCapture(event.pointerId);
        drag.current = {
          pointer: event.pointerId,
          startX: event.clientX,
          startWidth: panelWidth,
          width: panelWidth,
        };
      }}
      onPointerMove={(event) => {
        const current = drag.current;
        if (!current || event.pointerId !== current.pointer) return;
        const width = clampWidth(current.startWidth + current.startX - event.clientX);
        current.width = width;
        setPreferredWidth(width);
      }}
      onPointerUp={(event) => finishDrag(event.pointerId)}
      onPointerCancel={(event) => finishDrag(event.pointerId)}
      onLostPointerCapture={(event) => finishDrag(event.pointerId)}
      onKeyDown={(event) => {
        const step = event.shiftKey ? 64 : 24;
        let width: number;
        if (event.key === 'ArrowLeft') width = panelWidth + step;
        else if (event.key === 'ArrowRight') width = panelWidth - step;
        else if (event.key === 'Home') width = MIN_WIDTH;
        else if (event.key === 'End') width = maxWidth;
        else return;
        event.preventDefault();
        const next = clampWidth(width);
        setPreferredWidth(next);
        rememberWidth(next);
      }}
    >
      <GripVertical size={16} aria-hidden="true" />
    </div>
  );
  return { panelWidth: canResize ? panelWidth : undefined, handle };
}
