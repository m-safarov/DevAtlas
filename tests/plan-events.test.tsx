import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { NotificationToaster } from '@/components/account/notification-toaster';
import {
  broadcastMembershipRefresh,
  useMembershipStatus,
} from '@/components/courses/use-membership-status';
import { useAppStore } from '@/stores/app-store';
import { useLearningStore } from '@/stores/learning-store';

const backend = vi.hoisted(() => ({
  client: {} as object,
  status: vi.fn(),
  user: 'learner',
  blocked: false,
}));
vi.mock('@/lib/supabase/client', () => ({ getSupabaseBrowserClient: () => backend.client }));
vi.mock('@/lib/billing/billing-client', () => ({ billingFetch: backend.status }));
vi.mock('@/components/account/account-provider', () => ({
  useAccount: () => ({
    configured: true,
    loading: false,
    user: { id: backend.user },
    needsMfa: backend.blocked,
  }),
}));

const expiresAt = '2099-01-01T03:00:00Z';
const event = {
  id: 'grant1',
  user_id: 'learner',
  action: 'grant',
  old_tier: 'starter',
  new_tier: 'pro',
  expires_at: expiresAt,
  seen_at: null as string | null,
};
const status = (tier = 'pro') => ({
  userId: backend.user,
  signedIn: true,
  membership: tier === 'starter' ? null : { tier, active: true, source: 'admin', expiresAt },
});

function client(initial: typeof event | null) {
  const query = (result: () => object) => ({
    select: vi.fn().mockReturnThis(),
    eq: vi.fn().mockReturnThis(),
    order: vi.fn().mockReturnThis(),
    is: vi.fn().mockReturnThis(),
    limit: vi.fn(async () => result()),
  });
  const db = { latest: initial, notify: () => {} };
  const plans = query(() => ({ data: db.latest ? [db.latest] : [], error: null }));
  const notes = query(() => ({ data: [], error: null }));
  const rpc = vi.fn(async () => ({ data: true, error: null }));
  const channel = {
    on: vi.fn((_kind, _filter, listener) => {
      db.notify = listener;
      return channel;
    }),
    subscribe: vi.fn(() => channel),
  };
  const removeChannel = vi.fn();
  backend.client = {
    from: (name: string) => (name === 'react_mentor_plan_events' ? plans : notes),
    rpc,
    channel: () => channel,
    removeChannel,
  };
  return { db, plans, channel, rpc, removeChannel };
}

function Badge() {
  const plan = useMembershipStatus();
  return <output>{plan.loading ? 'pending' : plan.plan}</output>;
}
const tick = (ms = 0) =>
  act(async () => {
    await vi.advanceTimersByTimeAsync(ms);
  });

beforeEach(() => {
  vi.useFakeTimers();
  backend.user = 'learner';
  backend.blocked = false;
  backend.status.mockReset().mockResolvedValue(status());
  useLearningStore.setState({ language: 'en' });
  useAppStore.setState({ tutorDrawerOpen: false });
});
afterEach(() => {
  cleanup();
  broadcastMembershipRefresh();
  vi.restoreAllMocks();
  vi.useRealTimers();
});

it('claims a grant for its recipient once and opens the text tutor on click', async () => {
  const { plans, rpc, db, removeChannel } = client(event);
  const view = render(<NotificationToaster userId="learner" />);
  await tick();
  expect(plans.eq).toHaveBeenCalledWith('user_id', 'learner');
  expect(backend.status).toHaveBeenCalledWith(
    '/api/billing/status',
    expect.objectContaining({ expectedUserId: 'learner' }),
  );
  expect(rpc).toHaveBeenCalledWith('devatlas_claim_plan_event', { p_id: event.id });
  expect(screen.getByText(/Pro.*2099/)).toBeVisible();
  fireEvent.click(screen.getByRole('button', { name: 'Open AI Tutor' }));
  expect(useAppStore.getState().tutorDrawerOpen).toBe(true);
  await act(async () => db.notify());
  await tick(10_000);
  expect(rpc).toHaveBeenCalledTimes(1);
  expect(screen.queryByText(/Pro.*2099/)).toBeNull();
  view.unmount();
  expect(removeChannel).toHaveBeenCalledOnce();
});

it('refreshes shared status in another tab even when the toast was already claimed', async () => {
  const { db, rpc, channel } = client(null);
  backend.status.mockResolvedValue(status('starter'));
  render(
    <>
      <Badge />
      <Badge />
      <NotificationToaster userId="learner" />
    </>,
  );
  await tick();
  expect(screen.getAllByText('start')).toHaveLength(2);
  expect(backend.status).toHaveBeenCalledTimes(1);
  expect(channel.on).toHaveBeenCalledWith(
    'postgres_changes',
    expect.objectContaining({ filter: 'user_id=eq.learner' }),
    expect.any(Function),
  );
  backend.status.mockResolvedValue(status('expert'));
  db.latest = { ...event, new_tier: 'expert', seen_at: '2026-12-01T10:00:00Z' };
  await act(async () => db.notify());
  await tick();
  expect(screen.getAllByText('ultra')).toHaveLength(2);
  expect(rpc).not.toHaveBeenCalled();
  expect(screen.queryByText('Congratulations!')).toBeNull();
  backend.status.mockResolvedValue(status('starter'));
  db.latest = {
    ...event,
    id: 'revoked',
    old_tier: 'expert',
    new_tier: 'starter',
    action: 'revoke',
  };
  await tick(10_000);
  expect(screen.getAllByText('start')).toHaveLength(2);
  expect(screen.getByText('Access updated')).toBeVisible();
  expect(screen.queryByRole('button', { name: /Open/ })).toBeNull();
});

it('recovers on reconnect and only opens the matching account voice panel by user action', async () => {
  const { rpc } = client({ ...event, new_tier: 'expert' });
  backend.status.mockRejectedValueOnce(new Error('offline')).mockResolvedValue(status('expert'));
  const voice = vi.fn();
  window.addEventListener('devatlas:open-voice', voice);
  try {
    render(<NotificationToaster userId="learner" />);
    await tick();
    expect(rpc).not.toHaveBeenCalled();
    act(() => window.dispatchEvent(new Event('online')));
    await tick();
    expect(voice).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Open voice assistant' }));
    expect(voice).toHaveBeenCalledWith(expect.objectContaining({ detail: { userId: 'learner' } }));
  } finally {
    window.removeEventListener('devatlas:open-voice', voice);
  }
});

it('does not celebrate an outdated upgrade, a different account or a claim lost to another tab', async () => {
  const { db, rpc } = client({ ...event, user_id: 'other' });
  render(<NotificationToaster userId="learner" />);
  await tick();
  expect(rpc).not.toHaveBeenCalled();
  backend.status.mockResolvedValue(status('starter'));
  db.latest = event;
  await tick(10_000);
  expect(screen.queryByText('Congratulations!')).toBeNull();
  rpc.mockResolvedValueOnce({ data: false, error: null });
  db.latest = { ...event, id: 'grant2' };
  backend.status.mockResolvedValue(status());
  await tick(10_000);
  expect(rpc).toHaveBeenCalledWith('devatlas_claim_plan_event', { p_id: 'grant2' });
  expect(screen.queryByText('Congratulations!')).toBeNull();
});

it('stops a pending claim on account switch and suspends catch-up while hidden', async () => {
  const { rpc, plans } = client(event);
  const visibility = vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('hidden');
  let finish!: (value: unknown) => void;
  backend.status.mockReturnValueOnce(
    new Promise((resolve) => {
      finish = resolve;
    }),
  );
  const view = render(<NotificationToaster userId="learner" />);
  await tick(20_000);
  expect(plans.limit).not.toHaveBeenCalled();
  visibility.mockReturnValue('visible');
  act(() => document.dispatchEvent(new Event('visibilitychange')));
  await tick();
  expect(plans.limit).toHaveBeenCalledOnce();
  view.rerender(<NotificationToaster userId="other" />);
  finish(status());
  await tick();
  expect(rpc).not.toHaveBeenCalled();
  expect(screen.queryByText('Congratulations!')).toBeNull();
});

it('does not show a cached privileged plan while waiting for MFA', async () => {
  backend.status.mockResolvedValue({ ...status('starter'), isPrivileged: true, isOwner: true });
  const view = render(<Badge />);
  await tick();
  expect(screen.getByText('ultra')).toBeVisible();
  backend.blocked = true;
  view.rerender(<Badge />);
  expect(screen.queryByText('ultra')).toBeNull();
});

it('rechecks an open owner view after the TTL without a plan notification or focus change', async () => {
  backend.status
    .mockResolvedValueOnce({ ...status('starter'), isPrivileged: true, isOwner: true })
    .mockResolvedValue(status('starter'));
  render(
    <>
      <Badge />
      <Badge />
    </>,
  );
  await tick();
  expect(screen.getAllByText('ultra')).toHaveLength(2);
  await tick(30_001);
  expect(backend.status).toHaveBeenCalledTimes(2);
  expect(screen.getAllByText('start')).toHaveLength(2);
});

it('hides expired access even when the next status request is still pending', async () => {
  backend.status
    .mockResolvedValueOnce({
      ...status(),
      membership: { ...status().membership, expiresAt: new Date(Date.now() + 1000).toISOString() },
    })
    .mockReturnValueOnce(new Promise(() => {}));
  render(<Badge />);
  await tick();
  expect(screen.getByText('pro')).toBeVisible();
  await tick(1001);
  expect(screen.getByText('pending')).toBeVisible();
  expect(screen.queryByText('pro')).toBeNull();
});
