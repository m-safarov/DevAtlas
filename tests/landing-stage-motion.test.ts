import { describe, expect, it } from 'vitest';
import {
  OPEN_THRESHOLD,
  laptopPose,
  stageDamping,
  stageScale,
} from '@/components/landing/stage-motion';

describe('the floating learning preview', () => {
  it('follows the pointer at the same rate on 30, 60 and 120 Hz displays', () => {
    const lagAfterHalfSecond = (hz: number) => (1 - stageDamping(1 / hz)) ** (hz / 2);
    expect(lagAfterHalfSecond(30)).toBeCloseTo(lagAfterHalfSecond(120), 8);
    expect(lagAfterHalfSecond(60)).toBeCloseTo(lagAfterHalfSecond(120), 8);
    expect(stageDamping(0)).toBe(0);
    expect(stageDamping(60)).toBe(stageDamping(0.05));
  });

  it('finishes opening before the first step changes and keeps the screen facing the reader', () => {
    const reading = laptopPose(OPEN_THRESHOLD);
    expect(laptopPose(0).hinge).toBeGreaterThan(reading.hinge);
    for (const step of [0.25, 0.5, 0.75, 1]) {
      const pose = laptopPose(step);
      expect(pose.hinge).toBe(reading.hinge);
      expect(pose.roll).toBe(0);
      expect(Math.abs(pose.hinge + pose.pitch)).toBeLessThan(0.1);
    }
    expect(laptopPose(1).yaw).toBeGreaterThan(reading.yaw);
  });

  it('fits narrow stages while limiting enlargement on wide screens', () => {
    for (const story of [false, true]) {
      expect(stageScale(story, 0.8)).toBeLessThan(stageScale(story, 1.4));
      expect(stageScale(story, 3)).toBe(stageScale(story, 1.4));
    }
  });
});
