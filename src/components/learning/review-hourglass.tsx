import { useId } from 'react';
import { Layers2 } from 'lucide-react';
import { CourseIcon } from '@/components/courses/course-icon';
import type { CourseId } from '@/lib/courses/ids';

/** Separate foreground and rear arcs let the hourglass move through the ring. */
export function ReviewHourglass({ courseId }: { courseId: CourseId }) {
  const id = useId();
  const paint = (name: string) => `url(#${id}-${name})`;
  return (
    <div aria-hidden="true" className="review-art">
      <span>
        <CourseIcon courseId={courseId} size={43} />
      </span>
      <span>
        <Layers2 size={38} strokeWidth={1.4} />
      </span>
      <svg viewBox="0 0 300 200" fill="none">
        <defs>
          <linearGradient id={`${id}-metal`}>
            <stop stopColor="#966143" />
            <stop offset=".17" stopColor="#fff0c7" />
            <stop offset=".45" stopColor="#ffc885" />
            <stop offset=".7" stopColor="#ab7b9d" />
            <stop offset=".95" stopColor="#8fbff4" />
            <stop offset="1" stopColor="#605680" />
          </linearGradient>
          <linearGradient id={`${id}-crystal`}>
            <stop stopColor="#ffedd7" stopOpacity=".88" />
            <stop offset=".14" stopColor="#ffc394" stopOpacity=".24" />
            <stop offset=".4" stopColor="#e0cdff" stopOpacity=".68" />
            <stop offset=".67" stopColor="#9981ee" stopOpacity=".32" />
            <stop offset=".92" stopColor="#8cdeff" stopOpacity=".8" />
            <stop offset="1" stopColor="#d6faff" />
          </linearGradient>
          <linearGradient id={`${id}-sand`} x1="0%" y1="0%" x2="20%" y2="100%">
            <stop stopColor="#fff4d6" />
            <stop offset=".6" stopColor="#f9b660" />
            <stop offset="1" stopColor="#bf8052" />
          </linearGradient>
        </defs>
        <path d="M35 146C-8 95 264 17 270 65" stroke={paint('crystal')} strokeWidth="2" />
        <g transform="rotate(13 150 100)">
          <path
            d="M109 36C109 82 144 83 144 100C144 116 109 120 109 164Q150 182 191 164C191 120 156 116 156 100C156 83 191 82 191 36Z"
            fill={paint('crystal')}
            stroke={paint('metal')}
            strokeWidth="2"
          />
          <path
            d="M117 60Q150 71 183 60C176 83 154 85 150 99C146 85 124 83 117 60Z"
            fill={paint('sand')}
          />
          <ellipse cx="150" cy="61" rx="33" ry="5" fill="#fff0c8" />
          <path d="M113 160Q145 123 187 160Q150 177 113 160Z" fill={paint('sand')} />
          <path d="M150 99V140" stroke="#ffda9a" strokeWidth="2" strokeDasharray="3 4" />
          <path
            d="M119 47Q120 66 134 77M177 135Q182 146 182 154"
            stroke="white"
            strokeOpacity=".85"
            strokeWidth="3"
            strokeLinecap="round"
          />
          {[30, 162].map((y) => (
            <g key={y} transform={`translate(150 ${y})`}>
              <path d="M-48 0V9C-48 26 48 26 48 9V0Z" fill={paint('metal')} stroke="#f5d8b1" />
              <ellipse rx="48" ry="11" fill={paint('metal')} stroke="#fff3dc" />
              <ellipse rx="40" ry="7" fill="#513a54" opacity=".4" />
            </g>
          ))}
        </g>
        <path d="M35 146C70 174 277 101 270 65" stroke={paint('metal')} strokeWidth="2.5" />
        {[
          [42, 72],
          [229, 31],
          [93, 173],
          [202, 128],
        ].map(([x, y]) => (
          <path
            key={x}
            d="M0-9Q1 0 7 0Q1 1 0 9Q-1 1 -7 0Q-1 0 0-9Z"
            transform={`translate(${x} ${y})`}
            fill="#ffe1a3"
          />
        ))}
      </svg>
    </div>
  );
}
