import { useId } from 'react';

export type AtlasLoaderSize = 'sm' | 'md' | 'lg';

export const ATLAS_LOADER_DIMENSIONS: Record<AtlasLoaderSize, number> = {
  sm: 44,
  md: 64,
  lg: 88,
};

/** The DevAtlas loading emblem rendered as a lightweight SVG. */
export function AtlasLoaderMark({ size = 'md' }: { size?: AtlasLoaderSize }) {
  const px = ATLAS_LOADER_DIMENSIONS[size];
  const id = useId();
  return (
    <svg width={px} height={px} viewBox="0 0 88 88" fill="none" aria-hidden="true">
      <defs>
        <linearGradient id={id} x2="1" y2=".65">
          <stop stopColor="#9ef6ff" />
          <stop offset=".52" stopColor="#6b50dc" />
          <stop offset="1" stopColor="#e8aeee" />
        </linearGradient>
      </defs>
      {[2, 1, 0].map((index) => (
        <path
          key={index}
          d="M39 9Q44 6 49 9L77 24Q83 28 77 32L49 47Q44 50 39 47L11 32Q5 28 11 24Z"
          transform={`translate(0 ${index * 15})`}
          fill={`url(#${id})`}
          fillOpacity={0.94 - index * 0.19}
          stroke={index ? '#98efff' : '#ffe4a1'}
          strokeWidth="2"
        />
      ))}
      <path
        d="M37 21L25 28L37 35M51 21L63 28L51 35"
        stroke="#fff1c3"
        strokeWidth="4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
