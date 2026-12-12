// @vitest-environment node
import { afterEach, expect, it, vi } from 'vitest';
import { tutorIntegrationStatus } from '@/lib/tutor/integration-status';

const settings = {
  AI_TUTOR_ENABLED: 'true',
  AI_CHAT_PRIMARY_PROVIDER: 'gemini',
  AI_CHAT_PRIMARY_KEY: 'chat-fixture',
  AI_VOICE_PRIMARY_KEY: 'voice-fixture',
  AI_DAILY_BUDGET_MICROUSD: '100000',
  AI_USER_DAILY_BUDGET_MICROUSD: '10000',
  AI_USER_DAILY_REQUEST_LIMIT: '100',
  AI_MAX_MICROUSD_PER_TOKEN: '1',
  AI_PROVIDER_USAGE_BOUND_CONFIRMED: 'true',
  AI_VOICE_MAX_MICROUSD_PER_REQUEST: '100',
};
afterEach(() => vi.unstubAllGlobals());

it('reports only the two local readiness flags without sending data or spending money', () => {
  const fetch = vi.fn();
  vi.stubGlobal('fetch', fetch);
  expect(tutorIntegrationStatus({})).toEqual({ chat: 'disabled', voice: 'disabled' });
  expect(tutorIntegrationStatus({ AI_TUTOR_ENABLED: 'true' })).toEqual({
    chat: 'missing',
    voice: 'missing',
  });
  expect(tutorIntegrationStatus(settings)).toEqual({ chat: 'configured', voice: 'configured' });
  expect(fetch).not.toHaveBeenCalled();
});

it('distinguishes invalid providers from incomplete chat and voice budgets', () => {
  expect(tutorIntegrationStatus({ ...settings, AI_CHAT_PRIMARY_PROVIDER: 'unknown' })).toEqual({
    chat: 'missing',
    voice: 'configured',
  });
  expect(tutorIntegrationStatus({ ...settings, AI_VOICE_PRIMARY_KEY: '' })).toEqual({
    chat: 'configured',
    voice: 'missing',
  });
  expect(tutorIntegrationStatus({ ...settings, AI_VOICE_MAX_MICROUSD_PER_REQUEST: '0' })).toEqual({
    chat: 'configured',
    voice: 'budget_missing',
  });
  for (const key of [
    'AI_PROVIDER_USAGE_BOUND_CONFIRMED',
    'AI_DAILY_BUDGET_MICROUSD',
    'AI_USER_DAILY_BUDGET_MICROUSD',
    'AI_USER_DAILY_REQUEST_LIMIT',
    'AI_MAX_MICROUSD_PER_TOKEN',
  ]) {
    expect(tutorIntegrationStatus({ ...settings, [key]: '' })).toEqual({
      chat: 'budget_missing',
      voice: 'budget_missing',
    });
  }
});

it('requires a search ceiling only for a channel that actually enables grounding', () => {
  const env = {
    ...settings,
    AI_CHAT_PRIMARY_PROVIDER: 'bansos',
    AI_CHAT_PRIMARY_MODEL: 'test-chat-model',
    AI_TUTOR_WEB_SEARCH: 'true',
  };
  expect(tutorIntegrationStatus(env)).toEqual({ chat: 'configured', voice: 'budget_missing' });
  expect(tutorIntegrationStatus({ ...env, AI_TUTOR_SEARCH_MAX_MICROUSD: '10' })).toEqual({
    chat: 'configured',
    voice: 'configured',
  });
});
