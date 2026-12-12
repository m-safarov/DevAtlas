import { expect, test } from '@playwright/test';

test.use({ locale: 'tg-TJ' });

test.beforeEach(async ({ page, context, baseURL }) => {
  await context.addCookies([{ name: 'react-mentor-locale', value: 'ru', url: baseURL! }]);
  await page.addInitScript(() => {
    const key = 'react-mentor-learning-v2';
    if (!localStorage.getItem(key)) {
      localStorage.setItem(key, JSON.stringify({
        version: 2,
        state: { language: 'ru', contentLanguage: 'en', preferenceClock: { language: 42 }, studied: ['intro'] },
      }));
    }
  });
});

test('a legacy link keeps its negotiated language after hydration without replacing saved preferences', async ({
  page, context,
}) => {
  await page.goto('/es/courses?tag=keep');
  await expect(page).toHaveURL(/\/courses\?tag=keep&lang=tg$/);
  await expect(page.getByRole('heading', { name: 'Ҳамаи курсҳо', exact: true })).toBeVisible();
  await expect(page.locator('.language-link')).toHaveText('TG');
  await expect(page.locator('html')).toHaveAttribute('lang', 'tg');
  expect((await context.cookies()).find(cookie => cookie.name === 'react-mentor-locale')?.value).toBe('ru');
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('react-mentor-learning-v2')!).state))
    .toMatchObject({ language: 'ru', contentLanguage: 'en', preferenceClock: { language: 42 }, studied: ['intro'] });

  await page.goto('/settings');
  await expect(page.locator('select').first()).toHaveValue('ru');
  await page.goto('/es/courses?tag=keep');
  await page.locator('.language-link').click();
  await page.getByRole('menuitemradio', { name: /English/ }).click();
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  await expect(page).toHaveURL(/\/courses\?tag=keep$/);
  await page.reload();
  await expect(page.locator('.language-link')).toHaveText('EN');
});

test('a learner can save the language of a temporary link directly from settings', async ({
  page, context,
}) => {
  await page.goto('/es/settings?tag=keep#preferences');
  await expect(page).toHaveURL(/\/settings\?tag=keep&lang=tg#preferences$/);
  await expect(page.locator('html')).toHaveAttribute('lang', 'tg');
  const preference = page.locator('.settings-panel select').first();
  await expect(preference).toHaveValue('ru');
  await preference.selectOption('tg');
  await expect(page).toHaveURL(/\/settings\?tag=keep#preferences$/);
  await page.reload();
  await expect(preference).toHaveValue('tg');
  await expect(page.locator('.settings-panel select').nth(1)).toHaveValue('en');
  expect((await context.cookies()).find(cookie => cookie.name === 'react-mentor-locale')?.value).toBe('tg');
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('react-mentor-learning-v2')!).state))
    .toMatchObject({ language: 'tg', contentLanguage: 'en', studied: ['intro'] });
});

test('Telegram opens the requested screen in its link language without persisting it', async ({
  page, context,
}) => {
  await page.goto('/telegram/continue?screen=%2Fcourses&lang=tg&tgWebAppData=fixture');
  await expect(page).toHaveURL(/\/courses\?lang=tg$/);
  await expect(page.getByRole('heading', { name: 'Ҳамаи курсҳо', exact: true })).toBeVisible();
  await expect(page.locator('.language-link')).toHaveText('TG');
  expect((await context.cookies()).find(cookie => cookie.name === 'react-mentor-locale')?.value).toBe('ru');
  await page.goto('/courses');
  await expect(page.locator('.language-link')).toHaveText('RU');
});

test('conflicting link languages leave the server and client on the saved locale', async ({ page }) => {
  const response = await page.goto('/courses?lang=tg&lang=en');
  expect(await response?.text()).toContain('<html lang="ru"');
  await expect(page.locator('.language-link')).toHaveText('RU');
  await expect(page.locator('html')).toHaveAttribute('lang', 'ru');
});
