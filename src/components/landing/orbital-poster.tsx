/**
 * A self-contained first frame for the server, reduced-motion users, and devices
 * without WebGL. The back and front arcs sit on opposite sides of the lens.
 */
export function OrbitalPoster() {
  return (
    <svg className="size-full" viewBox="0 0 600 550" fill="none" aria-hidden="true">
      <defs>
        <radialGradient id="atlas-lens" cx="38%" cy="26%" r="78%">
          <stop stopColor="#4e60ab" />
          <stop offset=".36" stopColor="#242c67" />
          <stop offset=".73" stopColor="#111333" />
          <stop offset=".9" stopColor="#634d9d" />
          <stop offset=".97" stopColor="#9874d7" />
          <stop offset="1" stopColor="#f6c7ee" />
        </radialGradient>
        <linearGradient id="atlas-rim" x2="1" y2="1">
          <stop stopColor="#86f5ff" />
          <stop offset=".28" stopColor="white" />
          <stop offset=".58" stopColor="#504db2" />
          <stop offset=".85" stopColor="#ca82ff" />
          <stop offset="1" stopColor="white" />
        </linearGradient>
        <linearGradient id="atlas-foil" x2="0" y2="1">
          <stop stopColor="#fffad0" />
          <stop offset=".4" stopColor="#ffcc78" />
          <stop offset=".69" stopColor="#c57c3f" />
          <stop offset=".9" stopColor="#ffe0a6" />
          <stop offset="1" stopColor="#fff7cb" />
        </linearGradient>
        <radialGradient id="atlas-gleam" cx=".3" cy=".2" r=".8">
          <stop stopColor="#fff" />
          <stop offset=".24" stopColor="#e4bdfc" />
          <stop offset=".62" stopColor="#6551bb" />
          <stop offset=".93" stopColor="#211d44" />
          <stop offset="1" stopColor="#ffbdde" />
        </radialGradient>
        <linearGradient id="atlas-reflection" x2=".18" y2=".8">
          <stop stopColor="#dcfcff" stopOpacity=".94" />
          <stop offset=".85" stopColor="#55cfff" stopOpacity="0" />
        </linearGradient>
        <path
          id="atlas-brackets"
          d="M248 225 188 278 248 331M351 225 411 278 351 331M319 198 281 358"
        />
      </defs>
      <g transform="translate(0 -13)">
        <ellipse
          cx="300"
          cy="276"
          rx="250"
          ry="124"
          stroke="url(#atlas-foil)"
          strokeWidth="2"
          transform="rotate(-24 300 276)"
        />
        <ellipse
          cx="300"
          cy="276"
          rx="236"
          ry="126"
          stroke="url(#atlas-rim)"
          strokeWidth="2"
          transform="rotate(34 300 276)"
        />
        <circle
          cx="300"
          cy="276"
          r="147"
          fill="url(#atlas-lens)"
          stroke="url(#atlas-rim)"
          strokeWidth="3"
        />
        <circle cx="300" cy="276" r="138" stroke="url(#atlas-rim)" strokeWidth="1" />
        <path d="M164 257C180 144 332 87 416 208Q278 162 164 257Z" fill="url(#atlas-reflection)" />
        <ellipse
          cx="221"
          cy="168"
          rx="26"
          ry="5"
          transform="rotate(-36 221 168)"
          fill="white"
          opacity=".74"
        />
        <g
          strokeWidth="20"
          strokeLinecap="round"
          strokeLinejoin="round"
          transform="rotate(-5 300 276)"
        >
          <use href="#atlas-brackets" stroke="#2a182d" transform="translate(0 6)" />
          <use href="#atlas-brackets" stroke="url(#atlas-foil)" />
        </g>
        <path
          d="M50 276a250 124 0 0 0 500 0"
          transform="rotate(-24 300 276)"
          stroke="url(#atlas-foil)"
          strokeWidth="2.4"
        />
        <path
          d="M64 276a236 126 0 0 0 472 0"
          transform="rotate(34 300 276)"
          stroke="url(#atlas-rim)"
          strokeWidth="2"
        />
        <circle cx="93" cy="411" r="17" fill="url(#atlas-gleam)" />
        <circle cx="476" cy="132" r="23" fill="url(#atlas-gleam)" />
        <circle cx="168" cy="125" r="10" fill="url(#atlas-foil)" />
        <circle cx="488" cy="413" r="8" fill="url(#atlas-foil)" />
      </g>
    </svg>
  );
}
