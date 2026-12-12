import { cleanup, fireEvent, render } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { GrowthBootstrap } from '@/components/providers/growth-bootstrap';

vi.mock('@/components/account/account-provider', () => ({
  useAccount: () => ({ loading: false, user: null }),
}));

afterEach(() => {
  cleanup();
  window.dispatchEvent(new Event('appinstalled'));
  sessionStorage.clear();
});

function offerInstall() {
  const prompt = vi.fn().mockResolvedValue(undefined);
  const event = Object.assign(new Event('beforeinstallprompt', { cancelable: true }), { prompt });
  fireEvent(window, event);
  expect(event.defaultPrevented).toBe(true);
  return prompt;
}

it('keeps the pending install action when navigation remounts the shell with a new sidebar', () => {
  const first = document.createElement('div');
  const second = document.createElement('div');
  const view = render(<GrowthBootstrap installHost={first} />);
  offerInstall();
  expect(first.querySelector('.install-action')).not.toBeNull();
  view.rerender(<GrowthBootstrap />);
  expect(view.container.querySelector('.install-floating')).not.toBeNull();
  view.unmount();
  const restored = render(<GrowthBootstrap installHost={second} />);
  expect(first.querySelector('.install-action')).toBeNull();
  expect(second.querySelectorAll('.install-action')).toHaveLength(1);
  fireEvent.click(second.querySelector('.install-dismiss')!);
  restored.unmount();
  const next = render(<GrowthBootstrap />);
  offerInstall();
  expect(next.container.querySelector('.install-action')).toBeNull();
});

it('consumes a prompt once and clears a later offer after the browser installs the app', () => {
  const view = render(<GrowthBootstrap />);
  const prompt = offerInstall();
  fireEvent.click(view.container.querySelector('.install-action')!);
  expect(prompt).toHaveBeenCalledOnce();
  expect(view.container.querySelector('.install-action')).toBeNull();
  offerInstall();
  fireEvent(window, new Event('appinstalled'));
  expect(view.container.querySelector('.install-action')).toBeNull();
});
