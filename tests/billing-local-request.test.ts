// @vitest-environment node
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { POST } from '@/app/api/billing/local-request/route';
import { resetProviderCalls } from '@/lib/billing/billing-server';
import { USER_A } from './billing-helpers';

const mocks = vi.hoisted(() => {
  const saved = vi.fn();
  const insert = vi.fn();
  return { saved, insert, notify: vi.fn(), dbAvailable: true, user: null as null | { id: string } };
});
vi.mock('@/lib/account/require-user', () => ({ authenticatedUser: async () => mocks.user }));
vi.mock('@/lib/integrations/telegram-notify', () => ({ notifyTelegramAdmin: mocks.notify }));
vi.mock('@/lib/supabase/admin', () => ({
  getSupabaseAdminClient: () =>
    mocks.dbAvailable
      ? {
          from: () => ({
            insert: mocks.insert,
          }),
        }
      : null,
}));

function submit() {
  return POST(
    new Request('https://devatlas.test/api/billing/local-request', {
      method: 'POST',
      body: JSON.stringify({
        plan: 'pro',
        provider: 'alif_mobi',
        senderName: 'Receipt Customer',
        contact: '@private_customer',
        referenceCode: 'ALIF-SAMPLE',
      }),
    }),
  );
}

beforeEach(() => {
  mocks.user = { id: USER_A };
  mocks.dbAvailable = true;
  mocks.insert.mockReturnValue({ select: () => ({ single: mocks.saved }) });
  mocks.saved.mockResolvedValue({ data: { id: 'receipt-record' }, error: null });
  mocks.notify.mockResolvedValue(true);
  vi.stubEnv('NEXT_PUBLIC_LOCAL_PAY_ACCOUNT', 'unit-test-account');
  resetProviderCalls();
});
afterEach(() => {
  vi.clearAllMocks();
  vi.unstubAllEnvs();
});

it('stores a pending receipt owned by the authenticated user before alerting the reviewer', async () => {
  const response = await submit();
  expect(response.status).toBe(202);
  expect(await response.json()).toMatchObject({ persisted: true, status: 'pending' });
  expect(mocks.insert).toHaveBeenCalledWith(expect.objectContaining({ user_id: USER_A }));
  expect(mocks.notify).toHaveBeenCalledWith(expect.stringContaining('receipt-record'));
  expect(mocks.notify.mock.calls[0][0]).not.toMatch(
    /Receipt Customer|private_customer|ALIF-SAMPLE/,
  );
});

it('does not notify or report acceptance when the receipt is not saved', async () => {
  mocks.saved.mockResolvedValue({ data: null, error: {} });
  expect(await submit()).toMatchObject({ status: 503 });
  expect(mocks.notify).not.toHaveBeenCalled();
  vi.stubEnv('NEXT_PUBLIC_LOCAL_PAY_ACCOUNT', '');
  expect(await submit()).toMatchObject({ status: 503 });
  expect(mocks.insert).toHaveBeenCalledTimes(1);
});
