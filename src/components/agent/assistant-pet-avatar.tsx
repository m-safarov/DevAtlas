'use client';

import { useId } from 'react';
import type { VoicePhase } from './use-voice-assistant';

const TINT: Record<VoicePhase, string> = {
  idle: '#ffc876',
  listening: '#6fe6ff',
  speaking: '#81fabc',
  thinking: '#cf9bff',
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
  const id = useId();
  const tint = TINT[phase];
  return (
    <svg width={size} height={size} viewBox="0 0 120 120" fill="none" aria-hidden="true">
      <defs>
        <radialGradient id={id} cx=".33" cy=".18" r=".91">
          <stop stopColor="#fff7dd" />
          <stop offset=".23" stopColor={tint} />
          <stop offset=".52" stopColor="#885ec9" />
          <stop offset=".84" stopColor="#281c4a" />
          <stop offset="1" stopColor={tint} />
        </radialGradient>
        <linearGradient id={id + '-band'} x2=".85" y2="1">
          <stop stopColor={tint} />
          <stop offset=".36" stopColor="#fff7cf" />
          <stop offset=".72" stopColor="#b998ff" />
          <stop offset="1" stopColor={tint} />
        </linearGradient>
      </defs>
      <circle cx="60" cy="60" r="40" fill={`url(#${id})`} stroke={tint} strokeWidth="2.5" />
      <g stroke={`url(#${id}-band)`} strokeWidth="3.6" strokeLinecap="round">
        <path d="M24 38 C-16 87 63 106 98 62 S63 9 46 18" />
        <path d="M17 67 C22 119 59 112 78 60 S43 9 26 30" />
        <path d="M42 100 C98 114 123 59 88 43 S40 36 24 68" />
      </g>
      {size > 48 && (
        <g stroke="#fff5ca" strokeWidth="3.5" strokeLinecap="round">
          {[-2, -1, 0, 1, 2].map((i) => {
            const h = (3 - Math.abs(i)) * (3 + Math.min(1, level) * 3);
            return <path key={i} d={`M${60 + i * 7} ${60 - h}v${2 * h}`} />;
          })}
        </g>
      )}
    </svg>
  );
}
