'use client';

import { useId } from 'react';
import type { VoicePhase } from './use-voice-assistant';

const PHASE_ACCENT: Record<VoicePhase, { primary: string; glow: string; ring: string }> = {
  idle: { primary: '#6366f1', glow: '#38bdf8', ring: '#818cf8' },
  listening: { primary: '#ef4444', glow: '#fb7185', ring: '#fda4af' },
  thinking: { primary: '#f59e0b', glow: '#38bdf8', ring: '#fbbf24' },
  speaking: { primary: '#10b981', glow: '#38bdf8', ring: '#34d399' },
};

export function AssistantPetAvatar({
  phase,
  size,
  level,
}: {
  phase: VoicePhase;
  size: number;
  level: number;
}) {
  const uid = useId();
  const accent = PHASE_ACCENT[phase];
  const mouthHeight =
    phase === 'speaking' ? 4 + Math.round(level * 12) : phase === 'listening' ? 6 : 3;
  const ringScale = phase === 'listening' ? 1.07 : phase === 'speaking' ? 1 + level * 0.14 : 1;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 120 120"
      fill="none"
      aria-hidden="true"
      className="block shrink-0 select-none"
    >
      <defs>
        <radialGradient id={`orb-${uid}`} cx="38%" cy="32%" r="65%">
          <stop offset="0%" stopColor="#e0e7ff" />
          <stop offset="38%" stopColor={accent.primary} />
          <stop offset="100%" stopColor="#0f172a" />
        </radialGradient>
        <radialGradient id={`halo-${uid}`} cx="50%" cy="50%" r="50%">
          <stop offset="45%" stopColor={accent.glow} stopOpacity="0.32" />
          <stop offset="100%" stopColor={accent.glow} stopOpacity="0" />
        </radialGradient>
      </defs>
      <circle cx="60" cy="60" r={54 * ringScale} fill={`url(#halo-${uid})`} />
      <ellipse
        cx="60"
        cy="60"
        rx="48"
        ry="18"
        transform={`rotate(${phase === 'thinking' ? 32 : -18} 60 60)`}
        stroke={accent.ring}
        strokeOpacity="0.7"
        strokeWidth="2.2"
      />
      <ellipse
        cx="60"
        cy="60"
        rx="42"
        ry="15"
        transform={`rotate(${phase === 'thinking' ? -36 : 24} 60 60)`}
        stroke={accent.glow}
        strokeOpacity="0.55"
        strokeWidth="1.6"
      />
      <circle
        cx="60"
        cy="60"
        r="32"
        fill={`url(#orb-${uid})`}
        stroke={accent.ring}
        strokeWidth="1.5"
      />
      <rect x="37" y="47" width="46" height="24" rx="12" fill="#060913" fillOpacity="0.88" />
      <circle cx="50" cy="57" r={phase === 'listening' ? 4.2 : 3.4} fill={accent.glow} />
      <circle cx="70" cy="57" r={phase === 'listening' ? 4.2 : 3.4} fill={accent.glow} />
      <rect
        x={60 - (phase === 'speaking' ? 9 : 6)}
        y={64 - mouthHeight / 2}
        width={phase === 'speaking' ? 18 : 12}
        height={mouthHeight}
        rx="3"
        fill={accent.primary}
      />
    </svg>
  );
}
