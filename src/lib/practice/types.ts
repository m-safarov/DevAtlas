export const VERIFIED_HTML_LESSON = 'html-day-01';
export interface PracticeCheck {
  id: string;
  passed: boolean;
  /** Source line for an existing incorrect element, when unambiguous. */
  line?: number;
}
export interface VerifiedPracticeProgress {
  verified: true;
  completedLessons: string[];
  confirmedDays: string[];
  xp: number;
}
export interface PracticeSubmissionResult {
  verified: true;
  passed: boolean;
  checks: PracticeCheck[];
  awardedXp: number;
  totalXp: number;
  completedLessons: string[];
  confirmedDays: string[];
}
