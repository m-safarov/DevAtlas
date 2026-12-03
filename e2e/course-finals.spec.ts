import { expect, test, type Page, type Download } from '@playwright/test';
import { readFile } from 'node:fs/promises';
import JSZip from 'jszip';

test.beforeEach(async ({ context }) => {
  await context.addCookies([
    { name: 'react-mentor-locale', value: 'en', url: 'http://127.0.0.1:3100' },
  ]);
});
async function archive(download: Download) {
  const path = await download.path();
  expect(path).toBeTruthy();
  return JSZip.loadAsync(await readFile(path!));
}

async function verifyStep(page: Page, solution: string) {
  const editor = page.locator('article textarea');
  const run = page.getByRole('button', { name: 'Run checks', exact: true });
  await run.click();
  await expect(page.locator('article [role=status] > p').first()).toHaveText('Try again');
  await editor.fill(solution);
  await run.click();
  await expect(page.locator('article [role=status] > p').first()).toHaveText('All checks passed.');
}

test('SQL final opens from the plan, checks three views and exports the learner queries', async ({
  page,
}) => {
  test.setTimeout(90000);
  await page.goto('/courses/sql/plan');
  await page.locator('a[href="/courses/sql/project"]').click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Library lending dashboard');
  const queries = [
    'SELECT branch,due FROM loans WHERE returned IS NULL ORDER BY branch,due',
    "SELECT b.id,COUNT(l.due) FROM branches b LEFT JOIN loans l ON b.id=l.branch AND l.returned IS NULL AND l.due<'2026-05-10' GROUP BY b.id ORDER BY b.id",
    "SELECT branch,COUNT(*),MIN(due) FROM loans WHERE returned IS NULL AND due<'2026-05-10' GROUP BY branch ORDER BY 2 DESC,3,1",
  ];
  for (const [i, query] of queries.entries()) {
    await verifyStep(page, query);
    if (i < 2) await page.getByRole('button', { name: 'Next exercise' }).click();
  }
  const pending = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Download my project' }).click();
  const pack = await archive(await pending);
  expect(await pack.file('priority/solution.sql')?.async('string')).toBe(queries[2]);
  await page.reload();
  await expect(page.locator('article textarea')).toHaveValue(queries[0]);
  await expect(
    page
      .getByRole('navigation', { name: 'Project stages' })
      .getByRole('button')
      .filter({ hasText: '✓' }),
  ).toHaveCount(3);
});

test('JavaScript final reconstructs a queue and keeps the passing draft', async ({ page }) => {
  test.setTimeout(90000);
  await page.goto('/courses/javascript-pro/project');
  const steps = [
    'function solve(jobs){return [...new Set(jobs.map(j=>j.id))]}',
    "function solve(job){for(let i=0;i<Math.min(3,job.outcomes.length);i++){let s=job.outcomes[i];if(s!=='retry')return [job.id,s,i+1]}return [job.id,'exhausted',Math.min(3,job.outcomes.length)]}",
    "function solve(jobs){const seen=new Set();let queue=jobs.filter(j=>{if(seen.has(j.id))return false;seen.add(j.id);return true});let result=[];for(let i=0;queue.length;i++){const next=[], round=[];for(const job of queue){let s=job.outcomes[i];if(s==='retry'){if(i<2 && i+1<job.outcomes.length)next.push(job);else s='exhausted'}round.push([job.id,s])}result.push(round);queue=next}return result}",
  ];
  for (const [i, solution] of steps.entries()) {
    await verifyStep(page, solution);
    if (i < 2) await page.getByRole('button', { name: 'Next exercise' }).click();
  }
  await page.reload();
  await expect(page.locator('article textarea')).toHaveValue(steps[0]);
});

test('Native final exports current code and checks imported results against the authored cases', async ({
  page,
}) => {
  await page.goto('/courses/python/project');
  const code = 'print("total|0")';
  await page.getByRole('textbox').fill(code);
  const pending = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Download project and tests' }).click();
  const zip = await archive(await pending);
  expect(await zip.file('expenses.py')?.async('string')).toBe(code);
  const project = JSON.parse(await zip.file('project.json')!.async('string'));
  const input = page.locator('input[type=file]');
  await input.setInputFiles({
    name: 'result.json',
    mimeType: 'application/json',
    buffer: Buffer.from('{"id":"wrong","runs":[]}'),
  });
  await expect(page.locator('main').getByText('Choose result.json generated for this project.')).toBeVisible();
  await input.setInputFiles({
    name: 'result.json',
    mimeType: 'application/json',
    buffer: Buffer.from(
      JSON.stringify({
        id: 'python',
        runs: project.cases.map(() => ({ ok: true, actual: 'total|0', error: '' })),
      }),
    ),
  });
  await expect(page.getByRole('status').getByText('1. Check again')).toBeVisible();
  await expect(page.getByRole('status').getByText('2. Passed')).toBeVisible();
  await page.reload();
  await expect(page.getByRole('textbox')).toHaveValue(code);
});

test('Written project saves the learner artifact and exports an offline page', async ({ page }) => {
  await page.goto('/courses/ux-design/project');
  await expect(page.getByRole('heading', { level: 1 })).toHaveCount(1);
  const fields = page.locator('textarea');
  const note = 'Visitor <A> looked for opening hours first.';
  await fields.nth(0).fill(note);
  await fields.nth(1).fill('Moved opening hours beside the branch name.');
  await fields.nth(2).fill('Compare time to find a branch before and after.');
  await page.reload();
  await expect(fields.nth(0)).toHaveValue(note);
  const pending = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Download project ZIP' }).click();
  const zip = await archive(await pending);
  const html = await zip.file('index.html')!.async('string');
  expect(html).toContain('Visitor &lt;A&gt;');
  expect(html).toContain('Moved opening hours');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});
