import { expect, test } from '@playwright/test';
import { COURSE_CATALOG } from '../src/content/courses/catalog';
import { COURSE_CATEGORIES, PROGRAMMING_SUBTRACKS } from '../src/content/course-categories';

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    if (window.self !== window.top) return;
    const key = 'react-mentor-learning-v2';
    if (!localStorage.getItem(key))
      localStorage.setItem(
        key,
        JSON.stringify({ version: 2, state: { language: 'ru', contentLanguage: 'ru' } }),
      );
  });
});

// CSS is a full standalone course again and keeps its own catalog card.
const catalog = COURSE_CATALOG.filter((course) => course.id !== 'javascript-2');

test('HTML plan, direct day and history restore the saved day without fetching the whole course', async ({ page }) => {
  test.setTimeout(90_000);
  await page.addInitScript(() => {
    if (window.self !== window.top || sessionStorage.getItem('html-delivery-fixture')) return;
    sessionStorage.setItem('html-delivery-fixture', 'ready');
    localStorage.setItem('react-mentor-learning-v2', JSON.stringify({
      version: 2,
      state: {
        language: 'ru', contentLanguage: 'ru', selectedCourse: 'html', courseChosen: true,
        courses: { html: { confirmedDays: ['1'], completedTopics: ['html-day-01'],
          completedPractice: ['html-day-01'], drafts: { 'selected-day-v3': '2' } } },
      },
    }));
  });
  const requests: string[] = [];
  page.on('request', (request) => {
    const url = new URL(request.url());
    if (url.pathname === '/api/courses/html') requests.push(url.search);
  });
  await page.goto('/courses/html/plan');
  const nextDay = page.locator('.day-card[href="/courses/html/home?day=2"]');
  await expect(nextDay).toBeVisible();
  await expect(page.locator('.day-card')).toHaveCount(30);
  await nextDay.click();
  await expect(page.locator('#html-day-02')).toBeVisible();
  await page.reload();
  await expect(page.locator('#html-day-02')).toBeVisible();
  await page.goBack();
  await expect(nextDay).toBeVisible();
  await page.goForward();
  await expect(page.locator('#html-day-02')).toBeVisible();
  expect(requests).toEqual([]);

  await page.goto('/courses/html/home');
  await expect(page.locator('#html-day-02')).toBeVisible();
  expect(requests).toEqual(['?day=2&practice=1']);
});

test('catalog opens each direction on its own page and search finds courses everywhere', async ({
  page,
}, testInfo) => {
  await page.goto('/courses');
  await expect(page.getByRole('heading', { level: 1, name: 'Все курсы' })).toBeVisible();
  await expect(page.locator('.course-card h3').first()).toBeInViewport();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
    (await page.viewportSize())!.width,
  );
  for (const category of COURSE_CATEGORIES)
    await expect(page.locator(`.category-card[data-category="${category.id}"]`)).toBeVisible();
  await expect(page.locator('.course-card')).toHaveCount(catalog.length);
  await page.getByRole('textbox', { name: 'Найти курс', exact: true }).fill('Python');
  await expect(page.locator('[data-course="python"]')).toBeVisible();
  await page.getByRole('textbox', { name: 'Найти курс', exact: true }).fill('');
  await page.locator('.category-card[data-category="programming"]').click();
  await expect(page).toHaveURL(/\/courses\/category\/programming$/);
  await expect(page.locator('.course-card')).toHaveCount(
    catalog.filter((course) => course.category === 'programming').length,
  );
  for (const track of PROGRAMMING_SUBTRACKS)
    if (catalog.some((course) => course.subtrack === track.id))
      await expect(
        page.getByRole('heading', { name: track.labels.ru, exact: true, level: 2 }),
      ).toBeVisible();
  await page.getByRole('link', { name: 'Назад к направлениям' }).click();
  await page.locator('.category-card[data-category="design"]').click();
  await expect(page).toHaveURL(/\/courses\/category\/design$/);
  await expect(page.locator('.course-card')).toHaveCount(
    catalog.filter((course) => course.category === 'design').length,
  );
  await page.screenshot({ path: testInfo.outputPath('design-catalog.png'), fullPage: true });
});

test('category and track filters appear above the courses and survive reload', async ({ page }) => {
  await page.goto('/courses');
  const category = page.getByRole('combobox', { name: 'Направление', exact: true });
  const track = page.getByRole('combobox', { name: 'Специализация', exact: true });
  await expect(track).toBeInViewport();

  await track.selectOption('frontend');
  await expect(page).toHaveURL(/\/courses\?category=programming&track=frontend$/);
  await expect(page.locator('.course-card')).toHaveCount(
    catalog.filter((course) => course.subtrack === 'frontend').length,
  );
  await expect(page.locator('[data-course="html"]')).toBeVisible();
  await track.selectOption('backend');
  await expect(page.locator('.course-card')).toHaveCount(
    catalog.filter((course) => course.subtrack === 'backend').length,
  );
  await expect(page.locator('[data-course="html"]')).toHaveCount(0);
  await page.reload();
  await expect(category).toHaveValue('programming');
  await expect(track).toHaveValue('backend');
  await page.goBack();
  await expect(track).toHaveValue('frontend');
  await page.getByRole('button', { name: 'Сбросить фильтры' }).click();
  await expect(page).toHaveURL('/courses');
  await expect(page.locator('.course-card')).toHaveCount(catalog.length);
});

test('advanced courses share one level and signed-out learners can open them and practice', async ({
  page,
}) => {
  test.setTimeout(90000);
  await page.goto('/courses');
  await expect(page.locator('.course-access-filters, .course-extra-filters')).toHaveCount(0);
  await expect(page.getByText('Бесплатных курсов', { exact: true })).toBeVisible();
  await expect(page.locator('.course-card[data-access-tier="starter"]')).toHaveCount(catalog.length);
  for (const course of catalog.filter((entry) => entry.learningStage === 'advanced')) {
    const card = page.locator(`[data-course="${course.id}"]`);
    await expect(card.getByRole('heading')).toContainText('Продвинутый');
  }

  for (const id of ['javascript-pro', 'architecture-expert']) {
    await page.goto(`/courses/${id}/home?day=1`);
    await expect(page.getByRole('button', { name: 'Прочитал и понял', exact: true })).toBeVisible();
    const response = await page.request.get(`/api/courses/${id}?practice=1`);
    expect(response.status()).toBe(200);
    expect((await response.json()).lessons).toEqual(expect.arrayContaining([
      expect.objectContaining({ practice: expect.any(Object) }),
    ]));
  }
});

test('business day 1 handles practice access and unlocks day 2 after daily submission', async ({
  page,
}) => {
  const slow = expect.configure({ timeout: 20000 });
  test.setTimeout(90000);
  await page.goto('/courses/business-foundations/home?day=1');
  const article = page.locator('#business-foundations-day-01');
  await article.getByRole('button', { name: 'Прочитал и понял', exact: true }).click();
  await page.getByRole('group', { name: 'Мой день', exact: true }).getByRole('button', { name: 'Практика', exact: true }).click();
  await slow(page.locator('#day-practice')).toBeVisible();
  await expect(page.locator('.monaco-editor')).toHaveCount(0);
  await expect(page.locator('.learning-code-editor')).toHaveCount(0);
  const response =
    'Клиент: владелец небольшой кофейни. Задача: заранее учитывать остатки молока. Предложение: простой ежедневный список. Предположение: список уменьшит срочные закупки. Проверка: сравнить записи двух рабочих дней без сбора персональных данных.';
  await page.getByLabel('Ваш ответ', { exact: true }).fill(response);
  await page.reload();
  await page.getByRole('group', { name: 'Мой день', exact: true }).getByRole('button', { name: 'Практика', exact: true }).click();
  await expect(page.getByLabel('Ваш ответ', { exact: true })).toHaveValue(response);
  for (const criterion of await page.locator('.course-criterion input').all())
    await criterion.check();
  await page.getByRole('button', { name: 'Самопроверка проекта', exact: true }).click();
  const progress = await page.evaluate(
    () =>
      JSON.parse(localStorage.getItem('react-mentor-learning-v2')!).state.courses[
        'business-foundations'
      ],
  );
  expect(progress.drafts['business-foundations-day-01']).toBe(response);
  await article.getByRole('link', { name: 'Ответы и интервью', exact: true }).click();
  await slow(page).toHaveURL('/courses/business-foundations/answers?day=1');
  const exam = page.getByRole('region', { name: 'Проверка дня', exact: true });
  await exam.getByRole('button', { name: 'Начать', exact: true }).click();
  await exam.getByRole('button', { name: 'Отправить ответы', exact: true }).click();
  await expect(page.getByRole('region', { name: 'Разбор результата', exact: true })).toBeVisible();
  await page.locator('a[href="/courses/business-foundations/home?day=2"]').click();
  await slow(page).toHaveURL('/courses/business-foundations/home?day=2');
  await expect(page.locator('main article h2')).toBeVisible();
});
