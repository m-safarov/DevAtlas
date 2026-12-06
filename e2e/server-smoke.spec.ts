import { expect, test } from '@playwright/test';

test('direct public, learning and account routes render without server errors',async({request})=>{
  test.setTimeout(120_000);
  const routes = [
    '/', '/privacy', '/terms', '/start', '/onboarding', '/career-test',
    '/login', '/auth/callback', '/profile', '/profile/edit', '/settings', '/devices',
    '/home', '/courses', '/courses/category/programming', '/courses/html',
    '/courses/html/plan', '/courses/html/home?day=1', '/courses/html/tests?day=1',
    '/courses/html/answers?day=1', '/courses/html/revision', '/courses/react',
    '/courses/react/practice-library', '/plan', '/plan/1', '/lesson/topic-1',
    '/practice', '/study', '/tests?course=html&day=1', '/interview', '/answers', '/answers/deep-1',
    '/roadmap', '/dictionary', '/code-analysis', '/weak-topics', '/revision', '/bookmarks', '/notes',
    '/progress', '/plans', '/community', '/arena', '/sandbox', '/workshops',
    '/workshops/telegram-bots', '/programs', '/portfolio', '/certificates', '/ultra-studio',
    '/u/invalid-token', '/verify/invalid-token',
  ];
  for(const path of routes) {
    const response=await request.get(path);
    expect(response.status(),path).toBe(200);
    const html=await response.text();
    expect(html,path).not.toContain('Internal Server Error');
    if(path==='/')expect(html).toContain('От нового интереса');
  }
});

test('legacy page aliases redirect at the HTTP boundary', async ({ request }) => {
  for (const [alias, target] of [
    ['/notes', '/progress'], ['/devices', '/settings'], ['/dictionary', '/plan'],
    ['/roadmap', '/plan'], ['/code-analysis', '/practice'], ['/weak-topics', '/revision'],
  ]) {
    const response = await request.get(alias, { maxRedirects: 0 });
    expect(response.status(), alias).toBe(307);
    expect(new URL(response.headers().location, response.url()).pathname, alias).toBe(target);
  }
});

test('the public page renders all three interface locales on the server',async({request})=>{
  for(const [country,lead] of [['RU','От нового интереса'],['US','Turn your curiosity'],['TJ','Аз шавқи нав']] as const) {
    const response=await request.get('/',{headers:{'x-vercel-ip-country':country}});
    expect(response.status(),country).toBe(200);
    expect(await response.text(),country).toContain(lead);
  }
});

test('main navigation opens study and account pages that survive refresh', async ({ page }) => {
  test.setTimeout(120_000);
  await page.goto('/courses');
  await expect(page.locator('[data-course="html"]')).toBeVisible();
  for (const [path, heading] of [
    ['/progress', 'Прогресс'],
    ['/bookmarks', 'Закладки'],
    ['/settings', 'Настройки'],
    ['/profile', 'Личный профиль'],
  ]) {
    const mobileToggle = page.locator('.app-header button.mobile-menu');
    if (await mobileToggle.isVisible()) await mobileToggle.click();
    await page.locator(`#learning-sidebar a[href="${path}"]`).first().click();
    await expect(page).toHaveURL(new RegExp(path + '$'));
    await expect(page.getByRole('heading', { name: heading, exact: true, level: 1 })).toBeVisible();
    await page.reload();
    await expect(page.getByRole('heading', { name: heading, exact: true, level: 1 })).toBeVisible();
  }
});

test('signed-out administration returns a real 404 page', async ({ page, request }) => {
  for (const path of ['/admin', '/admin/users', '/admin/audit']) {
    const response = await page.goto(path);
    expect(response?.status(), path).toBe(404);
    await expect(page.locator('#not-found-heading')).toBeVisible();
    await expect(page.getByRole('navigation', { name: 'DevAtlas Admin' })).toHaveCount(0);
  }
  expect((await request.get('/api/admin/users')).status()).toBe(401);
});
