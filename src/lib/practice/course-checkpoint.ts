const FIRST_PART_DAYS = 20;
const REQUIRED_CHECKPOINTS = 10;

export function courseCheckpoints(
  plan: readonly { day: number; lesson: { id: string } }[],
  verifiedLessons: readonly string[],
) {
  const verified = new Set(verifiedLessons);
  const byDay = new Map(
    plan
      .filter(({ day, lesson }) => day >= 1 && day <= FIRST_PART_DAYS && verified.has(lesson.id))
      .map(({ day, lesson }) => [day, lesson.id]),
  );
  // One lesson ID must never issue two credits if it appears on two different days.
  const creditedLessons = new Set<string>();
  const checkpoints = [...byDay]
    .sort(([first], [second]) => first - second)
    .filter(([, lessonId]) => {
      if (creditedLessons.has(lessonId)) return false;
      creditedLessons.add(lessonId);
      return true;
    })
    .map(([day, lessonId]) => ({ day, lessonId }));
  return {
    checkpoints,
    eligible: plan.length > FIRST_PART_DAYS && checkpoints.length >= REQUIRED_CHECKPOINTS,
  };
}

export function checkpointProgress(
  { checkpoints, eligible }: ReturnType<typeof courseCheckpoints>,
  passedLessonIds: readonly string[],
) {
  const passed = new Set(passedLessonIds);
  const credits = checkpoints.filter(({ lessonId }) => passed.has(lessonId)).length;
  return {
    eligible,
    required: REQUIRED_CHECKPOINTS,
    available: checkpoints.length,
    credits,
    next: checkpoints.find(({ lessonId }) => !passed.has(lessonId)) ?? null,
    unlocked: eligible ? credits >= REQUIRED_CHECKPOINTS : null,
  };
}
