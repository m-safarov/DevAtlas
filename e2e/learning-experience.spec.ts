import { expect, test } from '@playwright/test';
import html from '../src/content/courses/html.json';
import { buildPuzzle } from '../src/lib/games/code-order';

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    if (window.self !== window.top) return;
    sessionStorage.setItem('react-mentor-guest', 'true');
    if (!localStorage.getItem('react-mentor-learning-v2')) {
      localStorage.setItem(
        'react-mentor-learning-v2',
        JSON.stringify({ version: 2, state: { language: 'tg', contentLanguage: 'tg', preferenceClock: { language: 1 } } }),
      );
    }
  });
});

test('onboarding starts with direction and keeps the study schedule optional', async ({ page }, testInfo) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto('/');
  await page.locator('section[aria-labelledby="landing-hero-heading"] a[href="/onboarding"]').first().click();
  await expect(page).toHaveURL('/onboarding');
  await expect(page.getByRole('heading', { name: 'Роҳи омӯзиши худро ёбед' })).toBeVisible();
  await page.screenshot({ path: testInfo.outputPath('onboarding-question.png') });
  await page.locator('.answer-option').first().click();
  await page.getByRole('button', { name: 'Гузаштан бе санҷиш' }).click();
  await expect(page.getByRole('heading', { name: /HTML \+ CSS/ })).toBeVisible();
  await expect(page.locator('.onboarding-week span.active')).toHaveCount(5);
  await page.getByText('Танзимоти омӯзиш (ихтиёрӣ)', { exact: true }).click();
  await page.locator('select').filter({ has: page.locator('option[value="3"]') }).first().selectOption('3');
  await expect(page.locator('.onboarding-week span.active')).toHaveCount(3);
  await page.screenshot({ path: testInfo.outputPath('onboarding-plan.png'), fullPage: true });
  expect(await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth)).toBe(false);
  await page.goto('/settings');
  await expect(page.locator('.onboarding-banner')).toContainText('HTML + CSS');
  expect(errors).toEqual([]);
});

test('general placement still measures knowledge and recommends a course', async ({ page }, testInfo) => {
  await page.goto('/onboarding');
  await page.locator('.answer-option').first().click();
  await expect(page.getByRole('heading', { name: 'Санҷиши кӯтоҳи дониш' })).toBeVisible();
  await page.getByRole('combobox', { name: 'Курс барои санҷиш' }).selectOption('');
  await page.getByRole('button', { name: /Сар кардан/ }).click();
  await expect(page.getByText('Савол 1 аз 6', { exact: false })).toBeVisible();
  await page.getByRole('button', { name: '<a>', exact: true }).click();
  await page.locator('.answer-option').first().click();
  await expect(page.locator('.placement-code')).toContainText('nums.map');
  for (let index = 0; index < 4; index++)
    await page.getByRole('button', { name: 'Намедонам', exact: true }).click();
  await expect(page.getByRole('heading', { name: /JavaScript · JS1/ })).toBeVisible();
  await expect(page.locator('.level-badge')).toContainText('Миёна');
  await expect(page.locator('.onboarding-level')).toContainText('2 / 6');
  await page.screenshot({ path: testInfo.outputPath('placement-result.png'), fullPage: true });
  expect(await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth)).toBe(false);
});

test('placement can be skipped and then uses the selected self-estimate', async ({ page }) => {
  await page.goto('/onboarding');
  await page.locator('.answer-option').first().click();
  await page.getByRole('combobox', { name: 'Душвории санҷиш' }).selectOption('middle');
  await page.getByRole('button', { name: 'Гузаштан бе санҷиш' }).click();
  await expect(page.getByText('Сатҳи тахминӣ аз рӯи ҷавобҳои худи шумо.', { exact: true })).toBeVisible();
  await expect(page.locator('.level-badge')).toContainText('Миёна');
});

test('a course-specific check reviews all six answers and keeps the original course accessible', async ({
  page,
}) => {
  await page.goto('/onboarding');
  const selectedCourse = () =>
    page.evaluate(() => JSON.parse(localStorage.getItem('react-mentor-learning-v2')!).state.selectedCourse);
  await page.locator('.answer-option').first().click();
  const previousCourse = await selectedCourse();
  await page.getByRole('combobox', { name: 'Курс барои санҷиш' }).selectOption('javascript-pro');
  const request = page.waitForResponse(response =>
    new URL(response.url()).pathname === '/api/onboarding/assessment' && response.ok(),
  );
  await page.getByRole('button', { name: /Сар кардан/ }).click();
  const { questions } = await (await request).json();
  expect(questions).toHaveLength(6);
  for (const [index, question] of questions.entries()) {
    await expect(page.getByText(`Савол ${index + 1} аз 6`, { exact: false })).toBeVisible();
    await expect(page.getByRole('heading', { name: question.question.tg })).toBeVisible();
    await page.getByRole('button', { name: 'Намедонам', exact: true }).click();
  }
  await expect(page.locator('.onboarding-level')).toContainText('0 / 6');
  await page.getByText('Баррасии ҷавобҳо', { exact: true }).click();
  const review = page.locator('details[open] li');
  await expect(review).toHaveCount(6);
  await expect(review.first()).toContainText(questions[0].explanation.tg);
  expect(await selectedCourse()).toBe(previousCourse);
  await expect(page.locator('a.button[href="/courses/javascript-2/plan"]')).toBeVisible();
  await page.getByRole('link', { name: /Кушодани.*JavaScript/ }).click();
  await expect(page).toHaveURL('/courses/javascript-pro/plan');
});

for (const { course, high, low } of [
  { course: 'html', high: '/courses/css/plan', low: '/courses/html/plan' },
  { course: 'react', high: '/courses/react', low: '/courses/javascript-2/plan' },
]) {
  for (const correct of [true, false]) {
    test(`${course} placement opens the ${correct ? 'high-score' : 'low-score'} recommendation`, async ({ page }) => {
      await page.goto('/onboarding');
      await page.locator('.answer-option').first().click();
      await page.getByRole('combobox', { name: 'Курс барои санҷиш' }).selectOption(course);
      const assessment = page.waitForResponse(response =>
        new URL(response.url()).pathname === '/api/onboarding/assessment',
      );
      await page.getByRole('button', { name: 'Сар кардан', exact: true }).click();
      const response = await assessment;
      expect(response.status()).toBe(200);
      const { questions } = await response.json();
      expect(questions).toHaveLength(6);
      for (const question of questions) {
        await expect(page.getByRole('heading', { name: question.question.tg })).toBeVisible();
        if (correct) await page.locator('.answer-option').nth(question.correctIndex).click();
        else await page.getByRole('button', { name: 'Намедонам', exact: true }).click();
      }
      await expect(page.locator('.onboarding-level')).toContainText(correct ? '6 / 6' : '0 / 6');
      await page.getByText('Баррасии ҷавобҳо', { exact: true }).click();
      const review = page.locator('details[open] li');
      await expect(review).toHaveCount(6);
      await expect(review.first()).toContainText(questions[0].explanation.tg);
      const recommendation = page.getByRole('link', { name: 'Курсро сар кардан', exact: true });
      const next = correct ? high : low;
      await expect(recommendation).toHaveAttribute('href', next);
      await recommendation.click();
      await expect(page).toHaveURL(next);
      await expect(page.getByRole('heading', { level: 1 }).first()).toBeVisible();
    });
  }
}

test('Day 0 explains VS Code and the console and checks understanding', async ({
  page,
}, testInfo) => {
  await page.goto('/start');
  await expect(page.getByRole('heading', { name: 'Рӯзи 0: аз ин ҷо сар кунед' })).toBeVisible();
  await expect(page.getByText('code.visualstudio.com', { exact: false }).first()).toBeVisible();
  const question = page.locator('.start-question').nth(1);
  await question.locator('.answer-option').nth(1).click();
  await expect(question.getByRole('status')).toContainText('Дуруст!');
  await page.screenshot({ path: testInfo.outputPath('start-here.png'), fullPage: true });
});

test(`lessons have an ordering game; guest practice blocks large pastes`, async ({
  page,
  context,
  browserName,
}, testInfo) => {
  await page.goto('/courses/html/home?day=1');
  // The game sits in a closed block of the lesson step.
  await page.locator('summary').getByText('Бозии хурд', { exact: true }).click();
  const game = page.locator('.code-game');
  await expect(game).toBeVisible({ timeout: 30000 });
  await game.scrollIntoViewIfNeeded();
  // Numbered places 1 → ?, 2 → ?: a wrong order is named, then the right order is accepted.
  const day = html.lessons[0];
  const puzzle = buildPuzzle(
    day.sections.map((section) => ({ code: section.code, title: section.title.tg })),
    day.id,
  )!;
  const lines = puzzle.lines.map((line) => line.trim());
  expect(lines.length).toBeGreaterThanOrEqual(3);
  await expect(game.locator('.code-game-slot-empty')).toHaveCount(lines.length);
  for (const line of [...lines].reverse())
    await game.locator('.code-game-line', { hasText: line }).first().click();
  await game.getByRole('button', { name: 'Санҷидан' }).click();
  await expect(game.locator('.warning-text')).toBeVisible();
  await game.getByRole('button', { name: 'Аз нав' }).click();
  for (const line of lines)
    await game.locator('.code-game-line', { hasText: line }).first().click();
  await game.getByRole('button', { name: 'Санҷидан' }).click();
  await expect(game.locator('.success-text')).toBeVisible();
  await game.screenshot({ path: testInfo.outputPath('code-game.png') });

  await page.goto('/courses/html/practice?day=1');
  if (browserName !== 'chromium') return;
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  const editor = page.locator('.monaco-editor').first();
  await expect(editor).toBeVisible({ timeout: 30000 });
  await expect(
    page.getByText('Emmet баъд аз дарсҳои аввал кушода мешавад', { exact: false }),
  ).toBeVisible();
  await editor.click();
  await page.evaluate(() =>
    navigator.clipboard.writeText(
      '<!doctype html>\n<html lang="tg">\n<head><title>Copy</title></head>\n<body><main><h1>Copied answer</h1></main></body>\n</html>',
    ),
  );
  await page.keyboard.press('ControlOrMeta+V');
  await expect(page.getByText('Гузоштани матни калон бекор шуд', { exact: false })).toBeVisible();
  const value = await page.evaluate(() =>
    (
      window as unknown as { monaco: { editor: { getModels: () => { getValue: () => string }[] } } }
    ).monaco.editor
      .getModels()
      .map((model) => model.getValue())
      .join(''),
  );
  expect(value).not.toContain('Copied answer');
  await page.screenshot({ path: testInfo.outputPath('paste-guard.png') });
});

test('a direction page exposes its filters and a card opens the plan', async ({
  page,
}, testInfo) => {
  const { COURSE_CATALOG } = await import('../src/content/courses/catalog');
  const listed = COURSE_CATALOG.filter(
    (course) => course.id !== 'javascript-2' && course.category === 'programming',
  );
  await page.goto('/courses/category/programming');
  await expect(page.locator('.course-card')).toHaveCount(listed.length);
  await expect(page.locator('.catalog-filter-panel').getByRole('textbox')).toBeVisible();
  await expect(page.locator('.course-catalog').getByRole('combobox')).toHaveCount(2);
  // Retired level and length filters must stay gone.
  await expect(
    page.locator('.course-extra-filters, .course-access-filters, .subtrack-filters'),
  ).toHaveCount(0);
  await page.screenshot({ path: testInfo.outputPath('direction-page.png') });
  await page.locator('[data-course=html] .course-open').click();
  await expect(page).toHaveURL('/courses/html/plan');
});

test(`JavaScript-1 practice runs real function tests in the browser`, async ({
  page,
}) => {
  await page.goto('/courses/javascript-1/practice?day=1');
  await expect(page.locator('.monaco-editor').first()).toBeVisible({ timeout: 30000 });
  const setCode = (code: string) =>
    page.evaluate((value) => {
      const models = (
        window as unknown as {
          monaco: { editor: { getModels: () => { setValue: (v: string) => void }[] } };
        }
      ).monaco.editor.getModels();
      models[models.length - 1].setValue(value);
    }, code);
  const run = page.getByRole('button', { name: 'Санҷидани ҳал' });
  await setCode('function describeUser(name, age) { return name + age; }');
  await run.click();
  await expect(page.locator('.function-practice [role=status]')).toContainText('× Нодуруст', {
    timeout: 15000,
  });
  await setCode('function describeUser(name, age) {\n  return `${name}, ${age}`;\n}');
  await run.click();
  await expect(page.locator('.function-practice [role=status]')).toContainText('✓ Дуруст', {
    timeout: 15000,
  });
});
