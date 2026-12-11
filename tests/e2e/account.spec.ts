import { expect, test, type Page } from '@playwright/test';

// Login traces, screenshots and video must never capture credentials or tokens.
test.use({ trace: 'off', screenshot: 'off', video: 'off' });

const email = process.env.E2E_EMAIL;
const password = process.env.E2E_PASSWORD;
const profile = (page: Page) => page.getByRole('button', { name: 'Личный профиль' });

async function visitAsGuest(page: Page) {
  await page.goto('/login');
  await page.locator('.guest-button, .auth-unavailable button').click();
  await expect(page).toHaveURL(/\/home(?:[?#]|$)/);
  await expect(profile(page)).toBeVisible();
}

test('a guest can enter the learning workspace', async ({ page }) => {
  await visitAsGuest(page);
  await page.reload();
  await expect(profile(page)).toBeVisible();
});

test('a private profile edit requires a redirect to sign in', async ({ page }) => {
  await page.goto('/profile/edit?next=https%3A%2F%2Fexample.org%2F#section');
  await expect(page).toHaveURL(/\/login(?:[?#]|$)/);
  const destination = new URL(page.url());
  expect([...destination.searchParams]).toEqual([['next', '/profile/edit']]);
  expect(destination.hash).toBe('');
  await expect(page.getByLabel('Электронная почта', { exact: true })).toBeVisible();
});

test('the selected interface language survives a reload', async ({ page }) => {
  await visitAsGuest(page);
  await page.locator('.language-link').click();
  await page.getByRole('menuitemradio', { name: /Тоҷикӣ/ }).click();
  await expect(page.locator('html')).toHaveAttribute('lang', 'tg');
  await page.reload();
  await expect(page.locator('.language-link')).toHaveText('TG');
  await expect(page.locator('html')).toHaveAttribute('lang', 'tg');
});

test.describe('dedicated account', () => {
  test('sign in, restore session after reload, then sign out', async ({ page }) => {
    test.skip(!email || !password, 'Requires E2E_EMAIL and E2E_PASSWORD');
    await page.goto('/login');
    await page.getByLabel('Электронная почта', { exact: true }).fill(email!);
    await page.getByLabel('Пароль', { exact: true }).fill(password!);
    await page.getByRole('button', { name: 'Войти с email', exact: true }).click();
    await expect(page).toHaveURL(/\/home(?:[?#]|$)/);
    await expect(profile(page)).toBeVisible();
    await page.reload();
    await profile(page).click();
    await page.getByRole('menuitem', { name: 'Выйти из аккаунта', exact: true }).click();
    await expect(page.getByLabel('Электронная почта', { exact: true })).toBeVisible();
    await page.reload();
    await expect(page.getByLabel('Электронная почта', { exact: true })).toBeVisible();
  });
});
