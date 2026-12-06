import { expect, test } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(navigator, 'deviceMemory', { value: 2 }));
});

test('the directions link scrolls through the hero to the start of the laptop story', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/');
  const track = page.locator('#directions[data-laptop-track]');
  const heroLink = page.locator(
    'section[aria-labelledby="landing-hero-heading"] a[href="#directions"]',
  );
  await expect(heroLink).toBeInViewport();
  const expectedTop = await track.evaluate((element) =>
    Math.round(
      element.getBoundingClientRect().top +
        scrollY -
        parseFloat(getComputedStyle(element).scrollMarginTop),
    ),
  );
  const movement = page.evaluate(
    () =>
      new Promise<number[]>((resolve) => {
        const positions: number[] = [];
        const timer = setTimeout(finish, 2500);
        function record() {
          positions.push(scrollY);
        }
        function finish() {
          clearTimeout(timer);
          window.removeEventListener('scroll', record);
          window.removeEventListener('scrollend', finish);
          resolve(positions);
        }
        window.addEventListener('scroll', record, { passive: true });
        window.addEventListener('scrollend', finish, { once: true });
      }),
  );
  await heroLink.click();

  await expect(page).toHaveURL(/#directions$/);
  const positions = await movement;
  expect(positions.some((position) => position > 0 && position < expectedTop / 2)).toBe(true);
  await expect.poll(() => page.evaluate(() => scrollY)).toBeCloseTo(expectedTop, -1);
});

test('manual story selection stays active when scrolling a short viewport', async ({ page }) => {
  await page.setViewportSize({ width: 844, height: 390 });
  await page.goto('/#directions');
  const track = page.locator('[data-laptop-track]');
  await expect(track.locator('.sticky')).toHaveCSS('position', 'static');
  const step = track.getByRole('group').getByRole('button').nth(1);
  await step.click();
  await expect(step).toHaveAttribute('aria-pressed', 'true');
  const scrollPosition = await page.evaluate(() => scrollY);
  await page.mouse.wheel(0, 144);
  await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(scrollPosition);
  await expect(step).toHaveAttribute('aria-pressed', 'true');
  await expect(track.locator('[data-laptop-screen="2"]')).toBeAttached();
});

test('direction names stay readable at 320 pixels', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 844 });
  await page.goto('/#directions');
  const names = page.locator('#directions a[href^="/courses/category/"] strong');
  await expect(names).toHaveCount(6);
  expect(await names.evaluateAll((titles) => titles.every((title) => title.scrollWidth <= title.clientWidth))).toBe(true);
  await expect(names.first()).not.toHaveCSS('text-overflow', 'ellipsis');
});

test('a fast wheel burst visits the intervening story steps without blocking later content', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/');
  await page.evaluate(() => {
    const track = document.querySelector<HTMLElement>('[data-laptop-track]')!;
    window.scrollTo({ top: track.getBoundingClientRect().top + scrollY - 65, behavior: 'instant' });
  });
  const track = page.locator('[data-laptop-track]');
  const range = await track.evaluate((element) => (element as HTMLElement).offsetHeight -
    (element.firstElementChild as HTMLElement).offsetHeight);
  await expect(track.locator('[data-laptop-screen="1"]')).toBeAttached();
  const sequence = track.evaluate((element) => new Promise<string[]>((resolve) => {
    const visited: string[] = [];
    const observer = new MutationObserver(() => {
      const step = element.querySelector('[data-laptop-screen]')?.getAttribute('data-laptop-screen');
      if (step && step !== visited.at(-1)) visited.push(step);
    });
    observer.observe(element, { subtree: true, attributes: true, attributeFilter: ['data-laptop-screen'], childList: true });
    setTimeout(() => { observer.disconnect(); resolve(visited); }, 1600);
  }));
  await page.mouse.move(20, 300);
  await page.mouse.wheel(0, Math.round(range * 0.71));
  const visited = await sequence;
  expect(visited.slice(0, 3)).toEqual(['2', '3', '4']);
  await page.mouse.wheel(0, Math.round(range * 2));
  await expect.poll(() => track.evaluate((element) => element.getBoundingClientRect().bottom < innerHeight)).toBe(true);
});
