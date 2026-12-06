import { expect, test } from '@playwright/test';

const key = 'react-mentor-learning-v2';
const valid = [
  '<!doctype html>',
  '<html lang="en">',
  '<head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Practice</title></head>',
  '<body><main><h1>Practice</h1><p>My first page.</p><a href="https://developer.mozilla.org/">Docs</a></main></body>',
  '</html>',
].join('\n');

test('HTML practice shows a precise error before accepting a corrected submission', async ({ page }) => {
  test.setTimeout(60000);
  await page.addInitScript(({ key, draft }) => {
    if (self !== top || localStorage.getItem(key)) return;
    localStorage.setItem(key, JSON.stringify({ version: 2, state: {
      language: 'en', contentLanguage: 'en', courses: { html: { drafts: { 'html-day-01': draft } } },
    } }));
  }, { key, draft: valid.replace(' lang="en"', '') });
  await page.goto('/practice?course=html&day=1');
  const practice = page.locator('.course-practice-studio');
  const check = practice.getByRole('button', { name: 'Check solution', exact: true });
  const result = practice.locator('.practice-validation').getByRole('status');
  await check.click();
  await expect(result).toContainText('Incorrect. Fix:');
  await expect(result.locator('strong')).toHaveAttribute('style', /var\(--danger-text\)/);
  await expect(practice.locator('li.failed')).toHaveText(/Set the html lang attribute.*Line 2/);

  await expect(practice.locator('.monaco-editor')).toBeVisible();
  await page.evaluate((source) => {
    const monaco = (window as unknown as {
      monaco: { editor: { getModels: () => { setValue: (code: string) => void }[] } };
    }).monaco;
    monaco.editor.getModels()[0].setValue(source);
  }, valid);

  await expect(result).toHaveCount(0);
  await check.click();
  await expect(result).toContainText('Correct. Practice saved.');
  await expect(result.locator('strong')).toHaveAttribute('style', /var\(--success-text\)/);
  await expect(practice.locator('li.failed')).toHaveCount(0);
  await expect.poll(() => page.evaluate((storageKey) => JSON.parse(localStorage.getItem(storageKey)!).state.courses.html.completedPractice, key)).toContain('html-day-01');
});
