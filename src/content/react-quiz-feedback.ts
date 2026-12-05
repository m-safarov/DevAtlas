import feedback from './react-quiz-feedback.json';
import revisions from './react-quiz-revisions.json';

export const reactQuizRevisions: Partial<Record<string, (typeof revisions)[keyof typeof revisions]>> = revisions;

export const reactQuizFeedback = new Map(
  feedback.flatMap(({ ids, ...text }) => ids.map((id) => [id, text] as const)),
);
