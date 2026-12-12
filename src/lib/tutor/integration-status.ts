import 'server-only';
import { selectTutorProvider, selectVoiceProvider } from './provider-config';
import { hasTutorBudget } from './quota';

type Status = 'missing' | 'disabled' | 'budget_missing' | 'configured';

/** Report only the presence of local settings. No provider probe, credential or usage data. */
export function tutorIntegrationStatus(env: Record<string, string | undefined> = process.env) {
  function status(channel: 'chat' | 'voice'): Status {
    if (env.AI_TUTOR_ENABLED !== 'true') return 'disabled';
    const provider = selectTutorProvider(env, channel);
    const speech = channel === 'voice';
    if (!provider || (speech && !selectVoiceProvider(env))) return 'missing';
    const webSearch = provider.kind === 'gemini' && env.AI_TUTOR_WEB_SEARCH === 'true';
    return hasTutorBudget(env, { speech, webSearch }) ? 'configured' : 'budget_missing';
  }
  return { chat: status('chat'), voice: status('voice') };
}
