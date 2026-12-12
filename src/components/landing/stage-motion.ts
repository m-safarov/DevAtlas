import { smoothstep } from '@/lib/webgl-support';

export const OPEN_THRESHOLD = 0.16;

/** Real time, independent of refresh rate. Ignore long gaps after the tab was hidden. */
export function stageDamping(seconds: number) {
  return 1 - Math.exp(-Math.min(seconds, 0.05) * 6);
}

/** A responsive camera keeps both the screen and the keyboard inside the stage. */
export function stageScale(story: boolean, aspectRatio: number) {
  return story ? Math.min(1.14, aspectRatio * 0.84) : Math.min(1, aspectRatio / 1.08);
}

/** Lift the display into a reading pose before navigating the example. */
export function laptopPose(progress: number) {
  const open = smoothstep(0, OPEN_THRESHOLD, progress);
  const turn = smoothstep(OPEN_THRESHOLD, 1, progress);
  return {
    hinge: 0.34 - 0.49 * open,
    pitch: 0.36 - 0.16 * open,
    yaw: -0.52 + 0.36 * open + 0.31 * turn,
    roll: 0.055 * (1 - open),
  };
}
