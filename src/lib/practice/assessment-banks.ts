import type { AssessmentBank } from './assessment';

const reviewedBanks = [
  {
    courseId: 'html',
    lessonId: 'html-day-01',
    load: () => import('@/content/assessments/html-first-page'),
  },
];

/** Only authored banks with a server-side practice grader may appear here. */
export function verifiedAssessmentLessons(courseId: string): string[] {
  return reviewedBanks.filter((bank) => bank.courseId === courseId).map((bank) => bank.lessonId);
}

/** Only imported from server routes. Unregistered lessons are explicitly unsupported. */
export async function loadAssessmentBank(
  courseId: string,
  lessonId: string,
): Promise<AssessmentBank | null> {
  if (typeof window !== 'undefined') throw new Error('Assessment keys are server-only');
  const bank = reviewedBanks.find((entry) => entry.courseId === courseId && entry.lessonId === lessonId);
  return bank ? (await bank.load()).default : null;
}
