import { z } from 'zod';
import { COURSE_IDS } from '@/lib/courses/ids';
import { DEFAULT_CONTENT_LOCALE, LOCALES } from '@/lib/locale';

export const tutorRequest = z.object({
  eventId: z.uuid().optional(),
  interaction: z.enum(['conversation', 'reference']).optional(),
  action: z.enum(['ask', 'grade_interview', 'explain_code']),
  channel: z.enum(['chat', 'voice']).default('chat'),
  courseId: z.enum(COURSE_IDS).default('react'),
  topicId: z.string().max(100).optional(),
  questionId: z.string().max(100).optional(),
  userText: z.string().trim().min(1).max(1500),
  codeContext: z.string().max(3000).optional(),
  isDeep: z.boolean().default(false),
  style: z.enum(['default', 'simpler', 'another_example', 'from_zero']).optional(),
  language: z.enum(LOCALES).default(DEFAULT_CONTENT_LOCALE),
  history: z
    .array(
      z.object({
        role: z.enum(['user', 'assistant']),
        content: z.string().trim().min(1).max(600),
      }),
    )
    .max(4)
    .default([]),
});

export type TutorRequest = z.infer<typeof tutorRequest>;
