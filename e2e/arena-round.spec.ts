import { expect, test } from '@playwright/test';

test('finishes a guest duel and displays the score returned by the leaderboard', async ({
  page,
}) => {
  let finished: Record<string, unknown> | undefined;
  await page.route('**/api/arena/leaderboard', async (route) => {
    if (route.request().method() === 'GET') {
      return route.fulfill({ json: { configured: true, entries: [] } });
    }
    const round = route.request().postDataJSON();
    if (round.action === 'start') return route.fulfill({ json: { token: 'browser-round' } });
    finished = round;
    return route.fulfill({ json: { ok: true, persisted: true, score: 721 } });
  });
  const response = await page.goto('/arena');
  expect(response?.headers()['content-security-policy']).toContain("form-action 'self'");
  await page.getByRole('button', { name: 'Начать дуэль (2 минуты)' }).click();
  for (let n = 1; n <= 6; n++) {
    await expect(page.getByText('Вопрос ' + n + ' из 6')).toBeVisible();
    await page.locator('h2 + div > button').first().click();
  }
  await expect(page.getByText('721', { exact: true })).toBeVisible();
  expect(finished).toMatchObject({
    action: 'finish',
    token: 'browser-round',
    answers: [0, 0, 0, 0, 0, 0],
  });
  expect(finished).not.toHaveProperty('score');
});
