// @vitest-environment node
import { describe, expect, it } from 'vitest';
import {
  createInitialGitGraph,
  evaluateSqlJoin,
  EVENT_LOOP_PRESETS,
  generateSortFrames,
  gitCheckoutBranch,
  gitCommit,
  gitMergeIntoMain,
  sqlJoinQuery,
} from '@/lib/visualizers/visualizer-engines';
import {
  buildCssPreviewHtml,
  checkPythonLocally,
  formatSqlTables,
  stripSimpleTypeScript,
} from '@/lib/sandbox/local-runners';
import { splitSpeechChunks } from '@/components/courses/lesson-audio-player';
import { QUICK_FLASHCARDS } from '@/components/learning/quick-flashcards';
import { CAREER_BUNDLES, pickStartingCourse } from '@/lib/programs/career-bundles';
import { WEEKLY_CHALLENGES } from '@/lib/arena/weekly-challenges';
import { buildTelegramReply } from '@/app/api/integrations/telegram/webhook/route';
import { COURSE_IDS } from '@/lib/courses/ids';
import { coursePublishedDays } from '@/content/courses/catalog';

describe('Interactive Visualizers engines', () => {
  it('evaluates INNER, LEFT, RIGHT and FULL SQL JOINs accurately', () => {
    expect(evaluateSqlJoin('INNER')).toHaveLength(3);
    expect(evaluateSqlJoin('LEFT')).toHaveLength(5);
    expect(evaluateSqlJoin('RIGHT')).toHaveLength(4);
    expect(evaluateSqlJoin('FULL')).toHaveLength(6);
    expect(sqlJoinQuery('FULL')).toContain('FULL OUTER JOIN');
  });

  it('tracks Git branches, commits and merges into main', () => {
    let g = createInitialGitGraph();
    expect(g.commits).toHaveLength(2);
    g = gitCheckoutBranch(g, 'feature');
    g = gitCommit(g, 'add login');
    expect(g.branches.feature).toBe('c3');
    g = gitMergeIntoMain(g, 'feature');
    expect(g.head).toBe('main');
    expect(g.commits[g.commits.length - 1].parents).toEqual(['c2', 'c3']);
  });

  it('generates sorted final frames for all sorting algorithms and valid Event Loop presets', () => {
    const sample = [9, 3, 7, 1, 5];
    for (const alg of ['bubble', 'selection', 'insertion', 'quick'] as const) {
      const frames = generateSortFrames(alg, sample);
      expect(frames[frames.length - 1].values).toEqual([1, 3, 5, 7, 9]);
    }
    expect(EVENT_LOOP_PRESETS.length).toBeGreaterThanOrEqual(2);
    expect(EVENT_LOOP_PRESETS[0].steps.at(-1)?.consoleOutput).toEqual([
      '1: start',
      '4: end',
      '3: promise',
      '2: timeout',
    ]);
  });
});

describe('Local Sandbox helpers & TTS chunker', () => {
  it('strips simple TypeScript annotations cleanly and validates Python syntax', () => {
    const stripped = stripSimpleTypeScript(
      `type User = { name: string };\nconst greet = (name: string): string => name;`,
    );
    expect(stripped).not.toContain('type User');
    expect(stripped).toContain('const greet');
    expect(checkPythonLocally('def hi(x):\n    print(x)').stderr).toBe('');
    expect(checkPythonLocally('def broken(x)\n    print(x)').stderr).toContain(':');
    expect(formatSqlTables([{ columns: ['id', 'name'], values: [[1, 'Alisher']] }])).toContain('Alisher');
    expect(buildCssPreviewHtml('.card { color: red; }')).toContain('.card { color: red; }');
  });

  it('chunks long lesson text for browser SpeechSynthesis cleanly', () => {
    const chunks = splitSpeechChunks('First sentence here. Second sentence here. Third sentence here.', 30);
    expect(chunks.length).toBeGreaterThanOrEqual(3);
    expect(chunks.every((c) => c.length <= 35)).toBe(true);
    expect(QUICK_FLASHCARDS.length).toBeGreaterThanOrEqual(10);
  });
});

describe('Career Bundles, Weekly Challenges & Telegram Bot upgrades', () => {
  it('uses only valid CourseIds in Career Bundles and selects placement starting course', () => {
    for (const bundle of CAREER_BUNDLES) {
      for (const cid of bundle.courses) expect(COURSE_IDS).toContain(cid);
    }
    expect(pickStartingCourse(['html', 'css', 'react'], 'zero')).toBe('html');
    expect(pickStartingCourse(['html', 'css', 'react'], 'basics')).toBe('css');
    expect(pickStartingCourse(['html', 'css', 'react'], 'projects')).toBe('react');
    expect(WEEKLY_CHALLENGES.length).toBeGreaterThanOrEqual(3);
  });

  it('shows each career bundle length as the real sum of its course days', () => {
    for (const bundle of CAREER_BUNDLES) {
      const scheduled = bundle.courses.reduce((days, cid) => days + coursePublishedDays(cid), 0);
      expect(bundle.durationDays).toBe(scheduled);
      expect(bundle.durationDays).toBeGreaterThan(0);
    }
    expect(CAREER_BUNDLES.find((bundle) => bundle.id === 'bundle-frontend-90')?.durationDays).toBe(260);
  });

  it('responds to /daily, /visualizers, /sandbox, /programs and /certificates in RU/TG/EN', () => {
    for (const lang of ['ru', 'tg', 'en'] as const) {
      for (const cmd of ['/daily', '/visualizers', '/sandbox', '/programs', '/certificates']) {
        const reply = buildTelegramReply(cmd, 'https://devatlas.app', 'Ahmad', true, lang);
        expect(reply.text.length).toBeGreaterThan(20);
        expect(reply.buttons.length).toBeGreaterThan(0);
      }
    }
  });
});
