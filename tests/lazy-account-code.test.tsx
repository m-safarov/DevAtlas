import {createElement} from 'react';
import {act,cleanup,render,screen,waitFor} from '@testing-library/react';
import {afterEach,beforeEach,expect,it,vi} from 'vitest';
import type {Session,SupabaseClient} from '@supabase/supabase-js';

// Public pages must not download the sign-in code (supabase-js) or the signed-in app shell.
const mocked=vi.hoisted(()=>({
  client:null as SupabaseClient|null,
  load:vi.fn(),
  partsLoaded:0,
  pathname:'/',
  account:null as Record<string,unknown>|null,
}));
vi.mock('@/lib/supabase/config',()=>({isSupabaseConfigured:true}));
vi.mock('@/lib/supabase/lazy-client',async(importOriginal)=>({
  ...(await importOriginal<typeof import('@/lib/supabase/lazy-client')>()),
  loadSupabaseBrowserClient:mocked.load,
}));
vi.mock('@/lib/account/sync',()=>({startAccountSync:()=>({stop:vi.fn(),sync:vi.fn()})}));
vi.mock('next/navigation',()=>({usePathname:()=>mocked.pathname}));
vi.mock('next/dynamic',()=>({default:()=>()=>null}));
vi.mock('@/components/providers/growth-bootstrap',()=>({GrowthBootstrap:()=>null}));
vi.mock('@/components/courses/course-boundary',()=>({CourseBoundary:({children}:{children:React.ReactNode})=>children}));
vi.mock('@/components/account/app-shell-parts',()=>{
  mocked.partsLoaded++;
  return {
    AuthScreen:()=>createElement('p',null,'login screen'),
    Header:()=>createElement('header',null,'app header'),
    Sidebar:()=>null,MobileTabBar:()=>null,ActivityTracker:()=>null,SiteAgent:()=>null,
  };
});

const session={access_token:'saved-access',refresh_token:'saved-refresh',user:{id:'account-a'}} as Session;
function backend(){
  const builder={select:()=>builder,eq:()=>builder,abortSignal:()=>builder,maybeSingle:vi.fn().mockResolvedValue({data:{display_name:'Мансур',avatar_path:null},error:null})};
  return {
    auth:{
      getSession:vi.fn().mockResolvedValue({data:{session},error:null}),
      getUser:vi.fn().mockResolvedValue({data:{user:session.user},error:null}),
      mfa:{getAuthenticatorAssuranceLevel:vi.fn().mockResolvedValue({data:{currentLevel:'aal1',nextLevel:'aal1'},error:null})},
      onAuthStateChange:()=>({data:{subscription:{unsubscribe:vi.fn()}}}),
    },
    from:()=>builder,
  } as unknown as SupabaseClient;
}

beforeEach(()=>{localStorage.clear();sessionStorage.clear();mocked.load.mockReset();mocked.pathname='/';});
afterEach(()=>cleanup());

it('restores the saved account after the sign-in code downloads late, retrying when the device is back online',async()=>{
  const {AccountProvider,useAccount}=await import('@/components/account/account-provider');
  function Probe(){const a=useAccount();return createElement('div',{'data-testid':'state'},JSON.stringify({loading:a.loading,restoreFailed:a.restoreFailed,profile:a.profile?.displayName}));}
  mocked.load.mockRejectedValueOnce(new Error('offline')).mockRejectedValueOnce(new Error('offline'));
  mocked.load.mockResolvedValue(backend());
  render(createElement(AccountProvider,{children:createElement(Probe)}));
  await waitFor(()=>expect(JSON.parse(screen.getByTestId('state').textContent!)).toMatchObject({loading:false,restoreFailed:true}));
  await act(async()=>window.dispatchEvent(new Event('online')));
  await waitFor(()=>expect(JSON.parse(screen.getByTestId('state').textContent!)).toMatchObject({loading:false,restoreFailed:false,profile:'Мансур'}));
});

it('shows a public page without downloading the app shell, and loads it for a signed-in page',async()=>{
  const {AccountShell}=await import('@/components/account/account-shell');
  const provider=await import('@/components/account/account-provider');
  const account={configured:true,loading:false,user:{id:'account-a'},profile:{displayName:'Мансур'},guest:false,restoreFailed:false,error:'',needsMfa:false,recovery:false,reload:vi.fn(),signOut:vi.fn()};
  vi.spyOn(provider,'useAccount').mockReturnValue(account as never);
  const before=mocked.partsLoaded;
  const view=render(createElement(AccountShell,null,'Landing content'));
  await act(async()=>{await new Promise(resolve=>setTimeout(resolve,20));});
  expect(screen.getByText('Landing content')).toBeVisible();
  expect(mocked.partsLoaded).toBe(before);
  view.unmount();
  mocked.pathname='/courses';
  render(createElement(AccountShell,null,'Courses content'));
  expect(await screen.findByText('app header')).toBeVisible();
  expect(screen.getByText('Courses content')).toBeVisible();
  expect(mocked.load).not.toHaveBeenCalled();
});
