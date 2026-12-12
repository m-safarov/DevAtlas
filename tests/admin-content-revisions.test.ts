// @vitest-environment node
import type { PGlite } from '@electric-sql/pglite';
import { readFile } from 'node:fs/promises';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import { loadLocalCourseContent } from '@/lib/courses/content';
import { courseMonthPlan } from '@/lib/courses/plan';
import { createPlanDb } from './billing-db';
import {
  applyLessonRevisions,
  digestFields,
  lessonRecord,
  makeSnapshot,
  type PublishedRow,
} from '@/lib/courses/editor-fields';

const owner = '00000000-0000-4000-8000-000000000001',
  learner = '00000000-0000-4000-8000-000000000002';
let db: PGlite;
beforeAll(async () => {
  // Apply directly after the grant upgrade, sharing the same Supabase Auth and role fixtures.
  db = await createPlanDb();
  await db.exec(
    await readFile(
      new URL('../supabase/migrations/20261212020000_content_revisions.sql', import.meta.url),
      'utf8',
    ),
  );
}, 30000);
afterAll(() => db?.close());
afterEach(async () => {
  await db.exec('reset role');
});

describe('curriculum release', () => {
  it('saves privately, publishes exactly one field, rejects stale writes and restores previous revisions', async () => {
    const course = await loadLocalCourseContent('html');
    const lesson = course.lessons.find(
      (l) => l.id === courseMonthPlan(course.lessons)[0].lesson.id,
    )!;
    const record = lessonRecord(lesson, 'lesson');
    const original = record.fields['title.ru'];
    const draft = makeSnapshot(record.fields, { 'title.ru': 'Тестовый заголовок' });
    const revise = (
      action: string,
      expected: number,
      actor = owner,
      restore: number | null = null,
    ) =>
      db.query('select devatlas_revise_content($1,$2,$3,$4,$5,$6,$7) as revision', [
        'html',
        record.id,
        expected,
        actor,
        action,
        JSON.stringify(action === 'restore' ? makeSnapshot(record.fields, {}) : draft),
        restore,
      ]);
    async function delivered() {
      const rows = await db.query<PublishedRow>(
        'select record_id,published from devatlas_content_records',
      );
      return applyLessonRevisions(course, rows.rows).lessons.find((l) => l.id === lesson.id)!;
    }
    await db.exec('set role service_role');
    await expect(revise('publish', 0, learner)).rejects.toThrow('owner_required');
    await revise('save', 0);
    expect((await delivered()).title.ru).toBe(original);
    await revise('publish', 1);
    expect(await delivered()).toEqual({
      ...lesson,
      title: { ...lesson.title, ru: 'Тестовый заголовок' },
    });
    await expect(revise('publish', 1)).rejects.toThrow('revision_conflict');
    await expect(revise('restore', 2, owner, null)).rejects.toThrow('invalid_restore');
    await expect(revise('restore', 2, owner, 3)).rejects.toThrow('invalid_restore');
    await expect(db.query('select devatlas_revise_content($1,$2,$3,$4,$5,$6,$7)', [
      'html', record.id, 2, owner, 'restore', JSON.stringify({ ...draft, base: '1'.repeat(64) }), 1,
    ])).rejects.toThrow('source_changed');
    await revise('restore', 2, owner, 0);
    expect(await delivered()).toEqual(lesson);
    await revise('restore', 3, owner, 2);
    expect((await delivered()).title.ru).toBe('Тестовый заголовок');
    const history = await db.query<{ actor_id: string }>(
      'select actor_id from devatlas_content_revisions',
    );
    expect(history.rows).toHaveLength(4);
    expect(history.rows.every((row) => row.actor_id === owner)).toBe(true);
    await db.exec('reset role; set role authenticated');
    await expect(db.query('select * from devatlas_content_revisions')).rejects.toThrow(
      /permission denied/i,
    );
    await expect(revise('publish', 4)).rejects.toThrow(/permission denied/i);
  });
  it('rejects unverified or revoked owners, invalid draft fields and privileged table writes', async () => {
    const publish = (fields: unknown) => db.query('select devatlas_revise_content($1,$2,$3,$4,$5,$6,$7)', [
      'react', 'course', 0, owner, 'publish', JSON.stringify({ base: '1'.repeat(64), fields }), null,
    ]);
    for (const mutation of [
      'email_confirmed_at=null', 'is_anonymous=true', "banned_until=now()+interval '1 day'",
      `raw_app_meta_data='{"app_role":"admin"}'`, `raw_app_meta_data='{"app_owner":"true"}'`,
    ]) {
      await db.exec(`begin; update auth.users set ${mutation} where id='${owner}'; set local role service_role;`);
      try {
        await expect(publish({ 'title.ru': 'Новый курс' })).rejects.toThrow('owner_required');
      } finally {
        await db.exec('rollback');
      }
    }
    await db.exec('set role service_role');
    for (const invalid of [null, [], { 'title.en': 1 }, { 'title.ru': '   ' }])
      await expect(publish(invalid)).rejects.toThrow('invalid_snapshot');
    await expect(db.exec("insert into devatlas_content_records(course_id, record_id) values ('react','course')")).rejects.toThrow(/permission denied/i);
    expect((await db.query("select * from devatlas_content_records where course_id='react'")).rows).toEqual([]);
  });
  it('preserves IDs, answer keys, translations and executable grading data', async () => {
    const l = (await loadLocalCourseContent('html')).lessons.find(
      (l) => l.questions.length && l.practice,
    )!;
    for (const part of ['practice', 'quiz'] as const) {
      const r = lessonRecord(l, part);
      expect(Object.keys(r.fields)).not.toContain('id');
      expect(
        Object.keys(r.fields).some((key) => /correctIndex|execution|acceptedAnswers/.test(key)),
      ).toBe(false);
      expect(() => makeSnapshot(r.fields, { id: 'unexpected' })).toThrow('invalid_fields');
      expect(() => makeSnapshot(r.fields, { [Object.keys(r.fields)[0]]: ' ' })).toThrow(
        'invalid_fields',
      );
      expect(digestFields(r.fields)).toHaveLength(64);
    }
  });
});
