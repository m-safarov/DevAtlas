import {chromium,expect,test,type BrowserContext,type Page} from '@playwright/test';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {existsSync} from 'node:fs';
import { createServer } from 'node:http';

const ids={a:'11111111-1111-4111-8111-111111111111',b:'22222222-2222-4222-8222-222222222222'};
const errors=new WeakMap<Page,string[]>();
test.beforeEach(async ({page})=>{const messages:string[]=[];errors.set(page,messages);page.on('console',m=>{if (m.type()==='error') messages.push(m.text());});page.on('pageerror',e=>{throw e;});});
test.afterEach(async ({page},info)=>{
  const unexpected=(errors.get(page)||[]).filter(message=>{
    if (info.title.includes('temporary email quota') && /status of 429/.test(message)) return false;
    if (info.title.includes('profile load and save failures') && /status of (403|422)/.test(message)) return false;
    return true;
  });
  expect(unexpected).toEqual([]);
  await expect(page.locator('nextjs-portal').getByText(/Runtime Error|Build Error/)).toHaveCount(0);
});

interface MockServerState {
  profiles:Map<string,{display_name:string;avatar_path:string|null}>;
  progress:Map<string,{data:Record<string,unknown>;revision:number}>;
  factors:Map<string,{id:string;friendly_name:string;factor_type:string;status:string}[]>;
}
async function mockBackend(page:Page,signupFailure=false,previous?:MockServerState,owner=false) {
  const profiles=previous?.profiles || new Map<string,{display_name:string;avatar_path:string|null}>();
  const progress=previous?.progress || new Map<string,{data:Record<string,unknown>;revision:number}>();
  const factors=previous?.factors || new Map<string,{id:string;friendly_name:string;factor_type:string;status:string}[]>();
  const profileFailures = { load: 0, save: 0 };
  const avatarPng = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jD1sAAAAASUVORK5CYII=', 'base64');
  const tokenGrants:string[]=[];
  const uploads:string[]=[];const signups:{email:string;data:{full_name:string};redirect:string|null}[]=[];let oauth='';
  const user=(id:string)=>({id,aud:'authenticated',role:'authenticated',email:id===ids.a ? 'a@example.com':'b@example.com',created_at:new Date().toISOString(),email_confirmed_at:'2026-01-01T00:00:00Z',app_metadata:{provider:'email',providers:['email'],app_owner:owner && id===ids.a},user_metadata:{},factors:factors.get(id) || []});
  const token=(id:string,aal='aal1')=>[Buffer.from(JSON.stringify({alg:'HS256',typ:'JWT'})).toString('base64url'),Buffer.from(JSON.stringify({sub:id,exp:Math.floor(Date.now()/1000)+3600,aal,amr:[]})).toString('base64url'),'test-signature'].join('.');
  const session=(id:string,aal='aal1')=>({access_token:token(id,aal),refresh_token:'test-refresh:'+id+':'+aal,token_type:'bearer',expires_in:3600,user:user(id)});
  // These account settings use server routes, so the browser-only Auth
  // fixture supplies their isolated defaults as well.
  await page.route('**/api/community/profile', (route) => route.fulfill({
    json: { settings: { bio: '', show_bio: false, show_avatar: false, birth_date: null } },
  }));
  await page.route('**/api/integrations/telegram/link', (route) => route.fulfill({
    json: { state: 'disconnected' },
  }));
  await page.route('**/api/billing/status', (route) => {
    const token = route.request().headers().authorization?.split('.')[1];
    const userId = token ? JSON.parse(Buffer.from(token, 'base64url').toString()).sub : undefined;
    const isOwner = owner && userId === ids.a;
    return route.fulfill({ json: {
      userId, signedIn: Boolean(userId), isOwner, isPrivileged: isOwner, configured: false, membership: null,
    } });
  });
  // No live realtime service in these fixtures. The database poll remains active.
  await page.routeWebSocket('ws://127.0.0.1:3104/realtime/**', () => {});
  await page.route('http://127.0.0.1:3104/**',async route=>{
    const req=route.request(),url=new URL(req.url());const method=req.method();
    const bearer=req.headers().authorization?.split(' ')[1];
    let id='';try {id=JSON.parse(Buffer.from(bearer!.split('.')[1],'base64url').toString()).sub;} catch {}
    const json=(data:unknown)=>route.fulfill({json:data});
    if (url.pathname==='/auth/v1/authorize') {oauth=url.toString();return route.fulfill({contentType:'text/html',body:'<title>Mock Google redirect</title>Mock OAuth destination'});}
    if (url.pathname==='/auth/v1/signup') {
      const body=req.postDataJSON();signups.push({email:body.email,data:body.data,redirect:url.searchParams.get('redirect_to')});
      if (signupFailure) return route.fulfill({status:429,headers:{'x-supabase-api-version':'2024-01-01','access-control-expose-headers':'X-Supabase-Api-Version'},json:{code:'over_email_send_rate_limit',msg:'Email rate limit exceeded'}});
      return json({...user(ids.a),email:body.email,user_metadata:body.data});
    }
    if (url.pathname==='/auth/v1/token') {
      const body=req.postDataJSON(),grant=url.searchParams.get('grant_type') || '';tokenGrants.push(grant);
      if (grant==='refresh_token') {const [,account,aal]=body.refresh_token.split(':');expect([ids.a,ids.b]).toContain(account);return json(session(account,aal));}
      const account = body.email==='b@example.com' ? ids.b:ids.a;
      return json(session(account, owner && account === ids.a ? 'aal2' : 'aal1'));
    }
    if (url.pathname==='/auth/v1/user') return json(user(id));
    if (url.pathname==='/auth/v1/logout') return json({});
    if (url.pathname==='/auth/v1/factors' && method==='POST') {
      factors.set(id,[{id:'factor-1',friendly_name:'ReactMentor',factor_type:'totp',status:'unverified'}]);
      return json({id:'factor-1',type:'totp',totp:{qr_code:'<svg xmlns="http://www.w3.org/2000/svg" width="192" height="192"><rect width="192" height="192" fill="white"/><text x="5" y="80">MOCK QR</text></svg>',secret:'TEST-ONLY-SECRET',uri:'otpauth://totp/Test?secret=TEST'}});
    }
    if (/\/factors\/[^/]+\/challenge$/.test(url.pathname)) return json({id:'challenge-1',expires_at:Math.floor(Date.now()/1000)+300});
    if (/\/factors\/[^/]+\/verify$/.test(url.pathname)) {factors.set(id,[{id:'factor-1',friendly_name:'ReactMentor',factor_type:'totp',status:'verified'}]);return json(session(id,'aal2'));}
    if (/\/factors\/[^/]+$/.test(url.pathname) && method==='DELETE') {factors.set(id,[]);return json({});}
    if (url.pathname==='/rest/v1/react_mentor_profiles') {
      const operation = method === 'GET' ? 'load' : 'save';
      if (profileFailures[operation] > 0) {
        profileFailures[operation]--;
        // PostgREST automatically retries 503 for reads before returning a result.
        return route.fulfill({status:operation === 'load' ? 403 : 422,json:{message:'Mock profile service rejected the operation'}});
      }
      if (method==='GET') {
        expect(url.searchParams.get('user_id')).toBe('eq.'+id);
        return json(profiles.get(id) || null);
      }
      const body=req.postDataJSON();expect(body.user_id).toBe(id);profiles.set(id,body);return json(null);
    }
    if (url.pathname==='/rest/v1/react_mentor_progress') return json(progress.get(id) || null);
    if (url.pathname==='/rest/v1/rpc/react_mentor_save_progress') {
      const body=req.postDataJSON(),current=progress.get(id);expect(body.expected_revision).toBe(current?.revision || 0);
      const saved={data:body.progress_data,revision:(current?.revision || 0)+1};progress.set(id,saved);return json([saved]);
    }
    // Admin messages: this account has none; the toaster polls and marks nothing.
    if (['/rest/v1/react_mentor_notifications', '/rest/v1/react_mentor_plan_events'].includes(url.pathname) && method==='GET') {
      expect(url.searchParams.get('user_id')).toBe('eq.' + id);
      return json([]);
    }
    if (url.pathname==='/rest/v1/rpc/react_mentor_mark_notification_read') return json(null);
    if (url.pathname.startsWith('/storage/v1/object/sign/')) {
      if (method==='GET') return route.fulfill({contentType:'image/png',body:avatarPng});
      return json({signedURL:'/object/sign/react-mentor-avatars/'+id+'/photo.webp?token=public-test'});
    }
    if (url.pathname.startsWith('/storage/v1/object/') && method==='POST') {expect(url.pathname).toContain(id);uploads.push(url.pathname);return json({Key:url.pathname});}
    throw new Error('Unexpected backend request: '+method+' '+url.pathname);
  });
  return {profiles,progress,factors,uploads,signups,tokenGrants,profileFailures,oauth:()=>oauth,user};
}
async function login(page:Page,email='a@example.com') {
  await page.getByLabel('Электронная почта',{exact:true}).fill(email);await page.getByLabel('Пароль',{exact:true}).fill('test-password-123');await page.getByRole('button',{name:'Войти с email',exact:true}).click();
}
// Sign out lives in the profile menu of the header.
async function signOut(page:Page) {
  await page.getByRole('button',{name:'Личный профиль'}).click();await page.getByRole('menuitem',{name:'Выйти из аккаунта',exact:true}).click();
}
async function firstName(page:Page,name:string) {
  const entry = new URL(page.url()).pathname;
  await expect(page.getByRole('heading',{name:'Как вас называть?'})).toBeVisible();await page.getByLabel('Ваше имя',{exact:true}).fill(name);await page.getByRole('button',{name:'Начать обучение',exact:true}).click();await expect(page.locator('.header-tools .avatar')).toHaveAttribute('aria-label',name);
  if (entry === '/home' || entry === '/settings') {
    await expect(page).toHaveURL('/home');
    await expect(page.getByRole('heading',{name:'Все курсы',exact:true})).toBeVisible();
  }
  await page.goto('/courses/category/programming');await page.getByRole('button',{name:'Выбрать React',exact:true}).click();
}

async function withOwnerConsole(page: Page, check: () => Promise<void>) {
  const backend = await mockBackend(page, false, undefined, true);
  backend.profiles.set(ids.a, { display_name: 'Профиль владельца', avatar_path: null });
  // The real Next page-session route and the server layout both verify the owner via Auth.
  const auth = createServer((request, response) => {
    if (request.url !== '/auth/v1/user' || !request.headers.authorization?.endsWith('.test-signature')) {
      response.writeHead(401).end();
      return;
    }
    const payload = request.headers.authorization.split('.')[1];
    const { sub } = JSON.parse(Buffer.from(payload, 'base64url').toString());
    response.writeHead(200, { 'Content-Type': 'application/json' }).end(JSON.stringify(backend.user(sub)));
  });
  await new Promise<void>((resolve, reject) => {
    auth.once('error', reject);
    auth.listen(3104, '127.0.0.1', resolve);
  });
  try {
    await page.route('**/api/admin/users?*', (route) => route.fulfill({ json: {
      viewer: { id: ids.a, isOwner: true }, users: [], total: 0, page: 1, perPage: 20,
    } }));
    await page.goto('/home');
    await login(page);
    await expect(page.locator('.header-tools .avatar')).toHaveAttribute('aria-label', 'Профиль владельца');
    await page.goto('/settings');
    const [sessionResponse, overviewResponse] = await Promise.all([
      page.waitForResponse((response) => response.url().endsWith('/api/admin/page-session') && response.request().method() === 'POST'),
      page.waitForResponse((response) => {
        const url = new URL(response.url());
        return url.pathname === '/api/admin/users' && url.searchParams.get('filter') !== 'admins';
      }),
      page.waitForURL('/admin', { waitUntil: 'commit' }),
      page.getByRole('button', { name: 'Открыть админ-панель' }).click(),
    ]);
    expect(sessionResponse.status()).toBe(204);
    expect(overviewResponse.status()).toBe(200);
    await expect(page).toHaveURL('/admin');
    await expect(page.getByText('Start (бе подписка)')).toBeVisible();
    await check();
  } finally {
    auth.closeAllConnections();
    await new Promise<void>((resolve) => auth.close(() => resolve()));
  }
}

async function openConsoleSection(page: Page, path: string) {
  const mobile = page.getByRole('combobox', { name: 'DevAtlas Admin' });
  if (await mobile.isVisible()) await mobile.selectOption(path);
  else await page.locator(`nav a[href="${path}"]`).click();
}

test('owner without the admin flag opens the protected console and previews a course', async ({ page }, info) => {
  await withOwnerConsole(page, async () => {
    await page.route('**/api/admin/content/html*', (route) => {
      const req = route.request();
      if (req.method() === 'POST') {
        const body = req.postDataJSON();
        expect(body.action).toBe('preview');
        expect(body.record).toBe('course');
        return route.fulfill({ json: { fields: body.fields } });
      }
      return route.fulfill({ json: {
        records: [{ id: 'course', title: 'HTML' }], id: 'course', title: 'HTML', canEdit: true,
        fields: { 'title.ru': 'HTML' }, base: 'fixture', expected: 0, history: [], overrides: {},
      } });
    });
    await openConsoleSection(page, '/admin/courses');
    await page.locator('a[href="/admin/courses/html"]').click();
    const title = page.getByRole('textbox', { name: 'Унвон · RU' });
    await expect(title).toHaveValue('HTML');
    await title.fill('Основы HTML');
    await page.getByRole('button', { name: 'Пешнамоиш' }).click();
    await expect(page.getByRole('article', { name: 'Пешнамоиш' })).toContainText('Основы HTML');
    await expect(page.getByRole('button', { name: 'Нашр кардан' })).toBeEnabled();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await page.screenshot({ path: info.outputPath('owner-preview.png'), fullPage: true });
  });
});

test('owner opens a learner from the directory and grants Ultra once on the detail page', async ({ page }) => {
  await withOwnerConsole(page, async () => {
    const learner = {
      id: ids.b, email: 'b@example.com', providers: ['email'], createdAt: '2026-01-01T00:00:00Z',
      isAdmin: false, isOwner: false, membership: null, grant: null, paid: null,
    };
    const viewer = { id: ids.a, isOwner: true };
    const grant = {
      tier: 'expert', active: true, source: 'admin', daysLeft: 14,
      expiresAt: '2099-01-01T00:00:00Z', revision: '33333333-3333-4333-8333-333333333333',
    };
    let grants = 0;
    const current = () => grants ? { ...learner, membership: grant, grant } : learner;
    await page.route('**/api/admin/users?*', (route) => {
      const users = route.request().url().includes('filter=admins') ? [] : [current()];
      return route.fulfill({ json: { viewer, users, page: 1, total: users.length, perPage: 20 } });
    });
    await page.route('**/api/admin/audit?*', (route) => route.fulfill({ json: { entries: [] } }));
    await page.route('**/api/admin/users/' + ids.b, (route) => route.fulfill({ json: { viewer, user: current() } }));
    await page.route('**/api/admin/memberships', (route) => {
      const request = route.request();
      expect(request.headers()['idempotency-key']).toMatch(/^[0-9a-f-]{36}$/);
      expect(request.postDataJSON()).toEqual({
        action: 'grant', tier: 'expert', days: 14, userId: ids.b, expectedRevision: null,
      });
      grants++;
      return route.fulfill({ json: { user: current() } });
    });
    await openConsoleSection(page, '/admin/users');
    await page.getByRole('button', { name: learner.email }).click();
    await page.getByRole('link', { name: 'Кушодани саҳифаи корбар' }).click();
    await expect(page).toHaveURL('/admin/users/' + ids.b);
    await expect(page.getByRole('heading', { name: learner.email })).toBeVisible();
    await page.getByRole('button', { name: 'Амалҳо', exact: true }).click();
    await page.getByRole('menuitem', { name: 'Додани подписка…' }).click();
    await page.getByLabel('Тариф', { exact: true }).selectOption('expert');
    await page.getByLabel('Шумораи рӯз').fill('14');
    await page.getByRole('button', { name: 'Додан', exact: true }).click();
    await expect(page.locator('dl dd').first()).toHaveText('Ultra');
    await expect(page.locator('dl dd').nth(1)).toHaveText('—');
    await expect(page.locator('dl dd').last()).toContainText('Ultra');
    expect(grants).toBe(1);
  });
});

test('an Ultra notification opens voice only for the recipient and leaves the microphone off', async ({ page }) => {
  const backend = await mockBackend(page);
  backend.profiles.set(ids.a, { display_name: 'Получатель', avatar_path: null });
  backend.profiles.set(ids.b, { display_name: 'Второй профиль', avatar_path: null });
  await page.addInitScript(() => {
    Object.defineProperty(window, 'SpeechRecognition', { value: class {
      start() { throw new Error('Recording must require a separate click'); }
    } });
  });
  const grant = {
    id: '33333333-3333-4333-8333-333333333333', user_id: ids.a, old_tier: 'starter', new_tier: 'expert',
    action: 'grant', seen_at: null as string | null,
  };
  let claims = 0;
  await page.route('**/api/billing/status', (route) => {
    const token = route.request().headers().authorization?.split('.')[1];
    const userId = token ? JSON.parse(Buffer.from(token, 'base64url').toString()).sub : undefined;
    return route.fulfill({ json: {
      signedIn: Boolean(userId), configured: false, userId,
      membership: userId === ids.a ? { tier: 'expert', active: true, source: 'admin', expiresAt: '2099-01-01T00:00:00Z' } : null,
    } });
  });
  await page.route('**/rest/v1/react_mentor_plan_events?*', (route) => {
    const filter = new URL(route.request().url()).searchParams.get('user_id');
    return route.fulfill({ json: filter === 'eq.' + ids.a ? [grant] : [] });
  });
  await page.route('**/rest/v1/rpc/devatlas_claim_plan_event', (route) => {
    expect(route.request().postDataJSON()).toEqual({ p_id: grant.id });
    grant.seen_at = new Date().toISOString();
    return route.fulfill({ json: ++claims === 1 });
  });
  await page.goto('/home');
  await login(page);
  const open = page.getByRole('button', { name: 'Открыть голосового помощника' });
  await expect(open).toBeVisible();
  await expect(page.locator('.voice-dock')).toHaveCount(0);
  await open.click();
  await expect(page.getByRole('button', { name: 'Говорить', exact: true })).toHaveAttribute('aria-pressed', 'false');
  await page.locator('.voice-dock').getByRole('button', { name: 'Закрыть', exact: true }).click();
  await signOut(page);
  await login(page, 'b@example.com');
  await expect(page.locator('.header-tools .avatar')).toHaveAttribute('aria-label', 'Второй профиль');
  await expect(open).toHaveCount(0);
  await expect(page.locator('.voice-dock')).toHaveCount(0);
  await expect(page.locator('.header-tools').getByText('Ultra', { exact: true })).toHaveCount(0);
  expect(claims).toBe(1);
});

test('Google sign-in is offered first and starts a PKCE OAuth redirect (mock backend)',async ({page},info)=>{
  const backend=await mockBackend(page);await page.goto('/home');await expect(page.getByRole('button',{name:/Продолжить с Google/})).toBeVisible();
  await page.screenshot({path: info.outputPath('login.png')});
  await page.getByRole('button',{name:/Продолжить с Google/}).click();await expect.poll(()=>backend.oauth()).toContain('provider=google');
  const destination=new URL(backend.oauth());expect(destination.searchParams.get('redirect_to')).toBe('http://127.0.0.1:3101/auth/callback');expect(destination.searchParams.get('code_challenge')).toBeTruthy();
});

test('email signup sends the name and callback, then asks for email confirmation (mock backend)',async ({page})=>{
  const backend=await mockBackend(page);await page.goto('/login');
  await page.getByRole('button',{name:'Создать аккаунт',exact:true}).click();
  await page.getByLabel('Ваше имя',{exact:true}).fill('Учебный профиль B');
  await page.getByLabel('Электронная почта',{exact:true}).fill('new@example.com');
  await page.getByLabel('Пароль',{exact:true}).fill('test-password-123');
  await page.locator('.account-form').getByRole('button',{name:'Создать аккаунт',exact:true}).click();
  await expect(page.getByRole('status')).toContainText('Проверьте email и подтвердите адрес');
  expect(backend.signups).toEqual([{email:'new@example.com',data:{full_name:'Учебный профиль B'},redirect:'http://127.0.0.1:3101/auth/callback'}]);
});

test('signup explains a temporary email quota and allows retry (mock backend)',async ({page})=>{
  // Chromium also logs the expected HTTP 429; the UI must explain that failure.
  await mockBackend(page,true);await page.goto('/login');
  await page.getByRole('button',{name:'Создать аккаунт',exact:true}).click();
  await page.getByLabel('Ваше имя',{exact:true}).fill('Учебный профиль B');
  await page.getByLabel('Электронная почта',{exact:true}).fill('new@example.com');
  await page.getByLabel('Пароль',{exact:true}).fill('test-password-123');
  await page.locator('.account-form').getByRole('button',{name:'Создать аккаунт',exact:true}).click();
  await expect(page.locator('.auth-card').getByRole('alert')).toContainText('Лимит отправки писем');
  await expect(page.locator('.account-form').getByRole('button',{name:'Создать аккаунт',exact:true})).toBeEnabled();
});

test('only a deliberate language choice reaches account sync from a localized link', async ({ page }) => {
  const backend = await mockBackend(page);
  const name = 'Профиль для проверки языка';
  backend.profiles.set(ids.a, { display_name: name, avatar_path: null });
  backend.progress.set(ids.a, {
    revision: 1,
    data: {
      language: 'ru', contentLanguage: 'en', dailyLimit: 5, studied: ['intro'],
      preferenceClock: { language: 42, contentLanguage: 43 },
    },
  });
  await page.goto('/home');
  await login(page);
  await expect(page.locator('.header-tools .avatar')).toHaveAttribute('aria-label', name);
  await page.goto('/settings?lang=tg');
  await expect(page.locator('.language-link')).toHaveText('TG');
  const choices = page.locator('.settings-panel select');
  await expect(choices.nth(0)).toHaveValue('ru');
  await expect(choices.nth(1)).toHaveValue('en');
  await choices.nth(2).selectOption('15');
  await expect.poll(() => backend.progress.get(ids.a)?.data).toMatchObject({
    language: 'ru', contentLanguage: 'en', dailyLimit: 15, studied: ['intro'],
    preferenceClock: { language: 42, contentLanguage: 43 },
  });
  await expect(page).toHaveURL('/settings?lang=tg');
  await choices.nth(0).selectOption('tg');
  await expect(page).toHaveURL('/settings');
  await expect.poll(() => backend.progress.get(ids.a)?.data).toMatchObject({
    language: 'tg', contentLanguage: 'en', dailyLimit: 15, studied: ['intro'],
  });
  await page.reload();
  await expect(choices.nth(0)).toHaveValue('tg');
});

test('first name, private notes and profile survive login, account switching and reload (mock backend)',async ({page})=>{
  // Long multi-page regression; CI runners exceed the 30s default test cap.
  test.setTimeout(90000);
  const backend=await mockBackend(page);
  const legacyNote={id:'note-a',title:'Личная заметка A',content:'Только аккаунт A'};
  await page.goto('/home');await login(page);await firstName(page,'Учебный профиль A');
  await page.goto('/home');await expect(page.locator('.dashboard-heading p')).toContainText('Учебный профиль A');
  await page.goto('/answers/deep-1');await page.getByRole('button',{name:'Прочитал и понял',exact:true}).first().click();
  await page.goto('/notes');await expect(page).toHaveURL('/progress');
  await page.goto('/settings');await page.getByRole('button',{name:'Синхронизировать',exact:true}).click();
  await expect.poll(()=>backend.progress.get(ids.a)?.data.studied).toEqual(['quiz-q001']);
  await signOut(page);await expect(page.getByRole('heading',{name:'Продолжите своё обучение'})).toBeVisible();
  const savedA=backend.progress.get(ids.a)!;
  backend.progress.set(ids.a,{data:{...savedA.data,notes:[legacyNote],noteClock:{'note-a':1}},revision:savedA.revision+1});
  await login(page,'b@example.com');
  // First profile is mandatory and must not reuse account A's name.
  await firstName(page,'Учебный профиль B');await page.goto('/home');await expect(page.locator('.dashboard-heading p')).toContainText('Учебный профиль B');await expect(page.locator('.dashboard-heading p')).not.toContainText('Учебный профиль A');
  await page.goto('/profile');
  await expect(page.getByRole('heading',{name:'Учебный профиль B',exact:true})).toBeVisible();
  await expect(page.getByText('Только аккаунт A',{exact:true})).toHaveCount(0);
  await page.goto('/answers/deep-1');await expect(page.getByRole('button',{name:'Прочитал и понял',exact:true}).first()).toBeEnabled();
  expect(await page.evaluate(id=>JSON.parse(localStorage.getItem('react-mentor-account-v1:'+id)!).state.notes,ids.b)).toEqual([]);
  await page.goto('/settings');await signOut(page);await login(page);
  await page.goto('/answers/deep-1');await expect(page.getByRole('button',{name:'Изучено',exact:true}).first()).toBeDisabled();
  await page.reload();await expect(page.getByRole('button',{name:'Изучено',exact:true}).first()).toBeDisabled();
  await expect.poll(()=>page.evaluate(id=>JSON.parse(localStorage.getItem('react-mentor-account-v1:'+id)!).state.notes,ids.a)).toEqual([legacyNote]);
  await page.goto('/profile');
  await expect(page.getByRole('heading',{name:'Учебный профиль A',exact:true})).toBeVisible();
  await expect(page.getByRole('heading',{name:'Текущий курс',exact:true})).toBeVisible();
  await expect(page.getByText(legacyNote.content,{exact:true})).toBeVisible();
  const keys=await page.evaluate(()=>Object.keys(localStorage).filter(k=>k.startsWith('react-mentor-account-v1:')));expect(keys).toContain('react-mentor-account-v1:'+ids.a);expect(keys).toContain('react-mentor-account-v1:'+ids.b);
});

test('profile load and save failures allow retry without losing the entered name (mock backend)', async ({page},info) => {
  test.setTimeout(90000);
  const backend = await mockBackend(page);
  backend.profiles.set(ids.a,{display_name:'Профиль для проверки',avatar_path:null});
  backend.profileFailures.load = 1;
  backend.profileFailures.save = 1;

  await page.goto('/profile');
  await login(page);
  await expect(page.locator('.account-screen').getByRole('alert')).toContainText('Не удалось загрузить профиль');
  await expect(page.getByRole('heading',{name:'Как вас называть?'})).toHaveCount(0);
  await page.getByRole('button',{name:'Повторить',exact:true}).click();
  await expect(page.getByRole('heading',{name:'Профиль для проверки',exact:true})).toBeVisible();
  await expect(page.getByText('a@example.com',{exact:true})).toBeVisible();

  const menu = page.getByRole('button',{name:'Личный профиль',exact:true});
  await menu.focus();
  await page.keyboard.press('Enter');
  const profileLink = page.getByRole('menuitem',{name:'Личный профиль',exact:true});
  await expect(profileLink).toBeFocused();
  await page.keyboard.press('ArrowDown');
  await expect(page.getByRole('menuitem',{name:'Настройки',exact:true})).toBeFocused();
  await page.keyboard.press('ArrowUp');
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL('/profile');
  await expect(profileLink).toBeHidden();

  const edit = page.getByRole('link',{name:'Редактировать',exact:true});
  await edit.press('Enter');
  await expect(page).toHaveURL('/profile/edit');
  await expect(page.getByRole('heading',{name:'Редактировать профиль',exact:true})).toBeVisible();
  const name = page.getByLabel('Ваше имя',{exact:true});
  await expect(name).toHaveValue('Профиль для проверки');
  await name.fill('Учебный профиль после правки');
  const save = page.getByRole('button',{name:'Сохранить имя',exact:true});
  await save.click();
  await expect(page.locator('main').getByRole('alert')).toContainText('Не удалось сохранить профиль');
  await expect(name).toHaveValue('Учебный профиль после правки');
  expect(backend.profiles.get(ids.a)?.display_name).toBe('Профиль для проверки');
  await save.click();
  await expect(page.getByText('Профиль сохранён.',{exact:true})).toBeVisible();
  const back = page.locator('main a.back-link[href="/profile"]:visible');
  await back.or(page.locator('header a.workspace-back[href="/profile"]:visible')).first().click();
  await expect(page.getByRole('heading',{name:'Учебный профиль после правки',exact:true})).toBeVisible();
  await page.reload();
  await expect(page.getByRole('heading',{name:'Учебный профиль после правки',exact:true})).toBeVisible();
  await page.screenshot({path:info.outputPath('profile.png')});
});

test('remembered login survives closing the browser, refreshes expired access and respects logout (mock backend)',async ({},info)=>{
  test.setTimeout(90000);
  const directory=await mkdtemp(join(tmpdir(),'react-mentor-remembered-login-'));
  let context:BrowserContext|undefined;const pageErrors:string[]=[];
  async function open(previous?:MockServerState){
    context=await chromium.launchPersistentContext(directory,{executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH || (existsSync('/usr/bin/chromium') ? '/usr/bin/chromium':undefined),baseURL:info.project.use.baseURL,viewport:info.project.use.viewport});
    const page=context.pages()[0];page.on('pageerror',error=>pageErrors.push(error.message));
    const backend=await mockBackend(page,false,previous);return {page,backend};
  }
  try {
    const first=await open();await first.page.goto('/home');await login(first.page,'b@example.com');await firstName(first.page,'Учебный профиль B');
    await first.page.evaluate(()=>{
      const key=Object.keys(localStorage).find(key=>key.endsWith('-auth-token'))!;
      const saved=JSON.parse(localStorage.getItem(key)!);saved.expires_at=Math.floor(Date.now()/1000)-60;
      const [header,payload,signature]=saved.access_token.split('.');
      const claims=JSON.parse(atob(payload.replace(/-/g,'+').replace(/_/g,'/')));claims.exp=saved.expires_at;
      saved.access_token=[header,btoa(JSON.stringify(claims)).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,''),signature].join('.');
      localStorage.setItem(key,JSON.stringify(saved));
    });
    await context!.close();context=undefined;
    const resumed=await open(first.backend);await resumed.page.goto('/login');
    await expect(resumed.page.locator('.header-tools .avatar')).toHaveAttribute('aria-label','Учебный профиль B');
    await expect(resumed.page).toHaveURL(/\/home$/);
    await expect(resumed.page.getByRole('heading',{name:'Как вас называть?'})).toHaveCount(0);
    expect(resumed.backend.tokenGrants).toEqual(['refresh_token']);expect(resumed.backend.oauth()).toBe('');
    expect(await resumed.page.evaluate(()=>{
      const key=Object.keys(localStorage).find(key=>key.endsWith('-auth-token'))!;
      return JSON.parse(localStorage.getItem(key)!).expires_at>Math.floor(Date.now()/1000);
    })).toBe(true);
    await resumed.page.goto('/settings');await signOut(resumed.page);
    await expect(resumed.page.getByRole('heading',{name:'Продолжите своё обучение'})).toBeVisible();
    await context!.close();context=undefined;
    const loggedOut=await open(first.backend);await loggedOut.page.goto('/home');
    await expect(loggedOut.page.getByRole('button',{name:'Войти с email',exact:true})).toBeVisible();
    expect(loggedOut.backend.tokenGrants).toEqual([]);expect(pageErrors).toEqual([]);
  } finally {await context?.close();await rm(directory,{recursive:true,force:true});}
});

test('photo upload, phone QR and authenticator enrollment/challenge work (mock backend)',async ({page},info)=>{
  test.setTimeout(90000);
  const backend=await mockBackend(page);await page.goto('/home');await login(page);await firstName(page,'Учебный профиль A');await page.goto('/profile/edit');
  const image=await page.evaluate(()=>{const c=document.createElement('canvas');c.width=20;c.height=20;c.getContext('2d')!.fillRect(0,0,20,20);return c.toDataURL('image/png').split(',')[1];});
  await page.getByLabel('Добавить фото',{exact:true}).setInputFiles({name:'profile.png',mimeType:'image/png',buffer:Buffer.from(image,'base64')});await expect.poll(()=>backend.uploads.length).toBe(1);await expect.poll(()=>backend.profiles.get(ids.a)?.avatar_path).toContain(ids.a+'/');
  await expect(page.locator('main .avatar img')).toBeVisible();
  await page.goto('/settings#account-profile');
  await expect(page.getByAltText('QR: открыть вход на телефоне')).toBeVisible();
  await page.getByRole('button',{name:'Подключить authenticator · QR',exact:true}).click();await expect(page.getByAltText('QR для приложения authenticator')).toBeVisible();await page.getByLabel('Код из приложения',{exact:true}).fill('123456');await page.getByRole('button',{name:'Подключить защиту',exact:true}).click();
  await expect(page.getByText('Authenticator подключён',{exact:true})).toBeVisible();await expect(page.getByAltText('QR для приложения authenticator')).toHaveCount(0);
  expect(await page.evaluate(()=>JSON.stringify(localStorage))).not.toContain('TEST-ONLY-SECRET');
  await page.screenshot({path: info.outputPath('account-settings.png'),fullPage:true});
  await signOut(page);await login(page);
  await expect(page.getByRole('heading',{name:'Подтвердите вход'})).toBeVisible();await expect(page.getByRole('heading',{name:'Все курсы'})).toHaveCount(0);
  await page.getByLabel('Код authenticator',{exact:true}).fill('123456');await page.getByRole('button',{name:'Подтвердить',exact:true}).click();await expect(page.getByRole('heading',{name:'Настройки',exact:true})).toBeVisible();
});
