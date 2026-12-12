import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { ContentEditor } from '@/components/admin/content-editor';

vi.mock('next/navigation', () => ({ useRouter: () => ({ push: vi.fn() }) }));
vi.mock('@/components/account/account-provider', () => ({
  useAccount: () => ({ user: { id: 'editor' } }),
}));
vi.mock('@/lib/supabase/client', () => ({
  getSupabaseBrowserClient: () => ({
    auth: {
      getSession: async () => ({
        data: { session: { user: { id: 'editor' }, access_token: 'fixture' } },
        error: null,
      }),
    },
  }),
}));

const path = '/api/admin/content/html?record=lesson%2Ftags';
const target = { record: 'lesson/tags', base: 'a'.repeat(64), expected: 2 };
const overrides = { 'title.tg': 'Барчаспҳо' };
const material = {
  id: target.record,
  base: target.base,
  expected: target.expected,
  records: [{ id: target.record, title: 'Теги', day: 1 }],
  title: 'Теги',
  fields: { ...overrides, 'title.ru': 'Теги' },
  overrides,
  canEdit: true,
  sourceChanged: false,
  history: [
    { revision: 2, operation: 'save', actor_id: 'editor', created_at: '2026-01-02T08:00:00Z' },
    { revision: 1, operation: 'publish', actor_id: 'editor', created_at: '2026-01-01T08:00:00Z' },
  ],
};

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

async function openEditor(canEdit = true) {
  const confirm = vi.fn().mockReturnValue(true);
  const posts: unknown[] = [];
  const fetch = vi.fn(async (_url: string, init: RequestInit) => {
    if (init.method === 'GET') return Response.json({ ...material, canEdit });
    const body = JSON.parse(String(init.body));
    posts.push(body);
    return Response.json(body.action === 'preview' ? { fields: body.fields } : { revision: 3 });
  });
  vi.stubGlobal('fetch', fetch);
  vi.stubGlobal('confirm', confirm);
  render(<ContentEditor path={path} courseId="html" />);
  const title = await screen.findByRole('textbox', { name: 'Унвон · RU' });
  expect(fetch).toHaveBeenCalledWith(
    path,
    expect.objectContaining({
      method: 'GET',
      headers: { Authorization: 'Bearer fixture' },
      cache: 'no-store',
    }),
  );
  return { title, confirm, posts };
}

it('keeps translations from the draft when saving a change in another language', async () => {
  const { title, confirm, posts } = await openEditor();
  fireEvent.change(title, { target: { value: 'Теги HTML' } });
  fireEvent.click(screen.getByRole('button', { name: 'Сабти лоиҳа' }));
  expect(await screen.findByText('Сабт шуд')).toBeVisible();
  expect(posts).toEqual([
    { ...target, action: 'save', fields: { ...overrides, 'title.ru': 'Теги HTML' } },
  ]);
  expect(confirm).not.toHaveBeenCalled();
});

it('invalidates the preview on input and publishes only the confirmed revision', async () => {
  const { title, confirm, posts } = await openEditor();
  const publish = screen.getByRole('button', { name: 'Нашр кардан' });
  const preview = screen.getByRole('button', { name: 'Пешнамоиш' });
  expect(publish).toBeDisabled();
  fireEvent.change(title, { target: { value: 'Первый' } });
  fireEvent.click(preview);
  expect(await screen.findByRole('article')).toHaveTextContent('Первый');
  fireEvent.change(title, { target: { value: 'Второй' } });
  expect(publish).toBeDisabled();
  expect(screen.queryByRole('article')).toBeNull();
  fireEvent.click(preview);
  expect(await screen.findByRole('article')).toHaveTextContent('Второй');
  confirm.mockReturnValueOnce(false);
  fireEvent.click(publish);
  expect(posts).toHaveLength(2);
  fireEvent.click(publish);
  expect(await screen.findByText('Нашр шуд')).toBeVisible();
  const fields = { ...overrides, 'title.ru': 'Второй' };
  expect(posts.slice(1)).toEqual([
    { ...target, action: 'preview', fields },
    { ...target, action: 'publish', fields },
  ]);
});

it('restores a selected history item without uploading the open draft', async () => {
  const { title, posts } = await openEditor();
  fireEvent.change(title, { target: { value: 'Не сохранять' } });
  fireEvent.change(screen.getByRole('combobox', { name: 'Нусха' }), { target: { value: '1' } });
  fireEvent.click(screen.getByRole('button', { name: 'Барқарор ва нашр кардан' }));
  expect(await screen.findByText('Барқарор шуд')).toBeVisible();
  expect(posts).toEqual([{ ...target, action: 'restore', restore: 1, fields: {} }]);
});

it('shows history to an administrator without edit controls', async () => {
  const { title } = await openEditor(false);
  expect(title).toHaveAttribute('readonly');
  expect(screen.getAllByRole('listitem')).toHaveLength(2);
  expect(screen.queryByRole('button')).toBeNull();
});
