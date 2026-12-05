import type { PlacementQuestion, Text } from './placement-types';

export interface OnboardingCourseQuestion extends PlacementQuestion {
  explanation: Text;
}
