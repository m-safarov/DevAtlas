import { act, cleanup, renderHook, waitFor } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { useOpenAdminPage } from '@/components/admin/use-open-admin-page';

const openAdminPage = vi.hoisted(() => vi.fn());
vi.mock('@/components/admin/admin-api', () => ({ openAdminPage }));

afterEach(() => {
  cleanup();
  openAdminPage.mockReset();
});

it('lets the owner reopen the console after switching away during a pending request', async () => {
  openAdminPage.mockImplementationOnce(
    (_path, _id, signal: AbortSignal) =>
      new Promise((_, reject) => signal.addEventListener('abort', () => reject(signal.reason))),
  );
  const view = renderHook((id: string) => useOpenAdminPage(id, '/admin'), {
    initialProps: 'owner',
  });
  act(() => {
    void view.result.current.open();
  });
  await waitFor(() => expect(openAdminPage).toHaveBeenCalledTimes(1));
  expect(view.result.current.state).toBe('loading');
  view.rerender('other');
  expect(openAdminPage.mock.calls[0][2].aborted).toBe(true);
  expect(view.result.current.state).toBe('idle');
  view.rerender('owner');
  expect(view.result.current.state).toBe('idle');
  await act(() => view.result.current.open());
  expect(openAdminPage).toHaveBeenCalledTimes(2);
  expect(openAdminPage.mock.calls[1][1]).toBe('owner');
});
