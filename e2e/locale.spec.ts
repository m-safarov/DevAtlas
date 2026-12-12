import { expect, test } from '@playwright/test';
import { DEFAULT_LOCALE } from '../src/lib/locale';

const expected = [
  {country:'RU',lang:'ru',heading:'От нового интереса',policy:'Конфиденциальность'},
  {country:'US',lang:'en',heading:'Turn your curiosity',policy:'Privacy'},
  {country:'TJ',lang:'tg',heading:'Аз шавқи нав',policy:'Махфият'},
] as const;

for (const item of expected) {
  test(`a first-time visitor from ${item.country} sees ${item.lang} on public pages and inside settings`, async ({page}) => {
    await page.setExtraHTTPHeaders({'x-vercel-ip-country':item.country});
    await page.goto('/');
    await expect(page.locator('html')).toHaveAttribute('lang',item.lang);
    await expect(page.getByRole('heading', {name:new RegExp(item.heading)})).toBeVisible();
    await expect(page.locator('footer').getByRole('link',{name:item.policy})).toHaveAttribute('href','/privacy');

    await page.goto('/settings');
    await expect(page.locator('.language-link')).toHaveText(item.lang.toUpperCase());
    await expect(page.locator('select').first()).toHaveValue(item.lang);
    await expect(page.locator('select').nth(1)).toHaveValue(item.lang);
    await page.reload();
    await expect(page.locator('select').first()).toHaveValue(item.lang);
  });
}

test('settings and the header offer exactly English, Russian and Tajik',async({page})=>{
  await page.goto('/settings');
  await expect(page.locator('select').first().locator('option')).toHaveText(['English','Русский','Тоҷикӣ']);
  await page.locator('.language-link').click();
  await expect(page.locator('#language-menu-options').getByRole('menuitemradio')).toHaveText([
    'English EN','Русский RU','Тоҷикӣ TG',
  ]);
});

test('Cloudflare visitor country wins over Vercel proxy IP country',async({page})=>{
  await page.setExtraHTTPHeaders({'x-vercel-ip-country':'US','cf-ipcountry':'TJ'});
  await page.goto('/');
  await expect(page.locator('html')).toHaveAttribute('lang','tg');
  await expect(page.getByRole('heading',{name:/Аз шавқи нав/})).toBeVisible();
});

test('manual preference survives refresh, navigation and country changes',async({page})=>{
  await page.setExtraHTTPHeaders({'x-vercel-ip-country':'US'});
  await page.goto('/settings');
  await expect(page.locator('select').first()).toHaveValue('en');
  await page.locator('select').first().selectOption('tg');
  await expect(page.locator('html')).toHaveAttribute('lang','tg');
  await expect(page.locator('select').first()).toHaveValue('tg');
  await page.reload();
  await expect(page.locator('select').first()).toHaveValue('tg');
  await page.setExtraHTTPHeaders({'x-vercel-ip-country':'RU'});
  await page.goto('/');
  await expect(page.locator('html')).toHaveAttribute('lang','tg');
  await expect(page.getByRole('heading',{name:/Аз шавқи нав/})).toBeVisible();
});

test('existing stored account/browser language wins over first-visit geolocation',async({page})=>{
  await page.addInitScript(()=>{
    localStorage.setItem('react-mentor-learning-v2',JSON.stringify({
      version:2, state:{language:'en',contentLanguage:'en',preferenceClock:{language:42},selectedCourse:'react',courseChosen:true},
    }));
  });
  await page.setExtraHTTPHeaders({'x-vercel-ip-country':'RU'});
  await page.goto('/settings');
  await expect(page.locator('select').first()).toHaveValue('en');
  await expect(page.locator('.language-link')).toHaveText('EN');
});

for (const removed of ['uk','ja','ko','es']) {
  test(`a saved ${removed} language moves to English and keeps lesson progress`,async({page})=>{
    const errors:string[]=[];
    page.on('pageerror',error=>errors.push(error.message));
    await page.addInitScript(old=>{
      Object.defineProperty(navigator,'languages',{value:['es-MX','en-US']});
      const key='react-mentor-learning-v2';
      if (!localStorage.getItem(key)) localStorage.setItem(key,JSON.stringify({
        version:2, state:{language:old,contentLanguage:'tg',preferenceClock:{language:42},
          selectedCourse:'html',courseChosen:true,courses:{html:{confirmedDays:['1']}}},
      }));
    },removed);
    await page.context().addCookies([{name:'react-mentor-locale',value:removed,url:'http://127.0.0.1:3100'}]);
    await page.setExtraHTTPHeaders({'x-vercel-ip-country':'DE','accept-language':'de-DE,de;q=0.9'});
    await page.goto('/settings');
    await expect(page.locator('html')).toHaveAttribute('lang','en');
    await expect(page.locator('select').first()).toHaveValue('en');
    await expect(page.locator('select').nth(1)).toHaveValue('tg');
    await expect(page.locator('.language-link')).toHaveText('EN');
    await expect.poll(() => page.evaluate(() =>
      JSON.parse(localStorage.getItem('react-mentor-learning-v2')!).state,
    )).toMatchObject({language:'en',selectedCourse:'html',courses:{html:{confirmedDays:['1']}}});
    expect(errors).toEqual([]);
  });
}

test('an old Spanish cookie falls back to a supported browser language on the server',async({request})=>{
  const response=await request.get('/',{headers:{
    'x-vercel-ip-country':'ES',
    'accept-language':'es-ES,es;q=0.9,ru;q=0.8',
    cookie:'react-mentor-locale=es',
  }});
  expect(response.ok()).toBe(true);
  expect(await response.text()).toContain('<html lang="ru"');
  expect(response.headers()['set-cookie']).toContain('react-mentor-locale=ru');
});

test('a link changes the page language without replacing a migrated cookie', async ({ request }) => {
  const response = await request.get('/courses?lang=tg', {
    headers: { 'accept-language': 'es,ru;q=0.8', cookie: 'react-mentor-locale=es' },
  });
  expect(response.ok()).toBe(true);
  expect(await response.text()).toContain('<html lang="tg"');
  expect(response.headers()['set-cookie']).toContain('react-mentor-locale=ru');
});

test('unknown-country initial HTTP requests honor Accept-Language and English fallback',async({request})=>{
  // Use explicit request headers; device profiles can override Accept-Language
  // on browser navigation. This checks the actual Next.js server response.
  const supported=await request.get('/',{headers:{
    'x-vercel-ip-country':'DE',
    'accept-language':'de-DE,de;q=0.9,es-ES;q=0.7,tg;q=0.6',
  }});
  expect(supported.ok()).toBe(true);
  expect(await supported.text()).toContain('<html lang="tg"');

  const english=await request.get('/',{headers:{
    'x-vercel-ip-country':'MX',
    'accept-language':'es-MX,es;q=0.9',
  }});
  expect(english.ok()).toBe(true);
  expect(await english.text()).toContain('<html lang="en"');
});

test('legacy links use a permanent language redirect without losing the path or query', async ({ request }) => {
  for (const [from, path, accept] of [
    ['/es', '/', 'es-ES, ru-RU;q=0.8, en;q=0.6'],
    ['/es/courses', '/courses', 'tg-TJ, en;q=0.6'],
    ['/es/courses/react', '/courses/react', 'de, es, ru;q=0'],
    ['/es/privacy', '/privacy', 'en;q=0.2, ru;q=0.9'],
    ['/localized/es', '/', 'fr'],
    ['/localized/courses/es', '/courses', 'tg'],
    ['/', '/', 'en-US'],
    ['/courses', '/courses', 'de, ru'],
    ['/settings', '/settings', 'ru'],
    ['/courses/html/home', '/courses/html/home', 'tg'],
  ]) {
    const response = await request.get(from + '?ref=archive&lang=es-MX&tag=1&tag=2', {
      maxRedirects: 0,
      headers: { 'accept-language': accept, 'x-vercel-ip-country': 'US', cookie: 'react-mentor-locale=tg' },
    });
    expect(response.status(), from).toBe(308);
    const target = new URL(response.headers().location, response.url());
    expect(target.origin).toBe(new URL(response.url()).origin);
    expect(target.pathname).toBe(path);
    expect(target.searchParams.getAll('lang')).toEqual([DEFAULT_LOCALE]);
    expect(target.searchParams.get('ref')).toBe('archive');
    expect(target.searchParams.getAll('tag')).toEqual(['1', '2']);
    expect(response.headers()['set-cookie']).toBeUndefined();
    expect(response.headers()['cache-control']).toContain('no-store');
  }
});

test('the default language reaches legacy pages without affecting explicit links or admin checks', async ({ request }) => {
  const response = await request.get('/es/privacy', {
    headers: { 'accept-language': 'tg', 'x-vercel-ip-country': 'RU' },
  });
  expect(response.ok()).toBe(true);
  expect(await response.text()).toContain('<html lang="en"');
  const explicit = await request.get('/privacy?lang=tg');
  expect(await explicit.text()).toContain('<html lang="tg"');
  expect((await request.get('/es/admin')).status()).toBe(404);
  const admin = await request.get('/admin?lang=es', { maxRedirects: 0 });
  expect(admin.status()).toBe(404);
  expect(admin.headers().location).toBeUndefined();
  const ambiguous = await request.get('/privacy?lang=es&lang=ru', { maxRedirects: 0 });
  expect(ambiguous.status()).toBe(200);
});
