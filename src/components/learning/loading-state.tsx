import { AtlasLoaderMark, type AtlasLoaderSize } from './atlas-loader-mark';

/** The common loading indicator can render without loading WebGL. */
export function LoadingState({ label, size = 'md' }: { label: string; size?: AtlasLoaderSize }) {
  return (
    <div
      className="loading-state flex min-h-[160px] items-center justify-center py-8"
      role="status"
      aria-live="polite"
      aria-label={label}
    >
      <AtlasLoaderMark size={size} />
      <span className="sr-only">{label}</span>
    </div>
  );
}
