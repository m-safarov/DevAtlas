import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';

const actor = vi.hoisted(() => ({ id: 'account-a' as string | null, configured: false }));
const router = vi.hoisted(() => ({ push: vi.fn() }));
vi.mock('next/navigation', () => ({ useRouter: () => router }));
vi.mock('@/components/account/account-provider', () => ({
  useAccount: () => ({ user: actor.id ? { id: actor.id } : null, configured: actor.configured }),
}));
vi.mock('@/lib/supabase/client', () => ({
  getSupabaseBrowserClient: () => ({
    auth: {
      getSession: async () => ({
        data: {
          session: actor.id ? { user: { id: actor.id }, access_token: 'unit-test-token' } : null,
        },
      }),
    },
  }),
}));
import { SiteAgent } from '@/components/agent/site-agent';
import { removeOldAgentChat, agentMaterialLink } from '@/lib/agent/agent-reply';
import { useLearningStore } from '@/stores/learning-store';
import { useAppStore } from '@/stores/app-store';

type FakeUtterance = { text: string; lang: string; onend: (() => void) | null };
type FakeRecognition = {
  lang: string;
  onresult: ((event: { results: { transcript: string }[][] }) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
};

const spoken: FakeUtterance[] = [];
const recognitions: FakeRecognition[] = [];
const synthesis = { cancel: vi.fn(), speak: vi.fn(), getVoices: () => [] };

function installSpeech(recognition = true) {
  spoken.length = 0;
  recognitions.length = 0;
  synthesis.cancel.mockClear();
  synthesis.speak.mockReset();
  synthesis.speak.mockImplementation((utterance: FakeUtterance) => spoken.push(utterance));
  vi.stubGlobal('isSecureContext', true);
  vi.stubGlobal('speechSynthesis', synthesis);
  vi.stubGlobal(
    'SpeechSynthesisUtterance',
    class {
      lang = '';
      onend: (() => void) | null = null;
      onerror: (() => void) | null = null;
      constructor(public text: string) {}
    },
  );
  if (recognition)
    vi.stubGlobal(
      'SpeechRecognition',
      class {
        lang = '';
        interimResults = false;
        continuous = false;
        onresult: FakeRecognition['onresult'] = null;
        onerror: FakeRecognition['onerror'] = null;
        onend: (() => void) | null = null;
        start = vi.fn();
        stop = vi.fn();
        abort = vi.fn();
        constructor() {
          recognitions.push(this as unknown as FakeRecognition);
        }
      },
    );
}

beforeEach(() => {
  localStorage.clear();
  actor.id = 'account-a';
  actor.configured = false;
  router.push.mockReset();
  useLearningStore.setState({ language: 'en', selectedCourse: 'react' });
  useAppStore.setState({ tutorDrawerOpen: false });
  installSpeech();
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

async function openPanel() {
  fireEvent.click(screen.getByRole('button', { name: 'DevAtlas assistant' }));
  return screen.findByRole('dialog', { name: 'DevAtlas assistant' }, { timeout: 5000 });
}
const tapMic = () => fireEvent.click(screen.getByRole('button', { name: 'Speak' }));
/** The learner says something: the recognizer returns it and stops listening. */
function say(text: string) {
  tapMic();
  const recognizer = recognitions.at(-1)!;
  act(() => recognizer.onresult?.({ results: [[{ transcript: text }]] }));
  act(() => recognizer.onend?.());
}

it('opens voice for the active Ultra grant only and waits for an explicit microphone tap', async () => {
  function openFor(userId: string) {
    act(() => {
      window.dispatchEvent(new CustomEvent('devatlas:open-voice', { detail: { userId } }));
    });
  }
  useAppStore.setState({ tutorDrawerOpen: true });
  const view = render(<SiteAgent />);
  openFor('account-b');
  expect(useAppStore.getState().tutorDrawerOpen).toBe(true);
  openFor('account-a');
  expect(useAppStore.getState().tutorDrawerOpen).toBe(false);
  await act(async () => {
    await vi.dynamicImportSettled();
  });
  const dialog = await screen.findByRole('dialog', { name: 'DevAtlas assistant' });
  expect(within(dialog).getByRole('button', { name: 'Speak' })).toBeEnabled();
  expect(recognitions).toHaveLength(0);
  expect(spoken).toHaveLength(0);

  actor.id = 'account-b';
  view.rerender(<SiteAgent />);
  openFor('account-a');
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  actor.id = null;
  view.rerender(<SiteAgent />);
  openFor('account-b');
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  expect(recognitions).toHaveLength(0);
});

it('is voice only: no chat list, quick questions, text field, greeting block or history note', async () => {
  render(<SiteAgent />);
  const dialog = await openPanel();
  expect(within(dialog).getByRole('button', { name: 'Speak' })).toBeVisible();
  expect(within(dialog).getByText('Tap the microphone and speak')).toBeVisible();
  expect(within(dialog).queryByRole('textbox')).not.toBeInTheDocument();
  expect(within(dialog).queryByRole('button', { name: 'Send' })).not.toBeInTheDocument();
  expect(within(dialog).queryByRole('button', { name: 'Clear chat' })).not.toBeInTheDocument();
  for (const removed of [
    /Hi! I am the DevAtlas assistant/,
    /History is separated by account/,
    /The guide explains the platform/,
    /Platform guide \+ answers from course materials/,
    /Where are the courses\?/,
    /What should I do next\?/,
  ])
    expect(dialog.textContent).not.toMatch(removed);
});

it('opens a page when asked by voice and says what it does', async () => {
  render(<SiteAgent />);
  await openPanel();
  say('open courses');
  expect(router.push).toHaveBeenCalledWith('/courses');
  expect(spoken.at(-1)?.text).toBe('Opening the courses.');
  expect(screen.getByText('You said:')).toBeVisible();
  expect(screen.getByText(/open courses/)).toBeVisible();
});

it('goes to the selected course day from "go to my day"', async () => {
  useLearningStore.setState({ selectedCourse: 'html' });
  render(<SiteAgent />);
  await openPanel();
  say('go to my day');
  expect(router.push).toHaveBeenCalledWith('/courses/html/home');
});

it('answers questions about the site by voice without any network request', async () => {
  const fetcher = vi.fn();
  vi.stubGlobal('fetch', fetcher);
  render(<SiteAgent />);
  await openPanel();
  say('how much is the subscription');
  expect(fetcher).not.toHaveBeenCalled();
  expect(spoken.at(-1)?.text).toContain('three plans');
  expect(spoken.at(-1)?.lang).toBe('en-US');
  expect(screen.getByText(/three plans/)).toBeVisible();
  expect(screen.getByRole('link', { name: 'Plans' })).toHaveAttribute('href', '/plans');
});

it('greets back and explains what it can do', async () => {
  render(<SiteAgent />);
  await openPanel();
  say('hello');
  expect(spoken.at(-1)?.text).toContain('open courses');
  say('what can you do');
  expect(spoken.at(-1)?.text).toContain('I listen and answer by voice');
});

it('asks the tutor about a course topic and speaks only the answer, not labels or code', async () => {
  const fetcher = vi.fn(async () =>
    Response.json({
      mode: 'local',
      reply:
        'Topic: Components\n\nQuestion: What is a component?\n\nAnswer: A component is a small piece of the page.\n\nCode:\nfunction A() {}',
      source: { title: 'Components', href: '/lesson/components' },
    }),
  );
  vi.stubGlobal('fetch', fetcher);
  render(<SiteAgent />);
  await openPanel();
  say('explain react components');
  await waitFor(() =>
    expect(spoken.at(-1)?.text).toBe('A component is a small piece of the page.'),
  );
  const request = JSON.parse(
    (fetcher.mock.calls[0] as unknown as [string, RequestInit])[1].body as string,
  );
  expect(request).toMatchObject({ action: 'ask', courseId: 'react', language: 'en' });
  expect(screen.getByRole('link', { name: 'Components' })).toHaveAttribute(
    'href',
    '/lesson/components',
  );
});

it('speaks the unavailable message when the tutor cannot be reached', async () => {
  vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('offline')));
  render(<SiteAgent />);
  await openPanel();
  say('explain react components');
  await waitFor(() => expect(spoken.at(-1)?.text).toMatch(/answer service is unavailable/));
});

function ultraStatus() {
  return Response.json({
    signedIn: true,
    userId: actor.id,
    membership: {
      active: true,
      tier: 'expert',
      expiresAt: new Date(Date.now() + 60_000).toISOString(),
      source: 'admin',
    },
  });
}

it('uses one account-bound turn for a connected voice answer and its cancellable playback', async () => {
  actor.id = 'voice-learner';
  actor.configured = true;
  const requests: { path: string; init: RequestInit }[] = [];
  const play = vi.fn().mockResolvedValue(undefined);
  const pause = vi.fn();
  const revoke = vi.fn();
  vi.stubGlobal(
    'Audio',
    class {
      play = play;
      pause = pause;
    },
  );
  vi.stubGlobal(
    'URL',
    class extends URL {
      static createObjectURL = () => 'blob:mock-voice';
      static revokeObjectURL = revoke;
    },
  );
  vi.stubGlobal('fetch', async (path: string, init: RequestInit) => {
    if (path === '/api/billing/status') return ultraStatus();
    if (path === '/api/tutor' && init.method !== 'POST') return Response.json({ moderation: null });
    requests.push({ path, init });
    if (path === '/api/tutor')
      return Response.json({
        mode: 'online',
        reply: 'A short answer.\n\n```js\nconst x = 1;\n```',
      });
    return new Response(new Uint8Array(160), { headers: { 'Content-Type': 'audio/wav' } });
  });
  render(<SiteAgent />);
  await openPanel();
  await screen.findByRole('button', { name: 'Speak' });
  say('hello');
  await waitFor(() => expect(play).toHaveBeenCalledTimes(1));
  expect(requests.map(({ path }) => path)).toEqual(['/api/tutor', '/api/voice/speak']);
  const [question, playback] = requests.map(({ init }) => {
    expect(init.headers).toMatchObject({ Authorization: 'Bearer unit-test-token' });
    return JSON.parse(String(init.body));
  });
  expect(question).toMatchObject({
    userText: 'hello',
    channel: 'voice',
    interaction: 'conversation',
    history: [],
    eventId: expect.any(String),
  });
  expect(playback).toEqual({ text: 'A short answer.', language: 'en', eventId: question.eventId });
  expect(screen.getByText('const x = 1;')).toBeInTheDocument();
  expect(spoken).toHaveLength(0);
  fireEvent.click(screen.getByRole('button', { name: 'AI Tutor' }));
  expect(pause).toHaveBeenCalledTimes(1);
  expect(revoke).toHaveBeenCalledWith('blob:mock-voice');
  expect(requests[1].init.signal?.aborted).toBe(true);
});

it('discards pending studio audio on an account switch, even if the transport ignores abort', async () => {
  actor.id = 'waiting-for-playback';
  actor.configured = true;
  let finish!: (audio: Response) => void;
  let signal: AbortSignal | undefined;
  const create = vi.fn(() => 'blob:stale-voice');
  vi.stubGlobal(
    'URL',
    class extends URL {
      static createObjectURL = create;
    },
  );
  vi.stubGlobal('fetch', async (path: string, init: RequestInit) => {
    if (path === '/api/billing/status') return ultraStatus();
    if (init.method !== 'POST') return Response.json({ moderation: null });
    if (path === '/api/tutor') return Response.json({ mode: 'online', reply: 'First account.' });
    signal = init.signal!;
    return new Promise<Response>((resolve) => {
      finish = resolve;
    });
  });
  const view = render(<SiteAgent />);
  await openPanel();
  await screen.findByRole('button', { name: 'Speak' });
  say('explain React components');
  await waitFor(() => expect(signal?.aborted).toBe(false));
  actor.id = 'next-listener';
  view.rerender(<SiteAgent />);
  expect(signal?.aborted).toBe(true);
  await act(async () =>
    finish(
      new Response(new Uint8Array(160), {
        headers: { 'Content-Type': 'audio/wav' },
      }),
    ),
  );
  expect(create).not.toHaveBeenCalled();
  expect(spoken).toHaveLength(0);
});

it('releases the microphone if the initial moderation check returns a block', async () => {
  actor.id = 'blocked-listener';
  actor.configured = true;
  let check!: (result: Response) => void;
  vi.stubGlobal('fetch', async (path: string) => {
    if (path === '/api/billing/status') return ultraStatus();
    return new Promise<Response>((resolve) => {
      check = resolve;
    });
  });
  render(<SiteAgent />);
  await openPanel();
  await screen.findByRole('button', { name: 'Speak' });
  tapMic();
  const mic = recognitions.at(-1)!;
  await act(async () =>
    check(
      Response.json({
        moderation: {
          blocked: true,
          blockReason: 'profanity',
          profanity: { blocked: true, blockedUntil: new Date(Date.now() + 60_000).toISOString() },
        },
      }),
    ),
  );
  expect(screen.queryByRole('button', { name: 'Speak' })).not.toBeInTheDocument();
  expect(mic.abort).toHaveBeenCalledOnce();
  expect(mic.onend).toBeNull();
});

it('keeps the spoken subject through repeated follow-ups beyond the four-message history', async () => {
  const requests: Record<string, unknown>[] = [];
  vi.stubGlobal('fetch', async (_path: string, init: RequestInit) => {
    requests.push(JSON.parse(String(init.body)));
    return Response.json({ mode: 'online', reply: 'Answer ' + requests.length });
  });
  render(<SiteAgent />);
  await openPanel();
  for (const [index, question] of [
    'explain react components',
    'explain more',
    'simpler',
    'another example',
    'CSS grid from scratch',
  ].entries()) {
    say(question);
    await waitFor(() => expect(spoken.at(-1)?.text).toBe('Answer ' + (index + 1)));
  }
  expect(requests[1]).toMatchObject({ userText: 'explain react components', isDeep: true });
  expect(requests[2]).toMatchObject({ userText: 'explain react components', style: 'simpler' });
  expect(requests[3]).toMatchObject({
    userText: 'explain react components',
    style: 'another_example',
  });
  expect(requests[3].history).toHaveLength(4);
  expect(requests[4]).toMatchObject({ userText: 'CSS grid from scratch' });
});

it('cannot speak a late reply after the signed-in account changed', async () => {
  let resolve!: (value: Response) => void;
  vi.stubGlobal(
    'fetch',
    vi.fn(() => new Promise<Response>((done) => (resolve = done))),
  );
  const view = render(<SiteAgent />);
  await openPanel();
  say('explain react components');
  await waitFor(() => expect(screen.getByText('Thinking…')).toBeVisible());
  actor.id = 'account-b';
  view.rerender(<SiteAgent />);
  await act(async () => resolve(Response.json({ reply: 'Late secret from A' })));
  expect(spoken.some((utterance) => utterance.text.includes('Late secret'))).toBe(false);
  await openPanel();
  expect(screen.queryByText(/Late secret/)).not.toBeInTheDocument();
});

it('ignores recognition callbacks already queued when the account changes', async () => {
  const view = render(<SiteAgent />);
  await openPanel();
  tapMic();
  const mic = recognitions.at(-1)!;
  const result = mic.onresult!;
  const end = mic.onend!;
  actor.id = 'account-b';
  view.rerender(<SiteAgent />);
  expect(mic.abort).toHaveBeenCalledOnce();
  act(() => {
    result({ results: [[{ transcript: 'open the courses' }]] });
    end();
  });
  expect(router.push).not.toHaveBeenCalled();
  expect(spoken).toHaveLength(0);
});

it('stops an old course request and starts a fresh voice conversation in the new course', async () => {
  let finish!: (response: Response) => void;
  const fetcher = vi.fn((_url: string, _init: RequestInit) =>
    Promise.resolve(Response.json({ reply: 'New course reply.' })),
  );
  fetcher.mockResolvedValueOnce(Response.json({ reply: 'React example.' }));
  fetcher.mockImplementationOnce(
    () =>
      new Promise((resolve) => {
        finish = resolve;
      }),
  );
  vi.stubGlobal('fetch', fetcher);
  render(<SiteAgent />);
  await openPanel();
  say('explain React components');
  await waitFor(() => expect(spoken.at(-1)?.text).toBe('React example.'));
  say('explain more');
  await waitFor(() => expect(fetcher).toHaveBeenCalledTimes(2));
  act(() => useLearningStore.setState({ selectedCourse: 'html' }));
  expect(fetcher.mock.calls[1][1].signal?.aborted).toBe(true);
  await act(async () => finish(Response.json({ reply: 'Outdated React reply.' })));
  expect(spoken).toHaveLength(1);
  await screen.findByRole('button', { name: 'Speak' });
  say('another example');
  await waitFor(() => expect(fetcher).toHaveBeenCalledTimes(3));
  expect(JSON.parse(String(fetcher.mock.calls[2][1].body))).toMatchObject({
    history: [],
    courseId: 'html',
    userText: 'another example',
  });
});

it('stops listening and speaking when the panel is closed with Escape', async () => {
  render(<SiteAgent />);
  const launcher = screen.getByRole('button', { name: 'DevAtlas assistant' });
  await openPanel();
  say('hello');
  expect(screen.getByRole('button', { name: 'Stop the voice' })).toBeVisible();
  synthesis.cancel.mockClear();
  fireEvent.keyDown(document, { key: 'Escape' });
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  expect(synthesis.cancel).toHaveBeenCalled();
  expect(launcher).toHaveFocus();
});

it('releases the microphone when switching from voice to the chat bubble', async () => {
  render(<SiteAgent />);
  await openPanel();
  tapMic();
  const mic = recognitions.at(-1)!;
  fireEvent.click(screen.getByRole('button', { name: 'AI Tutor' }));
  expect(mic.abort).toHaveBeenCalledTimes(1);
  expect(mic.onresult).toBeNull();
  expect(mic.onend).toBeNull();
  expect(screen.queryByRole('dialog', { name: 'DevAtlas assistant' })).not.toBeInTheDocument();
});

it('cancels the in-flight voice question when opening the text tutor', async () => {
  let finish!: (response: Response) => void;
  const fetcher = vi.fn(
    (_url: string, _init: RequestInit) =>
      new Promise<Response>((resolve) => {
        finish = resolve;
      }),
  );
  vi.stubGlobal('fetch', fetcher);
  render(<SiteAgent />);
  await openPanel();
  say('explain react components');
  await waitFor(() => expect(fetcher).toHaveBeenCalledTimes(1));
  fireEvent.click(screen.getByRole('button', { name: 'AI Tutor' }));
  expect(fetcher.mock.calls[0][1].signal?.aborted).toBe(true);
  await act(async () => finish(Response.json({ reply: 'This answer was interrupted.' })));
  expect(spoken).toHaveLength(0);
});

it('stops the voice on request and answers "stop" without a reply', async () => {
  render(<SiteAgent />);
  await openPanel();
  say('hello');
  act(() => spoken.at(-1)?.onend?.());
  expect(screen.getByText('Tap the microphone and speak')).toBeVisible();
  const before = spoken.length;
  say('stop');
  expect(spoken).toHaveLength(before);
});

it('does not offer voice input on an insecure origin', async () => {
  vi.stubGlobal('isSecureContext', false);
  render(<SiteAgent />);
  await openPanel();
  expect(screen.queryByRole('button', { name: 'Speak' })).not.toBeInTheDocument();
  expect(recognitions).toHaveLength(0);
});

it('explains a synchronous microphone permission denial', async () => {
  vi.stubGlobal(
    'SpeechRecognition',
    class {
      start() {
        throw new DOMException('Permission denied', 'NotAllowedError');
      }
    },
  );
  render(<SiteAgent />);
  await openPanel();
  tapMic();
  expect(screen.getByText(/Microphone access is blocked/)).toBeVisible();
  expect(screen.getByRole('button', { name: 'Speak' })).toBeEnabled();
});

it('shows a hint and keeps working when the microphone is blocked', async () => {
  render(<SiteAgent />);
  await openPanel();
  tapMic();
  const recognizer = recognitions.at(-1)!;
  act(() => recognizer.onerror?.({ error: 'not-allowed' }));
  act(() => recognizer.onend?.());
  expect(screen.getByText(/Microphone access is blocked/)).toBeVisible();
  expect(screen.getByRole('button', { name: 'Speak' })).toBeEnabled();
});

it('points to the AI Tutor chat in a browser that cannot listen', async () => {
  vi.unstubAllGlobals();
  installSpeech(false);
  render(<SiteAgent />);
  await openPanel();
  expect(screen.queryByRole('button', { name: 'Speak' })).not.toBeInTheDocument();
  expect(screen.getByText(/cannot listen to your voice/)).toBeVisible();
  fireEvent.click(screen.getByRole('button', { name: 'Open AI Tutor' }));
  expect(useAppStore.getState().tutorDrawerOpen).toBe(true);
});

it('opens the AI Tutor chat when asked by voice', async () => {
  render(<SiteAgent />);
  await openPanel();
  say('open AI Tutor');
  expect(useAppStore.getState().tutorDrawerOpen).toBe(true);
  expect(spoken.at(-1)?.text).toBe('Opening AI Tutor.');
});

it('removes the saved text chat of the current owner only', () => {
  localStorage.setItem('devatlas-agent-chat-v2:account:account-a', '[{"id":"1"}]');
  localStorage.setItem('devatlas-agent-chat-v2:account:account-b', '[{"id":"2"}]');
  localStorage.setItem('devatlas-agent-chat-v1', '[{"id":"old"}]');
  render(<SiteAgent />);
  expect(localStorage.getItem('devatlas-agent-chat-v2:account:account-a')).toBeNull();
  expect(localStorage.getItem('devatlas-agent-chat-v2:account:account-b')).not.toBeNull();
  expect(localStorage.getItem('devatlas-agent-chat-v1')).not.toBeNull();
  removeOldAgentChat(
    {
      removeItem: () => {
        throw new Error('denied');
      },
    },
    null,
  );
});

it('accepts only same-site source links', () => {
  expect(agentMaterialLink({ title: 'Lesson', href: '/lesson/a' })).toEqual({
    label: 'Lesson',
    href: '/lesson/a',
  });
  for (const href of ['javascript:alert(1)', '//evil.example', 'https://evil.example', '/a\\b'])
    expect(agentMaterialLink({ title: 'Bad', href })).toBeNull();
});
