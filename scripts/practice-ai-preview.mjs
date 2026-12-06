// One-shot, synthetic compatibility check. Never read or send a learner submission.
const ENDPOINT = 'https://api.xingchiapi.com/v1/chat/completions';
const DEFAULT_MODEL = 'gpt-6.1-sol';

export async function probePracticeAI(env = process.env, request = fetch) {
  const key = env.PRACTICE_AI_API_KEY?.trim();
  if (!key) throw new Error('Set PRACTICE_AI_API_KEY securely before running this probe.');
  const model = env.PRACTICE_AI_MODEL?.trim() || DEFAULT_MODEL;
  if (!/^gpt-[a-z0-9.-]{1,80}$/.test(model)) throw new Error('Invalid PRACTICE_AI_MODEL.');

  let response;
  try {
    response = await request(ENDPOINT, {
      method: 'POST',
      redirect: 'error',
      signal: AbortSignal.timeout(8000),
      headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model,
        max_completion_tokens: 160,
        messages: [
          { role: 'system', content: 'Explain one fixed HTML rubric item in one short Tajik sentence. Do not grade the submission or change the test result.' },
          { role: 'user', content: 'Synthetic practice fixture. The deterministic test reported that the main heading is missing. Explain what the learner should add.' },
        ],
      }),
    });
  } catch {
    throw new Error('Practice explanation provider could not be reached.');
  }
  if (!response.ok) throw new Error(`Practice explanation provider returned HTTP ${response.status}.`);
  let result;
  try {
    result = await response.json();
  } catch {
    throw new Error('Practice explanation provider returned invalid JSON.');
  }
  const explanation = result?.choices?.[0]?.message?.content;
  if (typeof explanation !== 'string' || !explanation.trim() || explanation.length > 1000)
    throw new Error('Practice explanation provider returned no usable explanation.');

  // No provider content, key, or upstream response is logged.
  return { endpoint: new URL(ENDPOINT).hostname, requestedModel: model, syntheticExplanation: true };
}

if (process.argv[1] && import.meta.url === (await import('node:url')).pathToFileURL(process.argv[1]).href) {
  try {
    console.log(JSON.stringify(await probePracticeAI()));
  } catch (error) {
    console.error(error instanceof Error ? error.message : 'Practice AI probe failed.');
    process.exitCode = 1;
  }
}
