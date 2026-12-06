import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { CommunityScreen, type CommunityMessage } from '@/components/community/community-screen';

const { channel } = vi.hoisted(() => ({
  channel: { on: vi.fn().mockReturnThis(), subscribe: vi.fn().mockReturnThis() },
}));
vi.mock('@/components/account/account-provider', () => ({
  useAccount: () => ({ user: { id: 'learner' } }),
}));
vi.mock('@/lib/supabase/client', () => ({
  getSupabaseBrowserClient: () => ({
    auth: { getSession: async () => ({ data: { session: { user: { id: 'learner' }, access_token: 'test' } } }) },
    channel: () => channel,
    removeChannel: vi.fn(),
  }),
}));
vi.mock('@/stores/learning-store', () => ({
  useLearningStore: (read: (state: { language: string }) => unknown) => read({ language: 'en' }),
}));

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

it('replies with a saved link, retains a failed edit draft and reports after explicit confirmation', async () => {
  vi.spyOn(document, 'hidden', 'get').mockReturnValue(false);
  const base: CommunityMessage = {
    id: 'original', author_id: 'other', author_name: 'Other learner', body: 'Original message',
    created_at: '2026-12-06T12:00:00Z', kind: 'text', code_language: null,
    media_type: null, media_url: null, mine: false,
  };
  let messages = [base];
  let rejectEdit = true;
  const calls = vi.fn();
  vi.stubGlobal('fetch', async (url: string, options: RequestInit = {}) => {
    const body = options.body && JSON.parse(String(options.body));
    calls(body);
    if (body?.kind === 'message') {
      messages = [...messages, { ...base, id: 'reply', author_id: 'learner', author_name: 'Me',
        body: body.text, reply_to: body.replyTo, mine: true }];
      return Response.json({ id: 'reply' }, { status: 201 });
    }
    if (body?.kind === 'edit') {
      if (rejectEdit) return Response.json({ error: 'service_unavailable' }, { status: 503 });
      const editedAt = '2026-12-06T12:01:00Z';
      messages = messages.map((row) => row.id === body.id ? { ...row, body: body.text, edited_at: editedAt } : row);
      return Response.json({ ok: true, editedAt });
    }
    if (body) return Response.json({ ok: true });
    const id = new URL(url, 'http://localhost').searchParams.get('id');
    return Response.json({ messages: id ? messages.filter((row) => row.id === id) : messages, online: 2 });
  });
  render(<CommunityScreen />);
  await screen.findByText('Original message');
  const original = document.getElementById('community-message-original')!;
  expect(within(original).queryByRole('button', { name: 'Edit' })).not.toBeInTheDocument();
  fireEvent.click(within(original).getByRole('button', { name: 'Reply' }));
  expect(screen.getByText('Reply to Other learner')).toBeVisible();
  fireEvent.change(screen.getByRole('textbox'), { target: { value: 'A considered reply' } });
  fireEvent.click(screen.getByRole('button', { name: 'Send' }));
  await waitFor(() => expect(document.getElementById('community-message-reply')).toBeInTheDocument());
  const reply = document.getElementById('community-message-reply')!;
  expect(within(reply).getByRole('link')).toHaveAttribute('href', '#community-message-original');
  expect(calls).toHaveBeenCalledWith(expect.objectContaining({ kind: 'message', replyTo: 'original' }));

  fireEvent.click(within(reply).getByRole('button', { name: 'Edit' }));
  const draft = within(reply).getByRole('textbox', { name: 'Edit' });
  fireEvent.change(draft, { target: { value: 'Updated reply' } });
  fireEvent.click(within(reply).getByRole('button', { name: 'Save' }));
  await within(reply).findByRole('alert');
  expect(draft).toHaveValue('Updated reply');
  expect(within(reply).getByText('A considered reply')).toBeVisible();
  rejectEdit = false;
  fireEvent.click(within(reply).getByRole('button', { name: 'Save' }));
  await within(reply).findByText('Edited');
  expect(within(reply).getByText('Updated reply')).toBeVisible();

  fireEvent.click(within(original).getByRole('button', { name: 'Report' }));
  expect(calls).not.toHaveBeenCalledWith(expect.objectContaining({ kind: 'report' }));
  fireEvent.change(within(original).getByRole('combobox', { name: 'Report reason' }), { target: { value: 'abuse' } });
  fireEvent.click(within(original.querySelector('form')!).getByRole('button', { name: 'Report' }));
  await within(original).findByText('Report submitted');
  expect(calls).toHaveBeenCalledWith({ kind: 'report', id: 'original', reason: 'abuse' });
});


it('keeps the reader in place on a new message and jumps only on request', async () => {
  vi.spyOn(document, 'hidden', 'get').mockReturnValue(false);
  const initial: CommunityMessage = { id: 'first', author_id: 'other', author_name: 'Other learner',
    body: 'First post', created_at: '2026-12-06T12:00:00Z', kind: 'text', code_language: null,
    media_type: null, media_url: null, mine: false };
  let rows = [initial];
  vi.stubGlobal('fetch', async (_url: string, options: RequestInit = {}) => options.method === 'POST'
    ? Response.json({ ok: true })
    : Response.json({ messages: rows, online: 2 }));
  render(<CommunityScreen />);
  await screen.findByText('First post');
  const list = document.querySelector('ol')!;
  Object.defineProperties(list, {
    scrollHeight: { value: 300 },
    clientHeight: { value: 100 },
  });
  list.scrollTop = 20;
  fireEvent.scroll(list);

  rows = [...rows, { ...initial, id: 'next', body: 'Next post', created_at: '2026-12-06T12:01:00Z' }];
  const insert = [...channel.on.mock.calls].reverse().find(([, filter]) => filter.event === 'INSERT')?.[2];
  expect(insert).toBeTypeOf('function');
  await act(async () => insert());
  const jump = await screen.findByRole('button', { name: 'New messages' });
  expect(list.scrollTop).toBe(20);
  fireEvent.click(jump);
  expect(list.scrollTop).toBe(300);
  expect(screen.queryByRole('button', { name: 'New messages' })).not.toBeInTheDocument();
});
