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
  const uid = useId();
  const coreGrad = `atlas-core-${uid}`;
  const ringCobalt = `atlas-ring-cobalt-${uid}`;
  const ringCyan = `atlas-ring-cyan-${uid}`;

  return (
    <svg
      width={px}
      height={px}
      viewBox="0 0 88 88"
      fill="none"
      aria-hidden="true"
      className="block shrink-0 select-none"
    >
      <defs>
        <linearGradient
          id={coreGrad}
          x1="20"
          y1="16"
          x2="68"
          y2="72"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#818cf8" />
          <stop offset="52%" stopColor="#4f46e5" />
          <stop offset="100%" stopColor="#1e1b4b" />
        </linearGradient>
        <linearGradient
          id={ringCobalt}
          x1="8"
          y1="44"
          x2="80"
          y2="44"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#818cf8" stopOpacity="0.95" />
          <stop offset="50%" stopColor="#4f46e5" stopOpacity="0.35" />
          <stop offset="100%" stopColor="#38bdf8" stopOpacity="0.9" />
        </linearGradient>
        <linearGradient
          id={ringCyan}
          x1="14"
          y1="18"
          x2="74"
          y2="70"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.92" />
          <stop offset="50%" stopColor="#0284c7" stopOpacity="0.25" />
          <stop offset="100%" stopColor="#818cf8" stopOpacity="0.88" />
        </linearGradient>
      </defs>

      {/* Outer tilted Sky-Cyan orbital ring */}
      <ellipse
        cx="44"
        cy="44"
        rx="38"
        ry="15"
        transform="rotate(-24 44 44)"
        stroke={`url(#${ringCyan})`}
        strokeWidth="1.75"
      />
      <circle cx="11.5" cy="30.5" r="2.6" fill="#38bdf8" />

      {/* Inner counter-tilted Indigo-Cobalt orbital ring */}
      <ellipse
        cx="44"
        cy="44"
        rx="31"
        ry="12.5"
        transform="rotate(28 44 44)"
        stroke={`url(#${ringCobalt})`}
        strokeWidth="2"
      />
      <circle cx="71" cy="58.5" r="2.8" fill="#818cf8" />

      {/* Faceted isometric icosahedron core */}
      <polygon
        points="44,19 64,31 64,57 44,69 24,57 24,31"
        fill={`url(#${coreGrad})`}
        stroke="#38bdf8"
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
      {/* Internal precision crystal facet edges */}
      <path
        d="M44 19L44 44M44 44L64 31M44 44L64 57M44 44L44 69M44 44L24 57M44 44L24 31M24 31L64 31L44 69L24 31Z"
        stroke="#bae6fd"
        strokeOpacity="0.55"
        strokeWidth="1.1"
        strokeLinejoin="round"
      />
      <circle cx="44" cy="44" r="2.5" fill="#e0f2fe" />
    </svg>
  );
}

