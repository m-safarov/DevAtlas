import assert from 'node:assert/strict';
import test from 'node:test';
import { probePracticeAI } from '../scripts/practice-ai-preview.mjs';

test('sends one synthetic request only to the configured Xingchi host', async () => {
  let calls = 0;
  const output = await probePracticeAI({ PRACTICE_AI_API_KEY: 'fixture-secret' }, async (url, init) => {
    calls++;
    assert.equal(url, 'https://api.xingchiapi.com/v1/chat/completions');
    assert.equal(init.redirect, 'error');
    assert.equal(init.headers.Authorization, 'Bearer fixture-secret');
    assert.match(init.body, /Synthetic practice fixture/);
    assert.doesNotMatch(init.body, /fixture-secret/);
    return Response.json({ choices: [{ message: { content: 'Add a main heading.' } }] });
  });
  assert.equal(calls, 1);
  assert.deepEqual(output, { endpoint: 'api.xingchiapi.com', requestedModel: 'gpt-6.1-sol', syntheticExplanation: true });
});

test('refuses missing secrets, redirects and upstream errors without echoing upstream content', async () => {
  await assert.rejects(probePracticeAI({}, async () => assert.fail('unexpected provider request')), /Set PRACTICE_AI_API_KEY/);
  await assert.rejects(probePracticeAI({ PRACTICE_AI_API_KEY: 'fixture-secret' }, async () => {
    throw new Error('untrusted upstream details');
  }), /^Error: Practice explanation provider could not be reached\.$/);
  await assert.rejects(probePracticeAI({ PRACTICE_AI_API_KEY: 'fixture-secret' }, async () =>
    Response.json({ error: 'sensitive provider response' }, { status: 401 }),
  ), /^Error: Practice explanation provider returned HTTP 401\.$/);
});
