import { expect, test, type Page } from '@playwright/test';
import { readFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';

const heading = '<h1>Community studio</h1>';
const htmlSamples = [
  '<main>' +
    heading +
    '<nav><a href="#hours">Hours</a> <a href="#visit">Visit</a></nav><section id="visit"><h2>Visit</h2><p>Ring the bell on the east door.</p></section><section id="hours"><h2>Hours</h2><p>Saturday until 5.</p></section></main>',
  '<main>' +
    heading +
    '<article><h2>Poster</h2><p>We enlarged the event date.</p><ul><li>Paper</li><li>Ink</li></ul></article><article><h2>Calendar</h2><p>I grouped events by room.</p><ol><li>Pen</li><li>Ruler</li></ol></article></main>',
  '<main><h1>Designs by Mehr</h1><p>I make public notices for neighbourhood clubs.</p><nav><a href="#work">My work</a> <a href="#contact">Get in touch</a></nav><section id="work"><h2>Case studies</h2><article><h3>Library notice</h3><p>Visitors could find the weekend hours.</p></article><article><h3>Book fair map</h3><p>Readers found their table sooner.</p></article></section><section id="contact"><h2>Contact</h2><address>Mehr · mehr@example.test</address></section></main>',
];
const layout =
  '.schedule{display:grid;gap:16px}@media(min-width:650px){.schedule{grid-template-columns:repeat(3,minmax(0,1fr))}}';
const chrome =
  '.workshop{padding:20px}.action{display:inline-flex;align-items:center;min-height:44px}';
const cssSamples = [
  'h1{font-size:38px}' + chrome,
  layout,
  layout + chrome + '.status.open{background:#d4f7dc}.status.full{background:#fce9c8}',
];

async function run(page: Page, stage: number, code: string, count: number) {
  await page
    .getByRole('navigation', { name: 'Project stages' })
    .getByRole('button')
    .nth(stage)
    .click();
  const editor = page.locator('article textarea');
  const status = page.locator('article [role=status]');
  const check = page.getByRole('button', { name: 'Preview and check' });
  await check.click();
  await expect(status).toContainText('Revise');
  await editor.fill(code);
  await check.click();
  await expect(status).toContainText(count + '/' + count);
  await expect(status).not.toContainText('Revise');
}

test.beforeEach(async ({ context }) => {
  await context.addCookies([
    { name: 'react-mentor-locale', value: 'en', url: 'http://127.0.0.1:3100' },
  ]);
});

test('HTML final grades a directory, exhibit and an original portfolio; saved source exports offline', async ({
  page,
  browser,
}, testInfo) => {
  await page.goto('/courses/html/project');
  for (let i = 0; i < 3; i++) await run(page, i, htmlSamples[i], [3, 3, 6][i]);
  const preview = page.frameLocator('iframe[title="Page preview · 360 px"]');
  await preview.getByRole('link', { name: 'Get in touch' }).click();
  await expect.poll(() => preview.locator('html').evaluate(() => location.hash)).toBe('#contact');
  await expect(preview.locator('address')).toHaveText('Mehr · mehr@example.test');
  const pending = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Download my page' }).click();
  const download = await pending;
  expect(download.suggestedFilename()).toBe('html-portfolio.html');
  const file = await readFile((await download.path())!, 'utf8');
  expect(file).toContain('Book fair map');
  expect(file).toContain('href="#contact"');
  const filename = testInfo.outputPath('learner-portfolio.html');
  await download.saveAs(filename);
  const offline = await browser.newContext({ offline: true });
  try {
    const saved = await offline.newPage();
    await saved.goto(pathToFileURL(filename).href);
    await saved.getByRole('link', { name: 'Get in touch' }).click();
    await expect(saved).toHaveURL(/#contact$/);
    await expect(saved.locator('address')).toHaveText('Mehr · mehr@example.test');
    await expect(saved.getByRole('heading', { level: 1 })).toHaveText('Designs by Mehr');
  } finally {
    await offline.close();
  }
  await page.reload();
  await page.getByRole('navigation', { name: 'Project stages' }).getByRole('button').nth(2).click();
  await expect(page.locator('article textarea')).toHaveValue(htmlSamples[2]);
  await expect(
    page
      .getByRole('navigation', { name: 'Project stages' })
      .getByRole('button')
      .filter({ hasText: '✓' }),
  ).toHaveCount(3);
});

test('CSS final measures both viewport layouts, pinpoints a broken desktop rule and exports the board', async ({
  page,
}) => {
  await page.goto('/courses/css/project');
  for (let i = 0; i < 3; i++) await run(page, i, cssSamples[i], [3, 4, 7][i]);
  const desktop = page.getByRole('button', { name: 'Desktop · 800 px' });
  await desktop.click();
  const frame = page.frameLocator('iframe[title="Page preview · 800 px"]');
  await expect(frame.locator('.workshop')).toHaveCount(3);
  const coords = await frame
    .locator('.workshop')
    .evaluateAll((items) => items.map((el) => el.getBoundingClientRect().x));
  expect(coords[1]).toBeGreaterThan(coords[0]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  const pending = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Download my page' }).click();
  const file = await readFile((await (await pending).path())!, 'utf8');
  expect(file).toContain('.status.open{background:#d4f7dc}');
  expect(file).toContain('Community workshops');
  const editor = page.locator('article textarea');
  await editor.fill(cssSamples[2].replace('min-width:650px', 'min-width:1200px'));
  await page.getByRole('button', { name: 'Preview and check' }).click();
  await expect(page.locator('article [role=status]')).toContainText('6/7');
  await expect(
    page.locator('article [role=status] li').filter({ hasText: 'At 800 px' }),
  ).toContainText('Revise');
});
