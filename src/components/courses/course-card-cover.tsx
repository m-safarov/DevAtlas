import type { CSSProperties } from 'react';
import type { CourseId } from '@/lib/courses/ids';
import { cn } from '@/lib/utils';
import styles from './course-card-cover.module.css';
import { CourseIcon } from './course-icon';

const tones = {
  html: '#ff612e',
  css: '#499eff',
  javascript: '#bd6aff',
  react: '#61dafb',
  nextjs: '#c4c7e5',
  typescript: '#409cff',
  python: '#ffca54',
  git: '#ff805d',
  nodejs: '#81da73',
  mongodb: '#45d899',
  sql: '#5ab9f7',
  java: '#ff8b62',
  ruby: '#fe506b',
  rust: '#eb9448',
  swift: '#fb7249',
  go: '#42d3eb',
  cpp: '#519fea',
  csharp: '#d992ff',
  php: '#929af8',
  kotlin: '#e779e1',
} as const;

const lights = ['#60d8e5', '#a991ff', '#79aafe', '#fb95bd', '#efb763', '#61dbaf'];

/** Real markup is kept outside the editor artwork so catalog search and labels stay clean. */
function EditorArt() {
  return (
    <svg className={styles.editor} viewBox="0 0 200 116" fill="none">
      <rect x=".5" y=".5" width="199" height="115" rx="8" fill="#111528" stroke="#ffffff55" />
      <path d="M1 14h198M20 14v101" stroke="#ffffff22" />
      <circle cx="9" cy="7" r="2.4" fill="#ff846f" />
      <circle cx="17" cy="7" r="2.4" fill="#ffca55" />
      <circle cx="25" cy="7" r="2.4" fill="#54d89b" />
      <path stroke="#aeafd6" opacity=".45" strokeWidth="3" strokeDasharray="3 7" d="M10 24v92" />
      <g strokeWidth="3" strokeLinecap="round">
        <path stroke="#bd87fe" d="M29 25h18m-18 20h16m-9 20h25m-32 30h12" />
        <path stroke="#fe8e9d" d="M55 25h48m-48 20h22m-30 10h16m5 10h35m-56 10h12m-12 20h10" />
        <path stroke="#62d2e7" d="M111 25h30m-53 20h9m-28 10h31m-28 20h41m-46 20h9" />
        <path stroke="#f6c981" d="M148 25h25m-68 20h13m-6 10h12m-11 10h17m-45 30h46" />
        <path stroke="#9ae1a8" d="M125 45h18m-24 30h45M29 85h7m77 20h10" />
      </g>
    </svg>
  );
}

function AtomArt() {
  return (
    <svg className={styles.atom} viewBox="-54 -48 108 96" fill="none">
      {[0, 60, 120].map((angle) => (
        <ellipse
          key={angle}
          rx="51"
          ry="18"
          transform={`rotate(${angle})`}
          stroke="currentColor"
          strokeWidth="4.5"
        />
      ))}
      <circle r="9" fill="currentColor" />
    </svg>
  );
}

function WebArt({ html }: { html: boolean }) {
  return (
    <span className={styles.web}>
      {html ? <span className={styles.prism} /> : <span className={styles.swatches} />}
      <span className={styles.shield}>
        <svg viewBox="0 0 68 76" fill="none">
          <path fill="currentColor" d="M0 0h68l-6 68-28 8-28-8Z" />
          <path fill="#ffffff2e" d="M34 5h28l-5 59-23 7Z" />
          <path
            stroke="white"
            strokeWidth="8"
            d={
              html
                ? 'M52 18H16l2 17h31l-2 18-13 4-14-4-1-8'
                : 'M14 18h38l-4 35-14 4-14-4-1-8m0-10h30'
            }
          />
        </svg>
      </span>
    </span>
  );
}

/** Scalable decorative covers use local symbols and no per-card canvas or animation loop. */
export function CourseCover({
  courseId,
  className,
  style,
}: {
  courseId: CourseId;
  className?: string;
  style?: CSSProperties;
}) {
  const base = courseId.split('-')[0];
  const variant = Array.from(courseId).reduce((total, char) => total + char.charCodeAt(0), 0);
  const tint = Object.hasOwn(tones, base)
    ? tones[base as keyof typeof tones]
    : lights[variant % lights.length];
  const pro = /-(advanced|pro|expert)$/.test(courseId);
  return (
    <span
      aria-hidden="true"
      className={cn(styles.cover, className)}
      data-art={base}
      data-advanced={pro || undefined}
      style={{ '--cover-light': tint, ...style } as CSSProperties}
    >
      <span className={styles.composition}>
        {base === 'react' ? (
          <>
            <span className={styles.orbit} />
            <span className={styles.crystal} />
            <AtomArt />
          </>
        ) : base === 'html' || base === 'css' ? (
          <WebArt html={base === 'html'} />
        ) : base === 'nextjs' ? (
          <span className={styles.eclipse}>
            <svg viewBox="0 0 64 64" fill="none">
              <path d="M17 47V17l35 41M46 17v23" stroke="white" strokeWidth="5" />
            </svg>
          </span>
        ) : base === 'javascript' ? (
          <EditorArt />
        ) : (
          <>
            {base === 'typescript' ? (
              <EditorArt />
            ) : (
              <span className={variant % 2 ? styles.orbit : styles.lattice} />
            )}
            <span className={styles.crystal} />
            <span className={styles.tile}>
              <CourseIcon courseId={courseId} size={74} />
            </span>
          </>
        )}
      </span>
    </span>
  );
}
