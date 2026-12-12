import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { SettingsPreferences } from '@/components/account/settings-preferences';
import { COPY } from '@/lib/i18n';
import { LearningViewContext, learningView, useLearningStore } from '@/stores/learning-store';

const readGuestTable = vi.hoisted(() => vi.fn());
vi.mock('@/components/account/account-provider', () => ({ useAccount: () => ({ user: null }) }));
vi.mock('@/lib/db/dexie-db', () => ({
  localDb: { tables: [{ name: 'notes', toArray: readGuestTable }] },
}));

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  useLearningStore.setState(useLearningStore.getInitialState());
});

function renderGuestSettings() {
  useLearningStore.setState({ language: 'ru', contentLanguage: 'en', studied: ['intro'] });
  render(
    <LearningViewContext.Provider value={learningView('tg')}>
      <SettingsPreferences />
    </LearningViewContext.Provider>,
  );
}

it('localizes the settings labels but shows the saved choices in both selectors', () => {
  renderGuestSettings();
  const preference = screen.getByRole('combobox', { name: COPY.tg.interfaceLanguage });
  expect(preference).toHaveValue('ru');
  expect(screen.getByRole('combobox', { name: COPY.tg.learningLanguage })).toHaveValue('en');
  act(() => useLearningStore.setState({ language: 'en' }));
  expect(preference).toHaveValue('en');
});

it('keeps a guest export scoped to the original profile while IndexedDB is being read', async () => {
  const createObjectURL = vi.fn((_file: Blob) => 'blob:export');
  vi.stubGlobal('URL', class extends URL {
    static createObjectURL = createObjectURL;
    static revokeObjectURL = vi.fn();
  });
  vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
  readGuestTable.mockImplementationOnce(async () => {
    act(() => useLearningStore.setState({ language: 'en', studied: ['member'] }));
    return ['guest note'];
  });
  renderGuestSettings();
  fireEvent.click(screen.getByRole('button', { name: COPY.tg.export }));
  await waitFor(() => expect(createObjectURL).toHaveBeenCalledOnce());
  const reader = new FileReader();
  const content = new Promise<string>((resolve, reject) => {
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
  });
  reader.readAsText(createObjectURL.mock.calls[0][0]);
  expect(JSON.parse(await content)).toMatchObject({
    accountId: null,
    progress: { language: 'ru', contentLanguage: 'en', studied: ['intro'] },
    legacy: { notes: ['guest note'] },
  });
});
