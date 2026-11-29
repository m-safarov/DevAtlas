import { expect, test } from '@playwright/test';
test.beforeEach(async ({page})=>{
  await page.addInitScript(()=>{if (!localStorage.getItem('react-mentor-learning-v2')) localStorage.setItem('react-mentor-learning-v2',JSON.stringify({version:2,state:{selectedCourse:'react',courseChosen:true}}));});
});

test('settings controls fit small phones in every interface language', async ({page}) => {
  await page.goto('/settings');
  const interfaceLanguage=page.locator('.settings-panel select').first();
  for (const [locale,title] of [['ru','Настройки'],['en','Settings'],['tg','Танзимот']] as const) {
    await interfaceLanguage.selectOption(locale);
    await expect(page.getByRole('heading',{name:title,exact:true})).toBeVisible();
    await expect(page.locator('html')).toHaveAttribute('lang',locale);
    for (const width of [320,360,375,430]) {
      await page.setViewportSize({width,height:740});
      await expect.poll(()=>page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
      for (const control of await page.locator('.setting-row select, .setting-row button').all()) {
        await expect(control).toBeVisible();
        const box=(await control.boundingBox())!;
        expect(box.x).toBeGreaterThanOrEqual(0);
        expect(box.x+box.width).toBeLessThanOrEqual(width);
      }
    }
  }
});

test('phone header controls never overlap and the menu scrolls, traps focus and closes', async ({ page }, info) => {
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto('/home');
  await expect(page.getByRole('heading', { name: 'Время разобраться в React.' })).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
  for (const width of [320,360,375,390,430]) {
    await page.setViewportSize({ width, height: 740 });
    await expect(page.locator('.header-settings')).toBeHidden();
    const boxes = await Promise.all([
      page.getByRole('button', { name: 'Открыть меню' }), page.locator('.brand'),
      // AI Tutor is no longer in the header: it is a round button at the bottom.
      page.locator('.language-link'), page.locator('.header-profile'),
    ].map(locator => locator.boundingBox()));
    for (let index=0;index<boxes.length;index++) {
      const box=boxes[index]!;expect(box).toBeTruthy();expect(box.x).toBeGreaterThanOrEqual(0);expect(box.x+box.width).toBeLessThanOrEqual(width);
      if (index) expect(boxes[index-1]!.x+boxes[index-1]!.width).toBeLessThanOrEqual(box.x);
    }
  }
  await page.setViewportSize({width:360,height:568});
  await expect(page.locator('.dashboard-heading p')).not.toContainText('Мансур');
  await page.screenshot({path: info.outputPath('phone-home.png')});
  const menu=page.getByRole('button',{name:'Открыть меню'});
  await menu.click();
  const drawer=page.getByRole('dialog',{name:'Навигация по курсу'});
  await expect(drawer).toBeVisible();
  await expect.poll(async()=>Math.round((await drawer.boundingBox())!.x)).toBe(0);
  await expect(drawer.getByRole('button',{name:'Закрыть меню'})).toBeFocused();
  expect(await page.evaluate(()=>document.body.style.overflow)).toBe('hidden');
  await drawer.locator('.profile-row').scrollIntoViewIfNeeded();
  const profile=await drawer.locator('.profile-row').boundingBox();expect(profile!.y+profile!.height).toBeLessThanOrEqual(568);
  await drawer.locator('.profile-row').focus();await page.keyboard.press('Tab');
  await expect(drawer.getByRole('button',{name:'Закрыть меню'})).toBeFocused();
  await page.screenshot({path: info.outputPath('phone-menu.png'),animations:'disabled'});
  await page.keyboard.press('Escape');await expect(drawer).toBeHidden();await expect(menu).toBeFocused();
  expect(await page.evaluate(()=>document.body.style.overflow)).toBe('');
  await menu.click();await page.locator('.sidebar-overlay').click({position:{x:350,y:100}});await expect(menu).toHaveAttribute('aria-expanded','false');
  await menu.click();await page.getByRole('dialog').getByRole('link',{name:'Ответы и интервью',exact:true}).click();
  await expect(page).toHaveURL(/\/answers(\?month=1&day=1)?$/);await expect(page.getByRole('heading',{name:/^Ответы и интервью/})).toBeVisible();
  await expect(page.locator('.sidebar')).toHaveAttribute('inert','');
  expect(errors).toEqual([]);
});

test('unconfigured registration explains the blocker and offers usable guest access on small phones', async ({ page }, info) => {
  const authRequests: string[]=[];
  page.on('request',request=>{if(/\/auth\/v1\//.test(request.url()))authRequests.push(request.url());});
  for (const width of [320,360,375,430]) {
    await page.setViewportSize({width,height:740});await page.goto('/login');
    await expect(page.getByRole('status')).toContainText('Вход и регистрация пока не подключены');
    await expect(page.getByRole('button',{name:'Продолжить с Google',exact:true})).toBeDisabled();
    await expect(page.getByLabel('Электронная почта',{exact:true})).toBeDisabled();
    await expect(page.getByRole('button',{name:'Продолжить как гость',exact:true})).toBeInViewport();
    // Google, GitHub and Facebook: every provider label must stay inside its button.
    const providers=page.locator('.google-button');expect(await providers.count()).toBe(3);
    for(let index=0;index<3;index++){
      const button=providers.nth(index);
      const box=await button.boundingBox();const label=await button.locator(':scope > span:last-child').boundingBox();
      expect(label!.x+label!.width).toBeLessThanOrEqual(box!.x+box!.width);
    }
    expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  }
  await page.getByRole('button',{name:'Создать аккаунт',exact:true}).click();
  await expect(page.getByLabel('Ваше имя',{exact:true})).toBeDisabled();
  await page.screenshot({path: info.outputPath('phone-registration.png'),fullPage:true});
  await page.getByRole('button',{name:'Продолжить как гость',exact:true}).click();
  await expect(page).toHaveURL('/home');await expect(page.getByRole('heading',{name:'Время разобраться в React.'})).toBeVisible();
  expect(authRequests).toEqual([]);
});
