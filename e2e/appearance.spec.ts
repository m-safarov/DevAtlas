import { expect, test } from '@playwright/test';

test('theme switch follows the learner from the public page through sign-in and the workspace', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const html = page.locator('html');
  const toggle = page.locator('.theme-toggle');
  await page.goto('/');
  await expect(html).toHaveAttribute('data-theme', 'dark');
  await expect(toggle).toBeEnabled();
  await toggle.click();
  await expect(html).toHaveAttribute('data-theme', 'light');
  await expect(toggle.locator('.theme-moon')).toBeVisible();
  for (const route of ['/login', '/courses']) {
    await page.goto(route);
    await expect(toggle).toBeEnabled();
    await expect(html).toHaveAttribute('data-theme', 'light');
    await expect(page.locator('.atlas-sky')).toBeVisible();
  }
  await toggle.click();
  await expect(html).toHaveAttribute('data-theme', 'dark');
  await page.reload();
  await expect(toggle).toBeEnabled();
  await expect(html).toHaveAttribute('data-theme', 'dark');
  await expect(toggle.locator('.theme-sun')).toBeVisible();
});

test('assistant buttons leave each phone tab clickable and show a still portrait with reduced motion', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/courses');
  const tabs = page.locator('.mobile-tab-bar a');
  await expect(tabs).toHaveCount(4);
  for (const width of [320, 390, 430]) {
    await page.setViewportSize({ width, height: 740 });
    for (const tab of await tabs.all()) {
      await expect(tab).toBeInViewport({ ratio: 1 });
      await tab.click({ trial: true });
    }
    const tutor = await page.locator('.tutor-bubble').boundingBox();
    const lastTab = await tabs.last().boundingBox();
    expect(lastTab!.x + lastTab!.width).toBeLessThanOrEqual(tutor!.x);
  }
  await page.locator('.agent-bubble[aria-expanded]').click();
  const portrait = page.locator('.voice-dock .spatial-mark');
  await expect(portrait.locator('svg')).toBeVisible();
  await expect(portrait.locator('canvas')).toHaveCount(0);
  await page.keyboard.press('Escape');
  await expect(portrait).toHaveCount(0);
});

test('the last landing menu link is reachable on a landscape phone', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.setViewportSize({ width: 812, height: 320 });
  await page.goto('/');
  await page.locator('.landing-bar .landing-menu-toggle').click();
  const menu = page.locator('#public-mobile-navigation');
  const signIn = menu.locator('a[href="/login"]');
  await signIn.scrollIntoViewIfNeeded();
  await expect(signIn).toBeInViewport({ ratio: 1 });
  await expect(menu).toBeInViewport({ ratio: 1 });
  await signIn.click();
  await expect(page).toHaveURL('/login');
});

test('the sidebar logo closes the phone drawer and releases the scroll lock', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 740 });
  await page.goto('/home');
  const toggle = page.locator('.app-header .mobile-menu');
  await toggle.click();
  await expect(toggle).toHaveAttribute('aria-expanded', 'true');
  await page.locator('.sidebar .rail-brand').click();
  await expect(page).toHaveURL('/courses');
  await expect(toggle).toHaveAttribute('aria-expanded', 'false');
  await expect(page.locator('.sidebar')).toHaveAttribute('inert', '');
  await expect(page.locator('.sidebar-overlay')).toHaveCount(0);
  await expect(page.locator('body')).not.toHaveCSS('overflow-y', 'hidden');
});

test('a pending install prompt follows the learner through public and workspace routes', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto('/courses');
  const sidebar = page.locator('#sidebar-install .install-action');
  const prompt = page.locator('.install-actions');
  await expect(page.locator('.sidebar')).toBeVisible();
  await page.evaluate(() =>
    window.dispatchEvent(new Event('beforeinstallprompt', { cancelable: true })),
  );
  await expect(sidebar).toBeVisible();
  await page.locator('.sidebar a[href="/career-test"]').click();
  await expect(page).toHaveURL('/career-test');
  await expect(page.locator('.install-floating .install-action')).toBeVisible();
  await expect(prompt).toHaveCount(1);
  await page.goBack();
  await expect(page).toHaveURL('/courses');
  await expect(sidebar).toBeVisible();
  await expect(prompt).toHaveCount(1);
  await page.locator('#sidebar-install .install-dismiss').click();
  await expect(prompt).toHaveCount(0);
});
